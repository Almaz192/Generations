// Video 03, 2017 backyard party at night (shots 14b, 15): world layout in metres, y up.
//   the house's back wall z = -7 (x -7 .. 7, two storeys, lit sliding door x -1.4 .. 0.4), patio pavers z -7 .. -4
//   lawn z -4 .. 12, wooden privacy fence on x = -10 / +10 and z = 12, the side GATE (open) in the short fence return
//   between the house's left corner and the left fence (x -8.95 .. -7.75, z -6.8): guests come in from the front
//   string lights fan from the eave (y 2.85) to three posts at the back of the lawn; folding table + speaker on the
//   right, the dance spot in the middle of the lawn
import type { V3 } from "../../../../engine/camera";

export const YARD = {
  house: { z: -7, x0: -7, x1: 7, h: 5.4, eave: 2.85 },
  door: { x0: -1.4, x1: 0.4, h: 2.1 },
  patio: { x0: -4.2, x1: 4.2, z0: -7, z1: -4 },
  lawn: { x0: -10, x1: 10, z0: -7, z1: 12 },
  fence: { x: 10, z: 12, h: 1.85 },
  gate: { x0: -8.95, x1: -7.75, z: -6.8 },
  posts: [[-6.2, 0, 8.2], [0.4, 0, 9.4], [6.4, 0, 8.0], [-9.3, 0, -2.4]] as V3[],   // 4th = pole by the gate
  postH: 3.0,
  table: [3.8, 0, -1.6] as V3,        // folding table centre (top y 0.74)
  speaker: [4.45, 0.74, -1.45] as V3, // portable speaker on the table end (bottom centre)
  dance: [0, 0, 3.2] as V3,           // centre of the dancing crowd
};

/** marks (soles) */
export const PARTY17 = {
  /** the two girls arriving through the side gate (start outside in the side yard -> end inside, walking toward +z) */
  arriveA: [[-8.55, 0, -8.6], [-8.05, 0, -5.0]] as [V3, V3],
  arriveB: [[-8.1, 0, -9.0], [-7.25, 0, -5.5]] as [V3, V3],
  /** the girl dancing while filming herself (Gen Z vlog pose), crowd + lights + lit house behind her */
  dancer: [-0.2, 0, 5.6] as V3, 
  /** her friend next to her (filming her / dancing) */
  dancerFriend: [0.75, 0, 4.9] as V3, 
  /** card light: warm string lights from above, a touch dim (night) */
  light: { girls: { gain: 0.92, tint: "#ffe2c0" }, crowd: { gain: 0.8, tint: "#ffd9b0" } },
};

/** suggested light rig: the string lights overhead are the key (warm, from above-front of the usual cameras) */
export const YARD_RIG = { look: "night" as const, keyColor: "#ffc98a", sunWorld: [0.15, 0.85, 0.5] as V3, keyI: 0.55, fillI: 0.55, sky: "#2a3566", ground: "#18200f", target: [0, 1, 3] as V3, shadowSize: 16, background: false, envI: 0.3, fog: ["#121a33", 16, 70] as [string, number, number] };
