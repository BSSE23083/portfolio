import * as THREE from "three";

/**
 * Phones: shadow edges that look the same at every resolution.
 *
 * three.js softens shadow edges with 5 samples whose pattern is turned by a noise that changes from screen pixel to
 * screen pixel (`interleavedGradientNoise( gl_FragCoord.xy )`). Phones draw moving frames at a lower resolution than
 * the still frame (MOVING_DPR in PaceFrames.tsx), so that grain changed size the moment the room stopped and every
 * shadow edge visibly switched from ragged to smooth. With one fixed pattern the edge depends only on the shadow map,
 * so moving and still frames show the same shadows. It costs nothing (one small noise sum less per pixel).
 * Must run before the first frame is drawn (shaders are built once). ?steady=0 keeps the noise, for comparison.
 */
let installed = false;
export function installSteadyShadows() {
  if (installed) return;
  installed = true;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const steady = chunk.replaceAll("interleavedGradientNoise( gl_FragCoord.xy ) * PI2", "0.7853981");
  if (steady === chunk) console.warn("steadyShadows: three.js shadow code changed, phone shadows keep their noise");
  THREE.ShaderChunk.shadowmap_pars_fragment = steady;
}
