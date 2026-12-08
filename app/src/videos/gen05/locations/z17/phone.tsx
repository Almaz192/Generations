// Video 05, 2017 Gen Z (agent D): the video 03 2017 smartphone (gen03 screens SmartPhone: body, glass, holding hand)
// with OUR screens drawn on top (art.ts: the solver, the group chat). The video 03 phone draws its own screen "off"
// (black); this adds a second emissive screen 0.1 mm above it, under the glass sheen, plus the screen's light spill and
// an optional buzz (a few-frame jitter on each ping, for a phone lying on a desk).
//   <Phone17 pos rot screen={{ kind: "solver", beats }} hand={HANDS.z} handTint="#..." buzz={[f1, f2, ...]} />
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { SmartPhone, PHONE_SPECS } from "../../../gen03/locations/screens/SmartPhone";
import type { PhonePose } from "../../../gen03/locations/screens/SmartPhone";
import type { HandLook } from "../../../gen03/locations/screens/hands";
import { makeScreenMaterial, roundRectPlane, useDrawTexture, useScreenRes } from "../../../gen03/locations/screens/common";
import { drawChat, drawSolver, chatKey, solverKey } from "./art";
import type { ChatBeats, SolverBeats } from "./art";
import type { V3 } from "../../../../engine/camera";

export type ZScreen = { kind: "solver"; beats: SolverBeats } | { kind: "chat"; beats: ChatBeats };
export type Phone17Props = PhonePose & {
  screen: ZScreen;
  hand?: HandLook | null; handTint?: string; thumb?: boolean;
  gain?: number;             // screen brightness (1 = drawn colours)
  spill?: number;            // screen light on the surroundings (point light in front of the glass)
  spillColor?: string;
  buzz?: number[];           // frames of a ping: the phone jitters for 7 frames (lying on a desk)
  frameColor?: string; backColor?: string; reflect?: number;
};
const S = PHONE_SPECS["2017"];
let GEO: THREE.BufferGeometry | null = null;
const screenGeo = () => (GEO ??= roundRectPlane(S.sw, S.sh, S.sr));

/** the buzz offset at frame f (metres along the phone's local x / y) */
export const buzzAt = (f: number, buzz: number[] = []): [number, number] => {
  let x = 0, y = 0;
  for (const b of buzz) { const k = f - b; if (k >= 0 && k < 7) { const a = (1 - k / 7) * 0.0011; x += a * (k % 2 ? -1 : 1); y += a * 0.5 * ((k >> 1) % 2 ? -1 : 1); } }
  return [x, y];
};

export const Phone17: React.FC<Phone17Props> = (p) => {
  const st = useStage();
  const f = st.f, s = p.scale ?? 1, rot = p.rot ?? [0, 0, 0];
  const [bx, by] = buzzAt(f, p.buzz);
  const mat = useMemo(() => makeScreenMaterial(), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const tex = useDrawTexture(S.dw, S.dh);
  const wp = useMemo(() => new THREE.Vector3(), []);
  wp.set(p.pos[0], p.pos[1], p.pos[2]);
  const k = Math.max(1, useScreenRes(wp, S.sh * s, S.dh, 3));
  const sc = p.screen;
  const key = sc.kind === "solver" ? solverKey(f, sc.beats) : chatKey(f, sc.beats);
  mat.uniforms.map.value = tex.update(`z17|${key}`, k, (g) => (sc.kind === "solver" ? drawSolver(g, f, sc.beats) : drawChat(g, f, sc.beats)));
  mat.uniforms.uGain.value = p.gain ?? 1.1;
  // pose with the buzz applied in the phone's own plane
  const o = useMemo(() => new THREE.Object3D(), []);
  o.position.set(...p.pos); o.rotation.set(rot[0], rot[1], rot[2]); o.scale.setScalar(s); o.updateMatrixWorld(true);
  const off = new THREE.Vector3(bx, by, 0).applyMatrix4(o.matrixWorld);
  const pos: V3 = [off.x, off.y, off.z];
  const spill = p.spill ?? 1;
  return (
    <group>
      <SmartPhone model="2017" screen="off" t={0} pos={pos} rot={rot} scale={s} hand={p.hand ?? null} handTint={p.handTint} spill={0}
        frameColor={p.frameColor} backColor={p.backColor} reflect={p.reflect ?? 0.6} />
      <group position={pos} rotation={rot} scale={s}>
        <mesh geometry={screenGeo()} material={mat} position-z={S.d / 2 + 0.0003} />
        {spill > 0 ? <pointLight color={p.spillColor ?? "#e6ecff"} intensity={0.035 * spill} distance={1.4} decay={2} position={[0, 0, S.d / 2 + 0.07]} /> : null}
      </group>
    </group>
  );
};
