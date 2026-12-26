/**
 * Desktop only: smoother round things and richer surfaces (wood grain on the desk, a woven rug, light that
 * shades surfaces facing up differently from surfaces facing down). Phones keep the simpler low-poly room.
 * Decided once, before the room is first drawn (`RoomExperience.tsx`); `?detail=0` / `?detail=1` forces it.
 */
export const DETAIL = { on: false };

/** How many sides a round thing gets: phones keep the low-poly count, desktop about three times as many. */
export const sides = (n: number) => (DETAIL.on ? Math.min(48, Math.max(16, n * 3)) : n);
