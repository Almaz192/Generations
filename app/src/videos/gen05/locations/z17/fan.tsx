// Video 05, 2017 Gen Z (agent D): s12b "the whole class turned in the same mistake" — on video 04's oak teacher's desk
// (gen04 TeacherDesk, era e17, its own top dressing off) ~30 turned-in copies of HW 4.2 spread in one long overlapping
// row across the students' half of the top: every sheet shows its left strip (a different name, the same copied
// answers, red checks and the SAME red circle on #4), the top sheet (at the class's right end) whole. Behind them: the
// closed school laptop, a mug, a pencil cup, a red pen, a sticky pad.
//   <SheetFan desk={DESK} />          fanSheet(i) -> world pose of sheet i (0 = bottom, N-1 = top)
//   FAN: N, dx (strip width), the circle point of sheet i (fanCircle(i)) for cameras / focus
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { deskPoint, DESK, SchoolLaptop } from "../../../gen04/locations/props";
import type { DeskPose } from "../../../gen04/locations/props";
import { Mug } from "../../../gen03/locations/rooms/furniture";
import { std } from "../../../gen03/locations/rooms/crt";
import { worksheetTex, nameTag, NAME_TAG, SW, SH, SHEET_M, ansBox, CLASS_NAMES, CLASS_PENS, RED } from "./art";

const N = 30, DXS = 0.046;
const hs = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** sheet-design point (units) -> sheet-local metres (x right, y up the page) */
const sp = (x: number, y: number): [number, number] => [(x / SW - 0.5) * SHEET_M.w, (0.5 - y / SH) * SHEET_M.h];
export const FAN = { N, dx: DXS, names: CLASS_NAMES.slice(0, N) };

/** world pose of sheet i on a desk at `desk` (the class side of the desk = world +z when rotY = PI as in video 04):
 *  the row runs to the class's right (world +x when the desk is turned PI); i = N-1 is the top sheet */
export function fanSheet(desk: DeskPose, i: number) {
  const s = Math.cos(desk.rotY ?? 0) < 0 ? -1 : 1;         // desk local x that maps to the class's right
  const lx = s * (-0.66 + i * DXS), lz = -(DESK.D / 2 - 0.035 - SHEET_M.h / 2) + (hs(i, 2) - 0.5) * 0.008;
  const p = deskPoint(desk, [lx, DESK.H + 0.0009 + i * 0.00034, lz]);
  const yaw = (desk.rotY ?? 0) + Math.PI + (hs(i, 1) - 0.5) * 0.05;   // the page's top points at the teacher
  return { pos: p as V3, yaw };
}
/** world point of the red circle on sheet i (focus / camera aim) */
export function fanCircle(desk: DeskPose, i: number): V3 {
  const { pos, yaw } = fanSheet(desk, i);
  const [bx, by, bw, bh] = ansBox(3), [lx, ly] = sp(bx + bw / 2, by + bh / 2);
  // sheet local (x right, y up the page) -> world: the page lies flat, its "up" = the yaw direction
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  // page right = (cos yaw, 0, -sin yaw) ; page up = (-sin yaw, 0, -cos yaw)
  return [pos[0] + lx * c - ly * sn, pos[1], pos[2] - lx * sn - ly * c];
}

export const SheetFan: React.FC<{ desk: DeskPose; n?: number }> = ({ desk, n = N }) => {
  const mats = useMemo(() => [0, 1, 2].map((v) => new THREE.MeshStandardMaterial({ map: worksheetTex({ kind: "graded", pen: CLASS_PENS[v], seed: v + 1 }, 2.6), roughness: 0.88 })), []);
  const tags = useMemo(() => FAN.names.map((nm, i) => new THREE.MeshStandardMaterial({ map: nameTag(nm, CLASS_PENS[i % 3]), roughness: 0.88, transparent: true, alphaTest: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), []);
  const g = useMemo(() => {
    const sheet = new THREE.PlaneGeometry(SHEET_M.w, SHEET_M.h);
    const tw = (NAME_TAG.w / SW) * SHEET_M.w, th = (NAME_TAG.h / SH) * SHEET_M.h;
    const tag = new THREE.PlaneGeometry(tw, th);
    const [cx, cy] = sp(NAME_TAG.x + NAME_TAG.w / 2, NAME_TAG.y + NAME_TAG.h / 2);
    tag.translate(cx, cy, 0.00012);
    return { sheet, tag };
  }, []);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const { pos, yaw } = fanSheet(desk, i);
    // a flat page: rotate the plane down (-90 deg about x), then turn it so its top points along `yaw`
    out.push(
      <group key={i} position={pos} rotation-y={yaw}>
        <group rotation-x={-Math.PI / 2}>
          <mesh geometry={g.sheet} material={mats[i % 3]} receiveShadow />
          <mesh geometry={g.tag} material={tags[i]} />
        </group>
      </group>,
    );
  }
  return <>{out}</>;
};

/** the teacher's things behind the row (desk-local placement; the desk's own e17 dressing is off) */
export const FanDeskDressing: React.FC<{ desk: DeskPose }> = ({ desk }) => {
  const m = useMemo(() => ({ red: std(RED, 0.4), cap: std("#b8322a", 0.45), tip: std("#d8d8dc", 0.3, 0.8), cup: std("#1d1e22", 0.5), pen: [std("#2c4fa8", 0.4), std("#2a2a30", 0.4), std("#e8b83a", 0.5)], pad: std("#ff9ccf", 0.8), tum: std("#6fb8a8", 0.35) }), []);
  const ry = desk.rotY ?? 0, Y = DESK.H;
  const at = (x: number, z: number, dy = 0) => deskPoint(desk, [x, Y + dy, z]);
  return (
    <group>
      <SchoolLaptop pos={at(-0.42, 0.14)} rotY={ry + 0.1} open={0} screen="off" spill={0} />
      <Mug pos={at(0.6, 0.18)} color="#f0ece2" rotY={ry + 0.8} tea />
      {/* pencil cup with pens */}
      <group position={at(0.68, -0.02)}>
        <mesh material={m.cup} position-y={0.055} castShadow><cylinderGeometry args={[0.035, 0.032, 0.11, 18, 1, true]} /></mesh>
        <mesh material={m.cup} position-y={0.002} rotation-x={-Math.PI / 2}><circleGeometry args={[0.032, 18]} /></mesh>
        {[[-0.012, 0.004, 0.18, 0.1], [0.01, -0.008, -0.14, 0.2], [0.004, 0.012, 0.08, -0.16]].map(([x, z, a, b], i) => (
          <mesh key={i} material={m.pen[i]} position={[x, 0.1, z]} rotation={[a, 0, b]} castShadow><cylinderGeometry args={[0.0045, 0.0045, 0.15, 8]} /></mesh>
        ))}
      </group>
      {/* the red pen lying by her hand, cap off */}
      <group position={at(0.18, 0.04, 0.005)} rotation={[0, ry + 0.9, Math.PI / 2]}>
        <mesh material={m.red} castShadow><cylinderGeometry args={[0.0048, 0.0048, 0.13, 10]} /></mesh>
        <mesh material={m.tip} position-y={-0.072}><coneGeometry args={[0.0048, 0.016, 10]} /></mesh>
      </group>
      <group position={at(0.3, 0.13, 0.005)} rotation={[0, ry - 0.4, Math.PI / 2]}>
        <mesh material={m.cap} castShadow><cylinderGeometry args={[0.0055, 0.0055, 0.05, 10]} /></mesh>
      </group>
      <mesh material={m.pad} position={at(-0.66, 0.05, 0.008)} rotation-y={ry - 0.2} castShadow><boxGeometry args={[0.076, 0.016, 0.076]} /></mesh>
      <mesh material={m.tum} position={at(-0.74, 0.2, 0.1)} castShadow><cylinderGeometry args={[0.038, 0.032, 0.2, 18]} /></mesh>
    </group>
  );
};
