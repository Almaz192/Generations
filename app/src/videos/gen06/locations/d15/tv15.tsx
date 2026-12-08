// Video 06, 2015 (agent D): what plays on the 2015 flat TV (living/layout.ts TVS.e15): our own "NEWS 7" newscast (anchor,
// breaking tab, lower third "HOVERBOARD FIRES", footage of a smoking hoverboard with a small flame) or a cheerful
// holiday-parade channel. It draws its own emissive screen plane a few mm in front of the glass (standalone: no
// dependence on the room's tvScreen prop) + the TV's coloured light on the room (flickering orange once the flame shows).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { NOINK } from "../../../../engine/ink";
import { makeScreenMaterial, useDrawTexture } from "../../../gen03/locations/screens/common";
import { tvScreen } from "../living/layout";
import { drawNews, drawParade, newsKey } from "./art";
import type { NewsBeats } from "./art";

const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
export type NewsScreenProps = { beats: NewsBeats; mode?: "news" | "parade"; gain?: number };
/** the picture as a React node for <LivingRoom tvScreen={...}>: rendered in the glass's local frame (origin = glass centre) */
export const NewsScreen: React.FC<NewsScreenProps> = ({ beats, mode = "news", gain = 1.15 }) => {
  const st = useStage();
  const f = st.f;
  const S = useMemo(() => tvScreen("e15"), []);
  const mat = useMemo(() => { const m = makeScreenMaterial(); m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3; return m; }, []);
  useEffect(() => () => mat.dispose(), [mat]);
  const tex = useDrawTexture(1024, 512);
  const key = mode === "news" ? `n|${newsKey(f, beats)}` : `p|${f}`;
  mat.uniforms.map.value = tex.update(key, 1, (g) => {
    g.scale(1024 / 640, 512 / 360);
    if (mode === "news") drawNews(g, f, beats); else drawParade(g, f);
  });
  mat.uniforms.uGain.value = gain;
  return (
    <mesh material={mat} layers={NOINK_L} renderOrder={3}>
      <planeGeometry args={[S.w, S.h]} />
    </mesh>
  );
};
/** the TV's light colour: cool blue-white, turning warm orange once the flame shows (flickering) */
/** a second flat TV on a low console (own code-built mesh) for the one s11 shot that needs the TV and the sofa in one frame:
 *  local frame: origin = foot centre on the floor, the screen faces +z */
export const NewsTV: React.FC<{ pos: [number, number, number]; rotY?: number; beats: NewsBeats }> = ({ pos, rotY = 0, beats }) => {
  const S = useMemo(() => tvScreen("e15"), []);
  const m = useMemo(() => ({
    bezel: new THREE.MeshStandardMaterial({ color: "#15161a", roughness: 0.4, metalness: 0.3 }),
    wood: new THREE.MeshStandardMaterial({ color: "#5a3d2a", roughness: 0.7 }),
    leg: new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.5, metalness: 0.5 }),
  }), []);
  const cy = 0.5 + 0.04 + S.h / 2 + 0.03;     // centre of the panel above the console
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh material={m.wood} position={[0, 0.24, 0]} castShadow receiveShadow><boxGeometry args={[1.35, 0.46, 0.42]} /></mesh>
      <mesh material={m.leg} position={[0, 0.5, 0]}><boxGeometry args={[0.36, 0.03, 0.2]} /></mesh>
      <mesh material={m.leg} position={[0, 0.58, -0.02]}><boxGeometry args={[0.08, 0.14, 0.05]} /></mesh>
      <mesh material={m.bezel} position={[0, cy, -0.02]} castShadow><boxGeometry args={[S.w + 0.07, S.h + 0.07, 0.05]} /></mesh>
      <group position={[0, cy, 0.012]}><NewsScreen beats={beats} mode="news" /></group>
    </group>
  );
};
export const newsGlow = (f: number, beats: NewsBeats) => {
  if (f < beats.fire) return "#cfdcff";
  const k = Math.min(1, (f - beats.fire) / 8), fl = 0.5 + 0.5 * Math.sin(f * 1.3) * Math.sin(f * 0.51 + 1);
  const m = (a: number, b: number) => Math.round(a + (b - a) * k * (0.7 + 0.3 * fl));
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return `#${h(m(0xcf, 0xff))}${h(m(0xdc, 0x9a))}${h(m(0xff, 0x5a))}`;
};
