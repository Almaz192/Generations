// Video 08 (agent D): the 2002 household phone line at the wall: a beige corded phone on a small oak side table (with a
// warm table lamp = the key of the s8 close-up), a white two-way splitter plugged into the wall jack (one cord to the
// phone, one to the modem). Built in code, no logos.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Cable } from "../../../gen03/locations/rooms/crt";
import { TableLamp } from "../../../gen03/locations/rooms/furniture";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import type { V3 } from "../../../../engine/camera";

export const TABLE02 = { pos: [2.5, 0, 0.62] as V3, top: 0.42 };
const std = (color: string, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });

/** wavy curl along a path (a coiled handset cord) */
const coil = (a: V3, b: V3, sag: number, turns = 14, r = 0.012): V3[] => Array.from({ length: turns * 6 + 1 }, (_, i) => {
  const u = i / (turns * 6), ang = u * turns * Math.PI * 2;
  return [a[0] + (b[0] - a[0]) * u + Math.cos(ang) * r * 0.3, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u) + Math.sin(ang) * r, a[2] + (b[2] - a[2]) * u + Math.cos(ang) * r * 0.6] as V3;
});

export const PhoneTable02: React.FC<{ lamp?: number }> = ({ lamp = 1 }) => {
  const oak = useCloth("dark_wood", "#c08a52", 0.5, 0.5);
  const g = useMemo(() => ({
    base: new RoundedBoxGeometry(0.2, 0.07, 0.24, 3, 0.025), handset: new RoundedBoxGeometry(0.23, 0.04, 0.055, 3, 0.02), end: new THREE.SphereGeometry(0.036, 14, 10),
    pad: new THREE.BoxGeometry(0.11, 0.004, 0.08), key: new THREE.BoxGeometry(0.02, 0.005, 0.014), top: new THREE.BoxGeometry(0.46, 0.03, 0.42), leg: new THREE.BoxGeometry(0.035, 0.39, 0.035),
  }), []);
  const m = useMemo(() => ({ beige: std("#e6d6a8", 0.4), dark: std("#3a352c", 0.6), keyM: std("#fbf6e4", 0.5), pad: std("#4a4234", 0.7), note: std("#fff3a8", 0.9) }), []);
  if (!oak) return null;
  const [tx, , tz] = TABLE02.pos, T = TABLE02.top;
  return (
    <group>
      <mesh geometry={g.top} material={oak} position={[tx, T - 0.015, tz]} castShadow receiveShadow />
      {[[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={oak} position={[tx + x, 0.195, tz + z]} castShadow />)}
      {/* the beige phone, turned toward the camera */}
      <group position={[tx - 0.03, T, tz + 0.04]} rotation-y={-0.45} scale={1.7}>
        <mesh geometry={g.base} material={m.beige} position-y={0.035} castShadow />
        <mesh geometry={g.pad} material={m.pad} position={[0, 0.073, 0.02]} />
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} geometry={g.key} material={m.keyM} position={[-0.034 + (i % 3) * 0.034, 0.078, -0.012 + Math.floor(i / 3) * 0.0175]} />)}
        <group position={[0, 0.103, -0.065]}>
          <mesh geometry={g.handset} material={m.beige} castShadow />
          {[-1, 1].map((s) => <mesh key={s} geometry={g.end} material={m.beige} position={[s * 0.105, -0.004, 0]} scale={[0.9, 0.8, 0.9]} castShadow />)}
        </group>
      </group>
      <mesh geometry={g.pad} material={m.note} position={[tx + 0.12, T + 0.003, tz + 0.1]} rotation-y={0.4} scale={[0.7, 1, 0.8]} />
      <TableLamp pos={[tx + 0.12, T, tz - 0.1]} on={lamp} h={0.5} light={0.9} />
      {/* the long line cord to the splitter is drawn in pc02; the coiled handset cord: handset end -> base side */}
      <Cable pts={coil([tx - 0.03 + 0.17, T + 0.17, tz + 0.04 - 0.14], [tx - 0.03 + 0.2, T + 0.1, tz + 0.04 + 0.1], 0.1, 10, 0.018)} r={0.0035} color="#3a342a" />
    </group>
  );
};

/** white two-way splitter plugged into the wall plate (wall at x = 2.8), cords leave toward -x */
export const Splitter02: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => new RoundedBoxGeometry(0.04, 0.05, 0.055, 2, 0.008), []);
  const m = useMemo(() => ({ w: std("#f2efe6", 0.45), dark: std("#2a2822", 0.7) }), []);
  return (
    <group position={pos}>
      <mesh geometry={g} material={m.w} castShadow />
      {[-0.014, 0.014].map((z) => <mesh key={z} material={m.dark} position={[-0.0205, 0, z]}><boxGeometry args={[0.002, 0.014, 0.014]} /></mesh>)}
    </group>
  );
};
export { coil };
