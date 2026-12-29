import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Phones only: swaps every "realistic" (standard) material for a simpler matte one with the same color.
 * The room is matte almost everywhere, so it looks nearly the same, but each pixel costs much less to light.
 * Shiny bits (glasses rims, the lens, the visor) lose their small highlights.
 */
export function CheapMaterials() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const swapped: [THREE.Mesh, THREE.Material][] = [];
    const made = new Map<THREE.Material, THREE.MeshLambertMaterial>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      const old = mesh.material;
      if (!mesh.isMesh || !(old instanceof THREE.MeshStandardMaterial)) return;
      let cheap = made.get(old);
      if (!cheap) {
        cheap = new THREE.MeshLambertMaterial({
          color: old.color,
          vertexColors: old.vertexColors, // merged meshes on phones keep their colors in the vertices (StaticMerge)
          map: old.map,
          emissive: old.emissive,
          emissiveIntensity: old.emissiveIntensity,
          flatShading: old.flatShading,
          side: old.side,
          transparent: old.transparent,
          opacity: old.opacity,
        });
        made.set(old, cheap);
      }
      mesh.material = cheap;
      swapped.push([mesh, old]);
    });
    return () => {
      swapped.forEach(([mesh, old]) => (mesh.material = old));
      made.forEach((m) => m.dispose());
    };
  }, [scene]);
  return null;
}
