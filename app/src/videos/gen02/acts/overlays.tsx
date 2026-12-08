// Video 02 screen layer over the whole edit (DOM, absolute frames, each element hides itself outside its range):
// a channel-switch static on every world cut, the world title + clock tag on each world's opening shot (the clock's
// hands spin from the previous world's time), the NEW LAW stamps, and the 9:00 PM clock on the address.
// Gen Z's REJECTED / PASSED and the "6 7" live in their own shots' overlays (locations/genz, acts/alpha).
import React from "react";
import { WorldTitle, Clock, LawStamp, WorldSwitch } from "../../../engine/overlays";
import { FRIDAY_LAYOUT } from "../locations/millennial";
import { B } from "../timeline";
import { X_STAMP } from "./genx";
import { M_FRIDAY_LAND, M_OFFICE } from "./millennial";

/** world openings: cut frame, world, clock time, previous time, title y, how long the title holds */
const OPEN = [
  { at: B.boomer, w: "boomer", time: "8 AM", from: undefined, y: 560, until: B.declare - 6 },
  { at: B.genx, w: "x", time: "11 AM", from: "8 AM", y: 560, until: B.law - 4 },
  { at: B.mill, w: "millennial", time: "2 PM", from: "11 AM", y: 520, until: B.yoga - 4 },
  { at: B.genz, w: "z", time: "6 PM", from: "2 PM", y: 520, until: B.vlog - 4 },
  { at: B.alpha, w: "alpha", time: "9 PM", from: "6 PM", y: 520, until: B.robux - 4 },
] as const;

export const Gen02Overlays: React.FC = () => (
  <>
    {OPEN.map((o) => <WorldSwitch key={`sw-${o.w}`} at={o.at} to={o.w} />)}
    {OPEN.map((o) => <WorldTitle key={`t-${o.w}`} world={o.w} at={o.at + 2} until={o.until} y={o.y} />)}
    {OPEN.map((o) => <Clock key={`c-${o.w}`} world={o.w} time={o.time} from={o.from} pop at={o.at + 4} until={o.until + 2} />)}
    {/* laws */}
    <LawStamp text="NEW LAW: IT'S 1985" at={X_STAMP} until={B.highway - 3} y={1420} />
    <LawStamp text="NEW LAW: NEW NATIONAL ANTHEM" at={B.anthem + 2} until={B.anthem + 44} y={330} scale={0.82} />
    <LawStamp text="NEW LAW: NATIONAL YOGA" at={B.yogaLaw} until={B.friday - 3} y={360} scale={0.85} />
    <LawStamp text="MENTAL HEALTH DAY" variant="mental" at={M_FRIDAY_LAND + 1} until={M_OFFICE + 6} y={FRIDAY_LAYOUT.stampY} scale={0.9} />
    {/* 9 PM sharp: the address */}
    <Clock world="alpha" time="9:00 PM" at={B.nine - 2} until={B.podium - 4} spin={12} scale={1.2} seed={21} />
  </>
);
