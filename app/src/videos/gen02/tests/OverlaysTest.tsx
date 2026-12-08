// Gen02Overlays: test reel for the video-02 screen elements and the four new looks (+ "game" for Alpha).
//   0-449    five worlds x 90 f, each on a simple test scene in its look (vhs80s = VHS pass on):
//              +2 WorldTitle (until +40) and Clock (from the previous world's time), +46 clean look frame,
//              +50 LawStamp (until +84); WorldSwitch on every cut (static, ink wipe at 270)
//   450      neutral sheet: the five titles (scale 0.5)
//   451      neutral sheet: stamps law / passed / rejected / mental + the five clocks
//   460-599  Stripes hook: five bands (painted placeholders, or a clip via inputProps { clip: "file.mp4" } in band 2),
//            ominous flicker from 480, all bands out from 560
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { Card } from "../../../engine/cast";
import { useFonts } from "../../../engine/fonts";
import { WORLDS, WORLD_ORDER, WorldTitle, Clock, LawStamp, WorldSwitch, Stripes, ominous, stampKick, WorldId, StampVariant } from "../../../engine/overlays";
import type { GenId } from "../../../engine/cast";

export const OVERLAYS_TEST_FRAMES = 600;
const SEC = 90;

const STAMPS: Record<WorldId, [string, StampVariant]> = {
  boomer: ["DECLARATION OF WAR: GERMANY", "law"],
  x: ["NEW LAW: IT'S 1985", "law"],
  millennial: ["MENTAL HEALTH DAY", "mental"],
  z: ["PASSED", "passed"],
  alpha: ["NEW LAW: HOMEWORK IS ILLEGAL", "law"],
};
const PARTNER: Record<WorldId, GenId> = { boomer: "x", x: "millennial", millennial: "z", z: "alpha", alpha: "boomer" };

/** neutral test set: light concrete floor, off-white wall, primary-coloured props, a small portico, neon tubes */
const TestSet: React.FC<{ neon?: boolean }> = ({ neon }) => {
  const m = useMemo(() => ({
    floor: new THREE.MeshStandardMaterial({ color: "#b9b3a7", roughness: 0.92 }),
    wall: new THREE.MeshStandardMaterial({ color: "#e7e1d5", roughness: 0.9 }),
    red: new THREE.MeshStandardMaterial({ color: "#c8423a", roughness: 0.6 }),
    blue: new THREE.MeshStandardMaterial({ color: "#3a6ec8", roughness: 0.5 }),
    yellow: new THREE.MeshStandardMaterial({ color: "#e8c23a", roughness: 0.6 }),
    green: new THREE.MeshStandardMaterial({ color: "#4caf50", roughness: 0.55 }),
    white: new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.7 }),
    pink: new THREE.MeshStandardMaterial({ color: "#000000", emissive: new THREE.Color("#ff3fb4"), emissiveIntensity: 4 }),
    cyan: new THREE.MeshStandardMaterial({ color: "#000000", emissive: new THREE.Color("#2fe6ff"), emissiveIntensity: 4 }),
  }), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={m.floor}><planeGeometry args={[80, 80]} /></mesh>
      <mesh position={[0, 3.5, -7]} receiveShadow material={m.wall}><boxGeometry args={[18, 7, 0.4]} /></mesh>
      <mesh position={[-2.4, 0.55, -2.2]} castShadow receiveShadow material={m.red}><boxGeometry args={[1.1, 1.1, 1.1]} /></mesh>
      <mesh position={[2.5, 0.8, -3.2]} castShadow receiveShadow material={m.blue}><boxGeometry args={[1.2, 1.6, 1.2]} /></mesh>
      <mesh position={[-1.2, 0.35, -3.6]} castShadow receiveShadow material={m.yellow}><cylinderGeometry args={[0.45, 0.45, 0.7, 24]} /></mesh>
      <mesh position={[1.3, 0.4, -1.6]} castShadow receiveShadow material={m.green}><sphereGeometry args={[0.4, 32, 16]} /></mesh>
      {[-1.6, -0.55, 0.55, 1.6].map((x) => <mesh key={x} position={[x, 1.5, -5.6]} castShadow receiveShadow material={m.white}><cylinderGeometry args={[0.16, 0.18, 3, 16]} /></mesh>)}
      <mesh position={[0, 3.15, -5.6]} castShadow receiveShadow material={m.white}><boxGeometry args={[4.2, 0.35, 0.7]} /></mesh>
      {neon ? (<>
        <mesh position={[-3.6, 3.6, -6.75]} material={m.pink}><boxGeometry args={[2.6, 0.07, 0.07]} /></mesh>
        <mesh position={[3.4, 2.9, -6.75]} material={m.cyan}><boxGeometry args={[0.07, 2.2, 0.07]} /></mesh>
      </>) : null}
    </group>
  );
};

const worldShot = (w: WorldId, i: number): Shot => {
  const from = i * SEC, ws = WORLDS[w];
  return {
    id: `ov-${w}`, from, to: from + SEC, look: ws.look,
    cam: [{ f: from, pos: [0.5 - i * 0.2, 1.55, 6.4], look: [0, 1.1, -1], fov: 40, push: 0.4 }, { f: from + 60, dur: 60, pos: [0.9 - i * 0.2, 1.45, 5.4], look: [0.05, 1.1, -1], fov: 40 }],
    kicks: [stampKick(from + 50)],
    dof: { blur: 6, focus: [0, 1.2, 0] },
    scene: () => (<>
      <LookRig shadowSize={10} />
      <TestSet neon={w === "x" || w === "z"} />
      <Card gen={w} pos={[-0.45, 0, 0]} expr="neutral" />
      <Card gen={PARTNER[w]} pos={[0.6, 0, 0.25]} expr="smug" />
    </>),
  };
};
const SHOTS: Shot[] = WORLD_ORDER.map(worldShot);

const worldOverlay = (f: number) => (
  <>
    {WORLD_ORDER.map((w, i) => {
      const b = i * SEC, prev = i > 0 ? WORLDS[WORLD_ORDER[i - 1]].time : undefined, [txt, v] = STAMPS[w];
      if (f < b || f >= b + SEC + 5) return null;
      return (
        <React.Fragment key={w}>
          <Clock time={WORLDS[w].time} from={prev} world={w} at={i ? b : b + 2} until={b + SEC} exit={i === WORLD_ORDER.length - 1} />
          <WorldTitle world={w} at={b + 2} until={b + 40} />
          <LawStamp text={txt} variant={v} at={b + 50} until={b + 84} />
        </React.Fragment>
      );
    })}
    {WORLD_ORDER.slice(1).map((w, i) => <WorldSwitch key={w} at={(i + 1) * SEC} to={w} kind={i === 2 ? "ink" : "static"} />)}
  </>
);

/** neutral grey-beige frame with a faint grid, for judging the elements alone */
const Neutral: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "#8f8b84", backgroundImage: "linear-gradient(#0000000d 2px, transparent 2px), linear-gradient(90deg, #0000000d 2px, transparent 2px)", backgroundSize: "120px 120px" }}>{children}</AbsoluteFill>
);

/** painted placeholder for a hook band: the world's colours and name, laid out as a 1080x1920 frame */
const BandArt: React.FC<{ w: WorldId }> = ({ w }) => {
  const ws = WORLDS[w];
  return (
    <AbsoluteFill style={{ background: ws.id === "alpha" ? "#7fc8ff" : ws.paper }}>
      <WorldTitle world={w} at={-100} y={960} scale={0.62} />
    </AbsoluteFill>
  );
};

export const OverlaysTest: React.FC = () => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  const clip = (getInputProps() as { clip?: string }).clip;
  if (!fonts) return null;
  if (f < 450) return <Shots shots={SHOTS} overlay={worldOverlay} />;
  if (f === 450) return (
    <Neutral>
      {WORLD_ORDER.map((w, i) => <WorldTitle key={w} world={w} at={f - 30} y={190 + i * 370} scale={0.5} />)}
    </Neutral>
  );
  if (f < 460) return (
    <Neutral>
      <LawStamp text="NEW LAW: NATIONAL YOGA" variant="law" at={f - 20} y={250} scale={0.62} />
      <LawStamp text="PASSED" variant="passed" at={f - 20} y={640} x={300} scale={0.55} />
      <LawStamp text="REJECTED" variant="rejected" at={f - 20} y={980} x={420} scale={0.55} />
      <LawStamp text="MENTAL HEALTH DAY" variant="mental" at={f - 20} y={1380} scale={0.6} />
      {WORLD_ORDER.map((w, i) => <Clock key={w} time={WORLDS[w].time} world={w} at={f - 40} y={560 + i * 150} x={1050} scale={0.8} />)}
    </Neutral>
  );
  const bands = WORLD_ORDER.map((w, i) => (clip && i === 2 ? { src: staticFile(clip) } : { children: <BandArt w={w} />, drift: [i % 2 ? 0.6 : -0.6, 0] as [number, number], zoom: 1.1 }));
  return <Stripes at={460} bands={bands} flicker={ominous(480, { gap: 9, out: 560 })} />;
};
