// Video 07, 2026 (agent D): people painted INTO screen canvases (the Chromebook / the office monitor): the character
// kits' own drawings (characters/styles/extras.js drawExtra, inkcolor.js drawCharacter) cached per (who, pose, frame,
// expression) as a layer and pasted so the head centre lands on a given design point. New cast7 ids / poses / exprs
// switch on by themselves once they exist (stand-ins until then).
import * as EX_MOD from "../../../../../../characters/styles/extras.js";
import * as INK_MOD from "../../../../../../characters/styles/inkcolor.js";
import { GENS } from "../../../../engine/cast";
import { layer, ctxScale } from "../../../gen03/locations/screens/common";

type ExInfo = { head: { cx: number; cy: number; r: number } };
const EX = EX_MOD as unknown as {
  drawExtra: (g: CanvasRenderingContext2D, o: Record<string, unknown>) => void;
  extraInfo: (id: string, pose?: string, frame?: number) => ExInfo;
  EXTRA_IDS: string[]; EXTRA_POSES: string[]; EXTRA_EXPRS: string[]; OUTFITS: string[]; POSE_FRAMES: Record<string, number>;
};
const INK = INK_MOD as unknown as {
  POSES: Record<string, string[]>; EXPRS_ALL: string[];
  drawCharacter: (g: CanvasRenderingContext2D, gen: unknown, o: Record<string, unknown>) => void;
  headBox: (gen: unknown, o?: Record<string, unknown>) => { cx: number; cy: number; r: number };
};

/** extras: the wanted id / pose / expression / outfit if cast7 drew it, else the stand-in */
export const exId = (want: string, fb: string) => (EX.EXTRA_IDS.includes(want) ? want : fb);
export const exPose = (want: string, fb: string) => (EX.EXTRA_POSES.includes(want) ? want : fb);
export const exExpr = (want: string, fb: string) => (EX.EXTRA_EXPRS.includes(want) ? want : fb);
export const exOutfit = (want: string, fb: string) => (EX.OUTFITS.includes(want) ? want : fb);
export const exFrames = (pose: string) => EX.POSE_FRAMES[pose] ?? 1;
/** main cast */
export const aPose = (gen: string, want: string, fb: string) => ((INK.POSES[gen] ?? []).includes(want) ? want : fb);
export const aExpr = (want: string, fb: string) => (INK.EXPRS_ALL.includes(want) ? want : fb);

export type ExtraLook = { id: string; outfit: string; pose: string; frame?: number; expr: string; look?: number; seed?: number; colors?: Record<string, string> };
const tierOf = (g: CanvasRenderingContext2D, s: number) => Math.min(8, Math.max(1, Math.ceil(ctxScale(g) * s * 2) / 2));

/** paint an extra so its head centre is at (x, y) with head radius r (design px of g) */
export function paintExtra(g: CanvasRenderingContext2D, p: ExtraLook, x: number, y: number, r: number, flip = false) {
  const fr = p.frame ?? 0, hb = EX.extraInfo(p.id, p.pose, fr).head, s = r / hb.r;
  const key = `g07d-ex|${p.id}|${p.outfit}|${p.pose}|${fr}|${p.expr}|${p.look ?? 0}|${p.seed ?? -1}|${p.colors ? JSON.stringify(p.colors) : ""}`;
  const cv = layer(key, 300, 520, tierOf(g, s), (c) => EX.drawExtra(c, { id: p.id, outfit: p.outfit, pose: p.pose, frame: fr, expr: p.expr, look: p.look ?? 0, seed: p.seed, colors: p.colors }));
  g.save();
  g.translate(x, y); g.scale(flip ? -s : s, s); g.translate(-hb.cx, -hb.cy);
  g.drawImage(cv, 0, 0, 300, 520);
  g.restore();
}

const genObj = (id: string) => GENS.find((q) => q.id === id);
export type CastLook = { gen: string; pose: string; expr: string; look?: number; extra?: Record<string, unknown>; blink?: number };
/** paint a main-cast character (inkcolor) so its head centre is at (x, y) with head radius r */
export function paintCast(g: CanvasRenderingContext2D, p: CastLook, x: number, y: number, r: number) {
  const gen = genObj(p.gen), hb = INK.headBox(gen, { pose: p.pose }), s = r / hb.r;
  const opts: Record<string, unknown> = { pose: p.pose, expr: p.expr, look: p.look ?? 0, seed: (GENS.findIndex((q) => q.id === p.gen) + 1), ...(p.extra ?? {}) };
  if (p.blink) opts.blink = p.blink;
  const cv = layer(`g07d-cast|${p.gen}|${JSON.stringify(opts)}`, 300, 520, tierOf(g, s), (c) => INK.drawCharacter(c, gen, opts));
  g.save();
  g.translate(x, y); g.scale(s, s); g.translate(-hb.cx, -hb.cy);
  g.drawImage(cv, 0, 0, 300, 520);
  g.restore();
}
