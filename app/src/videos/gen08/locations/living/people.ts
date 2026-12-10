// Video 08 (agent A, copy of video 06's people.ts): helpers to place the era teens / dads / Alpha in the living room
// (CAST.md names with stand-ins until cast8 draws them: a pose switches on by itself once it exists in extras.js /
// inkcolor.js).
import type { V3 } from "../../../../engine/camera";
import { mpuOf } from "../../../../engine/cast";
import { CrowdPerson, ExtraExpr, ExtraId, ExtraPose, Outfit, POSE_FRAMES, EXTRA_EXPRS, EXTRA_IDS, OUTFITS, extraInfo } from "../../../../engine/crowd";
import * as EX_MOD from "../../../../../../characters/styles/extras.js";
import * as INK_MOD from "../../../../../../characters/styles/inkcolor.js";
import { GENS } from "../../../../engine/cast";
import { COFFEE } from "./layout";

export const MPU = 0.0046;
export type Gen8 = "alpha" | "boomer" | "millennial" | "x" | "z";
/** an extra id / outfit that may not exist yet (cast8 adds them): fall back to a stand-in */
export const hasId = (id: string) => (EXTRA_IDS as string[]).includes(id);
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
export const INK = INK_MOD as unknown as { POSES: Record<string, string[]>; EXPRS_ALL: string[]; anchors: (gen: unknown, pose: string, prop?: unknown) => Record<string, [number, number]>; headBox: (gen: unknown, o?: Record<string, unknown>) => { cx: number; cy: number; r: number } };
export const hasPose = (p: string) => p in POSE_FRAMES;
export const xId = (want: string, fb: ExtraId) => (hasId(want) ? want : fb) as ExtraId;
export const xOutfit = (want: string, fb: Outfit) => ((OUTFITS as string[]).includes(want) ? want : fb) as Outfit;
export const xPose = (want: string, fb: string) => (hasPose(want) ? want : fb) as ExtraPose;
export const xExpr = (want: string, fb: string) => ((EXTRA_EXPRS as string[]).includes(want) ? want : fb) as ExtraExpr;
export const aPose = (gen: string, want: string, fb: string) => ((INK.POSES[gen] ?? []).includes(want) ? want : fb);
export const aExpr = (want: string, fb: string) => (INK.EXPRS_ALL.includes(want) ? want : fb);
export const pts = (id: string, pose: string, frame = 0) => EXA.extraAnchors(id, pose, frame).pts;

/** an extra kid whose `anchor` (cell point) sits at world point `at` (the card plane through at.z) */
export function kidAt(id: ExtraId, outfit: Outfit, pose: ExtraPose, frame: number, anchor: [number, number] | null | undefined, at: V3, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const fr = POSE_FRAMES[pose] ? frame % POSE_FRAMES[pose] : 0, s = o.scale ?? 1;
  const a = anchor ?? [150, 500];
  return { id, outfit, pose, frame: fr, variant: 0, seed: 1, shadow: 0, pos: [at[0] - (a[0] - 150) * MPU * s * (o.flip ? -1 : 1), at[1] - (500 - a[1]) * MPU * s, at[2]], ...o };
}
/** a kid writing at the coffee table: the pose's desk anchor on the table's far edge, card plane just behind it */
export function writerAt(id: ExtraId, outfit: Outfit, pose: ExtraPose, frame: number, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const d = pts(id, pose, frame).desk;
  return kidAt(id, outfit, pose, frame, d ? [150, d[1]] : [150, 400], [COFFEE.pos[0], COFFEE.top + 0.004, COFFEE.pos[2] - COFFEE.d / 2 - 0.005], o);
}
/** world point of an extra's head centre */
export const kidFace = (p: CrowdPerson): V3 => { const h = extraInfo(p.id, p.pose, p.frame ?? 0).head, s = p.scale ?? 1; return [p.pos[0] + (h.cx - 150) * MPU * s * (p.flip ? -1 : 1), p.pos[1] + (500 - h.cy) * MPU * s, p.pos[2]]; };

const genObj = (id: string) => GENS.find((g) => g.id === id);
/** main-cast card soles so that the pose anchor `name` lands on world point `at` */
export function castAt(gen: Gen8, pose: string, name: string, at: V3, scale = 1, prop?: string): V3 {
  const a = INK.anchors(genObj(gen), pose, prop)?.[name] ?? [150, 440];
  const m = mpuOf(gen, undefined, scale);
  return [at[0] - (a[0] - 150) * m, at[1] - (500 - a[1]) * m, at[2]];
}
export const castFace = (gen: Gen8, pose: string, soles: V3, scale = 1): V3 => {
  const h = INK.headBox(genObj(gen), { pose }), m = mpuOf(gen, undefined, scale);
  return [soles[0] + (h.cx - 150) * m, soles[1] + (500 - h.cy) * m, soles[2]];
};
/** main-cast pose anchors (inkcolor `anchors`), e.g. INK_ANCHORS("alpha", "penWrite").desk */
export const INK_ANCHORS = (gen: Gen8, pose: string): Record<string, [number, number] | undefined> => INK.anchors(genObj(gen), pose) ?? {};

/** an extra seated on a seat surface: the pose's `seat` anchor lands on (soles x, seatY, soles z) — the card plane
 *  through the soles' z (sofaSit / sitSeat / crtSit … all carry pts.seat) */
export function seatedAt(id: ExtraId, outfit: Outfit, pose: ExtraPose, frame: number, soles: V3, seatY: number, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const p = pts(id, pose, frame) ?? {}, a = p.seat ?? p.desk ?? null;
  return kidAt(id, outfit, pose, frame, a ? [150, a[1]] : [150, 410], [soles[0], seatY, soles[2]], o);
}
/** an extra seated behind a desk: the pose's `desk` anchor lands on the desk top at the card plane */
export function deskAt(id: ExtraId, outfit: Outfit, pose: ExtraPose, frame: number, at: V3, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const d = pts(id, pose, frame)?.desk;
  return kidAt(id, outfit, pose, frame, d ? [150, d[1]] : [150, 400], at, o);
}
