// Video 03 street kit: a COPY of the video-01 house kit (gen01/locations/house/kit.tsx: texture sets, world-scaled
// boxes, prisms, painted materials, GLB models, NoInk group, merged-geometry builder) plus the gen02 helpers (seeded
// random, instancing, transform matrices, glow materials) and a few new pieces for the street: slabs with holes
// (facades with real window openings), a sunset / dusk sky dome with a sun glow and clouds, a soft halo sprite.
// Sizes in metres, y up. Anything drawn goes through the brush kit (gen01/paint.ts -> characters/brush.js).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useGLB, PBRSet } from "../../../../../engine/assets";
import { NOINK } from "../../../../../engine/ink";
import { untone } from "../../../../../engine/tone";
export { BR, paintTex, DISPLAY, HAND } from "../../../../gen01/paint";

export type V3 = [number, number, number];
export type Pt = [number, number];

/** texture set under public/assets/textures/<name>/ : "arm" = color + normal_gl + arm, "rough" = + roughness + ao,
 *  "paint" = normal + roughness + ao only (the colour comes from `color`: painted siding, painted boards) */
export const TX = (name: string, kind: "arm" | "rough" | "paint", extra: Partial<PBRSet> = {}): PBRSet => ({
  ...(kind !== "paint" ? { albedo: `textures/${name}/color.jpg` } : {}),
  normal: `textures/${name}/normal_gl.jpg`,
  ...(kind === "arm" ? { arm: `textures/${name}/arm.jpg` } : { roughness: `textures/${name}/roughness.jpg`, ao: `textures/${name}/ao.jpg` }),
  repeat: [1, 1], ...extra,
});

/** box with UVs in world metres / tile on every face. swapY: on the top/bottom faces u runs along z, swapZ: on the
 *  front/back faces u runs along y. */
export function worldBox(w: number, h: number, d: number, tile: number, { swapY = false, swapZ = false, flipV = false } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const u0 = uv.getX(i), v0 = flipV ? 1 - uv.getY(i) : uv.getY(i);
    if (ay > 0.5) { if (swapY) uv.setXY(i, (v0 * d) / tile, (u0 * w) / tile); else uv.setXY(i, (u0 * w) / tile, (v0 * d) / tile); }
    else if (ax > 0.5) uv.setXY(i, (u0 * d) / tile, (v0 * h) / tile);
    else if (az > 0.5 && swapZ) uv.setXY(i, (v0 * h) / tile, (u0 * w) / tile);
    else uv.setXY(i, (u0 * w) / tile, (v0 * h) / tile);
  }
  return geo;
}

/** flat polygon (x, y metres, drawn in the xy plane) extruded `depth` along -z from z = 0, UVs = metres / tile */
export function prism(pts: Pt[], depth: number, tile: number) {
  return slab(pts, [], depth, tile);
}

/** a flat slab with HOLES (a facade with real window openings): outer polygon + hole polygons in the xy plane,
 *  extruded `depth` along -z from z = 0; caps, outer sides and the hole reveals (normals into the openings). */
export function slab(outer: Pt[], holes: Pt[][], depth: number, tile: number) {
  const O = outer.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(O)) O.reverse();
  const H = holes.map((h) => { const p = h.map(([x, y]) => new THREE.Vector2(x, y)); if (!THREE.ShapeUtils.isClockWise(p)) p.reverse(); return p; });
  const tris = THREE.ShapeUtils.triangulateShape(O, H);
  const all = [...O, ...H.flat()];
  const pos: number[] = [], uv: number[] = [];
  const v = (x: number, y: number, z: number, u: number, w: number) => { pos.push(x, y, z); uv.push(u / tile, w / tile); };
  for (const [a, b, c] of tris) {
    for (const i of [a, b, c]) v(all[i].x, all[i].y, 0, all[i].x, all[i].y);
    for (const i of [a, c, b]) v(all[i].x, all[i].y, -depth, -all[i].x, all[i].y);
  }
  for (const loop of [O, ...H]) {
    for (let i = 0; i < loop.length; i++) {
      const A = loop[i], B = loop[(i + 1) % loop.length], L = A.distanceTo(B);
      v(A.x, A.y, 0, 0, 0); v(A.x, A.y, -depth, 0, depth); v(B.x, B.y, -depth, L, depth);
      v(A.x, A.y, 0, 0, 0); v(B.x, B.y, -depth, L, depth); v(B.x, B.y, 0, L, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
export const rectPts = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** plain painted material (trim, doors, pickets) */
export const paint = (color: string, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
/** a standard material with metalness */
export const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
/** emissive "light source" material (lamp glass, bulbs): black base, glowing colour (>= 3 blooms) */
export const glow = (color: string, intensity: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: "#000000", emissive: color, emissiveIntensity: intensity, roughness: 1, ...extra });

/** a GLB placed in the world */
export const Model: React.FC<{ path: string; pos: V3; rotY?: number; rot?: V3; scale?: number | V3; shadows?: boolean }> =
  ({ path, pos, rotY = 0, rot, scale = 1, shadows = true }) => {
    const g = useGLB(path, { shadows });
    if (!g) return null;
    return <primitive object={g} position={pos} rotation={rot ?? [0, rotY, 0]} scale={scale} />;
  };

/** `layers={NOINK_L}`: on NOINK from creation */
export const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
class NoInkGroup extends THREE.Group {
  override updateMatrixWorld(force?: boolean) { this.traverse((o) => o.layers.set(NOINK)); super.updateMatrixWorld(force); }
}
/** puts every mesh of the children on the NOINK layer (no world outlines): glass, glows, wires seen edge-on */
export const NoInk: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useMemo(() => new NoInkGroup(), []);
  return <primitive object={g}>{children}</primitive>;
};

// ---------------------------------------------------------------- small math helpers (gen02 wh/kit copies)
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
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

/** tube along points (wires, pipes, arms) */
export const tube = (pts: V3[], r: number, seg = 24, rad = 6, smoothCurve = true) => {
  const c = smoothCurve ? new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))) : new THREE.CurvePath<THREE.Vector3>();
  if (!smoothCurve) for (let i = 1; i < pts.length; i++) (c as THREE.CurvePath<THREE.Vector3>).add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1]), new THREE.Vector3(...pts[i])));
  return new THREE.TubeGeometry(c as THREE.Curve<THREE.Vector3>, seg, r, rad, false);
};
/** sagging wire between two points (catenary-ish parabola), `sag` m at the middle */
export const sagPts = (a: V3, b: V3, sag: number, n = 12): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as V3; });

/** lathe from [radius, y] pairs */
export const lathe = (pts: [number, number][], seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// ---------------------------------------------------------------- static geometry builder
/** collects transformed pieces per material key and merges them: one draw call per material for a whole facade */
export class Build {
  private parts = new Map<string, THREE.BufferGeometry[]>();
  private frame = new THREE.Matrix4();
  /** run fn with every piece placed relative to (pos, rotation about y) */
  at(pos: V3, rotY: number, fn: () => void) {
    const prev = this.frame.clone();
    this.frame.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1)));
    fn();
    this.frame.copy(prev);
    return this;
  }
  add(key: string, geo: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    g.clearGroups();
    g.applyMatrix4(this.frame.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale))));
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key)!.push(g);
    return this;
  }
  /** box of w x h x d centred at pos (world-scaled UVs, `tile` m) */
  box(key: string, w: number, h: number, d: number, pos: V3, rot: V3 = [0, 0, 0], tile = 1, opts: Parameters<typeof worldBox>[4] = {}) {
    return this.add(key, worldBox(w, h, d, tile, opts), pos, rot);
  }
  has(key: string) { return this.parts.has(key); }
  done(): Record<string, THREE.BufferGeometry> {
    const out: Record<string, THREE.BufferGeometry> = {};
    for (const [k, list] of this.parts) out[k] = mergeGeometries(list, false)!;
    return out;
  }
}

// ---------------------------------------------------------------- sky
const SKY_FRAG = /* glsl */ `
uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uLow; uniform vec3 uSun; uniform vec3 uGlow; uniform vec3 uCloud; uniform vec3 uCloudLit;
uniform float uGlowK; uniform float uDisc; uniform float uClouds;
varying vec3 vP;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), u.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
void main(){
  vec3 d = normalize(vP);
  float h = clamp(d.y * 1.4 + 0.02, 0.0, 1.0);
  vec3 c = mix(uHor, uTop, pow(h, 0.6));
  if (d.y < 0.0) c = mix(uHor, uLow, clamp(-d.y * 6.0, 0.0, 1.0));
  float sd = max(dot(d, normalize(uSun)), 0.0);
  float hz = 1.0 - clamp(abs(d.y) * 2.2, 0.0, 1.0);
  c += uGlow * (pow(sd, 6.0) * 0.55 + pow(sd, 40.0) * 0.9) * uGlowK * (0.35 + 0.65 * hz);
  c += uGlow * pow(sd, 900.0) * uDisc;
  if (uClouds > 0.0 && d.y > 0.0) {
    vec2 q = d.xz / (d.y + 0.12) * vec2(0.55, 1.6);
    float cl = smoothstep(0.52, 0.78, fbm(q * 1.3 + vec2(3.0, 1.0))) * smoothstep(0.0, 0.08, d.y) * (1.0 - smoothstep(0.35, 0.8, d.y));
    vec3 cc = mix(uCloud, uCloudLit, pow(sd, 3.0) * 0.9 + 0.1);
    c = mix(c, cc, cl * uClouds);
  }
  gl_FragColor = vec4(c, 1.0);
}`;
export type SkyProps = { top: string; horizon: string; low?: string; sun: V3; glow?: string; glowK?: number; disc?: number; clouds?: number; cloud?: string; cloudLit?: string; radius?: number };
/** gradient sky dome (on-screen colours) with a sun glow and thin cloud streaks; never outlined */
export const StreetSky: React.FC<SkyProps> = ({ top, horizon, low, sun, glow: gl = "#ffb070", glowK = 1, disc = 0, clouds = 0.6, cloud = "#8f7f98", cloudLit = "#ffb48a", radius = 900 }) => {
  const mat = useMemo(() => {
    const v = (c: string) => { const t = untone(c); return new THREE.Vector3(t.r, t.g, t.b); };
    const glw = new THREE.Color(gl);
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: v(top) }, uHor: { value: v(horizon) }, uLow: { value: v(low ?? horizon) }, uSun: { value: new THREE.Vector3(...sun) },
        uGlow: { value: new THREE.Vector3(glw.r, glw.g, glw.b) }, uGlowK: { value: glowK }, uDisc: { value: disc },
        uClouds: { value: clouds }, uCloud: { value: v(cloud) }, uCloudLit: { value: v(cloudLit) },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }",
      fragmentShader: SKY_FRAG,
    });
  }, [top, horizon, low, JSON.stringify(sun), gl, glowK, disc, clouds, cloud, cloudLit]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh material={mat} renderOrder={-10} layers={NOINK_L} frustumCulled={false}><sphereGeometry args={[radius, 48, 24]} /></mesh>;
};

// ---------------------------------------------------------------- soft halo (camera-facing glow around a light source)
let haloTex: THREE.CanvasTexture | null = null;
const haloTexture = () => {
  if (haloTex) return haloTex;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,0.55)"); r.addColorStop(0.45, "rgba(255,255,255,0.12)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  haloTex = new THREE.CanvasTexture(cv);
  return haloTex;
};
/** additive glow billboard (a light's halo in the air at dusk); `k` 0..1 */
export const Halo: React.FC<{ pos: V3; size: number; color: string; k: number }> = ({ pos, size, color, k }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: haloTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }), [color]);
  mat.opacity = k;
  if (k <= 0.001) return null;
  return <sprite material={mat} position={pos} scale={[size, size, size]} layers={NOINK_L} renderOrder={6} />;
};
