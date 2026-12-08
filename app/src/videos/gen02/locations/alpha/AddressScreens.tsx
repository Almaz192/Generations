// Piece 4: "At nine p.m., the president addresses the nation." The live address ("PRESIDENTIAL ADDRESS" + red LIVE box
// with a blinking dot, the eagle emblem, the kid president talking at the podium) on screens in four quick places:
//   "living" a blocky living room: three citizens on the sofa, the middle one holds the tablet (over-the-shoulder)
//   "office" a late-night office: a citizen at the desk, the tablet on a stand, the night towers in the window
//   "car"    inside a blocky car at night: the tablet on the dash mount, the road, lamps and lit buildings rushing past
//   "plaza"  a packed screen-plaza (Times-Square-like, our own ads only): giant screens on the towers, a news zipper,
//            a crowd watching on their own tablets
// <AddressScreens t place/>: t = local frame (the broadcast talks from 0; pass sixAt to start the 6-7 gesture on air).
// Each set is built around the origin; ADDRESS_CAMS[place](f0, f1) gives its tested camera; ADDRESS_RIG[place] the light.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { LookRig } from "../../../../engine/rig";
import type { RigProps } from "../../../../engine/rig";
import type { CamKey } from "../../../../engine/camera";
import { ATLAS, HIDDEN, Pool, TX, Xf, hash, liveMesh, mat, screenMat, vox } from "./common";
import type { V3 } from "./common";
import { Citizens, citizensAt, crowdRect, idlePose, cheerPose } from "./citizens";
import type { Citizen, CitPose } from "./citizens";
import { adTex, broadcastTex, nightViewTex, pictureTex, plankTex, rugTex, wallTex, zipperTex } from "./sets";
import { NightSky, facadeTex, FLOOR_H } from "./world";

export type AddressPlace = "living" | "office" | "car" | "plaza";
const prim = (o: THREE.Object3D, k?: string | number) => <primitive key={k} object={o} dispose={null} />;

/** small builder: bevelled boxes into a group */
function builder() {
  const g = new THREE.Group();
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, o: { rx?: number; ry?: number; rz?: number; r?: number; shadow?: boolean } = {}) => {
    const me = new THREE.Mesh(vox(w, h, d, o.r ?? Math.min(0.04, w * 0.2, h * 0.2, d * 0.2), null, 1), m);
    me.position.set(x, y, z); me.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    me.castShadow = o.shadow ?? true; me.receiveShadow = true; g.add(me); return me;
  };
  const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0, rx = 0) => {
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(x, y, z); me.rotation.set(rx, ry, 0, "YXZ"); me.receiveShadow = true; g.add(me); return me;
  };
  return { g, box, plane };
}
const M = (color: string, rough = 0.8, metal = 0) => mat(TX.fleck(), { roughness: rough, metalness: metal, color });
const light = (g: THREE.Group, color: string, i: number, d: number, x: number, y: number, z: number) => { const L = new THREE.PointLight(color, i, d, 1.5); L.position.set(x, y, z); g.add(L); return L; };

// ---------------------------------------------------------------- cameras and light
export const ADDRESS_CAMS: Record<AddressPlace, (f0: number, f1: number) => CamKey[]> = {
  living: (f0) => [{ f: f0, pos: [0.74, 1.5, 0.62], look: [0.16, 1.08, -0.56], fov: 44, push: 0.3 }],
  office: (f0) => [{ f: f0, pos: [0.95, 1.62, 1.25], look: [0.08, 0.98, -0.78], fov: 38, push: 0.3 }],
  car: (f0) => [{ f: f0, pos: [0.1, 1.43, 0.55], look: [0.12, 1.22, -0.85], fov: 46, push: 0.25 }],
  plaza: (f0) => [{ f: f0, pos: [0.9, 2.5, 9.6], look: [0.1, 7.2, -15], fov: 56, push: 0.15 }],
};
export const ADDRESS_RIG: Record<AddressPlace, Partial<RigProps>> = {
  living: { keyColor: "#ffd9a8", keyI: 0.6, az: 140, el: 40, sky: "#7a6a90", ground: "#3a2a22", fillI: 0.55, bg: "#141a33", fog: undefined, envI: 0.2, shadowSize: 5, target: [0, 0.8, -0.8] },
  office: { keyColor: "#bcd0ff", keyI: 0.6, az: 150, el: 45, sky: "#6a7aa0", ground: "#2a2a34", fillI: 0.5, bg: "#141a33", fog: undefined, envI: 0.2, shadowSize: 5, target: [0, 0.8, -0.8] },
  car: { keyColor: "#a9bfff", keyI: 0.5, az: 160, el: 35, sky: "#3a4a8a", ground: "#141822", fillI: 0.45, bg: "#0d1535", fog: ["#141c40", 20, 110], envI: 0.2, shadowSize: 4, target: [0, 1, -1] },
  plaza: { keyColor: "#a9bfff", keyI: 0.9, az: 150, el: 50, sky: "#5a4cb0", ground: "#1a1430", fillI: 0.8, bg: "#0d1535", fog: ["#1a1840", 30, 140], envI: 0.25, shadowSize: 14, target: [0, 2, -4] },
};
export const AddressRig: React.FC<{ place: AddressPlace } & Partial<RigProps>> = ({ place, ...p }) => <LookRig look="game" {...ADDRESS_RIG[place]} {...p} />;

// ---------------------------------------------------------------- living room
const Living: React.FC<{ t: number; f: number; tex: THREE.Texture }> = ({ t, f, tex }) => {
  const o = useMemo(() => {
    const { g, box, plane } = builder();
    plane(8, 7, new THREE.MeshStandardMaterial({ map: plankTex(4, 3.5), roughness: 0.75 }), 0, 0, -0.5, 0, -Math.PI / 2);
    const wall = new THREE.MeshStandardMaterial({ map: wallTex(3, 1.2), color: "#e8c9a0", roughness: 0.95 });
    plane(8, 3.2, wall, 0, 1.6, -3.2);
    plane(7, 3.2, wall, -3.6, 1.6, -0.5, Math.PI / 2);
    plane(7, 3.2, wall, 3.6, 1.6, -0.5, -Math.PI / 2);
    plane(1.9, 1.25, screenMat(nightViewTex(1), 1.0), 0.7, 1.65, -3.18);
    const frame = M("#f4f1ea", 0.6);
    box(2.05, 0.08, 0.08, frame, 0.7, 2.31, -3.15); box(2.05, 0.1, 0.12, frame, 0.7, 1.0, -3.13); box(0.08, 1.4, 0.08, frame, -0.27, 1.65, -3.15); box(0.08, 1.4, 0.08, frame, 1.67, 1.65, -3.15); box(0.05, 1.3, 0.05, frame, 0.7, 1.65, -3.15);
    plane(0.95, 0.72, screenMat(pictureTex(), 0.85, { fog: false }), -1.75, 1.75, -3.17);
    // rug, coffee table, sofa (facing -z), lamp, shelf, plant
    plane(2.8, 1.75, new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.95 }), 0, 0.006, -1.3, 0, -Math.PI / 2);
    const wood = M("#8a5a33", 0.7);
    box(1.4, 0.08, 0.7, wood, 0, 0.42, -1.5); for (const [x, z] of [[-0.62, -1.2], [0.62, -1.2], [-0.62, -1.8], [0.62, -1.8]]) box(0.08, 0.38, 0.08, wood, x, 0.19, z);
    box(0.14, 0.16, 0.14, M("#ff6a4d", 0.6), 0.35, 0.54, -1.45); box(0.34, 0.04, 0.26, M("#f4efe2"), -0.3, 0.48, -1.55, { ry: 0.3 });
    const sofa = M("#d9643a", 0.85), sofa2 = M("#c4552e", 0.85);
    box(2.7, 0.36, 0.95, sofa2, 0, 0.2, 0.02); box(0.85, 0.14, 0.82, sofa, -0.88, 0.45, -0.02); box(0.85, 0.14, 0.82, sofa, 0, 0.45, -0.02); box(0.85, 0.14, 0.82, sofa, 0.88, 0.45, -0.02);
    box(2.7, 0.62, 0.26, sofa2, 0, 0.7, 0.45); box(0.26, 0.5, 0.95, sofa2, -1.42, 0.55, 0.02); box(0.26, 0.5, 0.95, sofa2, 1.42, 0.55, 0.02);
    const metal = M("#3a3f4a", 0.4, 0.4);
    box(0.36, 0.05, 0.36, metal, -2.5, 0.03, -2.4); box(0.06, 1.55, 0.06, metal, -2.5, 0.8, -2.4);
    box(0.52, 0.42, 0.52, new THREE.MeshStandardMaterial({ color: "#ffe2b0", emissive: "#ffc27a", emissiveIntensity: 2.2, roughness: 0.9 }), -2.5, 1.72, -2.4, { shadow: false });
    box(1.3, 2.0, 0.42, wood, 2.5, 1.0, -2.95); for (let i = 0; i < 3; i++) box(1.2, 0.05, 0.38, wood, 2.5, 0.45 + i * 0.6, -2.93);
    for (let i = 0; i < 12; i++) box(0.09, 0.32 + hash(i, 3) * 0.1, 0.28, M(["#e5443a", "#3a86ff", "#ffd23a", "#3fbf5a", "#8f5cff"][i % 5]), 2.0 + (i % 6) * 0.17, 0.66 + Math.floor(i / 6) * 0.6, -2.9);
    box(0.4, 0.4, 0.4, M("#b8643a"), -3.0, 0.2, -0.3); for (const [dx, dy, dz] of [[0, 0.65, 0], [0.2, 0.9, 0.1], [-0.18, 0.95, -0.1], [0, 1.2, 0]]) box(0.36, 0.36, 0.36, M("#4fae3a", 0.9), -3.0 + dx, dy, -0.3 + dz);
    light(g, "#ffc27a", 9, 7, -2.5, 1.5, -2.2);
    const glow = light(g, "#bcd4ff", 3, 3, 0, 1.2, -0.8);
    return { g, glow };
  }, []);
  const people = useMemo(() => citizensAt([[-0.95, -0.1, Math.PI + 0.3], [0, -0.1, Math.PI], [0.95, -0.1, Math.PI - 0.3]], 41, 0.12), []);
  const pose = (a: Citizen, i: number): CitPose => i === 1 ? { sit: true, tablet: "watch", tabK: 1, tabX: -0.17, lookDown: 0.25, twist: 0.12 } : { ...idlePose(a, f), sit: true, lookDown: 0.32, twist: i === 0 ? -0.25 : 0.25, bow: 0.12 };
  o.glow.intensity = 2.6 + 0.4 * Math.sin(t * 0.9);
  return <group>{prim(o.g)}<Citizens people={people} pose={pose} screen={tex} screenGain={1.35} /></group>;
};

// ---------------------------------------------------------------- office
const Office: React.FC<{ t: number; f: number; tex: THREE.Texture }> = ({ t, f, tex }) => {
  const o = useMemo(() => {
    const { g, box, plane } = builder();
    plane(8, 7, new THREE.MeshStandardMaterial({ map: wallTex(4, 3.5), color: "#5a6a7a", roughness: 0.95 }), 0, 0, -0.5, 0, -Math.PI / 2);
    const wall = new THREE.MeshStandardMaterial({ map: wallTex(3, 1.2), color: "#c9d2da", roughness: 0.95 });
    plane(8, 3.0, wall, 0, 1.5, -2.2); plane(6, 3.0, wall, -3, 1.5, 0.5, Math.PI / 2); plane(6, 3.0, wall, 3, 1.5, 0.5, -Math.PI / 2);
    plane(3.6, 1.7, screenMat(nightViewTex(2), 1.0), 0.2, 1.65, -2.18);
    const frame = M("#2b2f38", 0.5, 0.3);
    box(3.75, 0.08, 0.1, frame, 0.2, 2.52, -2.15); box(3.75, 0.08, 0.14, frame, 0.2, 0.8, -2.12); for (const x of [-1.6, 0.2, 2.0]) box(0.08, 1.75, 0.08, frame, x, 1.65, -2.15);
    const wood = M("#9a6a3e", 0.65), metal = M("#3a3f4a", 0.45, 0.35);
    box(2.0, 0.08, 0.95, wood, 0, 0.75, -0.7); box(0.06, 0.72, 0.85, metal, -0.95, 0.37, -0.7); box(0.06, 0.72, 0.85, metal, 0.95, 0.37, -0.7); box(1.9, 0.45, 0.04, wood, 0, 0.5, -1.12);
    // tablet stand + the tablet facing the chair
    box(0.08, 0.2, 0.08, metal, 0.1, 0.86, -0.9, { rx: -0.3 }); box(0.3, 0.03, 0.2, metal, 0.1, 0.8, -0.88);
    const tab = box(0.56, 0.4, 0.035, M("#1d2026", 0.4, 0.2), 0.1, 1.04, -0.86, { rx: -0.32 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), screenMat(null, 1.35)); scr.position.set(0, 0, 0.02); tab.add(scr);
    // dark monitor, lamp, mug, papers, cabinet, plant, ceiling panel
    box(0.7, 0.42, 0.05, M("#15171c", 0.3, 0.2), -0.6, 1.08, -0.98, { ry: 0.35 }); box(0.06, 0.3, 0.06, metal, -0.6, 0.9, -0.98);
    box(0.06, 0.4, 0.06, metal, 0.78, 0.98, -0.95, { rz: 0.3 }); box(0.22, 0.14, 0.22, new THREE.MeshStandardMaterial({ color: "#fff1cc", emissive: "#ffd28a", emissiveIntensity: 2, roughness: 0.9 }), 0.7, 1.2, -0.95, { shadow: false });
    box(0.12, 0.14, 0.12, M("#3a86ff"), 0.55, 0.86, -0.55); box(0.38, 0.03, 0.28, M("#f6f2e6"), -0.35, 0.8, -0.5, { ry: -0.2 }); box(0.36, 0.03, 0.27, M("#ece6d6"), -0.32, 0.83, -0.52, { ry: 0.15 });
    box(0.6, 1.3, 0.6, M("#8a93a0", 0.5, 0.3), -2.4, 0.65, -1.6); for (let i = 0; i < 3; i++) box(0.5, 0.04, 0.02, M("#c9ccd2", 0.4, 0.4), -2.4, 0.3 + i * 0.4, -1.29);
    box(0.4, 0.4, 0.4, M("#b8643a"), 2.3, 0.2, -1.5); for (const [dx, dy] of [[0, 0.62], [0.16, 0.92], [-0.14, 1.05], [0, 1.32]]) box(0.34, 0.34, 0.34, M("#4fae3a", 0.9), 2.3 + dx, dy, -1.5);
    box(1.6, 0.06, 0.8, new THREE.MeshStandardMaterial({ color: "#f4f8ff", emissive: "#dbe8ff", emissiveIntensity: 1.6 }), 0, 2.97, -0.6, { shadow: false });
    // chair (citizen sits on it facing -z)
    box(0.6, 0.1, 0.55, M("#2b2f38"), 0, 0.45, 0.25); box(0.6, 0.65, 0.1, M("#2b2f38"), 0, 0.85, 0.55); box(0.08, 0.4, 0.08, metal, 0, 0.22, 0.25); box(0.55, 0.05, 0.55, metal, 0, 0.04, 0.25);
    light(g, "#ffd28a", 5, 4, 0.7, 1.4, -0.7); light(g, "#dbe8ff", 4, 6, 0, 2.6, -0.4);
    const glow = light(g, "#bcd4ff", 2.5, 2.5, 0.1, 1.05, -0.55);
    return { g, scr, glow };
  }, []);
  (o.scr.material as THREE.ShaderMaterial).uniforms.map.value = tex;
  const people = useMemo(() => citizensAt([[0, 0.2, Math.PI]], 53, 0.12).map((p) => ({ ...p, shirt: "#3b3f5c", pants: "#2b2f3a" })), []);
  const pose = (a: Citizen): CitPose => ({ ...idlePose(a, f), sit: true, aL: [-1.25, -0.1], aR: [-1.2, -0.12], lookDown: 0.2, bow: 0.1 });
  o.glow.intensity = 2.2 + 0.3 * Math.sin(t * 0.8);
  return <group>{prim(o.g)}<Citizens people={people} pose={pose} /></group>;
};

// ---------------------------------------------------------------- car (the world rushes past)
const ROAD_LEN = 96, LAMP_GAP = 12, SPEED = 0.55;
const Car: React.FC<{ t: number; f: number; tex: THREE.Texture }> = ({ t, f, tex }) => {
  const o = useMemo(() => {
    const { g, box } = builder();
    const dash = M("#24272e", 0.6), trim = M("#3a3f4a", 0.5, 0.2), seat = M("#5a3a2a", 0.85);
    box(1.9, 0.38, 0.55, dash, 0, 0.82, -1.05); box(1.9, 0.08, 0.3, trim, 0, 1.03, -0.86);
    box(1.9, 0.1, 1.6, M("#5a554e", 0.9), 0, 1.62, 0.05);
    for (const s of [-1, 1]) { box(0.1, 0.75, 0.1, trim, s * 0.9, 1.3, -1.02, { rx: -0.85 }); box(0.12, 0.85, 1.6, M("#2a2d34", 0.6), s * 0.98, 1.05, 0.05); }
    box(1.9, 0.12, 1.5, M("#b82a35", 0.35, 0.3), 0, 0.92, -2.05); // hood (red car)
    for (const s of [-1, 1]) { box(0.6, 0.66, 0.16, seat, s * 0.47, 0.8, 0.2); box(0.34, 0.2, 0.16, seat, s * 0.47, 1.25, 0.2); box(0.6, 0.12, 0.6, seat, s * 0.47, 0.46, -0.08); }
    box(0.32, 0.14, 0.04, new THREE.MeshStandardMaterial({ color: "#0b1a14", emissive: "#3dffb0", emissiveIntensity: 1.4 }), -0.45, 0.98, -0.8, { rx: -0.5, shadow: false });
    // steering wheel: 8 blocks round a hub
    const wheel = new THREE.Group(); wheel.position.set(-0.45, 1.05, -0.72); wheel.rotation.x = -0.45; g.add(wheel);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, m = new THREE.Mesh(vox(0.13, 0.05, 0.05, 0.015, null, 1), trim); m.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0); m.rotation.z = a + Math.PI / 2; wheel.add(m); }
    const hub = new THREE.Mesh(vox(0.1, 0.1, 0.05, 0.02, null, 1), dash); wheel.add(hub);
    // tablet on a dash mount, facing the back seat
    box(0.05, 0.16, 0.05, trim, 0.12, 1.1, -0.85, { rx: -0.2 });
    const tab = box(0.52, 0.36, 0.035, M("#1d2026", 0.4, 0.2), 0.12, 1.26, -0.82, { rx: -0.18 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), screenMat(null, 1.35)); scr.position.set(0, 0, 0.02); tab.add(scr);
    const glow = light(g, "#bcd4ff", 2.2, 2.2, 0.12, 1.3, -0.55);
    light(g, "#3dffb0", 0.6, 1.2, -0.45, 1.0, -0.6);
    // outside: road tiles with dashes, lamp posts, building rows (positions scroll in render)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 400).rotateX(-Math.PI / 2), M("#3a3d46", 0.9)); road.position.set(0, 0.0, -150); road.receiveShadow = true; g.add(road);
    const verge = new THREE.Mesh(new THREE.PlaneGeometry(80, 400).rotateX(-Math.PI / 2), mat(null, { roughness: 1, color: "#2f5a2a" })); verge.position.set(0, -0.01, -150); g.add(verge);
    const dashes = liveMesh(vox(0.15, 0.02, 1.6, 0, null, 1), mat(null, { roughness: 0.8, color: "#f2e6b0" }), 16, { cast: false });
    const posts = liveMesh(vox(0.16, 4.2, 0.16, 0.03, null, 1), M("#3a3f4a", 0.5, 0.4), 16, { cast: false });
    const heads = liveMesh(vox(0.5, 0.2, 0.36, 0.04, null, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.6) }), 16, { cast: false });
    const pools = [0, 1, 2].map((v) => new Pool());
    // building rows from z +12 to -400: they slide past without wrapping (enough for a 700-frame shot)
    for (let k = 0; k < 70; k++) for (const s of [-1, 1]) {
      const fl = 3 + Math.floor(hash(k, s + 3) * 6), w = 6 + hash(k, s) * 4, x = s * (8.5 + w / 2);
      for (let j = 0; j < fl; j++) pools[(k + j) % 3].add([x, FLOOR_H * (j + 0.5), 12 - k * 6], [w, FLOOR_H, 5.4], 0, ["#e9d8bf", "#c9705a", "#9fb2c8", "#f0e6cf", "#7fb5a8"][(k + (s > 0 ? 2 : 0)) % 5]);
    }
    const blds = new THREE.Group(); g.add(blds);
    pools.forEach((p, v) => blds.add(p.build(vox(1, 1, 1, 0, ATLAS.sides), new THREE.MeshStandardMaterial({ map: facadeTex(v, false), emissiveMap: facadeTex(v, true), emissive: new THREE.Color("#ffc06a"), emissiveIntensity: 2.4, roughness: 0.85 }), { cast: false })));
    const pass = new THREE.PointLight("#ffcf8a", 0, 9, 1.5); g.add(pass);
    return { g, scr, glow, dashes, posts, heads, blds, pass };
  }, []);
  (o.scr.material as THREE.ShaderMaterial).uniforms.map.value = tex;
  const X = useMemo(() => new Xf(), []);
  const s = t * SPEED;
  for (let k = 0; k < 16; k++) { const z = -2 - (((k * 6 - s) % ROAD_LEN) + ROAD_LEN) % ROAD_LEN; X.ident().T(0, 0.012, z); o.dashes.setMatrixAt(k, X.m); }
  let nearest = 1e9, nz = 0, nx = 0;
  for (let k = 0; k < 16; k++) {
    const side = k % 2 ? 1 : -1, z = 8 - (((Math.floor(k / 2) * LAMP_GAP * 2 + (side > 0 ? LAMP_GAP : 0) - s) % (LAMP_GAP * 16)) + LAMP_GAP * 16) % (LAMP_GAP * 16);
    if (z > 6) { o.posts.setMatrixAt(k, HIDDEN); o.heads.setMatrixAt(k, HIDDEN); continue; }
    X.ident().T(side * 5.2, 2.1, z); o.posts.setMatrixAt(k, X.m);
    X.ident().T(side * 4.85, 4.15, z); o.heads.setMatrixAt(k, X.m);
    if (Math.abs(z + 0.5) < Math.abs(nearest)) { nearest = z + 0.5; nz = z; nx = side * 4.6; }
  }
  o.dashes.instanceMatrix.needsUpdate = true; o.posts.instanceMatrix.needsUpdate = true; o.heads.instanceMatrix.needsUpdate = true;
  o.blds.position.z = s;
  o.pass.position.set(nx, 3.6, nz); o.pass.intensity = 14 * Math.max(0, 1 - Math.abs(nearest) / 7);
  o.glow.intensity = 2 + 0.3 * Math.sin(t * 0.9);
  const people = useMemo(() => citizensAt([[-0.45, -0.02, Math.PI]], 61, 0.17), []);
  const pose = (a: Citizen): CitPose => ({ ...idlePose(a, f), sit: true, aL: [-1.35, -0.18], aR: [-1.35, -0.18], twist: 0.04 * Math.sin(t * 0.2) });
  return <group><NightSky f={f} moon={[-40, 60, -170]} />{prim(o.g)}{prim(o.dashes, "d")}{prim(o.posts, "p")}{prim(o.heads, "h")}<Citizens people={people} pose={pose} /></group>;
};

// ---------------------------------------------------------------- the screen-plaza
type Screen = { w: number; h: number; pos: V3; ry: number; kind: "bc" | number };
const SCREENS: Screen[] = [
  { w: 13, h: 8.1, pos: [0, 15, -15.6], ry: 0, kind: "bc" },
  { w: 8.0, h: 5.0, pos: [-6.6, 9.5, -6.5], ry: Math.PI / 2 - 0.55, kind: "bc" },
  { w: 7.6, h: 4.75, pos: [6.6, 11.8, -4.5], ry: -Math.PI / 2 + 0.55, kind: "bc" },
  { w: 6.4, h: 4.0, pos: [-6.6, 17.2, -11], ry: Math.PI / 2 - 0.45, kind: 0 },
  { w: 6.4, h: 4.0, pos: [6.6, 5.6, -11.5], ry: -Math.PI / 2 + 0.45, kind: 1 },
  { w: 6.0, h: 3.75, pos: [6.6, 18.8, -12.5], ry: -Math.PI / 2 + 0.45, kind: 2 },
  { w: 6.4, h: 4.0, pos: [-6.6, 4.6, 1.0], ry: Math.PI / 2 - 0.6, kind: 3 },
  { w: 5.6, h: 3.5, pos: [-6.6, 23.5, -4], ry: Math.PI / 2 - 0.5, kind: 4 },
  { w: 5.2, h: 3.25, pos: [6.6, 4.4, 1.5], ry: -Math.PI / 2 + 0.6, kind: 4 },
  { w: 6.8, h: 4.25, pos: [6.6, 25, -3], ry: -Math.PI / 2 + 0.5, kind: 0 },
  { w: 6.0, h: 3.75, pos: [-6.6, 13.2, 2.5], ry: Math.PI / 2 - 0.6, kind: 2 },
  { w: 5.0, h: 3.1, pos: [-5.2, 23.5, -15.6], ry: 0.15, kind: 1 },
  { w: 5.0, h: 3.1, pos: [5.2, 24, -15.6], ry: -0.15, kind: 3 },
];
const Plaza: React.FC<{ t: number; f: number; tex: THREE.Texture; small: THREE.Texture }> = ({ t, f, tex, small }) => {
  const o = useMemo(() => {
    const { g, box } = builder();
    const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 60).rotateX(-Math.PI / 2), M("#34363f", 0.9)); road.position.set(0, 0, -6); road.receiveShadow = true; g.add(road);
    for (let k = 0; k < 9; k++) box(0.5, 0.02, 2.4, M("#f2f2f2", 0.8), -3 + (k % 2) * 6, 0.012, 4 - k * 3.2, { shadow: false });
    // towers: left / right rows and the end block
    const pools = [0, 1, 2].map(() => new Pool()), cols = ["#4a4f66", "#5a4a66", "#3f566a", "#66584a", "#4f6a5a"];
    const tower = (cx: number, cz: number, w: number, d: number, fl: number, ci: number) => { for (let j = 0; j < fl; j++) pools[(ci + j) % 3].add([cx, FLOOR_H * (j + 0.5), cz], [w, FLOOR_H, d], 0, cols[ci % cols.length]); };
    [[-10.5, 4, 7, 7, 9], [-10.5, -4, 7, 8, 13], [-10.5, -12, 7, 8, 11], [10.5, 3, 7, 7, 8], [10.5, -5, 7, 8, 12], [10.5, -13, 7, 7, 14], [0, -20, 14, 8, 12], [-12, -24, 8, 8, 16], [12, -24, 8, 8, 15]]
      .forEach(([x, z, w, d, fl], i) => tower(x, z, w, d, fl, i));
    pools.forEach((p, v) => g.add(p.build(vox(1, 1, 1, 0, ATLAS.sides), new THREE.MeshStandardMaterial({ map: facadeTex(v, false), emissiveMap: facadeTex(v, true), emissive: new THREE.Color("#ffc06a"), emissiveIntensity: 1.2, roughness: 0.85 }), { cast: false })));
    // giant screens (dark bezel + picture)
    const pics: THREE.ShaderMaterial[] = [];
    const bezel = M("#111318", 0.5, 0.3);
    for (const s of SCREENS) {
      const grp = new THREE.Group(); grp.position.set(...s.pos); grp.rotation.y = s.ry; g.add(grp);
      // side screens: angled to the street, the inner edge on the facade (x = +-6.95)
      if (Math.abs(s.pos[0]) > 6) { const a = Math.PI / 2 - Math.abs(s.ry); grp.position.x = Math.sign(s.pos[0]) * (6.95 - (s.w / 2 + 0.2) * Math.sin(a)); grp.position.z = s.pos[2] + (s.w / 2) * (1 - Math.cos(a)) * 0; }
      const b = new THREE.Mesh(vox(s.w + 0.4, s.h + 0.4, 0.3, 0.05, null, 1), bezel); b.position.z = -0.16; grp.add(b);
      const m = screenMat(typeof s.kind === "number" ? adTex(s.kind) : null, 1.9, { fog: true });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), m); p.position.z = 0.01; grp.add(p);
      pics.push(m);
    }
    // the news zipper along the right towers
    const zt = zipperTex().clone(); zt.wrapS = THREE.RepeatWrapping; zt.repeat.set(1.6, 1); zt.needsUpdate = true;
    const zm = screenMat(zt, 2.0, { fog: true });
    const zip = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.1), zm); zip.position.set(6.95, 9.0, -6); zip.rotation.y = -Math.PI / 2; g.add(zip);
    box(0.2, 1.4, 22.4, bezel, 7.05, 9.0, -6, { shadow: false });
    // coloured light spilling from the screens
    light(g, "#9fc2ff", 40, 30, 0, 12, -10); light(g, "#ff6ac8", 18, 20, -5, 8, -4); light(g, "#7affc8", 14, 18, 5, 7, -9); light(g, "#ffd27a", 10, 16, 4, 6, 4);
    return { g, pics, zt };
  }, []);
  SCREENS.forEach((s, i) => { if (s.kind === "bc") o.pics[i].uniforms.map.value = tex; else o.pics[i].uniforms.map.value = adTex(s.kind, Math.floor((t + i * 7) / 18) % 2); });
  o.zt.offset.x = -t * 0.012;
  const people = useMemo(() => citizensAt(crowdRect(170, -5.6, 5.6, -7, 7.5, Math.PI, 23, 0.78), 71, 0), []);
  const pose = (a: Citizen, i: number): CitPose => {
    const k = hash(i, 9);
    if (k < 0.5) return { tablet: "watch", tabK: 1, lookDown: 0.15 };
    if (k < 0.62) return { ...cheerPose(a, f, 0.6) };
    return { ...idlePose(a, f), lookDown: -0.35 };
  };
  return <group><NightSky f={f} moon={null} />{prim(o.g)}<Citizens people={people} pose={pose} screen={small} screenGain={1.5} /></group>;
};

// ---------------------------------------------------------------- the piece
export const AddressScreens: React.FC<{ t: number; place: AddressPlace; sixAt?: number | null }> = ({ t, place, sixAt = null }) => {
  const st = useStage();
  const big = broadcastTex(t, st.f, { sixAt, w: 960, h: 600 });
  const small = place === "plaza" ? broadcastTex(t, st.f, { sixAt, w: 480, h: 300 }) : big;
  if (place === "living") return <Living t={t} f={st.f} tex={big} />;
  if (place === "office") return <Office t={t} f={st.f} tex={big} />;
  if (place === "car") return <Car t={t} f={st.f} tex={big} />;
  return <Plaza t={t} f={st.f} tex={big} small={small} />;
};
