// Video 08 act file — owner: agent A. s4 [B.s4, B.s5): "They talked about baseball for an hour. He never saw her."
//   Her living room 1962 (the hook's room box, no Christmas), a sunny afternoon. ONE shot, one slow drift from the TV side
//   (left) toward the hall doorway (right): HER DAD in his armchair gestures about the game (delighted), the baseball
//   broadcast on the console TV behind him; the Boomer teen sits stiffly on the sofa edge with his flowers, nodding
//   politely, glazed. On "hour" the starburst clock over the mantel spins a whole hour (the afternoon light warms and
//   drops a little; his flowers wilt). On "never saw her" SHE comes down the stairs in the hall doorway behind him,
//   waves, waits, sags and goes back up — he never looks (his eyes stay on her dad).
// Cast (CAST.md, READY): dad62 armchairTalk (2, excited -> delighted), teenBoomer sofaFlowers (polite nod; shySmile -> glazed,
//   the bouquet wilts after the clock spin), crush62 stairsWave (hopeful -> sad; plain "stand" while on the stairs).
// Sound events (for the mix): baseball on the TV (announcer murmur + crowd, a bat crack at BAT_CRACK) under the whole
//   shot; clock ticking, then the fast whirr of the hands CLOCK_SPIN[0]..CLOCK_SPIN[1] + a soft chime at CLOCK_SPIN[1];
//   her footsteps on the stairs GIRL_IN[0]..GIRL_IN[1]; her little wave (cloth rustle) WAVE[0]..WAVE[1]; footsteps
//   back up from GIRL_OUT.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide } from "../../../engine/camera";
import { Crowd, CrowdPerson, POSE_FRAMES, cycleFrame } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE } from "../eras";
import { LivingRoom8, Bouquet8, RIG_LIVING, baseballFrame, BALL_FRAMES, stepPoint, STAIRS, kidFace, CLOCK_FACE } from "../locations/living";
import { dad62, teenBoomer, crush62, CRUSH_POSE, DAD62_POSE, teenBoomerGrip, teenBoomerReady } from "../locations/living/cast";
import { clamp01, lerp3, keyAt } from "./common";

const G62 = ERA_GRADE.e62;
const S0 = B.s4, S1 = B.s5;

// ---------------------------------------------------------------- beats
/** the clock spins one whole hour around "hour" (4:15 -> 5:15) */
export const CLOCK_SPIN: [number, number] = [B.hour - 3, B.hour + 15];
const spin = (f: number) => { const x = clamp01((f - CLOCK_SPIN[0]) / (CLOCK_SPIN[1] - CLOCK_SPIN[0])); return x * x * (3 - 2 * x); };
const clockTime = (f: number) => 4.25 + spin(f);
/** the bat crack on the TV (the pitch cycle lands its swing here) */
const BALL_STEP = 3;
export const BAT_CRACK = B.baseball + 2;
const ballFrame = (f: number) => baseballFrame((((Math.floor((f - BAT_CRACK) / BALL_STEP) + 5) % BALL_FRAMES) + BALL_FRAMES) % BALL_FRAMES);
/** her: down the stairs into the doorway, waves, sags, back up */
export const GIRL_IN: [number, number] = [B.never - 18, B.never - 2];
export const WAVE: [number, number] = [B.never - 1, B.saw + 8];
export const GIRL_OUT = B.saw + 13;
const SAD_AT = B.saw + 6;

// ---------------------------------------------------------------- people
const dadAt = (f: number): CrowdPerson => dad62("talk", POSE_FRAMES[DAD62_POSE.talk] > 1 ? cycleFrame(f, 2, 7) : 0,
  keyAt<string>(f, [[0, "excited"], [CLOCK_SPIN[1] + 4, "delighted"]]), { look: 0.6 });
const boyAt = (f: number): CrowdPerson => {
  const wilt = f >= CLOCK_SPIN[0] + 8;
  const pose = teenBoomer(0, "shySmile").pose;
  // the polite nod (sofaFlowers frames 0/1): every ~0.6 s before the hour, slower and emptier after it
  const frame = POSE_FRAMES[pose] > 1 ? (wilt ? cycleFrame(f, 2, 14) : cycleFrame(f, 2, 9)) : 0;
  return teenBoomer(frame, keyAt<string>(f, [[0, "shySmile"], [CLOCK_SPIN[0], "bored"]]), { look: -0.6 }, wilt);
};
/** her position: step index k (continuous) over time; a small bob while she walks */
const girlK = (f: number) => {
  if (f < GIRL_OUT) { const x = clamp01((f - GIRL_IN[0]) / (GIRL_IN[1] - GIRL_IN[0])); return 4.6 - 3.6 * (x * x * (3 - 2 * x)); }
  const x = clamp01((f - GIRL_OUT) / 14); return 1 + 3.6 * x * x;
};
const girlAt = (f: number): CrowdPerson | null => {
  if (f < GIRL_IN[0] - 1) return null;   // she is upstairs (out of view behind the wall right of the doorway)
  const k = girlK(f), p = stepPoint(k, 0.02);
  const walking = (f > GIRL_IN[0] && f < GIRL_IN[1]) || f > GIRL_OUT;
  const bob = walking ? Math.abs(Math.sin((f - GIRL_IN[0]) * 0.55)) * 0.018 : 0;
  // feet on the tread under her centre (step floor(k))
  const y = (Math.floor(k) + 1) * STAIRS.rise + bob;
  const waving = f >= WAVE[0] && f < WAVE[1];
  const pose = waving ? "wave" : "stand";
  const frame = waving && POSE_FRAMES[CRUSH_POSE.wave] > 1 ? cycleFrame(f, 2, 4) : 0;
  return crush62([p[0], y, p[2]], frame, f >= SAD_AT ? "sad" : "hopeful", pose, { look: f >= SAD_AT ? 0.5 : -0.4 });
};

// ---------------------------------------------------------------- camera: one slow drift, TV side -> the doorway side
const u = (f: number) => glide((f - S0) / (S1 - S0));
// a WIDE, slow glide (v2): the TV with the game (back-left), dad in the armchair, the boy on the sofa and the hall doorway
// (back-right) stay in frame for the whole shot; the drift is only ~0.3 m sideways + a slight push
const PA: V3 = [-0.24, 1.36, 4.55], PB: V3 = [0.06, 1.36, 4.3];
const LA: V3 = [-0.24, 1.0, -1.2], LB: V3 = [0.02, 1.02, -1.2];
const KEY0 = new THREE.Color(RIG_LIVING.day.keyColor), KEY1 = new THREE.Color("#ffd9a6");

const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const s = spin(f), girl = girlAt(f);
  const people = [dadAt(f), boyAt(f), ...(girl ? [girl] : [])];
  return (
    <LivingRoom8 era="e62" tod="day" clockTime={clockTime(f)} tvScreen={ballFrame(f)} tvLight={0.9}
      rigOverrides={{ keyColor: "#" + KEY0.clone().lerp(KEY1, s).getHexString(), keyI: 1.0 - 0.15 * s }}>
      <Crowd people={people} maxNear={4} shadow={0.6} cull={false} />
      {!teenBoomerReady ? <Bouquet8 grip={teenBoomerGrip(people[1])} face={lerp3(PA, PB, u(f))} wilt={f >= CLOCK_SPIN[0] + 8 ? 1 : 0} scale={1.4} tilt={0.1} /> : null}
    </LivingRoom8>
  );
};

const MID: V3 = lerp3(kidFace(dad62("talk", 0, "excited")), kidFace(teenBoomer(0, "shySmile")), 0.5);
export const act62l = (): Shot[] => [
  {
    id: "s4", from: S0, to: S1, look: "interior", bloom: 0.5, grade: G62,
    cam: [{ f: S0, pos: (f: number) => lerp3(PA, PB, u(f)), look: (f: number) => lerp3(LA, LB, u(f)), fov: (f: number) => 50 - 1.5 * u(f) }],
    dof: { blur: 2.5, focus: (f: number) => lerp3(MID, lerp3(MID, CLOCK_FACE.e62.c, 0.25), u(f)) },
    scene: ({ f }) => <Scene4 f={f} />,
  },
];
