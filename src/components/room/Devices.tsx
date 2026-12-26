"use client";

import { useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import { COLORS } from "@/config/scene.config";
import { DEVICE_SCREENS } from "@/config/objects";
import { Box, Cyl, useCanvasTexture } from "./primitives";
import { DETAIL, FX } from "./detail";
import { StaticMerge } from "./StaticMerge";
import { reportIfMoved } from "./PaceFrames";
import { ScreenLight } from "./DeskObjects";

type GroupProps = ThreeElements["group"];

/* ---------- Shared shapes ---------- */

/** Rectangle with round corners, centered on the origin. */
function roundedRect(width: number, height: number, radius: number) {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * A flat slab with round corners and softened edges (phone body, laptop base and lid). Width along x, height along y,
 * `depth` along z, centered on the origin.
 */
function slab(width: number, height: number, depth: number, radius: number, edge = 0) {
  const geometry = new THREE.ExtrudeGeometry(roundedRect(width - 2 * edge, height - 2 * edge, Math.max(0.0005, radius - edge)), {
    depth: depth - 2 * edge,
    bevelEnabled: edge > 0,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: DETAIL.on ? 3 : 1,
    curveSegments: DETAIL.on ? 8 : 3,
  });
  geometry.translate(0, 0, -(depth - 2 * edge) / 2);
  return geometry;
}

/** A mesh made from a ready geometry with the room's usual surface. */
function Solid({ geometry, color, roughness = 0.6, metalness = 0, ...props }: ThreeElements["mesh"] & { geometry: THREE.BufferGeometry; color: string; roughness?: number; metalness?: number }) {
  return (
    <mesh castShadow receiveShadow geometry={geometry} {...props}>
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

/** Four-sided frustum (the camera's viewfinder hump): a square cone with straight, flat faces. */
function Frustum({ top, bottom, height, color, ...props }: ThreeElements["mesh"] & { top: number; bottom: number; height: number; color: string }) {
  return (
    <mesh castShadow receiveShadow rotation={[0, Math.PI / 4, 0]} {...props}>
      <cylinderGeometry args={[top, bottom, height, 4]} />
      <meshStandardMaterial color={color} roughness={0.55} flatShading />
    </mesh>
  );
}

/* ---------- Laptop ---------- */

const LAPTOP = { width: 0.312, depth: 0.218, base: 0.014, lid: 0.214, lidThickness: 0.0055, tilt: -0.32 };

/** All the keys of the keyboard as one shape (one draw call): five rows of keys, a short function row, a space bar. */
function keyboard() {
  const key = 0.0158;
  const gap = 0.0033;
  const pitch = key + gap;
  const parts: THREE.BufferGeometry[] = [];
  const add = (x: number, z: number, w: number, d: number) => {
    const g = new THREE.BoxGeometry(w, 0.0012, d);
    g.translate(x, 0, z);
    parts.push(g);
  };
  const width = 14 * pitch - gap;
  // Each row: key widths in key units, laid out from the left edge
  const rows: { units: number[]; depth: number }[] = [
    { units: Array(14).fill(1), depth: 0.008 }, // function keys
    { units: [...Array(13).fill(1), 1], depth: key },
    { units: [1.5, ...Array(12).fill(1), 0.5], depth: key },
    { units: [1.8, ...Array(11).fill(1), 1.2], depth: key },
    { units: [2.3, ...Array(10).fill(1), 1.7], depth: key },
    { units: [1, 1, 1, 1.25, 5.3, 1.25, 1, 1.2], depth: key },
  ];
  let z = 0;
  rows.forEach(({ units, depth }) => {
    const unitWidth = (width + gap) / units.reduce((a, b) => a + b, 0);
    let x = -width / 2;
    units.forEach((u) => {
      const w = u * unitWidth - gap;
      add(x + w / 2, z + depth / 2, w, depth);
      x += u * unitWidth;
    });
    z += depth + gap;
  });
  const merged = mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
  parts.forEach((p) => p.dispose());
  merged.translate(0, 0, -z / 2);
  return merged;
}

/** Open laptop where the character types (User Interface, like the monitor). The screen faces the chair (+z). */
export function Laptop(props: GroupProps) {
  const metal = { color: COLORS.laptop, metalness: DETAIL.on ? 0.5 : 0.1, roughness: DETAIL.on ? 0.36 : 0.7 };
  const shapes = useMemo(
    () => ({
      base: slab(LAPTOP.width, LAPTOP.depth, LAPTOP.base, 0.012, 0.0025),
      lid: slab(LAPTOP.width, LAPTOP.lid, LAPTOP.lidThickness, 0.012, 0.0015),
      keys: keyboard(),
    }),
    [],
  );
  const { width: sw, height: sh } = DEVICE_SCREENS.laptop;
  // A design tool on the screen: layers on the left, three phone screens on the canvas, settings on the right.
  const screen = useCanvasTexture(640, 403, (ctx, w, h) => {
    ctx.fillStyle = "#1e1f24";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2b2c33";
    ctx.fillRect(0, 0, w, 22);
    ctx.fillRect(0, 22, 120, h);
    ctx.fillRect(w - 130, 22, 130, h);
    ctx.fillStyle = "#c9502e";
    ctx.fillRect(8, 7, 8, 8);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i === 3 ? "#3d5a8a" : "#3a3b44";
      ctx.fillRect(10, 36 + i * 18, 70 + ((i * 37) % 30), 8);
    }
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = "#3a3b44";
      ctx.fillRect(w - 120, 36 + i * 24, 50 + ((i * 29) % 50), 8);
    }
    ["#ecdcb8", "#f4ede0", "#2b4066"].forEach((color, i) => {
      const x = 152 + i * 118;
      ctx.fillStyle = color;
      ctx.fillRect(x, 70, 96, 200);
      ctx.fillStyle = i === 2 ? "#ecdcb8" : "#2b4066";
      ctx.fillRect(x + 12, 92, 56, 9);
      ctx.fillStyle = "#c9502e";
      ctx.fillRect(x + 12, 230, 72, 18);
      ctx.fillStyle = i === 2 ? "#3d5a8a" : "#d8c49c";
      ctx.fillRect(x + 12, 116, 72, 90);
    });
    ctx.strokeStyle = "#4b8bf5";
    ctx.lineWidth = 2;
    ctx.strokeRect(269, 69, 98, 202);
  });

  return (
    <group {...props}>
      <StaticMerge>
        {/* Base: rounded aluminium slab, keyboard well, keys, trackpad, speaker grilles, hinge */}
        <Solid geometry={shapes.base} rotation={[-Math.PI / 2, 0, 0]} position={[0, LAPTOP.base / 2, 0]} {...metal} />
        <Box size={[0.276, 0.0008, 0.108]} position={[0, LAPTOP.base + 0.0001, -0.036]} color="#2a2b31" castShadow={false} />
        <mesh geometry={shapes.keys} position={[0, LAPTOP.base + 0.0008, -0.036]} castShadow={false} receiveShadow>
          <meshStandardMaterial color="#16171b" roughness={0.75} />
        </mesh>
        <Box size={[0.118, 0.0006, 0.07]} position={[0, LAPTOP.base + 0.0001, 0.06]} color="#9ea1a8" roughness={0.3} metalness={DETAIL.on ? 0.4 : 0} castShadow={false} />
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.012, 0.0006, 0.1]} position={[side * 0.148, LAPTOP.base + 0.0001, -0.036]} color="#4a4c53" castShadow={false} />
        ))}
        <Cyl radius={0.0045} height={0.25} segments={10} color="#3a3c42" rotation={[0, 0, Math.PI / 2]} position={[0, LAPTOP.base - 0.002, -LAPTOP.depth / 2 + 0.002]} />
        {/* Ports on the left side */}
        {[0, 1].map((i) => (
          <Box key={i} size={[0.0008, 0.0035, 0.0095]} position={[-LAPTOP.width / 2 - 0.0002, LAPTOP.base / 2, -0.06 + i * 0.015]} color="#111114" castShadow={false} />
        ))}

        {/* Lid, hinged at the back edge and leaning away from the typist */}
        <group position={[0, LAPTOP.base, -LAPTOP.depth / 2 + 0.002]} rotation={[LAPTOP.tilt, 0, 0]}>
          <Solid geometry={shapes.lid} position={[0, LAPTOP.lid / 2, 0]} {...metal} />
          {/* Black glass bezel, and a small round logo on the back */}
          <mesh position={[0, LAPTOP.lid / 2, LAPTOP.lidThickness / 2 + 0.0002]}>
            <planeGeometry args={[LAPTOP.width - 0.008, LAPTOP.lid - 0.008]} />
            <meshStandardMaterial color="#0a0a0d" roughness={0.15} />
          </mesh>
          <Cyl radius={0.013} height={0.0006} segments={16} color="#c7cad1" metalness={DETAIL.on ? 0.8 : 0} roughness={0.25} rotation={[Math.PI / 2, 0, 0]} position={[0, LAPTOP.lid / 2 + 0.01, -LAPTOP.lidThickness / 2 - 0.0003]} castShadow={false} />
          <mesh name="screen-laptop" position={[0, LAPTOP.lid / 2 + 0.003, LAPTOP.lidThickness / 2 + 0.0004]}>
            <planeGeometry args={[sw, sh]} />
            <meshBasicMaterial map={screen} />
          </mesh>
          {/* Camera dot above the screen */}
          <Cyl radius={0.0015} height={0.0004} segments={8} color="#1d2a3a" rotation={[Math.PI / 2, 0, 0]} position={[0, LAPTOP.lid - 0.0065, LAPTOP.lidThickness / 2 + 0.0005]} castShadow={false} />
        </group>
      </StaticMerge>
      {FX.lights && <ScreenLight kind="laptop" position={[0, 0.13, 0.03]} />}
    </group>
  );
}

/* ---------- DSLR camera ---------- */

/** DSLR camera with a zoom lens (Generative AI). The lens points along +z; the hand grip is on the -x side. */
export function DSLRCamera(props: GroupProps) {
  const body = COLORS.cameraBody;
  const rubber = "#121214";
  const silver = "#b9bcc4";
  const shapes = useMemo(() => ({ body: slab(0.132, 0.078, 0.052, 0.012, 0.004), grip: slab(0.038, 0.088, 0.07, 0.014, 0.006) }), []);
  const round = (r: number, h: number, z: number, color: string, extra: Partial<{ segments: number; metalness: number; roughness: number }> = {}) => (
    <Cyl radius={r} height={h} segments={extra.segments ?? 16} color={color} metalness={extra.metalness ?? 0} roughness={extra.roughness ?? 0.7} rotation={[Math.PI / 2, 0, 0]} position={[0.012, 0.045, z]} />
  );
  return (
    <group {...props}>
      <StaticMerge>
        {/* Body, hand grip (textured rubber), viewfinder hump with a hot shoe, dials and buttons */}
        <Solid geometry={shapes.body} color={body} roughness={0.55} position={[0, 0.045, 0]} />
        <Solid geometry={shapes.grip} color={rubber} roughness={0.95} position={[-0.05, 0.049, 0.01]} />
        <Frustum top={0.022} bottom={0.036} height={0.026} color={body} position={[0.012, 0.096, -0.004]} scale={[1, 1, 0.85]} />
        <Box size={[0.022, 0.004, 0.018]} position={[0.012, 0.111, -0.004]} color={silver} metalness={DETAIL.on ? 0.7 : 0} roughness={0.35} />
        <Cyl radius={0.013} height={0.009} segments={18} color="#26262a" position={[0.045, 0.088, -0.005]} />
        <Cyl radius={0.006} height={0.004} segments={12} color={silver} metalness={DETAIL.on ? 0.7 : 0} roughness={0.3} position={[-0.05, 0.095, 0.032]} />
        <Cyl radius={0.009} height={0.004} segments={14} color="#26262a" position={[-0.03, 0.086, 0.018]} />
        {/* Strap lugs */}
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.006, 0.01, 0.008]} position={[side * 0.068 + (side < 0 ? -0.004 : 0), 0.075, 0]} color={silver} metalness={DETAIL.on ? 0.7 : 0} roughness={0.35} />
        ))}
        {/* Back: screen and eyepiece */}
        <Box size={[0.072, 0.05, 0.002]} position={[0.014, 0.042, -0.027]} color="#0b0d12" roughness={0.18} />
        <Box size={[0.03, 0.02, 0.012]} position={[0.012, 0.094, -0.026]} color={rubber} roughness={0.95} />
        {/* Lens: silver mount, barrel, ribbed zoom ring, red ring, focus ring, front with dark blue glass */}
        {round(0.03, 0.006, 0.029, silver, { metalness: DETAIL.on ? 0.7 : 0, roughness: 0.3 })}
        {round(0.033, 0.03, 0.046, body)}
        {round(0.0355, 0.024, 0.07, "#1c1c1f", { segments: 28, roughness: 0.95 })}
        {round(0.0352, 0.003, 0.0835, "#b83a2c")}
        {round(0.0345, 0.012, 0.0915, "#232326")}
        {round(0.0365, 0.012, 0.1035, body)}
        {round(0.03, 0.002, 0.1101, "#16233b", { metalness: DETAIL.on ? 0.9 : 0, roughness: 0.08 })}
        {round(0.012, 0.001, 0.1113, "#4f6890", { metalness: DETAIL.on ? 0.9 : 0, roughness: 0.05 })}
      </StaticMerge>
    </group>
  );
}

/* ---------- iPhone 14 ---------- */

const IPHONE = { width: 0.0715, length: 0.1467, thickness: 0.0078, corner: 0.0095 };

/** iPhone 14 lying flat, screen up, its top edge away from the viewer (-z) (Contact). The screen lights up when `on`. */
export function Phone({ on = false, ...props }: GroupProps & { on?: boolean }) {
  const shapes = useMemo(
    () => ({
      body: slab(IPHONE.width, IPHONE.length, IPHONE.thickness, IPHONE.corner, 0.0016),
      glass: new THREE.ShapeGeometry(roundedRect(IPHONE.width - 0.0016, IPHONE.length - 0.0016, IPHONE.corner - 0.0008), DETAIL.on ? 8 : 3),
    }),
    [],
  );
  const { width: sw, height: sh } = DEVICE_SCREENS.phone;
  // Lock screen: soft gradient wallpaper, the clock, and the notch (black) at the top
  const screen = useCanvasTexture(256, 554, (ctx, w, h) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, w * 0.13);
    ctx.clip();
    const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
    g.addColorStop(0, "#2b4066");
    g.addColorStop(0.55, "#6b4f7a");
    g.addColorStop(1, "#c9502e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "600 64px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("9:41", w / 2, h * 0.24);
    ctx.font = "500 16px system-ui, sans-serif";
    ctx.fillText("Friday, December 26", w / 2, h * 0.13);
    ctx.restore();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.roundRect(w * 0.29, -12, w * 0.42, h * 0.043 + 12, 14);
    ctx.fill();
  });
  const frame = { color: "#2e323b", metalness: DETAIL.on ? 0.65 : 0.1, roughness: 0.32 };
  return (
    <group {...props}>
      <StaticMerge>
        <Solid geometry={shapes.body} rotation={[-Math.PI / 2, 0, 0]} position={[0, IPHONE.thickness / 2, 0]} {...frame} />
        {/* Side buttons: action switch and volume on the left, power on the right */}
        {[
          [-1, -0.046, 0.006],
          [-1, -0.031, 0.011],
          [-1, -0.017, 0.011],
          [1, -0.026, 0.016],
        ].map(([side, z, length]) => (
          <Box key={`${side}${z}`} size={[0.0016, 0.0032, length]} position={[side * (IPHONE.width / 2 + 0.0004), IPHONE.thickness / 2, z]} {...frame} castShadow={false} />
        ))}
      </StaticMerge>
      {/* Front glass, then the screen just above it */}
      <mesh geometry={shapes.glass} rotation={[-Math.PI / 2, 0, 0]} position={[0, IPHONE.thickness + 0.0001, 0]} receiveShadow>
        <meshStandardMaterial color="#060608" roughness={0.12} />
      </mesh>
      <mesh name="screen-phone" rotation={[-Math.PI / 2, 0, 0]} position={[0, IPHONE.thickness + 0.0002, 0]}>
        <planeGeometry args={[sw, sh]} />
        <meshBasicMaterial map={screen} color={on ? "#ffffff" : "#141418"} />
      </mesh>
    </group>
  );
}

/* ---------- Books ---------- */

const BOOKS = [
  { t: 0.03, h: 0.25, d: 0.17, label: true },
  { t: 0.022, h: 0.23, d: 0.16, label: false },
  { t: 0.034, h: 0.26, d: 0.18, label: true },
  { t: 0.02, h: 0.21, d: 0.15, label: false },
  { t: 0.028, h: 0.24, d: 0.17, label: true },
  { t: 0.024, h: 0.2, d: 0.15, label: false },
];
const PAGES = "#efe6d2";
const GOLD = "#d6b06a";

/** One hardback standing upright: two covers and a spine around a cream page block, with bands and a label on the spine (+z). */
function Book({ t, h, d, label, color }: (typeof BOOKS)[number] & { color: string }) {
  const board = 0.0022;
  return (
    <>
      {[-1, 1].map((side) => (
        <Box key={side} size={[board, h, d]} position={[side * (t / 2 - board / 2), h / 2, 0]} color={color} roughness={0.7} />
      ))}
      <Box size={[t, h, 0.003]} position={[0, h / 2, d / 2 - 0.0015]} color={color} roughness={0.7} />
      <Box size={[t - 2 * board, h - 0.008, d - 0.004]} position={[0, h / 2, -0.0015]} color={PAGES} roughness={0.95} />
      {[0.022, h - 0.022].map((y) => (
        <Box key={y} size={[t - 0.003, 0.0035, 0.0008]} position={[0, y, d / 2 + 0.0004]} color={GOLD} roughness={0.4} castShadow={false} />
      ))}
      {label && <Box size={[t * 0.62, 0.045, 0.0008]} position={[0, h * 0.62, d / 2 + 0.0004]} color={PAGES} roughness={0.9} castShadow={false} />}
    </>
  );
}

/** Upright hardback books (Logos, Packaging & Social). `pulled` slides one book out. */
export function Books({ pulled = false, ...props }: GroupProps & { pulled?: boolean }) {
  const book = useRef<THREE.Group>(null);
  const PULLED = 2; // which book slides out
  const lastBook = useRef<number[]>([]);

  useFrame((_, dt) => {
    if (!book.current) return;
    const b = book.current;
    b.position.z = THREE.MathUtils.damp(b.position.z, pulled ? 0.1 : 0, 5, dt);
    b.position.y = THREE.MathUtils.damp(b.position.y, pulled ? 0.02 : 0, 5, dt);
    b.rotation.x = THREE.MathUtils.damp(b.rotation.x, pulled ? 0.2 : 0, 5, dt);
    reportIfMoved(lastBook.current, [b.position.z, b.position.y, b.rotation.x]);
  });

  let x = 0;
  const placed = BOOKS.map((spec, i) => {
    const cx = x + spec.t / 2;
    x += spec.t + 0.002;
    return { spec, i, cx };
  });
  const color = (i: number) => COLORS.books[i % COLORS.books.length];
  return (
    <group {...props}>
      <StaticMerge>
        {placed
          .filter(({ i }) => i !== PULLED)
          .map(({ spec, i, cx }) => (
            <group key={i} position={[cx, 0, (spec.d - 0.18) / 2]} rotation={[0, 0, i === BOOKS.length - 1 ? -0.1 : 0]}>
              <Book {...spec} color={color(i)} />
            </group>
          ))}
      </StaticMerge>
      <group ref={book} position={[placed[PULLED].cx, 0, 0]}>
        <Book {...BOOKS[PULLED]} color={color(PULLED)} />
      </group>
    </group>
  );
}
