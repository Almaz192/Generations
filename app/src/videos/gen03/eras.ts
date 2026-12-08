// Video 03: the five eras of one suburban street. Each era has a colour grade (put it on the shot as `grade`, the shot's
// `look` still picks the light rig + card light: "sunset", "golden", "night", "interior" ...) and a time of day.
// Era change = the incoming shot crossfades in (xfade 9) and its grade slides from the previous era's (eraGradeIn).
import type { GradeParams } from "../../engine/grade";
import type { GradeArg } from "../../engine/post";
import type { Era } from "./timeline";

const ID = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const curve = (d: number[]) => ID.map((v, i) => +(v + (d[i] ?? 0)).toFixed(4));

/** tint pairs are (Cb, Cr) zero-luma offsets: +Cb = blue, -Cb = yellow, +Cr = red, -Cr = green/cyan */
export const ERA_GRADE: Record<Era, GradeParams> = {
  // 1962 Kodachrome: warm film, slightly lifted blacks, rich reds and yellows, cream highlights
  e62: { ky: curve([0.04, 0.022, 0.006, 0.004, 0.006, -0.008, -0.03]), sat: [0.92, 1.12, 0.98], tintS: [-0.012, 0.014], tintM: [-0.014, 0.008], tintH: [-0.024, 0.006], vig: [0.26, 0.34] },
  // 1984 tape at dusk: VHS black level, soft contrast, warm orange mids (sodium), slightly faded highlights
  e84: { ky: curve([0.035, 0.016, -0.008, -0.004, 0.012, 0.0, -0.022]), sat: [0.94, 1.08, 0.94], tintS: [0.018, 0.004], tintM: [-0.016, 0.012], tintH: [-0.018, 0.008], vig: [0.3, 0.32] },
  // 2002 point-and-shoot digital: cool shadows, a little over-exposed (bright mids, clipped tops), punchy mids
  e02: { ky: curve([0, -0.004, 0.012, 0.035, 0.04, 0.02, 0]), sat: [0.96, 1.1, 0.9], tintS: [0.024, -0.008], tintM: [0.008, -0.004], tintH: [0.004, -0.002], vig: [0.14, 0.42] },
  // 2017 clean teal-orange: teal shadows, warm skin mids, orange highlights, deep-ish blacks
  e17: { ky: curve([0, -0.014, -0.02, 0.0, 0.02, 0.01, 0]), sat: [1.04, 1.1, 1.04], tintS: [0.03, -0.02], tintM: [-0.006, 0.006], tintH: [-0.018, 0.012], vig: [0.2, 0.38] },
  // 2026 crisp natural: almost neutral, clean contrast
  e26: { ky: curve([0, -0.006, -0.008, 0.006, 0.014, 0.006, 0]), sat: [1.0, 1.06, 1.02], tintS: [0.008, 0.0], tintM: [0, 0], tintH: [-0.004, 0.002], vig: [0.12, 0.44] },
};

/** grade of an era's first shot: slides from the previous era's grade to its own over `dur` frames from f0 (the era
 *  "wave" under the crossfade), then holds */
export const eraGradeIn = (era: Era, prev: Era | null, f0: number, dur = 18) => (f: number): GradeArg => {
  if (!prev || f >= f0 + dur) return ERA_GRADE[era];
  const t = Math.max(0, Math.min(1, (f - f0) / dur));
  return { from: ERA_GRADE[prev], to: ERA_GRADE[era], t: t * t * (3 - 2 * t) };
};

/** frames of the dissolve between eras */
export const ERA_XFADE = 9;

/** what each era looks like on the street (for the location builders; see shotlist.md) */
export const ERA_NOTES: Record<Era, string> = {
  e62: "1962, sunset: incandescent lamp under a round enamel shade on a wooden pole, finned sedan at the curb, picket fences, milk box",
  e84: "1984, dusk: orange low-pressure sodium cobra-head lamp (hums on), boxy station wagon with wood panels, BMX bikes, porch light",
  e02: "2002, evening: same sodium lamp, minivan, satellite dish on the roof, inside: CRT TV, console without logos, beanbags",
  e17: "2017, evening: one sodium + one LED head (mixed), crossover SUV, inside: couch, floor lamp, flat TV",
  e26: "2026, sunset: white LED lamp, electric crossover with a charger cable, doorbell camera, solar panels, cobwebbed bike",
};
