// Video 03 street: one parametrised American house (the video-01 house generalised): front-gable / side-gable /
// cape forms, full porch / portico / stoop, attached garage with a low-pitch roof, brick foundation, chimney, shutters,
// double-hung windows in REAL openings with simple lit rooms behind the glass (rooms.ts), porch light, era palette.
// Local frame: front wall plane z = 0, the house faces +z (the street), x right as seen from the street, y up.
// Geometry is merged per material and cached per (spec, era) so a shot remount costs nothing.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../../engine/assets";
import type { Era } from "../../../../gen03/timeline";
import { Build, NoInk, TX, paint, prism, slab, rectPts, Pt, V3, glow } from "./kit";
import { addWindow } from "./window";
import { HouseSpec, Pal, Win, Lot } from "./layout";
import { buildRooms, RoomOpts } from "./rooms";

export const T = 0.2;              // wall thickness
const SIDING = 2.6, ROOFT = 2.2, BRICK = 1.0, CONC = 2.5;
export const PORCH_Z = 2.45;

/** window panes per era (6-over-6 in 1962 ... single lites in 2026) */
const PANES: Record<Era, [number, number]> = { e62: [3, 2], e84: [2, 2], e02: [2, 1], e17: [1, 1], e26: [1, 1] };
const hasShutters = (era: Era) => era !== "e26";

export type HouseGeo = { geo: Record<string, THREE.BufferGeometry>; glass: Record<string, THREE.BufferGeometry> };
const cache = new Map<string, HouseGeo>();

/** the house geometry for a spec in an era (cached) */
export function houseGeo(spec: HouseSpec, era: Era, doorHole = false): HouseGeo {
  const key = JSON.stringify([spec, era, doorHole]);
  const hit = cache.get(key);
  if (hit) return hit;
  const b = new Build();
  const { w, d, floor: F, eave: E, rise: R, oh } = spec, W2 = w / 2, RIDGE = E + R;
  const panes = PANES[era];
  const twoStorey = spec.upper.length > 0;
  // ---------- front facade slab with real window openings
  const allWins: Win[] = [...spec.ground, ...spec.upper, ...(spec.attic ? [spec.attic] : [])];
  const holes: Pt[][] = allWins.map((o) => rectPts(o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2));
  // video 08: doorHole = the front door is a real, hinged door (street62/door.tsx): the facade gets a door-shaped notch
  const dx0 = spec.door - DOOR_W / 2 - DOOR_GAP, dx1 = spec.door + DOOR_W / 2 + DOOR_GAP, dy1 = F + DOOR_H;
  const notch: Pt[] = doorHole ? [[dx0, F], [dx0, dy1], [dx1, dy1], [dx1, F]] : [];
  const outline: Pt[] = spec.form === "gable" ? [[-W2, F], ...notch, [W2, F], [W2, E], [0, RIDGE], [-W2, E]] : [[-W2, F], ...notch, [W2, F], [W2, E], [-W2, E]];
  b.add("siding", slab(outline, holes, T, SIDING), [0, 0, 0]);
  // back wall, side walls
  const back: Pt[] = spec.form === "gable" ? [[-W2, F], [W2, F], [W2, E], [0, RIDGE], [-W2, E]] : rectPts(-W2, F, W2, E);
  b.add("siding", prism(back, T, SIDING), [0, 0, -d + T]);
  for (const sx of [-1, 1]) b.box("siding", T, E - F, d - 2 * T, [sx * (W2 - T / 2), (F + E) / 2, -d / 2], [0, 0, 0], SIDING);
  if (spec.form !== "gable") {
    // gable triangles on the side walls (polygon in (depth, y), rotated to the yz plane)
    const tri: Pt[] = [[0, E], [d, E], [d / 2, RIDGE]];
    b.add("siding", prism(tri, T, SIDING), [W2, 0, 0], [0, Math.PI / 2, 0]);
    b.add("siding", prism(tri, T, SIDING), [-W2 + T, 0, 0], [0, Math.PI / 2, 0]);
  }
  // foundation
  b.box("brick", w + 0.1, F, d + 0.1, [0, F / 2, -d / 2], [0, 0, 0], BRICK);
  if (spec.wainscot) {
    const top = F + 0.62, dx = spec.door;
    for (const [x0, x1] of [[-W2 - 0.05, dx - 0.62], [dx + 0.62, W2 + 0.05]] as [number, number][]) b.box("brick", x1 - x0, top - F, 0.1, [(x0 + x1) / 2, (top + F) / 2, 0.05], [0, 0, 0], BRICK);
    b.box("trim", w + 0.12, 0.06, 0.14, [0, top + 0.02, 0.07]);
  }
  // trim: corner boards, frieze, belly band
  for (const sx of [-1, 1]) b.box("trim", 0.15, E - F, 0.15, [sx * (W2 - 0.06), (F + E) / 2, -0.06 + 0.035]);
  for (const sx of [-1, 1]) b.box("trim", 0.15, E - F, 0.15, [sx * (W2 - 0.06), (F + E) / 2, -d + 0.06 - 0.035]);
  if (spec.form === "gable") b.box("trim", w + 0.12, 0.24, 0.08, [0, E + 0.02, 0.04]);
  if (twoStorey) b.box("trim", w + 0.06, 0.2, 0.06, [0, F + 3.1, 0.03]);
  // ---------- roof
  if (spec.form === "gable") roofAlongZ(b, W2, d, E, R, oh);
  else roofAlongX(b, w, d, E, R, oh, 0.32);
  if (spec.dormers) for (const x of spec.dormers) dormer(b, x, d, E, R, panes, era);
  if (spec.chimney) {
    const [cx, cz] = spec.chimney, top = RIDGE + 1.1;
    b.box("brick", 0.95, top - (E - 1.2), 0.75, [cx, (top + E - 1.2) / 2, cz], [0, 0, 0], BRICK);
    b.box("trim", 1.1, 0.12, 0.9, [cx, top + 0.06, cz]);
  }
  // ---------- windows
  const sh = hasShutters(era);
  for (const o of allWins) {
    const pn = o.panes ?? (o.room === "attic" ? [3, 1] as [number, number] : panes);
    b.at([o.x, o.y, 0], 0, () => addWindow(b, { w: o.w, h: o.h, shutters: sh && !!o.shutters, panes: o.mullion && era !== "e26" ? [Math.max(1, pn[0] - 1), pn[1]] : pn, mullion: o.mullion, sill: o.room !== "attic" }));
  }
  // ---------- door
  frontDoor(b, spec.door, F, era, doorHole);
  // ---------- porch
  if (spec.porch === "full") fullPorch(b, w, F, spec.door, era, doorHole);
  else if (spec.porch === "portico") portico(b, spec.door, F);
  else stoop(b, spec.door, F, spec.form === "cape");
  // ---------- garage
  if (spec.garage) garage(b, spec, era);
  const all = b.done();
  const glass: Record<string, THREE.BufferGeometry> = {};
  for (const k of ["glass", "glassDark", "lamp"]) if (all[k]) { glass[k] = all[k]; delete all[k]; }
  const out = { geo: all, glass };
  cache.set(key, out);
  return out;
}

// ---------------------------------------------------------------- roofs
/** front-gable roof (ridge along z), the video-01 roof */
function roofAlongZ(b: Build, W2: number, D: number, E: number, R: number, OH: number) {
  const RIDGE = E + R, a = Math.atan2(R, W2), hyp = Math.hypot(W2, R), t = 0.16, s0 = -0.14, s1 = hyp + OH, L = s1 - s0, sc = (s0 + s1) / 2;
  const RZ0 = 0.42, RZ1 = -D - 0.42, RD = RZ0 - RZ1, RZC = (RZ0 + RZ1) / 2;
  for (const sd of [-1, 1]) {
    const cx = sd * (sc * Math.cos(a) + Math.sin(a) * t / 2), cy = RIDGE - sc * Math.sin(a) + Math.cos(a) * t / 2;
    b.box("roof", L, t, RD, [cx, cy, RZC], [0, 0, -sd * a], ROOFT, { swapY: true });
    for (const fz of [RZ0 + 0.02, RZ1 - 0.02]) {
      const fx = sd * (sc * Math.cos(a) + Math.sin(a) * (t / 2 - 0.06)), fy = RIDGE - sc * Math.sin(a) + Math.cos(a) * (t / 2 - 0.06);
      b.box("trim", L, t + 0.14, 0.05, [fx, fy, fz], [0, 0, -sd * a]);
    }
    const ex = sd * (s1 * Math.cos(a) + 0.04), ey = RIDGE - s1 * Math.sin(a) - 0.02;
    b.box("gutter", 0.12, 0.13, RD + 0.06, [ex, ey, RZC]);
  }
  b.box("roof", 0.3, 0.12, RD + 0.02, [0, RIDGE + t / Math.cos(a) - 0.02, RZC], [0, 0, 0], ROOFT, { swapY: true });
}
/** side-gable roof (ridge along x) over a w x d body from z = 0 back to z = -d; `ohG` = overhang at the gable ends.
 *  Also used for the garage (zFront offset). */
function roofAlongX(b: Build, w: number, d: number, E: number, R: number, OH: number, ohG: number, x0 = 0, zFront = 0, rakes: [boolean, boolean] = [true, true]) {
  const RIDGE = E + R, hd = d / 2, a = Math.atan2(R, hd), hyp = Math.hypot(hd, R), t = 0.16, s0 = -0.14, s1 = hyp + OH, L = s1 - s0, sc = (s0 + s1) / 2;
  const zc = zFront - hd, RW = w + ohG * 2;
  for (const sd of [-1, 1]) {
    const cz = zc + sd * (sc * Math.cos(a) + Math.sin(a) * t / 2), cy = RIDGE - sc * Math.sin(a) + Math.cos(a) * t / 2;
    b.box("roof", RW, t, L, [x0, cy, cz], [sd * a, 0, 0], ROOFT);
    // rake boards at the gable ends
    for (const [i, fx] of [x0 - RW / 2 - 0.02, x0 + RW / 2 + 0.02].entries()) {
      if (!rakes[i]) continue;
      const fz = zc + sd * (sc * Math.cos(a) + Math.sin(a) * (t / 2 - 0.06)), fy = RIDGE - sc * Math.sin(a) + Math.cos(a) * (t / 2 - 0.06);
      b.box("trim", 0.05, t + 0.14, L, [fx, fy, fz], [sd * a, 0, 0]);
    }
    // gutter along the eave
    const ez = zc + sd * (s1 * Math.cos(a) + 0.04), ey = RIDGE - s1 * Math.sin(a) - 0.02;
    b.box("gutter", RW + 0.06, 0.13, 0.12, [x0, ey, ez]);
    // fascia under the eave edge (soffit line)
    b.box("trim", RW, 0.18, 0.04, [x0, ey - 0.02, ez - sd * 0.07]);
  }
  b.box("roof", RW + 0.02, 0.12, 0.3, [x0, RIDGE + t / Math.cos(a) - 0.02, zc], [0, 0, 0], ROOFT);
}
/** gable dormer on the front slope of a side-gable roof (cape) */
function dormer(b: Build, x: number, d: number, E: number, R: number, panes: [number, number], era: Era) {
  const slope = R / (d / 2), zf = -0.95, roofY = (z: number) => E + (-z) * slope;
  const dw = 1.55, y0 = roofY(zf) - 0.25, y1 = y0 + 1.55, zb = -(y1 + 0.2 - E) / slope;
  b.box("siding", dw, y1 - y0, zf - zb, [x, (y0 + y1) / 2, (zf + zb) / 2], [0, 0, 0], SIDING);
  const tri: Pt[] = [[-dw / 2, 0], [dw / 2, 0], [0, 0.62]];
  b.add("siding", prism(tri, 0.15, SIDING), [x, y1, zf]);
  const a = Math.atan2(0.62, dw / 2), hyp = Math.hypot(dw / 2, 0.62) + 0.18;
  for (const sd of [-1, 1]) {
    b.box("roof", hyp, 0.1, zf - zb + 0.35, [x + sd * (hyp / 2 - 0.12) * Math.cos(a), y1 + 0.62 - (hyp / 2 - 0.12) * Math.sin(a) + 0.07, (zf + zb) / 2 + 0.1], [0, 0, -sd * a], ROOFT, { swapY: true });
  }
  b.box("trim", dw + 0.1, 0.16, 0.06, [x, y1 + 0.02, zf + 0.03]);
  for (const sx of [-1, 1]) b.box("trim", 0.1, y1 - y0, 0.1, [x + sx * (dw / 2 - 0.04), (y0 + y1) / 2, zf - 0.02]);
  b.at([x, (y0 + y1) / 2 + 0.08, zf], 0, () => addWindow(b, { w: 0.8, h: 1.0, panes: era === "e26" || era === "e17" ? [1, 1] : [2, 1], glass: "glassDark", depth: 0.04, sill: true }));
}

// ---------------------------------------------------------------- door, porches
export const DOOR_W = 0.95, DOOR_H = 2.1, DOOR_GAP = 0.03;   // DOOR_GAP: the opening is 3 cm wider each side (hidden behind the casing)
function frontDoor(b: Build, x: number, F: number, era: Era, doorHole = false) {
  const DH = DOOR_H, DW = DOOR_W, dy = F + DH / 2;
  b.at([x, 0, 0], 0, () => {
    b.box("trim", 0.14, DH + 0.14, 0.05, [-(DW / 2 + 0.07), dy + 0.07, 0.025]).box("trim", 0.14, DH + 0.14, 0.05, [DW / 2 + 0.07, dy + 0.07, 0.025]);
    b.box("trim", DW + 0.4, 0.2, 0.07, [0, F + DH + 0.2, 0.035]).box("trim", DW + 0.5, 0.04, 0.1, [0, F + DH + 0.31, 0.05]);
    if (doorHole) {
      // the leaf is a separate hinged mesh (street62/door.tsx)
    } else b.box("door", DW, DH, 0.05, [0, dy, 0.02]);
    if (doorHole) { /* hardware lives on the leaf */ } else if (era === "e26") {
      // modern: one tall glass strip, horizontal grooves
      b.box("glassDark", 0.18, 1.6, 0.012, [-0.25, F + 1.1, 0.048]);
      for (const py of [0.5, 1.0, 1.5]) b.box("door", 0.5, 0.02, 0.01, [0.12, F + py, 0.05]);
      b.box("black", 0.03, 0.55, 0.04, [0.36, F + 1.05, 0.07]);
    } else {
      for (const px of [-0.21, 0.21]) for (const py of [0.3, 0.8]) b.box("door", 0.3, py < 0.5 ? 0.5 : 0.42, 0.02, [px, F + py + 0.05, 0.05]);
      b.box("glassDark", 0.6, 0.48, 0.012, [0, F + 1.62, 0.048]);
      b.box("trim", 0.62, 0.025, 0.02, [0, F + 1.62, 0.056]).box("trim", 0.025, 0.5, 0.02, [0, F + 1.62, 0.056]);
      b.box("door", 0.68, 0.04, 0.03, [0, F + 1.36, 0.05]).box("door", 0.68, 0.04, 0.03, [0, F + 1.88, 0.05]);
      b.box("brass", 0.05, 0.14, 0.012, [0.36, F + 0.98, 0.052]).box("brass", 0.05, 0.05, 0.05, [0.36, F + 0.98, 0.075]);
    }
    // porch light (sconce) right of the door: era shapes
    const sx = 0.82, sy = F + 1.85;
    if (era === "e62") { b.box("black", 0.12, 0.03, 0.1, [sx, sy + 0.17, 0.06]); b.box("lamp", 0.13, 0.22, 0.13, [sx, sy + 0.04, 0.09]); b.box("black", 0.05, 0.05, 0.06, [sx, sy - 0.1, 0.05]); }
    else if (era === "e26") { b.box("black", 0.09, 0.34, 0.09, [sx, sy, 0.05]); b.box("lamp", 0.05, 0.03, 0.05, [sx, sy - 0.18, 0.06]); }
    else { b.box("black", 0.14, 0.04, 0.12, [sx, sy + 0.16, 0.06]).box("black", 0.16, 0.035, 0.14, [sx, sy - 0.15, 0.07]); b.box("lamp", 0.11, 0.26, 0.1, [sx, sy, 0.07]); }
  });
}

function steps(b: Build, x: number, F: number, z0: number, wdt: number, key = "brick", tile = BRICK) {
  const n = Math.max(1, Math.round(F / 0.19)), r = F / n;
  for (let i = 0; i < n; i++) { const hgt = F - r * (i + 1) + r; b.box(key, wdt, hgt, 0.3, [x, hgt / 2, z0 + 0.15 + i * 0.3], [0, 0, 0], tile); }
  return z0 + n * 0.3;
}
/** full-width porch: deck, brick skirt, columns, shed roof, beadboard ceiling, railings, steps (the video-01 porch) */
function fullPorch(b: Build, w: number, F: number, door: number, _era: Era, bare = false) {
  const W2 = w / 2, PZ = PORCH_Z;
  b.box("deck", w + 0.1, 0.12, PZ, [0, F - 0.06, PZ / 2], [0, 0, 0], SIDING, { swapY: true });
  b.box("brick", w + 0.1, F - 0.12, 0.1, [0, (F - 0.12) / 2, PZ - 0.06], [0, 0, 0], BRICK);
  for (const sx of [-1, 1]) b.box("brick", 0.1, F - 0.12, PZ, [sx * W2, (F - 0.12) / 2, PZ / 2], [0, 0, 0], BRICK);
  steps(b, door, F, PZ, 2.0);
  const CZ = PZ - 0.15, CT = F + 2.26;
  const cols = [-W2 + 0.2, door - 1.25, door + 1.25, W2 - 0.2];
  for (const [ci, x] of cols.entries()) {
    if (bare && ci === 1) continue;     // video 08 porch shot: the left-of-door column + its railing are left out (the camera looks through)
    b.box("trim", 0.19, CT - F - 0.12, 0.19, [x, (F + 0.06 + CT - 0.06) / 2, CZ]);
    b.box("trim", 0.27, 0.08, 0.27, [x, F + 0.04, CZ]).box("trim", 0.27, 0.08, 0.27, [x, CT - 0.04, CZ]);
  }
  b.box("trim", w - 0.1, 0.22, 0.22, [0, CT + 0.11, CZ]);
  const pr0 = F + 3.02, pr1 = F + 2.68, pz1 = PZ + 0.25, pb = Math.atan2(pr0 - pr1, pz1), pl = Math.hypot(pz1 + 0.05, pr0 - pr1);
  b.box("roof", w + 0.4, 0.1, pl, [0, (pr0 + pr1) / 2 + 0.02, pz1 / 2 - 0.02], [pb, 0, 0], ROOFT);
  b.box("trim", w + 0.42, 0.3, 0.07, [0, pr1 - 0.1, pz1 + 0.02]);
  for (const sx of [-1, 1]) b.box("trim", 0.06, 0.24, pz1, [sx * (W2 + 0.2), (pr0 + pr1) / 2 - 0.1, pz1 / 2], [pb, 0, 0]);
  b.box("ceiling", w + 0.3, 0.02, pz1, [0, CT + 0.24, pz1 / 2]);
  const rail = (x0: number, x1: number, z: number, alongZ = false) => {
    const len = Math.abs(x1 - x0), mid = (x0 + x1) / 2, at = (p: number, y: number): V3 => (alongZ ? [z, y, p] : [p, y, z]);
    const rot: V3 = alongZ ? [0, Math.PI / 2, 0] : [0, 0, 0];
    b.box("trim", len, 0.06, 0.1, at(mid, F + 0.9), rot).box("trim", len, 0.05, 0.07, at(mid, F + 0.12), rot);
    const n = Math.floor(len / 0.13);
    for (let i = 1; i < n; i++) b.box("trim", 0.042, 0.74, 0.042, at(Math.min(x0, x1) + (len * i) / n, F + 0.51));
  };
  if (!bare) rail(cols[0] + 0.1, cols[1] - 0.1, CZ);
  rail(cols[2] + 0.1, cols[3] - 0.1, CZ);
  rail(0.15, CZ - 0.1, -W2 + 0.2, true); rail(0.15, CZ - 0.1, W2 - 0.2, true);
}
/** colonial portico: small deck, two columns, a pediment roof over the door */
function portico(b: Build, x: number, F: number) {
  const PW = 2.8, PD = 1.7;
  b.box("deck", PW, 0.1, PD, [x, F - 0.05, PD / 2], [0, 0, 0], SIDING, { swapY: true });
  b.box("brick", PW, F - 0.1, PD, [x, (F - 0.1) / 2, PD / 2], [0, 0, 0], BRICK);
  steps(b, x, F, PD, 1.8);
  const CT = F + 2.45;
  for (const sx of [-1, 1]) {
    b.box("trim", 0.2, CT - F, 0.2, [x + sx * 1.2, (F + CT) / 2, PD - 0.2]);
    b.box("trim", 0.28, 0.08, 0.28, [x + sx * 1.2, F + 0.04, PD - 0.2]).box("trim", 0.28, 0.08, 0.28, [x + sx * 1.2, CT - 0.04, PD - 0.2]);
  }
  b.box("trim", PW + 0.1, 0.24, PD + 0.1, [x, CT + 0.12, PD / 2]);
  const rr = 0.75, hw = PW / 2 + 0.2, a = Math.atan2(rr, hw), L = Math.hypot(hw, rr) + 0.1;
  b.add("trim", prism([[-hw, 0], [hw, 0], [0, rr]], 0.12, 1), [x, CT + 0.24, PD + 0.12]);
  for (const sd of [-1, 1]) b.box("roof", L, 0.08, PD + 0.3, [x + sd * (L / 2 - 0.05) * Math.cos(a), CT + 0.24 + rr - (L / 2 - 0.05) * Math.sin(a) + 0.05, PD / 2 + 0.05], [0, 0, -sd * a], ROOFT, { swapY: true });
  b.box("ceiling", PW, 0.02, PD, [x, CT + 0.005, PD / 2]);
}
/** concrete stoop with an iron rail and a small hood over the door */
function stoop(b: Build, x: number, F: number, hood: boolean) {
  const SW = 1.9, SD = 1.3;
  b.box("conc", SW, F, SD, [x, F / 2, SD / 2], [0, 0, 0], CONC);
  const z1 = steps(b, x, F, SD, 1.5, "conc", CONC);
  for (const sx of [-1, 1]) {
    const rx = x + sx * 0.82;
    b.box("black", 0.03, 0.9, 0.03, [rx, F + 0.45, SD - 0.05]).box("black", 0.03, 0.9, 0.03, [rx, 0.45 + 0.05, z1 - 0.1]);
    const rise = F, run = z1 - 0.1 - (SD - 0.05), rl = Math.hypot(rise, run);
    b.box("black", 0.035, 0.035, rl, [rx, F + 0.9 - rise / 2 + 0.0, (SD - 0.05 + z1 - 0.1) / 2], [Math.atan2(rise, run), 0, 0]);
    b.box("black", 0.035, 0.035, SD - 0.05, [rx, F + 0.9, (SD - 0.05) / 2]);
  }
  if (hood) {
    const hy = F + 2.5;
    b.add("trim", prism([[-0.75, 0], [0.75, 0], [0, 0.45]], 0.08, 1), [x, hy, 0.85]);
    for (const sd of [-1, 1]) b.box("roof", 0.92, 0.07, 0.95, [x + sd * 0.4, hy + 0.24, 0.42], [0, 0, -sd * 0.54], ROOFT, { swapY: true });
  } else {
    b.box("roof", 1.9, 0.08, 1.0, [x, F + 2.55, 0.5], [0.18, 0, 0], ROOFT);
    for (const sx of [-1, 1]) b.box("trim", 0.06, 0.3, 0.6, [x + sx * 0.85, F + 2.35, 0.3]);
  }
}

// ---------------------------------------------------------------- garage
function garage(b: Build, spec: HouseSpec, era: Era) {
  const g = spec.garage!, s = g.side, W2 = spec.w / 2;
  const gx0 = s * W2, gx1 = s * (W2 + g.w), gxc = (gx0 + gx1) / 2, zf = -g.setback, zb = zf - g.d, E = g.eave;
  const DW = 4.9, DH = 2.15;
  // front wall with the door opening, outer side wall, back wall, gable triangle on the outer side
  const outline = rectPts(-g.w / 2, 0.05, g.w / 2, E);
  const hole = rectPts(-DW / 2, 0.05, DW / 2, DH + 0.05);
  // the opening reaches the ground: a U-shaped slab (outline minus the door) built as three boxes
  b.box("siding", (g.w - DW) / 2, E - 0.05, T, [gxc - (DW / 2 + (g.w - DW) / 4), (E + 0.05) / 2, zf - T / 2], [0, 0, 0], SIDING);
  b.box("siding", (g.w - DW) / 2, E - 0.05, T, [gxc + (DW / 2 + (g.w - DW) / 4), (E + 0.05) / 2, zf - T / 2], [0, 0, 0], SIDING);
  b.box("siding", DW, E - DH - 0.05, T, [gxc, (E + DH + 0.05) / 2, zf - T / 2], [0, 0, 0], SIDING);
  void outline; void hole;
  b.box("siding", T, E - 0.05, g.d - T, [gx1 - s * T / 2, (E + 0.05) / 2, zf - T - (g.d - T) / 2], [0, 0, 0], SIDING);
  b.box("siding", g.w, E - 0.05, T, [gxc, (E + 0.05) / 2, zb + T / 2], [0, 0, 0], SIDING);
  b.box("conc", g.w + 0.1, 0.12, g.d + 0.1, [gxc, 0.0, (zf + zb) / 2], [0, 0, 0], CONC);
  const tri: Pt[] = [[0, E], [g.d, E], [g.d / 2, E + g.rise]];
  b.add("siding", prism(tri, T, SIDING), [s > 0 ? gx1 : gx1 + T, 0, zf], [0, Math.PI / 2, 0]);
  // corner boards + door casing
  b.box("trim", 0.15, E - 0.05, 0.15, [gx1 - s * 0.06, (E + 0.05) / 2, zf + 0.04]);
  b.box("trim", 0.14, DH + 0.1, 0.06, [gxc - DW / 2 - 0.07, (DH + 0.1) / 2, zf + 0.03]).box("trim", 0.14, DH + 0.1, 0.06, [gxc + DW / 2 + 0.07, (DH + 0.1) / 2, zf + 0.03]);
  b.box("trim", DW + 0.28, 0.16, 0.06, [gxc, DH + 0.13, zf + 0.03]);
  // sectional door, recessed: 4 sections with raised panels (2026: flush with a window row)
  const dz = zf - 0.12, secH = DH / 4;
  b.box("garageDoor", DW, DH, 0.05, [gxc, DH / 2 + 0.05, dz]);
  for (let r = 0; r < 4; r++) {
    const y = 0.05 + secH * (r + 0.5);
    b.box("garageDoor", DW, 0.015, 0.06, [gxc, 0.05 + secH * r, dz + 0.01]);
    if (era === "e26" && r === 3) { for (let c = 0; c < 4; c++) b.box("glassDark", DW / 4 - 0.16, secH - 0.16, 0.012, [gxc - DW / 2 + DW / 8 + (c * DW) / 4, y, dz + 0.03]); continue; }
    if (era === "e26" || era === "e17") { b.box("garageDoor", DW - 0.1, 0.012, 0.035, [gxc, y, dz + 0.03]); continue; }
    const n = 8;
    for (let c = 0; c < n; c++) b.box("garageDoor", DW / n - 0.12, secH - 0.16, 0.035, [gxc - DW / 2 + DW / (2 * n) + (c * DW) / n, y, dz + 0.035]);
  }
  // roof: low-pitch side gable, the front eave is where the kids sit
  roofAlongX(b, g.w, g.d, E, g.rise, 0.35, 0.28, gxc + s * 0.14, zf, s > 0 ? [false, true] : [true, false]);
  // garage sconces
  for (const sx of [-1, 1]) { const lx = gxc + sx * (DW / 2 + 0.38); b.box("black", 0.12, 0.03, 0.1, [lx, DH + 0.12, zf + 0.06]); b.box("lamp", 0.1, 0.18, 0.1, [lx, DH, zf + 0.09]); }
}

/** garage marks in house-local coordinates: the roof front edge (y, z) and the door centre */
export function garageInfo(spec: HouseSpec) {
  const g = spec.garage; if (!g) return null;
  const s = g.side, W2 = spec.w / 2, gxc = s * (W2 + g.w / 2), zf = -g.setback;
  const hd = g.d / 2, a = Math.atan2(g.rise, hd), s1 = Math.hypot(hd, g.rise) + 0.35;
  const edgeZ = zf - hd + s1 * Math.cos(a), edgeY = g.eave + g.rise - s1 * Math.sin(a) + 0.16 / Math.cos(a);
  return { x0: s > 0 ? W2 : -W2 - g.w, x1: s > 0 ? W2 + g.w : -W2, xc: gxc, zf, edgeY, edgeZ, slope: a, doorW: 4.9 };
}

// ---------------------------------------------------------------- materials (one set per house palette)
export type HouseMats = Record<string, THREE.Material>;
export function useHouseMats(pal: Pal, era: Era): HouseMats | null {
  const siding = usePBR(TX("woodsiding008", "paint", { color: pal.siding, roughnessValue: era === "e02" || era === "e17" ? 0.7 : 0.85, normalScale: 1.2 }));
  const roof = usePBR(TX("roofingtiles013a", "rough", { color: pal.roof, normalScale: 1.3 }));
  const deck = usePBR(TX("woodsiding008", "paint", { color: era === "e26" ? "#6d6660" : "#8e949a", roughnessValue: 0.8, normalScale: 0.8 }));
  const brick = usePBR(TX("red_brick_03", "arm"));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  const plain = useMemo(() => {
    const trim = paint(pal.trim, 0.55, { envMapIntensity: 0.55 });
    return {
      trim, frame: pal.frame === pal.trim ? trim : paint(pal.frame, 0.45),
      door: paint(pal.door, 0.38), shutter: paint(pal.shutter, 0.5),
      gutter: paint(era === "e26" ? "#1d1e20" : pal.trim, 0.5),
      garageDoor: paint(era === "e84" ? "#e9dcc4" : era === "e26" ? "#2a2b2e" : "#f1eee6", 0.55),
      brass: new THREE.MeshStandardMaterial({ color: "#c9a35a", roughness: 0.3, metalness: 1 }),
      black: paint("#1e1f22", 0.45, { metalness: 0.3 }),
      ceiling: paint(era === "e62" ? "#bfe0e4" : "#ece8de", 0.8),
    };
  }, [pal.trim, pal.frame, pal.door, pal.shutter, era]);
  useMemo(() => conc?.color.setRGB(1.6, 1.56, 1.5), [conc]);
  if (!siding || !roof || !deck || !brick || !conc) return null;
  return { siding, roof, deck, brick, conc, ...plain };
}

/** shared glass materials: see-through (rooms behind) and dark reflective (no room) */
export const GLASS = {
  see: new THREE.MeshStandardMaterial({ color: "#24303a", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 2.2 }),
  dark: new THREE.MeshStandardMaterial({ color: "#3a4650", roughness: 0.05, metalness: 0.7, envMapIntensity: 1.4 }),
};

// ---------------------------------------------------------------- the house component
export type HouseProps = {
  lot: Lot; era: Era; pal: Pal; mats: HouseMats;
  porch: number;          // porch light 0..1
  rooms: RoomOpts;        // interior light per window
  doorHole?: boolean;     // video 08: real door opening (see street62/door.tsx)
};
/** one house in house-local coordinates (wrap in a group at its lot frame) */
export const House: React.FC<HouseProps> = ({ lot, era, mats, porch, rooms, doorHole }) => {
  const hg = houseGeo(lot.spec, era, !!doorHole);
  const roomGeo = useMemo(() => buildRooms(lot.spec, era, doorHole ? { ...rooms, hall: true } : rooms), [lot.spec, era, doorHole, JSON.stringify(rooms)]); // eslint-disable-line react-hooks/exhaustive-deps
  const lampMat = useMemo(() => glow("#ffcf8a", 1), []);
  lampMat.emissiveIntensity = 0.15 + porch * 5.5;
  return (
    <group>
      {Object.entries(hg.geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k] ?? mats.trim} castShadow={k !== "ceiling"} receiveShadow />)}
      {hg.glass.glassDark ? <mesh geometry={hg.glass.glassDark} material={GLASS.dark} receiveShadow /> : null}
      {hg.glass.lamp ? <mesh geometry={hg.glass.lamp} material={lampMat} /> : null}
      <NoInk>{hg.glass.glass ? <mesh geometry={hg.glass.glass} material={GLASS.see} renderOrder={3} /> : null}</NoInk>
      <mesh geometry={roomGeo.shell} material={roomGeo.mat} />
      {roomGeo.glowGeo ? <mesh geometry={roomGeo.glowGeo} material={roomGeo.mat} /> : null}
    </group>
  );
};
