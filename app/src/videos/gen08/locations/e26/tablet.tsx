// Video 08, 2026 (agent E): Alpha's tablet (a slab in a slate-blue kid case) whose screen is OUR blocky game (game.ts).
// Local frame: centre of the screen at the origin, screen facing +z, landscape (x = long side). The screen texture is a
// DrawTexture redrawn only when the game state changes (render-safe: set during render, keyed by the state).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { DrawTexture } from "../../../gen02/locations/genz/tex";
import { GW, GH, GameState, drawGame, gameKey } from "./game";

export const TAB26 = { w: 0.25, h: 0.1875, t: 0.012, sw: 0.226, sh: 0.1695 };
const CASE = "#7f93b8";
export const Tablet26: React.FC<{ pos: V3; rot?: V3; state: GameState; glow?: number; light?: number; lightColor?: string; k?: number }> = ({ pos, rot = [0, 0, 0], state, glow = 1, light = 1, lightColor = "#fff0e0", k = 1 }) => {
  const dt = useMemo(() => new DrawTexture(GW, GH), []);
  useEffect(() => () => dt.dispose(), [dt]);
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(TAB26.w, TAB26.h, TAB26.t, 3, 0.006), bumper: new RoundedBoxGeometry(TAB26.w + 0.024, TAB26.h + 0.024, TAB26.t + 0.012, 4, 0.014) }), []);
  const m = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#16171b", roughness: 0.3, metalness: 0.2 }), bumper: new THREE.MeshStandardMaterial({ color: CASE, roughness: 0.7 }), scr: new THREE.MeshBasicMaterial({ toneMapped: false }) }), []);
  const tex = dt.update(gameKey(state), k, (c) => drawGame(c, state));
  m.scr.map = tex; m.scr.color.setScalar(glow); m.scr.needsUpdate = true;
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={g.bumper} material={m.bumper} position-z={-0.0085} castShadow />
      <mesh geometry={g.body} material={m.body} position-z={0.002} />
      <NoInk><mesh material={m.scr} position-z={TAB26.t / 2 + 0.0035}><planeGeometry args={[TAB26.sw, TAB26.sh]} /></mesh></NoInk>
      {light > 0 ? <pointLight position={[0, 0, 0.2]} color={lightColor} intensity={0.3 * light * glow} distance={1.4} decay={2} /> : null}
    </group>
  );
};
