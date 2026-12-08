// Gen X act, "Every car on the road is now a DeLorean.": an 8-lane divided desert highway at 11 AM, every car the same
// brushed-stainless gull-wing wedge (car.ts, our own design), all doors swinging up IN SYNC on the beat.
// World (metres, y up): the road runs along z; the median Jersey barrier at x = 0; northbound lanes (x > 0, driving
// toward -z, we see their tails) at HW.lanesN, southbound (x < 0, driving toward +z, we see their noses) at HW.lanesS;
// asphalt to |x| = 18.5, sand verges + palms beyond, desert to the pastel mesas (r = 900). A green "1985 NEXT EXIT"
// gantry over the northbound lanes at z = HW.gantryZ. Light poles on the barrier every 45 m.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../../engine/assets";
import { NOINK } from "../../../../engine/ink";
import { crane, dolly } from "../../../../engine/camera";
import type { CamKey } from "../../../../engine/camera";
import { T } from "../../../gen01/locations/boomer/kit";
import { Palms, Scrub } from "../../../gen01/locations/boomer/palms";
import type { PalmSpot } from "../../../gen01/locations/boomer/palms";
import { BR, paintTex, DISPLAY, HAND, prism, std, rng, NOINK_L, V3 } from "../wh/kit";
import { CAR, DOOR_HINGE, brushedTex, carGeo } from "./car";
import { GX_HDRI, GxMesas, GxSky } from "./world";

export const HW = {
  half: 18.5,                              // asphalt half-width
  lanesN: [2.7, 6.3, 9.9, 13.5],           // northbound lane centres (toward -z)
  lanesS: [-2.7, -6.3, -9.9, -13.5],       // southbound (toward +z)
  zNear: 160, zFar: -780,
  gantryZ: -96,
  sun: undefined as V3 | undefined,
};

// ---------------------------------------------------------------- traffic
export type CarState = { pos: V3; rotY: number; bob: number };
type Lane = { x: number; dir: 1 | -1; speed: number; z0: number[] };
/** cars per lane (deterministic): gaps 7.5..14 m bumper to bumper + car length, slower in the outer lanes */
export const HW_LANES: Lane[] = (() => {
  const r = rng(1985), out: Lane[] = [];
  const add = (x: number, dir: 1 | -1, speed: number) => {
    const z0: number[] = [];
    for (let z = HW.zNear - 6 - r() * 8; z > HW.zFar + 20; z -= CAR.L + 6.5 + r() * 7.5) z0.push(z + (r() - 0.5) * 0.4);
    out.push({ x, dir, speed, z0 });
  };
  HW.lanesN.forEach((x, i) => add(x, -1, 8.2 - i * 0.9));
  HW.lanesS.forEach((x, i) => add(x, 1, 8.6 - i * 0.9));
  return out;
})();
/** every car at local frame t (30 fps): constant lane speeds, a tiny suspension bob */
export function traffic(t: number, speedK = 1): CarState[] {
  const out: CarState[] = [];
  HW_LANES.forEach((L, li) => L.z0.forEach((z0, i) => {
    const z = z0 + L.dir * L.speed * speedK * (t / 30);
    out.push({ pos: [L.x + Math.sin(i * 7.1 + li) * 0.12, 0, z], rotY: L.dir < 0 ? Math.PI / 2 : -Math.PI / 2, bob: 0.008 * Math.sin(t * 0.55 + i * 1.7 + li) });
  }));
  return out;
}

// ---------------------------------------------------------------- the fleet (instanced)
const shadowTex = () => paintTex("gx-car-shadow", 256, 128, (g) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 14; i++) { // soft rounded rectangle: stacked translucent fills (contact pool under the car)
    const k = i / 13, mx = 10 + k * 44, my = 8 + k * 30;
    g.fillStyle = `rgba(70,64,92,${0.07 + 0.02 * k})`;
    g.beginPath(); g.roundRect(mx, my, 256 - 2 * mx, 128 - 2 * my, 30); g.fill();
  }
});
const BLOB_VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0); }";
const BLOB_FRAG = "uniform sampler2D map; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(vec3(1.0), texture2D(map, vUv).rgb, uK), 1.0); }";

type FleetMats = Record<"steel" | "black" | "glass" | "interior" | "lamp" | "tail" | "tyre" | "hub", THREE.Material>;
let FM: FleetMats | null = null;
export const fleetMats = (): FleetMats => (FM ??= {
  steel: (() => { const t = brushedTex(); return new THREE.MeshStandardMaterial({ color: "#eceef0", map: t, metalness: 0.55, roughness: 0.36, envMapIntensity: 1.3 }); })(),
  black: std("#1d1c20", 0.62),
  glass: std("#16202c", 0.06, 0.4, { envMapIntensity: 1.5, side: THREE.DoubleSide }),
  interior: std("#3b3338", 0.9),
  lamp: std("#fff4dc", 0.25, 0, { emissive: "#fff0c8", emissiveIntensity: 0.6 }),
  tail: std("#b3141d", 0.3, 0, { emissive: "#8a0a12", emissiveIntensity: 0.7 }),
  tyre: std("#17171a", 0.88),
  hub: std("#c3c6ca", 0.32, 1),
});

const _m = new THREE.Matrix4(), _d = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
type FleetObj = { root: THREE.Group; body: THREE.InstancedMesh[]; doors: THREE.InstancedMesh[]; blob: THREE.InstancedMesh; blobMat: THREE.ShaderMaterial; cap: number };
function makeFleet(cap: number): FleetObj {
  const g = carGeo(), m = fleetMats(), root = new THREE.Group();
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) => {
    const im = new THREE.InstancedMesh(geo, mat, cap);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; im.count = 0;
    root.add(im);
    return im;
  };
  const body = [mk(g.steel, m.steel), mk(g.black, m.black), mk(g.glass, m.glass, false), mk(g.interior, m.interior, false), mk(g.lamp, m.lamp, false), mk(g.tail, m.tail, false), mk(g.tyre, m.tyre), mk(g.hub, m.hub, false)];
  const doors = [mk(g.doorSteel[0], m.steel), mk(g.doorGlass[0], m.glass, false), mk(g.doorSteel[1], m.steel), mk(g.doorGlass[1], m.glass, false)];
  const blobMat = new THREE.ShaderMaterial({
    vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG, uniforms: { map: { value: shadowTex() }, uK: { value: 0.9 } },
    depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const bg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blob = new THREE.InstancedMesh(bg, blobMat, cap);
  blob.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  blob.frustumCulled = false; blob.layers.set(NOINK); blob.renderOrder = 1; blob.count = 0;
  root.add(blob);
  return { root, body, doors, blob, blobMat, cap };
}

/** a whole highway of identical gull-wing cars; `door` = door angle (rad, same for every car: IN SYNC) */
export const GullwingFleet: React.FC<{ cars: CarState[]; door: number; shadow?: number }> = ({ cars, door, shadow = 0.9 }) => {
  const n = cars.length;
  const F = useMemo(() => makeFleet(Math.max(16, Math.ceil(n * 1.2))), [n]);
  // matrices written during render (render-safety rule)
  for (let i = 0; i < n; i++) {
    const c = cars[i];
    _q.setFromAxisAngle(_up, c.rotY);
    _m.compose(_p.set(c.pos[0], c.pos[1] + c.bob, c.pos[2]), _q, _s.set(1, 1, 1));
    for (const im of F.body) im.setMatrixAt(i, _m);
    for (let side = 0; side < 2; side++) {
      const zs = side === 0 ? 1 : -1;
      _d.makeTranslation(0, DOOR_HINGE.y, zs * DOOR_HINGE.z).multiply(_r.makeRotationX(-zs * door));
      _d.premultiply(_m);
      F.doors[side * 2].setMatrixAt(i, _d); F.doors[side * 2 + 1].setMatrixAt(i, _d);
    }
    _m.compose(_p.set(c.pos[0], c.pos[1] + 0.012, c.pos[2]), _q, _s.set(CAR.L * 1.12, 1, CAR.W * 1.25));
    F.blob.setMatrixAt(i, _m);
  }
  for (const im of [...F.body, ...F.doors, F.blob]) { im.count = n; im.instanceMatrix.needsUpdate = true; }
  F.blobMat.uniforms.uK.value = shadow;
  return <primitive object={F.root} dispose={null} />;
};

// ---------------------------------------------------------------- road
const linesTex = () => {
  const t = paintTex("gx-hw-lines", 1024, 512, (g) => {
    g.clearRect(0, 0, 1024, 512);
    const X = (x: number) => ((x + HW.half) / (2 * HW.half)) * 1024, Y = (z: number) => (z / 12) * 512;
    const solid = (x: number, col: string, seed: number) => BR.stroke(g, [[X(x), -8], [X(x) + 0.6, 256], [X(x), 520]], { w: 5.2, taper: [0, 0], jit: 0.15, seed, color: col });
    for (const s of [-1, 1]) {
      solid(s * 0.9, "#f2c53a", 3 + s);
      solid(s * 15.3, "#f1ede4", 7 + s);
      [4.5, 8.1, 11.7].forEach((x, i) => BR.stroke(g, [[X(s * x), Y(1)], [X(s * x) + 0.5, Y(2.5)], [X(s * x), Y(4)]], { w: 5, taper: [0.02, 0.02], jit: 0.15, seed: 20 + i + s * 5, color: "#f1ede4" }));
    }
    // wear: knock specks out of the paint
    const r = BR.rng(4);
    g.save(); g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 420; i++) BR.dab(g, r() * 1024, r() * 512, 0.6 + r() * 1.6, 0.6 + r() * 1.2, "rgba(0,0,0,0.8)", 100 + i);
    g.restore();
  });
  return t;
};
const Road: React.FC = () => {
  const len = HW.zNear - HW.zFar, zc = (HW.zNear + HW.zFar) / 2, W = 2 * HW.half;
  const asphalt = usePBR(T("asphalt_04", "arm", W / 4, len / 4, { color: "#c4bcbc" }));
  const verge = usePBR({ normal: "textures/sparse_grass/normal_gl.jpg", arm: "textures/sparse_grass/arm.jpg", repeat: [12 / 5, len / 5], color: "#efd7b0", normalScale: 0.8 });
  const desert = usePBR({ normal: "textures/sparse_grass/normal_gl.jpg", arm: "textures/sparse_grass/arm.jpg", repeat: [2400 / 10, 2400 / 10], color: "#e8c69c", normalScale: 0.8 });
  const lines = useMemo(() => {
    const t = linesTex().clone(); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, len / 12); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }, [len]);
  if (!asphalt || !verge || !desert) return null;
  return (
    <group>
      <mesh material={desert} rotation-x={-Math.PI / 2} position={[0, -0.05, -300]} receiveShadow><planeGeometry args={[2400, 2400]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={verge} rotation-x={-Math.PI / 2} position={[s * (HW.half + 6), -0.02, zc]} receiveShadow><planeGeometry args={[12, len]} /></mesh>)}
      <mesh material={asphalt} rotation-x={-Math.PI / 2} position={[0, 0, zc]} receiveShadow><planeGeometry args={[W, len]} /></mesh>
      <mesh material={lines} rotation-x={-Math.PI / 2} position={[0, 0.006, zc]} receiveShadow layers={NOINK_L}><planeGeometry args={[W, len]} /></mesh>
    </group>
  );
};

/** Jersey barrier along the median + light poles on it */
const Median: React.FC = () => {
  const o = useMemo(() => {
    const len = HW.zNear - HW.zFar;
    const bar = prism([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.18, 0.32], [0.09, 0.82], [-0.09, 0.82], [-0.18, 0.32], [-0.3, 0.08]], len, 2);
    bar.translate(0, 0, HW.zNear);
    const pole = new THREE.CylinderGeometry(0.09, 0.14, 11, 8).translate(0, 5.5 + 0.82, 0);
    const arm = new THREE.BoxGeometry(5.2, 0.12, 0.12).translate(0, 10.9, 0);
    const heads = [-1, 1].map((s) => new THREE.BoxGeometry(0.9, 0.18, 0.42).translate(s * 2.55, 10.82, 0));
    const steel = std("#a4a8ae", 0.45, 0.8);
    const lamp = std("#fff8e8", 0.4, 0, { emissive: "#fff3d8", emissiveIntensity: 0.4 });
    const poles: THREE.Matrix4[] = [];
    for (let z = 140; z > HW.zFar; z -= 45) if (z > 62 || z < -8) poles.push(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, 0, z));
    const inst = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const im = new THREE.InstancedMesh(g, m, poles.length);
      poles.forEach((p, i) => im.setMatrixAt(i, p));
      im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      return im;
    };
    return { bar, concrete: std("#dcd4c8", 0.85), pole: inst(pole, steel), arm: inst(arm, steel), h1: inst(heads[0], lamp), h2: inst(heads[1], lamp) };
  }, []);
  return (
    <group>
      <mesh geometry={o.bar} material={o.concrete} castShadow receiveShadow />
      <primitive object={o.pole} dispose={null} /><primitive object={o.arm} dispose={null} />
      <primitive object={o.h1} dispose={null} /><primitive object={o.h2} dispose={null} />
    </group>
  );
};

// ---------------------------------------------------------------- the "1985 NEXT EXIT" gantry
const signTex = () => paintTex("gx-hw-sign", 1024, 400, (g) => {
  const W = 1024, H = 400, green = "#1f6e4a", white = "#f4f1e6";
  g.clearRect(0, 0, W, H);
  BR.fill(g, BR.wobble(BR.roundPoly([[4, 4], [W - 4, 4], [W - 4, H - 4], [4, H - 4]], 34), 1, 3, true), green);
  BR.outline(g, BR.roundPoly([[22, 22], [W - 22, 22], [W - 22, H - 22], [22, H - 22]], 24), { w: 10, seed: 4, color: white, k: 0.15 });
  g.fillStyle = white; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `210px "${DISPLAY}"`; g.fillText("1985", 430, 200);
  g.font = `64px "${HAND}"`; g.fillText("NEXT EXIT", 430, 330);
  // hand-drawn up-right arrow
  BR.stroke(g, [[800, 300], [850, 215], [880, 150]], { w: 30, taper: [0.05, 0], seed: 7, color: white });
  BR.fill(g, BR.wobble([[828, 140], [920, 96], [912, 196]], 1.2, 8, true), white);
});
const tabTex = () => paintTex("gx-hw-tab", 512, 160, (g) => {
  g.clearRect(0, 0, 512, 160);
  BR.fill(g, BR.wobble(BR.roundPoly([[4, 4], [508, 4], [508, 156], [4, 156]], 20), 1, 5, true), "#1f6e4a");
  BR.outline(g, BR.roundPoly([[16, 16], [496, 16], [496, 144], [16, 144]], 14), { w: 7, seed: 6, color: "#f4f1e6", k: 0.15 });
  g.fillStyle = "#f4f1e6"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `92px "${DISPLAY}"`; g.fillText("EXIT 85", 256, 86);
});
const Gantry: React.FC<{ z?: number }> = ({ z = HW.gantryZ }) => {
  const m = useMemo(() => {
    const back = std("#8e9398", 0.5, 0.7);
    return {
      steel: std("#9da2a8", 0.45, 0.8),
      face: [back, back, back, back, new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.55, alphaTest: 0.5 }), back],
      tab: [back, back, back, back, new THREE.MeshStandardMaterial({ map: tabTex(), roughness: 0.55, alphaTest: 0.5 }), back],
    };
  }, []);
  const x0 = 0.6, x1 = 17.6, xc = 9.2, y = 7.3;
  return (
    <group position={[0, 0, z]}>
      {[x0, x1].map((x) => <mesh key={x} material={m.steel} position={[x, (y + 0.9) / 2 + 0.4, -0.3]} castShadow><boxGeometry args={[0.34, y + 0.9, 0.34]} /></mesh>)}
      {[y - 0.9, y + 1.1].map((yy) => <mesh key={yy} material={m.steel} position={[(x0 + x1) / 2, yy, -0.3]} castShadow><boxGeometry args={[x1 - x0, 0.22, 0.22]} /></mesh>)}
      <mesh material={m.face} position={[xc, y, 0]} castShadow receiveShadow><boxGeometry args={[8.6, 3.36, 0.1]} /></mesh>
      <mesh material={m.tab} position={[xc + 2.3, y + 2.25, 0]} castShadow><boxGeometry args={[3.0, 0.94, 0.08]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- vegetation
const r1 = (s: number) => { const v = Math.sin(s * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
export const HW_PALMS: PalmSpot[] = (() => {
  const out: PalmSpot[] = [];
  for (const side of [-1, 1]) for (let i = 0; i < 46; i++) {
    const z = 120 - i * 19 + (r1(i * 3 + side) - 0.5) * 6;
    if (side > 0 && Math.abs(z - HW.gantryZ) < 5) continue;
    out.push({ pos: [side * (21.5 + r1(i + side * 7) * 3), 0, z], rotY: r1(i * 5 + side) * 6.28, scale: 1.05 + r1(i * 9 + side) * 0.35 });
  }
  for (let i = 0; i < 40; i++) out.push({ pos: [(r1(i * 11) > 0.5 ? 1 : -1) * (32 + r1(i * 13) * 70), 0, 80 - r1(i * 17) * 600], rotY: r1(i) * 6.28, scale: 0.9 + r1(i * 19) * 0.4 });
  return out;
})();
export const HW_SCRUB: PalmSpot[] = Array.from({ length: 260 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  return { pos: [side * (19.6 + Math.pow(r1(i * 3), 1.5) * 60), 0, 140 - r1(i * 7) * 700], rotY: r1(i * 5) * 3.14, scale: 0.8 + r1(i * 11) * 0.9 };
});

/** the whole highway set without the cars (add <GullwingFleet/> + <LookRig/>); `t` unused (static) */
export const Highway: React.FC<{ hdri?: boolean; gantry?: boolean }> = ({ hdri = true, gantry = true }) => {
  return (
    <group>
      {hdri ? <HDRI path={GX_HDRI.path} intensity={GX_HDRI.intensity} /> : null}
      <GxSky />
      <GxMesas center={[0, 0, -60]} radius={720} height={80} />
      <Road />
      <Median />
      {gantry ? <Gantry /> : null}
      <Palms spots={HW_PALMS} />
      <Scrub spots={HW_SCRUB} />
    </group>
  );
};

// ---------------------------------------------------------------- cameras
/** camera presets for the highway shot (absolute frames f0..f1):
 *  crane  high 3/4 over the median, descending and moving forward with the traffic down to a low 3/4 behind the
 *         nearest northbound car (doors read against the sky)
 *  track  low, beside the northbound lanes on the right shoulder, tracking with the traffic (profiles of the doors) */
export const HW_CAMS = {
  crane(f0: number, f1: number): CamKey[] {
    return [{
      f: f0, fov: (f) => 52 - 8 * Math.min(1, Math.max(0, (f - f0) / (f1 - f0))),
      pos: crane([-1.6, 21, 40], [-1.2, 11, 26], [0.6, 4.6, 14.5], f0, f1, (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 2.2)),
      look: dolly([6.5, 0, -42], [6.2, 1.6, -12], f0, f1, (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 2.2)),
    }];
  },
  track(f0: number, f1: number): CamKey[] {
    return [{ f: f0, fov: 46, pos: [17.2, 1.5, 6], look: [8.5, 1.4, -10], track: [0, 0, -0.24] }];
  },
};
