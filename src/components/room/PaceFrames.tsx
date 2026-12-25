import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useRoom } from "../store";

/** Calm mode: how long the room keeps drawing after something changes (camera flight 1.5 s, then things settle). */
const AWAKE_AFTER_CHANGE = 2800;
/** Calm mode: how long it keeps drawing after loading or after a drag ends. */
const AWAKE_AFTER_LOAD = 4000;
const AWAKE_AFTER_DRAG = 1500;

/**
 * Asks for each frame of the room, so it stays light on the graphics card without changing how it looks:
 *  - on 120 / 144 Hz and faster screens it does not draw more frames than anyone can see in this slow scene;
 *  - the (large) shadow picture is redrawn only every few frames, as only small movements change it.
 *
 * `shortest`: shortest time between two frames, in ms (10.5 = full speed up to 90 Hz screens, every second frame on
 * faster ones; 33 = a steady 30 frames per second). `shadowEvery`: redraw the shadow picture every this many frames.
 *
 * Calm mode (phones, `calm` in the store): nothing in the room moves on its own, so it is drawn only for a few seconds
 * after something changes (a tap, a camera flight, day / night, a drag, a new screen size), then one last frame with
 * fresh shadows, and then not at all until the next change. A still room costs the phone almost nothing.
 */
export function PaceFrames({ shortest = 10.5, shadowEvery = 2 }: { shortest?: number; shadowEvery?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const clock = useThree((s) => s.clock);
  const size = useThree((s) => s.size);
  const calm = useRoom((s) => s.calm);
  const awakeUntil = useRef(0);

  const wake = (ms: number) => {
    awakeUntil.current = Math.max(awakeUntil.current, performance.now() + ms);
  };

  useEffect(() => {
    let frame = 0;
    let last = -Infinity;
    let drawing = true;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (calm && now > awakeUntil.current) {
        // Just gone still: one last frame, with the shadows brought up to date. Then nothing.
        if (drawing) {
          drawing = false;
          gl.shadowMap.needsUpdate = true;
          invalidate();
        }
        return;
      }
      if (!drawing) {
        // Waking up after a still spell: restart the frame timer, or the first frame would think seconds had passed
        // and every easing movement (chair swivel, book sliding out) would jump straight to its end.
        clock.getDelta();
        drawing = true;
      }
      if (now - last < shortest - 1) return;
      last = now;
      invalidate();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [invalidate, shortest, calm, gl, clock]);

  // Calm mode: what wakes the room up.
  useEffect(() => {
    if (!calm) return;
    wake(AWAKE_AFTER_LOAD);
    const unsubscribe = useRoom.subscribe((now, before) => {
      if (now.focus !== before.focus || now.theme !== before.theme || now.screenOpen !== before.screenOpen || now.hovered !== before.hovered) {
        wake(AWAKE_AFTER_CHANGE);
      }
    });
    // Dragging on the room turns the view a little: keep drawing while the finger moves, and while it eases out.
    const canvas = gl.domElement;
    let dragging = false;
    const down = () => {
      dragging = true;
      wake(AWAKE_AFTER_DRAG);
    };
    const move = () => dragging && wake(AWAKE_AFTER_DRAG);
    const up = () => (dragging = false);
    const show = () => document.visibilityState === "visible" && wake(AWAKE_AFTER_DRAG);
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", show);
    return () => {
      unsubscribe();
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("visibilitychange", show);
    };
  }, [calm, gl]);

  // A new screen size (turning the phone) moves everything: draw until it settles.
  useEffect(() => {
    if (calm) wake(AWAKE_AFTER_DRAG);
  }, [calm, size.width, size.height]);

  useEffect(() => {
    const shadows = gl.shadowMap;
    shadows.autoUpdate = false;
    shadows.needsUpdate = true;
    return () => {
      shadows.autoUpdate = true;
    };
  }, [gl]);

  const turn = useRef(0);
  useFrame((state) => {
    turn.current = (turn.current + 1) % shadowEvery;
    if (turn.current === 0) state.gl.shadowMap.needsUpdate = true;
  });
  return null;
}
