// Video 04, shots 6 and 8: the schoolyard at recess, 1985, warm midday. Light-grey asphalt in front of the school's
// back wall (school.tsx side "yard": two floors of window banks with paper art, a steel double door with a canopy, a
// painted wall target), painted four-square courts (the girl stands in the middle of one: YARD.girl), painted
// hopscotch, chalk scribbles, a basketball hoop, monkey bars, a dome climber, a tetherball pole, a bench, a bike rack
// with BMX bikes, backpacks and lunch boxes along the wall, a red playground ball and a jump rope near the camera, a
// galvanised trash can, chain-link fence on three sides; beyond it a street, maples and simple 1980s houses.
// Facade plane z = 0, the yard runs to the fence at z = 30, x -30 .. 30. Marks: marks.ts YARD; cameras: cams.ts.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HDRI, usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import { Build, StreetSky, TX, V3, paint, std, tube, NoInk, NOINK_L, Trees, Shrubs, Bike, Hoop, TrashCan, Car, CAR_COLORS, FarHouses, FarHouse, OUT_TIMES, hash } from "./common";
import { SchoolBuilding } from "./school";
import { BikeRack, Decal, LunchBox } from "./entrance";
import { fourSquare, paintedHop, chalkYard, chainLink } from "./draw";

export const YARD_LAYOUT = {
  x0: -30, x1: 30, fence: 30, fenceH: 1.85,
  courts: [{ pos: [0, 0, 9.5] as V3, size: 3.6, rot: 0 }, { pos: [-8.2, 0, 12.4] as V3, size: 3.6, rot: 0.12 }],
  hop: { pos: [4.6, 0, 14.6] as V3, rot: -0.15 },
  chalk: { pos: [-2.8, 0, 15.6] as V3, rot: 0.1 },
  hoop: [-6.5, 0, 2.6] as V3,
  bars: { x0: 7.2, x1: 11.4, z: 5.0, h: 2.1 },
  dome: [-15.5, 0, 6.5] as V3,
  tether: [-12.5, 0, 18.5] as V3,
  rack: [16.5, 0, 1.4] as V3,
};
const Y = YARD_LAYOUT;

// ---------------------------------------------------------------- ground
const YardGround: React.FC<{ grass: string }> = ({ grass }) => {
  const asphalt = usePBR(TX("asphalt_04", "arm", { color: "#ffffff" }));
  const road = usePBR(TX("asphalt_04", "arm", { color: "#7a7672" }));
  const gm = usePBR(TX("grass004", "rough", { repeat: [1, 1], color: grass }));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  const seal = usePBR(TX("asphalt_04", "arm", { color: "#ffffff", repeat: [0.5, 0.5] }));
  useMemo(() => { conc?.color.setRGB(1.5, 1.47, 1.42); asphalt?.color.setRGB(1.28, 1.22, 1.14); seal?.color.setRGB(1.08, 1.04, 0.98); }, [conc, asphalt, seal]);
  const geo = useMemo(() => {
    const b = new Build();
    b.box("asphalt", Y.x1 - Y.x0 + 0.4, 0.04, Y.fence + 0.2, [0, -0.02, Y.fence / 2], [0, 0, 0], 4);
    b.box("grass", 200, 0.02, 200, [0, -0.04, 0], [0, 0, 0], 1.6);
    b.box("road", 200, 0.02, 8, [0, -0.08, Y.fence + 5.6], [0, 0, 0], 4);
    for (const z of [Y.fence + 1.5, Y.fence + 9.7]) b.box("conc", 200, 0.16, 0.16, [0, -0.04, z], [0, 0, 0], 2.5);
    for (let x = -60; x < 60; x += 1.5) b.box("conc", 1.486, 0.05, 1.4, [x + 0.75, 0.0, Y.fence + 11.0], [0, 0, 0], 2.5);
    // patched cracks in the asphalt (darker sealant strips)
    const r = (i: number, s: number) => hash(i, s);
    for (let i = 0; i < 7; i++) b.box("seal", 1.2 + r(i, 1) * 2.4, 0.006, 0.8 + r(i, 5) * 1.6, [-24 + r(i, 2) * 48, 0.003, 4 + r(i, 3) * 23], [0, (r(i, 4) - 0.5) * 0.3, 0]);
    return b.done();
  }, []);
  if (!asphalt || !road || !gm || !conc || !seal) return null;
  const m: Record<string, THREE.Material> = { asphalt, road, grass: gm, conc, seal };
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} receiveShadow castShadow={k === "conc"} layers={k === "seal" ? NOINK_L : undefined} />)}</group>;
};

// ---------------------------------------------------------------- chain-link fence (posts, top rail, mesh)
const ChainFence: React.FC = () => {
  const g = useMemo(() => {
    const b = new Build(), H = Y.fenceH;
    const runs: [V3, V3][] = [[[Y.x0, 0, Y.fence], [Y.x1, 0, Y.fence]], [[Y.x0, 0, 0.5], [Y.x0, 0, Y.fence]], [[Y.x1, 0, 0.5], [Y.x1, 0, Y.fence]]];
    const meshPos: number[] = [], meshUv: number[] = [];
    for (const [a, c] of runs) {
      const L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.ceil(L / 3);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = a[0] + (c[0] - a[0]) * t, z = a[2] + (c[2] - a[2]) * t, end = i === 0 || i === n;
        b.add("post", new THREE.CylinderGeometry(end ? 0.05 : 0.035, end ? 0.05 : 0.035, H + 0.08, 10), [x, (H + 0.08) / 2, z]);
        b.add("post", new THREE.SphereGeometry(end ? 0.06 : 0.045, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), [x, H + 0.08, z]);
      }
      b.add("post", tube([[a[0], H, a[2]], [c[0], H, c[2]]], 0.022, 2, 8, false));
      b.add("post", tube([[a[0], 0.08, a[2]], [c[0], 0.08, c[2]]], 0.006, 2, 4, false));   // bottom tension wire
      // mesh quad (two triangles), UV in tiles of 0.12 m
      const P = [[a[0], 0.04, a[2]], [c[0], 0.04, c[2]], [c[0], H, c[2]], [a[0], H, a[2]]], U = [[0, 0], [L / 0.12, 0], [L / 0.12, (H - 0.04) / 0.12], [0, (H - 0.04) / 0.12]];
      for (const k of [0, 1, 2, 0, 2, 3]) { meshPos.push(...P[k]); meshUv.push(...U[k]); }
    }
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute("position", new THREE.Float32BufferAttribute(meshPos, 3));
    mesh.setAttribute("uv", new THREE.Float32BufferAttribute(meshUv, 2));
    mesh.computeVertexNormals();
    return { post: b.done().post, mesh };
  }, []);
  const m = useMemo(() => {
    const t = chainLink(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return { post: std("#a9aeb0", 0.45, 0.7), mesh: new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 }) };
  }, []);
  return (
    <group>
      <mesh geometry={g.post} material={m.post} castShadow receiveShadow />
      <NoInk><mesh geometry={g.mesh} material={m.mesh} renderOrder={3} /></NoInk>
    </group>
  );
};

// ---------------------------------------------------------------- play equipment
/** overhead ladder (monkey bars) between two end ladders; painted blue rails, galvanised rungs */
const MonkeyBars: React.FC = () => {
  const g = useMemo(() => {
    const b = new Build(), { x0, x1, z, h } = Y.bars, w = 0.55;
    for (const x of [x0, x1]) for (const sz of [-1, 1]) b.add("blue", new THREE.CylinderGeometry(0.03, 0.03, h + 0.4, 10), [x, (h + 0.4) / 2 - 0.2, z + sz * w / 2]);
    for (const x of [x0, x1]) for (let y = 0.35; y < h - 0.1; y += 0.35) b.add("rung", new THREE.CylinderGeometry(0.016, 0.016, w, 8), [x + (x === x0 ? -0.02 : 0.02), y, z], [Math.PI / 2, 0, 0]);
    for (const sz of [-1, 1]) b.add("blue", tube([[x0, h, z + sz * w / 2], [x1, h, z + sz * w / 2]], 0.03, 2, 10, false));
    for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.32) b.add("rung", new THREE.CylinderGeometry(0.016, 0.016, w, 8), [x, h, z], [Math.PI / 2, 0, 0]);
    return b.done();
  }, []);
  const m = useMemo(() => ({ blue: paint("#2f62b0", 0.45, { metalness: 0.3 }), rung: std("#b8bcbe", 0.35, 0.8) }), []);
  return <group>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

/** geodesic dome climber (pipe edges of the upper half of a subdivided icosahedron), red / yellow */
const DomeClimber: React.FC<{ pos: V3; r?: number }> = ({ pos, r = 1.6 }) => {
  const g = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(r, 1), P = ico.attributes.position as THREE.BufferAttribute;
    const seen = new Set<string>(), b = new Build(), up = new THREE.Vector3(0, 1, 0);
    const key = (v: THREE.Vector3) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    for (let i = 0; i < P.count; i += 3) for (let k = 0; k < 3; k++) {
      const a = new THREE.Vector3().fromBufferAttribute(P, i + k), c = new THREE.Vector3().fromBufferAttribute(P, i + ((k + 1) % 3));
      if (a.y < -0.05 || c.y < -0.05) continue;
      const id = [key(a), key(c)].sort().join("|");
      if (seen.has(id)) continue;
      seen.add(id);
      const d = c.clone().sub(a), L = d.length(), mid = a.clone().add(c).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), e = new THREE.Euler().setFromQuaternion(q);
      b.add(Math.abs(a.y + c.y) < 1.0 ? "red" : "yellow", new THREE.CylinderGeometry(0.022, 0.022, L, 8), [mid.x, mid.y, mid.z], [e.x, e.y, e.z]);
    }
    return b.done();
  }, [r]);
  const m = useMemo(() => ({ red: paint("#c8402e", 0.45, { metalness: 0.3 }), yellow: paint("#e8b830", 0.45, { metalness: 0.3 }) }), []);
  return <group position={pos}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

/** tetherball: pole in a tyre-weighted base, rope, a yellow ball swinging slowly */
const Tetherball: React.FC<{ pos: V3 }> = ({ pos }) => {
  const { f } = useStage();
  const a = 0.5 * Math.sin(f / 30 * 1.6), top: V3 = [pos[0], 3.0, pos[2]], len = 1.6;
  const ball: V3 = [pos[0] + Math.sin(a) * len * 0.55, 3.0 - len * 0.95, pos[2] + Math.cos(a) * len * 0.3];
  const rope = useMemo(() => new THREE.CylinderGeometry(0.006, 0.006, 1, 4), []);
  const d = new THREE.Vector3(ball[0] - top[0], ball[1] - top[1], ball[2] - top[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const m = useMemo(() => ({ pole: std("#b0b4b6", 0.4, 0.7), ball: paint("#f2c830", 0.55), rope: paint("#efe8d8", 0.8), tyre: paint("#1e1e20", 0.9) }), []);
  return (
    <group>
      <mesh material={m.pole} position={[pos[0], 1.55, pos[2]]} castShadow><cylinderGeometry args={[0.035, 0.035, 3.1, 10]} /></mesh>
      <mesh material={m.tyre} position={[pos[0], 0.1, pos[2]]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.32, 0.11, 8, 18]} /></mesh>
      <mesh geometry={rope} material={m.rope} position={[(top[0] + ball[0]) / 2, (top[1] + ball[1]) / 2, (top[2] + ball[2]) / 2]} quaternion={q} scale={[1, L, 1]} />
      <mesh material={m.ball} position={ball} castShadow><sphereGeometry args={[0.11, 16, 12]} /></mesh>
    </group>
  );
};

/** an 80s nylon backpack (lying flat or leaning); colour */
export const Backpack: React.FC<{ pos: V3; rot?: V3; color: string; trim?: string }> = ({ pos, rot = [0, 0, 0], color, trim = "#1e1e22" }) => {
  const g = useMemo(() => new Build()
    .add("body", new RoundedBoxGeometry(0.3, 0.38, 0.13, 3, 0.05), [0, 0.19, 0])
    .add("pocket", new RoundedBoxGeometry(0.24, 0.15, 0.05, 2, 0.02), [0, 0.12, 0.08])
    .add("trim", tube([[-0.1, 0.36, -0.06], [-0.11, 0.2, -0.1], [-0.1, 0.04, -0.07]], 0.012, 8, 6))
    .add("trim", tube([[0.1, 0.36, -0.06], [0.11, 0.2, -0.1], [0.1, 0.04, -0.07]], 0.012, 8, 6))
    .add("trim", new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), [0, 0.38, 0]).done(), []);
  const m = useMemo(() => ({ body: paint(color, 0.8), pocket: paint(new THREE.Color(color).multiplyScalar(0.8).getStyle(), 0.8), trim: paint(trim, 0.8) }), [color, trim]);
  return <group position={pos} rotation={rot}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

/** a jump rope lying on the asphalt (wavy) with two wooden handles */
const JumpRope: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => {
    const pts: V3[] = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [t * 2.0 - 1.0, 0.012, Math.sin(t * 7.0) * 0.18 + Math.sin(t * 2.3) * 0.25] as V3; });
    return new Build().add("rope", tube(pts, 0.008, 60, 5)).add("handle", new THREE.CylinderGeometry(0.018, 0.02, 0.15, 8), [-1.07, 0.02, pts[0][2]], [0, 0, Math.PI / 2]).add("handle", new THREE.CylinderGeometry(0.018, 0.02, 0.15, 8), [1.07, 0.02, pts[13][2]], [0, 0, Math.PI / 2]).done();
  }, []);
  const m = useMemo(() => ({ rope: paint("#e85a8a", 0.7), handle: paint("#c8a060", 0.6) }), []);
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

/** the red rubber playground ball */
export const PlayBall: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => paint("#c8382a", 0.55), []);
  return <mesh material={m} position={[pos[0], pos[1] + 0.13, pos[2]]} castShadow receiveShadow><sphereGeometry args={[0.13, 20, 14]} /></mesh>;
};

/** a wooden bench (concrete legs) */
const Bench: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => new Build().box("wood", 1.8, 0.05, 0.36, [0, 0.45, 0]).box("wood", 1.8, 0.05, 0.12, [0, 0.45, 0.25]).box("leg", 0.1, 0.43, 0.4, [-0.7, 0.215, 0.06]).box("leg", 0.1, 0.43, 0.4, [0.7, 0.215, 0.06]).done(), []);
  const m = useMemo(() => ({ wood: paint("#8a6440", 0.75), leg: paint("#a8a49c", 0.9) }), []);
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

const BEYOND: FarHouse[] = [-52, -30, -8, 14, 36, 58].map((x, i) => ({ pos: [x + (hash(i, 3) - 0.5) * 4, 0, Y.fence + 26 + hash(i, 5) * 2] as V3, rotY: Math.PI, v: (i + 1) % 4, era: "e84", seed: 50 + i * 11 }));

export type Yard85Props = { rig?: boolean; rigOverrides?: RigProps; near?: boolean };
/** the whole 1985 schoolyard (light rig included unless rig={false}); near = the foreground clutter near the camera */
export const Schoolyard85: React.FC<Yard85Props> = ({ rig = true, rigOverrides, near = true }) => {
  const T = OUT_TIMES.midday;
  const tex = useMemo(() => ({ c1: fourSquare(1), c2: fourSquare(2), hop: paintedHop(2), chalk: chalkYard(3) }), []);
  return (
    <group>
      {rig ? <LookRig shadowSize={24} target={[0, 1, 9]} {...T.rig} {...rigOverrides} /> : null}
      <HDRI path="hdri/suburban_garden_1k.hdr" intensity={T.hdri} rotation={120} />
      <StreetSky {...T.sky} />
      <YardGround grass={T.grass} />
      <SchoolBuilding side="yard" era={85} />
      <Decal map={tex.c1} pos={[Y.courts[0].pos[0], 0.004, Y.courts[0].pos[2]]} size={[Y.courts[0].size, Y.courts[0].size]} rotY={Y.courts[0].rot} />
      <Decal map={tex.c2} pos={[Y.courts[1].pos[0], 0.004, Y.courts[1].pos[2]]} size={[Y.courts[1].size, Y.courts[1].size]} rotY={Y.courts[1].rot} />
      <Decal map={tex.hop} pos={[Y.hop.pos[0], 0.004, Y.hop.pos[2]]} size={[1.1, 3.3]} rotY={Y.hop.rot} />
      <Decal map={tex.chalk} pos={[Y.chalk.pos[0], 0.004, Y.chalk.pos[2]]} size={[3.0, 1.5]} rotY={Y.chalk.rot} opacity={0.9} />
      <ChainFence />
      <Hoop pos={Y.hoop} rotY={0} />
      <MonkeyBars />
      <DomeClimber pos={Y.dome} />
      <Tetherball pos={Y.tether} />
      <Bench pos={[-13, 0, 0.75]} />
      <BikeRack pos={Y.rack} n={7} />
      <Bike pos={[Y.rack[0] - 0.9, 0, Y.rack[2]]} rotY={Math.PI / 2} color="#e8402a" kind="bmx" />
      <Bike pos={[Y.rack[0] + 0.2, 0, Y.rack[2]]} rotY={-Math.PI / 2} color="#2a2a2e" kind="bmx" />
      <Bike pos={[Y.rack[0] + 0.9, 0, Y.rack[2]]} rotY={Math.PI / 2} color="#3a7ad8" kind="bmx" />
      <TrashCan pos={[6.1, 0, 0.9]} era="e84" />
      {/* backpacks and lunch boxes along the wall by the door */}
      <Backpack pos={[0.6, 0, 0.32]} rot={[-0.25, 0.2, 0]} color="#2a9a9a" />
      <Backpack pos={[1.15, 0, 0.3]} rot={[-0.2, -0.1, 0]} color="#7a4ab0" trim="#f2c23a" />
      <Backpack pos={[1.75, 0, 0.55]} rot={[-1.45, 0.4, 0]} color="#c8402a" />
      <Backpack pos={[5.6, 0, 0.35]} rot={[-0.22, 0.0, 0]} color="#2a3a6a" trim="#e85a8a" />
      <LunchBox pos={[2.2, 0, 0.45]} rotY={0.3} color="#3a6ac8" />
      <LunchBox pos={[0.15, 0, 0.6]} rotY={-0.5} color="#e8a23a" />
      {near ? <>
        <Backpack pos={[2.7, 0, 13.6]} rot={[-1.5, 0.9, 0]} color="#e85a8a" trim="#2a2a2e" />
        <Backpack pos={[-2.4, 0, 12.9]} rot={[-1.52, -0.6, 0]} color="#3a8a5a" />
        <PlayBall pos={[-1.6, 0, 13.4]} />
        <JumpRope pos={[1.4, 0, 12.4]} rotY={0.3} />
        <LunchBox pos={[-0.9, 0, 14.6]} rotY={0.8} color="#c8463c" />
      </> : null}
      <Shrubs spots={[{ pos: [-24, 0, 0.8], s: [1.2, 0.8, 0.7] }, { pos: [-21.5, 0, 0.8], s: [1.0, 0.7, 0.6] }, { pos: [22, 0, 0.8], s: [1.2, 0.8, 0.7] }]} leaf="#4f7a40" />
      <Trees spots={[{ pos: [-26, 0, 31], scale: 1.3 }, { pos: [-11, 0, 31.2], scale: 1.15 }, { pos: [5, 0, 31], scale: 1.35 }, { pos: [19, 0, 31.3], scale: 1.2 }, { pos: [33, 0, 14], scale: 1.3 }, { pos: [-33, 0, 12], scale: 1.25 }, { pos: [-34, 0, 24], scale: 1.1 }, { pos: [34, 0, 26], scale: 1.15 }]} leaf={T.leaf} seeds={[3, 17, 29]} />
      <Trees spots={[{ pos: [-40, 0, 50], scale: 1.2 }, { pos: [-18, 0, 51], scale: 1.1 }, { pos: [3, 0, 50], scale: 1.2 }, { pos: [25, 0, 51], scale: 1.1 }, { pos: [46, 0, 50], scale: 1.2 }]} leaf={T.leaf} seeds={[7, 19, 33]} shadows={false} />
      <FarHouses houses={BEYOND} />
      <Car era="e84" pos={[-14, -0.08, Y.fence + 3.0]} rotY={0} color={CAR_COLORS.e84[0]} />
      <Car era="e84" pos={[12, -0.08, Y.fence + 8.2]} rotY={Math.PI} color={CAR_COLORS.e84[1]} />
    </group>
  );
};
