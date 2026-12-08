// Piece 2: "Homework is illegal". The video-01 Shredder (imported, scaled up to a giant 2 m machine, its own loan document
// switched off) pops out of the plaza; blocky schoolbooks (MATH, HOMEWORK, SCIENCE, READING, HISTORY) fly in on arcs,
// tumble upright over the slot and sink in one after another while the head rattles; ruled-paper and cover-coloured strips
// burst out of the slot, tumble with drag and settle on the stones.
// <BookShred t pos/>: t = local frame (0 = the shredder starts popping up). Timing: SHRED (shredder) + BOOK_SHRED.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Shredder, SHRED } from "../../../gen01/props/Shredder";
import type { CamKey, Kick } from "../../../../engine/camera";
import { NOINK } from "../../../../engine/ink";
import { BR, clamp01, smooth } from "./common";
import type { V3 } from "./common";
import { BOOKS, bookBackTex, bookCoverTex, bookSpineTex, pagesTex, shredTex } from "./art";

export { SHRED };
export const SHRED_SCALE = 4.5;
const SLOT = 0.45 * SHRED_SCALE;                 // world height of the slot above pos
const BKW = 0.95, BKH = 1.25, BKD = 0.22;
/** local-frame timeline: book k reaches the slot at arrive[k], is gone 7 f later */
export const BOOK_SHRED = { arrive: [17, 24, 31, 38, 45], fly: 12, sink: 7, done: 95 };
export const bookKicks = (start: number): Kick[] => [[start + SHRED.feed0, 1.2], ...BOOK_SHRED.arrive.slice(1).map((a) => [start + a + 1, 0.55] as Kick)];
/** suggested camera: low 3/4 front, the slot at the upper third, strips flying at the lens */
export const bookCam = (start: number, pos: V3 = [0, 0, 0]): CamKey[] => [
  { f: start, pos: [pos[0] + 1.9, pos[1] + 1.2, pos[2] + 5.6], look: [pos[0] - 0.1, pos[1] + 1.75, pos[2]], fov: 44, push: 0.22 },
];

type Strip = { x: number; v: V3; len: number; t0: number; spin: V3; ph: V3; uv: [number, number, number, number]; tl: number; yaw: number };
const K = 2.2, VT = -1.6;
const flight = (v0: number, vt: number, tau: number) => ((v0 - vt) / K) * (1 - Math.exp(-K * tau)) + vt * tau;
function makeStrips(per: number): Strip[] {
  const r = BR.rng(41), out: Strip[] = [];
  BOOK_SHRED.arrive.forEach((a, b) => {
    for (let i = 0; i < per; i++) {
      const big = r() < 0.1, x = (r() - 0.5) * BKW * 0.9, len = 0.1 + r() * 0.16;
      const v: V3 = [(r() - 0.5) * 2.2 + x * 3, big ? 2.2 + r() * 1.4 : 2.8 + r() * 2.6, big ? 3.0 + r() * 1.4 : 0.3 + r() * 1.8];
      const t0 = a + 1 + (BOOK_SHRED.sink * i) / per + r();
      const cover = r() < 0.22, u0 = cover ? 0.5 + (b % 4) * 0.125 + 0.02 + r() * 0.08 : r() * 0.45;
      let lo = 0.05, hi = 8;
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (SLOT + flight(v[1], VT, m) > 0.004) lo = m; else hi = m; }
      out.push({ x, v, len, t0, spin: [5 + r() * 9, 3 + r() * 7, 2 + r() * 5], ph: [r() * 6, r() * 6, r() * 6], uv: [u0, r() * 0.5, 0.03, 0.4], tl: hi, yaw: r() * Math.PI });
    }
  });
  return out;
}
const STRIP_HEAD = /* glsl */ `#include <common>
attribute vec4 aUvr;`;
const STRIP_UV = /* glsl */ `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = aUvr.xy + uv * aUvr.zw;
#endif`;

/** where book k is at local frame t: flying arc from its throw point, upright over the slot, then sinking */
function bookState(k: number, t: number, pos: V3) {
  const a = BOOK_SHRED.arrive[k], f0 = a - BOOK_SHRED.fly;
  if (t < f0 || t > a + BOOK_SHRED.sink) return null;
  const r = BR.rng(60 + k), side = k % 2 ? 1 : -1;
  const S: V3 = [pos[0] + side * (3.2 + r() * 1.2), pos[1] + 2.6 + r() * 1.2, pos[2] + 2.2 + r() * 2.2];
  const E: V3 = [pos[0], pos[1] + SLOT + BKH / 2 + 0.04, pos[2]];
  const spin: V3 = [(r() - 0.5) * 9, (r() - 0.5) * 7, (r() - 0.5) * 8];
  if (t < a) {
    const u = (t - f0) / BOOK_SHRED.fly, e = smooth(u);
    const p: V3 = [S[0] + (E[0] - S[0]) * u, S[1] + (E[1] - S[1]) * u + 4 * 1.1 * u * (1 - u), S[2] + (E[2] - S[2]) * u];
    const w = (1 - e) ** 1.5;
    return { p, rot: [spin[0] * w, spin[1] * w, spin[2] * w] as V3, sink: 0 };
  }
  const u = clamp01((t - a) / BOOK_SHRED.sink), d = (BKH + 0.12) * u ** 1.3;
  const jit = 0.012 * Math.sin(t * 2.7 + k);
  return { p: [E[0] + jit, E[1] - d, E[2]] as V3, rot: [0.03 * Math.sin(t * 1.9), 0, 0.04 * Math.sin(t * 2.3 + k)] as V3, sink: u };
}

export const BookShred: React.FC<{ t: number; pos?: V3; strips?: number; light?: boolean }> = ({ t, pos = [0, 0, 0], strips = 28, light = true }) => {
  const o = useMemo(() => {
    const pages = new THREE.MeshStandardMaterial({ map: pagesTex(), roughness: 0.9 });
    const books = BOOKS.map((b) => {
      const ms = [pages, new THREE.MeshStandardMaterial({ map: bookSpineTex(b), roughness: 0.8 }), pages, pages,
        new THREE.MeshStandardMaterial({ map: bookCoverTex(b), roughness: 0.75 }), new THREE.MeshStandardMaterial({ map: bookBackTex(b), roughness: 0.8 })];
      const m = new THREE.Mesh(new THREE.BoxGeometry(BKW, BKH, BKD), ms);
      m.castShadow = true;
      return m;
    });
    const list = makeStrips(strips);
    const g = new THREE.PlaneGeometry(0.06, 1);
    const a = new Float32Array(list.length * 4); list.forEach((s, i) => a.set(s.uv, i * 4));
    g.setAttribute("aUvr", new THREE.InstancedBufferAttribute(a, 4));
    const sm = new THREE.MeshStandardMaterial({ map: shredTex(), side: THREE.DoubleSide, roughness: 0.85 });
    sm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", STRIP_HEAD).replace("#include <uv_vertex>", STRIP_UV); };
    sm.customProgramCacheKey = () => "a-book-strip";
    const inst = new THREE.InstancedMesh(g, sm, list.length);
    inst.layers.set(NOINK); inst.castShadow = true; inst.frustumCulled = false;
    const lamp = new THREE.PointLight("#dfe8ff", 10, 9, 1.4);
    return { books, list, inst, lamp };
  }, [strips]);
  const m = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []), e = useMemo(() => new THREE.Euler(), []), p = useMemo(() => new THREE.Vector3(), []), s = useMemo(() => new THREE.Vector3(), []);

  o.books.forEach((b, k) => {
    const st = bookState(k, t, pos);
    b.visible = !!st;
    if (!st) return;
    b.position.set(...st.p); b.rotation.set(...st.rot);
  });
  o.list.forEach((sp, i) => {
    const tau = (t - sp.t0) / 30;
    if (tau < 0) { o.inst.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
    const tt = Math.min(tau, sp.tl), landed = tau >= sp.tl;
    p.set(pos[0] + sp.x + flight(sp.v[0], 0, tt), pos[1] + SLOT + flight(sp.v[1], VT, tt), pos[2] + flight(sp.v[2], 0, tt));
    if (landed) { p.y = pos[1] + 0.004 + (i % 7) * 0.0008; e.set(-Math.PI / 2, 0, sp.yaw); }
    else e.set(sp.ph[0] + sp.spin[0] * tau, sp.ph[1] + sp.spin[1] * tau, sp.ph[2] + sp.spin[2] * tau * 0.6);
    s.set(1, sp.len * Math.min(1, tau * 10), 1);
    o.inst.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s));
  });
  o.inst.instanceMatrix.needsUpdate = true;
  o.lamp.position.set(pos[0] + 1.6, pos[1] + 3.6, pos[2] + 2.6);
  o.lamp.intensity = light ? 10 : 0;
  return (
    <group>
      <Shredder pos={pos} t={t} scale={SHRED_SCALE} doc={false} strips={1} />
      {o.books.map((b, i) => <primitive key={i} object={b} dispose={null} />)}
      <primitive object={o.inst} dispose={null} />
      <primitive object={o.lamp} dispose={null} />
    </group>
  );
};
