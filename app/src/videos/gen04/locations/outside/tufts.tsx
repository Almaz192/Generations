// Video 04, shot 4: cut hair. Brush-drawn tufts (draw.ts hairTuft: curved strands converging) as small double-sided
// planes, never outlined.
//   <HairTufts snips={[f1, f2, ...]} origin={...} />  each scissor snip (absolute frame) releases `per` tufts from around
//      `origin` (the side of the boy's head); they flutter down at a slow terminal speed, tumbling, ease flat in the
//      last few frames and stay on the floor (or on a `catch` surface such as the cape over his lap). Deterministic:
//      every frame is computed from the snip frames alone (render-safe, any frame renders on its own).
//   <FloorHair spots=... />  static hair already on the floor (earlier customers: several colours), flat, instanced.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { NOINK } from "../../../../engine/ink";
import { V3, rng } from "./common";
import { hairTuft } from "./draw";

const PLANE = new THREE.PlaneGeometry(1, 1);
const VARIANTS = 4;
const tuftMat = (v: number, color: string) => new THREE.MeshStandardMaterial({ map: hairTuft(v, color), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75 });

export type TuftCatch = { center: V3; radius: number; y: number };   // a flat surface tufts settle on (cape over the lap)
export type HairTuftsProps = {
  snips: number[];          // absolute frames of the scissor snips
  origin: V3;               // release point (beside the head)
  per?: number;             // tufts per snip (default 3)
  spread?: number;          // release scatter radius in m (default 0.09)
  floorY?: number;          // floor height (default 0)
  drift?: V3;               // mean horizontal drift in m/s (default a little toward +z, the camera side)
  color?: string;           // hair colour (default the boomer kid's light brown)
  size?: number;            // tuft size in m (default 0.11)
  speed?: number;           // terminal fall speed in m/s (default 0.75)
  catch?: TuftCatch;        // part of the tufts land here instead of the floor
  seed?: number;
};

type Tuft = { s: number; p0: V3; vt: number; amp: number; w: number; ph: number; drift: V3; rot0: V3; spin: V3; size: number; v: number; land: number; yEnd: number; yawFlat: number };
const TAU = 0.14;
/** fall height after t seconds with terminal speed vt (exponential approach from rest) */
const fallY = (t: number, vt: number) => vt * (t - TAU * (1 - Math.exp(-t / TAU)));

function makeTufts(p: HairTuftsProps): Tuft[] {
  const per = p.per ?? 3, sp = p.spread ?? 0.09, dr = p.drift ?? [0.02, 0, 0.08], r = rng(p.seed ?? 3), out: Tuft[] = [];
  p.snips.forEach((s, k) => {
    for (let j = 0; j < per; j++) {
      const p0: V3 = [p.origin[0] + (r() - 0.5) * 2 * sp, p.origin[1] + (r() - 0.5) * sp, p.origin[2] + (r() - 0.5) * 2 * sp];
      const vt = (p.speed ?? 0.75) * (0.7 + 0.6 * r());
      const caught = !!p.catch && r() < 0.45 && Math.hypot(p0[0] - p.catch.center[0], p0[2] - p.catch.center[2]) < p.catch.radius + 0.25;
      const yEnd = caught ? p.catch!.y : (p.floorY ?? 0) + 0.003 + r() * 0.002;
      // landing time: solve fallY(t) = p0.y - yEnd (fallY is monotonic)
      const H = p0[1] - yEnd;
      let t = H / vt + TAU;
      for (let i = 0; i < 6; i++) t -= (fallY(t, vt) - H) / (vt * (1 - Math.exp(-t / TAU)) + 1e-6);
      out.push({
        s: s + j * 1.5 + r() * 1.5, p0, vt, amp: 0.025 + r() * 0.05, w: 4 + r() * 5, ph: r() * 6.28,
        drift: [dr[0] + (r() - 0.5) * 0.12, 0, dr[2] + (r() - 0.5) * 0.12],
        rot0: [r() * 6.28, r() * 6.28, r() * 6.28], spin: [(r() - 0.5) * 9, (r() - 0.5) * 7, (r() - 0.5) * 9],
        size: (p.size ?? 0.11) * (0.75 + 0.5 * r()), v: (k * per + j) % VARIANTS, land: Math.max(0.05, t), yEnd, yawFlat: r() * 6.28,
      });
      void caught;
    }
  });
  return out;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qf = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** world position + orientation of one tuft at time t (s) after its release */
function poseAt(T: Tuft, t: number) {
  const tc = Math.min(t, T.land);
  const sw = Math.min(1, tc / 0.25);   // the flutter builds up after the release
  const x = T.p0[0] + T.drift[0] * tc + T.amp * sw * Math.sin(T.w * tc + T.ph);
  const z = T.p0[2] + T.drift[2] * tc + T.amp * sw * 0.7 * Math.cos(T.w * 0.8 * tc + T.ph * 1.3);
  const y = t >= T.land ? T.yEnd : T.p0[1] - fallY(tc, T.vt);
  _q.setFromEuler(_e.set(T.rot0[0] + T.spin[0] * tc, T.rot0[1] + T.spin[1] * tc, T.rot0[2] + T.spin[2] * tc));
  _qf.setFromEuler(_e.set(-Math.PI / 2, 0, T.yawFlat));
  const k = Math.min(1, Math.max(0, (t - (T.land - 0.22)) / 0.22));
  _q.slerp(_qf, k * k * (3 - 2 * k));
  return _m.compose(_p.set(x, y, z), _q, _s.set(T.size, T.size, T.size));
}

/** falling hair tufts driven by the snip frames (absolute); see the file header */
export const HairTufts: React.FC<HairTuftsProps> = (p) => {
  const { f } = useStage();
  const key = JSON.stringify([p.snips, p.origin, p.per, p.spread, p.floorY, p.drift, p.size, p.speed, p.catch, p.seed]);
  const tufts = useMemo(() => makeTufts(p), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const color = p.color ?? "#9a6a3a";
  const meshes = useMemo(() => Array.from({ length: VARIANTS }, (_, v) => {
    const n = Math.max(1, tufts.filter((t) => t.v === v).length);
    const m = new THREE.InstancedMesh(PLANE, tuftMat(v, color), n);
    m.layers.set(NOINK); m.frustumCulled = false; m.renderOrder = 3; m.receiveShadow = true;
    return m;
  }), [tufts, color]);
  // matrices for this frame, written while rendering
  const idx = new Array(VARIANTS).fill(0);
  for (const T of tufts) {
    const m = meshes[T.v], i = idx[T.v]++;
    const t = (f - T.s) / 30;
    if (t < 0) { m.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    const grow = Math.min(1, t / 0.07);                // a 2-frame grow as it leaves the hair (no pop)
    const M = poseAt(T, t);
    if (grow < 1) M.scale(_s.set(grow, grow, grow));
    m.setMatrixAt(i, M);
  }
  meshes.forEach((m, v) => { for (let i = idx[v]; i < m.count; i++) m.setMatrixAt(i, _m.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; });
  return <group>{meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</group>;
};

export type FloorHairSpot = { pos: V3; color: string; size?: number };
/** scatter of hair around a chair: `n` tufts in a ring between r0 and r1 around `center`, colours from `colors` */
export const floorHairSpots = (center: V3, n: number, r0: number, r1: number, colors: string[], seed = 5, y = 0.003): FloorHairSpot[] => {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = r() * Math.PI * 2, d = r0 + (r1 - r0) * Math.sqrt(r());
    return { pos: [center[0] + Math.cos(a) * d, y + i * 0.0002, center[2] + Math.sin(a) * d] as V3, color: colors[Math.floor(r() * colors.length)], size: 0.08 + r() * 0.08 };
  });
};
/** static flat hair on the floor (instanced per colour x variant) */
export const FloorHair: React.FC<{ spots: FloorHairSpot[] }> = ({ spots }) => {
  const objs = useMemo(() => {
    const groups = new Map<string, { color: string; v: number; ms: THREE.Matrix4[] }>();
    spots.forEach((s, i) => {
      const v = i % VARIANTS, k = `${s.color}|${v}`;
      if (!groups.has(k)) groups.set(k, { color: s.color, v, ms: [] });
      const sz = s.size ?? 0.08;
      groups.get(k)!.ms.push(new THREE.Matrix4().compose(new THREE.Vector3(...s.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, i * 2.39)), new THREE.Vector3(sz, sz, sz)));
    });
    return [...groups.values()].map((g) => {
      const m = new THREE.InstancedMesh(PLANE, tuftMat(g.v, g.color), g.ms.length);
      g.ms.forEach((M, i) => m.setMatrixAt(i, M));
      m.instanceMatrix.needsUpdate = true; m.layers.set(NOINK); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1;
      return m;
    });
  }, [JSON.stringify(spots)]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};
