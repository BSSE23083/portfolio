"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS, LAMP, LIGHTS, ROOM, SHADOWS, type ThemeName } from "@/config/scene.config";
import { Cyl, useCanvasTexture } from "./primitives";
import { DETAIL, FX, sides } from "./detail";
import { Interactive } from "./Interactive";
import { somethingMoved } from "./PaceFrames";
import { useRoom } from "../store";
import { bloomBlocker, bloomSource } from "./RoomRenderer";

/**
 * Pendant lamp hanging from the ceiling. Its warm light pooled on the desk is the focus of the scene.
 * Clicking the pull cord calls `onPull` (light/dark toggle).
 */
export function Lamp({ theme, onPull, lite = false, bakeOnlyGlow = false }: { theme: ThemeName; onPull?: () => void; lite?: boolean; bakeOnlyGlow?: boolean }) {
  const mapSize = lite ? SHADOWS.mapSize / 4 : SHADOWS.mapSize; // smaller shadow picture on phones (1024)
  const light = LIGHTS[theme].lamp;
  const [x, y, z] = LAMP.position;
  const cordLength = ROOM.height - y - 0.07;
  const pull = useRef<THREE.Group>(null);
  const tug = useRef(0);

  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(x + 0.12, 0, z);
    return o;
  }, [x, z]);

  // The glow under the shade: light only spills out of the opening, so the picture is a soft fan that is brightest at
  // its top edge (the rim) and has nothing above it (no glow on or around the shade itself).
  const glow = useCanvasTexture(128, 128, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, w * 0.75);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.25, "rgba(255,255,255,0.4)");
    g.addColorStop(0.6, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

  // The pull cord dips when tugged, then springs back.
  useFrame((_, dt) => {
    if (tug.current > 0) somethingMoved(); // the cord's shadow moves too
    tug.current = Math.max(0, tug.current - dt * 2.5);
    if (pull.current) pull.current.position.y = -Math.sin(tug.current * Math.PI) * 0.06;
  });

  const handlePull = () => {
    if (!useRoom.getState().calm) tug.current = 1; // phones: the cord does not dip (its shadow would move)
    onPull?.();
  };

  return (
    <group position={[x, y, z]}>
      {/* Ceiling cord and mount */}
      <Cyl radius={0.005} height={cordLength} segments={5} color="#1a1a1d" position={[0, 0.07 + cordLength / 2, 0]} castShadow={false} />
      <Cyl radius={0.05} height={0.02} color={COLORS.lampShade} position={[0, 0.07 + cordLength - 0.01, 0]} castShadow={false} />

      {/* Shade: dark outside, warm inside */}
      <Cyl ref={bloomBlocker} radius={0.03} height={0.05} color={COLORS.lampShade} position={[0, 0.065, 0]} castShadow={false} />
      <mesh position={[0, -0.03, 0]} ref={bloomBlocker}>
        <cylinderGeometry args={[0.05, 0.2, 0.15, sides(12), 1, true]} />
        <meshStandardMaterial color={COLORS.lampShade} flatShading={!DETAIL.on} roughness={DETAIL.on ? 0.35 : 0.5} metalness={DETAIL.on ? 0.3 : 0.1} />
      </mesh>
      <mesh position={[0, -0.03, 0]}>
        <cylinderGeometry args={[0.048, 0.196, 0.15, sides(12), 1, true]} />
        <meshBasicMaterial color={light.color} side={THREE.BackSide} />
      </mesh>

      {/* Bulb (bright enough to bloom) */}
      <mesh position={[0, -0.05, 0]} ref={bloomSource}>
        <icosahedronGeometry args={[0.04, DETAIL.on ? 3 : 1]} />
        {/* Desktop effects: far brighter than anything the lamp lights, so it alone sets off the bloom */}
        <meshBasicMaterial color={new THREE.Color(light.color).multiplyScalar((theme === "dark" ? 2.4 : 1.2) * (FX.on ? 25 : 1))} />
      </mesh>

      {/* Its glow: a soft fan below the shade's opening that always faces the camera (its top edge sits at the rim) */}
      <sprite position={[0, -0.105 - 0.2, 0]} scale={0.4}>
        <spriteMaterial map={glow} color={light.color} opacity={LIGHTS[theme].bloom} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
      </sprite>

      {/* Pull cord (clickable, with a generous invisible hit area) */}
      <Interactive id="lamp" onActivate={handlePull} labelY={-0.27} position={[0.13, -0.1, 0.06]}>
        <group ref={pull}>
          <Cyl radius={0.003} height={0.15} segments={4} color="#d9d2c0" position={[0, -0.075, 0]} castShadow={false} />
          <mesh position={[0, -0.16, 0]}>
            <icosahedronGeometry args={[0.018, DETAIL.on ? 2 : 0]} />
            <meshStandardMaterial color={COLORS.glassesRim} flatShading={!DETAIL.on} roughness={DETAIL.on ? 0.3 : 0.5} metalness={DETAIL.on ? 0.5 : 0} />
          </mesh>
          <mesh position={[0, -0.11, 0]} visible={false}>
            <boxGeometry args={[0.12, 0.24, 0.12]} />
          </mesh>
        </group>
      </Interactive>

      {/* The light itself: a soft-edged cone that pools on the desk, plus a faint glow */}
      <primitive object={target} position={[0.12, -y, 0]} />
      <spotLight
        position={[0, -0.05, 0]}
        target={target}
        color={light.color}
        intensity={light.intensity}
        angle={1.05}
        penumbra={0.85}
        decay={1.6}
        distance={7}
        castShadow
        shadow-mapSize={[mapSize, mapSize]}
        shadow-bias={SHADOWS.bias}
        shadow-normalBias={SHADOWS.normalBias}
        shadow-focus={SHADOWS.focus}
        shadow-radius={SHADOWS.spread}
        shadow-camera-near={0.3}
        shadow-camera-far={6}
      />
      {/* Phones: lights only the baked floor and walls (BakedLighting.tsx) */}
      <pointLight position={[0, -0.02, 0]} color={light.color} intensity={light.glow} decay={2} distance={5} visible={!bakeOnlyGlow} userData={{ bakeOnly: bakeOnlyGlow }} />
    </group>
  );
}
