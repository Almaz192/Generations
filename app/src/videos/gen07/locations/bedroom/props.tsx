// Video 07 bedroom (agent A): the era dressing around the bed — curtains, the dresser / desk in the back-left corner
// with its era things (1962 tube radio + a model plane; 1986 boombox + cassettes; 2001 a CRT with a game + console;
// 2017 a mirror, plants, the ring light; 2026 a gaming desk + monitor + gaming chair, LED strip), posters / a pennant,
// a rug, nightstand things and floor clutter at the bed's foot (no empty corners near the camera). All code-built or
// re-used (gen03 CRT / FairySwag / Frame / Beanbag, gen04 books + backpack, gen05 GamingChair, gen06 c98 posters).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std, glow, CRT, Controller, Cable } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { FairySwag, pleatGeo, Beanbag } from "../../../gen03/locations/rooms/furniture";
import { posterDream, posterPalm, photoString } from "../../../gen03/locations/rooms/draw";
import { BookRow, BookStack, Backpack } from "../../../gen04/locations/school/parts";
import { rbox } from "../../../gen04/locations/props/kit";
import { GamingChair } from "../../../gen05/locations/alpha26/bedroom26";
import { posterRacer, posterHoops, posterSlime } from "../../../gen05/locations/alpha26/art";
import { posterRocket, posterWave } from "../../../gen06/locations/c98/draw98";
import type { Era7 } from "../../eras";
import { BED, DRESSER, NIGHT, ROOM } from "./layout";
import { pennant62, poster62, poster86a, poster86b, poster17, rugTex } from "./draw";

const { x0: X0, z0: Z0, h: H, win: WIN } = ROOM;
const decal = (map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra });

/** a poster / print on a wall: plane 4 mm off the wall (+ polygon offset), optional frame */
export const Poster: React.FC<{ map: THREE.Texture; pos: V3; rotY?: number; w: number; h: number; tilt?: number; frame?: string; alpha?: boolean }> = ({ map, pos, rotY = 0, w, h, tilt = 0, frame, alpha = false }) => {
  const m = useMemo(() => ({ p: decal(map, alpha ? { transparent: true, alphaTest: 0.4 } : {}), f: frame ? std(frame, 0.5) : null }), [map, frame, alpha]);
  return (
    <group position={pos} rotation={[0, rotY, tilt]}>
      {m.f ? <mesh material={m.f} position-z={0.008}><boxGeometry args={[w + 0.035, h + 0.035, 0.016]} /></mesh> : null}
      <mesh material={m.p} position-z={m.f ? 0.018 : 0.004}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- curtains
const CURTAIN: Record<Era7, { color: string; sheer: boolean }> = {
  e62: { color: "#e8d4a8", sheer: false }, e86: { color: "#f6c8dc", sheer: true }, e01: { color: "#2e4a78", sheer: false },
  e17: { color: "#fbf8f4", sheer: true }, e26: { color: "#6a7280", sheer: false },
};
export const EraCurtains: React.FC<{ era: Era7; open?: number }> = ({ era, open = 1 }) => {
  const c = CURTAIN[era];
  const top = WIN.y1 + 0.18, bottom = c.sheer ? 0.04 : 0.9, ph = top - bottom, pw = 0.34 + (1 - open) * 0.3;
  const g = useMemo(() => pleatGeo(pw, ph, 5, c.sheer ? 0.022 : 0.035, 3), [pw, ph, c.sheer]);
  const m = useMemo(() => ({
    p: new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.95, side: THREE.DoubleSide, ...(c.sheer ? { transparent: true, opacity: 0.7, depthWrite: false } : {}) }),
    rod: std(era === "e62" ? "#b08a4a" : era === "e26" ? "#1d1c1b" : "#e8e4dc", 0.35, 0.5),
  }), [c, era]);
  const z = Z0 + 0.11, cx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0;
  return (
    <group>
      <mesh material={m.rod} position={[cx, top + 0.02, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, ww + 0.6, 10]} /></mesh>
      {[WIN.x0 - 0.12 - pw / 2 + 0.18, WIN.x1 + 0.12 + pw / 2 - 0.18].map((x, i) => <mesh key={i} geometry={g} material={m.p} position={[x, bottom + ph / 2, z + 0.03]} castShadow={!c.sheer} receiveShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- small things
const Glass: React.FC<{ pos: V3; milk?: boolean }> = ({ pos, milk = false }) => {
  const m = useMemo(() => ({ g: new THREE.MeshStandardMaterial({ color: "#dfe8ee", roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }), w: std(milk ? "#f6f4ee" : "#cfe2ea", 0.1, 0, milk ? {} : { transparent: true, opacity: 0.5, depthWrite: false }) }), [milk]);
  return (
    <group position={pos}>
      <NoInk><mesh material={m.g} position-y={0.055}><cylinderGeometry args={[0.032, 0.028, 0.11, 20, 1, true]} /></mesh></NoInk>
      <mesh material={m.w} position-y={0.04}><cylinderGeometry args={[0.029, 0.027, 0.075, 20]} /></mesh>
    </group>
  );
};
const Box: React.FC<{ pos: V3; size: V3; color: string; rotY?: number; r?: number; rough?: number }> = ({ pos, size, color, rotY = 0, r = 0.004, rough = 0.6 }) => {
  const g = useMemo(() => rbox(size[0], size[1], size[2], r, 2), [size, r]);
  const m = useMemo(() => std(color, rough), [color, rough]);
  return <mesh geometry={g} material={m} position={[pos[0], pos[1] + size[1] / 2, pos[2]]} rotation-y={rotY} castShadow receiveShadow />;
};
/** a pair of shoes / slippers on the floor */
const Shoes: React.FC<{ pos: V3; rotY?: number; color: string; sole: string; len?: number }> = ({ pos, rotY = 0, color, sole, len = 0.25 }) => (
  <group position={pos} rotation-y={rotY}>
    {[[-0.07, 0.02, 0.1], [0.07, -0.03, -0.25]].map(([x, z, r], i) => (
      <group key={i} position={[x, 0, z]} rotation-y={r}>
        <Box pos={[0, 0.012, 0]} size={[0.1, 0.06, len]} color={color} r={0.025} />
        <Box pos={[0, 0, 0]} size={[0.105, 0.014, len + 0.01]} color={sole} r={0.005} />
      </group>
    ))}
  </group>
);

/** 1962 tabletop tube radio (cream bakelite, gold grille, a dial) */
const Radio62: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => ({ body: rbox(0.3, 0.17, 0.14, 0.04, 4) }), []);
  const m = useMemo(() => ({ b: std("#e8dcc0", 0.3), gr: std("#c9a25a", 0.35, 0.7), d: std("#f4ecd0", 0.3), k: std("#6a3a22", 0.4) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.b} position-y={0.085} castShadow receiveShadow />
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={m.gr} position={[-0.05, 0.05 + i * 0.016, 0.071]}><boxGeometry args={[0.15, 0.006, 0.004]} /></mesh>)}
      <mesh material={m.d} position={[0.09, 0.1, 0.071]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.035, 0.035, 0.006, 24]} /></mesh>
      {[0.06, 0.12].map((x, i) => <mesh key={i} material={m.k} position={[x, 0.035, 0.074]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 0.014, 14]} /></mesh>)}
    </group>
  );
};
/** 1962 a model plane hanging on a thread (silver + red) */
const ModelPlane: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ s: std("#c8ccd2", 0.35, 0.6), r: std("#c8302e", 0.45), t: std("#e8e4dc", 0.8) }), []);
  return (
    <group position={pos} rotation={[0.05, rotY, -0.08]}>
      <mesh material={m.t} position-y={(H - pos[1]) / 2}><cylinderGeometry args={[0.0008, 0.0008, H - pos[1], 4]} /></mesh>
      <mesh material={m.s} rotation-z={Math.PI / 2} castShadow><capsuleGeometry args={[0.022, 0.2, 4, 12]} /></mesh>
      <mesh material={m.r} position={[0.02, 0, 0]} castShadow><boxGeometry args={[0.06, 0.006, 0.34]} /></mesh>
      <mesh material={m.r} position={[-0.11, 0.0, 0]} castShadow><boxGeometry args={[0.04, 0.005, 0.13]} /></mesh>
      <mesh material={m.r} position={[-0.115, 0.03, 0]} castShadow><boxGeometry args={[0.04, 0.05, 0.005]} /></mesh>
      <mesh material={m.r} position={[0.135, 0, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.024, 0.016, 0.02, 12]} /></mesh>
    </group>
  );
};
/** 1986 boombox (silver, two speakers, a tape door, a handle) + cassettes */
const Boombox: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => ({ body: rbox(0.5, 0.24, 0.12, 0.02, 3) }), []);
  const m = useMemo(() => ({ b: std("#b8bcc4", 0.3, 0.6), sp: std("#1c1c20", 0.7), c: std("#3a3a40", 0.4), h: std("#2a2a2e", 0.4), led: glow("#ff4a2a", 1.5) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.b} position-y={0.12} castShadow receiveShadow />
      {[-0.16, 0.16].map((x, i) => <mesh key={i} material={m.sp} position={[x, 0.11, 0.062]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.07, 0.07, 0.008, 28]} /></mesh>)}
      <mesh material={m.c} position={[0, 0.1, 0.062]}><boxGeometry args={[0.15, 0.09, 0.006]} /></mesh>
      <mesh material={m.c} position={[0, 0.2, 0.062]}><boxGeometry args={[0.2, 0.03, 0.006]} /></mesh>
      <NoInk><mesh material={m.led} position={[0.06, 0.2, 0.066]}><boxGeometry args={[0.012, 0.012, 0.004]} /></mesh></NoInk>
      <mesh material={m.h} position={[0, 0.27, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 0.36, 10]} /></mesh>
      {[-0.18, 0.18].map((x, i) => <mesh key={i} material={m.h} position={[x, 0.255, 0]}><boxGeometry args={[0.02, 0.03, 0.02]} /></mesh>)}
    </group>
  );
};
const Cassettes: React.FC<{ pos: V3; n?: number; seed?: number }> = ({ pos, n = 3, seed = 1 }) => (
  <group position={pos}>
    {Array.from({ length: n }, (_, i) => <Box key={i} pos={[Math.sin(i * 2.3 + seed) * 0.05, i * 0.016, Math.cos(i * 1.7 + seed) * 0.03]} size={[0.11, 0.016, 0.07]} color={["#1c1c22", "#f4f2ee", "#ff5aa0", "#2ab4b0"][(i + seed) % 4]} rotY={i * 0.4 + seed} r={0.002} rough={0.3} />)}
  </group>
);
/** 2001: an inflatable chair (translucent purple tubes) */
const InflatableChair: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#9a5ae8", roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.82, emissive: "#3a1a6a", emissiveIntensity: 0.2 }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m} position-y={0.14} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.3, 0.13, 16, 32]} /></mesh>
      <mesh material={m} position={[0, 0.42, -0.2]} rotation-x={0.35} castShadow><torusGeometry args={[0.26, 0.12, 16, 32, Math.PI]} /></mesh>
      <mesh material={m} position={[0, 0.16, 0]} castShadow><cylinderGeometry args={[0.26, 0.26, 0.1, 24]} /></mesh>
    </group>
  );
};
/** 2017: a ring light on a tripod (warm white glow) */
const RingLight: React.FC<{ pos: V3; rotY?: number; on?: number }> = ({ pos, rotY = 0, on = 0.6 }) => {
  const m = useMemo(() => ({ b: std("#1c1c20", 0.4, 0.4), r: glow("#fff2e4", 2.2 * on) }), [on]);
  return (
    <group position={pos} rotation-y={rotY}>
      {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return <mesh key={i} material={m.b} position={[Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12]} rotation={[Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38]} castShadow><cylinderGeometry args={[0.008, 0.008, 0.62, 6]} /></mesh>; })}
      <mesh material={m.b} position-y={0.95} castShadow><cylinderGeometry args={[0.01, 0.01, 0.7, 8]} /></mesh>
      <NoInk><mesh material={m.r} position-y={1.42}><torusGeometry args={[0.17, 0.018, 10, 40]} /></mesh></NoInk>
      {on > 0 ? <pointLight position={[0, 1.42, 0.15]} color="#fff0e0" intensity={0.25 * on} distance={2.5} decay={2} /> : null}
    </group>
  );
};
/** a plant in a pot (2017 / 2026) */
const Plant: React.FC<{ pos: V3; s?: number }> = ({ pos, s = 1 }) => {
  const m = useMemo(() => ({ pot: std("#f2ece4", 0.6), l: std("#4a8a4a", 0.7), l2: std("#5ea05a", 0.7) }), []);
  return (
    <group position={pos} scale={s}>
      <mesh material={m.pot} position-y={0.06} castShadow><cylinderGeometry args={[0.06, 0.05, 0.12, 16]} /></mesh>
      {Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return <mesh key={i} material={i % 2 ? m.l : m.l2} position={[Math.cos(a) * 0.04, 0.17 + (i % 3) * 0.03, Math.sin(a) * 0.04]} rotation={[Math.sin(a) * 0.5, a, Math.cos(a) * 0.5]} castShadow><sphereGeometry args={[0.045, 10, 6]} /></mesh>; })}
    </group>
  );
};
/** a plush toy blob (2026): body + ears + eyes */
const Plush: React.FC<{ pos: V3; color: string; rotY?: number; s?: number }> = ({ pos, color, rotY = 0, s = 1 }) => {
  const m = useMemo(() => ({ b: std(color, 0.95), e: std("#1c1c20", 0.3) }), [color]);
  return (
    <group position={pos} rotation-y={rotY} scale={s}>
      <mesh material={m.b} position-y={0.08} scale={[1, 0.9, 0.85]} castShadow><sphereGeometry args={[0.09, 20, 14]} /></mesh>
      <mesh material={m.b} position-y={0.19} castShadow><sphereGeometry args={[0.065, 18, 12]} /></mesh>
      {[-1, 1].map((k) => <mesh key={k} material={m.b} position={[k * 0.045, 0.25, 0]} castShadow><sphereGeometry args={[0.025, 10, 8]} /></mesh>)}
      {[-1, 1].map((k) => <mesh key={`e${k}`} material={m.e} position={[k * 0.022, 0.2, 0.058]}><sphereGeometry args={[0.008, 8, 6]} /></mesh>)}
    </group>
  );
};
/** the 2026 LED strip round the ceiling (violet), a visible source */
const LedStrip: React.FC<{ on?: number; color?: string }> = ({ on = 1, color = "#b45cff" }) => {
  const m = useMemo(() => glow(color, 3.2 * on), [color, on]);
  const y = H - 0.08;
  return (
    <group>
      <NoInk>
        <mesh material={m} position={[0, y, Z0 + 0.012]}><boxGeometry args={[ROOM.x1 - X0 - 0.04, 0.012, 0.006]} /></mesh>
        <mesh material={m} position={[X0 + 0.012, y, (Z0 + ROOM.z1) / 2]}><boxGeometry args={[0.006, 0.012, ROOM.z1 - Z0 - 0.04]} /></mesh>
      </NoInk>
      {on > 0 ? [[-1.2, Z0 + 0.3], [0.6, Z0 + 0.3], [X0 + 0.3, 0.6]].map(([x, z], i) => <pointLight key={i} position={[x, y - 0.1, z]} color={color} intensity={0.3 * on} distance={2.6} decay={2} />) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the dresser (back-left corner)
const Dresser: React.FC<{ color: string; knob: string; h?: number; mirror?: boolean }> = ({ color, knob, h = DRESSER.h, mirror = false }) => {
  const m = useMemo(() => ({ b: std(color, 0.5), d: std(new THREE.Color(color).multiplyScalar(0.93).getStyle(), 0.5), k: std(knob, 0.3, 0.7), mir: new THREE.MeshStandardMaterial({ color: "#c8d4dc", roughness: 0.03, metalness: 0.9 }), f: std(color, 0.5) }), [color, knob]);
  const [x, , z] = DRESSER.pos, { w, d } = DRESSER;
  return (
    <group position={[x, 0, z]}>
      <mesh material={m.b} position-y={h / 2 + 0.03} castShadow receiveShadow><boxGeometry args={[w, h - 0.06, d]} /></mesh>
      <mesh material={m.b} position-y={h - 0.015} castShadow receiveShadow><boxGeometry args={[w + 0.03, 0.03, d + 0.02]} /></mesh>
      {[0.22, 0.46, 0.7].map((y, i) => (
        <group key={i}>
          <mesh material={m.d} position={[0, y * (h / 0.84), d / 2 + 0.006]}><boxGeometry args={[w - 0.06, 0.2 * (h / 0.84), 0.012]} /></mesh>
          {[-0.22, 0.22].map((kx) => <mesh key={kx} material={m.k} position={[kx, y * (h / 0.84), d / 2 + 0.016]}><sphereGeometry args={[0.013, 10, 8]} /></mesh>)}
        </group>
      ))}
      {mirror ? (
        <group position={[0, h + 0.42, -d / 2 + 0.03]}>
          <mesh material={m.f} castShadow><boxGeometry args={[0.6, 0.74, 0.03]} /></mesh>
          <mesh material={m.mir} position-z={0.017}><planeGeometry args={[0.52, 0.66]} /></mesh>
        </group>
      ) : null}
    </group>
  );
};
/** 2026: the gaming desk against the back wall left of the nightstand (+ monitor glowing, keyboard, the chair) */
const GamingDesk: React.FC<{ f: number }> = ({ f }) => {
  const m = useMemo(() => ({ top: std("#1f2128", 0.35), leg: std("#14151a", 0.3, 0.6), edge: std("#ff7a2a", 0.5), mon: std("#121318", 0.3), scr: glow("#6a8cff", 0.9), kb: std("#1a1b20", 0.4), rgb: glow("#3ad6c2", 1.6) }), []);
  const [x, , z] = DRESSER.pos, top = 0.74;
  void f;
  return (
    <group>
      <mesh material={m.top} position={[x, top - 0.017, z + 0.05]} castShadow receiveShadow><boxGeometry args={[1.0, 0.035, 0.55]} /></mesh>
      {[-0.45, 0.45].map((dx) => <mesh key={dx} material={m.leg} position={[x + dx, top / 2, z + 0.05]} castShadow><boxGeometry args={[0.05, top, 0.5]} /></mesh>)}
      <mesh material={m.edge} position={[x, top - 0.035, z + 0.33]}><boxGeometry args={[1.0, 0.006, 0.004]} /></mesh>
      <group position={[x, top, z - 0.08]}>
        <mesh material={m.mon} position-y={0.04} castShadow><boxGeometry args={[0.18, 0.012, 0.14]} /></mesh>
        <mesh material={m.mon} position-y={0.15} castShadow><boxGeometry args={[0.04, 0.22, 0.03]} /></mesh>
        <mesh material={m.mon} position={[0, 0.34, 0.02]} castShadow><boxGeometry args={[0.66, 0.38, 0.025]} /></mesh>
        <NoInk><mesh material={m.scr} position={[0, 0.34, 0.034]}><planeGeometry args={[0.62, 0.34]} /></mesh></NoInk>
      </group>
      <mesh material={m.kb} position={[x - 0.05, top + 0.012, z + 0.18]} castShadow><boxGeometry args={[0.4, 0.024, 0.13]} /></mesh>
      <NoInk><mesh material={m.rgb} position={[x - 0.05, top + 0.0, z + 0.246]}><boxGeometry args={[0.4, 0.004, 0.004]} /></mesh></NoInk>
      <GamingChair pos={[x + 0.1, 0, z + 0.62]} rotY={0.5} />
    </group>
  );
};

// ---------------------------------------------------------------- the rug + bed-foot clutter + walls, per era
const Rug: React.FC<{ era: Era7 }> = ({ era }) => {
  const teddy = useCloth("curly_teddy_natural", "#ffffff", 3, 2.4, { normalScale: 1.0 });
  const map = rugTex(era);
  const m = useMemo(() => { if (!teddy) return null; const t = teddy.clone(); t.map = map; t.color.set("#ffffff"); t.polygonOffset = true; t.polygonOffsetFactor = -1; t.polygonOffsetUnits = -1; return t; }, [teddy, map]);
  if (!m) return null;
  const oval = era === "e62";
  return oval
    ? <mesh material={m} rotation-x={-Math.PI / 2} position={[0.55, 0.004, 0.75]} scale={[1, 0.62, 1]} receiveShadow><circleGeometry args={[0.95, 48]} /></mesh>
    : <mesh material={m} rotation-x={-Math.PI / 2} position={[0.5, 0.004, 0.7]} receiveShadow><planeGeometry args={[1.9, 1.2]} /></mesh>;
};

export type EraPropsProps = { era: Era7; f?: number; lite?: boolean; led?: number; ring?: number; crtOn?: number };
/** everything era-specific around the bed (not the bed / nightstand / lamp) */
export const EraProps: React.FC<EraPropsProps> = ({ era, f = 0, lite = false, led = 1, ring = 0.6, crtOn = 1 }) => {
  const nt = NIGHT.h, nx = NIGHT.pos[0], nz = NIGHT.pos[2];
  const dTop = DRESSER.h, [dx, , dz] = DRESSER.pos;
  const LW = X0 + 0.004;           // left wall plane (posters face +x)
  const foot = BED.z1;
  return (
    <group>
      <EraCurtains era={era} />
      <Rug era={era} />
      {era === "e62" ? (
        <group>
          <Dresser color="#a8743e" knob="#d8b46a" mirror />
          <Radio62 pos={[dx - 0.22, dTop, dz + 0.02]} rotY={0.15} />
          <BookStack pos={[dx + 0.25, dTop, dz]} n={3} seed={62} size={[0.2, 0.15]} rotY={-0.2} />
          <ModelPlane pos={[-1.15, 1.95, -0.85]} rotY={0.7} />
          <Poster map={pennant62()} pos={[BED.x0 + 0.5, 1.5, Z0 + 0.004]} w={0.7} h={0.35} tilt={-0.06} alpha />
          <Poster map={poster62()} pos={[LW, 1.5, -0.7]} rotY={Math.PI / 2} w={0.4} h={0.8} frame="#6a4a2a" />
          <Glass pos={[nx - 0.14, nt, nz + 0.08]} />
          <BookStack pos={[nx - 0.06, nt, nz - 0.08]} n={1} seed={7} size={[0.18, 0.13]} rotY={0.3} />
          {!lite ? <>
            <Shoes pos={[BED.x1 + 0.3, 0, foot - 0.4]} rotY={0.3} color="#7a3a2a" sole="#3a2216" len={0.24} />
            <BookStack pos={[0.95, 0, foot + 0.15]} n={3} seed={9} size={[0.2, 0.26]} rotY={0.5} />
            <Box pos={[-1.75, 0, 0.6]} size={[0.5, 0.42, 0.38]} color="#7a5a3a" rotY={0.15} />
          </> : null}
        </group>
      ) : era === "e86" ? (
        <group>
          <Dresser color="#f2eee8" knob="#d0a850" mirror />
          <Boombox pos={[dx - 0.12, dTop, dz]} rotY={0.1} />
          <Cassettes pos={[dx + 0.3, dTop, dz + 0.08]} n={4} seed={2} />
          <Poster map={poster86a()} pos={[BED.x0 + 0.25, 1.62, Z0 + 0.004]} w={0.36} h={0.72} tilt={0.03} />
          <Poster map={poster86b()} pos={[LW, 1.5, -0.6]} rotY={Math.PI / 2} w={0.4} h={0.8} />
          <Cassettes pos={[nx - 0.12, nt, nz + 0.07]} n={2} seed={5} />
          <Box pos={[nx - 0.15, nt, nz - 0.1]} size={[0.14, 0.08, 0.07]} color="#f2a6c4" rotY={0.4} />
          {!lite ? <>
            <Shoes pos={[BED.x1 + 0.35, 0, foot - 0.35]} rotY={-0.4} color="#f4f2ee" sole="#ff5aa0" len={0.26} />
            <Beanbag pos={[1.55, 0, -0.35]} rotY={-0.4} color="#2ab4b0" seed={3} />
            <Cassettes pos={[0.9, 0.006, foot + 0.2]} n={3} seed={7} />
          </> : null}
        </group>
      ) : era === "e01" ? (
        <group>
          <Dresser color="#c99a64" knob="#7a5a3a" />
          <group scale={0.62} position={[dx, dTop, dz + 0.02]}><CRT pos={[0, 0, 0]} rotY={Math.PI} lf={f} on={crtOn} light={lite ? 0 : 0.6} /></group>
          <Controller pos={[dx + 0.33, dTop + 0.015, dz + 0.12]} rot={[0, 0.5, 0]} />
          <Poster map={posterRocket()} pos={[BED.x0 + 0.3, 1.62, Z0 + 0.004]} w={0.34} h={0.68} tilt={-0.03} />
          <Poster map={posterWave()} pos={[LW, 1.5, -0.6]} rotY={Math.PI / 2} w={0.55} h={0.55} />
          <Box pos={[nx - 0.12, nt, nz + 0.06]} size={[0.11, 0.07, 0.06]} color="#2a2c34" rotY={0.3} />
          <Box pos={[nx - 0.13, nt, nz - 0.08]} size={[0.06, 0.1, 0.02]} color="#8ad04a" rotY={0.2} r={0.008} />
          {!lite ? <>
            <InflatableChair pos={[1.55, 0, -0.35]} rotY={-0.6} />
            <Backpack pos={[BED.x1 + 0.35, 0, foot - 0.3]} rot={[0, -0.6, 0.1]} color="#2f5fb3" scale={0.85} seed={7} />
            <Shoes pos={[0.95, 0, foot + 0.2]} rotY={0.8} color="#f4f4f6" sole="#3a5ad8" len={0.27} />
            <Cable pts={[[dx + 0.33, dTop + 0.01, dz + 0.12], [dx + 0.42, dTop - 0.05, dz + 0.3], [dx + 0.45, 0.01, dz + 0.5]]} />
          </> : null}
        </group>
      ) : era === "e17" ? (
        <group>
          <Dresser color="#f4f2ee" knob="#c8a46a" mirror />
          <Plant pos={[dx - 0.3, dTop, dz]} />
          <BookStack pos={[dx + 0.22, dTop, dz]} n={2} seed={17} size={[0.22, 0.16]} rotY={0.2} />
          <FairySwag a={[BED.x0 - 0.05, 1.68, Z0 + 0.03]} b={[BED.x1 + 0.05, 1.68, Z0 + 0.03]} n={3} sag={0.1} light={lite ? 0 : 0.35} lights={2} />
          <Poster map={poster17()} pos={[LW, 1.5, -0.65]} rotY={Math.PI / 2} w={0.38} h={0.76} frame="#e8dccc" />
          <Poster map={posterDream()} pos={[-1.38, 1.85, Z0 + 0.004]} w={0.3} h={0.42} frame="#2a2a2a" />
          <Poster map={photoString()} pos={[BED.x0 + 0.5, 1.45, Z0 + 0.004]} w={0.8} h={0.4} alpha />
          <Glass pos={[nx - 0.14, nt, nz + 0.08]} />
          <Plant pos={[nx - 0.13, nt, nz - 0.08]} s={0.55} />
          {!lite ? <>
            <RingLight pos={[1.6, 0, -0.55]} rotY={-0.5} on={ring} />
            <Shoes pos={[BED.x1 + 0.32, 0, foot - 0.35]} rotY={-0.2} color="#f4f4f2" sole="#e8e4dc" len={0.26} />
          </> : null}
        </group>
      ) : (
        <group>
          <GamingDesk f={f} />
          <LedStrip on={led} />
          <Poster map={posterRacer()} pos={[-1.75, 1.85, Z0 + 0.004]} w={0.36} h={0.5} tilt={0.02} />
          <Poster map={posterHoops()} pos={[BED.x0 + 0.3, 1.66, Z0 + 0.004]} w={0.36} h={0.5} tilt={-0.025} />
          <Poster map={posterSlime()} pos={[LW, 1.55, -0.6]} rotY={Math.PI / 2} w={0.4} h={0.56} tilt={0.02} />
          <Box pos={[nx - 0.14, nt, nz + 0.08]} size={[0.065, 0.2, 0.065]} color="#3ab0e8" r={0.025} rough={0.3} />
          <Box pos={[nx - 0.12, nt, nz - 0.09]} size={[0.06, 0.03, 0.05]} color="#f4f4f6" r={0.012} rough={0.3} />
          <Plush pos={[BED.x1 - 0.1, BED.top + 0.02, -1.45]} color="#8ae0c8" rotY={-0.4} s={0.9} />
          {!lite ? <>
            <Plush pos={[1.5, 0, -0.9]} color="#ffb4d0" rotY={-0.6} s={1.4} />
            <Shoes pos={[BED.x1 + 0.32, 0, foot - 0.35]} rotY={-0.2} color="#f4f4f6" sole="#ff5a3a" len={0.27} />
            <mesh position={[1.0, 0.12, foot + 0.25]} castShadow><sphereGeometry args={[0.12, 24, 16]} /><meshStandardMaterial color="#e2692a" roughness={0.75} /></mesh>
            <Plant pos={[1.85, 0, -1.4]} s={1.6} />
          </> : null}
        </group>
      )}
      {/* a small book shelf on the left wall (every era) */}
      <group>
        <mesh position={[X0 + 0.11, 1.12, 0.25]} castShadow receiveShadow><boxGeometry args={[0.2, 0.025, 0.8]} /><meshStandardMaterial color={era === "e26" ? "#f0eef2" : era === "e17" ? "#f4f2ee" : "#a87a4e"} roughness={0.5} /></mesh>
        <BookRow pos={[X0 + 0.11, 1.1325, 0.25]} len={0.6} rotY={Math.PI / 2} seed={70 + era.length} depth={0.15} h={0.22} />
      </group>
    </group>
  );
};
