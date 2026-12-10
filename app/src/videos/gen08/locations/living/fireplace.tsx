// Video 08: the fireplace wall (agent A), video 06's fireplace WITHOUT Christmas (no stockings, garland, cards, wreath,
// potato, cookies): a brick surround per era (1962 red brick + white mantel, 1986 dark brick + stained mantel, 2002 red
// brick + honey-oak mantel, 2017 white-painted brick, 2026 warm plaster + an oak beam), the firebox with logs (a small
// fire in the evening, cold in the day), the hearth, fire tools, THE CLOCK (clock.tsx: wall clock over the mantel in
// 1962 / 2017, on the shelf otherwise) + the era mantel décor, and a picture over the mantel where the clock is not.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { useSoft } from "./soft";
import { Frame } from "../../../gen03/locations/rooms/furniture";
import { B } from "../../../gen01/locations/genz/draw";
import type { Era8 } from "../../eras";
import { FIRE, ROOM, Tod } from "./layout";
import { mantelPicture, oakGrain, tex8 } from "./draw";
import { EraClock, MantelDecor } from "./clock";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const Z0 = ROOM.z0;

type EraFire = { brick: string; plaster?: boolean; mantel: string; beam?: boolean; wallClock: boolean };
export const FIRE_ERA: Record<Era8, EraFire> = {
  e62: { brick: "#b8604a", mantel: "#f2ece0", wallClock: true },
  e86: { brick: "#8a4a38", mantel: "#5a3820", wallClock: false },
  e02: { brick: "#a8584a", mantel: "#c08a52", wallClock: false },
  e17: { brick: "#efebe4", mantel: "#f4f2ee", wallClock: true },
  e26: { brick: "#d8d0c4", plaster: true, mantel: "#9a7046", beam: true, wallClock: false },
};

// ---------------------------------------------------------------- the fire
const flameTex = (i: number) => tex8(`flame-${i}`, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const r = B.rng(90 + i);
  for (let k = 0; k < 9; k++) {
    const x = 40 + k * 22 + (r() - 0.5) * 12, h = 90 + r() * 120;
    B.fill(g, B.wobble([[x - 22, 250], [x + (r() - 0.5) * 30, 250 - h], [x + 22, 250]], 2, k * 7 + i * 3, true), k % 3 ? "rgba(255,130,40,0.9)" : "rgba(255,180,60,0.95)");
    B.fill(g, B.wobble([[x - 10, 250], [x + (r() - 0.5) * 10, 250 - h * 0.55], [x + 10, 250]], 1.5, k * 9 + i, true), "rgba(255,240,170,1)");
  }
});
const Fire: React.FC<{ tod: Tod; f: number; light: number }> = ({ tod, f, light }) => {
  const eve = tod === "eve";
  const m = useMemo(() => ({
    soot: std("#1c1612", 0.95), log: std("#5a3a24", 0.95), char: std("#241812", 0.95), grate: std("#1a1a1c", 0.5, 0.7),
    ember: new THREE.MeshStandardMaterial({ color: "#2a1008", emissive: "#ff5a1a", emissiveIntensity: eve ? 2.0 : 0.0, roughness: 1 }),
    flames: [0, 1, 2, 3].map((i) => new THREE.MeshBasicMaterial({ map: flameTex(i), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(2.2, 2.0, 1.8) })),
  }), [eve]);
  const ow = FIRE.open.w, oh = FIRE.open.h, zf = Z0 + FIRE.d, zb = Z0 + 0.03;
  const flick = 0.88 + 0.08 * Math.sin(f * 0.37) + 0.04 * Math.sin(f * 1.13 + 1);
  const fi = Math.floor(f / 4) % 4;
  return (
    <group position={[FIRE.x, 0, 0]}>
      <mesh material={m.soot} position={[0, FIRE.hearth.h + oh / 2, zb]}><boxGeometry args={[ow, oh, 0.02]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.soot} position={[s * (ow / 2 - 0.01), FIRE.hearth.h + oh / 2, (zb + zf) / 2]}><boxGeometry args={[0.02, oh, zf - zb]} /></mesh>)}
      <mesh material={m.soot} position={[0, FIRE.hearth.h + oh - 0.01, (zb + zf) / 2]}><boxGeometry args={[ow, 0.02, zf - zb]} /></mesh>
      {[-0.2, 0, 0.2].map((x) => <mesh key={x} material={m.grate} position={[x, FIRE.hearth.h + 0.06, (zb + zf) / 2 + 0.02]}><boxGeometry args={[0.012, 0.012, 0.18]} /></mesh>)}
      <mesh material={m.grate} position={[0, FIRE.hearth.h + 0.07, (zb + zf) / 2 + 0.1]}><boxGeometry args={[0.5, 0.012, 0.012]} /></mesh>
      <mesh material={m.log} position={[-0.04, FIRE.hearth.h + 0.11, (zb + zf) / 2 + 0.01]} rotation={[0, 0.15, Math.PI / 2]} castShadow><cylinderGeometry args={[0.05, 0.055, 0.5, 12]} /></mesh>
      <mesh material={eve ? m.char : m.log} position={[0.05, FIRE.hearth.h + 0.19, (zb + zf) / 2]} rotation={[0, -0.25, Math.PI / 2 + 0.12]}><cylinderGeometry args={[0.045, 0.05, 0.44, 12]} /></mesh>
      {eve ? <mesh material={m.ember} position={[0, FIRE.hearth.h + 0.075, (zb + zf) / 2 + 0.02]} scale={[1, 0.25, 0.6]}><sphereGeometry args={[0.18, 16, 8]} /></mesh> : null}
      {eve ? (
        <NoInk>
          {[[-0.12, 0.012], [0.08, 0.03], [0, 0.05]].map(([x, dz], i) => (
            <mesh key={i} material={m.flames[(fi + i) % 4]} position={[x, FIRE.hearth.h + 0.1 + 0.15, (zb + zf) / 2 + dz]} scale={[0.38 - i * 0.06, 0.32 - i * 0.04, 1]}><planeGeometry args={[1, 1]} /></mesh>
          ))}
        </NoInk>
      ) : null}
      {eve && light > 0 ? <pointLight position={[0, 0.35, zf + 0.25]} color="#ff9a4a" intensity={1.8 * light * flick} distance={4.5} decay={1.8} /> : null}
    </group>
  );
};

/** fire tools on a stand beside the hearth */
const FireTools: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => std("#2a2a2c", 0.4, 0.8), []);
  return (
    <group position={pos}>
      <mesh material={m} position-y={0.01}><cylinderGeometry args={[0.09, 0.1, 0.02, 16]} /></mesh>
      <mesh material={m} position-y={0.34}><cylinderGeometry args={[0.009, 0.009, 0.66, 8]} /></mesh>
      <mesh material={m} position-y={0.62}><torusGeometry args={[0.05, 0.007, 6, 16]} /></mesh>
      {[-0.4, 0.8, 2.0].map((a, i) => <mesh key={i} material={m} position={[Math.cos(a) * 0.05, 0.36, Math.sin(a) * 0.05]} rotation={[Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08]}><cylinderGeometry args={[0.007, 0.007, 0.6, 6]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the whole fireplace wall
export type FireplaceProps = { era: Era8; tod: Tod; f?: number; light?: number; clockTime?: number; lite?: boolean; above?: boolean; decor?: boolean };
export const Fireplace: React.FC<FireplaceProps> = ({ era, tod, f = 0, light = 1, clockTime = 4.25, lite = false, above = true, decor = true }) => {
  const E = FIRE_ERA[era];
  const surround = useSoft(E.plaster ? "fabric" : "brick", E.brick, 2, 2.3, 0.9);   // soft drawn brick / plaster (the brick scan shimmered)
  const geo = useMemo(() => {
    const b = new Build();
    const { w, d, open } = FIRE, x0 = FIRE.x - w / 2, x1 = FIRE.x + w / 2, ox0 = FIRE.x - open.w / 2, ox1 = FIRE.x + open.w / 2;
    const top = FIRE.mantel.y - FIRE.mantel.t, oy = FIRE.hearth.h + open.h, zc = Z0 + d / 2;
    b.box("brick", ox0 - x0, top, d, [(x0 + ox0) / 2, top / 2, zc], [0, 0, 0], 1);
    b.box("brick", x1 - ox1, top, d, [(ox1 + x1) / 2, top / 2, zc], [0, 0, 0], 1);
    b.box("brick", open.w, top - oy, d, [FIRE.x, (oy + top) / 2, zc], [0, 0, 0], 1);
    b.box("hearth", FIRE.hearth.w, FIRE.hearth.h, FIRE.hearth.d + d, [FIRE.x, FIRE.hearth.h / 2, Z0 + (FIRE.hearth.d + d) / 2], [0, 0, 0], 1);
    const my = FIRE.mantel.y, mt = FIRE.mantel.t, md = FIRE.mantel.d, mw = FIRE.mantel.w;
    if (E.beam) b.box("mantel", mw + 0.1, 0.16, md, [FIRE.x, my - 0.08, Z0 + md / 2], [0, 0, 0], 1);
    else {
      b.box("mantel", mw, mt, md, [FIRE.x, my - mt / 2, Z0 + md / 2], [0, 0, 0], 1);
      b.box("mantel", mw - 0.08, 0.05, 0.035, [FIRE.x, my - mt - 0.025, Z0 + md - 0.02], [0, 0, 0], 1);
      for (const s of [-1, 1]) b.box("mantel", 0.12, my - mt - 0.05 - FIRE.hearth.h, 0.03, [FIRE.x + s * (w / 2 - 0.02), FIRE.hearth.h + (my - mt - 0.05 - FIRE.hearth.h) / 2, Z0 + d + 0.015], [0, 0, 0], 1);
    }
    return b.done();
  }, [E]);
  const m = useMemo(() => ({ mantel: std(E.beam ? "#b48656" : E.mantel, E.beam ? 0.8 : 0.45, 0, E.beam ? { map: oakGrain() } : {}), hearth: std(era === "e26" ? "#6a6a68" : era === "e17" ? "#3a3a3c" : "#8a5a48", 0.7) }), [E, era]);
  if (!surround) return null;
  const mats: Record<string, THREE.Material> = { brick: surround, ...m };
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={k === "mantel"} receiveShadow />)}
      <Fire tod={tod} f={f} light={lite ? 0 : light} />
      <EraClock era={era} time={clockTime} />
      {decor ? <MantelDecor era={era} /> : null}
      {above && !E.wallClock ? <Frame pos={[FIRE.x, 1.82, Z0 + 0.003]} w={0.66} h={0.5} map={mantelPicture(era)} frame={era === "e26" ? "#c8a878" : "#5a3a22"} mat={0.04} /> : null}
      <FireTools pos={[FIRE.x + FIRE.w / 2 + 0.16, 0, Z0 + 0.22]} />
    </group>
  );
};
