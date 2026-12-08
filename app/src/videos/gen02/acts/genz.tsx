// Act 4, GEN Z'S AMERICA, 6 PM (42.56 .. 54.48 s, neon): "Gen Z's president starts with a vlog: 'A day in the life
// of the president.' New rule: a law only passes if it gets a million likes. And the White House throws the biggest
// party in its history, where everyone's filming."
//   z-wh         the Gen Z White House (ring lights, neon, uplights) under the world title, the president filming herself
//   gz-vlog-*    three jump cuts: 5AM through the ring light / matcha / signing stuff, the app frame on top
//   gz-bills     her phone: NATIONAL BUDGET stuck at 12 likes (REJECTED) -> FREE CONCERT TICKETS rockets past 1M (PASSED)
//   pg-party-*   the lawn party (locations/genz/party): wide crane, the DJ + president, the reveal: everyone films
import React from "react";
import { Card } from "../../../engine/cast";
import type { Shot } from "../../../engine/Stage";
import { WhiteHouse, WH_LOOK, WH_MARKS } from "../locations/WhiteHouse";
import { vlogShots, billsShot, BILLS_BEATS, ZPOSE_VLOG } from "../locations/genz";
import { partyShots, PARTY_BEATS } from "../locations/genz/party";
import { T, B } from "../timeline";

const L = WH_LOOK.genz;
const lf = (a: string) => T.at(a) - B.party;   // party beats re-anchored to the words (local frames)

export const GENZ_SHOTS: Shot[] = [
  {
    id: "z-wh", from: B.genz, to: B.vlog, look: L.look, grade: L.grade, bloom: L.bloom,
    cam: [{ f: B.genz, pos: [-3.5, 1.4, 60], look: [0, 6.8, 0], fov: 42, push: 0.15, track: [0.06, 0, 0] }],
    dof: { blur: 4, focus: [0, 1.2, WH_MARKS.full[2]] },
    scene: () => (<>
      <WhiteHouse world="genz" />
      <Card gen="z" pos={WH_MARKS.full} pose={ZPOSE_VLOG} expr="happy" />
    </>),
  },
  ...vlogShots({ from: B.vlog, beats: { am5: 2, matcha: 20, sign: 39, end: B.bills - B.vlog, signDur: 16 } }),
  billsShot({
    from: B.bills, to: B.party,
    beats: { ...BILLS_BEATS, budget: { ...BILLS_BEATS.budget, stamp: B.only - B.bills + 2 }, concert: { count: 52, countDur: B.million - B.bills - 52 + 6, stamp: B.likes - B.bills } },
  }),
  ...partyShots({
    from: B.party, to: B.alpha,
    beats: {
      stage: lf("history") - 12, reveal: lf("everyones"), rise: lf("filming") - 6,
      flashes: [lf("biggest") + 1, lf("party"), PARTY_BEATS.flashes[2], PARTY_BEATS.flashes[3], PARTY_BEATS.flashes[4], lf("filming")],
    },
  }),
];
