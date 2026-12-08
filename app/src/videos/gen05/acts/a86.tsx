// Video 05 act file — owner: agent B (only writer). Act 1986 (Gen X): the school library.
//   s6 [B.s6, B.s7)  era change e62 -> e86. A slow rise along the wall of tiny card-catalog drawers; Gen X yanks one
//                    long drawer out and flips the index cards (determined); behind her, past the catalog's end, the
//                    librarian shushes her (she winces, keeps flipping).
//   s7 [B.s7, B.s8)  the red set on the shelf with volume 3 missing (focus on the gap); on "book" a glowing hand-drawn
//                    "x-ray" ghost of volume 3 draws itself into the gap -> a slow glide back to Gen X's face (rack
//                    focus); behind her another kid walks out hugging THE red book, slows to a smug amble clear of her
//                    ponytail, and the same glow rings the book on "checked out"; her jaw drops.
// Cast stand-ins switch to the cast5 poses by themselves when extras.js has them (CAST.md): kidX catalogFlip / jawDrop,
// librarian86 (+ shush), any kid hugBook.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { cameraAt } from "../../../engine/camera";
import { POSE_FRAMES, EXTRA_IDS, EXTRA_EXPRS, cycleFrame, extraMpu } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr, ExtraId, ExtraPose, Outfit } from "../../../engine/crowd";
import { B, T } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import * as EXTRAS_MOD from "../../../../../characters/styles/extras.js";
import { Library86, HeldBook, L86, GAP, PULL_FRONT, drawerDivide, GapGhost, BookGlow, xrayStep, xrayPulse } from "../locations/library86";
import { People, keyAt, ramp, lerp3, extraFace, clamp01 } from "./common";

// ---------------------------------------------------------------- cast (stand-ins until cast5's poses exist)
const hasPose = (p: string) => (POSE_FRAMES as Record<string, number>)[p] !== undefined;
const hasId = (id: string) => (EXTRA_IDS as string[]).includes(id);
const hasExpr = (e: string) => (EXTRA_EXPRS as string[]).includes(e);
const P = (p: string) => p as ExtraPose, X = (e: string) => e as ExtraExpr;
// stand-in: a glance down-left at the drawer (the cards flip in the 3D drawer); the real pose has her hand in it
const FLIP_POSE = hasPose("catalogFlip") ? P("catalogFlip") : P("glanceL");
const FLIP_FRAMES = hasPose("catalogFlip") ? POSE_FRAMES[P("catalogFlip")] : 1;
const JAW_POSE = hasPose("jawDrop") ? P("jawDrop") : P("stand");
const DETERMINED = hasExpr("determined") ? X("determined") : X("puff");
const GAPE = hasExpr("gape") ? X("gape") : X("shock");
const LIBRARIAN: Pick<CrowdPerson, "id" | "outfit" | "variant"> = hasId("librarian86")
  ? { id: "librarian86" as ExtraId, outfit: "librarian1986" as Outfit, variant: 0 }
  : { id: "womanSilver", outfit: "teacher1985", variant: 0 };
// stand-in: two fingers at the lips, the other fist on the hip (reads as "shh" at 6 m)
const SHUSH_POSE = hasId("librarian86") && hasPose("shush") ? P("shush") : P("whistle");
const SHUSH_EXPR = hasExpr("shush") ? X("shush") : X("stern");
// stand-in: hands clasped at the chest + the 3D red volume (HeldBook) in front of them
const HUG_DRAWN = hasPose("hugBook");
const WALK_POSE = HUG_DRAWN ? P("hugBook") : P("beg");
const WALK_FRAMES = hasPose("hugBook") ? POSE_FRAMES[P("hugBook")] : 1;
const GENX = { id: "kidX" as ExtraId, outfit: "kid84" as Outfit, variant: 0 };
type Ex = [number, ExtraExpr][];

// ---------------------------------------------------------------- s6 beats
const S6 = {
  rise1: B.s6 + 84,              // the rise settles (just after "drawers")
  yank: B.drawers - 16,          // the drawer slides out on "tiny drawers" (SFX: drawer slide)
  yanked: B.drawers - 4,
  flip0: B.drawers,              // first card flip (SFX: one flick every FLIP_EVERY frames)
  shush: B.drawers + 8,          // the loud drawer -> the librarian's "shh" (SFX: shush)
  wince: B.drawers + 13,         // Gen X winces, eyes to the librarian
  back: B.cards - 13,            // back to flipping, through "index cards"
};
export const FLIP_EVERY = 4;
/** cards flipped so far at frame f (a float: each flip eases over ~3 frames); a pause while she winces */
function flipAt(f: number) {
  const run = (a: number, b: number) => Math.max(0, Math.min(f, b) - a) / FLIP_EVERY;
  const n = run(S6.flip0, S6.wince) + run(S6.back, B.s7);
  const k = Math.floor(n), u = n - k;
  return k + Math.min(1, u * 1.4);
}
/** frames of the flicks (for the sound mix) */
export const FLIP_FRAMES_SFX = (() => { const out: number[] = []; for (let f = S6.flip0; f < B.s7; f += FLIP_EVERY) if (f < S6.wince || f >= S6.back) out.push(f); return out; })();
const pullAt = (f: number) => 0.34 * ramp(f, S6.yank, S6.yanked);

function s6People(f: number): CrowdPerson[] {
  const flipping = f >= S6.flip0 && !(f >= S6.wince && f < S6.back);
  const gx: CrowdPerson = {
    ...GENX, pose: f >= S6.yank ? FLIP_POSE : P("stand"), frame: flipping ? cycleFrame(f, FLIP_FRAMES, FLIP_EVERY) : 0,
    expr: keyAt(f, [[0, X("neutral")], [S6.yank, DETERMINED], [S6.wince, X("uhoh")], [S6.back + 4, DETERMINED]] as Ex),
    look: f >= S6.wince && f < S6.back ? 1 : undefined, pos: L86.genX, seed: 1, ...L86.light.kid,
  };
  const lib: CrowdPerson = {
    ...LIBRARIAN, pose: f >= S6.shush && f < S6.back + 8 ? SHUSH_POSE : P("stand"), expr: f >= S6.shush ? (f < S6.back + 8 ? SHUSH_EXPR : X("stern")) : X("neutral"),
    look: f >= S6.shush ? -0.5 : 0, pos: L86.librarian, seed: 41, ...L86.light.far,
  };
  return [gx, lib];
}
// the rise: low beside the towering drawers with Gen X in frame from the first word -> up to her eye level at the pulled
// drawer, the desk + the librarian appearing behind her past the catalog's end
const S6_A: V3 = [0.9, 0.38, 1.1], S6_LA: V3 = [-1.04, 0.82, -0.31];
const S6_B: V3 = [1.17, 1.45, 0.6], S6_LB: V3 = [-1.2, 0.98, -0.85];

// ---------------------------------------------------------------- s7 beats
const NEEDED = T.at("needed");
const S7 = {
  glide: B.book - 2,             // hold on the gap through "book", then drift to her (40 frames)
  glided: B.book + 38,
  ghost: B.book,                 // the x-ray ghost of volume 3 draws itself into the gap (SFX: shimmer), 6 frames
  ghostOff: B.book + 34,         // ...fades once the glide has carried the gap out of frame
  rack: NEEDED - 2,            // focus: gap -> her face
  walk0: NEEDED - 8,           // the other kid starts walking (hidden behind S1's end), hugging the red book
  slow0: B.checked - 13,         // he slows to a smug amble just as he clears her ponytail...
  slow1: B.checked - 3,
  go: B.checked + 12,            // ...and strolls on out of frame
  puzzled: B.book + 4,
  jaw: B.checked - 2,            // jaw drop (SFX: a "dun" sting / gasp)
  glow: B.checked,               // the same glow rings THE book in his arms (SFX: shimmer / sting), 6 frames
};
const S7_A: V3 = [2.3, 1.24, 1.32], S7_LA: V3 = GAP;
const S7_B: V3 = [2.56, 1.2, 1.72], S7_LB: V3 = [2.28, 1.14, -1.4];
const S7_CAM: CamKey[] = [
  { f: B.s7, pos: S7_A, look: S7_LA, fov: 40, push: 0.12 },
  { f: S7.glide, dur: S7.glided - S7.glide, pos: S7_B, look: S7_LB, fov: 42 },
  { f: S7.glided, dur: 30, pos: S7_B, look: S7_LB, fov: 42, push: 0.22 },
];
const FACE7 = extraFace("kidX", L86.genX7);

/** the walker's speed (m per frame) keys: a brisk walk behind her, a smug amble while the book glows, then on */
const WALK_V: [number, number][] = [[S7.walk0, 0.036], [S7.slow0, 0.036], [S7.slow1, 0.008], [S7.go, 0.008], [B.s8, 0.026]];
const walkV = (t: number) => {
  if (t <= WALK_V[0][0]) return WALK_V[0][1];
  for (let i = 1; i < WALK_V.length; i++) if (t <= WALK_V[i][0]) { const [a, va] = WALK_V[i - 1], [b, vb] = WALK_V[i]; return va + (vb - va) * clamp01((t - a) / (b - a)); }
  return WALK_V[WALK_V.length - 1][1];
};
/** metres walked by frame f + the walk-cycle drawing (the legs step with the distance: full strides at the brisk
 *  pace, shorter, slower steps while he ambles, so the feet never skate far) */
function walkState(f: number) {
  let d = 0, ph = 0;
  for (let t = S7.walk0; t < f; t++) { const v = walkV(t + 0.5), k = Math.min(1, f - t); d += v * k; ph += (v / (0.05 + 0.11 * (v / 0.036))) * k; }
  return { d, ph };
}
const WALK_DIR = (() => { const [a, b] = [L86.walker.from, L86.walker.to], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l] as V3; })();
const walkerAt = (d: number): V3 => [L86.walker.from[0] + WALK_DIR[0] * d, 0, L86.walker.from[2] + WALK_DIR[2] * d];

function s7People(f: number): CrowdPerson[] {
  const gx: CrowdPerson = {
    ...GENX, pose: f >= S7.jaw ? JAW_POSE : P("stand"),
    expr: keyAt(f, [[0, X("neutral")], [S7.puzzled, X("uhoh")], [B.already - 2, X("shock")], [S7.jaw, GAPE]] as Ex),
    look: f < S7.jaw ? -0.5 : 0, pos: L86.genX7, seed: 1, ...L86.light.kid,
  };
  const { d, ph } = walkState(f);
  const wk: CrowdPerson = {
    id: "boyCurly", outfit: "kid84", variant: 2, pose: WALK_POSE, frame: WALK_FRAMES > 1 ? Math.floor(ph) % WALK_FRAMES : 0, expr: X("smug"),
    pos: walkerAt(d), seed: 23, ...L86.light.far,
    hide: f < S7.walk0 - 1,
  };
  // stand-in walk: a gentle bob while he crosses (the real pose has a walk cycle)
  if (WALK_FRAMES <= 1 && !wk.hide) wk.pos = [wk.pos[0], Math.abs(Math.sin((f - S7.walk0) * 0.42)) * 0.025, wk.pos[2]];
  return [gx, wk];
}
const EXA = EXTRAS_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
/** THE book's centre in the world at frame f: the hugBook book anchor on his card (the card turns to the lens about
 *  the vertical) or the stand-in's 3D volume */
function s7BookAt(f: number): V3 {
  const wk = s7People(f)[1], p = wk.pos, cam = cameraAt(S7_CAM, f).pos;
  if (!HUG_DRAWN) return s7Book(f)?.pos ?? [p[0], BOOK_Y, p[2]];
  const mpu = extraMpu("boyCurly"), b = EXA.extraAnchors("boyCurly", WALK_POSE, wk.frame ?? 0).pts.book ?? [159.5, 322];
  const yaw = Math.atan2(cam[0] - p[0], cam[2] - p[2]), dx = (b[0] - 150) * mpu;
  return [p[0] + Math.cos(yaw) * dx + Math.sin(yaw) * 0.05, p[1] + (500 - b[1]) * mpu, p[2] - Math.sin(yaw) * dx + Math.cos(yaw) * 0.05];
}
/** the stand-in's red volume: at the clasped hands, a hand's breadth toward the lens (null once hugBook is drawn) */
function s7Book(f: number): { pos: V3; yaw: number } | null {
  if (HUG_DRAWN || f < S7.walk0 - 1) return null;
  const w = s7People(f)[1].pos, yaw = Math.atan2(S7_B[0] - w[0], S7_B[2] - w[2]);
  return { pos: [w[0] + Math.sin(yaw) * 0.1, w[1] + BOOK_Y, w[2] + Math.cos(yaw) * 0.1], yaw };
}
const BOOK_Y = 0.8;

export function act86(): Shot[] {
  return [
    {
      id: "s6", from: B.s6, to: B.s7, xfade: ERA_XFADE, look: "interior", grade: eraGradeIn("e86", "e62", B.s6), bloom: 0.55, fov: 46,
      cam: [
        { f: B.s6, pos: S6_A, look: S6_LA, fov: 46 },
        { f: B.s6 + 2, dur: S6.rise1 - B.s6 - 2, pos: S6_B, look: S6_LB, fov: 46 },
        { f: S6.rise1, dur: 30, pos: S6_B, look: S6_LB, fov: 46, push: 0.18 },
      ],
      dof: { blur: (f: number) => 9 + 2 * ramp(f, S6.rise1 - 20, S6.rise1), focus: (f: number) => (f < S6.yank - 8 ? lerp3(S6_LA, PULL_FRONT, ramp(f, B.s6, S6.yank - 8)) : drawerDivide(pullAt(f), flipAt(f))) },
      scene: ({ f }) => (<>
        <Library86 pull={pullAt(f)} flip={flipAt(f)} />
        <People people={s6People(f)} />
      </>),
    },
    {
      id: "s7", from: B.s7, to: B.s8, look: "interior", grade: ERA_GRADE.e86, bloom: 0.55, fov: 42,
      cam: S7_CAM,
      dof: { blur: 12, focus: (f: number) => lerp3(GAP, FACE7, ramp(f, S7.rack, S7.rack + 14)) },
      scene: ({ f }) => (<>
        <Library86 pull={0} flip={0} />
        <People people={s7People(f)} />
        {(() => { const b = s7Book(f); return b ? <HeldBook pos={b.pos} yaw={b.yaw} /> : null; })()}
        <GapGhost step={xrayStep(f, S7.ghost)} a={1 - clamp01((f - S7.ghostOff) / 6)} pulse={xrayPulse(f, S7.ghost)} />
        <BookGlow pos={s7BookAt(f)} mpu={extraMpu("boyCurly")} step={xrayStep(f, S7.glow)} a={1} pulse={xrayPulse(f, S7.glow)} />
      </>),
    },
  ];
}
