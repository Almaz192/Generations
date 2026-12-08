// Act 5, GEN ALPHA'S AMERICA, 9 PM (54.99 .. 71.92 s, look game): "Gen Alpha's America: Robux is the national
// currency. Homework is illegal. Every phone in the country gets swapped for an iPad. At nine p.m., the president
// addresses the nation. The whole speech is two words: 'Six, seven!' Wall Street crashes before he puts his hands down."
//   a-wh        the voxel White House at night under the world title
//   a-bill      a dollar bill spins and pops into our own game coin (pop on "national")
//   a-books     schoolbooks fly into a giant shredder
//   a-phones    phones pour into a giant bin; a-tablets: the citizens' line gets plain tablets (loot drops) on "iPad"
//   a-addr-*    PRESIDENTIAL ADDRESS: LIVE on every screen: living room, office, car, screen-plaza (clock 9:00 PM)
//   a-podium    the press room, slow push on the kid at the podium; a-67: close, the 6-7 gesture + the giant "6 7"
//   a-stock     the trading board bleeds red; a-map: the US map blacks out coast to coast, black to the last frame
//               (the last frame is black: the video loops into the hook's stripes at frame 0)
import React from "react";
import { AbsoluteFill } from "remotion";
import { Card } from "../../../engine/cast";
import { tween } from "../../../engine/camera";
import type { Shot } from "../../../engine/Stage";
import { WH_MARKS } from "../locations/WhiteHouse";
import {
  AlphaRig, AlphaNight, lampRing, BillToCoin, billCam, billKicks, BookShred, bookCam, bookKicks, PhoneDump, phoneCams, phoneKicks, PHONE,
  AddressScreens, ADDRESS_CAMS, AddressRig, Podium67, PodiumRig, podiumCams, podiumKicks, SixSevenOverlay, StockCrash, StockRig, stockCams,
  stockKicks, USMapBlackout, mapCams, MapRig,
} from "../locations/alpha";
import type { AddressPlace } from "../locations/alpha";
import { B } from "../timeline";
import { AlphaWhiteHouseNight } from "./common";

const LOOK = "game" as const;
const LINE_LAMPS = lampRing().filter(([x, z]) => !(x > 1.2 && x < 5 && z > -1.5));
export const A_TABLETS = B.ipad - 10;
const BOOK_T0 = B.homework - 4;            // BookShred local 0 (the shredder pops up just before the cut)
const PLACES: AddressPlace[] = ["living", "office", "car", "plaza"];
const ADDR_LEN = Math.round((B.podium - B.address) / 4);
export const A_67 = B.six - 2;             // cut to the close-up for the gesture
const SIX_AT = B.six - B.podium;           // Podium67 local frame of the gesture start (t = f - B.podium)
const SEVEN_AT = B.seven - B.podium;
export const A_STOCK_T0 = B.wall;           // StockCrash local 0 (the plunge lands just before "crashes")
export const A_MAP = B.wall + 40;
const MAP_SPEED = 1.5;                     // USMapBlackout timeline compressed into the last 1.6 s (black at the last frame)

const address = (place: AddressPlace, i: number): Shot => {
  const from = B.address + i * ADDR_LEN, to = i === 3 ? B.podium : from + ADDR_LEN;
  return {
    id: `a-addr-${place}`, from, to, look: LOOK, cam: ADDRESS_CAMS[place](from, to), dof: { blur: place === "plaza" ? 3 : 8 },
    scene: ({ f }) => (<><AddressRig place={place} /><AddressScreens t={f - B.address} place={place} /></>),
  };
};

export const ALPHA_SHOTS: Shot[] = [
  {
    id: "a-wh", from: B.alpha, to: B.robux, look: LOOK,
    cam: [{ f: B.alpha, pos: [2.5, 1.5, 64], look: [0, 7.0, 0], fov: 44, push: 0.16, track: [-0.05, 0, 0] }],
    dof: { blur: 4, focus: [0, 1.2, WH_MARKS.full[2]] },
    scene: ({ f }) => (<>
      <AlphaWhiteHouseNight f={f} />
      <Card gen="alpha" pos={WH_MARKS.full} expr="smug" />
    </>),
  },
  {
    id: "a-bill", from: B.robux, to: B.homework, look: LOOK, cam: billCam(B.robux), kicks: billKicks(B.robux), dof: { blur: 9, focus: [0, 1.7, 0] },
    scene: ({ f }) => (<><AlphaRig /><AlphaNight f={f} /><BillToCoin t={f - B.robux} /></>),
  },
  {
    id: "a-books", from: B.homework, to: B.phones, look: LOOK, cam: bookCam(B.homework), kicks: bookKicks(BOOK_T0), dof: { blur: 7, focus: [0, 1.9, 0] },
    scene: ({ f }) => (<><AlphaRig /><AlphaNight f={f} /><BookShred t={f - BOOK_T0} /></>),
  },
  {
    id: "a-phones", from: B.phones, to: A_TABLETS, look: LOOK, cam: phoneCams.pour(B.phones), kicks: phoneKicks(B.phones), dof: { blur: 6, focus: [0, 2.0, 0] },
    scene: ({ f }) => (<><AlphaRig /><AlphaNight f={f} lamps={LINE_LAMPS} /><PhoneDump t={f - B.phones} /></>),
  },
  {
    id: "a-tablets", from: A_TABLETS, to: B.address, look: LOOK, cam: phoneCams.line(A_TABLETS), dof: { blur: 6, focus: [3.1, 1.2, 6.5] },
    scene: ({ f }) => (<><AlphaRig /><AlphaNight f={f} lamps={LINE_LAMPS} /><PhoneDump t={f - A_TABLETS + PHONE.give0 - 6} /></>),
  },
  ...PLACES.map(address),
  {
    id: "a-podium", from: B.podium, to: A_67, look: LOOK, cam: podiumCams.medium(B.podium),
    dof: { blur: 9, focus: [0, 1.3, -0.5] },
    scene: ({ f }) => (<><PodiumRig /><Podium67 t={f - B.podium} sixAt={SIX_AT} /></>),
  },
  {
    id: "a-67", from: A_67, to: B.wall, look: LOOK, cam: podiumCams.close(A_67), kicks: podiumKicks(B.podium, SIX_AT, SEVEN_AT),
    dof: { blur: 8, focus: [0, 1.4, -0.5] },
    scene: ({ f }) => (<><PodiumRig /><Podium67 t={f - B.podium} sixAt={SIX_AT} /></>),
    // the giant "6 7" slams on the words, holds, then lifts off so the swinging hands read before the crash
    overlay: ({ f }) => (
      <AbsoluteFill style={{ opacity: tween(f, [[B.seven + 26, 1], [B.seven + 34, 0]]) }}>
        <SixSevenOverlay t={f - B.podium} six={SIX_AT} seven={SEVEN_AT} scale={0.92} />
      </AbsoluteFill>
    ),
  },
  {
    id: "a-stock", from: B.wall, to: A_MAP, look: LOOK, cam: stockCams.floor(B.wall), kicks: stockKicks(A_STOCK_T0), dof: { blur: 5, focus: [0, 4.4, -6] },
    scene: ({ f }) => (<><StockRig /><StockCrash t={f - A_STOCK_T0} /></>),
  },
  {
    id: "a-map", from: A_MAP, to: B.end, look: LOOK, cam: mapCams.top(A_MAP, B.end), dof: { blur: 0 },
    scene: ({ f }) => (<><MapRig /><USMapBlackout t={Math.round((f - A_MAP) * MAP_SPEED * 2) / 2} /></>),
  },
];
