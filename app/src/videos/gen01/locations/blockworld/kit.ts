// Blockworld building kit: seeded randomness, bevelled voxel geometry with per-face atlas cells, static instanced
// pools and a tiny matrix stack for the animated rigs (avatars, pets, coins). Everything here is plain three.js.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../../../engine/ink";

export type V3 = [number, number, number];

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
/** smooth 2D value noise in about [-1, 1] (sum of a few sines: cheap and deterministic) */
export const noise2 = (x: number, z: number, s = 0) =>
  (Math.sin(x * 0.11 + s) * Math.cos(z * 0.13 - s * 1.7) + 0.6 * Math.sin(x * 0.23 + z * 0.19 + s * 2.3) + 0.35 * Math.cos(x * 0.47 - z * 0.41 + s * 0.7)) / 1.95;

// ---------------------------------------------------------------- geometry
/** box faces in three's order: 0 +x, 1 -x, 2 +y (top), 3 -y, 4 +z (front), 5 -z */
export type Atlas = { cells: number; face: [number, number, number, number, number, number] };
export const ATLAS = {
  grass: { cells: 3, face: [1, 1, 0, 2, 1, 1] } as Atlas,      // top | side | bottom
  head: { cells: 2, face: [1, 1, 1, 1, 0, 1] } as Atlas,       // front face | the rest
  sign: { cells: 2, face: [1, 1, 1, 1, 0, 0] } as Atlas,       // front + back | the rest
  sides: { cells: 2, face: [0, 0, 1, 1, 0, 0] } as Atlas,      // four sides | top + bottom
};
const geoCache = new Map<string, THREE.BufferGeometry>();
/** bevelled box (rounded edges, smooth bevel normals). r = bevel radius (0 = sharp box), seg = bevel segments.
 *  With an atlas, each face's UVs are squeezed into its cell of a horizontal strip texture. Cached. */
export function vox(w: number, h: number, d: number, r = 0.05, atlas: Atlas | null = null, seg = 2): THREE.BufferGeometry {
  const key = `${w}|${h}|${d}|${r}|${seg}|${atlas ? atlas.cells + atlas.face.join("") : "-"}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  let geo: THREE.BufferGeometry = r > 0 ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d);
  if (geo.index) geo = geo.toNonIndexed();
  if (atlas) {
    const uv = geo.attributes.uv as THREE.BufferAttribute, n = uv.count, per = n / 6;
    for (let v = 0; v < n; v++) {
      const side = Math.min(5, Math.floor(v / per));
      uv.setX(v, (atlas.face[side] + 0.03 + uv.getX(v) * 0.94) / atlas.cells);
      uv.setY(v, 0.03 + uv.getY(v) * 0.94);
    }
  }
  geo.clearGroups();
  geo.computeBoundingSphere();
  geoCache.set(key, geo);
  return geo;
}

/** a lit material: texture map (sRGB canvas) times the instance colour */
export const mat = (map: THREE.Texture | null, o: { roughness?: number; metalness?: number; color?: string; emissive?: string; emissiveIntensity?: number; emissiveMap?: THREE.Texture } = {}) =>
  new THREE.MeshStandardMaterial({ map, roughness: o.roughness ?? 0.85, metalness: o.metalness ?? 0, color: o.color ?? "#ffffff",
    emissive: o.emissive ?? "#000000", emissiveIntensity: o.emissiveIntensity ?? 1, emissiveMap: o.emissiveMap ?? null });

// ---------------------------------------------------------------- static instanced pools
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
/** collects instances (position, size multiplier, yaw, colour) and builds one InstancedMesh */
export class Pool {
  m: THREE.Matrix4[] = []; c: THREE.Color[] = [];
  add(pos: V3, scale: V3 | number = 1, rot: V3 | number = 0, color: string | THREE.Color = "#ffffff") {
    const s = typeof scale === "number" ? [scale, scale, scale] : scale;
    const r = typeof rot === "number" ? [0, rot, 0] : rot;
    this.m.push(new THREE.Matrix4().compose(_p.set(...pos), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2])));
    this.c.push(typeof color === "string" ? new THREE.Color(color) : color.clone());
    return this;
  }
  get size() { return this.m.length; }
  build(geo: THREE.BufferGeometry, material: THREE.Material, o: { cast?: boolean; receive?: boolean; noink?: boolean } = {}) {
    const n = Math.max(1, this.m.length);
    const im = new THREE.InstancedMesh(geo, material, n);
    for (let i = 0; i < n; i++) {
      im.setMatrixAt(i, this.m[i] ?? _m.makeScale(0, 0, 0));
      im.setColorAt(i, this.c[i] ?? _c.set("#ffffff"));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = o.cast ?? true; im.receiveShadow = o.receive ?? true;
    if (o.noink) im.layers.set(NOINK);
    im.computeBoundingSphere();
    im.frustumCulled = false;
    return im;
  }
}

/** an InstancedMesh that is re-posed every frame (crowd parts, coins) */
export function liveMesh(geo: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], n: number, o: { cast?: boolean; receive?: boolean; noink?: boolean } = {}) {
  const im = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  im.castShadow = o.cast ?? true; im.receiveShadow = o.receive ?? true;
  im.frustumCulled = false;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (o.noink) im.layers.set(NOINK);
  return im;
}

// ---------------------------------------------------------------- matrix stack for rigs
/** chainable matrix builder: M = parent * T * R * S, all in local units */
export class Xf {
  m = new THREE.Matrix4();
  private static t = new THREE.Matrix4();
  set(m: THREE.Matrix4) { this.m.copy(m); return this; }
  ident() { this.m.identity(); return this; }
  T(x: number, y: number, z: number) { this.m.multiply(Xf.t.makeTranslation(x, y, z)); return this; }
  Rx(a: number) { if (a) this.m.multiply(Xf.t.makeRotationX(a)); return this; }
  Ry(a: number) { if (a) this.m.multiply(Xf.t.makeRotationY(a)); return this; }
  Rz(a: number) { if (a) this.m.multiply(Xf.t.makeRotationZ(a)); return this; }
  S(x: number, y = x, z = x) { this.m.multiply(Xf.t.makeScale(x, y, z)); return this; }
  Q(q: THREE.Quaternion) { this.m.multiply(Xf.t.makeRotationFromQuaternion(q)); return this; }
}
export const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
