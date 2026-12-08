// Video 03 screens: shared helpers for the phone props (owner: screens agent).
// Re-exports the video-01/02 kits (imported, not edited): brush helpers (gen01 genz/draw), the redraw-on-key canvas
// texture and unlit card materials (gen02 genz/tex), the emissive screen material and rounded-rect geometry
// (gen01 PhoneScreens). Adds: a cached static-layer canvas, a soft radial sprite texture, phone-local <-> world maths.
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { B, C, DISPLAY, HAND, INK, PAPER, clamp01, easeIn, easeOut, hash, lerp, panel, pop, rect, rrect, smoothstep, text, textW } from "../../../gen01/locations/genz/draw";
import type { Pt } from "../../../gen01/locations/genz/draw";
import { DrawTexture, NOINK_L, cardMat, useDrawTexture, worldCard } from "../../../gen02/locations/genz/tex";
import { makeScreenMaterial, roundRectPlane, roundRectShape, useScreenRes } from "../../../gen01/locations/PhoneScreens";

export { B, C, DISPLAY, HAND, INK, PAPER, clamp01, easeIn, easeOut, hash, lerp, panel, pop, rect, rrect, smoothstep, text, textW };
export type { Pt, V3 };
export { DrawTexture, NOINK_L, cardMat, useDrawTexture, worldCard, makeScreenMaterial, roundRectPlane, roundRectShape, useScreenRes };

/** a painted layer drawn once per (key, k) into its own canvas and reused (static map art under per-frame overlays) */
const layers = new Map<string, HTMLCanvasElement>();
export function layer(key: string, w: number, h: number, k: number, draw: (g: CanvasRenderingContext2D) => void) {
  const id = `${key}|${w}x${h}|${k}`;
  let cv = layers.get(id);
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    const g = cv.getContext("2d")!;
    g.setTransform(k, 0, 0, k, 0, 0);
    draw(g);
    layers.set(id, cv);
    if (layers.size > 48) { const first = layers.keys().next().value; if (first !== undefined) layers.delete(first); }
  }
  return cv;
}
/** paste a cached layer at design (x, y, w, h) on a context pre-scaled by k */
export function paste(g: CanvasRenderingContext2D, cv: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  g.drawImage(cv, x, y, w, h);
}

/** current pre-scale of a context (texels per design unit) */
export const ctxScale = (g: CanvasRenderingContext2D) => { const m = g.getTransform(); return Math.hypot(m.a, m.b) || 1; };

let softTex: THREE.CanvasTexture | null = null;
/** white soft disc (light falloff, not a drawn thing): for glows and contact shadows */
export function softDisc() {
  if (softTex) return softTex;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 63);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.55)"); r.addColorStop(0.7, "rgba(255,255,255,0.14)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  softTex = new THREE.CanvasTexture(cv); softTex.colorSpace = THREE.SRGBColorSpace;
  return softTex;
}
const shadowTexes = new Map<string, THREE.CanvasTexture>();
/** soft contact shadow of a rounded rect (aspect w : h), white outside (for multiply blending) */
export function softRectShadow(aspect: number, soft = 0.18) {
  const key = `${aspect.toFixed(3)}|${soft}`;
  let t = shadowTexes.get(key);
  if (t) return t;
  const H = 256, W = Math.round(H / aspect), cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  const pad = H * soft;
  g.filter = `blur(${(pad * 0.45).toFixed(1)}px)`;
  g.fillStyle = "rgb(70,66,72)";
  const x = pad, y = pad, w = W - pad * 2, h = H - pad * 2, r = Math.min(w, h) * 0.25;
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  shadowTexes.set(key, t);
  return t;
}
/** multiply-blend material for contact shadows (white = no change) */
export const multiplyMat = (map: THREE.Texture, opacity = 1) => new THREE.ShaderMaterial({
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: `uniform sampler2D map; uniform float uK; varying vec2 vUv; void main() { gl_FragColor = vec4( mix( vec3( 1.0 ), texture2D( map, vUv ).rgb, uK ), 1.0 ); }`,
  uniforms: { map: { value: map }, uK: { value: opacity } },
  transparent: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});

// ---------------------------------------------------------------- phone-local <-> world
const _o = new THREE.Object3D(), _v = new THREE.Vector3();
/** world point of a phone-local point (metres) for a phone at pos / rot (Euler XYZ) / scale */
export function localToWorld(pos: V3, rot: V3, scale: number, p: V3): V3 {
  _o.position.set(...pos); _o.rotation.set(rot[0], rot[1], rot[2]); _o.scale.setScalar(scale); _o.updateMatrixWorld(true);
  _v.set(...p).applyMatrix4(_o.matrixWorld);
  return [_v.x, _v.y, _v.z];
}
/** world direction of a phone-local direction */
export function localDir(rot: V3, d: V3): V3 {
  _o.position.set(0, 0, 0); _o.rotation.set(rot[0], rot[1], rot[2]); _o.scale.setScalar(1); _o.updateMatrixWorld(true);
  _v.set(...d).transformDirection(_o.matrixWorld);
  return [_v.x, _v.y, _v.z];
}
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** keyed value at frame f: a value, or [[frame, value], ...] (sorted) -> the last key at or before f */
export function keyed<T>(v: T | [number, T][], f: number): T {
  if (!Array.isArray(v) || !v.length || !Array.isArray(v[0])) return v as T;
  const k = v as [number, T][];
  let out = k[0][1];
  for (const [f0, x] of k) if (f >= f0) out = x;
  return out;
}
/** frame of the last key at or before f (or -1e9) */
export function keyedSince<T>(v: T | [number, T][], f: number): number {
  if (!Array.isArray(v) || !v.length || !Array.isArray(v[0])) return -1e9;
  let s = -1e9;
  for (const [f0] of v as [number, T][]) if (f >= f0) s = f0;
  return s;
}
