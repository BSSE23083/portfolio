import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { flight } from "@/config/scene.config";
import { useRoom } from "../store";

/**
 * Calm mode: the longest the room keeps drawing after something changes. It stops earlier, as soon as the camera has
 * arrived (plus QUIET_AFTER_FLIGHT) and nothing in the room has moved for QUIET_FOR.
 */
const AWAKE_AFTER_CHANGE = 2800;
const QUIET_AFTER_FLIGHT = 120;
const QUIET_FOR = 200;
/** Calm mode: how long it keeps drawing after loading or after a drag ends. */
const AWAKE_AFTER_LOAD = 4000;
const AWAKE_AFTER_DRAG = 1500;
/**
 * Calm mode: resolution (device pixels per CSS pixel) while the view is moving. Drawing at 1.25 instead of 2 is about
 * 2.5 times fewer pixels per frame, and the softness is hard to see while things move. When everything stops, one
 * sharp frame is drawn at the full resolution.
 */
export const MOVING_DPR = 1.25;

/**
 * Calm mode: shadows are redrawn only when something in the room moved (the camera moving does not change them).
 * Anything that moves calls this: the chair swivel, his arms, the book sliding out, the page turn, the lamp cord.
 */
const shadowState = { dirty: true, lastMove: 0 };
export function somethingMoved() {
  shadowState.dirty = true;
  shadowState.lastMove = performance.now();
}

/**
 * Calls somethingMoved() when any of `values` changed since the last call. `memory` is an array the caller keeps
 * (for example in a ref) to remember the previous values.
 */
export function reportIfMoved(memory: number[], values: number[]) {
  let moved = memory.length !== values.length;
  for (let i = 0; i < values.length; i++) {
    if (Math.abs((memory[i] ?? 0) - values[i]) > 1e-4) moved = true; // smaller changes cannot be seen
    memory[i] = values[i];
  }
  if (moved) somethingMoved();
}

/**
 * Asks for each frame of the room, so it stays light on the graphics card without changing how it looks:
 *  - on 120 / 144 Hz and faster screens it does not draw more frames than anyone can see in this slow scene;
 *  - the (large) shadow picture is redrawn only every few frames, as only small movements change it.
 *
 * `shortest`: shortest time between two frames, in ms (10.5 = full speed up to 90 Hz screens, every second frame on
 * faster ones; 33 = a steady 30 frames per second). `shadowEvery`: redraw the shadow picture every this many frames.
 *
 * Calm mode (phones, `calm` in the store): nothing in the room moves on its own, so it is drawn only for a few seconds
 * after something changes (a tap, a camera flight, day / night, a drag, a new screen size), then one last sharp frame,
 * and then not at all until the next change. A still room costs the phone almost nothing. While it moves, it is drawn
 * at a lower resolution (MOVING_DPR), and shadows are redrawn only when an object moved (`somethingMoved`).
 */
export function PaceFrames({ shortest = 10.5, shadowEvery = 2 }: { shortest?: number; shadowEvery?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const clock = useThree((s) => s.clock);
  const size = useThree((s) => s.size);
  const calm = useRoom((s) => s.calm);
  const awakeUntil = useRef(0);
  const quietFrom = useRef(0); // calm mode: from this time on, the room may go still as soon as nothing moves
  const moving = useRef(true); // calm mode: drawing frames (low resolution) rather than resting (sharp)

  /** `ms`: the longest it stays awake. `quiet`: how soon it may go still once nothing moves (default: `ms`). */
  const wake = (ms: number, quiet = ms) => {
    const now = performance.now();
    awakeUntil.current = Math.max(awakeUntil.current, now + ms);
    quietFrom.current = Math.max(quietFrom.current, now + quiet);
  };

  useEffect(() => {
    let frame = 0;
    let last = -Infinity;
    let drawing = true;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const settled = now > quietFrom.current && now - shadowState.lastMove > QUIET_FOR;
      if (calm && (now > awakeUntil.current || settled)) {
        // Just gone still: one last frame, sharp, with the shadows up to date if anything moved. Then nothing.
        if (drawing) {
          drawing = false;
          moving.current = false;
          invalidate();
        }
        return;
      }
      if (!drawing) {
        // Waking up after a still spell: restart the frame timer, or the first frame would think seconds had passed
        // and every easing movement (chair swivel, book sliding out) would jump straight to its end.
        clock.getDelta();
        drawing = true;
        moving.current = true;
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
      // A new destination: wait for the flight. Anything else (a window opening, day / night): a short pause.
      if (now.focus !== before.focus) wake(AWAKE_AFTER_CHANGE, flight(true).duration * 1000 + QUIET_AFTER_FLIGHT);
      else if (now.theme !== before.theme || now.screenOpen !== before.screenOpen || now.hovered !== before.hovered) {
        wake(AWAKE_AFTER_CHANGE, QUIET_AFTER_FLIGHT);
      }
      if (now.theme !== before.theme) somethingMoved(); // the lights change, so do the shadows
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
    if (!useRoom.getState().calm) {
      if (turn.current === 0) state.gl.shadowMap.needsUpdate = true;
      return;
    }
    // Calm mode. Resolution: low while moving, full for the last (still) frame. This runs just before the room is
    // drawn in the same frame (RoomRenderer draws at priority 1), so the screen never shows an empty canvas.
    const full = state.viewport.dpr;
    const wanted = moving.current ? Math.min(MOVING_DPR, full) : full;
    if (state.gl.getPixelRatio() !== wanted) state.gl.setPixelRatio(wanted);
    // Shadows: only after something moved; while it keeps moving, every few frames; always on the last frame.
    if (shadowState.dirty && (turn.current === 0 || !moving.current)) {
      state.gl.shadowMap.needsUpdate = true;
      shadowState.dirty = false;
    }
  });
  return null;
}
