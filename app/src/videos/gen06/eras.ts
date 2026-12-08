// Video 06: the five Christmases. Grades reuse video 03/04 looks: 1962 Kodachrome, 1981 tape (1984), 1998 point-and-shoot
// (2002), 2015 teal-orange (2017), 2026 crisp. Era change = the incoming shot crossfades in (ERA_XFADE) and its grade slides
// from the previous era's (eraGradeIn).
import type { GradeParams } from "../../engine/grade";
import type { GradeArg } from "../../engine/post";
import { ERA_GRADE as G3 } from "../gen03/eras";

export type Era6 = "e62" | "e81" | "e98" | "e15" | "e26";
export const ERA6_YEAR: Record<Era6, number> = { e62: 1962, e81: 1981, e98: 1998, e15: 2015, e26: 2026 };
export const ERA_GRADE: Record<Era6, GradeParams> = { e62: G3.e62, e81: G3.e84, e98: G3.e02, e15: G3.e17, e26: G3.e26 };
/** an era's first shot: grade slides from the previous era's over `dur` frames (the era "wave" under the crossfade) */
export const eraGradeIn = (era: Era6, prev: Era6 | null, f0: number, dur = 18) => (f: number): GradeArg => {
  if (!prev || f >= f0 + dur) return ERA_GRADE[era];
  const t = Math.max(0, Math.min(1, (f - f0) / dur));
  return { from: ERA_GRADE[prev], to: ERA_GRADE[era], t: t * t * (3 - 2 * t) };
};
export const ERA_XFADE = 9;
