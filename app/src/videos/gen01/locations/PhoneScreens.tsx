// L3 PHONE SCREENS: Gen Z's phone as a 3D object (rounded pink case, thin black glass bezel, slight env reflections)
// whose screen is a brush-drawn canvas redrawn per frame-quantised state (genz/screens.ts), plus her hand: palm behind
// the phone, fingertips over the left edge and an animated thumb that types, taps ALL IN and swipes the chat away.
//   <Phone screen="chat" | "coin" | "chart" | "crash" | "live" t={localFrame} pos rot scale />
//   PhoneScreenTexture / useScreenTexture: the same screens on any surface (the desk monitor, 960 x 540 design).
//   <LiveHearts>: 3D hearts floating out of a streaming phone.
// Sizes in metres (a real phone: 74.5 x 158.5 x 8.2 mm). Local frame: +z = out of the screen, +y = up.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../engine/context";
import { NOINK } from "../../../engine/ink";
import { camQuat } from "../../../engine/camera";
import type { V3 } from "../../../engine/camera";
import { screenPx } from "../../../engine/texcache";
import { UNTONE_GLSL } from "../../../engine/tone";
import { paintTex } from "../paint";
import { PhoneScreenTexture, PHONE_DH, PHONE_DW, ScreenKind, ScreenOpts, thumbAt } from "./genz/screens";
import { BADGE, CASE_PINK, C, HOLD, THUMB, drawBadge, drawHeartSprite, drawHoldBack, drawHoldFront, drawThumb, hash, clamp01 } from "./genz/draw";

export { PhoneScreenTexture, PHONE_DW, PHONE_DH, CHAT_BEATS, COIN_BEATS, CHART_BEATS, CRASH_BEATS, LIVE_BEATS, drawScreen, thumbAt } from "./genz/screens";
export type { ScreenKind, ScreenOpts } from "./genz/screens";

export const PHONE = { w: 0.0745, h: 0.1585, d: 0.0082, r: 0.0108, sw: 0.0690, sh: 0.0690 * (PHONE_DH / PHONE_DW), sr: 0.0085 };

// ---------------------------------------------------------------- materials / geometry (shared)
const SCREEN_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uGain; uniform float uOpacity; varying vec2 vUv;
${UNTONE_GLSL}
void main() { vec4 tx = texture2D( map, vUv ); gl_FragColor = vec4( untoneNeutral( tx.rgb ) * uGain, uOpacity ); }`;
const CARD_FRAG = /* glsl */ `
uniform sampler2D map; uniform vec3 uTint; uniform float uOpacity; varying vec2 vUv;
${UNTONE_GLSL}
void main() { vec4 tx = texture2D( map, vUv ); float a = tx.a * uOpacity; if ( a < 0.03 ) discard; gl_FragColor = vec4( untoneNeutral( tx.rgb ) * uTint, a ); }`;
const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;

/** rounded-rectangle shape centred on 0 */
export function roundRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
/** flat rounded rect with 0..1 UVs over its bounds */
export function roundRectPlane(w: number, h: number, r: number, seg = 8) {
  const g = new THREE.ShapeGeometry(roundRectShape(w, h, r), seg);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
let GEO: ReturnType<typeof makeGeo> | null = null;
function makeGeo() {
  const bv = 0.0016, body = new THREE.ExtrudeGeometry(roundRectShape(PHONE.w - bv * 2, PHONE.h - bv * 2, PHONE.r - bv), { depth: PHONE.d - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 10 });
  body.translate(0, 0, -(PHONE.d - bv * 2) / 2);
  const card = (w: number, h: number, ax: number, ay: number) => { const g = new THREE.PlaneGeometry(w, h); g.translate(-ax, -ay, 0); return g; };
  const tm = 0.08 / 330; // thumb metres per design unit
  const hm = PHONE.w / HOLD.phone[2];
  return {
    body,
    glass: roundRectPlane(PHONE.w - 0.0011, PHONE.h - 0.0011, PHONE.r - 0.0006),
    screen: roundRectPlane(PHONE.sw, PHONE.sh, PHONE.sr),
    bump: new THREE.BoxGeometry(0.031, 0.031, 0.0016),
    lens: new THREE.CylinderGeometry(0.0058, 0.0062, 0.0024, 24).rotateX(Math.PI / 2),
    lensRing: new THREE.TorusGeometry(0.0062, 0.0007, 6, 24),
    button: new THREE.BoxGeometry(0.0012, 0.016, 0.0035),
    thumb: card(THUMB.w * tm, THUMB.h * tm, (THUMB.tipX / THUMB.w - 0.5) * THUMB.w * tm, (0.5 - THUMB.tipY / THUMB.h) * THUMB.h * tm),
    hold: card(HOLD.w * hm, HOLD.h * hm, ((HOLD.phone[0] + HOLD.phone[2] / 2) / HOLD.w - 0.5) * HOLD.w * hm, (0.5 - (HOLD.phone[1] + HOLD.phone[3] / 2) / HOLD.h) * HOLD.h * hm),
  };
}
const geo = () => (GEO ??= makeGeo());

const thumbTex = (press: number) => paintTex(`genz-thumb-${press}`, THUMB.w * 2, THUMB.h * 2, (g) => { g.scale(2, 2); drawThumb(g, press); });
const holdBackTex = () => paintTex("genz-hold-back", HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawHoldBack(g); });
const holdFrontTex = () => paintTex("genz-hold-front", HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawHoldFront(g); });

const cardMat = (map: THREE.Texture, tint: THREE.Color) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: CARD_FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide,
  uniforms: { map: { value: map }, uTint: { value: new THREE.Vector3(tint.r, tint.g, tint.b) }, uOpacity: { value: 1 } },
});
/** a hand card that lives in the WORLD layer as a cut-out (the ink pass reads map + alphaTest): it hides the phone's
 *  silhouette line where it overlaps the phone instead of showing the world ink through the fingers */
const worldCard = (map: THREE.Texture, tint: THREE.Color) => {
  const m = cardMat(map, tint);
  m.alphaTest = 0.5;
  (m as unknown as { map: THREE.Texture }).map = map;
  return m;
};
/** `layers={NOINK_L}`: on NOINK from creation (a ref callback / layout effect can run after the frame is drawn) */
const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);

/** texels per design unit for a surface `hM` metres tall at world point `p`, scaled from the current camera */
export function useScreenRes(p: THREE.Vector3, hM: number, designH: number, max = 3) {
  const st = useStage();
  const d = Math.hypot(st.cam.pos[0] - p.x, st.cam.pos[1] - p.y, st.cam.pos[2] - p.z);
  const want = (screenPx(hM, d, st.cam.fov, st.pxH) * 1.25) / designH;
  for (const t of [0.5, 0.75, 1, 1.5, 2, 2.5, 3]) if (t >= want && t <= max) return t;
  return max;
}

/** a screen texture that follows (kind, t) for any surface; dispose handled */
export function useScreenTexture(kind: ScreenKind, t: number, k: number, opts?: ScreenOpts, dw = PHONE_DW, dh = PHONE_DH) {
  const s = useMemo(() => new PhoneScreenTexture(dw, dh), [dw, dh]);
  useEffect(() => () => s.dispose(), [s]);
  return s.update(kind, t, k, opts);
}

/** emissive screen material (drawn colours land on screen; gain > ~1.6 starts to bloom) */
export function makeScreenMaterial() {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SCREEN_FRAG, uniforms: { map: { value: new THREE.Texture() }, uGain: { value: 1 }, uOpacity: { value: 1 } } });
}

// ---------------------------------------------------------------- <Phone>
export type PhoneProps = {
  screen: ScreenKind;
  t: number;                 // local frame of the screen animation
  pos?: V3;
  rot?: V3;                  // Euler XYZ, radians
  scale?: number;
  opts?: ScreenOpts;
  hand?: boolean;            // the holding hand (palm behind, fingertips over the left edge); default true
  thumb?: boolean;           // the animated thumb (chat / coin); default = hand
  gain?: number;             // screen brightness (1 = drawn colours)
  reflect?: number;          // glass reflection (env map intensity); default 1
  handTint?: string;         // multiply colour of the hand cards (room light), default near-white
  caseColor?: string;
};

export const Phone: React.FC<PhoneProps> = ({ screen, t, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, opts, hand = true, thumb, gain = 1, reflect = 1, handTint = "#f4ecf2", caseColor = CASE_PINK }) => {
  const G = geo();
  const showThumb = thumb ?? hand;
  const mats = useMemo(() => {
    const tint = new THREE.Color(handTint);
    return {
      case: new THREE.MeshStandardMaterial({ color: caseColor, roughness: 0.42, metalness: 0 }),
      glass: new THREE.MeshStandardMaterial({ color: "#07070b", roughness: 0.16, metalness: 0 }),
      sheen: new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.22, metalness: 0, specularIntensity: 0.45, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
      screen: makeScreenMaterial(),
      bump: new THREE.MeshStandardMaterial({ color: "#e57ea2", roughness: 0.25, metalness: 0 }),
      lens: new THREE.MeshStandardMaterial({ color: "#050507", roughness: 0.1, metalness: 0.2 }),
      ring: new THREE.MeshStandardMaterial({ color: "#c9c5cf", roughness: 0.3, metalness: 1 }),
      thumbs: [0, 1].map((p) => worldCard(thumbTex(p), tint)),
      ghosts: [0.32, 0.16].map((a) => { const m = cardMat(thumbTex(0), tint); m.uniforms.uOpacity.value = a; m.depthWrite = false; return m; }),
      back: worldCard(holdBackTex(), tint),
      front: worldCard(holdFrontTex(), tint),
    };
  }, [handTint, caseColor]);
  useEffect(() => () => { Object.values(mats).flat().forEach((m) => (m as THREE.Material).dispose()); }, [mats]);
  const root = useMemo(() => new THREE.Group(), []);
  root.position.set(...pos); root.rotation.set(rot[0], rot[1], rot[2]); root.scale.setScalar(scale);
  root.updateMatrixWorld();
  const wp = useMemo(() => new THREE.Vector3(), []);
  root.getWorldPosition(wp);
  const k = useScreenRes(wp, PHONE.sh * scale, PHONE_DH);
  const tex = useScreenTexture(screen, t, k, opts);
  mats.screen.uniforms.map.value = tex; mats.screen.uniforms.uGain.value = gain;
  mats.glass.envMapIntensity = reflect; mats.sheen.envMapIntensity = reflect * 0.9;

  const th = showThumb ? thumbAt(screen, t, opts) : null;
  const z0 = PHONE.d / 2;
  const tx = th ? (th.x / PHONE_DW - 0.5) * PHONE.sw : 0, ty = th ? (0.5 - th.y / PHONE_DH) * PHONE.sh : 0;
  const tz = th ? z0 + 0.0035 + (1 - th.press) * 0.007 : 0;
  return (
    <primitive object={root} dispose={null}>
      <mesh geometry={G.body} material={mats.case} castShadow receiveShadow />
      <mesh geometry={G.glass} material={mats.glass} position-z={z0 + 0.00005} />
      <mesh geometry={G.screen} material={mats.screen} position-z={z0 + 0.0002} />
      <mesh geometry={G.glass} material={mats.sheen} position-z={z0 + 0.0004} renderOrder={4} layers={NOINK_L} />
      {/* back: camera bump, lenses; side buttons */}
      <group position={[-0.0165, 0.0565, -z0 - 0.0008]}>
        <mesh geometry={G.bump} material={mats.bump} castShadow />
        {[[0.0068, 0.0068], [-0.0068, -0.0068], [0.0068, -0.0068]].map(([x, y], i) => (
          <group key={i} position={[x, y, -0.0012]} rotation-y={Math.PI}>
            <mesh geometry={G.lens} material={mats.lens} />
            <mesh geometry={G.lensRing} material={mats.ring} position-z={0.0012} />
          </group>
        ))}
      </group>
      <mesh geometry={G.button} material={mats.case} position={[PHONE.w / 2 + 0.0004, 0.03, 0]} />
      <mesh geometry={G.button} material={mats.case} position={[-PHONE.w / 2 - 0.0004, 0.036, 0]} />
      <mesh geometry={G.button} material={mats.case} position={[-PHONE.w / 2 - 0.0004, 0.016, 0]} />
      <group>
        {hand ? <mesh geometry={G.hold} material={mats.back} position-z={-z0 - 0.0035} renderOrder={1} /> : null}
        {hand ? <mesh geometry={G.hold} material={mats.front} position-z={z0 + 0.0025} renderOrder={5} /> : null}
        {th && th.vis ? <mesh geometry={G.thumb} material={mats.thumbs[th.press > 0.5 ? 1 : 0]} position={[tx, ty, tz]} rotation-z={-0.05 + th.press * 0.04} scale={1 - th.press * 0.04} renderOrder={6} /> : null}
      </group>
      <group layers={NOINK_L}>
        {th && th.vis && th.ghost > 0.05 ? mats.ghosts.map((m, i) => (
          <mesh key={i} geometry={G.thumb} material={m} position={[tx + (i + 1) * 0.012 * th.ghost, ty + (i + 1) * 0.0012, tz - 0.0005 * (i + 1)]} renderOrder={5} layers={NOINK_L} />
        )) : null}
      </group>
    </primitive>
  );
};

// ---------------------------------------------------------------- 3D hearts out of a live phone
const HEART_COLS = [C.pink, C.red, C.lav, "#ff9cd0", C.hot];
const heartTex = (i: number) => paintTex(`genz-heart-${i}`, 128, 128, (g) => drawHeartSprite(g, HEART_COLS[i], 500 + i));
const HEART_GEO = new THREE.PlaneGeometry(1, 1);
export type LiveHeartsProps = { origin: V3; t: number; from?: number; every?: number; life?: number; size?: number; rise?: number; spread?: number; dir?: V3; seed?: number };
/** brush hearts rising and swaying out of `origin` (world), one every `every` frames from local frame `from` */
export const LiveHearts: React.FC<LiveHeartsProps> = ({ origin, t, from = 0, every = 3, life = 40, size = 0.05, rise = 0.012, spread = 0.12, dir = [0, 0, 1], seed = 1 }) => {
  const st = useStage();
  // a pool of 16 materials (slot = heart index % 16): every live heart gets its own opacity
  const mats = useMemo(() => Array.from({ length: 16 }, (_, i) => { const m = cardMat(heartTex(i % HEART_COLS.length), new THREE.Color("#ffffff")); m.depthWrite = false; return m; }), []);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const q = useMemo(() => new THREE.Quaternion(), []);
  camQuat(st.cam, q);
  const out: React.ReactNode[] = [];
  const n1 = Math.floor((t - from) / every);
  for (let i = Math.max(0, n1 - Math.ceil(life / every)); i <= n1; i++) {
    const age = t - from - i * every;
    if (age < 0 || age > life) continue;
    const u = age / life, sw = Math.sin(age * 0.18 + i * 1.7) * spread * 0.35;
    const x = origin[0] + (hash(i, seed) - 0.5) * spread + sw + dir[0] * age * 0.004;
    const y = origin[1] + age * rise;
    const z = origin[2] + (hash(i, seed + 1) - 0.5) * spread * 0.5 + dir[2] * age * 0.004;
    const s = size * (0.6 + 0.6 * hash(i, seed + 2)) * Math.min(1, age / 5);
    const m = mats[i % mats.length];
    m.uniforms.uOpacity.value = clamp01((1 - u) * 3.5);
    out.push(<mesh key={i} geometry={HEART_GEO} material={m} position={[x, y, z]} quaternion={q} scale={s} renderOrder={7} layers={NOINK_L} />);
  }
  return <group>{out}</group>;
};

// ---------------------------------------------------------------- the STAFF badge as a 3D tumbling card
const badgeTex = (back: boolean) => paintTex(`genz-badge-${back ? "b" : "f"}`, BADGE.w * 2, BADGE.h * 2, (g) => { g.scale(2, 2); drawBadge(g, back); });
/** spin = half-turns around the card's vertical axis (keep < 0.5 so the face stays readable), roll = in-plane turns */
export type BadgeFlight = { from: V3; to: V3; t0: number; dur: number; spin?: number; roll?: number; arc?: number };
/** the lanyard badge flying from `from` to `to` (world) between local frames t0 .. t0 + dur, tumbling; size = card height (m) */
export const FlyingBadge: React.FC<{ t: number; flight: BadgeFlight; size?: number; tint?: string }> = ({ t, flight, size = 0.16, tint = "#f6eef4" }) => {
  const mats = useMemo(() => {
    const c = new THREE.Color(tint);
    return [cardMat(badgeTex(false), c), cardMat(badgeTex(true), c)].map((m) => { m.side = THREE.FrontSide; return m; });
  }, [tint]);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const geoB = useMemo(() => new THREE.PlaneGeometry((size * BADGE.w) / BADGE.h, size), [size]);
  const u = (t - flight.t0) / flight.dur;
  if (u < 0 || u > 1.05) return null;
  const e = u; // constant speed reads as a throw; the perspective does the acceleration
  const { from: a, to: b, spin = 0.35, roll = 1.25, arc = 0.25 } = flight;
  const p: V3 = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(Math.PI * e) * arc, a[2] + (b[2] - a[2]) * e];
  const ry = -0.3 + spin * Math.PI * e, rx = 0.45 * Math.sin(e * 4), rz = -0.6 - roll * Math.PI * 2 * e;
  return (
    <group position={p} rotation={[rx, ry, rz]} layers={NOINK_L}>
      <mesh geometry={geoB} material={mats[0]} renderOrder={6} layers={NOINK_L} />
      <mesh geometry={geoB} material={mats[1]} rotation-y={Math.PI} renderOrder={6} layers={NOINK_L} />
    </group>
  );
};
