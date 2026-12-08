// 2017 backyard party at night (shots 14b, 15): the back of a two-storey suburban house (painted lap siding, a lit
// sliding glass door + windows, a porch sconce), a paver patio, a lawn, a cedar privacy fence with an open side gate,
// café string lights fanned from the eave to three posts (THE light source), a folding table with red cups, chips and
// a portable speaker (generic, glowing ring), a cooler, camp chairs, trees and neighbours' roofs over the fence, a
// night sky. The crowd: <BackyardParty people=…/> (default backyardPeople(); placeholder adults scaled 0.92).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Crowd, CrowdPerson } from "../../../../engine/crowd";
import { NOINK } from "../../../../engine/ink";
import { untone } from "../../../../engine/tone";
import { Build, Model, NoInk, TX, paint } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { std, glow } from "../rooms/crt";
import { useCloth } from "../rooms/furniture";
import { YARD, YARD_RIG } from "./layout";
import { backyardPeople } from "./people";

const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
const H = YARD.house, Dr = YARD.door;

// ---------------------------------------------------------------- sky
const NightSky: React.FC = () => {
  const mat = useMemo(() => {
    const v = (s: string) => { const t = untone(s); return new THREE.Vector3(t.r, t.g, t.b); };
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: v("#0a1030") }, uHor: { value: v("#26315c") }, uGlow: { value: v("#4a3f5e") } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGlow; varying vec3 vP;
        void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(uHor, uTop, smoothstep(0.0, 0.5, h));
          c = mix(c, uGlow, (1.0 - smoothstep(0.0, 0.08, h)) * 0.5); gl_FragColor = vec4(c, 1.0); }`,
    });
  }, []);
  return <mesh material={mat} renderOrder={-10} layers={NOINK_L}><sphereGeometry args={[150, 32, 16]} /></mesh>;
};

// ---------------------------------------------------------------- the house's back
const HouseBack: React.FC = () => {
  const siding = usePBR(TX("woodsiding008", "rough", { color: "#b4bcc8", repeat: [(H.x1 - H.x0) / 2, H.h / 2] }));
  const geo = useMemo(() => {
    const b = new Build();
    const z = H.z;
    // wall with openings: the sliding door + a kitchen window downstairs, three windows upstairs
    const W0 = { x0: 1.6, x1: 2.9, y0: 0.95, y1: 2.1 }, W1 = { x0: -6.45, x1: -5.45, y0: 0.95, y1: 2.1 };
    const segs: [number, number, number, number][] = [
      [H.x0, W1.x0, 0, 2.9], [W1.x1, Dr.x0, 0, 2.9], [Dr.x1, W0.x0, 0, 2.9], [W0.x1, H.x1, 0, 2.9], [Dr.x0, Dr.x1, Dr.h, 2.9], [W0.x0, W0.x1, 0, W0.y0], [W0.x0, W0.x1, W0.y1, 2.9],
      [W1.x0, W1.x1, 0, W1.y0], [W1.x0, W1.x1, W1.y1, 2.9],
    ];
    for (const [a, c, y0, y1] of segs) b.box("siding", c - a, y1 - y0, 0.2, [(a + c) / 2, (y0 + y1) / 2, z - 0.1], [0, 0, 0], 2);
    // upstairs (solid, with window frames + lit glass planes added separately)
    b.box("siding", H.x1 - H.x0, H.h - 2.9, 0.2, [0, 2.9 + (H.h - 2.9) / 2, z - 0.1], [0, 0, 0], 2);
    b.box("siding", 0.2, H.h, 8, [H.x0 + 0.1, H.h / 2, z - 4.1], [0, 0, 0], 2);                // left side wall (seen through the gate)
    b.box("trim", H.x1 - H.x0 + 0.3, 0.18, 0.5, [0, H.h + 0.09, z + 0.05]);              // eave / gutter line
    b.box("roof", H.x1 - H.x0 + 0.6, 0.12, 2.6, [0, H.h + 0.8, z - 0.9], [-0.5, 0, 0]);
    b.box("trim", 0.12, H.h, 0.24, [H.x0 + 0.06, H.h / 2, z - 0.08]).box("trim", 0.12, H.h, 0.24, [H.x1 - 0.06, H.h / 2, z - 0.08]);
    b.box("trim", H.x1 - H.x0, 0.14, 0.24, [0, 2.92, z - 0.07]);                           // floor band
    // sliding door frame
    b.box("frame", Dr.x1 - Dr.x0 + 0.12, 0.08, 0.14, [(Dr.x0 + Dr.x1) / 2, Dr.h + 0.04, z]);
    for (const x of [Dr.x0 - 0.03, (Dr.x0 + Dr.x1) / 2, Dr.x1 + 0.03]) b.box("frame", 0.06, Dr.h, 0.12, [x, Dr.h / 2, z]);
    b.box("frame", Dr.x1 - Dr.x0, 0.05, 0.14, [(Dr.x0 + Dr.x1) / 2, 0.025, z]);
    b.at([(W0.x0 + W0.x1) / 2, (W0.y0 + W0.y1) / 2, z], 0, () => addWindow(b, { w: W0.x1 - W0.x0, h: W0.y1 - W0.y0, glass: false, panes: [2, 2] }));
    b.at([(W1.x0 + W1.x1) / 2, (W1.y0 + W1.y1) / 2, z], 0, () => addWindow(b, { w: W1.x1 - W1.x0, h: W1.y1 - W1.y0, glass: false, panes: [2, 2], shutters: true }));
    for (const x of [-4.2, 0.2, 4.2]) b.at([x, 4.1, z], 0, () => addWindow(b, { w: 1.0, h: 1.25, glass: false, panes: [2, 2], shutters: true }));
    // back steps from the door onto the patio
    b.box("step", 2.4, 0.16, 0.5, [(Dr.x0 + Dr.x1) / 2, 0.08, z + 0.25]);
    return b.done();
  }, []);
  const m = useMemo(() => ({
    trim: paint("#eeeae2", 0.5), roof: paint("#2a2a30", 0.9), frame: paint("#f2f0ea", 0.4), step: paint("#a8a49c", 0.9), shutter: paint("#2f3c4e", 0.6),
    glass: new THREE.MeshStandardMaterial({ color: "#2a2620", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false }),
    inside: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffcf8f", emissiveIntensity: 1.6, roughness: 1 }),
    insideDim: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffb870", emissiveIntensity: 1.0, roughness: 1 }),
    insideOff: paint("#1a1e2a", 0.6), sconce: glow("#ffd9a0", 5),
    cab: paint("#e8e2d6", 0.6), counter: paint("#3a3836", 0.4),
  }), []);
  if (!siding) return null;
  const mats: Record<string, THREE.Material> = { siding, ...m };
  const z = H.z;
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k] ?? m.trim} castShadow receiveShadow />)}
      {/* behind the sliding door: a lit kitchen (back plane + a counter silhouette), glass in front */}
      <mesh material={m.inside} position={[(Dr.x0 + Dr.x1) / 2, 1.1, z - 2.2]}><planeGeometry args={[3.2, 2.4]} /></mesh>
      <mesh material={m.counter} position={[(Dr.x0 + Dr.x1) / 2 + 0.4, 0.45, z - 1.4]}><boxGeometry args={[2.0, 0.9, 0.6]} /></mesh>
      <mesh material={m.cab} position={[(Dr.x0 + Dr.x1) / 2 - 0.6, 1.8, z - 2.1]}><boxGeometry args={[1.2, 0.7, 0.3]} /></mesh>
      <mesh position={[(Dr.x0 + Dr.x1) / 2, 1.2, z - 1.25]} rotation-x={-Math.PI / 2}><planeGeometry args={[3.2, 2.4]} /><meshStandardMaterial color="#6a5a48" roughness={0.9} /></mesh>
      <NoInk><mesh material={m.glass} position={[(Dr.x0 + Dr.x1) / 2, Dr.h / 2, z + 0.01]}><planeGeometry args={[Dr.x1 - Dr.x0, Dr.h]} /></mesh></NoInk>
      <mesh material={m.inside} position={[2.25, 1.52, z - 0.25]}><planeGeometry args={[1.3, 1.15]} /></mesh>
      <mesh material={m.insideDim} position={[-5.95, 1.52, z - 0.25]}><planeGeometry args={[1.0, 1.15]} /></mesh>
      <pointLight position={[-5.95, 1.5, z + 0.6]} color="#ffb870" intensity={0.9} distance={4} decay={2} />
      <mesh material={m.insideDim} position={[-4.2, 4.1, z + 0.004]}><planeGeometry args={[1.0, 1.25]} /></mesh>
      <mesh material={m.inside} position={[0.2, 4.1, z + 0.004]}><planeGeometry args={[1.0, 1.25]} /></mesh>
      <mesh material={m.insideOff} position={[4.2, 4.1, z + 0.004]}><planeGeometry args={[1.0, 1.25]} /></mesh>
      {/* porch sconce by the door */}
      <group position={[Dr.x0 - 0.45, 2.0, z + 0.06]}>
        <mesh material={m.trim} position-z={0.02}><boxGeometry args={[0.14, 0.24, 0.04]} /></mesh>
        <NoInk><mesh material={m.sconce} position-z={0.09}><cylinderGeometry args={[0.05, 0.06, 0.18, 14]} /></mesh></NoInk>
        <pointLight position={[0, -0.05, 0.35]} color="#ffcf8f" intensity={1.6} distance={6} decay={2} />
      </group>
      {/* the lit door + kitchen window spill onto the patio */}
      <pointLight position={[(Dr.x0 + Dr.x1) / 2, 1.4, z + 0.8]} color="#ffc98a" intensity={2.2} distance={7} decay={2} />
      <pointLight position={[2.25, 1.5, z + 0.7]} color="#ffc98a" intensity={1.0} distance={5} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------- ground + fence
const Ground: React.FC = () => {
  const grass = usePBR(TX("grass004", "rough", { repeat: [(YARD.lawn.x1 - YARD.lawn.x0) / 2.2, (YARD.lawn.z1 - YARD.patio.z1) / 2.2], color: "#8ea27a" }));
  const pav = usePBR(TX("pavingstones128", "rough", { repeat: [(YARD.patio.x1 - YARD.patio.x0) / 1.6, (YARD.patio.z1 - YARD.patio.z0) / 1.6], color: "#c8c0b4" }));
  const outside = useMemo(() => paint("#1a2216", 1), []);
  if (!grass || !pav) return null;
  const P = YARD.patio, Lw = YARD.lawn;
  return (
    <group>
      <mesh material={grass} rotation-x={-Math.PI / 2} position={[0, 0, (P.z1 + Lw.z1) / 2]} receiveShadow><planeGeometry args={[Lw.x1 - Lw.x0, Lw.z1 - P.z1]} /></mesh>
      <mesh material={grass} rotation-x={-Math.PI / 2} position={[(Lw.x0 + P.x0) / 2, 0, (P.z0 + P.z1) / 2]} receiveShadow><planeGeometry args={[P.x0 - Lw.x0, P.z1 - P.z0]} /></mesh>
      <mesh material={grass} rotation-x={-Math.PI / 2} position={[(Lw.x1 + P.x1) / 2, 0, (P.z0 + P.z1) / 2]} receiveShadow><planeGeometry args={[Lw.x1 - P.x1, P.z1 - P.z0]} /></mesh>
      <mesh material={pav} rotation-x={-Math.PI / 2} position={[(P.x0 + P.x1) / 2, 0.015, (P.z0 + P.z1) / 2]} receiveShadow><planeGeometry args={[P.x1 - P.x0, P.z1 - P.z0]} /></mesh>
      {/* the side yard behind the gate (x -10 .. -7, z -14 .. -7) */}
      <mesh material={grass} rotation-x={-Math.PI / 2} position={[(Lw.x0 + YARD.house.x0) / 2, 0.001, -10.5]} receiveShadow><planeGeometry args={[YARD.house.x0 - Lw.x0, 7]} /></mesh>
      {/* beyond the fence */}
      <mesh material={outside} rotation-x={-Math.PI / 2} position={[0, -0.02, 20]}><planeGeometry args={[140, 60]} /></mesh>
    </group>
  );
};

const Fence: React.FC = () => {
  const cedar = useCloth("dark_wood", "#b98258", 1, 1);
  const geo = useMemo(() => {
    const b = new Build();
    const F = YARD.fence, G = YARD.gate, bw = 0.14, gap = 0.006;
    const run = (ax: number, az: number, bx: number, bz: number, skip?: (x: number, z: number) => boolean) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / (bw + gap)), dx = (bx - ax) / L, dz = (bz - az) / L, rot = Math.atan2(-dz, dx);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) * (bw + gap), x = ax + dx * t, z = az + dz * t;
        if (skip?.(x, z)) continue;
        const hh = F.h + 0.008 * Math.sin(i * 1.7);
        b.box("board", bw, hh, 0.02, [x, hh / 2, z], [0, rot, 0], 1);
      }
      for (const y of [0.3, F.h - 0.25]) b.box("rail", L, 0.09, 0.04, [(ax + bx) / 2, y, (az + bz) / 2 - dx * 0.03 + 0], [0, rot, 0], 1);
      for (let t = 0; t <= L; t += 2.4) b.box("rail", 0.09, F.h + 0.08, 0.09, [ax + dx * t, (F.h + 0.08) / 2, az + dz * t], [0, rot, 0], 1);
    };
    const inGate = (x: number) => x > G.x0 && x < G.x1;
    run(-F.x, -14, -F.x, F.z);
    run(-F.x, F.z, F.x, F.z);
    run(F.x, F.z, F.x, YARD.house.z);
    // side returns from the house corners to the side fences
    run(YARD.house.x0, YARD.house.z + 0.2, -F.x, YARD.house.z + 0.2, (x) => inGate(x));
    run(F.x, YARD.house.z + 0.2, YARD.house.x1, YARD.house.z + 0.2);
    // the open gate leaf (boards on a frame), swung into the yard
    b.at([G.x0, 0, G.z], -1.2, () => {
      const w = G.x1 - G.x0;
      for (let i = 0; i < 8; i++) b.box("board", 0.14, F.h, 0.02, [0.07 + i * (w / 8), F.h / 2 + 0.03, 0], [0, 0, 0], 1);
      for (const y of [0.3, F.h - 0.25]) b.box("rail", w, 0.09, 0.04, [w / 2, y, 0.03], [0, 0, 0], 1);
    });
    return b.done();
  }, []);
  const rail = useMemo(() => { if (!cedar) return null; const r = cedar.clone(); r.color.multiplyScalar(0.85); return r; }, [cedar]);
  if (!cedar || !rail) return null;
  const mats: Record<string, THREE.Material> = { board: cedar, rail };
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow receiveShadow />)}</group>;
};

// ---------------------------------------------------------------- string lights
/** café string lights: catenary spans with globe bulbs (one instanced mesh) + a few warm point lights */
export const CafeLights: React.FC<{ spans?: [V3, V3][]; t?: number; k?: number }> = ({ spans, t = 0, k = 1 }) => {
  const S = useMemo<[V3, V3][]>(() => spans ?? (() => {
    const e = YARD.house.eave, z = YARD.house.z + 0.2, P = YARD.posts, ph = YARD.postH - 0.1;
    return [
      [[-5.2, e, z], [P[0][0], ph, P[0][2]]], [[-1.8, e, z], [P[1][0], ph, P[1][2]]], [[1.8, e, z], [P[1][0], ph, P[1][2]]],
      [[5.2, e, z], [P[2][0], ph, P[2][2]]], [[-5.2, e, z], [P[1][0], ph, P[1][2]]], [[5.2, e, z], [P[1][0], ph, P[1][2]]],
      [[P[0][0], ph, P[0][2]], [P[1][0], ph, P[1][2]]], [[P[1][0], ph, P[1][2]], [P[2][0], ph, P[2][2]]],
      [[-6.6, e, z], [P[3][0], ph, P[3][2]]], [[P[3][0], ph, P[3][2]], [P[0][0], ph, P[0][2]]],
    ] as [V3, V3][];
  })(), [spans]);
  const data = useMemo(() => {
    const bulbs: THREE.Vector3[] = [], wires: THREE.TubeGeometry[] = [], lights: THREE.Vector3[] = [];
    for (const [a, b] of S) {
      const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), L = A.distanceTo(Bv), sag = 0.07 * L, pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(A.clone().lerp(Bv, u).add(new THREE.Vector3(0, -sag * 4 * u * (1 - u), 0))); }
      const c = new THREE.CatmullRomCurve3(pts);
      wires.push(new THREE.TubeGeometry(c, 48, 0.006, 4, false));
      const n = Math.max(3, Math.floor(L / 0.55));
      for (let i = 1; i < n; i++) bulbs.push(c.getPointAt(i / n).add(new THREE.Vector3(0, -0.07, 0)));
      lights.push(c.getPointAt(0.5).add(new THREE.Vector3(0, -0.2, 0)));
    }
    return { bulbs, wires, lights };
  }, [S]);
  const m = useMemo(() => ({ wire: std("#141414", 0.6), bulb: new THREE.MeshStandardMaterial({ color: "#fff0d0", emissive: "#ffc670", emissiveIntensity: 5.5, roughness: 0.3 }), sock: std("#1a1a1a", 0.5) }), []);
  const inst = useMemo(() => {
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, dy: number) => {
      const mesh = new THREE.InstancedMesh(geo, mat, data.bulbs.length);
      const mx = new THREE.Matrix4();
      data.bulbs.forEach((p, i) => { mx.makeTranslation(p.x, p.y + dy, p.z); mesh.setMatrixAt(i, mx); });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.layers.set(NOINK);
      return mesh;
    };
    return { bulbs: mk(new THREE.SphereGeometry(0.04, 12, 8), m.bulb, 0), socks: mk(new THREE.CylinderGeometry(0.014, 0.016, 0.05, 8), m.sock, 0.055) };
  }, [data, m]);
  m.bulb.emissiveIntensity = (5.2 + 0.4 * Math.sin(t * 0.21)) * k;
  return (
    <group>
      {data.wires.map((w, i) => <mesh key={i} geometry={w} material={m.wire} layers={NOINK_L} />)}
      <primitive object={inst.bulbs} dispose={null} />
      <primitive object={inst.socks} dispose={null} />
      {data.lights.map((p, i) => <pointLight key={i} position={[p.x, p.y, p.z]} color="#ffc27a" intensity={2.4 * k} distance={9} decay={1.8} />)}
    </group>
  );
};

const Posts: React.FC = () => {
  const m = useMemo(() => paint("#5a4636", 0.8), []);
  return <group>{YARD.posts.map((p, i) => <mesh key={i} material={m} position={[p[0], YARD.postH / 2, p[2]]} castShadow><boxGeometry args={[0.1, YARD.postH, 0.1]} /></mesh>)}</group>;
};

// ---------------------------------------------------------------- party props
/** generic portable speaker: fabric-wrapped cylinder lying on its side, rubber end caps, a soft glowing ring */
export const Speaker: React.FC<{ pos: V3; rotY?: number; t?: number }> = ({ pos, rotY = 0, t = 0 }) => {
  const g = useMemo(() => ({ body: new THREE.CylinderGeometry(0.085, 0.085, 0.3, 28), cap: new THREE.CylinderGeometry(0.09, 0.09, 0.035, 28), ring: new THREE.TorusGeometry(0.07, 0.006, 8, 32), foot: new THREE.BoxGeometry(0.2, 0.012, 0.08) }), []);
  const m = useMemo(() => ({ fab: std("#22262e", 0.95), cap: std("#3a3f4a", 0.6), ring: glow("#4fd8ff", 4), foot: std("#111", 0.8) }), []);
  m.ring.emissiveIntensity = 3 + 1.5 * Math.exp(-((t % 14) / 3));
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.foot} material={m.foot} position-y={0.006} />
      <group position-y={0.095} rotation-z={Math.PI / 2}>
        <mesh geometry={g.body} material={m.fab} castShadow />
        {[-1, 1].map((s) => <mesh key={s} geometry={g.cap} material={m.cap} position-y={s * 0.16} castShadow />)}
        <NoInk>{[-1, 1].map((s) => <mesh key={s} geometry={g.ring} material={m.ring} position-y={s * 0.179} rotation-x={Math.PI / 2} />)}</NoInk>
      </group>
      <pointLight position={[0, 0.12, 0.25]} color="#4fd8ff" intensity={0.25} distance={1.5} decay={2} />
    </group>
  );
};

/** plastic party cup (red / blue), standing or tipped */
const CUP = new THREE.CylinderGeometry(0.045, 0.032, 0.12, 16, 1, true);
const Table: React.FC = () => {
  const m = useMemo(() => ({
    top: paint("#e9e6df", 0.5), leg: std("#5a5e66", 0.4, 0.7), red: std("#c4282c", 0.35, 0, { side: THREE.DoubleSide }), blue: std("#2a54b0", 0.35, 0, { side: THREE.DoubleSide }),
    bowl: std("#e8e2d4", 0.5, 0, { side: THREE.DoubleSide }), chip: std("#e8b24a", 0.6), box: std("#b89068", 0.9), cooler: std("#2a62a8", 0.5), lid: std("#f2f0ea", 0.5),
    chair: std("#2a5a4a", 0.8), chairLeg: std("#2a2a2e", 0.5),
  }), []);
  const T = YARD.table, top = 0.74;
  const cups: [number, number, boolean][] = [[-0.6, 0.1, true], [-0.48, -0.12, true], [-0.3, 0.15, false], [-0.15, -0.05, true], [0.05, 0.18, true], [0.2, -0.15, false], [-0.75, -0.18, true]];
  return (
    <group>
      <group position={T}>
        <mesh material={m.top} position-y={top} castShadow receiveShadow><boxGeometry args={[1.8, 0.04, 0.75]} /></mesh>
        {[[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]].map(([x, z], i) => <mesh key={i} material={m.leg} position={[x, top / 2, z]}><cylinderGeometry args={[0.015, 0.015, top, 8]} /></mesh>)}
        {cups.map(([x, z, red], i) => <mesh key={i} geometry={CUP} material={red ? m.red : m.blue} position={[x, top + 0.08, z]} castShadow />)}
        <mesh material={m.bowl} position={[0.25, top + 0.06, 0.12]} rotation-x={Math.PI}><sphereGeometry args={[0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        {Array.from({ length: 10 }, (_, i) => <mesh key={i} material={m.chip} position={[0.25 + Math.sin(i * 2.3) * 0.08, top + 0.075 + (i % 3) * 0.01, 0.12 + Math.cos(i * 1.7) * 0.08]} rotation={[i, i * 0.7, 0]}><circleGeometry args={[0.028, 7]} /></mesh>)}
        <mesh material={m.box} position={[-0.25, top + 0.045, -0.2]} rotation-y={0.2} castShadow><boxGeometry args={[0.4, 0.05, 0.4]} /></mesh>
      </group>
      <group position={[T[0] + 1.3, 0, T[2] - 0.6]} rotation-y={0.4}>
        <mesh material={m.cooler} position-y={0.21} castShadow receiveShadow><boxGeometry args={[0.6, 0.38, 0.38]} /></mesh>
        <mesh material={m.lid} position-y={0.42} castShadow><boxGeometry args={[0.62, 0.05, 0.4]} /></mesh>
      </group>
      {/* camp chairs by the right fence */}
      {[[7.6, 4.0, -1.9], [7.9, 5.4, -1.4]].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={r}>
          <mesh material={m.chair} position-y={0.42} castShadow><boxGeometry args={[0.5, 0.03, 0.45]} /></mesh>
          <mesh material={m.chair} position={[0, 0.7, -0.22]} rotation-x={-0.2} castShadow><boxGeometry args={[0.5, 0.55, 0.03]} /></mesh>
          {[[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]].map(([dx, dz], j) => <mesh key={j} material={m.chairLeg} position={[dx, 0.21, dz]}><cylinderGeometry args={[0.01, 0.01, 0.42, 6]} /></mesh>)}
        </group>
      ))}
      {/* cups dropped on the lawn here and there */}
      {[[1.8, 1.2], [-2.6, 4.4], [2.6, 6.2], [-1.2, 7.4]].map(([x, z], i) => <mesh key={i} geometry={CUP} material={i % 2 ? m.blue : m.red} position={[x, 0.045, z]} rotation={[Math.PI / 2, 0, i * 1.3]} castShadow />)}
    </group>
  );
};

/** trees + neighbours' roofs over the fence (dark, simple, never outlined: far and soft) */
const Beyond: React.FC = () => {
  const m = useMemo(() => ({ roof: paint("#1a1d2a", 0.9), wall: paint("#262a38", 0.9), lit: glow("#ffb870", 2.2) }), []);
  // own darker copies of the GLB materials (the loaded materials are shared by every clone on the page)
  const tint = (g: THREE.Group) => g.traverse((o) => { const me = o as THREE.Mesh; const mm = me.material as THREE.MeshStandardMaterial | undefined; if (me.isMesh && mm?.color) { const c = mm.clone(); c.color.multiplyScalar(0.55); me.material = c; } });
  return (
    <group>
      <Model path="models/tree_small/tree_small.glb" pos={[-7.5, 0, 16]} scale={2.2} rotY={0.4} onLoad={tint} />
      <Model path="models/tree_small/tree_small.glb" pos={[8.5, 0, 17]} scale={2.6} rotY={2.1} onLoad={tint} />
      <NoInk>
        {[[-12, 24, 9], [3, 26, 10], [16, 23, 8]].map(([x, z, w], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh material={m.wall} position-y={2.6}><boxGeometry args={[w, 5.2, 7]} /></mesh>
            <mesh material={m.roof} position-y={6.2} rotation-z={Math.PI / 4} scale={[1, 1, 1]}><boxGeometry args={[3.2, 3.2, 7.2]} /></mesh>
            <mesh material={m.lit} position={[w * 0.2, 3.8, -3.52]} rotation-y={Math.PI}><planeGeometry args={[0.9, 1.1]} /></mesh>
          </group>
        ))}
      </NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- the set
export type BackyardProps = { lf?: number; rig?: boolean; rigOverrides?: RigProps; lights?: number };
export const Backyard: React.FC<BackyardProps> = ({ lf = 0, rig = true, rigOverrides, lights = 1 }) => (
  <group>
    {rig ? <LookRig {...YARD_RIG} {...rigOverrides} /> : null}
    <NightSky />
    <Ground />
    <HouseBack />
    <Fence />
    <Posts />
    <CafeLights t={lf} k={lights} />
    <Table />
    <Speaker pos={YARD.speaker} rotY={-0.3} t={lf} />
    <Beyond />
  </group>
);

export type BackyardPartyProps = BackyardProps & {
  people?: CrowdPerson[];                 // the crowd (default backyardPeople({ lf }))
  crowd?: boolean;
};
/** the set + its crowd */
export const BackyardParty: React.FC<BackyardPartyProps> = ({ people, crowd = true, ...p }) => (
  <>
    <Backyard {...p} />
    {crowd ? <Crowd people={people ?? backyardPeople({ lf: p.lf ?? 0 })} maxNear={12} shadow={0.75} /> : null}
  </>
);
void RoundedBoxGeometry;
