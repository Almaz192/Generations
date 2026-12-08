// Flags: a plain US flag and a generic navy "office" flag, brush-painted (no seals, no emblems of real offices), on a
// pole with a waving cloth (outdoor) or a hanging, pleated cloth with a gold fringe (indoor). Cloth vertices are
// written while rendering from `t` (frames), so a still is deterministic.
import React, { useMemo } from "react";
import * as THREE from "three";
import { BR, paintTex, lathe, std, V3, Pt } from "./kit";

const star = (cx: number, cy: number, R: number, r = R * 0.42, rot = -Math.PI / 2): Pt[] =>
  Array.from({ length: 10 }, (_, i) => { const a = rot + (i * Math.PI) / 5, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as Pt; });

/** plain US flag (13 stripes, 50 stars), 1024 x 540, brush edges */
export const usFlagTex = (fringe = false) => paintTex(`wh-flag-us-${fringe}`, 1024, 540, (g) => {
  const W = 1024, H = 540, sh = H / 13, red = "#b8283a", white = "#f6f1e6", blue = "#273a74";
  g.fillStyle = white; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 13; i += 2) BR.fill(g, BR.wobble([[-8, i * sh], [W + 8, i * sh], [W + 8, (i + 1) * sh], [-8, (i + 1) * sh]], 1.2, 30 + i, true), red);
  const cw = W * 0.4, ch = sh * 7;
  BR.fill(g, BR.wobble([[-8, -8], [cw, -8], [cw, ch], [-8, ch]], 1.2, 7, true), blue);
  for (let r = 0; r < 9; r++) {
    const n = r % 2 ? 5 : 6;
    for (let c = 0; c < n; c++) {
      const x = cw * ((c + (r % 2 ? 1 : 0.5)) / 6), y = ch * ((r + 0.75) / 10);
      BR.fill(g, BR.wobble(star(x, y, ch * 0.042), 0.4, r * 10 + c), white);
    }
  }
  // cloth shading streaks (painted, not a gradient)
  g.save(); g.globalAlpha = 0.1;
  for (let i = 0; i < 7; i++) BR.stroke(g, [[80 + i * 140, -10], [60 + i * 140, H + 10]], { w: 26, color: "#000000", seed: 90 + i, taper: [0.2, 0.2] });
  g.restore();
  if (fringe) for (let x = 0; x < W; x += 9) BR.stroke(g, [[x, H - 22], [x + 2, H]], { w: 5, color: "#d9a93c", seed: x, taper: [0, 0.3] });
});

/** generic navy flag: a ring of 13 white stars on navy, gold fringe (an office flag that belongs to no one) */
export const navyFlagTex = () => paintTex("wh-flag-navy", 1024, 540, (g) => {
  const W = 1024, H = 540;
  g.fillStyle = "#1f2c5c"; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.18;
  for (let i = 0; i < 40; i++) BR.dab(g, (i * 97) % W, (i * 53) % H, 40, 20, "#2c3c74", i);
  g.restore();
  for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2 - Math.PI / 2; BR.fill(g, BR.wobble(star(W / 2 + Math.cos(a) * 150, H / 2 + Math.sin(a) * 150, 30), 0.6, k), "#f3ecd8"); }
  BR.fill(g, BR.wobble(star(W / 2, H / 2, 62), 0.8, 99), "#e7c260");
  BR.outline(g, BR.wobble([[30, 30], [W - 30, 30], [W - 30, H - 30], [30, H - 30]], 2, 5, true), { w: 8, color: "#e7c260", seed: 6, k: 0.2 });
  g.save(); g.globalAlpha = 0.1;
  for (let i = 0; i < 7; i++) BR.stroke(g, [[80 + i * 140, -10], [60 + i * 140, H + 10]], { w: 26, color: "#000000", seed: 70 + i, taper: [0.2, 0.2] });
  g.restore();
  for (let x = 0; x < W; x += 9) BR.stroke(g, [[x, H - 22], [x + 2, H]], { w: 5, color: "#d9a93c", seed: x + 3, taper: [0, 0.3] });
});

type FlagMode = "wave" | "hang";
/** cloth vertices for frame t. wave: hoist edge on the pole (x = 0), cloth toward +x, ripples grow to the fly end.
 *  hang: the cloth drops from the top of the pole in vertical pleats (an indoor flag). */
function clothPose(geo: THREE.PlaneGeometry, w: number, h: number, t: number, mode: FlagMode, wind: number, seed: number) {
  const P = geo.attributes.position as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (mode === "wave") {
      const ph = t * 0.22 * wind + seed;
      const a = 0.11 * w * u ** 1.2 * wind;
      const z = a * Math.sin(u * 7.5 - ph) + 0.04 * w * u * Math.sin(v * 3.2 + u * 4 - ph * 1.3);
      const sag = -0.06 * h * u * u * (1 - wind * 0.5);
      P.setXYZ(i, u * w * (1 - 0.04 * Math.abs(Math.sin(u * 7.5 - ph))), (v - 1) * h + sag, z);
    } else {
      // pleats: the fly falls along the pole, folded like an accordion; the hoist runs down the pole
      const fall = u * w, k = 0.18 + 0.82 * u;
      const x = 0.03 + 0.26 * w * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * (0.65 + 0.35 * v);
      const z = 0.07 * w * k * Math.sin(u * 9 + seed + v * 0.8) + 0.02 * Math.sin(t * 0.05 + u * 3);
      P.setXYZ(i, x, -fall * 0.8 - (1 - v) * h * 0.75 * (1 - 0.35 * u) - 0.05, z);
    }
  }
  P.needsUpdate = true;
  geo.computeVertexNormals();
}

export type FlagPoleProps = {
  pos: V3;              // foot of the pole
  height: number;       // pole height (m)
  size?: number;        // flag width (m), height = width * 0.527
  flag?: "us" | "navy";
  mode?: FlagMode;
  t?: number;           // frames
  wind?: number;        // 0..1.5 (wave)
  rotY?: number;        // direction the cloth flies (wave) / faces (hang)
  seed?: number;
  poleColor?: string;
  finial?: "ball" | "eagle";   // "eagle" = a plain gold spear tip (no emblem)
  noFoot?: boolean;
};
export const FlagPole: React.FC<FlagPoleProps> = ({ pos, height, size = 3, flag = "us", mode = "wave", t = 0, wind = 1, rotY = 0, seed = 1, poleColor = "#e8e4da", finial = "ball", noFoot = false }) => {
  const w = size, h = size * 0.527;
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, mode === "wave" ? 28 : 22, mode === "wave" ? 12 : 10), [mode]);
  const m = useMemo(() => ({
    cloth: new THREE.MeshStandardMaterial({ map: flag === "us" ? usFlagTex(mode === "hang") : navyFlagTex(), side: THREE.DoubleSide, roughness: 0.85 }),
    pole: std(poleColor, 0.35, mode === "hang" ? 0.6 : 0.2),
    gold: std("#d6a843", 0.3, 1),
  }), [flag, mode, poleColor]);
  clothPose(geo, w, h, t, mode, wind, seed);
  const r = mode === "hang" ? 0.022 : Math.max(0.05, height * 0.008);
  const g = useMemo(() => ({
    pole: new THREE.CylinderGeometry(r * 0.8, r, height, 12),
    ball: new THREE.SphereGeometry(r * 2.2, 14, 10),
    tip: lathe([[0, 0], [r * 1.6, 0.02], [r * 2.0, 0.07], [0, 0.26]], 10),
    foot: lathe([[0.2, 0], [0.2, 0.05], [0.07, 0.12], [0.05, 0.3], [0, 0.3]], 18),
  }), [r, height]);
  const top = height - (mode === "hang" ? 0.12 : 0.15);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.pole} material={m.pole} position-y={height / 2} castShadow receiveShadow />
      {finial === "ball" ? <mesh geometry={g.ball} material={m.gold} position-y={height + r * 1.6} castShadow /> : <mesh geometry={g.tip} material={m.gold} position-y={height} castShadow />}
      {mode === "hang" && !noFoot ? <mesh geometry={g.foot} material={m.gold} castShadow receiveShadow /> : null}
      <mesh geometry={geo} material={m.cloth} position={[r, top, 0]} castShadow receiveShadow />
    </group>
  );
};
