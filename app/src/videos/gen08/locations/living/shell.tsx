// Video 08 living room box (agent A): video 06's LivingShell (one box re-dressed per era: wallpaper / paneling / paint
// over the plaster scan, oak / carpet / laminate floor, trims, crown, a ceiling, a tiny PMREM room environment) with
// the back-wall window replaced by THE HALL DOORWAY (x DOOR.x0..x1): a cased opening into a narrow hall with a
// staircase rising to the right (+x), a banister + newel post, a stair runner, a framed picture and a hall light
// (a ceiling fixture you can see from the room).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { usePBR, useSceneState } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, paint } from "../../../gen01/locations/house/kit";
import { Frame } from "../../../gen03/locations/rooms/furniture";
import type { Era8 } from "../../eras";
import { DOOR, HALL, ROOM, STAIRS, Tod } from "./layout";
import { familySnap, hallPaper, wallpaper } from "./draw";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT } = ROOM;
const XC = (X0 + X1) / 2, ZC = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;

type Finish = { wallTint: string; floor: "oak" | "carpet" | "laminate"; floorTint: string; floorRep: number; trim: string; wainscot?: string; stair: string; runner: string };
export const FIN8: Record<Era8, Finish> = {
  e62: { wallTint: "#ffffff", floor: "oak", floorTint: "#c89a6a", floorRep: 1.6, trim: "#f2ece0", stair: "#8a5a34", runner: "#7a2e2a" },
  e86: { wallTint: "#ffffff", floor: "carpet", floorTint: "#b08a4a", floorRep: 0.7, trim: "#6a4426", stair: "#5a3820", runner: "#8a6a3a" },
  e02: { wallTint: "#ffffff", floor: "carpet", floorTint: "#d8c8a8", floorRep: 0.7, trim: "#f0e8d8", wainscot: "#efe6d2", stair: "#c08a52", runner: "#2e4a3a" },
  e17: { wallTint: "#ffffff", floor: "laminate", floorTint: "#b4aca0", floorRep: 1.7, trim: "#f4f2ee", stair: "#3a3430", runner: "#9a9a98" },
  e26: { wallTint: "#ffffff", floor: "laminate", floorTint: "#e2c8a2", floorRep: 1.7, trim: "#f4efe6", stair: "#c8a078", runner: "#d8cdb8" },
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
    ? [{ c: "#ff9040", k: 2.4, p: [0, 0.4, -2.3], s: [0.8, 0.5, 0.1] }, { c: "#ffc890", k: 3, p: [-2.4, 1.0, 1.6], s: [0.3, 0.3, 0.3] }, { c: "#ffe0b0", k: 2, p: [1.4, 1.2, -2.4], s: [0.8, 1.8, 0.05] }]
    : [{ c: "#f4f6ff", k: 4, p: [-2.75, 1.5, 0.2], s: [0.02, 1.2, 1.2] }, { c: "#fff4e4", k: 1.6, p: [0, 2.4, 0], s: [3, 0.05, 3] }, { c: "#fff0d8", k: 2, p: [1.4, 1.2, -2.4], s: [0.8, 1.8, 0.05] }];
  for (const sp of spots) { const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) })); q.position.set(...sp.p); s.add(q); }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  m.set(tod, t);
  return t;
}
const RoomEnv: React.FC<{ tod: Tod; intensity: number }> = ({ tod, intensity }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g08living|${tod}|${intensity}`, () => ({ environment: roomEnv(gl, tod), environmentIntensity: intensity }));
  return null;
};

// ---------------------------------------------------------------- the hall + stairs (behind the doorway)
const Hall: React.FC<{ era: Era8; tod: Tod; lite: boolean; light: number }> = ({ era, tod, lite, light }) => {
  const fin = FIN8[era];
  const paper = useMemo(() => { const t = hallPaper(era).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.6, 1 / 0.6); t.needsUpdate = true; return t; }, [era]);
  const m = useMemo(() => ({
    wall: paint("#ffffff", 0.9, { map: paper }), ceil: paint("#f2ede2", 0.9), floor: paint(fin.stair, 0.55),
    tread: paint(fin.stair, 0.5), riser: paint(fin.trim, 0.55), runner: paint(fin.runner, 0.95), rail: paint(fin.stair, 0.4), post: paint(fin.trim, 0.45), trim: paint(fin.trim, 0.45),
    fix: new THREE.MeshStandardMaterial({ color: "#fff6e4", emissive: "#ffe8c0", emissiveIntensity: 1.6 * light, roughness: 0.4 }),
  }), [paper, fin, light]);
  const geo = useMemo(() => {
    const b = new Build();
    const { x0, x1, z0, z1, h } = HALL, zc = (z0 + z1) / 2, d = z1 - z0;
    b.box("floor", x1 - x0, 0.02, d, [(x0 + x1) / 2, -0.01, zc]);
    b.box("wall", x1 - x0, h, WT, [(x0 + x1) / 2, h / 2, z0 - WT / 2], [0, 0, 0], 1);           // hall back wall
    b.box("wall", WT, h, d, [x0 - WT / 2, h / 2, zc], [0, 0, 0], 1);                             // left end
    b.box("wall", WT, h, d, [x1 + WT / 2, h / 2, zc], [0, 0, 0], 1);                             // right end
    if (!lite) b.box("ceil", x1 - x0 + 0.24, 0.1, d + 0.12, [(x0 + x1) / 2, h + 0.05, zc]);
    b.box("trim", x1 - x0, 0.1, 0.016, [(x0 + x1) / 2, 0.05, z0 + 0.008]);
    // the stairs: solid steps along +x against the back wall (treads + risers + a runner), a stringer + balusters on
    // the open (room) side, a rail and a newel post at the bottom
    const { x0: sx, run, rise, n, z0: sz0, z1: sz1 } = STAIRS, sw = sz1 - sz0, szc = (sz0 + sz1) / 2;
    for (let k = 0; k < n; k++) {
      const top = (k + 1) * rise, xa = sx + k * run;
      b.box("riser", run, top - 0.03, sw, [xa + run / 2, (top - 0.03) / 2, szc]);
      b.box("tread", run + 0.025, 0.03, sw + 0.03, [xa + run / 2 - 0.0125, top - 0.015, szc + 0.015]);
      b.box("runner", run - 0.02, 0.006, sw * 0.62, [xa + run / 2, top + 0.003, szc]);
      // balusters (2 per tread, 3 cm square: >= 2 px on screen from the room)
      for (const q of [0.28, 0.72]) b.box("post", 0.03, 0.82, 0.03, [xa + run * q, top + 0.41, sz1 - 0.04]);
    }
    // the hand rail along the pitch
    const L = Math.hypot(n * run, n * rise), ang = Math.atan2(rise, run);
    b.box("rail", L, 0.05, 0.06, [sx + (n * run) / 2, 0.86 + (n * rise) / 2 + rise * 0.5, sz1 - 0.04], [0, 0, ang]);
    // newel post at the bottom
    b.box("post", 0.09, 1.02, 0.09, [sx - 0.05, 0.51, sz1 - 0.04]).box("post", 0.12, 0.05, 0.12, [sx - 0.05, 1.04, sz1 - 0.04]);
    return b.done();
  }, [lite]);
  const mats: Record<string, THREE.Material> = { ...m };
  const fx: V3 = [1.25, HALL.h - 0.04, (HALL.z0 + HALL.z1) / 2];
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={k === "post" || k === "rail"} receiveShadow />)}
      {/* a family photo on the hall wall above the first steps */}
      <Frame pos={[1.55, 1.55, HALL.z0 + 0.004]} w={0.34} h={0.26} map={familySnap(era === "e62" ? 2 : 0)} frame={era === "e17" ? "#1e1e20" : "#6a4a2a"} mat={0.03} />
      {/* the hall light: a flush ceiling fixture (visible source) + its light */}
      <NoInk><mesh material={m.fix} position={fx}><sphereGeometry args={[0.13, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh></NoInk>
      <pointLight position={[fx[0], fx[1] - 0.3, fx[2]]} color={tod === "eve" ? "#ffd8a8" : "#fff2e0"} intensity={(tod === "eve" ? 1.4 : 1.1) * light} distance={0} decay={1.6} />
    </group>
  );
};

export type LivingShellProps = { era: Era8; tod: Tod; front?: boolean; env?: number; lite?: boolean; hallLight?: number };
export const LivingShell: React.FC<LivingShellProps> = ({ era, tod, front = false, env = 0.45, lite = false, hallLight = 1 }) => {
  const fin = FIN8[era];
  const wallTex = wallpaper(era);
  const ceilM = usePBR(TX("plastered_wall_04", "arm", { color: "#f2ede2", repeat: [2, 2] }));
  const floorSet = fin.floor === "carpet" ? TX("curly_teddy_natural", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 1.2 })
    : fin.floor === "oak" ? TX("wood_floor", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 0.8 })
    : TX("laminate_floor_02", "arm", { color: fin.floorTint, repeat: [W / fin.floorRep, D / fin.floorRep], normalScale: 0.8 });
  const floorM = usePBR(floorSet);
  // flat drawn wallpaper, NO photo-scan normal map (flicker rule: the plaster normal map sparkled under the key light)
  const wallEra = useMemo(() => {
    const t = wallTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.6, 1 / 0.6); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, color: fin.wallTint, roughness: era === "e86" ? 0.6 : 0.9, metalness: 0 });
  }, [wallTex, fin.wallTint, era]);
  const plain = useMemo(() => ({ trim: paint(fin.trim, 0.45), plate: paint("#f4f1ea", 0.35), wains: paint(fin.wainscot ?? fin.trim, 0.55) }), [fin]);
  const geo = useMemo(() => {
    const b = new Build();
    const zb = Z0 - WT / 2;
    const wb = (z: number, xa: number, xb: number, ya: number, yb: number) => b.box("wall", xb - xa, yb - ya, WT, [(xa + xb) / 2, (ya + yb) / 2, z], [0, 0, 0], 1);
    // back wall with the doorway
    wb(zb, X0 - WT, DOOR.x0, 0, H); wb(zb, DOOR.x1, X1 + WT, 0, H); wb(zb, DOOR.x0, DOOR.x1, DOOR.h, H);
    if (front) wb(Z1 + WT / 2, X0 - WT, X1 + WT, 0, H);
    b.box("wall", WT, H, D + WT, [X0 - WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 1);
    b.box("wall", WT, H, D + WT, [X1 + WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 1);
    if (!lite) b.box("ceil", W + 0.24, 0.1, D + WT, [XC, H + 0.05, ZC - WT / 2], [0, 0, 0], 2);
    // the door casing (room side): two legs + a head, 2 cm proud of the wall; the jamb lining inside the opening
    const cw = 0.085, cp = 0.02;
    for (const x of [DOOR.x0 - cw / 2, DOOR.x1 + cw / 2]) b.box("trim", cw, DOOR.h + cw, cp, [x, (DOOR.h + cw) / 2, Z0 + cp / 2]);
    b.box("trim", DOOR.x1 - DOOR.x0 + 2 * cw, cw, cp, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h + cw / 2, Z0 + cp / 2]);
    for (const x of [DOOR.x0 + 0.008, DOOR.x1 - 0.008]) b.box("trim", 0.016, DOOR.h, WT - 0.004, [x, DOOR.h / 2, zb]);
    b.box("trim", DOOR.x1 - DOOR.x0 - 0.032, 0.016, WT - 0.004, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h - 0.008, zb]);
    b.box("trim", DOOR.x1 - DOOR.x0, 0.012, WT + 0.03, [(DOOR.x0 + DOOR.x1) / 2, 0.006, zb]);      // the threshold
    // baseboards + crown
    const bb = era === "e17" || era === "e26" ? 0.13 : 0.1, bt = 0.016, cr = 0.065;
    b.box("trim", bt, bb, D, [X0 + bt / 2, bb / 2, ZC]).box("trim", bt, bb, D, [X1 - bt / 2, bb / 2, ZC]);
    b.box("trim", DOOR.x0 - cw - X0, bb, bt, [(X0 + DOOR.x0 - cw) / 2, bb / 2, Z0 + bt / 2]);
    b.box("trim", X1 - DOOR.x1 - cw, bb, bt, [(DOOR.x1 + cw + X1) / 2, bb / 2, Z0 + bt / 2]);
    if (front) b.box("trim", W, bb, bt, [XC, bb / 2, Z1 - bt / 2]);
    for (const [w, d, p] of [[cr, D, [X0 + cr / 2, H - cr / 2, ZC]], [cr, D, [X1 - cr / 2, H - cr / 2, ZC]], [W, cr, [XC, H - cr / 2, Z0 + cr / 2]]] as [number, number, V3][]) b.box("crown", w, cr, d, p);
    // 2002: a chair rail with a cream wainscot below (side walls + the back wall outside the doorway)
    if (fin.wainscot) {
      b.box("wains", 0.012, 0.8, D, [X0 + 0.008, 0.4, ZC]).box("wains", 0.012, 0.8, D, [X1 - 0.008, 0.4, ZC]);
      b.box("wains", DOOR.x0 - cw - X0, 0.8, 0.012, [(X0 + DOOR.x0 - cw) / 2, 0.4, Z0 + 0.008]);
      b.box("wains", X1 - DOOR.x1 - cw, 0.8, 0.012, [(DOOR.x1 + cw + X1) / 2, 0.4, Z0 + 0.008]);
      b.box("trim", 0.03, 0.05, D, [X0 + 0.015, 0.82, ZC]).box("trim", 0.03, 0.05, D, [X1 - 0.015, 0.82, ZC]);
      b.box("trim", DOOR.x0 - cw - X0, 0.05, 0.03, [(X0 + DOOR.x0 - cw) / 2, 0.82, Z0 + 0.015]);
      b.box("trim", X1 - DOOR.x1 - cw, 0.05, 0.03, [(DOOR.x1 + cw + X1) / 2, 0.82, Z0 + 0.015]);
    }
    for (const p of [[X1 - 0.005, 0.32, -1.6], [X0 + 0.005, 0.32, 1.4], [X0 + 0.005, 0.32, -0.6]] as V3[]) b.box("plate", 0.01, 0.115, 0.072, p);
    return b.done();
  }, [front, era, lite, fin]);
  if (!wallEra || !ceilM || !floorM) return null;
  const mats: Record<string, THREE.Material> = { wall: wallEra, ceil: ceilM, ...plain, crown: plain.trim };
  return (
    <group>
      {!lite ? <RoomEnv tod={tod} intensity={env} /> : null}
      <mesh rotation-x={-Math.PI / 2} position={[XC, 0, ZC]} material={floorM} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).filter(([k]) => k !== "crown").map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={false} receiveShadow />)}
      {/* the crown moulding: no ink line (its 6 cm lower edge crawled along the whole frame width in the flicker probe) */}
      <NoInk><mesh geometry={geo.crown} material={mats.crown} receiveShadow /></NoInk>
      <Hall era={era} tod={tod} lite={lite} light={hallLight} />
    </group>
  );
};
