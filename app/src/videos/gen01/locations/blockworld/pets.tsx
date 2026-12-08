// Blocky pets (our own simple designs): a cube dog, a cube cat and a cube dragon. Built from bevelled boxes with a
// brush-drawn face on the head's front. They hover beside Alpha like game pets (placed relative to the camera so
// they never cover his face), bob, wag / flap, and pop in with a squash-and-stretch.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { ATLAS, mat, vox } from "./kit";
import type { V3 } from "./kit";
import { BLOCK } from "./layout";
import * as TX from "./textures";

export type PetKind = TX.PetKind;
/** squash-pop at frame f for something appearing at `at`: [y scale, xz scale] (0 before) */
export function petPop(f: number, at: number): [number, number] {
  const t = Math.floor(f - at);
  if (t < 0) return [0, 0];
  const SY = [0.35, 1.5, 1.28, 0.72, 0.86, 1.07, 1.02, 1], SX = [0.35, 0.68, 0.84, 1.28, 1.14, 0.96, 0.99, 1];
  return t < SY.length ? [SY[t], SX[t]] : [1, 1];
}
/** pet slots beside Alpha, relative to the camera: [right, toward camera, up] in metres from Alpha's soles */
export const PET_SLOTS: Record<PetKind, V3> = { dog: [-0.7, 0.32, 0.04], cat: [0.7, 0.34, 0.02], dragon: [-0.62, -0.18, 1.3] };

type Rig = { root: THREE.Group; body: THREE.Group; tail?: THREE.Object3D; wings?: [THREE.Object3D, THREE.Object3D] };
function build(kind: PetKind): Rig {
  const fl = TX.fleck(), M = new Map<string, THREE.Material>();
  const m = (c: string) => { let x = M.get(c); if (!x) { x = mat(fl, { color: c, roughness: 0.8 }); M.set(c, x); } return x; };
  const head = mat(TX.petFace(kind), { roughness: 0.75 });
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const box = (g: THREE.Object3D, w: number, h: number, d: number, c: string | THREE.Material, p: V3, r: V3 = [0, 0, 0], bev = 0.035, atlas = false) => {
    const mesh = new THREE.Mesh(vox(w, h, d, bev, atlas ? ATLAS.head : null, 1), typeof c === "string" ? m(c) : c);
    mesh.position.set(...p); mesh.rotation.set(...r); mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const pivot = (p: V3) => { const g = new THREE.Group(); g.position.set(...p); body.add(g); return g; };
  const fur = TX.PET_FUR[kind];
  const rig: Rig = { root, body };
  if (kind === "dog") {
    box(body, 0.36, 0.3, 0.5, fur, [0, 0.33, 0], [0, 0, 0], 0.06);
    box(body, 0.38, 0.34, 0.34, head, [0, 0.63, 0.24], [0, 0, 0], 0.07, true);
    for (const s of [-1, 1]) box(body, 0.09, 0.22, 0.16, "#8a5530", [s * 0.215, 0.6, 0.22], [0, 0, s * 0.28]);
    for (const [x, z] of [[-0.11, 0.16], [0.11, 0.16], [-0.11, -0.16], [0.11, -0.16]]) box(body, 0.11, 0.2, 0.11, "#d08f45", [x, 0.1, z]);
    const t = pivot([0, 0.42, -0.24]); box(t, 0.07, 0.07, 0.24, "#d08f45", [0, 0.05, -0.1], [-0.6, 0, 0], 0.02);
    rig.tail = t;
  } else if (kind === "cat") {
    box(body, 0.3, 0.26, 0.44, fur, [0, 0.3, 0], [0, 0, 0], 0.05);
    box(body, 0.24, 0.06, 0.3, "#ffe2b8", [0, 0.17, 0.02], [0, 0, 0], 0.02);
    box(body, 0.34, 0.3, 0.3, head, [0, 0.56, 0.2], [0, 0, 0], 0.07, true);
    for (const s of [-1, 1]) box(body, 0.11, 0.11, 0.06, fur, [s * 0.1, 0.72, 0.2], [0, 0, Math.PI / 4], 0.015);
    for (const [x, z] of [[-0.09, 0.14], [0.09, 0.14], [-0.09, -0.14], [0.09, -0.14]]) box(body, 0.09, 0.18, 0.09, "#e0892e", [x, 0.09, z]);
    const t = pivot([0, 0.38, -0.21]); box(t, 0.065, 0.36, 0.065, "#e0892e", [0, 0.17, -0.04], [-0.25, 0, 0], 0.02);
    rig.tail = t;
  } else {
    box(body, 0.34, 0.32, 0.46, fur, [0, 0.34, 0], [0, 0, 0], 0.07);
    box(body, 0.24, 0.22, 0.04, "#c9f08a", [0, 0.32, 0.235], [0, 0, 0], 0.015);
    box(body, 0.32, 0.28, 0.3, head, [0, 0.62, 0.22], [0, 0, 0], 0.07, true);
    box(body, 0.2, 0.12, 0.14, "#5fd67c", [0, 0.54, 0.42], [0, 0, 0], 0.04);
    for (const s of [-1, 1]) box(body, 0.06, 0.15, 0.06, "#ffd23a", [s * 0.09, 0.81, 0.16], [-0.35, 0, s * 0.2], 0.015);
    for (const z of [0.1, -0.05, -0.2]) box(body, 0.06, 0.09, 0.07, "#ffd23a", [0, 0.53, z], [0, 0, Math.PI / 4], 0.015);
    for (const [x, z] of [[-0.11, 0.14], [0.11, 0.14], [-0.11, -0.14], [0.11, -0.14]]) box(body, 0.1, 0.16, 0.1, "#3aa858", [x, 0.12, z]);
    const t = pivot([0, 0.3, -0.23]);
    box(t, 0.13, 0.13, 0.2, fur, [0, 0, -0.08], [0.2, 0, 0], 0.03); box(t, 0.08, 0.08, 0.2, fur, [0, -0.06, -0.24], [0.4, 0, 0], 0.02);
    box(t, 0.06, 0.1, 0.06, "#ffd23a", [0, -0.05, -0.36], [0, 0, Math.PI / 4], 0.015);
    rig.tail = t;
    const w = [-1, 1].map((s) => { const p = pivot([s * 0.17, 0.48, -0.02]); box(p, 0.44, 0.03, 0.3, "#8a63f2", [s * 0.22, 0, 0], [0, 0, 0], 0.012); box(p, 0.42, 0.035, 0.05, "#5a3fc0", [s * 0.21, 0.005, 0.14], [0, 0, 0], 0.012); return p; });
    rig.wings = [w[0], w[1]];
  }
  return rig;
}

export type PetsProps = {
  petsAt: number | null;          // frame the first pet pops (absolute)
  gap?: number;                   // frames between pops (default 9)
  order?: PetKind[];              // default dog, dragon, cat
  at?: V3;                        // Alpha's soles (default BLOCK.pedestalTop)
  scale?: number;                 // default 0.78 (dog ~0.6 m tall next to the 1.25 m card)
};
export const Pets: React.FC<PetsProps> = ({ petsAt, gap = 9, order = ["dog", "dragon", "cat"], at = BLOCK.pedestalTop, scale = 0.78 }) => {
  const st = useStage(), f = st.f, cam = st.cam;
  const rigs = useMemo(() => Object.fromEntries((["dog", "cat", "dragon"] as PetKind[]).map((k) => [k, build(k)])) as Record<PetKind, Rig>, []);
  let dx = cam.pos[0] - at[0], dz = cam.pos[2] - at[2];
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const rx = dz, rz = -dx, face = Math.atan2(dx, dz);
  (["dog", "cat", "dragon"] as PetKind[]).forEach((k) => {
    const r = rigs[k], i = order.indexOf(k);
    const [sy, sx] = petsAt === null || i < 0 ? [0, 0] : petPop(f, petsAt + i * gap);
    r.root.visible = sy > 0;
    if (!r.root.visible) return;
    const [a, b, c] = PET_SLOTS[k], ph = i * 2.1;
    const bob = 0.06 * Math.sin(f * 0.16 + ph) + (k === "dragon" ? 0.05 * Math.sin(f * 0.32) : 0);
    r.root.position.set(at[0] + rx * a + dx * b, at[1] + c + bob, at[2] + rz * a + dz * b);
    r.root.rotation.set(0, face + (a < 0 ? 0.55 : -0.55) + 0.12 * Math.sin(f * 0.07 + ph), 0);
    r.root.scale.set(sx * scale, sy * scale, sx * scale);
    r.body.rotation.z = 0.06 * Math.sin(f * 0.13 + ph);
    if (r.tail) { r.tail.rotation.y = 0.5 * Math.sin(f * (k === "dog" ? 0.9 : 0.3) + ph); }
    if (r.wings) { const w = 0.25 + 0.55 * Math.sin(f * 0.75); r.wings[0].rotation.z = -w; r.wings[1].rotation.z = w; }
  });
  return <group>{(["dog", "cat", "dragon"] as PetKind[]).map((k) => <primitive key={k} object={rigs[k].root} dispose={null} />)}</group>;
};
