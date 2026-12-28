import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ROOM, RUG } from "@/config/scene.config";
import { bakeState } from "./PaceFrames";

/**
 * Phones only: baked lighting for the big surfaces (floor, both walls with their skirting, the rug).
 *
 * Their light and shadows are drawn once into a picture each (looking straight at the surface), and between bakes
 * they are shown as plain pictures that need no lighting at all. These surfaces fill most of the screen, so most
 * pixels cost a texture lookup instead of five lights and a shadow lookup.
 *
 * The bake uses every light; the fill light and the bulb's glow light (`userData.bakeOnly`) are switched on only for
 * the bake, so every other object on phones is lit by three lights instead of five.
 *
 * A bake happens on the first frame and whenever the shadows are redrawn (something moved, day / night), just
 * before that frame is drawn, so the screen never shows old light. Meshes take part with `userData.bake` (Room.tsx).
 */
type Target = {
  key: string;
  center: THREE.Vector3;
  /** Direction from the surface toward the viewer. */
  normal: THREE.Vector3;
  up: THREE.Vector3;
  width: number;
  height: number;
  pixels: [number, number];
};

const L = ROOM.wallLength;
const H = ROOM.height;
const RUG_TOP = 0.0172;
const rugUp = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), RUG.rotationY);

const TARGETS: Target[] = [
  { key: "floor", center: new THREE.Vector3(-L / 2, 0, L / 2), normal: new THREE.Vector3(0, 1, 0), up: new THREE.Vector3(0, 0, -1), width: L, height: L, pixels: [1024, 1024] },
  { key: "rug", center: new THREE.Vector3(RUG.position[0], RUG_TOP, RUG.position[2]), normal: new THREE.Vector3(0, 1, 0), up: rugUp, width: RUG.size[0], height: RUG.size[1], pixels: [512, 374] },
  { key: "wallLeft", center: new THREE.Vector3(-L / 2, H / 2, 0.001), normal: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0), width: L, height: H, pixels: [1024, 624] },
  { key: "wallRight", center: new THREE.Vector3(-0.001, H / 2, L / 2), normal: new THREE.Vector3(-1, 0, 0), up: new THREE.Vector3(0, 1, 0), width: L, height: H, pixels: [1024, 624] },
];

export function BakedLighting() {
  const scene = useThree((s) => s.scene);

  const baked = useMemo(
    () =>
      TARGETS.map((t) => {
        const target = new THREE.WebGLRenderTarget(t.pixels[0], t.pixels[1], {
          type: THREE.HalfFloatType, // smooth dark gradients (8 bits of linear light would band at night)
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
        });
        const camera = new THREE.OrthographicCamera(-t.width / 2, t.width / 2, t.height / 2, -t.height / 2, 0.01, 6);
        camera.position.copy(t.center).addScaledVector(t.normal, 3);
        camera.up.copy(t.up);
        camera.lookAt(t.center);
        camera.updateMatrixWorld();
        // The picture is shown on a plane facing the same way as the camera, so it lines up exactly.
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(t.width, t.height), new THREE.MeshBasicMaterial({ map: target.texture }));
        plane.position.copy(t.center);
        plane.quaternion.copy(camera.quaternion);
        plane.visible = false;
        plane.name = `baked-${t.key}`;
        return { ...t, target, camera, plane, meshes: [] as THREE.Mesh[] };
      }),
    [],
  );

  useEffect(() => {
    baked.forEach((b) => scene.add(b.plane));
    bakeState.due = true;
    return () => {
      baked.forEach((b) => {
        scene.remove(b.plane);
        b.meshes.forEach((m) => (m.visible = true));
        b.target.dispose();
        b.plane.geometry.dispose();
        (b.plane.material as THREE.Material).dispose();
      });
    };
  }, [baked, scene]);

  // Before the room is drawn (RoomRenderer draws at priority 1), after PaceFrames decided about the shadows.
  useFrame(({ gl, camera }) => {
    if (!bakeState.due) return;
    bakeState.due = false;

    const all: THREE.Object3D[] = [];
    const bakeOnly: THREE.Object3D[] = [];
    const noBake: THREE.Light[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh || (o as THREE.Sprite).isSprite) all.push(o);
      if ((o as THREE.Light).isLight && o.userData.bakeOnly) bakeOnly.push(o);
      if ((o as THREE.Light).isLight && o.userData.noBake) noBake.push(o as THREE.Light);
    });
    baked.forEach((b) => (b.meshes = all.filter((o) => o.userData.bake === b.key) as THREE.Mesh[]));
    if (baked.some((b) => b.meshes.length === 0)) {
      bakeState.due = true; // the room is not there yet
      return;
    }

    // 1. The shadow pictures need every caster in the room: draw the room once, tiny, with everything showing.
    baked.forEach((b) => {
      b.plane.visible = false;
      b.meshes.forEach((m) => (m.visible = true));
    });
    const background = scene.background;
    scene.background = null;
    const before = gl.getRenderTarget();
    const tiny = scratch();
    gl.setRenderTarget(tiny);
    gl.render(scene, camera);

    // 2. Each surface alone, straight on, with the shadows from step 1.
    const shown = all.map((o) => o.visible);
    const clear = gl.getClearColor(new THREE.Color());
    const clearAlpha = gl.getClearAlpha();
    gl.setClearColor(0x000000, 0);
    bakeOnly.forEach((l) => (l.visible = true));
    // Lights that change while the view moves stay out of the pictures (dimmed, not hidden: the light count stays the
    // same, so no shader has to be compiled again)
    const dimmed = noBake.map((l) => l.intensity);
    noBake.forEach((l) => (l.intensity = 0));
    baked.forEach((b) => {
      all.forEach((o) => (o.visible = o.userData.bake === b.key));
      gl.setRenderTarget(b.target);
      gl.clear();
      gl.render(scene, b.camera);
    });
    bakeOnly.forEach((l) => (l.visible = false));
    noBake.forEach((l, i) => (l.intensity = dimmed[i]));
    all.forEach((o, i) => (o.visible = shown[i]));
    gl.setClearColor(clear, clearAlpha);
    gl.setRenderTarget(before);
    scene.background = background;

    // 3. Show the pictures instead of the lit surfaces.
    baked.forEach((b) => {
      b.meshes.forEach((m) => (m.visible = false));
      b.plane.visible = true;
    });
  }, 0.5);

  return null;
}

let tinyTarget: THREE.WebGLRenderTarget | null = null;
function scratch() {
  if (!tinyTarget) tinyTarget = new THREE.WebGLRenderTarget(4, 4);
  return tinyTarget;
}
