import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";


/**
 * Keeps the room light on the graphics card without changing how it looks:
 *  - on 120 / 144 Hz and faster screens it does not draw more frames than anyone can see in this slow scene;
 *  - the (large) shadow picture is redrawn every second frame, as only small typing and hop movements change it.
 */
/**
 * `shortest`: shortest time between two frames, in ms (10.5 = full speed up to 90 Hz screens, every second frame on
 * faster ones; 33 = a steady 30 frames per second). `shadowEvery`: redraw the shadow picture every this many frames.
 */
export function PaceFrames({ shortest = 10.5, shadowEvery = 2 }: { shortest?: number; shadowEvery?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    let frame = 0;
    let last = -Infinity;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < shortest - 1) return;
      last = now;
      invalidate();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [invalidate, shortest]);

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
