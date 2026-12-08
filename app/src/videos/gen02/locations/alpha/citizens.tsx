// Blocky citizens of Gen Alpha's America: the video-01 Blockworld players (same parts, faces and shirt textures, imported
// from blockworld/textures + makeCrowd for their looks) but placed anywhere, posed per frame by the caller, able to sit
// (minifig legs forward) and to hold a plain tablet (no logo) whose screen shows any texture (the live address, a hello
// screen). Instanced per body part, re-posed on the CPU during render (render-safety rule), so the ink pass sees the pose.
import React, { useMemo } from "react";
import * as THREE from "three";
import { makeCrowd } from "../../../gen01/locations/blockworld/crowd";
import type { Avatar } from "../../../gen01/locations/blockworld/crowd";
import { ATLAS, HIDDEN, TX, Xf, hash, liveMesh, mat, rng, screenMat, vox } from "./common";
import type { V3 } from "./common";

export type Citizen = Avatar & { y: number };
export type TabletMode = "watch" | "show" | "up";
export type CitPose = {
  hop?: number; bow?: number; nod?: number; twist?: number;
  aL?: [number, number]; aR?: [number, number];   // arm [pitch, roll]: pitch -1.5 = forward, -2.8 = up; roll + = outward
  sit?: boolean;                                    // legs forward (seat top at y + 0.38 m)
  tablet?: TabletMode | null; tabK?: number;        // tablet in the hands (scale 0..1 for a pop-in)
  tabX?: number;                                    // tablet sideways offset (m, + = the holder's left)
  lookDown?: number;                                // head pitch (rad, + = down)
};

/** citizens with the crowd's looks at the given spots: [x, z, yaw] (yaw = atan2(dx, dz) of the facing direction) */
export function citizensAt(spots: [number, number, number][], seed = 11, y = 0): Citizen[] {
  const looks: Avatar[] = [];
  for (let s = 0; looks.length < spots.length && s < 40; s++) looks.push(...makeCrowd(Math.min(120, spots.length - looks.length), seed + s * 13, false));
  return spots.map(([x, z, yaw], i) => ({ ...looks[i % Math.max(1, looks.length)], x, z, yaw, y, ph: hash(i, seed) * Math.PI * 2 }));
}
/** a packed crowd in a rectangle [x0, x1] x [z0, z1] facing `yaw` (jittered rows) */
export function crowdRect(n: number, x0: number, x1: number, z0: number, z1: number, yaw: number, seed = 21, gap = 0.82): [number, number, number][] {
  const r = rng(seed), out: [number, number, number][] = [];
  for (let k = 0; k < n * 60 && out.length < n; k++) {
    const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r();
    if (out.some((o) => Math.hypot(o[0] - x, o[1] - z) < gap)) continue;
    out.push([x, z, yaw + (r() - 0.5) * 0.5]);
  }
  return out;
}

/** arm angles holding a tablet */
export const TAB_ARMS: Record<TabletMode, [[number, number], [number, number]]> = {
  watch: [[-1.35, -0.34], [-1.35, -0.34]], show: [[-1.12, -0.3], [-1.12, -0.3]], up: [[-1.95, -0.26], [-1.95, -0.26]],
};
const TAB_W = 0.5, TAB_H = 0.36, TAB_D = 0.035;

export type CitizensProps = {
  people: Citizen[];
  pose: (a: Citizen, i: number) => CitPose;
  screen?: THREE.Texture | null;   // tablet screen picture
  screenGain?: number;             // > 1.6 blooms (default 1.25)
  tabletColor?: string;            // bezel (default near-black)
};
export const Citizens: React.FC<CitizensProps> = ({ people, pose, screen = null, screenGain = 1.25, tabletColor = "#1d2026" }) => {
  const key = people.length + "|" + people.map((p) => p.face + p.shirt).join("").length;
  const C = useMemo(() => {
    const N = people.length;
    const fl = TX.fleck();
    const cloth = mat(fl, { roughness: 0.85 }), skinM = mat(fl, { roughness: 0.7 });
    const heads = TX.FACE_KINDS.map((k) => liveMesh(vox(0.48, 0.44, 0.44, 0.07, ATLAS.head, 2), mat(TX.faceTex(k), { roughness: 0.7 }), N));
    const torsos = [0, 1, 2].map((v) => liveMesh(vox(0.5, 0.5, 0.3, 0.05, ATLAS.head, 1), mat(TX.shirtTex(v), { roughness: 0.85 }), N));
    const legs = liveMesh(vox(0.2, 0.5, 0.24, 0.04, null, 1), cloth, N * 2);
    const arms = liveMesh(vox(0.16, 0.34, 0.18, 0.04, null, 1), cloth, N * 2);
    const hands = liveMesh(vox(0.15, 0.13, 0.16, 0.04, null, 1), skinM, N * 2);
    const hair = liveMesh(vox(0.53, 0.13, 0.49, 0.045, null, 1), cloth, N);
    const brim = liveMesh(vox(0.44, 0.05, 0.22, 0.02, null, 1), cloth, N);
    const tab = liveMesh(vox(TAB_W, TAB_H, TAB_D, 0.015, null, 1), mat(null, { roughness: 0.4, metalness: 0.2, color: tabletColor }), N);
    const scrM = screenMat(screen, screenGain);
    const scr = liveMesh(new THREE.PlaneGeometry(TAB_W * 0.88, TAB_H * 0.84), scrM, N, { cast: false, receive: false });
    const col = new THREE.Color();
    const headSlot: number[] = [], torsoSlot: number[] = [], hc = heads.map(() => 0), tc = torsos.map(() => 0);
    const SH = ["#ff5a5a", "#ffb02e", "#ffe14d", "#5ad15a", "#2ec4b6", "#3a86ff", "#8f5cff", "#ff5ac8"];
    people.forEach((a, i) => {
      headSlot[i] = hc[a.face]++; torsoSlot[i] = tc[a.torso]++;
      heads[a.face].setColorAt(headSlot[i], col.set(a.skin));
      torsos[a.torso].setColorAt(torsoSlot[i], col.set(a.shirt));
      for (const s of [0, 1]) { legs.setColorAt(i * 2 + s, col.set(a.pants)); arms.setColorAt(i * 2 + s, col.set(a.shirt)); hands.setColorAt(i * 2 + s, col.set(a.skin)); }
      const capCol = a.hairKind === 2 ? SH[Math.floor(hash(i, 5) * SH.length)] : a.hair;
      hair.setColorAt(i, col.set(capCol)); brim.setColorAt(i, col.set(capCol));
    });
    heads.forEach((h, k) => { h.count = Math.max(1, hc[k]); if (!hc[k]) h.setMatrixAt(0, HIDDEN); });
    torsos.forEach((t, k) => { t.count = Math.max(1, tc[k]); if (!tc[k]) t.setMatrixAt(0, HIDDEN); });
    const all = [...heads, ...torsos, legs, arms, hands, hair, brim, tab, scr];
    all.forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    return { heads, torsos, legs, arms, hands, hair, brim, tab, scr, scrM, all, headSlot, torsoSlot };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  C.scrM.uniforms.map.value = screen; C.scrM.uniforms.uGain.value = screenGain;

  const R = useMemo(() => new Xf(), []), U = useMemo(() => new Xf(), []), P = useMemo(() => new Xf(), []);
  people.forEach((a, i) => {
    const p = pose(a, i);
    const sit = !!p.sit, hop = p.hop ?? 0, bow = p.bow ?? 0, tw = p.twist ?? 0;
    R.ident().T(a.x, a.y + hop + (sit ? 0.0 : 0), a.z).Ry(a.yaw).S(a.s);
    for (const s of [0, 1]) {
      P.set(R.m).T(s ? 0.12 : -0.12, 0.5, sit ? 0.0 : 0).Rx(sit ? -Math.PI / 2 : 0).T(0, -0.25, 0);
      C.legs.setMatrixAt(i * 2 + s, P.m);
    }
    U.set(R.m).T(0, 0.5, 0).Rx(bow).Ry(tw).T(0, -0.5, 0);
    P.set(U.m).T(0, 0.75, 0); C.torsos[a.torso].setMatrixAt(C.torsoSlot[i], P.m);
    P.set(U.m).T(0, 1.24, 0).Rx((p.nod ?? 0) + (p.lookDown ?? 0)); C.heads[a.face].setMatrixAt(C.headSlot[i], P.m);
    const H = P.m.clone();
    if (a.hairKind) { P.set(H).T(0, 0.255, -0.01); C.hair.setMatrixAt(i, P.m); } else C.hair.setMatrixAt(i, HIDDEN);
    if (a.hairKind === 2) { P.set(H).T(0, 0.215, 0.3); C.brim.setMatrixAt(i, P.m); } else C.brim.setMatrixAt(i, HIDDEN);
    const tm = p.tablet ?? null, k = tm ? p.tabK ?? 1 : 0;
    const arms = tm && k > 0.3 ? TAB_ARMS[tm] : null;
    for (const s of [0, 1]) {
      const side = s ? 1 : -1, [pitch, roll] = arms ? arms[s] : s ? p.aR ?? [-0.08, 0.12] : p.aL ?? [-0.08, 0.12];
      P.set(U.m).T(side * 0.335, 0.96, 0).Rx(pitch).Rz(side * roll).T(0, -0.17, 0);
      C.arms.setMatrixAt(i * 2 + s, P.m);
      P.T(0, -0.235, 0.0); C.hands.setMatrixAt(i * 2 + s, P.m);
    }
    if (tm && k > 0.001) {
      if (tm === "watch") P.set(U.m).T(p.tabX ?? 0, 0.98, 0.44).Ry(Math.PI).Rx(-0.3);
      else if (tm === "show") P.set(U.m).T(p.tabX ?? 0, 0.84, 0.4).Rx(-0.12);
      else P.set(U.m).T(0, 1.12, 0.44).Rx(-0.08);
      P.S(k);
      C.tab.setMatrixAt(i, P.m);
      P.T(0, 0, TAB_D / 2 + 0.003); C.scr.setMatrixAt(i, P.m);
    } else { C.tab.setMatrixAt(i, HIDDEN); C.scr.setMatrixAt(i, HIDDEN); }
  });
  C.all.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  return <group>{C.all.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</group>;
};

/** idle sway for a citizen at frame f */
export const idlePose = (a: Citizen, f: number): CitPose => {
  const t = f * ((2 * Math.PI) / 15) + a.ph;
  return { aL: [-0.08 + 0.06 * Math.sin(t * 0.4), 0.12], aR: [-0.08 - 0.06 * Math.sin(t * 0.4), 0.12], twist: 0.06 * Math.sin(t * 0.3) };
};
/** cheering (arms up, jumping) at frame f with strength e 0..1 */
export const cheerPose = (a: Citizen, f: number, e = 1): CitPose => {
  const t = f * ((2 * Math.PI) / 15) + a.ph, jump = 0.18 * Math.max(0, Math.sin(t)) * e;
  const L: [number, number] = [-2.75 + 0.25 * Math.sin(t * 2), 0.38], Rr: [number, number] = [-2.75 + 0.25 * Math.sin(t * 2 + 1), 0.38];
  const i0 = idlePose(a, f);
  const mix = (A: [number, number], B: [number, number]): [number, number] => [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e];
  return { hop: jump, aL: mix(i0.aL!, L), aR: mix(i0.aR!, Rr) };
};
/** despair: hands on the head (stock crash) */
export const despairPose = (a: Citizen, f: number): CitPose => {
  const t = f * 0.5 + a.ph;
  return { aL: [-2.55, -0.55 + 0.05 * Math.sin(t)], aR: [-2.55, -0.55 - 0.05 * Math.sin(t)], bow: 0.12, nod: -0.15 + 0.05 * Math.sin(t * 0.7) };
};
/** the head-top point of a citizen (for sparkles / loot beams) */
export const headPoint = (a: Citizen): V3 => [a.x, a.y + 1.5 * a.s, a.z];
