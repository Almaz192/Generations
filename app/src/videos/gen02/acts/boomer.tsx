// Act 1, BOOMERS' AMERICA, 8 AM (6.92 .. 15.23 s): "Boomers' first order: declare war on Germany. Immediately.
// Nobody has the heart to tell him Germany's been an ally since 1955."
//   b-desk     the Oval Office (era70s), the boomer proud behind the desk under the world title; slow push in; on
//              "declare" the fist goes up, on "war" it slams the desk (the declaration jumps, camera kick)
//   b-doc      top-down insert: DECLARATION OF WAR: GERMANY, the signature writes itself, APPROVED stamp
//   b-map      the east-wall map: the giant red arrow draws itself onto Germany, lands on the end of "Immediately"
//   pg-gen-*   generals (locations/boomer): the row by the map, cut to the proud boomer on "Germany's", back on "ally"
import React from "react";
import { Card } from "../../../engine/cast";
import { tween } from "../../../engine/camera";
import type { V3 } from "../../../engine/camera";
import type { Shot } from "../../../engine/Stage";
import { OvalOffice, OVAL, OVAL_CAMS, Document } from "../locations/OvalOffice";
import { EuropeMap } from "../locations/EuropeMap";
import { generalsShots, GEN_MAP, GERMANY, atWall } from "../locations/boomer";
import { B } from "../timeline";

const LOOK = "era70s" as const;
const SIGN0 = B.germany + 2, SIGN1 = B.germanyEnd - 3, STAMP = B.germanyEnd - 1;
export const DOC_END = B.immediately + 5;
const P = OVAL.president;

export const BOOMER_SHOTS: Shot[] = [
  {
    id: "b-desk", from: B.boomer, to: B.germany, look: LOOK,
    cam: [
      { f: B.boomer, pos: OVAL_CAMS.desk.pos, look: OVAL_CAMS.desk.look, fov: OVAL_CAMS.desk.fov, push: 0.22 },
      { f: B.declare - 14, dur: 14, pos: [0.25, 1.5, 1.35], look: [0, 1.12, P[2] + 0.2], fov: 46, push: 0.35 },
    ],
    kicks: [[B.war + 1, 3.4], [B.war + 3, 1.2]],
    dof: { blur: 6, focus: [0, 1.3, P[2]] },
    scene: ({ f }) => (<>
      <OvalOffice world="boomer" document={{ signed: 0, lift: tween(f, [[B.war, 0], [B.war + 2, 0.06], [B.war + 6, 0]], (u) => u) }} />
      {/* he rises out of his stance for the slam: the desk hides the legs, the fist lands ON the desk top */}
      <Card gen="boomer" pos={[P[0], tween(f, [[B.declare - 3, 0], [B.declare + 2, 0.17]]), P[2]]} pose={[[B.boomer, "proud"], [B.declare, "fistSlam"], [B.war, "fistDown"]]} expr={[[B.boomer, "proud"], [B.declare - 2, "judge"]]} />
    </>),
  },
  {
    id: "b-doc", from: B.germany, to: DOC_END, look: LOOK,
    cam: [{ f: B.germany, pos: OVAL_CAMS.doc.pos, look: OVAL_CAMS.doc.look, fov: OVAL_CAMS.doc.fov, push: 0.18, roll: -4 }],
    kicks: [[STAMP + 1, 2.6]],
    dof: { blur: 3, focus: OVAL.document },
    scene: ({ f }) => (<>
      <OvalOffice world="boomer" />
      <Document signed={tween(f, [[SIGN0, 0], [SIGN1, 1]], (u) => u)} stamp={tween(f, [[STAMP, 0], [STAMP + 5, 1]], (u) => u)} />
    </>),
  },
  {
    id: "b-map", from: DOC_END, to: B.nobody, look: LOOK,
    cam: [{ f: DOC_END, pos: atWall(3.6, 0.55, 2.45), look: [GERMANY[0], GERMANY[1] - 0.05, GERMANY[2]] as V3, fov: 40, push: 0.45 }],
    kicks: [[B.immediatelyEnd, 2.4]],
    dof: { blur: 3, focus: GERMANY },
    scene: ({ f }) => (<>
      <OvalOffice world="boomer" />
      <EuropeMap highlight="germany" arrow={tween(f, [[DOC_END + 2, 0], [B.immediatelyEnd, 1]], (u) => u * (2 - u))} pos={GEN_MAP.pos} rotY={GEN_MAP.rotY} width={GEN_MAP.width} />
    </>),
  },
  // generals: beats re-anchored to the words ("Germany's" -> boomer, "ally" -> back, the hand drops on "1955")
  ...generalsShots({
    from: B.nobody, to: B.genx,
    beats: { boomer: B.germanys - B.nobody, back: B.ally - B.nobody, raise: B.ally - B.nobody + 8, lower: B.ally - B.nobody + 38 },
  }),
];
