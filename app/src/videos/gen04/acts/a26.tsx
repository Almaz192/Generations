// Video 04 edit, act 2026 (Gen Alpha). Shots s15, s15b, s16, s16b, s16b2, s16c, s16c2, s17, s17b (tiling [B.s15, TOTAL)).
//   s15   "Gen Alpha's school took their phones"  era wave; the line at the phone caddy by the door, Alpha first, holding
//         his phone out to the teacher like a pet he has to give away (goodbye, the lip wobbling)
//   s15b  "...for the entire day."  insert: his phone slides into its pouch in the caddy, the lock stud clicks shut
//   s16   "Then their smartwatches."  macro: the teacher's hand drops the watch into THE drawer
//   s16b  "Then the AI that did their homework."  insert: the laptop on Alpha's desk, the AI chat writing his essay,
//         BLOCKED slams over it; s16b2 his reaction from behind the lid (shock, hands sprung off the keys)
//   s16c  "Even their smart glasses, because they could film the teacher."  Alpha at his desk in smart glasses,
//         the rec light on, smugly filming the teacher beside him; she turns stern and reaches for them
//   s16c2 the glasses drop into the drawer, full now like in the hook, and it slams
//   s17   "So now, at lunch,"  the silent cafeteria table: everyone staring, thumbs twitching round phones that are not there
//   s17b  "they have to talk to each other."  Alpha + his neighbour; on "each" he slowly turns to her and opens his mouth,
//         both horrified; the frame settles and holds (the video loops to the drawer)
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Card, mpuOf } from "../../../engine/cast";
import { Crowd, CrowdPerson, ExtraId, ExtraPose, ExtraExpr, cycleFrame } from "../../../engine/crowd";
import { B, T, TOTAL } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { Classroom, Cafeteria26, TEACHER_DESK, CLASS, CAFE, heroSeat, classKids, cafeKids, cafeSeats, CAFE_HERO, TEACHER } from "../locations/school";
import {
  TeacherDesk, DeskPose, deskMotion, slamKicks, dropItem, contentsFor, drawerPoint, REST, TEACHER_HANDS, PROPS_CAMS,
  SchoolLaptop, PouchCaddy, PhonePouch,
} from "../locations/props";
import { clamp01, lerp3, ramp, extraFace } from "./common";

// ---------------------------------------------------------------- shared marks (2026)
/** THE desk at its classroom mark, the drawer (teacher side, local +z) toward the board (world -z) */
const DESK26: DeskPose = { pos: TEACHER_DESK.pos, rotY: Math.PI };
const HERO = heroSeat("e26");
/** Alpha's card scale: seated his head matches the extras' (~0.38 m); standing a touch bigger, so he is not a toddler
 *  among the 1.4-1.5 m kids */
const ALPHA_S = 0.78, ALPHA_STAND = 0.9;
const mpuA = (s: number) => mpuOf("alpha", undefined, s);
/** Alpha's seated poses (deskStare / deskLaptop / lunchSit / turnSpeak): desk / table anchor at cell y 440 on the 3D top;
 *  head centre at cell y ~313. The soles float behind the desk / table (hidden), so no contact shadow. */
const alphaSeat = (card: V3, topY: number, s = ALPHA_S): V3 => [card[0], topY - (500 - 440) * mpuA(s), card[2]];
const alphaFace = (pos: V3, s = ALPHA_S, cy = 313): V3 => [pos[0], pos[1] + (500 - cy) * mpuA(s), pos[2]];
const KIDS_L = CLASS.light.kids, TEACH_L = CLASS.light.teacher, CAFE_L = CAFE.light.kids;
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const G26 = ERA_GRADE.e26;
type Cam = { cam: CamKey[]; dof: Dof };
const base = (id: string, from: number, to: number, c: Cam, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: c.cam, dof: c.dof, look: "interior", grade: G26, bloom: 0.55, scene, ...extra });
const teacher26 = (pos: V3, pose: ExtraPose, expr: ExtraExpr, o: Partial<CrowdPerson> = {}): CrowdPerson =>
  ({ ...TEACHER.e26, pose, expr, pos, seed: 77, gain: TEACH_L.gain, tint: TEACH_L.tint, ...o });

// ---------------------------------------------------------------- frames
const S15 = B.s15, S15B = B.phones + 4, LOCK = T.at("day") + 6;
const S16 = B.s16, WATCH = T.at("smartwatches") + 2;
const S16B = B.s16b, BLOCK = B.homework - 4, S16B2 = B.homework + 5;
const S16C = B.s16c, S16C2 = B.film + 4, GLASSES = S16C2 + 10, SLAM_G = GLASSES + 11, HIT_G = SLAM_G + 5;
const S17 = B.s17, S17B = T.at("have") - 3, TURN = B.each;

// ================================================================ s15: the phone caddy by the door
/** the props4 pouch organiser hung on the left wall over the room's own small caddy (it covers it completely, 2.5 cm
 *  off the wall): origin = top centre, faces +x into the room */
const CADDY: V3 = [CLASS.caddy[0] + 0.045, 2.0, CLASS.caddy[2]];
const CADDY_FILLED = 17;
/** Alpha's pouch: pocket 17 (row 3, middle column) of the organiser, in world space (bottom centre) */
const POCKET: V3 = [CADDY[0] + 0.024, CADDY[1] - 0.04 - 0.215 * 4 + 0.012 + 0.006, CADDY[2]];
const POUCH_S = 0.9;
const LINE_IDS: ExtraId[] = ["girlBraids", "boyRed", "girlCurly", "boyBuzz", "girlShort"];
const LINE_POSE: ExtraPose[] = ["phoneUp", "stand", "phoneUp", "stand", "phoneUp"];   // a last look at their phones (no arm across Alpha)
const LINE_EXPR: ExtraExpr[] = ["sad", "uhoh", "plead", "sad", "uhoh"];
function caddyPeople(f: number): CrowdPerson[] {
  return [
    ...classKids("e26", { skip: [0, 5, 10, 15, 6] }),
    ...CLASS.line.slice(1).map((p, i): CrowdPerson => ({ id: LINE_IDS[i], outfit: "kid26", pose: LINE_POSE[i], frame: 0, expr: LINE_EXPR[i], pos: p, seed: 90 + i, variant: 1 + (i % 3), look: 0.5, gain: KIDS_L.gain, tint: KIDS_L.tint })),
    teacher26(CLASS.teacherCaddy, "stand", f < B.phones - 6 ? "neutral" : "stern", { look: -0.5 }),
  ];
}
const ALPHA_LINE: V3 = CLASS.line[0];
const ALPHA_LINE_FACE: V3 = up(ALPHA_LINE, (500 - 289) * mpuA(ALPHA_STAND));
const quiver = (f: number) => (Math.floor(f / 2) % 4) / 4;

// ================================================================ s16 / s16c2: the drawer
/** a macro on a landing spot (drawer space x, z) that rides the slam in (same cubic as the drawer) so the shut drawer
 *  front + the desk edge end framed (never the floor); generalised from PROPS_CAMS.dropSlam */
function slamRide(desk: DeskPose, f0: number, slam: number, x: number, z: number, o: { fov?: number; h?: number; back?: number; push?: number } = {}): Cam {
  const { fov = 42, h = 0.8, back = 0.46, push = 0.15 } = o;
  const land = drawerPoint(desk, 1, [x, 0.03, z]);
  const p0 = drawerPoint(desk, 1, [x - 0.04, h, z + back]);
  const look0 = drawerPoint(desk, 1, [x - 0.03, 0.03, z + 0.06]);
  const lookS = drawerPoint(desk, 0, [x - 0.03, 0.06, 0.3]);
  const pS: V3 = [p0[0] + (lookS[0] - look0[0]) * 0.55, p0[1] + (lookS[1] - look0[1]) * 0.55 - 0.05, p0[2] + (lookS[2] - look0[2]) * 0.55];
  const ride = (f: number) => clamp01((f - slam) / 5) ** 3;
  return {
    cam: [{ f: f0, pos: (f: number) => lerp3(p0, pS, ride(f)), look: (f: number) => lerp3(look0, lookS, ride(f)), fov, push }],
    dof: { blur: 7, focus: (f: number) => lerp3(land, lookS, ride(f)) },
  };
}
const OPEN_ALL = deskMotion([{ f: S16, to: 1, dur: 1 }], 1);
const GLASSES_DRAWER = deskMotion([{ f: S16C2, to: 1, dur: 1 }, { f: SLAM_G, slam: 5 }], 1);

// ================================================================ s16b: the laptop on Alpha's desk
const LAP = { pos: [HERO.top[0], HERO.top[1], HERO.top[2] - 0.02] as V3, rotY: 0, open: 1.88 };
const ALPHA_DESK = alphaSeat(HERO.card, HERO.top[1]);
const ALPHA_DESK_FACE = alphaFace(ALPHA_DESK);
const LAP_T0 = 26;    // the chat is already mid-essay on the cut

// ================================================================ s16c: smart glasses
const T_HERO = CLASS.teacherAtHero("e26");
const glassesLight = (f: number) => (Math.floor(f / 9) % 2 ? 1 : 0.35);

// ================================================================ s17: the cafeteria
const CS = cafeSeats();
const A_CAFE = alphaSeat(CS[CAFE_HERO.alpha].card, CAFE.tables.top);
const A_CAFE_FACE = alphaFace(A_CAFE);
const NB = CS[CAFE_HERO.neighbour];
/** the hero table's kids + three more tables; thumbs twitching (sitTable frames A/B), silent faces */
function lunchKids(f: number, o: { hide?: number[]; turn?: boolean } = {}): CrowdPerson[] {
  const hero = cafeKids(CAFE.hero.x, CAFE.hero.z, { skip: [CAFE_HERO.alpha, ...(o.hide ?? [])] }).map((p, i): CrowdPerson => {
    const isNb = p.pos[0] === NB.card[0] && p.pos[2] === NB.card[2];
    if (isNb && o.turn && f >= TURN + 4) return { ...p, pose: "sitTableTurn", flip: true, frame: 0, expr: f >= TURN + 9 ? "terrified" : "awkward", look: -1 };
    return { ...p, frame: cycleFrame(f, 2, 3, i * 2), expr: isNb ? "awkward" : p.expr };
  });
  const tw = (l: CrowdPerson[], k: number) => l.map((p, i) => ({ ...p, frame: cycleFrame(f, 2, 4, i + k) }));
  return [...hero, ...tw(cafeKids(-4.1, 0.6, { skip: [0, 3, 5] }), 1), ...tw(cafeKids(0, -2.5, { skip: [1, 6] }), 2), ...tw(cafeKids(4.1, 3.7, { skip: [0, 1, 2, 4, 7] }), 3)];
}
/** Alpha at lunch: thumbs twitching (lunchSit A/B); on "each" his head turns slowly to the neighbour, then he leans in
 *  and opens his mouth (turnSpeak, terrified) */
function alphaLunch(f: number): { pose: string; expr: string; look: number } {
  if (f < TURN) return { pose: cycleFrame(f, 2, 3) ? "lunchSitB" : "lunchSit", expr: "awkwardSilent", look: 0.15 };
  if (f < TURN + 10) return { pose: "lunchSit", expr: "awkwardSilent", look: 0.15 + 0.85 * ramp(f, TURN, TURN + 10) };
  return { pose: "turnSpeak", expr: "terrified", look: 1 };
}

export function act26(): Shot[] {
  // ---- cameras
  const c15: Cam = { cam: [{ f: S15, pos: [-1.75, 1.3, 0.2], look: [-4.05, 1.0, -2.05], fov: 40, push: 0.3 }], dof: { blur: 7, focus: ALPHA_LINE_FACE } };
  // 3/4 from the room, a touch above: the whole pouch (collar in the middle band) + the phone sliding in from above
  const collar = up(POCKET, 0.185 * POUCH_S);
  const c15b: Cam = { cam: [{ f: S15B, pos: [POCKET[0] + 0.52, collar[1] + 0.11, POCKET[2] + 0.27], look: collar, fov: 34, push: 0.18 }], dof: { blur: 9, focus: collar } };
  const c16 = PROPS_CAMS.dropInsert(DESK26, S16, "watch", { drop: WATCH, height: 0.18 });
  const c16b = PROPS_CAMS.laptopScreen(LAP, S16B);
  // over the lid from further back: the lid's top edge low in frame, hands in, the screen-lit face at y ~800 / 1920
  const c16b2 = PROPS_CAMS.laptopSide(LAP, up(ALPHA_DESK_FACE, -0.038), S16B2, { back: 0.9, fov: 46 });
  const c16c: Cam = { cam: [{ f: S16C, pos: [0.78, 1.5, -3.55], look: [1.7, 1.08, -1.05], fov: 42, push: 0.32 }], dof: { blur: 8, focus: ALPHA_DESK_FACE } };
  const g = REST.glasses.pos;
  const c16c2 = slamRide(DESK26, S16C2, SLAM_G, g[0] + 0.06, g[2], { h: 0.82, back: 0.5, fov: 44 });
  // s17: 3/4 from past the table's near corner onto the far row (seat 0, Alpha centred, the neighbour screen-right),
  // the hands on the table in frame; the near-row kids in the sight line (seats 5 6 7) are left out; slow drift in
  const L17A: V3 = [A_CAFE_FACE[0] + 0.16, 0.92, A_CAFE_FACE[2]], L17B: V3 = [A_CAFE_FACE[0] + 0.11, 0.92, A_CAFE_FACE[2]];
  const c17: Cam = { cam: [{ f: S17, pos: dolly([2.3, 1.47, 1.95], [2.08, 1.43, 1.8], S17, S17B, ease.inOut), look: dolly(L17A, L17B, S17, S17B, ease.inOut), fov: 43 }], dof: { blur: 8, focus: A_CAFE_FACE } };
  // s17b: a 3/4 two-shot from the near side, screen-left of Alpha (he is nearer = bigger; she is screen-right), so the
  // two faces sit closer together than side by side; the near-row kids in the sight line (seats 4, 5) are left out
  const nbFace = extraFace("girl17", NB.card, "sitTable", 0);
  const mid: V3 = [(A_CAFE_FACE[0] + nbFace[0]) / 2, (A_CAFE_FACE[1] + nbFace[1]) / 2 - 0.1, (A_CAFE_FACE[2] + nbFace[2]) / 2];
  const dl = Math.hypot(2.0, 1.7), dx = -2.0 / dl, dz = 1.7 / dl;
  const P17A: V3 = [mid[0] + dx * 2.95, 1.38, mid[2] + dz * 2.95], P17B: V3 = [mid[0] + dx * 2.4, 1.3, mid[2] + dz * 2.4];
  const c17b: Cam = { cam: [{ f: S17B, pos: dolly(P17A, P17B, S17B, TOTAL - 6, ease.out), look: mid, fov: 40 }], dof: { blur: 10, focus: up(mid, 0.1) } };

  return [
    // ---------------------------------------------------------------- s15: the caddy line (era wave in)
    base("s15", S15, S15B, c15, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} hideDesks={[0]} hideChairs={[0]} />
      <TeacherDesk {...DESK26} era="e26" drawer={0} contents={contentsFor("e26", true)} spin={0} laptop={{ screen: "login" }} />
      <PouchCaddy pos={CADDY} rotY={Math.PI / 2} filled={CADDY_FILLED} />
      <Crowd people={caddyPeople(f)} maxNear={10} shadow={0.6} />
      <Card gen="alpha" pos={ALPHA_LINE} scale={ALPHA_STAND} pose="handOverPhone" expr="goodbye" look={0.35} extra={{ quiver: quiver(f) }} {...KIDS_L} />
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e26", "e17", S15) }),
    // ---------------------------------------------------------------- s15b: into the pouch, locked
    base("s15b", S15B, S16, c15b, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} clutter={false} />
      {/* the pocket above his (12) left empty here: the phone slides down behind its clear vinyl, not into a pouch */}
      <PouchCaddy pos={CADDY} rotY={Math.PI / 2} filled={12} />
      <PhonePouch pos={POCKET} rot={[0, Math.PI / 2, 0]} scale={POUCH_S} phoneIn={0.08 + 0.92 * ease.inOut(ramp(f, S15B, S15B + 20))} locked={ramp(f, LOCK - 2, LOCK + 1)} phoneT={f - S15} />
    </>), { kicks: [[LOCK, 0.6]] }),
    // ---------------------------------------------------------------- s16: the watch into the drawer
    base("s16", S16, S16B, c16, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} />
      <TeacherDesk {...DESK26} era="e26" {...OPEN_ALL(f)} spin={0} contents={contentsFor("e26", true)} laptop={{ screen: "login" }}
        arrive={{ watch: dropItem(WATCH, { hand: TEACHER_HANDS.t26, height: 0.18 }), glasses: 1e9 }} />
    </>)),
    // ---------------------------------------------------------------- s16b: the AI writes the essay -> BLOCKED
    base("s16b", S16B, S16B2, c16b, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} hideChairs={[HERO.i]} />
      <TeacherDesk {...DESK26} era="e26" drawer={0} contents={contentsFor("e26", true)} spin={0} laptop={{ screen: "login" }} />
      <Crowd people={[...classKids("e26"), teacher26(CLASS.teacherBoard, "stand", "neutral")]} maxNear={8} shadow={0.6} />
      <SchoolLaptop pos={LAP.pos} rotY={LAP.rotY} open={LAP.open} screen="chat" t={f - S16B + LAP_T0} blockAt={BLOCK - S16B + LAP_T0} />
    </>)),
    base("s16b2", S16B2, S16C, c16b2, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} />
      <Crowd people={classKids("e26", { expr: (i) => (i % 3 ? "shock" : "uhoh") })} maxNear={8} shadow={0.6} />
      <SchoolLaptop pos={LAP.pos} rotY={LAP.rotY} open={LAP.open} screen="chat" t={f - S16B + LAP_T0} blockAt={BLOCK - S16B + LAP_T0} />
      <Card gen="alpha" pos={ALPHA_DESK} scale={ALPHA_S} shadow={0} pose="deskLaptopUp" expr="shock" look={0} extra={{ screenGlow: 0.45 }} {...KIDS_L} />
    </>)),
    // ---------------------------------------------------------------- s16c: filming the teacher
    base("s16c", S16C, S16C2, c16c, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} />
      <TeacherDesk {...DESK26} era="e26" drawer={0} contents={contentsFor("e26", true)} spin={0} laptop={{ screen: "login" }} />
      <Crowd people={[
        ...classKids("e26", { expr: (i) => (f >= B.film && i % 2 ? "shock" : (["neutral", "grin", "happy", "bored"] as const)[i % 4]) }),
        f < B.film - 4 ? teacher26(T_HERO, "stand", f < B.film - 16 ? "neutral" : "stern", { look: 0.5 }) : teacher26(T_HERO, "sweepIn", "stern", { frame: 0, look: 0.6 }),
      ]} maxNear={8} shadow={0.6} />
      <Card gen="alpha" pos={ALPHA_DESK} scale={ALPHA_S} shadow={0} pose={f < B.film ? "deskStare" : "deskLaptopUp"} expr={f < B.film ? "smug" : "shock"} look={-0.55}
        extra={{ smartGlasses: true, glassesLight: f < B.film ? glassesLight(f) : 1 }} {...KIDS_L} />
    </>)),
    base("s16c2", S16C2, S17, c16c2, ({ f, lf }) => (<>
      <Classroom era="e26" lf={lf} />
      <TeacherDesk {...DESK26} era="e26" {...GLASSES_DRAWER(f)} contents={contentsFor("e26", true)} laptop={{ screen: "login" }}
        arrive={{ glasses: dropItem(GLASSES, { hand: TEACHER_HANDS.t26, height: 0.18 }) }} />
    </>), { kicks: slamKicks(HIT_G) }),
    // ---------------------------------------------------------------- s17: the silent lunch table
    base("s17", S17, S17B, c17, ({ f }) => (<>
      <Cafeteria26 f={f} />
      <Crowd people={lunchKids(f, { hide: [5, 6, 7] })} maxNear={10} shadow={0.6} />
      <Card gen="alpha" pos={A_CAFE} scale={ALPHA_S} shadow={0} {...alphaLunch(f)} gain={CAFE_L.gain} tint={CAFE_L.tint} />
    </>)),
    base("s17b", S17B, TOTAL, c17b, ({ f }) => (<>
      <Cafeteria26 f={f} />
      <Crowd people={lunchKids(f, { hide: [4, 5], turn: true })} maxNear={10} shadow={0.6} />
      <Card gen="alpha" pos={A_CAFE} scale={ALPHA_S} shadow={0} {...alphaLunch(f)} gain={CAFE_L.gain} tint={CAFE_L.tint} />
    </>)),
  ];
}
