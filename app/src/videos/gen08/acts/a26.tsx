// Video 08 act file — owner: agent E (only writer). Gen Alpha 2026, his room by day (frames via B / T beats only):
//   s13  [s13, s14)    era change (e17 -> e26): OVER HIS SHOULDER onto the tablet (screen toward him = toward us): OUR blocky game,
//                      his avatar gifts hers a box; sparkles when it opens (~1151), the glowing rare pet rises, "RARE PET!" pops (~1184).
//   s14  [s14, s14b)   s14a front: Alpha smug, thumbs typing; s14c OTS on the chat: the lines type out word by word with the voice.
//   s14b [s14b, s15)   same OTS: "Will you be my sigma?" typed, SEND tapped (~1355), the message goes, Lily "is typing...".
//   s15  [s15, s16)    front: the nervous wait (eyes shut, finger at SEND), then her reply YES + hearts and the tablet is turned to us
//                      while Alpha jumps up cheering (screen and reaction in one composition).
// Paper / screen rule: the screen faces the one who uses it; close-ups are over the shoulder (drawn head sprite).
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { dolly, glide } from "../../../engine/camera";
import { SeatedCard, mpuOf } from "../../../engine/cast";
import * as INK_MOD from "../../../../../characters/styles/inkcolor.js";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { clamp01, lerp3 } from "./common";
import { Room26, Tablet26, TAB26, GAME0, camOts, otsCard, OtsHead, OtsArms } from "../locations/e26";
import type { GameState, Msg } from "../locations/e26";
import { BED26 } from "../../gen05/locations/alpha26";

const INK = INK_MOD as unknown as { POSES: Record<string, string[]>; EXPRS_ALL: string[] };
const aPose = (want: string, fb: string) => (INK.POSES.alpha.includes(want) ? want : fb);
const aExpr = (want: string, fb: string) => (INK.EXPRS_ALL.includes(want) ? want : fb);

type Cam = { cam: CamKey[]; dof: Dof };
const G26 = ERA_GRADE.e26;
const base = (id: string, from: number, to: number, c: Cam, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: c.cam, dof: c.dof, look: "interior", grade: G26, bloom: 0.5, scene, ...extra });

const S13 = B.s13, S14 = B.s14, S14B = B.s14b, S15 = B.s15, S16 = B.s16;
/** the front shots / OTS cut: 30 frames of his smug face, then the screen */
const S14C = S14 + 30;

// ================================================================ the world marks
const ALPHA_S = 0.78;
const mpuA = mpuOf("alpha", undefined, ALPHA_S);
/** he sits cross-legged on his bed, facing +z (the camera of the front shots); seat = the duvet top (a little sunk) */
const AX = 0.85, AZ = 0.64;
const SEAT: V3 = [AX, BED26.bed.top - 0.012, AZ];
/** the tablet in his hands: in front of his chest, tilted back to him (screen normal up + toward -z = toward the camera behind him) */
const TH = 0.45;
const TAB_C: V3 = [AX, 0.86, AZ + 0.36];
const TAB_ROT: V3 = [TH, Math.PI, 0];
const TAB_N: V3 = [0, Math.sin(TH), -Math.cos(TH)];
const faceAt = (lift = 0): V3 => [AX + 5 * mpuA, SEAT[1] + (498 - 329) * mpuA + lift, AZ];

// ================================================================ the game timeline (frames -> screen state)
const L1 = "You're so skibidi.", L2 = "Stop fanum taxing my heart.", L3 = "Will you be my sigma?";
const A1 = T.at("skibidi>"), A2 = T.at("heart>") + 1, P3 = T.at("sigma") + 6, A3 = P3 + 2, YES_AT = T.at("it#4>") + 2;
const RARE_AT = T.at("pet") + 2;
/** typed characters as a piecewise-linear function of the frame through [frame, chars] keys (word by word with the voice) */
const keys1: [number, number][] = [[S14C, 0], [T.at("so"), 7], [T.at("skibidi"), 10], [A1 - 2, 18]];
const keys2: [number, number][] = [[T.at("stop"), 0], [T.at("fanum"), 5], [T.at("taxing"), 11], [T.at("my#1"), 18], [T.at("heart"), 21], [A2 - 2, 27]];
const keys3: [number, number][] = [[S14B + 2, 0], [T.at("you#2"), 5], [T.at("be"), 9], [T.at("my#2"), 12], [T.at("sigma"), 15], [P3 - 1, 21]];
const chars = (f: number, ks: [number, number][]) => {
  if (f < ks[0][0]) return 0;
  for (let i = 1; i < ks.length; i++) if (f <= ks[i][0]) { const [f0, c0] = ks[i - 1], [f1, c1] = ks[i]; return Math.floor(c0 + ((c1 - c0) * (f - f0)) / Math.max(1, f1 - f0)); }
  return ks[ks.length - 1][1];
};
export const CHAT_EVENTS = { gift: S13 + 19, rare: RARE_AT, line1: A1, line2: A2, send3: P3, line3: A3, yes: YES_AT, typing1: [S14C, A1 - 2], typing2: [T.at("stop"), A2 - 2], typing3: [S14B + 2, P3 - 1] };

function gameAt(f: number): GameState {
  const typed = f < A1 - 1 ? L1.slice(0, chars(f, keys1)) : f < A2 - 1 ? L2.slice(0, chars(f, keys2)) : f < P3 + 1 ? L3.slice(0, chars(f, keys3)) : "";
  const msgs: Msg[] = [];
  if (f >= A1) msgs.push({ who: "kai", text: L1, age: f - A1 });
  if (f >= A2) msgs.push({ who: "kai", text: L2, age: f - A2 });
  if (f >= A3) msgs.push({ who: "kai", text: L3, age: f - A3 });
  if (f >= YES_AT) msgs.push({ who: "lily", text: "YES", age: f - YES_AT });
  const press = [A1 - 2, A2 - 2, P3].filter((p) => f >= p).map((p) => f - p).reduce((a, b) => Math.min(a, b), 999);
  return { ...GAME0, f, gift: f - S13, rare: f - RARE_AT, rareOut: clamp01((f - (S14 - 10)) / 6), typed, msgs, dots: f >= P3 + 8 && f < YES_AT ? f - P3 - 8 : -1, press: press === 999 ? -1 : press, yes: f >= YES_AT ? f - YES_AT : -1 };
}

// ================================================================ cameras
const LIGHT = { gain: 1.0, tint: "#fff4ea" };
const ots = (a: { d: number; side: number; yaw: number; pitch?: number }) => camOts(TAB_C, a.d, a.side, a.yaw, a.pitch ?? TH);
/** screen aim: a touch below the tablet centre puts the screen in the upper-middle of the frame (key band y 560-1200) */
const aim = (o: ReturnType<typeof camOts>, dv = 0.03): V3 => [TAB_C[0] - o.u[0] * dv, TAB_C[1] - o.u[1] * dv, TAB_C[2] - o.u[2] * dv];

const O13a = ots({ d: 0.92, side: 0, yaw: 0 }), O13b = ots({ d: 0.8, side: 0, yaw: 0 }), O13m = ots({ d: 0.86, side: 0, yaw: 0 });
const O14a = ots({ d: 0.76, side: 0, yaw: 0 }), O14b = ots({ d: 0.67, side: 0, yaw: 0 }), O14m = ots({ d: 0.71, side: 0, yaw: 0 });
const HEAD13 = otsCard(O13m, [-10, 1600], 38, 0.45), HEAD14 = otsCard(O14m, [-20, 1620], 38, 0.45);

// ================================================================ s15: the cheer (screen turned to us)
const CHEER_AT = YES_AT + 3;
const jump = (f: number) => (f < CHEER_AT ? 0 : 0.16 * Math.sin(Math.min(1, (f - CHEER_AT) / 14) * Math.PI * 0.5));
const HEART = [T.at("somehow") + 2, T.at("somehow") + 16];     // heartbeat pulses (sound: 1377, 1391)
const pulse = (f: number) => HEART.reduce((a, h) => a + Math.exp(-((f - h) ** 2) / 8), 0);

export function act26(): Shot[] {
  const gameKeyF = (f: number) => gameAt(f);
  const c13: Cam = {
    cam: [{ f: S13, pos: dolly(O13a.pos, O13b.pos, S13, S14 + 2, glide), look: dolly(aim(O13a), aim(O13b), S13, S14 + 2, glide), fov: 38 }],
    dof: { blur: 3.5, focus: TAB_C },
  };
  const c14a: Cam = {
    cam: [{ f: S14, pos: dolly([AX + 0.1, 1.12, AZ + 3.1], [AX + 0.08, 1.12, AZ + 2.75], S14, S14C + 2, glide), look: dolly([AX, 0.98, AZ], [AX, 1.0, AZ], S14, S14C + 2, glide), fov: 36 }],
    dof: { blur: 5, focus: faceAt() },
  };
  const c14c: Cam = {
    cam: [{ f: S14C, pos: dolly(O14a.pos, O14b.pos, S14C, S15 + 2, glide), look: dolly(aim(O14a, 0.03), aim(O14b, 0.03), S14C, S15 + 2, glide), fov: 38 }],
    dof: { blur: 3.5, focus: TAB_C },
  };
  const c15: Cam = {
    cam: [{ f: S15, pos: (f: number): V3 => [AX + 0.0 + 0.2 * glide((f - S15) / (CHEER_AT - S15)), 1.22, AZ + 3.55 - 0.15 * glide((f - S15) / (S16 - S15))], look: (f: number): V3 => [AX + 0.02 + 0.2 * glide((f - S15) / (CHEER_AT - S15)), 1.1 + 0.4 * jump(f), AZ], fov: 36 }],
    dof: { blur: 5, focus: (f: number): V3 => faceAt(jump(f)) },
  };
  const alphaCard = (pose: string, expr: string, lift = 0, scale = ALPHA_S, look = 0) => (
    <SeatedCard gen="alpha" pose={pose} expr={expr} scale={scale} seat={[SEAT[0], SEAT[1] + lift, SEAT[2]]} shadow={0} look={look} {...LIGHT} />
  );
  const SUN_BACK: V3 = [-0.3, 1, -0.5], SUN_FRONT: V3 = [0.3, 1, 0.6];
  const room = (_f: number, front: boolean, children?: React.ReactNode) => <Room26 front={front} chairOut={0} rigOverrides={{ sunWorld: front ? SUN_BACK : SUN_FRONT, fillI: front ? 1.5 : 2.6, keyI: front ? 1.0 : 1.7, envI: front ? 0.5 : 0.9 }}>{children}</Room26>;
  const tab = (f: number) => <Tablet26 pos={TAB_C} rot={TAB_ROT} state={gameKeyF(f)} k={1.5} />;
  const HOLD = aPose("tabletHold", "sit"), TYPE = aPose("tabletType", HOLD), TYPEB = aPose("tabletTypeB", TYPE), SQUINT = aPose("sendSquint", HOLD), CHEER = aPose("cheerTablet", HOLD);
  const camO = (c: ReturnType<typeof otsCard>) => c;
  return [
    base("s13", S13, S14, c13, ({ f }) => (<>
      {room(f, true)}
      {tab(f)}
      <OtsHead pos={camO(HEAD13).pos} cam={camO(HEAD13).cam} h={HEAD13.h} {...LIGHT} />
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e26", "e17", S13) }),
    base("s14a", S14, S14C, c14a, ({ f }) => (<>
      {room(f, false)}
      {alphaCard(Math.floor((f - S14) / 4) % 2 ? TYPEB : TYPE, aExpr("smug", "happy"))}
    </>)),
    base("s14c", S14C, S14B, c14c, ({ f }) => (<>
      {room(f, true)}
      {tab(f)}
      <OtsHead pos={HEAD14.pos} cam={HEAD14.cam} h={HEAD14.h} {...LIGHT} />
    </>)),
    base("s14b", S14B, S15, c14c, ({ f }) => (<>
      {room(f, true)}
      {tab(f)}
      <OtsHead pos={HEAD14.pos} cam={HEAD14.cam} h={HEAD14.h} {...LIGHT} />
    </>)),
    base("s15", S15, S16, c15, ({ f }) => {
      const cheer = f >= CHEER_AT;
      const pose = cheer ? CHEER : f >= YES_AT ? HOLD : SQUINT;
      const expr = cheer ? aExpr(f >= T.at("worked") + 8 ? "laugh" : "happy", "happy") : f >= YES_AT ? aExpr("shock", "surprised") : aExpr("squeezeHope", "worried");
      return (<>
        {room(f, false)}
        {alphaCard(pose, expr, jump(f), ALPHA_S * (1 + 0.012 * pulse(f)))}
        {cheer ? <group position={[AX + 0.5, SEAT[1] + 0.6 + jump(f), AZ + 0.05]} rotation={[0, -0.12, -0.1]} scale={1.55}><Tablet26 pos={[0, 0, 0]} state={gameAt(f)} k={1} /></group> : null}
      </>);
    }),
  ];
}
void lerp3; void TAB26; void TAB_N; void OtsArms;
