// Video 06 living room furniture per era (agent A): sofa / armchair (one parametric builder + video 03's OldCouch for
// 1981 / 1998), coffee tables with a lower shelf, rugs, an end table, wall pictures, curtains, small era props.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { usePBR } from "../../../../engine/assets";
import { NoInk } from "../../../gen01/locations/house/kit";
import { useCloth, tex } from "../../../gen03/locations/rooms/cloth";
import { OldCouch } from "../../../gen03/locations/rooms/living02";
import { cushionGeo, pleatGeo, Frame, TableLamp, FloorLamp, Mug } from "../../../gen03/locations/rooms/furniture";
import { B } from "../../../gen01/locations/genz/draw";
import type { Era6 } from "../../eras";
import { COFFEE, ROOM, Tod } from "./layout";
import { areaRug, braidedRug, tex6 } from "./draw";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- sofa / armchair
type SofaStyle = { fabric: string; color: string; rep: number; legs: "taper" | "block" | "metal" | "hidden"; legColor: string; seats: number; backH: number; armH: number; arm: number; seatH: number; buttons?: boolean; pillows: string[] };
export const SOFA_STYLE: Record<Exclude<Era6, "e81" | "e98">, SofaStyle> = {
  e62: { fabric: "waffle_pique_cotton", color: "#3f7f80", rep: 3, legs: "taper", legColor: "#4a2e1a", seats: 3, backH: 0.34, armH: 0.2, arm: 0.12, seatH: 0.42, buttons: true, pillows: ["#e8b83a", "#c8302e"] },
  e15: { fabric: "velour_velvet", color: "#8c8e92", rep: 2, legs: "block", legColor: "#2a2420", seats: 2, backH: 0.42, armH: 0.22, arm: 0.17, seatH: 0.44, pillows: ["#a82a2a", "#f2f0ea", "#3a3a3e"] },
  e26: { fabric: "curly_teddy_natural", color: "#e6dfd2", rep: 3, legs: "hidden", legColor: "#8a6a4a", seats: 2, backH: 0.4, armH: 0.24, arm: 0.2, seatH: 0.42, pillows: ["#a8463a", "#7a8a6e", "#c8b89a"] },
};
/** a sofa / chair facing +z, centred on `pos` (floor), length `len` */
export const Sofa: React.FC<{ pos: V3; rotY?: number; len: number; s: SofaStyle; seats?: number }> = ({ pos, rotY = 0, len, s, seats }) => {
  const fab = useCloth(s.fabric, s.color, s.rep, s.rep * 0.6, { normalScale: 0.7 });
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
/** the era sofa against the right wall (facing -x) */
export const EraSofa: React.FC<{ era: Era6; pos: V3; len: number }> = ({ era, pos, len }) => {
  const rot = -Math.PI / 2;
  if (era === "e81" || era === "e98") return (
    <group position={pos} rotation-y={rot}>
      <OldCouch pos={[0, 0, 0.0]} color={era === "e81" ? "#8a6236" : "#7a2e32"} afghan={era === "e81"} />
    </group>
  );
  return <Sofa pos={pos} rotY={rot} len={len} s={SOFA_STYLE[era]} />;
};
export const EraArmchair: React.FC<{ era: Era6; pos: V3; rotY: number }> = ({ era, pos, rotY }) => {
  const s: SofaStyle = era === "e62" ? { ...SOFA_STYLE.e62, color: "#c8963a", pillows: [] } : era === "e81" ? { ...SOFA_STYLE.e62, fabric: "velour_velvet", color: "#7a5030", legs: "hidden", buttons: false, backH: 0.5, arm: 0.18, armH: 0.26, pillows: [] }
    : era === "e98" ? { ...SOFA_STYLE.e15, color: "#2e4a3a", legs: "block", backH: 0.48, arm: 0.17, pillows: [] } : era === "e15" ? { ...SOFA_STYLE.e15, color: "#c8c2b8", pillows: [] } : { ...SOFA_STYLE.e26, color: "#b89a7a", fabric: "velour_velvet", pillows: [] };
  return <Sofa pos={pos} rotY={rotY} len={0.92} s={s} seats={1} />;
};

// ---------------------------------------------------------------- coffee table
const COFFEE_STYLE: Record<Era6, { wood: string; legs: "taper" | "block" | "metal" | "box"; legC: string }> = {
  e62: { wood: "#7a4a2a", legs: "taper", legC: "#3a2414" }, e81: { wood: "#4e321e", legs: "block", legC: "#4e321e" },
  e98: { wood: "#c08a52", legs: "block", legC: "#c08a52" }, e15: { wood: "#e8e4de", legs: "metal", legC: "#2a2a2c" }, e26: { wood: "#d8b080", legs: "box", legC: "#d8b080" },
};
export const CoffeeTable: React.FC<{ era: Era6; items?: boolean }> = ({ era, items = true }) => {
  const S = COFFEE_STYLE[era];
  const wood = useCloth("dark_wood", S.wood, 1.2, 0.6);
  const m = useMemo(() => ({ leg: std(S.legC, 0.45, S.legs === "metal" ? 0.8 : 0), mag: [std("#c83a2a", 0.8), std("#3a6aa8", 0.8), std("#e8d8b0", 0.8), std("#2a2a2a", 0.8)], bowl: std(era === "e26" ? "#c8b49a" : era === "e15" ? "#f2f0ea" : "#d8d8d8", 0.25, era === "e62" ? 0.8 : 0), candy: [std("#d8281e", 0.3), std("#2a9a4a", 0.3), std("#f4f0e6", 0.3)] }), [S, era]);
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
export const EraRug: React.FC<{ era: Era6 }> = ({ era }) => {
  const shag = usePBR(tex("curly_teddy_natural", 4, 3, { color: "#b8682e", normalScale: 1.6 }));
  const m = useMemo(() => {
    if (era === "e81") return null;
    const t = era === "e62" ? braidedRug() : areaRug(era);
    return std("#ffffff", 0.95, 0, { map: t, alphaTest: era === "e62" ? 0.5 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }, [era]);
  const mat = era === "e81" ? shag : m;
  if (!mat) return null;
  if (era === "e81") { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; }
  const [w, d] = era === "e62" ? [3.0, 2.2] : [3.1, 2.3];
  return <mesh material={mat} rotation-x={-Math.PI / 2} position={[0.05, 0.006, -0.12]} receiveShadow><planeGeometry args={[w, d]} /></mesh>;
};

// ---------------------------------------------------------------- end table + lamp, pictures, curtains
export const EndTable: React.FC<{ pos: V3; era: Era6; tod: Tod }> = ({ pos, era, tod }) => {
  const wood = useCloth("dark_wood", COFFEE_STYLE[era].wood, 0.5, 0.5);
  const m = useMemo(() => ({ phone: std(era === "e81" ? "#c8a060" : era === "e62" ? "#1a1a1a" : "#e8e4dc", 0.35), dark: std("#1a1a1c", 0.4) }), [era]);
  if (!wood) return null;
  const on = tod === "eve" ? 1 : 0;
  const lampStyle: Record<Era6, { base: string; shade: string }> = { e62: { base: "#3f7f80", shade: "#f2e8d0" }, e81: { base: "#c8a060", shade: "#e8d8b0" }, e98: { base: "#2e4a3a", shade: "#f0e4c8" }, e15: { base: "#c8c4bc", shade: "#f4f0ea" }, e26: { base: "#c8b49a", shade: "#f4efe6" } };
  return (
    <group position={pos}>
      <mesh material={wood} position-y={0.56} castShadow receiveShadow><boxGeometry args={[0.48, 0.035, 0.48]} /></mesh>
      <mesh material={wood} position-y={0.28} castShadow receiveShadow><boxGeometry args={[0.42, 0.52, 0.42]} /></mesh>
      <TableLamp pos={[0.04, 0.578, -0.04]} on={on} light={0.8} base={lampStyle[era].base} shade={lampStyle[era].shade} />
      {/* an era phone / mug next to the lamp */}
      {era === "e62" || era === "e81" ? (
        <group position={[-0.12, 0.578, 0.12]} rotation-y={0.5}>
          <mesh material={m.phone} position-y={0.04} castShadow><boxGeometry args={[0.18, 0.08, 0.2]} /></mesh>
          <mesh material={m.phone} position-y={0.095} rotation-z={Math.PI / 2} castShadow><capsuleGeometry args={[0.022, 0.15, 4, 10]} /></mesh>
        </group>
      ) : <Mug pos={[-0.12, 0.578, 0.12]} color={era === "e98" ? "#8a1820" : "#e8e2d6"} rotY={1.2} tea={false} />}
    </group>
  );
};

/** a brush-drawn family snapshot (POT) */
export const familySnap = (k: number) => tex6(`snap-${k}`, 256, 256, (g) => {
  g.fillStyle = ["#9cc4e4", "#c8d8a8", "#e8c8a8", "#b8c8e0"][k % 4]; g.fillRect(0, 0, 256, 256);
  B.fill(g, B.wobble([[0, 170], [256, 160], [256, 256], [0, 256]], 2, k + 3, true), ["#e9d2a0", "#7a9a5a", "#c89a6a", "#f2f2f2"][k % 4]);
  for (let p = 0; p < 2 + (k % 2); p++) { const x = 70 + p * 60; B.dab(g, x, 170, 18, 44, ["#d6402f", "#3a7bd5", "#e8b83a"][(p + k) % 3], k * 3 + p); B.dab(g, x, 118, 15, 16, ["#c98e68", "#8a5a3a", "#f0c8a0"][(p + k) % 3], k * 5 + p); }
});
export const WallDecor: React.FC<{ era: Era6 }> = ({ era }) => {
  const X0 = ROOM.x0, X1 = ROOM.x1;
  const frame = era === "e62" ? "#c8a050" : era === "e81" ? "#4a2e1a" : era === "e98" ? "#6a4a2a" : era === "e15" ? "#1e1e20" : "#c8a878";
  return (
    <group>
      {/* left wall photos */}
      <Frame pos={[X0 + 0.003, 1.55, 0.2]} rotY={Math.PI / 2} w={0.3} h={0.38} map={familySnap(1)} frame={frame} mat={0.03} />
      <Frame pos={[X0 + 0.003, 1.62, 0.65]} rotY={Math.PI / 2} w={0.26} h={0.26} map={familySnap(2)} frame={frame} mat={0.03} />
      <Frame pos={[X0 + 0.003, 1.3, 0.62]} rotY={Math.PI / 2} w={0.22} h={0.17} map={familySnap(3)} frame={frame} mat={0.02} />
      {/* right wall above the sofa */}
      {era === "e62" ? <Starburst pos={[X1 - 0.004, 1.62, 0.55]} /> : <Frame pos={[X1 - 0.003, 1.55, 0.55]} rotY={-Math.PI / 2} w={era === "e26" ? 0.9 : 0.7} h={era === "e26" ? 0.6 : 0.5} map={familySnap(era === "e15" ? 0 : 3)} frame={frame} mat={0.05} />}
    </group>
  );
};
/** 1962 starburst wall clock (brass rays, teak centre) on the right wall */
const Starburst: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => ({ brass: std("#c8a050", 0.3, 0.85), teak: std("#8a5a30", 0.5), face: std("#f2e8d0", 0.6), hand: std("#1a1a1a", 0.5) }), []);
  return (
    <group position={pos} rotation-y={-Math.PI / 2}>
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, L = i % 2 ? 0.2 : 0.3; return <mesh key={i} material={m.brass} position={[Math.cos(a) * (0.1 + L / 2), Math.sin(a) * (0.1 + L / 2), 0.012]} rotation-z={a}><boxGeometry args={[L, 0.008, 0.006]} /></mesh>; })}
      <mesh material={m.teak} position-z={0.02} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.03, 32]} /></mesh>
      <mesh material={m.face} position-z={0.0365}><circleGeometry args={[0.075, 32]} /></mesh>
      <mesh material={m.hand} position={[0.015, 0.02, 0.04]} rotation-z={-0.8}><boxGeometry args={[0.006, 0.055, 0.003]} /></mesh>
      <mesh material={m.hand} position={[-0.02, 0.006, 0.042]} rotation-z={1.3}><boxGeometry args={[0.005, 0.045, 0.003]} /></mesh>
    </group>
  );
};
const CURTAIN: Record<Era6, string> = { e62: "#e8d8a8", e81: "#a8642e", e98: "#7a1e26", e15: "#e8e4dc", e26: "#efe8dc" };
export const Curtains: React.FC<{ era: Era6 }> = ({ era }) => {
  const W = ROOM.win, h = W.y1 + 0.2 - 0.06;
  const g = useMemo(() => pleatGeo(0.26, h, 5, 0.03, 3), [h]);
  const m = useMemo(() => std(CURTAIN[era], 0.92, 0, { side: THREE.DoubleSide }), [era]);
  const rod = useMemo(() => std(era === "e62" || era === "e98" ? "#c8a050" : "#2a2826", 0.35, 0.8), [era]);
  const z = ROOM.z0 + 0.1;
  return (
    <group>
      <mesh material={rod} position={[(W.x0 + W.x1) / 2, W.y1 + 0.2, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, W.x1 - W.x0 + 0.5, 10]} /></mesh>
      {[W.x0 - 0.1, W.x1 + 0.1].map((x, i) => <mesh key={i} geometry={g} material={m} position={[x, 0.06 + h / 2, z + 0.03]} castShadow receiveShadow />)}
    </group>
  );
};
/** floor lamp next to the armchair (1962 / 2015 tripod style; other eras a tall pole lamp) */
export const CornerLamp: React.FC<{ era: Era6; tod: Tod; pos: V3 }> = ({ tod, pos }) => <FloorLamp pos={pos} on={tod === "eve" ? 1 : 0} light={1.2} />;
void NoInk;
