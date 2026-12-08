// Gen Z's places in the edit: her phone (chatbot → $NUGGET → ×10 chart), quitting on a livestream in her room, and,
// a year later, the "HOW I GOT RICH" course in the same room with the crashed chart on the monitor.
import React from "react";
import { useStage } from "../../engine/context";
import { Card, headTop } from "../../engine/cast";
import { MoneyCounter } from "../../engine/labels";
import { LookRig } from "../../engine/rig";
import type { V3 } from "../../engine/camera";
import type { Shot } from "../../engine/Stage";
import { Phone, FlyingBadge, ScreenKind } from "./locations/PhoneScreens";
import { StreamRoom, STREAM } from "./locations/StreamRoom";
import { B, counterAt } from "./timeline";

/** neon bedroom light, warm-white key = the ring light on her */
const Rig: React.FC = () => (
  <LookRig look="interior" sunWorld={[0.08, 0.28, 1]} target={[0, 1, 0]} keyI={0.7} fillI={0.45} sky="#7a5cff" ground="#2a1640" bg="#120a26" fog={["#2a1450", 15, 120]} envI={0.55} shadowSize={4} />
);
const SOFT = { from: "neon" as const, to: "interior" as const, t: 0.45 };

const PH: V3 = [0.14, 1.36, 0.5];
const phoneShot = (id: string, from: number, to: number, screen: ScreenKind, rot: V3, beats: Record<string, number>, o: { dist?: number; roll?: number; xfade?: number } = {}): Shot => ({
  id, from, to, look: "neon", xfade: o.xfade,
  cam: [{ f: from, pos: [PH[0] + 0.02, PH[1] + 0.01, PH[2] + (o.dist ?? 0.36)], look: [PH[0], PH[1] - 0.004, PH[2]], fov: 30, roll: o.roll ?? 0, push: 0.12 }],
  dof: { blur: 15, focus: PH }, bloom: 0.6,
  scene: ({ lf }) => (<><Rig /><StreamRoom ring={false} t={lf} /><Phone screen={screen} t={lf} pos={PH} rot={rot} handTint="#f6e4ee" opts={{ beats }} /></>),
});

const Lc = (x: number) => x - B.phone, Lo = (x: number) => x - B.coin, Lh = (x: number) => x - B.chart;
export const PHONE_SHOTS: Shot[] = [
  phoneShot("phone-chat", B.phone, B.coin, "chat", [-0.06, 0.08, 0.02],
    { type0: 4, send: 34, dots: 40, answer: Lc(B.index) - 2, sub: Lc(B.index) + 10, pie: Lc(B.index) + 12, thumbIn: Lc(B.swipe) - 12, press: Lc(B.swipe) - 4, swipe: Lc(B.swipe) }, { xfade: 8 }),
  phoneShot("phone-coin", B.coin, B.chart, "coin", [-0.05, -0.06, -0.04], { thumbIn: Lo(B.allIn) - 12, tap: Lo(B.allIn), release: Lo(B.allIn) + 5 }, { roll: -3 }),
  phoneShot("phone-chart", B.chart, B.ten + 14, "chart", [-0.08, 0.05, 0.03], { rise: Lh(B.ten) - 4, exit: Lh(B.ten) + 10, slam: Lh(B.ten) + 11 }, { dist: 0.38 }),
];

const ZCounter: React.FC = () => {
  const { f, cam } = useStage();
  const c = counterAt("z", f);
  return <MoneyCounter size={0.12} pos={headTop("z", STREAM.mark, { camPos: cam.pos })} value={c.value} state={c.state} stateAt={c.stateAt} />;
};

const c = STREAM.cams;
export const STREAM_SHOT: Shot = {
  id: "stream", from: B.stream, to: B.forNow, look: "neon", grade: SOFT,
  cam: [{ f: B.stream, pos: c.thruRing.pos, look: c.thruRing.look, fov: c.thruRing.fov, push: 0.18 }],
  dof: { blur: c.thruRing.blur, focus: c.thruRing.focus }, bloom: 0.7,
  scene: ({ lf, cam }) => (
    <>
      <Rig />
      <StreamRoom t={lf} />
      <Card gen="z" pos={STREAM.mark} pose={[[0, "wave"], [B.toss, "toss"], [B.toss + 3, "wave"]]} expr={[[0, "happy"], [B.toss, "laugh"]]} />
      <ZCounter />
      <FlyingBadge t={lf} size={0.17} flight={{ from: STREAM.tossFrom, to: [cam.pos[0] - 0.2, cam.pos[1] - 0.04, cam.pos[2] + 0.1], t0: B.toss - B.stream, dur: 16, spin: 0.3, roll: 1.2, arc: 0.04 }} />
    </>
  ),
};

export const YEAR_STREAM_SHOT: Shot = {
  id: "y-z", from: B.yZ, to: B.yMill, look: "neon", grade: SOFT,
  cam: [{ f: B.yZ, pos: c.later.pos, look: c.later.look, fov: c.later.fov, push: 0.15 }],
  dof: { blur: c.later.blur, focus: c.later.focus }, bloom: 0.7,
  scene: ({ f, lf }) => (
    <>
      <Rig />
      <StreamRoom later t={lf} monitor={{ screen: "crash", t: lf, opts: { beats: { drop: B.crash - B.yZ, slam: B.crash - B.yZ + 14 } } }} />
      <Card gen="z" pos={STREAM.mark} pose={[[0, "default"], [B.course - 6, "point"]]} expr={[[0, "neutral"], [B.crash, "shock"], [B.course - 6, "happy"]]} />
      {f >= B.yZ ? <ZCounter /> : null}
    </>
  ),
};
