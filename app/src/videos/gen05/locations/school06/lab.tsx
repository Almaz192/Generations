// READY (agent C, 2026-12-04): <Lab06 lite /> = the 2006 computer lab, local frame per the dollhouse contract (x -3.2..3.2, z -2.8..2.8 open toward +z, h 2.8). The Millennial sits at HERO_ST (layout.ts): kidMill pose crtSit (CAST.md, READY), outfit kid02 v0, soles stationSoles(HERO_ST, 374) (crtSit pts.desk y 374 lands on the table top).
// Video 05, 2006: THE computer lab (agent C). One small room for the whole school and only FIVE computers (owner fix,
// draft 1: scarcity at a glance): two short grey lab tables (3 + 2 beige CRTs with beige towers, keyboards, mice on
// blue pads, blue stacking chairs), the rest of the room is NOT computers: the lab aide's desk with the sign-up
// clipboard, a low shelf with binders, software boxes and a globe under the 15 MIN PER STUDENT sign, open floor where
// the waiting kids stand. Ceiling troffers (the visible light), carpet tiles, cream block walls with the COMPUTER LAB
// RULES poster, THINK BEFORE YOU CLICK, the HOME ROW chart, the door to the hall, a grey storage cabinet, a supply shelf
// with paper reams, and the laser printer on its cart with the hand-made PRINT LIMIT: 5 PAGES! sign on the wall beside
// it and a recycling bin full of paper.
// Layout and marks: layout.ts (LAB, STATIONS, HERO_ST, PRINTER, WAITING, AIDE, BACK_SHELF). Local frame per the dollhouse contract:
// centred on the origin, floor y = 0, open toward +z (`front` adds the front wall for shots looking +z).
// `lite` (the hook dollhouse): the same room and computers, fewer wall props, no rig / env / area lights / point lights.
// Everything the picture depends on is built in useMemo or during render (render-safety rule).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { std, glow, SchoolEnv, EnvSpot, Troffer, SchoolDoor, SchoolClock, TrashCan } from "../../../gen04/locations/school/parts";
import { cmuWall, ceilingTile, vctFloor, surfaceMat } from "../../../gen04/locations/school/tex";
import { board07 } from "../../../gen04/locations/school/draw";
import { LAB, TOP, SEAT_H, STATIONS, HERO_ST, PRINTER, LAB_RIG, AIDE, BACK_SHELF, Station } from "./layout";
import { wikiScreen, labScreen, LAB_SCREENS, rulesPoster, printLimit, timeLimit, signUpSheet, globeTex, safetyPoster, homeRowPoster, keysTex, towerBack, towerFront, printedPage } from "./draw";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT } = LAB;
const W = X1 - X0, D = Z1 - Z0;
const SW = 0.27, SH = 0.2;                // CRT glass (4:3, a 15" lab monitor)
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- CRT glass (hero screen: barrel, scanlines, vignette)
const CRT_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CRT_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uGain; uniform float uLines;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  vec2 uv = 0.5 + c * (1.0 + 0.05 * dot(c, c));
  vec3 col = texture2D(map, clamp(uv, 0.0, 1.0)).rgb;
  float line = 1.0 - 0.07 * pow(sin(uv.y * 3.14159 * uLines), 2.0);
  float vig = 1.0 - 0.4 * pow(length(c * vec2(1.0, 1.2)) * 1.3, 3.0);
  float edge = smoothstep(0.5, 0.485, abs(c.x)) * smoothstep(0.5, 0.48, abs(c.y));
  vec3 off = vec3(0.03, 0.035, 0.04);
  gl_FragColor = vec4(mix(off, col * line * vig * uGain, edge), 1.0);
}`;
/** a CRT glass plane facing -z at `pos` showing `map` (shader: barrel, soft scanlines, vignette) */
export const CrtGlass: React.FC<{ pos: V3; map: THREE.Texture; gain?: number; lines?: number }> = ({ pos, map, gain = 1.25, lines = 150 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ vertexShader: CRT_VERT, fragmentShader: CRT_FRAG, uniforms: { map: { value: null }, uGain: { value: 1.25 }, uLines: { value: 150 } }, toneMapped: false }), []);
  m.uniforms.map.value = map; m.uniforms.uGain.value = gain; m.uniforms.uLines.value = lines;
  return <NoInk><mesh material={m} position={pos} rotation-y={Math.PI}><planeGeometry args={[SW, SH]} /></mesh></NoInk>;
};

// ---------------------------------------------------------------- shell
const Shell: React.FC<{ front: boolean; lite: boolean }> = ({ front, lite }) => {
  const surf = useMemo(() => ({
    carpet: vctFloor("lab06carpet", ["#7a8392", "#737c8b", "#7f8896"], (i, j) => (i * 3 + j * 2) % 3, ["#5a6270", "#9aa2ae", "#6a5a5a"], 0.04),
    cmu: cmuWall(), ceil: ceilingTile(),
  }), []);
  const m = useMemo(() => ({
    floor: surfaceMat(surf.carpet, { repeat: [W / surf.carpet.size[0], D / surf.carpet.size[1]], rough: 0.97, normalScale: 0.25, env: 0.2 }),
    wall: surfaceMat(surf.cmu, { color: "#ece6d6", rough: 0.85, normalScale: 0.7 }),
    base: std("#3a3a40", 0.6), stripe: std("#2f5aa8", 0.5),
    ceil: (() => { const c = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); c.emissive.set("#ece8de"); c.emissiveIntensity = 0.28; return c; })(),
  }), [surf]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.cmu.size[0], zc = (Z0 + Z1) / 2;
    for (const s of [-1, 1]) b.box("wall", WT, H, D, [s * (X1 + WT / 2), H / 2, zc], [0, 0, 0], t);
    b.box("wall", W + 2 * WT, H, WT, [0, H / 2, Z0 - WT / 2], [0, 0, 0], t);
    if (front) b.box("wall", W + 2 * WT, H, WT, [0, H / 2, Z1 + WT / 2], [0, 0, 0], t);
    b.box("ceil", W + 0.4, 0.1, D + (front ? 0.4 : 0.2), [0, H + 0.05, zc + (front ? 0 : -0.1)], [0, 0, 0], surf.ceil.size[0]);
    // rubber base + a blue band at desk height on the three walls
    for (const s of [-1, 1]) { b.box("base", 0.012, 0.1, D, [s * (X1 - 0.006), 0.05, zc]); b.box("stripe", 0.01, 0.06, D, [s * (X1 - 0.005), 1.02, zc]); }
    b.box("base", W, 0.1, 0.012, [0, 0.05, Z0 + 0.006]); b.box("stripe", W, 0.06, 0.01, [0, 1.02, Z0 + 0.005]);
    if (front) { b.box("base", W, 0.1, 0.012, [0, 0.05, Z1 - 0.006]); b.box("stripe", W, 0.06, 0.01, [0, 1.02, Z1 - 0.005]); }
    return b.done();
  }, [surf, front]);
  const M: Record<string, THREE.Material> = { wall: m.wall, ceil: m.ceil, base: m.base, stripe: m.stripe };
  return (
    <group>
      <mesh material={m.floor} rotation-x={-Math.PI / 2} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={!lite && k === "wall"} receiveShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- tables, chairs, computers (merged per material)
function monitorBack() {
  // the tapered tube housing: a 4-sided frustum along z, big end at the bezel (front, -z), small end at the back
  const g = new THREE.CylinderGeometry(0.11, 0.215, 0.3, 4, 1, false, Math.PI / 4);
  g.rotateX(Math.PI / 2); g.scale(1, 0.92, 1);
  return g;
}
const Furniture: React.FC<{ lite: boolean; hideHeroChair?: boolean; mice?: boolean }> = ({ lite, hideHeroChair, mice = true }) => {
  const tex = useMemo(() => ({ keys: keysTex(), tb: towerBack(), tf: towerFront() }), []);
  const m = useMemo(() => ({
    lam: std("#d6d1c6", 0.45), edge: std("#4a4c52", 0.5), panel: std("#b9b4a8", 0.6), metal: std("#6c7078", 0.35, 0.6),
    chair: std("#2f5aa8", 0.42), beige: std("#d9d0b9", 0.55), beige2: std("#d3c7a8", 0.58), dark: std("#141416", 0.35), pad: std("#25355a", 0.85), cable: std("#2a2a2c", 0.6),
    keys: new THREE.MeshStandardMaterial({ map: tex.keys, roughness: 0.6 }), tb: new THREE.MeshStandardMaterial({ map: tex.tb, roughness: 0.6 }), tf: new THREE.MeshStandardMaterial({ map: tex.tf, roughness: 0.6 }),
  }), [tex]);
  const geo = useMemo(() => {
    const b = new Build();
    const back = monitorBack(), bezel = new RoundedBoxGeometry(0.35, 0.32, 0.05, 3, 0.016), foot = new RoundedBoxGeometry(0.22, 0.02, 0.18, 2, 0.008);
    const mouse = new RoundedBoxGeometry(0.06, 0.03, 0.1, 2, 0.013), leg = new THREE.CylinderGeometry(0.009, 0.009, SEAT_H, 6);
    const td = LAB.tableD;
    // the two short tables: laminate top, dark edge band, front modesty panel (+z: the camera side), panel legs at the ends
    for (const { z: tz, x0, x1 } of LAB.tables) {
      const tw = x1 - x0, cx = (x0 + x1) / 2;
      b.box("lam", tw, 0.028, td, [cx, TOP - 0.014, tz]);
      b.box("edge", tw + 0.01, 0.03, 0.012, [cx, TOP - 0.015, tz + td / 2]).box("edge", tw + 0.01, 0.03, 0.012, [cx, TOP - 0.015, tz - td / 2]);
      for (const s of [-1, 1]) b.box("edge", 0.012, 0.03, td, [cx + s * (tw / 2 + 0.005), TOP - 0.015, tz]);
      b.box("panel", tw - 0.08, 0.48, 0.018, [cx, TOP - 0.03 - 0.24, tz + td / 2 - 0.04]);
      for (const s of [-1, 1]) b.box("panel", 0.03, TOP - 0.03, td - 0.04, [cx + s * (tw / 2 - 0.02), (TOP - 0.03) / 2, tz]);
    }
    STATIONS.forEach((st: Station) => {
      const { x, tz } = st, mz = st.monitor[2], key = hh(st.i, 3) < 0.4 ? "beige2" : "beige", yaw = st.hero ? 0 : (hh(st.i, 4) - 0.5) * 0.1;
      // monitor (screen toward -z = the kid)
      b.at([x, TOP, mz], yaw, () => {
        b.add(key, foot, [0, 0.01, 0.0]).box(key, 0.09, 0.03, 0.09, [0, 0.03, 0.0]);
        b.add(key, bezel, [0, 0.04 + 0.16, -0.09]).add(key, back, [0, 0.04 + 0.165, 0.085]);
        b.add("dark", new THREE.PlaneGeometry(SW + 0.025, SH + 0.025), [0, 0.04 + 0.17, -0.1175], [0, Math.PI, 0]);
      });
      // tower on the table at the kid's left (+x): back panel toward the camera, front toward the kid
      // (the hero's tower stands on the floor under the table: his printer is at his left elbow)
      const tx = x + 0.36, tzz = tz + 0.15, ty = st.hero ? 0.19 : TOP + 0.18;
      b.box(key, 0.18, 0.36, 0.4, [tx, ty, tzz]);
      b.add("tb", new THREE.PlaneGeometry(0.16, 0.34), [tx, ty, tzz + 0.2015]);
      b.add("tf", new THREE.PlaneGeometry(0.16, 0.34), [tx, ty, tzz - 0.2015], [0, Math.PI, 0]);
      // keyboard + keys, mouse on its pad, cables to the back
      b.at([st.keyboard[0], TOP, st.keyboard[2]], yaw * 0.6, () => {
        b.box(key, 0.44, 0.022, 0.15, [0, 0.011, 0]);
        b.add("keys", new THREE.PlaneGeometry(0.42, 0.13), [0, 0.0225, 0], [-Math.PI / 2, 0, Math.PI]);
      });
      // (the crtSit cards draw their own mouse under the hand: never a 3D one at the hero's station, none at all with
      //  mice=false, i.e. when every station has a crtSit kid)
      if (mice && !st.hero) {
        b.box("pad", 0.22, 0.004, 0.19, [st.mouse[0], TOP + 0.002, st.mouse[2]]);
        b.add(key, mouse, [st.mouse[0], TOP + 0.019, st.mouse[2] + 0.01], [0, 0.15, 0]);
        const c1 = new THREE.CatmullRomCurve3([[st.mouse[0], TOP + 0.012, st.mouse[2] + 0.06], [st.mouse[0] + 0.02, TOP + 0.004, st.mouse[2] + 0.16], [x - 0.15, TOP + 0.004, tz + 0.2], [x - 0.04, TOP + 0.004, tz + 0.33]].map((p) => new THREE.Vector3(...(p as V3))));
        b.add("cable", new THREE.TubeGeometry(c1, 14, 0.0028, 5));
      }
      const c2 = new THREE.CatmullRomCurve3([[x - 0.02, TOP + 0.012, st.keyboard[2] + 0.075], [x + 0.08, TOP + 0.004, tz - 0.02], [tx - 0.12, TOP + 0.004, tz + 0.1], st.hero ? [tx - 0.1, TOP - 0.01, tz + 0.2] : [tx - 0.091, TOP + 0.05, tzz]].map((p) => new THREE.Vector3(...(p as V3))));
      b.add("cable", new THREE.TubeGeometry(c2, 14, 0.0032, 5));
      // the blue stacking chair behind the card plane (back toward -z)
      if (!(hideHeroChair && st.hero)) b.at(st.chair, (hh(st.i, 5) - 0.5) * 0.2, () => {
        b.box("chair", 0.38, 0.025, 0.36, [0, SEAT_H, 0]).box("chair", 0.38, 0.27, 0.02, [0, SEAT_H + 0.2, -0.19], [0.1, 0, 0]);
        for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add("metal", leg, [a * 0.16, SEAT_H / 2, c * 0.15]);
        b.box("metal", 0.36, 0.012, 0.012, [0, 0.06, -0.15]);
      });
    });
    return b.done();
  }, [hideHeroChair, mice]);
  const M = m as unknown as Record<string, THREE.Material>;
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={!lite && k !== "keys" && k !== "cable" && k !== "dark"} receiveShadow />)}</group>;
};

/** every screen but the hero's: merged planes per screen picture (glowing, no ink) */
const Screens: React.FC<{ skip?: number[]; lf: number; gain?: number }> = ({ skip = [], lf, gain = 1 }) => {
  const groups = useMemo(() => {
    const out: { v: number; geo: THREE.BufferGeometry }[] = [];
    for (let v = 0; v < LAB_SCREENS; v++) {
      const b = new Build();
      STATIONS.filter((s) => !skip.includes(s.i) && (s.i * 5 + 1) % LAB_SCREENS === v).forEach((s) => {
        b.at([s.x, TOP, s.monitor[2]], s.hero ? 0 : (hh(s.i, 4) - 0.5) * 0.1, () => b.add("s", new THREE.PlaneGeometry(SW, SH), [0, 0.04 + 0.17, -0.1195], [0, Math.PI, 0]));
      });
      const d = b.done();
      if (d.s) out.push({ v, geo: d.s });
    }
    return out;
  }, [skip.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const mats = useMemo(() => Array.from({ length: LAB_SCREENS }, (_, v) => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: labScreen(v), emissiveIntensity: 1.05, roughness: 0.2, toneMapped: false })), []);
  const flick = 0.96 + 0.04 * Math.sin(lf * 1.9) * Math.sin(lf * 0.37 + 1);
  mats.forEach((m) => { m.emissiveIntensity = 1.05 * gain * flick; });
  return <NoInk>{groups.map(({ v, geo }) => <mesh key={v} geometry={geo} material={mats[v]} />)}</NoInk>;
};

// ---------------------------------------------------------------- the laser printer (+ its cart)
/** a plain light-grey office laser printer (local front = +z): a page slot under the top lid, the face-up output tray
 *  in front, the paper cassette, a little control panel with green LEDs. `pages` = the frames each page starts to come
 *  out (it slides out over 12 frames and stays on the tray, printed side up); `f` = the frame. */
export const LaserPrinter: React.FC<{ pos: V3; rotY?: number; f?: number; pages?: number[]; rest?: number; lite?: boolean }> = ({ pos, rotY = 0, f = 0, pages = [], rest = 0, lite = false }) => {
  const m = useMemo(() => ({ body: std("#d8d6d0", 0.5), body2: std("#c4c1ba", 0.55), dark: std("#3a3b3e", 0.5), led: glow("#6aff7a", 3), page: new THREE.MeshStandardMaterial({ map: printedPage(), roughness: 0.85, side: THREE.DoubleSide }), blank: std("#f6f6f2", 0.85) }), []);
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.4, 0.26, 0.36, 3, 0.02), page: new THREE.PlaneGeometry(0.216, 0.279) }), []);
  const TRAY_Y = 0.168, TILT = 0.1;
  const pageAt = (k: number, u: number) => {
    // u 0 = still under the lid (z 0.02), 1 = resting on the tray; slight lift while sliding
    const z = 0.02 + (0.315 - 0.02) * u, y = TRAY_Y + 0.012 - Math.tan(TILT) * (z - 0.18) * (z > 0.18 ? 1 : 0) + k * 0.0016 + 0.006 * Math.sin(Math.PI * u);
    return { z, y };
  };
  const shown = pages.map((p0, k) => ({ k, u: Math.min(1, Math.max(0, (f - p0) / 12)) })).filter((p) => f >= pages[p.k]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.body} position={[0, 0.13, 0]} castShadow={!lite} receiveShadow />
      <mesh material={m.body2} position={[0, 0.262, -0.03]} rotation-x={-0.08}><boxGeometry args={[0.32, 0.01, 0.24]} /></mesh>
      <mesh material={m.dark} position={[0, 0.2, 0.181]}><boxGeometry args={[0.28, 0.014, 0.004]} /></mesh>
      <mesh material={m.body2} position={[0, 0.045, 0.182]}><boxGeometry args={[0.36, 0.07, 0.006]} /></mesh>
      <mesh material={m.dark} position={[0, 0.03, 0.186]}><boxGeometry args={[0.12, 0.012, 0.004]} /></mesh>
      {/* face-up output tray (sloping down to the front) */}
      <mesh material={m.body2} position={[0, TRAY_Y - 0.008, 0.3]} rotation-x={TILT} castShadow={!lite}><boxGeometry args={[0.25, 0.005, 0.25]} /></mesh>
      <mesh material={m.dark} position={[0.13, 0.245, 0.15]} rotation-x={-0.3}><boxGeometry args={[0.1, 0.012, 0.06]} /></mesh>
      <NoInk>{[0.11, 0.13].map((x) => <mesh key={x} material={m.led} position={[x, 0.252, 0.165]}><sphereGeometry args={[0.004, 8, 6]} /></mesh>)}</NoInk>
      {/* the pages already on the tray from before (`rest`), then the new ones sliding out */}
      {Array.from({ length: rest }, (_, k) => { const p = pageAt(k, 1); return <mesh key={`r${k}`} geometry={g.page} material={m.blank} position={[0.003 * ((k * 7) % 3 - 1), p.y, p.z]} rotation={[-Math.PI / 2 + TILT, 0, 0.02 * ((k * 5) % 3 - 1)]} receiveShadow />; })}
      {shown.map(({ k, u }) => { const p = pageAt(rest + k, u); return <mesh key={k} geometry={g.page} material={m.page} position={[0.004 * ((k * 3) % 3 - 1), p.y, p.z]} rotation={[-Math.PI / 2 + TILT, 0, 0.015 * ((k * 5) % 3 - 1)]} receiveShadow />; })}
    </group>
  );
};
const PrinterCart: React.FC<{ lite: boolean }> = ({ lite }) => {
  const m = useMemo(() => ({ metal: std("#7a7e86", 0.35, 0.6), top: std("#9a9ea6", 0.4, 0.5), ream: std("#f4f2ea", 0.8), wrap: std("#c83a3a", 0.6), wheel: std("#1e1e20", 0.6) }), []);
  const [cx, , cz] = PRINTER.cart, T = PRINTER.top;
  return (
    <group position={[cx, 0, cz]} rotation-y={PRINTER.rotY}>
      <mesh material={m.top} position={[0, T - 0.01, 0]} castShadow={!lite} receiveShadow><boxGeometry args={[0.52, 0.02, 0.46]} /></mesh>
      <mesh material={m.top} position={[0, 0.2, 0]} receiveShadow><boxGeometry args={[0.5, 0.015, 0.44]} /></mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c], i) => <mesh key={i} material={m.metal} position={[a * 0.24, T / 2, c * 0.21]}><boxGeometry args={[0.02, T, 0.02]} /></mesh>)}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c], i) => <mesh key={`w${i}`} material={m.wheel} position={[a * 0.23, 0.025, c * 0.2]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.025, 0.025, 0.02, 10]} /></mesh>)}
      {/* reams of paper on the lower shelf */}
      {[0, 1, 2].map((k) => <group key={k} position={[-0.12 + (k % 2) * 0.25, 0.235 + Math.floor(k / 2) * 0.055, 0.0]} rotation-y={k * 0.08}>
        <mesh material={m.ream} castShadow={!lite}><boxGeometry args={[0.22, 0.05, 0.28]} /></mesh>
        <mesh material={m.wrap} position={[0, 0, 0.001]}><boxGeometry args={[0.222, 0.03, 0.12]} /></mesh>
      </group>)}
    </group>
  );
};
/** the printer on its cart at the hero row (printer-local front turned toward the camera side) */
export const printerPos = (): { pos: V3; rotY: number } => {
  const [cx, , cz] = PRINTER.cart;
  return { pos: [cx, PRINTER.top, cz], rotY: PRINTER.rotY };
};

// ---------------------------------------------------------------- wall props
const Sheet: React.FC<{ map: THREE.Texture; pos: V3; rotY?: number; w: number; h: number; tilt?: number; tape?: boolean }> = ({ map, pos, rotY = 0, w, h, tilt = 0, tape = true }) => {
  const m = useMemo(() => ({ p: new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), tape: new THREE.MeshStandardMaterial({ color: "#f4eed8", roughness: 0.5, transparent: true, opacity: 0.7 }) }), [map]);
  return (
    <group position={pos} rotation={[0, rotY, tilt]}>
      <mesh material={m.p} position-z={0.004} receiveShadow><planeGeometry args={[w, h]} /></mesh>
      {tape ? [[-1, 1], [1, 1]].map(([sx, sy], i) => <mesh key={i} material={m.tape} position={[sx * (w / 2 - 0.02), sy * (h / 2 - 0.012), 0.007]} rotation-z={sx * 0.6}><planeGeometry args={[0.07, 0.025]} /></mesh>) : null}
    </group>
  );
};
const WallProps: React.FC<{ lite: boolean; front: boolean }> = ({ lite, front }) => {
  const t = useMemo(() => ({ rules: rulesPoster(), limit: printLimit(), safety: safetyPoster(), home: homeRowPoster(), board: board07() }), []);
  const m = useMemo(() => ({ cab: std("#8a8e94", 0.4, 0.5), cabD: std("#7e828a", 0.4, 0.5), handle: std("#c8c8c4", 0.3, 0.9), shelf: std("#a07a50", 0.6), binder: ["#2f5aa8", "#c83a3a", "#3a8a4a", "#2a2a2e", "#e8b83a"].map((c) => std(c, 0.5)), ream: std("#f4f2ea", 0.8), board: new THREE.MeshStandardMaterial({ map: t.board, roughness: 0.15, envMapIntensity: 0.6 }), frame: std("#b8bcc0", 0.3, 0.8), paper: std("#f2f0ea", 0.85) }), [t]);
  const back = Z0 + 0.001, rx = X1 - 0.001, lx = X0 + 0.001;
  return (
    <group>
      {/* back wall: the rules (centre, behind the kids), safety + home row */}
      <Sheet map={t.rules} pos={[0.15, 1.62, back]} w={0.72} h={1.0} tilt={0.01} />
      {!lite ? <Sheet map={t.safety} pos={[-0.72, 1.6, back]} w={0.5} h={0.7} tilt={-0.02} /> : null}
      <Sheet map={t.home} pos={[1.95, 1.55, back]} w={0.9} h={0.48} tilt={0.015} />
      {!lite ? <SchoolClock pos={[1.0, 2.35, Z0 + 0.03]} /> : null}
      {/* right wall: the print limit sign beside the printer, a supply shelf with reams and binders */}
      <Sheet map={t.limit} pos={[rx, 1.24, PRINTER.cart[2] - 0.3]} rotY={-Math.PI / 2} w={0.36} h={0.25} tilt={-0.03} />
      {!lite ? <group position={[X1 - 0.2, 0, -1.25]} rotation-y={-Math.PI / 2}>
        {[0.02, 0.62, 1.22, 1.82].map((y) => <mesh key={y} material={m.shelf} position={[0, y + 0.01, 0]} castShadow receiveShadow><boxGeometry args={[1.2, 0.025, 0.36]} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={s} material={m.shelf} position={[s * 0.6, 0.92, 0]} castShadow><boxGeometry args={[0.025, 1.84, 0.36]} /></mesh>)}
        {Array.from({ length: 4 }, (_, k) => <mesh key={`r${k}`} material={m.ream} position={[-0.42 + k * 0.24, 0.04 + 0.6 + 0.035, 0]} castShadow><boxGeometry args={[0.22, 0.07, 0.28]} /></mesh>)}
        {Array.from({ length: 11 }, (_, k) => <mesh key={`b${k}`} material={m.binder[k % 5]} position={[-0.5 + k * 0.07, 1.24 + 0.14, 0]} rotation-z={k === 10 ? 0.25 : 0} castShadow><boxGeometry args={[0.055, 0.28, 0.25]} /></mesh>)}
        {Array.from({ length: 3 }, (_, k) => <mesh key={`p${k}`} material={m.paper} position={[-0.3 + k * 0.3, 1.84 + 0.05, 0]} castShadow><boxGeometry args={[0.22, 0.1, 0.28]} /></mesh>)}
      </group> : null}
      {/* left wall: the door to the hall, the grey storage cabinet, the whiteboard */}
      <SchoolDoor pos={[X0, 0, LAB.door.z]} rotY={Math.PI / 2} w={LAB.door.w} h={LAB.door.h} leaf="#b8844e" frame="#5a3a3e" wood={false} depth={WT} />
      <group position={[X0 + 0.24, 0, -1.6]} rotation-y={Math.PI / 2}>
        <mesh material={m.cab} position-y={0.95} castShadow receiveShadow><boxGeometry args={[0.92, 1.9, 0.46]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.cabD} position={[s * 0.228, 0.95, 0.232]}><boxGeometry args={[0.44, 1.84, 0.006]} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={`h${s}`} material={m.handle} position={[s * 0.03, 1.0, 0.245]}><boxGeometry args={[0.015, 0.14, 0.015]} /></mesh>)}
      </group>
      {!lite ? <group position={[X0 + 0.006, 1.45, -0.1]} rotation-y={Math.PI / 2}>
        <mesh material={m.frame}><boxGeometry args={[1.9, 0.86, 0.02]} /></mesh>
        <mesh material={m.board} position-z={0.011}><planeGeometry args={[1.84, 0.8]} /></mesh>
      </group> : null}
      {front ? <group position={[0, 1.45, Z1 - 0.006]} rotation-y={Math.PI}>
        <mesh material={m.frame}><boxGeometry args={[2.6, 1.0, 0.02]} /></mesh>
        <mesh material={m.board} position-z={0.011}><planeGeometry args={[2.54, 0.94]} /></mesh>
      </group> : null}
      {/* the recycling bin next to the printer, crumpled pages on top */}
      <TrashCan pos={[X1 - 0.3, 0, 0.78]} color="#2f6ab0" h={0.55} />
      {[[0, 0], [0.06, 0.04], [-0.05, 0.05], [0.02, -0.06]].map(([dx, dz], i) => <mesh key={i} material={m.paper} position={[X1 - 0.3 + dx, 0.55 + 0.02 + i * 0.012, 0.78 + dz]} rotation={[i, i * 2, 0]}><icosahedronGeometry args={[0.045, 0]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the rest of the room: NOT computers
/** the lab aide's desk at the front-left (no computer on it: the sign-up clipboard, a bell, a mug, a pencil cup, a
 *  disk box; her empty chair behind it) and the low shelf along the back-left wall (binders, software boxes, reams, a
 *  globe) under the hand-made 15 MIN PER STUDENT sign. Merged per material; built once. */
const BINDERS = ["#2f5aa8", "#c83a3a", "#3a8a4a", "#2a2a2e", "#e8b83a", "#8a5ad8"];
const SOFT = ["#e0503a", "#3a6ad8", "#f0a83a", "#3ab04a"];
/** the 15 MIN sign over the low shelf (x, y on the back wall) */
const S_SIGN: [number, number] = [BACK_SHELF.x - 0.05, 1.5];
const LabCorner: React.FC<{ lite: boolean }> = ({ lite }) => {
  const t = useMemo(() => ({ sign: timeLimit(), sheet: signUpSheet(), globe: globeTex() }), []);
  const m = useMemo(() => {
    const out: Record<string, THREE.Material> = {
      top: std("#b8946a", 0.55), body: std("#8a8e94", 0.4, 0.5), bodyD: std("#7c8088", 0.42, 0.5), handle: std("#c8c8c4", 0.3, 0.9),
      wood: std("#a07a50", 0.6), woodD: std("#7e5c3a", 0.65), chair: std("#2a2c34", 0.6), metal: std("#6c7078", 0.35, 0.6),
      board: std("#9a7448", 0.6), clip: std("#c8c8cc", 0.3, 0.9), sheet: new THREE.MeshStandardMaterial({ map: t.sheet, roughness: 0.8 }),
      mug: std("#c83a3a", 0.5), brass: std("#c8a040", 0.3, 0.8), dark: std("#2a2a2e", 0.55), pencil: std("#e8b83a", 0.5), label: std("#ece8dc", 0.75),
      ream: std("#f4f2ea", 0.8), globe: new THREE.MeshStandardMaterial({ map: t.globe, roughness: 0.45 }),
    };
    BINDERS.forEach((c, i) => { out[`b${i}`] = std(c, 0.5); });
    SOFT.forEach((c, i) => { out[`s${i}`] = std(c, 0.55); });
    return out;
  }, [t]);
  const geo = useMemo(() => {
    const b = new Build();
    // ---- the aide's desk (local: she sits at -z, the front panel faces +z = the camera side)
    const { w, d, top } = AIDE;
    b.at(AIDE.desk, 0, () => {
      b.box("top", w, 0.03, d, [0, top - 0.015, 0]);
      b.box("body", 0.4, top - 0.03, d - 0.04, [-w / 2 + 0.22, (top - 0.03) / 2, 0]);          // drawer pedestal (left)
      b.box("body", 0.03, top - 0.03, d - 0.04, [w / 2 - 0.03, (top - 0.03) / 2, 0]);           // panel leg (right)
      b.box("bodyD", w - 0.06, 0.44, 0.016, [0, top - 0.03 - 0.22, d / 2 - 0.035]);            // modesty panel
      for (const y of [0.16, 0.4, 0.6]) b.box("handle", 0.12, 0.012, 0.012, [-w / 2 + 0.22, y, -d / 2 + 0.005]);
      // the clipboard propped against two binders lying flat, the sheet toward the camera
      b.box("b0", 0.3, 0.05, 0.25, [-0.08, top + 0.025, -0.12], [0, 0.1, 0]).box("b3", 0.3, 0.05, 0.25, [-0.07, top + 0.075, -0.12], [0, -0.06, 0]);
      b.at([-0.08, top, 0.06], 0.05, () => {
        const th = 0.42, ch = 0.32, cy = (ch / 2) * Math.cos(th), cz = -(ch / 2) * Math.sin(th);
        b.box("board", 0.24, ch, 0.008, [0, cy, cz], [-th, 0, 0]);
        b.add("sheet", new THREE.PlaneGeometry(0.21, 0.28), [0, cy - 0.012 * Math.cos(th) + 0.0045 * Math.sin(th), cz + 0.012 * Math.sin(th) + 0.0045 * Math.cos(th)], [-th, 0, 0]);
        b.box("clip", 0.09, 0.03, 0.014, [0, ch * Math.cos(th) - 0.015, -ch * Math.sin(th) + 0.01], [-th, 0, 0]);
      });
      // the desk bell, the mug, the pencil cup, a disk box
      b.add("dark", new THREE.CylinderGeometry(0.045, 0.048, 0.016, 16), [0.3, top + 0.008, 0.1]);
      b.add("brass", new THREE.SphereGeometry(0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), [0.3, top + 0.016, 0.1]).add("brass", new THREE.CylinderGeometry(0.007, 0.007, 0.02, 8), [0.3, top + 0.062, 0.1]);
      b.add("mug", new THREE.CylinderGeometry(0.04, 0.037, 0.095, 14), [-0.42, top + 0.0475, -0.02]).add("mug", new THREE.TorusGeometry(0.025, 0.007, 6, 12), [-0.465, top + 0.05, -0.02], [0, 0, 0]);
      b.add("dark", new THREE.CylinderGeometry(0.035, 0.032, 0.1, 12), [0.45, top + 0.05, -0.14]);
      [[-0.15, 0.1], [0.12, -0.08], [0.02, 0.16]].forEach(([rx, rz], i) => b.add("pencil", new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6), [0.45 + rx * 0.08, top + 0.1 + 0.02 * i, -0.14 + rz * 0.08], [rx, 0, rz]));
      b.box("dark", 0.17, 0.08, 0.11, [0.12, top + 0.04, -0.16], [0, 0.25, 0]).box("label", 0.12, 0.04, 0.002, [0.12 + 0.056 * Math.sin(0.25), top + 0.045, -0.16 + 0.056 * Math.cos(0.25)], [0, 0.25, 0]);
      // her empty office chair, pushed in a little
      b.at([0.05, 0, -d / 2 - 0.22], 0.25, () => {
        b.box("chair", 0.46, 0.07, 0.44, [0, 0.47, 0]).box("chair", 0.44, 0.44, 0.06, [0, 0.8, -0.21], [-0.08, 0, 0]);
        b.add("metal", new THREE.CylinderGeometry(0.022, 0.022, 0.4, 8), [0, 0.24, 0]);
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; b.box("metal", 0.3, 0.025, 0.04, [0.14 * Math.cos(a), 0.05, 0.14 * Math.sin(a)], [0, -a, 0]); }
      });
    });
    // ---- the low shelf along the back wall (local: its open face toward +z)
    const S = BACK_SHELF, sd = S.d;
    b.at([S.x, 0, Z0 + sd / 2 + 0.01], 0, () => {
      for (const s of [-1, 1]) b.box("wood", 0.025, S.h, sd, [s * (S.w / 2 - 0.0125), S.h / 2, 0]);
      for (const y of [0.06, S.h / 2, S.h - 0.0125]) b.box("wood", S.w, 0.025, sd, [0, y, 0]);
      b.box("woodD", S.w - 0.05, S.h, 0.01, [0, S.h / 2, -sd / 2 + 0.006]).box("woodD", S.w - 0.05, 0.05, 0.02, [0, 0.025, sd / 2 - 0.02]);
      // lower: a row of binders (a couple leaning), then a stack of reams
      let x = -S.w / 2 + 0.06;
      for (let k = 0; k < 13; k++, x += 0.062) b.box(`b${(k * 5 + 2) % BINDERS.length}`, 0.055, 0.32, 0.26, [x + (k === 12 ? 0.04 : 0), 0.073 + 0.16 - (k === 12 ? 0.02 : 0), 0.0], [0, 0, k === 12 ? -0.3 : 0]);
      for (let k = 0; k < 3; k++) b.box("ream", 0.22, 0.055, 0.28, [S.w / 2 - 0.2, 0.073 + 0.028 + k * 0.056, 0], [0, k * 0.07 - 0.07, 0]);
      // upper: software boxes standing in a row, a stack of manuals lying flat
      x = -S.w / 2 + 0.12;
      for (let k = 0; k < 7; k++, x += 0.085) b.box(`s${k % SOFT.length}`, 0.07, 0.3 - (k % 3) * 0.03, 0.22, [x, S.h / 2 + 0.0125 + (0.3 - (k % 3) * 0.03) / 2, 0.02]);
      for (let k = 0; k < 4; k++) b.box(k % 2 ? "label" : `b${k}`, 0.26, 0.035, 0.2, [0.35, S.h / 2 + 0.03 + k * 0.036, 0.02], [0, (k % 3) * 0.08 - 0.08, 0]);
      // on top: the globe on its stand, a stack of paper
      b.add("dark", new THREE.CylinderGeometry(0.07, 0.08, 0.025, 14), [0.42, S.h + 0.0125, 0]).add("brass", new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), [0.42, S.h + 0.065, 0]);
      b.add("globe", new THREE.SphereGeometry(0.15, 24, 16), [0.42, S.h + 0.25, 0], [0, 0.8, 0.41]);
      b.add("brass", new THREE.TorusGeometry(0.162, 0.006, 6, 32, Math.PI * 1.1), [0.42, S.h + 0.25, 0], [0, 0, 0.41 - Math.PI * 0.55]);
      for (let k = 0; k < 4; k++) b.box("ream", 0.22, 0.055, 0.28, [-0.45, S.h + 0.0275 + k * 0.056, 0], [0, k * 0.09 - 0.1, 0]);
    });
    return b.done();
  }, []);
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} castShadow={!lite && k !== "sheet" && k !== "label"} receiveShadow />)}
      <Sheet map={t.sign} pos={[S_SIGN[0], S_SIGN[1], Z0 + 0.001]} w={0.62} h={0.44} tilt={-0.02} />
    </group>
  );
};
// ---------------------------------------------------------------- the lab
export type Lab06Props = {
  lite?: boolean;                 // hook dollhouse: fewer props, no rig / env / extra lights
  lf?: number;                    // local frame (screen flicker)
  rig?: boolean;                  // default: !lite
  rigOverrides?: RigProps;
  front?: boolean;                // add the front wall (+z) for shots looking toward the front (default false)
  heroScreen?: THREE.Texture;     // the picture on the hero CRT (default: the encyclopedia page)
  heroGain?: number;
  printer?: { f: number; pages: number[]; rest?: number };   // printer pages coming out (default: idle, 2 pages lying there)
  hideHeroChair?: boolean;
  /** false = no 3D mice / pads at any station (crtSit cards draw the mouse in the hand; the hero's station never has one) */
  mice?: boolean;
  lamps?: number;                 // troffer brightness (0 = off)
};
export const Lab06: React.FC<Lab06Props> = ({ lite = false, lf = 0, rig, rigOverrides, front = false, heroScreen, heroGain = 1.25, printer, hideHeroChair, mice = true, lamps = 1 }) => {
  const hero = heroScreen ?? wikiScreen("page");
  const fix = useMemo(() => [-1.6, 1.6].flatMap((x) => [-1.4, 0, 1.4].map((z) => [x, H, z] as V3)), []);
  const spots: EnvSpot[] = useMemo(() => [
    ...fix.map((p) => ({ c: "#fff8ec", k: 4, p, s: [1.2, 0.03, 0.6] as V3 })),
    ...STATIONS.map((s) => ({ c: "#cfe0ff", k: 1.2, p: s.screen, s: [0.3, 0.22, 0.02] as V3 })),
  ], [fix]);
  const pp = printerPos();
  return (
    <group>
      {(rig ?? !lite) ? <LookRig {...LAB_RIG} {...rigOverrides} /> : null}
      {!lite ? <SchoolEnv id={`lab06${front ? "f" : ""}`} min={[X0, 0, Z0]} max={[X1, H, Z1]} base="#d8d2c4" floor="#7a8392" spots={spots} intensity={0.55} /> : null}
      <Shell front={front} lite={lite} />
      <Furniture lite={lite} hideHeroChair={hideHeroChair} mice={mice} />
      <Screens skip={[HERO_ST.i]} lf={lf} />
      <CrtGlass pos={HERO_ST.screen} map={hero} gain={heroGain} />
      <WallProps lite={lite} front={front} />
      <LabCorner lite={lite} />
      <PrinterCart lite={lite} />
      <LaserPrinter pos={pp.pos} rotY={pp.rotY} f={printer?.f ?? 0} pages={printer?.pages ?? []} rest={printer?.rest ?? 2} lite={lite} />
      {fix.map((p, k) => <Troffer key={k} pos={p} on={lamps} light={lite ? 0 : 1.1} color="#fff6ea" />)}
      {!lite ? <pointLight position={[HERO_ST.screen[0], HERO_ST.screen[1], HERO_ST.screen[2] - 0.25]} color="#cfdcff" intensity={0.35} distance={1.6} decay={2} /> : null}
    </group>
  );
};
