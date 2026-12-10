// Video 08 / 1986: a reaching arm in 3D (stand-in for the missing 2D desk-pass poses). It grows from a kid card's shoulder
// to a hand that holds the note / pencil; sleeve + skin colours match the card. Two tapered limbs + elbow / shoulder /
// hand spheres, flat-lit, outlined by the world ink like every other 3D prop. All geometry is created in useMemo.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";

const Y = new THREE.Vector3(0, 1, 0);
const limbQ = (a: V3, b: V3) => new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize());
const len = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const mid = (a: V3, b: V3, t = 0.5): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const Limb: React.FC<{ a: V3; b: V3; r0: number; r1: number; m: THREE.Material }> = ({ a, b, r0, r1, m }) => {
  const L = Math.max(0.001, len(a, b)), q = useMemo(() => limbQ(a, b), [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh material={m} position={mid(a, b)} quaternion={q} castShadow><cylinderGeometry args={[r1, r0, L, 10, 1]} /></mesh>;
};

export type ArmProps = {
  shoulder: V3; hand: V3;
  skin: string; sleeve: string;
  bend?: V3;               // elbow offset from the shoulder-hand midpoint (default: down and out)
  r?: number;
};
export const Arm3: React.FC<ArmProps> = ({ shoulder, hand, skin, sleeve, bend = [0, -0.1, 0.0], r = 0.042 }) => {
  const m = useMemo(() => ({ skin: new THREE.MeshStandardMaterial({ color: skin, roughness: 0.75 }), sleeve: new THREE.MeshStandardMaterial({ color: sleeve, roughness: 0.85 }) }), [skin, sleeve]);
  const E = useMemo<V3>(() => { const c = mid(shoulder, hand); return [c[0] + bend[0], c[1] + bend[1], c[2] + bend[2]]; }, [shoulder[0], shoulder[1], shoulder[2], hand[0], hand[1], hand[2], bend[0], bend[1], bend[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const W = mid(E, hand, 0.55);   // where the sleeve ends on the forearm
  return (
    <group>
      <mesh material={m.sleeve} position={shoulder}><sphereGeometry args={[r * 1.18, 12, 10]} /></mesh>
      <Limb a={shoulder} b={E} r0={r * 1.15} r1={r * 1.1} m={m.sleeve} />
      <mesh material={m.sleeve} position={E}><sphereGeometry args={[r * 1.1, 12, 10]} /></mesh>
      <Limb a={E} b={W} r0={r * 1.1} r1={r * 1.0} m={m.sleeve} />
      <Limb a={W} b={hand} r0={r * 0.9} r1={r * 0.82} m={m.skin} />
      <mesh material={m.skin} position={hand}><sphereGeometry args={[r * 1.05, 12, 10]} /></mesh>
    </group>
  );
};
