// Video 04 school: shared set pieces. Light fixtures (recessed troffer, 1968 pendant, bathroom wraparound, 2026 LED
// panel) that are visible sources + their area lights; the room environment for reflections; a school door with a
// vision slit; window bays with the outside view + light shafts; posters, cork boards, the flag, a globe, books,
// backpacks, coat hooks with jackets, a unit ventilator under the windows, cubbies, a wall clock, a trash can.
// Everything that the picture depends on is created in useMemo / during render (render-safety rule).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { useThree } from "@react-three/fiber";
import { useSceneState } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { Model, NoInk, LightShaft } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { hash, instanced, mtx } from "../../../gen02/locations/wh/kit";
import { poster, PosterId, corkBoard, flagTex, globeTex, windowView } from "./draw";

RectAreaLightUniformsLib.init();
export { std, glow, useCloth, hash, instanced, mtx };

// ---------------------------------------------------------------- room environment (reflections only)
const envCache = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
export type EnvSpot = { c: string; k: number; p: V3; s: V3 };
/** a tiny PMREM of the room: a box in the base colour + bright boxes where the windows and fixtures are. Built once
 *  per renderer + key, written to scene.environment while rendering. */
export const SchoolEnv: React.FC<{ id: string; min: V3; max: V3; base: string; floor?: string; spots: EnvSpot[]; intensity?: number }> = ({ id, min, max, base, floor, spots, intensity = 0.6 }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g04env|${id}|${intensity}`, () => {
    let m = envCache.get(gl);
    if (!m) { m = new Map(); envCache.set(gl, m); }
    let t = m.get(id);
    if (!t) {
      const s = new THREE.Scene();
      const sz: V3 = [max[0] - min[0], max[1] - min[1], max[2] - min[2]], c: V3 = [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2];
      const box = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(base), side: THREE.BackSide }));
      box.position.set(...c); s.add(box);
      if (floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[2]), new THREE.MeshBasicMaterial({ color: new THREE.Color(floor) })); f.rotation.x = -Math.PI / 2; f.position.set(c[0], min[1] + 0.01, c[2]); s.add(f); }
      for (const sp of spots) { const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) })); q.position.set(...sp.p); s.add(q); }
      const pm = new THREE.PMREMGenerator(gl);
      t = pm.fromScene(s, 0.03).texture;
      pm.dispose();
      m.set(id, t);
    }
    return { environment: t, environmentIntensity: intensity };
  });
  return null;
};

// ---------------------------------------------------------------- light fixtures
type Fix = { pos: V3; rotY?: number; on?: number; light?: number; color?: string };
/** an area light pointing down (no shadows); `w` x `h` = the glowing face */
const AreaDown: React.FC<{ pos: V3; w: number; h: number; color: string; intensity: number; rotY?: number }> = ({ pos, w, h, color, intensity, rotY = 0 }) => {
  const l = useMemo(() => new THREE.RectAreaLight(), []);
  l.color.set(color); l.intensity = intensity; l.width = w; l.height = h;
  l.position.set(...pos); l.rotation.order = "YXZ"; l.rotation.set(-Math.PI / 2, rotY, 0);
  return <primitive object={l} dispose={null} />;
};
/** 2' x 4' recessed lay-in troffer: white frame flush with the ceiling, a glowing prismatic lens (long axis along x
 *  at rotY 0); `light` scales its area light (0 = none, for far fixtures) */
export const Troffer: React.FC<Fix & { tint?: string }> = ({ pos, rotY = 0, on = 1, light = 1, color = "#fff6e8", tint }) => {
  const m = useMemo(() => ({ frame: std("#f2f0ea", 0.5, 0.1), lens: glow(tint ?? "#fffaf0", 2.2 * on), prism: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveIntensity: 0.6 * on, transparent: true, opacity: 0.35, depthWrite: false }) }), [on, tint]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.frame} position-y={-0.006}><boxGeometry args={[1.22, 0.012, 0.61]} /></mesh>
      <NoInk><mesh material={m.lens} position-y={-0.014} rotation-x={Math.PI / 2}><planeGeometry args={[1.14, 0.53]} /></mesh></NoInk>
      {/* the lamp-tube shadows seen through the prismatic lens */}
      <NoInk>{[-0.13, 0.13].map((z) => <mesh key={z} material={m.prism} position={[0, -0.016, z]} rotation-x={Math.PI / 2}><planeGeometry args={[1.1, 0.06]} /></mesh>)}</NoInk>
      {light > 0 && on > 0 ? <AreaDown pos={[0, -0.02, 0]} w={1.1} h={0.5} color={color} intensity={9 * light * on} /> : null}
    </group>
  );
};
/** 1968 suspended two-lamp fixture on two stems: a pale metal housing, two bare tubes under a louvre grid */
export const PendantFluoro: React.FC<Fix & { drop?: number }> = ({ pos, rotY = 0, on = 1, light = 1, color = "#f6f4e6", drop = 0.55 }) => {
  const m = useMemo(() => ({ body: std("#e9e4d4", 0.45, 0.25), stem: std("#b8b4a8", 0.4, 0.7), tube: glow("#fbfaf0", 3.2 * on), louvre: std("#e2ddcc", 0.5, 0.2) }), [on]);
  return (
    <group position={pos} rotation-y={rotY}>
      {[-0.45, 0.45].map((x) => <mesh key={x} material={m.stem} position={[x, -drop / 2, 0]}><cylinderGeometry args={[0.008, 0.008, drop, 6]} /></mesh>)}
      <mesh material={m.body} position-y={-drop - 0.04}><boxGeometry args={[1.25, 0.08, 0.3]} /></mesh>
      <NoInk>{[-0.07, 0.07].map((z) => <mesh key={z} material={m.tube} position={[0, -drop - 0.1, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.016, 0.016, 1.18, 10]} /></mesh>)}</NoInk>
      {[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((x) => <mesh key={x} material={m.louvre} position={[x, -drop - 0.1, 0]}><boxGeometry args={[0.006, 0.06, 0.28]} /></mesh>)}
      {light > 0 && on > 0 ? <AreaDown pos={[0, -drop - 0.13, 0]} w={1.15} h={0.25} color={color} intensity={14 * light * on} /> : null}
    </group>
  );
};
/** surface-mounted wraparound fixture (bathroom / hall): white base, a milky curved acrylic diffuser */
export const WrapFixture: React.FC<Fix & { len?: number }> = ({ pos, rotY = 0, on = 1, light = 1, color = "#f2f8f4", len = 1.22 }) => {
  const m = useMemo(() => ({ base: std("#f2f0ea", 0.5), lens: new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fbfcf6", emissiveIntensity: 1.8 * on, roughness: 0.6 }), cap: std("#e8e6e0", 0.5) }), [on]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.base} position-y={-0.02}><boxGeometry args={[len, 0.04, 0.3]} /></mesh>
      <NoInk><mesh material={m.lens} position-y={-0.04} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.12, 0.12, len - 0.06, 20, 1, false, Math.PI, Math.PI]} /></mesh></NoInk>
      {[-1, 1].map((s) => <mesh key={s} material={m.cap} position={[s * (len / 2 - 0.02), -0.08, 0]}><boxGeometry args={[0.04, 0.1, 0.26]} /></mesh>)}
      {light > 0 && on > 0 ? <AreaDown pos={[0, -0.17, 0]} w={len - 0.1} h={0.22} color={color} intensity={12 * light * on} /> : null}
    </group>
  );
};
/** 2026 flat LED panel (2' x 4'), thin bezel, even glow */
export const LedPanel: React.FC<Fix> = ({ pos, rotY = 0, on = 1, light = 1, color = "#f8f8ff" }) => {
  const m = useMemo(() => ({ frame: std("#f4f4f2", 0.4, 0.2), lens: glow("#fbfcff", 2.0 * on) }), [on]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.frame} position-y={-0.008}><boxGeometry args={[1.22, 0.016, 0.61]} /></mesh>
      <NoInk><mesh material={m.lens} position-y={-0.017} rotation-x={Math.PI / 2}><planeGeometry args={[1.17, 0.56]} /></mesh></NoInk>
      {light > 0 && on > 0 ? <AreaDown pos={[0, -0.02, 0]} w={1.15} h={0.55} color={color} intensity={9 * light * on} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- wall pieces
/** a poster on a wall (centre `pos`, `rotY` 0 = facing +z), tape corners, a slight curl at the bottom */
export const Poster: React.FC<{ id: PosterId; pos: V3; rotY?: number; w?: number; tilt?: number }> = ({ id, pos, rotY = 0, w = 0.5, tilt = 0 }) => {
  const h = w * 1.4;
  const g = useMemo(() => {
    const p = new THREE.PlaneGeometry(w, h, 4, 8), a = p.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setZ(i, 0.003 + Math.max(0, -(y + h * 0.3) / h) ** 2 * 0.05); }
    p.computeVertexNormals();
    return p;
  }, [w, h]);
  const m = useMemo(() => ({ p: new THREE.MeshStandardMaterial({ map: poster(id), roughness: 0.75, side: THREE.DoubleSide }), tape: new THREE.MeshStandardMaterial({ color: "#f4eed8", roughness: 0.5, transparent: true, opacity: 0.7 }) }), [id]);
  return (
    <group position={pos} rotation={[0, rotY, tilt]}>
      <mesh geometry={g} material={m.p} receiveShadow />
      {[[-1, 1], [1, 1]].map(([sx, sy], i) => <mesh key={i} material={m.tape} position={[sx * (w / 2 - 0.02), sy * (h / 2 - 0.015), 0.006]} rotation-z={sx * 0.6}><planeGeometry args={[0.07, 0.025]} /></mesh>)}
    </group>
  );
};
/** framed cork bulletin board (w x h m) with the era's pinned work */
export const CorkBoard: React.FC<{ era: "e68" | "e85" | "e99" | "e07" | "e17" | "e26"; pos: V3; rotY?: number; w: number; h: number; frame?: string }> = ({ era, pos, rotY = 0, w, h, frame = "#a87a4a" }) => {
  const m = useMemo(() => ({ cork: new THREE.MeshStandardMaterial({ map: corkBoard(era, w, h), roughness: 0.95 }), frame: std(frame, 0.55) }), [era, w, h, frame]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.frame} position-z={0.012} castShadow receiveShadow><boxGeometry args={[w + 0.06, h + 0.06, 0.024]} /></mesh>
      <mesh material={m.cork} position-z={0.0255} receiveShadow><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
};
/** a wall clock (model; face toward +z at rotY 0) */
export const SchoolClock: React.FC<{ pos: V3; rotY?: number; scale?: number }> = ({ pos, rotY = 0, scale = 1.05 }) => <Model path="models/wall_clock/wall_clock.glb" pos={pos} rotY={rotY} scale={scale} />;

/** the flag on a floor pole (eagle-less gold ball), cloth hanging with soft folds */
export const FlagPole: React.FC<{ pos: V3; rotY?: number; len?: number; base?: boolean }> = ({ pos, rotY = 0, len = 2.2, base = true }) => {
  const g = useMemo(() => {
    const p = new THREE.PlaneGeometry(0.75, 0.42, 24, 10), a = p.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i) + 0.375, y = a.getY(i); a.setXYZ(i, x * 0.78, y - x * x * 0.55, 0.05 * Math.sin(x * 11) * (x / 0.75) + 0.01 * Math.sin(y * 20)); }
    p.computeVertexNormals();
    return p;
  }, []);
  const m = useMemo(() => ({ pole: std("#c9a25a", 0.3, 0.8), cloth: new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.85, side: THREE.DoubleSide }), base: std("#2a2826", 0.5, 0.5) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      {base ? <mesh material={m.base} position-y={0.03} castShadow><cylinderGeometry args={[0.15, 0.17, 0.06, 20]} /></mesh> : <mesh material={m.base} position-y={0.02}><boxGeometry args={[0.06, 0.08, 0.06]} /></mesh>}
      <mesh material={m.pole} position-y={len / 2} castShadow><cylinderGeometry args={[0.013, 0.013, len, 10]} /></mesh>
      <mesh material={m.pole} position-y={len + 0.03}><sphereGeometry args={[0.035, 12, 10]} /></mesh>
      <mesh geometry={g} material={m.cloth} position={[0.015, len - 0.24, 0]} castShadow receiveShadow />
    </group>
  );
};
/** a classroom globe on a wooden base with a brass meridian */
export const Globe: React.FC<{ pos: V3; rotY?: number; scale?: number }> = ({ pos, rotY = 0, scale = 1 }) => {
  const m = useMemo(() => ({ ball: new THREE.MeshStandardMaterial({ map: globeTex(), roughness: 0.45 }), brass: std("#b8904a", 0.35, 0.8), wood: std("#6a4024", 0.5) }), []);
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      <mesh material={m.wood} position-y={0.02} castShadow><cylinderGeometry args={[0.1, 0.12, 0.04, 20]} /></mesh>
      <mesh material={m.wood} position-y={0.1}><cylinderGeometry args={[0.015, 0.025, 0.14, 10]} /></mesh>
      <group position-y={0.33} rotation-z={0.41}>
        <mesh material={m.ball} rotation-y={1.2} castShadow><sphereGeometry args={[0.16, 32, 20]} /></mesh>
        <mesh material={m.brass}><torusGeometry args={[0.172, 0.006, 6, 40, Math.PI * 1.2]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- books, backpacks, coats
const BOOK_COLS = ["#8a2f2a", "#2a4a7a", "#3a6a3a", "#c9a04a", "#6a3a6a", "#d8d0bc", "#2a2a30", "#b8562a", "#4a8ab8", "#e0c890"];
/** a row of books standing on a shelf from `a` along +x (rotY turns the row), as one instanced mesh */
export const BookRow: React.FC<{ pos: V3; len: number; rotY?: number; seed?: number; depth?: number; h?: number; lean?: boolean }> = ({ pos, len, rotY = 0, seed = 1, depth = 0.17, h = 0.24, lean = true }) => {
  const obj = useMemo(() => {
    const mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
    let x = 0, i = 0;
    while (x < len) {
      const t = 0.018 + hash(i, seed) * 0.03, hh = h * (0.72 + hash(i, seed + 1) * 0.28);
      if (lean && hash(i, seed + 2) < 0.05 && x > 0.1) { mats.push(mtx([x + hh / 2, t / 2, 0], [0, 0, Math.PI / 2], [t, hh, depth * 0.95])); x += hh + 0.01; }
      else { mats.push(mtx([x + t / 2, hh / 2, 0], 0, [t, hh, depth * (0.85 + hash(i, seed + 3) * 0.15)])); x += t + 0.001; }
      cols.push(new THREE.Color(BOOK_COLS[Math.floor(hash(i, seed + 4) * BOOK_COLS.length)]));
      i++;
    }
    return instanced(new THREE.BoxGeometry(1, 1, 1), std("#ffffff", 0.7), mats, cols);
  }, [len, seed, depth, h, lean]);
  return <group position={pos} rotation-y={rotY}><primitive object={obj} dispose={null} /></group>;
};
/** a stack of `n` books lying flat (textbooks on a desk) */
export const BookStack: React.FC<{ pos: V3; n?: number; rotY?: number; seed?: number; size?: [number, number] }> = ({ pos, n = 3, rotY = 0, seed = 1, size = [0.26, 0.2] }) => {
  const obj = useMemo(() => {
    const mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
    let y = 0;
    for (let i = 0; i < n; i++) { const t = 0.018 + hash(i, seed) * 0.022; mats.push(mtx([(hash(i, seed + 1) - 0.5) * 0.02, y + t / 2, (hash(i, seed + 2) - 0.5) * 0.02], (hash(i, seed + 3) - 0.5) * 0.25, [size[0] * (0.85 + hash(i, seed + 4) * 0.2), t, size[1] * (0.85 + hash(i, seed + 5) * 0.2)])); cols.push(new THREE.Color(BOOK_COLS[Math.floor(hash(i, seed + 6) * BOOK_COLS.length)])); y += t; }
    return instanced(new THREE.BoxGeometry(1, 1, 1), std("#ffffff", 0.65), mats, cols);
  }, [n, seed, size[0], size[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group position={pos} rotation-y={rotY}><primitive object={obj} dispose={null} /></group>;
};

/** soft backpack geometry: a rounded body with a front pocket bulge; origin at the bottom centre, back toward -z */
export function backpackGeo(seed = 1) {
  const g = new RoundedBoxGeometry(0.3, 0.4, 0.16, 4, 0.07), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const bulge = z > 0 ? Math.max(0, 1 - ((x / 0.13) ** 2 + ((y + 0.06) / 0.15) ** 2)) * 0.045 : 0;
    p.setXYZ(i, x * (1 - 0.12 * (y + 0.2)), y + 0.2 + 0.008 * Math.sin(x * 30 + seed), z + bulge - 0.012 * (y + 0.2));
  }
  g.computeVertexNormals();
  return g;
}
/** a backpack standing on the floor / hanging (rot) */
export const Backpack: React.FC<{ pos: V3; rot?: V3; color: string; scale?: number; seed?: number }> = ({ pos, rot = [0, 0, 0], color, scale = 1, seed = 1 }) => {
  const geo = useMemo(() => backpackGeo(seed), [seed]);
  const cloth = useCloth("waffle_pique_cotton", color, 1.5, 1.5, { normalScale: 0.6 });
  const strap = useMemo(() => std(new THREE.Color(color).multiplyScalar(0.6).getStyle(), 0.8), [color]);
  if (!cloth) return null;
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh geometry={geo} material={cloth} castShadow receiveShadow />
      <mesh material={strap} position={[0, 0.43, -0.02]} rotation-x={Math.PI / 2}><torusGeometry args={[0.05, 0.012, 6, 14, Math.PI]} /></mesh>
    </group>
  );
};
/** a coat / jacket hanging from a hook: a narrow collar at the hook, square shoulders, a straight flat body, two
 *  sleeves hanging at the sides (soft, slightly swinging folds) */
export const HungCoat: React.FC<{ pos: V3; color: string; rotY?: number; len?: number; seed?: number }> = ({ pos, color, rotY = 0, len = 0.62, seed = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, len, 20, 14, false), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (len / 2 - y) / len, a = Math.atan2(z, x);   // u: 0 top .. 1 hem
      const r = u < 0.12 ? 0.04 + (0.17 - 0.04) * Math.sin((u / 0.12) * Math.PI / 2) : 0.17 + 0.015 * u;
      p.setXYZ(i, x * r * (1 + 0.06 * Math.sin(a * 6 + seed) * u), y - len / 2, z * r * 0.38 + 0.065 + 0.01 * Math.sin(u * 9 + seed));
    }
    g.computeVertexNormals();
    const sl = new THREE.CylinderGeometry(0.042, 0.05, len * 0.72, 10, 4);
    return { body: g, sleeve: sl };
  }, [len, seed]);
  const cloth = useCloth("waffle_pique_cotton", color, 2, 2, { normalScale: 0.8 });
  if (!cloth) return null;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={geo.body} material={cloth} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={geo.sleeve} material={cloth} position={[s * 0.175, -len * 0.12 - len * 0.36, 0.075]} rotation-z={s * 0.05} castShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- the unit ventilator under the windows
/** a long metal cabinet (heater / unit ventilator) with a top grille, against a wall (back toward -z at rotY 0) */
export const UnitVent: React.FC<{ pos: V3; len: number; rotY?: number; color?: string; h?: number }> = ({ pos, len, rotY = 0, color = "#d8cfba", h = 0.72 }) => {
  const m = useMemo(() => ({ body: std(color, 0.45, 0.3), grille: std(new THREE.Color(color).multiplyScalar(0.55).getStyle(), 0.6, 0.4), kick: std("#3a3632", 0.7) }), [color]);
  const grille = useMemo(() => {
    const mats: THREE.Matrix4[] = [];
    for (let x = -len / 2 + 0.05; x < len / 2 - 0.05; x += 0.03) mats.push(mtx([x, h + 0.002, 0.04], 0, [0.012, 0.004, 0.22]));
    return instanced(new THREE.BoxGeometry(1, 1, 1), m.grille, mats, undefined, { cast: false });
  }, [len, h, m]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.body} position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[len, h, 0.36]} /></mesh>
      <mesh material={m.kick} position={[0, 0.04, 0.17]}><boxGeometry args={[len, 0.08, 0.02]} /></mesh>
      {Array.from({ length: Math.max(1, Math.floor(len / 1.4)) }, (_, i) => <mesh key={i} material={m.grille} position={[-len / 2 + (i + 0.5) * (len / Math.max(1, Math.floor(len / 1.4))), h * 0.45, 0.181]}><planeGeometry args={[0.9, h * 0.45]} /></mesh>)}
      <primitive object={grille} dispose={null} />
    </group>
  );
};

// ---------------------------------------------------------------- window bay + outside
/** what is outside a window: the painted view plane (bright, unlit, bloom), a light shaft into the room */
export const OutsideView: React.FC<{ pos: V3; rotY: number; w: number; h: number; kind?: "day" | "court"; gain?: number }> = ({ pos, rotY, w, h, kind = "day", gain = 1.25 }) => {
  const m = useMemo(() => { const t = windowView(kind); return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(gain, gain, gain), toneMapped: true }); }, [kind, gain]);
  return <NoInk><mesh material={m} position={pos} rotation-y={rotY}><planeGeometry args={[w, h]} /></mesh></NoInk>;
};
export { LightShaft };

// ---------------------------------------------------------------- small stuff
export const TrashCan: React.FC<{ pos: V3; color?: string; h?: number }> = ({ pos, color = "#4a5a6a", h = 0.5 }) => {
  const m = useMemo(() => ({ c: std(color, 0.55, 0.1, { side: THREE.DoubleSide }), liner: std("#2a2a2e", 0.8, 0, { side: THREE.DoubleSide }) }), [color]);
  return (
    <group position={pos}>
      <mesh material={m.c} position-y={h / 2} castShadow receiveShadow><cylinderGeometry args={[0.19, 0.16, h, 24, 1, true]} /></mesh>
      <mesh material={m.c} position-y={0.01} rotation-x={-Math.PI / 2}><circleGeometry args={[0.16, 24]} /></mesh>
      <mesh material={m.liner} position-y={h - 0.02}><torusGeometry args={[0.19, 0.012, 6, 28]} /></mesh>
    </group>
  );
};
/** a sheet of paper lying on a surface (map = a drawn worksheet) */
export const Paper: React.FC<{ pos: V3; rotY?: number; map: THREE.Texture; w?: number }> = ({ pos, rotY = 0, map, w = 0.215 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.85 }), [map]);
  return <mesh material={m} position={[pos[0], pos[1] + 0.0015, pos[2]]} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow><planeGeometry args={[w, w * 1.3]} /></mesh>;
};
/** pencil lying on a surface */
export const Pencil: React.FC<{ pos: V3; rotY?: number; color?: string }> = ({ pos, rotY = 0, color = "#f0b83a" }) => {
  const m = useMemo(() => ({ b: std(color, 0.5), tip: std("#e8c9a0", 0.7), e: std("#e88a9a", 0.8) }), [color]);
  return (
    <group position={[pos[0], pos[1] + 0.004, pos[2]]} rotation={[0, rotY, Math.PI / 2]}>
      <mesh material={m.b}><cylinderGeometry args={[0.0038, 0.0038, 0.17, 6]} /></mesh>
      <mesh material={m.tip} position-y={-0.095}><coneGeometry args={[0.0038, 0.02, 6]} /></mesh>
      <mesh material={m.e} position-y={0.09}><cylinderGeometry args={[0.0038, 0.0038, 0.012, 8]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- school door
/** a school door in an opening of w x h (local: opening centred at x 0, bottom y 0, wall face at z 0 facing +z): hollow
 *  metal frame, a leaf hinged at x = -w/2 swinging away from the viewer (toward -z) by `open` rad, a vision window
 *  ("slit" = narrow, "half" = big upper glass of old schools), lever handle, kick plate, a room-number plate. */
export const SchoolDoor: React.FC<{ pos: V3; rotY?: number; w?: number; h?: number; open?: number; leaf?: string; frame?: string; style?: "slit" | "half"; wood?: boolean; depth?: number }> =
  ({ pos, rotY = 0, w = 0.92, h = 2.13, open = 0, leaf = "#8a5a34", frame = "#5a5e66", style = "slit", wood = true, depth = 0.2 }) => {
    const woodM = useCloth("dark_wood", leaf, 0.6, 1.6, { roughnessValue: 0.6 });
    const m = useMemo(() => ({
      frame: std(frame, 0.45, 0.4), paint: std(leaf, 0.5), glass: new THREE.MeshStandardMaterial({ color: "#cfe0ea", roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false }),
      metal: std("#c8c8c4", 0.3, 0.9), plate: std("#d8d2c2", 0.4, 0.6), wire: std("#3a3a3a", 0.6, 0.5),
    }), [frame, leaf]);
    if (wood && !woodM) return null;
    const L = wood ? woodM! : m.paint, lw = w - 0.01, lh = h - 0.01;
    const gw = style === "half" ? lw - 0.24 : 0.12, gh = style === "half" ? 0.85 : 0.75, gx = style === "half" ? lw / 2 : lw - 0.2, gy = style === "half" ? 1.5 : 1.45;
    return (
      <group position={pos} rotation-y={rotY}>
        {/* frame: jambs + head, wrapping the wall depth */}
        {[-1, 1].map((s) => <mesh key={s} material={m.frame} position={[s * (w / 2 + 0.03), h / 2, -depth / 2 + 0.01]} castShadow><boxGeometry args={[0.06, h, depth + 0.02]} /></mesh>)}
        <mesh material={m.frame} position={[0, h + 0.03, -depth / 2 + 0.01]} castShadow><boxGeometry args={[w + 0.12, 0.06, depth + 0.02]} /></mesh>
        <group position={[-w / 2, 0, -0.04]} rotation-y={open}>
          <group position={[0, 0, 0]}>
            {/* leaf around the glass opening */}
            <mesh material={L} position={[gx - gw / 2 - (gx - gw / 2) / 2 + 0.0, lh / 2, 0]} castShadow receiveShadow><boxGeometry args={[gx - gw / 2, lh, 0.045]} /></mesh>
            <mesh material={L} position={[(gx + gw / 2 + lw) / 2, lh / 2, 0]} castShadow receiveShadow><boxGeometry args={[lw - gx - gw / 2, lh, 0.045]} /></mesh>
            <mesh material={L} position={[gx, (gy - gh / 2) / 2, 0]} castShadow receiveShadow><boxGeometry args={[gw, gy - gh / 2, 0.045]} /></mesh>
            <mesh material={L} position={[gx, (gy + gh / 2 + lh) / 2, 0]} castShadow receiveShadow><boxGeometry args={[gw, lh - gy - gh / 2, 0.045]} /></mesh>
            <NoInk><mesh material={m.glass} position={[gx, gy, 0]}><planeGeometry args={[gw, gh]} /></mesh></NoInk>
            {style === "slit" ? [0.25, 0.5, 0.75].map((k) => <mesh key={k} material={m.wire} position={[gx, gy - gh / 2 + gh * k, 0.001]}><boxGeometry args={[gw, 0.003, 0.002]} /></mesh>) : null}
            {[-1, 1].map((s) => <mesh key={s} material={m.metal} position={[lw - 0.08, 1.0, s * 0.04]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, 0.13, 8]} /></mesh>)}
            {[-1, 1].map((s) => <mesh key={s} material={m.metal} position={[lw - 0.08, 1.0, s * 0.028]}><cylinderGeometry args={[0.028, 0.028, 0.012, 14]} /></mesh>)}
            <mesh material={m.metal} position={[lw / 2, 0.13, 0.024]}><boxGeometry args={[lw - 0.04, 0.24, 0.003]} /></mesh>
            <mesh material={m.plate} position={[gx, gy + gh / 2 + 0.1, 0.025]}><boxGeometry args={[0.16, 0.07, 0.004]} /></mesh>
          </group>
        </group>
      </group>
    );
  };
