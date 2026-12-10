// Video 07 act file — agent B. b4 / x1 / x2 / x3 = [B.b4, B.m1).
//   b4 [B.b4, B.x1)  1962 front porch (era change e26 -> e62 is the hook's, b1; this shot is already e62)
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly } from "../../../engine/camera";
import type { CrowdPerson } from "../../../engine/crowd";
import { cycleFrame } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { People, lerp3, ramp } from "./common";
import { Street7, SchoolBus } from "../locations/house";
import { HallDoor7, PORCH7 } from "../locations/house/porch7";
import { eid, outf, pose, expr, xPose, xExpr, xOutfit, poseFrames } from "../locations/house/cast7";
import { Kitchen86, K86 } from "../locations/house/kitchen86";
import { glide } from "../../../engine/camera";
import * as EX_MOD from "../../../../../characters/styles/extras.js";
import { TABLE86, TOP86 } from "../locations/house/kitchen86";
import { NoteSheet, SigPage, CerealBowl, onPage } from "../locations/house/paper86";
import { Hand86, OtsGirl, OTSG, OTSG_HEAD } from "../locations/house/sprites86";
import { NOTE_CHARS, SIG_AT, noteTipAt, PAGE } from "../locations/house/draw86";

// ================================================================ b4: the porch
const LIGHT62 = { gain: 1.0, tint: "#fff1de" };
function peopleB4(f: number): CrowdPerson[] {
  const u = ramp(f, B.b4 + 3, B.x1 - 4);                       // the walk: 0 -> 1
  const kidPose = xPose("coatLunch", "doorSad");
  const nf = poseFrames(kidPose);
  const kid: CrowdPerson = { id: eid("kidBoomer"), outfit: xOutfit("coat62", "kid62"), variant: 0, pose: kidPose, frame: nf > 1 ? cycleFrame(f, nf, 7) : 0, expr: expr("sad"), pos: lerp3(PORCH7.kid0, PORCH7.kid1, u), seed: 1, shadow: 0.7, ...LIGHT62 };
  const mom: CrowdPerson = { id: eid("mom62"), outfit: outf("mom1962"), variant: 0, pose: xPose("pointOut", "pointAway"), frame: cycleFrame(f, poseFrames("pointOut"), 14), expr: xExpr("stern", "judge"), pos: PORCH7.doorway, seed: 2, shadow: 0.7, ...LIGHT62 };
  return [mom, kid];
}
function camB4() {
  const m0 = B.b4 + 1, m1 = B.x1 - 1;
  // across the street, high, long lens: Mom + kid ~1/4 of the frame; the bus side with "SCHOOL" at the bottom
  const P0: V3 = [1.3, 6.2, 23.6], L0: V3 = [0.45, 1.1, 1.2];
  const P1: V3 = [1.5, 6.3, 24.2], L1: V3 = [0.5, 1.15, 1.3];
  return { cam: [{ f: B.b4, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 14 }], dof: { blur: 2, focus: [0.4, 1.2, 1.4] as V3 } };
}

// ================================================================ x1: the empty 1986 kitchen
const X1 = B.x1, X2 = B.x2;
function peopleX1(f: number): CrowdPerson[] {
  const bowl = xPose("standBowl", "stand");
  const nf = poseFrames(bowl);
  // frame 0 = pouring cereal, frame 1 = the bowl at her chest, spoon in it (after the pour)
  const fr = nf > 1 ? (f < X1 + 52 ? 0 : 1) : 0;
  return [{ id: eid("kidX"), outfit: xOutfit("pj86", "pajamas"), variant: 0, pose: bowl, frame: fr, expr: xExpr(f < X1 + 60 ? "neutral" : "bored", "neutral"), pos: K86.kid, seed: 3, shadow: 0.7, ...K86.light.kid }];
}
function camX1() {
  const m0 = X1 + 2, m1 = X2 - 2;
  const P0: V3 = [1.9, 1.45, 2.9], L0: V3 = [0.15, 1.0, -1.0];
  const P1: V3 = [0.9, 1.4, 1.05], L1: V3 = [-0.6, 1.25, -1.8];
  return { cam: [{ f: X1, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 40 }], dof: { blur: 4, focus: (f: number) => lerp3([0.2, 1.0, -0.6], [-0.4, 1.2, -1.4], glide((f - X1) / 100)) } };
}

// ================================================================ x2: the sick note, over her shoulder (top-down)
const X3 = B.x3, M1 = B.m1;
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
const NOTE_AT: V3 = [0.7, TOP86, -0.04], NOTE_ROT = 0.07;
const W0 = B.wrote - 8, W1 = B.note - 2, S0 = B.signed - 3, S1 = B.signature + 2;      // pencil writing / pen signature windows
const easeIO = (u: number) => glide(Math.min(1, Math.max(0, u)));
const charsAt = (f: number) => NOTE_CHARS * easeIO((f - W0) / (W1 - W0));
const sigAt = (f: number) => Math.min(1, Math.max(0, (f - S0) / (S1 - S0)));
const SWAP = (W1 + S0) >> 1;                                                       // she swaps the pencil for the pen
/** where the tip is (page px) and how high the pen floats above the paper (m) */
function penState(f: number): { uv: [number, number]; lift: number; kind: "pencil" | "pen" } {
  const s = sigAt(f);
  if (f >= S0) return { uv: noteTipAt(0, Math.max(0.001, s)), lift: 0, kind: "pen" };
  if (f >= SWAP) {                       // the pen glides in from above the sentence to the signature spot
    const u = easeIO((f - SWAP) / (S0 - SWAP)), a = noteTipAt(NOTE_CHARS, 0);
    return { uv: [a[0] + (SIG_AT.x - a[0]) * u, a[1] + (SIG_AT.y - a[1]) * u], lift: 0.012, kind: "pen" };
  }
  if (f >= W1) { const a = noteTipAt(NOTE_CHARS, 0); return { uv: a, lift: 0.012 * easeIO((f - W1) / 6), kind: "pencil" }; }
  const c = charsAt(f);
  const t = noteTipAt(Math.max(1, c), 0);
  return { uv: f < W0 ? noteTipAt(1, 0) : t, lift: f < W0 ? 0.012 : 0.0015 * Math.sin(f * 1.9) + 0.0015, kind: "pencil" };
}
const OTS_REF = { fov: 36 };
function camX2() {
  const c = onPage(PAGE.w * 0.5, PAGE.h * 0.5, NOTE_AT, NOTE_ROT);
  const m0 = X2 + 2, m1 = X3 - 2;
  const P0: V3 = [c[0] + 0.08, c[1] + 0.6, c[2] + 0.38], P1: V3 = [c[0] + 0.05, c[1] + 0.5, c[2] + 0.3];
  const L0: V3 = [c[0], c[1], c[2] - 0.0], L1: V3 = [c[0] + 0.005, c[1], c[2] + 0.035];
  return { c, cam: [{ f: X2, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: OTS_REF.fov }], dof: { blur: 2.5, focus: c } };
}
/** her head + shoulder: a card on the mid-shot camera ray so that the head centre lands at `head` px (1080 x 1920) */
function otsCard(cam: { pos: V3; look: V3 }, fov: number, head: [number, number], d: number, pxPerTex: number): { pos: V3; cam: V3; h: number } {
  const f = [cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]]; const fl = Math.hypot(...f); f.forEach((_, i) => (f[i] /= fl));
  const r = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]; const rl = Math.hypot(...r); r.forEach((_, i) => (r[i] /= rl));
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tanV = Math.tan((fov * Math.PI) / 360), tanH = tanV * 1080 / 1920;
  const h = (OTSG.h * pxPerTex / 1920) * 2 * d * tanV;
  const cx = head[0] + (OTSG.w / 2 - OTSG_HEAD[0]) * pxPerTex, cy = head[1] + (OTSG.h / 2 - OTSG_HEAD[1]) * pxPerTex;
  const nx = (cx - 540) / 540, ny = -(cy - 960) / 960;
  const pos = [0, 1, 2].map((i) => cam.pos[i] + d * (f[i] + nx * tanH * r[i] + ny * tanV * u[i])) as V3;
  return { pos, cam: cam.pos, h };
}
const X2C = camX2();
const X2_OTS = (() => {
  const mid = (f: number) => X2 + 4 + 0 * f;
  const p = (X2C.cam[0].pos as (f: number) => V3)(mid(0)), l = (X2C.cam[0].look as (f: number) => V3)(mid(0));
  return otsCard({ pos: p, look: l }, OTS_REF.fov, [-20, 1330], 0.34, 0.6);
})();

// ================================================================ x3: the practice page, pull back to her smug lean
const X3_CHAIR: V3 = [0.8, 0, -0.98];
const CUSHION = 0.09;
const LEAN = xPose("proudLean", "sitDesk");
const deskY = (pose: string) => EXA.extraAnchors("kidX", pose, 0).pts.desk?.[1] ?? 379;
const MPU86 = 0.0046;
const kidSeated = (pose: string): V3 => [X3_CHAIR[0], TOP86 - (500 - deskY(pose)) * MPU86, X3_CHAIR[2] - 0.12];
function peopleX3(_f: number): CrowdPerson[] {
  return [{ id: eid("kidX"), outfit: xOutfit("pj86", "pajamas"), variant: 0, pose: LEAN, frame: 0, expr: xExpr("smug", "smug"), pos: kidSeated(LEAN), seed: 3, shadow: 0, ...K86.light.kid }];
}
const PAGE_AT: V3 = [0.74, TOP86, 0.3], PAGE_ROT = 0;
const NOTE3_AT: V3 = [1.08, TOP86, 0.3], NOTE3_ROT = 0.1;
function camX3() {
  const m0 = X3 + 1, m1 = M1 - 1; // director: spread over the whole shot (QA: background speed was 18 px/frame)
  // start low and close, level with the top of the upright notebook page (her head is hidden behind it); then rise + pull back so her
  // whole face comes up over the page's top edge (never cut by the frame), ending high and wide with the papers out of the bottom
  const P0: V3 = [0.8, 0.98, 0.95], L0: V3 = [0.8, 0.99, 0.35];
  const P1: V3 = [0.8, 1.5, 1.45], L1: V3 = [0.8, 1.08, -0.95];
  return { cam: [{ f: X3, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 34 }], dof: { blur: 3, focus: (f: number) => lerp3([0.74, 0.92, 0.3], [0.8, 1.15, -0.95], glide((f - X3 - 8) / 36)) } };
}

export const actX = (): Shot[] => {
  const c4 = camB4(), c1 = camX1(), c3 = camX3();
  return [
    { id: "b4", from: B.b4, to: B.x1, look: "day", grade: ERA_GRADE.e62, bloom: 0.5, cam: c4.cam, dof: c4.dof,
      scene: ({ f }) => (<>
        <Street7 era="e62" time="morning" carsOnly={[]} rigOverrides={{ shadowSize: 16, target: [0.5, 0, 3] }} />
        <HallDoor7 />
        <SchoolBus pos={PORCH7.bus} rotY={PORCH7.busRotY} doorOpen={ramp(f, B.b4 + 6, B.b4 + 24)} />
        <People people={peopleB4(f)} shadow={0.6} />
      </>) },
    { id: "x1", from: X1, to: X2, look: "interior", grade: eraGradeIn("e86", "e62", X1), bloom: 0.55, xfade: ERA_XFADE, cam: c1.cam, dof: c1.dof,
      scene: ({ f }) => (<>
        <Kitchen86 f={f} />
        <People people={peopleX1(f)} shadow={0.6} />
      </>) },
    { id: "x2", from: X2, to: X3, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55, cam: X2C.cam, dof: X2C.dof,
      scene: ({ f }) => {
        const ps = penState(f), tip = onPage(ps.uv[0], ps.uv[1], NOTE_AT, NOTE_ROT);
        return (<>
          <Kitchen86 f={f} cereal={false} nearChair={false} />
          <CerealBowl pos={[0.2, TOP86, -0.26]} />
          <NoteSheet pos={NOTE_AT} rotY={NOTE_ROT} chars={charsAt(f)} sig={sigAt(f)} />
          <Hand86 tip={tip} rotY={NOTE_ROT} turn={-0.55} kind={ps.kind} lift={ps.lift} gain={K86.light.kid.gain} tint={K86.light.kid.tint} />
          <OtsGirl pos={X2_OTS.pos} cam={X2_OTS.cam} h={X2_OTS.h} gain={K86.light.kid.gain * 0.96} tint={K86.light.kid.tint} />
        </>);
      } },
    { id: "x3", from: X3, to: M1, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55, cam: c3.cam, dof: c3.dof,
      scene: ({ f }) => (<>
        <Kitchen86 f={f} cereal={false} farChairs={false} nearChair={false} hero={{ pos: X3_CHAIR, rotY: 0, cushion: CUSHION }} />
        <CerealBowl pos={[0.2, TOP86, 0.2]} spoon />
        <SigPage pos={PAGE_AT} rotY={PAGE_ROT} upright />
        <mesh position={[PAGE_AT[0], TOP86 + 0.145, PAGE_AT[2] - 0.17]} castShadow><boxGeometry args={[0.2, 0.29, 0.07]} /><meshStandardMaterial color="#d6402f" roughness={0.6} /></mesh>
        <NoteSheet pos={NOTE3_AT} rotY={NOTE3_ROT} chars={NOTE_CHARS} sig={1} />
        <People people={peopleX3(f)} shadow={0.6} />
      </>) },
  ];
};
