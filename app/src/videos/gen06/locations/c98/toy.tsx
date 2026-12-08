// Video 06, agent C (1998): OUR furry robot toy, built in 3D so it can blink, talk and glow on cue (not a copy of any brand's
// toy): a round teal-fur body with a cream belly, two big lidded eyes, a small orange beak (the lower half drops when it
// talks), tall pink-lined ears, little wing-arms and orange feet. Units are body radii (the body is ~1 unit wide, ears
// reach ~1.45): `size` = metres per unit, so size 0.2 gives a 0.29 m toy.
//   <FuzzToy pos rotY size blink beak glow sound wiggle />
//   blink 0..1 (1 = lids shut), beak 0..1 (1 = wide open), glow 0..1 (eyes shine yellow-green + a light), sound 0..1 (little
//   sound arcs beside the beak), wiggle = a tiny body shake in radians.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { tex } from "../../../gen03/locations/rooms/cloth";

const std = (color: string, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

export const TOY_COL = { fur: "#4db4c9", furDark: "#2f93ad", belly: "#f6e8c8", ear: "#f18fa6", beak: "#f5a02a", foot: "#f08a24", eye: "#fffbea" };

/** a lid: a hemisphere shell that swings from retracted (inside the head) to covering the eye */
const LID = (() => { const g = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); return g; })();
const ARC = new THREE.TorusGeometry(1, 0.045, 6, 16, 1.15);

export type FuzzToyProps = { pos: V3; rotY?: number; rot?: V3; size?: number; blink?: number; beak?: number; glow?: number; sound?: number; wiggle?: number; sleepy?: number; back?: boolean; lift?: number; screwOut?: number; doorOff?: number; cavBats?: boolean };
export const FuzzToy: React.FC<FuzzToyProps> = ({ pos, rotY = 0, rot, size = 0.2, blink = 0, beak = 0, glow = 0, sound = 0, wiggle = 0, sleepy = 0, back = false, lift = 0, screwOut = 0, doorOff = 0, cavBats = true }) => {
  const fur = usePBR(tex("curly_teddy_natural", 3, 2, { color: TOY_COL.fur, normalScale: 1.1 }));
  const furB = usePBR(tex("curly_teddy_natural", 2, 2, { color: TOY_COL.belly, normalScale: 1.1 }));
  const m = useMemo(() => ({
    ear: std(TOY_COL.ear, 0.95), beak: std(TOY_COL.beak, 0.45), foot: std(TOY_COL.foot, 0.55), pupil: std("#1b1420", 0.35),
    spark: new THREE.MeshBasicMaterial({ color: "#ffffff" }), door: std("#e9ecf2", 0.45, { emissive: "#aab0bd", emissiveIntensity: 0.35 }), screw: std("#7c808a", 0.35, { metalness: 0.5 }), slot: std("#2a2c32", 0.6), cell: std("#caa04a", 0.35, { metalness: 0.6 }),
    arc: new THREE.MeshBasicMaterial({ color: "#fff6c8", transparent: true, depthWrite: false }),
  }), []);
  const eyeM = useMemo(() => new THREE.MeshStandardMaterial({ color: TOY_COL.eye, roughness: 0.4 }), []);
  eyeM.emissive.set(glow > 0 ? "#c9ff4a" : "#fff3d0"); eyeM.emissiveIntensity = glow > 0 ? 3.2 * glow : 0.4 * lift; eyeM.color.set(glow > 0 ? "#e8ffb0" : TOY_COL.eye);
  m.arc.opacity = Math.min(1, sound);
  if (fur) { fur.emissive.set(TOY_COL.fur); fur.emissiveIntensity = 0.55 * lift; }
  if (furB) { furB.emissive.set(TOY_COL.belly); furB.emissiveIntensity = 0.4 * lift; }
  if (!fur || !furB) return null;
  const lidAng = -Math.PI * 0.96 * (1 - Math.max(blink, sleepy * 0.0));
  const lidOpen = (side: number) => lidAng * 1 + side * 0;
  return (
    <group position={pos} rotation={rot ?? [0, rotY, wiggle]} scale={size}>
      <group>
        {/* body + belly + ears + tuft */}
        <mesh material={fur} position={[0, 0.58, 0]} scale={[1, 1.1, 0.96]} castShadow receiveShadow><sphereGeometry args={[0.5, 28, 20]} /></mesh>
        <mesh material={furB} position={[0, 0.36, 0.3]} scale={[0.78, 0.9, 0.5]} castShadow><sphereGeometry args={[0.42, 22, 16]} /></mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.3, 1.02, -0.02]} rotation={[0, 0, -s * 0.42]}>
            <mesh material={fur} position={[0, 0.3, 0]} castShadow><coneGeometry args={[0.2, 0.62, 12]} /></mesh>
            <mesh material={m.ear} position={[0, 0.27, 0.07]} scale={[0.62, 0.8, 0.5]}><coneGeometry args={[0.2, 0.62, 12]} /></mesh>
          </group>
        ))}
        <mesh material={fur} position={[0, 1.12, 0.1]} rotation={[0.35, 0, 0]} castShadow><coneGeometry args={[0.08, 0.22, 8]} /></mesh>
        {/* the back: a plain smooth back with a screwed battery door and NO switch (back = true draws the door) */}
        {back ? (
          <group position={[0, 0.34, -0.468]} rotation={[0, Math.PI, 0]}>
            {/* the open battery bay (shown once the door has moved clear): a dark plate + the batteries inside */}
            {doorOff > 0.25 ? (
              <group>
                <mesh material={m.slot} position={[0, 0, 0.045]}><boxGeometry args={[0.3, 0.26, 0.01]} /></mesh>
                {cavBats ? [0.06, -0.06].map((y, i) => <mesh key={i} material={m.cell} position={[0, y, 0.065]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 0.26, 12]} /></mesh>) : null}
              </group>
            ) : null}
            {/* the door with its single screw; doorOff 0 -> 1: it comes away, swings and drops */}
            <group position={[0.05 * doorOff, -2.6 * Math.max(0, doorOff - 0.35) ** 2, 0.25 * Math.min(1, doorOff * 1.6)]} rotation={[-0.5 * doorOff, 0, 0.9 * doorOff]}>
              <mesh material={m.door} castShadow><boxGeometry args={[0.4, 0.34, 0.05]} /></mesh>
              <group position={[-0.12, 0.1, 0.03 + 0.07 * screwOut]} rotation-z={-screwOut * Math.PI * 6}>
                <mesh material={m.screw} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.03, 0.03, 0.014, 12]} /></mesh>
                <mesh material={m.slot} position={[0, 0, 0.009]} rotation-z={0.6}><boxGeometry args={[0.05, 0.007, 0.004]} /></mesh>
              </group>
            </group>
          </group>
        ) : null}
        {/* wing-arms */}
        {[-1, 1].map((s) => <mesh key={s} material={fur} position={[s * 0.5, 0.5, 0.04]} rotation={[0, 0, s * 0.6]} scale={[0.34, 0.8, 0.5]} castShadow><sphereGeometry args={[0.28, 14, 10]} /></mesh>)}
        {/* feet */}
        {[-1, 1].map((s) => <mesh key={s} material={m.foot} position={[s * 0.2, 0.05, 0.4]} scale={[0.95, 0.42, 1.5]} castShadow><sphereGeometry args={[0.16, 14, 10]} /></mesh>)}
        {/* eyes: ball, pupil, retracting lid */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.205, 0.74, 0.33]} rotation={[0, s * 0.12, 0]}>
            <mesh material={eyeM}><sphereGeometry args={[0.2, 20, 14]} /></mesh>
            <mesh material={m.pupil} position={[0, -0.005, 0.158]} scale={[1, 1, 0.55]}><sphereGeometry args={[0.092, 14, 10]} /></mesh>
            <mesh material={m.spark} position={[-0.03, 0.03, 0.2]} visible={blink < 0.6}><sphereGeometry args={[0.02, 8, 6]} /></mesh>
            {blink > 0.9 ? <mesh material={m.pupil} position={[0, -0.03, 0.222]} rotation={[0, 0, 0.05 * s]}><boxGeometry args={[0.2, 0.014, 0.006]} /></mesh> : null}
            <group rotation={[lidOpen(s), 0, 0]}><mesh material={fur} geometry={LID} scale={0.215} castShadow /></group>
          </group>
        ))}
        {/* beak: fixed upper half, lower half hinged at the corner */}
        <mesh material={m.beak} position={[0, 0.55, 0.455]} scale={[1.1, 0.5, 0.95]} castShadow><sphereGeometry args={[0.11, 16, 10]} /></mesh>
        <group position={[0, 0.535, 0.43]} rotation={[0.62 * beak, 0, 0]}>
          <mesh material={m.beak} position={[0, -0.022, 0.03]} scale={[1.0, 0.38, 0.85]} castShadow><sphereGeometry args={[0.1, 16, 10]} /></mesh>
        </group>
        <mesh material={m.pupil} position={[0, 0.545, 0.47]} scale={[0.7, 0.12 + 0.5 * beak, 0.3]}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
      </group>
      {/* eye glow: a visible source (the eyes shine in the dark) */}
      <pointLight position={[0, 0.75, 0.9]} color="#c5ff58" intensity={0.45 * glow} distance={2.2} decay={2} />
      {/* sound arcs beside the beak */}
      {sound > 0.02 ? (
        <NoInk>
          {[-1, 1].map((s) => [0.62, 0.84, 1.06].map((r, k) => (
            <mesh key={`${s}${k}`} geometry={ARC} material={m.arc} position={[s * 0.45, 0.62, 0.55]} rotation={[0, s * 0.5, s > 0 ? -0.575 : Math.PI - 0.575]} scale={r * 0.62 * (0.85 + 0.2 * sound)} />
          )))}
        </NoInk>
      ) : null}
    </group>
  );
};
