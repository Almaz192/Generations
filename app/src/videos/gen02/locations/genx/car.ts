// The Gen X "every car is now a DeLorean" coupe: OUR OWN generic brushed-stainless wedge with gull-wing doors (no make,
// no badges, no logos, no time-machine gadgets). Built in code, merged per material so a whole highway of identical
// cars is ~14 InstancedMeshes. Local frame: x = length (front +x), y up, z = width, origin = ground under the centre.
//   body (fixed): wedge lower body with wheel arches and an open cabin above the sill, windshield + A-pillars, roof
//   spine, fastback rear glass with sail panels, black bumpers / skirts / grille, lamps, tail lights, tyres, interior;
//   doors (one per side): door skin + window + half roof, hinged at the roof spine (axis along x at DOOR_HINGE).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { prism, BR, paintTex, Pt } from "../wh/kit";

export const CAR = { L: 4.2, W: 1.86, H: 1.15, wheelR: 0.32, wheelX: [1.24, -1.17], track: 0.78 };
/** hinge line of the doors (y, |z|) in car-local metres; the left door (+z) opens by rotating +angle about x */
export const DOOR_HINGE = { y: 1.135, z: 0.13 };
/** fully open door angle (rad) */
export const DOOR_OPEN = 1.22;

type G = THREE.BufferGeometry;
const ni = (g: G) => (g.index ? g.toNonIndexed() : g);
const keep = (g: G) => { // position / normal / uv only (merge needs identical attribute sets)
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", g.getAttribute("position"));
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  o.setAttribute("normal", g.getAttribute("normal"));
  const uv = g.getAttribute("uv");
  o.setAttribute("uv", uv ?? new THREE.Float32BufferAttribute(new Float32Array((g.getAttribute("position").count) * 2), 2));
  return o;
};
const merge = (list: G[]) => mergeGeometries(list.map((g) => keep(ni(g))), false)!;
const at = (g: G, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  return g;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => at(new THREE.BoxGeometry(w, h, d), x, y, z);
/** side-profile prism (xy) centred on z (extruded across the width w) */
const sideP = (pts: Pt[], w: number, tile = 1) => at(prism(pts, w, tile), 0, 0, w / 2);
/** a flat quad from 4 corners (any winding; double-sided materials) with uv 0..1 */
function quad(a: number[], b: number[], c: number[], d: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  g.computeVertexNormals();
  return g;
}
/** mirror a non-indexed geometry across z = 0 and fix the winding */
function mirrorZ(src: G) {
  const g = ni(src).clone();
  g.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1));
  for (const name of ["position", "normal", "uv"]) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const n = a.itemSize, arr = a.array as Float32Array;
    for (let t = 0; t < a.count; t += 3) for (let k = 0; k < n; k++) { const i1 = (t + 1) * n + k, i2 = (t + 2) * n + k, v = arr[i1]; arr[i1] = arr[i2]; arr[i2] = v; }
    a.needsUpdate = true;
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- profile (side view, metres)
const ARCH = (cx: number, r: number, y0: number, n = 9): Pt[] => { // wheel arch from rear to front along the bottom line
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; out.push([cx + Math.cos(a) * r * -1, y0 + Math.sin(a) * r]); }
  return out.reverse().map(([x, y]) => [x, y] as Pt);
};
const X_DOOR_F = 0.62, X_DOOR_R = -0.95, Y_SILL = 0.42, Y_BELT = 0.88;
/** the lower body: wedge nose, hood up to the windshield base, cabin opening down to the sill, rear deck, flat tail */
function lowerProfile(): Pt[] {
  const yb = 0.26, [xf, xr] = CAR.wheelX, ar = 0.39;
  const top: Pt[] = [[-2.1, 0.94], [-2.12, 0.34], [-2.05, yb]];
  const bottom: Pt[] = [...archBetween(xr, ar, yb), ...archBetween(xf, ar, yb)];
  const front: Pt[] = [[2.06, yb], [2.13, 0.5], [2.1, 0.6], [X_DOOR_F + 0.1, Y_BELT], [X_DOOR_F, Y_BELT], [X_DOOR_F, Y_SILL], [X_DOOR_R, Y_SILL], [X_DOOR_R, 0.9], [-1.62, 0.93]];
  return [...top, ...bottom, ...front];
}
function archBetween(cx: number, r: number, y0: number): Pt[] { // bottom line with a semicircle cut over the wheel centre
  const out: Pt[] = [[cx - r - 0.02, y0]];
  for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; out.push([cx + Math.cos(a) * r, Math.max(y0, 0.32 + Math.sin(a) * r * 0.96)]); }
  out.push([cx + r + 0.02, y0]);
  return out;
}
void ARCH;

// ---------------------------------------------------------------- brushed stainless texture
/** fine horizontal brush streaks (brush kit), light grey: map + roughness variation of the stainless panels */
export const brushedTex = () => {
  const t = paintTex("gx-brushed", 512, 512, (g) => {
    g.fillStyle = "#c7cacd"; g.fillRect(0, 0, 512, 512);
    const r = BR.rng(7);
    for (let i = 0; i < 420; i++) {
      const y = r() * 512, x = r() * 512, L = 80 + r() * 260, c = r() < 0.5 ? "rgba(236,238,240,0.55)" : "rgba(150,154,160,0.45)";
      BR.stroke(g, [[x, y], [x + L * 0.5, y + (r() - 0.5) * 1.5], [x + L, y + (r() - 0.5) * 2]], { w: 0.8 + r() * 1.6, taper: [0.2, 0.2], seed: i, color: c, jit: 0.05 });
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export type CarGeo = {
  steel: G; black: G; glass: G; interior: G; lamp: G; tail: G; tyre: G; hub: G;
  doorSteel: [G, G]; doorGlass: [G, G];   // [left (+z), right (-z)], local to their hinge
};
let cached: CarGeo | null = null;
/** all the car geometry, built once */
export function carGeo(): CarGeo {
  if (cached) return cached;
  const W = CAR.W, hw = W / 2;
  // ----- fixed steel: lower body, roof spine, A-pillars, sails, windshield header
  const lower = sideP(lowerProfile(), W, 0.6);
  const spine = box(0.82, 0.03, DOOR_HINGE.z * 2, -0.42, 1.14, 0);
  const aPil = [1, -1].map((s) => { const p = [0.66, Y_BELT + 0.01], q = [-0.02, 1.125]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return at(new THREE.BoxGeometry(L, 0.05, 0.07), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, s * 0.72, 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])); });
  const sails = [1, -1].map((s) => at(prism([[X_DOOR_R + 0.02, 0.9], [-0.82, 1.12], [-1.62, 0.93]], 0.06, 0.6), 0, 0, s > 0 ? hw - 0.12 + 0.06 : -(hw - 0.12)));
  const header = box(0.08, 0.04, 1.36, -0.03, 1.125, 0);
  const steel = merge([lower, spine, ...aPil, ...sails, header]);
  // ----- black: bumpers front / rear, side skirts between the arches, grille, door seals line
  const bumpF = box(0.12, 0.22, W + 0.04, 2.1, 0.37, 0), bumpR = box(0.12, 0.24, W + 0.04, -2.11, 0.4, 0);
  const skirts = [1, -1].map((s) => box(1.62, 0.14, 0.04, 0.03, 0.33, s * (hw + 0.01)));
  const grille = box(0.03, 0.1, 0.9, 2.115, 0.53, 0);
  const black = merge([bumpF, bumpR, ...skirts, grille]);
  // ----- glass: windshield, rear glass
  const ws = quad([0.7, 0.89, 0.72], [0.7, 0.89, -0.72], [-0.02, 1.125, -0.62], [-0.02, 1.125, 0.62]);
  const rg = quad([-0.82, 1.12, 0.62], [-0.82, 1.12, -0.62], [-1.6, 0.935, -0.7], [-1.6, 0.935, 0.7]);
  const glass = merge([ws, rg]);
  // ----- interior: tub floor, seats (base + back), dash, steering-wheel block
  const tub = box(1.55, 0.06, W - 0.16, (X_DOOR_F + X_DOOR_R) / 2, Y_SILL + 0.01, 0);
  const seats = [0.42, -0.42].flatMap((z) => [box(0.5, 0.14, 0.5, -0.45, 0.52, z), at(new THREE.BoxGeometry(0.12, 0.62, 0.48), -0.72, 0.84, z, 0, 0, 0.22)]);
  const dash = box(0.28, 0.24, W - 0.2, 0.52, 0.78, 0);
  const wheel = at(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 14), 0.28, 0.9, 0.42, 0, 0, Math.PI / 2 - 0.5);
  const interior = merge([tub, ...seats, dash, wheel]);
  // ----- lamps: two rectangular pairs in the nose; tail lights: full-width band
  const lamp = merge([1, -1].flatMap((s) => [box(0.03, 0.09, 0.2, 2.125, 0.47, s * 0.55), box(0.03, 0.09, 0.2, 2.125, 0.47, s * 0.78)]));
  const tail = merge([box(0.03, 0.12, 0.62, -2.125, 0.68, 0.52), box(0.03, 0.12, 0.62, -2.125, 0.68, -0.52)]);
  // ----- wheels
  const tyreG = new THREE.CylinderGeometry(CAR.wheelR, CAR.wheelR, 0.24, 18).rotateX(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14).rotateX(Math.PI / 2);
  const tyre = merge(CAR.wheelX.flatMap((x) => [1, -1].map((s) => at(tyreG.clone(), x, CAR.wheelR, s * CAR.track))));
  const hub = merge(CAR.wheelX.flatMap((x) => [1, -1].map((s) => at(hubG.clone(), x, CAR.wheelR, s * (CAR.track + 0.125)))));
  // ----- left door (+z), built in car space, then moved to hinge space
  const skin = at(prism([[X_DOOR_F, Y_SILL], [X_DOOR_R, Y_SILL], [X_DOOR_R, Y_BELT], [X_DOOR_F + 0.06, Y_BELT]], 0.06, 0.6), 0, 0, hw);
  const sill = box(1.57, 0.04, 0.2, (X_DOOR_F + X_DOOR_R) / 2, Y_BELT + 0.01, hw - 0.1);
  const roofHalf = box(0.8, 0.03, 0.56, -0.42, 1.135, DOOR_HINGE.z + 0.28);
  const frameR = at(new THREE.BoxGeometry(0.05, 0.26, 0.05), -0.86, 1.0, 0.74, 0.55, 0, 0.35);
  const toHinge = (g: G) => at(g, 0, -DOOR_HINGE.y, -DOOR_HINGE.z);
  const dSteel = toHinge(merge([skin, sill, roofHalf, frameR]));
  const win = toHinge(merge([quad([0.6, Y_BELT + 0.02, hw - 0.04], [X_DOOR_R + 0.04, Y_BELT + 0.02, hw - 0.04], [-0.81, 1.115, 0.69], [-0.02, 1.115, 0.69])]));
  cached = { steel, black, glass, interior, lamp, tail, tyre, hub, doorSteel: [dSteel, mirrorZ(dSteel)], doorGlass: [win, mirrorZ(win)] };
  return cached;
}

/** door angle 0..DOOR_OPEN at local frame t: closed until `at`, then up in `dur` frames with a small overshoot + settle */
export function doorAngle(t: number, at: number, dur = 14): number {
  if (t <= at) return 0;
  const u = (t - at) / dur;
  if (u >= 1.6) return DOOR_OPEN;
  if (u <= 1) { const e = 1 - Math.pow(1 - u, 3); return DOOR_OPEN * (e + 0.06 * Math.sin(Math.PI * u)); }
  return DOOR_OPEN * (1 + 0.025 * Math.sin(Math.PI * (u - 1) / 0.6) * (1 - (u - 1) / 0.6));
}
