// Video 04: the red-brick school building (one generator, two faces):
//   side "front" (1968, shot 3): raised ground floor, a projecting entrance pavilion with a cast-stone door surround,
//     the brush-lettered name panel MAPLE GROVE SCHOOL, oak double doors (the right leaf open onto a lit hall with a
//     bulletin board), a landing + 5 concrete steps between brick cheek walls with pipe handrails.
//   side "yard" (1985, shots 6 / 8): ground floor at grade, a steel double door with a canopy, a painted wall target.
// Banks of tall 6-over-6 windows on two floors, cast-stone water table / sill courses / lintel bands / coping, and a dim
// classroom glimpse (with paper cut-outs taped to the glass) behind every window. Facade plane z = 0 facing +z; the
// building runs x -24 .. 24 and back to z = -14 (side walls + roof, no front box, so the hall shows through the door).
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import { Build, slab, rectPts, addWindow, prism, tube, paint, std, glow, NoInk, TX, V3, Pt } from "./common";
import { roomGlimpse, schoolSign, bulletin68, wallTarget } from "./draw";

export type SchoolSide = "front" | "yard";
type Spec = { fl1: number; fl2: number; top: number; groups1: number[]; groups2: number[]; basement: boolean; pavilion: boolean };
const WIN = { w: 1.2, h: 2.3, pier: 0.3, n: 3 };
const GW = WIN.n * WIN.w + (WIN.n - 1) * WIN.pier;   // group width 4.2
export const SCHOOL = {
  x0: -24, x1: 24, back: -14, wall: 0.35,
  pav: { x: 5.2, z: 0.6, top: 10.0 },
  door: { x0: -1.05, x1: 1.05, head: 3.45, transom: 4.15 },
  landing: { x: 2.6, z1: 2.1, step: 0.3, rise: 1 / 6, n: 5 },
  yardDoor: { x: 3.6, w: 2.0, h: 2.3 },
};
export const SPECS: Record<SchoolSide, Spec> = {
  front: { fl1: 1.0, fl2: 4.9, top: 8.9, groups1: [-19.6, -13.8, -8.0, 8.0, 13.8, 19.6], groups2: [-19.6, -13.8, -8.0, 8.0, 13.8, 19.6], basement: true, pavilion: true },
  yard: { fl1: 0.15, fl2: 3.95, top: 8.0, groups1: [-20.4, -14.4, -8.4, -2.4, 9.6, 15.6, 21.6], groups2: [-20.4, -14.4, -8.4, -2.4, 3.6, 9.6, 15.6, 21.6], basement: false, pavilion: false },
};
const winXs = (gx: number) => Array.from({ length: WIN.n }, (_, i) => gx - GW / 2 + WIN.w / 2 + i * (WIN.w + WIN.pier));

type Geo = Record<string, THREE.BufferGeometry>;
type FacadeGeo = { geo: Geo; glimpse: Record<number, THREE.BufferGeometry> };
const cache = new Map<SchoolSide, FacadeGeo>();

/** all static geometry of one side (cached) */
function facade(side: SchoolSide): FacadeGeo {
  const hit = cache.get(side);
  if (hit) return hit;
  const S = SPECS[side], b = new Build(), D = SCHOOL.wall;
  const glim: Record<number, THREE.BufferGeometry[]> = { 0: [], 1: [], 2: [], 3: [] };
  let gi = 0;
  const sill1 = S.fl1 + 0.85, sill2 = S.fl2 + 0.85;
  const windowAt = (x: number, ysill: number, zf: number, w = WIN.w, h = WIN.h) => {
    b.at([x, ysill + h / 2, zf], 0, () => addWindow(b, { w, h, casing: 0.05, sill: false, panes: [2, 3], depth: 0.16, frame: "frame", glass: "glass" }));
    const pg = new THREE.PlaneGeometry(w + 0.9, h + 0.9); pg.translate(x, ysill + h / 2, zf - D - 0.55);
    glim[gi++ % 4].push(pg);
  };
  // ---- wing walls (slabs with window holes)
  const wing = (xa: number, xb: number) => {
    const holes: Pt[][] = [];
    const add = (gxs: number[], ys: number) => { for (const gx of gxs) if (gx > xa && gx < xb) for (const x of winXs(gx)) holes.push(rectPts(x - WIN.w / 2, ys, x + WIN.w / 2, ys + WIN.h)); };
    add(S.groups1, sill1); add(S.groups2, sill2);
    if (S.basement) for (const gx of S.groups1) if (gx > xa && gx < xb) for (const x of winXs(gx)) holes.push(rectPts(x - 0.45, 0.3, x + 0.45, 0.78));
    if (side === "yard" && SCHOOL.yardDoor.x > xa && SCHOOL.yardDoor.x < xb) { const d = SCHOOL.yardDoor; holes.push(rectPts(d.x - d.w / 2, S.fl1, d.x + d.w / 2, S.fl1 + d.h)); }
    b.add("brick", slab(rectPts(xa, 0, xb, S.top), holes, D, 1.0), [0, 0, 0]);
    for (const gx of S.groups1) if (gx > xa && gx < xb) for (const x of winXs(gx)) {
      windowAt(x, sill1, 0);
      if (S.basement) { b.at([x, 0.54, 0], 0, () => addWindow(b, { w: 0.9, h: 0.48, casing: 0.04, sill: false, panes: [3, 1], depth: 0.12, frame: "frame", glass: "glassDark" })); }
    }
    for (const gx of S.groups2) if (gx > xa && gx < xb) for (const x of winXs(gx)) windowAt(x, sill2, 0);
    // stone bands: water table, sill courses, lintel bands, coping (only across this wing)
    const L = xb - xa, cx = (xa + xb) / 2;
    if (S.basement) b.box("stone", L, 0.16, 0.08, [cx, S.fl1 - 0.02, 0.04]);
    b.box("stone", L, 0.1, 0.07, [cx, sill1 - 0.05, 0.035]).box("stone", L, 0.1, 0.07, [cx, sill2 - 0.05, 0.035]);
    b.box("stone", L, 0.2, 0.04, [cx, sill1 + WIN.h + 0.1, 0.02]).box("stone", L, 0.2, 0.04, [cx, sill2 + WIN.h + 0.1, 0.02]);
    b.box("stone", L + 0.0, 0.18, 0.5, [cx, S.top + 0.09, -0.1]);
  };
  if (S.pavilion) { wing(SCHOOL.x0, -SCHOOL.pav.x); wing(SCHOOL.pav.x, SCHOOL.x1); }
  else wing(SCHOOL.x0, SCHOOL.x1);

  // ---- the entrance pavilion (front)
  if (S.pavilion) {
    const P = SCHOOL.pav, dz = P.z, DD = SCHOOL.door, PD = dz + D;
    const holes: Pt[][] = [rectPts(DD.x0, S.fl1, DD.x1, DD.transom)];
    const side1 = [-3.6, 3.6], tri = [-1.06, 0, 1.06], tw = 0.9;
    for (const x of side1) holes.push(rectPts(x - WIN.w / 2, sill1, x + WIN.w / 2, sill1 + WIN.h));
    for (const x of tri) holes.push(rectPts(x - tw / 2, sill2, x + tw / 2, sill2 + WIN.h));
    for (const x of side1) holes.push(rectPts(x - WIN.w / 2, sill2, x + WIN.w / 2, sill2 + WIN.h));
    b.add("brick", slab(rectPts(-P.x, 0, P.x, P.top), holes, PD, 1.0), [0, 0, dz]);
    for (const x of side1) {
      b.at([x, sill1 + WIN.h / 2, dz], 0, () => addWindow(b, { w: WIN.w, h: WIN.h, casing: 0.05, sill: false, panes: [2, 3], depth: 0.16, frame: "frame", glass: "glass" }));
      b.at([x, sill2 + WIN.h / 2, dz], 0, () => addWindow(b, { w: WIN.w, h: WIN.h, casing: 0.05, sill: false, panes: [2, 3], depth: 0.16, frame: "frame", glass: "glass" }));
      for (const ys of [sill1, sill2]) { const pg = new THREE.PlaneGeometry(WIN.w + 0.9, WIN.h + 0.9); pg.translate(x, ys + WIN.h / 2, dz - PD - 0.55); glim[gi++ % 4].push(pg); }
    }
    for (const x of tri) {
      b.at([x, sill2 + WIN.h / 2, dz], 0, () => addWindow(b, { w: tw, h: WIN.h, casing: 0.04, sill: false, panes: [2, 3], depth: 0.16, frame: "frame", glass: "glass" }));
      const pg = new THREE.PlaneGeometry(tw + 0.9, WIN.h + 0.9); pg.translate(x, sill2 + WIN.h / 2, dz - PD - 0.55); glim[gi++ % 4].push(pg);
    }
    // stone: water table, sill courses, door surround with a cornice cap, the name panel, coping, quoins
    b.box("stone", 2 * P.x + 0.1, 0.16, 0.1, [0, S.fl1 - 0.02, dz + 0.05]);
    b.box("stone", 2 * P.x, 0.1, 0.08, [0, sill2 - 0.05, dz + 0.04]);
    for (const x of side1) b.box("stone", WIN.w + 0.3, 0.1, 0.09, [x, sill1 - 0.05, dz + 0.045]);
    const sx0 = DD.x0 - 0.36, sx1 = DD.x1 + 0.36, sy1 = DD.transom + 0.34;
    b.box("stone", 0.36, sy1 - S.fl1, 0.12, [sx0 + 0.18, (S.fl1 + sy1) / 2, dz + 0.06]).box("stone", 0.36, sy1 - S.fl1, 0.12, [sx1 - 0.18, (S.fl1 + sy1) / 2, dz + 0.06]);
    b.box("stone", sx1 - sx0, 0.34, 0.12, [0, sy1 - 0.17, dz + 0.06]);
    b.box("stone", sx1 - sx0 + 0.36, 0.14, 0.3, [0, sy1 + 0.07, dz + 0.15]);
    b.box("stone", 0.12, DD.transom - S.fl1, D + 0.02, [DD.x0 - 0.06 + 0.0, (S.fl1 + DD.transom) / 2, dz - PD / 2]);   // jamb linings
    b.box("stone", 0.12, DD.transom - S.fl1, D + 0.02, [DD.x1 + 0.06, (S.fl1 + DD.transom) / 2, dz - PD / 2]);
    b.box("stone", 5.6, 0.72, 0.1, [0, 5.07, dz + 0.05]);                                 // name panel backing
    b.box("stone", 2 * P.x + 0.2, 0.22, 0.6, [0, P.top + 0.11, dz - 0.2]);
    for (const x of [-P.x + 0.25, P.x - 0.25]) for (let y = 0.3; y < P.top - 0.3; y += 0.62) b.box("stone", 0.5 + (Math.round(y / 0.62) % 2) * 0.2, 0.3, 0.06, [x, y + 0.15, dz + 0.03]);
    // transom bar + transom sash + door frame
    b.box("doorFrame", DD.x1 - DD.x0, 0.12, 0.16, [0, DD.head + 0.06, dz - 0.25]);
    b.box("doorFrame", 0.06, DD.transom - DD.head - 0.12, 0.08, [0, (DD.head + 0.12 + DD.transom) / 2, dz - 0.25]);
    b.box("glass", DD.x1 - DD.x0, DD.transom - DD.head - 0.12, 0.01, [0, (DD.head + 0.12 + DD.transom) / 2, dz - 0.27]);
    // landing + steps (concrete), brick cheek walls with stone caps, pipe handrails
    const Ld = SCHOOL.landing;
    b.box("conc", 2 * Ld.x, S.fl1, Ld.z1 - dz, [0, S.fl1 / 2, (dz + Ld.z1) / 2], [0, 0, 0], 2.5);
    for (let k = 1; k <= Ld.n; k++) {
      const top = S.fl1 - k * Ld.rise, z0 = Ld.z1 + (k - 1) * Ld.step;
      b.box("conc", 2 * Ld.x, top, Ld.step + 0.02, [0, top / 2, z0 + Ld.step / 2 + 0.01], [0, 0, 0], 2.5);
      b.box("conc", 2 * Ld.x, 0.025, 0.04, [0, top - 0.0125, z0 + Ld.step + 0.01]);   // nosing
    }
    const zEnd = Ld.z1 + Ld.n * Ld.step;
    const cheek: Pt[] = [[dz, 0], [zEnd + 0.15, 0], [zEnd + 0.15, 0.5], [Ld.z1, S.fl1 + 0.45], [dz, S.fl1 + 0.45]];
    const cap: Pt[] = [[dz - 0.02, S.fl1 + 0.45], [Ld.z1, S.fl1 + 0.45], [zEnd + 0.2, 0.5], [zEnd + 0.2, 0.6], [Ld.z1 - 0.02, S.fl1 + 0.55], [dz - 0.02, S.fl1 + 0.55]];
    for (const sx of [-1, 1]) {
      const x0 = sx > 0 ? Ld.x : -Ld.x - 0.4;
      b.add("brick", prism(cheek, 0.4, 1.0), [x0, 0, 0], [0, -Math.PI / 2, 0]);
      b.add("stone", prism(cap, 0.48, 1.0), [x0 - 0.04, 0, 0], [0, -Math.PI / 2, 0]);
      const rx = sx * (Ld.x - 0.25), y0 = S.fl1 + 0.9, y1 = S.fl1 - Ld.n * Ld.rise + 0.9;
      b.add("rail", tube([[rx, y0, dz + 0.2], [rx, y0, Ld.z1], [rx, y1, zEnd - 0.1], [rx, y1 - 0.06, zEnd + 0.05]], 0.022, 24, 8, false));
      for (const [z, y] of [[dz + 0.25, S.fl1], [Ld.z1 - 0.05, S.fl1], [(Ld.z1 + zEnd) / 2, S.fl1 - 0.5 * Ld.n * Ld.rise], [zEnd - 0.15, S.fl1 - Ld.n * Ld.rise]] as [number, number][]) {
        const yy = z <= Ld.z1 ? y0 : y0 + ((y1 - y0) * (z - Ld.z1)) / (zEnd - 0.1 - Ld.z1);
        b.add("rail", new THREE.CylinderGeometry(0.02, 0.02, yy - y, 8), [rx, (yy + y) / 2, z]);
      }
    }
  }

  // ---- yard door: steel double door, frame, a small flat canopy on brackets, concrete stoop
  if (side === "yard") {
    const d = SCHOOL.yardDoor, y0 = S.fl1;
    b.box("doorFrame", d.w + 0.16, 0.1, 0.2, [d.x, y0 + d.h + 0.05, -0.08]);
    b.box("doorFrame", 0.08, d.h, 0.2, [d.x - d.w / 2 - 0.0, y0 + d.h / 2, -0.08]).box("doorFrame", 0.08, d.h, 0.2, [d.x + d.w / 2, y0 + d.h / 2, -0.08]);
    for (const sx of [-1, 1]) {
      b.box("steelDoor", d.w / 2 - 0.03, d.h - 0.02, 0.05, [d.x + sx * (d.w / 4), y0 + d.h / 2, -0.16]);
      b.box("glassDark", 0.3, 0.6, 0.01, [d.x + sx * (d.w / 4), y0 + 1.55, -0.13]);
      b.box("rail", 0.7, 0.04, 0.04, [d.x + sx * (d.w / 4), y0 + 1.0, -0.1]);
    }
    b.box("conc", d.w + 1.6, 0.15, 1.6, [d.x, 0.075, 0.8], [0, 0, 0], 2.5);
    b.box("canopy", d.w + 1.4, 0.12, 1.4, [d.x, y0 + d.h + 0.55, 0.7]);
    for (const sx of [-1, 1]) b.add("rail", tube([[d.x + sx * (d.w / 2 + 0.5), y0 + d.h + 0.05, 0.02], [d.x + sx * (d.w / 2 + 0.5), y0 + d.h + 0.49, 1.25]], 0.02, 2, 6, false));
    b.box("stone", 0.06, 0.06, 0.04, [d.x + d.w / 2 + 0.5, y0 + 1.6, 0.02]);
  }

  // ---- the body behind the facade: side walls, back wall, roof (no front box)
  const T = S.top, bz = SCHOOL.back, bw = SCHOOL.x1 - SCHOOL.x0;
  b.box("brick", 0.35, T, -bz, [SCHOOL.x0 + 0.175, T / 2, bz / 2], [0, 0, 0], 1.0);
  b.box("brick", 0.35, T, -bz, [SCHOOL.x1 - 0.175, T / 2, bz / 2], [0, 0, 0], 1.0);
  b.box("brick", bw, T, 0.35, [0, T / 2, bz + 0.175], [0, 0, 0], 1.0);
  b.box("roof", bw, 0.2, -bz, [0, T - 0.35, bz / 2]);
  for (const x of [SCHOOL.x0, SCHOOL.x1]) b.box("stone", 0.5, 0.18, -bz + 0.4, [x + (x < 0 ? 0.2 : -0.2), T + 0.09, bz / 2]);
  // downspouts
  for (const x of [SCHOOL.x0 + 0.5, SCHOOL.x1 - 0.5]) b.add("rail", new THREE.CylinderGeometry(0.05, 0.05, T, 8), [x, T / 2, 0.12]);

  const out: FacadeGeo = { geo: b.done(), glimpse: {} };
  for (const k of [0, 1, 2, 3]) if (glim[k].length) out.glimpse[k] = mergeList(glim[k]);
  cache.set(side, out);
  return out;
}
function mergeList(list: THREE.BufferGeometry[]) {
  const pos: number[] = [], uv: number[] = [];
  for (const g of list) {
    const n = g.index ? g.toNonIndexed() : g, P = n.getAttribute("position"), U = n.getAttribute("uv");
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); uv.push(U.getX(i), U.getY(i)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** materials of the school (brick scan, cast stone, concrete, painted wood / steel) */
export function useSchoolMats(era: 68 | 85) {
  const brick = usePBR(TX("red_brick_03", "arm", { color: era === 68 ? "#f2dcd0" : "#e6d0c4" }));
  const stone = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.5, color: "#ffffff" }));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.7 }));
  useMemo(() => { stone?.color.setRGB(1.7, 1.58, 1.38); conc?.color.setRGB(1.5, 1.47, 1.42); }, [stone, conc]);
  const plain = useMemo(() => ({
    frame: paint(era === 68 ? "#ece6d6" : "#e8e4da", 0.5),
    glass: new THREE.MeshStandardMaterial({ color: "#2a3640", roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false, envMapIntensity: 2.0 }),
    glassDark: new THREE.MeshStandardMaterial({ color: "#2e3a42", roughness: 0.06, metalness: 0.6, envMapIntensity: 1.3 }),
    doorFrame: paint(era === 68 ? "#4a3624" : "#6a6e66", 0.5),
    steelDoor: paint("#5a6e5a", 0.45, { metalness: 0.2 }),
    rail: paint("#1e2022", 0.45, { metalness: 0.4 }),
    roof: paint("#2e2c2a", 0.95),
    canopy: paint("#c8c2b4", 0.7),
  }), [era]);
  if (!brick || !stone || !conc) return null;
  return { brick, stone, conc, ...plain } as Record<string, THREE.Material>;
}

/** an oak door leaf (wired-glass upper light, kick plate, push bar); local: hinge at x = 0, leaf toward -x */
const DoorLeaf: React.FC<{ hinge: V3; open: number; w: number; h: number; mats: Record<string, THREE.Material> }> = ({ hinge, open, w, h, mats }) => {
  const g = useMemo(() => {
    const b = new Build(), st = 0.13, gy0 = 1.12, gy1 = h - 0.16;
    b.box("wood", st, h, 0.05, [-st / 2, h / 2, 0]).box("wood", st, h, 0.05, [-w + st / 2, h / 2, 0]);           // stiles
    b.box("wood", w - 2 * st, gy0, 0.05, [-w / 2, gy0 / 2, 0]).box("wood", w - 2 * st, h - gy1, 0.05, [-w / 2, (gy1 + h) / 2, 0]);
    b.box("woodDk", w - 2 * st - 0.12, gy0 - 0.38, 0.012, [-w / 2, 0.62, 0.03]).box("woodDk", w - 2 * st - 0.12, gy0 - 0.38, 0.012, [-w / 2, 0.62, -0.03]);
    b.box("woodDk", w - 2 * st, 0.025, 0.06, [-w / 2, gy0 + 0.012, 0]);
    for (let i = 1; i < 3; i++) b.box("woodDk", 0.025, gy1 - gy0, 0.03, [-st - ((w - 2 * st) * i) / 3, (gy0 + gy1) / 2, 0]);   // muntins
    b.box("glass", w - 2 * st, gy1 - gy0, 0.008, [-w / 2, (gy0 + gy1) / 2, 0]);
    b.box("brass", w - 0.12, 0.2, 0.006, [-w / 2, 0.12, 0.028]);
    b.box("brass", w - 0.3, 0.035, 0.035, [-w / 2, 1.0, 0.07]);
    return b.done();
  }, [w, h]);
  return (
    <group position={hinge} rotation-y={open}>
      {Object.entries(g).map(([k, gg]) => (k === "glass" ? <NoInk key={k}><mesh geometry={gg} material={mats.glass} /></NoInk> : <mesh key={k} geometry={gg} material={mats[k]} castShadow receiveShadow />))}
    </group>
  );
};

/** the 1968 hall behind the doors: cream walls over green dado, wood floor, a glowing ceiling globe, a bulletin board */
const Hall68: React.FC = () => {
  const S = SPECS.front, y0 = S.fl1, z0 = SCHOOL.pav.z - SCHOOL.pav.z - SCHOOL.wall, z1 = -6.5, x0 = -2.0, x1 = 2.0, H = 3.3;
  const floor = usePBR(TX("wood_floor", "arm", { repeat: [2, 3], color: "#e8d2b0" }));
  const m = useMemo(() => ({
    wall: new THREE.MeshStandardMaterial({ color: "#efe4c8", roughness: 0.9, side: THREE.BackSide }),
    dado: paint("#5e7a5c", 0.6),
    globe: glow("#fff1d0", 2.6),
    board: new THREE.MeshStandardMaterial({ map: bulletin68(), roughness: 0.85 }),
  }), []);
  if (!floor) return null;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return (
    <group>
      <mesh material={m.wall} position={[cx, y0 + H / 2, cz]}><boxGeometry args={[x1 - x0, H, z0 - z1]} /></mesh>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[cx, y0 + 0.002, cz]} receiveShadow><planeGeometry args={[x1 - x0, z0 - z1]} /></mesh>
      {[x0 + 0.01, x1 - 0.01].map((x, i) => <mesh key={i} material={m.dado} position={[x, y0 + 0.6, cz]} rotation-y={i ? -Math.PI / 2 : Math.PI / 2}><planeGeometry args={[z0 - z1, 1.2]} /></mesh>)}
      <mesh material={m.dado} position={[cx, y0 + 0.6, z1 + 0.01]}><planeGeometry args={[x1 - x0, 1.2]} /></mesh>
      <mesh material={m.board} position={[cx + 0.3, y0 + 1.75, z1 + 0.03]}><planeGeometry args={[1.6, 1.0]} /></mesh>
      <mesh material={m.globe} position={[cx, y0 + H - 0.25, -2.8]}><sphereGeometry args={[0.17, 16, 12]} /></mesh>
      <pointLight position={[cx, y0 + H - 0.5, -2.8]} color="#ffd9a0" intensity={4} distance={7} decay={2} />
    </group>
  );
};

/** glimpse materials: dim, unlit so the inside never looks brighter than the day outside */
const useGlimpseMats = (era: 68 | 85) => useMemo(() => [0, 1, 2, 3].map((s) => new THREE.MeshBasicMaterial({ map: roomGlimpse(era, s + 1), color: new THREE.Color(0.62, 0.6, 0.56), toneMapped: true })), [era]);

export type SchoolProps = { side: SchoolSide; era: 68 | 85; doorOpen?: number };
/** the school building (one side dressed); a group at the world origin, facade plane z = 0 */
export const SchoolBuilding: React.FC<SchoolProps> = ({ side, era, doorOpen = -1.75 }) => {
  const fg = facade(side);
  const mats = useSchoolMats(era);
  const gm = useGlimpseMats(era);
  const dm = useMemo(() => ({ wood: paint("#7a5232", 0.42), woodDk: paint("#5e3e24", 0.45), brass: std("#c9a35a", 0.3, 1), glass: new THREE.MeshStandardMaterial({ color: "#3a464a", roughness: 0.05, transparent: true, opacity: 0.45, depthWrite: false }) }), []);
  const sign = useMemo(() => new THREE.MeshStandardMaterial({ map: schoolSign(), roughness: 0.85 }), []);
  const target = useMemo(() => new THREE.MeshStandardMaterial({ map: wallTarget(), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), []);
  if (!mats) return null;
  const DD = SCHOOL.door, dz = SCHOOL.pav.z - 0.25, lw = (DD.x1 - DD.x0) / 2 - 0.01, lh = DD.head - SPECS.front.fl1 - 0.01;
  return (
    <group>
      {Object.entries(fg.geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} renderOrder={3} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k] ?? mats.stone} castShadow={k !== "roof"} receiveShadow />))}
      <NoInk>{Object.entries(fg.glimpse).map(([k, g]) => <mesh key={k} geometry={g} material={gm[+k]} />)}</NoInk>
      {side === "front" ? (
        <>
          <mesh material={sign} position={[0, 5.07, SCHOOL.pav.z + 0.102]}><planeGeometry args={[5.3, 0.66]} /></mesh>
          <DoorLeaf hinge={[DD.x0 + 0.01, SPECS.front.fl1, dz]} open={Math.PI} w={lw} h={lh} mats={dm} />
          <DoorLeaf hinge={[DD.x1 - 0.01, SPECS.front.fl1, dz]} open={doorOpen} w={lw} h={lh} mats={dm} />
          <Hall68 />
        </>
      ) : (
        <NoInk><mesh material={target} position={[-5.4, 1.6, 0.012]}><planeGeometry args={[1.3, 1.3]} /></mesh></NoInk>
      )}
    </group>
  );
};
