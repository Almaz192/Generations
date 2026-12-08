// L4 STREAM ROOM: Gen Z's bedroom streaming corner at night. Pink / purple LED glow, a ring light on a tripod with her
// phone on the holder (screen "live", floating hearts), a desk with a monitor (PhoneScreenTexture: chart / crash),
// a bed with a draped duvet, plants, brush-drawn posters, fairy lights, a neon heart. Year-later variant (`later`):
// the "HOW I GOT RICH" whiteboard on the wall behind her, the monitor shows the crash, the phone records the course.
// World (metres, y up): she stands at STREAM.mark facing +z; the ring light is 1.25 m in front of her; the usual camera
// looks back at her from +z THROUGH the ring. Room x -2..2, z -1.8 (back wall) .. 3.4 (front wall, window), ceiling 2.6.
// Realistic-but-light: CC0 1K textures (laminate, painted plaster, teddy fleece, waffle cotton) + 2 small CC0 models
// (succulent, throw pillows) + the plaza's potted tree; everything else is code. Reflections come from a tiny
// procedural environment of the room's own lights (PMREM), not an HDRI.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useThree } from "@react-three/fiber";
import { useGLB, usePBR, useSceneState, PBRSet } from "../../../engine/assets";
import { NOINK } from "../../../engine/ink";
import type { V3 } from "../../../engine/camera";
import { Phone, LiveHearts, makeScreenMaterial, useScreenRes, useScreenTexture, ScreenKind, ScreenOpts } from "./PhoneScreens";
import { courseBoard, keyboardTop, nightView, polaroids, posterSpace, posterVibes } from "./genz/decor";

// ---------------------------------------------------------------- coordinates for shots
export const STREAM = {
  mark: [0, 0, 0] as V3,                 // Gen Z soles
  ring: [0, 1.52, 1.25] as V3,           // ring-light centre (ring faces her, -z)
  ringR: 0.226,                          // outer radius
  ringPhone: [0, 1.19, 1.222] as V3,     // phone on the holder under the ring, screen toward her
  monitor: [-0.62, 1.1, -1.46] as V3,    // monitor screen centre (faces +z, turned 0.28 rad toward the room)
  board: [0.06, 1.98, -1.765] as V3,     // year-later whiteboard centre (on the back wall)
  tossFrom: [0.4, 1.68, 0.02] as V3,     // where the toss pose's badge leaves her hand (default card size)
  room: { x: [-2, 2] as [number, number], z: [-1.8, 3.4] as [number, number], h: 2.6 },
  /** camera suggestions: pos / look / fov + depth of field (focus point, blur cInf px) */
  cams: {
    thruRing: { pos: [0.02, 1.58, 2.3] as V3, look: [0, 1.4, 0] as V3, fov: 40, focus: [0, 1.4, 0] as V3, blur: 14 },
    thruRingPush: { pos: [0.02, 1.56, 1.9] as V3, look: [0, 1.44, 0] as V3, fov: 44, focus: [0, 1.44, 0] as V3, blur: 16 },
    later: { pos: [0, 1.56, 1.78] as V3, look: [0, 1.6, 0] as V3, fov: 56, focus: [0, 1.45, 0] as V3, blur: 13 }, // ring = blurred arcs top + bottom
    ringPhone: { pos: [0.12, 1.3, 0.82] as V3, look: [0, 1.2, 1.222] as V3, fov: 34, focus: [0, 1.19, 1.222] as V3, blur: 14 },
    wide: { pos: [-1.55, 1.75, 2.9] as V3, look: [0.2, 1.1, -0.6] as V3, fov: 42, focus: [0, 1.2, 0] as V3, blur: 4 },
  },
};

// ---------------------------------------------------------------- materials
const TX = (name: string, rx: number, ry: number, extra: Partial<PBRSet> = {}): PBRSet => ({
  albedo: `textures/${name}/color.jpg`, normal: `textures/${name}/normal_gl.jpg`, arm: `textures/${name}/arm.jpg`, repeat: [rx, ry], metalness: 0, ...extra,
});
const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const glow = (color: string, intensity: number) => new THREE.MeshStandardMaterial({ color: "#000000", emissive: color, emissiveIntensity: intensity, roughness: 1 });
const noInk = (o: THREE.Object3D | null) => { if (o) o.traverse((c) => c.layers.set(NOINK)); };
/** `layers={NOINK_L}` puts a mesh on NOINK when it is created (a ref / layout effect can run after the frame is drawn) */
const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);

/** box whose UVs repeat a texture every `tile` metres */
function worldBox(w: number, h: number, d: number, tile: number) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const su = ax > 0.5 ? d : w, sv = ay > 0.5 ? d : h;
    uv.setXY(i, (uv.getX(i) * su) / tile, (uv.getY(i) * sv) / tile);
  }
  return geo;
}

// ---------------------------------------------------------------- environment: the room's own lights, prefiltered once
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function roomEnv(gl: THREE.WebGLRenderer) {
  let t = envCache.get(gl);
  if (t) return t;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color("#241638"), side: THREE.BackSide }));
  box.position.set(0, 1.3, 0.6); s.add(box);
  const strip = (c: string, k: number, w: number, h: number, d: number, p: V3) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(...p); s.add(m); };
  strip("#ff4fc0", 6, 3.9, 0.06, 0.06, [0, 2.55, -1.75]);
  strip("#8a4dff", 5, 0.06, 0.06, 5, [-1.95, 2.55, 0.6]);
  strip("#8a4dff", 5, 0.06, 0.06, 5, [1.95, 2.55, 0.6]);
  strip("#ff6fd0", 3, 3.9, 0.06, 0.06, [0, 2.55, 3.35]);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3ee").multiplyScalar(8) }));
  ring.position.set(0, 1.52, 1.25); s.add(ring);
  strip("#ffcf7a", 2.5, 3.2, 0.08, 0.02, [0, 2.3, -1.75]);
  strip("#2c2350", 1, 1.3, 1.6, 0.02, [0, 1.5, 3.38]); // window
  const pm = new THREE.PMREMGenerator(gl);
  t = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  envCache.set(gl, t);
  return t;
}
const RoomEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.55 }) => {
  const { gl, scene } = useThree();
  // written while rendering (useSceneState), so the first frame of a shot already has it
  useSceneState(scene, `room|${intensity}`, () => ({ environment: roomEnv(gl), environmentIntensity: intensity }));
  return null;
};

// ---------------------------------------------------------------- shell
const Shell: React.FC = () => {
  const [x0, x1] = STREAM.room.x, [z0, z1] = STREAM.room.z, H = STREAM.room.h, W = x1 - x0, D = z1 - z0;
  const floor = usePBR(TX("laminate_floor_02", W / 1.7, D / 1.7, { normalScale: 0.8, color: "#e8dccd" }));
  const wallBack = usePBR(TX("painted_plaster_wall", W / 2, H / 2, { color: "#cfc3e6", normalScale: 0.5 }));
  const wallSide = usePBR(TX("painted_plaster_wall", D / 2, H / 2, { color: "#cfc3e6", normalScale: 0.5 }));
  const ceil = useMemo(() => std("#d9d2e6", 0.9), []);
  const trim = useMemo(() => std("#f2eef6", 0.5), []);
  const geo = useMemo(() => ({ trimX: new THREE.BoxGeometry(W, 0.08, 0.015), trimZ: new THREE.BoxGeometry(0.015, 0.08, D) }), [W, D]);
  if (!floor || !wallBack || !wallSide) return null;
  return (
    <group>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[0, 0, (z0 + z1) / 2]} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      <mesh material={ceil} rotation-x={Math.PI / 2} position={[0, H, (z0 + z1) / 2]}><planeGeometry args={[W, D]} /></mesh>
      <mesh material={wallBack} position={[0, H / 2, z0]} receiveShadow><planeGeometry args={[W, H]} /></mesh>
      <mesh material={wallBack} position={[0, H / 2, z1]} rotation-y={Math.PI} receiveShadow><planeGeometry args={[W, H]} /></mesh>
      <mesh material={wallSide} position={[x0, H / 2, (z0 + z1) / 2]} rotation-y={Math.PI / 2} receiveShadow><planeGeometry args={[D, H]} /></mesh>
      <mesh material={wallSide} position={[x1, H / 2, (z0 + z1) / 2]} rotation-y={-Math.PI / 2} receiveShadow><planeGeometry args={[D, H]} /></mesh>
      <mesh geometry={geo.trimX} material={trim} position={[0, 0.04, z0 + 0.008]} />
      <mesh geometry={geo.trimZ} material={trim} position={[x0 + 0.008, 0.04, (z0 + z1) / 2]} />
      <mesh geometry={geo.trimZ} material={trim} position={[x1 - 0.008, 0.04, (z0 + z1) / 2]} />
    </group>
  );
};

// ---------------------------------------------------------------- lights: LED strips, fairy lights, neon
const LEDs: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const [x0, x1] = STREAM.room.x, [z0, z1] = STREAM.room.z, H = STREAM.room.h;
  const m = useMemo(() => ({ pink: glow("#ff3fb0", 4.5), purple: glow("#8a4dff", 4.5) }), []);
  return (
    <group>
      <group>
        <mesh material={m.pink} position={[0, H - 0.04, z0 + 0.03]} layers={NOINK_L}><boxGeometry args={[x1 - x0 - 0.1, 0.014, 0.014]} /></mesh>
        <mesh material={m.purple} position={[x0 + 0.03, H - 0.04, (z0 + z1) / 2]} layers={NOINK_L}><boxGeometry args={[0.014, 0.014, z1 - z0 - 0.1]} /></mesh>
        <mesh material={m.purple} position={[x1 - 0.03, H - 0.04, (z0 + z1) / 2]} layers={NOINK_L}><boxGeometry args={[0.014, 0.014, z1 - z0 - 0.1]} /></mesh>
        <mesh material={m.pink} position={[0, H - 0.04, z1 - 0.03]} layers={NOINK_L}><boxGeometry args={[x1 - x0 - 0.1, 0.014, 0.014]} /></mesh>
      </group>
      {[-1.3, 0, 1.3].map((x) => <pointLight key={x} color="#ff4fc0" intensity={1.6 * k} distance={3.2} decay={2} position={[x, H - 0.16, z0 + 0.3]} />)}
      <pointLight color="#7a4dff" intensity={1.5 * k} distance={4} decay={2} position={[x0 + 0.3, H - 0.2, 0.4]} />
      <pointLight color="#7a4dff" intensity={1.5 * k} distance={4} decay={2} position={[x1 - 0.3, H - 0.2, 0.4]} />
      <pointLight color="#ff5fd0" intensity={0.9 * k} distance={3} decay={2} position={[0, H - 0.25, z1 - 0.4]} />
    </group>
  );
};

/** catenary swags of warm bulbs between (x0, y) and (x1, y) on a wall plane z, `n` scallops sagging by `sag` */
const FairyLights: React.FC<{ x0: number; x1: number; y: number; z: number; n?: number; sag?: number; seed?: number; light?: number }> = ({ x0, x1, y, z, n = 4, sag = 0.16, seed = 1, light = 0.5 }) => {
  const data = useMemo(() => {
    const pts: THREE.Vector3[] = [], bulbs: THREE.Vector3[] = [];
    const N = 160;
    for (let i = 0; i <= N; i++) {
      const u = i / N, s = (u * n) % 1, dy = -sag * 4 * s * (1 - s);
      pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y + dy, z + 0.02 + 0.03 * Math.sin(u * Math.PI * n) ** 2));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const L = curve.getLength(), nb = Math.floor(L / 0.11);
    for (let i = 0; i <= nb; i++) bulbs.push(curve.getPointAt(i / nb).add(new THREE.Vector3(0, -0.012, 0.006)));
    return { wire: new THREE.TubeGeometry(curve, 300, 0.0018, 5, false), bulbs };
  }, [x0, x1, y, z, n, sag]);
  const mats = useMemo(() => ({ wire: std("#2b3a2a", 0.7), bulb: new THREE.MeshStandardMaterial({ color: "#ffe2a8", emissive: "#ffc46b", emissiveIntensity: 5.5, roughness: 0.4 }) }), []);
  // bulbs: ONE instanced mesh, matrices + NOINK written when it is created (never in an effect: a frame captured
  // before the effect ran would show every bulb at the origin)
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.011, 10, 8), []);
  const bulbs = useMemo(() => {
    const m = new THREE.InstancedMesh(bulbGeo, mats.bulb, data.bulbs.length);
    const mx = new THREE.Matrix4();
    data.bulbs.forEach((p, i) => { const s = 0.85 + 0.3 * ((Math.sin(i * 12.9898 + seed) * 43758.5) % 1 + 1) % 1; mx.makeScale(s, s * 1.25, s).setPosition(p); m.setMatrixAt(i, mx); });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    noInk(m);
    return m;
  }, [bulbGeo, mats, data, seed]);
  const mid = data.bulbs[Math.floor(data.bulbs.length / 2)];
  return (
    <group>
      <mesh geometry={data.wire} material={mats.wire} layers={NOINK_L} />
      <primitive object={bulbs} dispose={null} />
      {light ? <pointLight color="#ffbe6a" intensity={light} distance={1.6} decay={2} position={[mid.x, mid.y - 0.05, mid.z + 0.25]} /> : null}
    </group>
  );
};

/** neon heart sign (emissive tube, blooms) with a squiggle underline, on the wall plane z */
const NeonHeart: React.FC<{ pos: V3; size?: number; color?: string }> = ({ pos, size = 0.2, color = "#ff4fd8" }) => {
  const geo = useMemo(() => {
    const P: THREE.Vector3[] = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      P.push(new THREE.Vector3((x / 16) * size * (1 + 0.03 * Math.sin(t * 3)), (y / 16) * size, 0));
    }
    const heart = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 160, 0.0085, 8, true);
    const Q: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i++) { const u = i / 30; Q.push(new THREE.Vector3((u - 0.5) * size * 2.1, -size * 1.28 + Math.sin(u * Math.PI * 4) * size * 0.08, 0)); }
    const squig = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q), 100, 0.0075, 8, false);
    return { heart, squig };
  }, [size]);
  const m = useMemo(() => ({ tube: new THREE.MeshStandardMaterial({ color: "#ffd6f4", emissive: color, emissiveIntensity: 5, roughness: 0.3 }), tube2: new THREE.MeshStandardMaterial({ color: "#d6e4ff", emissive: "#6f7dff", emissiveIntensity: 4.5, roughness: 0.3 }) }), [color]);
  return (
    <group position={pos}>
      <group>
        <mesh geometry={geo.heart} material={m.tube} position-z={0.03} layers={NOINK_L} />
        <mesh geometry={geo.squig} material={m.tube2} position-z={0.03} layers={NOINK_L} />
      </group>
      <pointLight color={color} intensity={0.9} distance={1.4} decay={2} position={[0, 0, 0.25]} />
    </group>
  );
};

// ---------------------------------------------------------------- the ring light (+ her phone on the holder)
export type RingLightProps = { pos?: V3; rotY?: number; on?: number; phone?: { screen: ScreenKind; t: number; opts?: ScreenOpts } | null; hearts?: { t: number; from?: number } | null };
export const RingLight: React.FC<RingLightProps> = ({ pos = STREAM.ring, rotY = 0, on = 1, phone = { screen: "live", t: 0 }, hearts = null }) => {
  const R = 0.2, y = pos[1];
  const g = useMemo(() => ({
    ring: new THREE.TorusGeometry(R, 0.021, 16, 120),
    band: new THREE.CylinderGeometry(R + 0.026, R + 0.026, 0.036, 72, 1, true).rotateX(Math.PI / 2),
    bandIn: new THREE.CylinderGeometry(R - 0.024, R - 0.024, 0.03, 72, 1, true).rotateX(Math.PI / 2),
    pole: new THREE.CylinderGeometry(0.011, 0.013, 1, 12),
    leg: new THREE.CylinderGeometry(0.009, 0.009, 1, 8),
    knob: new THREE.CylinderGeometry(0.02, 0.02, 0.05, 16),
    neck: new THREE.CylinderGeometry(0.006, 0.006, 1, 8),
    clamp: new THREE.BoxGeometry(0.084, 0.012, 0.016),
  }), []);
  const m = useMemo(() => ({
    diff: new THREE.MeshStandardMaterial({ color: "#f4f0f0", emissive: "#fff2ec", emissiveIntensity: 4.2, roughness: 0.6 }),
    dark: std("#2a2730", 0.45, 0.3),
    metal: std("#3a3740", 0.35, 0.8),
  }), []);
  m.diff.emissiveIntensity = 4.2 * on;
  const hubY = 0.62, legR = 0.36, poleTop = y - R - 0.03;
  return (
    <group position={[pos[0], 0, pos[2]]} rotation-y={rotY}>
      {/* tripod + pole */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5, fx = Math.cos(a) * legR, fz = Math.sin(a) * legR;
        const mid = new THREE.Vector3(fx / 2, hubY / 2, fz / 2), len = Math.hypot(legR, hubY);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-fx, hubY, -fz).normalize());
        return <mesh key={i} geometry={g.leg} material={m.metal} position={mid} quaternion={q} scale={[1, len, 1]} castShadow />;
      })}
      <mesh geometry={g.knob} material={m.dark} position-y={hubY} />
      <mesh geometry={g.pole} material={m.metal} position-y={(hubY + poleTop) / 2} scale={[1, poleTop - hubY, 1]} castShadow />
      <mesh geometry={g.knob} material={m.dark} position-y={poleTop} scale={[0.8, 0.8, 0.8]} />
      <group position-y={y}>
        <mesh geometry={g.ring} material={m.diff} layers={NOINK_L} />
        <mesh geometry={g.band} material={m.dark} castShadow />
        <mesh geometry={g.bandIn} material={m.dark} />
        {/* phone holder on the pole under the ring: a short arm and a clamp top + bottom */}
        <mesh geometry={g.neck} material={m.metal} position={[0, STREAM.ringPhone[1] - y, (STREAM.ringPhone[2] + 0.0042 - pos[2]) / 2]} rotation-x={Math.PI / 2} scale={[1, Math.abs(STREAM.ringPhone[2] + 0.0042 - pos[2]), 1]} />
        <mesh geometry={g.clamp} material={m.dark} position={[0, STREAM.ringPhone[1] - y - 0.082, STREAM.ringPhone[2] - pos[2]]} />
        <mesh geometry={g.clamp} material={m.dark} position={[0, STREAM.ringPhone[1] - y + 0.082, STREAM.ringPhone[2] - pos[2]]} />
        {phone ? <Phone screen={phone.screen} t={phone.t} opts={phone.opts} hand={false} pos={[0, STREAM.ringPhone[1] - y, STREAM.ringPhone[2] - pos[2]]} rot={[0.04, Math.PI, 0]} /> : null}
      </group>
      {on > 0 ? <pointLight color="#fff0ea" intensity={2.6 * on} distance={7} decay={2} position={[0, y, -0.12]} /> : null}
      {hearts && phone ? <LiveHearts origin={[0.1, STREAM.ringPhone[1] + 0.06, STREAM.ringPhone[2] - pos[2] - 0.03]} t={hearts.t} from={hearts.from ?? 0} size={0.034} rise={0.008} spread={0.1} dir={[0.9, 0, 0]} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- desk, monitor, chair, shelf
export const Monitor: React.FC<{ pos?: V3; rotY?: number; screen: ScreenKind; t: number; opts?: ScreenOpts; gain?: number }> = ({ pos = STREAM.monitor, rotY = 0.28, screen, t, opts, gain = 1 }) => {
  const SW = 0.6, SH = SW * 9 / 16;
  const g = useMemo(() => ({
    body: new RoundedBoxGeometry(SW + 0.024, SH + 0.024, 0.024, 2, 0.006),
    screen: new THREE.PlaneGeometry(SW, SH),
    neck: new THREE.BoxGeometry(0.045, 0.24, 0.026),
    base: new RoundedBoxGeometry(0.24, 0.014, 0.17, 2, 0.006),
  }), [SW, SH]);
  const m = useMemo(() => ({ body: std("#1c1a22", 0.4, 0.2), screen: makeScreenMaterial(), stand: std("#d7d2de", 0.35, 0.7) }), []);
  const wp = useMemo(() => new THREE.Vector3(...pos), [pos]);
  const k = useScreenRes(wp, SH, 540, 1.5);
  m.screen.uniforms.map.value = useScreenTexture(screen, t, k, opts, 960, 540);
  m.screen.uniforms.uGain.value = gain;
  const spill = screen === "crash" ? "#ff4a3d" : screen === "chart" ? "#38d97a" : "#b9a2ff";
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.body} castShadow />
      <mesh geometry={g.screen} material={m.screen} position-z={0.0125} />
      <mesh geometry={g.neck} material={m.stand} position={[0, -SH / 2 - 0.08, -0.03]} castShadow />
      <mesh geometry={g.base} material={m.stand} position={[0, -(pos[1] - 0.757), -0.02]} castShadow receiveShadow />
      <pointLight color={spill} intensity={0.35} distance={1.4} decay={2} position={[0, 0, 0.3]} />
    </group>
  );
};

const Desk: React.FC<{ screen: ScreenKind; t: number; opts?: ScreenOpts }> = ({ screen, t, opts }) => {
  const plant = useGLB("models/potted_plant_04/potted_plant_04.glb");
  const g = useMemo(() => ({
    top: new RoundedBoxGeometry(1.1, 0.03, 0.62, 2, 0.008),
    leg: new THREE.CylinderGeometry(0.014, 0.014, 0.735, 10),
    kb: new RoundedBoxGeometry(0.38, 0.018, 0.13, 2, 0.005),
    mug: new THREE.CylinderGeometry(0.04, 0.036, 0.1, 20),
    handle: new THREE.TorusGeometry(0.026, 0.008, 8, 16, Math.PI),
    pad: new THREE.BoxGeometry(0.7, 0.003, 0.3),
    seat: new RoundedBoxGeometry(0.5, 0.09, 0.48, 3, 0.04),
    back: new RoundedBoxGeometry(0.48, 0.62, 0.08, 3, 0.04),
    gas: new THREE.CylinderGeometry(0.025, 0.025, 0.36, 10),
    star: new THREE.CylinderGeometry(0.3, 0.3, 0.03, 5),
    shelf: new THREE.BoxGeometry(0.8, 0.025, 0.2),
    book: new THREE.BoxGeometry(0.035, 0.22, 0.16),
  }), []);
  const m = useMemo(() => ({
    top: std("#f3eff6", 0.45), leg: std("#1f1d24", 0.35, 0.8), kbSide: std("#e8defa", 0.5),
    kbTop: new THREE.MeshStandardMaterial({ map: keyboardTop(), roughness: 0.55 }),
    mug: std("#ff8fbf", 0.25), pad: std("#3b2f5c", 0.95), chair: std("#b9a8f0", 0.8), chairDark: std("#2a2433", 0.5, 0.4),
    shelf: std("#f3eff6", 0.5), books: ["#ff9cc7", "#9cd8ff", "#ffe08a", "#c6b3ff", "#7fd6a8", "#ffffff"].map((c) => std(c, 0.7)),
    polaroid: new THREE.MeshBasicMaterial({ map: polaroids(), transparent: true }),
  }), []);
  const kbMats = useMemo(() => [m.kbSide, m.kbSide, m.kbTop, m.kbSide, m.kbSide, m.kbSide], [m]);
  const X = -0.62, Z = -1.48, Y = 0.75;
  return (
    <group>
      <group position={[X, 0, Z]}>
        <mesh geometry={g.top} material={m.top} position-y={Y} castShadow receiveShadow />
        {[[-0.51, -0.27], [0.51, -0.27], [-0.51, 0.27], [0.51, 0.27]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={m.leg} position={[x, 0.3675, z]} castShadow />)}
        <mesh geometry={g.pad} material={m.pad} position={[0.05, Y + 0.017, 0.14]} receiveShadow />
        <mesh geometry={g.kb} material={kbMats} position={[0.02, Y + 0.028, 0.16]} rotation-y={0.12} castShadow />
        <group position={[0.38, Y + 0.065, 0.12]}>
          <mesh geometry={g.mug} material={m.mug} castShadow />
          <mesh geometry={g.handle} material={m.mug} position-x={0.042} rotation-z={-Math.PI / 2} />
        </group>
        {plant ? <primitive object={plant} position={[-0.42, Y + 0.015, 0.06]} scale={1.1} /> : null}
      </group>
      <Monitor screen={screen} t={t} opts={opts} />
      {/* chair pulled out, turned toward the room */}
      <group position={[-1.08, 0, -0.72]} rotation-y={0.9}>
        <mesh geometry={g.star} material={m.chairDark} position-y={0.06} castShadow />
        <mesh geometry={g.gas} material={m.chairDark} position-y={0.25} />
        <mesh geometry={g.seat} material={m.chair} position-y={0.47} castShadow receiveShadow />
        <mesh geometry={g.back} material={m.chair} position={[0, 0.84, -0.24]} rotation-x={-0.1} castShadow />
      </group>
      {/* floating shelf with books + polaroids above the desk */}
      <group position={[-0.95, 1.52, -1.7]}>
        <mesh geometry={g.shelf} material={m.shelf} castShadow receiveShadow />
        {m.books.map((bm, i) => <mesh key={i} geometry={g.book} material={bm} position={[-0.3 + i * 0.04, 0.12 - (i % 3) * 0.015, 0]} rotation-z={i === 5 ? -0.3 : 0} scale={[1, 1 - (i % 3) * 0.12, 1]} castShadow />)}
      </group>
      <mesh material={m.polaroid} position={[-0.6, 1.88, -1.795]}><planeGeometry args={[0.52, 0.3]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- bed
/** a duvet draped over a mattress footprint: flat top with soft folds, overhangs fall down on the open side and the foot */
function duvetGeometry(w: number, l: number, drop: number, seed = 1) {
  const g = new THREE.PlaneGeometry(w + drop * 1.1, l + drop * 1.1, 56, 64);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const hw = w / 2, hl = l / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) - drop * 0.55, z = p.getZ(i) + drop * 0.55; // shift so the overhang is on -x (open side) and +z (foot)
    let y = 0.035 * Math.sin(x * 9 + seed) * Math.sin(z * 6.3 + seed * 2) + 0.025 * Math.sin(z * 17 + x * 3) + 0.04 * Math.exp(-((x + 0.1) ** 2 + (z - 0.2) ** 2) * 6);
    if (x < -hw) { const d = -hw - x; x = -hw - 0.075 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) - 0.014 * Math.sin(z * 20 + seed); y = Math.min(y, 0) - d; }
    if (z > hl) { const d = z - hl; z = hl + 0.075 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) + 0.014 * Math.sin(x * 22); y = Math.min(y, 0) - d; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
const Bed: React.FC = () => {
  const pillows = useGLB("models/throw_pillows_01/throw_pillows_01.glb");
  const teddy = usePBR(TX("curly_teddy_natural", 2.5, 1.4, { color: "#f1e4f2", normalScale: 0.9 }));
  const waffle = usePBR(TX("waffle_pique_cotton", 5, 6, { color: "#c9b3f2", normalScale: 1.0 }));
  const g = useMemo(() => ({
    base: new RoundedBoxGeometry(1.5, 0.3, 2.06, 3, 0.04),
    mattress: new RoundedBoxGeometry(1.4, 0.2, 1.96, 4, 0.06),
    head: new RoundedBoxGeometry(1.56, 0.82, 0.1, 4, 0.045),
    duvet: duvetGeometry(1.42, 1.5, 0.3, 3),
    pillow: (() => { const b = new RoundedBoxGeometry(0.6, 0.14, 0.4, 5, 0.07); const p = b.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * (1 - 0.55 * ((x / 0.3) ** 2) * 0.6 - 0.3 * (z / 0.2) ** 2 * 0.5)); } b.computeVertexNormals(); return b; })(),
    plush: new THREE.SphereGeometry(0.1, 20, 14),
  }), []);
  const m = useMemo(() => ({ sheet: std("#f6f1f8", 0.85), pillow: std("#fbf7fb", 0.8) }), []);
  if (!teddy || !waffle) return null;
  const X = 1.27, Z = -0.76; // bed centre (headboard on the back wall)
  return (
    <group position={[X, 0, Z]}>
      <mesh geometry={g.base} material={teddy} position-y={0.15} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position-y={0.4} castShadow receiveShadow />
      <mesh geometry={g.head} material={teddy} position={[0, 0.72, -1.0]} castShadow receiveShadow />
      {[-0.33, 0.33].map((x, i) => <mesh key={i} geometry={g.pillow} material={m.pillow} position={[x, 0.57, -0.72]} rotation={[0.35, i ? -0.06 : 0.08, 0]} castShadow receiveShadow />)}
      {pillows ? <primitive object={pillows} position={[0.02, 0.5, -0.5]} rotation-y={0.04} scale={0.78} /> : null}
      <mesh geometry={g.duvet} material={waffle} position={[0.0, 0.555, 0.22]} castShadow receiveShadow />
    </group>
  );
};

// ---------------------------------------------------------------- posters, window, rug, plants
const WallArt: React.FC<{ later?: boolean }> = ({ later }) => {
  const m = useMemo(() => ({
    vibes: new THREE.MeshStandardMaterial({ map: posterVibes(), roughness: 0.85 }),
    space: new THREE.MeshStandardMaterial({ map: posterSpace(), roughness: 0.85 }),
    tape: new THREE.MeshStandardMaterial({ color: "#fff3b0", roughness: 0.9, transparent: true, opacity: 0.85 }),
  }), []);
  const z = STREAM.room.z[0] + 0.006;
  return (
    <group>
      {!later ? <mesh material={m.vibes} position={[0.5, 1.82, z]} rotation-z={0.03} receiveShadow><planeGeometry args={[0.42, 0.59]} /></mesh> : null}
      <mesh material={m.space} position={[1.1, 1.66, z]} rotation-z={-0.04} receiveShadow><planeGeometry args={[0.4, 0.56]} /></mesh>
      {!later ? [[0.36, 2.1], [0.64, 2.11]].map(([x, y], i) => <mesh key={i} material={m.tape} position={[x, y, z + 0.002]} rotation-z={0.4 - i * 0.8}><planeGeometry args={[0.08, 0.025]} /></mesh>) : null}
    </group>
  );
};

const Window: React.FC = () => {
  const m = useMemo(() => ({
    view: new THREE.MeshBasicMaterial({ map: nightView() }),
    frame: std("#f2eef6", 0.5),
    curtain: new THREE.MeshStandardMaterial({ color: "#f7c6e0", roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
  }), []);
  const curtain = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.55, 2.0, 40, 4);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.035 * Math.sin(p.getX(i) * 38) + 0.01 * Math.sin(p.getX(i) * 91));
    g.computeVertexNormals();
    return g;
  }, []);
  const z = STREAM.room.z[1] - 0.01;
  return (
    <group position={[0, 1.45, z]} rotation-y={Math.PI}>
      <mesh material={m.view} position-z={-0.004}><planeGeometry args={[1.2, 1.5]} /></mesh>
      {[[-0.63, 0, 0.06, 1.6], [0.63, 0, 0.06, 1.6], [0, 0.78, 1.32, 0.06], [0, -0.78, 1.32, 0.06], [0, 0, 0.04, 1.5]].map(([x, y, w, h], i) => (
        <mesh key={i} material={m.frame} position={[x, y, 0.01]}><boxGeometry args={[w, h, 0.05]} /></mesh>
      ))}
      <mesh geometry={curtain} material={m.curtain} position={[-0.86, -0.12, 0.08]} />
      <mesh geometry={curtain} material={m.curtain} position={[0.86, -0.12, 0.08]} />
    </group>
  );
};

const Rug: React.FC = () => {
  const teddy = usePBR(TX("curly_teddy_natural", 4, 4, { color: "#f5cfe2", normalScale: 1.2 }));
  const geo = useMemo(() => new THREE.CircleGeometry(0.95, 64), []);
  if (!teddy) return null;
  return <mesh geometry={geo} material={teddy} rotation-x={-Math.PI / 2} position={[0.12, 0.004, 0.35]} scale={[1.1, 0.85, 1]} receiveShadow />;
};

const Plants: React.FC = () => {
  const tree = useGLB("models/potted_tree/potted_tree.glb");
  return tree ? <primitive object={tree} position={[1.62, 0, 0.75]} rotation-y={0.8} scale={1.05} /> : null;
};

// ---------------------------------------------------------------- year-later prop
/** "HOW I GOT RICH" whiteboard (wall-mounted; `easel` puts it on a stand at floor level `pos`) */
export const CourseBoard: React.FC<{ pos?: V3; rotY?: number; width?: number; easel?: boolean }> = ({ pos = STREAM.board, rotY = 0, width = 1.25, easel = false }) => {
  const h = width * (560 / 900);
  const m = useMemo(() => ({ board: new THREE.MeshStandardMaterial({ map: courseBoard(), roughness: 0.25, metalness: 0 }), frame: std("#c9ccd4", 0.3, 0.9), wood: std("#8a6a4c", 0.7), tray: std("#b9bcc4", 0.35, 0.9),
    markers: ["#2d5bd7", "#ff4a3d", "#1f9d55"].map((c) => std(c, 0.5)) }), []);
  const fr = 0.022;
  const cy = easel ? 1.45 : 0;
  return (
    <group position={pos} rotation-y={rotY}>
      <group position-y={cy}>
        <mesh material={m.board} position-z={0.012} receiveShadow><planeGeometry args={[width, h]} /></mesh>
        <mesh material={m.frame} position={[0, h / 2 + fr / 2, 0.015]} castShadow><boxGeometry args={[width + fr * 2, fr, 0.03]} /></mesh>
        <mesh material={m.frame} position={[0, -h / 2 - fr / 2, 0.015]} castShadow><boxGeometry args={[width + fr * 2, fr, 0.03]} /></mesh>
        <mesh material={m.frame} position={[-width / 2 - fr / 2, 0, 0.015]} castShadow><boxGeometry args={[fr, h, 0.03]} /></mesh>
        <mesh material={m.frame} position={[width / 2 + fr / 2, 0, 0.015]} castShadow><boxGeometry args={[fr, h, 0.03]} /></mesh>
        <mesh material={m.tray} position={[0, -h / 2 - 0.03, 0.05]} castShadow><boxGeometry args={[width * 0.6, 0.012, 0.06]} /></mesh>
        {[-0.1, 0.02, 0.12].map((x, i) => (
          <mesh key={i} position={[x, -h / 2 - 0.018, 0.055]} rotation-z={Math.PI / 2 + (i - 1) * 0.05} material={m.markers[i]}><cylinderGeometry args={[0.009, 0.009, 0.12, 8]} /></mesh>
        ))}
      </group>
      {easel ? [[-0.3, 0.12], [0.3, 0.12], [0, -0.35]].map(([x, z], i) => {
        const top = new THREE.Vector3(x * 0.4, cy + h / 2, 0), foot = new THREE.Vector3(x, 0, z), mid = top.clone().add(foot).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize());
        return <mesh key={i} material={m.wood} position={mid} quaternion={q} castShadow><boxGeometry args={[0.03, top.distanceTo(foot), 0.03]} /></mesh>;
      }) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type StreamRoomProps = {
  later?: boolean;                                   // year-later dressing (board, crash, recording)
  t?: number;                                        // local frame for the screens / hearts
  monitor?: { screen: ScreenKind; t?: number; opts?: ScreenOpts };
  ringPhone?: { screen: ScreenKind; t?: number; opts?: ScreenOpts } | null;
  ring?: boolean;                                    // show the ring light (hide it for reverse / phone shots)
  ringOn?: number;
  hearts?: boolean;                                  // 3D hearts out of the ring phone
  envI?: number;
  ledK?: number;                                     // LED brightness multiplier
};
export const StreamRoom: React.FC<StreamRoomProps> = ({ later = false, t = 0, monitor, ringPhone, ring = true, ringOn = 1, hearts = !later, envI = 0.55, ledK = 1 }) => {
  const mon = monitor ?? (later ? { screen: "crash" as ScreenKind, t: 200 } : { screen: "chart" as ScreenKind, t: 200 });
  const rp = ringPhone === undefined ? (later ? { screen: "live" as ScreenKind, t, opts: { live: { rec: true, pose: "point", expr: "smug" } } } : { screen: "live" as ScreenKind, t }) : ringPhone;
  return (
    <group>
      <RoomEnv intensity={envI} />
      <Shell />
      <LEDs k={ledK} />
      <FairyLights x0={-1.85} x1={1.85} y={2.36} z={STREAM.room.z[0]} n={5} sag={0.15} />
      <FairyLights x0={0.55} x1={1.95} y={1.22} z={STREAM.room.z[0] + 0.1} n={2} sag={0.08} seed={4} light={0.25} />
      {!later ? <NeonHeart pos={[-0.24, 2.0, STREAM.room.z[0] + 0.01]} size={0.17} /> : <CourseBoard />}
      <WallArt later={later} />
      <Window />
      <Rug />
      <Desk screen={mon.screen} t={mon.t ?? t} opts={mon.opts} />
      <Bed />
      <Plants />
      {ring ? <RingLight on={ringOn} phone={rp ? { screen: rp.screen, t: rp.t ?? t, opts: rp.opts } : null} hearts={hearts ? { t } : null} /> : null}
      {/* purple glow behind the monitor + pink behind the headboard */}
      <pointLight color="#7b5cff" intensity={0.9 * ledK} distance={1.6} decay={2} position={[-0.62, 1.15, -1.7]} />
      <pointLight color="#ff4fb0" intensity={0.8 * ledK} distance={1.8} decay={2} position={[1.27, 1.25, -1.62]} />
    </group>
  );
};
