"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Performance helper for parts of the room that never move relative to each other.
 *
 * Every small box (a desk leg, a book, a chair spoke) is normally its own draw call, drawn twice per frame
 * (once for the picture, once for the lamp's shadow). This component combines all plain, same-looking meshes
 * inside it into one mesh per look (same color, roughness, shading and shadow settings), so they cost one draw
 * call each. It looks exactly the same: the originals are only hidden, not changed.
 *
 * Only wrap things that do not animate on their own. The whole group may still move (the chair swivels, a hop),
 * because the combined meshes live inside it.
 */
export function StaticMerge({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const root = group.current;
    if (!root) return;
    root.updateWorldMatrix(true, true);
    const toLocal = root.matrixWorld.clone().invert();

    type Bucket = {
      material: THREE.MeshStandardMaterial;
      castShadow: boolean;
      receiveShadow: boolean;
      geometries: THREE.BufferGeometry[];
      meshes: THREE.Mesh[];
    };
    const buckets = new Map<string, Bucket>();

    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible || mesh.userData.bake) return; // (baked surfaces on phones stay separate)
      const material = mesh.material;
      // Leave anything special as it is: textures, transparency, glowing parts, several materials.
      if (Array.isArray(material) || !(material instanceof THREE.MeshStandardMaterial)) return;
      if (material.map || material.transparent || (material.emissiveIntensity > 0 && material.emissive.getHex() !== 0)) return;

      const key = [material.color.getHex(), material.roughness, material.metalness, material.flatShading, material.side, mesh.castShadow, mesh.receiveShadow].join("|");
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, geometries: [], meshes: [] };
        buckets.set(key, bucket);
      }

      // Same vertex layout for everything (position + normal), with the mesh's placement baked in.
      const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", source.getAttribute("position").clone());
      geometry.setAttribute("normal", source.getAttribute("normal").clone());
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
      const mesh = new THREE.Mesh(geometry, bucket.material.clone());
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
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
  }, []);

  return <group ref={group}>{children}</group>;
}
