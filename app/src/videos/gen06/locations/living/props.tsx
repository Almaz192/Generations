// Video 06 living room, small story props (agent A): the letter to Santa on the coffee table, an opened gift box
// (hollow, lid off, tissue inside; optionally the potato-face sitting in it), torn wrapping-paper scraps + a loose bow.
// Everything sits 2-4 mm proud of what it rests on (owner: no coplanar / z-fighting surfaces).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import type { Era6 } from "../../eras";
import { santaLetter, wrapPaper, tex6 } from "./draw";
import { B } from "../../../gen01/locations/genz/draw";
import { PotatoFace } from "./fireplace";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** the letter lying on a table top (pos = table-top point under its centre). rotY = PI turns it to a kid sitting on
 *  the far (-z) side facing +z (paper rule: its top edge away from the writer). 0.19 x 0.27 m */
export const LETTER_SIZE: [number, number] = [0.19, 0.27];
export const Letter: React.FC<{ era: Era6; pos: V3; rotY?: number; lines?: number }> = ({ era, pos, rotY = Math.PI, lines = 3 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), []);
  m.map = santaLetter(era, lines);
  return <mesh material={m} position={[pos[0], pos[1] + 0.003, pos[2]]} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow><planeGeometry args={LETTER_SIZE} /></mesh>;
};

/** cardboard inside of a gift box (white with a faint fibre) */
const cardboard = () => tex6("cardboard-in", 256, 256, (g) => {
  g.fillStyle = "#efe9dc"; g.fillRect(0, 0, 256, 256);
  const r = B.rng(77);
  for (let k = 0; k < 400; k++) { g.fillStyle = r() > 0.5 ? "rgba(160,140,110,0.12)" : "rgba(255,255,255,0.2)"; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
});
/** tissue paper (crumpled sheet look) */
const tissue = (color: string) => tex6(`tissue-${color}`, 256, 256, (g) => {
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 40; k++) B.stroke(g, [[hash(k, 1) * 256, hash(k, 2) * 256], [hash(k, 3) * 256, hash(k, 4) * 256]], { w: 2, seed: k, color: "rgba(0,0,0,0.07)" });
  for (let k = 0; k < 30; k++) B.stroke(g, [[hash(k, 5) * 256, hash(k, 6) * 256], [hash(k, 7) * 256, hash(k, 8) * 256]], { w: 3, seed: k + 50, color: "rgba(255,255,255,0.35)" });
});

export type OpenBoxProps = {
  era: Era6;
  pos: V3;                  // centre of the bottom (resting surface point)
  rotY?: number;
  size?: V3;                // w h d of the box (default a shoebox 0.3 x 0.12 x 0.22)
  paper?: number;           // wrapping paper index (wrapPaper(era, k)): the outside of the box stays wrapped
  ribbon?: string;
  lid?: "side" | "none";    // the lid leaning on the box's +x side or gone
  tissueColor?: string;
  potato?: boolean;         // the potato-face standing in the tissue, facing the box's +z
  potatoRotY?: number;      // extra turn of the potato inside
  potatoScale?: number;     // default 0.92
  fill?: number;            // tissue height as a fraction of the box height (default 0.42 with a potato, 0.55 without)
};
/** an opened gift box: 5 walls (wrapped outside, cardboard inside), tissue folds hanging over the rim, the lid aside */
export const OpenGiftBox: React.FC<OpenBoxProps> = ({ era, pos, rotY = 0, size = [0.3, 0.12, 0.22], paper = 0, ribbon = "#c8302e", lid = "side", tissueColor = "#f4f0f2", potato = false, potatoRotY = 0, potatoScale = 0.92, fill }) => {
  const [w, h, d] = size, t = 0.006;
  const m = useMemo(() => {
    const pt = wrapPaper(era, paper).clone(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(Math.max(1, w / 0.22), 1); pt.needsUpdate = true;
    return { out: std("#ffffff", 0.55, 0, { map: pt }), inner: std("#ffffff", 0.9, 0, { map: cardboard() }), tis: std("#ffffff", 0.95, 0, { map: tissue(tissueColor), side: THREE.DoubleSide }), rib: std(ribbon, 0.35, 0.15) };
  }, [era, paper, w, tissueColor, ribbon]);
  const geo = useMemo(() => {
    // tissue: a crumpled sheet over the inside, its folds spilling over two rims
    const s = new THREE.PlaneGeometry(w * 1.25, d * 1.3, 24, 18), p = s.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const crumple = 0.012 * Math.sin(x * 61 + y * 23) + 0.008 * Math.sin(x * 37 - y * 71) + 0.006 * Math.sin(x * 113 + y * 89);
      const over = Math.max(0, Math.abs(x) - w * 0.46) * 3.2 + Math.max(0, Math.abs(y) - d * 0.46) * 3.2;  // drape down over the rims
      p.setZ(i, crumple - over * 0.35);
    }
    s.rotateX(-Math.PI / 2); s.computeVertexNormals();
    return { tis: s, lid: new RoundedBoxGeometry(w + 0.012, 0.035, d + 0.012, 2, 0.004) };
  }, [w, d]);
  const tisY = h * (fill ?? (potato ? 0.42 : 0.55));
  return (
    <group position={pos} rotation-y={rotY}>
      {/* bottom + 4 walls (outside wrapped, inside cardboard: an inner skin 2 mm inside each wall) */}
      <mesh material={m.out} position-y={t / 2} castShadow receiveShadow><boxGeometry args={[w, t, d]} /></mesh>
      {[-1, 1].map((k) => <mesh key={`x${k}`} material={m.out} position={[k * (w / 2 - t / 2), h / 2, 0]} castShadow receiveShadow><boxGeometry args={[t, h, d]} /></mesh>)}
      {[-1, 1].map((k) => <mesh key={`z${k}`} material={m.out} position={[0, h / 2, k * (d / 2 - t / 2)]} castShadow receiveShadow><boxGeometry args={[w - 2 * t - 0.002, h, t]} /></mesh>)}
      <mesh material={m.inner} position-y={t + 0.002} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[w - 2 * t - 0.004, d - 2 * t - 0.004]} /></mesh>
      {[-1, 1].map((k) => <mesh key={`ix${k}`} material={m.inner} position={[k * (w / 2 - t - 0.002), h / 2 + 0.002, 0]} rotation-y={-k * Math.PI / 2} receiveShadow><planeGeometry args={[d - 2 * t - 0.004, h - 0.004]} /></mesh>)}
      {[-1, 1].map((k) => <mesh key={`iz${k}`} material={m.inner} position={[0, h / 2 + 0.002, k * (d / 2 - t - 0.002)]} rotation-y={k > 0 ? Math.PI : 0} receiveShadow><planeGeometry args={[w - 2 * t - 0.004, h - 0.004]} /></mesh>)}
      {/* the ribbon cut and hanging down the front wall */}
      <mesh material={m.rib} position={[w * 0.18, h * 0.55, d / 2 + 0.003]}><boxGeometry args={[0.028, h * 0.9, 0.003]} /></mesh>
      {/* tissue */}
      <mesh geometry={geo.tis} material={m.tis} position-y={tisY} receiveShadow />
      {potato ? <PotatoFace pos={[0, tisY - 0.012 * potatoScale, 0.01]} rotY={potatoRotY} scale={potatoScale} /> : null}
      {lid === "side" ? (
        // the lid upside-down on the floor next to the box (+x side), a little turned
        <group position={[w / 2 + 0.035 + (d + 0.012) / 2, 0.0175 + 0.002, 0.03]} rotation={[0, 0.35 + Math.PI / 2, Math.PI]}>
          <mesh geometry={geo.lid} material={m.out} castShadow receiveShadow />
        </group>
      ) : null}
    </group>
  );
};

/** torn wrapping-paper scraps + a loose bow on the floor / rug around a spot (each scrap a crumpled card) */
export const WrapScraps: React.FC<{ era: Era6; pos: V3; spread?: number; n?: number; papers?: number[]; bow?: string; seed?: number }> = ({ era, pos, spread = 0.45, n = 7, papers = [0, 1, 2], bow = "#c8302e", seed = 1 }) => {
  const parts = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = hash(i, seed) * Math.PI * 2, r = spread * (0.25 + 0.75 * Math.sqrt(hash(i, seed + 1)));
    const sw = 0.12 + 0.12 * hash(i, seed + 2), sd = 0.09 + 0.1 * hash(i, seed + 3);
    const g = new THREE.PlaneGeometry(sw, sd, 8, 6), p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k);
      // torn ragged edge (shrink the border points a little) + crumple height
      const edge = Math.max(Math.abs(x) / (sw / 2), Math.abs(y) / (sd / 2));
      const j = edge > 0.95 ? 1 - 0.18 * hash(k, i + seed * 7) : 1;
      p.setXYZ(k, x * j, y * j, 0.01 + 0.022 * Math.abs(Math.sin(x * 40 + i) * Math.cos(y * 33 + i * 2)) * (1 - edge * 0.6));
    }
    g.rotateX(-Math.PI / 2); g.computeVertexNormals();
    return { g, x: Math.cos(a) * r, z: Math.sin(a) * r, rot: hash(i, seed + 4) * 6.28, paper: papers[i % papers.length], flip: hash(i, seed + 5) > 0.6 };
  }), [n, spread, seed, papers]);
  const mats = useMemo(() => papers.map((k) => std("#ffffff", 0.6, 0, { map: wrapPaper(era, k), side: THREE.DoubleSide })), [era, papers]);
  const back = useMemo(() => std("#f4f0e6", 0.8, 0, { side: THREE.DoubleSide }), []);
  const bowM = useMemo(() => std(bow, 0.35, 0.15), [bow]);
  const loop = useMemo(() => new THREE.TorusGeometry(0.035, 0.011, 6, 16), []);
  return (
    <group position={pos}>
      {parts.map((s, i) => <mesh key={i} geometry={s.g} material={s.flip ? back : mats[papers.indexOf(s.paper)]} position={[s.x, 0, s.z]} rotation-y={s.rot} castShadow receiveShadow />)}
      <group position={[spread * 0.35, 0.02, spread * 0.25]} rotation={[-0.9, 0.6, 0]}>
        <mesh geometry={loop} material={bowM} position={[0.028, 0.0, 0]} rotation={[0, 0.3, 0.5]} scale={[1.2, 0.8, 1]} castShadow />
        <mesh geometry={loop} material={bowM} position={[-0.028, 0.0, 0]} rotation={[0, -0.3, -0.5]} scale={[1.2, 0.8, 1]} castShadow />
        <mesh material={bowM}><sphereGeometry args={[0.016, 10, 8]} /></mesh>
      </group>
    </group>
  );
};

/** the 1962 face-kit box opened (no lid): red card box, a white moulded tray inside: a long parts trough along the back
 *  and, filling the front, a big potato-shaped well outlined in red dashes (the potato is NOT included: it stays empty).
 *  pos = floor point under its centre (tilt 0), long side along x; tilt = rotation about its own centre around x (+ tips
 *  the opening toward +z). The tray top sits KIT_TRAY_DY below the rim. Tray texture: canvas x -> +z
 *  (0 = back), canvas y -> -x */
export const KIT_TRAY_DY = 0.05;   // deep: the parts lying in the trough clear the closed lid
const kitTray = () => tex6("kit-tray2", 512, 512, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 512, 512);
  // the parts trough (back strip)
  g.fillStyle = "#ddd7cb"; g.beginPath(); g.roundRect(16, 18, 132, 476, 40); g.fill();
  g.fillStyle = "rgba(0,0,0,0.10)"; g.beginPath(); g.roundRect(16, 18, 30, 476, 20); g.fill();
  g.strokeStyle = "rgba(0,0,0,0.16)"; g.lineWidth = 4; g.beginPath(); g.roundRect(16, 18, 132, 476, 40); g.stroke();
  // the potato well: shaded oval + dashed outline
  g.save(); g.translate(338, 256); g.rotate(0.05);
  g.fillStyle = "#dcd6ca"; g.beginPath(); g.ellipse(0, 0, 138, 214, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(0,0,0,0.11)"; g.beginPath(); g.ellipse(-18, 0, 116, 200, 0, Math.PI * 0.55, Math.PI * 1.45); g.fill();
  g.setLineDash([24, 16]); g.lineWidth = 8; g.strokeStyle = "#b8302c"; g.beginPath(); g.ellipse(0, 0, 150, 228, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
});
const kitSide = () => tex6("kit-side", 256, 128, (g) => {
  g.fillStyle = "#c8302c"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#f6e9c8"; g.fillRect(0, 10, 256, 8); g.fillRect(0, 110, 256, 8);
  for (let k = 0; k < 9; k++) B.dab(g, 14 + k * 29, 64, 7, 7, "#f6e9c8", k);
});
export const KitBox: React.FC<{ pos: V3; rotY?: number; size?: V3; tilt?: number; pivot?: "centre" | "front"; children?: React.ReactNode }> = ({ pos, rotY = 0, size = [0.34, 0.07, 0.24], tilt = 0, pivot = "centre", children }) => {
  const [w, h, d] = size, t = 0.005;
  const m = useMemo(() => ({ side: std("#ffffff", 0.6, 0, { map: kitSide() }), tray: std("#ffffff", 0.75, 0, { map: kitTray() }), red: std("#c8302c", 0.6) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <group position={pivot === "front" ? [0, 0, d / 2] : [0, h / 2, 0]} rotation-x={tilt}>
        <group position={pivot === "front" ? [0, 0, -d / 2] : [0, -h / 2, 0]}>
          <mesh material={m.red} position-y={t / 2 + 0.002} castShadow receiveShadow><boxGeometry args={[w - 2 * t - 0.002, t, d - 2 * t - 0.002]} /></mesh>
          {[-1, 1].map((k) => <mesh key={`x${k}`} material={m.side} position={[k * (w / 2 - t / 2), h / 2 + 0.002, 0]} rotation-y={k * Math.PI / 2} castShadow receiveShadow><boxGeometry args={[d, h, t]} /></mesh>)}
          {[-1, 1].map((k) => <mesh key={`z${k}`} material={m.side} position={[0, h / 2 + 0.002, k * (d / 2 - t / 2)]} castShadow receiveShadow><boxGeometry args={[w - 2 * t - 0.002, h, t]} /></mesh>)}
          <mesh material={m.tray} position-y={h - KIT_TRAY_DY} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} receiveShadow><planeGeometry args={[d - 2 * t - 0.003, w - 2 * t - 0.003]} /></mesh>
          {children}
        </group>
      </group>
    </group>
  );
};

/** the kit box's lid (fits over the KitBox of the same size: 2 mm clearance): red card, cream stripes on the rim, a big
 *  drawn potato face on top (no brand). pos = the centre of its top panel's underside; tilt about its own x axis */
const kitLidTop = () => tex6("kit-lid", 512, 512, (g) => {
  g.fillStyle = "#c8302c"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f6e9c8"; g.fillRect(0, 26, 512, 14); g.fillRect(0, 472, 512, 14);
  B.dab(g, 256, 262, 118, 150, "#b88a52", 1); B.dab(g, 236, 236, 70, 90, "rgba(255,240,210,0.25)", 2);
  for (const sx of [-1, 1]) { B.dab(g, 256 + sx * 44, 210, 30, 36, "#f8f8f4", 3 + sx); B.dab(g, 256 + sx * 40, 216, 14, 17, "#141414", 5 + sx); }
  B.dab(g, 256, 270, 26, 24, "#d8281e", 7); B.dab(g, 256, 330, 46, 22, "#c81e24", 8); B.dab(g, 256, 330, 28, 9, "#f0a0a0", 9);
});
export const KitLid: React.FC<{ pos: V3; tilt?: number; size?: V3 }> = ({ pos, tilt = 0, size = [0.34, 0.07, 0.24] }) => {
  const W = size[0] + 0.012, D = size[2] + 0.012, H = 0.032, t = 0.004;
  const m = useMemo(() => ({ top: std("#ffffff", 0.6, 0, { map: kitLidTop() }), side: std("#ffffff", 0.6, 0, { map: kitSide() }) }), []);
  return (
    <group position={pos} rotation-x={tilt}>
      <mesh material={[m.side, m.side, m.top, m.side, m.side, m.side]} position-y={t / 2} castShadow receiveShadow><boxGeometry args={[W, t, D]} /></mesh>
      {[-1, 1].map((k) => <mesh key={`x${k}`} material={m.side} position={[k * (W / 2 - t / 2), -H / 2, 0]} rotation-y={k * Math.PI / 2} castShadow><boxGeometry args={[D, H, t]} /></mesh>)}
      {[-1, 1].map((k) => <mesh key={`z${k}`} material={m.side} position={[0, -H / 2, k * (D / 2 - t / 2)]} castShadow><boxGeometry args={[W - 2 * t - 0.002, H, t]} /></mesh>)}
    </group>
  );
};
