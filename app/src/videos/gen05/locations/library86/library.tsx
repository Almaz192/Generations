// Video 05: the 1986 school library (layout.ts LIB): rust commercial carpet, warm cream painted block walls with an oak
// chair rail, lay-in ceiling tiles with 2x4 troffers (visible sources), daylight windows on the right wall, the "QUIET
// PLEASE" sign over the circulation desk, a call-number chart, reading posters, the clock, the flag; the card catalog
// bank (catalog.tsx), the stacks with the red set (furniture.tsx), reading tables with green banker's lamps, a book cart.
// `pull` = how far THE drawer is out (m), `flip` = index cards flipped so far. `lite` drops the far dressing.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { cmuWall, ceilingTile, surfaceMat } from "../../../gen04/locations/school/tex";
import { std, SchoolEnv, EnvSpot, Troffer, Poster, SchoolClock, FlagPole, Globe, OutsideView, BookRow } from "../../../gen04/locations/school/parts";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { LIB, LIB_RIG, STACKS, TABLES, DESK, SIGN, L86 } from "./layout";
import { CardCatalog, PulledDrawer } from "./catalog";
import { Stack, ReadingTable, CirculationDesk, BookCart, Chair, OAK } from "./furniture";
import { quietSign, callChart, wormPoster, refSpine } from "./draw";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT } = LIB;
const W = X1 - X0, D = Z1 - Z0, XC = (X0 + X1) / 2, ZC = (Z0 + Z1) / 2;
/** windows in the right wall: centres along z, glass width, sill / head */
const WIN = { zs: [-4.1, -1.9, 0.3], w: 1.5, y0: 0.92, y1: 2.32 };
const FIX_X = [-3.4, -1.6, 0.3, 2.4, 4.3], FIX_Z = [-4.2, -1.9, 0.5, 2.2];
/** which troffers carry a real area light (the others are glowing lenses only, to keep the frame cheap) */
const LIT = new Set(["-1.6|-1.9", "0.3|0.5", "0.3|-1.9", "2.4|0.5", "2.4|-1.9", "-3.4|-4.2", "2.4|-4.2"]);

// ---------------------------------------------------------------- carpet (code-made surface)
const carpetCache = new Map<string, { map: THREE.Texture; normal: THREE.Texture }>();
export function carpetSurf() {
  const hit = carpetCache.get("c");
  if (hit) return hit;
  const P = 512, mk = (srgb: boolean, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas"); c.width = P; c.height = P; const g = c.getContext("2d")!; draw(g);
    const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  };
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const map = mk(true, (g) => {
    g.fillStyle = "#8e5236"; g.fillRect(0, 0, P, P);
    for (let i = 0; i < 26000; i++) { const v = r(); g.fillStyle = v < 0.45 ? "rgba(70,34,20,0.5)" : v < 0.8 ? "rgba(176,104,66,0.45)" : v < 0.93 ? "rgba(210,150,96,0.4)" : "rgba(40,22,14,0.6)"; g.fillRect(r() * P, r() * P, 1 + r() * 1.6, 1 + r() * 1.6); }
    // the 80s small-diamond pattern, very faint
    g.strokeStyle = "rgba(60,30,18,0.16)"; g.lineWidth = 3;
    for (let k = -P; k < P * 2; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + P, P); g.stroke(); g.beginPath(); g.moveTo(k, P); g.lineTo(k + P, 0); g.stroke(); }
  });
  const normal = mk(false, (g) => {
    const img = g.createImageData(P, P), d = img.data;
    for (let i = 0; i < P * P; i++) { const nx = (r() - 0.5) * 0.5, ny = (r() - 0.5) * 0.5, l = Math.hypot(nx, ny, 1); d[i * 4] = (nx / l * 0.5 + 0.5) * 255; d[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; d[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  });
  const out = { map, normal };
  carpetCache.set("c", out);
  return out;
}

// ---------------------------------------------------------------- shell
export const LibraryShell: React.FC<{ env?: number }> = ({ env = 0.5 }) => {
  const surf = useMemo(() => ({ cmu: cmuWall(), ceil: ceilingTile(), carpet: carpetSurf() }), []);
  const rail = useCloth("dark_wood", OAK, 2, 0.2, { roughnessValue: 0.5 });
  const mats = useMemo(() => {
    const cp = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.repeat.set(rx, ry); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
    const carpet = new THREE.MeshStandardMaterial({ map: cp(surf.carpet.map, W / 0.9, D / 0.9), normalMap: cp(surf.carpet.normal, W / 0.45, D / 0.45), roughness: 0.96 });
    carpet.normalScale.set(0.6, 0.6); carpet.envMapIntensity = 0.3;
    const ceil = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); ceil.emissive.set("#e8e2d6"); ceil.emissiveIntensity = 0.3;
    return {
      carpet, ceil,
      wall: surfaceMat(surf.cmu, { color: "#f0e0c2", rough: 0.85, normalScale: 0.7 }),
      base: std("#4a3020", 0.6), trim: std("#e8dcc4", 0.45),
      glass: new THREE.MeshStandardMaterial({ color: "#dde8ee", roughness: 0.03, transparent: true, opacity: 0.12, depthWrite: false }),
      sign: new THREE.MeshStandardMaterial({ map: quietSign(), roughness: 0.6 }),
      chart: new THREE.MeshStandardMaterial({ map: callChart(), roughness: 0.8 }),
      worm: new THREE.MeshStandardMaterial({ map: wormPoster(), roughness: 0.8 }),
      plate: std("#f2efe6", 0.4),
    };
  }, [surf]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.cmu.size[0];
    b.box("wall", W + 2 * WT, H, WT, [XC, H / 2, Z0 - WT / 2], [0, 0, 0], t);
    b.box("wall", W + 2 * WT, H, WT, [XC, H / 2, Z1 + WT / 2], [0, 0, 0], t);
    b.box("wall", WT, H, D, [X0 - WT / 2, H / 2, ZC], [0, 0, 0], t);
    // right wall with the windows
    const rx = X1 + WT / 2, ws = WIN.zs.map((z) => [z - WIN.w / 2, z + WIN.w / 2]);
    let za = Z0;
    for (const [a, c] of ws) { b.box("wall", WT, H, a - za, [rx, H / 2, (za + a) / 2], [0, 0, 0], t); za = c; }
    b.box("wall", WT, H, Z1 - za, [rx, H / 2, (za + Z1) / 2], [0, 0, 0], t);
    for (const [a, c] of ws) { b.box("wall", WT, WIN.y0, c - a, [rx, WIN.y0 / 2, (a + c) / 2], [0, 0, 0], t); b.box("wall", WT, H - WIN.y1, c - a, [rx, (H + WIN.y1) / 2, (a + c) / 2], [0, 0, 0], t); }
    for (const z of WIN.zs) b.at([X1, (WIN.y0 + WIN.y1) / 2, z], -Math.PI / 2, () => addWindow(b, { w: WIN.w, h: WIN.y1 - WIN.y0, depth: WT, casing: 0.08, stool: false, sill: false, panes: [2, 2] }));
    for (const z of WIN.zs) b.box("trim", 0.22, 0.035, WIN.w + 0.12, [X1 - 0.08, WIN.y0 - 0.017, z]);
    b.box("ceil", W + 0.4, 0.1, D + 0.4, [XC, H + 0.05, ZC], [0, 0, 0], surf.ceil.size[0]);
    // baseboards (dark vinyl cove base), outlets
    const bb = 0.1, bt = 0.012;
    b.box("base", W, bb, bt, [XC, bb / 2, Z0 + bt / 2]).box("base", W, bb, bt, [XC, bb / 2, Z1 - bt / 2]).box("base", bt, bb, D, [X0 + bt / 2, bb / 2, ZC]).box("base", bt, bb, D, [X1 - bt / 2, bb / 2, ZC]);
    for (const p of [[1.2, 0.32, Z0 + 0.005], [-3.6, 0.32, Z0 + 0.005], [3.0, 0.32, Z1 - 0.005]] as V3[]) b.box("plate", 0.075, 0.115, 0.01, p);
    return b.done();
  }, [surf]);
  if (!rail) return null;
  const M: Record<string, THREE.Material> = { wall: mats.wall, ceil: mats.ceil, base: mats.base, trim: mats.trim, glass: mats.glass, plate: mats.plate };
  const spots: EnvSpot[] = [
    ...WIN.zs.map((z) => ({ c: "#f4f8ff", k: 3.2, p: [X1 + 0.05, (WIN.y0 + WIN.y1) / 2, z] as V3, s: [0.05, WIN.y1 - WIN.y0, WIN.w] as V3 })),
    ...FIX_Z.map((z) => ({ c: "#fff4e2", k: 3.2, p: [XC, H - 0.05, z] as V3, s: [W - 1, 0.04, 0.5] as V3 })),
  ];
  return (
    <group>
      <SchoolEnv id="lib86" min={[X0, 0, Z0]} max={[X1, H, Z1]} base="#e6d4b4" floor="#8e5236" spots={spots} intensity={env} />
      <mesh rotation-x={-Math.PI / 2} position={[XC, 0, ZC]} material={mats.carpet} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={M.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={M[k]} castShadow={k !== "plate" && k !== "wall" && k !== "ceil"} receiveShadow />))}
      {/* oak chair rail on the back + left walls */}
      <mesh material={rail} position={[XC, 0.92, Z0 + 0.015]} receiveShadow><boxGeometry args={[W, 0.06, 0.03]} /></mesh>
      <mesh material={rail} position={[X0 + 0.015, 0.92, ZC]} receiveShadow><boxGeometry args={[0.03, 0.06, D]} /></mesh>
      <OutsideView pos={[X1 + 3.0, 1.6, -1.6]} rotY={-Math.PI / 2} w={14} h={7} kind="day" gain={1.3} />
      {FIX_X.flatMap((x) => FIX_Z.map((z) => <Troffer key={`${x}|${z}`} pos={[x, H, z]} rotY={Math.PI / 2} color="#fff3e0" light={LIT.has(`${x}|${z}`) ? 1 : 0} />))}
      {/* QUIET PLEASE on the left wall over the desk; back wall: the call-number chart, the bookworm poster, a reading poster, the clock */}
      <mesh material={mats.sign} position={SIGN.pos} rotation-y={SIGN.rotY} castShadow><boxGeometry args={[1.3, 0.34, 0.035]} /></mesh>
      <mesh material={mats.chart} position={[-0.55, 1.5, Z0 + 0.006]}><planeGeometry args={[0.6, 0.84]} /></mesh>
      <mesh material={mats.worm} position={[0.4, 1.45, Z0 + 0.006]}><planeGeometry args={[0.5, 0.7]} /></mesh>
      <Poster id="read85" pos={[1.95, 1.48, Z0 + 0.004]} w={0.52} tilt={0.02} />
      <SchoolClock pos={[-0.05, 2.42, Z0]} scale={0.95} />
      <FlagPole pos={[-4.15, 0, -5.15]} rotY={0.6} />
    </group>
  );
};

/** reference shelving along the left wall (single-faced, encyclopedias + reference rows) */
const WallShelves: React.FC = () => {
  const oak = useCloth("dark_wood", OAK, 1, 1, { roughnessValue: 0.5 });
  const geo = useMemo(() => {
    const b = new Build(), z0 = -5.2, z1 = -0.2, L = z1 - z0, zc = (z0 + z1) / 2, x = X0 + 0.17;
    b.box("o", 0.32, 1.9, 0.02, [x, 0.95, z0], [0, 0, 0], 0.8).box("o", 0.32, 1.9, 0.02, [x, 0.95, z1], [0, 0, 0], 0.8);
    for (let i = 1; i < 5; i++) b.box("o", 0.32, 1.9, 0.02, [x, 0.95, z0 + (i * L) / 5], [0, 0, 0], 0.8);
    for (const y of [0.08, 0.44, 0.8, 1.16, 1.52, 1.88]) b.box("o", 0.32, 0.022, L, [x, y, zc], [0, 0, 0], 0.8);
    return b.done().o;
  }, []);
  const ency = useMemo(() => Array.from({ length: 12 }, (_, i) => new THREE.MeshStandardMaterial({ map: refSpine(i), roughness: 0.7 })), []);
  if (!oak) return null;
  return (
    <group>
      <mesh geometry={geo} material={oak} castShadow receiveShadow />
      {[0.1, 0.46, 1.18, 1.54].map((y, i) => <BookRow key={i} pos={[X0 + 0.2, y, -0.25]} len={4.9} rotY={Math.PI / 2} seed={70 + i} depth={0.24} h={0.3} />)}
      {/* the encyclopedia set on the 3rd shelf */}
      {ency.map((m, i) => <mesh key={i} material={m} position={[X0 + 0.22, 0.82 + 0.15, -0.6 - i * 0.062]} castShadow><boxGeometry args={[0.24, 0.3, 0.058]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the whole library
export type Library86Props = { pull?: number; flip?: number; rig?: boolean; rigOverrides?: RigProps; lite?: boolean; lamps?: number };
export const Library86: React.FC<Library86Props> = ({ pull = 0, flip = 0, rig = true, rigOverrides, lite = false, lamps = 1 }) => (
  <group>
    {rig ? <LookRig {...LIB_RIG} {...rigOverrides} /> : null}
    <LibraryShell />
    <CardCatalog />
    <PulledDrawer out={pull} flip={flip} />
    {STACKS.map((s, i) => <Stack key={s.id} x={s.x} z0={s.z0} z1={s.z1} h={s.h} hero={i === 0} seed={i + 2} lite={lite && i === 2} />)}
    {TABLES.map((t, i) => <ReadingTable key={i} pos={t.pos} rotY={t.rotY} seed={i + 4} light={lamps} />)}
    <CirculationDesk pos={DESK.pos} len={DESK.len} depth={DESK.depth} h={DESK.h} rotY={DESK.rotY} lite={lite} />
    <Chair pos={[DESK.pos[0] - 0.5, 0, DESK.pos[2] - 0.7]} rotY={-Math.PI / 2 + 0.3} />
    <BookCart pos={L86.cart} rotY={0.4} />
    {lite ? null : <WallShelves />}
    <Globe pos={[TABLES[1].pos[0] - 0.55, 0.74, TABLES[1].pos[2] - 0.15]} />
  </group>
);
