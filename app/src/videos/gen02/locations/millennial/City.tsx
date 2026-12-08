// Video 02, Millennial world: a CITY STREET in two seasons (part of the scene pack: reuse it with another dressing).
//   spring  pastel 2 PM, leafy street trees, car-free street (Friday: people lounge in pajamas)
//   winter  January: snow on the sidewalks, roofs, cornices and sills, slushy road with tyre tracks, snow banks along
//           the curbs, white-laden trees, falling snow (<Snowfall>), cold light (MILL_WINTER_RIG + MILL_GRADE_COLD)
// Three- to seven-storey buildings on both sides (CC0 brick / plaster / sandstone PBR, tinted pastel), windows with
// sills, cornices, ground-floor shops with pastel awnings and brush-painted signs (ICED COFFEE, YOGA, MATCHA ... no
// brands), CC0 street lamps and benches.
// World (metres): the street runs along z (camera usually looks toward -z); roadway |x| < CITY.road, raised sidewalks
// (y = CITY.kerb) up to the building line |x| = CITY.line; buildings from z = 36 to -170, a closing block at z = -178.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { usePBR, HDRI, PBRSet } from "../../../../engine/assets";
import { LookRig } from "../../../../engine/rig";
import { SkyDome } from "../../../gen01/locations/house/kit";
import { Trees, TreeSpot } from "../wh/grounds";
import { BR, DISPLAY, paintTex, TX, Model, std, instanced, mtx, worldBox, rng, hash, PASTEL, NOINK_L, flakeTexture, MILL_STREET_RIG, MILL_WINTER_RIG } from "./common";
import type { V3 } from "./common";

export type Season = "spring" | "winter";
export const CITY = {
  road: 4.6,            // half width of the roadway
  kerb: 0.15,           // sidewalk height
  line: 8.4,            // building line |x|
  depth: 12,
  z: [-170, 36] as [number, number],
  lamps: [26, 8, -10, -28, -46, -64, -82, -100] as number[],   // lamp z on both sides
};
const SHOPS = ["ICED COFFEE", "YOGA", "MATCHA", "OAT MILK", "PLANTS", "SELF CARE", "COLD BREW", "BRUNCH", "PILATES", "KOMBUCHA", "LATTE", "JOURNALS", "SMOOTHIES", "CANDLES"];
const KINDS: PBRSet[] = [
  TX("red_brick_03", "arm", { repeat: [1, 1], metalness: 0 }),
  TX("plastered_wall_04", "arm", { repeat: [1, 1], metalness: 0 }),
  TX("white_sandstone_blocks_02", "arm", { repeat: [1, 1], metalness: 0 }),
];
const TILE = [2.2, 3.0, 2.6];
const TINTS = [["#f4dcd0", "#e9c9bc", "#f6e6dc"], ["#f4e4d0", "#e6d9ec", "#d9e8dc", "#f2d6d6", "#dde6f0", "#f6ecd2"], ["#f6efe2", "#efe4d4"]];

type Bld = { side: -1 | 1; z0: number; z1: number; floors: number; h: number; kind: number; tint: string; shop: string; awning: string };
/** buildings along both sides (deterministic) */
export function cityLayout(seed = 7): Bld[] {
  const r = rng(seed), out: Bld[] = [];
  let n = 0;
  for (const side of [-1, 1] as const) {
    let z = CITY.z[1];
    while (z > CITY.z[0]) {
      const w = 7 + Math.floor(r() * 6), floors = 3 + Math.floor(r() * 5), kind = Math.floor(r() * 3);
      out.push({ side, z0: z - w, z1: z, floors, h: floors * 3.1 + 1.0, kind, tint: TINTS[kind][Math.floor(r() * TINTS[kind].length)], shop: SHOPS[(n * 5 + (side > 0 ? 3 : 0)) % SHOPS.length], awning: PASTEL[Math.floor(r() * PASTEL.length)] });
      z -= w; n++;
    }
  }
  return out;
}
const LAYOUT = cityLayout();

/** shop sign: brush board with the name in the display font */
const signTex = (text: string, bg: string) => paintTex(`mill-sign-${text}-${bg}`, 640, 128, (g) => {
  g.clearRect(0, 0, 640, 128);
  BR.fill(g, BR.wobble([[6, 8], [634, 6], [634, 120], [6, 122]], 1.4, text.length, true), bg);
  BR.outline(g, [[6, 8], [634, 6], [634, 120], [6, 122]], { w: 5, color: "#2c1a12", seed: text.length + 3, k: 0.3 });
  g.save(); g.fillStyle = "#2c1a12"; let size = 78; g.font = `${size}px "${DISPLAY}"`;
  const tw = g.measureText(text).width; if (tw > 560) { size = Math.floor((size * 560) / tw); g.font = `${size}px "${DISPLAY}"`; }
  g.textAlign = "center"; g.fillText(text, 320, 64 + size * 0.36); g.restore();
});
/** road overlay in winter: slush with two darker tyre tracks per lane (alpha), one tile = 9.2 x 8 m */
const slushTex = () => {
  const t = paintTex("mill-slush", 512, 448, (g) => {
    g.clearRect(0, 0, 512, 448);
    g.fillStyle = "rgba(244,247,251,0.92)"; g.fillRect(0, 0, 512, 448);
    for (const x of [92, 168, 344, 420]) { g.save(); g.globalCompositeOperation = "destination-out"; BR.stroke(g, [[x, -10], [x + 6, 220], [x - 4, 458]], { w: 34, color: "rgba(0,0,0,0.75)", seed: x, taper: [0, 0], jit: 0.2 }); g.restore(); }
    for (let i = 0; i < 120; i++) BR.dab(g, (i * 97) % 512, (i * 61) % 448, 3 + (i % 5), 2 + (i % 3), "rgba(220,228,238,0.8)", i);
  });
  const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(1, (CITY.z[1] - CITY.z[0]) / 8); c.needsUpdate = true;
  return c;
};
/** snow on the sidewalks: white with soft blue-grey footprints / dabs */
const snowTex = () => {
  const t = paintTex("mill-snow", 256, 256, (g) => {
    g.fillStyle = "#f7f9fc"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) BR.dab(g, (i * 53) % 256, (i * 89) % 256, 2 + (i % 4), 1.5 + (i % 3), i % 3 ? "#e9eef5" : "#dfe6ef", i, i * 0.3);
  });
  const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(2, 60); c.needsUpdate = true;
  return c;
};

export type CityStreetProps = { season: Season; rig?: boolean; trees?: boolean; lamps?: boolean; benches?: boolean; shops?: boolean };
export const CityStreet: React.FC<CityStreetProps> = ({ season, rig = true, trees = true, lamps = true, benches = true, shops = true }) => {
  const winter = season === "winter";
  const mats = KINDS.map((k) => usePBR(k)); // eslint-disable-line react-hooks/rules-of-hooks
  const walk = usePBR(TX("pavingstones128", "rough", { repeat: [2, 60] }));
  const road = usePBR(TX("asphalt_04", "arm", { repeat: [2, 40], metalness: 0, color: winter ? "#cfd4da" : "#e6e0d8" }));
  const geo = useMemo(() => {
    const per: THREE.BufferGeometry[][] = [[], [], []];
    const win: THREE.Matrix4[] = [], frame: THREE.Matrix4[] = [], sill: THREE.Matrix4[] = [], corn: THREE.Matrix4[] = [], snow: THREE.Matrix4[] = [];
    const glass: THREE.Matrix4[] = [], door: THREE.Matrix4[] = [], awn: THREE.Matrix4[] = [], awnC: THREE.Color[] = [], shopC: THREE.Matrix4[] = [];
    const D = CITY.depth, L = CITY.line;
    LAYOUT.forEach((b, bi) => {
      const w = b.z1 - b.z0, zc = (b.z0 + b.z1) / 2, sx = b.side, xc = sx * (L + D / 2);
      const g = worldBox(D, b.h, w, TILE[b.kind]).translate(xc, b.h / 2, zc).toNonIndexed();
      const c = new THREE.Color(b.tint), col = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      per[b.kind].push(g);
      // windows on floors 1.. (the ground floor is a shop)
      const bays = Math.max(1, Math.floor((w - 1.4) / 2.5)), z0 = zc - ((bays - 1) * 2.5) / 2;
      for (let fl = 1; fl < b.floors; fl++) for (let k = 0; k < bays; k++) {
        const y = 1.0 + fl * 3.1 + 0.95, z = z0 + k * 2.5;
        frame.push(mtx([sx * (L - 0.03), y, z], 0, [0.07, 1.78, 1.32]));
        win.push(mtx([sx * (L - 0.055), y, z], 0, [0.05, 1.6, 1.14]));
        sill.push(mtx([sx * (L - 0.1), y - 0.92, z], 0, [0.22, 0.07, 1.5]));
        if (winter) snow.push(mtx([sx * (L - 0.11), y - 0.86, z], 0, [0.2, 0.06, 1.44]));
      }
      corn.push(mtx([sx * (L - 0.22), b.h - 0.32, zc], 0, [0.46, 0.42, w + 0.02]));
      if (winter) { snow.push(mtx([sx * (L - 0.24), b.h - 0.06, zc], 0, [0.44, 0.12, w])); snow.push(mtx([xc, b.h + 0.13, zc], 0, [D - 0.1, 0.26, w - 0.06])); }
      // shop front
      glass.push(mtx([sx * (L - 0.05), 1.62, zc + 0.35], 0, [0.06, 2.3, w - 2.6]));
      shopC.push(mtx([sx * (L - 0.03), 1.62, zc + 0.35], 0, [0.07, 2.5, w - 2.36]));
      door.push(mtx([sx * (L - 0.04), 1.27, b.z0 + 0.85], 0, [0.07, 2.25, 1.0]));
      const aw = mtx([sx * (L - 0.75), 3.12, zc + 0.35], [0, 0, sx * 0.3], [1.55, 0.05, w - 2.2]);
      awn.push(aw); awnC.push(new THREE.Color(b.awning));
      void bi;
    });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const white = std("#f8f4ec", 0.6), glassM = std("#5c6b7c", 0.12, 0.55), shopGlass = new THREE.MeshStandardMaterial({ color: "#3a3530", emissive: "#ffe2bc", emissiveIntensity: 0.55, roughness: 0.2 });
    const snowM = std("#fbfcff", 0.9);
    // the closing block far down the street
    const far = worldBox(70, 28, 10, 3.0).translate(0, 14, CITY.z[0] - 13).toNonIndexed();
    const fc = new THREE.Color("#efe2d4"), fcol = new Float32Array(far.attributes.position.count * 3);
    for (let i = 0; i < fcol.length; i += 3) { fcol[i] = fc.r; fcol[i + 1] = fc.g; fcol[i + 2] = fc.b; }
    far.setAttribute("color", new THREE.BufferAttribute(fcol, 3));
    per[1].push(far);
    // snow banks along the kerbs (winter)
    const banks: THREE.Matrix4[] = [];
    if (winter) for (const sx of [-1, 1]) for (let z = CITY.z[1]; z > -120; z -= 1.3) { const k = hash(z * 7, sx + 3); banks.push(mtx([sx * (CITY.road - 0.25 - 0.15 * k), 0.02, z], [0, k * 3, 0], [0.7 + 0.5 * k, 0.32 + 0.22 * k, 1.1 + 0.6 * k])); }
    const lump = new THREE.IcosahedronGeometry(0.5, 1);
    const len = CITY.z[1] - CITY.z[0] + 20, zm = (CITY.z[0] + CITY.z[1]) / 2 - 10;
    return {
      walls: per.map((p) => (p.length ? mergeGeometries(p) : null)),
      objs: [
        instanced(box, white, frame), instanced(box, glassM, win, undefined, { cast: false }), instanced(box, white, sill), instanced(box, white, corn),
        instanced(box, shopGlass, glass, undefined, { cast: false }), instanced(box, std("#3d3a42", 0.5), door), instanced(box, std("#f2ede4", 0.6), shopC),
        instanced(box, std("#ffffff", 0.85), awn, awnC),
        ...(winter ? [instanced(box, snowM, snow, undefined, { cast: false }), instanced(lump, snowM, banks, undefined, { cast: false })] : []),
      ],
      len, zm, snowM,
      kerb: worldBox(0.28, CITY.kerb, len, 1),
      walkGeo: new THREE.BoxGeometry(CITY.line - CITY.road, CITY.kerb, len),
      slush: winter ? new THREE.MeshStandardMaterial({ map: slushTex(), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }) : null,
      snowWalk: winter ? new THREE.MeshStandardMaterial({ map: snowTex(), roughness: 0.92 }) : null,
      kerbM: std(winter ? "#f4f6fa" : "#d8d2c8", 0.8),
    };
  }, [winter]);
  for (const m of mats) if (m && !m.vertexColors) { m.vertexColors = true; m.needsUpdate = true; }
  const treeSpots = useMemo<TreeSpot[]>(() => {
    const out: TreeSpot[] = [];
    for (const sx of [-1, 1]) for (let z = 17; z > -110; z -= 18) out.push({ pos: [sx * (CITY.road + 1.6), CITY.kerb, z + (sx > 0 ? 4 : 0)], scale: 0.55 + 0.1 * hash(z, sx) });
    return out;
  }, []);
  const R = winter ? MILL_WINTER_RIG : MILL_STREET_RIG;
  const walkW = CITY.line - CITY.road;
  return (
    <group>
      {rig ? <LookRig {...R} sunWorld={winter ? [0.55, 0.3, 0.45] : [-0.55, 0.62, 0.4]} target={[0, 2, -12]} shadowSize={30} /> : null}
      <HDRI path="hdri/suburban_garden_1k.hdr" intensity={winter ? 0.4 : 0.5} />
      <SkyDome top={winter ? "#b8c7da" : "#a9cbe8"} horizon={winter ? "#e9eef4" : "#f6e3d6"} radius={600} />
      {/* roadway + sidewalks + kerbs */}
      {road ? <mesh material={road} rotation-x={-Math.PI / 2} position={[0, 0, geo.zm]} receiveShadow><planeGeometry args={[CITY.road * 2, geo.len]} /></mesh> : null}
      {geo.slush ? <mesh material={geo.slush} rotation-x={-Math.PI / 2} position={[0, 0.006, geo.zm]} receiveShadow layers={NOINK_L}><planeGeometry args={[CITY.road * 2, geo.len]} /></mesh> : null}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          {(winter ? geo.snowWalk : walk) ? <mesh geometry={geo.walkGeo} material={(winter ? geo.snowWalk : walk)!} position={[sx * (CITY.road + walkW / 2), CITY.kerb / 2, geo.zm]} receiveShadow /> : null}
          <mesh geometry={geo.kerb} material={geo.kerbM} position={[sx * (CITY.road + 0.14), CITY.kerb / 2 + 0.005, geo.zm]} receiveShadow />
        </group>
      ))}
      {geo.walls.map((g, i) => (g && mats[i] ? <mesh key={i} geometry={g} material={mats[i]!} castShadow receiveShadow /> : null))}
      {geo.objs.map((m, i) => <primitive key={i} object={m} dispose={null} />)}
      {shops ? LAYOUT.filter((b) => b.z1 > -100).map((b, i) => {
        const w = b.z1 - b.z0;
        return (
          <mesh key={i} position={[b.side * (CITY.line - 0.04), 3.72, (b.z0 + b.z1) / 2 + 0.35]} rotation-y={b.side > 0 ? -Math.PI / 2 : Math.PI / 2}>
            <planeGeometry args={[Math.min(w - 2.8, 5.5), Math.min(w - 2.8, 5.5) * 0.2]} />
            <meshStandardMaterial map={signTex(b.shop, b.awning)} transparent alphaTest={0.4} roughness={0.7} />
          </mesh>
        );
      }) : null}
      {trees ? <Trees spots={treeSpots} leaf={winter ? "#eef2f7" : "#86b86a"} /> : null}
      {lamps ? CITY.lamps.flatMap((z) => [-1, 1].map((sx) => <Model key={`${z}${sx}`} path="models/street_lamp_01/street_lamp_01.glb" pos={[sx * (CITY.road + 0.55), CITY.kerb, z + (sx > 0 ? 9 : 0)]} rotY={sx > 0 ? Math.PI : 0} />)) : null}
      {benches ? ([[-1, 3], [1, -14], [-1, -33]] as [number, number][]).map(([sx, z], i) => (
        <group key={i}>
          <Model path="models/park_bench/park_bench.glb" pos={[sx * (CITY.line - 1.2), CITY.kerb, z]} rotY={sx > 0 ? -Math.PI / 2 : Math.PI / 2} />
          {winter ? <mesh material={geo.snowM} position={[sx * (CITY.line - 1.2), CITY.kerb + 0.5, z]} scale={[0.4, 0.06, 1.6]}><boxGeometry args={[1, 1, 1]} /></mesh> : null}
        </group>
      )) : null}
    </group>
  );
};

// ---------------------------------------------------------------- falling snow
export type SnowfallProps = { t: number; n?: number; box?: { x: [number, number]; y: [number, number]; z: [number, number] }; size?: number; speed?: number; seed?: number };
/** deterministic snowfall (points): each flake falls at its own speed with a sideways sway; positions written during
 *  render from the local frame t (render-safe) */
export const Snowfall: React.FC<SnowfallProps> = ({ t, n = 3500, box = { x: [-9, 9], y: [0, 16], z: [-60, 14] }, size = 0.075, speed = 0.035, seed = 3 }) => {
  const o = useMemo(() => {
    const r = rng(seed), base = new Float32Array(n * 5), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { base[i * 5] = box.x[0] + r() * (box.x[1] - box.x[0]); base[i * 5 + 1] = r(); base[i * 5 + 2] = box.z[0] + r() * (box.z[1] - box.z[0]); base[i * 5 + 3] = 0.6 + 0.8 * r(); base[i * 5 + 4] = r() * 6.28; }
    const g = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", attr);
    const m = new THREE.PointsMaterial({ map: flakeTexture(), size, sizeAttenuation: true, transparent: true, depthWrite: false, color: "#ffffff", fog: true });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false; p.layers.mask = NOINK_L.mask; p.renderOrder = 5;
    return { base, pos, attr, p };
  }, [n, seed, size]); // eslint-disable-line react-hooks/exhaustive-deps
  const H = box.y[1] - box.y[0];
  for (let i = 0; i < n; i++) {
    const b = i * 5, v = o.base[b + 3], ph = o.base[b + 4];
    const y = (((o.base[b + 1] * H - speed * v * t) % H) + H) % H;
    o.pos[i * 3] = o.base[b] + 0.35 * Math.sin(t * 0.05 * v + ph);
    o.pos[i * 3 + 1] = box.y[0] + y;
    o.pos[i * 3 + 2] = o.base[b + 2] + 0.2 * Math.cos(t * 0.04 + ph);
  }
  o.attr.needsUpdate = true;
  return <primitive object={o.p} dispose={null} />;
};
