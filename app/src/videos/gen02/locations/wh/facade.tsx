// The realistic White House (north facade): a painted-sandstone main block with 11 window bays, alternating
// triangular / segmental pediments on the state floor, string course, entablature with dentils, a roof balustrade,
// four chimneys, the columned portico (8 Ionic columns) with its pediment and oval, steps, the front door with a
// fanlight and the hanging lantern. Built once into one merged mesh per material (Build). Textures: CC0 1K
// (painted_plaster_wall albedo over marble_01 ashlar relief, marble012, painted plaster trim).
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import { Build, prism, lathe, paintTex, BR, std, glow, V3, Pt } from "./kit";
import { WHL, bayX } from "./layout";

// ---------------------------------------------------------------- style per world
export type FacadeStyle = {
  wall: [number, number, number];   // albedo multiplier of the painted stone (the plaster scan is light grey)
  trim: [number, number, number];
  door: string;
  roof: string;
  glass: "day" | "warm" | "night"; // window look: sky reflection, warm afternoon, lit interior
  sky?: [string, string];           // reflected sky colours (top, bottom) for "day" / "warm"
  lit?: number;                     // lantern + windows glow 0..1
  litColor?: string;
};

// ---------------------------------------------------------------- textures
/** a sash window (6 over 6 panes) seen from outside: reflection or lit interior, brush muntins */
const windowTex = (kind: FacadeStyle["glass"], sky: [string, string], lit: string) => paintTex(`wh-win-${kind}-${sky.join("")}-${lit}`, 256, 480, (g) => {
  const W = 256, H = 480;
  if (kind === "night") {
    g.fillStyle = lit; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = 0.35;
    BR.fill(g, BR.wobble([[0, 0], [70, 0], [60, H], [0, H]], 2, 3, true), "#7a3b2e");          // curtains
    BR.fill(g, BR.wobble([[W, 0], [W - 70, 0], [W - 60, H], [W, H]], 2, 4, true), "#7a3b2e");
    g.restore();
    g.save(); g.globalAlpha = 0.25; BR.dab(g, W / 2, 70, 60, 28, "#fff6d8", 5); g.restore();   // chandelier glow
  } else {
    const gr = g.createLinearGradient(0, 0, W * 0.4, H);   // glass reflection (world glass, not a drawing)
    gr.addColorStop(0, sky[0]); gr.addColorStop(0.6, sky[1]); gr.addColorStop(1, "#2c3440");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = 0.22;
    BR.fill(g, [[0, H * 0.62], [W * 0.75, 0], [W, 0], [W, H * 0.12], [0, H * 0.85]], "#ffffff");
    g.restore();
    g.save(); g.globalAlpha = kind === "warm" ? 0.3 : 0.18;                                      // sheer curtains inside
    BR.fill(g, BR.wobble([[8, 8], [64, 8], [54, H - 8], [8, H - 8]], 2, 3, true), "#efe6d4");
    BR.fill(g, BR.wobble([[W - 8, 8], [W - 64, 8], [W - 54, H - 8], [W - 8, H - 8]], 2, 4, true), "#efe6d4");
    g.restore();
  }
  const mun = "#f4f1ea";
  for (const x of [W / 3, (2 * W) / 3]) BR.stroke(g, [[x, 0], [x + 1, H]], { w: 9, color: mun, seed: x, taper: [0, 0] });
  for (const y of [H / 6, H / 3, H / 2, (2 * H) / 3, (5 * H) / 6]) BR.stroke(g, [[0, y], [W, y + 1]], { w: y === H / 2 ? 16 : 9, color: mun, seed: y + 7, taper: [0, 0] });
  BR.outline(g, [[6, 6], [W - 6, 6], [W - 6, H - 6], [6, H - 6]], { w: 14, color: mun, seed: 9, k: 0.1 });
});

/** fanlight over the door: radiating muntins */
const fanTex = (kind: FacadeStyle["glass"], lit: string) => paintTex(`wh-fan-${kind}-${lit}`, 256, 128, (g) => {
  g.fillStyle = kind === "night" ? lit : "#4a5c70"; g.fillRect(0, 0, 256, 128);
  for (let k = 1; k < 8; k++) { const a = Math.PI * (k / 8); BR.stroke(g, [[128, 128], [128 - Math.cos(a) * 128, 128 - Math.sin(a) * 128]], { w: 6, color: "#f4f1ea", seed: k, taper: [0, 0] }); }
  const arc: Pt[] = Array.from({ length: 31 }, (_, i) => { const a = Math.PI + (Math.PI * i) / 30; return [128 + Math.cos(a) * 64, 128 + Math.sin(a) * 64]; });
  BR.stroke(g, arc, { w: 6, color: "#f4f1ea", seed: 3, taper: [0, 0] });
});

/** a panelled door, painted */
const doorTex = (color: string) => paintTex(`wh-door-${color}`, 256, 420, (g) => {
  g.fillStyle = color; g.fillRect(0, 0, 256, 420);
  const dark = "rgba(0,0,0,0.28)", light = "rgba(255,255,255,0.16)";
  for (const [x, y, w, h] of [[22, 24, 92, 160], [142, 24, 92, 160], [22, 214, 92, 180], [142, 214, 92, 180]]) {
    BR.outline(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { w: 7, color: dark, seed: x + y, k: 0.2 });
    BR.stroke(g, [[x + 6, y + h - 4], [x + w - 4, y + h - 4]], { w: 4, color: light, seed: x + y + 1, taper: [0, 0] });
  }
  BR.stroke(g, [[128, 0], [128, 420]], { w: 5, color: dark, seed: 4, taper: [0, 0] });
  BR.dab(g, 116, 220, 7, 7, "#d8b25a", 2); BR.dab(g, 140, 220, 7, 7, "#d8b25a", 3);
});

// ---------------------------------------------------------------- geometry
/** segmental pediment profile (a solid circular segment): chord 2w, rise h */
const segPts = (w: number, h: number): [number, number][] => {
  const R = (w * w + h * h) / (2 * h), cy = h - R, a = Math.asin(w / R), out: [number, number][] = [];
  for (let i = 16; i >= 0; i--) { const th = -a + (2 * a * i) / 16; out.push([R * Math.sin(th), cy + R * Math.cos(th)]); }
  return out;
};

function buildHouse() {
  const b = new Build();
  const { W2, D, plinth: P } = WHL;
  const W = W2 * 2;
  // main block, plinth, string course, entablature, roof, chimneys
  b.box("wall", W, 10.6, D, [0, 5.3, -D / 2], [0, 0, 0], 2.4);
  b.box("wall", W + 0.4, P, D + 0.4, [0, P / 2, -D / 2], [0, 0, 0], 2.4);
  b.box("trim", W + 0.5, 0.16, D + 0.5, [0, P + 0.08, -D / 2]);
  b.box("trim", W + 0.5, 0.32, D + 0.5, [0, 6.06, -D / 2]);
  b.box("trim", W + 0.4, 0.5, D + 0.4, [0, 10.85, -D / 2]);
  b.box("wall", W + 0.2, 0.62, D + 0.2, [0, 11.41, -D / 2], [0, 0, 0], 2.4);
  b.box("trim", W + 1.0, 0.32, D + 1.0, [0, 11.88, -D / 2]);
  b.box("trim", W + 1.3, 0.18, D + 1.3, [0, 12.11, -D / 2]);
  const dent = new THREE.BoxGeometry(0.18, 0.2, 0.18);
  for (let x = -W2 - 0.3; x <= W2 + 0.3; x += 0.38) b.add("trim", dent, [x, 11.62, 0.22]);
  for (let z = -D + 0.2; z <= 0.2; z += 0.38) { b.add("trim", dent, [-W2 - 0.22, 11.62, z]); b.add("trim", dent, [W2 + 0.22, 11.62, z]); }
  b.box("roof", W - 0.6, 1.1, D - 0.6, [0, 12.6, -D / 2]);
  for (const x of [-11.6, 11.6]) for (const z of [-5, -19]) {
    b.box("wall", 1.5, 2.8, 0.95, [x, 13.6, z], [0, 0, 0], 2.4);
    b.box("trim", 1.75, 0.2, 1.2, [x, 15.05, z]);
  }
  // corner pilasters (front)
  for (const s of [-1, 1]) b.box("trim", 1.0, 9.4, 0.22, [s * (W2 - 0.5), 5.8, 0.11]);
  // roof balustrade: plinth + rail along the front and both sides, pedestals at every bay boundary, balusters between
  const balY = WHL.cornice, bal = lathe([[0.085, 0], [0.085, 0.07], [0.055, 0.11], [0.1, 0.3], [0.112, 0.38], [0.07, 0.52], [0.05, 0.6], [0.085, 0.66], [0.09, 0.74]], 8);
  b.box("trim", W + 0.2, 0.25, 0.7, [0, balY + 0.125, -0.15]);
  b.box("trim", W + 0.2, 0.2, 0.6, [0, balY + 1.08, -0.15]);
  for (const s of [-1, 1]) {
    b.box("trim", 0.7, 0.25, D, [s * (W2 - 0.05), balY + 0.125, -D / 2]);
    b.box("trim", 0.6, 0.2, D, [s * (W2 - 0.05), balY + 1.08, -D / 2]);
  }
  const peds: number[] = [];
  for (let i = 0; i <= WHL.bays; i++) peds.push((i - WHL.bays / 2) * WHL.bay);
  peds[0] = -W2 + 0.3; peds[peds.length - 1] = W2 - 0.3;
  for (const x of peds) { b.box("trim", 0.72, 1.32, 0.8, [x, balY + 0.66, -0.15]); b.box("trim", 0.86, 0.12, 0.92, [x, balY + 1.36, -0.15]); }
  for (let k = 0; k < peds.length - 1; k++) {
    const x0 = peds[k] + 0.55, x1 = peds[k + 1] - 0.55, n = Math.max(1, Math.round((x1 - x0) / 0.34));
    for (let i = 0; i <= n; i++) b.add("trim", bal, [x0 + ((x1 - x0) * i) / n, balY + 0.25, -0.15]);
  }
  for (const s of [-1, 1]) for (let z = -1.0; z > -D + 0.6; z -= 0.34) b.add("trim", bal, [s * (W2 - 0.05), balY + 0.25, z]);
  // windows: state floor (pedimented) and upper floor, in every bay; the door replaces the central state-floor window
  const tri = prism([[-1.22, 0], [1.22, 0], [0, 0.56]], 0.32, 1);
  const seg = prism(segPts(1.22, 0.42), 0.32, 1);
  const sash1 = new THREE.PlaneGeometry(1.6, 3.0), sash2 = new THREE.PlaneGeometry(1.6, 2.4);
  for (let i = 0; i < WHL.bays; i++) {
    const x = bayX(i), k = Math.abs(i - 5);
    // upper floor
    b.add("glass", sash2, [x, 8.1, 0.015]);
    for (const s of [-1, 1]) b.box("trim", 0.2, 2.7, 0.14, [x + s * 0.9, 8.1, 0.07]);
    b.box("trim", 2.0, 0.2, 0.14, [x, 9.4, 0.07]);
    b.box("trim", 2.3, 0.14, 0.3, [x, 9.62, 0.12]);
    b.box("trim", 2.0, 0.12, 0.24, [x, 6.82, 0.1]);
    if (i === 5) continue;
    // state floor
    b.add("glass", sash1, [x, 3.55, 0.015]);
    for (const s of [-1, 1]) b.box("trim", 0.22, 3.4, 0.14, [x + s * 0.91, 3.55, 0.07]);
    b.box("trim", 2.04, 0.22, 0.14, [x, 5.18, 0.07]);
    b.box("trim", 2.3, 0.16, 0.34, [x, 1.95, 0.14]);
    b.box("trim", 2.5, 0.12, 0.36, [x, 5.36, 0.14]);
    b.add("trim", k % 2 ? tri : seg, [x, 5.42, 0.32]);
  }
  // portico: deck, steps, columns, pilasters, entablature, pediment, oval, roof slopes, ceiling
  const PW = WHL.porticoW2, PZ = WHL.porticoZ;
  b.box("marble", PW * 2 + 0.2, P, PZ, [0, P / 2, PZ / 2], [0, 0, 0], 2);
  for (let j = 0; j < 4; j++) { const top = P - 0.25 * (j + 1); if (top <= 0) break; b.box("marble", 13.4, top, 0.42, [0, top / 2, PZ + 0.21 + 0.42 * j], [0, 0, 0], 2); }
  const shaft = lathe([[0.52, 0], [0.52, 0.3], [0.5, 3.0], [0.47, 6.0], [0.44, 8.65]], 20);
  const baseT = lathe([[0.62, 0], [0.62, 0.1], [0.58, 0.18], [0.56, 0.26], [0.52, 0.3]], 20);
  const echinus = lathe([[0.45, 0], [0.56, 0.12], [0.58, 0.2], [0, 0.2]], 20);
  const volute = new THREE.CylinderGeometry(0.17, 0.17, 1.05, 14).rotateX(Math.PI / 2);
  const colAt = (x: number, z: number) => {
    b.box("trim", 1.3, 0.2, 1.3, [x, P + 0.1, z]);
    b.add("trim", baseT, [x, P + 0.2, z]);
    b.add("trim", shaft, [x, P + 0.5, z]);
    b.add("trim", echinus, [x, P + 9.15, z]);
    for (const s of [-1, 1]) b.add("trim", volute, [x + s * 0.5, P + 9.27, z]);
    b.box("trim", 1.22, 0.14, 1.22, [x, P + 9.53, z]);
  };
  for (const x of WHL.colX) colAt(x, WHL.colZ);
  for (const x of [-6.3, 6.3]) for (const z of [6.7, 3.3]) colAt(x, z);
  for (const x of WHL.colX) b.box("trim", 1.0, 9.4, 0.2, [x, 5.8, 0.1]);
  b.box("trim", PW * 2 - 0.2, 0.5, PZ - 0.2, [0, 10.85, (PZ - 0.2) / 2]);
  b.box("wall", PW * 2 - 0.4, 0.62, PZ - 0.4, [0, 11.41, (PZ - 0.4) / 2], [0, 0, 0], 2.4);
  b.box("trim", PW * 2 + 0.6, 0.32, PZ + 0.4, [0, 11.88, (PZ + 0.4) / 2]);
  b.box("trim", PW * 2 + 0.9, 0.18, PZ + 0.6, [0, 12.11, (PZ + 0.6) / 2]);
  for (let x = -PW + 0.1; x <= PW - 0.1; x += 0.38) b.add("trim", dent, [x, 11.62, PZ - 0.08]);
  const rise = WHL.pedApex - WHL.cornice - 0.2;
  b.add("wall", prism([[-PW + 0.2, 0], [PW - 0.2, 0], [0, rise]], PZ - 0.2, 2.4), [0, WHL.cornice + 0.2, PZ - 0.05]);
  const L = Math.hypot(PW + 0.25, rise + 0.1), ang = Math.atan2(rise + 0.1, PW + 0.25);
  for (const s of [-1, 1]) {
    b.box("trim", L, 0.42, 0.7, [s * (PW + 0.25) / 2, WHL.cornice + 0.2 + rise / 2 + 0.12, PZ + 0.2], [0, 0, -s * ang]);
    b.box("roof", L, 0.18, PZ + 0.4, [s * (PW + 0.25) / 2, WHL.cornice + 0.2 + rise / 2 + 0.38, (PZ + 0.4) / 2], [0, 0, -s * ang]);
  }
  const oval = new THREE.TorusGeometry(0.9, 0.11, 8, 36).scale(1.45, 0.82, 1);
  b.add("trim", oval, [0, WHL.cornice + 1.1, PZ - 0.0]);
  b.add("wall", new THREE.CircleGeometry(0.9, 32).scale(1.45, 0.82, 1), [0, WHL.cornice + 1.1, PZ - 0.02]);
  b.box("trim", PW * 2 - 0.6, 0.12, PZ - 0.6, [0, 10.56, (PZ - 0.6) / 2]);
  // door + fanlight (glass and panels are separate materials)
  b.box("trim", 3.4, 4.9, 0.16, [0, P + 2.45, 0.08]);
  b.box("trim", 3.8, 0.2, 0.3, [0, P + 4.95, 0.15]);
  return b.done();
}

// ---------------------------------------------------------------- component
const T = (name: string, kind: "arm" | "rough", extra: Record<string, unknown> = {}) => ({
  albedo: `textures/${name}/color.jpg`, normal: `textures/${name}/normal_gl.jpg`,
  ...(kind === "arm" ? { arm: `textures/${name}/arm.jpg` } : { roughness: `textures/${name}/roughness.jpg` }),
  ...extra,
});

export const WhiteHouseFacade: React.FC<{ style: FacadeStyle }> = ({ style }) => {
  const geo = useMemo(buildHouse, []);
  // painted stone: plaster albedo + ashlar relief and AO of the limestone scan
  const wall = usePBR({ albedo: "textures/painted_plaster_wall/color.jpg", normal: "textures/marble_01/normal_gl.jpg", arm: "textures/marble_01/arm.jpg", normalScale: 1.1, metalness: 0 });
  const trim = usePBR({ ...T("painted_plaster_wall", "arm"), normalScale: 0.5, metalness: 0 });
  const marble = usePBR({ ...T("marble012", "rough"), roughnessValue: 0.75 });
  useMemo(() => { wall?.color.setRGB(...style.wall); }, [wall, style.wall.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useMemo(() => { trim?.color.setRGB(...style.trim); }, [trim, style.trim.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const sky = style.sky ?? ["#bcd9f2", "#6f93bc"], litC = style.litColor ?? "#ffd9a0", lit = style.lit ?? 0;
  const m = useMemo(() => {
    const night = style.glass === "night";
    const wt = windowTex(style.glass, sky, litC);
    return {
      glass: night ? new THREE.MeshStandardMaterial({ map: wt, emissive: "#ffffff", emissiveMap: wt, emissiveIntensity: 0.55 + 1.6 * lit, roughness: 0.4 })
        : new THREE.MeshStandardMaterial({ map: wt, roughness: 0.2, metalness: 0.2, emissive: "#ffffff", emissiveMap: wt, emissiveIntensity: 0.12 }),
      roof: std(style.roof, 0.75),
      door: new THREE.MeshStandardMaterial({ map: doorTex(style.door), roughness: 0.45 }),
      fan: new THREE.MeshStandardMaterial({ map: fanTex(style.glass, litC), emissive: "#ffffff", emissiveMap: fanTex(style.glass, litC), emissiveIntensity: night ? 1.2 : 0.1, roughness: 0.3 }),
      iron: std("#1d1d20", 0.45, 0.6),
      lamp: lit > 0 ? glow(litC, 2.2 + 2.5 * lit) : std("#f2ead2", 0.3, 0, { transparent: true, opacity: 0.85 }),
    };
  }, [style.glass, style.roof, style.door, sky.join(), litC, lit]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!wall || !trim || !marble) return null;
  const mats: Record<string, THREE.Material> = { wall, trim, marble, roof: m.roof, glass: m.glass };
  const P = WHL.plinth;
  const lantern: V3 = [0, 8.55, 6.0];
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "glass"} receiveShadow />)}
      <mesh material={m.door} position={[0, P + 1.85, 0.17]}><planeGeometry args={[2.3, 3.7]} /></mesh>
      <mesh material={m.fan} position={[0, P + 3.72, 0.17]}><circleGeometry args={[1.15, 24, 0, Math.PI]} /></mesh>
      {/* hanging lantern */}
      <mesh material={m.iron} position={[0, (10.5 + lantern[1] + 0.7) / 2, lantern[2]]}><cylinderGeometry args={[0.03, 0.03, 10.5 - lantern[1] - 0.7, 6]} /></mesh>
      <group position={lantern}>
        <mesh material={m.iron} position-y={0.62} castShadow><coneGeometry args={[0.5, 0.35, 8]} /></mesh>
        <mesh material={m.lamp}><cylinderGeometry args={[0.38, 0.3, 1.0, 8]} /></mesh>
        <mesh material={m.iron} position-y={-0.55}><cylinderGeometry args={[0.32, 0.18, 0.12, 8]} /></mesh>
      </group>
      {lit > 0 ? <pointLight color={litC} intensity={18 * lit} distance={14} decay={2} position={[0, 8.2, 6.2]} /> : null}
    </group>
  );
};
