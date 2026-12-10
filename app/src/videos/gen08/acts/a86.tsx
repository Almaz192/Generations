// Video 08 act 1986 (agent C): the Gen X girl's note. Shots s5 [B.s5, B.s5b) · s5b · s6 · s6b (tile [B.s5, B.s7)).
// Wanted cast poses (cast8, see videos/08-crush-date/CAST.md; stand-ins are used until the names exist in EXTRA_POSES):
//   teenX (girl)    deskWrite · deskPass (2 frames) · deskHope · sink (2 frames)
//   crushX (boy)    deskRead (open note, pencil over YES) · deskBlush
//   teacher1985     snatch (2 frames) · readNote (note held up, glasses)   |   classmates: laughPoint
// Cast: all READY (CAST.md). The folded note's flight (s5) is a 3D prop + small 3D arms for the two middle kids (no pass pose).
import React from "react";
import type { Shot, ShotCtx } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr, ExtraId, ExtraPose, Outfit } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { SEATS86, SEAT, CHAIN, LIGHT } from "../locations/x86/layout";
import { Room86 } from "../locations/x86/Room86";
import { Note, BackNote } from "../locations/x86/note";
import { Arm3 } from "../locations/x86/arm";
import { cellWorld, anchorsOf } from "../locations/x86/props";
import { ramp, keyAt } from "./common";

const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sm = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

type Ex = [number, ExtraExpr][];

// ---------------------------------------------------------------- beats (frames, absolute)
const T_FOLD = B.s5 + 22;                 // she finishes writing and folds the note (fold sound)
const P1 = 399, P2 = 410, P3 = 421;       // the three hand-offs (girl -> kid 1 -> kid 2 -> boy): paper-pass sounds land here
const T_OPEN = B.s5b + 2;                 // he unfolds it (unfold sound), open by +12
const T_PENCIL = 466;                     // "check": he lifts the pencil toward YES
const T_TICK = 470;                       // the pencil touches the YES box (tap)
const T_SNATCH = 513;                     // the teacher's hand snatches the note (snatch sound)
const T_UNFURL = B.s6b + 4;               // she flicks it open / raises it to read (unfold sound)
const T_LAUGH = 580;                      // "whole class": the room cracks up
const T_SINK = T_LAUGH + 7;

// ---------------------------------------------------------------- the people
const KIDS: { id: ExtraId; outfit: Outfit }[] = [
  { id: "jenPerm", outfit: "kid84" }, { id: "boyRed", outfit: "kid84" }, { id: "girlCurly", outfit: "kid84" }, { id: "boyBuzz", outfit: "kid84" },
  { id: "girlShort", outfit: "kid84" }, { id: "boy62a", outfit: "kid84" }, { id: "girlPony", outfit: "kid84" }, { id: "jenBangs", outfit: "kid84" },
  { id: "boyCurly", outfit: "kid84" }, { id: "boy62b", outfit: "kid84" },
];
// the real heights are drawn into the cast (teenX 1.60 m, crushX 1.66 m): scale 1
const GIRL = { id: "teenX" as ExtraId, outfit: "teen86" as Outfit, variant: 0 };
const BOY = { id: "crushX" as ExtraId, outfit: "teen86b" as Outfit, variant: 0 };
const K1 = { id: "girlCurly" as ExtraId, outfit: "kid84" as Outfit, scale: 1.05, variant: 2 };
const K2 = { id: "boyRed" as ExtraId, outfit: "kid84" as Outfit, scale: 1.05, variant: 1 };
const TEACHER = { id: "teach85" as ExtraId, outfit: "teacher1985" as Outfit, variant: 0 };
const CHAIN_IDX = new Set<number>(CHAIN.map((s) => s.i));
const P = (p: Partial<CrowdPerson> & Pick<CrowdPerson, "id" | "outfit" | "pose" | "pos">): CrowdPerson => ({ expr: "neutral", ...LIGHT.kids, ...p } as CrowdPerson);
/** the seat of the classmate the teacher stands on in s6 (row 0, col 6): no desk, no kid there */
const SEAT_T = SEATS86[6];

/** the rest of the class on every other seat; `expr` / `pose` per seat index */
function classmates(f: number, o: { expr?: (i: number) => ExtraExpr; pose?: (i: number) => ExtraPose; flip?: (i: number) => boolean; frame?: (i: number) => number; skip?: number[] } = {}): CrowdPerson[] {
  return SEATS86.filter((s) => !CHAIN_IDX.has(s.i) && !(o.skip ?? []).includes(s.i)).map((s) => {
    const k = KIDS[(s.i * 7 + 3) % KIDS.length];
    return P({
      id: k.id, outfit: k.outfit, pose: o.pose ? o.pose(s.i) : "sitSeat", frame: o.frame ? o.frame(s.i) : 0, expr: o.expr ? o.expr(s.i) : (["neutral", "bored", "blank", "neutral", "happy", "bored"] as ExtraExpr[])[s.i % 6],
      pos: s.card, seed: s.i + 3, variant: 1 + (s.i % 3), look: s.i % 2 ? -0.5 : 0.5, scale: 1.0 + (s.i % 3) * 0.03, flip: o.flip ? o.flip(s.i) : s.i % 4 === 1,
    });
  });
}

// ---------------------------------------------------------------- 3D arms (the two kids in the middle of the row have no pass pose)
const SKIN: Record<string, string> = { girlCurly: "#c98e68", boyRed: "#f6d0b2", boyBlond: "#f3c9a6" };
const SLEEVE: Record<number, string> = { 0: "#f4f1e8", 1: "#ffd23a", 2: "#3fb6d6", 3: "#ff7fb0" };
const KID_LOOK = [{ id: "girlCurly", v: 2 }, { id: "girlCurly", v: 2 }, { id: "boyRed", v: 1 }, { id: "boyBlond", v: 1 }];
const shoulderOf = (j: number, side: 1 | -1): V3 => { const c = CHAIN[j].card; return [c[0] + side * 0.2, 0.86, c[2] - 0.02]; };
const dangle = (j: number, side: 1 | -1): V3 => { const c = CHAIN[j].card; return [c[0] + side * 0.12, 0.58, c[2] - 0.03]; };
type ArmDef = { j: number; side: 1 | -1; t0: number; t1: number };   // side +1 = the kid's screen-left shoulder (+x), -1 = screen-right (-x)
const ARM_DEFS: ArmDef[] = [
  { j: 1, side: 1, t0: P1 - 6, t1: P1 + 6 }, { j: 1, side: -1, t0: P1 + 2, t1: P2 + 5 },
  { j: 2, side: 1, t0: P2 - 6, t1: P2 + 6 }, { j: 2, side: -1, t0: P2 + 2, t1: P3 + 5 },
  { j: 3, side: 1, t0: P3 - 6, t1: P3 + 13 },
];
function armOf(d: ArmDef, f: number, note: V3): { sh: V3; hand: V3; skin: string; sleeve: string; grow: number } | null {
  if (f < d.t0 || f > d.t1) return null;
  const K = KID_LOOK[d.j];
  const hold: V3 = [note[0] - d.side * 0.075, note[1] - 0.035, note[2] + 0.03];
  const k = Math.min(ramp(f, d.t0, d.t0 + 6), 1 - ramp(f, d.t1 - 6, d.t1));
  return { sh: shoulderOf(d.j, d.side), hand: mix3(dangle(d.j, d.side), hold, sm(k)), skin: SKIN[K.id], sleeve: SLEEVE[K.v], grow: sm(k * 1.6) };
}
const Arms5: React.FC<{ f: number; note: V3 }> = ({ f, note }) => (
  <>{ARM_DEFS.map((d, i) => { const a = armOf(d, f, note); return a && a.grow > 0.02 ? <Arm3 key={i} shoulder={a.sh} hand={a.hand} skin={a.skin} sleeve={a.sleeve} bend={[d.side * 0.03, -0.09, -0.02]} r={0.034 * a.grow} /> : null; })}</>
);

// ---------------------------------------------------------------- the note's flight (s5)
const HAND_Y = 0.8, ZH = (s: { card: V3 }) => s.card[2] - 0.04;
/** the folded note lands on his desk here */
const LANDED = (): V3 => { const s = SEAT.boy.top; return [s[0], s[1] + 0.012, s[2] + 0.04]; };
/** her deskPass card hands the triangle out: pts.note of frame 1 (where k1's arm takes it) */
const passNote = (cam: V3): V3 => { const a = anchorsOf("teenX", "deskPass", 1).pts.note ?? [260, 343]; return cellWorld(a[0], a[1], SEAT.girl.card, cam, {}); };
/** the 3D triangle: on her desk until she lifts it (the card holds it during the hand-off P1-4 .. P1+3), then hand to hand */
function noteFlight(f: number, cam: V3): { pos: V3 | null; fold: number; stage: 0 | 1 | 2; spin: number; air: boolean } {
  const g = SEAT.girl, k1 = SEAT.k1, k2 = SEAT.k2, bo = SEAT.boy;
  const onDeskG: V3 = (() => { const a = anchorsOf("teenX", "deskWrite", 0).pts.pen ?? [126, 352]; const w = cellWorld(a[0], a[1], g.card, cam); return [w[0] - 0.02, g.top[1] + 0.006, g.top[2] + 0.04]; })();
  const inHand = (s: { card: V3 }): V3 => [s.card[0], HAND_Y, ZH(s)];
  const midp = (a: { card: V3 }, b: { card: V3 }): V3 => [(a.card[0] + b.card[0]) / 2, HAND_Y + 0.04, ZH(a)];
  const stage: 0 | 1 | 2 = f < B.s5 + 8 ? 0 : f < B.s5 + 15 ? 1 : 2;
  if (f < T_FOLD) return { pos: onDeskG, fold: 0, stage, spin: 0, air: false };
  const fold = Math.min(3, (f - T_FOLD) / 4);
  if (f < P1 - 4) return { pos: onDeskG, fold, stage: 2, spin: 0, air: false };
  if (f < P1 + 3) return { pos: null, fold: 3, stage: 2, spin: 0, air: true };       // the card in her hand draws it
  const kf: [number, V3][] = [
    [P1 + 3, passNote(cam)], [P1 + 6, inHand(k1)], [P2 - 3, inHand(k1)], [P2, midp(k1, k2)],
    [P2 + 3, inHand(k2)], [P3 - 3, inHand(k2)], [P3, midp(k2, bo)], [P3 + 4, inHand(bo)], [P3 + 9, LANDED()],
  ];
  if (f > kf[kf.length - 1][0]) return { pos: LANDED(), fold: 3, stage: 2, spin: 0, air: false };
  let a = kf[0], b = kf[1];
  for (let i = 0; i < kf.length - 1; i++) if (f >= kf[i][0] && f <= kf[i + 1][0]) { a = kf[i]; b = kf[i + 1]; break; }
  const t = ease.inOut((f - a[0]) / Math.max(1, b[0] - a[0]));
  const p = mix3(a[1], b[1], t);
  return { pos: p, fold: 3, stage: 2, spin: f - P1, air: p[1] > 0.74 };
}

// ================================================================ s5: the note travels along the row
// tight on the row (faces ~12% of the frame height): a very slow, soft creep from girl+k1+k2 to k2+boy (a fast glide strobes the desk edges)
const CAM5 = { a: [0.75, 1.15, -3.5] as V3, b: [0.2, 1.15, -3.5] as V3, la: [0.75, 1.0, -0.1] as V3, lb: [0.2, 1.0, -0.1] as V3 };
function s5People(f: number): CrowdPerson[] {
  const g = SEAT.girl, k1 = SEAT.k1, k2 = SEAT.k2, bo = SEAT.boy;
  const writing = f < T_FOLD - 2, folding = f < P1 - 4, passing = f < P1 + 3;
  const gp: ExtraPose = writing ? "deskWrite" : folding ? "sitDesk" : passing ? "deskPass" : "deskHope";
  const gf = writing ? (f % 22 > 17 ? 1 : 0) : passing ? (f >= P1 - 1 ? 1 : 0) : 0;
  return [
    ...classmates(f, { expr: (i) => (["bored", "blank", "neutral", "bored", "happy"] as ExtraExpr[])[i % 5] }),
    P({ ...GIRL, pose: gp, frame: gf, expr: writing ? "nervous" : "hopeful", look: 0.5, pos: g.card, seed: 1 }),
    P({ ...K1, pose: "sitDesk", expr: keyAt(f, [[0, "neutral"], [P1 - 2, "uhoh"], [P2, "smirk"]] as Ex), look: f < P1 ? 0.5 : -0.5, pos: k1.card, seed: 4 }),
    P({ ...K2, pose: "sitDesk", expr: keyAt(f, [[0, "bored"], [P2 - 3, "uhoh"], [P3, "grin"]] as Ex), look: f < P2 ? 0.5 : -0.5, pos: k2.card, seed: 5, flip: true }),
    P({ ...BOY, pose: "sitDesk", expr: keyAt(f, [[0, "neutral"], [P3, "shySmile"]] as Ex), look: f < P3 ? 0.5 : 0, pos: bo.card, seed: 6 }),
  ];
}
/** the girl's arms folding the note on the desk (the card has no fold pose): a 3D hand over the paper */
const FoldHands: React.FC<{ f: number; note: V3 }> = ({ f, note }) => {
  const k = Math.min(ramp(f, T_FOLD - 4, T_FOLD), 1 - ramp(f, T_FOLD + 10, T_FOLD + 14));
  if (k < 0.05) return null;
  const g = SEAT.girl.card, e = sm(k);
  return (<>
    {([1, -1] as const).map((side) => (
      <Arm3 key={side} shoulder={[g[0] + side * 0.2, 0.84, g[2] - 0.02]} hand={mix3([g[0] + side * 0.12, 0.6, g[2] - 0.03], [note[0] - side * 0.07, note[1] + 0.02, note[2] + 0.02], e)} skin="#e2ad86" sleeve="#f1a6c4" bend={[side * 0.03, -0.09, -0.02]} r={0.034 * sm(k * 1.6)} />
    ))}
  </>);
};
const s5Shot = (): Shot => ({
  id: "s5", from: B.s5, to: B.s5b, xfade: ERA_XFADE, look: "interior", grade: eraGradeIn("e86", "e62", B.s5), bloom: 0.55,
  cam: [{ f: B.s5, pos: dolly(CAM5.a, CAM5.b, B.s5, B.s5b, ease.inOut), look: dolly(CAM5.la, CAM5.lb, B.s5, B.s5b, ease.inOut), fov: 60 }],
  dof: { blur: 5, focus: (f: number) => noteFlight(f, [0.4, 1.1, -3.5]).pos ?? SEAT.girl.card },
  scene: ({ f, lf, cam }: ShotCtx) => {
    const n = noteFlight(f, cam.pos);
    return (<>
      <Room86 lf={lf} clutterSkip={CHAIN.map((s) => s.i)} />
      <Crowd people={s5People(f)} maxNear={40} shadow={0.6} cull={false} />
      {n.pos ? <Note pos={n.pos} stage={n.stage} fold={n.fold} normal={n.air ? [0, 0.12, -1] : [0, 0.9, -0.4]} up={n.air ? [0, 1, 0] : [0, 0.4, 0.9]} roll={n.air ? Math.sin(n.spin * 0.7) * 0.25 : 0} /> : null}
      {n.pos ? <FoldHands f={f} note={n.pos} /> : null}
      <Arms5 f={f} note={n.pos ?? passNote(cam.pos)} />
    </>);
  },
});

// ================================================================ s5b: the open note (drawn on his card), the pencil over YES
const T_CUT5B = B.s5b + 38;                // sub-shot A (close on the note) | B (both of them, 30 frames)
const noteBoy = (cam: V3): V3 => { const a = anchorsOf("crushX", "deskRead", 0).pts.note ?? [155, 335]; return cellWorld(a[0], a[1], SEAT.boy.card, cam); };
function s5bPeople(f: number, wide: boolean): CrowdPerson[] {
  const g = SEAT.girl, bo = SEAT.boy;
  return [
    ...classmates(f, { expr: () => "blank" }),
    P({ ...GIRL, pose: "deskHope", expr: "hopeful", look: 0.5, pos: g.card, seed: 1 }),
    P({ ...K1, pose: "sitDesk", expr: "neutral", look: 0.5, pos: SEAT.k1.card, seed: 4 }),
    P({ ...K2, pose: "sitDesk", expr: "neutral", look: 0.5, pos: SEAT.k2.card, seed: 5, flip: true }),
    P({ ...BOY, pose: "deskRead", frame: f < T_PENCIL - 8 ? 0 : 1, expr: f < T_PENCIL - 8 ? "shock" : "shySmile", look: 0, pos: wide ? bo.card : [bo.card[0], 0.04, bo.card[2]], seed: 6 }),
  ];
}
const s5bScene = (wide: boolean) => ({ f, lf }: ShotCtx) => (<>
  <Room86 lf={lf} clutterSkip={CHAIN.map((s) => s.i)} />
  <Crowd people={s5bPeople(f, wide)} maxNear={40} shadow={0.6} cull={false} />
</>);
const NB: V3 = [SEAT.boy.card[0] - 0.02, 0.77, SEAT.boy.card[2]];
const s5bShotA = (): Shot => ({
  id: "s5b", from: B.s5b, to: T_CUT5B, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55,
  cam: [{ f: B.s5b, pos: dolly([-0.62, 0.95, -3.3], [-0.66, 0.95, -3.0], B.s5b, T_CUT5B), look: [-0.7, 0.95, NB[2]], fov: 36 }],
  dof: { blur: 7, focus: NB },
  scene: s5bScene(false),
});
const s5bShotB = (): Shot => ({
  id: "s5b2", from: T_CUT5B, to: B.s6, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55,
  // medium two-shot from her side of the row: she is in the foreground (half-turned, looking along the row at him), he is
  // behind in soft focus smiling at the note. Her head ~16% of the frame height.
  cam: [{ f: T_CUT5B, pos: dolly([2.8, 1.3, -2.3], [2.65, 1.28, -2.2], T_CUT5B, B.s6), look: [0.6, 1.1, 0.16], fov: 60 }],
  dof: { blur: 16, focus: (f: number) => [SEAT.girl.card[0], 1.15, SEAT.girl.card[2]] as V3 },
  scene: s5bScene(true),
});

// ================================================================ s6: snatched (teacher snatchNote: her screen-left hand grabs the note held by the boy)
const TP: V3 = [SEAT.boy.card[0] - 0.5, 0, SEAT.boy.card[2] - 0.06];
const CAM6 = { pos: [-0.9, 1.0, -3.3] as V3, look: [-0.9, 1.02, 0] as V3 };
const s6Shot = (): Shot => ({
  id: "s6", from: B.s6, to: B.s6b, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55,
  cam: [{ f: B.s6, pos: CAM6.pos, look: CAM6.look, fov: 40, push: 0.1 }],
  dof: { blur: 6, focus: [SEAT.boy.card[0] - 0.25, 1.0, SEAT.boy.card[2]] },
  scene: ({ f, lf }: ShotCtx) => {
    const sn = f >= T_SNATCH - 2;
    return (<>
      <Room86 lf={lf} clutterSkip={CHAIN.map((s) => s.i)} hide={[SEAT_T.i]} />
      <Crowd people={[...classmates(f, { expr: () => "blank", skip: [SEAT_T.i] }),
        P({ ...GIRL, pose: "deskHope", expr: "hopeful", look: 0.5, pos: SEAT.girl.card, seed: 1 }),
        P({ ...K1, pose: "sitDesk", expr: "neutral", look: 0.5, pos: SEAT.k1.card, seed: 4 }),
        P({ ...K2, pose: "sitDesk", expr: "neutral", look: 0.5, pos: SEAT.k2.card, seed: 5, flip: true }),
        P({ ...BOY, pose: sn ? "sitDesk" : "deskRead", frame: 1, expr: sn ? "shock" : "shySmile", look: 0, pos: [SEAT.boy.card[0], 0.04, SEAT.boy.card[2]], seed: 6 }),
        P({ ...TEACHER, ...LIGHT.teacher, pose: f < T_SNATCH - 2 ? "stand" : "snatchNote", frame: f < T_SNATCH + 3 ? 0 : 1, expr: "stern", pos: TP, seed: 78 })]} maxNear={40} shadow={0.6} cull={false} />
    </>);
  },
});

// ================================================================ s6b: read out loud
const CAM6B = { a: [0.34, 1.35, -4.15] as V3, b: [0.5, 1.32, -3.9] as V3, la: [0.34, 1.0, 0.0] as V3, lb: [0.7, 0.98, 0.0] as V3 };
const TEACH_FRONT: V3 = [0.34, 0, -1.9];
function s6bPeople(f: number): CrowdPerson[] {
  const laughing = f >= T_LAUGH, sunk = f >= T_SINK;
  const flipOf = (i: number) => (laughing ? SEATS86[i].card[0] < SEAT.girl.card[0] : i % 4 === 1);   // point toward her
  const lp = (i: number) => (i % 2 === 0 ? "laughPoint" : "sitDesk") as ExtraPose;
  return [
    ...classmates(f, { expr: (i) => (f < T_LAUGH - 10 ? (["bored", "neutral", "blank"] as ExtraExpr[])[i % 3] : f < T_LAUGH ? "smirk" : i % 2 === 0 ? "laugh" : (["yell", "grin", "happy"] as ExtraExpr[])[i % 3]), pose: (i) => (laughing ? lp(i) : "sitSeat"), flip: flipOf, frame: (i) => Math.floor((f + i * 3) / 4) % 2 }),
    P({ ...GIRL, pose: sunk ? "sink" : "deskHope", frame: sunk ? (f >= T_SINK + 9 ? 1 : 0) : 0, expr: sunk ? "mortified" : f < T_LAUGH ? "nervous" : "hopeful", look: 0.5, pos: SEAT.girl.card, seed: 1 }),
    P({ ...K1, pose: laughing ? "laughPoint" : "sitDesk", frame: Math.floor(f / 4) % 2, expr: f < T_LAUGH - 6 ? "neutral" : f < T_LAUGH ? "smirk" : "laugh", look: 0.5, pos: SEAT.k1.card, seed: 4, flip: laughing }),
    P({ ...K2, pose: laughing ? "laughPoint" : "sitDesk", frame: Math.floor((f + 2) / 4) % 2, expr: f < T_LAUGH - 6 ? "neutral" : f < T_LAUGH ? "smirk" : "laugh", look: 0.5, pos: SEAT.k2.card, seed: 5, flip: laughing }),
    P({ ...BOY, pose: f >= T_LAUGH - 12 ? "deskBlush" : "sitDesk", expr: f >= T_LAUGH - 12 ? "embarrassed" : "shock", look: 0, pos: SEAT.boy.card, seed: 6 }),
    P({ ...TEACHER, ...LIGHT.teacher, pose: "readNote", frame: Math.floor(f / 7) % 2, expr: f % 14 < 7 ? "deadpan" : "judge", pos: TEACH_FRONT, seed: 78 }),
  ];
}
const s6bShot = (): Shot => ({
  id: "s6b", from: B.s6b, to: B.s7, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55,
  cam: [{ f: B.s6b, pos: dolly(CAM6B.a, CAM6B.b, B.s6b, B.s7), look: dolly(CAM6B.la, CAM6B.lb, B.s6b, B.s7), fov: (f: number) => 66 - 4 * ease.inOut((f - B.s6b) / (B.s7 - B.s6b)) }],
  dof: { blur: 4, focus: (f: number) => mix3(TEACH_FRONT, SEAT.girl.card, sm((f - B.s6b - 8) / 40)) },
  scene: ({ f, lf, cam }: ShotCtx) => {
    // cover the writing that shows mirrored through the card's drawn note: plain paper (see BackNote)
    const c = anchorsOf("teach85", "readNote", 0).pts.note ?? [233, 218], w = cellWorld(c[0], c[1], TEACH_FRONT, cam.pos);
    const yaw = Math.atan2(cam.pos[0] - TEACH_FRONT[0], cam.pos[2] - TEACH_FRONT[2]);
    return (<>
      <Room86 lf={lf} />
      <Crowd people={s6bPeople(f)} maxNear={40} shadow={0.6} cull={false} />
      <BackNote pos={[w[0], w[1], w[2] - 0.03]} yaw={yaw} />
    </>);
  },
});

export const act86 = (): Shot[] => [s5Shot(), s5bShotA(), s5bShotB(), s6Shot(), s6bShot()];
