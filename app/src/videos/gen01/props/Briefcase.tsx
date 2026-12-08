// The hero prop: a leather briefcase lying flat, front edge toward +z, hinge at the back. `open` 0..1 swings the lid
// back ~140 degrees and shows 8 layers x 12 bundles of $100 notes (about $960k: it really is "a million").
// Sizes in metres (a real case is ~46 x 33 x 10 cm). Glow: the note tops get a warm emissive lift for bloom.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../engine/assets";
import type { V3 } from "../../../engine/camera";
import { billSide, billTop } from "../paint";

const W = 0.5, D = 0.36, HB = 0.095, HL = 0.04;
const COLS = 6, ROWS = 2, BW = 0.068, BD = 0.158;   // bundle footprint (note 156 x 66 mm)

const LEATHER = { albedo: "textures/brown_leather/color.jpg", normal: "textures/brown_leather/normal_gl.jpg", arm: "textures/brown_leather/arm.jpg", repeat: [1.2, 1.2] as [number, number], color: "#f0cfb2" };

export type BriefcaseProps = {
  pos: V3;
  rotY?: number;          // radians
  open?: number;          // 0 closed .. 1 fully open
  glow?: number;          // 0..1 emissive lift of the money (bloom)
  squash?: number;        // landing squash 0..1 (scales y down, xz up a touch)
  scale?: number;
  empty?: boolean;        // no money inside
};

export const Briefcase: React.FC<BriefcaseProps> = ({ pos, rotY = 0, open = 0, glow = 0, squash = 0, scale = 1, empty = false }) => {
  const leather = usePBR(LEATHER);
  const mats = useMemo(() => {
    const top = new THREE.MeshStandardMaterial({ map: billTop(), roughness: 0.85, emissive: new THREE.Color("#fff2c0"), emissiveMap: billTop(), emissiveIntensity: 0 });
    const side = new THREE.MeshStandardMaterial({ map: billSide(), roughness: 0.9 });
    return {
      metal: new THREE.MeshStandardMaterial({ color: "#caa24c", metalness: 1, roughness: 0.32 }),
      lining: new THREE.MeshStandardMaterial({ color: "#8a2f35", roughness: 0.7 }),   // satin wine lining
      top, side,
      bundle: [side, side, top, side, side, side] as THREE.Material[],
    };
  }, []);
  const geo = useMemo(() => ({
    body: new RoundedBoxGeometry(W, HB, D, 3, 0.016),
    lid: new RoundedBoxGeometry(W, HL, D, 3, 0.014),
    bundle: new THREE.BoxGeometry(BW * 0.96, 0.08, BD * 0.97),
    handle: new THREE.TorusGeometry(0.055, 0.011, 8, 20, Math.PI),
    latch: new THREE.BoxGeometry(0.035, 0.03, 0.012),
    lining: new THREE.PlaneGeometry(W - 0.03, D - 0.03),
  }), []);
  mats.top.emissiveIntensity = glow * 2.6;   // bloom threshold is 2.0 HDR
  if (!leather) return null;
  const sy = 1 - squash * 0.18, sxz = 1 + squash * 0.06;
  const lidA = -open * 2.9;    // ~166 deg: the lid lies almost flat behind the money, never a slab in front of the legs
  return (
    <group position={pos} rotation-y={rotY} scale={[scale * sxz, scale * sy, scale * sxz]}>
      {/* body */}
      <mesh geometry={geo.body} material={leather} position-y={HB / 2} castShadow receiveShadow />
      {/* money (only visible once the lid moves) */}
      {!empty && open > 0.02 ? (
        <group position-y={HB - 0.04 + 0.003}>
          {Array.from({ length: COLS * ROWS }, (_, i) => {
            const c = i % COLS, r = Math.floor(i / COLS);
            return <mesh key={i} geometry={geo.bundle} material={mats.bundle} castShadow
              position={[(c - (COLS - 1) / 2) * BW, ((i * 37) % 5) * 0.0015, (r - 0.5) * BD]} rotation-y={(((i * 53) % 7) - 3) * 0.006} />;
          })}
        </group>
      ) : null}
      {empty && open > 0.02 ? <mesh geometry={geo.lining} material={mats.lining} rotation-x={-Math.PI / 2} position-y={HB - 0.006} /> : null}
      {/* latches + handle on the front face */}
      {[-0.13, 0.13].map((x) => <mesh key={x} geometry={geo.latch} material={mats.metal} position={[x, HB - 0.012, D / 2 + 0.004]} castShadow />)}
      <mesh geometry={geo.handle} material={leather} position={[0, HB * 0.55, D / 2 + 0.004]} rotation={[Math.PI / 2, 0, 0]} castShadow />
      {/* lid on its hinge */}
      <group position={[0, HB, -D / 2]} rotation-x={lidA}>
        <mesh geometry={geo.lid} material={leather} position={[0, HL / 2, D / 2]} castShadow receiveShadow />
        <mesh geometry={geo.lining} material={mats.lining} rotation-x={Math.PI / 2} position={[0, -0.001, D / 2]} />
      </group>
    </group>
  );
};

/** drop + slam + pop-open timeline for one case. Frames are absolute. Returns props to spread on <Briefcase>. */
export function caseAnim(f: number, slamAt: number, openAt: number, { height = 2.6, fall = 9 } = {}) {
  const t = (f - (slamAt - fall)) / fall;                       // 0..1 while falling
  const y = f < slamAt ? height * (1 - Math.min(1, Math.max(0, t)) ** 2) : 0;
  const since = f - slamAt;
  const squash = since >= 0 && since < 6 ? [1, 0.7, 0.35, -0.15, -0.05, 0][since] : 0;
  const ou = (f - openAt) / 7;
  const open = ou <= 0 ? 0 : ou >= 1 ? 1 : 1 + 0.06 * Math.sin(ou * Math.PI) - (1 - ou) ** 3;   // springy
  const glow = f < openAt ? 0 : Math.min(1, (f - openAt) / 6) * (0.7 + 0.3 * Math.sin((f - openAt) * 0.35));
  return { dy: y, squash, open: Math.max(0, open), glow, visible: f >= slamAt - fall };
}
