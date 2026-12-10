// Video 08 (agent D): small helpers for placing the 2002 / 2017 cards (anchors come from characters/styles/extras.js).
import type { V3 } from "../../../../engine/camera";
import { extraInfo, POSE_FRAMES } from "../../../../engine/crowd";
import type { CrowdPerson, ExtraId, ExtraPose, Outfit } from "../../../../engine/crowd";
import * as EX_MOD from "../../../../../../characters/styles/extras.js";

export const MPU = 0.0046;
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
/** cell-space anchors of an extra's pose frame (seat, desk, keys, phone ...) */
export const pts = (id: string, pose: string, frame = 0) => EXA.extraAnchors(id, pose, frame).pts;
/** world metres above the soles of a cell y */
export const up = (cellY: number) => (500 - cellY) * MPU;

/** a card whose pose anchor (cell point) lands on world point `at` (card plane through at.z) */
export function cardAt(id: ExtraId, outfit: Outfit, pose: ExtraPose, frame: number, anchor: [number, number] | null | undefined, at: V3, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const fr = POSE_FRAMES[pose] ? frame % POSE_FRAMES[pose] : 0;
  const a = anchor ?? [150, 500];
  return { id, outfit, pose, frame: fr, variant: 0, seed: 1, shadow: 0, pos: [at[0] - (a[0] - 150) * MPU * (o.flip ? -1 : 1), at[1] - (500 - a[1]) * MPU, at[2]], ...o };
}
/** world point of an extra's head centre / of one of its anchors */
export const headOf = (p: CrowdPerson): V3 => { const h = extraInfo(p.id, p.pose, p.frame ?? 0).head; return [p.pos[0] + (h.cx - 150) * MPU * (p.flip ? -1 : 1), p.pos[1] + (500 - h.cy) * MPU, p.pos[2]]; };
export const anchorOf = (p: CrowdPerson, name: string): V3 | null => {
  const a = pts(p.id, p.pose, p.frame ?? 0)[name];
  return a ? [p.pos[0] + (a[0] - 150) * MPU * (p.flip ? -1 : 1), p.pos[1] + (500 - a[1]) * MPU, p.pos[2]] : null;
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, f: number) => { const x = clamp01((f - a) / Math.max(1e-6, b - a)); return x * x * (3 - 2 * x); };
export const mixHex = (a: string, b: string, t: number) => {
  const p = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const A = p(a), Bc = p(b);
  return "#" + A.map((v, i) => Math.round(v + (Bc[i] - v) * clamp01(t)).toString(16).padStart(2, "0")).join("");
};
