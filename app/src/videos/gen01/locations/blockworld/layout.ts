// Blockworld layout (metres, y up). The plaza is centred on the pedestal at the origin; the red carpet and the crowd
// aisle run toward +z (the "front", where the usual camera stands). One tile = 1 m.
import type { V3 } from "./kit";

export const BLOCK = {
  /** soles of Alpha's card on the gold top block */
  pedestalTop: [0, 1.2, 0] as V3,
  /** stepped pedestal: half-width and top height of each tier (stone, violet, gold) */
  tiers: [{ half: 1.5, top: 0.4 }, { half: 1.0, top: 0.8 }, { half: 0.6, top: 1.2 }],
  /** the crowd stands in this ring around the pedestal (centre = origin), leaving the carpet aisle free */
  crowdCenter: [0, 0, 0] as V3,
  crowdRadius: [3.3, 7.4] as [number, number],
  aisleHalf: 1.25,
  /** stone plaza radius; curb ring and flag poles just outside it */
  plazaRadius: 9.6,
  carpet: { halfW: 0.75, z0: 1.5, z1: 9.6 },
  /** world direction toward the sun (for LookRig sunWorld): high, from front-right as seen from +z */
  sunWorld: [0.5, 0.82, 0.55] as V3,
  /** where thrown coins leave Alpha's raised hands (above the pedestal top) */
  handsUp: [0, 2.35, 0] as V3,
};

/** ground height under (x, z): the pedestal tiers, else 0 */
export function groundY(x: number, z: number) {
  let y = 0;
  for (const t of BLOCK.tiers) if (Math.abs(x) <= t.half && Math.abs(z) <= t.half) y = t.top;
  return y;
}
/** the four sandstone paths leading out of the plaza (3 tiles wide) */
export const onPath = (x: number, z: number, m = 0) => Math.abs(x) < 1.5 + m || Math.abs(z) < 1.5 + m;
