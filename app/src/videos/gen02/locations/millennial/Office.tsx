// Video 02, Millennial world: the EMPTY OPEN-PLAN OFFICE on a Friday ("mental health days"). Bench desks in two rows,
// monitors off, pastel chairs pushed in, plants everywhere, a window wall full of soft afternoon light, a whiteboard
// that says SEE YOU MONDAY (brush, channel font). Nobody here.
// World (metres): room x -9..9, z -10 (window wall) .. 6, ceiling 3.1; desk rows at OFFICE.rows z; floor y = 0.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { usePBR, HDRI } from "../../../../engine/assets";
import { LookRig } from "../../../../engine/rig";
import { BR, HAND, DISPLAY, paintTex, TX, Model, std, instanced, mtx, worldBox, hash, PASTEL, MILL_INTERIOR_RIG, NOINK_L } from "./common";
import type { V3 } from "./common";

export const OFFICE = {
  room: { x: [-9, 9] as [number, number], z: [-10, 6] as [number, number], h: 3.1 },
  /** desk cluster rows (z of the cluster spine); desks are 1.5 m wide along x, two facing desks per bay */
  rows: [-1.6, -5.6],
  bays: [-5.6, -4.1, -2.6, 2.6, 4.1, 5.6],
  board: { pos: [-8.94, 1.55, -3.2] as V3, w: 2.4, h: 1.2 },
};

/** whiteboard drawing (512 x 256): SEE YOU MONDAY + a little sun */
const boardTex = () => paintTex("mill-office-board", 768, 384, (g) => {
  g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, 768, 384);
  g.save(); g.fillStyle = "#4f7fbf"; g.font = `92px "${DISPLAY}"`; g.textAlign = "center"; g.fillText("SEE YOU", 384, 150); g.fillText("MONDAY", 384, 260); g.restore();
  g.save(); g.fillStyle = "#e0705a"; g.font = `52px "${HAND}"`; g.textAlign = "center"; g.fillText("take care of yourselves!", 384, 330); g.restore();
  BR.outline(g, BR.blob(670, 92, 34, 33, { seed: 4, wob: 0.06 }), { w: 5, color: "#f0b43a", seed: 5, k: 0.3 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; BR.stroke(g, [[670 + Math.cos(a) * 44, 92 + Math.sin(a) * 44], [670 + Math.cos(a) * 58, 92 + Math.sin(a) * 58]], { w: 5, color: "#f0b43a", seed: 10 + i, taper: [0.3, 0.3] }); }
  BR.outline(g, [[10, 10], [758, 10], [758, 374], [10, 374]], { w: 6, color: "#c9ccd2", seed: 30, k: 0.1 });
});

/** one office chair (seat, back, gas lift, star base) as a single geometry, origin on the floor under the seat */
function chairGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rx) b.rotateX(rx); b.translate(x, y, z); parts.push(b); };
  box(0.5, 0.07, 0.48, 0, 0.47, 0);                 // seat
  box(0.47, 0.52, 0.06, 0, 0.8, 0.25, -0.12);       // back (leaning back, toward +z)
  return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
}
function chairFrameGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const lift = new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8); lift.translate(0, 0.25, 0); parts.push(lift);
  for (let i = 0; i < 5; i++) { const leg = new THREE.BoxGeometry(0.035, 0.03, 0.3); leg.translate(0, 0.06, 0.15); leg.rotateY((i / 5) * Math.PI * 2); parts.push(leg); }
  const strut = new THREE.BoxGeometry(0.04, 0.32, 0.03); strut.translate(0, 0.6, 0.25); parts.push(strut);
  return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
}

export const EmptyOffice: React.FC<{ rig?: boolean }> = ({ rig = true }) => {
  const floor = usePBR(TX("laminate_floor_02", "arm", { repeat: [9, 8], color: "#f1e6d6", metalness: 0 }));
  const wall = usePBR(TX("painted_plaster_wall", "arm", { repeat: [1, 1], color: "#f3e7d8", metalness: 0 }));
  const o = useMemo(() => {
    const R = OFFICE.room, white = std("#f6f3ec", 0.55), wood = std("#d3b28a", 0.6), dark = std("#2a2c33", 0.25, 0.1), grey = std("#d9d9d4", 0.5);
    const tops: THREE.Matrix4[] = [], legs: THREE.Matrix4[] = [], screens: THREE.Matrix4[] = [], stands: THREE.Matrix4[] = [], keys: THREE.Matrix4[] = [];
    const chairs: THREE.Matrix4[] = [], chairCols: THREE.Color[] = [], frames: THREE.Matrix4[] = [], screensDiv: THREE.Matrix4[] = [];
    let i = 0;
    for (const z of OFFICE.rows) for (const x of OFFICE.bays) for (const side of [-1, 1]) {
      const zc = z + side * 0.4;                                   // desk centre; the person would sit at zc + side * 0.6
      tops.push(mtx([x, 0.735, zc], 0, [1.48, 0.03, 0.78]));
      for (const lx of [-0.7, 0.7]) legs.push(mtx([x + lx, 0.36, zc], 0, [0.04, 0.72, 0.68]));
      const yaw = side > 0 ? 0 : Math.PI;                          // screens face the sitter
      screens.push(mtx([x + (hash(i, 3) - 0.5) * 0.1, 1.05, zc - side * 0.2], yaw, [0.6, 0.36, 0.025]));
      stands.push(mtx([x, 0.86, zc - side * 0.23], yaw, [0.05, 0.24, 0.05]), mtx([x, 0.756, zc - side * 0.2], yaw, [0.24, 0.012, 0.18]));
      keys.push(mtx([x + (hash(i, 4) - 0.5) * 0.12, 0.758, zc + side * 0.08], yaw + (hash(i, 5) - 0.5) * 0.1, [0.44, 0.018, 0.14]));
      const cz = zc + side * 0.55, cy = (side > 0 ? 0 : Math.PI) + (hash(i, 6) - 0.5) * 0.12;   // pushed in, back toward the aisle
      chairs.push(mtx([x + (hash(i, 7) - 0.5) * 0.08, 0, cz], cy)); chairCols.push(new THREE.Color(PASTEL[[0, 1, 2, 4][i % 4]]));
      frames.push(mtx([x + (hash(i, 7) - 0.5) * 0.08, 0, cz], cy));
      i++;
    }
    for (const z of OFFICE.rows) for (const x0 of [-4.1, 4.1]) screensDiv.push(mtx([x0, 0.95, z], 0, [4.4, 0.4, 0.04]));   // low felt divider on the spine
    const box = new THREE.BoxGeometry(1, 1, 1);
    const fabric = new THREE.MeshStandardMaterial({ roughness: 0.95, color: "#ffffff" });
    const felt = std("#b9cbb0", 0.95);
    // window wall: mullions + bright glass (overexposed afternoon)
    const mull: THREE.Matrix4[] = [];
    for (let k = 0; k <= 9; k++) mull.push(mtx([R.x[0] + k * 2, R.h / 2, R.z[0] + 0.05], 0, [0.08, R.h, 0.12]));
    mull.push(mtx([0, 0.45, R.z[0] + 0.06], 0, [18, 0.06, 0.14]), mtx([0, R.h - 0.05, R.z[0] + 0.06], 0, [18, 0.1, 0.16]));
    // ceiling panels + pendant lamps (off)
    const lamps: THREE.Matrix4[] = [];
    for (const z of OFFICE.rows) for (const x of [-4.1, 4.1]) lamps.push(mtx([x, 2.55, z], 0, [1.6, 0.06, 0.22]));
    return {
      objs: [
        instanced(box, white, tops), instanced(box, wood, legs), instanced(box, dark, screens), instanced(box, grey, stands),
        instanced(box, white, keys), instanced(chairGeometry(), fabric, chairs, chairCols), instanced(chairFrameGeometry(), dark, frames),
        instanced(box, felt, screensDiv), instanced(box, white, mull), instanced(box, std("#e9e4da", 0.6), lamps),
      ],
      glass: new THREE.MeshBasicMaterial({ color: "#fffaf2" }),
      ceil: std("#f7f2ea", 0.9, 0, { emissive: "#f7f0e6", emissiveIntensity: 0.45 }), board: new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.35 }), boardFrame: std("#c9ccd2", 0.4, 0.6),
      wallGeo: { side: worldBox(0.2, R.h, R.z[1] - R.z[0], 2.2), back: worldBox(R.x[1] - R.x[0], R.h, 0.2, 2.2) },
      cords: instanced(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), dark, lamps.map((m) => { const p = new THREE.Vector3().setFromMatrixPosition(m); return mtx([p.x, (2.55 + R.h) / 2, p.z], 0, [1, R.h - 2.55, 1]); }), undefined, { cast: false }),
    };
  }, []);
  const R = OFFICE.room, B = OFFICE.board;
  return (
    <group>
      {rig ? <LookRig {...MILL_INTERIOR_RIG} sunWorld={[-0.35, 0.55, -0.76]} target={[0, 1, -3]} shadowSize={11} /> : null}
      <HDRI path="hdri/small_empty_room_1_1k.hdr" intensity={0.7} />
      {floor ? <mesh material={floor} rotation-x={-Math.PI / 2} position={[0, 0, (R.z[0] + R.z[1]) / 2]} receiveShadow><planeGeometry args={[R.x[1] - R.x[0], R.z[1] - R.z[0]]} /></mesh> : null}
      <mesh material={o.ceil} rotation-x={Math.PI / 2} position={[0, R.h, (R.z[0] + R.z[1]) / 2]}><planeGeometry args={[R.x[1] - R.x[0], R.z[1] - R.z[0]]} /></mesh>
      {wall ? (<>
        <mesh geometry={o.wallGeo.side} material={wall} position={[R.x[0] - 0.1, R.h / 2, (R.z[0] + R.z[1]) / 2]} receiveShadow />
        <mesh geometry={o.wallGeo.side} material={wall} position={[R.x[1] + 0.1, R.h / 2, (R.z[0] + R.z[1]) / 2]} receiveShadow />
        <mesh geometry={o.wallGeo.back} material={wall} position={[0, R.h / 2, R.z[1] + 0.1]} receiveShadow />
      </>) : null}
      <mesh material={o.glass} position={[0, R.h / 2, R.z[0] - 0.05]} layers={NOINK_L}><planeGeometry args={[R.x[1] - R.x[0], R.h]} /></mesh>
      {o.objs.map((m, i) => <primitive key={i} object={m} dispose={null} />)}
      <primitive object={o.cords} dispose={null} />
      {/* whiteboard on the left wall */}
      <mesh material={o.boardFrame} position={[B.pos[0] - 0.01, B.pos[1], B.pos[2]]} rotation-y={Math.PI / 2}><boxGeometry args={[B.w + 0.06, B.h + 0.06, 0.02]} /></mesh>
      <mesh material={o.board} position={[B.pos[0] + 0.005, B.pos[1], B.pos[2]]} rotation-y={Math.PI / 2}><planeGeometry args={[B.w, B.h]} /></mesh>
      {/* plants: tall ones at the row ends, small ones on some desks */}
      {([[-7.4, -1.6, 1.7], [7.4, -1.6, 1.6], [-7.4, -5.6, 1.8], [7.4, -5.6, 1.7], [-1.45, -3.6, 1.6], [1.5, 0.4, 1.5], [-1.5, -8.6, 1.9], [1.6, -7.4, 1.7], [-8.3, -9.2, 2.0], [8.3, -9.2, 1.9]] as V3[]).map(([x, z, s], k) => (
        <Model key={k} path="models/potted_tree/potted_tree.glb" pos={[x, 0, z]} scale={s} rotY={k * 1.3} />
      ))}
      {([[-4.1, -1.2], [2.6, -2.0], [5.6, -5.2], [-2.6, -6.0]] as [number, number][]).map(([x, z], k) => (
        <Model key={k} path="models/potted_plant_04/potted_plant_04.glb" pos={[x + 0.45, 0.75, z]} scale={0.6} rotY={k} />
      ))}
    </group>
  );
};
