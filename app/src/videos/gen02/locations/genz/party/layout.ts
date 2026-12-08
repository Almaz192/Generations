// Gen Z party on the White House lawn (video 02, "the White House throws the biggest party in its history, where
// everyone's filming"): layout in White House world metres (wh/layout.ts: facade z = 0, portico front z = 11, steps to
// z = 12.7, fountain z = 80, fence z = 172), the club beat, and the crowd spots.
import type { V3 } from "../../../../../engine/camera";
import { hash01 } from "../../../../../engine/crowd";

/** stage in front of the portico steps, the DJ on a riser, the Gen Z president next to him */
export const PARTY = {
  stage: { x: 9.6, z0: 13.2, z1: 21.0, h: 1.5 },      // deck: x -9.6..9.6, z 13.2..21 (front edge), top at y 1.5
  riser: { w: 3.4, d: 1.8, h: 0.5, z: 16.4 },          // DJ riser on the deck (centre z)
  dj: [0, 2.0, 16.4] as V3,                            // DJ soles (on the riser)
  president: [1.3, 1.5, 18.3] as V3,                  // Gen Z president soles (deck, right of the DJ)
  screen: { w: 7.2, h: 4.6, y: 2.2, z: 15.05 },         // LED screen behind the DJ (bottom edge y, plane z)
  truss: { x: 8.6, z: 14.6, top: 9.4 },                // two towers at x = +-8.6 and a top beam, all at z 14.6
  crowd: { z0: 22.2, z1: 160, front: 10.5, max: 33, spread: 0.55, fountainR: 7.6 },
  fountain: [0, 0, 80] as V3,
};

/** club beat: one beat every `beat` local frames (14 = 128.6 BPM at 30 fps), phase 0 at local frame 0 */
export const beatPhase = (lf: number, beat = 14) => { const b = lf / beat; return b - Math.floor(b); };
export const beatIndex = (lf: number, beat = 14) => Math.floor(lf / beat);
/** 1 on the beat, decaying over the beat (kick envelope) */
export const kickEnv = (lf: number, beat = 14) => Math.exp(-beatPhase(lf, beat) * 5);

export type PartySpot = { pos: V3; i: number; h: number; flip: boolean };
/** crowd spots on the lawn: a wedge widening from the stage front to the fence side, around the fountain */
export function partySpots(o: { dx?: number; dz?: number; jitter?: number; seed?: number } = {}): PartySpot[] {
  const { dx = 0.72, dz = 0.8, jitter = 0.22, seed = 21 } = o, C = PARTY.crowd, out: PartySpot[] = [];
  let i = 0;
  for (let z = C.z0, r = 0; z <= C.z1; z += dz, r++) {
    const hw = Math.min(C.max, C.front + (z - C.z0) * C.spread);
    const n = Math.floor((2 * hw) / dx), off = (r % 2) * dx * 0.5;
    for (let c = 0; c <= n; c++, i++) {
      const x = -hw + c * dx + off + (hash01(i, seed) - 0.5) * 2 * jitter;
      const zz = z + (hash01(i, seed + 1) - 0.5) * 2 * jitter;
      if (Math.abs(x) > hw) continue;
      if (Math.hypot(x - PARTY.fountain[0], zz - PARTY.fountain[2]) < C.fountainR) continue;
      if (hash01(i, seed + 2) < 0.05) continue;   // a few gaps
      out.push({ pos: [x, 0, zz], i, h: 0.94 + hash01(i, seed + 3) * 0.12, flip: hash01(i, seed + 4) < 0.5 });
    }
  }
  return out;
}
