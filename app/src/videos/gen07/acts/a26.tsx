// Video 07 act file — owner: agent D (only writer). Gen Alpha 2026, script v2, [B.a1, B.end) (frames via B / T beats):
//   a1 [a1, a2)   era change e17 -> e26: "And Gen Alpha? Mom said no." A's SickRoom (2026). Alpha sits up in bed, the
//                 Chromebook open on his lap (lid toward us), coughs theatrically; mom26 stands at the bedside (door side),
//                 arms crossed, shakes her head on "no"; his face drops, then a mischievous look down at the Chromebook.
//                 Slow glide in.
//   a2 [a2, a3)   "So they had AI copy her voice and call the school." Over his shoulder (the screen faces him): the
//                 made-up MIMIC app: click -> "MIMIC / AI that copies anyone" on "AI" -> COPY A VOICE on "copy" -> Mom's
//                 voice message copied (waveform, VOICE COPIED ✓ after "voice") -> the call: "Mom" (AI voice) calling
//                 "School office" on "call", talking, bubble "He's sick today." His grin at the edge. Slow push.
//   a3 [a3, a4)   "The school bought it…" The school front office: the secretary listens to "Leo's mom" (the call on her
//                 monitor), nods, clicks: green EXCUSED ✓ on "bought"; on "then" she clicks again: CLASS LINK SENT.
//   a4 [a4, a5)   "…then sent a link to join class from home." Over his shoulder: CALL ENDED -> ding, NEW EMAIL toast ->
//                 the email "Feel better! :) Here's your link to join class from home." ("link" highlighted, JOIN CLASS
//                 pulses on "join"), he clicks it on "class": the class opens, the teacher waving + his own camera tile
//                 big: his face falls (shock -> despair). Slow push.
//   a5 [a5, end)  "So they're in school anyway. In pajamas." Front, close: Alpha in pajamas + bedhead, screen-lit, dead
//                 inside, waves weakly at the class; from "pajamas" a slow pull back that lands on HOOK_CAM (the loop).
// PAPER/SCREEN RULE (owner): screens face the one who reads them; screen close-ups over his shoulder (drawn head sprite).
// Sound events (frames, absolute) for the mix: SFX7D below.
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { dolly, ease, glide } from "../../../engine/camera";
import { SeatedCard, mpuOf, GENS } from "../../../engine/cast";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson, ExtraId, ExtraPose, ExtraExpr, Outfit } from "../../../engine/crowd";
import * as INK_MOD from "../../../../../characters/styles/inkcolor.js";
import * as EX_MOD from "../../../../../characters/styles/extras.js";
import { B, T } from "../timeline";
import { ERA_GRADE, eraGradeIn, ERA_XFADE } from "../eras";
import { clamp01, lerp3 } from "./common";
import { SickRoom, SICKROOM_MARKS, HOOK_CAM, BEDSIDE } from "../locations/bedroom";
import { Chromebook, chromebookCentre, OtsAlpha7, FrontOffice, OFFICE, monitorPoint, aPose, aExpr, exId, exPose, exExpr, exOutfit, exFrames } from "../locations/a26";
import type { A26Opts, A26Screen, MimicBeats } from "../locations/a26";

type Cam = { cam: CamKey[]; dof: Dof };
const G26 = ERA_GRADE.e26;
const base = (id: string, from: number, to: number, c: Cam, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: c.cam, dof: c.dof, look: "interior", grade: G26, bloom: 0.55, scene, ...extra });

const INK = INK_MOD as unknown as { headBox: (gen: unknown, o?: Record<string, unknown>) => { cx: number; cy: number; r: number }; seatY: (gen: unknown, pose: string) => number | null };
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> }; extraInfo: (id: string, pose?: string, frame?: number) => { head: { cx: number; cy: number; r: number } } };

// ================================================================ beats
const A1 = B.a1, A2 = B.a2, A3 = B.a3, A4 = B.a4, A5 = B.a5, END = B.end;
const W_CLASS = T.at("class"), W_SENT = T.at("sent#2");

/** a1: Alpha's two theatrical coughs (on "Gen Alpha?") and Mom's head shake (from "no") */
const COUGHS = [A1 + 4, T.at("alpha") - 2];
const SHAKE0 = B.no - 1, SHAKE1 = B.no + 14;
const DROP = B.no + 2, SLY = T.at("no>") + 1;

/** a2: the MIMIC clock t = f - A2 */
const MIMIC: MimicBeats = {
  openAt: B.ai - A2 - 11,           // click the icon -> splash "MIMIC / AI that copies anyone" on "AI"
  voiceAt: B.copy - A2 + 3,         // COPY A VOICE clicked on "copy" -> Mom's voice message, copying...
  copiedAt: T.at("voice>") - A2,    // VOICE COPIED ✓
  videoAt: B.call - A2 - 2,         // (no video step in v2: straight to the call)
  callAt: B.call - A2 - 2,          // "Calling School office..." on "call"
  talkAt: T.at("school#3") - A2,    // connected: the AI voice talks
  bubbleAt: T.at("school#3") - A2 + 3,
};
const OPTS_MIMIC: A26Opts = { mimic: MIMIC };

/** a3: t = f - A3: EXCUSED just after "bought" (the click 3 frames before); the link sent on "then" */
const EXCUSE = B.bought - A3 + 2, CLICK = EXCUSE - 3, SEND = B.then - A3 + 1, CLICK2 = SEND - 3;
const OPTS_OFFICE: A26Opts = { office: { excuseAt: EXCUSE, sendAt: SEND } };

/** a4: t = f - A4: ding -> email -> "link" -> "join" -> click on "class" -> the class (his tile) */
const DING = 2, OPEN = W_SENT - A4 + 2, LINK = T.at("link") - A4, JOIN = B.join - A4, CLICKJ = W_CLASS - A4 + 1, INCLASS = CLICKJ + 3;
const FALL = B.home2 - A4;          // shock -> despair in his own camera tile
const a4Screen = (t: number): A26Screen => (t < OPEN ? "ended" : t < INCLASS ? "email" : "class");
const a4Opts = (t: number): A26Opts => ({
  ended: { dingAt: DING },
  email: { openAt: OPEN, linkAt: LINK, joinAt: JOIN, clickAt: CLICKJ },
  grid: {
    layout: "big", joinAt: INCLASS, wave: true,
    self: { gen: "alpha", pose: aPose("alpha", "bedLaptop", "deskLaptop"), expr: t < FALL ? "shock" : aExpr("despair", "sad"), extra: { bedhead: true, down: 0.2, colors: { top: "#4f7fd0", pants: "#4f7fd0", blanket: "#34466e" } } },
  },
});

// ================================================================ Alpha in bed (A's marks)
const M = SICKROOM_MARKS;
const ALPHA_S = M.alphaScale;
const mpuA = mpuOf("alpha", undefined, ALPHA_S);
const GEN_A = GENS.find((g) => g.id === "alpha");
const SEAT = M.alphaSit;
const P_COUGH = aPose("alpha", "bedCough", "deskStare"), P_COUGH_B = aPose("alpha", "bedCoughB", P_COUGH);
const P_TYPE = aPose("alpha", "bedLaptop", "deskLaptop");
const P_WAVE = aPose("alpha", "bedWave", "deskLaptop"), P_WAVE_B = aPose("alpha", "bedWaveB", P_WAVE);
/** his pajamas (cast7: Alpha's bed poses take colors { top, pants, blanket }); the OTS sprite (ots.tsx) wears the same */
export const PJ26 = { top: "#4f7fd0", pants: "#4f7fd0", blanket: "#34466e" };
const KEYS = (INK_MOD as unknown as { anchors?: (gen: unknown, pose: string) => Record<string, [number, number]> }).anchors?.(GENS.find((g) => g.id === "alpha"), P_TYPE)?.keys ?? [150, 462];
const X_COUGH = aExpr("fakeCough", "laugh"), X_MISCH = aExpr("mischievous", "smug"), X_DESPAIR = aExpr("despair", "sad");
/** his face (head centre) for a pose, world */
const faceOf = (pose: string): V3 => {
  const hb = INK.headBox(GEN_A, { pose }), sy = INK.seatY(GEN_A, pose) ?? 500;
  return [SEAT[0] + (hb.cx - 150) * mpuA, SEAT[1] + (sy - hb.cy) * mpuA, SEAT[2]];
};
const LIGHT = M.light.e26;
/** the Chromebook on his lap (screen toward him: he faces +z, so rotY = PI) */
const LAP = (() => {
  const sy = INK.seatY(GEN_A, P_TYPE) ?? 500, ky = SEAT[1] + (sy - KEYS[1]) * mpuA;
  return { pos: [SEAT[0] + (KEYS[0] - 150) * mpuA, ky - 0.035 - 0.019, SEAT[2] + 0.2] as V3, rotY: Math.PI, open: 1.86 };
})();
const LID = "#8a909c";
/** a cough "hop": shoulders jerk up and settle */
const hop = (f: number, at: number[]) => at.reduce((s, c) => { const k = f - c; return s + (k >= 0 && k < 8 ? Math.sin((Math.PI * k) / 8) * Math.exp(-k / 4) : 0); }, 0);
const alpha = (pose: string, expr: [number, string][] | string, o: { look?: number; glow?: number; tint?: string; gain?: number; extra?: Record<string, unknown>; dy?: number } = {}) => (
  <SeatedCard gen="alpha" seat={[SEAT[0], SEAT[1] + (o.dy ?? 0), SEAT[2]]} scale={ALPHA_S} pose={pose} expr={expr} look={o.look ?? 0} shadow={0}
    colors={PJ26} extra={{ screenGlow: o.glow ?? 0.45, bedhead: true, ...(o.extra ?? {}) }} gain={o.gain ?? LIGHT.gain} tint={o.tint ?? LIGHT.tint} />
);
const room = (o: { front?: boolean } = {}) => <SickRoom era="e26" front={o.front} />;

// ================================================================ Mom (a1): mom26, or a stand-in until cast7 draws her
const MOM_ID = exId("mom26", "womanLong") as ExtraId;
const MOM_OUT = ((MOM_ID as string) === "mom26" ? exOutfit("mom2026", "casual") : "casual") as Outfit;
const MOM_NO = exPose("doorNo", "armsCrossed");
/** Mom at the bedside on the door side (A's BEDSIDE mark). Not IN the doorway: in 9:16 no camera holds both the kid's
 *  face and the doorway (A's DOOR_CAM leaves Alpha 36 deg off-axis; a back-corner camera puts the lamp in the
 *  foreground and sees him from the side) */
const MOM_AT: V3 = [BEDSIDE.pos[0] + 0.02, 0, BEDSIDE.pos[2] - 0.06];
const momPerson = (f: number): CrowdPerson => {
  const shaking = f >= SHAKE0 && f < SHAKE1;
  const n = exFrames(MOM_NO);
  // the head shake: doorNo's own 2 frames when drawn, else the eyes / face swing (look) left-right-left
  const sw = shaking ? Math.sin(((f - SHAKE0) / (SHAKE1 - SHAKE0)) * Math.PI * 3) : 0;
  const frame = n > 1 && shaking ? (sw > 0 ? 1 : 0) : 0;
  const look = n > 1 ? -0.35 : -0.35 + (shaking ? 0.55 * sw : 0);
  return {
    id: MOM_ID, outfit: MOM_OUT, pose: MOM_NO as ExtraPose, frame, expr: exExpr("stern", "deadpan") as ExtraExpr, look,
    pos: MOM_AT, seed: 26, shadow: 0.5, ...BEDSIDE.light,
  };
};
const momFace = (): V3 => { const h = EXA.extraInfo(MOM_ID, MOM_NO, 0).head; return [MOM_AT[0] + (h.cx - 150) * 0.0046, (500 - h.cy) * 0.0046, MOM_AT[2]]; };

// ================================================================ over-the-shoulder cameras + the head sprite
type Ots = { pos: V3; f: V3; r: V3; u: V3 };
function camOts(target: V3, dist: number, side: number, yaw: number, pitch: number, lift = 0): Ots {
  const f: V3 = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const r: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)];
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { pos: [target[0] - f[0] * dist + r[0] * side, target[1] - f[1] * dist + lift, target[2] - f[2] * dist + r[2] * side], f, r, u };
}
/** the head + shoulder sprite along the mid camera's ray so the head centre lands at `head` px (1080 x 1920) */
function otsCard(c: Ots, head: [number, number], fovDeg: number, pxPerTex = 0.8, dS = 0.32) {
  const tanV = Math.tan((fovDeg / 2) * Math.PI / 180), tanH = tanV * 1080 / 1920;
  const TEXW = 1700, TEXH = 2200, HX = 190, HY = 470;
  const h = (TEXH * pxPerTex / 1920) * 2 * dS * tanV;
  const cx = head[0] + (TEXW / 2 - HX) * pxPerTex, cy = head[1] + (TEXH / 2 - HY) * pxPerTex;
  const nx = (cx - 540) / 540, ny = -(cy - 960) / 960;
  const pos = [0, 1, 2].map((i) => c.pos[i] + dS * (c.f[i] + nx * tanH * c.r[i] + ny * tanV * c.u[i])) as V3;
  return { pos, cam: c.pos, h };
}
/** the lap screen centre + its normal (toward him) */
const SC = chromebookCentre(LAP.pos, LAP.rotY, LAP.open);
const SN = (() => { const p = chromebookCentre(LAP.pos, LAP.rotY, LAP.open, 1); return [p[0] - SC[0], p[1] - SC[1], p[2] - SC[2]] as V3; })();
/** OTS: looking at the screen nearly along its normal (the camera sits on his side of the glass: -z) */
const OTS_PITCH = Math.asin(Math.min(0.9, Math.max(0.2, SN[1]))) + 0.1, OTS_YAW = 0.08, OTS_FOV = 44;
const otsAt = (d: number, side: number) => camOts([SC[0], SC[1] + 0.006, SC[2]], d, side, OTS_YAW, OTS_PITCH);
const HEAD_PX: [number, number] = [70, 1520];
const O2a = otsAt(0.63, 0.0), O2b = otsAt(0.585, 0.004), O2m = otsAt(0.605, 0.002);
const SP2 = otsCard(O2m, HEAD_PX, OTS_FOV, 0.62);
const O4a = otsAt(0.63, 0.0), O4b = otsAt(0.585, 0.004), O4m = otsAt(0.605, 0.002);
const SP4 = otsCard(O4m, HEAD_PX, OTS_FOV, 0.62);
for (const o of [O2a, O2b, O4a, O4b]) if (o.pos[2] < M.room.z0 + 0.06) throw new Error(`a26: OTS camera behind the back wall (z ${o.pos[2].toFixed(2)})`);
const otsCam = (a: Ots, b: Ots, f0: number, f1: number): Cam => ({
  cam: [{ f: f0, pos: dolly(a.pos, b.pos, f0, f1, ease.inOut), look: dolly([SC[0], SC[1] + 0.006, SC[2]], [SC[0], SC[1] + 0.004, SC[2]], f0, f1, ease.inOut), fov: OTS_FOV }],
  dof: { blur: 3, focus: SC },
});

// ================================================================ the secretary (a3)
const SEC_ID = exId("secretary26", "womanSilver") as ExtraId;
const SEC_OUTFIT = ((SEC_ID as string) === "secretary26" ? exOutfit("secretary2026", "casual") : "casual") as Outfit;
const SEC_WATCH = exPose("deskMonitor", "sitDesk"), SEC_CLICK = exPose("deskClick", SEC_WATCH);
const MPU_X = 0.0046;
const secPerson = (f: number): CrowdPerson => {
  const t = f - A3, clicking = (t >= CLICK && t < CLICK + 6) || (t >= CLICK2 && t < CLICK2 + 6);
  const pose = clicking ? SEC_CLICK : SEC_WATCH;
  // the nod: deskMonitor's 2 frames swapped slowly while "Mom" talks (frame 1 = head down)
  const nod = !clicking && t < EXCUSE && t >= 2 && Math.floor((t - 2) / 5) % 2 === 1 ? 1 : 0;
  const fr = exFrames(pose) > 1 ? nod : 0;
  const d = EXA.extraAnchors(SEC_ID, pose, fr).pts.desk ?? [150, 364];
  const at = OFFICE.sec;
  return {
    id: SEC_ID, outfit: SEC_OUTFIT, pose: pose as ExtraPose, frame: fr, expr: (t >= EXCUSE + 2 ? exExpr("smile", "happy") : exExpr("focus", "neutral")) as ExtraExpr,
    pos: [at[0], OFFICE.desk.top - (500 - d[1]) * MPU_X, at[2]], seed: 55, look: SEC_WATCH === "deskMonitor" ? 0 : 0.5, shadow: 0, ...OFFICE.light.sec,
  };
};
const secFace = (): V3 => { const h = EXA.extraInfo(SEC_ID, SEC_WATCH, 0).head, d = EXA.extraAnchors(SEC_ID, SEC_WATCH, 0).pts.desk ?? [150, 364]; return [OFFICE.sec[0] + (h.cx - 150) * MPU_X, OFFICE.desk.top + (d[1] - h.cy) * MPU_X, OFFICE.sec[2]]; };

/** key sound events (absolute frames) for the mix */
export const SFX7D = {
  cough: COUGHS, momNo: B.no, aiClick: A2 + MIMIC.openAt, aiProcessing: [A2 + MIMIC.voiceAt - 4, A2 + MIMIC.copiedAt], copied: A2 + MIMIC.copiedAt,
  callRing: A2 + MIMIC.callAt, officeClick: [A3 + CLICK, A3 + CLICK2], excusedChime: A3 + EXCUSE, emailDing: A4 + DING,
  joinClick: A4 + CLICKJ, joinTone: A4 + INCLASS, classChatter: [A4 + INCLASS, END],
};

export function act26(): Shot[] {
  // -------------------------------------------------------------- a1: medium two-shot, slow glide in
  const FA = faceOf(P_COUGH), FM = momFace();
  const MID1: V3 = [(FA[0] + FM[0]) / 2, 1.08, (FA[2] + FM[2]) / 2];
  const c1: Cam = {
    cam: [{ f: A1, pos: dolly([0.42, 1.48, 2.8], [0.39, 1.42, 2.4], A1, A2, glide), look: dolly([MID1[0], MID1[1] + 0.04, MID1[2]], [MID1[0] - 0.02, MID1[1] + 0.02, MID1[2]], A1, A2, glide), fov: 46 }],
    dof: { blur: 2.5, focus: (f: number) => (f < B.no - 10 ? FA : f < DROP + 2 ? lerp3(FA, FM, 0.5) : FA) },
  };
  const a1Expr: [number, string][] = [[A1, X_COUGH], [COUGHS[1] + 10, "neutral"], [DROP, "sad"], [SLY, X_MISCH]];
  const a1Pose = (f: number) => (f >= COUGHS[1] + 10 ? P_TYPE : COUGHS.some((c) => f >= c && f < c + 6) ? P_COUGH_B : P_COUGH);

  // -------------------------------------------------------------- a2: over his shoulder, slow push
  const c2 = otsCam(O2a, O2b, A2, A3);

  // -------------------------------------------------------------- a3: the office, across the counter, slow drift
  const SF = secFace(), MON = monitorPoint(OFFICE.monitor.pos, OFFICE.monitor.rotY, 320, 180);
  const mid3 = lerp3(SF, MON, 0.55);
  const c3: Cam = {
    cam: [{ f: A3, pos: dolly([0.02, 1.54, 0.9], [0.06, 1.52, 0.74], A3, A4, ease.inOut), look: dolly([mid3[0] - 0.02, mid3[1] - 0.05, mid3[2]], [mid3[0] + 0.01, mid3[1] - 0.05, mid3[2]], A3, A4, ease.inOut), fov: 42 }],
    dof: { blur: 4, focus: (f: number) => lerp3(SF, MON, clamp01((f - A3 - 6) / 8) * 0.6) },
  };

  // -------------------------------------------------------------- a4: over his shoulder: email -> class, slow push
  const c4 = otsCam(O4a, O4b, A4, A5);

  // -------------------------------------------------------------- a5: front close (from the laptop side), then the pull back to HOOK_CAM
  const F5 = faceOf(P_WAVE);
  const PULL0 = B.pajamas - 30, PULL1 = END - 2;   // ~86 frames, geometric + smoothstep: image speed <= ~8-9 px/frame
  const p5a: V3 = [F5[0] + 0.08, F5[1] + 0.72, F5[2] + 1.92], p5b: V3 = [F5[0] + 0.07, F5[1] + 0.68, F5[2] + 1.76];   // high: the wall behind the label stays plain (the poster above frame)
  const l5: V3 = [F5[0], F5[1] - 0.16, F5[2]];
  /** the pull back: distance to his face grows geometrically (constant scale-change rate = even image speed) */
  const R5 = Math.hypot(HOOK_CAM.pos[0] - F5[0], HOOK_CAM.pos[1] - F5[1], HOOK_CAM.pos[2] - F5[2]) / Math.hypot(p5b[0] - F5[0], p5b[1] - F5[1], p5b[2] - F5[2]);
  const pullK = (f: number) => (Math.pow(R5, ease.inOut(clamp01((f - PULL0) / (PULL1 - PULL0)))) - 1) / (R5 - 1);
  const c5: Cam = {
    cam: [{ f: A5,
      pos: (f: number) => (f < PULL0 ? lerp3(p5a, p5b, ease.inOut(clamp01((f - A5) / (PULL0 - A5)))) : lerp3(p5b, HOOK_CAM.pos, pullK(f))),
      look: (f: number) => (f < PULL0 ? l5 : lerp3(l5, HOOK_CAM.look, pullK(f))),
      fov: (f: number) => (f < PULL0 ? 34 : 34 + (HOOK_CAM.fov - 34) * pullK(f)) }],
    dof: { blur: (f: number) => 5 * (1 - glide(clamp01((f - PULL0) / (PULL1 - PULL0)))), focus: () => F5 },
  };
  const a5Extra = (): Record<string, unknown> => ({ down: 0.35 });
  /** the weak wave back at the teacher from "school" (2 frames swapped slowly) */
  const WAVE0 = T.at("school#5") - 4;

  return [
    base("a1", A1, A2, c1, ({ f }) => (<>
      {room()}
      <Chromebook {...LAP} color={LID} screen="mimic" t={f - A2} opts={OPTS_MIMIC} spill={1} spillColor="#ffd9c4" />
      {alpha(a1Pose(f), a1Expr, { look: f >= SLY ? 0.3 : 0, glow: 0.3, dy: 0.01 * hop(f, COUGHS), extra: f >= SLY ? { down: 0.6 } : {} })}
      <Crowd people={[momPerson(f)]} maxNear={2} shadow={0} cull={false} />
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e26", "e17", A1) }),
    base("a2", A2, A3, c2, ({ f }) => (<>
      {room({ front: true })}
      <Chromebook {...LAP} color={LID} screen="mimic" t={f - A2} opts={OPTS_MIMIC} spill={1.2} spillColor="#c9a8ff" res={3} />
      <OtsAlpha7 pos={SP2.pos} cam={SP2.cam} h={SP2.h} gain={0.92} tint="#f2e8ff" grin />
    </>)),
    base("a3", A3, A4, c3, ({ f }) => (<>
      <FrontOffice t={f - A3} opts={OPTS_OFFICE} calmBoard />
      <Crowd people={[secPerson(f)]} maxNear={2} shadow={0} cull={false} />
    </>)),
    base("a4", A4, A5, c4, ({ f }) => {
      const t = f - A4;
      return (<>
        {room({ front: true })}
        <Chromebook {...LAP} color={LID} screen={a4Screen(t)} t={t} opts={a4Opts(t)} spill={1.2 + (t >= DING && t < DING + 10 ? 0.8 : 0)} spillColor={t < OPEN && t >= DING ? "#ffe08a" : "#e6eeff"} res={3} />
        <OtsAlpha7 pos={SP4.pos} cam={SP4.cam} h={SP4.h} gain={0.95} tint="#eef2ff" grin={t < OPEN} slump={clamp01((t - FALL + 6) / 10)} />
      </>);
    }),
    base("a5", A5, END, c5, ({ f }) => (<>
      {room()}
      <Chromebook {...LAP} color={LID} screen="class" t={f - A4} opts={a4Opts(f - A4)} spill={1.3} />
      {alpha(f >= WAVE0 && Math.floor((f - WAVE0) / 7) % 2 === 1 ? P_WAVE_B : f >= WAVE0 ? P_WAVE : P_TYPE, [[A5, X_DESPAIR], [B.pajamas, aExpr("deadpan", X_DESPAIR)]], { look: 0, glow: 0.5, tint: "#eef0ff", extra: a5Extra() })}
    </>)),
  ];
}
