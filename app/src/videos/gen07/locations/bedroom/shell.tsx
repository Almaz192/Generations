// Video 07 bedroom box (agent A): video 03's RoomShell / video 06's LivingShell idea (one box, re-dressed per era),
// centred on x = 0, open front (+z) unless `front`. Walls per era (wallpaper / paint as the colour map over the plaster
// scan), floor per era (oak boards / carpet / laminate), trims, crown, the double-hung window on the back wall with the
// morning street behind it (gen01 house kit), the door on the right wall (open, the lit lived-in hall behind: hall.tsx), a ceiling.
// Reflections: a tiny procedural room environment (PMREM) so glass and brass catch the window and the lamp.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { usePBR, useSceneState } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, paint } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import type { Era7 } from "../../eras";
import { ROOM } from "./layout";
import { morningView, wallTex } from "./draw";
import { Hall } from "./hall";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT, win: WIN, door: DOOR } = ROOM;
const XC = (X0 + X1) / 2, ZC = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;

type Finish = { floor: "oak" | "carpet" | "laminate"; floorTint: string; floorRep: number; trim: string; door: string; panes: [number, number]; hall: string; wallRep: number };
export const FIN7: Record<Era7, Finish> = {
  e62: { floor: "oak", floorTint: "#c49668", floorRep: 1.6, trim: "#f2ece0", door: "#b08254", panes: [2, 3], hall: "#d8cca8", wallRep: 0.6 },
  e86: { floor: "carpet", floorTint: "#c8b4c4", floorRep: 0.7, trim: "#f4eee8", door: "#f0ebe4", panes: [2, 2], hall: "#e0d4c8", wallRep: 0.55 },
  e01: { floor: "carpet", floorTint: "#9aa4b4", floorRep: 0.7, trim: "#f2eee6", door: "#c8a072", panes: [2, 2], hall: "#d8d0bc", wallRep: 1.2 },
  e17: { floor: "laminate", floorTint: "#d6c8b6", floorRep: 1.7, trim: "#f6f3ef", door: "#f4f1ec", panes: [1, 1], hall: "#d6ccc4", wallRep: 1.2 },
  e26: { floor: "laminate", floorTint: "#d2b48e", floorRep: 1.7, trim: "#f4f2ee", door: "#f1efea", panes: [1, 1], hall: "#d0ccc4", wallRep: 1.2 },
};

// ---------------------------------------------------------------- reflections
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function roomEnv(gl: THREE.WebGLRenderer) {
  const hit = envCache.get(gl);
  if (hit) return hit;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: new THREE.Color("#8a7c6a"), side: THREE.BackSide }));
  box.position.set(XC, H / 2, ZC); s.add(box);
  const spots: { c: string; k: number; p: V3; s: V3 }[] = [
    { c: "#f4f6ff", k: 5, p: [(WIN.x0 + WIN.x1) / 2, 1.5, Z0 + 0.02], s: [WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, 0.02] },
    { c: "#fff4e4", k: 1.4, p: [0, H - 0.02, 0.4], s: [3, 0.05, 3] },
    { c: "#ffc070", k: 2.5, p: [-0.68, 0.95, -1.42], s: [0.25, 0.25, 0.25] },
  ];
  for (const sp of spots) { const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) })); q.position.set(...sp.p); s.add(q); }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  envCache.set(gl, t);
  return t;
}
const RoomEnv: React.FC<{ intensity: number }> = ({ intensity }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g07sick|${intensity}`, () => ({ environment: roomEnv(gl), environmentIntensity: intensity }));
  return null;
};

/** the street through the window: a painted backdrop 2.4 m behind the back wall */
const Outside: React.FC = () => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: morningView(), toneMapped: false, color: new THREE.Color(1.04, 1.04, 1.04) }), []);
  const cx = (WIN.x0 + WIN.x1) / 2;
  return <NoInk><mesh material={mat} position={[cx, 1.35, Z0 - 2.4]}><planeGeometry args={[5.4, 2.7]} /></mesh></NoInk>;
};

/** the door leaf on the right wall, hinged at the front jamb, swung into the room by `open` radians; the lit hall behind */
const DoorAndHall: React.FC<{ era: Era7; fin: Finish; open: number; floor: THREE.Material; lite: boolean }> = ({ era, fin, open, floor, lite }) => {
  const dw = DOOR.z1 - DOOR.z0 - 0.02, dh = DOOR.h - 0.02;
  const m = useMemo(() => ({ leaf: paint(fin.door, 0.55), panel: paint(new THREE.Color(fin.door).multiplyScalar(0.9).getStyle(), 0.6), knob: new THREE.MeshStandardMaterial({ color: "#c9a25a", roughness: 0.3, metalness: 0.9 }) }), [fin]);
  return (
    <group>
      {/* leaf in local: x along the leaf (from the hinge toward -z), y up; rotated so it swings into the room */}
      <group position={[X1 - 0.02, 0, DOOR.z1 - 0.01]} rotation-y={Math.PI / 2 + open}>
        <mesh material={m.leaf} position={[dw / 2, dh / 2, 0]} castShadow receiveShadow><boxGeometry args={[dw, dh, 0.035]} /></mesh>
        {[[dw / 2, 1.42, dw - 0.2, 0.9], [dw / 2, 0.48, dw - 0.2, 0.62]].map(([x, y, w, h], i) => [0.019, -0.019].map((z) => <mesh key={`${i}${z}`} material={m.panel} position={[x, y, z]}><boxGeometry args={[w, h, 0.006]} /></mesh>))}
        <mesh material={m.knob} position={[dw - 0.07, 0.95, 0.04]}><sphereGeometry args={[0.026, 14, 10]} /></mesh>
        <mesh material={m.knob} position={[dw - 0.07, 0.95, -0.04]}><sphereGeometry args={[0.026, 14, 10]} /></mesh>
      </group>
      <Hall era={era} floor={floor} lite={lite} />
    </group>
  );
};

export type SickShellProps = { era: Era7; front?: boolean; env?: number; lite?: boolean; doorOpen?: number; ceiling?: boolean };
export const SickShell: React.FC<SickShellProps> = ({ era, front = false, env = 0.5, lite = false, doorOpen = 1.2, ceiling = true }) => {
  const fin = FIN7[era];
  const wallSrc = wallTex(era);
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: "#ffffff", normalScale: 0.4, repeat: [1, 1] }));
  const ceilM = usePBR(TX("plastered_wall_04", "arm", { color: "#f2ede2", repeat: [2, 2] }));
  const floorSet = fin.floor === "carpet" ? TX("curly_teddy_natural", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 1.1 })
    : fin.floor === "oak" ? TX("wood_floor", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 0.8 })
    : TX("laminate_floor_02", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 0.8 });
  const floorM = usePBR(floorSet);
  const wallEra = useMemo(() => {
    if (!wallM) return null;
    const m = wallM.clone();
    const t = wallSrc.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / fin.wallRep, 1 / fin.wallRep); t.needsUpdate = true;
    m.map = t; m.color.set("#ffffff"); m.roughness = 0.9;
    return m;
  }, [wallM, wallSrc, fin.wallRep]);
  const plain = useMemo(() => ({
    trim: paint(fin.trim, 0.45),
    glass: new THREE.MeshStandardMaterial({ color: "#c9d6e6", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }),
    plate: paint("#f4f1ea", 0.35),
  }), [fin]);
  const geo = useMemo(() => {
    const b = new Build();
    const zb = Z0 - WT / 2, xr = X1 + WT / 2;
    const wb = (z: number, xa: number, xb: number, ya: number, yb: number) => b.box("wall", xb - xa, yb - ya, WT, [(xa + xb) / 2, (ya + yb) / 2, z], [0, 0, 0], 1);
    // back wall with the window
    wb(zb, X0 - WT, WIN.x0, 0, H); wb(zb, WIN.x1, X1 + WT, 0, H);
    wb(zb, WIN.x0, WIN.x1, 0, WIN.y0); wb(zb, WIN.x0, WIN.x1, WIN.y1, H);
    if (front) wb(Z1 + WT / 2, X0 - WT, X1 + WT, 0, H);
    // left wall solid; right wall with the doorway
    b.box("wall", WT, H, D + WT, [X0 - WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 1);
    b.box("wall", WT, H, DOOR.z0 - Z0 + WT, [xr, H / 2, (Z0 - WT + DOOR.z0) / 2], [0, 0, 0], 1);
    b.box("wall", WT, H, Z1 - DOOR.z1, [xr, H / 2, (DOOR.z1 + Z1) / 2], [0, 0, 0], 1);
    b.box("wall", WT, H - DOOR.h, DOOR.z1 - DOOR.z0, [xr, (H + DOOR.h) / 2, (DOOR.z0 + DOOR.z1) / 2], [0, 0, 0], 1);
    if (ceiling && !lite) b.box("ceil", W + 0.24, 0.1, D + WT, [XC, H + 0.05, ZC - WT / 2], [0, 0, 0], 2);
    // the window
    b.at([(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0], 0, () => addWindow(b, { w: WIN.x1 - WIN.x0, h: WIN.y1 - WIN.y0, depth: WT, stool: true, casing: 0.09, panes: fin.panes }));
    // door casing (room side) + jambs
    for (const z of [DOOR.z0 - 0.05, DOOR.z1 + 0.05]) b.box("trim", 0.03, DOOR.h + 0.05, 0.1, [X1 - 0.015, (DOOR.h + 0.05) / 2, z]);
    b.box("trim", 0.035, 0.11, DOOR.z1 - DOOR.z0 + 0.2, [X1 - 0.017, DOOR.h + 0.08, (DOOR.z0 + DOOR.z1) / 2]);
    b.box("trim", WT, DOOR.h, 0.03, [xr, DOOR.h / 2, DOOR.z0 + 0.015]).box("trim", WT, DOOR.h, 0.03, [xr, DOOR.h / 2, DOOR.z1 - 0.015]);
    b.box("trim", WT, 0.03, DOOR.z1 - DOOR.z0, [xr, DOOR.h - 0.015, (DOOR.z0 + DOOR.z1) / 2]);
    // baseboards (skip the doorway) + crown
    const bb = era === "e17" || era === "e26" ? 0.12 : 0.1, bt = 0.016, cr = 0.06;
    b.box("trim", bt, bb, D, [X0 + bt / 2, bb / 2, ZC]);
    b.box("trim", bt, bb, DOOR.z0 - 0.1 - Z0, [X1 - bt / 2, bb / 2, (Z0 + DOOR.z0 - 0.1) / 2]).box("trim", bt, bb, Z1 - DOOR.z1 - 0.1, [X1 - bt / 2, bb / 2, (DOOR.z1 + 0.1 + Z1) / 2]);
    b.box("trim", W, bb, bt, [XC, bb / 2, Z0 + bt / 2]);
    if (front) b.box("trim", W, bb, bt, [XC, bb / 2, Z1 - bt / 2]);
    for (const [w, d, p] of [[cr, D, [X0 + cr / 2, H - cr / 2, ZC]], [cr, D, [X1 - cr / 2, H - cr / 2, ZC]], [W, cr, [XC, H - cr / 2, Z0 + cr / 2]]] as [number, number, V3][]) b.box("trim", w, cr, d, p);
    // outlets + a light switch by the door
    for (const p of [[X0 + 0.005, 0.32, -0.6], [X0 + 0.005, 0.32, 1.2]] as V3[]) b.box("plate", 0.01, 0.115, 0.072, p);
    b.box("plate", 0.072, 0.115, 0.01, [-1.0, 0.32, Z0 + 0.005]);
    b.box("plate", 0.01, 0.12, 0.075, [X1 - 0.005, 1.22, DOOR.z0 - 0.22]);
    return b.done();
  }, [front, era, lite, fin, ceiling]);
  if (!wallEra || !ceilM || !floorM) return null;
  const mats: Record<string, THREE.Material> = { wall: wallEra, ceil: ceilM, ...plain };
  return (
    <group>
      {!lite ? <RoomEnv intensity={env} /> : null}
      <mesh rotation-x={-Math.PI / 2} position={[XC, 0, ZC]} material={floorM} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k]} castShadow={false} receiveShadow />))}
      <Outside />
      <DoorAndHall era={era} fin={fin} open={doorOpen} floor={floorM} lite={lite} />
      {/* daylight entering by the window (a visible source) */}
      {!lite ? <pointLight position={[(WIN.x0 + WIN.x1) / 2, 1.6, Z0 + 0.55]} color="#f2f4ff" intensity={2.2} distance={6} decay={1.6} /> : null}
    </group>
  );
};
