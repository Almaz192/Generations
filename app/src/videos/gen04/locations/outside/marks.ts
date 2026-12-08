// Video 04 outside sets: marks (world metres; y = the ground / step / seat height under a card's soles) and ready
// placeholder people (CrowdPerson lists of the existing extras: kidBoomer / kidX / generic kids, era adults). The
// director swaps ids, poses and expressions; the positions stay.
import type { V3 } from "../../../../engine/camera";
import type { CrowdPerson, ExtraId, ExtraExpr, ExtraPose } from "../../../../engine/crowd";
import { cycleFrame } from "../../../../engine/crowd";
import { SCHOOL, SPECS } from "./school";
import { SHOP, CHAIR } from "./barbershop";
import { YARD_LAYOUT } from "./yard";

const stepTop = (k: number) => +(SPECS.front.fl1 - k * SCHOOL.landing.rise).toFixed(3);          // step k = 1..5 (5 = lowest)
const stepZ = (k: number) => +(SCHOOL.landing.z1 + (k - 0.5) * SCHOOL.landing.step).toFixed(3);   // middle of its tread

// ---------------------------------------------------------------- shot 3: the school entrance, 1968 morning
export const ENTRANCE = {
  /** the principal in the doorway: on the landing, in front of the open right door leaf (lit hall behind him) */
  principal: [0.42, SPECS.front.fl1, 0.86] as V3,
  /** the mop-top boy on the steps below him (step 3 of 5), and one step lower / at the foot of the steps */
  boy: [-0.32, stepTop(3), stepZ(3)] as V3,
  boyLow: [-0.3, stepTop(5), stepZ(5)] as V3,
  /** where the boy walks to when sent home (down the walk toward the camera) */
  boyHome: [0.35, 0.04, 6.4] as V3,
  /** the landing (top of the steps), the walk, the lawn by the flagpole */
  landing: [0, SPECS.front.fl1, 1.6] as V3,
  stepTop, stepZ,
  /** card light: low warm morning sun from screen right */
  light: { gain: 1.0, tint: "#fff4e4" },
};
/** kids arriving for school (lived-in background), 1968 outfits; pass the frame for the walkers' cycle */
export function entranceKids(f = 0): CrowdPerson[] {
  return [
    { id: "boy62a", outfit: "kid62", pose: "stand", expr: "happy", variant: 1, pos: [1.85, stepTop(1), stepZ(1)], seed: 1 },
    { id: "jenPigtails", outfit: "kid62", pose: "glanceL", expr: "uhoh", variant: 2, pos: [-1.9, stepTop(2) - 0.0, stepZ(2)], seed: 2 },
    { id: "boy62b", outfit: "kid62", pose: "run", frame: cycleFrame(f, 4, 4), expr: "happy", variant: 3, pos: [2.2, 0.04, 5.2 - Math.min(1.4, f * 0.015)], seed: 3 },
    { id: "jenBangs", outfit: "kid62", pose: "glanceR", expr: "neutral", variant: 4, pos: [-2.6, 0.0, 6.1], seed: 4 },
    { id: "jenPerm", outfit: "kid62", pose: "stand", expr: "happy", variant: 5, pos: [-4.4, 0.0, 7.4], seed: 5 },
  ];
}

// ---------------------------------------------------------------- shot 4: the barbershop, 1968
const C0 = SHOP.chairs[0];
export const BARBER = {
  /** the boy's seat: top of the hero chair's cushion (CrowdPerson pos for a seated pose / SeatedCard seat) */
  seat: [C0[0], CHAIR.seatY, C0[2] + 0.02] as V3,
  /** his feet: the chrome footrest */
  footrest: [C0[0], CHAIR.footY, C0[2] + CHAIR.footZ] as V3,
  /** the barber, standing behind the chair's right shoulder (screen right from the counter camera), scissors at head height */
  barber: [C0[0] + 0.44, 0, C0[2] - 0.46] as V3,
  /** release point of the cut tufts (beside the boy's head; a seated kid's head ~0.55-0.65 m above the seat) */
  tuftOrigin: [C0[0] + 0.12, CHAIR.seatY + 0.6, C0[2] + 0.06] as V3,
  /** the cape over his lap: tufts can settle here (HairTufts `catch`) */
  lap: { center: [C0[0], 0, C0[2] + 0.2] as V3, radius: 0.18, y: CHAIR.seatY + 0.16 },
  /** the second chair (an older customer, optional) and the waiting chairs' seat tops (left wall, facing +x) */
  chair2: [SHOP.chairs[1][0], CHAIR.seatY, SHOP.chairs[1][2] + 0.02] as V3,
  waiting: SHOP.waiting.map((p) => [p[0], 0.49, p[2]] as V3),
  /** card light: warm daylight from the window behind (screen left) + the globe pendants */
  light: { gain: 1.02, tint: "#fff2e2" },
};
/** placeholder people in the shop: the boy (kidBoomer, seated), the barber, a man waiting with a magazine */
/** the boy's seat nudged `d` m toward a camera (he sits forward on the cushion): keeps the card clear of the chair
 *  back on three-quarter cameras */
export const seatToward = (cam: V3, d = 0.14, seat: V3 = BARBER.seat): V3 => {
  const dx = cam[0] - seat[0], dz = cam[2] - seat[2], l = Math.hypot(dx, dz) || 1;
  return [+(seat[0] + (dx / l) * d).toFixed(3), seat[1], +(seat[2] + (dz / l) * d).toFixed(3)];
};
export function barberPeople(o: { boyPose?: ExtraPose; boyExpr?: ExtraExpr; seat?: V3 } = {}): CrowdPerson[] {
  return [
    { id: "kidBoomer", outfit: "kid62", pose: o.boyPose ?? "sitRoof", expr: o.boyExpr ?? "uhoh", pos: o.seat ?? BARBER.seat, ...BARBER.light },
    { id: "manGrey", outfit: "casual", pose: "glanceL", expr: "neutral", pos: BARBER.barber, ...BARBER.light },
    { id: "manOld", outfit: "suit", pose: "sitSeat", expr: "bored", pos: BARBER.waiting[1], gain: 0.92, tint: "#f4ece0", seed: 7 },
  ];
}

// ---------------------------------------------------------------- shots 6 + 8: the schoolyard, 1985 midday
const G = YARD_LAYOUT.courts[0].pos;
/** a point at `deg` around the girl (0 = toward +z / the usual camera side, 90 = +x) at radius r */
export const around = (deg: number, r: number, c: V3 = G): V3 => { const a = (deg * Math.PI) / 180; return [+(c[0] + Math.sin(a) * r).toFixed(3), 0, +(c[2] + Math.cos(a) * r).toFixed(3)]; };
const KIDS: ExtraId[] = ["jenPerm", "boy62a", "jenPuffs", "boy02", "jenBangs", "boy62b", "girl17", "jenPigtails"];
/** ring 1 (shot 6): 10 kids around her, the camera side (-75 .. +75 deg) left open */
const RING1: [number, number][] = [[80, 1.1], [104, 1.25], [127, 1.15], [150, 1.3], [170, 1.45], [192, 1.35], [214, 1.25], [236, 1.15], [258, 1.25], [282, 1.1]];
/** ring 2 (shot 8): 13 more, further out, some on the camera flanks */
const RING2: [number, number][] = [[52, 2.0], [78, 2.2], [104, 2.1], [130, 2.4], [156, 2.3], [180, 2.6], [204, 2.35], [228, 2.45], [254, 2.15], [280, 2.25], [306, 2.0], [38, 2.9], [324, 2.8]];
const EX1: ExtraExpr[] = ["grin", "shock", "uhoh", "happy", "puff", "grin", "shock", "yell", "uhoh", "happy"];
const EX2: ExtraExpr[] = ["happy", "yell", "grin", "wink", "happy", "yell", "grin", "happy", "shock", "grin", "yell", "happy", "grin"];
export const YARD = {
  /** the Gen X girl in the middle of the four-square court */
  girl: G,
  ring1: RING1.map(([d, r]) => around(d, r)),
  ring2: RING2.map(([d, r]) => around(d, r)),
  /** kids running in to join (shot 8), start points; they head to `runTo` */
  runners: [[-6.2, 0, 13.5], [5.6, 0, 14.2], [-4.4, 0, 4.0]] as V3[],
  runTo: [around(250, 3.9), around(110, 3.9), around(200, 3.8)] as V3[],
  /** background play: jump rope by the wall, hoop, on top of the monkey bars, dome, teacher on duty by the door */
  rope: [-2.6, 0, 3.6] as V3, hoopKid: [-6.2, 0, 4.6] as V3, barsTop: [9.2, YARD_LAYOUT.bars.h, YARD_LAYOUT.bars.z] as V3,
  dome: [-15.5, 0, 8.6] as V3, teacher: [4.9, 0.15, 1.7] as V3, tether: [[-13.4, 0, 19.2], [-11.4, 0, 17.9]] as V3[],
  light: { gain: 1.0, tint: "#fffaf0" },
};
/** glance toward the girl as seen from `cam` (kids right of her on screen look left) */
const glance = (p: V3, cam: V3): ExtraPose => {
  const fx = G[0] - cam[0], fz = G[2] - cam[2], rx = -fz, rz = fx;   // camera right (screen +x) = (-fz, fx)
  return (p[0] - G[0]) * rx + (p[2] - G[2]) * rz > 0 ? "glanceL" : "glanceR";
};
/** ring 1 people (shot 6): grossed-out / laughing kids around the girl. `cam` = the shot's camera (for the glances) */
export function yardRing1(cam: V3 = [0, 1.5, 14], f = 0): CrowdPerson[] {
  return YARD.ring1.map((p, i) => ({
    id: KIDS[i % KIDS.length], outfit: "kid84", pose: i % 3 === 2 ? "raiseHalf" : glance(p, cam), expr: EX1[i], variant: 1 + (i * 3) % 5, pos: p,
    seed: 10 + i, flip: (p[0] - G[0]) * (cam[2] - G[2]) < 0 && i % 2 === 0, ...YARD.light,
  }));
}
/** ring 1 + ring 2 + runners (shot 8): everyone wants to see one; runners interpolate in over `runFrames` */
export function yardCrowd(cam: V3 = [0, 2.5, 17], f = 0, runFrames = 40): CrowdPerson[] {
  const r2: CrowdPerson[] = YARD.ring2.map((p, i) => ({
    id: KIDS[(i + 3) % KIDS.length], outfit: "kid84", pose: i % 2 ? "raiseHand" : i % 3 ? glance(p, cam) : "waveBig", frame: cycleFrame(f, 2, 8 + i % 3),
    expr: EX2[i], variant: 1 + (i * 2) % 5, pos: p, seed: 40 + i, ...YARD.light,
  }));
  const u = Math.min(1, f / runFrames);
  const run: CrowdPerson[] = YARD.runners.map((a, i) => {
    const b = YARD.runTo[i], p: V3 = [a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u];
    return { id: KIDS[(i + 5) % KIDS.length], outfit: "kid84", pose: u < 1 ? "run" : "raiseHand", frame: cycleFrame(f, 4, 3), expr: "happy", variant: 2 + i, pos: p, flip: b[0] < a[0], seed: 70 + i, ...YARD.light };
  });
  return [...yardRing1(cam, f).map((p, i) => (i % 2 ? { ...p, pose: "raiseHand" as ExtraPose, expr: "happy" as ExtraExpr } : p)), ...r2, ...run];
}
/** background play around the yard (both shots): jump rope, ball at the hoop, a kid on top of the monkey bars, the dome,
 *  tetherball, the teacher on duty with a whistle */
export function yardBack(f = 0): CrowdPerson[] {
  return [
    { id: "jenPuffs", outfit: "kid84", pose: "jumpRope", frame: cycleFrame(f, 2, 6), expr: "happy", variant: 3, pos: YARD.rope, seed: 90 },
    { id: "boy02", outfit: "kid84", pose: "holdBall", expr: "grin", variant: 4, pos: YARD.hoopKid, seed: 91 },
    { id: "boy62a", outfit: "kid84", pose: "sitRoof", expr: "happy", variant: 2, pos: YARD.barsTop, seed: 92 },
    { id: "jenBangs", outfit: "kid84", pose: "waveBig", frame: cycleFrame(f, 2, 9), expr: "happy", variant: 1, pos: YARD.dome, seed: 93 },
    { id: "boy62b", outfit: "kid84", pose: "raiseHand", frame: cycleFrame(f, 2, 7), expr: "yell", variant: 5, pos: YARD.tether[0], seed: 94 },
    { id: "girl17", outfit: "kid84", pose: "glanceL", expr: "grin", variant: 2, pos: YARD.tether[1], seed: 95 },
    { id: "mom84", outfit: "mom1984", pose: "whistle", frame: cycleFrame(f, 2, 10), expr: "neutral", pos: YARD.teacher, seed: 96 },
  ];
}
