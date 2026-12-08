// Video 05, 2026: the teacher's living room (shots s2b, s14). Video 03's room box (RoomShell "live17": x -2.8 .. 2.8,
// z -2.4 back wall .. 3.6, ceiling 2.5, window x 0.2 .. 1.6 on the back wall) re-dressed so it reads as a different home:
// a sage sectional, a dusty-rose rug, a rectangular oak coffee table with her laptop, a stack of essays + a red pen, an
// apple and a mug; a low bookcase, a lake print + her "Teacher of the Year" award on the wall, a tripod floor lamp
// (the warm key, a visible source), sheer curtains, night outside.
// The teacher sits on the left-middle seat of the sectional (LIV26.teacher = soles of a seated extra, v5 chair contract:
// the card plane on the seat's front edge, the cushion behind it).
import React, { useMemo } from "react";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Model } from "../../../gen01/locations/house/kit";
import { RoomShell } from "../../../gen03/locations/rooms/shell";
import { RIGS, SHELL } from "../../../gen03/locations/rooms/layout";
import { Sectional } from "../../../gen03/locations/rooms/living17";
import { Drapes, FloorLamp, Frame, Mug } from "../../../gen03/locations/rooms/furniture";
import { std } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { BookRow, Paper, Pencil } from "../../../gen04/locations/school/parts";
import { rbox } from "../../../gen04/locations/props/kit";
import { Laptop26 } from "./gadgets";
import type { Screen26, ScreenOpts } from "./art";
import { essayPage, lakePrint, awardPrint } from "./art";

const Z0 = SHELL.z0;
const TABLE = { x: 0.48, z: 0.3, w: 1.05, d: 0.52, top: 0.42 };
/** marks (world metres) */
export const LIV26 = {
  /** soles of the seated teacher (sofaDoze / laptopSit): seat top 0.50, the v5 seat point 0.42 m above the soles,
   *  sunk 4 cm into the cushion; z = the seat's front edge */
  teacher: [0.12, 0.04, -0.36] as V3,
  table: TABLE,
  /** her laptop on the coffee table, turned toward the room (screen faces the front-right camera) */
  laptopTable: { pos: [0.66, TABLE.top, 0.26] as V3, rotY: 0.5, open: 1.9, scale: 1.2 },
  /** her laptop on her lap (s14, laptopSit): screen toward her (-z) */
  laptopLap: { pos: [0.13, 0.6, -0.2] as V3, rotY: Math.PI, open: 1.95 },   // keyboard at laptopSit pts.keys (≈ 0.62 m)
  lamp: [-1.0, 0, -0.95] as V3,
  light: { teacher: { gain: 0.96, tint: "#ffe8cc" }, teacherScreen: { gain: 0.94, tint: "#e4eaff" } },
};
export const RIG_L26 = { ...RIGS.live17, keyI: 0.72, fillI: 0.85, target: [0.3, 0.6, -0.4] as V3 };

const Rug26: React.FC = () => {
  const m = useCloth("waffle_pique_cotton", "#c9a49a", 4, 3, { normalScale: 0.7 });
  if (!m) return null;
  return <mesh material={m} rotation-x={-Math.PI / 2} position={[0.45, 0.004, 0.05]} receiveShadow><planeGeometry args={[2.9, 2.1]} /></mesh>;
};

/** rectangular oak coffee table on black hairpin legs, her school things on top */
const CoffeeTable26: React.FC<{ papers?: boolean }> = ({ papers = true }) => {
  const oak = useCloth("dark_wood", "#d2a274", 1, 1);
  const m = useMemo(() => ({ leg: std("#1c1b1a", 0.4, 0.6), stack: std("#f6f3ea", 0.9), apple: std("#c8302a", 0.45), stem: std("#4a3220", 0.8), leaf: std("#4f8a3a", 0.6), folder: std("#3a6ea8", 0.7) }), []);
  const g = useMemo(() => ({ top: rbox(TABLE.w, 0.045, TABLE.d, 0.01, 2), stack: rbox(0.22, 0.04, 0.285, 0.003, 1), folder: rbox(0.235, 0.008, 0.3, 0.004, 1) }), []);
  const page = essayPage(1);
  if (!oak) return null;
  const { x, z, top } = TABLE;
  return (
    <group>
      <mesh geometry={g.top} material={oak} position={[x, top - 0.0225, z]} castShadow receiveShadow />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} material={m.leg} position={[x + sx * (TABLE.w / 2 - 0.07), (top - 0.045) / 2, z + sz * (TABLE.d / 2 - 0.06)]} rotation={[sz * 0.06, 0, -sx * 0.06]} castShadow>
          <cylinderGeometry args={[0.008, 0.006, top - 0.045, 8]} />
        </mesh>
      ))}
      {papers ? (
        <>
          {/* the essays still to grade: a blue folder, a stack, the top page, a red pen */}
          <mesh geometry={g.folder} material={m.folder} position={[x - 0.3, top + 0.004, z + 0.02]} rotation-y={0.12} castShadow receiveShadow />
          <mesh geometry={g.stack} material={m.stack} position={[x - 0.3, top + 0.028, z + 0.01]} rotation-y={0.08} castShadow receiveShadow />
          <Paper pos={[x - 0.3, top + 0.048, z + 0.01]} rotY={0.08} map={page} w={0.215} />
          <Pencil pos={[x - 0.22, top + 0.052, z + 0.05]} rotY={0.7} color="#d0302a" />
          {/* an apple (teacher's) */}
          <group position={[x - 0.02, top, z - 0.14]}>
            <mesh material={m.apple} position-y={0.036} scale={[1, 0.88, 1]} castShadow><sphereGeometry args={[0.04, 18, 14]} /></mesh>
            <mesh material={m.stem} position={[0, 0.078, 0]} rotation-z={0.25}><cylinderGeometry args={[0.003, 0.003, 0.022, 6]} /></mesh>
            <mesh material={m.leaf} position={[0.012, 0.082, 0]} rotation={[0, 0, -0.9]} scale={[1, 0.4, 0.6]}><sphereGeometry args={[0.012, 8, 6]} /></mesh>
          </group>
          <Mug pos={[x - 0.42, top, z + 0.2]} color="#e8d6a0" rotY={2.2} />
        </>
      ) : null}
    </group>
  );
};

/** a low white bookcase against the back wall (left of the window) with books, a framed photo, a plant */
const Bookcase: React.FC = () => {
  const m = useMemo(() => ({ w: std("#efece6", 0.55), plant: std("#4f8a4a", 0.7), pot: std("#d8cfc0", 0.6) }), []);
  const x = -1.15, z = Z0 + 0.2, w = 1.1, d = 0.32, h = 0.82;
  return (
    <group>
      <mesh material={m.w} position={[x, h / 2, z]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
      <BookRow pos={[x - 0.2, 0.06, z + 0.02]} len={0.62} seed={61} depth={0.2} h={0.26} />
      <BookRow pos={[x - 0.24, 0.44, z + 0.02]} len={0.5} seed={62} depth={0.2} h={0.24} />
      <group position={[x + 0.38, h, z]}>
        <mesh material={m.pot} position-y={0.05} castShadow><cylinderGeometry args={[0.06, 0.05, 0.1, 16]} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={m.plant} position={[Math.cos(i * 1.3) * 0.04, 0.16 + (i % 2) * 0.04, Math.sin(i * 1.3) * 0.03]} rotation={[Math.sin(i) * 0.5, i, Math.cos(i * 2) * 0.6]} scale={[1, 2.2, 0.35]} castShadow><sphereGeometry args={[0.03, 8, 6]} /></mesh>)}
      </group>
    </group>
  );
};

export type Living26Props = {
  rig?: boolean; rigOverrides?: RigProps; lamp?: number;
  /** her laptop on the coffee table (s2b) */
  tableLaptop?: boolean; screen?: Screen26; t?: number; opts?: ScreenOpts; spill?: number; papers?: boolean;
};
export const Living26: React.FC<Living26Props> = ({ rig = true, rigOverrides, lamp = 1, tableLaptop = true, screen = "auto", t = 0, opts, spill = 4, papers = true }) => (
  <group>
    {rig ? <LookRig {...RIG_L26} {...rigOverrides} /> : null}
    <RoomShell dress="live17" doorOpen={0.9} env={0.4} />
    <Drapes kind="sheer" color="#f4f0ea" open={0.8} />
    <Rug26 />
    <Sectional color="#7d978e" />
    <CoffeeTable26 papers={papers} />
    {tableLaptop ? (
      <group position={LIV26.laptopTable.pos} rotation-y={LIV26.laptopTable.rotY} scale={LIV26.laptopTable.scale}>
        <Laptop26 open={LIV26.laptopTable.open} screen={screen} t={t} opts={opts} color="#c8cad0" spill={spill} />
      </group>
    ) : null}
    <FloorLamp pos={LIV26.lamp} on={lamp} light={1.6} />
    <Bookcase />
    <Frame pos={[-1.15, 1.5, Z0 + 0.002]} w={0.62} h={0.47} map={lakePrint()} frame="#3a2c22" mat={0.05} />
    <Frame pos={[-0.35, 1.38, Z0 + 0.002]} w={0.36} h={0.28} map={awardPrint()} frame="#1e1e22" mat={0.03} />
    <Model path="models/potted_tree/potted_tree.glb" pos={[2.25, 0, -1.95]} rotY={1.4} scale={1.0} />
    {/* night through the window: a faint cool spill */}
    <pointLight position={[0.9, 1.5, Z0 + 0.4]} color="#3e5490" intensity={0.3} distance={2.5} decay={2} />
  </group>
);
