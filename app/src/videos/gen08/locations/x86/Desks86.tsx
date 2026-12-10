// Video 08 / 1986: the student desks + chairs of video 04's 1985 set, COPIED here and made flicker-proof: the tube legs
// are replaced by solid side plates (the 1.2 cm tubes were sub-pixel at classroom distance and strobed), the chrome is
// matte steel (a metal highlight on a thin tube sparkles), the glides are fat. Everything else is the original design.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { std, useCloth, hash, instanced, mtx } from "../../../gen04/locations/school/parts";
import { NoInk } from "../../../gen01/locations/house/kit";
import { DESK_SPEC } from "../../../gen04/locations/school/layout";
import type { Seat } from "../../../gen04/locations/school/layout";

type Parts = Record<string, THREE.BufferGeometry[]>;
const put = (P: Parts, k: string, g: THREE.BufferGeometry, pos: V3, rot: V3 = [0, 0, 0]) => {
  const q = g.index ? g.toNonIndexed() : g.clone();
  for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a);
  q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  (P[k] ??= []).push(q);
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rbox = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);
const tube = (r: number, len: number) => new THREE.CylinderGeometry(r, r, len, 10);
const tubeAB = (P: Parts, k: string, r: number, a: V3, b: V3) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), L = A.distanceTo(Bv), g = tube(r, L);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()));
  const m = A.clone().add(Bv).multiplyScalar(0.5);
  put(P, k, g, [m.x, m.y, m.z]);
};
const merge = (P: Parts) => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, mergeGeometries(v, false)!]));
const S = DESK_SPEC.e85;

function deskParts(): Parts {
  const P: Parts = {}, T = S.top, W = S.w, D = S.d;
  put(P, "top", rbox(W, 0.028, D, 0.006), [0, T - 0.014, 0]);
  put(P, "edge", box(W + 0.006, 0.02, D + 0.006), [0, T - 0.018, 0]);
  put(P, "box", box(W - 0.06, 0.012, D - 0.08), [0, T - 0.15, 0]);
  put(P, "box", box(W - 0.06, 0.13, 0.012), [0, T - 0.09, -D / 2 + 0.05]);
  for (const x of [-1, 1]) put(P, "box", box(0.012, 0.13, D - 0.08), [x * (W / 2 - 0.03), T - 0.09, 0]);
  // steel side frames as solid plates (a sled frame) instead of four thin tubes + rails: fewer sub-pixel edges for the camera glide
  for (const x of [-1, 1]) { put(P, "frame", box(0.034, T - 0.03, D - 0.06), [x * (W / 2 - 0.03), (T - 0.03) / 2, 0]); put(P, "dark", box(0.05, 0.02, D - 0.02), [x * (W / 2 - 0.03), 0.01, 0]); }
  return P;
}
function chairParts(): Parts {
  const P: Parts = {}, H = S.seatH, SD = S.seatD, SW = 0.38;
  const shell = new THREE.BoxGeometry(SW, 0.02, SD, 6, 1, 6), sp = shell.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); sp.setY(i, sp.getY(i) + 0.03 * (x / SW) ** 2 * 4 - 0.012 * Math.max(0, -z / SD)); }
  shell.computeVertexNormals();
  put(P, "seat", shell, [0, H, 0]);
  const back = new THREE.BoxGeometry(SW - 0.02, 0.24, 0.018, 6, 2, 1), bp = back.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setZ(i, bp.getZ(i) + 0.05 * (x / SW) ** 2 * 4); }
  back.computeVertexNormals();
  put(P, "seat", back, [0, H + 0.3, SD / 2 + 0.02], [-0.12, 0, 0]);
  for (const x of [-1, 1]) {
    tubeAB(P, "frame", 0.028, [x * (SW / 2 - 0.03), 0, -SD / 2 + 0.03], [x * (SW / 2 - 0.03), H - 0.012, -SD / 2 + 0.05]);
    tubeAB(P, "frame", 0.028, [x * (SW / 2 - 0.03), 0, SD / 2 - 0.02], [x * (SW / 2 - 0.03), H + 0.2, SD / 2 + 0.03]);
    put(P, "dark", tube(0.036, 0.03), [x * (SW / 2 - 0.03), 0.015, -SD / 2 + 0.03]);
    put(P, "dark", tube(0.036, 0.03), [x * (SW / 2 - 0.03), 0.015, SD / 2 - 0.02]);
  }
  return P;
}
const CHAIR_COLS = ["#d0742e", "#8a5a34", "#c89a3a"];

export const Desks86: React.FC<{ seats: Seat[]; hide?: number[] }> = ({ seats, hide = [] }) => {
  const wood = useCloth("dark_wood", "#c89a66", 0.6, 0.5, { roughnessValue: 0.6 });
  const objs = useMemo(() => {
    if (!wood) return null;
    const dp = merge(deskParts()), cp = merge(chairParts());
    const mats: Record<string, THREE.Material> = { top: wood, edge: std("#6a4a2e", 0.55), box: std("#6a4a32", 0.6, 0.2), frame: std("#a8a8a4", 0.55, 0.3), dark: std("#2a2622", 0.8), seat: std("#ffffff", 0.6) };
    const vis = seats.filter((s) => !hide.includes(s.i));
    const deskM = vis.map((s) => mtx(s.desk, s.rotY));
    const chairM = vis.map((s) => {
      const k = hash(s.i, 7), out = 0.02 + k * 0.12, fx = -Math.sin(s.rotY), fz = -Math.cos(s.rotY);
      return mtx([s.chair[0] - fx * out + (hash(s.i, 8) - 0.5) * 0.05, 0, s.chair[2] - fz * out], s.rotY + (hash(s.i, 9) - 0.5) * 0.3);
    });
    const chairCols = vis.map((s) => new THREE.Color(CHAIR_COLS[Math.floor(hash(s.i, 11) * CHAIR_COLS.length)]));
    const out: { k: string; o: THREE.InstancedMesh }[] = [];
    for (const [k, g] of Object.entries(dp)) out.push({ k, o: instanced(g, mats[k], deskM) });
    for (const [k, g] of Object.entries(cp)) out.push({ k, o: instanced(g, mats[k], chairM, k === "seat" ? chairCols : undefined) });
    return out;
  }, [wood, seats, hide.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!objs) return null;
  // the thin steel legs / glides get no ink outline: a 1-3 px line on a tube strobes when the camera glides
  return <group>{objs.map(({ k, o }, i) => (k === "frame" || k === "dark" ? <NoInk key={i}><primitive object={o} dispose={null} /></NoInk> : <primitive key={i} object={o} dispose={null} />))}</group>;
};
