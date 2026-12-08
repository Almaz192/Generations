// Cheap far blocks around the street: parallel streets every 64 m (z = 14.9 - 64 k) and two cross streets, rows of
// SIMPLE instanced houses (body + gable roof + windows + door + stoop, 4 variants, per-instance colours), driveways,
// sidewalks, curbs and trees. Used as background along the street and for the 1962 aerial over three streets (shot 4).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Era } from "../../timeline";
import { Build, prism, instanced, mtx, rng, hash, V3, paint, glow, TX } from "./kit";
import { usePBR } from "../../../../engine/assets";
import { ROAD } from "./layout";
import { ERA_PALS } from "./layout";
import { Trees, TreeSpot } from "./props";

export const FAR = { xMin: -176, xMax: 132, streets: [-2, -1, 0, 1, 2, 3, 4, 5, 6], cross: [-176, 132] };
export const streetZ = (k: number) => ROAD.centre - ROAD.pitch * k;

type Variant = Record<string, THREE.BufferGeometry>;
let VARS: Variant[] | null = null;
/** 4 simple house variants (local: front wall z = 0 facing +z, centred x) */
function variants(): Variant[] {
  if (VARS) return VARS;
  const mk = (w: number, d: number, eave: number, rise: number, front: boolean, garage: boolean) => {
    const b = new Build(), W2 = w / 2;
    b.box("s", w, eave - 0.4, d, [0, (eave + 0.4) / 2, -d / 2], [0, 0, 0], 2.6);
    b.box("t", w + 0.1, 0.4, d + 0.1, [0, 0.2, -d / 2]);
    if (front) {
      b.add("s", prism([[-W2, 0], [W2, 0], [0, rise]], d, 2.6), [0, eave, 0]);
      const a = Math.atan2(rise, W2), L = Math.hypot(W2, rise) + 0.4;
      for (const sd of [-1, 1]) b.box("r", L, 0.14, d + 0.6, [sd * (L / 2 - 0.25) * Math.cos(a), eave + rise - (L / 2 - 0.25) * Math.sin(a) + 0.08, -d / 2], [0, 0, -sd * a], 2.2, { swapY: true });
    } else {
      b.add("s", prism([[0, 0], [d, 0], [d / 2, rise]], 0.01, 2.6), [W2, eave, 0], [0, Math.PI / 2, 0]);
      b.add("s", prism([[0, 0], [d, 0], [d / 2, rise]], 0.01, 2.6), [-W2 + 0.01, eave, 0], [0, Math.PI / 2, 0]);
      const a = Math.atan2(rise, d / 2), L = Math.hypot(d / 2, rise) + 0.45;
      for (const sd of [-1, 1]) b.box("r", w + 0.6, 0.14, L, [0, eave + rise - (L / 2 - 0.3) * Math.sin(a) + 0.08, -d / 2 + sd * (L / 2 - 0.3) * Math.cos(a)], [sd * a, 0, 0], 2.2);
    }
    const twoSt = eave > 4;
    const ys = twoSt ? [1.9, 4.5] : [1.8];
    const xs = w > 11 ? [-3.8, -1.6, 2.4, 4.2] : [-2.6, 2.6];
    for (const side of [1, -1]) for (const y of ys) for (const x of xs) {
      const z0 = side > 0 ? 0 : -d, sz = side;
      b.box("g", 0.9, 1.3, 0.04, [x, y, z0 + sz * 0.01]);
      b.box("t", 1.1, 0.1, 0.07, [x, y + 0.7, z0 + sz * 0.03]).box("t", 1.1, 0.07, 0.1, [x, y - 0.68, z0 + sz * 0.04]);
      b.box("t", 0.08, 1.4, 0.05, [x - 0.5, y, z0 + sz * 0.025]).box("t", 0.08, 1.4, 0.05, [x + 0.5, y, z0 + sz * 0.025]);
      b.box("t", 0.9, 0.04, 0.05, [x, y, z0 + sz * 0.03]);
    }
    for (const sx of [-1, 1]) b.box("t", 0.14, eave - 0.4, 0.14, [sx * (W2 - 0.05), (eave + 0.4) / 2, 0.02]);
    b.box("t", 0.9, 1.6, 0.3, [W2 * 0.55, eave + rise * 0.3 + 0.8, -d * 0.6]);
    if (twoSt) b.box("g", 0.9, 1.1, 0.04, [0, 4.5, 0.01]);
    b.box("d", 0.95, 2.1, 0.06, [0, 0.4 + 1.05, 0.02]);
    b.box("t", 1.25, 0.12, 0.08, [0, 2.6, 0.04]);
    b.box("c", 1.8, 0.4, 1.3, [0, 0.2, 0.65]);
    if (garage) {
      b.box("s", 6.2, 2.9, 7, [W2 + 3.1, 1.45, -1 - 3.5], [0, 0, 0], 2.6);
      b.box("d", 4.8, 2.1, 0.05, [W2 + 3.1, 1.05, -0.98]);
      b.box("r", 6.8, 0.14, 7.6, [W2 + 3.1, 3.0, -1 - 3.5], [0, 0, 0], 2.2);
    }
    return b.done();
  };
  VARS = [mk(10, 8.5, 5.6, 2.1, false, false), mk(8, 9, 5.6, 2.6, true, false), mk(12.5, 9, 3.2, 1.5, false, true), mk(9.5, 8.4, 3.3, 3.4, false, false)];
  return VARS;
}

export type FarHouse = { pos: V3; rotY: number; v: number; era: Era; seed: number };
/** lots of the far rows (all streets except the detailed part of ours) */
export function farHouses(era: Era, opts: { skipOurs?: boolean } = {}): FarHouse[] {
  const out: FarHouse[] = [];
  for (const k of FAR.streets) {
    const z = streetZ(k);
    for (const side of [1, -1]) {
      const front = side > 0 ? z - 14.9 : z + 14.9, rotY = side > 0 ? 0 : Math.PI;
      for (let x = FAR.xMin + 14; x < FAR.xMax - 10; x += 22) {
        if (opts.skipOurs !== false && k === 0 && x > (side > 0 ? -100 : -104) && x < (side > 0 ? 60 : 70)) continue;
        if (k === 3 && side > 0 && Math.abs(x - FAR_BOY_LOTS_X) < 30) continue;   // the detailed cluster behind the far boy
        const s = hash(x * 0.37 + k * 5.1, side + 3);
        out.push({ pos: [x + (s - 0.5) * 3, 0, front - (side > 0 ? 1 : -1) * (s * 1.6)], rotY, v: Math.floor(hash(x, k * 3 + side) * 4), era, seed: x * 7 + k * 31 + side });
      }
    }
  }
  return out;
}
/** x of the lot centre behind the far boy (street #3); FarCluster draws three full houses there */
export const FAR_BOY_LOTS_X = 12;

const FAR_MAT = {
  t: paint("#f2efe6", 0.6),
  g: new THREE.MeshStandardMaterial({ color: "#2e3a44", roughness: 0.1, metalness: 0.6 }),
  d: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 }),
  c: paint("#b8b2a8", 0.9),
};
export const FarHouses: React.FC<{ houses: FarHouse[]; lit?: number }> = ({ houses, lit = 0 }) => {
  const sid = usePBR(TX("woodsiding008", "paint", { color: "#ffffff", roughnessValue: 0.85, normalScale: 1.0 }));
  const roof = usePBR(TX("roofingtiles013a", "rough", { color: "#ffffff", normalScale: 1.2 }));
  const objs = useMemo(() => {
    if (!sid || !roof) return [];
    const MATS: Record<string, THREE.Material> = { ...FAR_MAT, s: sid, r: roof };
    const out: THREE.Object3D[] = [];
    const vs = variants();
    const glassLit = glow("#ffcf8e", 1.6 * lit + 0.0001);
    vs.forEach((v, vi) => {
      const mine = houses.filter((h) => h.v === vi);
      if (!mine.length) return;
      const ms = mine.map((h) => mtx(h.pos, h.rotY));
      for (const [k, g] of Object.entries(v)) {
        const cols = k === "s" || k === "r" || k === "d" ? mine.map((h) => {
          const p = ERA_PALS[h.era][Math.floor(hash(h.seed, 2) * ERA_PALS[h.era].length)];
          return new THREE.Color(k === "s" ? p.siding : k === "r" ? p.roof : p.door).multiplyScalar(k === "r" ? 1.1 : 1);
        }) : undefined;
        if (k === "g" && lit > 0) {
          const on = mine.filter((h) => hash(h.seed, 9) < 0.7), off = mine.filter((h) => hash(h.seed, 9) >= 0.7);
          if (on.length) out.push(instanced(g, glassLit, on.map((h) => mtx(h.pos, h.rotY)), undefined, { cast: false }));
          if (off.length) out.push(instanced(g, FAR_MAT.g, off.map((h) => mtx(h.pos, h.rotY)), undefined, { cast: false }));
          continue;
        }
        out.push(instanced(g, MATS[k], ms, cols, { cast: k !== "g" }));
      }
    });
    return out;
  }, [JSON.stringify(houses.map((h) => [h.pos, h.v, h.era])), lit, sid, roof]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

/** roads, sidewalks, curbs and driveways of the far streets (our street's near part is built by Street.tsx) */
export function farGroundGeo(): Record<string, THREE.BufferGeometry> {
  const b = new Build();
  const X0 = FAR.xMin - 30, X1 = FAR.xMax + 30, LEN = X1 - X0, XC = (X0 + X1) / 2;
  for (const k of FAR.streets) {
    const z = streetZ(k);
    if (k !== 0) {
      b.box("asphalt", LEN, 0.02, ROAD.width, [XC, -0.11, z], [0, 0, 0], 4);
      for (const s of [1, -1]) {
        b.box("conc", LEN, 0.18, 0.16, [XC, -0.04, z + s * (ROAD.width / 2 + 0.08)], [0, 0, 0], 2.5);
        b.box("conc", LEN, 0.05, 1.5, [XC, 0.015, z + s * 6.75], [0, 0, 0], 2.5);
      }
    } else {
      for (const [x0, x1] of [[X0, -110], [70, X1]] as [number, number][]) {
        b.box("asphalt", x1 - x0, 0.02, ROAD.width, [(x0 + x1) / 2, -0.11, z], [0, 0, 0], 4);
        for (const s of [1, -1]) {
          b.box("conc", x1 - x0, 0.18, 0.16, [(x0 + x1) / 2, -0.04, z + s * (ROAD.width / 2 + 0.08)], [0, 0, 0], 2.5);
          b.box("conc", x1 - x0, 0.05, 1.5, [(x0 + x1) / 2, 0.015, z + s * 6.75], [0, 0, 0], 2.5);
        }
      }
    }
  }
  const zs = FAR.streets.map(streetZ), Z0 = Math.min(...zs) - 40, Z1 = Math.max(...zs) + 40;
  for (const x of FAR.cross) b.box("asphalt", ROAD.width, 0.021, Z1 - Z0, [x, -0.105, (Z0 + Z1) / 2], [0, 0, 0], 4);
  return b.done();
}
/** driveways of the far houses */
export function farDrivesGeo(houses: FarHouse[]) {
  const b = new Build();
  for (const h of houses) {
    const dir = h.rotY === 0 ? 1 : -1, x = h.pos[0] + dir * 7.2, z0 = h.pos[2] + dir * 0.5, z1 = h.pos[2] + dir * 10.1;
    b.box("conc", 3.0, 0.04, Math.abs(z1 - z0), [x, 0.012, (z0 + z1) / 2], [0, 0, 0], 2.5);
  }
  return b.done().conc;
}
/** wooden back-yard fences of the far lots (back line + two sides of the back yard) */
export function farFencesGeo(houses: FarHouse[]) {
  const b = new Build();
  for (const h of houses) {
    const dir = h.rotY === 0 ? 1 : -1, back = h.pos[2] - dir * 16.4, mid = h.pos[2] - dir * 12.5;
    b.box("f", 21.6, 1.5, 0.06, [h.pos[0], 0.75, back], [0, 0, 0], 1);
    for (const sx of [-1, 1]) b.box("f", 0.06, 1.5, 7.8, [h.pos[0] + sx * 10.9, 0.75, mid], [0, 0, 0], 1);
  }
  return b.done().f;
}
/** a tree or two per far lot (scaled by era) */
export function farTreeSpots(houses: FarHouse[], scale: number): TreeSpot[] {
  const out: TreeSpot[] = [];
  const bz = streetZ(3);
  const clear = (p: V3) => !(Math.abs(p[0] - FAR_BOY_LOTS_X) < 16 && p[2] > bz - 12 && p[2] < bz + 40);   // keep the aerial's view on the far boy open
  for (const h of houses) {
    const dir = h.rotY === 0 ? 1 : -1, r = rng(h.seed);
    if (r() < 0.8) out.push({ pos: [h.pos[0] - dir * (4 + r() * 4), 0, h.pos[2] + dir * (6 + r() * 3)], scale: scale * (0.8 + r() * 0.5) });
    if (r() < 0.6) out.push({ pos: [h.pos[0] + dir * (r() * 6 - 3), 0, h.pos[2] - dir * (12 + r() * 4)], scale: scale * (0.9 + r() * 0.5) });
    if (r() < 0.5) out.push({ pos: [h.pos[0] + dir * 3, 0, h.pos[2] + dir * 9.5], scale: scale * (0.7 + r() * 0.4) });
  }
  return out.filter((t) => clear(t.pos));
}
export const FarFences: React.FC<{ houses: FarHouse[] }> = ({ houses }) => {
  const g = useMemo(() => farFencesGeo(houses), [houses]);
  const m = useMemo(() => paint("#8a7258", 0.9), []);
  return <mesh geometry={g} material={m} castShadow receiveShadow />;
};
export const FarTrees: React.FC<{ houses: FarHouse[]; scale: number; leaf: string }> = ({ houses, scale, leaf }) => {
  const spots = useMemo(() => farTreeSpots(houses, scale), [houses, scale]);
  return <Trees spots={spots} leaf={leaf} seeds={[5, 23, 41]} />;
};
