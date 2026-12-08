// Video 02 hook set pieces (used by acts/hook.tsx). Everything drawn goes through the brush kit; world bits are plain
// three.js objects; every value the picture depends on is written during render (render-safety rule).
//   runCycle / <RunCard>   cartoon run on a lead card: hop, lean (pivot at the soles), landing squash
//   <OutgoingPresident>    the generic outgoing president: a grey-haired extra in a dark suit (never a real person)
//   <WallClock>            brush clock face + hands on the Oval Office wall; the minute hand smears when it spins fast
//   <LineupRoom>           police lineup: a brush height chart (3'..7'6") with suspect numbers, concrete floor, top light
//   <WindowBlowout>        the White House windows lit warm, then blowing out one by one with brush sparks + a flash
import React, { useMemo } from "react";
import * as THREE from "three";
import { Card } from "../../../engine/cast";
import type { CardProps } from "../../../engine/cast";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr } from "../../../engine/crowd";
import { useStage } from "../../../engine/context";
import { camQuat } from "../../../engine/camera";
import type { V3 } from "../../../engine/camera";
import { LookRig } from "../../../engine/rig";
import { usePBR } from "../../../engine/assets";
import { NOINK } from "../../../engine/ink";
import { BR, paintTex, DISPLAY, NOINK_L, std, hash, clamp01, mtx } from "../locations/wh/kit";
import { WHL, bayX } from "../locations/wh/layout";

const TAU = Math.PI * 2;
const INKC = "#241810";

// ---------------------------------------------------------------- running cards
export type Run = { hop: number; lean: number; squash: number };
/** cartoon run at frame f: hop (m), lean (rad about the view axis, dir +1 = running toward screen right), landing squash */
export function runCycle(f: number, { period = 6, hop = 0.2, lean = 0.12, dir = 1, phase = 0 } = {}): Run {
  const u = ((((f + phase) % period) + period) % period) / period, h = Math.sin(Math.PI * u);
  return { hop: hop * h, lean: -dir * lean * (0.75 + 0.25 * h), squash: u < 0.2 ? 0.08 * (1 - u / 0.2) : -0.025 * h };
}
/** a <Card> that can lean and squash about the ground point under it (pos y = hop; shadowY = ground) */
export const RunCard: React.FC<CardProps & { lean?: number; squash?: number }> = ({ lean = 0, squash = 0, ...p }) => {
  const [x, , z] = p.pos, gy = p.shadowY ?? p.pos[1];
  return (
    <group position={[x, gy, z]} rotation-z={lean} scale={[1 + squash * 0.6, 1 - squash, 1]}>
      <group position={[-x, -gy, -z]}><Card {...p} /></group>
    </group>
  );
};

/** a cartoon dust puff (three brush blobs, one inked contour), drawn once */
const puffTex = () => paintTex("hk-puff", 256, 160, (g) => {
  const B3: [number, number, number, number][] = [[72, 104, 46, 36], [128, 84, 58, 50], [186, 104, 44, 34]];
  const shapes = B3.map(([x, y, a, b], i) => BR.blob(x, y, a, b, { wob: 0.07, seed: i + 3 }));
  shapes.forEach((p, i) => BR.outline(g, p, { w: 7, seed: 11 + i, color: "#6b5a44", heavy: Math.PI * 0.4 }));
  shapes.forEach((p) => BR.fill(g, p, "#f3ead6"));
  BR.fill(g, BR.blob(150, 112, 70, 22, { wob: 0.08, seed: 9 }), "#e2d5ba");
});
export type Puff = { pos: V3; age: number; size?: number };
const PUFF_LIFE = 7, PUFF_POOL = 16;
/** dust puffs kicked up where a runner lands: grow and fade over PUFF_LIFE frames, turned to the camera */
export const DustPuffs: React.FC<{ puffs: Puff[] }> = ({ puffs }) => {
  const st = useStage();
  const o = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 0.625).translate(0, 0.28, 0), tex = puffTex();
    return Array.from({ length: PUFF_POOL }, () => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.layers.set(NOINK); m.renderOrder = 3; m.frustumCulled = false;
      return m;
    });
  }, []);
  const q = camQuat(st.cam, new THREE.Quaternion());
  o.forEach((m, i) => {
    const p = puffs[i];
    m.visible = !!p && p.age >= 0 && p.age < PUFF_LIFE;
    if (!m.visible || !p) return;
    const u = p.age / PUFF_LIFE, k = (p.size ?? 0.6) * (0.45 + 0.75 * (1 - (1 - u) ** 2));
    m.position.set(p.pos[0], p.pos[1], p.pos[2]); m.quaternion.copy(q); m.scale.set(k, k, k);
    (m.material as THREE.MeshBasicMaterial).opacity = 1 - u ** 1.6;
  });
  return <group>{o.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</group>;
};

// ---------------------------------------------------------------- the outgoing president (a generic extra)
export const OutgoingPresident: React.FC<{ pos: V3; expr: ExtraExpr; lean?: number; look?: number; ground?: number }> = ({ pos, expr, lean = 0, look = 0, ground = 0 }) => {
  const person: CrowdPerson = { id: "manGrey", outfit: "suit", pose: "stand", expr, pos, variant: 1, look, shadow: pos[1] - ground > 0.2 ? 0 : 1 };
  return (
    <group position={[pos[0], ground, pos[2]]} rotation-z={lean}>
      <group position={[-pos[0], -ground, -pos[2]]}><Crowd people={[person]} cull={false} maxNear={1} /></group>
    </group>
  );
};

// ---------------------------------------------------------------- wall clock
const FACE = 512, FR = 236;
const faceTex = () => paintTex("hk-clock-face", FACE, FACE, (g) => {
  const c = FACE / 2;
  const face = BR.blob(c, c, FR, FR * 0.99, { wob: 0.01, seed: 3 });
  BR.fill(g, face, "#f7f0dc");
  BR.outline(g, face, { w: 13, seed: 4, color: INKC, heavy: Math.PI * 0.35 });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU, big = i % 5 === 0, r0 = FR - (big ? 34 : 22), r1 = FR - 12;
    if (big) BR.stroke(g, [[c + Math.sin(a) * r0, c - Math.cos(a) * r0], [c + Math.sin(a) * r1, c - Math.cos(a) * r1]], { w: 9, color: INKC, taper: [0.2, 0.2], seed: 10 + i });
    else BR.dab(g, c + Math.sin(a) * (r1 - 4), c - Math.cos(a) * (r1 - 4), 2.6, 2.6, INKC, 70 + i);
  }
  g.font = `58px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INKC;
  const r = BR.rng(9);
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * TAU, rr = FR - 76;
    g.save(); g.translate(c + Math.sin(a) * rr, c - Math.cos(a) * rr + 3); g.rotate((r() - 0.5) * 0.12);
    g.fillText(String(h), 0, 0); g.restore();
  }
});
/** hand pointing up, pivot at (32, 452) of a 64 x 512 canvas */
const handTex = (kind: "h" | "m") => paintTex(`hk-clock-hand-${kind}`, 64, 512, (g) => {
  const tip = kind === "h" ? 176 : 50, w = kind === "h" ? 24 : 15;
  BR.stroke(g, [[32, 486], [32, 452], [32, (452 + tip) / 2], [32, tip]], { w, color: INKC, taper: [0.08, 0.45], tip: 0.3, seed: kind === "h" ? 3 : 5 });
});
/** motion smear behind a fast minute hand: a faint brushed fan over the 140 deg the hand just swept */
const smearTex = () => paintTex("hk-clock-smear", FACE, FACE, (g) => {
  const c = FACE / 2, R = FR * 0.86, a0 = (-140 - 90) * Math.PI / 180, a1 = -Math.PI / 2;
  const fan: [number, number][] = [[c, c], ...BR.wobble(arcFan(c, R, a0, a1), 2, 4, false)];
  BR.fill(g, fan, "rgba(36,24,16,0.22)");
  for (let i = 0; i < 7; i++) {
    const rr = R * (0.35 + 0.1 * i), b0 = a1 - (0.5 + 0.25 * i) * 1.6;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 16; k++) { const t = b0 + ((a1 - b0) * k) / 16; pts.push([c + Math.cos(t) * rr, c + Math.sin(t) * rr]); }
    BR.stroke(g, pts, { w: 7, color: "rgba(36,24,16,0.35)", taper: [0.8, 0.05], seed: 30 + i });
  }
});
function arcFan(c: number, R: number, a0: number, a1: number) {
  const out: [number, number][] = [];
  for (let k = 0; k <= 30; k++) { const t = a0 + ((a1 - a0) * k) / 30; out.push([c + Math.cos(t) * R, c + Math.sin(t) * R]); }
  return out;
}
/** clock on a wall (local +z faces the room). hours: 12 = up (any real number, e.g. 8 -> 32 for a whole day);
 *  spin 0..1 = minute-hand blur (the crisp hand hides above 0.6) */
export const WallClock: React.FC<{ pos: V3; rotY?: number; R?: number; hours: number; spin?: number }> = ({ pos, rotY = 0, R = 0.38, hours, spin = 0 }) => {
  const m = useMemo(() => ({
    face: new THREE.MeshStandardMaterial({ map: faceTex(), roughness: 0.6 }),
    hour: new THREE.MeshStandardMaterial({ map: handTex("h"), transparent: true, alphaTest: 0.4, roughness: 0.5 }),
    min: new THREE.MeshStandardMaterial({ map: handTex("m"), transparent: true, alphaTest: 0.4, roughness: 0.5 }),
    smear: new THREE.MeshBasicMaterial({ map: smearTex(), transparent: true, depthWrite: false }),
    rim: std("#4a2e18", 0.42, 0.1), cap: std("#c9a24c", 0.3, 0.9),
  }), []);
  const g = useMemo(() => {
    const h = 1.09 * R;
    return {
      hand: new THREE.PlaneGeometry(h * 0.125, h).translate(0, 0.383 * h, 0),
      face: new THREE.CircleGeometry(R, 64), rim: new THREE.TorusGeometry(R, R * 0.08, 10, 64),
      back: new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.05, 48).rotateX(Math.PI / 2), smear: new THREE.PlaneGeometry(2 * R, 2 * R),
      cap: new THREE.CylinderGeometry(R * 0.06, R * 0.06, 0.02, 16).rotateX(Math.PI / 2),
    };
  }, [R]);
  const th = (((hours % 12) + 12) % 12) / 12 * TAU, tm = (((hours % 1) + 1) % 1) * TAU, sp = clamp01(spin);
  m.smear.opacity = sp;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.back} material={m.rim} position-z={0.01} castShadow />
      <mesh geometry={g.face} material={m.face} position-z={0.037} />
      <mesh geometry={g.rim} material={m.rim} position-z={0.04} castShadow />
      <mesh geometry={g.smear} material={m.smear} position-z={0.044} rotation-z={-tm} visible={sp > 0.02} layers={NOINK_L} renderOrder={3} />
      <mesh geometry={g.hand} material={m.min} position-z={0.048} rotation-z={-tm} visible={sp < 0.6} layers={NOINK_L} />
      <mesh geometry={g.hand} material={m.hour} position-z={0.052} rotation-z={-th} layers={NOINK_L} />
      <mesh geometry={g.cap} material={m.cap} position-z={0.058} layers={NOINK_L} />
    </group>
  );
};

// ---------------------------------------------------------------- police lineup
/** suspects stand at x (left -> right), soles at z; the chart wall is the plane z = 0 */
export const LINEUP = { xs: [-1.2, -0.6, 0, 0.6, 1.2], z: 0.42, wallW: 8, wallH: 4.6 };
const PX = 300;   // texture px per metre
const lineupWallTex = () => paintTex("hk-lineup-wall", LINEUP.wallW * PX, LINEUP.wallH * PX, (g) => {
  const W = LINEUP.wallW * PX, H = LINEUP.wallH * PX, X = (x: number) => (x + LINEUP.wallW / 2) * PX, Y = (y: number) => H - y * PX;
  g.fillStyle = "#c2c7bd"; g.fillRect(0, 0, W, H);
  const r = BR.rng(7);
  for (let i = 0; i < 80; i++) { g.globalAlpha = 0.05 + r() * 0.07; BR.dab(g, r() * W, r() * H, 70 + r() * 170, 30 + r() * 90, r() < 0.55 ? "#8f9589" : "#e3e6dd", i + 1, r() * 3, 0.25); }
  g.globalAlpha = 1;
  // a dark band along the top: the chart reads as a lit strip, the ceiling falls away into shade
  g.fillStyle = "#3a3d40"; g.fillRect(0, 0, W, Y(3.25));
  BR.stroke(g, [[0, Y(3.25)], [W / 2, Y(3.25) + 4], [W, Y(3.25) - 2]], { w: 14, color: INKC, taper: [0, 0], jit: 0.2, seed: 3 });
  // height lines every 3 in from 3' to 7'6": feet bold, half feet medium, quarters thin
  for (let inch = 36; inch <= 90; inch += 3) {
    const y = Y(inch * 0.0254), foot = inch % 12 === 0, half = inch % 6 === 0;
    BR.stroke(g, [[X(-3.95), y + (r() - 0.5) * 3], [X(-1.2), y + (r() - 0.5) * 3], [X(1.2), y + (r() - 0.5) * 3], [X(3.95), y + (r() - 0.5) * 3]],
      { w: foot ? 10 : half ? 5.5 : 2.8, color: INKC, taper: [0.01, 0.01], jit: 0.22, seed: inch, smooth: false });
  }
  // feet marks in the channel font, in the gaps of the line-up and at both sides
  const label = (txt: string, x: number, y: number, s: number, seed: number) => {
    const q = BR.rng(seed);
    g.save(); g.translate(X(x), Y(y)); g.rotate((q() - 0.5) * 0.06);
    g.font = `${s}px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = s * 0.12; g.strokeStyle = "#c2c7bd"; g.strokeText(txt, 0, s * 0.06);
    g.fillStyle = INKC; g.fillText(txt, 0, s * 0.06); g.restore();
  };
  for (const ft of [3, 4, 5, 6, 7]) for (const x of [-3.0, -1.64, -0.9, -0.3, 0.3, 0.9, 1.64, 3.0]) label(`${ft}'`, x, ft * 0.3048 + 0.075, 58, ft * 17 + Math.round(x * 10));
  // suspect numbers above the heads
  LINEUP.xs.forEach((x, i) => label(String(i + 1), x, 2.62, 150, 300 + i));
});
export const LINEUP_RIG = { look: "bank" as const, keyColor: "#f4f7ff", keyI: 3.6, sunWorld: [0.06, 1, 0.38] as V3, target: [0, 1, 0.4] as V3, shadowSize: 4,
  sky: "#6a707c", ground: "#141518", fillI: 0.42, bg: "#0b0c10", fog: undefined, envI: 0.2 };
export const LineupRoom: React.FC<{ rig?: boolean }> = ({ rig = true }) => {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: lineupWallTex(), roughness: 0.85 }), []);
  const floor = usePBR({ albedo: "textures/brushed_concrete/color.jpg", normal: "textures/brushed_concrete/normal_gl.jpg", arm: "textures/brushed_concrete/arm.jpg", repeat: [5, 4], metalness: 0, color: "#6a6a6e" });
  return (
    <group>
      {rig ? <LookRig {...LINEUP_RIG} /> : null}
      <mesh material={wall} position={[0, LINEUP.wallH / 2, 0]} receiveShadow><planeGeometry args={[LINEUP.wallW, LINEUP.wallH]} /></mesh>
      {floor ? <mesh material={floor} rotation-x={-Math.PI / 2} position={[0, 0, 4]} receiveShadow><planeGeometry args={[LINEUP.wallW, 8]} /></mesh> : null}
      {/* harsh top light: one hard lamp over each suspect, pooling on the chart */}
      {LINEUP.xs.map((x) => <pointLight key={x} color="#eef2ff" intensity={7} distance={4.2} decay={2} position={[x, 3.05, 0.5]} />)}
    </group>
  );
};

// ---------------------------------------------------------------- White House windows blowing out
/** glass centres / sizes of the north facade sash windows (21: 11 upper, 10 on the state floor) */
export const WH_WINDOWS: { p: V3; w: number; h: number }[] = (() => {
  const out: { p: V3; w: number; h: number }[] = [];
  for (let i = 0; i < WHL.bays; i++) {
    out.push({ p: [bayX(i), 8.1, 0.03], w: 1.64, h: 2.44 });
    if (i !== 5) out.push({ p: [bayX(i), 3.55, 0.03], w: 1.64, h: 3.04 });
  }
  return out;
})();
/** local pop frame per window: a shuffled cascade between t0 and t1 (then the fanlight, then the porch lantern) */
export function blowoutSchedule(t0: number, t1: number, seed = 3) {
  const n = WH_WINDOWS.length, idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => hash(a, seed) - hash(b, seed));
  const pops = new Array<number>(n);
  idx.forEach((w, k) => { pops[w] = Math.round(t0 + ((t1 - t0) * k) / (n - 1)); });
  return { pops, fan: t1 + 1, lantern: t1 + 2 };
}
const sparkTex = () => paintTex("hk-spark", 128, 32, (g) => {
  BR.stroke(g, [[6, 16], [70, 16], [120, 16]], { w: 18, color: "#ffffff", taper: [0.9, 0.08], tip: 0.05, jit: 0.1, seed: 2 });
});
const LIT = new THREE.Color(2.5, 1.65, 0.75), DEAD = new THREE.Color(0.02, 0.022, 0.04), HOT = new THREE.Color(9, 8, 6.5);
const SPARKS_PER = 22, SPARK_CAP = 600, G = 0.04;
const _q = new THREE.Quaternion(), _qz = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _R = new THREE.Vector3(), _U = new THREE.Vector3();
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
/** state of a light popping at `pop` (local frame t): 1 lit, flicker before, white-hot at the pop, then dead */
function lampState(t: number, pop: number, i: number) {
  const u = t - pop;
  if (u < -5) return { c: LIT, k: 1 + 0.06 * Math.sin(t * 0.9 + i), s: 1 };
  if (u < 0) return { c: hash(i * 7 + t, 4) < 0.45 ? DEAD : LIT, k: 1, s: 1 };
  if (u === 0) return { c: HOT, k: 1, s: 1.1 };
  if (u === 1) return { c: LIT, k: 1.6, s: 1.04 };
  return { c: DEAD, k: 1, s: 1 };
}
export const WindowBlowout: React.FC<{ t: number; pops: number[]; fan: number; lantern: number }> = ({ t, pops, fan, lantern }) => {
  const st = useStage();
  const o = useMemo(() => {
    const n = WH_WINDOWS.length;
    const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n);
    WH_WINDOWS.forEach((w, i) => { win.setMatrixAt(i, mtx(w.p, 0, [w.w, w.h, 1])); win.setColorAt(i, LIT); });
    win.layers.set(NOINK); win.frustumCulled = false;
    const fanM = new THREE.MeshBasicMaterial({ color: "#ffffff" }), lanM = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    const fanMesh = new THREE.Mesh(new THREE.CircleGeometry(1.17, 24, 0, Math.PI), fanM); fanMesh.position.set(0, WHL.plinth + 3.72, 0.19); fanMesh.layers.set(NOINK);
    const lanMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.33, 1.04, 10), lanM); lanMesh.position.set(0, 8.55, 6.0); lanMesh.layers.set(NOINK);
    const spark = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), SPARK_CAP);
    for (let i = 0; i < SPARK_CAP; i++) { spark.setMatrixAt(i, _m.makeScale(0, 0, 0)); spark.setColorAt(i, _c.setRGB(0, 0, 0)); }
    spark.layers.set(NOINK); spark.frustumCulled = false; spark.renderOrder = 5; spark.count = 0;
    return { win, fanMesh, fanM, lanMesh, lanM, spark };
  }, []);
  // windows
  WH_WINDOWS.forEach((w, i) => {
    const s = lampState(t, pops[i], i);
    o.win.setColorAt(i, _c.copy(s.c).multiplyScalar(s.k));
    o.win.setMatrixAt(i, _m.compose(_p.set(...w.p), _q.identity(), _s.set(w.w * s.s, w.h * s.s, 1)));
  });
  o.win.instanceMatrix.needsUpdate = true; if (o.win.instanceColor) o.win.instanceColor.needsUpdate = true;
  const fs = lampState(t, fan, 91), ls = lampState(t, lantern, 92);
  o.fanM.color.copy(fs.c).multiplyScalar(fs.k); o.lanM.color.copy(ls.c).multiplyScalar(ls.k * 1.2);
  // sparks: each pop throws brush streaks out of the window, falling under gravity, white-hot -> orange -> gone
  const q = camQuat(st.cam, _q.clone());
  _R.set(1, 0, 0).applyQuaternion(q); _U.set(0, 1, 0).applyQuaternion(q);
  const src: { p: V3; w: number; h: number; pop: number; id: number }[] = WH_WINDOWS.map((w, i) => ({ ...w, pop: pops[i], id: i }));
  src.push({ p: [0, WHL.plinth + 4.2, 0.2], w: 2.2, h: 0.9, pop: fan, id: 91 }, { p: [0, 8.55, 6.0], w: 0.6, h: 0.9, pop: lantern, id: 92 });
  let n = 0;
  for (const w of src) {
    const a0 = t - w.pop;
    if (a0 < 0 || a0 > 16) continue;
    for (let k = 0; k < SPARKS_PER && n < SPARK_CAP; k++) {
      const h = (s: number) => hash(w.id * 53 + k * 7.3, s), life = 7 + 9 * h(4);
      if (a0 > life) continue;
      const sp = 0.22 + 0.42 * h(5), dx = (h(1) - 0.5) * 1.7, dy = 0.15 + 1.0 * h(2), dz = 0.5 + 0.9 * h(3), L = Math.hypot(dx, dy, dz);
      const vx = (dx / L) * sp, vy0 = (dy / L) * sp, vz = (dz / L) * sp, a = a0 + 0.5;
      const ox = w.p[0] + (h(6) - 0.5) * w.w * 0.8, oy = w.p[1] + (h(7) - 0.5) * w.h * 0.6, oz = w.p[2] + 0.05;
      const px = ox + vx * a, py = oy + vy0 * a - 0.5 * G * a * a, pz = oz + vz * a, vy = vy0 - G * a;
      const vr = vx * _R.x + vy * _R.y + vz * _R.z, vu = vx * _U.x + vy * _U.y + vz * _U.z;
      const ang = Math.atan2(vu, vr), vs = Math.hypot(vr, vu), len = 0.25 + vs * 2.6, k1 = a0 / life;
      _qz.setFromAxisAngle(_z, ang);
      const dirx = vr === 0 && vu === 0 ? 0 : (vr * _R.x + vu * _U.x) / (vs || 1), diry = (vr * _R.y + vu * _U.y) / (vs || 1), dirz = (vr * _R.z + vu * _U.z) / (vs || 1);
      _m.compose(_p.set(px - dirx * len * 0.45, py - diry * len * 0.45, pz - dirz * len * 0.45), _q.copy(q).multiply(_qz), _s.set(len * 1.7, 0.3 + 0.12 * h(8), 1));
      o.spark.setMatrixAt(n, _m);
      const fade = (1 - k1) ** 1.3;
      o.spark.setColorAt(n, _c.setRGB(6 * fade, (4.6 - 3.2 * k1) * fade, (3.2 - 3.1 * Math.min(1, k1 * 1.6)) * fade));
      n++;
    }
  }
  o.spark.count = n; o.spark.visible = n > 0;
  o.spark.instanceMatrix.needsUpdate = true; if (o.spark.instanceColor) o.spark.instanceColor.needsUpdate = true;
  // a flash lighting the facade around the latest pop
  let last = -1, lastAge = 99;
  src.forEach((w, i) => { const a = t - w.pop; if (a >= 0 && a < lastAge) { lastAge = a; last = i; } });
  const flash = last >= 0 && lastAge < 3 ? [1, 0.45, 0.15][lastAge] : 0, fp = last >= 0 ? src[last].p : [0, 0, 0];
  return (
    <group>
      <primitive object={o.win} dispose={null} />
      <primitive object={o.fanMesh} dispose={null} />
      <primitive object={o.lanMesh} dispose={null} />
      <primitive object={o.spark} dispose={null} />
      <pointLight color="#ffd6a0" intensity={flash * 900} distance={22} decay={2} position={[fp[0], fp[1], fp[2] + 2.5]} />
    </group>
  );
};
