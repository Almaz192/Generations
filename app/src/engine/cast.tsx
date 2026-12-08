// Characters as lit cards in the 3D world (template cast.ts / cardshade.ts, simplified).
//  - drawn by the "Ink & colour" style (characters/styles/inkcolor.js) into a 300x520 cell (centre x 150, soles y 500)
//    on a canvas whose resolution follows the on-screen size; one cached texture per distinct drawing (every option is
//    in the key), so a held pose costs nothing after its first frame;
//  - billboard turned to the camera around the vertical axis, on the NOINK layer (the world ink never outlines it);
//  - shading: the painted colours times a gentle key-light tint and a far-side gradient, then the inverse of the
//    Neutral tone map, so on screen the card shows the painted colours (no wash-out);
//  - soft multiply contact shadow under the feet; deterministic auto-blink.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import * as STYLE_MOD from "../../../characters/styles/inkcolor.js";
import { GENS as GENS_RAW } from "../../../characters/gens.js";
import { useStage } from "./context";
import { NOINK } from "./ink";
import { CARD_LOOK } from "./looks";
import { canvasTexture, screenPx, tierFor } from "./texcache";
import { UNTONE_GLSL } from "./tone";
import { glide, numAt } from "./camera";
import type { NumAnim } from "./camera";
import type { V3 } from "./camera";

// ---------------- style contract ----------------
export type GenId = "alpha" | "z" | "millennial" | "x" | "boomer";
export type Gen = { id: GenId; label: string; years: string; age: number; sex: string; cues: string };
export const GENS = GENS_RAW as unknown as Gen[];
export const genOf = (id: GenId) => { const g = GENS.find((x) => x.id === id); if (!g) throw new Error(`cast: unknown gen "${id}"`); return g; };
type HeadBox = { cx: number; cy: number; r: number };
type Style = {
  drawCharacter: (g: CanvasRenderingContext2D, gen: Gen, o: Record<string, unknown>) => void;
  headBox: (gen: Gen) => HeadBox;
  seatY?: (gen: Gen, pose?: string) => number;
};
const STYLE = STYLE_MOD as unknown as Style;
export const CELL = { w: 300, h: 520, cx: 150, sole: 500 };
/** metres per design unit: the millennial (crown ~y 116) is ~1.77 m; the cell is 2.39 m tall */
export const MPU = 0.0046;
const crownY = (gen: Gen) => { const hb = STYLE.headBox(gen); return hb.cy - hb.r; };
/** metres per design unit for a card: natural drawn proportions, or `height` = sole-to-crown height in m */
export const mpuOf = (id: GenId, height?: number, scale = 1) => (height ? height / (CELL.sole - crownY(genOf(id))) : MPU) * scale;

// ---------------- blinking ----------------
/** 0..1 hash */
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const LID = [0.5, 1, 1, 0.5];
/** eyelid at frame f: 4-frame blinks (half, shut, shut, half) every 15-69 f, plus a forced blink across every frame in
 *  `changes` (its shut frames cover the swap: the blink starts one frame before). Deterministic per `seed`. */
export function blinkAt(f: number, seed: number, changes: number[] = []) {
  for (const c of changes) { const k = f - c + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(seed, 9));
  for (let n = 0; s <= f && n < 2000; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += 15 + Math.round(54 * hh(seed * 31 + n, 13));
  }
  return 0;
}
export type Keyed<T> = T | [number, T][];
/** value at frame f of a constant or of keys [[frame, value], ...] (sorted), plus the frames where it changes */
export function keyedAt<T>(v: Keyed<T> | undefined, f: number): { v: T | undefined; changes: number[] } {
  if (!Array.isArray(v) || (v.length && !Array.isArray(v[0]))) return { v: v as T | undefined, changes: [] };
  const keys = v as [number, T][];
  let cur: T | undefined = keys.length ? keys[0][1] : undefined;
  const changes: number[] = [];
  for (let i = 0; i < keys.length; i++) {
    if (i > 0 && JSON.stringify(keys[i][1]) !== JSON.stringify(keys[i - 1][1])) changes.push(keys[i][0]);
    if (keys[i][0] <= f) cur = keys[i][1];
  }
  return { v: cur, changes };
}

// ---------------- motion helpers ----------------
/** a small step toward the camera: forward offset (m) and hop height (m) over `dur` frames from `start` */
export function stepForward(f: number, start: number, { dist = 0.35, hop = 0.07, dur = 8 } = {}) {
  const u = Math.min(1, Math.max(0, (f - start) / dur));
  return { fwd: dist * glide(u), hop: f >= start && u < 1 ? hop * Math.sin(Math.PI * u) : 0, u };
}
/** pos moved `d` metres toward the camera position (horizontal) */
export const toward = (pos: V3, camPos: V3, d: number): V3 => {
  const dx = camPos[0] - pos[0], dz = camPos[2] - pos[2], l = Math.hypot(dx, dz) || 1;
  return [pos[0] + (dx / l) * d, pos[1], pos[2] + (dz / l) * d];
};
/** world point just above a card's head (for counters / labels). Pass camPos to centre it on the drawn head (heads are
 *  not always at the cell centre, e.g. the stooping boomer); flip = the card is mirrored. */
export const headTop = (gen: GenId, pos: V3, { height, scale = 1, gap = 0.16, camPos, flip = false }: { height?: number; scale?: number; gap?: number; camPos?: V3; flip?: boolean } = {}): V3 => {
  const g = genOf(gen), mpu = mpuOf(gen, height, scale), y = pos[1] + (CELL.sole - crownY(g)) * mpu + gap;
  if (!camPos) return [pos[0], y, pos[2]];
  const yaw = Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]), dx = (STYLE.headBox(g).cx - CELL.cx) * mpu * (flip ? -1 : 1);
  return [pos[0] + Math.cos(yaw) * dx, y, pos[2] - Math.sin(yaw) * dx];
};

// ---------------- materials ----------------
const CARD_VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const CARD_FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map;
uniform vec3 uTint;      // key-light colour share (luma-normalised)
uniform float uSide;     // -1..1: key light from the card's screen left / right
uniform float uFront;    // key light in front of (+) or behind (-) the card
uniform float uGrad;     // far-side gradient strength (look x key)
uniform vec3 uSideTint;  // cool tint on the far side
uniform float uGain;
uniform vec3 uMul;       // per-card multiply: user tint x user gain (deep shade, a cool wash ...)
uniform vec4 uHead;      // head zone in uv: cx, cy, rx, ry
uniform float uFlip;
varying vec2 vUv;
${UNTONE_GLSL}
void main() {
  vec2 tuv = vec2( mix( vUv.x, 1.0 - vUv.x, uFlip ), vUv.y );
  vec4 tx = texture2D( map, tuv );
  if ( tx.a < 0.03 ) discard;
  vec3 c = tx.rgb * uTint;
  vec2 hc = vec2( mix( uHead.x, 1.0 - uHead.x, uFlip ), uHead.y );
  float head = 1.0 - smoothstep( 0.9, 1.25, length( ( vUv - hc ) / uHead.zw ) );
  float cx = mix( 0.5, hc.x, head ), hw = mix( 0.2, uHead.z, head );
  float t = clamp( ( vUv.x - cx ) / hw, -1.0, 1.0 ) * uSide;            // +1 = edge facing the key light
  float dark = smoothstep( -0.15, 0.9, -t ) * abs( uSide );
  float g = uGrad * mix( 0.16, 0.12, head );
  c *= ( 1.0 - g * dark ) * mix( vec3( 1.0 ), uSideTint, dark * min( uGrad, 1.5 ) * 0.5 );
  c *= 1.0 + 0.04 * smoothstep( 0.0, 0.9, t ) * abs( uSide );
  c *= mix( 0.9, 1.0, smoothstep( -0.4, 0.2, uFront ) ) * uGain * uMul;
  gl_FragColor = vec4( untoneNeutral( c ), tx.a );
  #include <fog_fragment>
}`;
const BLOB_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uK; varying vec2 vUv;
void main() { gl_FragColor = vec4( mix( vec3( 1.0 ), texture2D( map, vUv ).rgb, uK ), 1.0 ); }`;
const BLOB_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;

const BODY = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5 - (CELL.h - CELL.sole) / CELL.h, 0); return g; })();
const FLAT = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })();
const blank = new THREE.Texture();

let blobTex: THREE.CanvasTexture | null = null;
/** soft contact pool, drawn once: white outside (multiply = no change), violet-grey core */
const blobTexture = () => {
  if (blobTex) return blobTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgb(118,116,138)"); r.addColorStop(0.45, "rgb(170,168,186)"); r.addColorStop(1, "rgb(255,255,255)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(cv);
  blobTex.colorSpace = THREE.SRGBColorSpace; blobTex.generateMipmaps = false; blobTex.minFilter = THREE.LinearFilter;
  return blobTex;
};

class CardObj {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; dmat: THREE.MeshDepthMaterial;
  blob: THREE.Mesh; bmat: THREE.ShaderMaterial; root = new THREE.Group();
  right = new THREE.Vector3(); normal = new THREE.Vector3();
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        map: { value: blank }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSide: { value: 0 }, uFront: { value: 1 }, uGrad: { value: 1 },
        uSideTint: { value: new THREE.Vector3(0.92, 0.9, 0.98) }, uGain: { value: 1 }, uMul: { value: new THREE.Vector3(1, 1, 1) }, uHead: { value: new THREE.Vector4(0.5, 0.65, 0.2, 0.12) }, uFlip: { value: 0 },
      }]),
    });
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = 2;
    this.mesh.onBeforeRender = (_r, scene) => this.light(scene);
    this.bmat = new THREE.ShaderMaterial({
      vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG, uniforms: { map: { value: blobTexture() }, uK: { value: 1 } },
      transparent: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.blob = new THREE.Mesh(FLAT, this.bmat);
    this.blob.layers.set(NOINK);
    this.blob.renderOrder = 1;
    this.root.add(this.mesh, this.blob);
  }
  /** key light (the scene's light named "key", else the first directional light) -> side / front / tint uniforms */
  private light(scene: THREE.Scene) {
    const u = this.mat.uniforms;
    let key = scene.getObjectByName("key") as THREE.DirectionalLight | undefined;
    if (!key || !(key as THREE.DirectionalLight).isDirectionalLight) {
      key = undefined;
      scene.traverse((o) => { if (!key && (o as THREE.DirectionalLight).isDirectionalLight) key = o as THREE.DirectionalLight; });
    }
    if (!key) { u.uSide.value = 0; u.uFront.value = 1; (u.uTint.value as THREE.Vector3).set(1, 1, 1); return; }
    const d = _a.setFromMatrixPosition(key.matrixWorld).sub(_b.setFromMatrixPosition(key.target.matrixWorld)).normalize();
    const s = d.dot(this.right);
    u.uSide.value = Math.sign(s) * Math.min(1, Math.abs(s) / 0.35);
    u.uFront.value = d.dot(this.normal);
    const c = key.color, l = Math.max(0.05, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b), k = this.tintK;
    const t = _c.set(1 + (c.r / l - 1) * k, 1 + (c.g / l - 1) * k, 1 + (c.b / l - 1) * k);
    const tl = 0.2126 * t.x + 0.7152 * t.y + 0.0722 * t.z;
    (u.uTint.value as THREE.Vector3).copy(t.multiplyScalar(1 / Math.pow(Math.max(tl, 0.2), 0.8)));
  }
  tintK = 0.25;
  dispose() { this.mat.dispose(); this.dmat.dispose(); this.bmat.dispose(); }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _col = new THREE.Color();

// ---------------- <Card> ----------------
export type CardProps = {
  gen: GenId;
  pos: V3;                      // soles (ground contact) in metres
  expr?: Keyed<string>;         // "neutral" | "shock" | ... or keys [[frame, expr], ...] (absolute frames); a change forces a blink
  pose?: Keyed<string>;
  prop?: string | null;
  look?: number | string;       // gaze, passed to the style
  mouth?: Keyed<string>;
  headDy?: number;              // head bob in design units
  colors?: Record<string, string>;
  blink?: number | false;       // eyelid override 0..1; false = never blink; omitted = auto
  seed?: number;                // drawing + blink seed (default: the gen's index + 1, like the character board)
  height?: number;              // sole-to-crown height in m (default: drawn proportions, millennial ~1.77 m)
  scale?: number;               // extra size multiplier
  flip?: boolean;               // mirror the drawing
  yaw?: number;                 // extra yaw in radians on top of facing the camera
  shadow?: number;              // contact shadow strength 0..1 (default 1)
  shadowY?: number;             // ground height for the contact shadow (default: pos y)
  castShadow?: boolean;         // real silhouette shadow from the key light (default false)
  gain?: NumAnim;               // brightness multiplier: number, f => number, or tweened keys [[frame, value], ...] (0.5 = deep shade)
  tint?: string;                // multiply colour (sRGB hex), e.g. "#9fb0dc" for a cool shade wash
  extra?: Record<string, unknown>; // any other drawCharacter option, passed through (and keyed)
};

const q = (v: number, n = 100) => Math.round(v * n) / n;

export const Card: React.FC<CardProps> = (p) => {
  const st = useStage();
  const obj = useMemo(() => new CardObj(), []);
  useEffect(() => () => obj.dispose(), [obj]);
  const gen = genOf(p.gen), f = st.f, cam = st.cam;
  const seed = p.seed ?? GENS.findIndex((g) => g.id === p.gen) + 1;
  const ex = keyedAt(p.expr, f), po = keyedAt(p.pose, f), mo = keyedAt(p.mouth, f);
  const lid = p.blink === false ? 0 : typeof p.blink === "number" ? p.blink : blinkAt(f, seed * 13 + 7, [...ex.changes, ...po.changes]);
  const opts: Record<string, unknown> = { expr: ex.v ?? "neutral", seed };
  if (lid) opts.blink = lid;
  if (po.v !== undefined) opts.pose = po.v;
  if (p.prop !== undefined) opts.prop = p.prop;
  if (p.look !== undefined) opts.look = typeof p.look === "number" ? q(p.look, 20) : p.look;
  if (mo.v !== undefined) opts.mouth = mo.v;
  if (p.headDy) opts.headDy = q(p.headDy, 2);
  if (p.colors) opts.colors = p.colors;
  if (p.extra) Object.assign(opts, p.extra);

  // size and texture tier from the on-screen height
  const mpu = mpuOf(p.gen, p.height, p.scale ?? 1), W = CELL.w * mpu, H = CELL.h * mpu;
  const [x, y, z] = p.pos;
  const d = Math.hypot(cam.pos[0] - x, cam.pos[1] - (y + H * 0.45), cam.pos[2] - z);
  const k = tierFor(CELL.h, screenPx(H, d, cam.fov, st.pxH));
  const tex = canvasTexture(`card|${p.gen}|${JSON.stringify(opts)}`, Math.round(CELL.w * k), Math.round(CELL.h * k), k, f,
    (g) => STYLE.drawCharacter(g, gen, opts));

  // billboard: yaw toward the camera position
  const yaw = Math.atan2(cam.pos[0] - x, cam.pos[2] - z) + (p.yaw ?? 0);
  obj.mesh.position.set(x, y, z);
  obj.mesh.rotation.set(0, yaw, 0);
  obj.mesh.scale.set(W, H, 1);
  obj.right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  obj.normal.set(Math.sin(yaw), 0, Math.cos(yaw));
  obj.mesh.castShadow = !!p.castShadow;
  const u = obj.mat.uniforms, hb = STYLE.headBox(gen), cl = CARD_LOOK[st.look];
  u.map.value = tex; obj.dmat.map = tex;
  (u.uHead.value as THREE.Vector4).set(hb.cx / CELL.w, 1 - hb.cy / CELL.h, (hb.r * 1.1) / CELL.w, (hb.r * 1.1) / CELL.h);
  u.uFlip.value = p.flip ? 1 : 0;
  u.uGrad.value = cl.grad; u.uGain.value = cl.gain; obj.tintK = cl.tint;
  const ug = numAt(p.gain, f, 1), tc = p.tint ? _col.set(p.tint) : _col.setRGB(1, 1, 1); // THREE.Color = linear
  (u.uMul.value as THREE.Vector3).set(tc.r * ug, tc.g * ug, tc.b * ug);

  // contact shadow: shrinks and fades while the card is in the air
  const gy = p.shadowY ?? y, air = Math.max(0, y - gy), sk = (p.shadow ?? 1) * Math.max(0, 1 - air / 0.4);
  obj.blob.visible = sk > 0.01;
  const bw = W * 0.42 * (1 - Math.min(0.4, air)), bd = bw * 0.5;
  obj.blob.position.set(x, gy + 0.004, z);
  obj.blob.rotation.set(0, yaw, 0);
  obj.blob.scale.set(bw, 1, bd);
  obj.bmat.uniforms.uK.value = sk;
  return <primitive object={obj.root} dispose={null} />;
};

/** a card sitting on a seat: `seat` = the seat surface point under the character. Uses the style's seatY(gen, pose)
 *  (design y of the sitting contact) when the style exports it, otherwise the soles go on the seat height. */
export const SeatedCard: React.FC<Omit<CardProps, "pos"> & { seat: V3; floorY?: number }> = ({ seat, floorY, pose = "sit", ...p }) => {
  const g = genOf(p.gen), pv = keyedAt(pose, 0).v;
  const sy = (STYLE.seatY ? STYLE.seatY(g, typeof pv === "string" ? pv : "sit") : null) ?? CELL.sole;   // style returns null for poses without a seat
  const mpu = mpuOf(p.gen, p.height, p.scale ?? 1);
  const pos: V3 = [seat[0], seat[1] - (CELL.sole - sy) * mpu, seat[2]];
  return <Card {...p} pose={pose} pos={pos} shadowY={floorY ?? pos[1]} shadow={p.shadow ?? (floorY === undefined ? 0 : 0.6)} />;
};
