// Scene 4 prop: a desktop paper shredder pops up from the ground in front of the Millennial (squash-pop), a long
// brush-drawn statement "STUDENT LOAN · BALANCE $87,400 · PAST DUE" drops onto the slot and feeds in while the head
// rattles and the red LED blinks, and paper strips (real slices of the document) burst out of the slot, tumble and settle
// on the ground. Everything is a pure function of `t` (local frame from the pop); timing constants in SHRED.
// Sizes in metres (a real office shredder is ~38 x 27 x 45 cm). Front = +z, slot along x.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Kick, V3 } from "../../../engine/camera";
import { NOINK } from "../../../engine/ink";
import { backOut } from "../../../engine/labels";
import { BR, DISPLAY, HAND, paintTex } from "../paint";

/** timeline in frames from the pop (t = 0) */
export const SHRED = {
  pop: 0, popDur: 9,        // rises out of the ground with a squash-and-stretch, settles by ~12
  docIn: 7, docDur: 9,      // the document drops onto the slot from above, small bounce
  feed0: 18, feed1: 50,     // the document disappears into the slot (camera kick on feed0)
  strips0: 19, strips1: 52, // strips burst out of the slot while feeding; the last ones land by ~t 85
  burp: 50,                 // a last squash when the paper is gone
  done: 86,
};
/** kicks for the shot, absolute frames: a jolt when the shredder bites, a smaller one at the end */
export const shredKicks = (start: number, k = 1.1): Kick[] => [[start + SHRED.feed0, k], [start + SHRED.feed1, k * 0.5]];
/** suggested camera for the beat (shredder at pos, him behind it): low push-in with strips flying toward the lens */
export const shredCam = (pos: V3) => ({ pos: [pos[0] + 0.22, 0.5, pos[2] + 1.75] as V3, look: [pos[0] + 0.02, 0.9, pos[2] - 0.55] as V3, fov: 46, push: 0.3 });

const BW = 0.38, BD = 0.27, BH = 0.36, HW = 0.41, HD = 0.29, HH = 0.09, SLOT_Y = BH + HH;
const DW = 0.28, DL = 0.66;                                   // document width / length
const NSEG = 14;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// ---------------------------------------------------------------- the document (brush-drawn)
type Pt = [number, number];
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const INK = "#2a2420";
const scribble = (g: CanvasRenderingContext2D, x: number, y: number, w: number, seed: number, color = "#6b625a", wd = 3) => {
  const r = BR.rng(seed); let cx = x;
  while (cx < x + w - 20) {
    const l = Math.min(x + w - cx, 18 + r() * 60);
    BR.stroke(g, [[cx, y + (r() - 0.5) * 2], [cx + l, y + (r() - 0.5) * 2]], { w: wd, seed: seed + cx, color, taper: [0.15, 0.2] });
    cx += l + 10 + r() * 8;
  }
};
export const loanDocTex = () => paintTex("shred-loan-doc", 512, 1464, (g) => {
  const W = 512, H = 1464;
  g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) BR.stroke(g, [[0, 30 + i * 36], [W, 34 + i * 36]], { w: 1.2, seed: 60 + i, color: "rgba(150,140,120,0.12)", taper: [0.2, 0.2] });
  g.textAlign = "center"; g.textBaseline = "middle";
  // header band
  BR.fill(g, BR.wobble(rect(24, 26, W - 48, 150), 1.5, 3), "#253a5e");
  g.fillStyle = "#fbf6ea"; g.font = `78px "${DISPLAY}"`; g.fillText("STUDENT", W / 2, 72); g.fillText("LOAN", W / 2, 140);
  g.fillStyle = INK; g.font = `40px "${HAND}"`; g.fillText("ACCOUNT STATEMENT", W / 2, 214);
  BR.stroke(g, [[40, 244], [W - 40, 246]], { w: 3, seed: 5, color: INK });
  for (let i = 0; i < 5; i++) scribble(g, 44, 282 + i * 30, W - 88 - (i % 2) * 90, 10 + i);
  // balance box
  BR.fill(g, BR.wobble(rect(36, 450, W - 72, 210), 1.5, 21), "#fdecc8");
  BR.outline(g, BR.roundPoly(rect(36, 450, W - 72, 210), 10), { w: 5, seed: 22, color: INK, k: 0.3 });
  g.fillStyle = INK; g.font = `46px "${DISPLAY}"`; g.fillText("BALANCE", W / 2, 502);
  g.fillStyle = "#c0281e"; g.font = `92px "${DISPLAY}"`; g.fillText("$87,400", W / 2, 592);
  for (let i = 0; i < 4; i++) scribble(g, 44, 712 + i * 30, W - 88 - (i % 3) * 60, 30 + i);
  g.fillStyle = INK; g.font = `38px "${HAND}"`; g.textAlign = "left";
  g.fillText("INTEREST  6.8%", 48, 860); g.fillText("DUE DATE:  YESTERDAY", 48, 906);
  g.textAlign = "center";
  // PAST DUE stamp
  g.save(); g.translate(W / 2 + 6, 1040); g.rotate(-0.2);
  BR.outline(g, BR.roundPoly(rect(-190, -62, 380, 124), 12), { w: 9, seed: 41, color: "#d1281c", k: 0.25 });
  BR.outline(g, BR.roundPoly(rect(-174, -48, 348, 96), 8), { w: 3.5, seed: 42, color: "#d1281c", k: 0.25 });
  g.fillStyle = "#d1281c"; g.font = `78px "${DISPLAY}"`; g.fillText("PAST DUE", 0, 6);
  g.restore();
  for (let i = 0; i < 6; i++) scribble(g, 44, 1150 + i * 30, W - 88 - (i % 2) * 120, 50 + i);
  BR.stroke(g, [[260, 1380], [470, 1378]], { w: 2.5, seed: 70, color: INK });
  BR.stroke(g, [[280, 1366], [310, 1340], [330, 1372], [360, 1336], [395, 1370], [430, 1350]], { w: 3, seed: 71, color: "#2b4f8a" });
  BR.outline(g, rect(6, 6, W - 12, H - 12), { w: 3, seed: 72, color: "rgba(120,110,95,0.5)", k: 0.2 });
});

/** small sticker on the head: an invented brand */
const brandTex = () => paintTex("shred-brand", 256, 64, (g) => {
  g.clearRect(0, 0, 256, 64);
  BR.fill(g, BR.wobble(BR.roundPoly(rect(6, 8, 244, 48), 10), 1, 3), "#e9e4d8");
  g.fillStyle = "#2b2d31"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `34px "${DISPLAY}"`;
  g.fillText("SHRED-O-MATIC", 128, 34);
});

// ---------------------------------------------------------------- strips (deterministic flight)
type Strip = { x: number; v: V3; len: number; t0: number; spin: V3; ph: V3; uv: [number, number, number, number]; tl: number; yaw: number };
const K = 2.4, VT = -1.5;   // linear drag, terminal fall speed (m/s)
const flight = (v0: number, vt: number, tau: number) => ((v0 - vt) / K) * (1 - Math.exp(-K * tau)) + vt * tau;
function makeStrips(n: number): Strip[] {
  const r = BR.rng(91), out: Strip[] = [];
  for (let i = 0; i < n; i++) {
    const big = r() < 0.09;                                   // a few fly toward the lens (foreground)
    const x = (r() - 0.5) * DW * 0.92, len = 0.05 + r() * 0.08;
    const v: V3 = [(r() - 0.5) * 1.4 + x * 3, big ? 1.3 + r() * 1.0 : 1.7 + r() * 1.7, big ? 1.9 + r() * 0.9 : 0.2 + r() * 1.2];
    const t0 = SHRED.strips0 + ((SHRED.strips1 - SHRED.strips0) * i) / n + r() * 1.5;
    const fed = clamp01((t0 - SHRED.feed0) / (SHRED.feed1 - SHRED.feed0));
    const du = 0.008 / DW, u0 = clamp01((x + DW / 2) / DW - du / 2);
    // landing time: y(tau) = SLOT_Y + flight(vy) = 0
    let lo = 0.05, hi = 6;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (SLOT_Y + flight(v[1], VT, m) > 0.004) lo = m; else hi = m; }
    out.push({ x, v, len, t0, spin: [6 + r() * 10, 4 + r() * 8, 3 + r() * 6], ph: [r() * 6, r() * 6, r() * 6], uv: [u0, Math.max(0, 1 - fed - len / DL), du, len / DL], tl: hi, yaw: r() * Math.PI });
  }
  return out;
}

const STRIP_VERT_HEAD = /* glsl */ `#include <common>
attribute vec4 aUvr;`;
const STRIP_UV = /* glsl */ `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = aUvr.xy + uv * aUvr.zw;
#endif`;

export type ShredderProps = {
  pos: V3;            // ground point under the shredder centre
  t: number;          // local frame (t = 0: starts popping up); hidden before 0
  rotY?: number;
  scale?: number;
  strips?: number;    // number of strips (default 120)
  doc?: boolean;      // show the document (default true)
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export const Shredder: React.FC<ShredderProps> = ({ pos, t, rotY = 0, scale = 1, strips = 120, doc = true }) => {
  const mats = useMemo(() => {
    const docTex = loanDocTex();
    const strip = new THREE.MeshStandardMaterial({ map: docTex, side: THREE.DoubleSide, roughness: 0.85 });
    strip.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", STRIP_VERT_HEAD).replace("#include <uv_vertex>", STRIP_UV);
    };
    strip.customProgramCacheKey = () => "shred-strip";
    return {
      body: new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.42, metalness: 0.05 }),
      head: new THREE.MeshStandardMaterial({ color: "#a7adb3", roughness: 0.3, metalness: 0.35 }),
      dark: new THREE.MeshStandardMaterial({ color: "#0c0c0e", roughness: 0.8 }),
      window: new THREE.MeshStandardMaterial({ color: "#3b4148", roughness: 0.15, metalness: 0.2 }),
      green: new THREE.MeshStandardMaterial({ color: "#1f3b22", emissive: new THREE.Color("#45ff6a"), emissiveIntensity: 0 }),
      red: new THREE.MeshStandardMaterial({ color: "#3b1a1a", emissive: new THREE.Color("#ff3b2e"), emissiveIntensity: 0 }),
      btn: new THREE.MeshStandardMaterial({ color: "#d9dde0", roughness: 0.4 }),
      paper: new THREE.MeshStandardMaterial({ map: docTex, side: THREE.DoubleSide, roughness: 0.85 }),
      brand: new THREE.MeshStandardMaterial({ map: brandTex(), transparent: true, roughness: 0.5, depthWrite: false }),
      strip,
    };
  }, []);
  const geo = useMemo(() => ({
    body: new RoundedBoxGeometry(BW, BH, BD, 3, 0.025),
    head: new RoundedBoxGeometry(HW, HH, HD, 3, 0.02),
    slot: new THREE.BoxGeometry(DW + 0.04, 0.012, 0.014),
    lip: new THREE.BoxGeometry(DW + 0.08, 0.008, 0.012),
    win: new RoundedBoxGeometry(BW * 0.7, 0.16, 0.01, 2, 0.004),
    led: new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 12),
    btn: new RoundedBoxGeometry(0.03, 0.012, 0.022, 2, 0.004),
    foot: new THREE.BoxGeometry(0.04, 0.012, 0.04),
    paper: new THREE.PlaneGeometry(DW, 1, 1, NSEG),
    strip: (() => { const g = new THREE.PlaneGeometry(0.008, 1); return g; })(),
  }), []);
  const list = useMemo(() => makeStrips(strips), [strips]);
  // strips: ONE instanced mesh created with its per-strip UV attribute and NOINK layer; its matrices are written below
  // during render (never in an effect: a frame captured before the effect ran showed stale / origin strips)
  const inst = useMemo(() => {
    const a = new Float32Array(list.length * 4);
    list.forEach((s, i) => a.set(s.uv, i * 4));
    geo.strip.setAttribute("aUvr", new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.InstancedMesh(geo.strip, mats.strip, list.length);
    m.layers.set(NOINK);
    m.castShadow = true;
    m.frustumCulled = false;
    return m;
  }, [geo, mats, list]);

  // ---- body pop: squash-and-stretch out of the ground
  const u = (t - SHRED.pop) / SHRED.popDur;
  const grow = t < SHRED.pop ? 0 : backOut(u, 2.6);
  const wob = u > 0 && u < 2.2 ? Math.sin(u * Math.PI * 1.6) * Math.exp(-u * 1.3) : 0;
  const burpU = (t - SHRED.burp) / 8, burp = burpU > 0 && burpU < 1 ? Math.sin(burpU * Math.PI) * (1 - burpU) : 0;
  const sy = Math.max(0.001, grow * (1 + 0.22 * wob - 0.1 * burp)), sxz = Math.max(0.001, grow * (1 - 0.1 * wob + 0.05 * burp));
  // feeding: head rattle + LEDs
  const feeding = t >= SHRED.feed0 && t < SHRED.feed1 + 2;
  const rattle = feeding ? ((Math.floor(t) % 2) * 2 - 1) * 0.0025 : 0;
  mats.green.emissiveIntensity = t > SHRED.pop + SHRED.popDur ? 3.2 : 0;
  mats.red.emissiveIntensity = feeding && Math.floor(t / 3) % 2 === 0 ? 4 : 0;

  // ---- document geometry: visible part from the slot up, the fed part is inside
  const fed = DL * clamp01((t - SHRED.feed0) / (SHRED.feed1 - SHRED.feed0)) + (feeding ? 0.004 * Math.sin(t * 2.3) : 0);
  const vis = Math.max(0, DL - fed);
  const du = clamp01((t - SHRED.docIn) / SHRED.docDur);
  const drop = t < SHRED.docIn ? 1 : 1 - (1 - (1 - du) ** 2) - 0.08 * Math.sin(du * Math.PI) * (du > 0.6 ? 1 : 0);  // fall + tiny bounce
  const dropY = Math.max(0, drop) * 0.75;
  const showDoc = doc && t >= SHRED.docIn && vis > 0.003;
  if (showDoc) {
    const P = geo.paper.attributes.position as THREE.BufferAttribute, UV = geo.paper.attributes.uv as THREE.BufferAttribute;
    const v0 = fed / DL;
    for (let i = 0; i < P.count; i++) {
      const col = i % 2, row = Math.floor(i / 2), s = 1 - row / NSEG;
      const flap = 0.018 * Math.sin(t * 0.45 + s * 3.2) * s * s + (feeding ? 0.004 * Math.sin(t * 3.1 + s * 9) * s : 0);
      P.setXYZ(i, (col - 0.5) * DW + 0.01 * Math.sin(t * 0.3 + s * 2) * s, SLOT_Y - 0.005 + dropY + s * vis, -0.06 * s * s * vis + flap);
      UV.setXY(i, col, v0 + s * (1 - v0));
    }
    P.needsUpdate = true; UV.needsUpdate = true;
    geo.paper.computeVertexNormals();
    geo.paper.computeBoundingSphere();
  }

  // ---- strips: launched from the slot, drag + gravity, tumble, then lie flat where they land
  list.forEach((s, i) => {
    const tau = (t - s.t0) / 30;
    if (tau < 0) { _m.makeScale(0, 0, 0); inst.setMatrixAt(i, _m); return; }
    const tt = Math.min(tau, s.tl), landed = tau >= s.tl;
    _p.set(s.x + flight(s.v[0], 0, tt), SLOT_Y + flight(s.v[1], VT, tt), flight(s.v[2], 0, tt));
    if (landed) { _p.y = 0.003 + (i % 7) * 0.0006; _e.set(-Math.PI / 2, 0, s.yaw); }
    else _e.set(s.ph[0] + s.spin[0] * tau, s.ph[1] + s.spin[1] * tau, s.ph[2] + s.spin[2] * tau * 0.6);
    const grow = Math.min(1, tau * 30 / 3);                 // emerges from the slot over 3 frames
    _s.set(1, s.len * grow, 1);
    inst.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s));
  });
  inst.instanceMatrix.needsUpdate = true;

  return (
    <group position={pos} rotation-y={rotY} scale={scale} visible={t >= SHRED.pop}>
      <group scale={[sxz, sy, sxz]}>
        <group position-x={rattle}>
          <mesh geometry={geo.body} material={mats.body} position-y={BH / 2} castShadow receiveShadow />
          <mesh geometry={geo.win} material={mats.window} position={[0, BH * 0.42, BD / 2 + 0.002]} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={i} geometry={geo.foot} material={mats.dark} position={[a * (BW / 2 - 0.04), 0.006, b * (BD / 2 - 0.04)]} />)}
          <mesh geometry={geo.head} material={mats.head} position-y={BH + HH / 2 - 0.004} castShadow receiveShadow />
          <mesh geometry={geo.slot} material={mats.dark} position={[0, SLOT_Y - 0.002, -0.01]} />
          <mesh geometry={geo.lip} material={mats.head} position={[0, SLOT_Y + 0.002, 0.004]} />
          <mesh geometry={geo.lip} material={mats.head} position={[0, SLOT_Y + 0.002, -0.024]} />
          <mesh geometry={geo.led} material={mats.green} position={[HW / 2 - 0.05, SLOT_Y + 0.001, HD / 2 - 0.045]} />
          <mesh geometry={geo.led} material={mats.red} position={[HW / 2 - 0.08, SLOT_Y + 0.001, HD / 2 - 0.045]} />
          <mesh geometry={geo.btn} material={mats.btn} position={[-HW / 2 + 0.06, SLOT_Y + 0.004, HD / 2 - 0.045]} />
          <mesh geometry={geo.btn} material={mats.btn} position={[-HW / 2 + 0.1, SLOT_Y + 0.004, HD / 2 - 0.045]} />
          <mesh material={mats.brand} position={[0, BH + HH / 2, HD / 2 + 0.004]} renderOrder={3}><planeGeometry args={[0.18, 0.045]} /></mesh>
        </group>
      </group>
      {showDoc ? <mesh geometry={geo.paper} material={mats.paper} position-z={-0.01} castShadow /> : null}
      <primitive object={inst} dispose={null} />
    </group>
  );
};
