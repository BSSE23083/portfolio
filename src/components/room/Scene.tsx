"use client";

import { memo, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import { CAMERA, LIGHTS, SEAT, flight } from "@/config/scene.config";
import { DEVICE_SCREENS, deviceFill, OBJECTS, type DeviceName, type ObjectId } from "@/config/objects";
import { useRoom } from "../store";
import { Room } from "./Room";
import { Curtains } from "./Curtains";
import { Desk, DESK_TOP, RISER_TOP } from "./Desk";
import { Monitor } from "./Monitor";
import { Holder, Sketchbook, Speaker, VRHeadset } from "./DeskObjects";
import { Books, DSLRCamera, Laptop, Phone } from "./Devices";
import { Chair } from "./Chair";
import { Character } from "./Character";
import { Lamp } from "./Lamp";
import { Interactive } from "./Interactive";
import { Trophies } from "./Trophies";
import { StaticMerge } from "./StaticMerge";
import { RoomRenderer } from "./RoomRenderer";
import { CheapMaterials } from "./CheapMaterials";
import { DETAIL, FX } from "./detail";
import { changedAtOnce, reportIfMoved } from "./PaceFrames";

const damp = THREE.MathUtils.damp;
/** Phones: things on this layer are not seen by the camera but still cast shadows (lights' shadow cameras see it). */
const OFF_CAMERA = 4;

// Camera moves follow real time even if a frame is slow (no slow-motion catch-up).
gsap.ticker.lagSmoothing(0);

/** True while the camera is at this object. Small parts listen to this, so a move never re-renders the whole room. */
const useFocused = (id: string) => useRoom((s) => s.focus === id);
/**
 * True while the camera is at this object and it may move. Phones (calm) hold every object and Abdul still (2026-12-28,
 * Abdul: moving things move their shadows, which looks bad on a phone): no book sliding out, no page turning, no wave,
 * no swivel. (The phone's screen still lights up: that is not a movement.)
 */
const useMovesAt = (id: string) => useRoom((s) => s.focus === id && !s.calm);
// (About on phones: he stays exactly as he sits at the desk, only the camera moves. Abdul, 2026-12-28.)
const PulledBooks = () => <Books pulled={useMovesAt("books")} />;
const LitPhone = () => <Phone on={useFocused("phone")} />;
const FlippingSketchbook = () => <Sketchbook flipping={useMovesAt("sketchbook")} />;
const showMonitor = () => useRoom.getState().setFocus("monitor", "click");

/**
 * `lite` (phones): a smaller shadow picture and simpler matte materials.
 * Memoized, and it does not listen to the camera's stop: re-rendering the whole room at the start of every move
 * cost a visible stutter on phones.
 */
export const Scene = memo(function Scene({ lite = false }: { lite?: boolean }) {
  const theme = useRoom((s) => s.theme);
  const toggleTheme = useRoom((s) => s.toggleTheme);
  const lights = LIGHTS[theme];
  // Phones: the fill light and the bulb's glow light only light the baked floor and walls (BakedLighting.tsx); every
  // other object gets three lights instead of five.
  const calm = useRoom((s) => s.calm);
  // Day / night: redraw the shadows and the baked floor and walls with the new lights (after they are applied)
  useEffect(() => changedAtOnce(), [theme]);

  return (
    <>
      <color attach="background" args={[lights.background]} />
      <CameraRig />
      {process.env.NODE_ENV === "development" && <DevStillCapture />}

      {/* Lighting: cool, dim fill from the window side; the lamp adds the warm pool */}
      {DETAIL.on ? (
        // Desktop: surfaces facing up get the room's light, surfaces facing down a warmer bounce from the floor
        <hemisphereLight color={lights.ambient.color} groundColor={lights.ambient.ground} intensity={lights.ambient.intensity * 1.2} />
      ) : (
        <ambientLight color={lights.ambient.color} intensity={lights.ambient.intensity} />
      )}
      <directionalLight color={lights.moon.color} intensity={lights.moon.intensity} position={lights.moon.position} />
      {FX.lights && <directionalLight color={lights.key.color} intensity={lights.key.intensity} position={lights.key.position} />}
      <directionalLight color={lights.fill.color} intensity={lights.fill.intensity} position={lights.fill.position} visible={!calm} userData={{ bakeOnly: calm }} />
      <Lamp theme={theme} onPull={toggleTheme} lite={lite} bakeOnlyGlow={calm} />

      {/* Parts that never move are combined into a few meshes (fewer draw calls, same look) */}
      <StaticMerge>
        <Room theme={theme} />
        <Curtains />
      </StaticMerge>
      <Trophies />

      <Desk>
        {/* On the riser, left to right */}
        <StaticMerge>
          <Speaker position={[-0.53, RISER_TOP, -0.2]} rotation={[0, 0.25, 0]} />
          <Holder kind="pencils" position={[-0.435, RISER_TOP, -0.19]} />
          <Speaker size={[0.07, 0.07, 0.07]} position={[-0.31, RISER_TOP, -0.17]} rotation={[0, 0.3, 0]} />
          <Speaker position={[0.262, RISER_TOP, -0.2]} rotation={[0, -0.15, 0]} />
          <Holder kind="brushes" position={[0.35, RISER_TOP, -0.2]} />
          <Holder kind="pencils" position={[0.385, RISER_TOP, -0.125]} scale={0.55} />
        </StaticMerge>
        {/* Clicking the laptop flies to the monitor (same section). His hands rest on it, so it never hops. */}
        <Interactive id="laptop" labelY={0.3} bounce={0} onActivate={showMonitor} position={[0.04, DESK_TOP, 0.13]}>
          <Laptop />
        </Interactive>
        <Interactive id="monitor" labelY={0.56} position={[-0.07, RISER_TOP, -0.2]} rotation={[0, 0.1, 0]}>
          <Monitor />
        </Interactive>
        <Interactive id="books" labelY={0.36} position={[0.42, RISER_TOP, -0.2]}>
          <PulledBooks />
        </Interactive>

        {/* On the desktop */}
        {/* Its top points away along the camera's line of sight, so the flight down to its screen does not roll */}
        <Interactive id="phone" labelY={0.14} position={[-0.5, DESK_TOP, -0.02]} rotation={[0, -0.98, 0]}>
          <LitPhone />
        </Interactive>
        <Interactive id="camera" labelY={0.22} position={[-0.3, DESK_TOP, -0.028]} rotation={[0, -1.25, 0]}>
          <DSLRCamera />
        </Interactive>
        <Interactive id="sketchbook" labelY={0.14} position={[-0.33, DESK_TOP, 0.19]} rotation={[0, 0.05, 0]} scale={0.78}>
          <FlippingSketchbook />
        </Interactive>
        <Interactive id="vr" labelY={0.22} position={[0.4, DESK_TOP, 0.13]} rotation={[0, -0.35, 0]}>
          <VRHeadset />
        </Interactive>
      </Desk>

      <SeatedAbdul />

      {lite && <CheapMaterials />}
      <RoomRenderer vignette={lights.vignette} bloom={lights.bloom} grade={lights.grade} />
    </>
  );
});

/**
 * Development only: when "P" is pressed, saves the frame that was just drawn as public/room-still.jpg.
 * It runs after the effects have rendered (priority 2), while the picture is still in the canvas.
 */
function DevStillCapture() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const wanted = useRef(false);
  useEffect(() => {
    // Development only: the "measure-scene" event logs every mesh's world bounds by color (for checking clipping).
    const measure = (event: Event) => {
      const only = (event as CustomEvent<string[] | undefined>).detail; // optional list of hex colors to include
      scene.updateMatrixWorld(true);
      const rows: string[] = [];
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        const material = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (!mesh.isMesh || !material?.color) return;
        if (only && !only.includes(material.color.getHexString())) return;
        mesh.geometry.computeBoundingBox();
        const b = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
        const f = (n: number) => n.toFixed(3);
        rows.push(`${material.color.getHexString()} min(${f(b.min.x)},${f(b.min.y)},${f(b.min.z)}) max(${f(b.max.x)},${f(b.max.y)},${f(b.max.z)})`);
      });
      console.info("scene-bounds\n" + rows.join("\n"));
    };
    window.addEventListener("measure-scene", measure);
    return () => window.removeEventListener("measure-scene", measure);
  }, [scene]);
  useEffect(() => {
    const request = () => (wanted.current = true);
    window.addEventListener("capture-still", request);
    return () => window.removeEventListener("capture-still", request);
  }, []);
  // Development only: the "trace-zoom" event logs, frame by frame, how large the selected object appears
  // (1 / (distance × tan(fov/2))). During a fly-in it should only grow; a dip means a zoom-out glitch.
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  // It starts by itself whenever the camera flies to an object; "trace-zoom" is kept for manual use.
  const zoomTrace = useRef<{ id: string; values: number[]; start: number } | null>(null);
  const lastFocus = useRef<string | null>(null);
  useEffect(() => {
    const begin = () => (zoomTrace.current = { id: "manual", values: [], start: performance.now() });
    window.addEventListener("trace-zoom", begin);
    return () => window.removeEventListener("trace-zoom", begin);
  }, []);
  useFrame(() => {
    const focus = useRoom.getState().focus;
    if (focus !== lastFocus.current) {
      lastFocus.current = focus;
      zoomTrace.current = focus ? { id: focus, values: [], start: performance.now() } : null;
    }
    const trace = zoomTrace.current;
    const stop = focus ? OBJECTS[focus].camera : null;
    if (!trace || !stop) return;
    const distance = camera.position.distanceTo(new THREE.Vector3(...stop.target));
    trace.values.push(1 / (distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
    if (performance.now() - trace.start > (flight(useRoom.getState().calm).duration + 0.2) * 1000) {
      // Worst moment where the object looked smaller than it already had: 0% = it only ever grew.
      let peak = trace.values[0];
      let worst = 0;
      for (const v of trace.values) {
        peak = Math.max(peak, v);
        worst = Math.max(worst, 1 - v / peak);
      }
      const v = trace.values;
      console.info(`zoom-trace ${trace.id}: ${v[0].toFixed(2)} -> ${v[v.length - 1].toFixed(2)} in ${v.length} frames, worst shrink ${(worst * 100).toFixed(1)}%`);
      zoomTrace.current = null;
    }
  });

  // Development only: "measure-gpu" draws 60 frames as fast as possible and logs the real time per frame
  // (reading one pixel back makes the browser wait until the graphics card is done).
  const advance = useThree((state) => state.advance);
  useEffect(() => {
    const run = () => {
      const ctx = gl.getContext();
      const pixel = new Uint8Array(4);
      const info = ctx.getExtension("WEBGL_debug_renderer_info");
      const draw = () => {
        advance(performance.now());
        ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, pixel);
      };
      for (let i = 0; i < 6; i++) draw();
      const start = performance.now();
      for (let i = 0; i < 60; i++) draw();
      const ms = (performance.now() - start) / 60;
      console.info(`gpu: ${ms.toFixed(2)} ms/frame at ${gl.domElement.width}x${gl.domElement.height}, ${info ? ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) : "?"}`);
    };
    window.addEventListener("measure-gpu", run);
    return () => window.removeEventListener("measure-gpu", run);
  }, [gl, advance]);

  // Development only: the "measure-perf" event logs draw calls, triangles and CPU time over the next 60 frames.
  const perf = useRef<{ frames: number; start: number; cpu: number; calls: number; tris: number } | null>(null);
  useEffect(() => {
    const begin = () => {
      gl.info.autoReset = false;
      perf.current = { frames: 0, start: 0, cpu: 0, calls: 0, tris: 0 };
    };
    window.addEventListener("measure-perf", begin);
    return () => window.removeEventListener("measure-perf", begin);
  }, [gl]);
  useFrame(() => {
    if (!perf.current) return;
    gl.info.reset();
    perf.current.start = performance.now();
  }, -100);
  useFrame(() => {
    const p = perf.current;
    if (p) {
      p.frames++;
      p.cpu += performance.now() - p.start;
      p.calls += gl.info.render.calls;
      p.tris += gl.info.render.triangles;
      if (p.frames >= 60) {
        console.info(
          `perf: ${(p.calls / p.frames).toFixed(0)} draw calls/frame, ${(p.tris / p.frames / 1000).toFixed(0)}k triangles/frame, ` +
            `${(p.cpu / p.frames).toFixed(2)} ms CPU/frame, ${gl.info.programs?.length} shader programs, ` +
            `${gl.info.memory.geometries} geometries, ${gl.info.memory.textures} textures`,
        );
        gl.info.autoReset = true;
        perf.current = null;
      }
    }
    if (!wanted.current) return;
    wanted.current = false;
    const dataUrl = gl.domElement.toDataURL("image/jpeg", 0.86);
    fetch("/api/dev-still", { method: "POST", body: JSON.stringify({ dataUrl }) })
      .then((r) => r.text())
      .then((text) => console.info("room still saved", text));
  }, 2);
  return null;
}

/** Chair + character. When selected, the chair swivels toward the camera and he waves. */
function SeatedAbdul() {
  const waving = useMovesAt("character");
  // In front of the monitor or laptop the camera would be where his head is: he swivels away from the desk.
  // (Phones: he stays still and is hidden instead, below.)
  const away = useRoom((s) => s.focus === "monitor" || s.focus === "laptop");
  const still = useRoom((s) => s.calm);
  const turned = (waving || away) && !still;
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const faceLight = useRef<THREE.PointLight>(null);
  const lastSeat = useRef<number[]>([]);
  const screenAt = useRef(new THREE.Vector3());

  useFrame(({ camera, scene }, dt) => {
    // A soft warm light on his face fades in while he waves (otherwise he is a silhouette against the lamp).
    // Phones (calm): no movement at all; he is set straight into his pose, and changedAtOnce() redraws the shadows.
    const calm = useRoom.getState().calm;
    const ease = (value: number, target: number, rate = 3.2) => (calm ? target : damp(value, target, rate, dt));
    if (faceLight.current) faceLight.current.intensity = ease(faceLight.current.intensity, waving ? 1.6 : 0, 3);
    if (!group.current) return;
    const g = group.current;
    const turnTo = turned ? SEAT.waveRotationY : SEAT.rotationY;
    const slideTo = SEAT.position[2] + (turned ? SEAT.waveSlideBack : 0);
    if (calm && (g.rotation.y !== turnTo || g.position.z !== slideTo)) changedAtOnce();
    g.rotation.y = ease(g.rotation.y, turnTo);
    g.position.z = ease(g.position.z, slideTo);
    // Upright views (phones) need the camera far back to fit the wide monitor or laptop, and he would stand between
    // the camera and the screen: he is hidden once the camera is in front of him on its way in.
    let hidden = false;
    if (away) {
      const screen = scene.getObjectByName(useRoom.getState().focus === "laptop" ? "screen-laptop" : "screen-monitor");
      if (screen) hidden = camera.position.z > g.position.z - 0.35 && camera.position.distanceTo(screen.getWorldPosition(screenAt.current)) < 1.7;
    }
    // Only the chair and body are hidden, never the face light: a light that comes or goes changes the light count,
    // and every material's shader would be compiled again (a half-second freeze the first time).
    if (body.current && calm) {
      // Phones: hidden from the camera only (another layer), still in the lamp's shadow picture: his shadow stays as it
      // is, so nothing has to be redrawn in the middle of the flight (that redraw was a visible stutter, 2026-12-29).
      // From in front of the monitor his shadow is out of view.
      const seen = body.current.userData.hiddenFromView !== true;
      if (seen === hidden) {
        body.current.userData.hiddenFromView = hidden;
        body.current.traverse((o) => (hidden ? (o.layers.disable(0), o.layers.enable(OFF_CAMERA)) : (o.layers.enable(0), o.layers.disable(OFF_CAMERA))));
        scene.traverse((o) => (o as THREE.SpotLight).shadow?.camera.layers.enable(OFF_CAMERA));
      }
    } else if (body.current && body.current.visible === hidden) {
      body.current.visible = !hidden;
      changedAtOnce(); // his shadow comes or goes
    }
    reportIfMoved(lastSeat.current, [g.rotation.y, g.position.z]); // the chair swivels: shadows change
  });

  return (
    <group ref={group} position={SEAT.position} rotation={[0, SEAT.rotationY, 0]}>
      {/* (left out of the baked floor and walls on phones: it is for his face, and it fades while the view moves) */}
      <pointLight ref={faceLight} position={[0.25, 1.45, -1.0]} color="#ffd9b0" intensity={0} distance={3} decay={1.5} userData={{ noBake: true }} />
      <group ref={body}>
        <Interactive id="character" labelY={1.5} bounce={0.5}>
          <Chair />
          <Character waving={waving} />
        </Interactive>
      </group>
    </group>
  );
}

/**
 * Moves the camera: flies to the selected object (GSAP), allows a small drag rotation,
 * and adds a subtle mouse parallax.
 */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const focus = useRoom((s) => s.focus);
  const withWindows = useRoom((s) => s.screenOpen || s.focusSource === "click");
  const calm = useRoom((s) => s.calm);

  const rig = useRef({
    position: new THREE.Vector3(...CAMERA.overview.position),
    target: new THREE.Vector3(...CAMERA.overview.target),
    /** Lens angle on narrow screens. Animated together with the camera so a fly-in only ever zooms in. */
    lens: { fov: CAMERA.fov },
    /** How far the picture is moved left / up, as a share of the screen. */
    aside: { x: 0, y: 0 },
    /** The camera's up direction: straight up, except above the phone (its top edge is "up" there). */
    up: new THREE.Vector3(0, 1, 0),
  });
  const straight = useRef(false); // in front of a device's screen: no drag or mouse sway, so it stays square
  const firstMove = useRef(true);
  const drag = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0, yawNow: 0, pitchNow: 0 });
  const focused = useRef(false);

  // Tall screens (phones held upright) get their own home framing.
  const portrait = size.width / size.height < 0.9;

  // Fly to the selected object, or back to the overview.
  useEffect(() => {
    const device = focus ? OBJECTS[focus].device : undefined;
    const aspect = size.width / size.height;
    // Devices keep the lens they have (wide screens: CAMERA.fov), and the camera stops square in front of the screen.
    const deviceFov = aspect >= 1.2 ? CAMERA.fov : camera.fov;
    const deviceStop = focus && device ? screenView(scene, focus, device, deviceFov, aspect) : null;
    const stop = deviceStop || (focus && OBJECTS[focus].camera) || (portrait ? CAMERA.overviewPortrait : CAMERA.overview);
    focused.current = Boolean(focus);
    straight.current = Boolean(deviceStop);
    drag.current.yaw = 0;
    drag.current.pitch = 0;
    const [px, py, pz] = stop.position;
    const [tx, ty, tz] = stop.target;
    const options = { ...flight(calm, !focus), overwrite: true };
    gsap.to(rig.current.position, { x: px, y: py, z: pz, ...options });
    gsap.to(rig.current.target, { x: tx, y: ty, z: tz, ...options });
    const [ux, uy, uz] = deviceStop?.up ?? [0, 1, 0];
    gsap.to(rig.current.up, { x: ux, y: uy, z: uz, ...options });

    // Lens for narrow screens (wide screens always use CAMERA.fov).
    // Close-ups want a wider lens so the object fits a phone's narrow width, but widening the lens makes things
    // look smaller. So the lens may only widen as much as the camera's approach makes up for: the view then
    // only ever zooms in. (Before, the lens changed first and on its own timer: a zoom out, then in.)
    const widened = Math.min(74, CAMERA.fov * (1.2 / aspect) * 0.95);
    let fov = focus ? widened : portrait ? CAMERA.overviewPortrait.fov : widened;
    if (deviceStop) fov = deviceFov;
    else if (focus) {
      const target = new THREE.Vector3(tx, ty, tz);
      const startDistance = camera.position.distanceTo(target);
      const endDistance = new THREE.Vector3(px, py, pz).distanceTo(target);
      const startTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // Keeps apparent size growing from the very first frame to the last (camera and lens share one curve).
      const maxTan = endDistance < startDistance ? startTan * (2 - endDistance / startDistance) : startTan;
      fov = Math.min(fov, THREE.MathUtils.radToDeg(2 * Math.atan(maxTan)));
    }
    if (firstMove.current) {
      firstMove.current = false;
      rig.current.lens.fov = fov; // no lens animation on page load
    } else {
      gsap.to(rig.current.lens, { fov, ...options });
    }
  }, [focus, portrait, size.width, size.height, camera, calm, scene]);

  // Windows beside the subject (About): the view slides over to make room for them. While touring by scroll
  // there are no windows, so the subject stays in the middle until it is clicked.
  const aside = focus && withWindows ? OBJECTS[focus].camera?.aside : undefined;
  const [left, up] = aside ? (size.width <= size.height ? aside.tall : aside.wide) : [0, 0];
  useEffect(() => {
    gsap.to(rig.current.aside, { x: left, y: up, ...flight(calm, left === 0 && up === 0), overwrite: true });
  }, [left, up, calm]);

  // Drag to rotate a little (limited so the composition never breaks).
  useEffect(() => {
    const el = gl.domElement;
    const d = drag.current;
    const down = (e: PointerEvent) => {
      d.active = true;
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!d.active) return;
      const limit = focused.current ? CAMERA.dragLimit * 0.5 : CAMERA.dragLimit;
      d.yaw = THREE.MathUtils.clamp(d.yaw - (e.clientX - d.x) * 0.004, -limit, limit);
      d.pitch = THREE.MathUtils.clamp(d.pitch + (e.clientY - d.y) * 0.002, -limit * 0.35, limit * 0.35);
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const up = () => (d.active = false);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl]);

  const offset = useRef(new THREE.Vector3());
  const spherical = useRef(new THREE.Spherical());

  useFrame((state, dt) => {
    // Lens: CAMERA.fov on wide screens; on narrow screens the animated value set in the fly-to effect above.
    const aspect = size.width / size.height;
    const fov = aspect >= 1.2 ? CAMERA.fov : rig.current.lens.fov;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const { x, y } = rig.current.aside;
    if (x || y) camera.setViewOffset(size.width, size.height, x * size.width, y * size.height, size.width, size.height);
    else if (camera.view?.enabled) camera.clearViewOffset();

    const d = drag.current;
    const parallax = useRoom.getState().calm || straight.current ? 0 : focused.current ? CAMERA.parallax * 0.4 : CAMERA.parallax;
    const still = straight.current; // in front of a screen, dragging does not turn the view
    d.yawNow = damp(d.yawNow, still ? 0 : d.yaw - state.pointer.x * parallax, 4, dt);
    d.pitchNow = damp(d.pitchNow, still ? 0 : d.pitch + state.pointer.y * parallax * 0.4, 4, dt);

    // Rotate the camera around its look-at point by the drag / parallax amount.
    offset.current.copy(rig.current.position).sub(rig.current.target);
    spherical.current.setFromVector3(offset.current);
    spherical.current.theta += d.yawNow;
    // Only the drag is limited, never the camera's own angle (above the phone it looks straight down).
    const phi = spherical.current.phi;
    spherical.current.phi = THREE.MathUtils.clamp(phi - d.pitchNow, Math.min(0.25, phi), Math.max(1.52, phi));
    offset.current.setFromSpherical(spherical.current);
    camera.position.copy(rig.current.target).add(offset.current);
    camera.up.copy(rig.current.up).normalize();
    camera.lookAt(rig.current.target);
  });
  return null;
}

/**
 * Where the camera stops to look square at a device's screen (monitor, laptop, phone): on the line straight out of the
 * screen's middle, just far enough that the screen fills `deviceFill()` of the view. The section is then shown at exactly
 * that place and shape (a centered box, see `.device-screen` in globals.css), so it reads as being on the device.
 */
function screenView(scene: THREE.Scene, id: ObjectId, device: DeviceName, fov: number, aspect: number) {
  const mesh = scene.getObjectByName(`screen-${device}`);
  if (!mesh) return null;
  // Measured as if the object were resting (it may be in the middle of a hop).
  const hop = scene.getObjectByName(`interactive-${id}`)?.children[0];
  const hopY = hop?.position.y ?? 0;
  if (hop) hop.position.y = 0;
  mesh.updateWorldMatrix(true, false);
  const center = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld);
  const turn = mesh.getWorldQuaternion(new THREE.Quaternion());
  if (hop) {
    hop.position.y = hopY;
    hop.updateWorldMatrix(false, true);
  }
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(turn);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
  const { width, height } = DEVICE_SCREENS[device];
  const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const fill = deviceFill(device, aspect);
  const distance = Math.max(height / (2 * tan * fill), width / (2 * tan * aspect * fill));
  const position = center.clone().addScaledVector(normal, distance);
  return { position: position.toArray(), target: center.toArray(), up: up.toArray() };
}
