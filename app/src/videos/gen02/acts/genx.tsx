// Act 2, GEN X'S AMERICA, 11 AM (15.73 .. 28.40 s, look vhs80s): "Gen X's first law: it's 1985 again. Every car on
// the road is now a DeLorean. And the new national anthem is Billie Jean. So before every game, the whole stadium
// stands up... and moonwalks."
//   x-desk      the Gen X Oval Office (boombox, pink neon cove) under the world title; on "law" she signs
//   x-cal       insert: the wall calendar spins 2026 -> 1985 on "it's 1985"; NEW LAW: IT'S 1985 on "again"
//   gx-highway  identical gull-wing coupes, the doors rise in sync on "now"
//   gx-stadium  anthem: crane-push toward the main stand (NEW LAW: NEW NATIONAL ANTHEM in the calm sky), stands on "stands"
//   gx-moonwalk worm's-eye, the whole wall of fans glides backward
import React from "react";
import { Card } from "../../../engine/cast";
import { tween } from "../../../engine/camera";
import type { Shot } from "../../../engine/Stage";
import { OvalOffice, OVAL, OVAL_CAMS, WallCalendar } from "../locations/OvalOffice";
import { highwayShots, stadiumShots, moonwalkShots } from "../locations/genx";
import { B } from "../timeline";

const LOOK = "vhs80s" as const;
export const X_CAL = B.its - 2;            // cut to the calendar insert
const SPIN0 = B.its, SPIN1 = B.again + 6;  // the pages flip back, landing on 1985 just after "again" starts
export const X_STAMP = SPIN1 + 2;
const P = OVAL.president;

export const GENX_SHOTS: Shot[] = [
  {
    id: "x-desk", from: B.genx, to: X_CAL, look: LOOK, bloom: 0.7,
    cam: [
      { f: B.genx, pos: [-0.35, 1.6, 3.7], look: [0, 1.1, P[2] + 0.3], fov: 52, push: 0.28 },
      { f: B.law - 10, dur: 16, pos: [-0.5, 1.42, 1.55], look: [-0.05, 1.0, P[2] + 0.55], fov: 46, push: 0.3 },
    ],
    dof: { blur: 6, focus: [0, 1.25, P[2]] },
    scene: ({ f }) => (<>
      {/* the declaration lies right under her pen (back half of the desk); she straightens up to sign over the desk top */}
      <OvalOffice world="genx" document={{ title: "NEW LAW: IT'S 1985", signed: tween(f, [[B.law + 2, 0], [X_CAL, 0.85]], (u) => u), pos: [-0.1, OVAL.deskTopY + 0.004, OVAL.desk[2] - 0.3], size: 0.4, rotY: 0.1 }} />
      <Card gen="x" pos={[P[0], tween(f, [[B.law - 5, 0], [B.law - 1, 0.08]]), P[2]]} pose={[[B.genx, "armsCrossed"], [B.law - 3, "sign"]]} expr={[[B.genx, "confident"], [B.law, "smug"]]} />
    </>),
  },
  {
    id: "x-cal", from: X_CAL, to: B.highway, look: LOOK, bloom: 0.7,
    cam: [{ f: X_CAL, pos: OVAL_CAMS.calendar.pos, look: OVAL_CAMS.calendar.look, fov: OVAL_CAMS.calendar.fov, push: 0.22 }],
    kicks: [[SPIN1, 1.2], [X_STAMP + 2, 3]],
    dof: { blur: 5, focus: OVAL.calendar.pos },
    scene: ({ f }) => (<>
      <OvalOffice world="genx" calendar={null} />
      <WallCalendar spinFrom={2026} spinTo={1985} t={tween(f, [[SPIN0, 0], [SPIN1, 1]], (u) => u)} />
    </>),
  },
  ...highwayShots({ from: B.highway, to: B.stadium, beats: { doors: B.now - B.highway - 2 } }),
  ...stadiumShots({ from: B.stadium, to: B.moonwalk, beats: { stand: B.stands - B.stadium } }),
  ...moonwalkShots({ from: B.moonwalk, to: B.mill }),
];
