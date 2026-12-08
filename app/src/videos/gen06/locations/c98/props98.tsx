// Video 06, agent C (1998): the Christmas-morning props of s7 (the gift box that opens + the toy that rises out of it, torn
// wrapping paper, ribbon, a few gifts) and the screwdriver stand-in of s9. All code-built, no brands.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { std } from "../../../gen03/locations/rooms/crt";
import { boxFront, boxSide, wrap } from "./draw98";
import { FuzzToy, FuzzToyProps } from "./toy";

const decalPO = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } as const;

/** the toy's cardboard box standing open-fronted... drawn as a plain closed box with the front art; a lid that swings up
 *  (rotation about the back top edge) and the toy standing inside (rises by `rise` m). */
export const ToyBox: React.FC<{ pos: V3; rotY?: number; lid?: number; toy?: Omit<FuzzToyProps, "pos"> | null; rise?: number }> = ({ pos, rotY = 0, lid = 0, toy = null, rise = 0 }) => {
  const m = useMemo(() => {
    const w = wrap("red"); w.repeat.set(2, 2);
    return { wrap: new THREE.MeshStandardMaterial({ map: w, roughness: 0.6 }), inner: std("#f4efe2", 0.9, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rib: std("#f6f0e0", 0.5), art: new THREE.MeshStandardMaterial({ map: boxFront(), roughness: 0.55, ...decalPO }), side: new THREE.MeshStandardMaterial({ map: boxSide(), roughness: 0.55, ...decalPO }), tray: std("#d8c9a8", 0.9) };
  }, []);
  const W = 0.56, Hh = 0.42, D = 0.36;
  return (
    <group position={pos} rotation-y={rotY}>
      {/* tray (open top) */}
      <mesh material={m.wrap} position={[0, Hh / 2, 0]} castShadow receiveShadow><boxGeometry args={[W, Hh, D]} /></mesh>
      <mesh material={m.inner} position={[0, Hh + 0.004, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[W - 0.04, D - 0.04]} /></mesh>
      {/* the printed art leaning on the front face */}
      <mesh material={m.art} position={[0, Hh / 2, D / 2 + 0.004]}><planeGeometry args={[W - 0.06, Hh - 0.06]} /></mesh>
      {/* lid hinged on the back top edge */}
      <group position={[-W / 2 - 0.012, Hh + 0.012, 0]} rotation-z={lid * 2.3}>
        <mesh material={m.wrap} position={[W / 2 + 0.012, 0.012, 0]} castShadow><boxGeometry args={[W + 0.02, 0.026, D + 0.02]} /></mesh>
        <mesh material={m.rib} position={[W / 2 + 0.012, 0.0265, 0]}><boxGeometry args={[W + 0.022, 0.006, 0.05]} /></mesh>
        <mesh material={m.rib} position={[W / 2 + 0.012, 0.032, 0]} rotation-y={0.5}><boxGeometry args={[0.14, 0.012, 0.03]} /></mesh>
        <mesh material={m.rib} position={[W / 2 + 0.012, 0.032, 0]} rotation-y={-0.5}><boxGeometry args={[0.14, 0.012, 0.03]} /></mesh>
      </group>
      {toy ? <FuzzToy pos={[0, Hh - 0.02 + rise, 0]} size={0.27} {...toy} /> : null}
    </group>
  );
};

/** crumpled wrapping-paper balls + a few torn sheets on the carpet around a spot */
export const PaperScraps: React.FC<{ center: V3; spread?: number; n?: number; seed?: number }> = ({ center, spread = 0.7, n = 9, seed = 1 }) => {
  const g = useMemo(() => {
    const ball = (s: number) => { const ico = new THREE.IcosahedronGeometry(1, 1); const p = ico.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.34 * (Math.sin(i * 12.9 + s * 3) * 0.5 + 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); }
      ico.computeVertexNormals(); return ico; };
    const sheet = (s: number) => { const pl = new THREE.PlaneGeometry(1, 0.7, 10, 7); pl.rotateX(-Math.PI / 2); const p = pl.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.03 * Math.sin(x * 9 + s) * Math.cos(z * 8 + s * 2) + 0.025 * Math.sin(x * 4 + z * 5)); }
      pl.computeVertexNormals(); return pl; };
    return { ball: [ball(1), ball(2), ball(3)], sheet: [sheet(1), sheet(4)] };
  }, []);
  const mats = useMemo(() => (["red", "green", "gold"] as const).map((k) => { const t = wrap(k); t.repeat.set(1, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide }); }), []);
  const rnd = (i: number) => { const v = Math.sin((i + seed * 17) * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); };
  return (
    <group position={center}>
      {Array.from({ length: n }, (_, i) => {
        const a = rnd(i) * Math.PI * 2, r = 0.2 + rnd(i + 30) * spread, s = 0.045 + rnd(i + 50) * 0.06;
        return <mesh key={i} geometry={g.ball[i % 3]} material={mats[i % 3]} position={[Math.cos(a) * r, s * 0.8, Math.sin(a) * r * 0.8]} scale={s} rotation-y={rnd(i + 70) * 6} castShadow />;
      })}
      {[0, 1, 2].map((i) => {
        const a = rnd(i + 90) * Math.PI * 2, r = 0.35 + rnd(i + 100) * spread * 0.9;
        return <mesh key={`s${i}`} geometry={g.sheet[i % 2]} material={mats[(i + 1) % 3]} position={[Math.cos(a) * r, 0.006 + i * 0.004, Math.sin(a) * r * 0.8]} scale={0.35 + rnd(i + 110) * 0.2} rotation-y={rnd(i + 120) * 6} receiveShadow />;
      })}
    </group>
  );
};

/** a wrapped gift (ribbon cross + bow) */
export const Gift: React.FC<{ pos: V3; size?: V3; kind?: "red" | "green" | "gold"; rotY?: number; ribbon?: string }> = ({ pos, size = [0.3, 0.22, 0.24], kind = "green", rotY = 0, ribbon = "#f6f0e0" }) => {
  const m = useMemo(() => { const w = wrap(kind); w.repeat.set(1, 1); return { wrap: new THREE.MeshStandardMaterial({ map: w, roughness: 0.6 }), rib: std(ribbon, 0.45) }; }, [kind, ribbon]);
  const g = useMemo(() => new RoundedBoxGeometry(size[0], size[1], size[2], 2, 0.008), [size]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g} material={m.wrap} position-y={size[1] / 2} castShadow receiveShadow />
      <mesh material={m.rib} position={[0, size[1] / 2, 0]}><boxGeometry args={[0.03, size[1] + 0.006, size[2] + 0.006]} /></mesh>
      <mesh material={m.rib} position={[0, size[1] / 2, 0]}><boxGeometry args={[size[0] + 0.006, size[1] + 0.012, 0.03]} /></mesh>
      <mesh material={m.rib} position={[-0.03, size[1] + 0.03, 0]} rotation-z={0.7} castShadow><torusGeometry args={[0.03, 0.01, 6, 12]} /></mesh>
      <mesh material={m.rib} position={[0.03, size[1] + 0.03, 0]} rotation-z={-0.7} castShadow><torusGeometry args={[0.03, 0.01, 6, 12]} /></mesh>
    </group>
  );
};

/** a screwdriver: yellow-orange handle, steel shaft, a flat tip. Local +y = the tip direction. */
/** a screwdriver, tip at `tip`, handle away toward `from`; `spin` turns it about its own axis; `scale` 1 = 0.19 m long */
export const Screwdriver: React.FC<{ tip: V3; from: V3; spin?: number; scale?: number }> = ({ tip, from, spin = 0, scale = 1 }) => {
  const m = useMemo(() => ({ handle: std("#f0a020", 0.5), grip: std("#d8452a", 0.5), steel: std("#c4c8d0", 0.3, 0.8) }), []);
  const { pos, quat } = useMemo(() => {
    const d = new THREE.Vector3(tip[0] - from[0], tip[1] - from[1], tip[2] - from[2]).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    return { pos: [tip[0] - d.x * 0.0895 * scale, tip[1] - d.y * 0.0895 * scale, tip[2] - d.z * 0.0895 * scale] as V3, quat: q };
  }, [tip[0], tip[1], tip[2], from[0], from[1], from[2], scale]);
  return (
    <group position={pos} quaternion={quat} scale={scale}>
      <group rotation-y={spin}>
        <mesh material={m.handle} position-y={-0.045} castShadow><cylinderGeometry args={[0.0095, 0.0075, 0.09, 12]} /></mesh>
        <mesh material={m.grip} position-y={-0.082} castShadow><cylinderGeometry args={[0.0105, 0.0105, 0.02, 12]} /></mesh>
        <mesh material={m.steel} position-y={0.04} castShadow><cylinderGeometry args={[0.0032, 0.0032, 0.08, 8]} /></mesh>
        <mesh material={m.steel} position-y={0.082} scale={[1, 1, 0.3]}><boxGeometry args={[0.009, 0.014, 0.009]} /></mesh>
      </group>
    </group>
  );
};

/** an AA battery (a bit oversize so it reads): silver-blue body, copper cap on top (local +y) */
export const Battery: React.FC<{ pos: V3; rot?: V3; scale?: number }> = ({ pos, rot = [0, 0, 0], scale = 1 }) => {
  const m = useMemo(() => ({ body: std("#2f6fb5", 0.4, 0.3), cap: std("#d9b25a", 0.3, 0.8), base: std("#9aa0aa", 0.4, 0.7) }), []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={m.body} castShadow><cylinderGeometry args={[0.011, 0.011, 0.05, 14]} /></mesh>
      <mesh material={m.cap} position-y={0.027} castShadow><cylinderGeometry args={[0.004, 0.004, 0.006, 10]} /></mesh>
      <mesh material={m.base} position-y={-0.0255} castShadow><cylinderGeometry args={[0.011, 0.011, 0.007, 14]} /></mesh>
    </group>
  );
};

const SKIN = "#f0c6a0";
/** a fist wrapped round a handle: `dir` = unit vector along the handle toward the tip, `pos` = centre of the grip, `s` = the handle's scale */
export const Fist: React.FC<{ pos: V3; dir: V3; s?: number }> = ({ pos, dir, s = 1 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7, emissive: SKIN, emissiveIntensity: 0.4 }), []);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dir[0], dir[1], dir[2]).normalize()), [dir[0], dir[1], dir[2]]);
  const R = 0.0095 * s + 0.011;
  return (
    <group position={pos} quaternion={quat}>
      {[-0.034, -0.011, 0.012, 0.035].map((y, i) => <mesh key={i} material={m} position-y={y} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[R, 0.0125, 8, 20]} /></mesh>)}
      <mesh material={m} position={[0, -0.005, -R - 0.014]} scale={[1, 1.35, 0.8]} castShadow><sphereGeometry args={[0.04, 14, 10]} /></mesh>
      <mesh material={m} position={[R * 0.55, 0.062, R * 0.7]} castShadow><sphereGeometry args={[0.014, 10, 8]} /></mesh>
    </group>
  );
};

/** a hand cupped round the side of a held thing (fingers curled over its front edge), centred at `pos` */
export const CupHand: React.FC<{ pos: V3; side: number }> = ({ pos, side }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7, emissive: SKIN, emissiveIntensity: 0.4 }), []);
  return (
    <group position={pos}>
      <mesh material={m} position={[side * 0.012, 0, -0.012]} scale={[0.85, 1.25, 0.8]} castShadow><sphereGeometry args={[0.04, 14, 10]} /></mesh>
      {[-0.033, -0.011, 0.011, 0.033].map((y, i) => <mesh key={i} material={m} position={[-side * 0.022, y, 0.026]} scale={[1.2, 0.8, 1]} castShadow><sphereGeometry args={[0.014, 10, 8]} /></mesh>)}
      <mesh material={m} position={[-side * 0.02, 0.058, 0.008]} castShadow><sphereGeometry args={[0.015, 10, 8]} /></mesh>
    </group>
  );
};
