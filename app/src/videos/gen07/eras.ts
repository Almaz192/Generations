// Video 07: five childhoods. Grades reuse video 03/04 looks: 1962 Kodachrome, 1986 tape (1984), 2001 point-and-shoot
// (2002), 2017 teal-orange, 2026 crisp. Era change = the incoming shot crossfades in (ERA_XFADE) and its grade slides
// from the previous era's (eraGradeIn).
import type { GradeParams } from "../../engine/grade";
import type { GradeArg } from "../../engine/post";
import { ERA_GRADE as G3 } from "../gen03/eras";

export type Era7 = "e62" | "e86" | "e01" | "e17" | "e26";
export const ERA7_YEAR: Record<Era7, number> = { e62: 1962, e86: 1986, e01: 2001, e17: 2017, e26: 2026 };
export const ERA_GRADE: Record<Era7, GradeParams> = { e62: G3.e62, e86: G3.e84, e01: G3.e02, e17: G3.e17, e26: G3.e26 };
/** an era's first shot: grade slides from the previous era's over `dur` frames (the era "wave" under the crossfade) */
export const eraGradeIn = (era: Era7, prev: Era7 | null, f0: number, dur = 18) => (f: number): GradeArg => {
  if (!prev || f >= f0 + dur) return ERA_GRADE[era];
  const t = Math.max(0, Math.min(1, (f - f0) / dur));
  return { from: ERA_GRADE[prev], to: ERA_GRADE[era], t: t * t * (3 - 2 * t) };
};
export const ERA_XFADE = 9;
