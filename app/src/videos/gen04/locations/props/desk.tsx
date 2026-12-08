// Video 04 through-line prop: ONE oak teacher's desk (double pedestal, 1.72 x 0.78 x 0.76 m), the same in every era,
// re-dressed on top per era, with a big lockable centre drawer that fills up with confiscated things across the eras.
//   <TeacherDesk pos rotY era drawer shake contents arrive spin binderOpen dress/>
//     local frame: origin on the floor under the desk centre, +z = the TEACHER's side (the drawer pulls out toward +z),
//     -z = the students' side (modesty panel). Top surface at y = DESK.H.
//     drawer   0..1 (open = 0.55 m out); shake 0..1 (slam rattle) -> use deskMotion(events)(f)
//     contents which confiscated items lie inside (cumulative by era: contentsFor(era)); "phone" is the hook's drop
//     arrive   { item: frame | Arrive } items fall in from above at that frame (hidden before; stickers / spinners rain
//              in staggered; phone / watch / glasses can hang from a teacher hand card first: dropPhone(f0, { hand }))
//     spin     rev/s of the one spinner still spinning on the sticker heap (0 = still)
//   contentsFor(era), DESK, drawerPoint(desk, drawer, p) / deskPoint(desk, p) world points for cameras,
//   REST (rest poses of each item in drawer space: x across, y up from the drawer floor, z toward the teacher)
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { camQuat } from "../../../../engine/camera";
import type { Era4 } from "../../eras";
import type { V3 } from "./kit";
import { NOINK_L, cardMat, fallPose, hash, lathe, mapMat, metal, plastic, rbox, useWood, clampU, ease3, Pose, FallOpts } from "./kit";
import { HAND_CARD, HandLook, chalkBox, handTex, mugPrint, paperTop } from "./art";
import { Binder, BINDER, CARD_M, CardPose, StickerBrick, StickerCard, TradingCard } from "./cards";
import { SPINNER_COLORS, Spinner, WheelSneaker, spinAngle } from "./toys";
import { AlphaPhone, PHONE26, SchoolLaptop, SmartGlasses, SmartWatch } from "./gadgets";
import { Ruler } from "./tools";
import type { Arrive } from "./motion";

// ================================================================ sizes
export const DESK = {
  W: 1.72, D: 0.78, H: 0.76, top: 0.035,
  ped: 0.40,                 // pedestal width
  face: 0.37,                // z of the body's front face (teacher side)
  // centre drawer
  dw: 0.86, dFront: [0.515, 0.718] as [number, number], frontZ: 0.372, frontT: 0.022,
  wi: 0.82, li: 0.62, floorY: 0.538, sideTop: 0.70, openMax: 0.55,
};
/** drawer-space origin (interior floor centre) in desk space for an open amount */
export const drawerOrigin = (drawer: number): V3 => [0, DESK.floorY, DESK.frontZ - DESK.li / 2 + drawer * DESK.openMax];
export type DeskPose = { pos: V3; rotY?: number };
const toWorld = (d: DeskPose, p: V3): V3 => {
  const c = Math.cos(d.rotY ?? 0), s = Math.sin(d.rotY ?? 0);
  return [d.pos[0] + p[0] * c + p[2] * s, d.pos[1] + p[1], d.pos[2] - p[0] * s + p[2] * c];
};
/** world point of a desk-space point */
export const deskPoint = (d: DeskPose, p: V3) => toWorld(d, p);
/** world point of a drawer-space point (x across, y above the drawer floor, z toward the teacher) */
export const drawerPoint = (d: DeskPose, drawer: number, p: V3) => { const o = drawerOrigin(drawer); return toWorld(d, [o[0] + p[0], o[1] + p[1], o[2] + p[2]]); };

// ================================================================ contents
export type Item = "stickers" | "binder" | "heelys" | "spinners" | "phone" | "watch" | "glasses";
const ORDER: [Era4, Item[]][] = [["e68", []], ["e85", ["stickers"]], ["e99", ["binder"]], ["e07", ["heelys"]], ["e17", ["spinners"]], ["e26", ["watch", "glasses"]]];
/** what the drawer holds at the END of an era (cumulative); the hook = contentsFor("e17") (+ "phone" dropping in) */
export function contentsFor(era: Era4, withPhone = false): Item[] {
  const out: Item[] = [];
  for (const [e, it] of ORDER) { out.push(...it); if (e === era) break; }
  if (withPhone) out.push("phone");
  return out;
}

// heap of stickers on the left of the drawer: proper stacking (a card sits on the cards under it)
const HEAP = { x0: -0.405, x1: -0.185, z0: -0.2, z1: 0.3 };
function stackedHeap(n: number, seed: number): CardPose[] {
  const out: CardPose[] = [];
  for (let i = 0; i < n; i++) {
    const x = HEAP.x0 + CARD_M.w * 0.42 + hash(i, seed) * (HEAP.x1 - HEAP.x0 - CARD_M.w * 0.84);
    const z = HEAP.z0 + CARD_M.d * 0.42 + hash(i, seed + 1) * (HEAP.z1 - HEAP.z0 - CARD_M.d * 0.84);
    let under = 0;
    for (const c of out) if (Math.hypot(c.x - x, c.z - z) < 0.068) under = Math.max(under, c.y + 0.00072);
    out.push({ x, z, y: under + 0.0003, a: (hash(i, seed + 2) - 0.5) * 2.4, tilt: (hash(i, seed + 3) - 0.5) * 0.05, design: (i * 3 + seed) % 8, faceDown: hash(i, seed + 4) < 0.1 });
  }
  return out;
}
const HEAP_CARDS = stackedHeap(42, 11);
/** top of the heap at (x, z) (drawer space) */
export const heapTop = (x: number, z: number) => { let h = 0; for (const c of HEAP_CARDS) if (Math.hypot(c.x - x, c.z - z) < 0.05) h = Math.max(h, c.y + CARD_M.t + 0.0004); return h; };

const BIND_X = 0.12, BIND_Z = -0.05, BIND_S = 0.96;
const PAGE_TOP = 0.0032 + 7 * 0.0014 + 0.0012;   // binder right page surface (open)
const SHUT_TOP = (BINDER.spine + BINDER.t + 0.0004) * BIND_S;   // top of the shut binder
/** height of the binder surface under (x, z) for an open amount (0 if off the binder or no binder) */
function binderTop(x: number, z: number, open: number, present: boolean) {
  if (!present || Math.abs(z - BIND_Z) > (BINDER.d / 2) * BIND_S) return 0;
  if (open >= 0.5) return x > BIND_X - BINDER.openW * BIND_S && x < BIND_X + BINDER.cw * BIND_S ? PAGE_TOP * BIND_S : 0;
  return x > BIND_X && x < BIND_X + BINDER.cw * BIND_S ? SHUT_TOP : 0;
}
const SPINNERS: { pos: V3; rot: V3; color: string }[] = [
  { pos: [-0.29, heapTop(-0.29, 0.215), 0.215], rot: [0, 0.3, 0], color: SPINNER_COLORS[0] },     // the one still spinning
  { pos: [-0.34, heapTop(-0.34, -0.04), -0.04], rot: [0.06, 1.1, 0.03], color: SPINNER_COLORS[1] },
  { pos: [-0.05, 0, -0.03], rot: [0.0, 2.2, 0.0], color: SPINNER_COLORS[3] },     // on the binder (y from binderTop)
  { pos: [0.31, 0, -0.13], rot: [0.0, 0.4, 0], color: SPINNER_COLORS[4] },
  { pos: [0.19, 0, 0.265], rot: [0, 1.7, 0], color: SPINNER_COLORS[2] },
  { pos: [0.33, 0, 0.265], rot: [0, 0.2, 0], color: SPINNER_COLORS[5] },
  { pos: [-0.25, heapTop(-0.25, -0.16), -0.16], rot: [0.05, 2.9, -0.04], color: SPINNER_COLORS[6] },
];
/** rest poses (drawer space) */
export const REST = {
  shoe1: { pos: [-0.017, 0.046, 0.3] as V3, rot: [-Math.PI / 2, 0, 0] as V3 },          // on its side, sole (wheel) to the camera
  shoe2: { pos: [0.258, 0.118, 0.16] as V3, rot: [Math.PI, 0.12, 0] as V3 },             // upside down, wheel up
  binder: { pos: [BIND_X, 0, BIND_Z] as V3, rot: [0, 0, 0] as V3 },
  phone: { pos: [0.235, PHONE26.d / 2, -0.035] as V3, rot: [-Math.PI / 2, 0, 0.32] as V3 },              // + binderTop
  watch: { pos: [-0.03, 0, 0.14] as V3, rot: [0, Math.PI / 2 + 0.08, 0] as V3 },
  glasses: { pos: [-0.055, 0.031, -0.1] as V3, rot: [-Math.PI / 2, 0, -0.18] as V3 },                      // + binderTop
  spinners: SPINNERS,
};
// loose cards spilled in the strip between the binder and the sneaker (stickers from 1985, monster cards from 1999)
type Loose = { kind: "sticker" | "monster"; d: number; x: number; z: number; a: number; up: boolean };
const LOOSE: Loose[] = [
  { kind: "sticker", d: 5, x: -0.13, z: 0.13, a: 0.4, up: true }, { kind: "monster", d: 2, x: -0.075, z: 0.16, a: -1.2, up: true },
  { kind: "sticker", d: 0, x: -0.02, z: 0.125, a: 1.15, up: true }, { kind: "monster", d: 6, x: 0.05, z: 0.15, a: 0.25, up: true },
  { kind: "sticker", d: 7, x: 0.095, z: 0.13, a: -0.5, up: false }, { kind: "monster", d: 4, x: -0.215, z: 0.115, a: 0.5, up: true },
  { kind: "monster", d: 1, x: -0.2, z: 0.0, a: -0.3, up: true },
];
/** the loose cards present for these contents, stacked (y) in list order */
function looseLayout(st: boolean, bi: boolean) {
  const out: (Loose & { y: number })[] = [];
  for (const c of LOOSE) {
    if ((c.kind === "sticker" && !st) || (c.kind === "monster" && !bi)) continue;
    let y = c.x < -0.18 && st ? heapTop(c.x, c.z) : 0;
    for (const o of out) if (Math.hypot(o.x - c.x, o.z - c.z) < 0.075) y = Math.max(y, o.y + CARD_M.t + 0.0003);
    out.push({ ...c, y: y + 0.0002 });
  }
  return out;
}
const looseTop = (L: { x: number; z: number; y: number }[], x: number, z: number, r = 0.09) => { let h = 0; for (const c of L) if (Math.hypot(c.x - x, c.z - z) < r) h = Math.max(h, c.y + CARD_M.t + 0.0003); return h; };

// ================================================================ the hand that drops a held item
const HandCard: React.FC<{ look: HandLook; state: 0 | 1; at: V3; deskRotY: number; size?: number }> = ({ look, state, at, deskRotY, size = 0.24 }) => {
  const st = useStage();
  const mat = useMemo(() => { const m = cardMat(handTex(look, state)); return m; }, [look, state]);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 2), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  camQuat(st.cam, q);
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -deskRotY));
  // the pinch point of the drawing sits at `at`: the card centre is (300 - pinchY) design units above it, along the card's up
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), dy = (HAND_CARD.pinch[1] - HAND_CARD.h / 2) * (size / HAND_CARD.h);
  const c: V3 = [at[0] + up.x * dy, at[1] + up.y * dy, at[2] + up.z * dy];
  return <mesh geometry={geo} material={mat} position={c} quaternion={q} scale={[size / 2, size / 2, 1]} renderOrder={7} layers={NOINK_L} />;
};

type ArriveArg = number | Arrive | undefined;
const arr = (a: ArriveArg): Arrive | null => (a === undefined ? null : typeof a === "number" ? { f: a } : a);
/** pose at f of an item that arrives (null = not there yet) */
function arrivePose(f: number, a: Arrive | null, rest: Pose, o: FallOpts = {}, lead = 0): Pose | null {
  if (!a) return rest;
  const held = a.hand ? 14 : 0;
  if (f < a.f + lead - held) return null;
  if (f < a.f + lead) { // held by the hand above the drop point, coming down into view
    const u = ease3(clampU(f, a.f + lead - held, held - 2));
    const h = a.height ?? 0.3;
    return { pos: [rest.pos[0], rest.pos[1] + h + 0.22 * (1 - u), rest.pos[2]], rot: o.rot0 ?? rest.rot };
  }
  return fallPose(f, a.f + lead, rest, { height: a.height ?? 0.3, speed: a.speed ?? 1, ...o });
}

// ================================================================ era dressing on the top
const Apple: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => ({ body: lathe([[0, 0.004], [0.022, 0.0], [0.037, 0.016], [0.041, 0.038], [0.034, 0.062], [0.016, 0.07], [0.004, 0.064], [0, 0.06]], 24), stem: new THREE.CylinderGeometry(0.0022, 0.0028, 0.022, 6), leaf: (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.012, 0.01, 0.03, 0.004); s.quadraticCurveTo(0.014, -0.006, 0, 0); return new THREE.ShapeGeometry(s, 6); })() }), []);
  const m = useMemo(() => ({ red: plastic("#c8312a", 0.38), stem: plastic("#5a3a22", 0.8), leaf: new THREE.MeshStandardMaterial({ color: "#4f8a32", roughness: 0.6, side: THREE.DoubleSide }) }), []);
  return (
    <group position={pos}>
      <mesh geometry={g.body} material={m.red} castShadow receiveShadow />
      <mesh geometry={g.stem} material={m.stem} position={[0.002, 0.072, 0]} rotation-z={-0.2} />
      <mesh geometry={g.leaf} material={m.leaf} position={[0.004, 0.074, 0]} rotation={[0.4, 0.3, 0.3]} />
    </group>
  );
};
const PencilCup: React.FC<{ pos: V3; color?: string; shake?: number }> = ({ pos, color = "#2f5f9a", shake = 0 }) => {
  const g = useMemo(() => ({ cup: new THREE.CylinderGeometry(0.036, 0.033, 0.1, 20, 1, true), bottom: new THREE.CircleGeometry(0.033, 20).rotateX(-Math.PI / 2), pencil: new THREE.CylinderGeometry(0.0038, 0.0038, 0.17, 6), tip: new THREE.ConeGeometry(0.0038, 0.016, 6) }), []);
  const m = useMemo(() => ({ cup: plastic(color, 0.5, { side: THREE.DoubleSide }), yellow: plastic("#f2c21a", 0.55), red: plastic("#c0392b", 0.5), wood: plastic("#e8c79a", 0.7), blue: plastic("#2a6fd6", 0.5) }), [color]);
  const P: [number, number, number, number, THREE.Material][] = [[0.012, 0.01, 0.12, 0.1, m.yellow], [-0.012, 0.006, -0.1, 0.08, m.yellow], [0.004, -0.014, 0.06, -0.12, m.red], [-0.008, -0.008, -0.05, -0.06, m.blue], [0.016, -0.006, 0.16, 0.0, m.yellow]];
  return (
    <group position={pos} rotation-z={shake * 0.05 * Math.sin(pos[0] * 50)}>
      <mesh geometry={g.cup} material={m.cup} position-y={0.05} castShadow receiveShadow />
      <mesh geometry={g.bottom} material={m.cup} position-y={0.002} />
      {P.map(([x, z, rx, rz, mat], i) => (
        <group key={i} position={[x, 0.085, z]} rotation={[rx, 0, rz]}>
          <mesh geometry={g.pencil} material={mat} castShadow />
          <mesh geometry={g.tip} material={m.wood} position-y={0.093} />
        </group>
      ))}
    </group>
  );
};
const PaperStack: React.FC<{ pos: V3; rotY?: number; kind?: string; n?: number; seed?: number }> = ({ pos, rotY = 0, kind = "spell", n = 5, seed = 1 }) => {
  const g = useMemo(() => { const p = new THREE.PlaneGeometry(0.216, 0.279); p.rotateX(-Math.PI / 2); return { sheet: p, block: rbox(0.214, 0.004 * n, 0.277, 0.0008, 1) }; }, [n]);
  const m = useMemo(() => ({ top: mapMat(paperTop(kind, seed), 0.85), edge: plastic(kind === "ditto" ? "#efeaf2" : "#f6f4ec", 0.9) }), [kind, seed]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.block} material={m.edge} position-y={0.002 * n} castShadow receiveShadow />
      <mesh geometry={g.sheet} material={m.top} position-y={0.004 * n + 0.0003} rotation-y={(hash(seed, 2) - 0.5) * 0.08} receiveShadow />
    </group>
  );
};
const Books: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const B: [number, number, number, string][] = [[0.2, 0.035, 0.27, "#7a2a2a"], [0.19, 0.03, 0.25, "#2a4a6a"], [0.17, 0.028, 0.23, "#3a5a32"]];
  let y = 0;
  return (
    <group position={pos} rotation-y={rotY}>
      {B.map(([w, h, d, c], i) => { const yy = y + h / 2; y += h; return <mesh key={i} position={[0.005 * i, yy, 0.004 * i]} rotation-y={(i - 1) * 0.08} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={c} roughness={0.7} /></mesh>; })}
    </group>
  );
};
const Bell: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => ({ dome: lathe([[0.0, 0.05], [0.012, 0.049], [0.03, 0.038], [0.042, 0.016], [0.046, 0.004], [0.046, 0.0]], 24), base: new THREE.CylinderGeometry(0.05, 0.052, 0.008, 24), knob: new THREE.SphereGeometry(0.008, 12, 8) }), []);
  const m = useMemo(() => ({ brass: metal("#c9a24a", 0.28), base: plastic("#2a1a12", 0.5) }), []);
  return (
    <group position={pos}>
      <mesh geometry={g.base} material={m.base} position-y={0.004} castShadow />
      <mesh geometry={g.dome} material={m.brass} position-y={0.008} castShadow />
      <mesh geometry={g.knob} material={m.brass} position-y={0.064} />
    </group>
  );
};
const Blotter: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ felt: plastic("#3f6a4a", 0.95), leather: plastic("#5a3020", 0.5) }), []);
  return (
    <group position={pos}>
      <mesh material={m.felt} position-y={0.002} receiveShadow><boxGeometry args={[0.62, 0.004, 0.44]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.leather} position={[s * 0.29, 0.003, 0]} receiveShadow castShadow><boxGeometry args={[0.05, 0.006, 0.45]} /></mesh>)}
    </group>
  );
};
const Mug: React.FC<{ pos: V3; rotY?: number; print?: boolean; color?: string }> = ({ pos, rotY = 0, print = false, color = "#f6f1e6" }) => {
  const g = useMemo(() => ({ body: new THREE.CylinderGeometry(0.043, 0.041, 0.096, 28, 1, true), bottom: new THREE.CircleGeometry(0.041, 24).rotateX(-Math.PI / 2), coffee: new THREE.CircleGeometry(0.041, 24).rotateX(-Math.PI / 2), handle: new THREE.TorusGeometry(0.026, 0.0075, 8, 18, Math.PI) }), []);
  const m = useMemo(() => ({ body: print ? new THREE.MeshStandardMaterial({ map: mugPrint(), roughness: 0.3, side: THREE.DoubleSide }) : plastic(color, 0.3, { side: THREE.DoubleSide }), plain: plastic(print ? "#f6f1e6" : color, 0.3), coffee: plastic("#4a2a16", 0.15) }), [print, color]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.body} position-y={0.048} castShadow receiveShadow />
      <mesh geometry={g.bottom} material={m.plain} position-y={0.002} />
      <mesh geometry={g.coffee} material={m.coffee} position-y={0.08} />
      <mesh geometry={g.handle} material={m.plain} position={[0.044, 0.05, 0]} rotation-z={-Math.PI / 2} castShadow />
    </group>
  );
};
const Tumbler: React.FC<{ pos: V3; color?: string }> = ({ pos, color = "#6fb8a8" }) => {
  const m = useMemo(() => ({ body: plastic(color, 0.55), lid: plastic("#1d1e22", 0.4) }), [color]);
  return (
    <group position={pos}>
      <mesh material={m.body} position-y={0.1} castShadow receiveShadow><cylinderGeometry args={[0.038, 0.033, 0.2, 24]} /></mesh>
      <mesh material={m.lid} position-y={0.212} castShadow><cylinderGeometry args={[0.037, 0.038, 0.024, 24]} /></mesh>
    </group>
  );
};
const Stapler: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ top: plastic("#2a2c31", 0.45), base: plastic("#c9b89a", 0.5), steel: metal("#c9cdd3", 0.3) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.base} position-y={0.008} castShadow><boxGeometry args={[0.16, 0.016, 0.04]} /></mesh>
      <mesh material={m.top} position={[0.005, 0.03, 0]} rotation-z={0.04} castShadow><boxGeometry args={[0.15, 0.022, 0.034]} /></mesh>
      <mesh material={m.steel} position={[-0.07, 0.022, 0]}><cylinderGeometry args={[0.006, 0.006, 0.042, 10]} /></mesh>
    </group>
  );
};
const StickyPad: React.FC<{ pos: V3; rotY?: number; color?: string }> = ({ pos, rotY = 0, color = "#ffe46a" }) => (
  <mesh position={[pos[0], pos[1] + 0.006, pos[2]]} rotation-y={rotY} castShadow receiveShadow><boxGeometry args={[0.076, 0.012, 0.076]} /><meshStandardMaterial color={color} roughness={0.85} /></mesh>
);
const Plant: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ pot: plastic("#c97a4a", 0.7), leaf: plastic("#4f9a5a", 0.6), soil: plastic("#3a2a1e", 0.95) }), []);
  return (
    <group position={pos}>
      <mesh material={m.pot} position-y={0.04} castShadow><cylinderGeometry args={[0.045, 0.035, 0.08, 18]} /></mesh>
      <mesh material={m.soil} position-y={0.078}><cylinderGeometry args={[0.042, 0.042, 0.004, 18]} /></mesh>
      {Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return <mesh key={i} material={m.leaf} position={[Math.cos(a) * 0.018, 0.1, Math.sin(a) * 0.018]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]} castShadow><sphereGeometry args={[0.018, 8, 6]} /></mesh>; })}
    </group>
  );
};

/** era dressing on the desktop (desk space, top surface y = DESK.H) */
const TopDressing: React.FC<{ era: Era4; shake: number; f: number; laptop?: { screen?: "chat" | "off" | "blocked" | "login"; t?: number; blockAt?: number } | null }> = ({ era, shake, f, laptop }) => {
  const y = DESK.H;
  const late = era === "e17" || era === "e26";
  return (
    <group>
      {era === "e68" ? <><Blotter pos={[0.0, y, 0.1]} /><Apple pos={[0.55, y, -0.12]} /><Books pos={[-0.58, y, -0.12]} rotY={0.2} /><Bell pos={[0.42, y, 0.22]} /><Ruler pos={[0.04, y + 0.004, 0.24]} rot={[0, 0.06, 0]} /></> : null}
      {era === "e85" ? <><PaperStack pos={[0.08, y, 0.12]} rotY={0.1} kind="ditto" n={6} seed={3} /><Stapler pos={[0.5, y, 0.16]} rotY={-0.4} /><Apple pos={[0.62, y, -0.16]} /><Books pos={[-0.6, y, -0.14]} rotY={-0.1} /></> : null}
      {era === "e99" || era === "e07" ? <><PaperStack pos={[0.04, y, 0.1]} rotY={-0.06} kind={era === "e99" ? "book" : "quiz"} n={5} seed={era === "e99" ? 4 : 7} /><Mug pos={[0.52, y, 0.12]} rotY={0.6} print={era === "e99"} color="#d6402f" />{era === "e07" ? <StickyPad pos={[-0.32, y, 0.24]} rotY={0.3} /> : null}<Books pos={[-0.62, y, -0.16]} rotY={0.1} /></> : null}
      {late ? <><SchoolLaptop pos={[0.22, y, 0.04]} rotY={-0.08} open={era === "e26" ? 1.85 : 0} screen={laptop?.screen ?? "off"} t={laptop?.t ?? f} blockAt={laptop?.blockAt} spill={era === "e26" ? 0.6 : 0} /><Tumbler pos={[-0.55, y, -0.12]} color={era === "e17" ? "#6fb8a8" : "#2a3f6a"} /><StickyPad pos={[-0.3, y, 0.25]} rotY={-0.2} color={era === "e17" ? "#ff9ccf" : "#9ae6ff"} />{era === "e26" ? <Plant pos={[0.62, y, -0.2]} /> : <PaperStack pos={[-0.2, y, 0.0]} rotY={0.15} kind="quiz" n={3} seed={9} />}</> : null}
      <PencilCup pos={[era === "e68" ? -0.4 : -0.66, y, era === "e68" ? -0.2 : 0.14]} shake={shake} color={era === "e68" ? "#8a8a8a" : era === "e85" ? "#c0392b" : era === "e99" ? "#2f5f9a" : "#1d1e22"} />
    </group>
  );
};

// ================================================================ the desk body
const DeskBody: React.FC<{ wood: string; drawerOpen: number }> = ({ wood }) => {
  const oak = useWood("dark_wood", wood, 1.6, 0.8, 0.55);
  const oak2 = useWood("dark_wood", new THREE.Color(wood).multiplyScalar(0.93).getStyle(), 0.6, 0.8, 0.55);
  const g = useMemo(() => {
    const { W, D, H, top, ped, face } = DESK;
    return {
      top: rbox(W, top, D, 0.008, 3), side: rbox(0.022, H - top - 0.06, D - 0.04, 0.004, 1), pedBack: rbox(ped, H - top - 0.06, 0.02, 0.003, 1),
      modesty: rbox(W - ped * 2 - 0.04, 0.48, 0.02, 0.004, 1), plinth: rbox(ped - 0.04, 0.06, D - 0.1, 0.004, 1),
      pFront: (h: number) => rbox(ped - 0.03, h, 0.022, 0.005, 2), trim: rbox(ped - 0.09, 0.012, 0.008, 0.003, 1), face,
      apron: rbox(W - ped * 2, 0.012, 0.03, 0.003, 1), bailPlate: rbox(0.1, 0.03, 0.005, 0.002, 1), bail: new THREE.TorusGeometry(0.036, 0.0042, 8, 20, Math.PI), post: new THREE.CylinderGeometry(0.004, 0.004, 0.012, 8).rotateX(Math.PI / 2),
      key: new THREE.CircleGeometry(0.011, 16), keyhole: (() => { const s = new THREE.Shape(); s.absarc(0, 0.002, 0.0028, 0, Math.PI * 2, false); const t = new THREE.Shape(); t.moveTo(-0.0014, 0.001); t.lineTo(0.0014, 0.001); t.lineTo(0.0018, -0.0065); t.lineTo(-0.0018, -0.0065); return new THREE.ShapeGeometry([s, t], 8); })(),
      panelTrim: (w: number, h: number) => rbox(w, h, 0.006, 0.002, 1),
    };
  }, []);
  const m = useMemo(() => ({ brass: metal("#c79a45", 0.32), dark: plastic("#2a1d14", 0.7), keyhole: plastic("#0a0806", 0.9) }), []);
  if (!oak || !oak2) return null;
  const { W, H, top, ped, face } = DESK;
  const pedX = W / 2 - ped / 2 - 0.02;
  const bodyH = H - top - 0.06, bodyY = 0.06 + bodyH / 2;
  const pull = (x: number, y: number, z: number, key = false) => (
    <group position={[x, y, z]}>
      <mesh geometry={g.bailPlate} material={m.brass} />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.post} material={m.brass} position={[s * 0.036, 0.004, 0.008]} />)}
      <mesh geometry={g.bail} material={m.brass} position={[0, 0.004, 0.014]} rotation={[Math.PI / 2 + 0.25, 0, Math.PI]} castShadow />
      {key ? <><mesh geometry={g.key} material={m.brass} position={[0, 0.06, 0.0005]} /><mesh geometry={g.keyhole} material={m.keyhole} position={[0, 0.06, 0.0015]} /></> : null}
    </group>
  );
  // pedestal drawer fronts: left = small + file drawer, right = three
  const fronts: [number, number, number][] = [[-pedX, 0.53, 0.715], [-pedX, 0.08, 0.52], [pedX, 0.53, 0.715], [pedX, 0.32, 0.52], [pedX, 0.08, 0.31]];
  return (
    <group>
      <mesh geometry={g.top} material={oak} position-y={H - top / 2} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={g.side} material={oak2} position={[s * (W / 2 - 0.031), bodyY, 0]} castShadow receiveShadow />
          <mesh geometry={g.side} material={oak2} position={[s * (W / 2 - ped - 0.009), bodyY, 0]} castShadow receiveShadow />
          <mesh geometry={g.pedBack} material={oak2} position={[s * pedX, bodyY, -DESK.D / 2 + 0.03]} castShadow receiveShadow />
          <mesh geometry={g.plinth} material={m.dark} position={[s * pedX, 0.03, -0.01]} receiveShadow />
          {/* raised panel trims on the pedestal back (students' side) */}
          <mesh geometry={g.panelTrim(ped - 0.1, 0.012)} material={oak} position={[s * pedX, 0.62, -DESK.D / 2 + 0.017]} />
          <mesh geometry={g.panelTrim(ped - 0.1, 0.012)} material={oak} position={[s * pedX, 0.14, -DESK.D / 2 + 0.017]} />
        </group>
      ))}
      {/* modesty panel on the students' side + its trims */}
      <mesh geometry={g.modesty} material={oak2} position={[0, H - top - 0.24, -DESK.D / 2 + 0.04]} castShadow receiveShadow />
      <mesh geometry={g.panelTrim(W - ped * 2 - 0.12, 0.014)} material={oak} position={[0, H - top - 0.06, -DESK.D / 2 + 0.028]} />
      <mesh geometry={g.panelTrim(W - ped * 2 - 0.12, 0.014)} material={oak} position={[0, H - top - 0.42, -DESK.D / 2 + 0.028]} />
      {/* pedestal drawer fronts with brass bail pulls */}
      {fronts.map(([x, y0, y1], i) => (
        <group key={i}>
          <mesh geometry={g.pFront(y1 - y0 - 0.008)} material={oak} position={[x, (y0 + y1) / 2, face + 0.011]} castShadow receiveShadow />
          {pull(x, y1 - Math.min(0.08, (y1 - y0) * 0.42), face + 0.0245)}
        </group>
      ))}
    </group>
  );
};

// ================================================================ the centre drawer + contents
const DrawerBox: React.FC<{ wood: string; inner: string; keyed?: boolean }> = ({ wood, inner }) => {
  const front = useWood("dark_wood", wood, 0.9, 0.25, 0.55);
  const lin = useWood("dark_wood", inner, 0.5, 0.45, 0.28, { normalScale: 0.25 });
  const { dw, dFront, frontT, wi, li, sideTop, floorY } = DESK;
  const g = useMemo(() => ({
    front: rbox(dw, dFront[1] - dFront[0], frontT, 0.006, 2), side: rbox(0.012, sideTop - floorY + 0.01, li + 0.012, 0.002, 1), back: rbox(wi + 0.024, sideTop - floorY + 0.01, 0.012, 0.002, 1),
    floor: rbox(wi + 0.024, 0.01, li + 0.012, 0.002, 1), bailPlate: rbox(0.12, 0.034, 0.005, 0.002, 1), bail: new THREE.TorusGeometry(0.045, 0.0048, 8, 22, Math.PI), post: new THREE.CylinderGeometry(0.0045, 0.0045, 0.013, 8).rotateX(Math.PI / 2),
    key: new THREE.CircleGeometry(0.012, 18), keyhole: (() => { const s = new THREE.Shape(); s.absarc(0, 0.002, 0.003, 0, Math.PI * 2, false); const t = new THREE.Shape(); t.moveTo(-0.0015, 0.001); t.lineTo(0.0015, 0.001); t.lineTo(0.002, -0.007); t.lineTo(-0.002, -0.007); return new THREE.ShapeGeometry([s, t], 8); })(),
    bead: rbox(dw - 0.05, 0.008, 0.006, 0.002, 1),
  }), [dw, dFront, frontT, wi, li, sideTop, floorY]);
  const m = useMemo(() => ({ brass: metal("#c79a45", 0.3), keyhole: plastic("#0a0806", 0.9) }), []);
  if (!front || !lin) return null;
  // drawer space: origin = interior floor centre; front panel's back face at z = li / 2
  const hS = sideTop - floorY + 0.01, fy = (dFront[0] + dFront[1]) / 2 - floorY;
  return (
    <group>
      <mesh geometry={g.floor} material={lin} position={[0, -0.005, 0]} receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.side} material={lin} position={[s * (wi / 2 + 0.006), hS / 2 - 0.01, 0]} castShadow receiveShadow />)}
      <mesh geometry={g.back} material={lin} position={[0, hS / 2 - 0.01, -li / 2 - 0.006]} receiveShadow />
      <mesh geometry={g.front} material={front} position={[0, fy, li / 2 + frontT / 2]} castShadow receiveShadow />
      <mesh geometry={g.bead} material={front} position={[0, fy + 0.07, li / 2 + frontT + 0.003]} />
      <mesh geometry={g.bead} material={front} position={[0, fy - 0.07, li / 2 + frontT + 0.003]} />
      <group position={[0, fy - 0.02, li / 2 + frontT + 0.0025]}>
        <mesh geometry={g.bailPlate} material={m.brass} />
        {[-1, 1].map((s) => <mesh key={s} geometry={g.post} material={m.brass} position={[s * 0.045, 0.004, 0.008]} />)}
        <mesh geometry={g.bail} material={m.brass} position={[0, 0.004, 0.015]} rotation={[Math.PI / 2 + 0.25, 0, Math.PI]} castShadow />
        <mesh geometry={g.key} material={m.brass} position={[0, 0.052, 0.0005]} />
        <mesh geometry={g.keyhole} material={m.keyhole} position={[0, 0.052, 0.0016]} />
      </group>
    </group>
  );
};

const Basics: React.FC<{ under: boolean }> = ({ under }) => {
  const m = useMemo(() => ({ chalk: mapMat(chalkBox(), 0.8), side: plastic("#f4f1e6", 0.8), yellow: plastic("#f2c21a", 0.55), wood: plastic("#e8c79a", 0.7), clip: metal("#c9cdd3", 0.3), band: plastic("#b8453a", 0.6) }), []);
  const g = useMemo(() => { const top = new THREE.PlaneGeometry(0.08, 0.05); top.rotateX(-Math.PI / 2); return { top, clip: new THREE.TorusGeometry(0.008, 0.0009, 4, 12) }; }, []);
  if (under) return null;  // covered by the heap / shoes from 1985 on
  return (
    <group>
      <group position={[-0.16, 0, 0.12]} rotation-y={0.35}>
        <mesh material={m.side} position-y={0.011} castShadow receiveShadow><boxGeometry args={[0.08, 0.022, 0.05]} /></mesh>
        <mesh geometry={g.top} material={m.chalk} position-y={0.0222} />
      </group>
      {[[0.04, 0.2, 0.2], [0.08, 0.18, 0.24], [0.12, 0.22, -0.05]].map(([x, z, a], i) => (
        <group key={i} position={[x, 0.0038, z]} rotation={[0, a, Math.PI / 2]}>
          <mesh material={m.yellow} castShadow><cylinderGeometry args={[0.0038, 0.0038, 0.17, 6]} /></mesh>
          <mesh material={m.wood} position-y={0.093}><coneGeometry args={[0.0038, 0.016, 6]} /></mesh>
        </group>
      ))}
      {[[-0.1, 0.2], [-0.06, 0.24], [0.02, 0.18]].map(([x, z], i) => <mesh key={i} geometry={g.clip} material={m.clip} position={[x, 0.001, z]} rotation-x={-Math.PI / 2} scale={[1, 1.8, 1]} />)}
      <mesh material={m.band} position={[0.2, 0.0015, 0.05]} rotation-x={-Math.PI / 2}><torusGeometry args={[0.02, 0.0015, 4, 20]} /></mesh>
    </group>
  );
};

const Contents: React.FC<{ items: Set<Item>; f: number; arrive: Partial<Record<Item, ArriveArg>>; spin: number; binderOpen: number; deskRotY: number; phoneT: number }> = ({ items, f, arrive, spin, binderOpen, deskRotY, phoneT }) => {
  const has = (k: Item) => items.has(k);
  const A = (k: Item) => arr(arrive[k]);
  const sticker = A("stickers"), spinA = A("spinners");
  const out: React.ReactNode[] = [];
  out.push(<Basics key="basics" under={has("stickers")} />);
  if (has("stickers")) {
    HEAP_CARDS.forEach((c, i) => {
      const rest: Pose = { pos: [c.x, c.y, c.z], rot: [c.tilt, c.a, c.tilt * 0.5] };
      const p = arrivePose(f, sticker, rest, { height: 0.32, tumble: 2.2, seed: i + 3, from: [(hash(i, 5) - 0.5) * 0.12, 0.3 + hash(i, 6) * 0.12, 0.14 + hash(i, 7) * 0.08], bounce: 0.002 }, sticker ? Math.floor(i * (sticker.stagger ?? 0.35)) : 0);
      if (p) out.push(<StickerCard key={`s${i}`} design={c.design} faceDown={c.faceDown} pos={p.pos} rot={p.rot} />);
    });
    const bp = arrivePose(f, sticker, { pos: [-0.36, 0, -0.17], rot: [0, 0.5, 0] }, { height: 0.3, seed: 41 }, 6);
    if (bp) out.push(<group key="brick" position={bp.pos} rotation={bp.rot}><StickerBrick /></group>);
  }
  if (has("binder")) {
    const p = arrivePose(f, A("binder"), REST.binder, { height: 0.32, tumble: 0.25, seed: 7, bounce: 0.006 });
    if (p) {
      out.push(<Binder key="binder" open={binderOpen} pos={p.pos} rot={p.rot} scale={BIND_S} seed={3} />);
    }
  }
  const loose = looseLayout(has("stickers"), has("binder"));
  loose.forEach((c, i) => {
    const a = c.kind === "sticker" ? sticker : A("binder");
    const p = arrivePose(f, a, { pos: [c.x, c.y, c.z], rot: [0, c.a, 0] }, { height: 0.3, tumble: 2, seed: 80 + i, from: [(hash(i, 15) - 0.5) * 0.1, 0.3, 0.12], bounce: 0.002 }, c.kind === "sticker" ? 4 + i : 2 + i);
    if (!p) return;
    out.push(c.kind === "sticker" ? <StickerCard key={`ls${i}`} design={c.d} faceDown={!c.up} pos={p.pos} rot={p.rot} /> : <TradingCard key={`lm${i}`} design={c.d} ph={i % 3} faceDown={!c.up} pos={p.pos} rot={p.rot} />);
  });
  const watchRest: Pose = { pos: [REST.watch.pos[0], looseTop(loose, REST.watch.pos[0], REST.watch.pos[2]) + 0.0012, REST.watch.pos[2]], rot: REST.watch.rot };
  if (has("heelys")) {
    const a = A("heelys");
    const p1 = arrivePose(f, a, REST.shoe1, { height: 0.3, tumble: 0.5, seed: 21, bounce: 0.01 });
    const p2 = arrivePose(f, a, REST.shoe2, { height: 0.3, tumble: 0.5, seed: 22, bounce: 0.01 }, 3);
    if (p1) out.push(<WheelSneaker key="shoe1" pos={p1.pos} rot={p1.rot} accent="#3f8ee8" wheel="#ff8a2a" />);
    if (p2) out.push(<WheelSneaker key="shoe2" pos={p2.pos} rot={p2.rot} accent="#3f8ee8" wheel="#ff8a2a" mirror />);
  }
  if (has("spinners")) {
    SPINNERS.forEach((s, i) => {
      const y = i === 2 || i === 3 ? binderTop(s.pos[0], s.pos[2], binderOpen, has("binder")) : (i <= 1 || i === 6) && !has("stickers") ? 0 : s.pos[1];
      const rest: Pose = { pos: [s.pos[0], y, s.pos[2]], rot: s.rot };
      const p = arrivePose(f, spinA, rest, { height: 0.28, tumble: 1.2, seed: 60 + i, from: [(hash(i, 8) - 0.5) * 0.1, 0.26 + hash(i, 9) * 0.1, 0.12], bounce: 0.006 }, spinA ? Math.floor(i * (spinA.stagger ?? 1.2)) : 0);
      if (!p) return;
      const spinning = i === 0 && spin > 0;
      const ang = spinning ? spinAngle(f, 0, spin) : (spinA && f - spinA.f < 30 ? spinAngle(f, spinA.f, 1.5, 1) : 0);
      out.push(<Spinner key={`sp${i}`} pos={p.pos} rot={p.rot} color={s.color} angle={s.rot[1] * 0 + ang} blur={spinning ? 0.75 : 0} />);
    });
  }
  const held = (k: Item, rest: Pose, node: (p: Pose) => React.ReactNode, o: FallOpts, hangDy: number) => {
    if (!has(k)) return;
    const a = A(k);
    const p = arrivePose(f, a, rest, o);
    if (!p) return;
    out.push(<React.Fragment key={k}>{node(p)}</React.Fragment>);
    if (a?.hand && f < a.f + 22) {
      const open = f >= a.f ? 1 : 0;
      const h = a.height ?? 0.3;
      const lift = open ? ease3(clampU(f, a.f + 2, 18)) * 0.35 : 0;
      const enter = 1 - ease3(clampU(f, a.f - 14, 12));
      const at: V3 = [rest.pos[0], rest.pos[1] + h + 0.22 * enter + hangDy + lift, rest.pos[2]];
      out.push(<HandCard key={`${k}-hand`} look={a.hand} state={open as 0 | 1} at={at} deskRotY={deskRotY} />);
    }
  };
  const onB = (r: Pose): Pose => ({ pos: [r.pos[0], r.pos[1] + binderTop(r.pos[0], r.pos[2], binderOpen, has("binder")), r.pos[2]], rot: r.rot });
  held("phone", onB(REST.phone), (p) => <AlphaPhone pos={p.pos} rot={p.rot} t={phoneT} notes={3} />, { rot0: [0, 0, 0], tumble: 0, speed: A("phone")?.speed ?? 0.75, bounce: 0.01, seed: 31 }, PHONE26.h / 2);
  held("watch", watchRest, (p) => <SmartWatch pos={p.pos} rot={p.rot} t={f} band={f < (A("watch")?.f ?? -1e9) + 4 ? 0.6 : 0} />, { rot0: [Math.PI / 2, Math.PI / 2, 0], tumble: 0, bounce: 0.006, seed: 32 }, 0.05);
  held("glasses", onB(REST.glasses), (p) => <SmartGlasses pos={p.pos} rot={p.rot} fold={0.95} rec={f < (A("glasses")?.f ?? -1e9) ? 1 : 0} f={f} />, { rot0: [0, 0, 0], tumble: 0, bounce: 0.006, seed: 33 }, 0.012);
  return <>{out}</>;
};

// ================================================================ <TeacherDesk>
export type TeacherDeskProps = {
  pos?: V3; rotY?: number; era?: Era4;
  drawer?: number; shake?: number;
  contents?: Item[]; arrive?: Partial<Record<Item, ArriveArg>>;
  spin?: number; binderOpen?: number; dress?: boolean;
  laptop?: { screen?: "chat" | "off" | "blocked" | "login"; t?: number; blockAt?: number } | null;
  phoneT?: number;              // local frame of the dropped phone's lock screen
  wood?: string; inner?: string;
};
export const TeacherDesk: React.FC<TeacherDeskProps> = (p) => {
  const st = useStage();
  const f = st.f;
  const { pos = [0, 0, 0], rotY = 0, era = "e26", drawer = 0, shake = 0, spin = 2.6, binderOpen = 1, dress = true, wood = "#c8925a", inner = "#e7c99a" } = p;
  const items = useMemo(() => new Set(p.contents ?? contentsFor(era)), [p.contents, era]);
  const jx = shake * 0.0035 * Math.sin(f * 2.9), jy = shake * 0.0014 * Math.abs(Math.sin(f * 3.7)), jr = shake * 0.004 * Math.sin(f * 2.3);
  const o = drawerOrigin(drawer);
  const showInside = drawer > 0.02 || Object.values(p.arrive ?? {}).some((a) => { const r = arr(a); return r ? f >= r.f - 16 && f < r.f + 30 : false; });
  return (
    <group position={[pos[0] + jx, pos[1] + jy, pos[2]]} rotation-y={rotY + jr}>
      <DeskBody wood={wood} drawerOpen={drawer} />
      <group position={o}>
        <DrawerBox wood={wood} inner={inner} />
        {showInside ? <Contents items={items} f={f} arrive={p.arrive ?? {}} spin={spin} binderOpen={binderOpen} deskRotY={rotY} phoneT={p.phoneT ?? f} /> : null}
      </group>
      {dress ? <TopDressing era={era} shake={shake} f={f} laptop={p.laptop} /> : null}
    </group>
  );
};
void BINDER;
