// Video 04: the six school eras. Grades reuse video 03's era looks (gen03/eras.ts): 1968 Kodachrome, 1985 tape,
// 1999 point-and-shoot digital, 2007 early digital (between 1999 and 2017), 2017 teal-orange, 2026 crisp.
import type { GradeParams } from "../../engine/grade";
import type { GradeArg } from "../../engine/post";
import { ERA_GRADE as G3 } from "../gen03/eras";

export type Era4 = "e68" | "e85" | "e99" | "e07" | "e17" | "e26";
export const ERA4_YEAR: Record<Era4, number> = { e68: 1968, e85: 1985, e99: 1999, e07: 2007, e17: 2017, e26: 2026 };
const mixG = (a: GradeParams, b: GradeParams, t: number): GradeParams => ({
  ky: a.ky.map((v, i) => v + (b.ky[i] - v) * t),
  sat: a.sat.map((v, i) => v + (b.sat[i] - v) * t) as GradeParams["sat"],
  tintS: a.tintS.map((v, i) => v + (b.tintS[i] - v) * t) as GradeParams["tintS"],
  tintM: a.tintM.map((v, i) => v + (b.tintM[i] - v) * t) as GradeParams["tintM"],
  tintH: a.tintH.map((v, i) => v + (b.tintH[i] - v) * t) as GradeParams["tintH"],
  vig: a.vig.map((v, i) => v + (b.vig[i] - v) * t) as GradeParams["vig"],
});
export const ERA_GRADE: Record<Era4, GradeParams> = {
  e68: G3.e62, e85: G3.e84, e99: G3.e02, e07: mixG(G3.e02, G3.e17, 0.5), e17: G3.e17, e26: G3.e26,
};
/** an era's first shot: grade slides from the previous era's over `dur` frames (the era "wave" under the crossfade) */
export const eraGradeIn = (era: Era4, prev: Era4 | null, f0: number, dur = 18) => (f: number): GradeArg => {
  if (!prev || f >= f0 + dur) return ERA_GRADE[era];
  const t = Math.max(0, Math.min(1, (f - f0) / dur));
  return { from: ERA_GRADE[prev], to: ERA_GRADE[era], t: t * t * (3 - 2 * t) };
};
export const ERA_XFADE = 9;
