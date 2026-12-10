// Video 08 (agent D): the 2017 smartphone (video 03's SmartPhone body, glass, optional holding hand) with OUR DM screen
// (dm17.ts) as a second emissive screen 0.3 mm above the "off" one (the video 05 Phone17 pattern). `scale` > 1 = the
// "hero phone" laid over the card's drawn phone so its screen faces the viewer and reads at phone size.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { SmartPhone, PHONE_SPECS } from "../../../gen03/locations/screens/SmartPhone";
import type { HandLook } from "../../../gen03/locations/screens/hands";
import { makeScreenMaterial, roundRectPlane, useDrawTexture, useScreenRes, worldCard } from "../../../gen03/locations/screens/common";
import { HOLD } from "../../../gen03/locations/screens/hands";
import { boyBackTex, boyFrontTex } from "./hand8";
import { DW, DH, dmKey, drawDm } from "./dm17";
import type { DmBeats } from "./dm17";
import type { V3 } from "../../../../engine/camera";

const S = PHONE_SPECS["2017"];
let GEO: THREE.BufferGeometry | null = null;
const screenGeo = () => (GEO ??= roundRectPlane(S.sw, S.sh, S.sr));
let HG: THREE.BufferGeometry | null = null;
/** the hold card (video 03 SmartPhone maths): anchored on the phone rect centre */
const holdGeo = () => {
  if (HG) return HG;
  const hm = S.w / HOLD.phone[2], g = new THREE.PlaneGeometry(HOLD.w * hm, HOLD.h * hm);
  g.translate(-((HOLD.phone[0] + HOLD.phone[2] / 2) / HOLD.w - 0.5) * HOLD.w * hm, -(0.5 - (HOLD.phone[1] + HOLD.phone[3] / 2) / HOLD.h) * HOLD.h * hm, 0);
  return (HG = g);
};

export type Phone8Props = { pos: V3; rot?: V3; scale?: number; beats: DmBeats; hand?: HandLook | null; boyHand?: boolean; handTint?: string; gain?: number; spill?: number; frameColor?: string; backColor?: string; on?: boolean };
export const Phone8: React.FC<Phone8Props> = (p) => {
  const st = useStage(), f = st.f, s = p.scale ?? 1, rot = p.rot ?? [0, 0, 0];
  const mat = useMemo(() => makeScreenMaterial(), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const tex = useDrawTexture(DW, DH);
  const wp = useMemo(() => new THREE.Vector3(), []);
  wp.set(p.pos[0], p.pos[1], p.pos[2]);
  const k = Math.max(1, useScreenRes(wp, S.sh * s, DH, 3));
  mat.uniforms.map.value = tex.update(`dm|${dmKey(f, p.beats)}`, k, (g) => drawDm(g, f, p.beats));
  const hands = useMemo(() => (p.boyHand ? { back: worldCard(boyBackTex(), p.handTint ?? "#ffffff"), front: worldCard(boyFrontTex(), p.handTint ?? "#ffffff") } : null), [p.boyHand, p.handTint]);
  mat.uniforms.uGain.value = (p.on === false ? 0 : 1) * (p.gain ?? 1.08);
  return (
    <group>
      <SmartPhone model="2017" screen="off" t={0} pos={p.pos} rot={rot} scale={s} hand={p.hand ?? null} handTint={p.handTint} spill={0} frameColor={p.frameColor ?? "#2a2c34"} backColor={p.backColor} reflect={0.5} />
      <group position={p.pos} rotation={rot} scale={s}>
        {hands ? <mesh geometry={holdGeo()} material={hands.back} position-z={-S.d / 2 - 0.0035} renderOrder={1} /> : null}
        {hands ? <mesh geometry={holdGeo()} material={hands.front} position-z={S.d / 2 + 0.0025} renderOrder={5} /> : null}
        <mesh geometry={screenGeo()} material={mat} position-z={S.d / 2 + 0.0003} />
        {(p.spill ?? 1) > 0 && p.on !== false ? <pointLight color="#9fc4ff" intensity={0.03 * (p.spill ?? 1)} distance={1.4} decay={2} position={[0, 0, S.d / 2 + 0.07]} /> : null}
      </group>
    </group>
  );
};
