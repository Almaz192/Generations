// Gen Alpha (video 02, 9 PM) set pieces test: one shot per piece, not part of the video.
//   0-60 bill -> coin | 60-150 books -> shredder | 150-230 phones pour | 230-300 tablet line |
//   300-330 address living | 330-360 office | 360-390 car | 390-450 plaza | 450-540 podium + "6 7" | 540-620 stock crash |
//   620-700 USA map blackout
// Stills: 12 26 40 | 88 108 | 180 210 | 252 280 | 315 | 345 | 375 | 420 | 456 461 464 480 | 548 560 580 | 626 652 676
import React from "react";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import {
  AlphaRig, AlphaNight, lampRing, BillToCoin, billCam, billKicks, BookShred, bookCam, bookKicks, PhoneDump, phoneCams, PHONE,
  AddressScreens, ADDRESS_CAMS, AddressRig, Podium67, PodiumRig, podiumCams, podiumKicks, SixSeven, PODIUM, StockCrash, StockRig, stockCams, stockKicks,
  USMapBlackout, mapCams, MapRig,
} from "../locations/alpha";
import type { AddressPlace } from "../locations/alpha";

export const ALPHA_TEST_FRAMES = 700;
const LINE_LAMPS = lampRing().filter(([x, z]) => !(x > 1.2 && x < 5 && z > -1.5));

const address = (place: AddressPlace, from: number, to: number): Shot => ({
  id: `addr-${place}`, from, to, look: "game", cam: ADDRESS_CAMS[place](from, to), dof: { blur: place === "plaza" ? 3 : 8 },
  scene: ({ lf }) => (<><AddressRig place={place} /><AddressScreens t={lf} place={place} /></>),
});

const shots: Shot[] = [
  {
    id: "bill", from: 0, to: 60, look: "game", cam: billCam(0), kicks: billKicks(0), dof: { blur: 9, focus: [0, 1.7, 0] },
    scene: ({ f, lf }) => (<><AlphaRig /><AlphaNight f={f} /><BillToCoin t={lf} /></>),
  },
  {
    id: "books", from: 60, to: 150, look: "game", cam: bookCam(60), kicks: bookKicks(60), dof: { blur: 7, focus: [0, 1.9, 0] },
    scene: ({ f, lf }) => (<><AlphaRig /><AlphaNight f={f} /><BookShred t={lf} /></>),
  },
  {
    id: "phones", from: 150, to: 230, look: "game", cam: phoneCams.pour(150), dof: { blur: 6, focus: [0, 2.0, 0] },
    scene: ({ f, lf }) => (<><AlphaRig /><AlphaNight f={f} lamps={LINE_LAMPS} /><PhoneDump t={lf} /></>),
  },
  {
    id: "tablets", from: 230, to: 300, look: "game", cam: phoneCams.line(230), dof: { blur: 6, focus: [3.1, 1.2, 6.5] },
    scene: ({ f, lf }) => (<><AlphaRig /><AlphaNight f={f} lamps={LINE_LAMPS} /><PhoneDump t={lf + PHONE.give0 - 8} /></>),
  },
  address("living", 300, 330), address("office", 330, 360), address("car", 360, 390), address("plaza", 390, 450),
  {
    id: "podium", from: 450, to: 540, look: "game", cam: podiumCams.medium(450), kicks: podiumKicks(450),
    dof: { blur: (f) => (f - 450 >= PODIUM.six - 1 ? 0 : 9), focus: [0, 1.3, -0.5] },
    scene: ({ lf }) => (<><PodiumRig /><Podium67 t={lf} /><SixSeven t={lf} /></>),
  },
  {
    id: "stock", from: 540, to: 620, look: "game", cam: stockCams.floor(540), kicks: stockKicks(540), dof: { blur: 5, focus: [0, 4.4, -6] },
    scene: ({ lf }) => (<><StockRig /><StockCrash t={lf} /></>),
  },
  {
    id: "map", from: 620, to: 700, look: "game", cam: (getInputProps() as { mapCam?: string }).mapCam === "roll" ? mapCams.roll(620, 700) : mapCams.top(620, 700), dof: { blur: 0 },
    scene: ({ lf }) => (<><MapRig /><USMapBlackout t={lf} /></>),
  },
];

export const AlphaTest: React.FC = () => <Shots shots={shots} />;
