// Boomer's places in the edit: the bank hall (L7), the RV in the plaza street + its sticker, and Florida (L8).
import React from "react";
import { useStage } from "../../engine/context";
import { Card, headTop } from "../../engine/cast";
import { MoneyCounter } from "../../engine/labels";
import { LookRig } from "../../engine/rig";
import { ease } from "../../engine/camera";
import type { Shot } from "../../engine/Stage";
import { BankInterior, BANK, BANK_RIG, bankOrbitCam } from "./locations/BankInterior";
import { RV, makePath, rvDrive, rvHonk, rvToWorld, RV_POINTS, stickerCam } from "./props/RV";
import { FloridaRoad, FLORIDA_RIG, floridaDrive, floridaCam, rvCounterPoint } from "./locations/FloridaRoad";
import { B, counterAt } from "./timeline";

/** the RV's way along the plaza street (z -15..-10): from off-screen left to a stop behind the lineup */
const PLAZA_RV = { path: makePath([[-40, 0, -11.75], [0, 0, -11.75], [20, 0, -11.75]]), stopDist: 43 };
const rvIn = B.rv - 6, rvStop = B.rvBought + 18;
export const plazaRV = (f: number) => rvDrive(PLAZA_RV.path, f, [[rvIn, 0], [rvStop, PLAZA_RV.stopDist]], ease.out);
/** the RV in the plaza street from the purchase until the year card (rendered by every plaza shot) */
export const PlazaRV: React.FC = () => {
  const { f } = useStage();
  if (f < rvIn || f >= B.yearCard) return null;
  return <RV {...plazaRV(f)} honk={rvHonk(f, B.rvBought)} lights={0.2} />;
};

const BankBoomer: React.FC = () => {
  const { f, cam } = useStage();
  const c = counterAt("boomer", f);
  return (
    <>
      <Card gen="boomer" pos={BANK.boomer} expr={[[0, "neutral"], [B.manager, "smug"]]} />
      <MoneyCounter size={0.13} pos={headTop("boomer", BANK.boomer, { camPos: cam.pos })} value={c.value} state={c.state} stateAt={c.stateAt} />
    </>
  );
};

export const BANK_SHOT: Shot = {
  id: "bank", from: B.bank, to: B.rv, look: "bank", xfade: 6, cam: bankOrbitCam(B.bank, B.rv), kicks: [[B.manager, 0.7]],
  dof: { blur: 9, focus: [BANK.boomer[0], 1.35, BANK.boomer[2]] },
  scene: () => (<><LookRig {...BANK_RIG} /><BankInterior bellAt={[B.manager]} /><BankBoomer /></>),
};

const parked = plazaRV(rvStop + 30);
export const stickerShot = (scene: Shot["scene"]): Shot => ({
  id: "sticker", from: B.sticker, to: B.turn, look: "day", cam: stickerCam(parked, B.sticker, B.turn),
  dof: { blur: 16, focus: rvToWorld(parked, RV_POINTS.sticker) }, scene,
});

export const FLORIDA_SHOT: Shot = {
  id: "y-boomer", from: B.yBoomer, to: B.who, look: "sunset", cam: floridaCam(B.yBoomer, B.who),
  dof: { blur: 3, focus: (f) => { const s = floridaDrive(f, B.yBoomer, B.who); return [s.pos[0], 1.2, s.pos[2] + 3.5]; } },
  scene: ({ f }) => {
    const s = floridaDrive(f, B.yBoomer, B.who);
    return (<><LookRig {...FLORIDA_RIG} /><FloridaRoad /><RV {...s} lights={1} /><MoneyCounter size={0.5} pos={rvCounterPoint(s)} value={0} /></>);
  },
};
