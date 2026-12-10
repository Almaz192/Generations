// Video 07 bedroom (agent A): the hallway behind the bedroom door — what we see past Mom standing in the doorway
// (agents C / D, and b3 / b4 here). A lit, lived-in upstairs hall: a corridor along z beyond the right wall, plaster
// walls in the era's hall colour (wainscot + chair rail in the older eras), a runner rug, a ceiling light (visible
// source), the door of the room across the hall, a row of family photos, a console table with a small lamp, a bowl
// and a plant, a big framed print over it, and a bright window at the far end (morning). Built from single planes
// (no closed box: a box face would sit in the doorway and block the view), every decal 4-6 mm off its wall.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { NoInk, TX, paint } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { TableLamp, Frame } from "../../../gen03/locations/rooms/furniture";
import { rbox } from "../../../gen04/locations/props/kit";
import type { Era7 } from "../../eras";
import { ROOM } from "./layout";
import { hallPhoto, morningView, runnerTex } from "./draw";

const { x1: X1, wt: WT, h: H, door: DOOR } = ROOM;
/** the hall corridor (world): x from the bedroom's right wall to the far wall, z along the corridor */
export const HALL = { x0: X1 + WT, x1: X1 + WT + 1.3, z0: -1.4, z1: 3.8 };
const HXC = (HALL.x0 + HALL.x1) / 2, HZC = (HALL.z0 + HALL.z1) / 2, HL = HALL.z1 - HALL.z0, HW = HALL.x1 - HALL.x0;
const FAR = HALL.x1;           // the far wall plane (faces -x, toward the doorway)

type HallStyle = { wall: string; wains?: string; table: string; lamp: [string, string]; door: string; frames: string; vase: string };
const HALL_ERA: Record<Era7, HallStyle> = {
  e62: { wall: "#e6dcbc", wains: "#c8b48c", table: "#7a4e2a", lamp: ["#7ab0a0", "#f2e6cc"], door: "#b08254", frames: "#6a4a2a", vase: "#c8a04a" },
  e86: { wall: "#ece2d6", wains: "#f4eee6", table: "#c8a47a", lamp: ["#c9a24a", "#f6ece0"], door: "#f0ebe4", frames: "#c9a24a", vase: "#5aa8a0" },
  e01: { wall: "#e8dcc0", wains: "#c99a64", table: "#b88a5a", lamp: ["#3a4a6a", "#efe4cc"], door: "#c8a072", frames: "#2a241e", vase: "#3a7a5a" },
  e17: { wall: "#e2dcd4", table: "#f2efea", lamp: ["#f2f0ec", "#fbf8f4"], door: "#f4f1ec", frames: "#2a2a2a", vase: "#d8c8b4" },
  e26: { wall: "#e4e2dc", table: "#5a4434", lamp: ["#1d1c1b", "#f4efe6"], door: "#f1efea", frames: "#c8b090", vase: "#8a9a7a" },
};

const Plane: React.FC<{ pos: V3; rotY?: number; rotX?: number; w: number; h: number; m: THREE.Material }> = ({ pos, rotY = 0, rotX = 0, w, h, m }) => (
  <mesh material={m} position={pos} rotation={[rotX, rotY, 0]} receiveShadow><planeGeometry args={[w, h]} /></mesh>
);

/** the far end window: a bright painted morning view in a white frame (+ a soft daylight) */
const EndWindow: React.FC<{ z: number }> = ({ z }) => {
  const m = useMemo(() => ({ v: new THREE.MeshBasicMaterial({ map: morningView(), toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) }), f: paint("#f4f1ea", 0.4) }), []);
  const w = 0.7, h = 1.0, y = 1.45;
  return (
    <group position={[HXC, y, z]} rotation-y={Math.PI}>
      <NoInk><mesh material={m.v} position-z={0.004}><planeGeometry args={[w, h]} /></mesh></NoInk>
      {[[0, h / 2 + 0.03, w + 0.12, 0.06], [0, -h / 2 - 0.03, w + 0.18, 0.06], [-w / 2 - 0.03, 0, 0.06, h], [w / 2 + 0.03, 0, 0.06, h], [0, 0, w, 0.03]].map(([x, yy, ww, hh], i) =>
        <mesh key={i} material={m.f} position={[x, yy, 0.02]} castShadow><boxGeometry args={[ww, hh, 0.04]} /></mesh>)}
    </group>
  );
};

export const Hall: React.FC<{ era: Era7; floor: THREE.Material; lite?: boolean }> = ({ era, floor, lite = false }) => {
  const s = HALL_ERA[era];
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: s.wall, normalScale: 0.4, repeat: [2, 1.2] }));
  const m = useMemo(() => ({
    wains: s.wains ? paint(s.wains, 0.5, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) : null,
    trim: paint(era === "e01" ? "#c99a64" : "#f4f0e8", 0.45),
    ceil: paint("#f2eee6", 0.9),
    door: paint(s.door, 0.55), panel: paint(new THREE.Color(s.door).multiplyScalar(0.9).getStyle(), 0.6),
    knob: new THREE.MeshStandardMaterial({ color: "#c9a25a", roughness: 0.3, metalness: 0.9 }),
    table: std(s.table, 0.45), vase: std(s.vase, 0.3), bowl: std("#e8e2d6", 0.35), keys: std("#c9a25a", 0.3, 0.9),
    leaf: std("#4a7a3e", 0.7), runner: new THREE.MeshStandardMaterial({ map: runnerTex(era), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    fixture: glow("#fff3dc", 3.2),
  }), [era, s]);
  const g = useMemo(() => ({ top: rbox(0.32, 0.03, 0.95, 0.008, 2), bowl: new THREE.SphereGeometry(0.09, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), vase: new THREE.CylinderGeometry(0.045, 0.06, 0.22, 18) }), []);
  if (!wallM) return null;
  const tx = FAR - 0.17, tz = 2.05, th = 0.78;
  const dz0 = -0.85, dz1 = 0.0, dh = 2.05;          // the room across the hall: its (closed) door on the far wall
  return (
    <group>
      {/* floor (+ the threshold board across the wall's thickness), runner, ceiling */}
      <mesh material={m.trim} position={[X1 + WT / 2, 0.006, (DOOR.z0 + DOOR.z1) / 2]} receiveShadow><boxGeometry args={[WT + 0.03, 0.012, DOOR.z1 - DOOR.z0]} /></mesh>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[HXC, 0.002, HZC]} receiveShadow><planeGeometry args={[HW, HL]} /></mesh>
      <mesh material={m.runner} rotation-x={-Math.PI / 2} position={[HXC + 0.05, 0.006, 1.2]} receiveShadow><planeGeometry args={[0.72, 3.6]} /></mesh>
      {!lite ? <Plane m={m.ceil} pos={[HXC, H, HZC]} rotX={Math.PI / 2} w={HW} h={HL} /> : null}
      {/* far wall (+ wainscot and chair rail in the older eras), the two end walls */}
      <Plane m={wallM} pos={[FAR, H / 2, HZC]} rotY={-Math.PI / 2} w={HL} h={H} />
      <Plane m={wallM} pos={[HXC, H / 2, HALL.z0]} w={HW} h={H} />
      <Plane m={wallM} pos={[HXC, H / 2, HALL.z1]} rotY={Math.PI} w={HW} h={H} />
      {m.wains ? <>
        <mesh material={m.wains} position={[FAR - 0.005, 0.46, (HALL.z0 + dz0) / 2]} rotation-y={-Math.PI / 2}><planeGeometry args={[dz0 - HALL.z0 - 0.12, 0.92]} /></mesh>
        <mesh material={m.wains} position={[FAR - 0.005, 0.46, (dz1 + HALL.z1) / 2 + 0.06]} rotation-y={-Math.PI / 2}><planeGeometry args={[HALL.z1 - dz1 - 0.12, 0.92]} /></mesh>
        <mesh material={m.trim} position={[FAR - 0.015, 0.93, (dz1 + HALL.z1) / 2 + 0.06]} castShadow><boxGeometry args={[0.03, 0.04, HALL.z1 - dz1 - 0.12]} /></mesh>
        <mesh material={m.trim} position={[FAR - 0.015, 0.93, (HALL.z0 + dz0) / 2]} castShadow><boxGeometry args={[0.03, 0.04, dz0 - HALL.z0 - 0.12]} /></mesh>
      </> : null}
      {/* baseboard on the far wall (skipping the door), crown */}
      <mesh material={m.trim} position={[FAR - 0.008, 0.05, (dz1 + 0.06 + HALL.z1) / 2]}><boxGeometry args={[0.016, 0.1, HALL.z1 - dz1 - 0.06]} /></mesh>
      <mesh material={m.trim} position={[FAR - 0.008, 0.05, (HALL.z0 + dz0 - 0.06) / 2]}><boxGeometry args={[0.016, 0.1, dz0 - 0.06 - HALL.z0]} /></mesh>
      <mesh material={m.trim} position={[FAR - 0.03, H - 0.03, HZC]}><boxGeometry args={[0.06, 0.06, HL]} /></mesh>
      {/* the door of the room across the hall (closed), casing, knob */}
      <group>
        <mesh material={m.door} position={[FAR - 0.02, dh / 2, (dz0 + dz1) / 2]} castShadow receiveShadow><boxGeometry args={[0.035, dh, dz1 - dz0]} /></mesh>
        {[[1.42, 0.9], [0.48, 0.62]].map(([y, h], i) => <mesh key={i} material={m.panel} position={[FAR - 0.04, y, (dz0 + dz1) / 2]}><boxGeometry args={[0.006, h, dz1 - dz0 - 0.2]} /></mesh>)}
        <mesh material={m.knob} position={[FAR - 0.065, 0.95, dz1 - 0.08]}><sphereGeometry args={[0.026, 14, 10]} /></mesh>
        {[dz0 - 0.045, dz1 + 0.045].map((z, i) => <mesh key={i} material={m.trim} position={[FAR - 0.02, (dh + 0.05) / 2, z]} castShadow><boxGeometry args={[0.04, dh + 0.05, 0.09]} /></mesh>)}
        <mesh material={m.trim} position={[FAR - 0.02, dh + 0.07, (dz0 + dz1) / 2]} castShadow><boxGeometry args={[0.04, 0.1, dz1 - dz0 + 0.18]} /></mesh>
      </group>
      {/* family photos (a staggered row) */}
      {([[0.5, 1.62, 0.26, 0.32, 0], [0.88, 1.5, 0.34, 0.26, 1], [1.24, 1.66, 0.24, 0.3, 2], [1.24, 1.3, 0.22, 0.18, 3]] as [number, number, number, number, number][]).map(([z, y, w, h, k]) =>
        <Frame key={k} pos={[FAR - 0.004, y, z]} rotY={-Math.PI / 2} w={w} h={h} map={hallPhoto(era, k)} frame={s.frames} mat={0.025} depth={0.02} />)}
      {/* console table + lamp, a bowl with keys, a plant in a vase, a big print over it */}
      <group>
        <mesh geometry={g.top} material={m.table} position={[tx, th - 0.015, tz]} castShadow receiveShadow />
        <mesh material={m.table} position={[tx, th - 0.08, tz]} castShadow><boxGeometry args={[0.28, 0.1, 0.9]} /></mesh>
        <mesh material={m.table} position={[tx, 0.2, tz]} castShadow receiveShadow><boxGeometry args={[0.27, 0.025, 0.86]} /></mesh>
        {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => <mesh key={i} material={m.table} position={[tx + a * 0.12, (th - 0.03) / 2, tz + b * 0.43]} castShadow><boxGeometry args={[0.035, th - 0.03, 0.035]} /></mesh>)}
        <TableLamp pos={[tx + 0.02, th, tz + 0.3]} on={1} base={s.lamp[0]} shade={s.lamp[1]} h={0.5} light={0.55} color="#ffc890" />
        <mesh geometry={g.bowl} material={m.bowl} position={[tx, th + 0.09, tz - 0.12]} rotation-x={Math.PI} castShadow />
        <mesh material={m.keys} position={[tx - 0.02, th + 0.012, tz - 0.12]} rotation={[0, 0.5, 0]}><torusGeometry args={[0.018, 0.004, 6, 14]} /></mesh>
        <mesh geometry={g.vase} material={m.vase} position={[tx + 0.03, th + 0.11, tz - 0.36]} castShadow />
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={m.leaf} position={[tx + 0.03 + 0.05 * Math.cos(i * 1.3), th + 0.28 + 0.04 * (i % 2), tz - 0.36 + 0.06 * Math.sin(i * 1.3)]} scale={[0.05, 0.1, 0.035]} rotation={[0.3 * Math.sin(i), i, 0.4 * Math.cos(i)]} castShadow><sphereGeometry args={[1, 10, 8]} /></mesh>)}
        {/* stuff on the lower shelf: shoes / a basket */}
        <mesh material={m.vase} position={[tx, 0.29, tz + 0.18]} castShadow><boxGeometry args={[0.22, 0.16, 0.3]} /></mesh>
        <Frame pos={[FAR - 0.004, 1.52, tz]} rotY={-Math.PI / 2} w={0.62} h={0.46} map={hallPhoto(era, 4)} frame={s.frames} mat={0.04} depth={0.022} />
      </group>
      <EndWindow z={HALL.z1 - 0.004} />
      {/* ceiling light (visible source) over the doorway + the window's daylight */}
      <NoInk><mesh material={m.fixture} position={[HXC, H - 0.02, (DOOR.z0 + DOOR.z1) / 2]} scale={[0.17, 0.06, 0.17]}><sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh></NoInk>
      <mesh material={m.trim} position={[HXC, H - 0.012, (DOOR.z0 + DOOR.z1) / 2]}><cylinderGeometry args={[0.19, 0.19, 0.02, 24]} /></mesh>
      <pointLight position={[HXC, H - 0.25, (DOOR.z0 + DOOR.z1) / 2]} color="#fff0d8" intensity={1.3} distance={4.2} decay={1.5} />
      {!lite ? <pointLight position={[HXC, 1.5, HALL.z1 - 0.5]} color="#eef2ff" intensity={0.9} distance={3.5} decay={1.6} /> : null}
    </group>
  );
};
