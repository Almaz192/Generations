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
import { SHELL } from "../../../gen03/locations/rooms/layout";
import { wallBorder } from "../../../gen03/locations/rooms/draw";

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
export type Dress8 = "boy17";
/** the Gen Z boy's bedroom 2017: cool grey-blue walls, light laminate, white shaker door (outside = my own <Outside/>) */
export const FINISH: Record<Dress8, Finish> = {
  boy17: { wall: "#9fb0c6", wallK: 1.25, floor: "laminate", floorTint: "#d6c9b8", trim: "#f2f0ec", door: "#f1efea", doorStyle: "shaker", hall: "#cfc9bf", hallLight: 0.35, outside: "night" },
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
const ENV: Record<Dress8, { base: string; spots: { c: string; k: number; p: V3; s: V3 }[] }> = {
  boy17: { base: "#241f2a", spots: [{ c: "#ffc27a", k: 3, p: [0.9, 2.2, -2.36], s: [3.2, 0.06, 0.02] }, { c: "#a8c4ff", k: 2.5, p: [0.9, 1.5, -2.38], s: [1.3, 1.1, 0.02] }] },
};
export const RoomEnv: React.FC<{ dress: Dress8; intensity?: number }> = ({ dress, intensity = 0.5 }) => {
  const { gl, scene } = useThree();
  // written while rendering (useSceneState), so the first frame of a shot already has it
  useSceneState(scene, `g03room|${dress}|${intensity}`, () => ({ environment: roomEnv(gl, dress, ENV[dress].spots, ENV[dress].base), environmentIntensity: intensity }));
  return null;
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
export type RoomShellProps = { dress: Dress8; doorOpen?: number; env?: number };
export const RoomShell: React.FC<RoomShellProps> = ({ dress, doorOpen = 1.25, env = 0.5 }) => {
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
    b.at([(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0], 0, () => addWindow(b, { w: WIN.x1 - WIN.x0, h: WIN.y1 - WIN.y0, depth: WT, stool: true, casing: 0.1, panes: [1, 1] }));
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
      
    </group>
  );
};
