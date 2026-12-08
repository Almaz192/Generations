// Video 05, 2006: the locker hall with the queue to THE computer lab (agent C). Video 04's Hallway07 as is (blue
// lockers, cream block walls, GO TIGERS, waxed floor, troffers, the glass exit doors far away) re-dressed for the
// queue: a COMPUTER LAB flag sign over the classroom door on the right wall (z -12.4), a taped "LAB FULL! please wait
// in line" paper on the lockers beside it, backpacks dropped along the line. QUEUE = the soles of the kids in line
// (index 0 = first in line, at the door), along the right lockers toward the camera side (+z).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { Hallway07, HALL } from "../../../gen04/locations/school";
import { std, Backpack } from "../../../gen04/locations/school/parts";
import { labSign, waitSign } from "./draw";

const X1 = HALL.x1, LX = HALL.x1 - HALL.lockerD;
/** the lab door: the right-wall classroom door of Hallway07 (centre z) */
export const LAB_DOOR = { x: X1, z: -12.4 };
/** the kids in line (soles): 0 = first, beside the door; a little zig-zag, some leaning closer to the lockers; a
 *  wider gap after the second kid keeps the third out of the end frame (no face cut by the right edge) */
export const QUEUE: V3[] = Array.from({ length: 12 }, (_, i) => [1.06 + ((i * 7) % 3) * 0.06 - (i % 4 === 3 ? 0.12 : 0), 0, -11.05 + i * 0.78 + (i >= 2 ? 0.3 : 0) + ((i * 5) % 3) * 0.05] as V3);

export const Hall06: React.FC<{ f?: number; rig?: boolean }> = ({ f = 0, rig = true }) => {
  const m = useMemo(() => ({
    sign: new THREE.MeshStandardMaterial({ map: labSign(), roughness: 0.5 }), arm: std("#8a8e94", 0.35, 0.7), edge: std("#16284e", 0.5),
    wait: new THREE.MeshStandardMaterial({ map: waitSign(), roughness: 0.8 }), tape: new THREE.MeshStandardMaterial({ color: "#f4eed8", roughness: 0.5, transparent: true, opacity: 0.7 }),
  }), []);
  const sz = LAB_DOOR.z + 0.85, sy = 2.42, sw = 0.62, sh = 0.2, sx = X1 - 0.08 - sw / 2;
  return (
    <group>
      <Hallway07 f={f} rig={rig} />
      {/* the flag sign: a metal arm from the wall, the double-sided plate (text on both faces) */}
      <mesh material={m.arm} position={[X1 - 0.05, sy + sh / 2 + 0.03, sz]}><boxGeometry args={[0.1, 0.02, 0.02]} /></mesh>
      <mesh material={m.arm} position={[(X1 - 0.05 + sx - sw / 2) / 2 + 0.02, sy + sh / 2 + 0.03, sz]}><boxGeometry args={[X1 - 0.05 - (sx - sw / 2), 0.015, 0.015]} /></mesh>
      <mesh material={m.edge} position={[sx, sy, sz]} castShadow><boxGeometry args={[sw, sh, 0.02]} /></mesh>
      <NoInk>
        <mesh material={m.sign} position={[sx, sy, sz + 0.0105]}><planeGeometry args={[sw - 0.01, sh - 0.01]} /></mesh>
        <mesh material={m.sign} position={[sx, sy, sz - 0.0105]} rotation-y={Math.PI}><planeGeometry args={[sw - 0.01, sh - 0.01]} /></mesh>
      </NoInk>
      {/* LAB FULL paper taped on the locker doors right next to the door recess */}
      <group position={[LX - 0.012, 1.42, LAB_DOOR.z + 1.02]} rotation={[0, -Math.PI / 2, 0.04]}>
        <mesh material={m.wait}><planeGeometry args={[0.22, 0.286]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.tape} position={[s * 0.09, 0.13, 0.002]} rotation-z={s * 0.6}><planeGeometry args={[0.06, 0.022]} /></mesh>)}
      </group>
      {/* backpacks dropped along the line (against the lockers) */}
      {[[1, "#c84a3a"], [4, "#2a2a30"], [6, "#3a5a9a"], [9, "#2a8a7a"]].map(([i, c]) => {
        const q = QUEUE[i as number];
        return <Backpack key={i as number} pos={[LX - 0.16, 0, q[2] - 0.32]} rot={[0, -Math.PI / 2 + ((i as number) % 2 ? 0.4 : -0.3), 0.06]} color={c as string} scale={0.85} seed={(i as number) + 2} />;
      })}
    </group>
  );
};
