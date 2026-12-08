// Video 05, the 1986 school library (agent B): dimensions, marks, light rig. World metres, y up, floor y = 0.
//
// ROOM: x -4.6 (left wall: reference shelves) .. 5.6 (RIGHT wall: windows, daylight), z -5.6 (BACK wall: the
//   "QUIET PLEASE" sign over the circulation desk) .. 3.0 (front wall, behind the usual cameras), ceiling 2.9 (lay-in
//   tiles + 2x4 troffers). Cameras stand on the +x / +z side and look toward -x / -z.
// CATALOG: a freestanding 2 m "wall" of 384 tiny oak drawers running along z (front face at x = CAT.face, facing +x;
//   4 sections, each 6 columns x (6 lower + 10 upper) rows, a work ledge between). One drawer (CAT.pull) slides out
//   toward +x at Gen X's waist height. Past the bank's far end (z < CAT.z0) the view opens to the circulation desk.
// STACKS: double-faced oak shelving units along z to the right (aisles between them); the "red set" (8 red volumes with
//   gold bands, volume 3 missing) on shelf S1's +x face at the s7 gap.
// TABLES: oak reading tables with green banker's lamps.
import type { V3 } from "../../../../engine/camera";

export const LIB = { x0: -4.6, x1: 5.6, z0: -5.6, z1: 3.0, h: 2.9, wt: 0.2 };

/** the card catalog wall */
export const CAT = {
  back: -1.88,               // cabinet back (x)
  face: -1.42,               // front plane of the drawer fronts (x)
  z0: -0.95, z1: 3.05,       // along z (4 sections of 1.0 m); past z0 the view opens to the desk
  sections: 4, cols: 6, lowRows: 6, upRows: 10,
  pitch: [0.15, 0.11] as [number, number],   // drawer pitch along z / y
  face0: [0.142, 0.1] as [number, number],    // drawer front size
  stile: 0.05,                                // section side stiles (each section = 6 x 0.15 + 2 x 0.05 = 1.0 m)
  plinth: 0.12, ledge: [0.78, 0.83] as [number, number], top: 1.96, cornice: 2.08,
  depth: 0.46,                                // drawer length (cards inside 0.40)
  /** the pulled drawer: section, column (along +z), upper / lower bank, row (0 = the lowest row of that bank): the top
   *  lower row, so the card tops sit at Gen X's hands (catalogFlip anchor ~0.79 m) */
  pull: { s: 0, c: 3, up: false, r: 5 },
};
/** y of the bottom of a drawer row: lower rows 0..5, upper rows 0..9 */
export const rowY = (upper: boolean, r: number) => (upper ? CAT.ledge[1] + 0.01 : CAT.plinth) + r * CAT.pitch[1];
/** centre (z) of a drawer column in a section */
export const colZ = (s: number, c: number) => CAT.z0 + s * 1.0 + CAT.stile + (c + 0.5) * CAT.pitch[0];
/** the pulled drawer: centre of its front face when shut (x = face) */
export const PULL_FRONT: V3 = [CAT.face, rowY(CAT.pull.up, CAT.pull.r) + CAT.pitch[1] / 2, colZ(CAT.pull.s, CAT.pull.c)];

/** stacks: double-faced units (centre x, z range); S1 holds the red set */
export const STACKS = [
  { id: "S1", x: 1.6, z0: -2.05, z1: 1.55, h: 1.82 },
  { id: "S2", x: 3.3, z0: -2.05, z1: 1.55, h: 1.82 },
  { id: "S3", x: 4.95, z0: -2.05, z1: 0.65, h: 1.82 },
];
export const SHELF = { depth: 0.48, unit: 0.9, levels: [0.1, 0.42, 0.74, 1.06, 1.38], top: 1.82 };
/** the red set on S1's +x face: shelf level index, first volume z (spines run along -z), volume thickness */
export const RED_SET = { level: 3, z: 0.42, thick: 0.052, n: 8, missing: 2 };
/** where the missing volume stood (centre of the gap, at mid book height) */
export const GAP: V3 = [STACKS[0].x + SHELF.depth / 2 - 0.08, SHELF.levels[RED_SET.level] + 0.13, RED_SET.z - (RED_SET.missing + 0.5) * RED_SET.thick];

/** reading tables (centre on the floor, long axis along x unless rotY) */
export const TABLES = [
  { pos: [-2.15, 0, -1.85] as V3, rotY: Math.PI / 2 },  // past the catalog's end (s6 background, between Gen X and the desk)
  { pos: [3.25, 0, -4.35] as V3, rotY: 0 },             // beyond the cross aisle (s7 background)
  { pos: [4.55, 0, 1.95] as V3, rotY: Math.PI / 2 },    // by the front windows (clear of the s6 crane)
];
/** circulation desk: a counter along z in front of the left wall's reference shelves, facing +x (seen past the
 *  catalog's far end in s6); the QUIET PLEASE sign on the left wall above it */
export const DESK = { pos: [-3.55, 0, -3.45] as V3, len: 2.0, depth: 0.7, h: 1.0, rotY: Math.PI / 2 };
export const SIGN = { pos: [LIB.x0 + 0.03, 2.2, -4.1] as V3, rotY: Math.PI / 2 };

/** marks (soles) */
export const L86 = {
  genX: [-0.96, 0, -0.66] as V3,             // s6: at the catalog, the pulled drawer at her screen-left (+z): her drawn cards (catalogFlip anchor) land on its divide
  librarian: [-4.05, 0, -3.35] as V3,         // s6 background: behind the circulation desk, under the QUIET PLEASE sign
  cart: [-0.55, 0, -1.75] as V3,             // a book cart past the catalog's far end
  /** s7: in the aisle between S1 and S2, a step past the gap */
  genX7: [2.12, 0, -0.68] as V3,
  /** s7: the other kid strolls along the cross aisle (z ~ -2.8): from behind S1's end, behind Gen X, out to her right, hugging the red volume */
  walker: { from: [1.6, 0, -2.8] as V3, to: [2.9, 0, -2.75] as V3 },   // starts hidden behind S1's end
  light: { kid: { gain: 1.0, tint: "#fff3e2" }, far: { gain: 0.95, tint: "#fbeedd" } },
};

/** light rig: daylight from the right-wall windows + the troffers' fill */
export const LIB_RIG = { look: "interior" as const, keyColor: "#fff1dc", sunWorld: [1, 0.55, 0.3] as V3, keyI: 1.7, fillI: 1.0, sky: "#f6efe2", ground: "#8a7462", target: [-0.2, 0.8, -1.2] as V3, shadowSize: 8, background: false, envI: 0.5 };
