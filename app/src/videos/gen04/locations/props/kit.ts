// Video 04 props (owner: props4): shared kit. Re-exports what the props reuse from videos 01-03 (imported, never
// edited): brush helpers + channel fonts (gen01 genz/draw), cached canvas textures (gen01 paint), plain / glow
// materials (gen03 rooms/crt), neutral-albedo PBR wood & cloth (gen03 rooms/cloth), redraw-on-key screen textures,
// the emissive screen material, rounded-rect geometry and soft shadows (gen03 screens/common).
// Adds: rounded slabs, flat ribbons (straps, bands), card planes, a fall / drop solver used by the drawer arrivals,
// and a few easing helpers. Sizes in metres, y up.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { B, C, DISPLAY, HAND, INK, PAPER, clamp01, easeIn, easeOut, hash, lerp, panel, pop, rect, rrect, smoothstep, text, textW } from "../../../gen01/locations/genz/draw";
import type { Pt } from "../../../gen01/locations/genz/draw";
import { paintTex } from "../../../gen01/paint";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth, tex as texSet } from "../../../gen03/locations/rooms/cloth";
import { usePBR, PBRSet } from "../../../../engine/assets";
import { useMemo } from "react";
import { DrawTexture, NOINK_L, cardMat, makeScreenMaterial, roundRectPlane, roundRectShape, softDisc, softRectShadow, multiplyMat, useDrawTexture, useScreenRes, localToWorld } from "../../../gen03/locations/screens/common";
import type { V3 } from "../../../../engine/camera";

export { B, C, DISPLAY, HAND, INK, PAPER, clamp01, easeIn, easeOut, hash, lerp, panel, pop, rect, rrect, smoothstep, text, textW };
export type { Pt, V3 };
export { paintTex, std, glow, useCloth };
export { DrawTexture, NOINK_L, cardMat, makeScreenMaterial, roundRectPlane, roundRectShape, softDisc, softRectShadow, multiplyMat, useDrawTexture, useScreenRes, localToWorld };

/** rounded box (all edges rounded r), centred */
export const rbox = (w: number, h: number, d: number, r: number, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));

/** rounded-rect slab in the xz plane (thickness along y), bevelled, centred: covers, pages, phone pouches */
export function slabXZ(w: number, d: number, t: number, r: number, bevel = Math.min(0.0015, t * 0.3)) {
  const g = new THREE.ExtrudeGeometry(roundRectShape(w - bevel * 2, d - bevel * 2, Math.max(0.0005, r - bevel)), { depth: Math.max(1e-4, t - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -(t - bevel * 2) / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** a flat card in the xz plane facing +y (u along x, v along -z: the top of the art points to -z), rounded corners */
export function cardPlane(w: number, d: number, r: number) {
  const g = roundRectPlane(w, d, r, 4);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** flat ribbon (strap) along a polyline in a plane: pts in 3D, `up` = the ribbon's flat normal, width w, thickness t.
 *  UV: u along the length (0..1), v across. `fixedSide` = a constant across-direction (curled bands). */
export function ribbonGeo(pts: THREE.Vector3[], w: number, t: number, up = new THREE.Vector3(0, 1, 0), fixedSide?: THREE.Vector3) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const N = 48, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const P: THREE.Vector3[] = [], T: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) { P.push(curve.getPointAt(i / N)); T.push(curve.getTangentAt(i / N)); }
  // 4 corners per ring: (+side,+up) (-side,+up) (-side,-up) (+side,-up)
  for (let i = 0; i <= N; i++) {
    const side = fixedSide ? fixedSide.clone().normalize() : new THREE.Vector3().crossVectors(T[i], up).normalize();
    const nUp = new THREE.Vector3().crossVectors(side, T[i]).normalize();
    for (const [s, u] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      const p = P[i].clone().addScaledVector(side, (s * w) / 2).addScaledVector(nUp, (u * t) / 2);
      pos.push(p.x, p.y, p.z); uv.push(i / N, s > 0 ? 1 : 0);
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
    const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = a + 4, d = b + 4;
    idx.push(a, c, b, b, c, d);
  }
  // end caps
  idx.push(0, 1, 2, 0, 2, 3);
  const e = N * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** lathe from [radius, y] pairs */
export const lathe = (prof: [number, number][], seg = 28) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** physical-ish plastic / metal materials */
export const plastic = (color: string, roughness = 0.45, extra: THREE.MeshStandardMaterialParameters = {}) => std(color, roughness, 0, extra);
export const metal = (color: string, roughness = 0.28) => std(color, roughness, 0.85);
export const mapMat = (map: THREE.Texture, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness, metalness: 0, ...extra });

// ---------------------------------------------------------------- easing / motion
export const clampU = (f: number, f0: number, dur: number) => clamp01((f - f0) / Math.max(1e-6, dur));
export const ease3 = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

export type Pose = { pos: V3; rot: V3 };
export type FallOpts = {
  height?: number;     // drop height above the rest pose (m), default 0.3
  from?: V3;           // start offset from the rest pose (overrides height): [dx, dy, dz]
  rot0?: V3;           // start rotation (Euler XYZ); default = rest rotation + a tumble
  tumble?: number;     // extra spin about the long axes while falling (rad), default 0.6
  speed?: number;      // time scale (1 = real gravity at 30 fps; 0.6 = slow motion)
  bounce?: number;     // hop height after the landing (m), default 0.008
  seed?: number;
};
/** frames from release to landing for a fall */
export const fallFrames = (o: FallOpts = {}) => {
  const h = o.from ? Math.max(0.01, o.from[1]) : o.height ?? 0.3;
  return (Math.sqrt((2 * h) / 9.81) * 30) / (o.speed ?? 1);
};
/** pose of an object falling from above its rest pose, released at frame f0 (null before f0). Gravity in y, linear in
 *  x / z, rotation eased from rot0 to the rest rotation, then a small damped hop. */
export function fallPose(f: number, f0: number, rest: Pose, o: FallOpts = {}): Pose | null {
  if (f < f0) return null;
  const sp = o.speed ?? 1, s = o.seed ?? 1;
  const from: V3 = o.from ?? [(hash(s, 3) - 0.5) * 0.04, o.height ?? 0.3, (hash(s, 4) - 0.5) * 0.04];
  const T = fallFrames({ ...o, from });
  const t = f - f0;
  const tum = o.tumble ?? 0.6;
  const rot0: V3 = o.rot0 ?? [rest.rot[0] + tum * (hash(s, 5) - 0.5) * 2, rest.rot[1] + tum * (hash(s, 6) - 0.5) * 1.5, rest.rot[2] + tum * (hash(s, 7) - 0.5) * 2];
  if (t < T) {
    const u = t / T;                       // 0..1 of the fall
    const yy = from[1] * (1 - u * u);      // y = h - g t^2 / 2  (u^2 since t/T)
    const k = ease3(Math.min(1, u * 1.15));
    return { pos: [rest.pos[0] + from[0] * (1 - u), rest.pos[1] + yy, rest.pos[2] + from[2] * (1 - u)], rot: lerp3(rot0, rest.rot, k) };
  }
  const tb = (t - T) * sp, hop = o.bounce ?? 0.008;
  const y = tb < 6 ? hop * Math.sin((Math.PI * tb) / 6) * (1 - tb / 8) : 0;
  const wob = tb < 8 ? 0.05 * Math.sin(tb * 1.9) * (1 - tb / 8) : 0;
  return { pos: [rest.pos[0], rest.pos[1] + Math.max(0, y), rest.pos[2]], rot: [rest.rot[0] + wob, rest.rot[1], rest.rot[2] - wob * 0.6] };
}

// ---------------------------------------------------------------- calm wood (macro-safe grain)
const softCache = new Map<string, THREE.Texture>();
function softLuma(src: THREE.Texture, key: string, contrast: number) {
  const id = `${key}|${contrast}`;
  let t = softCache.get(id);
  if (t) return t;
  const img = src.image as CanvasImageSource & { width: number; height: number };
  const w = img.width, h = img.height, cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), a = d.data;
  let sum = 0;
  for (let i = 0; i < a.length; i += 4) sum += 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2];
  const mean = Math.max(1, sum / (w * h)), k = 222 / mean;
  for (let i = 0; i < a.length; i += 4) { const l = 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]; const v = Math.min(255, (mean + (l - mean) * contrast) * k); a[i] = a[i + 1] = a[i + 2] = v; }
  g.putImageData(d, 0, 0);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  softCache.set(id, t);
  return t;
}
/** like useCloth (neutral albedo so `color` IS the colour) but with the grain contrast scaled (0 flat .. 1 as scanned)
 *  and a softer normal / AO: the CC0 dark_wood grain reads as ink scribbles in macro shots at full contrast */
export function useWood(name: string, color: string, rx: number, ry: number, contrast = 0.5, extra: Partial<PBRSet> = {}) {
  const m = usePBR(texSet(name, rx, ry, { color, normalScale: 0.45, ...extra }));
  useMemo(() => {
    if (!m || !m.map || m.userData.soft) return;
    const src = m.map, c = softLuma(src, name, contrast).clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.copy(src.repeat); c.anisotropy = 8; c.colorSpace = THREE.SRGBColorSpace; c.needsUpdate = true;
    m.map = c; m.aoMapIntensity = 0.35; m.userData.soft = true; m.needsUpdate = true;
  }, [m, name, contrast]);
  return m;
}
