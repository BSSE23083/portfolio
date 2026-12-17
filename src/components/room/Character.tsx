"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS } from "@/config/scene.config";
import { Ball, Box, Pill, SoftBox } from "./primitives";
import { StaticMerge } from "./StaticMerge";
import { SEAT_LIFT, SEAT_TOP } from "./Chair";

const damp = THREE.MathUtils.damp;

// Resting arm pose: upper arms angled forward, forearms reaching to the keyboard.
const UPPER_ARM = 0.35;
const FOREARM = 1.5; // tilted up a little so the hands rest on the laptop keyboard, above the desk
const ARM_IN = 0.2; // how much the arms angle inward toward the laptop

/**
 * Abdul, seated and typing. Built from smooth round shapes, so he stands out from the angular room.
 * Faces -z (toward the desk).
 * `waving`: stops typing, raises the right arm and waves.
 */
export function Character({ waving = false }: { waving?: boolean }) {
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftForearm = useRef<THREE.Group>(null);
  const rightForearm = useRef<THREE.Group>(null);
  const leftHand = useRef<THREE.Group>(null);
  const rightHand = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;

    // Breathing
    if (torso.current) {
      torso.current.scale.y = 1 + Math.sin(t * 1.5) * 0.012;
      torso.current.rotation.x = -0.1 + Math.sin(t * 1.5) * 0.008;
    }

    // Head: small idle movements, plus gently following the cursor
    if (head.current) {
      const idleYaw = Math.sin(t * 0.37) * 0.07 + Math.sin(t * 0.11) * 0.05;
      const idlePitch = Math.sin(t * 0.53) * 0.035;
      const yaw = waving ? 0 : idleYaw - state.pointer.x * 0.3;
      const pitch = waving ? -0.05 : 0.2 + idlePitch - state.pointer.y * 0.12;
      head.current.rotation.y = damp(head.current.rotation.y, yaw, 4, dt);
      head.current.rotation.x = damp(head.current.rotation.x, pitch, 4, dt);
    }

    // Typing: quick, slightly irregular taps
    const tapL = waving ? 0 : Math.max(0, Math.sin(t * 13.1)) * Math.max(0, Math.sin(t * 2.3 + 1)) * 0.07;
    const tapR = waving ? 0 : Math.max(0, Math.sin(t * 11.7 + 2)) * Math.max(0, Math.sin(t * 1.9)) * 0.07;
    if (leftForearm.current) leftForearm.current.rotation.x = damp(leftForearm.current.rotation.x, FOREARM + tapL, 18, dt);
    if (leftHand.current) leftHand.current.rotation.x = tapL * 2;
    if (rightHand.current) rightHand.current.rotation.x = tapR * 2;

    // Right arm: types normally, lifts and waves when asked
    if (rightArm.current && rightForearm.current) {
      const arm = rightArm.current.rotation;
      const fore = rightForearm.current.rotation;
      if (waving) {
        arm.x = damp(arm.x, 0.3, 6, dt);
        arm.z = damp(arm.z, 2.2, 6, dt);
        fore.x = damp(fore.x, 0.2, 6, dt);
        fore.z = damp(fore.z, 0.55 + Math.sin(t * 9) * 0.4, 10, dt);
      } else {
        arm.x = damp(arm.x, UPPER_ARM, 6, dt);
        arm.z = damp(arm.z, 0, 6, dt);
        fore.x = damp(fore.x, FOREARM + tapR, 14, dt);
        fore.z = damp(fore.z, 0, 8, dt);
      }
    }
  });

  return (
    <group position={[0, SEAT_TOP, 0]}>
      <StaticMerge>
        <Legs />
      </StaticMerge>

      {/* Torso leans slightly toward the desk */}
      <group ref={torso} position={[0, 0.02, 0.04]} rotation={[-0.1, 0, 0]}>
        <SoftBox size={[0.37, 0.48, 0.22]} radius={0.095} position={[0, 0.235, 0]} color={COLORS.shirt} />
        <Pill radius={0.045} height={0.16} position={[0, 0.49, 0]} color={COLORS.skin} />
        {/* Collar */}
        <mesh position={[0, 0.472, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.05, 0.013, 6, 20]} />
          <meshStandardMaterial color={COLORS.shirt} roughness={0.85} />
        </mesh>

        <group ref={head} position={[0, 0.515, 0]}>
          <StaticMerge>
            <Head />
          </StaticMerge>
        </group>

        {/* Left arm */}
        <group ref={leftArm} position={[-0.225, 0.42, 0]} rotation={[UPPER_ARM, -ARM_IN, 0]}>
          <Arm side={-1} forearmRef={leftForearm} handRef={leftHand} />
        </group>
        {/* Right arm */}
        <group ref={rightArm} position={[0.225, 0.42, 0]} rotation={[UPPER_ARM, ARM_IN, 0]}>
          <Arm side={1} forearmRef={rightForearm} handRef={rightHand} />
        </group>
      </group>
    </group>
  );
}

function Arm({ side, forearmRef, handRef }: { side: 1 | -1; forearmRef: React.RefObject<THREE.Group | null>; handRef: React.RefObject<THREE.Group | null> }) {
  return (
    <>
      {/* Short t-shirt sleeve with a round shoulder, then bare arm */}
      <Pill radius={0.061} height={0.22} position={[0, -0.05, 0]} color={COLORS.shirt} roughness={0.85} />
      <Pill radius={0.042} height={0.24} position={[0, -0.17, 0]} color={COLORS.skin} />
      <group ref={forearmRef} position={[0, -0.27, 0]} rotation={[FOREARM, 0, 0]}>
        <Pill radius={0.039} height={0.31} position={[0, -0.12, 0]} color={COLORS.skin} />
        <group ref={handRef} position={[0, -0.285, 0.005]}>
          <StaticMerge>
          <Ball size={[0.042, 0.045, 0.024]} color={COLORS.skin} />
          {/* Four fingers, slightly fanned, and a thumb on the inner side */}
          {[-1.5, -0.5, 0.5, 1.5].map((n) => (
            <Pill key={n} radius={0.0108} height={Math.abs(n) > 1 ? 0.058 : 0.07} position={[n * 0.0205, -0.052, 0]} rotation={[-0.12, 0, n * 0.1]} color={COLORS.skin} />
          ))}
          <Pill radius={0.012} height={0.056} position={[side * -0.044, -0.014, 0]} rotation={[0, 0, side * -0.75]} color={COLORS.skin} />
          </StaticMerge>
        </group>
      </group>
    </>
  );
}

/** Center and radii of the head. The face looks toward -z. */
const HEAD_Y = 0.118;
const HEAD: [number, number, number] = [0.116, 0.126, 0.118];

function Head() {
  return (
    <group position={[0, HEAD_Y, 0]}>
      <Ball size={HEAD} detail={32} color={COLORS.skin} />

      <Hair />

      {/* Ears, nose, eyes and a small smile */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Ball size={[0.014, 0.027, 0.019]} position={[side * 0.117, -0.004, 0.006]} color={COLORS.skin} />
          <Ball size={[0.0095, 0.0125, 0.006]} position={[side * 0.043, 0.004, -0.109]} rotation={[0, side * -0.35, 0]} color="#17110e" roughness={0.25} castShadow={false} />
        </group>
      ))}
      <Ball size={[0.0155, 0.017, 0.017]} position={[0, -0.02, -0.119]} color={COLORS.skin} />
      <mesh position={[0, -0.046, -0.1065]} rotation={[0.36, 0, Math.PI + 0.45]}>
        <torusGeometry args={[0.027, 0.0032, 5, 14, Math.PI - 0.9]} />
        <meshStandardMaterial color="#6e3f2c" roughness={0.7} />
      </mesh>

      <Glasses />
    </group>
  );
}

/**
 * Simple, neat hair as one smooth shape that follows the head.
 * The hairline is high at the forehead (slightly slanted), reaches the ears at the sides and the neck at the back.
 */
function makeHair() {
  const around = 48;
  const down = 16;
  const positions: number[] = [];
  const index: number[] = [];
  const deg = Math.PI / 180;
  const ease = THREE.MathUtils.smoothstep;
  for (let a = 0; a <= around; a++) {
    const turn = (a / around) * Math.PI * 2 - Math.PI; // 0 = front, +-PI = back
    const side = Math.abs(turn) / deg;
    const hairline = 57 + Math.sin(turn) * 5 + 36 * ease(side, 38, 78) + 34 * ease(side, 105, 160);
    const front = 1 - ease(side, 20, 95);
    for (let d = 0; d <= down + 1; d++) {
      const end = d > down; // one extra ring tucks the edge into the head
      const angle = (Math.min(d, down) / down) * hairline;
      const edge = ease(hairline - angle, 0, 16);
      const thick = end ? -0.004 : 0.007 + 0.013 * edge + 0.008 * front * edge * ease(angle, 5, 40);
      const [rx, ry, rz] = HEAD.map((r) => r + thick);
      const ring = Math.sin(angle * deg);
      positions.push(Math.sin(turn) * ring * rx, Math.cos(angle * deg) * ry, -Math.cos(turn) * ring * rz);
      if (a < around && d <= down) {
        const at = a * (down + 2) + d;
        index.push(at, at + 1, at + down + 2, at + 1, at + down + 3, at + down + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function Hair() {
  const geometry = useMemo(makeHair, []);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={COLORS.hair} roughness={0.62} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Clubmasters: thick dark brow bars over round, thin gold rims. Each side turns with the curve of the face. */
function Glasses() {
  const gold = { color: COLORS.glassesRim, metalness: 0.7, roughness: 0.3 };
  return (
    <group position={[0, 0.006, -0.128]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.047, 0, 0.004]} rotation={[0, side * -0.28, 0]}>
          <Pill radius={0.0085} height={0.078} position={[0, 0.026, 0]} rotation={[0, 0, Math.PI / 2 - side * 0.09]} color={COLORS.glasses} roughness={0.4} />
          <mesh scale={[1.06, 0.95, 1]}>
            <torusGeometry args={[0.032, 0.0026, 5, 28]} />
            <meshStandardMaterial {...gold} />
          </mesh>
          <mesh scale={[1.06, 0.95, 1]}>
            <circleGeometry args={[0.032, 32]} />
            <meshStandardMaterial color="#9fb7c9" transparent opacity={0.2} roughness={0.1} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {/* Bridge, and the arms back to the ears */}
      <Pill radius={0.003} height={0.026} position={[0, 0.008, -0.003]} rotation={[0, 0, Math.PI / 2]} {...gold} />
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.006, 0.009, 0.125]} position={[side * 0.104, 0.022, 0.074]} rotation={[0, side * 0.27, 0]} color={COLORS.glasses} />
      ))}
    </group>
  );
}

/** Baggy pants and sneakers. Thighs rest on the seat, shins drop to the floor. */
function Legs() {
  return (
    <>
      <SoftBox size={[0.36, 0.15, 0.22]} radius={0.07} position={[0, 0.07, 0.03]} color={COLORS.pants} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.105, 0, 0]}>
          {/* Thigh: slopes down toward the knee so it passes under the desk's front rail */}
          <SoftBox size={[0.165, 0.15, 0.46]} radius={0.07} position={[0, 0.04, -0.2]} rotation={[-0.2, 0, 0]} color={COLORS.pants} />
          <SoftBox size={[0.155, 0.46 + SEAT_LIFT, 0.165]} radius={0.07} position={[0, -0.2 - SEAT_LIFT / 2, -0.345]} rotation={[-0.05, 0, 0]} color={COLORS.pants} />
          {/* Sneaker: white upper with a round toe, dark sole */}
          <SoftBox size={[0.112, 0.085, 0.25]} radius={0.04} position={[0, -0.435 - SEAT_LIFT, -0.37]} color={COLORS.shoe} />
          <SoftBox size={[0.118, 0.026, 0.262]} radius={0.012} position={[0, -0.485 - SEAT_LIFT, -0.37]} color={COLORS.shoeSole} />
        </group>
      ))}
    </>
  );
}
