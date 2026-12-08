// A big retro American motorhome (Class A, 1970s look), built in code. No brand, no logo.
// Local frame: origin on the ground under the middle of the body, FRONT = +z, width along x, y up. The door is on the
// right-hand (passenger) side = local -x. 8.8 m long, 2.44 m wide, 3.5 m high with the roof unit.
//   <RV pos rotY wheelTurn honk />        rotY = 0 drives toward +z, PI/2 toward +x, PI toward -z (away from a +z camera)
//   rvDrive(path, f, distKeys)            drive along a path: pos, heading, wheel spin, body bounce / pitch, brake lights
//   rvHonk(f, at)                         "beep-beep" envelope 0..1 for `honk` (and the SFX: beeps start at `at`, `at + 7`)
//   rvToWorld(state, RV_POINTS.sticker)   world point of a local point (bumper sticker, roof top for a counter, front)
//   stickerCam(state, f0, f1)             camera keys for the macro push-in on the bumper sticker
// Body: the side profile (rounded front cap, wheel arches) is one extruded shape with rounded edges; its side caps carry
// the hand-painted livery (UV = metres), the rest is cream paint. Glass, chrome and lamps are separate meshes.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useStage } from "../../../engine/context";
import { glide, tween } from "../../../engine/camera";
import type { CamKey, V3 } from "../../../engine/camera";
import { FaceSprite, MAT, lathe, soundLinesTex } from "../locations/boomer/kit";
import { RV_COL, SIDE_TEX, STICKER_SIZE, awningTex, curtainTex, faceDecal, grilleTex, plateTex, sideLivery, stickerTex } from "../locations/boomer/rvPaint";

// ---------------------------------------------------------------- dimensions
const L2 = 4.4, W = 2.44, HW = W / 2, YB = 0.46, ROOF = 3.2, ARCH_R = 0.66, ARCH_Y = 0.5;
export const RV_DIM = { length: 8.8, width: W, height: 3.5, roofY: ROOF, wheelR: 0.5, frontAxle: 2.55, rearAxle: -1.95, rearZ: -L2, frontZ: L2 + 0.05 };
const FA = RV_DIM.frontAxle, RA = RV_DIM.rearAxle, WR = RV_DIM.wheelR;
// front cap curve (side view, s = local z): windshield top -> roof
const CAP: [number, number][] = [[L2 - 0.3, 2.42], [L2 - 0.4, 2.86], [L2 - 0.66, 3.18], [L2 - 1.25, ROOF]];
const capAt = (t: number): [number, number] => {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * CAP[0][0] + b * CAP[1][0] + c * CAP[2][0] + d * CAP[3][0], a * CAP[0][1] + b * CAP[1][1] + c * CAP[2][1] + d * CAP[3][1]];
};
const BUMPER_Y = 0.56, REAR_BUMPER_Z = -L2 - 0.1;

/** named local points (m) */
export const RV_POINTS = {
  sticker: [-0.15, BUMPER_Y, REAR_BUMPER_Z - 0.085] as V3,   // centre of the bumper sticker, facing -z
  roofTop: [0, 3.62, -0.3] as V3,                             // just above the roof unit (a $ counter over the RV)
  front: [0, 1.7, L2 + 0.1] as V3,
  rear: [0, 1.6, -L2 - 0.1] as V3,
  horn: [0.75, 1.55, L2 + 0.25] as V3,                        // where the honk lines pop
};

// ---------------------------------------------------------------- geometry
function bodyGeo() {
  const s = new THREE.Shape();
  s.moveTo(-L2 + 0.14, YB);
  s.lineTo(RA - ARCH_R, YB);
  s.absarc(RA, ARCH_Y, ARCH_R, Math.PI, 0, true);
  s.lineTo(FA - ARCH_R, YB);
  s.absarc(FA, ARCH_Y, ARCH_R, Math.PI, 0, true);
  s.lineTo(L2 - 0.26, YB);
  s.quadraticCurveTo(L2 + 0.02, YB, L2 + 0.02, YB + 0.3);
  s.lineTo(L2 + 0.05, 1.32);
  s.lineTo(L2 - 0.02, 1.42);
  s.lineTo(CAP[0][0], CAP[0][1]);
  s.bezierCurveTo(CAP[1][0], CAP[1][1], CAP[2][0], CAP[2][1], CAP[3][0], CAP[3][1]);
  s.lineTo(-L2 + 0.16, ROOF);
  s.quadraticCurveTo(-L2, ROOF, -L2, ROOF - 0.16);
  s.lineTo(-L2, YB + 0.14);
  s.quadraticCurveTo(-L2, YB, -L2 + 0.14, YB);
  const bt = 0.09, depth = W - 2 * bt;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelOffset: -bt, bevelSegments: 4, curveSegments: 14, steps: 1 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);   // shape x (s) -> +z, extrusion -> -x
  g.computeVertexNormals();
  return g;
}

/** flat polygon on a side of the body, in (s, y) metres, at x, facing +x (face = 1) or -x (face = -1); uv(s, y) */
function sidePoly(pts: [number, number][], x: number, face: 1 | -1, uv: (s: number, y: number) => [number, number]) {
  const tri = THREE.ShapeUtils.triangulateShape(pts.map(([a, b]) => new THREE.Vector2(a, b)), []);
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  pts.forEach(([s, y]) => { pos.push(x, y, s); uvs.push(...uv(s, y)); });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (const [a, b, c] of tri) {
    A.fromArray(pos, a * 3); B.fromArray(pos, b * 3); C.fromArray(pos, c * 3);
    const n = B.sub(A).cross(C.sub(A));
    if (Math.sign(n.x) === face) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** rounded rectangle in (s, y) */
const rrect = (s0: number, s1: number, y0: number, y1: number, r: number): [number, number][] => {
  const out: [number, number][] = [];
  const c = (cx: number, cy: number, a0: number) => { for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  c(s1 - r, y0 + r, -Math.PI / 2); c(s1 - r, y1 - r, 0); c(s0 + r, y1 - r, Math.PI / 2); c(s0 + r, y0 + r, Math.PI);
  return out;
};
const inflate = (p: [number, number][], d: number): [number, number][] => {
  let cx = 0, cy = 0; p.forEach(([a, b]) => { cx += a; cy += b; }); cx /= p.length; cy /= p.length;
  return p.map(([a, b]) => { const dx = a - cx, dy = b - cy; return [a + Math.sign(dx) * d, b + Math.sign(dy) * d]; });
};

type Win = { pts: [number, number][]; curtain?: number };
const WINDOWS: { right: Win[]; left: Win[] } = (() => {
  const cab = (): [number, number][] => { const fx = (y: number) => L2 - 0.2 - 0.28 * (y - 1.42); return [[3.2, 1.52], [fx(1.52), 1.52], [fx(2.32), 2.32], [3.2, 2.32]]; };
  const common: Win[] = [
    { pts: cab() },
    { pts: rrect(1.98, 2.9, 1.56, 2.3, 0.07), curtain: 0.6 },
    { pts: rrect(-0.75, 0.75, 1.5, 2.34, 0.08), curtain: 0.45 },
    { pts: rrect(-3.75, -2.6, 1.6, 2.3, 0.07), curtain: 0.65 },
  ];
  return { right: common, left: [...common, { pts: rrect(1.0, 1.7, 1.56, 2.3, 0.07), curtain: 0.5 }] };
})();
const DOOR = { s0: 0.98, s1: 1.74, y0: 0.6, y1: 2.62 };

/** tyre / rim / hubcap built around +y (outward = +y), to be turned onto the axle by the parent */
function wheelGeos() {
  const tyre = lathe([[0.3, -0.115], [0.42, -0.13], [0.475, -0.12], [0.5, -0.085], [0.505, 0], [0.5, 0.085], [0.475, 0.12], [0.42, 0.13], [0.3, 0.115]], 36);
  const rim = new THREE.CylinderGeometry(0.31, 0.31, 0.2, 28);
  const cap = lathe([[0.315, 0.0], [0.3, 0.025], [0.25, 0.045], [0.17, 0.065], [0.09, 0.075], [0.0, 0.08]], 32);
  const slot = new THREE.BoxGeometry(0.03, 0.012, 0.09);
  const nut = new THREE.CylinderGeometry(0.016, 0.016, 0.02, 6);
  return { tyre, rim, cap, slot, nut };
}

// ---------------------------------------------------------------- materials (once)
let M: ReturnType<typeof makeMats> | null = null;
function makeMats() {
  const side = sideLivery().clone();
  side.repeat.set(1 / SIDE_TEX.len, 1 / SIDE_TEX.h); side.offset.set(-SIDE_TEX.s0 / SIDE_TEX.len, 0); side.needsUpdate = true;
  const paint = { roughness: 0.42, metalness: 0 };
  const glassBase = { roughness: 0.07, metalness: 0.35 };
  const lamp = (c: string, e: string) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 1, roughness: 0.2 });
  const awn = awningTex().clone(); awn.wrapS = awn.wrapT = THREE.RepeatWrapping; awn.repeat.set(1, 7.6); awn.needsUpdate = true;
  return {
    livery: new THREE.MeshStandardMaterial({ map: side, ...paint }),
    paint: new THREE.MeshStandardMaterial({ color: RV_COL.cream, ...paint }),
    roof: new THREE.MeshStandardMaterial({ color: "#e6e2d8", roughness: 0.6 }),
    rear: new THREE.MeshStandardMaterial({ map: faceDecal("rear", W - 0.2, YB, ROOF, -L2), ...paint }),
    front: new THREE.MeshStandardMaterial({ map: faceDecal("front", W - 0.2, 0.78, 1.32, L2), ...paint }),
    glass: new THREE.MeshStandardMaterial({ color: "#1c232b", ...glassBase }),
    curtains: [0.45, 0.5, 0.6, 0.65].reduce((o, k) => { o[k] = new THREE.MeshStandardMaterial({ map: curtainTex(k), ...glassBase, metalness: 0.25, color: "#c8c8c8" }); return o; }, {} as Record<number, THREE.MeshStandardMaterial>),
    gasket: new THREE.MeshStandardMaterial({ color: "#26241f", roughness: 0.7 }),
    frame: new THREE.MeshStandardMaterial({ color: "#c3c5c4", metalness: 0.9, roughness: 0.32 }),
    seam: new THREE.MeshStandardMaterial({ color: "#3a2c20", roughness: 0.8 }),
    well: new THREE.MeshStandardMaterial({ color: "#0d0c0b", roughness: 1 }),
    tyre: new THREE.MeshStandardMaterial({ color: "#1d1c1b", roughness: 0.9, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ color: "#3b3b3b", roughness: 0.5, metalness: 0.6 }),
    cap: new THREE.MeshStandardMaterial({ color: "#e8eaee", metalness: 1, roughness: 0.14, side: THREE.DoubleSide }),
    head: lamp("#fffaf0", "#fff1c8"),
    amber: lamp("#ffb347", "#ff9a1f"),
    tail: lamp("#b3121a", "#ff1d1d"),
    marker: lamp("#ffb347", "#ff9a1f"),
    // the sticker keeps a small emissive lift so it stays readable in the RV's shade (macro close-up)
    sticker: new THREE.MeshStandardMaterial({ map: stickerTex(), emissiveMap: stickerTex(), emissive: "#ffffff", emissiveIntensity: 0.28, roughness: 0.55, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
    plate: new THREE.MeshStandardMaterial({ map: plateTex(), emissiveMap: plateTex(), emissive: "#ffffff", emissiveIntensity: 0.12, roughness: 0.5, metalness: 0.2 }),
    grille: new THREE.MeshStandardMaterial({ map: grilleTex(), roughness: 0.35, metalness: 0.6 }),
    awning: new THREE.MeshStandardMaterial({ map: awn, roughness: 0.85 }),
    ac: new THREE.MeshStandardMaterial({ color: "#ebe9e3", roughness: 0.55 }),
  };
}
const mats = () => (M ??= makeMats());

let G: ReturnType<typeof makeGeos> | null = null;
function makeGeos() {
  const right = WINDOWS.right.map((w) => ({ w, frame: sidePoly(inflate(w.pts, 0.035), -HW - 0.004, -1, (s, y) => [s, y]), glass: sidePoly(w.pts, -HW - 0.012, -1, (s, y) => { const xs = w.pts.map((p) => p[0]), ys = w.pts.map((p) => p[1]); const s0 = Math.min(...xs), s1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return [(s - s0) / (s1 - s0), (y - y0) / (y1 - y0)]; }) }));
  const left = WINDOWS.left.map((w) => ({ w, frame: sidePoly(inflate(w.pts, 0.035), HW + 0.004, 1, (s, y) => [s, y]), glass: sidePoly(w.pts, HW + 0.012, 1, (s, y) => { const xs = w.pts.map((p) => p[0]), ys = w.pts.map((p) => p[1]); const s0 = Math.min(...xs), s1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return [(s1 - s) / (s1 - s0), (y - y0) / (y1 - y0)]; }) }));
  const D = DOOR;
  const door = sidePoly(rrect(D.s0, D.s1, D.y0, D.y1, 0.05), -HW - 0.014, -1, (s, y) => [s, y]);
  const doorSeam = sidePoly(rrect(D.s0 - 0.025, D.s1 + 0.025, D.y0 - 0.025, D.y1 + 0.025, 0.06), -HW - 0.006, -1, (s, y) => [s, y]);
  const doorWin = sidePoly(rrect(D.s0 + 0.12, D.s1 - 0.12, 1.86, 2.42, 0.06), -HW - 0.022, -1, (s, y) => [(s - D.s0) / (D.s1 - D.s0), (y - 1.86) / 0.56]);
  // windshield: tilted quad on the front slope
  const ws = new THREE.Shape(); { const w = W / 2 - 0.13, h = Math.hypot(0.28, 1.0) / 2 - 0.03, r = 0.09; ws.moveTo(-w + r, -h); ws.lineTo(w - r, -h); ws.quadraticCurveTo(w, -h, w, -h + r); ws.lineTo(w, h - r); ws.quadraticCurveTo(w, h, w - r, h); ws.lineTo(-w + r, h); ws.quadraticCurveTo(-w, h, -w, h - r); ws.lineTo(-w, -h + r); ws.quadraticCurveTo(-w, -h, -w + r, -h); }
  return {
    body: bodyGeo(), right, left, door, doorSeam, doorWin,
    wind: new THREE.ShapeGeometry(ws, 6), windGasket: new THREE.ShapeGeometry(ws, 6),
    wheel: wheelGeos(),
    box: new THREE.BoxGeometry(1, 1, 1),
    bumper: new RoundedBoxGeometry(W + 0.08, 0.24, 0.16, 2, 0.035),
    ac: new RoundedBoxGeometry(0.78, 0.3, 0.98, 3, 0.07),
    lampRing: new THREE.TorusGeometry(0.083, 0.017, 8, 24),
    lens: new THREE.CircleGeometry(0.078, 24),
    rod: new THREE.CylinderGeometry(1, 1, 1, 10),
    awning: new THREE.CylinderGeometry(0.085, 0.085, 4.6, 18, 1),
    plane: new THREE.PlaneGeometry(1, 1),
  };
}
const geos = () => (G ??= makeGeos());

// ---------------------------------------------------------------- parts
const Box: React.FC<{ m: THREE.Material; p: V3; s: V3; r?: V3; shadow?: boolean }> = ({ m, p, s, r, shadow = true }) =>
  <mesh geometry={geos().box} material={m} position={p} scale={s} rotation={r ?? [0, 0, 0]} castShadow={shadow} receiveShadow />;
const Rod: React.FC<{ m: THREE.Material; a: V3; b: V3; r: number }> = ({ m, a, b, r }) => {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    return { pos: A.add(B).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), len: d.length() };
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geos().rod} material={m} position={pos} quaternion={quat} scale={[r, len, r]} castShadow />;
};

/** one wheel: `out` = direction of its outer face along x (+1 / -1); spin = rolling angle (rad) */
const Wheel: React.FC<{ p: V3; out: 1 | -1; spin: number; hubcap?: boolean }> = ({ p, out, spin, hubcap = true }) => {
  const g = geos().wheel, m = mats();
  return (
    <group position={p} rotation-x={spin}>
      <group rotation-z={-out * Math.PI / 2}>
        <mesh geometry={g.tyre} material={m.tyre} castShadow receiveShadow />
        <mesh geometry={g.rim} material={m.rim} />
        {hubcap ? (
          <group position-y={0.1}>
            <mesh geometry={g.cap} material={m.cap} castShadow />
            {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} geometry={g.slot} material={MAT().black} position={[Math.cos(a) * 0.215, 0.04, Math.sin(a) * 0.215]} rotation-y={-a} />; })}
            {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return <mesh key={i} geometry={g.nut} material={m.cap} position={[Math.cos(a) * 0.12, 0.072, Math.sin(a) * 0.12]} />; })}
          </group>
        ) : null}
      </group>
    </group>
  );
};

const Lamp: React.FC<{ p: V3 }> = ({ p }) => {
  const g = geos(), m = mats();
  return (
    <group position={p}>
      <mesh geometry={g.lampRing} material={MAT().chrome} />
      <mesh geometry={g.lens} material={m.head} position-z={0.004} />
    </group>
  );
};

// ---------------------------------------------------------------- the RV
export type RVProps = {
  pos: V3;
  rotY?: number;          // heading (rad): 0 = toward +z
  wheelTurn?: number;     // wheel rolling angle (rad) = distance / RV_DIM.wheelR (rvDrive gives it)
  honk?: number;          // 0..1: headlight flash, body jolt, brush-drawn honk lines at the front
  bounce?: number;        // body height offset on the springs (m)
  pitch?: number;         // body pitch (rad, + = nose down)
  roll?: number;          // body roll (rad)
  lights?: number;        // headlights 0..1 (sunset / night: 1)
  brake?: number;         // brake lights 0..1
  scale?: number;
  sticker?: boolean;      // default true
  dist?: number; speed?: number; // (from rvDrive, ignored)
};

export const RV: React.FC<RVProps> = ({ pos, rotY = 0, wheelTurn = 0, honk = 0, bounce = 0, pitch = 0, roll = 0, lights = 0.3, brake = 0, scale = 1, sticker = true }) => {
  const st = useStage();
  const m = mats(), g = geos(), mt = MAT();
  const headE = 0.6 + lights * 2.2 + honk * 5;
  m.head.emissiveIntensity = headE;
  m.tail.emissiveIntensity = 0.5 + lights * 0.6 + brake * 3.2;
  m.amber.emissiveIntensity = 0.4 + honk * 2.5;
  m.marker.emissiveIntensity = 0.3 + lights * 1.5;
  const jolt = honk * 0.012 * Math.sin(st.f * 2.2);
  const wsMid: V3 = [0, 1.92, L2 - 0.16], wsTilt = -Math.atan2(0.28, 1.0);
  const capP = capAt(0.62);
  // honk lines (camera-facing) at the front corner, in world space
  const hornW = rvToWorld({ pos, rotY }, RV_POINTS.horn, scale);
  const hk = Math.min(1, honk * 1.6);
  return (
    <>
      <group position={pos} rotation-y={rotY} scale={scale}>
        {/* running gear (no body motion) */}
        <Wheel p={[HW - 0.17, WR, FA]} out={1} spin={wheelTurn} />
        <Wheel p={[-HW + 0.17, WR, FA]} out={-1} spin={wheelTurn} />
        <Wheel p={[HW - 0.16, WR, RA]} out={1} spin={wheelTurn} />
        <Wheel p={[-HW + 0.16, WR, RA]} out={-1} spin={wheelTurn} />
        <Wheel p={[HW - 0.44, WR, RA]} out={1} spin={wheelTurn} hubcap={false} />
        <Wheel p={[-HW + 0.44, WR, RA]} out={-1} spin={wheelTurn} hubcap={false} />
        <Box m={m.well} p={[0, 0.34, 0.2]} s={[1.7, 0.24, 7.6]} />
        {[FA, RA].map((z) => <Box key={z} m={m.well} p={[0, 0.78, z]} s={[1.76, 0.74, ARCH_R * 2 - 0.02]} shadow={false} />)}
        {[-1, 1].map((sx) => <Box key={sx} m={mt.rubber} p={[sx * (HW - 0.24), 0.32, RA - 0.72]} s={[0.34, 0.36, 0.02]} />)}

        {/* sprung body */}
        <group position-y={bounce + jolt} rotation={[pitch, 0, roll]}>
          <mesh geometry={g.body} material={[m.livery, m.paint]} castShadow receiveShadow />
          {/* side windows */}
          {g.right.map(({ w, frame, glass }, i) => (
            <group key={`r${i}`}>
              <mesh geometry={frame} material={m.frame} />
              <mesh geometry={glass} material={w.curtain ? m.curtains[w.curtain] : m.glass} />
            </group>
          ))}
          {g.left.map(({ w, frame, glass }, i) => (
            <group key={`l${i}`}>
              <mesh geometry={frame} material={m.frame} />
              <mesh geometry={glass} material={w.curtain ? m.curtains[w.curtain] : m.glass} />
            </group>
          ))}
          {/* entry door (right side): seam, panel in the same livery, window, handle, step */}
          <mesh geometry={g.doorSeam} material={m.seam} />
          <mesh geometry={g.door} material={m.livery} castShadow />
          <mesh geometry={g.doorWin} material={m.curtains[0.5]} />
          <Box m={mt.chrome} p={[-HW - 0.03, 1.42, DOOR.s1 - 0.1]} s={[0.03, 0.05, 0.14]} />
          <Box m={mt.steel} p={[-HW + 0.05, 0.36, (DOOR.s0 + DOOR.s1) / 2]} s={[0.36, 0.05, 0.7]} />
          {/* rolled awning + folded arms */}
          <mesh geometry={g.awning} material={m.awning} position={[-HW - 0.1, 2.98, -1.45]} rotation-x={Math.PI / 2} castShadow />
          <Rod m={m.frame} a={[-HW - 0.06, 2.95, -3.7]} b={[-HW - 0.06, 0.95, -3.7]} r={0.022} />
          <Rod m={m.frame} a={[-HW - 0.06, 2.95, 0.8]} b={[-HW - 0.06, 0.95, 0.8]} r={0.022} />
          {/* windshield */}
          <group position={wsMid} rotation-x={wsTilt}>
            <mesh geometry={g.windGasket} material={m.gasket} position-z={0.006} scale={[1.03, 1.05, 1]} />
            <mesh geometry={g.wind} material={m.glass} position-z={0.012} />
            <Box m={m.gasket} p={[0, 0, 0.016]} s={[0.05, 1.0, 0.01]} shadow={false} />
            {[-0.55, 0.45].map((x) => <Box key={x} m={mt.black} p={[x, -0.4, 0.03]} s={[0.62, 0.025, 0.02]} r={[0, 0, 0.32]} shadow={false} />)}
          </group>
          {/* front fascia */}
          <mesh geometry={g.plane} material={m.front} position={[0, 1.05, L2 + 0.044]} rotation-x={0.0535} scale={[W - 0.2, 0.54, 1]} />
          <Box m={mt.chrome} p={[0, 1.02, L2 + 0.05]} s={[1.08, 0.36, 0.03]} />
          <mesh geometry={g.plane} material={m.grille} position={[0, 1.02, L2 + 0.068]} scale={[1.0, 0.3, 1]} />
          {[-0.92, -0.66, 0.66, 0.92].map((x) => <Lamp key={x} p={[x, 1.04, L2 + 0.06]} />)}
          {[-0.82, 0.82].map((x) => <Box key={x} m={m.amber} p={[x, 0.84, L2 + 0.05]} s={[0.2, 0.07, 0.03]} shadow={false} />)}
          <mesh geometry={g.bumper} material={mt.chrome} position={[0, BUMPER_Y, L2 + 0.1]} castShadow />
          {/* cab marker lights on the cap */}
          {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => <Box key={x} m={m.marker} p={[x, capP[1] + 0.02, capP[0] + 0.02]} s={[0.07, 0.035, 0.05]} r={[-0.6, 0, 0]} shadow={false} />)}
          {/* west-coast mirrors */}
          {[-1, 1].map((sx) => (
            <group key={sx}>
              <Rod m={mt.chrome} a={[sx * (HW - 0.02), 1.62, L2 - 0.35]} b={[sx * (HW + 0.24), 1.7, L2 - 0.12]} r={0.016} />
              <Box m={mt.black} p={[sx * (HW + 0.26), 1.86, L2 - 0.12]} s={[0.05, 0.36, 0.15]} />
            </group>
          ))}
          {/* roof: AC unit, vents, rails */}
          <mesh geometry={g.ac} material={m.ac} position={[0, ROOF + 0.15, -0.3]} castShadow />
          <Box m={m.ac} p={[0, ROOF + 0.05, -2.7]} s={[0.42, 0.1, 0.42]} />
          <Box m={m.ac} p={[0.45, ROOF + 0.05, 1.5]} s={[0.36, 0.09, 0.36]} />
          {[-1, 1].map((sx) => <Rod key={sx} m={m.frame} a={[sx * (HW - 0.1), ROOF + 0.07, -4.1]} b={[sx * (HW - 0.1), ROOF + 0.07, 2.4]} r={0.018} />)}
          {/* rear: stripe decal, window, ladder, spare tyre, lamps, bumper + sticker, plate */}
          <mesh geometry={g.plane} material={m.rear} position={[0, (YB + ROOF) / 2, -L2 - 0.004]} rotation-y={Math.PI} scale={[W - 0.2, ROOF - YB - 0.12, 1]} />
          <Box m={m.frame} p={[-0.25, 2.58, -L2 - 0.008]} s={[1.28, 0.62, 0.01]} shadow={false} />
          <mesh geometry={g.plane} material={m.curtains[0.6]} position={[-0.25, 2.58, -L2 - 0.016]} rotation-y={Math.PI} scale={[1.2, 0.54, 1]} />
          {[0.58, 0.98].map((x) => <Rod key={x} m={mt.chrome} a={[x, 0.72, -L2 - 0.08]} b={[x, ROOF + 0.12, -L2 - 0.08]} r={0.017} />)}
          {Array.from({ length: 8 }, (_, i) => 0.95 + i * 0.3).map((y) => <Rod key={y} m={mt.chrome} a={[0.58, y, -L2 - 0.08]} b={[0.98, y, -L2 - 0.08]} r={0.013} />)}
          <group position={[-0.3, 1.32, -L2 - 0.14]} rotation-y={Math.PI / 2}><Wheel p={[0, 0, 0]} out={1} spin={0.4} /></group>
          {[-1, 1].map((sx) => (
            <group key={sx}>
              <Box m={mt.chrome} p={[sx * (HW - 0.14), 1.16, -L2 - 0.012]} s={[0.16, 0.78, 0.02]} shadow={false} />
              <Box m={m.tail} p={[sx * (HW - 0.14), 1.08, -L2 - 0.026]} s={[0.12, 0.56, 0.02]} shadow={false} />
              <Box m={m.amber} p={[sx * (HW - 0.14), 1.47, -L2 - 0.026]} s={[0.12, 0.12, 0.02]} shadow={false} />
            </group>
          ))}
          <mesh geometry={g.bumper} material={mt.chrome} position={[0, BUMPER_Y, REAR_BUMPER_Z]} castShadow />
          {sticker ? <mesh geometry={g.plane} material={m.sticker} position={RV_POINTS.sticker} rotation-y={Math.PI} scale={[STICKER_SIZE[0], STICKER_SIZE[1], 1]} /> : null}
          <mesh geometry={g.plane} material={m.plate} position={[0.78, 0.86, -L2 - 0.012]} rotation-y={Math.PI} scale={[0.32, 0.16, 1]} />
        </group>
      </group>
      {hk > 0.02 ? <FaceSprite tex={soundLinesTex("#fff6d8", "light")} pos={hornW} size={0.9 * (0.7 + 0.3 * hk)} opacity={hk} rot={-0.5} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- driving
export type DrivePath = { curve: THREE.CatmullRomCurve3; length: number };
/** smooth path through ground points (y ignored for the heading) */
export const makePath = (pts: V3[]): DrivePath => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  return { curve, length: curve.getLength() };
};
const _p = new THREE.Vector3(), _t = new THREE.Vector3();
const pointAt = (path: DrivePath, d: number): { p: THREE.Vector3; t: THREE.Vector3 } => {
  const L = path.length, u = Math.min(1, Math.max(0, d / L));
  path.curve.getPointAt(u, _p); path.curve.getTangentAt(u, _t);
  if (d > L) _p.addScaledVector(_t, d - L);
  if (d < 0) _p.addScaledVector(_t, d);
  return { p: _p.clone(), t: _t.clone() };
};
export type DriveState = { pos: V3; rotY: number; wheelTurn: number; bounce: number; pitch: number; roll: number; brake: number; dist: number; speed: number };
/** RV state at frame f along `path`, with the distance driven given by keys [[frame, metres], ...] (eased between keys,
 *  smootherstep by default; pass ease.out for a roll-in that brakes to a stop). Speed drives the road bounce; the
 *  acceleration pitches the body (nose dips on braking) and lights the brake lamps. */
export function rvDrive(path: DrivePath, f: number, keys: [number, number][], e: (u: number) => number = glide): DriveState {
  const d = tween(f, keys, e), d1 = tween(f - 1, keys, e), d2 = tween(f - 2, keys, e);
  const v = d - d1, a = v - (d1 - d2);
  const { p, t } = pointAt(path, d);
  const { t: t1 } = pointAt(path, d1);
  const sp = Math.min(1, Math.abs(v) / 0.25);
  const bounce = (0.011 * Math.sin(d * 1.9) + 0.006 * Math.sin(d * 4.7 + 1.3) + 0.003 * Math.sin(f * 0.9)) * sp;
  const turn = Math.atan2(t.x, t.z) - Math.atan2(t1.x, t1.z);
  return {
    pos: [p.x, p.y, p.z], rotY: Math.atan2(t.x, t.z), wheelTurn: d / WR, bounce,
    pitch: Math.max(-0.025, Math.min(0.025, -a * 1.6)) + 0.004 * Math.sin(d * 1.3) * sp,
    roll: Math.max(-0.03, Math.min(0.03, -turn * 6)) + 0.004 * Math.sin(d * 0.9 + 0.7) * sp,
    brake: a < -0.003 ? Math.min(1, -a * 60) : 0, dist: d, speed: v,
  };
}
/** "beep-beep": two short pulses starting at `at` and `at + gap` (frames) */
export const rvHonk = (f: number, at: number, gap = 7, len = 5) => {
  const one = (s: number) => { const u = f - s; return u < 0 || u > len + 3 ? 0 : u < 1 ? 0.6 : u <= len ? 1 : 1 - (u - len) / 3; };
  return Math.max(one(at), one(at + gap));
};
/** world position of a local RV point */
export const rvToWorld = (s: { pos: V3; rotY?: number }, local: V3, scale = 1): V3 => {
  const r = s.rotY ?? 0, c = Math.cos(r), n = Math.sin(r), x = local[0] * scale, z = local[2] * scale;
  return [s.pos[0] + x * c + z * n, s.pos[1] + local[1] * scale, s.pos[2] - x * n + z * c];
};
/** macro push-in on the bumper sticker: camera starts `dist` m behind it (slightly to the side and above), creeps in */
export function stickerCam(s: { pos: V3; rotY?: number }, f0: number, f1: number, { dist = 2.0, side = 0.16, up = 0.06, fov = 44, push = 0 } = {}): CamKey[] {
  const c = rvToWorld(s, RV_POINTS.sticker), back = rvToWorld(s, [RV_POINTS.sticker[0] + side, RV_POINTS.sticker[1] + up, RV_POINTS.sticker[2] - dist]);
  const end = rvToWorld(s, [RV_POINTS.sticker[0] + side * 0.4, RV_POINTS.sticker[1] + up * 0.5, RV_POINTS.sticker[2] - dist * 0.78]);
  return [{ f: f0, pos: back, look: c, fov, push }, { f: f0 + Math.round((f1 - f0) * 0.15), dur: Math.round((f1 - f0) * 0.85), pos: end, look: c, fov: fov - 2 }];
}
