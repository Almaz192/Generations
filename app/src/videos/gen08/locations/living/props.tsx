// Video 08 living room (agent A): hand props for the stand-in cards (until cast8 draws them in the poses):
//   <Newspaper8> — a broadsheet folded in half, lowered in a seated man's lap (front page up toward him, the sports
//                  page facing the camera), a gentle V fold; <Phone8> — a phone held in the lap, screen toward its owner.
//   heldFrame(at, yaw, tilt) — the quaternion of a flat thing held in front of a seated person (screen / page facing him,
//                  tilted back by `tilt` rad from vertical); `yaw` = the person's facing (rotY).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { newsPage, bouquetTex } from "./draw";
import { spriteMat } from "./ots";

export function heldFrame(yaw: number, tilt: number) {
  const fw = [Math.sin(yaw), Math.cos(yaw)];
  const n = new THREE.Vector3(-fw[0] * Math.cos(tilt), Math.sin(tilt), -fw[1] * Math.cos(tilt));
  const up = new THREE.Vector3(fw[0] * Math.sin(tilt), Math.cos(tilt), fw[1] * Math.sin(tilt));
  const x = new THREE.Vector3().crossVectors(up, n);
  return { q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, n)), n, up };
}

/** the folded paper: 0.34 m wide (half a broadsheet), 0.24 m tall, V-folded along its vertical middle */
export const Newspaper8: React.FC<{ pos: V3; yaw: number; tilt?: number; fold?: number }> = ({ pos, yaw, tilt = 0.6, fold = 0.35 }) => {
  const m = useMemo(() => ({
    a: new THREE.MeshStandardMaterial({ map: newsPage(0), roughness: 0.95, side: THREE.DoubleSide }),
    b: new THREE.MeshStandardMaterial({ map: newsPage(1), roughness: 0.95, side: THREE.DoubleSide }),
  }), []);
  const q = heldFrame(yaw, tilt).q, W = 0.17, H = 0.24;
  // two leaves hinged at the centre line, opened toward him by `fold` rad each; the camera sees their backs (the sports page)
  return (
    <group position={pos} quaternion={q}>
      {[-1, 1].map((s) => (
        <group key={s} rotation-y={-s * fold}>
          <mesh material={m.b} position={[s * W / 2, 0, -0.001]} rotation-y={Math.PI} castShadow><planeGeometry args={[W, H]} /></mesh>
          <mesh material={m.a} position={[s * W / 2, 0, 0.001]}><planeGeometry args={[W, H]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** a phone held in the lap, its screen facing him (we see its case); a faint screen glow on his face */
export const Phone8: React.FC<{ pos: V3; yaw: number; tilt?: number; caseColor?: string }> = ({ pos, yaw, tilt = 0.7, caseColor = "#2b3440" }) => {
  const g = useMemo(() => new RoundedBoxGeometry(0.072, 0.148, 0.009, 3, 0.008), []);
  const m = useMemo(() => ({ c: new THREE.MeshStandardMaterial({ color: caseColor, roughness: 0.5 }), s: new THREE.MeshBasicMaterial({ color: "#cfe0ff", toneMapped: false }) }), [caseColor]);
  const { q } = heldFrame(yaw, tilt);
  return (
    <group position={pos} quaternion={q}>
      <mesh geometry={g} material={m.c} castShadow />
      <NoInk><mesh material={m.s} position-z={0.0055}><planeGeometry args={[0.064, 0.136]} /></mesh></NoInk>
      <pointLight position={[0, 0, 0.25]} color="#dbe6ff" intensity={0.12} distance={0.8} decay={2} />
    </group>
  );
};

const _bq = new THREE.Object3D();
/** his bouquet in his fist: a drawn sprite (0.2 x 0.4 m) turned to `face` (the camera position), the grip at `grip` */
export const Bouquet8: React.FC<{ grip: V3; face: V3; wilt: 0 | 1; scale?: number; tilt?: number }> = ({ grip, face, wilt, scale = 1, tilt = 0 }) => {
  const mat = useMemo(() => spriteMat(bouquetTex(wilt), 1, "#fff4ea"), [wilt]);
  const W = 0.2 * scale, H = 0.4 * scale, gy = (0.5 - 470 / 512) * H;   // the grip's offset from the sprite centre
  _bq.position.set(grip[0], grip[1], grip[2]); _bq.up.set(0, 1, 0); _bq.lookAt(face[0], face[1], face[2]); _bq.rotateZ(tilt);
  const q = _bq.quaternion.clone();
  const off = new THREE.Vector3(0, -gy, 0).applyQuaternion(q);
  return <NoInk><mesh material={mat} position={[grip[0] + off.x, grip[1] + off.y, grip[2] + off.z]} quaternion={q} renderOrder={3}><planeGeometry args={[W, H]} /></mesh></NoInk>;
};
