// Video 04, shot 3: the school entrance on a 1968 morning. The school (school.tsx, side "front") behind a lawn, a
// concrete walk from the steps to the public sidewalk (chalk hopscotch on it), a planting strip with street trees, the
// curb and the street with a 1960s finned sedan parked at the curb (gen03 cars, no badges). Lived-in: foundation
// shrubs, a flagpole with the flag stirring, a galvanised bike rack with three kids' bikes, a yellow SCHOOL sign, a
// trash can, a lunch box forgotten on the landing, big maples. Sun low in the east (+x), from the street side.
// Marks: marks.ts ENTRANCE; cameras: cams.ts OUT_CAMS.s3*.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import { Build, StreetSky, TX, V3, paint, std, NOINK_L, Trees, Shrubs, Bike, TrashCan, Car, CAR_COLORS, FarHouses, FarHouse, OUT_TIMES, hash, PM } from "./common";
import { SchoolBuilding, SCHOOL, SPECS } from "./school";
import { chalkHop, flagTex, schoolXing } from "./draw";

/** ground layout of the entrance (world metres; facade plane z = 0, street toward +z) */
export const GROUND68 = {
  walk: { x: 1.5, z0: 3.6, z1: 10 },      // walk half-width, from the steps to the sidewalk
  side: { z0: 10, z1: 11.6 },             // public sidewalk
  curb: 12.8, road: { z0: 12.95, z1: 22.5, y: -0.12 },
  flag: [-7.2, 0, 6.4] as V3,
  rack: [3.7, 0, 6.0] as V3,
  car: [-3.6, -0.12, 14.1] as V3,
};

// ---------------------------------------------------------------- ground
const Ground68: React.FC<{ grass: string }> = ({ grass }) => {
  const gm = usePBR(TX("grass004", "rough", { repeat: [1, 1], color: grass }));
  const asphalt = usePBR(TX("asphalt_04", "arm", { color: "#7a7876" }));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  useMemo(() => conc?.color.setRGB(1.55, 1.52, 1.46), [conc]);
  const geo = useMemo(() => {
    const b = new Build(), G = GROUND68;
    b.box("grass", 160, 0.02, 12.8 + 40, [0, -0.01, 12.8 - (12.8 + 40) / 2], [0, 0, 0], 1.6);    // lawn up to the curb (and behind)
    b.box("grass", 160, 0.02, 30, [0, -0.01, G.road.z1 + 1.6 + 15], [0, 0, 0], 1.6);                // across the street
    b.box("asphalt", 160, 0.02, G.road.z1 - G.road.z0 + 0.4, [0, G.road.y - 0.01, (G.road.z0 + G.road.z1) / 2], [0, 0, 0], 4);
    b.box("conc", 160, 0.18, 0.16, [0, -0.04, G.curb + 0.07], [0, 0, 0], 2.5);
    b.box("conc", 160, 0.18, 0.16, [0, -0.04, G.road.z1 + 0.08], [0, 0, 0], 2.5);
    for (let x = -60; x < 60; x += 1.5) b.box("conc", 1.486, 0.05, G.side.z1 - G.side.z0, [x + 0.75, 0.015, (G.side.z0 + G.side.z1) / 2], [0, 0, 0], 2.5);
    for (let x = -60; x < 60; x += 1.5) b.box("conc", 1.486, 0.05, 1.5, [x + 0.75, 0.015, G.road.z1 + 1.2], [0, 0, 0], 2.5);
    b.box("conc", 2 * G.walk.x, 0.05, G.walk.z1 - G.walk.z0, [0, 0.015, (G.walk.z0 + G.walk.z1) / 2], [0, 0, 0], 2.5);
    b.box("conc", 2.0, 0.05, 2.4, [G.rack[0], 0.016, G.rack[2]], [0, 0, 0], 2.5);                     // bike-rack pad
    b.box("conc", 2.2, 0.06, 2.2, [G.flag[0], 0.02, G.flag[2]], [0, 0, 0], 2.5);                      // flagpole base
    // foundation planting beds (mulch) along both wings
    for (const sx of [-1, 1]) b.box("mulch", 18.6, 0.03, 1.5, [sx * (SCHOOL.pav.x + 9.4), 0.0, 0.75]);
    for (const sx of [-1, 1]) b.box("mulch", 2.4, 0.03, 1.1, [sx * (SCHOOL.landing.x + 1.6), 0.0, SCHOOL.pav.z + 0.55]);
    return b.done();
  }, []);
  const mulch = useMemo(() => paint("#4a3626", 1), []);
  if (!gm || !asphalt || !conc) return null;
  const m: Record<string, THREE.Material> = { grass: gm, asphalt, conc, mulch };
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} receiveShadow castShadow={k === "conc"} />)}</group>;
};

// ---------------------------------------------------------------- props
/** galvanised school bike rack (a run of hoops on two rails), length along x */
export const BikeRack: React.FC<{ pos: V3; n?: number; rotY?: number }> = ({ pos, n = 6, rotY = 0 }) => {
  const g = useMemo(() => {
    const b = new Build(), L = (n - 1) * 0.36;
    for (const z of [-0.25, 0.25]) b.add("p", new THREE.CylinderGeometry(0.022, 0.022, L + 0.3, 8), [0, 0.04, z], [0, 0, Math.PI / 2]);
    for (let i = 0; i < n; i++) { const x = -L / 2 + i * 0.36; b.add("p", new THREE.TorusGeometry(0.25, 0.016, 6, 16, Math.PI), [x, 0.04, 0], [0, Math.PI / 2, 0]); }
    return b.done().p;
  }, [n]);
  return <mesh geometry={g} material={PM.galv} position={pos} rotation-y={rotY} castShadow receiveShadow />;
};

/** flagpole with a gold ball, halyard and the flag stirring in the morning breeze (vertices moved per frame) */
export const Flagpole: React.FC<{ pos: V3; h?: number }> = ({ pos, h = 9.5 }) => {
  const { f } = useStage();
  const flag = useMemo(() => new THREE.PlaneGeometry(1.7, 0.9, 18, 8), []);
  const base = useMemo(() => Float32Array.from(flag.attributes.position.array as Float32Array), [flag]);
  const mats = useMemo(() => ({ pole: std("#d8dcdc", 0.3, 0.8), ball: std("#d9b048", 0.25, 1), rope: paint("#e8e4d8", 0.8), flag: new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.85, side: THREE.DoubleSide }) }), []);
  // ripple: waves travel from the pole to the free end; amplitude grows along the flag
  const P = flag.attributes.position as THREE.BufferAttribute, t = f / 30;
  for (let i = 0; i < P.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1], u = (x + 0.85) / 1.7;
    P.setXYZ(i, x - 0.04 * u * u, y - 0.05 * u * u, Math.sin(u * 7.5 - t * 4.2 + y * 0.8) * 0.09 * u + Math.sin(u * 3.1 - t * 2.3) * 0.05 * u);
  }
  P.needsUpdate = true; flag.computeVertexNormals();
  return (
    <group position={pos}>
      <mesh material={mats.pole} position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.04, 0.075, h, 12]} /></mesh>
      <mesh material={mats.ball} position={[0, h + 0.08, 0]}><sphereGeometry args={[0.09, 14, 10]} /></mesh>
      <mesh material={mats.rope} position={[0.06, h / 2, 0]}><cylinderGeometry args={[0.006, 0.006, h, 4]} /></mesh>
      <mesh geometry={flag} material={mats.flag} position={[0.92, h - 0.55, 0]} castShadow />
    </group>
  );
};

/** yellow SCHOOL sign on a post (faces +x and toward the street at `rotY`) */
export const SchoolSign: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ post: PM.galv, face: new THREE.MeshStandardMaterial({ map: schoolXing(), transparent: true, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide }) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.post} position={[0, 1.2, -0.03]} castShadow><boxGeometry args={[0.06, 2.4, 0.04]} /></mesh>
      <mesh material={m.face} position={[0, 2.3, 0]} castShadow><planeGeometry args={[0.76, 0.9]} /></mesh>
    </group>
  );
};

/** a 1960s metal lunch box (domed lid, handle) */
export const LunchBox: React.FC<{ pos: V3; rotY?: number; color?: string }> = ({ pos, rotY = 0, color = "#c8463c" }) => {
  const g = useMemo(() => new Build().box("b", 0.2, 0.15, 0.1, [0, 0.075, 0]).add("b", new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14, 1, false, 0, Math.PI), [0, 0.15, 0], [0, 0, Math.PI / 2]).add("h", new THREE.TorusGeometry(0.04, 0.008, 6, 12, Math.PI), [0, 0.205, 0]).done(), []);
  const m = useMemo(() => ({ b: std(color, 0.35, 0.5), h: PM.black }), [color]);
  return <group position={pos} rotation-y={rotY}>{Object.entries(g).map(([k, gg]) => <mesh key={k} geometry={gg} material={(m as Record<string, THREE.Material>)[k]} castShadow receiveShadow />)}</group>;
};

/** a flat decal on the ground (transparent canvas), never outlined */
export const Decal: React.FC<{ map: THREE.Texture; pos: V3; size: [number, number]; rotY?: number; opacity?: number }> = ({ map, pos, size, rotY = 0, opacity = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map, transparent: true, opacity, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), [map, opacity]);
  return <mesh material={mat} position={pos} rotation={[-Math.PI / 2, 0, rotY]} layers={NOINK_L} renderOrder={1} receiveShadow><planeGeometry args={size} /></mesh>;
};

/** houses across the street (far, simple instanced), facing the school (-z) */
const ACROSS: FarHouse[] = [-46, -24, -2, 20, 42].map((x, i) => ({ pos: [x + (hash(i, 3) - 0.5) * 3, 0, 42 + hash(i, 5) * 2] as V3, rotY: Math.PI, v: i % 4, era: "e62", seed: 30 + i * 7 }));

export type Entrance68Props = { rig?: boolean; rigOverrides?: RigProps; doorOpen?: number; cars?: boolean };
/** the whole 1968 entrance set (light rig included unless rig={false}) */
export const Entrance68: React.FC<Entrance68Props> = ({ rig = true, rigOverrides, doorOpen, cars = true }) => {
  const T = OUT_TIMES.morning, G = GROUND68;
  const chalk = useMemo(() => chalkHop(1), []);
  const shrubs = useMemo(() => {
    const out: { pos: V3; s: V3 }[] = [];
    for (const sx of [-1, 1]) for (let i = 0; i < 12; i++) { const x = sx * (SCHOOL.pav.x + 1.0 + i * 1.55 + hash(i, sx + 4) * 0.3); out.push({ pos: [x, 0, 0.75 + hash(i, sx) * 0.15], s: [0.62 + hash(i, 7) * 0.2, 0.62 + hash(i, 8) * 0.25, 0.55] }); }
    for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) out.push({ pos: [sx * (SCHOOL.landing.x + 1.1 + i * 0.95), 0, SCHOOL.pav.z + 0.55], s: [0.55, 0.6, 0.5] });
    return out;
  }, []);
  return (
    <group>
      {rig ? <LookRig shadowSize={22} target={[0, 1.5, 4]} {...T.rig} {...rigOverrides} /> : null}
      <HDRI path="hdri/suburban_garden_1k.hdr" intensity={T.hdri} rotation={40} />
      <StreetSky {...T.sky} />
      <Ground68 grass={T.grass} />
      <SchoolBuilding side="front" era={68} doorOpen={doorOpen} />
      <Shrubs spots={shrubs} leaf="#4f7a40" />
      <Trees spots={[{ pos: [-13.5, 0, 6.5], scale: 1.35 }, { pos: [15.5, 0, 7.2], scale: 1.25 }, { pos: [-24, 0, 12.2], scale: 1.1 }, { pos: [9.5, 0, 12.2], scale: 1.0 }, { pos: [27, 0, 12.2], scale: 1.15 }, { pos: [-30, 0, 4], scale: 1.3 }, { pos: [31, 0, 3], scale: 1.2 }]} leaf={T.leaf} seeds={[3, 17, 29]} />
      <Trees spots={[{ pos: [-40, 0, 30], scale: 1.2 }, { pos: [-14, 0, 31], scale: 1.1 }, { pos: [6, 0, 30.5], scale: 1.25 }, { pos: [30, 0, 31], scale: 1.1 }]} leaf={T.leaf} seeds={[7, 19, 33]} shadows={false} />
      <FarHouses houses={ACROSS} />
      <Flagpole pos={G.flag} />
      <BikeRack pos={G.rack} n={6} rotY={Math.PI / 2} />
      <Bike pos={[G.rack[0] + 0.02, 0, G.rack[2] - 0.72]} rotY={0.04} color="#c03a2a" kind="kid" />
      <Bike pos={[G.rack[0] - 0.02, 0, G.rack[2] - 0.0]} rotY={Math.PI - 0.05} color="#4a8ab8" kind="kid" />
      <Bike pos={[G.rack[0] + 0.03, 0, G.rack[2] + 0.72]} rotY={0.02} color="#7ab89a" kind="kid" />
      <SchoolSign pos={[5.2, 0, 12.3]} rotY={-0.6} />
      <TrashCan pos={[-SCHOOL.landing.x - 0.75, 0, SCHOOL.landing.z1 + 1.9]} era="e62" />
      <LunchBox pos={[1.7, SPECS.front.fl1, 1.55]} rotY={0.4} />
      <Decal map={chalk} pos={[0.2, 0.045, 7.4]} size={[1.2, 2.4]} rotY={0.05} opacity={0.85} />
      {cars ? <>
        <Car era="e62" pos={G.car} rotY={0} color={CAR_COLORS.e62[0]} roof="#efe9dc" />
        <Car era="e62" pos={[9.5, -0.12, 14.1]} rotY={0} color={CAR_COLORS.e62[3]} roof="#f2ead8" />
        <Car era="e62" pos={[-17, -0.12, 21.2]} rotY={Math.PI} color={CAR_COLORS.e62[1]} roof="#efe9dc" />
      </> : null}
    </group>
  );
};
