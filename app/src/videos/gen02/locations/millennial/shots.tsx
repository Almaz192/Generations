// Video 02, Millennial world ("MILLENNIALS' AMERICA", 2 PM, look "wellness"): ready-made shots (Shot objects for
// <Shots>). Every beat is in LOCAL frames from `from`; defaults in the exported *_BEATS objects (30 fps), so the
// assembler can anchor them to words. Voice times are from the v4 voice (words.json).
//   yogaLawnShots   30.91-33.12 "Every morning starts with national yoga."  high wide over the lawn of yoga mats, the
//                   crowd switching pose on the beats, the camera craning down onto the president (iced coffee) in front.
//                   The upper ~35% stays sky / roofline until beats.descend (room for the NEW LAW stamp).
//   fridayShots     33.16-34.87 "Fridays are mental health days."  day calendar flips MON..FRI and holds (stamp),
//                   cut to the empty open-plan office, cut to the street where people lounge in pajamas.
//   januaryShots    36.13-38.20 "iced coffee, even in January."  snowy street, puffer jackets, HUGE iced coffees,
//                   sipping and shivering; slow push down the street.
//   calmShots       38.27-42.05 "America's never been this calm. Or this caffeinated."  the president in a perfect
//                   tree pose on the lawn, crowd soft behind; on beats.twitch one eye twitches, he trembles, camera kick.
import React from "react";
import { Card } from "../../../../engine/cast";
import { crane, dolly, glide } from "../../../../engine/camera";
import type { CamKey, V3 } from "../../../../engine/camera";
import type { Shot } from "../../../../engine/Stage";
import { Crowd, CrowdPerson, ExtraId, ExtraPose, ExtraExpr, EXTRA_IDS, hash01 } from "../../../../engine/crowd";
import { MILL_GRADE, MILL_GRADE_COLD, jitter } from "./common";
import { YOGA, YogaLawn } from "./YogaLawn";
import { CalendarWall, CAL_WALL, FLIP_BEATS, FlipBeats, flipLand } from "./DayCalendar";
import { EmptyOffice } from "./Office";
import { CityStreet, CITY, Snowfall } from "./City";

const LOOK = "wellness" as const;
const clampU = (u: number) => Math.min(1, Math.max(0, u));

// ================================================================ 1. national yoga
/** local frames: pose swaps of the whole crowd; the crane starts / ends (before `descend` the frame creeps) */
export type YogaBeats = { swaps: number[]; descend: number; land: number; end: number };
export const YOGA_BEATS: YogaBeats = { swaps: [34, 48], descend: 22, land: 64, end: 66 };   // swaps on "national" / "yoga"
/** camera of the yoga shot: high wide (house + flag under a band of sky) -> crane down onto the president */
export const YOGA_CAM = {
  high0: [0, 40, 232] as V3, high: [0, 37.5, 226] as V3, mid: [0, 12, 192] as V3, low: [0, 1.85, 163.3] as V3,
  lookHigh: [0, 3.5, 100] as V3, lookLow: [0, 1.12, YOGA.pres[2]] as V3, fovHigh: 40, fovLow: 36,
};
export function yogaCams(from: number, b: YogaBeats = YOGA_BEATS): CamKey[] {
  const C = YOGA_CAM, d0 = from + b.descend, d1 = from + b.land;
  const creep = dolly(C.high0, C.high, from, d0, (u) => u);
  const swoop = crane(C.high, C.mid, C.low, d0, d1, glide);
  const look = dolly(C.lookHigh, C.lookLow, d0, d1, glide);
  return [{
    f: from, pos: (f) => (f < d0 ? creep(f) : swoop(f)), look: (f) => (f < d0 ? C.lookHigh : look(f)),
    fov: (f) => C.fovHigh + (C.fovLow - C.fovHigh) * glide((f - d0) / Math.max(1, d1 - d0)),
  }];
}
export type YogaShotsOpts = { from: number; to?: number; beats?: Partial<YogaBeats>; id?: string; xfadeIn?: number };
export function yogaLawnShots({ from, to, beats, id = "ml-yoga", xfadeIn }: YogaShotsOpts): Shot[] {
  const b = { ...YOGA_BEATS, ...beats }, end = to ?? from + b.end;
  const swaps = b.swaps;
  return [{
    id, from, to: end, look: LOOK, grade: MILL_GRADE, xfade: xfadeIn, bloom: 0.45,
    cam: yogaCams(from, b),
    dof: { blur: (f) => 7 * glide((f - from - b.descend) / Math.max(1, b.land - b.descend)), focus: [YOGA.pres[0], YOGA.pres[1] + 1.2, YOGA.pres[2]] },
    scene: ({ f }) => (
      <>
        <YogaLawn t={f - from} swaps={swaps} />
        <Card gen="millennial" pos={YOGA.pres} pose="yogaCoffee" expr="serene" />
      </>
    ),
  }];
}

// ================================================================ 2. Friday = mental health day
/** local frames: calendar flips (FLIP_BEATS: MON..FRI, Friday lies still at flipLand()), cut to the office, cut to
 *  the pajama street, end. The calendar holds still from land to office (~0.4 s) for the MENTAL HEALTH DAY stamp. */
export type FridayBeats = { flip: FlipBeats; office: number; street: number; end: number };
export const FRIDAY_BEATS: FridayBeats = { flip: FLIP_BEATS, office: 29, street: 40, end: 51 };
/** where things sit on screen in the calendar shot (1080 x 1920): FRIDAY lettering ~y 380, the date ~y 730, page
 *  bottom ~y 1030, shelf ~y 1500 -> put the MENTAL HEALTH DAY stamp at y ~800 (over the date, FRIDAY stays readable) */
export const FRIDAY_LAYOUT = { weekdayY: 380, dateY: 730, stampY: 800 };
const CAL_CAM = { pos: [0.08, 1.45, 2.05] as V3, look: [0.02, 1.42, 0] as V3, fov: 34 };
const OFFICE_CAM = { pos: [7.7, 1.55, -0.15] as V3, look: [-8.9, 1.05, -2.9] as V3, fov: 40, track: [-0.045, 0, -0.004] as V3 };
const PJ_CAM = { pos: [1.3, 2.7, 17] as V3, look: [-0.2, 0.9, -4] as V3, fov: 42, track: [-0.025, -0.006, -0.05] as V3 };

/** people lounging in pajamas on a car-free street (sitRelax on the road / kerbs, a few standing) */
export function pajamaPeople(seed = 5): CrowdPerson[] {
  const out: CrowdPerson[] = [];
  for (let i = 0; i < 90; i++) {
    const h = (k: number) => hash01(i, seed + k);
    const z = 12 - h(1) * 70, onWalk = h(2) < 0.35, sx = h(3) < 0.5 ? -1 : 1;
    const x = onWalk ? sx * (CITY.road + 0.8 + h(4) * 2.4) : (h(4) - 0.5) * 2 * (CITY.road - 0.7);
    const stand = h(5) < 0.28, pose: ExtraPose = stand ? (h(6) < 0.5 ? "holdIcedCoffee" : "stand") : "sitRelax";
    out.push({ id: EXTRA_IDS[Math.floor(h(7) * EXTRA_IDS.length)], outfit: "pajamas", pose, expr: (h(8) < 0.55 ? "happy" : "bored") as ExtraExpr,
      pos: [x, onWalk ? CITY.kerb : 0, z], seed: Math.floor(h(9) * 97), flip: h(10) < 0.5, scale: 0.96 + 0.08 * h(11) });
  }
  // a hero pair close to the lens
  out.push({ id: "womanCurly", outfit: "pajamas", pose: "sitRelax", expr: "happy", pos: [-1.1, 0, 10.6], variant: 1 });
  out.push({ id: "manGlasses", outfit: "pajamas", pose: "holdIcedCoffee", expr: "bored", pos: [1.55, 0, 9.2], variant: 2 });
  return out;
}
const PJ_PEOPLE = pajamaPeople();

export type FridayShotsOpts = { from: number; to?: number; beats?: Partial<FridayBeats>; id?: string; xfadeIn?: number };
export function fridayShots({ from, to, beats, id = "ml-friday", xfadeIn }: FridayShotsOpts): Shot[] {
  const b = { ...FRIDAY_BEATS, ...beats }, end = to ?? from + b.end, F = (x: number) => from + x;
  const land = flipLand(b.flip);
  return [
    { id: `${id}-cal`, from, to: F(b.office), look: LOOK, grade: MILL_GRADE, xfade: xfadeIn, bloom: 0.4,
      cam: [{ f: from, pos: CAL_CAM.pos, look: CAL_CAM.look, fov: CAL_CAM.fov, push: 0.25 }],
      kicks: [[F(land), 0.8]],
      dof: { blur: 6, focus: [CAL_WALL.cal[0], CAL_WALL.cal[1] - 0.3, CAL_WALL.cal[2]] },
      scene: ({ f }) => <CalendarWall t={f - from} beats={b.flip} /> },
    { id: `${id}-office`, from: F(b.office), to: F(b.street), look: LOOK, grade: MILL_GRADE, bloom: 0.45,
      cam: [{ f: F(b.office), pos: OFFICE_CAM.pos, look: OFFICE_CAM.look, fov: OFFICE_CAM.fov, track: OFFICE_CAM.track }],
      dof: { blur: 2, focus: [-2, 1.0, -1.6] },
      scene: () => <EmptyOffice /> },
    { id: `${id}-pajamas`, from: F(b.street), to: end, look: LOOK, grade: MILL_GRADE, bloom: 0.45,
      cam: [{ f: F(b.street), pos: PJ_CAM.pos, look: PJ_CAM.look, fov: PJ_CAM.fov, track: PJ_CAM.track }],
      dof: { blur: 4, focus: [0, 0.8, 4] },
      scene: () => (<><CityStreet season="spring" /><Crowd people={PJ_PEOPLE} maxNear={16} /></>) },
  ];
}

// ================================================================ 3. iced coffee in January
/** local frames: the shot length; sips alternate per person (own period / phase) */
export type JanuaryBeats = { end: number };
export const JANUARY_BEATS: JanuaryBeats = { end: 62 };
const JAN_CAM = { pos: [0.35, 1.62, 15.8] as V3, look: [0.0, 1.5, -12] as V3, fov: 38 };
/** extras.js additions for this act (not in the engine's ExtraPose / ExtraExpr unions yet) */
export const SIP_POSE = "sipIcedCoffee" as string as ExtraPose;
export const COLD_EXPR = "cold" as string as ExtraExpr;
type WinterPerson = CrowdPerson & { period: number; phase: number; shiver: number; sip: boolean };
/** puffer jackets with HUGE iced coffees: a hero trio near the lens, groups on the sidewalks and in the street */
export function winterPeople(seed = 9): WinterPerson[] {
  const out: WinterPerson[] = [];
  const hero: [ExtraId, V3, ExtraExpr, number][] = [["womanBlonde", [-0.95, 0, 7.2], COLD_EXPR, 1], ["manDark", [0.32, 0, 9.3], "happy", 2], ["womanBun", [1.2, 0, 6.3], COLD_EXPR, 3]];
  hero.forEach(([id, pos, expr, v], k) => out.push({ id, outfit: "winter", pose: SIP_POSE, expr, pos, variant: v, period: 34 + k * 7, phase: k * 13, shiver: 0.007, sip: true }));
  for (let i = 0; i < 150; i++) {
    const h = (k: number) => hash01(i, seed + k);
    const z = 5 - h(1) * 80, onWalk = h(2) < 0.6, sx = h(3) < 0.5 ? -1 : 1;
    const x = onWalk ? sx * (CITY.road + 0.6 + h(4) * 2.9) : (h(4) - 0.5) * 2 * (CITY.road - 0.9);
    const sip = h(5) < 0.8;
    out.push({ id: EXTRA_IDS[Math.floor(h(6) * EXTRA_IDS.length)], outfit: "winter", pose: sip ? SIP_POSE : "holdIcedCoffee",
      expr: h(7) < 0.45 ? COLD_EXPR : h(7) < 0.8 ? "happy" : "neutral", pos: [x, onWalk ? CITY.kerb : 0, z], seed: Math.floor(h(8) * 97),
      flip: h(9) < 0.5, scale: 0.95 + 0.1 * h(10), period: 30 + Math.floor(h(11) * 30), phase: Math.floor(h(12) * 60), shiver: 0.006, sip });
  }
  return out;
}
const WINTER = winterPeople();
/** sip frame (0 = straw at the mouth, 1 = lowered) of a winter person at local frame t */
const sipFrame = (p: WinterPerson, t: number) => (((t + p.phase) % p.period) < p.period * 0.45 ? 0 : 1);

export type JanuaryShotsOpts = { from: number; to?: number; beats?: Partial<JanuaryBeats>; id?: string; xfadeIn?: number };
export function januaryShots({ from, to, beats, id = "ml-january", xfadeIn }: JanuaryShotsOpts): Shot[] {
  const b = { ...JANUARY_BEATS, ...beats }, end = to ?? from + b.end;
  return [{
    id, from, to: end, look: LOOK, grade: MILL_GRADE_COLD, xfade: xfadeIn, bloom: 0.5,
    cam: [{ f: from, pos: JAN_CAM.pos, look: JAN_CAM.look, fov: JAN_CAM.fov, push: 0.11 }],
    dof: { blur: 7, focus: [0, 1.4, 8.6] },
    scene: ({ f }) => {
      const t = f - from;
      const people: CrowdPerson[] = WINTER.map((p, i) => ({
        ...p, frame: p.sip ? sipFrame(p, t) : 0, pose: p.sip ? SIP_POSE : "holdIcedCoffee",
        pos: [p.pos[0] + p.shiver * jitter(f, i + 1), p.pos[1], p.pos[2] + p.shiver * 0.4 * jitter(f, i + 77)] as V3,
      }));
      return (<><CityStreet season="winter" /><Snowfall t={t + 400} size={0.18} n={7000} box={{ x: [-8, 8], y: [0, 14], z: [-40, 14.5] }} /><Crowd people={people} maxNear={18} /></>);
    },
  }];
}

// ================================================================ 4. calm ... caffeinated
/** local frames: push-in starts / reaches the close-up; twitch = "caffeinated" (eye twitch, tremble, kick) */
export type CalmBeats = { push: number; close: number; twitch: number; end: number };
export const CALM_BEATS: CalmBeats = { push: 6, close: 70, twitch: 87, end: 113 };   // twitch on "caffeinated" (41.22 s)
const P = YOGA.pres;
/** framings: full figure on the deck (tree pose + raised cup), then head + cup */
export const CALM_CAM = {
  wide: { pos: [0.1, 1.4, P[2] + 5.2] as V3, look: [0.08, 1.2, P[2]] as V3, fov: 34 },
  close: { pos: [0.16, 1.78, P[2] + 3.6] as V3, look: [0.15, 1.72, P[2]] as V3, fov: 31 },
  snap: { pos: [0.16, 1.79, P[2] + 3.15] as V3, look: [0.15, 1.74, P[2]] as V3, fov: 31 },
};
/** twitch amount at local frame t after the twitch beat (jerky spikes, quantised for the texture cache) */
export const twitchAt = (t: number) => {
  if (t < 0) return 0;
  const k = t % 9, spike = k < 2 ? 1 : k < 4 ? 0.5 : jitter(t, 5) > 0.55 ? 0.75 : 0.25;
  return Math.round(spike * 4) / 4;
};
export type CalmShotsOpts = { from: number; to?: number; beats?: Partial<CalmBeats>; id?: string; xfadeIn?: number };
export function calmShots({ from, to, beats, id = "ml-calm", xfadeIn }: CalmShotsOpts): Shot[] {
  const b = { ...CALM_BEATS, ...beats }, end = to ?? from + b.end, C = CALM_CAM, F = (x: number) => from + x;
  return [{
    id, from, to: end, look: LOOK, grade: MILL_GRADE, xfade: xfadeIn, bloom: 0.45,
    cam: [
      { f: from, pos: C.wide.pos, look: C.wide.look, fov: C.wide.fov },
      { f: F(b.push), dur: b.close - b.push, pos: C.close.pos, look: C.close.look, fov: C.close.fov, push: 0.12 },
      { f: F(b.twitch), dur: 5, pos: C.snap.pos, look: C.snap.look, fov: C.snap.fov, push: 0.08 },
    ],
    kicks: [[F(b.twitch), 1.6], [F(b.twitch + 9), 0.7]],
    dof: { blur: (f) => 9 + 5 * glide((f - F(b.push)) / Math.max(1, b.close - b.push)), focus: [P[0] + 0.15, P[1] + 1.6, P[2]] },
    scene: ({ f }) => {
      const tw = f - F(b.twitch), on = tw >= 0;
      // caffeine tremble: the whole figure (and the cup with it) shivers a few mm, growing for 6 frames
      const amp = on ? 0.0035 * clampU((tw + 2) / 6) : 0;
      const pos: V3 = [P[0] + amp * jitter(f, 1), P[1] + amp * 0.5 * jitter(f, 2), P[2]];
      return (
        <>
          <YogaLawn t={f - from + 200} />
          <Card gen="millennial" pos={pos} pose="yogaCoffee" expr={on ? "twitch" : "serene"} blink={on ? false : undefined} extra={on ? { twitch: twitchAt(tw) } : undefined} />
        </>
      );
    },
  }];
}
