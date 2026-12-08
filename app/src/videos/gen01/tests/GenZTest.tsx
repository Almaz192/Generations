// Test composition for the Gen Z locations of video 01 (not part of the video): the four phone screens held in hand,
// the through-the-ring livestream shot with the badge toss, the year-later room and a close-up of the ring phone.
// Frames: chat 0-110 · coin 110-190 · chart 190-250 · crash 250-300 · ring 300-390 · later 390-450 · ringPhone 450-500
//         · wide 500-520 (room overview)
import React from "react";
import { Shots, Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { Card } from "../../../engine/cast";
import type { V3 } from "../../../engine/camera";
import { Phone, FlyingBadge, ScreenKind } from "../locations/PhoneScreens";
import { StreamRoom, STREAM } from "../locations/StreamRoom";

export const GENZ_TEST_FRAMES = 520;

// NB: the key colour cannot be passed as <LookRig key=...> (React eats `key`), so the rig starts from "interior"
// (warm-white key = the ring light on her) and overrides the rest toward the neon room.
const Rig: React.FC<{ keyI?: number }> = ({ keyI = 0.7 }) => (
  <LookRig look="interior" sunWorld={[0.08, 0.28, 1]} target={[0, 1, 0]} keyI={keyI} fillI={0.45} sky="#7a5cff" ground="#2a1640" bg="#120a26" fog={["#2a1450", 15, 120]} envI={0.55} shadowSize={4} />
);

/** phone held up close: the room behind it, blurred */
const PH: V3 = [0.14, 1.36, 0.5];
const phoneShot = (id: string, from: number, to: number, screen: ScreenKind, rot: V3, cam: { dx?: number; dy?: number; dist?: number; roll?: number } = {}): Shot => {
  const { dx = 0.02, dy = 0.01, dist = 0.36, roll = 0 } = cam;
  return {
    id, from, to, look: "neon",
    cam: [{ f: from, pos: [PH[0] + dx, PH[1] + dy, PH[2] + dist], look: [PH[0], PH[1] - 0.004, PH[2]], fov: 30, roll, push: 0.12 }],
    dof: { blur: 15, focus: PH },
    bloom: 0.6,
    scene: ({ lf }) => (
      <>
        <Rig />
        <StreamRoom ring={false} t={lf} />
        <Phone screen={screen} t={lf} pos={PH} rot={rot} handTint="#f6e4ee" />
      </>
    ),
  };
};

const c = STREAM.cams;
/** neon grade halfway to interior: keeps her skin from going red under the pink light */
const SOFT = { from: "neon" as const, to: "interior" as const, t: 0.45 };
const TOSS = 38; // local frame of the toss in the ring shot
const SHOTS: Shot[] = [
  phoneShot("chat", 0, 110, "chat", [-0.06, 0.08, 0.02]),
  phoneShot("coin", 110, 190, "coin", [-0.05, -0.06, -0.04], { roll: -3 }),
  phoneShot("chart", 190, 250, "chart", [-0.08, 0.05, 0.03], { dist: 0.38 }),
  phoneShot("crash", 250, 300, "crash", [-0.04, -0.05, -0.02], { dist: 0.37 }),
  {
    id: "ring", from: 300, to: 390, look: "neon", grade: SOFT,
    cam: [{ f: 300, pos: c.thruRing.pos, look: c.thruRing.look, fov: c.thruRing.fov, push: 0.18 }],
    dof: { blur: c.thruRing.blur, focus: c.thruRing.focus },
    bloom: 0.7,
    scene: ({ lf, cam }) => (
      <>
        <Rig />
        <StreamRoom t={lf} />
        <Card gen="z" pos={STREAM.mark} pose={[[300, "wave"], [300 + TOSS, "toss"], [300 + TOSS + 3, "wave"]]} expr={[[300, "happy"], [300 + TOSS, "laugh"]]} />
        <FlyingBadge t={lf} size={0.17} flight={{ from: STREAM.tossFrom, to: [cam.pos[0] - 0.2, cam.pos[1] - 0.04, cam.pos[2] + 0.1], t0: TOSS, dur: 16, spin: 0.3, roll: 1.2, arc: 0.04 }} />
      </>
    ),
  },
  {
    id: "later", from: 390, to: 450, look: "neon", grade: SOFT,
    cam: [{ f: 390, pos: c.later.pos, look: c.later.look, fov: c.later.fov, push: 0.15 }],
    dof: { blur: c.later.blur, focus: c.later.focus },
    bloom: 0.7,
    scene: ({ lf }) => (
      <>
        <Rig />
        <StreamRoom later t={lf} monitor={{ screen: "crash", t: 60 }} />
        <Card gen="z" pos={STREAM.mark} pose="point" expr="smug" />
      </>
    ),
  },
  {
    id: "ringPhone", from: 450, to: 500, look: "neon", grade: SOFT,
    cam: [{ f: 450, pos: c.ringPhone.pos, look: c.ringPhone.look, fov: c.ringPhone.fov, push: 0.2 }],
    dof: { blur: c.ringPhone.blur, focus: c.ringPhone.focus },
    bloom: 0.7,
    scene: ({ lf }) => (
      <>
        <Rig />
        <StreamRoom t={lf + 30} hearts={false} />
      </>
    ),
  },
  {
    id: "wide", from: 500, to: 520, look: "neon", grade: SOFT,
    cam: [{ f: 500, pos: c.wide.pos, look: c.wide.look, fov: c.wide.fov, push: 0.1 }],
    dof: { blur: c.wide.blur, focus: c.wide.focus },
    bloom: 0.7,
    scene: ({ lf }) => (
      <>
        <Rig />
        <StreamRoom t={lf} />
        <Card gen="z" pos={STREAM.mark} pose="wave" expr="happy" />
      </>
    ),
  },
];

export const GenZTest: React.FC = () => <Shots shots={SHOTS} />;
