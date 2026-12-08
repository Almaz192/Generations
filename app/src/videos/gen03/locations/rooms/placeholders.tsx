// Placeholder props for the test stills only (the real phones / screens belong to the phones agent): a 2002 brick
// phone lying screen-up on the carpet (plain green screen), and a 2017 smartphone slab with a lit screen.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std, glow } from "./crt";

export const PlaceholderPhone: React.FC<{ pos: V3; rotY?: number; lit?: boolean }> = ({ pos, rotY = 0.5, lit = false }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.05, 0.022, 0.115, 3, 0.009), screen: new THREE.PlaneGeometry(0.032, 0.026) }), []);
  const m = useMemo(() => ({ body: std("#2c3440", 0.45), screen: lit ? glow("#b8e070", 1.8) : std("#7d9a5a", 0.4) }), [lit]);
  return (
    <group position={[pos[0], pos[1] + 0.011, pos[2]]} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.body} castShadow receiveShadow />
      <NoInk><mesh geometry={g.screen} material={m.screen} rotation-x={-Math.PI / 2} position={[0, 0.0115, -0.022]} /></NoInk>
    </group>
  );
};

/** a 2017 smartphone in portrait, screen toward `rotY` (0 = +z), lit */
export const PlaceholderSmartphone: React.FC<{ pos: V3; rot?: V3; color?: string }> = ({ pos, rot = [0, 0, 0], color = "#bcd0ff" }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.072, 0.148, 0.008, 3, 0.004), screen: new THREE.PlaneGeometry(0.064, 0.13) }), []);
  const m = useMemo(() => ({ body: std("#1a1a1e", 0.3, 0.3), screen: glow(color, 1.6) }), [color]);
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={g.body} material={m.body} castShadow />
      <NoInk><mesh geometry={g.screen} material={m.screen} position-z={0.0045} /></NoInk>
    </group>
  );
};
