/**
 * Turns scrolling into single steps: one scroll gesture = one step.
 *
 * A trackpad keeps sending scroll events for a second or more after the fingers have left it, each weaker than
 * the last, so a plain "wait a moment, then accept the next event" skips steps. Here a new step needs a new push:
 * either the scrolling paused first, or it got clearly stronger again, or a mouse wheel keeps turning.
 *
 * `wait`: shortest time between two steps while the scrolling goes on without a pause.
 * `settle`: the same, counted from when something else (a window's own text) last used the scrolling.
 */
export function createWheelSteps({ wait = 900, settle = 900 } = {}) {
  let lastEvent = -Infinity;
  let blockedUntil = -Infinity;
  let blockedUntilPaused = -Infinity;
  let previous = 0;
  let same = 0; // events in a row of exactly the same size: a mouse wheel
  let weakest = 0; // weakest event since the last step
  let rising = 0; // events in a row clearly stronger than that: fingers pushing again

  return {
    /** Returns 1 (down), -1 (up) or 0 (part of the same gesture). Pass `used` when something else scrolled. */
    step(e: WheelEvent, used = false): 1 | -1 | 0 {
      const now = performance.now();
      const size = Math.abs(e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY);
      const paused = now - lastEvent > 160;
      same = size === previous ? same + 1 : 0;
      lastEvent = now;
      previous = size;
      if (used) {
        weakest = size;
        rising = 0;
        blockedUntil = now + settle;
        blockedUntilPaused = now + Math.min(settle, 350);
        return 0;
      }
      if (now < (paused ? blockedUntilPaused : blockedUntil)) {
        weakest = size;
        rising = 0;
        return 0;
      }
      weakest = Math.min(weakest, size);
      // Two in a row, because one strong event can also be two weak ones that the browser put together.
      rising = size >= 12 && size > weakest * 1.6 ? rising + 1 : 0;
      const wheelTurning = size >= 40 && same >= 2;
      if (size < 4 || (!paused && rising < 2 && !wheelTurning)) return 0;
      weakest = size;
      rising = 0;
      blockedUntil = now + wait;
      blockedUntilPaused = now + 350;
      return e.deltaY > 0 ? 1 : -1;
    },
  };
}
