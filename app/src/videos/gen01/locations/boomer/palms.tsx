// Light procedural palms for FloridaRoad (no CC0 palm model exists): a curved, tapering, ring-textured trunk and a
// crown of brush-painted frond ribbons (alpha cut-outs, folded like a roof along the midrib, drooping with gravity),
// plus a couple of dead brown fronds and coconuts. 3 variants, all instanced: ~1.3k triangles per palm.
// Also the saw-palmetto scrub (crossed brush-painted cards, instanced).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { V3 } from "../../../../engine/camera";
import { BR, paintTex } from "../../paint";

type Pt = [number, number];
// ---------------------------------------------------------------- textures
/** one pinnate frond on a 256 x 1024 canvas: midrib up the middle (v = 0 at the trunk), leaflets angled to the tip */
const frondTex = (dead: boolean) => paintTex(`palm-frond-${dead ? "dead" : "live"}`, 256, 1024, (g) => {
  g.clearRect(0, 0, 256, 1024);
  const cols = dead ? ["#7d5a32", "#94703f", "#6a4a29", "#a7844f"] : ["#3c6a2c", "#4f7e33", "#2f5a26", "#5f8f3a", "#456f2a"];
  const r = BR.rng(dead ? 31 : 17);
  const width = (v: number) => Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.08)), 0.65);  // 0 at base and tip
  for (let i = 0; i < 64; i++) {
    const v = 0.06 + (i / 64) * 0.92, y = 1024 * (1 - v), w = width(v) * 124 * (0.85 + r() * 0.2);
    for (const side of [-1, 1]) {
      const droop = 70 + r() * 40, x0 = 128 + side * 3;
      const pts: Pt[] = [[x0, y], [x0 + side * w * 0.5, y - droop * 0.45 + 4], [x0 + side * w, y - droop + (r() - 0.5) * 16]];
      BR.stroke(g, pts, { w: 7 + r() * 4, taper: [0.08, 0.6], tip: 0.1, seed: i * 2 + side + 3, color: cols[Math.floor(r() * cols.length)] });
    }
  }
  BR.stroke(g, [[128, 1022], [127, 600], [129, 200], [128, 30]], { w: 9, taper: [0, 0.6], seed: 2, color: dead ? "#5e4224" : "#6b7a32" });
});
/** trunk bark: horizontal leaf-scar rings, tiles along v */
const barkTex = () => {
  const t = paintTex("palm-bark", 128, 128, (g) => {
    g.fillStyle = "#86735e"; g.fillRect(0, 0, 128, 128);
    const r = BR.rng(5);
    for (let i = 0; i < 4; i++) {
      const y = 16 + i * 32;
      BR.stroke(g, [[-4, y + (r() - 0.5) * 4], [64, y + (r() - 0.5) * 5], [132, y + (r() - 0.5) * 4]], { w: 7 + r() * 3, taper: [0, 0], seed: 10 + i, color: "#55463a" });
      BR.stroke(g, [[-4, y + 7], [132, y + 8]], { w: 3, taper: [0, 0], seed: 20 + i, color: "#a8937a" });
    }
    for (let i = 0; i < 14; i++) BR.stroke(g, [[r() * 128, r() * 128], [r() * 128, r() * 128]], { w: 1.5, seed: 40 + i, color: "rgba(60,48,38,0.35)" });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
/** saw palmetto clump: fans of stiff blades on short stems */
const scrubTex = () => paintTex("palm-scrub", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const r = BR.rng(8), cols = ["#55703a", "#6c8546", "#46602f", "#7d8f55", "#5f7a3e"];
  for (let k = 0; k < 7; k++) {
    const cx = 40 + r() * 176, cy = 120 + r() * 70, R = 48 + r() * 40, a0 = -Math.PI * (0.85 + r() * 0.1), a1 = -Math.PI * (0.15 - r() * 0.1);
    BR.stroke(g, [[cx + (r() - 0.5) * 30, 254], [cx, cy]], { w: 4, seed: 50 + k, color: "#4d5a2c", taper: [0.1, 0.1] });
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / (n - 1) + (r() - 0.5) * 0.08, L = R * (0.75 + r() * 0.3);
      BR.stroke(g, [[cx, cy], [cx + Math.cos(a) * L * 0.5, cy + Math.sin(a) * L * 0.5], [cx + Math.cos(a) * L, cy + Math.sin(a) * L + 6]], { w: 6, taper: [0.2, 0.55], seed: k * 31 + i, color: cols[Math.floor(r() * cols.length)] });
    }
  }
});

// ---------------------------------------------------------------- geometry
const rnd = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** a ribbon along a polyline with a width profile, folded into a roof (edges `fold` x width below the midrib) */
function ribbon(spine: THREE.Vector3[], widthAt: (v: number) => number, fold = 0.32) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const n = spine.length, up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1);
    t.subVectors(spine[Math.min(n - 1, i + 1)], spine[Math.max(0, i - 1)]).normalize();
    side.crossVectors(t, up).normalize();
    const w = widthAt(v) / 2, p = spine[i];
    for (const [k, u] of [[-1, 0], [0, 0.5], [1, 1]]) {
      pos.push(p.x + side.x * w * k, p.y - (k ? w * fold * 2 : 0), p.z + side.z * w * k);
      uv.push(u, v);
    }
    if (i < n - 1) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** frond spine: from `top`, heading `az`, starting elevation e0, bending down by `droop` (rad) over length L */
function frondSpine(top: THREE.Vector3, az: number, e0: number, droop: number, L: number, n = 14) {
  const pts = [top.clone()], p = top.clone();
  for (let i = 1; i < n; i++) {
    const s = i / (n - 1), e = e0 - droop * Math.pow(s, 1.4), step = L / (n - 1);
    p.add(new THREE.Vector3(Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)).multiplyScalar(step));
    pts.push(p.clone());
  }
  return pts;
}
const frondW = (v: number) => 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.08)), 0.65) + 0.04;

/** one palm variant: trunk (+ coconuts), live fronds, dead fronds; base at the origin */
export function palmVariant(seed: number) {
  const H = 6.8 + rnd(seed) * 3.2, lean = 0.6 + rnd(seed + 1) * 1.4, la = rnd(seed + 2) * Math.PI * 2;
  const R = 15, S = 8;
  const axis = (t: number) => new THREE.Vector3(Math.cos(la) * lean * Math.pow(t, 1.7), H * t, Math.sin(la) * lean * Math.pow(t, 1.7));
  // trunk: rings of S verts, radius tapers and swells at the base
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R, c = axis(t), r = 0.19 * (1 - 0.32 * t) + 0.16 * Math.exp(-t * 12);
    for (let j = 0; j <= S; j++) {
      const a = (j / S) * Math.PI * 2;
      pos.push(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r);
      uv.push(j / S, (t * H) / 0.55);
    }
    if (i < R) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  let trunk = new THREE.BufferGeometry();
  trunk.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  trunk.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  trunk.setIndex(idx); trunk.computeVertexNormals();
  const top = axis(1);
  const nuts = [0, 1, 2, 3].map((k) => { const s = new THREE.SphereGeometry(0.13, 8, 6); const a = k * 1.7 + seed; s.translate(top.x + Math.cos(a) * 0.2, top.y - 0.22 - (k % 2) * 0.08, top.z + Math.sin(a) * 0.2); s.deleteAttribute("uv"); s.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(s.attributes.position.count * 2), 2)); return s; });
  trunk = mergeGeometries([trunk, ...nuts]) ?? trunk;
  // crown
  const live: THREE.BufferGeometry[] = [], dead: THREE.BufferGeometry[] = [];
  const N = 15;
  for (let i = 0; i < N; i++) {
    const tier = i % 3, az = (i / N) * Math.PI * 2 + (rnd(seed * 7 + i) - 0.5) * 0.35;
    const e0 = [0.95, 0.5, 0.15][tier] + (rnd(seed * 3 + i) - 0.5) * 0.2;
    const droop = [1.7, 1.75, 1.6][tier] + rnd(seed * 5 + i) * 0.4;
    const L = 3.0 + rnd(seed * 11 + i) * 1.0 - tier * 0.15;
    live.push(ribbon(frondSpine(top, az, e0, droop, L), frondW));
  }
  for (let i = 0; i < 3; i++) {
    const az = rnd(seed * 13 + i) * Math.PI * 2;
    dead.push(ribbon(frondSpine(top.clone().add(new THREE.Vector3(0, -0.15, 0)), az, -0.9, 0.5, 2.3), (v) => frondW(v) * 0.55, 0.45));
  }
  return { trunk, live: mergeGeometries(live)!, dead: mergeGeometries(dead)!, height: H };
}

// ---------------------------------------------------------------- instanced groves
export type PalmSpot = { pos: V3; rotY?: number; scale?: number; variant?: number };
let PM: { bark: THREE.MeshStandardMaterial; live: THREE.MeshStandardMaterial; dead: THREE.MeshStandardMaterial; scrub: THREE.MeshStandardMaterial } | null = null;
const palmMats = () => (PM ??= {
  bark: (() => { const t = barkTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); })(),
  live: new THREE.MeshStandardMaterial({ map: frondTex(false), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }),
  dead: new THREE.MeshStandardMaterial({ map: frondTex(true), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }),
  scrub: new THREE.MeshStandardMaterial({ map: scrubTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }),
});

// the instanced mesh is created with its matrices already written (never in an effect: a frame captured before the
// effect ran would show every instance at the origin)
const Instanced: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[]; shadow?: boolean }> = ({ geo, mat, mats, shadow = true }) => {
  const mesh = useMemo(() => {
    if (!mats.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [geo, mat, mats]);
  if (!mesh) return null;
  mesh.castShadow = shadow;
  return <primitive object={mesh} dispose={null} />;
};

/** a grove of instanced palms (3 variants) */
export const Palms: React.FC<{ spots: PalmSpot[]; shadows?: boolean }> = ({ spots, shadows = true }) => {
  const variants = useMemo(() => [11, 23, 37].map(palmVariant), []);
  const m = palmMats();
  const byV = useMemo(() => variants.map((_, v) => spots.filter((s, i) => (s.variant ?? i % 3) === v).map((s) => {
    const sc = s.scale ?? 1;
    return new THREE.Matrix4().compose(new THREE.Vector3(...s.pos), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY ?? 0), new THREE.Vector3(sc, sc, sc));
  })), [spots, variants]);
  return (
    <group>
      {variants.map((g, v) => (
        <group key={v}>
          <Instanced geo={g.trunk} mat={m.bark} mats={byV[v]} shadow={shadows} />
          <Instanced geo={g.live} mat={m.live} mats={byV[v]} shadow={shadows} />
          <Instanced geo={g.dead} mat={m.dead} mats={byV[v]} shadow={shadows} />
        </group>
      ))}
    </group>
  );
};

/** saw-palmetto scrub: two crossed cards per clump */
export const Scrub: React.FC<{ spots: PalmSpot[] }> = ({ spots }) => {
  const geo = useMemo(() => {
    const a = new THREE.PlaneGeometry(1.6, 1.1); a.translate(0, 0.5, 0);
    const b = a.clone(); b.rotateY(Math.PI / 2);
    return mergeGeometries([a, b])!;
  }, []);
  const mats = useMemo(() => spots.map((s) => { const sc = s.scale ?? 1; return new THREE.Matrix4().compose(new THREE.Vector3(...s.pos), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY ?? 0), new THREE.Vector3(sc, sc, sc)); }), [spots]);
  return <Instanced geo={geo} mat={palmMats().scrub} mats={mats} shadow={false} />;
};
