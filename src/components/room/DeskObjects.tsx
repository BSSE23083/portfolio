"use client";

import { useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS, LIGHTS } from "@/config/scene.config";
import { Box, Cyl, useCanvasTexture } from "./primitives";
import { StaticMerge } from "./StaticMerge";
import { useRoom } from "../store";
import { reportIfMoved } from "./PaceFrames";

type GroupProps = ThreeElements["group"];

/** Open sketchbook with a pencil (Art). */
export function Sketchbook({ flipping = false, ...props }: GroupProps & { flipping?: boolean }) {
  const flip = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const lastFlip = useRef<number[]>([]);

  // While selected, a page turns from right to left every few seconds.
  useFrame((_, dt) => {
    if (!flip.current) return;
    // Phones (calm): one page turn only, so the picture can hold still afterwards.
    const once = useRoom.getState().calm;
    progress.current = flipping ? (once ? Math.min(progress.current + dt / 2.6, 0.99) : (progress.current + dt / 2.6) % 1) : 0;
    const turn = Math.min(1, progress.current / 0.45); // turn takes the first 45% of the cycle
    const eased = turn * turn * (3 - 2 * turn);
    flip.current.visible = flipping && turn < 1;
    flip.current.rotation.z = eased * Math.PI;
    reportIfMoved(lastFlip.current, [flip.current.visible ? 1 : 0, flip.current.rotation.z]);
  });

  const page = useCanvasTexture(256, 340, (ctx, w, h) => {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(40,40,45,0.75)";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    // a quick loose face sketch
    ctx.beginPath();
    ctx.ellipse(128, 150, 62, 80, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(70, 120);
    ctx.quadraticCurveTo(128, 40, 190, 118);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(98, 150);
    ctx.lineTo(120, 150);
    ctx.moveTo(138, 150);
    ctx.lineTo(160, 150);
    ctx.moveTo(110, 195);
    ctx.quadraticCurveTo(128, 206, 148, 195);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 6, 270 + i * 3);
      ctx.lineTo(90 + i * 6, 250 + i * 3);
      ctx.stroke();
    }
  });
  return (
    <group {...props}>
      <Box size={[0.42, 0.006, 0.29]} position={[0, 0.003, 0]} color="#3a3530" />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.1, 0.006, 0]} rotation={[0, 0, side * -0.035]}>
          <Box size={[0.198, 0.008, 0.275]} position={[0, 0.004, 0]} color={COLORS.paper} />
          {side === -1 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0085, 0]}>
              <planeGeometry args={[0.19, 0.265]} />
              <meshStandardMaterial map={page} roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}
      {/* The turning page, hinged at the spine */}
      <group ref={flip} position={[0, 0.016, 0]} visible={false}>
        <Box size={[0.195, 0.002, 0.27]} position={[0.0975, 0, 0]} color="#fbf5e6" castShadow={false} />
      </group>
      {/* Pencil */}
      <group position={[0.09, 0.02, 0.02]} rotation={[0, 0.9, 0]}>
        <Cyl radius={0.0045} height={0.16} segments={6} color="#e0b23c" rotation={[Math.PI / 2, 0, 0]} />
        <Cyl radius={[0.0045, 0.0005]} height={0.016} segments={6} color="#3a3530" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.088]} />
      </group>
    </group>
  );
}

/** VR headset (Game Design + VR Podium). The visor faces +z. */
export function VRHeadset(props: GroupProps) {
  return (
    <group {...props}>
      <StaticMerge>
        <Box size={[0.185, 0.1, 0.085]} position={[0, 0.055, 0.02]} color={COLORS.vr} roughness={0.5} />
        <Box size={[0.165, 0.075, 0.012]} position={[0, 0.055, 0.066]} color={COLORS.vrVisor} roughness={0.25} />
        <Box size={[0.15, 0.08, 0.03]} position={[0, 0.055, -0.035]} color="#2a2a30" />
        {/* Head strap: sides, back and top */}
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.012, 0.03, 0.15]} position={[side * 0.092, 0.06, -0.1]} rotation={[0, side * -0.12, 0]} color="#d2d2d8" />
        ))}
        <Box size={[0.17, 0.045, 0.02]} position={[0, 0.06, -0.178]} color="#d2d2d8" />
        <Box size={[0.03, 0.012, 0.19]} position={[0, 0.11, -0.085]} rotation={[0.1, 0, 0]} color="#d2d2d8" />
      </StaticMerge>
    </group>
  );
}

/** A cup holding pencils or brushes. */
export function Holder({ kind, ...props }: GroupProps & { kind: "pencils" | "brushes" }) {
  const sticks =
    kind === "pencils"
      ? ["#e0b23c", "#c94f3d", "#3f6f73", "#2a2a2e", "#e0b23c"]
      : ["#a9825a", "#8a6b4a", "#c9b08a", "#a9825a"];
  return (
    <group {...props}>
      <Cyl radius={[0.036, 0.03]} height={0.09} segments={9} color={kind === "pencils" ? COLORS.holder : "#7c8a8f"} position={[0, 0.045, 0]} />
      {sticks.map((color, i) => {
        const a = (i / sticks.length) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.014, 0.05, Math.sin(a) * 0.014]} rotation={[Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22]}>
            <Cyl radius={0.0045} height={0.15} segments={5} color={color} position={[0, 0.05, 0]} />
            {kind === "brushes" && <Cyl radius={[0.002, 0.007]} height={0.03} segments={5} color="#2a2420" position={[0, 0.138, 0]} />}
          </group>
        );
      })}
    </group>
  );
}

/** Speaker box with two drivers on its front (+z). */
export function Speaker({ size = [0.075, 0.2, 0.085], ...props }: GroupProps & { size?: [number, number, number] }) {
  const [w, h, d] = size;
  const tall = h > w * 1.5;
  return (
    <group {...props}>
      <Box size={size} position={[0, h / 2, 0]} color={COLORS.speaker} roughness={0.7} />
      <Cyl radius={w * 0.33} height={0.006} segments={10} color="#0f0f12" rotation={[Math.PI / 2, 0, 0]} position={[0, tall ? h * 0.32 : h / 2, d / 2]} />
      {tall && <Cyl radius={w * 0.2} height={0.006} segments={10} color="#0f0f12" rotation={[Math.PI / 2, 0, 0]} position={[0, h * 0.74, d / 2]} />}
    </group>
  );
}

/** Desktop only: soft light given off by a screen (a practical light), stronger at night. No shadow. */
export function ScreenLight({ kind, ...props }: { kind: "monitor" | "laptop" } & ThreeElements["pointLight"]) {
  const theme = useRoom((s) => s.theme);
  const screens = LIGHTS[theme].screens;
  return <pointLight color={screens[kind]} intensity={screens.intensity} distance={1.1} decay={2} {...props} />;
}

