// Video 08 living room (agent A): THE CLOCK per era (drivable: `time` in hours, e.g. 4.25 = 4:15; s4 spins it an hour)
// + the rest of the mantel décor (no Christmas): standing photo frames, a vase with flowers, candlesticks, books.
//   1962: a brass + teak STARBURST wall clock hung over the mantel (big: it has to read in s4's wide)
//   1986: a wooden tambour clock on the shelf          2002: a brass carriage clock on the shelf
//   2017: a big round metal farmhouse wall clock over the mantel     2026: a minimal oak-ring clock on the shelf
// Hands: boxes >= 2 px on screen (no sub-pixel flicker); dial = a brush-drawn texture.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { Frame } from "../../../gen03/locations/rooms/furniture";
import type { Era8 } from "../../eras";
import { FIRE, MANTEL_Y, ROOM } from "./layout";
import { clockDial, familySnap } from "./draw";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const Z0 = ROOM.z0;

/** the two hands (+ a centre cap) in the dial's local frame (dial in the xy plane, +z out), r = dial radius */
const Hands: React.FC<{ time: number; r: number; color?: string; z?: number }> = ({ time, r, color = "#1a1410", z = 0.004 }) => {
  const m = useMemo(() => std(color, 0.4, 0.3), [color]);
  const h = ((time % 12) + 12) % 12, mi = ((time % 1) + 1) % 1;
  const ah = -(h / 12) * Math.PI * 2, am = -mi * Math.PI * 2;
  const hw = Math.max(0.012, r * 0.09), mw = Math.max(0.009, r * 0.06), hl = r * 0.55, ml = r * 0.82;
  return (
    <group position-z={z}>
      <group rotation-z={ah}><mesh material={m} position={[0, hl / 2 - r * 0.06, 0]}><boxGeometry args={[hw, hl, 0.004]} /></mesh></group>
      <group rotation-z={am}><mesh material={m} position={[0, ml / 2 - r * 0.08, 0.005]}><boxGeometry args={[mw, ml, 0.004]} /></mesh></group>
      <mesh material={m} position-z={0.009} rotation-x={Math.PI / 2}><cylinderGeometry args={[r * 0.07, r * 0.07, 0.006, 16]} /></mesh>
    </group>
  );
};
const Dial: React.FC<{ style: Parameters<typeof clockDial>[0]; r: number }> = ({ style, r }) => {
  const m = useMemo(() => std("#ffffff", 0.55, 0, { map: clockDial(style), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), [style]);
  return <mesh material={m}><circleGeometry args={[r, 48]} /></mesh>;
};

/** where the clock's dial centre is per era (world) and its radius (for cameras / focus) */
export const CLOCK_FACE: Record<Era8, { c: V3; r: number }> = {
  e62: { c: [FIRE.x, 1.86, Z0 + 0.07], r: 0.15 },
  e86: { c: [FIRE.x, MANTEL_Y + 0.17, Z0 + 0.2], r: 0.075 },
  e02: { c: [FIRE.x, MANTEL_Y + 0.11, Z0 + 0.19], r: 0.05 },
  e17: { c: [FIRE.x, 1.86, Z0 + 0.04], r: 0.3 },
  e26: { c: [FIRE.x, MANTEL_Y + 0.15, Z0 + 0.18], r: 0.11 },
};

export const EraClock: React.FC<{ era: Era8; time: number }> = ({ era, time }) => {
  const m = useMemo(() => ({ brass: std("#c8a050", 0.3, 0.85), teak: std("#8a5a30", 0.5), wood: std("#6a4026", 0.45), metal: std("#2a2826", 0.45, 0.6), oak: std("#c8a078", 0.6), glass: new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false }) }), []);
  const F = CLOCK_FACE[era];
  if (era === "e62") return (
    <group position={F.c}>
      {/* brass rays (alternating long / short), a teak ring, the dial */}
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, L = i % 2 ? 0.17 : 0.27; return <mesh key={i} material={m.brass} position={[Math.cos(a) * (F.r + 0.02 + L / 2), Math.sin(a) * (F.r + 0.02 + L / 2), -0.025]} rotation-z={a} castShadow><boxGeometry args={[L, 0.014, 0.01]} /></mesh>; })}
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; return <mesh key={`b${i}`} material={m.brass} position={[Math.cos(a) * (F.r + 0.33), Math.sin(a) * (F.r + 0.33), -0.025]}><sphereGeometry args={[0.018, 10, 8]} /></mesh>; })}
      <mesh material={m.teak} position-z={-0.012} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[F.r + 0.035, F.r + 0.035, 0.03, 40]} /></mesh>
      <group position-z={0.0045}><Dial style="starburst" r={F.r} /><Hands time={time} r={F.r} /></group>
    </group>
  );
  if (era === "e17") return (
    <group position={F.c}>
      <mesh material={m.metal} rotation-x={Math.PI / 2} position-z={-0.012} castShadow><torusGeometry args={[F.r + 0.015, 0.018, 10, 48]} /></mesh>
      <mesh material={m.metal} position-z={-0.028}><circleGeometry args={[F.r + 0.01, 48]} /></mesh>
      <group position-z={-0.02}><Dial style="modern" r={F.r} /><Hands time={time} r={F.r} /></group>
    </group>
  );
  if (era === "e86") return (
    <group position={[F.c[0], MANTEL_Y, F.c[2] - 0.02]}>
      {/* tambour: a plinth + an arched (napoleon-hat) wooden case, the dial in front */}
      <mesh material={m.wood} position-y={0.02} castShadow><boxGeometry args={[0.4, 0.04, 0.12]} /></mesh>
      <mesh material={m.wood} position-y={0.1} castShadow><boxGeometry args={[0.24, 0.12, 0.1]} /></mesh>
      <mesh material={m.wood} position-y={0.17} rotation-x={Math.PI / 2} scale={[1.9, 1, 1]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.1, 32, 1, false]} /></mesh>
      <mesh material={m.brass} position={[0, 0.17, 0.051]} rotation-x={Math.PI / 2}><torusGeometry args={[0.083, 0.008, 8, 32]} /></mesh>
      <group position={[0, 0.17, 0.052]}><Dial style="tambour" r={0.075} /><Hands time={time} r={0.075} /></group>
    </group>
  );
  if (era === "e02") return (
    <group position={[F.c[0], MANTEL_Y, F.c[2] - 0.02]}>
      <mesh material={m.brass} position-y={0.07} castShadow><boxGeometry args={[0.13, 0.14, 0.09]} /></mesh>
      <mesh material={m.brass} position-y={0.15} castShadow><boxGeometry args={[0.15, 0.02, 0.1]} /></mesh>
      <mesh material={m.brass} position-y={0.175} rotation-z={Math.PI / 2}><torusGeometry args={[0.03, 0.005, 6, 16, Math.PI]} /></mesh>
      <group position={[0, 0.11, 0.0455]}><Dial style="carriage" r={0.05} /><Hands time={time} r={0.05} /></group>
    </group>
  );
  return (
    <group position={[F.c[0], MANTEL_Y, F.c[2]]}>
      <mesh material={m.oak} position-y={0.012} castShadow><boxGeometry args={[0.16, 0.024, 0.07]} /></mesh>
      <mesh material={m.oak} position-y={0.15} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.125, 0.125, 0.04, 40]} /></mesh>
      <group position={[0, 0.15, 0.021]}><Dial style="minimal" r={0.11} /><Hands time={time} r={0.11} /></group>
    </group>
  );
};

/** small things on the shelf per era (no Christmas), arranged left and right of the clock */
export const MantelDecor: React.FC<{ era: Era8 }> = ({ era }) => {
  const m = useMemo(() => ({
    vase: std(era === "e62" ? "#3f7f80" : era === "e86" ? "#a8643a" : era === "e02" ? "#2e4a3a" : era === "e17" ? "#f2f0ea" : "#c8b49a", 0.3),
    stem: std("#3f6a3a", 0.7), bloom: [std(era === "e86" ? "#e8b83a" : "#e86a5a", 0.6), std("#f4e8d0", 0.6), std(era === "e26" ? "#c8a060" : "#d84a6a", 0.6)],
    brass: std("#c8a050", 0.3, 0.85), candle: std("#f2ece2", 0.6), book: [std("#7a2e2a", 0.8), std("#2e4a6a", 0.8), std("#c8a46a", 0.8)],
  }), [era]);
  const y = MANTEL_Y, zb = Z0 + 0.13;
  const frameC = era === "e62" ? "#c8a050" : era === "e86" ? "#4a2e1a" : era === "e02" ? "#6a4a2a" : era === "e17" ? "#1e1e20" : "#c8a878";
  const X = FIRE.x;
  return (
    <group>
      {/* standing photo frames (tilted back a little) */}
      <group position={[X - 0.56, y, zb]} rotation={[-0.12, 0.25, 0]}><Frame pos={[0, 0.11, 0]} w={0.15} h={0.2} map={familySnap(1)} frame={frameC} mat={0.02} /></group>
      <group position={[X + 0.42, y, zb + 0.02]} rotation={[-0.12, -0.2, 0]}><Frame pos={[0, 0.085, 0]} w={0.17} h={0.13} map={familySnap(3)} frame={frameC} mat={0.02} /></group>
      {/* a vase with a few flowers (right end) */}
      <group position={[X + 0.66, y, zb - 0.02]}>
        <mesh material={m.vase} position-y={0.09} castShadow><cylinderGeometry args={[0.045, 0.06, 0.18, 20]} /></mesh>
        {[[-0.03, 0.34, 0.2], [0.02, 0.38, -0.1], [0.05, 0.31, -0.35], [-0.05, 0.3, 0.45]].map(([dx, h, rz], i) => (
          <group key={i}>
            <mesh material={m.stem} position={[dx * 0.5, 0.18 + (h - 0.18) / 2, 0]} rotation-z={rz * 0.3}><cylinderGeometry args={[0.005, 0.005, h - 0.18, 6]} /></mesh>
            <mesh material={m.bloom[i % 3]} position={[dx * 1.5, h, 0]} castShadow><sphereGeometry args={[0.032, 12, 8]} /></mesh>
          </group>
        ))}
      </group>
      {/* left end: candlesticks (1962 / 1986) or a stack of books */}
      {era === "e62" || era === "e86" ? [-0.74, -0.34].map((x, i) => (
        <group key={i} position={[X + x, y, zb]}>
          <mesh material={m.brass} position-y={0.012}><cylinderGeometry args={[0.035, 0.04, 0.024, 16]} /></mesh>
          <mesh material={m.brass} position-y={0.07}><cylinderGeometry args={[0.011, 0.016, 0.1, 10]} /></mesh>
          <mesh material={m.candle} position-y={0.19} castShadow><cylinderGeometry args={[0.011, 0.012, 0.14, 10]} /></mesh>
        </group>
      )) : (
        <group position={[X - 0.34, y, zb]}>
          {[0, 1, 2].map((k) => <mesh key={k} material={m.book[k]} position={[0, 0.018 + k * 0.036, 0]} rotation-y={(k - 1) * 0.12} castShadow><boxGeometry args={[0.22 - k * 0.02, 0.034, 0.15]} /></mesh>)}
        </group>
      )}
    </group>
  );
};
