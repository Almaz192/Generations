// Video 08 (agent D): the 2002 FAMILY ROOM = video 03's kitchen (open plan, butter-yellow walls, honey-oak kitchen with the
// cordless phone's base on the peninsula) with the family computer corner in front of it: a blue wool rug, the oak desk
// + beige PC (pc02.tsx), an old couch + VHS shelf along the left wall, a family photo, a plant. Evening: the dome light
// is dimmed a little and the CRT glow lights the corner. Mom stands behind the peninsula (MOM02), the handset sits in
// its base until she picks it up (`handset`).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Kitchen02 } from "../../../gen03/locations/rooms/kitchen02";
import { OldCouch, VHSShelf, familyPhoto } from "../../../gen03/locations/rooms/living02";
import { Frame } from "../../../gen03/locations/rooms/furniture";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { K02 } from "../../../gen03/locations/rooms/layout";
import { Model } from "../../../gen01/locations/house/kit";
import type { V3 } from "../../../../engine/camera";
import { Pc02 } from "./pc02";
import type { Pc02Props } from "./pc02";

export const MOM02: V3 = [0.58, 0, -1.3];           // soles behind the peninsula
export const MOM_LIGHT = K02.light.mom;

const Rug: React.FC = () => {
  const wool = useCloth("curly_teddy_natural", "#7d93b8", 3, 2.4, { normalScale: 0.8 });
  const m = useMemo(() => ({ edge: new THREE.MeshStandardMaterial({ color: "#c9b88e", roughness: 0.95 }) }), []);
  const g = useMemo(() => ({ rug: new RoundedBoxGeometry(3.2, 0.014, 2.3, 2, 0.006), edge: new RoundedBoxGeometry(3.3, 0.01, 2.4, 2, 0.004) }), []);
  if (!wool) return null;
  return (
    <group position={[1.15, 0, 1.5]}>
      <mesh geometry={g.edge} material={m.edge} position-y={0.005} receiveShadow />
      <mesh geometry={g.rug} material={wool} position-y={0.012} receiveShadow />
    </group>
  );
};

/** the cordless handset standing in its base (before Mom picks it up) */
const Handset: React.FC = () => {
  const m = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#c8c6be", roughness: 0.4 }), dark: new THREE.MeshStandardMaterial({ color: "#2a2a2e", roughness: 0.5 }) }), []);
  const g = useMemo(() => new RoundedBoxGeometry(0.045, 0.15, 0.028, 3, 0.012), []);
  const p = K02.dock;
  return (
    <group position={[p[0], p[1] + 0.09, p[2] - 0.012]} rotation-x={-0.16}>
      <mesh geometry={g} material={m.body} castShadow />
      <mesh material={m.dark} position={[0, 0.03, 0.0145]}><boxGeometry args={[0.03, 0.05, 0.002]} /></mesh>
    </group>
  );
};

export type Family02Props = Pc02Props & { handset?: boolean; dome?: number };
export const Family02: React.FC<Family02Props> = ({ handset = true, dome = 0.8, ...pc }) => (
  <group>
    <Kitchen02 light={dome} />
    <Rug />
    <Pc02 {...pc} />
    {handset ? <Handset /> : null}
    <group position={[-2.3, 0, 1.3]} rotation-y={Math.PI / 2}><OldCouch pos={[0, 0, 0]} /></group>
    <VHSShelf pos={[-2.62, 0, -0.05]} rotY={Math.PI / 2} />
    <Frame pos={[-2.79, 1.5, 2.1]} rotY={Math.PI / 2} w={0.34} h={0.44} map={familyPhoto()} frame="#6a4a2a" />
    <Frame pos={[2.79, 1.55, 2.2]} rotY={-Math.PI / 2} w={0.34} h={0.44} map={familyPhoto()} frame="#4a3422" />
    <Model path="models/potted_plant_04/potted_plant_04.glb" pos={[-1.2, 0, 2.9]} scale={1.1} />
  </group>
);
void MOM02;
