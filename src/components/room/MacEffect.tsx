import { useMemo } from "react";
import { Effect } from "postprocessing";
import { Uniform } from "three";

/** 1984 mode: the picture in two tones, shaded with an ordered dot pattern like an early Macintosh screen. */
const fragment = /* glsl */ `
  uniform float dot_size;

  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    float light = dot(clamp(inputColor.rgb, 0.0, 1.0), vec3(0.3, 0.59, 0.11));
    light = pow(light, 0.4); // lift the night scene so the shapes stay readable
    float ink = step(bayer4(uv * resolution / dot_size) + 0.06, light);
    outputColor = vec4(mix(vec3(0.004, 0.004, 0.008), vec3(0.84, 0.80, 0.68), ink), inputColor.a);
  }
`;

class MacDots extends Effect {
  constructor(size: number) {
    super("MacDots", fragment, { uniforms: new Map([["dot_size", new Uniform(size)]]) });
  }
}

export function MacEffect({ size = 2 }: { size?: number }) {
  const effect = useMemo(() => new MacDots(size), [size]);
  return <primitive object={effect} dispose={null} />;
}
