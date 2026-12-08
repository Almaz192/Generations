// Video 06, 2015 (agent D): the living room's open front (+z) ends at z = 2.4. When the camera backs out of the room
// (the ride, s10) it would see black void, so the room simply goes on: floor, two side walls and a ceiling to z = 9,
// matched to the 2015 finish (laminate, greige paint). Starts exactly at the room's edge (no overlap with its floor).
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import { TX, worldBox } from "../../../gen01/locations/house/kit";
import { ROOM } from "../living/layout";

export const RoomExtension: React.FC<{ z1?: number }> = ({ z1 = 9.5 }) => {
  const { x0: X0, x1: X1, z1: Z0, h: H } = { x0: ROOM.x0, x1: ROOM.x1, z1: ROOM.z1, h: ROOM.h };
  const L = z1 - Z0, W = X1 - X0;
  const floorM = usePBR(TX("laminate_floor_02", "arm", { color: "#b4aca0", repeat: [W / 1.7, L / 1.7], normalScale: 0.5 }));
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: "#d2cabe", normalScale: 0.3, repeat: [1, 1] }));
  const g = useMemo(() => ({ side: worldBox(0.12, H, L, 1), ceil: worldBox(W + 0.24, 0.1, L, 2) }), [H, L, W]);
  const m = useMemo(() => ({ ceil: new THREE.MeshStandardMaterial({ color: "#8a8478", roughness: 0.95 }) }), []);
  if (!floorM || !wallM) return null;
  const zc = (Z0 + z1) / 2;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[(X0 + X1) / 2, 0, zc]} material={floorM} receiveShadow><planeGeometry args={[W, L]} /></mesh>
      <mesh geometry={g.side} material={wallM} position={[X0 - 0.06, H / 2, zc]} receiveShadow />
      <mesh geometry={g.side} material={wallM} position={[X1 + 0.06, H / 2, zc]} receiveShadow />
      <mesh geometry={g.ceil} material={m.ceil} position={[(X0 + X1) / 2, H + 0.05, zc]} />
    </group>
  );
};
