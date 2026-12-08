// The backyard party crowd (~34 teens). Placeholder = the adult extras (characters/styles/extras.js) scaled 0.92;
// when the teen extras land, pass `ids` (and `outfits`) to backyardPeople, or hand <BackyardParty people=…/> any list.
// Deterministic: spots are fixed, dancing = raiseHand frames swapped on a beat + a small bounce.
import type { V3 } from "../../../../engine/camera";
import { CrowdPerson, ExtraExpr, ExtraId, ExtraPose, Outfit, hash01 } from "../../../../engine/crowd";
import { PARTY17, YARD } from "./layout";

export type YardSpot = { pos: V3; group: "dance" | "table" | "patio" | "fence" | "chairs"; i: number };
const ring = (c: V3, n: number, r0: number, r1: number, seed: number, group: YardSpot["group"], base: number): YardSpot[] =>
  Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + hash01(k, seed) * 0.6, r = r0 + (r1 - r0) * hash01(k, seed + 1);
    return { pos: [c[0] + Math.sin(a) * r, 0, c[2] + Math.cos(a) * r * 0.8] as V3, group, i: base + k };
  });
const at = (pts: [number, number][], group: YardSpot["group"], base: number): YardSpot[] => pts.map(([x, z], k) => ({ pos: [x, 0, z], group, i: base + k }));

/** all crowd spots (keeps the dancer's mark and the gate path free) */
export const YARD_SPOTS: YardSpot[] = [
  ...ring(YARD.dance, 13, 0.7, 2.3, 3, "dance", 0),
  ...at([[2.9, -0.7], [3.7, -0.5], [4.6, -0.8], [2.8, -2.4], [5.0, -2.2], [3.3, 0.1]], "table", 20),
  ...at([[-2.2, -4.6], [-1.4, -5.0], [-3.0, -5.3], [1.5, -4.8], [2.3, -5.4]], "patio", 30),
  ...at([[-4.8, 6.4], [-5.6, 7.0], [-4.1, 7.3], [-6.3, 5.9], [-3.4, 8.4]], "fence", 40),
  ...at([[6.0, 4.0], [6.8, 4.6], [5.5, 5.2], [7.2, 3.4]], "chairs", 50),
];

/** placeholder pools (adult extras; swap for the teen ids when they exist) */
export const YARD_IDS: ExtraId[] = ["manYoung", "womanBlonde", "manDark", "womanCurly", "womanLong", "womanBun", "manGlasses", "manYoung", "womanBlonde", "womanBun"];
export const YARD_OUTFITS: Outfit[] = ["party", "casual", "party", "casual", "party"];

export type YardPeopleOpts = { lf?: number; beat?: number; ids?: ExtraId[]; outfits?: Outfit[]; scale?: number; gain?: number; tint?: string; skip?: (s: YardSpot) => boolean };
const near = (s: YardSpot, p: V3, r: number) => Math.hypot(s.pos[0] - p[0], s.pos[2] - p[2]) < r;
/** default: keep the hero marks clear (the dancer + her friend, the gate path) */
export const keepMarksClear = (s: YardSpot) => near(s, PARTY17.dancer, 1.2) || near(s, PARTY17.dancerFriend, 0.8) || near(s, PARTY17.arriveA[1], 1.0) || near(s, PARTY17.arriveB[1], 1.0);
/** the crowd at local frame lf: dancers swap raiseHand frames on the beat and bob; others chat / film / glance */
export function backyardPeople(o: YardPeopleOpts = {}): CrowdPerson[] {
  const { lf = 0, beat = 14, ids = YARD_IDS, outfits = YARD_OUTFITS, scale = 0.92, gain = 0.82, tint = "#ffdcb8", skip = keepMarksClear } = o;
  return YARD_SPOTS.filter((s) => !skip?.(s)).map((s) => {
    const i = s.i, h = (k: number) => hash01(i, k);
    let pose: ExtraPose = "stand", frame = 0, y = 0;
    let expr: ExtraExpr = h(5) < 0.6 ? "happy" : "neutral";
    if (s.group === "dance") {
      const r = h(7);
      pose = r < 0.55 ? "raiseHand" : r < 0.8 ? "phoneUp" : "moonwalk";
      const ph = lf / beat + h(8);
      frame = pose === "raiseHand" ? Math.floor(ph * 2) % 2 : pose === "moonwalk" ? Math.floor(ph * 2) % 4 : 0;
      y = 0.03 * Math.max(0, Math.sin(Math.PI * (ph % 1))) ** 2;
      expr = h(9) < 0.75 ? "happy" : "blank";
    } else if (s.group === "patio" || s.group === "fence") {
      const r = h(7);
      pose = r < 0.35 ? "glanceL" : r < 0.7 ? "glanceR" : r < 0.85 ? "phoneUp" : "stand";
    } else if (s.group === "table") {
      pose = h(7) < 0.5 ? "stand" : h(7) < 0.8 ? "glanceR" : "phoneUp";
    } else {
      pose = h(7) < 0.5 ? "glanceL" : "stand";
    }
    return {
      id: ids[Math.floor(h(1) * ids.length) % ids.length], outfit: outfits[Math.floor(h(2) * outfits.length) % outfits.length], pose, frame, expr,
      pos: [s.pos[0], y, s.pos[2]] as V3, scale: scale * (0.96 + h(3) * 0.08), seed: Math.floor(h(4) * 97), flip: h(6) < 0.5, gain: gain * (0.92 + h(10) * 0.12), tint, shadow: 0.8,
    };
  });
}
