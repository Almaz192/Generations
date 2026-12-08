// Video 05 act file — owner: agent E (only writer). The 2026 Gen Alpha shots (frames via B / T beats only):
//   s2    [s2, s2b)    "For one generation, nobody does it,"  Alpha on his bed tossing a foam ball; the laptop on the desk
//                       shows the essay + "Printing...", the printer feeds out pages by itself. Crane up + lens push.
//   s2b   [s2b, s3)    "and nobody checks it."  dissolve: the teacher dozes on her sofa (sofaDoze, a little "z"); her
//                       laptop on the coffee table ticks the gradebook by itself, the big last check on "checks".
//   s13   [s13, S13B)  era change: Alpha types the one line at his desk (over the lid onto his screen-lit face)
//   s13b  [S13B, S13C) insert: OUR chat app (no logo): the line types, sends, the essay pours out in seconds
//   s13c  [S13C, s14)  he leans back, hands behind the head (smug); the printer starts on "five"
//   s14   [s14, S14B)  "Then the teacher checks it..."  her deadpan, screen-lit face over the laptop on her lap
//   s14b  [S14B, s15)  "...with AI."  insert: the AI checker: the essay drops in, the bar runs, the big green check + A
//   s15   [s15, s16)   "So now, some schools are back to pen and paper."  video 04's 2026 class: the teacher with the
//                       basket of phones, the class writing in paper notebooks; glide left onto Alpha staring at his pen
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Card, mpuOf } from "../../../engine/cast";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson, ExtraPose, ExtraExpr } from "../../../engine/crowd";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { lerp3, clamp01 } from "./common";
import { Bedroom26, BED26, printerPage, FoamBall, Laptop26, Living26, LIV26, laptopScreenPoint, TeacherTop26, PaperDesks } from "../locations/alpha26";
import { Classroom, classSeats, heroSeat, classKids, CLASS, TEACHER, TEACHER_DESK } from "../../gen04/locations/school";
import { TeacherDesk, contentsFor } from "../../gen04/locations/props";

type Cam = { cam: CamKey[]; dof: Dof };
const G26 = ERA_GRADE.e26;
const base = (id: string, from: number, to: number, c: Cam, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: c.cam, dof: c.dof, look: "interior", grade: G26, bloom: 0.6, scene, ...extra });

// ================================================================ s2: the printer prints by itself
const S2 = B.s2, S2B = B.s2b;
const JOB2 = { start: S2 - 12, per: 22, pages: 4 };
/** Alpha's card scale (gen04: his head matches the extras') */
const ALPHA_S = 0.78;
const mpuA = (s = ALPHA_S) => mpuOf("alpha", undefined, s);
/** lying on the bed (bedBall: seatY 500 = the back line on the mattress; head anchor (200, 442) over the pillow) */
const ALPHA_BED: V3 = [1.27, BED26.bed.top - 0.01, 0.8];
const ALPHA_BED_FACE: V3 = [ALPHA_BED[0] + 82 * mpuA(), ALPHA_BED[1] + 72 * mpuA(), ALPHA_BED[2]];
/** the toss: a 24-frame cycle; the ball sits in the hands (bedBallB) for 5 frames, then flies up ~0.3 m and back */
const TOSS = 24, HOLD = 5;
/** frames into the toss cycle (u = 0 = a catch); from the 3rd catch (CATCH) on he keeps the ball in his hands */
const CATCH = S2 - 9 + 3 * TOSS;
const tossU = (f: number) => (f >= CATCH ? 0 : (((f - S2 + 9) % TOSS) + TOSS) % TOSS);
const bedToss = (f: number) => ({ pose: tossU(f) < HOLD ? "bedBallB" : "bedBall" });
const BALL_HANDS: V3 = [ALPHA_BED[0] + 13 * mpuA(), ALPHA_BED[1] + 157 * mpuA(), ALPHA_BED[2] + 0.05];
const ballAt = (f: number): V3 => { const u = tossU(f); const h = u < HOLD ? 0 : 0.24 * Math.sin((Math.PI * (u - HOLD)) / (TOSS - HOLD)); return [BALL_HANDS[0], BALL_HANDS[1] + h, BALL_HANDS[2]]; };

/** s2 only: the laptop turned to the room (its doc page + "Printing..." toast face the camera; nobody at the desk) */
const S2_LAPTOP = { pos: [0.92, BED26.deskTop, -0.8] as V3, rotY: 0.08, open: 1.86 };

// ================================================================ s2b: the teacher dozes, her laptop grades by itself
const S3 = B.s3;
/** the seated teacher (teach26). sofaDoze: 2 frames (1 = a little snore "z"), swapped slowly like breathing */
const teacher = (pose: string, expr: string, frame = 0, light = LIV26.light.teacher, extra: Partial<CrowdPerson> = {}): CrowdPerson => ({
  id: "teach26", outfit: "teacher2026", variant: 0, pose: pose as ExtraPose, expr: expr as ExtraExpr, frame, pos: LIV26.teacher, seed: 26, look: 0, ...light, ...extra,
} as CrowdPerson);
/** her face (sofaDoze head anchor (186, 264) of the 300 x 520 cell, extras' 0.0046 m / unit) */
const TEACH_FACE_DOZE: V3 = [LIV26.teacher[0] + 36 * 0.0046, LIV26.teacher[1] + 236 * 0.0046, LIV26.teacher[2]];
/** gradebook: rows tick 4 and 13 frames after the cut, the last (big) check lands on "checks" */
const AUTO = { every: 9, lastAt: T.at("checks") - B.s2b };

const C2B = { p0: [1.5, 0.74, 3.4] as V3, l0: [0.48, 0.72, -0.1] as V3, fov0: 34, p1: [1.38, 0.7, 2.9] as V3, l1: [0.5, 0.7, -0.1] as V3, fov1: 33 };

// ================================================================ s13: one line in, a whole essay out (2026 era change)
const S13 = B.s13, S14 = B.s14;
/** cut to the screen insert while he is still typing the line; cut back as the essay finishes pouring */
const S13B = T.at("sentence") - 2, S13C = T.at("essay") + 4;
/** the chat on his laptop, one clock for all three pieces (t = f - S13) */
const CHAT = { typeAt: T.at("types") - S13, sendAt: T.at("chatgpt") + 4 - S13, answerAt: T.at("gets") - 8 - S13 };
/** the printer starts on "five" (the hook's printer, now we know why) */
const JOB13 = { start: T.at("five") - 6, per: 22, pages: 3 };
/** Alpha seated at the desk (video 04 maths: desk anchor at cell y 440 on the desk top) */
const alphaSeat = (card: V3, topY: number, s = ALPHA_S): V3 => [card[0], topY - (500 - 440) * mpuA(s), card[2]];
const alphaFace = (pos: V3, cx = 150, cy = 313, s = ALPHA_S): V3 => [pos[0] + (cx - 150) * mpuA(s), pos[1] + (500 - cy) * mpuA(s), pos[2]];
const ALPHA_DESK = alphaSeat(BED26.alpha, BED26.deskTop);
const FACE_TYPE = alphaFace(ALPHA_DESK, 155, 318), FACE_BACK = alphaFace(ALPHA_DESK, 149, 322);
const DESK_L = BED26.light.desk;
const LAP13 = BED26.laptop;
/** his laptop lid: a mid grey that catches the light (a black lid read as a hole in the frame) */
const LID = "#5d6472";

// ================================================================ s14: the teacher checks it... with AI
const S15 = B.s15, S16 = B.s16;
/** cut from her screen-lit face to the checker on "with" */
const S14B = T.at("with#2") - 2;
/** the checker, t = f - S14B: the essay drops in, the bar runs, the big green check lands just after "AI" */
const CHECK = { pasteAt: 1, scanAt: 6, doneAt: T.at("ai") + 6 - S14B };
const LAP_L = LIV26.laptopLap;
/** her face in laptopSit (head (152.7, 249) of the cell) */
const TEACH_FACE_LAP: V3 = [LIV26.teacher[0] + 2.7 * 0.0046, LIV26.teacher[1] + 251 * 0.0046, LIV26.teacher[2]];

// ================================================================ s15: back to pen and paper (video 04's 2026 class)
const DESK26 = { pos: TEACHER_DESK.pos, rotY: Math.PI };
const HERO = heroSeat("e26");
const ALPHA_CLASS = alphaSeat(HERO.card, HERO.top[1]);
const FACE_PEN = alphaFace(ALPHA_CLASS, 159, 316);
/** the teacher with the basket of collected phones, in front of the front row between Alpha's column and the next */
const T15: V3 = [0.47, 0, -2.05];
const TEACH15_FACE: V3 = [T15[0], 1.375, T15[2]];
const KIDS_L = CLASS.light.kids;

export function act26(): Shot[] {
  const pr = BED26.printer;
  const prPt = (f: number) => printerPage(pr.pos, pr.rotY, f, JOB2);
  // one slow crane-up + lens push: the printer grows from mid-frame, Alpha's face stays whole in the lower band,
  // his raised hands / the ball stay clear of the printer (checked by projection)
  const c2: Cam = {
    cam: [{ f: S2, pos: dolly([0.85, 1.62, 3.05], [1.15, 1.97, 3.2], S2, S2B + 8, ease.inOut), look: dolly([1.36, 0.42, -0.7], [1.35, 0.31, -0.7], S2, S2B + 8, ease.inOut), fov: (f: number) => 40 - 10 * ease.inOut(clamp01((f - S2) / (S2B + 8 - S2))) }],
    dof: { blur: 7, focus: (f: number) => lerp3(ALPHA_BED_FACE, prPt(f), clamp01((f - S2 - 14) / 34)) },
  };
  const lapPt = (): V3 => [LIV26.laptopTable.pos[0] - 0.05, LIV26.laptopTable.pos[1] + 0.13, LIV26.laptopTable.pos[2] - 0.08];
  const c2b: Cam = {
    cam: [{ f: S2B, pos: dolly(C2B.p0, C2B.p1, S2B, S3 + 4, ease.inOut), look: dolly(C2B.l0, C2B.l1, S2B, S3 + 4, ease.inOut), fov: (f: number) => C2B.fov0 + (C2B.fov1 - C2B.fov0) * ease.inOut(clamp01((f - S2B) / (S3 + 4 - S2B))) }],
    dof: { blur: 6, focus: (f: number) => lerp3(TEACH_FACE_DOZE, lapPt(), clamp01((f - S2B - 10) / 20)) },
  };
  // s13a: across the desk, over the lid onto his screen-lit face (slow push); s13b: the screen insert (camera where his
  // head is: his card and the chair are left out); s13c: wider, he leans back, the printer starts on the right
  const c13a: Cam = {
    cam: [{ f: S13, pos: dolly([1.0, 1.32, 2.3], [0.95, 1.3, 2.08], S13, S13B, ease.inOut), look: dolly([0.84, 1.06, -1.05], [0.83, 1.07, -1.05], S13, S13B, ease.inOut), fov: (f: number) => 31 - 1 * ease.inOut(clamp01((f - S13) / (S13B - S13))) }],
    dof: { blur: 6, focus: FACE_TYPE },
  };
  const scrC = laptopScreenPoint(LAP13.pos, LAP13.rotY, LAP13.open, 390, 185), scrN = laptopScreenPoint(LAP13.pos, LAP13.rotY, LAP13.open, 390, 185, 1);
  const nrm: V3 = [scrN[0] - scrC[0], scrN[1] - scrC[1], scrN[2] - scrC[2]];
  const insertAt = (d: number): V3 => [scrC[0] + nrm[0] * d, scrC[1] + nrm[1] * d + 0.03, Math.max(-1.4, scrC[2] + nrm[2] * d)];
  const c13b: Cam = {
    cam: [{ f: S13B, pos: dolly(insertAt(0.7), insertAt(0.55), S13B, S13C + 2, ease.inOut), look: scrC, fov: 36 }],
    dof: { blur: 4, focus: scrC },
  };
  const c13c: Cam = {
    cam: [{ f: S13C, pos: dolly([1.08, 1.26, 1.75], [1.02, 1.24, 1.4], S13C, S14 + 2, ease.inOut), look: dolly([1.0, 1.0, -1.0], [0.98, 1.02, -1.0], S13C, S14 + 2, ease.inOut), fov: 38 }],
    dof: { blur: 5, focus: FACE_BACK },
  };
  // s14a: her face over the lap laptop (deadpan, lit by the screen), slow push; s14b: the checker insert from her seat
  const c14a: Cam = {
    cam: [{ f: S14, pos: dolly([0.5, 1.22, 3.0], [0.42, 1.18, 2.5], S14, S14B + 4, ease.inOut), look: dolly([0.16, 1.07, -0.36], [0.15, 1.08, -0.36], S14, S14B + 4, ease.inOut), fov: 30 }],
    dof: { blur: 6, focus: TEACH_FACE_LAP },
  };
  const lc = laptopScreenPoint(LAP_L.pos, LAP_L.rotY, LAP_L.open, 420, 185), ln = laptopScreenPoint(LAP_L.pos, LAP_L.rotY, LAP_L.open, 420, 185, 1);
  const lnrm: V3 = [ln[0] - lc[0], ln[1] - lc[1], ln[2] - lc[2]];
  const lapInsert = (d: number): V3 => [lc[0] + lnrm[0] * d, lc[1] + lnrm[1] * d + 0.03, lc[2] + lnrm[2] * d];
  const c14b: Cam = {
    cam: [{ f: S14B, pos: dolly(lapInsert(0.78), lapInsert(0.62), S14B, S15 + 6, ease.inOut), look: lc, fov: 36 }],
    dof: { blur: 4, focus: lc },
  };
  // s15: from the board wall, the teacher with the basket of phones in front of the writing class; the camera glides
  // left along the front (she leaves frame right) and settles on Alpha holding his pen up like an alien object
  const c15: Cam = {
    cam: [{ f: S15, pos: dolly([0.05, 1.22, -4.05], [1.35, 1.3, -3.85], S15, S16 + 4, ease.inOut), look: dolly([0.32, 1.1, -1.6], [1.46, 1.02, -0.93], S15, S16 + 4, ease.inOut), fov: (f: number) => 44 - 9 * ease.inOut(clamp01((f - S15) / (S16 + 4 - S15))) }],
    dof: { blur: 5, focus: (f: number) => lerp3(TEACH15_FACE, FACE_PEN, clamp01((f - S15 - 10) / 40)) },
  };
  const seats26 = classSeats("e26");
  const kids15 = classKids("e26", { pose: "penWrite" as ExtraPose, expr: (i) => (["focus", "bored", "neutral", "focus", "focus", "bored"] as ExtraExpr[])[i % 6] })
    .map((p, k) => ({ ...p, frame: (k * 3 + 1) % 4 }));
  return [
    base("s2", S2, S2B, c2, ({ f, lf }) => (<>
      <Bedroom26 front={false} laptop={false} f={f} job={JOB2} chairOut={1} />
      <Laptop26 {...S2_LAPTOP} color={LID} screen="doc" t={lf} opts={{ printing: clamp01((f - JOB2.start) / (JOB2.per * JOB2.pages)) }} sticker spill={6} />
      <Card gen="alpha" pos={ALPHA_BED} scale={ALPHA_S} shadow={0} {...bedToss(f)} expr="happy" look={0.4} {...BED26.light.bed} />
      <FoamBall pos={ballAt(f)} r={0.045} spin={f * 0.35} />
    </>)),
    base("s2b", S2B, S3, c2b, ({ f, lf }) => (<>
      <Living26 screen="auto" t={lf} opts={AUTO} spill={5} />
      <Crowd people={[teacher("sofaDoze", "asleep", Math.floor((f - S2B) / 16) % 2)]} />
    </>), { xfade: 12 }),
    base("s13", S13, S13B, c13a, ({ f }) => (<>
      <Bedroom26 front={false} laptop={false} f={f} chairOut={0} />
      <Laptop26 {...LAP13} color={LID} screen="chat" t={f - S13} opts={CHAT} sticker spill={5} />
      <Card gen="alpha" pos={ALPHA_DESK} scale={ALPHA_S} shadow={0} pose="deskLaptop" expr="neutral" look={0} extra={{ screenGlow: 0.5 }} {...DESK_L} />
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e26", "e17", S13) }),
    base("s13b", S13B, S13C, c13b, ({ f }) => (<>
      <Bedroom26 laptop={false} f={f} chair={false} />
      <Laptop26 {...LAP13} color={LID} screen="chat" t={f - S13} opts={CHAT} sticker spill={5} />
    </>)),
    base("s13c", S13C, S14, c13c, ({ f }) => (<>
      <Bedroom26 front={false} laptop={false} f={f} job={JOB13} chairOut={0} />
      <Laptop26 {...LAP13} color={LID} screen="chat" t={f - S13} opts={CHAT} sticker spill={5} />
      <Card gen="alpha" pos={ALPHA_DESK} scale={ALPHA_S} shadow={0} pose="handsBehindHead" expr="smug" look={0.3} extra={{ screenGlow: 0.4 }} {...DESK_L} />
    </>)),
    base("s14", S14, S14B, c14a, ({ f }) => (<>
      <Living26 tableLaptop={false} />
      <Laptop26 {...LAP_L} color="#c8cad0" screen="check" t={f - S14B} opts={CHECK} spill={4} />
      <Crowd people={[teacher("laptopSit", "deadpan", 0, LIV26.light.teacherScreen)]} />
    </>)),
    base("s14b", S14B, S15, c14b, ({ f }) => (<>
      <Living26 tableLaptop={false} />
      <Laptop26 {...LAP_L} color="#c8cad0" screen="check" t={f - S14B} opts={CHECK} spill={4} />
    </>)),
    base("s15", S15, S16, c15, ({ lf }) => (<>
      <Classroom era="e26" lf={lf} clutter={false} />
      <TeacherDesk {...DESK26} era="e26" dress={false} drawer={0} contents={contentsFor("e26", true)} laptop={null} />
      <group position={DESK26.pos} rotation-y={DESK26.rotY}><TeacherTop26 /></group>
      <PaperDesks seats={seats26} written={(i) => (i === HERO.i ? 0 : 0.25 + ((i * 37) % 10) / 20)} />
      <Crowd people={[...kids15, { ...TEACHER.e26, pose: "basketHold" as ExtraPose, expr: "stern" as ExtraExpr, pos: T15, seed: 77, look: 0.3, ...CLASS.light.teacher } as CrowdPerson]} maxNear={8} shadow={0.6} />
      <Card gen="alpha" pos={ALPHA_CLASS} scale={ALPHA_S} shadow={0} pose="penStare" expr="confused" look={-0.3} {...KIDS_L} />
    </>)),
  ];
}
