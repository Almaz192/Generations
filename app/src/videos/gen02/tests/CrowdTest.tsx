// Gen02Crowd (90 f): stress test of the crowd engine (engine/crowd.tsx), not part of the video.
// ~1500 extras on the tiers of a stadium-like bowl, all moonwalking in sync (4 pose frames, 4 video frames each) and
// gliding backward along their rows, plus a front row of 8 large extras in different outfits / poses on the field.
// Shots: 0-44 field level (front row + bowl), 45-89 from up in the opposite stand (bodies of the moonwalkers).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Shots, Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { useStage } from "../../../engine/context";
import { Crowd, CrowdPerson, stadiumTiers, alongArc, populate, cycleFrame, ExtraId, Outfit, ExtraPose, ExtraExpr } from "../../../engine/crowd";
import type { V3 } from "../../../engine/camera";

export const CROWD_TEST_FRAMES = 90;

const BOWL = { center: [0, 0, 0] as V3, r0: 12, rows: 30, depth: 0.85, rise: 0.72, y0: 0.6, a0: 147, a1: 213 };

/** stepped concrete bowl (treads + risers) with flat normals, matching stadiumTiers(BOWL) */
function bowlGeometry(seg = 72) {
  const { r0, rows, depth, rise, y0, a0, a1 } = BOWL, pos: number[] = [];
  const P = (r: number, y: number, a: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const quad = (A: number[], B: number[], C: number[], D: number[]) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let i = 0; i < seg; i++) {
    const t0 = ((a0 + ((a1 - a0) * i) / seg) * Math.PI) / 180, t1 = ((a0 + ((a1 - a0) * (i + 1)) / seg) * Math.PI) / 180;
    const fr = r0 - depth / 2; // front wall of row 0
    quad(P(fr, 0, t0), P(fr, 0, t1), P(fr, y0, t1), P(fr, y0, t0));
    for (let r = 0; r < rows; r++) {
      const R = r0 + r * depth, ri = R - depth / 2, ro = R + depth / 2, y = y0 + r * rise, yn = r < rows - 1 ? y + rise : y + 3.5;
      quad(P(ri, y, t0), P(ri, y, t1), P(ro, y, t1), P(ro, y, t0));     // tread
      quad(P(ro, y, t0), P(ro, y, t1), P(ro, yn, t1), P(ro, yn, t0));   // riser (the last one = back wall)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const Stadium: React.FC = () => {
  const o = useMemo(() => ({
    bowl: bowlGeometry(),
    concrete: new THREE.MeshStandardMaterial({ color: "#a9a59c", roughness: 0.92, side: THREE.DoubleSide }),
    grass: new THREE.MeshStandardMaterial({ color: "#5f9a4a", roughness: 0.95 }),
    line: new THREE.MeshStandardMaterial({ color: "#eef0e8", roughness: 0.9 }),
  }), []);
  return (
    <group>
      <mesh geometry={o.bowl} material={o.concrete} receiveShadow castShadow />
      <mesh rotation-x={-Math.PI / 2} material={o.grass} receiveShadow><planeGeometry args={[120, 120]} /></mesh>
      <mesh position={[0, 0.006, 1]} rotation-x={-Math.PI / 2} material={o.line}><planeGeometry args={[30, 0.12]} /></mesh>
      <mesh position={[0, 0.006, -6]} rotation-x={-Math.PI / 2} material={o.line}><planeGeometry args={[0.12, 14]} /></mesh>
    </group>
  );
};

const SPOTS = stadiumTiers({ ...BOWL, seat: 0.56, jitter: 0.05, seed: 3 });
const BASE = populate(SPOTS.map((s) => s.pos), { outfits: ["fan", "fan", "fan", "casual"], poses: ["moonwalk"], exprs: ["happy", "happy", "neutral"], seed: 11 });
const FRONT: { id: ExtraId; outfit: Outfit; pose: ExtraPose; expr: ExtraExpr; cycle?: number }[] = [
  { id: "manGrey", outfit: "general", pose: "raiseHand", expr: "awkward" },
  { id: "womanSilver", outfit: "suit", pose: "handOnHeart", expr: "happy" },
  { id: "manDark", outfit: "fan", pose: "moonwalk", expr: "happy", cycle: 4 },
  { id: "womanBlonde", outfit: "yoga", pose: "yogaTree", expr: "neutral" },
  { id: "manGlasses", outfit: "pajamas", pose: "holdTablet", expr: "blank" },
  { id: "womanCurly", outfit: "winter", pose: "holdIcedCoffee", expr: "happy" },
  { id: "womanBun", outfit: "party", pose: "phoneUp", expr: "blank" },
  { id: "manYoung", outfit: "dj", pose: "djDecks", expr: "happy", cycle: 2 },
];
const GLIDE = 0.013; // m per frame along the row, toward screen right (backward for people facing screen left)

const People: React.FC = () => {
  const { f } = useStage();
  const people: CrowdPerson[] = BASE.map((p, i) => ({ ...p, frame: cycleFrame(f, 4, 4), pos: alongArc(SPOTS[i], -GLIDE * f, BOWL.center) }));
  FRONT.forEach((p, j) => people.push({ id: p.id, outfit: p.outfit, pose: p.pose, expr: p.expr, frame: p.cycle ? cycleFrame(f, p.cycle, p.cycle === 2 ? 8 : 4) : 0, pos: [-1.96 + j * 0.56, 0, 6.3 + (j % 2) * 0.3], seed: j }));
  return <Crowd people={people} />;
};

const scene = () => (<><LookRig sunWorld={[0.55, 0.7, 0.45]} target={[0, 2, -10]} shadowSize={40} /><Stadium /><People /></>);
const SHOTS: Shot[] = [
  { // 0-44: field level, the front row big, the whole bowl behind
    id: "crowd-field", from: 0, to: 45, look: "day",
    cam: [{ f: 0, pos: [0, 1.45, 15.5], look: [0, 8.5, -20], fov: 50, push: 0.05 }],
    scene,
  },
  { // 45-89: from up in the opposite stand, so the moonwalking bodies read
    id: "crowd-high", from: 45, to: CROWD_TEST_FRAMES, look: "day",
    cam: [{ f: 45, pos: [-3, 11, 2], look: [1.5, 10.5, -24], fov: 34, track: [0.012, 0, 0] }],
    scene,
  },
];

export const CrowdTest: React.FC = () => <Shots shots={SHOTS} />;
