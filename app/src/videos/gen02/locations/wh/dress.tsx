// Per-world dressing of the White House: 1970s sedans and a wagon (boomer), neon tubes + synthwave sun + grid lawn +
// palms (Gen X), pastel planters everywhere (millennial), ring lights, neon signs, uplights and string lights (Gen Z).
// All built in code; drawn bits (wood-grain decal, the striped sun, the grid) go through the brush kit.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useGLB } from "../../../../engine/assets";
import { useStage } from "../../../../engine/context";
import { BR, paintTex, prism, lathe, std, glow, instanced, mtx, rng, hash, NOINK_L, NoInk, V3, Pt } from "./kit";
import { WHL, bayX } from "./layout";
import { leafTex, treeVariant } from "./grounds";

// =============================================================== 1970s cars (boomer)
const woodDecal = () => paintTex("wh-wagon-wood", 512, 96, (g) => {
  g.fillStyle = "#8a5a32"; g.fillRect(0, 0, 512, 96);
  const r = BR.rng(12);
  for (let i = 0; i < 30; i++) { const y = r() * 96; BR.stroke(g, [[0, y], [170, y + (r() - 0.5) * 6], [340, y + (r() - 0.5) * 6], [512, y]], { w: 2 + r() * 3, color: r() < 0.5 ? "#6e4424" : "#a4703f", seed: i, taper: [0.1, 0.1] }); }
  BR.outline(g, [[4, 4], [508, 4], [508, 92], [4, 92]], { w: 7, color: "#e9dcc0", seed: 3, k: 0.1 });
});
export type CarKind = "sedan" | "wagon";
export type CarProps = { pos: V3; rotY?: number; color: string; roof?: string; kind?: CarKind; scale?: number };
/** a generic 1970s full-size car (no make, no badges): long boxy body, glass house, vinyl roof, chrome bumpers,
 *  whitewall tyres. Local x = length (front +x), ground at y = 0. */
export const Car70s: React.FC<CarProps> = ({ pos, rotY = 0, color, roof, kind = "sedan", scale = 1 }) => {
  const g = useMemo(() => {
    const L = kind === "wagon" ? 5.5 : 5.6;
    const cab: Pt[] = kind === "wagon" ? [[-2.62, 0], [0.95, 0], [0.38, 0.55], [-2.58, 0.57]] : [[-1.6, 0], [0.95, 0], [0.38, 0.54], [-1.2, 0.54]];
    const roofLen = kind === "wagon" ? 2.92 : 1.56, roofX = kind === "wagon" ? -1.1 : -0.41;
    return {
      L,
      body: new RoundedBoxGeometry(L, 0.62, 1.98, 3, 0.1),
      cabin: prism(cab, 1.74, 1),
      roof: new RoundedBoxGeometry(roofLen, 0.07, 1.78, 2, 0.03),
      roofX,
      bumper: new RoundedBoxGeometry(0.2, 0.2, 2.06, 2, 0.06),
      grille: new THREE.BoxGeometry(0.04, 0.3, 1.2),
      lamp: new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16).rotateZ(Math.PI / 2),
      tail: new THREE.BoxGeometry(0.04, 0.16, 0.42),
      tyre: new THREE.CylinderGeometry(0.36, 0.36, 0.26, 20).rotateX(Math.PI / 2),
      ww: new THREE.TorusGeometry(0.25, 0.055, 6, 20),
      hub: new THREE.CylinderGeometry(0.15, 0.15, 0.02, 16).rotateX(Math.PI / 2),
      pillar: new THREE.BoxGeometry(0.1, 0.56, 1.76),
      wood: new THREE.PlaneGeometry(4.2, 0.36),
    };
  }, [kind]);
  const m = useMemo(() => ({
    paint: std(color, 0.32, 0.25, { envMapIntensity: 0.9 }),
    roof: std(roof ?? color, roof ? 0.7 : 0.32, roof ? 0 : 0.25),
    glass: std("#2a3440", 0.06, 0.6, { envMapIntensity: 1.2 }),
    chrome: std("#e2e4e8", 0.12, 1),
    black: std("#141416", 0.6),
    rubber: std("#1b1b1c", 0.85),
    white: std("#efece4", 0.6),
    lens: std("#fff8e4", 0.2, 0, { emissive: "#fff3d0", emissiveIntensity: 0.2 }),
    red: std("#a3141c", 0.3, 0, { emissive: "#6a0a0c", emissiveIntensity: 0.3 }),
    wood: new THREE.MeshStandardMaterial({ map: woodDecal(), roughness: 0.55 }),
  }), [color, roof]);
  const L = g.L, fx = L / 2, wy = 0.36;
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      <mesh geometry={g.body} material={m.paint} position-y={0.68} castShadow receiveShadow />
      <mesh geometry={g.cabin} material={m.glass} position={[0, 0.99, 0.87]} castShadow />
      <mesh geometry={g.roof} material={m.roof} position={[g.roofX, 1.555, 0]} castShadow />
      {kind === "wagon" ? [-1.0, 0.0].map((x) => <mesh key={x} geometry={g.pillar} material={m.paint} position={[x, 1.27, 0]} scale={[0.6, 1, 1]} />) : <mesh geometry={g.pillar} material={m.paint} position={[-0.32, 1.27, 0]} scale={[0.7, 1, 1]} />}
      {[-1, 1].map((s) => <mesh key={s} geometry={g.bumper} material={m.chrome} position={[s * (fx + 0.04), 0.5, 0]} castShadow />)}
      <mesh geometry={g.grille} material={m.black} position={[fx + 0.005, 0.78, 0]} />
      {[-1, 1].map((s) => <group key={s}>
        <mesh geometry={g.lamp} material={m.lens} position={[fx + 0.01, 0.8, s * 0.76]} />
        <mesh geometry={g.lamp} material={m.chrome} position={[fx - 0.005, 0.8, s * 0.76]} scale={[1, 1.25, 1.25]} />
        <mesh geometry={g.tail} material={m.red} position={[-fx - 0.005, 0.8, s * 0.72]} />
      </group>)}
      {kind === "wagon" ? [-1, 1].map((s) => <mesh key={s} geometry={g.wood} material={m.wood} position={[-0.35, 0.72, s * 1.0]} rotation-y={s > 0 ? 0 : Math.PI} />) : null}
      {[[fx - 1.0, 1], [fx - 1.0, -1], [-fx + 1.05, 1], [-fx + 1.05, -1]].map(([x, s], i) => (
        <group key={i} position={[x, wy, s * 0.88]}>
          <mesh geometry={g.tyre} material={m.rubber} castShadow />
          <mesh geometry={g.ww} material={m.white} position-z={s * 0.131} />
          <mesh geometry={g.hub} material={m.chrome} position-z={s * 0.135} />
        </group>
      ))}
    </group>
  );
};
/** the boomer world's three cars on the drive (positions on the horseshoe in front of the portico) */
export const BOOMER_CARS: CarProps[] = [
  { pos: [-6.3, 0, 17.6], rotY: 0.1, color: "#7a4a26", roof: "#e8dfc8", kind: "sedan" },
  { pos: [6.1, 0, 17.4], rotY: -0.08, color: "#c69a2c", kind: "wagon" },
  { pos: [-21.6, 0, 31], rotY: 1.75, color: "#4d5e3a", roof: "#2a2622", kind: "sedan" },
];

// =============================================================== neon
/** glowing tube along a curve (never outlined, blooms) */
export const NeonTube: React.FC<{ pts: V3[]; color: string; r?: number; intensity?: number; closed?: boolean; curve?: "smooth" | "straight" }> = ({ pts, color, r = 0.07, intensity = 4, closed = false, curve = "straight" }) => {
  const geo = useMemo(() => {
    const vs = pts.map((p) => new THREE.Vector3(...p));
    let path: THREE.Curve<THREE.Vector3>;
    if (curve === "smooth") path = new THREE.CatmullRomCurve3(vs, closed, "centripetal");
    else { const cp = new THREE.CurvePath<THREE.Vector3>(); for (let i = 0; i < vs.length - 1 + (closed ? 1 : 0); i++) cp.add(new THREE.LineCurve3(vs[i], vs[(i + 1) % vs.length])); path = cp; }
    return new THREE.TubeGeometry(path, Math.max(8, pts.length * (curve === "smooth" ? 10 : 2)), r, 8, closed && curve === "smooth");
  }, [JSON.stringify(pts), r, closed, curve]); // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => glow(color, intensity), [color, intensity]);
  return <mesh geometry={geo} material={mat} layers={NOINK_L} />;
};

/** neon outline of the facade: cornice line, pediment rakes, base line, corner verticals */
export const FacadeNeon: React.FC<{ top: string; base: string; intensity?: number }> = ({ top, base, intensity = 4.5 }) => {
  const W = WHL.W2 + 0.75, PZ = WHL.porticoZ + 0.45, A = WHL.pedApex + 0.35, C = WHL.cornice + 0.05;
  return (
    <group>
      <NeonTube pts={[[-W, C, 0.75], [-WHL.porticoW2 - 0.5, C, 0.75]]} color={top} intensity={intensity} />
      <NeonTube pts={[[WHL.porticoW2 + 0.5, C, 0.75], [W, C, 0.75]]} color={top} intensity={intensity} />
      <NeonTube pts={[[-WHL.porticoW2 - 0.5, C, PZ], [0, A, PZ], [WHL.porticoW2 + 0.5, C, PZ], [-WHL.porticoW2 - 0.5, C, PZ]]} color={top} intensity={intensity} />
      <NeonTube pts={[[-W, 1.25, 0.4], [-WHL.porticoW2 - 0.3, 1.25, 0.4]]} color={base} intensity={intensity} />
      <NeonTube pts={[[WHL.porticoW2 + 0.3, 1.25, 0.4], [W, 1.25, 0.4]]} color={base} intensity={intensity} />
      <NeonTube pts={[[-W, 1.25, 0.4], [-W, C, 0.75]]} color={base} intensity={intensity} />
      <NeonTube pts={[[W, 1.25, 0.4], [W, C, 0.75]]} color={base} intensity={intensity} />
      <NeonTube pts={[[-WHL.porticoW2 - 0.3, 1.1, WHL.porticoZ + 0.1], [WHL.porticoW2 + 0.3, 1.1, WHL.porticoZ + 0.1]]} color={base} intensity={intensity} />
    </group>
  );
};

// =============================================================== synthwave sun + grid (Gen X)
const synthSunTex = () => paintTex("wh-synth-sun", 1024, 1024, (g) => {
  g.clearRect(0, 0, 1024, 1024);
  const bands = ["#fff07a", "#ffd25a", "#ffab4a", "#ff8048", "#ff5a62", "#ff3f86", "#e8329c"];
  const R = 470, cx = 512, cy = 512;
  const circ: Pt[] = Array.from({ length: 140 }, (_, i) => { const a = (i / 140) * Math.PI * 2; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
  g.save();
  BR.fill(g, BR.wobble(circ, 2, 5, true), "rgba(0,0,0,0)");
  g.beginPath(); circ.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  bands.forEach((c, i) => BR.fill(g, BR.wobble([[0, cy - R + (i * 2 * R) / bands.length - 4], [1024, cy - R + (i * 2 * R) / bands.length - 4], [1024, cy - R + ((i + 1) * 2 * R) / bands.length + 4], [0, cy - R + ((i + 1) * 2 * R) / bands.length + 4]], 1.5, i + 10, true), c));
  // horizontal cuts in the lower half, thicker toward the bottom
  g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 7; k++) { const y = cy + 40 + k * 58 + k * k * 2, h = 8 + k * 6; BR.fill(g, BR.wobble([[0, y], [1024, y], [1024, y + h], [0, y + h]], 1.2, 40 + k, true), "#000"); }
  g.restore();
});
/** the striped sun, locked to the sky: always `dist` m from the lens toward -z, `elev` degrees above the horizon,
 *  `radius` degrees of angular radius (so the full frame and the hook strip can each place it behind the house) */
export const SynthSun: React.FC<{ elev?: number; radius?: number; gain?: number; dist?: number }> = ({ elev = 15, radius = 11, gain = 1.35, dist = 800 }) => {
  const { cam } = useStage();
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: synthSunTex(), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(gain, gain, gain) }), [gain]);
  const e = (elev * Math.PI) / 180, size = 2 * dist * Math.tan((radius * Math.PI) / 180) * (1024 / 940);
  const pos: V3 = [cam.pos[0], cam.pos[1] + Math.sin(e) * dist, cam.pos[2] - Math.cos(e) * dist];
  return <mesh material={mat} position={pos} rotation-x={e * 0.0} renderOrder={-9} layers={NOINK_L}><planeGeometry args={[size, size]} /></mesh>;
};
const gridTex = (color: string) => {
  const t = paintTex(`wh-grid-${color}`, 256, 256, (g) => {
    g.fillStyle = "#000000"; g.fillRect(0, 0, 256, 256);
    BR.stroke(g, [[2, -4], [3, 128], [2, 260]], { w: 7, color, seed: 1, taper: [0, 0] });
    BR.stroke(g, [[-4, 2], [128, 3], [260, 2]], { w: 7, color, seed: 2, taper: [0, 0] });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
/** additive glowing grid over the lawn (cells of `cell` m) */
export const NeonGrid: React.FC<{ color?: string; cell?: number; size?: [number, number]; center?: V3; intensity?: number }> = ({ color = "#ff4fd8", cell = 6, size = [240, 170], center = [0, 0.05, 95], intensity = 1.4 }) => {
  const mat = useMemo(() => {
    const t = gridTex(color).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size[0] / cell, size[1] / cell); t.needsUpdate = true;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(intensity, intensity, intensity), polygonOffset: true, polygonOffsetFactor: -2 });
  }, [color, cell, size[0], size[1], intensity]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh material={mat} position={center} rotation-x={-Math.PI / 2} layers={NOINK_L} renderOrder={3}><planeGeometry args={size} /></mesh>;
};

// =============================================================== planters (millennial)
const POT_COLS = ["#f2c4c0", "#c9dcc4", "#f4e2c4", "#d9cbe8", "#c98a64", "#e8d6cf", "#bcd6d9"];
type PlantSpot = { pos: V3; s: number; kind: 0 | 1 | 2; pot: number };
/** where the planters go: along the drive near the portico, on the steps and deck, around the fountain, on the
 *  balustrade pedestals, window boxes, the lawn edge */
export function plantSpots(seed = 9): PlantSpot[] {
  const r = rng(seed), out: PlantSpot[] = [];
  const add = (x: number, y: number, z: number, s: number, kind?: 0 | 1 | 2) => out.push({ pos: [x, y, z], s, kind: kind ?? (Math.floor(r() * 3) as 0 | 1 | 2), pot: Math.floor(r() * POT_COLS.length) });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) add(s * (7.6 - k * 0.0), 0, 13.2 + k * 0.0 + k * 0.9, 0.9 + r() * 0.3);
    for (let k = 0; k < 9; k++) add(s * (11 + k * 2.2), 0, 19.6 + k * 0.9 + r() * 0.3, 0.8 + r() * 0.5);
    for (let k = 0; k < 6; k++) add(s * (13 + k * 2.6), 0, 11.5 + r() * 0.6, 0.9 + r() * 0.4, 1);
    for (const z of [3.0, 5.0, 8.4]) add(s * 4.2, WHL.plinth, z, 1.0, 1);
    for (let j = 0; j < 4; j++) add(s * (6.4 - j * 0.9), 0.25 * (3 - j) + 0.02, WHL.porticoZ + 0.2 + 0.42 * j, 0.55, 2);
  }
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; add(WHL.fountain[0] + Math.cos(a) * 8.4, 0, WHL.fountain[2] + Math.sin(a) * 8.4, 0.9 + 0.3 * r()); }
  for (let i = 0; i <= WHL.bays; i++) { const x = (i - WHL.bays / 2) * WHL.bay; add(Math.max(-WHL.W2 + 0.3, Math.min(WHL.W2 - 0.3, x)), WHL.balTop + 0.02, -0.15, 0.5, 2); }
  for (let k = 0; k < 30; k++) { const sd = r() < 0.5 ? -1 : 1; add(sd * (15 + r() * 22), 0, 26 + r() * 120, 1.0 + r() * 0.6); }
  return out;
}
export const Planters: React.FC<{ spots?: PlantSpot[]; leaf?: string; boxes?: boolean; hanging?: boolean; trees?: boolean }> = ({ spots, leaf = "#6fa35a", boxes = true, hanging = true, trees = true }) => {
  const objs = useMemo(() => {
    const S = spots ?? plantSpots();
    const pot = lathe([[0, 0], [0.32, 0], [0.36, 0.05], [0.46, 0.62], [0.5, 0.64], [0.5, 0.7], [0.42, 0.7], [0.4, 0.62], [0, 0.62]], 18);
    const potM = std("#ffffff", 0.7);
    const lm = new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.85 });
    const bush = treeVariant(51, { h: 0.0, spread: 0.6, blobs: 6 }).canopy.clone().translate(0, 0.25, 0);
    const tall = treeVariant(73, { h: 1.2, spread: 0.55, blobs: 5, narrow: 1.6 });
    const grass = (() => { const parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) { const c = new THREE.ConeGeometry(0.05, 0.9, 4); c.rotateZ(((i % 3) - 1) * 0.35); c.rotateY(i * 0.7); c.translate(Math.sin(i) * 0.12, 1.05, Math.cos(i) * 0.12); c.deleteAttribute("uv"); parts.push(c); } const m = mergeGeometries(parts)!; m.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(m.attributes.position.count * 2), 2)); return m; })();
    const potM_: THREE.Matrix4[] = [], potC: THREE.Color[] = [], b0: THREE.Matrix4[] = [], b0c: THREE.Color[] = [], b1: THREE.Matrix4[] = [], b1c: THREE.Color[] = [], b2: THREE.Matrix4[] = [], b2c: THREE.Color[] = [], tr: THREE.Matrix4[] = [];
    S.forEach((p, i) => {
      const yaw = hash(i, 4) * 6.28, s = p.s;
      potM_.push(mtx(p.pos, yaw, s)); potC.push(new THREE.Color(POT_COLS[p.pot]));
      const lc = new THREE.Color(leaf).multiplyScalar(0.8 + 0.4 * hash(i, 7));
      const top: V3 = [p.pos[0], p.pos[1] + 0.62 * s, p.pos[2]];
      if (p.kind === 0) { b0.push(mtx(top, yaw, s * 1.1)); b0c.push(lc); }
      else if (p.kind === 1) { b1.push(mtx([top[0], top[1] - 0.3 * s, top[2]], yaw, s * 0.9)); b1c.push(lc); tr.push(mtx([top[0], top[1] - 0.3 * s, top[2]], yaw, s * 0.9)); }
      else { b2.push(mtx([top[0], top[1] - 0.62 * s, top[2]], yaw, s)); b2c.push(lc.clone().multiplyScalar(0.9)); }
    });
    const out: THREE.Object3D[] = [
      instanced(pot, potM, potM_, potC),
      instanced(bush, lm, b0, b0c),
      instanced(tall.canopy, lm, b1, b1c),
      instanced(tall.trunk, std("#6b5444", 0.9), tr),
      instanced(grass, std("#ffffff", 0.8), b2, b2c),
    ];
    if (boxes) {
      // window boxes under every state-floor window, spilling plants
      const box = new RoundedBoxGeometry(1.9, 0.36, 0.42, 2, 0.05), wb: THREE.Matrix4[] = [], wc: THREE.Color[] = [], fl: THREE.Matrix4[] = [], fc: THREE.Color[] = [];
      for (let i = 0; i < WHL.bays; i++) {
        if (i === 5) continue;
        const x = bayX(i);
        wb.push(mtx([x, 1.72, 0.42])); wc.push(new THREE.Color(POT_COLS[(i * 3) % POT_COLS.length]));
        for (let k = 0; k < 3; k++) { fl.push(mtx([x - 0.6 + k * 0.6, 1.98, 0.44], hash(i, k) * 6, [0.62, 0.42, 0.42])); fc.push(new THREE.Color(leaf).multiplyScalar(0.85 + 0.3 * hash(k, i))); }
        wb.push(mtx([x, 6.6, 0.4], 0, [1, 0.8, 0.9])); wc.push(new THREE.Color(POT_COLS[(i * 5 + 2) % POT_COLS.length]));
        for (let k = 0; k < 3; k++) { fl.push(mtx([x - 0.6 + k * 0.6, 6.82, 0.42], hash(i, k + 5) * 6, [0.55, 0.38, 0.4])); fc.push(new THREE.Color(leaf).multiplyScalar(0.8 + 0.3 * hash(k + 2, i))); }
      }
      out.push(instanced(box, potM, wb, wc), instanced(bush, lm, fl, fc));
    }
    if (hanging) {
      // macrame hangers between the front columns: a pot on three cords, trailing leaves
      const cords: THREE.Matrix4[] = [], hp: THREE.Matrix4[] = [], hc: THREE.Color[] = [], hl: THREE.Matrix4[] = [], hlc: THREE.Color[] = [];
      const xs = [-8.4, -4.2, 0, 4.2, 8.4].filter((x) => x !== 0);
      xs.forEach((x, i) => {
        const y = 7.4 + (i % 2) * 0.6, z = WHL.colZ;
        cords.push(mtx([x, (10.6 + y + 0.6) / 2, z], 0, [1, 10.6 - y - 0.6, 1]));
        hp.push(mtx([x, y, z], 0, 0.75)); hc.push(new THREE.Color(POT_COLS[(i + 2) % POT_COLS.length]));
        hl.push(mtx([x, y + 0.1, z], i, [0.9, 1.6, 0.9])); hlc.push(new THREE.Color(leaf).multiplyScalar(0.9));
      });
      out.push(instanced(new THREE.CylinderGeometry(0.02, 0.02, 1, 4), std("#e9dcc2", 0.9), cords, undefined, { cast: false }), instanced(pot, potM, hp, hc), instanced(bush.clone().translate(0, -0.55, 0), lm, hl, hlc));
    }
    return out;
  }, [spots, leaf, boxes, hanging]);
  return (
    <group>
      {objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {trees ? <PottedTrees /> : null}
    </group>
  );
};
/** a few photoreal potted trees (CC0 potted_plant_01, 35k tris) by the portico steps */
const PottedTrees: React.FC = () => {
  const a = useGLB("models/potted_tree/potted_tree.glb"), b = useGLB("models/potted_tree/potted_tree.glb");
  const c = useGLB("models/potted_plant_04/potted_plant_04.glb");
  return (
    <group>
      {a ? <primitive object={a} position={[-8.9, 0, 14.6]} scale={2.1} /> : null}
      {b ? <primitive object={b} position={[8.9, 0, 14.6]} scale={2.1} rotation-y={1.4} /> : null}
      {c ? <primitive object={c} position={[1.6, WHL.plinth, 9.6]} scale={3.2} /> : null}
    </group>
  );
};

// =============================================================== Gen Z: ring lights, neon signs, uplights, string lights
export const BigRingLight: React.FC<{ pos: V3; rotY?: number; R?: number; h?: number; color?: string; on?: number; light?: boolean }> = ({ pos, rotY = 0, R = 0.55, h = 2.2, color = "#fff0f6", on = 1, light = false }) => {
  const g = useMemo(() => ({
    ring: new THREE.TorusGeometry(R, 0.05, 10, 64),
    band: new THREE.TorusGeometry(R + 0.03, 0.035, 8, 64),
    pole: new THREE.CylinderGeometry(0.025, 0.03, 1, 8),
    leg: new THREE.CylinderGeometry(0.018, 0.018, 1, 6),
  }), [R]);
  const m = useMemo(() => ({ ring: glow(color, 5.5 * on), dark: std("#222028", 0.4, 0.4) }), [color, on]);
  const hub = 0.75, legR = 0.5, top = h - R - 0.05;
  return (
    <group position={pos} rotation-y={rotY}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4, fx = Math.cos(a) * legR, fz = Math.sin(a) * legR;
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-fx, hub, -fz).normalize());
        return <mesh key={i} geometry={g.leg} material={m.dark} position={[fx / 2, hub / 2, fz / 2]} quaternion={q} scale={[1, Math.hypot(legR, hub), 1]} castShadow />;
      })}
      <mesh geometry={g.pole} material={m.dark} position-y={(hub + top) / 2} scale={[1, top - hub, 1]} castShadow />
      <group position-y={h}>
        <mesh geometry={g.ring} material={m.ring} layers={NOINK_L} />
        <mesh geometry={g.band} material={m.dark} position-z={-0.04} />
      </group>
      {light && on > 0 ? <pointLight color={color} intensity={30 * on} distance={9} decay={2} position={[0, h, 0.3]} /> : null}
    </group>
  );
};
const heartPts = (cx: number, cy: number, s: number): V3[] => Array.from({ length: 40 }, (_, i) => {
  const t = (i / 40) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [cx + (x / 17) * s, cy + (y / 17) * s, 0] as V3;
});
const starPts = (cx: number, cy: number, s: number): V3[] => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.42 : 1; return [cx + Math.cos(a) * s * k, cy + Math.sin(a) * s * k, 0] as V3; });
const boltPts = (cx: number, cy: number, s: number): V3[] => ([[0.15, 1], [-0.45, 0.02], [0.02, 0.06], [-0.18, -1], [0.45, 0.12], [-0.02, 0.08], [0.15, 1]] as [number, number][]).map(([x, y]) => [cx + x * s, cy + y * s, 0] as V3);
/** a neon sign on a thin stand: heart / star / bolt */
export const NeonSign: React.FC<{ pos: V3; rotY?: number; shape: "heart" | "star" | "bolt"; color: string; size?: number; h?: number }> = ({ pos, rotY = 0, shape, color, size = 1.2, h = 1.6 }) => {
  const pts = shape === "heart" ? heartPts(0, h, size) : shape === "star" ? starPts(0, h, size) : boltPts(0, h, size);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={std("#202026", 0.5, 0.5)} position-y={(h - size * 0.9) / 2}><cylinderGeometry args={[0.03, 0.04, h - size * 0.9, 6]} /></mesh>
      <NeonTube pts={pts} color={color} r={0.06} intensity={5} closed curve={shape === "heart" ? "smooth" : "straight"} />
      <pointLight color={color} intensity={14} distance={7} decay={2} position={[0, h, 0.4]} />
    </group>
  );
};
/** coloured wash lights from the lawn onto the facade (no shadows) */
export const Uplights: React.FC<{ colors: string[]; intensity?: number }> = ({ colors, intensity = 900 }) => {
  const lights = useMemo(() => colors.map((c, i) => {
    const n = colors.length, x = (i - (n - 1) / 2) * (40 / Math.max(1, n - 1));
    const l = new THREE.SpotLight(c, intensity, 70, 0.62, 0.6, 2);
    l.position.set(x * 0.9, 0.4, 16); l.target.position.set(x, 9, -1);
    l.castShadow = false;
    return l;
  }), [colors.join(), intensity]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{lights.map((l, i) => <group key={i}><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></group>)}</group>;
};
/** sagging strings of bulbs between the front columns and out to the lawn */
export const StringLights: React.FC<{ color?: string; t?: number }> = ({ color = "#ffd6f0", t = 0 }) => {
  const objs = useMemo(() => {
    const spans: [V3, V3][] = [];
    const cz = WHL.colZ + 0.6, y = 9.6;
    for (let i = 0; i < WHL.colX.length - 1; i++) spans.push([[WHL.colX[i], y, cz], [WHL.colX[i + 1], y, cz]]);
    for (const s of [-1, 1]) spans.push([[s * 6.3, y, cz], [s * 16, 3.2, 30]], [[s * 2.1, y, cz], [s * 4, 3.2, 34]]);
    const bulbs: THREE.Matrix4[] = [], wire: THREE.Vector3[][] = [];
    for (const [a, b] of spans) {
      const n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.9)), pts: THREE.Vector3[] = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n, sag = Math.sin(Math.PI * u) * 0.9;
        const p = new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag, a[2] + (b[2] - a[2]) * u);
        pts.push(p); if (k > 0 && k < n) bulbs.push(mtx([p.x, p.y - 0.08, p.z]));
      }
      wire.push(pts);
    }
    const wm = std("#1a1a1a", 0.6);
    const wires = wire.map((pts) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.015, 4), wm));
    const bulbM = glow(color, 4.5);
    return { wires, bulbs: instanced(new THREE.SphereGeometry(0.07, 8, 6), bulbM, bulbs, undefined, { cast: false, noink: true }), bulbM };
  }, [color]);
  objs.bulbM.emissiveIntensity = 4.0 + 0.8 * Math.sin(t * 0.3);
  return <group>{objs.wires.map((w, i) => <primitive key={i} object={w} dispose={null} />)}<primitive object={objs.bulbs} dispose={null} /></group>;
};

export { NoInk };
