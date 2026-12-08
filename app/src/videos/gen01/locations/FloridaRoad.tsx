// L8 FLORIDA ROAD: "Boomers: somewhere in Florida." A two-lane highway at sunset running straight into the sun:
// asphalt with brush-painted lane lines (white edges, yellow dashed centre), sandy grass verges with saw-palmetto
// scrub, rows of procedural palms, telephone poles with sagging wires, a green "FLORIDA ->" guide sign, a painted
// gradient sky with a big low sun (bloom) and a distant palm-line silhouette on the horizon. Look "sunset".
// World layout (metres, y up, the road runs along -z away from the usual camera):
//   asphalt x -4.8..4.8, z +40 .. -420   ·   right lane (driving toward -z) centre x = +1.8   ·   palms at |x| ~ 9.5..12
//   RV starts at FLORIDA.rvStart heading -z (rotY = PI): its rear and the bumper sticker face the camera.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../engine/assets";
import { UNTONE_GLSL, untone } from "../../../engine/tone";
import type { CamKey, V3 } from "../../../engine/camera";
import { BR, DISPLAY, paintTex } from "../paint";
import { NoInk, T, ropeGeo } from "./boomer/kit";
import { Palms, PalmSpot, Scrub } from "./boomer/palms";
import { makePath, rvDrive, rvToWorld, RV_POINTS } from "../props/RV";
import type { DriveState } from "../props/RV";

const SUN = new THREE.Vector3(-0.065, 0.068, -1).normalize();
export const FLORIDA = {
  roadHalf: 4.8, laneX: 1.8, zNear: 40, zFar: -420,
  sun: [SUN.x, SUN.y, SUN.z] as V3,            // world direction toward the sun (LookRig sunWorld)
  rvStart: [1.8, 0, 0] as V3,                  // RV position at rest, heading -z (rotY = PI)
  path: makePath([[1.8, 0, 0], [1.8, 0, -80], [1.7, 0, -200], [1.8, 0, -380]]),
  sign: [7.4, 0, -46] as V3,
  fog: ["#e7a284", 45, 330] as [string, number, number],
  look: "sunset" as const,
};
/** suggested light rig: <LookRig {...FLORIDA_RIG} /> (low sun straight down the road, haze fog) */
export const FLORIDA_RIG = { sunWorld: FLORIDA.sun, target: [1.8, 0, -14] as V3, shadowSize: 30, keyI: 3.0, keyColor: "#ff9a5c", fillI: 0.55, sky: "#a483b4", ground: "#5a4050", fog: FLORIDA.fog, envI: 0.3 };

/** accelerate over the first `a` of the move, then cruise (an ease for rvDrive keys) */
export const accelCruise = (a = 0.4) => (u: number) => {
  const x = Math.min(1, Math.max(0, u)), k = 1 / (1 - a / 2);
  return (x < a ? (x * x) / (2 * a) : a / 2 + (x - a)) * k;
};
/** the RV driving away: distance keys [[f0, 0], [f1, dist]] with accelCruise */
export const floridaDrive = (f: number, f0: number, f1: number, dist = 60): DriveState => rvDrive(FLORIDA.path, f, [[f0, 0], [f1, dist]], accelCruise(0.45));
/** camera that starts ~3 m behind the bumper (sticker readable), follows, then lets the RV go toward the sun */
export function floridaCam(f0: number, f1: number, dist = 60, { follow = 14, back = 8.5, fov = 40 } = {}): CamKey[] {
  const st = (f: number) => floridaDrive(f, f0, f1, dist);
  const g = (f: number) => { const u = Math.min(1, Math.max(0, (f - f0) / (f1 - f0))); return u * u * (3 - 2 * u); };
  return [{
    f: f0, fov,
    pos: (f) => { const d = st(f).dist, c = follow * (1 - Math.exp(-d / follow)); return [1.3 - 0.3 * g(f), 1.3 + 0.7 * g(f), FLORIDA.rvStart[2] + 4.5 + back - c]; },
    look: (f) => { const s = st(f); return [1.72 - 0.5 * g(f), 1.2 + 0.4 * g(f), s.pos[2] - 1.5]; },
  }];
}
/** where a "$0" counter hangs over the RV */
export const rvCounterPoint = (s: DriveState) => rvToWorld(s, RV_POINTS.roofTop);

// ---------------------------------------------------------------- sky, sun, horizon
const SKY = { zenith: "#3b3474", mid: "#b5577e", low: "#f08a62", horizon: "#ffc47a", haze: "#e7a284" };
const Sky: React.FC = () => {
  const mat = useMemo(() => {
    const v = (h: string) => { const c = untone(h); return new THREE.Vector3(c.r, c.g, c.b); };
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uZ: { value: v(SKY.zenith) }, uM: { value: v(SKY.mid) }, uL: { value: v(SKY.low) }, uH: { value: v(SKY.horizon) }, uSun: { value: SUN.clone() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uZ; uniform vec3 uM; uniform vec3 uL; uniform vec3 uH; uniform vec3 uSun; varying vec3 vP;
        void main(){
          float h = vP.y;
          float g = max(dot(normalize(vP), uSun), 0.0);
          vec3 low = mix(uL, uH, pow(g, 6.0));                       // warmer toward the sun
          vec3 c = mix(low, uM, smoothstep(0.015, 0.15, h));
          c = mix(c, uZ, smoothstep(0.12, 0.5, h));
          c += vec3(1.0, 0.55, 0.25) * (pow(g, 18.0) * 0.55 + pow(g, 260.0) * 1.4);
          c = mix(c, uH * 0.9, smoothstep(0.0, -0.05, h));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
  }, []);
  return <NoInk><mesh material={mat} renderOrder={-10}><sphereGeometry args={[460, 40, 20]} /></mesh></NoInk>;
};

/** the sun: a brush-painted disc, pushed into HDR so it blooms */
const sunTex = () => paintTex("florida-sun", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  BR.fill(g, BR.blob(256, 256, 236, 232, { seed: 4, wob: 0.012 }), "#ffb15a");
  BR.fill(g, BR.blob(256, 256, 214, 212, { seed: 5, wob: 0.01 }), "#ffd27c");
  BR.fill(g, BR.blob(258, 252, 180, 176, { seed: 6, wob: 0.012 }), "#fff0c0");
});
const Sun: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { map: { value: sunTex() }, uGain: { value: 4.2 } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform float uGain; varying vec2 vUv; ${UNTONE_GLSL}
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.02) discard; gl_FragColor = vec4(untoneNeutral(t.rgb) * uGain, t.a); }`,
  }), []);
  const p = SUN.clone().multiplyScalar(430);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), SUN.clone().negate()), []);
  return <NoInk><mesh material={mat} position={[p.x, p.y, p.z]} quaternion={q} renderOrder={-9}><planeGeometry args={[52, 52]} /></mesh></NoInk>;
};

/** distant palm line + low scrub as one silhouette band around the world (fog-free, colour of the far haze) */
const horizonTex = () => paintTex("florida-horizon", 2048, 256, (g) => {
  g.clearRect(0, 0, 2048, 256);
  const base = "#8a5677", far = "#a76a7f", r = BR.rng(21);
  // far, paler ridge of trees
  const ridge = (col: string, y0: number, amp: number, seed: number) => {
    const pts: [number, number][] = [[-10, 260]];
    for (let x = -10; x <= 2058; x += 16) pts.push([x, y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.011 + seed) * Math.sin(x * 0.037 + seed * 2)) - r() * 5]);
    pts.push([2058, 260]);
    BR.fill(g, pts, col);
  };
  ridge(far, 200, 26, 1);
  ridge(base, 222, 14, 4);
  // palm silhouettes
  for (let i = 0; i < 46; i++) {
    const x = r() * 2048, h = 40 + r() * 70, lean = (r() - 0.5) * 18, y0 = 222, tx = x + lean, ty = y0 - h;
    BR.stroke(g, [[x, y0], [x + lean * 0.4, y0 - h * 0.5], [tx, ty]], { w: 3.2, taper: [0, 0.3], seed: 60 + i, color: base });
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + (k / 8 - 0.5) * 3.4 + (r() - 0.5) * 0.3, L = 14 + r() * 12;
      BR.stroke(g, [[tx, ty], [tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - 3], [tx + Math.cos(a) * L, ty + Math.sin(a) * L + 6]], { w: 3.4, taper: [0.1, 0.7], seed: i * 17 + k, color: base });
    }
  }
  g.fillStyle = base; g.fillRect(0, 222, 2048, 34);
});
const Horizon: React.FC = () => {
  const mat = useMemo(() => {
    const t = horizonTex().clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(5, 1); t.needsUpdate = true;
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: t }, uRep: { value: 5 } }, side: THREE.BackSide, transparent: true, depthWrite: true, fog: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform sampler2D map; uniform float uRep; varying vec2 vUv; ${UNTONE_GLSL}
        void main(){ vec4 t = texture2D(map, vec2(vUv.x * uRep, vUv.y)); if (t.a < 0.5) discard; gl_FragColor = vec4(untoneNeutral(t.rgb), 1.0); }`,
    });
  }, []);
  // 256 px ~ 46 m tall at r = 400: the band starts a little below the ground plane
  return <NoInk><mesh material={mat} position={[0, 14, -40]} renderOrder={-8}><cylinderGeometry args={[400, 400, 46, 96, 1, true]} /></mesh></NoInk>;
};

// ---------------------------------------------------------------- road, verges, lines
const linesTex = () => paintTex("florida-lines", 512, 1024, (g) => {
  // 9.6 m x 12.2 m of road: white edge lines at |x| = 4.45, yellow dash (3 m) in the middle
  g.clearRect(0, 0, 512, 1024);
  const X = (x: number) => (x + 4.8) * (512 / 9.6), Y = (z: number) => z * (1024 / 12.2);
  const r = BR.rng(3);
  for (const x of [-4.45, 4.45]) BR.stroke(g, [[X(x), -6], [X(x) + 1, 512], [X(x), 1030]], { w: 8, taper: [0, 0], jit: 0.2, seed: 5 + x, color: "#efe9dc" });
  BR.stroke(g, [[X(0), Y(1.0)], [X(0) + 1, Y(2.5)], [X(0), Y(4.05)]], { w: 7, taper: [0.02, 0.02], jit: 0.2, seed: 9, color: "#f0b52e" });
  // wear: knock specks out of the paint
  g.save(); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 260; i++) BR.dab(g, r() * 512, r() * 1024, 0.8 + r() * 2.2, 0.8 + r() * 1.6, "rgba(0,0,0,0.8)", 100 + i);
  g.restore();
});
const Road: React.FC = () => {
  const F = FLORIDA, len = F.zNear - F.zFar, zc = (F.zNear + F.zFar) / 2;
  const asphalt = usePBR(T("asphalt_04", "arm", (2 * F.roadHalf) / 4, len / 4, { color: "#b8b2ae" }));
  const verge = usePBR(T("sparse_grass", "arm", 5 / 4, len / 4, { color: "#e9d6b0" }));
  const far = usePBR(T("sparse_grass", "arm", 900 / 9, 900 / 9, { color: "#c9b089" }));
  const lines = useMemo(() => {
    const t = linesTex().clone(); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, len / 12.2); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }, [len]);
  if (!asphalt || !verge || !far) return null;
  return (
    <group>
      <mesh material={far} rotation-x={-Math.PI / 2} position={[0, -0.04, -60]} receiveShadow><planeGeometry args={[900, 900]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={verge} rotation-x={-Math.PI / 2} position={[s * (F.roadHalf + 2.5), -0.015, zc]} receiveShadow><planeGeometry args={[5, len]} /></mesh>)}
      <mesh material={asphalt} rotation-x={-Math.PI / 2} position={[0, 0, zc]} receiveShadow><planeGeometry args={[2 * F.roadHalf, len]} /></mesh>
      <NoInk><mesh material={lines} rotation-x={-Math.PI / 2} position={[0, 0.006, zc]} receiveShadow><planeGeometry args={[2 * F.roadHalf, len]} /></mesh></NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- the sign, the poles
const signTex = () => paintTex("florida-sign", 1024, 448, (g) => {
  const W = 1024, H = 448, green = "#1f6a46", white = "#f4f1e6";
  g.clearRect(0, 0, W, H);
  BR.fill(g, BR.wobble(BR.roundPoly([[4, 4], [W - 4, 4], [W - 4, H - 4], [4, H - 4]], 40), 1, 3, true), green);
  BR.outline(g, BR.roundPoly([[26, 26], [W - 26, 26], [W - 26, H - 26], [26, H - 26]], 28), { w: 12, seed: 4, color: white, k: 0.15 });
  g.fillStyle = white; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `180px "${DISPLAY}"`; g.fillText("FLORIDA", 440, 238);
  // hand-drawn arrow
  BR.stroke(g, [[790, 232], [860, 230], [930, 232]], { w: 30, taper: [0.05, 0], seed: 7, color: white });
  BR.fill(g, BR.wobble([[905, 168], [980, 232], [905, 296]], 1.2, 8, true), white);
});
const Sign: React.FC = () => {
  const m = useMemo(() => {
    const back = new THREE.MeshStandardMaterial({ color: "#8d9195", metalness: 0.7, roughness: 0.5 });
    return { face: [back, back, back, back, new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.55, alphaTest: 0.5 }), back], post: new THREE.MeshStandardMaterial({ color: "#9aa0a4", metalness: 0.8, roughness: 0.45 }) };
  }, []);
  const [x, y, z] = FLORIDA.sign;
  return (
    <group position={[x, y, z]} rotation-y={-0.12}>
      {[-1.05, 1.05].map((dx) => <mesh key={dx} material={m.post} position={[dx, 1.6, -0.06]} castShadow><cylinderGeometry args={[0.06, 0.06, 3.2, 10]} /></mesh>)}
      <mesh material={m.face} position={[0, 2.75, 0]} castShadow receiveShadow><boxGeometry args={[3.3, 1.44, 0.06]} /></mesh>
    </group>
  );
};
const POLES = Array.from({ length: 11 }, (_, i) => [-6.9 + Math.sin(i * 1.7) * 0.15, 0, 16 - i * 36] as V3);
const Poles: React.FC = () => {
  const m = useMemo(() => ({ wood: new THREE.MeshStandardMaterial({ color: "#4f4034", roughness: 0.9 }), wire: new THREE.MeshStandardMaterial({ color: "#1c1a1a", roughness: 0.8 }) }), []);
  const wires = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    for (let i = 0; i < POLES.length - 1; i++) for (const dx of [-0.75, 0, 0.75]) {
      const a = POLES[i], b = POLES[i + 1];
      out.push(ropeGeo([a[0] + dx, 8.55, a[2]], [b[0] + dx, 8.55, b[2]], 0.9, 0.018, 16));
    }
    return out;
  }, []);
  return (
    <group>
      {POLES.map((p, i) => (
        <group key={i} position={p} rotation-z={Math.sin(i * 2.3) * 0.015}>
          <mesh material={m.wood} position-y={4.5} castShadow><cylinderGeometry args={[0.12, 0.16, 9, 8]} /></mesh>
          <mesh material={m.wood} position-y={8.5} castShadow><boxGeometry args={[1.9, 0.12, 0.12]} /></mesh>
        </group>
      ))}
      {wires.map((g, i) => <mesh key={i} geometry={g} material={m.wire} />)}
    </group>
  );
};

// ---------------------------------------------------------------- vegetation layout
const r1 = (s: number) => { const v = Math.sin(s * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
export const PALM_SPOTS: PalmSpot[] = (() => {
  const out: PalmSpot[] = [];
  for (const side of [-1, 1]) for (let i = 0; i < 26; i++) {
    const z = 26 - i * 14.5 + (r1(i * 3 + side) - 0.5) * 6;
    if (side > 0 && Math.abs(z - FLORIDA.sign[2]) < 6) continue;
    out.push({ pos: [side * (10 + r1(i + side * 7) * 2.5), 0, z], rotY: r1(i * 5 + side) * 6.28, scale: 0.9 + r1(i * 9 + side) * 0.35 });
  }
  for (let i = 0; i < 24; i++) out.push({ pos: [(r1(i * 11) > 0.5 ? 1 : -1) * (18 + r1(i * 13) * 45), 0, 10 - r1(i * 17) * 280], rotY: r1(i) * 6.28, scale: 0.85 + r1(i * 19) * 0.4 });
  return out;
})();
export const SCRUB_SPOTS: PalmSpot[] = Array.from({ length: 240 }, (_, i) => {
  const side = i % 2 ? 1 : -1, x = side * (6.2 + Math.pow(r1(i * 3), 1.6) * 40);
  return { pos: [x, 0, 30 - r1(i * 7) * 300], rotY: r1(i * 5) * 3.14, scale: 0.7 + r1(i * 11) * 0.8 };
});

/** the whole location (add <LookRig look="sunset" sunWorld={FLORIDA.sun} fog={FLORIDA.fog} .../> and the RV) */
export const FloridaRoad: React.FC<{ hdri?: boolean; poles?: boolean; sign?: boolean }> = ({ hdri = true, poles = true, sign = true }) => (
  <group>
    {hdri ? <HDRI path="hdri/evening_road_01_puresky_1k.hdr" intensity={0.45} /> : null}
    <Sky />
    <Sun />
    <Horizon />
    <Road />
    <Palms spots={PALM_SPOTS} />
    <Scrub spots={SCRUB_SPOTS} />
    {poles ? <Poles /> : null}
    {sign ? <Sign /> : null}
  </group>
);
