// Video 04: the boys' bathroom, 1999 (shots 10-11, "a tiny Wall Street right next to the sinks"). layout.ts BATH:
// x -3 .. 3, z -2 (sink wall) .. 2.4, ceiling 2.7. Pale mint 4" glazed tile to 1.6 m with a dark green band and a
// bullnose cap, cream painted block above; 2" mosaic floor with a drain; four wall-hung basins under a long mirror
// strip (stainless frame), soap dispensers, chrome traps; three almond metal stalls on the right (one door ajar, pen
// doodles), urinals with privacy screens on the left, a hand dryer, a paper-towel dispenser over an overflowing bin,
// a frosted high window (daylight), two wraparound fluorescent fixtures. Marks: BATH.boys / BATH.trader.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LookRig, RigProps } from "../../../../engine/rig";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { BATH, SCHOOL_RIGS } from "./layout";
import { wallTile, mosaicFloor, cmuWall, ceilingTile, surfaceMat } from "./tex";
import { stallDoodles, mirrorTex } from "./draw";
import { std, glow, hash, instanced, mtx, SchoolEnv, WrapFixture, TrashCan, SchoolDoor } from "./parts";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H } = BATH;
const W = X1 - X0, D = Z1 - Z0, WT = 0.2, TILE_H = 1.6;
const WIN = { z0: -1.75, z1: -0.25, y0: 1.85, y1: 2.42 };   // frosted window, left wall

// ---------------------------------------------------------------- shell
const BathShell: React.FC<{ env?: number }> = ({ env = 0.7 }) => {
  const surf = useMemo(() => ({ tile: wallTile(), floor: mosaicFloor("#d6cbb4", "#8a7a62", "#ece4d2"), cmu: cmuWall(), ceil: ceilingTile() }), []);
  const m = useMemo(() => ({
    tile: surfaceMat(surf.tile, { color: "#cfe4d8", rough: 0.18, normalScale: 0.8, env: 1.2 }),
    band: surfaceMat(surf.tile, { color: "#2f6a56", rough: 0.15, normalScale: 0.8, env: 1.2 }),
    cap: std("#2a5a4a", 0.2), paint: surfaceMat(surf.cmu, { color: "#efe8d6", rough: 0.85, normalScale: 0.7 }),
    floor: surfaceMat(surf.floor, { repeat: [W / surf.floor.size[0], D / surf.floor.size[1]], rough: 0.35, normalScale: 0.6, env: 0.9 }),
    ceil: (() => { const c = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); c.emissive.set("#e6ece6"); c.emissiveIntensity = 0.3; return c; })(),
    frost: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#f4f8f6", emissiveIntensity: 1.6, roughness: 0.9 }), frame: std("#c8ccc8", 0.4, 0.5),
    drain: std("#8a8e90", 0.3, 0.9),
  }), [surf]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.tile.size[0], tp = surf.cmu.size[0];
    // tiled lower walls (UV tile = the tile texture size) + painted upper walls; the left wall has the window
    const wall = (key: string, ya: number, yb: number, tt: number) => {
      const hh = yb - ya, yc = (ya + yb) / 2;
      b.box(key, W + 2 * WT, hh, WT, [0, yc, Z0 - WT / 2], [0, 0, 0], tt).box(key, W + 2 * WT, hh, WT, [0, yc, Z1 + WT / 2], [0, 0, 0], tt);
      b.box(key, WT, hh, D, [X1 + WT / 2, yc, (Z0 + Z1) / 2], [0, 0, 0], tt);
      if (yb <= WIN.y0 || ya >= WIN.y1) b.box(key, WT, hh, D, [X0 - WT / 2, yc, (Z0 + Z1) / 2], [0, 0, 0], tt);
      else {
        b.box(key, WT, hh, WIN.z0 - Z0, [X0 - WT / 2, yc, (Z0 + WIN.z0) / 2], [0, 0, 0], tt).box(key, WT, hh, Z1 - WIN.z1, [X0 - WT / 2, yc, (WIN.z1 + Z1) / 2], [0, 0, 0], tt);
        b.box(key, WT, WIN.y0 - ya, WIN.z1 - WIN.z0, [X0 - WT / 2, (ya + WIN.y0) / 2, (WIN.z0 + WIN.z1) / 2], [0, 0, 0], tt);
        b.box(key, WT, yb - WIN.y1, WIN.z1 - WIN.z0, [X0 - WT / 2, (WIN.y1 + yb) / 2, (WIN.z0 + WIN.z1) / 2], [0, 0, 0], tt);
      }
    };
    wall("tile", 0, 1.18, t); wall("band", 1.18, 1.29, t); wall("tile", 1.29, TILE_H, t); wall("paint", TILE_H, H, tp);
    // bullnose cap along the top of the tile (slightly proud of the wall)
    b.box("cap", W, 0.035, 0.02, [0, TILE_H, Z0 + 0.01]).box("cap", W, 0.035, 0.02, [0, TILE_H, Z1 - 0.01]).box("cap", 0.02, 0.035, D, [X1 - 0.01, TILE_H, (Z0 + Z1) / 2]).box("cap", 0.02, 0.035, D, [X0 + 0.01, TILE_H, (Z0 + Z1) / 2]);
    // cove base tile
    b.box("cap", W, 0.1, 0.012, [0, 0.05, Z0 + 0.006]).box("cap", W, 0.1, 0.012, [0, 0.05, Z1 - 0.006]).box("cap", 0.012, 0.1, D, [X1 - 0.006, 0.05, (Z0 + Z1) / 2]).box("cap", 0.012, 0.1, D, [X0 + 0.006, 0.05, (Z0 + Z1) / 2]);
    b.box("ceil", W + 0.4, 0.1, D + 0.4, [0, H + 0.05, (Z0 + Z1) / 2], [0, 0, 0], surf.ceil.size[0]);
    // window frame (aluminium) + mullion
    const wz = (WIN.z0 + WIN.z1) / 2, wy = (WIN.y0 + WIN.y1) / 2;
    b.box("frame", 0.05, WIN.y1 - WIN.y0 + 0.06, 0.04, [X0 - 0.02, wy, WIN.z0]).box("frame", 0.05, WIN.y1 - WIN.y0 + 0.06, 0.04, [X0 - 0.02, wy, WIN.z1]).box("frame", 0.05, 0.04, WIN.z1 - WIN.z0, [X0 - 0.02, WIN.y0, wz]).box("frame", 0.05, 0.04, WIN.z1 - WIN.z0, [X0 - 0.02, WIN.y1, wz]).box("frame", 0.05, WIN.y1 - WIN.y0, 0.03, [X0 - 0.02, wy, wz]);
    return b.done();
  }, [surf]);
  const M: Record<string, THREE.Material> = { tile: m.tile, band: m.band, cap: m.cap, paint: m.paint, ceil: m.ceil, frame: m.frame };
  return (
    <group>
      <SchoolEnv id="bath99" min={[X0, 0, Z0]} max={[X1, H, Z1]} base="#cfe0d6" floor="#c8bca6" intensity={env}
        spots={[{ c: "#f4fff8", k: 3.5, p: [-0.8, H - 0.05, -1.1], s: [1.3, 0.05, 0.3] }, { c: "#f4fff8", k: 3.5, p: [-0.8, H - 0.05, 0.9], s: [1.3, 0.05, 0.3] }, { c: "#f6fbff", k: 3, p: [X0 + 0.02, (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2], s: [0.04, WIN.y1 - WIN.y0, WIN.z1 - WIN.z0] }, { c: "#d8c8a0", k: 0.9, p: [2.3, 1.0, -0.6], s: [1.4, 1.5, 2.6] }]} />
      <mesh material={m.floor} rotation-x={-Math.PI / 2} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      <mesh material={m.drain} position={[-0.6, 0.003, 0.25]}><cylinderGeometry args={[0.06, 0.06, 0.004, 20]} /></mesh>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={k !== "cap"} receiveShadow />)}
      {/* frosted glass: glows with the daylight behind it */}
      <NoInk><mesh material={m.frost} position={[X0 - 0.04, (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2]} rotation-y={Math.PI / 2}><planeGeometry args={[WIN.z1 - WIN.z0, WIN.y1 - WIN.y0]} /></mesh></NoInk>
      <SchoolDoor pos={[2.3, 0, Z1]} rotY={Math.PI} w={0.9} h={2.1} leaf="#b8a88a" frame="#8a8e90" style="slit" wood={false} />
    </group>
  );
};

// ---------------------------------------------------------------- sinks + mirror
const Sinks: React.FC = () => {
  const g = useMemo(() => {
    const basin = new RoundedBoxGeometry(0.52, 0.17, 0.44, 4, 0.06);
    const bowl = new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.scale(1, 0.45, 0.8);
    return { basin, bowl };
  }, []);
  const m = useMemo(() => ({
    porc: std("#f6f4ee", 0.12, 0, { envMapIntensity: 1.2 }), bowl: std("#eeece6", 0.1, 0, { side: THREE.DoubleSide, envMapIntensity: 1.1 }), chrome: std("#dfe2e4", 0.12, 1),
    mirror: new THREE.MeshStandardMaterial({ map: mirrorTex(), roughness: 0.18, metalness: 0.25, envMapIntensity: 0.9 }), frame: std("#b8bcbe", 0.25, 0.9),
    soap: std("#e8e6de", 0.35), soapPink: std("#e88aa8", 0.3), water: std("#9ab8c0", 0.02, 0.2, { transparent: true, opacity: 0.35 }),
  }), []);
  const M = BATH.mirror;
  return (
    <group>
      {BATH.sinks.map((x, i) => (
        <group key={i} position={[x, BATH.rimY, Z0 + 0.22]}>
          <mesh geometry={g.basin} material={m.porc} position-y={-0.085} castShadow receiveShadow />
          <mesh geometry={g.bowl} material={m.bowl} position={[0, 0.005, 0.03]} />
          <mesh material={m.chrome} position={[0, -0.075, 0.03]}><cylinderGeometry args={[0.018, 0.018, 0.005, 12]} /></mesh>
          {/* faucet: base, gooseneck, two knobs */}
          <mesh material={m.chrome} position={[0, 0.03, -0.17]}><cylinderGeometry args={[0.02, 0.025, 0.06, 12]} /></mesh>
          <mesh material={m.chrome} position={[0, 0.07, -0.12]} rotation-x={Math.PI / 2}><torusGeometry args={[0.05, 0.011, 8, 16, Math.PI]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} material={m.chrome} position={[s * 0.09, 0.03, -0.17]}><cylinderGeometry args={[0.018, 0.022, 0.04, 6]} /></mesh>)}
          {/* trap + supply lines under the basin */}
          <mesh material={m.chrome} position={[0, -0.28, -0.02]}><cylinderGeometry args={[0.018, 0.018, 0.22, 10]} /></mesh>
          <mesh material={m.chrome} position={[0, -0.39, -0.1]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.018, 0.018, 0.18, 10]} /></mesh>
          {/* soap dispenser on the tile above the left of the basin */}
          <group position={[-0.22, 0.32, -0.205]}>
            <mesh material={m.soap} castShadow><boxGeometry args={[0.09, 0.16, 0.06]} /></mesh>
            <mesh material={m.soapPink} position={[0, -0.02, 0.031]}><planeGeometry args={[0.05, 0.08]} /></mesh>
          </group>
          {i === 1 ? <mesh material={m.water} position={[0.04, 0.0, 0.03]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.12, 20]} /></mesh> : null}
        </group>
      ))}
      <mesh material={m.frame} position={[(M.x0 + M.x1) / 2, (M.y0 + M.y1) / 2, Z0 + 0.012]} castShadow><boxGeometry args={[M.x1 - M.x0 + 0.04, M.y1 - M.y0 + 0.04, 0.02]} /></mesh>
      <NoInk><mesh material={m.mirror} position={[(M.x0 + M.x1) / 2, (M.y0 + M.y1) / 2, Z0 + 0.023]}><planeGeometry args={[M.x1 - M.x0, M.y1 - M.y0]} /></mesh></NoInk>
      {/* the light bar over the mirror */}
      <mesh material={m.frame} position={[(M.x0 + M.x1) / 2, M.y1 + 0.12, Z0 + 0.06]}><boxGeometry args={[M.x1 - M.x0, 0.08, 0.1]} /></mesh>
      <NoInk><mesh material={glow("#f6fff8", 1.8)} position={[(M.x0 + M.x1) / 2, M.y1 + 0.079, Z0 + 0.06]} rotation-x={Math.PI / 2}><planeGeometry args={[M.x1 - M.x0 - 0.04, 0.08]} /></mesh></NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- stalls + urinals
const STALL = "#c8b48c";
const Stalls: React.FC = () => {
  const m = useMemo(() => ({ panel: std(STALL, 0.4, 0.35), rail: std("#c8ccce", 0.25, 0.9), shoe: std("#b8bcbe", 0.3, 0.8), wc: std("#f4f2ec", 0.12), seat: std("#2a2a2a", 0.4), doodle: new THREE.MeshStandardMaterial({ map: stallDoodles(), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), latch: std("#9aa0a4", 0.3, 0.9) }), []);
  const { x: SX, zs } = BATH.stalls, depth = X1 - SX, y0 = 0.3, ph = 1.55;
  return (
    <group>
      {/* side partitions (perpendicular to the right wall) */}
      {zs.slice(1).map((z, i) => <mesh key={i} material={m.panel} position={[SX + depth / 2, y0 + ph / 2, z]} castShadow receiveShadow><boxGeometry args={[depth, ph, 0.025]} /></mesh>)}
      {/* front: pilasters + doors (the middle door ajar), headrail */}
      {zs.slice(0, -1).map((za, i) => {
        const zb = zs[i + 1], dw = zb - za - 0.2, zc = (za + zb) / 2, open = i === 1 ? 0.9 : 0;
        return (
          <group key={i}>
            <mesh material={m.panel} position={[SX, 0.95, za + 0.05]} castShadow receiveShadow><boxGeometry args={[0.03, 1.9, 0.1]} /></mesh>
            <mesh material={m.shoe} position={[SX, 0.05, za + 0.05]}><boxGeometry args={[0.04, 0.1, 0.11]} /></mesh>
            <group position={[SX, y0, zb - 0.1]} rotation-y={open}>
              <mesh material={m.panel} position={[0, ph / 2, -dw / 2]} castShadow receiveShadow><boxGeometry args={[0.025, ph, dw]} /></mesh>
              {i === 0 ? <mesh material={m.doodle} position={[-0.0135, ph * 0.55, -dw / 2]} rotation-y={-Math.PI / 2}><planeGeometry args={[dw * 0.9, dw * 1.3]} /></mesh> : null}
              <mesh material={m.latch} position={[-0.02, 0.85, -dw + 0.06]}><boxGeometry args={[0.02, 0.04, 0.07]} /></mesh>
            </group>
            {/* a toilet in every stall (seen through the open door) */}
            <group position={[X1 - 0.32, 0, zc]}>
              <mesh material={m.wc} position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.17, 0.13, 0.4, 16]} /></mesh>
              <mesh material={m.seat} position={[-0.02, 0.41, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[0.15, 0.025, 6, 20]} /></mesh>
              <mesh material={m.rail} position={[0.28, 0.75, 0]}><cylinderGeometry args={[0.02, 0.02, 0.7, 8]} /></mesh>
            </group>
          </group>
        );
      })}
      <mesh material={m.panel} position={[SX, 0.95, zs[zs.length - 1] - 0.05]} castShadow><boxGeometry args={[0.03, 1.9, 0.1]} /></mesh>
      <mesh material={m.rail} position={[SX, 1.9, (zs[0] + zs[zs.length - 1]) / 2]}><boxGeometry args={[0.04, 0.05, zs[zs.length - 1] - zs[0]]} /></mesh>
    </group>
  );
};
const Urinals: React.FC = () => {
  const g = useMemo(() => { const u = new RoundedBoxGeometry(0.34, 0.6, 0.3, 4, 0.1); return { u }; }, []);
  const m = useMemo(() => ({ u: std("#f4f2ec", 0.12), dark: std("#d8d4c8", 0.3), screen: std(STALL, 0.4, 0.35), chrome: std("#dfe2e4", 0.12, 1) }), []);
  return (
    <group>
      {BATH.urinals.map((z, i) => (
        <group key={i} position={[X0 + 0.16, 0.65, z]}>
          <mesh geometry={g.u} material={m.u} castShadow receiveShadow />
          <mesh material={m.dark} position={[0.151, -0.05, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[0.22, 0.38]} /></mesh>
          <mesh material={m.chrome} position={[-0.08, 0.5, 0]}><cylinderGeometry args={[0.015, 0.015, 0.4, 8]} /></mesh>
        </group>
      ))}
      {BATH.urinals.slice(0, -1).map((z, i) => <mesh key={i} material={m.screen} position={[X0 + 0.3, 1.0, (z + BATH.urinals[i + 1]) / 2]} castShadow receiveShadow><boxGeometry args={[0.6, 1.1, 0.025]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- dispensers + clutter
const Fixtures99: React.FC = () => {
  const m = useMemo(() => ({ steel: std("#c8ccce", 0.25, 0.9), white: std("#f0eee8", 0.3), towel: std("#d8c8a8", 0.9), dark: std("#2a2a2a", 0.5), wad: std("#d4c4a2", 0.95) }), []);
  const wads = useMemo(() => {
    const mats: THREE.Matrix4[] = [];
    for (let i = 0; i < 9; i++) mats.push(mtx([1.2 + (hash(i, 1) - 0.5) * 0.18, 0.5 + hash(i, 2) * 0.08, Z0 + 0.32 + (hash(i, 3) - 0.5) * 0.16], [hash(i, 4) * 3, hash(i, 5) * 3, 0], 0.05 + hash(i, 6) * 0.03));
    for (let i = 0; i < 5; i++) mats.push(mtx([0.3 + hash(i, 7) * 1.2, 0.03, -1.0 + hash(i, 8) * 1.4], [hash(i, 9) * 3, hash(i, 10) * 3, 0], 0.035));
    const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const k = 0.75 + 0.35 * hash(i, 11); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); }
    geo.computeVertexNormals();
    return instanced(geo, m.wad, mats);
  }, [m]);
  return (
    <group>
      {/* paper towel dispenser + a towel hanging out */}
      <group position={[1.25, 1.38, Z0]}>
        <mesh material={m.steel} position-z={0.07} castShadow><boxGeometry args={[0.3, 0.38, 0.14]} /></mesh>
        <mesh material={m.towel} position={[0, -0.24, 0.12]} rotation-x={0.12}><planeGeometry args={[0.22, 0.14]} /></mesh>
      </group>
      <TrashCan pos={[1.2, 0, Z0 + 0.32]} color="#6a7078" h={0.55} />
      <primitive object={wads} dispose={null} />
      {/* hand dryer on the left wall */}
      <group position={[X0, 1.05, -1.05]} rotation-y={Math.PI / 2}>
        <mesh material={m.white} position-z={0.1} castShadow><boxGeometry args={[0.28, 0.26, 0.2]} /></mesh>
        <mesh material={m.steel} position={[0, -0.15, 0.13]} rotation-x={0.4}><cylinderGeometry args={[0.035, 0.04, 0.08, 12]} /></mesh>
        <mesh material={m.dark} position={[0, 0.05, 0.201]}><circleGeometry args={[0.025, 12]} /></mesh>
      </group>
      {/* a backpack dumped on the floor by the trading boys */}
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type Bathroom99Props = { rig?: boolean; rigOverrides?: RigProps; lamps?: number };
export const Bathroom99: React.FC<Bathroom99Props> = ({ rig = true, rigOverrides, lamps = 1 }) => (
  <group>
    {rig ? <LookRig {...SCHOOL_RIGS.bath} {...rigOverrides} /> : null}
    <BathShell />
    <Sinks />
    <Stalls />
    <Urinals />
    <Fixtures99 />
    <WrapFixture pos={[-0.8, H, -1.1]} on={lamps} color="#eef8f2" />
    <WrapFixture pos={[-0.8, H, 0.9]} on={lamps} color="#eef8f2" />
    <WrapFixture pos={[2.25, H, -0.65]} rotY={Math.PI / 2} on={lamps} light={0.6} color="#eef8f2" />
    <pointLight position={[X0 + 0.5, 2.1, (WIN.z0 + WIN.z1) / 2]} color="#eaf4ff" intensity={1.2} distance={4} decay={2} />
  </group>
);
