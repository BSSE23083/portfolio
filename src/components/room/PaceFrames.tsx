import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/** Shortest time between two frames, in ms: full speed up to 90 Hz screens, every second frame on faster ones. */
const SHORTEST = 10.5;

/**
 * Keeps the room light on the graphics card without changing how it looks:
 *  - on 120 / 144 Hz and faster screens it does not draw more frames than anyone can see in this slow scene;
 *  - the (large) shadow picture is redrawn every second frame, as only small typing and hop movements change it.
 */
export function PaceFrames() {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    let frame = 0;
    let last = -Infinity;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < SHORTEST) return;
      last = now;
      invalidate();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [invalidate]);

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
    turn.current ^= 1;
    if (turn.current) state.gl.shadowMap.needsUpdate = true;
  });
  return null;
}
