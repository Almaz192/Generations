// Video 06, agent C (1998): the Millennial boy's bedroom at night (s8, s9), video 03's bedroom idea re-dressed in our own
// room box (shell98): denim walls + border, grey-blue carpet, a plaid-covered bed with a wooden headboard against the right
// wall (head toward +x), a nightstand with a red-LED digital alarm clock + a moon night light, a shelf on the back wall above the
// bed head holding the toy (and books, a trophy, a globe), three invented posters + a pennant, glow-in-the-dark stars,
// mini blinds, a desk with a beige CRT PC, a toy chest with blocks. Every light has a visible source: window moon, the
// clock, the night light, the toy's eyes (FuzzToy glow).
//   <Bedroom98 clock="2:59" clockOn nightLight={0..1} toy={{ glow, blink, ... }} />
// Marks + card light: layout98.ts BEDROOM98.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { SHELL } from "../../../gen03/locations/rooms/layout";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { MiniBlinds, cushionGeo, tex } from "../../../gen03/locations/rooms/furniture";
import { RoomShell98 } from "./shell98";
import { FuzzToy, FuzzToyProps } from "./toy";
import { BED98, BEDROOM98 } from "./layout98";
import { clockFace, glowStar, pennant, plaid, posterDino, posterRocket, posterWave } from "./draw98";

const { x0: X0, x1: X1, z0: Z0, h: H } = SHELL;

export const RIG98 = {
  look: "interior" as const, keyColor: "#8aa2e8", sunWorld: [0.3, 0.55, 0.85] as V3, keyI: 0.32, fillI: 0.3, sky: "#2a3566", ground: "#1c1a28",
  target: [1.8, 0.8, -1.2] as V3, shadowSize: 4.5, background: false, envI: 0.25,
};

/** a decal material that never z-fights the surface it hangs on (polygon offset on top of the physical gap) */
const decal = (map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra });

/** duvet over the mattress footprint (length along x, head at +x): soft folds, drops on the near side (+z) and the foot (-x) */
function duvetGeo(L: number, Wd: number, drop: number, seed = 2) {
  const g = new THREE.PlaneGeometry(L + drop * 1.1, Wd + drop * 1.1, 64, 48);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const hl = L / 2, hw = Wd / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) - drop * 0.55, z = p.getZ(i) + drop * 0.55;
    let y = 0.03 * Math.sin(x * 7 + seed) * Math.sin(z * 6 + seed * 2) + 0.02 * Math.sin(x * 15 + z * 3) + 0.05 * Math.exp(-((x - 0.1) ** 2 + (z + 0.1) ** 2) * 5);
    if (x < -hl) { const d = -hl - x; x = -hl - 0.07 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) - 0.012 * Math.sin(z * 21 + seed); y = Math.min(y, 0) - d; }
    if (z > hw) { const d = z - hw; z = hw + 0.07 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) + 0.012 * Math.sin(x * 19); y = Math.min(y, 0) - d; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
const pillowGeo = () => {
  const b = new RoundedBoxGeometry(0.42, 0.14, 0.62, 5, 0.07);
  const p = b.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * (1 - 0.3 * (x / 0.21) ** 2 - 0.25 * (z / 0.31) ** 2)); }
  b.computeVertexNormals();
  return b;
};

const Bed98: React.FC = () => {
  const frame = usePBR(tex("curly_teddy_natural", 1, 1, { color: "#7a5a3a", normalScale: 0.2 }));
  const g = useMemo(() => ({
    base: cushionGeo(BED98.x1 - BED98.x0, 0.3, BED98.z1 - BED98.z0 + 0.06, 0.03), mattress: cushionGeo(BED98.x1 - BED98.x0 - 0.06, 0.24, BED98.z1 - BED98.z0 - 0.04, 0.05),
    head: cushionGeo(0.1, 1.15, BED98.z1 - BED98.z0 + 0.12, 0.03), duvet: duvetGeo(1.75, BED98.z1 - BED98.z0, 0.3), pillow: pillowGeo(),
  }), []);
  const m = useMemo(() => {
    const t = plaid(); t.repeat.set(6, 4);
    return { sheet: std("#e8edf5", 0.85), pillow: std("#f4f7fb", 0.8), duvet: new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }), wood: std("#8a6a44", 0.55), post: std("#6e4f30", 0.5) };
  }, []);
  void frame;
  const zc = (BED98.z0 + BED98.z1) / 2, xc = (BED98.x0 + BED98.x1) / 2;
  return (
    <group>
      <mesh geometry={g.base} material={m.wood} position={[xc, 0.15, zc]} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position={[xc, 0.42, zc]} castShadow receiveShadow />
      <mesh geometry={g.head} material={m.wood} position={[X1 - 0.07, 0.62, zc]} castShadow receiveShadow />
      <mesh geometry={g.duvet} material={m.duvet} position={[xc - 0.18, BED98.top - 0.02, zc]} castShadow receiveShadow />
      <mesh geometry={g.pillow} material={m.pillow} position={[2.5, BED98.top + 0.09, -1.72]} rotation-z={0.3} castShadow receiveShadow />
      <mesh geometry={g.pillow} material={m.pillow} position={[2.5, BED98.top + 0.09, -1.1]} rotation={[0, 0.1, 0.3]} castShadow receiveShadow />
      {/* footboard post caps */}
      {[BED98.z0 - 0.02, BED98.z1 + 0.02].map((z, i) => <mesh key={i} material={m.post} position={[BED98.x0 - 0.01, 0.42, z]} castShadow><boxGeometry args={[0.07, 0.48, 0.07]} /></mesh>)}
    </group>
  );
};

/** nightstand + the radio-alarm clock (red seven-segment digits) + the moon night light + a glass of water + a comic */
export const AlarmClock: React.FC<{ pos: V3; rotY?: number; time: string; colon?: boolean; on?: number }> = ({ pos, rotY = -0.25, time, colon = true, on = 1 }) => {
  const m = useMemo(() => ({ body: std("#26262c", 0.4), btn: std("#7a7a82", 0.4), grille: std("#1a1a1f", 0.8) }), []);
  const face = useMemo(() => {
    const map = clockFace(time, colon);
    return new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: map, map, emissiveIntensity: 2.6 * on, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }, [time, colon, on]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.body} position={[0, 0.04, 0]} castShadow receiveShadow><boxGeometry args={[0.17, 0.08, 0.06]} /></mesh>
      <NoInk><mesh material={face} position={[0, 0.045, 0.0335]}><planeGeometry args={[0.13, 0.065]} /></mesh></NoInk>
      {[-0.05, -0.016, 0.018, 0.052].map((x, i) => <mesh key={i} material={m.btn} position={[x, 0.083, 0.0]}><boxGeometry args={[0.024, 0.006, 0.03]} /></mesh>)}
      {on > 0 ? <pointLight position={[0, 0.07, 0.12]} color="#ff3a2a" intensity={0.5 * on} distance={1.6} decay={2} /> : null}
    </group>
  );
};

export const NightLight: React.FC<{ pos: V3; on?: number }> = ({ pos, on = 1 }) => {
  const m = useMemo(() => ({ base: std("#f1ece2", 0.5), moon: new THREE.MeshStandardMaterial({ color: "#fff1d6", emissive: "#ffb765", emissiveIntensity: 2.4 * on, roughness: 0.7 }) }), [on]);
  return (
    <group position={pos}>
      <mesh material={m.base} position={[0, 0.012, 0]} castShadow><cylinderGeometry args={[0.05, 0.058, 0.024, 20]} /></mesh>
      <NoInk><mesh material={m.moon} position={[0, 0.024, 0]} scale={[1, 1.15, 1]}><sphereGeometry args={[0.05, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></NoInk>
      {on > 0 ? <pointLight position={[0, 0.1, 0.05]} color="#ffb765" intensity={1.15 * on} distance={3.4} decay={1.8} /> : null}
    </group>
  );
};

const Nightstand98: React.FC<{ nightLight: number }> = ({ nightLight }) => {
  const m = useMemo(() => ({ wood: std("#9a7448", 0.5), knob: std("#c9a25a", 0.3, 0.9), glass: new THREE.MeshStandardMaterial({ color: "#cfe3f0", roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }), comic: std("#d8453a", 0.8), comic2: std("#2c86c8", 0.8) }), []);
  const [nx, , nz] = BEDROOM98.nightstand;
  return (
    <group>
      <group position={[nx, 0, nz]}>
        <mesh material={m.wood} position-y={0.27} castShadow receiveShadow><boxGeometry args={[0.42, 0.54, 0.4]} /></mesh>
        <mesh material={m.knob} position={[-0.215, 0.4, 0]}><sphereGeometry args={[0.013, 10, 8]} /></mesh>
        <mesh material={m.comic} position={[-0.06, 0.5445, 0.07]} rotation-y={0.2}><boxGeometry args={[0.15, 0.008, 0.2]} /></mesh>
        <mesh material={m.comic2} position={[-0.055, 0.5525, 0.075]} rotation-y={0.35}><boxGeometry args={[0.15, 0.008, 0.2]} /></mesh>
        <NoInk><mesh material={m.glass} position={[0.1, 0.592, 0.12]}><cylinderGeometry args={[0.03, 0.025, 0.1, 14]} /></mesh></NoInk>
      </group>
      <NightLight pos={BEDROOM98.nightLight} on={nightLight} />
    </group>
  );
};

/** wall shelf above the bed head: the radio-alarm clock (left), the toy slot at BEDROOM98.toy (middle), a trophy, a globe, books */
const Shelf98: React.FC<{ clock: string; clockOn: number; colon: boolean }> = ({ clock, clockOn, colon }) => {
  const m = useMemo(() => ({ wood: std("#8a6a44", 0.55), b1: std("#c8402f", 0.8), b2: std("#2c86c8", 0.8), b3: std("#e8c040", 0.8), b4: std("#4c9a58", 0.8), gold: std("#e0b84a", 0.3, 0.9), ball: std("#3f87c0", 0.5), stand: std("#2a2a2e", 0.5) }), []);
  const [sx, sy] = BEDROOM98.shelf;
  return (
    <group>
      <mesh material={m.wood} position={[sx, sy - 0.02, Z0 + 0.12]} castShadow receiveShadow><boxGeometry args={[0.98, 0.035, 0.24]} /></mesh>
      {[-0.42, 0.42].map((dx, i) => <mesh key={i} material={m.wood} position={[sx + dx, sy - 0.1, Z0 + 0.06]} castShadow><boxGeometry args={[0.03, 0.16, 0.1]} /></mesh>)}
      <AlarmClock pos={[BEDROOM98.clock[0], sy, BEDROOM98.clock[2]]} rotY={0.05} time={clock} on={clockOn} colon={colon} />
      {[[0.37, m.b1, 0.2, 0.03], [0.405, m.b2, 0.17, 0.03], [0.44, m.b3, 0.19, 0.025]].map(([dx, mat, h, w], i) => <mesh key={i} material={mat as THREE.Material} position={[sx + (dx as number) + 0.03, sy + (h as number) / 2, Z0 + 0.11]} castShadow><boxGeometry args={[w as number, h as number, 0.15]} /></mesh>)}
      <mesh material={m.b4} position={[sx + 0.47, sy + 0.1, Z0 + 0.11]} rotation-z={0.12} castShadow><boxGeometry args={[0.03, 0.2, 0.15]} /></mesh>
      <group position={[sx + 0.22, sy, Z0 + 0.12]}>
        <mesh material={m.stand} position-y={0.02}><boxGeometry args={[0.08, 0.04, 0.08]} /></mesh>
        <mesh material={m.gold} position-y={0.09} castShadow><cylinderGeometry args={[0.012, 0.012, 0.1, 8]} /></mesh>
        <mesh material={m.gold} position-y={0.17} castShadow><cylinderGeometry args={[0.045, 0.02, 0.09, 14]} /></mesh>
      </group>
    </group>
  );
};

/** posters, pennant, glow stars: all hang with a 6-10 mm gap + polygon offset (no z-fighting with the wall) */
const Decor98: React.FC<{ starGlow: number }> = ({ starGlow }) => {
  const m = useMemo(() => ({
    rocket: decal(posterRocket()), dino: decal(posterDino()), wave: decal(posterWave()),
    pennant: decal(pennant(), { transparent: true, alphaTest: 0.4 }),
    tape: new THREE.MeshStandardMaterial({ color: "#f3e8c0", roughness: 0.9, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  }), []);
  const star = useMemo(() => new THREE.MeshStandardMaterial({ map: glowStar(), emissiveMap: glowStar(), emissive: "#b8ff50", emissiveIntensity: 1.1 * starGlow, color: "#7a9a44", roughness: 0.8, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), [starGlow]);
  const zb = Z0 + 0.007;
  // stars: a scatter on the back wall above the shelf + the right wall near the ceiling
  const stars = useMemo(() => {
    const out: { p: V3; r: number; s: number; wall: "back" | "right" }[] = [];
    const rnd = (i: number) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 16; i++) out.push({ wall: "back", p: [1.2 + rnd(i) * 1.55, 1.85 + rnd(i + 40) * 0.55, 0], r: rnd(i + 9) * 0.5, s: 0.06 + rnd(i + 20) * 0.06 });
    for (let i = 0; i < 12; i++) out.push({ wall: "right", p: [0, 1.5 + rnd(i + 70) * 0.9, -2.2 + rnd(i + 80) * 3.3], r: rnd(i + 19) * 0.5, s: 0.06 + rnd(i + 30) * 0.06 });
    return out;
  }, []);
  return (
    <group>
      <mesh material={m.rocket} position={[-0.95, 1.5, zb]} rotation-z={0.02}><planeGeometry args={[0.5, 1.0]} /></mesh>
      <mesh material={m.dino} position={[-0.38, 1.45, zb]} rotation-z={-0.03}><planeGeometry args={[0.46, 0.92]} /></mesh>
      <mesh material={m.wave} position={[X1 - 0.007, 1.62, -0.95]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.7, 0.7]} /></mesh>
      <mesh material={m.pennant} position={[X1 - 0.007, 1.18, 0.15]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.6, 0.3]} /></mesh>
      {[[-1.15, 2.0], [-0.75, 2.0], [-0.55, 1.97], [-0.2, 1.95]].map(([x, y], i) => <mesh key={i} material={m.tape} position={[x, y, zb + 0.004]} rotation-z={0.5 - (i % 2)}><planeGeometry args={[0.07, 0.022]} /></mesh>)}
      <NoInk>
        {stars.map((s, i) => s.wall === "back"
          ? <mesh key={i} material={star} position={[s.p[0], s.p[1], Z0 + 0.012 + i * 0.0002]} rotation-z={s.r}><planeGeometry args={[s.s, s.s]} /></mesh>
          : <mesh key={i} material={star} position={[X1 - 0.012 - i * 0.0002, s.p[1], s.p[2]]} rotation={[0, -Math.PI / 2, s.r]}><planeGeometry args={[s.s, s.s]} /></mesh>)}
      </NoInk>
    </group>
  );
};

const Desk98: React.FC = () => {
  const m = useMemo(() => ({ top: std("#c9a878", 0.5), leg: std("#a58660", 0.5), beige: std("#d8d0bc", 0.55), screen: std("#10131a", 0.12, 0.2), chair: std("#2f4f86", 0.7), key: std("#cfc7b2", 0.6), pad: std("#3a6aa8", 0.8) }), []);
  const x = X0 + 0.32, z = 0.55;
  return (
    <group>
      <mesh material={m.top} position={[x, 0.74, z]} castShadow receiveShadow><boxGeometry args={[0.6, 0.035, 1.2]} /></mesh>
      {[[-0.26, -0.55], [0.26, -0.55], [-0.26, 0.55], [0.26, 0.55]].map(([dx, dz], i) => <mesh key={i} material={m.leg} position={[x + dx, 0.37, z + dz]} castShadow><boxGeometry args={[0.035, 0.74, 0.035]} /></mesh>)}
      {/* beige CRT monitor (off), tower, keyboard */}
      <mesh material={m.beige} position={[x - 0.02, 0.96, z - 0.05]} rotation-y={Math.PI / 2} castShadow><boxGeometry args={[0.38, 0.36, 0.34]} /></mesh>
      <mesh material={m.screen} position={[x + 0.152, 0.965, z - 0.05]} rotation-y={Math.PI / 2}><planeGeometry args={[0.27, 0.25]} /></mesh>
      <mesh material={m.beige} position={[x - 0.02, 0.775, z - 0.05]}><boxGeometry args={[0.28, 0.02, 0.28]} /></mesh>
      <mesh material={m.beige} position={[x - 0.04, 1.0, z + 0.42]} castShadow><boxGeometry args={[0.2, 0.44, 0.4]} /></mesh>
      <mesh material={m.key} position={[x + 0.14, 0.76, z - 0.05]} rotation-y={Math.PI / 2} castShadow><boxGeometry args={[0.15, 0.025, 0.42]} /></mesh>
      {/* chair */}
      <group position={[x + 0.7, 0, z + 0.05]} rotation-y={-1.3}>
        <mesh material={m.chair} position-y={0.46} castShadow><boxGeometry args={[0.44, 0.06, 0.42]} /></mesh>
        <mesh material={m.chair} position={[0, 0.74, -0.2]} castShadow><boxGeometry args={[0.42, 0.5, 0.05]} /></mesh>
        {[[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].map(([dx, dz], i) => <mesh key={i} material={m.leg} position={[dx, 0.22, dz]}><cylinderGeometry args={[0.014, 0.012, 0.44, 8]} /></mesh>)}
      </group>
    </group>
  );
};

const ToyChest: React.FC = () => {
  const m = useMemo(() => ({ red: std("#b83a30", 0.6), band: std("#e8c040", 0.5), b1: std("#2c86c8", 0.6), b2: std("#e8c040", 0.6), b3: std("#4c9a58", 0.6), b4: std("#d8453a", 0.6), ball: std("#e8803a", 0.6), bear: std("#b98a5a", 0.95) }), []);
  return (
    <group>
      <group position={[0.28, 0, -1.25]} rotation-y={0.15}>
        <mesh material={m.red} position-y={0.22} castShadow receiveShadow><boxGeometry args={[0.5, 0.44, 0.78]} /></mesh>
        <mesh material={m.band} position={[0, 0.455, 0]} castShadow><boxGeometry args={[0.52, 0.03, 0.8]} /></mesh>
        <mesh material={m.bear} position={[0, 0.54, 0.1]} castShadow><sphereGeometry args={[0.11, 14, 10]} /></mesh>
        <mesh material={m.bear} position={[0.02, 0.68, 0.1]} castShadow><sphereGeometry args={[0.08, 14, 10]} /></mesh>
      </group>
      {/* scattered building blocks + a ball on the carpet */}
      {[[0.55, 0.05, 0.9, m.b1], [0.7, 0.9, 0.5, m.b2], [0.82, 0.12, 0.8, m.b3], [0.45, 0.4, 1.15, m.b4], [0.2, 0.3, 0.55, m.b1]].map(([x, z, rr, mat], i) => (
        <mesh key={i} material={mat as THREE.Material} position={[x as number, 0.02, (z as number) + 0.6]} rotation-y={rr as number} castShadow><boxGeometry args={[0.07, 0.04, 0.07]} /></mesh>
      ))}
      <mesh material={m.ball} position={[-0.35, 0.12, 0.9]} castShadow><sphereGeometry args={[0.12, 18, 14]} /></mesh>
    </group>
  );
};

export type Bedroom98Props = {
  rig?: boolean; rigOverrides?: RigProps;
  clock?: string; clockOn?: number; colon?: boolean;
  nightLight?: number;
  toy?: Omit<FuzzToyProps, "pos"> | null;
  starGlow?: number; moon?: number;
};
export const Bedroom98: React.FC<Bedroom98Props> = ({ rig = true, rigOverrides, clock = "2:59", clockOn = 1, colon = true, nightLight = 0, toy = {}, starGlow = 1, moon = 1 }) => (
  <group>
    {rig ? <LookRig {...RIG98} {...rigOverrides} /> : null}
    <RoomShell98 dress="bed98" doorOpen={1.2} env={0.3} />
    <MiniBlinds open={0.5} color="#d9d2c0" />
    <Bed98 />
    <Nightstand98 nightLight={nightLight} />
    <Shelf98 clock={clock} clockOn={clockOn} colon={colon} />
    {toy ? <FuzzToy pos={BEDROOM98.toy} size={0.27} {...toy} /> : null}
    <Decor98 starGlow={starGlow} />
    <Desk98 />
    <ToyChest />
    {/* the window moon: a visible source (the bright pane) */}
    <pointLight position={[0.9, 1.7, Z0 + 0.5]} color="#7d98e8" intensity={2.2 * moon} distance={4.5} decay={2} />
    <pointLight position={[-1.2, 1.9, 0.4]} color="#4a5a9a" intensity={0.25} distance={5} decay={2} />
  </group>
);
void glow; void H;
