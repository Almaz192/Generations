// Video 08 / 1986 classroom (agent C): video 04's classroom box in its 1985 dress (era "e85": green chalkboard, orange
// chairs, beige computer on a cart), with OUR OWN tighter desk layout so a note can travel hand to hand along a row.
// World metres, y up, floor y = 0. The board is on the front wall (z = -4.2), the kids face -z; the camera for faces
// stands on the board side and looks +z, so screen-LEFT is world +x (the windows are on the screen-left).
//   row A (z -0.1): the NOTE ROW. Left -> right on screen: the girl, kid 1, kid 2, the boy (x 1.5 .. -0.6), + the rest.
import type { V3 } from "../../../../engine/camera";
import { DESK_SPEC, CLASS } from "../../../gen04/locations/school/layout";
import type { Seat } from "../../../gen04/locations/school/layout";

export const ERA86 = "e85" as const;
const S = DESK_SPEC[ERA86];

const seatOf = (i: number, row: number, col: number, x: number, z: number, rotY = 0): Seat => {
  const fx = -Math.sin(rotY), fz = -Math.cos(rotY), back = S.d / 2 + 0.03;
  const desk: V3 = [x, 0, z], card: V3 = [x - fx * back, 0, z - fz * back];
  const chair: V3 = [x - fx * (back + S.seatD / 2 - 0.02), 0, z - fz * (back + S.seatD / 2 - 0.02)];
  return { i, row, col, desk, rotY, top: [x, S.top, z], card, seat: [card[0], S.seatH, card[2]], chair };
};

/** rows front -> back; columns listed left -> right on screen (x descending); desks 0.62 wide at 0.68 m pitch */
const ROWS: { z: number; xs: number[] }[] = [
  { z: -0.1, xs: [2.72, 2.04, 1.36, 0.68, 0.0, -0.68, -1.36, -2.04, -2.72] },
  { z: 1.1, xs: [2.7, 2.02, 1.34, 0.66, -0.02, -0.7, -1.38, -2.06, -2.74] },
  { z: 2.3, xs: [2.74, 2.06, 1.38, 0.7, 0.02, -0.66, -1.34, -2.02, -2.7] },
  { z: 3.45, xs: [2.68, 2.0, 1.32, 0.64, -0.04, -0.72, -1.4, -2.08, -2.76] },
];
export const SEATS86: Seat[] = (() => {
  const out: Seat[] = [];
  let i = 0;
  ROWS.forEach((r, ri) => r.xs.forEach((x, ci) => {
    const j = (ri * 7 + ci * 3) % 5;
    out.push(seatOf(i++, ri, ci, x + (j - 2) * 0.012, r.z + ((j * 3) % 5 - 2) * 0.012, ((j * 2) % 5 - 2) * 0.015));
  }));
  return out;
})();
const at = (row: number, col: number) => SEATS86[row * 9 + col];

/** the note row: girl (col 2) -> kid 1 (col 3) -> kid 2 (col 4) -> the boy (col 5); she is the one at screen-left */
export const SEAT = { girl: at(0, 2), k1: at(0, 3), k2: at(0, 4), boy: at(0, 5) };
export const CHAIN = [SEAT.girl, SEAT.k1, SEAT.k2, SEAT.boy];

/** the teacher at the board (back turned) / at the front reading / next to the boy's desk (left of him on screen) */
export const TEACHER_BOARD: V3 = [0.5, 0, -3.55];
export const TEACHER_FRONT: V3 = [-0.1, 0, -2.45];
export const teacherAtBoy = (): V3 => [SEAT.boy.desk[0] + 0.55, 0, SEAT.boy.desk[2] + 0.05];
export const LIGHT = CLASS.light;
