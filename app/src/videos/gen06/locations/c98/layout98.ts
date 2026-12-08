// Video 06, agent C: marks of the 1998 boy's bedroom (own room box: gen03 SHELL, x -2.8..2.8, z -2.4 back wall .. 3.6, h 2.5;
// the camera stands on the +z side looking toward -z; window x 0.2..1.6 + door x -2.25..-1.4 on the back wall).
import type { V3 } from "../../../../engine/camera";

export const BED98 = { x0: 0.72, x1: 2.76, z0: -2.05, z1: -0.65, top: 0.6 };
export const BEDROOM98 = {
  /** the mattress surface where the boy lies / sits (card soles or seat), head toward +x */
  lie: [2.1, BED98.top, -1.38] as V3,
  /** where his face is when he lies (about 0.2 m above the pillow) and when he sits up */
  nightstand: [2.56, 0, -0.34] as V3,
  clock: [1.96, 1.72, -2.27] as V3,
  nightLight: [2.66, 0.5415, -0.2] as V3,
  /** the toy on its shelf on the back wall above the bed head (faces +z) */
  shelf: [2.3, 1.72, -2.3] as V3,
  toy: [2.36, 1.72, -2.26] as V3,
  /** card light at night: cold moon + the red clock; with the night light on (s9) warm */
  light: { gain: 0.9, tint: "#a9bbf0" },
  lightNL: { gain: 0.98, tint: "#ffdcb4" },
};
