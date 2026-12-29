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
/** Calm mode: once nothing in the room has moved for this long (ms), its shadows are redrawn, even if the view still moves. */
const MOTION_ENDED = 60;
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
 * Calm mode: how long (ms) the last moving picture takes to fade out over the sharp still frame. Phones draw without
 * edge smoothing, so every edge sits on the coarse moving pixel grid; on the sharp frame all edges snap to the fine grid
 * at once (up to half a pixel), which read as a flicker on the iPhone. Fading turns that jump into a soft settle.
 */
const SETTLE_FADE = 220;

/**
 * Calm mode: motion blur while the view moves (Abdul, 2026-12-29), so the coarse moving resolution never shows as
 * jagged edges. The blur follows how fast the view moves on screen, smoothed (BLUR_EASE), so it eases in as a flight
 * starts and out as it lands; it is gone before the sharp still frame. `MAX` in CSS pixels; `PER_SPEED`: CSS pixels
 * of blur per unit of screen speed (radians per second of turning, plus metres per second over BLUR_DISTANCE).
 * A CSS filter on the canvas: the room is drawn as before, the phone's compositor blurs the picture.
 * `?blur=0` turns it off for comparison.
 */
const BLUR = { max: 2, perSpeed: 1.4, ease: 0.12, distance: 1.6, off: 0.08 };

/**
 * Calm mode: if a phone cannot keep up with 60 fps while moving (half of its moving frames come later than this,
 * in ms), it switches to a steady 30 fps for the rest of the visit. An even 30 looks smoother than a jumpy 40-55.
 */
const SLOW_FRAME = 22;
const STEADY_SLOW = 33.3;

/**
 * Calm mode: shadows are redrawn only when something in the room moved (the camera moving does not change them).
 * Anything that moves calls this: the chair swivel, his arms, the book sliding out, the page turn, the lamp cord.
 */
const shadowState = { dirty: true, lastMove: 0, drawnOnce: false, now: false };
/** Phones: the floor and walls need a new bake whenever the shadows are redrawn (`BakedLighting.tsx`). */
export const bakeState = { due: true };
/** The room has been shown once: later mounts (after a full-screen section closes) need no long loading wake. */
let shownOnce = false;
/** Calm mode: each thing that moved since the shadows were last drawn, and when it last moved. */
const movers = new Map<object, number>();
const ANYTHING = {};
export function somethingMoved(who: object = ANYTHING) {
  shadowState.dirty = true;
  shadowState.lastMove = performance.now();
  movers.set(who, shadowState.lastMove);
}

/**
 * Calm mode: a change that happens all at once (day / night, someone hidden or shown): the shadows and the baked floor
 * and walls are redrawn on the very next frame, even while the view moves, instead of on the last still frame.
 * Otherwise the moving frames show the old lighting and it jumps when the view stops. (Same cost: it is drawn once.)
 */
export function changedAtOnce() {
  somethingMoved();
  shadowState.now = true;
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
  if (moved) somethingMoved(memory);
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
  const pace = useRef(shortest); // shortest time between frames; calm mode may raise it to STEADY_SLOW
  const gaps = useRef<number[]>([]); // calm mode: recent times between moving frames
  const lastDrawn = useRef(0);
  const steadySlow = useRef(false);
  const settle = useRef<"none" | "keep" | "fade">("none"); // calm mode: soft switch to the sharp frame (SETTLE_FADE)
  const overlay = useRef<HTMLCanvasElement | null>(null);
  const viewportDpr = useRef(2);
  useEffect(() => {
    pace.current = steadySlow.current ? Math.max(shortest, STEADY_SLOW) : shortest;
  }, [shortest]);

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
          // At a lower resolution: first one more moving frame, kept as a picture over the canvas (afterDraw), then the
          // sharp frame under it while the picture fades out.
          if (gl.getPixelRatio() < viewportDpr.current) settle.current = "keep";
          else moving.current = false;
          invalidate();
        }
        return;
      }
      if (!drawing) {
        // Waking up after a still spell: restart the frame timer, or the first frame would think seconds had passed
        // and every easing movement (chair swivel, book sliding out) would jump straight to its end.
        clock.getDelta();
        lastDrawn.current = 0; // the gap since the last frame before resting is not a slow frame
        drawing = true;
        moving.current = true;
        settle.current = "none";
        hidePicture(overlay.current);
      }
      if (now - last < pace.current - 1) return;
      last = now;
      invalidate();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [invalidate, calm, gl, clock]);

  // Calm mode: what wakes the room up.
  useEffect(() => {
    if (!calm) return;
    if (shownOnce) wake(AWAKE_AFTER_CHANGE, flight(true, true).duration * 1000 + QUIET_AFTER_FLIGHT);
    else {
      wake(AWAKE_AFTER_LOAD);
      setTimeout(() => (shownOnce = true), AWAKE_AFTER_LOAD); // (a timer, so a quick remount still counts as loading)
    }
    const unsubscribe = useRoom.subscribe((now, before) => {
      // A new destination: wait for the flight. Anything else (a window opening, day / night): a short pause.
      if (now.focus !== before.focus) wake(AWAKE_AFTER_CHANGE, flight(true, now.focus === null).duration * 1000 + QUIET_AFTER_FLIGHT);
      else if (now.theme !== before.theme || now.screenOpen !== before.screenOpen || now.hovered !== before.hovered) {
        wake(AWAKE_AFTER_CHANGE, QUIET_AFTER_FLIGHT);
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

  // Calm mode: motion blur (BLUR). `value` eases towards the blur the view's speed asks for; `shown` is what the canvas has.
  const blur = useRef({ value: 0, at: 0, shown: 0, on: true });
  useEffect(() => {
    blur.current.on = new URLSearchParams(window.location.search).get("blur") !== "0";
    const canvas = gl.domElement;
    return () => void (canvas.style.filter = "");
  }, [gl]);
  const updateBlur = (camNow: number[], camBefore: number[], now: number) => {
    const b = blur.current;
    const dt = b.at ? Math.min(now - b.at, 100) : 0;
    b.at = now;
    let target = 0;
    if (b.on && moving.current && dt > 0 && camBefore.length === camNow.length) {
      const seconds = dt / 1000;
      const metres = Math.hypot(camNow[0] - camBefore[0], camNow[1] - camBefore[1], camNow[2] - camBefore[2]);
      const dot = Math.abs(camNow[3] * camBefore[3] + camNow[4] * camBefore[4] + camNow[5] * camBefore[5] + camNow[6] * camBefore[6]);
      const turned = 2 * Math.acos(Math.min(1, dot));
      const speed = turned / seconds + metres / seconds / BLUR.distance;
      target = Math.min(BLUR.max, speed * BLUR.perSpeed);
    }
    b.value = moving.current ? b.value + (target - b.value) * (dt ? 1 - Math.exp(-dt / 1000 / BLUR.ease) : 1) : 0;
    const px = b.value < BLUR.off ? 0 : Math.round(b.value * 20) / 20;
    if (px !== b.shown) {
      gl.domElement.style.filter = px ? `blur(${px}px)` : "";
      b.shown = px;
    }
  };

  const turn = useRef(0);
  const lastCam = useRef<number[]>([]);
  useFrame((state) => {
    turn.current = (turn.current + 1) % shadowEvery;
    if (!useRoom.getState().calm) {
      if (turn.current === 0) state.gl.shadowMap.needsUpdate = true;
      return;
    }
    // Calm mode. Resolution: low while moving, full for the last (still) frame. This runs just before the room is
    // drawn in the same frame (RoomRenderer draws at priority 1), so the screen never shows an empty canvas.
    const full = state.viewport.dpr;
    viewportDpr.current = full;
    const wanted = moving.current ? Math.min(MOVING_DPR, full) : full;
    if (state.gl.getPixelRatio() !== wanted) state.gl.setPixelRatio(wanted);

    // Watch the speed while moving; a phone that cannot hold 60 switches to a steady 30.
    const now = performance.now();
    // (Not during the first seconds after loading, when one-off work can make any phone look slow.)
    if (moving.current && !steadySlow.current && shownOnce) {
      if (lastDrawn.current) gaps.current.push(now - lastDrawn.current);
      if (gaps.current.length > 40) gaps.current.shift();
      if (gaps.current.length === 40 && [...gaps.current].sort((a, b) => a - b)[20] > SLOW_FRAME) {
        steadySlow.current = true;
        pace.current = Math.max(pace.current, STEADY_SLOW);
      }
    }
    lastDrawn.current = moving.current ? now : 0;

    // Shadows and the baked floor and walls are redrawn only after something in the room moved (never for the camera
    // alone), so the moving frames always show the same lighting as the still frame that follows:
    //  - at once for a change that happens all at once (day / night, someone hidden), see changedAtOnce();
    //  - while the camera flies, as soon as a moving thing has stopped (his chair turns during the flight): the
    //    change then arrives in the motion, unseen;
    //  - while the camera stands still and something moves (a book sliding out, his wave), the shadow picture alone
    //    every second frame, so its shadow follows it (the baked floor and walls wait for it to stop);
    //  - and on the last, sharp frame if anything is left.
    // A shadow pass every few frames during flights made frames uneven (stutter on phones): not done.
    // (The very first frame always gets them, so the room never appears without shadows.)
    const cam = state.camera;
    const camNow = [cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w];
    const flying = camNow.some((v, i) => Math.abs(v - (lastCam.current[i] ?? 0)) > 1e-5);
    updateBlur(camNow, lastCam.current, now);
    lastCam.current = camNow;
    let stopped = false; // one of the moving things has stopped
    let allStopped = true;
    movers.forEach((at) => {
      const still = now - at > MOTION_ENDED;
      stopped ||= still;
      allStopped &&= still;
    });
    if (shadowState.dirty && (!moving.current || !shadowState.drawnOnce || shadowState.now || (stopped && (flying || allStopped)))) {
      state.gl.shadowMap.needsUpdate = true;
      bakeState.due = true;
      shadowState.dirty = false;
      shadowState.now = false;
      movers.clear();
      shadowState.drawnOnce = true;
    } else if (!allStopped && !flying && turn.current === 0) {
      state.gl.shadowMap.needsUpdate = true;
    }
  });
  // Calm mode, after the room is drawn (RoomRenderer draws at priority 1): the soft switch to the sharp frame.
  useFrame(() => {
    if (settle.current === "keep") {
      // This (low resolution) frame is what the screen shows: keep it as a picture over the canvas, then draw sharp.
      overlay.current = keepPicture(gl.domElement, overlay.current);
      overlay.current.style.filter = gl.domElement.style.filter; // any blur left fades out with the picture
      settle.current = "fade";
      moving.current = false;
      invalidate();
    } else if (settle.current === "fade") {
      settle.current = "none";
      fadePicture(overlay.current);
    }
  }, 2);

  useEffect(() => () => overlay.current?.remove(), []);
  return null;
}

/** Copies what the WebGL canvas shows (it must have just been drawn, in this same task) into a 2D canvas over it. */
function keepPicture(source: HTMLCanvasElement, picture: HTMLCanvasElement | null) {
  if (!picture) {
    picture = document.createElement("canvas");
    picture.setAttribute("aria-hidden", "true");
    picture.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0";
    source.after(picture);
  }
  if (picture.width !== source.width || picture.height !== source.height) {
    picture.width = source.width;
    picture.height = source.height;
  }
  picture.getContext("2d")?.drawImage(source, 0, 0);
  picture.style.transition = "none";
  picture.style.opacity = "1";
  return picture;
}

function fadePicture(picture: HTMLCanvasElement | null) {
  if (!picture) return;
  void picture.offsetWidth; // start the fade from fully shown
  picture.style.transition = `opacity ${SETTLE_FADE}ms ease-out`;
  picture.style.opacity = "0";
}

function hidePicture(picture: HTMLCanvasElement | null) {
  if (!picture) return;
  picture.style.transition = "none";
  picture.style.opacity = "0";
  picture.style.filter = "";
}
