// Video 04: the cafeteria, 2026 (shots 17-18: a full table in total silence, then they have to talk out loud).
// layout.ts CAFE: x -7 .. 7, z -6 (serving line) .. 6, ceiling 3.4. Five tall windows on the left wall (daylight + the
// mullion shadows across the tables), teal glazed-tile wainscot under white block walls, speckled VCT with a teal
// accent grid, 3 x 3 mobile tables with eight attached round stools each, lunch trays (taco, corn, apple slices, milk
// carton, spork), the stainless serving line with sneeze guard, hot wells and a milk cooler under the menu board, the
// vending area on the right wall (two lit machines, a bottle filler, recycling bins), LED panels, PHONE-FREE signs.
// Marks: layout.ts cafeSeats(tx, tz) (hero table = CAFE.hero; Alpha = seat 1, neighbour = seat 2).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { CAFE, SCHOOL_RIGS, cafeSeats } from "./layout";
import { vctFloor, cmuWall, ceilingTile, wallTile, surfaceMat } from "./tex";
import { menuBoard, vendingFront, milkLabel } from "./draw";
import { std, glow, hash, instanced, mtx, SchoolEnv, EnvSpot, LedPanel, Poster, OutsideView, LightShaft, SchoolClock, TrashCan, SchoolDoor } from "./parts";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H } = CAFE;
const W = X1 - X0, D = Z1 - Z0, WT = 0.2;
const WINS = { zs: [-4.4, -2.2, 0, 2.2, 4.4], w: 1.7, y0: 0.95, y1: 2.85 };
const T = CAFE.tables;

// ---------------------------------------------------------------- shell
const CafeShell: React.FC<{ env?: number }> = ({ env = 0.65 }) => {
  const surf = useMemo(() => ({
    floor: vctFloor("cafe26", ["#e4e2da", "#e4e2da", "#e4e2da", "#3a9a92"], (i, j) => (i === 0 && j === 0 ? 3 : (i * 3 + j) % 3), ["#9a9890", "#ffffff", "#6a8a86"], 0.08),
    cmu: cmuWall(), ceil: ceilingTile(), tile: wallTile(),
  }), []);
  const m = useMemo(() => ({
    floor: surfaceMat(surf.floor, { repeat: [W / surf.floor.size[0], D / surf.floor.size[1]], rough: 0.2, normalScale: 0.4, env: 1.3 }),
    wall: surfaceMat(surf.cmu, { color: "#f4f2ec", rough: 0.85, normalScale: 0.7 }),
    tile: surfaceMat(surf.tile, { color: "#5ab4aa", rough: 0.16, normalScale: 0.8, env: 1.1 }),
    cap: std("#2a6a64", 0.25), trim: std("#2a2c2e", 0.35, 0.5), glass: new THREE.MeshStandardMaterial({ color: "#e0ecf0", roughness: 0.02, transparent: true, opacity: 0.12, depthWrite: false }),
    ceil: (() => { const c = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); c.emissive.set("#ecebe6"); c.emissiveIntensity = 0.3; return c; })(),
    sill: std("#d8d6d0", 0.4),
  }), [surf]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.cmu.size[0], tt = surf.tile.size[0], zc = (Z0 + Z1) / 2, WH = 1.15;
    // back / front / right walls: tile wainscot + block above
    for (const [z, s] of [[Z0, -1], [Z1, 1]] as [number, number][]) { b.box("tile", W + 2 * WT, WH, WT, [0, WH / 2, z + s * WT / 2], [0, 0, 0], tt); b.box("wall", W + 2 * WT, H - WH, WT, [0, (H + WH) / 2, z + s * WT / 2], [0, 0, 0], t); b.box("cap", W, 0.04, 0.02, [0, WH, z - s * 0.01]); }
    b.box("tile", WT, WH, D, [X1 + WT / 2, WH / 2, zc], [0, 0, 0], tt).box("wall", WT, H - WH, D, [X1 + WT / 2, (H + WH) / 2, zc], [0, 0, 0], t).box("cap", 0.02, 0.04, D, [X1 - 0.01, WH, zc]);
    // left wall with the windows
    const lx = X0 - WT / 2;
    let za = Z0;
    for (const z of WINS.zs) { const a = z - WINS.w / 2; b.box("wall", WT, H, a - za, [lx, H / 2, (za + a) / 2], [0, 0, 0], t); za = z + WINS.w / 2; }
    b.box("wall", WT, H, Z1 - za, [lx, H / 2, (za + Z1) / 2], [0, 0, 0], t);
    for (const z of WINS.zs) { b.box("tile", WT, WINS.y0, WINS.w, [lx, WINS.y0 / 2, z], [0, 0, 0], tt); b.box("wall", WT, H - WINS.y1, WINS.w, [lx, (H + WINS.y1) / 2, z], [0, 0, 0], t); }
    b.box("cap", 0.02, 0.04, D, [X0 + 0.01, WH, zc]);
    for (const z of WINS.zs) {
      b.at([X0, (WINS.y0 + WINS.y1) / 2, z], Math.PI / 2, () => addWindow(b, { w: WINS.w, h: WINS.y1 - WINS.y0, depth: WT, casing: 0.06, stool: false, sill: false, panes: [2, 1] }));
      b.box("sill", 0.2, 0.03, WINS.w + 0.1, [X0 + 0.07, WINS.y0 - 0.015, z]);
    }
    b.box("ceil", W + 0.4, 0.1, D + 0.4, [0, H + 0.05, zc], [0, 0, 0], surf.ceil.size[0]);
    return b.done();
  }, [surf]);
  const M: Record<string, THREE.Material> = { wall: m.wall, tile: m.tile, cap: m.cap, trim: m.trim, glass: m.glass, ceil: m.ceil, sill: m.sill };
  const spots: EnvSpot[] = [
    ...WINS.zs.map((z) => ({ c: "#f6faff", k: 3.2, p: [X0 + 0.05, (WINS.y0 + WINS.y1) / 2, z] as V3, s: [0.05, WINS.y1 - WINS.y0, WINS.w] as V3 })),
    ...[-3.6, 0, 3.6].flatMap((x) => [-3, 0.5, 4].map((z) => ({ c: "#fbfbff", k: 3.5, p: [x, H - 0.03, z] as V3, s: [1.2, 0.03, 0.6] as V3 }))),
    { c: "#c84a3a", k: 1.2, p: [X1 - 0.05, 1.0, -3.0], s: [0.05, 1.8, 2.2] },
  ];
  return (
    <group>
      <SchoolEnv id="cafe26" min={[X0, 0, Z0]} max={[X1, H, Z1]} base="#ecebe4" floor="#dad8d0" spots={spots} intensity={env} />
      <mesh material={m.floor} rotation-x={-Math.PI / 2} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass" ? <NoInk key={k}><mesh geometry={g} material={M.glass} /></NoInk> : <mesh key={k} geometry={g} material={M[k]} castShadow={k !== "cap"} receiveShadow />))}
      <OutsideView pos={[X0 - 4, 1.8, 0]} rotY={Math.PI / 2} w={20} h={8} kind="day" gain={1.4} />
      <SchoolDoor pos={[5.6, 0, Z1]} rotY={Math.PI} w={0.92} h={2.13} leaf="#d2a878" frame="#2a2c2e" style="slit" />
      <SchoolDoor pos={[6.5, 0, Z1]} rotY={Math.PI} w={0.92} h={2.13} leaf="#d2a878" frame="#2a2c2e" style="slit" />
    </group>
  );
};

// ---------------------------------------------------------------- tables + stools (instanced)
function tableGeos() {
  const top = new RoundedBoxGeometry(T.len, 0.035, T.w, 3, 0.015);
  const parts: THREE.BufferGeometry[] = [], stools: THREE.BufferGeometry[] = [], seats: THREE.BufferGeometry[] = [];
  const P = (g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0], arr = parts) => { const q = (g.index ? g.toNonIndexed() : g.clone()); for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1))); arr.push(q); };
  // folding-table frame: two end legs (A-frames) + a centre spine, the stool arms reach out from the spine
  for (const sx of [-1, 1]) { P(new THREE.BoxGeometry(0.05, T.top - 0.05, 0.05), [sx * (T.len / 2 - 0.25), (T.top - 0.05) / 2, 0]); P(new THREE.BoxGeometry(0.06, 0.04, T.w - 0.1), [sx * (T.len / 2 - 0.25), 0.03, 0]); }
  P(new THREE.BoxGeometry(T.len - 0.5, 0.05, 0.06), [0, 0.26, 0]);
  const e = T.w / 2 + 0.04 + 0.17;
  for (const sz of [-1, 1]) for (const dx of CAFE.seatXs) {
    P(new THREE.BoxGeometry(0.035, 0.035, e), [dx, 0.27, sz * e / 2], [0, 0, 0], parts);
    P(new THREE.CylinderGeometry(0.025, 0.025, T.seatH - 0.29, 8), [dx, (T.seatH + 0.27) / 2 - 0.01, sz * e], [0, 0, 0], parts);
    P(new THREE.CylinderGeometry(0.17, 0.165, 0.035, 22), [dx, T.seatH - 0.017, sz * e], [0, 0, 0], seats);
  }
  void stools;
  return { top, frame: mergeGeometries(parts)!, seats: mergeGeometries(seats)! };
}
const Tables: React.FC = () => {
  const objs = useMemo(() => {
    const g = tableGeos(), mats: THREE.Matrix4[] = [], seatCols: THREE.Color[] = [];
    T.xs.forEach((x) => T.zs.forEach((z) => { mats.push(mtx([x, 0, z], (hash(x * 3 + z, 2) - 0.5) * 0.04)); }));
    const pal = ["#3a9a92", "#f0a83a", "#3a6ab8", "#e0605a"];
    mats.forEach((_, i) => seatCols.push(new THREE.Color(pal[i % pal.length])));
    return [
      instanced(g.top, std("#e8e6e0", 0.35, 0, { envMapIntensity: 0.8 }), mats.map((m) => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, T.top - 0.0175, 0)))),
      instanced(g.frame, std("#8a9098", 0.35, 0.7), mats),
      instanced(g.seats, std("#ffffff", 0.35), mats, seatCols),
    ];
  }, []);
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

// ---------------------------------------------------------------- trays + food
/** lunch trays on the tables: a moulded tray with compartments, a taco, corn, apple slices, a milk carton, a spork.
 *  `full` = table centres that get a tray at every seat; other tables get a few. */
const Trays: React.FC<{ full: [number, number][]; skipHero?: number[] }> = ({ full, skipHero = [] }) => {
  const objs = useMemo(() => {
    const isFull = (x: number, z: number) => full.some(([a, b]) => a === x && b === z);
    const spots: { p: V3; side: number; k: number }[] = [];
    T.xs.forEach((tx) => T.zs.forEach((tz) => {
      const S = cafeSeats(tx, tz), fl = isFull(tx, tz);
      S.forEach((s) => { const k = Math.round(tx * 31 + tz * 17 + s.i * 7); if ((fl && !(tx === CAFE.hero.x && tz === CAFE.hero.z && skipHero.includes(s.i))) || (!fl && hash(k, 1) < 0.35)) spots.push({ p: s.tray, side: s.side, k }); });
    }));
    const trayGeo = new RoundedBoxGeometry(0.36, 0.022, 0.27, 2, 0.008), divGeo = new THREE.BoxGeometry(1, 1, 1);
    const tray: THREE.Matrix4[] = [], trayCol: THREE.Color[] = [], div: THREE.Matrix4[] = [], taco: THREE.Matrix4[] = [], fill: THREE.Matrix4[] = [], corn: THREE.Matrix4[] = [], apple: THREE.Matrix4[] = [], carton: THREE.Matrix4[] = [], spork: THREE.Matrix4[] = [];
    const tpal = ["#d8c8a0", "#9ac0a8", "#a8bcd8", "#e0b8a0"];
    for (const sp of spots) {
      const rot = (sp.side < 0 ? 0 : Math.PI) + (hash(sp.k, 2) - 0.5) * 0.3, base = new THREE.Matrix4().compose(new THREE.Vector3(...sp.p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(1, 1, 1));
      const L = (p: V3, r: V3 | number = 0, s: V3 | number = 1) => base.clone().multiply(mtx(p, r, s));
      tray.push(L([0, 0.011, 0])); trayCol.push(new THREE.Color(tpal[sp.k % tpal.length]));
      div.push(L([0.03, 0.026, 0], 0, [0.008, 0.012, 0.25]), L([0.11, 0.026, 0], [0, Math.PI / 2, 0], [0.008, 0.012, 0.15]));
      taco.push(L([-0.08, 0.05, 0.0], [0, 0.2, Math.PI / 2], [1, 1, 1])); fill.push(L([-0.08, 0.07, 0.0], [0, 0.2, 0], [0.13, 0.025, 0.045]));
      corn.push(L([0.105, 0.03, 0.065], 0, [0.12, 0.012, 0.1]));
      for (let a = 0; a < 3; a++) apple.push(L([0.08 + a * 0.025, 0.034, -0.07], [0.3, a * 0.6, Math.PI / 2], 1));
      if (hash(sp.k, 3) < 0.85) carton.push(L([0.24, 0, -0.06 + (hash(sp.k, 4) - 0.5) * 0.06], (hash(sp.k, 5) - 0.5) * 0.6));
      spork.push(L([-0.02, 0.026, -0.1], [0, 0.4, 0], [0.14, 0.004, 0.018]));
    }
    // taco shell: a half cylinder lying on its side
    const shell = new THREE.CylinderGeometry(0.045, 0.045, 0.13, 14, 1, true, 0, Math.PI); shell.rotateX(Math.PI / 2);
    const carton3 = (() => { const g = new THREE.BoxGeometry(0.065, 0.1, 0.065); g.translate(0, 0.05, 0); const roof = new THREE.CylinderGeometry(0.0001, 0.046, 0.03, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 1); roof.translate(0, 0.115, 0); return mergeGeometries([g.toNonIndexed(), roof.toNonIndexed()])!; })();
    const appleGeo = new THREE.SphereGeometry(0.03, 10, 6, 0, Math.PI); appleGeo.scale(1, 0.6, 0.5);
    const label = new THREE.MeshStandardMaterial({ map: milkLabel(false), roughness: 0.6 });
    return [
      instanced(trayGeo, std("#ffffff", 0.45), tray, trayCol), instanced(divGeo, std("#e8e4da", 0.5), div),
      instanced(shell, std("#e8b450", 0.7, 0, { side: THREE.DoubleSide }), taco), instanced(divGeo, std("#7a5a3a", 0.8), fill),
      instanced(divGeo, std("#f2c83a", 0.6), corn), instanced(appleGeo, std("#f2ecd8", 0.6, 0, { side: THREE.DoubleSide }), apple),
      instanced(carton3, label, carton), instanced(divGeo, std("#f4f4f0", 0.4), spork),
    ];
  }, [JSON.stringify(full), skipHero.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

// ---------------------------------------------------------------- serving line + vending
const ServingLine: React.FC = () => {
  const m = useMemo(() => ({
    steel: std("#c8cccf", 0.22, 0.9, { envMapIntensity: 1.2 }), dark: std("#3a3c40", 0.5, 0.3), guard: new THREE.MeshStandardMaterial({ color: "#e8f0f2", roughness: 0.02, transparent: true, opacity: 0.2, depthWrite: false }),
    menu: new THREE.MeshStandardMaterial({ map: menuBoard(), roughness: 0.6 }), corn: std("#f2c83a", 0.6), beans: std("#4a3226", 0.7), rice: std("#f4f0e4", 0.8), taco: std("#e8b450", 0.7), lettuce: std("#7ac04a", 0.8),
    cooler: std("#e8eaec", 0.3, 0.3), coolerGlow: glow("#f2f8ff", 1.2), milk: new THREE.MeshStandardMaterial({ map: milkLabel(false), roughness: 0.6 }), choc: new THREE.MeshStandardMaterial({ map: milkLabel(true), roughness: 0.6 }),
    trays: std("#d8c8a0", 0.45), pass: glow("#fff4e0", 1.0), tile: std("#d8d6d0", 0.3),
  }), []);
  const z = Z0 + 1.0, x0 = -5.6, x1 = 0.6, len = x1 - x0, xc = (x0 + x1) / 2;
  const pans = [m.corn, m.beans, m.rice, m.taco, m.lettuce, m.corn];
  return (
    <group>
      <mesh material={m.steel} position={[xc, 0.45, z]} castShadow receiveShadow><boxGeometry args={[len, 0.9, 0.8]} /></mesh>
      <mesh material={m.dark} position={[xc, 0.06, z + 0.38]}><boxGeometry args={[len, 0.12, 0.05]} /></mesh>
      {/* tray slide: three rails on brackets */}
      {[0.84, 0.88, 0.92].map((y, i) => <mesh key={i} material={m.steel} position={[xc, y, z + 0.52 + i * 0.05]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, len, 8]} /></mesh>)}
      {/* hot wells with food pans + the sneeze guard */}
      {pans.map((mat, i) => <group key={i} position={[x0 + 0.55 + i * 0.95, 0.9, z]}>
        <mesh material={m.steel} position-y={-0.01}><boxGeometry args={[0.55, 0.02, 0.36]} /></mesh>
        <mesh material={mat} position-y={0.005}><boxGeometry args={[0.5, 0.015, 0.31]} /></mesh>
      </group>)}
      <mesh material={m.steel} position={[xc, 1.42, z - 0.05]}><boxGeometry args={[len, 0.04, 0.06]} /></mesh>
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={m.steel} position={[x0 + 0.1 + i * (len - 0.2) / 5, 1.16, z - 0.05]}><cylinderGeometry args={[0.012, 0.012, 0.52, 8]} /></mesh>)}
      <NoInk><mesh material={m.guard} position={[xc, 1.32, z + 0.12]} rotation-x={-0.6}><planeGeometry args={[len, 0.42]} /></mesh></NoInk>
      {/* tray stack at the start */}
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} material={m.trays} position={[x0 - 0.35, 0.92 + i * 0.022, z + 0.1]}><boxGeometry args={[0.36, 0.02, 0.27]} /></mesh>)}
      <mesh material={m.steel} position={[x0 - 0.35, 0.45, z]} castShadow><boxGeometry args={[0.5, 0.9, 0.7]} /></mesh>
      {/* the kitchen pass-through behind (lit) + the menu board above it */}
      <NoInk><mesh material={m.pass} position={[xc, 1.65, Z0 + 0.005]}><planeGeometry args={[3.0, 0.6]} /></mesh></NoInk>
      <mesh material={m.dark} position={[xc, 2.62, Z0 + 0.03]} castShadow><boxGeometry args={[3.0, 0.98, 0.05]} /></mesh>
      <mesh material={m.menu} position={[xc, 2.62, Z0 + 0.057]}><planeGeometry args={[2.9, 0.9]} /></mesh>
      {/* milk cooler at the end of the line */}
      <group position={[x1 + 0.6, 0, z]}>
        <mesh material={m.cooler} position-y={0.45} castShadow receiveShadow><boxGeometry args={[0.9, 0.9, 0.7]} /></mesh>
        <NoInk><mesh material={m.coolerGlow} position={[0, 0.7, 0.352]}><planeGeometry args={[0.8, 0.32]} /></mesh></NoInk>
        {Array.from({ length: 14 }, (_, i) => <mesh key={i} material={i % 4 === 3 ? m.choc : m.milk} position={[-0.33 + (i % 7) * 0.11, 0.92, -0.12 + Math.floor(i / 7) * 0.14]}><boxGeometry args={[0.065, 0.1, 0.065]} /></mesh>)}
      </group>
    </group>
  );
};
const Vending: React.FC = () => {
  const m = useMemo(() => ({
    body: [std("#2a3a6a", 0.4, 0.3), std("#c83a3a", 0.4, 0.3)], front: [0, 1].map((i) => new THREE.MeshStandardMaterial({ map: vendingFront(i), emissive: "#ffffff", emissiveMap: vendingFront(i), emissiveIntensity: 0.55, roughness: 0.15 })),
    filler: std("#d8dcde", 0.3, 0.7), spout: std("#2a2a2e", 0.4), blue: std("#2f6fb8", 0.5), green: std("#3a8a4a", 0.5),
  }), []);
  return (
    <group>
      {[0, 1].map((i) => <group key={i} position={[X1 - 0.42, 0, -3.9 + i * 1.05]} rotation-y={-Math.PI / 2}>
        <mesh material={m.body[i]} position-y={0.92} castShadow receiveShadow><boxGeometry args={[0.98, 1.84, 0.8]} /></mesh>
        <NoInk><mesh material={m.front[i]} position={[0, 0.92, 0.401]}><planeGeometry args={[0.94, 1.8]} /></mesh></NoInk>
      </group>)}
      {[0, 1].map((i) => <pointLight key={i} position={[X1 - 1.2, 1.2, -3.9 + i * 1.05]} color={i ? "#ffd8d0" : "#d8e4ff"} intensity={0.7} distance={2.6} decay={2} />)}
      <group position={[X1 - 0.02, 0, -1.6]} rotation-y={-Math.PI / 2}>
        <mesh material={m.filler} position={[0, 1.25, 0.08]} castShadow><boxGeometry args={[0.42, 0.6, 0.16]} /></mesh>
        <mesh material={m.filler} position={[0, 0.85, 0.15]}><boxGeometry args={[0.42, 0.05, 0.3]} /></mesh>
        <mesh material={m.spout} position={[0, 1.08, 0.12]}><boxGeometry args={[0.2, 0.1, 0.06]} /></mesh>
      </group>
      {[[-0.8, m.blue], [-0.25, m.green]].map(([z, mat], i) => <group key={i} position={[X1 - 0.35, 0, z as number]}>
        <mesh material={mat as THREE.Material} position-y={0.45} castShadow><boxGeometry args={[0.45, 0.9, 0.45]} /></mesh>
        <mesh material={m.spout} position-y={0.91}><boxGeometry args={[0.3, 0.02, 0.08]} /></mesh>
      </group>)}
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type Cafeteria26Props = { rig?: boolean; rigOverrides?: RigProps; lamps?: number; f?: number; shafts?: number; fullTables?: [number, number][]; heroTrays?: boolean };
export const Cafeteria26: React.FC<Cafeteria26Props> = ({ rig = true, rigOverrides, lamps = 1, f = 0, shafts = 0.05, fullTables, heroTrays = true }) => {
  const sun = SCHOOL_RIGS.cafe.sunWorld, dir: V3 = [-sun[0], -sun[1], -sun[2]];
  const full = fullTables ?? [[CAFE.hero.x, CAFE.hero.z], [-4.1, 0.6], [0, -2.5]];
  return (
    <group>
      {rig ? <LookRig {...SCHOOL_RIGS.cafe} {...rigOverrides} /> : null}
      <CafeShell />
      <Tables />
      <Trays full={full} skipHero={heroTrays ? [] : [0, 1, 2, 3, 4, 5, 6, 7]} />
      <ServingLine />
      <Vending />
      {[-3.6, 0, 3.6].flatMap((x) => [-3.2, 0.5, 4.0].map((z) => <LedPanel key={`${x}${z}`} pos={[x, H, z]} on={lamps} light={1.3} />))}
      <Poster id="phonefree26" pos={[X1 - 0.004, 1.75, 1.6]} rotY={-Math.PI / 2} w={0.6} />
      <Poster id="think26" pos={[X1 - 0.004, 1.75, 2.6]} rotY={-Math.PI / 2} w={0.6} />
      <Poster id="phonefree26" pos={[2.6, 1.85, Z0 + 0.004]} w={0.6} tilt={0.01} />
      <Poster id="kind17" pos={[-3.4, 1.85, Z1 - 0.004]} rotY={Math.PI} w={0.6} />
      <SchoolClock pos={[3.6, 2.6, Z0]} scale={1.2} />
      <TrashCan pos={[X1 - 0.5, 0, 3.6]} color="#3a6a8a" h={0.7} />
      <TrashCan pos={[-6.4, 0, 5.4]} color="#3a6a8a" h={0.7} />
      {shafts > 0 ? WINS.zs.map((z, i) => <LightShaft key={i} corners={[[X0 + 0.02, WINS.y0 + 0.05, z - WINS.w / 2 + 0.05], [X0 + 0.02, WINS.y0 + 0.05, z + WINS.w / 2 - 0.05], [X0 + 0.02, WINS.y1 - 0.05, z + WINS.w / 2 - 0.05], [X0 + 0.02, WINS.y1 - 0.05, z - WINS.w / 2 + 0.05]]} dir={dir} len={5} color="#fff2d8" strength={shafts} f={f} />) : null}
    </group>
  );
};
