"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS } from "@/config/scene.config";
import { Ball, Box, Pill, SoftBox } from "./primitives";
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
      <Legs />

      {/* Torso leans slightly toward the desk */}
      <group ref={torso} position={[0, 0.02, 0.04]} rotation={[-0.1, 0, 0]}>
        <SoftBox size={[0.37, 0.48, 0.22]} radius={0.095} position={[0, 0.235, 0]} color={COLORS.shirt} />
        <Pill radius={0.045} height={0.16} position={[0, 0.49, 0]} color={COLORS.skin} />
        {/* Collar */}
        <mesh position={[0, 0.472, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.05, 0.013, 10, 28]} />
          <meshStandardMaterial color={COLORS.shirt} roughness={0.85} />
        </mesh>

        <group ref={head} position={[0, 0.515, 0]}>
          <Head />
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
          <Ball size={[0.042, 0.045, 0.024]} color={COLORS.skin} />
          {/* Four fingers, slightly fanned, and a thumb on the inner side */}
          {[-1.5, -0.5, 0.5, 1.5].map((n) => (
            <Pill key={n} radius={0.0108} height={Math.abs(n) > 1 ? 0.058 : 0.07} position={[n * 0.0205, -0.052, 0]} rotation={[-0.12, 0, n * 0.1]} color={COLORS.skin} />
          ))}
          <Pill radius={0.012} height={0.056} position={[side * -0.044, -0.014, 0]} rotation={[0, 0, side * -0.75]} color={COLORS.skin} />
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
      <Ball size={HEAD} color={COLORS.skin} />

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
        <torusGeometry args={[0.027, 0.0032, 8, 20, Math.PI - 0.9]} />
        <meshStandardMaterial color="#6e3f2c" roughness={0.7} />
      </mesh>

      <Glasses />
    </group>
  );
}

/** Locks of hair: size, position, rotation. They break up the smooth cap into full, wavy hair. */
const LOCKS: [[number, number, number], [number, number, number], [number, number, number]][] = [
  // Swept fringe: long locks from the parting (his left), all combed the same way and lifted off the forehead
  [[0.052, 0.027, 0.05], [0.064, 0.099, -0.064], [0.35, -0.5, -0.5]],
  [[0.076, 0.03, 0.046], [0.008, 0.108, -0.088], [0.4, 0.05, 0.16]],
  [[0.066, 0.027, 0.046], [-0.046, 0.094, -0.078], [0.4, 0.45, 0.42]],
  // Full on top, combed over in the same direction
  [[0.094, 0.036, 0.062], [-0.006, 0.128, -0.04], [0.15, 0.15, 0.12]],
  [[0.1, 0.04, 0.082], [0, 0.12, 0.016], [-0.1, 0, 0.04]],
  // Sides: as thick as the top, down to the ears and smooth towards the back
  [[0.034, 0.056, 0.06], [0.098, 0.056, -0.012], [0.15, 0, 0.2]],
  [[0.034, 0.056, 0.06], [-0.098, 0.056, -0.012], [0.15, 0, -0.2]],
  [[0.05, 0.088, 0.078], [0.084, 0.03, 0.05], [0, 0, 0.06]],
  [[0.05, 0.088, 0.078], [-0.084, 0.03, 0.05], [0, 0, -0.06]],
  // Back, down to the neck
  [[0.1, 0.085, 0.056], [0, -0.03, 0.083], [-0.25, 0, 0]],
];

function Hair() {
  return (
    <>
      {/* The cap is tipped back: high at the forehead, low at the neck */}
      <mesh scale={[0.127, 0.138, 0.131]} rotation={[0.7, 0, 0]} castShadow receiveShadow>
        <sphereGeometry args={[1, 36, 24, 0, Math.PI * 2, 0, 1.7]} />
        <meshStandardMaterial color={COLORS.hair} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {LOCKS.map(([size, position, rotation], i) => (
        <Ball key={i} size={size} position={position} rotation={rotation} color={COLORS.hair} roughness={0.6} />
      ))}
    </>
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
            <torusGeometry args={[0.032, 0.0026, 8, 36]} />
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
