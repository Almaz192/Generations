// Video 05 library 1986: THE CARD CATALOG — a freestanding 2 m oak bank of 384 tiny drawers (layout.ts CAT), brass
// cup pulls, brass label holders with hand-lettered ranges (one label atlas, per-instance UV offset), section plaques on
// the cornice, a work ledge; and the ONE pulled drawer: it slides out toward +x by `out` (m), full of index cards
// (white 3x5 cards + buff guide cards with tabs) that flip forward one by one (`flip` = cards flipped so far, a float;
// the card at the divide shows its face). Everything is built at creation (useMemo) or set during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { Build } from "../../../gen01/locations/house/kit";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { std, hash, instanced, mtx } from "../../../gen04/locations/school/parts";
import { CAT, rowY, colZ, PULL_FRONT } from "./layout";
import { labelAtlas, LABEL_ATLAS, plaqueTex, cardFace, guideFace } from "./draw";

const OAK = "#d6a062";
const N_SLOTS = (up: boolean) => (up ? CAT.upRows : CAT.lowRows);

/** every drawer slot (section, column, upper?, row) with its front centre */
function slots() {
  const out: { s: number; c: number; up: boolean; r: number; p: V3; i: number }[] = [];
  let i = 0;
  for (let s = 0; s < CAT.sections; s++) for (const up of [false, true]) for (let r = 0; r < N_SLOTS(up); r++) for (let c = 0; c < CAT.cols; c++) {
    out.push({ s, c, up, r, p: [CAT.face, rowY(up, r) + CAT.pitch[1] / 2, colZ(s, c)], i: i++ });
  }
  return out;
}
const isPulled = (s: { s: number; c: number; up: boolean; r: number }) => s.up === CAT.pull.up && s.s === CAT.pull.s && s.c === CAT.pull.c && s.r === CAT.pull.r;

/** label material: the atlas, every instance picks its cell through `aCell` (UV offset) */
function labelMat() {
  const m = new THREE.MeshStandardMaterial({ map: labelAtlas(), roughness: 0.45, metalness: 0.15 });
  const sx = 1 / LABEL_ATLAS.cols, sy = 1 / LABEL_ATLAS.rows;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aCell;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vMapUv * vec2(${sx.toFixed(6)}, ${sy.toFixed(6)}) + aCell;\n#endif`);
  };
  m.customProgramCacheKey = () => "g05-lib-label-atlas";
  return m;
}

// ================================================================ the bank
export const CardCatalog: React.FC<{ lite?: boolean }> = ({ lite = false }) => {
  const oak = useCloth("dark_wood", OAK, 0.5, 0.5, { roughnessValue: 0.5 });
  const front = useCloth("dark_wood", OAK, 0.14, 0.1, { roughnessValue: 0.45 });
  const plain = useMemo(() => ({ dark: std("#2a1a10", 0.9), brass: std("#c49a48", 0.32, 0.85), kick: std("#3a2616", 0.8) }), []);
  const S = useMemo(slots, []);
  const geo = useMemo(() => {
    const b = new Build(), x0 = CAT.back, xf = CAT.face, z0 = CAT.z0, z1 = CAT.z1, L = z1 - z0, zc = (z0 + z1) / 2, top = CAT.top;
    // body (dark: shows in the gaps between the drawers), back, ends
    b.box("dark", xf - 0.03 - x0, top - CAT.plinth, L, [(x0 + xf - 0.03) / 2, (top + CAT.plinth) / 2, zc]);
    b.box("oak", 0.02, CAT.cornice, L + 0.06, [x0 + 0.01, CAT.cornice / 2, zc], [0, 0, 0], 0.6);
    for (const z of [z0 - 0.015, z1 + 0.015]) b.box("oak", xf - x0 + 0.01, CAT.cornice, 0.03, [(x0 + xf) / 2, CAT.cornice / 2, z], [0, 0, 0], 0.6);
    // face frame: stiles at the section boundaries, rails, the ledge, plinth, cornice
    for (let s = 0; s <= CAT.sections; s++) {
      const w = s === 0 || s === CAT.sections ? CAT.stile : CAT.stile * 2, z = z0 + s * 1.0 + (s === 0 ? CAT.stile / 2 : s === CAT.sections ? -CAT.stile / 2 : 0);
      b.box("oak", 0.035, top - CAT.plinth, w, [xf - 0.0125, (top + CAT.plinth) / 2, z], [0, 0, 0], 0.6);
    }
    b.box("oak", 0.035, 0.02, L, [xf - 0.0125, top - 0.01, zc], [0, 0, 0], 0.6);
    b.box("oak", 0.035, 0.012, L, [xf - 0.0125, CAT.plinth + 0.006, zc], [0, 0, 0], 0.6);
    b.box("oak", 0.12, CAT.ledge[1] - CAT.ledge[0], L + 0.04, [xf + 0.045, (CAT.ledge[0] + CAT.ledge[1]) / 2, zc], [0, 0, 0], 0.6);
    b.box("oak", 0.03, 0.012, L, [xf - 0.01, CAT.ledge[1] + 0.005, zc], [0, 0, 0], 0.6);
    b.box("kick", 0.03, CAT.plinth, L, [xf - 0.06, CAT.plinth / 2, zc]);
    b.box("oak", xf - x0 + 0.04, CAT.cornice - top, L + 0.08, [(x0 + xf) / 2 + 0.01, (top + CAT.cornice) / 2, zc], [0, 0, 0], 0.6);
    b.box("oak", 0.05, 0.03, L + 0.12, [xf + 0.02, CAT.cornice - 0.012, zc], [0, 0, 0], 0.6);
    return b.done();
  }, []);
  const inst = useMemo(() => {
    const fr: THREE.Matrix4[] = [], col: THREE.Color[] = [], pu: THREE.Matrix4[] = [], la: THREE.Matrix4[] = [], cells: number[] = [];
    const [fw, fh] = CAT.face0;
    for (const s of S) {
      if (isPulled(s)) continue;
      const [x, y, z] = s.p;
      fr.push(mtx([x - 0.011, y, z], 0, [0.022, fh, fw]));
      const k = 0.9 + hash(s.i, 3) * 0.16; col.push(new THREE.Color(k, k * (0.97 + hash(s.i, 5) * 0.05), k * (0.94 + hash(s.i, 6) * 0.08)));
      pu.push(mtx([x + 0.004, y - 0.026, z], 0, [0.012, 0.012, 0.05]));
      la.push(mtx([x + 0.0012, y + 0.016, z], [0, Math.PI / 2, 0], [0.056, 0.028, 1]));
      const ci = s.i % (LABEL_ATLAS.cols * LABEL_ATLAS.rows);
      cells.push((ci % LABEL_ATLAS.cols) / LABEL_ATLAS.cols, 1 - (Math.floor(ci / LABEL_ATLAS.cols) + 1) / LABEL_ATLAS.rows);
    }
    return { fr, col, pu, la, cells: new Float32Array(cells) };
  }, [S]);
  const meshes = useMemo(() => {
    if (!front) return null;
    const fronts = instanced(new THREE.BoxGeometry(1, 1, 1), front, inst.fr, inst.col);
    const pullG = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, false, 0, Math.PI); pullG.rotateX(Math.PI / 2); pullG.rotateZ(-Math.PI / 2);
    const pulls = instanced(pullG, plain.brass, inst.pu, undefined, { cast: false });
    const lg = new THREE.PlaneGeometry(1, 1);
    lg.setAttribute("aCell", new THREE.InstancedBufferAttribute(inst.cells, 2));
    const labels = instanced(lg, labelMat(), inst.la, undefined, { cast: false });
    return { fronts, pulls, labels };
  }, [front, inst, plain]);
  const plaques = useMemo(() => Array.from({ length: CAT.sections }, (_, i) => new THREE.MeshStandardMaterial({ map: plaqueTex(i), roughness: 0.4, metalness: 0.3 })), []);
  if (!oak || !meshes) return null;
  const M: Record<string, THREE.Material> = { oak, dark: plain.dark, kick: plain.kick };
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={k === "oak"} receiveShadow />)}
      <primitive object={meshes.fronts} dispose={null} />
      <primitive object={meshes.pulls} dispose={null} />
      <primitive object={meshes.labels} dispose={null} />
      {lite ? null : plaques.map((m, i) => (
        <mesh key={i} material={m} position={[CAT.face + 0.047, (CAT.top + CAT.cornice) / 2 - 0.005, CAT.z0 + i + 0.5]} rotation-y={Math.PI / 2}><planeGeometry args={[0.24, 0.075]} /></mesh>
      ))}
    </group>
  );
};

// ================================================================ the pulled drawer + index cards
const CARD = { w: 0.125, h: 0.076, t: 0.0005, step: 0.0046, first: -0.052, n: 74, lean: 0.3, back: -0.12 };
/** the tilt of card i when `flip` cards have been flipped: forward (+x) before the divide, back after it, the swing in
 *  between eased over one card */
const tiltOf = (i: number, flip: number) => {
  const u = Math.min(1, Math.max(0, flip - i));
  const e = u * u * (3 - 2 * u);
  return CARD.back + (CARD.lean - CARD.back) * e;
};
/** world point of the divide (the card she is looking at), for focus / camera aims */
export function drawerDivide(out: number, flip: number): V3 {
  const i = Math.min(CARD.n - 1, Math.floor(flip));
  return [PULL_FRONT[0] + out + CARD.first - i * CARD.step, PULL_FRONT[1] + 0.01, PULL_FRONT[2]];
}

const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
/** a block of cards standing on the drawer floor between bottom x `xf` (front) and `xb` (back), all tilted by `a`
 *  (+ = tops toward +x): a unit box (y 0..1) scaled, sheared and placed */
function blockMtx(xf: number, xb: number, a: number, y0: number) {
  const h = Math.cos(a) * CARD.h, w = xf - xb + CARD.t * 2, k = Math.tan(a);
  return new THREE.Matrix4().makeTranslation((xf + xb) / 2, y0, 0)
    .multiply(new THREE.Matrix4().set(1, k, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1))
    .multiply(new THREE.Matrix4().makeScale(w, h, CARD.w))
    .multiply(new THREE.Matrix4().makeTranslation(0, 0.5, 0));
}
/** the card material with every card's edge drawn: thin grey lines every CARD.step along the drawer (x), anti-aliased */
const edgeMats = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
function cardEdges(base: THREE.Material) {
  const hit = edgeMats.get(base);
  if (hit) return hit;
  const mat = (base as THREE.MeshStandardMaterial).clone();
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
varying float vStack;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef USE_INSTANCING
vStack = (instanceMatrix * vec4(position, 1.0)).x;
#else
vStack = position.x;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying float vStack;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      float sq = vStack / ${CARD.step.toFixed(5)}, fw = max(fwidth(sq), 1e-4), d = abs(fract(sq) - 0.5) * 2.0;
      float ln = smoothstep(0.8 - fw, 0.8 + fw, d), fade = clamp(1.6 - fw * 2.0, 0.0, 1.0);
      diffuseColor.rgb *= 1.0 - 0.26 * mix(0.2, ln, fade);`);
  };
  mat.customProgramCacheKey = () => "g05-card-edges";
  edgeMats.set(base, mat);
  return mat;
}

export const PulledDrawer: React.FC<{ out: number; flip?: number; lite?: boolean }> = ({ out, flip = 0, lite = false }) => {
  const front = useCloth("dark_wood", OAK, 0.14, 0.1, { roughnessValue: 0.45 });
  const m = useMemo(() => ({
    box: std("#c89a66", 0.6), brass: std("#c49a48", 0.32, 0.85), card: std("#f6f2e6", 0.85), guide: std("#e2c486", 0.8),
    face0: new THREE.MeshStandardMaterial({ map: cardFace(0), roughness: 0.8, side: THREE.DoubleSide }),
    face1: new THREE.MeshStandardMaterial({ map: cardFace(1), roughness: 0.8, side: THREE.DoubleSide }),
    guideT: [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: guideFace(i), roughness: 0.8, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })),
  }), []);
  // the label cell of this slot (same atlas cell the instanced wall would have used)
  const lab = useMemo(() => {
    const t = labelAtlas().clone();
    const i = slots().find(isPulled)!.i % (LABEL_ATLAS.cols * LABEL_ATLAS.rows);
    t.repeat.set(1 / LABEL_ATLAS.cols, 1 / LABEL_ATLAS.rows);
    t.offset.set((i % LABEL_ATLAS.cols) / LABEL_ATLAS.cols, 1 - (Math.floor(i / LABEL_ATLAS.cols) + 1) / LABEL_ATLAS.rows);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.15 });
  }, []);
  const n = lite ? 40 : CARD.n;
  // cards: the flipped ones (leaning forward) and the waiting ones (leaning back) as two sheared blocks with drawn card
  // edges (a clean ink outline instead of 74 noisy ones), plus the three cards at the divide on their own; written
  // every render (5 instances)
  const cards = useMemo(() => instanced(new THREE.BoxGeometry(1, 1, 1), cardEdges(m.card), Array.from({ length: 5 }, () => new THREE.Matrix4()), Array.from({ length: 5 }, (_, i) => new THREE.Color(i < 2 ? "#f3eee0" : "#f8f4ea")), { cast: false }), [m]);
  const y0 = -0.044;
  {
    const fi0 = Math.min(n - 1, Math.floor(flip)), bxOf = (i: number) => CARD.first - i * CARD.step;
    const block = (k: number, i0: number, i1: number, a: number) => {
      if (i1 < i0) { cards.setMatrixAt(k, _zero); return; }
      cards.setMatrixAt(k, blockMtx(bxOf(i0), bxOf(i1), a, y0));
    };
    block(0, 0, fi0 - 2, CARD.lean);
    block(1, fi0 + 2, n - 1, CARD.back);
    [fi0 - 1, fi0, fi0 + 1].forEach((i, j) => {
      if (i < 0 || i >= n) { cards.setMatrixAt(2 + j, _zero); return; }
      const a = tiltOf(i, flip), bx = bxOf(i);
      cards.setMatrixAt(2 + j, mtx([bx + Math.sin(a) * CARD.h / 2, y0 + Math.cos(a) * CARD.h / 2, 0], [0, 0, -a], [CARD.t * 2, CARD.h, CARD.w]));
    });
  }
  cards.instanceMatrix.needsUpdate = true;
  const fi = Math.min(n - 1, Math.floor(flip)), fa = tiltOf(fi, flip), fb = CARD.first - fi * CARD.step;
  const fi2 = Math.min(n - 1, fi + 1), fa2 = tiltOf(fi2, flip), fb2 = CARD.first - fi2 * CARD.step;
  const guides = [9, 27, 45, 63].filter((i) => i < n);
  if (!front) return null;
  const [fw, fh] = CAT.face0;
  return (
    <group position={[PULL_FRONT[0] + out, PULL_FRONT[1], PULL_FRONT[2]]}>
      {/* front + pull + label */}
      <mesh material={front} position={[-0.011, 0, 0]} castShadow receiveShadow><boxGeometry args={[0.022, fh, fw]} /></mesh>
      <mesh material={m.brass} position={[0.004, -0.026, 0]} rotation={[Math.PI / 2, 0, -Math.PI / 2]} scale={[0.012, 0.05, 0.012]}><cylinderGeometry args={[0.5, 0.5, 1, 10, 1, false, 0, Math.PI]} /></mesh>
      <mesh material={lab} position={[0.0012, 0.016, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[0.056, 0.028]} /></mesh>
      {/* box: sides, bottom, back */}
      {[-1, 1].map((s) => <mesh key={s} material={m.box} position={[-0.02 - CAT.depth / 2, -0.008, s * 0.064]} castShadow receiveShadow><boxGeometry args={[CAT.depth - 0.02, 0.078, 0.007]} /></mesh>)}
      <mesh material={m.box} position={[-0.02 - CAT.depth / 2, -0.046, 0]} receiveShadow><boxGeometry args={[CAT.depth - 0.02, 0.006, 0.135]} /></mesh>
      <mesh material={m.box} position={[-CAT.depth + 0.005, -0.008, 0]}><boxGeometry args={[0.008, 0.078, 0.135]} /></mesh>
      {/* the rod through the cards */}
      <mesh material={m.brass} position={[-0.02 - CAT.depth / 2, -0.036, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.003, 0.003, CAT.depth - 0.03, 6]} /></mesh>
      <primitive object={cards} dispose={null} />
      {/* the two cards at the divide carry a readable face (on their +x side) */}
      <group position={[fb, y0, 0]} rotation-z={-fa}><mesh material={m.face0} position={[0.0004, CARD.h / 2, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[CARD.w * 0.98, CARD.h * 0.98]} /></mesh></group>
      <group position={[fb2, y0, 0]} rotation-z={-fa2}><mesh material={m.face1} position={[0.0004, CARD.h / 2, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[CARD.w * 0.98, CARD.h * 0.98]} /></mesh></group>
      {/* guide card tabs sticking up */}
      {guides.map((i, k) => {
        const a = tiltOf(i, flip), bx = CARD.first - i * CARD.step;
        return <group key={i} position={[bx, y0, 0]} rotation-z={-a}><mesh material={m.guideT[k % 3]} position={[0.0006, CARD.h * 0.5834, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[CARD.w, CARD.h * 1.1667]} /></mesh></group>;
      })}
    </group>
  );
};
