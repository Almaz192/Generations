// Video 08 living room (agent A): a NON-Christmas copy of video 06's room box, re-planned for vertical frames, in five
// eras (1962 / 1986 / 2002 / 2017 / 2026). World metres, y up, floor y = 0, room centred on the origin, the open
// front toward +z (cameras stand at z ~ 3..5 looking toward -z).
//
//   room x -2.8 .. 2.8, z -2.4 (BACK wall) .. 2.4 (front, open), ceiling 2.5
//   back wall, left to right: the era TV (x ~ -1.5, turned a little toward the room), the fireplace in the middle
//              (brick surround x -0.7 .. 0.7, mantel shelf top y 1.2 with THE CLOCK in the middle), the hall DOORWAY
//              (x 0.95 .. 1.8): through it the hall and a staircase rising to the right (the girl waves on its steps)
//   middle: THE ARMCHAIR (the loop spot, left of centre, turned toward the camera / the sofa) and the SOFA (right of
//           centre, turned toward the armchair; the teens sit on its left end, next to the armchair); the coffee table
//           in front between them; in 2002 the family PC desk stands in the sofa's place
// Cards: `pos` = soles. Cards always face the camera; poses carry the gaze.
import type { V3 } from "../../../../engine/camera";
import type { Era8 } from "../../eras";

export const ROOM = { x0: -2.8, x1: 2.8, z0: -2.4, z1: 2.4, h: 2.5, wt: 0.12 };
export type Tod = "eve" | "day";

/** fireplace: brick surround on the back wall (narrower than video 06's so the TV and the doorway fit beside it) */
export const FIRE = { x: 0, w: 1.4, h: 1.1, d: 0.24, open: { w: 0.7, h: 0.62 }, hearth: { w: 1.6, d: 0.42, h: 0.06 }, mantel: { w: 1.62, d: 0.29, t: 0.07, y: 1.2 } };
export const MANTEL_Y = FIRE.mantel.y;                         // top of the mantel shelf
export const MANTEL_FRONT = ROOM.z0 + FIRE.mantel.d;           // front edge z of the shelf
/** the clock on the mantel (centre of its foot on the shelf) */
export const CLOCK_POS: V3 = [FIRE.x, MANTEL_Y, ROOM.z0 + 0.15];

/** the hall doorway in the back wall + the hall behind it with a staircase rising to the right (+x) */
export const DOOR = { x0: 0.95, x1: 1.8, h: 2.06 };
export const HALL = { x0: 0.45, x1: 3.2, z0: -3.7, z1: ROOM.z0 - ROOM.wt, h: 2.5 };
/** stairs: step k (0..) spans x [x0 + k*run, x0 + (k+1)*run], tread top y = (k+1)*rise, across z [z0, z1] */
export const STAIRS = { x0: 1.02, run: 0.27, rise: 0.185, n: 12, z0: -3.62, z1: -2.66 };
/** a point standing on step k (centre of the tread, card plane `dz` in front of the stair's middle) */
export const stepPoint = (k: number, dz = 0): V3 => [STAIRS.x0 + (k + 0.5) * STAIRS.run, (k + 1) * STAIRS.rise, (STAIRS.z0 + STAIRS.z1) / 2 + dz];

/** the coffee table centre on the floor + its top height */
export const COFFEE = { pos: [0.18, 0, 0.62] as V3, w: 0.95, d: 0.5, top: 0.43 };
/** the sofa (faces +z turned toward the armchair), its length */
export const SOFA = { pos: [1.14, 0, -0.34] as V3, rotY: -0.42, len: 2.0 };
/** THE ARMCHAIR (the loop spot: dad 1962 in s1 / s4, dad 2026 in s16) */
export const ARMCHAIR = { pos: [-0.64, 0, 0.02] as V3, rotY: 0.36 };
/** the 2002 family PC desk (in the sofa's place, screen toward -z: the teen sits behind it facing the room) */
export const PC = { pos: [0.6, 0, -0.12] as V3, rotY: -0.18, w: 1.0, d: 0.56, top: 0.7 };

const rotXZ = (p: V3, rotY: number, l: V3): V3 => {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return [p[0] + l[0] * c + l[2] * s, p[1] + l[1], p[2] - l[0] * s + l[2] * c];
};
/** soles of a seated card in the armchair (card plane through the seat, a little in front of its middle) */
export const ARMCHAIR_SOLES: V3 = rotXZ(ARMCHAIR.pos, ARMCHAIR.rotY, [0, 0, 0.2]);
/** soles of a seated card on the sofa's seat i (0 = the left end, next to the armchair) */
export function sofaSoles(i: number, seats = 3, armW = 0.12): V3 {
  const inner = SOFA.len - 2 * armW, cw = inner / seats;
  return rotXZ(SOFA.pos, SOFA.rotY, [-inner / 2 + cw * (i + 0.5), 0, 0.2]);
}
/** a point in the armchair's / sofa's local frame -> world */
export const armchairPt = (l: V3): V3 => rotXZ(ARMCHAIR.pos, ARMCHAIR.rotY, l);
export const sofaPt = (l: V3): V3 => rotXZ(SOFA.pos, SOFA.rotY, l);
export const pcPt = (l: V3): V3 => rotXZ(PC.pos, PC.rotY, l);

/** TV per era: foot centre on the floor, rotY (0 = screen faces +z), screen centre height + glass size */
export type TvSpec = { pos: V3; rotY: number; screenY: number; sw: number; sh: number; standTop: number };
export const TVS: Record<Era8, TvSpec> = {
  e62: { pos: [-1.48, 0, -2.11], rotY: 0.26, screenY: 0.72, sw: 0.5, sh: 0.38, standTop: 0 },
  e86: { pos: [-1.48, 0, -2.1], rotY: 0.26, screenY: 0.56, sw: 0.52, sh: 0.39, standTop: 0 },
  e02: { pos: [-1.5, 0, -2.02], rotY: 0.22, screenY: 0.965, sw: 0.56, sh: 0.42, standTop: 0.6 },
  e17: { pos: [-1.6, 0, -2.16], rotY: 0.16, screenY: 0.93, sw: 1.0, sh: 0.56, standTop: 0.5 },
  e26: { pos: [-1.62, 0, -2.16], rotY: 0.16, screenY: 0.9, sw: 1.12, sh: 0.63, standTop: 0.42 },
};
/** local z of the glass (in front of the foot centre) per era */
export const TV_GLASS_Z: Record<Era8, number> = { e62: 0.242, e86: 0.262, e02: 0.262, e17: 0.032, e26: 0.024 };
/** world centre of the TV glass (a hair in front of it) and its outward normal */
export function tvScreen(era: Era8): { center: V3; normal: V3; rotY: number; w: number; h: number } {
  const t = TVS[era], s = Math.sin(t.rotY), c = Math.cos(t.rotY), fz = TV_GLASS_Z[era] + 0.004;
  return { center: [t.pos[0] + s * fz, t.screenY, t.pos[2] + c * fz], normal: [s, 0, c], rotY: t.rotY, w: t.sw, h: t.sh };
}

/** named marks (soles / points) for cards and cameras. All in world metres. */
export const LIVING_MARKS = {
  room: ROOM,
  armchair: ARMCHAIR.pos,
  armchairSoles: ARMCHAIR_SOLES,
  sofa: SOFA,
  /** coffee table: centre of the top, and the spot behind it (far / -z side) where a teen writes facing +z */
  coffee: [COFFEE.pos[0], COFFEE.top, COFFEE.pos[2]] as V3,
  coffeeWriter: [COFFEE.pos[0], 0, COFFEE.pos[2] - COFFEE.d / 2 - 0.04] as V3,
  coffeeTop: COFFEE.top,
  clock: CLOCK_POS,
  door: [(DOOR.x0 + DOOR.x1) / 2, 1.0, ROOM.z0] as V3,
  fireplace: [FIRE.x, 0.35, ROOM.z0 + 0.1] as V3,
  /** card light per spot { gain, tint } */
  light: {
    day: { gain: 1.0, tint: "#fff4ea" },
    dayTv: { gain: 0.96, tint: "#f2f2f6" },
    eve: { gain: 0.92, tint: "#ffe2c4" },
    hall: { gain: 0.9, tint: "#fff0e0" },
  },
};

/** light rig per time of day (pass to <LookRig>): day = soft daylight from the front-left (a window off-screen) + fill;
 *  eve = warm lamps from the front-left */
export const RIG_LIVING = {
  eve: { look: "interior" as const, keyColor: "#ffc58a", sunWorld: [-0.6, 0.7, 0.9] as V3, keyI: 0.6, fillI: 0.6, sky: "#6a5a70", ground: "#3a2a20", target: [0, 0.7, -0.8] as V3, shadowSize: 4.5, background: false, envI: 0.35 },
  day: { look: "interior" as const, keyColor: "#fff3e2", sunWorld: [-0.75, 0.75, 0.6] as V3, keyI: 1.0, fillI: 1.0, sky: "#f4f2ee", ground: "#8a7660", target: [0, 0.7, -0.8] as V3, shadowSize: 4.5, background: false, envI: 0.55 },
};

/** THE LOOP FRAMING: s1's first frame (her dad 1962 in the armchair, close) = s16's last frame (her dad 2026). Face in
 *  the band y ~ 820-900 (below the hook title), the newspaper / tablet in his lap above the captions. */
export const LOOP_CAM = { pos: [-0.3, 1.36, 3.1] as V3, look: [-0.55, 1.12, 0.21] as V3, fov: 36 };
/** the hook / s4 wide: dad in the armchair (left), the teen on the sofa (right), the clock between and above them, the
 *  TV behind dad, the hall doorway behind the teen */
export const WIDE_CAM = { pos: [0.1, 1.3, 3.8] as V3, look: [0.08, 0.92, -1.0] as V3, fov: 46 };
/** seat-surface height of the armchair / sofa cushions */
export const SEAT_Y = 0.44;
