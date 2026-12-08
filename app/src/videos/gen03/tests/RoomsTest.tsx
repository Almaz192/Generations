// Gen03Rooms (test, not the edit): the interiors + backyard party of video 03 with placeholder cards (adult extras /
// main cast scaled to teens; the real kid cards + phones come from other agents), one shot per served shot, 40 frames
// each, era grades on (e02 / e17), looks "interior" / "night". Stills (tag rooms): frame 20 of each shot (+ 10 / 30).
//   0 s10a · 40 s10b · 80 s11 · 120 s12 (focus pull) · 160 s13 (OTS on her phone) · 200 s13 wide · 240 s14a ·
//   280 s14b · 320 s15 · 360 s16 · 400 s10a cutaway (the CRT game)
// inputProps { noExtras: true } skips the extras (while characters/styles/extras.js is being edited elsewhere).
import React from "react";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { Card, SeatedCard } from "../../../engine/cast";
import { Crowd, CrowdPerson } from "../../../engine/crowd";
import type { V3 } from "../../../engine/camera";
import { ERA_GRADE } from "../eras";
import { LivingRoom02 } from "../locations/rooms/living02";
import { Kitchen02 } from "../locations/rooms/kitchen02";
import { LivingRoom17 } from "../locations/rooms/living17";
import { Bedroom17 } from "../locations/rooms/bedroom17";
import { ROOM_CAMS, CamSuggestion } from "../locations/rooms/cams";
import { B17, K02, R02, R17 } from "../locations/rooms/layout";
import { PlaceholderPhone, PlaceholderSmartphone } from "../locations/rooms/placeholders";
import { BackyardParty, PARTY17, PARTY_CAMS17, backyardPeople } from "../locations/party";

const L = 40;
const at = (i: number) => i * L;
const NOX = !!(getInputProps() as { noExtras?: boolean }).noExtras;
const sh = (id: string, i: number, c: CamSuggestion, look: Shot["look"], grade: Shot["grade"], scene: Shot["scene"]): Shot => ({ id, from: at(i), to: at(i + 1), cam: c.cam, dof: c.dof, look, grade, scene, bloom: 0.7 });
const Extras: React.FC<{ people: CrowdPerson[]; maxNear?: number }> = ({ people, maxNear = 4 }) => (NOX ? null : <Crowd people={people} maxNear={maxNear} shadow={0.6} />);

const Boys02: React.FC<{ expr?: string }> = ({ expr = "happy" }) => (
  <>
    <SeatedCard gen="millennial" pose="floor" seat={R02.boy} floorY={0} height={1.5} expr={expr} gain={R02.light.boy.gain} tint={R02.light.boy.tint} />
    <Extras people={[{ id: "manYoung", outfit: "casual", pose: "sitRelax", expr: "happy", pos: R02.friendBag, scale: 0.84, seed: 4, gain: R02.light.friend.gain, tint: R02.light.friend.tint }]} />
  </>
);
const g17 = (p: { gain: number; tint: string }) => ({ gain: p.gain, tint: p.tint });
const mid = ([a, b]: [V3, V3], t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const SHOTS: Shot[] = [
  sh("s10a", 0, ROOM_CAMS.s10a(at(0)), "interior", ERA_GRADE.e02, ({ lf }) => (<><LivingRoom02 lf={lf} /><Boys02 /><PlaceholderPhone pos={R02.phoneSpot} /></>)),
  sh("s10b", 1, ROOM_CAMS.s10b(at(1)), "interior", ERA_GRADE.e02, () => (<><Kitchen02 /><Extras people={[{ id: "womanCurly", outfit: "casual", pose: "stand", expr: "bored", pos: K02.mom, seed: 2, ...g17(K02.light.mom) }]} /></>)),
  sh("s11", 2, ROOM_CAMS.s11(at(2)), "interior", ERA_GRADE.e02, ({ lf }) => (<><LivingRoom02 lf={lf + 80} /><Boys02 /><PlaceholderPhone pos={R02.phoneSpot} lit /></>)),
  sh("s12", 3, ROOM_CAMS.s12(at(3)), "interior", ERA_GRADE.e02, ({ lf }) => (<><LivingRoom02 lf={lf + 120} /><Boys02 expr="shock" /><PlaceholderPhone pos={R02.phoneSpot} lit /></>)),
  sh("s13", 4, ROOM_CAMS.s13ots(at(4)), "interior", ERA_GRADE.e17, () => (<><LivingRoom17 /><PlaceholderSmartphone pos={R17.phoneHold} rot={[-0.75, Math.PI, 0]} /></>)),
  sh("s13wide", 5, ROOM_CAMS.s13wide(at(5)), "interior", ERA_GRADE.e17, () => (<><LivingRoom17 /><SeatedCard gen="x" pose="sip" seat={R17.mom} floorY={0} expr="neutral" {...g17(R17.light.mom)} /></>)),
  sh("s14a", 6, ROOM_CAMS.s14a(at(6)), "interior", ERA_GRADE.e17, () => (<><Bedroom17 pillowLift={0.6} />
    <Card gen="z" pos={B17.hider} height={1.56} expr="smug" {...g17(B17.light.girls)} />
    <Extras people={[{ id: "womanBlonde", outfit: "casual", pose: "glanceR", expr: "happy", pos: B17.friend, scale: 0.9, seed: 3, ...g17(B17.light.girls) }]} /></>)),
  sh("s14b", 7, PARTY_CAMS17.s14b(at(7)), "night", ERA_GRADE.e17, ({ lf }) => (<><BackyardParty lf={lf} crowd={!NOX} people={backyardPeople({ lf })} />
    <Card gen="z" pos={mid(PARTY17.arriveA, 0.75)} height={1.56} expr="happy" {...g17(PARTY17.light.girls)} />
    <Extras people={[{ id: "womanBlonde", outfit: "casual", pose: "stand", expr: "happy", pos: mid(PARTY17.arriveB, 0.75), scale: 0.9, seed: 3, ...g17(PARTY17.light.girls) }]} /></>)),
  sh("s15", 8, PARTY_CAMS17.s15(at(8)), "night", ERA_GRADE.e17, ({ lf }) => (<><BackyardParty lf={lf + 40} crowd={!NOX} />
    <Card gen="z" pos={PARTY17.dancer} height={1.56} pose="vlog" expr="happy" {...g17(PARTY17.light.girls)} />
    <Extras people={[{ id: "womanBlonde", outfit: "party", pose: "phoneUp", expr: "happy", pos: PARTY17.dancerFriend, scale: 0.9, seed: 3, ...g17(PARTY17.light.girls) }]} /></>)),
  sh("s16", 9, ROOM_CAMS.s16(at(9)), "interior", ERA_GRADE.e17, () => (<><LivingRoom17 /><SeatedCard gen="x" pose="sit" seat={R17.mom} floorY={0} expr="judge" {...g17(R17.light.momPhone)} /></>)),
  sh("s10aScreen", 10, ROOM_CAMS.s10aScreen(at(10)), "interior", ERA_GRADE.e02, ({ lf }) => (<><LivingRoom02 lf={lf} /></>)),
];
export const ROOMS_TEST_FRAMES = SHOTS[SHOTS.length - 1].to;
export const RoomsTest: React.FC = () => <Shots shots={SHOTS} />;
