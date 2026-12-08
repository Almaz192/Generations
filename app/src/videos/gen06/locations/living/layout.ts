// Video 06 living room (agent A): ONE room box, five Christmases (1962 / 1981 / 1998 / 2015 / 2026). World metres,
// y up, floor y = 0, room centred on the origin, the open front toward +z (the front wall only with `front`).
//
//   room x -2.8 .. 2.8, z -2.4 (BACK wall) .. 2.4 (FRONT wall), ceiling 2.5
//   back wall: the fireplace in the middle (brick surround x -0.85 .. 0.85, mantel shelf top y 1.22, front z -2.13),
//              the era TV in the back-LEFT corner (angled toward the room), the tree in the back-RIGHT corner with the
//              gifts under it, a window behind / right of the tree (x 1.85 .. 2.65)
//   right side: the sofa against the right wall facing -x (seats along z), an end table + lamp at its front end
//   middle: the rug, the coffee table (a kid writes at its far / -z side, facing the camera)
//   front-left: the armchair (a foreground piece for cameras near the TV), a floor lamp
// Cards: `pos` = soles. Cards always face the camera; poses carry the gaze.
import type { V3 } from "../../../../engine/camera";
import type { Era6 } from "../../eras";

export const ROOM = { x0: -2.8, x1: 2.8, z0: -2.4, z1: 2.4, h: 2.5, wt: 0.12, win: { x0: 1.92, x1: 2.54, y0: 0.85, y1: 2.1 } };
export type Tod = "eve" | "morning";

/** fireplace: brick surround on the back wall */
export const FIRE = { x: 0, w: 1.7, h: 1.15, d: 0.24, open: { w: 0.8, h: 0.68 }, hearth: { w: 1.9, d: 0.46, h: 0.06 }, mantel: { w: 1.96, d: 0.31, t: 0.07, y: 1.22 } };
export const MANTEL_Y = FIRE.mantel.y;                         // top of the mantel shelf
export const MANTEL_FRONT = ROOM.z0 + FIRE.mantel.d;           // front edge z of the shelf
/** the tree (trunk foot) and its size */
export const TREE = { pos: [1.42, 0, -1.68] as V3, h: 2.12, r: 0.7 };
/** the coffee table centre on the floor + its top height */
export const COFFEE = { pos: [0.05, 0, 0.42] as V3, w: 1.1, d: 0.56, top: 0.43 };
/** the sofa: back against the right wall, facing -x; centre of the seat run */
export const SOFA = { pos: [2.33, 0, 0.55] as V3, len: 2.1, seatY: 0.47, frontX: 1.88 };

/** TV per era: foot centre on the floor, rotY (0 = screen faces +z), screen centre height + glass size */
export type TvSpec = { pos: V3; rotY: number; screenY: number; sw: number; sh: number; standTop: number };
const TV_ROT = 0.62, TV_POS: V3 = [-1.9, 0, -1.62]; // back-left corner, turned toward the room centre
export const TVS: Record<Era6, TvSpec> = {
  e62: { pos: TV_POS, rotY: TV_ROT, screenY: 0.72, sw: 0.5, sh: 0.38, standTop: 0 },
  e81: { pos: TV_POS, rotY: TV_ROT, screenY: 0.56, sw: 0.52, sh: 0.39, standTop: 0 },
  e98: { pos: TV_POS, rotY: TV_ROT, screenY: 0.965, sw: 0.56, sh: 0.42, standTop: 0.6 },
  e15: { pos: TV_POS, rotY: TV_ROT, screenY: 0.93, sw: 1.1, sh: 0.62, standTop: 0.5 },
  e26: { pos: TV_POS, rotY: TV_ROT, screenY: 0.92, sw: 1.42, sh: 0.8, standTop: 0.42 },
};
/** local z of the glass (in front of the foot centre) per era */
export const TV_GLASS_Z: Record<Era6, number> = { e62: 0.242, e81: 0.262, e98: 0.262, e15: 0.032, e26: 0.024 };
/** world centre of the TV glass (a hair in front of it) and its outward normal */
export function tvScreen(era: Era6): { center: V3; normal: V3; rotY: number; w: number; h: number } {
  const t = TVS[era], s = Math.sin(t.rotY), c = Math.cos(t.rotY), fz = TV_GLASS_Z[era] + 0.004;
  return { center: [t.pos[0] + s * fz, t.screenY, t.pos[2] + c * fz], normal: [s, 0, c], rotY: t.rotY, w: t.sw, h: t.sh };
}

/** named marks (soles / points) for cards and cameras. All in world metres. */
export const LIVING_MARKS = {
  room: ROOM,
  /** a kid sitting / kneeling on the rug by the tree (opening gifts), facing the camera from +z */
  rugTree: [0.82, 0, -0.95] as V3,
  /** a kid on the rug in front of the TV (cross-legged, looking at it) */
  rugTv: [-0.95, 0, -0.55] as V3,
  /** middle of the rug (riding / standing) */
  rug: [0.1, 0, -0.2] as V3,
  /** the sofa seats (seat-surface points for SeatedCard / seated extras), from the back (-z) to the front (+z) */
  sofaSeats: [[2.0, 0.47, -0.05], [2.0, 0.47, 0.55], [2.0, 0.47, 1.15]] as V3[],
  sofa: SOFA,
  /** coffee table: centre of the top, and the spot behind it (far / -z side) where a kid writes facing +z */
  coffee: [COFFEE.pos[0], COFFEE.top, COFFEE.pos[2]] as V3,
  coffeeWriter: [COFFEE.pos[0], 0, COFFEE.pos[2] - COFFEE.d / 2 - 0.04] as V3,
  coffeeTop: COFFEE.top,
  /** mantel: centre of the shelf top; the cookie plate + milk + the potato-face (left of centre) */
  mantel: [FIRE.x, MANTEL_Y, ROOM.z0 + FIRE.mantel.d / 2] as V3,
  cookies: [FIRE.x - 0.42, MANTEL_Y, ROOM.z0 + 0.15] as V3,
  potato: [FIRE.x - 0.16, MANTEL_Y, ROOM.z0 + 0.2] as V3,
  fireplace: [FIRE.x, 0.35, ROOM.z0 + 0.1] as V3,
  /** the tree foot + the gifts under it */
  tree: TREE.pos,
  treeTop: [TREE.pos[0], TREE.h, TREE.pos[2]] as V3,
  gifts: [TREE.pos[0] - 0.25, 0, TREE.pos[2] + 0.55] as V3,
  /** TV: foot of the cabinet; use tvScreen(era) for the glass */
  tv: TVS.e62.pos,
  window: [(ROOM.win.x0 + ROOM.win.x1) / 2, 1.45, ROOM.z0] as V3,
  armchair: [-1.55, 0, 1.0] as V3,
  /** card light per spot { gain, tint }: eve (lamps + tree + fire) / morning (window daylight + tree) */
  light: {
    eve: { gain: 0.92, tint: "#ffe2c4" },
    eveTv: { gain: 0.86, tint: "#dfe6f4" },
    morning: { gain: 1.0, tint: "#fff4ea" },
  },
};

/** light rig per time of day (pass to <LookRig>): eve = warm lamps / fire from the front-left; morning = daylight from
 *  the window side (back-right) with a soft fill */
export const RIG_LIVING = {
  eve: { look: "interior" as const, keyColor: "#ffc58a", sunWorld: [-0.6, 0.7, 0.9] as V3, keyI: 0.55, fillI: 0.55, sky: "#6a5a70", ground: "#3a2a20", target: [0, 0.7, -0.8] as V3, shadowSize: 4.5, background: false, envI: 0.35 },
  morning: { look: "interior" as const, keyColor: "#fff3e2", sunWorld: [0.75, 0.75, 0.45] as V3, keyI: 1.0, fillI: 1.0, sky: "#f4f2ee", ground: "#8a7660", target: [0, 0.7, -0.8] as V3, shadowSize: 4.5, background: false, envI: 0.55 },
};
