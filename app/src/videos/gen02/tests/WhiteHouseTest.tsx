// Gen02 White House / Oval Office / Europe map test (not part of the video). One shot per 30 frames:
//   0-149    White House full frame: boomer, genx, millennial, genz, alpha (president card at WH_MARKS.full)
//   150-299  the same worlds through the hook stripe camera (crop the centre band y 768-1152 for the strip)
//   300-359  Oval Office boomer (president behind the desk, document being signed)
//   360-419  Oval Office genx (boombox, wall calendar spinning 2026 -> 1985)
//   420-479  Europe wall map, the red arrow drawing itself onto Germany
//   480-509  close-up: the declaration being signed + stamped
//   510-539  close-up: the wall calendar mid-spin
//   540-569  the hook: WhStripeStack of the five stripe shots (5 canvases)
//   570-599  the map on an easel in the boomer office, boomer proud beside it
// Stills: 15/45/75/105/135 full, 165/195/225/255/285 stripe (crop y 768-1152), 345 / 405 office, 470 map, 500 doc,
// 525 calendar, 555 hook, 585 easel.
import React from "react";
import { Shots, Shot } from "../../../engine/Stage";
import { Card } from "../../../engine/cast";
import type { GenId } from "../../../engine/cast";
import { tween } from "../../../engine/camera";
import { WhiteHouse, WhWorld, WH_CAMS, WH_MARKS, WH_LOOK, WhStripeStack } from "../locations/WhiteHouse";
import { useCurrentFrame } from "remotion";
import { OvalOffice, OVAL, OVAL_CAMS, Document, WallCalendar } from "../locations/OvalOffice";
import { EuropeMap } from "../locations/EuropeMap";

export const WH_TEST_FRAMES = 600;

const GEN: Record<WhWorld, GenId> = { boomer: "boomer", genx: "x", millennial: "millennial", genz: "z", alpha: "alpha" };
const WORLDS: WhWorld[] = ["boomer", "genx", "millennial", "genz", "alpha"];

const whShots: Shot[] = WORLDS.flatMap((w, i) => {
  const L = WH_LOOK[w];
  const full: Shot = {
    id: `wh-full-${w}`, from: i * 30, to: i * 30 + 30, look: L.look, grade: L.grade, bloom: L.bloom,
    cam: WH_CAMS.fullPush(i * 30, i * 30 + 30), dof: { blur: 4, focus: [0, 1.2, WH_MARKS.full[2]] },
    scene: () => (<>
      <WhiteHouse world={w} />
      <Card gen={GEN[w]} pos={WH_MARKS.full} expr="smug" />
    </>),
  };
  const f0 = 150 + i * 30;
  const stripe: Shot = {
    id: `wh-stripe-${w}`, from: f0, to: f0 + 30, look: L.look, grade: L.grade, bloom: L.bloom,
    cam: WH_CAMS.stripeDrift(f0, f0 + 30), dof: { blur: 3, focus: [0, 1.0, WH_MARKS.stripe[2]] },
    scene: () => (<>
      <WhiteHouse world={w} framing="stripe" />
      <Card gen={GEN[w]} pos={WH_MARKS.stripe} expr="smug" />
    </>),
  };
  return [full, stripe];
}).sort((a, b) => a.from - b.from);

const k = (c: { pos: [number, number, number]; look: [number, number, number]; fov: number }, f0: number, push = 0.15) => [{ f: f0, pos: c.pos, look: c.look, fov: c.fov, push }];
const ovalShots: Shot[] = [
  {
    id: "oval-boomer", from: 300, to: 360, look: "interior", cam: k(OVAL_CAMS.desk, 300), dof: { blur: 6, focus: [0, 1.3, OVAL.president[2]] },
    scene: ({ f }) => (<>
      <OvalOffice world="boomer" document={{ signed: tween(f, [[305, 0], [340, 1]]), stamp: tween(f, [[344, 0], [352, 1]], (u) => u) }} />
      <Card gen="boomer" pos={OVAL.president} expr="smug" />
    </>),
  },
  {
    id: "oval-genx", from: 360, to: 420, look: "interior", cam: k(OVAL_CAMS.desk, 360), dof: { blur: 6, focus: [0, 1.3, OVAL.president[2]] },
    scene: ({ f }) => (<>
      <OvalOffice world="genx" calendar={{ spinFrom: 2026, spinTo: 1985, t: tween(f, [[368, 0], [400, 1]], (u) => u) }} document={{ title: "NEW LAW: IT'S 1985", signed: 1 }} />
      <Card gen="x" pos={OVAL.president} expr="smug" />
    </>),
  },
  {
    id: "map", from: 420, to: 480, look: "interior", cam: k(OVAL_CAMS.map, 420, 0.1), dof: { blur: 3, focus: OVAL.mapWall.pos },
    scene: ({ f }) => (<>
      <OvalOffice world="boomer" />
      <EuropeMap highlight="germany" arrow={tween(f, [[425, 0], [465, 1]], (u) => u)} pos={OVAL.mapWall.pos} rotY={OVAL.mapWall.rotY} width={1.7} />
    </>),
  },
  {
    id: "doc", from: 480, to: 510, look: "interior", cam: k(OVAL_CAMS.doc, 480, 0.1),
    scene: ({ f }) => (<>
      <OvalOffice world="boomer" />
      <Document signed={tween(f, [[480, 0.3], [495, 1]])} stamp={tween(f, [[497, 0], [505, 1]], (u) => u)} />
    </>),
  },
  {
    id: "cal", from: 510, to: 540, look: "interior", cam: k(OVAL_CAMS.calendar, 510, 0.1),
    scene: ({ f }) => (<>
      <OvalOffice world="genx" calendar={null} />
      <WallCalendar spinFrom={2026} spinTo={1985} t={tween(f, [[510, 0], [536, 1]], (u) => u)} />
    </>),
  },
];

ovalShots.push({
  id: "map-easel", from: 570, to: 600, look: "interior", cam: k(OVAL_CAMS.mapEasel, 570, 0.12), dof: { blur: 4, focus: OVAL.mapEasel.pos },
  scene: () => (<>
    <OvalOffice world="boomer" />
    <EuropeMap highlight="germany" arrow={1} mount="easel" pos={OVAL.mapEasel.pos} rotY={OVAL.mapEasel.rotY} width={1.5} />
    <Card gen="boomer" pos={[1.6, 0, 0.5]} expr="smug" />
  </>),
});
const hookShots: Shot[] = WORLDS.map((w) => {
  const L = WH_LOOK[w];
  return {
    id: `hook-${w}`, from: 540, to: 570, look: L.look, grade: L.grade, bloom: L.bloom,
    cam: WH_CAMS.stripeDrift(540, 570), dof: { blur: 3, focus: [0, 1.0, WH_MARKS.stripe[2]] },
    scene: () => (<><WhiteHouse world={w} framing="stripe" /><Card gen={GEN[w]} pos={WH_MARKS.stripe} expr="smug" /></>),
  };
});

export const WhiteHouseTest: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= 540 && f < 570) return <WhStripeStack shots={hookShots} />;
  return <Shots shots={[...whShots, ...ovalShots]} />;
};
