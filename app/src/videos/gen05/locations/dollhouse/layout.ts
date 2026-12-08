// Video 05, the hook dollhouse (agent B): five era rooms in one cut-away house, stacked as floors (1962 at the bottom,
// 2026 under the roof). The s1 camera (owner fix, draft 1: closer + fast) stands close to the facade and rises FAST
// floor by floor, each kid + desk filling most of the frame width, ending on the empty 2026 chair. World metres, y up,
// ground y = 0, the cut facade at z = 0 (every room's open front is moved onto it), the camera on +z.
//
// Each room renders in its own local frame (centred on x = 0, floor y = 0, open front toward +z): `front` = the local z
// of that open side, so the room sits at [0, base, -front]. Rooms: agent A's Kitchen62 (lite), the 1986 library corner
// (LibraryBay86, here), agent C's Lab06 (lite), the 2017 bedroom corner (Bay17, here: video 03's Bedroom17 has a closed
// front wall + a sky dome, so its pieces are re-used in an open bay), agent E's Bedroom26 (lite).
import type { V3 } from "../../../../engine/camera";

export type FloorId = "k62" | "l86" | "lab06" | "b17" | "b26";
type FloorDef = { id: FloorId; w: number; wall: number; front: number; h: number; dx: number };
/** bottom -> top; w = interior width, wall = side wall thickness, front = local z of the open side, h = room height,
 *  dx = the room's x inside the casing (the narrower rooms slide so the five kids stack near one vertical line: the
 *  fast rise then needs only a small sideways drift) */
const DEFS: FloorDef[] = [
  { id: "k62", w: 5.2, wall: 0.12, front: 2.2, h: 2.5, dx: 0.75 },
  { id: "l86", w: 5.4, wall: 0.15, front: 1.2, h: 2.7, dx: 0 },
  { id: "lab06", w: 6.4, wall: 0.2, front: 2.8, h: 2.8, dx: 0 },
  { id: "b17", w: 4.2, wall: 0.12, front: 0.6, h: 2.5, dx: 1.25 },
  { id: "b26", w: 3.6, wall: 0.12, front: 1.5, h: 2.5, dx: 0 },
];
/** the house: plinth height, slab between floors, outer width / depth of the casing, roof */
export const HOUSE = { plinth: 0.36, slab: 0.26, w: 7.1, d: 6.3, roofH: 1.7, eave: 0.25 };
export type Floor = FloorDef & { base: number; origin: V3 };
export const FLOORS: Floor[] = (() => {
  let y = HOUSE.plinth;
  return DEFS.map((d) => { const f = { ...d, base: y, origin: [d.dx, y, -d.front] as V3 }; y += d.h + HOUSE.slab; return f; });
})();
export const floorOf = (id: FloorId) => FLOORS.find((f) => f.id === id)!;
/** a point in a room's local frame -> world */
export const inFloor = (id: FloorId, p: V3): V3 => { const o = floorOf(id).origin; return [o[0] + p[0], o[1] + p[1], o[2] + p[2]]; };
/** top of the last slab (the roof sits on it) */
export const EAVES_Y = FLOORS[FLOORS.length - 1].base + FLOORS[FLOORS.length - 1].h + HOUSE.slab;

// ---------------------------------------------------------------- the 1986 library corner (local frame)
/** interior x -2.7 .. 2.7, z BACK .. FRONT; the card catalog (library86 CardCatalog) turned to face +z: its 4 m front at
 *  z = CAT_FACE_Z, spanning x CAT_X0 .. CAT_X0 + 4 */
export const L86B = {
  back: -1.75, front: 1.2, h: 2.7,
  /** group transform for the library86 catalog (its face looks +x, runs along z): turned -90 deg, then moved */
  catPos: [0.45, 0, 0.2] as V3, catRotY: -Math.PI / 2,
  /** Gen X's soles: the catalogFlip card anchor (0.35 m to her screen-left, 0.79 m up) lands on the pulled drawer */
  genX: [1.17, 0, -0.86] as V3,
  table: { pos: [2.22, 0, -0.62] as V3, len: 1.2, w: 0.66 },
  sign: [-0.55, 2.36, -1.735] as V3,
};

// ---------------------------------------------------------------- the 2017 bedroom corner (video 03 Bedroom17 frame)
/** interior x -2.1 .. 2.1, z -2.4 (back wall, as in Bedroom17) .. 0.6; agent D's HomeworkNook sits at its Z17 marks */
export const B17B = {
  x0: -2.1, x1: 2.1, back: -2.4, front: 0.6, h: 2.5,
  win: { x0: 0.25, x1: 1.15, y0: 1.0, y1: 2.0 },
  bed: { x0: 1.12, x1: 2.06, z0: -2.36, z1: -0.5, top: 0.52 },
};

// ---------------------------------------------------------------- the s1 camera (world)
/** s1 (owner fix, draft 1): one continuous FAST rise, eased start / end, through the five floors (each floor's framing
 *  is built in acts/hook.tsx from its kid's marks): the lens stays camZ out from the facade, lift above the look point
 *  (a slight look down onto the desks; the 2026 landing pushes in closer + higher); fov 38 -> a kid ~2.5x the draft-1
 *  size. The move runs MOVE frames from
 *  the shot start (ACC ease-in, DEC ease-out), then holds on the empty chair; WOB slows it a touch at every floor (the
 *  kid reads) and speeds it between floors (the slab whooshes past). */
export const DOLL_CAM = { camZ: 5.4, lift: 0.45, fov: 38, move: 68, acc: 10, dec: 14, wob: 0.25 };

/** one light rig for the whole house (a soft playroom key from the front-left, above) */
export const DOLL_RIG = { look: "interior" as const, keyColor: "#fff2e0", sunWorld: [-0.4, 0.62, 1] as V3, keyI: 1.55, fillI: 1.05, sky: "#efe8f6", ground: "#5c4a3e", target: [0, 7.4, -2.2] as V3, shadowSize: 17, background: false, envI: 0.5 };
/** card light for the five kids (the rig + each room's fixtures) */
export const DOLL_LIGHT = { gain: 1.0, tint: "#fff4e8" };
