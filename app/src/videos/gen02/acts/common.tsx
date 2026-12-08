// Video 02 edit: helpers shared by the acts (hook + five worlds).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { GenId } from "../../../engine/cast";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { NOINK } from "../../../engine/ink";
import { untone } from "../../../engine/tone";
import { WhiteHouse, WhWorld } from "../locations/WhiteHouse";
import { NIGHT, Stars, Moon } from "../locations/alpha";

export const GEN_OF: Record<WhWorld, GenId> = { boomer: "boomer", genx: "x", millennial: "millennial", genz: "z", alpha: "alpha" };
export const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

/** a night dome drawn right after the voxel house's own day sky (renderOrder -10) and before the stars (-9): the
 *  Alpha White House is built as a daylight Blockworld, 9 PM is painted over it without touching its files */
export const NightDome: React.FC<{ top?: string; horizon?: string }> = ({ top = NIGHT.skyTop, horizon = NIGHT.skyHorizon }) => {
  const mesh = useMemo(() => {
    const t = untone(top), h = untone(horizon);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Vector3(t.r, t.g, t.b) }, uHor: { value: new THREE.Vector3(h.r, h.g, h.b) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.03,0.0,1.0); gl_FragColor = vec4(mix(uHor,uTop,pow(h,0.65)),1.0); }",
    });
    const me = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), m);
    me.renderOrder = -9.5; me.frustumCulled = false; me.layers.set(NOINK);
    return me;
  }, [top, horizon]);
  return <primitive object={mesh} dispose={null} />;
};

/** moonlight over the voxel White House (front-lit so the facade and the president read) */
export const ALPHA_WH_NIGHT = {
  look: "game" as const, sunWorld: [0.35, 0.7, 0.62] as V3, keyColor: "#b4c4ff", keyI: 1.9, fillI: 0.9, sky: "#5a6cc0", ground: "#1c2238",
  bg: NIGHT.skyHorizon, fog: [NIGHT.fog, 150, 900] as [string, number, number], envI: 0.25,
};
/** Gen Alpha's White House at 9 PM: the voxel house + night dome, stars, moon and two warm porch lights */
export const AlphaWhiteHouseNight: React.FC<{ f: number; framing?: "full" | "stripe" }> = ({ f, framing = "full" }) => (
  <>
    <WhiteHouse world="alpha" framing={framing} hdri={false} rigOverrides={ALPHA_WH_NIGHT} />
    <NightDome />
    <Stars f={f} />
    <Moon pos={[-70, 80, -160]} size={2.2} />
    <pointLight color="#ffc98a" intensity={260} distance={40} decay={2} position={[-4, 6, 16]} />
    <pointLight color="#ffc98a" intensity={260} distance={40} decay={2} position={[4, 6, 16]} />
  </>
);

/** a world's White House (alpha = the night version) */
export const WorldHouse: React.FC<{ world: WhWorld; f: number; framing?: "full" | "stripe" }> = ({ world, f, framing = "full" }) =>
  world === "alpha" ? <AlphaWhiteHouseNight f={f} framing={framing} /> : <WhiteHouse world={world} framing={framing} />;

/** a shot with its cam replaced (keeps everything else the builder set) */
export const withCam = (s: Shot, cam: Shot["cam"], extra: Partial<Shot> = {}): Shot => ({ ...s, cam, ...extra });
