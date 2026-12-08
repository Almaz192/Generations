// Video 05, the hook dollhouse (agent B): the house itself — a cut-away casing (plinth, floor slabs with a wood trim
// line, thick side walls, a gable roof with a round attic window) holding the five era rooms (each at its floor's
// x offset), standing on a playroom floor in front of a dusky wall. ONE light rig + ONE environment for the whole shot (the rooms come in `lite`: no rig,
// no env, no extra lights). Layout: layout.ts.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { SchoolEnv, EnvSpot } from "../../../gen04/locations/school/parts";
import { Kitchen62 } from "../kitchen62";
import { Lab06 } from "../school06";
import { Bedroom26 } from "../alpha26";
import { LibraryBay86, Bay17 } from "./bays";
import { FLOORS, HOUSE, EAVES_Y, DOLL_RIG, FloorId } from "./layout";

const { w: W, d: D, plinth: PL, slab: SL, roofH: RH, eave: EV } = HOUSE;

/** the casing: slabs + side fills (front faces 1 cm proud of the rooms' cut edges), plinth, side siding, trim lines */
const Casing: React.FC = () => {
  const m = useMemo(() => ({ cut: std("#f2e8d6", 0.78), trim: std("#7e5236", 0.55), side: std("#b9cfe2", 0.8), plinth: std("#5a3c2c", 0.6), gable: std("#f4ead8", 0.8), shingle: std("#9a4434", 0.85), attic: std("#283252", 0.5), lamp: glow("#ffd9a0", 1.2) }), []);
  const geo = useMemo(() => {
    const b = new Build(), zc = (0.01 - D) / 2, dd = D + 0.01;
    b.box("plinth", W + 0.3, PL - 0.01, D + 0.3, [0, (PL - 0.01) / 2, zc]);
    for (const f of FLOORS) {
      const top = f.base + f.h, xi = f.w / 2 + 0.02;
      // side fills (thick dollhouse walls: from the room's side, which sits at f.dx, out to the casing) and the slab above
      for (const s of [-1, 1]) { const x0 = f.dx + s * xi, fw = W / 2 - s * x0; b.box("cut", fw, f.h + 0.02, dd, [s * (W / 2 - fw / 2), f.base + f.h / 2, zc]); }
      b.box("cut", W, SL - 0.02, dd, [0, top + SL / 2, zc]);
      // a wood trim line along the slab front + the floor's sill
      b.box("trim", W + 0.02, 0.05, 0.02, [0, top + SL / 2, 0.02]);
      // pastel siding on the outside
      for (const s of [-1, 1]) b.box("side", 0.03, f.h + SL, D + 0.02, [s * (W / 2 + 0.015), f.base + (f.h + SL) / 2, zc]);
    }
    b.box("trim", W + 0.34, 0.06, 0.03, [0, PL - 0.03, 0.17]);
    return b.done();
  }, []);
  const roof = useMemo(() => {
    const hw = W / 2 + EV, sh = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, RH)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: D + 2 * EV, bevelEnabled: false });
    g.translate(0, 0, -D - EV);
    return g;
  }, []);
  const M: Record<string, THREE.Material> = { cut: m.cut, trim: m.trim, side: m.side, plinth: m.plinth };
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow receiveShadow />)}
      <mesh geometry={roof} material={[m.gable, m.shingle]} position={[0, EAVES_Y - 0.005, 0]} castShadow receiveShadow />
      {/* round attic window with a warm glow behind the cross */}
      <group position={[0, EAVES_Y + RH * 0.38, EV + 0.012]}>
        <mesh material={m.attic}><circleGeometry args={[0.3, 40]} /></mesh>
        <NoInk><mesh material={m.lamp} position={[0.06, -0.05, 0.002]}><circleGeometry args={[0.12, 24]} /></mesh></NoInk>
        <mesh material={m.gable} position-z={0.006}><boxGeometry args={[0.6, 0.04, 0.012]} /></mesh>
        <mesh material={m.gable} position-z={0.006}><boxGeometry args={[0.04, 0.6, 0.012]} /></mesh>
        <mesh material={m.trim} position-z={0.004}><torusGeometry args={[0.31, 0.03, 8, 40]} /></mesh>
      </group>
    </group>
  );
};

/** the playroom the dollhouse stands in: a wood floor and a dusky wall far behind */
const Playroom: React.FC = () => {
  const floor = useCloth("laminate_floor_02", "#b48a62", 10, 8, { roughnessValue: 0.5 });
  const wall = useMemo(() => std("#4c4560", 0.9), []);
  if (!floor) return null;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -2]} material={floor} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
      <mesh material={wall} position={[0, 12, -D - 3.5]} receiveShadow><planeGeometry args={[60, 30]} /></mesh>
    </group>
  );
};

const ENV_SPOTS: EnvSpot[] = [
  { c: "#fff2e0", k: 3.0, p: [-4, 12, 14], s: [6, 4, 0.1] },
  { c: "#fff6ea", k: 2.2, p: [0, 22, 4], s: [10, 0.1, 10] },
];

export type DollhouseProps = { f: number; lf: number; flip: number; rig?: boolean; rigOverrides?: RigProps };
/** the whole house; `flip` = cards flipped in the library drawer, `lf` = the shot's local frame (lab screens) */
export const Dollhouse: React.FC<DollhouseProps> = ({ lf, flip, rig = true, rigOverrides }) => {
  const at = (id: FloorId) => FLOORS.find((x) => x.id === id)!.origin as V3;
  return (
    <group>
      {rig ? <LookRig {...DOLL_RIG} {...rigOverrides} /> : null}
      <Playroom />
      <Casing />
      <group position={at("k62")}><Kitchen62 lite /></group>
      <group position={at("l86")}><LibraryBay86 flip={flip} /></group>
      <group position={at("lab06")}><Lab06 lite lf={lf} /></group>
      <group position={at("b17")}><Bay17 /></group>
      <group position={at("b26")}><Bedroom26 lite chairOut={1} /></group>
      {/* the one environment of the shot, written last */}
      <SchoolEnv id="doll05" min={[-W, 0, -D - 3.5]} max={[W, 24, 16]} base="#5a5068" floor="#9a7656" spots={ENV_SPOTS} intensity={0.45} />
    </group>
  );
};
