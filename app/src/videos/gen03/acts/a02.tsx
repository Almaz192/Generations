// Video 03, act 2002 (millennials): the friend's living room lit by the CRT, mom in the kitchen, the brick phone on the
// carpet: "1 missed call" -> "3 missed calls" -> the boy bolts. Shots s10a, s10b, s11, s12 (timeline.ts beats).
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { cycleFrame, extraMpu, extraInfo } from "../../../engine/crowd";
import type { CrowdPerson, ExtraId } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { LivingRoom02, Kitchen02, ROOM_CAMS, R02, K02 } from "../locations/rooms";
import { BrickPhone, SCREEN_CAMS, brickLcd } from "../locations/screens";
import type { BrickPhoneProps } from "../locations/screens";
import { People, along, keyAt, ramp } from "./common";

/** the brick phone on the carpet in front of the boy (antenna toward the back wall, a little turned) */
export const PH02: BrickPhoneProps = { pos: [-0.1, 0.004, 1.12], yaw: -0.3, tilt: 0.03 };
const BOY: V3 = R02.boy, FRIEND: V3 = R02.friend;
const TV_LIGHT = R02.light.boy, TV_LIGHT2 = R02.light.friend;

/** world face point of an extra at its soles pos (pose / frame) */
export function extraFace(id: ExtraId, pos: V3, pose = "stand", frame = 0): V3 {
  const h = extraInfo(id, pose, frame).head, mpu = extraMpu(id);
  return [pos[0], pos[1] + (500 - h.cy) * mpu, pos[2]];
}

/** the two boys gaming on the carpet (f = absolute frame); `react` adds the 3-missed-calls reaction + the bolt */
function boys(f: number, react = false): CrowdPerson[] {
  const mash = cycleFrame(f, 2, 4), mash2 = cycleFrame(f, 2, 5, 2);
  let boy: CrowdPerson = { id: "kidMill", outfit: "kid02", pose: "sitGamepad", frame: mash, expr: "grin", pos: BOY, gain: TV_LIGHT.gain, tint: TV_LIGHT.tint };
  let friend: CrowdPerson = { id: "boy02", outfit: "kid02", variant: 1, pose: "sitGamepad", frame: mash2, expr: "happy", pos: FRIEND, gain: TV_LIGHT2.gain, tint: TV_LIGHT2.tint };
  if (react) {
    const look = f >= B.three2 + 10 ? -0.5 : 0;               // he glances at the phone
    const expr = keyAt(f, [[0, "grin"], [B.three2 + 10, "neutral"], [B.three2 + 22, "uhoh"], [B.grounded - 10, "shock"]] as [number, string][]);
    const up = B.grounded - 2, go = B.grounded + 3;
    if (f < up) boy = { ...boy, frame: f < B.three2 + 10 ? mash : 0, expr: expr as CrowdPerson["expr"], look };
    else if (f < go) boy = { ...boy, pose: "stand", frame: 0, expr: "shock", look: -0.5 };
    else {
      const u = ramp(f, go, go + 22);                          // he bolts for the door (screen-left)
      boy = { ...boy, pose: "run", frame: cycleFrame(f, 4, 2), expr: "uhoh", flip: true, pos: along(R02.exit, u * 0.75) };
    }
    if (f >= B.grounded + 4) friend = { ...friend, frame: 0, expr: "shock" };
  }
  return [boy, friend];
}

export function act02(): Shot[] {
  const S = B;
  const s11cam = SCREEN_CAMS.brickMacro(PH02, S.s11, { fov: 30, push: 0.16 });
  const face = extraFace("kidMill", BOY, "sitGamepad", 0);
  const pullAt = S.three2 + 16;
  return [
    {
      id: "s10a", from: S.s10a, to: S.s10b, xfade: ERA_XFADE, look: "interior", grade: eraGradeIn("e02", "e84", S.s10a), bloom: 0.7,
      cam: [{ f: S.s10a, pos: [-0.45, 1.3, 2.15], look: [0.1, 0.42, -0.45], fov: 46, push: 0.22 }],
      dof: { blur: 6, focus: [-0.2, 0.62, 0.2] },
      scene: ({ f, lf }) => (<>
        <LivingRoom02 lf={lf} controllers="none" />
        <People people={boys(f)} />
        <BrickPhone {...PH02} state="idle" />
      </>),
    },
    {
      id: "s10b", from: S.s10b, to: S.s11, look: "interior", grade: ERA_GRADE.e02, bloom: 0.6,
      ...ROOM_CAMS.s10b(S.s10b),
      scene: ({ f }) => (<>
        <Kitchen02 />
        <People people={[{ id: "mom02", outfit: "mom2002", pose: f < S.called - 6 ? "phoneEar" : "tapFingers", frame: cycleFrame(f, 2, 3), expr: "bored", pos: K02.mom, gain: K02.light.mom.gain, tint: K02.light.mom.tint }]} />
      </>),
    },
    {
      id: "s11", from: S.s11, to: S.s12, look: "interior", grade: ERA_GRADE.e02, bloom: 0.6,
      cam: s11cam, dof: { blur: 13, focus: () => brickLcd(PH02) },
      scene: ({ f, lf }) => (<>
        <LivingRoom02 lf={lf + 90} controllers="none" />
        <People people={boys(f).map((p, i) => (i === 0 && f >= S.missed + 4 && f < S.missed + 16 ? { ...p, look: -0.5, frame: 0 } : p))} />
        <BrickPhone {...PH02} state={[[S.s11, "ringing"], [S.missed, "missed1"]]} vibrate={[[S.s11, S.missed - 2]]} caller="Mom" clock="7:42" />
      </>),
    },
    {
      id: "s12", from: S.s12, to: S.s13, look: "interior", grade: ERA_GRADE.e02, bloom: 0.6,
      // phone macro -> focus pull + tilt to his face -> when he jumps up, a quick smooth pull back so the bolt to the
      // door reads (he and the shocked friend stay in frame)
      cam: [...SCREEN_CAMS.brickPull(PH02, face, S.s12, pullAt, 30, { fov: 30, fov1: 40, rise: 0.16, below: 0.12 }),
        { f: S.grounded - 16, dur: 18, pos: [0.78, 1.02, 1.62], look: [-0.6, 0.8, -0.8], fov: 48, push: 0.1 }],
      dof: { blur: (f: number) => (f < S.grounded - 16 ? 13 : 13 - 8 * ramp(f, S.grounded - 16, S.grounded + 2)), focus: (f: number) => (f < S.grounded - 16 ? SCREEN_CAMS.brickFocus(PH02, face, pullAt)(f) : [-0.4, 1.0, -0.2] as V3) },
      scene: ({ f, lf }) => (<>
        <LivingRoom02 lf={lf + 140} controllers="none" />
        <People people={boys(f, true)} />
        <BrickPhone {...PH02} state={[[S.s12, "missed2"], [S.three2 + 2, "missed3"]]} vibrate={[[S.s12, S.three2 + 10]]} caller="Mom" clock="7:43" />
      </>),
    },
  ];
}
