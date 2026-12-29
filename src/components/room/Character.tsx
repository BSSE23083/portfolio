"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS } from "@/config/scene.config";
import { Box } from "./primitives";
import { StaticMerge } from "./StaticMerge";
import { SEAT_LIFT, SEAT_TOP } from "./Chair";
import { useRoom } from "../store";
import { reportIfMoved } from "./PaceFrames";

const damp = THREE.MathUtils.damp;

// Resting arm pose: upper arms angled forward, forearms reaching to the keyboard.
const UPPER_ARM = 0.35;
const FOREARM = 1.5; // tilted up a little so the hands rest on the laptop keyboard, above the desk
const ARM_IN = 0.2; // how much the arms angle inward toward the laptop

/**
 * Low-poly Abdul, seated and typing. Faces -z (toward the desk).
 * `waving`: stops typing, raises the right arm and waves.
 */
export function Character({ waving = false }: { waving?: boolean }) {
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftForearm = useRef<THREE.Group>(null);
  const rightForearm = useRef<THREE.Group>(null);
  const leftHand = useRef<THREE.Mesh>(null);
  const rightHand = useRef<THREE.Mesh>(null);
  const lastPose = useRef<number[]>([]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // Phones (calm): he holds still in his typing pose, so the room only needs drawing when something changes.
    const live = useRoom.getState().calm ? 0 : 1;

    // Breathing
    if (torso.current) {
      torso.current.scale.y = 1 + Math.sin(t * 1.5) * 0.012 * live;
      torso.current.rotation.x = -0.1 + Math.sin(t * 1.5) * 0.008 * live;
    }

    // Head: small idle movements, plus gently following the cursor
    if (head.current) {
      const idleYaw = (Math.sin(t * 0.37) * 0.07 + Math.sin(t * 0.11) * 0.05) * live;
      const idlePitch = Math.sin(t * 0.53) * 0.035 * live;
      const yaw = waving ? 0 : idleYaw - state.pointer.x * 0.3 * live;
      const pitch = waving ? -0.05 : 0.2 + idlePitch - state.pointer.y * 0.12 * live;
      head.current.rotation.y = live ? damp(head.current.rotation.y, yaw, 4, dt) : yaw;
      head.current.rotation.x = live ? damp(head.current.rotation.x, pitch, 4, dt) : pitch;
    }

    // Typing: quick, slightly irregular taps
    const tapL = waving || !live ? 0 : Math.max(0, Math.sin(t * 13.1)) * Math.max(0, Math.sin(t * 2.3 + 1)) * 0.07;
    const tapR = waving || !live ? 0 : Math.max(0, Math.sin(t * 11.7 + 2)) * Math.max(0, Math.sin(t * 1.9)) * 0.07;
    // Phones (calm): every part goes straight to its pose, without moving (its shadow would move)
    const to = (value: number, target: number, rate: number) => (live ? damp(value, target, rate, dt) : target);
    if (leftForearm.current) leftForearm.current.rotation.x = to(leftForearm.current.rotation.x, FOREARM + tapL, 18);
    if (leftHand.current) leftHand.current.rotation.x = tapL * 2;
    if (rightHand.current) rightHand.current.rotation.x = tapR * 2;

    // Right arm: types normally, lifts and waves when asked
    if (rightArm.current && rightForearm.current) {
      const arm = rightArm.current.rotation;
      const fore = rightForearm.current.rotation;
      if (waving) {
        // Phones (calm): no wave, he just holds his hand up.
        arm.x = to(arm.x, 0.3, 6);
        arm.z = to(arm.z, 2.2, 6);
        fore.x = to(fore.x, 0.2, 6);
        fore.z = to(fore.z, 0.55 + live * Math.sin(t * 9) * 0.4, 10);
      } else {
        arm.x = to(arm.x, UPPER_ARM, 6);
        arm.z = to(arm.z, 0, 6);
        fore.x = to(fore.x, FOREARM + tapR, 14);
        fore.z = to(fore.z, 0, 8);
      }
    }

    // Shadows on phones are redrawn only when something moves: report when any part of him did.
    const parts = [torso, head, leftArm, rightArm, leftForearm, rightForearm, leftHand, rightHand];
    reportIfMoved(
      lastPose.current,
      parts.flatMap((p) => (p.current ? [p.current.rotation.x, p.current.rotation.y, p.current.rotation.z, p.current.scale.y] : [])),
    );
  });

  return (
    <group position={[0, SEAT_TOP, 0]}>
      {/* Phones: he holds still, so all of him becomes a mesh or two (StaticMerge, phoneOnly) */}
      <StaticMerge phoneOnly late>
      <StaticMerge>
        <Legs />
      </StaticMerge>

      {/* Torso leans slightly toward the desk */}
      <group ref={torso} position={[0, 0.02, 0.04]} rotation={[-0.1, 0, 0]}>
        <Box size={[0.37, 0.47, 0.21]} position={[0, 0.235, 0]} color={COLORS.shirt} />
        <Box size={[0.085, 0.05, 0.085]} position={[0, 0.49, 0]} color={COLORS.skin} />

        <group ref={head} position={[0, 0.515, 0]}>
          <StaticMerge>
            <Head />
          </StaticMerge>
        </group>

        {/* Left arm */}
        <group ref={leftArm} position={[-0.225, 0.42, 0]} rotation={[UPPER_ARM, -ARM_IN, 0]}>
          <Arm forearmRef={leftForearm} handRef={leftHand} />
        </group>
        {/* Right arm */}
        <group ref={rightArm} position={[0.225, 0.42, 0]} rotation={[UPPER_ARM, ARM_IN, 0]}>
          <Arm forearmRef={rightForearm} handRef={rightHand} />
        </group>
      </group>
      </StaticMerge>
    </group>
  );
}

function Arm({ forearmRef, handRef }: { forearmRef: React.RefObject<THREE.Group | null>; handRef: React.RefObject<THREE.Mesh | null> }) {
  return (
    <>
      {/* Short t-shirt sleeve, then bare arm */}
      <Box size={[0.105, 0.16, 0.115]} position={[0, -0.06, 0]} color={COLORS.shirt} />
      <Box size={[0.08, 0.14, 0.085]} position={[0, -0.2, 0]} color={COLORS.skin} />
      <group ref={forearmRef} position={[0, -0.27, 0]} rotation={[FOREARM, 0, 0]}>
        <Box size={[0.072, 0.25, 0.078]} position={[0, -0.125, 0]} color={COLORS.skin} />
        <Box ref={handRef} size={[0.075, 0.075, 0.035]} position={[0, -0.285, 0.005]} color={COLORS.skin} />
      </group>
    </>
  );
}

function Head() {
  const g = COLORS.glasses;
  return (
    <>
      <Box size={[0.185, 0.21, 0.2]} position={[0, 0.105, 0]} color={COLORS.skin} />
      {/* Hair: top, back, sides and a short fringe */}
      <Box size={[0.2, 0.07, 0.215]} position={[0, 0.225, 0.005]} color={COLORS.hair} />
      <Box size={[0.2, 0.16, 0.05]} position={[0, 0.15, 0.09]} color={COLORS.hair} />
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.02, 0.1, 0.13]} position={[side * 0.095, 0.17, 0.03]} color={COLORS.hair} />
      ))}
      <Box size={[0.19, 0.035, 0.03]} position={[0, 0.2, -0.098]} rotation={[0.25, 0, 0]} color={COLORS.hair} />
      {/* Ears and nose */}
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.015, 0.045, 0.03]} position={[side * 0.098, 0.1, 0.0]} color={COLORS.skin} />
      ))}
      <Box size={[0.025, 0.045, 0.025]} position={[0, 0.095, -0.108]} color={COLORS.skin} />

      {/* Clubmaster glasses: thick dark brow bar, thin gold lower rims */}
      <group position={[0, 0.125, -0.104]}>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.046, 0, 0]}>
            <Box size={[0.076, 0.02, 0.012]} position={[0, 0.014, 0]} color={g} />
            <Box size={[0.066, 0.005, 0.008]} position={[0, -0.03, 0]} color={COLORS.glassesRim} metalness={0.7} roughness={0.3} />
            <Box size={[0.005, 0.04, 0.008]} position={[side * 0.033, -0.01, 0]} color={COLORS.glassesRim} metalness={0.7} roughness={0.3} />
            <Box size={[0.005, 0.04, 0.008]} position={[side * -0.033, -0.01, 0]} color={COLORS.glassesRim} metalness={0.7} roughness={0.3} />
            <mesh position={[0, -0.008, 0]}>
              <planeGeometry args={[0.062, 0.04]} />
              <meshStandardMaterial color="#9fb7c9" transparent opacity={0.28} roughness={0.1} side={THREE.DoubleSide} />
            </mesh>
            {/* Temple arm */}
            <Box size={[0.006, 0.01, 0.12]} position={[side * 0.05, 0.012, 0.06]} color={g} />
          </group>
        ))}
        <Box size={[0.02, 0.006, 0.008]} position={[0, 0.006, 0]} color={COLORS.glassesRim} metalness={0.7} roughness={0.3} />
      </group>
    </>
  );
}

/** Baggy pants and sneakers. Thighs rest on the seat, shins drop to the floor. */
function Legs() {
  return (
    <>
      <Box size={[0.36, 0.14, 0.2]} position={[0, 0.07, 0.03]} color={COLORS.pants} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.105, 0, 0]}>
          {/* Thigh: slopes down toward the knee so it passes under the desk's front rail */}
          <Box size={[0.165, 0.15, 0.44]} position={[0, 0.04, -0.2]} rotation={[-0.2, 0, 0]} color={COLORS.pants} />
          <Box size={[0.155, 0.44 + SEAT_LIFT, 0.165]} position={[0, -0.2 - SEAT_LIFT / 2, -0.345]} rotation={[-0.05, 0, 0]} color={COLORS.pants} />
          {/* Sneaker: white upper, dark sole */}
          <Box size={[0.11, 0.065, 0.25]} position={[0, -0.435 - SEAT_LIFT, -0.37]} color={COLORS.shoe} />
          <Box size={[0.115, 0.025, 0.26]} position={[0, -0.485 - SEAT_LIFT, -0.37]} color={COLORS.shoeSole} />
        </group>
      ))}
    </>
  );
}
