// Video 03 interiors, "one room box, five eras": ONE room shell (walls, window, doorway, ceiling) re-dressed per era /
// room. World metres, y up. The shell: x -2.8 .. 2.8, z -2.4 (back wall) .. 3.6 (front wall), ceiling 2.5.
//   back wall z = -2.4: doorway x -2.25 .. -1.4 (to a dim hall), window x 0.2 .. 1.6, sill y 0.9, head y 2.1
//   the usual camera stands on the +z side looking toward -z (the back wall, window and doorway behind the cast)
// Dressings: "live02" (friend's living room 2002, CRT-lit), "kitchen02" (mom's kitchen 2002), "live17" (mom's living
// room 2017, floor lamp), "bed17" (friend's bedroom 2017, fairy lights).
// Marks are soles / seat points for <Card>/<SeatedCard>/<Crowd>; card light = recommended { gain, tint } per mark (the
// card shader reads only the key light's direction and colour, so the room's mood on faces comes from these).
import type { V3 } from "../../../../engine/camera";

export const SHELL = {
  x0: -2.8, x1: 2.8, z0: -2.4, z1: 3.6, h: 2.5, wt: 0.12,
  door: { x0: -2.25, x1: -1.4, h: 2.05 },
  win: { x0: 0.2, x1: 1.6, y0: 0.9, y1: 2.1 },
};
export type Dress = "live02" | "kitchen02" | "live17" | "bed17";

/** 2002, the friend's living room (evening, lit by the CRT) */
export const R02 = {
  tv: [0.15, 0.6, 2.12] as V3,            // CRT body centre on the cabinet top (screen faces -z)
  screen: [0.15, 0.965, 1.86] as V3,      // screen centre (glass front)
  console: [0.15, 0.3, 2.0] as V3,        // console on the cabinet shelf
  boy: [-0.2, 0, 0.2] as V3,               // millennial boy: floor seat on the carpet, leaning on beanbag A (SeatedCard seat, floorY 0)
  friend: [0.74, 0, -0.25] as V3,         // friend: floor seat (or `friendBag` = on top of beanbag B)
  boyBag: [-0.25, 0.36, -0.3] as V3,       // top of beanbag A (sitting on it instead of the floor)
  friendBag: [0.76, 0.36, -0.67] as V3,    // top of beanbag B
  bagA: [-0.25, 0, -0.38] as V3, bagB: [0.78, 0, -0.75] as V3,
  phoneSpot: [0.16, 0, 0.36] as V3,       // carpet spot next to the boy (his right, toward the camera) where the brick phone lies, screen up
  ctrlA: [-0.52, 0.012, 0.5] as V3,       // controller A on the carpet in front of the boy (hide when the pose holds it)
  ctrlB: [1.02, 0.012, -0.2] as V3, 
  door: [-1.83, 0, -2.4] as V3,           // doorway (bottom centre); the hall beyond is lit warm
  exit: [[-0.2, 0, 0.2], [-1.1, 0, -0.9],  [-1.83, 0, -2.25], [-1.95, 0, -3.2]] as V3[], // his bolt to the door
  couch: [1.05, 0, -1.93] as V3, shelf: [-0.8, 0, -2.24] as V3, lamp: [2.35, 0, -1.9] as V3,
  /** cards: lit by the TV (cool, a little dim) */
  light: { boy: { gain: 0.86, tint: "#d3ddff" }, friend: { gain: 0.8, tint: "#ccd8ff" } },
};

/** 2002, mom's kitchen corner (same shell): peninsula counter in front of her, back counter + window behind */
export const K02 = {
  mom: [0.95, 0, -1.3] as V3,             // mom's soles behind the peninsula (cordless phone at her ear)
  drum: [0.78, 0.93, -0.78] as V3,        // where her fingers drum on the peninsula top
  dock: [0.48, 0.93, -0.7] as V3,         // the cordless phone's empty base station on the peninsula
  counterY: 0.92,
  fridge: [-0.9, 0, -2.0] as V3,          // fridge front centre (door faces +z)
  clock: [2.02, 1.8, -2.37] as V3,        // wall clock on the back wall right of the window (hands at ~8:10 PM)
  light: { mom: { gain: 0.97, tint: "#fff1dc" } },
};

/** 2017, mom's living room (same shell re-dressed): floating sectional facing the TV, floor lamp = key */
export const R17 = {
  mom: [-0.22, 0.49, -0.72] as V3,        // SeatedCard seat (left end of the sectional, next to the lamp), floorY 0
  phoneHold: [-0.12, 0.93, -0.42] as V3,   // where her phone sits in her hands (for the over-the-shoulder insert)
  ots: [-0.45, 1.32, -1.42] as V3,        // over-the-shoulder camera point (behind the sofa back, above her left shoulder)
  lamp: [-1.02, 0, -0.98] as V3,          // floor lamp foot; shade centre ~1.55 m up
  mug: [0.18, 0.43, -0.1] as V3,          // her tea mug on the coffee table
  keys: [0.5, 0.43, 0.16] as V3,         // car keys in the tray
  tv: [0.2, 1.25, 3.5] as V3,             // flat TV (off) on the front wall, faces -z
  standUp: [0.1, 0, -0.2] as V3,          // where she stands when she gets up with the keys
  light: { mom: { gain: 0.96, tint: "#ffe9cf" }, momPhone: { gain: 0.9, tint: "#dfe6ff" } },
};

/** 2017, the friend's bedroom (same shell): bed with the headboard on the right wall, fairy lights on the back wall */
export const B17 = {
  hider: [1.75, 0, -0.45] as V3,           // girl who hides her phone (Gen Z, by the bed near the pillows)
  friend: [0.95, 0, -0.5] as V3,          // her friend
  pillow: [2.48, 0.7, -1.0] as V3,        // the near pillow the phone goes under (top centre; Bedroom17 pillowLift)
  phoneUnder: [2.4, 0.64, -0.86] as V3,   // phone position under the lifted pillow edge
  bedTop: 0.62,
  light: { girls: { gain: 0.95, tint: "#ffe6cc" } },
};

/** shared rig hints per dressing: key colour + world direction (toward the light) + intensities. The key is low:
 *  most light comes from visible point sources inside the dressings. */
export const RIGS = {
  live02: { look: "interior" as const, keyColor: "#b9cbff", sunWorld: [0.05, 0.4, 1] as V3, keyI: 0.3, fillI: 0.3, sky: "#3c4c78", ground: "#2e241c", target: [0.1, 0.4, 0.2] as V3, shadowSize: 4.5, background: false, envI: 0.25 },
  kitchen02: { look: "interior" as const, keyColor: "#fff0d8", sunWorld: [0.2, 1, 0.45] as V3, keyI: 1.1, fillI: 1.0, sky: "#fff4e0", ground: "#8a7a64", target: [0.9, 0.8, -1.2] as V3, shadowSize: 4, background: false, envI: 0.5 },
  live17: { look: "interior" as const, keyColor: "#ffd49a", sunWorld: [-1, 0.75, -0.25] as V3, keyI: 0.65, fillI: 0.78, sky: "#4a5576", ground: "#3a2e24", target: [0, 0.7, -0.6] as V3, shadowSize: 4.5, background: false, envI: 0.3 },
  bed17: { look: "interior" as const, keyColor: "#ffcf96", sunWorld: [1, 0.6, 0.25] as V3, keyI: 0.55, fillI: 0.62, sky: "#5a4a6a", ground: "#3a2a2a", target: [1.2, 0.8, -0.8] as V3, shadowSize: 4.5, background: false, envI: 0.3 },
};
