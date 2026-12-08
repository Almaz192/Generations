// Video 04 school interiors: dimensions, marks and light rigs. World metres, y up, floor y = 0.
//
// CLASSROOM ("one classroom, six eras": the same box re-dressed): x -4.6 .. 4.6, z -4.2 (FRONT wall: the board) ..
//   4.2 (BACK wall: cubbies / coat hooks), ceiling 2.95. Windows on the RIGHT wall (x = +4.6, daylight from there),
//   the door on the LEFT wall near the front (x = -4.6, z -3.55 .. -2.65). The teacher's desk stands in front of the
//   board's right half; the students' desks face the board (-z). The usual camera for faces stands on the board side
//   looking +z (the kids, the back wall behind them); over-the-desks views look -z toward the board.
// BATHROOM 1999: x -3 .. 3, z -2 (sink wall) .. 2.4, ceiling 2.7; sinks + mirror strip on the back wall, three stalls
//   on the right, urinals on the left, a frosted window high on the left wall.
// HALLWAY 2007: x -1.8 .. 1.8, z -34 (far end: exit doors, daylight) .. 6, ceiling 2.9; lockers both sides.
// CAFETERIA 2026: x -7 .. 7, z -6 (serving line) .. 6, ceiling 3.4; windows on the left wall (x = -7), vending on the
//   right wall, 3 x 3 long tables (long axis x).
//
// Card marks are soles (ground contact) for <Card> / <Crowd> people. Seated kids: `card` = where a seated card stands
// (sitSeat extras: soles there; SeatedCard: pass `seat`, which is the chair's FRONT EDGE at seat height, so the chair
// stays behind the card plane and the desk in front of it). Card light: { gain, tint } per location.
import type { V3 } from "../../../../engine/camera";
import type { Era4 } from "../../eras";

// ================================================================ classroom
export const CLS = {
  x0: -4.6, x1: 4.6, z0: -4.2, z1: 4.2, h: 2.95, wt: 0.2,
  /** windows in the right wall (x1): centres along z, glass width, sill / head heights */
  win: { zs: [-2.85, -0.95, 0.95, 2.85], w: 1.42, y0: 0.94, y1: 2.5 },
  /** door in the left wall (x0) */
  door: { z0: -3.55, z1: -2.65, h: 2.13 },
  /** the board on the front wall (z0): centre x, centre y, size */
  board: { x: -0.4, y: 1.5, w: 3.9, h: 1.22 },
};
export type ClassEra = Era4;

/** THE teacher's desk (built by the drawer agent as its own component): soles-level centre, facing, size. At rotY 0 the
 *  desk's FRONT (modesty panel) faces +z (the class) and the teacher sits on the -z side, where the drawer pulls out
 *  (toward -z). `chair` = where the teacher's chair / the teacher stands behind it. */
export const TEACHER_DESK = { pos: [1.6, 0, -2.85] as V3, rotY: 0, size: [1.52, 0.76, 0.76] as V3, chair: [1.6, 0, -3.55] as V3, drawerDir: [0, 0, -1] as V3 };

/** student desk + chair kit per era (desk top height, desk footprint, chair seat height / depth) */
export const DESK_SPEC: Record<ClassEra, { top: number; w: number; d: number; seatH: number; seatD: number }> = {
  e68: { top: 0.7, w: 0.6, d: 0.46, seatH: 0.4, seatD: 0.34 },
  e85: { top: 0.68, w: 0.62, d: 0.46, seatH: 0.39, seatD: 0.36 },
  e99: { top: 0.68, w: 0.62, d: 0.46, seatH: 0.39, seatD: 0.36 },
  e07: { top: 0.68, w: 0.62, d: 0.46, seatH: 0.39, seatD: 0.36 },
  e17: { top: 0.7, w: 0.62, d: 0.5, seatH: 0.4, seatD: 0.36 },
  e26: { top: 0.72, w: 0.66, d: 0.48, seatH: 0.42, seatD: 0.38 },
};

/** one seat: the desk (centre on the floor + the direction the sitter faces), the chair, the seated card spot */
export type Seat = {
  i: number; row: number; col: number;
  desk: V3;            // desk centre on the floor
  rotY: number;        // the sitter faces -z rotated by rotY (0 = toward the board)
  top: V3;             // centre of the desk top (props: books, papers, laptops, spinners)
  card: V3;            // soles of a seated card (sitSeat extras), just behind the desk's back edge
  seat: V3;            // the chair's front edge at seat height (SeatedCard seat)
  chair: V3;           // chair centre on the floor
  hero?: boolean;
};
const ROWS_X = [-3.05, -1.55, -0.05, 1.45, 2.95];
const ROWS_Z = [-1.2, 0.1, 1.4, 2.7];
/** desk index of the hero's desk in the rows layout (front row, in front of the teacher's desk) */
export const HERO_ROWS = { row: 0, col: 3 };

const seatOf = (era: ClassEra, i: number, row: number, col: number, desk: V3, rotY: number, hero = false): Seat => {
  const s = DESK_SPEC[era], fx = -Math.sin(rotY), fz = -Math.cos(rotY);          // facing direction of the sitter
  const back = s.d / 2 + 0.03;                                                     // card plane just behind the desk's back edge
  const card: V3 = [desk[0] - fx * back, 0, desk[2] - fz * back];
  const chair: V3 = [desk[0] - fx * (back + s.seatD / 2 - 0.02), 0, desk[2] - fz * (back + s.seatD / 2 - 0.02)];
  return { i, row, col, desk, rotY, top: [desk[0], s.top, desk[2]], card, seat: [card[0], s.seatH, card[2]], chair, hero };
};

/** every student seat of the era's layout: rows of single desks (e68 e85 e99 e07 e26: 5 x 4 = 20) or pods of four (e17:
 *  6 pods = 24, two desks face two). Seat 0 .. n-1, row 0 = the front. The hero seat has `hero: true`. */
export function classSeats(era: ClassEra): Seat[] {
  const out: Seat[] = [];
  if (era === "e17") {
    // pods: 3 across x 2 deep, each two desks facing two (sitters face +-x), the hero pod front-right
    const PX = [-2.75, 0.0, 2.6], PZ = [-0.75, 1.95];
    let i = 0;
    PZ.forEach((pz, r) => PX.forEach((px, c) => {
      for (const [dx, dz, rot] of [[-0.25, -0.31, -Math.PI / 2], [-0.25, 0.31, -Math.PI / 2], [0.25, -0.31, Math.PI / 2], [0.25, 0.31, Math.PI / 2]] as [number, number, number][]) {
        out.push(seatOf(era, i, r, c * 2 + (dx > 0 ? 1 : 0), [px + dx, 0, pz + dz], rot, r === 0 && c === 2 && dx < 0 && dz < 0));
        i++;
      }
    }));
    return out;
  }
  let i = 0;
  ROWS_Z.forEach((z, r) => ROWS_X.forEach((x, c) => {
    const j = (r * 7 + c * 3) % 5, jx = (j - 2) * 0.025, jz = ((j * 3) % 5 - 2) * 0.02, rot = ((j * 2) % 5 - 2) * 0.02;
    const hero = r === HERO_ROWS.row && c === HERO_ROWS.col;
    out.push(seatOf(era, i++, r, c, hero ? [x, 0, z] : [x + jx, 0, z + jz], hero ? 0 : rot, hero));
  }));
  return out;
}
export const heroSeat = (era: ClassEra) => classSeats(era).find((s) => s.hero)!;

/** classroom marks shared by all eras (soles unless noted) */
export const CLASS = {
  teacherDesk: TEACHER_DESK,
  /** teacher at the board (writing / facing the class) */
  teacherBoard: [-0.9, 0, -3.55] as V3,
  /** teacher standing at the hero desk: at its right end, level with it (sweeps the desk top, snaps the binder shut,
   *  takes the watch); a front-left camera (s07wide / s09 / s16c) shows both faces side by side. Row eras only. */
  teacherAtHero: (era: ClassEra): V3 => { const s = heroSeat(era); return [s.desk[0] + 0.55, 0, s.desk[2] + 0.05]; },
  /** teacher behind-right of the hero (the ruler at his collar, 1968) */
  teacherBehindHero: (era: ClassEra): V3 => { const s = heroSeat(era); return [s.card[0] + 0.5, 0, s.card[2] + 0.42]; },
  /** door (bottom centre of the opening, on the left wall) and a spot just inside it */
  door: [-4.6, 0, -3.1] as V3,
  inDoor: [-3.95, 0, -3.0] as V3,
  /** 2026: the hanging phone-pouch caddy on the left wall beside the door (centre of the pockets panel), the kids' line
   *  toward it (first = at the caddy) and the teacher next to it */
  caddy: [-4.58, 1.3, -1.85] as V3,
  line: [[-4.0, 0, -1.75], [-3.95, 0, -1.05], [-3.88, 0, -0.35], [-3.92, 0, 0.35], [-3.85, 0, 1.05], [-3.9, 0, 1.75]] as V3[],
  teacherCaddy: [-4.05, 0, -2.55] as V3,
  /** 2017: the HELPS YOU FOCUS box on the hero pod (desk top point) */
  focusBox: (): V3 => { const s = heroSeat("e17"); return [s.top[0] + 0.08, s.top[1], s.top[2] + 0.06]; },
  light: { kids: { gain: 0.98, tint: "#fff4e6" }, window: { gain: 1.02, tint: "#fff6ea" }, teacher: { gain: 0.98, tint: "#fff2e2" } },
};

// ================================================================ bathroom 1999
export const BATH = {
  x0: -3, x1: 3, z0: -2, z1: 2.4, h: 2.7,
  sinks: [-2.25, -1.3, -0.35, 0.6] as number[],     // sink centres along the back wall (x)
  rimY: 0.8,
  mirror: { x0: -2.75, x1: 1.1, y0: 1.05, y1: 1.85 },
  stalls: { x: 1.55, zs: [-2, -1.1, -0.2, 0.7] },    // stall fronts at x = 1.55 (doors face -x), partitions at zs
  urinals: [0.15, 0.95, 1.75] as number[],          // on the left wall (x0), z centres
  /** 8 boys crowded at the sinks (backs to the basins), front-to-back mix, the hero trader in front of them centre */
  boys: [[-2.35, 0, -1.42], [-1.62, 0, -1.3], [-0.92, 0, -1.48], [-0.2, 0, -1.34], [0.5, 0, -1.45], [-1.3, 0, -0.72], [-2.05, 0, -0.8], [-2.62, 0, -0.95]] as V3[],
  trader: [-0.62, 0, -0.62] as V3,
  /** hero on a step-stool? no: standing; card light */
  light: { boys: { gain: 0.96, tint: "#f2fff6" } },
};

// ================================================================ hallway 2007
export const HALL = {
  x0: -1.8, x1: 1.8, z0: -34, z1: 6, h: 2.9, lockerD: 0.38,
  /** classroom door recesses (side, z centre) */
  doors: [[-1, -5.2], [1, -12.4], [-1, -21.4], [1, -27.2]] as [number, number][],
  /** the girl's glide toward the lens (soles), start -> end; she passes the teacher at about t 0.45 */
  glide: [[0.32, 0, -17.5], [0.22, 0, -11.5], [0.12, 0, -6.0], [0.08, 0, -2.2]] as V3[],
  /** the shocked teacher: stepped out from the left lockers; the girl passes him at t ~0.3, then he stays in the
   *  background behind her (in a 9:16 frame the hall is ~1 m wide at 3 m, so side-by-side would not fit) */
  teacher: [-0.78, 0, -12.6] as V3,
  /** teens at the lockers in the background (soles) */
  extras: [[1.15, 0, -14.6], [1.18, 0, -15.3], [-1.12, 0, -18.2], [1.1, 0, -22.4], [-1.15, 0, -24.6], [-1.08, 0, -25.3], [0.4, 0, -28.5], [1.14, 0, -6.6]] as V3[],
  light: { girl: { gain: 1.0, tint: "#fffaf0" } },
};
/** the glide path at t 0..1 (piecewise linear through HALL.glide) */
export const glideAt = (t: number): V3 => {
  const P = HALL.glide, u = Math.max(0, Math.min(1, t)) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), k = u - i;
  return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, 0, P[i][2] + (P[i + 1][2] - P[i][2]) * k];
};

// ================================================================ cafeteria 2026
export const CAFE = {
  x0: -7, x1: 7, z0: -6, z1: 6, h: 3.4,
  tables: { xs: [-4.1, 0, 4.1], zs: [-2.5, 0.6, 3.7], len: 2.9, w: 0.76, top: 0.7, seatH: 0.42 },
  /** seat x offsets along a table, the sitter z offset from the table centre (far side = -z faces +z) */
  seatXs: [-1.05, -0.35, 0.35, 1.05] as number[], seatZ: 0.6,
  /** the hero table */
  hero: { x: 0, z: 0.6 },
  light: { kids: { gain: 1.0, tint: "#fff8ee" } },
};
/** the 8 seats of a cafeteria table: 0..3 far side (z - seatZ, facing +z = the lens side), 4..7 near side. Alpha =
 *  seat 1 (far side, middle-left), his neighbour = seat 2. `card` = soles for sitSeat cards, `seat` = stool front edge. */
export function cafeSeats(tx = CAFE.hero.x, tz = CAFE.hero.z) {
  const e = CAFE.tables.w / 2 + 0.04;   // card plane just outside the table edge; the stool centre 0.17 m further out
  return [-1, 1].flatMap((side) => CAFE.seatXs.map((dx, k) => ({
    i: (side < 0 ? 0 : 4) + k, side,
    card: [tx + dx, 0, tz + side * e] as V3, seat: [tx + dx, CAFE.tables.seatH, tz + side * e] as V3,
    stool: [tx + dx, 0, tz + side * (e + 0.17)] as V3, tray: [tx + dx, CAFE.tables.top, tz + side * 0.19] as V3,
  })));
}
export const CAFE_HERO = { alpha: 1, neighbour: 2 };

// ================================================================ light rigs (daylight key from the windows + fill)
export const SCHOOL_RIGS = {
  class: { look: "interior" as const, keyColor: "#fff0d8", sunWorld: [1, 0.62, 0.22] as V3, keyI: 2.4, fillI: 1.05, sky: "#f4efe8", ground: "#9a8a74", target: [0.5, 0.6, 0] as V3, shadowSize: 6.5, background: false, envI: 0.55 },
  bath: { look: "interior" as const, keyColor: "#f4f8ff", sunWorld: [-1, 0.75, 0.35] as V3, keyI: 1.2, fillI: 1.1, sky: "#eef6f0", ground: "#8a9a90", target: [-1, 0.8, -0.8] as V3, shadowSize: 4.5, background: false, envI: 0.6 },
  hall: { look: "interior" as const, keyColor: "#fff4e4", sunWorld: [0.25, 0.55, -1] as V3, keyI: 1.1, fillI: 1.15, sky: "#f6f1e8", ground: "#a49680", target: [0, 0.8, -10] as V3, shadowSize: 9, background: false, envI: 0.75 },
  cafe: { look: "interior" as const, keyColor: "#fff2dc", sunWorld: [-1, 0.6, 0.3] as V3, keyI: 2.3, fillI: 1.1, sky: "#f6f2ea", ground: "#a2927c", target: [0, 0.6, 0.6] as V3, shadowSize: 8, background: false, envI: 0.6 },
};
