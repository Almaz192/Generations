// Video 08 living room (agent A): HER tablet for s16 (her dad tries to figure out what it means): a 3D slab in a kid's
// orange bumper case, the screen = our own search page (draw.ts searchScreen: "what does skibidi mean" typed out, then
// results). Local frame: centre of the screen at the origin, screen facing +z, landscape (x = long side).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";

export const TAB8 = { w: 0.25, h: 0.18, t: 0.012, sw: 0.226, sh: 0.1695 };
export const Tablet8: React.FC<{ pos: V3; rot?: V3; screen: THREE.Texture; glow?: number; light?: number }> = ({ pos, rot = [0, 0, 0], screen, glow = 1, light = 1 }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(TAB8.w, TAB8.h, TAB8.t, 3, 0.006), bumper: new RoundedBoxGeometry(TAB8.w + 0.022, TAB8.h + 0.022, TAB8.t + 0.01, 4, 0.012) }), []);
  const m = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#1a1a1c", roughness: 0.3, metalness: 0.2 }), bumper: new THREE.MeshStandardMaterial({ color: "#ff9440", roughness: 0.75 }), scr: new THREE.MeshBasicMaterial({ toneMapped: false }) }), []);
  m.scr.map = screen; m.scr.color.setScalar(glow); m.scr.needsUpdate = true;
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={g.bumper} material={m.bumper} position-z={-0.004} castShadow />
      <mesh geometry={g.body} material={m.body} position-z={0.002} />
      <NoInk><mesh material={m.scr} position-z={TAB8.t / 2 + 0.0035}><planeGeometry args={[TAB8.sw, TAB8.sh]} /></mesh></NoInk>
      {light > 0 ? <pointLight position={[0, 0, 0.18]} color="#e8f0ff" intensity={0.25 * light * glow} distance={1.2} decay={2} /> : null}
    </group>
  );
};
