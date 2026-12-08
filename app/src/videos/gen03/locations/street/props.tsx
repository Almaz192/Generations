// Video 03 street props: picket fence, mailboxes, milk box, TV antennas, satellite dish, solar panels, doorbell
// camera, BMX bikes, a kid's bike under cobwebs, basketball hoop, trash cans, utility poles with sagging wires and
// service drops, street / yard trees (instanced lumpy canopies, they grow with the decades), a climbable tree, shrubs.
// House-local props use the house frame (front wall z = 0, facing +z); street props are in world coordinates.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Era } from "../../timeline";
import { BR, Build, NoInk, paint, paintTex, prism, std, glow, tube, sagPts, instanced, mtx, rng, hash, lathe, V3, Pt, NOINK_L } from "./kit";

// ---------------------------------------------------------------- shared simple materials
export const PM = {
  white: paint("#f4f1e8", 0.55),
  black: paint("#1d1e21", 0.45, { metalness: 0.3 }),
  steel: std("#9aa0a6", 0.35, 0.8),
  galv: std("#a7acb0", 0.5, 0.7),
  chrome: std("#d8dde2", 0.12, 1),
  rubber: paint("#1a1a1c", 0.85),
  wood: paint("#5a4636", 0.9),
  poleWood: paint("#4e3f33", 0.95),
  wire: paint("#202124", 0.6),
  orange: paint("#e0662a", 0.6),
  red: paint("#c0322a", 0.45),
  blue: paint("#2f5fb0", 0.45),
  milk: paint("#e9e4d8", 0.5, { metalness: 0.2 }),
  dish: paint("#d9d6cf", 0.5),
  panel: std("#1c2433", 0.18, 0.6, { envMapIntensity: 1.6 }),
  panelFrame: std("#b9bec4", 0.35, 0.8),
  bin: paint("#2f4a3a", 0.7),
  binGrey: paint("#5a5e62", 0.7),
  can: std("#8a8e90", 0.5, 0.6),
  led: glow("#8ad0ff", 2.2),
};

// ---------------------------------------------------------------- picket fence (1962)
const pick = (() => { const w = 0.085, h = 0.95; return prism([[-w / 2, 0], [w / 2, 0], [w / 2, h - 0.07], [0, h], [-w / 2, h - 0.07]], 0.022, 1); })();
/** white picket fence along local x at local z, with gaps [x0, x1] (walk, driveway) */
export function fenceGeo(x0: number, x1: number, z: number, gaps: [number, number][]) {
  const b = new Build();
  const runs: [number, number][] = [];
  let cur = x0;
  for (const [g0, g1] of [...gaps].sort((a, c) => a[0] - c[0])) { if (g0 > cur + 0.3) runs.push([cur, g0]); cur = Math.max(cur, g1); }
  if (x1 > cur + 0.3) runs.push([cur, x1]);
  for (const [a, c] of runs) {
    const len = c - a, n = Math.round(len / 0.145);
    for (let i = 0; i <= n; i++) b.add("p", pick, [a + (len * i) / n, 0.04, z + 0.011]);
    b.box("p", len, 0.07, 0.035, [(a + c) / 2, 0.24, z - 0.03]).box("p", len, 0.07, 0.035, [(a + c) / 2, 0.74, z - 0.03]);
    const posts = Math.max(1, Math.round(len / 2.4));
    for (let k = 0; k <= posts; k++) { const x = a + (len * k) / posts; b.box("p", 0.1, 1.05, 0.1, [x, 0.525, z - 0.09]).box("p", 0.13, 0.04, 0.13, [x, 1.07, z - 0.09]); }
  }
  return b.done().p;
}

// ---------------------------------------------------------------- mailbox on a post (all eras)
const mailboxGeo = (() => {
  const b = new Build();
  b.box("w", 0.1, 1.06, 0.1, [0, 0.53, 0]).box("w", 0.28, 0.05, 0.56, [0, 1.06, 0.05]);
  b.box("m", 0.19, 0.12, 0.5, [0, 1.145, 0.05]);
  b.add("m", new THREE.CylinderGeometry(0.095, 0.095, 0.5, 16, 1, false, 0, Math.PI), [0, 1.205, 0.05], [Math.PI / 2, Math.PI / 2, 0]);
  b.box("f", 0.012, 0.22, 0.03, [0.105, 1.27, -0.05]).box("f", 0.012, 0.08, 0.12, [0.105, 1.34, -0.0]);
  return b.done();
})();
export const Mailbox: React.FC<{ pos: V3; rotY?: number; color?: string }> = ({ pos, rotY = 0, color = "#2a2c30" }) => {
  const m = useMemo(() => ({ w: PM.white, m: std(color, 0.4, 0.6), f: PM.red }), [color]);
  return <group position={pos} rotation-y={rotY}>{Object.entries(mailboxGeo).map(([k, g]) => <mesh key={k} geometry={g} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

// ---------------------------------------------------------------- milk box (1962 porch, by the door)
const milkGeo = (() => new Build().box("m", 0.36, 0.3, 0.3, [0, 0.15, 0]).box("m", 0.38, 0.03, 0.32, [0, 0.315, 0]).box("k", 0.1, 0.03, 0.02, [0, 0.22, 0.152]).done())();
export const MilkBox: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation-y={rotY}><mesh geometry={milkGeo.m} material={PM.milk} castShadow receiveShadow /><mesh geometry={milkGeo.k} material={PM.black} /></group>
);

// ---------------------------------------------------------------- TV antenna (1962 / 1984 roofs)
const antennaGeo = (() => {
  const b = new Build();
  b.add("a", new THREE.CylinderGeometry(0.02, 0.025, 2.6, 6), [0, 1.3, 0]);
  b.add("a", new THREE.CylinderGeometry(0.012, 0.012, 2.2, 5), [0, 2.4, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 7; i++) { const x = -1 + i * 0.33, L = 1.2 - i * 0.12; b.add("a", new THREE.CylinderGeometry(0.008, 0.008, L, 4), [x, 2.4, 0], [Math.PI / 2, 0, 0]); }
  b.add("a", new THREE.CylinderGeometry(0.01, 0.01, 1.6, 5), [0.2, 2.05, 0], [Math.PI / 2, 0, 0]);
  return b.done().a;
})();
export const Antenna: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => <mesh geometry={antennaGeo} material={PM.steel} position={pos} rotation-y={rotY} castShadow />;

// ---------------------------------------------------------------- satellite dish (2002)
const dishGeo = (() => {
  const b = new Build();
  const bowl = lathe(Array.from({ length: 9 }, (_, i) => [0.3 * (i / 8), 0.06 * (i / 8) ** 2] as [number, number]), 18);
  b.add("d", bowl, [0, 0.45, 0.12], [Math.PI / 2 - 0.5, 0, 0]);
  b.add("d", new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), [0, 0.42, 0.3], [0.9, 0, 0]);
  b.box("d", 0.07, 0.06, 0.09, [0, 0.62, 0.48]);
  b.add("d", new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), [0, 0.25, 0]);
  b.box("d", 0.2, 0.03, 0.2, [0, 0.015, 0]);
  return b.done().d;
})();
export const Dish: React.FC<{ pos: V3; rotY?: number; rot?: V3 }> = ({ pos, rotY = 0, rot }) => <mesh geometry={dishGeo} material={PM.dish} position={pos} rotation={rot ?? [0, rotY, 0]} castShadow receiveShadow />;

// ---------------------------------------------------------------- solar panels (2026): rows on a roof plane
/** panels laid on a sloped plane: origin = a point on the roof surface, `rot` = the slab rotation, n cols x rows */
export const SolarArray: React.FC<{ pos: V3; rot: V3; cols: number; rows: number }> = ({ pos, rot, cols, rows }) => {
  const geo = useMemo(() => {
    const b = new Build(), pw = 1.02, ph = 1.7, gap = 0.03;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const x = (c - (cols - 1) / 2) * (pw + gap), z = (r - (rows - 1) / 2) * (ph + gap);
      b.box("f", pw, 0.04, ph, [x, 0.07, z]);
      b.box("p", pw - 0.04, 0.012, ph - 0.04, [x, 0.093, z]);
      for (let k = 1; k < 6; k++) b.box("f", pw - 0.04, 0.003, 0.006, [x, 0.1, z - ph / 2 + (ph * k) / 6]);
    }
    return b.done();
  }, [cols, rows]);
  return <group position={pos} rotation={rot}><mesh geometry={geo.f} material={PM.panelFrame} castShadow receiveShadow /><mesh geometry={geo.p} material={PM.panel} receiveShadow /></group>;
};

// ---------------------------------------------------------------- doorbell camera (2026)
export const DoorbellCam: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => new Build().box("b", 0.065, 0.13, 0.03, [0, 0, 0.015]).add("b", new THREE.CylinderGeometry(0.018, 0.018, 0.012, 14), [0, 0.03, 0.033], [Math.PI / 2, 0, 0]).done().b, []);
  const ring = useMemo(() => new THREE.TorusGeometry(0.016, 0.004, 6, 20), []);
  return <group position={pos}><mesh geometry={g} material={PM.black} /><mesh geometry={ring} material={PM.led} position={[0, -0.03, 0.032]} /></group>;
};

// ---------------------------------------------------------------- bikes: BMX (1984) and a kid's bike (2026)
function bikeGeo(o: { wheel: number; frame: number; bmx: boolean }) {
  const b = new Build(), R = o.wheel, wb = o.frame;
  const wheel = (x: number) => {
    b.add("t", new THREE.TorusGeometry(R, 0.028, 6, 22), [x, R, 0]);
    b.add("r", new THREE.TorusGeometry(R - 0.035, 0.008, 4, 22), [x, R, 0]);
    for (let k = 0; k < (o.bmx ? 5 : 8); k++) b.add("r", new THREE.CylinderGeometry(0.006, 0.006, R * 1.9, 3), [x, R, 0], [0, 0, (k / (o.bmx ? 5 : 8)) * Math.PI]);
  };
  wheel(-wb / 2); wheel(wb / 2);
  const p = (a: V3, c: V3, r = 0.017) => b.add("f", tube([a, c], r, 1, 6, false));
  const bb: V3 = [-0.02, R * 0.9, 0], seat: V3 = [-wb * 0.18, R + 0.42, 0], head: V3 = [wb * 0.34, R + 0.4, 0];
  p([-wb / 2, R, 0], bb); p(bb, seat); p(seat, head); p(bb, head, 0.02); p([-wb / 2, R, 0], seat);
  p([wb / 2, R, 0], head); p(head, [wb * 0.3, R + 0.62, 0]);
  p([wb * 0.3 - 0.02, R + 0.62, -0.28], [wb * 0.3 - 0.02, R + 0.62, 0.28], 0.013);
  b.box("s", 0.24, 0.05, 0.1, [seat[0] - 0.02, seat[1] + 0.05, 0]);
  if (o.bmx) b.box("pad", 0.06, 0.18, 0.06, [wb * 0.3, R + 0.62, 0]);
  return b.done();
}
const BMX = bikeGeo({ wheel: 0.255, frame: 0.95, bmx: true }), KIDBIKE = bikeGeo({ wheel: 0.22, frame: 0.78, bmx: false });
/** a bike lying on the lawn (`lying`) or standing; colour of the frame */
export const Bike: React.FC<{ pos: V3; rotY?: number; color: string; kind?: "bmx" | "kid"; lying?: boolean; lean?: number }> = ({ pos, rotY = 0, color, kind = "bmx", lying = false, lean = 0 }) => {
  const g = kind === "bmx" ? BMX : KIDBIKE;
  const m = useMemo(() => ({ t: PM.rubber, r: PM.chrome, f: paint(color, 0.35, { metalness: 0.4 }), s: PM.black, pad: paint("#f0c020", 0.6) }), [color]);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <group rotation={[lying ? Math.PI / 2 - 0.08 : lean, 0, 0]} position={[0, lying ? 0.03 : 0, 0]}>
        {Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}
      </group>
    </group>
  );
};
/** brush-drawn cobweb (transparent card): radial threads + spiral, thin, never outlined */
const cobwebTex = () => paintTex("street-cobweb", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const r = BR.rng(11), cx = 40, cy = 40, spokes = 9, col = "rgba(245,245,240,0.85)";
  const ang = Array.from({ length: spokes }, (_, i) => (i / (spokes - 1)) * (Math.PI / 2) + (r() - 0.5) * 0.1);
  for (const a of ang) BR.stroke(g, [[cx, cy], [cx + Math.cos(a) * 120, cy + Math.sin(a) * 120], [cx + Math.cos(a) * 230, cy + Math.sin(a) * 230]], { w: 1.3, taper: [0.3, 0.3], seed: Math.round(a * 100), color: col, jit: 0.15 });
  for (let k = 1; k < 9; k++) {
    const rad = 22 * k + r() * 6, pts: Pt[] = ang.map((a) => [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * (0.95 + r() * 0.1)]);
    BR.stroke(g, pts, { w: 0.9, taper: [0.2, 0.2], seed: 50 + k, color: col, jit: 0.2 });
  }
});
export const Cobweb: React.FC<{ pos: V3; rot?: V3; size?: number }> = ({ pos, rot = [0, 0, 0], size = 0.6 }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: cobwebTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.8 }), []);
  return <mesh material={mat} position={pos} rotation={rot} layers={NOINK_L} renderOrder={4}><planeGeometry args={[size, size]} /></mesh>;
};

/** cobwebs on a bike standing at `p` (its length along x) leaning on a wall `gap` m behind it (-z) */
export const cobwebPlanes = (p: V3, gap = 0.3) => (
  <>
    <Cobweb pos={[p[0] + 0.3, 0.74, p[2] - gap / 2]} rot={[0, -Math.PI / 2, 0]} size={0.44} />
    <Cobweb pos={[p[0] - 0.42, 0.22, p[2] - gap / 2 + 0.02]} rot={[0, Math.PI / 2, 0]} size={0.36} />
    <Cobweb pos={[p[0] - 0.05, 0.46, p[2] + 0.03]} rot={[0, 0, 0.4]} size={0.42} />
    <Cobweb pos={[p[0] + 0.35, 0.95, p[2] - 0.05]} rot={[0, 0, -0.3]} size={0.3} />
  </>
);

// ---------------------------------------------------------------- basketball hoop on a pole (1984)
export const Hoop: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => {
    const b = new Build();
    b.add("p", new THREE.CylinderGeometry(0.055, 0.06, 3.3, 10), [0, 1.65, 0]);
    b.add("p", tube([[0, 3.2, 0], [0, 3.32, 0.25], [0, 3.32, 0.62]], 0.04, 8, 6));
    b.box("bb", 1.2, 0.8, 0.04, [0, 3.35, 0.65]);
    b.box("p", 0.04, 0.12, 0.2, [0, 3.06, 0.75]);
    b.add("rim", new THREE.TorusGeometry(0.23, 0.012, 6, 24), [0, 3.05, 0.92], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; b.add("net", new THREE.CylinderGeometry(0.004, 0.004, 0.36, 3), [Math.cos(a) * 0.19, 2.87, 0.92 + Math.sin(a) * 0.19], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]); }
    return b.done();
  }, []);
  const m = useMemo(() => ({ p: PM.galv, bb: paint("#f4f1e8", 0.5), rim: PM.orange, net: PM.white }), []);
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

// ---------------------------------------------------------------- trash cans: galvanised (old) / wheelie bins (new)
export const TrashCan: React.FC<{ pos: V3; rotY?: number; era: Era; color?: "green" | "grey" }> = ({ pos, rotY = 0, era, color = "green" }) => {
  const old = era === "e62" || era === "e84";
  const g = useMemo(() => {
    const b = new Build();
    if (old) {
      b.add("c", new THREE.CylinderGeometry(0.27, 0.24, 0.72, 14), [0, 0.36, 0]);
      b.add("c", new THREE.CylinderGeometry(0.3, 0.3, 0.05, 14), [0, 0.75, 0]);
      b.add("c", new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), [0, 0.8, 0]);
    } else {
      b.box("c", 0.58, 1.0, 0.7, [0, 0.5, 0]);
      b.box("c", 0.62, 0.05, 0.76, [0, 1.025, 0.02]);
      b.add("w", new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10), [-0.27, 0.1, -0.3], [0, 0, Math.PI / 2]).add("w", new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10), [0.27, 0.1, -0.3], [0, 0, Math.PI / 2]);
    }
    return b.done();
  }, [old]);
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={k === "w" ? PM.rubber : old ? PM.can : color === "green" ? PM.bin : PM.binGrey} castShadow receiveShadow />)}</group>;
};

// ---------------------------------------------------------------- utility poles + wires
export type PoleSpot = { x: number; z: number; transformer?: boolean };
export const POLE = { h: 10.2, arm: 9.5, sec: 7.6 };
/** wooden poles with a crossarm (3 primaries), a secondary line, wires sagging between consecutive poles, and service
 *  drops from the secondary to the houses (`drops`: world points on the houses' eaves) */
export const UtilityPoles: React.FC<{ poles: PoleSpot[]; drops?: { from: number; to: V3 }[] }> = ({ poles, drops = [] }) => {
  const geo = useMemo(() => {
    const b = new Build();
    for (const p of poles) {
      b.add("w", new THREE.CylinderGeometry(0.11, 0.15, POLE.h + 1.2, 9), [p.x, (POLE.h + 1.2) / 2 - 1.2, p.z]);
      b.box("w", 2.4, 0.1, 0.12, [p.x, POLE.arm, p.z]);
      for (const sx of [-1, 1]) b.add("w", new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), [p.x + sx * 0.5, POLE.arm - 0.3, p.z + 0.05], [0, 0, sx * 0.8]);
      for (const dx of [-1.05, 0.0, 1.05]) b.add("i", new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8), [p.x + dx, POLE.arm + (dx === 0 ? 0.7 : 0.13), p.z]);
      b.box("w", 0.08, 0.6, 0.08, [p.x, POLE.arm + 0.35, p.z]);
      b.box("s", 0.5, 0.05, 0.05, [p.x, POLE.sec, p.z + 0.1]);
      if (p.transformer) { b.add("t", new THREE.CylinderGeometry(0.26, 0.26, 0.85, 14), [p.x, POLE.arm - 1.2, p.z + 0.3]); b.add("t", new THREE.CylinderGeometry(0.28, 0.28, 0.05, 14), [p.x, POLE.arm - 0.76, p.z + 0.3]); }
    }
    // wires
    const wires: THREE.BufferGeometry[] = [];
    const sorted = [...poles].sort((a, c) => a.x - c.x);
    for (let i = 1; i < sorted.length; i++) {
      const A = sorted[i - 1], B = sorted[i];
      if (B.x - A.x > 60) continue;
      for (const [dx, dy] of [[-1.05, 0.2], [0, 0.78], [1.05, 0.2]] as [number, number][]) wires.push(tube(sagPts([A.x + dx * 0.02, POLE.arm + dy, A.z + dx], [B.x, POLE.arm + dy, B.z + dx], 0.55), 0.011, 24, 4));
      wires.push(tube(sagPts([A.x, POLE.sec, A.z + 0.1], [B.x, POLE.sec, B.z + 0.1], 0.7), 0.018, 24, 4));
      wires.push(tube(sagPts([A.x, POLE.sec - 0.9, A.z + 0.05], [B.x, POLE.sec - 0.9, B.z + 0.05], 0.8), 0.022, 24, 4));
    }
    for (const d of drops) { const p = sorted.find((q) => q.x === d.from) ?? sorted[0]; wires.push(tube(sagPts([p.x, POLE.sec, p.z + 0.1], d.to, 0.5), 0.01, 18, 4)); }
    const out = b.done() as Record<string, THREE.BufferGeometry | null>;
    out.wire = wires.length ? mergeGeometries(wires.map((g) => { g.deleteAttribute("uv"); return g; }), false) : null;
    return out;
  }, [JSON.stringify(poles), JSON.stringify(drops)]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = useMemo(() => ({ w: PM.poleWood, i: paint("#7a8a6a", 0.4), s: PM.galv, t: PM.can }), []);
  return (
    <group>
      {(["w", "i", "s", "t"] as const).map((k) => (geo[k] ? <mesh key={k} geometry={geo[k]!} material={m[k]} castShadow receiveShadow /> : null))}
      {geo.wire ? <mesh geometry={geo.wire} material={PM.wire} castShadow /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- trees (gen02 wh/grounds approach, copied + tuned)
const leafTex = () => {
  const t = paintTex("street-leaves", 256, 256, (g) => {
    g.fillStyle = "#9a9a9a"; g.fillRect(0, 0, 256, 256);
    const r = BR.rng(41);
    for (let i = 0; i < 620; i++) {
      const x = r() * 256, y = r() * 256, s = 3 + r() * 8, v = Math.floor(140 + r() * 115);
      BR.dab(g, x, y, s, s * (0.5 + 0.4 * r()), `rgb(${v},${v},${v})`, i, r() * 3, 0.2);
    }
    for (let i = 0; i < 120; i++) BR.dab(g, r() * 256, r() * 256, 3 + r() * 4, 2 + r() * 3, "#545454", 900 + i, r() * 3, 0.2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const barkTex = () => paintTex("street-bark", 128, 256, (g) => {
  g.fillStyle = "#5e4b3d"; g.fillRect(0, 0, 128, 256);
  const r = BR.rng(7);
  for (let i = 0; i < 40; i++) { const x = r() * 128; BR.stroke(g, [[x, 0], [x + (r() - 0.5) * 10, 256]], { w: 3 + r() * 5, color: r() < 0.5 ? "#463629" : "#76604f", seed: i, taper: [0.2, 0.2] }); }
});
/** baked canopy shading: darker underneath and inside the lumps, lighter on top (vertex colours) */
function canopyShade(g: THREE.BufferGeometry, cy: number, rad: number) {
  const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal") as THREE.BufferAttribute, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const y = (P.getY(i) - cy) / rad, ny = N.getY(i);
    const r = Math.hypot(P.getX(i), P.getZ(i)) / rad;
    let k = 0.5 + 0.28 * Math.max(-1, Math.min(1, y)) + 0.22 * ny + 0.12 * Math.min(1, r);
    k += 0.08 * Math.sin(P.getX(i) * 7.1 + P.getZ(i) * 5.3) * Math.sin(P.getY(i) * 6.7);
    k = Math.max(0.32, Math.min(1.12, k));
    col[i * 3] = k * 0.98; col[i * 3 + 1] = k; col[i * 3 + 2] = k * (0.92 + 0.08 * (1 - Math.max(0, ny)));
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
}
/** one tree variant: trunk (+ two limbs) and a lumpy canopy; base at the origin; h = clear trunk height */
export function treeVariant(seed: number, o: { h?: number; spread?: number; blobs?: number } = {}) {
  const r = rng(seed), H = (o.h ?? 3.2) * (0.85 + 0.3 * r()), S = (o.spread ?? 3.4) * (0.85 + 0.3 * r());
  const tr = 0.13 * S / 3;
  const trunk = mergeGeometries([
    new THREE.CylinderGeometry(tr * 0.8, tr * 1.35, H + 1.2, 8, 1).translate(0, (H + 1.2) / 2, 0),
    tube([[0, H * 0.7, 0], [S * 0.25, H + 0.9, 0.1], [S * 0.45, H + 1.8, 0.2]], tr * 0.6, 6, 6),
    tube([[0, H * 0.8, 0], [-S * 0.22, H + 1.0, -0.15], [-S * 0.4, H + 2.0, -0.2]], tr * 0.55, 6, 6),
  ].map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k); return n; }), false)!;
  const parts: THREE.BufferGeometry[] = [];
  const n = o.blobs ?? 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 2.3 + r(), dd = i === 0 ? 0 : S * (0.3 + 0.5 * r());
    const rad = S * (i === 0 ? 0.66 : i < 7 ? 0.36 + 0.2 * r() : 0.2 + 0.16 * r());
    const s = new THREE.IcosahedronGeometry(rad, 3);
    s.deleteAttribute("uv"); s.deleteAttribute("normal");
    s.scale(1, 0.82 + 0.2 * r(), 1);
    s.translate(Math.cos(a) * dd, H + S * 0.75 + (r() - 0.35) * S * 0.7, Math.sin(a) * dd * 0.85);
    parts.push(s);
  }
  const can = mergeVertices(mergeGeometries(parts)!, 1e-4);
  const P = can.attributes.position as THREE.BufferAttribute, uv: number[] = [];
  const c = new THREE.Vector3(0, H + S * 0.75, 0), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const dir = v.clone().sub(c).normalize();
    const nz = Math.sin(v.x * 1.9 + seed) * Math.cos(v.y * 2.1) * Math.sin(v.z * 1.7 - seed) * 0.3 + Math.sin(v.x * 4.6 + v.z * 3.9) * 0.12 + Math.sin(v.y * 7.3 + v.x * 5.1) * 0.07 + Math.sin(v.x * 13.1 - v.y * 11.3 + v.z * 9.7) * 0.035;
    v.addScaledVector(dir, nz * S * 0.4);
    P.setXYZ(i, v.x, v.y, v.z);
    uv.push(Math.atan2(dir.z, dir.x) * 1.4, v.y * 0.4);
  }
  can.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  can.computeVertexNormals();
  canopyShade(can, H + S * 0.75, S);
  return { trunk, canopy: can };
}
export type TreeSpot = { pos: V3; scale?: number; rotY?: number; tint?: string };
const TREE_VARS = new Map<number, ReturnType<typeof treeVariant>>();
const tv = (s: number) => { let t = TREE_VARS.get(s); if (!t) { t = treeVariant(s); TREE_VARS.set(s, t); } return t; };
/** instanced trees (3 variants); leaf colour per spot (tint) times a small random variation */
export const Trees: React.FC<{ spots: TreeSpot[]; leaf?: string; seeds?: number[]; shadows?: boolean }> = ({ spots, leaf = "#5f8a45", seeds = [3, 17, 29], shadows = true }) => {
  const objs = useMemo(() => {
    const lm = new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.92, vertexColors: true });
    const bm = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 0.95 });
    const out: THREE.Object3D[] = [];
    seeds.forEach((sd, k) => {
      const vg = tv(sd);
      const mine = spots.filter((_, i) => i % seeds.length === k);
      if (!mine.length) return;
      const ms = mine.map((s) => mtx(s.pos, s.rotY ?? hash(s.pos[0], s.pos[2]) * 6.28, s.scale ?? 1));
      const cs = mine.map((s, i) => new THREE.Color(s.tint ?? leaf).multiplyScalar(0.85 + 0.3 * hash(i, k + 3)));
      out.push(instanced(vg.trunk, bm, ms, undefined, { cast: shadows }), instanced(vg.canopy, lm, ms, cs, { cast: shadows }));
    });
    return out;
  }, [JSON.stringify(spots), leaf, seeds.join(), shadows]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

/** the climbable front-yard tree (lot n3): a thick trunk forking at ~1.9 m, a near-horizontal limb toward the street
 *  at ~2.4 m (a kid sits on it: CLIMB.seat), canopy high above so the kid stays visible. Local origin = trunk base. */
export const CLIMB = { seat: [1.05, 2.42, 0.62] as V3, scale: 1 };
export const ClimbTree: React.FC<{ pos: V3; rotY?: number; scale?: number; leaf?: string }> = ({ pos, rotY = 0, scale = 1, leaf = "#5a8442" }) => {
  const geo = useMemo(() => {
    const r = rng(77);
    const parts: THREE.BufferGeometry[] = [
      new THREE.CylinderGeometry(0.2, 0.3, 2.1, 10).translate(0, 1.05, 0),
      tube([[0, 1.8, 0], [0.5, 2.25, 0.3], [1.3, 2.38, 0.75], [2.3, 2.5, 1.2]], 0.11, 10, 8),
      tube([[0, 1.9, 0], [-0.4, 3.2, -0.2], [-0.7, 4.6, -0.3], [-0.9, 5.8, -0.2]], 0.16, 10, 8),
      tube([[0, 1.9, 0], [0.25, 3.4, -0.25], [0.5, 4.9, -0.5], [0.8, 6.2, -0.5]], 0.15, 10, 8),
      tube([[0.2, 3.0, -0.1], [1.2, 3.9, 0.3], [2.0, 4.7, 0.5]], 0.08, 8, 6),
    ];
    const trunk = mergeGeometries(parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k); return n; }), false)!;
    const blobs: THREE.BufferGeometry[] = [];
    const centres: V3[] = [[-0.8, 6.4, -0.3], [0.9, 6.7, -0.5], [0.1, 7.4, -0.2], [2.0, 5.6, 0.4], [-1.9, 5.7, 0.2], [0.0, 6.0, 1.2], [1.4, 6.2, -1.5], [-1.2, 6.3, -1.6], [2.4, 5.1, 1.3]];
    centres.forEach((c, i) => { const s = new THREE.IcosahedronGeometry(1.3 + r() * 0.7, 3); s.deleteAttribute("uv"); s.deleteAttribute("normal"); s.scale(1, 0.8, 1); s.translate(...c); void i; blobs.push(s); });
    const can = mergeVertices(mergeGeometries(blobs)!, 1e-4);
    const P = can.attributes.position as THREE.BufferAttribute, uv: number[] = [], v = new THREE.Vector3(), cc = new THREE.Vector3(0.2, 6.3, -0.2);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const dir = v.clone().sub(cc).normalize();
      v.addScaledVector(dir, (Math.sin(v.x * 1.9) * Math.cos(v.y * 2.1) * Math.sin(v.z * 1.7) * 0.3 + Math.sin(v.x * 4.6 + v.z * 3.9) * 0.12) * 1.2);
      P.setXYZ(i, v.x, v.y, v.z);
      uv.push(Math.atan2(dir.z, dir.x) * 1.4, v.y * 0.4);
    }
    can.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    can.computeVertexNormals();
    canopyShade(can, 6.3, 2.6);
    return { trunk, can };
  }, []);
  const mats = useMemo(() => ({ bark: new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 0.95 }), leaf: new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.92, color: leaf, vertexColors: true }) }), [leaf]);
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      <mesh geometry={geo.trunk} material={mats.bark} castShadow receiveShadow />
      <mesh geometry={geo.can} material={mats.leaf} receiveShadow />{/* no canopy shadow: at sunset it would cover the hero facade */}
    </group>
  );
};

// ---------------------------------------------------------------- shrubs (gen01 boxwood balls)
const hash3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  let r = 0;
  for (let i = 0; i < 8; i++) { const dx = i & 1, dy = (i >> 1) & 1, dz = (i >> 2) & 1; r += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w); }
  return r * 2 - 1;
};
let shrubG: THREE.BufferGeometry | null = null;
function shrubGeo() {
  if (shrubG) return shrubG;
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 8);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = 0.13 * vnoise(v.x * 2.2 + 1, v.y * 2.2, v.z * 2.2) + 0.07 * vnoise(v.x * 5 + 3, v.y * 5, v.z * 5) + 0.03 * vnoise(v.x * 11, v.y * 11 + 1, v.z * 11);
    v.multiplyScalar(1 + n);
    if (v.y < -0.45) v.y = -0.45 + (v.y + 0.45) * 0.15;
    p.setXYZ(i, v.x, v.y, v.z);
    uv[i * 2] = (Math.atan2(v.z, v.x) / Math.PI + 1) * 1.6; uv[i * 2 + 1] = (v.y + 1) * 1.1;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  shrubG = g;
  return g;
}
export type ShrubSpot = { pos: V3; s: V3; tint?: string };
export const Shrubs: React.FC<{ spots: ShrubSpot[]; leaf?: string }> = ({ spots, leaf = "#5f7f48" }) => {
  const obj = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.9 });
    return instanced(shrubGeo(), m, spots.map((s, i) => mtx(s.pos, i * 1.3, s.s)), spots.map((s, i) => new THREE.Color(s.tint ?? leaf).multiplyScalar(0.85 + 0.3 * hash(i, 5))));
  }, [JSON.stringify(spots), leaf]); // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={obj} dispose={null} />;
};
export { NoInk };
