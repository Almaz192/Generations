// EngineTest (90 f): proves the engine end to end. Ground + sky, four cards with counters and name tags, a push-in
// that glides into a dolly, a kick at f 30, DOF on the 2nd card, a slam-in top caption. Not part of any video.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Shots, Shot } from "./Stage";
import { useStage } from "./context";
import { LookRig } from "./rig";
import { Card, GenId, headTop, stepForward, toward, genOf } from "./cast";
import { MoneyCounter, NameLabel, TopCaption, TitleCard, PopupCard } from "./labels";
import { tween } from "./camera";
import { HDRI, useGLB, usePBR } from "./assets";
import type { V3 } from "./camera";

export const ENGINE_TEST_FRAMES = 90;

const ROW: { gen: GenId; x: number }[] = [{ gen: "alpha", x: -1.5 }, { gen: "z", x: -0.5 }, { gen: "millennial", x: 0.5 }, { gen: "boomer", x: 1.5 }];

const Ground: React.FC = () => {
  const mats = useMemo(() => ({
    ground: new THREE.MeshStandardMaterial({ color: "#8fae5a", roughness: 0.95 }),
    path: new THREE.MeshStandardMaterial({ color: "#cdb48c", roughness: 0.9 }),
    a: new THREE.MeshStandardMaterial({ color: "#c98a5a", roughness: 0.8 }),
    b: new THREE.MeshStandardMaterial({ color: "#8fa9c4", roughness: 0.7 }),
    c: new THREE.MeshStandardMaterial({ color: "#e8dcc4", roughness: 0.85 }),
  }), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={mats.ground}><planeGeometry args={[240, 240]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0.6]} receiveShadow material={mats.path}><planeGeometry args={[6.4, 2.6]} /></mesh>
      <mesh position={[-3.2, 1.1, -6]} castShadow receiveShadow material={mats.a}><boxGeometry args={[2.4, 2.2, 1.6]} /></mesh>
      <mesh position={[2.6, 1.6, -9]} castShadow receiveShadow material={mats.b}><boxGeometry args={[3, 3.2, 2]} /></mesh>
      <mesh position={[0.2, 0.45, -4.2]} castShadow receiveShadow material={mats.c}><boxGeometry args={[1.6, 0.9, 0.9]} /></mesh>
      <mesh position={[-6, 2.6, -16]} castShadow receiveShadow material={mats.c}><boxGeometry args={[4, 5.2, 3]} /></mesh>
    </group>
  );
};

const Cast: React.FC<{ shadeZ?: boolean }> = ({ shadeZ }) => {
  const { f, cam } = useStage();
  return (
    <>
      {ROW.map(({ gen, x }, i) => {
        let pos: V3 = [x, 0, 0];
        if (gen === "alpha") { const s = stepForward(f, 55); pos = toward(pos, cam.pos, s.fwd); pos[1] += s.hop; }
        const top = headTop(gen, [pos[0], 0, pos[2]], { camPos: cam.pos });
        const expr = gen === "millennial" ? ([[0, "neutral"], [48, "shock"]] as [number, string][]) : gen === "boomer" ? ([[0, "neutral"], [52, "shock"]] as [number, string][]) : "neutral";
        const g = genOf(gen);
        return (
          <group key={gen}>
            <Card gen={gen} pos={pos} expr={expr} {...(shadeZ && gen === "z" ? { tint: "#a9b6e0", gain: [[20, 0.55], [32, 1]] as [number, number][] } : {})} />
            {gen === "alpha" ? <MoneyCounter size={0.15} pos={top} value={1_000_000} state="gold" popAt={6} /> : null}
            {gen === "z" ? <MoneyCounter size={0.15} pos={top} spin={{ from: 12, dur: 30, to: 250_000 }} popAt={10} /> : null}
            {gen === "millennial" ? <MoneyCounter size={0.15} pos={top} value={Math.round(tween(f, [[14, 0], [60, 40_000]]) / 10) * 10} popAt={14} /> : null}
            {gen === "boomer" ? <MoneyCounter size={0.15} pos={top} value={Math.round(tween(f, [[50, 5_000_000], [70, 3_200_000]]) / 1000) * 1000} state={f >= 50 ? "loss" : "normal"} stateAt={50} popAt={18} /> : null}
            <NameLabel pos={[x, 0.02, 0.5]} title={g.label.toUpperCase()} sub={g.years} size={0.2} popAt={20 + i * 3} seed={i + 5} />
          </group>
        );
      })}
    </>
  );
};

const SHOTS: Shot[] = [{
  id: "engine-test", from: 0, to: ENGINE_TEST_FRAMES, look: "day",
  cam: [
    { f: 0, pos: [0.15, 1.7, 10.2], look: [0.1, 1.2, 0], fov: 42, push: 0.25 },
    { f: 40, dur: 30, pos: [1.2, 1.4, 5.4], look: [-0.15, 1.15, 0], fov: 42, push: 0.3 },
  ],
  kicks: [[30, 2.5]],
  dof: { blur: 12, focus: [-0.5, 1.3, 0] },
  scene: () => (<><LookRig /><Ground /><Cast /></>),
  overlay: () => <TopCaption text="WHO GETS THE MILLION?" at={4} />,
}];

export const EngineTest: React.FC = () => <Shots shots={SHOTS} />;

// EngineXfade (40 f): crossfade path (two stacked canvases for 8 frames), golden look, PopupCard and TitleCard.
export const ENGINE_XFADE_FRAMES = 40;
const XSHOTS: Shot[] = [
  { id: "xa", from: 0, to: 20, look: "day",
    cam: [{ f: 0, pos: [-1.2, 1.5, 6.5], look: [-0.4, 1.2, 0], fov: 42, push: 0.3 }],
    dof: { blur: 10, focus: [-0.5, 1.3, 0] },
    scene: () => (<><LookRig /><Ground /><Cast /></>),
    overlay: () => <PopupCard at={2} name="Gen Z" handle="@curtainbangs" text="no because why is my rent higher than my salary" likes={48210} avatar="#b6a3e8" /> },
  { id: "xb", from: 20, to: 40, look: "golden", xfade: 8,
    cam: [{ f: 20, pos: [2.2, 1.3, 5.2], look: [0.3, 1.2, 0], fov: 42, roll: -4, push: 0.35 }],
    dof: { blur: 12, focus: [0.5, 1.3, 0] },
    scene: () => (<><LookRig sunWorld={[-0.8, 0.25, -0.6]} /><Ground /><Cast shadeZ /></>) },
];
export const EngineXfade: React.FC = () => <Shots shots={XSHOTS} overlay={(f) => <TitleCard text="1 YEAR LATER" sub="(still no million)" at={33} until={40} />} />;

// EngineAssets (1 f): loader regression test with the files in public/assets (HDRI env, PBR ground, GLB props).
const AssetWorld: React.FC = () => {
  const ground = usePBR({ albedo: "textures/asphalt_04/color.jpg", normal: "textures/asphalt_04/normal_gl.jpg", arm: "textures/asphalt_04/arm.jpg", repeat: [8, 8] });
  const bench = useGLB("models/park_bench/park_bench.glb");
  const lamp = useGLB("models/street_lamp_01/street_lamp_01.glb");
  return (
    <>
      <HDRI path="hdri/ulmer_muenster_1k.hdr" intensity={0.6} />
      {ground ? <mesh rotation-x={-Math.PI / 2} receiveShadow material={ground}><planeGeometry args={[30, 30]} /></mesh> : null}
      {bench ? <primitive object={bench} position={[0.6, 0, -1.2]} /> : null}
      {lamp ? <primitive object={lamp} position={[-1.8, 0, -2]} /> : null}
    </>
  );
};
const ASHOTS: Shot[] = [{ id: "assets", from: 0, to: 1, look: "day",
  cam: [{ f: 0, pos: [0, 1.5, 5.5], look: [0, 1.0, -0.5], fov: 42 }],
  scene: () => (<><LookRig fillI={0.4} /><AssetWorld /><Card gen="x" pos={[-0.4, 0, 0]} /></>) }];
export const EngineAssets: React.FC = () => <Shots shots={ASHOTS} />;
