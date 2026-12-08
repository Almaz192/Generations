// Video 06 act file - owner: agent D (only writer). 2015, Gen Z: hoverboard.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { ease } from "../../../engine/camera";
import { Card, SeatedCard } from "../../../engine/cast";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson } from "../../../engine/crowd";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { Garage, G15, Hoverboard } from "../locations/d15";
import { NewsScreen, NewsTV, newsGlow } from "../locations/d15/tv15";
import { LivingRoom } from "../locations/living";
import { RoomExtension } from "../locations/d15/extend";
import { LIVING_MARKS as LM, tvScreen } from "../locations/living";
import { clamp01, lerp3 } from "./common";
import { pose, expr, eid, outf } from "../locations/b/castB";

const at = T.at;
const sh = (id: string, from: number, to: number, rest: Omit<Shot, "id" | "from" | "to">): Shot => ({ id, from, to, look: "interior", grade: ERA_GRADE.e15, bloom: 0.5, ...rest });

export const act15 = (): Shot[] => [...rideShots(), ...newsShots(), ...garageShots()];

const LIGHT_M = LM.light.morning;
const Living: React.FC<{ f: number; mode?: "news" | "parade"; coffee?: boolean }> = ({ f, mode = "news", coffee = true }) => (
  <LivingRoom era="e15" tod="morning" coffee={coffee} tvScreen={<NewsScreen beats={NB} mode={mode} />} tvGlow={mode === "news" ? newsGlow(f, NB) : "#f2f6ff"} />
);

// ================================================================ s10: the ride
const S10B = B.s10 + 88;                       // cut on the ride to the low 3/4 view (before "board on two wheels")
/** her path across the living room (toward the open front, past the tree), a smooth curve through waypoints */
const PATH: V3[] = [[1.15, 0, -1.05], [1.1, 0, 0.5], [0.8, 0, 1.9], [0.4, 0, 3.0]];
const pathAt = (u: number): V3 => {
  const k = clamp01(u) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(k)), t = k - i;
  const q = (a: number, b: number, c: number, d: number) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const P = (j: number) => PATH[Math.max(0, Math.min(PATH.length - 1, j))];
  return [q(P(i - 1)[0], P(i)[0], P(i + 1)[0], P(i + 2)[0]), 0, q(P(i - 1)[2], P(i)[2], P(i + 1)[2], P(i + 2)[2])];
};
const RIDE_N = B.s11 - B.s10;
const rideU = (f: number) => 0.02 + 0.96 * ((f - B.s10) / RIDE_N);
const ridePos = (f: number): V3 => pathAt(rideU(f));
function girlRide(f: number): CrowdPerson {
  const p = ridePos(f);
  const bob = Math.sin((f - B.s10) * 0.22) * 0.006;
  return { id: eid("kidZ"), outfit: outf("xmasPJ"), variant: 1, pose: pose("hoverRide"), frame: 0, expr: expr(f < at("itself") ? "excited" : "happy"), pos: [p[0], bob, p[2]], seed: 9, gain: LIGHT_M.gain, tint: LIGHT_M.tint };
}
function rideShots(): Shot[] {
  const gp = (f: number) => ridePos(f);
  const scene = ({ f }: { f: number }) => (<>
    <Living f={f} mode="parade" />
    <RoomExtension />
    <Crowd people={[girlRide(f)]} maxNear={2} shadow={0.6} cull={false} />
  </>);
  return [
    sh("s10a", B.s10, S10B, {
      xfade: ERA_XFADE, grade: eraGradeIn("e15", "e98", B.s10),
      cam: [{ f: B.s10, pos: (f) => { const p = gp(f); return [p[0] + 0.55, 1.2, p[2] + 4.2]; }, look: (f) => { const p = gp(f); return [p[0] - 0.05, 0.85, p[2]]; }, fov: 56 }],
      dof: { blur: 6, focus: (f) => { const p = gp(f); return [p[0], 0.9, p[2]]; } }, scene,
    }),
    sh("s10b", S10B, B.s11, {
      cam: [{ f: S10B, pos: (f) => { const p = gp(f); return [p[0] - 0.9, 0.85, p[2] + 3.3]; }, look: (f) => { const p = gp(f); return [p[0], 0.95, p[2]]; }, fov: 54 }],
      dof: { blur: 7, focus: (f) => { const p = gp(f); return [p[0], 0.9, p[2]]; } }, scene,
    }),
  ];
}

// ================================================================ s11: the news (ONE shot, slow push-in, no pan)
// Owner rule: TV and family readable at once. A long lens from the front of the room; a second news TV (own mesh, on a
// console) stands left of centre, the family on the sofa at the right third. Watching -> shocked at SHOCK.
const NB = { lower: B.news - 4, footage: B.news - 2, fire: at("catch") - 8, sting: B.news - 6 };
const SEATS = LM.sofaSeats;
const SOFA_X = LM.sofa.frontX - 0.28;           // soles of a seated card (sit contract: hips 0.437 m above the soles)
const SHOCK = at("catch") - 2;                  // faces go from watching to shocked
const TV2: V3 = [0.5, 0, -0.4];
function newsShots(): Shot[] {
  const people = (f: number): CrowdPerson[] => {
    const sk = f >= SHOCK;
    return [
      { id: eid("dad15"), outfit: outf("dad2015"), variant: 0, pose: pose("sofaSit"), frame: sk ? 1 : 0, expr: expr(sk ? "shock" : "neutral"), pos: [SOFA_X, 0, SEATS[2][2]], seed: 5, gain: 0.9, tint: "#e6ecfb", look: -0.8 },
      { id: eid("kidZ"), outfit: outf("xmasPJ"), variant: 1, pose: pose("holdBoard"), frame: 0, expr: expr(sk ? "shock" : "neutral"), pos: [SOFA_X, 0, SEATS[0][2]], seed: 9, gain: 0.9, tint: "#e6ecfb", look: -0.8 },
    ];
  };
  const scene = ({ f }: { f: number }) => (<>
    <LivingRoom era="e15" tod="morning" coffee={false} tvGlow={newsGlow(f, NB)} />
    <RoomExtension />
    <NewsTV pos={TV2} rotY={0.1} beats={NB} />
    <Crowd people={people(f)} maxNear={3} shadow={0.6} cull={false} />
    <SeatedCard gen="x" seat={SEATS[1]} pose="sit" expr={f >= SHOCK ? "shock" : "neutral"} tint="#e6ecfb" gain={0.92} look={-0.8} floorY={0} />
  </>);
  return [
    sh("s11", B.s11, B.s12, {
      cam: [{
        f: B.s11,
        pos: (f) => lerp3([-0.6, 1.3, 3.9], [-0.55, 1.25, 3.4], ease.inOut(clamp01((f - B.s11) / (B.s12 - B.s11)))),
        look: [1.5, 0.95, -0.55],
        fov: 62,
      }],
      dof: { blur: 3, focus: [1.0, 0.9, 0.3] }, scene,
    }),
  ];
}

// ================================================================ s12: the garage (two shots)
const S12B = at("next") + 5;                    // cut to the extinguisher close-up
const T_EXT = B.extinguisher;
const DAD_FROM: V3 = [-0.45, 0, -0.9], DAD_TO: V3 = [0.1, 0, -1.9];
const DROP = at("next") - 12;                   // Dad lets go: the board leaves his hands (and lands at DROP + 14)
function dadAt(f: number): CrowdPerson {
  const k = clamp01((f - B.s12) / (DROP - 4 - B.s12)), e = k * k * (3 - 2 * k);
  const pos = lerp3(DAD_FROM, DAD_TO, e);
  const bob = k < 1 && k > 0 ? Math.abs(Math.sin((f - B.s12) * 0.33)) * 0.012 : 0;
  const carry = f < DROP;
  return { id: eid("dad15"), outfit: outf("dad2015"), variant: 0, pose: pose(carry ? "carryBoard" : "stand"), frame: 0, expr: expr("deadpan"), pos: [pos[0], bob, pos[2]], seed: 5, gain: G15.light.dad.gain, tint: G15.light.dad.tint };
}
function girlAt(): CrowdPerson {
  return { id: eid("kidZ"), outfit: outf("xmasPJ"), variant: 1, pose: pose("doorSad"), frame: 0, expr: expr("sad"), pos: G15.girl, seed: 9, gain: G15.light.girl.gain, tint: G15.light.girl.tint, look: -0.5 };
}
/** the 3D board appears in Dad's hands (where the drawn one was) when he lets go and is lowered next to the extinguisher */
function boardAt(f: number): { pos: V3; tilt: [number, number]; rotY: number } | null {
  if (f < DROP) return null;
  const d = dadAt(f).pos, hand: V3 = [d[0] + 0.05, 0.78, d[2] + 0.35];
  const k = clamp01((f - DROP) / 14), e = k * k * (3 - 2 * k);
  const to = G15.board;
  return { pos: [hand[0] + (to[0] - hand[0]) * e, hand[1] * (1 - e * e), hand[2] + (to[2] - hand[2]) * e], tilt: [0, 0], rotY: 0.2 * e };
}
function garageShots(): Shot[] {
  const scene = ({ f }: { f: number }) => {
    const b = boardAt(f);
    return (<>
      <Garage />
      <Crowd people={[dadAt(f), girlAt()]} maxNear={4} shadow={0.7} cull={false} />
      {b ? <Hoverboard pos={b.pos} rotY={b.rotY} tilt={b.tilt} glow={0.4} /> : null}
    </>);
  };
  return [
    sh("s12a", B.s12, S12B, {
      cam: [{ f: B.s12, pos: [0.85, 1.25, 2.9], look: [0.85, 0.85, -2.2], fov: 50 }, { f: B.s12 + 4, dur: S12B - B.s12 - 4, pos: [0.95, 1.25, 2.8], look: [0.95, 0.85, -2.2], fov: 50 }],
      dof: { blur: 5, focus: [0.5, 1.0, -2.0] }, scene,
    }),
    sh("s12b", S12B, B.s13, {
      cam: [{ f: S12B, pos: [1.75, 0.85, 0.6], look: [0.65, 0.3, -2.5], fov: 44 }, { f: S12B + 2, dur: T_EXT - S12B, pos: [1.4, 0.5, -0.1], look: [0.62, 0.2, -2.58], fov: 40, push: 0.1 }],
      dof: { blur: 10, focus: [0.7, 0.35, -2.7] }, scene,
    }),
  ];
}
