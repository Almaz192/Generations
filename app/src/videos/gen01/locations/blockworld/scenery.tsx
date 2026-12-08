// Blockworld scenery: sky, tiled plaza and grass, the stepped pedestal, curb, mounds, block trees, bushes, flowers,
// waving flags, floating sign blocks, voxel hills and mountains, floating islands and blocky clouds.
// Static parts are built once into InstancedMeshes; flags, signs and clouds move with the frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../../../engine/ink";
/** `layers={NOINK_L}`: on NOINK from creation (a ref / layout effect can run after the frame is drawn) */
const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
import { untone } from "../../../../engine/tone";
import { ATLAS, Atlas, Pool, Xf, hash, liveMesh, mat, noise2, rng, smooth, vox } from "./kit";
import type { V3 } from "./kit";
import { BLOCK, onPath } from "./layout";
import * as TX from "./textures";

const DIRT: Atlas = { cells: 3, face: [2, 2, 2, 2, 2, 2] };
const PLAIN2: Atlas = { cells: 2, face: [1, 1, 1, 1, 1, 1] };
const pick = <T,>(arr: T[], u: number) => arr[Math.min(arr.length - 1, Math.floor(u * arr.length))];
const prim = (o: THREE.Object3D, k?: string) => <primitive key={k} object={o} dispose={null} />;

// ---------------------------------------------------------------- sky
export const SKY = { top: "#3f9dfa", horizon: "#cfe9ff" };
export const Sky: React.FC<{ top?: string; horizon?: string }> = ({ top = SKY.top, horizon = SKY.horizon }) => {
  const m = useMemo(() => {
    const t = untone(top), h = untone(horizon);
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Vector3(t.r, t.g, t.b) }, uHor: { value: new THREE.Vector3(h.r, h.g, h.b) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.5+0.02,0.0,1.0); gl_FragColor = vec4(mix(uHor,uTop,pow(h,0.7)),1.0); }",
    });
  }, [top, horizon]);
  return <mesh material={m} renderOrder={-10} layers={NOINK_L}><sphereGeometry args={[480, 32, 16]} /></mesh>;
};

// ---------------------------------------------------------------- ground
const GRASS = ["#74c24a", "#7dcb51", "#6cb944", "#84d058", "#71be47", "#79c84d"];
export const Ground: React.FC<{ carpet?: boolean }> = ({ carpet = true }) => {
  const objs = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const grass = new Pool(), stone = new Pool(), path = new Pool(), gold = new Pool();
    const R = 30, c = new THREE.Color(), dark = new THREE.Color("#5ea83b"), lite = new THREE.Color("#93d866");
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const d = Math.hypot(i, j);
      if (d > R + 0.5 || (Math.abs(i) <= 1 && Math.abs(j) <= 1)) continue;
      const h = hash(i * 131 + j, 3), p: V3 = [i, 0.004, j];
      if (d <= 2.75) gold.add(p, 1, 0, c.set(h < 0.5 ? "#f2c14e" : "#e8b23a").multiplyScalar(0.96 + 0.08 * hash(i, j)));
      else if (d <= BLOCK.plazaRadius) {
        const ring = Math.floor((d - 2.75) / 1.7) % 2, diag = Math.abs(Math.abs(i) - Math.abs(j)) <= 0 && d < 8.5;
        c.set(diag ? "#cfdbe8" : ring ? "#ddd6c9" : "#ebe6dc").multiplyScalar(0.95 + 0.09 * h);
        stone.add(p, 1, (Math.floor(hash(i, j + 7) * 4) * Math.PI) / 2, c);
      } else if (onPath(i, j)) path.add(p, 1, (Math.floor(h * 4) * Math.PI) / 2, c.set(pick(["#e0cba6", "#d6be95", "#e6d4b2"], h)));
      else {
        const n = noise2(i * 3.1, j * 3.1, 5) * 0.5 + 0.5;
        c.set(pick(GRASS, h));
        if (n < 0.3) c.lerp(dark, 0.35); else if (n > 0.72) c.lerp(lite, 0.3);
        grass.add(p, 1, (Math.floor(hash(j, i) * 4) * Math.PI) / 2, c);
      }
    }
    const grassT = TX.tileGrass(), stoneT = TX.tileStone();
    const out: THREE.Object3D[] = [
      grass.build(quad, mat(grassT, { roughness: 0.95 }), { cast: false }),
      stone.build(quad, mat(stoneT, { roughness: 0.8 }), { cast: false }),
      path.build(quad, mat(stoneT, { roughness: 0.85 }), { cast: false }),
      gold.build(quad, mat(stoneT, { roughness: 0.45, metalness: 0.25 }), { cast: false }),
    ];
    // far grass: one big plane with the same tile texture repeated (1 m tiles)
    const farT = TX.tileGrass().clone();
    farT.wrapS = farT.wrapT = THREE.RepeatWrapping; farT.repeat.set(1000, 1000); farT.needsUpdate = true;
    const far = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000).rotateX(-Math.PI / 2), mat(farT, { roughness: 0.95, color: "#76c44b" }));
    far.position.y = -0.01; far.receiveShadow = true;
    out.push(far);
    if (carpet) {
      const { halfW, z0, z1 } = BLOCK.carpet, ct = TX.carpetTex().clone();
      ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1, (z1 - z0) / (halfW * 4)); ct.needsUpdate = true;
      const cm = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, z1 - z0).rotateX(-Math.PI / 2), mat(ct, { roughness: 0.9 }));
      cm.position.set(0, 0.012, (z0 + z1) / 2); cm.receiveShadow = true;
      out.push(cm);
    }
    return out;
  }, [carpet]);
  return <group>{objs.map((o, i) => prim(o, String(i)))}</group>;
};

// ---------------------------------------------------------------- pedestal
export const Pedestal: React.FC = () => {
  const objs = useMemo(() => {
    const [A, B, C] = BLOCK.tiers;
    const stone = new Pool(), vio = new Pool(), gold = new Pool(), studs = new Pool();
    const hA = A.top, hB = B.top - A.top, hC = C.top - B.top;
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) stone.add([x, hA / 2, z], 1, 0, (x + z) % 2 ? "#eef0f6" : "#e2e5ee");
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) vio.add([x, A.top + hB / 2, z], 1, 0, (x * z > 0) ? "#8a63f2" : "#7b55e6");
    gold.add([0, B.top + hC / 2, 0], 1, 0, "#ffffff");
    for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) studs.add([x, A.top + 0.15, z], 1, 0, "#ffffff");
    const stoneM = mat(TX.stoneBlock(), { roughness: 0.75 });
    const goldM = mat(TX.goldBlock(), { roughness: 0.35, metalness: 0.35 });
    return [
      stone.build(vox(1, hA, 1, 0.05), stoneM),
      vio.build(vox(1, hB, 1, 0.05), mat(TX.stoneBlock(), { roughness: 0.6 })),
      gold.build(vox(C.half * 2, hC, C.half * 2, 0.06, ATLAS.sides), goldM),
      studs.build(vox(0.3, 0.3, 0.3, 0.05, PLAIN2), goldM),
    ];
  }, []);
  return <group>{objs.map((o, i) => prim(o, String(i)))}</group>;
};

// ---------------------------------------------------------------- surroundings (static)
type Spot = { x: number; z: number; r: number };
/** deterministic scatter in a ring, away from the paths and from earlier spots */
function scatter(n: number, r0: number, r1: number, seed: number, minD: number, avoid: Spot[], pathM = 1.6): Spot[] {
  const r = rng(seed), out: Spot[] = [];
  for (let k = 0; k < 4000 && out.length < n; k++) {
    const rr = r0 + (r1 - r0) * r(), a = r() * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (onPath(x, z, pathM)) continue;
    if ([...out, ...avoid].some((s) => Math.hypot(s.x - x, s.z - z) < minD + s.r)) continue;
    out.push({ x, z, r: minD * 0.5 });
  }
  return out;
}
const LEAF = ["#4fae3a", "#5fbf45", "#43a236", "#6cc84e", "#58b83f"];

/** a block tree into the trunk / leaf pools at (x, y0, z), size multiplier k */
function addTree(trunk: Pool, leaf: Pool, x: number, y0: number, z: number, seed: number, k = 1) {
  const r = rng(seed), H = 3 + (r() < 0.45 ? 1 : 0), s = 0.9 * k, c = new THREE.Color();
  for (let i = 0; i < H; i++) trunk.add([x, y0 + (i + 0.5) * k, z], [k, k, k], 0, "#ffffff");
  const top = y0 + H * k;
  const put = (dx: number, dy: number, dz: number) => leaf.add([x + dx * s, top + dy * s, z + dz * s], k, 0, c.set(pick(LEAF, r())).multiplyScalar(0.92 + 0.14 * r()));
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    if (!(dx === 0 && dz === 0) && !(Math.abs(dx) + Math.abs(dz) === 2 && r() < 0.35)) put(dx, -0.45, dz);
    if (!(Math.abs(dx) + Math.abs(dz) === 2 && r() < 0.5)) put(dx, 0.5, dz);
  }
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (dx === 0 && dz === 0 || r() < 0.7) put(dx, 1.45, dz);
}

export const Surroundings: React.FC = () => {
  const objs = useMemo(() => {
    const curb = new Pool(), grassB = new Pool(), trunk = new Pool(), leaf = new Pool(), bush = new Pool(), stem = new Pool(), petal = new Pool();
    const c = new THREE.Color();
    // curb ring of stone slabs just outside the plaza (open where the paths leave)
    for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) {
      const d = Math.hypot(i, j);
      if (d > BLOCK.plazaRadius && d <= BLOCK.plazaRadius + 1 && !onPath(i, j)) curb.add([i, 0.15, j], 1, 0, c.set("#dcd7cd").multiplyScalar(0.94 + 0.1 * hash(i, j)));
    }
    // grassy mounds (1-2 blocks high)
    const mounds: Spot[] = [];
    for (const m of scatter(7, 13, 24, 31, 7, [], 3)) {
      const r = rng(m.x * 7 + m.z), w = 3 + Math.floor(r() * 3), d = 3 + Math.floor(r() * 2), x0 = Math.round(m.x), z0 = Math.round(m.z);
      for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) {
        if ((a === 0 || a === w - 1) && (b === 0 || b === d - 1) && r() < 0.5) continue;
        grassB.add([x0 + a - (w - 1) / 2, 0.5, z0 + b - (d - 1) / 2], 1, 0, c.setScalar(0.94 + 0.1 * r()));
        if (w >= 4 && d >= 4 && a > 0 && a < w - 1 && b > 0 && b < d - 1 && r() < 0.8) grassB.add([x0 + a - (w - 1) / 2, 1.5, z0 + b - (d - 1) / 2], 1, 0, c.setScalar(0.95 + 0.08 * r()));
      }
      mounds.push({ x: m.x, z: m.z, r: Math.max(w, d) * 0.6 });
    }
    // trees
    const trees = scatter(16, 11.8, 26, 41, 4.2, mounds, 2.2);
    trees.forEach((t, i) => addTree(trunk, leaf, t.x, 0, t.z, 50 + i));
    // bushes and flower clusters
    const bushes = scatter(22, 10.9, 27, 61, 1.6, [...mounds, ...trees], 1.7);
    bushes.forEach((b, i) => {
      const r = rng(70 + i), n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const s = 0.55 + 0.25 * r();
        bush.add([b.x + (r() - 0.5) * 0.7, s / 2, b.z + (r() - 0.5) * 0.7], s, r() * 0.6, c.set(pick(LEAF, r())).multiplyScalar(0.9 + 0.15 * r()));
      }
    });
    const FL = ["#ff5a7a", "#ffd23a", "#ffffff", "#b07aff", "#ff8a3a", "#5ab0ff"];
    scatter(34, 10.9, 28, 81, 1.4, [...mounds, ...trees, ...bushes], 1.6).forEach((f0, i) => {
      const r = rng(90 + i), col = pick(FL, r()), n = 5 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) {
        const x = f0.x + (r() - 0.5) * 1.5, z = f0.z + (r() - 0.5) * 1.5, h = 0.14 + 0.1 * r();
        stem.add([x, h / 2, z], [1, h / 0.18, 1], 0, "#4f9a33");
        petal.add([x, h + 0.04, z], 0.9 + 0.3 * r(), r() * 1.5, r() < 0.8 ? col : pick(FL, r()));
      }
    });
    const stoneM = mat(TX.stoneBlock(), { roughness: 0.8 });
    const leafM = mat(TX.leafBlock(), { roughness: 0.9 });
    return [
      curb.build(vox(1, 0.3, 1, 0.05), stoneM),
      grassB.build(vox(1, 1, 1, 0.06, ATLAS.grass), mat(TX.grassBlock(), { roughness: 0.92 })),
      trunk.build(vox(0.55, 1, 0.55, 0.05), mat(TX.woodBlock(), { roughness: 0.9 })),
      leaf.build(vox(0.9, 0.9, 0.9, 0.08), leafM),
      bush.build(vox(1, 1, 1, 0.1), leafM),
      stem.build(vox(0.04, 0.18, 0.04, 0), mat(null, { roughness: 0.9 }), { cast: false }),
      petal.build(vox(0.13, 0.09, 0.13, 0.02), mat(null, { roughness: 0.7 }), { cast: false }),
    ];
  }, []);
  return <group>{objs.map((o, i) => prim(o, String(i)))}</group>;
};

// ---------------------------------------------------------------- flags (waving)
const FLAG_COL = ["#ff4d5e", "#ffcf3a", "#3a86ff", "#5ad15a", "#a066ff", "#ff8a3a", "#2ec4b6", "#ff5ac8"];
const FLAG_POS = Array.from({ length: 8 }, (_, k) => { const a = ((22.5 + k * 45) * Math.PI) / 180, r = BLOCK.plazaRadius + 0.5; return [Math.sin(a) * r, Math.cos(a) * r] as [number, number]; });
export const Flags: React.FC<{ f: number }> = ({ f }) => {
  const o = useMemo(() => {
    const poles = new Pool(), caps = new Pool();
    for (const [x, z] of FLAG_POS) { poles.add([x, 0.3 + 2.0, z], 1, 0, "#f4f1ea"); caps.add([x, 4.45, z], 1, Math.PI / 4, "#ffffff"); }
    const flags = liveMesh(vox(0.42, 0.72, 0.05, 0.02), mat(TX.fleck(), { roughness: 0.85, metalness: 0 }), FLAG_POS.length * 3);
    FLAG_POS.forEach((_, k) => { for (let s = 0; s < 3; s++) flags.setColorAt(k * 3 + s, new THREE.Color(FLAG_COL[k])); });
    if (flags.instanceColor) flags.instanceColor.needsUpdate = true;
    return {
      flags,
      statics: [poles.build(vox(0.14, 4.0, 0.14, 0.03), mat(TX.stoneBlock(), { roughness: 0.7 })),
        caps.build(vox(0.26, 0.26, 0.26, 0.04, PLAIN2), mat(TX.goldBlock(), { roughness: 0.35, metalness: 0.35 }))],
    };
  }, []);
  const X = useMemo(() => new Xf(), []), Y = useMemo(() => new Xf(), []);
  FLAG_POS.forEach(([x, z], k) => {
    X.ident().T(x, 3.85, z).Ry(-0.6 + 0.18 * Math.sin(f * 0.11 + k)).T(0.07, 0, 0);
    for (let s = 0; s < 3; s++) {
      X.Ry(0.32 * Math.sin(f * 0.23 - s * 1.1 + k * 1.7));
      Y.set(X.m).T(0.21, 0, 0);
      o.flags.setMatrixAt(k * 3 + s, Y.m);
      X.T(0.42, 0, 0);
    }
  });
  o.flags.instanceMatrix.needsUpdate = true;
  return <group>{o.statics.map((m, i) => prim(m, String(i)))}{prim(o.flags, "flags")}</group>;
};

// ---------------------------------------------------------------- floating sign blocks
const SIGNS: { word: string; color: string; icon: "coin" | "paw" | "crown" | "play"; a: number; y: number }[] = [
  { word: "SHOP", color: "#ffd23a", icon: "coin", a: 215, y: 3.7 },
  { word: "PETS", color: "#7ae0ff", icon: "paw", a: 145, y: 4.1 },
  { word: "VIP", color: "#ffd23a", icon: "crown", a: 35, y: 3.9 },
  { word: "PLAY", color: "#7cf07c", icon: "play", a: 320, y: 4.3 },
];
export const Signs: React.FC<{ f: number }> = ({ f }) => {
  const meshes = useMemo(() => SIGNS.map((s, k) => {
    const m = new THREE.Mesh(vox(1.5, 1.5, 0.45, 0.08, ATLAS.sign), mat(TX.signTex(s.word, s.color, s.icon, 400 + k * 20), { roughness: 0.8 }));
    m.castShadow = true;
    return m;
  }), []);
  SIGNS.forEach((s, k) => {
    const a = (s.a * Math.PI) / 180, r = 11.6, x = Math.sin(a) * r, z = Math.cos(a) * r;
    meshes[k].position.set(x, s.y + 0.16 * Math.sin(f * 0.07 + k * 1.9), z);
    meshes[k].rotation.set(0.05 * Math.sin(f * 0.05 + k), Math.atan2(-x, -z) + 0.22 * Math.sin(f * 0.035 + k * 2.1), 0.04 * Math.sin(f * 0.06 + k * 0.7));
  });
  return <group>{meshes.map((m, i) => prim(m, String(i)))}</group>;
};

// ---------------------------------------------------------------- distance: hills, mountains, floating islands
export const Distance: React.FC = () => {
  const objs = useMemo(() => {
    const hill = new Pool(), rock = new Pool(), snow = new Pool(), isG = new Pool(), isD = new Pool(), trunk = new Pool(), leaf = new Pool();
    const S = 3, HS = 2, c = new THREE.Color();
    // terraced hills (2 m steps, grass top + grass-fringed sides) rising into blue-grey rock mountains with snow
    for (let i = -38; i <= 38; i++) for (let j = -38; j <= 38; j++) {
      const x = i * S, z = j * S, r = Math.hypot(x, z);
      if (r < 31 || r > 114) continue;
      const base = smooth((r - 31) / 36) * 4.5 + smooth((r - 74) / 34) * 8.5;
      const n = noise2(x, z, 1.3) * 3.2 + noise2(x * 2.3, z * 2.3, 4.1) * 1.3;
      const hb = Math.round(base + n - 1.2);
      if (hb <= 0) continue;
      const H = hb * HS;
      if (hb < 9) hill.add([x, H / 2, z], [1, H, 1], 0, c.setScalar(0.9 + 0.12 * hash(i, j)));
      else {
        rock.add([x, H / 2, z], [1, H, 1], 0, c.set(hash(i, j) < 0.5 ? "#a9b7cc" : "#9eacc2"));
        if (hb >= 11) snow.add([x, H + 0.25, z], 1, 0, c.set("#f6f9ff"));
      }
    }
    // floating islands: grass disc on top, shrinking dirt layers below, a big tree
    const ISL: [number, number, number, number][] = [[-30, 17, -40, 3], [36, 22, -27, 2.6], [6, 29, -66, 3.6], [-26, 21, 36, 2.6], [40, 26, 30, 2.2]];
    ISL.forEach(([cx, cy, cz, R], n) => {
      const r = rng(500 + n);
      for (let k = 0; k < 6; k++) {
        const Rk = R - k * 0.75 + (r() - 0.5) * 0.4;
        if (Rk < 0.4) break;
        const m = Math.ceil(Rk);
        for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) {
          if (Math.hypot(a, b) > Rk + 0.2) continue;
          (k === 0 ? isG : isD).add([cx + a * 2, cy - k * 2, cz + b * 2], 1, 0, c.setScalar(0.92 + 0.1 * r()));
        }
      }
      addTree(trunk, leaf, cx + (r() - 0.5) * 2, cy + 1, cz + (r() - 0.5) * 2, 600 + n, 1.7);
    });
    const gb = TX.grassBlock();
    const grassM = mat(gb, { roughness: 0.95 });
    return [
      hill.build(vox(S, 1, S, 0, ATLAS.grass), grassM, { cast: false, noink: true }),
      rock.build(vox(S, 1, S, 0), mat(TX.stoneBlock(), { roughness: 0.9 }), { cast: false, noink: true }),
      snow.build(vox(S, 0.5, S, 0), mat(TX.stoneBlock(), { roughness: 0.9 }), { cast: false, noink: true }),
      isG.build(vox(2, 2, 2, 0.12, ATLAS.grass), grassM, { cast: false, noink: true }),
      isD.build(vox(2, 2, 2, 0.12, DIRT), grassM, { cast: false, noink: true }),
      trunk.build(vox(0.55, 1, 0.55, 0.05), mat(TX.woodBlock(), { roughness: 0.9 }), { cast: false, noink: true }),
      leaf.build(vox(0.9, 0.9, 0.9, 0.08), mat(TX.leafBlock(), { roughness: 0.9 }), { cast: false, noink: true }),
    ];
  }, []);
  return <group>{objs.map((o, i) => prim(o, String(i)))}</group>;
};

// ---------------------------------------------------------------- clouds (drift, no outlines, no shadows)
export const Clouds: React.FC<{ f: number }> = ({ f }) => {
  const o = useMemo(() => {
    const p = new Pool(), r = rng(700);
    for (let k = 0; k < 16; k++) {
      const a = r() * Math.PI * 2, d = 45 + r() * 110, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 24 + r() * 26;
      const n = 3 + Math.floor(r() * 3), W = 4 + r() * 5;
      for (let i = 0; i < n; i++) p.add([x + (i - n / 2) * W * 0.45 + r() * 2, y + r() * 1.6, z + (r() - 0.5) * 4], [W * (0.6 + 0.5 * r()), 1.4 + r() * 1.4, 3 + r() * 3], 0, "#ffffff");
    }
    const m = p.build(vox(1, 1, 1, 0.2, null, 1), mat(null, { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.35 }), { cast: false, receive: false, noink: true });
    const g = new THREE.Group(); g.add(m);
    return g;
  }, []);
  o.position.x = f * 0.03;
  return prim(o);
};
