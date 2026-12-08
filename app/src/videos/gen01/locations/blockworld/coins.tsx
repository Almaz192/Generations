// Gold game coins: thrown in arcs from Alpha's raised hands plus a shower falling over the crowd. Pure functions of
// the frame (ballistic arcs, tumbling spin, one small bounce, then they lie on the ground and pile up), drawn as one
// instanced coin (brush-drawn star emblem on both faces, ridged edge) plus additive twinkles for the bloom.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { camQuat } from "../../../../engine/camera";
import { HIDDEN, Xf, easeOut, hash, liveMesh } from "./kit";
import type { V3 } from "./kit";
import { BLOCK, groundY } from "./layout";
import * as TX from "./textures";

export type ShowerOpts = {
  thrown?: number;              // coins thrown from the hands (default 64)
  rain?: number;                // coins falling from the sky over the crowd (default 110)
  dur?: number;                 // frames over which they are released (default 60)
  from?: V3;                    // release point (default BLOCK.handsUp)
  rainR?: [number, number];     // ring of the rain (default 1.8 .. 9 m)
  size?: number;                // coin radius in m (default 0.16)
};
export type CoinState = { i: number; p: V3; rx: number; ry: number; rz: number; flying: boolean; landedFor: number };
const G = 9.0, FPS = 30;

/** land time (s) of a ballistic drop from height y0 with vertical speed vy onto height gy */
const landT = (y0: number, vy: number, gy: number) => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * (y0 - gy)))) / G;

/** every released coin at frame f (absolute) for a shower that starts at f0 */
export function coinShower(f: number, f0: number, o: ShowerOpts = {}): CoinState[] {
  const { thrown = 64, rain = 110, dur = 60, from = BLOCK.handsUp, rainR = [1.8, 9] } = o;
  const out: CoinState[] = [];
  const one = (i: number, spawn: number, p0: V3, v: V3, w: number, yaw: number) => {
    const t = (f - spawn) / FPS;
    if (t < 0) return;
    // where it lands: solve against the ground, then again against the height found there (pedestal tiers)
    let tl = landT(p0[1], v[1], 0.02), gy = groundY(p0[0] + v[0] * tl, p0[2] + v[2] * tl);
    if (gy > 0) tl = landT(p0[1], v[1], gy + 0.02);
    if (t < tl) {
      out.push({ i, p: [p0[0] + v[0] * t, p0[1] + v[1] * t - 0.5 * G * t * t, p0[2] + v[2] * t], rx: w * t + hash(i, 4) * 6, ry: yaw, rz: 0.4 * Math.sin(t * 5 + i), flying: true, landedFor: 0 });
      return;
    }
    const lt = t - tl, u = lt / 0.32, x = p0[0] + v[0] * tl, z = p0[2] + v[2] * tl;
    const hop = u < 1 ? 0.13 * Math.sin(Math.PI * u) : 0, wob = u < 1.6 ? 0.45 * (1 - easeOut(u / 1.6)) * Math.sin(u * 11) : 0;
    out.push({ i, p: [x, gy + 0.019 + hop, z], rx: wob + (hash(i, 9) - 0.5) * 0.12, ry: yaw + lt * 0.3, rz: (hash(i, 10) - 0.5) * 0.12, flying: false, landedFor: lt * FPS });
  };
  for (let i = 0; i < thrown; i++) {
    const a = hash(i, 1) * Math.PI * 2, vh = 2.4 + 3.0 * hash(i, 2), vy = 3.2 + 2.6 * hash(i, 3), s = 0.25 * (hash(i, 5) - 0.5);
    one(i, f0 + (i * dur) / thrown, [from[0] + Math.cos(a) * 0.3, from[1] + s, from[2] + Math.sin(a) * 0.3], [Math.cos(a) * vh, vy, Math.sin(a) * vh], 9 + 10 * hash(i, 6), a);
  }
  for (let j = 0; j < rain; j++) {
    const i = thrown + j, a = hash(j, 7) * Math.PI * 2, rr = rainR[0] + (rainR[1] - rainR[0]) * Math.sqrt(hash(j, 8));
    one(i, f0 + 6 + (j * dur) / rain, [Math.sin(a) * rr, 7 + 3 * hash(j, 9), Math.cos(a) * rr], [(hash(j, 11) - 0.5) * 0.6, -1.2, (hash(j, 12) - 0.5) * 0.6], 8 + 9 * hash(j, 13), a);
  }
  return out;
}

export const Coins: React.FC<{ f0: number | null; opts?: ShowerOpts }> = ({ f0, opts = {} }) => {
  const st = useStage(), f = st.f;
  const n = (opts.thrown ?? 64) + (opts.rain ?? 110), R = opts.size ?? 0.16;
  const o = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ map: TX.coinFace(), metalness: 0.35, roughness: 0.38, emissive: "#ffb31a", emissiveMap: TX.coinFace(), emissiveIntensity: 0.42 });
    const edge = new THREE.MeshStandardMaterial({ map: TX.coinEdge(), metalness: 0.35, roughness: 0.4, emissive: "#ffb31a", emissiveIntensity: 0.45 });
    const coins = liveMesh(new THREE.CylinderGeometry(R, R, R * 0.26, 26, 1), [edge, face, face], n, { receive: false });
    const sp = new THREE.MeshBasicMaterial({ map: TX.sparkleTex(), color: new THREE.Color(3.6, 3.0, 1.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const spark = liveMesh(new THREE.PlaneGeometry(1, 1), sp, n, { cast: false, receive: false, noink: true });
    spark.renderOrder = 5;
    return { coins, spark };
  }, [n, R]);
  const X = useMemo(() => new Xf(), []), q = useMemo(() => new THREE.Quaternion(), []);
  const list = f0 === null ? [] : coinShower(f, f0, opts);
  camQuat(st.cam, q);
  let k = 0, s = 0;
  for (const c of list) {
    X.ident().T(...c.p).Ry(c.ry).Rx(c.flying ? Math.PI / 2 + c.rx : c.rx).Rz(c.rz);
    o.coins.setMatrixAt(k++, X.m);
    // twinkles: a third of the flying coins, and now and then a coin lying on the ground
    const tw = c.flying ? (c.i % 3 === 0 ? 0.16 + 0.22 * Math.abs(Math.sin(f * 0.8 + c.i)) : 0)
      : ((f + c.i * 7) % 37 < 5 && c.i % 4 === 0 ? 0.4 * Math.sin((((f + c.i * 7) % 37) / 5) * Math.PI) : 0);
    if (tw > 0.02) { X.ident().T(c.p[0], c.p[1] + R * 0.6, c.p[2]).Q(q).Rz(f * 0.05 + c.i).S(tw); o.spark.setMatrixAt(s++, X.m); }
  }
  for (let i = k; i < n; i++) o.coins.setMatrixAt(i, HIDDEN);
  for (let i = s; i < n; i++) o.spark.setMatrixAt(i, HIDDEN);
  o.coins.instanceMatrix.needsUpdate = true; o.spark.instanceMatrix.needsUpdate = true;
  o.coins.visible = k > 0; o.spark.visible = s > 0;
  return <group><primitive object={o.coins} dispose={null} /><primitive object={o.spark} dispose={null} /></group>;
};

/** twinkle bursts at given frames around a point (skin swaps, pet pops): `at` = list of [frame, x, y, z] */
export const Twinkles: React.FC<{ at: [number, number, number, number][]; spread?: number; size?: number }> = ({ at, spread = 0.7, size = 0.35 }) => {
  const st = useStage(), f = st.f, N = 8;
  const o = useMemo(() => {
    const sp = new THREE.MeshBasicMaterial({ map: TX.sparkleTex(), color: new THREE.Color(3.4, 3.2, 2.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const m = liveMesh(new THREE.PlaneGeometry(1, 1), sp, 64, { cast: false, receive: false, noink: true });
    m.renderOrder = 5;
    return m;
  }, []);
  const X = useMemo(() => new Xf(), []), q = useMemo(() => new THREE.Quaternion(), []);
  camQuat(st.cam, q);
  const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  let s = 0;
  for (const [f1, x, y, z] of at) {
    const t = f - f1;
    if (t < 0 || t > 9) continue;
    for (let k = 0; k < N && s < 64; k++) {
      const a = (k / N) * Math.PI * 2 + f1, r = spread * (0.35 + 0.65 * easeOut(t / 9)) * (0.7 + 0.5 * hash(k, f1));
      const sz = size * Math.sin(Math.PI * Math.min(1, (t + 1) / 10)) * (0.6 + 0.6 * hash(k + 3, f1));
      const dx = Math.cos(a) * r, dy = Math.sin(a) * r * 0.85 + 0.1 * t / 9;
      X.ident().T(x + rt.x * dx + up.x * dy, y + rt.y * dx + up.y * dy, z + rt.z * dx + up.z * dy).Q(q).Rz(t * 0.2 + k).S(sz);
      o.setMatrixAt(s++, X.m);
    }
  }
  for (let i = s; i < 64; i++) o.setMatrixAt(i, HIDDEN);
  o.instanceMatrix.needsUpdate = true; o.visible = s > 0;
  return <primitive object={o} dispose={null} />;
};
