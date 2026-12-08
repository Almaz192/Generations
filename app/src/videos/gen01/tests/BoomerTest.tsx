// Gen01LocBoomer: test reel for the Boomer locations and props (BankInterior L7, RV, FloridaRoad L8).
//   0-89    bank: slow orbit around the Boomer at the counter, bell slap at f 28, $1,000,000 steady
//   90-179  plaza: the RV rolls in along the street behind the lineup, brakes, honks (f 152); Boomer holds up the keys
//   180-239 macro push-in on the bumper sticker (RV parked in the plaza)
//   240-389 Florida road at sunset: the RV drives away toward the sun, the camera follows and lets it go
//   390-419 RV hero 3/4 front view, parked in the plaza street (door side)
import React from "react";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { useStage } from "../../../engine/context";
import { LookRig } from "../../../engine/rig";
import { Card, headTop } from "../../../engine/cast";
import { MoneyCounter } from "../../../engine/labels";
import { ease } from "../../../engine/camera";
import type { V3 } from "../../../engine/camera";
import { Plaza } from "../locations/Plaza";
import { ROW } from "../LookTest";
import { BANK, BANK_RIG, BankInterior, bankOrbitCam, bellDing } from "../locations/BankInterior";
import { FloridaRoad, FLORIDA_RIG, floridaCam, floridaDrive, rvCounterPoint } from "../locations/FloridaRoad";
import { RV, makePath, rvDrive, rvHonk, stickerCam, RV_POINTS, rvToWorld } from "../props/RV";

export const BOOMER_TEST_FRAMES = 420;

/** the RV's way along the plaza street (z -15..-10): from off-screen left to a stop behind the lineup, heading +x */
export const PLAZA_RV = { path: makePath([[-40, 0, -11.75], [0, 0, -11.75], [20, 0, -11.75]]), stopDist: 43 };
const plazaRV = (f: number) => rvDrive(PLAZA_RV.path, f, [[96, 0], [150, PLAZA_RV.stopDist]], ease.out);

const BankCast: React.FC = () => {
  const { cam, f } = useStage();
  const pos = BANK.boomer;
  return (
    <>
      <Card gen="boomer" pos={pos} expr="neutral" />
      <MoneyCounter size={0.13} pos={headTop("boomer", pos, { camPos: cam.pos })} value={1_000_000} state={bellDing(f, 28) > 0.3 ? "gold" : "normal"} stateAt={28} popAt={-10} />
    </>
  );
};
const PlazaCast: React.FC = () => {
  const { cam } = useStage();
  return (
    <>
      {ROW.map(({ gen, x }) => {
        const pos: V3 = [x, 0, 0];
        const boomer = gen === "boomer";
        return (
          <group key={gen}>
            <Card gen={gen} pos={pos} expr={boomer ? "happy" : gen === "millennial" ? "judge" : "shock"} pose={boomer ? "holdUp" : undefined} prop={boomer ? "keys" : undefined} />
            <MoneyCounter size={0.13} pos={headTop(gen, pos, { camPos: cam.pos })} value={boomer ? 350_000 : 1_000_000} />
          </group>
        );
      })}
    </>
  );
};
const PlazaRig: React.FC = () => <LookRig sunWorld={[0.6, 0.55, 0.58]} shadowSize={20} target={[0, 0, -6]} keyI={3.4} keyColor="#fff1d6" fillI={0.55} />;

const parked = plazaRV(200);
const shots: Shot[] = [
  {
    id: "bank", from: 0, to: 90, look: "bank",
    cam: bankOrbitCam(0, 90), kicks: [[28, 0.6]],
    dof: { blur: 9, focus: [BANK.boomer[0], 1.35, BANK.boomer[2]] },
    scene: () => (
      <>
        <LookRig {...BANK_RIG} />
        <BankInterior bellAt={[28]} />
        <BankCast />
      </>
    ),
  },
  {
    id: "plaza-rv", from: 90, to: 180, look: "day",
    cam: [{ f: 90, pos: [-1.4, 0.85, 8.6], look: [1.6, 1.95, -8], fov: 44, push: 0.12 }],
    dof: { blur: 4, focus: [1.2, 1.2, 0] },
    scene: ({ f }) => (
      <>
        <PlazaRig />
        <Plaza />
        <PlazaCast />
        <RV {...plazaRV(f)} honk={rvHonk(f, 152)} lights={0.2} />
      </>
    ),
  },
  {
    id: "sticker", from: 180, to: 240, look: "day",
    cam: stickerCam(parked, 180, 240),
    dof: { blur: 16, focus: rvToWorld(parked, RV_POINTS.sticker) },
    scene: () => (
      <>
        <PlazaRig />
        <Plaza />
        <PlazaCast />
        <RV {...parked} lights={0.2} />
      </>
    ),
  },
  {
    id: "florida", from: 240, to: 390, look: "sunset",
    cam: floridaCam(250, 390),
    dof: { blur: 3, focus: (f) => { const s = floridaDrive(f, 250, 390); return [s.pos[0], 1.2, s.pos[2] + 3.5]; } },
    scene: ({ f }) => {
      const s = floridaDrive(f, 250, 390);
      return (
        <>
          <LookRig {...FLORIDA_RIG} />
          <FloridaRoad />
          <RV {...s} lights={1} />
          <MoneyCounter size={0.5} pos={rvCounterPoint(s)} value={0} state="loss" stateAt={-30} />
        </>
      );
    },
  },
  {
    id: "rv-hero", from: 390, to: 420, look: "day",
    cam: [{ f: 390, pos: [14.5, 1.25, -6.6], look: [4.6, 1.7, -11.8], fov: 40, push: 0.2 }],
    dof: { blur: 3, focus: [5.0, 1.5, -11.0] },
    scene: () => (
      <>
        <PlazaRig />
        <Plaza />
        <RV {...parked} lights={0.3} />
      </>
    ),
  },
];

/** inputProps { cam: { pos, look, fov? } } overrides every shot's camera (debug views of the sets) */
const dbg = () => (getInputProps() as { cam?: { pos: V3; look: V3; fov?: number } }).cam;
export const BoomerTest: React.FC = () => {
  const c = dbg();
  return <Shots shots={c ? shots.map((s) => ({ ...s, cam: [{ f: s.from, pos: c.pos, look: c.look, fov: c.fov ?? 50 }], dof: undefined })) : shots} />;
};
