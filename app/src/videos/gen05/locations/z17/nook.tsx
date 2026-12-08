// Video 05, 2017 Gen Z (agent D): the homework nook in video 03's Bedroom17 (the friend's 2017 bedroom, night, fairy
// lights), lightly re-dressed: a white desk pulled out in front of the back wall (posters + window behind her), her
// worksheet (ALGEBRA 1 HW 4.2), an algebra book, pencil + pink eraser + crumbs, white wired earbuds, a pastel bottle,
// sticky notes, a warm desk lamp (the key on her face), her backpack slumped at the desk leg, a chair behind her.
//   <Bedroom17Z lamp={1} sheet phoneOnDesk?={pose} />   (Bedroom17 + the nook)
//   Z17 marks: desk centre / top height (from the kidZ pose's desk anchor), her soles (card), the face point, the sheet
//   pose, the phone held flat over the sheet (insert), the phone lying on the desk (s12), card light.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as EXTRAS_MOD from "../../../../../../characters/styles/extras.js";
import type { V3 } from "../../../../engine/camera";
import { EXTRA_POSES, extraMpu } from "../../../../engine/crowd";
import type { ExtraPose } from "../../../../engine/crowd";
import { Bedroom17 } from "../../../gen03/locations/rooms";
import type { Bedroom17Props } from "../../../gen03/locations/rooms/bedroom17";
import { TableLamp } from "../../../gen03/locations/rooms/furniture";
import { std, Cable } from "../../../gen03/locations/rooms/crt";
import { Backpack, Pencil } from "../../../gen04/locations/school/parts";
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, text, rrect } from "../../../gen03/locations/screens/common";
import { worksheetTex, SHEET_M } from "./art";

type Anch = { pts: Record<string, [number, number] | null>; head: { cx: number; cy: number; r: number } };
const EX = EXTRAS_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => Anch };

/** her seated pose: the video 05 pose once it exists, else the video 04 stand-in (hands curled round a phone) */
export const Z_POSE = (EXTRA_POSES.includes("phoneOverSheet" as ExtraPose) ? "phoneOverSheet" : "sitTable") as ExtraPose;
const anch = EX.extraAnchors("kidZ", Z_POSE, 0);
const MPU = extraMpu("kidZ");
/** desk-top height under her hands (m) and her face height (m) for the pose */
const DESK_Y = (500 - (anch.pts.desk?.[1] ?? 363)) * MPU;
const FACE_Y = (500 - anch.head.cy) * MPU;

const DX = -0.62, DZ = -1.0, DW = 0.96, DD = 0.5;
export const Z17 = {
  pose: Z_POSE,
  desk: [DX, 0, DZ] as V3, deskW: DW, deskD: DD, top: DESK_Y,
  /** her soles: the card plane just behind the desk's back edge (she faces +z, the room / the camera) */
  card: [DX, 0, DZ - DD / 2 - 0.03] as V3,
  face: [DX, FACE_Y, DZ - DD / 2 - 0.03] as V3,
  /** the worksheet lying in front of her (centre on the desk top; its top edge points away from her, +z) */
  sheet: { pos: [DX - 0.02, DESK_Y + 0.0012, DZ - 0.02] as V3, rotY: 0.06 },
  /** the phone held flat over the sheet, screen up, top away from her (s11 insert), tipped a little toward her eyes */
  phoneHold: { pos: [DX - 0.03, DESK_Y + 0.16, DZ - 0.06] as V3, rot: [-Math.PI / 2 - 0.2, 0, Math.PI - 0.08] as V3 },
  /** the phone lying on the desk beside the sheet, screen up, readable from her seat (s12) */
  phoneDesk: { pos: [DX + 0.13, DESK_Y + 0.0045, DZ - 0.09] as V3, rot: [-Math.PI / 2, 0, Math.PI - 0.16] as V3 },
  lamp: [DX + 0.37, DESK_Y, DZ + 0.05] as V3,
  /** card light: the warm desk lamp + fairy lights */
  light: { gain: 0.97, tint: "#ffe6cf" },
};

// ---------------------------------------------------------------- drawn covers
const bookCover = () => paintTex("g05z-book-alg1", 512, 680, (g) => {
  g.fillStyle = "#2f6db0"; g.fillRect(0, 0, 512, 680);
  B.fill(g, B.wobble(rrect(0, 470, 512, 210, 2, 3, 0), 2, 4), "#f2b630");
  text(g, "ALGEBRA 1", 256, 120, { size: 82, font: DISPLAY, color: "#ffffff", align: "center", ink: "#1b2f5a", lw: 6 });
  text(g, "Concepts & Skills", 256, 200, { size: 38, font: HAND, color: "#dbe8ff", align: "center" });
  // a hand-drawn parabola on grid dots
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) B.dab(g, 96 + i * 40, 260 + j * 40, 2.4, 2.4, "#9fc0ea", 10 + i * 5 + j);
  const P: [number, number][] = []; for (let x = -1; x <= 1.001; x += 0.1) P.push([256 + x * 150, 430 - (1 - x * x) * 150]);
  B.stroke(g, P, { w: 9, seed: 7, color: "#ffffff", taper: [0.1, 0.1] });
  text(g, "Grade 8", 256, 580, { size: 46, font: DISPLAY, color: "#1b2f5a", align: "center" });
});
const stickyTop = () => paintTex("g05z-sticky", 256, 256, (g) => {
  g.fillStyle = "#ffe36a"; g.fillRect(0, 0, 256, 256);
  text(g, "quiz fri!!", 128, 96, { size: 56, font: HAND, color: "#3a3a8a", align: "center", rot: -0.06 });
  B.stroke(g, [[52, 150], [200, 146]], { w: 5, seed: 3, color: "#3a3a8a" });
});

// ---------------------------------------------------------------- the nook
const crumbs = (n: number, seed: number): [number, number, number][] => Array.from({ length: n }, (_, i) => {
  const a = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453, b = Math.sin(i * 39.346 + seed * 11.135) * 24634.6345;
  return [(a - Math.floor(a) - 0.5) * 0.09, (b - Math.floor(b) - 0.5) * 0.06, 0.5 + ((a * 7) % 1)];
});
export const HomeworkNook: React.FC<{ lamp?: number; sheet?: boolean }> = ({ lamp = 1, sheet = true }) => {
  const T = DESK_Y;
  const m = useMemo(() => ({
    top: std("#f5f2ec", 0.42), edge: std("#e9e4da", 0.5), leg: std("#d9c4a2", 0.5), chair: std("#bfe0d8", 0.55), chairLeg: std("#efe9df", 0.4),
    book: [new THREE.MeshStandardMaterial({ color: "#f3efe4", roughness: 0.8 }), std("#2a4f86", 0.6), new THREE.MeshStandardMaterial({ map: bookCover(), roughness: 0.55 }), std("#2a4f86", 0.6), std("#f3efe4", 0.8), std("#f3efe4", 0.8)],
    eraser: std("#f28fa8", 0.7), crumb: std("#e9a6b4", 0.8), bud: std("#f4f4f2", 0.3), bottle: std("#9fd8c8", 0.35), cap: std("#f4f1ea", 0.4),
    hl: std("#ffe23a", 0.45), hlCap: std("#2a2a30", 0.5), sticky: new THREE.MeshStandardMaterial({ map: stickyTop(), roughness: 0.85 }),
    sheet: new THREE.MeshStandardMaterial({ map: worksheetTex({ kind: "maddie" }, 2.6), roughness: 0.86 }),
    under: new THREE.MeshStandardMaterial({ map: worksheetTex({ kind: "maddie", seed: 5 }, 1.2), roughness: 0.86 }),
  }), []);
  const g = useMemo(() => ({
    top: new RoundedBoxGeometry(DW, 0.026, DD, 2, 0.008), apron: new THREE.BoxGeometry(DW - 0.1, 0.07, 0.018),
    book: new RoundedBoxGeometry(0.205, 0.034, 0.265, 2, 0.004), eraser: new RoundedBoxGeometry(0.048, 0.012, 0.022, 2, 0.003),
    crumb: new THREE.DodecahedronGeometry(0.0018, 0), bottle: new THREE.CylinderGeometry(0.036, 0.036, 0.22, 24), cap: new THREE.CylinderGeometry(0.03, 0.033, 0.04, 20),
    hl: new THREE.CylinderGeometry(0.008, 0.008, 0.12, 10), sheetG: new THREE.PlaneGeometry(SHEET_M.w, SHEET_M.h), sticky: new THREE.PlaneGeometry(0.076, 0.076),
    seat: new RoundedBoxGeometry(0.42, 0.04, 0.4, 3, 0.015), back: new RoundedBoxGeometry(0.42, 0.3, 0.035, 3, 0.012),
  }), []);
  const cr = useMemo(() => crumbs(26, 3), []);
  const x0 = DX - DW / 2 + 0.06, x1 = DX + DW / 2 - 0.06, z0 = DZ - DD / 2 + 0.05, z1 = DZ + DD / 2 - 0.05;
  return (
    <group>
      {/* desk: white top on birch legs, an apron at the front */}
      <mesh geometry={g.top} material={m.top} position={[DX, T - 0.013, DZ]} castShadow receiveShadow />
      <mesh geometry={g.apron} material={m.edge} position={[DX, T - 0.06, DZ + DD / 2 - 0.03]} castShadow />
      {[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z], i) => (
        <mesh key={i} material={m.leg} position={[x, (T - 0.026) / 2, z]} castShadow><cylinderGeometry args={[0.016, 0.012, T - 0.026, 10]} /></mesh>
      ))}
      {/* her chair (mint), mostly behind her card */}
      <group position={[DX + 0.03, 0, DZ - DD / 2 - 0.25]}>
        <mesh geometry={g.seat} material={m.chair} position-y={0.42} castShadow receiveShadow />
        <mesh geometry={g.back} material={m.chair} position={[0, 0.66, -0.19]} rotation-x={-0.08} castShadow />
        {[[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].map(([x, z], i) => <mesh key={i} material={m.chairLeg} position={[x, 0.2, z]} castShadow><cylinderGeometry args={[0.013, 0.011, 0.4, 8]} /></mesh>)}
      </group>
      {/* the worksheet in front of her (a second sheet peeking under it) */}
      {sheet ? <>
        <mesh geometry={g.sheetG} material={m.under} position={[Z17.sheet.pos[0] + 0.035, T + 0.0006, Z17.sheet.pos[2] + 0.03]} rotation={[-Math.PI / 2, 0, Math.PI + Z17.sheet.rotY - 0.16]} receiveShadow />
        <mesh geometry={g.sheetG} material={m.sheet} position={Z17.sheet.pos} rotation={[-Math.PI / 2, 0, Math.PI + Z17.sheet.rotY]} receiveShadow />
      </> : null}
      {/* algebra book (closed) at her left, a sticky note on it */}
      <mesh geometry={g.book} material={m.book} position={[DX - 0.33, T + 0.017, DZ - 0.02]} rotation-y={Math.PI - 0.14} castShadow receiveShadow />
      <mesh geometry={g.sticky} material={m.sticky} position={[DX - 0.31, T + 0.035, DZ + 0.06]} rotation={[-Math.PI / 2, 0, Math.PI - 0.3]} />
      {/* pencil, eraser + crumbs, highlighter */}
      <Pencil pos={[DX + 0.12, T, DZ + 0.12]} rotY={0.5} />
      <mesh geometry={g.eraser} material={m.eraser} position={[DX + 0.2, T + 0.006, DZ + 0.04]} rotation-y={-0.4} castShadow />
      {cr.map(([x, z, s], i) => <mesh key={i} geometry={g.crumb} material={m.crumb} position={[DX + 0.05 + x, T + 0.0014, DZ + 0.13 + z]} scale={s} />)}
      <group position={[DX - 0.16, T + 0.008, DZ + 0.17]} rotation={[0, 1.2, Math.PI / 2]}>
        <mesh geometry={g.hl} material={m.hl} castShadow />
        <mesh material={m.hlCap} position-y={0.066}><cylinderGeometry args={[0.0085, 0.0085, 0.025, 10]} /></mesh>
      </group>
      {/* white wired earbuds trailing across the back of the desk */}
      <Cable pts={[[DX + 0.31, T + 0.003, DZ - 0.2], [DX + 0.22, T + 0.003, DZ - 0.14], [DX + 0.16, T + 0.003, DZ - 0.2], [DX + 0.08, T + 0.003, DZ - 0.17]]} r={0.0016} color="#f2f2ee" />
      <Cable pts={[[DX + 0.31, T + 0.003, DZ - 0.2], [DX + 0.36, T + 0.003, DZ - 0.12], [DX + 0.33, T + 0.003, DZ - 0.07]]} r={0.0016} color="#f2f2ee" />
      <mesh geometry={g.crumb} material={m.bud} position={[DX + 0.08, T + 0.007, DZ - 0.17]} scale={4} castShadow />
      <mesh geometry={g.crumb} material={m.bud} position={[DX + 0.33, T + 0.007, DZ - 0.065]} scale={4} castShadow />
      {/* pastel bottle */}
      <group position={[DX - 0.38, T, DZ - 0.17]}>
        <mesh geometry={g.bottle} material={m.bottle} position-y={0.11} castShadow />
        <mesh geometry={g.cap} material={m.cap} position-y={0.24} castShadow />
      </group>
      {/* the desk lamp: the warm key on her face (a visible source) */}
      <group position={Z17.lamp} scale={0.62}><TableLamp pos={[0, 0, 0]} base="#f2efea" shade="#fbf6ee" h={0.5} on={lamp} light={0.5} color="#ffc68a" /></group>
      {/* her backpack slumped against the desk's right front leg */}
      <Backpack pos={[DX + DW / 2 + 0.12, 0, DZ + 0.12]} rot={[0.12, -0.9, 0.08]} color="#7a6ad0" seed={4} />
    </group>
  );
};

/** video 03's 2017 bedroom (night, fairy lights) + the homework nook */
export const Bedroom17Z: React.FC<Bedroom17Props & { lamp?: number; sheet?: boolean }> = ({ lamp = 1, sheet = true, ...p }) => (
  <group>
    <Bedroom17 {...p} />
    <HomeworkNook lamp={lamp} sheet={sheet} />
  </group>
);
