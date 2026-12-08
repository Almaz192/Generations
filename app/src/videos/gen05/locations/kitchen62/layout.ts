// Video 05, the 1962 kitchen (agent A): dimensions, marks and the light rig. World metres, y up, floor y = 0.
//
// LOCAL FRAME (the dollhouse contract): the room is centred on the origin, floor at y = 0, its open / camera side toward
// +z. Room x -2.6 .. 2.6, z -2.2 (BACK wall) .. 2.2 (FRONT wall, left out with `lite`), ceiling 2.5.
//   back wall z = -2.2: doorway x -2.2 .. -1.35 (to a warm-lit hall: Dad appears there), the encyclopedia wall shelf
//   x -1.15 .. 0.15 (behind the boy), the window x 0.35 .. 1.55 over the sink (café curtains, late-afternoon sun),
//   enamel counters x 0.05 .. 1.85, the pink fridge in the right corner, the wall clock above the shelf.
//   The formica table stands in the middle; the boy sits on its far (-z) side facing +z (the camera side).
// Seated extras (video 04 contract): card `pos` = the SOLES, `extraAnchors(id, pose).pts.desk` = the table top under the
// hands. The boy is a kid at an adult table, so his soles float (feet dangling off a cushion on the chair).
import type { V3 } from "../../../../engine/camera";

export const S62 = {
  x0: -2.6, x1: 2.6, z0: -2.2, z1: 2.2, h: 2.5, wt: 0.12,
  door: { x0: -2.2, x1: -1.35, h: 2.05 },
  win: { x0: 0.35, x1: 1.55, y0: 0.98, y1: 2.05 },
};

/** the formica table: centre on the floor, size (x along the front, z deep), top height */
export const TABLE = { pos: [-0.45, 0, -0.85] as V3, w: 1.15, d: 0.76, top: 0.76 };
/** table top surface y (+ the 3 mm formica) */
export const TOP_Y = TABLE.top + 0.003;
/** the boy's card plane: just behind the table's far edge (x = table centre) */
export const BOY_Z = TABLE.pos[2] - TABLE.d / 2 - 0.035;
/** metres per design unit of an extra at natural size (engine cast MPU) */
export const MPU = 0.0046;
/** the boy's card soles for a seated pose whose desk anchor is at cell y `deskY` (scale 1): the anchor on the table top */
export const boySoles = (deskY: number, scale = 1, x = TABLE.pos[0]): V3 => [x, TOP_Y - (500 - deskY) * MPU * scale, BOY_Z];

/** marks (soles unless noted) */
export const K62 = {
  table: TABLE,
  /** his chair (behind the card plane), seat height of the chair itself + the cushion that lifts him */
  chair: [TABLE.pos[0], 0, BOY_Z - 0.2] as V3, chairSeat: 0.46, cushion: 0.09,
  /** the open encyclopedia volume on the table (centre of the spine, at the table top), screen-left of him */
  book: [TABLE.pos[0] - 0.26, TOP_Y, TABLE.pos[2] - 0.12] as V3,
  /** the notebook he copies into / the arithmetic worksheet (centre, on the table top), in front of him, screen-right */
  notebook: [TABLE.pos[0] + 0.12, TOP_Y, TABLE.pos[2] - 0.14] as V3,
  worksheet: [TABLE.pos[0] + 0.06, TOP_Y, TABLE.pos[2] - 0.14] as V3,
  /** where the eraser crumbs pile up (beside the worksheet, toward the lens) */
  crumbs: [TABLE.pos[0] + 0.3, TOP_Y, TABLE.pos[2] + 0.04] as V3,
  /** Dad in the doorway (soles), and the hall spot he steps in from (hidden behind the back wall) */
  dad: [-1.775, 0, -2.27] as V3,
  dadFrom: [-1.0, 0, -2.42] as V3,
  /** the encyclopedia shelf (wall shelf unit on the back wall): left / right x, the two shelf boards' top y */
  shelf: { x0: -1.15, x1: 0.15, ys: [1.3, 1.62], depth: 0.2 },
  /** centre of the row of 20 volumes on the upper board (for cameras) */
  volumes: [-0.5, 1.73, -2.1] as V3,
  clock: [-0.5, 2.14, -2.19] as V3,
  fridge: [2.12, 0, -1.82] as V3,
  toaster: [1.43, 0.92, -1.98] as V3,
  window: [0.95, 1.5, -2.2] as V3,
  /** card light per mark: the ceiling fixture + the warm window (Kodachrome afternoon) */
  light: { boy: { gain: 0.98, tint: "#fff2e0" }, dad: { gain: 0.9, tint: "#ffe8cc" } },
};

/** the light rig: the frosted ceiling fixture above the table is the key (from above, a little in front of the boy),
 *  warm fill, the late-afternoon window glow from behind */
export const RIG62 = {
  look: "interior" as const, keyColor: "#fff0da", sunWorld: [0.3, 1, 0.55] as V3, keyI: 1.25, fillI: 1.0, sky: "#fff3df",
  ground: "#8a7660", target: [-0.45, 0.8, -0.9] as V3, shadowSize: 3.6, background: false, envI: 0.5,
};
