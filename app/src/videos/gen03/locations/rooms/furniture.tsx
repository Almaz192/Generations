// Shared furnishing pieces for the video 03 rooms (code-built, CC0 textures): window dressings (drapes, mini blinds,
// sheers), table / floor lamps with a glowing shade + their light, a beanbag, framed pictures, a fairy-light swag,
// soda cans and a mug. Sizes in metres; every lamp is a visible light source.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { tex, useCloth } from "./cloth";
import type { V3 } from "../../../../engine/camera";
import { NOINK } from "../../../../engine/ink";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std, glow } from "./crt";
import { canWrap } from "./draw";
import { SHELL } from "./layout";

const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
const { win: WIN, z0: Z0 } = SHELL;
export { tex, useCloth };

// ---------------------------------------------------------------- window dressings
/** pleated curtain panel geometry (w x h), folds along x */
export function pleatGeo(w: number, h: number, folds = 7, depth = 0.04, seed = 1) {
  const g = new THREE.PlaneGeometry(w, h, 48, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = x / w + 0.5;
    p.setZ(i, depth * Math.sin(u * Math.PI * 2 * folds + seed) + 0.012 * Math.sin(u * 37 + seed) + 0.01 * (0.5 - y / h) * Math.sin(u * 13));
  }
  g.computeVertexNormals();
  return g;
}
/** side drapes + rod (2002: heavy velvet, `valance` = a gathered pelmet across the top) or sheers (2017) on the back
 *  wall window. `open` 0..1 = how far the panels are pulled to the sides. */
export const Drapes: React.FC<{ kind: "velvet" | "sheer" | "cafe"; color: string; valance?: boolean; open?: number }> = ({ kind, color, valance = false, open = 1 }) => {
  const velvet = useCloth("velour_velvet", color, 2, 3, { normalScale: 0.6 });
  const cx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0, cafe = kind === "cafe";
  // drapes / sheers: floor-length side panels on a rod above the casing; café: two short panels inside the frame on a
  // tension rod at mid-height + a short ruffled valance across the top of the window
  const z = cafe ? Z0 + 0.065 : Z0 + 0.12;
  const top = WIN.y1 + 0.2, bottom = kind === "sheer" ? 0.02 : 0.1;
  const ph = cafe ? (WIN.y1 - WIN.y0) * 0.46 : top - bottom;
  const pw = cafe ? ww / 2 + 0.02 : 0.55 + (1 - open) * ww * 0.35;
  const rodW = cafe ? ww + 0.08 : ww + 0.8, rodY = cafe ? WIN.y0 + ph + 0.03 : top + 0.02;
  const g = useMemo(() => ({ panel: pleatGeo(pw, ph, cafe ? 9 : kind === "sheer" ? 9 : 6, cafe ? 0.018 : kind === "sheer" ? 0.025 : 0.045, 2), val: pleatGeo(cafe ? ww + 0.14 : ww + 0.5, cafe ? 0.2 : 0.32, cafe ? 16 : 14, cafe ? 0.02 : 0.04, 5) }), [pw, ph, ww, kind, cafe]);
  const m = useMemo(() => ({
    sheer: new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false }),
    cafe: new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }),
    rod: std(kind === "velvet" ? "#b08a4a" : cafe ? "#e8e4dc" : "#1d1c1b", 0.35, cafe ? 0.2 : 0.8),
  }), [color, kind, cafe]);
  if (kind === "velvet" && !velvet) return null;
  if (velvet) velvet.side = THREE.DoubleSide;
  const mat = kind === "velvet" ? velvet! : kind === "sheer" ? m.sheer : m.cafe;
  const py = cafe ? WIN.y0 + ph / 2 + 0.03 : bottom + ph / 2;
  const xs = cafe ? [WIN.x0 + pw / 2 - 0.01, WIN.x1 - pw / 2 + 0.01] : [WIN.x0 - 0.16 - pw / 2 + 0.3, WIN.x1 + 0.16 + pw / 2 - 0.3];
  return (
    <group>
      <mesh material={m.rod} position={[cx, rodY, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[cafe ? 0.007 : 0.012, cafe ? 0.007 : 0.012, rodW, 10]} /></mesh>
      {xs.map((x, i) => <mesh key={i} geometry={g.panel} material={mat} position={[x, py, z + (kind === "sheer" ? 0.04 : cafe ? 0.012 : 0.03)]} castShadow={kind !== "sheer"} receiveShadow />)}
      {valance ? <mesh geometry={g.val} material={mat} position={[cx, top - 0.1, z + 0.08]} castShadow /> : null}
      {cafe ? <mesh geometry={g.val} material={m.cafe} position={[cx, WIN.y1 + 0.02, z + 0.03]} /> : null}
    </group>
  );
};

/** white aluminium mini blinds in the back-wall window, the lower `open` share raised (slats tilted half open) */
export const MiniBlinds: React.FC<{ open?: number; color?: string }> = ({ open = 0.45, color = "#efece4" }) => {
  const ww = WIN.x1 - WIN.x0 - 0.04, cx = (WIN.x0 + WIN.x1) / 2, z = Z0 - 0.02;
  const obj = useMemo(() => {
    const geo = new THREE.BoxGeometry(ww, 0.002, 0.024);
    const mat = std(color, 0.45, 0.1);
    const yTop = WIN.y1 - 0.03, yBot = WIN.y0 + (WIN.y1 - WIN.y0) * open;
    const n = Math.max(2, Math.round((yTop - yBot) / 0.022));
    const mesh = new THREE.InstancedMesh(geo, mat, n + 3);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.55);
    for (let i = 0; i < n; i++) { mx.compose(new THREE.Vector3(cx, yTop - i * ((yTop - yBot) / n), z), q, new THREE.Vector3(1, 1, 1)); mesh.setMatrixAt(i, mx); }
    // stacked raised slats at the bottom of the run + the bottom rail
    for (let k = 0; k < 3; k++) { mx.compose(new THREE.Vector3(cx, yBot - 0.01 - k * 0.004, z), new THREE.Quaternion(), new THREE.Vector3(1, 3, 1)); mesh.setMatrixAt(n + k, mx); }
    mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.computeBoundingSphere();
    return mesh;
  }, [ww, cx, z, open, color]);
  return (
    <group>
      <primitive object={obj} dispose={null} />
      <mesh position={[cx, WIN.y1 - 0.015, z]}><boxGeometry args={[ww + 0.02, 0.03, 0.035]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- lamps
/** table lamp: lathe ceramic base, pleated-look drum shade glowing from inside, warm light (visible source) */
export const TableLamp: React.FC<{ pos: V3; on?: number; base?: string; shade?: string; light?: number; color?: string; h?: number }> = ({ pos, on = 1, base = "#c9b89a", shade = "#f2e3c4", light = 1, color = "#ffb877", h = 0.62 }) => {
  const g = useMemo(() => {
    const prof = [[0, 0], [0.08, 0], [0.085, 0.02], [0.06, 0.05], [0.11, 0.16], [0.1, 0.26], [0.05, 0.31], [0.018, 0.33], [0.012, h * 0.62]].map(([r, y]) => new THREE.Vector2(r, y));
    return { base: new THREE.LatheGeometry(prof, 28), shade: new THREE.CylinderGeometry(0.13, 0.2, 0.24, 28, 1, true), bulb: new THREE.SphereGeometry(0.035, 12, 8) };
  }, [h]);
  const m = useMemo(() => ({
    base: std(base, 0.35), shadeOut: new THREE.MeshStandardMaterial({ color: shade, roughness: 0.9, side: THREE.FrontSide, emissive: color, emissiveIntensity: 0.35 * on }),
    shadeIn: new THREE.MeshStandardMaterial({ color: "#000", emissive: color, emissiveIntensity: 2.6 * on, side: THREE.BackSide, roughness: 1 }),
    bulb: glow("#fff1d6", 6 * on),
  }), [base, shade, color, on]);
  const sy = h * 0.62 + 0.06;
  return (
    <group position={pos}>
      <mesh geometry={g.base} material={m.base} castShadow receiveShadow />
      <mesh geometry={g.shade} material={m.shadeOut} position-y={sy} castShadow />
      <NoInk><mesh geometry={g.shade} material={m.shadeIn} position-y={sy} scale={0.985} /></NoInk>
      {on > 0 ? <NoInk><mesh geometry={g.bulb} material={m.bulb} position-y={sy - 0.03} /></NoInk> : null}
      {on > 0 ? <pointLight position={[0, sy - 0.02, 0]} color={color} intensity={1.6 * light * on} distance={0} decay={1.8} /> : null}
    </group>
  );
};

/** floor lamp: wooden tripod legs, white linen drum shade (2017), warm key light */
export const FloorLamp: React.FC<{ pos: V3; on?: number; light?: number; color?: string; shadeY?: number }> = ({ pos, on = 1, light = 1, color = "#ffc27e", shadeY = 1.55 }) => {
  const g = useMemo(() => ({ leg: new THREE.CylinderGeometry(0.012, 0.016, 1, 10), shade: new THREE.CylinderGeometry(0.22, 0.22, 0.3, 32, 1, true), bulb: new THREE.SphereGeometry(0.04, 12, 8), pole: new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8) }), []);
  const m = useMemo(() => ({
    wood: std("#a87a4e", 0.55), metal: std("#2a2826", 0.35, 0.6),
    shadeOut: new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.92, emissive: color, emissiveIntensity: 0.55 * on }),
    shadeIn: new THREE.MeshStandardMaterial({ color: "#000", emissive: color, emissiveIntensity: 2.4 * on, side: THREE.BackSide, roughness: 1 }),
    bulb: glow("#fff1d6", 6 * on),
  }), [color, on]);
  const hub = shadeY - 0.28;
  return (
    <group position={pos}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4, fx = Math.cos(a) * 0.3, fz = Math.sin(a) * 0.3;
        const top = new THREE.Vector3(fx * 0.12, hub, fz * 0.12), foot = new THREE.Vector3(fx, 0, fz), mid = top.clone().add(foot).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize());
        return <mesh key={i} geometry={g.leg} material={m.wood} position={mid} quaternion={q} scale={[1, top.distanceTo(foot), 1]} castShadow />;
      })}
      <mesh geometry={g.pole} material={m.metal} position-y={hub + 0.12} />
      <mesh geometry={g.shade} material={m.shadeOut} position-y={shadeY} castShadow />
      <NoInk><mesh geometry={g.shade} material={m.shadeIn} position-y={shadeY} scale={0.985} /></NoInk>
      {on > 0 ? <NoInk><mesh geometry={g.bulb} material={m.bulb} position-y={shadeY - 0.04} /></NoInk> : null}
      {on > 0 ? <pointLight position={[0, shadeY - 0.06, 0]} color={color} intensity={2.4 * light * on} distance={0} decay={1.7} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- beanbag
/** a slumped beanbag (soft deformed sphere): flat bottom, a seat dent toward +z, wrinkles */
export function beanbagGeo(r = 0.44, hgt = 0.58, seed = 1) {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const yy = (y * 0.5 + 0.5);                      // 0 bottom .. 1 top
    const bulge = 1 + 0.18 * Math.sin(Math.PI * Math.min(1, yy * 1.6)) - 0.12 * yy;
    x *= r * bulge; z *= r * bulge;
    let Y = yy * hgt;
    if (yy < 0.12) Y = Math.max(0, Y * 0.35);      // flat bottom
    const d = Math.exp(-(((x - 0.0) / r) ** 2 + ((z - r * 0.18) / r) ** 2) * 3.2);
    Y -= 0.2 * d * yy;                               // the seat dent
    Y += 0.012 * Math.sin(x * 23 + seed) * Math.sin(z * 19 + seed * 2) * yy;
    p.setXYZ(i, x, Y, z);
  }
  g.computeVertexNormals();
  return g;
}
export const Beanbag: React.FC<{ pos: V3; rotY?: number; color: string; seed?: number }> = ({ pos, rotY = 0, color, seed = 1 }) => {
  const geo = useMemo(() => beanbagGeo(0.44, 0.6, seed), [seed]);
  const vinyl = useCloth("brown_leather", color, 1.5, 1.5, { normalScale: 0.7, roughnessValue: 0.75 });
  if (!vinyl) return null;
  return <mesh geometry={geo} material={vinyl} position={pos} rotation-y={rotY} castShadow receiveShadow />;
};

// ---------------------------------------------------------------- frames, cans, mugs
/** a framed picture on a wall plane: `rotY` 0 = faces +z; picture material from a texture */
export const Frame: React.FC<{ pos: V3; rotY?: number; w: number; h: number; map: THREE.Texture; frame?: string; mat?: number; depth?: number }> = ({ pos, rotY = 0, w, h, map, frame = "#2a241e", mat = 0.05, depth = 0.025 }) => {
  const m = useMemo(() => ({ f: std(frame, 0.5), p: new THREE.MeshStandardMaterial({ map, roughness: 0.8 }), mat: std("#f7f3ea", 0.9) }), [frame, map]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.f} position-z={depth / 2} castShadow><boxGeometry args={[w + 0.04, h + 0.04, depth]} /></mesh>
      {mat > 0 ? <mesh material={m.mat} position-z={depth + 0.003}><planeGeometry args={[w, h]} /></mesh> : null}
      <mesh material={m.p} position-z={depth + 0.006}><planeGeometry args={[w - mat * 2, h - mat * 2]} /></mesh>
    </group>
  );
};
/** soda can (generic wrap), standing or tipped (`tip` radians about z) */
export const Can: React.FC<{ pos: V3; color?: string; band?: string; rotY?: number; tip?: number }> = ({ pos, color = "#e26a2c", band = "#2e7d4f", rotY = 0, tip = 0 }) => {
  const m = useMemo(() => [new THREE.MeshStandardMaterial({ map: canWrap(color, band), roughness: 0.35, metalness: 0.4 }), std("#c9ccd2", 0.3, 0.9), std("#c9ccd2", 0.3, 0.9)], [color, band]);
  return <mesh position={pos} rotation={[0, rotY, tip]} material={m} castShadow><cylinderGeometry args={[0.033, 0.033, 0.122, 20]} /></mesh>;
};
/** a mug with a handle (2017 stoneware / 2002 diner) */
export const Mug: React.FC<{ pos: V3; color?: string; rotY?: number; tea?: boolean }> = ({ pos, color = "#e9e3d8", rotY = 0, tea = true }) => {
  const g = useMemo(() => ({ body: new THREE.CylinderGeometry(0.043, 0.04, 0.095, 24, 1, true), bottom: new THREE.CircleGeometry(0.04, 24), handle: new THREE.TorusGeometry(0.027, 0.008, 8, 18, Math.PI), tea: new THREE.CircleGeometry(0.04, 24) }), []);
  const m = useMemo(() => ({ c: std(color, 0.35, 0, { side: THREE.DoubleSide }), tea: std("#7a4a26", 0.15) }), [color]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.c} position-y={0.0475} castShadow />
      <mesh geometry={g.bottom} material={m.c} rotation-x={-Math.PI / 2} position-y={0.002} />
      {tea ? <mesh geometry={g.tea} material={m.tea} rotation-x={-Math.PI / 2} position-y={0.075} /> : null}
      <mesh geometry={g.handle} material={m.c} position={[0.045, 0.05, 0]} rotation-z={-Math.PI / 2} castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- fairy lights (warm bulbs on a wire)
/** catenary swags of small warm bulbs from a to b (`n` scallops sagging `sag`), one instanced mesh, a few soft lights */
export const FairySwag: React.FC<{ a: V3; b: V3; n?: number; sag?: number; spacing?: number; light?: number; lights?: number; color?: string; bulb?: number; seed?: number }> =
  ({ a, b, n = 4, sag = 0.14, spacing = 0.1, light = 0.5, lights = 2, color = "#ffc46b", bulb = 0.011, seed = 1 }) => {
    const data = useMemo(() => {
      const pts: THREE.Vector3[] = [];
      const N = 200;
      for (let i = 0; i <= N; i++) {
        const u = i / N, s = (u * n) % 1;
        pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * s * (1 - s), a[2] + (b[2] - a[2]) * u));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const L = curve.getLength(), nb = Math.max(2, Math.floor(L / spacing));
      const bulbs = Array.from({ length: nb + 1 }, (_, i) => curve.getPointAt(i / nb).add(new THREE.Vector3(0, -0.012, 0.004)));
      return { wire: new THREE.TubeGeometry(curve, 400, 0.0018, 4, false), bulbs, curve };
    }, [JSON.stringify(a), JSON.stringify(b), n, sag, spacing]); // eslint-disable-line react-hooks/exhaustive-deps
    const m = useMemo(() => ({ wire: std("#3a3a2e", 0.7), bulb: new THREE.MeshStandardMaterial({ color: "#ffe9c0", emissive: color, emissiveIntensity: 6, roughness: 0.4 }) }), [color]);
    // ONE instanced mesh; matrices + layer set when created (never in an effect)
    const bulbs = useMemo(() => {
      const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(bulb, 8, 6), m.bulb, data.bulbs.length);
      const mx = new THREE.Matrix4();
      data.bulbs.forEach((p, i) => { const s = 0.85 + 0.3 * (((Math.sin(i * 12.9898 + seed) * 43758.5) % 1) + 1) % 1; mx.makeScale(s, s * 1.25, s).setPosition(p); mesh.setMatrixAt(i, mx); });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.layers.set(NOINK);
      return mesh;
    }, [data, m, bulb, seed]);
    return (
      <group>
        <mesh geometry={data.wire} material={m.wire} layers={NOINK_L} />
        <primitive object={bulbs} dispose={null} />
        {light > 0 ? Array.from({ length: lights }, (_, i) => {
          const p = data.curve.getPointAt((i + 0.5) / lights);
          return <pointLight key={i} color={color} intensity={light} distance={2.2} decay={2} position={[p.x, p.y - 0.08, p.z + 0.2]} />;
        }) : null}
      </group>
    );
  };

/** soft rounded cushion box (seat / back cushions) */
export const cushionGeo = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, r);
