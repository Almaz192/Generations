// Video 08 (agent B): HER front door, 1962 — a real hinged door in the hero house of the street copy (street62/Street.tsx,
// `doorHole`): the red leaf swings inward on its right-hand hinge, a small lit hall waits behind it (floor + runner, coat
// rack, stair, framed picture, a table lamp). Hero lot frame = world (the front wall is the plane z = 0, the street is +z).
// Everything is built at creation (useMemo); the leaf angle comes from `open` (0..1) during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { BR, paintTex } from "../../../gen01/paint";
import { HERO_PAL, HERO_SPEC } from "./street/layout";
import { DOOR_W, DOOR_H } from "./street/house";
import { NoInk } from "./street/kit";
import type { V3 } from "./street/kit";

export const F = HERO_SPEC.floor;
const HINGE: V3 = [DOOR_W / 2, F, -0.045];     // right-hand jamb (seen from the street), the leaf swings INTO the hall
const LEAF_T = 0.05;
const PAL = HERO_PAL.e62;

/** where things are on the porch (soles; world metres) */
export const PORCH = {
  doorway: [0.02, F, 0.0] as V3,        // her dad's soles in the open doorway (the threshold)
  hall: [0.0, F, -0.7] as V3,           // where he waits behind the closed door
  knock: [-0.62, F, 0.42] as V3,        // the boy at the door (fist on the leaf, his profile facing right)
  steps: [0, F, 2.45] as V3,            // top step edge
  walk: [-0.12, 0.03, 4.3] as V3,       // the front walk below the steps
};

const std = (color: string, rough = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });

/** the hinged leaf; open 0 = closed, 1 = swung ~100 degrees into the hall */
export const HeroDoor62: React.FC<{ open: number }> = ({ open }) => {
  const mats = useMemo(() => ({
    red: std(PAL.door, 0.38), cream: std("#efe3c8", 0.6), trim: std(PAL.trim, 0.55),
    glass: new THREE.MeshStandardMaterial({ color: "#3a4650", roughness: 0.05, metalness: 0.7, envMapIntensity: 1.4 }),
    brass: new THREE.MeshStandardMaterial({ color: "#c9a35a", roughness: 0.3, metalness: 1 }),
  }), []);
  const angle = THREE.MathUtils.degToRad(100) * open;
  const W = DOOR_W - 0.01, cx = -W / 2, y0 = DOOR_H / 2;
  // BoxGeometry material order: +x, -x, +y, -y, +z (outer face = red), -z (hall side = cream)
  const leafMats = [mats.cream, mats.red, mats.red, mats.red, mats.red, mats.cream];
  return (
    <group position={HINGE} rotation={[0, -angle, 0]}>
      <mesh position={[cx, y0, 0]} material={leafMats} castShadow receiveShadow><boxGeometry args={[W, DOOR_H, LEAF_T]} /></mesh>
      {/* raised panels (outer face, 1.2 cm proud) + the same in cream on the hall side */}
      {([-1, 1] as const).flatMap((sx) => ([0.35, 0.85] as const).map((py, j) => (
        <mesh key={`po${sx}${j}`} position={[cx + sx * 0.21, py + 0.05 + (j ? 0.0 : 0.0), LEAF_T / 2 + 0.006]} material={mats.red} castShadow>
          <boxGeometry args={[0.3, j ? 0.42 : 0.5, 0.012]} />
        </mesh>
      )))}
      {([-1, 1] as const).flatMap((sx) => ([0.35, 0.85] as const).map((py, j) => (
        <mesh key={`pi${sx}${j}`} position={[cx + sx * 0.21, py + 0.05, -LEAF_T / 2 - 0.006]} material={mats.cream}>
          <boxGeometry args={[0.3, j ? 0.42 : 0.5, 0.012]} />
        </mesh>
      )))}
      {/* the little window (dark glass + white cross) and the brass knob on the free edge */}
      <mesh position={[cx, 1.62, LEAF_T / 2 + 0.004]} material={mats.glass}><boxGeometry args={[0.6, 0.48, 0.008]} /></mesh>
      <mesh position={[cx, 1.62, LEAF_T / 2 + 0.012]} material={mats.trim}><boxGeometry args={[0.62, 0.025, 0.012]} /></mesh>
      <mesh position={[cx, 1.62, LEAF_T / 2 + 0.012]} material={mats.trim}><boxGeometry args={[0.025, 0.5, 0.012]} /></mesh>
      <mesh position={[cx, 1.36, LEAF_T / 2 + 0.008]} material={mats.red}><boxGeometry args={[0.68, 0.04, 0.02]} /></mesh>
      <mesh position={[cx, 1.88, LEAF_T / 2 + 0.008]} material={mats.red}><boxGeometry args={[0.68, 0.04, 0.02]} /></mesh>
      {([1, -1] as const).map((s) => (
        <mesh key={`k${s}`} position={[-W + 0.1, 0.98, s * (LEAF_T / 2 + 0.032)]} material={mats.brass}><sphereGeometry args={[0.035, 14, 10]} /></mesh>
      ))}
      {([1, -1] as const).map((s) => (
        <mesh key={`kp${s}`} position={[-W + 0.1, 0.98, s * (LEAF_T / 2 + 0.006)]} material={mats.brass}><boxGeometry args={[0.05, 0.14, 0.012]} /></mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- the hall behind the door
const HALL = { x0: -0.9, x1: 0.9, z0: -0.21, z1: -2.8, h: 2.75 };
const backTex = () => paintTex("g08-hall62-back", 360, 640, (g) => {
  const W = 360, H = 640;
  g.fillStyle = "#e6cf9c"; g.fillRect(0, 0, W, H);
  // faint wallpaper stripes
  for (let i = 0; i < 12; i++) BR.stroke(g, [[i * 32 + 12, 0], [i * 32 + 14, H]], { w: 7, seed: 40 + i, color: "#dcc48c" });
  // framed picture (a sailboat, painted)
  const fx = 105, fy = 90, fw = 150, fh = 120;
  BR.fill(g, BR.wobble([[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]], 1.5, 3, true), "#6b4a30");
  BR.fill(g, BR.wobble([[fx + 10, fy + 10], [fx + fw - 10, fy + 10], [fx + fw - 10, fy + fh - 10], [fx + 10, fy + fh - 10]], 1.2, 4, true), "#a9cfd8");
  BR.fill(g, BR.wobble([[fx + 10, fy + 78], [fx + fw - 10, fy + 70], [fx + fw - 10, fy + fh - 10], [fx + 10, fy + fh - 10]], 1.2, 5, true), "#4f86a8");
  BR.fill(g, BR.wobble([[fx + 70, fy + 28], [fx + 100, fy + 74], [fx + 52, fy + 74]], 1, 6, true), "#f6f3ea");
  BR.stroke(g, [[fx + 40, fy + 80], [fx + 112, fy + 80]], { w: 5, seed: 7, color: "#7a4a30" });
  BR.outline(g, BR.wobble([[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]], 1.5, 3, true), { w: 3, seed: 8, color: "#3a2a24", k: 0.2 });
  // hall table + lamp
  BR.fill(g, BR.wobble([[70, 400], [290, 400], [290, 420], [70, 420]], 1.2, 9, true), "#6b4a30");
  BR.fill(g, BR.wobble([[84, 420], [98, 420], [98, 560], [84, 560]], 1.2, 10, true), "#5a3a24");
  BR.fill(g, BR.wobble([[262, 420], [276, 420], [276, 560], [262, 560]], 1.2, 11, true), "#5a3a24");
  BR.fill(g, BR.wobble([[150, 340], [210, 340], [200, 400], [160, 400]], 1.2, 12, true), "#ffe9b0");
  BR.fill(g, BR.wobble([[172, 400], [188, 400], [188, 410], [172, 410]], 1, 13, true), "#7a4a30");
  BR.outline(g, BR.wobble([[150, 340], [210, 340], [200, 400], [160, 400]], 1.2, 12, true), { w: 3, seed: 14, color: "#7a5a30", k: 0.2 });
  // baseboard
  BR.fill(g, BR.wobble([[0, 600], [W, 600], [W, H], [0, H]], 1.2, 15, true), "#f1ead8");
});
const coatTex = () => paintTex("g08-hall62-coat", 260, 640, (g) => {
  g.fillStyle = "#e6cf9c"; g.fillRect(0, 0, 260, 640);
  BR.fill(g, BR.wobble([[20, 170], [240, 170], [240, 200], [20, 200]], 1.2, 21, true), "#6b4a30");       // the board
  for (const x of [60, 130, 200]) BR.fill(g, BR.wobble([[x - 6, 200], [x + 6, 200], [x + 4, 232], [x - 4, 232]], 1, x, true), "#c9a35a");
  BR.fill(g, BR.wobble([[40, 232], [92, 236], [100, 470], [34, 470]], 2, 22, true), "#4a5a7a");            // coat
  BR.outline(g, BR.wobble([[40, 232], [92, 236], [100, 470], [34, 470]], 2, 22, true), { w: 3, seed: 23, color: "#2a2a30", k: 0.2 });
  BR.fill(g, BR.wobble([[112, 214], [150, 210], [158, 226], [108, 228]], 1.5, 24, true), "#8a7a5a");        // hat
  BR.fill(g, BR.wobble([[0, 600], [260, 600], [260, 640], [0, 640]], 1.2, 25, true), "#f1ead8");
});

/** the lit hall (floor, runner, three walls, ceiling, stair) — warm lamp inside; the leaf swings into it */
export const Hall62: React.FC<{ light?: number }> = ({ light = 1 }) => {
  const m = useMemo(() => {
    const back = new THREE.MeshStandardMaterial({ map: backTex(), roughness: 0.9, emissive: "#ffd9a0", emissiveMap: backTex(), emissiveIntensity: 0.55 });
    const coat = new THREE.MeshStandardMaterial({ map: coatTex(), roughness: 0.9, emissive: "#ffd9a0", emissiveMap: coatTex(), emissiveIntensity: 0.5 });
    return {
      back, coat,
      wall: std("#e2c690", 0.9, { emissive: "#d9a860", emissiveIntensity: 0.34 }), floor: std("#6a4a30", 0.7, { emissive: "#3a2410", emissiveIntensity: 0.3 }),
      runner: std("#a8433a", 0.9, { emissive: "#5a1e18", emissiveIntensity: 0.3 }), ceil: std("#efe3c8", 0.9, { emissive: "#c8a870", emissiveIntensity: 0.25 }),
      stair: std("#7a5638", 0.7, { emissive: "#3a2410", emissiveIntensity: 0.25 }), rail: std("#5a3a24", 0.6),
    };
  }, []);
  const { x0, x1, z0, z1, h } = HALL, w = x1 - x0, d = z0 - z1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const stairs = [0, 1, 2, 3, 4].map((k) => ({ top: F + 0.19 * (k + 1), z: -1.55 - 0.28 * k }));
  return (
    <NoInk>
      {/* floor (6 mm above the brick sill so nothing fights), runner, ceiling, side walls, back wall */}
      <mesh position={[cx, F + 0.006, cz]} material={m.floor} receiveShadow><boxGeometry args={[w, 0.012, d]} /></mesh>
      <mesh position={[-0.12, F + 0.018, cz]} material={m.runner} receiveShadow><boxGeometry args={[0.62, 0.012, d - 0.1]} /></mesh>
      <mesh position={[cx, F + h, cz]} material={m.ceil}><boxGeometry args={[w, 0.05, d]} /></mesh>
      <mesh position={[x0 - 0.025, F + h / 2, cz]} material={m.wall} receiveShadow><boxGeometry args={[0.05, h, d]} /></mesh>
      <mesh position={[x1 + 0.025, F + h / 2, cz]} material={m.wall} receiveShadow><boxGeometry args={[0.05, h, d]} /></mesh>
      <mesh position={[cx, F + h / 2, z1 - 0.025]} material={m.wall} receiveShadow><boxGeometry args={[w + 0.1, h, 0.05]} /></mesh>
      {/* painted back wall (stripes, picture, table + lamp) and the coat wall, 1 cm proud */}
      <mesh position={[cx, F + 1.6, z1 + 0.01]} material={m.back}><planeGeometry args={[1.62, 2.88]} /></mesh>
      <mesh position={[x0 + 0.012, F + 1.4, -1.55]} rotation={[0, Math.PI / 2, 0]} material={m.coat}><planeGeometry args={[1.0, 2.46]} /></mesh>
      {/* the stair along the right wall behind the open leaf (5 steps) */}
      {stairs.map((s, k) => (
        <mesh key={k} position={[0.62, (F + s.top) / 2 + 0.0, s.z]} material={m.stair} castShadow receiveShadow><boxGeometry args={[0.52, s.top - F, 0.28]} /></mesh>
      ))}
      <pointLight position={[0.0, F + 2.3, -1.2]} color="#ffcf90" intensity={5.5 * light} decay={2} distance={0} />
    </NoInk>
  );
};

