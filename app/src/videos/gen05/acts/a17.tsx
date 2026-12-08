// Video 05 act file — owner: agent D (only writer). 2017, Gen Z: "Gen Z pointed Photomath at the problem, and every
// step popped up. Or one kid posted his answers in the group chat, and the whole class turned in the same mistake."
// Contract: act17() tiles [B.s11, B.s13). Frames come from timeline.ts word beats.
//   s11a  1051  era change (e06 -> e17): video 03's 2017 bedroom at night, re-dressed with a homework nook; the Gen Z girl
//               (kidZ) stuck on #4 (bored), on "pointed" she lifts her phone flat over the worksheet; slow push from the
//               front-side (her face lit by the desk lamp + the phone)
//   s11b  ~1094 cut on action: over her shoulder from the side onto the phone in her hand above the sheet: our own solver
//               (viewfinder brackets lock on #4 -> shutter on "problem" -> the steps slide in one by one -> "x = 4")
//   s11c  ~1150 back on her face (same camera path): relief -> smirk on "popped up"
//   s12   1170  her phone on the desk (her seat's view): our own group chat "Period 3 Math": Tyler is typing -> the photo
//               of his filled answer sheet lands on "posted" -> "all 8. ur welcome" -> heart / star chips + replies pop in
//   s12b  1245  next day, video 04's 2017 classroom, THE oak desk: 30 turned-in copies spread in a row, each with the same
//               red circle on #4; slow glide along the row, up to the teacher (teach17) who raises one eyebrow on "same"
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { ease } from "../../../engine/camera";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr, ExtraPose } from "../../../engine/crowd";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { Bedroom17Z, Z17, Phone17, SheetFan, FanDeskDressing, fanCircle, FAN } from "../locations/z17";
import type { SolverBeats, ChatBeats } from "../locations/z17";
import { HANDS, ScreenGlow, phoneScreenPoint } from "../../gen03/locations/screens";
import { Classroom, TEACHER_DESK } from "../../gen04/locations/school";
import { TeacherDesk } from "../../gen04/locations/props";
import type { DeskPose } from "../../gen04/locations/props";
import { EXTRA_EXPRS } from "../../../engine/crowd";
import { clamp01, keyAt, lerp3 } from "./common";

const at = T.at;
/** a video 05 expression once cast5 has drawn it, else the stand-in */
const ex = (want: string, standIn: ExtraExpr): ExtraExpr => (EXTRA_EXPRS.includes(want as ExtraExpr) ? (want as ExtraExpr) : standIn);
const sh = (id: string, from: number, to: number, rest: Omit<Shot, "id" | "from" | "to">): Shot => ({ id, from, to, look: "interior", grade: ERA_GRADE.e17, bloom: 0.6, ...rest });

// ================================================================ s11: the solver
const T_POINT = at("pointed");                 // she lifts the phone over the sheet
const T_INS = at("problem") - 14;              // cut to the over-the-shoulder insert
const T_BACK = B.popped + 6;                   // back on her face
const SOLVER: SolverBeats = { start: T_INS - 24, lock: at("problem") - 3, snap: at("problem") + 2, steps: [at("every#2") - 8, at("every#2"), at("every#2") + 8], answer: B.step + 2 };
const Z_LIGHT = Z17.light;
/** our girl at her desk: bored on #4 -> phone up over the sheet -> (insert) -> relief -> smirk */
function girl(f: number): CrowdPerson {
  const pose = (f < T_POINT ? "sitDesk" : Z17.pose) as ExtraPose;
  const expr = keyAt(f, [[0, "bored"], [T_POINT - 2, ex("focus", "neutral")], [T_BACK, ex("relief", "happy")], [T_BACK + 9, ex("smirk", "smug")]] as [number, ExtraExpr][]);
  const blink = (f >= T_POINT - 1 && f < T_POINT + 2) || (f >= T_BACK + 8 && f < T_BACK + 10) ? 1 : undefined;
  const frame = DRAWN_PHONE && f >= T_POINT ? Math.floor((f - T_POINT) / 12) % 2 : 0;   // a tiny hand shift now and then
  return { id: "kidZ", outfit: "kid17", variant: 0, pose, frame, expr, pos: Z17.card, seed: 9, blink, gain: Z_LIGHT.gain, tint: Z_LIGHT.tint };
}
/** the front-side camera of s11a/s11c: one slow push from a medium 3/4 view onto her face (one path for both parts) */
const FACE = Z17.face;
const C11 = {
  p0: [FACE[0] + 0.78, FACE[1] + 0.39, FACE[2] + 2.44] as V3, p1: [FACE[0] + 0.6, FACE[1] + 0.3, FACE[2] + 1.88] as V3,
  l0: [FACE[0], FACE[1] - 0.22, FACE[2]] as V3, l1: [FACE[0], FACE[1] - 0.17, FACE[2]] as V3,
};
const k11 = (f: number) => ease.inOut((f - B.s11) / (B.s12 - B.s11));
const cam11 = { f: B.s11, pos: (f: number) => lerp3(C11.p0, C11.p1, k11(f)), look: (f: number) => lerp3(C11.l0, C11.l1, k11(f)), fov: 44 };
/** the phone in her hands for the front view (until her pose draws its own phone) */
const PH_FRONT = { pos: [Z17.card[0] + 0.01, Z17.top + 0.075, Z17.card[2] + 0.11] as V3, rot: [-Math.PI / 2 - 0.35, 0, Math.PI] as V3 };
const PH_HOLD = Z17.phoneHold;
/** cast5's phoneOverSheet draws the phone in her hands; the stand-in pose (sitTable) gets a 3D phone */
const DRAWN_PHONE = (Z17.pose as string) === "phoneOverSheet";

// ================================================================ s12: the group chat
const CHAT: ChatBeats = { start: B.s12, typing: B.s12 - 40, photo: B.posted - 3, text: at("answers#2") - 3, heart: at("answers#2") + 5, star: at("group") + 2, replies: [at("in#4") + 1, at("chat") - 4, B.chat + 6] };
const PINGS = [CHAT.photo, CHAT.text, ...CHAT.replies];
const PH_DESK = Z17.phoneDesk;

// ================================================================ s12b: 30 identical mistakes
const DESK: DeskPose = { pos: TEACHER_DESK.pos, rotY: Math.PI };
const T_BROW = at("same") - 2;
/** teach17 seated behind THE desk (sitDesk: drawn desk line 0.691 m -> raised onto the 0.76 m top) */
const TEACH_AT: V3 = [DESK.pos[0] + 0.02, 0.074, DESK.pos[2] - 0.47];
const TEACH_FACE: V3 = [TEACH_AT[0], 1.23 + 0.074, TEACH_AT[2]];
function teacher(f: number): CrowdPerson {
  const raised = f >= T_BROW;
  return {
    id: "teach17", outfit: "teacher2017", variant: 0, pose: "sitDesk", seed: 77,
    expr: raised ? ex("eyebrow", "smug") : ex("deadpanDown", "blank"), blink: f >= T_BROW - 2 && f < T_BROW ? 1 : undefined,
    pos: TEACH_AT, gain: 0.98, tint: "#fff2e2",
  };
}

export function act17(): Shot[] {
  // s12b: top-down on the circles at the row's right end -> along the row and up (the look rises later: a tilt-up reveal)
  const c0: V3 = [2.25, 1.38, -2.3], c1: V3 = [TEACH_FACE[0] + 0.02, 1.5, -0.85];
  const l0: V3 = [1.98, 0.76, -2.8], l1: V3 = [TEACH_FACE[0], 1.2, -3.1];
  const G0 = B.s12b, G1 = T_BROW - 3;
  const e1 = (f: number) => ease.inOut(clamp01((f - G0) / (G1 - G0)));
  const e2 = (f: number) => ease.inOut(clamp01(((f - G0) / (G1 - G0) - 0.2) / 0.8));
  const pos12b = (f: number): V3 => { const a = e1(f), b = e2(f); return [c0[0] + (c1[0] - c0[0]) * a, c0[1] + (c1[1] - c0[1]) * b, c0[2] + (c1[2] - c0[2]) * a]; };
  const ph11 = phoneScreenPoint("2017", PH_HOLD, 180, 320);
  return [
    // ---------------------------------------------------------------- s11a: stuck -> the phone over the sheet
    sh("s11a", B.s11, T_INS, {
      xfade: ERA_XFADE, grade: eraGradeIn("e17", "e06", B.s11), bloom: 0.65,
      cam: [cam11], dof: { blur: 7, focus: FACE },
      scene: ({ f }) => (<>
        <Bedroom17Z />
        <Crowd people={[girl(f)]} maxNear={4} shadow={0.6} cull={false} />
        {f >= T_POINT && !DRAWN_PHONE ? <Phone17 {...PH_FRONT} screen={{ kind: "solver", beats: SOLVER }} spill={0.6} /> : null}
        {f >= T_POINT ? <ScreenGlow screen={PH_FRONT.pos} face={FACE} color="#e6ecff" intensity={0.04} wash={0.14} /> : null}
      </>),
    }),
    // ---------------------------------------------------------------- s11b: over her shoulder: the steps pop up
    sh("s11b", T_INS, T_BACK, {
      bloom: 0.55,
      cam: [{ f: T_INS, pos: [PH_HOLD.pos[0] + 0.15, PH_HOLD.pos[1] + 0.3, PH_HOLD.pos[2] - 0.25], look: [ph11[0], ph11[1], ph11[2] + 0.005], fov: 34, push: 0.28, roll: 7 }],
      dof: { blur: 9, focus: ph11 },
      scene: () => (<>
        <Bedroom17Z />
        <Phone17 {...PH_HOLD} screen={{ kind: "solver", beats: SOLVER }} hand={HANDS.z} handTint="#ffffff" spill={1} />
      </>),
    }),
    // ---------------------------------------------------------------- s11c: relief -> smirk
    sh("s11c", T_BACK, B.s12, {
      bloom: 0.65,
      cam: [cam11], dof: { blur: 8, focus: FACE },
      scene: ({ f }) => (<>
        <Bedroom17Z />
        <Crowd people={[girl(f)]} maxNear={4} shadow={0.6} cull={false} />
        {DRAWN_PHONE ? null : <Phone17 {...PH_FRONT} screen={{ kind: "solver", beats: SOLVER }} spill={0.6} />}
        <ScreenGlow screen={PH_FRONT.pos} face={FACE} color="#e6ecff" intensity={0.05} wash={0.18} />
      </>),
    }),
    // ---------------------------------------------------------------- s12: the group chat on her phone
    sh("s12", B.s12, B.s12b, {
      bloom: 0.55,
      cam: [{ f: B.s12, pos: [PH_DESK.pos[0] - 0.02, PH_DESK.pos[1] + 0.34, PH_DESK.pos[2] - 0.13], look: phoneScreenPoint("2017", PH_DESK, 180, 400), fov: 34, push: 0.15 }],
      dof: { blur: 8, focus: phoneScreenPoint("2017", PH_DESK, 180, 320) },
      scene: () => (<>
        <Bedroom17Z />
        <Phone17 {...PH_DESK} screen={{ kind: "chat", beats: CHAT }} buzz={PINGS} spill={1.2} />
      </>),
    }),
    // ---------------------------------------------------------------- s12b: the same red circle, 30 times
    sh("s12b", B.s12b, B.s13, {
      cam: [{ f: G0, pos: pos12b, look: (f: number) => lerp3(l0, l1, e2(f)), fov: (f: number) => 36 + 2 * e2(f) },
        { f: G1, dur: 1, pos: c1, look: l1, fov: 38, push: 0.14 }],
      dof: { blur: (f: number) => 8 - 2 * e2(f), focus: (f: number) => lerp3(fanCircle(DESK, FAN.N - 5), TEACH_FACE, e2(f)) },
      scene: ({ f, lf }) => (<>
        <Classroom era="e17" lf={lf + 40} />
        <TeacherDesk {...DESK} era="e17" dress={false} />
        <SheetFan desk={DESK} />
        <FanDeskDressing desk={DESK} />
        <Crowd people={[teacher(f)]} maxNear={4} shadow={0} cull={false} />
      </>),
    }),
  ];
}
