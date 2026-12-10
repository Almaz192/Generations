// Video 07 (agent B): paper on the 1986 kitchen table. NoteSheet = the sick note (pencilled sentence word by word, then
// the signature in blue ballpoint), SigPage = the notebook page FULL of practised "Linda Miller"s, CerealBowl = her bowl
// and spoon. Paper lies upright for the CAMERA (stage convention: the viewer reads it; over her shoulder it is also the
// right way up for her). Page = 0.216 x 0.279 m, 3 mm above the table, with a paper edge under it.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { useStage } from "../../../../engine/context";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std } from "../../../gen03/locations/rooms/crt";
import { PAGE, noteSheet, sigPage } from "./draw86";

const [PW, PH] = PAGE.m;
/** a point of the page texture (px, 1024 x 1324) on the table: `at` = page centre, `th` = page rotation (NoteSheet's rotY) */
export function onPage(u: number, v: number, at: V3, th: number): V3 {
  const lx = (u / PAGE.w - 0.5) * PW, ly = (0.5 - v / PAGE.h) * PH;
  return [at[0] + lx * Math.cos(th) - ly * Math.sin(th), at[1] + 0.0036, at[2] - (lx * Math.sin(th) + ly * Math.cos(th))];
}

const Leaf: React.FC<{ pos: V3; rotY: number; map: THREE.Texture | null; edge?: string }> = ({ pos, rotY, map, edge = "#ece7d8" }) => {
  const mats = useMemo(() => ({ top: new THREE.MeshStandardMaterial({ roughness: 0.88 }), edge: std(edge, 0.9) }), [edge]);
  mats.top.map = map;
  return (
    <NoInk>
      <group position={[pos[0], pos[1], pos[2]]} rotation-y={rotY}>
        <mesh material={mats.edge} position-y={0.0012} castShadow receiveShadow><boxGeometry args={[PW, 0.0024, PH]} /></mesh>
        <mesh material={mats.top} position-y={0.0026} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[PW, PH]} /></mesh>
      </group>
    </NoInk>
  );
};

/** the sick note being written (`chars` of the sentence, `sig` 0..1 of the signature); rotY: world rotation of the page about y
 *  (positive = turned counter-clockwise seen from above, like a slightly crooked writing sheet) */
export const NoteSheet: React.FC<{ pos: V3; rotY?: number; chars: number; sig: number }> = ({ pos, rotY = 0, chars, sig }) => {
  const f = useStage().f;
  const tex = noteSheet(chars, sig, f);
  return <Leaf pos={pos} rotY={rotY} map={tex} />;
};
/** the notebook page of practised signatures on a blue spiral-less notebook cover */
export const SigPage: React.FC<{ pos: V3; rotY?: number; upright?: boolean }> = ({ pos, rotY = 0, upright = false }) => {
  const tex = sigPage();
  const cover = useMemo(() => std("#2f4f93", 0.7), []);
  if (upright) {                  // propped up facing the camera, leaning back 17 deg on the cereal box behind it (bottom edge on the table at pos)
    const lean = 0.3, th = Math.PI / 2 - lean, h = PH / 2;
    const c: V3 = [pos[0], pos[1] + h * Math.sin(th) + 0.003, pos[2] - h * Math.cos(th)];
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 });
    return (
      <NoInk>
        <group position={c} rotation={[th, rotY, 0]}>
          <mesh material={std("#e6e0cd", 0.9)} position-y={-0.0013} rotation-x={-Math.PI / 2}><boxGeometry args={[PW + 0.006, PH + 0.006, 0.0024]} /></mesh>
          <mesh material={mat} rotation-x={-Math.PI / 2} position-y={0.0003}><planeGeometry args={[PW, PH]} /></mesh>
        </group>
      </NoInk>
    );
  }
  return (
    <group>
      <NoInk>
        <group position={pos} rotation-y={rotY}>
          <mesh material={cover} position-y={-0.0004} castShadow receiveShadow><boxGeometry args={[PW + 0.012, 0.0024, PH + 0.012]} /></mesh>
        </group>
      </NoInk>
      <Leaf pos={[pos[0], pos[1] + 0.0016, pos[2]]} rotY={rotY} map={tex} edge="#e6e0cd" />
    </group>
  );
};

/** her cereal bowl with a little milk and a spoon (a few loops floating), at `pos` on the table */
export const CerealBowl: React.FC<{ pos: V3; spoon?: boolean }> = ({ pos, spoon = true }) => {
  const g = useMemo(() => ({ bowl: new THREE.SphereGeometry(0.095, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), milk: new THREE.CircleGeometry(0.083, 28), ring: new THREE.TorusGeometry(0.011, 0.005, 6, 12), spoon: new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6), bowlS: new THREE.SphereGeometry(0.022, 10, 6) }), []);
  const m = useMemo(() => ({ bowl: std("#f2ede0", 0.35, 0, { side: THREE.DoubleSide }), band: std("#4f7fc4", 0.4), milk: std("#f6f4ee", 0.3), loop: std("#e8a23a", 0.7), steel: std("#c9ccd0", 0.25, 0.9) }), []);
  const loops = [[0.0, 0.02, 0.2], [0.04, -0.02, 1.0], [-0.04, 0.0, 2.0], [0.02, 0.05, 0.5], [-0.02, -0.05, 1.5], [0.05, 0.03, 0.9]] as [number, number, number][];
  return (
    <group position={pos}>
      <mesh geometry={g.bowl} material={m.bowl} position-y={0.095} rotation-x={Math.PI} castShadow receiveShadow />
      <mesh material={m.band} position-y={0.07}><cylinderGeometry args={[0.0905, 0.0875, 0.016, 28, 1, true]} /></mesh>
      <mesh geometry={g.milk} material={m.milk} position-y={0.06} rotation-x={-Math.PI / 2} />
      {loops.map(([x, z, r], i) => <mesh key={i} geometry={g.ring} material={m.loop} position={[x, 0.063, z]} rotation={[-Math.PI / 2 + 0.1, 0, r]} />)}
      {spoon ? (
        <group position={[0.07, 0.08, 0.03]} rotation={[0.2, 0.5, -0.5]}>
          <mesh geometry={g.spoon} material={m.steel} rotation-z={Math.PI / 2} castShadow />
          <mesh geometry={g.bowlS} material={m.steel} position={[-0.09, 0, 0]} scale={[1.3, 0.35, 1]} castShadow />
        </group>
      ) : null}
    </group>
  );
};
