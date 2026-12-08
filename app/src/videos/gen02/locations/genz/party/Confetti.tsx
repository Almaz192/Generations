// Confetti raining over the party: brush-cut paper pieces falling, swaying and tumbling inside a box volume (loops
// seamlessly, deterministic). One InstancedMesh, NOINK, matrices written during render.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../../../../engine/ink";
import { useStage } from "../../../../../engine/context";
import { hash01 } from "../../../../../engine/crowd";
import { untone } from "../../../../../engine/tone";
import { BR, paintTex } from "../../../../gen01/paint";
import type { V3 } from "../../../../../engine/camera";

const COLS = ["#ff4fb8", "#ffd23a", "#3fd8ff", "#b48aff", "#ffd6ec", "#ff8a3d", "#7cf0b0"];
const pieceTex = () => paintTex("pg-confetti-piece", 64, 40, (g) => { g.clearRect(0, 0, 64, 40); BR.fill(g, BR.wobble([[4, 5], [60, 3], [61, 35], [3, 37]], 1.2, 3, true), "#ffffff"); });

export type ConfettiRainProps = {
  t: number;                  // frames
  center: V3; size: V3;       // box volume (centre, full size); pieces wrap from the bottom back to the top
  n?: number; piece?: number; // count, piece width (m)
  fall?: number;              // m per frame
  gain?: number;              // brightness (unlit material; < 1 at night)
  seed?: number;
  clear?: number;             // pieces closer than this to the camera are hidden (no giant cards over the lens)
};
export const ConfettiRain: React.FC<ConfettiRainProps> = ({ t, center, size, n = 1500, piece = 0.07, fall = 0.035, gain = 0.85, seed = 5, clear = 2.4 }) => {
  const cam = useStage().cam.pos;
  const o = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({ map: pieceTex(), alphaTest: 0.5, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.62), mat, n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) mesh.setColorAt(i, untone(COLS[i % COLS.length], c).multiplyScalar(gain));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false; mesh.layers.set(NOINK);
    return { mesh, mat };
  }, [n, gain]);
  useEffect(() => () => { o.mesh.geometry.dispose(); o.mat.dispose(); }, [o]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash01(i, seed + k);
    const sp = fall * (0.7 + 0.6 * h(1)), y0 = h(2) * size[1];
    const y = ((((y0 - sp * t) % size[1]) + size[1]) % size[1]) - size[1] / 2;
    const sw = 0.25 + 0.35 * h(3), w = 0.05 + 0.05 * h(4);
    p.set(center[0] + (h(5) - 0.5) * size[0] + sw * Math.sin(t * w + h(6) * 6.28), center[1] + y, center[2] + (h(7) - 0.5) * size[2] + sw * Math.cos(t * w * 0.8 + h(8) * 6.28));
    e.set(t * (0.08 + 0.12 * h(9)) + h(10) * 6.28, t * (0.05 + 0.1 * h(11)) + h(12) * 6.28, h(13) * 6.28);
    q.setFromEuler(e);
    const k = Math.hypot(p.x - cam[0], p.y - cam[1], p.z - cam[2]) < clear ? 0 : piece * (0.75 + 0.5 * h(14));
    m.compose(p, q, s.set(k, k, k));
    o.mesh.setMatrixAt(i, m);
  }
  o.mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={o.mesh} dispose={null} />;
};
