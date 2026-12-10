// Video 07 (agent A): the kid's bedroom, ONE room box in five eras (1962 / 1986 / 2001 / 2017 / 2026), a school-day
// morning. World metres, y up, floor y = 0, the room centred on x = 0, the open front toward +z (front wall only with
// `front`). The bed, the nightstand and the bedside lamp stand in the SAME place in every era (the hook waves through
// the eras in one composition; the last shot of the video pulls back to that composition = HOOK_CAM).
//
//   room x -2.1 .. 2.1, z -1.7 (BACK wall) .. 2.6 (front), ceiling 2.5
//   back wall: the bed's headboard in the middle (bed x -0.47 .. 0.55, head at z -1.66, foot at z 0.36), the nightstand
//              + bedside lamp on its LEFT (screen-left), the window on its RIGHT (x 0.62 .. 1.52), a dresser / desk in the
//              back-left corner, posters
//   right wall: the door near the front (z 1.0 .. 1.85), open into the room, a dim hall behind (Mom's side)
//   left wall: posters / shelf / era clutter
// Cards: `pos` = soles (for a kid sitting up in bed: the mattress top). Cards always face the camera.
import type { V3 } from "../../../../engine/camera";
import type { Era7 } from "../../eras";

export const ROOM = { x0: -2.1, x1: 2.1, z0: -1.7, z1: 2.6, h: 2.5, wt: 0.12,
  win: { x0: 0.62, x1: 1.52, y0: 0.95, y1: 2.05 },
  door: { z0: 1.0, z1: 1.85, h: 2.05 } };
/** the bed: headboard against the back wall; mattress top; duvet folded down to `fold` (z) behind the sitter */
export const BED = { x0: -0.47, x1: 0.55, z0: -1.66, z1: 0.36, top: 0.54, fold: -1.3 };
export const BED_XC = (BED.x0 + BED.x1) / 2;
/** the nightstand (screen-left of the bed head) and the lamp on it */
export const NIGHT = { pos: [-0.76, 0, -1.42] as V3, w: 0.46, d: 0.4, h: 0.58 };
export const LAMP_POS: V3 = [-0.68, NIGHT.h, -1.42];
/** the bare bulb / lamp glow point per era (world) */
export const BULB: Record<Era7, V3> = {
  e62: [LAMP_POS[0], NIGHT.h + 0.296, LAMP_POS[2]],
  e86: [LAMP_POS[0], NIGHT.h + 0.42, LAMP_POS[2]],
  e01: [LAMP_POS[0], NIGHT.h + 0.25, LAMP_POS[2]],
  e17: [LAMP_POS[0], NIGHT.h + 0.36, LAMP_POS[2]],
  e26: [LAMP_POS[0] + 0.02, NIGHT.h + 0.44, LAMP_POS[2] + 0.1],
};
/** the dresser / desk in the back-left corner */
export const DRESSER = { pos: [-1.55, 0, -1.47] as V3, w: 0.9, d: 0.44, h: 0.84 };

const KID_X = -0.2, KID_Z = -1.18;
/** Alpha's card scale (videos 04-06: "chibi" next to the extras) */
export const ALPHA_S = 0.78;

/** named marks (soles / points) for cards and cameras, world metres */
export const SICKROOM_MARKS = {
  room: ROOM,
  bed: BED,
  /** top of the mattress (a sitter's soles) and the top of the duvet over the legs */
  bedTop: BED.top,
  duvetTop: BED.top + 0.07,
  /** an era kid (extras: kidBoomer / kidX / kidMill / kidZ) sitting up in bed, facing +z: card soles */
  kidSit: [KID_X, BED.top, KID_Z] as V3,
  /** Alpha sitting up in bed (scale ALPHA_S): seat point (SeatedCard seat / alphaSeat) on the mattress */
  alphaSit: [KID_X + 0.02, BED.top, KID_Z] as V3,
  alphaScale: ALPHA_S,
  /** the lap (over the legs, in front of the card plane): where a laptop / phone sits on the blanket (base centre) */
  lap: [KID_X + 0.02, BED.top + 0.055, KID_Z + 0.3] as V3,
  /** the hook's laptop (h2): lying on the blanket beside him (screen-right), screen turned half to him, half to the camera */
  laptopHook: { pos: [0.24, BED.top + 0.052, -1.04] as V3, rotY: -0.8, open: 1.9 },
  /** the bedside lamp: foot on the nightstand, and the glowing bulb per era */
  lamp: LAMP_POS,
  bulb: BULB,
  nightstand: NIGHT.pos,
  nightTop: NIGHT.h,
  /** Mom standing at the bedside (= BEDSIDE below) */
  momBed: [0.76, 0, -0.9] as V3,
  /** the doorway (bottom centre, right wall) and a spot just inside it */
  door: [ROOM.x1, 0, (ROOM.door.z0 + ROOM.door.z1) / 2] as V3,
  doorIn: [ROOM.x1 - 0.45, 0, (ROOM.door.z0 + ROOM.door.z1) / 2] as V3,
  window: [(ROOM.win.x0 + ROOM.win.x1) / 2, (ROOM.win.y0 + ROOM.win.y1) / 2, ROOM.z0] as V3,
  dresser: DRESSER.pos,
  /** card light per era { gain, tint } (morning daylight + the lamp); `lamp` = a face close to the glowing bulb */
  light: {
    e62: { gain: 1.0, tint: "#fff1df" },
    e86: { gain: 0.99, tint: "#fff0e6" },
    e01: { gain: 1.0, tint: "#f6f2f2" },
    e17: { gain: 0.98, tint: "#fff0e8" },
    e26: { gain: 0.98, tint: "#f4eefc" },
    lamp: { gain: 1.04, tint: "#ffdcb0" },
  } as Record<Era7 | "lamp", { gain: number; tint: string }>,
};

/** a grown-up standing IN the open doorway (soles, the middle of the wall's thickness), facing the bed; `head` = a
 *  look-at point at her face, `light` = her card light (the lit hall behind + the room's daylight). The hall is
 *  hall.tsx. Frame it from the bed side: DOOR_CAM (a two-shot: kid in bed screen-left, the doorway screen-right). */
export const DOOR = {
  pos: [ROOM.x1 + ROOM.wt / 2, 0, (ROOM.door.z0 + ROOM.door.z1) / 2] as V3,
  head: [ROOM.x1 + ROOM.wt / 2, 1.5, (ROOM.door.z0 + ROOM.door.z1) / 2] as V3,
  /** world direction she faces (toward the bed); cards turn to the camera anyway: use it for `look` / flip choices */
  facing: [-0.72, 0, -0.69] as V3,
  light: { gain: 0.97, tint: "#fff1de" },
};
/** a grown-up standing at the bedside on the door side (screen-right of the kid), a little in front of him so she can
 *  lean over the bed toward his face (mom62 checkBreath in b3, mom02 feelForehead in m3). Her flat hand reaches
 *  ~0.35 m screen-left of her pelvis: frame from the front-right (BEDSIDE_CAM) so that lands on the kid's face, and
 *  nudge her soles in x/z per shot (b3 in acts/a62.tsx solves it from the camera). */
export const BEDSIDE = { pos: [0.76, 0, -0.9] as V3, light: { gain: 1.0, tint: "#fff1e2" } };
/** the two-shot from the bed side (behind-left, over the nightstand): kid sitting up screen-left (seen from his left, the card
 *  turns to us), Mom in the doorway screen-right, the hall behind her (C's m1/z2, D's a1). Needs <SickRoom front>. */
export const DOOR_CAM = { pos: [-1.75, 1.42, -1.45] as V3, look: [0.5, 1.1, -0.58] as V3, fov: 62 };
/** a medium two-shot of the kid in bed + Mom at BEDSIDE, from the front-right */
export const BEDSIDE_CAM = { pos: [1.72, 1.25, 1.15] as V3, look: [0.4, 1.12, -1.0] as V3, fov: 46 };

/** the hook's camera (h1 lands on it; D's a6 pulls back to it = the loop): a medium shot of the bed head, the kid
 *  sitting up centre-left, the lamp on the left, the window on the right */
export const HOOK_CAM = { pos: [0.18, 1.44, 2.25] as V3, look: [-0.08, 1.12, -1.15] as V3, fov: 47 };

/** light rig per era (pass to <LookRig>): a school-day morning, daylight from the window side + a soft fill */
export const RIG_SICK = {
  look: "interior" as const, keyColor: "#fff2e0", sunWorld: [0.55, 0.8, 0.35] as V3, keyI: 0.95, fillI: 0.95,
  sky: "#f2f0ec", ground: "#7a6a58", target: [0, 0.8, -1.0] as V3, shadowSize: 4, background: false, envI: 0.5,
};
