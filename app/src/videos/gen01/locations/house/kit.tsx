// Shared building kit for the Millennial's house (L5 exterior, L6 empty room): texture sets, boxes with world-scaled
// UVs, simple models, a sky dome, a panorama backdrop for windows, light-shaft volumes and dust motes.
// Sizes in metres, y up. Everything here is geometry or PBR; anything drawn goes through paint.ts (brush kit).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useAsset, useGLB, loadHDR, PBRSet } from "../../../../engine/assets";
import { NOINK } from "../../../../engine/ink";
import { useStage } from "../../../../engine/context";
import { untone } from "../../../../engine/tone";
import { BR, paintTex } from "../../paint";

export type V3 = [number, number, number];

/** texture set under public/assets/textures/<name>/ : "arm" = color + normal_gl + arm, "rough" = + roughness + ao,
 *  "paint" = normal + roughness + ao only (the colour comes from `color`: painted siding, painted boards) */
export const TX = (name: string, kind: "arm" | "rough" | "paint", extra: Partial<PBRSet> = {}): PBRSet => ({
  ...(kind !== "paint" ? { albedo: `textures/${name}/color.jpg` } : {}),
  normal: `textures/${name}/normal_gl.jpg`,
  ...(kind === "arm" ? { arm: `textures/${name}/arm.jpg` } : { roughness: `textures/${name}/roughness.jpg`, ao: `textures/${name}/ao.jpg` }),
  repeat: [1, 1], ...extra,
});

/** box with UVs in world metres / tile on every face. swapY: on the top/bottom faces u runs along z (roof slabs whose
 *  shingle rows must follow the eave), swapZ: on the front/back faces u runs along y. */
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

/** flat polygon (x, y in metres, counter-clockwise, drawn in the xy plane) extruded `depth` along -z from z = 0; built
 *  by hand (front cap, back cap, sides) with UVs = metres / tile. (ExtrudeGeometry drops the caps in this three build.) */
export function prism(pts: [number, number][], depth: number, tile: number) {
  const P = pts.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(P)) P.reverse();
  const tris = THREE.ShapeUtils.triangulateShape(P, []);
  const pos: number[] = [], uv: number[] = [];
  const v = (x: number, y: number, z: number, u: number, w: number) => { pos.push(x, y, z); uv.push(u / tile, w / tile); };
  for (const [a, b, c] of tris) {
    for (const i of [a, b, c]) v(P[i].x, P[i].y, 0, P[i].x, P[i].y);                  // front cap faces +z
    for (const i of [a, c, b]) v(P[i].x, P[i].y, -depth, -P[i].x, P[i].y);           // back cap faces -z
  }
  for (let i = 0; i < P.length; i++) {
    const A = P[i], B = P[(i + 1) % P.length], L = A.distanceTo(B);
    v(A.x, A.y, 0, 0, 0); v(A.x, A.y, -depth, 0, depth); v(B.x, B.y, -depth, L, depth);
    v(A.x, A.y, 0, 0, 0); v(B.x, B.y, -depth, L, depth); v(B.x, B.y, 0, L, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** plain painted material (trim, doors, pickets) */
export const paint = (color: string, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

/** a GLB placed in the world; `hide` = node names to hide, `onLoad` tweaks the clone once */
export const Model: React.FC<{ path: string; pos: V3; rotY?: number; rot?: V3; scale?: number | V3; hide?: string[]; shadows?: boolean; onLoad?: (g: THREE.Group) => void }> =
  ({ path, pos, rotY = 0, rot, scale = 1, hide, shadows = true, onLoad }) => {
    const g = useGLB(path, { shadows });
    if (!g) return null;
    // once per clone, while rendering: before its first frame (an effect could run after it is drawn)
    if (!prepared.has(g)) {
      prepared.add(g);
      if (hide) g.traverse((o) => { if (hide.includes(o.name)) o.visible = false; });
      onLoad?.(g);
    }
    return <primitive object={g} position={pos} rotation={rot ?? [0, rotY, 0]} scale={scale} />;
  };
const prepared = new WeakSet<THREE.Object3D>();

/** `layers={NOINK_L}`: on NOINK from creation (a ref / layout effect can run after the frame is drawn) */
const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
/** a group that puts its whole subtree on NOINK whenever the renderer updates world matrices, i.e. right before every
 *  draw (ink pass included), so children that mount later are covered from their first frame */
class NoInkGroup extends THREE.Group {
  override updateMatrixWorld(force?: boolean) { this.traverse((o) => o.layers.set(NOINK)); super.updateMatrixWorld(force); }
}

/** puts every mesh of the children on the NOINK layer (no world outlines): glass, beams, dust, backdrops */
export const NoInk: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useMemo(() => new NoInkGroup(), []);
  return <primitive object={g}>{children}</primitive>;
};

// ---------------------------------------------------------------- sky
/** gradient sky dome (on-screen colours), never outlined */
export const SkyDome: React.FC<{ top?: string; horizon?: string; radius?: number }> = ({ top = "#6fa6da", horizon = "#dfeaf2", radius = 300 }) => {
  const mat = useMemo(() => {
    const t = untone(top), h = untone(horizon);
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Vector3(t.r, t.g, t.b) }, uHor: { value: new THREE.Vector3(h.r, h.g, h.b) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.5+0.04,0.0,1.0); gl_FragColor = vec4(mix(uHor,uTop,pow(h,0.75)),1.0); }",
    });
  }, [top, horizon]);
  return <mesh material={mat} renderOrder={-10} layers={NOINK_L}><sphereGeometry args={[radius, 32, 16]} /></mesh>;
};

/** an HDR panorama on a big inside-out sphere (what you see through a window), brightness `gain`, never outlined */
export const PanoBackdrop: React.FC<{ path: string; gain?: number; radius?: number; rotY?: number; center?: V3 }> = ({ path, gain = 1, radius = 60, rotY = 0, center = [0, 0, 0] }) => {
  const hdr = useAsset<THREE.Texture>(`hdr:${path}`, () => loadHDR(path));
  const mat = useMemo(() => {
    if (!hdr) return null;
    const t = hdr.clone();
    t.mapping = THREE.UVMapping; t.needsUpdate = true;
    return new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, fog: false, color: new THREE.Color(gain, gain, gain) });
  }, [hdr, gain]);
  if (!mat) return null;
  return <mesh material={mat} position={center} rotation-y={rotY} renderOrder={-10} layers={NOINK_L}><sphereGeometry args={[radius, 48, 24]} /></mesh>;
};

// ---------------------------------------------------------------- light shaft
const SHAFT_VERT = /* glsl */ `
attribute float aAlong;
varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main() {
  vAlong = aAlong;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SHAFT_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uStrength; uniform float uTime;
varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vW;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
void main() {
  float face = abs(dot(normalize(vN), normalize(vV)));        // faces seen edge-on fade: soft borders
  float edge = smoothstep(0.0, 0.55, face);
  float fade = smoothstep(0.0, 0.12, vAlong) * pow(1.0 - vAlong, 1.6);
  float streak = 0.78 + 0.22 * sin(vW.y * 9.0 + vW.z * 7.0 + uTime * 0.05) * sin(vW.x * 5.0 - vW.z * 3.0);
  float a = uStrength * edge * fade * streak;
  gl_FragColor = vec4(uColor * a, 1.0);
}`;

/** additive god-ray volume: the window rectangle (4 corners, world) extruded along `dir` (direction the light travels)
 *  by `len` m. Depth-tested, so the floor and walls clip it. */
export const LightShaft: React.FC<{ corners: V3[]; dir: V3; len: number; color?: string; strength?: number; f?: number }> = ({ corners, dir, len, color = "#fff0cf", strength = 0.18, f = 0 }) => {
  const geo = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(len);
    const near = corners.map((c) => new THREE.Vector3(...c)), far = near.map((v) => v.clone().add(d));
    // 4 side quads (the window-side and far caps are open: the window is the light source, the floor cuts the end)
    const pos: number[] = [], al: number[] = [];
    for (let i = 0; i < 4; i++) {
      const a = near[i], b = near[(i + 1) % 4], c = far[(i + 1) % 4], e = far[i];
      for (const [v, t] of [[a, 0], [b, 0], [c, 1], [a, 0], [c, 1], [e, 1]] as [THREE.Vector3, number][]) { pos.push(v.x, v.y, v.z); al.push(t); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aAlong", new THREE.Float32BufferAttribute(al, 1));
    g.computeVertexNormals();
    return g;
  }, [JSON.stringify(corners), JSON.stringify(dir), len]); // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SHAFT_VERT, fragmentShader: SHAFT_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uTime: { value: 0 } },
  }), [color, strength]);
  mat.uniforms.uTime.value = f;
  return <mesh geometry={geo} material={mat} renderOrder={5} layers={NOINK_L} />;
};

/** floating dust specks (brush-dabbed sprite) inside a box, drifting slowly; deterministic per frame */
export const DustMotes: React.FC<{ min: V3; max: V3; count?: number; f: number; size?: number; color?: string; seed?: number; inside?: (p: THREE.Vector3) => number }> =
  ({ min, max, count = 90, f, size = 0.012, color = "#fff6dc", seed = 7, inside }) => {
    const tex = useMemo(() => paintTex("dust-mote", 64, 64, (g) => {
      g.clearRect(0, 0, 64, 64);
      for (let i = 0; i < 4; i++) BR.dab(g, 32, 32, 26 - i * 6, 24 - i * 5.5, `rgba(255,255,255,${0.18 + i * 0.2})`, 3 + i);
    }), []);
    const pts = useMemo(() => {
      const r = BR.rng(seed);
      return Array.from({ length: count }, () => ({ p: [r(), r(), r()], ph: r() * 6.28, sp: 0.4 + r() }));
    }, [count, seed]);
    const geo = useMemo(() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
      g.setAttribute("aA", new THREE.Float32BufferAttribute(new Float32Array(count), 1));
      return g;
    }, [count]);
    const mat = useMemo(() => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: tex }, uSize: { value: size }, uColor: { value: new THREE.Color(color) }, uPxH: { value: 1920 } },
      vertexShader: `attribute float aA; varying float vA; uniform float uSize; uniform float uPxH;
        void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * projectionMatrix[1][1] * 0.5 * uPxH / -mv.z; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uColor; varying float vA;
        void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(uColor * a, 1.0); }`,
    }), [tex, size, color]);
    mat.uniforms.uPxH.value = useStage().pxH;
    const P = geo.attributes.position as THREE.BufferAttribute, A = geo.attributes.aA as THREE.BufferAttribute, v = new THREE.Vector3();
    pts.forEach((d, i) => {
      const t = f / 30;
      const x = min[0] + (max[0] - min[0]) * ((d.p[0] + 0.012 * t * d.sp + 0.02 * Math.sin(t * 0.7 + d.ph)) % 1);
      const y = min[1] + (max[1] - min[1]) * (((d.p[1] + 0.008 * t * d.sp) % 1 + 1) % 1);
      const z = min[2] + (max[2] - min[2]) * ((d.p[2] + 0.02 * Math.cos(t * 0.5 + d.ph * 1.3) + 1) % 1);
      v.set(x, y, z);
      P.setXYZ(i, x, y, z);
      const tw = 0.55 + 0.45 * Math.sin(t * 2.1 * d.sp + d.ph);
      A.setX(i, (inside ? inside(v) : 1) * tw);
    });
    P.needsUpdate = true; A.needsUpdate = true;
    return <points geometry={geo} material={mat} renderOrder={6} frustumCulled={false} layers={NOINK_L} />;
  };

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
  done(): Record<string, THREE.BufferGeometry> {
    const out: Record<string, THREE.BufferGeometry> = {};
    for (const [k, list] of this.parts) out[k] = mergeGeometries(list, false)!;
    return out;
  }
}
