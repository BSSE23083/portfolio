"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useRoom } from "../store";

/**
 * Performance helper for parts of the room that never move relative to each other.
 *
 * Every small box (a desk leg, a book, a chair spoke) is normally its own draw call, drawn twice per frame
 * (once for the picture, once for the lamp's shadow). This component combines all plain, same-looking meshes
 * inside it into one mesh per look (same color, roughness, shading and shadow settings), so they cost one draw
 * call each. It looks exactly the same: the originals are only hidden, not changed.
 *
 * Phones (calm mode): every material there becomes the same plain matte one (CheapMaterials.tsx), so colors need
 * not be kept apart: each mesh's color is written into its vertices and everything with the same shading and
 * shadow settings becomes one mesh, whatever its color. (2026-12-29: the detailed camera, laptop and books had
 * doubled the draw calls per frame on phones.)
 *
 * Only wrap things that do not animate on their own. The whole group may still move (the chair swivels, a hop),
 * because the combined meshes live inside it.
 *  - `phoneOnly`: merge only on phones, for things that animate on desktop but hold still on phones (him, the books).
 *  - `late`: merge a few frames after loading, once those things have been put into their pose.
 */
export function StaticMerge({ children, phoneOnly = false, late = false }: { children: ReactNode; phoneOnly?: boolean; late?: boolean }) {
  const group = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const root = group.current;
    const calm = useRoom.getState().calm;
    if (!root || (phoneOnly && !calm)) return;
    if (!late) return merge(root, calm);
    let undo: (() => void) | undefined;
    let frames = 3; // his pose is set on the first frame (Character.tsx)
    let id = requestAnimationFrame(function wait() {
      if (--frames > 0) id = requestAnimationFrame(wait);
      else undo = merge(root, calm);
    });
    return () => {
      cancelAnimationFrame(id);
      undo?.();
    };
  }, [phoneOnly, late]);

  return <group ref={group}>{children}</group>;
}

type Look = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;

function merge(root: THREE.Group, calm: boolean) {
  root.updateWorldMatrix(true, true);
  const toLocal = root.matrixWorld.clone().invert();

  type Bucket = { material: Look; castShadow: boolean; receiveShadow: boolean; geometries: THREE.BufferGeometry[]; meshes: THREE.Mesh[] };
  const buckets = new Map<string, Bucket>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || mesh.userData.bake) return; // (baked surfaces on phones stay separate)
    const material = mesh.material;
    // Leave anything special as it is: textures, transparency, glowing parts, several materials.
    if (Array.isArray(material) || !(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial)) return;
    if (material.map || material.transparent || material.vertexColors || (material.emissiveIntensity > 0 && material.emissive.getHex() !== 0)) return;

    const shading = [material.type, material.flatShading, material.side, mesh.castShadow, mesh.receiveShadow];
    const roughness = material instanceof THREE.MeshStandardMaterial ? [material.roughness, material.metalness] : [];
    const key = (calm ? shading : [material.color.getHex(), ...roughness, ...shading]).join("|");
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { material, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, geometries: [], meshes: [] };
      buckets.set(key, bucket);
    }

    // Same vertex layout for everything (position + normal, and the color on phones), with the mesh's placement baked in.
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", source.getAttribute("position").clone());
    geometry.setAttribute("normal", source.getAttribute("normal").clone());
    if (calm) {
      const count = geometry.getAttribute("position").count;
      const colors = new Float32Array(count * 3);
      const { r, g, b } = material.color; // (linear, as the shader expects)
      for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    }
    source.dispose();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld));
    bucket.geometries.push(geometry);
    bucket.meshes.push(mesh);
  });

  const merged: THREE.Mesh[] = [];
  const hiddenNow: THREE.Mesh[] = [];
  for (const bucket of buckets.values()) {
    // A single mesh gains nothing from merging: keep the original as it is.
    const geometry = bucket.geometries.length >= 2 ? mergeGeometries(bucket.geometries) : null;
    bucket.geometries.forEach((g) => g.dispose());
    if (!geometry) continue;
    const material = bucket.material.clone();
    if (calm) {
      material.color.setRGB(1, 1, 1);
      material.vertexColors = true;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.layers.mask = bucket.meshes[0].layers.mask;
    mesh.raycast = () => {}; // the pointer is tested against the (simpler, hidden) originals
    merged.push(mesh);
    hiddenNow.push(...bucket.meshes);
  }

  // The originals stay in the scene (hidden), so nothing else in the code needs to change.
  hiddenNow.forEach((mesh) => (mesh.visible = false));
  merged.forEach((mesh) => root.add(mesh));

  return () => {
    merged.forEach((mesh) => {
      root.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });
    hiddenNow.forEach((mesh) => (mesh.visible = true));
  };
}
