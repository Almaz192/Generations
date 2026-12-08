// Video 04, shot 4: a small-town barbershop, 1968. One room (x -3.2 .. 3.2, z -3.0 street window wall .. 2.6 mirror
// wall, ceiling 3.1): black-and-cream checker floor, cream wainscot under mint walls, a long mirror over a wood
// counter with a marble top and two sinks (jars of blue disinfectant with combs, tonic bottles, talc, a shaving mug,
// clippers, scissors on a towel, a table radio), two classic barber chairs (chrome + porcelain base, red tufted vinyl,
// footrest, headrest, pump lever), a row of waiting chairs with a magazine table, a hat rack with a fedora, a gumball
// machine, a price board / 1968 calendar / haircut chart / wall clock, two globe pendants, hair on the floor. Through
// the plate-glass window (gold "BARBER SHOP" lettering, read backwards from inside): a striped barber pole turning on
// the sidewalk, the street with a parked 1960s sedan and storefronts across. Sun streams in through the window.
// Chairs face the mirror (+z); the usual camera stands at the counter looking back into the shop (-z).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR, useSceneState } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import { Build, slab, rectPts, paint, std, glow, NoInk, NOINK_L, TX, V3, lathe, tube, useCloth, Car, CAR_COLORS, StreetSky, Trees, LightShaft, DustMotes, rng, paintTex, BR } from "./common";
import { Model } from "../../../gen03/locations/street/kit";
import { shopLettering, priceBoard, calendar68, stylesChart, magazine, poleStripes } from "./draw";
import { FloorHair, floorHairSpots } from "./tufts";

export const SHOP = {
  x0: -3.2, x1: 3.2, z0: -3.0, z1: 2.6, h: 3.1, wt: 0.2,
  win: { x0: -2.9, x1: 0.7, y0: 0.72, y1: 2.62, mull: -1.1 },
  door: { x0: 1.2, x1: 2.15, h: 2.62, head: 2.22 },
  counter: { z: 2.06, top: 0.92 },
  mirror: { y0: 1.15, y1: 2.32 },
  chairs: [[-0.95, 0, 0.6], [1.45, 0, 0.6]] as V3[],
  pole: [-1.95, 0, -3.75] as V3,
  waiting: [[-2.78, 0, -2.25], [-2.78, 0, -1.6], [-2.78, 0, -0.95]] as V3[],
};
/** the seat top of a barber chair (local) and the chair's footprint */
export const CHAIR = { seatY: 0.68, footZ: 0.5, footY: 0.2 };
const SX = SHOP;

// ---------------------------------------------------------------- reflections: a tiny environment of the room itself
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function shopEnv(gl: THREE.WebGLRenderer) {
  const hit = envCache.get(gl);
  if (hit) return hit;
  const s = new THREE.Scene(), W = SX.x1 - SX.x0, D = SX.z1 - SX.z0, cz = (SX.z0 + SX.z1) / 2;
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, SX.h, D), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c4d8ca"), side: THREE.BackSide }));
  box.position.set(0, SX.h / 2, cz); s.add(box);
  const add = (c: string, k: number, p: V3, sz: V3) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(...p); s.add(m); };
  add("#dfe8f0", 3.2, [(SX.win.x0 + SX.win.x1) / 2, 1.7, SX.z0 + 0.02], [3.6, 1.9, 0.02]);         // the bright window
  add("#f4ecd8", 1.3, [0, 0.55, cz], [W - 0.05, 1.1, D - 0.05]); add("#f6f2e8", 1.4, [0, SX.h - 0.02, cz], [W, 0.02, D]);                                    // wainscot band
  add("#8a8478", 1, [0, 0.01, cz], [W, 0.02, D]);                                                   // dark floor
  for (const c of SX.chairs) add("#fff0d0", 6, [c[0], 2.5, c[2]], [0.3, 0.3, 0.3]);
  for (const c of SX.chairs) add("#b3231e", 1.2, [c[0], 0.9, c[2]], [0.6, 0.7, 0.6]);
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  envCache.set(gl, t);
  return t;
}
const ShopEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.7 }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g04shop|${intensity}`, () => ({ environment: shopEnv(gl), environmentIntensity: intensity }));
  return null;
};

// ---------------------------------------------------------------- drawn textures local to the shop
const checker = () => {
  const t = paintTex("g04o-checker", 512, 512, (g) => {
    const r = BR.rng(8), n = 4, s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const dark = (i + j) % 2 === 1, base = dark ? 30 + r() * 14 : 226 + r() * 14;
      g.fillStyle = dark ? `rgb(${base},${base - 2},${base - 4})` : `rgb(${base},${base - 8},${base - 22})`;
      g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 10; k++) BR.dab(g, i * s + r() * s, j * s + r() * s, 4 + r() * 14, 2 + r() * 6, dark ? "rgba(255,255,255,0.03)" : "rgba(90,70,40,0.05)", i * 50 + j * 7 + k);
    }
    g.strokeStyle = "rgba(60,50,40,0.5)"; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { BR.stroke(g, [[i * s, 0], [i * s + 1, 512]], { w: 2, seed: i, color: "rgba(70,60,50,0.45)", taper: [0, 0] }); BR.stroke(g, [[0, i * s], [512, i * s + 1]], { w: 2, seed: i + 9, color: "rgba(70,60,50,0.45)", taper: [0, 0] }); }
    for (let k = 0; k < 18; k++) { const x = r() * 512, y = r() * 512; BR.stroke(g, [[x, y], [x + 30 + r() * 60, y + (r() - 0.5) * 20]], { w: 1.5, seed: 70 + k, color: "rgba(120,110,100,0.16)" }); }   // scuffs
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const pressedTin = () => {
  const t = paintTex("g04o-tin", 256, 256, (g) => {
    g.fillStyle = "#efeadc"; g.fillRect(0, 0, 256, 256);
    BR.outline(g, BR.wobble([[16, 16], [240, 16], [240, 240], [16, 240]], 1, 2, true), { w: 4, seed: 3, color: "rgba(150,140,120,0.45)", k: 0.2 });
    BR.outline(g, BR.blob(128, 128, 64, 64, { seed: 5, wob: 0.04 }), { w: 4, seed: 6, color: "rgba(150,140,120,0.4)", k: 0.2 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; BR.dab(g, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 7, 7, "rgba(160,150,130,0.35)", i + 10); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// ---------------------------------------------------------------- the barber chair (local: faces +z, origin on the floor under the seat)
let chairGeo: Record<string, THREE.BufferGeometry> | null = null;
function barberChairGeo() {
  if (chairGeo) return chairGeo;
  const b = new Build();
  const rb = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
  // porcelain base + chrome column and collar
  b.add("enamel", lathe([[0, 0], [0.33, 0], [0.34, 0.02], [0.3, 0.07], [0.12, 0.1], [0, 0.1]], 32));
  b.add("chrome", new THREE.CylinderGeometry(0.085, 0.095, 0.3, 24), [0, 0.24, 0]);
  b.add("chrome", new THREE.CylinderGeometry(0.15, 0.12, 0.05, 24), [0, 0.4, 0]);
  // seat apron + frame, cushion with buttons
  b.add("enamel", rb(0.56, 0.1, 0.52, 0.03), [0, 0.47, 0]);
  b.add("chrome", new THREE.BoxGeometry(0.58, 0.018, 0.54), [0, 0.525, 0]);
  b.add("red", rb(0.52, 0.14, 0.5, 0.05), [0, 0.6, 0.01]);
  for (const x of [-0.13, 0, 0.13]) for (const z of [-0.1, 0.1]) b.add("redDk", new THREE.SphereGeometry(0.012, 8, 6), [x, 0.672, z + 0.01]);
  // back (reclined 12 degrees), channel tufting, headrest on a chrome stem
  const back = (fn: () => void) => b.at([0, 0, -0.24], 0, fn);
  back(() => {
    const tilt = -0.21;
    b.add("enamel", rb(0.56, 0.7, 0.08, 0.03), [0, 1.0, -0.06], [tilt, 0, 0]);
    b.add("red", rb(0.5, 0.64, 0.1, 0.045), [0, 1.0, 0.0], [tilt, 0, 0]);
    for (const x of [-0.12, 0, 0.12]) b.add("redDk", new THREE.BoxGeometry(0.012, 0.52, 0.012), [x, 1.0, 0.052], [tilt, 0, 0]);
    b.add("chrome", new THREE.CylinderGeometry(0.014, 0.014, 0.26, 10), [0, 1.42, -0.12], [tilt, 0, 0]);
    b.add("red", rb(0.28, 0.13, 0.1, 0.04), [0, 1.55, -0.13], [tilt, 0, 0]);
    b.add("chrome", new THREE.BoxGeometry(0.3, 0.02, 0.12), [0, 1.48, -0.13], [tilt, 0, 0]);
  });
  // arms: chrome rails with red pads, front posts down to the seat frame
  for (const sx of [-1, 1]) {
    const x = sx * 0.31;
    b.add("chrome", tube([[x, 0.83, -0.25], [x, 0.84, 0.05], [x, 0.82, 0.24], [x, 0.55, 0.25]], 0.017, 20, 8));
    b.add("red", rb(0.085, 0.05, 0.42, 0.02), [x, 0.865, 0.0]);
    b.add("chrome", new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), [x, 0.68, -0.2]);
  }
  // footrest: chrome plate with ribs on two arms from the seat front
  for (const sx of [-1, 1]) b.add("chrome", tube([[sx * 0.18, 0.47, 0.24], [sx * 0.19, 0.33, 0.38], [sx * 0.2, CHAIR.footY, CHAIR.footZ]], 0.015, 12, 8));
  b.add("chrome", new THREE.BoxGeometry(0.44, 0.02, 0.26), [0, CHAIR.footY, CHAIR.footZ + 0.04], [0.18, 0, 0]);
  for (let i = 0; i < 5; i++) b.add("rubber", new THREE.BoxGeometry(0.4, 0.008, 0.012), [0, CHAIR.footY + 0.015 + i * 0.008, CHAIR.footZ - 0.06 + i * 0.045], [0.18, 0, 0]);
  // pump lever (right side) + a leather strop hanging from the left arm
  b.add("chrome", tube([[0.12, 0.3, 0.05], [0.3, 0.34, 0.12], [0.42, 0.4, 0.14]], 0.012, 10, 8));
  b.add("chrome", new THREE.SphereGeometry(0.025, 10, 8), [0.42, 0.4, 0.14]);
  b.add("strop", new THREE.BoxGeometry(0.008, 0.5, 0.06), [-0.33, 0.6, -0.05]);
  chairGeo = b.done();
  return chairGeo;
}
export const BarberChair: React.FC<{ pos: V3; rotY?: number; mats: Record<string, THREE.Material> }> = ({ pos, rotY = 0, mats }) => {
  const g = barberChairGeo();
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={mats[k] ?? mats.chrome} castShadow receiveShadow />)}</group>;
};

// ---------------------------------------------------------------- the barber pole on a sidewalk stand (stripes turn)
export const BarberPole: React.FC<{ pos: V3; turn?: number }> = ({ pos, turn = 0.025 }) => {
  const { f } = useStage();
  const m = useMemo(() => {
    const tex = poleStripes().clone(); tex.needsUpdate = true;
    return { stripe: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.18 }), glass: new THREE.MeshStandardMaterial({ color: "#e8f0f4", roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }), chrome: std("#dfe4e8", 0.12, 1), black: paint("#1a1a1c", 0.4, { metalness: 0.4 }) };
  }, []);
  (m.stripe.map as THREE.Texture).offset.set(0, (f * turn) % 1);
  return (
    <group position={pos}>
      <mesh material={m.black} position={[0, 0.03, 0]} castShadow><cylinderGeometry args={[0.2, 0.24, 0.06, 20]} /></mesh>
      <mesh material={m.black} position={[0, 0.6, 0]} castShadow><cylinderGeometry args={[0.035, 0.05, 1.14, 12]} /></mesh>
      <mesh material={m.chrome} position={[0, 1.2, 0]} castShadow><cylinderGeometry args={[0.13, 0.1, 0.1, 20]} /></mesh>
      <mesh material={m.stripe} position={[0, 1.66, 0]}><cylinderGeometry args={[0.085, 0.085, 0.82, 24, 1, true]} /></mesh>
      <NoInk><mesh material={m.glass} position={[0, 1.66, 0]}><cylinderGeometry args={[0.11, 0.11, 0.84, 24, 1, true]} /></mesh></NoInk>
      <mesh material={m.chrome} position={[0, 2.12, 0]} castShadow><cylinderGeometry args={[0.12, 0.13, 0.1, 20]} /></mesh>
      <mesh material={m.chrome} position={[0, 2.2, 0]}><sphereGeometry args={[0.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- counter clutter (local to the counter top, y = 0 on the top)
let clutterGeo: Record<string, THREE.BufferGeometry> | null = null;
function clutter() {
  if (clutterGeo) return clutterGeo;
  const b = new Build();
  // disinfectant jar with combs (one per chair) at x offset -0.35 from each chair
  for (const cx of SX.chairs.map((c) => c[0])) {
    b.at([cx - 0.42, 0, SX.counter.z + 0.16], 0, () => {
      b.add("jarGlass", new THREE.CylinderGeometry(0.075, 0.075, 0.3, 20, 1, true), [0, 0.15, 0]);
      b.add("chrome", new THREE.CylinderGeometry(0.08, 0.08, 0.025, 20), [0, 0.012, 0]);
      b.add("chrome", new THREE.CylinderGeometry(0.082, 0.082, 0.03, 20), [0, 0.31, 0]);
      b.add("blue", new THREE.CylinderGeometry(0.068, 0.068, 0.24, 20), [0, 0.14, 0]);
      for (let i = 0; i < 4; i++) b.add("comb", new THREE.BoxGeometry(0.02, 0.2, 0.004), [-0.03 + i * 0.02, 0.2, (i % 2) * 0.02 - 0.01], [0.15 * (i - 1.5) * 0.4, 0, 0.12 * (i - 1.5)]);
    });
    // tonic bottles, talc shaker, shaving mug + brush, towel with scissors and comb
    b.at([cx + 0.45, 0, SX.counter.z + 0.18], 0, () => {
      b.add("green", lathe([[0, 0], [0.04, 0], [0.045, 0.02], [0.045, 0.14], [0.02, 0.19], [0.014, 0.23], [0, 0.23]], 16), [0, 0, 0]);
      b.add("amber", lathe([[0, 0], [0.035, 0], [0.038, 0.12], [0.016, 0.17], [0.012, 0.2], [0, 0.2]], 16), [0.11, 0, 0.03]);
      b.add("white", new THREE.CylinderGeometry(0.035, 0.035, 0.16, 16), [0.2, 0.08, -0.02]);
      b.add("red", new THREE.CylinderGeometry(0.036, 0.03, 0.03, 16), [0.2, 0.175, -0.02]);
    });
    b.at([cx, 0, SX.counter.z + 0.12], 0, () => {
      b.add("towel", new RoundedBoxGeometry(0.34, 0.05, 0.24, 2, 0.02), [0, 0.025, 0.02]);
      b.add("chrome", tube([[-0.12, 0.055, 0.02], [0.05, 0.056, -0.02]], 0.006, 2, 6, false));
      b.add("chrome", tube([[-0.12, 0.057, -0.01], [0.05, 0.058, 0.04]], 0.006, 2, 6, false));
      b.add("chrome", new THREE.TorusGeometry(0.018, 0.005, 6, 12), [-0.14, 0.057, 0.03], [Math.PI / 2, 0, 0]);
      b.add("chrome", new THREE.TorusGeometry(0.018, 0.005, 6, 12), [-0.14, 0.058, -0.015], [Math.PI / 2, 0, 0]);
      b.add("comb", new THREE.BoxGeometry(0.16, 0.004, 0.025), [0.08, 0.054, 0.07], [0, 0.3, 0]);
    });
  }
  // shaving mug + brush, clippers with a cord, hand mirror, the table radio
  b.add("white", new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), [0.1, 0.05, SX.counter.z + 0.25]);
  b.add("wood", new THREE.CylinderGeometry(0.014, 0.016, 0.06, 10), [0.1, 0.12, SX.counter.z + 0.25]);
  b.add("towel", new THREE.SphereGeometry(0.025, 10, 8), [0.1, 0.165, SX.counter.z + 0.25]);
  b.add("chrome", new RoundedBoxGeometry(0.07, 0.045, 0.16, 2, 0.015), [-0.3, 0.023, SX.counter.z + 0.32], [0, 0.6, 0]);
  b.add("rubber", tube([[-0.34, 0.02, SX.counter.z + 0.4], [-0.45, 0.01, SX.counter.z + 0.45], [-0.5, -0.12, SX.counter.z - 0.02], [-0.48, -0.6, SX.counter.z - 0.06]], 0.006, 20, 6));
  b.add("chrome", new THREE.CylinderGeometry(0.07, 0.07, 0.012, 20), [2.55, 0.006, SX.counter.z + 0.3]);
  b.add("wood", new RoundedBoxGeometry(0.34, 0.22, 0.17, 2, 0.03), [2.35, 0.11, SX.counter.z + 0.32]);
  b.add("rubber", new THREE.BoxGeometry(0.2, 0.12, 0.004), [2.3, 0.12, SX.counter.z + 0.235]);
  b.add("white", new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14), [2.47, 0.12, SX.counter.z + 0.237], [Math.PI / 2, 0, 0]);
  clutterGeo = b.done();
  return clutterGeo;
}

// ---------------------------------------------------------------- the shell + furniture (static geometry)
let shellGeo: Record<string, THREE.BufferGeometry> | null = null;
function shell() {
  if (shellGeo) return shellGeo;
  const b = new Build(), { x0, x1, z0, z1, h, wt, win, door } = SX, W = x1 - x0, D = z1 - z0, cz = (z0 + z1) / 2;
  // front wall with the window + door openings, window frames, mullion, door leaf, transom
  b.add("wall", slab(rectPts(x0 - wt, 0, x1 + wt, h), [rectPts(win.x0, win.y0, win.x1, win.y1), rectPts(door.x0, 0, door.x1, door.h)], wt, 2), [0, 0, z0]);
  const fz = z0 - wt / 2;
  for (const [a, c] of [[win.x0, win.x1]] as [number, number][]) {
    b.box("alu", c - a, 0.05, wt * 0.6, [(a + c) / 2, win.y0 + 0.025, fz]).box("alu", c - a, 0.05, wt * 0.6, [(a + c) / 2, win.y1 - 0.025, fz]);
    b.box("alu", 0.05, win.y1 - win.y0, wt * 0.6, [a + 0.025, (win.y0 + win.y1) / 2, fz]).box("alu", 0.05, win.y1 - win.y0, wt * 0.6, [c - 0.025, (win.y0 + win.y1) / 2, fz]);
  }
  b.box("alu", 0.06, win.y1 - win.y0, wt * 0.6, [win.mull, (win.y0 + win.y1) / 2, fz]);
  b.box("glass", win.x1 - win.x0 - 0.06, win.y1 - win.y0 - 0.06, 0.01, [(win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, fz]);
  b.box("alu", door.x1 - door.x0, 0.06, wt * 0.6, [(door.x0 + door.x1) / 2, door.head, fz]);
  b.box("glass", door.x1 - door.x0 - 0.06, door.h - door.head - 0.08, 0.01, [(door.x0 + door.x1) / 2, (door.head + door.h) / 2, fz]);
  const dw = door.x1 - door.x0 - 0.02, dcx = (door.x0 + door.x1) / 2;
  b.box("alu", dw, 0.1, 0.045, [dcx, 0.05, fz]).box("alu", dw, 0.12, 0.045, [dcx, door.head - 0.07, fz]).box("alu", 0.1, door.head, 0.045, [door.x0 + 0.06, door.head / 2, fz]).box("alu", 0.1, door.head, 0.045, [door.x1 - 0.06, door.head / 2, fz]);
  b.box("alu", dw - 0.2, 0.22, 0.045, [dcx, 0.21, fz]);
  b.box("glass", dw - 0.2, door.head - 0.48, 0.01, [dcx, (door.head + 0.32) / 2 + 0.03, fz]);
  b.box("chrome", 0.5, 0.03, 0.03, [dcx, 1.05, fz + 0.06]);
  // venetian blind stack at the window head
  b.box("blind", win.x1 - win.x0 - 0.1, 0.14, 0.05, [(win.x0 + win.x1) / 2, win.y1 - 0.12, z0 + 0.04]);
  for (const x of [win.x0 + 0.5, win.x1 - 0.5]) b.add("blindCord", new THREE.CylinderGeometry(0.003, 0.003, 0.9, 4), [x, win.y1 - 0.6, z0 + 0.06]);
  // side walls, mirror wall, ceiling
  b.box("wall", wt, h, D + 2 * wt, [x0 - wt / 2, h / 2, cz], [0, 0, 0], 2).box("wall", wt, h, D + 2 * wt, [x1 + wt / 2, h / 2, cz], [0, 0, 0], 2);
  b.box("wall", W + 2 * wt, h, wt, [0, h / 2, z1 + wt / 2], [0, 0, 0], 2);
  // wainscot (cream panels, chair rail, baseboard) on the two side walls and under the window
  for (const sx of [-1, 1]) {
    const x = sx > 0 ? x1 - 0.01 : x0 + 0.01;
    b.box("wains", 0.02, 1.1, D, [x, 0.55, cz]);
    b.box("rail", 0.04, 0.05, D, [x - sx * 0.01, 1.12, cz]).box("base", 0.03, 0.14, D, [x - sx * 0.01, 0.07, cz]);
    for (let z = z0 + 0.4; z < z1 - 0.2; z += 0.6) b.box("rail", 0.01, 0.9, 0.02, [x - sx * 0.01, 0.55, z]);
  }
  b.box("wains", win.x1 - x0, win.y0, 0.02, [(x0 + win.x1) / 2, win.y0 / 2, z0 + 0.01]);
  b.box("rail", win.x1 - x0, 0.05, 0.04, [(x0 + win.x1) / 2, win.y0 - 0.01, z0 + 0.03]);
  b.box("wains", x1 - door.x1, 1.1, 0.02, [(door.x1 + x1) / 2, 0.55, z0 + 0.01]);
  b.box("rail", x1 - door.x1, 0.05, 0.04, [(door.x1 + x1) / 2, 1.12, z0 + 0.03]);
  // counter: cabinet, marble top, backsplash, mirror frame, sinks with faucets
  const c = SX.counter, cw = W - 0.5;
  b.box("cabinet", cw, c.top - 0.04, z1 - c.z, [0, (c.top - 0.04) / 2, (c.z + z1) / 2]);
  b.box("base", cw, 0.1, 0.02, [0, 0.05, c.z - 0.005]);
  for (let x = -cw / 2 + 0.55; x < cw / 2; x += 1.1) { b.box("cabinetDk", 0.01, c.top - 0.16, 0.01, [x, (c.top - 0.04) / 2, c.z - 0.003]); b.box("chrome", 0.12, 0.018, 0.02, [x - 0.2, c.top - 0.16, c.z - 0.012]); }
  b.box("marble", cw + 0.04, 0.04, z1 - c.z + 0.04, [0, c.top - 0.02, (c.z + z1) / 2 - 0.02]);
  b.box("splash", cw, SX.mirror.y0 - c.top, 0.02, [0, (c.top + SX.mirror.y0) / 2, z1 - 0.01]);
  for (const [x0m, x1m] of [[-2.75, 2.75]] as [number, number][]) {
    const my = SX.mirror;
    b.box("chrome", x1m - x0m + 0.06, 0.03, 0.03, [(x0m + x1m) / 2, my.y0 - 0.015, z1 - 0.02]).box("chrome", x1m - x0m + 0.06, 0.03, 0.03, [(x0m + x1m) / 2, my.y1 + 0.015, z1 - 0.02]);
    b.box("chrome", 0.03, my.y1 - my.y0, 0.03, [x0m - 0.015, (my.y0 + my.y1) / 2, z1 - 0.02]).box("chrome", 0.03, my.y1 - my.y0, 0.03, [x1m + 0.015, (my.y0 + my.y1) / 2, z1 - 0.02]);
    b.box("chrome", 0.025, my.y1 - my.y0, 0.025, [0.25, (my.y0 + my.y1) / 2, z1 - 0.02]);
  }
  for (const ch of SX.chairs) {
    b.add("porcelain", new RoundedBoxGeometry(0.46, 0.08, 0.36, 2, 0.03), [ch[0], c.top + 0.04, c.z + 0.26]);
    b.add("chrome", tube([[ch[0], c.top + 0.02, z1 - 0.06], [ch[0], c.top + 0.22, z1 - 0.08], [ch[0], c.top + 0.2, z1 - 0.2]], 0.012, 10, 8));
  }
  // waiting chairs (chrome frames, red vinyl seats + backs) joined by a floor bar
  for (const p of SX.waiting) {
    b.at(p, Math.PI / 2, () => {
      b.add("red", new RoundedBoxGeometry(0.44, 0.08, 0.42, 2, 0.03), [0, 0.45, 0]);
      b.add("red", new RoundedBoxGeometry(0.44, 0.3, 0.06, 2, 0.025), [0, 0.78, -0.2], [-0.1, 0, 0]);
      for (const sx of [-1, 1]) {
        b.add("chrome", tube([[sx * 0.21, 0.0, 0.2], [sx * 0.21, 0.41, 0.2], [sx * 0.21, 0.42, -0.18], [sx * 0.21, 0.95, -0.24]], 0.012, 16, 6, false));
        b.add("chrome", tube([[sx * 0.21, 0.0, -0.2], [sx * 0.21, 0.41, -0.18]], 0.012, 2, 6, false));
      }
    });
  }
  b.box("chrome", 0.03, 0.02, SX.waiting[2][2] - SX.waiting[0][2] + 0.5, [SX.waiting[0][0] + 0.18, 0.01, (SX.waiting[0][2] + SX.waiting[2][2]) / 2]);
  // magazine table at the end of the row + an ashtray stand
  b.box("cabinet", 0.5, 0.03, 0.5, [-2.85, 0.52, -0.3]);
  for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) b.add("chrome", new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6), [-2.85 + dx, 0.26, -0.3 + dz]);
  b.add("chrome", new THREE.CylinderGeometry(0.015, 0.015, 0.62, 8), [-2.45, 0.31, -2.75]).add("black", new THREE.CylinderGeometry(0.13, 0.15, 0.03, 16), [-2.45, 0.02, -2.75]).add("chrome", new THREE.CylinderGeometry(0.1, 0.07, 0.06, 16), [-2.45, 0.64, -2.75]);
  // hat rack with a fedora + coat hooks
  b.add("wood", new THREE.CylinderGeometry(0.025, 0.03, 1.8, 10), [2.85, 0.9, -2.55]).add("wood", new THREE.CylinderGeometry(0.2, 0.24, 0.04, 16), [2.85, 0.02, -2.55]);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; b.add("wood", tube([[2.85, 1.65, -2.55], [2.85 + Math.cos(a) * 0.16, 1.74, -2.55 + Math.sin(a) * 0.16], [2.85 + Math.cos(a) * 0.2, 1.8, -2.55 + Math.sin(a) * 0.2]], 0.012, 8, 6)); }
  b.add("hat", lathe([[0, 0.12], [0.07, 0.115], [0.085, 0.07], [0.09, 0.02], [0.17, 0.0], [0.17, -0.012], [0.08, 0.005], [0, 0.005]], 24), [2.98, 1.78, -2.5], [0.2, 0, -0.35]);
  b.add("hatBand", new THREE.CylinderGeometry(0.091, 0.092, 0.025, 24, 1, true), [2.98, 1.81, -2.5], [0.2, 0, -0.35]);
  b.add("coat", lathe([[0, 0.0], [0.2, -0.05], [0.26, -0.7], [0.3, -1.05], [0, -1.05]], 14), [2.82, 1.68, -2.68], [0, 0, 0.05]);
  // gumball machine on a stand
  b.add("red", new THREE.CylinderGeometry(0.03, 0.05, 0.95, 10), [2.72, 0.48, -1.55]).add("red", new THREE.CylinderGeometry(0.16, 0.18, 0.03, 16), [2.72, 0.015, -1.55]);
  b.add("red", new RoundedBoxGeometry(0.2, 0.18, 0.2, 2, 0.04), [2.72, 1.04, -1.55]).add("chrome", new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), [2.72 - 0.1, 1.04, -1.55], [0, 0, Math.PI / 2]);
  b.add("red", new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), [2.72, 1.42, -1.55]);
  // broom leaning in the corner by the back of the mirror wall
  b.add("wood", new THREE.CylinderGeometry(0.014, 0.014, 1.3, 8), [3.0, 0.68, 2.25], [0.16, 0, 0.12]);
  b.add("straw", new THREE.BoxGeometry(0.3, 0.26, 0.06), [2.92, 0.13, 2.15], [0.16, 0, 0.12]);
  // the pendant lights: cords + caps
  for (const ch of SX.chairs) { b.add("black", new THREE.CylinderGeometry(0.005, 0.005, 0.42, 4), [ch[0], h - 0.21, 0.6]); b.add("chrome", new THREE.CylinderGeometry(0.03, 0.07, 0.06, 14), [ch[0], h - 0.45, 0.6]); }
  // ceiling (pressed tin)
  b.box("ceil", W + 0.4, 0.1, D + 0.4, [0, h + 0.05, cz], [0, 0, 0], 0.6);
  shellGeo = b.done();
  return shellGeo;
}

/** gumball globe (glass) and the balls inside, the pendant globes */
const Gumballs: React.FC = () => {
  const obj = useMemo(() => {
    const r = rng(9), n = 46, g = new THREE.SphereGeometry(0.018, 8, 6), m = new THREE.MeshStandardMaterial({ roughness: 0.35 });
    const mesh = new THREE.InstancedMesh(g, m, n), cols = ["#e84a3a", "#f2c23a", "#3a8ae8", "#4ac06a", "#f4f0e8", "#e86aa8"];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.1, y = 1.17 + r() * 0.13 * (1 - d * 3);
      mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(2.72 + Math.cos(a) * d, y, -1.55 + Math.sin(a) * d));
      mesh.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }, []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#eef4f6", roughness: 0.02, transparent: true, opacity: 0.2, depthWrite: false }), []);
  return (<><primitive object={obj} dispose={null} /><NoInk><mesh material={glass} position={[2.72, 1.27, -1.55]}><sphereGeometry args={[0.15, 20, 14]} /></mesh></NoInk></>);
};

/** the street outside the window: sidewalk, curb, street, storefronts across (in shade), a parked sedan, a tree */
const OutsideStreet: React.FC = () => {
  const asphalt = usePBR(TX("asphalt_04", "arm", { color: "#86827e" }));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  const brick = usePBR(TX("red_brick_03", "arm", { color: "#e6c6b6" }));
  useMemo(() => conc?.color.setRGB(1.5, 1.46, 1.4), [conc]);
  const geo = useMemo(() => {
    const b = new Build();
    b.box("conc", 40, 0.06, 3.4, [0, -0.03, -4.9], [0, 0, 0], 2.5);
    b.box("conc", 40, 0.2, 0.16, [0, -0.08, -6.6], [0, 0, 0], 2.5);
    b.box("asphalt", 40, 0.02, 9, [0, -0.15, -11.2], [0, 0, 0], 4);
    b.box("conc", 40, 0.2, 0.16, [0, -0.08, -15.8], [0, 0, 0], 2.5);
    b.box("conc", 40, 0.06, 3, [0, -0.03, -17.4], [0, 0, 0], 2.5);
    // storefronts across: [x centre, width, height, colour key]
    const fronts: [number, number, number, string][] = [[-12, 8, 7.2, "brick"], [-4, 8, 6.4, "stuccoA"], [4.5, 9, 7.6, "brick"], [13, 8, 6.8, "stuccoB"]];
    for (const [x, w, hh, key] of fronts) {
      b.box(key, w, hh, 6, [x, hh / 2, -21.9], [0, 0, 0], 1.0);
      b.box("glassDk", w - 1.6, 2.2, 0.04, [x - 0.4, 1.55, -18.88]);
      b.box("trim", w - 1.4, 0.12, 0.08, [x - 0.4, 2.7, -18.86]);
      b.box("doorDk", 0.95, 2.2, 0.04, [x + w / 2 - 0.85, 1.1, -18.88]);
      b.box("signBoard", w - 1.2, 0.7, 0.06, [x, 3.35, -18.86]);
      b.add(key === "brick" ? "awningR" : "awningG", new THREE.BoxGeometry(w - 1.0, 0.04, 1.4), [x - 0.3, 2.95, -18.25], [0.42, 0, 0]);
      for (const wx of [-w / 4, w / 4]) { b.box("glassDk", 1.1, 1.4, 0.04, [x + wx, 5.0, -18.88]); b.box("trim", 1.3, 0.1, 0.08, [x + wx, 4.25, -18.86]); }
      b.box("trim", w, 0.25, 0.3, [x, hh - 0.12, -18.8]);
    }
    return b.done();
  }, []);
  const m = useMemo(() => ({
    stuccoA: paint("#d8c8a8", 0.9), stuccoB: paint("#b8c8c0", 0.9), glassDk: new THREE.MeshStandardMaterial({ color: "#2a3238", roughness: 0.08, metalness: 0.5 }),
    trim: paint("#ece4d2", 0.6), doorDk: paint("#3a3028", 0.6), signBoard: paint("#2a3a5a", 0.6), awningR: paint("#b8443a", 0.8), awningG: paint("#4a7a5a", 0.8),
  }), []);
  if (!asphalt || !conc || !brick) return null;
  const mats: Record<string, THREE.Material> = { ...m, asphalt, conc, brick };
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "asphalt"} receiveShadow />)}
      <Car era="e62" pos={[-3.4, -0.14, -7.75]} rotY={Math.PI} color={CAR_COLORS.e62[1]} roof="#efe9dc" />
      <Car era="e62" pos={[9.5, -0.14, -14.6]} rotY={0} color={CAR_COLORS.e62[2]} roof="#efe9dc" />
      <Trees spots={[{ pos: [3.6, 0, -5.9], scale: 0.85 }, { pos: [-11, 0, -5.9], scale: 0.9 }]} leaf="#6a9048" seeds={[17, 29]} />
    </group>
  );
};

export type Barbershop68Props = { rig?: boolean; rigOverrides?: RigProps; shaft?: boolean; hair?: boolean };
/** the whole 1968 barbershop (light rig included unless rig={false}) */
export const Barbershop68: React.FC<Barbershop68Props> = ({ rig = true, rigOverrides, shaft = true, hair = true }) => {
  const { f } = useStage();
  const g = shell(), cl = clutter();
  const wall = usePBR(TX("painted_plaster_wall", "arm", { color: "#c4e0cc", normalScale: 0.4, repeat: [1, 1] }));
  useMemo(() => wall?.color.setRGB(0.86, 1.18, 0.98), [wall]);
  const marble = usePBR(TX("marble_01", "arm", { repeat: [2, 0.4], color: "#f4f0e8" }));
  const red = useCloth("brown_leather", "#b52a22", 1.5, 1.5, { normalScale: 0.6, roughnessValue: 0.55 });
  const mats = useMemo(() => {
    const floor = new THREE.MeshStandardMaterial({ map: checker(), roughness: 0.32, envMapIntensity: 0.8 });
    floor.map!.repeat.set((SX.x1 - SX.x0) / 1.2, (SX.z1 - SX.z0) / 1.2);
    const ceil = new THREE.MeshStandardMaterial({ map: pressedTin(), roughness: 0.6, color: "#f4efe2" });
    return {
      floor, ceil, wains: paint("#ece4cc", 0.5), rail: paint("#7a5638", 0.45), base: paint("#3a2a1e", 0.5), cabinet: paint("#7a5236", 0.42), cabinetDk: paint("#4a3020", 0.5),
      splash: paint("#e8e2d0", 0.3), porcelain: paint("#f4f2ec", 0.18), chrome: std("#e4e8ec", 0.08, 1), enamel: paint("#f1ebdd", 0.22), redDk: paint("#6a1410", 0.5),
      rubber: paint("#1c1c1e", 0.8), strop: paint("#5a3a22", 0.6), alu: std("#c4c8cc", 0.3, 0.8), black: paint("#1a1a1c", 0.4, { metalness: 0.3 }),
      glass: new THREE.MeshStandardMaterial({ color: "#d8e4ec", roughness: 0.03, transparent: true, opacity: 0.1, depthWrite: false }),
      blind: paint("#ece6d4", 0.6), blindCord: paint("#e8e0cc", 0.8), wood: paint("#6a4a30", 0.5), hat: paint("#5a5a56", 0.85), hatBand: paint("#2a2a28", 0.7), coat: paint("#6a5a48", 0.95),
      straw: paint("#c8a860", 0.95), mirror: new THREE.MeshStandardMaterial({ color: "#c4ccd0", metalness: 1, roughness: 0.02, envMapIntensity: 1.0 }),
      jarGlass: new THREE.MeshStandardMaterial({ color: "#e8f2f4", roughness: 0.02, transparent: true, opacity: 0.25, depthWrite: false }),
      blue: new THREE.MeshStandardMaterial({ color: "#2a78c8", roughness: 0.1, transparent: true, opacity: 0.82 }), comb: paint("#1e1e22", 0.4),
      green: new THREE.MeshStandardMaterial({ color: "#3a8a4a", roughness: 0.08, transparent: true, opacity: 0.85 }), amber: new THREE.MeshStandardMaterial({ color: "#b8742a", roughness: 0.08, transparent: true, opacity: 0.85 }),
      white: paint("#f4f2ea", 0.3), towel: paint("#f6f4ee", 0.95),
      globe: glow("#fff1d6", 2.8),
      lettering: new THREE.MeshStandardMaterial({ map: shopLettering(true), transparent: true, roughness: 0.4, depthWrite: false }),
      prices: new THREE.MeshStandardMaterial({ map: priceBoard(), roughness: 0.6 }),
      cal: new THREE.MeshStandardMaterial({ map: calendar68(), roughness: 0.8 }),
      styles: new THREE.MeshStandardMaterial({ map: stylesChart(), roughness: 0.7 }),
    } as Record<string, THREE.Material>;
  }, []);
  const mags = useMemo(() => [0, 1, 2, 3].map((i) => new THREE.MeshStandardMaterial({ map: magazine(i), roughness: 0.7 })), []);
  const floorHair = useMemo(() => [
    ...floorHairSpots(SX.chairs[0], 70, 0.34, 0.85, ["#3a2a1e", "#8a8a86", "#5a3a22", "#9a6a3a"], 5), ...floorHairSpots([SX.chairs[0][0], 0, SX.chairs[0][2] + 0.35], 26, 0.15, 0.5, ["#9a6a3a", "#5a3a22"], 6),
    ...floorHairSpots(SX.chairs[1], 22, 0.3, 0.9, ["#1e1a18", "#c9a060", "#8a8a86"], 8),
  ], []);
  if (!wall || !marble || !red) return null;
  const all: Record<string, THREE.Material> = { ...mats, wall, marble, red };
  const sun: V3 = [-0.42, 0.6, -0.68];
  const W = SX.win, fz = SX.z0 - SX.wt / 2;
  return (
    <group>
      {rig ? <LookRig shadowSize={9} target={[0, 0.8, -0.5]} look="interior" keyColor="#ffe4b8" keyI={3.2} sky="#e6ecf0" ground="#8a7258" fillI={0.62} bg="#cfe0ee" sunWorld={sun} {...rigOverrides} /> : null}
      <ShopEnv intensity={0.75} />
      <StreetSky top="#6f9ad2" horizon="#e8eef2" low="#c8c0b0" sun={sun} glow="#fff0d8" glowK={0.4} disc={0} clouds={0.4} cloud="#e4e8ee" cloudLit="#ffffff" radius={300} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, (SX.z0 + SX.z1) / 2]} material={all.floor} receiveShadow><planeGeometry args={[SX.x1 - SX.x0, SX.z1 - SX.z0]} /></mesh>
      {Object.entries(g).map(([k, gg]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={gg} material={all.glass} renderOrder={4} /></NoInk>
        : <mesh key={k} geometry={gg} material={all[k] ?? all.chrome} castShadow receiveShadow />))}
      {Object.entries(cl).map(([k, gg]) => (k === "jarGlass"
        ? <NoInk key={k}><mesh geometry={gg} material={all.jarGlass} renderOrder={4} position={[0, SX.counter.top, 0]} /></NoInk>
        : <mesh key={k} geometry={gg} material={all[k] ?? all.chrome} position={[0, SX.counter.top, 0]} castShadow receiveShadow />))}
      <NoInk><mesh material={all.mirror} position={[0, (SX.mirror.y0 + SX.mirror.y1) / 2, SX.z1 - 0.012]} rotation-y={Math.PI}><planeGeometry args={[5.5, SX.mirror.y1 - SX.mirror.y0]} /></mesh></NoInk>
      {SX.chairs.map((c, i) => <BarberChair key={i} pos={c} mats={all} />)}
      <Gumballs />
      {SX.chairs.map((c, i) => (
        <group key={i}>
          <mesh material={all.globe} position={[c[0], SX.h - 0.6, 0.6]}><sphereGeometry args={[0.13, 20, 14]} /></mesh>
          <pointLight position={[c[0], SX.h - 0.75, 0.6]} color="#ffd8a0" intensity={3.2} distance={6} decay={2} />
        </group>
      ))}
      {/* the lettering on the glass (seen from inside: reversed) */}
      <mesh material={all.lettering} position={[(W.x0 + W.x1) / 2, 1.62, fz - 0.012]} layers={NOINK_L} renderOrder={5}><planeGeometry args={[3.2, 1.125]} /></mesh>
      {/* wall pieces: price board, haircut chart, calendar (right wall), clock */}
      <mesh material={all.prices} position={[SX.x1 - 0.02, 1.8, -0.9]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.6, 0.8]} /></mesh>
      <mesh material={all.styles} position={[SX.x1 - 0.02, 1.78, 0.25]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.54, 0.72]} /></mesh>
      <mesh material={all.cal} position={[SX.x0 + 0.02, 1.7, -1.6]} rotation-y={Math.PI / 2}><planeGeometry args={[0.34, 0.53]} /></mesh>
      <Model path="models/wall_clock/wall_clock.glb" pos={[SX.x1 - 0.03, 2.5, 1.3]} rotY={-Math.PI / 2} scale={1.1} />
      {/* magazines on the table */}
      {[0, 1, 2].map((i) => <mesh key={i} material={mags[i]} position={[-2.85 + (i - 1) * 0.06, 0.537 + i * 0.004, -0.3 + (i - 1) * 0.08]} rotation={[-Math.PI / 2, 0, 0.3 * (i - 1) + 1.57]}><planeGeometry args={[0.2, 0.27]} /></mesh>)}
      <mesh material={mags[3]} position={[-2.8, 0.5, -1.62]} rotation={[-Math.PI / 2, 0, 1.3]}><planeGeometry args={[0.2, 0.27]} /></mesh>
      {hair ? <FloorHair spots={floorHair} /> : null}
      <BarberPole pos={SX.pole} />
      <OutsideStreet />
      {shaft ? <>
        <LightShaft corners={[[W.x0 + 0.1, W.y1 - 0.15, SX.z0], [W.x1 - 0.1, W.y1 - 0.15, SX.z0], [W.x1 - 0.1, W.y0 + 0.05, SX.z0], [W.x0 + 0.1, W.y0 + 0.05, SX.z0]]} dir={[-sun[0], -sun[1], -sun[2]]} len={4.2} color="#fff0cf" strength={0.09} f={f} />
        <DustMotes min={[-2.6, 0.4, -2.8]} max={[0.6, 2.4, 0.4]} count={70} f={f} />
      </> : null}
    </group>
  );
};
