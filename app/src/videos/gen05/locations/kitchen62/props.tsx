// Video 05, 1962 kitchen props (code-built; drawn surfaces from draw.ts): the formica table with chrome legs, chrome +
// red vinyl chairs, a pastel-pink fridge, white enamel counters with the sink and a chrome toaster (toast pops),
// canisters, a range, a rotary wall phone, a cast-iron radiator, the encyclopedia wall shelf (20 identical volumes, the
// "M" gap), a sunburst clock, the open volume on the table (pages flip), a composition book, the ditto worksheet,
// #2 pencils (any length down to a stub), the pink eraser and its crumbs, milk + cookies, the frosted ceiling fixture.
// Paper / books lie upright for the CAMERA (stage convention: the viewer reads them).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { clockFace } from "../../../gen03/locations/rooms/draw";
import { pleatGeo } from "../../../gen03/locations/rooms/furniture";
import { S62, K62, TABLE } from "./layout";
import { formica, gingham, spine, coverBoard, bookPage, notebookPage, worksheet, calendar62, essayPage, VOLUMES, VOL_M, handTex, HAND_TEX, HAND_TIP, otsTex, OTS_TEX } from "./draw";
import { UNTONE_GLSL } from "../../../../engine/tone";

const { z0: Z0, win: WIN, x0: X0 } = S62;
export const CT62 = 0.92;   // counter top
const CHROME = () => std("#e6e9ee", 0.14, 1);
const tiled = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.anisotropy = 8; c.needsUpdate = true; return c; };

// ================================================================ furniture
/** the dinette table: aqua boomerang formica top with a ribbed chrome edge band, chrome apron + tube legs */
export const Table62: React.FC<{ pos?: V3; w?: number; d?: number; top?: number }> = ({ pos = TABLE.pos, w = TABLE.w, d = TABLE.d, top = TABLE.top }) => {
  const m = useMemo(() => ({ top: new THREE.MeshStandardMaterial({ map: tiled(formica("#93d2c8"), w / 0.5, d / 0.5), roughness: 0.32 }), chrome: CHROME(), foot: std("#2a2a2c", 0.6), under: std("#d8d2c4", 0.7) }), [w, d]);
  const lx = w / 2 - 0.07, lz = d / 2 - 0.07, lh = top - 0.035;
  return (
    <group position={pos}>
      <mesh material={m.top} position-y={top - 0.015} castShadow receiveShadow><boxGeometry args={[w, 0.03, d]} /></mesh>
      {/* ribbed chrome edge band */}
      {[[0, d / 2 + 0.003, w + 0.012, 0.006], [0, -d / 2 - 0.003, w + 0.012, 0.006]].map(([x, z, bw, bd], i) => <mesh key={i} material={m.chrome} position={[x, top - 0.016, z]} castShadow><boxGeometry args={[bw, 0.036, bd]} /></mesh>)}
      {[[w / 2 + 0.003, 0], [-w / 2 - 0.003, 0]].map(([x, z], i) => <mesh key={i} material={m.chrome} position={[x, top - 0.016, z]} castShadow><boxGeometry args={[0.006, 0.036, d + 0.012]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} material={m.chrome} position={[0, top - 0.008 + 0.0, s * (d / 2 + 0.0065)]}><boxGeometry args={[w + 0.014, 0.004, 0.002]} /></mesh>)}
      {/* apron + legs */}
      <mesh material={m.under} position-y={top - 0.06} castShadow><boxGeometry args={[w - 0.14, 0.05, d - 0.14]} /></mesh>
      {[[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh material={m.chrome} position-y={lh / 2 + 0.012} castShadow><cylinderGeometry args={[0.018, 0.015, lh - 0.024, 16]} /></mesh>
          <mesh material={m.foot} position-y={0.01}><cylinderGeometry args={[0.02, 0.022, 0.02, 14]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** dinette chair: chrome tube frame, red vinyl seat + back (rotY 0 = the sitter faces +z); `cushion` = a flat cushion
 *  on the seat (the boy sits on it to reach the table) */
export const Chair62: React.FC<{ pos: V3; rotY?: number; seat?: number; cushion?: number; color?: string }> = ({ pos, rotY = 0, seat = K62.chairSeat, cushion = 0, color = "#c8433a" }) => {
  const g = useMemo(() => ({ seat: new RoundedBoxGeometry(0.42, 0.07, 0.4, 3, 0.03), back: new RoundedBoxGeometry(0.4, 0.2, 0.06, 3, 0.025), cush: new RoundedBoxGeometry(0.38, cushion || 0.05, 0.36, 3, 0.02) }), [cushion]);
  const m = useMemo(() => ({ vinyl: std(color, 0.38), chrome: CHROME(), cush: std("#e8d8a8", 0.9) }), [color]);
  const leg = (x: number, z: number, h: number, y0 = 0) => <mesh key={`${x}${z}${h}`} material={m.chrome} position={[x, y0 + h / 2, z]} castShadow><cylinderGeometry args={[0.012, 0.012, h, 10]} /></mesh>;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.seat} material={m.vinyl} position-y={seat - 0.035} castShadow receiveShadow />
      {leg(-0.18, 0.16, seat - 0.07)}{leg(0.18, 0.16, seat - 0.07)}{leg(-0.18, -0.16, seat - 0.07)}{leg(0.18, -0.16, seat - 0.07)}
      {leg(-0.17, -0.19, 0.44, seat - 0.02)}{leg(0.17, -0.19, 0.44, seat - 0.02)}
      <mesh geometry={g.back} material={m.vinyl} position={[0, seat + 0.33, -0.2]} castShadow />
      {cushion > 0 ? <mesh geometry={g.cush} material={m.cush} position={[0, seat + cushion / 2, 0.01]} castShadow receiveShadow /> : null}
    </group>
  );
};

/** rounded 1950s refrigerator in pastel pink: big radius top, chrome lever handle, a chrome badge (no name), grille */
export const Fridge62: React.FC<{ pos?: V3; color?: string }> = ({ pos = K62.fridge, color = "#f0b4bb" }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.78, 1.62, 0.7, 6, 0.09), handle: new RoundedBoxGeometry(0.05, 0.22, 0.05, 3, 0.02) }), []);
  const m = useMemo(() => ({ enamel: std(color, 0.28), chrome: CHROME(), dark: std("#3a3436", 0.6), seam: std("#b98288", 0.6) }), [color]);
  return (
    <group position={pos}>
      <mesh geometry={g.body} material={m.enamel} position={[0, 0.83, 0]} castShadow receiveShadow />
      <mesh material={m.seam} position={[0, 1.18, 0.352]}><boxGeometry args={[0.7, 0.008, 0.004]} /></mesh>
      <mesh geometry={g.handle} material={m.chrome} position={[0.27, 1.02, 0.36]} castShadow />
      <mesh material={m.chrome} position={[0.27, 1.13, 0.37]} castShadow><boxGeometry args={[0.03, 0.03, 0.06]} /></mesh>
      <mesh material={m.chrome} position={[-0.05, 1.42, 0.351]}><boxGeometry args={[0.24, 0.05, 0.006]} /></mesh>
      <mesh material={m.dark} position={[0, 0.07, 0.33]}><boxGeometry args={[0.6, 0.07, 0.02]} /></mesh>
      {[...Array(6)].map((_, i) => <mesh key={i} material={m.chrome} position={[-0.25 + i * 0.1, 0.07, 0.342]}><boxGeometry args={[0.06, 0.012, 0.004]} /></mesh>)}
    </group>
  );
};

/** white enamel base cabinets along the back wall (x0..x1) with chrome pulls + aqua formica top + the sink under the
 *  window; a wall cabinet above the fridge */
export const Counters62: React.FC<{ x0?: number; x1?: number }> = ({ x0 = 0.05, x1 = 1.7 }) => {
  const m = useMemo(() => ({ enamel: std("#f2efe6", 0.3), kick: std("#2e2a28", 0.8), chrome: CHROME(), top: new THREE.MeshStandardMaterial({ map: tiled(formica("#93d2c8"), (x1 - x0) / 0.5, 1.3), roughness: 0.32 }), sink: std("#f6f5ef", 0.18), drain: std("#9a9ea4", 0.3, 0.8) }), [x0, x1]);
  const dep = 0.62, n = Math.round((x1 - x0) / 0.5), w = (x1 - x0) / n, zf = Z0 + dep, sx = (WIN.x0 + WIN.x1) / 2;
  return (
    <group>
      <mesh material={m.enamel} position={[(x0 + x1) / 2, (CT62 - 0.04 + 0.1) / 2, Z0 + dep / 2 - 0.01]} castShadow receiveShadow><boxGeometry args={[x1 - x0, CT62 - 0.14, dep - 0.04]} /></mesh>
      <mesh material={m.kick} position={[(x0 + x1) / 2, 0.05, Z0 + dep / 2 - 0.04]}><boxGeometry args={[x1 - x0, 0.1, dep - 0.08]} /></mesh>
      {[...Array(n)].map((_, i) => {
        const cx = x0 + w * (i + 0.5);
        return (
          <group key={i}>
            <mesh material={m.enamel} position={[cx, CT62 - 0.13, zf - 0.01]} castShadow><boxGeometry args={[w - 0.014, 0.15, 0.022]} /></mesh>
            <mesh material={m.enamel} position={[cx, 0.42, zf - 0.01]} castShadow><boxGeometry args={[w - 0.014, 0.6, 0.022]} /></mesh>
            <mesh material={m.chrome} position={[cx, CT62 - 0.13, zf + 0.012]}><boxGeometry args={[0.12, 0.016, 0.016]} /></mesh>
            <mesh material={m.chrome} position={[cx + (i % 2 ? -1 : 1) * (w / 2 - 0.06), 0.6, zf + 0.012]}><boxGeometry args={[0.016, 0.1, 0.016]} /></mesh>
          </group>
        );
      })}
      <mesh material={m.top} position={[(x0 + x1) / 2, CT62 - 0.018, Z0 + dep / 2 + 0.01]} castShadow receiveShadow><boxGeometry args={[x1 - x0 + 0.02, 0.036, dep + 0.02]} /></mesh>
      <mesh material={m.chrome} position={[(x0 + x1) / 2, CT62 - 0.018, zf + 0.022]}><boxGeometry args={[x1 - x0 + 0.03, 0.038, 0.006]} /></mesh>
      {/* porcelain sink + faucet */}
      <mesh material={m.sink} position={[sx, CT62 + 0.002, Z0 + 0.32]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.66, 0.42]} /></mesh>
      <mesh material={m.drain} position={[sx, CT62 + 0.004, Z0 + 0.34]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.03, 16]} /></mesh>
      <group position={[sx, CT62, Z0 + 0.08]}>
        <mesh material={m.chrome} position-y={0.1}><cylinderGeometry args={[0.014, 0.018, 0.2, 12]} /></mesh>
        <mesh material={m.chrome} position={[0, 0.2, 0.08]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, 0.17, 10]} /></mesh>
        {[-0.09, 0.09].map((x) => <mesh key={x} material={m.chrome} position={[x, 0.04, 0]}><cylinderGeometry args={[0.02, 0.016, 0.05, 10]} /></mesh>)}
      </group>
      {/* wall cabinet above the fridge */}
      <mesh material={m.enamel} position={[K62.fridge[0], 2.17, Z0 + 0.17]} castShadow><boxGeometry args={[0.8, 0.52, 0.32]} /></mesh>
      {[-0.2, 0.2].map((x) => <mesh key={x} material={m.chrome} position={[K62.fridge[0] + x, 1.95, Z0 + 0.34]}><boxGeometry args={[0.1, 0.014, 0.014]} /></mesh>)}
    </group>
  );
};

/** café curtains on the window: two short gingham panels on a tension rod + a ruffled valance */
export const Cafe62: React.FC = () => {
  const ww = WIN.x1 - WIN.x0, cx = (WIN.x0 + WIN.x1) / 2, ph = (WIN.y1 - WIN.y0) * 0.46, pw = ww / 2 + 0.02, z = Z0 + 0.065;
  const g = useMemo(() => ({ panel: pleatGeo(pw, ph, 9, 0.018, 2), val: pleatGeo(ww + 0.14, 0.2, 16, 0.02, 5) }), [pw, ph, ww]);
  const m = useMemo(() => ({ cloth: new THREE.MeshStandardMaterial({ map: tiled(gingham(), 2.2, 1.4), roughness: 0.9, side: THREE.DoubleSide }), rod: std("#e8e4dc", 0.35, 0.3) }), []);
  return (
    <group>
      <mesh material={m.rod} position={[cx, WIN.y0 + ph + 0.03, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.007, 0.007, ww + 0.08, 10]} /></mesh>
      {[WIN.x0 + pw / 2 - 0.01, WIN.x1 - pw / 2 + 0.01].map((x, i) => <mesh key={i} geometry={g.panel} material={m.cloth} position={[x, WIN.y0 + ph / 2 + 0.03, z + 0.012]} castShadow receiveShadow />)}
      <mesh geometry={g.val} material={m.cloth} position={[cx, WIN.y1 + 0.02, z + 0.03]} />
    </group>
  );
};

/** chrome pop-up toaster on the counter; `pop` 0..1 = the two slices jumping up (eased by the caller) */
export const Toaster62: React.FC<{ pos?: V3; pop?: number; rotY?: number }> = ({ pos = K62.toaster, pop = 0, rotY = 0 }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.27, 0.19, 0.15, 5, 0.06), toast: new RoundedBoxGeometry(0.11, 0.11, 0.014, 3, 0.012) }), []);
  const m = useMemo(() => ({ chrome: std("#eef0f2", 0.1, 1), bake: std("#d79a52", 0.85), slot: std("#1a1a1a", 0.8), knob: std("#2a2a2a", 0.5) }), []);
  const ty = 0.12 + pop * 0.075;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.chrome} position-y={0.095} castShadow receiveShadow />
      {[-0.03, 0.03].map((z) => <mesh key={z} material={m.slot} position={[0, 0.19, z]}><boxGeometry args={[0.13, 0.004, 0.018]} /></mesh>)}
      {[-0.03, 0.03].map((z) => <mesh key={`t${z}`} geometry={g.toast} material={m.bake} position={[0, ty, z]} castShadow />)}
      <mesh material={m.knob} position={[0.14, 0.12, 0]}><boxGeometry args={[0.02, 0.02, 0.04]} /></mesh>
    </group>
  );
};

/** four canisters (FLOUR SUGAR COFFEE TEA, painted letters) */
export const Canisters62: React.FC<{ pos?: V3 }> = ({ pos = [0.2, CT62, Z0 + 0.16] }) => {
  const m = useMemo(() => ({ body: std("#f6efe2", 0.3), lid: std("#d8433a", 0.35), band: std("#d8433a", 0.4) }), []);
  return (
    <group position={pos}>
      {[0.12, 0.1, 0.085, 0.07].map((h, i) => (
        <group key={i} position={[-0.0 + i * 0.105 - 0.16, 0, i % 2 ? 0.02 : 0]}>
          <mesh material={m.body} position-y={h + 0.03} castShadow><cylinderGeometry args={[0.048, 0.048, (h + 0.03) * 2, 20]} /></mesh>
          <mesh material={m.band} position-y={(h + 0.03) * 1.1}><cylinderGeometry args={[0.0485, 0.0485, 0.02, 20]} /></mesh>
          <mesh material={m.lid} position-y={(h + 0.03) * 2 + 0.01}><cylinderGeometry args={[0.05, 0.05, 0.02, 20]} /></mesh>
          <mesh material={m.lid} position-y={(h + 0.03) * 2 + 0.03}><sphereGeometry args={[0.012, 10, 8]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** a white enamel range on the left wall (faces +x): four burners, a back panel with chrome knobs */
export const Range62: React.FC<{ pos?: V3 }> = ({ pos = [X0 + 0.34, 0, -0.35] }) => {
  const m = useMemo(() => ({ enamel: std("#f2efe6", 0.25), dark: std("#262426", 0.5), chrome: CHROME(), glass: std("#3a3a3a", 0.15) }), []);
  return (
    <group position={pos} rotation-y={Math.PI / 2}>
      <mesh material={m.enamel} position-y={0.45} castShadow receiveShadow><boxGeometry args={[0.76, 0.9, 0.62]} /></mesh>
      <mesh material={m.dark} position={[0, 0.905, 0]}><boxGeometry args={[0.7, 0.01, 0.56]} /></mesh>
      {[[-0.18, -0.13], [0.18, -0.13], [-0.18, 0.13], [0.18, 0.13]].map(([x, z], i) => <mesh key={i} material={m.chrome} position={[x, 0.915, z]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.04, 0.085, 20]} /></mesh>)}
      <mesh material={m.enamel} position={[0, 1.05, -0.29]} castShadow><boxGeometry args={[0.76, 0.3, 0.06]} /></mesh>
      <mesh material={m.glass} position={[0, 1.06, -0.258]}><boxGeometry args={[0.2, 0.1, 0.004]} /></mesh>
      {[-0.3, -0.22, 0.22, 0.3].map((x) => <mesh key={x} material={m.chrome} position={[x, 1.0, -0.25]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.018, 0.018, 0.025, 12]} /></mesh>)}
      <mesh material={m.chrome} position={[0, 0.55, 0.316]}><boxGeometry args={[0.5, 0.02, 0.02]} /></mesh>
      <mesh material={m.glass} position={[0, 0.4, 0.312]}><boxGeometry args={[0.36, 0.2, 0.004]} /></mesh>
    </group>
  );
};

/** rotary wall phone (aqua) with the coiled cord, on a wall plane; rotY 0 = faces +z */
export const WallPhone62: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.13, 0.2, 0.08, 4, 0.03), hand: new RoundedBoxGeometry(0.05, 0.2, 0.045, 3, 0.02) }), []);
  const m = useMemo(() => ({ c: std("#8fc9c0", 0.3), dial: std("#f4f1ea", 0.4), cord: std("#7ab8ae", 0.5) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.c} position-z={0.04} castShadow />
      <mesh material={m.dial} position={[0, -0.03, 0.083]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 0.008, 22]} /></mesh>
      <mesh geometry={g.hand} material={m.c} position={[-0.085, 0.0, 0.06]} castShadow />
      <mesh material={m.cord} position={[-0.09, -0.2, 0.06]}><cylinderGeometry args={[0.008, 0.008, 0.22, 8]} /></mesh>
    </group>
  );
};

/** cast-iron radiator under the shelf (painted cream) */
export const Radiator62: React.FC<{ pos?: V3; w?: number }> = ({ pos = [-0.5, 0, Z0 + 0.09], w = 0.8 }) => {
  const m = useMemo(() => std("#e9e2cf", 0.6), []);
  const n = Math.round(w / 0.065);
  return (
    <group position={pos}>
      {[...Array(n)].map((_, i) => <mesh key={i} material={m} position={[-w / 2 + (i + 0.5) * (w / n), 0.33, 0]} castShadow receiveShadow><boxGeometry args={[w / n - 0.012, 0.56, 0.12]} /></mesh>)}
      <mesh material={m} position={[0, 0.08, 0]}><boxGeometry args={[w, 0.03, 0.1]} /></mesh>
      <mesh material={m} position={[0, 0.6, 0]}><boxGeometry args={[w, 0.03, 0.1]} /></mesh>
    </group>
  );
};

/** atomic-age sunburst wall clock: brass rays around a face, hands at h:m (faces +z) */
export const Sunburst62: React.FC<{ pos?: V3; time?: [number, number]; r?: number }> = ({ pos = K62.clock, time = [4, 20], r = 0.085 }) => {
  const m = useMemo(() => ({ brass: std("#c9a24a", 0.3, 0.85), face: new THREE.MeshStandardMaterial({ map: clockFace(), transparent: true, roughness: 0.6 }), hand: std("#1a1714", 0.5), ball: std("#c9a24a", 0.3, 0.85) }), []);
  const ha = -((time[0] % 12) + time[1] / 60) / 12 * Math.PI * 2, ma = -(time[1] / 60) * Math.PI * 2;
  return (
    <group position={pos}>
      {[...Array(16)].map((_, i) => { const a = (i / 16) * Math.PI * 2, L = i % 2 ? 0.1 : 0.15; return (
        <group key={i} rotation-z={a}>
          <mesh material={m.brass} position={[0, r + L / 2, 0.012]} castShadow><boxGeometry args={[0.008, L, 0.006]} /></mesh>
          {i % 2 === 0 ? <mesh material={m.ball} position={[0, r + L, 0.012]}><sphereGeometry args={[0.012, 10, 8]} /></mesh> : null}
        </group>); })}
      <mesh material={m.brass} rotation-x={Math.PI / 2} position-z={0.015} castShadow><cylinderGeometry args={[r + 0.012, r + 0.012, 0.03, 32]} /></mesh>
      <mesh material={m.face} position-z={0.031}><circleGeometry args={[r, 32]} /></mesh>
      <group position-z={0.036} rotation-z={ha}><mesh material={m.hand} position-y={r * 0.25}><boxGeometry args={[0.008, r * 0.55, 0.003]} /></mesh></group>
      <group position-z={0.039} rotation-z={ma}><mesh material={m.hand} position-y={r * 0.38}><boxGeometry args={[0.005, r * 0.82, 0.003]} /></mesh></group>
    </group>
  );
};

/** a calendar hanging on a wall plane (faces +z unless rotated) */
export const Calendar62: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: calendar62(), roughness: 0.9 }), []);
  return <mesh material={m} position={pos} rotation-y={rotY}><planeGeometry args={[0.26, 0.39]} /></mesh>;
};

// ================================================================ books
const VOL = { h: 0.22, d: 0.155, t: 0.052 };
const pageEdge = () => std("#efe4c6", 0.9);
/** one closed volume standing on a shelf, spine to +z, i = which letters */
export const Volume: React.FC<{ i: number; pos: V3; tilt?: number }> = ({ i, pos, tilt = 0 }) => {
  const m = useMemo(() => {
    const cover = std("#6a1d22", 0.6), pages = pageEdge();
    return [cover, cover, pages, pages, new THREE.MeshStandardMaterial({ map: spine(i), roughness: 0.55 }), pages];
  }, [i]);
  return (
    <group position={pos} rotation-z={tilt}>
      <mesh material={m} position={[0, VOL.h / 2, 0]} castShadow receiveShadow><boxGeometry args={[VOL.t, VOL.h, VOL.d]} /></mesh>
    </group>
  );
};

/** the honey-pine wall shelf with the 20-volume set (the M volume missing: it is on the table, the N-O volume leans
 *  into the gap) + a few cookbooks and a cookie jar on the lower board. `full` = the M volume back on the shelf. */
export const EncyclopediaShelf: React.FC<{ full?: boolean; lite?: boolean }> = ({ full = false, lite = false }) => {
  const { x0, x1, ys, depth } = K62.shelf, z = Z0 + depth / 2, top = 1.92;
  const m = useMemo(() => ({ wood: std("#c89a5e", 0.55), jar: std("#e9d6b0", 0.35), lid: std("#c8433a", 0.4), books: ["#2f5d8a", "#d8a83a", "#4a7a4a"].map((c) => std(c, 0.6)) }), []);
  const order = VOLUMES.map((_, i) => i).filter((i) => full || i !== VOL_M);
  let x = x0 + 0.06;
  const vols: React.ReactNode[] = [];
  order.forEach((i, k) => {
    const lean = !full && order[k - 1] === VOL_M - 1 && i === VOL_M + 1;
    if (!full && i === VOL_M + 1) x += VOL.t * 0.55;            // the gap (the leaning neighbour fills part of it)
    vols.push(<Volume key={i} i={i} pos={[x + VOL.t / 2 - (lean ? 0.012 : 0), ys[1], z + 0.01]} tilt={lean ? 0.32 : 0} />);
    x += VOL.t + 0.001;
  });
  return (
    <group>
      {/* boards, sides, top, back rail */}
      {ys.map((y) => <mesh key={y} material={m.wood} position={[(x0 + x1) / 2, y - 0.0125, z]} castShadow receiveShadow><boxGeometry args={[x1 - x0, 0.025, depth]} /></mesh>)}
      <mesh material={m.wood} position={[(x0 + x1) / 2, top, z]} castShadow receiveShadow><boxGeometry args={[x1 - x0 + 0.04, 0.025, depth + 0.02]} /></mesh>
      {[x0, x1].map((sx) => <mesh key={sx} material={m.wood} position={[sx, (ys[0] - 0.06 + top) / 2, z]} castShadow receiveShadow><boxGeometry args={[0.022, top - ys[0] + 0.06, depth]} /></mesh>)}
      {vols}
      {!lite ? (<>
        {/* lower board: three cookbooks, a cookie jar */}
        {m.books.map((bm, k) => <mesh key={k} material={bm} position={[x0 + 0.08 + k * 0.045, ys[0] + 0.12, z]} rotation-z={k === 2 ? -0.18 : 0} castShadow><boxGeometry args={[0.038, 0.24 - k * 0.02, 0.17]} /></mesh>)}
        <mesh material={m.jar} position={[x1 - 0.16, ys[0] + 0.1, z]} castShadow><cylinderGeometry args={[0.075, 0.08, 0.2, 20]} /></mesh>
        <mesh material={m.lid} position={[x1 - 0.16, ys[0] + 0.21, z]}><cylinderGeometry args={[0.07, 0.077, 0.025, 20]} /></mesh>
        <mesh material={m.lid} position={[x1 - 0.16, ys[0] + 0.235, z]}><sphereGeometry args={[0.018, 10, 8]} /></mesh>
      </>) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the open volume, pages that flip
const PW = 0.15, PH = 0.205;            // page width (from the gutter), page height
const SEG = 18;
const BLOCK = 0.012;                    // page block height above the board
/** base curve of a resting page (slope near the gutter, then flat), angle at distance s from the gutter */
const rest = (s: number) => 0.32 * Math.max(0, 1 - s / (0.28 * PW));
/** positions of a page strip: angle a(s) integrated from the gutter (x right, y up), returns [x, y] per segment end */
function strip(angle: (s: number) => number): [number, number][] {
  const out: [number, number][] = [[0, 0]];
  let x = 0, y = 0;
  for (let i = 0; i < SEG; i++) { const s = (i + 0.5) * (PW / SEG), a = angle(s); x += Math.cos(a) * PW / SEG; y += Math.sin(a) * PW / SEG; out.push([x, y]); }
  return out;
}
/** a page strip geometry (SEG x 1) with u from the gutter (0) to the edge (1), v = 1 at -z (the top of the page) */
function stripGeo() {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((SEG + 1) * 2 * 3), uv = new Float32Array((SEG + 1) * 2 * 2), idx: number[] = [];
  for (let i = 0; i <= SEG; i++) for (let j = 0; j < 2; j++) { const k = i * 2 + j; uv[k * 2] = i / SEG; uv[k * 2 + 1] = j; }
  for (let i = 0; i < SEG; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
function setStrip(g: THREE.BufferGeometry, pts: [number, number][], y0: number, dirX = 1) {
  const p = g.attributes.position as THREE.BufferAttribute;
  pts.forEach(([x, y], i) => { p.setXYZ(i * 2, dirX * x, y0 + y, PH / 2); p.setXYZ(i * 2 + 1, dirX * x, y0 + y, -PH / 2); });
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
const mirrored = new Map<THREE.Texture, THREE.Texture>();
const mirror = (t: THREE.Texture) => { let c = mirrored.get(t); if (!c) { c = t.clone(); c.wrapS = THREE.RepeatWrapping; c.repeat.x = -1; c.offset.x = 1; c.needsUpdate = true; mirrored.set(t, c); } return c; };
/** spreads of the volume: [0] = the steamboat spread (MISSISSIPPI RIVER), then the pages he flips past */
export const SPREADS = ["MISSISSIPPI RIVER", "MISSOURI", "MISTLETOE", "MOCKINGBIRD", "MOHAWK", "MOLASSES", "MONTANA", "MOON", "MOOSE"];
/** the open encyclopedia volume, lying on the table (spine along z), text upright for the camera. `flip` = leaves turned
 *  so far (2.4 = two leaves over, the third 40 % across); the spread shown = floor(flip). */
export const OpenBook: React.FC<{ pos?: V3; rotY?: number; flip?: number }> = ({ pos = K62.book, rotY = 0, flip = 0 }) => {
  const geo = useMemo(() => ({ L: stripGeo(), R: stripGeo(), leaf: stripGeo() }), []);
  const k = Math.max(0, Math.floor(flip)), u = flip - k, n = SPREADS.length - 1;
  const ks = Math.min(k, n - 1);
  const texL = (s: number) => bookPage("L", SPREADS[s], s + 1), texR = (s: number) => bookPage("R", SPREADS[s], s + 1);
  const m = useMemo(() => ({ cover: new THREE.MeshStandardMaterial({ map: coverBoard(), roughness: 0.6 }), edge: pageEdge(), L: new THREE.MeshStandardMaterial({ roughness: 0.85 }), R: new THREE.MeshStandardMaterial({ roughness: 0.85 }), fr: new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.FrontSide }), bk: new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.BackSide }) }), []);
  // the resting pages (static curve) and the turning leaf (written while rendering)
  const y0 = 0.006 + BLOCK + 0.0012;
  setStrip(geo.L, strip(rest), y0, -1);
  setStrip(geo.R, strip(rest), y0, 1);
  const flipping = u > 0.001 && k < n;
  const th = Math.PI * (u * u * (3 - 2 * u));
  if (flipping) setStrip(geo.leaf, strip((s) => th - 0.55 * Math.sin(th) * (s / PW) + rest(s) * (1 - 2 * (th / Math.PI))), y0 + 0.0015, 1);
  m.L.map = texL(ks); m.R.map = flipping ? texR(ks + 1) : texR(ks);
  m.fr.map = texR(ks); m.bk.map = mirror(texL(ks + 1));
  return (
    <group position={pos} rotation-y={rotY}>
      {/* cover boards (slightly bigger than the pages) + the page blocks */}
      {[-1, 1].map((s) => <mesh key={s} material={m.cover} position={[s * (PW / 2 + 0.006), 0.003, 0]} castShadow receiveShadow><boxGeometry args={[PW + 0.012, 0.006, PH + 0.014]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`b${s}`} material={m.edge} position={[s * (PW / 2 + 0.002), 0.006 + BLOCK / 2, 0]} castShadow receiveShadow><boxGeometry args={[PW - 0.004, BLOCK, PH]} /></mesh>)}
      <mesh geometry={geo.L} material={m.L} receiveShadow />
      <mesh geometry={geo.R} material={m.R} receiveShadow />
      {flipping ? (<>
        <mesh geometry={geo.leaf} material={m.fr} castShadow />
        <mesh geometry={geo.leaf} material={m.bk} castShadow />
      </>) : null}
    </group>
  );
};

// ---------------------------------------------------------------- paper on the table
const paperM = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.88 });
/** the marbled composition book, open: the copy page (right) written to `p` 0..1, a blank ruled page left */
export const CompositionBook: React.FC<{ pos?: V3; rotY?: number; p?: number }> = ({ pos = K62.notebook, rotY = 0, p = 1 }) => {
  const m = useMemo(() => ({ cover: std("#1c1c1e", 0.7), spineTape: std("#111", 0.6), L: paperM(notebookPage(0)), R: paperM(notebookPage(0)) }), []);
  m.R.map = notebookPage(p);
  const w = 0.19, h = 0.245;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.cover} position-y={0.0015} receiveShadow castShadow><boxGeometry args={[w * 2 + 0.012, 0.003, h + 0.008]} /></mesh>
      <mesh material={m.spineTape} position-y={0.0032}><boxGeometry args={[0.02, 0.001, h + 0.009]} /></mesh>
      <mesh material={m.L} position={[-w / 2 - 0.002, 0.0046, 0]} rotation={[-Math.PI / 2, 0, -0.004]} receiveShadow><planeGeometry args={[w - 0.004, h]} /></mesh>
      <mesh material={m.R} position={[w / 2 + 0.002, 0.0046, 0]} rotation={[-Math.PI / 2, 0, 0.004]} receiveShadow><planeGeometry args={[w - 0.004, h]} /></mesh>
    </group>
  );
};
/** the ditto worksheet (letter size), the long division worked to `step` (draw.ts DIV_STEPS) */
export const Worksheet62: React.FC<{ pos?: V3; rotY?: number; step?: number }> = ({ pos = K62.worksheet, rotY = 0, step = 0 }) => {
  const m = useMemo(() => paperM(worksheet(0)), []);
  m.map = worksheet(step);
  return <mesh material={m} position={[pos[0], pos[1] + 0.0012, pos[2]]} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow><planeGeometry args={[0.216, 0.279]} /></mesh>;
};
/** 2026: the lined sheet Alpha writes on (blue pen), `p` 0..1 */
export const EssaySheet: React.FC<{ pos: V3; rotY?: number; p?: number }> = ({ pos, rotY = 0, p = 0.5 }) => {
  const m = useMemo(() => paperM(essayPage(0)), []);
  m.map = essayPage(p);
  return <mesh material={m} position={[pos[0], pos[1] + 0.0012, pos[2]]} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow><planeGeometry args={[0.2, 0.26]} /></mesh>;
};

/** a #2 pencil lying on the table: yellow hexagonal body `len` m (a fresh one ~0.19, a stub ~0.05), pink eraser in a
 *  brass ferrule, sharpened wood cone + graphite tip. rotY = direction of the tip in the table plane */
export const Pencil: React.FC<{ pos: V3; rotY?: number; len?: number; color?: string }> = ({ pos, rotY = 0, len = 0.17, color = "#f2c230" }) => {
  const m = useMemo(() => ({ body: std(color, 0.45), wood: std("#e6c49a", 0.8), lead: std("#2a2a2c", 0.4, 0.2), ferrule: std("#c7a54a", 0.3, 0.8), eraser: std("#e98a8a", 0.8) }), [color]);
  const r = 0.0042;
  return (
    <group position={[pos[0], pos[1] + r * 0.87, pos[2]]} rotation={[0, rotY, 0]}>
      <group rotation-z={-Math.PI / 2}>
        <mesh material={m.body} position-y={len / 2} castShadow><cylinderGeometry args={[r, r, len, 6]} /></mesh>
        <mesh material={m.wood} position-y={len + 0.009} castShadow><cylinderGeometry args={[0.0014, r * 0.98, 0.018, 12]} /></mesh>
        <mesh material={m.lead} position-y={len + 0.0195}><coneGeometry args={[0.0014, 0.004, 8]} /></mesh>
        <mesh material={m.ferrule} position-y={-0.006}><cylinderGeometry args={[r * 1.02, r * 1.02, 0.012, 12]} /></mesh>
        <mesh material={m.eraser} position-y={-0.016}><cylinderGeometry args={[r * 0.95, r * 0.95, 0.009, 12]} /></mesh>
      </group>
    </group>
  );
};
/** the pink rubber eraser (worn wedge) */
export const Eraser62: React.FC<{ pos: V3; rotY?: number; worn?: number }> = ({ pos, rotY = 0, worn = 0.3 }) => {
  const g = useMemo(() => new RoundedBoxGeometry(0.052 * (1 - worn * 0.35), 0.012, 0.022, 3, 0.004), [worn]);
  const m = useMemo(() => std("#ef8f98", 0.85), []);
  return <mesh geometry={g} material={m} position={[pos[0], pos[1] + 0.006, pos[2]]} rotation-y={rotY} castShadow receiveShadow />;
};
/** eraser crumbs: `amount` 0..1 of a pile at `pos` (plus strays across `spread`), one instanced mesh */
export const Crumbs: React.FC<{ pos?: V3; amount: number; spread?: number; n?: number; seed?: number }> = ({ pos = K62.crumbs, amount, spread = 0.07, n = 260, seed = 3 }) => {
  const count = Math.max(0, Math.min(n, Math.round(amount * n)));
  const mesh = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.0022, 0);
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 });   // the instance colours ARE the colour
    const im = new THREE.InstancedMesh(geo, mat, n);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    const h = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < n; i++) {
      // pile: dense at the centre, heaped (later crumbs sit higher), a few strays further out
      const stray = h(i, 1) < 0.22, r = (stray ? 0.5 + h(i, 2) : Math.sqrt(h(i, 2)) * 0.45) * spread, a = h(i, 3) * Math.PI * 2;
      const heap = stray ? 0 : (1 - r / (0.45 * spread)) * 0.006 * Math.min(1, i / (n * 0.6));
      v.set(Math.cos(a) * r, 0.0015 + heap + h(i, 4) * 0.001, Math.sin(a) * r * 0.7);
      e.set(h(i, 5) * 3, h(i, 6) * 3, h(i, 7) * 3); q.setFromEuler(e);
      const k = 0.6 + h(i, 8) * 1.4; s.set(k * 1.6, k * 0.8, k);
      im.setMatrixAt(i, mx.compose(v, q, s));
      im.setColorAt(i, new THREE.Color(h(i, 9) < 0.3 ? "#b9a4a2" : h(i, 9) < 0.6 ? "#e2a6a9" : "#cf9599"));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    return im;
  }, [n, spread, seed]);
  mesh.count = count;
  // no world ink on the crumbs (hundreds of tiny outlines read as dark dirt)
  return <NoInk><primitive object={mesh} position={pos} dispose={null} /></NoInk>;
};

/** a glass of milk and a plate of cookies (the near corner of the table) */
export const MilkCookies: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ glass: new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }), milk: std("#fbfaf4", 0.5), plate: std("#f6f3ea", 0.25), cookie: std("#c48a4a", 0.9), chip: std("#3a2418", 0.8) }), []);
  return (
    <group position={pos}>
      <mesh material={m.milk} position={[0.09, 0.05, -0.02]} castShadow><cylinderGeometry args={[0.028, 0.025, 0.1, 20]} /></mesh>
      <NoInk><mesh material={m.glass} position={[0.09, 0.062, -0.02]}><cylinderGeometry args={[0.032, 0.028, 0.124, 20, 1, true]} /></mesh></NoInk>
      <mesh material={m.plate} position={[-0.04, 0.006, 0.02]} receiveShadow castShadow><cylinderGeometry args={[0.085, 0.07, 0.012, 28]} /></mesh>
      {[[-0.06, 0.0], [-0.02, 0.04], [-0.035, 0.01]].map(([x, z], i) => (
        <group key={i} position={[x, 0.016 + i * 0.008, z + 0.02]} rotation={[0.08 * (i - 1), i, 0.05 * i]}>
          <mesh material={m.cookie} castShadow><cylinderGeometry args={[0.032, 0.03, 0.009, 18]} /></mesh>
          {[0, 1, 2, 3].map((k) => <mesh key={k} material={m.chip} position={[Math.cos(k * 1.7) * 0.016, 0.005, Math.sin(k * 1.7) * 0.016]}><sphereGeometry args={[0.004, 6, 4]} /></mesh>)}
        </group>
      ))}
    </group>
  );
};

/** the frosted glass ceiling dome above the table (the key light's visible source) */
export const CeilingDome: React.FC<{ pos?: V3; on?: number }> = ({ pos = [TABLE.pos[0], S62.h, TABLE.pos[2] + 0.15], on = 1 }) => {
  const m = useMemo(() => ({ dome: new THREE.MeshStandardMaterial({ color: "#fff6e4", emissive: "#ffe9c6", emissiveIntensity: 2.4 * on, roughness: 0.5 }), ring: std("#c9a24a", 0.35, 0.8) }), [on]);
  return (
    <group position={pos}>
      <NoInk><mesh material={m.dome} position-y={-0.012} scale={[1, 0.5, 1]} rotation-x={Math.PI}><sphereGeometry args={[0.19, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></NoInk>
      <mesh material={m.ring} position-y={-0.006}><cylinderGeometry args={[0.2, 0.2, 0.012, 28]} /></mesh>
      <mesh material={m.ring} position-y={-0.112}><sphereGeometry args={[0.014, 10, 8]} /></mesh>
    </group>
  );
};

export { glow };

// ---------------------------------------------------------------- s5 insert, over his shoulder: drawn sprites
/** a drawn card's material: the texture's own colours on screen (the cast cards' untone path), x gain x tint, no lighting */
function spriteMat(tex: THREE.Texture, gain: number, tint: string) {
  const t = new THREE.Color(tint);
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide,   // depth: the world ink must not draw through it
    uniforms: { map: { value: tex }, uMul: { value: new THREE.Vector3(t.r * gain, t.g * gain, t.b * gain) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec3 uMul; varying vec2 vUv;
      ${UNTONE_GLSL}
      void main(){ vec4 tx = texture2D(map, vUv); if (tx.a < 0.03) discard; gl_FragColor = vec4(untoneNeutral(tx.rgb * uMul), tx.a); }`,
  });
}
/** his writing hand lying on the paper: the pencil tip (or the eraser's centre) exactly at `tip` (world, on the sheet),
 *  `rotY` = the paper's rotation (same convention as Worksheet62), `turn` = extra turn of the hand on the paper */
export const HandOnPaper: React.FC<{ tip: V3; rotY: number; kind: "pencil" | "eraser"; turn?: number; gain?: number; tint?: string }> = ({ tip, rotY, kind, turn = 0, gain = 0.97, tint = "#fff2e0" }) => {
  const mat = useMemo(() => spriteMat(handTex(kind), gain, tint), [kind, gain, tint]);
  const W = HAND_TEX.m, H = W * HAND_TEX.h / HAND_TEX.w, th = rotY + turn;
  const lx = (HAND_TIP[0] / HAND_TEX.w - 0.5) * W, ly = (0.5 - HAND_TIP[1] / HAND_TEX.h) * H;
  const ox = lx * Math.cos(th) - ly * Math.sin(th), oz = -(lx * Math.sin(th) + ly * Math.cos(th));
  return (
    <NoInk><mesh material={mat} position={[tip[0] - ox, tip[1] + 0.004, tip[2] - oz]} rotation={[-Math.PI / 2, 0, th]} renderOrder={3}>
      <planeGeometry args={[W, H]} />
    </mesh></NoInk>
  );
};
const _ots = new THREE.Object3D();
/** his head + shoulder from behind-right, a card facing the camera position `cam`, centred at `pos`, `h` m tall */
export const OtsBoy: React.FC<{ pos: V3; cam: V3; h: number; gain?: number; tint?: string }> = ({ pos, cam, h, gain = 0.95, tint = "#fff2e0" }) => {
  const mat = useMemo(() => spriteMat(otsTex(), gain, tint), [gain, tint]);
  _ots.position.set(...pos); _ots.up.set(0, 1, 0); _ots.lookAt(cam[0], cam[1], cam[2]);
  const q = _ots.quaternion.clone();
  return (
    <NoInk><mesh material={mat} position={pos} quaternion={q} renderOrder={4}>
      <planeGeometry args={[h * OTS_TEX.w / OTS_TEX.h, h]} />
    </mesh></NoInk>
  );
};
