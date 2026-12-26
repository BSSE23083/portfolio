import * as THREE from "three";
import type { Grade } from "@/config/scene.config";
import { FX } from "./detail";

/**
 * Desktop only (FX in detail.ts). Changes the shaders of the room's materials once, before they are first drawn:
 *
 * 1. Procedural surface noise on every "realistic" (standard) material, worked out from where the surface is in
 *    the room (no pictures to download, nothing stretches):
 *    - color: soft blotches a few centimetres wide, a few percent lighter or darker;
 *    - roughness: the same blotches plus fine grain, so highlights break up instead of looking like plastic;
 *    - bumps: the fine grain tilts the surface a little. Only worked out where the grain is big enough on screen
 *      to see (close-ups), so the wide view costs almost nothing.
 *    `material.userData.noNoise = true` leaves a material out (glass, water).
 * 2. The color grade (and a touch of film grain) at the very end of every material's shader, instead of in an extra
 *    full-screen pass. Drawing the room into an extra picture first cost more than the room itself on a laptop.
 */
export const NOISE = {
  blotchSize: 0.045, // metres
  grainSize: 0.0025, // metres
  color: 0.06, // +-3% lighter / darker
  roughness: 0.35, // +-17% rougher / smoother
  bump: 0.02,
};

/** Shared by every material: change `.value` to change the grade everywhere (no shader rebuild). */
export const GRADE_UNIFORMS = {
  gradeLift: { value: new THREE.Vector3() },
  gradeGain: { value: new THREE.Vector3(1, 1, 1) },
  gradeContrast: { value: 1 },
  gradeSaturation: { value: 1 },
  gradeGrain: { value: 0.01 },
  gradeSeed: { value: 0 },
};

export function setGrade(grade: Grade) {
  GRADE_UNIFORMS.gradeLift.value.fromArray(grade.lift);
  GRADE_UNIFORMS.gradeGain.value.fromArray(grade.gain);
  GRADE_UNIFORMS.gradeContrast.value = grade.contrast;
  GRADE_UNIFORMS.gradeSaturation.value = grade.saturation;
}

const GRADE_CODE = `
  uniform vec3 gradeLift; uniform vec3 gradeGain; uniform float gradeContrast; uniform float gradeSaturation;
  uniform float gradeGrain; uniform float gradeSeed;
  vec3 colorGrade(vec3 c) {
    c = c * gradeGain + gradeLift * (1.0 - c);
    c = (c - 0.5) * gradeContrast + 0.5;
    c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, gradeSaturation);
    c += (fract(sin(dot(gl_FragCoord.xy + gradeSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * gradeGrain;
    return clamp(c, 0.0, 1.0);
  }`;

const NOISE_CODE = `
  varying vec3 vNoiseAt;
  float noiseHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float valueNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); // smooth slopes: no grid lines in the bumps
    return mix(
      mix(mix(noiseHash(i), noiseHash(i + vec3(1, 0, 0)), f.x), mix(noiseHash(i + vec3(0, 1, 0)), noiseHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(noiseHash(i + vec3(0, 0, 1)), noiseHash(i + vec3(1, 0, 1)), f.x), mix(noiseHash(i + vec3(0, 1, 1)), noiseHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }`;

function addNoise(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vNoiseAt;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvNoiseAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${NOISE_CODE}`)
    .replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
      vec3 grainAt = vNoiseAt / ${NOISE.grainSize.toFixed(4)};
      float blotch = valueNoise(vNoiseAt / ${NOISE.blotchSize.toFixed(4)});
      float grainSeen = 1.0 - smoothstep(0.4, 1.2, length(fwidth(grainAt))); // 0 where one pixel covers several grains
      float grain = grainSeen > 0.0 ? valueNoise(grainAt) : 0.5;`,
    )
    .replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + (blotch - 0.5) * ${NOISE.color.toFixed(3)};`)
    .replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * (1.0 + (blotch * 0.6 + grain * 0.4 - 0.5) * ${NOISE.roughness.toFixed(3)}), 0.05, 1.0);`,
    )
    .replace(
      "#include <normal_fragment_maps>",
      `#include <normal_fragment_maps>
      if (grainSeen > 0.0) {
        // Slope of the grain, measured in the room, so bumps keep their size at any screen resolution
        vec3 slope = vec3(valueNoise(grainAt + vec3(0.5, 0.0, 0.0)), valueNoise(grainAt + vec3(0.0, 0.5, 0.0)), valueNoise(grainAt + vec3(0.0, 0.0, 0.5))) - grain;
        vec3 tilt = (viewMatrix * vec4(slope * 2.0, 0.0)).xyz;
        tilt -= dot(tilt, normal) * normal;
        normal = normalize(normal - tilt * ${NOISE.bump.toFixed(3)} * grainSeen);
      }`,
    );
}

function addGrade(shader: THREE.WebGLProgramParametersWithUniforms) {
  const f = shader.fragmentShader;
  if (!f.includes("#include <colorspace_fragment>") || !f.includes("#include <common>")) return;
  Object.assign(shader.uniforms, GRADE_UNIFORMS);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${GRADE_CODE}`)
    .replace("#include <colorspace_fragment>", "#include <colorspace_fragment>\ngl_FragColor.rgb = colorGrade(gl_FragColor.rgb);");
}

let installed = false;

export function installDesktopShading() {
  if (installed) return;
  installed = true;
  const proto = THREE.Material.prototype;
  const withNoise = (m: THREE.Material) => FX.noise && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial === true && !m.userData.noNoise;

  proto.customProgramCacheKey = function (this: THREE.Material) {
    return withNoise(this) ? "noise+grade" : "grade";
  };
  proto.onBeforeCompile = function (this: THREE.Material, shader) {
    if (withNoise(this)) addNoise(shader);
    if (FX.grade) addGrade(shader);
  };
}
