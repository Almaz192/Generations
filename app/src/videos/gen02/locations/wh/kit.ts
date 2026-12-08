// Shared kit for the gen02 White House / Oval Office / wall map: re-exports of the video-01 building kit (merged
// geometry builder, world-scaled boxes, prisms, painted materials, GLB models, NoInk group) and the brush kit, plus a
// few small helpers of our own (seeded random, ribbons along a curve, layers, lathe profiles).
import * as THREE from "three";
import { NOINK } from "../../../../engine/ink";

export { Build, worldBox, prism, paint, NoInk, Model, TX } from "../../../gen01/locations/house/kit";
export { BR, paintTex, DISPLAY, HAND } from "../../../gen01/paint";
export type V3 = [number, number, number];
export type Pt = [number, number];

/** `layers={NOINK_L}`: on NOINK from creation (a ref / layout effect can run after the frame is drawn) */
export const NOINK_L = new THREE.Layers();
NOINK_L.set(NOINK);

/** 0..1 hash */
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** seeded PRNG in [0,1) (mulberry32) */
export function rng(seed: number) {
  let a = (Math.floor(seed * 1000) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const easeInOut = (u: number) => { const x = clamp01(u); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };

/** lathe from [radius, y] pairs */
export const lathe = (pts: [number, number][], seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** flat ribbon on the ground (y up) along a smooth curve through `pts` (x, z), `width` m, UV u across / v along in
 *  metres / tile. Slightly lifted (y) to sit on the lawn without z-fighting. */
export function ribbon(pts: [number, number][], width: number, tile: number, y = 0.02, samples = 120) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const P = curve.getSpacedPoints(samples), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let along = 0;
  for (let i = 0; i <= samples; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(samples, i + 1)];
    const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
    if (i > 0) along += P[i].distanceTo(P[i - 1]);
    for (const s of [-1, 1]) { pos.push(P[i].x + nx * s * width / 2, y, P[i].z + nz * s * width / 2); uv.push(((s + 1) / 2) * width / tile, along / tile); }
    if (i < samples) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make sure the normals point up whatever the winding
  const n = g.attributes.normal as THREE.BufferAttribute;
  if (n.getY(0) < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); idx.reverse(); g.setIndex(idx); }
  return g;
}

/** points of a straight-sided polygon as a prism profile helper: rectangle x0..x1, y0..y1 */
export const rectPts = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** a standard material; `untoneColor` is not used here: world materials are lit like the rest of the scene */
export const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
/** emissive "light source" material (neon, lamp glass): black base, glowing colour (>= 3 blooms) */
export const glow = (color: string, intensity: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: "#000000", emissive: color, emissiveIntensity: intensity, roughness: 1, ...extra });

/** InstancedMesh with its matrices (and colours) written at creation (never in an effect) */
export function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], cols?: THREE.Color[], o: { cast?: boolean; receive?: boolean; noink?: boolean } = {}) {
  const n = Math.max(1, mats.length);
  const m = new THREE.InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) m.setMatrixAt(i, mats[i] ?? new THREE.Matrix4().makeScale(0, 0, 0));
  if (cols) { for (let i = 0; i < n; i++) m.setColorAt(i, cols[i] ?? new THREE.Color(1, 1, 1)); if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  m.instanceMatrix.needsUpdate = true;
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
  if (o.noink) m.layers.set(NOINK);
  m.computeBoundingSphere();
  m.frustumCulled = false;
  return m;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** a transform matrix from position, euler rotation (or yaw) and scale */
export const mtx = (pos: V3, rot: V3 | number = 0, scale: V3 | number = 1) => {
  const r = typeof rot === "number" ? [0, rot, 0] : rot, s = typeof scale === "number" ? [scale, scale, scale] : scale;
  return new THREE.Matrix4().compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2]));
};
