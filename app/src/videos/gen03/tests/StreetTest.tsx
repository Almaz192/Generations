// Video 03 street location test (composition Gen03Street), not part of the video. One short shot per framing, 30 f
// each, with placeholder cards / extras on the marks (the real kids, pigeon and beagle come from the cast agents).
//   0 hook crane (MIXED)      30 hook porch lineup (MIXED)   60 1962 porch          90 1962 aerial
//   120 1984 lamp warm-up     150 1984 garage roof           180 1984 mom porch     210 1984 five Jennifers wide
//   240 2026 lawn pull        270 2026 window rise           300.. lamp close-ups e62 e84 e02 e17 e26, 2017 LED neighbour
//   480.. the era car by the hero house e62 e84 e02 e17 e26 · 630 2026 garage front (cobwebbed bike, charger cable)
// Stills (tag street): see the report; e.g. 0 29 | 35 | 75 | 92 119 | 125 149 | 160 | 200 | 239 | 241 269 | 271 299 | 315 345 375 405 435 465
import React from "react";
import { Shots, Shot } from "../../../engine/Stage";
import { Card, SeatedCard } from "../../../engine/cast";
import { Crowd, CrowdPerson } from "../../../engine/crowd";
import { ERA_GRADE } from "../eras";
import type { Era } from "../timeline";
import { Street, STREET, STREET_CAMS, TIME_LOOK, DEFAULT_TIME, HOOK_ERAS, lampAt, LOOP_FRAME, AERIAL_RIG, carList } from "../locations/Street";
import type { V3 } from "../../../engine/camera";

export const STREET_TEST_FRAMES = 660;
const kid = (pos: V3, pose: CrowdPerson["pose"], id: CrowdPerson["id"] = "womanBlonde", outfit: CrowdPerson["outfit"] = "casual", expr: CrowdPerson["expr"] = "happy"): CrowdPerson => ({ id, outfit, pose, pos, scale: 0.72, expr, seed: Math.round(pos[0] * 10) });
const S = (i: number) => i * 30;

const shots: Shot[] = [
  { id: "hook-crane", from: S(0), to: S(1), look: "sunset", grade: ERA_GRADE.e26, cam: STREET_CAMS.s1Crane(S(0), 28),
    scene: ({ f }) => (<>
      <Street era="e26" houseEras={HOOK_ERAS} lamp={lampAt("e26", f, S(0) + 14)} rigOverrides={{ shadowSize: 40, target: [-8, 0, 8] }} />
      <Crowd people={[kid(STREET.hookKids.ball, "raiseHand", "manYoung"), kid(STREET.hookKids.bmx, "stand", "womanCurly"), kid(STREET.hookKids.scooter, "glanceL", "manDark"), kid(STREET.hookKids.skate, "stand", "womanLong")]} />
      <SeatedCard gen="alpha" seat={STREET.hero.windowSeat} scale={0.92} />
    </>) },
  { id: "hook-lineup", from: S(1), to: S(2), look: "sunset", grade: ERA_GRADE.e26, cam: STREET_CAMS.s2Lineup(S(1), 28),
    scene: () => (<>
      <Street era="e26" houseEras={HOOK_ERAS} lamp={1} rigOverrides={{ shadowSize: 50, target: [-25, 0, 6] }} />
      <Crowd people={STREET.storyPorches.slice(0, 4).map((p, i) => ({ id: (["manOld", "womanCurly", "womanBun", "womanBlonde"] as const)[i], outfit: "casual" as const, pose: "raiseHand" as const, pos: p, expr: "neutral" as const, seed: i }))} />
      <Card gen="millennial" pos={STREET.storyPorches[4]} pose="shrug" expr="smug" />
    </>) },
  { id: "porch62", from: S(2), to: S(3), look: "sunset", grade: ERA_GRADE.e62, cam: STREET_CAMS.s3Porch(S(2), 28), dof: { blur: 6 },
    scene: () => (<><Street era="e62" rigOverrides={{ shadowSize: 14, target: [0, 0, 2] }} /><Card gen="boomer" pos={STREET.hero.dad62} expr="judge" /></>) },
  { id: "aerial62", from: S(3), to: S(4), look: "sunset", grade: ERA_GRADE.e62, cam: STREET_CAMS.s4Aerial(S(3), 28),
    scene: () => (<><Street era="e62" aerial rigOverrides={AERIAL_RIG} /><Card gen="alpha" pos={STREET.farBoy} scale={0.8} expr="shock" /></>) },
  { id: "lamp84", from: S(4), to: S(5), look: "night", grade: ERA_GRADE.e84, cam: STREET_CAMS.s6Rise(S(4), 28),
    scene: ({ f }) => (<><Street era="e84" lamp={lampAt("e84", f, S(4) + 2)} rigOverrides={{ shadowSize: 20 }} /><Crowd people={[kid(STREET.jennifers.bmx, "glanceR", "womanBlonde", "casual", "neutral")]} /></>) },
  { id: "roof84", from: S(5), to: S(6), look: "night", grade: ERA_GRADE.e84, cam: STREET_CAMS.s7Roof(S(5), 28),
    scene: () => (<><Street era="e84" lamp={1} rigOverrides={{ shadowSize: 16, target: [7, 2, 0] }} /><Crowd people={STREET.hero.garageRoof.map((p, i) => kid(p, "sitRelax", (["womanBlonde", "manYoung", "womanCurly", "manDark"] as const)[i]))} /></>) },
  { id: "mom84", from: S(6), to: S(7), look: "night", grade: ERA_GRADE.e84, cam: STREET_CAMS.s8Mom(S(6), 28), dof: { blur: 6 },
    scene: () => (<><Street era="e84" lamp={1} /><Crowd people={[{ id: "womanCurly", outfit: "casual", pose: "raiseHand", pos: STREET.hero.mom84, expr: "shock", seed: 3 }]} /></>) },
  { id: "jen84", from: S(7), to: S(8), look: "night", grade: ERA_GRADE.e84, cam: STREET_CAMS.s9Wide(S(7), 28),
    scene: () => (<><Street era="e84" lamp={1} rigOverrides={{ shadowSize: 40 }} />
      <Crowd people={[kid(STREET.jennifers.bmx, "stand"), kid(STREET.jennifers.skates, "glanceL", "womanLong"), kid(STREET.jennifers.rope, "raiseHand", "womanCurly"), kid(STREET.jennifers.roof, "sitRelax", "womanBun"), kid(STREET.jennifers.tree, "sitRelax", "womanSilver")]} /></>) },
  { id: "lawn26", from: S(8), to: S(9), look: "sunset", grade: ERA_GRADE.e26, cam: STREET_CAMS.s17Pull(S(8), 28),
    scene: () => (<><Street era="e26" rigOverrides={{ shadowSize: 18, target: [0, 0, 3] }} /><Card gen="millennial" pos={STREET.hero.dad26} pose="shrug" expr="sad" /></>) },
  { id: "window26", from: S(9), to: S(10), look: "sunset", grade: ERA_GRADE.e26, cam: STREET_CAMS.s19Rise(S(9), 28),
    scene: () => (<><Street era="e26" lamp={1} rigOverrides={{ shadowSize: 18, target: [-2, 0, 4] }} /><SeatedCard gen="alpha" seat={STREET.hero.windowSeat} scale={0.92} expr="happy" /></>) },
  ...(["e62", "e84", "e02", "e17", "e26"] as Era[]).map((era, i): Shot => ({
    id: `lamp-${era}`, from: S(10 + i), to: S(11 + i), look: TIME_LOOK[DEFAULT_TIME[era]], grade: ERA_GRADE[era], cam: STREET_CAMS.lampClose(S(10 + i), STREET.lamp.top[era]),
    scene: () => <><Street era={era} lamp={1} rigOverrides={{ shadowSize: 20, target: [-3.6, 0, 10] }} /><Pigeon at={STREET.lamp.top[era]} /></>,
  })),
  { id: "lamp-e17-led", from: S(15), to: S(16), look: "night", grade: ERA_GRADE.e17,
    cam: STREET_CAMS.lamps17(S(15)),
    scene: () => <><Street era="e17" lamp={1} rigOverrides={{ shadowSize: 30 }} /><Pigeon at={STREET.lamp.top.e17} /></> },
  // the era car near the hero house (curb; 2026 in the driveway with the charger cable)
  ...(["e62", "e84", "e02", "e17", "e26"] as Era[]).map((era, i): Shot => {
    const c = carList(era).find((q) => q.id === "hero")!, p = c.pos;
    return { id: `car-${era}`, from: S(16 + i), to: S(17 + i), look: TIME_LOOK[DEFAULT_TIME[era]], grade: ERA_GRADE[era],
      cam: [{ f: S(16 + i), pos: era === "e26" ? [p[0] + 7.5, 2.2, p[2] + 8.5] : [p[0] + 6.5, 2.0, p[2] + 8.5], look: [p[0], 0.9, p[2]], fov: 38, push: 0.1 }],
      scene: () => <Street era={era} lamp={DEFAULT_TIME[era] === "dusk" ? 1 : 0} rigOverrides={{ shadowSize: 14, target: [p[0], 0, p[2]] }} /> };
  }),
  { id: "garage26", from: S(21), to: S(22), look: "sunset", grade: ERA_GRADE.e26,
    cam: [{ f: S(21), pos: [12.6, 1.5, 6.2], look: [8.6, 0.7, -0.9], fov: 42, push: 0.1 }],
    scene: () => <Street era="e26" rigOverrides={{ shadowSize: 12, target: [8, 0, 0] }} /> },
];
/** placeholder pigeon (grey block) standing on the lamp-top mark, to check the mark */
const Pigeon: React.FC<{ at: V3 }> = ({ at }) => <mesh position={[at[0], at[1] + 0.09, at[2]]}><boxGeometry args={[0.12, 0.18, 0.26]} /><meshStandardMaterial color="#8a8d94" /></mesh>;
void LOOP_FRAME;

export const StreetTest: React.FC = () => <Shots shots={shots} />;
