// Video 05 library 1986: the furniture — oak reading tables + spindle-back library chairs, green banker's lamps (a
// visible warm source each), double-faced oak stacks full of books (the hero face with drawn spines + call-number
// stickers, the RED SET with one volume missing), the circulation desk (date-due stamp, ink pad, card file, returns
// pile, pencil cup, goose-neck lamp), a book cart. Built at creation (useMemo); nothing set in effects.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { std, glow, hash, instanced, mtx, BookRow, BookStack } from "../../../gen04/locations/school/parts";
import { SHELF, RED_SET } from "./layout";
import { redSpine, redCover, dateDue, newBooks } from "./draw";

export const OAK = "#d6a062";
const lathe = (pts: [number, number][], seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// ================================================================ banker's lamp
/** brass base + stem, a green glass half-tube shade (glowing inside, warm light under it); `pos` = base centre on a
 *  table top; the shade's long axis along local x */
export const BankerLamp: React.FC<{ pos: V3; rotY?: number; on?: number; light?: number }> = ({ pos, rotY = 0, on = 1, light = 1 }) => {
  const m = useMemo(() => ({
    brass: std("#c49a48", 0.3, 0.85),
    shade: new THREE.MeshStandardMaterial({ color: "#1f6a3e", roughness: 0.18, metalness: 0.1, emissive: "#1c7a42", emissiveIntensity: 0.35 * on, side: THREE.FrontSide }),
    inner: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff1c8", emissiveIntensity: 2.6 * on, roughness: 1, side: THREE.BackSide }),
    bulb: glow("#fff0c0", 4 * on),
  }), [on]);
  const g = useMemo(() => ({ base: lathe([[0, 0], [0.075, 0], [0.078, 0.008], [0.06, 0.02], [0.02, 0.03], [0, 0.032]]) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={m.brass} castShadow receiveShadow />
      <mesh material={m.brass} position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.007, 0.009, 0.28, 10]} /></mesh>
      <mesh material={m.brass} position={[0, 0.31, 0.03]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.006, 0.006, 0.07, 8]} /></mesh>
      <group position={[0, 0.33, 0.06]}>
        <mesh material={m.shade} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.07, 0.07, 0.26, 24, 1, true, Math.PI / 2, Math.PI]} /></mesh>
        <NoInk><mesh material={m.inner} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.066, 0.066, 0.25, 24, 1, true, Math.PI / 2, Math.PI]} /></mesh></NoInk>
        {[-1, 1].map((s) => <mesh key={s} material={m.brass} position={[s * 0.131, 0, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.072, 0.072, 0.006, 24, 1, false, Math.PI / 2, Math.PI]} /></mesh>)}
        <NoInk><mesh material={m.bulb} position={[0, -0.02, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 0.16, 8]} /></mesh></NoInk>
        {on > 0 && light > 0 ? <pointLight position={[0, -0.07, 0]} color="#ffd9a0" intensity={0.55 * light * on} distance={2.2} decay={2} /> : null}
      </group>
    </group>
  );
};

// ================================================================ reading table + chairs
/** an oak library table (top 0.74 m), long axis along local x; `chairs` = spindle chairs around it (pulled out a bit) */
export const ReadingTable: React.FC<{ pos: V3; rotY?: number; len?: number; w?: number; chairs?: boolean; lamps?: number; light?: number; seed?: number }> =
  ({ pos, rotY = 0, len = 1.83, w = 0.92, chairs = true, lamps = 2, light = 1, seed = 1 }) => {
    const oak = useCloth("dark_wood", OAK, 1.2, 0.6, { roughnessValue: 0.42 });
    const geo = useMemo(() => {
      const b = new Build(), H = 0.74;
      b.box("o", len, 0.04, w, [0, H - 0.02, 0], [0, 0, 0], 0.8);
      b.box("o", len - 0.16, 0.09, 0.025, [0, H - 0.085, w / 2 - 0.07]).box("o", len - 0.16, 0.09, 0.025, [0, H - 0.085, -w / 2 + 0.07]);
      b.box("o", 0.025, 0.09, w - 0.16, [len / 2 - 0.07, H - 0.085, 0]).box("o", 0.025, 0.09, w - 0.16, [-len / 2 + 0.07, H - 0.085, 0]);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box("o", 0.065, H - 0.04, 0.065, [sx * (len / 2 - 0.09), (H - 0.04) / 2, sz * (w / 2 - 0.09)]);
      if (chairs) {
        const spots: [number, number, number][] = [];
        const n = len > 1.5 ? 2 : 1;
        for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (len / n); spots.push([x + (hash(i, seed) - 0.5) * 0.12, w / 2 + 0.18 + hash(i, seed + 1) * 0.12, 0.12 * (hash(i, seed + 2) - 0.5)]); spots.push([x - (hash(i, seed + 3) - 0.5) * 0.12, -(w / 2 + 0.14 + hash(i, seed + 4) * 0.1), Math.PI + 0.1 * (hash(i, seed + 5) - 0.5)]); }
        for (const [x, z, a] of spots) b.at([x, 0, z], a, () => chairInto(b));
      }
      return b.done();
    }, [len, w, chairs, seed]);
    if (!oak) return null;
    return (
      <group position={pos} rotation-y={rotY}>
        {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={oak} castShadow receiveShadow />)}
        {Array.from({ length: lamps }, (_, i) => <BankerLamp key={i} pos={[(i - (lamps - 1) / 2) * (len * 0.5), 0.74, 0.02]} rotY={0} light={light} />)}
      </group>
    );
  };
/** a spindle-back oak library chair, facing -z (its back on the +z side), seat 0.45 m */
function chairInto(b: Build) {
  const S = 0.45, W = 0.42, D = 0.42;
  b.box("o", W, 0.035, D, [0, S, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box("o", 0.035, S, 0.035, [sx * (W / 2 - 0.03), S / 2, sz * (D / 2 - 0.03)]);
  for (const sx of [-1, 1]) b.box("o", 0.035, 0.42, 0.035, [sx * (W / 2 - 0.03), S + 0.21, D / 2 - 0.03]);
  b.box("o", W, 0.07, 0.03, [0, S + 0.39, D / 2 - 0.03]);
  for (let i = -2; i <= 2; i++) b.box("o", 0.018, 0.32, 0.018, [i * 0.07, S + 0.19, D / 2 - 0.03]);
  b.box("o", W - 0.06, 0.02, 0.02, [0, 0.16, D / 2 - 0.03]).box("o", W - 0.06, 0.02, 0.02, [0, 0.16, -D / 2 + 0.03]);
}
export const Chair: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const oak = useCloth("dark_wood", OAK, 0.6, 0.6, { roughnessValue: 0.45 });
  const g = useMemo(() => { const b = new Build(); chairInto(b); return b.done().o; }, []);
  if (!oak) return null;
  return <mesh geometry={g} material={oak} position={pos} rotation-y={rotY} castShadow receiveShadow />;
};

// ================================================================ the stacks
/** books along a shelf face: rows on every level of a unit face; the face looks toward +x at rotY 0 (spines at +x) */
const SpineBooks: React.FC<{ len: number; seed: number; levels: number[]; skip?: number }> = ({ len, seed, levels, skip = -1 }) => (
  <>
    {levels.map((y, li) => li === skip ? null : (
      <BookRow key={li} pos={[0, y + 0.02, len / 2 - 0.02]} len={len - 0.05} rotY={Math.PI / 2} seed={seed * 13 + li * 7} depth={0.2} h={li === 0 ? 0.27 : 0.26} lean={li !== 3} />
    ))}
  </>
);
/** a double-faced oak stack unit: centre x, z from z0 to z1 (long axis z), sections of 0.9 m; `hero` = the s7 face
 *  (S1 +x side): the red set with volume 3 missing + a call-number-stickered mixed row */
export const Stack: React.FC<{ x: number; z0: number; z1: number; h?: number; hero?: boolean; seed?: number; lite?: boolean }> = ({ x, z0, z1, h = SHELF.top, hero = false, seed = 1, lite = false }) => {
  const oak = useCloth("dark_wood", OAK, 1, 1, { roughnessValue: 0.5 });
  const kick = useMemo(() => std("#3a2616", 0.8), []);
  const L = z1 - z0, D = SHELF.depth, n = Math.round(L / SHELF.unit);
  const geo = useMemo(() => {
    const b = new Build(), zc = (z0 + z1) / 2;
    b.box("kick", D - 0.06, 0.09, L, [0, 0.045, zc]);
    for (let i = 0; i <= n; i++) b.box("o", D, h, 0.025, [0, h / 2, z0 + (i * L) / n], [0, 0, 0], 0.8);
    b.box("o", D + 0.04, 0.03, L + 0.04, [0, h + 0.015, zc], [0, 0, 0], 0.8);
    b.box("o", 0.012, h - 0.1, L, [0, h / 2 + 0.05, zc], [0, 0, 0], 0.8);   // centre divider
    for (const y of SHELF.levels) b.box("o", D - 0.01, 0.022, L, [0, y + 0.009, zc], [0, 0, 0], 0.8);
    return b.done();
  }, [z0, z1, h, L, D, n]);
  if (!oak) return null;
  const sec = L / n;
  return (
    <group position={[x, 0, 0]}>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={k === "kick" ? kick : oak} castShadow={k !== "kick"} receiveShadow />)}
      {lite ? null : Array.from({ length: n }, (_, i) => {
        const zs = z0 + i * sec, heroSec = hero && zs <= RED_SET.z && RED_SET.z < zs + sec;
        return (
          <group key={i}>
            {/* +x face (rows run along -z from the section's +z end) */}
            <group position={[D / 2 - 0.115, 0, zs + sec / 2]}><SpineBooks len={sec - 0.025} seed={seed * 31 + i} levels={SHELF.levels} skip={heroSec ? RED_SET.level : -1} /></group>
            {/* -x face */}
            <group position={[-D / 2 + 0.115, 0, zs + sec / 2]} rotation-y={Math.PI}><SpineBooks len={sec - 0.025} seed={seed * 53 + i} levels={SHELF.levels} /></group>
            {heroSec ? <HeroShelf x={D / 2} y={SHELF.levels[RED_SET.level] + 0.02} z0={zs + 0.012} z1={zs + sec - 0.012} /> : null}
          </group>
        );
      })}
    </group>
  );
};

/** the s7 hero shelf (local x = the +x face edge): mixed books with drawn call-number stickers, then the red set
 *  (8 volumes, volume 3 missing, volume 4 leaning into the gap), then more books */
const HeroShelf: React.FC<{ x: number; y: number; z0: number; z1: number }> = ({ x, y, z0, z1 }) => {
  const reds = useMemo(() => Array.from({ length: RED_SET.n }, (_, i) => new THREE.MeshStandardMaterial({ map: redSpine(i + 1), roughness: 0.7 })), []);
  const cloth = useMemo(() => std("#a8282a", 0.75), []);
  const page = useMemo(() => std("#efe6cf", 0.9), []);
  const sticker = useMemo(() => std("#f6f2e4", 0.6), []);
  const H = 0.27, Dp = 0.21, t = RED_SET.thick;
  // other books: instanced boxes with sticker quads, from z1 down to the red set and after it down to z0
  const others = useMemo(() => {
    const mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [], st: THREE.Matrix4[] = [];
    const COLS = ["#2a4a7a", "#3a6a3a", "#c9a04a", "#6a3a6a", "#2a2a30", "#b8562a", "#4a8ab8", "#7a2a2a", "#e0c890", "#3a5a5a"];
    const place = (za: number, zb: number, s: number) => {
      let z = za, i = 0;
      while (z - 0.02 > zb) {
        const tk = 0.022 + hash(i, s) * 0.028, hh = 0.2 + hash(i, s + 1) * 0.07;
        if (z - tk < zb) break;
        mats.push(mtx([x - Dp / 2 - 0.01, y + hh / 2, z - tk / 2], 0, [Dp, hh, tk - 0.0015])); cols.push(new THREE.Color(COLS[Math.floor(hash(i, s + 2) * COLS.length)]));
        st.push(mtx([x - 0.009, y + 0.035, z - tk / 2], [0, Math.PI / 2, 0], [Math.min(0.022, tk - 0.006), 0.03, 1]));
        z -= tk; i++;
      }
    };
    const redTop = RED_SET.z + 0.004, redBot = RED_SET.z - RED_SET.n * t - 0.004;
    place(z1, redTop, 5); place(redBot, z0, 9);
    return { books: instanced(new THREE.BoxGeometry(1, 1, 1), std("#ffffff", 0.7), mats, cols), stickers: instanced(new THREE.PlaneGeometry(1, 1), sticker, st, undefined, { cast: false }) };
  }, [x, y, z0, z1, sticker]);
  return (
    <group>
      <primitive object={others.books} dispose={null} />
      <primitive object={others.stickers} dispose={null} />
      {reds.map((m, i) => {
        if (i === RED_SET.missing) return null;
        const lean = i === RED_SET.missing + 1 ? 0.2 : 0;      // volume 4 leans into the gap
        const zc = RED_SET.z - (i + 0.5) * t;
        return (
          <group key={i} position={[x - 0.01, y, zc + (lean ? t / 2 : 0)]} rotation-x={lean}>
            <group position={[0, 0, lean ? -t / 2 : 0]}>
              <mesh material={cloth} position={[-Dp / 2, H / 2, 0]} castShadow receiveShadow><boxGeometry args={[Dp, H, t - 0.002]} /></mesh>
              <mesh material={page} position={[-Dp / 2 - 0.004, H / 2, 0]}><boxGeometry args={[Dp - 0.01, H - 0.012, t - 0.0045]} /></mesh>
              <mesh material={m} position={[0.0005, H / 2, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[t - 0.002, H]} /></mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ================================================================ the circulation desk
/** oak counter (front faces +z, top 1.0 m) with a lower work top behind; the date-due stamp + ink pad, a card file, a
 *  returns pile, a pencil cup, a goose-neck lamp (warm, visible source) */
export const CirculationDesk: React.FC<{ pos: V3; len?: number; depth?: number; h?: number; rotY?: number; lite?: boolean }> = ({ pos, len = 2.3, depth = 0.7, h = 1.0, rotY = 0, lite = false }) => {
  const oak = useCloth("dark_wood", OAK, 1.2, 0.8, { roughnessValue: 0.45 });
  const m = useMemo(() => ({
    panel: std("#b8824c", 0.55), top: std("#5a4636", 0.55), black: std("#1c1a1c", 0.6), pad: std("#3a2a4a", 0.7), metal: std("#8a8c90", 0.35, 0.8),
    handle: std("#7a4a26", 0.5), cup: std("#2f5a8a", 0.5), lampHead: std("#2a3a2a", 0.5, 0.4), bulb: glow("#fff0cc", 3.5),
    due: new THREE.MeshStandardMaterial({ map: dateDue(), roughness: 0.85 }), sign: new THREE.MeshStandardMaterial({ map: newBooks(), roughness: 0.8, side: THREE.DoubleSide }),
  }), []);
  const geo = useMemo(() => {
    const b = new Build();
    b.box("o", len, h - 0.03, 0.04, [0, (h - 0.03) / 2, depth / 2 - 0.02], [0, 0, 0], 0.8);         // front panel
    for (const sx of [-1, 1]) b.box("o", 0.04, h - 0.03, depth, [sx * (len / 2 - 0.02), (h - 0.03) / 2, 0], [0, 0, 0], 0.8);
    for (let i = 1; i < 4; i++) b.box("o", 0.03, h - 0.12, 0.012, [-len / 2 + (i * len) / 4, (h - 0.03) / 2, depth / 2 + 0.004]);   // panel battens
    b.box("o", len + 0.06, 0.035, 0.36, [0, h - 0.0175, depth / 2 - 0.16], [0, 0, 0], 0.8);   // the high counter top
    b.box("o", len - 0.08, 0.03, depth - 0.3, [0, 0.74, -0.12], [0, 0, 0], 0.8);                // the low work top behind
    return b.done();
  }, [len, depth, h]);
  if (!oak) return null;
  const tz = depth / 2 - 0.16, ty = h;
  return (
    <group position={pos} rotation-y={rotY}>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={oak} castShadow receiveShadow />)}
      {/* the date-due stamp (wooden knob handle on a metal band frame) + the ink pad */}
      <group position={[-0.45, ty, tz]}>
        <mesh material={m.pad} position={[0.12, 0.01, 0]} castShadow><boxGeometry args={[0.11, 0.02, 0.07]} /></mesh>
        <mesh material={m.metal} position={[0, 0.03, 0]} castShadow><boxGeometry args={[0.06, 0.06, 0.03]} /></mesh>
        <mesh material={m.handle} position={[0, 0.085, 0]} castShadow><sphereGeometry args={[0.022, 14, 10]} /></mesh>
        <mesh material={m.handle} position={[0, 0.065, 0]}><cylinderGeometry args={[0.008, 0.01, 0.03, 8]} /></mesh>
        <mesh material={m.due} position={[0.3, 0.002, 0.02]} rotation={[-Math.PI / 2, 0, 0.2]}><planeGeometry args={[0.075, 0.12]} /></mesh>
      </group>
      {lite ? null : (
        <>
          {/* card file box with cards */}
          <group position={[0.15, ty, tz - 0.02]}>
            <mesh material={oak} position={[0, 0.045, 0]} castShadow receiveShadow><boxGeometry args={[0.16, 0.09, 0.3]} /></mesh>
            <mesh material={m.due} position={[0, 0.093, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.13, 0.26]} /></mesh>
          </group>
          <BookStack pos={[0.62, ty, tz]} n={5} rotY={0.3} seed={4} size={[0.24, 0.17]} />
          <group position={[0.36, ty, tz + 0.05]}>
            <mesh material={m.cup} position={[0, 0.05, 0]} castShadow><cylinderGeometry args={[0.035, 0.032, 0.1, 14]} /></mesh>
            {[0, 1, 2, 3].map((i) => <mesh key={i} material={std(["#f0b83a", "#f0b83a", "#c8302a", "#2a4a8a"][i], 0.5)} position={[Math.cos(i * 1.7) * 0.012, 0.13, Math.sin(i * 1.7) * 0.012]} rotation={[Math.sin(i) * 0.15, 0, Math.cos(i) * 0.15]}><cylinderGeometry args={[0.0038, 0.0038, 0.17, 6]} /></mesh>)}
          </group>
          {/* NEW BOOKS tent card */}
          <group position={[-0.9, ty, tz + 0.06]} rotation-y={0.15}>
            {[-1, 1].map((s) => <mesh key={s} material={m.sign} position={[0, 0.045, s * 0.018]} rotation-x={s * 0.38}><planeGeometry args={[0.2, 0.1]} /></mesh>)}
          </group>
          {/* goose-neck lamp on the low top (warm) */}
          <group position={[0.85, 0.755, -0.2]}>
            <mesh material={m.black} position={[0, 0.012, 0]}><cylinderGeometry args={[0.07, 0.08, 0.024, 16]} /></mesh>
            <mesh material={m.black} position={[0, 0.22, 0]}><cylinderGeometry args={[0.007, 0.007, 0.42, 8]} /></mesh>
            <mesh material={m.lampHead} position={[-0.06, 0.43, 0.05]} rotation={[0.6, 0, 0.5]}><coneGeometry args={[0.07, 0.12, 16, 1, true]} /></mesh>
            <NoInk><mesh material={m.bulb} position={[-0.075, 0.4, 0.07]}><sphereGeometry args={[0.025, 10, 8]} /></mesh></NoInk>
            <pointLight position={[-0.09, 0.36, 0.1]} color="#ffd29a" intensity={0.5} distance={2.2} decay={2} />
          </group>
        </>
      )}
    </group>
  );
};

// ================================================================ book cart
/** a two-shelf oak book cart on casters (long axis local x) with books on both shelves */
export const BookCart: React.FC<{ pos: V3; rotY?: number; seed?: number }> = ({ pos, rotY = 0, seed = 3 }) => {
  const oak = useCloth("dark_wood", OAK, 0.8, 0.6, { roughnessValue: 0.5 });
  const black = useMemo(() => std("#222", 0.6), []);
  const geo = useMemo(() => {
    const b = new Build(), L = 0.8, W = 0.38;
    for (const y of [0.18, 0.56]) b.box("o", L, 0.02, W, [0, y, 0]);
    for (const sx of [-1, 1]) b.box("o", 0.02, 0.82, W, [sx * (L / 2 - 0.01), 0.49, 0]);
    b.box("o", L, 0.06, 0.015, [0, 0.82, W / 2]).box("o", L, 0.06, 0.015, [0, 0.82, -W / 2]);
    return b.done().o;
  }, []);
  if (!oak) return null;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={geo} material={oak} castShadow receiveShadow />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} material={black} position={[sx * 0.36, 0.04, sz * 0.15]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 0.025, 12]} /></mesh>))}
      <BookRow pos={[-0.37, 0.19, 0.07]} len={0.72} seed={seed} depth={0.2} h={0.24} />
      <BookRow pos={[-0.37, 0.57, -0.06]} len={0.5} seed={seed + 5} depth={0.2} h={0.22} />
      <BookStack pos={[0.24, 0.57, 0.02]} n={3} seed={seed + 2} />
    </group>
  );
};

/** THE red volume held flat against a chest (stand-in prop for the "hugBook" walker until cast5 draws it): a thin red
 *  book turned to the camera (`yaw`), its cover toward the lens */
export const HeldBook: React.FC<{ pos: V3; yaw: number; tilt?: number }> = ({ pos, yaw, tilt = 0.08 }) => {
  const m = useMemo(() => ({ cover: new THREE.MeshStandardMaterial({ map: redCover(), roughness: 0.7 }), cloth: std("#8e1f22", 0.7), pages: std("#efe6cf", 0.8) }), []);
  const W = 0.2, H = 0.26, T = 0.05;
  return (
    <group position={pos} rotation-y={yaw}>
      <group rotation-z={tilt}>
        <mesh material={m.pages} position={[0.004, 0, 0]} castShadow><boxGeometry args={[W - 0.012, H - 0.012, T - 0.008]} /></mesh>
        <mesh material={m.cloth} position={[-W / 2 + 0.004, 0, 0]}><boxGeometry args={[0.008, H, T]} /></mesh>
        <mesh material={m.cover} position={[0, 0, T / 2]}><planeGeometry args={[W, H]} /></mesh>
        <mesh material={m.cloth} position={[0, 0, -T / 2]} rotation-y={Math.PI}><planeGeometry args={[W, H]} /></mesh>
      </group>
    </group>
  );
};
