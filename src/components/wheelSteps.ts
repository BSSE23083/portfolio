/**
 * Turns scrolling into single steps: one scroll gesture = one step.
 *
 * A trackpad keeps sending scroll events for a second or more after the fingers have left it, so a plain
 * "wait a moment, then accept the next event" skips steps. Here a new step needs a new gesture: either the
 * scrolling paused first, or (after a short wait) it clearly got stronger again, or a mouse wheel keeps turning.
 */
export function createWheelSteps(wait = 900) {
  let lastEvent = -Infinity;
  let lastStep = -Infinity;
  let previous = 0;

  return {
    /** Returns 1 (down), -1 (up) or 0 (part of the same gesture). Pass `used` when something else scrolled. */
    step(e: WheelEvent, used = false): 1 | -1 | 0 {
      const now = performance.now();
      const size = Math.abs(e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY);
      const paused = now - lastEvent > 160;
      const stronger = size >= 30 && size > previous * 1.4;
      const wheelTurning = size >= 90 && size === previous; // mouse wheels send the same amount every notch
      lastEvent = now;
      previous = size;
      if (used) {
        lastStep = now;
        return 0;
      }
      if (size < 4 || now - lastStep < (paused ? 350 : wait)) return 0;
      if (!paused && !stronger && !wheelTurning) return 0;
      lastStep = now;
      return e.deltaY > 0 ? 1 : -1;
    },
  };
}
