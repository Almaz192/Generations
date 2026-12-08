// 2017, mom's living room (shots 13, 16): the same room box re-dressed in "live17": greige walls, grey-brown laminate,
// white shaker door; a floating grey sectional (chaise on the right) facing a flat TV (off) on the front wall, a
// console table behind the sofa, a wooden tripod floor lamp with a linen drum shade (THE key light, next to her), a
// round wood coffee table with her tea mug, a candle in a jar, the car keys in a tray; throw pillows, a chunky knit
// throw, a big neutral rug, an abstract print + a felt letter board, a fiddle-leaf fig, sheer curtains, night outside.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Model, NoInk } from "../../../gen01/locations/house/kit";
import { RoomShell } from "./shell";
import { R17, RIGS, SHELL } from "./layout";
import { std, glow } from "./crt";
import { Drapes, FloorLamp, Frame, Mug, TableLamp, cushionGeo, tex, useCloth } from "./furniture";
import { abstractPrint, letterBoard } from "./draw";

const { z0: Z0, z1: Z1 } = SHELL;

// ---------------------------------------------------------------- sectional
/** low modern sectional: back section x -0.78 .. 2.06 (back at z -1.32), seat depth 0.95, chaise on the right to z 0.62 */
export const Sectional: React.FC<{ color?: string; pillows?: boolean }> = ({ color = "#a4a6aa", pillows = true }) => {
  const fab = useCloth("velour_velvet", color, 2, 1.2, { normalScale: 0.55 });
  const pil = usePBR(tex("waffle_pique_cotton", 1, 1, { color: "#e9e3d8", normalScale: 0.8 }));
  const pil2 = useCloth("velour_velvet", "#c99a3a", 1, 1, { normalScale: 0.6 });
  const g = useMemo(() => ({
    base: cushionGeo(2.84, 0.26, 0.95, 0.04), chaise: cushionGeo(0.85, 0.26, 0.98, 0.04),
    seat: cushionGeo(0.92, 0.16, 0.82, 0.06), seatCh: cushionGeo(0.8, 0.16, 1.7, 0.06),
    back: cushionGeo(0.92, 0.46, 0.2, 0.08), backFrame: cushionGeo(2.84, 0.36, 0.16, 0.04),
    arm: cushionGeo(0.16, 0.36, 0.95, 0.04), armCh: cushionGeo(0.16, 0.36, 1.92, 0.04),
    leg: new THREE.CylinderGeometry(0.02, 0.015, 0.08, 10), pillow: cushionGeo(0.46, 0.44, 0.13, 0.07),
  }), []);
  const m = useMemo(() => ({ leg: std("#2a2420", 0.5) }), []);
  if (!fab || !pil || !pil2) return null;
  const zb = -1.32, sy = 0.08;
  return (
    <group>
      <mesh geometry={g.base} material={fab} position={[0.64, sy + 0.13, zb + 0.475]} castShadow receiveShadow />
      <mesh geometry={g.chaise} material={fab} position={[1.635, sy + 0.13, zb + 0.95 + 0.49]} castShadow receiveShadow />
      <mesh geometry={g.backFrame} material={fab} position={[0.64, sy + 0.44, zb + 0.08]} castShadow receiveShadow />
      {[-0.29, 0.64].map((x, i) => <mesh key={i} geometry={g.seat} material={fab} position={[x, sy + 0.34, zb + 0.52]} castShadow receiveShadow />)}
      <mesh geometry={g.seatCh} material={fab} position={[1.62, sy + 0.34, zb + 0.97]} castShadow receiveShadow />
      {[-0.29, 0.64, 1.6].map((x, i) => <mesh key={i} geometry={g.back} material={fab} position={[x, sy + 0.64, zb + 0.2]} rotation-x={-0.18} castShadow receiveShadow />)}
      <mesh geometry={g.arm} material={fab} position={[-0.78 + 0.08, sy + 0.44, zb + 0.475]} castShadow receiveShadow />
      <mesh geometry={g.armCh} material={fab} position={[2.06 - 0.08, sy + 0.44, zb + 0.96]} castShadow receiveShadow />
      {[[-0.72, zb + 0.06], [-0.72, zb + 0.9], [2.0, zb + 0.06], [2.0, zb + 1.86], [1.27, zb + 1.86], [0.9, zb + 0.06]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={m.leg} position={[x, 0.04, z]} />)}
      {pillows ? (
        <>
          <mesh geometry={g.pillow} material={pil} position={[-0.52, sy + 0.66, zb + 0.34]} rotation={[-0.3, 0.35, 0.05]} castShadow />
          <mesh geometry={g.pillow} material={pil2} position={[1.78, sy + 0.66, zb + 0.36]} rotation={[-0.3, -0.3, -0.05]} castShadow />
          <Model path="models/throw_pillows_01/throw_pillows_01.glb" pos={[0.95, sy + 0.42, zb + 0.4]} rotY={0} scale={0.7} />
        </>
      ) : null}
    </group>
  );
};

/** chunky knit throw folded over the chaise end (thick cable-like ridges) */
const KnitThrow: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const knit = usePBR(tex("waffle_pique_cotton", 2, 3, { color: "#efe8dc", normalScale: 2.2 }));
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.75, 0.9, 30, 36);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = (y + 0.45) / 0.9;
      const fold = Math.min(1, Math.max(0, (u - 0.6) / 0.15));
      const zz = 0.018 * Math.sin(x * 40) + (u > 0.6 ? -fold * 0.08 : 0);
      const yy = u < 0.6 ? 0.02 + 0.008 * Math.sin(y * 20) : 0.02 + Math.sin(fold * Math.PI / 2) * 0.05 - Math.max(0, u - 0.75) * 0.9;
      p.setXYZ(i, x, yy, (u < 0.6 ? (0.6 - u) * 0.9 : 0) + zz - 0.25);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  if (!knit) return null;
  knit.side = THREE.DoubleSide;
  return <mesh geometry={geo} material={knit} position={pos} rotation-y={rotY} castShadow receiveShadow />;
};

const CoffeeTable17: React.FC<{ pos: V3 }> = ({ pos }) => {
  const oak = useCloth("dark_wood", "#d8a878", 1, 1);
  const m = useMemo(() => ({ leg: std("#1c1b1a", 0.4, 0.6), tray: std("#cfc3b0", 0.5), keys: std("#b9bcc0", 0.25, 0.95), fob: std("#1e1e22", 0.5), book1: std("#3a5a6a", 0.8), book2: std("#e8e0d2", 0.85), jar: new THREE.MeshStandardMaterial({ color: "#f2e7d6", roughness: 0.2, transparent: true, opacity: 0.55 }), wax: std("#f4efe4", 0.7), flame: glow("#ffb24a", 7) }), []);
  if (!oak) return null;
  const top = 0.42;
  return (
    <group position={pos}>
      <mesh material={oak} position-y={top - 0.02} castShadow receiveShadow><cylinderGeometry args={[0.46, 0.46, 0.04, 48]} /></mesh>
      {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 + 0.3; return <mesh key={i} material={m.leg} position={[Math.cos(a) * 0.3, (top - 0.04) / 2, Math.sin(a) * 0.3]} rotation={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]} castShadow><cylinderGeometry args={[0.012, 0.009, top - 0.04, 8]} /></mesh>; })}
      <mesh material={m.book1} position={[-0.12, top + 0.015, 0.16]} rotation-y={0.3} castShadow><boxGeometry args={[0.28, 0.03, 0.22]} /></mesh>
      <mesh material={m.book2} position={[-0.1, top + 0.04, 0.15]} rotation-y={0.1} castShadow><boxGeometry args={[0.24, 0.02, 0.18]} /></mesh>
      {/* candle in a jar (lit: a tiny visible source) */}
      <group position={[-0.2, top, -0.12]}>
        <mesh material={m.jar}><cylinderGeometry args={[0.045, 0.045, 0.1, 20, 1, true]} /></mesh>
        <mesh material={m.wax} position-y={0.03}><cylinderGeometry args={[0.042, 0.042, 0.06, 20]} /></mesh>
        <NoInk><mesh material={m.flame} position-y={0.075} scale={[1, 1.8, 1]}><sphereGeometry args={[0.007, 8, 6]} /></mesh></NoInk>
        <pointLight position={[0, 0.12, 0]} color="#ffae5a" intensity={0.18} distance={1.4} decay={2} />
      </group>
    </group>
  );
};

/** keys in a small tray (the ones she grabs in 16) */
export const CarKeys: React.FC<{ pos: V3; tray?: boolean }> = ({ pos, tray = true }) => {
  const m = useMemo(() => ({ tray: std("#cfc3b0", 0.5), key: std("#c2c5ca", 0.25, 0.95), fob: std("#1e1e22", 0.5), ring: std("#d0d3d8", 0.2, 1) }), []);
  return (
    <group position={pos}>
      {tray ? <mesh material={m.tray} position-y={0.008}><cylinderGeometry args={[0.09, 0.08, 0.016, 28]} /></mesh> : null}
      <mesh material={m.ring} position={[0, 0.022, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[0.014, 0.002, 6, 18]} /></mesh>
      <mesh material={m.fob} position={[0.028, 0.024, 0.01]} rotation-y={0.5}><boxGeometry args={[0.032, 0.012, 0.05]} /></mesh>
      <mesh material={m.key} position={[-0.03, 0.022, -0.012]} rotation-y={-0.6}><boxGeometry args={[0.012, 0.003, 0.055]} /></mesh>
    </group>
  );
};

const ConsoleTable: React.FC = () => {
  const oak = useCloth("dark_wood", "#d8a878", 1.4, 0.4);
  const m = useMemo(() => ({ leg: std("#1c1b1a", 0.4, 0.6), vase: std("#e8e2d6", 0.3), leaf: std("#6f8a6a", 0.8), board: new THREE.MeshStandardMaterial({ map: letterBoard(), roughness: 0.95 }), frame: std("#b8895a", 0.6) }), []);
  if (!oak) return null;
  const z = -1.55, top = 0.76;
  return (
    <group>
      <mesh material={oak} position={[0.55, top, z]} castShadow receiveShadow><boxGeometry args={[1.5, 0.035, 0.34]} /></mesh>
      {[[-0.17, -0.14], [-0.17, 0.14], [1.27, -0.14], [1.27, 0.14]].map(([x, dz], i) => <mesh key={i} material={m.leg} position={[x, top / 2, z + dz]} castShadow><boxGeometry args={[0.02, top, 0.02]} /></mesh>)}
      {/* letter board leaning on the wall + a vase with eucalyptus */}
      <group position={[0.2, top + 0.02, z - 0.1]} rotation-x={-0.14}>
        <mesh material={m.frame} position-y={0.17} castShadow><boxGeometry args={[0.46, 0.36, 0.025]} /></mesh>
        <mesh material={m.board} position={[0, 0.17, 0.014]}><planeGeometry args={[0.42, 0.32]} /></mesh>
      </group>
      <group position={[1.0, top + 0.02, z]}>
        <mesh material={m.vase} position-y={0.12} castShadow><cylinderGeometry args={[0.05, 0.07, 0.24, 20]} /></mesh>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} material={m.leaf} position={[Math.sin(i * 2.1) * 0.06, 0.32 + (i % 3) * 0.05, Math.cos(i * 1.7) * 0.04]} rotation={[0.2 * Math.sin(i), i, 0.4 * Math.cos(i * 1.3)]}><cylinderGeometry args={[0.004, 0.004, 0.28, 4]} /></mesh>)}
      </group>
    </group>
  );
};

const FlatTV: React.FC = () => {
  const m = useMemo(() => ({ glass: std("#0b0c0e", 0.08, 0.3), bez: std("#141416", 0.4), cab: std("#f1eee8", 0.45), oak: std("#c99a6a", 0.6) }), []);
  const z = Z1 - 0.02;
  return (
    <group>
      <group position={[R17.tv[0], R17.tv[1], z]} rotation-y={Math.PI}>
        <mesh material={m.bez} position-z={0.025} castShadow><boxGeometry args={[1.24, 0.72, 0.04]} /></mesh>
        <mesh material={m.glass} position-z={0.0455}><planeGeometry args={[1.21, 0.69]} /></mesh>
      </group>
      <TableLamp pos={[R17.tv[0] + 0.62, 0.51, Z1 - 0.26]} on={0.85} light={0.55} h={0.42} base="#2c2a28" shade="#f4efe6" />
      <group position={[R17.tv[0], 0, Z1 - 0.24]}>
        <mesh material={m.cab} position-y={0.3} castShadow receiveShadow><boxGeometry args={[1.7, 0.42, 0.42]} /></mesh>
        {[-0.8, 0.8].map((x) => <mesh key={x} material={m.oak} position={[x, 0.045, 0]}><boxGeometry args={[0.03, 0.09, 0.36]} /></mesh>)}
      </group>
    </group>
  );
};

const Rug17: React.FC = () => {
  const teddy = usePBR(tex("curly_teddy_natural", 4, 3, { color: "#cfc8bc", normalScale: 0.9 }));
  if (!teddy) return null;
  return <mesh material={teddy} rotation-x={-Math.PI / 2} position={[0.55, 0.004, 0.15]} receiveShadow><planeGeometry args={[3.0, 2.3]} /></mesh>;
};

export type LivingRoom17Props = { rig?: boolean; rigOverrides?: RigProps; lamp?: number; keys?: boolean; mug?: boolean; doorOpen?: number };
export const LivingRoom17: React.FC<LivingRoom17Props> = ({ rig = true, rigOverrides, lamp = 1, keys = true, mug = true, doorOpen = 1.2 }) => (
  <group>
    {rig ? <LookRig {...RIGS.live17} {...rigOverrides} /> : null}
    <RoomShell dress="live17" doorOpen={doorOpen} env={0.4} />
    <Drapes kind="sheer" color="#f2efe8" open={0.85} />
    <Rug17 />
    <Sectional />
    <KnitThrow pos={[1.66, 0.42, 0.25]} rotY={-Math.PI / 2} />
    <ConsoleTable />
    <CoffeeTable17 pos={[0.35, 0, 0.02]} />
    {mug ? <Mug pos={R17.mug} color="#3e5a6e" rotY={-2.4} /> : null}
    {keys ? <CarKeys pos={[R17.keys[0], R17.keys[1] - 0.004, R17.keys[2]]} /> : null}
    <FloorLamp pos={R17.lamp} on={lamp} light={1.7} />
    <FlatTV />
    <Frame pos={[-0.55, 1.62, Z0 + 0.002]} w={0.55} h={0.74} map={abstractPrint()} frame="#e8e2d6" mat={0.06} />
    <Model path="models/potted_tree/potted_tree.glb" pos={[2.25, 0, -1.95]} rotY={0.6} scale={1.0} />
    {/* night through the window: a faint cool spill */}
    <pointLight position={[0.9, 1.5, Z0 + 0.4]} color="#3e5490" intensity={0.3} distance={2.5} decay={2} />
  </group>
);
void RoundedBoxGeometry;
