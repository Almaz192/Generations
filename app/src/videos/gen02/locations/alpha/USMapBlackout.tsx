// Piece 7: "...and the lights go out." A blocky night map of the contiguous USA: the land is voxels (0.3 m cells, the
// Rockies / Sierra / Appalachians a few blocks higher), the coast a glowing brush stroke on the dark ocean, cities and
// towns as warm light blocks (bloom). From `out0` the lights flicker and die in a wave from New York across the country to
// the Pacific, then the coast line and the land fade and the frame goes black.
// <USMapBlackout t/>: t = local frame; timing in MAP. Map centred on the origin, x = east, -z = north, ~22 x 13 m.
// mapPoint(lon, lat) -> world point on the land top (cameras, labels).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { LookRig } from "../../../../engine/rig";
import type { RigProps } from "../../../../engine/rig";
import { camQuat } from "../../../../engine/camera";
import { dolly } from "../../../../engine/camera";
import type { CamKey } from "../../../../engine/camera";
import { BR, Pool, hash, liveMesh, mat, ramp, rng, screenMat, smooth, vox, TX } from "./common";
import type { V3 } from "./common";
import { CITIES, NYC, USA_RINGS, albers, inside } from "./usa";
import type { LonLat } from "./usa";

/** local timeline: the wave starts at out0 (NYC) and reaches the farthest light at out0 + outDur; black over [black0, black1] */
export const MAP = { out0: 12, outDur: 42, fade0: 50, black0: 60, black1: 70, done: 80 };
export const MAP_SCALE = 30, CELL = 0.3;

// projection to world (centred on the bbox of the main ring)
const P_MAIN = USA_RINGS[0].map(albers);
const bx0 = Math.min(...P_MAIN.map((p) => p[0])), bx1 = Math.max(...P_MAIN.map((p) => p[0])), by0 = Math.min(...P_MAIN.map((p) => p[1])), by1 = Math.max(...P_MAIN.map((p) => p[1]));
const cxp = (bx0 + bx1) / 2, cyp = (by0 + by1) / 2;
const toWorld = (p: [number, number]): [number, number] => [(p[0] - cxp) * MAP_SCALE, -(p[1] - cyp) * MAP_SCALE];
const RINGS_P = USA_RINGS.map((r) => r.map(albers));
/** inverse Albers (unit sphere) -> lon / lat in degrees */
function unAlbers(x: number, y: number): LonLat {
  const d = Math.PI / 180, p1 = 29.5 * d, p2 = 45.5 * d, p0 = 37.5 * d, l0 = -96 * d;
  const n = (Math.sin(p1) + Math.sin(p2)) / 2, C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1), r0 = Math.sqrt(C - 2 * n * Math.sin(p0)) / n;
  const r = Math.hypot(x, r0 - y), th = Math.atan2(x, r0 - y);
  return [(l0 + th / n) / d, Math.asin(Math.max(-1, Math.min(1, (C - r * r * n * n) / (2 * n)))) / d];
}
/** terrain height (m) of the voxel land at lon / lat */
function terrain([lon, lat]: LonLat) {
  const g = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));
  const rockies = g(lon, -108.5 + (lat - 40) * 0.25, 3.6) * (lat > 31.5 ? 1 : 0.4);
  const sierra = g(lon, -120.6 + (lat - 38) * 0.35, 1.0) * (lat > 35 ? 0.7 : 0.25);
  const appal = g(lon - (-84.5 + (lat - 34.5) * 1.25), 0, 1.3) * (lat > 33.5 && lat < 44 ? 0.4 : 0);
  return 0.22 + CELL * Math.round((rockies * 3 + sierra * 2.4 + appal * 1.4) + 0.4 * hash(lon * 7, lat * 11));
}
/** world point on the land top at lon / lat */
export function mapPoint(lon: number, lat: number, lift = 0): V3 {
  const [x, z] = toWorld(albers([lon, lat]));
  return [x, terrain([lon, lat]) + lift, z];
}
/** suggested cameras (absolute frames) */
export const mapCams = {
  /** from behind the Pacific coast, high and oblique, looking east to New York: the wave rolls toward the lens */
  roll: (start: number, end: number): CamKey[] => {
    const la = mapPoint(-118.25, 34.05), ny = mapPoint(-74, 40.71), d = [la[0] - ny[0], la[2] - ny[2]], L = Math.hypot(d[0], d[1]);
    const p0: V3 = [la[0] + (d[0] / L) * 5, 13, la[2] + (d[1] / L) * 5], look: V3 = [ny[0] * 0.5 + la[0] * 0.5, 0, ny[2] * 0.5 + la[2] * 0.5];
    return [{ f: start, pos: p0, look, fov: 48, push: 0.12 }, { f: Math.round(start + (end - start) * 0.65), dur: Math.round((end - start) * 0.4), pos: [p0[0] * 0.9, 19, p0[2] * 0.9 + 3], look, fov: 50 }];
  },
  /** high from the south, the country's shape in frame, panning east -> west with the blackout wave */
  top: (start: number, end: number): CamKey[] => [{ f: start, pos: dolly([5, 26, 13.5], [-4, 27, 14], start, end), look: dolly([5, 0, -1.2], [-4, 0, -1.2], start, end), fov: 44 }],
  /** low over New York looking west across the country (the first lights die right in front) */
  east: (start: number): CamKey[] => { const ny = mapPoint(-74, 40.71); return [{ f: start, pos: [ny[0] + 2.2, 2.6, ny[2] + 2.4], look: [ny[0] - 6, 0, ny[2] + 0.8], fov: 46, track: [-0.03, 0.01, 0] }]; },
};

/** light for the map: dim moonlight, no fog, a near-black background */
export const MAP_RIG: Partial<RigProps> = { keyColor: "#8fa8ff", keyI: 1.1, az: 150, el: 55, sky: "#2a3a7a", ground: "#05070e", fillI: 0.6, bg: "#02040c", fog: undefined, envI: 0.1, shadows: false };
export const MapRig: React.FC<Partial<RigProps>> = (p) => <LookRig look="game" {...MAP_RIG} {...p} />;

/** the ocean plane with the glowing brush coast (2048 x 1280 over the map bbox + margins) */
const MARGIN = 3;
const oceanTex = () => {
  const W = 2048, H = 1280;
  const mw = (bx1 - bx0) * MAP_SCALE + MARGIN * 2, mh = (by1 - by0) * MAP_SCALE + MARGIN * 2;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#050a1a"; g.fillRect(0, 0, W, H);
  const r = rng(5);
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H; BR.stroke(g, [[x, y], [x + 30 + r() * 60, y + (r() - 0.5) * 6]], { w: 3, seed: i, color: "#0b1631", taper: [0.4, 0.4] }); }
  const px = (p: [number, number]): [number, number] => { const [wx, wz] = toWorld(p); return [((wx + mw / 2) / mw) * W, ((wz + mh / 2) / mh) * H]; };
  for (const ring of RINGS_P) {
    const pts = [...ring, ring[0], ring[1]].map(px);
    BR.stroke(g, pts, { w: 40, seed: 11, color: "rgba(58,111,208,0.5)", taper: [0, 0], jit: 0.25 });
    BR.stroke(g, pts, { w: 12, seed: 12, color: "#a9ccff", taper: [0, 0], jit: 0.35 });
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { t, mw, mh };
};

type Light = { p: V3; s: number; delay: number; col: THREE.Color; flick: number };
export const USMapBlackout: React.FC<{ t: number; black?: boolean; speed?: number }> = ({ t, black = true }) => {
  const st = useStage();
  const o = useMemo(() => {
    // land voxels
    const land = new Pool(), c = new THREE.Color(), tops: Map<string, number> = new Map();
    const W = (bx1 - bx0) * MAP_SCALE, H = (by1 - by0) * MAP_SCALE;
    const cells: [number, number, number][] = [];
    for (let x = -W / 2 - CELL; x <= W / 2 + CELL; x += CELL) for (let z = -H / 2 - CELL; z <= H / 2 + CELL; z += CELL) {
      const px = x / MAP_SCALE + cxp, py = -z / MAP_SCALE + cyp;
      if (!inside(px, py, RINGS_P)) continue;
      const ll = unAlbers(px, py), h = terrain(ll);
      const high = h > 0.6;
      land.add([x, h / 2, z], [CELL, h, CELL], 0, c.set(high ? "#4a5c8c" : hash(x * 3, z * 5) < 0.5 ? "#33497a" : "#384f80").multiplyScalar(0.92 + 0.16 * hash(z * 7, x * 3)));
      tops.set(`${Math.round(x / CELL)}|${Math.round(z / CELL)}`, h);
      cells.push([x, z, h]);
    }
    const landM = mat(TX.fleck(), { roughness: 0.9, color: "#ffffff" });
    const landMesh = land.build(vox(1, 1, 1, 0), landM, { cast: false });
    const topAt = (x: number, z: number) => tops.get(`${Math.round(x / CELL)}|${Math.round(z / CELL)}`);
    // lights: city clusters + scattered towns
    const ny = toWorld(albers(NYC)), lights: Light[] = [], r = rng(9);
    const push = (x: number, z: number, s: number, warm: number) => {
      const h = topAt(x, z); if (h === undefined) return;
      const cc = new THREE.Color().setRGB(3.2, 2.3 + 0.5 * warm, 1.0 + 1.4 * (1 - warm));
      lights.push({ p: [x, h + s / 2, z], s, delay: 0, col: cc, flick: r() * 100 });
    };
    for (const [lon, lat, pop] of CITIES) {
      const [x, z] = toWorld(albers([lon, lat])), n = Math.round(5 + 24 * Math.sqrt(pop)), sig = 0.1 + 0.11 * Math.sqrt(pop);
      push(x, z, 0.16 + 0.03 * Math.sqrt(pop), 0.6);
      for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = sig * Math.sqrt(-2 * Math.log(1 - r() * 0.98)); push(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.07 + 0.06 * r(), r()); }
    }
    for (let i = 0; i < 1600 && lights.length < 2600; i++) {
      const cl = cells[Math.floor(r() * cells.length)], [lon] = unAlbers(cl[0] / MAP_SCALE + cxp, -cl[1] / MAP_SCALE + cyp);
      if (r() > 0.25 + 0.75 * smooth((lon + 106) / 26)) continue;
      push(cl[0] + (r() - 0.5) * CELL, cl[1] + (r() - 0.5) * CELL, 0.05 + 0.03 * r(), r() * 0.6);
    }
    let maxD = 0;
    for (const L of lights) maxD = Math.max(maxD, Math.hypot(L.p[0] - ny[0], L.p[2] - ny[1]));
    for (const L of lights) L.delay = (Math.hypot(L.p[0] - ny[0], L.p[2] - ny[1]) / maxD) * MAP.outDur + (hash(L.p[0] * 13, L.p[2] * 7) - 0.5) * 3;
    const lm = liveMesh(vox(1, 1, 1, 0, null, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: true }), lights.length, { cast: false, receive: false, noink: true });
    const X = new THREE.Matrix4();
    lights.forEach((L, i) => { lm.setMatrixAt(i, X.compose(new THREE.Vector3(...L.p), new THREE.Quaternion(), new THREE.Vector3(L.s, L.s, L.s))); lm.setColorAt(i, L.col); });
    lm.instanceMatrix.needsUpdate = true;
    // ocean + coast
    const oc = oceanTex();
    const oceanM = screenMat(oc.t, 1.5);
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(oc.mw, oc.mh).rotateX(-Math.PI / 2), oceanM); ocean.position.y = 0.0;
    const dc = document.createElement("canvas"); dc.width = dc.height = 4; const dg = dc.getContext("2d")!; dg.fillStyle = "#050a1a"; dg.fillRect(0, 0, 4, 4);
    const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace;
    const deepM = screenMat(dt, 1.5);                     // same colour and gain as the ocean texture: no visible plane edge
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), deepM); deep.position.y = -0.02;
    // black curtain (camera-attached)
    const bm = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, depthTest: false, depthWrite: false, fog: false });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bm); curtain.renderOrder = 99; curtain.frustumCulled = false; curtain.layers.set(3);
    const glow = new THREE.PointLight("#ffcf8a", 0, 40, 1.2);
    return { landMesh, landM, lm, lights, ocean, oceanM, deep, deepM, curtain, bm, glow, ny };
  }, []);

  // lights: on -> flicker over the last 6 frames before their time -> off
  const w = t - MAP.out0, cc = new THREE.Color();
  let on = 0;
  o.lights.forEach((L, i) => {
    const dt = w - L.delay;
    let k = 1;
    if (dt >= 0) k = 0;
    else if (dt > -6) k = hash(i, Math.floor(t)) < 0.5 ? 0.15 : 1;
    k *= 0.85 + 0.15 * Math.sin(t * 0.4 + L.flick);
    if (k > 0.5) on++;
    o.lm.setColorAt(i, cc.copy(L.col).multiplyScalar(k));
  });
  if (o.lm.instanceColor) o.lm.instanceColor.needsUpdate = true;
  const fade = 1 - ramp(t, MAP.fade0, MAP.black0);
  o.landM.color.setScalar(0.25 + 0.75 * fade);
  o.oceanM.uniforms.uGain.value = 1.5 * (0.12 + 0.88 * fade);
  o.deepM.uniforms.uGain.value = o.oceanM.uniforms.uGain.value;
  o.glow.position.set(0, 6, 2); o.glow.intensity = 30 * (on / Math.max(1, o.lights.length));
  // black curtain
  const bk = black ? smooth(ramp(t, MAP.black0, MAP.black1)) : 0;
  o.curtain.visible = bk > 0.001;
  if (o.curtain.visible) {
    const q = camQuat(st.cam, new THREE.Quaternion()), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q), d = 0.5;
    o.curtain.position.set(st.cam.pos[0] + fwd.x * d, st.cam.pos[1] + fwd.y * d, st.cam.pos[2] + fwd.z * d);
    o.curtain.quaternion.copy(q); o.curtain.scale.setScalar(4 * d * Math.tan((st.cam.fov * Math.PI) / 360) * 2);
    o.bm.opacity = bk;
  }
  return (
    <group>
      <primitive object={o.deep} dispose={null} />
      <primitive object={o.ocean} dispose={null} />
      <primitive object={o.landMesh} dispose={null} />
      <primitive object={o.lm} dispose={null} />
      <primitive object={o.glow} dispose={null} />
      <primitive object={o.curtain} dispose={null} />
    </group>
  );
};
/** share of lights still on at local frame t (0..1), e.g. for a power-down SFX */
export const mapLightsOn = (t: number) => 1 - Math.min(1, Math.max(0, (t - MAP.out0) / MAP.outDur));
