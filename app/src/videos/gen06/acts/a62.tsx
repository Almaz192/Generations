// Video 06 act file — owner: agent A. 1962, the living room.
//   s2  "In 1962, Boomers fell in love with Mr. Potato Head, one of the first toys sold on TV."  Christmas Eve 1962,
//       era wave in (e26 -> e62). Close on the wooden console TV playing our own B&W commercial (a potato with a
//       plastic face dancing, "FUNNY FACE KIT!"), one smooth move back and to the side reveals the Boomer kid sitting on
//       the rug in front of it, lit by the screen, in awe (eyes on the TV); the move flows into a slow push on the
//       pair: on "first toys" the TV cuts to the price card "FUNNY FACE KIT 98¢" and he gets excited; on "TV" he turns
//       to beg (eyes toward the parents off-screen right). One shot.
//   s3  "You got plastic eyes, a nose, a mouth..."  Christmas morning 1962 by the tree, one high-angle insert (see
//       below): the lid comes off, the 3D plastic parts hop out of the box onto the rug one per word (eyes / nose /
//       mouth), then the box tips up toward us: the potato-shaped well is empty.
// Sound events (for the mix): TV jingle + projector hum under s2 (B.s2..B.s3); the commercial cuts to the price card
// at PRICE_AT; the boy's plead at B.tv; s3: the lid slid off (cardboard) over LID_UP, a light plastic hop-whoosh from
// each word - 6 and a plastic click as each part lands at B.eyes / B.nose / B.mouth, the box tipped up (cardboard
// scrape) from B.mouth + 3, a soft knock / settle at EMPTY_AT.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide } from "../../../engine/camera";
import { Crowd, CrowdPerson, ExtraExpr, ExtraPose } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { LivingRoom, LIVING_MARKS, tvScreen, commercialFrame, COMMERCIAL_FRAMES, WrapScraps, KitBox, KitLid, KitPart, KIT_TRAY_DY, kidAt, kidFace, xPose, xExpr } from "../locations/living";
import { clamp01, lerp3, keyAt } from "./common";

const G62 = ERA_GRADE.e62;
const BOY = { id: "kidBoomer" as const, outfit: "kid62" as const };
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ================================================================ s2: the TV commercial
const TV = tvScreen("e62");
const N: V3 = TV.normal;                        // out of the glass, toward the room
const SIDE: V3 = [-N[2], 0, N[0]];              // across the room, to the front (+z) side
/** the boy sits on the rug close to the set (1.2 m from the glass), a little off its axis (away from the camera side) */
const BOY2: V3 = add3(add3([TV.center[0], 0.004, TV.center[2]], N, 1.2), SIDE, -0.2);
export const PRICE_AT = B.first - 2;             // the commercial cuts to the price card "FUNNY FACE KIT 98¢"
const TV_P = { tvSit: xPose("tvSit", "sitRelax") };
const E2 = { awe: xExpr("awe", "gape"), excited: xExpr("excited", "happy"), plead: xExpr("plead", "plead") };
/** the commercial: 8 dancing frames (3 video frames each), then the price card */
const adAt = (f: number) => commercialFrame(Math.floor((f - B.s2) / 3) % COMMERCIAL_FRAMES, f >= PRICE_AT ? "price" : "dance");
const boy2 = (f: number): CrowdPerson => {
  const fr = keyAt<number>(f, [[0, 0], [PRICE_AT + 3, 1], [B.tv, 2]]);
  const expr = keyAt<ExtraExpr>(f, [[0, E2.awe], [PRICE_AT + 3, E2.excited], [B.tv, E2.plead]]);
  const look = f < B.tv ? -0.6 : 0.8;
  return kidAt(BOY.id, BOY.outfit, TV_P.tvSit, fr, null, BOY2, { expr, look, ...LIVING_MARKS.light.eveTv });
};
const Room62Eve: React.FC<{ f: number; children?: React.ReactNode }> = ({ f, children }) => (
  <LivingRoom era="e62" tod="eve" tvScreen={adAt(f)} tvLight={1.5} armchair={false} potato={false}>{children}</LivingRoom>
);

/** s2: square-on to the screen (0.95 m), then one smooth move back and to the side (the boy slides in from the right,
 *  the look turns to the space between him and the set), flowing into a slow push toward them both to the end */
const A0 = B.s2 + 6, A1 = B.boomers + 12, PUSH0 = B.boomers, PUSH1 = B.s3 - 2;
const arcU = (f: number) => glide((f - A0) / (A1 - A0));
const pushU = (f: number) => { const x = clamp01((f - PUSH0) / (PUSH1 - PUSH0)); return x * x * (3 - 2 * x); };
const face2 = (f: number) => kidFace(boy2(f));
const MID2: V3 = lerp3(TV.center, face2(B.s2), 0.55);
function cam2Pos(f: number): V3 {
  const u = arcU(f), p = add3(add3(TV.center, N, lerp(0.95, 3.1, u)), SIDE, 1.0 * u);
  const q: V3 = [p[0], lerp(TV.center[1] + 0.04, 1.2, u), p[2]];
  // the push: 0.2 m toward the middle of the pair, a little lower
  const to = [MID2[0] - q[0], 0.85 - q[1], MID2[2] - q[2]], n = Math.hypot(to[0], to[2]);
  const k = 0.2 * pushU(f);
  return [q[0] + (to[0] / n) * k, q[1] + to[1] * 0.25 * pushU(f), q[2] + (to[2] / n) * k];
}
function cam2Look(f: number): V3 {
  const u = arcU(f), p = lerp3(lerp3(TV.center, MID2, u), face2(B.s2), 0.3 * pushU(f));
  return [p[0], TV.center[1] - 0.16 * u - 0.03 * pushU(f), p[2]];
}

// ================================================================ s3: Christmas morning, the box (ONE insert shot)
//   [B.s3, B.s4): high angle on the kit box on the rug in front of the kneeling boy (his shins at the top edge). At the
//   start his (off-frame) hands lift the lid up and away toward him: inside, the three plastic parts (the same 3D models
//   as on the hook's potato) in the back trough and a big potato-shaped well, empty (red dashed outline). On each word one
//   part hops out of the box and lands in a row on the rug (eyes on B.eyes, nose on B.nose, mouth on B.mouth); then he
//   tips the box up toward us from its back edge (TIP0..EMPTY_AT): the empty well faces the lens. One slow push-in.
//   (owner 2026-12-07: no shot shorter than ~24 frames, so no separate wide / face shots here)
const BOY3: V3 = [LIVING_MARKS.rugTree[0] - 0.12, 0.004, LIVING_MARKS.rugTree[2] + 0.12];
export const EMPTY_AT = B.mouth + 7;            // the box fully tipped toward us: empty
const TIP0 = B.mouth + 3;
const HOP = 6;                                  // frames a part flies (lands exactly on its word)
export const LID_UP = [B.s3 + 2, B.s3 + 14];    // the lid lifted off and away (cardboard slide)
const boy3 = (): CrowdPerson => kidAt(BOY.id, BOY.outfit, xPose("openBox", "stand"), 0, null, BOY3, { expr: xExpr("joy", "happy"), look: 0, ...LIVING_MARKS.light.morning });
/** the kit box on the rug at his knees (its back 0.1 m in front of his card) + the torn paper off to his right */
const KIT = { size: [0.34, 0.08, 0.24] as V3, scale: 1.5 };
const KIT3: V3 = [BOY3[0] + 0.02, 0.006, BOY3[2] + 0.22];
const SCRAPS3: V3 = [BOY3[0] - 0.62, 0.006, BOY3[2] + 0.06];
type Kind = "eyes" | "nose" | "mouth";
const PARTS: { kind: Kind; at: number; dx: number }[] = [{ kind: "eyes", at: B.eyes, dx: -0.12 }, { kind: "nose", at: B.nose, dx: 0 }, { kind: "mouth", at: B.mouth, dx: 0.12 }];
const TRAY_Y = KIT3[1] + KIT.size[1] - KIT_TRAY_DY + 0.001;
const ROW_Z = KIT3[2] + KIT.size[2] / 2 + 0.08;
/** a part's place: in the trough (back of the box) until its hop, then an arc over the front wall onto the rug row,
 *  landing on its word with a small rebound */
const partAt = (p: (typeof PARTS)[number], i: number, f: number): { pos: V3; rotY: number } => {
  const A: V3 = [KIT3[0] + [-0.1, 0, 0.1][i], TRAY_Y, KIT3[2] - KIT.size[2] / 2 + 0.06];
  const Bp: V3 = [KIT3[0] + p.dx, BOY3[1] + 0.001, ROW_Z];
  const s = clamp01((f - (p.at - HOP)) / HOP);
  const e = s * s * (3 - 2 * s);
  const y = lerp(A[1], Bp[1], s) + 0.17 * 4 * s * (1 - s);
  const k = f - p.at, bounce = k > 0 && k < 6 ? 0.014 * Math.abs(Math.sin((Math.PI * k) / 3)) * Math.exp(-k / 2.2) : 0;
  return { pos: [lerp(A[0], Bp[0], e), y + bounce, lerp(A[2], Bp[2], e)], rotY: (1 - e) * (i - 1) * 0.5 };
};
// the lid: on the box, then up and back toward him (its top turning to him), out over the top edge of the frame
const lidAt = (f: number): { pos: V3; tilt: number } => {
  const t = clamp01((f - LID_UP[0]) / (LID_UP[1] - LID_UP[0])), e = t * t * (3 - 2 * t);
  const on: V3 = [KIT3[0], KIT3[1] + KIT.size[1] + 0.004, KIT3[2]], off: V3 = [KIT3[0] + 0.03, 0.6, BOY3[2] + 0.1];
  return { pos: [lerp(on[0], off[0], e), lerp(on[1], off[1], Math.min(1, e * 1.25)), lerp(on[2], off[2], e)], tilt: -0.9 * e };
};
const tipAt = (f: number) => { const t = clamp01((f - TIP0) / (EMPTY_AT - TIP0)); return 0.6 * t * t * (3 - 2 * t); };
// camera: high angle on the box and the row, a slow push over the whole shot
const INS_L: V3 = [KIT3[0], 0.03, KIT3[2] + 0.08];
const INS_DIR: V3 = [0, Math.sin(0.98), Math.cos(0.98)];
const insU = (f: number) => glide((f - B.s3) / (B.s4 - B.s3));
const ROW_MID: V3 = [KIT3[0], 0.02, ROW_Z];
const Room62Morning: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <LivingRoom era="e62" tod="morning" tvScreen={null} potato={false} cookies={false} coffee={false} gifts={[0, 2, 3, 5, 6]}>{children}</LivingRoom>
);

export const act62 = (): Shot[] => [
  {
    id: "s2", from: B.s2, to: B.s3, look: "interior", bloom: 0.65, xfade: ERA_XFADE, grade: eraGradeIn("e62", "e26", B.s2),
    cam: [{ f: B.s2, pos: cam2Pos, look: cam2Look, fov: (f: number) => lerp(38, 50, arcU(f)) }],
    dof: { blur: (f: number) => lerp(3, 6, arcU(f)), focus: (f: number) => lerp3(TV.center, face2(f), clamp01((arcU(f) - 0.35) / 0.4)) },
    scene: ({ f }) => (
      <Room62Eve f={f}>
        <Crowd people={[boy2(f)]} maxNear={2} shadow={0.6} cull={false} />
      </Room62Eve>
    ),
  },
  {
    id: "s3", from: B.s3, to: B.s4, look: "interior", bloom: 0.5, grade: G62,
    cam: [{ f: B.s3, pos: (f: number) => add3(INS_L, INS_DIR, lerp(1.13, 0.98, insU(f))), look: INS_L, fov: 40 }],
    dof: { blur: 3, focus: ROW_MID },
    scene: ({ f }) => { const l = lidAt(f); return (
      <Room62Morning>
        <KitBox pos={KIT3} size={KIT.size} tilt={tipAt(f)} pivot="front" />
        {f < LID_UP[1] + 4 ? <KitLid pos={l.pos} tilt={l.tilt} size={KIT.size} /> : null}
        {PARTS.map((p, i) => { const q = partAt(p, i, f); return <KitPart key={p.kind} kind={p.kind} pos={q.pos} rotY={q.rotY} scale={KIT.scale} />; })}
        <WrapScraps era="e62" pos={SCRAPS3} spread={0.22} n={6} papers={[1, 0]} seed={3} />
        <Crowd people={[boy3()]} maxNear={2} shadow={0.7} cull={false} />
      </Room62Morning>
    ); },
  },
];
