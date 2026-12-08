// Gen Alpha's America at 9 PM: the shared night backdrop of the blocky set pieces. A deep blue game sky with blocky
// stars and a voxel moon, a stone plaza with grass blocks around it, a ring of voxel town buildings with warm lit windows,
// street lamps with real light pools, waving stars-and-stripes flags, the video-01 voxel hills in the far distance.
// World (metres, y up): the piece sits at the origin; plaza r 9, lamps at r 7.6, flags at r 8.6, buildings r 15-34.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig, RigProps } from "../../../../engine/rig";
import { untone } from "../../../../engine/tone";
import { Sky, Distance } from "../../../gen01/locations/blockworld/scenery";
import { ATLAS, BR, NOINK_L, Pool, TX, V3, Xf, hash, liveMesh, mat, noise2, paintTex, rng, vox } from "./common";
import { flagTex } from "./art";

const prim = (o: THREE.Object3D, k?: string) => <primitive key={k} object={o} dispose={null} />;
export const NIGHT = { skyTop: "#070d2e", skyHorizon: "#2c3a78", fog: "#1a2350", moon: [-60, 70, -150] as V3 };

// ---------------------------------------------------------------- light
/** LookRig for the 9 PM world (use with the shot look "game": saturated game grade, cards keep their colours) */
export const ALPHA_RIG: Partial<RigProps> = {
  keyColor: "#a9bfff", keyI: 1.7, sunWorld: [-0.45, 0.8, -0.55] as V3, shadowSize: 11,
  sky: "#4a5cb0", ground: "#1c2238", fillI: 0.95, bg: NIGHT.skyHorizon, fog: [NIGHT.fog, 22, 120], envI: 0.25,
};
export const AlphaRig: React.FC<Partial<RigProps>> = (p) => <LookRig look="game" {...ALPHA_RIG} {...p} />;

// ---------------------------------------------------------------- sky
/** stars as small blocky glints on the sky dome (NOINK, no fog), a few twinkling */
export const Stars: React.FC<{ f: number; n?: number }> = ({ f, n = 420 }) => {
  const o = useMemo(() => {
    const m = liveMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.6), fog: false, depthWrite: false }), n, { cast: false, receive: false, noink: true });
    m.renderOrder = -9;
    const r = rng(77), list: { p: THREE.Vector3; s: number; tw: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, el = Math.asin(0.08 + 0.92 * r() ** 0.8), R = 380;
      list.push({ p: new THREE.Vector3(Math.cos(a) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(a) * Math.cos(el) * R), s: 0.9 + 2.2 * r() ** 3, tw: r() < 0.25 ? r() * 6 : -1 });
    }
    return { m, list };
  }, [n]);
  const X = useMemo(() => new Xf(), []), look = useMemo(() => new THREE.Vector3(), []), q = useMemo(() => new THREE.Quaternion(), []), mm = useMemo(() => new THREE.Matrix4(), []);
  o.list.forEach((s, i) => {
    const k = s.tw >= 0 ? 0.6 + 0.4 * Math.sin(f * 0.35 + s.tw * 3) : 1;
    mm.lookAt(s.p, look.set(0, 0, 0), THREE.Object3D.DEFAULT_UP); q.setFromRotationMatrix(mm);
    X.ident().T(s.p.x, s.p.y, s.p.z).Q(q).Rz(0.785).S(s.s * k);
    o.m.setMatrixAt(i, X.m);
  });
  o.m.instanceMatrix.needsUpdate = true;
  return prim(o.m);
};
/** a voxel moon: a pixel disc of pale blocks with a few darker craters (emissive, blooms softly) */
export const Moon: React.FC<{ pos?: V3; size?: number }> = ({ pos = NIGHT.moon, size = 1.7 }) => {
  const g = useMemo(() => {
    const p = new Pool(), r = rng(31), R = 5.2;
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      if (Math.hypot(i, j) > R) continue;
      const crater = (Math.hypot(i - 1.5, j - 1) < 1.3) || (Math.hypot(i + 2, j + 2.2) < 1.1) || (Math.hypot(i + 1, j - 2.5) < 0.8);
      p.add([i, j, 0], 1, 0, new THREE.Color(crater ? "#c9c3a6" : "#fff4c8").multiplyScalar(0.92 + 0.12 * r()));
    }
    const m = p.build(vox(1, 1, 1, 0.08, null, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 1.9), fog: false }), { cast: false, receive: false, noink: true });
    const grp = new THREE.Group(); grp.add(m);
    return grp;
  }, []);
  g.position.set(...pos); g.scale.setScalar(size); g.lookAt(0, 0, 0);
  return prim(g);
};
export const NightSky: React.FC<{ f: number; moon?: V3 | null }> = ({ f, moon = NIGHT.moon }) => (
  <group>
    <Sky top={NIGHT.skyTop} horizon={NIGHT.skyHorizon} />
    <Stars f={f} />
    {moon ? <Moon pos={moon} /> : null}
  </group>
);

// ---------------------------------------------------------------- ground: stone plaza + grass + street ring
const GRASS = ["#5fae3e", "#67b744", "#58a538", "#6fbe4a"];
export const NightGround: React.FC<{ plaza?: number }> = ({ plaza = 9 }) => {
  const objs = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const grass = new Pool(), stone = new Pool(), road = new Pool(), c = new THREE.Color();
    const R = 36;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const d = Math.hypot(i, j), h = hash(i * 131 + j, 3);
      if (d > R) continue;
      if (d <= plaza) { c.set((Math.floor(d / 1.6) % 2) ? "#d9d2c4" : "#e8e2d6").multiplyScalar(0.94 + 0.1 * h); stone.add([i, 0.004, j], 1, (Math.floor(h * 4) * Math.PI) / 2, c); }
      else if (d <= plaza + 3.2) { c.set("#5a5d68").multiplyScalar(0.9 + 0.15 * h); road.add([i, 0.004, j], 1, (Math.floor(h * 4) * Math.PI) / 2, c); }
      else { const n = noise2(i * 3, j * 3, 2) * 0.5 + 0.5; c.set(GRASS[Math.floor(h * GRASS.length)]).multiplyScalar(0.9 + 0.2 * n); grass.add([i, 0.004, j], 1, (Math.floor(hash(j, i) * 4) * Math.PI) / 2, c); }
    }
    const far = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), mat(null, { roughness: 1, color: "#3f7a32" }));
    far.position.y = -0.02; far.receiveShadow = true;
    return [
      grass.build(quad, mat(TX.tileGrass(), { roughness: 0.95 }), { cast: false }),
      stone.build(quad, mat(TX.tileStone(), { roughness: 0.8 }), { cast: false }),
      road.build(quad, mat(TX.tileStone(), { roughness: 0.9 }), { cast: false }),
      far,
    ];
  }, [plaza]);
  return <group>{objs.map((o, i) => prim(o, String(i)))}</group>;
};

// ---------------------------------------------------------------- town: voxel buildings with lit windows
/** facade atlas: 4 sides (3 windows per floor, some lit) | roof gravel. `lit` = the emissive mask variant. */
export const facadeTex = (v: number, lit: boolean) => paintTex(`a-facade-${v}-${lit ? "e" : "c"}`, 512, 256, (g) => {
  const r = rng(40 + v);
  g.fillStyle = lit ? "#000000" : "#eeeeee"; g.fillRect(0, 0, 256, 256);
  if (!lit) { for (let i = 0; i < 30; i++) BR.dab(g, r() * 256, r() * 256, 5 + r() * 8, 3 + r() * 5, r() < 0.5 ? "#e0e0e0" : "#f7f7f7", 50 + i, r() * 3, 0.2); }
  for (let k = 0; k < 3; k++) {
    const x = 26 + k * 78, y = 64, on = r() < [0.45, 0.6, 0.75][v % 3];
    const P = BR.wobble(BR.roundPoly([[x, y], [x + 52, y], [x + 52, y + 120], [x, y + 120]], 5), 1.2, 60 + k + v * 3);
    if (lit) { if (on) { BR.fill(g, P, "#ffffff"); g.globalAlpha = 0.5; BR.stroke(g, [[x + 26, y], [x + 26, y + 120]], { w: 4, seed: 70 + k, color: "#000000", taper: [0, 0] }); g.globalAlpha = 1; } }
    else {
      BR.fill(g, P, on ? "#ffd58a" : "#28304f");
      BR.outline(g, P, { w: 5, seed: 80 + k, color: "#5a5048", k: 0.3 });
      BR.stroke(g, [[x + 26, y], [x + 26, y + 120]], { w: 3.5, seed: 90 + k, color: "#5a5048", taper: [0, 0] });
      BR.stroke(g, [[x - 6, y + 128], [x + 58, y + 129]], { w: 7, seed: 95 + k, color: "#bdbdbd", taper: [0.1, 0.1] });
    }
  }
  if (!lit) { BR.stroke(g, [[0, 6], [256, 7]], { w: 10, seed: 99, color: "#cfcfcf", taper: [0, 0] }); }
  // roof
  g.fillStyle = lit ? "#000000" : "#8a8a8a"; g.fillRect(256, 0, 256, 256);
  if (!lit) for (let i = 0; i < 60; i++) BR.dab(g, 256 + r() * 256, r() * 256, 3 + r() * 5, 2 + r() * 4, r() < 0.5 ? "#777777" : "#9a9a9a", 200 + i, r() * 3, 0.2);
});
const WALLS = ["#e9d8bf", "#c9705a", "#9fb2c8", "#f0e6cf", "#7fb5a8", "#d9b98a", "#b9a0c8", "#e0a26a"];
type Bld = { x: number; z: number; w: number; d: number; floors: number; v: number; col: string; yaw: number };
export function townLayout(seed = 5, r0 = 18, r1 = 44, n = 40, clear: [number, number, number][] = []): Bld[] {
  const r = rng(seed), out: Bld[] = [];
  for (let k = 0; k < 3000 && out.length < n; k++) {
    const a = r() * Math.PI * 2, rr = r0 + (r1 - r0) * r(), x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    const w = 4 + Math.floor(r() * 4), d = 4 + Math.floor(r() * 3);
    if (out.some((b) => Math.hypot(b.x - x, b.z - z) < (Math.max(b.w, b.d) + Math.max(w, d)) * 0.62)) continue;
    if (clear.some(([cx, cz, cr]) => Math.hypot(cx - x, cz - z) < cr)) continue;
    out.push({ x, z, w, d, floors: 2 + Math.floor(r() ** 1.8 * 6), v: Math.floor(r() * 3), col: WALLS[Math.floor(r() * WALLS.length)], yaw: Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2) });
  }
  return out;
}
export const FLOOR_H = 2.6;
export const Town: React.FC<{ seed?: number; r0?: number; r1?: number; n?: number; clear?: [number, number, number][] }> = ({ seed = 5, r0 = 18, r1 = 44, n = 40, clear = [] }) => {
  const objs = useMemo(() => {
    const blds = townLayout(seed, r0, r1, n, clear);
    const pools = [0, 1, 2].map(() => new Pool()), roofs = new Pool(), c = new THREE.Color();
    for (const b of blds) {
      for (let k = 0; k < b.floors; k++) pools[(b.v + k) % 3].add([b.x, FLOOR_H * (k + 0.5), b.z], [b.w, FLOOR_H, b.d], b.yaw, c.set(b.col).multiplyScalar(0.95 + 0.08 * hash(k, b.x)));
      roofs.add([b.x, FLOOR_H * b.floors + 0.15, b.z], [b.w + 0.3, 0.3, b.d + 0.3], b.yaw, c.set("#8d8a86"));
    }
    const out: THREE.Object3D[] = pools.map((p, v) => p.build(vox(1, 1, 1, 0, ATLAS.sides), new THREE.MeshStandardMaterial({
      map: facadeTex(v, false), emissiveMap: facadeTex(v, true), emissive: new THREE.Color("#ffc06a"), emissiveIntensity: 1.9, roughness: 0.85 }), { cast: false }));
    out.push(roofs.build(vox(1, 1, 1, 0), mat(TX.stoneBlock(), { roughness: 0.9 }), { cast: false }));
    return out;
  }, [seed, r0, r1, n, JSON.stringify(clear)]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => prim(o, String(i)))}</group>;
};

// ---------------------------------------------------------------- street lamps (blocky, with a few real lights)
export const LAMP_H = 3.4;
export const Lamps: React.FC<{ spots: [number, number][]; lights?: number; intensity?: number }> = ({ spots, lights = 3, intensity = 9 }) => {
  const o = useMemo(() => {
    const pole = new Pool(), arm = new Pool(), head = new Pool();
    for (const [x, z] of spots) {
      const yaw = Math.atan2(-x, -z);
      pole.add([x, LAMP_H / 2, z], 1, yaw, "#3a3f4a");
      const ax = x + Math.sin(yaw) * 0.35, az = z + Math.cos(yaw) * 0.35;
      arm.add([ax, LAMP_H - 0.05, az], 1, yaw, "#3a3f4a");
      head.add([x + Math.sin(yaw) * 0.7, LAMP_H - 0.22, z + Math.cos(yaw) * 0.7], 1, yaw, "#ffffff");
    }
    const metal = mat(null, { roughness: 0.5, metalness: 0.4 });
    const objs: THREE.Object3D[] = [
      pole.build(vox(0.16, LAMP_H, 0.16, 0.03), metal),
      arm.build(vox(0.12, 0.12, 0.8, 0.03), metal),
      head.build(vox(0.36, 0.22, 0.36, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.6) }), { cast: false }),
    ];
    spots.slice(0, lights).forEach(([x, z]) => {
      const yaw = Math.atan2(-x, -z), L = new THREE.PointLight("#ffcf8a", intensity, 11, 1.6);
      L.position.set(x + Math.sin(yaw) * 0.7, LAMP_H - 0.45, z + Math.cos(yaw) * 0.7);
      objs.push(L);
    });
    return objs;
  }, [JSON.stringify(spots), lights, intensity]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{o.map((m, i) => prim(m, String(i)))}</group>;
};
/** lamp spots on a ring (default 8 around the plaza, offset so they never sit on the camera axis +z) */
export const lampRing = (r = 7.6, n = 8, a0 = 22.5): [number, number][] => Array.from({ length: n }, (_, k) => { const a = ((a0 + (k * 360) / n) * Math.PI) / 180; return [Math.sin(a) * r, Math.cos(a) * r]; });

// ---------------------------------------------------------------- stars-and-stripes flags (waving cloth strips)
export const UsFlags: React.FC<{ f: number; spots: [number, number][]; h?: number }> = ({ f, spots, h = 5.2 }) => {
  const o = useMemo(() => {
    const poles = new Pool(), caps = new Pool();
    for (const [x, z] of spots) { poles.add([x, h / 2, z], 1, 0, "#e9e6df"); caps.add([x, h + 0.1, z], 1, Math.PI / 4, "#ffffff"); }
    const SEG = 6, FW = 1.7, FH = 1.0;
    const geos = Array.from({ length: SEG }, (_, s) => {
      const g = new THREE.PlaneGeometry(FW / SEG, FH); const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, (s + uv.getX(i)) / SEG);
      g.translate(FW / SEG / 2, 0, 0);
      return g;
    });
    const m = new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.85 });
    const strips = geos.map((g) => liveMesh(g, m, spots.length, { receive: false }));
    return {
      strips, SEG, FW,
      statics: [poles.build(vox(0.12, h, 0.12, 0.03), mat(TX.stoneBlock(), { roughness: 0.7 })), caps.build(vox(0.24, 0.24, 0.24, 0.04), mat(TX.goldBlock(), { roughness: 0.35, metalness: 0.35 }))],
    };
  }, [JSON.stringify(spots), h]); // eslint-disable-line react-hooks/exhaustive-deps
  const X = useMemo(() => new Xf(), []);
  spots.forEach(([x, z], k) => {
    X.ident().T(x, h - 0.6, z).Ry(-0.5 + 0.15 * Math.sin(f * 0.09 + k)).T(0.06, 0, 0);
    for (let s = 0; s < o.SEG; s++) {
      X.Ry(0.22 * Math.sin(f * 0.21 - s * 0.9 + k * 1.7));
      o.strips[s].setMatrixAt(k, X.m);
      X.T(o.FW / o.SEG, 0, 0);
    }
  });
  o.strips.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  return <group>{o.statics.map((m, i) => prim(m, String(i)))}{o.strips.map((m, i) => prim(m, `s${i}`))}</group>;
};

// ---------------------------------------------------------------- the whole backdrop
export type AlphaNightProps = {
  f: number;
  plaza?: number;            // stone plaza radius (default 9)
  lamps?: [number, number][] | null; // lamp spots (default lampRing())
  lampLights?: number;       // how many lamps cast real light (default 3)
  flags?: [number, number][] | null; // flag spots (default 4 at r 8.6)
  town?: boolean;            // ring of buildings (default true)
  clear?: [number, number, number][]; // [x, z, r] spots kept free of buildings
  distance?: boolean;        // the video-01 voxel hills (default true)
  moon?: V3 | null;
};
export const FLAG_SPOTS: [number, number][] = [[-8.6 * 0.71, -8.6 * 0.71], [8.6 * 0.71, -8.6 * 0.71], [-8.9, 1.5], [8.9, 1.5]];
export const AlphaNight: React.FC<AlphaNightProps> = ({ f, plaza = 9, lamps, lampLights = 3, flags, town = true, clear = [], distance = true, moon }) => (
  <group>
    <NightSky f={f} moon={moon} />
    <NightGround plaza={plaza} />
    {town ? <Town clear={clear} /> : null}
    {lamps === null ? null : <Lamps spots={lamps ?? lampRing()} lights={lampLights} />}
    {flags === null ? null : <UsFlags f={f} spots={flags ?? FLAG_SPOTS} />}
    {distance ? <Distance /> : null}
  </group>
);
/** colour helper for materials that must show an exact on-screen colour under the Neutral tone map */
export const onScreen = (hex: string) => untone(hex);
