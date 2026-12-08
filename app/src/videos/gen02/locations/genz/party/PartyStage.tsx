// The party stage in front of the White House portico (generic, no brands): a deck with a black skirt and an LED edge,
// a DJ riser with a glowing front, aluminium truss (two towers + top beam), moving-head lights whose beams sweep the
// crowd in colours that change on the beat, floor beams fanning up, strobe panels, speaker stacks.
// Beams are additive soft cones (NOINK). Everything is set during render from `lf` (local frame).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../../../../engine/ink";
import { untone } from "../../../../../engine/tone";
import { std, glow, NOINK_L } from "../../wh/kit";
import { BR, paintTex } from "../../../../gen01/paint";
import { PARTY, beatIndex, beatPhase } from "./layout";
import type { V3 } from "../../../../../engine/camera";

const BEAM_COLS = ["#ff4fb8", "#8a5aff", "#3fd8ff", "#ffffff", "#ff4fb8", "#3fd8ff"];

// ---------------------------------------------------------------- truss (instanced chords + zigzag braces)
function trussMats(a: V3, b: V3, w = 0.42, step = 0.42): { chords: THREE.Matrix4[]; braces: THREE.Matrix4[] } {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length(), dir = d.clone().normalize();
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s1 = new THREE.Vector3().crossVectors(dir, up).normalize(), s2 = new THREE.Vector3().crossVectors(dir, s1).normalize();
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => s1.clone().multiplyScalar((u * w) / 2).add(s2.clone().multiplyScalar((v * w) / 2)));
  const seg = (p: THREE.Vector3, q: THREE.Vector3) => {
    const m = new THREE.Matrix4(), dd = q.clone().sub(p), l = dd.length();
    m.compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()), new THREE.Vector3(1, l, 1));
    return m;
  };
  const chords = corners.map((c) => seg(A.clone().add(c), Bv.clone().add(c)));
  const braces: THREE.Matrix4[] = [], n = Math.max(1, Math.round(L / step));
  for (let f = 0; f < 4; f++) {
    const c0 = corners[f], c1 = corners[(f + 1) % 4];
    for (let i = 0; i < n; i++) {
      const p = A.clone().add(dir.clone().multiplyScalar((L * i) / n)), q = A.clone().add(dir.clone().multiplyScalar((L * (i + 1)) / n));
      braces.push(i % 2 ? seg(p.clone().add(c0), q.clone().add(c1)) : seg(p.clone().add(c1), q.clone().add(c0)));
    }
  }
  return { chords, braces };
}

// ---------------------------------------------------------------- beams (additive soft cones)
const BEAM_VERT = /* glsl */ `
attribute vec3 aCol;
varying vec3 vCol; varying float vV; varying vec3 vN; varying vec3 vView;
void main() {
  vCol = aCol; vV = uv.y;
  vec4 wp = modelMatrix * instanceMatrix * vec4( position, 1.0 );
  vN = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * vec3( position.x, 0.0, position.z ) );
  vView = normalize( cameraPosition - wp.xyz );
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const BEAM_FRAG = /* glsl */ `
uniform float uOp;
varying vec3 vCol; varying float vV; varying vec3 vN; varying vec3 vView;
void main() {
  float f = abs( dot( vN, vView ) );
  float a = uOp * pow( f, 1.8 ) * ( 0.25 + 0.75 * pow( vV, 1.6 ) );
  gl_FragColor = vec4( vCol * a, 1.0 );
}`;
const coneGeo = () => { const g = new THREE.CylinderGeometry(0.05, 1, 1, 24, 1, true); g.translate(0, -0.5, 0); return g; };

export type Beam = { from: V3; to: V3; color: string; width?: number; k?: number };
/** additive light beams (soft cones from `from` toward `to`, `width` = radius at the far end) */
export const Beams: React.FC<{ beams: Beam[]; opacity?: number }> = ({ beams, opacity = 0.5 }) => {
  const o = useMemo(() => {
    const cap = 32, geo = coneGeo(), col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aCol", col);
    const mat = new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: { uOp: { value: 0.5 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.renderOrder = 5; mesh.count = 0;
    return { mesh, col, mat, geo, cap };
  }, []);
  useEffect(() => () => { o.geo.dispose(); o.mat.dispose(); }, [o]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), dn = new THREE.Vector3(0, -1, 0);
  let n = 0;
  for (const b of beams) {
    if (n >= o.cap) break;
    const A = new THREE.Vector3(...b.from), d = new THREE.Vector3(...b.to).sub(A), L = d.length();
    q.setFromUnitVectors(dn, d.normalize());
    const r = b.width ?? L * 0.07;
    m.compose(A, q, new THREE.Vector3(r, L, r));
    o.mesh.setMatrixAt(n, m);
    untone(b.color, c).multiplyScalar(b.k ?? 1);
    o.col.setXYZ(n, c.r, c.g, c.b);
    n++;
  }
  o.mesh.count = n; o.mesh.instanceMatrix.needsUpdate = true; o.col.needsUpdate = true;
  o.mat.uniforms.uOp.value = opacity;
  return <primitive object={o.mesh} dispose={null} />;
};

// ---------------------------------------------------------------- the stage
/** LED panel art on the riser front: brush hearts / bolts / zigzags in neon (one texture per look) */
const ledTex = (k: number) => paintTex(`pg-led-${k}`, 340, 50, (g) => {
  g.fillStyle = "#120a24"; g.fillRect(0, 0, 340, 50);
  const cols = ["#ff4fb8", "#8a5aff", "#3fd8ff"];
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 37.5, c = cols[(i + k) % 3];
    if ((i + k) % 3 === 0) BR.fill(g, BR.blob(x, 25, 11, 11, { seed: i + k * 9, wob: 0.08, n: 24 }), c);
    else if ((i + k) % 3 === 1) BR.fill(g, BR.wobble([[x - 4, 6], [x + 8, 6], [x + 1, 22], [x + 9, 22], [x - 6, 44], [x - 1, 28], [x - 9, 28]], 0.8, i + k, true), c);
    else BR.fill(g, BR.wobble([[x, 8], [x + 10, 25], [x, 42], [x - 10, 25]], 0.8, i + k * 3, true), c);
  }
});
/** the big LED screen behind the DJ: neon brush art on dark violet (a heart with rays, stars, dots), 3 looks */
const screenTex = (k: number) => paintTex(`pg-screen-${k}`, 576, 368, (g) => {
  const cols = ["#ff4fb8", "#8a5aff", "#3fd8ff"], A = cols[k % 3], Bc = cols[(k + 1) % 3], C = cols[(k + 2) % 3];
  g.fillStyle = "#170a30"; g.fillRect(0, 0, 576, 368);
  for (let y = 12; y < 368; y += 22) for (let x = 12 + ((y / 22) % 2) * 11; x < 576; x += 22) BR.dab(g, x, y, 2.4, 2.4, "#2a1650", x + y);
  const cx = 288, cy = 190;
  for (let i = 0; i < 12; i++) { // rays
    const a = (i / 12) * Math.PI * 2 + k * 0.26, r0 = 120, r1 = 300;
    BR.stroke(g, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.8], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.8]], { w: 10, color: i % 2 ? Bc : C, seed: i + k * 20, taper: [0.2, 0.6] });
  }
  const heart: [number, number][] = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [cx + x * 5.6, cy - y * 5.6]; });
  BR.fill(g, BR.wobble(heart, 2, 3 + k, true), A);
  BR.outline(g, heart, { w: 9, color: "#ffffff", seed: 5 + k });
  for (let i = 0; i < 7; i++) { // stars
    const x = 50 + ((i * 83 + k * 57) % 480), y = 40 + ((i * 131 + k * 71) % 290), s = 14 + (i % 3) * 6;
    if (Math.hypot(x - cx, y - cy) < 150) continue;
    const st: [number, number][] = Array.from({ length: 10 }, (_, j) => { const a = -Math.PI / 2 + (j * Math.PI) / 5, rr = j % 2 ? s * 0.42 : s; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; });
    BR.fill(g, BR.wobble(st, 0.8, i + k * 7, true), i % 2 ? "#ffffff" : C);
  }
});

export type PartyStageProps = {
  lf: number;               // local frame
  beat?: number;
  flash?: number;           // strobe 0..1
  beamOpacity?: number;
  /** override the moving-head aim (default: sweeping over the crowd) */
  aim?: (i: number, lf: number) => V3;
  floor?: boolean;          // the floor beams fanning up from the stage front (default true)
};
export const PartyStage: React.FC<PartyStageProps> = ({ lf, beat = 14, flash = 0, beamOpacity = 0.6, aim, floor = true }) => {
  const S = PARTY.stage, R = PARTY.riser, T = PARTY.truss, SC = PARTY.screen;
  const o = useMemo(() => {
    const metal = std("#9a9aa6", 0.32, 0.85);
    const towers = [-1, 1].map((s) => trussMats([s * T.x, S.h, T.z], [s * T.x, T.top + 0.21, T.z]));
    const top = trussMats([-T.x - 0.21, T.top, T.z], [T.x + 0.21, T.top, T.z]);
    const chords = [...towers.flatMap((t) => t.chords), ...top.chords], braces = [...towers.flatMap((t) => t.braces), ...top.braces];
    const inst = (geo: THREE.BufferGeometry, mats: THREE.Matrix4[]) => {
      const m = new THREE.InstancedMesh(geo, metal, mats.length);
      mats.forEach((x, i) => m.setMatrixAt(i, x));
      m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.frustumCulled = false;
      return m;
    };
    return {
      chords: inst(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), chords),
      braces: inst(new THREE.CylinderGeometry(0.013, 0.013, 1, 4), braces),
      deck: std("#2a2731", 0.85), skirt: std("#121016", 0.95), riser: std("#1c1922", 0.7),
      edge: glow("#ff4fb8", 4.2), fixture: std("#1a1a1f", 0.5, 0.6),
      lens: glow("#ffffff", 5), strobe: glow("#ffffff", 0.2),
      speaker: std("#141317", 0.8), cone: std("#2b2a31", 0.5, 0.2), grill: std("#3a3942", 0.7, 0.3),
      led: new THREE.MeshBasicMaterial({ map: ledTex(0), color: "#ffffff", toneMapped: false }),
      screen: new THREE.MeshBasicMaterial({ map: screenTex(0), color: "#ffffff", toneMapped: false }),
      cone24: new THREE.CircleGeometry(1, 24),
    };
  }, [S.h, T.x, T.top, T.z]);
  useEffect(() => () => { o.chords.geometry.dispose(); o.braces.geometry.dispose(); }, [o]);

  // beat-driven state, written while rendering
  const bi = beatIndex(lf, beat), ph = beatPhase(lf, beat), kick = Math.exp(-ph * 5);
  o.led.map = ledTex(bi % 3); o.led.color.setScalar(2.2 + 1.6 * kick);
  o.screen.map = screenTex(bi % 3); o.screen.color.setScalar(0.78 + 0.7 * kick + 0.5 * flash);
  o.edge.emissiveIntensity = 3.4 + 2.0 * kick;
  o.strobe.emissiveIntensity = 0.2 + 14 * flash;

  // moving heads on the top beam + floor beams at the stage front
  const heads: V3[] = Array.from({ length: 8 }, (_, i) => [-7 + i * 2, T.top - 0.45, T.z + 0.25]);
  const beams: Beam[] = heads.map((p, i) => {
    const to: V3 = aim ? aim(i, lf) : [p[0] * 1.9 + 9 * Math.sin(lf * 0.06 + i * 0.8), 0, 40 + 16 * Math.sin(lf * 0.045 + i * 1.3)];
    return { from: p, to, color: BEAM_COLS[(bi + (i % 2) * 2 + (i >> 2)) % BEAM_COLS.length], width: 1.6, k: 0.9 + 0.5 * kick };
  });
  const floorBeams: Beam[] = [-8.6, -4.4, 4.4, 8.6].map((x, i) => {
    const sw = Math.sin(lf * 0.07 + i * 1.7) * 0.35, sx = Math.sign(x);
    return { from: [x, S.h + 0.12, S.z1 - 0.35] as V3, to: [x + sx * 8 + sw * 10, 42, S.z1 + 6 + sw * 6] as V3, color: BEAM_COLS[(bi + i + 1) % 4], width: 1.4, k: 0.7 + 0.4 * kick };
  });
  const strobes = [-6, -2, 2, 6];
  return (
    <group>
      {/* deck, skirt, LED edge */}
      <mesh material={o.deck} position={[0, S.h - 0.06, (S.z0 + S.z1) / 2]} receiveShadow castShadow><boxGeometry args={[S.x * 2, 0.12, S.z1 - S.z0]} /></mesh>
      <mesh material={o.skirt} position={[0, (S.h - 0.12) / 2, S.z1 - 0.05]}><boxGeometry args={[S.x * 2, S.h - 0.12, 0.1]} /></mesh>
      <mesh material={o.skirt} position={[0, (S.h - 0.12) / 2, (S.z0 + S.z1) / 2]}><boxGeometry args={[S.x * 2 - 0.1, S.h - 0.12, S.z1 - S.z0 - 0.2]} /></mesh>
      <mesh material={o.edge} position={[0, S.h - 0.02, S.z1 + 0.01]} layers={NOINK_L}><boxGeometry args={[S.x * 2, 0.05, 0.04]} /></mesh>
      {/* DJ riser with its LED front */}
      <mesh material={o.riser} position={[0, S.h + R.h / 2, R.z]} castShadow receiveShadow><boxGeometry args={[R.w, R.h, R.d]} /></mesh>
      <mesh material={o.led} position={[0, S.h + R.h / 2, R.z + R.d / 2 + 0.006]} layers={NOINK_L}><planeGeometry args={[R.w - 0.1, R.h - 0.08]} /></mesh>
      {/* LED screen behind the DJ (frame + panel) */}
      <mesh material={o.riser} position={[0, SC.y + SC.h / 2, SC.z - 0.08]} castShadow><boxGeometry args={[SC.w + 0.24, SC.h + 0.24, 0.14]} /></mesh>
      <mesh material={o.screen} position={[0, SC.y + SC.h / 2, SC.z]} layers={NOINK_L}><planeGeometry args={[SC.w, SC.h]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={o.fixture} position={[s * (SC.w / 2 - 0.4), (S.h + SC.y) / 2, SC.z - 0.1]}><boxGeometry args={[0.12, SC.y - S.h, 0.12]} /></mesh>)}
      {/* truss */}
      <primitive object={o.chords} dispose={null} />
      <primitive object={o.braces} dispose={null} />
      {/* moving-head fixtures */}
      {heads.map((p, i) => (
        <group key={i} position={p}>
          <mesh material={o.fixture} position-y={0.1}><boxGeometry args={[0.36, 0.26, 0.3]} /></mesh>
          <mesh material={o.lens} position={[0, -0.08, 0.16]} layers={NOINK_L}><circleGeometry args={[0.1, 16]} /></mesh>
        </group>
      ))}
      {[-8.6, -4.4, 4.4, 8.6].map((x) => <mesh key={x} material={o.fixture} position={[x, S.h + 0.12, S.z1 - 0.35]}><boxGeometry args={[0.34, 0.24, 0.34]} /></mesh>)}
      {/* strobe panels */}
      {strobes.map((x) => <mesh key={x} material={o.strobe} position={[x, T.top - 0.36, T.z + 0.3]} layers={NOINK_L}><boxGeometry args={[0.7, 0.18, 0.06]} /></mesh>)}
      {/* always mounted (a light appearing / disappearing would recompile every material) */}
      <pointLight color="#ffffff" intensity={900 * flash} distance={45} decay={2} position={[0, T.top - 0.6, T.z + 3]} />
      {/* stage wash on the DJ (pink + cyan), alternating on the beat */}
      <pointLight color={bi % 2 ? "#ff4fb8" : "#3fd8ff"} intensity={60 + 60 * kick} distance={12} decay={2} position={[-3, T.top - 2, T.z + 4]} />
      <pointLight color={bi % 2 ? "#3fd8ff" : "#8a5aff"} intensity={60 + 60 * kick} distance={12} decay={2} position={[3, T.top - 2, T.z + 4]} />
      {/* speaker stacks */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (S.x + 1.5), 0, S.z1 - 1.2]}>
          {[0, 1, 2].map((k) => (
            <group key={k} position-y={0.55 + k * 1.1}>
              <mesh material={o.speaker} castShadow><boxGeometry args={[1.3, 1.08, 1.0]} /></mesh>
              <mesh material={o.grill} position={[0, 0, 0.505]}><planeGeometry args={[1.18, 0.96]} /></mesh>
              <mesh geometry={o.cone24} material={o.cone} position={[0, 0, 0.51]} scale={0.36} />
            </group>
          ))}
        </group>
      ))}
      <Beams beams={floor ? [...beams, ...floorBeams] : beams} opacity={beamOpacity} />
    </group>
  );
};
