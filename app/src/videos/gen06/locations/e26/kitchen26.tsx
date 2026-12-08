// Video 06, 2026 Christmas Eve: the kitchen (agent E). Video 03's room box (RoomShell "live17": neutral walls, laminate,
// shaker door, night outside) re-dressed as a modern kitchen: white shaker cabinets with a quartz counter along the back
// wall, a stainless fridge covered in Christmas cards, a red-clothed table under a pendant lamp (the warm key), cookies
// cooling on a rack, a candle, milk + cookies for Santa, a string-light garland, a wreath and paper snowflakes on the
// night window, and (through the open doorway on the left) a small lit Christmas tree with presents in the dim hall.
// Marks (world metres): K26. Everything lit has a visible source: pendant, candle, tree, garland bulbs, window.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { NOINK } from "../../../../engine/ink";
import { NoInk } from "../../../gen01/locations/house/kit";
import { RoomShell } from "../../../gen03/locations/rooms/shell";
import { RIGS, SHELL } from "../../../gen03/locations/rooms/layout";
import { FairySwag, Mug } from "../../../gen03/locations/rooms/furniture";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { cookieTex, cardTex, envelopeTex, wreathTex, snowflakeTex } from "./art";

const { z0: Z0 } = SHELL;
const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
const CT = 0.92;          // counter top
const rbx = (w: number, h: number, d: number, r = 0.006) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));

/** marks (world metres) */
export const K26 = {
  table: { x: -0.85, z: 0.15, w: 1.7, d: 0.95, top: 0.76 },
  /** Alpha's seat on the far side of the table: the card plane 3.5 cm behind the table edge, facing the camera (+z) */
  alphaZ: 0.15 - 0.475 - 0.035,
  alphaX: -0.85,
  /** the letter lies in front of him (right of centre for a right-hander): centre of the sheet */
  pendant: [-0.85, 1.78, 0.12] as V3,
  tree: [-1.62, 0, -3.5] as V3,
  /** card lights (gain, tint): the warm pendant + candle on Alpha at the table; Grandpa standing by the window */
  light: { alpha: { gain: 0.98, tint: "#ffe6c8" }, grandpa: { gain: 0.98, tint: "#ffe2c0" } },
};
export const RIG26K = { ...RIGS.live17, keyColor: "#ffd9a8", sunWorld: [0.25, 0.9, 0.6] as V3, keyI: 0.62, fillI: 0.78, sky: "#6e7498", ground: "#4a3a30", target: [-0.6, 0.9, 0.0] as V3, shadowSize: 4.5, envI: 0.35 };

// ---------------------------------------------------------------- cabinets, counter, fridge
const Cabinets: React.FC = () => {
  const m = useMemo(() => ({
    door: std("#f2efe8", 0.45), carc: std("#e6e2d8", 0.55), kick: std("#2a2622", 0.8), top: std("#ece9e2", 0.28), brass: std("#c9a25a", 0.3, 0.9),
  }), []);
  const g = useMemo(() => {
    const out: { k: keyof typeof m; geo: THREE.BufferGeometry; p: V3 }[] = [];
    const add = (k: keyof typeof m, geo: THREE.BufferGeometry, p: V3) => out.push({ k, geo, p });
    // base run x -1.3 .. 1.9 against the back wall (fronts +z), depth 0.62
    const x0 = -1.3, x1 = 1.9, depth = 0.62, zc = Z0 + depth / 2, zf = Z0 + depth;
    add("carc", rbx(x1 - x0, CT - 0.14 - 0.04, depth - 0.04, 0.004), [(x0 + x1) / 2, 0.1 + (CT - 0.18) / 2, zc - 0.02]);
    add("kick", rbx(x1 - x0, 0.1, depth - 0.1, 0.004), [(x0 + x1) / 2, 0.05, zc - 0.05]);
    const n = Math.round((x1 - x0) / 0.53), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const cx = x0 + w * (i + 0.5);
      add("door", rbx(w - 0.012, 0.15, 0.022, 0.004), [cx, CT - 0.04 - 0.095, zf - 0.011]);
      add("door", rbx(w - 0.012, 0.56, 0.022, 0.004), [cx, 0.1 + 0.3, zf - 0.011]);
      add("brass", rbx(0.1, 0.012, 0.018, 0.004), [cx, CT - 0.12, zf + 0.012]);
      add("brass", rbx(0.012, 0.1, 0.018, 0.004), [cx + (i % 2 ? -1 : 1) * (w / 2 - 0.07), 0.55, zf + 0.012]);
    }
    // quartz top, with a gap for nothing (the window sits above it); splash only left of the window
    add("top", rbx(x1 - x0 + 0.04, 0.04, depth + 0.03, 0.004), [(x0 + x1) / 2, CT - 0.02, Z0 + (depth + 0.03) / 2]);
    add("top", rbx(0.2 + 0.0, 0.1, 0.014), [-1.2, CT + 0.05, Z0 + 0.012]);
    // wall cabinets left of the window x -1.3 .. 0.1, y 1.45 .. 2.2
    const ux0 = -1.3, ux1 = 0.1, uy0 = 1.45, uy1 = 2.2, ud = 0.33;
    add("carc", rbx(ux1 - ux0, uy1 - uy0, ud - 0.02, 0.004), [(ux0 + ux1) / 2, (uy0 + uy1) / 2, Z0 + ud / 2 - 0.01]);
    const nu = 3, uw = (ux1 - ux0) / nu;
    for (let i = 0; i < nu; i++) {
      const cx = ux0 + uw * (i + 0.5);
      add("door", rbx(uw - 0.012, uy1 - uy0 - 0.02, 0.022, 0.004), [cx, (uy0 + uy1) / 2, Z0 + ud - 0.011]);
      add("brass", rbx(0.012, 0.09, 0.018, 0.004), [cx + (i % 2 ? -1 : 1) * (uw / 2 - 0.06), uy0 + 0.11, Z0 + ud + 0.012]);
    }
    return out;
  }, []);
  return <group>{g.map((o, i) => <mesh key={i} geometry={o.geo} material={m[o.k]} position={o.p} castShadow receiveShadow />)}</group>;
};

/** stainless double-door-ish fridge (at the right end of the counter) with cards, a kid's drawing and magnets */
const Fridge: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => ({ body: rbx(0.82, 1.78, 0.72, 0.03), doorL: rbx(0.4, 1.2, 0.05, 0.015), doorR: rbx(0.4, 1.2, 0.05, 0.015), fr: rbx(0.82, 0.56, 0.05, 0.015), handle: rbx(0.022, 0.5, 0.03, 0.01) }), []);
  const m = useMemo(() => ({ steel: std("#b8bcc2", 0.3, 0.7), dark: std("#6c7078", 0.4, 0.7) }), []);
  const cards: [number, number, number, number][] = [[-0.26, 1.2, 0, 0.12], [-0.04, 1.28, 1, -0.08], [0.2, 1.18, 2, 0.1], [-0.2, 0.9, 3, -0.1], [0.06, 0.84, 4, 0.06], [0.28, 0.92, 0, -0.07]];
  const cm = useMemo(() => [0, 1, 2, 3, 4].map((k) => new THREE.MeshStandardMaterial({ map: cardTex(k), roughness: 0.8, transparent: true, alphaTest: 0.2 })), []);
  return (
    <group position={pos}>
      <mesh geometry={g.body} material={m.steel} position={[0, 0.89, -0.36]} castShadow receiveShadow />
      <mesh geometry={g.fr} material={m.steel} position={[0, 1.45, 0.018]} castShadow />
      <mesh geometry={g.doorL} material={m.steel} position={[-0.205, 0.62, 0.018]} castShadow />
      <mesh geometry={g.doorR} material={m.steel} position={[0.205, 0.62, 0.018]} castShadow />
      <mesh geometry={g.handle} material={m.dark} position={[-0.03, 0.72, 0.058]} />
      <mesh geometry={g.handle} material={m.dark} position={[0.03, 0.72, 0.058]} />
      {cards.map(([x, y, k, r], i) => <mesh key={i} material={cm[k]} position={[x, y, 0.046 + i * 0.0007]} rotation-z={r}><planeGeometry args={[0.15, 0.2]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the table (oak, a deep apron hides the card's legs) + a red runner
const Table: React.FC = () => {
  const { x, z, w, d, top } = K26.table;
  const oak = useCloth("laminate_floor_02", "#c19666", 1, 1, { normalScale: 0.4 });
  const oak2 = useCloth("laminate_floor_02", "#a47c50", 1, 1, { normalScale: 0.4 });
  const run = useCloth("waffle_pique_cotton", "#9c2f2c", 5, 1, { normalScale: 0.4 });
  const g = useMemo(() => ({ top: rbx(w, 0.04, d, 0.008), apron: rbx(w - 0.1, 0.3, d - 0.1, 0.006), leg: rbx(0.08, top - 0.04, 0.08, 0.008), run: rbx(w * 0.84, 0.004, 0.3, 0.002), edge: rbx(0.014, 0.0045, 0.3, 0.002) }), [w, d, top]);
  const gold = useMemo(() => std("#e0c27a", 0.4, 0.5), []);
  if (!oak || !oak2 || !run) return null;
  return (
    <group>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <mesh key={i} geometry={g.leg} material={oak2} position={[x + sx * (w / 2 - 0.07), (top - 0.04) / 2, z + sz * (d / 2 - 0.07)]} castShadow receiveShadow />)}
      <mesh geometry={g.apron} material={oak2} position={[x, top - 0.04 - 0.15, z]} castShadow receiveShadow />
      <mesh geometry={g.top} material={oak} position={[x, top - 0.02, z]} castShadow receiveShadow />
      <mesh geometry={g.run} material={run} position={[x, top + 0.002, z + 0.16]} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.edge} material={gold} position={[x + s * (w * 0.42 - 0.007), top + 0.0045, z + 0.16]} />)}
    </group>
  );
};

/** a wooden dining chair seen from the front (Alpha sits on it: only its back posts / slats show beside and above him) */
const Chair: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => std("#a0743f", 0.55), []);
  const g = useMemo(() => ({ post: rbx(0.04, 0.55, 0.04, 0.01), slat: rbx(0.34, 0.055, 0.022, 0.006), seat: rbx(0.42, 0.04, 0.4, 0.01), leg: rbx(0.04, 0.44, 0.04, 0.01) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.seat} material={m} position={[0, 0.46, 0]} castShadow receiveShadow />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <mesh key={i} geometry={g.leg} material={m} position={[sx * 0.18, 0.22, sz * 0.17]} castShadow />)}
      {[-1, 1].map((s) => <mesh key={s} geometry={g.post} material={m} position={[s * 0.18, 0.74, -0.17]} castShadow />)}
      {[0.62, 0.72, 0.82].map((y) => <mesh key={y} geometry={g.slat} material={m} position={[0, y, -0.17]} castShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- the pendant lamp over the table (the warm key)
const Pendant: React.FC<{ on?: number }> = ({ on = 1 }) => {
  const [x, y, z] = K26.pendant;
  const m = useMemo(() => ({ shade: new THREE.MeshStandardMaterial({ color: "#fff3dc", emissive: "#ffd9a0", emissiveIntensity: 2.6, roughness: 0.6, side: THREE.DoubleSide }), cord: std("#222", 0.6), cap: std("#2a2622", 0.4, 0.5) }), []);
  return (
    <group>
      <mesh material={m.cord} position={[x, (y + 2.5) / 2, z]}><cylinderGeometry args={[0.004, 0.004, 2.5 - y, 6]} /></mesh>
      <mesh material={m.cap} position={[x, y + 0.2, z]}><cylinderGeometry args={[0.03, 0.03, 0.05, 12]} /></mesh>
      <NoInk><mesh material={m.shade} position={[x, y, z]}><cylinderGeometry args={[0.07, 0.2, 0.2, 28, 1, true]} /></mesh></NoInk>
      <pointLight position={[x, y - 0.18, z]} color="#ffdcae" intensity={3.1 * on} distance={0} decay={1.6} />
    </group>
  );
};

// ---------------------------------------------------------------- table / counter dressing
/** the cookie cooling rack with a dozen Christmas cookies (counter, behind Alpha) */
export const CookieRack: React.FC<{ pos: V3; rotY?: number; n?: number }> = ({ pos, rotY = 0, n = 9 }) => {
  const m = useMemo(() => ({ wire: std("#9a9ca2", 0.35, 0.8), cookie: [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ map: cookieTex(k), roughness: 0.85, transparent: true, alphaTest: 0.3 })), tin: std("#d9322e", 0.45, 0.3) }), []);
  const g = useMemo(() => ({ bar: new THREE.BoxGeometry(0.42, 0.003, 0.003), bar2: new THREE.BoxGeometry(0.003, 0.003, 0.3), leg: new THREE.BoxGeometry(0.006, 0.018, 0.006), cookie: new THREE.PlaneGeometry(0.075, 0.075) }), []);
  const spots: [number, number, number, number][] = [[-0.15, -0.09, 0, 0.3], [-0.05, -0.09, 1, -0.2], [0.05, -0.09, 2, 0.1], [0.15, -0.09, 3, 0], [-0.15, 0.0, 3, 0.4], [-0.05, 0.0, 0, -0.3], [0.05, 0.0, 1, 0.3], [0.15, 0.0, 2, -0.2], [-0.1, 0.09, 2, 0.2], [0.0, 0.09, 3, 0], [0.1, 0.09, 0, 0.5]];
  return (
    <group position={pos} rotation-y={rotY}>
      {[-0.12, -0.06, 0, 0.06, 0.12].map((z) => <mesh key={z} geometry={g.bar} material={m.wire} position={[0, 0.018, z * 1.2]} />)}
      {[-0.2, -0.1, 0, 0.1, 0.2].map((x) => <mesh key={x} geometry={g.bar2} material={m.wire} position={[x, 0.0195, 0]} />)}
      {[[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={m.wire} position={[x, 0.009, z]} />)}
      {spots.slice(0, n).map(([x, z, k, r], i) => <mesh key={i} geometry={g.cookie} material={m.cookie[k]} position={[x, 0.0245 + i * 0.0002, z]} rotation={[-Math.PI / 2, 0, r]} />)}
    </group>
  );
};

/** milk glass + a plate of cookies for Santa */
export const SantaPlate: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ plate: std("#f4f1ea", 0.3), rim: std("#c9302c", 0.4), glass: new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.08, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), milk: new THREE.MeshStandardMaterial({ color: "#fbfbf8", roughness: 0.35, emissive: "#fff6e0", emissiveIntensity: 0.35 }), cookie: [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ map: cookieTex(k), roughness: 0.85, transparent: true, alphaTest: 0.3 })) }), []);
  const g = useMemo(() => ({ plate: new THREE.CylinderGeometry(0.1, 0.08, 0.016, 28), rim: new THREE.TorusGeometry(0.093, 0.004, 6, 28), glass: new THREE.CylinderGeometry(0.036, 0.032, 0.11, 20, 1, true), milk: new THREE.CylinderGeometry(0.033, 0.03, 0.085, 20), cookie: new THREE.PlaneGeometry(0.07, 0.07) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.plate} material={m.plate} position={[0, 0.008, 0]} castShadow receiveShadow />
      <mesh geometry={g.rim} material={m.rim} position={[0, 0.0165, 0]} rotation-x={Math.PI / 2} />
      {[[-0.035, -0.02, 0, 0.3], [0.03, -0.03, 1, -0.4], [0.0, 0.035, 2, 0.1]].map(([x, z, k, r], i) => <mesh key={i} geometry={g.cookie} material={m.cookie[k]} position={[x, 0.0185 + i * 0.0006, z]} rotation={[-Math.PI / 2, 0, r]} />)}
      <group position={[0.15, 0, 0.03]}>
        <mesh geometry={g.milk} material={m.milk} position={[0, 0.045, 0]} castShadow />
        <mesh geometry={g.glass} material={m.glass} position={[0, 0.055, 0]} />
      </group>
    </group>
  );
};

/** a jar candle with a live flame (flicker from the frame number) + its warm light */
export const Candle: React.FC<{ pos: V3; f?: number; on?: number }> = ({ pos, f = 0, on = 1 }) => {
  const m = useMemo(() => ({ jar: new THREE.MeshStandardMaterial({ color: "#b73a34", roughness: 0.2, transparent: true, opacity: 0.8 }), wax: std("#f6ecd0", 0.6), wick: std("#222", 0.8), flame: new THREE.MeshBasicMaterial({ color: "#ffd27a" }), core: new THREE.MeshBasicMaterial({ color: "#fff4cf" }) }), []);
  const g = useMemo(() => ({ jar: new THREE.CylinderGeometry(0.04, 0.04, 0.075, 22), wax: new THREE.CylinderGeometry(0.036, 0.036, 0.055, 22), flame: new THREE.SphereGeometry(0.0085, 12, 10), wick: new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 5) }), []);
  const fl = 1 + 0.12 * Math.sin(f * 0.9) + 0.08 * Math.sin(f * 2.3 + 1);
  return (
    <group position={pos}>
      <mesh geometry={g.jar} material={m.jar} position={[0, 0.0375, 0]} castShadow />
      <mesh geometry={g.wax} material={m.wax} position={[0, 0.04, 0]} />
      <mesh geometry={g.wick} material={m.wick} position={[0, 0.084, 0]} />
      <NoInk>
        <mesh geometry={g.flame} material={m.flame} position={[0, 0.1, 0]} scale={[0.9, 1.7 * fl, 0.9]} />
        <mesh geometry={g.flame} material={m.core} position={[0, 0.095, 0]} scale={[0.45, 0.9 * fl, 0.45]} />
      </NoInk>
      <pointLight position={[0, 0.12, 0.02]} color="#ffb766" intensity={0.55 * on * fl} distance={1.6} decay={2} />
    </group>
  );
};

/** the envelope he will post (face up, "TO: SANTA") */
export const Envelope: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: envelopeTex(), roughness: 0.9 }), []);
  const g = useMemo(() => rbx(0.17, 0.003, 0.085, 0.0008), []);
  const edge = useMemo(() => std("#efe6d0", 0.9), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g} material={[edge, edge, m, edge, edge, edge]} position-y={0.0015} castShadow receiveShadow />
    </group>
  );
};

/** a few Christmas cards standing on the table / counter */
export const StandCards: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ map: cardTex(k), roughness: 0.85, side: THREE.DoubleSide, transparent: true, alphaTest: 0.2 })), []);
  return (
    <group position={pos} rotation-y={rotY}>
      {[[-0.07, 0.18, 0, 0.12], [0.0, 0.14, 1, -0.1], [0.07, 0.17, 2, 0.06]].map(([x, z, k, r], i) => (
        <mesh key={i} material={m[k]} position={[x, 0.085, z * 0.2]} rotation={[-0.16, r + (i - 1) * 0.1, 0]} castShadow><planeGeometry args={[0.085, 0.113]} /></mesh>
      ))}
    </group>
  );
};

/** wreath on the window (hung in the opening, 3 cm in front of the glass) + paper snowflakes in the panes */
const WindowXmas: React.FC = () => {
  const w = useMemo(() => new THREE.MeshStandardMaterial({ map: wreathTex(), transparent: true, alphaTest: 0.3, roughness: 0.9 }), []);
  const sf = useMemo(() => [0, 1, 2].map((k) => new THREE.MeshBasicMaterial({ map: snowflakeTex(k), transparent: true, alphaTest: 0.3 })), []);
  return (
    <group>
      <mesh material={w} position={[1.42, 1.5, Z0 + 0.05]}><planeGeometry args={[0.5, 0.5]} /></mesh>
      <NoInk>{[[0.35, 1.9, 0.13, 0], [0.5, 1.2, 0.1, 1], [1.4, 1.85, 0.12, 2], [1.45, 1.15, 0.09, 1], [1.2, 1.95, 0.08, 0]].map(([x, y, s, k], i) => <mesh key={i} material={sf[k]} position={[x, y, Z0 + 0.035]}><planeGeometry args={[s, s]} /></mesh>)}</NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- the little tree in the hall (seen through the doorway)
const HALL = { x: -1.85, z: -3.3 };
const HallTree: React.FC = () => {
  const m = useMemo(() => ({ leaf: std("#2f7a45", 0.9), trunk: std("#6a4a2a", 0.8), pot: std("#a8322e", 0.5), star: new THREE.MeshStandardMaterial({ color: "#ffe9a0", emissive: "#ffd86a", emissiveIntensity: 5, roughness: 0.4 }), bulb: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 4, roughness: 0.4 }) }), []);
  const lights = useMemo(() => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 8, 6), m.bulb, 64);
    const cols = ["#ff4a3a", "#ffd23a", "#5aa8ff", "#5be07a", "#ff7ad0"], mx = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < 64; i++) {
      const u = (i + 0.5) / 64, y = 0.22 + u * 1.0, r = (0.5 * (1.18 - (y - 0.1) / 1.2)) * 0.98, a = i * 2.4 + u * 6;
      mx.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); mesh.setMatrixAt(i, mx); mesh.setColorAt(i, c.set(cols[i % cols.length]).multiplyScalar(2.2));
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere(); mesh.layers.set(NOINK);
    return mesh;
  }, [m]);
  const gifts: [number, number, number, string, string][] = [[-0.34, 0.2, 0.3, "#d9322e", "#ffd23a"], [0.36, 0.14, 0.4, "#2b6fd0", "#ffffff"], [0.12, 0.34, 0.16, "#2f9a58", "#d9322e"], [-0.1, -0.4, 0.22, "#f2c230", "#d9322e"]];
  return (
    <group position={[HALL.x, 0, HALL.z]}>
      {/* a small console table lifts the little tree into the doorway's view */}
      <mesh material={m.trunk} position={[0, 0.34, 0]} castShadow receiveShadow><boxGeometry args={[0.9, 0.05, 0.4]} /></mesh>
      {[[-0.4, -0.16], [0.4, -0.16], [-0.4, 0.16], [0.4, 0.16]].map(([x, z], i) => <mesh key={i} material={m.trunk} position={[x, 0.16, z]}><boxGeometry args={[0.04, 0.32, 0.04]} /></mesh>)}
      <group position={[0, 0.365, 0]} scale={0.78}>
      <mesh material={m.pot} position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.2, 0.15, 0.14, 16]} /></mesh>
      <mesh material={m.trunk} position={[0, 0.2, 0]}><cylinderGeometry args={[0.03, 0.04, 0.2, 8]} /></mesh>
      {[[0.5, 0.5, 0.2], [0.4, 0.42, 0.5], [0.3, 0.34, 0.76], [0.2, 0.28, 1.0]].map(([r, h, y], i) => <mesh key={i} material={m.leaf} position={[0, y + h / 2 - 0.1, 0]} castShadow><coneGeometry args={[r, h + 0.12, 18]} /></mesh>)}
      <primitive object={lights} dispose={null} />
      <NoInk><mesh material={m.star} position={[0, 1.38, 0]}><octahedronGeometry args={[0.045, 0]} /></mesh></NoInk>
      {gifts.map(([x, z, s, c, rb], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={i * 0.7}>
          <mesh material={std(c, 0.6)} position={[0, s * 0.3, 0]} castShadow><boxGeometry args={[s, s * 0.6, s * 0.8]} /></mesh>
          <mesh material={std(rb, 0.5)} position={[0, s * 0.3, 0]}><boxGeometry args={[s * 0.18, s * 0.62, s * 0.82]} /></mesh>
        </group>
      ))}
      </group>
      <pointLight position={[0, 1.0, 0.5]} color="#ffc27a" intensity={2.4} distance={4.2} decay={1.8} />
      <pointLight position={[0.3, 0.9, 0.3]} color="#7aa8ff" intensity={0.55} distance={2.4} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------- the tablet (on a stand) + the letter sheet
export const TABLET = { w: 0.245, h: 0.17, t: 0.0075 };
/** a plain tablet in a stand case: local origin on the table under the stand's foot centre, screen faces +z, tilted back */
export const TabletStand: React.FC<{ pos: V3; rotY?: number; screen: THREE.Material; tilt?: number }> = ({ pos, rotY = 0, screen, tilt = 0.32 }) => {
  const m = useMemo(() => ({ body: std("#2c2f36", 0.3, 0.4), case: std("#e86a3a", 0.55), bez: std("#0b0c0e", 0.35) }), []);
  const g = useMemo(() => ({ body: rbx(TABLET.w, TABLET.h, TABLET.t, 0.006), bez: new THREE.PlaneGeometry(TABLET.w - 0.01, TABLET.h - 0.01), scr: new THREE.PlaneGeometry(TABLET.w - 0.02, TABLET.h - 0.02 * (TABLET.h / TABLET.w)), foot: rbx(0.14, 0.012, 0.09, 0.005), leg: rbx(0.12, 0.012, 0.115, 0.004) }), []);
  // the tablet leans back by `tilt` about its bottom edge, which rests on the foot
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.foot} material={m.case} position={[0, 0.006, 0.03]} castShadow receiveShadow />
      <group position={[0, 0.014, 0.02]} rotation-x={-tilt}>
        <mesh geometry={g.body} material={m.case} position={[0, TABLET.h / 2, -0.004]} castShadow />
        <mesh geometry={g.bez} material={m.bez} position={[0, TABLET.h / 2, TABLET.t / 2 - 0.004 + 0.0004]} />
        <mesh geometry={g.scr} material={screen} position={[0, TABLET.h / 2, TABLET.t / 2 - 0.004 + 0.0012]} renderOrder={3} />
      </group>
      <mesh geometry={g.leg} material={m.case} position={[0, 0.07, -0.05]} rotation-x={0.35} castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- floor dressing: a rug under the table, presents on the floor
const Floor26: React.FC = () => {
  const rug = useCloth("curly_teddy_natural", "#d8c9a8", 3, 2, { normalScale: 0.6 });
  const { x, z } = K26.table;
  const gifts: [number, number, number, number, string, string, number][] = [
    [x - 0.75, z + 0.95, 0.3, 0.22, "#c9302c", "#ffe08a", 0.3], [x - 0.5, z + 1.05, 0.2, 0.18, "#2b6fd0", "#ffffff", -0.4], [x - 0.95, z + 1.05, 0.22, 0.26, "#2f9a58", "#d9322e", 0.1],
    [x + 0.75, z + 1.0, 0.26, 0.2, "#f2c230", "#d9322e", -0.2], [x + 0.98, z + 0.9, 0.18, 0.3, "#8a4ab8", "#ffe08a", 0.5],
  ];
  return (
    <group>
      {rug ? <mesh material={rug} position={[x, 0.006, z + 0.15]} receiveShadow><boxGeometry args={[2.7, 0.012, 1.9]} /></mesh> : null}
      {gifts.map(([gx, gz, w, h, c, rb, r], i) => (
        <group key={i} position={[gx, 0.012, gz]} rotation-y={r}>
          <mesh material={std(c, 0.55)} position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, w * 0.85]} /></mesh>
          <mesh material={std(rb, 0.5)} position={[0, h / 2, 0]}><boxGeometry args={[w * 0.16, h + 0.004, w * 0.85 + 0.004]} /></mesh>
          <mesh material={std(rb, 0.5)} position={[0, h / 2, 0]}><boxGeometry args={[w + 0.004, h + 0.006, w * 0.14]} /></mesh>
          <mesh material={std(rb, 0.5)} position={[0, h + 0.02, 0]}><sphereGeometry args={[w * 0.12, 10, 8]} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type Kitchen26Props = {
  rig?: boolean; rigOverrides?: RigProps; f?: number;
  /** the tablet on its stand (s14b) */
  tablet?: React.ReactNode;
  /** the letter's envelope and the plate etc. can be hidden when a shot's camera sits among them */
  dress?: boolean;
  /** Alpha's chair behind him (hidden when the card is not there) */
  chair?: boolean;
};
export const Kitchen26: React.FC<Kitchen26Props> = ({ rig = true, rigOverrides, f = 0, tablet = null, dress = true, chair = true }) => {
  const { x, z, top } = K26.table;
  return (
    <group>
      {rig ? <LookRig {...RIG26K} {...rigOverrides} /> : null}
      <RoomShell dress="live17" doorOpen={1.9} env={0.4} />
      <Cabinets />
      <Fridge pos={[2.3, 0, Z0 + 0.4]} />
      <WindowXmas />
      <HallTree />
      <Table />
      <Floor26 />
      {chair ? <Chair pos={[K26.alphaX, 0, K26.alphaZ - 0.16]} rotY={0} /> : null}
      <Pendant />
      {/* garland of string lights along the upper cabinets and across the window */}
      <FairySwag a={[-1.3, 2.3, Z0 + 0.4]} b={[2.7, 2.3, Z0 + 0.4]} n={7} sag={0.16} spacing={0.12} light={0.35} lights={3} color="#ffc46b" seed={3} />
      {dress ? (
        <>
          <CookieRack pos={[-0.62, CT, Z0 + 0.3]} rotY={0.08} />
          <Candle pos={[x + 0.5, top + 0.004, z + 0.12]} f={f} />
          <SantaPlate pos={[x + 0.2, top + 0.004, z + 0.2]} rotY={0.3} />
          <StandCards pos={[x - 0.55, top + 0.004, z + 0.14]} rotY={0.1} />
          <Envelope pos={[x - 0.3, top + 0.0062, z + 0.16]} rotY={0.4} />
          <Mug pos={[x + 0.78, top, z - 0.18]} color="#f6f1e6" rotY={2.4} tea />
          <StandCards pos={[0.8, CT, Z0 + 0.3]} rotY={-0.2} />
          <Candle pos={[1.3, CT, Z0 + 0.3]} f={f + 7} on={0.5} />
        </>
      ) : null}
      {tablet}
      <pointLight position={[0.9, 1.5, Z0 + 0.5]} color="#3e5490" intensity={0.3} distance={2.5} decay={2} />
    </group>
  );
};
void glow;
