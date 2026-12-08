// Video 03 screens: small stand-in backdrops for the screen-insert tests (Gen03Screens). In the edit the inserts sit in
// the real rooms / street of the location agents; these only give the macros something believable to blur:
//   <Carpet02/>   2002 living-room floor: beige berber carpet (teddy fleece texture), a beanbag, a CRT TV glow far back
//   <Sofa17/>     2017 living room: laminate floor, rug, coffee table with a mug of tea, sofa, floor lamp (warm source)
//   <Party17/>    2017 backyard at night: lawn, fence, string lights (warm bulbs + light), dark sky
//   <Lawn26/>     2026 front lawn at sunset: grass, siding wall, porch light, a hedge
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import type { PBRSet } from "../../../../engine/assets";
import { NOINK_L, V3 } from "./common";

const T = (name: string, rx: number, ry: number, extra: Partial<PBRSet> = {}): PBRSet => ({
  albedo: `textures/${name}/color.jpg`, normal: `textures/${name}/normal_gl.jpg`, arm: `textures/${name}/arm.jpg`, repeat: [rx, ry], ...extra,
});
const std = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const glow = (color: string, i: number) => new THREE.MeshStandardMaterial({ color: "#000000", emissive: color, emissiveIntensity: i, roughness: 1 });

// ---------------------------------------------------------------- 2002 carpet + beanbag + CRT glow
export const Carpet02: React.FC<{ tv?: boolean; flick?: number }> = ({ tv = true, flick = 1 }) => {
  const carpet = usePBR(T("curly_teddy_natural", 44, 44, { color: "#a49c8c", normalScale: 0.35, roughnessValue: 1, metalness: 0 }));
  const bag = usePBR(T("velour_velvet", 3, 3, { color: "#3a4f9a", metalness: 0 }));
  const wall = usePBR(T("painted_plaster_wall", 3, 1.5, { color: "#d9c7a4" }));
  const g = useMemo(() => ({
    floor: (() => { const p = new THREE.PlaneGeometry(8, 8); p.rotateX(-Math.PI / 2); return p; })(),
    bag: (() => { const s = new THREE.SphereGeometry(0.42, 40, 24); s.scale(1, 0.62, 1); s.translate(0, 0.26, 0); return s; })(),
    wall: new THREE.PlaneGeometry(8, 2.6),
    tv: new RoundedBoxGeometry(0.72, 0.56, 0.5, 3, 0.04),
    tvScreen: new THREE.PlaneGeometry(0.56, 0.42),
    stand: new THREE.BoxGeometry(1.1, 0.5, 0.45),
  }), []);
  const m = useMemo(() => ({ tv: std("#2a2a2e", 0.45, 0.1), stand: std("#5a3f2a", 0.7), screen: glow("#7fa6ff", 2.4) }), []);
  m.screen.emissiveIntensity = 2.4 * flick;
  if (!carpet || !bag || !wall) return null;
  // matte pile: no glossy glints from the TV light at grazing angles (set while rendering, before the first draw)
  if (carpet.roughnessMap) { carpet.roughnessMap = null; carpet.metalnessMap = null; carpet.roughness = 1; carpet.metalness = 0; carpet.needsUpdate = true; }
  return (
    <group>
      <mesh geometry={g.floor} material={carpet} receiveShadow />
      <mesh geometry={g.wall} material={wall} position={[0, 1.3, -3.2]} receiveShadow />
      <mesh geometry={g.bag} material={bag} position={[-0.55, 0, -1.7]} castShadow receiveShadow />
      {tv ? (
        <group position={[0.95, 0, -2.75]} rotation-y={-0.35}>
          <mesh geometry={g.stand} material={m.stand} position-y={0.25} castShadow receiveShadow />
          <mesh geometry={g.tv} material={m.tv} position-y={0.78} castShadow />
          <mesh geometry={g.tvScreen} material={m.screen} position={[0, 0.8, 0.252]} layers={NOINK_L} />
          <pointLight color="#9fb8ff" intensity={1.6 * flick} distance={6} decay={2} position={[0, 0.85, 0.7]} />
        </group>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- 2017 living room corner
export const Sofa17: React.FC<{ lamp?: V3 }> = ({ lamp = [-1.1, 0, -1.6] }) => {
  const floor = usePBR(T("laminate_floor_02", 4, 4, { color: "#c9a27a" }));
  const rug = usePBR(T("waffle_pique_cotton", 5, 4, { color: "#9fb2b8" }));
  const sofa = usePBR(T("velour_velvet", 3, 2, { color: "#7b6a8f" }));
  const wall = usePBR(T("plastered_wall_04", 3, 1.5, { color: "#e9dcc6" }));
  const g = useMemo(() => ({
    floor: (() => { const p = new THREE.PlaneGeometry(8, 8); p.rotateX(-Math.PI / 2); return p; })(),
    rug: (() => { const p = new THREE.PlaneGeometry(2.4, 1.7); p.rotateX(-Math.PI / 2); return p; })(),
    wall: new THREE.PlaneGeometry(8, 2.7),
    seat: new RoundedBoxGeometry(2.2, 0.42, 0.9, 3, 0.08),
    backr: new RoundedBoxGeometry(2.2, 0.5, 0.24, 3, 0.08),
    arm: new RoundedBoxGeometry(0.22, 0.6, 0.9, 3, 0.08),
    table: new RoundedBoxGeometry(1.1, 0.05, 0.6, 2, 0.015),
    leg: new THREE.BoxGeometry(0.04, 0.4, 0.04),
    mug: new THREE.CylinderGeometry(0.042, 0.038, 0.095, 24, 1, true),
    mugBottom: new THREE.CircleGeometry(0.038, 24),
    tea: new THREE.CircleGeometry(0.039, 24),
    handle: new THREE.TorusGeometry(0.026, 0.007, 8, 16, Math.PI * 1.1),
    pole: new THREE.CylinderGeometry(0.012, 0.012, 1.45, 10),
    base: new THREE.CylinderGeometry(0.16, 0.18, 0.03, 24),
    shade: new THREE.CylinderGeometry(0.17, 0.22, 0.3, 28, 1, true),
    tvBox: new THREE.BoxGeometry(1.3, 0.76, 0.05),
  }), []);
  const m = useMemo(() => ({ wood: std("#6b4a33", 0.55), mug: std("#f1ece2", 0.35), tea: std("#7a4a22", 0.2), metal: std("#2b2b2e", 0.4, 0.6), shade: new THREE.MeshStandardMaterial({ color: "#fff0d2", emissive: "#ffcc85", emissiveIntensity: 2.6, roughness: 0.9, side: THREE.DoubleSide }), tv: std("#0d0d10", 0.2) }), []);
  if (!floor || !rug || !sofa || !wall) return null;
  return (
    <group>
      <mesh geometry={g.floor} material={floor} receiveShadow />
      <mesh geometry={g.rug} material={rug} position={[0, 0.004, -0.4]} receiveShadow />
      <mesh geometry={g.wall} material={wall} position={[0, 1.35, -2.4]} receiveShadow />
      <mesh geometry={g.wall} material={wall} position={[0, 1.35, 1.75]} rotation-y={Math.PI} receiveShadow />
      <mesh geometry={g.tvBox} material={m.tv} position={[0.6, 1.2, -2.36]} />
      {/* sofa (the viewer sits on it: we see its arm at the edge) */}
      <group position={[0.2, 0, 0.75]}>
        <mesh geometry={g.seat} material={sofa} position-y={0.21} castShadow receiveShadow />
        <mesh geometry={g.backr} material={sofa} position={[0, 0.62, 0.36]} castShadow receiveShadow />
        <mesh geometry={g.arm} material={sofa} position={[-1.2, 0.3, 0]} castShadow receiveShadow />
        <mesh geometry={g.arm} material={sofa} position={[1.2, 0.3, 0]} castShadow receiveShadow />
      </group>
      {/* coffee table + tea */}
      <group position={[0.15, 0, -0.45]}>
        <mesh geometry={g.table} material={m.wood} position-y={0.42} castShadow receiveShadow />
        {[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={m.wood} position={[x, 0.2, z]} castShadow />)}
        <group position={[-0.2, 0.445 + 0.0475, 0.05]}>
          <mesh geometry={g.mug} material={m.mug} castShadow />
          <mesh geometry={g.mugBottom} material={m.mug} rotation-x={Math.PI / 2} position-y={-0.047} />
          <mesh geometry={g.tea} material={m.tea} rotation-x={-Math.PI / 2} position-y={0.03} />
          <mesh geometry={g.handle} material={m.mug} position={[0.045, 0, 0]} rotation-z={-Math.PI * 0.55} castShadow />
        </group>
      </group>
      {/* floor lamp */}
      <group position={lamp}>
        <mesh geometry={g.base} material={m.metal} position-y={0.015} castShadow />
        <mesh geometry={g.pole} material={m.metal} position-y={0.74} castShadow />
        <mesh geometry={g.shade} material={m.shade} position-y={1.5} layers={NOINK_L} />
        <pointLight color="#ffc98a" intensity={2.2} distance={7} decay={2} position={[0, 1.45, 0]} castShadow={false} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- 2017 backyard party at night
export const Party17: React.FC<{ t: number }> = ({ t }) => {
  const grass = usePBR({ albedo: "textures/grass004/color.jpg", normal: "textures/grass004/normal_gl.jpg", roughness: "textures/grass004/roughness.jpg", repeat: [10, 10], color: "#55704a" });
  const fence = usePBR({ albedo: "textures/woodsiding008/color.jpg", normal: "textures/woodsiding008/normal_gl.jpg", roughness: "textures/woodsiding008/roughness.jpg", repeat: [6, 1], color: "#7a6a5a" });
  const g = useMemo(() => {
    const floor = new THREE.PlaneGeometry(14, 14); floor.rotateX(-Math.PI / 2);
    const bulbs: V3[] = [];
    const lines: [V3, V3, number][] = [[[-3, 2.5, -1.5], [3, 2.6, -2.6], 0.5], [[-3, 2.4, -3.2], [3.2, 2.5, -1.2], 0.45], [[-2.5, 2.6, 0.6], [2.8, 2.4, -0.4], 0.4]];
    const wires: THREE.Vector3[][] = [];
    for (const [a, b, sag] of lines) {
      const W: THREE.Vector3[] = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30, p = new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u); W.push(p); if (i % 2 === 1) bulbs.push([p.x, p.y - 0.06, p.z]); }
      wires.push(W);
    }
    return { floor, bulbs, wire: wires.map((W) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(W), 60, 0.004, 5, false)), bulb: new THREE.SphereGeometry(0.035, 12, 8), fence: new THREE.PlaneGeometry(14, 1.8) };
  }, []);
  const m = useMemo(() => ({ wire: std("#151515", 0.6), bulbA: glow("#ffd27a", 6), bulbB: glow("#ffb35c", 6) }), []);
  const tw = 0.85 + 0.15 * Math.sin(t * 0.3);
  m.bulbA.emissiveIntensity = 6 * tw; m.bulbB.emissiveIntensity = 6 * (1.85 - tw);
  if (!grass || !fence) return null;
  return (
    <group>
      <mesh geometry={g.floor} material={grass} receiveShadow />
      <mesh geometry={g.fence} material={fence} position={[0, 0.9, -4.5]} receiveShadow />
      {g.wire.map((w, i) => <mesh key={i} geometry={w} material={m.wire} />)}
      {g.bulbs.map((p, i) => <mesh key={i} geometry={g.bulb} material={i % 3 ? m.bulbA : m.bulbB} position={p} layers={NOINK_L} />)}
      {[[-1.5, 2.2, -2], [1.5, 2.2, -2], [0, 2.3, 0]].map((p, i) => <pointLight key={i} color="#ffc27a" intensity={2.4} distance={6} decay={2} position={p as V3} />)}
    </group>
  );
};

// ---------------------------------------------------------------- 2026 front lawn at sunset
export const Lawn26: React.FC = () => {
  const grass = usePBR({ albedo: "textures/grass004/color.jpg", normal: "textures/grass004/normal_gl.jpg", roughness: "textures/grass004/roughness.jpg", repeat: [12, 12], color: "#9bb57c" });
  const siding = usePBR({ albedo: "textures/woodsiding008/color.jpg", normal: "textures/woodsiding008/normal_gl.jpg", roughness: "textures/woodsiding008/roughness.jpg", repeat: [4, 2], color: "#dfe4e8" });
  const g = useMemo(() => {
    const floor = new THREE.PlaneGeometry(20, 20); floor.rotateX(-Math.PI / 2);
    return { floor, wall: new THREE.PlaneGeometry(9, 3.2), hedge: new RoundedBoxGeometry(3.2, 0.8, 0.7, 3, 0.25), door: new THREE.BoxGeometry(0.95, 2.1, 0.06), lamp: new THREE.BoxGeometry(0.12, 0.22, 0.12) };
  }, []);
  const m = useMemo(() => ({ hedge: std("#3f6a34", 0.95), door: std("#7a2f2a", 0.5), lamp: new THREE.MeshStandardMaterial({ color: "#fff3d6", emissive: "#ffd08a", emissiveIntensity: 3, roughness: 0.6 }) }), []);
  if (!grass || !siding) return null;
  return (
    <group>
      <mesh geometry={g.floor} material={grass} receiveShadow />
      <mesh geometry={g.wall} material={siding} position={[0.4, 1.6, -5.4]} receiveShadow />
      <mesh geometry={g.door} material={m.door} position={[1.2, 1.05, -5.36]} />
      <mesh geometry={g.lamp} material={m.lamp} position={[0.55, 1.75, -5.34]} layers={NOINK_L} />
      <pointLight color="#ffcf8a" intensity={1.5} distance={5} decay={2} position={[0.55, 1.7, -5.0]} />
      <mesh geometry={g.hedge} material={m.hedge} position={[-1.8, 0.4, -4.6]} castShadow receiveShadow />
    </group>
  );
};
