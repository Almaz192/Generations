// White House layout (metres, y up). The north facade faces +z toward the lawn and the usual camera; x = 0 is the
// centre line (portico, door, fountain). Main block 42 x 24 m, cornice 12.2 m, balustrade 13.4 m, pediment apex 14.9 m,
// flag pole top ~20 m. The realistic worlds and the voxel world share this footprint, so one camera frames all five.
import type { V3 } from "./kit";

export const WHL = {
  W2: 21, D: 24,                     // main block half-width, depth (z 0 .. -24)
  plinth: 1.0,                       // state floor / portico deck height
  cornice: 12.2, balTop: 13.4,       // top of cornice, top of balustrade
  bay: 3.6, bays: 11,                // window bays across the front
  porticoW2: 7.7, porticoZ: 11.0,    // pediment half-width, front of the portico deck
  colZ: 10.1, colX: [-6.3, -2.1, 2.1, 6.3],
  pedApex: 14.9,
  stepsZ: 12.7,                      // foot of the portico steps
  flag: [0, 12.6, -12] as V3, flagH: 7.4, flagHFull: 10.8,   // pole height for the stripe / the full-frame cameras
  fountain: [0, 0, 80] as V3, fountainR: 6.2,
  fenceZ: 172, gateX: 44,
  lawn: { x: [-60, 60] as [number, number], z: [16, 168] as [number, number] },
};

/** bay centres across the front (x), left to right */
export const bayX = (i: number) => (i - (WHL.bays - 1) / 2) * WHL.bay;
