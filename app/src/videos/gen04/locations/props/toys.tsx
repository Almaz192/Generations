// Video 04 props: 2007 + 2017 toys, built in code (no brands):
//   <Spinner pos rot color angle blur/>   a tri-lobe fidget spinner (centre bearing + three steel weights), lying in the
//                                         xz plane; `angle` = spin (rad), `blur` 0..1 = motion-blur ghosts + swept disc
//   spinAngle(f, f0, rps)                 angle for a spinner spinning at rps revolutions / s from frame f0
//   <WheelSneaker pos rot accent wheel mirror/>  a plain sneaker with a wheel in the heel (lofted sole + upper,
//                                         brush-drawn skin, the heel notch shows the wheel from the side and below);
//                                         origin = sole bottom centre, toe to +x, lying on y = 0
//   <FocusBox pos rotY n/>                cardboard counter box "HELPS YOU FOCUS!" (drawn header) with spinners inside
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "./kit";
import { clamp01, hash, mapMat, metal, plastic, rbox, smoothstep } from "./kit";
import { focusHeader, focusTray, sneakerSole, sneakerUpper } from "./art";

// ================================================================ fidget spinner
export const SPIN = { L: 0.0265, rc: 0.0158, rl: 0.0138, t: 0.0068, r: 0.0405 };
export const SPINNER_COLORS = ["#e8402e", "#2f7de0", "#1d1d22", "#f2b632", "#3cb35a", "#8c4ad6", "#ff7a2a", "#20b8c8"];
function spinnerShape() {
  const { L, rc, rl } = SPIN, N = 216;
  const circles: [number, number, number][] = [[0, 0, rc], ...[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * L, Math.sin(a) * L, rl] as [number, number, number]; })];
  const R: number[] = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    let best = 0;
    for (const [cx, cy, r] of circles) {
      const b = cx * c + cy * s, q = cx * cx + cy * cy - r * r, disc = b * b - q;
      if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
    }
    R.push(best);
  }
  // round the concave necks: a small moving average of the radius
  const W = 9, Rs = R.map((_, i) => { let a = 0; for (let k = -W; k <= W; k++) a += R[(i + k + N) % N]; return a / (2 * W + 1); });
  const sh = new THREE.Shape();
  Rs.forEach((r, i) => { const th = (i / N) * Math.PI * 2, x = Math.cos(th) * r, y = Math.sin(th) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); });
  sh.closePath();
  const hole = (x: number, y: number, r: number) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
  sh.holes.push(hole(0, 0, 0.0112));
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + Math.PI / 2; sh.holes.push(hole(Math.cos(a) * L, Math.sin(a) * L, 0.0096)); }
  return sh;
}
let SPG: ReturnType<typeof makeSpinnerGeo> | null = null;
function makeSpinnerGeo() {
  const bv = 0.0009;
  const body = new THREE.ExtrudeGeometry(spinnerShape(), { depth: SPIN.t - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 2, curveSegments: 24 });
  body.translate(0, 0, -(SPIN.t - bv * 2) / 2); body.rotateX(-Math.PI / 2);
  const ring = new THREE.CylinderGeometry(0.0112, 0.0112, SPIN.t * 0.96, 28, 1, true);
  const cap = new THREE.CylinderGeometry(0.0098, 0.0098, 0.0026, 28);
  const capTop = new THREE.CylinderGeometry(0.0072, 0.0098, 0.0012, 28);
  const weight = new THREE.CylinderGeometry(0.0096, 0.0096, SPIN.t * 0.94, 24);
  const weightDimple = new THREE.CylinderGeometry(0.0045, 0.0045, SPIN.t * 0.96, 16);
  const disc = new THREE.CircleGeometry(SPIN.r * 1.02, 48); disc.rotateX(-Math.PI / 2);
  return { body, ring, cap, capTop, weight, weightDimple, disc };
}
const spg = () => (SPG ??= makeSpinnerGeo());
const spMats = new Map<string, ReturnType<typeof makeSpinnerMats>>();
function makeSpinnerMats(color: string) {
  const metallic = color === "#f2b632" || color === "#1d1d22";
  return {
    body: new THREE.MeshStandardMaterial({ color, roughness: metallic ? 0.3 : 0.42, metalness: metallic ? 0.55 : 0.05 }),
    ghost: new THREE.MeshStandardMaterial({ color, roughness: 0.5, transparent: true, opacity: 0.3, depthWrite: false }),
    disc: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false }),
    steel: metal("#cfd3d8", 0.25), dark: metal("#5a5e66", 0.35),
    cap: new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.18), roughness: 0.38, metalness: metallic ? 0.5 : 0.05 }),
  };
}
const spinnerMats = (c: string) => { let m = spMats.get(c); if (!m) { m = makeSpinnerMats(c); spMats.set(c, m); } return m; };
/** angle of a spinner spinning `rps` rev/s from frame f0 (spins down over `decay` s if given) */
export const spinAngle = (f: number, f0 = 0, rps = 2.2, decay = 0) => {
  const t = Math.max(0, f - f0) / 30;
  if (!decay) return t * rps * Math.PI * 2;
  const tt = Math.min(t, decay);
  return (rps * Math.PI * 2) * (tt - (tt * tt) / (2 * decay));
};
export type SpinnerProps = { pos?: V3; rot?: V3; color?: string; angle?: number; blur?: number; scale?: number; shadow?: boolean };
/** a fidget spinner lying in the xz plane (bottom at y = 0 of its pose), spun by `angle` about its axis */
export const Spinner: React.FC<SpinnerProps> = ({ pos = [0, 0, 0], rot = [0, 0, 0], color = SPINNER_COLORS[0], angle = 0, blur = 0, scale = 1, shadow = true }) => {
  const G = spg(), m = spinnerMats(color);
  const lobes = [0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * SPIN.L, -Math.sin(a) * SPIN.L] as [number, number]; });
  const y = SPIN.t / 2;
  const ghosts = blur > 0 ? [1, 2, 3, 4] : [];
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <group position-y={y}>
        <group rotation-y={angle}>
          <mesh geometry={G.body} material={m.body} castShadow={shadow} receiveShadow />
          {lobes.map(([x, z], k) => (
            <group key={k} position={[x, 0, z]}>
              <mesh geometry={G.weight} material={m.steel} castShadow={shadow} />
              <mesh geometry={G.weightDimple} material={m.dark} />
            </group>
          ))}
        </group>
        {/* the centre bearing does not spin with the body (held by the fingers) */}
        <mesh geometry={G.ring} material={m.steel} />
        <mesh geometry={G.cap} material={m.cap} position-y={SPIN.t / 2 + 0.0008} castShadow={shadow} />
        <mesh geometry={G.capTop} material={m.cap} position-y={SPIN.t / 2 + 0.0026} />
        <mesh geometry={G.cap} material={m.cap} position-y={-SPIN.t / 2 - 0.0008} />
        {ghosts.map((k) => <mesh key={k} geometry={G.body} material={m.ghost} rotation-y={angle - k * 0.16 * blur} renderOrder={3} />)}
        {blur > 0 ? <mesh geometry={G.disc} material={m.disc} position-y={SPIN.t / 2 + 0.0002} renderOrder={4} /> : null}
      </group>
    </group>
  );
};

// ================================================================ the wheeled sneaker
export const SHOE = { L: 0.265, wheelX: 0.052, wheelY: 0.017, wheelR: 0.0185 };
const knots = (x: number, xs: number[], ys: number[]) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) { const u = (x - xs[i - 1]) / (xs[i] - xs[i - 1]); const s = u * u * (3 - 2 * u); return ys[i - 1] + (ys[i] - ys[i - 1]) * s; }
  return ys[ys.length - 1];
};
/** half-width of the footprint at x (0 = heel .. L = toe): round heel, narrow arch, wide ball, round toe */
function halfW(x: number) {
  const L = SHOE.L, u = x / L;
  const base = knots(u, [0.08, 0.3, 0.55, 0.72, 0.86, 0.93], [0.036, 0.033, 0.043, 0.046, 0.042, 0.034]);
  const heel = 0.03, toe = 0.05;
  const h = x < heel ? Math.sqrt(Math.max(0, 1 - ((heel - x) / heel) ** 2)) : 1;
  const t = x > L - toe ? Math.sqrt(Math.max(0, 1 - ((x - (L - toe)) / toe) ** 2)) : 1;
  return base * h * t;
}
const soleTop = (x: number) => knots(x / SHOE.L, [0, 0.25, 0.5, 0.85, 1], [0.044, 0.042, 0.03, 0.026, 0.03]);
function soleBottom(x: number) {
  const u = x / SHOE.L;
  let y = 0.013 * smoothstep((u - 0.8) / 0.2) ** 1.4;           // toe spring
  const dx = x - SHOE.wheelX, R = SHOE.wheelR + 0.0025;
  if (Math.abs(dx) < R) y = Math.max(y, SHOE.wheelY + Math.sqrt(R * R - dx * dx) - 0.0035);   // the wheel notch
  return y;
}
const upperTop = (x: number) => knots(x / SHOE.L, [0, 0.06, 0.2, 0.34, 0.5, 0.7, 0.86, 0.95, 1], [0.1, 0.112, 0.116, 0.108, 0.094, 0.08, 0.068, 0.058, 0.05]);
/** loft rings along x; section(x, j) -> [z, y] for j = 0..M; v = j / M */
function loft(N: number, M: number, xAt: (i: number) => number, section: (x: number, j: number) => [number, number], flip = false) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const x = xAt(i);
    for (let j = 0; j <= M; j++) { const [z, y] = section(x, j); pos.push(x - SHOE.L / 2, y, z); uv.push(x / SHOE.L, j / M); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + 1, c = a + (M + 1), d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
let SHG: ReturnType<typeof makeShoeGeo> | null = null;
function makeShoeGeo() {
  const N = 90, xAt = (i: number) => SHOE.L * (0.5 - 0.5 * Math.cos((i / N) * Math.PI)); // denser at both ends
  // sole: right wall (top -> bottom), bottom (right -> left), left wall (bottom -> top), top (left -> right)
  const M = 40;
  const sole = loft(N, M, xAt, (x, j) => {
    const hw = halfW(x) * 1.02, yt = soleTop(x), yb = soleBottom(x), r = Math.min(0.005, hw * 0.5);
    const v = j / M;
    if (v <= 0.25) { const s = v / 0.25; const y = yt + (yb + r - yt) * s; return [hw, y]; }
    if (v <= 0.75) {
      const s = (v - 0.25) / 0.5, z = hw - 2 * hw * s;
      const k = Math.abs(z) > hw - r ? r - Math.sqrt(Math.max(0, r * r - (Math.abs(z) - (hw - r)) ** 2)) : 0;
      return [z, yb + k];
    }
    const s = (v - 0.75) / 0.25; return [-hw, yb + r + (yt - yb - r) * s];
  });
  // upper: superellipse arch from the right base (v 0) over the top (v 0.5) to the left base (v 1)
  const Mu = 36;
  const upper = loft(N, Mu, xAt, (x, j) => {
    const hw = halfW(x) * 0.97, y0 = soleTop(x) - 0.005, h = Math.max(0.004, upperTop(x) - y0), n = 2.5;
    const ph = (j / Mu) * Math.PI, c = Math.cos(ph), s = Math.sin(ph);
    return [hw * Math.sign(c) * Math.abs(c) ** (2 / n), y0 + h * Math.abs(s) ** (2 / n)];
  }, true);
  const wheel = new THREE.CylinderGeometry(SHOE.wheelR, SHOE.wheelR, 0.017, 28); wheel.rotateX(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.0085, 0.0085, 0.0215, 18); hub.rotateX(Math.PI / 2);
  const collar = new THREE.TorusGeometry(1, 0.11, 8, 28);
  return { sole, upper, wheel, hub, collar };
}
const shg = () => (SHG ??= makeShoeGeo());
export type SneakerProps = { pos?: V3; rot?: V3; accent?: string; wheel?: string; mirror?: boolean; scale?: number; wheelSpin?: number };
/** one plain sneaker with a heel wheel; origin at the sole bottom centre, toe toward +x, the right side toward +z */
export const WheelSneaker: React.FC<SneakerProps> = ({ pos = [0, 0, 0], rot = [0, 0, 0], accent = "#3f8ee8", wheel = "#ff8a2a", mirror = false, scale = 1, wheelSpin = 0 }) => {
  const G = shg();
  const m = useMemo(() => ({
    upper: mapMat(sneakerUpper(accent), 0.62), sole: mapMat(sneakerSole(), 0.75),
    wheel: plastic(wheel, 0.32), hub: metal("#c9cdd3", 0.3), collar: plastic(accent, 0.6),
  }), [accent, wheel]);
  const cx = SHOE.wheelX - SHOE.L / 2;
  return (
    <group position={pos} rotation={rot} scale={[scale, scale, mirror ? -scale : scale]}>
      <mesh geometry={G.sole} material={m.sole} castShadow receiveShadow />
      <mesh geometry={G.upper} material={m.upper} castShadow receiveShadow />
      <group position={[cx, SHOE.wheelY, 0]} rotation-z={wheelSpin}>
        <mesh geometry={G.wheel} material={m.wheel} castShadow />
        <mesh geometry={G.hub} material={m.hub} />
      </group>
    </group>
  );
};

// ================================================================ HELPS YOU FOCUS box
/** an open cardboard counter box (tray + tall drawn header card) with n spinners lying in it; front faces +z */
export const FocusBox: React.FC<{ pos?: V3; rotY?: number; n?: number; scale?: number; f?: number }> = ({ pos = [0, 0, 0], rotY = 0, n = 5, scale = 1, f = 0 }) => {
  const W = 0.24, D = 0.15, Ht = 0.05, Hh = 0.17, th = 0.003;
  const g = useMemo(() => ({
    floor: rbox(W, th, D, 0.001, 1), side: rbox(th, Ht, D, 0.001, 1), front: rbox(W, Ht * 0.7, th, 0.001, 1),
    header: rbox(W, Hh, th, 0.0012, 1), face: new THREE.PlaneGeometry(W - 0.004, Hh - 0.004), trayFace: new THREE.PlaneGeometry(W - 0.004, Ht * 0.7 - 0.004),
  }), []);
  const m = useMemo(() => ({ card: plastic("#d9b98a", 0.85), inner: plastic("#f0e2c2", 0.9), header: mapMat(focusHeader(), 0.7), tray: mapMat(focusTray(), 0.7) }), []);
  const spots: [number, number, number, number][] = [[-0.075, 0.02, 0.3, 0.05], [-0.01, -0.035, 1.4, 0.1], [0.06, 0.025, 2.2, 0.04], [0.05, -0.04, 0.9, 0.12], [-0.07, -0.045, 2.8, 0.08], [0.0, 0.035, 0.1, 0.06]];
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      <mesh geometry={g.floor} material={m.inner} position-y={th / 2} receiveShadow castShadow />
      <mesh geometry={g.side} material={m.card} position={[-W / 2 + th / 2, Ht / 2, 0]} castShadow receiveShadow />
      <mesh geometry={g.side} material={m.card} position={[W / 2 - th / 2, Ht / 2, 0]} castShadow receiveShadow />
      <mesh geometry={g.front} material={m.card} position={[0, Ht * 0.35, D / 2 - th / 2]} castShadow receiveShadow />
      <mesh geometry={g.trayFace} material={m.tray} position={[0, Ht * 0.35, D / 2 + 0.0002]} />
      <group position={[0, 0, -D / 2]} rotation-x={-0.12}>
        <mesh geometry={g.header} material={m.card} position={[0, Hh / 2, 0]} castShadow receiveShadow />
        <mesh geometry={g.face} material={m.header} position={[0, Hh / 2, th / 2 + 0.0002]} />
      </group>
      {spots.slice(0, n).map(([x, z, a, tilt], i) => (
        <Spinner key={i} color={["#2f7de0", "#e8402e", "#3cb35a", "#f2b632", "#8c4ad6", "#ff7a2a"][i % 6]} pos={[x, th + 0.001 + (i % 2) * 0.004, z]} rot={[tilt, a, -tilt * 0.6]} angle={hash(i, 3) * 2 + f * 0} scale={0.98} />
      ))}
    </group>
  );
};
void clamp01;
