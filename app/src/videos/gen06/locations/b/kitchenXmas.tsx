// Video 06 (agent B): the 1962 kitchen of video 05 (gen05/locations/kitchen62, unchanged) dressed for Christmas, and the
// potato bin the Boomer boy raids. Everything in its own world frame (kitchen62 layout.ts): the left wall (x = -2.6)
// carries the range (Mom's spot), the vegetable bin, a wreath, a string of Christmas cards, fairy lights; the table gets
// a poinsettia + cookies. `KitchenXmas` = Kitchen62 + all of this.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std } from "../../../gen03/locations/rooms/crt";
import { FairySwag } from "../../../gen03/locations/rooms/furniture";
import { paintTex, BR } from "../../../gen01/paint";
import { Kitchen62 } from "../../../gen05/locations/kitchen62";
import type { Kitchen62Props } from "../../../gen05/locations/kitchen62";
import { S62, TABLE, TOP_Y } from "../../../gen05/locations/kitchen62/layout";
import { MilkCookies } from "../../../gen05/locations/kitchen62";

const WALL_X = S62.x0;           // left wall plane
/** marks (soles unless noted), world metres */
export const XK = {
  mom: [-1.2, 0, -0.29] as V3,                  // Mom at the range, FLIPPED (faces screen-right to the pot at z -0.53; boy behind her back)
  boy: [-1.95, 0, 0.5] as V3,                  // the boy at the bin
  bin: [-2.33, 0, 1.0] as V3,                  // the vegetable bin (centre; z along the wall)
  binTop: 0.62,                                  // the bin's rim height
  sack: [-2.05, 0, 1.78] as V3,                   // burlap sack of potatoes on the floor
};

// ---------------------------------------------------------------- a potato: lumpy ellipsoid, brown, little eyes
const potatoGeo = (seed: number) => {
  const g = new THREE.SphereGeometry(1, 20, 14);
  const p = g.attributes.position as THREE.BufferAttribute;
  const r = BR.rng(seed * 31 + 7);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.09 * Math.sin(x * 3.1 + ph[0]) * Math.cos(y * 2.7 + ph[1]) + 0.07 * Math.sin(z * 4.2 + ph[2] + x * 1.3);
    p.setXYZ(i, x * n * 1.28, y * n * 0.82, z * n * 0.92);
  }
  g.computeVertexNormals();
  return g;
};
export const Potato: React.FC<{ pos: V3; rot?: V3; s?: number; seed?: number; tone?: number }> = ({ pos, rot = [0, 0, 0], s = 0.048, seed = 1, tone = 0 }) => {
  const geo = useMemo(() => potatoGeo(seed), [seed]);
  const mat = useMemo(() => std(["#b58c55", "#a97f4a", "#c29a64", "#9f7746"][tone % 4], 0.92), [tone]);
  return <mesh geometry={geo} material={mat} position={pos} rotation={rot} scale={s} castShadow receiveShadow />;
};

// ---------------------------------------------------------------- the vegetable bin: a low wooden bin on legs, heaped with potatoes
// (the boy's potato is held at ~0.72 m on tiptoe: the rim is at 0.62, the heap rises to ~0.74)
export const PotatoBin: React.FC<{ pos?: V3; potatoes?: number }> = ({ pos = XK.bin, potatoes = 1 }) => {
  const m = useMemo(() => ({ wood: std("#a9743c", 0.7), dark: std("#7c5128", 0.75), slat: std("#8c5f30", 0.8), sign: new THREE.MeshStandardMaterial({ map: paintTex("g06-binsign", 128, 64, (g) => {
    g.fillStyle = "#f2e4b8"; g.fillRect(0, 0, 128, 64);
    g.fillStyle = "#6a3a1a"; g.font = "bold 28px 'Patrick Hand', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SPUDS", 64, 34);
  }), roughness: 0.8 }) }), []);
  const heap = useMemo(() => {
    const r = BR.rng(11), out: { p: V3; rot: V3; s: number; seed: number }[] = [];
    const W = 0.9, D = 0.4;
    for (let layer = 0; layer < 3; layer++) {
      const nx = 9 - layer * 2, nz = 4 - (layer > 1 ? 1 : 0);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        out.push({ p: [-D / 2 + 0.05 + (j + (r() - 0.5) * 0.3) * ((D - 0.1) / Math.max(1, nz - 1)) * (layer ? 0.7 : 1) + (layer ? 0.04 : 0), 0.57 + layer * 0.055, -W / 2 + 0.07 + layer * 0.07 + (i + (r() - 0.5) * 0.3) * ((W - 0.14 - layer * 0.14) / Math.max(1, nx - 1))] as V3, rot: [r() * 0.6, r() * 6, r() * 0.6] as V3, s: 0.05 + r() * 0.012, seed: out.length });
      }
    }
    return out;
  }, []);
  return (
    <group position={pos}>
      {[[-0.22, -0.46], [0.22, -0.46], [-0.22, 0.46], [0.22, 0.46]].map(([x, z], i) => <mesh key={i} material={m.dark} position={[x, 0.15, z]} castShadow><boxGeometry args={[0.05, 0.3, 0.05]} /></mesh>)}
      {/* bin: floor boards + four plank walls up to the rim 0.62 */}
      <mesh material={m.slat} position={[0, 0.315, 0]}><boxGeometry args={[0.48, 0.03, 0.98]} /></mesh>
      <mesh material={m.wood} position={[0.24, 0.47, 0]} castShadow receiveShadow><boxGeometry args={[0.025, 0.32, 1.0]} /></mesh>
      <mesh material={m.wood} position={[-0.24, 0.47, 0]}><boxGeometry args={[0.025, 0.32, 1.0]} /></mesh>
      <mesh material={m.wood} position={[0, 0.47, 0.5]}><boxGeometry args={[0.5, 0.32, 0.025]} /></mesh>
      <mesh material={m.wood} position={[0, 0.47, -0.5]}><boxGeometry args={[0.5, 0.32, 0.025]} /></mesh>
      {[0.36, 0.43, 0.5, 0.57].map((y) => <mesh key={y} material={m.dark} position={[0.2545, y, 0]}><boxGeometry args={[0.004, 0.012, 0.98]} /></mesh>)}
      <mesh material={m.sign} position={[0.2565, 0.47, 0.05]} rotation-y={Math.PI / 2}><planeGeometry args={[0.3, 0.15]} /></mesh>
      <mesh material={m.dark} position={[0, 0.635, 0.5]}><boxGeometry args={[0.52, 0.025, 0.03]} /></mesh>
      <mesh material={m.dark} position={[0, 0.635, -0.5]}><boxGeometry args={[0.52, 0.025, 0.03]} /></mesh>
      <mesh material={m.dark} position={[0.245, 0.635, 0]}><boxGeometry args={[0.03, 0.025, 1.0]} /></mesh>
      <mesh material={m.dark} position={[-0.245, 0.635, 0]}><boxGeometry args={[0.03, 0.025, 1.0]} /></mesh>
      {potatoes ? heap.map((o, i) => <Potato key={i} pos={o.p} rot={o.rot} s={o.s} seed={o.seed % 12} tone={i} />) : null}
    </group>
  );
};

/** burlap sack of potatoes slumped on the floor with a few that rolled out */
export const PotatoSack: React.FC<{ pos?: V3 }> = ({ pos = XK.sack }) => {
  const g = useMemo(() => {
    const s = new THREE.CylinderGeometry(0.17, 0.23, 0.5, 18, 6);
    const p = s.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + 0.12 * Math.sin(y * 9 + p.getX(i) * 6) + (y > 0.15 ? 0.25 * (y - 0.15) : 0); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.92); }
    s.computeVertexNormals();
    return s;
  }, []);
  const burlap = useMemo(() => new THREE.MeshStandardMaterial({ map: paintTex("g06-burlap", 128, 128, (c) => {
    c.fillStyle = "#c7a566"; c.fillRect(0, 0, 128, 128);
    const r = BR.rng(5);
    for (let y = 0; y < 128; y += 4) { c.fillStyle = `rgba(110,80,40,${0.12 + r() * 0.12})`; c.fillRect(0, y, 128, 1.4); }
    for (let x = 0; x < 128; x += 4) { c.fillStyle = `rgba(110,80,40,${0.1 + r() * 0.1})`; c.fillRect(x, 0, 1.4, 128); }
    c.fillStyle = "#b03a2a"; c.font = "bold 30px 'Patrick Hand', sans-serif"; c.textAlign = "center"; c.fillText("IDAHO", 64, 70);
  }), roughness: 1 }), []);
  return (
    <group position={pos}>
      <mesh geometry={g} material={burlap} position-y={0.25} rotation-y={0.5} castShadow receiveShadow />
      <mesh material={std("#a8884c", 1)} position-y={0.52} scale={[1, 0.5, 1]}><torusGeometry args={[0.17, 0.035, 8, 16]} /></mesh>
      <Potato pos={[0.3, 0.036, 0.1]} rot={[0, 0.7, 0]} seed={3} tone={1} />
      <Potato pos={[0.24, 0.036, -0.12]} rot={[0, 2.1, 0]} seed={5} tone={2} />
      <Potato pos={[-0.05, 0.034, 0.29]} rot={[0, 1.2, 0]} seed={8} tone={0} />
    </group>
  );
};

// ---------------------------------------------------------------- a wreath on the left wall (plane, faces +x)
export const Wreath: React.FC<{ pos: V3; r?: number }> = ({ pos, r = 0.23 }) => {
  const g = useMemo(() => {
    const geo = new THREE.TorusGeometry(r, 0.055, 10, 36);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const rr = BR.rng(4);
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.18 * Math.sin(i * 1.3) * rr(); p.setXYZ(i, p.getX(i) * (1 + 0.04 * Math.sin(i * 0.7)), p.getY(i) * (1 + 0.04 * Math.cos(i * 0.9)), p.getZ(i) * k); }
    geo.computeVertexNormals();
    return geo;
  }, [r]);
  const m = useMemo(() => ({ green: std("#2f6a3a", 0.9), green2: std("#3e8048", 0.9), red: std("#c0342b", 0.5), berry: std("#d8392f", 0.4) }), []);
  const lumps = useMemo(() => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return { a, k: (i * 37) % 5 }; }), []);
  return (
    <group position={pos} rotation-y={Math.PI / 2}>
      <mesh geometry={g} material={m.green} castShadow />
      {lumps.map((l, i) => <mesh key={i} material={i % 2 ? m.green2 : m.green} position={[Math.cos(l.a) * r, Math.sin(l.a) * r, 0.015 + (l.k % 3) * 0.008]} scale={[1, 1, 0.8]}><icosahedronGeometry args={[0.04 + (l.k % 3) * 0.006, 0]} /></mesh>)}
      {lumps.filter((_, i) => i % 3 === 0).map((l, i) => <mesh key={i} material={m.berry} position={[Math.cos(l.a + 0.1) * (r + 0.01), Math.sin(l.a + 0.1) * (r + 0.01), 0.06]}><sphereGeometry args={[0.014, 8, 6]} /></mesh>)}
      {/* red bow at the bottom */}
      <group position={[0, -r, 0.07]}>
        <mesh material={m.red} position={[-0.055, 0.01, 0]} rotation-z={0.5} scale={[1.4, 0.8, 0.5]}><sphereGeometry args={[0.05, 10, 8]} /></mesh>
        <mesh material={m.red} position={[0.055, 0.01, 0]} rotation-z={-0.5} scale={[1.4, 0.8, 0.5]}><sphereGeometry args={[0.05, 10, 8]} /></mesh>
        <mesh material={m.red} position={[0, 0.0, 0.015]}><sphereGeometry args={[0.025, 10, 8]} /></mesh>
        <mesh material={m.red} position={[-0.03, -0.07, 0]} rotation-z={0.2} scale={[0.5, 1.4, 0.3]}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
        <mesh material={m.red} position={[0.03, -0.07, 0]} rotation-z={-0.2} scale={[0.5, 1.4, 0.3]}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- a string of Christmas cards (hand-drawn, on the left wall)
const cardTex = (k: number) => paintTex(`g06-xcard-${k}`, 128, 256, (g) => {
  g.scale(1, 256 / 176);
  const bg = ["#c0342b", "#2f7a46", "#f4ead2", "#2c5f9a", "#e0b43a", "#a6334f"][k % 6];
  g.fillStyle = bg; g.fillRect(0, 0, 128, 176);
  BR.outline(g, BR.wobble([[6, 6], [122, 6], [122, 170], [6, 170]], 1.2, k + 1, true), { color: "#f6efe0", lw: 4 });
  const light = k % 6 === 2 || k % 6 === 4;
  const ink = light ? "#3a2a22" : "#f6efe0";
  if (k % 3 === 0) { // tree
    BR.fill(g, BR.wobble([[64, 36], [98, 100], [30, 100]], 2, k, true), light ? "#2f7a46" : "#f6efe0");
    BR.fill(g, BR.wobble([[64, 70], [108, 130], [20, 130]], 2, k + 1, true), light ? "#2f7a46" : "#f6efe0");
    BR.dab(g, 64, 140, 8, 14, "#7a4a22", k);
  } else if (k % 3 === 1) { // star + snow dots
    BR.fill(g, BR.wobble([[64, 40], [74, 72], [106, 74], [80, 94], [90, 126], [64, 106], [38, 126], [48, 94], [22, 74], [54, 72]], 2, k, true), light ? "#d99a1e" : "#ffe27a");
  } else { // candle
    BR.dab(g, 64, 110, 11, 38, "#f6efe0", k); BR.dab(g, 64, 66, 6, 12, "#ffb02e", k + 2);
  }
  g.fillStyle = ink; g.font = "28px 'Patrick Hand', sans-serif"; g.textAlign = "center"; g.fillText("MERRY", 64, 160);
});
export const CardString: React.FC<{ a: V3; b: V3; sag?: number; n?: number; seed?: number }> = ({ a, b, sag = 0.12, n = 9, seed = 0 }) => {
  const cards = useMemo(() => Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n, s = 4 * u * (1 - u);
    return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * s - 0.1, a[2] + (b[2] - a[2]) * u] as V3, tilt: (i % 3 - 1) * 0.12, k: i + seed };
  }), [a, b, sag, n]);
  const wire = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0015, 4, false);
  }, [a, b, sag]);
  return (
    <group>
      <mesh geometry={wire} material={std("#6a5a3a", 0.8)} />
      {cards.map((c) => (
        <mesh key={c.k} position={[c.p[0] + 0.004, c.p[1], c.p[2]]} rotation={[0, Math.PI / 2, c.tilt]}>
          <planeGeometry args={[0.1, 0.138]} />
          <meshStandardMaterial map={cardTex(c.k)} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- poinsettia + a candy-cane jar + a pot on the range
export const Poinsettia: React.FC<{ pos: V3; s?: number }> = ({ pos, s = 1 }) => {
  const m = useMemo(() => ({ red: std("#c4302b", 0.6), leaf: std("#2c6a38", 0.8), pot: std("#d9c27a", 0.45, 0.4), foil: std("#d6b23a", 0.3, 0.6), soil: std("#4a3220", 1) }), []);
  const bracts = useMemo(() => Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * Math.PI * 2, r: i % 2 ? 0.055 : 0.095, h: i % 2 ? 0.1 : 0.075 })), []);
  return (
    <group position={pos} scale={s}>
      <mesh material={m.pot} position-y={0.04} castShadow><cylinderGeometry args={[0.065, 0.048, 0.08, 16]} /></mesh>
      <mesh material={m.soil} position-y={0.081}><cylinderGeometry args={[0.06, 0.06, 0.004, 14]} /></mesh>
      {bracts.map((b, i) => (
        <group key={i} position={[Math.cos(b.a) * b.r * 0.4, 0.1 + b.h * 0.35, Math.sin(b.a) * b.r * 0.4]} rotation={[0, -b.a, 0.55 - (i % 2) * 0.35]}>
          <mesh material={i % 4 === 3 ? m.leaf : m.red} position={[b.r * 0.55, 0, 0]} scale={[1, 0.18, 0.55]} castShadow><sphereGeometry args={[b.r * 0.62, 10, 6]} /></mesh>
        </group>
      ))}
      <mesh material={std("#e8c04a", 0.5)} position={[0, 0.17, 0]}><sphereGeometry args={[0.014, 8, 6]} /></mesh>
    </group>
  );
};

/** a pot with a lid on the range (steam is not drawn): world frame of the range (pos, rot PI/2) */
export const RangePot: React.FC = () => {
  const m = useMemo(() => ({ pot: std("#c63c32", 0.35), lid: std("#d8dade", 0.2, 0.7), black: std("#1a1a1c", 0.5) }), []);
  return (
    <group position={[-2.26, 0.915, -0.35]} rotation-y={Math.PI / 2}>
      {/* the stockpot Mom stirs (open: the spoon is in her hand), on the burner at z -0.53 */}
      <mesh material={m.pot} position={[0.18, 0.12, 0.13]} castShadow><cylinderGeometry args={[0.11, 0.11, 0.24, 22]} /></mesh>
      <mesh material={m.black} position={[0.18, 0.241, 0.13]}><cylinderGeometry args={[0.095, 0.095, 0.004, 22]} /></mesh>
      <mesh material={m.lid} position={[0.3, 0.17, 0.13]}><boxGeometry args={[0.03, 0.02, 0.05]} /></mesh>
      {/* a saucepan with a long handle on the other burner */}
      <mesh material={m.lid} position={[-0.18, 0.06, 0.13]} castShadow><cylinderGeometry args={[0.075, 0.075, 0.11, 18]} /></mesh>
      <mesh material={m.black} position={[-0.18, 0.07, 0.26]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.008, 0.008, 0.16, 6]} /></mesh>
    </group>
  );
};

const CandyJar: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ glass: new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }), red: std("#c8342d", 0.5), white: std("#f6f1e6", 0.5) }), []);
  return (
    <group position={pos}>
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} position={[(i - 3) * 0.012, 0.09, (i % 2) * 0.01]} rotation={[0.06 * (i - 3), 0, 0.09 * (i - 3)]}>
          <mesh material={i % 2 ? m.red : m.white}><cylinderGeometry args={[0.005, 0.005, 0.2, 6]} /></mesh>
          <mesh material={i % 2 ? m.red : m.white} position={[0.016, 0.1, 0]} rotation-z={Math.PI / 2}><torusGeometry args={[0.016, 0.005, 6, 8, Math.PI]} /></mesh>
        </group>
      ))}
      <NoInk><mesh material={m.glass} position-y={0.06}><cylinderGeometry args={[0.05, 0.045, 0.12, 14, 1, true]} /></mesh></NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- the dressed kitchen
export type KitchenXmasProps = Omit<Kitchen62Props, "table" | "nearChair"> & { bin?: boolean; sack?: boolean };
export const KitchenXmas: React.FC<KitchenXmasProps> = ({ bin = true, sack = true, ...rest }) => (
  <group>
    <Kitchen62 {...rest} nearChair={false} table={{ book: false, notebook: false, worksheet: false, pencils: false, eraser: false, crumbs: 0, milk: false }} />
    {/* table: poinsettia + Santa's cookies; counter: candy canes */}
    <Poinsettia pos={[TABLE.pos[0] - 0.12, TOP_Y, TABLE.pos[2] + 0.02]} s={1.15} />
    <MilkCookies pos={[TABLE.pos[0] + 0.3, TOP_Y, TABLE.pos[2] + 0.1]} />
    <CandyJar pos={[0.35, 0.92, S62.z0 + 0.16]} />
    {/* left wall: range pot, wreath, cards, lights, the bin */}
    <RangePot />
    <Wreath pos={[WALL_X + 0.03, 1.9, 0.2]} r={0.2} />
    <CardString a={[WALL_X + 0.012, 2.2, -1.6]} b={[WALL_X + 0.012, 2.2, -0.25]} sag={0.1} n={5} seed={0} />
    <CardString a={[WALL_X + 0.012, 2.2, 0.62]} b={[WALL_X + 0.012, 2.2, 2.0]} sag={0.1} n={5} seed={5} />
    <FairySwag a={[WALL_X + 0.03, 2.33, -1.9]} b={[WALL_X + 0.03, 2.33, 2.0]} n={3} sag={0.12} spacing={0.12} light={0.5} lights={3} bulb={0.014} />
    {bin ? <PotatoBin /> : null}
    {sack ? <PotatoSack /> : null}
  </group>
);
