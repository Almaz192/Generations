// Video 06: the Christmas tree in five eras + the gifts under it (agent A). A dense fir of instanced needle-spray cards
// (brush-free texture of needles, alpha-tested, NoInk so no crawling outlines) round a dark core; era lights (1962 big C9
// bulbs + silver tinsel icicles, 1981 coloured C7 bulbs + gold tinsel garland, 1998 multicolour mini-lights + red bead
// garland + candy canes, 2015 warm-white LEDs, 2026 warm micro-LEDs + wood-bead garland and matte decor), glass
// ornaments with caps, a topper, a stand + skirt, and wrapped gifts with ribbons and bows. Every light is visible
// (bulbs) and lights the room through a few point lights inside the tree.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NOINK } from "../../../../engine/ink";
import { NoInk, prism } from "../../../gen01/locations/house/kit";
import type { Era6 } from "../../eras";
import { B } from "../../../gen01/locations/genz/draw";
import { TREE, Tod } from "./layout";
import { NEEDLE_MAT, needleSpray, wrapPaper } from "./draw";

const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

type EraTree = {
  needle: [string, string, string]; fullness: number;
  bulbs: { n: number; r: number; long: number; cols: string[]; k: number; turns: number };
  orn: { n: number; cols: string[]; r: [number, number]; metal: number; rough: number };
  tinsel?: boolean; garland?: "gold" | "beads" | "wood"; canes?: boolean;
  topper: { color: string; glow: number; size: number };
  skirt: { color: string; trim?: string; collar?: boolean };
  glow: string;   // average colour of the bulbs (room light)
};
export const TREE_ERA: Record<Era6, EraTree> = {
  e62: { needle: ["#24502e", "#2c5a34", "#1e4628"], fullness: 0.9,
    bulbs: { n: 46, r: 0.021, long: 1.55, cols: ["#ff3a2a", "#2aa04a", "#2a6aff", "#ff9a1a", "#ffd23a", "#d84ad8"], k: 5, turns: 6 },
    orn: { n: 42, cols: ["#e85a8a", "#3ac0c0", "#d8d8e0", "#e8b83a", "#d83a3a", "#6a9ad8"], r: [0.034, 0.046], metal: 0.65, rough: 0.16 },
    tinsel: true, topper: { color: "#f4f0ff", glow: 2.5, size: 0.13 }, skirt: { color: "#f6f4f0" }, glow: "#ffb070" },
  e81: { needle: ["#2a4a2a", "#335430", "#22402a"], fullness: 1,
    bulbs: { n: 72, r: 0.015, long: 1.5, cols: ["#ff3a2a", "#2ab04a", "#2a6aff", "#ff9a1a", "#ffe03a"], k: 5, turns: 7 },
    orn: { n: 46, cols: ["#c8302e", "#e8b83a", "#c8302e", "#2e6a3e", "#d8a040"], r: [0.032, 0.044], metal: 0.55, rough: 0.2 },
    garland: "gold", topper: { color: "#e8c050", glow: 0, size: 0.14 }, skirt: { color: "#b82a24", trim: "#f2ece0" }, glow: "#ffb878" },
  e98: { needle: ["#1f4a2c", "#2a5634", "#1a4026"], fullness: 1,
    bulbs: { n: 230, r: 0.0085, long: 1.3, cols: ["#ff3a2a", "#3ad05a", "#3a7aff", "#ffb02a", "#ff5ad0"], k: 5, turns: 11 },
    orn: { n: 50, cols: ["#9a1e2a", "#d8b040", "#1e4a2e", "#c8c8d0", "#9a1e2a"], r: [0.03, 0.042], metal: 0.6, rough: 0.18 },
    garland: "beads", canes: true, topper: { color: "#f2d060", glow: 1.6, size: 0.14 }, skirt: { color: "#7a1820", trim: "#f6f4ee" }, glow: "#ffb898" },
  e15: { needle: ["#2a4e36", "#335a3e", "#24442e"], fullness: 1,
    bulbs: { n: 280, r: 0.0065, long: 1.2, cols: ["#ffd9a0", "#ffe2b4"], k: 6, turns: 12 },
    orn: { n: 54, cols: ["#e8c4b4", "#f4f2ee", "#c8ccd4", "#d8b088", "#f4f2ee"], r: [0.03, 0.045], metal: 0.55, rough: 0.22 },
    topper: { color: "#e2c08a", glow: 0.4, size: 0.13 }, skirt: { color: "#ece6da" }, glow: "#ffcf96" },
  e26: { needle: ["#2e4c38", "#38583f", "#26422f"], fullness: 1,
    bulbs: { n: 340, r: 0.0052, long: 1.1, cols: ["#ffd6a0", "#ffdcb0"], k: 6.5, turns: 14 },
    orn: { n: 46, cols: ["#b8c0a6", "#f2ece0", "#c88a6a", "#8a9a7e", "#e8dcc4"], r: [0.03, 0.046], metal: 0.08, rough: 0.6 },
    garland: "wood", topper: { color: "#c8a060", glow: 0.5, size: 0.12 }, skirt: { color: "#c8a878", collar: true }, glow: "#ffcf98" },
};

/** radius of the tree's silhouette at height y */
export const treeR = (y: number, H = TREE.h, R = TREE.r) => { const t = Math.min(1, Math.max(0, (y - 0.22) / (H - 0.32))); return R * Math.pow(1 - t, 0.92) + 0.02; };

// unit branch card: two crossed planes from x 0 .. 1 (u along x), width 1
const branchGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const a = new THREE.PlaneGeometry(1, 1); a.rotateX(-Math.PI / 2); a.translate(0.5, 0, 0);
    const b = new THREE.PlaneGeometry(1, 0.6); b.translate(0.5, 0, 0);
    const pa = a.toNonIndexed(), pb = b.toNonIndexed();
    const out = new THREE.BufferGeometry();
    for (const k of ["position", "normal", "uv"]) {
      const A = pa.getAttribute(k).array as Float32Array, Bb = pb.getAttribute(k).array as Float32Array, C = new Float32Array(A.length + Bb.length);
      C.set(A); C.set(Bb, A.length); out.setAttribute(k, new THREE.BufferAttribute(C, k === "uv" ? 2 : 3));
    }
    g = out;
    return g;
  };
})();

/** the fir: instanced branch cards (3 needle tones) + a dark core. Needles: NEEDLE_MAT (opaque pass, cut at 0.5 with a smoothed 1-px edge, depth
 *  write (blended cards re-sorted per frame and their thin alpha edges flickered: owner, no shimmer); the needle
 *  texture is coarse with a solid body so the cut edge is low-frequency */
const Fir: React.FC<{ era: Era6 }> = ({ era }) => {
  const E = TREE_ERA[era];
  const meshes = useMemo(() => {
    const H = TREE.h - 0.12, mats = E.needle.map((c, i) => new THREE.MeshStandardMaterial({ map: needleSpray(i + 3, c), ...NEEDLE_MAT, side: THREE.DoubleSide, roughness: 0.85 }));
    const lists: THREE.Matrix4[][] = [[], [], []];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let n = 0;
    for (let y = 0.3; y < H; y += 0.045) {
      const rad = treeR(y), cnt = Math.max(5, Math.round((7 + 30 * rad) * E.fullness));
      for (let k = 0; k < cnt; k++, n++) {
        const a = (k / cnt) * Math.PI * 2 + hash(n, 1) * 0.6 + y * 7;
        const L = rad * (0.95 + hash(n, 2) * 0.35) + 0.04, droop = -0.32 - hash(n, 3) * 0.25 + (y > H - 0.3 ? 0.35 : 0);
        e.set(hash(n, 4) * 0.6 - 0.3, -a, droop, "YZX"); q.setFromEuler(e);
        m.compose(new THREE.Vector3(TREE.pos[0] + Math.cos(a) * 0.03, y + hash(n, 5) * 0.03, TREE.pos[2] + Math.sin(a) * 0.03), q, new THREE.Vector3(L, 1, L * (0.42 + hash(n, 6) * 0.2)));
        lists[n % 3].push(m.clone());
      }
    }
    return lists.map((l, i) => {
      const im = new THREE.InstancedMesh(branchGeo(), mats[i], l.length);
      l.forEach((mm, j) => im.setMatrixAt(j, mm));
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.receiveShadow = true; im.layers.set(NOINK); im.renderOrder = 1;
      return im;
    });
  }, [era, E]);
  const core = useMemo(() => std(B.mix(E.needle[2], E.needle[0], 0.4), 0.95), [E]);   // close to the needles: low contrast behind the card edges
  return (
    <group>
      {meshes.map((im, i) => <primitive key={i} object={im} dispose={null} />)}
      <NoInk><mesh material={core} position={[TREE.pos[0], 0.2 + (TREE.h - 0.3) / 2, TREE.pos[2]]}><coneGeometry args={[TREE.r * 0.72, TREE.h - 0.3, 24, 1, true]} /></mesh></NoInk>
    </group>
  );
};

/** points on the tree surface along a spiral (bulbs, ornaments) */
function spiral(n: number, turns: number, inset: number, seed: number, y0 = 0.32, y1 = TREE.h - 0.22): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + hash(i, seed) * 0.6) / n, y = y0 + (y1 - y0) * t;
    const a = t * turns * Math.PI * 2 + (hash(i, seed + 1) - 0.5) * 0.9;
    const r = treeR(y) * (inset + hash(i, seed + 2) * 0.12);
    out.push([TREE.pos[0] + Math.cos(a) * r, y - hash(i, seed + 3) * 0.04, TREE.pos[2] + Math.sin(a) * r]);
  }
  return out;
}

const Bulbs: React.FC<{ era: Era6; on: number; f: number }> = ({ era, on, f }) => {
  const E = TREE_ERA[era].bulbs;
  const mesh = useMemo(() => {
    const geo = new THREE.SphereGeometry(E.r, 10, 8); geo.scale(1, E.long, 1);
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const im = new THREE.InstancedMesh(geo, mat, E.n);
    const pts = spiral(E.n, E.turns, 0.98, 11);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    pts.forEach((p, i) => {
      // big bulbs point outward / up a little
      const a = Math.atan2(p[2] - TREE.pos[2], p[0] - TREE.pos[0]);
      m.makeRotationFromEuler(new THREE.Euler(0, -a, -0.9 + hash(i, 9) * 0.4)).setPosition(p[0], p[1], p[2]);
      im.setMatrixAt(i, m);
      c.set(E.cols[i % E.cols.length]); im.setColorAt(i, c.multiplyScalar(E.k));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); im.layers.set(NOINK);
    return im;
  }, [era, E]);
  // the bulbs are a constant glow (no blinking: nothing flickers); `on` dims them
  (mesh.material as THREE.MeshBasicMaterial).color.setScalar(0.15 + 0.85 * on);
  void f;
  return <primitive object={mesh} dispose={null} />;
};

const Ornaments: React.FC<{ era: Era6 }> = ({ era }) => {
  const O = TREE_ERA[era].orn;
  const objs = useMemo(() => {
    const ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), std("#ffffff", O.rough, O.metal, { envMapIntensity: 1.4 }), O.n);
    const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.26, 0.32, 10), std("#c8a85a", 0.3, 0.9), O.n);
    const pts = spiral(O.n, 5.3, 0.86, 23, 0.36, TREE.h - 0.35);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    pts.forEach((p, i) => {
      const r = O.r[0] + (O.r[1] - O.r[0]) * hash(i, 31) * (p[1] > 1.4 ? 0.4 : 1);
      m.makeScale(r, r, r).setPosition(p[0], p[1] - r, p[2]); ball.setMatrixAt(i, m);
      c.set(O.cols[i % O.cols.length]); ball.setColorAt(i, c);
      m.makeScale(r, r, r).setPosition(p[0], p[1] + r * 0.05, p[2]); cap.setMatrixAt(i, m);
    });
    for (const im of [ball, cap]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = false; }
    if (ball.instanceColor) ball.instanceColor.needsUpdate = true;
    return [ball, cap];
  }, [era, O]);
  return <>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</>;
};

/** 1962 silver tinsel icicles hanging from the branch tips */
const Tinsel: React.FC = () => {
  const im = useMemo(() => {
    const n = 380, mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.0065, 1), std("#e2e4ea", 0.42, 0.7, { side: THREE.DoubleSide, envMapIntensity: 1.2 }), n);   // wider, satin: no sparkle
    const pts = spiral(n, 31, 0.93, 41, 0.34, TREE.h - 0.3), m = new THREE.Matrix4();
    pts.forEach((p, i) => { const L = 0.09 + hash(i, 43) * 0.12; m.compose(new THREE.Vector3(p[0], p[1] - L / 2, p[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i, 44) * 6.28), new THREE.Vector3(1, L, 1)); mesh.setMatrixAt(i, m); });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.layers.set(NOINK);
    return mesh;
  }, []);
  return <primitive object={im} dispose={null} />;
};

/** garland spiral: gold tinsel rope (1981), red beads (1998), wood beads (2026) */
const Garland: React.FC<{ kind: "gold" | "beads" | "wood" }> = ({ kind }) => {
  const obj = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const N = 260, turns = 3.2;
    for (let i = 0; i <= N; i++) {
      const t = i / N, y = 0.42 + (TREE.h - 0.75) * t, a = t * turns * Math.PI * 2 + 1.0;
      const r = treeR(y) * 0.9 + 0.01, sag = Math.sin(t * turns * Math.PI * 2 * 3) * 0.025;
      pts.push(new THREE.Vector3(TREE.pos[0] + Math.cos(a) * r, y + sag, TREE.pos[2] + Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    if (kind === "gold") {
      const g = new THREE.TubeGeometry(curve, 600, 0.016, 7, false);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (hash(i, 1) - 0.5) * 0.005, p.getY(i) + (hash(i, 2) - 0.5) * 0.005, p.getZ(i) + (hash(i, 3) - 0.5) * 0.005);
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, std("#e0b850", 0.5, 0.65, { envMapIntensity: 1.2 }));   // satin gold, soft facets: no sparkle
      mesh.layers.set(NOINK);
      return mesh;
    }
    const L = curve.getLength(), r = kind === "wood" ? 0.011 : 0.008, n = Math.floor(L / (r * 2.3));
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), kind === "wood" ? std("#c8a070", 0.6) : std("#c81e2a", 0.2, 0.3), n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const pp = curve.getPointAt(i / n); m.makeTranslation(pp.x, pp.y, pp.z); im.setMatrixAt(i, m); }
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.layers.set(NOINK);
    return im;
  }, [kind]);
  return <primitive object={obj} dispose={null} />;
};

/** 1998 candy canes hooked on branch tips (red-white striped) */
const CandyCanes: React.FC = () => {
  const objs = useMemo(() => {
    const t = document.createElement("canvas"); t.width = 64; t.height = 64;
    const g = t.getContext("2d")!; g.fillStyle = "#f8f4ee"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#d0202a";
    for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 8, 0); g.lineTo(k + 72, 64); g.lineTo(k + 64, 64); g.fill(); }
    const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 6); tx.anisotropy = 8;
    const mat = std("#ffffff", 0.3, 0, { map: tx });
    const stick = new THREE.CylinderGeometry(0.006, 0.006, 0.11, 8); stick.translate(0, -0.055, 0);
    const hook = new THREE.TorusGeometry(0.016, 0.006, 6, 12, Math.PI); hook.translate(0.016, 0, 0);
    const pts = spiral(14, 4.3, 0.9, 61, 0.5, TREE.h - 0.5), m = new THREE.Matrix4();
    const a = new THREE.InstancedMesh(stick, mat, pts.length), b = new THREE.InstancedMesh(hook, mat, pts.length);
    pts.forEach((p, i) => { m.compose(new THREE.Vector3(p[0], p[1] - 0.01, p[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i, 62) * 6.28), new THREE.Vector3(1, 1, 1)); a.setMatrixAt(i, m); b.setMatrixAt(i, m); });
    for (const im of [a, b]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
    return [a, b];
  }, []);
  return <>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</>;
};

const starPts = (r: number): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.42 : r; return [Math.cos(a) * rr, Math.sin(a) * rr] as [number, number]; });
const Topper: React.FC<{ era: Era6 }> = ({ era }) => {
  const T = TREE_ERA[era].topper;
  const g = useMemo(() => { const p = prism(starPts(T.size / 2), 0.025, 1); p.translate(0, 0, 0.0125); return p; }, [T.size]);
  const m = useMemo(() => std(T.color, 0.25, T.glow ? 0.2 : 0.85, T.glow ? { emissive: T.color, emissiveIntensity: T.glow } : {}), [T]);
  return (
    <group position={[TREE.pos[0], TREE.h - 0.02, TREE.pos[2]]} rotation-y={-0.55}>
      <mesh geometry={g} material={m} position-y={T.size * 0.42} />
      <mesh material={m} position-y={0.0}><cylinderGeometry args={[0.012, 0.018, 0.08, 8]} /></mesh>
    </group>
  );
};

const Stand: React.FC<{ era: Era6 }> = ({ era }) => {
  const S = TREE_ERA[era].skirt;
  const g = useMemo(() => {
    const d = new THREE.CircleGeometry(0.72, 64, 0, Math.PI * 2);
    const p = d.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x); p.setZ(i, r > 0.5 ? 0.012 * Math.sin(a * 11) * (r - 0.5) * 4 : 0); }
    d.rotateX(-Math.PI / 2); d.computeVertexNormals();
    return { skirt: d, trim: new THREE.TorusGeometry(0.72, 0.03, 8, 64) };
  }, []);
  const m = useMemo(() => ({ skirt: std(S.color, 0.95), trim: std(S.trim ?? S.color, 0.95), trunk: std("#5a3e28", 0.9), collar: std("#b08a5a", 0.85) }), [S]);
  const [x, , z] = TREE.pos;
  return (
    <group>
      <mesh material={m.trunk} position={[x, 0.16, z]}><cylinderGeometry args={[0.04, 0.05, 0.32, 10]} /></mesh>
      {S.collar ? (
        <mesh material={m.collar} position={[x, 0.15, z]} castShadow receiveShadow><cylinderGeometry args={[0.3, 0.27, 0.3, 32]} /></mesh>
      ) : (
        <>
          <mesh geometry={g.skirt} material={m.skirt} position={[x, 0.022, z]} receiveShadow />
          {S.trim ? <mesh geometry={g.trim} material={m.trim} position={[x, 0.03, z]} rotation-x={Math.PI / 2} receiveShadow /> : null}
        </>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- gifts
export type GiftSpec = { pos: V3; size: V3; rotY: number; paper: number; ribbon: string };
const RIB: Record<Era6, string[]> = { e62: ["#f4efe2", "#c8302e", "#e8c14a"], e81: ["#e8c14a", "#c8302e", "#f2ece0"], e98: ["#e8c860", "#f0f0f4", "#9a1e2a"], e15: ["#c8a06a", "#2e3a4a", "#e8c4b4"], e26: ["#a8463a", "#e8dcc4", "#5a6a4e"] };
/** the gifts under the tree (world positions; feet on the floor) */
export const giftsFor = (era: Era6): GiftSpec[] => {
  const [x, , z] = TREE.pos, r = RIB[era];
  const L: [number, number, number, number, number, number][] = [
    // dx, dz, w, h, d, rotY
    [-0.55, 0.38, 0.42, 0.24, 0.32, 0.25], [-0.12, 0.62, 0.32, 0.16, 0.26, -0.35], [0.3, 0.5, 0.36, 0.3, 0.3, 0.1],
    [-0.62, -0.05, 0.3, 0.36, 0.3, 0.6], [0.58, 0.12, 0.28, 0.2, 0.36, -0.2], [-0.32, 0.86, 0.24, 0.12, 0.2, 0.7],
    [0.08, 0.86, 0.2, 0.2, 0.2, 0.3], [-0.85, 0.5, 0.26, 0.18, 0.22, -0.5],
  ];
  return L.map(([dx, dz, w, h, d, ry], i) => ({ pos: [x + dx, 0, z + dz] as V3, size: [w, h, d] as V3, rotY: ry, paper: i, ribbon: r[i % r.length] }));
};

export const Gift: React.FC<{ era: Era6; g: GiftSpec; lid?: number }> = ({ era, g, lid = 0 }) => {
  const [w, h, d] = g.size;
  const geo = useMemo(() => ({ box: new RoundedBoxGeometry(w, h, d, 2, 0.006), loop: new THREE.TorusGeometry(0.035, 0.011, 6, 16) }), [w, h, d]);
  const m = useMemo(() => {
    const t = wrapPaper(era, g.paper).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 0.22), Math.max(1, h / 0.22)); t.needsUpdate = true;
    return { paper: std("#ffffff", 0.55, 0, { map: t }), rib: std(g.ribbon, 0.35, 0.15) };
  }, [era, g.paper, g.ribbon, w, h]);
  const rw = 0.03;
  return (
    <group position={g.pos} rotation-y={g.rotY}>
      <mesh geometry={geo.box} material={m.paper} position-y={h / 2} castShadow receiveShadow />
      {/* ribbons: thin bands 3 mm proud of the paper */}
      <mesh material={m.rib} position-y={h / 2}><boxGeometry args={[w + 0.006, h + 0.006, rw]} /></mesh>
      <mesh material={m.rib} position-y={h / 2}><boxGeometry args={[rw, h + 0.014, d + 0.014]} /></mesh>
      {lid === 0 ? (
        <group position-y={h + 0.012}>
          <mesh geometry={geo.loop} material={m.rib} position={[0.028, 0.02, 0]} rotation={[0, 0.3, 0.5]} scale={[1.2, 0.8, 1]} />
          <mesh geometry={geo.loop} material={m.rib} position={[-0.028, 0.02, 0]} rotation={[0, -0.3, -0.5]} scale={[1.2, 0.8, 1]} />
          <mesh material={m.rib} position-y={0.004}><sphereGeometry args={[0.016, 10, 8]} /></mesh>
        </group>
      ) : null}
    </group>
  );
};

export type TreeProps = { era: Era6; tod: Tod; f?: number; lights?: number; gifts?: boolean | number[]; roomLight?: number; lite?: boolean };
/** the whole tree corner: fir, lights, ornaments, era extras, topper, stand / skirt, gifts */
export const ChristmasTree: React.FC<TreeProps> = ({ era, tod, f = 0, lights = 1, gifts = true, roomLight = 1, lite = false }) => {
  const E = TREE_ERA[era];
  const list = giftsFor(era).filter((_, i) => gifts === true || (Array.isArray(gifts) && gifts.includes(i)));
  const k = (tod === "eve" ? 1.0 : 0.45) * roomLight * lights;
  const [x, , z] = TREE.pos;
  return (
    <group>
      <Fir era={era} />
      <Bulbs era={era} on={lights} f={f} />
      <Ornaments era={era} />
      {E.tinsel ? <Tinsel /> : null}
      {E.garland ? <Garland kind={E.garland} /> : null}
      {E.canes ? <CandyCanes /> : null}
      <Topper era={era} />
      <Stand era={era} />
      {gifts ? list.map((g, i) => <Gift key={i} era={era} g={g} />) : null}
      {!lite && k > 0 ? (
        <>
          <pointLight position={[x + 0.25, 0.7, z + 0.6]} color={E.glow} intensity={1.3 * k} distance={4} decay={1.8} />
          <pointLight position={[x - 0.1, 1.45, z + 0.45]} color={E.glow} intensity={0.9 * k} distance={3.5} decay={1.8} />
          <pointLight position={[x - 0.45, 0.35, z + 0.9]} color={E.glow} intensity={0.7 * k} distance={2.5} decay={2} />
        </>
      ) : null}
    </group>
  );
};
