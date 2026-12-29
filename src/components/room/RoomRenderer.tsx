import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useRoom } from "../store";
import { lowFrame, motionBlur } from "./PaceFrames";
import { FX } from "./detail";
import { GRADE_UNIFORMS, setGrade } from "./desktopShading";
import type { Grade } from "@/config/scene.config";

/** Meshes of the object under the cursor are put on this layer, so they can be drawn on their own. */
const HOVER_LAYER = 1;

const OUTLINE = {
  color: "#ffd9a0",
  width: 2.2, // CSS pixels
  directions: 12,
};

/** A copy of the object moved a few pixels sideways, drawn only where the object itself is not. */
function makeOutline() {
  const stencil = { stencilWrite: true, stencilRef: 1, depthTest: false, depthWrite: false };
  const mask = new THREE.MeshBasicMaterial({ ...stencil, colorWrite: false, stencilZPass: THREE.ReplaceStencilOp, side: THREE.DoubleSide });
  const edge = new THREE.ShaderMaterial({
    ...stencil,
    stencilFunc: THREE.NotEqualStencilFunc,
    side: THREE.DoubleSide,
    uniforms: { color: { value: new THREE.Color(OUTLINE.color) }, shift: { value: new THREE.Vector2() } },
    vertexShader: `uniform vec2 shift;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.xy += shift * gl_Position.w;
      }`,
    fragmentShader: `uniform vec3 color;
      void main() {
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return { mask, edge };
}

/** Darkens the corners: one triangle over the finished picture, multiplied into it. */
function makeVignette() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    uniforms: { darkness: { value: 0.5 } },
    vertexShader: `varying vec2 at;
      void main() { at = position.xy * 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform float darkness; varying vec2 at;
      void main() {
        float light = smoothstep(0.8, 0.2, length(at) * (darkness + 0.25));
        gl_FragColor = vec4(vec3(pow(light, 0.8)), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return { scene, material, geometry };
}

const FULL_SCREEN = `varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Bloom (desktop): only things that give off light (the bulb, the screens) glow, never a brightly lit surface. */
const BLOOM = {
  layer: 2, // glowing meshes are put on this layer (`bloomSource`)
  levels: 4, // the glow is drawn at 1/4 of the screen size, then blurred through 1/8, 1/16 and 1/32
};

/** Marks a mesh as a light source for the bloom (it keeps being drawn normally too). Use as a mesh `ref`. */
export function bloomSource(mesh: THREE.Object3D | null) {
  mesh?.layers.enable(BLOOM.layer);
}

/** Things that stand in front of a glowing part (the lamp shade): drawn black into the glow, so no light leaks through them. */
const BLOCKERS = new Set<THREE.Mesh>();
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
/** Use as a mesh `ref` on anything that hides a light source from the camera. */
export function bloomBlocker(mesh: THREE.Mesh | null) {
  if (!mesh) return;
  mesh.layers.enable(BLOOM.layer);
  BLOCKERS.add(mesh);
}

/**
 * Desktop: the glowing parts are drawn again into a small picture, blurred over a few even smaller copies and added
 * onto the finished room. The room itself is still drawn straight to the screen (the color grade happens inside each
 * material, see desktopShading.ts): drawing it into an extra picture first cost more than the room itself.
 */
function makeBloom() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(geometry);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const levels = Array.from(
    { length: BLOOM.levels },
    () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }),
  );

  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) =>
    new THREE.ShaderMaterial({ vertexShader: FULL_SCREEN, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending, toneMapped: false });
  // Shrink (blurs as it goes)
  const down = pass(
    `uniform sampler2D source; uniform vec2 texel; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(source, vUv).rgb * 4.0;
      c += texture2D(source, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(source, vUv + texel * vec2(1.0, -1.0)).rgb;
      c += texture2D(source, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(source, vUv + texel * vec2(1.0, 1.0)).rgb;
      gl_FragColor = vec4(c / 8.0, 1.0);
    }`,
    { source: { value: null }, texel: { value: new THREE.Vector2() } },
  );
  // Grow back, added onto the next larger copy
  const up = pass(
    `uniform sampler2D source; uniform vec2 texel; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(source, vUv + texel * vec2(-2.0, 0.0)).rgb + texture2D(source, vUv + texel * vec2(2.0, 0.0)).rgb;
      c += texture2D(source, vUv + texel * vec2(0.0, -2.0)).rgb + texture2D(source, vUv + texel * vec2(0.0, 2.0)).rgb;
      c += (texture2D(source, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(source, vUv + texel * vec2(1.0, -1.0)).rgb
        + texture2D(source, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(source, vUv + texel * vec2(1.0, 1.0)).rgb) * 2.0;
      gl_FragColor = vec4(c / 12.0, 1.0);
    }`,
    { source: { value: null }, texel: { value: new THREE.Vector2() } },
    THREE.AdditiveBlending,
  );
  // Onto the screen: added, and softly limited so even the bulb's glow never turns into a flat white blob
  const add = pass(
    `uniform sampler2D source; uniform float strength; varying vec2 vUv;
    void main() {
      gl_FragColor = vec4(1.0 - exp(-texture2D(source, vUv).rgb * strength), 1.0);
    }`,
    { source: { value: levels[0].texture }, strength: { value: 0.3 } },
    THREE.AdditiveBlending,
  );

  return { scene, camera, mesh, levels, down, up, add, geometry };
}

/**
 * Phones (calm mode). The canvas keeps its full size; moving frames are drawn smaller (`lowFrame.scale`, MOVING_DPR in
 * PaceFrames) into a picture with its depth, then scaled up onto the canvas in one pass that also adds camera motion
 * blur: for every pixel, its point in the room is found from the depth and placed where the previous frame's camera saw
 * it, and the pixel is smeared along that path on screen (`samples` taps, `shutter` of the way, at most `longest` of
 * the screen), times the strength PaceFrames eases in and out. Only the camera moves on phones, so this is the whole
 * motion. When the view stops, the sharp frame is drawn once into a second, full-size picture and the same pass fades
 * from the last moving picture to it (SETTLE_FADE in PaceFrames), then shows it. (Resizing the canvas for every flight
 * and copying it into a 2D canvas for the fade were stutters on iPhones, 2026-12-29.)
 */
const MOTION_BLUR = { samples: 8, shutter: 0.6, longest: 0.05 };

function makePhoneFrames() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const picture = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const target = new THREE.WebGLRenderTarget(1, 1, { ...picture, depthTexture: new THREE.DepthTexture(1, 1) });
  const sharp = new THREE.WebGLRenderTarget(1, 1, picture);
  const material = new THREE.ShaderMaterial({
    vertexShader: FULL_SCREEN,
    fragmentShader: `uniform sampler2D source; uniform sampler2D depth; uniform sampler2D sharp; uniform mat4 toWorld;
      uniform mat4 before; uniform float amount; uniform float longest; uniform float mixT; varying vec2 vUv;
      void main() {
        vec3 c;
        if (amount > 0.0) {
          float z = texture2D(depth, vUv).x;
          vec4 world = toWorld * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
          world /= world.w;
          vec4 then = before * world;
          vec2 path = (vUv - (then.xy / then.w * 0.5 + 0.5)) * amount;
          float length2 = length(path);
          if (length2 > longest) path *= longest / length2;
          // A different start along the path per pixel hides the steps between the taps.
          float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec3 sum = vec3(0.0);
          for (int i = 0; i < ${MOTION_BLUR.samples}; i++) {
            float t = (float(i) + jitter) / float(${MOTION_BLUR.samples}) - 0.5;
            sum += texture2D(source, vUv - path * t).rgb;
          }
          c = sum / float(${MOTION_BLUR.samples});
        } else c = texture2D(source, vUv).rgb;
        if (mixT > 0.0) c = mix(c, texture2D(sharp, vUv).rgb, mixT);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    uniforms: {
      source: { value: target.texture },
      depth: { value: target.depthTexture },
      sharp: { value: sharp.texture },
      toWorld: { value: new THREE.Matrix4() },
      before: { value: new THREE.Matrix4() },
      amount: { value: 0 },
      longest: { value: MOTION_BLUR.longest },
      mixT: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return { scene, camera, target, sharp, material, geometry, before: new THREE.Matrix4(), seen: false, sharpFor: 0 };
}

/**
 * Draws the room straight to the screen. (It used to go through a chain of full-screen effects, which took about
 * 18 of the 29 ms per frame on a laptop's built-in graphics.) Edges are smoothed by the graphics card itself, the
 * bulb's glow is a picture in Lamp.tsx, and the hover outline costs nothing unless something is hovered.
 */
export function RoomRenderer({ vignette, bloom = 0, grade }: { vignette: number; bloom?: number; grade?: Grade }) {
  const scene = useThree((s) => s.scene);
  const outline = useMemo(makeOutline, []);
  const corners = useMemo(makeVignette, []);
  // Desktop: bloom from the bulb and screens (makeBloom); the color grade is in desktopShading.ts.
  const glow = useMemo(() => (FX.bloom ? makeBloom() : null), []);
  const buffer = useMemo(() => new THREE.Vector2(), []);
  const smear = useMemo(makePhoneFrames, []);
  const renderer = useThree((s) => s.gl);
  // Phones: prepare the motion blur shader now, so the first flight does not wait for it.
  useEffect(() => {
    if (useRoom.getState().calm) renderer.compile(smear.scene, smear.camera);
  }, [renderer, smear]);

  useEffect(() => {
    corners.material.uniforms.darkness.value = vignette;
    if (glow) glow.add.uniforms.strength.value = bloom;
    if (FX.on && grade) setGrade(grade);
  }, [corners, glow, vignette, bloom, grade]);

  useEffect(
    () => () => {
      outline.mask.dispose();
      outline.edge.dispose();
      corners.material.dispose();
      corners.geometry.dispose();
      smear.target.depthTexture?.dispose();
      smear.target.dispose();
      smear.sharp.dispose();
      smear.material.dispose();
      smear.geometry.dispose();
      if (!glow) return;
      glow.levels.forEach((t) => t.dispose());
      [glow.down, glow.up, glow.add].forEach((m) => m.dispose());
      glow.geometry.dispose();
    },
    [outline, corners, glow, smear],
  );

  useFrame(({ gl, camera, size }) => {
    gl.autoClear = true;
    const calm = useRoom.getState().calm;
    const scale = calm ? lowFrame.scale : 1;
    const fading = calm && lowFrame.fadeStart > 0;
    if (scale < 1 || fading) {
      // Phones (makePhoneFrames): the room into a picture, then onto the full-size canvas in one pass.
      gl.getDrawingBufferSize(buffer);
      const u = smear.material.uniforms;
      if (fading) {
        // Going still: the sharp frame once, into its own picture; then fade to it from the last moving picture.
        if (smear.sharpFor !== lowFrame.fadeStart) {
          if (smear.sharp.width !== buffer.x || smear.sharp.height !== buffer.y) smear.sharp.setSize(buffer.x, buffer.y);
          gl.setRenderTarget(smear.sharp);
          gl.render(scene, camera);
          smear.sharpFor = lowFrame.fadeStart;
        }
        const t = Math.min(1, (performance.now() - lowFrame.fadeStart) / lowFrame.fadeMs);
        u.mixT.value = 1 - (1 - t) * (1 - t); // eases out
        u.amount.value = 0;
      } else {
        const w = Math.max(1, Math.round(buffer.x * scale));
        const h = Math.max(1, Math.round(buffer.y * scale));
        if (smear.target.width !== w || smear.target.height !== h) smear.target.setSize(w, h);
        gl.setRenderTarget(smear.target);
        gl.render(scene, camera);
        u.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
        u.before.value.copy(smear.before);
        u.amount.value = smear.seen ? motionBlur.strength * MOTION_BLUR.shutter : 0;
        u.mixT.value = 0;
      }
      gl.setRenderTarget(null);
      gl.render(smear.scene, smear.camera);
    } else gl.render(scene, camera);
    // This frame's camera, for the next frame's blur.
    smear.before.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    smear.seen = true;
    gl.autoClear = false;

    if (glow) {
      // The glowing parts only, at 1/4 size, then blurred down and back up, then added onto the screen
      gl.getDrawingBufferSize(buffer);
      const { levels } = glow;
      if (levels[0].width !== Math.max(1, buffer.x >> 2) || levels[0].height !== Math.max(1, buffer.y >> 2)) {
        levels.forEach((t, i) => t.setSize(Math.max(1, buffer.x >> (i + 2)), Math.max(1, buffer.y >> (i + 2))));
      }
      const background = scene.background;
      scene.background = null;
      camera.layers.set(BLOOM.layer);
      // Blockers are drawn black: the bulb behind the shade adds nothing where the shade covers it.
      const looks = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
      BLOCKERS.forEach((mesh) => {
        looks.set(mesh, mesh.material);
        mesh.material = BLACK;
      });
      gl.setRenderTarget(levels[0]);
      gl.setClearColor(0x000000, 1); // black, not the room's background color (the next frame sets that again)
      gl.clear();
      gl.render(scene, camera);
      looks.forEach((material, mesh) => (mesh.material = material));
      camera.layers.set(0);
      scene.background = background;

      const draw = (material: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, clear: boolean) => {
        material.uniforms.source.value = from.texture;
        material.uniforms.texel.value.set(1 / from.width, 1 / from.height);
        glow.mesh.material = material;
        gl.setRenderTarget(to);
        if (clear) gl.clear();
        gl.render(glow.scene, glow.camera);
      };
      for (let i = 1; i < levels.length; i++) draw(glow.down, levels[i - 1], levels[i], true);
      for (let i = levels.length - 1; i > 0; i--) draw(glow.up, levels[i], levels[i - 1], false);

      gl.setRenderTarget(null);
      glow.mesh.material = glow.add;
      gl.render(glow.scene, glow.camera);
      GRADE_UNIFORMS.gradeSeed.value = (GRADE_UNIFORMS.gradeSeed.value + 17.13) % 1000; // the film grain moves
    }

    const hovered = useRoom.getState().hovered;
    const object = hovered ? scene.getObjectByName(`interactive-${hovered}`) : undefined;
    if (object) {
      object.traverse((o) => o.layers.enable(HOVER_LAYER));
      const background = scene.background;
      scene.background = null;
      camera.layers.set(HOVER_LAYER);
      scene.overrideMaterial = outline.mask;
      gl.render(scene, camera);
      scene.overrideMaterial = outline.edge;
      for (let i = 0; i < OUTLINE.directions; i++) {
        const angle = (i / OUTLINE.directions) * Math.PI * 2;
        outline.edge.uniforms.shift.value.set((Math.cos(angle) * OUTLINE.width * 2) / size.width, (Math.sin(angle) * OUTLINE.width * 2) / size.height);
        gl.render(scene, camera);
      }
      scene.overrideMaterial = null;
      scene.background = background;
      camera.layers.set(0);
      object.traverse((o) => o.layers.disable(HOVER_LAYER));
    }

    gl.render(corners.scene, camera);
    gl.autoClear = true;
  }, 1);

  return null;
}
