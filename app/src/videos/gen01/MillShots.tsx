// Millennial's places in the edit: the house he finally buys (L5) and, a year later, its empty living room (L6).
import React from "react";
import { Card, SeatedCard, headTop } from "../../engine/cast";
import { MoneyCounter } from "../../engine/labels";
import type { Shot } from "../../engine/Stage";
import { HouseExterior, HOUSE, HOUSE_CAMS } from "./locations/HouseExterior";
import { EmptyRoom, ROOM, ROOM_CAMS } from "./locations/EmptyRoom";
import { B, counterAt } from "./timeline";

export const HOUSE_SHOT: Shot = {
  id: "house", from: B.house, to: B.toast, look: "day", cam: HOUSE_CAMS.craneDown(B.house, B.toast - B.house - 6), dof: HOUSE_CAMS.dof(B.house, B.toast - B.house - 6),
  scene: ({ f, cam }) => {
    const c = counterAt("millennial", f);
    return (
      <>
        <HouseExterior />
        <Card gen="millennial" pos={HOUSE.mill} pose="holdUp" prop="keys" expr={[[0, "cry"], [B.keys - 4, "happy"]]} castShadow />
        <MoneyCounter pos={headTop("millennial", HOUSE.mill, { camPos: cam.pos })} value={c.value} state={c.state} stateAt={c.stateAt} size={0.13} />
      </>
    );
  },
};

export const YEAR_ROOM_SHOT: Shot = {
  id: "y-mill", from: B.yMill, to: B.yBoomer, look: "interior", cam: ROOM_CAMS.pullBack(B.yMill, B.yBoomer - B.yMill), dof: ROOM_CAMS.dof(B.yMill, B.yBoomer - B.yMill),
  scene: ({ f }) => (
    <>
      <EmptyRoom f={f} />
      <SeatedCard gen="millennial" seat={ROOM.mill} floorY={0} pose="floor" expr="sad" />
      <MoneyCounter pos={ROOM.counter} value={0} size={0.1} />
    </>
  ),
};
