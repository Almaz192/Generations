// The one room box of video 03 (layout.ts SHELL): floor, four walls with the doorway + window cut out, ceiling, trims,
// the double-hung window (gen01 house kit), an open interior door with a dim hall behind it, outlets, and what you see
// through the window (dusk / night suburb: sky, lawn, houses across with lit windows, a streetlight). A `dress` picks
// the era finish: wall paint, floor (carpet / vinyl tiles / laminate), trim + door style, 2002 wallpaper border.
// Reflections: a tiny procedural environment of the room's own light sources (PMREM, built once per renderer).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { usePBR, useSceneState } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, paint, prism } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { untone } from "../../../../engine/tone";
import { SHELL, Dress } from "./layout";
import { wallBorder } from "./draw";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT, door: DOOR, win: WIN } = SHELL;
const XC = (X0 + X1) / 2, ZC = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;

type Finish = {
  wall: string; wallK?: number;            // paint colour (multiplies the plaster scan) and a brightness lift
  floor: "carpet" | "vinyl" | "laminate"; floorTint: string;
  trim: string; door: string; doorStyle: "panel6" | "shaker";
  border?: boolean;                        // 2002 wallpaper border under the ceiling
  hall: string; hallLight: number;         // hall wall colour, hall light (0 = off)
  outside: "dusk" | "night";
};
export const FINISH: Record<Dress, Finish> = {
  live02: { wall: "#e4d2b0", wallK: 1.16, floor: "carpet", floorTint: "#d8c6a4", trim: "#efe6d2", door: "#9a6a3e", doorStyle: "panel6", border: true, hall: "#d9c49c", hallLight: 1, outside: "dusk" },
  kitchen02: { wall: "#f4e7bb", wallK: 1.3, floor: "vinyl", floorTint: "#efe6d2", trim: "#f4efe2", door: "#9a6a3e", doorStyle: "panel6", hall: "#e2cfa4", hallLight: 0.8, outside: "dusk" },
  live17: { wall: "#ddd8cf", wallK: 1.25, floor: "laminate", floorTint: "#cdbfae", trim: "#f3f1ec", door: "#f1efea", doorStyle: "shaker", hall: "#cfc9bf", hallLight: 0.55, outside: "night" },
  bed17: { wall: "#f6e3e1", wallK: 1.35, floor: "laminate", floorTint: "#e4d8ca", trim: "#f6f2ee", door: "#f4f1ec", doorStyle: "shaker", hall: "#d6ccc4", hallLight: 0.4, outside: "night" },
};

// ---------------------------------------------------------------- room environment (reflections only)
const envCache = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
function roomEnv(gl: THREE.WebGLRenderer, key: string, spots: { c: string; k: number; p: V3; s: V3 }[], base: string) {
  let m = envCache.get(gl);
  if (!m) { m = new Map(); envCache.set(gl, m); }
  const hit = m.get(key);
  if (hit) return hit;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: new THREE.Color(base), side: THREE.BackSide }));
  box.position.set(XC, H / 2, ZC); s.add(box);
  for (const sp of spots) { const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) })); q.position.set(...sp.p); s.add(q); }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  m.set(key, t);
  return t;
}
const ENV: Record<Dress, { base: string; spots: { c: string; k: number; p: V3; s: V3 }[] }> = {
  live02: { base: "#1c1a24", spots: [{ c: "#b8c8ff", k: 4, p: [0.15, 0.93, 1.85], s: [0.55, 0.42, 0.05] }, { c: "#ffb070", k: 3, p: [2.35, 1.0, -1.9], s: [0.3, 0.25, 0.3] }, { c: "#3a4f8a", k: 1.5, p: [0.9, 1.5, -2.38], s: [1.4, 1.2, 0.02] }] },
  kitchen02: { base: "#5a5040", spots: [{ c: "#fff2dc", k: 4, p: [0.6, 2.45, -0.4], s: [0.5, 0.04, 0.5] }, { c: "#3a4f8a", k: 1.2, p: [0.9, 1.5, -2.38], s: [1.4, 1.2, 0.02] }] },
  live17: { base: "#221d1a", spots: [{ c: "#ffc98a", k: 4, p: [-1.02, 1.55, -0.98], s: [0.4, 0.3, 0.4] }, { c: "#26335a", k: 1, p: [0.9, 1.5, -2.38], s: [1.4, 1.2, 0.02] }] },
  bed17: { base: "#241c22", spots: [{ c: "#ffc27a", k: 3, p: [0.9, 2.2, -2.36], s: [3.2, 0.06, 0.02] }, { c: "#ffd29a", k: 2.5, p: [-2.2, 1.1, 0.4], s: [0.3, 0.25, 0.3] }] },
};
export const RoomEnv: React.FC<{ dress: Dress; intensity?: number }> = ({ dress, intensity = 0.5 }) => {
  const { gl, scene } = useThree();
  // written while rendering (useSceneState), so the first frame of a shot already has it
  useSceneState(scene, `g03room|${dress}|${intensity}`, () => ({ environment: roomEnv(gl, dress, ENV[dress].spots, ENV[dress].base), environmentIntensity: intensity }));
  return null;
};

// ---------------------------------------------------------------- outside the window
const SKY: Record<Finish["outside"], { top: string; mid: string; hor: string; glow: string }> = {
  dusk: { top: "#1c2a5c", mid: "#34508e", hor: "#8a8fb8", glow: "#d9a08a" },   // 2002: blue hour, a last warm band
  night: { top: "#0c1230", mid: "#18224a", hor: "#2e3a66", glow: "#5a4a60" },
};
/** sky dome (on-screen colours, never outlined): zenith -> mid -> horizon with a thin warm glow near the horizon */
const DuskSky: React.FC<{ kind: Finish["outside"] }> = ({ kind }) => {
  const mat = useMemo(() => {
    const c = SKY[kind], v = (s: string) => { const t = untone(s); return new THREE.Vector3(t.r, t.g, t.b); };
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: v(c.top) }, uMid: { value: v(c.mid) }, uHor: { value: v(c.hor) }, uGlow: { value: v(c.glow) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlow; varying vec3 vP;
        void main(){ float h = clamp(vP.y, 0.0, 1.0);
          vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.18, h)); c = mix(c, uTop, smoothstep(0.18, 0.7, h));
          c = mix(c, uGlow, (1.0 - smoothstep(0.0, 0.06, h)) * 0.55);
          gl_FragColor = vec4(c, 1.0); }`,
    });
  }, [kind]);
  return <NoInk><mesh material={mat} renderOrder={-10}><sphereGeometry args={[120, 32, 16]} /></mesh></NoInk>;
};

/** a row of houses across the street (dark siding, gable roofs, a few warm windows), a lawn and one streetlight */
const Neighbourhood: React.FC<{ kind: Finish["outside"] }> = ({ kind }) => {
  const g = useMemo(() => {
    const b = new Build();
    const houses: { x: number; z: number; w: number; d: number; h: number; rot: number }[] = [
      { x: -7.5, z: -24, w: 8, d: 7, h: 5.6, rot: 0 }, { x: 4.5, z: -22, w: 9, d: 7, h: 3.2, rot: 0 }, { x: 16, z: -25, w: 8, d: 7, h: 5.8, rot: 0 },
    ];
    const wins: { p: V3; w: number; h: number; lit: boolean }[] = [];
    houses.forEach((hs, i) => {
      b.at([hs.x, 0, hs.z], hs.rot, () => {
        b.box(`house${i % 2}`, hs.w, hs.h, hs.d, [0, hs.h / 2, 0], [0, 0, 0], 2);
        const rise = 2.4;
        b.add("roof", prism([[-hs.w / 2 - 0.4, 0], [hs.w / 2 + 0.4, 0], [0, rise]], hs.d + 0.8, 2), [0, hs.h, hs.d / 2 + 0.4]);
        const rows = hs.h > 4 ? [1.4, 4.0] : [1.4];
        rows.forEach((y, r) => [-hs.w * 0.3, 0, hs.w * 0.3].forEach((x, c) => wins.push({ p: [hs.x + x, y, hs.z + hs.d / 2 + 0.02], w: 1.0, h: 1.2, lit: (i * 7 + r * 3 + c) % 3 !== 1 })));
        b.box("door", 1.0, 2.1, 0.05, [hs.w * 0.12, 1.05, hs.d / 2 + 0.02]);
      });
    });
    return { geo: b.done(), wins };
  }, []);
  const m = useMemo(() => ({
    house0: paint(kind === "dusk" ? "#4a5670" : "#2a3048", 0.9), house1: paint(kind === "dusk" ? "#5e5a66" : "#34324a", 0.9),
    roof: paint(kind === "dusk" ? "#23283a" : "#141826", 0.95), door: paint("#2a2026", 0.8),
    lawn: paint(kind === "dusk" ? "#2c3a34" : "#18221e", 1), street: paint(kind === "dusk" ? "#30343e" : "#1a1c24", 1),
    lit: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffb56a", emissiveIntensity: 2.4, roughness: 1 }),
    dark: paint("#1a1e2c", 0.4), pole: paint("#2a2a2e", 0.6),
    lamp: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ff9a3a", emissiveIntensity: 6, roughness: 1 }),
  }), [kind]);
  return (
    <NoInk>
      {Object.entries(g.geo).map(([k, geo]) => <mesh key={k} geometry={geo} material={(m as unknown as Record<string, THREE.Material>)[k]} />)}
      {g.wins.map((w, i) => <mesh key={i} position={w.p} material={w.lit ? m.lit : m.dark}><planeGeometry args={[w.w, w.h]} /></mesh>)}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, -14]} material={m.lawn}><planeGeometry args={[80, 24]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -14.5]} material={m.street}><planeGeometry args={[80, 6]} /></mesh>
      <mesh position={[-1.5, 2.6, -11.5]} material={m.pole}><cylinderGeometry args={[0.07, 0.09, 5.2, 8]} /></mesh>
      <mesh position={[-1.5, 5.15, -11.9]} material={m.lamp}><boxGeometry args={[0.5, 0.12, 0.3]} /></mesh>
      <pointLight position={[-1.5, 4.6, -12]} color="#ff9a4a" intensity={14} distance={12} decay={2} />
    </NoInk>
  );
};

// ---------------------------------------------------------------- the open door + hall
/** a door leaf hinged on the doorway's left jamb, swung open into the hall by `open` radians */
const DoorLeaf: React.FC<{ style: Finish["doorStyle"]; color: string; open?: number }> = ({ style, color, open = 1.25 }) => {
  const dw = DOOR.x1 - DOOR.x0 - 0.02, dh = DOOR.h - 0.02;
  const geo = useMemo(() => {
    const b = new Build();
    b.box("leaf", dw, dh, 0.035, [dw / 2, dh / 2, 0]);
    // raised panels: 6-panel (two tall top, two middle, two short bottom) or a single shaker recess frame
    const panels: [number, number, number, number][] = style === "panel6"
      ? [[0.24, 1.6, 0.26, 0.62], [0.6, 1.6, 0.26, 0.62], [0.24, 0.95, 0.26, 0.42], [0.6, 0.95, 0.26, 0.42], [0.24, 0.32, 0.26, 0.42], [0.6, 0.32, 0.26, 0.42]]
      : [[dw / 2, 1.36, dw - 0.22, 1.0], [dw / 2, 0.42, dw - 0.22, 0.52]];
    for (const [x, y, w, h] of panels) {
      const s = style === "panel6" ? (dw / 0.83) : 1;
      for (const z of [0.019, -0.019]) b.box("panel", w * s, h, 0.006, [x * s, y, z]);
    }
    return b.done();
  }, [style, dw, dh]);
  const m = useMemo(() => ({ leaf: paint(color, 0.55), panel: paint(new THREE.Color(color).multiplyScalar(0.9).getStyle(), 0.6), knob: new THREE.MeshStandardMaterial({ color: "#c9a25a", roughness: 0.3, metalness: 0.9 }) }), [color]);
  return (
    <group position={[DOOR.x0 + 0.01, 0, Z0 - WT / 2]} rotation-y={open}>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={(m as unknown as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}
      <mesh material={m.knob} position={[dw - 0.07, 0.95, 0.04]}><sphereGeometry args={[0.028, 14, 10]} /></mesh>
      <mesh material={m.knob} position={[dw - 0.07, 0.95, -0.04]}><sphereGeometry args={[0.028, 14, 10]} /></mesh>
    </group>
  );
};

/** dim hall behind the doorway: a box with a carpet / wood floor, a warm ceiling light (visible fixture) */
const Hall: React.FC<{ fin: Finish; floor: THREE.Material }> = ({ fin, floor }) => {
  const m = useMemo(() => ({ wall: new THREE.MeshStandardMaterial({ color: fin.hall, roughness: 0.95, side: THREE.BackSide }), trim: paint(fin.trim, 0.5), glow: new THREE.MeshStandardMaterial({ color: "#fff4e0", emissive: "#ffd9a0", emissiveIntensity: 2.2 * fin.hallLight, roughness: 0.6 }) }), [fin]);
  const cx = (DOOR.x0 + DOOR.x1) / 2, hz = Z0 - WT - 1.0;
  return (
    <group>
      <mesh material={m.wall} position={[cx + 0.6, H / 2, hz]} receiveShadow><boxGeometry args={[3.4, H, 2.0]} /></mesh>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[cx + 0.6, 0.002, hz]} receiveShadow><planeGeometry args={[3.4, 2.0]} /></mesh>
      {/* a framed picture on the hall wall seen through the door */}
      <mesh material={m.trim} position={[cx - 0.05, 1.45, hz - 0.98]}><boxGeometry args={[0.46, 0.56, 0.03]} /></mesh>
      <mesh position={[cx - 0.05, 1.45, hz - 0.96]}><planeGeometry args={[0.36, 0.46]} /><meshStandardMaterial color="#7d8fa6" roughness={0.9} /></mesh>
      {fin.hallLight > 0 ? (
        <>
          <mesh material={m.glow} position={[cx + 0.2, H - 0.05, hz]}><sphereGeometry args={[0.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <pointLight position={[cx + 0.2, H - 0.3, hz]} color="#ffcf8f" intensity={1.6 * fin.hallLight} distance={4.5} decay={2} />
        </>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the shell
export type RoomShellProps = { dress: Dress; doorOpen?: number; env?: number; outside?: boolean };
export const RoomShell: React.FC<RoomShellProps> = ({ dress, doorOpen = 1.25, env = 0.5, outside = true }) => {
  const fin = FINISH[dress];
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: fin.wall, normalScale: 0.45, repeat: [1, 1] }));
  const ceilM = usePBR(TX("plastered_wall_04", "arm", { color: "#f2ede2", repeat: [2, 2] }));
  const floorSet = fin.floor === "carpet" ? TX("curly_teddy_natural", "arm", { color: fin.floorTint, repeat: [W / 0.7, D / 0.7], normalScale: 1.3 })
    : fin.floor === "vinyl" ? TX("large_square_pattern_01", "arm", { color: fin.floorTint, repeat: [W / 1.2, D / 1.2], normalScale: 0.4 })
    : TX("laminate_floor_02", "arm", { color: fin.floorTint, repeat: [W / 1.7, D / 1.7], normalScale: 0.8 });
  const floorM = usePBR(floorSet);
  if (wallM && fin.wallK) { const c = new THREE.Color(fin.wall); if (wallM.userData.k !== fin.wallK) { wallM.color.setRGB(c.r * fin.wallK, c.g * fin.wallK, c.b * fin.wallK); wallM.userData.k = fin.wallK; } }
  const plain = useMemo(() => ({
    trim: paint(fin.trim, 0.45),
    glass: new THREE.MeshStandardMaterial({ color: "#c9d6e6", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false }),
    plate: paint("#f4f1ea", 0.35),
    border: new THREE.MeshStandardMaterial({ map: wallBorder(), roughness: 0.85 }),
  }), [fin]);
  const geo = useMemo(() => {
    const b = new Build();
    const zb = Z0 - WT / 2;
    const wb = (z: number, xa: number, xb: number, ya: number, yb: number) => b.box("wall", xb - xa, yb - ya, WT, [(xa + xb) / 2, (ya + yb) / 2, z], [0, 0, 0], 2);
    // back wall: doorway + window openings
    wb(zb, X0 - WT, DOOR.x0, 0, H); wb(zb, DOOR.x1, WIN.x0, 0, H); wb(zb, WIN.x1, X1 + WT, 0, H);
    wb(zb, DOOR.x0, DOOR.x1, DOOR.h, H); wb(zb, WIN.x0, WIN.x1, 0, WIN.y0); wb(zb, WIN.x0, WIN.x1, WIN.y1, H);
    wb(Z1 + WT / 2, X0 - WT, X1 + WT, 0, H);
    b.box("wall", WT, H, D + 2 * WT, [X0 - WT / 2, H / 2, ZC], [0, 0, 0], 2);
    b.box("wall", WT, H, D + 2 * WT, [X1 + WT / 2, H / 2, ZC], [0, 0, 0], 2);
    b.box("ceil", W + 0.3, 0.1, D + 0.3, [XC, H + 0.05, ZC], [0, 0, 0], 2);
    // window
    b.at([(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0], 0, () => addWindow(b, { w: WIN.x1 - WIN.x0, h: WIN.y1 - WIN.y0, depth: WT, stool: true, casing: 0.1, panes: dress === "live17" || dress === "bed17" ? [1, 1] : [3, 2] }));
    // door casing + jambs
    for (const x of [DOOR.x0 - 0.05, DOOR.x1 + 0.05]) b.box("trim", 0.1, DOOR.h + 0.05, 0.03, [x, (DOOR.h + 0.05) / 2, Z0 + 0.015]);
    b.box("trim", DOOR.x1 - DOOR.x0 + 0.2, 0.11, 0.035, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h + 0.08, Z0 + 0.017]);
    b.box("trim", 0.03, DOOR.h, WT, [DOOR.x0 + 0.015, DOOR.h / 2, zb]).box("trim", 0.03, DOOR.h, WT, [DOOR.x1 - 0.015, DOOR.h / 2, zb]);
    b.box("trim", DOOR.x1 - DOOR.x0, 0.03, WT, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h - 0.015, zb]);
    // baseboards (skip the doorway), crown moulding
    const bb = 0.12, bt = 0.016, cr = 0.07;
    b.box("trim", bt, bb, D, [X0 + bt / 2, bb / 2, ZC]).box("trim", bt, bb, D, [X1 - bt / 2, bb / 2, ZC]);
    b.box("trim", DOOR.x0 - 0.1 - X0, bb, bt, [(X0 + DOOR.x0 - 0.1) / 2, bb / 2, Z0 + bt / 2]).box("trim", X1 - DOOR.x1 - 0.1, bb, bt, [(DOOR.x1 + 0.1 + X1) / 2, bb / 2, Z0 + bt / 2]);
    b.box("trim", W, bb, bt, [XC, bb / 2, Z1 - bt / 2]);
    for (const [w, d, p] of [[cr, D, [X0 + cr / 2, H - cr / 2, ZC]], [cr, D, [X1 - cr / 2, H - cr / 2, ZC]], [W, cr, [XC, H - cr / 2, Z0 + cr / 2]], [W, cr, [XC, H - cr / 2, Z1 - cr / 2]]] as [number, number, V3][]) b.box("trim", w, cr, d, p);
    // outlets + switch
    for (const p of [[X1 - 0.005, 0.32, -1.2], [X1 - 0.005, 0.32, 1.6], [X0 + 0.005, 0.32, 1.2], [X0 + 0.005, 0.32, -1.0]] as V3[]) b.box("plate", 0.01, 0.115, 0.072, p);
    b.box("plate", 0.072, 0.115, 0.01, [-0.6, 0.32, Z0 + 0.005]);
    b.box("plate", 0.075, 0.12, 0.01, [DOOR.x1 + 0.28, 1.22, Z0 + 0.005]);
    return b.done();
  }, [dress]);
  if (!wallM || !ceilM || !floorM) return null;
  const mats: Record<string, THREE.Material> = { wall: wallM, ceil: ceilM, ...plain };
  return (
    <group>
      <RoomEnv dress={dress} intensity={env} />
      <mesh rotation-x={-Math.PI / 2} position={[XC, 0, ZC]} material={floorM} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "ceil" && k !== "wall"} receiveShadow />))}
      {fin.border ? (
        <>
          <mesh material={plain.border} position={[XC, H - 0.14, Z0 + 0.004]}><planeGeometry args={[W, 0.13]} /></mesh>
          <mesh material={plain.border} position={[X1 - 0.004, H - 0.14, ZC]} rotation-y={-Math.PI / 2}><planeGeometry args={[D, 0.13]} /></mesh>
          <mesh material={plain.border} position={[X0 + 0.004, H - 0.14, ZC]} rotation-y={Math.PI / 2}><planeGeometry args={[D, 0.13]} /></mesh>
        </>
      ) : null}
      <DoorLeaf style={fin.doorStyle} color={fin.door} open={doorOpen} />
      <Hall fin={fin} floor={floorM} />
      {outside ? <><DuskSky kind={fin.outside} /><Neighbourhood kind={fin.outside} /></> : null}
    </group>
  );
};
