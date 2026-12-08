// Gen Alpha's White House: the same footprint as the realistic one, built in the video-01 Blockworld look (bevelled
// voxels, brush-painted block textures, our own game style, no real game's assets): block-textured walls with real
// protruding blocks for the plinth, sills, pediments, cornice, balustrade, chimneys; block columns; a stepped
// pediment; a voxel flag; a grass-tile lawn with a sandstone drive; a voxel fountain with a bobbing jet; block
// hedges, block trees, a block fence; blocky hills, clouds and the Blockworld sky.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { LookRig, RigProps } from "../../../../engine/rig";
import { HDRI } from "../../../../engine/assets";
import { ATLAS, Pool, mat, vox, noise2 } from "../../../gen01/locations/blockworld/kit";
import * as TX from "../../../gen01/locations/blockworld/textures";
import { Sky, SKY, Clouds } from "../../../gen01/locations/blockworld/scenery";
import { BR, paintTex, worldBox, hash, rng, V3 } from "./kit";
import { WHL, bayX } from "./layout";
import { usFlagTex } from "./flag";

export const VOXEL_RIG: Partial<RigProps> = {
  look: "game", sunWorld: [0.45, 0.8, 0.6], target: [0, 5, 20], shadowSize: 36,
  keyI: 3.0, fillI: 1.05, sky: "#d8ecff", ground: "#8fc06a", bg: SKY.horizon, fog: [SKY.horizon, 160, 950], envI: 0.55,
};
const prim = (o: THREE.Object3D, k?: string) => <primitive key={k} object={o} dispose={null} />;

// ---------------------------------------------------------------- textures
/** block glass: blue with brush glints and a white cross */
const glassTex = () => paintTex("whv-glass", 256, 256, (g) => {
  g.fillStyle = "#5aa8f0"; g.fillRect(0, 0, 256, 256);
  BR.fill(g, BR.wobble([[0, 150], [150, 0], [210, 0], [0, 210]], 1.5, 3, true), "#8fd0ff");
  BR.fill(g, BR.wobble([[0, 250], [250, 0], [256, 30], [30, 256]], 1.5, 4, true), "#7cc2fa");
  BR.stroke(g, [[128, 0], [129, 256]], { w: 18, color: "#f6f8fb", seed: 1, taper: [0, 0] });
  BR.stroke(g, [[0, 128], [256, 129]], { w: 18, color: "#f6f8fb", seed: 2, taper: [0, 0] });
  BR.outline(g, [[6, 6], [250, 6], [250, 250], [6, 250]], { w: 14, color: "#f6f8fb", seed: 5, k: 0.1 });
});
const doorTex = () => paintTex("whv-door", 256, 512, (g) => {
  g.fillStyle = "#8a5634"; g.fillRect(0, 0, 256, 512);
  for (const [x, y] of [[24, 24], [140, 24], [24, 270], [140, 270]]) BR.outline(g, [[x, y], [x + 92, y], [x + 92, y + 218], [x, y + 218]], { w: 10, color: "#5e3720", seed: x + y, k: 0.2 });
  BR.dab(g, 118, 266, 12, 12, "#ffd23a", 3); BR.dab(g, 138, 266, 12, 12, "#ffd23a", 4);
});
const tiled = (t: THREE.Texture) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };

// ---------------------------------------------------------------- the house
function useVoxelHouse() {
  return useMemo(() => {
    const white = new Pool(), grey = new Pool(), glass = new Pool(), gold = new Pool(), small = new Pool();
    const W2 = WHL.W2, D = WHL.D, c = new THREE.Color();
    const rr = rng(3);
    const wcol = () => c.set("#f6f5f1").multiplyScalar(0.94 + 0.08 * rr());
    // plinth row, protruding
    for (let x = -W2 + 0.5; x < W2; x += 1) grey.add([x, 0.5, 0.15], [1, 1, 1.3], 0, c.set("#dcdad4").multiplyScalar(0.95 + 0.08 * rr()));
    // windows: glass blocks set into the wall + sills, lintels, stepped pediments
    for (let i = 0; i < WHL.bays; i++) {
      const x = bayX(i), xs = [x - 0.5, x + 0.5];
      if (i !== 5) {
        for (const xx of xs) for (const y of [2.5, 3.5, 4.5]) glass.add([xx, y, 0.05], [0.98, 0.98, 0.3]);
        white.add([x, 1.62, 0.3], [2.6, 0.25, 0.7], 0, wcol());
        white.add([x, 5.5, 0.3], [3.0, 0.9, 0.6], 0, wcol());
        white.add([x, 6.2, 0.3], i % 2 ? [1.0, 0.5, 0.6] : [2.0, 0.5, 0.6], 0, wcol());
      }
      for (const xx of xs) for (const y of [7.6, 8.6]) glass.add([xx, y, 0.05], [0.98, 0.98, 0.3]);
      white.add([x, 9.55, 0.25], [2.8, 0.6, 0.5], 0, wcol());
      for (const s of [-1, 1]) for (const y of [7.6, 8.6]) white.add([x + s * 1.25, y, 0.2], [0.5, 1.0, 0.4], 0, wcol());
    }
    // corner pilasters
    for (const s of [-1, 1]) for (let y = 1.5; y < 11; y += 1) white.add([s * (W2 - 0.5), y, 0.25], [1.0, 1.0, 0.5], 0, wcol());
    // cornice + balustrade
    for (let x = -W2 - 0.25; x < W2 + 0.3; x += 1) white.add([x + 0.25, 11.5, 0.3], [1.0, 1.0, 1.6], 0, wcol());
    for (const s of [-1, 1]) for (let z = -D + 0.5; z < 0; z += 1) white.add([s * (W2 + 0.3), 11.5, z], [1.6, 1.0, 1.0], 0, wcol());
    for (let i = 0; i <= WHL.bays; i++) { const x = Math.max(-W2 + 0.5, Math.min(W2 - 0.5, (i - WHL.bays / 2) * WHL.bay)); white.add([x, 12.6, -0.1], [1.0, 1.2, 1.0], 0, wcol()); }
    for (let x = -W2 + 0.6; x < W2 - 0.4; x += 0.6) small.add([x, 12.35, -0.1], [0.32, 0.7, 0.32], 0, wcol());
    for (let x = -W2 + 0.5; x < W2; x += 1) white.add([x, 12.82, -0.1], [1.0, 0.25, 0.6], 0, wcol());
    // chimneys
    for (const x of [-11.5, 11.5]) for (const z of [-5, -19]) { for (const y of [12.5, 13.5, 14.5]) white.add([x, y, z], [1.4, 1, 1], 0, wcol()); grey.add([x, 15.1, z], [1.7, 0.25, 1.3], 0, c.set("#9a9a9a")); }
    // portico: deck, steps, columns, entablature, stepped pediment
    const PW = WHL.porticoW2, PZ = WHL.porticoZ;
    for (let x = -PW + 0.5; x < PW; x += 1) for (let z = 0.5; z < PZ; z += 1) grey.add([x, 0.5, z], 1, 0, c.set((Math.floor(x) + Math.floor(z)) % 2 ? "#ecebe6" : "#e0dfd9"));
    for (let j = 0; j < 2; j++) for (let x = -6.5; x < 7; x += 1) grey.add([x, (1 - j * 0.5) / 2, PZ + 0.5 + j], [1, 1 - j * 0.5, 1], 0, c.set("#e4e2dc"));
    const colAt = (x: number, z: number) => {
      white.add([x, 1.25, z], [1.5, 0.5, 1.5], 0, wcol());
      for (let y = 2; y <= 10; y++) white.add([x, y, z], [1.0, 1.0, 1.0], 0, wcol());
      gold.add([x, 10.7, z], [1.5, 0.4, 1.5], 0, "#ffffff");
    };
    for (const x of WHL.colX) colAt(x, WHL.colZ);
    for (const x of [-6.3, 6.3]) for (const z of [6.7, 3.3]) colAt(x, z);
    for (let x = -PW + 0.5; x < PW; x += 1) white.add([x, 11.5, PZ - 0.2], [1, 1, 1.0], 0, wcol());
    const rows: [number, number][] = [[12.5, 15], [13.5, 11], [14.5, 7], [15.5, 3]];
    rows.forEach(([y, w]) => { for (let x = -w / 2 + 0.5; x < w / 2; x += 1) white.add([x, y, PZ - 0.2], [1, 1, 1.0], 0, wcol()); });
    gold.add([0, 13.5, PZ + 0.35], [2.2, 0.9, 0.2], 0, "#ffffff");
    // materials
    const stoneM = mat(TX.stoneBlock(), { roughness: 0.75 });
    const glassM = mat(glassTex(), { roughness: 0.25, metalness: 0.1, emissive: "#ffffff", emissiveMap: glassTex(), emissiveIntensity: 0.15 });
    const goldM = mat(TX.goldBlock(), { roughness: 0.35, metalness: 0.35 });
    const blocks = [
      white.build(vox(1, 1, 1, 0.07, null, 1), stoneM),
      grey.build(vox(1, 1, 1, 0.06, null, 1), stoneM),
      glass.build(vox(1, 1, 1, 0.05, null, 1), glassM, { cast: false }),
      gold.build(vox(1, 1, 1, 0.06, ATLAS.sides, 1), goldM),
      small.build(vox(1, 1, 1, 0.08, null, 1), stoneM),
    ];
    // walls, entablature, gable bodies: big boxes with the block texture tiled every metre
    const wallT = tiled(TX.stoneBlock());
    const wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.8, color: "#f3f2ee" });
    const boxes: THREE.Mesh[] = [];
    const box = (w: number, h: number, d: number, p: V3) => { const m = new THREE.Mesh(worldBox(w, h, d, 1), wallM); m.position.set(...p); m.castShadow = m.receiveShadow = true; boxes.push(m); };
    box(W2 * 2 - 0.02, 11, D, [0, 5.5, -D / 2]);
    box(W2 * 2 - 1, 1.2, D - 1, [0, 12.6, -D / 2]);
    box(PW * 2, 1, PZ - 0.7, [0, 11.5, (PZ - 0.7) / 2]);
    rows.forEach(([y, w]) => box(w, 1, PZ - 0.7, [0, y, (PZ - 0.7) / 2]));
    // door
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 4.0), mat(doorTex(), { roughness: 0.6 }));
    door.position.set(0, 3.0, 0.02);
    return [...blocks, ...boxes, door];
  }, []);
}

// ---------------------------------------------------------------- lawn, drive, fountain, hedges, fence, trees, hills
const DRIVE: [number, number][] = [[-44, 190], [-41, 130], [-32, 70], [-22, 30], [-12, 18.6], [0, 16.4], [12, 18.6], [22, 30], [32, 70], [41, 130], [44, 190]];
const drivePts = (() => { const c = new THREE.CatmullRomCurve3(DRIVE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"); return c.getSpacedPoints(300); })();
const onDrive = (x: number, z: number) => { for (const p of drivePts) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 3.4 * 3.4) return true; return false; };
const GRASS = ["#74c24a", "#7dcb51", "#6cb944", "#84d058", "#71be47", "#79c84d"];
function useVoxelGrounds() {
  return useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const grass = new Pool(), path = new Pool(), c = new THREE.Color(), dark = new THREE.Color("#5ea83b"), lite = new THREE.Color("#93d866");
    for (let i = -48; i <= 48; i++) for (let j = -40; j <= 185; j++) {
      const x = i, z = j, h = hash(i * 131 + j, 3);
      if (Math.abs(x) < WHL.W2 + 0.5 && z < 0.5 && z > -WHL.D - 0.5) continue;
      if (onDrive(x, z) || (Math.abs(x) < 10 && z > 12 && z < 18)) { path.add([x, 0.004, z], 1, (Math.floor(h * 4) * Math.PI) / 2, c.set(["#e0cba6", "#d6be95", "#e6d4b2"][Math.floor(h * 3)])); continue; }
      const n = noise2(x * 3.1, z * 3.1, 5) * 0.5 + 0.5;
      c.set(GRASS[Math.floor(h * GRASS.length)]);
      if (n < 0.3) c.lerp(dark, 0.35); else if (n > 0.72) c.lerp(lite, 0.3);
      grass.add([x, 0.004, z], 1, (Math.floor(hash(j, i) * 4) * Math.PI) / 2, c);
    }
    const out: THREE.Object3D[] = [
      grass.build(quad, mat(TX.tileGrass(), { roughness: 0.95 }), { cast: false }),
      path.build(quad, mat(TX.tileStone(), { roughness: 0.85 }), { cast: false }),
    ];
    const farT = tiled(TX.tileGrass()); farT.repeat.set(1600, 1600);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), mat(farT, { roughness: 0.95, color: "#76c44b" }));
    far.position.y = -0.01; far.receiveShadow = true; out.push(far);
    // fountain ring, water, bowl
    const F = WHL.fountain, ring = new Pool(), water = new Pool();
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const d = Math.hypot(i, j);
      if (d > 5.5 && d <= 6.6) ring.add([F[0] + i, 0.5, F[2] + j], 1, 0, c.set("#e8e6e0").multiplyScalar(0.94 + 0.08 * hash(i, j)));
      else if (d <= 5.5) water.add([F[0] + i, 0.62, F[2] + j], [1, 0.2, 1], 0, c.set(hash(i, j + 3) < 0.5 ? "#4fb6ff" : "#5cc0ff"));
    }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ring.add([F[0] + i, 1.5 + (i === 0 && j === 0 ? 0 : 0.5), F[2] + j], 1, 0, c.set("#e8e6e0"));
    out.push(ring.build(vox(1, 1, 1, 0.06, null, 1), mat(TX.stoneBlock(), { roughness: 0.75 })));
    out.push(water.build(vox(1, 1, 1, 0.02, null, 1), mat(TX.fleck(), { roughness: 0.15, metalness: 0.2, emissive: "#2a7ad0", emissiveIntensity: 0.35 }), { cast: false }));
    // hedges along the facade (leaf blocks)
    const leaf = new Pool();
    for (const s of [-1, 1]) for (let x = 8.5; x < WHL.W2; x += 1) for (const y of [0.5, 1.4]) leaf.add([s * x, y, 1.6], 1, 0, c.set(["#4fae3a", "#5fbf45", "#43a236"][Math.floor(hash(x, y) * 3)]));
    // block trees (2 m blocks) at the sides and behind
    const trunk = new Pool(), r = rng(11);
    const tree = (x: number, z: number, k: number) => {
      const H = 3 + Math.floor(r() * 2);
      for (let i = 0; i < H; i++) trunk.add([x, (i + 0.5) * k, z], [k * 0.6, k, k * 0.6], 0, "#ffffff");
      const top = H * k;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if (!(Math.abs(dx) + Math.abs(dz) === 2 && r() < 0.4)) leaf.add([x + dx * k * 0.9, top + k * 0.1, z + dz * k * 0.9], k, 0, c.set(["#4fae3a", "#5fbf45", "#43a236", "#6cc84e"][Math.floor(r() * 4)]));
        if (!(Math.abs(dx) + Math.abs(dz) === 2) && r() < 0.85) leaf.add([x + dx * k * 0.9, top + k, z + dz * k * 0.9], k, 0, c.set(["#4fae3a", "#5fbf45", "#58b83f"][Math.floor(r() * 3)]));
      }
      leaf.add([x, top + k * 1.9, z], k, 0, c.set("#6cc84e"));
    };
    for (const s of [-1, 1]) {
      for (let k = 0; k < 14; k++) tree(s * (32 + r() * 30), -30 + k * 13 + r() * 5, 1.6 + r() * 0.5);
      for (let k = 0; k < 5; k++) tree(s * (25 + r() * 4), -26 + k * 6, 1.8);
    }
    for (let k = 0; k < 12; k++) tree(-28 + k * 5 + r() * 2, -32 - r() * 10, 1.9 + r() * 0.4);
    out.push(trunk.build(vox(1, 1, 1, 0.05, null, 1), mat(TX.woodBlock(), { roughness: 0.9 })));
    out.push(leaf.build(vox(1, 1, 1, 0.08, null, 1), mat(TX.leafBlock(), { roughness: 0.9 })));
    // fence: dark posts, rails, gold caps
    const post = new Pool(), cap = new Pool();
    for (let x = -100; x <= 100; x += 1.2) { if (Math.abs(Math.abs(x) - WHL.gateX) < 4.2) continue; post.add([x, 1.1, WHL.fenceZ], [0.22, 2.2, 0.22], 0, "#2b2b34"); cap.add([x, 2.3, WHL.fenceZ], 0.3, Math.PI / 4, "#ffffff"); }
    for (const y of [0.6, 1.9]) post.add([0, y, WHL.fenceZ], [200, 0.2, 0.14], 0, "#2b2b34");
    out.push(post.build(vox(1, 1, 1, 0.02, null, 1), mat(TX.fleck(), { roughness: 0.6, metalness: 0.3 })));
    out.push(cap.build(vox(1, 1, 1, 0.05, ATLAS.sides, 1), mat(TX.goldBlock(), { roughness: 0.35, metalness: 0.35 })));
    // blocky hills far behind
    const hill = new Pool(), S = 6;
    for (let i = -45; i <= 45; i++) for (let j = 0; j < 14; j++) {
      const x = i * S, z = -110 - j * S, n = noise2(x * 0.5, z * 0.5, 2) * 3 + j * 0.9 + 1;
      const hb = Math.round(n);
      if (hb <= 0) continue;
      hill.add([x, (hb * 3) / 2, z], [1, hb * 3, 1], 0, c.setScalar(0.92 + 0.1 * hash(i, j)));
    }
    out.push(hill.build(vox(S, 1, S, 0, ATLAS.grass), mat(TX.grassBlock(), { roughness: 0.95 }), { cast: false, noink: true }));
    return out;
  }, []);
}

// ---------------------------------------------------------------- animated bits: fountain jet, flag
const VoxelJet: React.FC<{ t: number }> = ({ t }) => {
  const o = useMemo(() => {
    const m = mat(TX.fleck(), { roughness: 0.3, color: "#dff3ff", emissive: "#bfe6ff", emissiveIntensity: 0.5 });
    return Array.from({ length: 6 }, () => { const b = new THREE.Mesh(vox(1, 1, 1, 0.1, null, 1), m); b.castShadow = true; return b; });
  }, []);
  const F = WHL.fountain;
  o.forEach((b, i) => {
    const u = ((t * 0.06 + i / o.length) % 1), y = 2.3 + u * 2.0, s = 0.7 - 0.35 * u;
    b.position.set(F[0] + Math.sin(i * 2.1 + t * 0.05) * 0.1, y, F[2]); b.scale.setScalar(s); b.rotation.set(0, i * 0.7 + t * 0.03, 0);
  });
  return <group>{o.map((b, i) => prim(b, String(i)))}</group>;
};
/** voxel flag: four thick segments that wave, each showing its slice of the brush-painted flag */
const VoxelFlag: React.FC<{ t: number; h: number }> = ({ t, h }) => {
  const o = useMemo(() => {
    const tex = usFlagTex();
    const segs = Array.from({ length: 4 }, (_, k) => {
      const g = vox(0.85, 1.8, 0.12, 0.03, null, 1).clone();
      const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) { if (Math.abs(n.getZ(i)) > 0.5) uv.setX(i, (k + (n.getZ(i) > 0 ? uv.getX(i) : 1 - uv.getX(i))) / 4); else uv.setXY(i, (k + 0.5) / 4, 0.5); }
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.castShadow = true;
      return m;
    });
    const pole = new THREE.Mesh(vox(0.3, 1, 0.3, 0.04, null, 1), mat(TX.stoneBlock(), { roughness: 0.6 })); pole.castShadow = true;
    const ball = new THREE.Mesh(vox(0.5, 0.5, 0.5, 0.06, ATLAS.sides, 1), mat(TX.goldBlock(), { roughness: 0.35, metalness: 0.35 }));
    return { segs, pole, ball };
  }, []);
  const [fx, fy, fz] = WHL.flag, top = fy + h;
  o.pole.position.set(fx, fy + h / 2, fz); o.pole.scale.set(1, h, 1); o.ball.position.set(fx, top + 0.25, fz);
  let x = fx + 0.15, z = fz, a = 0.25;
  o.segs.forEach((s, k) => {
    a += 0.28 * Math.sin(t * 0.2 - k * 1.1);
    s.position.set(x + Math.cos(a) * 0.425, top - 1.05, z - Math.sin(a) * 0.425); s.rotation.set(0, a, 0);
    x += Math.cos(a) * 0.85; z -= Math.sin(a) * 0.85;
  });
  return <group>{prim(o.pole, "p")}{prim(o.ball, "b")}{o.segs.map((s, i) => prim(s, String(i)))}</group>;
};

// ---------------------------------------------------------------- the location
export const VoxelWhiteHouse: React.FC<{ t: number; rig?: boolean; rigOverrides?: Partial<RigProps>; hdri?: boolean; flagH?: number }> = ({ t, rig = true, rigOverrides, hdri = true, flagH = WHL.flagHFull }) => {
  useStage();
  const house = useVoxelHouse(), grounds = useVoxelGrounds();
  return (
    <group>
      {rig ? <LookRig {...VOXEL_RIG} {...rigOverrides} /> : null}
      {hdri ? <HDRI path="hdri/ulmer_muenster_1k.hdr" intensity={0.5} /> : null}
      <Sky />
      <Clouds f={t} />
      {house.map((o, i) => prim(o, `h${i}`))}
      {grounds.map((o, i) => prim(o, `g${i}`))}
      <VoxelJet t={t} />
      <VoxelFlag t={t} h={flagH} />
    </group>
  );
};
