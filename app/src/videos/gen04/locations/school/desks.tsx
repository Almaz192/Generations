// Video 04 classroom furniture per era, instanced over the seats of layout.ts classSeats(era): one instanced mesh per
// material for all desks and one for all chairs. Desk-local frame: origin = desk centre on the floor, the sitter on the
// +z side (book box opens toward +z); chair-local: origin = chair centre on the floor, its back at +z.
//   e68  wooden lift-lid desk (slanted lid, pencil groove, inkwell hole, book box), dark tubular iron frame; a wooden
//        chair on a steel frame
//   e85  wood-grain laminate top, brown steel book box + tube legs; harvest-orange / brown molded chair, chrome legs
//   e99  tan laminate top with grey edge, grey book box + legs; blue molded chair
//   e07  like e99 in beige / maroon
//   e17  white laminate tops pushed into pods of four, grey legs, no box; bright molded chairs (teal / orange / lime)
//   e26  light birch tops, white sled frames; grey task chairs with a perforated back
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { std, useCloth, hash, instanced, mtx } from "./parts";
import { ClassEra, DESK_SPEC, Seat } from "./layout";

type Parts = Record<string, THREE.BufferGeometry[]>;
const put = (P: Parts, k: string, g: THREE.BufferGeometry, pos: V3, rot: V3 = [0, 0, 0]) => {
  const q = g.index ? g.toNonIndexed() : g.clone();
  for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a);
  q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  (P[k] ??= []).push(q);
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rbox = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);
const tube = (r: number, len: number) => new THREE.CylinderGeometry(r, r, len, 8);
/** a tube from a to b */
const tubeAB = (P: Parts, k: string, r: number, a: V3, b: V3) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), L = A.distanceTo(Bv), g = tube(r, L);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()));
  const m = A.clone().add(Bv).multiplyScalar(0.5);
  put(P, k, g, [m.x, m.y, m.z]);
};
const merge = (P: Parts) => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, mergeGeometries(v, false)!]));

// ---------------------------------------------------------------- desks
function deskParts(era: ClassEra): Parts {
  const s = DESK_SPEC[era], P: Parts = {}, T = s.top, W = s.w, D = s.d;
  if (era === "e68") {
    put(P, "top", rbox(W, 0.026, D, 0.008), [0, T, 0], [0.06, 0, 0]);                       // lid slanted toward the sitter
    put(P, "top", box(W, 0.024, 0.07), [0, T + 0.018, -D / 2 + 0.03]);                      // the flat strip at the far edge
    put(P, "dark", box(W * 0.8, 0.006, 0.014), [0, T + 0.031, -D / 2 + 0.04]);                // pencil groove
    put(P, "dark", new THREE.CylinderGeometry(0.018, 0.018, 0.006, 14), [W / 2 - 0.06, T + 0.031, -D / 2 + 0.035]);   // inkwell hole
    put(P, "top", box(W - 0.02, 0.15, D - 0.04), [0, T - 0.09, -0.01]);                      // book box
    for (const x of [-1, 1]) {                                                                // iron side frames
      tubeAB(P, "frame", 0.014, [x * (W / 2 - 0.04), 0, -D / 2 + 0.04], [x * (W / 2 - 0.04), T - 0.17, -D / 2 + 0.06]);
      tubeAB(P, "frame", 0.014, [x * (W / 2 - 0.04), 0, D / 2 - 0.04], [x * (W / 2 - 0.04), T - 0.17, D / 2 - 0.06]);
      put(P, "frame", box(0.03, 0.02, D), [x * (W / 2 - 0.04), 0.012, 0]);
    }
    return P;
  }
  if (era === "e17" || era === "e26") {
    put(P, "top", rbox(W, 0.03, D, era === "e26" ? 0.01 : 0.006), [0, T - 0.015, 0]);
    put(P, "edge", box(W + 0.004, 0.012, 0.012), [0, T - 0.02, D / 2 - 0.004]);
    if (era === "e26") {
      for (const x of [-1, 1]) { put(P, "frame", box(0.03, 0.03, D - 0.06), [x * (W / 2 - 0.05), 0.015, 0]); tubeAB(P, "frame", 0.016, [x * (W / 2 - 0.05), 0.03, 0], [x * (W / 2 - 0.05), T - 0.03, 0]); put(P, "frame", box(0.03, 0.03, D - 0.1), [x * (W / 2 - 0.05), T - 0.045, 0]); }
      put(P, "frame", box(W - 0.1, 0.025, 0.02), [0, T - 0.05, -D / 2 + 0.06]);
      put(P, "dark", box(W - 0.14, 0.012, D * 0.55), [0, T - 0.12, -0.04]);                 // under-top shelf
    } else {
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(P, "frame", tube(0.014, T - 0.03), [x * (W / 2 - 0.04), (T - 0.03) / 2, z * (D / 2 - 0.04)]);
      put(P, "frame", box(W - 0.08, 0.02, 0.02), [0, T - 0.05, -D / 2 + 0.04]);
    }
    return P;
  }
  // e85 / e99 / e07: laminate top, steel book box under it, tubular legs with glides
  put(P, "top", rbox(W, 0.028, D, 0.006), [0, T - 0.014, 0]);
  put(P, "edge", box(W + 0.006, 0.02, D + 0.006), [0, T - 0.018, 0]);
  put(P, "box", box(W - 0.06, 0.012, D - 0.08), [0, T - 0.15, 0]);                          // book box bottom
  put(P, "box", box(W - 0.06, 0.13, 0.012), [0, T - 0.09, -D / 2 + 0.05]);                   // its back (toward the board)
  for (const x of [-1, 1]) put(P, "box", box(0.012, 0.13, D - 0.08), [x * (W / 2 - 0.03), T - 0.09, 0]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { put(P, "frame", tube(0.012, T - 0.04), [x * (W / 2 - 0.035), (T - 0.04) / 2, z * (D / 2 - 0.035)]); put(P, "dark", tube(0.016, 0.02), [x * (W / 2 - 0.035), 0.01, z * (D / 2 - 0.035)]); }
  for (const x of [-1, 1]) put(P, "frame", box(0.016, 0.016, D - 0.07), [x * (W / 2 - 0.035), 0.16, 0]);
  return P;
}

// ---------------------------------------------------------------- chairs
function chairParts(era: ClassEra): Parts {
  const s = DESK_SPEC[era], P: Parts = {}, H = s.seatH, SD = s.seatD, SW = 0.38;
  if (era === "e68") {
    put(P, "seat", rbox(SW, 0.022, SD, 0.006), [0, H, 0]);
    put(P, "seat", rbox(SW - 0.02, 0.09, 0.018, 0.006), [0, H + 0.33, SD / 2 - 0.02], [-0.1, 0, 0]);
    put(P, "seat", rbox(SW - 0.04, 0.05, 0.016, 0.005), [0, H + 0.2, SD / 2 - 0.03], [-0.08, 0, 0]);
    for (const x of [-1, 1]) {
      tubeAB(P, "frame", 0.011, [x * (SW / 2 - 0.03), 0, -SD / 2 + 0.03], [x * (SW / 2 - 0.03), H - 0.01, -SD / 2 + 0.04]);
      tubeAB(P, "frame", 0.011, [x * (SW / 2 - 0.03), 0, SD / 2 - 0.02], [x * (SW / 2 - 0.03), H + 0.38, SD / 2 - 0.03 + 0.04]);
    }
    return P;
  }
  if (era === "e26") {
    // task chair: seat pad + perforated-look back shell, a 5-star base on casters
    put(P, "seat", rbox(0.42, 0.06, 0.4, 0.025), [0, H - 0.02, 0]);
    put(P, "seat", rbox(0.4, 0.4, 0.035, 0.03), [0, H + 0.34, SD / 2 + 0.02], [-0.14, 0, 0]);
    put(P, "frame", tube(0.022, H - 0.12), [0, (H - 0.12) / 2 + 0.06, 0]);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(P, "frame", box(0.03, 0.025, 0.28), [Math.sin(a) * 0.14, 0.05, Math.cos(a) * 0.14], [0, a, 0]); put(P, "dark", new THREE.SphereGeometry(0.022, 8, 6), [Math.sin(a) * 0.27, 0.022, Math.cos(a) * 0.27]); }
    tubeAB(P, "frame", 0.012, [0, H - 0.04, SD / 2 - 0.04], [0, H + 0.18, SD / 2 + 0.02]);
    return P;
  }
  // molded plastic shell (one piece seat + back) on a tube frame
  const shell = new THREE.BoxGeometry(SW, 0.02, SD, 6, 1, 6), sp = shell.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); sp.setY(i, sp.getY(i) + 0.03 * (x / SW) ** 2 * 4 - 0.012 * Math.max(0, -z / SD)); }
  shell.computeVertexNormals();
  put(P, "seat", shell, [0, H, 0]);
  const back = new THREE.BoxGeometry(SW - 0.02, 0.24, 0.018, 6, 2, 1), bp = back.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setZ(i, bp.getZ(i) + 0.05 * (x / SW) ** 2 * 4); }
  back.computeVertexNormals();
  put(P, "seat", back, [0, H + 0.3, SD / 2 + 0.02], [-0.12, 0, 0]);
  for (const x of [-1, 1]) {
    tubeAB(P, "frame", 0.01, [x * (SW / 2 - 0.03), 0, -SD / 2 + 0.03], [x * (SW / 2 - 0.03), H - 0.012, -SD / 2 + 0.05]);
    tubeAB(P, "frame", 0.01, [x * (SW / 2 - 0.03), 0, SD / 2 - 0.02], [x * (SW / 2 - 0.03), H + 0.2, SD / 2 + 0.03]);
    put(P, "dark", tube(0.013, 0.015), [x * (SW / 2 - 0.03), 0.008, -SD / 2 + 0.03]);
    put(P, "dark", tube(0.013, 0.015), [x * (SW / 2 - 0.03), 0.008, SD / 2 - 0.02]);
  }
  return P;
}

// ---------------------------------------------------------------- era palettes
const CHAIR_COLS: Record<ClassEra, string[]> = {
  e68: ["#b88a58"], e85: ["#d0742e", "#8a5a34", "#c89a3a"], e99: ["#2f5aa8", "#2f5aa8", "#3a68b8"], e07: ["#7a2a34", "#2f4a7a"],
  e17: ["#2fb5a5", "#f08a3a", "#9ad04a", "#f2c04a"], e26: ["#5a6068", "#6a7078"],
};
type DeskLook = { top: string; topTex?: boolean; edge: string; box: string; frame: string; frameMetal: number; dark: string; seatTex?: boolean };
const LOOK: Record<ClassEra, DeskLook> = {
  e68: { top: "#c99a62", topTex: true, edge: "#8a5a34", box: "#8a5a34", frame: "#2a2e2a", frameMetal: 0.5, dark: "#1e1a16", seatTex: true },
  e85: { top: "#c89a66", topTex: true, edge: "#6a4a2e", box: "#6a4a32", frame: "#c8c8c4", frameMetal: 0.85, dark: "#2a2622" },
  e99: { top: "#d8bf94", topTex: true, edge: "#7a7e86", box: "#8a8e96", frame: "#9a9ea6", frameMetal: 0.6, dark: "#2a2a2e" },
  e07: { top: "#d8c49c", topTex: true, edge: "#5a4a44", box: "#7a7470", frame: "#8a8a8e", frameMetal: 0.6, dark: "#2a2a2e" },
  e17: { top: "#f0eee8", edge: "#9aa0a6", box: "#9aa0a6", frame: "#8e949a", frameMetal: 0.6, dark: "#2a2a2e" },
  e26: { top: "#e2c9a0", topTex: true, edge: "#f4f2ee", box: "#f4f2ee", frame: "#f2f2f0", frameMetal: 0.2, dark: "#3a3e44" },
};

export type DesksProps = { era: ClassEra; seats: Seat[]; hide?: number[]; hideChairs?: number[]; pull?: number };
/** all student desks + chairs of an era over `seats` (hide = seat indices without desk / chair) */
export const Desks: React.FC<DesksProps> = ({ era, seats, hide = [], hideChairs = [], pull = 1 }) => {
  const L = LOOK[era];
  const wood = useCloth("dark_wood", L.top, 0.6, 0.5, { roughnessValue: era === "e68" ? 0.7 : 0.55 });
  const objs = useMemo(() => {
    if (!wood) return null;
    const dp = merge(deskParts(era)), cp = merge(chairParts(era));
    const mats: Record<string, THREE.Material> = {
      top: L.topTex ? wood : std(L.top, 0.45), edge: std(L.edge, 0.5), box: std(L.box, 0.5, 0.35), frame: std(L.frame, 0.35, L.frameMetal), dark: std(L.dark, 0.7),
      seat: era === "e68" ? wood : era === "e26" ? std("#ffffff", 0.85) : std("#ffffff", 0.42),
    };
    const vis = seats.filter((s) => !hide.includes(s.i)), visC = seats.filter((s) => !hideChairs.includes(s.i));
    const deskM = vis.map((s) => mtx(s.desk, s.rotY));
    const chairM = visC.map((s) => {
      const k = hash(s.i, 7), out = (0.02 + k * 0.12) * pull, fx = -Math.sin(s.rotY), fz = -Math.cos(s.rotY);
      return mtx([s.chair[0] - fx * out + (hash(s.i, 8) - 0.5) * 0.05, 0, s.chair[2] - fz * out], s.rotY + (hash(s.i, 9) - 0.5) * 0.3 * pull);
    });
    const cc = CHAIR_COLS[era], chairCols = visC.map((s) => new THREE.Color(cc[Math.floor(hash(s.i, 11) * cc.length)]));
    const out: THREE.InstancedMesh[] = [];
    for (const [k, g] of Object.entries(dp)) out.push(instanced(g, mats[k], deskM));
    for (const [k, g] of Object.entries(cp)) out.push(instanced(g, mats[k], chairM, k === "seat" && era !== "e68" ? chairCols : undefined));
    return out;
  }, [wood, era, seats, hide.join(","), hideChairs.join(","), pull]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!objs) return null;
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

/** the teacher's chair (era) next to the teacher-desk mark, for the stand-in / the room when the desk is shown */
export const TeacherChair: React.FC<{ era: ClassEra; pos: V3; rotY?: number }> = ({ era, pos, rotY = 0 }) => {
  const wood = useCloth("dark_wood", "#a87a4a", 0.5, 0.5);
  const g = useMemo(() => {
    const P: Parts = {};
    if (era === "e68" || era === "e85") {
      put(P, "wood", rbox(0.46, 0.04, 0.44, 0.01), [0, 0.46, 0]);
      put(P, "wood", rbox(0.42, 0.22, 0.03, 0.01), [0, 0.78, 0.2], [-0.12, 0, 0]);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(P, "wood", box(0.04, 0.46, 0.04), [x * 0.19, 0.23, z * 0.18]);
      for (const x of [-1, 1]) put(P, "wood", box(0.035, 0.36, 0.035), [x * 0.18, 0.64, 0.2], [-0.12, 0, 0]);
    } else {
      put(P, "pad", rbox(0.48, 0.08, 0.46, 0.03), [0, 0.48, 0]);
      put(P, "pad", rbox(0.46, 0.5, 0.06, 0.03), [0, 0.86, 0.22], [-0.12, 0, 0]);
      put(P, "metal", tube(0.025, 0.36), [0, 0.26, 0]);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(P, "metal", box(0.03, 0.025, 0.3), [Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15], [0, a, 0]); }
    }
    return merge(P);
  }, [era]);
  const m = useMemo(() => ({ pad: std(era === "e99" || era === "e07" ? "#2a3a5a" : "#2c2e32", 0.85), metal: std("#3a3c40", 0.4, 0.6) }), [era]);
  if (!wood) return null;
  const mats: Record<string, THREE.Material> = { wood, ...m };
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, geo]) => <mesh key={k} geometry={geo} material={mats[k]} castShadow receiveShadow />)}</group>;
};
