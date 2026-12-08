// L1 PLAZA: a sunny city plaza in front of a classic stone bank. The hero set of video 01.
// World layout (metres, y up, the lineup faces +z toward the usual camera):
//   lineup z = 0, x = -1.5 .. 1.5   ·   Gen X's bench z = -6.6 under a small tree, in shade
//   street z = -10 .. -15 (bollards on the near curb)   ·   bank steps from z = -18.3, facade at z = -20
// Realistic CC0 textures (Poly Haven / ambientCG) and models, procedural architecture.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useGLB, usePBR, PBRSet, HDRI } from "../../../engine/assets";
import { NOINK } from "../../../engine/ink";
import { untone } from "../../../engine/tone";
import { paintTex } from "../paint";

const T = (name: string, kind: "arm" | "rough", rx: number, ry: number, extra: Partial<PBRSet> = {}): PBRSet => ({
  albedo: `textures/${name}/color.jpg`, normal: `textures/${name}/normal_gl.jpg`,
  ...(kind === "arm" ? { arm: `textures/${name}/arm.jpg` } : { roughness: `textures/${name}/roughness.jpg`, ao: `textures/${name}/ao.jpg` }),
  repeat: [rx, ry], ...extra,
});

export const PLAZA = {
  lineupZ: 0,
  bench: [1.65, 0, -8.2] as [number, number, number],   // Gen X (seat x = bench - 0.35) shows in the Millennial/Boomer gap
  benchSeatY: 0.46,
  bankFront: -20,
  streetZ: [-15, -10] as [number, number],
};

// ---------------------------------------------------------------- sky
const Sky: React.FC = () => {
  const mat = useMemo(() => {
    const top = untone("#6ea4d8"), hor = untone("#dbe8f2");
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Vector3(top.r, top.g, top.b) }, uHor: { value: new THREE.Vector3(hor.r, hor.g, hor.b) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.05,0.0,1.0); gl_FragColor = vec4(mix(uHor,uTop,pow(h,0.8)),1.0); }",
    });
  }, []);
  return <mesh material={mat} renderOrder={-10} layers={NOINK_L}><sphereGeometry args={[400, 32, 16]} /></mesh>;
};

// ---------------------------------------------------------------- helpers
/** `layers={NOINK_L}`: on NOINK from creation (a ref / layout effect can run after the frame is drawn) */
const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
const hidden = new WeakMap<THREE.Object3D, string>();   // GLB clone -> hide list already applied

const Model: React.FC<{ path: string; pos: [number, number, number]; rotY?: number; scale?: number; hide?: string[]; lift?: number }> = ({ path, pos, rotY = 0, scale = 1, hide, lift = 0 }) => {
  const g = useGLB(path);
  // hide + lift run while rendering, before the clone is first drawn (an effect could run after its first frame)
  const hk = hide ? hide.join("|") : "";
  if (g && hide && hidden.get(g) !== hk) { hidden.set(g, hk); g.traverse((o) => { if (hide.includes(o.name)) o.visible = false; }); }
  // lift: self-light the model's own colours (dense foliage reads almost black against the sky otherwise)
  useMemo(() => {
    if (!g || !lift) return;
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.emissive = new THREE.Color("#ffffff"); mat.emissiveMap = mat.map; mat.emissiveIntensity = lift;
      m.material = mat;
    });
  }, [g, lift]);
  return g ? <primitive object={g} position={pos} rotation-y={rotY} scale={scale} /> : null;
};

/** box whose UVs are scaled so a texture of `tile` metres repeats in world units on every face */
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

/** a window seen from the plaza: sky reflection in the glass, white mullions and a stone surround */
const windowTex = (tall: boolean) => paintTex(`window-${tall}`, 256, tall ? 640 : 360, (g) => {
  const W = 256, H = tall ? 640 : 360;
  g.fillStyle = "#e9e1cf"; g.fillRect(0, 0, W, H);                       // stone surround
  const sky = g.createLinearGradient(0, 0, W * 0.3, H);                   // world glass, not a character drawing
  sky.addColorStop(0, "#bcd9f2"); sky.addColorStop(0.55, "#7fa9d6"); sky.addColorStop(1, "#56769e");
  g.fillStyle = sky; g.fillRect(18, 18, W - 36, H - 36);
  g.fillStyle = "rgba(255,255,255,0.28)";                                 // a soft cloud / sun streak
  g.beginPath(); g.moveTo(18, H * 0.55); g.lineTo(W * 0.62, 18); g.lineTo(W * 0.82, 18); g.lineTo(18, H * 0.78); g.fill();
  g.fillStyle = "#f6f1e6";                                                // mullions
  const cols = 2, rows = tall ? 4 : 2;
  for (let c = 1; c < cols; c++) g.fillRect(18 + ((W - 36) * c) / cols - 5, 18, 10, H - 36);
  for (let r = 1; r < rows; r++) g.fillRect(18, 18 + ((H - 36) * r) / rows - 4, W - 36, 8);
  g.strokeStyle = "#cfc4ad"; g.lineWidth = 10; g.strokeRect(18, 18, W - 36, H - 36);
});

const frieze = () => paintTex("bank-frieze", 2048, 160, (g) => {
  g.clearRect(0, 0, 2048, 160);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold 112px Georgia, "Times New Roman", serif`;
  // carved letters: a light lower edge and a dark body
  const txt = "B  A  N  K";
  g.fillStyle = "rgba(255,246,226,0.55)"; g.fillText(txt, 1024, 86);
  g.fillStyle = "#4a3a2a"; g.fillText(txt, 1024, 80);
  g.font = `44px Georgia, "Times New Roman", serif`;
  g.fillStyle = "#5a4834"; g.fillText("EST.  1946", 1730, 82); g.fillText("SAVINGS & TRUST", 330, 82);
});

// ---------------------------------------------------------------- the bank
const Bank: React.FC = () => {
  const lime = usePBR(T("marble_01", "arm", 1, 1));
  const marble = usePBR(T("marble012", "rough", 1, 1, { ao: undefined, roughnessValue: 0.8 }));
  const sand = usePBR(T("white_sandstone_blocks_02", "arm", 1, 1, { color: "#efe6d6" }));
  const geo = useMemo(() => ({
    main: worldBox(24, 13, 12, 1.5),
    step: (i: number) => worldBox(18.5 - i * 0.6, 0.18, 2.0 - i * 0.42, 2),
    col: new THREE.CylinderGeometry(0.36, 0.42, 8.4, 28, 1),
    cap: worldBox(1.0, 0.28, 1.0, 2),
    ent: worldBox(17.6, 1.3, 1.5, 1.5),
    side: worldBox(17, 17, 14, 2),
    side2: worldBox(15, 20, 14, 2),
    ped: (() => { const s = new THREE.Shape(); s.moveTo(-9, 0); s.lineTo(9, 0); s.lineTo(0, 2.5); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 }); })(),   // bevel: three 0.175 drops caps without it
  }), []);
  const dark = useMemo(() => ({
    glass: new THREE.MeshStandardMaterial({ map: windowTex(false), roughness: 0.25, metalness: 0.15, emissive: "#ffffff", emissiveMap: windowTex(false), emissiveIntensity: 0.18 }),
    glassTall: new THREE.MeshStandardMaterial({ map: windowTex(true), roughness: 0.25, metalness: 0.15, emissive: "#ffffff", emissiveMap: windowTex(true), emissiveIntensity: 0.18 }),
    door: new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 0.5, metalness: 0.2 }),
    frame: new THREE.MeshStandardMaterial({ color: "#b8a98e", roughness: 0.7 }),
    letters: new THREE.MeshBasicMaterial({ map: frieze(), transparent: true, depthWrite: false }),
  }), []);
  // neighbours' windows: ONE instanced mesh whose matrices are written when it is created. (A layout effect used to
  // set them, and in some frames all of them sat at the origin: a dark slab between Gen Z and the Millennial.)
  const winMesh = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const side of [-1, 1]) for (let fl = 0; fl < 5; fl++) for (let c = 0; c < 4; c++) {
      if (side > 0 && fl === 4) continue;
      out.push(new THREE.Matrix4().makeTranslation(side * (13.4 + c * 3.4), 2.6 + fl * 3.1, -18.94));
    }
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 2.1), dark.glass, out.length);
    out.forEach((w, i) => m.setMatrixAt(i, w));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    return m;
  }, [dark]);
  if (!lime || !marble || !sand) return null;
  const F = PLAZA.bankFront;
  return (
    <group>
      <mesh geometry={geo.main} material={lime} position={[0, 6.5, F - 6]} castShadow receiveShadow />
      {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={geo.step(i)} material={marble} position={[0, 0.09 + i * 0.18, F + 1.7 - i * 0.21]} castShadow receiveShadow />)}
      {[-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((x) => (
        <group key={x} position={[x, 0.72, F + 0.75]}>
          <mesh geometry={geo.cap} material={marble} position-y={0.14} castShadow receiveShadow />
          <mesh geometry={geo.col} material={marble} position-y={0.28 + 4.2} castShadow receiveShadow />
          <mesh geometry={geo.cap} material={marble} position-y={0.28 + 8.4 + 0.14} castShadow receiveShadow />
        </group>
      ))}
      <mesh geometry={geo.ent} material={lime} position={[0, 0.72 + 8.96 + 0.65, F + 0.7]} castShadow receiveShadow />
      <mesh material={dark.letters} position={[0, 0.72 + 8.96 + 0.65, F + 1.46]}><planeGeometry args={[16.4, 1.28]} /></mesh>
      <mesh geometry={geo.ped} material={lime} position={[0, 0.72 + 8.96 + 1.3, F]} castShadow receiveShadow />
      {/* door and tall windows behind the colonnade */}
      <mesh material={dark.frame} position={[0, 2.95, F + 0.02]}><planeGeometry args={[3.2, 4.6]} /></mesh>
      <mesh material={dark.door} position={[0, 2.85, F + 0.04]}><planeGeometry args={[2.6, 4.2]} /></mesh>
      {[-6, -3, 3, 6].map((x) => <mesh key={x} material={dark.glassTall} position={[x, 3.6, F + 0.03]}><planeGeometry args={[1.5, 4.4]} /></mesh>)}
      {/* neighbours */}
      <mesh geometry={geo.side} material={sand} position={[-21.5, 8.5, F - 7]} castShadow receiveShadow />
      <mesh geometry={geo.side2} material={sand} position={[20.5, 10, F - 7]} castShadow receiveShadow />
      <primitive object={winMesh} dispose={null} />
    </group>
  );
};

// ---------------------------------------------------------------- ground, street, furniture
const Ground: React.FC = () => {
  const paving = usePBR(T("pavingstones128", "rough", 70 / 3.5, 52 / 3.5, { normalScale: 0.9 }));
  const asphalt = usePBR(T("asphalt_04", "arm", 70 / 4, 5 / 4));
  const curb = usePBR(T("marble012", "rough", 30, 0.3, { ao: undefined, roughnessValue: 0.85, color: "#d8d2c8" }));
  const bollard = usePBR(T("marble012", "rough", 1, 1, { ao: undefined, roughnessValue: 0.8 }));
  const geo = useMemo(() => ({ bollard: new THREE.CylinderGeometry(0.11, 0.13, 0.8, 16), curb: new THREE.BoxGeometry(70, 0.15, 0.3) }), []);
  if (!paving || !asphalt || !curb || !bollard) return null;
  const [s0, s1] = PLAZA.streetZ;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -6]} material={paving} receiveShadow><planeGeometry args={[70, 52]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, (s0 + s1) / 2]} material={asphalt} receiveShadow><planeGeometry args={[70, s1 - s0]} /></mesh>
      <mesh geometry={geo.curb} material={curb} position={[0, 0.075, s1]} receiveShadow castShadow />
      <mesh geometry={geo.curb} material={curb} position={[0, 0.075, s0]} receiveShadow castShadow />
      {Array.from({ length: 11 }, (_, i) => -12.5 + i * 2.5).map((x) => <mesh key={x} geometry={geo.bollard} material={bollard} position={[x, 0.4, s1 + 0.55]} castShadow receiveShadow />)}
    </group>
  );
};

const Furniture: React.FC<{ benchVisible?: boolean }> = ({ benchVisible = true }) => {
  const B = PLAZA.bench;
  return (
    <group>
      {benchVisible ? <Model path="models/park_bench/park_bench.glb" pos={B} /> : null}
      <Model path="models/tree_small/tree_small.glb" pos={[B[0] + 1.6, 0, B[2] - 1.5]} rotY={0.6} scale={1.15} lift={0.45} />
      <Model path="models/street_lamp_01/street_lamp_01.glb" pos={[-3.4, 0, -2.6]} />
      <Model path="models/street_lamp_01/street_lamp_01.glb" pos={[3.9, 0, -3.6]} rotY={Math.PI} />
      <Model path="models/street_lamp_01/street_lamp_01.glb" pos={[-8.5, 0, -9.3]} />
      <Model path="models/street_lamp_01/street_lamp_01.glb" pos={[8.5, 0, -9.3]} rotY={Math.PI} />
      <Model path="models/trash_can/trash_can.glb" pos={[-4.0, 0, -3.1]} rotY={0.4} hide={["metal_trash_can_lid"]} />
      <Model path="models/potted_tree/potted_tree.glb" pos={[-9.6, 0, -18.0]} scale={1.5} />
      <Model path="models/potted_tree/potted_tree.glb" pos={[9.6, 0, -18.0]} scale={1.5} rotY={1.2} />
      <Model path="models/potted_tree/potted_tree.glb" pos={[-5.4, 0, -7.6]} scale={1.35} rotY={2.1} />
      <Model path="models/potted_tree/potted_tree.glb" pos={[5.8, 0, -6.4]} scale={1.35} rotY={0.3} />
    </group>
  );
};

/** invisible slab that only casts a shadow: keeps Gen X's bench in shade whatever the sun does */
const ShadeCaster: React.FC<{ pos: [number, number, number]; size: [number, number, number] }> = ({ pos, size }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), []);
  return <mesh material={mat} position={pos} castShadow layers={NOINK_L}><boxGeometry args={size} /></mesh>;
};

export const Plaza: React.FC<{ hdri?: boolean; benchVisible?: boolean; shade?: [number, number, number] | null }> = ({ hdri = true, benchVisible = true, shade }) => (
  <group>
    {hdri ? <HDRI path="hdri/ulmer_muenster_1k.hdr" intensity={0.6} /> : null}
    <Sky />
    <Ground />
    <Bank />
    <Furniture benchVisible={benchVisible} />
    {shade ? <ShadeCaster pos={shade} size={[3.2, 0.1, 2.4]} /> : null}
  </group>
);
