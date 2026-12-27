"use client";

import { COLORS, LIGHTS, ROOM, RUG, type ThemeName } from "@/config/scene.config";
import { Box } from "./primitives";

/** Walls, skirting boards, plain floor with a rug, ceiling and the window behind the curtains. */
export function Room({ theme }: { theme: ThemeName }) {
  const L = ROOM.wallLength;
  const H = ROOM.height;

  // Plain rug: Abdul removed every texture except the desk's wood grain (2026-12-27).
  const weave = undefined;

  return (
    <group>
      {/* Floor */}
      {/* userData.bake: on phones these are shown as baked pictures (BakedLighting.tsx) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-L / 2, 0, L / 2]} receiveShadow userData={{ bake: "floor" }}>
        <planeGeometry args={[L, L]} />
        <meshStandardMaterial color={COLORS.floor} roughness={0.95} />
      </mesh>

      {/* Small rug under the chair */}
      <group position={RUG.position} rotation={[0, RUG.rotationY, 0]}>
        <Box size={[RUG.size[0], 0.012, RUG.size[1]]} position={[0, 0.006, 0]} userData={{ bake: "rug" }} color={COLORS.rug} roughness={1} castShadow={false} map={weave} />
        <Box size={[RUG.size[0] - 0.16, 0.004, RUG.size[1] - 0.16]} position={[0, 0.0135, 0]} userData={{ bake: "rug" }} color={COLORS.rugBorder} roughness={1} castShadow={false} map={weave} />
        <Box size={[RUG.size[0] - 0.22, 0.004, RUG.size[1] - 0.22]} position={[0, 0.015, 0]} userData={{ bake: "rug" }} color={COLORS.rug} roughness={1} castShadow={false} map={weave} />
      </group>

      {/* Window wall (left on screen) and right wall */}
      <Box size={[L, H, 0.1]} position={[-L / 2, H / 2, -0.05]} userData={{ bake: "wallLeft" }} color={COLORS.wall} castShadow={false} />
      <Box size={[0.1, H, L]} position={[0.05, H / 2, L / 2]} userData={{ bake: "wallRight" }} color={COLORS.wall} castShadow={false} />

      {/* Skirting boards */}
      <Box size={[L, ROOM.skirtingHeight, 0.02]} position={[-L / 2, ROOM.skirtingHeight / 2, 0.01]} userData={{ bake: "wallLeft" }} color={COLORS.skirting} castShadow={false} />
      <Box size={[0.02, ROOM.skirtingHeight, L]} position={[-0.01, ROOM.skirtingHeight / 2, L / 2]} userData={{ bake: "wallRight" }} color={COLORS.skirting} castShadow={false} />

      {/* Ceiling */}
      <Box size={[L, 0.1, L]} position={[-L / 2, H + 0.05, L / 2]} color={COLORS.ceiling} castShadow={false} />

      <Window theme={theme} />
    </group>
  );
}

/** The window behind the curtains. Its glass glows: moonlight at night, daylight by day. */
function Window({ theme }: { theme: ThemeName }) {
  const cx = -1.62;
  const cy = 1.5;
  const w = 1.5;
  const h = 1.3;
  return (
    <group position={[cx, cy, 0]}>
      <mesh position={[0, 0, 0.006]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={LIGHTS[theme].window} />
      </mesh>
      {/* Frame */}
      <Box size={[w + 0.1, 0.05, 0.04]} position={[0, h / 2, 0.02]} color={COLORS.windowFrame} />
      <Box size={[w + 0.1, 0.05, 0.04]} position={[0, -h / 2, 0.02]} color={COLORS.windowFrame} />
      <Box size={[0.05, h, 0.04]} position={[-w / 2, 0, 0.02]} color={COLORS.windowFrame} />
      <Box size={[0.05, h, 0.04]} position={[w / 2, 0, 0.02]} color={COLORS.windowFrame} />
      <Box size={[0.035, h, 0.03]} position={[0, 0, 0.02]} color={COLORS.windowFrame} />
      <Box size={[w, 0.035, 0.03]} position={[0, 0.12, 0.02]} color={COLORS.windowFrame} />
    </group>
  );
}
