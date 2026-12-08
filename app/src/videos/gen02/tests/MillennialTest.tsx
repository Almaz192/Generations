// Gen02Millennial (292 f): the Millennial act set pieces of video 02 back to back with their default beats (not the
// video; the assembler anchors the beats to words):
//   0-65     yogaLawnShots  national yoga on the White House lawn (crane down onto the president)
//   66-116   fridayShots    day calendar -> FRIDAY (66-94), empty office (95-105), pajama street (106-116)
//   117-178  januaryShots   snowy street, HUGE iced coffees
//   179-291  calmShots      the president's perfect pose, the eye twitch on "caffeinated" (266)
// Stills (tag ml): 5 / 40 / 63 yoga, 72 / 88 / 100 / 112 friday, 122 / 165 january, 200 / 250 / 268 calm.
import React from "react";
import { Shots } from "../../../engine/Stage";
import { yogaLawnShots, fridayShots, januaryShots, calmShots } from "../locations/millennial";

export const GEN02_MILL_FRAMES = 292;
const SHOTS = [
  ...yogaLawnShots({ from: 0, to: 66 }),
  ...fridayShots({ from: 66, to: 117 }),
  ...januaryShots({ from: 117, to: 179 }),
  ...calmShots({ from: 179, to: 292 }),
];
export const Gen02MillennialTest: React.FC = () => <Shots shots={SHOTS} />;
