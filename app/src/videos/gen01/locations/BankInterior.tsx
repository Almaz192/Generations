// L7 BANK INTERIOR: "Boomers drive to the bank. In person. And ask for the manager."
// A classic marble banking hall: checkered polished marble floor, limestone walls with pilasters and tall arched
// windows (sunlight comes through them: real window-shaped light on the floor + soft light shafts), a coffered
// ceiling with two brass chandeliers, a long mahogany teller counter with a marble top, brass posts and glass, a clock
// above the middle bay, a round steel vault door behind, velvet-rope stanchions forming a queue lane, potted trees.
// World layout (metres, y up, the usual camera looks toward -z):
//   hall x -10..10, z -9..8, ceiling 7.5   ·   counter front z = -2.6 (top 1.12 m), x -6.5..6.5
//   Boomer at the counter BANK.boomer   ·   bell + MANAGER plate on the counter   ·   vault on the back wall z = -9
//   sun from the left wall (x = -10): BANK.sun (pass it to <LookRig sunWorld>)
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../engine/assets";
import { useStage } from "../../../engine/context";
import { ease, orbit } from "../../../engine/camera";
import type { CamKey, V3 } from "../../../engine/camera";
import { BR, paintTex } from "../paint";
import { FaceSprite, MAT, Model, NoInk, T, lathe, ropeGeo, soundLinesTex, worldBox } from "./boomer/kit";

export const BANK = {
  hall: { x0: -10, x1: 10, z0: -9, z1: 8, h: 7.5 },
  counter: { x0: -6.5, x1: 6.5, front: -2.6, top: 0.98, glassZ: -3.05 },
  boomer: [0.3, 0, -2.05] as V3,          // soles of the Boomer card, at the counter (middle bay)
  bell: [0.92, 0.98, -2.7] as V3,         // service bell on the counter top, right of him (visible from the front / right)
  plate: [1.32, 0.98, -2.8] as V3,        // brass MANAGER desk plate next to the bell (turned a little toward +x)
  clock: [0, 2.81, -2.96] as V3,          // clock face centre above the middle bay
  vault: [0, 1.75, -8.9] as V3,
  sun: [-0.85, 0.42, -0.3] as V3,         // world direction toward the sun (LookRig sunWorld)
  rigTarget: [-1.5, 0, -1] as V3,
  look: "bank" as const,
};
/** suggested light rig: <LookRig {...BANK_RIG} /> (sun through the left windows, warm, soft fill) */
export const BANK_RIG = { sunWorld: BANK.sun, target: BANK.rigTarget, shadowSize: 16, keyI: 4.6, keyColor: "#fff0d8", fillI: 0.85, sky: "#fbf1e2", ground: "#8a7460", envI: 0.8 };

/** slow orbit around the Boomer at the counter (angles in degrees, 0 = straight from the front / +z side) */
export function bankOrbitCam(f0: number, f1: number, { a0 = 24, a1 = -4, radius = 6.2, camY = 1.15, lookY = 1.75, fov = 40 } = {}): CamKey[] {
  const c: V3 = [BANK.boomer[0], 0, BANK.boomer[2]];
  return [{ f: f0, pos: orbit(c, radius, camY, a0, a1, f0, f1, ease.inOut), look: [c[0] + 0.28, lookY, c[2] - 0.35], fov }];
}

// ---------------------------------------------------------------- textures (brush-drawn)
const engrave = (g: CanvasRenderingContext2D, txt: string, x: number, y: number, font: string) => {
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(255,236,170,0.9)"; g.fillText(txt, x + 1.5, y + 3);     // lit lower edge of the cut
  g.fillStyle = "#3a2810"; g.fillText(txt, x, y);
};
const brassBase = (g: CanvasRenderingContext2D, w: number, h: number, seed: number) => {
  g.fillStyle = "#cfa24c"; g.fillRect(0, 0, w, h);
  const r = BR.rng(seed);
  for (let i = 0; i < 70; i++) { const y = r() * h, x = r() * w * 0.6; BR.stroke(g, [[x, y], [x + w * (0.2 + r() * 0.5), y + (r() - 0.5) * 2]], { w: 1 + r() * 1.6, seed: seed + i, color: r() > 0.5 ? "rgba(255,226,150,0.35)" : "rgba(120,84,30,0.25)", taper: [0.3, 0.3], jit: 0.3 }); }
  BR.outline(g, BR.roundPoly([[10, 10], [w - 10, 10], [w - 10, h - 10], [10, h - 10]], 10), { w: 6, seed: seed + 1, color: "#7a5520", k: 0.3 });
};
/** brass desk plate "MANAGER", engraved */
const managerTex = () => paintTex("bank-manager", 1024, 256, (g) => {
  brassBase(g, 1024, 256, 3);
  engrave(g, "MANAGER", 512, 134, `bold 150px Georgia, "Times New Roman", serif`);
});
/** teller plaques on the frieze */
const tellerTex = (n: number) => paintTex(`bank-teller-${n}`, 512, 160, (g) => {
  brassBase(g, 512, 160, 20 + n);
  engrave(g, `TELLER  ${n}`, 256, 84, `bold 74px Georgia, "Times New Roman", serif`);
});

// ---------------------------------------------------------------- walls with arched windows
type Hole = { c: number; w: number; y0: number; spring: number };
const archPts = (h: Hole, n = 16): THREE.Vector2[] => {
  const r = h.w / 2, pts = [new THREE.Vector2(h.c - r, h.y0), new THREE.Vector2(h.c + r, h.y0)];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; pts.push(new THREE.Vector2(h.c + Math.cos(a) * r, h.spring + Math.sin(a) * r)); }
  return pts;
};
/** wall slab in its own (u, y) plane, extruded `thick` toward +z; UVs in metres */
function wallGeo(len: number, h: number, thick: number, holes: Hole[]) {
  const s = new THREE.Shape([new THREE.Vector2(-len / 2, 0), new THREE.Vector2(len / 2, 0), new THREE.Vector2(len / 2, h), new THREE.Vector2(-len / 2, h)]);
  for (const hl of holes) s.holes.push(new THREE.Path(archPts(hl)));
  // NB: in this three build an un-bevelled ExtrudeGeometry has no cap faces, hence the 1 mm bevel
  return new THREE.ExtrudeGeometry(s, { depth: thick - 0.002, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1, curveSegments: 12 });
}
const WIN = { w: 2.0, y0: 1.55, spring: 4.65 };
const SIDE_WINDOWS = [-5.5, -1.0, 3.5];
const BACK_WINDOWS = [-6.2, 6.2];

/** the glazing (bright sky) + bronze glazing bars of one arched window, in the wall's (u, y) plane at z = 0 */
const WindowGlass: React.FC<{ c: number }> = ({ c }) => {
  const geo = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape(archPts({ c, ...WIN }, 20)), 20), [c]);
  const m = useMemo(() => ({
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.5, 1.58) }),
    bar: new THREE.MeshStandardMaterial({ color: "#4a3a2a", roughness: 0.5, metalness: 0.5 }),
  }), []);
  const r = WIN.w / 2;
  return (
    <group>
      <mesh geometry={geo} material={m.glow} />
      {[-0.5, 0, 0.5].map((dx) => <mesh key={dx} material={m.bar} position={[c + dx, (WIN.y0 + WIN.spring + r) / 2, 0.04]} castShadow><boxGeometry args={[dx ? 0.045 : 0.07, WIN.spring + r - WIN.y0, 0.06]} /></mesh>)}
      {[2.6, 3.65, WIN.spring].map((y) => <mesh key={y} material={m.bar} position={[c, y, 0.04]} castShadow><boxGeometry args={[WIN.w, 0.06, 0.07]} /></mesh>)}
      <mesh material={m.bar} position={[c, WIN.y0 + 0.04, 0.06]} castShadow><boxGeometry args={[WIN.w + 0.3, 0.08, 0.2]} /></mesh>
    </group>
  );
};

/** soft additive light shafts: quads spanned by the window's vertical and the light direction (NOINK) */
const shaftMat = () => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Vector3(1.0, 0.9, 0.74) }, uK: { value: 0.085 } },
  vertexShader: "attribute vec2 aB; varying vec2 vB; void main(){ vB = aB; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: "uniform vec3 uColor; uniform float uK; varying vec2 vB; void main(){ float t = clamp(vB.y,0.0,1.0); float a = uK * smoothstep(0.0,0.06,t) * (1.0 - smoothstep(0.7,1.0,t)) * (0.75 + 0.25 * (1.0 - t)) * smoothstep(0.5,0.16,abs(vB.x)); gl_FragColor = vec4(uColor*a, 1.0); }",
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
});
function shaftGeo(origins: V3[], up: V3, dir: V3, len: number) {
  const pos: number[] = [], b: number[] = [], idx: number[] = [];
  origins.forEach((o, k) => {
    const v0 = k * 4;
    for (const [u, t] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      pos.push(o[0] + up[0] * u + dir[0] * len * t, o[1] + up[1] * u + dir[1] * len * t, o[2] + up[2] * u + dir[2] * len * t);
      b.push(u, t);
    }
    idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aB", new THREE.Float32BufferAttribute(b, 2));
  g.setIndex(idx);
  return g;
}
const Shafts: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const mat = useMemo(shaftMat, []);
  const geo = useMemo(() => {
    const s = new THREE.Vector3(...BANK.sun).normalize(), d: V3 = [-s.x, -s.y, -s.z];
    const h = WIN.spring + WIN.w / 2 - WIN.y0, yc = WIN.y0 + h / 2;
    const origins: V3[] = [];
    for (const z of SIDE_WINDOWS) for (const dz of [-0.45, 0, 0.45]) origins.push([BANK.hall.x0 + 0.05, yc, z + dz]);
    for (const dx of [-0.45, 0, 0.45]) origins.push([BACK_WINDOWS[0] + dx, yc, BANK.hall.z0 + 0.05]);
    return shaftGeo(origins, [0, h, 0], d, (yc / -d[1]) * 1.15);
  }, []);
  mat.uniforms.uK.value = 0.11 * strength;
  return <NoInk><mesh geometry={geo} material={mat} renderOrder={5} /></NoInk>;
};

const Walls: React.FC = () => {
  const lime = usePBR(T("marble012", "rough", 1 / 2.6, 1 / 2.6, { ao: undefined, roughnessValue: 0.85, color: new THREE.Color(1.12, 1.06, 0.98) }));
  const pil = usePBR(T("marble_01", "arm", 1 / 2.2, 1 / 2.2, { color: "#f6ecdc" }));
  const dark = usePBR(T("marble012", "rough", 1 / 1.6, 1 / 1.6, { ao: undefined, roughnessValue: 0.35, color: "#3d4b45" }));
  const H = BANK.hall, th = 0.5;
  const geo = useMemo(() => {
    const side = wallGeo(H.z1 - H.z0, H.h, th, SIDE_WINDOWS.map((c) => ({ c: c - (H.z0 + H.z1) / 2, ...WIN })));
    side.rotateY(-Math.PI / 2);   // u -> +z, extrusion -> -x
    const back = wallGeo(H.x1 - H.x0, H.h, th, BACK_WINDOWS.map((c) => ({ c, ...WIN })));
    const front = wallGeo(H.x1 - H.x0, H.h, th, []);
    return {
      side, back, front,
      pil: worldBox(0.72, 6.1, 0.2, 2.2), pilBase: worldBox(0.9, 0.5, 0.3, 2.2), pilCap: worldBox(0.95, 0.4, 0.32, 2.2),
      wainX: worldBox(0.06, 1.15, H.z1 - H.z0, 1.6), wainZ: worldBox(H.x1 - H.x0, 1.15, 0.06, 1.6),
      corniceX: worldBox(0.4, 0.55, H.z1 - H.z0, 1.8), corniceZ: worldBox(H.x1 - H.x0, 0.55, 0.4, 1.8),
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lime || !pil || !dark) return null;
  const zc = (H.z0 + H.z1) / 2, pilZ = [-7.7, -3.25, 1.25, 5.75], pilX = [-8.8, -3.3, 3.3, 8.8];
  const pilaster = (key: string, p: V3, ry = 0) => (
    <group key={key} position={p} rotation-y={ry}>
      <mesh geometry={geo.pilBase} material={pil} position-y={0.25} castShadow receiveShadow />
      <mesh geometry={geo.pil} material={pil} position-y={0.5 + 3.05} castShadow receiveShadow />
      <mesh geometry={geo.pilCap} material={pil} position-y={6.6 + 0.2 - 0.05} castShadow receiveShadow />
    </group>
  );
  return (
    <group>
      <group position={[H.x0, 0, zc]}><mesh geometry={geo.side} material={lime} castShadow receiveShadow /></group>
      <group position={[H.x1 + th, 0, zc]}><mesh geometry={geo.side} material={lime} castShadow receiveShadow /></group>
      <mesh geometry={geo.back} material={lime} position={[0, 0, H.z0 - th]} castShadow receiveShadow />
      <mesh geometry={geo.front} material={lime} position={[0, 0, H.z1]} castShadow receiveShadow />
      {/* glazing (the wall slab's inner face is at the hall boundary; glass sits mid-wall) */}
      <group position={[H.x0 - th / 2, 0, zc]} rotation-y={Math.PI / 2}>{SIDE_WINDOWS.map((c) => <WindowGlass key={c} c={-(c - zc)} />)}</group>
      <group position={[H.x1 + th / 2, 0, zc]} rotation-y={-Math.PI / 2}>{SIDE_WINDOWS.map((c) => <WindowGlass key={c} c={c - zc} />)}</group>
      <group position={[0, 0, H.z0 - th / 2]}>{BACK_WINDOWS.map((c) => <WindowGlass key={c} c={c} />)}</group>
      {/* dark marble wainscot + cornice */}
      <mesh geometry={geo.wainX} material={dark} position={[H.x0 + 0.03, 0.575, zc]} receiveShadow />
      <mesh geometry={geo.wainX} material={dark} position={[H.x1 - 0.03, 0.575, zc]} receiveShadow />
      <mesh geometry={geo.wainZ} material={dark} position={[0, 0.575, H.z0 + 0.03]} receiveShadow />
      <mesh geometry={geo.corniceX} material={pil} position={[H.x0 + 0.2, H.h - 0.4, zc]} castShadow receiveShadow />
      <mesh geometry={geo.corniceX} material={pil} position={[H.x1 - 0.2, H.h - 0.4, zc]} castShadow receiveShadow />
      <mesh geometry={geo.corniceZ} material={pil} position={[0, H.h - 0.4, H.z0 + 0.2]} castShadow receiveShadow />
      <mesh geometry={geo.corniceZ} material={pil} position={[0, H.h - 0.4, H.z1 - 0.2]} castShadow receiveShadow />
      {/* pilasters */}
      {pilZ.map((z) => pilaster(`l${z}`, [H.x0 + 0.1, 0, z], Math.PI / 2))}
      {pilZ.map((z) => pilaster(`r${z}`, [H.x1 - 0.1, 0, z], Math.PI / 2))}
      {pilX.map((x) => pilaster(`b${x}`, [x, 0, H.z0 + 0.1]))}
    </group>
  );
};

const Ceiling: React.FC = () => {
  const m = useMemo(() => ({
    plaster: new THREE.MeshStandardMaterial({ color: "#ece3d3", roughness: 0.92 }),
    beam: new THREE.MeshStandardMaterial({ color: "#e2d6c0", roughness: 0.85 }),
    gilt: new THREE.MeshStandardMaterial({ color: "#c79a48", metalness: 1, roughness: 0.4 }),
  }), []);
  const H = BANK.hall, zc = (H.z0 + H.z1) / 2;
  const xs = [-6.6, -3.3, 0, 3.3, 6.6], zs = [-6.2, -2.8, 0.6, 4.0];
  return (
    <group>
      <mesh material={m.plaster} position={[0, H.h + 0.2, zc]} castShadow receiveShadow><boxGeometry args={[H.x1 - H.x0 + 1, 0.4, H.z1 - H.z0 + 1]} /></mesh>
      {xs.map((x) => <mesh key={`x${x}`} material={m.beam} position={[x, H.h - 0.2, zc]} castShadow receiveShadow><boxGeometry args={[0.32, 0.4, H.z1 - H.z0]} /></mesh>)}
      {zs.map((z) => <mesh key={`z${z}`} material={m.beam} position={[0, H.h - 0.2, z]} castShadow receiveShadow><boxGeometry args={[H.x1 - H.x0, 0.4, 0.32]} /></mesh>)}
      {xs.map((x) => <mesh key={`gx${x}`} material={m.gilt} position={[x, H.h - 0.41, zc]}><boxGeometry args={[0.06, 0.03, H.z1 - H.z0]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- floor: polished marble checker
const Floor: React.FC = () => {
  const mat = usePBR(T("marble012", "rough", 1, 1, { ao: undefined, roughnessValue: 0.3, normalScale: 0.25 }));
  const S = 0.8, H = BANK.hall;
  const tiles = useMemo(() => {
    const out: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const nx = Math.ceil((H.x1 - H.x0) / S), nz = Math.ceil((H.z1 - H.z0) / S);
    const q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = H.x0 + (i + 0.5) * S, z = H.z0 + (j + 0.5) * S, k = (i * 7 + j * 13) % 4;
      q.setFromEuler(e.set(-Math.PI / 2, 0, (k * Math.PI) / 2, "YXZ"));
      const dark = (i + j) % 2 === 1;
      out.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, 0.002, z), q, sc), c: new THREE.Color(dark ? "#56635c" : "#f4eee4").multiplyScalar(dark ? 0.62 : 1) });
    }
    return out;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // ONE instanced mesh whose matrices + colours are written when it is created (never in an effect: a frame captured
  // before the effect ran would show every tile at the origin)
  const tileGeo = useMemo(() => new THREE.PlaneGeometry(S - 0.012, S - 0.012), []);
  const tileMesh = useMemo(() => {
    if (!mat) return null;
    const m = new THREE.InstancedMesh(tileGeo, mat, tiles.length);
    tiles.forEach((t, i) => { m.setMatrixAt(i, t.m); m.setColorAt(i, t.c); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
  }, [tiles, tileGeo, mat]);
  const grout = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a332e", roughness: 0.9 }), []);
  if (!mat || !tileMesh) return null;
  return (
    <group>
      <mesh material={grout} rotation-x={-Math.PI / 2} position={[0, 0, (H.z0 + H.z1) / 2]} receiveShadow><planeGeometry args={[H.x1 - H.x0, H.z1 - H.z0]} /></mesh>
      <primitive object={tileMesh} dispose={null} />
    </group>
  );
};

// ---------------------------------------------------------------- the teller counter
const Counter: React.FC = () => {
  const wood = usePBR(T("dark_wood", "arm", 1 / 1.2, 1 / 1.2, { color: new THREE.Color(1.45, 1.2, 1.02) }));
  const woodPanel = usePBR(T("dark_wood", "arm", 1 / 1.2, 1 / 1.2, { color: new THREE.Color(1.75, 1.42, 1.15) }));
  const top = usePBR(T("marble012", "rough", 1 / 1.4, 1 / 1.4, { ao: undefined, roughnessValue: 0.28, color: "#f3ece2" }));
  const dark = usePBR(T("marble012", "rough", 1 / 1.4, 1 / 1.4, { ao: undefined, roughnessValue: 0.35, color: "#3d4b45" }));
  const C = BANK.counter, len = C.x1 - C.x0, mt = MAT();
  const geo = useMemo(() => ({
    plinth: worldBox(len + 0.1, 0.14, 0.78, 1.4), body: worldBox(len, C.top - 0.2, 0.66, 1.2), panel: worldBox(1.06, C.top - 0.5, 0.03, 1.2),
    top: worldBox(len + 0.2, 0.07, 0.88, 1.4), frieze: worldBox(len + 0.2, 0.34, 0.14, 1.2), ped: worldBox(1.0, 0.56, 0.16, 1.4),
  }), [len]);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#cfe0da", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.09, depthWrite: false, envMapIntensity: 0.35 }), []);
  const plaques = useMemo(() => [1, 2, 3, 4, 5].map((n) => new THREE.MeshStandardMaterial({ map: tellerTex(n), metalness: 1, roughness: 0.32 })), []);
  if (!wood || !woodPanel || !top || !dark) return null;
  const zb = C.front - 0.34, bays = 5, bw = len / bays;
  const posts = Array.from({ length: bays + 1 }, (_, i) => C.x0 + i * bw);
  return (
    <group>
      <mesh geometry={geo.plinth} material={dark} position={[0, 0.07, zb]} castShadow receiveShadow />
      <mesh geometry={geo.body} material={wood} position={[0, 0.14 + (C.top - 0.2) / 2, zb - 0.02]} castShadow receiveShadow />
      {Array.from({ length: 10 }, (_, i) => C.x0 + (i + 0.5) * (len / 10)).map((x) => <mesh key={x} geometry={geo.panel} material={woodPanel} position={[x, 0.15 + (C.top - 0.2) / 2, C.front + 0.005]} castShadow receiveShadow />)}
      <mesh geometry={geo.top} material={top} position={[0, C.top - 0.035, zb + 0.02]} castShadow receiveShadow />
      <mesh material={mt.brass} position={[0, C.top - 0.075, C.front + 0.1]}><boxGeometry args={[len + 0.2, 0.02, 0.02]} /></mesh>
      {/* brass foot rail on brackets */}
      <mesh material={mt.brass} position={[0, 0.2, C.front + 0.16]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.025, 0.025, len - 0.4, 14]} /></mesh>
      {[-5.5, -2.75, 0, 2.75, 5.5].map((x) => <mesh key={x} material={mt.brass} position={[x, 0.2, C.front + 0.08]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.015, 0.015, 0.16, 8]} /></mesh>)}
      {/* glass partition: brass posts and rails, panes above a 22 cm pass-through gap */}
      {posts.map((x) => <mesh key={x} material={mt.brass} position={[x, C.top + 0.6, C.glassZ]} castShadow><boxGeometry args={[0.06, 1.2, 0.06]} /></mesh>)}
      <mesh material={mt.brass} position={[0, C.top + 0.22, C.glassZ]} castShadow><boxGeometry args={[len, 0.03, 0.05]} /></mesh>
      <mesh material={mt.brass} position={[0, C.top + 1.18, C.glassZ]} castShadow><boxGeometry args={[len, 0.05, 0.07]} /></mesh>
      <NoInk>{posts.slice(0, -1).map((x) => <mesh key={x} material={glass} position={[x + bw / 2, C.top + 0.7, C.glassZ]} renderOrder={6}><planeGeometry args={[bw - 0.07, 0.94]} /></mesh>)}</NoInk>
      {/* frieze with teller plaques; clock on a pediment over the middle bay */}
      <mesh geometry={geo.frieze} material={wood} position={[0, C.top + 1.38, C.glassZ]} castShadow receiveShadow />
      {posts.slice(0, -1).map((x, i) => <mesh key={x} material={plaques[i]} position={[x + bw / 2, C.top + 1.38, C.glassZ + 0.072]}><planeGeometry args={[0.5, 0.16]} /></mesh>)}
      <mesh geometry={geo.ped} material={top} position={[0, C.top + 1.55 + 0.28, C.glassZ]} castShadow receiveShadow />
      <Model path="models/wall_clock/wall_clock.glb" pos={[BANK.clock[0], BANK.clock[1] - 0.0, C.glassZ + 0.08]} scale={2.1} />
    </group>
  );
};

// ---------------------------------------------------------------- vault door, desks behind the counter
const Vault: React.FC = () => {
  const mt = MAT();
  const m = useMemo(() => ({ recess: new THREE.MeshStandardMaterial({ color: "#2a2a2b", roughness: 0.7 }) }), []);
  const [x, y, z] = BANK.vault;
  return (
    <group position={[x, y, z]}>
      <mesh material={m.recess} position-z={0.01}><circleGeometry args={[1.42, 48]} /></mesh>
      <mesh material={mt.steel} position-z={0.08} castShadow><torusGeometry args={[1.3, 0.11, 12, 56]} /></mesh>
      <mesh material={mt.steel} position-z={0.12} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[1.16, 1.16, 0.22, 56]} /></mesh>
      {[0.92, 0.58].map((r) => <mesh key={r} material={mt.steel} position-z={0.235}><torusGeometry args={[r, 0.022, 8, 48]} /></mesh>)}
      {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return <mesh key={i} material={mt.chrome} position={[Math.cos(a) * 1.04, Math.sin(a) * 1.04, 0.235]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.035, 0.035, 0.03, 10]} /></mesh>; })}
      {/* spoke wheel */}
      <mesh material={mt.chrome} position-z={0.4} castShadow><torusGeometry args={[0.38, 0.032, 10, 40]} /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} material={mt.chrome} position-z={0.4} rotation-z={(i * Math.PI) / 3}><boxGeometry args={[0.84, 0.04, 0.04]} /></mesh>)}
      <mesh material={mt.chrome} position-z={0.32} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.09, 0.11, 0.2, 20]} /></mesh>
      {/* brass dial + hinge blocks */}
      <mesh material={mt.brass} position={[-0.62, 0.28, 0.25]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.05, 28]} /></mesh>
      {[0.55, -0.55].map((yy) => <mesh key={yy} material={mt.steel} position={[1.3, yy, 0.18]} castShadow><boxGeometry args={[0.22, 0.42, 0.28]} /></mesh>)}
    </group>
  );
};
const Desks: React.FC = () => {
  const wood = usePBR(T("dark_wood", "arm", 1 / 1.2, 1 / 1.2, { color: new THREE.Color(1.45, 1.2, 1.02) }));
  const geo = useMemo(() => ({ top: worldBox(1.7, 0.06, 0.85, 1.2), body: worldBox(1.6, 0.7, 0.75, 1.2) }), []);
  if (!wood) return null;
  return (
    <group>
      {[-3.6, 3.4].map((x) => (
        <group key={x} position={[x, 0, -5.8]}>
          <mesh geometry={geo.body} material={wood} position-y={0.35} castShadow receiveShadow />
          <mesh geometry={geo.top} material={wood} position-y={0.73} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- velvet-rope stanchions
export const STANCHIONS: V3[] = [[-0.75, 0, -1.6], [-0.95, 0, 0.2], [1.35, 0, -1.6], [1.55, 0, 0.2], [-2.6, 0, -1.6], [3.2, 0, -1.6]];
const ROPES: [number, number][] = [[0, 1], [2, 3], [4, 0], [2, 5]];
const Stanchions: React.FC = () => {
  const velvet = usePBR(T("velour_velvet", "arm", 16, 1, { normalScale: 0.6, color: "#a8303a" }));
  const mt = MAT();
  const geo = useMemo(() => ({
    post: lathe([[0.17, 0], [0.17, 0.022], [0.15, 0.04], [0.09, 0.062], [0.045, 0.09], [0.03, 0.13], [0.027, 0.86], [0.04, 0.88], [0.052, 0.92], [0.042, 0.965], [0.02, 0.985], [0.001, 0.99]], 28),
    ropes: ROPES.map(([a, b]) => {
      const A = STANCHIONS[a], B = STANCHIONS[b], dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz);
      const o = 0.05 / l;
      return ropeGeo([A[0] + dx * o, 0.88, A[2] + dz * o], [B[0] - dx * o, 0.88, B[2] - dz * o], 0.15, 0.019, 24);
    }),
  }), []);
  if (!velvet) return null;
  return (
    <group>
      {STANCHIONS.map((p, i) => <mesh key={i} geometry={geo.post} material={mt.brass} position={p} castShadow receiveShadow />)}
      {geo.ropes.map((g, i) => <mesh key={i} geometry={g} material={velvet} castShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- the service bell and the MANAGER plate
/** the bell's "ding": 1 on the hit frame, decaying to 0 over ~12 frames (drive SFX, a counter glint, a camera kick) */
export const bellDing = (f: number, at: number | number[]) => {
  let v = 0;
  for (const a of Array.isArray(at) ? at : [at]) { const t = f - a; if (t >= 0 && t < 14) v = Math.max(v, Math.exp(-t / 4.5)); }
  return v;
};
/** plunger press 0..1 and dome wobble (-1..1) of the latest hit */
export const bellAnim = (f: number, at: number | number[]) => {
  const hits = (Array.isArray(at) ? at : [at]).filter((a) => a <= f);
  if (!hits.length) return { press: 0, wobble: 0, t: -1 };
  const t = f - Math.max(...hits);
  return { press: [1, 0.75, 0.35, 0.1][t] ?? 0, wobble: Math.exp(-t / 6) * Math.sin(t * 2.4), t };
};

export const ServiceBell: React.FC<{ pos?: V3; hitAt?: number | number[]; scale?: number; lines?: boolean }> = ({ pos = BANK.bell, hitAt = [], scale = 1.6, lines = true }) => {
  const mt = MAT();
  const geo = useMemo(() => ({
    base: lathe([[0.075, 0], [0.075, 0.016], [0.066, 0.024], [0.0, 0.024]], 36),
    dome: lathe([[0.062, 0.0], [0.061, 0.012], [0.055, 0.03], [0.044, 0.046], [0.028, 0.057], [0.0, 0.062]], 36),
  }), []);
  const blk = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151311", roughness: 0.35 }), []);
  const { f } = useStage();
  const { press, wobble, t } = bellAnim(f, hitAt);
  return (
    <group position={pos} scale={scale}>
      <mesh geometry={geo.base} material={blk} castShadow receiveShadow />
      <group position-y={0.026} rotation-z={wobble * 0.06} scale={[1 + wobble * 0.03, 1 - wobble * 0.05, 1 + wobble * 0.03]}>
        <mesh geometry={geo.dome} material={mt.brass} castShadow receiveShadow />
        <mesh material={mt.chrome} position-y={0.068 - press * 0.008}><cylinderGeometry args={[0.006, 0.006, 0.018, 10]} /></mesh>
        <mesh material={mt.chrome} position-y={0.08 - press * 0.008}><sphereGeometry args={[0.011, 14, 10]} /></mesh>
      </group>
      {lines && t >= 0 && t < 10 ? <DingLines t={t} /> : null}
    </group>
  );
};
const DingLines: React.FC<{ t: number }> = ({ t }) => {
  const k = t < 2 ? 0.6 + t * 0.2 : 1, op = t < 6 ? 1 : 1 - (t - 6) / 4;
  return <FaceSprite tex={soundLinesTex("#ffe27a", "gold")} pos={[0, 0.2, 0]} size={0.36 * k} opacity={op} />;
};

export const ManagerPlate: React.FC<{ pos?: V3; rotY?: number }> = ({ pos = BANK.plate, rotY = 0.25 }) => {
  const wood = usePBR(T("dark_wood", "arm", 1, 1, { color: "#8f5f44" }));
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ map: managerTex(), metalness: 1, roughness: 0.3 }), []);
  const wedge = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(0.05, 0), new THREE.Vector2(-0.05, 0), new THREE.Vector2(-0.032, 0.1)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.498, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1 });
    g.translate(0, 0, -0.25); g.rotateY(-Math.PI / 2);
    return g;
  }, []);
  if (!wood) return null;
  // the sloped face leans back by atan(0.018 / 0.1); the brass plate sits on it
  const lean = Math.atan2(0.082, 0.1);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={wedge} material={wood} castShadow receiveShadow />
      <mesh material={brass} position={[0, 0.0512, 0.0108]} rotation-x={-lean} castShadow><planeGeometry args={[0.46, 0.115]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- chandeliers, plants
const bulbs = (g: THREE.Group) => g.traverse((o) => {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  mats.forEach((mm, i) => {
    if (!/bulb/i.test(mm.name)) return;
    const e = new THREE.MeshStandardMaterial({ color: "#fff6e0", emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 3.4, roughness: 0.3 });
    if (Array.isArray(m.material)) m.material[i] = e; else m.material = e;
    m.castShadow = false;
  });
});
const Chandeliers: React.FC = () => {
  const mt = MAT(), S = 2.3, top = BANK.hall.h - 0.45;
  return (
    <group>
      {[[-3.3, 0.6], [3.3, 0.6]].map(([x, z]) => (
        <group key={x}>
          <Model path="models/chandelier_02/chandelier_02.glb" pos={[x, top - 0.91 * S, z]} scale={S} tweak={bulbs} />
          <mesh material={mt.brassDark} position={[x, top + 0.22, z]}><cylinderGeometry args={[0.02, 0.02, 0.45, 8]} /></mesh>
          <pointLight position={[x, top - 0.6 * S, z]} color="#ffcf91" intensity={24} distance={16} decay={2} />
        </group>
      ))}
    </group>
  );
};
const Plants: React.FC = () => (
  <group>
    <Model path="models/potted_tree/potted_tree.glb" pos={[-7.4, 0, -2.1]} scale={1.45} rotY={0.6} />
    <Model path="models/potted_tree/potted_tree.glb" pos={[7.4, 0, -2.1]} scale={1.45} rotY={2.2} />
  </group>
);

/** warm light bounced off the sunlit floor and walls (no shadows; the cards read only the "key" light) */
const Bounce: React.FC<{ k: number }> = ({ k }) => {
  const l = useMemo(() => { const d = new THREE.DirectionalLight("#ffe6c8", 1); d.position.set(3, 7, 14); d.target.position.set(0, 1, -6); return d; }, []);
  l.intensity = 1.5 * k;
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};

/** the whole hall. Props: bell hits (absolute frames), light-shaft strength, bounce light. Add the Boomer card and rig. */
export const BankInterior: React.FC<{ bellAt?: number | number[]; shafts?: number; bounce?: number; hdri?: boolean }> = ({ bellAt = [], shafts = 1, bounce = 1, hdri = true }) => (
  <group>
    {bounce > 0 ? <Bounce k={bounce} /> : null}
    {hdri ? <HDRI path="hdri/country_club_1k.hdr" intensity={0.5} rotation={90} /> : null}
    <Floor />
    <Walls />
    <Ceiling />
    <Counter />
    <Vault />
    <Desks />
    <Stanchions />
    <ServiceBell hitAt={bellAt} />
    <ManagerPlate />
    <Chandeliers />
    <Plants />
    {shafts > 0 ? <Shafts strength={shafts} /> : null}
  </group>
);
