// READY — Bedroom26 (agent E). Exported early for agent B's hook dollhouse: <Bedroom26 lite/> renders in its own
// local frame, room centred on the origin, floor y = 0, OPEN FRONT toward +z, no lights / env / rig / front wall.
//
// Video 05, 2026: Gen Alpha's bedroom (shots s2, s13; the hook's dollhouse room). Box x -1.8 .. 1.8, z -1.5 (back wall)
// .. 1.5 (front), ceiling 2.5. Evening: navy accent back wall, grey-lilac side walls, oak laminate, a violet LED strip
// round the ceiling, a window on the back wall (left) at blue hour.
//   * the gaming desk FACES the room (+z): Alpha sits behind it with his back to the back wall, so a camera in the room
//     sees his face across the desk over the laptop lid (BED26.alpha / BED26.alphaDesk); on it the laptop (screen toward
//     him), the plain inkjet printer (front slot toward the room) and a warm LED desk lamp; a wall shelf + posters
//   * the gaming chair: `chairOut` 0 = tucked at the desk (s13: he sits in it), 1 = pushed back to the side and swivelled
//     toward the front (the empty chair of the hook / s2)
//   * the bed along x, its headboard on the right wall (his head at screen-right), a navy duvet, a hoodie at the foot
//   * left half: a toy-bin cubby under the window, a dresser with a flat TV (off) + console, a beanbag, a rug, sneakers,
//     a backpack, a basketball, a skateboard
// Props: lite (dollhouse: no lights / env / rig, no front wall, fewer small things), rig, front (front wall with the door;
// default on unless lite), ceiling, laptop / printer (false = the shot renders its own at BED26.laptop / BED26.printer),
// screen / t / opts (the built-in laptop's screen), job (printer job, f = absolute frame), chairOut.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { usePBR, useSceneState } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { Beanbag } from "../../../gen03/locations/rooms/furniture";
import { BookRow, BookStack, Backpack } from "../../../gen04/locations/school/parts";
import { rbox, plastic, metal } from "../../../gen04/locations/props/kit";
import { Laptop26, Printer26, FoamBall } from "./gadgets";
import type { Screen26, ScreenOpts } from "./art";
import { posterRacer, posterHoops, posterSlime, duskView } from "./art";

// ================================================================ marks
const X0 = -1.8, X1 = 1.8, Z0 = -1.5, Z1 = 1.5, H = 2.5, WT = 0.1;
export const ROOM26 = { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, win: { x0: -1.35, x1: -0.25, y0: 0.95, y1: 2.0 }, door: { x0: -1.45, x1: -0.6, h: 2.05 } };
const DESK = { x: 0.95, z: -0.72, w: 1.25, d: 0.6, top: 0.74 };
export const BED26 = {
  desk: DESK,
  /** laptop on the desk, screen toward Alpha (-z); pass to <Laptop26 {...BED26.laptop}/> */
  laptop: { pos: [0.8, DESK.top, -0.8] as V3, rotY: Math.PI, open: 1.86 },
  /** printer on the desk's right end, slot toward the room (+z), a touch toward the camera side */
  printer: { pos: [1.3, DESK.top, -0.78] as V3, rotY: -0.22 },
  /** Alpha seated at the desk: the card plane just behind the desk's far edge (his side), centred on the laptop; the
   *  desk-top height for alphaSeat (gen04 maths: desk anchor cell y 440 on this top) */
  alpha: [0.8, 0, DESK.z - DESK.d / 2 - 0.03] as V3,
  deskTop: DESK.top,
  /** the chair: tucked (Alpha in it) / pushed out (empty) */
  chairIn: { pos: [0.8, 0, -1.17] as V3, rotY: 0 },
  chairOut: { pos: [0.1, 0, -1.05] as V3, rotY: 0.6 },
  /** bed: along x, headboard on the right wall; top of the duvet; where a lying card's back line goes (centre line) */
  bed: { x0: -0.12, x1: X1 - 0.02, z0: 0.16, z1: 1.14, top: 0.53 },
  lie: [1.27, 0.52, 0.8] as V3,            // a lying card (Alpha bedBall, scale 0.78): its head lands on the pillow
  pillow: [1.5, 0.6, 0.5] as V3,
  lamp: [0.43, DESK.top, -0.9] as V3,
  led: "#b45cff",
  /** card light (cool-violet evening; screen-lit at the desk) */
  light: { bed: { gain: 0.96, tint: "#f0e6ff" }, desk: { gain: 1.0, tint: "#e8ecff" } },
};
export const RIG26 = { look: "interior" as const, keyColor: "#fff0dc", sunWorld: [0.25, 1, 0.45] as V3, keyI: 0.85, fillI: 0.95, sky: "#b4b0d8", ground: "#4a3c38", target: [0.6, 0.6, -0.4] as V3, shadowSize: 4, background: false, envI: 0.35 };

// ================================================================ room environment (reflections only, built once)
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function roomEnv(gl: THREE.WebGLRenderer) {
  const hit = envCache.get(gl);
  if (hit) return hit;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, H, Z1 - Z0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#1c1a2a"), side: THREE.BackSide }));
  box.position.set(0, H / 2, 0); s.add(box);
  for (const sp of [{ c: "#b45cff", k: 3, p: [0, 2.43, Z0 + 0.03], s: [3.4, 0.04, 0.02] }, { c: "#ffd2a0", k: 3, p: [0.43, 1.1, -0.9], s: [0.25, 0.05, 0.1] }, { c: "#4a5a9a", k: 1.4, p: [-0.8, 1.45, Z0 + 0.01], s: [1.1, 1.05, 0.02] }] as { c: string; k: number; p: V3; s: V3 }[]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) }));
    q.position.set(...sp.p); s.add(q);
  }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  envCache.set(gl, t);
  return t;
}
const Env26: React.FC<{ intensity?: number }> = ({ intensity = 0.4 }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g05e-bed26|${intensity}`, () => ({ environment: roomEnv(gl), environmentIntensity: intensity }));
  return null;
};

// ================================================================ shell
const Shell: React.FC<{ front: boolean; ceiling: boolean; lite: boolean; ceilingOn: number }> = ({ front, ceiling, lite, ceilingOn }) => {
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: "#d4d2e2", normalScale: 0.4, repeat: [1.2, 1] }));
  const accM = usePBR(TX("painted_plaster_wall", "arm", { color: "#4e5f86", normalScale: 0.4, repeat: [1.2, 1] }));
  const ceilM = usePBR(TX("plastered_wall_04", "arm", { color: "#e8e6ee", repeat: [2, 2] }));
  const floorM = usePBR(TX("laminate_floor_02", "arm", { color: "#d2b48e", repeat: [(X1 - X0) / 1.7, (Z1 - Z0) / 1.7], normalScale: 0.8 }));
  const plain = useMemo(() => ({
    trim: std("#f2f0f4", 0.45), glass: new THREE.MeshStandardMaterial({ color: "#c9d6e6", roughness: 0.04, transparent: true, opacity: 0.1, depthWrite: false }),
    plate: std("#f4f2ee", 0.35), view: new THREE.MeshBasicMaterial({ map: duskView(), toneMapped: true }), door: std("#f1efea", 0.5), knob: std("#2a2a2e", 0.3, 0.7),
  }), []);
  const geo = useMemo(() => {
    const b = new Build(), W = ROOM26.win;
    const zb = Z0 - WT / 2;
    const wb = (key: string, z: number, xa: number, xb: number, ya: number, yb: number) => b.box(key, xb - xa, yb - ya, WT, [(xa + xb) / 2, (ya + yb) / 2, z], [0, 0, 0], 2);
    // back wall (navy accent) with the window
    wb("acc", zb, X0 - WT, W.x0, 0, H); wb("acc", zb, W.x1, X1 + WT, 0, H); wb("acc", zb, W.x0, W.x1, 0, W.y0); wb("acc", zb, W.x0, W.x1, W.y1, H);
    b.at([(W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2, Z0], 0, () => addWindow(b, { w: W.x1 - W.x0, h: W.y1 - W.y0, depth: WT, stool: true, casing: 0.08, panes: [1, 1] }));
    // side walls
    b.box("wall", WT, H, Z1 - Z0 + 2 * WT, [X0 - WT / 2, H / 2, 0], [0, 0, 0], 2);
    b.box("wall", WT, H, Z1 - Z0 + 2 * WT, [X1 + WT / 2, H / 2, 0], [0, 0, 0], 2);
    if (ceiling) b.box("ceil", X1 - X0 + 0.2, 0.08, Z1 - Z0 + 0.2, [0, H + 0.04, 0], [0, 0, 0], 2);
    if (front) {
      const D = ROOM26.door, zf = Z1 + WT / 2;
      wb("wall", zf, X0 - WT, D.x0, 0, H); wb("wall", zf, D.x1, X1 + WT, 0, H); wb("wall", zf, D.x0, D.x1, D.h, H);
      for (const x of [D.x0 - 0.04, D.x1 + 0.04]) b.box("trim", 0.08, D.h + 0.04, 0.025, [x, (D.h + 0.04) / 2, Z1 - 0.012]);
      b.box("trim", D.x1 - D.x0 + 0.16, 0.08, 0.025, [(D.x0 + D.x1) / 2, D.h + 0.04, Z1 - 0.012]);
      b.box("door", D.x1 - D.x0 - 0.02, D.h - 0.01, 0.035, [(D.x0 + D.x1) / 2, D.h / 2, Z1 + 0.02]);
    }
    // baseboards + outlets
    const bb = 0.1, bt = 0.014;
    b.box("trim", X1 - X0, bb, bt, [0, bb / 2, Z0 + bt / 2]);
    b.box("trim", bt, bb, Z1 - Z0, [X0 + bt / 2, bb / 2, 0]).box("trim", bt, bb, Z1 - Z0, [X1 - bt / 2, bb / 2, 0]);
    for (const p of [[0.25, 0.3, Z0 + 0.005], [-1.5, 0.3, Z0 + 0.005]] as V3[]) b.box("plate", 0.072, 0.115, 0.01, p);
    b.box("plate", 0.01, 0.115, 0.072, [X1 - 0.005, 0.3, -0.2]);
    return b.done();
  }, [front, ceiling]);
  if (!wallM || !accM || !ceilM || !floorM) return null;
  const mats: Record<string, THREE.Material> = { wall: wallM, acc: accM, ceil: ceilM, ...plain };
  const W = ROOM26.win;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} material={floorM} receiveShadow><planeGeometry args={[X1 - X0, Z1 - Z0]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "ceil" && k !== "wall" && k !== "acc"} receiveShadow />))}
      {/* the view: a painted blue-hour suburb just behind the glass */}
      <NoInk><mesh material={plain.view} position={[(W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2, Z0 - WT - 0.05]}><planeGeometry args={[(W.x1 - W.x0) + 0.3, (W.y1 - W.y0) + 0.3]} /></mesh></NoInk>
      {front ? <mesh material={plain.knob} position={[ROOM26.door.x0 + 0.1, 0.98, Z1 - 0.005]}><sphereGeometry args={[0.025, 12, 8]} /></mesh> : null}
      {ceiling ? <CeilingLight on={lite ? 0 : ceilingOn} /> : null}
    </group>
  );
};
/** flush ceiling light (frosted dome; on = the room's main warm light, a visible source) */
const CeilingLight: React.FC<{ on?: number }> = ({ on = 1 }) => {
  const m = useMemo(() => ({ g: new THREE.MeshStandardMaterial({ color: "#f4f2ee", roughness: 0.4, emissive: "#ffe8c8", emissiveIntensity: 1.6 * on, side: THREE.DoubleSide }), r: metal("#c9ccd2", 0.3) }), [on]);
  return (
    <group position={[0.3, H - 0.005, 0]}>
      <mesh material={m.r} position-y={-0.01}><cylinderGeometry args={[0.2, 0.2, 0.02, 32]} /></mesh>
      <NoInk><mesh material={m.g} position-y={-0.02} scale={[1, 0.45, 1]}><sphereGeometry args={[0.18, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh></NoInk>
      {on > 0 ? <pointLight position={[0, -0.25, 0]} color="#ffe2bc" intensity={2.4 * on} distance={7} decay={1.6} /> : null}
    </group>
  );
};

// ================================================================ LED strip (violet, round the ceiling)
const LedStrip: React.FC<{ on?: number; lights?: boolean; color?: string }> = ({ on = 1, lights = true, color = BED26.led }) => {
  const m = useMemo(() => ({ led: glow(color, 3.2 * on), band: std("#2a2a30", 0.5) }), [color, on]);
  const y = H - 0.07;
  const runs: { p: V3; s: V3 }[] = [
    { p: [0, y, Z0 + 0.012], s: [X1 - X0 - 0.04, 0.012, 0.006] },
    { p: [X0 + 0.012, y, 0], s: [0.006, 0.012, Z1 - Z0 - 0.04] },
    { p: [X1 - 0.012, y, 0], s: [0.006, 0.012, Z1 - Z0 - 0.04] },
  ];
  return (
    <group>
      <NoInk>{runs.map((r, i) => <mesh key={i} material={m.led} position={r.p}><boxGeometry args={r.s} /></mesh>)}</NoInk>
      {lights && on > 0 ? (
        <>
          {[[-1.1, Z0 + 0.25], [0.9, Z0 + 0.25], [X1 - 0.25, 0.4], [X0 + 0.25, 0.3]].map(([x, z], i) => <pointLight key={i} position={[x, y - 0.1, z]} color={color} intensity={0.35 * on} distance={2.6} decay={2} />)}
        </>
      ) : null}
    </group>
  );
};

// ================================================================ desk, lamp, shelf
const Desk26: React.FC<{ lite: boolean }> = ({ lite }) => {
  const m = useMemo(() => ({ top: std("#1f2128", 0.35), leg: std("#14151a", 0.3, 0.6), mat: std("#2c2f38", 0.9), edge: std("#ff7a2a", 0.5), mouse: std("#1a1b20", 0.3), cup: std("#e8e4dc", 0.5), pen: std("#3a8ad8", 0.5), note: std("#ffe36a", 0.8), box: std("#ffffff", 0.7), boxB: std("#3ab0e8", 0.7), straw: std("#ff5a5a", 0.5), cactus: std("#4a8a4a", 0.8), pot: std("#d8724a", 0.7) }), []);
  const g = useMemo(() => ({ top: rbox(DESK.w, 0.035, DESK.d, 0.008, 2), mat: rbox(0.8, 0.004, 0.34, 0.01, 1), mouse: rbox(0.06, 0.03, 0.1, 0.025, 3) }), []);
  const { x, z, top } = DESK;
  return (
    <group>
      <mesh geometry={g.top} material={m.top} position={[x, top - 0.0175, z]} castShadow receiveShadow />
      {/* legs: two Z-frames of steel tube + a cross bar */}
      {[-1, 1].map((s) => (
        <group key={s} position={[x + s * (DESK.w / 2 - 0.08), 0, z]}>
          <mesh material={m.leg} position={[0, top / 2, 0.02]} rotation-x={0.18} castShadow><boxGeometry args={[0.05, top + 0.02, 0.05]} /></mesh>
          <mesh material={m.leg} position={[0, 0.02, 0]} castShadow><boxGeometry args={[0.06, 0.04, DESK.d - 0.04]} /></mesh>
          <mesh material={m.edge} position={[0, 0.045, DESK.d / 2 - 0.05]}><boxGeometry args={[0.062, 0.008, 0.04]} /></mesh>
        </group>
      ))}
      <mesh material={m.leg} position={[x, top - 0.12, z - 0.18]} castShadow><boxGeometry args={[DESK.w - 0.16, 0.04, 0.04]} /></mesh>
      {/* desk mat with an orange stitched edge, mouse */}
      <mesh geometry={g.mat} material={m.mat} position={[0.82, top + 0.002, z - 0.04]} receiveShadow />
      <mesh material={m.edge} position={[0.82, top + 0.0045, z - 0.04 + 0.168]}><boxGeometry args={[0.8, 0.001, 0.004]} /></mesh>
      <mesh geometry={g.mouse} material={m.mouse} position={[1.06, top + 0.016, z - 0.1]} rotation-y={0.2} castShadow />
      {lite ? null : (
        <>
          {/* pencil cup, sticky notes, a juice box, a little cactus, a notebook stack */}
          <group position={[0.46, top, z + 0.12]}>
            <mesh material={m.cup} position-y={0.05} castShadow><cylinderGeometry args={[0.035, 0.032, 0.1, 16]} /></mesh>
            {[0, 1, 2].map((i) => <mesh key={i} material={i === 1 ? m.edge : m.pen} position={[Math.sin(i * 2) * 0.012, 0.12, Math.cos(i * 2) * 0.012]} rotation={[0.15 * Math.sin(i * 3), 0, 0.2 * Math.cos(i * 2)]}><cylinderGeometry args={[0.004, 0.004, 0.14, 6]} /></mesh>)}
          </group>
          <mesh material={m.note} position={[0.55, top + 0.003, z + 0.2]} rotation-y={0.3}><boxGeometry args={[0.076, 0.006, 0.076]} /></mesh>
          <group position={[1.47, top, z + 0.2]} rotation-y={-0.5}>
            <mesh material={m.boxB} position-y={0.055} castShadow><boxGeometry args={[0.065, 0.11, 0.04]} /></mesh>
            <mesh material={m.straw} position={[0.015, 0.13, 0]} rotation-z={0.2}><cylinderGeometry args={[0.003, 0.003, 0.06, 6]} /></mesh>
          </group>
          <group position={[0.62, top, z - 0.2]}>
            <mesh material={m.pot} position-y={0.03} castShadow><cylinderGeometry args={[0.035, 0.028, 0.06, 14]} /></mesh>
            <mesh material={m.cactus} position-y={0.1} castShadow><capsuleGeometry args={[0.022, 0.06, 4, 10]} /></mesh>
          </group>
          <BookStack pos={[1.38, top, z - 0.12]} n={2} rotY={0.25} seed={41} size={[0.24, 0.18]} />
        </>
      )}
    </group>
  );
};
/** warm LED arch desk lamp (a visible source); its arm points left, away from Alpha's face */
const DeskLamp: React.FC<{ pos: V3; on?: number; light?: boolean }> = ({ pos, on = 1, light = true }) => {
  const m = useMemo(() => ({ b: std("#1c1d22", 0.3, 0.5), bar: glow("#ffd8a8", 4 * on) }), [on]);
  return (
    <group position={pos} rotation-y={2.74}>
      <mesh material={m.b} position-y={0.008} castShadow><cylinderGeometry args={[0.06, 0.065, 0.016, 24]} /></mesh>
      <mesh material={m.b} position={[0, 0.2, 0]} rotation-z={0.12} castShadow><cylinderGeometry args={[0.008, 0.008, 0.4, 8]} /></mesh>
      <mesh material={m.b} position={[0.1, 0.4, 0]} rotation-z={Math.PI / 2 - 0.25} castShadow><cylinderGeometry args={[0.008, 0.008, 0.24, 8]} /></mesh>
      <mesh material={m.b} position={[0.2, 0.42, 0]} castShadow><boxGeometry args={[0.2, 0.022, 0.05]} /></mesh>
      <NoInk><mesh material={m.bar} position={[0.2, 0.408, 0]}><boxGeometry args={[0.17, 0.004, 0.03]} /></mesh></NoInk>
      {light && on > 0 ? <pointLight position={[0.2, 0.36, 0]} color="#ffc98a" intensity={0.9 * on} distance={2.2} decay={2} castShadow={false} /> : null}
    </group>
  );
};
const Shelf: React.FC<{ lite: boolean }> = ({ lite }) => {
  const m = useMemo(() => ({ s: std("#f0eef2", 0.5), cup: metal("#d8b04a", 0.3), fig: std("#3ad6c2", 0.6), fig2: std("#ff5a8a", 0.6), cube: glow("#7aa8ff", 1.2) }), []);
  const y = 1.42, z = Z0 + 0.12;
  return (
    <group>
      <mesh material={m.s} position={[0.95, y, z]} castShadow receiveShadow><boxGeometry args={[1.2, 0.025, 0.22]} /></mesh>
      <BookRow pos={[0.4, y + 0.0125, z]} len={0.42} seed={61} depth={0.16} h={0.22} />
      {/* trophy, two vinyl figures, a glowing cube */}
      <group position={[0.98, y + 0.0125, z]}>
        <mesh material={m.cup} position-y={0.02} castShadow><boxGeometry args={[0.06, 0.04, 0.06]} /></mesh>
        <mesh material={m.cup} position-y={0.09} castShadow><cylinderGeometry args={[0.04, 0.012, 0.1, 16]} /></mesh>
      </group>
      {lite ? null : (
        <>
          <mesh material={m.fig} position={[1.18, y + 0.07, z]} castShadow><capsuleGeometry args={[0.03, 0.06, 4, 10]} /></mesh>
          <mesh material={m.fig2} position={[1.28, y + 0.06, z + 0.02]} castShadow><capsuleGeometry args={[0.026, 0.05, 4, 10]} /></mesh>
          <NoInk><mesh material={m.cube} position={[1.45, y + 0.05, z]}><boxGeometry args={[0.07, 0.07, 0.07]} /></mesh></NoInk>
        </>
      )}
    </group>
  );
};
const Poster: React.FC<{ map: THREE.Texture; pos: V3; rotY?: number; w?: number; tilt?: number }> = ({ map, pos, rotY = 0, w = 0.42, tilt = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), [map]);
  return <mesh material={m} position={pos} rotation={[0, rotY, tilt]} receiveShadow><planeGeometry args={[w, w * 1.405]} /></mesh>;
};

// ================================================================ gaming chair
export const GamingChair: React.FC<{ pos: V3; rotY?: number; color?: string; accent?: string }> = ({ pos, rotY = 0, color = "#1e1f24", accent = "#ff7a2a" }) => {
  const lea = useCloth("brown_leather", color, 1, 1, { normalScale: 0.5 });
  const g = useMemo(() => ({
    seat: rbox(0.5, 0.09, 0.5, 0.04, 3), bolster: rbox(0.07, 0.07, 0.48, 0.03, 3), back: rbox(0.5, 0.78, 0.1, 0.045, 3), wing: rbox(0.07, 0.6, 0.12, 0.03, 3),
    head: rbox(0.26, 0.12, 0.08, 0.04, 3), lumbar: rbox(0.3, 0.12, 0.07, 0.035, 3), stripe: rbox(0.06, 0.7, 0.012, 0.005, 1),
    spoke: rbox(0.34, 0.035, 0.05, 0.012, 2), caster: new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12).rotateZ(Math.PI / 2), arm: rbox(0.06, 0.03, 0.26, 0.012, 2),
  }), []);
  const m = useMemo(() => ({ base: std("#16171b", 0.35, 0.4), gas: metal("#a0a4ac", 0.3), acc: std(accent, 0.55), arm: std("#202126", 0.6) }), [accent]);
  if (!lea) return null;
  const sy = 0.46;
  return (
    <group position={pos} rotation-y={rotY}>
      {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return (
        <group key={i} rotation-y={a}>
          <mesh geometry={g.spoke} material={m.base} position={[0.17, 0.07, 0]} rotation-z={0.08} castShadow />
          <mesh geometry={g.caster} material={m.base} position={[0.33, 0.028, 0]} rotation-y={Math.PI / 2} castShadow />
        </group>); })}
      <mesh material={m.gas} position-y={0.24} castShadow><cylinderGeometry args={[0.025, 0.03, 0.3, 12]} /></mesh>
      <mesh material={m.base} position-y={0.4} castShadow><boxGeometry args={[0.24, 0.04, 0.24]} /></mesh>
      <mesh geometry={g.seat} material={lea} position={[0, sy, 0]} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.bolster} material={lea} position={[s * 0.23, sy + 0.05, 0]} castShadow />)}
      {[-1, 1].map((s) => <mesh key={`a${s}`} material={m.arm} position={[s * 0.3, sy + 0.1, 0.0]} castShadow><boxGeometry args={[0.03, 0.2, 0.04]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`p${s}`} geometry={g.arm} material={m.arm} position={[s * 0.3, sy + 0.21, 0.02]} castShadow />)}
      <group position={[0, sy + 0.04, -0.24]} rotation-x={-0.14}>
        <mesh geometry={g.back} material={lea} position-y={0.42} castShadow receiveShadow />
        {[-1, 1].map((s) => <mesh key={s} geometry={g.wing} material={lea} position={[s * 0.25, 0.36, 0.04]} rotation-y={-s * 0.25} castShadow />)}
        {[-1, 1].map((s) => <mesh key={`s${s}`} geometry={g.stripe} material={m.acc} position={[s * 0.17, 0.42, 0.052]} />)}
        <mesh geometry={g.head} material={m.acc} position={[0, 0.7, 0.07]} castShadow />
        <mesh geometry={g.lumbar} material={m.acc} position={[0, 0.16, 0.07]} castShadow />
      </group>
    </group>
  );
};

// ================================================================ bed
function duvetGeo(L: number, Wd: number, drop: number, seed = 2) {
  // along x (foot at -x), the near side (+z) and the foot drop to the floor side; soft folds
  const g = new THREE.PlaneGeometry(L + drop * 1.1, Wd + drop * 1.1, 56, 40);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const hl = L / 2, hw = Wd / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) - drop * 0.55, z = p.getZ(i) + drop * 0.55;
    let y = 0.025 * Math.sin(x * 7 + seed) * Math.sin(z * 6 + seed * 2) + 0.015 * Math.sin(x * 13 + z * 3);
    if (x < -hl) { const d = -hl - x; x = -hl - 0.06 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2); y = Math.min(y, 0) - d; }
    if (z > hw) { const d = z - hw; z = hw + 0.06 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2); y = Math.min(y, 0) - d; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
const Bed26: React.FC<{ lite: boolean }> = ({ lite }) => {
  const head = useCloth("velour_velvet", "#5a6276", 1.2, 1, { normalScale: 0.6 });
  const duvet = useCloth("waffle_pique_cotton", "#34466e", 8, 6, { normalScale: 0.5 });
  const hood = useCloth("waffle_pique_cotton", "#ff8a3d", 2, 2, { normalScale: 0.6 });
  const b = BED26.bed, L = b.x1 - b.x0, Wd = b.z1 - b.z0, xc = (b.x0 + b.x1) / 2, zc = (b.z0 + b.z1) / 2;
  const g = useMemo(() => ({
    base: rbox(L, 0.26, Wd + 0.04, 0.02, 2), mattress: rbox(L - 0.04, 0.2, Wd - 0.02, 0.05, 3), headB: rbox(0.08, 0.95, Wd + 0.08, 0.03, 3),
    duvet: duvetGeo(L - 0.42, Wd, 0.3), pillow: (() => { const r = rbox(0.42, 0.12, 0.6, 0.06, 4); const ps = r.attributes.position as THREE.BufferAttribute; for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i); ps.setY(i, ps.getY(i) * (1 - 0.3 * (x / 0.21) ** 2 - 0.25 * (z / 0.3) ** 2)); } r.computeVertexNormals(); return r; })(),
    hoodie: rbox(0.36, 0.06, 0.3, 0.03, 3),
  }), [L, Wd]);
  const m = useMemo(() => ({ frame: std("#2a2c34", 0.6), sheet: std("#e9ecf2", 0.85), pillow: std("#f4f5f8", 0.8), ctrl: std("#22242a", 0.4) }), []);
  if (!head || !duvet || !hood) return null;
  duvet.side = THREE.DoubleSide;
  return (
    <group>
      <mesh geometry={g.base} material={m.frame} position={[xc, 0.13, zc]} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position={[xc, 0.36, zc]} castShadow receiveShadow />
      <mesh geometry={g.headB} material={head} position={[X1 - 0.04, 0.6, zc]} castShadow receiveShadow />
      <mesh geometry={g.duvet} material={duvet} position={[xc - 0.2, b.top - 0.012, zc]} castShadow receiveShadow />
      <mesh geometry={g.pillow} material={m.pillow} position={[BED26.pillow[0], BED26.pillow[1] - 0.01, BED26.pillow[2]]} rotation-z={0.3} castShadow receiveShadow />
      {lite ? null : (
        <>
          <mesh geometry={g.hoodie} material={hood} position={[b.x0 + 0.3, b.top + 0.02, zc + 0.22]} rotation={[0, 0.4, 0.05]} castShadow />
          <mesh material={m.ctrl} position={[b.x0 + 0.55, b.top + 0.02, zc - 0.3]} rotation-y={0.6} castShadow><boxGeometry args={[0.15, 0.03, 0.09]} /></mesh>
        </>
      )}
    </group>
  );
};

// ================================================================ the left half: cubby under the window, dresser + TV, beanbag, rug, floor clutter
const LeftSide: React.FC<{ lite: boolean }> = ({ lite }) => {
  const teddy = useCloth("curly_teddy_natural", "#8e94a8", 3, 2.4, { normalScale: 1.1 });
  const m = useMemo(() => ({
    cub: std("#f2f0ec", 0.5), bins: ["#ff8a3d", "#3ab0e8", "#2a2c34", "#8ae04a", "#ff8a3d", "#3ab0e8"].map((c) => std(c, 0.85)),
    dresser: std("#e8e4dc", 0.5), knob: metal("#2a2a2e", 0.3), tv: std("#0c0d10", 0.15, 0.3), bez: std("#16171b", 0.4), cons: std("#f2f2f4", 0.3),
    shoe: std("#f4f4f6", 0.6), sole: std("#ff5a3a", 0.6), ball: std("#e2692a", 0.75), deck: std("#3a2a5a", 0.6), wheel: std("#8ae04a", 0.5),
  }), []);
  if (!teddy) return null;
  return (
    <group>
      {/* rug */}
      <mesh material={teddy} rotation-x={-Math.PI / 2} position={[-0.45, 0.004, 0.25]} receiveShadow><planeGeometry args={[2.1, 1.5]} /></mesh>
      {/* cubby organiser under the window: 3 x 2 fabric bins */}
      <group position={[-0.8, 0, Z0 + 0.18]}>
        <mesh material={m.cub} position-y={0.31} castShadow receiveShadow><boxGeometry args={[1.0, 0.62, 0.34]} /></mesh>
        {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={m.bins[i]} position={[-0.32 + (i % 3) * 0.32, 0.17 + Math.floor(i / 3) * 0.29, 0.155]} castShadow><boxGeometry args={[0.28, 0.25, 0.04]} /></mesh>)}
        <BookStack pos={[0.25, 0.62, 0]} n={3} rotY={0.2} seed={77} size={[0.22, 0.17]} />
      </group>
      {/* dresser on the left wall, a flat TV (off) + a console */}
      <group position={[X0 + 0.24, 0, 0.05]} rotation-y={Math.PI / 2}>
        <mesh material={m.dresser} position-y={0.36} castShadow receiveShadow><boxGeometry args={[1.0, 0.72, 0.45]} /></mesh>
        {[0.16, 0.38, 0.58].map((y, i) => <mesh key={i} material={m.knob} position={[0, y, 0.23]}><boxGeometry args={[0.18, 0.015, 0.015]} /></mesh>)}
        <mesh material={m.bez} position={[0, 0.72 + 0.03, -0.02]} castShadow><boxGeometry args={[0.3, 0.06, 0.18]} /></mesh>
        <mesh material={m.bez} position={[0, 0.72 + 0.32, -0.05]} castShadow><boxGeometry args={[0.92, 0.54, 0.04]} /></mesh>
        <mesh material={m.tv} position={[0, 0.72 + 0.32, -0.029]}><planeGeometry args={[0.89, 0.51]} /></mesh>
        <mesh material={m.cons} position={[0.34, 0.72 + 0.03, 0.08]} castShadow><boxGeometry args={[0.2, 0.06, 0.16]} /></mesh>
      </group>
      {lite ? null : (
        <>
          <Beanbag pos={[-1.05, 0, 0.85]} rotY={0.6} color="#5a3a8a" seed={4} />
          {/* sneakers kicked off, a basketball, a skateboard, a backpack at the desk */}
          {[[-0.25, 1.05, 0.4], [-0.08, 1.12, -0.3]].map(([x, z, r], i) => (
            <group key={i} position={[x, 0, z]} rotation-y={r}>
              <mesh material={m.shoe} position-y={0.04} castShadow><boxGeometry args={[0.11, 0.07, 0.28]} /></mesh>
              <mesh material={m.sole} position-y={0.008}><boxGeometry args={[0.115, 0.016, 0.29]} /></mesh>
            </group>
          ))}
          <mesh material={m.ball} position={[-1.45, 0.12, 1.25]} castShadow><sphereGeometry args={[0.12, 24, 16]} /></mesh>
          <group position={[-1.6, 0.05, -0.75]} rotation={[0, 0.2, 1.35]}>
            <mesh material={m.deck} castShadow><boxGeometry args={[0.2, 0.015, 0.78]} /></mesh>
            {[-0.28, 0.28].map((z) => [-0.07, 0.07].map((x) => <mesh key={`${x}${z}`} material={m.wheel} position={[x, -0.03, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.026, 0.026, 0.03, 12]} /></mesh>))}
          </group>
          <Backpack pos={[0.22, 0, -0.4]} rot={[0, 0.9, 0.08]} color="#2f5fb3" scale={0.85} seed={7} />
        </>
      )}
    </group>
  );
};

// ================================================================ the room
export type Bedroom26Props = {
  lite?: boolean; rig?: boolean; rigOverrides?: RigProps; front?: boolean; ceiling?: boolean; led?: number;
  laptop?: boolean; screen?: Screen26; t?: number; opts?: ScreenOpts;
  printer?: boolean; f?: number; job?: { start: number; per: number; pages: number } | null; stack?: number;
  chairOut?: number; chair?: boolean; lamp?: number; light?: number; spill?: number;
};
export const Bedroom26: React.FC<Bedroom26Props> = ({ lite = false, rig, rigOverrides, front, ceiling = true, led = 1, laptop = true, screen = "doc", t = 0, opts, printer = true, f = 0, job = null, stack = 0, chairOut = 1, chair = true, lamp = 1, light = 1, spill = 1 }) => {
  const withRig = rig ?? !lite, withFront = front ?? !lite;
  const c0 = BED26.chairIn, c1 = BED26.chairOut, u = Math.max(0, Math.min(1, chairOut));
  const cp: V3 = [c0.pos[0] + (c1.pos[0] - c0.pos[0]) * u, 0, c0.pos[2] + (c1.pos[2] - c0.pos[2]) * u];
  return (
    <group>
      {withRig ? <LookRig {...RIG26} {...rigOverrides} /> : null}
      {lite ? null : <Env26 intensity={0.4} />}
      <Shell front={withFront} ceiling={ceiling} lite={lite} ceilingOn={light} />
      <LedStrip on={led} lights={!lite} />
      <Desk26 lite={lite} />
      <DeskLamp pos={BED26.lamp} on={lamp} light={!lite} />
      <Shelf lite={lite} />
      <Poster map={posterRacer()} pos={[0.55, 1.92, Z0 + 0.004]} w={0.4} tilt={0.02} />
      <Poster map={posterHoops()} pos={[1.4, 1.95, Z0 + 0.004]} w={0.4} tilt={-0.025} />
      <Poster map={posterSlime()} pos={[X0 + 0.004, 1.6, -0.75]} rotY={Math.PI / 2} w={0.42} tilt={0.02} />
      {chair ? <GamingChair pos={cp} rotY={c0.rotY + (c1.rotY - c0.rotY) * u} /> : null}
      <Bed26 lite={lite} />
      <LeftSide lite={lite} />
      {laptop ? <Laptop26 {...BED26.laptop} screen={screen} t={t} opts={opts} sticker spill={lite ? 0 : spill} /> : null}
      {printer ? <Printer26 {...BED26.printer} f={f} job={job} stack={stack} /> : null}
      {lite ? null : <pointLight position={[-0.8, 1.5, Z0 + 0.35]} color="#5a6ab8" intensity={0.35} distance={2.6} decay={2} />}
    </group>
  );
};
export { FoamBall };
