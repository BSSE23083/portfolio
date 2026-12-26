"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { DETAIL, sides } from "./detail";

type MeshProps = ThreeElements["mesh"];

type BoxProps = MeshProps & {
  size: [number, number, number];
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  /** A surface picture (desktop only: wood grain, rug weave), multiplied with the color. */
  map?: THREE.Texture | null;
};

/** A flat-shaded low-poly box. Most of the room is built from these. */
export function Box({ size, color, emissive, emissiveIntensity = 1, roughness = 0.85, metalness = 0, map = null, ...props }: BoxProps) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        map={map}
        flatShading
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
      />
    </mesh>
  );
}

type CylProps = MeshProps & {
  radius: number | [number, number];
  height: number;
  color: string;
  segments?: number;
  open?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
};

/** A low-poly cylinder (or cone when given two radii: [top, bottom]). Flat-shaded on phones; on desktop it gets
 * about three times as many sides and smooth shading, so it reads as round (`detail.ts`). */
export function Cyl({ radius, height, color, segments = 10, open = false, emissive, emissiveIntensity = 1, roughness = 0.8, metalness = 0, ...props }: CylProps) {
  const [top, bottom] = Array.isArray(radius) ? radius : [radius, radius];
  return (
    <mesh castShadow receiveShadow {...props}>
      <cylinderGeometry args={[top, bottom, height, sides(segments), 1, open]} />
      <meshStandardMaterial
        color={color}
        flatShading={!DETAIL.on}
        roughness={roughness}
        metalness={metalness}
        side={open ? THREE.DoubleSide : THREE.FrontSide}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
      />
    </mesh>
  );
}

/** Draws onto a 2D canvas once and returns it as a texture (used for screens, tiles, paper). */
export function useCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  deps: unknown[] = [],
  repeat?: [number, number],
) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    draw(ctx, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    if (repeat) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat[0], repeat[1]);
    }
    return texture;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Same random numbers on every load, so the surfaces never change between visits. */
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Desktop only: faint wood grain, multiplied with a surface's own color. `null` on phones (plain color). */
export function useWoodGrain() {
  const texture = useCanvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const rand = seeded(7);
    for (let i = 0; i < 80; i++) {
      const y0 = rand() * h;
      const amp = 1.5 + rand() * 5;
      const freq = 0.003 + rand() * 0.009;
      const phase = rand() * 6;
      ctx.strokeStyle = `rgba(105, 66, 32, ${0.04 + rand() * 0.11})`;
      ctx.lineWidth = 0.6 + rand() * 2.4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
  return DETAIL.on ? texture : null;
}

/** Desktop only: a fine woven pattern for fabric (the rug), repeated `repeat` times. `null` on phones. */
export function useWeave(repeat: [number, number]) {
  const texture = useCanvasTexture(
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(3);
      for (let y = 0; y < h; y += 4) {
        for (let x = 0; x < w; x += 4) {
          const over = (x / 4 + y / 4) % 2 === 0;
          ctx.fillStyle = `rgba(0, 0, 0, ${(over ? 0.04 : 0.14) + rand() * 0.06})`;
          ctx.fillRect(x, y, over ? 4 : 3, over ? 3 : 4);
        }
      }
    },
    [],
    repeat,
  );
  return DETAIL.on ? texture : null;
}

/** Rectangle with round corners, centered on the origin. */
export function roundedRect(width: number, height: number, radius: number) {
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
 * A flat screen with round corners (monitor, laptop, phone), facing +z. Its picture is stretched over the whole
 * rectangle, so the corners are simply cut off, like a real display.
 */
export function useScreenGeometry(width: number, height: number, radius: number) {
  return useMemo(() => {
    const geometry = new THREE.ShapeGeometry(roundedRect(width, height, radius), 10);
    const position = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
    return geometry;
  }, [width, height, radius]);
}
