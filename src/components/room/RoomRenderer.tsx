import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useRoom } from "../store";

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

/**
 * Draws the room straight to the screen. (It used to go through a chain of full-screen effects, which took about
 * 18 of the 29 ms per frame on a laptop's built-in graphics.) Edges are smoothed by the graphics card itself, the
 * bulb's glow is a picture in Lamp.tsx, and the hover outline costs nothing unless something is hovered.
 */
export function RoomRenderer({ vignette }: { vignette: number }) {
  const scene = useThree((s) => s.scene);
  const outline = useMemo(makeOutline, []);
  const corners = useMemo(makeVignette, []);

  useEffect(() => {
    corners.material.uniforms.darkness.value = vignette;
  }, [corners, vignette]);

  useEffect(
    () => () => {
      outline.mask.dispose();
      outline.edge.dispose();
      corners.material.dispose();
      corners.geometry.dispose();
    },
    [outline, corners],
  );

  useFrame(({ gl, camera, size }) => {
    gl.autoClear = true;
    gl.render(scene, camera);
    gl.autoClear = false;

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
