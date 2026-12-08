// Video 05 act file — owner: agent B (only writer). The hook.
//   s1 [B.s1, B.s2)  the dollhouse cut-away: five era rooms stacked in one house (1962 kitchen at the bottom -> 2026
//                    bedroom under the roof), a kid over homework in each: the Boomer copying from an encyclopedia
//                    volume, Gen X flipping cards in a catalog drawer, the Millennial at a beige CRT, Gen Z with the
//                    phone held over the worksheet; the 2026 chair EMPTY. Owner fix (draft 1): the lens close to the
//                    facade (a kid + desk fill most of the frame) and ONE FAST continuous rise 1962 -> 1986 -> 2006 ->
//                    2017 -> 2026 (eased start / end; the hook's allowed exception to the slow camera), the kids'
//                    actions sped up; it lands on the empty chair at B.s1 + DOLL_CAM.move and holds. No generation
//                    label (the hook), grade e26.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { POSE_FRAMES, EXTRA_EXPRS, cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr, ExtraId, ExtraPose, Outfit } from "../../../engine/crowd";
import * as EXTRAS_MOD from "../../../../../characters/styles/extras.js";
import { B } from "../timeline";
import { ERA_GRADE } from "../eras";
import { Dollhouse, DOLL_CAM, DOLL_LIGHT, L86B, inFloor, floorOf } from "../locations/dollhouse";
import { boySoles } from "../locations/kitchen62";
import { HERO_ST, stationSoles } from "../locations/school06";
import { Z17, Z_POSE } from "../locations/z17";
import { People, extraFace } from "./common";

const EX = EXTRAS_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
const hasPose = (p: string) => (POSE_FRAMES as Record<string, number>)[p] !== undefined;
const hasExpr = (e: string) => (EXTRA_EXPRS as string[]).includes(e);
const P = (p: string, alt: string) => (hasPose(p) ? p : alt) as ExtraPose;
const X = (e: string, alt: string) => (hasExpr(e) ? e : alt) as ExtraExpr;
const frames = (p: ExtraPose) => (POSE_FRAMES as Record<string, number>)[p] ?? 1;
/** a seated pose's desk anchor (cell y) */
const deskY = (id: string, pose: string, alt: number) => EX.extraAnchors(id, pose, 0).pts.desk?.[1] ?? alt;

// the five kids (stand-ins switch to the cast5 poses by themselves, CAST.md)
const BOOMER = P("copyBook", "sitTable"), XFLIP = P("catalogFlip", "glanceL"), MILL = P("crtSit", "sitDesk");
const BOOMER_AT = inFloor("k62", boySoles(deskY("kidBoomer", BOOMER, 380)));
const GENX_AT = inFloor("l86", L86B.genX);
const MILL_AT = inFloor("lab06", stationSoles(HERO_ST, deskY("kidMill", MILL, 380)));
const GENZ_AT = inFloor("b17", Z17.card);

/** quick, lively loops (hold frames per drawing): pencil scratching, card flicking, mouse clicking, phone tapping */
const HOLD = { boomer: 3, genX: 2, mill: 4, genZ: 5 };
function hookPeople(f: number): CrowdPerson[] {
  const kid = (id: string, outfit: string, pose: ExtraPose, pos: CrowdPerson["pos"], expr: ExtraExpr, every: number, seed: number): CrowdPerson => ({
    id: id as ExtraId, outfit: outfit as Outfit, variant: 0, pose, frame: frames(pose) > 1 ? cycleFrame(f, frames(pose), every, seed) : 0, expr, pos, seed, ...DOLL_LIGHT,
  });
  return [
    kid("kidBoomer", "kid62", BOOMER, BOOMER_AT, X("focus", "neutral"), HOLD.boomer, 1),
    kid("kidX", "kid84", XFLIP, GENX_AT, X("determined", "puff"), HOLD.genX, 2),
    kid("kidMill", "kid02", MILL, MILL_AT, X("focus", "neutral"), HOLD.mill, 3),
    kid("kidZ", "kid17", Z_POSE, GENZ_AT, X("smirk", "smug"), HOLD.genZ, 4),
  ];
}
/** the library drawer's cards: one flick every HOLD.genX frames (in step with Gen X's hand) */
const hookFlip = (f: number) => 9 + (f - B.s1) / HOLD.genX;

// ---------------------------------------------------------------- the fast rise
/** the five framings (look points), bottom -> top: each kid's face a little above the frame centre, the desk below it */
const face = (id: string, pos: V3, pose: string) => extraFace(id as ExtraId, pos, pose)[1];
const WAY: V3[] = [
  [BOOMER_AT[0], face("kidBoomer", BOOMER_AT, BOOMER) - 0.15, BOOMER_AT[2]],
  [GENX_AT[0] - 0.22, floorOf("l86").base + 0.95, GENX_AT[2]],             // her face + the pulled drawer at her waist
  [MILL_AT[0] - 0.3, face("kidMill", MILL_AT, MILL) - 0.15, MILL_AT[2]],   // the printer cart at his left elbow in frame
  [GENZ_AT[0] + 0.05, face("kidZ", GENZ_AT, Z_POSE) - 0.15, GENZ_AT[2]],
  inFloor("b26", [0.35, 0.72, -0.95]),                                      // the empty chair + the desk (laptop, printer)
];
/** per floor: the lens height over the look point and its distance from the facade (z). The last floor lands closer and
 *  higher (a push-in onto the empty chair, looking down over the bed; 2017 drops out of frame below the slab) */
const LIFT = [DOLL_CAM.lift, DOLL_CAM.lift, DOLL_CAM.lift, DOLL_CAM.lift, 1.48];
const CAMZ = [DOLL_CAM.camZ, DOLL_CAM.camZ, DOLL_CAM.camZ, DOLL_CAM.camZ, 3.4];
/** a per-floor value eased floor to floor (flat at every floor) */
const stepAt = (vals: number[], u: number) => { const n = vals.length - 1, x = Math.min(n, Math.max(0, u)), i = Math.min(n - 1, Math.floor(x)), t = x - i, g = t * t * t * (t * (6 * t - 15) + 10); return vals[i] + (vals[i + 1] - vals[i]) * g; };
/** Catmull-Rom through WAY at u (0 = 1962 .. 4 = 2026) */
function wayAt(u: number): V3 {
  const n = WAY.length - 1, x = Math.min(n, Math.max(0, u)), i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const P = (k: number): V3 => (k < 0 ? WAY[0].map((v, j) => 2 * v - WAY[1][j]) as V3 : k > n ? WAY[n].map((v, j) => 2 * v - WAY[n - 1][j]) as V3 : WAY[k]);
  const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
  return [0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t)) as V3;
}
/** floors travelled at frame f: a cosine ease-in (acc) / ease-out (dec) around a constant cruise, a touch slower at
 *  every floor (wob); 0 at the shot start, 4 from B.s1 + move on (the hold) */
export function hookFloorAt(f: number) {
  const { move: T, acc: A, dec: D, wob } = DOLL_CAM, n = WAY.length - 1, v = n / (T - A / 2 - D / 2);
  const t = Math.min(T, Math.max(0, f - B.s1));
  const lin = t < A ? v * (t / 2 - (A / (2 * Math.PI)) * Math.sin((Math.PI * t) / A))
    : t <= T - D ? v * (A / 2 + t - A)
    : n - v * ((T - t) / 2 - (D / (2 * Math.PI)) * Math.sin((Math.PI * (T - t)) / D));
  return lin - (wob / (2 * Math.PI)) * Math.sin(2 * Math.PI * lin);
}
const hookLook = (f: number) => wayAt(hookFloorAt(f));
const hookPos = (f: number): V3 => { const u = hookFloorAt(f), l = wayAt(u); return [l[0], l[1] + stepAt(LIFT, u), stepAt(CAMZ, u)]; };

export function actHook(): Shot[] {
  const { fov } = DOLL_CAM;
  return [
    {
      id: "s1", from: B.s1, to: B.s2, look: "interior", grade: ERA_GRADE.e26, bloom: 0.5, fov,
      cam: [{ f: B.s1, pos: hookPos, look: hookLook, fov }],
      dof: { blur: 3, focus: hookLook },
      scene: ({ f, lf }) => (<>
        <Dollhouse f={f} lf={lf} flip={hookFlip(f)} />
        <People people={hookPeople(f)} />
      </>),
    },
  ];
}
