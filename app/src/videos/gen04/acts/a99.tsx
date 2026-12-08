// Video 04 edit, act 1999 + 2007 + 2017 (s9-s14): the Millennial's binder snapped shut and dropped into THE drawer,
// the boys' bathroom trading floor, the Gen Z girl's glide down the 2007 locker hall (+ her wheeled sneakers into the
// drawer), the 2017 spinner class with the HELPS YOU FOCUS box, the teacher's stare and the spinners swept into the
// drawer. Contract: act99() tiles [B.s9, B.s15). Frames come from timeline.ts word beats.
//   s9   672  class 1999: kidMill opens his binder (binderOpen), teach99 snaps it shut on "banned" (snatch)
//   s9b  ~748 the binder drops into the drawer onto the 1985 stickers on "too"
//   s10  777  bathroom 1999: poker-faced card trading at the sinks (side pass)
//   s11  828  bathroom: kidMill the broker yelling, cards up; the others push their offers (low pull back)
//   s12  912  hall 2007: kidZ glides on wheeled sneakers past the shocked teacher (the camera rides with her)
//   s12b ~1019 the wheeled sneakers drop into the drawer on "banned"
//   s13  1063 class 2017: macro on a spinner spinning on kidZ's desk -> pull back to the HELPS YOU FOCUS box + kidZ
//             spinning behind it on "focus" (the class spinning beyond)
//   s14  1152 the teacher behind THE desk stares at ~30 spinners spinning on its top (shock -> stern), bends and sweeps
//   s14b ~1190 the spinners rain into the drawer (stickers, binder, sneaker already in) on "distracting"
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Crowd, cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import type { Era4 } from "../eras";
import { Classroom, Bathroom99, Hallway07, CLASS, BATH, TEACHER_DESK, heroSeat, classSeats, glideAt, classKids, bathBoys, hallTeens, TEACHER, HALL } from "../locations/school";
import { TeacherDesk, contentsFor, dropItem, drawerPoint, deskPoint, heapTop, fallPose, BINDER, Spinner, SPINNER_COLORS, spinAngle, FocusBox } from "../locations/props";
import type { DeskPose } from "../locations/props";
import { clamp01, extraFace, keyAt, lerp3, ramp } from "./common";

// ---------------------------------------------------------------- shared bits
/** THE oak desk at its classroom mark: its drawer pulls out toward the board (-z), so the desk turns half round */
const DESK: DeskPose = { pos: TEACHER_DESK.pos, rotY: Math.PI };
const KID_L = CLASS.light.kids, T_L = CLASS.light.teacher;
const Extras: React.FC<{ people: CrowdPerson[]; maxNear?: number }> = ({ people, maxNear = 10 }) => <Crowd people={people} maxNear={maxNear} shadow={0.6} />;
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const sh = (id: string, from: number, to: number, era: Era4, rest: Omit<Shot, "id" | "from" | "to" | "look" | "grade"> & { grade?: Shot["grade"] }): Shot =>
  ({ id, from, to, look: "interior", grade: ERA_GRADE[era], bloom: 0.6, ...rest });

/** an insert on the open drawer, looking down along its long axis from its right end (local +x, teacher's side), so
 *  the long drawer fills the tall frame: the near items low, the far ones (the sticker heap) high. `at` = drawer-space
 *  point to look at, `off` = camera offset from it (drawer space: x across, y up, z toward the teacher), slow push */
function drawerCam(f0: number, at: V3, off: V3 = [0.62, 0.92, 0.16], o: { fov?: number; push?: number; blur?: number; roll?: number } = {}): Pick<Shot, "cam" | "dof"> {
  const look = drawerPoint(DESK, 1, at), pos = drawerPoint(DESK, 1, [at[0] + off[0], at[1] + off[1], at[2] + off[2]]);
  return { cam: [{ f: f0, pos, look, fov: o.fov ?? 40, push: o.push ?? 0.22, roll: o.roll }], dof: { blur: o.blur ?? 6, focus: look } };
}

// ================================================================ s9 class 1999: the binder
const H99 = heroSeat("e99");
const T99: V3 = CLASS.teacherAtHero("e99");
function class99(f: number, snap: number): CrowdPerson[] {
  const snapped = f >= snap;
  const boy: CrowdPerson = snapped
    ? { id: "kidMill", outfit: "kid99", pose: "sitSeat", expr: f < snap + 10 ? "shock" : "sad", look: 0.5, pos: H99.card, seed: 5, ...KID_L }
    : { id: "kidMill", outfit: "kid99", pose: "binderOpen", expr: f < B.s9 + 22 ? "happy" : "grin", pos: H99.card, seed: 5, ...KID_L };
  const tExpr = keyAt(f, [[0, "neutral"], [B.s9 + 30, "stern"]] as [number, CrowdPerson["expr"]][]);
  const teacher: CrowdPerson = snapped
    ? { ...TEACHER.e99, pose: "snatch", frame: f < snap + 6 ? 0 : 1, expr: "stern", pos: T99, seed: 77, ...T_L }
    : { ...TEACHER.e99, pose: "stand", expr: tExpr, look: 0.5, pos: T99, seed: 77, ...T_L };
  // the class: a few kids glance at the binder, then all stare at the snap
  const kids = classKids("e99", { expr: (i) => (snapped ? (["shock", "uhoh", "neutral", "shock"] as const)[i % 4] : (["neutral", "happy", "bored", "neutral", "grin"] as const)[i % 5]) });
  return [...kids, boy, teacher];
}

// ================================================================ s10 / s11 bathroom 1999
/** the poker-faced traders: offers come and go (pose swaps every ~16 frames, staggered) */
function traders(f: number): CrowdPerson[] {
  const base = bathBoys();
  const boys = base.map((p, i) => {
    const on = cycleFrame(f, 2, 16 + (i % 3) * 3, i * 7) === 0;
    const pose = i % 3 === 1 ? (on ? "offerCard" : "stand") : p.pose;
    return { ...p, pose: pose as CrowdPerson["pose"] };
  });
  // our boy in the middle of it, poker-faced, a card out
  return [...boys, { id: "kidMill", outfit: "kid99", pose: "offerCard", expr: f < B.bathroom ? "blank" : "smug", pos: BATH.trader, seed: 5, gain: BATH.light.boys.gain, tint: BATH.light.boys.tint }];
}
function wallStreet(f: number): CrowdPerson[] {
  const frenzy = f >= B.wall - 4;
  const boys = bathBoys({ expr: "plead", pose: (i) => (frenzy ? (i % 2 ? "raiseHalf" : "offerCard") : (i % 2 ? "offerCard" : "raiseHalf")) })
    .map((p, i) => ({ ...p, expr: (frenzy ? (["yell", "plead", "yell", "plead"] as const)[i % 4] : (["plead", "stern", "plead", "blank"] as const)[i % 4]) as CrowdPerson["expr"] }));
  const trader: CrowdPerson = { id: "kidMill", outfit: "kid99", pose: "traderShout", frame: cycleFrame(f, 2, 5), expr: "yell", pos: BATH.trader, seed: 5, gain: BATH.light.boys.gain, tint: BATH.light.boys.tint };
  return [...boys, trader];
}

// ================================================================ s12 hall 2007
const GLIDE = { t0: 0.12, t1: 0.78 };

// ================================================================ s13 / s14 class 2017: spinners everywhere
const H17 = heroSeat("e17");
const SEATS17 = classSeats("e17");
/** s13 shoots from the window side of the hero pod (front-right) across kidZ's desk: the two kids on that side of the
 *  pod (seats 10, 11) and their chairs make way for the camera; their desks keep a spinner each */
const POD_OUT = [10, 11];
/** seats with a spinner spinning flat on the desk (their clutter skipped) */
const SPIN_SEATS = [0, 3, 5, 6, 11, 13, 14, 17, 18, 20, 23].filter((i) => !SEATS17[i].hero);
/** the HELPS YOU FOCUS box on kidZ's desk, at its window-side edge, its front to the window (the s13 lens) */
const BOX: V3 = [H17.top[0] - 0.02, H17.top[1], H17.top[2] - 0.08];
const HERO_SPIN: V3 = [H17.top[0] + 0.17, H17.top[1] + 0.002, H17.top[2] - 0.16];
const DeskSpinners: React.FC<{ f: number }> = ({ f }) => (<>
  {SPIN_SEATS.map((i, k) => { const s = SEATS17[i]; return <Spinner key={i} pos={[s.top[0], s.top[1] + 0.002, s.top[2]]} rot={[0, k * 0.7, 0]} color={SPINNER_COLORS[k % SPINNER_COLORS.length]} angle={spinAngle(f, 0, 1.8 + (k % 4) * 0.35) + k} blur={0.75} />; })}
  <Spinner pos={HERO_SPIN} color={SPINNER_COLORS[1]} angle={spinAngle(f, 0, 2.2)} blur={0.75} />
</>);
function class17(f: number, o: { skip?: number[] } = {}): CrowdPerson[] {
  const ex = ["happy", "grin", "happy", "neutral", "grin", "happy"] as CrowdPerson["expr"][];
  const kids = classKids("e17", { pose: "sitSpinner", skip: o.skip }).map((p, i) => ({ ...p, frame: cycleFrame(f, 2, 3 + (i % 3), i), expr: ex[i % ex.length] }));
  const hero: CrowdPerson = { id: "kidZ", outfit: "kid17", pose: "sitSpinner", frame: cycleFrame(f, 2, 4), expr: "happy", look: 0.5, pos: H17.card, seed: 9, ...KID_L };
  return [...kids, hero];
}
/** s14: the teacher behind THE desk at its left end (on screen), the spinners on the top to his right */
const TEACH17_AT: V3 = deskPoint(DESK, [0.7, 0, 0.6]);
/** s14: ~30 confiscated spinners spinning in two rows along the students' edge of THE desk top (desk space: x across,
 *  -z = the students' side), clear of the e17 dressing (laptop, papers, tumbler, sticky pad, pencil cup) */
type DeskSpin = { lx: number; lz: number; row: number; c: string; r: number; to?: [number, number] };
const DESK_SPIN: DeskSpin[] = [];
for (let row = 0; row < 2; row++) for (let k = 0; k < 14; k++) {
  const x = -0.72 + k * 0.111 + row * 0.05, z = row ? -0.335 : -0.25;
  if (row === 0 && x > -0.62 && x < -0.48) continue;   // the tumbler
  DESK_SPIN.push({ lx: x, lz: z, row, c: SPINNER_COLORS[(k * 3 + row) % SPINNER_COLORS.length], r: 1.7 + ((k * 7 + row * 3) % 5) * 0.25 });
}
/** the sweep: the spinners at his end (desk x >= 0.36, clear of the laptop at x 0.07..0.37) are pushed toward him,
 *  bunched at 0.084 spacing (> one spinner) and slid 0.1 toward him (out of his shadow); x leads z so none crosses the laptop */
for (const row of [0, 1]) DESK_SPIN.filter((s) => s.row === row && s.lx >= 0.36).sort((a, b) => b.lx - a.lx)
  .forEach((s, i) => { s.to = [0.79 - i * 0.084, s.lz + 0.1]; });
const TopSpinners: React.FC<{ f: number; sweep: number }> = ({ f, sweep }) => (<>{DESK_SPIN.map((s, i) => {
  let x = s.lx, z = s.lz, ang = spinAngle(f, 0, s.r) + i, blur = 0.75, ry = i * 1.3;
  if (s.to && f > sweep) {
    const eo = (a: number, b: number) => 1 - Math.pow(1 - clamp01((f - a) / (b - a)), 2.5);   // shoved: fast, then sliding to rest
    const kx = eo(sweep, sweep + 9), kz = eo(sweep + 3, sweep + 14);
    x += (s.to[0] - s.lx) * kx; z += (s.to[1] - s.lz) * kz;
    ang = spinAngle(sweep, 0, s.r) + i + spinAngle(f, sweep, s.r, 0.4);   // knocked: spins down
    blur = 0.75 * (1 - ramp(f, sweep, sweep + 8));
    ry += 0.9 * kx * (hash4(i, 3) - 0.5);
  }
  return <Spinner key={i} pos={deskPoint(DESK, [x, 0.762, z])} rot={[0, ry, 0]} color={s.c} angle={ang} blur={blur} />;
})}</>);
/** s14b: a handful more spinners raining in with the drawer's own seven (drawer-space rest spots on the binder, the
 *  sticker heap and the free floor) */
const SHUT_TOP = (BINDER.spine + BINDER.t + 0.0004) * 0.96;
const RAIN: { p: V3; c: string }[] = [
  { p: [0.2, SHUT_TOP, -0.1], c: SPINNER_COLORS[5] }, { p: [0.21, SHUT_TOP, 0.03], c: SPINNER_COLORS[7] }, { p: [0.33, SHUT_TOP, 0.0], c: SPINNER_COLORS[6] },
  { p: [-0.3, heapTop(-0.3, 0.08) + 0.001, 0.08], c: SPINNER_COLORS[4] }, { p: [-0.37, heapTop(-0.37, 0.16) + 0.001, 0.16], c: SPINNER_COLORS[1] },
  { p: [-0.21, heapTop(-0.21, -0.08) + 0.001, -0.08], c: SPINNER_COLORS[0] },
  { p: [-0.1, 0.0005, -0.19], c: SPINNER_COLORS[2] }, { p: [0.03, 0.0005, -0.22], c: SPINNER_COLORS[3] }, { p: [0.04, 0.0005, -0.1], c: SPINNER_COLORS[5] },
];
const RainSpinners: React.FC<{ f: number; f0: number }> = ({ f, f0 }) => (<>{RAIN.map((s, i) => {
  const q = fallPose(f, f0, { pos: s.p, rot: [0, i * 1.1, 0] }, { from: [(hash4(i, 1) - 0.5) * 0.1, 0.28 + hash4(i, 2) * 0.12, 0.12], tumble: 1.2, seed: 90 + i, bounce: 0.006 });
  if (!q) return null;
  return <Spinner key={i} pos={drawerPoint(DESK, 1, q.pos)} rot={[q.rot[0], q.rot[1] + Math.PI, q.rot[2]]} color={s.c} angle={spinAngle(f, f0, 1.6, 1)} />;
})}</>);
const hash4 = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function act99(): Shot[] {
  const SNAP = B.banned - 3;                 // the teacher claps the binder shut
  const S9B = B.banned + 9;                  // insert: the binder drops into the drawer (lands on "too")
  const S12B = B.banned2 - 8;                // insert: the sneakers drop into the drawer on "banned"
  const S14B = B.distracting + 3;            // insert: the spinners rain into the drawer
  const SWEEP = B.s14 + 18;                  // he bends and sweeps the desk top
  const L12 = S12B - B.s12;
  const glideP = (f: number) => glideAt(GLIDE.t0 + (GLIDE.t1 - GLIDE.t0) * ((f - B.s12) / L12));

  // s9 camera: from the front-left past the oak desk (its corner + the e99 top in the foreground), both faces, slow push
  const face99 = extraFace("kidMill", H99.card, "binderOpen");
  const s9look: V3 = [face99[0] + 0.2, face99[1] - 0.02, face99[2] - 0.05];
  // s13: macro on the spinner spinning on kidZ's desk -> slow pull back (window side) until the HELPS YOU FOCUS box
  // and kidZ behind it fill the frame on "focus"; the camera arcs up mid-move (looks down on her: no head cut at the top)
  const c13a: V3 = [HERO_SPIN[0] + 0.13, 1.14, HERO_SPIN[2] - 0.06], c13b: V3 = [4.3, 1.04, -1.42];
  const l13a: V3 = [HERO_SPIN[0], HERO_SPIN[1] + 0.01, HERO_SPIN[2]], l13b: V3 = [H17.card[0] + 0.13, 0.88, H17.card[2] - 0.12];
  const k13 = (f: number) => ease.inOut((f - B.s13) / (B.focus - B.s13));
  // s14 camera: from the aisle between the front pods, the teacher behind THE desk, the spinners along its top
  const tFace = up(TEACH17_AT, 1.5);

  return [
    // ---------------------------------------------------------------- s9: binder open -> snapped shut
    sh("s9", B.s9, S9B, "e99", {
      xfade: ERA_XFADE, grade: eraGradeIn("e99", "e85", B.s9),
      cam: [{ f: B.s9, pos: [1.22, 1.5, -3.9], look: s9look, fov: 46, push: 0.12 }],
      dof: { blur: 6, focus: face99 },
      scene: ({ f, lf }) => (<>
        <Classroom era="e99" lf={lf} />
        <TeacherDesk {...DESK} era="e99" contents={contentsFor("e85")} />
        <Extras people={class99(f, SNAP)} />
      </>),
    }),
    // ---------------------------------------------------------------- s9b: into THE drawer, onto the stickers
    sh("s9b", S9B, B.s10, "e99", {
      ...drawerCam(S9B, [0.14, 0.0, -0.03], [-0.62, 0.98, 0.14]),
      scene: ({ lf }) => (<>
        <Classroom era="e99" lf={lf + 80} />
        <TeacherDesk {...DESK} era="e99" drawer={1} binderOpen={0} contents={contentsFor("e99")} arrive={{ binder: dropItem(S9B, { speed: 0.85 }) }} />
      </>),
    }),
    // ---------------------------------------------------------------- s10: the trading moved to the bathroom
    sh("s10", B.s10, B.s11, "e99", {
      cam: [{ f: B.s10, pos: dolly([1.42, 1.62, 1.0], [1.2, 1.58, 0.72], B.s10, B.s11, ease.inOut), look: dolly([-1.2, 1.0, -1.72], [-1.38, 1.0, -1.66], B.s10, B.s11, ease.inOut), fov: 48 }],
      dof: { blur: 5, focus: (f: number) => dolly([-0.5, 1.2, -1.0], [-1.2, 1.2, -1.1], B.s10, B.s11, ease.inOut)(f) },
      scene: ({ f }) => (<>
        <Bathroom99 />
        <Extras people={traders(f)} />
      </>),
    }),
    // ---------------------------------------------------------------- s11: a tiny Wall Street
    sh("s11", B.s11, B.s12, "e99", {
      cam: [{ f: B.s11, pos: dolly([BATH.trader[0] + 0.12, 0.84, BATH.trader[2] + 2.0], [BATH.trader[0] + 0.26, 0.76, BATH.trader[2] + 2.8], B.s11, B.s12, ease.inOut), look: [BATH.trader[0] - 0.04, 1.34, BATH.trader[2] - 0.3], fov: (f: number) => 44 + 4 * ramp(f, B.s11, B.s12) }],
      dof: { blur: 7, focus: up(BATH.trader, 1.25) },
      scene: ({ f }) => (<>
        <Bathroom99 />
        <Extras people={wallStreet(f)} />
      </>),
    }),
    // ---------------------------------------------------------------- s12: the glide down the 2007 hall
    sh("s12", B.s12, S12B, "e07", {
      xfade: ERA_XFADE, grade: eraGradeIn("e07", "e99", B.s12),
      cam: [{ f: B.s12, pos: (f: number) => { const p = glideP(f); return [p[0] - 0.36, 0.95, p[2] + 3.35]; }, look: (f: number) => { const p = glideP(f); return [p[0] + 0.06, 0.52, p[2]]; }, fov: 46 }],
      dof: { blur: 7, focus: (f: number) => up(glideP(f), 1.2) },
      scene: ({ f }) => (<>
        <Hallway07 f={f} />
        <Extras people={[...hallTeens(), { ...TEACHER.e07, pose: "stand", expr: "shock", pos: HALL.teacher, seed: 7, look: 0.5, gain: 1, tint: "#fff4e6" },
          { id: "kidZ", outfit: "kid07", pose: "heelysGlide", frame: cycleFrame(f, 2, 8), expr: "happy", pos: glideP(f), seed: 9, gain: HALL.light.girl.gain, tint: HALL.light.girl.tint }]} />
      </>),
    }),
    // ---------------------------------------------------------------- s12b: the wheeled sneakers into the drawer
    sh("s12b", S12B, B.s13, "e07", {
      ...drawerCam(S12B, [0.1, 0.04, 0.12]),
      scene: ({ lf }) => (<>
        <Classroom era="e07" lf={lf} />
        <TeacherDesk {...DESK} era="e07" drawer={1} binderOpen={0} contents={contentsFor("e07")} arrive={{ heelys: dropItem(S12B - 3) }} />
      </>),
    }),
    // ---------------------------------------------------------------- s13: spinners, "made to help kids focus"
    sh("s13", B.s13, B.s14, "e17", {
      xfade: ERA_XFADE, grade: eraGradeIn("e17", "e07", B.s13),
      cam: [{ f: B.s13, pos: (f: number) => up(lerp3(c13a, c13b, k13(f)), 0.3 * Math.sin(Math.PI * k13(f))), look: (f: number) => up(lerp3(l13a, l13b, k13(f)), 0.15 * Math.sin(Math.PI * k13(f))), fov: (f: number) => 38 + 6 * k13(f), push: 0 }],
      dof: { blur: (f: number) => 10 - 3 * ramp(f, B.s13, B.focus), focus: (f: number) => lerp3(HERO_SPIN, [BOX[0], BOX[1] + 0.12, BOX[2]], ramp(f, B.s13 + 20, B.focus)) },
      scene: ({ f, lf }) => (<>
        <Classroom era="e17" lf={lf} clutterSkip={[...SPIN_SEATS, ...POD_OUT]} hideChairs={POD_OUT} />
        <TeacherDesk {...DESK} era="e17" contents={contentsFor("e07")} />
        <DeskSpinners f={f} />
        <FocusBox pos={BOX} rotY={Math.PI / 2} f={f} />
        <Extras people={class17(f, { skip: POD_OUT })} maxNear={12} />
      </>),
    }),
    // ---------------------------------------------------------------- s14: the teacher stares at 30 spinners
    sh("s14", B.s14, S14B, "e17", {
      cam: [{ f: B.s14, pos: [1.3, 1.3, 0.4], look: [1.24, 0.973, -3.1], fov: 40, push: 0.05 }],
      dof: { blur: 5, focus: tFace },
      scene: ({ f, lf }) => (<>
        <Classroom era="e17" lf={lf + 90} clutterSkip={SPIN_SEATS} />
        <TeacherDesk {...DESK} era="e17" contents={contentsFor("e07")} />
        <TopSpinners f={f} sweep={SWEEP + 4} />
        <DeskSpinners f={f} />
        <FocusBox pos={BOX} rotY={Math.PI / 2} f={f} />
        <Extras people={[...class17(f), f < SWEEP ? { ...TEACHER.e17, pose: "stand", expr: f < B.s14 + 12 ? "shock" : "stern", look: 0.5, pos: TEACH17_AT, seed: 77, ...T_L }
          : { ...TEACHER.e17, pose: "sweepIn", frame: f < SWEEP + 5 ? 0 : 1, expr: "stern", pos: TEACH17_AT, seed: 77, ...T_L }]} maxNear={12} />
      </>),
    }),
    // ---------------------------------------------------------------- s14b: swept into THE drawer
    sh("s14b", S14B, B.s15, "e17", {
      ...drawerCam(S14B, [0.0, 0.0, 0.0]),
      scene: ({ f, lf }) => (<>
        <Classroom era="e17" lf={lf} />
        <TeacherDesk {...DESK} era="e17" drawer={1} binderOpen={0} spin={0} contents={contentsFor("e17")} arrive={{ spinners: dropItem(S14B, { stagger: 0 }) }} />
        <RainSpinners f={f} f0={S14B} />
      </>),
    }),
  ];
}
