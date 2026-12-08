// Video 03 street: one car per era, built in code, no makes / badges / logos. Bodies are LOFTED (superellipse
// cross-sections along the length), so they read as real cars, not boxes:
//   e62 finned sedan (two-tone, chrome, whitewalls) · e84 boxy station wagon with wood panels · e02 minivan
//   e17 crossover SUV (black arch cladding, roof rails) · e26 electric crossover (light bars, aero wheels, charge port)
// Local frame: x = length (front +x), y up, z = width; origin = ground under the centre of the wheelbase.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Era } from "../../timeline";
import { BR, paintTex, tube, V3, glow, std, paint, sagPts, prism } from "./kit";

type Station = { x: number; yb: number; yt: number; hw: number; hwTop?: number; n?: number };
type G = THREE.BufferGeometry;
const clean = (g: G, uv = false) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!["position", "normal", ...(uv ? ["uv"] : [])].includes(k)) n.deleteAttribute(k); if (!n.getAttribute("normal")) n.computeVertexNormals(); return n; };
const merge = (list: G[], uv = false) => mergeGeometries(list.map((g) => clean(g, uv)), false)!;
const at = (g: G, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => at(new THREE.BoxGeometry(w, h, d), x, y, z);
const cyl = (r: number, h: number, x: number, y: number, z: number, seg = 18) => at(new THREE.CylinderGeometry(r, r, h, seg), x, y, z, Math.PI / 2);

/** lofted body through stations; theta 0 = +z side, pi/2 = top; [th0, th1] = a partial ring (roof skins) */
function loft(st: Station[], M = 28, th0 = 0, th1 = Math.PI * 2, caps = true): G {
  const full = th1 - th0 >= Math.PI * 2 - 1e-6, ring = full ? M : M + 1;
  const pos: number[] = [], idx: number[] = [];
  for (const s of st) {
    const yc = (s.yb + s.yt) / 2, hh = (s.yt - s.yb) / 2, n = s.n ?? 4;
    for (let j = 0; j < ring; j++) {
      const th = th0 + ((th1 - th0) * j) / M, c = Math.cos(th), sn = Math.sin(th);
      const zz = Math.sign(c) * Math.abs(c) ** (2 / n), yy = Math.sign(sn) * Math.abs(sn) ** (2 / n);
      const k = (yy + 1) / 2, hw = s.hw + ((s.hwTop ?? s.hw) - s.hw) * k;
      pos.push(s.x, yc + hh * yy, hw * zz);
    }
  }
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < (full ? ring : ring - 1); j++) {
    const a = i * ring + j, b = i * ring + ((j + 1) % ring), c = (i + 1) * ring + j, d = (i + 1) * ring + ((j + 1) % ring);
    idx.push(a, c, b, b, c, d);
  }
  if (caps && full) for (const [i, flip] of [[0, true], [st.length - 1, false]] as [number, boolean][]) {
    const s = st[i], ci = pos.length / 3;
    pos.push(s.x, (s.yb + s.yt) / 2, 0);
    for (let j = 0; j < ring; j++) { const a = i * ring + j, b = i * ring + ((j + 1) % ring); if (flip) idx.push(ci, a, b); else idx.push(ci, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make normals point outward (winding depends on the station order): flip if the first side normal points inward
  const N = g.getAttribute("normal") as THREE.BufferAttribute, P = g.getAttribute("position") as THREE.BufferAttribute;
  const ms = Math.floor(st.length / 2), mv = ms * ring + Math.floor(ring / 2), myc = (st[ms].yb + st[ms].yt) / 2;
  if (N.getY(mv) * (P.getY(mv) - myc) + N.getZ(mv) * P.getZ(mv) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
/** wheel-arch bottom line: base height, raised over each wheel (semicircle of radius r around (wx, R)) */
const archY = (x: number, base: number, wheels: number[], R: number, gap = 0.06) => {
  let y = base;
  for (const wx of wheels) { const dx = x - wx, r = R + gap; if (Math.abs(dx) < r) y = Math.max(y, R + Math.sqrt(r * r - dx * dx) * 0.92); }
  return y;
};
/** stations along x from a top-line and a half-width function, bottom from the arch line */
function body(xs: number[], top: (x: number) => number, hw: (x: number) => number, base: number, wheels: number[], R: number, n: number) {
  return xs.map((x) => ({ x, yb: archY(x, base, wheels, R), yt: top(x), hw: hw(x), n }));
}
const lin = (pts: [number, number][]) => (x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * t; }
  return pts[pts.length - 1][1];
};
const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const denseXs = (L: number, wheels: number[], R: number) => {
  const xs = new Set<number>(range(-L / 2, L / 2, 24).map((v) => +v.toFixed(3)));
  for (const w of wheels) for (const v of range(w - R - 0.1, w + R + 0.1, 12)) xs.add(+v.toFixed(3));
  return [...xs].sort((a, b) => a - b);
};

export type CarModel = { L: number; W: number; R: number; wheels: number[]; track: number; parts: Record<string, G> };
const models = new Map<Era, CarModel>();

// ---------------------------------------------------------------- wood-panel texture (brush kit) for the wagon
const woodTex = () => {
  const t = paintTex("street-wagon-wood", 512, 128, (g) => {
    g.fillStyle = "#7a4a28"; g.fillRect(0, 0, 512, 128);
    const r = BR.rng(5);
    for (let i = 0; i < 60; i++) { const y = r() * 128; BR.stroke(g, [[0, y], [170, y + (r() - 0.5) * 6], [340, y + (r() - 0.5) * 6], [512, y + (r() - 0.5) * 4]], { w: 1 + r() * 2.5, color: r() < 0.5 ? "#5e3a1e" : "#93603a", seed: i, taper: [0.1, 0.1], jit: 0.1 }); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.25, 2.2);
  return t;
};

function wheelsFor(era: Era, wheels: number[], R: number, track: number, tw = 0.22) {
  const tyre = merge(wheels.flatMap((x) => [1, -1].map((s) => cyl(R, tw, x, R, s * track, 22))));
  const rimR = era === "e62" ? R * 0.55 : era === "e84" ? R * 0.6 : R * 0.68;
  const rim = merge(wheels.flatMap((x) => [1, -1].map((s) => cyl(rimR, 0.02, x, R, s * (track + tw / 2 + 0.002), 20))));
  const out: Record<string, G> = { tyre, rim };
  if (era === "e62") out.whitewall = merge(wheels.flatMap((x) => [1, -1].map((s) => at(new THREE.RingGeometry(R * 0.6, R * 0.8, 24), x, R, s * (track + tw / 2 + 0.001), 0, s > 0 ? 0 : Math.PI))));
  if (era === "e02" || era === "e17") out.spokes = merge(wheels.flatMap((x) => [1, -1].flatMap((s) => range(0, 4, 4).slice(0, 5).map((k) => at(new THREE.BoxGeometry(0.05, rimR * 1.8, 0.02), x, R, s * (track + tw / 2 + 0.012), 0, 0, (k / 5) * Math.PI)))));
  return out;
}

/** the car model of an era (cached) */
export function carModel(era: Era): CarModel {
  const hit = models.get(era);
  if (hit) return hit;
  let m: CarModel;
  if (era === "e62") {
    const L = 5.45, R = 0.36, wh = [-1.45, 1.55], track = 0.8;
    const xs = denseXs(L, wh, R);
    const lower = body(xs, lin([[-2.72, 0.88], [-2.6, 0.98], [-1.2, 0.95], [0.9, 0.93], [2.4, 0.86], [2.72, 0.7]]), lin([[-2.72, 0.93], [-2.4, 1.0], [2.3, 1.0], [2.72, 0.9]]), 0.33, wh, R, 6);
    const cabin = [
      { x: -1.3, yb: 0.9, yt: 0.97, hw: 0.9, hwTop: 0.88, n: 5 }, { x: -1.0, yb: 0.9, yt: 1.33, hw: 0.9, hwTop: 0.76, n: 5 },
      { x: -0.75, yb: 0.9, yt: 1.39, hw: 0.9, hwTop: 0.76, n: 5 }, { x: 0.35, yb: 0.9, yt: 1.42, hw: 0.92, hwTop: 0.78, n: 5 },
      { x: 0.6, yb: 0.9, yt: 1.36, hw: 0.93, hwTop: 0.78, n: 5 }, { x: 1.0, yb: 0.9, yt: 0.96, hw: 0.95, hwTop: 0.93, n: 5 },
    ];
    const roof = loft(cabin.slice(1, 5).map((s) => ({ ...s, yt: s.yt + 0.012, hwTop: s.hwTop + 0.012, hw: s.hw + 0.012 })), 28, Math.PI * 0.06, Math.PI * 0.94, false);
    const pillars = merge([-0.98, 0.45].flatMap((px) => [loft([{ x: px - 0.06, yb: 0.92, yt: 1.42, hw: 0.915, hwTop: 0.79, n: 5 }, { x: px + 0.06, yb: 0.92, yt: 1.42, hw: 0.92, hwTop: 0.79, n: 5 }], 28, -0.05, Math.PI * 0.5, false), loft([{ x: px - 0.06, yb: 0.92, yt: 1.42, hw: 0.915, hwTop: 0.79, n: 5 }, { x: px + 0.06, yb: 0.92, yt: 1.42, hw: 0.92, hwTop: 0.79, n: 5 }], 28, Math.PI * 0.5, Math.PI * 1.05, false)]));
    const fins = merge([1, -1].map((s) => at(prism([[-2.66, 0.9], [-1.1, 0.95], [-2.3, 1.18], [-2.68, 1.2]], 0.05, 1), 0, 0, s * 0.86 + 0.025)));
    const chrome = merge([
      box(0.16, 0.18, 2.04, 2.74, 0.44, 0), box(0.16, 0.18, 2.02, -2.74, 0.45, 0), box(0.24, 0.24, 1.6, 2.68, 0.62, 0),
      ...[1, -1].map((s) => box(4.6, 0.025, 0.02, 0.1, 0.72, s * 1.0)), ...[1, -1].map((s) => box(1.9, 0.02, 0.02, -1.9, 0.99, s * 0.98)),
      ...[1, -1].flatMap((s) => [0.62, 0.36].map((z) => at(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 18), 2.7, 0.7, s * z, 0, 0, Math.PI / 2))),
    ].map((g) => g));
    const lamps = merge([1, -1].flatMap((s) => [0.62, 0.36].map((z) => at(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16), 2.73, 0.7, s * z, 0, 0, Math.PI / 2))));
    const tail = merge([1, -1].map((s) => at(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 10), -2.66, 1.05, s * 0.84, 0, 0, Math.PI / 2)));
    const grille = box(0.04, 0.16, 1.5, 2.77, 0.6, 0);
    m = { L, W: 2.0, R, wheels: wh, track, parts: { paint: loft(lower), glass: loft(cabin), roof, pillars, fins, chrome, lamp: lamps, tail, black: merge([grille, box(4.0, 0.3, 1.5, 0.05, 0.38, 0)]), ...wheelsFor(era, wh, R, track) } };
  } else if (era === "e84") {
    const L = 5.45, R = 0.34, wh = [-1.4, 1.5], track = 0.79;
    const xs = denseXs(L, wh, R);
    const lower = body(xs, lin([[-2.72, 0.98], [-2.6, 1.0], [1.3, 1.0], [2.5, 0.92], [2.72, 0.84]]), lin([[-2.72, 0.95], [-2.6, 0.97], [2.6, 0.97], [2.72, 0.93]]), 0.34, wh, R, 9);
    const cabin = [
      { x: -2.62, yb: 0.96, yt: 1.43, hw: 0.93, hwTop: 0.84, n: 9 }, { x: -2.5, yb: 0.96, yt: 1.45, hw: 0.93, hwTop: 0.84, n: 9 },
      { x: 0.35, yb: 0.96, yt: 1.46, hw: 0.93, hwTop: 0.84, n: 9 }, { x: 0.6, yb: 0.96, yt: 1.4, hw: 0.94, hwTop: 0.84, n: 9 },
      { x: 1.18, yb: 0.96, yt: 1.0, hw: 0.95, hwTop: 0.94, n: 9 },
    ];
    const roof = loft(cabin.slice(0, 4).map((s) => ({ ...s, yt: s.yt + 0.012, hw: s.hw + 0.012, hwTop: s.hwTop + 0.012 })), 28, Math.PI * 0.06, Math.PI * 0.94, false);
    const pil = (px: number, w = 0.07) => [loft([{ x: px - w, yb: 0.97, yt: 1.46, hw: 0.94, hwTop: 0.85, n: 9 }, { x: px + w, yb: 0.97, yt: 1.46, hw: 0.94, hwTop: 0.85, n: 9 }], 28, -0.05, Math.PI * 0.5, false), loft([{ x: px - w, yb: 0.97, yt: 1.46, hw: 0.94, hwTop: 0.85, n: 9 }, { x: px + w, yb: 0.97, yt: 1.46, hw: 0.94, hwTop: 0.85, n: 9 }], 28, Math.PI * 0.5, Math.PI * 1.05, false)];
    const pillars = merge([...pil(-2.48, 0.12), ...pil(-1.25), ...pil(-0.2), ...pil(0.42)]);
    const wshape: THREE.Vector2[] = [new THREE.Vector2(-2.5, 0.47)];
    for (const wx of wh) { const a0 = 0.293; for (let k = 0; k <= 12; k++) { const a = Math.PI - a0 - ((Math.PI - 2 * a0) * k) / 12; wshape.push(new THREE.Vector2(wx + 0.45 * Math.cos(a), 0.34 + 0.45 * Math.sin(a))); } }
    wshape.push(new THREE.Vector2(2.1, 0.47), new THREE.Vector2(2.1, 0.92), new THREE.Vector2(-2.5, 0.92));
    const wood = merge([1, -1].map((s) => at(new THREE.ShapeGeometry(new THREE.Shape(s > 0 ? wshape : wshape.map((v) => new THREE.Vector2(-v.x, v.y)))), 0, 0, s * 0.978, 0, s > 0 ? 0 : Math.PI)), true);
    const woodTrim = merge([1, -1].flatMap((s) => [box(4.62, 0.035, 0.02, -0.2, 0.93, s * 0.982)]));
    const rack = merge([1, -1].flatMap((s) => [box(2.6, 0.04, 0.04, -1.1, 1.52, s * 0.72), box(0.08, 0.06, 0.06, -2.3, 1.48, s * 0.72), box(0.08, 0.06, 0.06, 0.1, 1.48, s * 0.72)]));
    const chrome = merge([box(0.14, 0.2, 2.0, 2.74, 0.46, 0), box(0.14, 0.2, 2.0, -2.74, 0.46, 0), box(0.03, 0.22, 1.3, 2.74, 0.72, 0)]);
    const lamps = merge([1, -1].flatMap((s) => [box(0.03, 0.14, 0.2, 2.74, 0.73, s * 0.75), box(0.03, 0.14, 0.2, 2.74, 0.73, s * 0.52)]));
    const tail = merge([1, -1].map((s) => box(0.03, 0.42, 0.14, -2.735, 0.78, s * 0.85)));
    m = { L, W: 1.96, R, wheels: wh, track, parts: { paint: loft(lower), glass: loft(cabin), roof, pillars, wood, woodTrim, rack, chrome, lamp: lamps, tail, black: merge([box(0.03, 0.18, 0.9, 2.745, 0.72, 0), box(4.0, 0.3, 1.5, 0.05, 0.38, 0)]), ...wheelsFor(era, wh, R, track) } };
  } else if (era === "e02") {
    const L = 5.05, R = 0.34, wh = [-1.4, 1.6], track = 0.8;
    const xs = denseXs(L, wh, R);
    const lower = body(xs, lin([[-2.52, 0.98], [-2.4, 1.02], [1.2, 1.02], [2.2, 0.92], [2.52, 0.78]]), lin([[-2.52, 0.93], [-2.3, 0.97], [2.2, 0.97], [2.52, 0.88]]), 0.33, wh, R, 4);
    const cabin = [
      { x: -2.46, yb: 1.0, yt: 1.66, hw: 0.94, hwTop: 0.8, n: 4 }, { x: -2.25, yb: 1.0, yt: 1.76, hw: 0.95, hwTop: 0.82, n: 4 },
      { x: 0.2, yb: 1.0, yt: 1.78, hw: 0.95, hwTop: 0.82, n: 4 }, { x: 0.75, yb: 1.0, yt: 1.6, hw: 0.95, hwTop: 0.82, n: 4 },
      { x: 1.5, yb: 1.0, yt: 1.04, hw: 0.96, hwTop: 0.94, n: 4 },
    ];
    const roof = loft(cabin.slice(0, 4).map((s) => ({ ...s, yt: s.yt + 0.012, hw: s.hw + 0.012, hwTop: s.hwTop + 0.012 })), 28, Math.PI * 0.06, Math.PI * 0.94, false);
    const pil = (px: number, w = 0.07) => [0, 1].map((h) => loft([{ x: px - w, yb: 1.01, yt: 1.78, hw: 0.955, hwTop: 0.83, n: 4 }, { x: px + w, yb: 1.01, yt: 1.78, hw: 0.955, hwTop: 0.83, n: 4 }], 28, h ? Math.PI * 0.5 : -0.05, h ? Math.PI * 1.05 : Math.PI * 0.5, false));
    const pillars = merge([...pil(-2.3, 0.12), ...pil(-1.0, 0.09), ...pil(0.3, 0.06)]);
    const clad = merge([1, -1].map((s) => box(3.1, 0.2, 0.03, 0.1, 0.46, s * 0.96)));
    const groove = merge([1, -1].flatMap((s) => [box(0.015, 0.62, 0.02, -0.95, 1.05, s * 0.96), box(1.3, 0.015, 0.02, -0.3, 1.36, s * 0.955)]));
    const lamps = merge([1, -1].map((s) => box(0.25, 0.16, 0.42, 2.4, 0.86, s * 0.6)));
    const tail = merge([1, -1].map((s) => box(0.05, 0.5, 0.12, -2.5, 1.2, s * 0.88)));
    m = { L, W: 1.95, R, wheels: wh, track, parts: { paint: loft(lower), glass: loft(cabin), roof, pillars, clad, groove, lamp: lamps, tail, black: merge([box(0.05, 0.12, 0.8, 2.5, 0.62, 0), box(3.8, 0.3, 1.5, 0.1, 0.38, 0)]), ...wheelsFor(era, wh, R, track) } };
  } else if (era === "e17") {
    const L = 4.62, R = 0.37, wh = [-1.35, 1.35], track = 0.8;
    const xs = denseXs(L, wh, R);
    const lower = body(xs, lin([[-2.31, 1.02], [-2.2, 1.06], [0.9, 1.04], [2.0, 0.96], [2.31, 0.82]]), lin([[-2.31, 0.88], [-2.1, 0.94], [2.0, 0.94], [2.31, 0.84]]), 0.42, wh, R, 3.6);
    const cabin = [
      { x: -2.2, yb: 1.02, yt: 1.3, hw: 0.9, hwTop: 0.8, n: 3.6 }, { x: -1.95, yb: 1.02, yt: 1.62, hw: 0.92, hwTop: 0.78, n: 3.6 },
      { x: 0.1, yb: 1.02, yt: 1.68, hw: 0.93, hwTop: 0.78, n: 3.6 }, { x: 0.6, yb: 1.02, yt: 1.56, hw: 0.93, hwTop: 0.78, n: 3.6 },
      { x: 1.25, yb: 1.02, yt: 1.05, hw: 0.94, hwTop: 0.92, n: 3.6 },
    ];
    const roof = loft(cabin.slice(1, 4).map((s) => ({ ...s, yt: s.yt + 0.012, hw: s.hw + 0.012, hwTop: s.hwTop + 0.012 })), 28, Math.PI * 0.06, Math.PI * 0.94, false);
    const pil = (px: number, w = 0.07) => [0, 1].map((h) => loft([{ x: px - w, yb: 1.03, yt: 1.68, hw: 0.935, hwTop: 0.79, n: 3.6 }, { x: px + w, yb: 1.03, yt: 1.68, hw: 0.935, hwTop: 0.79, n: 3.6 }], 28, h ? Math.PI * 0.5 : -0.05, h ? Math.PI * 1.05 : Math.PI * 0.5, false));
    const pillars = merge([...pil(-1.95, 0.16), ...pil(-0.65, 0.07)]);
    const clad = merge([...wh.flatMap((x) => [1, -1].map((s) => at(new THREE.TorusGeometry(R + 0.09, 0.05, 6, 20, Math.PI), x, R, s * 0.93))), ...[1, -1].map((s) => box(1.8, 0.14, 0.04, 0, 0.5, s * 0.92)), box(0.1, 0.2, 1.7, 2.3, 0.45, 0), box(0.1, 0.2, 1.7, -2.3, 0.48, 0)]);
    const rails = merge([1, -1].map((s) => box(1.8, 0.04, 0.04, -0.6, 1.73, s * 0.68)));
    const lamps = merge([1, -1].map((s) => at(new THREE.BoxGeometry(0.2, 0.1, 0.46), 2.18, 0.9, s * 0.62, 0, 0, 0.25)));
    const drl = merge([1, -1].map((s) => box(0.03, 0.02, 0.4, 2.27, 0.84, s * 0.62)));
    const tail = merge([1, -1].map((s) => box(0.08, 0.1, 0.4, -2.26, 1.05, s * 0.66)));
    m = { L, W: 1.86, R, wheels: wh, track, parts: { paint: loft(lower), glass: loft(cabin), roof, pillars: merge([pillars]), clad, rails, lamp: lamps, drl, tail, black: merge([box(0.04, 0.22, 0.9, 2.3, 0.68, 0), box(3.4, 0.35, 1.5, 0, 0.45, 0)]), ...wheelsFor(era, wh, R, track, 0.24) } };
  } else {
    const L = 4.76, R = 0.37, wh = [-1.45, 1.45], track = 0.82;
    const xs = denseXs(L, wh, R);
    const lower = body(xs, lin([[-2.38, 0.98], [-2.25, 1.03], [0.8, 1.0], [2.1, 0.9], [2.38, 0.74]]), lin([[-2.38, 0.9], [-2.15, 0.96], [2.1, 0.96], [2.38, 0.86]]), 0.4, wh, R, 3.2);
    const cabin = [
      { x: -2.25, yb: 0.99, yt: 1.12, hw: 0.9, hwTop: 0.84, n: 3.2 }, { x: -1.7, yb: 0.99, yt: 1.5, hw: 0.92, hwTop: 0.76, n: 3.2 },
      { x: -0.4, yb: 0.99, yt: 1.62, hw: 0.94, hwTop: 0.78, n: 3.2 }, { x: 0.45, yb: 0.99, yt: 1.56, hw: 0.94, hwTop: 0.78, n: 3.2 },
      { x: 1.35, yb: 0.99, yt: 1.02, hw: 0.95, hwTop: 0.93, n: 3.2 },
    ];
    const pil = (px: number, w = 0.07) => [0, 1].map((h) => loft([{ x: px - w, yb: 1.0, yt: 1.62, hw: 0.945, hwTop: 0.79, n: 3.2 }, { x: px + w, yb: 1.0, yt: 1.62, hw: 0.945, hwTop: 0.79, n: 3.2 }], 28, h ? Math.PI * 0.5 : -0.05, h ? Math.PI * 1.05 : Math.PI * 0.5, false));
    const pillars = merge([...pil(-1.75, 0.22), ...pil(-0.55, 0.06)]);
    const lightFront = box(0.03, 0.025, 1.6, 2.36, 0.86, 0);
    const tail = box(0.03, 0.05, 1.7, -2.38, 1.02, 0);
    const port = box(0.16, 0.12, 0.02, -1.95, 0.82, 0.955);
    m = { L, W: 1.92, R, wheels: wh, track, parts: { paint: loft(lower), glass: loft(cabin), pillars, ledW: merge([lightFront]), tail: merge([tail]), black: merge([box(3.6, 0.3, 1.5, 0, 0.42, 0), port, ...[1, -1].map((s) => box(4.4, 0.06, 0.02, 0, 0.47, s * 0.93))]), handles: merge([1, -1].flatMap((s) => [-0.9, 0.3].map((x) => box(0.2, 0.025, 0.012, x, 0.92, s * 0.955)))), ...wheelsFor(era, wh, R, track, 0.24) } };
    m.parts.aero = merge(wh.flatMap((x) => [1, -1].map((s) => at(new THREE.CircleGeometry(R * 0.7, 24), x, R, s * (track + 0.125), 0, s > 0 ? 0 : Math.PI))));
  }
  models.set(era, m);
  return m;
}

// ---------------------------------------------------------------- materials
const CAR_PAINT = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
const SHARED = {
  glass: new THREE.MeshStandardMaterial({ color: "#3a4a56", roughness: 0.05, metalness: 0.55, envMapIntensity: 2.6 }),
  chrome: std("#e2e6ea", 0.1, 1, { envMapIntensity: 1.4 }),
  black: paint("#16171a", 0.7),
  tyre: paint("#18181a", 0.88),
  rimSilver: std("#c9cdd2", 0.25, 0.9),
  rimDark: std("#4a4e54", 0.35, 0.8),
  white: paint("#f3f0e8", 0.5),
  lamp: new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.05, metalness: 0.3, emissive: "#fff2d8", emissiveIntensity: 0.05 }),
  tail: new THREE.MeshStandardMaterial({ color: "#7a0c0c", roughness: 0.15, emissive: "#ff2010", emissiveIntensity: 0.12 }),
  ledW: glow("#f4f8ff", 1.2),
  clad: paint("#222326", 0.75),
  rack: std("#b8bcc0", 0.3, 0.8),
  wood: new THREE.MeshStandardMaterial({ map: null, roughness: 0.6 }),
  woodTrim: paint("#d8c8a8", 0.5),
  groove: paint("#2a2c30", 0.8),
  handles: std("#2c2e32", 0.3, 0.6),
};

/** the era's car; `color` (body), `roof` (two-tone 1962), `lights` 0..1 (head / tail lamps on) */
export const Car: React.FC<{ era: Era; pos: V3; rotY?: number; color?: string; roof?: string; lights?: number }> = ({ era, pos, rotY = 0, color, roof, lights = 0 }) => {
  const m = carModel(era);
  const mats = useMemo(() => {
    const body = CAR_PAINT(color ?? CAR_COLORS[era][0]);
    const wood = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55 });
    return {
      paint: body, glass: SHARED.glass, roof: era === "e62" ? CAR_PAINT(roof ?? "#efe9dc") : body, pillars: era === "e62" ? CAR_PAINT(roof ?? "#efe9dc") : era === "e26" || era === "e17" ? SHARED.black : body,
      fins: body, chrome: SHARED.chrome, black: SHARED.black, tyre: SHARED.tyre, rim: era === "e17" ? SHARED.rimDark : era === "e26" ? SHARED.rimDark : SHARED.rimSilver,
      whitewall: SHARED.white, spokes: era === "e17" ? SHARED.rimDark : SHARED.rimSilver, lamp: SHARED.lamp.clone(), tail: SHARED.tail.clone(), ledW: SHARED.ledW.clone(), drl: SHARED.ledW.clone(),
      clad: SHARED.clad, rack: SHARED.rack, rails: SHARED.black, wood, woodTrim: SHARED.woodTrim, groove: SHARED.groove, handles: SHARED.handles, aero: CAR_PAINT("#3a3f46"),
    } as Record<string, THREE.Material>;
  }, [era, color, roof]);
  (mats.lamp as THREE.MeshStandardMaterial).emissiveIntensity = 0.05 + lights * 6;
  (mats.tail as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + lights * 3;
  (mats.ledW as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + lights * 4;
  return (
    <group position={pos} rotation-y={rotY}>
      {Object.entries(m.parts).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k] ?? SHARED.black} castShadow={k !== "glass"} receiveShadow />)}
    </group>
  );
};
export const CAR_COLORS: Record<Era, string[]> = {
  e62: ["#4aa3a0", "#c8463c", "#e8d8a0", "#6f8fb8", "#2f3f5a"],
  e84: ["#b89a62", "#7a2a22", "#3a4a3a", "#c8c0a8", "#5a5048"],
  e02: ["#8e949b", "#2f4a6a", "#6a2a30", "#c9c4b6", "#3a4a3c"],
  e17: ["#a8aaac", "#eceae6", "#2e3a48", "#5a1e22", "#1e2022"],
  e26: ["#d9dadb", "#2e3640", "#5e6a62", "#eceef0", "#2a2a2c"],
};

/** wall-box charger on the garage + a cable sagging to the car's charge port (2026) */
export const ChargerCable: React.FC<{ wall: V3; port: V3; wallRotY?: number }> = ({ wall, port, wallRotY = 0 }) => {
  const g = useMemo(() => {
    const unit = merge([at(new THREE.BoxGeometry(0.3, 0.42, 0.12), 0, 0, 0)]);
    const mid: V3 = [(wall[0] + port[0]) / 2, 0.05, (wall[2] + port[2]) / 2];
    const cable = tube([[wall[0], wall[1] - 0.25, wall[2] + 0.04], [wall[0], 0.35, wall[2] + 0.12], [mid[0] - 0.2, 0.03, mid[2]], [mid[0] + 0.3, 0.03, mid[2] + 0.2], [port[0], 0.35, port[2] + 0.05], port], 0.016, 40, 6);
    return { unit, cable };
  }, [JSON.stringify(wall), JSON.stringify(port)]); // eslint-disable-line react-hooks/exhaustive-deps
  const mats = useMemo(() => ({ unit: paint("#e8e8e6", 0.4), cable: paint("#1a1a1c", 0.7), led: glow("#5adc8a", 3) }), []);
  return (
    <group>
      <group position={wall} rotation-y={wallRotY}>
        <mesh geometry={g.unit} material={mats.unit} castShadow />
        <mesh material={mats.led} position={[0, 0.12, 0.062]}><boxGeometry args={[0.08, 0.015, 0.005]} /></mesh>
      </group>
      <mesh geometry={g.cable} material={mats.cable} castShadow />
    </group>
  );
};
export { sagPts };
