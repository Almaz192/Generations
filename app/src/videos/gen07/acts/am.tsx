// Video 07 act file — owner: agent C (only writer). 2001, Millennials: "Millennials had moms who checked. So right before
// Mom walked in, they blasted a hair dryer on their forehead. Mom felt it… and let them stay home."
//   m1 [B.m1, B.m2)   era change (e86 -> e01): the 2001 room seen from the back-left corner (a wide-ish lens, the one frame
//                      that holds BOTH the bed and the open door): kidMill in bed in the foreground, mom02 in the doorway
//                      across the room with the thermometer, the "I know your tricks" look. Slow push toward the bed.
//   m2 [B.m2, B.m3)   close on kidMill: the dryer at his forehead — off, he glances at the door; ON at DRYER_ON (hair flying,
//                      cheeks red) until DRYER_OFF; footsteps -> he shoves it under the blanket. Slow push in.
//   m3 [B.m3, B.z1)   medium two-shot from the front: mom02 at the bedside lays her palm on his forehead at B.felt, flinches
//                      (hot!), worried; he plays weak; at B.home a tiny sly smile to the camera. Slow drift.
// Sound events (for the mix): DRYER_ON / DRYER_OFF (hair dryer whir), STEPS (footsteps 4 steps), DOOR (creak, m3 start),
// PALM (hand lands on the forehead), FLINCH (her gasp), SLY (his tiny smile).
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Crowd, CrowdPerson, ExtraExpr, ExtraPose, POSE_FRAMES } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { SickRoom, DUVET } from "../locations/bedroom";
import { xPose, xExpr, pts } from "../../gen06/locations/living";
import { screenGlowLight } from "../../gen03/locations/screens";
import { MILL, MOM_IN, BED_STAND, KID_CORNER, MPU, M, headOf } from "../locations/mz";
import { clamp01, lerp3 } from "./common";

const ERA = "e01" as const;
const LIGHT = M.light.e01;
const G = ERA_GRADE.e01;
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- beats (absolute frames)
export const DRYER_ON = B.blasted - 4;            // the whir starts just before "blasted"
export const DRYER_OFF = B.forehead + 6;          // it stops when the footsteps start
export const STEPS = [B.forehead + 4, B.forehead + 9, B.forehead + 14, B.forehead + 18]; // 4 footsteps
export const HIDE = B.forehead + 8;               // he shoves the dryer under the blanket
export const DOOR = B.m3 - 4;                     // the door creaks open (wide) as she enters
export const PALM = B.felt - 1;                   // her palm lands on his forehead
export const FLINCH = B.felt + 9;                 // "hot!"
export const RELEASE = B.stay + 2;                // her hand lifts off his forehead (so we see his face for the sly smile)
export const SLY = B.home - 3;                    // the tiny sly smile

// ---------------------------------------------------------------- poses (cast7's names; stand-ins until they are READY)
const P = {
  dryer: xPose("bedDryer", "holdBackEmpty"),                  // 3 frames: 0 = OFF (hair normal), 1-2 = ON (hair blown, air lines)
  dryerHide: xPose("bedDryerHide", "holdBackEmpty"),
  weak: xPose("bedWeak", "holdBackEmpty"),
  doorThermo: xPose("doorThermo", "stand"),
  feel: xPose("feelForehead", "stand"),
};
const E = {
  squint: xExpr("squintHot", "squint"), alarmed: xExpr("alarmed", "uhoh"), fakeSick: xExpr("fakeSick", "tired"), sly: xExpr("sly", "sly"),
  knowing: xExpr("knowing", "judge"), worried: xExpr("worried", "worried"), ouch: xExpr("ouch", "shock"),
};
const frames = (p: ExtraPose) => POSE_FRAMES[p] ?? 1;
/** pose frame that cycles every `hold` frames from `f0` (hair flutter, 2-frame poses) */
const cyc = (p: ExtraPose, f: number, f0: number, hold = 3) => (frames(p) > 1 ? Math.floor(Math.max(0, f - f0) / hold) % frames(p) : 0);

// ---------------------------------------------------------------- the people
const kidBase = (f: number, p: ExtraPose, expr: ExtraExpr, o: Partial<CrowdPerson> = {}): CrowdPerson => ({
  id: MILL.id, outfit: MILL.outfit, colors: { ...(MILL.outfit === "pajamas" ? MILL.colors : {}), blanket: DUVET[ERA] }, seed: MILL.seed,
  pose: p, frame: 0, expr, look: 0, pos: M.kidSit, shadow: 0, ...LIGHT, ...o,
});
const momBase = (p: ExtraPose, expr: ExtraExpr, pos: V3, o: Partial<CrowdPerson> = {}): CrowdPerson => ({
  id: "mom02", outfit: "mom2002", seed: 2, pose: p, frame: 0, expr, look: 0, pos, shadow: 0, gain: 0.94, tint: "#fff0dc", ...o,
});
/** the soles of an extra card so that its pose anchor lands on world point `at` (falls back to `fb` when the pose has none) */
const soleFor = (id: CrowdPerson["id"], pose: ExtraPose, frame: number, name: string, at: V3, fb: V3): V3 => {
  const a = pts(id, pose, frame)[name];
  return a ? [at[0] - (a[0] - 150) * MPU, at[1] - (500 - a[1]) * MPU, at[2]] : fb;
};

const kidHead = (pose: ExtraPose, frame = 0): V3 => headOf(MILL.id, pose, frame, M.kidSit);

// ================================================================ m1: the corner shot
// camera: the back-left corner above the dresser, looking diagonally across the room: the kid close at the left, the
// doorway (Mom) far at the right (a 62 deg lens: horizontal ~40 deg)
const C1a = { pos: [-1.9, 2.3, -1.55] as V3, yaw: 24, fov: 56 };
const C1b = { pos: [-1.78, 2.25, -1.45] as V3, yaw: 23, fov: 53 };
const lookYaw = (p: V3, yawDeg: number, y = 0.8): V3 => { const a = (yawDeg * Math.PI) / 180; return [p[0] + Math.cos(a) * 3, y, p[2] + Math.sin(a) * 3]; };
const m1Shot: Shot = {
  id: "m1", from: B.m1, to: B.m2, look: "interior", grade: eraGradeIn(ERA, "e86", B.m1), bloom: 0.55, xfade: ERA_XFADE,
  cam: [{ f: B.m1, pos: dolly(C1a.pos, C1b.pos, B.m1, B.m2), look: (f: number) => lerp3(lookYaw(C1a.pos, C1a.yaw), lookYaw(C1b.pos, C1b.yaw), ease.glide((f - B.m1) / (B.m2 - B.m1))), fov: (f: number) => C1a.fov + (C1b.fov - C1a.fov) * ease.glide((f - B.m1) / (B.m2 - B.m1)) }],
  dof: { blur: 3, focus: () => headOf(MILL.id, P.weak, 0, KID_CORNER) },
  scene: ({ f }) => {
    const u = clamp01((f - B.m1) / 40);
    return (
      <SickRoom era={ERA}>
        <Crowd people={[
          kidBase(f, P.weak, E.fakeSick, { look: 0.6, pos: KID_CORNER }),
          momBase(P.doorThermo, E.knowing, MOM_IN, { frame: frames(P.doorThermo) > 1 ? 1 : 0, gain: 0.9 + 0.04 * u }),
        ]} maxNear={3} shadow={0} cull={false} />
      </SickRoom>
    );
  },
};

// ================================================================ m2: the dryer
// frame 0 of the dryer pose = OFF (he holds it at his forehead, hair normal, sly eyes on the door); frames 1-2 = ON (hair
// blown, cheeks red, air lines flicker); at the footsteps he startles (frame 0, alarmed) and shoves it under the blanket
const KH = kidHead(P.dryer);
const FOCUS2: V3 = add3(KH, [0.12, -0.06, 0]);
const nozzle = (frame: number): V3 => { const a = pts(MILL.id, P.dryer, frame).dryer; return a ? [M.kidSit[0] + (a[0] - 150) * MPU, M.kidSit[1] + (500 - a[1]) * MPU, M.kidSit[2] + 0.1] : add3(KH, [0.2, 0, 0.1]); };
const m2Shot: Shot = {
  id: "m2", from: B.m2, to: B.m3, look: "interior", grade: G, bloom: 0.55,
  cam: [{ f: B.m2, pos: (f: number) => add3(FOCUS2, [0.1 - 0.05 * ease.glide((f - B.m2) / (B.m3 - B.m2)), 0.1, 2.5 - 0.5 * ease.glide((f - B.m2) / (B.m3 - B.m2))]), look: () => add3(FOCUS2, [0, -0.1, 0]), fov: 38 }],
  dof: { blur: 5, focus: () => KH },
  scene: ({ f }) => {
    const on = f >= DRYER_ON && f < DRYER_OFF, hidden = f >= HIDE, pre = f < DRYER_ON;
    const pose = hidden ? P.dryerHide : P.dryer;
    const expr = hidden || f >= DRYER_OFF ? E.alarmed : on ? E.squint : E.sly;
    const frame = on ? 1 + (Math.floor((f - DRYER_ON) / 2) % 2) : hidden ? cyc(P.dryerHide, f, HIDE, 4) : 0;
    // the hot air: a warm glow from the nozzle on his forehead, swelling in and out with the whir
    const heat = on ? clamp01((f - DRYER_ON) / 6) * clamp01((DRYER_OFF - f) / 5) : 0;
    return (
      <SickRoom era={ERA}>
        <Crowd people={[kidBase(f, pose, expr, { frame, look: pre ? 0.6 : 0 })]} maxNear={2} shadow={0} cull={false} />
        {heat > 0 ? screenGlowLight({ screen: nozzle(frame), face: add3(KH, [0.02, 0.05, 0]), color: "#ff9a5a", intensity: 0.35, distance: 1.2, wash: 0.3, radius: 0.24, flicker: heat * (0.9 + 0.1 * Math.sin(f * 1.7)) }) : null}
      </SickRoom>
    );
  },
};

// ================================================================ m3: Mom feels the forehead
const KID3: V3 = [M.kidSit[0] - 0.14, M.kidSit[1], M.kidSit[2]];            // a little left in the bed so Mom's head is clear of his
const FOREHEAD = (): V3 => { const h = headOf(MILL.id, P.weak, 0, KID3); return add3(h, [0.1, 0.09, 0]); };   // top-right of his forehead
const m3Cam = {
  p0: [0.3, 1.4, 3.3] as V3, p1: [0.26, 1.38, 3.0] as V3,
  l0: [0.2, 1.12, -1.1] as V3, l1: [0.18, 1.12, -1.1] as V3, fov: 40,
};
const m3Shot: Shot = {
  id: "m3", from: B.m3, to: B.z1, look: "interior", grade: G, bloom: 0.55,
  cam: [{ f: B.m3, pos: dolly(m3Cam.p0, m3Cam.p1, B.m3, B.z1), look: dolly(m3Cam.l0, m3Cam.l1, B.m3, B.z1), fov: m3Cam.fov }],
  dof: { blur: 3.5, focus: () => headOf(MILL.id, P.weak, 0, KID3) },
  scene: ({ f }) => {
    const touch = f >= PALM;
    const flinch = f >= FLINCH && f < FLINCH + 10;
    const sly = f >= SLY;
    // Mom steps in from the door side, bends and lays her palm on his forehead (PALM); on "hot" the hand snaps back and returns
    const arrive = ease.inOut((f - B.m3) / (PALM - B.m3));
    const snap = Math.sin(Math.PI * clamp01((f - FLINCH) / 9));
    const off = ease.inOut((f - RELEASE) / 8);
    const handAt = add3(FOREHEAD(), [0.02 + 0.3 * (1 - arrive) + 0.1 * snap + 0.34 * off, 0.03 * snap + 0.12 * off, 0.09]);
    const stepBob = arrive < 1 ? 0.018 * Math.abs(Math.sin((f - B.m3) * 0.9)) : 0;
    const momPos0 = soleFor("mom02", P.feel, 0, "hand", handAt, add3(BED_STAND, [0.3 * (1 - arrive), 0, 0.1]));
    const momPos = add3(momPos0, [0, stepBob, 0]);
    const mom = momBase(P.feel, flinch ? E.ouch : touch ? E.worried : E.knowing, momPos, { pos: momPos, frame: f >= RELEASE + 4 && frames(P.feel) > 1 ? 1 : 0 });
    const kid = kidBase(f, P.weak, sly ? E.sly : E.fakeSick, { look: sly ? 0 : 0.6, pos: KID3 });
    return (
      <SickRoom era={ERA} doorOpen={1.5}>
        <Crowd people={[kid, mom]} maxNear={3} shadow={0} cull={false} />
      </SickRoom>
    );
  },
};

export const actM = (): Shot[] => [m1Shot, m2Shot, m3Shot];
void MPU;
