// Video 07 act file — owner: agent C (only writer). 2017, Gen Z: "Gen Z didn't fake anything. They just told Mom they didn't
// feel like going. And Mom said… okay."
//   z1 [B.z1, B.z2)   era change (e01 -> e17): kidZ in bed, perfectly healthy, lying back scrolling her phone; the phone's glow
//                      on her face (we never see its screen). Slow glide in.
//   z2 [B.z2, B.z3)   the corner shot (as m1: bed + the open door in one frame): Mom (main-cast Gen X) in the doorway with a
//                      coffee mug, deadpan; kidZ barely looks up and shrugs at "going". Slow push.
//   z3 [B.z3, B.a1)   same camera, still drifting: a beat… at "okay" Mom shrugs, sips, walks off through the door; kidZ smug,
//                      back to the phone.
// Sound events (for the mix): TAPS (phone scroll swipes/taps), SHRUG (kid's sigh-shrug), SIP (mug sip), STEPS_Z (Mom walks
// off), DOOR17 (door/cardigan rustle as she leaves).
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Card } from "../../../engine/cast";
import { Crowd, CrowdPerson, ExtraExpr, ExtraPose, POSE_FRAMES } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { SickRoom, DUVET } from "../locations/bedroom";
import { xPose, xExpr, aPose, aExpr, pts } from "../../gen06/locations/living";
import { screenGlowLight, SCREEN_FACE } from "../../gen03/locations/screens";
import { ZEE, DOOR_STAND, MOM_IN, ZEE_CORNER, MPU, M, headOf } from "../locations/mz";
import { clamp01, lerp3 } from "./common";

const ERA = "e17" as const;
const LIGHT = M.light.e17;
const G = ERA_GRADE.e17;
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** cast7's `sipMug` (Mom sipping) is optional: without it she shrugs and walks off */
const HAS_SIP = aPose("x", "sipMug", "") === "sipMug";
// ---------------------------------------------------------------- beats (absolute frames)
/** phone swipes while she scrolls (z1 + the start of z2): every ~9-14 frames */
export const TAPS = [B.z1 + 8, B.z1 + 19, B.z1 + 29, B.z1 + 42, B.z1 + 51, B.z2 + 6, B.z2 + 17, B.z2 + 30];
export const SHRUG = B.going - 4;                 // she shrugs "don't feel like going"
export const OKAY = B.okay - 4;                   // Mom's shrug "okay"
export const SIP = B.okay + 4;                    // Mom sips her coffee
export const WALK0 = HAS_SIP ? B.okay + 10 : B.okay + 6;                 // Mom turns away and walks off through the door
export const SMUG = B.okay + 2;                   // kidZ smug, back to the phone

// ---------------------------------------------------------------- poses (cast7's names; stand-ins until READY)
const P = {
  scroll: xPose("bedScroll", "holdBackEmpty"),
  shrug: xPose("bedShrug", "holdBackEmpty"),
};
const E = { bored: xExpr("bored", "bored"), smug: xExpr("smug", "smug"), neutral: xExpr("neutral", "neutral") };
const X = { doorMug: aPose("x", "doorMug", "default"), shrugMug: aPose("x", "shrugMug", "default"), sip: aPose("x", "sipMug", aPose("x", "doorMug", "default")), walk: aPose("x", "walk", "default"), walkB: aPose("x", "walkB", "default") };
/** Mom's 2017 home clothes (cast7, CAST.md): robe, tee, pants */
const MOM_COL = { top: "#a98fb8", tee: "#ece6f0", pants: "#7d86a8", shoe: "#d9c3a5", sole: "#a8906c" };
const XE = { deadpan: aExpr("deadpan", "deadpan"), meh: aExpr("meh", "deadpan") };
const frames = (p: ExtraPose) => POSE_FRAMES[p] ?? 1;

// ---------------------------------------------------------------- the people
const kidZ = (p: ExtraPose, expr: ExtraExpr, o: Partial<CrowdPerson> = {}): CrowdPerson => ({
  id: ZEE.id, outfit: ZEE.outfit, colors: { ...(ZEE.outfit === "pajamas" ? ZEE.colors : {}), blanket: DUVET[ERA] }, seed: ZEE.seed,
  pose: p, frame: 0, expr, look: 0, pos: M.kidSit, shadow: 0, ...LIGHT, ...o,
});
const kidHead = (pose: ExtraPose, frame = 0, base: V3 = M.kidSit): V3 => headOf(ZEE.id, pose, frame, base);
/** the phone: the pose's `phone` anchor if drawn, else in front of her chest */
const phonePoint = (pose: ExtraPose, frame = 0, base: V3 = M.kidSit): V3 => {
  const a = pts(ZEE.id, pose, frame).phone;
  return a ? [base[0] + (a[0] - 150) * MPU, base[1] + (500 - a[1]) * MPU, base[2] + 0.12] : add3(kidHead(pose, frame, base), [0.02, -0.1, 0.16]);
};
/** the cool flicker of a scrolling screen: slow swells + a quick dip at each swipe */
/** the thumb frame of the scroll pose: swaps for 3 frames at every swipe */
const thumb = (f: number) => (frames(P.scroll) > 1 && TAPS.some((t) => f >= t && f < t + 3) ? 1 : 0);
const flick = (f: number) => 0.8 + 0.12 * Math.sin(f * 0.21) + 0.08 * Math.sin(f * 0.53) - TAPS.reduce((s, t) => s + (f >= t && f < t + 3 ? 0.18 : 0), 0);

// ================================================================ z1: healthy, scrolling
const FZ = (): V3 => add3(kidHead(P.scroll), [0, -0.1, 0]);
const z1Shot: Shot = {
  id: "z1", from: B.z1, to: B.z2, look: "interior", grade: eraGradeIn(ERA, "e01", B.z1), bloom: 0.55, xfade: ERA_XFADE,
  cam: [{ f: B.z1, pos: dolly([0.34, 1.4, 1.95], [0.26, 1.38, 1.7], B.z1, B.z2), look: dolly([-0.22, 1.2, -1.15], [-0.24, 1.2, -1.15], B.z1, B.z2), fov: (f: number) => 32 - 2 * ease.glide((f - B.z1) / (B.z2 - B.z1)) }],
  dof: { blur: 3.5, focus: () => kidHead(P.scroll) },
  scene: ({ f }) => (
    <SickRoom era={ERA}>
      <Crowd people={[kidZ(P.scroll, E.neutral, { frame: thumb(f), look: -0.5, tint: SCREEN_FACE.cool17.tint, gain: LIGHT.gain * 0.98 })]} maxNear={2} shadow={0} cull={false} />
      {screenGlowLight({ screen: phonePoint(P.scroll), face: kidHead(P.scroll), intensity: 0.06, wash: 0.15, radius: 0.34, flicker: flick(f) })}
    </SickRoom>
  ),
};

// ================================================================ z2 + z3: Mom at the door (one continuous camera)
const lookYaw = (p: V3, yawDeg: number, y = 0.9): V3 => { const a = (yawDeg * Math.PI) / 180; return [p[0] + Math.cos(a) * 3, y, p[2] + Math.sin(a) * 3]; };
const CZ = { a: { pos: [-1.9, 2.3, -1.55] as V3, yaw: 26, fov: 56 }, b: { pos: [-1.84, 2.28, -1.5] as V3, yaw: 26, fov: 55 }, c: { pos: [-1.78, 2.25, -1.45] as V3, yaw: 25, fov: 53 } };
/** one smooth move over z2 + z3: a -> b at the z2/z3 cut, b -> c to the end */
const zu = (f: number) => ease.glide((f - B.z2) / (B.a1 - B.z2));
const zPos = (f: number): V3 => lerp3(CZ.a.pos, CZ.c.pos, zu(f));
const zLook = (f: number): V3 => lerp3(lookYaw(CZ.a.pos, CZ.a.yaw), lookYaw(CZ.c.pos, CZ.c.yaw), zu(f));
const zFov = (f: number) => CZ.a.fov + (CZ.c.fov - CZ.a.fov) * zu(f);

const DIR: V3 = (() => { const d: V3 = [DOOR_STAND[0] - MOM_IN[0], 0, DOOR_STAND[2] - MOM_IN[2]]; const l = Math.hypot(d[0], d[2]); return [d[0] / l, 0, d[2] / l]; })();
const momAt = (f: number): { pos: V3; pose: string; expr: string; flip: boolean } => {
  if (f < OKAY) return { pos: MOM_IN, pose: X.doorMug, expr: XE.deadpan, flip: false };
  if (!HAS_SIP || f < SIP) return { pos: MOM_IN, pose: f < WALK0 ? X.shrugMug : X.walk, expr: XE.meh, flip: false };
  if (f < WALK0) return { pos: add3(MOM_IN, [0, 0.012 * Math.sin(Math.PI * clamp01((f - SIP) / (WALK0 - SIP))), 0]), pose: X.sip, expr: XE.deadpan, flip: false };
  // walks off toward the door (flipped: stepping to screen-right), 2 walk frames, her head turned away
  const k = f - WALK0;
  return { pos: add3(MOM_IN, DIR, 0.045 * k), pose: Math.floor(k / 5) % 2 ? X.walkB : X.walk, expr: XE.meh, flip: true };
};
const zScene = (f: number) => {
  const m = momAt(f);
  const hopK = clamp01((f - SHRUG) / 14), shrug = f >= SHRUG && f < SHRUG + 14, up = shrug ? 0.016 * Math.sin(Math.PI * hopK) : 0;
  const back = f >= SMUG;
  const kid = kidZ(P.scroll, back ? E.smug : E.neutral, { frame: thumb(f), pos: add3(ZEE_CORNER, [0, up, 0]), look: -0.5, tint: SCREEN_FACE.cool17.tint, gain: LIGHT.gain * 0.98 });
  return (
    <SickRoom era={ERA} doorOpen={1.5}>
      <Crowd people={[kid]} maxNear={2} shadow={0} cull={false} />
      <Card gen="x" pose={m.pose} expr={m.expr} pos={m.pos} flip={m.flip} colors={MOM_COL} shadow={0} gain={0.92} tint="#fff0dc" />
      {screenGlowLight({ screen: phonePoint(P.scroll, 0, ZEE_CORNER), face: kidHead(P.scroll, 0, ZEE_CORNER), intensity: 0.06, wash: 0.04, radius: 0.34, flicker: flick(f) })}
    </SickRoom>
  );
};
const KID_FOCUS = (): V3 => headOf(ZEE.id, P.scroll, 0, ZEE_CORNER);
const z2Shot: Shot = {
  id: "z2", from: B.z2, to: B.z3, look: "interior", grade: G, bloom: 0.55,
  cam: [{ f: B.z2, pos: zPos, look: zLook, fov: zFov }],
  dof: { blur: 3, focus: KID_FOCUS },
  scene: ({ f }) => zScene(f),
};
const z3Shot: Shot = {
  id: "z3", from: B.z3, to: B.a1, look: "interior", grade: G, bloom: 0.55,
  cam: [{ f: B.z2, pos: zPos, look: zLook, fov: zFov }],
  dof: { blur: 3, focus: KID_FOCUS },
  scene: ({ f }) => zScene(f),
};

export const act17 = (): Shot[] => [z1Shot, z2Shot, z3Shot];
void clamp01;
