// Video 04 edit, act HOOK (2026): the drawer. Shots s1, s2 (tiling [0, B.s3)).
//   s1  "What did schools ban for every generation?"  macro glide over THE teacher's drawer sliding open, stuffed with the
//       confiscated things of every era (stickers, the monster-card binder, a wheeled sneaker, spinners, one still spinning)
//   s2  "For Gen Alpha, it's the one thing they never put down."  the teacher's hand drops a phone in, the drawer slams,
//       the camera tilts up over the desk to Alpha at his front-row desk: horrified, empty hands twitching on the desk
// The desk = props4 TeacherDesk at the classroom mark (layout TEACHER_DESK, turned so the drawer pulls out toward the
// board, where the teacher sits). Alpha sits in his video 04 seated pose (deskStare), its desk anchor on the 3D desk top.
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3, V3Fn, NumFn } from "../../../engine/camera";
import { glide } from "../../../engine/camera";
import { Card, mpuOf } from "../../../engine/cast";
import { Crowd, CrowdPerson, cycleFrame } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE } from "../eras";
import { Classroom, TEACHER_DESK, heroSeat, classKids } from "../locations/school";
import { TeacherDesk, DeskPose, deskMotion, slamKicks, dropPhone, contentsFor, drawerPoint, TEACHER_HANDS, PROPS_CAMS } from "../locations/props";
import { clamp01, lerp3 } from "./common";

// ---------------------------------------------------------------- shared marks (2026 class)
/** THE desk in the classroom: at its mark, the drawer (teacher side, local +z) toward the board (world -z) */
const DESK26: DeskPose = { pos: TEACHER_DESK.pos, rotY: Math.PI };
const HERO = heroSeat("e26");
/** Alpha's card scale: his head matches the extras' (~0.38 m) */
const ALPHA_S = 0.78;
/** Alpha's seated poses (deskStare, deskLaptop, lunchSit, turnSpeak): desk / table anchor at cell y 440, head centre
 *  at cell y ~313 (soles at 500). The soles float behind the desk (hidden by its top), so no contact shadow. */
const alphaSeat = (card: V3, topY: number, s = ALPHA_S): V3 => [card[0], topY - (500 - 440) * mpuOf("alpha", undefined, s), card[2]];
const alphaFace = (pos: V3, s = ALPHA_S, cy = 313): V3 => [pos[0], pos[1] + (500 - cy) * mpuOf("alpha", undefined, s), pos[2]];
const ALPHA_AT = alphaSeat(HERO.card, HERO.top[1]);
const FACE = alphaFace(ALPHA_AT);
const KIDS_L = { gain: 0.98, tint: "#fff4e6" };
const v3 = (v: V3Fn, f: number): V3 => (typeof v === "function" ? v(f) : v);

/** the class around Alpha (front row, seated): quiet, a few uneasy faces */
const classmates = (): CrowdPerson[] => classKids("e26", { expr: (i) => (["neutral", "bored", "blank", "uhoh", "neutral", "awkward"] as const)[i % 6] });

// ---------------------------------------------------------------- s1: the glide over the stuffed drawer
const S1 = 0, S2 = B.s2;
/** the drawer is already sliding out on frame 0 (the hook opens on the things, never on an empty desk) */
const HOOK_DRAWER = deskMotion([{ f: S1, open: 22 }], 0.6);
/** hookGlide framed for the open drawer, riding along with it while it slides out (the things stay in frame from
 *  frame 0; the desk's top edge slides away up the frame) */
function s1Camera(): { cam: CamKey[]; dof: Dof } {
  const base = PROPS_CAMS.hookGlide(DESK26, S1, S2);
  const k0 = base.cam[0], o1 = drawerPoint(DESK26, 1, [0, 0, 0]);
  const off = (f: number): V3 => { const o = drawerPoint(DESK26, HOOK_DRAWER(f).drawer, [0, 0, 0]); return [o[0] - o1[0], 0, o[2] - o1[2]]; };
  const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const bf = base.dof.focus as V3Fn;
  return {
    cam: [{ ...k0, pos: (f: number) => add(v3(k0.pos, f), off(f)), look: (f: number) => add(v3(k0.look, f), off(f)) }],
    dof: { ...base.dof, focus: (f: number) => add(v3(bf, f), off(f)) },
  };
}

// ---------------------------------------------------------------- s2: the drop, the slam, the tilt up to Alpha
const DROP = S2 + 15;          // the hand opens (it enters 14 f before, from above the frame)
const SLAM = B.alpha + 22;     // the slam starts (hits 5 f later, on "it's")
const HIT = SLAM + 5;
const CRANE0 = HIT + 2, CRANE_D = 36;
const S2_DRAWER = deskMotion([{ f: S2, to: 1, dur: 1 }, { f: SLAM, slam: 5 }], 1);
/** end of the tilt: from beside the teacher's chair (her laptop out of frame, screen-left) over the shut drawer, onto
 *  Alpha's face (upper middle band) + his twitching hands */
const END_POS: V3 = [1.9, 1.36, -3.74];
const END_LOOK: V3 = [FACE[0], FACE[1] - 0.25, FACE[2]];
const END_FOV = 30;

function s2Camera(): { cam: CamKey[]; dof: Dof } {
  const base = PROPS_CAMS.dropSlam(DESK26, S2, SLAM);
  const k0 = base.cam[0];
  const bf = base.dof.focus;
  const k = (f: number) => glide((f - CRANE0) / CRANE_D);
  // the rise + the side step lead (the camera clears the teacher's laptop early), the pull back takes the full move
  const kUp = (f: number) => glide((f - CRANE0) / (CRANE_D * 0.6));
  const kLook = (f: number) => glide((f - CRANE0) / (CRANE_D * 0.75));
  const focus0 = (f: number): V3 => (typeof bf === "function" ? (bf as (f: number) => V3)(f) : (bf as V3));
  return {
    cam: [{
      f: S2,
      pos: (f: number) => { const a = v3(k0.pos, f), u = kUp(f); return [a[0] + (END_POS[0] - a[0]) * u, a[1] + (END_POS[1] - a[1]) * u, a[2] + (END_POS[2] - a[2]) * k(f)]; },
      look: (f: number) => lerp3(v3(k0.look, f), END_LOOK, kLook(f)),
      fov: ((f: number) => 40 + (END_FOV - 40) * k(f)) as NumFn,
    }],
    dof: { blur: (f: number) => 6 + 4 * k(f), focus: (f: number) => lerp3(focus0(f), FACE, clamp01((f - CRANE0 - 4) / (CRANE_D - 12))) },
  };
}

export function actHook(): Shot[] {
  const s1 = s1Camera();
  const s2 = s2Camera();
  return [
    {
      id: "s1", from: S1, to: S2, look: "interior", grade: ERA_GRADE.e26, bloom: 0.55,
      cam: s1.cam, dof: s1.dof,
      scene: ({ f, lf }) => (<>
        <Classroom era="e26" lf={lf} />
        <TeacherDesk {...DESK26} era="e26" {...HOOK_DRAWER(f)} contents={contentsFor("e17")} laptop={{ screen: "off" }} />
      </>),
    },
    {
      id: "s2", from: S2, to: B.s3, look: "interior", grade: ERA_GRADE.e26, bloom: 0.55,
      cam: s2.cam, dof: s2.dof, kicks: slamKicks(HIT),
      scene: ({ f, lf }) => (<>
        <Classroom era="e26" lf={lf} />
        <TeacherDesk {...DESK26} era="e26" {...S2_DRAWER(f)} contents={contentsFor("e17", true)} arrive={{ phone: dropPhone(DROP, { hand: TEACHER_HANDS.t26 }) }} laptop={{ screen: "off" }} />
        <Crowd people={classmates()} maxNear={8} shadow={0.6} />
        <Card gen="alpha" pos={ALPHA_AT} scale={ALPHA_S} shadow={0} pose={cycleFrame(f, 2, 3) ? "deskStareB" : "deskStare"} expr="shock" look={0.05} {...KIDS_L} />
      </>),
    },
  ];
}
