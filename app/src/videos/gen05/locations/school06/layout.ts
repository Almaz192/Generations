// Video 05, 2006 school (agent C): the computer lab's dimensions, stations, marks and light rig. World metres, y up.
//
// LAB06 LOCAL FRAME (the dollhouse contract): centred on the origin, floor y = 0, the open / camera side toward +z.
//   x -3.2 .. 3.2, z -2.8 (BACK wall: the COMPUTER LAB RULES poster) .. 2.8 (FRONT wall, only with `front`), ceiling 2.8.
//   SMALL AND SCARCE (owner fix, draft 1): only FIVE computers for the whole school. Two short lab tables (long axis x):
//   the front one at z 1.4 (x -1.3..2.6, three stations at x -0.65 0.65 1.95; the hero is the right one) and one behind
//   it at z 0.0 (x 0.0..2.6, two stations at x 0.65 1.95). The kids sit on the -z side of each table FACING +z (the
//   camera side): a beige CRT in front of each of them (its screen toward the kid, its bulky back toward the camera),
//   the tower on the table at the kid's left (+x), keyboard, mouse at the kid's right (-x) on a pad. The rest of the room
//   is NOT computers: the lab aide's desk with the sign-up clipboard at the front-left (AIDE), a low shelf of binders /
//   software boxes and a globe along the back-left wall under the "15 MIN PER STUDENT" sign, the open floor behind the
//   tables where the waiting kids stand (WAITING). The laser printer stands on a cart at the hero's left elbow. The door
//   to the hall is in the left wall near the front.
// Seated extras (video 04 contract): card `pos` = the SOLES on the floor; the pose's desk anchor (extraAnchors pts.desk)
// should sit on the table top (TOP). `stationSoles(st, deskY)` lifts / sinks the soles so the anchor lands on TOP.
import type { V3 } from "../../../../engine/camera";

export const LAB = {
  x0: -3.2, x1: 3.2, z0: -2.8, z1: 2.8, h: 2.8, wt: 0.2,
  /** the two short lab tables: centre z, x extent */
  tables: [{ z: 1.4, x0: -1.3, x1: 2.6 }, { z: 0.0, x0: 0.0, x1: 2.6 }],
  /** table depth */
  tableD: 0.75,
  door: { z: 1.95, w: 0.92, h: 2.13 },
};
/** table top surface height (the video 04 school-desk height, so seated kid poses fit) */
export const TOP = 0.68;
export const SEAT_H = 0.39;
/** metres per design unit of an extra at natural size (engine cast MPU) */
export const MPU = 0.0046;

export type Station = {
  i: number; row: number; col: number;   // i = a stable id (not the array index)
  x: number; tz: number;     // station centre x, its table's centre z
  card: V3;                  // soles of the seated kid (card plane just behind the table's user edge)
  chair: V3;                 // chair centre on the floor
  monitor: V3;               // monitor foot centre on the table top
  screen: V3;                // centre of the glass (the screen faces -z, toward the kid)
  keyboard: V3; mouse: V3;   // on the table top
  hero: boolean;
};
/** the hero's station: the front table's right station (x 1.95, z 1.4): kidMill's chair; the printer cart is right
 *  beside it */
export const HERO = { row: 0, col: 3 };
const SCREEN_Y = TOP + 0.04 + 0.17;
/** the five stations: [x, table (row), col, id]. col / id keep the numbers these spots had in the old 3x4 grid (draft
 *  1), so the kept stations keep their monitor shade, screen picture and kid */
const SPOTS: [number, number, number, number][] = [[-0.65, 0, 1, 1], [0.65, 0, 2, 2], [1.95, 0, 3, 3], [0.65, 1, 2, 6], [1.95, 1, 3, 7]];

export const STATIONS: Station[] = SPOTS.map(([x, row, col, i]) => {
  const tz = LAB.tables[row].z;
  const card: V3 = [x, 0, tz - LAB.tableD / 2 - 0.035], mz = tz + 0.07;
  return {
    i, row, col, x, tz, card, chair: [x, 0, card[2] - 0.2], monitor: [x, TOP, mz], screen: [x, SCREEN_Y, mz - 0.1195],
    keyboard: [x - 0.02, TOP, tz - 0.22], mouse: [x - 0.31, TOP, tz - 0.22], hero: row === HERO.row && col === HERO.col,
  };
});
export const HERO_ST = STATIONS.find((s) => s.hero)!;
/** soles for a seated pose whose desk anchor is at cell y `deskY` so the hands rest on TOP (feet hide behind the
 *  modesty panel, so a few cm up or down never shows) */
export const stationSoles = (st: Station, deskY?: number, scale = 1): V3 => (deskY === undefined ? st.card : [st.card[0], TOP - (500 - deskY) * MPU * scale, st.card[2]]);

/** the printer cart right at the hero's left elbow (beside his chair, past the table end; soles-level centre) and the
 *  printer on it (local front = +z, turned to the front-right, so from the front-left camera the pages slide out
 *  sideways across the frame instead of straight at the lens) */
export const PRINTER = { cart: [2.52, 0, 0.6] as V3, top: 0.75, rotY: 0.6 };
/** kids waiting for a free computer (soles): one by the printer, the rest standing on the open floor behind the back
 *  table (where the third row of computers was in draft 1). Placed for the s8b / s9b frames (no face on a frame edge
 *  at their start / end, nobody peeking out behind his head in s9b); the last one is only for wider views */
export const WAITING: V3[] = [[2.96, 0, 0.18], [2.2, 0, -1.0], [2.62, 0, -2.15], [1.75, 0, -1.7], [0.6, 0, -1.05]];
/** the lab aide's desk (front-left, user side -z, facing +z): centre on the floor, top height */
export const AIDE = { desk: [-2.15, 0, 0.5] as V3, w: 1.15, d: 0.6, top: 0.74 };
/** the low shelf along the back-left wall (binders, software boxes, a globe): centre x, width, height, depth */
export const BACK_SHELF = { x: -1.75, w: 1.7, h: 0.95, d: 0.36 };

/** the lab's light: the key from the ceiling troffers, cool fill from the screens */
export const LAB_RIG = { look: "interior" as const, keyColor: "#f8f6f0", sunWorld: [0.3, 1, 0.55] as V3, keyI: 1.5, fillI: 1.1, sky: "#eef0f2", ground: "#8a8c92", target: [0.6, 0.7, 0.4] as V3, shadowSize: 5, background: false, envI: 0.55 };
/** card light for kids in the lab (cool screen spill on top of the troffers) */
export const LAB_LIGHT = { gain: 1.0, tint: "#f2f4ff" };
