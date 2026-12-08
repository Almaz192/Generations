// Gen03Kids (60 f): test of the video 03 kids / era adults (characters/styles/extras.js) and animals (<Animal>) on a
// plain lawn at sunset, 1962 grade. Not part of the video.
//   0-29  : the 1962 street game: the boomer boy freezes with the ball, a playmate runs, dad whistles, the beagle runs in
//   30-59 : 1984: Gen X girl on the BMX looks up, a Jennifer skates past, the pigeon on a post, mom yells
import React, { useMemo } from "react";
import * as THREE from "three";
import { Shots, Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { useStage } from "../../../engine/context";
import { Crowd, CrowdPerson, cycleFrame } from "../../../engine/crowd";
import { Animal } from "../../../engine/animals";
import { ERA_GRADE } from "../eras";

export const KIDS_TEST_FRAMES = 60;

const Lawn: React.FC = () => {
  const o = useMemo(() => ({
    grass: new THREE.MeshStandardMaterial({ color: "#6f9a4e", roughness: 0.95 }),
    walk: new THREE.MeshStandardMaterial({ color: "#c9c1b0", roughness: 0.9 }),
    wood: new THREE.MeshStandardMaterial({ color: "#7a5a3c", roughness: 0.85 }),
  }), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={o.grass} receiveShadow><planeGeometry args={[80, 80]} /></mesh>
      <mesh position={[0, 0.004, -2.2]} rotation-x={-Math.PI / 2} material={o.walk} receiveShadow><planeGeometry args={[30, 1.3]} /></mesh>
      <mesh position={[0.35, 0.6, -2.4]} material={o.wood} castShadow receiveShadow><boxGeometry args={[0.12, 1.2, 0.12]} /></mesh>
    </group>
  );
};

const Game62: React.FC = () => {
  const { f } = useStage();
  const people: CrowdPerson[] = [
    { id: "kidBoomer", outfit: "kid62", pose: f < 15 ? "holdBall" : "dropBall", expr: "shock", pos: [-0.7, 0, 0.6] },
    { id: "boy62a", outfit: "kid62", pose: "run", frame: cycleFrame(f, 4, 3), expr: "happy", variant: 1, pos: [0.5 + f * 0.02, 0, -0.4] },
    { id: "boy62b", outfit: "kid62", pose: "stand", expr: "uhoh", variant: 2, pos: [1.0, 0, 0.2], flip: true },
    { id: "dad62", outfit: "dad1962", pose: "whistle", frame: cycleFrame(f, 2, 8), expr: f % 16 < 8 ? "neutral" : "puff", pos: [-2.0, 0, -1.6] },
  ];
  return (<>
    <Crowd people={people} />
    <Animal kind="beagle" pose="run" frame={cycleFrame(f, 4, 3)} pos={[-1.4 + f * 0.03, 0, 1.3]} />
    <Animal kind="beagle" pose="sit" frame={cycleFrame(f, 2, 6)} pos={[-2.6, 0, -1.4]} flip />
    <Animal kind="pigeon" pose={f < 15 ? "idle" : "fluff"} pos={[0.35, 1.2, -2.34]} shadow={0} />
  </>);
};
const Street84: React.FC = () => {
  const { f } = useStage();
  const people: CrowdPerson[] = [
    { id: "kidX", outfit: "kid84", pose: f < 44 ? "bmx" : "bmxStop", frame: cycleFrame(f, 2, 5), expr: f < 44 ? "happy" : "shock", pos: [-0.4, 0, 0.5] },
    { id: "jenBangs", outfit: "kid84", pose: "skate", frame: cycleFrame(f, 2, 8), expr: "happy", variant: 4, pos: [1.2 - (f - 30) * 0.012, 0, -0.5], flip: true },
    { id: "jenPigtails", outfit: "kid84", pose: "jumpRope", frame: cycleFrame(f, 2, 6), expr: "happy", variant: 2, pos: [-1.6, 0, -0.8] },
    { id: "mom84", outfit: "mom1984", pose: "yellCupped", frame: cycleFrame(f, 2, 8), expr: "yell", pos: [-0.45, 0, -2.9] },
  ];
  return (<>
    <Crowd people={people} />
    <Animal kind="pigeon" pose={(["idle", "headL", "idle", "headR"] as const)[cycleFrame(f, 4, 8)]} pos={[0.35, 1.2, -2.34]} shadow={0} />
  </>);
};

const scene62 = () => (<><LookRig look="sunset" sunWorld={[-0.6, 0.35, 0.5]} /><Lawn /><Game62 /></>);
const scene84 = () => (<><LookRig look="sunset" sunWorld={[-0.6, 0.25, 0.5]} /><Lawn /><Street84 /></>);
const SHOTS: Shot[] = [
  { id: "kids-62", from: 0, to: 30, look: "sunset", grade: ERA_GRADE.e62, cam: [{ f: 0, pos: [-0.6, 1.3, 6.6], look: [-0.7, 0.8, -0.4], fov: 46, push: 0.2 }], scene: scene62 },
  { id: "kids-84", from: 30, to: KIDS_TEST_FRAMES, look: "sunset", grade: ERA_GRADE.e84, cam: [{ f: 30, pos: [0.1, 1.1, 5.6], look: [0, 0.85, -0.6], fov: 46, push: 0.2 }], scene: scene84 },
];

export const KidsTest: React.FC = () => <Shots shots={SHOTS} />;
