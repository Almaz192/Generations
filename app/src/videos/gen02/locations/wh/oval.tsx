// Oval Office shell and furniture: elliptical walls (plaster, wainscot, chair rail, crown, baseboard), wood floor, a
// ceiling with a plaster medallion, three tall windows behind the desk (bright painted views, frames, a valance and
// outer drapes), two panelled doors, two bookcase niches, the fireplace with a landscape painting, two sofas around a
// coffee table, two armchairs, a generic carved partners' desk (no seal on it) and a leather desk chair.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { Build, lathe, std, glow, instanced, mtx, rng, hash, NOINK_L, V3 } from "./kit";
import { rugTex, RugColors, paintingTex, ovalDoorTex, wainscotTex, windowViewTex, spineTex } from "./paper";

// ---------------------------------------------------------------- geometry of the oval
export const OV = { A: 5.45, B: 4.4, H: 5.4 };
/** point on the wall ellipse at angle phi (0 = +z fireplace / north, PI = -z desk windows / south, PI/2 = +x east) */
export const ovalAt = (phi: number, inset = 0): { p: V3; yaw: number } => {
  const A = OV.A - inset, B = OV.B - inset, x = A * Math.sin(phi), z = B * Math.cos(phi);
  const nx = -x / (OV.A * OV.A), nz = -z / (OV.B * OV.B), l = Math.hypot(nx, nz);
  return { p: [x, 0, z], yaw: Math.atan2(nx / l, nz / l) };
};
/** a vertical band of the elliptical wall, facing in (u = arc length / tile) */
function band(inset: number, y0: number, y1: number, tile: number, n = 160) {
  const A = OV.A - inset, B = OV.B - inset, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let s = 0, px = 0, pz = B;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, x = A * Math.sin(a), z = B * Math.cos(a);
    if (i) s += Math.hypot(x - px, z - pz);
    px = x; pz = z;
    const nx = -x / (A * A), nz = -z / (B * B), l = Math.hypot(nx, nz);
    for (const y of [y0, y1]) { pos.push(x, y, z); nor.push(nx / l, 0, nz / l); uv.push(s / tile, y / tile); }
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** a horizontal elliptical ledge between two insets at height y (normal up or down) */
function ledge(i0: number, i1: number, y: number, up = true, n = 160) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    for (const ins of [i0, i1]) pos.push((OV.A - ins) * Math.sin(a), y, (OV.B - ins) * Math.cos(a));
    if (i < n) { const k = i * 2; if (up) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- era palettes
export type OvalStyle = {
  wall: string; trim: string; wainscot: [string, string]; drape: string; sofa: string; chair: string; pillow: string;
  wood: [number, number, number]; leather: string; rug: RugColors; rugKey: string;
  view: [string, string]; viewGround: string; viewGlow: number; floor: [number, number, number];
};

// ---------------------------------------------------------------- windows, drapes
export const WINDOW_PHI = [Math.PI - 0.45, Math.PI, Math.PI + 0.45];
const DesksideWindows: React.FC<{ st: OvalStyle; velvet: THREE.Material | null }> = ({ st, velvet }) => {
  const m = useMemo(() => {
    const view = windowViewTex(st.rugKey, st.view, st.viewGround);
    return {
      view: new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(st.viewGlow, st.viewGlow, st.viewGlow), fog: false }),
      frame: std(st.trim, 0.5),
    };
  }, [st]);
  const drape = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.62, 4.9, 24, 8), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), u = (x + 0.31) / 0.62, gather = 1 - 0.35 * Math.exp(-(((y + 0.9) / 0.5) ** 2)); P.setXYZ(i, x * gather, y, 0.06 * Math.sin(u * Math.PI * 7) * gather); }
    g.computeVertexNormals();
    return g;
  }, []);
  const W = 1.25, y0 = 0.95, y1 = 4.5;
  return (
    <group>
      {WINDOW_PHI.map((phi, i) => {
        const { p, yaw } = ovalAt(phi, 0.06);
        return (
          <group key={i} position={p} rotation-y={yaw}>
            <mesh material={m.view} position={[0, (y0 + y1) / 2, 0.01]} layers={NOINK_L}><planeGeometry args={[W, y1 - y0]} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} material={m.frame} position={[s * (W / 2 + 0.07), (y0 + y1) / 2, 0.05]} castShadow><boxGeometry args={[0.16, y1 - y0 + 0.2, 0.12]} /></mesh>)}
            <mesh material={m.frame} position={[0, y1 + 0.1, 0.06]} castShadow><boxGeometry args={[W + 0.4, 0.22, 0.16]} /></mesh>
            <mesh material={m.frame} position={[0, y1 + 0.3, 0.1]} castShadow><boxGeometry args={[W + 0.6, 0.12, 0.26]} /></mesh>
            <mesh material={m.frame} position={[0, y0 - 0.04, 0.1]} castShadow><boxGeometry args={[W + 0.3, 0.08, 0.24]} /></mesh>
          </group>
        );
      })}
      {velvet ? [WINDOW_PHI[0] - 0.17, WINDOW_PHI[2] + 0.17].map((phi, i) => {
        const { p, yaw } = ovalAt(phi, 0.3);
        return <mesh key={i} geometry={drape} material={velvet} position={[p[0], 2.45, p[2]]} rotation-y={yaw} castShadow receiveShadow />;
      }) : null}
      {velvet ? (() => {
        const { p, yaw } = ovalAt(Math.PI, 0.32);
        return <mesh material={velvet} position={[p[0], 4.95, p[2] + 0.05]} rotation-y={yaw} castShadow><boxGeometry args={[5.9, 0.5, 0.18]} /></mesh>;
      })() : null}
    </group>
  );
};

// ---------------------------------------------------------------- doors, niches, fireplace, paintings
const WallPieces: React.FC<{ st: OvalStyle; wood: THREE.Material | null; marble: THREE.Material | null }> = ({ st, wood, marble }) => {
  const m = useMemo(() => ({
    door: new THREE.MeshStandardMaterial({ map: ovalDoorTex(st.trim), roughness: 0.5 }),
    trim: std(st.trim, 0.5),
    painting: new THREE.MeshStandardMaterial({ map: paintingTex(st.rugKey, st.view[0]), roughness: 0.6 }),
    gold: std("#c9a24c", 0.35, 0.9),
    fire: std("#1a1210", 0.9),
    spines: new THREE.MeshStandardMaterial({ map: spineTex(), roughness: 0.8 }),
    shelf: std(st.trim, 0.55),
  }), [st]);
  const books = useMemo(() => {
    const out: THREE.Object3D[] = [];
    const ms: THREE.Matrix4[] = [], cs: THREE.Color[] = [], r = rng(4), COL = ["#7a2a24", "#2a4a6a", "#3a5a3a", "#8a6a3a", "#5a2a4a", "#c9b48a", "#2a2a2a"];
    for (const side of [-1, 1]) {
      const { p, yaw } = ovalAt(side * 1.22, 0.26);
      const right: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
      for (const y of [1.0, 1.55, 2.1, 2.65]) {
        let u = -0.55;
        while (u < 0.52) {
          const w = 0.04 + r() * 0.05, h = 0.34 + r() * 0.12;
          ms.push(mtx([p[0] + right[0] * u, y + h / 2, p[2] + right[2] * u], [0, yaw, (r() < 0.08 ? 0.25 : 0)], [w, h, 0.22]));
          cs.push(new THREE.Color(COL[Math.floor(r() * COL.length)]));
          u += w + 0.004;
        }
      }
    }
    out.push(instanced(new THREE.BoxGeometry(1, 1, 1), m.spines, ms, cs, { cast: false }));
    return out;
  }, [m]);
  return (
    <group>
      {/* doors */}
      {[-0.82, 0.82].map((phi) => {
        const { p, yaw } = ovalAt(phi, 0.05);
        return (
          <group key={phi} position={p} rotation-y={yaw}>
            <mesh material={m.door} position={[0, 1.4, 0.02]}><planeGeometry args={[1.2, 2.8]} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} material={m.trim} position={[s * 0.7, 1.45, 0.05]} castShadow><boxGeometry args={[0.18, 2.9, 0.1]} /></mesh>)}
            <mesh material={m.trim} position={[0, 2.95, 0.07]} castShadow><boxGeometry args={[1.7, 0.2, 0.16]} /></mesh>
            <mesh material={m.trim} position={[0, 3.12, 0.1]} castShadow><boxGeometry args={[1.85, 0.1, 0.24]} /></mesh>
          </group>
        );
      })}
      {/* bookcase niches */}
      {[-1.22, 1.22].map((phi) => {
        const { p, yaw } = ovalAt(phi, 0.05);
        return (
          <group key={phi} position={p} rotation-y={yaw}>
            <mesh material={m.shelf} position={[0, 1.85, 0.03]} receiveShadow><boxGeometry args={[1.3, 3.0, 0.06]} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} material={m.trim} position={[s * 0.68, 1.85, 0.17]} castShadow><boxGeometry args={[0.12, 3.1, 0.34]} /></mesh>)}
            {[0.98, 1.53, 2.08, 2.63, 3.25].map((y) => <mesh key={y} material={m.shelf} position={[0, y, 0.17]} castShadow receiveShadow><boxGeometry args={[1.24, 0.04, 0.3]} /></mesh>)}
            <mesh material={m.trim} position={[0, 0.48, 0.2]} castShadow><boxGeometry args={[1.4, 0.96, 0.4]} /></mesh>
            <mesh material={m.trim} position={[0, 3.45, 0.18]} castShadow><boxGeometry args={[1.5, 0.16, 0.36]} /></mesh>
          </group>
        );
      })}
      {books.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {/* fireplace + painting above (north) */}
      {(() => {
        const { p, yaw } = ovalAt(0, 0.05);
        const mm = marble ?? m.trim;
        return (
          <group position={p} rotation-y={yaw}>
            <mesh material={mm} position={[0, 0.62, 0.18]} castShadow receiveShadow><boxGeometry args={[1.9, 1.24, 0.36]} /></mesh>
            <mesh material={m.fire} position={[0, 0.48, 0.365]}><planeGeometry args={[0.95, 0.85]} /></mesh>
            <mesh material={mm} position={[0, 1.3, 0.24]} castShadow><boxGeometry args={[2.15, 0.1, 0.5]} /></mesh>
            <mesh material={m.gold} position={[0, 2.45, 0.05]} castShadow><boxGeometry args={[1.62, 1.22, 0.06]} /></mesh>
            <mesh material={m.painting} position={[0, 2.45, 0.085]}><planeGeometry args={[1.45, 1.05]} /></mesh>
          </group>
        );
      })()}
      {/* west wall painting (the east wall is for the map) */}
      {(() => {
        const { p, yaw } = ovalAt(-1.77, 0.05);
        return (
          <group position={p} rotation-y={yaw}>
            <mesh material={m.gold} position={[0, 2.2, 0.04]} castShadow><boxGeometry args={[1.3, 1.0, 0.06]} /></mesh>
            <mesh material={m.painting} position={[0, 2.2, 0.075]}><planeGeometry args={[1.14, 0.84]} /></mesh>
          </group>
        );
      })()}
    </group>
  );
};

// ---------------------------------------------------------------- desk, chair, sofas, tables
function buildDesk() {
  const b = new Build();
  const W = 1.95, D = 1.15, H = 0.78;
  for (const s of [-1, 1]) {
    b.box("wood", 0.62, H - 0.1, D - 0.1, [s * (W / 2 - 0.36), (H - 0.1) / 2 + 0.04, 0]);
    b.box("wood", 0.66, 0.06, D - 0.04, [s * (W / 2 - 0.36), 0.03, 0]);
    for (const y of [0.24, 0.52]) b.box("wood", 0.48, 0.22, 0.03, [s * (W / 2 - 0.36), y, D / 2 - 0.03]);
    for (const y of [0.24, 0.52]) b.box("brass", 0.08, 0.025, 0.03, [s * (W / 2 - 0.36), y, D / 2 - 0.01]);
    for (const z of [-0.25, 0.25]) b.box("wood", 0.03, 0.5, 0.36, [s * (W / 2 - 0.05), 0.38, z]);
  }
  b.box("wood", W - 1.4, H - 0.32, 0.06, [0, (H - 0.32) / 2 + 0.24, D / 2 - 0.08]);
  b.box("wood", W - 1.5, 0.12, 0.1, [0, 0.06, D / 2 - 0.08]);
  b.add("wood", new THREE.TorusGeometry(0.13, 0.025, 6, 24).scale(1.3, 1, 1), [0, 0.5, D / 2 - 0.035]);
  b.box("wood", W - 1.52, 0.3, 0.03, [0, 0.5, D / 2 - 0.05]);
  b.box("wood", W - 1.4, 0.12, D - 0.1, [0, H - 0.1, 0]);
  b.box("wood", W + 0.06, 0.05, D + 0.06, [0, H - 0.015, 0]);
  b.box("wood", W - 0.02, 0.04, D - 0.02, [0, H - 0.06, 0]);
  b.box("leather", W - 0.3, 0.004, D - 0.3, [0, H + 0.012, 0]);
  return b.done();
}
export const Desk: React.FC<{ pos: V3; wood: THREE.Material; leather: string; rotY?: number }> = ({ pos, wood, leather, rotY = 0 }) => {
  const geo = useMemo(buildDesk, []);
  const m = useMemo(() => ({ leather: std(leather, 0.55), brass: std("#c9a24c", 0.3, 1) }), [leather]);
  const mats: Record<string, THREE.Material> = { wood, leather: m.leather, brass: m.brass };
  return <group position={pos} rotation-y={rotY}>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow receiveShadow />)}</group>;
};
export const DeskChair: React.FC<{ pos: V3; rotY?: number; leather: THREE.Material | null; color: string }> = ({ pos, rotY = 0, leather, color }) => {
  const g = useMemo(() => ({ seat: new RoundedBoxGeometry(0.62, 0.14, 0.58, 3, 0.05), back: new RoundedBoxGeometry(0.6, 0.86, 0.14, 3, 0.06), arm: new RoundedBoxGeometry(0.08, 0.06, 0.48, 2, 0.02), post: new THREE.CylinderGeometry(0.035, 0.035, 0.36, 10), star: new THREE.BoxGeometry(0.62, 0.04, 0.05) }), []);
  const m = useMemo(() => ({ hide: leather ?? std(color, 0.5), metal: std("#2a2a2c", 0.35, 0.7) }), [leather, color]);
  return (
    <group position={pos} rotation-y={rotY}>
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={g.star} material={m.metal} position-y={0.06} rotation-y={(i * Math.PI * 2) / 5} />)}
      <mesh geometry={g.post} material={m.metal} position-y={0.26} />
      <mesh geometry={g.seat} material={m.hide} position-y={0.5} castShadow />
      <mesh geometry={g.back} material={m.hide} position={[0, 0.98, -0.25]} rotation-x={-0.1} castShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.arm} material={m.hide} position={[s * 0.32, 0.72, -0.02]} castShadow />)}
    </group>
  );
};
export const Sofa: React.FC<{ pos: V3; rotY: number; fabric: THREE.Material; pillow: string }> = ({ pos, rotY, fabric, pillow }) => {
  const g = useMemo(() => ({ base: new RoundedBoxGeometry(2.2, 0.42, 0.9, 3, 0.06), cush: new RoundedBoxGeometry(0.98, 0.16, 0.74, 3, 0.07), back: new RoundedBoxGeometry(2.2, 0.55, 0.22, 3, 0.08), arm: new RoundedBoxGeometry(0.2, 0.32, 0.9, 3, 0.08), leg: new THREE.CylinderGeometry(0.03, 0.025, 0.1, 8), pil: new RoundedBoxGeometry(0.42, 0.4, 0.12, 3, 0.08) }), []);
  const pm = useMemo(() => std(pillow, 0.85), [pillow]);
  const dark = useMemo(() => std("#3a2618", 0.5), []);
  return (
    <group position={pos} rotation-y={rotY}>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => <mesh key={i} geometry={g.leg} material={dark} position={[a * 1.0, 0.05, b * 0.38]} />)}
      <mesh geometry={g.base} material={fabric} position-y={0.31} castShadow receiveShadow />
      {[-0.5, 0.5].map((x) => <mesh key={x} geometry={g.cush} material={fabric} position={[x, 0.6, 0.06]} castShadow receiveShadow />)}
      <mesh geometry={g.back} material={fabric} position={[0, 0.78, -0.36]} rotation-x={-0.08} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.arm} material={fabric} position={[s * 1.1, 0.67, 0]} castShadow receiveShadow />)}
      {[-1, 1].map((s) => <mesh key={s} geometry={g.pil} material={pm} position={[s * 0.75, 0.86, -0.18]} rotation={[-0.25, s * 0.25, s * 0.1]} castShadow />)}
    </group>
  );
};
const Armchair: React.FC<{ pos: V3; rotY: number; fabric: THREE.Material }> = ({ pos, rotY, fabric }) => {
  const g = useMemo(() => ({ base: new RoundedBoxGeometry(0.85, 0.44, 0.82, 3, 0.06), back: new RoundedBoxGeometry(0.85, 0.62, 0.18, 3, 0.07), arm: new RoundedBoxGeometry(0.16, 0.28, 0.8, 3, 0.06) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={fabric} position-y={0.3} castShadow receiveShadow />
      <mesh geometry={g.back} material={fabric} position={[0, 0.78, -0.33]} castShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.arm} material={fabric} position={[s * 0.42, 0.62, 0]} castShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- the shell
export const OvalShell: React.FC<{ st: OvalStyle; deskPos: V3; chair: V3 | null; neon?: string | null }> = ({ st, deskPos, chair, neon }) => {
  const plaster = usePBR({ albedo: "textures/painted_plaster_wall/color.jpg", normal: "textures/painted_plaster_wall/normal_gl.jpg", arm: "textures/painted_plaster_wall/arm.jpg", normalScale: 0.5, metalness: 0 });
  const floorM = usePBR({ albedo: "textures/wood_floor/color.jpg", normal: "textures/wood_floor/normal_gl.jpg", arm: "textures/wood_floor/arm.jpg", repeat: [6, 5], metalness: 0 });
  const wood = usePBR({ albedo: "textures/dark_wood/color.jpg", normal: "textures/dark_wood/normal_gl.jpg", arm: "textures/dark_wood/arm.jpg", repeat: [1, 1], metalness: 0 });
  const velvet = usePBR({ albedo: "textures/velour_velvet/color.jpg", normal: "textures/velour_velvet/normal_gl.jpg", arm: "textures/velour_velvet/arm.jpg", repeat: [2, 4], metalness: 0, color: st.drape });
  const fabricB = usePBR({ albedo: "textures/waffle_pique_cotton/color.jpg", normal: "textures/waffle_pique_cotton/normal_gl.jpg", arm: "textures/waffle_pique_cotton/arm.jpg", repeat: [3, 3], metalness: 0, color: st.sofa });
  const leather = usePBR({ albedo: "textures/brown_leather/color.jpg", normal: "textures/brown_leather/normal_gl.jpg", arm: "textures/brown_leather/arm.jpg", repeat: [2, 2], metalness: 0, color: st.chair });
  const marble = usePBR({ albedo: "textures/marble012/color.jpg", normal: "textures/marble012/normal_gl.jpg", roughness: "textures/marble012/roughness.jpg", repeat: [1, 1], roughnessValue: 0.5 });
  useMemo(() => { plaster?.color.set(st.wall).multiplyScalar(1.55); }, [plaster, st.wall]);
  useMemo(() => { floorM?.color.setRGB(...st.floor); }, [floorM, st.floor.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useMemo(() => { wood?.color.setRGB(...st.wood); }, [wood, st.wood.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const geo = useMemo(() => ({
    wall: band(0, 0, OV.H, 2.0),
    wains: band(0.03, 0.12, 0.92, 1.2),
    base: band(0.05, 0, 0.16, 1), baseTop: ledge(0, 0.05, 0.16),
    rail: band(0.07, 0.92, 1.0, 1), railTop: ledge(0, 0.07, 1.0), railBot: ledge(0, 0.07, 0.92, false),
    crown: band(0.14, OV.H - 0.36, OV.H - 0.12, 1), crownBot: ledge(0, 0.14, OV.H - 0.36, false), crown2: band(0.24, OV.H - 0.12, OV.H, 1), crown2Bot: ledge(0, 0.24, OV.H - 0.12, false),
    floor: new THREE.PlaneGeometry(OV.A * 2 + 0.4, OV.B * 2 + 0.4).rotateX(-Math.PI / 2),
    ceil: new THREE.PlaneGeometry(OV.A * 2 + 0.4, OV.B * 2 + 0.4).rotateX(Math.PI / 2),
    rug: new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
    medal: lathe([[0, 0], [0.9, 0], [0.95, -0.04], [0.7, -0.08], [0.5, -0.06], [0.2, -0.12], [0, -0.12]], 48),
  }), []);
  const m = useMemo(() => {
    const wt = wainscotTex(st.wainscot[0], st.wainscot[1]).clone(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.needsUpdate = true;
    return {
      trim: std(st.trim, 0.5), wains: new THREE.MeshStandardMaterial({ map: wt, roughness: 0.55 }),
      rug: new THREE.MeshStandardMaterial({ map: rugTex(st.rug, st.rugKey), roughness: 0.95 }),
      ceil: std(st.trim, 0.8),
      table: std("#5a3a22", 0.35),
      neon: neon ? glow(neon, 4.5) : null,
    };
  }, [st, neon]);
  const neonGeo = useMemo(() => {
    if (!neon) return null;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2; pts.push(new THREE.Vector3((OV.A - 0.3) * Math.sin(a), OV.H - 0.42, (OV.B - 0.3) * Math.cos(a))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, 0.03, 6, true);
  }, [neon]);
  if (!plaster || !floorM || !wood || !velvet || !fabricB || !leather || !marble) return null;
  return (
    <group>
      <mesh geometry={geo.wall} material={plaster} receiveShadow />
      <mesh geometry={geo.wains} material={m.wains} receiveShadow />
      {(["base", "baseTop", "rail", "railTop", "railBot", "crown", "crownBot", "crown2", "crown2Bot"] as const).map((k) => <mesh key={k} geometry={geo[k]} material={m.trim} receiveShadow />)}
      <mesh geometry={geo.floor} material={floorM} receiveShadow />
      <mesh geometry={geo.ceil} material={m.ceil} position-y={OV.H} />
      <mesh geometry={geo.medal} material={m.trim} position-y={OV.H} />
      <mesh geometry={geo.rug} material={m.rug} position-y={0.012} scale={[4.35, 1, 3.48]} receiveShadow />
      {neonGeo && m.neon ? <mesh geometry={neonGeo} material={m.neon} layers={NOINK_L} /> : null}
      <DesksideWindows st={st} velvet={velvet} />
      <WallPieces st={st} wood={wood} marble={marble} />
      <Desk pos={deskPos} wood={wood} leather={st.leather} />
      {chair ? <DeskChair pos={chair} rotY={-0.55} leather={leather} color={st.chair} /> : null}
      {[-1, 1].map((s) => <Sofa key={s} pos={[s * 1.55, 0, 2.45]} rotY={-s * Math.PI / 2} fabric={fabricB} pillow={st.pillow} />)}
      <mesh material={wood} position={[0, 0.42, 2.6]} castShadow receiveShadow><boxGeometry args={[0.75, 0.06, 1.2]} /></mesh>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => <mesh key={i} material={wood} position={[a * 0.32, 0.2, 2.6 + b * 0.54]} castShadow><boxGeometry args={[0.05, 0.4, 0.05]} /></mesh>)}
      {[-1, 1].map((s) => <Armchair key={s} pos={[s * 2.3, 0, 3.0]} rotY={Math.PI + s * 0.6} fabric={fabricB} />)}
    </group>
  );
};

export { hash };
