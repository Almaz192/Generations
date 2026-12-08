// Video 02, Gen Z world: the president's room at the White House, Gen Z edition (location of the vlog
// "A DAY IN THE LIFE OF THE PRESIDENT"). Classic White House bones: cream panelled walls with mouldings, a tall window
// with gold drapes and the (generic, brush-drawn) Washington Monument outside, a heavy wooden desk, a hanging US flag,
// a chandelier. Gen Z on top: pink / purple LED strips, a ring light (video-01 RingLight), a neon heart, a fluffy oval rug,
// a tufted pink bed, an iced matcha with a pink straw, a pom-pom pen that signs an executive order.
//   <VlogSet t beats? />   t = local frame of the vlog; beats = VLOG_BEATS (5AM ring light flicks on, signing ...)
//   VLOG.*                 world coordinates + camera suggestions per vlog segment (am5 / matcha / sign / wide)
// World (metres, y up): she stands at VLOG.mark facing +z, the ring light 1.25 m in front of her (camera looks back
// through it). Room x -2.4..2.4, z -2 (back wall, window) .. 3, ceiling 3. Desk in the back-left corner turned to the room.
// Realistic-but-light: CC0 1K textures and models already in public/assets (no new downloads); the rest is code.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useThree } from "@react-three/fiber";
import { useGLB, usePBR, useSceneState, PBRSet } from "../../../../engine/assets";
import { NOINK } from "../../../../engine/ink";
import { LookRig } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { RingLight } from "../../../gen01/locations/StreamRoom";
import { useScreenRes } from "../../../gen01/locations/PhoneScreens";
import { paintTex } from "../../../gen01/paint";
import { B, C, DISPLAY, HAND, INK, PAPER, Pt, clamp01, easeOut, rect, rrect, sparkle, text } from "../../../gen01/locations/genz/draw";
import { GZ, PENHAND, drawPenHand, drawSignature, signatureAt } from "./draw2";
import { NOINK_L, cardMat, useDrawTexture, worldCard } from "./tex";

// ---------------------------------------------------------------- beats + coordinates
/** vlog beats in local frames (30 fps): title appears, the three clips (5AM / matcha / signing stuff), end */
export type VlogBeats = { title: number; am5: number; matcha: number; sign: number; end: number; signDur: number };
export const VLOG_BEATS: VlogBeats = { title: 0, am5: 3, matcha: 40, sign: 78, end: 124, signDur: 30 };
export const vlogBeats = (b?: Partial<VlogBeats>): VlogBeats => ({ ...VLOG_BEATS, ...(b ?? {}) });

const DESK = { pos: [-1.45, 0, -0.78] as V3, yaw: 0.94, w: 1.5, d: 0.76, h: 0.78 };
/** desk-local point -> world (desk local: x along the top, +z = the front facing the room, y up from the floor) */
export const deskW = (l: V3): V3 => {
  const c = Math.cos(DESK.yaw), s = Math.sin(DESK.yaw);
  return [DESK.pos[0] + c * l[0] + s * l[2], DESK.pos[1] + l[1], DESK.pos[2] - s * l[0] + c * l[2]];
};
const PAPER_L: V3 = [-0.05, DESK.h + 0.0015, 0.06], PAPER_YAW = 0.1, PAPER_SIZE = [0.21, 0.27] as const;
const CUP_L: V3 = [0.44, DESK.h, 0.12];
export const VLOG = {
  mark: [0, 0, 0] as V3,
  ring: [0, 1.52, 1.25] as V3,
  room: { x: [-2.4, 2.4] as [number, number], z: [-2, 3] as [number, number], h: 3 },
  window: [-0.95, 1.55, -2] as V3,
  cup: deskW([CUP_L[0], CUP_L[1] + 0.07, CUP_L[2]]),
  paper: deskW(PAPER_L),
  flag: [0.5, 0, -1.72] as V3,
  /** camera suggestions per vlog clip (DOF focus + blur in px). Handheld wobble: vlogCam() in shots.tsx */
  cams: {
    am5: { pos: [0.02, 1.58, 2.3] as V3, look: [0, 1.4, 0] as V3, fov: 40, focus: [0, 1.4, 0] as V3, blur: 14 },
    // from behind the desk, looking out into the room: the cup sharp, her + the ring light + LEDs as bokeh behind it
    matcha: { pos: deskW([0.56, 0.97, -0.3]), look: deskW([CUP_L[0] + 0.03, 0.865, CUP_L[2]]), fov: 36, focus: deskW([CUP_L[0], 0.86, CUP_L[2]]), blur: 16 },
    // over her shoulder onto the executive order: the signature line + the pom-pom pen hand
    sign: { pos: deskW([0.02, 1.25, -0.52]), look: deskW([-0.14, 0.785, -0.03]), fov: 38, focus: deskW([-0.12, 0.785, -0.05]), blur: 11 },
    wide: { pos: [1.7, 1.75, 2.7] as V3, look: [-0.5, 1.15, -0.9] as V3, fov: 46, focus: [0, 1.2, 0] as V3, blur: 4 },
  },
};

/** neon room light: warm-white key = the ring light on her, purple / pink fill (same rig as video 01's stream room) */
export const VlogRig: React.FC<{ keyI?: number }> = ({ keyI = 0.75 }) => (
  <LookRig look="interior" sunWorld={[0.08, 0.28, 1]} target={[0, 1, 0]} keyI={keyI} fillI={0.5} sky="#7a5cff" ground="#2a1640" bg="#120a26" fog={["#2a1450", 15, 120]} envI={0.55} shadowSize={4} />
);
/** neon grade halfway to interior: keeps her skin from going red under the pink light */
export const VLOG_GRADE = { from: "neon" as const, to: "interior" as const, t: 0.45 };

// ---------------------------------------------------------------- materials
const TX = (name: string, rx: number, ry: number, extra: Partial<PBRSet> = {}): PBRSet => ({
  albedo: `textures/${name}/color.jpg`, normal: `textures/${name}/normal_gl.jpg`, arm: `textures/${name}/arm.jpg`, repeat: [rx, ry], metalness: 0, ...extra,
});
const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const glow = (color: string, intensity: number) => new THREE.MeshStandardMaterial({ color: "#000000", emissive: color, emissiveIntensity: intensity, roughness: 1 });

// ---------------------------------------------------------------- environment: the room's own lights (PMREM once)
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function roomEnv(gl: THREE.WebGLRenderer) {
  let t = envCache.get(gl);
  if (t) return t;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color("#2a1a3c"), side: THREE.BackSide }));
  box.position.set(0, 1.5, 0.5); s.add(box);
  const strip = (c: string, k: number, w: number, h: number, d: number, p: V3) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(...p); s.add(m); };
  strip("#ff4fc0", 6, 4.7, 0.06, 0.06, [0, 2.8, -1.95]);
  strip("#8a4dff", 5, 0.06, 0.06, 5, [-2.35, 2.8, 0.5]);
  strip("#8a4dff", 5, 0.06, 0.06, 5, [2.35, 2.8, 0.5]);
  strip("#6f8cff", 2.2, 1.0, 1.8, 0.02, [-0.95, 1.55, -1.98]); // window
  strip("#ffd9a0", 3, 0.5, 0.3, 0.5, [0.35, 2.4, -1.05]);       // chandelier
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3ee").multiplyScalar(8) }));
  ring.position.set(0, 1.52, 1.25); s.add(ring);
  const pm = new THREE.PMREMGenerator(gl);
  t = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  envCache.set(gl, t);
  return t;
}
const RoomEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.55 }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `vlog-room|${intensity}`, () => ({ environment: roomEnv(gl), environmentIntensity: intensity }));
  return null;
};

// ---------------------------------------------------------------- brush-drawn textures
const K = 2;
/** the view out of the window: pre-dawn sky in flat bands, the Monument with its red lights, trees, the lawn (500 x 900) */
const windowView = () => paintTex("gz02-window-view", 500 * K, 900 * K, (g) => {
  g.scale(K, K);
  const bands: [number, string][] = [[0, "#1b1a4a"], [260, "#2c2470"], [430, "#5a3494"], [560, "#a6519e"], [640, "#ef8a9c"]];
  bands.forEach(([y, col], i) => B.fill(g, B.wobble(rect(-20, y, 540, 900 - y), 3, 10 + i), col));
  const R = B.rng(4);
  for (let i = 0; i < 26; i++) B.dab(g, R() * 500, R() * 380, 1.2 + R() * 2, 1.2 + R() * 2, i % 5 ? "#ffffff" : C.gold, 20 + i);
  B.fill(g, B.blob(380, 130, 36, 36, { seed: 50, wob: 0.03 }), "#fff3d6"); // moon
  B.fill(g, B.blob(394, 120, 32, 32, { seed: 51, wob: 0.03 }), "#1b1a4a");
  // the Monument: a tall white obelisk with a pyramid top
  const mx = 300;
  const ob = B.wobble([[mx - 22, 760], [mx - 15, 300], [mx, 262], [mx + 15, 300], [mx + 22, 760]], 0.8, 60);
  B.fill(g, ob, "#f3e9f2");
  B.fill(g, B.wobble([[mx + 2, 268], [mx + 15, 300], [mx + 22, 760], [mx + 6, 760]], 0.5, 61), "#d6c4e6");
  B.outline(g, ob, { w: 3, seed: 62, color: INK, k: 0.3 });
  B.dab(g, mx - 6, 312, 4, 4, C.red, 63); B.dab(g, mx + 7, 314, 4, 4, C.red, 64);
  // trees and the lawn
  for (let i = 0; i < 9; i++) { const x = -20 + i * 66 + (i % 2) * 18; B.fill(g, B.blob(x, 760 - (i % 3) * 14, 46 + (i % 2) * 12, 40, { seed: 70 + i, wob: 0.1 }), i % 2 ? "#2a2058" : "#251c4e"); }
  B.fill(g, B.wobble(rect(-20, 780, 540, 140), 3, 80), "#2f2a5a");
  for (let i = 0; i < 7; i++) B.dab(g, 30 + i * 72, 800 + (i % 2) * 20, 3, 3, "#ffe6a8", 81 + i); // path lights
});
/** the US flag (public-domain design, brush-drawn): 13 stripes, 50 star dabs (380 x 200) */
const flagTex = () => paintTex("gz02-flag", 380 * K, 200 * K, (g) => {
  g.scale(K, K);
  const sh = 200 / 13;
  g.fillStyle = "#f6f0e6"; g.fillRect(0, 0, 380, 200);
  for (let i = 0; i < 13; i += 2) B.fill(g, B.wobble(rect(-4, i * sh, 390, sh), 0.4, 10 + i), "#c8283a");
  B.fill(g, B.wobble(rect(-4, -4, 156, sh * 7 + 4), 0.4, 30), "#283a7a");
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
    const x = 13 + c * 25 + (r % 2 ? 12.5 : 0), y = 9 + r * 11.2;
    B.dab(g, x, y, 3, 3, "#f6f0e6", 40 + r * 7 + c, r + c);
  }
});
/** the executive order on the desk (420 x 540 design), signed up to `p` */
function drawOrder(g: CanvasRenderingContext2D, p: number) {
  g.fillStyle = PAPER; g.fillRect(0, 0, 420, 540);
  // our own eagle-ish crest: a star in a gold ring (no official seal)
  const ring = B.blob(210, 66, 34, 34, { seed: 3, wob: 0.03 });
  B.fill(g, ring, C.gold); B.outline(g, ring, { w: 3, seed: 4, color: INK });
  sparkle(g, 210, 66, 20, "#ffffff", 5);
  text(g, "EXECUTIVE ORDER", 210, 130, { size: 38, font: DISPLAY, color: "#283a7a", align: "center" });
  text(g, "no. 001  ·  effective immediately", 210, 162, { size: 19, color: "#6d675e", align: "center" });
  const lines = ["the vibes of this nation are hereby", "declared immaculate. matcha is now", "a food group. every meeting that could", "have been a text is now a text.", "bedtime is a social construct."];
  lines.forEach((s, i) => text(g, s, 40, 206 + i * 34, { size: 20, color: "#3b3346" }));
  text(g, "signed,", 40, 404, { size: 20, color: "#6d675e" });
  B.stroke(g, [[110, 478], [370, 476]], { w: 2, seed: 9, color: "#9a93a6", taper: [0.05, 0.05] });
  text(g, "x", 96, 470, { size: 22, color: "#9a93a6" });
  drawSignature(g, p);
  if (p >= 1) { const hx = 370, hy = 440; B.fill(g, B.wobble(B.smooth([[hx, hy + 10], [hx - 12, hy - 2], [hx - 6, hy - 12], [hx, hy - 5], [hx + 6, hy - 12], [hx + 12, hy - 2]], true, 1), 0.4, 12), GZ.pink); }
}
const PEN_MPU = 0.14 / 330; // metres per design unit of the pen hand (pen ~14 cm)
const penHandTex = () => paintTex("gz02-penhand", PENHAND.w * 2, PENHAND.h * 2, (g) => { g.scale(2, 2); drawPenHand(g); });
/** matcha marbling around the cup (the cup's side texture, scrolls slowly): green over milk, wobbly swirls (512 x 256) */
const matchaTex = () => {
  const t = paintTex("gz02-matcha", 512, 256, (g) => {
    g.fillStyle = "#f2ede0"; g.fillRect(0, 0, 512, 256);
    B.fill(g, B.wobble(B.smooth([[-20, 0], [532, 0], [532, 96], [440, 118], [330, 92], [220, 126], [120, 96], [-20, 120]], true, 2), 4, 3), GZ.matcha);
    for (let i = 0; i < 6; i++) { const x = 20 + i * 86; B.stroke(g, [[x, 100], [x + 20, 140], [x + 6, 176], [x + 30, 210]], { w: 9 - (i % 3) * 2, seed: 10 + i, color: "#a9cf7a", taper: [0.1, 0.4] }); }
    B.fill(g, B.wobble(rect(-20, 0, 552, 30), 2, 20), "#7fb14b");
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

// ---------------------------------------------------------------- shell: walls with mouldings, floor, ceiling, crown + LEDs
const Shell: React.FC<{ ledK: number }> = ({ ledK }) => {
  const [x0, x1] = VLOG.room.x, [z0, z1] = VLOG.room.z, H = VLOG.room.h, W = x1 - x0, D = z1 - z0;
  const floor = usePBR(TX("wood_floor", W / 1.7, D / 1.7, { normalScale: 0.8, color: "#c9a88a" }));
  const wallBack = usePBR(TX("painted_plaster_wall", W / 2, H / 2, { color: "#f6eee2", normalScale: 0.4 }));
  const wallSide = usePBR(TX("painted_plaster_wall", D / 2, H / 2, { color: "#f6eee2", normalScale: 0.4 }));
  const m = useMemo(() => ({ ceil: std("#efe6dc", 0.9), trim: std("#fbf6ee", 0.45), ledPink: glow("#ff3fb0", 4.5), ledPurple: glow("#8a4dff", 4.5) }), []);
  m.ledPink.emissiveIntensity = 4.5 * ledK; m.ledPurple.emissiveIntensity = 4.5 * ledK;
  // moulding frames: [x, y, w, h] on the back wall (skip the window); side walls get the rails only
  const frames = useMemo(() => {
    const out: [number, number, number, number][] = [];
    [[-2.2, -1.7], [-0.2, 0.25], [0.6, 2.25]].forEach(([a, b]) => { out.push([a, 1.2, b - a, 1.4]); out.push([a, 0.24, b - a, 0.56]); });
    return out;
  }, []);
  const mould = (x: number, y: number, w: number, h: number, z: number, k: string) => {
    const t = 0.035;
    return (
      <group key={k} position={[0, 0, z]}>
        <mesh material={m.trim} position={[x + w / 2, y + h, 0]} castShadow><boxGeometry args={[w, t, t * 0.6]} /></mesh>
        <mesh material={m.trim} position={[x + w / 2, y, 0]} castShadow><boxGeometry args={[w, t, t * 0.6]} /></mesh>
        <mesh material={m.trim} position={[x, y + h / 2, 0]} castShadow><boxGeometry args={[t, h + t, t * 0.6]} /></mesh>
        <mesh material={m.trim} position={[x + w, y + h / 2, 0]} castShadow><boxGeometry args={[t, h + t, t * 0.6]} /></mesh>
      </group>
    );
  };
  if (!floor || !wallBack || !wallSide) return null;
  return (
    <group>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[0, 0, (z0 + z1) / 2]} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      <mesh material={m.ceil} rotation-x={Math.PI / 2} position={[0, H, (z0 + z1) / 2]}><planeGeometry args={[W, D]} /></mesh>
      <mesh material={wallBack} position={[0, H / 2, z0]} receiveShadow><planeGeometry args={[W, H]} /></mesh>
      <mesh material={wallBack} position={[0, H / 2, z1]} rotation-y={Math.PI} receiveShadow><planeGeometry args={[W, H]} /></mesh>
      <mesh material={wallSide} position={[x0, H / 2, (z0 + z1) / 2]} rotation-y={Math.PI / 2} receiveShadow><planeGeometry args={[D, H]} /></mesh>
      <mesh material={wallSide} position={[x1, H / 2, (z0 + z1) / 2]} rotation-y={-Math.PI / 2} receiveShadow><planeGeometry args={[D, H]} /></mesh>
      {/* baseboard, chair rail, crown on all walls */}
      {[[0.07, 0.14, 0.025], [0.98, 0.05, 0.035], [H - 0.09, 0.18, 0.08]].map(([y, h, d], i) => (
        <group key={i}>
          <mesh material={m.trim} position={[0, y, z0 + d / 2]} castShadow receiveShadow><boxGeometry args={[W, h, d]} /></mesh>
          <mesh material={m.trim} position={[x0 + d / 2, y, (z0 + z1) / 2]} receiveShadow><boxGeometry args={[d, h, D]} /></mesh>
          <mesh material={m.trim} position={[x1 - d / 2, y, (z0 + z1) / 2]} receiveShadow><boxGeometry args={[d, h, D]} /></mesh>
        </group>
      ))}
      {frames.map(([x, y, w, h], i) => mould(x, y, w, h, z0 + 0.012, `f${i}`))}
      {/* LED strips tucked under the crown */}
      <mesh material={m.ledPink} position={[0, H - 0.2, z0 + 0.09]} layers={NOINK_L}><boxGeometry args={[W - 0.2, 0.014, 0.014]} /></mesh>
      <mesh material={m.ledPurple} position={[x0 + 0.09, H - 0.2, (z0 + z1) / 2]} layers={NOINK_L}><boxGeometry args={[0.014, 0.014, D - 0.2]} /></mesh>
      <mesh material={m.ledPurple} position={[x1 - 0.09, H - 0.2, (z0 + z1) / 2]} layers={NOINK_L}><boxGeometry args={[0.014, 0.014, D - 0.2]} /></mesh>
      {[-1.5, 0, 1.5].map((x) => <pointLight key={x} color="#ff4fc0" intensity={1.8 * ledK} distance={3.4} decay={2} position={[x, H - 0.3, z0 + 0.35]} />)}
      <pointLight color="#7a4dff" intensity={1.7 * ledK} distance={4.2} decay={2} position={[x0 + 0.35, H - 0.3, 0.2]} />
      <pointLight color="#7a4dff" intensity={1.7 * ledK} distance={4.2} decay={2} position={[x1 - 0.35, H - 0.3, 0.2]} />
    </group>
  );
};

// ---------------------------------------------------------------- the tall window with gold drapes
const Window: React.FC = () => {
  const velvet = usePBR(TX("velour_velvet", 2, 4, { color: "#e7b54e", normalScale: 0.8 }));
  const m = useMemo(() => ({ view: new THREE.MeshBasicMaterial({ map: windowView() }), frame: std("#fbf6ee", 0.45) }), []);
  const drape = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.62, 2.5, 48, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), tie = Math.exp(-(((y + 0.15) / 0.18) ** 2)); // gathered at the tie-back
      p.setX(i, x * (1 - 0.45 * tie));
      p.setZ(i, 0.045 * Math.sin(x * 34) * (1 - 0.5 * tie) + 0.012 * Math.sin(x * 91));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const [wx, wy, wz] = VLOG.window, ww = 1.0, wh = 1.9;
  return (
    <group position={[wx, wy, wz + 0.01]}>
      <mesh material={m.view} position-z={-0.002}><planeGeometry args={[ww, wh]} /></mesh>
      {[[-ww / 2 - 0.04, 0, 0.08, wh + 0.16], [ww / 2 + 0.04, 0, 0.08, wh + 0.16], [0, wh / 2 + 0.04, ww + 0.16, 0.08], [0, -wh / 2 - 0.04, ww + 0.16, 0.08], [0, 0.18, ww, 0.04], [0, 0, 0.035, wh]].map(([x, y, w, h], i) => (
        <mesh key={i} material={m.frame} position={[x, y, 0.03]} castShadow><boxGeometry args={[w, h, 0.06]} /></mesh>
      ))}
      {/* sill */}
      <mesh material={m.frame} position={[0, -wh / 2 - 0.1, 0.08]} castShadow receiveShadow><boxGeometry args={[ww + 0.3, 0.04, 0.16]} /></mesh>
      {velvet ? (
        <group>
          <mesh geometry={drape} material={velvet} position={[-ww / 2 - 0.22, 0.05, 0.14]} castShadow receiveShadow />
          <mesh geometry={drape} material={velvet} position={[ww / 2 + 0.22, 0.05, 0.14]} castShadow receiveShadow />
          <mesh material={velvet} position={[0, wh / 2 + 0.22, 0.16]} castShadow><boxGeometry args={[ww + 1.0, 0.26, 0.08]} /></mesh>
        </group>
      ) : null}
      <pointLight color="#6f8cff" intensity={1.2} distance={3.2} decay={2} position={[0, 0.1, 0.5]} />
    </group>
  );
};

// ---------------------------------------------------------------- flag on a pole (draped)
const Flag: React.FC = () => {
  const m = useMemo(() => ({ flag: new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.85, side: THREE.DoubleSide }), gold: std("#c9a24a", 0.3, 0.9), wood: std("#3a2418", 0.5) }), []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.9, 0.55, 36, 14);
    g.translate(0.45, -0.275, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = x / 0.9;
      // hangs from the pole: the fly end droops toward the floor, vertical folds
      const ang = 1.15 * u ** 1.3;
      const r = x * 0.75;
      p.setXYZ(i, r * Math.cos(ang) * 0.6, y - r * Math.sin(ang) * 0.9, 0.05 * Math.sin(u * 15 + y * 3) * u + 0.02 * Math.sin(y * 9) * u);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const [fx, , fz] = VLOG.flag;
  return (
    <group position={[fx, 0, fz]} rotation-y={0.5}>
      <mesh material={m.wood} position-y={0.03}><cylinderGeometry args={[0.16, 0.18, 0.06, 20]} /></mesh>
      <mesh material={m.gold} position-y={1.25} castShadow><cylinderGeometry args={[0.014, 0.016, 2.44, 10]} /></mesh>
      <mesh material={m.gold} position-y={2.5}><sphereGeometry args={[0.04, 14, 10]} /></mesh>
      <mesh geometry={geo} material={m.flag} position={[0.012, 2.4, 0]} castShadow receiveShadow />
    </group>
  );
};

// ---------------------------------------------------------------- neon heart (video-01 sign, re-built here)
const NeonHeart: React.FC<{ pos: V3; size?: number; color?: string; k?: number }> = ({ pos, size = 0.2, color = "#ff4fd8", k = 1 }) => {
  const geo = useMemo(() => {
    const P: THREE.Vector3[] = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      P.push(new THREE.Vector3((x / 16) * size * (1 + 0.03 * Math.sin(t * 3)), (y / 16) * size, 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 160, 0.0085, 8, true);
  }, [size]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffd6f4", emissive: color, emissiveIntensity: 5, roughness: 0.3 }), [color]);
  m.emissiveIntensity = 5 * k;
  return (
    <group position={pos}>
      <mesh geometry={geo} material={m} position-z={0.03} layers={NOINK_L} />
      <pointLight color={color} intensity={0.9 * k} distance={1.5} decay={2} position={[0, 0, 0.25]} />
    </group>
  );
};

// ---------------------------------------------------------------- bed (tufted pink velvet), rug, chandelier, plants
function duvetGeometry(w: number, l: number, drop: number, seed = 1) {
  const g = new THREE.PlaneGeometry(w + drop * 1.1, l + drop * 1.1, 56, 64);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, hw = w / 2, hl = l / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) - drop * 0.55, z = p.getZ(i) + drop * 0.55;
    let y = 0.035 * Math.sin(x * 9 + seed) * Math.sin(z * 6.3 + seed * 2) + 0.025 * Math.sin(z * 17 + x * 3) + 0.04 * Math.exp(-((x + 0.1) ** 2 + (z - 0.2) ** 2) * 6);
    if (x < -hw) { const d = -hw - x; x = -hw - 0.075 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) - 0.014 * Math.sin(z * 20 + seed); y = Math.min(y, 0) - d; }
    if (z > hl) { const d = z - hl; z = hl + 0.075 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) + 0.014 * Math.sin(x * 22); y = Math.min(y, 0) - d; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
const Bed: React.FC = () => {
  const pillows = useGLB("models/throw_pillows_01/throw_pillows_01.glb");
  const velvet = usePBR(TX("velour_velvet", 2, 1.4, { color: "#f39ac4", normalScale: 1.0 }));
  const waffle = usePBR(TX("waffle_pique_cotton", 5, 6, { color: "#d8c6f6", normalScale: 1.0 }));
  const g = useMemo(() => ({
    base: new RoundedBoxGeometry(1.5, 0.32, 2.06, 3, 0.05),
    mattress: new RoundedBoxGeometry(1.4, 0.2, 1.96, 4, 0.06),
    head: new RoundedBoxGeometry(1.62, 1.1, 0.14, 4, 0.06),
    tuft: new THREE.SphereGeometry(0.012, 8, 6),
    duvet: duvetGeometry(1.42, 1.45, 0.3, 5),
    pillow: (() => { const b = new RoundedBoxGeometry(0.6, 0.14, 0.4, 5, 0.07); const p = b.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * (1 - 0.33 * (x / 0.3) ** 2 - 0.15 * (z / 0.2) ** 2)); } b.computeVertexNormals(); return b; })(),
  }), []);
  const m = useMemo(() => ({ sheet: std("#faf3fa", 0.85), pillow: std("#fff8fc", 0.8), button: std("#c96a96", 0.4) }), []);
  if (!velvet || !waffle) return null;
  const X = 1.55, Z = -0.92;
  return (
    <group position={[X, 0, Z]}>
      <mesh geometry={g.base} material={velvet} position-y={0.16} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position-y={0.42} castShadow receiveShadow />
      <mesh geometry={g.head} material={velvet} position={[0, 0.85, -1.01]} castShadow receiveShadow />
      {Array.from({ length: 15 }, (_, i) => <mesh key={i} geometry={g.tuft} material={m.button} position={[-0.6 + (i % 5) * 0.3, 0.62 + Math.floor(i / 5) * 0.22, -0.935]} />)}
      {[-0.33, 0.33].map((x, i) => <mesh key={i} geometry={g.pillow} material={m.pillow} position={[x, 0.59, -0.72]} rotation={[0.35, i ? -0.06 : 0.08, 0]} castShadow receiveShadow />)}
      {pillows ? <primitive object={pillows} position={[0.02, 0.52, -0.5]} rotation-y={0.04} scale={0.78} /> : null}
      <mesh geometry={g.duvet} material={waffle} position={[0, 0.575, 0.22]} castShadow receiveShadow />
    </group>
  );
};
const Rug: React.FC = () => {
  const teddy = usePBR(TX("curly_teddy_natural", 4, 3, { color: "#f7c8df", normalScale: 1.2 }));
  const geo = useMemo(() => new THREE.CircleGeometry(1, 72), []);
  if (!teddy) return null;
  return <mesh geometry={geo} material={teddy} rotation-x={-Math.PI / 2} position={[0, 0.005, 0.35]} scale={[1.35, 0.95, 1]} receiveShadow />;
};
const bulbs = (g: THREE.Group) => g.traverse((o) => {
  const mm = o as THREE.Mesh;
  if (!mm.isMesh) return;
  const mats = Array.isArray(mm.material) ? mm.material : [mm.material];
  mats.forEach((mt, i) => {
    if (!/bulb/i.test(mt.name)) return;
    const e = new THREE.MeshStandardMaterial({ color: "#fff6e0", emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 3.2, roughness: 0.3 });
    if (Array.isArray(mm.material)) mm.material[i] = e; else mm.material = e;
    mm.castShadow = false;
  });
});
const Chandelier: React.FC = () => {
  const ch = useGLB("models/chandelier_02/chandelier_02.glb", { shadows: false });
  useMemo(() => { if (ch) bulbs(ch); }, [ch]); // material swap at creation (render time), never in an effect
  const rod = useMemo(() => std("#b8913f", 0.3, 0.9), []);
  const S = 0.9, top = VLOG.room.h, x = 0.35, z = -1.05;
  return (
    <group>
      {ch ? <primitive object={ch} position={[x, top - 0.91 * S - 0.03, z]} scale={S} /> : null}
      <mesh position={[x, top - 0.02, z]} material={rod}><cylinderGeometry args={[0.015, 0.015, 0.05, 8]} /></mesh>
      <pointLight position={[x, top - 0.75 * S, z]} color="#ffcf91" intensity={1.6} distance={5} decay={2} />
    </group>
  );
};
const Plants: React.FC = () => {
  const tree = useGLB("models/potted_tree/potted_tree.glb");
  return tree ? <primitive object={tree} position={[-2.0, 0, 0.75]} rotation-y={0.8} scale={1.05} /> : null;
};

// ---------------------------------------------------------------- the desk: executive order, pom-pom pen hand, matcha
const Matcha: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => {
    const map = matchaTex();
    return {
      cup: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
      rim: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.1, transparent: true, opacity: 0.6 }),
      drink: new THREE.MeshStandardMaterial({ map, roughness: 0.35 }),
      top: std("#86b84f", 0.4),
      ice: new THREE.MeshStandardMaterial({ color: "#eef8ff", roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }),
      straw: std(GZ.pink, 0.35),
      coaster: std("#e8d9c4", 0.8),
    };
  }, []);
  const g = useMemo(() => ({
    cup: new THREE.CylinderGeometry(0.046, 0.036, 0.14, 40, 1, true),
    rim: new THREE.TorusGeometry(0.046, 0.0018, 6, 40),
    drink: new THREE.CylinderGeometry(0.043, 0.035, 0.115, 40, 1, false),
    ice: new RoundedBoxGeometry(0.026, 0.024, 0.026, 2, 0.005),
    straw: new THREE.CylinderGeometry(0.0045, 0.0045, 0.22, 10),
    coaster: new THREE.CylinderGeometry(0.06, 0.06, 0.006, 32),
  }), []);
  (m.drink.map as THREE.Texture).offset.x = t * 0.0025; // the marbling swirls slowly
  const ice: [number, number, number, number][] = [[0.012, 0.11, 0.008, 0.3], [-0.016, 0.108, -0.01, 1.1], [0.004, 0.104, -0.02, 2.2], [-0.012, 0.1, 0.018, 0.7]];
  return (
    <group>
      <mesh geometry={g.coaster} material={m.coaster} position-y={0.003} receiveShadow />
      <mesh geometry={g.drink} material={[m.drink, m.top, m.top]} position-y={0.006 + 0.0575} castShadow />
      <mesh geometry={g.cup} material={m.cup} position-y={0.006 + 0.07} renderOrder={6} />
      <mesh geometry={g.rim} material={m.rim} position-y={0.006 + 0.14} rotation-x={Math.PI / 2} renderOrder={6} />
      {ice.map(([x, y, z, r], i) => <mesh key={i} geometry={g.ice} material={m.ice} position={[x, y + 0.002 * Math.sin(t * 0.12 + i), z]} rotation={[r, r * 1.7, r * 0.6]} renderOrder={5} />)}
      <mesh geometry={g.straw} material={m.straw} position={[0.014, 0.17, -0.006]} rotation={[0.1, 0, -0.2]} castShadow />
    </group>
  );
};

/** the executive order on the desk + her pen hand signing it (signing from beats.sign over beats.signDur frames) */
const Signing: React.FC<{ t: number; b: VlogBeats }> = ({ t, b }) => {
  const [pw, ph] = PAPER_SIZE;
  const tex = useDrawTexture(420, 540);
  const wp = useMemo(() => new THREE.Vector3(...VLOG.paper), []);
  const k = useScreenRes(wp, ph, 540, 2.5);
  const p = clamp01((t - b.sign) / b.signDur), pq = Math.round(p * 48) / 48;
  const m = useMemo(() => ({ paper: new THREE.MeshStandardMaterial({ roughness: 0.9 }), stack: std("#f7f1e3", 0.9), hand: worldCard(penHandTex(), "#f4ecf2") }), []);
  const ptex = tex.update(`order|${pq}`, k, (g) => drawOrder(g, pq));
  if (m.paper.map !== ptex) { const had = !!m.paper.map; m.paper.map = ptex; if (!had) m.paper.needsUpdate = true; }
  const handGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(PENHAND.w * PEN_MPU, PENHAND.h * PEN_MPU);
    g.translate((PENHAND.w / 2 - PENHAND.tipX) * PEN_MPU, -(PENHAND.h / 2 - PENHAND.tipY) * PEN_MPU, 0);
    return g;
  }, []);
  // the hand: slides in before the signing, follows the signature, then rests and lifts away
  const sp = signatureAt(Math.max(0, p));
  const toPlane = (x: number, y: number) => [(x / 420 - 0.5) * pw, (0.5 - y / 540) * ph] as const;
  const [hx, hy] = toPlane(sp[0], sp[1]);
  const enter = clamp01((t - (b.sign - 8)) / 8), leave = clamp01((t - (b.sign + b.signDur + 10)) / 10);
  const off = (1 - easeOut(enter)) * 0.12 + leave * leave * 0.12, lift = leave * 0.03 + (p > 0 && p < 1 ? 0.0012 * Math.abs(Math.sin(t * 1.3)) : 0);
  const showHand = t >= b.sign - 8 && leave < 1;
  return (
    <group position={deskW(PAPER_L)} rotation-y={DESK.yaw + Math.PI + PAPER_YAW}>
      <group rotation-x={-Math.PI / 2}>
        <mesh material={m.paper} receiveShadow><planeGeometry args={[pw, ph]} /></mesh>
        {showHand ? <mesh geometry={handGeo} material={m.hand} position={[hx + off * 0.55, hy - off, 0.006 + lift]} rotation-z={-0.08} castShadow renderOrder={3} /> : null}
      </group>
      {/* signed pile next to it */}
      {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={m.stack} position={[-0.26 - (i % 2) * 0.004, 0.003 + i * 0.004, 0.02 + (i % 3) * 0.003]} rotation-y={(i % 3) * 0.05 - 0.04} receiveShadow castShadow><boxGeometry args={[pw, 0.003, ph]} /></mesh>)}
    </group>
  );
};

const Desk: React.FC<{ t: number; b: VlogBeats }> = ({ t, b }) => {
  const wood = usePBR(TX("dark_wood", 1.5, 1, { color: "#d08a62", normalScale: 0.7 }));
  const plant = useGLB("models/potted_plant_04/potted_plant_04.glb");
  const g = useMemo(() => ({
    top: new RoundedBoxGeometry(DESK.w + 0.06, 0.05, DESK.d + 0.06, 2, 0.012),
    ped: new RoundedBoxGeometry(0.46, DESK.h - 0.05, DESK.d, 2, 0.01),
    front: new RoundedBoxGeometry(DESK.w - 0.92, 0.2, 0.04, 2, 0.008),
    panel: new THREE.BoxGeometry(0.34, 0.5, 0.012),
    knob: new THREE.SphereGeometry(0.012, 10, 8),
    lampBase: new THREE.CylinderGeometry(0.07, 0.08, 0.025, 24),
    lampPole: new THREE.CylinderGeometry(0.008, 0.008, 0.36, 10),
    shade: new THREE.CylinderGeometry(0.07, 0.13, 0.15, 32, 1, true),
    pen: new THREE.CylinderGeometry(0.035, 0.03, 0.09, 20),
    frame: new RoundedBoxGeometry(0.14, 0.18, 0.015, 2, 0.004),
  }), []);
  const m = useMemo(() => ({
    gold: std("#c9a24a", 0.3, 0.9), shade: new THREE.MeshStandardMaterial({ color: "#ffd1e6", emissive: "#ff9cc8", emissiveIntensity: 0.6, roughness: 0.6, side: THREE.DoubleSide }),
    cupPink: std("#ff8fbf", 0.3), framePic: new THREE.MeshBasicMaterial({ map: paintTex("gz02-selfie", 280, 360, (c) => {
      c.fillStyle = "#ffd6ea"; c.fillRect(0, 0, 280, 360);
      B.fill(c, B.blob(140, 170, 70, 80, { seed: 3, wob: 0.05 }), "#3a2433"); B.fill(c, B.blob(140, 175, 48, 56, { seed: 4, wob: 0.05 }), "#c98e68");
      B.dab(c, 122, 168, 5, 6, INK, 5); B.dab(c, 158, 166, 5, 6, INK, 6);
      B.stroke(c, B.arcPts(140, 190, 16, 10, 0.15 * Math.PI, 0.85 * Math.PI, 10), { w: 4, seed: 7, color: INK });
      text(c, "day 1", 140, 312, { size: 40, font: HAND, color: INK, align: "center" });
    }) }),
  }), []);
  if (!wood) return null;
  const Y = DESK.h;
  return (
    <group position={DESK.pos} rotation-y={DESK.yaw}>
      <mesh geometry={g.top} material={wood} position-y={Y - 0.025} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.ped} material={wood} position={[s * (DESK.w / 2 - 0.23), (Y - 0.05) / 2, 0]} castShadow receiveShadow />)}
      <mesh geometry={g.front} material={wood} position={[0, Y - 0.15, DESK.d / 2 - 0.02]} castShadow />
      {[-1, 1].map((s) => <mesh key={`p${s}`} geometry={g.panel} material={wood} position={[s * (DESK.w / 2 - 0.23), 0.36, DESK.d / 2 + 0.006]} castShadow />)}
      {[-1, 1].map((s) => <mesh key={`k${s}`} geometry={g.knob} material={m.gold} position={[s * (DESK.w / 2 - 0.23), 0.62, DESK.d / 2 + 0.02]} />)}
      {/* lamp */}
      <group position={[-0.6, Y, -0.2]}>
        <mesh geometry={g.lampBase} material={m.gold} position-y={0.012} castShadow />
        <mesh geometry={g.lampPole} material={m.gold} position-y={0.2} castShadow />
        <mesh geometry={g.shade} material={m.shade} position-y={0.4} castShadow />
        <pointLight color="#ffc6a0" intensity={0.9} distance={1.6} decay={2} position={[0, 0.33, 0.05]} />
      </group>
      {/* pen cup, photo frame, plant */}
      <mesh geometry={g.pen} material={m.cupPink} position={[-0.32, Y + 0.045, -0.24]} castShadow />
      <group position={[0.18, Y + 0.09, -0.27]} rotation={[-0.15, -0.3, 0]}>
        <mesh geometry={g.frame} material={m.gold} castShadow />
        <mesh material={m.framePic} position-z={0.0085}><planeGeometry args={[0.11, 0.15]} /></mesh>
      </group>
      {plant ? <primitive object={plant} position={[-0.2, Y, -0.28]} scale={1.1} /> : null}
      {/* soft practical fill on the cup side (reads the matcha in its close-up; too weak to matter elsewhere) */}
      <pointLight color="#ffe6cc" intensity={0.35} distance={0.9} decay={2} position={[0.52, Y + 0.3, -0.12]} />
      <group position={CUP_L}><Matcha t={t} /></group>
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type VlogSetProps = {
  t: number;                 // local frame of the vlog
  beats?: Partial<VlogBeats>;
  ring?: boolean;            // show the ring light (hide it for desk close-ups if it gets in the way)
  ringOn?: number;           // override the ring light (else: dim before beats.am5, flicks on at am5)
  ledK?: number;             // LED brightness
  envI?: number;
};
/** ring light brightness at t: dim pre-dawn, flicks on at the 5AM beat */
export const ringOnAt = (t: number, b: VlogBeats) => (t < b.am5 ? 0.08 : ([0.6, 0.1, 1, 0.45, 1][Math.floor(t - b.am5)] ?? 1));
export const VlogSet: React.FC<VlogSetProps> = ({ t, beats, ring = true, ringOn, ledK = 1, envI = 0.55 }) => {
  const b = vlogBeats(beats);
  const on = ringOn ?? ringOnAt(t, b);
  return (
    <group>
      <RoomEnv intensity={envI} />
      <Shell ledK={ledK} />
      <Window />
      <Flag />
      <NeonHeart pos={[1.55, 2.32, VLOG.room.z[0] + 0.01]} size={0.18} k={ledK} />
      <Bed />
      <Rug />
      <Chandelier />
      <Plants />
      <Desk t={t} b={b} />
      <Signing t={t} b={b} />
      {ring ? <RingLight on={on} phone={{ screen: "live", t }} hearts={null} /> : null}
      <pointLight color="#ff4fb0" intensity={0.8 * ledK} distance={1.8} decay={2} position={[1.55, 1.3, -1.7]} />
    </group>
  );
};
