// Video 08 living room furniture per era (agent A, copy of video 06's): sofa / armchair (one parametric builder + video
// 03's OldCouch for 1986 / 2002), coffee tables with a lower shelf, rugs, an end table, wall pictures, small era props.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { usePBR } from "../../../../engine/assets";
import { NoInk } from "../../../gen01/locations/house/kit";
import { tex } from "../../../gen03/locations/rooms/cloth";
import { useSoft } from "./soft";
import { OldCouch } from "../../../gen03/locations/rooms/living02";
import { cushionGeo, Frame, TableLamp, FloorLamp, Mug } from "../../../gen03/locations/rooms/furniture";
import { B } from "../../../gen01/locations/genz/draw";
import type { Era8 } from "../../eras";
import { COFFEE, ROOM, Tod } from "./layout";
import { areaRug, braidedRug, familySnap } from "./draw";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- sofa / armchair
type SofaStyle = { fabric: string; color: string; rep: number; legs: "taper" | "block" | "metal" | "hidden"; legColor: string; seats: number; backH: number; armH: number; arm: number; seatH: number; buttons?: boolean; pillows: string[] };
export const SOFA_STYLE: Record<Exclude<Era8, "e86" | "e02">, SofaStyle> = {
  e62: { fabric: "waffle_pique_cotton", color: "#3f7f80", rep: 3, legs: "taper", legColor: "#4a2e1a", seats: 3, backH: 0.34, armH: 0.2, arm: 0.12, seatH: 0.42, buttons: true, pillows: ["#e8b83a", "#c8302e"] },
  e17: { fabric: "velour_velvet", color: "#8c8e92", rep: 2, legs: "block", legColor: "#2a2420", seats: 2, backH: 0.42, armH: 0.22, arm: 0.17, seatH: 0.44, pillows: ["#a82a2a", "#f2f0ea", "#3a3a3e"] },
  e26: { fabric: "curly_teddy_natural", color: "#e6dfd2", rep: 3, legs: "hidden", legColor: "#8a6a4a", seats: 2, backH: 0.4, armH: 0.24, arm: 0.2, seatH: 0.42, pillows: ["#a8463a", "#7a8a6e", "#c8b89a"] },
};
/** a sofa / chair facing +z, centred on `pos` (floor), length `len` */
export const Sofa: React.FC<{ pos: V3; rotY?: number; len: number; s: SofaStyle; seats?: number }> = ({ pos, rotY = 0, len, s, seats }) => {
  const fab = useSoft("fabric", s.color, s.rep * 0.5, s.rep * 0.3);   // soft drawn cloth (the photo scans shimmered)
  const n = seats ?? s.seats, D = 0.86, legH = s.legs === "hidden" ? 0.05 : 0.14, baseH = s.seatH - legH - 0.14;
  const inner = len - 2 * s.arm, cw = inner / n;
  const g = useMemo(() => ({
    base: cushionGeo(len, baseH, D, 0.03), seat: cushionGeo(cw - 0.01, 0.15, D - 0.2, 0.05), back: cushionGeo(cw - 0.01, s.backH, 0.18, 0.06),
    frame: cushionGeo(len, s.backH * 0.75, 0.14, 0.03), arm: cushionGeo(s.arm, s.armH + 0.14 + baseH, D, 0.04),
    leg: s.legs === "taper" ? new THREE.CylinderGeometry(0.018, 0.009, legH, 10) : new THREE.BoxGeometry(0.05, legH, 0.05),
    pillow: cushionGeo(0.4, 0.38, 0.12, 0.06), btn: new THREE.SphereGeometry(0.008, 8, 6),
  }), [len, baseH, cw, s]);
  const m = useMemo(() => ({ leg: std(s.legColor, 0.45, s.legs === "metal" ? 0.8 : 0), btn: std(new THREE.Color(s.color).multiplyScalar(0.6).getStyle(), 0.6), pil: s.pillows.map((c) => std(c, 0.9)) }), [s]);
  if (!fab) return null;
  const by = legH + baseH / 2, sy = legH + baseH + 0.075;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={fab} position={[0, by, 0]} castShadow receiveShadow />
      <mesh geometry={g.frame} material={fab} position={[0, legH + baseH + s.backH * 0.375, -D / 2 + 0.07]} castShadow receiveShadow />
      {Array.from({ length: n }, (_, i) => { const x = -inner / 2 + cw * (i + 0.5); return (
        <group key={i}>
          <mesh geometry={g.seat} material={fab} position={[x, sy, 0.08]} castShadow receiveShadow />
          <mesh geometry={g.back} material={fab} position={[x, sy + 0.07 + s.backH / 2, -D / 2 + 0.17]} rotation-x={-0.12} castShadow receiveShadow />
          {s.buttons ? [-0.12, 0, 0.12].map((bx) => <mesh key={bx} geometry={g.btn} material={m.btn} position={[x + bx, sy + 0.1 + s.backH / 2, -D / 2 + 0.27]} />) : null}
        </group>
      ); })}
      {[-1, 1].map((k) => <mesh key={k} geometry={g.arm} material={fab} position={[k * (len / 2 - s.arm / 2), legH + (s.armH + 0.14 + baseH) / 2, 0]} castShadow receiveShadow />)}
      {s.legs !== "hidden" ? [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={i} geometry={g.leg} material={m.leg} position={[a * (len / 2 - 0.06), legH / 2, b * (D / 2 - 0.07)]} rotation={s.legs === "taper" ? [b * 0.12, 0, -a * 0.12] : [0, 0, 0]} castShadow />) : null}
      {n > 1 ? s.pillows.slice(0, 2).map((_, i) => <mesh key={i} geometry={g.pillow} material={m.pil[i]} position={[(i ? 1 : -1) * (inner / 2 - 0.22), sy + 0.28, -D / 2 + 0.3]} rotation={[-0.25, (i ? -1 : 1) * 0.35, (i ? -1 : 1) * 0.06]} castShadow />) : null}
    </group>
  );
};
/** the era sofa (faces +z before rotY) */
export const EraSofa: React.FC<{ era: Era8; pos: V3; len: number; rotY?: number }> = ({ era, pos, len, rotY = 0 }) => {
  if (era === "e86" || era === "e02") return (
    <group position={pos} rotation-y={rotY}>
      <OldCouch pos={[0, 0, 0.0]} color={era === "e86" ? "#8a6236" : "#7a2e32"} afghan={era === "e86"} />
    </group>
  );
  return <Sofa pos={pos} rotY={rotY} len={len} s={SOFA_STYLE[era]} />;
};
export const EraArmchair: React.FC<{ era: Era8; pos: V3; rotY: number }> = ({ era, pos, rotY }) => {
  const s: SofaStyle = era === "e62" ? { ...SOFA_STYLE.e62, color: "#c8963a", pillows: [] } : era === "e86" ? { ...SOFA_STYLE.e62, fabric: "velour_velvet", color: "#7a5030", legs: "hidden", buttons: false, backH: 0.5, arm: 0.18, armH: 0.26, pillows: [] }
    : era === "e02" ? { ...SOFA_STYLE.e17, color: "#2e4a3a", legs: "block", backH: 0.48, arm: 0.17, pillows: [] } : era === "e17" ? { ...SOFA_STYLE.e17, color: "#c8c2b8", pillows: [] } : { ...SOFA_STYLE.e26, color: "#b89a7a", fabric: "velour_velvet", pillows: [] };
  return <Sofa pos={pos} rotY={rotY} len={0.92} s={s} seats={1} />;
};

// ---------------------------------------------------------------- coffee table
const COFFEE_STYLE: Record<Era8, { wood: string; legs: "taper" | "block" | "metal" | "box"; legC: string }> = {
  e62: { wood: "#7a4a2a", legs: "taper", legC: "#3a2414" }, e86: { wood: "#4e321e", legs: "block", legC: "#4e321e" },
  e02: { wood: "#c08a52", legs: "block", legC: "#c08a52" }, e17: { wood: "#e8e4de", legs: "metal", legC: "#2a2a2c" }, e26: { wood: "#d8b080", legs: "box", legC: "#d8b080" },
};
export const CoffeeTable: React.FC<{ era: Era8; items?: boolean }> = ({ era, items = true }) => {
  const S = COFFEE_STYLE[era];
  const wood = useSoft("wood", S.wood, 1, 0.6, 0.55);   // soft drawn grain: the table sits in the loop framing (no shimmer)
  const m = useMemo(() => ({ leg: std(S.legC, 0.45, S.legs === "metal" ? 0.8 : 0), mag: [std("#c83a2a", 0.8), std("#3a6aa8", 0.8), std("#e8d8b0", 0.8), std("#2a2a2a", 0.8)], bowl: std(era === "e26" ? "#c8b49a" : era === "e17" ? "#f2f0ea" : "#d8d8d8", 0.25, era === "e62" ? 0.8 : 0), candy: [std("#d8281e", 0.3), std("#2a9a4a", 0.3), std("#f4f0e6", 0.3)] }), [S, era]);
  if (!wood) return null;
  const { w, d, top } = COFFEE, t = 0.04, ap = 0.07;
  return (
    <group position={COFFEE.pos}>
      <mesh material={wood} position-y={top - t / 2} castShadow receiveShadow><boxGeometry args={[w, t, d]} /></mesh>
      {/* aprons (front / back / sides) + a lower shelf */}
      {[-1, 1].map((k) => <mesh key={k} material={wood} position={[0, top - t - ap / 2, k * (d / 2 - 0.03)]} castShadow><boxGeometry args={[w - 0.06, ap, 0.02]} /></mesh>)}
      {[-1, 1].map((k) => <mesh key={k} material={wood} position={[k * (w / 2 - 0.03), top - t - ap / 2, 0]} castShadow><boxGeometry args={[0.02, ap, d - 0.06]} /></mesh>)}
      {S.legs === "box" ? (
        <mesh material={wood} position-y={(top - t) / 2} castShadow receiveShadow><boxGeometry args={[w - 0.1, top - t, d - 0.1]} /></mesh>
      ) : (
        <>
          <mesh material={wood} position-y={0.12} receiveShadow><boxGeometry args={[w - 0.08, 0.025, d - 0.08]} /></mesh>
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={i} material={m.leg} position={[a * (w / 2 - 0.05), (top - t) / 2, b * (d / 2 - 0.05)]} rotation={S.legs === "taper" ? [b * 0.08, 0, -a * 0.08] : [0, 0, 0]} castShadow>
            {S.legs === "taper" ? <cylinderGeometry args={[0.022, 0.012, top - t, 10]} /> : S.legs === "metal" ? <cylinderGeometry args={[0.012, 0.012, top - t, 8]} /> : <boxGeometry args={[0.05, top - t, 0.05]} />}
          </mesh>)}
          {/* magazines on the lower shelf */}
          {[0, 1, 2].map((k) => <mesh key={k} material={m.mag[k]} position={[-0.25 + k * 0.02, 0.1325 + 0.006 + k * 0.009, 0.02 + k * 0.01]} rotation-y={(hash(k, 3) - 0.5) * 0.5}><boxGeometry args={[0.22, 0.008, 0.28]} /></mesh>)}
        </>
      )}
      {items ? (
        <group position={[0.36, top, -0.06]}>
          {/* a candy dish with ribbon candy / wrapped sweets */}
          <mesh material={m.bowl} position-y={0.03}><cylinderGeometry args={[0.1, 0.06, 0.06, 24, 1, true]} /></mesh>
          <mesh material={m.bowl} position-y={0.003}><cylinderGeometry args={[0.06, 0.06, 0.006, 24]} /></mesh>
          {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={m.candy[i % 3]} position={[Math.cos(i * 2.4) * 0.05, 0.035 + (i % 3) * 0.01, Math.sin(i * 2.4) * 0.05]} rotation={[i, i * 0.7, 0]} scale={[1.6, 1, 1]}><sphereGeometry args={[0.014, 8, 6]} /></mesh>)}
        </group>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- rugs
export const EraRug: React.FC<{ era: Era8 }> = ({ era }) => {
  const shag = usePBR(tex("curly_teddy_natural", 4, 3, { color: "#b8682e", normalScale: 1.6 }));
  const m = useMemo(() => {
    if (era === "e86") return null;
    const t = era === "e62" ? braidedRug() : areaRug(era);
    return std("#ffffff", 0.95, 0, { map: t, alphaTest: era === "e62" ? 0.5 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }, [era]);
  const mat = era === "e86" ? shag : m;
  if (!mat) return null;
  if (era === "e86") { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; }
  const [w, d] = era === "e62" ? [3.0, 2.2] : [3.1, 2.3];
  return <mesh material={mat} rotation-x={-Math.PI / 2} position={[0.2, 0.006, 0.3]} receiveShadow><planeGeometry args={[w, d]} /></mesh>;
};

// ---------------------------------------------------------------- end table + lamp, pictures, curtains
export const EndTable: React.FC<{ pos: V3; era: Era8; tod: Tod }> = ({ pos, era, tod }) => {
  const wood = useSoft("wood", COFFEE_STYLE[era].wood, 0.8, 0.8, 0.55);
  const m = useMemo(() => ({ phone: std(era === "e86" ? "#c8a060" : era === "e62" ? "#1a1a1a" : "#e8e4dc", 0.35), dark: std("#1a1a1c", 0.4) }), [era]);
  if (!wood) return null;
  const on = tod === "eve" ? 1 : 0;
  const lampStyle: Record<Era8, { base: string; shade: string }> = { e62: { base: "#3f7f80", shade: "#f2e8d0" }, e86: { base: "#c8a060", shade: "#e8d8b0" }, e02: { base: "#2e4a3a", shade: "#f0e4c8" }, e17: { base: "#c8c4bc", shade: "#f4f0ea" }, e26: { base: "#c8b49a", shade: "#f4efe6" } };
  return (
    <group position={pos}>
      <mesh material={wood} position-y={0.56} castShadow receiveShadow><boxGeometry args={[0.48, 0.035, 0.48]} /></mesh>
      <mesh material={wood} position-y={0.28} castShadow receiveShadow><boxGeometry args={[0.42, 0.52, 0.42]} /></mesh>
      <TableLamp pos={[0.04, 0.578, -0.04]} on={on} light={0.8} base={lampStyle[era].base} shade={lampStyle[era].shade} />
      {/* an era phone / mug next to the lamp */}
      {era === "e62" || era === "e86" ? (
        <group position={[-0.12, 0.578, 0.12]} rotation-y={0.5}>
          <mesh material={m.phone} position-y={0.04} castShadow><boxGeometry args={[0.18, 0.08, 0.2]} /></mesh>
          <mesh material={m.phone} position-y={0.095} rotation-z={Math.PI / 2} castShadow><capsuleGeometry args={[0.022, 0.15, 4, 10]} /></mesh>
        </group>
      ) : <Mug pos={[-0.12, 0.578, 0.12]} color={era === "e02" ? "#8a1820" : "#e8e2d6"} rotY={1.2} tea={false} />}
    </group>
  );
};

/** pictures on the back wall: a small gallery left of the TV and right of the doorway, a bigger one above the TV */
export const WallDecor: React.FC<{ era: Era8 }> = ({ era }) => {
  const Z = ROOM.z0 + 0.003;
  const frame = era === "e62" ? "#c8a050" : era === "e86" ? "#4a2e1a" : era === "e02" ? "#6a4a2a" : era === "e17" ? "#1e1e20" : "#c8a878";
  return (
    <group>
      <Frame pos={[-1.5, 1.68, Z]} w={era === "e17" || era === "e26" ? 0.8 : 0.5} h={era === "e17" || era === "e26" ? 0.5 : 0.38} map={familySnap(era === "e17" ? 0 : 2)} frame={frame} mat={0.04} />
      <Frame pos={[-2.32, 1.55, Z]} w={0.26} h={0.32} map={familySnap(1)} frame={frame} mat={0.03} />
      <Frame pos={[2.3, 1.6, Z]} w={0.3} h={0.38} map={familySnap(3)} frame={frame} mat={0.03} />
      <Frame pos={[2.3, 1.12, Z]} w={0.22} h={0.17} map={familySnap(0)} frame={frame} mat={0.02} />
    </group>
  );
};
/** floor lamp next to the armchair (1962 / 2015 tripod style; other eras a tall pole lamp) */
export const CornerLamp: React.FC<{ era: Era8; tod: Tod; pos: V3 }> = ({ tod, pos }) => <FloorLamp pos={pos} on={tod === "eve" ? 1 : 0} light={1.2} />;
void NoInk;
