// Video 05, 2026: the class back on pen and paper (shot s15), dressing for video 04's <Classroom era="e26"/>.
//   <PhoneBin pos rotY/>       the teacher's "PHONE PARKING" bin: a teal plastic tub full of phones (orange / blue /
//                              pink cases, dark screens) with two closed school laptops standing in the back
//   <TeacherTop26/>            the teacher's desk top without its laptop: the bin, a ream of lined paper, a cup of pens,
//                              a sticky pad, a tumbler (use with <TeacherDesk dress={false}/>)
//   <PaperDesks seats skip/>   on every desk: an open paper notebook (some lines already written) and a spare pencil
// Everything sits in world space at video 04's marks (TEACHER_DESK, classSeats("e26")).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { AlphaPhone } from "../../../gen04/locations/props";
import { DESK } from "../../../gen04/locations/props";
import { Pencil } from "../../../gen04/locations/school/parts";
import type { Seat } from "../../../gen04/locations/school";
import { rbox, plastic, metal, mapMat, paintTex, B, HAND, INK, text, rrect } from "../../../gen04/locations/props/kit";
import { notebookPage } from "./art";

/** masking-tape label on the bin (text is part of the world) */
const binLabel = () => paintTex("g05e-bin-label", 360, 90, (g) => {
  g.clearRect(0, 0, 360, 90);
  B.fill(g, rrect(6, 10, 348, 70, 4, 301, 1.2), "#efe3b8");
  text(g, "PHONE PARKING", 180, 46, { size: 34, font: HAND, color: "#20242e", align: "center" });
  B.stroke(g, [[40, 70], [320, 68]], { w: 2, seed: 302, color: INK });
});

export const BIN = { w: 0.46, d: 0.32, h: 0.15, t: 0.012 };
const CASES = ["#ff8a3d", "#3a7be0", "#ff6fa8", "#2a2c34", "#7a5ae0", "#3ac0a0", "#e8e4dc"];
/** phones in the heap (bin space: x across, z depth, y up from the bin floor); rot = lying at angles */
const HEAP: { p: V3; r: V3; c: number }[] = [
  { p: [-0.12, 0.012, 0.06], r: [-Math.PI / 2 + 0.1, 0, 0.4], c: 0 },
  { p: [0.06, 0.016, 0.07], r: [-Math.PI / 2 - 0.15, 0, -0.5], c: 1 },
  { p: [0.15, 0.03, 0.02], r: [-Math.PI / 2 + 0.35, 0.2, 1.2], c: 2 },
  { p: [-0.05, 0.035, -0.01], r: [-Math.PI / 2 + 0.25, -0.2, 2.1], c: 3 },
  { p: [-0.16, 0.045, -0.02], r: [-Math.PI / 2 + 0.6, 0, -0.9], c: 4 },
  { p: [0.03, 0.05, 0.08], r: [-Math.PI / 2 - 0.4, 0.1, 0.2], c: 5 },
  { p: [0.12, 0.06, 0.09], r: [-Math.PI / 2 + 0.2, 0.3, 2.6], c: 6 },
];

export const PhoneBin: React.FC<{ pos: V3; rotY?: number; laptops?: boolean }> = ({ pos, rotY = 0, laptops = true }) => {
  const m = useMemo(() => ({ tub: plastic("#3aa6a0", 0.5), lap: metal("#b8bcc4", 0.35), lapEdge: plastic("#2a2c30", 0.6), label: mapMat(binLabel(), 0.8, { transparent: true, alphaTest: 0.3 }) }), []);
  const g = useMemo(() => ({ side: rbox(BIN.w, BIN.h, BIN.t, 0.005, 2), end: rbox(BIN.t, BIN.h, BIN.d, 0.005, 2), floor: rbox(BIN.w, BIN.t, BIN.d, 0.005, 2), lap: rbox(0.29, 0.2, 0.017, 0.006, 2) }), []);
  const { w, d, h, t } = BIN;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.floor} material={m.tub} position={[0, t / 2, 0]} castShadow receiveShadow />
      <mesh geometry={g.side} material={m.tub} position={[0, h / 2, d / 2 - t / 2]} castShadow receiveShadow />
      <mesh geometry={g.side} material={m.tub} position={[0, h / 2, -d / 2 + t / 2]} castShadow receiveShadow />
      <mesh geometry={g.end} material={m.tub} position={[w / 2 - t / 2, h / 2, 0]} castShadow receiveShadow />
      <mesh geometry={g.end} material={m.tub} position={[-w / 2 + t / 2, h / 2, 0]} castShadow receiveShadow />
      {/* the label on the front side (+z) */}
      <mesh material={m.label} position={[0, h * 0.55, d / 2 + 0.002]}><planeGeometry args={[0.24, 0.06]} /></mesh>
      {laptops ? [-0.04, -0.085].map((z, i) => (
        <group key={i} position={[i ? 0.03 : -0.02, t + 0.1, z]} rotation={[0.08 - i * 0.12, 0, 0]}>
          <mesh geometry={g.lap} material={m.lap} castShadow />
          <mesh material={m.lapEdge} position={[0, 0, 0]}><boxGeometry args={[0.284, 0.194, 0.004]} /></mesh>
        </group>
      )) : null}
      {HEAP.map((ph, i) => (
        <AlphaPhone key={i} pos={[ph.p[0], t + ph.p[1], ph.p[2]]} rot={ph.r} lock={false} caseColor={CASES[ph.c]} spill={0} />
      ))}
    </group>
  );
};

/** a ream of lined paper, open on top */
const Ream: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ side: plastic("#f4f1e8", 0.9), wrap: plastic("#d8473a", 0.7), top: mapMat(notebookPage(9, 0), 0.85) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={m.side} position-y={0.03} castShadow receiveShadow><boxGeometry args={[0.215, 0.06, 0.28]} /></mesh>
      <mesh material={m.wrap} position={[0, 0.02, 0]}><boxGeometry args={[0.218, 0.04, 0.283]} /></mesh>
      <mesh material={m.top} position-y={0.0605} rotation-x={-Math.PI / 2}><planeGeometry args={[0.215, 0.28]} /></mesh>
    </group>
  );
};
/** a mug full of pens (the new old tech) */
const PenMug: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ mug: plastic("#f0ece2", 0.4), pens: ["#2a4fa8", "#20242e", "#d0302a", "#2a4fa8", "#20242e"].map((c) => plastic(c, 0.4)) }), []);
  return (
    <group position={pos}>
      <mesh material={m.mug} position-y={0.05} castShadow><cylinderGeometry args={[0.042, 0.038, 0.1, 20]} /></mesh>
      {m.pens.map((pm, i) => <mesh key={i} material={pm} position={[Math.sin(i * 1.7) * 0.016, 0.12, Math.cos(i * 1.7) * 0.016]} rotation={[0.18 * Math.cos(i * 2.1), 0, 0.18 * Math.sin(i * 2.1)]}><cylinderGeometry args={[0.0045, 0.0045, 0.14, 8]} /></mesh>)}
    </group>
  );
};

/** the teacher's desk top in 2026 s15 (desk space of <TeacherDesk>: top at DESK.H, teacher side +z): put it INSIDE a group
 *  with the desk's pos / rotY */
export const TeacherTop26: React.FC = () => {
  const y = DESK.H;
  const m = useMemo(() => ({ tumbler: plastic("#2a3f6a", 0.35), pad: plastic("#9ae6ff", 0.8) }), []);
  return (
    <group>
      <PhoneBin pos={[-0.3, y, -0.08]} rotY={Math.PI + 0.08} />
      <Ream pos={[0.25, y, 0.02]} rotY={0.1} />
      <PenMug pos={[0.55, y, -0.16]} />
      <mesh material={m.tumbler} position={[0.68, y + 0.09, 0.14]} castShadow><cylinderGeometry args={[0.038, 0.032, 0.18, 18]} /></mesh>
      <mesh material={m.pad} position={[0.0, y + 0.004, 0.24]} rotation-y={-0.2}><boxGeometry args={[0.076, 0.008, 0.076]} /></mesh>
    </group>
  );
};

/** an open paper notebook + a spare pencil on every desk (seat.top = desk top centre, seat.rotY = facing) */
export const PaperDesks: React.FC<{ seats: Seat[]; skip?: number[]; written?: (i: number) => number }> = ({ seats, skip = [], written = (i) => 0.25 + ((i * 37) % 10) / 20 }) => {
  const mats = useMemo(() => {
    const out: Record<string, THREE.MeshStandardMaterial> = {};
    for (const s of seats) { const k = `${s.i % 4}|${Math.round(written(s.i) * 8)}`; if (!out[k]) out[k] = mapMat(notebookPage(s.i % 4, written(s.i)), 0.85); }
    return out;
  }, [seats, written]);
  const cover = useMemo(() => ["#3a6ea8", "#d0402a", "#2f8a5a", "#e0a83a"].map((c) => plastic(c, 0.7)), []);
  return (
    <group>
      {seats.filter((s) => !skip.includes(s.i)).map((s) => {
        const k = `${s.i % 4}|${Math.round(written(s.i) * 8)}`, a = s.rotY + ((s.i * 13) % 7 - 3) * 0.04;
        return (
          <group key={s.i} position={[s.top[0], s.top[1], s.top[2] + 0.02]} rotation-y={a}>
            {/* cover under the open page (a sliver shows) */}
            <mesh material={cover[s.i % 4]} position={[0, 0.002, 0]} receiveShadow><boxGeometry args={[0.215, 0.004, 0.28]} /></mesh>
            <mesh material={mats[k]} position={[0, 0.0045, 0]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[0.205, 0.27]} /></mesh>
            {s.i % 3 === 0 ? <Pencil pos={[0.17, 0.0, -0.02]} rotY={0.4 + (s.i % 2) * 0.5} color={s.i % 2 ? "#f0b83a" : "#2a4fa8"} /> : null}
          </group>
        );
      })}
    </group>
  );
};
