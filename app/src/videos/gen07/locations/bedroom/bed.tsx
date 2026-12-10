// Video 07 bedroom (agent A): the bed, the nightstand and the bedside lamp — the same footprint in every era, re-dressed.
//   bed: headboard on the back wall (spindle maple 1962 / white metal 1986 / pine panel 2001 / upholstered 2017 /
//        velvet slab 2026), mattress, a duvet folded down behind the sitter (drops at the sides and the foot), two
//        pillows propped against the headboard, a folded blanket / throw at the foot
//   nightstand: per-era wood / lacquer, a drawer, small era things on top
//   lamp: 1962 the BARE BULB (the shade knocked off, lying tilted beside it: the "hot light bulb"), 1986 brass with a
//        pleated shade, 2001 a lava-ish lamp, 2017 a small white ceramic lamp, 2026 a slim LED arc lamp. Each is a
//        visible warm source with its own point light.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { TableLamp } from "../../../gen03/locations/rooms/furniture";
import { rbox } from "../../../gen04/locations/props/kit";
import type { Era7 } from "../../eras";
import { BED, BED_XC, BULB, LAMP_POS, NIGHT } from "./layout";
import { spreadTex } from "./draw";

const BW = BED.x1 - BED.x0, BL = BED.z1 - BED.z0, BZC = (BED.z0 + BED.z1) / 2;

/** the duvet's main colour per era (the cards' drawn lap blanket takes it: colors.blanket) */
export const DUVET: Record<Era7, string> = { e62: "#ece4d2", e86: "#f4eef0", e01: "#2a3c62", e17: "#efebe8", e26: "#34466e" };
type BedStyle = { head: "spindle" | "metal" | "panel" | "uph" | "slab"; frame: string; headCol: string; sheet: string; pillow: string; pillow2: string; spread: string; throw: string; cloth?: "velour_velvet" | "waffle_pique_cotton" | "curly_teddy_natural" };
export const BED_ERA: Record<Era7, BedStyle> = {
  e62: { head: "spindle", frame: "#b07a4a", headCol: "#b07a4a", sheet: "#f2efe8", pillow: "#f6f3ec", pillow2: "#f6f3ec", spread: "#ffffff", throw: "#a8322e", cloth: "waffle_pique_cotton" },
  e86: { head: "metal", frame: "#f2eee8", headCol: "#f4f0ea", sheet: "#f8e8ee", pillow: "#ff9ac4", pillow2: "#fbf4f4", spread: "#ffffff", throw: "#2ab4b0", cloth: "waffle_pique_cotton" },
  e01: { head: "panel", frame: "#c99a64", headCol: "#c99a64", sheet: "#e8eef6", pillow: "#f2f4f8", pillow2: "#3a5a8a", spread: "#ffffff", throw: "#d8402a", cloth: "waffle_pique_cotton" },
  e17: { head: "uph", frame: "#b8b2ac", headCol: "#bdb6b0", sheet: "#f6f4f2", pillow: "#f8f6f4", pillow2: "#e8b4b0", spread: "#ffffff", throw: "#e0a8a8", cloth: "waffle_pique_cotton" },
  e26: { head: "slab", frame: "#2a2c34", headCol: "#5a6276", sheet: "#e9ecf2", pillow: "#f4f5f8", pillow2: "#ff8a3d", spread: "#ffffff", throw: "#ff8a3d", cloth: "waffle_pique_cotton" },
};

/** duvet along z (head = the folded edge at -z), drops at both sides (±x) and at the foot (+z), soft folds; a bump over the legs */
function duvetGeo(Wd: number, L: number, drop: number, legX: number, seed = 2) {
  const g = new THREE.PlaneGeometry(Wd + drop * 2.2, L + drop * 1.1, 48, 64);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const hw = Wd / 2, hl = L / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i) + drop * 0.55;
    // gentle folds + a long soft ridge where the legs are under it (from the sitter toward the foot)
    let y = 0.018 * Math.sin(x * 9 + seed) * Math.sin(z * 5 + seed * 2) + 0.012 * Math.sin(x * 17 + z * 4)
      + 0.06 * Math.exp(-((x - legX) ** 2) / 0.03) * Math.min(1, Math.max(0, (z + hl) / 0.3)) * Math.max(0, 1 - Math.max(0, z - (hl - 0.55)) / 0.5);
    if (x < -hw) { const d = -hw - x; x = -hw - 0.05 * Math.sin(Math.min(1, d / 0.08) * Math.PI / 2) - 0.01 * Math.sin(z * 19 + seed); y = Math.min(y, 0) - d; }
    if (x > hw) { const d = x - hw; x = hw + 0.05 * Math.sin(Math.min(1, d / 0.08) * Math.PI / 2) + 0.01 * Math.sin(z * 17 + seed); y = Math.min(y, 0) - d; }
    if (z > hl) { const d = z - hl; z = hl + 0.05 * Math.sin(Math.min(1, d / 0.08) * Math.PI / 2) + 0.01 * Math.sin(x * 19); y = Math.min(y, 0) - d; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
const pillowGeo = () => {
  const b = rbox(0.62, 0.13, 0.42, 0.06, 4);
  const p = b.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * (1 - 0.25 * (x / 0.31) ** 2 - 0.3 * (z / 0.21) ** 2)); }
  b.computeVertexNormals();
  return b;
};

const Headboard: React.FC<{ s: BedStyle }> = ({ s }) => {
  const cloth = useCloth("velour_velvet", s.headCol, 1.2, 1, { normalScale: 0.6 });
  const m = useMemo(() => ({ wood: std(s.headCol, 0.5), metal: std(s.headCol, 0.35, 0.2), brass: std("#d0a850", 0.25, 0.9), dark: std(s.frame, 0.6) }), [s]);
  const z = BED.z0 + 0.03, x0 = BED.x0 - 0.03, x1 = BED.x1 + 0.03, w = x1 - x0, xc = (x0 + x1) / 2;
  const gu = useMemo(() => ({ uph: rbox(w, 0.62, 0.08, 0.04, 4), slab: rbox(w + 0.04, 1.0, 0.08, 0.03, 3) }), [w]);
  if (s.head === "spindle") {
    return (
      <group>
        {[x0, x1].map((x, i) => (
          <group key={i}>
            <mesh material={m.wood} position={[x, 0.52, z]} castShadow><boxGeometry args={[0.055, 1.04, 0.055]} /></mesh>
            <mesh material={m.wood} position={[x, 1.07, z]} castShadow><sphereGeometry args={[0.04, 14, 10]} /></mesh>
          </group>
        ))}
        <mesh material={m.wood} position={[xc, 0.96, z]} castShadow><boxGeometry args={[w, 0.1, 0.04]} /></mesh>
        <mesh material={m.wood} position={[xc, 0.62, z]} castShadow><boxGeometry args={[w, 0.06, 0.04]} /></mesh>
        {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={m.wood} position={[x0 + (w * (i + 1)) / 10, 0.78, z]} castShadow><cylinderGeometry args={[0.012, 0.012, 0.28, 10]} /></mesh>)}
      </group>
    );
  }
  if (s.head === "metal") {
    const arch = new THREE.CatmullRomCurve3([new THREE.Vector3(x0, 0.95, z), new THREE.Vector3(xc - w * 0.25, 1.1, z), new THREE.Vector3(xc, 1.15, z), new THREE.Vector3(xc + w * 0.25, 1.1, z), new THREE.Vector3(x1, 0.95, z)]);
    return (
      <group>
        {[x0, x1].map((x, i) => (
          <group key={i}>
            <mesh material={m.metal} position={[x, 0.5, z]} castShadow><cylinderGeometry args={[0.022, 0.022, 1.0, 12]} /></mesh>
            <mesh material={m.brass} position={[x, 1.02, z]} castShadow><sphereGeometry args={[0.035, 14, 10]} /></mesh>
          </group>
        ))}
        <mesh material={m.metal} castShadow><tubeGeometry args={[arch, 40, 0.016, 8, false]} /></mesh>
        <mesh material={m.metal} position={[xc, 0.66, z]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.014, 0.014, w, 10]} /></mesh>
        {Array.from({ length: 7 }, (_, i) => { const x = x0 + (w * (i + 1)) / 8, top = 0.95 + 0.2 * Math.sin(((i + 1) / 8) * Math.PI); return <mesh key={i} material={m.metal} position={[x, (0.66 + top) / 2, z]} castShadow><cylinderGeometry args={[0.009, 0.009, top - 0.66, 8]} /></mesh>; })}
      </group>
    );
  }
  if (s.head === "panel") {
    return (
      <group>
        <mesh material={m.wood} position={[xc, 0.6, z]} castShadow receiveShadow><boxGeometry args={[w, 0.72, 0.04]} /></mesh>
        {/* the arched top: an upright half-disc flat against the panel (was lying flat and poking 0.5 m into the room) */}
        <mesh material={m.wood} position={[xc, 0.96, z]} rotation-x={-Math.PI / 2} scale={[1, 1, 0.5]} castShadow><cylinderGeometry args={[w / 2, w / 2, 0.04, 40, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
        {[x0, x1].map((x, i) => <mesh key={i} material={m.dark} position={[x, 0.5, z]} castShadow><boxGeometry args={[0.06, 1.0, 0.06]} /></mesh>)}
      </group>
    );
  }
  if (!cloth) return null;
  if (s.head === "uph") {
    return (
      <group>
        <mesh geometry={gu.uph} material={cloth} position={[xc, 0.86, z + 0.01]} castShadow receiveShadow />
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} material={m.dark} position={[x0 + 0.12 + (i % 6) * ((w - 0.24) / 5), 0.74 + Math.floor(i / 6) * 0.22, z + 0.052]}><sphereGeometry args={[0.008, 8, 6]} /></mesh>)}
        {[x0 + 0.05, x1 - 0.05].map((x, i) => <mesh key={i} material={m.dark} position={[x, 0.28, z]} castShadow><boxGeometry args={[0.04, 0.56, 0.04]} /></mesh>)}
      </group>
    );
  }
  return <mesh geometry={gu.slab} material={cloth} position={[xc, 0.6, z]} castShadow receiveShadow />;
};

/** the bed (era dressing). `legX` = where the sitter's legs make the duvet ridge (world x) */
export const EraBed: React.FC<{ era: Era7; legX?: number; foot?: boolean }> = ({ era, legX = -0.18, foot = true }) => {
  const s = BED_ERA[era];
  const spreadMap = spreadTex(era);
  const duvetC = useCloth(s.cloth ?? "waffle_pique_cotton", "#ffffff", 6, 6, { normalScale: era === "e62" ? 0.9 : 0.5 });
  const throwC = useCloth("waffle_pique_cotton", s.throw, 3, 2, { normalScale: 0.7 });
  const L = BED.z1 - BED.fold;
  const g = useMemo(() => ({
    base: rbox(BW, 0.3, BL, 0.02, 2), mattress: rbox(BW - 0.03, 0.24, BL - 0.04, 0.05, 3),
    duvet: duvetGeo(BW - 0.02, L, 0.3, legX - BED_XC), pillow: pillowGeo(), cuff: rbox(BW + 0.06, 0.05, 0.11, 0.024, 3), throw: rbox(BW + 0.1, 0.05, 0.4, 0.024, 3),
  }), [L, legX]);
  const m = useMemo(() => ({ frame: std(s.frame, 0.55), sheet: std(s.sheet, 0.85), pillow: std(s.pillow, 0.8), pillow2: std(s.pillow2, 0.8) }), [s]);
  const duvetM = useMemo(() => {
    if (!duvetC) return null;
    const d = duvetC.clone();
    const t = spreadMap.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); t.needsUpdate = true;
    d.map = t; d.color.set("#ffffff"); d.side = THREE.DoubleSide;
    // cloth: no sharp env reflections (the room env's bright window box made white "teardrops" on the dark duvets)
    d.roughness = 1; d.envMapIntensity = 0.12;
    return d;
  }, [duvetC, spreadMap]);
  if (!duvetM || !throwC) return null;
  const zc = BED.fold + L / 2;
  return (
    <group>
      <mesh geometry={g.base} material={m.frame} position={[BED_XC, 0.15, BZC]} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position={[BED_XC, 0.42, BZC]} castShadow receiveShadow />
      <Headboard s={s} />
      {/* lifted 3.4 cm: the folds dip up to 3 cm, and the white sheet must never poke through the dark duvets */}
      <mesh geometry={g.duvet} material={duvetM} position={[BED_XC, BED.top + 0.034, zc]} castShadow receiveShadow />
      {/* the turned-down cuff of the duvet just behind the sitter */}
      <mesh geometry={g.cuff} material={duvetM} position={[BED_XC, BED.top + 0.05, BED.fold + 0.03]} castShadow receiveShadow />
      {/* one pillow propped up against the headboard, one in front of it leaning back (the sitter leans on them); an accent cushion (1986 / 2017 / 2026) */}
      <mesh geometry={g.pillow} material={m.pillow} position={[BED_XC + 0.03, BED.top + 0.2, BED.z0 + 0.12]} rotation={[-1.0, 0.04, 0.02]} castShadow receiveShadow />
      <mesh geometry={g.pillow} material={m.pillow} position={[BED_XC - 0.04, BED.top + 0.1, BED.z0 + 0.24]} rotation={[-0.42, -0.05, -0.03]} scale={[0.95, 1, 0.9]} castShadow receiveShadow />
      {era === "e17" || era === "e26" || era === "e86" ? <mesh geometry={g.pillow} material={m.pillow2} position={[BED.x1 - 0.17, BED.top + 0.12, BED.z0 + 0.36]} rotation={[-0.75, -0.45, 0.12]} scale={[0.55, 1, 0.75]} castShadow receiveShadow /> : null}
      {/* a folded blanket / throw across the foot */}
      {foot ? <mesh geometry={g.throw} material={throwC} position={[BED_XC, BED.top + 0.06, BED.z1 - 0.28]} rotation-x={0.04} castShadow receiveShadow /> : null}
      {/* a low footboard for the wooden eras */}
      {s.head === "spindle" || s.head === "panel" ? (
        <group>
          {[BED.x0 - 0.03, BED.x1 + 0.03].map((x, i) => <mesh key={i} material={m.frame} position={[x, 0.33, BED.z1 + 0.02]} castShadow><boxGeometry args={[0.055, 0.66, 0.055]} /></mesh>)}
          <mesh material={m.frame} position={[BED_XC, 0.52, BED.z1 + 0.02]} castShadow><boxGeometry args={[BW + 0.06, 0.08, 0.04]} /></mesh>
        </group>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the nightstand
const NIGHT_ERA: Record<Era7, { body: string; knob: string; legs: boolean }> = {
  e62: { body: "#a8743e", knob: "#d8b46a", legs: true },
  e86: { body: "#f2eee8", knob: "#d0a850", legs: false },
  e01: { body: "#c99a64", knob: "#7a5a3a", legs: false },
  e17: { body: "#f4f2ee", knob: "#c8a46a", legs: true },
  e26: { body: "#4a3a2e", knob: "#1c1c20", legs: false },
};
export const Nightstand: React.FC<{ era: Era7 }> = ({ era }) => {
  const s = NIGHT_ERA[era];
  const m = useMemo(() => ({ b: std(s.body, 0.5), k: std(s.knob, 0.3, 0.7), d: std(new THREE.Color(s.body).multiplyScalar(0.92).getStyle(), 0.5) }), [s]);
  const g = useMemo(() => ({ top: rbox(NIGHT.w, 0.03, NIGHT.d, 0.008, 2) }), []);
  const [x, , z] = NIGHT.pos, legH = s.legs ? 0.16 : 0.02, bodyH = NIGHT.h - legH - 0.03;
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={g.top} material={m.b} position-y={NIGHT.h - 0.015} castShadow receiveShadow />
      <mesh material={m.b} position-y={legH + bodyH / 2} castShadow receiveShadow><boxGeometry args={[NIGHT.w - 0.03, bodyH, NIGHT.d - 0.03]} /></mesh>
      <mesh material={m.d} position={[0, legH + bodyH * 0.72, NIGHT.d / 2 - 0.012]} castShadow><boxGeometry args={[NIGHT.w - 0.08, bodyH * 0.38, 0.012]} /></mesh>
      <mesh material={m.k} position={[0, legH + bodyH * 0.72, NIGHT.d / 2 - 0.0]}><sphereGeometry args={[0.014, 10, 8]} /></mesh>
      {s.legs ? [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={i} material={m.b} position={[a * (NIGHT.w / 2 - 0.04), legH / 2, b * (NIGHT.d / 2 - 0.04)]} rotation={[b * 0.08, 0, -a * 0.08]} castShadow><cylinderGeometry args={[0.015, 0.009, legH, 8]} /></mesh>) : null}
    </group>
  );
};

// ---------------------------------------------------------------- lamps
/** 1962: a ceramic lamp with its shade knocked off: socket + a BARE pear bulb glowing hot; the shade lies tilted beside */
const BareBulbLamp: React.FC<{ on: number; heat: number }> = ({ on, heat }) => {
  const g = useMemo(() => ({
    base: new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.08, 0.012], [0.055, 0.032], [0.085, 0.095], [0.075, 0.158], [0.03, 0.19], [0.012, 0.2], [0.012, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 28),
    bulb: new THREE.LatheGeometry([[0, 0], [0.012, 0.0], [0.014, 0.012], [0.028, 0.035], [0.034, 0.055], [0.03, 0.075], [0.016, 0.088], [0, 0.092]].map(([r, y]) => new THREE.Vector2(r, y)), 24),
    shade: new THREE.CylinderGeometry(0.09, 0.15, 0.19, 28, 1, true),
    harp: new THREE.TorusGeometry(0.06, 0.004, 6, 24, Math.PI),
  }), []);
  const m = useMemo(() => ({
    base: std("#8ec4b0", 0.3), socket: std("#c9a25a", 0.3, 0.85),
    bulb: new THREE.MeshStandardMaterial({ color: "#fff6e0", emissive: "#ffd08a", emissiveIntensity: (5 + 5 * heat) * on, roughness: 0.2 }),
    shadeOut: std("#f2e8d0", 0.9, 0, { side: THREE.FrontSide }), shadeIn: std("#e8d8b8", 0.9, 0, { side: THREE.BackSide }),
  }), [on, heat]);
  const sy = 0.22;     // short base: the bare bulb sits at the height of the kid's outstretched hand (BULB.e62)
  return (
    <group position={LAMP_POS}>
      <mesh geometry={g.base} material={m.base} castShadow receiveShadow />
      <mesh material={m.socket} position-y={sy + 0.015} castShadow><cylinderGeometry args={[0.017, 0.015, 0.035, 14]} /></mesh>
      <mesh geometry={g.harp} material={m.socket} position-y={sy + 0.02} rotation-y={0.4} castShadow />
      <NoInk><mesh geometry={g.bulb} material={m.bulb} position-y={sy + 0.03} /></NoInk>
      {/* the shade knocked off: lying on its side on the nightstand, toward the wall */}
      <group position={[-0.13, 0.085, -0.06]} rotation={[0.2, 0.5, 1.35]}>
        <mesh geometry={g.shade} material={m.shadeOut} castShadow receiveShadow />
        <mesh geometry={g.shade} material={m.shadeIn} scale={0.99} />
      </group>
      {on > 0 ? <pointLight position={[0, sy + 0.07, 0.02]} color="#ffbe78" intensity={(1.6 + 0.8 * heat) * on} distance={0} decay={1.8} /> : null}
    </group>
  );
};
/** 2001: a lava-ish lamp (gold cone base, a glowing orange glass with wax blobs that drift with `t`) */
const LavaLamp: React.FC<{ on: number; t: number }> = ({ on, t }) => {
  const g = useMemo(() => ({ base: new THREE.CylinderGeometry(0.035, 0.07, 0.12, 24), glass: new THREE.CylinderGeometry(0.03, 0.055, 0.24, 24), cap: new THREE.CylinderGeometry(0.018, 0.032, 0.05, 20), blob: new THREE.SphereGeometry(1, 16, 12) }), []);
  const m = useMemo(() => ({ gold: std("#c9a24a", 0.3, 0.85), glass: new THREE.MeshStandardMaterial({ color: "#ff9a3a", emissive: "#ff7a2a", emissiveIntensity: 1.6 * on, roughness: 0.15, transparent: true, opacity: 0.85 }), wax: glow("#ff3a6a", 2.2 * on) }), [on]);
  const blobs: [number, number, number][] = [[0.0, 0.05, 0.022], [0.01, 0.13, 0.016], [-0.008, 0.19, 0.012]];
  return (
    <group position={LAMP_POS}>
      <mesh geometry={g.base} material={m.gold} position-y={0.06} castShadow />
      <NoInk><mesh geometry={g.glass} material={m.glass} position-y={0.24} /></NoInk>
      <NoInk>{blobs.map(([x, y, r], i) => <mesh key={i} geometry={g.blob} material={m.wax} position={[x, 0.12 + y + 0.015 * Math.sin(t * 0.05 + i * 2), 0]} scale={[r, r * 1.3, r]} />)}</NoInk>
      <mesh geometry={g.cap} material={m.gold} position-y={0.385} castShadow />
      {on > 0 ? <pointLight position={[0, 0.25, 0.05]} color="#ff9a5a" intensity={1.1 * on} distance={0} decay={1.9} /> : null}
    </group>
  );
};
/** 2026: a slim LED arc lamp (a thin black pole curving over toward the bed, a glowing bar under its head) */
const ArcLamp: React.FC<{ on: number }> = ({ on }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-0.04, 0.01, -0.04), new THREE.Vector3(-0.04, 0.3, -0.04), new THREE.Vector3(-0.02, 0.47, 0.0), new THREE.Vector3(0.02, 0.47, 0.06)]), []);
  const m = useMemo(() => ({ b: std("#1c1d22", 0.3, 0.5), bar: glow("#ffd8a8", 4 * on) }), [on]);
  const tip = BULB.e26;
  return (
    <group>
      <group position={LAMP_POS}>
        <mesh material={m.b} position={[-0.04, 0.008, -0.04]} castShadow><cylinderGeometry args={[0.065, 0.07, 0.016, 28]} /></mesh>
        <mesh material={m.b} castShadow><tubeGeometry args={[curve, 30, 0.007, 8, false]} /></mesh>
        <mesh material={m.b} position={[0.02, 0.47, 0.08]} rotation-x={0.25} castShadow><boxGeometry args={[0.07, 0.02, 0.12]} /></mesh>
        <NoInk><mesh material={m.bar} position={[0.02, 0.457, 0.08]} rotation-x={0.25}><boxGeometry args={[0.05, 0.004, 0.1]} /></mesh></NoInk>
      </group>
      {on > 0 ? <pointLight position={[tip[0], tip[1] - 0.06, tip[2]]} color="#ffc98a" intensity={1.0 * on} distance={0} decay={1.9} /> : null}
    </group>
  );
};

/** the bedside lamp of the era. `heat` (1962): the bare bulb glows hotter (b2) */
export const BedLamp: React.FC<{ era: Era7; on?: number; heat?: number; t?: number }> = ({ era, on = 1, heat = 0, t = 0 }) => {
  if (era === "e62") return <BareBulbLamp on={on} heat={heat} />;
  if (era === "e86") return <TableLamp pos={LAMP_POS} on={on} base="#c9a24a" shade="#f6ece0" h={0.62} light={0.75} color="#ffbe7a" />;
  if (era === "e01") return <LavaLamp on={on} t={t} />;
  if (era === "e17") return <TableLamp pos={LAMP_POS} on={on} base="#f2f0ec" shade="#fbf8f4" h={0.55} light={0.65} color="#ffc890" />;
  return <ArcLamp on={on} />;
};
export type { BedStyle };
export const bulbPos = (era: Era7): V3 => BULB[era];
