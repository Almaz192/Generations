// Video 04 props: suggested cameras for the macro inserts (absolute-frame CamKey lists + depth of field). One slow
// smooth move per shot; the director sets the final timing. Everything is computed from the desk pose (the desk can
// stand anywhere in the classroom) or from the prop's own pose.
//   PROPS_CAMS.hookGlide(desk, f0, f1)          s1: macro glide over the OPEN stuffed drawer, left -> right (stickers ->
//                                               binder -> wheeled sneaker -> spinners), slow, slight push
//   PROPS_CAMS.dropSlam(desk, f0, slam, face?)  s2: above the open drawer on the phone's landing spot (the hand + phone
//                                               enter from the top), rides the slam in, then a crane up + back over the desk to
//                                               Alpha's face (face = world point of his face, optional); kicks: slamKicks
//   PROPS_CAMS.dropInsert(desk, f0, item)       s16 / s16c: macro on the watch / glasses landing spot in the drawer
//   PROPS_CAMS.drawerPush(desk, f0)             s7 / s9 / s14: slow push onto the open drawer from the teacher's side
//   PROPS_CAMS.laptopScreen(lap, f0)            s16b: the screen fills the frame, slow push (insert)
//   PROPS_CAMS.laptopSide(lap, face, f0)        s16b reaction: over the lid's top edge onto Alpha's screen-lit face
//   PROPS_CAMS.spinnerCU(at, f0)                s13: low macro on a spinning spinner on a student desk, slow orbit
import type { CamKey, V3 } from "../../../../engine/camera";
import { dolly, glide, orbit } from "../../../../engine/camera";
import type { Dof } from "../../../../engine/Stage";
import { DeskPose, REST, drawerPoint } from "./desk";
import { laptopScreenPoint } from "./gadgets";
import { LAPTOP } from "./art";

export type CamSuggestion = { cam: CamKey[]; dof: Dof };
export type LaptopPose = { pos: V3; rotY?: number; open?: number };
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const PROPS_CAMS = {
  /** s1: drawer open (drawer = 1). The frame starts on the sticker heap and glides to the sneakers / spinners on the
   *  right; looking down ~50 deg from the teacher's side. ~1.2 cm/frame at 30 fps over 2.6 s. */
  hookGlide(desk: DeskPose, f0: number, f1: number, o: { fov?: number; height?: number; back?: number } = {}): CamSuggestion {
    const { fov = 42, height = 0.5, back = 0.36 } = o;
    const D = (p: V3) => drawerPoint(desk, 1, p);
    const lookA = D([-0.27, 0.02, 0.05]), lookB = D([0.2, 0.04, 0.06]);
    const posA = D([-0.31, height, 0.05 + back]), posB = D([0.17, height - 0.03, 0.06 + back - 0.03]);
    return {
      cam: [{ f: f0, pos: dolly(posA, posB, f0, f1, glide), look: dolly(lookA, lookB, f0, f1, glide), fov, push: 0.12 }],
      dof: { blur: 6, focus: dolly(lookA, lookB, f0, f1, glide) },
    };
  },
  /** s2: the phone drops onto the binder page (land ~ drop + 10 f), the slam at `slam` (frame it starts; it hits 5 f
   *  later): the camera rides the drawer in (same u^3 curve, so the slamming front stays put in frame and the shut
   *  drawer + desk edge end centred, never empty floor), then from slam + 6 a 34-frame crane up and back toward
   *  `face` (world) with a focus pull */
  dropSlam(desk: DeskPose, f0: number, slam: number, face?: V3, o: { fov?: number; craneDur?: number; slamDur?: number } = {}): CamSuggestion {
    const { fov = 40, craneDur = 34, slamDur = 5 } = o;
    const land = drawerPoint(desk, 1, REST.phone.pos);
    // framed so the open drawer's front AND the desk's front edge are both in shot (the slam reads)
    const p0 = drawerPoint(desk, 1, [REST.phone.pos[0] - 0.05, 0.74, 0.43]);
    const look0 = drawerPoint(desk, 1, [REST.phone.pos[0] - 0.04, 0.03, 0.04]);
    // after the slam: on the shut drawer front / desk edge
    const lookS = drawerPoint(desk, 0, [REST.phone.pos[0] - 0.04, 0.06, 0.3]);
    const pS: V3 = [p0[0] + (lookS[0] - look0[0]) * 0.55, p0[1] + (lookS[1] - look0[1]) * 0.55 - 0.05, p0[2] + (lookS[2] - look0[2]) * 0.55];
    const ride = (f: number) => clamp01((f - slam) / slamDur) ** 3;
    const posR = (f: number) => lerp3(p0, pS, ride(f)), lookR = (f: number) => lerp3(look0, lookS, ride(f));
    const focusR = (f: number) => lerp3(land, lookS, ride(f));
    if (!face) return { cam: [{ f: f0, pos: posR, look: lookR, fov, push: 0.2 }], dof: { blur: 6, focus: focusR } };
    const f1 = slam + 6;
    // end: above and behind the drawer front (teacher's side), looking over the desktop at the face
    const front = drawerPoint(desk, 0, [0, 0.2, 0.36]);
    const p1: V3 = [front[0] + (p0[0] - front[0]) * 0.4, face[1] + 0.12, front[2] + (front[2] - face[2]) * 0.55];
    const look1: V3 = [face[0], face[1] - 0.04, face[2]];
    const pos = (f: number) => lerp3(posR(f), p1, glide((f - f1) / craneDur));
    const look = (f: number) => lerp3(lookR(f), look1, glide((f - f1) / craneDur));
    return {
      cam: [{ f: f0, pos, look, fov: (f: number) => fov + (34 - fov) * glide((f - f1) / craneDur), push: 0 }],
      dof: { blur: (f: number) => 6 + 6 * clamp01((f - f1) / craneDur), focus: (f: number) => lerp3(focusR(f), look1, clamp01((f - f1 - 6) / (craneDur - 6))) },
    };
  },
  /** s16 / s16c: macro looking down on the landing spot of the watch / glasses (drawer open). Pass `drop` (the
   *  dropItem frame) + its `height` and the frame starts on the item in the teacher's hand, then tilts down with
   *  the fall onto the landing spot (slow glide, ~16 f). */
  dropInsert(desk: DeskPose, f0: number, item: "watch" | "glasses" | "phone", o: { fov?: number; dist?: number; drop?: number; height?: number } = {}): CamSuggestion {
    const { fov = 38, dist = 0.42, drop, height = 0.18 } = o;
    const r = REST[item].pos, spot = drawerPoint(desk, 1, [r[0], r[1] + (item === "watch" ? 0 : 0.012), r[2]]);
    const pos = drawerPoint(desk, 1, [r[0] + 0.04, r[1] + dist * 0.82, r[2] + dist * 0.6]);
    const low: V3 = [spot[0], spot[1] + 0.01, spot[2]];
    if (drop === undefined) return { cam: [{ f: f0, pos, look: low, fov, push: 0.25 }], dof: { blur: 9, focus: spot } };
    const high: V3 = [spot[0], spot[1] + height * 0.8, spot[2]];
    const k = (f: number) => glide(clamp01((f - (drop - 6)) / 16));
    return { cam: [{ f: f0, pos, look: (f: number) => lerp3(high, low, k(f)), fov, push: 0.2 }], dof: { blur: 9, focus: (f: number) => lerp3([spot[0], spot[1] + height, spot[2]], spot, k(f)) } };
  },
  /** s7 / s9 / s14: from the teacher's side, a slow push onto the open drawer (things raining in) */
  drawerPush(desk: DeskPose, f0: number, o: { fov?: number; side?: number; dist?: number } = {}): CamSuggestion {
    const { fov = 42, side = -0.1, dist = 1.35 } = o;
    const look = drawerPoint(desk, 1, [side, 0.0, 0.03]);
    const pos = drawerPoint(desk, 1, [side + 0.05, dist * 0.86, 0.03 + dist * 0.52]);
    return { cam: [{ f: f0, pos, look, fov, push: 0.3 }], dof: { blur: 5, focus: look } };
  },
  /** s16b: the laptop screen straight on (vertical frame: the BLOCKED card fills ~90 % of the width), slow push */
  laptopScreen(lap: LaptopPose, f0: number, o: { dist?: number; fov?: number } = {}): CamSuggestion {
    const { dist = 0.66, fov = 34 } = o;
    const op = lap.open ?? 1.88;
    const c = laptopScreenPoint(lap.pos, lap.rotY ?? 0, op, LAPTOP.dw / 2, LAPTOP.dh / 2), n = laptopScreenPoint(lap.pos, lap.rotY ?? 0, op, LAPTOP.dw / 2, LAPTOP.dh / 2, 1);
    const nz: V3 = [n[0] - c[0], n[1] - c[1], n[2] - c[2]];
    return { cam: [{ f: f0, pos: [c[0] + nz[0] * dist, c[1] + nz[1] * dist + 0.02, c[2] + nz[2] * dist], look: c, fov, push: 0.22 }], dof: { blur: 10, focus: c } };
  },
  /** s16b reaction: from just behind and above the open lid (its top edge a soft sliver at the frame bottom),
   *  straight at the student's face (`face` = world point) lit by the screen; pair it with the laptopScreen insert */
  laptopSide(lap: LaptopPose, face: V3, f0: number, o: { fov?: number; back?: number } = {}): CamSuggestion {
    const { fov = 46, back = 0.16 } = o;
    const op = lap.open ?? 1.88;
    const top = laptopScreenPoint(lap.pos, lap.rotY ?? 0, op, LAPTOP.dw / 2, 0);
    const c = laptopScreenPoint(lap.pos, lap.rotY ?? 0, op, LAPTOP.dw / 2, LAPTOP.dh / 2), n = laptopScreenPoint(lap.pos, lap.rotY ?? 0, op, LAPTOP.dw / 2, LAPTOP.dh / 2, 1);
    const h = Math.hypot(n[0] - c[0], n[2] - c[2]) || 1, fw: V3 = [(n[0] - c[0]) / h, 0, (n[2] - c[2]) / h];   // screen-facing, level
    const sd: V3 = [fw[2], 0, -fw[0]];
    const pos: V3 = [top[0] - fw[0] * back + sd[0] * 0.04, top[1] + back * 0.4, top[2] - fw[2] * back + sd[2] * 0.04];
    const look: V3 = [face[0], face[1] - 0.03, face[2]];
    return { cam: [{ f: f0, pos, look, fov, push: 0.15 }], dof: { blur: 9, focus: face } };
  },
  /** s13: low macro on a spinning spinner (at = world point of its centre), slow 25-degree orbit */
  spinnerCU(at: V3, f0: number, f1: number, o: { radius?: number; height?: number; a0?: number; fov?: number } = {}): CamSuggestion {
    const { radius = 0.2, height = 0.1, a0 = -15, fov = 36 } = o;
    return { cam: [{ f: f0, pos: orbit(at, radius, height, a0, a0 + 25, f0, f1), look: [at[0], at[1] + 0.008, at[2]], fov, push: 0.1 }], dof: { blur: 10, focus: at } };
  },
};
