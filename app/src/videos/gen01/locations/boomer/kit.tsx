// Shared helpers for the Boomer locations (BankInterior L7, FloridaRoad L8) and the RV prop.
// Geometry helpers in metres; everything drawn on canvas goes through the brush kit (paint.ts -> characters/brush.js).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useGLB, PBRSet } from "../../../../engine/assets";
import { NOINK } from "../../../../engine/ink";
import { useStage } from "../../../../engine/context";
import { camQuat } from "../../../../engine/camera";
import type { V3 } from "../../../../engine/camera";
import { BR, paintTex } from "../../paint";

/** PBR set from app/public/assets/textures/<name>/ (Plaza convention) */
export const T = (name: string, kind: "arm" | "rough", rx: number, ry: number, extra: Partial<PBRSet> = {}): PBRSet => ({
  albedo: `textures/${name}/color.jpg`, normal: `textures/${name}/normal_gl.jpg`,
  ...(kind === "arm" ? { arm: `textures/${name}/arm.jpg` } : { roughness: `textures/${name}/roughness.jpg`, ao: `textures/${name}/ao.jpg` }),
  repeat: [rx, ry], ...extra,
});

/** box whose UVs are scaled so a texture of `tile` metres repeats in world units on every face */
export function worldBox(w: number, h: number, d: number, tile: number) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const su = ax > 0.5 ? d : w, sv = ay > 0.5 ? d : h;
    uv.setXY(i, (uv.getX(i) * su) / tile, (uv.getY(i) * sv) / tile);
  }
  return geo;
}

/** a GLB instance; `tweak` runs once on the fresh clone (materials of a GLB are shared between its clones) */
export const Model: React.FC<{ path: string; pos: V3; rotY?: number; scale?: number; tweak?: (g: THREE.Group) => void }> = ({ path, pos, rotY = 0, scale = 1, tweak }) => {
  const g = useGLB(path);
  if (!g) return null;
  // once per clone, while rendering: before its first frame (an effect could run after it is drawn)
  if (tweak && !tweaked.has(g)) { tweaked.add(g); tweak(g); }
  return <primitive object={g} position={pos} rotation-y={rotY} scale={scale} />;
};
const tweaked = new WeakSet<THREE.Object3D>();

/** a group that puts its whole subtree on NOINK whenever the renderer updates world matrices, i.e. right before every
 *  draw (ink pass included), so children that mount later are covered from their first frame */
class NoInkGroup extends THREE.Group {
  override updateMatrixWorld(force?: boolean) { this.traverse((o) => o.layers.set(NOINK)); super.updateMatrixWorld(force); }
}

/** group whose whole subtree lives on the NOINK layer (no world outlines): sky, glass, light shafts, sprites */
export const NoInk: React.FC<{ children: React.ReactNode } & Record<string, unknown>> = ({ children, ...rest }) => {
  const g = useMemo(() => new NoInkGroup(), []);
  return <primitive object={g} {...rest}>{children}</primitive>;
};

// ---------------------------------------------------------------- shared materials (created once)
let mats: ReturnType<typeof makeMats> | null = null;
const makeMats = () => ({
  brass: new THREE.MeshStandardMaterial({ color: "#d2a54e", metalness: 1, roughness: 0.28 }),
  brassDark: new THREE.MeshStandardMaterial({ color: "#a37a34", metalness: 1, roughness: 0.4 }),
  chrome: new THREE.MeshStandardMaterial({ color: "#c4c8ce", metalness: 1, roughness: 0.2 }),
  steel: new THREE.MeshStandardMaterial({ color: "#868c93", metalness: 1, roughness: 0.42 }),
  rubber: new THREE.MeshStandardMaterial({ color: "#1b1a19", roughness: 0.92 }),
  black: new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.8 }),
});
export const MAT = () => (mats ??= makeMats());

// ---------------------------------------------------------------- lathe / tube helpers
/** lathe around +y from [radius, y] points */
export const lathe = (pts: [number, number][], seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** sagging rope between two points (catenary-ish parabola), tube geometry */
export function ropeGeo(a: V3, b: V3, sag: number, radius: number, seg = 20) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, radius, 8, false);
}

// ---------------------------------------------------------------- brush-drawn "sound lines" (ding / honk)
/** three short tapered strokes fanning out, ink-edged with a coloured core (drawn once): the bell's ding, the RV's honk */
export const soundLinesTex = (color = "#2c1a12", key = "dark") => paintTex(`boomer-soundlines-${key}`, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const fan = [-0.8, 0, 0.8];
  for (const [w, col] of [[26, "#2c1a12"], [13, color]] as [number, string][]) fan.forEach((a, i) => {
    const c = Math.cos(a - Math.PI / 2), s = Math.sin(a - Math.PI / 2);
    const r0 = 34 + (i % 2) * 8, r1 = 112 - (i % 2) * 10;
    BR.stroke(g, [[128 + c * r0, 214 + s * r0], [128 + c * (r0 + r1) * 0.5 + 3, 214 + s * (r0 + r1) * 0.5], [128 + c * r1, 214 + s * r1]],
      { w, taper: [0.25, 0.4], seed: 7 + i * 3, color: col });
  });
});

/** camera-facing sprite (NOINK, unlit): centre at pos, size in m, opacity 0..1, extra screen rotation (rad) */
export const FaceSprite: React.FC<{ tex: THREE.Texture; pos: V3; size: number; opacity?: number; rot?: number }> = ({ tex, pos, size, opacity = 1, rot = 0 }) => {
  const st = useStage();
  // depth-writing cut-out, so the depth of field treats it as the thing it floats next to (not the far background)
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.3, depthWrite: true, fog: false }), [tex]);
  // the mesh is created here and turned to the camera during render (never in an effect: a frame captured before the
  // effect ran showed the card un-turned and outlined)
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const m = useMemo(() => { const o = new THREE.Mesh(geo, mat); o.layers.set(NOINK); o.renderOrder = 4; return o; }, [geo, mat]);
  camQuat(st.cam, m.quaternion);
  if (rot) m.rotateZ(rot);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(size, size, 1);
  m.visible = opacity > 0.01;
  mat.opacity = opacity;
  return <primitive object={m} dispose={null} />;
};
