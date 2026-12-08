// Test composition for the Millennial locations and props of video 01 (owner of this file: the Millennial-locations
// agent). Three shots back to back:
//   0..59     L5 house exterior, crane down from the roof onto him holding the keys up        (still: frame 56)
//   60..119   L6 empty room, slow pull-back from him on the floor to the whole empty room    (still: frame 116)
//   120..209  PLAZA lineup: the shredder pops up, the loan document feeds in, strips fly      (still: frame 160, shredCam)
// inputProps { shredCam: true } swaps the lead's scene-4 camera for the suggested low shredCam().
import React from "react";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { Card, SeatedCard, GenId, headTop } from "../../../engine/cast";
import { MoneyCounter } from "../../../engine/labels";
import { LookRig } from "../../../engine/rig";
import type { V3 } from "../../../engine/camera";
import { HouseExterior, HOUSE, HOUSE_CAMS } from "../locations/HouseExterior";
import { EmptyRoom, ROOM, ROOM_CAMS } from "../locations/EmptyRoom";
import { Plaza, PLAZA } from "../locations/Plaza";
import { Briefcase } from "../props/Briefcase";
import { Shredder, SHRED, shredKicks, shredCam } from "../props/Shredder";

export const MILL_TEST_FRAMES = 210;
const SH0 = 124;                                   // shredder pop frame
const SHRED_POS: V3 = [0.39, 0, 1.12];
const ROW: { gen: GenId; x: number }[] = [{ gen: "alpha", x: -1.17 }, { gen: "z", x: -0.39 }, { gen: "millennial", x: 0.39 }, { gen: "boomer", x: 1.17 }];
const useShredCam = () => !!(getInputProps() as { shredCam?: boolean }).shredCam;

const SHOTS = (alt: boolean): Shot[] => [
  {
    id: "house", from: 0, to: 60, look: "day",
    cam: HOUSE_CAMS.craneDown(4, 48), dof: HOUSE_CAMS.dof(4, 48),
    scene: ({ cam }) => (
      <>
        <HouseExterior />
        <Card gen="millennial" pos={HOUSE.mill} pose="holdUp" prop="keys" expr="smug" castShadow />
        <MoneyCounter pos={headTop("millennial", HOUSE.mill, { camPos: cam.pos })} value={20} size={0.12} popAt={30} />
      </>
    ),
  },
  {
    id: "room", from: 60, to: 120, look: "interior",
    cam: ROOM_CAMS.pullBack(60, 56), dof: ROOM_CAMS.dof(60, 56),
    scene: ({ f }) => (
      <>
        <EmptyRoom f={f} />
        <SeatedCard gen="millennial" seat={ROOM.mill} floorY={0} pose="floor" expr="sad" />
        <MoneyCounter pos={ROOM.counter} value={0} size={0.1} state="loss" />
      </>
    ),
  },
  {
    id: "shred", from: 120, to: 210, look: "day",
    cam: alt ? [{ f: 120, ...shredCam(SHRED_POS) }] : [{ f: 120, pos: [0.6, 0.95, 2.6], look: [0.39, 1.15, 0.3], fov: 36, push: 0.35 }],
    kicks: shredKicks(SH0),
    dof: { blur: 12, focus: [0.39, 1.1, 0.5] },
    scene: ({ f, cam }) => (
      <>
        <LookRig sunWorld={[0.6, 0.55, 0.58]} shadowSize={16} target={[0, 0, -3]} keyI={3.4} fillI={0.55} />
        <Plaza shade={[PLAZA.bench[0] + 0.6, 3.4, PLAZA.bench[2] + 2.2]} />
        {ROW.map(({ gen, x }) => {
          const me = gen === "millennial", pos: V3 = [x, 0, me ? 0.32 : 0];
          return (
            <group key={gen}>
              <Card gen={gen} pos={pos} expr={me ? [[0, "neutral"], [SH0 + SHRED.feed0 + 6, "happy"], [SH0 + SHRED.feed1 + 4, "cry"]] : gen === "boomer" ? "judge" : "neutral"} />
              <Briefcase pos={[x, 0, 0.72]} open={1} glow={0.4} scale={0.85} />
              {me ? <MoneyCounter pos={headTop(gen, pos, { camPos: cam.pos })} value={f < SH0 + SHRED.feed1 ? 1_000_000 : 912_600} state={f < SH0 + SHRED.feed1 ? "normal" : "loss"} stateAt={SH0 + SHRED.feed1} size={0.12} /> : null}
            </group>
          );
        })}
        <Shredder pos={SHRED_POS} t={f - SH0} />
      </>
    ),
  },
];

export const MillennialTest: React.FC = () => <Shots shots={SHOTS(useShredCam())} />;
