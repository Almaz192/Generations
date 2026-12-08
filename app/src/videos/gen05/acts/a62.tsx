// Video 05 act file — owner: agent A (only writer). 1962, the Boomer boy's kitchen table, and the final match cut.
//   s3  "Boomers copied answers by hand from the family encyclopedia."  era wave (e26 -> e62): the wall shelf of 20
//       identical volumes (one gap), the camera cranes down onto the boy copying the steamboat page into his
//       composition book (focus, tongue out); the open volume is on the table at "encyclopedia".
//   s4  "If the answer wasn't in there, they were toast."  close: he flips faster and faster, no answer, his head drops on
//       the book (despair); slow pull-back: on "toast" Dad steps into the doorway, arms crossed (judge); the boy's eyes
//       slide up to him (terrified).
//   s5  "And to multiply or divide? Pencil and paper. Pocket calculators didn't exist yet."
//       s5a over his right shoulder (his cheek, ear and the crew cut in the foreground; owner fix, draft 1): the purple
//           ditto worksheet lies turned TO HIM, so the long division 7248 / 16 reads the right way; his hand rests on
//           the paper and the pencil tip is exactly where each new digit appears; a wrong 6 rubbed out (crumbs).
//       s5b in front of him: counting on his fingers, the heap of crumbs and the stub pencils, his tired face.
// PAPER RULE (owner, draft 1): every sheet / book on a table is turned to the person using it (top edge away from
// them); from a camera facing them the text reads upside-down - correct. Only a camera on their side reads it.
//   s16 "In class. Like the Boomers."  2026: Alpha writes by hand at his desk (confused) -> on "like" a dissolve + era wave
//       to the 1962 boy in the SAME pose and framing at the kitchen table -> back to Alpha, a sigh; a slow pull-back
//       through all three (s16a / s16b / s16c tile [B.s16, B.end)).
// Poses / expressions of the cast agent (videos/05-homework/CAST.md) switch on by themselves once they exist in
// extras.js / inkcolor.js; until then the stand-ins below are used.
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { dolly, crane, glide } from "../../../engine/camera";
import { Card, mpuOf, genOf } from "../../../engine/cast";
import { Crowd, CrowdPerson, ExtraPose, ExtraExpr, POSE_FRAMES, EXTRA_EXPRS, extraInfo, cycleFrame } from "../../../engine/crowd";
import * as EX_MOD from "../../../../../characters/styles/extras.js";
import * as INK_MOD from "../../../../../characters/styles/inkcolor.js";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { Kitchen62, K62, TABLE, TOP_Y, BOY_Z, MPU, DIV_STEPS, DIV_TIP, EssaySheet, Pencil, HandOnPaper, OtsBoy, OTS_TEX, OTS_HEAD } from "../locations/kitchen62";
import type { TableDress } from "../locations/kitchen62";
import { Classroom, heroSeat, classKids, CLASS } from "../../gen04/locations/school";
import { clamp01, lerp3, ramp, keyAt } from "./common";

// ================================================================ cast helpers (CAST.md names, stand-ins until READY)
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
const INK = INK_MOD as unknown as { POSES: Record<string, string[]>; EXPRS_ALL: string[]; anchors: (gen: unknown, pose: string) => Record<string, [number, number]>; headBox: (gen: unknown, o?: Record<string, unknown>) => { cx: number; cy: number; r: number } };
const hasPose = (p: string) => p in POSE_FRAMES;
const xPose = (want: string, fb: ExtraPose) => (hasPose(want) ? want : fb) as ExtraPose;
const xExpr = (want: string, fb: ExtraExpr) => ((EXTRA_EXPRS as string[]).includes(want) ? want : fb) as ExtraExpr;
const aPose = (want: string, fb: string) => (INK.POSES.alpha.includes(want) ? want : fb);
const aExpr = (want: string, fb: string) => (INK.EXPRS_ALL.includes(want) ? want : fb);
type Ex = [number, ExtraExpr][];
type Cam = { cam: CamKey[]; dof: Dof };

// the boy (kidBoomer, his own 1962 look) at the table: soles from the pose's desk anchor (feet dangle off the cushion)
const BOY = { id: "kidBoomer" as const, outfit: "kid62" as const };
const SIT: ExtraPose = "sitDesk";
const P = {
  copy: xPose("copyBook", SIT), head: xPose("headOnBook", SIT), up: xPose("lookUpScared", SIT),
  count: xPose("countFingers", SIT), write: xPose("writeHand", SIT),
};
const E = {
  focus: xExpr("focus", "blank"), despair: xExpr("despair", "sad"), scared: xExpr("terrified", "shock"), tired: xExpr("tired", "sad"),
  stern: xExpr("stern", "neutral"),
};
const deskY = (pose: string, frame = 0) => EXA.extraAnchors(BOY.id, pose, frame).pts.desk?.[1] ?? 394;
const boyPos = (pose: string, frame = 0): V3 => [TABLE.pos[0], TOP_Y - (500 - deskY(pose, frame)) * MPU, BOY_Z];
const boyFace = (pose: string, frame = 0): V3 => { const p = boyPos(pose, frame), h = extraInfo(BOY.id, pose, frame).head; return [p[0], p[1] + (500 - h.cy) * MPU, p[2]]; };
const boyHeadR = (pose: string) => extraInfo(BOY.id, pose, 0).head.r * MPU;
/** world x of the pencil tip in a writing pose (cast5 anchor `pencil`; his right hand = screen-left) */
const pencilX = (pose: string) => TABLE.pos[0] + ((EXA.extraAnchors(BOY.id, pose, 0).pts.pencil?.[0] ?? 128) - 150) * MPU;
/** paper on the table: its far edge just in front of the card plane (the table's far edge is 3.5 cm in front of it) */
const nearCard = (depth: number) => BOY_Z + 0.039 + depth / 2;
function boy(pose: ExtraPose, expr: ExtraExpr, frame = 0, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const fr = POSE_FRAMES[pose] ? frame % POSE_FRAMES[pose] : 0;
  return { ...BOY, variant: 0, pose, frame: fr, expr, pos: boyPos(pose, fr), seed: 1, shadow: 0, ...K62.light.boy, ...o };
}
const dad = (pos: V3, pose: ExtraPose, expr: ExtraExpr): CrowdPerson => ({ id: "dad62", outfit: "dad1962", variant: 0, pose, expr, pos, seed: 5, ...K62.light.dad });
const Boy: React.FC<{ people: CrowdPerson[] }> = ({ people }) => <Crowd people={people} maxNear={Math.max(4, people.length)} shadow={0.6} cull={false} />;

const G62 = ERA_GRADE.e62;
const base = (id: string, from: number, to: number, c: Cam, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: c.cam, dof: c.dof, look: "interior", grade: G62, bloom: 0.55, scene, ...extra });

// ================================================================ s3: the shelf -> copying by hand
const S3 = B.s3, S4 = B.s4, S5 = B.s5, S6 = B.s6;
const T3_HAND = T.at("hand");
/** the copy grows from the shot start to "encyclopedia" (the pencil keeps moving) */
const copyP = (f: number) => 0.18 + 0.5 * clamp01((f - S3) / (B.encyclopedia + 12 - S3));
/** papers turned to him: rotY = PI (+ a small tilt). The composition book's right page (his right = world -x = screen-
 *  left) under his pencil; the open volume on his left (screen-right), angled toward him */
const NOTE3: V3 = [pencilX(P.copy) + 0.097, TOP_Y, nearCard(0.245)];
const NOTE3_ROT = Math.PI - 0.05;
const BOOK3: TableDress["book"] = { pos: [NOTE3[0] + 0.37, TOP_Y, nearCard(0.205) + 0.07], rotY: Math.PI - 0.32 };
function cam3(): Cam {
  const face = boyFace(P.copy);
  // wide: the 20 volumes (M missing) above his head, his face in the middle band; then one slow crane in and down
  // to the notebook he copies into
  const P0: V3 = [-0.42, 1.32, 1.7], L0: V3 = [-0.48, 1.17, -2.1];
  const P1: V3 = [-0.25, 1.5, 0.78], L1: V3 = [-0.4, 0.92, -1.12];
  const C: V3 = [-0.34, 1.48, 1.15];
  const m0 = S3 + 2, m1 = B.encyclopedia + 2;
  return {
    cam: [{ f: S3, pos: crane(P0, C, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 38 }],
    dof: { blur: (f: number) => 4 + 3 * glide((f - m0) / (m1 - m0)), focus: (f: number) => lerp3(face, [face[0], face[1] - 0.2, face[2] + 0.1], glide((f - m0) / (m1 - m0))) },
  };
}
function people3(f: number): CrowdPerson[] {
  void T3_HAND;
  return [boy(P.copy, E.focus, cycleFrame(f, 2, 4))];
}

// ================================================================ s4: no answer -> head on the book -> Dad in the doorway
const FLIP0 = T.at("answer") - 6, FLIP1 = T.at("there") + 2;  // the pages turn faster and faster
const DROP = T.at("there") + 4;                                // the head drops on the book
const DAD_IN = B.toast - 9, DAD_AT = B.toast + 1;              // Dad steps into the doorway, in place on "toast"
const LOOK_UP = B.toast + 9;                                   // the boy's eyes slide up to him
/** leaves turned: slow, then faster (ease-in), 5 leaves */
const flips = (f: number) => 5.2 * Math.pow(clamp01((f - FLIP0) / (FLIP1 - FLIP0)), 1.7);
const BOOK4: V3 = [TABLE.pos[0] - 0.03, TOP_Y, BOY_Z + 0.035 + 0.115];   // turned to him (rotY PI): he reads it
const NOTE4: V3 = [TABLE.pos[0] + 0.33, TOP_Y, TABLE.pos[2] - 0.06];
function dadPos(f: number): V3 {
  const u = ramp(f, DAD_IN, DAD_AT), w = ramp(f, DAD_AT - 3, DAD_AT + 5);
  const p = lerp3(K62.dadFrom, [K62.dad[0], 0, K62.dadFrom[2]], u);
  return [p[0], Math.sin(Math.PI * clamp01((f - DAD_IN) / (DAD_AT - DAD_IN))) * 0.025 * (u < 1 ? 1 : 0), p[2] + (K62.dad[2] - K62.dadFrom[2]) * w];
}
function cam4(): Cam {
  const P0: V3 = [-0.3, 1.42, 0.72], L0: V3 = [-0.46, 0.92, -1.22];
  const P1: V3 = [0.6, 1.55, 1.98], L1: V3 = [-1.0, 1.1, -1.7];
  const m0 = S4 + 2, m1 = B.toast + 6;
  const face = boyFace(P.copy), dface: V3 = [K62.dad[0], 1.45, K62.dad[2]];
  return {
    cam: [{ f: S4, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: (f: number) => 38 + 6 * glide((f - m0) / (m1 - m0)) }],
    dof: { blur: (f: number) => 6 - 2.5 * glide((f - m0) / (m1 - m0)), focus: (f: number) => lerp3(face, lerp3(face, dface, 0.45), glide((f - DAD_IN) / 14)) },
  };
}
function people4(f: number): CrowdPerson[] {
  const flipping = f < DROP;
  const b = flipping ? boy(P.copy, keyAt(f, [[0, E.focus], [T.at("wasn't"), xExpr("worried", "uhoh")]] as Ex), cycleFrame(f, 2, f < FLIP0 + 12 ? 4 : 2))
    : f < LOOK_UP ? boy(P.head, E.despair) : boy(P.up, E.scared, 0, { flip: true, look: -0.5 });
  const out = [b];
  if (f >= DAD_IN - 1) out.push(dad(dadPos(f), xPose("armsCrossed", "stand"), f < DAD_AT ? "neutral" : E.stern));
  return out;
}

// ================================================================ s5: long division by hand
/** the worksheet's pencil work, step by step (draw.ts worksheet: 4, -64, 8, 4 brought down, the wrong 6, rubbed out,
 *  5, -80, 48, 3, -48, 0 + a tick); the frame each step appears = the end of its pencil burst (exported for the mix) */
export const DIV_AT = [B.multiply - 2, B.multiply + 8, B.multiply + 16, B.divide + 3, B.divide + 12, B.pencil + 2, B.pencil + 10, T.at("paper") + 5, T.at("paper") + 12, T.at("pocket") - 2, T.at("calculators"), T.at("calculators") + 7];
const HAND_TURN = -0.4;                                       // the forearm toward him (the elbow off the frame's bottom)
const WRITE = 4;                                              // frames of pencil movement before a step appears
const ERASE = [B.pencil - 8, B.pencil + 2];                  // rubbing out the wrong 6 (step 6 = the smudge)
const S5B = T.at("calculators") + 11;                        // cut to the front: his face
const COUNT0 = S5B, COUNT1 = T.at("didn't") + 14;            // counting on his fingers ("calculators didn't exist")
const divStep = (f: number) => DIV_AT.filter((a) => f >= a).length;
/** the paper is turned to him and tilted the way a right-hander puts it (top edge toward his left) */
const SHEET_TILT = 0.3, SHEET_ROT = Math.PI + SHEET_TILT;
const SHEET_HALF_Z = 0.1395 * Math.cos(SHEET_TILT) + 0.108 * Math.sin(SHEET_TILT);
const SHEET5: V3 = [TABLE.pos[0] - 0.05, TOP_Y, BOY_Z + 0.039 + SHEET_HALF_Z];
/** a point of the worksheet texture (1024 x 1324 px) in the world */
function onSheet(u: number, v: number, at: V3 = SHEET5, th = SHEET_ROT): V3 {
  const lx = (u / 1024 - 0.5) * 0.216, ly = (0.5 - v / 1324) * 0.279;
  return [at[0] + lx * Math.cos(th) - ly * Math.sin(th), at[1] + 0.0012, at[2] - (lx * Math.sin(th) + ly * Math.cos(th))];
}
/** the pencil tip over the frames: a small writing squiggle ending on each step's last stroke, gliding between steps */
function tipAt(f: number): { p: V3; kind: "pencil" | "eraser" } {
  if (f >= ERASE[0] - 1 && f < ERASE[1] + 1) {               // rubbing: the eraser block back and forth over the 6
    const [u, v] = DIV_TIP[6], w = Math.sin((f - ERASE[0]) * 2.1) * 38;
    return { p: onSheet(u + w, v + w * 0.25), kind: "eraser" };
  }
  const k = divStep(f + WRITE);                               // the step being written (or the last one done)
  const end = DIV_TIP[Math.min(k, DIV_STEPS)], prev = DIV_TIP[Math.max(0, k - 1)];
  if (k >= DIV_STEPS && f >= DIV_AT[DIV_STEPS - 1]) return { p: onSheet(end[0], end[1]), kind: "pencil" };   // done: rests
  const t0 = (DIV_AT[k - 1] ?? 0) - WRITE;
  if (k >= 1 && f >= t0 && f < t0 + WRITE) {                  // writing step k: a squiggle from the digit's top to its end
    const u = (f - t0) / WRITE, sq = Math.sin(u * Math.PI * 3) * 14;
    return { p: onSheet(end[0] - 22 + 22 * u + sq, end[1] - 46 + 46 * u), kind: "pencil" };
  }
  // between steps: glide from the last step's end to the next digit's top (the hand rests, the pencil travels)
  const nx = DIV_TIP[Math.min(k + 1, DIV_STEPS)], last = k >= 1 ? DIV_AT[k - 1] : B.s5, next = (DIV_AT[k] ?? DIV_AT[DIV_STEPS - 1]) - WRITE;
  const u = glide(clamp01((f - last) / Math.max(1, next - last)));
  void prev;
  return { p: onSheet(end[0] + (nx[0] - 22 - end[0]) * u, end[1] + (nx[1] - 46 - end[1]) * u - Math.sin(u * Math.PI) * 30), kind: "pencil" };
}
/** s5a: one slow drift over his right shoulder, the text upright for him and for us (camera yaw = the paper's tilt) */
const S5A_D = onSheet(330, 760);   // left of the long division's middle: the paper sits right of centre, his head left
function camOts(dist: number, side: number): { pos: V3; f: V3; r: V3; u: V3 } {
  const yaw = SHEET_TILT, pitch = 0.9;
  const f: V3 = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const r: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)];         // screen-right (his right)
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { pos: [S5A_D[0] - f[0] * dist + r[0] * side, S5A_D[1] - f[1] * dist, S5A_D[2] - f[2] * dist + r[2] * side], f, r, u };
}
const OTS0 = camOts(0.8, -0.025), OTS1 = camOts(0.74, 0.025), OTSM = camOts(0.77, 0);
function cam5a(): Cam {
  const m0 = B.s5 + 2, m1 = S5B - 2;
  return {
    cam: [{ f: B.s5, pos: dolly(OTS0.pos, OTS1.pos, m0, m1), look: S5A_D, fov: 38 }],
    dof: { blur: 3, focus: S5A_D },
  };
}
/** his head + shoulder card in the foreground: placed along the mid-shot camera ray so the head sits at the left edge */
const OTS_CARD = (() => {
  const c = OTSM, dS = 0.42, tanV = Math.tan((19 * Math.PI) / 180), tanH = tanV * 1080 / 1920;
  const pxPerTex = 0.8, h = (OTS_TEX.h * pxPerTex / 1920) * 2 * dS * tanV;
  const head: [number, number] = [-60, 800];                   // where the head centre lands on screen (px, 1080 x 1920)
  const cx = head[0] + (OTS_TEX.w / 2 - OTS_HEAD[0]) * pxPerTex, cy = head[1] + (OTS_TEX.h / 2 - OTS_HEAD[1]) * pxPerTex;
  const nx = (cx - 540) / 540, ny = -(cy - 960) / 960;
  const pos: V3 = [0, 1, 2].map((i) => c.pos[i] + dS * (c.f[i] + nx * tanH * c.r[i] + ny * tanV * c.u[i])) as V3;
  return { pos, cam: c.pos, h };
})();
function cam5b(): Cam {
  const face = boyFace(P.write);
  const L: V3 = [face[0] - 0.01, face[1] - 0.24, face[2]];
  return {
    cam: [{ f: S5B, pos: dolly([-0.31, 1.5, 0.82], [-0.3, 1.49, 0.6], S5B, B.s6 - 2), look: L, fov: 38 }],
    dof: { blur: 8, focus: face },
  };
}
function people5b(f: number): CrowdPerson[] {
  if (f >= COUNT0 && f < COUNT1) return [boy(P.count, E.tired, cycleFrame(f, 2, 6))];
  return [boy(P.write, E.tired, 0)];
}
/** crumbs: a few on the paper while he rubs (s5a), the heap beside the paper afterwards (s5b, s16) */
const crumbsOnSheet = (f: number) => 0.22 * ramp(f, ERASE[0] + 2, ERASE[1] + 4);

// ================================================================ s16: the match cut (2026 Alpha <-> 1962 boy)
const S16 = B.s16, S16B = B.like - 4, S16C = B.boomers2 + 12, END = B.end;
const HERO = heroSeat("e26");
const ALPHA_S = 0.78;
const A_GEN = genOf("alpha");
const A_WRITE = aPose("penWrite", "deskStare"), A_WRITE_B = aPose("penWriteB", A_WRITE);
const aDesk = (pose: string) => INK.anchors(A_GEN, pose).desk?.[1] ?? 440;
const aHead = (pose: string) => INK.headBox(A_GEN, { pose });
/** Alpha's card on the hero seat: desk anchor on the desk top */
const ALPHA_AT: V3 = [HERO.card[0], HERO.top[1] - (500 - aDesk(A_WRITE)) * mpuOf("alpha", undefined, ALPHA_S), HERO.card[2]];
const ALPHA_FACE: V3 = [ALPHA_AT[0], ALPHA_AT[1] + (500 - aHead(A_WRITE).cy) * mpuOf("alpha", undefined, ALPHA_S), ALPHA_AT[2]];
const ALPHA_R = aHead(A_WRITE).r * mpuOf("alpha", undefined, ALPHA_S);
/** the matched framing: one pull-back from f S16 to END around a subject (face, facing direction toward the lens,
 *  screen-right, head radius): the same screen size and place for both heads */
function matchCam(face: V3, n: V3, right: V3, r: number): Cam {
  const k = r / ALPHA_R;
  const off = (f: number) => { const u = glide((f - S16) / (END - S16 - 6)); return { d: (1.55 + 0.5 * u) * k, h: (0.3 + 0.08 * u) * k, s: (0.12 + 0.08 * u) * k }; };
  const pos = (f: number): V3 => { const o = off(f); return [face[0] + n[0] * o.d + right[0] * o.s, face[1] + o.h, face[2] + n[2] * o.d + right[2] * o.s]; };
  const look = (f: number): V3 => { const o = off(f); return [face[0] + right[0] * o.s * 0.3, face[1] - 0.2 * k - 0.03 * k * glide((f - S16) / (END - S16)), face[2]]; };
  return { cam: [{ f: S16, pos, look, fov: 38 }], dof: { blur: 8, focus: face } };
}
/** the paper under Alpha's hands, turned to HIM (he faces -z: its top edge points -z, a little toward his left) */
const ESSAY_ROT = 0.15;
const ESSAY_AT: V3 = [HERO.top[0] + 0.02, HERO.top[1], HERO.card[2] - 0.035 - 0.152];
const alphaCard = (f: number, expr: string) => (
  <Card gen="alpha" pos={ALPHA_AT} scale={ALPHA_S} shadow={0} pose={cycleFrame(f, 2, 4) ? A_WRITE_B : A_WRITE} expr={expr}
    extra={A_WRITE === "deskStare" ? { down: 0.7 } : undefined} gain={CLASS.light.kids.gain} tint={CLASS.light.kids.tint} />
);
const classScene = (f: number, lf: number, expr: string) => (<>
  <Classroom era="e26" lf={lf} clutter={false} />
  <Crowd people={classKids("e26", { pose: xPose("penWrite", "sitSeat"), expr: (i) => (["neutral", "bored", "neutral", "blank"] as ExtraExpr[])[i % 4] }).map((p, i) => ({ ...p, frame: cycleFrame(f, 4, 5, i * 3) }))} maxNear={8} shadow={0.6} />
  <EssaySheet pos={ESSAY_AT} rotY={ESSAY_ROT} p={0.25 + 0.5 * clamp01((f - S16) / (END - S16))} />
  <Pencil pos={[ESSAY_AT[0] + 0.2, HERO.top[1] + 0.001, ESSAY_AT[2] + 0.04]} rotY={-0.4} len={0.14} color="#2a4fa8" />
  {alphaCard(f, expr)}
</>);
const S16_DRESS: TableDress = { book: false, notebook: false, worksheet: { step: DIV_STEPS, pos: SHEET5, rotY: SHEET_ROT }, pencils: "stub", eraser: true, crumbs: 1, milk: true };

export function act62(): Shot[] {
  const c3 = cam3(), c4 = cam4(), c5a = cam5a(), c5b = cam5b();
  const bFace = boyFace(P.write);
  const cA = matchCam(ALPHA_FACE, [0, 0, -1], [-1, 0, 0], ALPHA_R);
  const cB = matchCam(bFace, [0, 0, 1], [1, 0, 0], boyHeadR(P.write));
  const shots: Shot[] = [
    base("s3", S3, S4, c3, ({ f }) => (<>
      <Kitchen62 table={{ book: BOOK3, notebook: { p: copyP(f), pos: NOTE3, rotY: NOTE3_ROT }, pencils: "fresh", crumbs: 0 }} />
      <Boy people={people3(f)} />
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e62", "e26", S3) }),
    base("s4", S4, S5, c4, ({ f }) => (<>
      <Kitchen62 table={{ book: { pos: BOOK4, rotY: Math.PI + 0.04, flip: flips(f) }, notebook: { p: 0.72, pos: NOTE4, rotY: Math.PI - 0.35 }, pencils: "fresh", crumbs: 0 }} />
      <Boy people={people4(f)} />
    </>)),
    // s5a: over his shoulder (no front card: his head + shoulder card in the foreground, his hand on the paper)
    base("s5a", S5, S5B, c5a, ({ f }) => {
      const t = tipAt(f);
      return (<>
        <Kitchen62 table={{ book: false, notebook: false, worksheet: { step: divStep(f), pos: SHEET5, rotY: SHEET_ROT }, pencils: "stub", eraser: false, crumbs: crumbsOnSheet(f), crumbsAt: onSheet(900, 640), crumbSpread: 0.022, milk: true }} nearChair={false} />
        <HandOnPaper tip={t.p} rotY={SHEET_ROT} turn={HAND_TURN} kind={t.kind} gain={K62.light.boy.gain} tint={K62.light.boy.tint} />
        <OtsBoy pos={OTS_CARD.pos} cam={OTS_CARD.cam} h={OTS_CARD.h} gain={K62.light.boy.gain * 0.96} tint={K62.light.boy.tint} />
      </>);
    }),
    // s5b: in front of him, the paper turned to him (upside-down for us), the heap of crumbs, counting, tired
    base("s5b", S5B, S6, c5b, ({ f }) => (<>
      <Kitchen62 table={{ book: false, notebook: false, worksheet: { step: DIV_STEPS, pos: SHEET5, rotY: SHEET_ROT }, pencils: "stub", eraser: true, crumbs: 1, milk: true }} nearChair={false} />
      <Boy people={people5b(f)} />
    </>)),
    // s16: 2026 -> (on "like") 1962 -> 2026, one continuous matched pull-back
    { id: "s16a", from: S16, to: S16B, cam: cA.cam, dof: cA.dof, look: "interior", grade: ERA_GRADE.e26, bloom: 0.55,
      scene: ({ f, lf }) => classScene(f, lf, aExpr("confused", "neutral")) },
    base("s16b", S16B, S16C, cB, ({ f }) => (<>
      <Kitchen62 table={S16_DRESS} nearChair={false} />
      <Boy people={[boy(P.write, E.focus, cycleFrame(f, 2, 4))]} />
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e62", "e26", S16B) }),
    { id: "s16c", from: S16C, to: END, cam: cA.cam, dof: cA.dof, look: "interior", grade: eraGradeIn("e26", "e62", S16C), bloom: 0.55, xfade: ERA_XFADE,
      scene: ({ f, lf }) => classScene(f, lf + (S16C - S16), keyAt(f, [[0, aExpr("confused", "neutral")], [S16C + 10, aExpr("sigh", "sad")]] as [number, string][])) },
  ];
  return shots;
}
