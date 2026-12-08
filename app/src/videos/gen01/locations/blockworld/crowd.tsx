// The server crowd: our own blocky players (chunky toy proportions: big bevelled head with a brush-drawn face, short
// box body, mitten hands, hair / cap blocks), instanced per body part and re-posed every frame on the CPU (so the
// world-ink normal pass sees the same pose). Bowing = the upper body rotates forward from the hips, arms reach
// forward; the bow travels outward from the pedestal as a wave.
import React, { useMemo } from "react";
import * as THREE from "three";
import { ATLAS, HIDDEN, Xf, easeOut, hash, lerp, liveMesh, mat, rng, smooth, vox } from "./kit";
import { BLOCK } from "./layout";
import * as TX from "./textures";

export type Avatar = {
  x: number; z: number; r: number; yaw: number; s: number;
  shirt: string; pants: string; skin: string; hair: string; hairKind: 0 | 1 | 2; face: number; torso: number;
  style: number; ph: number; delay: number;
};

const SHIRT = ["#ff5a5a", "#ffb02e", "#ffe14d", "#5ad15a", "#2ec4b6", "#3a86ff", "#8f5cff", "#ff5ac8", "#ffffff", "#3b3f5c", "#ff7f50", "#00b4d8", "#b6f05a"];
const PANTS = ["#3a3f58", "#2f4b8a", "#5a3d2b", "#1f6f5c", "#6b6b7a", "#24272e", "#7a4cc2", "#c99a22", "#3d8fd6"];
const SKIN = ["#f6d1b1", "#eab48f", "#c98e68", "#a86b4a", "#7a4a32", "#ffdcc4", "#f0c09a"];
const FUN_SKIN = ["#8fe08a", "#9ad0ff", "#d7b3ff", "#ffe066"];
const HAIR = ["#2b1d14", "#5a3620", "#a8662f", "#f2d36b", "#ff6fae", "#3fd0ff", "#222222", "#ffffff", "#7a3cff", "#ff8a3a"];
const pick = <T,>(a: T[], u: number) => a[Math.min(a.length - 1, Math.floor(u * a.length))];

/** deterministic crowd: n avatars in the ring BLOCK.crowdRadius, denser near the pedestal, the carpet aisle kept free,
 *  no one within kr of a keepOut point [x, z, kr] (room for a camera moving through the crowd) */
export function makeCrowd(n = 72, seed = 7, aisle = true, keepOut: [number, number, number][] = []): Avatar[] {
  const r = rng(seed), out: Avatar[] = [];
  const [r0, r1] = BLOCK.crowdRadius;
  for (let k = 0; k < 6000 && out.length < n; k++) {
    const rr = r0 + (r1 - r0) * r() ** 1.25, a = r() * Math.PI * 2, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (aisle && Math.abs(x) < BLOCK.aisleHalf && z > 0) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.92)) continue;
    if (keepOut.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr)) continue;
    const u = () => r();
    const fun = u() < 0.1;
    out.push({
      x, z, r: rr, yaw: Math.atan2(-x, -z) + (u() - 0.5) * 0.35, s: 0.86 + 0.22 * u(),
      shirt: pick(SHIRT, u()), pants: pick(PANTS, u()), skin: fun ? pick(FUN_SKIN, u()) : pick(SKIN, u()), hair: pick(HAIR, u()),
      hairKind: (u() < 0.12 ? 0 : u() < 0.3 ? 2 : 1) as 0 | 1 | 2, face: Math.floor(u() * TX.FACE_KINDS.length), torso: Math.floor(u() * 3),
      style: Math.floor(u() * 3), ph: u() * Math.PI * 2, delay: 0,
    });
  }
  for (const a of out) a.delay = (a.r - r0) * 2.6 + hash(a.x * 17, a.z * 13) * 2.2;
  return out;
}

/** one bow of a wave: 0 upright .. 1 deepest. Repeats every `period` frames from f0 + delay (down 6 f, hold 5, up 8, rest). */
export function bowWave(f: number, f0: number, delay = 0, period = 24, count = Infinity) {
  const t = f - f0 - delay;
  if (t < 0 || t >= period * count) return 0;
  const u = t % period;
  if (u < 6) return easeOut(u / 6);
  if (u < 11) return 1;
  if (u < 19) return 1 - smooth((u - 11) / 8);
  return 0;
}

type Pose = { hop: number; bow: number; aL: [number, number]; aR: [number, number]; nod: number; twist: number };
/** pose of avatar `a` at frame f: idle sway; cheering + jumping once the coins fly; bowing waves */
export function avatarPose(a: Avatar, f: number, cheerAt: number | null, bowAt: number | null): Pose {
  const w = (2 * Math.PI) / 15, t = f * w + a.ph;
  // idle: arms loose, a small sway
  let hop = 0, aL: [number, number] = [-0.08 + 0.06 * Math.sin(t * 0.4), 0.12], aR: [number, number] = [-0.08 - 0.06 * Math.sin(t * 0.4), 0.12];
  let twist = 0.06 * Math.sin(t * 0.3);
  const e = cheerAt === null ? 0 : smooth((f - cheerAt - a.delay * 0.6) / 6);
  if (e > 0) {
    const jump = 0.2 * Math.max(0, Math.sin(t)) * e;
    let cL: [number, number], cR: [number, number];
    if (a.style === 0) { cL = [-2.75 + 0.25 * Math.sin(t * 2), 0.38]; cR = [-2.75 + 0.25 * Math.sin(t * 2 + 1), 0.38]; }
    else if (a.style === 1) { cL = [-0.15, 0.14]; cR = [-2.5 + 0.45 * Math.sin(t * 2), 0.2]; }
    else { cL = [-0.35, 1.35 + 0.3 * Math.sin(t * 2)]; cR = [-0.35, 1.35 + 0.3 * Math.sin(t * 2 + 2)]; }
    hop = jump; aL = [lerp(aL[0], cL[0], e), lerp(aL[1], cL[1], e)]; aR = [lerp(aR[0], cR[0], e), lerp(aR[1], cR[1], e)];
    twist *= 1 - e;
  }
  const b = bowAt === null ? 0 : bowWave(f, bowAt, a.delay);
  if (b > 0) {
    hop *= 1 - b;
    const arm: [number, number] = [-1.5, 0.1];
    aL = [lerp(aL[0], arm[0], b), lerp(aL[1], arm[1], b)]; aR = [lerp(aR[0], arm[0], b), lerp(aR[1], arm[1], b)];
  }
  return { hop, bow: b * 1.0, aL, aR, nod: b * 0.25, twist };
}

export type CrowdProps = {
  f: number;
  count?: number;           // default 72
  seed?: number;
  aisle?: boolean;          // keep the carpet aisle free (default true)
  cheerAt?: number | null;  // frame the crowd starts jumping and waving (default: none)
  bowAt?: number | null;    // frame the bowing waves start (default: none)
  keepOut?: [number, number, number][]; // [x, z, radius]: leave room for a camera inside the crowd
};
export const Crowd: React.FC<CrowdProps> = ({ f, count = 72, seed = 7, aisle = true, cheerAt = null, bowAt = null, keepOut = [] }) => {
  const C = useMemo(() => {
    const av = makeCrowd(count, seed, aisle, keepOut), N = av.length;
    const fl = TX.fleck();
    const cloth = mat(fl, { roughness: 0.85 }), skinM = mat(fl, { roughness: 0.7 });
    const heads = TX.FACE_KINDS.map((k) => liveMesh(vox(0.48, 0.44, 0.44, 0.07, ATLAS.head, 2), mat(TX.faceTex(k), { roughness: 0.7 }), N));
    const torsos = [0, 1, 2].map((v) => liveMesh(vox(0.5, 0.5, 0.3, 0.05, ATLAS.head, 1), mat(TX.shirtTex(v), { roughness: 0.85 }), N));
    const legs = liveMesh(vox(0.2, 0.5, 0.24, 0.04, null, 1), cloth, N * 2);
    const arms = liveMesh(vox(0.16, 0.34, 0.18, 0.04, null, 1), cloth, N * 2);
    const hands = liveMesh(vox(0.15, 0.13, 0.16, 0.04, null, 1), skinM, N * 2);
    const hair = liveMesh(vox(0.53, 0.13, 0.49, 0.045, null, 1), cloth, N);
    const brim = liveMesh(vox(0.44, 0.05, 0.22, 0.02, null, 1), cloth, N);
    const col = new THREE.Color();
    // slot of each avatar in its variant mesh
    const headSlot: number[] = [], torsoSlot: number[] = [], hc = heads.map(() => 0), tc = torsos.map(() => 0);
    av.forEach((a, i) => {
      headSlot[i] = hc[a.face]++; torsoSlot[i] = tc[a.torso]++;
      heads[a.face].setColorAt(headSlot[i], col.set(a.skin));
      torsos[a.torso].setColorAt(torsoSlot[i], col.set(a.shirt));
      for (const s of [0, 1]) { legs.setColorAt(i * 2 + s, col.set(a.pants)); arms.setColorAt(i * 2 + s, col.set(a.shirt)); hands.setColorAt(i * 2 + s, col.set(a.skin)); }
      const capCol = a.hairKind === 2 ? SHIRT[Math.floor(hash(i, 5) * SHIRT.length)] : a.hair;
      hair.setColorAt(i, col.set(capCol)); brim.setColorAt(i, col.set(capCol));
    });
    heads.forEach((h, k) => { h.count = Math.max(1, hc[k]); if (!hc[k]) h.setMatrixAt(0, HIDDEN); });
    torsos.forEach((t, k) => { t.count = Math.max(1, tc[k]); if (!tc[k]) t.setMatrixAt(0, HIDDEN); });
    const all = [...heads, ...torsos, legs, arms, hands, hair, brim];
    all.forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    return { av, heads, torsos, legs, arms, hands, hair, brim, all, headSlot, torsoSlot };
  }, [count, seed, aisle, JSON.stringify(keepOut)]); // eslint-disable-line react-hooks/exhaustive-deps

  const R = useMemo(() => new Xf(), []), U = useMemo(() => new Xf(), []), P = useMemo(() => new Xf(), []);
  C.av.forEach((a, i) => {
    const p = avatarPose(a, f, cheerAt, bowAt);
    R.ident().T(a.x, p.hop, a.z).Ry(a.yaw).S(a.s);
    for (const s of [0, 1]) { P.set(R.m).T(s ? 0.12 : -0.12, 0.25, 0); C.legs.setMatrixAt(i * 2 + s, P.m); }
    U.set(R.m).T(0, 0.5, 0).Rx(p.bow).Ry(p.twist).T(0, -0.5, 0);
    P.set(U.m).T(0, 0.75, 0); C.torsos[a.torso].setMatrixAt(C.torsoSlot[i], P.m);
    P.set(U.m).T(0, 1.24, 0).Rx(p.nod); C.heads[a.face].setMatrixAt(C.headSlot[i], P.m);
    const H = P.m.clone();
    if (a.hairKind) { P.set(H).T(0, 0.255, -0.01); C.hair.setMatrixAt(i, P.m); } else C.hair.setMatrixAt(i, HIDDEN);
    if (a.hairKind === 2) { P.set(H).T(0, 0.215, 0.3); C.brim.setMatrixAt(i, P.m); } else C.brim.setMatrixAt(i, HIDDEN);
    for (const s of [0, 1]) {
      const side = s ? 1 : -1, [pitch, roll] = s ? p.aR : p.aL;
      P.set(U.m).T(side * 0.335, 0.96, 0).Rx(pitch).Rz(side * roll).T(0, -0.17, 0);
      C.arms.setMatrixAt(i * 2 + s, P.m);
      P.T(0, -0.235, 0.0); C.hands.setMatrixAt(i * 2 + s, P.m);
    }
  });
  C.all.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  return <group>{C.all.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</group>;
};

/** how many avatars are bowing at frame f (0..1 share), e.g. for a whoosh SFX on the wave */
export const bowShare = (av: Avatar[], f: number, f0: number) => av.reduce((s, a) => s + bowWave(f, f0, a.delay), 0) / Math.max(1, av.length);
