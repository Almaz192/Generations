// L6 EMPTY ROOM: "a house... and nothing to put in it." The living room of the same house, completely empty: oak floor,
// warm plastered walls, white baseboards and crown, one big double-hung window throwing a slanted sun patch (with the
// window grid) across the floor, a soft light shaft with dust, a bare bulb hanging on its cord, one cardboard box, a
// doorway to a dim hall. Echoey, lonely. He sits in the sun patch hugging his knees (SeatedCard pose "floor").
// World layout (metres, y up): room x = -3 .. 3, z = -3.2 .. 4.4, ceiling 2.75
//   (room x = -3 .. 3, z = -3.2 .. 4.4: deep, so the camera can pull far back)
//   window in the left wall (x = -3), opening z = -1.65 .. -0.15, y = 0.8 .. 2.4  ·  doorway in the back wall (z = -3.2)
//   at x = 1.15 .. 2.05  ·  bulb at the ceiling centre  ·  box in the back-right corner  ·  sun patch centre ROOM.patch
// CC0: Poly Haven wood_floor, plastered_wall_04, lightbulb_01, cardboard_box_01, HDRIs small_empty_room_1 (light) and
// suburban_garden (the view through the window).
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../engine/assets";
import { LookRig, RigProps } from "../../../engine/rig";
import { crane, dolly, ease } from "../../../engine/camera";
import type { CamKey, V3 } from "../../../engine/camera";
import type { Dof } from "../../../engine/Stage";
import { Build, DustMotes, LightShaft, Model, NoInk, PanoBackdrop, TX, paint } from "./house/kit";
import { addWindow } from "./house/window";

const X0 = -3, X1 = 3, Z0 = -3.2, Z1 = 4.4, H = 2.75, WT = 0.15;
const ZC = (Z0 + Z1) / 2;
const WIN = { z0: -1.65, z1: -0.15, y0: 0.8, y1: 2.4 };
const DOOR = { x0: 1.15, x1: 2.05, h: 2.1 };
/** direction from the room toward the sun (through the window) */
const SUN: V3 = [-0.72, 0.55, -0.42];

/** where the sun-patch centre of the window lands on the floor */
const patchOf = (y: number, z: number): V3 => { const t = y / SUN[1]; return [X0 - SUN[0] * t, 0, z - SUN[2] * t]; };

export const ROOM = {
  mill: [-0.95, 0, 0.3] as V3,          // SeatedCard seat (floor contact) in the middle of the sun patch, floorY 0
  patch: patchOf((WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2),
  window: [X0, (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2] as V3,
  bulb: [0.15, 1.86, -0.15] as V3,      // the glass bulb (cord from the ceiling above it)
  box: [-1.75, 0, -2.45] as V3,
  /** world point for a counter above his head while he sits on the floor */
  counter: [-0.95, 1.32, 0.38] as V3,
  door: [(DOOR.x0 + DOOR.x1) / 2, 0, Z0] as V3,
  size: { x: [X0, X1], z: [Z0, Z1], h: H },
};
/** recommended light: hard low sun through the window, little fill (the rest of the room falls off) */
export const ROOM_RIG: RigProps = { look: "interior", sunWorld: SUN, target: [-1.2, 0.4, -0.2], shadowSize: 4.5, keyI: 4.4, fillI: 1.35, sky: "#fff3e2", ground: "#d6b089", background: false };

/** key camera "slow pull-back revealing the emptiness": from a low medium shot of him in the sun patch back and up to
 *  the far corner, wide, the bulb hanging in the upper frame. */
export const ROOM_CAMS = {
  pullBack(f0: number, dur = 72): CamKey[] {
    const f1 = f0 + dur, A: V3 = [-0.05, 0.98, 2.35], C: V3 = [1.1, 1.3, 3.7], B: V3 = [2.5, 2.15, 4.1];
    const LA: V3 = [-0.92, 0.6, 0.3], LB: V3 = [-0.85, 0.78, -0.75];
    const e = (f: number) => ease.inOut((f - f0) / dur);
    return [{ f: f0, pos: crane(A, C, B, f0, f1, ease.inOut), look: dolly(LA, LB, f0, f1, ease.inOut), fov: (f) => 42 + 14 * e(f) }];
  },
  dof(f0: number, dur = 72): Dof { return { blur: (f) => 9 - 5 * Math.min(1, Math.max(0, (f - f0) / dur)), focus: [-0.95, 0.5, 0.3] }; },
  /** static alternatives */
  wide: { pos: [2.5, 2.15, 4.1] as V3, look: [-0.85, 0.78, -0.75] as V3, fov: 56 },
  close: { pos: [-0.05, 0.98, 2.35] as V3, look: [-0.92, 0.6, 0.3] as V3, fov: 42 },
};

const FLOOR_T = 1.7, WALL_T = 3.2;

// ---------------------------------------------------------------- shell
const Shell: React.FC = () => {
  const floor = usePBR(TX("wood_floor", "arm", { repeat: [(X1 - X0) / FLOOR_T, (Z1 - Z0) / FLOOR_T], normalScale: 0.8 }));
  const wall = usePBR(TX("plastered_wall_04", "arm", { roughnessValue: 1 }));
  const ceil = usePBR(TX("plastered_wall_04", "arm"));
  // the plaster scan is mid-grey: lift it to warm white paint
  useMemo(() => { wall?.color.setRGB(1.32, 1.22, 1.08); ceil?.color.setRGB(1.4, 1.34, 1.24); }, [wall, ceil]);
  const hall = usePBR(TX("plastered_wall_04", "arm", { color: "#cfc4b2" }));
  const plain = useMemo(() => ({
    trim: paint("#f3efe6", 0.5),
    glass: new THREE.MeshStandardMaterial({ color: "#dfe9ee", roughness: 0.03, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }),
    plate: paint("#f4f1ea", 0.35),
    black: paint("#141414", 0.5),
    cord: paint("#1a1918", 0.55),
    socket: new THREE.MeshStandardMaterial({ color: "#2a2622", roughness: 0.35, metalness: 0.1 }),
  }), []);
  const geo = useMemo(() => {
    const b = new Build();
    const wl = (x: number, z0: number, z1: number, y0: number, y1: number) => b.box("wall", WT, y1 - y0, z1 - z0, [x, (y0 + y1) / 2, (z0 + z1) / 2], [0, 0, 0], WALL_T);
    const wb = (z: number, x0: number, x1: number, y0: number, y1: number) => b.box("wall", x1 - x0, y1 - y0, WT, [(x0 + x1) / 2, (y0 + y1) / 2, z], [0, 0, 0], WALL_T);
    // left wall with the window opening
    const xl = X0 - WT / 2;
    wl(xl, Z0 - WT, WIN.z0, 0, H); wl(xl, WIN.z1, Z1 + WT, 0, H); wl(xl, WIN.z0, WIN.z1, 0, WIN.y0); wl(xl, WIN.z0, WIN.z1, WIN.y1, H);
    wl(X1 + WT / 2, Z0 - WT, Z1 + WT, 0, H);
    // back wall with the doorway, front wall
    const zb = Z0 - WT / 2;
    wb(zb, X0 - WT, DOOR.x0, 0, H); wb(zb, DOOR.x1, X1 + WT, 0, H); wb(zb, DOOR.x0, DOOR.x1, DOOR.h, H);
    wb(Z1 + WT / 2, X0 - WT, X1 + WT, 0, H);
    // ceiling
    b.box("ceil", X1 - X0 + 0.3, 0.1, Z1 - Z0 + 0.3, [0, H + 0.05, ZC], [0, 0, 0], WALL_T);
    // window (inside trim, jamb through the wall thickness, sashes, glass)
    b.at([X0, (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2], Math.PI / 2, () => addWindow(b, { w: WIN.z1 - WIN.z0, h: WIN.y1 - WIN.y0, depth: WT, stool: true, casing: 0.1 }));
    // door casing
    for (const x of [DOOR.x0 - 0.05, DOOR.x1 + 0.05]) b.box("trim", 0.1, DOOR.h + 0.05, 0.03, [x, (DOOR.h + 0.05) / 2, Z0 + 0.015]);
    b.box("trim", DOOR.x1 - DOOR.x0 + 0.2, 0.11, 0.035, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h + 0.08, Z0 + 0.017]);
    b.box("trim", 0.03, DOOR.h, WT, [DOOR.x0 + 0.015, DOOR.h / 2, zb]).box("trim", 0.03, DOOR.h, WT, [DOOR.x1 - 0.015, DOOR.h / 2, zb]);
    b.box("trim", DOOR.x1 - DOOR.x0, 0.03, WT, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h - 0.015, zb]);
    // baseboards (skip the doorway) and crown moulding
    const bb = 0.13, bt = 0.018, cr = 0.09;
    b.box("trim", bt, bb, Z1 - Z0, [X0 + bt / 2, bb / 2, ZC]).box("trim", bt, bb, Z1 - Z0, [X1 - bt / 2, bb / 2, ZC]);
    b.box("trim", DOOR.x0 - 0.1 - X0, bb, bt, [(X0 + DOOR.x0 - 0.1) / 2, bb / 2, Z0 + bt / 2]).box("trim", X1 - DOOR.x1 - 0.1, bb, bt, [(DOOR.x1 + 0.1 + X1) / 2, bb / 2, Z0 + bt / 2]);
    b.box("trim", X1 - X0, bb, bt, [0, bb / 2, Z1 - bt / 2]);
    b.box("trim", 0.035, 0.02, Z1 - Z0, [X0 + 0.0175, bb + 0.01, ZC]).box("trim", 0.035, 0.02, Z1 - Z0, [X1 - 0.0175, bb + 0.01, ZC]);   // cap moulding
    for (const [w, d, p] of [[cr, Z1 - Z0, [X0 + cr / 2, H - cr / 2, ZC]], [cr, Z1 - Z0, [X1 - cr / 2, H - cr / 2, ZC]], [X1 - X0, cr, [0, H - cr / 2, Z0 + cr / 2]], [X1 - X0, cr, [0, H - cr / 2, Z1 - cr / 2]]] as [number, number, V3][]) {
      b.box("trim", w, cr, d, p);
    }
    // outlets and a light switch
    for (const p of [[X1 - 0.005, 0.32, -1.4], [X1 - 0.005, 0.32, 1.9], [X0 + 0.005, 0.32, 1.6]] as V3[]) b.box("plate", 0.01, 0.115, 0.072, p);
    b.box("plate", 0.072, 0.115, 0.01, [0.75, 0.32, Z0 + 0.005]);
    b.box("plate", 0.075, 0.12, 0.01, [DOOR.x0 - 0.3, 1.22, Z0 + 0.005]);
    // ceiling canopy + cord + socket for the bare bulb
    const B = ROOM.bulb;
    b.add("plate", new THREE.CylinderGeometry(0.055, 0.06, 0.025, 24), [B[0], H - 0.0125, B[2]]);
    b.add("cord", new THREE.CylinderGeometry(0.0045, 0.0045, H - B[1] - 0.12, 8), [B[0], (H + B[1] + 0.12) / 2, B[2]]);
    b.add("socket", new THREE.CylinderGeometry(0.017, 0.021, 0.075, 18), [B[0], B[1] + 0.105, B[2]]);
    b.add("socket", new THREE.CylinderGeometry(0.023, 0.023, 0.012, 18), [B[0], B[1] + 0.07, B[2]]);
    return b.done();
  }, []);
  if (!floor || !wall || !ceil || !hall) return null;
  hall.side = THREE.BackSide;
  const mats: Record<string, THREE.Material> = { wall, ceil, ...plain };
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-z={ZC} material={floor} receiveShadow><planeGeometry args={[X1 - X0, Z1 - Z0]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "ceil"} receiveShadow />))}
      {/* dim hall behind the doorway */}
      <mesh material={hall} position={[(DOOR.x0 + DOOR.x1) / 2, H / 2, Z0 - WT - 1.1]} receiveShadow>
        <boxGeometry args={[2.2, H, 2.2]} />
      </mesh>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[(DOOR.x0 + DOOR.x1) / 2, 0.001, Z0 - WT - 1.1]}><planeGeometry args={[2.2, 2.2]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- bulb, box, light
const Bulb: React.FC<{ on?: number }> = ({ on = 0 }) => {
  const B = ROOM.bulb;
  return (
    <group>
      <Model path="models/lightbulb_01/lightbulb_01.glb" pos={[B[0], B[1] + 0.064, B[2]]} rot={[Math.PI, 0, 0]} scale={1} shadows={false}
        onLoad={(g) => g.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const src = m.material as THREE.MeshPhysicalMaterial;
          if (src.name?.includes("glass")) {
            // no transmission pass: a thin clear shell with a faint reflection
            m.material = new THREE.MeshStandardMaterial({ color: "#fdfaf2", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, emissive: new THREE.Color("#ffd89a"), emissiveIntensity: on * 3 });
            m.castShadow = false;
          } else if (on && src.emissiveMap) { src.emissiveIntensity = 1 + on * 4; }
        })} />
      {on > 0 ? <pointLight position={[B[0], B[1], B[2]]} color="#ffcf8a" intensity={on * 1.6} distance={0} decay={2} /> : null}
    </group>
  );
};

/** soft bounce from the sun patch onto the ceiling and walls (no GI): a warm point light just above the floor */
const Bounce: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const P = ROOM.patch;
  return <pointLight position={[P[0], 0.5, P[2]]} color="#ffd3a0" intensity={6 * k} distance={0} decay={1.6} />;
};

export type EmptyRoomProps = {
  f: number;               // frame (dust drift, shaft shimmer)
  rig?: boolean;           // include ROOM_RIG (default true)
  rigOverrides?: RigProps;
  shaft?: number;          // light-shaft strength (default 0.2, 0 = off)
  dust?: boolean;          // floating dust in the beam (default true)
  bulbOn?: number;         // 0..1 the bare bulb glowing (default off: daytime)
  box?: boolean;           // the one cardboard box (default true)
};
export const EmptyRoom: React.FC<EmptyRoomProps> = ({ f, rig = true, rigOverrides, shaft = 0.2, dust = true, bulbOn = 0, box = true }) => {
  const corners: V3[] = [[X0, WIN.y0, WIN.z0], [X0, WIN.y0, WIN.z1], [X0, WIN.y1, WIN.z1], [X0, WIN.y1, WIN.z0]];
  const d = new THREE.Vector3(...SUN).normalize();
  const inBeam = (p: THREE.Vector3) => {
    const t = (X0 - p.x) / d.x;          // back along the sun ray to the window plane
    const y = p.y + d.y * t, z = p.z + d.z * t;
    const sy = Math.min(y - WIN.y0, WIN.y1 - y), sz = Math.min(z - WIN.z0, WIN.z1 - z);
    return Math.max(0, Math.min(1, Math.min(sy, sz) / 0.12)) * (p.x > X0 ? 1 : 0);
  };
  return (
    <group>
      {rig ? <LookRig {...ROOM_RIG} {...rigOverrides} /> : null}
      <HDRI path="hdri/small_empty_room_1_1k.hdr" intensity={0.6} rotation={90} />
      <PanoBackdrop path="hdri/suburban_garden_1k.hdr" gain={1.7} radius={40} rotY={2.2} />
      <Shell />
      <Bulb on={bulbOn} />
      {box ? <Model path="models/cardboard_box_01/cardboard_box_01.glb" pos={ROOM.box} rotY={0.42} scale={1.15} /> : null}
      <Bounce />
      {shaft > 0 ? <LightShaft corners={corners} dir={[-SUN[0], -SUN[1], -SUN[2]]} len={4.6} strength={shaft} f={f} /> : null}
      {dust ? <DustMotes min={[-2.95, 0.05, -1.6]} max={[0.4, 2.4, 1.2]} count={140} f={f} size={0.009} inside={inBeam} /> : null}
    </group>
  );
};
