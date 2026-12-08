// Video 04 props: 1968 tools. A 12-inch wooden school ruler (brush-drawn markings, metal edge), barber shears
// (open 0..1 snips) and a barber comb. Plain, no brands.
//   <Ruler pos rot/>       lies in the xz plane, length along x (0.305 m), inch edge toward -z, top at y = 0.004
//   <Shears pos rot open/> flat in the xy plane (blades toward +x, pivot at the origin), open 0 shut .. 1 wide
//   <Comb pos rot/>        flat in the xy plane, spine on top, teeth down, length along x
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "./kit";
import { cardPlane, mapMat, metal, plastic, rbox, roundRectShape } from "./kit";
import { rulerFace } from "./art";

export const RULER_M = { l: 0.305, w: 0.032, t: 0.004 };
export const Ruler: React.FC<{ pos?: V3; rot?: V3; scale?: number }> = ({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1 }) => {
  const { l, w, t } = RULER_M;
  const g = useMemo(() => ({ body: rbox(l, t, w, 0.0012, 2), face: cardPlane(l - 0.002, w - 0.002, 0.001), edge: rbox(l - 0.004, 0.0012, 0.0018, 0.0005, 1), hole: new THREE.CircleGeometry(0.0028, 16).rotateX(-Math.PI / 2) }), [l, w, t]);
  const m = useMemo(() => ({ wood: plastic("#d8a868", 0.6), face: mapMat(rulerFace(), 0.55), edge: metal("#c9cdd3", 0.3), hole: plastic("#2a1a10", 0.9) }), []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh geometry={g.body} material={m.wood} position-y={t / 2} castShadow receiveShadow />
      <mesh geometry={g.face} material={m.face} position-y={t + 0.0002} receiveShadow />
      <mesh geometry={g.edge} material={m.edge} position={[0, t - 0.0004, -w / 2 + 0.0006]} />
      <mesh geometry={g.hole} material={m.hole} position={[l / 2 - 0.012, t + 0.0004, 0.004]} />
    </group>
  );
};

// ---------------------------------------------------------------- barber shears
function bladeShape(lower: boolean) {
  const s = lower ? -1 : 1, sh = new THREE.Shape();
  // blade: from the pivot out to the tip (+x), straight cutting edge on y = 0, back edge tapering
  sh.moveTo(-0.004, 0);
  sh.lineTo(0.1, s * 0.0004);
  sh.quadraticCurveTo(0.06, s * 0.0062, 0.012, s * 0.0078);
  // shank back to the ring
  sh.quadraticCurveTo(-0.01, s * 0.009, -0.03, s * 0.012);
  sh.lineTo(-0.034, s * 0.0085);
  sh.quadraticCurveTo(-0.014, s * 0.003, -0.004, 0);
  return sh;
}
function ringShape(lower: boolean) {
  const s = lower ? -1 : 1, cx = -0.047, cy = s * 0.017, a = 0.0135, b = 0.0105;
  const sh = new THREE.Shape(); sh.absellipse(cx, cy, a, b, 0, Math.PI * 2, false, 0);
  const h = new THREE.Path(); h.absellipse(cx, cy, a - 0.0032, b - 0.0032, 0, Math.PI * 2, true, 0); sh.holes.push(h);
  return sh;
}
function tangShape() { // finger rest hooking off the lower ring
  const sh = new THREE.Shape();
  sh.moveTo(-0.054, -0.026); sh.quadraticCurveTo(-0.068, -0.036, -0.074, -0.05); sh.quadraticCurveTo(-0.07, -0.052, -0.066, -0.046); sh.quadraticCurveTo(-0.06, -0.034, -0.05, -0.028); sh.closePath();
  return sh;
}
let SHG: { up: THREE.BufferGeometry; lo: THREE.BufferGeometry; screw: THREE.BufferGeometry } | null = null;
const shearsGeo = () => SHG ??= (() => {
  const ext = (shapes: THREE.Shape[], z: number) => { const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.0022, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0004, bevelSegments: 1, curveSegments: 16 }); g.translate(0, 0, z); return g; };
  return { up: ext([bladeShape(false), ringShape(false)], 0.0004), lo: ext([bladeShape(true), ringShape(true), tangShape()], -0.0031), screw: new THREE.CylinderGeometry(0.0032, 0.0032, 0.0068, 16).rotateX(Math.PI / 2) };
})();
export const Shears: React.FC<{ pos?: V3; rot?: V3; open?: number; scale?: number }> = ({ pos = [0, 0, 0], rot = [0, 0, 0], open = 0.3, scale = 1 }) => {
  const G = shearsGeo();
  const m = useMemo(() => ({ steel: metal("#d9dde3", 0.2), screw: metal("#a9adb4", 0.3) }), []);
  const a = Math.max(0, Math.min(1, open)) * 0.28;
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh geometry={G.up} material={m.steel} rotation-z={a} castShadow />
      <mesh geometry={G.lo} material={m.steel} rotation-z={-a} castShadow />
      <mesh geometry={G.screw} material={m.screw} />
    </group>
  );
};

// ---------------------------------------------------------------- comb
let CMG: THREE.BufferGeometry | null = null;
const combGeo = () => CMG ??= (() => {
  const L = 0.178, sp = 0.0024, tw = 0.0012, spineH = 0.009, toothL = 0.017;
  const sh = new THREE.Shape();
  sh.moveTo(-L / 2, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, -spineH - toothL * 0.4);
  const n = Math.floor((L - 0.006) / sp);
  for (let i = n; i >= 0; i--) {
    const x = -L / 2 + 0.003 + i * sp, len = i > n * 0.55 ? toothL * 0.75 : toothL;  // fine teeth / coarse teeth halves
    sh.lineTo(x + tw / 2, -spineH); sh.lineTo(x + tw / 2, -spineH - len); sh.lineTo(x - tw / 2, -spineH - len); sh.lineTo(x - tw / 2, -spineH);
  }
  sh.lineTo(-L / 2, -spineH - toothL * 0.4); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0024, bevelEnabled: false });
  g.translate(0, 0, -0.0012);
  return g;
})();
export const Comb: React.FC<{ pos?: V3; rot?: V3; scale?: number; color?: string }> = ({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, color = "#1b1b1f" }) => {
  const m = useMemo(() => plastic(color, 0.35), [color]);
  return <mesh geometry={combGeo()} material={m} position={pos} rotation={rot} scale={scale} castShadow />;
};
void roundRectShape;
