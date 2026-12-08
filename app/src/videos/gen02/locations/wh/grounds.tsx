// White House grounds (realistic worlds): the lawn, the horseshoe drive to the portico, the north fountain, hedges
// along the facade, the iron fence with stone piers, procedural trees (lumpy painted canopies, instanced) and a
// generic obelisk far behind (a hint of the Mall). CC0 textures: grass004, asphalt_04, marble012.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { BR, paintTex, lathe, ribbon, std, instanced, mtx, rng, hash, NOINK_L, V3 } from "./kit";
import { WHL } from "./layout";

// ---------------------------------------------------------------- textures
/** leaf mass (greyscale, tinted per instance): many brush dabs, darker gaps */
export const leafTex = () => {
  const t = paintTex("wh-leaves", 256, 256, (g) => {
    g.fillStyle = "#9a9a9a"; g.fillRect(0, 0, 256, 256);
    const r = BR.rng(41);
    for (let i = 0; i < 520; i++) {
      const x = r() * 256, y = r() * 256, s = 4 + r() * 9, v = Math.floor(150 + r() * 105);
      BR.dab(g, x, y, s, s * (0.5 + 0.4 * r()), `rgb(${v},${v},${v})`, i, r() * 3, 0.2);
    }
    for (let i = 0; i < 90; i++) BR.dab(g, r() * 256, r() * 256, 3 + r() * 4, 2 + r() * 3, "#5c5c5c", 900 + i, r() * 3, 0.2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const barkTex = () => paintTex("wh-bark", 128, 256, (g) => {
  g.fillStyle = "#6b5444"; g.fillRect(0, 0, 128, 256);
  const r = BR.rng(7);
  for (let i = 0; i < 40; i++) { const x = r() * 128; BR.stroke(g, [[x, 0], [x + (r() - 0.5) * 10, 256]], { w: 3 + r() * 5, color: r() < 0.5 ? "#4f3d31" : "#806654", seed: i, taper: [0.2, 0.2] }); }
});

// ---------------------------------------------------------------- trees
/** one tree variant: trunk + a lumpy canopy (merged displaced spheres, smooth normals); base at the origin */
export function treeVariant(seed: number, o: { h?: number; spread?: number; blobs?: number; narrow?: number } = {}) {
  const r = rng(seed), H = (o.h ?? 4.5) * (0.85 + 0.3 * r()), S = (o.spread ?? 3.2) * (0.85 + 0.3 * r());
  const trunk = new THREE.CylinderGeometry(0.2 * S / 3, 0.36 * S / 3, H + 1.5, 7, 1).translate(0, (H + 1.5) / 2, 0);
  const parts: THREE.BufferGeometry[] = [];
  const n = o.blobs ?? 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r(), d = i === 0 ? 0 : S * (0.35 + 0.35 * r());
    const rad = S * (i === 0 ? 0.72 : 0.42 + 0.22 * r());
    const s = new THREE.IcosahedronGeometry(rad, 2);
    s.deleteAttribute("uv"); s.deleteAttribute("normal");
    s.scale(1, (o.narrow ?? 1) * (0.85 + 0.2 * r()), 1);
    s.translate(Math.cos(a) * d * (o.narrow ? 0.6 : 1), H + S * 0.55 + (r() - 0.3) * S * 0.6 * (o.narrow ?? 1), Math.sin(a) * d * 0.8);
    parts.push(s);
  }
  const can = mergeVertices(mergeGeometries(parts)!, 1e-4);
  const P = can.attributes.position as THREE.BufferAttribute, uv: number[] = [];
  const c = new THREE.Vector3(0, H + S * 0.6, 0), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const dir = v.clone().sub(c).normalize();
    const nz = Math.sin(v.x * 1.7 + seed) * Math.cos(v.y * 1.9) * Math.sin(v.z * 1.5 - seed) * 0.32 + Math.sin(v.x * 4.1 + v.z * 3.7) * 0.1;
    v.addScaledVector(dir, nz * S * 0.4);
    P.setXYZ(i, v.x, v.y, v.z);
    uv.push(Math.atan2(dir.z, dir.x) * 1.2, v.y * 0.35);
  }
  can.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  can.computeVertexNormals();
  return { trunk, canopy: can };
}

export type TreeSpot = { pos: V3; scale?: number; rotY?: number; tint?: string };
export const Trees: React.FC<{ spots: TreeSpot[]; leaf?: string; variantSeeds?: number[]; narrow?: number; shadows?: boolean }> = ({ spots, leaf = "#5f8a45", variantSeeds = [3, 17, 29], narrow, shadows = true }) => {
  const objs = useMemo(() => {
    const vars = variantSeeds.map((s) => treeVariant(s, narrow ? { narrow, h: 3.2, spread: 2.4 } : {}));
    const lm = new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.92 });
    const bm = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 0.95 });
    const out: THREE.Object3D[] = [];
    vars.forEach((vg, k) => {
      const mine = spots.filter((_, i) => i % vars.length === k);
      if (!mine.length) return;
      const ms = mine.map((s) => mtx(s.pos, s.rotY ?? hash(s.pos[0], s.pos[2]) * 6.28, s.scale ?? 1));
      const cs = mine.map((s, i) => new THREE.Color(s.tint ?? leaf).multiplyScalar(0.85 + 0.3 * hash(i, k + 3)));
      out.push(instanced(vg.trunk, bm, ms, undefined, { cast: shadows }), instanced(vg.canopy, lm, ms, cs, { cast: shadows }));
    });
    return out;
  }, [spots, leaf, variantSeeds.join(), narrow, shadows]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

/** the default tree layout: groves at both sides of the lawn, a screen behind the house, a far tree line */
export function defaultTreeSpots(seed = 5): TreeSpot[] {
  const r = rng(seed), out: TreeSpot[] = [];
  const add = (x: number, z: number, s: number) => out.push({ pos: [x, 0, z], scale: s });
  for (const side of [-1, 1]) {
    for (let k = 0; k < 16; k++) add(side * (34 + r() * 40), -30 + k * 11 + r() * 6, 1.6 + r() * 0.9);
    for (let k = 0; k < 8; k++) add(side * (26 + r() * 8), -28 + k * 4.5 + r() * 2, 1.7 + r() * 0.6);
    for (let k = 0; k < 6; k++) add(side * (70 + r() * 40), -10 + k * 30 + r() * 10, 1.8 + r() * 0.8);
  }
  for (let k = 0; k < 14; k++) add(-30 + k * 4.6 + r() * 2, -32 - r() * 14, 1.9 + r() * 0.8);
  for (let k = 0; k < 26; k++) add(-260 + k * 20 + r() * 8, -160 - r() * 80, 2.4 + r() * 1.2);
  return out;
}

// ---------------------------------------------------------------- fountain
export const Fountain: React.FC<{ pos?: V3; t: number; water?: string; jet?: number; stone?: THREE.Material | null; chrome?: boolean; glowColor?: string }> = ({ pos = WHL.fountain, t, water = "#6f9fb6", jet = 1, stone, chrome = false, glowColor }) => {
  const R = WHL.fountainR;
  const g = useMemo(() => ({
    basin: lathe([[R - 0.55, 0.0], [R - 0.55, 0.5], [R - 0.62, 0.55], [R - 0.62, 0.66], [R + 0.12, 0.66], [R + 0.12, 0.56], [R, 0.5], [R, 0.0]], 64),
    ped: lathe([[0, 0], [1.0, 0], [1.0, 0.35], [0.55, 0.5], [0.42, 1.2], [0.55, 1.3], [1.75, 1.5], [1.85, 1.66], [1.6, 1.7], [0.3, 1.74], [0.22, 2.3], [0.4, 2.42], [0, 2.46]], 40),
    disc: new THREE.CircleGeometry(R - 0.56, 64).rotateX(-Math.PI / 2),
    bowl: new THREE.CircleGeometry(1.6, 40).rotateX(-Math.PI / 2),
    jet: lathe([[0.16, 0], [0.13, 0.6], [0.09, 1.3], [0.03, 1.9], [0, 2.0]], 16),
    veil: lathe([[0.2, 0], [0.9, 0.35], [1.45, 0.05], [1.62, -0.7]], 32),
    fall: new THREE.CylinderGeometry(1.7, 1.75, 1.0, 48, 1, true),
  }), [R]);
  const m = useMemo(() => ({
    stone: stone ?? std("#e6e0d4", 0.7),
    chrome: std("#dfe4ef", 0.12, 1),
    water: new THREE.MeshStandardMaterial({ color: water, roughness: 0.06, metalness: 0.35, emissive: glowColor ?? "#000000", emissiveIntensity: glowColor ? 0.6 : 0 }),
    spray: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, emissive: glowColor ?? "#dfeefa", emissiveIntensity: glowColor ? 1.6 : 0.25 }),
  }), [stone, water, glowColor]);
  const st = chrome ? m.chrome : m.stone;
  const k = jet * (1 + 0.05 * Math.sin(t * 0.5) + 0.03 * Math.sin(t * 1.37));
  return (
    <group position={pos}>
      <mesh geometry={g.basin} material={st} castShadow receiveShadow />
      <mesh geometry={g.disc} material={m.water} position-y={0.42} receiveShadow />
      <mesh geometry={g.ped} material={st} castShadow receiveShadow />
      <mesh geometry={g.bowl} material={m.water} position-y={1.62} />
      <group layers={NOINK_L}>
        <mesh geometry={g.jet} material={m.spray} position-y={2.4} scale={[1, k, 1]} layers={NOINK_L} />
        <mesh geometry={g.veil} material={m.spray} position-y={1.7} scale={[1, 0.9 + 0.1 * k, 1]} layers={NOINK_L} />
        <mesh geometry={g.fall} material={m.spray} position-y={1.05} scale={[1, 1, 1]} layers={NOINK_L} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- fence
export const Fence: React.FC<{ z?: number; x?: [number, number]; gateX?: number; iron?: THREE.Material; stone?: THREE.Material | null; lampGlow?: number; lampColor?: string; spearColor?: string }> = ({ z = WHL.fenceZ, x = [-150, 150], gateX = WHL.gateX, iron, stone, lampGlow = 0, lampColor = "#ffe2b0", spearColor }) => {
  const objs = useMemo(() => {
    const ir = iron ?? std("#1c1d20", 0.45, 0.55), st = stone ?? std("#e8e2d6", 0.8), tip = std(spearColor ?? "#c9a24c", 0.35, spearColor ? 0.9 : 1);
    const pick: THREE.Matrix4[] = [], tips: THREE.Matrix4[] = [], piers: number[] = [];
    const open = (xx: number) => Math.abs(Math.abs(xx) - gateX) < 4.2;
    for (let xx = x[0]; xx <= x[1]; xx += 0.2) if (!open(xx)) { pick.push(mtx([xx, 1.55, z], 0, 1)); tips.push(mtx([xx, 2.62, z], 0, 1)); }
    for (let xx = x[0]; xx <= x[1] + 0.1; xx += 15) if (!open(xx)) piers.push(xx);
    for (const s of [-1, 1]) piers.push(s * (gateX - 4.6), s * (gateX + 4.6));
    const out: THREE.Object3D[] = [
      instanced(new THREE.BoxGeometry(0.045, 2.1, 0.045), ir, pick, undefined, { cast: false }),
      instanced(new THREE.ConeGeometry(0.05, 0.22, 4), tip, tips, undefined, { cast: false }),
      instanced(new THREE.BoxGeometry(1.0, 3.1, 1.0), st, piers.map((p) => mtx([p, 1.55, z])), undefined, {}),
      instanced(new THREE.BoxGeometry(1.25, 0.2, 1.25), st, piers.map((p) => mtx([p, 3.2, z])), undefined, {}),
    ];
    // walls + rails per span (between gate openings)
    const spans: [number, number][] = [[x[0], -gateX - 4.6], [-gateX + 4.6, gateX - 4.6], [gateX + 4.6, x[1]]];
    for (const [a, b] of spans) {
      const w = b - a, c = (a + b) / 2;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 0.6), st); wall.position.set(c, 0.275, z); wall.castShadow = wall.receiveShadow = true;
      out.push(wall);
      for (const y of [0.75, 2.35]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.07), ir); rail.position.set(c, y, z); out.push(rail); }
    }
    const globe = new THREE.MeshStandardMaterial({ color: "#f6f0e0", emissive: lampColor, emissiveIntensity: lampGlow * 3.5, roughness: 0.4 });
    out.push(instanced(new THREE.SphereGeometry(0.32, 12, 8), globe, piers.map((p) => mtx([p, 3.62, z])), undefined, { cast: false }));
    return out;
  }, [z, x[0], x[1], gateX, iron, stone, lampGlow, lampColor, spearColor]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

// ---------------------------------------------------------------- hedges
export const Hedges: React.FC<{ tint?: string }> = ({ tint = "#4f7a3c" }) => {
  const objs = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.9, color: tint });
    const box = new RoundedBoxGeometry(1, 1, 1, 3, 0.3);
    const out: THREE.Matrix4[] = [];
    for (const s of [-1, 1]) {
      out.push(mtx([s * 14.3, 0.75, 1.15], 0, [12.6, 1.5, 1.6]));
      out.push(mtx([s * 20.0, 0.75, -6], 0, [1.6, 1.5, 12]));
    }
    const round = new THREE.IcosahedronGeometry(1, 2);
    const rs: THREE.Matrix4[] = [];
    for (const s of [-1, 1]) for (const [x, z, k] of [[8.6, 12.6, 1.1], [9.3, 9.0, 0.9], [7.4, 14.4, 0.75]] as [number, number, number][]) rs.push(mtx([s * x, k * 0.8, z], 0, [k, k * 0.95, k]));
    return [instanced(box, m, out), instanced(round, m, rs)];
  }, [tint]);
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

// ---------------------------------------------------------------- lawn + drive
/** mowing stripes: alternating light / dark bands (brush edges), drawn once, repeated across x */
const mowTex = () => {
  const t = paintTex("wh-mow", 256, 64, (g) => {
    g.clearRect(0, 0, 256, 64);
    BR.fill(g, BR.wobble([[0, -4], [128, -4], [128, 68], [0, 68]], 1.5, 3, true), "rgba(255,255,236,0.16)");
    BR.fill(g, BR.wobble([[128, -4], [256, -4], [256, 68], [128, 68]], 1.5, 4, true), "rgba(0,20,0,0.12)");
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const Lawn: React.FC<{ grass?: [number, number, number]; drive?: [number, number, number]; size?: number; stripes?: number }> = ({ grass = [1, 1, 1], drive = [1.25, 1.22, 1.16], size = 1400, stripes = 1 }) => {
  const lawn = usePBR({ albedo: "textures/grass004/color.jpg", normal: "textures/grass004/normal_gl.jpg", roughness: "textures/grass004/roughness.jpg", ao: "textures/grass004/ao.jpg", repeat: [size / 2.2, size / 2.2] });
  const asphalt = usePBR({ albedo: "textures/asphalt_04/color.jpg", normal: "textures/asphalt_04/normal_gl.jpg", arm: "textures/asphalt_04/arm.jpg", repeat: [1, 1], metalness: 0 });
  useMemo(() => { lawn?.color.setRGB(...grass); }, [lawn, grass.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useMemo(() => { asphalt?.color.setRGB(...drive); }, [asphalt, drive.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const geo = useMemo(() => ({
    drive: ribbon([[-44, 190], [-41, 130], [-32, 70], [-22, 30], [-12, 18.6], [0, 16.4], [12, 18.6], [22, 30], [32, 70], [41, 130], [44, 190]], 6.4, 4.0, 0.025, 200),
    apron: new THREE.PlaneGeometry(20, 5.2).rotateX(-Math.PI / 2),
  }), []);
  const mow = useMemo(() => {
    const t = mowTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 1); t.offset.set(0.25, 0); t.needsUpdate = true; // even repeat: x = 0 sits mid light band
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: stripes, polygonOffset: true, polygonOffsetFactor: -1 });
  }, [stripes]);
  if (!lawn || !asphalt) return null;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={lawn} receiveShadow><planeGeometry args={[size, size]} /></mesh>
      {stripes > 0 ? <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 92]} material={mow} renderOrder={1}><planeGeometry args={[140, 156]} /></mesh> : null}
      <mesh geometry={geo.drive} material={asphalt} receiveShadow />
      <mesh geometry={geo.apron} material={asphalt} position={[0, 0.02, 14.9]} receiveShadow />
    </group>
  );
};

// ---------------------------------------------------------------- the obelisk far behind (generic, scaled down)
export const Obelisk: React.FC<{ pos?: V3; h?: number; color?: string }> = ({ pos = [170, 0, -690], h = 95, color = "#e9e2d6" }) => {
  const g = useMemo(() => ({
    shaft: new THREE.CylinderGeometry(h * 0.062 * 0.7, h * 0.1 * 0.7, h, 4, 1).rotateY(Math.PI / 4),
    cap: new THREE.ConeGeometry(h * 0.062 * 0.7, h * 0.09, 4).rotateY(Math.PI / 4),
  }), [h]);
  const m = useMemo(() => std(color, 0.8), [color]);
  return (
    <group position={pos}>
      <mesh geometry={g.shaft} material={m} position-y={h / 2} />
      <mesh geometry={g.cap} material={m} position-y={h + h * 0.045} />
    </group>
  );
};
