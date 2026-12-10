// Video 08 / 1986: THE note. A sheet of lined notebook paper in the Gen X girl's handwriting: "Do you like me?  [] YES
// [] NO" + a small heart (brush kit + channel hand font; stage 0 = blank, 1 = first line, 2 = complete). It is folded
// into the classic triangle (fold 0 = open sheet ... 3 = triangle), flies from hand to hand, lies open on his desk and
// is snatched. The sheet always faces the one who is meant to read it: pass `normal` (toward the viewer) + `up` (the
// direction the text's top points). Everything is made in useMemo / at creation (render-safety rule).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { B, text, heart, HAND } from "../../../gen01/locations/genz/draw";
import { paintTex } from "../../../gen01/paint";

export const SHEET_W = 0.22, SHEET_H = 0.285;
const PW = 660, PH = Math.round(660 * (SHEET_H / SHEET_W));
const BLUE = "#2b45b8", PINK = "#e0527a";

/** the handwritten words: every word gets its own little tilt / baseline wobble so it reads as a girl's hand */
function ink(g: CanvasRenderingContext2D, words: [string, number, number, number, number][], size: number, seed: number) {
  const r = B.rng(seed);
  for (const [w, x, y, rot, k] of words) text(g, w, x, y + (r() - 0.5) * 5, { size: size * k, font: HAND, color: BLUE, rot: rot + (r() - 0.5) * 0.04 });
}
function box(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) {
  B.stroke(g, [[x, y], [x + s, y - 2], [x + s + 2, y + s], [x - 1, y + s + 2], [x + 1, y - 4]], { w: 4.2, seed, color: BLUE, taper: [0.05, 0.1] });
}

/** stage 0 blank lined paper, 1 first line written, 2 complete with boxes + heart */
export const noteTex = (stage: 0 | 1 | 2) => paintTex(`g08-note-${stage}`, PW, PH, (g) => {
  g.fillStyle = "#fdfbf2"; g.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 17; i++) { g.fillStyle = "rgba(100,140,200,0.55)"; g.fillRect(0, 150 + i * 40, PW, 2.4); }
  g.fillStyle = "rgba(225,80,100,0.6)"; g.fillRect(96, 0, 2.6, PH);
  for (const y of [150, 410, 670]) { g.fillStyle = "rgba(90,86,76,0.35)"; g.beginPath(); g.arc(34, y, 13, 0, Math.PI * 2); g.fill(); }
  const r = B.rng(5);
  for (let i = 0; i < 12; i++) B.dab(g, r() * PW, r() * PH, 40 + r() * 80, 30 + r() * 60, "rgba(190,170,120,0.05)", i, r() - 0.5, 0.3);
  if (stage >= 1) ink(g, [["Do", 112, 248, -0.03, 1], ["you", 226, 244, 0.02, 1], ["like", 360, 248, -0.02, 1], ["me?", 492, 242, 0.04, 1]], 92, 11);
  if (stage >= 2) {
    box(g, 150, 376, 62, 21); ink(g, [["YES", 228, 410, -0.02, 1]], 96, 12);
    box(g, 398, 376, 62, 22); ink(g, [["NO", 476, 410, 0.03, 1]], 96, 13);
    heart(g, 548, 118, 30, PINK, 31, 0.18);
    heart(g, 500, 640, 22, "#f08aa6", 32, -0.25);
  }
});
/** the plain outside of the folded note (tiny blue scribble + heart doodle on the flap) */
const foldTex = () => paintTex("g08-note-fold2", 256, 256, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(100,140,200,0.35)"; g.fillRect(0, 30 + i * 40, 256, 3); }
  heart(g, 128, 150, 44, PINK, 41, 0.1);
  // thin ink outline along the triangle's edges (uv (0,0) (1,0) (.5,1) = canvas (0,256) (256,256) (128,0))
  g.strokeStyle = "#2c1a12"; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(4, 252); g.lineTo(252, 252); g.lineTo(128, 6); g.closePath(); g.stroke();
});

const mat = (map: THREE.Texture, glow = 0) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, side: THREE.DoubleSide, emissive: glow ? "#ffffff" : "#000000", emissiveMap: glow ? map : null, emissiveIntensity: glow });

/** orientation (quaternion) with the plane's +z toward `normal` and its +y toward `up` */
export function facing(normal: V3, up: V3 = [0, 1, 0]): THREE.Quaternion {
  const n = new THREE.Vector3(...normal).normalize(), u = new THREE.Vector3(...up);
  const x = new THREE.Vector3().crossVectors(u, n).normalize(), y = new THREE.Vector3().crossVectors(n, x).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
}

export type NoteProps = {
  pos: V3;                 // centre of the sheet (world)
  normal?: V3;             // faces this way (toward the viewer)
  up?: V3;                 // the text's top points this way
  stage?: 0 | 1 | 2;       // how much is written
  fold?: number;           // 0 open sheet, 1 folded in half, 2 narrow strip, 3 the triangle (continuous: unfolding is 3 -> 0)
  scale?: number;
  roll?: number;           // roll about the normal (rad)
  curl?: number;           // 0..1 slight bend while it is shaken open / snatched
};
/** the note is a bit bigger folded (cartoon exaggeration so the hand-off reads in a wide shot) */
export const foldScale = (fold: number) => 1 + 0.9 * Math.max(0, Math.min(1, fold / 3));
export const Note: React.FC<NoteProps> = ({ pos, normal = [0, 1, 0], up = [0, 0, 1], stage = 2, fold = 0, scale = 1, roll = 0, curl = 0 }) => {
  const mats = useMemo(() => ({ s0: mat(noteTex(0)), s1: mat(noteTex(1)), s2: mat(noteTex(2)), fold: mat(foldTex(), 0.4) }), []);
  const tri = useMemo(() => {
    // a thin triangular prism (the classic football fold): front / back faces carry the paper texture, three sides
    const sd = 0.135, h = sd * 0.866, t = 0.004;
    const P: [number, number][] = [[-sd / 2, -h / 3], [sd / 2, -h / 3], [0, (2 * h) / 3]];
    const UV: [number, number][] = [[0, 0], [1, 0], [0.5, 1]];
    const pos: number[] = [], uv: number[] = [];
    const tri3 = (a: number[], b: number[], c: number[], ua: number[], ub: number[], uc: number[]) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
    const F = (i: number, z: number) => [P[i][0], P[i][1], z];
    tri3(F(0, t), F(1, t), F(2, t), UV[0], UV[1], UV[2]);
    tri3(F(1, -t), F(0, -t), F(2, -t), UV[1], UV[0], UV[2]);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; tri3(F(i, t), F(i, -t), F(j, t), [0, 0], [0, 0], [0, 0]); tri3(F(j, t), F(i, -t), F(j, -t), [0, 0], [0, 0], [0, 0]); }
    const gm = new THREE.BufferGeometry();
    gm.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gm.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    gm.computeVertexNormals();
    return gm;
  }, []);
  const q = useMemo(() => {
    const base = facing(normal, up);
    return roll ? base.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll)) : base;
  }, [normal[0], normal[1], normal[2], up[0], up[1], up[2], roll]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = stage === 0 ? mats.s0 : stage === 1 ? mats.s1 : mats.s2;
  const sy = fold <= 1 ? 1 - 0.5 * fold : fold <= 2 ? 0.5 - 0.25 * (fold - 1) : 0.25;
  const sx = fold <= 2 ? 1 : 1 - 0.55 * Math.min(1, fold - 2);
  return (
    <group position={pos} quaternion={q} scale={scale * foldScale(fold)}>
      {fold < 2.75 ? (
        <mesh material={m} scale={[sx, sy, 1]} rotation-x={curl * 0.35} castShadow receiveShadow>
          <planeGeometry args={[SHEET_W, SHEET_H, 1, 1]} />
        </mesh>
      ) : (
        <mesh geometry={tri} material={mats.fold} rotation-z={0.5} castShadow receiveShadow />
      )}
    </group>
  );
};

/** world point of the sheet's (u, v) = metres right / up from its centre at its own scale, for a given note placement */
export function notePoint(pos: V3, normal: V3, up: V3, scale: number, u: number, v: number, roll = 0): V3 {
  const base = facing(normal, up);
  if (roll) base.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  const p = new THREE.Vector3(u * scale, v * scale, 0).applyQuaternion(base);
  return [pos[0] + p.x, pos[1] + p.y, pos[2] + p.z];
}
/** where the YES / NO boxes sit on the open sheet (metres from its centre, at scale 1) */
export const YES_UV: [number, number] = [(181 / PW - 0.5) * SHEET_W, -(441 / PH - 0.5) * SHEET_H];
export const NO_UV: [number, number] = [(429 / PW - 0.5) * SHEET_W, -(441 / PH - 0.5) * SHEET_H];

/** a yellow no. 2 pencil: the tip at `pos`, the body going toward `dir` (unit-ish vector from the tip to the eraser) */
export const Pencil3: React.FC<{ pos: V3; dir?: V3; len?: number }> = ({ pos, dir = [0.25, 0.85, 0.45], len = 0.17 }) => {
  const m = useMemo(() => ({
    b: new THREE.MeshStandardMaterial({ color: "#f0b83a", roughness: 0.5 }), w: new THREE.MeshStandardMaterial({ color: "#e8c9a0", roughness: 0.7 }),
    e: new THREE.MeshStandardMaterial({ color: "#e88a9a", roughness: 0.8 }), l: new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.6 }),
  }), []);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()), [dir[0], dir[1], dir[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={pos} quaternion={q}>
      <mesh material={m.l} position-y={0.0025} rotation-x={Math.PI}><coneGeometry args={[0.0014, 0.005, 6]} /></mesh>
      <mesh material={m.w} position-y={0.013} rotation-x={Math.PI}><coneGeometry args={[0.0042, 0.016, 7]} /></mesh>
      <mesh material={m.b} position-y={0.02 + len / 2}><cylinderGeometry args={[0.0042, 0.0042, len, 6]} /></mesh>
      <mesh material={m.e} position-y={0.02 + len + 0.006}><cylinderGeometry args={[0.0042, 0.0042, 0.012, 8]} /></mesh>
    </group>
  );
};

/** the BACK of the note (plain lined paper, a faint heart showing through, no letters). It is laid over the teacher's
 *  readNote card, whose own drawn note shows the writing faintly mirrored through the paper: this plane covers it. The
 *  lower-left corner is cut out so the card's fist stays in front of the paper. 0.36 x 0.31 m, faces the viewer. */
const backTex = () => paintTex("g08-note-back", 360, 310, (g) => {
  g.clearRect(0, 0, 360, 310);
  g.fillStyle = "#f6f2e4"; g.fillRect(0, 0, 360, 310);
  for (let i = 0; i < 7; i++) { g.fillStyle = "rgba(110,140,190,0.30)"; g.fillRect(0, 46 + i * 38, 360, 2.2); }
  heart(g, 180, 150, 46, "rgba(224,82,122,0.16)", 51, 0.1, 2);
  // fist cut-out (alpha 0): the card's hand is drawn over the lower-left corner of its note
  g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
  g.beginPath(); g.ellipse(34, 286, 64, 52, 0, 0, Math.PI * 2); g.fill(); g.restore();
});
export const BackNote: React.FC<{ pos: V3; yaw: number; w?: number; h?: number }> = ({ pos, yaw, w = 0.36, h = 0.31 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: backTex(), roughness: 0.92, alphaTest: 0.5, side: THREE.DoubleSide }), []);
  return <mesh material={m} position={pos} rotation={[0, yaw, 0.0]}><planeGeometry args={[w, h]} /></mesh>;
};
