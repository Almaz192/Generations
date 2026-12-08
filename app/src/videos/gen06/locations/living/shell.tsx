// Video 06 living room box (agent A): a copy of video 05's Shell62 / video 03's RoomShell idea (one box, re-dressed per
// era), centred on the origin, open front (+z) unless `front`. Walls per era (wallpaper / paneling / paint over the
// plaster scan), floor per era (oak boards / laminate / carpet), trims, crown, the back-wall window with the snowy
// street (eve: dark-blue night with lit houses; morning: daylight), a ceiling. Reflections: a tiny procedural room
// environment (PMREM) so ornaments and glass catch the tree / window / lamps.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { usePBR, useSceneState } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, paint } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import type { Era6 } from "../../eras";
import { ROOM, Tod } from "./layout";
import { streetView, wallpaper } from "./draw";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT, win: WIN } = ROOM;
const XC = (X0 + X1) / 2, ZC = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;

type Finish = { wallTint: string; floor: "oak" | "carpet" | "laminate"; floorTint: string; floorRep: number; trim: string; panes: [number, number]; wainscot?: string };
export const FIN6: Record<Era6, Finish> = {
  e62: { wallTint: "#ffffff", floor: "oak", floorTint: "#c89a6a", floorRep: 1.6, trim: "#f2ece0", panes: [2, 3] },
  e81: { wallTint: "#ffffff", floor: "carpet", floorTint: "#b08a4a", floorRep: 0.7, trim: "#6a4426", panes: [2, 2] },
  e98: { wallTint: "#ffffff", floor: "carpet", floorTint: "#d8c8a8", floorRep: 0.7, trim: "#f0e8d8", panes: [2, 2], wainscot: "#efe6d2" },
  e15: { wallTint: "#ffffff", floor: "laminate", floorTint: "#b4aca0", floorRep: 1.7, trim: "#f4f2ee", panes: [1, 1] },
  e26: { wallTint: "#ffffff", floor: "laminate", floorTint: "#e2c8a2", floorRep: 1.7, trim: "#f4efe6", panes: [1, 1] },
};

// ---------------------------------------------------------------- reflections
const envCache = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
function roomEnv(gl: THREE.WebGLRenderer, tod: Tod) {
  let m = envCache.get(gl);
  if (!m) { m = new Map(); envCache.set(gl, m); }
  const hit = m.get(tod);
  if (hit) return hit;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: new THREE.Color(tod === "eve" ? "#2a2018" : "#8a7a66"), side: THREE.BackSide }));
  box.position.set(XC, H / 2, ZC); s.add(box);
  const spots: { c: string; k: number; p: V3; s: V3 }[] = tod === "eve"
    ? [{ c: "#ffb060", k: 4, p: [1.4, 1.2, -1.7], s: [0.8, 1.6, 0.8] }, { c: "#ff9040", k: 3, p: [0, 0.4, -2.3], s: [0.8, 0.5, 0.1] }, { c: "#3a5a9a", k: 1.2, p: [2.25, 1.5, -2.38], s: [0.8, 1.2, 0.02] }, { c: "#ffc890", k: 3, p: [2.4, 1.0, 1.6], s: [0.3, 0.3, 0.3] }]
    : [{ c: "#f4f6ff", k: 5, p: [2.25, 1.5, -2.38], s: [0.8, 1.2, 0.02] }, { c: "#fff4e4", k: 1.6, p: [0, 2.4, 0], s: [3, 0.05, 3] }, { c: "#ffc070", k: 2, p: [1.4, 1.2, -1.7], s: [0.8, 1.6, 0.8] }];
  for (const sp of spots) { const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) })); q.position.set(...sp.p); s.add(q); }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  m.set(tod, t);
  return t;
}
const RoomEnv: React.FC<{ tod: Tod; intensity: number }> = ({ tod, intensity }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g06living|${tod}|${intensity}`, () => ({ environment: roomEnv(gl, tod), environmentIntensity: intensity }));
  return null;
};

/** the street seen through the window: a painted backdrop 2.6 m behind the back wall (+ a cool/daylight glow) */
const Outside: React.FC<{ tod: Tod; era: Era6 }> = ({ tod, era }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: streetView(tod, era), toneMapped: false, color: new THREE.Color(tod === "eve" ? 0.85 : 1.08, tod === "eve" ? 0.85 : 1.08, tod === "eve" ? 0.85 : 1.08) }), [tod, era]);
  const cx = (WIN.x0 + WIN.x1) / 2;
  return <NoInk><mesh material={mat} position={[cx - 0.3, 1.45, Z0 - 2.6]}><planeGeometry args={[5.2, 2.6]} /></mesh></NoInk>;
};

export type LivingShellProps = { era: Era6; tod: Tod; front?: boolean; env?: number; lite?: boolean };
export const LivingShell: React.FC<LivingShellProps> = ({ era, tod, front = false, env = 0.45, lite = false }) => {
  const fin = FIN6[era];
  const wallTex = wallpaper(era);
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: "#ffffff", normalScale: era === "e81" ? 0.25 : 0.4, repeat: [1, 1] }));
  const ceilM = usePBR(TX("plastered_wall_04", "arm", { color: "#f2ede2", repeat: [2, 2] }));
  const floorSet = fin.floor === "carpet" ? TX("curly_teddy_natural", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 1.2 })
    : fin.floor === "oak" ? TX("wood_floor", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 0.8 })
    : TX("laminate_floor_02", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 0.8 });
  const floorM = usePBR(floorSet);
  // the wall: the era paper as the colour map over the plaster's normal (one material per era)
  const wallEra = useMemo(() => {
    if (!wallM) return null;
    const m = wallM.clone();
    const t = wallTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.6, 1 / 0.6); t.needsUpdate = true;
    m.map = t; m.color.set(fin.wallTint); m.roughness = era === "e81" ? 0.6 : 0.9;
    return m;
  }, [wallM, wallTex, fin.wallTint, era]);
  const plain = useMemo(() => ({
    trim: paint(fin.trim, 0.45),
    glass: new THREE.MeshStandardMaterial({ color: "#c9d6e6", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }),
    plate: paint("#f4f1ea", 0.35),
    wains: paint(fin.wainscot ?? fin.trim, 0.55),
  }), [fin]);
  const geo = useMemo(() => {
    const b = new Build();
    const zb = Z0 - WT / 2;
    // wall pieces carry UVs in metres (tile 1): the paper texture repeats every 0.6 m via the map repeat
    const wb = (z: number, xa: number, xb: number, ya: number, yb: number) => b.box("wall", xb - xa, yb - ya, WT, [(xa + xb) / 2, (ya + yb) / 2, z], [0, 0, 0], 1);
    wb(zb, X0 - WT, WIN.x0, 0, H); wb(zb, WIN.x1, X1 + WT, 0, H);
    wb(zb, WIN.x0, WIN.x1, 0, WIN.y0); wb(zb, WIN.x0, WIN.x1, WIN.y1, H);
    if (front) wb(Z1 + WT / 2, X0 - WT, X1 + WT, 0, H);
    b.box("wall", WT, H, D + WT, [X0 - WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 1);
    b.box("wall", WT, H, D + WT, [X1 + WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 1);
    if (!lite) b.box("ceil", W + 0.24, 0.1, D + WT, [XC, H + 0.05, ZC - WT / 2], [0, 0, 0], 2);
    b.at([(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0], 0, () => addWindow(b, { w: WIN.x1 - WIN.x0, h: WIN.y1 - WIN.y0, depth: WT, stool: true, casing: 0.09, panes: fin.panes }));
    const bb = era === "e15" || era === "e26" ? 0.13 : 0.1, bt = 0.016, cr = 0.065;
    b.box("trim", bt, bb, D, [X0 + bt / 2, bb / 2, ZC]).box("trim", bt, bb, D, [X1 - bt / 2, bb / 2, ZC]);
    b.box("trim", W, bb, bt, [XC, bb / 2, Z0 + bt / 2]);
    if (front) b.box("trim", W, bb, bt, [XC, bb / 2, Z1 - bt / 2]);
    for (const [w, d, p] of [[cr, D, [X0 + cr / 2, H - cr / 2, ZC]], [cr, D, [X1 - cr / 2, H - cr / 2, ZC]], [W, cr, [XC, H - cr / 2, Z0 + cr / 2]]] as [number, number, V3][]) b.box("trim", w, cr, d, p);
    // 1998: a chair rail with a cream wainscot below (left + right walls and the back wall outside the fireplace)
    if (fin.wainscot) {
      b.box("wains", 0.012, 0.8, D, [X0 + 0.008, 0.4, ZC]).box("wains", 0.012, 0.8, D, [X1 - 0.008, 0.4, ZC]);
      b.box("wains", W, 0.8, 0.012, [XC, 0.4, Z0 + 0.008]);
      b.box("trim", 0.03, 0.05, D, [X0 + 0.015, 0.82, ZC]).box("trim", 0.03, 0.05, D, [X1 - 0.015, 0.82, ZC]).box("trim", W, 0.05, 0.03, [XC, 0.82, Z0 + 0.015]);
    }
    for (const p of [[X1 - 0.005, 0.32, -1.6], [X0 + 0.005, 0.32, 1.4], [X0 + 0.005, 0.32, -0.6]] as V3[]) b.box("plate", 0.01, 0.115, 0.072, p);
    return b.done();
  }, [front, era, lite, fin]);
  if (!wallEra || !ceilM || !floorM) return null;
  const mats: Record<string, THREE.Material> = { wall: wallEra, ceil: ceilM, ...plain };
  return (
    <group>
      {!lite ? <RoomEnv tod={tod} intensity={env} /> : null}
      <mesh rotation-x={-Math.PI / 2} position={[XC, 0, ZC]} material={floorM} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k]} castShadow={false} receiveShadow />))}
      <Outside tod={tod} era={era} />
    </group>
  );
};
