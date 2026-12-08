// L5 HOUSE EXTERIOR: "Finally buy a house." A two-storey American front-gable house with a full-width porch on a sunny
// suburban morning: painted lap siding, dark shingle roof, white trim, red door, brick foundation and steps, lawn, a
// concrete path, picket fence with the gate open, a mailbox, a SOLD yard sign (brush-drawn), boxwood shrubs, a tree.
// World layout (metres, y up, the house faces +z toward the street):
//   front wall z = 0, x = -4.2 .. 4.2  ·  first floor / porch deck y = 0.6  ·  eaves y = 6.0  ·  ridge y = 8.8
//   porch z = 0 .. 2.45, two steps to z = 3.05  ·  path x = -0.6 .. 0.6 down to the fence (z = 7.2, gate open)
//   sidewalk z = 7.4 .. 8.9  ·  curb z = 10.1, street beyond  ·  driveway x = 5 .. 8
//   the Millennial stands on the path at HOUSE.mill, the SOLD sign hangs at HOUSE.sign just left of the path
// Realistic CC0 textures (ambientCG WoodSiding008 / RoofingTiles013A, Poly Haven red_brick_03 / brushed_concrete,
// Grass004), HDRI suburban_garden; the house is procedural (merged into one mesh per material).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { HDRI, usePBR } from "../../../engine/assets";
import { LookRig, RigProps } from "../../../engine/rig";
import { crane, dolly } from "../../../engine/camera";
import type { CamKey, V3 } from "../../../engine/camera";
import type { Dof } from "../../../engine/Stage";
import { Build, Model, NoInk, SkyDome, TX, paint, prism } from "./house/kit";
import { addWindow } from "./house/window";
import { doormatTex, houseNumberTex, mailboxNumberTex, signBackTex, soldSignTex } from "./house/signs";

// ---------------------------------------------------------------- layout
const W2 = 4.2, DEPTH = 10, FLOOR = 0.6, EAVE = 6.0, RISE = 2.8, RIDGE = EAVE + RISE, OH = 0.45;
const PORCH_Z = 2.45, FENCE_Z = 7.2, CURB_Z = 10.1;

export const HOUSE = {
  mill: [0.15, 0.03, 4.1] as V3,        // Millennial's soles on the path, sunlit, steps and door behind him
  millPorch: [0.35, FLOOR, 1.3] as V3,  // alternative: on the porch in front of the door (porch shade: use gain ~0.85)
  door: [0, FLOOR, 0.03] as V3,         // bottom centre of the front door
  sign: [-0.7, 0.87, 4.86] as V3,      // centre of the SOLD panel (0.61 x 0.46 m, faces +z turned 0.3 rad toward +x)
  signPost: [-1.15, 0, 5.0] as V3,
  mailbox: [2.4, 0, 7.55] as V3,
  streetTree: [-3.3, 0, 9.6] as V3,
  gable: [0, 7.1, 0.1] as V3,           // attic window: the crane's first look point
  ridge: [0, RIDGE, 0.4] as V3,
  floorY: FLOOR, eaveY: EAVE, ridgeY: RIDGE, porchZ: PORCH_Z, fenceZ: FENCE_Z, pathY: 0.03,
};
/** recommended light: sun from the front-left, high (the porch roof shades the door, the path and him stay in sun) */
export const HOUSE_RIG: RigProps = { look: "day", sunWorld: [-0.5, 0.78, 0.6], target: [0, 0, 2.5], shadowSize: 13, keyI: 3.3, fillI: 0.75, ground: "#a49c8e" };

/** key camera "crane down from the roof line onto him": starts on the gable against the sky, descends and tilts down
 *  to a medium-wide frame of him with the keys, the SOLD sign at frame left, the fence in the foreground. */
export const HOUSE_CAMS = {
  craneDown(f0: number, dur = 48, creep = 0.22): CamKey[] {
    const f1 = f0 + dur, A: V3 = [0.3, 8.8, 11.8], C: V3 = [0.9, 3.4, 11.6], B: V3 = [0.7, 1.55, 9.2];
    const LA: V3 = [0, 7.3, 0], LB: V3 = [-0.1, 1.25, 4.1];
    return [
      { f: f0, pos: crane(A, C, B, f0, f1), look: dolly(LA, LB, f0, f1), fov: 44 },
      { f: f1, dur: 1, pos: B, look: LB, fov: 44, push: creep },
    ];
  },
  /** depth of field for craneDown: focus slides from the gable to him, light blur */
  dof(f0: number, dur = 48): Dof { return { blur: (f) => 3 + 5 * Math.min(1, Math.max(0, (f - f0) / dur)), focus: dolly([0, 7.3, 0], [0.15, 1.3, 4.1], f0, f0 + dur) }; },
  /** wide establishing frame (whole facade) */
  wide: { pos: [1.2, 2.2, 17.5] as V3, look: [0, 3.8, 0] as V3, fov: 40 },
  /** low hero frame: him with the keys up against the door and porch */
  low: { pos: [0.5, 0.75, 6.6] as V3, look: [0.05, 1.5, 4.0] as V3, fov: 40 },
};

const SIDING = 2.6, ROOFT = 2.2, BRICK = 1.0, CONC = 2.5;

// ---------------------------------------------------------------- materials
type Mats = NonNullable<ReturnType<typeof useHouseMatsRaw>>;
function useHouseMatsRaw() {
  const siding = usePBR(TX("woodsiding008", "paint", { color: "#b9c8cf", roughnessValue: 0.85, normalScale: 1.2 }));
  const deck = usePBR(TX("woodsiding008", "paint", { color: "#8e949a", roughnessValue: 0.8, normalScale: 0.8 }));
  const roof = usePBR(TX("roofingtiles013a", "rough", { color: "#8a8784", normalScale: 1.3 }));
  const brick = usePBR(TX("red_brick_03", "arm"));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  useMemo(() => conc?.color.setRGB(1.7, 1.66, 1.6), [conc]);   // the scan is dark: lift it to sunlit poured concrete
  const grass = usePBR(TX("grass004", "rough", { repeat: [60 / 1.6, 30.2 / 1.6], color: "#c9d6a8" }));
  const asphalt = usePBR(TX("asphalt_04", "arm", { repeat: [60 / 4, 20 / 4] }));
  const plain = useMemo(() => ({
    trim: paint("#f1eee6", 0.55, { envMapIntensity: 0.55 }),   // less green lawn bounce in the porch shade
    door: paint("#9b2a22", 0.38),
    shutter: paint("#34424c", 0.5),
    glass: new THREE.MeshStandardMaterial({ color: "#6f8191", roughness: 0.04, metalness: 0.55, envMapIntensity: 1.3 }),
    brass: new THREE.MeshStandardMaterial({ color: "#c9a35a", roughness: 0.3, metalness: 1 }),
    black: paint("#1e1f22", 0.45, { metalness: 0.3 }),
    mailbox: new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.38, metalness: 0.65 }),
    flag: paint("#c8261e", 0.45),
    lamp: new THREE.MeshStandardMaterial({ color: "#fff3d6", roughness: 0.2, emissive: new THREE.Color("#ffe2a8"), emissiveIntensity: 0.25 }),
    ceiling: paint("#bfe0e4", 0.8),   // "haint blue" porch ceiling
  }), []);
  if (!siding || !deck || !roof || !brick || !conc || !grass || !asphalt) return null;
  return { siding, deck, roof, brick, conc, grass, asphalt, ...plain };
}

// ---------------------------------------------------------------- the house
const HouseBody: React.FC<{ m: Mats }> = ({ m }) => {
  const geo = useMemo(() => {
    const b = new Build();
    // walls, foundation, gables
    b.box("siding", W2 * 2, EAVE - FLOOR, DEPTH, [0, (FLOOR + EAVE) / 2, -DEPTH / 2], [0, 0, 0], SIDING);
    b.box("brick", W2 * 2 + 0.1, FLOOR, DEPTH + 0.1, [0, FLOOR / 2, -DEPTH / 2], [0, 0, 0], BRICK);
    const tri: [number, number][] = [[-W2, 0], [W2, 0], [0, RISE]];
    b.add("siding", prism(tri, 0.3, SIDING), [0, EAVE, 0]);
    b.add("siding", prism(tri, 0.3, SIDING), [0, EAVE, -DEPTH + 0.3]);
    // roof: two slabs from the ridge past the eaves, shingle rows along the eave (z)
    const a = Math.atan2(RISE, W2), hyp = Math.hypot(W2, RISE), t = 0.16, s0 = -0.14, s1 = hyp + OH, L = s1 - s0, sc = (s0 + s1) / 2;
    const RZ0 = 0.42, RZ1 = -DEPTH - 0.42, RD = RZ0 - RZ1, RZC = (RZ0 + RZ1) / 2;
    for (const sd of [-1, 1]) {
      const cx = sd * (sc * Math.cos(a) + Math.sin(a) * t / 2), cy = RIDGE - sc * Math.sin(a) + Math.cos(a) * t / 2;
      b.box("roof", L, t, RD, [cx, cy, RZC], [0, 0, -sd * a], ROOFT, { swapY: true });
      // rake fascia boards (front and back) and a gutter along the eave
      for (const fz of [RZ0 + 0.02, RZ1 - 0.02]) {
        const fx = sd * (sc * Math.cos(a) + Math.sin(a) * (t / 2 - 0.06)), fy = RIDGE - sc * Math.sin(a) + Math.cos(a) * (t / 2 - 0.06);
        b.box("trim", L, t + 0.14, 0.05, [fx, fy, fz], [0, 0, -sd * a]);
      }
      const ex = sd * (s1 * Math.cos(a) + 0.04), ey = RIDGE - s1 * Math.sin(a) - 0.02;
      b.box("trim", 0.12, 0.13, RD + 0.06, [ex, ey, RZC]);
    }
    b.box("roof", 0.3, 0.12, RD + 0.02, [0, RIDGE + t / Math.cos(a) - 0.02, RZC], [0, 0, 0], ROOFT, { swapY: true });  // ridge cap
    // trim: corner boards, belly band, frieze under the gable
    for (const sx of [-1, 1]) b.box("trim", 0.15, EAVE - FLOOR, 0.15, [sx * (W2 - 0.06), (FLOOR + EAVE) / 2, -0.06 + 0.035]);
    b.box("trim", W2 * 2 + 0.06, 0.2, 0.06, [0, 3.7, 0.03]);
    b.box("trim", W2 * 2 + 0.12, 0.24, 0.08, [0, EAVE + 0.02, 0.04]);
    // chimney (brick) on the right slope
    b.box("brick", 0.95, 4.9, 0.75, [2.55, 5.0 + 2.45, -6.2], [0, 0, 0], BRICK);
    b.box("trim", 1.1, 0.12, 0.9, [2.55, 9.96, -6.2]);
    // windows: first floor beside the door, three upstairs, one in the gable
    for (const x of [-2.45, 2.45]) b.at([x, 2.22, 0], 0, () => addWindow(b, { w: 0.95, h: 1.55, shutters: true }));
    for (const x of [-2.4, 0, 2.4]) b.at([x, 4.75, 0], 0, () => addWindow(b, { w: 0.88, h: 1.38, shutters: x !== 0 }));
    b.at([0, 7.05, 0], 0, () => addWindow(b, { w: 0.78, h: 0.62, panes: [3, 1], sill: false }));
    // front door: casing, slab, panels, glass lite, knob, sconce, number
    const DH = 2.1, DW = 0.95, dy = FLOOR + DH / 2;
    b.box("trim", 0.14, DH + 0.14, 0.05, [-(DW / 2 + 0.07), dy + 0.07, 0.025]).box("trim", 0.14, DH + 0.14, 0.05, [DW / 2 + 0.07, dy + 0.07, 0.025]);
    b.box("trim", DW + 0.4, 0.2, 0.07, [0, FLOOR + DH + 0.2, 0.035]).box("trim", DW + 0.5, 0.04, 0.1, [0, FLOOR + DH + 0.31, 0.05]);
    b.box("door", DW, DH, 0.05, [0, dy, 0.02]);
    for (const px of [-0.21, 0.21]) for (const py of [0.3, 0.8]) b.box("door", 0.3, py < 0.5 ? 0.5 : 0.42, 0.02, [px, FLOOR + py + 0.05, 0.05]);
    b.box("glass", 0.6, 0.48, 0.012, [0, FLOOR + 1.62, 0.048]);
    b.box("trim", 0.62, 0.025, 0.02, [0, FLOOR + 1.62, 0.056]).box("trim", 0.025, 0.5, 0.02, [0, FLOOR + 1.62, 0.056]);
    b.box("door", 0.68, 0.04, 0.03, [0, FLOOR + 1.36, 0.05]).box("door", 0.68, 0.04, 0.03, [0, FLOOR + 1.88, 0.05]);
    b.box("brass", 0.05, 0.14, 0.012, [0.36, FLOOR + 0.98, 0.052]).box("brass", 0.05, 0.05, 0.05, [0.36, FLOOR + 0.98, 0.075]);
    b.box("black", 0.14, 0.04, 0.12, [0.82, FLOOR + 1.75 + 0.16, 0.06]).box("black", 0.16, 0.035, 0.14, [0.82, FLOOR + 1.75 - 0.15, 0.07]);
    b.box("lamp", 0.11, 0.26, 0.1, [0.82, FLOOR + 1.75, 0.07]);
    // ---- porch
    b.box("deck", W2 * 2 + 0.1, 0.12, PORCH_Z, [0, FLOOR - 0.06, PORCH_Z / 2], [0, 0, 0], SIDING, { swapY: true });
    b.box("brick", W2 * 2 + 0.1, FLOOR - 0.12, 0.1, [0, (FLOOR - 0.12) / 2, PORCH_Z - 0.06], [0, 0, 0], BRICK);
    for (const sx of [-1, 1]) b.box("brick", 0.1, FLOOR - 0.12, PORCH_Z, [sx * (W2 + 0.0), (FLOOR - 0.12) / 2, PORCH_Z / 2], [0, 0, 0], BRICK);
    // steps (brick)
    b.box("brick", 2.0, 0.4, 0.3, [0, 0.2, PORCH_Z + 0.15], [0, 0, 0], BRICK).box("brick", 2.0, 0.2, 0.3, [0, 0.1, PORCH_Z + 0.45], [0, 0, 0], BRICK);
    // columns, header, porch roof, fascia, ceiling
    const CZ = PORCH_Z - 0.15, CT = 2.86;
    for (const x of [-4.0, -1.25, 1.25, 4.0]) {
      b.box("trim", 0.19, CT - FLOOR - 0.12, 0.19, [x, (FLOOR + 0.06 + CT - 0.06) / 2, CZ]);
      b.box("trim", 0.27, 0.08, 0.27, [x, FLOOR + 0.04, CZ]).box("trim", 0.27, 0.08, 0.27, [x, CT - 0.04, CZ]);
    }
    b.box("trim", W2 * 2 - 0.1, 0.22, 0.22, [0, CT + 0.11, CZ]);
    const pr0 = 3.62, pr1 = 3.28, pz1 = PORCH_Z + 0.25, pb = Math.atan2(pr0 - pr1, pz1), pl = Math.hypot(pz1 + 0.05, pr0 - pr1);
    b.box("roof", W2 * 2 + 0.4, 0.1, pl, [0, (pr0 + pr1) / 2 + 0.02, pz1 / 2 - 0.02], [pb, 0, 0], ROOFT);
    b.box("trim", W2 * 2 + 0.42, 0.3, 0.07, [0, pr1 - 0.1, pz1 + 0.02]);
    for (const sx of [-1, 1]) b.box("trim", 0.06, 0.24, pz1, [sx * (W2 + 0.2), (pr0 + pr1) / 2 - 0.1, pz1 / 2], [pb, 0, 0]);
    b.box("ceiling", W2 * 2 + 0.3, 0.02, pz1, [0, CT + 0.24, pz1 / 2]);
    // railings between the columns and along the porch sides
    const rail = (x0: number, x1: number, z: number, alongZ = false) => {
      const len = Math.abs(x1 - x0), mid = (x0 + x1) / 2, at = (p: number, y: number): V3 => (alongZ ? [z, y, p] : [p, y, z]);
      const rot: V3 = alongZ ? [0, Math.PI / 2, 0] : [0, 0, 0];
      b.box("trim", len, 0.06, 0.1, at(mid, FLOOR + 0.9), rot).box("trim", len, 0.05, 0.07, at(mid, FLOOR + 0.12), rot);
      const n = Math.floor(len / 0.13);
      for (let i = 1; i < n; i++) b.box("trim", 0.042, 0.74, 0.042, at(Math.min(x0, x1) + (len * i) / n, FLOOR + 0.51));
    };
    rail(-3.9, -1.35, CZ); rail(1.35, 3.9, CZ);
    rail(0.15, CZ - 0.1, -4.0, true); rail(0.15, CZ - 0.1, 4.0, true);
    return b.done();
  }, []);
  const mats: Record<string, THREE.Material> = { siding: m.siding, roof: m.roof, brick: m.brick, deck: m.deck, trim: m.trim, door: m.door, shutter: m.shutter, glass: m.glass, brass: m.brass, black: m.black, lamp: m.lamp, ceiling: m.ceiling };
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "glass" && k !== "ceiling"} receiveShadow />)}
      <HouseDetails />
    </group>
  );
};

/** brush-drawn bits on the facade: house number, doormat */
const HouseDetails: React.FC = () => {
  const mats = useMemo(() => ({
    num: new THREE.MeshStandardMaterial({ map: houseNumberTex("142"), roughness: 0.5 }),
    mat: new THREE.MeshStandardMaterial({ map: doormatTex(), roughness: 1 }),
  }), []);
  return (
    <group>
      <mesh material={mats.num} position={[-0.86, FLOOR + 1.78, 0.012]} receiveShadow><planeGeometry args={[0.34, 0.128]} /></mesh>
      <mesh material={mats.mat} position={[0, FLOOR + 0.006, 0.42]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[0.85, 0.53]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- ground: lawn, path, sidewalk, street, driveway
const Ground: React.FC<{ m: Mats }> = ({ m }) => {
  const geo = useMemo(() => {
    const b = new Build();
    // path slabs (gaps = expansion joints), through the gate to the sidewalk
    const z0 = PORCH_Z + 0.6, z1 = 7.4, n = 4, sl = (z1 - z0) / n;
    for (let i = 0; i < n; i++) b.box("conc", 1.2, 0.04, sl - 0.014, [0, 0.01, z0 + sl * (i + 0.5)], [0, 0, 0], CONC);
    // sidewalk slabs 1.5 m
    for (let x = -24; x < 24; x += 1.5) b.box("conc", 1.486, 0.05, 1.5, [x + 0.75, 0.015, 8.15], [0, 0, 0], CONC);
    // driveway and curb
    b.box("conc", 3.0, 0.04, CURB_Z + 4, [6.5, 0.012, (CURB_Z - 4) / 2], [0, 0, 0], CONC);
    b.box("conc", 60, 0.18, 0.16, [0, -0.04, CURB_Z + 0.08], [0, 0, 0], CONC);
    return b.done();
  }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, (CURB_Z - 20) / 2]} material={m.grass} receiveShadow><planeGeometry args={[60, CURB_Z + 20]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.12, CURB_Z + 10]} material={m.asphalt} receiveShadow><planeGeometry args={[60, 20]} /></mesh>
      <mesh geometry={geo.conc} material={m.conc} receiveShadow castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- picket fence with an open gate
const pick = (() => { const w = 0.085, h = 0.95; return prism([[-w / 2, 0], [w / 2, 0], [w / 2, h - 0.07], [0, h], [-w / 2, h - 0.07]], 0.022, 1); })();
const Fence: React.FC<{ m: Mats }> = ({ m }) => {
  const geo = useMemo(() => {
    const b = new Build(), Z = FENCE_Z;
    const run = (x0: number, x1: number) => {
      const len = x1 - x0, n = Math.round(len / 0.145);
      for (let i = 0; i <= n; i++) b.add("trim", pick, [x0 + (len * i) / n, 0.04, Z + 0.011]);
      b.box("trim", len, 0.07, 0.035, [(x0 + x1) / 2, 0.24, Z - 0.03]).box("trim", len, 0.07, 0.035, [(x0 + x1) / 2, 0.74, Z - 0.03]);
      for (let x = x0; x <= x1 + 0.01; x += Math.max(0.01, len / Math.max(1, Math.round(len / 2.4)))) {
        b.box("trim", 0.1, 1.05, 0.1, [x, 0.525, Z - 0.09]).box("trim", 0.13, 0.04, 0.13, [x, 1.07, Z - 0.09]);
      }
    };
    run(-16, -0.7); run(0.7, 4.85); run(8.15, 16);
    // gate: hinged on the right post, swung open into the yard
    b.at([0.7, 0, Z], -1.5, () => {
      for (let i = 0; i < 8; i++) b.add("trim", pick, [-0.08 - i * 0.16, 0.08, 0.011]);
      b.box("trim", 1.28, 0.07, 0.035, [-0.64, 0.26, -0.03]).box("trim", 1.28, 0.07, 0.035, [-0.64, 0.76, -0.03]);
      b.box("trim", 1.3, 0.06, 0.03, [-0.64, 0.51, -0.03], [0, 0, 0.4]);
    });
    return b.done();
  }, []);
  return <mesh geometry={geo.trim} material={m.trim} castShadow receiveShadow />;
};

// ---------------------------------------------------------------- mailbox (US style, on a post)
const Mailbox: React.FC<{ m: Mats }> = ({ m }) => {
  const geo = useMemo(() => {
    const b = new Build();
    const top = new THREE.CylinderGeometry(0.095, 0.095, 0.5, 20, 1, false, 0, Math.PI);
    b.box("trim", 0.1, 1.06, 0.1, [0, 0.53, 0]).box("trim", 0.28, 0.05, 0.56, [0, 1.06, 0.05]);
    b.box("mailbox", 0.19, 0.12, 0.5, [0, 1.145, 0.05]);
    b.add("mailbox", top, [0, 1.205, 0.05], [Math.PI / 2, Math.PI / 2, 0]);
    b.add("mailbox", new THREE.CylinderGeometry(0.097, 0.097, 0.012, 20, 1, false, 0, Math.PI), [0, 1.205, 0.302], [Math.PI / 2, Math.PI / 2, 0]);
    b.box("mailbox", 0.194, 0.122, 0.012, [0, 1.145, 0.302]);
    b.box("flag", 0.012, 0.22, 0.03, [0.105, 1.27, -0.05]).box("flag", 0.012, 0.08, 0.12, [0.105, 1.34, -0.0]);
    return b.done();
  }, []);
  const num = useMemo(() => new THREE.MeshStandardMaterial({ map: mailboxNumberTex("142"), transparent: true, roughness: 0.4, depthWrite: false }), []);
  const P = HOUSE.mailbox;
  return (
    <group position={P} rotation-y={-0.1}>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={(m as unknown as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}
      <NoInk><mesh material={num} position={[0.0985, 1.16, 0.06]} rotation-y={Math.PI / 2}><planeGeometry args={[0.3, 0.15]} /></mesh></NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- SOLD yard sign
const YardSign: React.FC<{ m: Mats }> = ({ m }) => {
  const panel = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: "#e9e3d6", roughness: 0.6 });
    const front = new THREE.MeshStandardMaterial({ map: soldSignTex(), roughness: 0.55 });
    const back = new THREE.MeshStandardMaterial({ map: signBackTex(), roughness: 0.6 });
    return { geo: new THREE.BoxGeometry(0.61, 0.46, 0.014), mats: [side, side, side, side, front, back] };
  }, []);
  const geo = useMemo(() => new Build()
    .box("trim", 0.085, 1.32, 0.085, [0, 0.66, 0]).box("trim", 0.9, 0.075, 0.075, [0.4, 1.2, 0])
    .box("black", 0.012, 0.07, 0.012, [0.24, 1.135, 0]).box("black", 0.012, 0.07, 0.012, [0.7, 1.135, 0]).done(), []);
  return (
    <group position={HOUSE.signPost} rotation-y={0.3}>
      <mesh geometry={geo.trim} material={m.trim} castShadow receiveShadow />
      <mesh geometry={geo.black} material={m.black} castShadow />
      <mesh geometry={panel.geo} material={panel.mats} position={[0.47, 0.87, 0]} rotation-z={0.012} castShadow receiveShadow />
    </group>
  );
};

// ---------------------------------------------------------------- shrubs (boxwood balls) and trees
const hash3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  let r = 0;
  for (let i = 0; i < 8; i++) {
    const dx = i & 1, dy = (i >> 1) & 1, dz = (i >> 2) & 1;
    r += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
  }
  return r * 2 - 1;
};
/** lumpy shrub: displaced icosphere, flat bottom; one geometry per seed */
function shrubGeo(seed: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 12);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = 0.13 * vnoise(v.x * 2.2 + seed, v.y * 2.2, v.z * 2.2) + 0.07 * vnoise(v.x * 5 + seed * 3, v.y * 5, v.z * 5) + 0.03 * vnoise(v.x * 11, v.y * 11 + seed, v.z * 11);
    v.multiplyScalar(1 + n);
    if (v.y < -0.45) v.y = -0.45 + (v.y + 0.45) * 0.15;
    p.setXYZ(i, v.x, v.y, v.z);
    uv[i * 2] = (Math.atan2(v.z, v.x) / Math.PI + 1) * 1.6; uv[i * 2 + 1] = (v.y + 1) * 1.1;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const Shrubs: React.FC = () => {
  const leaf = usePBR(TX("grass004", "rough", { repeat: [1, 1], color: "#6f8f55", normalScale: 2.2 }));
  const geos = useMemo(() => [1, 2, 3].map(shrubGeo), []);
  const list: { p: V3; s: V3; g: number }[] = [
    { p: [-3.45, 0.32, PORCH_Z + 0.45], s: [0.5, 0.42, 0.45], g: 0 },
    { p: [-2.45, 0.3, PORCH_Z + 0.42], s: [0.46, 0.4, 0.42], g: 1 },
    { p: [-1.55, 0.26, PORCH_Z + 0.4], s: [0.36, 0.34, 0.36], g: 2 },
    { p: [1.55, 0.26, PORCH_Z + 0.4], s: [0.37, 0.35, 0.36], g: 0 },
    { p: [2.45, 0.3, PORCH_Z + 0.42], s: [0.47, 0.41, 0.42], g: 2 },
    { p: [3.45, 0.32, PORCH_Z + 0.45], s: [0.5, 0.43, 0.45], g: 1 },
    { p: [-4.9, 0.36, 0.9], s: [0.6, 0.5, 0.55], g: 1 },
    { p: [4.75, 0.36, 0.6], s: [0.55, 0.48, 0.52], g: 0 },
  ];
  if (!leaf) return null;
  return <group>{list.map((s, i) => <mesh key={i} geometry={geos[s.g]} material={leaf} position={s.p} scale={s.s} rotation-y={i * 1.3} castShadow receiveShadow />)}</group>;
};

/** a street tree in the planting strip (frames the crane on the left) and one on the lawn */
const Trees: React.FC = () => (
  <group>
    <Model path="models/tree_small/tree_small.glb" pos={HOUSE.streetTree} rotY={0.5} scale={1.3} />
    <Model path="models/tree_small/tree_small.glb" pos={[-6.4, 0, 2.2]} rotY={2.2} scale={1.45} />
  </group>
);

// ---------------------------------------------------------------- the location
export type HouseExteriorProps = {
  rig?: boolean;        // include the recommended LookRig (HOUSE_RIG); pass false to light it yourself
  hdri?: boolean;       // suburban_garden environment light (default true)
  rigOverrides?: RigProps;
};
export const HouseExterior: React.FC<HouseExteriorProps> = ({ rig = true, hdri = true, rigOverrides }) => {
  const m = useHouseMatsRaw();
  return (
    <group>
      {rig ? <LookRig {...HOUSE_RIG} {...rigOverrides} /> : null}
      {hdri ? <HDRI path="hdri/suburban_garden_1k.hdr" intensity={0.36} rotation={40} /> : null}
      <SkyDome top="#6aa3da" horizon="#e1ebf1" />
      {m ? (
        <>
          <Ground m={m} />
          <HouseBody m={m} />
          <Fence m={m} />
          <Mailbox m={m} />
          <YardSign m={m} />
        </>
      ) : null}
      <Shrubs />
      <Trees />
    </group>
  );
};
