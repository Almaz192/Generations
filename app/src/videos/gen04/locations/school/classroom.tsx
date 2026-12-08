// Video 04: ONE classroom, six eras (layout.ts CLS): the same box (windows + daylight on the right wall, the door near
// the front of the left wall, the board on the front wall, cubbies / coat hooks on the back wall) re-dressed per era:
//   e68  black slate chalkboard, alphabet strip, pull-down map, flag, globe, lift-lid wooden desks, wood wainscot +
//        maple strip floor, plaster ceiling with pendant fluorescents, roller shades, coat hooks with jackets
//   e85  green chalkboard, colour alphabet strip, metal-legged desks + orange chairs, a beige classroom computer on a
//        cart, posters, beige block walls, speckled VCT, lay-in troffers, venetian blinds
//   e99  whiteboard, overhead projector on its cart + pull-down screen, a CRT TV on a ceiling bracket, the CRT
//        computer corner, cubbies with backpacks, blue chairs
//   e07  whiteboard, ceiling projector, flat-screen computer corner (optional: the hallway is the main 2007 set)
//   e17  interactive whiteboard (projected lesson) + short-throw arm, a laptop cart, desks in pods of four, bright chairs,
//        growth-mindset posters, a reading beanbag
//   e26  smart display, a hanging phone-pouch caddy by the door, laptops on the desks, LED panels, birch desks
// The teacher's desk is NOT here (its own component, by the drawer agent): its mark is layout.ts TEACHER_DESK.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, Model, DustMotes } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { CRT } from "../../../gen03/locations/rooms/crt";
import { Beanbag } from "../../../gen03/locations/rooms/furniture";
import { CLS, ClassEra, SCHOOL_RIGS, TEACHER_DESK, classSeats, Seat } from "./layout";
import { cmuWall, ceilingTile, vctFloor, surfaceMat } from "./tex";
import { board68, board85, board99, board07, iwb17, smart26, alphaStrip, worldMap, screen85, screen99, screen07, laptop26, projected99, caddyTex, worksheet, PosterId } from "./draw";
import { std, glow, useCloth, hash, instanced, mtx, SchoolEnv, EnvSpot, Troffer, PendantFluoro, LedPanel, Poster, CorkBoard, SchoolClock, FlagPole, Globe, BookRow, BookStack, Backpack, HungCoat, UnitVent, OutsideView, LightShaft, TrashCan, Paper, Pencil, SchoolDoor } from "./parts";
import { Desks } from "./desks";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT, win: WIN, door: DOOR, board: BRD } = CLS;
const W = X1 - X0, D = Z1 - Z0;

// ---------------------------------------------------------------- era finishes
type Fin = {
  wall: string; accent?: string; wains?: string; floor: "wood" | "vct" | "lvt"; ceiling: "plaster" | "tile"; base: string;
  winFrame: string; winMetal: number; door: string; doorStyle: "half" | "slit"; doorFrame: string; light: "pendant" | "troffer" | "led";
  lampTint: string; shade: "roller" | "blinds"; shadeCol: string; shadeOpen: number; hall: string;
};
const FIN: Record<ClassEra, Fin> = {
  e68: { wall: "#dfe5cc", wains: "#b07c4c", floor: "wood", ceiling: "plaster", base: "#7a5232", winFrame: "#ece6d4", winMetal: 0, door: "#b07a46", doorStyle: "half", doorFrame: "#7a5232", light: "pendant", lampTint: "#f6f2e0", shade: "roller", shadeCol: "#efe2c0", shadeOpen: 0.72, hall: "#d8d0b0" },
  e85: { wall: "#ebdcbc", floor: "vct", ceiling: "tile", base: "#5a4030", winFrame: "#5e4c3a", winMetal: 0.5, door: "#a8743e", doorStyle: "slit", doorFrame: "#6a5040", light: "troffer", lampTint: "#fff0d8", shade: "blinds", shadeCol: "#e6d6b4", shadeOpen: 0.5, hall: "#e0d4b4" },
  e99: { wall: "#dde3e6", floor: "vct", ceiling: "tile", base: "#2f4a7a", winFrame: "#b4b8bc", winMetal: 0.6, door: "#b8844e", doorStyle: "slit", doorFrame: "#4a5a7a", light: "troffer", lampTint: "#f4f6ff", shade: "blinds", shadeCol: "#f0f0ec", shadeOpen: 0.55, hall: "#d8dde0" },
  e07: { wall: "#ece4d2", floor: "vct", ceiling: "tile", base: "#4a3236", winFrame: "#b4b8bc", winMetal: 0.6, door: "#b8844e", doorStyle: "slit", doorFrame: "#5a3a3e", light: "troffer", lampTint: "#f8f6f0", shade: "blinds", shadeCol: "#f0f0ec", shadeOpen: 0.6, hall: "#e8e0cc" },
  e17: { wall: "#f1efe8", accent: "#a8d4cc", floor: "vct", ceiling: "tile", base: "#6a6e74", winFrame: "#b4b8bc", winMetal: 0.6, door: "#c8945a", doorStyle: "slit", doorFrame: "#6a6e74", light: "troffer", lampTint: "#f6f8ff", shade: "blinds", shadeCol: "#d8dadc", shadeOpen: 0.6, hall: "#eceae4" },
  e26: { wall: "#f3f0e9", accent: "#bccab2", floor: "lvt", ceiling: "tile", base: "#e8e6e0", winFrame: "#2a2c2e", winMetal: 0.4, door: "#d2a878", doorStyle: "slit", doorFrame: "#2a2c2e", light: "led", lampTint: "#f8f8ff", shade: "roller", shadeCol: "#cfd2d2", shadeOpen: 0.8, hall: "#ecebe6" },
};
const VCT: Partial<Record<ClassEra, { cols: string[]; pick: (i: number, j: number) => number; speck: string[] }>> = {
  e85: { cols: ["#d8c49a", "#c8b086"], pick: (i, j) => (i + j) % 2, speck: ["#7a5a3a", "#f4ead4", "#a07a50"] },
  e99: { cols: ["#d6d8d4", "#d6d8d4", "#5a7ab0"], pick: (i, j) => (i === 1 && j === 1 ? 2 : 0), speck: ["#7a7e86", "#ffffff", "#9aa4b4"] },
  e07: { cols: ["#e4dcc8", "#e4dcc8", "#8a3a3e"], pick: (i, j) => (i === 2 && j === 0 ? 2 : (i + j) % 2), speck: ["#9a8a74", "#ffffff"] },
  e17: { cols: ["#d0d2d0", "#bcc0c0"], pick: (i, j) => (i + j) % 2, speck: ["#7a7e80", "#ffffff"] },
};

// ---------------------------------------------------------------- the shell
const winCenters = () => WIN.zs.map((z) => [X1, (WIN.y0 + WIN.y1) / 2, z] as V3);
export const ClassroomShell: React.FC<{ era: ClassEra; doorOpen?: number; env?: number; lamps?: number }> = ({ era, doorOpen = 0.0, env = 0.55, lamps = 1 }) => {
  const f = FIN[era];
  const surf = useMemo(() => ({ cmu: cmuWall(), ceil: ceilingTile(), vct: VCT[era] ? vctFloor(era, VCT[era]!.cols, VCT[era]!.pick, VCT[era]!.speck) : null }), [era]);
  const maple = useCloth("wood_floor", "#e8c08a", W / 1.6, D / 1.6, { roughnessValue: 0.55 });
  const lvt = useCloth("laminate_floor_02", "#d6c4a8", W / 1.7, D / 1.7, { roughnessValue: 0.6 });
  const plaster = usePBR(TX("plastered_wall_04", "arm", { color: "#f4f0e4", repeat: [3, 3] }));
  const wains = useCloth("dark_wood", f.wains ?? "#b07c4c", 2, 0.6, { roughnessValue: 0.55 });
  const mats = useMemo(() => ({
    wall: surfaceMat(surf.cmu, { color: f.wall, rough: 0.85, normalScale: 0.8 }),
    accent: surfaceMat(surf.cmu, { color: f.accent ?? f.wall, rough: 0.85, normalScale: 0.8 }),
    ceil: (() => { const m = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); m.emissive.set("#e6e2da"); m.emissiveIntensity = 0.32; return m; })(),
    vct: surf.vct ? surfaceMat(surf.vct, { repeat: [W / surf.vct.size[0], D / surf.vct.size[1]], rough: 0.28, normalScale: 0.5, env: 1.2 }) : null,
    base: std(f.base, 0.5), trim: std(f.winFrame, 0.4, f.winMetal), glass: new THREE.MeshStandardMaterial({ color: "#dde8ee", roughness: 0.03, transparent: true, opacity: 0.12, depthWrite: false }),
    sill: std(era === "e68" ? "#b08458" : "#d8d2c4", 0.5), plate: std("#f2efe6", 0.4),
  }), [surf, f, era]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.cmu.size[0];
    const key = (z: number) => (z === Z1 && f.accent ? "accent" : "wall");
    b.box(key(Z1), W + 2 * WT, H, WT, [0, H / 2, Z1 + WT / 2], [0, 0, 0], t);
    b.box("wall", W + 2 * WT, H, WT, [0, H / 2, Z0 - WT / 2], [0, 0, 0], t);
    // left wall with the door opening
    const lx = X0 - WT / 2;
    b.box("wall", WT, H, DOOR.z0 - Z0, [lx, H / 2, (Z0 + DOOR.z0) / 2], [0, 0, 0], t);
    b.box("wall", WT, H, Z1 - DOOR.z1, [lx, H / 2, (DOOR.z1 + Z1) / 2], [0, 0, 0], t);
    b.box("wall", WT, H - DOOR.h, DOOR.z1 - DOOR.z0, [lx, (H + DOOR.h) / 2, (DOOR.z0 + DOOR.z1) / 2], [0, 0, 0], t);
    // right wall with the windows
    const rx = X1 + WT / 2, ws = WIN.zs.map((z) => [z - WIN.w / 2, z + WIN.w / 2]);
    let za = Z0;
    for (const [a, c] of ws) { b.box("wall", WT, H, a - za, [rx, H / 2, (za + a) / 2], [0, 0, 0], t); za = c; }
    b.box("wall", WT, H, Z1 - za, [rx, H / 2, (za + Z1) / 2], [0, 0, 0], t);
    for (const [a, c] of ws) { b.box("wall", WT, WIN.y0, c - a, [rx, WIN.y0 / 2, (a + c) / 2], [0, 0, 0], t); b.box("wall", WT, H - WIN.y1, c - a, [rx, (H + WIN.y1) / 2, (a + c) / 2], [0, 0, 0], t); }
    b.box("ceil", W + 0.4, 0.1, D + 0.4, [0, H + 0.05, 0], [0, 0, 0], f.ceiling === "tile" ? surf.ceil.size[0] : 1);
    // cove base / baseboard (skip the door)
    const bb = era === "e68" ? 0.14 : 0.1, bt = 0.012;
    b.box("base", W, bb, bt, [0, bb / 2, Z1 - bt / 2]).box("base", W, bb, bt, [0, bb / 2, Z0 + bt / 2]).box("base", bt, bb, D, [X1 - bt / 2, bb / 2, 0]);
    b.box("base", bt, bb, DOOR.z0 - Z0, [X0 + bt / 2, bb / 2, (Z0 + DOOR.z0) / 2]).box("base", bt, bb, Z1 - DOOR.z1, [X0 + bt / 2, bb / 2, (DOOR.z1 + Z1) / 2]);
    // windows (sash frames into the reveal) + deep sills
    for (const [x, y, z] of winCenters()) b.at([x, y, z], -Math.PI / 2, () => addWindow(b, { w: WIN.w, h: WIN.y1 - WIN.y0, depth: WT, casing: 0.07, stool: false, sill: false, panes: era === "e68" ? [2, 2] : [2, 1] }));
    for (const z of WIN.zs) b.box("sill", 0.24, 0.035, WIN.w + 0.12, [X1 - 0.08, WIN.y0 - 0.017, z]);
    // outlets, switch, thermostat, PA speaker box
    for (const p of [[X0 + 0.005, 0.32, 1.0], [X0 + 0.005, 0.32, 3.2], [X1 - 0.005, 0.32, 0], [-2.5, 0.32, Z1 - 0.005], [2.0, 0.32, Z1 - 0.005], [3.6, 0.32, Z0 + 0.005]] as V3[]) b.box("plate", p[0] === X0 + 0.005 || p[0] === X1 - 0.005 ? 0.01 : 0.075, 0.115, p[0] === X0 + 0.005 || p[0] === X1 - 0.005 ? 0.075 : 0.01, p);
    b.box("plate", 0.01, 0.12, 0.08, [X0 + 0.005, 1.2, DOOR.z1 + 0.25]);
    return b.done();
  }, [era, surf, f]);
  const floorMat = f.floor === "wood" ? maple : f.floor === "lvt" ? lvt : mats.vct;
  if (!floorMat || !plaster || !wains) return null;
  if (f.floor !== "vct") floorMat.envMapIntensity = 1.0;
  if (plaster.userData.lift !== 1) { plaster.emissive.set("#ece8dc"); plaster.emissiveIntensity = 0.3; plaster.userData.lift = 1; }   // fake ceiling bounce (the lamps face down)
  const ceilMat = f.ceiling === "plaster" ? plaster : mats.ceil;
  const M: Record<string, THREE.Material> = { wall: mats.wall, accent: mats.accent, ceil: ceilMat, base: f.wains && era === "e68" ? wains : mats.base, trim: mats.trim, glass: mats.glass, sill: mats.sill, plate: mats.plate };
  const spots: EnvSpot[] = [
    ...WIN.zs.map((z) => ({ c: "#f4f8ff", k: 3.2, p: [X1 + 0.05, (WIN.y0 + WIN.y1) / 2, z] as V3, s: [0.05, WIN.y1 - WIN.y0, WIN.w] as V3 })),
    ...[-2.4, 0, 2.4].map((z) => ({ c: f.lampTint, k: 3.5, p: [0, H - 0.05, z] as V3, s: [6.5, 0.04, 0.5] as V3 })),
  ];
  return (
    <group>
      <SchoolEnv id={`class|${era}`} min={[X0, 0, Z0]} max={[X1, H, Z1]} base={f.wall} floor={f.floor === "wood" ? "#b08458" : "#c8c0b0"} spots={spots} intensity={env} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} material={floorMat} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={M.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={M[k]} castShadow={k !== "plate"} receiveShadow />))}
      {era === "e68" ? <Wainscot mat={wains} /> : null}
      <ClassDoor f={f} open={doorOpen} />
      <OutsideView pos={[X1 + 3.2, 1.6, 0]} rotY={-Math.PI / 2} w={16} h={7} kind={era === "e68" || era === "e85" ? "day" : "court"} gain={1.35} />
      {WIN.zs.map((z, i) => <WindowShade key={i} z={z} kind={f.shade} color={f.shadeCol} open={f.shadeOpen - (i % 2) * 0.12} />)}
      <Fixtures kind={f.light} tint={f.lampTint} on={lamps} />
    </group>
  );
};

/** 1968: varnished wood wainscot to 1.05 m with a chair rail (front, back and left walls) */
const Wainscot: React.FC<{ mat: THREE.Material }> = ({ mat }) => {
  const g = useMemo(() => {
    const b = new Build(), h = 1.05, t = 0.018;
    b.box("w", W - 0.04, h, t, [0, h / 2, Z1 - t / 2 - 0.002]).box("w", W - 0.04, 0.85, t, [0, 0.425, Z0 + t / 2 + 0.002]);
    b.box("w", t, h, DOOR.z0 - Z0 - 0.1, [X0 + t / 2 + 0.002, h / 2, (Z0 + DOOR.z0 - 0.1) / 2]).box("w", t, h, Z1 - DOOR.z1 - 0.1, [X0 + t / 2 + 0.002, h / 2, (DOOR.z1 + 0.1 + Z1) / 2]);
    // chair rail
    b.box("w", W - 0.04, 0.05, 0.04, [0, h, Z1 - 0.022]).box("w", 0.04, 0.05, Z1 - DOOR.z1 - 0.1, [X0 + 0.022, h, (DOOR.z1 + 0.1 + Z1) / 2]).box("w", 0.04, 0.05, DOOR.z0 - Z0 - 0.1, [X0 + 0.022, h, (Z0 + DOOR.z0 - 0.1) / 2]);
    // panel stiles every 0.6 m
    for (let x = X0 + 0.3; x < X1; x += 0.6) b.box("w", 0.04, h - 0.08, 0.008, [x, h / 2, Z1 - 0.03]);
    for (let z = DOOR.z1 + 0.4; z < Z1; z += 0.6) b.box("w", 0.008, h - 0.08, 0.04, [X0 + 0.03, h / 2, z]);
    return b.done().w;
  }, []);
  return <mesh geometry={g} material={mat} castShadow receiveShadow />;
};

/** the classroom door (left wall) + the hall glimpse behind it */
const ClassDoor: React.FC<{ f: Fin; open: number }> = ({ f, open }) => {
  const m = useMemo(() => ({ wall: std(f.hall, 0.9), floor: std("#cfc6b4", 0.35), lock: std("#4a6a9a", 0.45, 0.3), glow: glow("#fff8ec", 2.0) }), [f]);
  const zc = (DOOR.z0 + DOOR.z1) / 2, hx = X0 - WT - 1.4;
  return (
    <group>
      <SchoolDoor pos={[X0, 0, zc]} rotY={Math.PI / 2} w={DOOR.z1 - DOOR.z0 - 0.06} h={DOOR.h - 0.04} open={open} leaf={f.door} frame={f.doorFrame} style={f.doorStyle} depth={WT} />
      {/* hall: a corridor running along z behind the door, lockers on its far wall, a ceiling light */}
      <mesh material={m.floor} rotation-x={-Math.PI / 2} position={[hx, 0.001, zc]}><planeGeometry args={[2.8, 8]} /></mesh>
      <mesh material={m.wall} position={[hx - 1.4, 1.4, zc]} rotation-y={Math.PI / 2}><planeGeometry args={[8, 2.8]} /></mesh>
      <mesh material={m.wall} position={[hx, 2.8, zc]} rotation-x={Math.PI / 2}><planeGeometry args={[2.8, 8]} /></mesh>
      {f.light !== "pendant" ? Array.from({ length: 10 }, (_, i) => <mesh key={i} material={m.lock} position={[hx - 1.2, 0.95, zc - 1.6 + i * 0.32]} rotation-y={Math.PI / 2}><planeGeometry args={[0.3, 1.8]} /></mesh>) : null}
      <NoInk><mesh material={m.glow} position={[hx, 2.78, zc]} rotation-x={Math.PI / 2}><planeGeometry args={[0.5, 1.2]} /></mesh></NoInk>
      <pointLight position={[hx, 2.4, zc]} color="#fff4e0" intensity={2.2} distance={5} decay={2} />
    </group>
  );
};

/** window treatment inside one window opening (right wall): roller shade or horizontal blinds, `open` = share of the
 *  glass left clear at the bottom */
const WindowShade: React.FC<{ z: number; kind: Fin["shade"]; color: string; open: number }> = ({ z, kind, color, open }) => {
  const hh = WIN.y1 - WIN.y0, yb = WIN.y0 + hh * open, x = X1 - 0.06;
  const obj = useMemo(() => {
    if (kind === "roller") return null;
    const n = Math.max(2, Math.round((WIN.y1 - yb) / 0.025)), mats: THREE.Matrix4[] = [];
    for (let i = 0; i < n; i++) mats.push(mtx([x, WIN.y1 - 0.02 - i * ((WIN.y1 - 0.02 - yb) / n), z], [0, 0, 0.6], [0.025, 0.002, WIN.w - 0.04]));
    for (let k = 0; k < 4; k++) mats.push(mtx([x, yb - 0.005 - k * 0.004, z], 0, [0.025, 0.004, WIN.w - 0.04]));
    return instanced(new THREE.BoxGeometry(1, 1, 1), std(color, 0.45, 0.2), mats, undefined, { cast: true });
  }, [kind, color, yb, x, z]);
  const m = useMemo(() => ({ cloth: new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.94 }), bar: std("#c8c4b8", 0.4, 0.5), pull: std("#e8e2d0", 0.6) }), [color]);
  if (kind === "roller") return (
    <group>
      <mesh material={m.bar} position={[x, WIN.y1 + 0.02, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.025, 0.025, WIN.w + 0.02, 12]} /></mesh>
      <mesh material={m.cloth} position={[x, (WIN.y1 + yb) / 2, z]} rotation-y={-Math.PI / 2} castShadow><planeGeometry args={[WIN.w - 0.02, WIN.y1 - yb]} /></mesh>
      <mesh material={m.bar} position={[x, yb, z]}><boxGeometry args={[0.02, 0.02, WIN.w - 0.02]} /></mesh>
      <mesh material={m.pull} position={[x - 0.01, yb - 0.05, z]} rotation-x={Math.PI / 2}><torusGeometry args={[0.018, 0.004, 6, 12]} /></mesh>
    </group>
  );
  return <primitive object={obj!} dispose={null} />;
};

/** ceiling fixtures (3 x 3), long axis along z; area lights on all, fixtures over the desks */
const FIX_X = [-2.75, -0.3, 2.15], FIX_Z = [-2.45, 0.0, 2.45];
const Fixtures: React.FC<{ kind: Fin["light"]; tint: string; on: number }> = ({ kind, tint, on }) => (
  <group>
    {FIX_X.flatMap((x) => FIX_Z.map((z) => {
      const p: V3 = [x, H, z];
      return kind === "pendant" ? <PendantFluoro key={`${x}${z}`} pos={p} rotY={Math.PI / 2} color={tint} on={on} />
        : kind === "led" ? <LedPanel key={`${x}${z}`} pos={p} rotY={Math.PI / 2} color={tint} on={on} />
        : <Troffer key={`${x}${z}`} pos={p} rotY={Math.PI / 2} color={tint} on={on} />;
    }))}
  </group>
);

// ---------------------------------------------------------------- the board wall
const boardTex = (era: ClassEra) => (era === "e68" ? board68() : era === "e85" ? board85() : era === "e99" ? board99() : era === "e07" ? board07() : null);
const BoardWall: React.FC<{ era: ClassEra }> = ({ era }) => {
  const z = Z0 + 0.002;
  const m = useMemo(() => {
    const t = boardTex(era);
    return {
      surf: t ? new THREE.MeshStandardMaterial({ map: t, roughness: era === "e99" || era === "e07" ? 0.12 : 0.92, envMapIntensity: 0.6 }) : null,
      frame: era === "e68" ? std("#8a5a34", 0.5) : std("#b8bcc0", 0.3, 0.8), tray: std(era === "e68" ? "#8a5a34" : "#a8acb0", 0.4, era === "e68" ? 0 : 0.7),
      chalk: std("#f4f2ea", 0.9), eraser: std("#3a3430", 0.9), felt: std("#8a8070", 1),
      iwb: new THREE.MeshStandardMaterial({ map: iwb17(), color: "#000", emissive: "#ffffff", emissiveMap: iwb17(), emissiveIntensity: 0.95, roughness: 0.5 }),
      smart: new THREE.MeshStandardMaterial({ map: smart26(), color: "#000", emissive: "#ffffff", emissiveMap: smart26(), emissiveIntensity: 1.0, roughness: 0.2 }),
      bezel: std("#18191b", 0.3, 0.3), proj: std("#e8e8e4", 0.4, 0.2), alpha: era === "e68" || era === "e85" ? new THREE.MeshStandardMaterial({ map: alphaStrip(era), transparent: true, alphaTest: 0.4, roughness: 0.8 }) : null,
      map: new THREE.MeshStandardMaterial({ map: worldMap(), roughness: 0.7, side: THREE.DoubleSide }), roll: std("#2a3a5a", 0.5),
      screen: new THREE.MeshStandardMaterial({ map: projected99(), color: "#ffffff", emissive: "#ffffff", emissiveMap: projected99(), emissiveIntensity: 0.35, roughness: 0.9 }), white: std("#f4f4f0", 0.9),
      markers: [std("#1f4fb0", 0.4), std("#c8302a", 0.4), std("#1d7a3e", 0.4), std("#1d1d22", 0.4)],
    };
  }, [era]);
  const bw = BRD.w, bh = BRD.h, bx = BRD.x, by = BRD.y;
  const chalkboard = era === "e68" || era === "e85" || era === "e99" || era === "e07";
  return (
    <group>
      {chalkboard && m.surf ? (
        <group>
          <mesh material={m.frame} position={[bx, by, z + 0.01]} castShadow receiveShadow><boxGeometry args={[bw + 0.1, bh + 0.1, 0.02]} /></mesh>
          <mesh material={m.surf} position={[bx, by, z + 0.021]} receiveShadow><planeGeometry args={[bw, bh]} /></mesh>
          <mesh material={m.tray} position={[bx, by - bh / 2 - 0.05, z + 0.06]} castShadow receiveShadow><boxGeometry args={[bw, 0.025, 0.09]} /></mesh>
          <mesh material={m.tray} position={[bx, by - bh / 2 - 0.035, z + 0.1]}><boxGeometry args={[bw, 0.03, 0.01]} /></mesh>
          {era === "e68" || era === "e85"
            ? <>{[[-1.4, 0.3], [-1.32, -0.2], [0.4, 0.1], [1.2, 0.5]].map(([x, r], i) => <mesh key={i} material={m.chalk} position={[bx + x, by - bh / 2 - 0.03, z + 0.07]} rotation={[0, r, Math.PI / 2]}><cylinderGeometry args={[0.005, 0.005, 0.07, 6]} /></mesh>)}
              {[-0.9, 1.5].map((x, i) => <group key={i} position={[bx + x, by - bh / 2 - 0.02, z + 0.06]} rotation-y={i * 0.2}><mesh material={m.eraser}><boxGeometry args={[0.13, 0.025, 0.05]} /></mesh><mesh material={m.felt} position-y={-0.015}><boxGeometry args={[0.13, 0.008, 0.05]} /></mesh></group>)}</>
            : <>{m.markers.map((mk, i) => <mesh key={i} material={mk} position={[bx - 1.4 + i * 0.09, by - bh / 2 - 0.028, z + 0.07]} rotation={[0, 0.1 * i, Math.PI / 2]}><cylinderGeometry args={[0.009, 0.009, 0.12, 8]} /></mesh>)}
              <group position={[bx + 1.1, by - bh / 2 - 0.02, z + 0.06]}><mesh material={m.eraser}><boxGeometry args={[0.14, 0.03, 0.055]} /></mesh></group></>}
        </group>
      ) : null}
      {era === "e17" ? (
        <group>
          <mesh material={m.bezel} position={[bx, by + 0.05, z + 0.015]} castShadow><boxGeometry args={[2.1, 1.38, 0.03]} /></mesh>
          <NoInk><mesh material={m.iwb} position={[bx, by + 0.05, z + 0.031]}><planeGeometry args={[2.0, 1.25]} /></mesh></NoInk>
          <mesh material={m.tray} position={[bx, by - 0.66, z + 0.05]}><boxGeometry args={[1.4, 0.03, 0.08]} /></mesh>
          {/* short-throw projector on its wall arm */}
          <mesh material={m.proj} position={[bx, 2.62, z + 0.35]} castShadow><boxGeometry args={[0.06, 0.05, 0.7]} /></mesh>
          <mesh material={m.proj} position={[bx, 2.58, z + 0.72]} castShadow><boxGeometry args={[0.36, 0.12, 0.3]} /></mesh>
          {/* the old whiteboard pieces left at both sides */}
          {[-1, 1].map((s) => <mesh key={s} material={m.white} position={[bx + s * 1.65, by, z + 0.01]}><boxGeometry args={[1.0, 1.1, 0.02]} /></mesh>)}
        </group>
      ) : null}
      {era === "e26" ? (
        <group>
          <mesh material={m.bezel} position={[bx, by + 0.05, z + 0.03]} castShadow><boxGeometry args={[1.98, 1.16, 0.06]} /></mesh>
          <NoInk><mesh material={m.smart} position={[bx, by + 0.05, z + 0.061]}><planeGeometry args={[1.9, 1.07]} /></mesh></NoInk>
          {[-1, 1].map((s) => <mesh key={s} material={m.white} position={[bx + s * 1.55, by, z + 0.01]}><boxGeometry args={[1.0, 1.1, 0.02]} /></mesh>)}
          <mesh material={m.tray} position={[bx + 1.55, by - 0.58, z + 0.05]}><boxGeometry args={[0.9, 0.025, 0.08]} /></mesh>
        </group>
      ) : null}
      {m.alpha ? <mesh material={m.alpha} position={[bx, 2.33, z + 0.005]}><planeGeometry args={[bw + 0.1, (bw + 0.1) / 26]} /></mesh> : null}
      {era === "e68" ? (
        <group>
          {/* pull-down map case above the board, the map pulled half down on the left */}
          <mesh material={m.roll} position={[bx - 0.6, 2.52, z + 0.06]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.04, 0.04, 2.0, 12]} /></mesh>
          <mesh material={m.map} position={[bx - 0.6, 2.52 - 0.48, z + 0.1]} castShadow><planeGeometry args={[1.9, 0.92]} /></mesh>
          <mesh material={m.roll} position={[bx - 0.6, 2.52 - 0.94, z + 0.1]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 1.94, 8]} /></mesh>
        </group>
      ) : null}
      {era === "e99" ? (
        <group>
          {/* pull-down projection screen over the board's left part */}
          <mesh material={m.roll} position={[bx - 1.0, 2.55, z + 0.08]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.045, 0.045, 1.6, 12]} /></mesh>
          <mesh material={m.screen} position={[bx - 1.0, 2.55 - 0.66, z + 0.12]} castShadow><planeGeometry args={[1.5, 1.28]} /></mesh>
          <mesh material={m.roll} position={[bx - 1.0, 2.55 - 1.3, z + 0.12]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 1.52, 8]} /></mesh>
        </group>
      ) : null}
      {era === "e07" ? (
        <group>
          <mesh material={m.proj} position={[-0.4, 2.85, -1.6]} castShadow><boxGeometry args={[0.06, 0.2, 0.06]} /></mesh>
          <mesh material={m.proj} position={[-0.4, 2.7, -1.6]} castShadow><boxGeometry args={[0.34, 0.11, 0.28]} /></mesh>
        </group>
      ) : null}
      {/* clock + PA speaker on the front wall */}
      <SchoolClock pos={[-3.25, 2.36, Z0]} />
      <PASpeaker pos={[3.2, 2.5, Z0]} />
      {/* flag: on its floor pole in the front-left corner (old eras) or a small wall bracket */}
      {era === "e68" || era === "e85" || era === "e99" ? <FlagPole pos={[-4.15, 0, -3.8]} rotY={0.5} /> : <group position={[3.95, 1.85, Z0 + 0.03]} rotation-x={0.75}><FlagPole pos={[0, 0, 0]} len={0.95} base={false} /></group>}
    </group>
  );
};
const PASpeaker: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ box: std("#d8d0bc", 0.5), grille: std("#6a6458", 0.7, 0.3) }), []);
  return (
    <group position={pos}>
      <mesh material={m.box} position-z={0.04} castShadow><boxGeometry args={[0.34, 0.34, 0.08]} /></mesh>
      <mesh material={m.grille} position-z={0.081}><circleGeometry args={[0.12, 24]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- side + back walls
const POSTERS: Record<ClassEra, { front: PosterId[]; side: PosterId[]; back: PosterId[] }> = {
  e68: { front: ["calendar68"], side: ["manners68", "safety68"], back: ["calendar68"] },
  e85: { front: ["read85"], side: ["food85", "computer85"], back: ["stars85"] },
  e99: { front: ["times99"], side: ["solar99", "sport99"], back: ["read85"] },
  e07: { front: ["times99"], side: ["solar99", "talent07"], back: ["sport99"] },
  e17: { front: ["kind17"], side: ["mindset17", "solar99"], back: ["kind17"] },
  e26: { front: ["phonefree26"], side: ["think26", "ai26"], back: ["mindset17"] },
};
const Walls: React.FC<{ era: ClassEra; lf: number }> = ({ era, lf }) => {
  const P = POSTERS[era], xL = X0 + 0.006;
  const cork = era === "e26" ? { z: 0.45, w: 2.4 } : { z: 0.25, w: 2.8 };
  return (
    <group>
      {/* front wall right of the board */}
      <Poster id={P.front[0]} pos={[2.75, 1.5, Z0 + 0.004]} w={0.55} tilt={0.01} />
      {/* left wall: cork board + posters + sharpener */}
      <CorkBoard era={era} pos={[xL, 1.5, cork.z]} rotY={Math.PI / 2} w={cork.w} h={1.15} frame={era === "e68" ? "#8a5a34" : era === "e26" ? "#d8d4cc" : "#b08458"} />
      <Poster id={P.side[0]} pos={[xL, 1.55, 2.55]} rotY={Math.PI / 2} w={0.5} tilt={-0.02} />
      <Poster id={P.side[1]} pos={[xL, 1.55, 3.45]} rotY={Math.PI / 2} w={0.5} tilt={0.015} />
      {era !== "e17" && era !== "e26" ? <Sharpener pos={[X0, 1.05, DOOR.z1 + 0.55]} /> : null}
      {era === "e26" ? <PouchCaddy /> : null}
      {/* back wall */}
      <BackWall era={era} lf={lf} />
      {/* windows wall: unit ventilator with plants + books along its top */}
      <UnitVent pos={[X1 - 0.19, 0, 0]} rotY={-Math.PI / 2} len={D - 0.6} color={era === "e68" ? "#b8b0a0" : era === "e26" ? "#e8e8e6" : "#d8cfba"} h={WIN.y0 - 0.06} />
      {[-3.4, -1.85, 0.05, 1.9, 3.55].map((z, i) => <Model key={i} path="models/potted_plant_04/potted_plant_04.glb" pos={[X1 - 0.16, WIN.y0 - 0.06, z]} scale={1.2 + (i % 2) * 0.5} rotY={i} />)}
      <BookRow pos={[X1 - 0.12, WIN.y0 - 0.06, -0.3]} len={0.9} rotY={Math.PI / 2} seed={3} />
      <BookRow pos={[X1 - 0.12, WIN.y0 - 0.06, 2.3]} len={0.5} rotY={Math.PI / 2} seed={7} />
      {era === "e68" ? <Globe pos={[X1 - 0.2, WIN.y0 - 0.06, 1.0]} /> : null}
      {era === "e85" ? <ComputerCart85 pos={[3.75, 0, -3.55]} rotY={-0.4} /> : null}
      {era === "e17" ? <LaptopCart pos={[3.75, 0, -3.6]} rotY={-0.3} /> : null}
      {era === "e17" ? <Beanbag pos={[3.6, 0, 3.35]} rotY={Math.PI + 0.6} color="#2fb5a5" seed={4} /> : null}
      {era === "e99" ? <OverheadProjector pos={[-0.95, 0, -2.25]} /> : null}
      {era === "e99" ? <group position={[-4.15, 2.32, -3.75]} rotation-y={0.75}><TVBracket /><CRT pos={[0, -0.3, 0]} rotY={Math.PI} lf={lf} on={0} /></group> : null}
      <TrashCan pos={[X0 + 0.35, 0, DOOR.z0 - 0.4]} color={era === "e68" ? "#5a6a5a" : era === "e26" ? "#3a6a8a" : "#4a5a6a"} />
    </group>
  );
};

const Sharpener: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ body: std("#9aa0a6", 0.3, 0.85), crank: std("#c8c8c4", 0.3, 0.9) }), []);
  return (
    <group position={pos} rotation-y={Math.PI / 2}>
      <mesh material={m.body} position-z={0.05}><boxGeometry args={[0.08, 0.1, 0.1]} /></mesh>
      <mesh material={m.body} position={[0, 0, 0.1]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 0.1, 16]} /></mesh>
      <mesh material={m.crank} position={[0.06, 0, 0.1]} rotation-z={0.4}><boxGeometry args={[0.012, 0.1, 0.012]} /></mesh>
    </group>
  );
};

/** 2026: hanging clear-pocket phone caddy beside the door, a few phones already in their pockets */
const PouchCaddy: React.FC = () => {
  const [x, y, z] = [X0 + 0.01, 1.3, -1.85];
  const m = useMemo(() => ({ panel: new THREE.MeshStandardMaterial({ map: caddyTex(), roughness: 0.6 }), hook: std("#2a2a2c", 0.4, 0.7), phone: std("#1c1d20", 0.3, 0.3), phoneB: std("#d8d8dc", 0.35, 0.4), glass: new THREE.MeshStandardMaterial({ color: "#e8f0f4", roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }) }), []);
  const w = 0.5, h = 0.64;
  const filled = [0, 1, 3, 4, 6, 7, 8, 11, 12, 15];
  return (
    <group position={[x, y, z]} rotation-y={Math.PI / 2}>
      <mesh material={m.hook} position={[0, h / 2 + 0.05, 0.02]}><boxGeometry args={[0.46, 0.02, 0.04]} /></mesh>
      <mesh material={m.panel} position-z={0.012} castShadow receiveShadow><planeGeometry args={[w, h]} /></mesh>
      {filled.map((k) => { const r = Math.floor(k / 5), c = k % 5; return <mesh key={k} material={k % 3 ? m.phone : m.phoneB} position={[-w / 2 + 0.014 * 5 / 5 + (14 + c * 96 + 43) / 500 * w - 0.014, h / 2 - (84 + r * 92 + 30) / 640 * h, 0.022]} rotation-z={(k % 2 - 0.5) * 0.08}><boxGeometry args={[0.035, 0.07, 0.008]} /></mesh>; })}
      <NoInk><mesh material={m.glass} position-z={0.03}><planeGeometry args={[w - 0.02, h - 0.1]} /></mesh></NoInk>
    </group>
  );
};

const BackWall: React.FC<{ era: ClassEra; lf: number }> = ({ era, lf }) => {
  const zB = Z1 - 0.006;
  const coats = era === "e68" || era === "e85";
  return (
    <group>
      {coats ? <CoatHooks era={era} /> : <Cubbies era={era} />}
      {era === "e68" ? <Bookcase pos={[2.0, 0, Z1 - 0.2]} /> : null}
      {era === "e85" ? <Bookcase pos={[2.0, 0, Z1 - 0.2]} /> : null}
      {era === "e99" || era === "e07" ? <ComputerCorner era={era} lf={lf} /> : null}
      {era === "e17" || era === "e26" ? <Bookcase pos={[2.0, 0, Z1 - 0.2]} low /> : null}
      <Poster id={POSTERS[era].back[0]} pos={[3.55, 1.7, zB]} rotY={Math.PI} w={0.5} tilt={0.02} />
      <SchoolClock pos={[0.45, 2.4, Z1]} rotY={Math.PI} scale={0.9} />
    </group>
  );
};

/** coat hooks rail on the back wall with a row of jackets + a hat shelf with lunch pails (1968 / 1985) */
const CoatHooks: React.FC<{ era: ClassEra }> = ({ era }) => {
  const wood = useCloth("dark_wood", "#b07c4c", 3, 0.3);
  const m = useMemo(() => ({ hook: std("#3a3a38", 0.4, 0.8), pail: std(era === "e68" ? "#c8402a" : "#3a6ab8", 0.35, 0.6), pail2: std("#d8b040", 0.35, 0.6) }), [era]);
  const cols = era === "e68" ? ["#5a3a2a", "#2a3a5a", "#7a2a2a", "#4a5a3a", "#8a6a4a", "#3a3a3a", "#6a4a6a"] : ["#d0453b", "#2f6fb8", "#e8b83a", "#3a8a5a", "#7a3fb8", "#e0705a", "#4a4a56"];
  if (!wood) return null;
  const xs = Array.from({ length: 11 }, (_, i) => -4.1 + i * 0.42);
  return (
    <group>
      <mesh material={wood} position={[-2.0, 1.5, Z1 - 0.012]} castShadow receiveShadow><boxGeometry args={[4.6, 0.1, 0.022]} /></mesh>
      <mesh material={wood} position={[-2.0, 1.78, Z1 - 0.15]} castShadow receiveShadow><boxGeometry args={[4.6, 0.025, 0.28]} /></mesh>
      {xs.map((x, i) => <group key={i}>
        <mesh material={m.hook} position={[x, 1.5, Z1 - 0.06]} rotation-x={0.6}><cylinderGeometry args={[0.006, 0.006, 0.1, 6]} /></mesh>
        {i % 4 !== 3 ? <HungCoat pos={[x, 1.52, Z1 - 0.1]} color={cols[i % cols.length]} rotY={Math.PI + (hash(i, 3) - 0.5) * 0.4} len={0.5 + hash(i, 4) * 0.2} seed={i} /> : null}
      </group>)}
      {[-3.7, -2.9, -1.6, -0.5].map((x, i) => <group key={i} position={[x, 1.79, Z1 - 0.16]} rotation-y={i * 0.3}>
        <mesh material={i % 2 ? m.pail : m.pail2} position-y={0.08} castShadow><boxGeometry args={[0.2, 0.15, 0.1]} /></mesh>
        <mesh material={m.hook} position-y={0.17}><torusGeometry args={[0.04, 0.005, 6, 12, Math.PI]} /></mesh>
      </group>)}
    </group>
  );
};

/** cubbies on the back wall (left half): a wooden grid, colour bins / backpacks inside, name strips */
const Cubbies: React.FC<{ era: ClassEra }> = ({ era }) => {
  const wood = useCloth("dark_wood", era === "e26" ? "#e2c9a0" : "#d4a56a", 1, 1);
  const data = useMemo(() => {
    const cols = 10, rows = 3, cw = 0.4, ch = 0.36, x0 = -4.4, y0 = 0.12, d = 0.38;
    const mats: THREE.Matrix4[] = [];
    for (let r = 0; r <= rows; r++) mats.push(mtx([x0 + (cols * cw) / 2, y0 + r * ch, Z1 - d / 2], 0, [cols * cw + 0.02, 0.02, d]));
    for (let c = 0; c <= cols; c++) mats.push(mtx([x0 + c * cw, y0 + (rows * ch) / 2, Z1 - d / 2], 0, [0.02, rows * ch, d]));
    const bins: THREE.Matrix4[] = [], binCols: THREE.Color[] = [];
    const pal = era === "e99" ? ["#2f6fb8", "#d0453b", "#e8b83a", "#3a8a5a"] : era === "e07" ? ["#7a2a34", "#2f4a7a", "#e8b83a"] : ["#2fb5a5", "#f08a3a", "#9ad04a", "#f2c04a", "#7a9aff"];
    const packs: { p: V3; c: string; r: number }[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = r * cols + c, x = x0 + c * cw + cw / 2, y = y0 + r * ch;
      if (r === 0 || hash(k, 5) < 0.3) { bins.push(mtx([x, y + 0.12, Z1 - d / 2 + 0.02], 0, [cw - 0.06, 0.22, d - 0.06])); binCols.push(new THREE.Color(pal[k % pal.length])); }
      else if (hash(k, 6) < 0.75) packs.push({ p: [x, y + 0.012, Z1 - d / 2 - 0.02], c: ["#3a5a9a", "#c84a3a", "#2a2a30", "#e8a83a", "#6a3a8a", "#2a8a7a", "#e86a9a"][k % 7], r: (hash(k, 7) - 0.5) * 0.4 });
    }
    return { grid: mats, bins: instanced(new THREE.BoxGeometry(1, 1, 1), std("#ffffff", 0.5), bins, binCols), packs };
  }, [era]);
  const grid = useMemo(() => (wood ? instanced(new THREE.BoxGeometry(1, 1, 1), wood, data.grid) : null), [wood, data]);
  if (!grid) return null;
  return (
    <group>
      <primitive object={grid} dispose={null} />
      <primitive object={data.bins} dispose={null} />
      {data.packs.map((p, i) => <Backpack key={i} pos={p.p} rot={[0, Math.PI + p.r, 0]} color={p.c} scale={0.72} seed={i} />)}
    </group>
  );
};

/** a wooden bookcase against the back wall (books on 3 shelves) */
const Bookcase: React.FC<{ pos: V3; low?: boolean }> = ({ pos, low = false }) => {
  const wood = useCloth("dark_wood", "#b8864e", 1, 1);
  if (!wood) return null;
  const w = 1.5, h = low ? 0.95 : 1.5, d = 0.32, ys = low ? [0.06, 0.48] : [0.06, 0.5, 0.95];
  return (
    <group position={pos} rotation-y={Math.PI}>
      {[-1, 1].map((s) => <mesh key={s} material={wood} position={[s * (w / 2 - 0.01), h / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.02, h, d]} /></mesh>)}
      <mesh material={wood} position={[0, h, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.025, d]} /></mesh>
      <mesh material={wood} position={[0, h / 2, -d / 2 + 0.005]} receiveShadow><boxGeometry args={[w, h, 0.01]} /></mesh>
      {ys.map((y, i) => <group key={i}><mesh material={wood} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[w - 0.02, 0.02, d]} /></mesh><BookRow pos={[-w / 2 + 0.03, y + 0.01, 0.01]} len={w - 0.2 - i * 0.2} seed={i * 5 + 2} h={0.26} /></group>)}
      {low ? <Model path="models/potted_plant_04/potted_plant_04.glb" pos={[0.45, h + 0.012, 0]} scale={1.6} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- era equipment
/** 1985: a beige classroom computer (no brand) with a separate monitor showing green text, a keyboard, on a cart */
const ComputerCart85: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ beige: std("#d8ccb0", 0.5), dark: std("#3a3630", 0.6), cart: std("#5a5e66", 0.4, 0.6), scr: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: screen85(), emissiveIntensity: 1.1, roughness: 0.2 }), key: std("#c8bca0", 0.6), disk: std("#2a2a2e", 0.5) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      {[0.05, 0.7].map((y) => <mesh key={y} material={m.cart} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[0.7, 0.025, 0.5]} /></mesh>)}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <mesh key={i} material={m.cart} position={[x * 0.33, 0.37, z * 0.23]}><boxGeometry args={[0.025, 0.7, 0.025]} /></mesh>)}
      <mesh material={m.beige} position={[0, 0.78, -0.02]} castShadow><boxGeometry args={[0.44, 0.13, 0.4]} /></mesh>
      {[-0.08, 0.1].map((x) => <mesh key={x} material={m.disk} position={[x, 0.78, 0.181]}><boxGeometry args={[0.14, 0.012, 0.004]} /></mesh>)}
      <mesh material={m.beige} position={[0, 1.02, -0.04]} castShadow><boxGeometry args={[0.36, 0.32, 0.34]} /></mesh>
      <NoInk><mesh material={m.scr} position={[0, 1.03, 0.131]}><planeGeometry args={[0.27, 0.2]} /></mesh></NoInk>
      <mesh material={m.key} position={[0, 0.725, 0.17]} rotation-x={0.08} castShadow><boxGeometry args={[0.42, 0.03, 0.16]} /></mesh>
      <pointLight position={[0, 1.03, 0.3]} color="#7aff8a" intensity={0.25} distance={1.2} decay={2} />
    </group>
  );
};
/** 2017 laptop charging cart: grey steel cabinet on casters, doors open a crack, laptops stacked in slots */
const LaptopCart: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ body: std("#7a8088", 0.4, 0.6), door: std("#8a9098", 0.35, 0.6), lap: std("#3a3c42", 0.4, 0.4), wheel: std("#1a1a1a", 0.6), led: glow("#5aff7a", 3) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.body} position-y={0.55} castShadow receiveShadow><boxGeometry args={[0.9, 0.9, 0.6]} /></mesh>
      <mesh material={m.body} position-y={1.01} castShadow><boxGeometry args={[0.94, 0.03, 0.64]} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} material={m.lap} position={[-0.38 + i * 0.069, 0.6, 0.31]}><boxGeometry args={[0.02, 0.32, 0.02]} /></mesh>)}
      <mesh material={m.door} position={[0.22, 0.55, 0.32]} rotation-y={-0.5}><boxGeometry args={[0.44, 0.85, 0.015]} /></mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <mesh key={i} material={m.wheel} position={[x * 0.38, 0.05, z * 0.24]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.05, 0.05, 0.03, 12]} /></mesh>)}
      <NoInk><mesh material={m.led} position={[-0.36, 0.95, 0.302]}><circleGeometry args={[0.008, 8]} /></mesh></NoInk>
      {[0, 1, 2].map((k) => <mesh key={k} material={m.lap} position={[0.1 - k * 0.02, 1.04 + k * 0.022, 0.02 * k]} rotation-y={k * 0.1}><boxGeometry args={[0.32, 0.02, 0.22]} /></mesh>)}
    </group>
  );
};
/** 1999 overhead projector on a rolling cart, its beam lands on the pull-down screen */
const OverheadProjector: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ cart: std("#3a3e46", 0.45, 0.5), body: std("#c8c8c0", 0.4, 0.2), glass: glow("#fffbe8", 1.6), arm: std("#2a2a2e", 0.4, 0.6), head: std("#2a2a2e", 0.4, 0.4) }), []);
  return (
    <group position={pos} rotation-y={0.05}>
      {[0.12, 0.72].map((y) => <mesh key={y} material={m.cart} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[0.6, 0.03, 0.45]} /></mesh>)}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <mesh key={i} material={m.cart} position={[x * 0.28, 0.42, z * 0.2]}><boxGeometry args={[0.025, 0.66, 0.025]} /></mesh>)}
      <mesh material={m.body} position={[0, 0.82, 0]} castShadow><boxGeometry args={[0.4, 0.17, 0.4]} /></mesh>
      <NoInk><mesh material={m.glass} position={[0, 0.906, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.3, 0.3]} /></mesh></NoInk>
      <mesh material={m.arm} position={[0, 1.08, -0.18]}><boxGeometry args={[0.04, 0.4, 0.03]} /></mesh>
      <mesh material={m.head} position={[0, 1.28, -0.12]} rotation-x={0.6} castShadow><boxGeometry args={[0.12, 0.08, 0.14]} /></mesh>
      <LightShaft corners={[[-0.05, 1.27, -0.16], [0.05, 1.27, -0.16], [0.05, 1.31, -0.18], [-0.05, 1.31, -0.18]]} dir={[-0.04, 0.32, -1]} len={1.9} color="#fff8e0" strength={0.12} />
      <pointLight position={[0, 1.0, 0.0]} color="#fff6e0" intensity={0.5} distance={1.5} decay={2} />
    </group>
  );
};
const TVBracket: React.FC = () => {
  const m = useMemo(() => std("#2a2a2e", 0.5, 0.6), []);
  return (
    <group>
      <mesh material={m} position={[0, 0.25, 0.25]}><boxGeometry args={[0.06, 0.5, 0.06]} /></mesh>
      <mesh material={m} position={[0, -0.02, 0]}><boxGeometry args={[0.55, 0.03, 0.55]} /></mesh>
    </group>
  );
};
/** 1999 / 2007 computer corner on the back wall right half: a long table with 3 computers + chairs */
const ComputerCorner: React.FC<{ era: "e99" | "e07"; lf: number }> = ({ era, lf }) => {
  const wood = useCloth("dark_wood", "#d8bf94", 2, 0.5);
  const m = useMemo(() => ({
    leg: std("#8a8e96", 0.4, 0.6), beige: std(era === "e99" ? "#ddd6c4" : "#2a2c30", 0.45, era === "e99" ? 0 : 0.3), key: std(era === "e99" ? "#d8d2c0" : "#2a2a2e", 0.6), chair: std(era === "e99" ? "#2f5aa8" : "#7a2a34", 0.45),
    scr: [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: era === "e99" ? screen99(i) : screen07(), emissiveIntensity: 1.0, roughness: 0.15 })),
  }), [era]);
  if (!wood) return null;
  const z = Z1 - 0.38, xs = [1.2, 2.3, 3.4];
  return (
    <group>
      <mesh material={wood} position={[2.35, 0.72, z]} castShadow receiveShadow><boxGeometry args={[3.6, 0.035, 0.7]} /></mesh>
      {[0.6, 4.1].map((x) => <mesh key={x} material={m.leg} position={[x, 0.36, z]}><boxGeometry args={[0.04, 0.72, 0.6]} /></mesh>)}
      {xs.map((x, i) => (
        <group key={i} position={[x, 0.737, z]} rotation-y={Math.PI + (i - 1) * 0.06}>
          {era === "e99" ? <>
            <mesh material={m.beige} position={[0, 0.06, 0.05]} castShadow><boxGeometry args={[0.42, 0.12, 0.38]} /></mesh>
            <mesh material={m.beige} position={[0, 0.3, 0.02]} castShadow><boxGeometry args={[0.4, 0.35, 0.36]} /></mesh>
            <mesh material={m.beige} position={[0, 0.3, 0.26]} castShadow><boxGeometry args={[0.24, 0.24, 0.2]} /></mesh>
            <NoInk><mesh material={m.scr[i]} position={[0, 0.31, -0.161]} rotation-y={Math.PI}><planeGeometry args={[0.31, 0.24]} /></mesh></NoInk>
          </> : <>
            <mesh material={m.beige} position={[0, 0.02, 0.1]} castShadow><boxGeometry args={[0.2, 0.02, 0.15]} /></mesh>
            <mesh material={m.beige} position={[0, 0.14, 0.12]}><boxGeometry args={[0.04, 0.22, 0.03]} /></mesh>
            <mesh material={m.beige} position={[0, 0.3, 0.08]} castShadow><boxGeometry args={[0.44, 0.3, 0.04]} /></mesh>
            <NoInk><mesh material={m.scr[i]} position={[0, 0.3, 0.059]} rotation-y={Math.PI}><planeGeometry args={[0.4, 0.26]} /></mesh></NoInk>
          </>}
          <mesh material={m.key} position={[0, 0.012, -0.2]} castShadow><boxGeometry args={[0.42, 0.024, 0.14]} /></mesh>
          <mesh material={m.key} position={[0.28, 0.01, -0.2]}><boxGeometry args={[0.06, 0.02, 0.1]} /></mesh>
        </group>
      ))}
      {xs.map((x, i) => <group key={i} position={[x + (i - 1) * 0.05, 0, z - 0.75]} rotation-y={(i - 1) * 0.3}>
        <mesh material={m.chair} position-y={0.4} castShadow><boxGeometry args={[0.38, 0.03, 0.36]} /></mesh>
        <mesh material={m.chair} position={[0, 0.66, 0.18]} rotation-x={-0.1} castShadow><boxGeometry args={[0.36, 0.26, 0.02]} /></mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => <mesh key={k} material={m.leg} position={[a * 0.16, 0.2, b * 0.15]}><cylinderGeometry args={[0.01, 0.01, 0.4, 6]} /></mesh>)}
      </group>)}
      {era === "e99" ? <pointLight position={[2.3, 1.1, z - 0.5]} color="#9fd0e8" intensity={0.4} distance={2.5} decay={2} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- desk clutter
/** papers, books, pencils on desk tops (era), laptops (2026), backpacks hung on chair backs / at the feet */
export const DeskClutter: React.FC<{ era: ClassEra; seats: Seat[]; skip?: number[]; laptops?: boolean }> = ({ era, seats, skip = [], laptops = era === "e26" }) => {
  const S = seats.filter((s) => !skip.includes(s.i));
  const papers = useMemo(() => {
    const out: THREE.InstancedMesh[] = [];
    for (let v = 0; v < 2; v++) {
      const ms = S.filter((s) => (s.i + v) % 2 === 0 && !(laptops && s.i % 3 !== 0)).map((s) => mtx([s.top[0] + (hash(s.i, 1) - 0.5) * 0.18, s.top[1] + 0.002 + v * 0.0005, s.top[2] + (hash(s.i, 2) - 0.5) * 0.1], [-Math.PI / 2, 0, s.rotY + (hash(s.i, 3) - 0.5) * 0.5], [0.215, 0.28, 1]));
      out.push(instanced(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: worksheet(v, era), roughness: 0.85 }), ms, undefined, { cast: false }));
    }
    return out;
  }, [era, S.map((s) => s.i).join(","), laptops]); // eslint-disable-line react-hooks/exhaustive-deps
  const lapM = useMemo(() => ({ base: std("#c8ccd2", 0.35, 0.6), lid: std("#b8bcc4", 0.35, 0.6), key: std("#2a2c30", 0.6), scr: [0, 1, 2, 3].map((i) => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: laptop26(i), emissiveIntensity: 0.9, roughness: 0.2 })), bottle: std("#5ab0e8", 0.25, 0.2, { transparent: true, opacity: 0.85 }), cap: std("#2a2a2e", 0.5) }), []);
  const bags = ["#3a5a9a", "#c84a3a", "#2a2a30", "#e8a83a", "#6a3a8a", "#2a8a7a", "#e86a9a", "#4a6a3a"];
  return (
    <group>
      {papers.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {S.filter((s) => hash(s.i, 4) < 0.45).map((s) => <BookStack key={`b${s.i}`} pos={[s.top[0] + (hash(s.i, 5) - 0.5) * 0.3, s.top[1], s.top[2] - 0.08]} n={1 + Math.floor(hash(s.i, 6) * 3)} rotY={s.rotY + (hash(s.i, 7) - 0.5) * 0.6} seed={s.i} />)}
      {S.filter((s) => hash(s.i, 8) < 0.6).map((s) => <Pencil key={`p${s.i}`} pos={[s.top[0] + (hash(s.i, 9) - 0.5) * 0.3, s.top[1] + 0.003, s.top[2] + 0.1]} rotY={hash(s.i, 10) * 3} color={["#f0b83a", "#3a8ad8", "#e04a3a"][s.i % 3]} />)}
      {laptops ? S.filter((s) => s.i % 3 !== 0).map((s) => (
        <group key={`l${s.i}`} position={[s.top[0], s.top[1], s.top[2] + 0.02]} rotation-y={s.rotY + (hash(s.i, 12) - 0.5) * 0.2}>
          <mesh material={lapM.base} position-y={0.008} castShadow><boxGeometry args={[0.3, 0.016, 0.21]} /></mesh>
          <mesh material={lapM.key} position={[0, 0.0165, 0.015]}><boxGeometry args={[0.26, 0.002, 0.1]} /></mesh>
          <group position={[0, 0.016, -0.105]} rotation-x={-0.32}>
            <mesh material={lapM.lid} position-y={0.1} castShadow><boxGeometry args={[0.3, 0.2, 0.01]} /></mesh>
            <NoInk><mesh material={lapM.scr[s.i % 4]} position={[0, 0.1, 0.0055]}><planeGeometry args={[0.28, 0.18]} /></mesh></NoInk>
          </group>
        </group>
      )) : null}
      {(era === "e17" || era === "e26") ? S.filter((s) => hash(s.i, 13) < 0.4).map((s) => <group key={`w${s.i}`} position={[s.top[0] + 0.24, s.top[1], s.top[2] - 0.12]}><mesh material={lapM.bottle} position-y={0.1}><cylinderGeometry args={[0.032, 0.032, 0.2, 14]} /></mesh><mesh material={lapM.cap} position-y={0.215}><cylinderGeometry args={[0.022, 0.022, 0.03, 12]} /></mesh></group>) : null}
      {era !== "e68" ? S.filter((s) => hash(s.i, 14) < 0.5).map((s) => {
        const fx = -Math.sin(s.rotY), fz = -Math.cos(s.rotY), side = hash(s.i, 15) < 0.5 ? -1 : 1, rx = Math.cos(s.rotY), rz = -Math.sin(s.rotY);
        return <Backpack key={`k${s.i}`} pos={[s.chair[0] + rx * side * 0.32 - fx * 0.05, 0, s.chair[2] + rz * side * 0.32 - fz * 0.05]} rot={[0, s.rotY + (hash(s.i, 16) - 0.5) * 1.2, 0.05]} color={bags[s.i % bags.length]} scale={0.8} seed={s.i} />;
      }) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type ClassroomProps = {
  era: ClassEra;
  lf?: number;                    // local frame (dust drift, screens)
  rig?: boolean;
  rigOverrides?: RigProps;
  doorOpen?: number;              // radians, opens into the hall
  hideDesks?: number[];           // seat indices without a desk
  hideChairs?: number[];
  clutter?: boolean;              // papers / books / laptops on the desks (default true)
  clutterSkip?: number[];         // seats with a clean desk top (where the shot puts its own props); the hero seat is always clean
  shafts?: number;                // daylight shaft strength (default 0.07, 0 = off)
  dust?: boolean;
  lamps?: number;
};
export const Classroom: React.FC<ClassroomProps> = ({ era, lf = 0, rig = true, rigOverrides, doorOpen = 0, hideDesks = [], hideChairs = [], clutter = true, clutterSkip = [], shafts = 0.07, dust = true, lamps = 1 }) => {
  const seats = useMemo(() => classSeats(era), [era]);
  const sun = SCHOOL_RIGS.class.sunWorld, dir: V3 = [-sun[0], -sun[1], -sun[2]];
  return (
    <group>
      {rig ? <LookRig {...SCHOOL_RIGS.class} {...rigOverrides} /> : null}
      <ClassroomShell era={era} doorOpen={doorOpen} lamps={lamps} />
      <BoardWall era={era} />
      <Walls era={era} lf={lf} />
      <Desks era={era} seats={seats} hide={hideDesks} hideChairs={hideChairs} />
      {clutter ? <DeskClutter era={era} seats={seats} skip={[...clutterSkip, ...hideDesks, ...seats.filter((s) => s.hero).map((s) => s.i)]} /> : null}
      {shafts > 0 ? WIN.zs.map((z, i) => {
        const y0 = WIN.y0 + (WIN.y1 - WIN.y0) * 0.05, y1 = WIN.y1 - 0.05, a = z - WIN.w / 2 + 0.05, c = z + WIN.w / 2 - 0.05, x = X1 - 0.02;
        return <LightShaft key={i} corners={[[x, y0, a], [x, y0, c], [x, y1, c], [x, y1, a]]} dir={dir} len={3.6} color="#fff2d8" strength={shafts} f={lf} />;
      }) : null}
      {dust ? <DustMotes min={[1.2, 0.5, -3.8]} max={[X1 - 0.3, 2.4, 3.8]} f={lf} count={120} size={0.01} /> : null}
    </group>
  );
};

/** stand-in for the teacher's desk (tests only): a plain box at the mark with THE drawer pulled out ~0.3 m (empty) */
export const TeacherDeskStandIn: React.FC<{ color?: string; drawerOut?: number }> = ({ color = "#8a5a34", drawerOut = 0.3 }) => {
  const m = useMemo(() => ({ b: std(color, 0.6), d: std("#c8a060", 0.5), in: std("#5a3a22", 0.8) }), [color]);
  const [w, h, d] = TEACHER_DESK.size, p = TEACHER_DESK.pos, dw = 0.5, dh = 0.12, dd = 0.45, dz = -d / 2 + dd / 2 - drawerOut;
  return (
    <group position={p} rotation-y={TEACHER_DESK.rotY}>
      <mesh material={m.b} position-y={h / 2} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
      <group position={[0.25, h - 0.1, dz]}>
        <mesh material={m.in} position-y={-dh / 2 + 0.006}><boxGeometry args={[dw, 0.012, dd]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.d} position={[s * (dw / 2 - 0.006), 0, 0]} castShadow><boxGeometry args={[0.012, dh, dd]} /></mesh>)}
        <mesh material={m.d} position={[0, 0, -dd / 2]} castShadow><boxGeometry args={[dw + 0.04, dh + 0.03, 0.018]} /></mesh>
      </group>
    </group>
  );
};
