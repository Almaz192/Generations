// Video 06, 2015 (agent D): the suburban garage. Local frame = world: floor y 0, back wall z = -2.9 (house door at the
// right, steel shelving at the left), side walls x = -2.3 / +2.3, ceiling 2.6, OPEN front toward +z (camera side).
// A car's nose parked at the left (wreath on its grille), pegboard, workbench, bike, Christmas boxes, a strip light and
// THE fire extinguisher on the floor by the house door (red wall sign above it). All plain code + brush textures.
//   <Garage rig? lite? />   marks: G15 (extinguisher, door, board spot, dad, girl, camera points)
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { NoInk, TX, worldBox } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { extLabel, extSign, boxFront, boxSide, pegboard, paintLabel } from "./art";

export const GAR = { x0: -2.3, x1: 2.3, z0: -2.9, z1: 2.3, h: 2.6, door: { x0: 1.3, x1: 2.15, h: 2.05, step: 0.19 } };

/** marks (soles unless noted) */
export const G15 = {
  ext: [0.98, 0, -2.74] as V3,             // the extinguisher (centre of the bottle's foot)
  extTop: [0.98, 0.46, -2.74] as V3,
  board: [0.45, 0, -2.45] as V3,            // where the hoverboard lies, next to it (board centre, along x)
  dadStart: [-0.9, 0, -0.1] as V3,
  dad: [0.2, 0, -1.55] as V3,             // Dad's soles when he sets it down
  girl: [1.72, GAR.door.step, -2.62] as V3,  // the girl's soles in the doorway
  light: { dad: { gain: 0.96, tint: "#eef3ff" }, girl: { gain: 0.92, tint: "#ffe3bd" } },
};

const RIG_G = {
  look: "interior" as const, keyColor: "#e9f0ff", sunWorld: [-0.25, 1, 0.55] as V3, keyI: 1.2, fillI: 1.5, sky: "#d8e0f0",
  ground: "#6a6862", target: [0.4, 0.8, -1.2] as V3, shadowSize: 4.5, background: false, envI: 0.35,
};

const wall = (w: number, h: number, d: number, tile = 1) => worldBox(w, h, d, tile);

// ---------------------------------------------------------------- the extinguisher
export const Extinguisher: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => {
    const prof = [[0.0, 0.0], [0.062, 0.0], [0.075, 0.02], [0.077, 0.1], [0.077, 0.33], [0.07, 0.4], [0.042, 0.445], [0.03, 0.455], [0.0, 0.455]].map(([r, y]) => new THREE.Vector2(r, y));
    return {
      body: new THREE.LatheGeometry(prof, 36),
      collar: new THREE.CylinderGeometry(0.034, 0.038, 0.035, 20),
      valve: new THREE.CylinderGeometry(0.028, 0.03, 0.05, 16),
      handle: new RoundedBoxGeometry(0.13, 0.018, 0.026, 2, 0.007),
      lever: new RoundedBoxGeometry(0.125, 0.014, 0.024, 2, 0.006),
      gauge: new THREE.CylinderGeometry(0.02, 0.02, 0.016, 20),
      pin: new THREE.TorusGeometry(0.014, 0.0025, 6, 14),
      strap: new RoundedBoxGeometry(0.17, 0.035, 0.03, 2, 0.006),
      hose: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.026, 0.425, 0), new THREE.Vector3(0.09, 0.44, 0.02), new THREE.Vector3(0.115, 0.36, 0.05), new THREE.Vector3(0.106, 0.26, 0.067), new THREE.Vector3(0.08, 0.2, 0.085)]), 24, 0.0085, 8),
      nozzle: new THREE.CylinderGeometry(0.0145, 0.0085, 0.034, 10),
    };
  }, []);
  const lab = useMemo(() => extLabel(), []);
  const m = useMemo(() => ({
    red: new THREE.MeshStandardMaterial({ map: lab, roughness: 0.32, metalness: 0.12 }),
    black: std("#17171a", 0.5, 0.2), chrome: std("#c8cacf", 0.22, 0.9), gold: std("#d7a93a", 0.3, 0.85), strap: std("#2a2a2e", 0.6, 0.3),
    gaugeFace: new THREE.MeshStandardMaterial({ color: "#2f8f4a", roughness: 0.4 }),
  }), [lab]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.red} castShadow receiveShadow />
      <mesh geometry={g.collar} material={m.gold} position={[0, 0.465, 0]} castShadow />
      <mesh geometry={g.valve} material={m.chrome} position={[0, 0.5, 0]} castShadow />
      <mesh geometry={g.handle} material={m.black} position={[0.0, 0.535, 0]} castShadow />
      <mesh geometry={g.lever} material={m.black} position={[0.008, 0.515, 0]} rotation-z={-0.1} castShadow />
      <mesh geometry={g.gauge} material={m.chrome} position={[-0.03, 0.495, 0.026]} rotation-x={Math.PI / 2} castShadow />
      <mesh geometry={g.gauge} material={m.gaugeFace} position={[-0.03, 0.495, 0.0345]} rotation-x={Math.PI / 2} scale={[0.78, 0.4, 0.78]} />
      <mesh geometry={g.pin} material={m.chrome} position={[-0.045, 0.52, 0]} rotation-y={Math.PI / 2} />
      <mesh geometry={g.hose} material={m.black} castShadow />
      <mesh geometry={g.nozzle} material={m.black} position={[0.077, 0.185, 0.088]} rotation={[0.35, 0, 0.35]} castShadow />
      {/* the wall strap + bracket (the bottle stands against the back wall at -z) */}
      <mesh geometry={g.strap} material={m.strap} position={[0, 0.3, -0.083]} castShadow />
      <mesh material={m.strap} position={[0, 0.3, -0.1]}><boxGeometry args={[0.04, 0.045, 0.012]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the car's nose
const Car: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => ({
    lower: new RoundedBoxGeometry(1.82, 0.5, 2.9, 4, 0.09),
    bumper: new RoundedBoxGeometry(1.8, 0.3, 0.2, 4, 0.08),
    hood: new RoundedBoxGeometry(1.72, 0.13, 1.25, 4, 0.05),
    cabin: new RoundedBoxGeometry(1.6, 0.62, 1.7, 4, 0.12),
    glass: new THREE.PlaneGeometry(1.5, 0.52),
    grille: new RoundedBoxGeometry(0.9, 0.2, 0.05, 2, 0.02),
    head: new THREE.SphereGeometry(0.11, 18, 12),
    wheel: new THREE.CylinderGeometry(0.33, 0.33, 0.24, 28),
    rim: new THREE.CylinderGeometry(0.2, 0.2, 0.245, 18),
    mirror: new RoundedBoxGeometry(0.1, 0.08, 0.16, 2, 0.02),
    plate: new RoundedBoxGeometry(0.34, 0.17, 0.012, 2, 0.004),
  }), []);
  const wreath = useMemo(() => new THREE.TorusGeometry(0.17, 0.045, 10, 28), []);
  const bow = useMemo(() => new THREE.SphereGeometry(0.04, 8, 6), []);
  const m = useMemo(() => ({
    body: std("#2e4f78", 0.28, 0.45), glass: std("#0f1722", 0.12, 0.3), tire: std("#18181a", 0.85), rim: std("#b9bcc3", 0.3, 0.9),
    grille: std("#141417", 0.4, 0.4), light: new THREE.MeshStandardMaterial({ color: "#e8eefb", roughness: 0.1, metalness: 0.2, emissive: "#9fb0d0", emissiveIntensity: 0.25 }),
    chrome: std("#c9ccd2", 0.2, 0.95), plate: std("#f1efe6", 0.5), pine: std("#2a6b3a", 0.85), red: std("#c92a2a", 0.5),
  }), []);
  const plateTex = useMemo(() => { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d")!; x.fillStyle = "#f4f1e6"; x.fillRect(0, 0, 256, 128); x.fillStyle = "#1b3e86"; x.font = "bold 62px 'Luckiest Guy', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("HOHOHO", 128, 66); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, []);
  return (
    <group position={pos}>
      {/* nose at +z (local origin = centre of the car footprint; the nose sits at z = 1.45 locally) */}
      <mesh geometry={g.lower} material={m.body} position={[0, 0.52, 0]} castShadow receiveShadow />
      <mesh geometry={g.bumper} material={m.body} position={[0, 0.4, 1.5]} castShadow receiveShadow />
      <mesh geometry={g.hood} material={m.body} position={[0, 0.84, 0.82]} rotation-x={0.1} castShadow receiveShadow />
      <mesh geometry={g.cabin} material={m.glass} position={[0, 1.2, -0.62]} castShadow receiveShadow />
      <mesh geometry={g.glass} material={m.glass} position={[0, 1.15, 0.185]} rotation-x={-0.62} />
      <mesh geometry={g.grille} material={m.grille} position={[0, 0.58, 1.455]} castShadow />
      {[0.52, 0.6, 0.68].map((y) => <mesh key={y} material={m.chrome} position={[0, y, 1.483]}><boxGeometry args={[0.8, 0.012, 0.012]} /></mesh>)}
      {[-0.68, 0.68].map((x) => <mesh key={x} geometry={g.head} material={m.light} position={[x, 0.66, 1.4]} scale={[1.7, 0.75, 0.6]} castShadow />)}
      {[-0.66, 0.66].map((x) => <mesh key={x} geometry={g.mirror} material={m.body} position={[x * 1.35, 1.0, 0.1]} castShadow />)}
      <mesh geometry={g.plate} material={new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5 })} position={[0, 0.32, 1.612]} />
      {[-1, 1].flatMap((sx) => [1.0].map((z) => (
        <group key={`${sx}${z}`} position={[sx * 0.82, 0.33, z - 0.3]} rotation-z={Math.PI / 2}>
          <mesh geometry={g.wheel} material={m.tire} castShadow />
          <mesh geometry={g.rim} material={m.rim} position={[0, sx * 0.002, 0]} />
        </group>
      )))}
      {/* a wreath with a red bow hung on the grille */}
      <group position={[0, 0.58, 1.5]}>
        <mesh geometry={wreath} material={m.pine} castShadow />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <mesh key={i} geometry={bow} material={m.red} position={[Math.cos(i * 0.9) * 0.17, Math.sin(i * 0.9) * 0.17, 0.02]} scale={0.5} />)}
        <mesh geometry={bow} material={m.red} position={[0, -0.17, 0.03]} scale={[1.8, 1.2, 0.8]} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- paint cans, boxes, tools
const PaintCan: React.FC<{ pos: V3; col: string; seed?: number; rotY?: number; open?: boolean }> = ({ pos, col, seed = 1, rotY = 0, open = false }) => {
  const lab = paintLabel(col, seed);
  const g = useMemo(() => ({ can: new THREE.CylinderGeometry(0.075, 0.075, 0.17, 24), lid: new THREE.CylinderGeometry(0.079, 0.079, 0.012, 24), handle: new THREE.TorusGeometry(0.07, 0.004, 5, 16, Math.PI) }), []);
  const m = useMemo(() => ({ can: new THREE.MeshStandardMaterial({ map: lab, roughness: 0.45, metalness: 0.35 }), lid: std("#b9bbc0", 0.35, 0.8), top: std(col, 0.5) }), [lab, col]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.can} material={m.can} position-y={0.085} castShadow receiveShadow />
      <mesh geometry={g.lid} material={m.lid} position-y={0.176} castShadow />
      {open ? <mesh material={m.top} position-y={0.1835} rotation-x={-Math.PI / 2}><circleGeometry args={[0.05, 14]} /></mesh> : null}
      <mesh geometry={g.handle} material={m.lid} position-y={0.178} rotation-y={0.4} />
    </group>
  );
};

const XBox: React.FC<{ pos: V3; size: V3; rotY?: number; what: string; seed?: number }> = ({ pos, size, rotY = 0, what, seed = 1 }) => {
  const front = useMemo(() => boxFront(what, seed), [what, seed]);
  const side = useMemo(() => boxSide(seed), [seed]);
  const geo = useMemo(() => new THREE.BoxGeometry(size[0], size[1], size[2]), [size]);
  const mats = useMemo(() => {
    const sm = new THREE.MeshStandardMaterial({ map: side, roughness: 0.9 }), fm = new THREE.MeshStandardMaterial({ map: front, roughness: 0.9 }), tm = new THREE.MeshStandardMaterial({ color: "#c49a63", roughness: 0.9 });
    return [sm, sm, tm, tm, fm, sm];
  }, [front, side]);
  return <mesh geometry={geo} material={mats} position={[pos[0], pos[1] + size[1] / 2, pos[2]]} rotation-y={rotY} castShadow receiveShadow />;
};

const Tote: React.FC<{ pos: V3; col?: string; lid?: string; size?: V3; rotY?: number }> = ({ pos, col = "#5a86c8", lid = "#c93b3b", size = [0.5, 0.3, 0.36], rotY = 0 }) => {
  const g = useMemo(() => ({ b: new RoundedBoxGeometry(size[0], size[1], size[2], 3, 0.03), l: new RoundedBoxGeometry(size[0] + 0.02, 0.03, size[2] + 0.02, 2, 0.01) }), [size]);
  const m = useMemo(() => ({ b: new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, transparent: false }), l: std(lid, 0.4) }), [col, lid]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.b} material={m.b} position-y={size[1] / 2} castShadow receiveShadow />
      <mesh geometry={g.l} material={m.l} position-y={size[1] + 0.015} castShadow receiveShadow />
    </group>
  );
};

/** hanging string of coloured lights draped from a point (e.g. out of a box) */
const LightString: React.FC<{ pts: V3[]; n?: number; on?: number }> = ({ pts, n = 14, on = 0 }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), [pts]);
  const g = useMemo(() => ({ wire: new THREE.TubeGeometry(curve, 40, 0.0025, 5), bulb: new THREE.SphereGeometry(0.013, 8, 6) }), [curve]);
  const cols = ["#e84a3c", "#3aa86b", "#f4c13a", "#3a78d8"];
  const m = useMemo(() => ({ wire: std("#1d3d22", 0.6), bulbs: cols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: 0.25 + 1.5 * on })) }), [on]);
  return (
    <group>
      <mesh geometry={g.wire} material={m.wire} />
      {Array.from({ length: n }, (_, i) => { const p = curve.getPointAt((i + 0.5) / n); return <mesh key={i} geometry={g.bulb} material={m.bulbs[i % 4]} position={p} />; })}
    </group>
  );
};

/** a green garland with warm lights (lit: visible sources) */
const Garland: React.FC<{ pts: V3[] }> = ({ pts }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), [pts]);
  const g = useMemo(() => ({ tube: new THREE.TubeGeometry(curve, 48, 0.035, 8), bulb: new THREE.SphereGeometry(0.014, 8, 6) }), [curve]);
  const cols = ["#ffd27a", "#ff7a5a", "#7ad8ff", "#9aff8a"];
  const m = useMemo(() => ({ pine: std("#245f33", 0.85), b: cols.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.8, roughness: 0.3 })) }), []);
  return (
    <group>
      <mesh geometry={g.tube} material={m.pine} castShadow />
      <NoInk>{Array.from({ length: 16 }, (_, i) => { const p = curve.getPointAt((i + 0.5) / 16); return <mesh key={i} geometry={g.bulb} material={m.b[i % 4]} position={[p.x, p.y - 0.02, p.z + 0.03]} />; })}</NoInk>
    </group>
  );
};

const Bike: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => ({ wheel: new THREE.TorusGeometry(0.32, 0.016, 8, 36), tube: new THREE.CylinderGeometry(0.012, 0.012, 1, 8), spoke: new THREE.CylinderGeometry(0.0012, 0.0012, 0.62, 3), seat: new RoundedBoxGeometry(0.2, 0.04, 0.1, 2, 0.015) }), []);
  const m = useMemo(() => ({ tire: std("#18181a", 0.85), frame: std("#d84a3a", 0.35, 0.4), chrome: std("#c8cbd0", 0.3, 0.9), seat: std("#222", 0.6) }), []);
  const bar = (a: V3, b: V3, key: string) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), mid = va.clone().add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    return <mesh key={key} geometry={g.tube} material={m.frame} position={mid} quaternion={q} scale={[1, va.distanceTo(vb), 1]} castShadow />;
  };
  // side view along x
  return (
    <group position={pos} rotation-y={rotY}>
      {[-0.52, 0.52].map((x) => <group key={x} position={[x, 0.34, 0]} rotation-y={Math.PI / 2}><mesh geometry={g.wheel} material={m.tire} castShadow />{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={g.spoke} material={m.chrome} rotation-z={(i / 4) * Math.PI} />)}</group>)}
      {bar([-0.52, 0.34, 0], [-0.1, 0.34, 0], "a")}{bar([-0.1, 0.34, 0], [0.12, 0.76, 0], "b")}{bar([-0.52, 0.34, 0], [0.12, 0.76, 0], "c")}
      {bar([0.12, 0.76, 0], [0.44, 0.8, 0], "d")}{bar([0.44, 0.8, 0], [0.52, 0.34, 0], "e")}{bar([-0.1, 0.34, 0], [0.52, 0.34, 0], "f")}
      <mesh geometry={g.seat} material={m.seat} position={[0.1, 0.82, 0]} castShadow />
      <mesh material={m.chrome} position={[0.46, 0.88, 0]}><boxGeometry args={[0.03, 0.03, 0.46]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type GarageProps = { rig?: boolean; rigOverrides?: RigProps; lite?: boolean; stripOn?: number };
export const Garage: React.FC<GarageProps> = ({ rig = true, rigOverrides, stripOn = 1 }) => {
  const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, door: D } = GAR;
  const conc = usePBR(TX("brushed_concrete", "arm", { color: "#d6d3cb", repeat: [(X1 - X0) / 2.8, (Z1 - Z0) / 2.8], normalScale: 0.1 }));
  const peg = useMemo(() => pegboard(), []);
  const sign = useMemo(() => extSign(), []);
  const g = useMemo(() => ({
    sh: new THREE.BoxGeometry(1.7, 0.03, 0.5), up: new THREE.BoxGeometry(0.05, 2.1, 0.05), strip: new RoundedBoxGeometry(1.25, 0.06, 0.16, 2, 0.02), tube: new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10),
    top: new THREE.BoxGeometry(1.9, 0.05, 0.62), leg: new THREE.BoxGeometry(0.06, 0.88, 0.5), peg: new THREE.PlaneGeometry(1.45, 0.95), sign: new THREE.PlaneGeometry(0.33, 0.44),
    mat: new RoundedBoxGeometry(0.9, 0.025, 0.55, 2, 0.01), jamb: new THREE.BoxGeometry(0.1, D.h + 0.1, 0.06), head: new THREE.BoxGeometry(D.x1 - D.x0 + 0.2, 0.1, 0.06),
    box: new THREE.BoxGeometry(D.x1 - D.x0, 0.19, 0.35), hall: new THREE.BoxGeometry(1, 1, 1),
    gar: new THREE.BoxGeometry(0.06, 0.01, 0.01), basket: new RoundedBoxGeometry(0.5, 0.3, 0.38, 3, 0.04), win: new THREE.PlaneGeometry(0.9, 0.55), pole: new THREE.CylinderGeometry(0.012, 0.012, 1.5, 6),
    broom: new THREE.CylinderGeometry(0.02, 0.02, 1, 6), bristle: new THREE.BoxGeometry(0.34, 0.12, 0.05),
  }), []);
  const m = useMemo(() => ({
    wallM: std("#e6dcc8", 0.85), ceilM: new THREE.MeshStandardMaterial({ color: "#ece7da", roughness: 0.9, emissive: "#b8b2a2", emissiveIntensity: 0.55 }),
    steel: std("#7c8794", 0.4, 0.6), wood: std("#a67b4b", 0.7), bench: std("#8a8e96", 0.55, 0.2), black: std("#222226", 0.6), trim: std("#ece8de", 0.5), mat: std("#7a3b2e", 0.95),
    hall: new THREE.MeshStandardMaterial({ color: "#f0d7aa", roughness: 0.9, emissive: "#ffc684", emissiveIntensity: 0.5 }),
    hallFloor: std("#a07850", 0.7), tubeM: glow("#f4f8ff", 3.4), housing: std("#e8e6e0", 0.5), pegM: new THREE.MeshStandardMaterial({ map: peg, roughness: 0.9 }),
    signM: new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 }), glass: new THREE.MeshStandardMaterial({ color: "#cfe0f4", roughness: 0.1, emissive: "#9fc0ea", emissiveIntensity: 0.8 }),
    green: std("#2f7a46", 0.7), basket: std("#c7512f", 0.55), broom: std("#b79457", 0.8), bristle: std("#d6b24a", 0.9),
  }), [peg, sign]);
  if (!conc) return null;
  const W = X1 - X0, Dp = Z1 - Z0;
  const wallMat = m.wallM;
  return (
    <group>
      {rig ? <LookRig {...RIG_G} {...rigOverrides} /> : null}
      {/* floor, ceiling, walls (back wall in three pieces round the house door) */}
      <mesh material={conc} rotation-x={-Math.PI / 2} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow><planeGeometry args={[W, Dp]} /></mesh>
      <mesh material={m.ceilM} rotation-x={Math.PI / 2} position={[0, H, (Z0 + Z1) / 2]}><planeGeometry args={[W, Dp]} /></mesh>
      <mesh geometry={wall(D.x0 - X0, H, 0.12)} material={wallMat} position={[(X0 + D.x0) / 2, H / 2, Z0 - 0.06]} receiveShadow />
      <mesh geometry={wall(X1 - D.x1, H, 0.12)} material={wallMat} position={[(D.x1 + X1) / 2, H / 2, Z0 - 0.06]} receiveShadow />
      <mesh geometry={wall(D.x1 - D.x0, H - D.h, 0.12)} material={wallMat} position={[(D.x0 + D.x1) / 2, (H + D.h) / 2, Z0 - 0.06]} receiveShadow />
      <mesh geometry={wall(0.12, H, Dp + 0.12)} material={wallMat} position={[X0 - 0.06, H / 2, (Z0 + Z1) / 2 - 0.06]} receiveShadow />
      <mesh geometry={wall(0.12, H, Dp + 0.12)} material={wallMat} position={[X1 + 0.06, H / 2, (Z0 + Z1) / 2 - 0.06]} receiveShadow />
      {/* the house door: frame, a step, the warm hall beyond, a coir mat */}
      <mesh geometry={g.jamb} material={m.trim} position={[D.x0 - 0.05, D.h / 2 + 0.05, Z0 + 0.03]} />
      <mesh geometry={g.jamb} material={m.trim} position={[D.x1 + 0.05, D.h / 2 + 0.05, Z0 + 0.03]} />
      <mesh geometry={g.head} material={m.trim} position={[(D.x0 + D.x1) / 2, D.h + 0.05, Z0 + 0.03]} />
      <mesh geometry={g.box} material={m.trim} position={[(D.x0 + D.x1) / 2, D.step / 2, Z0 + 0.2]} castShadow receiveShadow />
      <mesh material={m.hallFloor} position={[(D.x0 + D.x1) / 2, D.step + 0.0, Z0 - 0.5]} rotation-x={-Math.PI / 2}><planeGeometry args={[D.x1 - D.x0 + 0.2, 1.2]} /></mesh>
      <mesh material={m.hall} position={[(D.x0 + D.x1) / 2, 1.2, Z0 - 1.1]}><planeGeometry args={[D.x1 - D.x0 + 0.2, 2.4]} /></mesh>
      <mesh material={m.hall} position={[D.x0 - 0.08, 1.2, Z0 - 0.5]} rotation-y={Math.PI / 2}><planeGeometry args={[1.2, 2.4]} /></mesh>
      <mesh material={m.hall} position={[D.x1 + 0.08, 1.2, Z0 - 0.5]} rotation-y={-Math.PI / 2}><planeGeometry args={[1.2, 2.4]} /></mesh>
      <pointLight position={[(D.x0 + D.x1) / 2, 1.8, Z0 - 0.7]} color="#ffc98a" intensity={1.6} distance={4} decay={2} />
      <mesh geometry={g.mat} material={m.mat} position={[(D.x0 + D.x1) / 2, D.step + 0.0145, Z0 + 0.2]} castShadow receiveShadow />

      <Garland pts={[[D.x0 - 0.1, 1.5, Z0 + 0.07], [D.x0 - 0.1, 2.12, Z0 + 0.08], [(D.x0 + D.x1) / 2, 2.2, Z0 + 0.09], [D.x1 + 0.1, 2.12, Z0 + 0.08], [D.x1 + 0.1, 1.5, Z0 + 0.07]]} />
      {/* steel shelving along the back wall (left): paint, Christmas boxes, totes */}
      <group position={[-1.38, 0, Z0 + 0.3]}>
        {[-0.84, 0.84].map((x) => [-0.22, 0.22].map((z) => <mesh key={`${x}${z}`} geometry={g.up} material={m.steel} position={[x, 1.05, z]} castShadow />))}
        {[0.22, 0.72, 1.22, 1.72].map((y) => <mesh key={y} geometry={g.sh} material={m.steel} position={[0, y, 0]} castShadow receiveShadow />)}
        {/* shelf 1 (low): totes */}
        <Tote pos={[-0.44, 0.235, 0]} /><Tote pos={[0.2, 0.235, 0]} col="#6da35c" lid="#e8c13a" size={[0.54, 0.34, 0.38]} />
        {/* shelf 2: paint cans */}
        {[["#e8453c", -0.7], ["#3a78d8", -0.5], ["#f4c13a", -0.3], ["#3aa86b", -0.1], ["#f1ebdd", 0.1]].map(([c, x], i) => <PaintCan key={i} pos={[x as number, 0.735, -0.05 + (i % 2) * 0.08]} col={c as string} seed={i + 1} rotY={i} open={i === 2} />)}
        <XBox pos={[0.5, 0.735, 0]} size={[0.5, 0.3, 0.4]} what="ORNAMENTS" seed={2} rotY={0.04} />
        {/* shelf 3: Christmas boxes */}
        <XBox pos={[-0.45, 1.235, 0]} size={[0.55, 0.34, 0.4]} what="LIGHTS" seed={3} rotY={-0.03} />
        <XBox pos={[0.15, 1.235, 0]} size={[0.5, 0.3, 0.4]} what="STOCKINGS" seed={4} />
        <Tote pos={[0.62, 1.235, 0]} col="#cf5b4b" lid="#2f7a46" size={[0.3, 0.26, 0.36]} />
        {/* shelf 4 (top): a wreath box + a coiled hose + a toolbox */}
        <XBox pos={[-0.4, 1.735, 0]} size={[0.6, 0.18, 0.5]} what="WREATH" seed={5} />
        <mesh material={m.green} position={[0.3, 1.82, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[0.15, 0.04, 8, 24]} /></mesh>
        <mesh material={std("#c4372e", 0.5)} position={[0.66, 1.795, 0.02]} castShadow><boxGeometry args={[0.28, 0.13, 0.16]} /></mesh>
      </group>
      <LightString pts={[[-1.75, 1.97, Z0 + 0.36], [-1.9, 1.7, Z0 + 0.5], [-2.0, 1.45, Z0 + 0.6], [-2.0, 1.2, Z0 + 0.65]]} n={9} />

      {/* pegboard + tools on the back wall between the shelves and the extinguisher */}
      <mesh geometry={g.peg} material={m.pegM} position={[-0.12, 1.55, Z0 + 0.008]} />
      {/* the extinguisher sign + the extinguisher by the door */}
      <mesh geometry={g.sign} material={m.signM} position={[G15.ext[0], 1.35, Z0 + 0.016]} />
      <Extinguisher pos={[G15.ext[0], 0, G15.ext[2]]} />

      {/* right wall: the workbench, a calendar-ish window, the bike */}
      <group position={[X1 - 0.34, 0, -0.6]} rotation-y={-Math.PI / 2}>
        <mesh geometry={g.top} material={m.wood} position={[0, 0.9, 0]} castShadow receiveShadow />
        <mesh geometry={g.leg} material={m.bench} position={[-0.88, 0.44, 0]} castShadow />
        <mesh geometry={g.leg} material={m.bench} position={[0.88, 0.44, 0]} castShadow />
        <mesh material={m.bench} position={[0, 0.3, 0]} castShadow><boxGeometry args={[1.8, 0.03, 0.5]} /></mesh>
        <Tote pos={[-0.4, 0.315, 0]} col="#d6a43a" lid="#3a3a40" size={[0.55, 0.32, 0.36]} /><Tote pos={[0.35, 0.315, 0]} col="#7a8ea6" lid="#3a3a40" size={[0.55, 0.3, 0.36]} />
        <PaintCan pos={[-0.7, 0.925, 0.1]} col="#3a78d8" seed={9} open /><PaintCan pos={[-0.55, 0.925, 0.0]} col="#e8453c" seed={10} rotY={1} />
        <mesh material={std("#c4372e", 0.5)} position={[0.4, 0.99, 0]} castShadow><boxGeometry args={[0.36, 0.14, 0.16]} /></mesh>
        <mesh material={m.black} position={[0.74, 0.96, 0.1]} castShadow><boxGeometry args={[0.1, 0.07, 0.1]} /></mesh>
      </group>
      <mesh geometry={g.win} material={m.glass} position={[X1 - 0.004, 1.7, -0.6]} rotation-y={-Math.PI / 2} />
      <Bike pos={[2.0, 0, 1.6]} rotY={Math.PI / 2 + 0.15} />
      {/* left wall: a rake / broom leaning, a laundry basket of wrapping paper */}
      <group position={[X0 + 0.12, 0, 0.3]} rotation={[0, 0, -0.08]}>
        <mesh geometry={g.broom} material={m.broom} position={[0, 0.74, 0]} scale={[1, 1.55, 1]} castShadow />
        <mesh geometry={g.bristle} material={m.bristle} position={[0, 0.07, 0]} rotation-y={Math.PI / 2} castShadow />
      </group>
      <mesh geometry={g.basket} material={m.basket} position={[X0 + 0.32, 0.15, 1.3]} rotation-y={0.2} castShadow receiveShadow />

      {/* Christmas boxes + a tree box on the floor, back-left corner and beside the shelves */}
      <XBox pos={[-1.25, 0, Z0 + 0.45]} size={[0.5, 0.38, 0.4]} what="TREE" seed={6} rotY={0.12} />
      <XBox pos={[-1.25, 0.38, Z0 + 0.45]} size={[0.44, 0.3, 0.36]} what="WRAP" seed={7} rotY={-0.2} />
      <XBox pos={[-0.85, 0, Z0 + 0.7]} size={[0.42, 0.34, 0.34]} what="CARDS" seed={8} rotY={-0.1} />
      <mesh material={m.green} position={[-1.15, 0.05, Z0 + 1.05]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.06, 0.06, 0.9, 12]} /></mesh>
      <LightString pts={[[-0.85, 0.34, Z0 + 0.72], [-0.75, 0.2, Z0 + 0.9], [-0.62, 0.05, Z0 + 1.0], [-0.5, 0.015, Z0 + 0.9], [-0.42, 0.015, Z0 + 0.72]]} n={10} />

      {/* the car's nose: at the left, front toward the camera */}
      <Car pos={[-1.55, 0, -1.8]} />

      {/* the ceiling strip lights: a visible housing + tube + the lights it throws */}
      {[-0.7, 0.9].map((x, i) => (
        <group key={i} position={[x, H - 0.05, -0.4 - i * 0.2]}>
          <mesh geometry={g.strip} material={m.housing} />
          <NoInk><mesh geometry={g.tube} material={m.tubeM} position={[0, -0.034, 0]} rotation-z={Math.PI / 2} scale={[1, 1.05, 1]} /></NoInk>
          <pointLight position={[0, -0.25, 0]} color="#e6efff" intensity={5.2 * stripOn} distance={0} decay={1.7} />
        </group>
      ))}
      <pointLight position={[1.4, 1.6, 1.2]} color="#ffe3bd" intensity={0.4} distance={4} decay={2} />
    </group>
  );
};
