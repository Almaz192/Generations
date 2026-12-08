// The party crowd (thousands of extras, `party` / `casual` outfits), every single one filming with a phone held up:
//  - view "back"  = seen from behind (camera behind the crowd, looking at the stage): pose phoneUpBack, the lit screens
//                   face the camera; each screen gets a glowing quad (a tiny picture of the stage) that blooms;
//  - view "front" = seen from the stage: pose phoneUp, faces lit by the screens, each phone gets a glow halo behind it.
// Party life: a small bounce on the beat (back view), coloured washes sweeping over the crowd, strobe flashes.
// Render-safety: people, instance matrices and counts are written during render (Crowd and PhoneGlows), never in effects.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import * as EX_MOD from "../../../../../../../characters/styles/extras.js";
import { useStage } from "../../../../../engine/context";
import { NOINK } from "../../../../../engine/ink";
import { Crowd, CrowdPerson, ExtraId, ExtraExpr, ExtraPose, extraMpu, hash01 } from "../../../../../engine/crowd";
import type { V3 } from "../../../../../engine/camera";
import { untone } from "../../../../../engine/tone";
import { BR, paintTex } from "../../../../gen01/paint";
import { PARTY, PartySpot, beatPhase, partySpots } from "./layout";

type PropAt = { x: number; y: number; w: number; h: number; screenW: number; screenH: number; rot: number; back: boolean };
const EX = EX_MOD as unknown as { extraPropAt: (id: string, pose: string, frame?: number) => PropAt | null };

const IDS: ExtraId[] = ["manYoung", "manDark", "manGlasses", "manGrey", "manOld", "womanBlonde", "womanCurly", "womanLong", "womanBun", "womanSilver"];
// party skews young: the young ones three times as often
const ID_POOL: ExtraId[] = [...IDS, "manYoung", "manDark", "womanBlonde", "womanCurly", "womanLong", "womanBun", "manYoung", "womanBun", "womanBlonde", "manDark", "manGlasses", "womanCurly"];

export type PartyPerson = { spot: PartySpot; id: ExtraId; outfit: "party" | "casual"; seed: number; expr: ExtraExpr; phase: number };
let PEOPLE: PartyPerson[] | null = null;
/** the crowd (deterministic, built once per page) */
export function partyPeople(): PartyPerson[] {
  if (PEOPLE) return PEOPLE;
  PEOPLE = partySpots().map((spot) => {
    const i = spot.i, r = hash01(i, 31);
    return {
      spot, id: ID_POOL[Math.floor(hash01(i, 32) * ID_POOL.length) % ID_POOL.length],
      outfit: r < 0.78 ? "party" : "casual", seed: Math.floor(hash01(i, 33) * 97),
      expr: hash01(i, 34) < 0.72 ? "blank" : hash01(i, 35) < 0.5 ? "neutral" : "happy",
      phase: hash01(i, 36),
    };
  });
  return PEOPLE;
}

// ---------------------------------------------------------------- colour washes (sweeping stage light on the crowd)
const WASH = ["#ff4fb8", "#8a5aff", "#3fd8ff"];
const LEVELS = 6;
const washPal = (base: string) => WASH.map((c) => Array.from({ length: LEVELS + 1 }, (_, k) => "#" + new THREE.Color(base).lerp(new THREE.Color(c), (k / LEVELS) * 0.75).getHexString()));
const PAL: Record<string, string[][]> = {};
const palFor = (base: string) => (PAL[base] ??= washPal(base));
/** three soft light pools sweeping across the lawn (x, z centres at local frame lf) */
const pools = (lf: number): [number, number, number][] => [
  [Math.sin(lf * 0.045) * 16, 34 + Math.sin(lf * 0.031 + 1) * 10, 0],
  [Math.sin(lf * 0.038 + 2.1) * 20, 52 + Math.cos(lf * 0.027) * 14, 1],
  [Math.cos(lf * 0.05 + 0.7) * 14, 28 + Math.cos(lf * 0.04 + 2) * 6, 2],
];

export type PartyCrowdProps = {
  view: "back" | "front";
  lf: number;                // local frame (beat, washes)
  beat?: number;             // frames per beat
  bob?: number;              // bounce height on the beat (m), default 0.035 back / 0 front
  gain?: number;             // overall brightness (back view is backlit: default 0.62; front 0.9)
  tint?: string;             // base multiply before the washes
  wash?: number;             // 0..1 strength of the sweeping colour pools
  flash?: number;            // strobe 0..1: brightens everyone
  glow?: number;             // phone glow intensity (HDR multiplier; >= 2 blooms)
  maxNear?: number;
  /** people closer than this to the camera are hidden (the lens is inside the crowd) */
  clipNear?: number;
};

/** the whole lawn crowd + their phone glows */
export const PartyCrowd: React.FC<PartyCrowdProps> = ({ view, lf, beat = 14, bob, gain, tint = "#ffffff", wash = 0.7, flash = 0, glow, maxNear = 24, clipNear = 0.9 }) => {
  const st = useStage();
  const base = partyPeople();
  // "phoneUpBack" was added to extras.js for this scene (the engine's ExtraPose union predates it)
  const pose = (view === "back" ? "phoneUpBack" : "phoneUp") as ExtraPose;
  const B = bob ?? (view === "back" ? 0.035 : 0), G = (gain ?? (view === "back" ? 0.62 : 0.9)) * (1 + 0.55 * flash);
  const pal = palFor(tint), P = pools(lf), cp = st.cam.pos;
  const people: CrowdPerson[] = base.map((q) => {
    const [x, , z] = q.spot.pos;
    let best = 0, bc = 0;
    for (const [px, pz, c] of P) { const w = Math.max(0, 1 - Math.hypot(x - px, (z - pz) * 0.8) / 9); if (w > best) { best = w; bc = c; } }
    const lvl = Math.round(best * wash * LEVELS);
    const ph = beatPhase(lf + q.phase * 3, beat), y = B > 0 ? B * Math.max(0, Math.sin(Math.PI * ph)) ** 2 : 0;
    const hide = Math.hypot(cp[0] - x, cp[2] - z) < clipNear && Math.abs(cp[1] - 1.2) < 1.4;
    return { id: q.id, outfit: q.outfit, pose, expr: view === "back" ? "neutral" : q.expr, pos: [x, y, z], scale: q.spot.h, flip: q.spot.flip, seed: q.seed, tint: pal[bc][lvl], hide };
  });
  return (
    <>
      <Crowd people={people} gain={G} maxNear={maxNear} shadow={0.7} />
      <PhoneGlows people={people} view={view} intensity={glow ?? (view === "back" ? 3.4 : 3.8)} flash={flash} color={view === "back" ? "#cfe6ff" : "#a8d4ff"} />
    </>
  );
};

// ---------------------------------------------------------------- phone glows
/** tiny screen picture for the back view: the stage glowing on a phone (brush shapes), REC dot */
const screenTex = () => paintTex("pg-phone-screen", 56, 108, (g) => {
  g.fillStyle = "#eef6ff"; g.fillRect(0, 0, 56, 108);
  BR.fill(g, BR.wobble([[0, 30], [56, 30], [56, 70], [0, 70]], 1, 3, true), "#c9b8ff");
  BR.fill(g, BR.blob(28, 62, 20, 12, { seed: 4, wob: 0.06, n: 30 }), "#ffb4ea");
  BR.fill(g, BR.wobble([[0, 74], [56, 72], [56, 108], [0, 108]], 1, 5, true), "#8a78c8");
  BR.dab(g, 28, 58, 5, 10, "#3a2440", 6);
  BR.dab(g, 11, 10, 4, 4, "#ff3a3a", 7);
});
/** the halo of a phone seen from the front (light spilling around its edges): a soft rounded plate */
const haloTex = () => paintTex("pg-phone-halo", 64, 96, (g) => {
  g.clearRect(0, 0, 64, 96);
  BR.fill(g, BR.wobble([[6, 4], [58, 4], [60, 92], [4, 92]], 1.5, 8, true), "#ffffff");
});

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);
const propCache = new Map<string, PropAt | null>();
const propOf = (id: string, pose: string) => { const k = `${id}|${pose}`; if (!propCache.has(k)) propCache.set(k, EX.extraPropAt(id, pose, 0)); return propCache.get(k)!; };

/** one glowing quad per phone of `people` (same placement maths as <Crowd>: billboard yaw toward the camera) */
export const PhoneGlows: React.FC<{ people: CrowdPerson[]; view: "back" | "front"; intensity?: number; flash?: number; color?: string }> = ({ people, view, intensity = 2.6, flash = 0, color = "#cfe6ff" }) => {
  const st = useStage();
  const obj = useMemo(() => {
    const back = view === "back";
    const mat = new THREE.MeshBasicMaterial({ map: back ? screenTex() : haloTex(), alphaTest: back ? 0 : 0.5, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, Math.max(16, people.length));
    mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.count = 0;
    return { mesh, mat };
  }, [view, people.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { obj.mesh.geometry.dispose(); obj.mat.dispose(); }, [obj]);
  const cam = st.cam.pos, back = view === "back";
  obj.mat.color.copy(untone(color)).multiplyScalar(intensity * (1 + 0.3 * flash));
  let n = 0;
  const cap = obj.mesh.instanceMatrix.count;
  for (const p of people) {
    if (p.hide || n >= cap) continue;
    const pa = propOf(p.id, p.pose);
    if (!pa) continue;
    const mpu = extraMpu(p.id, p.height, p.scale ?? 1), fl = p.flip ? -1 : 1;
    const [x, y, z] = p.pos, yaw = Math.atan2(cam[0] - x, cam[2] - z) + (p.yaw ?? 0);
    const lx = (pa.x - 150) * mpu * fl, ly = (500 - pa.y) * mpu, off = back ? 0.012 : -0.014;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    _p.set(x + c * lx + s * off, y + ly, z - s * lx + c * off);
    _q.setFromAxisAngle(_Y, yaw).multiply(_q2.setFromAxisAngle(_Z, -pa.rot * fl));
    const w = (back ? pa.screenW : pa.w * 1.62) * mpu, h = (back ? pa.screenH : pa.h * 1.36) * mpu;
    _m.compose(_p, _q, _s.set(w, h, 1));
    obj.mesh.setMatrixAt(n++, _m);
  }
  obj.mesh.count = n;
  obj.mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={obj.mesh} dispose={null} />;
};

/** a few chosen people (e.g. the front row of a close shot) from the crowd: nearest to `at` */
export function nearestPeople(at: V3, n: number): PartyPerson[] {
  return partyPeople().slice().sort((a, b) => Math.hypot(a.spot.pos[0] - at[0], a.spot.pos[2] - at[2]) - Math.hypot(b.spot.pos[0] - at[0], b.spot.pos[2] - at[2])).slice(0, n);
}
export { PARTY };
