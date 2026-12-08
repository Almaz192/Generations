// Video 04 edit, act 1968 + 1985 (s3 .. s8): the boomer boy sent home from the school door for his mop-top, his hair
// falls in the barber chair, the teacher's ruler at his collar; the Gen X girl's gross stickers at recess, the teacher
// sweeps them off her desk and they land in THE drawer (first time in an era), the crowd around her only grows.
// Tiles [B.s3, B.s9). Shots: s3 · s4 · s5 · s6a (recess ring) · s6b (the stickers up close) · s7a (the sweep) ·
// s7b (the drawer) · s8.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease, orbit, glide } from "../../../engine/camera";
import { Crowd, cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr, ExtraId, ExtraPose } from "../../../engine/crowd";
import * as EX_MOD from "../../../../../characters/styles/extras.js";
import { B, T } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { Entrance68, Barbershop68, Schoolyard85, HairTufts, Backpack, PlayBall, around, OUT_CAMS, ENTRANCE, BARBER, YARD, entranceKids, yardRing1, yardCrowd, yardBack } from "../locations/outside";
import { Classroom, CLASS, TEACHER_DESK, heroSeat, classKids, TEACHER } from "../locations/school";
import { TeacherDesk, deskMotion, dropItem, contentsFor, drawerPoint, StickerPile, CardFan } from "../locations/props";
import type { DeskPose } from "../locations/props";
import { People, keyAt, ramp, extraFace } from "./common";

type Ex = [number, ExtraExpr][];
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const MPU = 0.0046;   // metres per design unit of an extra at natural size (engine/cast MPU)
/** world point of a pose anchor (extras.js extraAnchors, cell units) for a card at `pos` facing `cam` */
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
function anchorWorld(id: ExtraId, pose: string, frame: number, key: string, pos: V3, cam: V3, flip = false): V3 {
  const p = EXA.extraAnchors(id, pose, frame).pts[key] ?? [150, 300];
  const yaw = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]), dx = (p[0] - 150) * MPU * (flip ? -1 : 1);
  return [pos[0] + Math.cos(yaw) * dx, pos[1] + (500 - p[1]) * MPU, pos[2] - Math.sin(yaw) * dx];
}

// ---------------------------------------------------------------- beats
const T3_POINT = 204;                 // "sent": the principal points him home
const T3_SAD = B.hair - 4;            // "hair": shock -> sad
const SNIPS = [262, 269, 277, 285, 293, 301, 308, 315, 320, 324, 327];   // scissor snips (the last ones right before "cut")
const T4_OPEN = B.cut + 7;            // after the cut he opens his eyes
const T5_LOOK = B.ruler - 8;          // the boy's eyes slide toward the ruler
const T6_FAN = 437;                   // "brought": the girl fans the pack out
const T6B = B.grossest - 7;           // cut to the stickers up close ("the grossest stickers")
const T_STICK = T.at("stickers");     // "stickers"
const T6_EW = B.grossest - 2;         // the kids behind her recoil
const T7_SWEEP = 568;                 // the forearm sweep across her desk
const T7B = 583;                      // cut to the drawer
const T7_DROP = 585;                  // the handful rains into the drawer ("handful" 592)

// ---------------------------------------------------------------- the desk (THE drawer) in the class
/** the oak teacher's desk at the classroom mark; the prop's +z (teacher side, drawer) points to the board (-z) */
const DESK: DeskPose = { pos: TEACHER_DESK.pos, rotY: Math.PI };

// ================================================================ s3: sent home (school entrance, 1968 morning)
const EL = ENTRANCE.light;
function s3People(f: number): CrowdPerson[] {
  const principal: CrowdPerson = {
    id: "principal68", outfit: "suit", variant: 1, pose: f < T3_POINT ? "stand" : "pointAway", expr: f < T3_POINT - 4 ? "stern" : "yell",
    pos: ENTRANCE.principal, seed: 3, ...EL,
  };
  const boy: CrowdPerson = {
    id: "kidBoomerMop", outfit: "kid68", variant: 0, pose: "stand", expr: keyAt(f, [[0, "uhoh"], [T3_POINT + 3, "shock"], [T3_SAD, "sad"]] as Ex),
    look: f < T3_SAD ? 0.5 : 0, pos: ENTRANCE.boy, seed: 1, ...EL,
  };
  const kids = entranceKids(f - B.s3).map((k) => ({ ...k, outfit: "kid68" as const, ...EL }));
  return [principal, boy, ...kids];
}
const S3A: V3 = [0.55, 0.6, 8.3], S3B: V3 = [-0.5, 0.95, 5.5];
const S3LA: V3 = [0.0, 2.2, 1.5], S3LB: V3 = [0.02, 1.95, 2.0];

// ================================================================ s4: the barber chair (1968), three-quarter from the counter
const CAM4: V3 = [0.7, 1.32, 2.5];
const BOY4: V3 = [-0.68, 0.19, 0.94];          // soles at the footrest height; the card in front of the cushion
const BARBER4: V3 = [-0.083, 0.06, 0.652];     // beside the chair, a step toward the lens: his scissors at the boy's temple
const FACE4: V3 = [BOY4[0], BOY4[1] + 0.985, BOY4[2]];
function s4People(f: number): CrowdPerson[] {
  const cut = f >= B.cut;
  const snip = SNIPS.some((s) => f >= s && f < s + 3) ? 1 : 0;
  return [
    {
      id: cut ? "kidBoomerCut" : "kidBoomerMop", outfit: "kid68", variant: 0, pose: "barberChair", frame: cut ? 1 : 0,
      expr: f < T4_OPEN ? "squeeze" : "sad", pos: BOY4, seed: 1, ...BARBER.light,
    },
    { id: "barber68", outfit: "barber1968", pose: "snipScissors", frame: snip, expr: "neutral", pos: BARBER4, seed: 5, ...BARBER.light },
    { id: "manOld", outfit: "suit", pose: "sitSeat", expr: "bored", pos: BARBER.waiting[1], gain: 0.92, tint: "#f4ece0", seed: 7 },
  ];
}

// ================================================================ s5: the ruler (class 1968): he is called up beside his desk
const H68 = heroSeat("e68");
const BOY5: V3 = [2.2, 0, -1.25];              // in the aisle beside his desk
const T5: V3 = [1.46, -0.18, -0.75];             // the teacher behind him (where the hero's chair was, legs behind the desk), card flipped
const CAM5: V3 = [1.95, 1.42, -3.9];
const BOY5_FACE = extraFace("kidBoomerCut", BOY5);
const RULER5 = anchorWorld("teach68", "rulerCheck", 0, "rulerBot", T5, CAM5, true);
function s5People(f: number): CrowdPerson[] {
  return [
    ...classKids("e68", { expr: (i) => (["neutral", "uhoh", "blank", "shock", "neutral", "bored"] as ExtraExpr[])[i % 6] }),
    { id: "kidBoomerCut", outfit: "kid68", variant: 0, pose: "stand", expr: "terrified", look: f >= T5_LOOK ? 0.5 : 0, pos: BOY5, seed: 1, ...CLASS.light.kids },
    { ...TEACHER.e68, pose: "rulerCheck", expr: "stern", pos: T5, flip: true, seed: 77, ...CLASS.light.teacher },
  ];
}

// ================================================================ s6 / s8: recess (schoolyard 1985)
const YL = YARD.light;
const G = YARD.girl;
const girl = (f: number, pose: ExtraPose, expr: ExtraExpr): CrowdPerson => ({
  id: "kidX", outfit: "kid84", variant: 0, pose, frame: pose === "fanCards" ? cycleFrame(f, 2, 7) : 0, expr, pos: G, ...YL,
});
const ringVariant = (i: number) => 1 + (i % 4);
/** the near ground of the recess shots: a dropped backpack, the playground ball, a lunch box (never an empty asphalt foreground) */
const YardClutter: React.FC = () => (<>
  <Backpack pos={around(-24, 1.55)} rot={[0, 0.6, 0]} color="#c8463c" />
  <Backpack pos={around(26, 1.6)} rot={[-1.45, -0.4, 0]} color="#3a6ab8" trim="#f2c21a" />
  <PlayBall pos={around(8, 1.75)} />
</>);
function s6People(f: number): CrowdPerson[] {
  const cam: V3 = [0, 2, G[2] + 5.4];
  const ring = yardRing1(cam, f - B.s6).map((p, i): CrowdPerson => ({ ...p, variant: ringVariant(i), expr: f < T6_FAN + 10 ? p.expr : (["happy", "shock", "grin", "uhoh", "puff"] as ExtraExpr[])[i % 5] }));
  return [girl(f, f < T6_FAN ? "stand" : "fanCards", f < T6_FAN ? "grin" : "smug"), ...ring, ...yardBack(f)];
}
// s6b: medium close-up, slow push; the fan of OUR gross stickers in her hand (3D, over the drawn one), the ring behind
const CAM6B = (f: number): V3 => dolly([0.42, 1.12, G[2] + 2.55], [0.36, 1.1, G[2] + 2.15], T6B, B.s7, ease.inOut)(f);
const LOOK6B: V3 = [0.2, 1.06, G[2]];
const fan6 = (f: number) => {
  const fr = cycleFrame(f, 2, 7), hand = anchorWorld("kidX", "fanCards", fr, "cards", G, CAM6B(f));
  return { fr, pos: [hand[0] + 0.01, hand[1] - 0.05, hand[2] + 0.07] as V3 };
};
function s6bPeople(f: number): CrowdPerson[] {
  const cam = CAM6B(f);
  const ring = yardRing1(cam, f - B.s6).map((p, i): CrowdPerson => {
    const v = ringVariant(i);
    if (f < T6_EW + (i % 3) * 2) return { ...p, variant: v, expr: (["happy", "shock", "grin", "uhoh", "puff"] as ExtraExpr[])[i % 5] };
    // "grossest": most recoil "ewww", a few crack up
    return i % 3 === 1 ? { ...p, variant: v, pose: "raiseHalf", expr: "grin" } : { ...p, variant: v, pose: "ewRecoil", expr: "ew", flip: (p.pos[0] - G[0]) < 0 };
  });
  return [{ ...girl(f, "fanCards", f < T_STICK + 10 ? "smug" : "grin"), frame: fan6(f).fr }, ...ring, ...yardBack(f)];
}
function s8People(f: number): CrowdPerson[] {
  const cam: V3 = [1, 2.6, G[2] + 7];
  const crowd = yardCrowd(cam, f - B.s8, 34).map((p, i): CrowdPerson => (p.pose === "run" ? { ...p, variant: ringVariant(i) } : i % 3 === 0 ? { ...p, variant: ringVariant(i), pose: "beg", expr: "plead", flip: (p.pos[0] - G[0]) > 0 } : { ...p, variant: ringVariant(i) }));
  return [girl(f, "fanCards", f < B.cooler - 2 ? "smug" : "wink"), ...crowd, ...yardBack(f)];
}

// ================================================================ s7: swept off her desk, into THE drawer (class 1985)
const H85 = heroSeat("e85");
const T85: V3 = CLASS.teacherAtHero("e85");
/** the confiscated stickers on her desk top: slide toward the teacher's hand (+x) and off the edge */
const pileX = (f: number) => H85.top[0] - 0.03 + 0.19 * ramp(f, T7_SWEEP, T7_SWEEP + 9);
function s7aPeople(f: number): CrowdPerson[] {
  return [
    ...classKids("e85", { expr: (i) => (["shock", "uhoh", "neutral", "grin", "shock", "blank"] as ExtraExpr[])[i % 6] }),
    { id: "kidX", outfit: "kid84", variant: 0, pose: "sitSeat", expr: f < T7_SWEEP - 2 ? "uhoh" : "shock", look: 0.5, pos: H85.card, ...CLASS.light.kids },
    { ...TEACHER.e85, pose: "sweepIn", frame: f < T7_SWEEP + 4 ? 0 : 1, expr: "stern", pos: T85, seed: 78, ...CLASS.light.teacher },
  ];
}
const DRAWER7 = deskMotion([{ f: T7B, to: 1, dur: 8 }], 0.8);
const D7 = (p: V3) => drawerPoint(DESK, 1, p);

// ================================================================ the shots
export function act68(): Shot[] {
  const s8 = OUT_CAMS.s8Pull(B.s8, B.s9 - B.s8);
  const s7Look = D7([-0.27, 0.02, 0.02]);
  return [
    {
      id: "s3", from: B.s3, to: B.s4, xfade: ERA_XFADE, look: "golden", grade: eraGradeIn("e68", "e26", B.s3), bloom: 0.6,
      cam: [{ f: B.s3, pos: dolly(S3A, S3B, B.s3, B.s4), look: dolly(S3LA, S3LB, B.s3, B.s4), fov: 41 }],
      dof: { blur: 3, focus: extraFace("kidBoomerMop", ENTRANCE.boy) },
      scene: ({ f }) => (<>
        <Entrance68 />
        <Crowd people={s3People(f)} maxNear={8} shadow={0.7} cull={false} />
      </>),
    },
    {
      id: "s4", from: B.s4, to: B.s5, look: "interior", grade: ERA_GRADE.e68, bloom: 0.6,
      cam: [{ f: B.s4, pos: CAM4, look: [-0.54, 1.2, 0.76], fov: 60, push: 0.16 }],
      dof: { blur: 8, focus: FACE4 },
      scene: ({ f }) => (<>
        <Barbershop68 />
        <People people={s4People(f)} shadow={0.6} />
        <HairTufts snips={SNIPS} origin={[-0.47, 1.22, 0.89]} per={3} spread={0.08} catch={{ center: [-0.645, 0, 0.99], radius: 0.16, y: 0.63 }} />
      </>),
    },
    {
      id: "s5", from: B.s5, to: B.s6, look: "interior", grade: ERA_GRADE.e68, bloom: 0.6,
      cam: [{ f: B.s5, pos: CAM5, look: [1.95, 1.12, -1.0], fov: 46, push: 0.1 }],
      dof: { blur: 10, focus: (f: number) => dolly(RULER5, BOY5_FACE, B.s5 + 26, B.s5 + 48, ease.inOut)(f) },
      scene: ({ f, lf }) => (<>
        <Classroom era="e68" lf={lf} hideChairs={[H68.i]} />
        <TeacherDesk {...DESK} era="e68" drawer={0} contents={contentsFor("e68")} />
        <Backpack pos={[T5[0] + 0.02, 0, T5[2] - 0.2]} rot={[0, 0.25, 0]} color="#7a4a2a" trim="#3a2416" />
        <Crowd people={s5People(f)} maxNear={10} shadow={0.6} cull={false} />
      </>),
    },
    {
      id: "s6a", from: B.s6, to: T6B, xfade: ERA_XFADE, look: "day", grade: eraGradeIn("e85", "e68", B.s6), bloom: 0.6,
      cam: [{ f: B.s6, pos: orbit(G, 4.7, 1.8, -14, 8, B.s6, T6B, glide), look: up(G, 0.95), fov: 40 }], dof: { blur: 5, focus: up(G, 1.05) },
      scene: ({ f }) => (<>
        <Schoolyard85 />
        <YardClutter />
        <Crowd people={s6People(f)} maxNear={14} shadow={0.75} />
      </>),
    },
    {
      id: "s6b", from: T6B, to: B.s7, look: "day", grade: ERA_GRADE.e85, bloom: 0.6,
      cam: [{ f: T6B, pos: CAM6B, look: LOOK6B, fov: 36 }],
      dof: { blur: 7, focus: (f: number) => dolly(fan6(f).pos, extraFace("kidX", G), T_STICK + 6, T_STICK + 24, ease.inOut)(f) },
      scene: ({ f }) => {
        const fp = fan6(f).pos, cam = CAM6B(f), yaw = Math.atan2(cam[0] - fp[0], cam[2] - fp[2]);
        return (<>
          <Schoolyard85 />
          <YardClutter />
          <Crowd people={s6bPeople(f)} maxNear={14} shadow={0.75} />
          <CardFan kind="sticker" n={5} first={1} pos={fp} rot={[-0.12, yaw, 0.08 * Math.sin(f * 0.21)]} scale={1.8} open={0.35 + 0.65 * ramp(f, T6B, T6B + 9)} />
        </>);
      },
    },
    {
      id: "s7a", from: B.s7, to: T7B, look: "interior", grade: ERA_GRADE.e85, bloom: 0.6,
      cam: [{ f: B.s7, pos: [1.72, 1.62, -3.35], look: [1.72, 1.07, -1.05], fov: 58, push: 0.12 }],
      dof: { blur: 6, focus: up(H85.card, 0.95) },
      scene: ({ f, lf }) => (<>
        <Classroom era="e85" lf={lf} />
        <TeacherDesk {...DESK} era="e85" drawer={0} contents={[]} />
        <StickerPile pos={[pileX(f), H85.top[1] + 0.001, H85.top[2] + 0.1]} rot={[0, 0.3, 0]} n={12} w={0.2} d={0.15} seed={5} brick={null} />
        <Crowd people={s7aPeople(f)} maxNear={10} shadow={0.6} cull={false} />
      </>),
    },
    {
      id: "s7b", from: T7B, to: B.s8, look: "interior", grade: ERA_GRADE.e85, bloom: 0.55,
      cam: [{ f: T7B, pos: D7([-0.1, 0.9, 0.5]), look: s7Look, fov: 48, push: 0.25 }],
      dof: { blur: 5, focus: s7Look },
      scene: ({ f, lf }) => (<>
        <Classroom era="e85" lf={lf} />
        <TeacherDesk {...DESK} era="e85" {...DRAWER7(f)} contents={contentsFor("e85")} arrive={{ stickers: dropItem(T7_DROP, { stagger: 0.4 }) }} />
        <Crowd people={[...classKids("e85"), { id: "kidX", outfit: "kid84", variant: 0, pose: "sitSeat", expr: "shock", pos: H85.card, ...CLASS.light.kids }]} maxNear={8} shadow={0.6} />
      </>),
    },
    {
      id: "s8", from: B.s8, to: B.s9, look: "day", grade: ERA_GRADE.e85, bloom: 0.6,
      cam: s8.cam, dof: s8.dof,
      scene: ({ f }) => (<>
        <Schoolyard85 />
        <YardClutter />
        <Crowd people={s8People(f)} maxNear={18} shadow={0.75} />
      </>),
    },
  ];
}
