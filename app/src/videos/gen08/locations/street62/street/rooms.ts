// Simple lit rooms behind the street houses' front windows (seen through real openings): per window a room cell
// (back wall, side walls, floor, ceiling; no front face) with a few pieces of furniture, a lamp, curtains or a blind.
// Light is BAKED into vertex colours (a lamp falloff + Lambert on the cell's inner faces), drawn with one unlit
// material: a warm interior at dusk without any real light per window. Lamp shades / screens / LED strips are a glow
// geometry (values > 2 bloom). House-local coordinates (front wall z = 0, facing +z).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Era } from "../../../../gen03/timeline";
import type { HouseSpec, Win, RoomKind } from "./layout";
import { hash } from "./kit";

const T = 0.2;
export type RoomOpts = {
  lit: number[];        // per front window (ground, upper, attic order) 0 = lamp off .. 1 = on
  dim: number;          // daylight / sky level inside an unlit room (sunset ~0.35, dusk ~0.1)
  seed: number;
  hall?: boolean;       // video 08: the front door is real -> the ground rooms stop 1 m left / right of the door (the hall is door.tsx)
  kidSeat?: boolean;    // the boy's room (hero upstairs-left): window seat, desk monitor, LED strip (2026)
};
export type RoomGeo = { shell: THREE.BufferGeometry; glowGeo: THREE.BufferGeometry | null; mat: THREE.Material };
type Cell = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; win: Win; idx: number };

export const ROOM_MAT = new THREE.MeshBasicMaterial({ vertexColors: true });
const cache = new Map<string, RoomGeo>();

/** the kid's window seat, house-local: seat surface point (centre) for a SeatedCard and the spot beside it */
export function kidSeatInfo(spec: HouseSpec) {
  const w = spec.upper.find((o) => o.room === "kid");
  if (!w) return null;
  const { y0 } = floorY(spec, true), sill = w.y - w.h / 2, top = Math.min(sill - 0.1, y0 + 0.52);
  return { seat: [w.x - 0.22, top, -T - 0.3] as [number, number, number], side: [w.x + 0.45, top, -T - 0.3] as [number, number, number], glass: [w.x, w.y, -0.09] as [number, number, number], win: w };
}

function floorY(spec: HouseSpec, upper: boolean) {
  if (!upper) return { y0: spec.floor + 0.012, y1: Math.min(spec.floor + 2.65, spec.eave - 0.1) };
  return { y0: spec.floor + 2.85, y1: spec.eave - 0.1 };
}

function cellsOf(spec: HouseSpec, hall = false): Cell[] {
  const out: Cell[] = [];
  const W2 = spec.w / 2;
  let idx = 0;
  const floorCells = (wins: Win[], upper: boolean, depth: number) => {
    const ws = [...wins].map((w) => ({ w, i: idx++ })).sort((a, b) => a.w.x - b.w.x);
    const { y0, y1 } = floorY(spec, upper);
    const bounds = [-W2 + T + 0.012];   // off the side walls' inner faces (no coplanar faces)
    for (let k = 1; k < ws.length; k++) bounds.push((ws[k - 1].w.x + ws[k].w.x) / 2);
    bounds.push(W2 - T - 0.012);
    if (hall && !upper && ws.length === 2) { bounds[1] = spec.door - 1.0; bounds.splice(2, 0, spec.door + 1.0); }
    ws.forEach((o, k) => { const kk = hall && !upper && ws.length === 2 ? k * 2 : k; out.push({ x0: bounds[kk], x1: bounds[kk + 1], y0, y1, z0: -T, z1: -T - depth, win: o.w, idx: o.i }); });
  };
  floorCells(spec.ground, false, Math.min(3.4, spec.d - 2 * T - 0.4));
  floorCells(spec.upper, true, Math.min(3.1, spec.d - 2 * T - 0.4));
  if (spec.attic) {
    const a = spec.attic;
    out.push({ x0: a.x - 1.1, x1: a.x + 1.1, y0: spec.eave + 0.1, y1: Math.min(a.y + a.h / 2 + 0.6, spec.eave + spec.rise - 0.9), z0: -T, z1: -T - 2.4, win: a, idx: idx++ });
  }
  return out;
}

// ---------------------------------------------------------------- palettes
const WALLS: Record<Era, string[]> = {
  e62: ["#e8d7b4", "#cfe0d2", "#efd0c8", "#e6dfb8", "#d6dfe6"],
  e84: ["#d8c09a", "#c9b48c", "#e2cfa6", "#b9a27a", "#d9c7a8"],
  e02: ["#e9dcc0", "#d9c9a5", "#c9d2c0", "#efe4cc", "#d8cdb8"],
  e17: ["#e2dfd8", "#d4d2cc", "#c8ccc8", "#e8e4da", "#cfc8bc"],
  e26: ["#ecebe6", "#dcd8cf", "#c9cfc6", "#e6e2d8", "#d2d6d8"],
};
const FLOORS: Record<Era, string> = { e62: "#7a5636", e84: "#8a6a3e", e02: "#9a7a52", e17: "#6e5a48", e26: "#b39a7c" };
const CURTAIN: Record<Era, string[]> = {
  e62: ["#d9c79a", "#e8d8b0", "#c9a888"], e84: ["#c89a60", "#b58a58", "#d8b888"], e02: ["#e6dcc8", "#c8b89a", "#8a3a3a"],
  e17: ["#dedbd4", "#c8c4bc", "#9aa0a6"], e26: ["#f0ede6", "#e2ded6", "#d8d4cc"],
};
const LAMP = new THREE.Color("#ffc887"), WARM = new THREE.Color("#ffd9a8");

// ---------------------------------------------------------------- builder
type Piece = { g: THREE.BufferGeometry; c: THREE.Color; glow?: boolean; emit?: number };
const plane = (w: number, h: number, sw: number, sh: number) => new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(sw)), Math.max(1, Math.round(sh)));
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => at(new THREE.BoxGeometry(w, h, d), x, y, z);

export function buildRooms(spec: HouseSpec, era: Era, o: RoomOpts): RoomGeo {
  const key = JSON.stringify([spec, era, o]);
  const hit = cache.get(key);
  if (hit) return hit;
  const pieces: Piece[] = [];
  const lamps: { p: THREE.Vector3; k: number; c: THREE.Color }[] = [];
  const amb: { cell: Cell; level: number }[] = [];
  const cells = cellsOf(spec, !!o.hall);
  for (const cell of cells) {
    const { x0, x1, y0, y1, z0, z1, win } = cell;
    const lit = o.lit[cell.idx] ?? 0, r = (n: number) => hash(o.seed * 7 + cell.idx * 13 + n, 3);
    const kind: RoomKind = win.room ?? "living";
    const cw = x1 - x0, ch = y1 - y0, cd = z0 - z1, xc = (x0 + x1) / 2, yc = (y0 + y1) / 2, zc = (z0 + z1) / 2;
    const wall = new THREE.Color(WALLS[era][Math.floor(r(1) * 5)]);
    const kidHere = kind === "kid" && o.kidSeat;
    if (kidHere && era === "e26") wall.set("#c9cde6");
    if (kind === "attic") wall.set("#8a7258");
    // shell: back, floor, ceiling, left, right (inward normals)
    pieces.push({ g: at(plane(cw, ch, cw * 2, ch * 2), xc, yc, z1), c: wall });
    pieces.push({ g: at(plane(cw, cd, cw * 2, cd * 2), xc, y0, zc, -Math.PI / 2), c: new THREE.Color(kind === "attic" ? "#6a5640" : FLOORS[era]) });
    pieces.push({ g: at(plane(cw, cd, cw * 2, cd * 2), xc, y1, zc, Math.PI / 2), c: new THREE.Color(kind === "attic" ? "#7a6248" : "#f2eee6") });
    pieces.push({ g: at(plane(cd, ch, cd * 2, ch * 2), x0, yc, zc, 0, Math.PI / 2), c: wall.clone().multiplyScalar(0.96) });
    pieces.push({ g: at(plane(cd, ch, cd * 2, ch * 2), x1, yc, zc, 0, -Math.PI / 2), c: wall.clone().multiplyScalar(0.96) });
    // baseboard + crown on the back wall
    pieces.push({ g: box(cw, 0.1, 0.02, xc, y0 + 0.05, z1 + 0.01), c: new THREE.Color("#efe9dc") });
    // lamp: table lamp in a back corner (or a ceiling light)
    const side = r(2) < 0.5 ? -1 : 1, lx = side < 0 ? x0 + 0.42 : x1 - 0.42;
    const ceilingLamp = kind === "kitchen" || kind === "hall" || kind === "attic";
    const lp = ceilingLamp ? new THREE.Vector3(xc, y1 - 0.35, (z0 + z1) / 2 - 0.3) : new THREE.Vector3(lx, y0 + 1.15, z1 + 0.42);
    const lc = kidHere && era === "e26" ? new THREE.Color("#ffd2a0") : LAMP.clone();
    lamps.push({ p: lp, k: lit, c: lc });
    amb.push({ cell, level: o.dim });
    if (ceilingLamp) {
      pieces.push({ g: at(new THREE.CylinderGeometry(0.18, 0.26, 0.16, 12), lp.x, y1 - 0.3, lp.z), c: WARM, glow: true, emit: lit });
      pieces.push({ g: box(0.02, 0.22, 0.02, lp.x, y1 - 0.11, lp.z), c: new THREE.Color("#333") });
    } else {
      pieces.push({ g: box(0.5, 0.6, 0.45, lx, y0 + 0.3, z1 + 0.42), c: new THREE.Color("#6b4a32") });           // side table
      pieces.push({ g: at(new THREE.CylinderGeometry(0.05, 0.09, 0.3, 8), lx, y0 + 0.75, z1 + 0.42), c: new THREE.Color("#c9b9a0") });
      pieces.push({ g: at(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 14, 1, true), lx, y0 + 1.05, z1 + 0.42), c: WARM, glow: true, emit: lit });
    }
    // furniture by kind
    const dark = new THREE.Color(era === "e84" ? "#7a5a3a" : era === "e62" ? "#6a8a7a" : era === "e26" ? "#8a8a86" : "#7a6a5a");
    if (kind === "living") {
      const sw = Math.min(2.1, cw - 1.2), sx = side < 0 ? xc + 0.3 : xc - 0.3;
      pieces.push({ g: box(sw, 0.45, 0.85, sx, y0 + 0.225, z1 + 0.45), c: dark });
      pieces.push({ g: box(sw, 0.5, 0.2, sx, y0 + 0.65, z1 + 0.1), c: dark.clone().multiplyScalar(0.9) });
      for (const ax of [-1, 1]) pieces.push({ g: box(0.18, 0.62, 0.85, sx + ax * (sw / 2 - 0.09), y0 + 0.31, z1 + 0.45), c: dark.clone().multiplyScalar(0.85) });
      pieces.push({ g: box(0.9, 0.62, 0.03, sx, y0 + 1.55, z1 + 0.02), c: new THREE.Color("#3a2a1e") });
      pieces.push({ g: box(0.78, 0.5, 0.03, sx, y0 + 1.55, z1 + 0.035), c: new THREE.Color(["#7a9ab8", "#c9a06a", "#8aa07a"][Math.floor(r(4) * 3)]) });
    } else if (kind === "bedroom" || kind === "kid") {
      const bx = side < 0 ? x1 - 0.8 : x0 + 0.8;
      pieces.push({ g: box(1.3, 0.5, 1.9, bx, y0 + 0.25, z1 + 0.95), c: new THREE.Color(kidHere ? "#4a6aa8" : ["#d8c8b8", "#b8c8d8", "#e0c0c0"][Math.floor(r(5) * 3)]) });
      pieces.push({ g: box(1.35, 1.0, 0.08, bx, y0 + 0.5, z1 + 0.04), c: new THREE.Color("#5a4030") });
      pieces.push({ g: box(0.9, 0.85, 0.45, side < 0 ? x0 + 1.2 : x1 - 1.2, y0 + 0.425, z1 + 0.23), c: new THREE.Color("#7a5a40") });
      if (kind === "kid") {
        // posters (flat colour sheets), shelves with toy boxes
        for (let i = 0; i < 2; i++) pieces.push({ g: box(0.5, 0.7, 0.01, xc - 0.4 + i * 0.75, y0 + 1.6, z1 + 0.012), c: new THREE.Color(["#d8483a", "#3a8ad8", "#e8c040", "#46a060"][Math.floor(r(6 + i) * 4)]) });
        pieces.push({ g: box(1.0, 0.04, 0.28, side < 0 ? x0 + 1.2 : x1 - 1.2, y0 + 1.45, z1 + 0.14), c: new THREE.Color("#efe9dc") });
        for (let i = 0; i < 4; i++) pieces.push({ g: box(0.16, 0.2 + r(9 + i) * 0.12, 0.18, (side < 0 ? x0 + 0.8 : x1 - 1.6) + i * 0.22, y0 + 1.58, z1 + 0.14), c: new THREE.Color(["#e05a3a", "#3a7ae0", "#f0c030", "#5ab05a"][i]) });
      }
    } else if (kind === "kitchen") {
      pieces.push({ g: box(cw - 0.2, 0.9, 0.6, xc, y0 + 0.45, z1 + 0.3), c: new THREE.Color(era === "e84" ? "#8a6a42" : era === "e62" ? "#e8e2cc" : "#d8d2c4") });
      pieces.push({ g: box(cw - 0.2, 0.04, 0.64, xc, y0 + 0.92, z1 + 0.32), c: new THREE.Color("#c8c0b0") });
      pieces.push({ g: box(cw - 0.2, 0.7, 0.35, xc, y0 + 1.85, z1 + 0.18), c: new THREE.Color(era === "e84" ? "#8a6a42" : era === "e62" ? "#e8e2cc" : "#d8d2c4") });
      pieces.push({ g: box(0.75, 1.75, 0.68, side < 0 ? x1 - 0.5 : x0 + 0.5, y0 + 0.875, z1 + 0.34), c: new THREE.Color(era === "e62" ? "#a8d0c4" : era === "e84" ? "#c8b060" : "#d8d8d8") });
    } else if (kind === "hall") {
      pieces.push({ g: box(1.0, 0.8, 0.35, xc, y0 + 0.4, z1 + 0.18), c: new THREE.Color("#6a4a32") });
      pieces.push({ g: box(0.6, 0.8, 0.03, xc, y0 + 1.6, z1 + 0.02), c: new THREE.Color("#c8b896") });
    } else if (kind === "attic") {
      for (let i = 0; i < 3; i++) pieces.push({ g: box(0.5, 0.4, 0.5, x0 + 0.5 + i * 0.6, y0 + 0.2, z1 + 0.4 + (i % 2) * 0.3), c: new THREE.Color("#a08060") });
    }
    // the boy's window seat (+ desk monitor and an LED strip in 2026)
    if (kidHere) {
      const sill = win.y - win.h / 2, top = Math.min(sill - 0.1, y0 + 0.52);
      pieces.push({ g: box(win.w + 0.3, top - 0.08 - y0, 0.55, win.x, (y0 + top - 0.08) / 2, z0 - 0.275), c: new THREE.Color("#efe9dc") });
      pieces.push({ g: box(win.w + 0.24, 0.08, 0.5, win.x, top - 0.04, z0 - 0.27), c: new THREE.Color(era === "e26" ? "#8a9ad0" : "#c86a5a") });
      for (const px of [-1, 1]) pieces.push({ g: box(0.35, 0.3, 0.12, win.x + px * (win.w / 2 - 0.1), top + 0.15, z0 - 0.47), c: new THREE.Color("#e8d8c0") });
      if (era === "e26") {
        const dx = side < 0 ? x0 + 1.25 : x1 - 1.25;
        pieces.push({ g: box(1.1, 0.04, 0.55, dx, y0 + 0.74, z1 + 0.3), c: new THREE.Color("#efe9dc") });
        pieces.push({ g: box(0.62, 0.38, 0.03, dx, y0 + 1.05, z1 + 0.12), c: new THREE.Color("#7ab0ff"), glow: true, emit: 0.55 + 0.45 * lit });
        pieces.push({ g: box(cw - 0.1, 0.03, 0.03, xc, y1 - 0.05, z1 + 0.03), c: new THREE.Color("#b07aff"), glow: true, emit: 0.4 + 0.6 * lit });
        pieces.push({ g: box(0.03, 0.03, cd - 0.1, x0 + 0.03, y1 - 0.05, zc), c: new THREE.Color("#b07aff"), glow: true, emit: 0.4 + 0.6 * lit });
        pieces.push({ g: box(0.03, 0.03, cd - 0.1, x1 - 0.03, y1 - 0.05, zc), c: new THREE.Color("#b07aff"), glow: true, emit: 0.4 + 0.6 * lit });
        lamps.push({ p: new THREE.Vector3(dx, y0 + 1.1, z1 + 0.3), k: 0.35, c: new THREE.Color("#8ab4ff") });
        lamps.push({ p: new THREE.Vector3(xc, y1 - 0.2, zc), k: 0.25 + 0.3 * lit, c: new THREE.Color("#c090ff") });
      }
    }
    // curtains or a blind (just behind the glass, glowing when the room is lit)
    if (kind !== "attic") {
      const cc = new THREE.Color(CURTAIN[era][Math.floor(r(3) * 3)]);
      const blind = (era === "e17" || era === "e26" || era === "e02") && r(8) < 0.35 && !kidHere;
      const zC = z0 - 0.06;
      if (blind) pieces.push({ g: box(win.w + 0.06, win.h * (0.25 + r(10) * 0.25), 0.02, win.x, win.y + win.h / 2 - win.h * 0.15, zC), c: cc, glow: true, emit: -1 });
      else {
        const pw = Math.min(0.42, win.w * 0.3);
        for (const sx of [-1, 1]) pieces.push({ g: box(pw, win.h + 0.3, 0.03, win.x + sx * (win.w / 2 - pw / 2 + 0.12), win.y + 0.08, zC), c: cc, glow: true, emit: -1 });
        if (era === "e62" || era === "e84") pieces.push({ g: box(win.w + 0.36, 0.24, 0.05, win.x, win.y + win.h / 2 + 0.1, zC - 0.01), c: cc, glow: true, emit: -1 });
      }
    }
  }
  // ---- bake light into vertex colours
  const shellParts: THREE.BufferGeometry[] = [], glowParts: THREE.BufferGeometry[] = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), L = new THREE.Vector3(), col = new THREE.Color();
  const cellOf = (q: THREE.Vector3) => cells.find((c) => q.x >= c.x0 - 0.01 && q.x <= c.x1 + 0.01 && q.y >= c.y0 - 0.01 && q.y <= c.y1 + 0.01 && q.z <= c.z0 + 0.05 && q.z >= c.z1 - 0.05);
  for (const pc of pieces) {
    const g = pc.g.index ? pc.g.toNonIndexed() : pc.g;
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal") as THREE.BufferAttribute;
    const cols = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      const cell = cellOf(p);
      let r = 0, gg = 0, bb = 0;
      const base = cell ? (amb.find((a) => a.cell === cell)?.level ?? o.dim) : o.dim;
      r = gg = bb = base * (0.75 + 0.25 * Math.max(0, n.z));   // daylight from the window side
      for (const lm of lamps) {
        if (lm.k <= 0) continue;
        if (cell && !(lm.p.x >= cell.x0 - 0.01 && lm.p.x <= cell.x1 + 0.01 && lm.p.y >= cell.y0 && lm.p.y <= cell.y1)) continue;
        L.copy(lm.p).sub(p);
        const d2 = L.lengthSq(); L.normalize();
        const lam = 0.35 + 0.65 * Math.max(0, n.dot(L));
        const e = (lm.k * 2.1 * lam) / (1 + d2 / 1.6);
        r += e * lm.c.r; gg += e * lm.c.g; bb += e * lm.c.b;
      }
      if (pc.glow) {
        const lit = cell ? (o.lit[cell.idx] ?? 0) : 0;
        const k = pc.emit === -1 ? 0.18 + 0.95 * lit : (pc.emit ?? 0) * 3.2;   // curtains glow from behind; shades / screens bloom
        col.copy(pc.c).multiplyScalar(pc.emit === -1 ? Math.max(k, r * 0.9) : Math.max(k, 0.25 * base));
      } else col.setRGB(pc.c.r * r, pc.c.g * gg, pc.c.b * bb);
      cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b;
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    (pc.glow && pc.emit !== -1 ? glowParts : shellParts).push(g);
  }
  const out: RoomGeo = { shell: mergeGeometries(shellParts, false)!, glowGeo: glowParts.length ? mergeGeometries(glowParts, false) : null, mat: ROOM_MAT };
  cache.set(key, out);
  return out;
}

/** which front windows are lit (deterministic): at dusk most rooms, at sunset a few */
export function litPattern(spec: HouseSpec, seed: number, level: number, force: Partial<Record<number, number>> = {}): number[] {
  const n = spec.ground.length + spec.upper.length + (spec.attic ? 1 : 0);
  return Array.from({ length: n }, (_, i) => force[i] ?? (hash(seed * 3.1 + i * 7.7, 11) < level ? 1 : 0));
}
