// Video 06: the fireplace wall (agent A): a chimney breast per era (1962 red brick + white mantel, 1981 dark brick to the
// ceiling + stained mantel, 1998 red brick + honey-oak mantel, 2015 white-painted brick, 2026 warm plaster + an oak
// beam), the firebox with logs and a fire (eve) or embers (morning), the hearth, fire tools, the stockings on hooks, a
// pine garland on the mantel (lit from 1998 on), Christmas cards, candles, the cookie plate + glass of milk for Santa,
// THE POTATO WITH THE PLASTIC FACE (the loop object, 3D: a lumpy potato, white plastic eyes on pins, a red nose, red
// lips), and a picture / wreath above.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NOINK } from "../../../../engine/ink";
import { Build, NoInk, prism } from "../../../gen01/locations/house/kit";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { Frame } from "../../../gen03/locations/rooms/furniture";
import { MilkCookies } from "../../../gen05/locations/kitchen62";
import { B } from "../../../gen01/locations/genz/draw";
import type { Era6 } from "../../eras";
import { FIRE, ROOM, LIVING_MARKS, Tod } from "./layout";
import { NEEDLE_MAT, knit, mantelPicture, oakGrain, needleSpray, potatoSkin, tex6, xmasCard } from "./draw";

const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const Z0 = ROOM.z0;

type EraFire = { brick: string; full: boolean; plaster?: boolean; mantel: string; beam?: boolean; stock: [string, string][]; garlandLights?: string; candles: "taper" | "jar" | "none"; above: "picture" | "wreath" };
export const FIRE_ERA: Record<Era6, EraFire> = {
  e62: { brick: "#b8604a", full: false, mantel: "#f2ece0", stock: [["#c8302e", "#f6f4ee"], ["#2e7a4a", "#f6f4ee"], ["#c8302e", "#f6f4ee"], ["#2e7a4a", "#f6f4ee"]], candles: "taper", above: "picture" },
  e81: { brick: "#8a4a38", full: true, mantel: "#5a3820", stock: [["#b82a24", "#f2ece0"], ["#2a5a34", "#e8c14a"], ["#b82a24", "#f2ece0"], ["#8a3a24", "#f2ece0"]], candles: "taper", above: "picture" },
  e98: { brick: "#a8584a", full: false, mantel: "#c08a52", stock: [["#8a1820", "#f6f4ee"], ["#8a1820", "#f6f4ee"], ["#1e4a2e", "#f6f4ee"], ["#8a1820", "#f6f4ee"]], garlandLights: "#ffd890", candles: "jar", above: "picture" },
  e15: { brick: "#efebe4", full: false, mantel: "#f4f2ee", stock: [["#a82a2a", "#f2f0ea"], ["#3a3a3e", "#f2f0ea"], ["#a82a2a", "#f2f0ea"], ["#3a3a3e", "#f2f0ea"]], garlandLights: "#ffd9a0", candles: "jar", above: "wreath" },
  e26: { brick: "#d8d0c4", full: false, plaster: true, mantel: "#9a7046", beam: true, stock: [["#e8e0d0", "#c8b89a"], ["#a8463a", "#e8e0d0"], ["#7a8a6e", "#e8e0d0"], ["#e8e0d0", "#c8b89a"]], garlandLights: "#ffd6a0", candles: "jar", above: "wreath" },
};

// ---------------------------------------------------------------- the potato with the plastic face
/** a potato standing upright with a plastic face, origin at its bottom centre, face toward +z. `parts` 0..1 per part
 *  (eyes, nose, mouth) so a shot can pin them on one by one; size ~0.15 m tall. */
export const PotatoFace: React.FC<{ pos: V3; rotY?: number; scale?: number; parts?: [number, number, number]; tilt?: number }> = ({ pos, rotY = 0, scale = 1, parts = [1, 1, 1], tilt = 0 }) => {
  const g = useMemo(() => {
    const s = new THREE.SphereGeometry(1, 48, 36), p = s.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const lump = 1 + 0.06 * Math.sin(x * 3.1 + 1) * Math.cos(y * 2.3) + 0.045 * Math.sin(z * 4.2 + y * 2) + 0.03 * Math.sin(x * 7 + z * 5);
      let Y = y * 0.075 * lump;
      if (Y < -0.062) Y = -0.062 + (Y + 0.062) * 0.25;                                   // a flattened base
      p.setXYZ(i, x * 0.052 * lump * (1 - 0.12 * y), Y + 0.066, z * 0.046 * lump);
    }
    s.computeVertexNormals();
    const lips = new THREE.TorusGeometry(0.024, 0.008, 10, 24); lips.scale(1, 0.55, 0.8);
    return { body: s, eye: new THREE.SphereGeometry(1, 20, 14), lips, nose: new THREE.SphereGeometry(0.016, 18, 12), pin: new THREE.CylinderGeometry(0.003, 0.003, 0.02, 6) };
  }, []);
  const m = useMemo(() => {
    const t = potatoSkin().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1); t.needsUpdate = true;
    return { skin: std("#ffffff", 0.82, 0, { map: t }), white: std("#f8f8f4", 0.22), black: std("#141414", 0.2), red: std("#d8281e", 0.24), lip: std("#c81e24", 0.26), pink: std("#f0a0a0", 0.3) };
  }, []);
  const pop = (k: number) => Math.max(0.001, Math.min(1, k));
  return (
    <group position={pos} rotation={[0, rotY, tilt]} scale={scale}>
      <mesh geometry={g.body} material={m.skin} castShadow receiveShadow />
      {/* eyes: white oval discs with black pupils (looking slightly up), on short pins */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.019, 0.104, 0.04]} rotation={[-0.25, sx * 0.3, 0]} scale={pop(parts[0])}>
          <mesh geometry={g.eye} material={m.white} scale={[0.0135, 0.017, 0.007]} castShadow />
          <mesh geometry={g.eye} material={m.black} position={[sx * -0.002, 0.003, 0.006]} scale={[0.0068, 0.0082, 0.003]} />
        </group>
      ))}
      <mesh geometry={g.nose} material={m.red} position={[0, 0.082, 0.05]} scale={[pop(parts[1]), pop(parts[1]) * 0.9, pop(parts[1])]} castShadow />
      <group position={[0, 0.054, 0.047]} rotation-x={-0.2} scale={pop(parts[2])}>
        <mesh geometry={g.lips} material={m.lip} castShadow />
        <mesh material={m.pink} position={[0, 0, -0.002]} scale={[1, 0.35, 0.4]}><sphereGeometry args={[0.02, 12, 8]} /></mesh>
      </group>
    </group>
  );
};

/** one loose plastic part of the face kit lying FACE-UP on a surface (pos = the surface point under it), the same
 *  models as on PotatoFace (scale it like the potato it belongs with). kind: eyes (a pair) / nose / mouth */
export const KitPart: React.FC<{ kind: "eyes" | "nose" | "mouth"; pos: V3; rotY?: number; scale?: number }> = ({ kind, pos, rotY = 0, scale = 1 }) => {
  const g = useMemo(() => { const lips = new THREE.TorusGeometry(0.024, 0.008, 10, 24); lips.scale(1, 0.55, 0.8); return { eye: new THREE.SphereGeometry(1, 20, 14), lips, nose: new THREE.SphereGeometry(0.016, 18, 12), pin: new THREE.CylinderGeometry(0.003, 0.003, 0.02, 6) }; }, []);
  const m = useMemo(() => ({ white: std("#f8f8f4", 0.22), black: std("#141414", 0.2), red: std("#d8281e", 0.24), lip: std("#c81e24", 0.26), pink: std("#f0a0a0", 0.3) }), []);
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      {kind === "eyes" ? [-1, 1].map((sx) => (
        // each eye: the white oval disc lying on its back (front up), pupil on top, the pin lying beside it
        <group key={sx} position={[sx * 0.021, 0.0072, 0]} rotation-x={-Math.PI / 2}>
          <mesh geometry={g.eye} material={m.white} scale={[0.0135, 0.017, 0.007]} castShadow receiveShadow />
          <mesh geometry={g.eye} material={m.black} position={[sx * -0.002, 0.003, 0.006]} scale={[0.0068, 0.0082, 0.003]} />
        </group>
      )) : null}
      {kind === "nose" ? <mesh geometry={g.nose} material={m.red} position-y={0.0163} castShadow receiveShadow /> : null}
      {kind === "mouth" ? (
        <group position-y={0.0066} rotation-x={-Math.PI / 2}>
          <mesh geometry={g.lips} material={m.lip} castShadow receiveShadow />
          <mesh material={m.pink} position={[0, 0, -0.002]} scale={[1, 0.35, 0.4]}><sphereGeometry args={[0.02, 12, 8]} /></mesh>
        </group>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- stockings
/** a real stocking silhouette (origin = top centre of the leg, toe to +x): straight leg, a round heel at the back, a
 *  sole, a round toe, the instep back up to the leg; extruded soft (bevelled) so the edges are plush, not boxy */
const stockingGeo = () => {
  const P = [[-0.066, 0.0], [-0.066, -0.12], [-0.068, -0.22], [-0.072, -0.275], [-0.058, -0.318], [-0.025, -0.343], [0.03, -0.35], [0.1, -0.352], [0.152, -0.345], [0.183, -0.322], [0.19, -0.29], [0.175, -0.262], [0.14, -0.248], [0.095, -0.235], [0.07, -0.205], [0.064, -0.14], [0.066, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const sh = new THREE.Shape(); sh.moveTo(P[0].x, P[0].y); sh.splineThru(P.slice(1)); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 4, curveSegments: 40 });
  g.translate(0, 0, -0.013); g.computeVertexNormals();
  return g;
};
/** the cuff: a soft rounded band a little wider than the leg, its lower edge fluffy (fur / knit turn-down) */
const cuffGeo = () => {
  const sh = new THREE.Shape(), w = 0.08, top = 0.004, bot = -0.058, rr = 0.018;
  sh.moveTo(-w, bot); sh.lineTo(-w, top - rr); sh.quadraticCurveTo(-w, top, -w + rr, top); sh.lineTo(w - rr, top); sh.quadraticCurveTo(w, top, w, top - rr); sh.lineTo(w, bot);
  for (let i = 1; i < 12; i++) { const x = w - (2 * w * i) / 12; sh.lineTo(x, bot - 0.005 * Math.abs(Math.sin(i * 1.3)) - (i % 2 ? 0.006 : 0)); }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.01, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -0.018); g.computeVertexNormals();
  return g;
};
const Stockings: React.FC<{ era: Era6; full?: boolean }> = ({ era, full = false }) => {
  const E = FIRE_ERA[era];
  const g = useMemo(() => ({ sock: stockingGeo(), cuff: cuffGeo(), hook: new THREE.TorusGeometry(0.012, 0.003, 6, 12, Math.PI), loop: new THREE.TorusGeometry(0.016, 0.0035, 6, 16), bulge: new THREE.SphereGeometry(0.05, 12, 10) }), []);
  const mats = useMemo(() => E.stock.map(([a, b]) => {
    if (era !== "e26") return { sock: std(a, 0.95), cuff: std(b, 1) };
    // 2026: chunky knit (the hook's first frame has one stocking whole under the potato); UVs are metres
    const k = knit().clone(); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.repeat.set(9, 9); k.needsUpdate = true;
    const kc = knit().clone(); kc.wrapS = kc.wrapT = THREE.RepeatWrapping; kc.repeat.set(13, 13); kc.needsUpdate = true;
    return { sock: std(a, 0.95, 0, { map: k }), cuff: std(b, 1, 0, { map: kc }) };
  }), [E, era]);
const brass = useMemo(() => std("#c8a050", 0.3, 0.9), []);
  const xs = [-0.66, -0.22, 0.22, 0.66], zf = Z0 + FIRE.mantel.d + 0.004;
  return (
    <group>
      {xs.map((x, i) => (
        <group key={i} position={[FIRE.x + x, FIRE.mantel.y - FIRE.mantel.t - 0.035, zf + 0.05]} rotation-z={(hash(i, 3) - 0.5) * 0.08}>
          <mesh geometry={g.hook} material={brass} position={[-0.06, 0.03, -0.02]} rotation-z={Math.PI} />
          <mesh geometry={g.loop} material={mats[i].cuff} position={[-0.06, 0.012, -0.012]} />
          <mesh geometry={g.sock} material={mats[i].sock} position={[0, -0.035, 0]} castShadow receiveShadow />
          <mesh geometry={g.cuff} material={mats[i].cuff} position={[0, -0.002, 0]} castShadow receiveShadow />
          {full ? <mesh geometry={g.bulge} material={mats[i].sock} position={[0.01, -0.2, 0]} scale={[1.1, 1.3, 0.82]} /> : null}
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- garland + wreath (needle cards)
const sprayGeo = (() => { let g: THREE.PlaneGeometry | null = null; return () => g ?? (g = (() => { const p = new THREE.PlaneGeometry(1, 0.5); p.translate(0.5, 0, 0); return p; })()); })();
function sprays(list: { p: V3; rot: THREE.Euler; s: number }[], tone: string, seed: number) {
  const mat = new THREE.MeshStandardMaterial({ map: needleSpray(seed, tone), ...NEEDLE_MAT, side: THREE.DoubleSide, roughness: 0.85 });
  const im = new THREE.InstancedMesh(sprayGeo(), mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach((o, i) => { q.setFromEuler(o.rot); m.compose(new THREE.Vector3(...o.p), q, new THREE.Vector3(o.s, o.s, o.s)); im.setMatrixAt(i, m); });
  im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.layers.set(NOINK); im.renderOrder = 1;
  return im;
}
const MantelGarland: React.FC<{ era: Era6 }> = ({ era }) => {
  const E = FIRE_ERA[era];
  const obj = useMemo(() => {
    // along the BACK of the shelf (the cookies, milk and the potato-face stand in front of it)
    const y = FIRE.mantel.y + 0.02, z = Z0 + 0.075, zt = Z0 + FIRE.mantel.d - 0.05, half = FIRE.mantel.w / 2 - 0.04;
    const L: { p: V3; rot: THREE.Euler; s: number }[] = [];
    for (let i = 0; i < 90; i++) {
      const t = i / 89, x = FIRE.x - half + 2 * half * t, dir = i % 2 ? 1 : -1;
      // draped: a little lower in the middle + hanging tails at both ends
      L.push({ p: [x, y + (hash(i, 1) - 0.5) * 0.03, z + (hash(i, 2) - 0.5) * 0.015], rot: new THREE.Euler(hash(i, 3) * 0.3 - 0.15, dir > 0 ? (hash(i, 4) - 0.5) * 0.24 : Math.PI + (hash(i, 4) - 0.5) * 0.24, (hash(i, 5) - 0.5) * 0.6), s: 0.2 + hash(i, 6) * 0.1 });
    }
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) L.push({ p: [FIRE.x + sx * (half + 0.02), y - 0.05 - i * 0.045, zt + 0.03], rot: new THREE.Euler(0, sx > 0 ? -0.3 : Math.PI + 0.3, -Math.PI / 2 + (hash(i, 7) - 0.5) * 0.5), s: 0.16 });
    return sprays(L, "#2a5232", 21);
  }, []);
  const lights = useMemo(() => {
    if (!E.garlandLights) return null;
    const n = 34, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n), m = new THREE.Matrix4(), c = new THREE.Color(E.garlandLights).multiplyScalar(5);
    for (let i = 0; i < n; i++) { const t = i / (n - 1); m.makeTranslation(FIRE.x - FIRE.mantel.w / 2 + 0.08 + (FIRE.mantel.w - 0.16) * t, FIRE.mantel.y + 0.03 + hash(i, 8) * 0.04, Z0 + 0.075 + 0.02 + hash(i, 9) * 0.015); im.setMatrixAt(i, m); im.setColorAt(i, c); }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); im.layers.set(NOINK);
    return im;
  }, [E.garlandLights]);
  return <>{<primitive object={obj} dispose={null} />}{lights ? <primitive object={lights} dispose={null} /> : null}</>;
};
export const Wreath: React.FC<{ pos: V3; r?: number; bow?: string }> = ({ pos, r = 0.26, bow = "#b82a2a" }) => {
  const obj = useMemo(() => {
    const L: { p: V3; rot: THREE.Euler; s: number }[] = [];
    for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2, rr = r + (hash(i, 1) - 0.5) * 0.05; L.push({ p: [Math.cos(a) * rr * 0.8, Math.sin(a) * rr * 0.8, 0.02 + hash(i, 2) * 0.04], rot: new THREE.Euler(0, (hash(i, 3) - 0.5) * 0.8, a + Math.PI / 2 + (hash(i, 4) - 0.5) * 0.9), s: 0.16 + hash(i, 5) * 0.08 }); }
    return sprays(L, "#2c5434", 22);
  }, [r]);
  const m = useMemo(() => ({ bow: std(bow, 0.45), berry: std("#b81e24", 0.3) }), [bow]);
  return (
    <group position={pos}>
      <primitive object={obj} dispose={null} />
      <group position={[0, -r * 0.82, 0.07]}>
        <mesh material={m.bow} position={[0.05, 0.01, 0]} rotation-z={0.4} scale={[1.4, 0.8, 0.5]}><torusGeometry args={[0.035, 0.012, 6, 14]} /></mesh>
        <mesh material={m.bow} position={[-0.05, 0.01, 0]} rotation-z={-0.4} scale={[1.4, 0.8, 0.5]}><torusGeometry args={[0.035, 0.012, 6, 14]} /></mesh>
        <mesh material={m.bow} position={[0.03, -0.07, 0]} rotation-z={-0.3}><boxGeometry args={[0.03, 0.12, 0.008]} /></mesh>
        <mesh material={m.bow} position={[-0.03, -0.07, 0]} rotation-z={0.3}><boxGeometry args={[0.03, 0.12, 0.008]} /></mesh>
      </group>
      {[0.9, 2.2, 4.0, 5.1].map((a, i) => <mesh key={i} material={m.berry} position={[Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 0.08]}><sphereGeometry args={[0.012, 8, 6]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the fire
const flameTex = (i: number) => tex6(`flame-${i}`, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const r = B.rng(90 + i);
  for (let k = 0; k < 9; k++) {
    const x = 40 + k * 22 + (r() - 0.5) * 12, h = 90 + r() * 120;
    B.fill(g, B.wobble([[x - 22, 250], [x + (r() - 0.5) * 30, 250 - h], [x + 22, 250]], 2, k * 7 + i * 3, true), k % 3 ? "rgba(255,130,40,0.9)" : "rgba(255,180,60,0.95)");
    B.fill(g, B.wobble([[x - 10, 250], [x + (r() - 0.5) * 10, 250 - h * 0.55], [x + 10, 250]], 1.5, k * 9 + i, true), "rgba(255,240,170,1)");
  }
});
const Fire: React.FC<{ era: Era6; tod: Tod; f: number; light: number }> = ({ era, tod, f, light }) => {
  const m = useMemo(() => ({
    soot: std("#1c1612", 0.95), log: std("#5a3a24", 0.95), char: std("#241812", 0.95), grate: std("#1a1a1c", 0.5, 0.7),
    ember: new THREE.MeshStandardMaterial({ color: "#2a1008", emissive: "#ff5a1a", emissiveIntensity: tod === "eve" ? 2.4 : 1.2, roughness: 1 }),
    flames: [0, 1, 2, 3].map((i) => new THREE.MeshBasicMaterial({ map: flameTex(i), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(2.2, 2.0, 1.8) })),
  }), [tod]);
  const ow = FIRE.open.w, oh = FIRE.open.h, zf = Z0 + FIRE.d, zb = Z0 + 0.03;
  const eve = tod === "eve";
  const flick = 0.88 + 0.08 * Math.sin(f * 0.37) + 0.04 * Math.sin(f * 1.13 + 1);
  const fi = Math.floor(f / 4) % 4;
  void era;
  return (
    <group position={[FIRE.x, 0, 0]}>
      {/* firebox: back, sides, floor (soot) */}
      <mesh material={m.soot} position={[0, FIRE.hearth.h + oh / 2, zb]}><boxGeometry args={[ow, oh, 0.02]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.soot} position={[s * (ow / 2 - 0.01), FIRE.hearth.h + oh / 2, (zb + zf) / 2]}><boxGeometry args={[0.02, oh, zf - zb]} /></mesh>)}
      <mesh material={m.soot} position={[0, FIRE.hearth.h + oh - 0.01, (zb + zf) / 2]}><boxGeometry args={[ow, 0.02, zf - zb]} /></mesh>
      {/* grate + logs */}
      {[-0.2, 0, 0.2].map((x) => <mesh key={x} material={m.grate} position={[x, FIRE.hearth.h + 0.06, (zb + zf) / 2 + 0.02]}><boxGeometry args={[0.012, 0.012, 0.18]} /></mesh>)}
      <mesh material={m.grate} position={[0, FIRE.hearth.h + 0.07, (zb + zf) / 2 + 0.1]}><boxGeometry args={[0.5, 0.012, 0.012]} /></mesh>
      <mesh material={eve ? m.log : m.char} position={[-0.04, FIRE.hearth.h + 0.11, (zb + zf) / 2 + 0.01]} rotation={[0, 0.15, Math.PI / 2]} castShadow><cylinderGeometry args={[0.05, 0.055, 0.5, 12]} /></mesh>
      <mesh material={m.char} position={[0.05, FIRE.hearth.h + 0.19, (zb + zf) / 2]} rotation={[0, -0.25, Math.PI / 2 + 0.12]}><cylinderGeometry args={[0.045, 0.05, 0.44, 12]} /></mesh>
      <mesh material={m.ember} position={[0, FIRE.hearth.h + 0.075, (zb + zf) / 2 + 0.02]} scale={[1, 0.25, 0.6]}><sphereGeometry args={[0.18, 16, 8]} /></mesh>
      {eve ? (
        <NoInk>
          {[[-0.12, 0.012], [0.08, 0.03], [0, 0.05]].map(([x, dz], i) => (
            <mesh key={i} material={m.flames[(fi + i) % 4]} position={[x, FIRE.hearth.h + 0.1 + 0.17, (zb + zf) / 2 + dz]} scale={[0.42 - i * 0.06, 0.36 - i * 0.04, 1]}><planeGeometry args={[1, 1]} /></mesh>
          ))}
        </NoInk>
      ) : null}
      <pointLight position={[0, 0.35, zf + 0.25]} color="#ff9a4a" intensity={(eve ? 2.4 : 0.5) * light * flick} distance={4.5} decay={1.8} />
    </group>
  );
};

// ---------------------------------------------------------------- small mantel things
const Candles: React.FC<{ kind: "taper" | "jar"; tod: Tod; xs: number[] }> = ({ kind, tod, xs }) => {
  const m = useMemo(() => ({ brass: std("#c8a050", 0.28, 0.9), wax: std(kind === "taper" ? "#c8302e" : "#f2ece2", 0.6), jar: new THREE.MeshStandardMaterial({ color: "#f2e7d6", roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false }), flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, 1.2), toneMapped: false }) }), [kind]);
  const y = FIRE.mantel.y, z = Z0 + 0.14, lit = tod === "eve";
  return (
    <group>
      {xs.map((x, i) => kind === "taper" ? (
        <group key={i} position={[FIRE.x + x, y, z]}>
          <mesh material={m.brass} position-y={0.012}><cylinderGeometry args={[0.04, 0.045, 0.024, 18]} /></mesh>
          <mesh material={m.brass} position-y={0.07}><cylinderGeometry args={[0.012, 0.018, 0.1, 10]} /></mesh>
          <mesh material={m.brass} position-y={0.12}><cylinderGeometry args={[0.022, 0.014, 0.016, 12]} /></mesh>
          <mesh material={m.wax} position-y={0.21} castShadow><cylinderGeometry args={[0.011, 0.012, 0.17, 10]} /></mesh>
          {lit ? <NoInk><mesh material={m.flame} position-y={0.31} scale={[1, 2, 1]}><sphereGeometry args={[0.007, 8, 6]} /></mesh></NoInk> : null}
        </group>
      ) : (
        <group key={i} position={[FIRE.x + x, y, z]}>
          <mesh material={m.wax} position-y={0.035}><cylinderGeometry args={[0.04, 0.04, 0.07, 18]} /></mesh>
          <NoInk><mesh material={m.jar} position-y={0.05}><cylinderGeometry args={[0.044, 0.044, 0.1, 18, 1, true]} /></mesh></NoInk>
          {lit ? <NoInk><mesh material={m.flame} position-y={0.082} scale={[1, 1.8, 1]}><sphereGeometry args={[0.006, 8, 6]} /></mesh></NoInk> : null}
        </group>
      ))}
      {lit ? <pointLight position={[FIRE.x + xs[0], y + 0.3, z + 0.2]} color="#ffb060" intensity={0.25} distance={1.5} decay={2} /> : null}
    </group>
  );
};
/** folded Christmas cards standing on the mantel (a tent of two leaves) */
const Cards: React.FC<{ spots: [number, number, number][] }> = ({ spots }) => {
  const mats = useMemo(() => spots.map((_, i) => ({ front: std("#ffffff", 0.8, 0, { map: xmasCard(i + 1), side: THREE.DoubleSide }), back: std("#f4efe4", 0.85, 0, { side: THREE.DoubleSide }) })), [spots]);
  return (
    <group>
      {spots.map(([x, z, ry], i) => (
        <group key={i} position={[FIRE.x + x, FIRE.mantel.y + 0.001, Z0 + z]} rotation-y={ry}>
          <mesh material={mats[i].front} position={[0, 0.06, 0.012]} rotation-x={-0.2}><planeGeometry args={[0.09, 0.12]} /></mesh>
          <mesh material={mats[i].back} position={[0, 0.06, -0.012]} rotation-x={0.2}><planeGeometry args={[0.09, 0.12]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/** fire tools on a stand beside the hearth */
const FireTools: React.FC<{ pos: V3 }> = ({ pos }) => {
  const m = useMemo(() => std("#2a2a2c", 0.4, 0.8), []);
  return (
    <group position={pos}>
      <mesh material={m} position-y={0.01}><cylinderGeometry args={[0.09, 0.1, 0.02, 16]} /></mesh>
      <mesh material={m} position-y={0.34}><cylinderGeometry args={[0.008, 0.008, 0.66, 8]} /></mesh>
      <mesh material={m} position-y={0.62}><torusGeometry args={[0.05, 0.006, 6, 16]} /></mesh>
      {[-0.4, 0.8, 2.0].map((a, i) => <mesh key={i} material={m} position={[Math.cos(a) * 0.05, 0.36, Math.sin(a) * 0.05]} rotation={[Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08]}><cylinderGeometry args={[0.005, 0.005, 0.6, 6]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the whole fireplace wall
export type FireplaceProps = { era: Era6; tod: Tod; f?: number; light?: number; potato?: boolean; cookies?: boolean; stockingsFull?: boolean; lite?: boolean; above?: boolean };
export const Fireplace: React.FC<FireplaceProps> = ({ era, tod, f = 0, light = 1, potato = true, cookies = true, stockingsFull, lite = false, above = true }) => {
  const E = FIRE_ERA[era];
  const surround = useCloth(E.plaster ? "painted_plaster_wall" : "red_brick_03", E.brick, 1, 1, { normalScale: E.plaster ? 0.4 : 1 });
  const geo = useMemo(() => {
    const b = new Build();
    const { w, d, open } = FIRE, x0 = FIRE.x - w / 2, x1 = FIRE.x + w / 2, ox0 = FIRE.x - open.w / 2, ox1 = FIRE.x + open.w / 2;
    const top = E.full ? ROOM.h : FIRE.mantel.y - FIRE.mantel.t, oy = FIRE.hearth.h + open.h, zc = Z0 + d / 2;
    b.box("brick", ox0 - x0, top, d, [(x0 + ox0) / 2, top / 2, zc], [0, 0, 0], 1);
    b.box("brick", x1 - ox1, top, d, [(ox1 + x1) / 2, top / 2, zc], [0, 0, 0], 1);
    b.box("brick", open.w, top - oy, d, [FIRE.x, (oy + top) / 2, zc], [0, 0, 0], 1);
    // hearth slab
    b.box("hearth", FIRE.hearth.w, FIRE.hearth.h, FIRE.hearth.d + d, [FIRE.x, FIRE.hearth.h / 2, Z0 + (FIRE.hearth.d + d) / 2], [0, 0, 0], 1);
    // mantel: shelf + (not for the beam) a frieze board + two side legs
    const my = FIRE.mantel.y, mt = FIRE.mantel.t, md = FIRE.mantel.d, mw = FIRE.mantel.w;
    if (E.beam) b.box("mantel", mw + 0.1, 0.16, md, [FIRE.x, my - 0.08, Z0 + md / 2], [0, 0, 0], 1);
    else {
      b.box("mantel", mw, mt, md, [FIRE.x, my - mt / 2, Z0 + md / 2], [0, 0, 0], 1);
      b.box("mantel", mw - 0.08, 0.05, 0.035, [FIRE.x, my - mt - 0.025, Z0 + md - 0.02], [0, 0, 0], 1);
      if (!E.full) for (const s of [-1, 1]) b.box("mantel", 0.12, my - mt - FIRE.hearth.h, 0.03, [FIRE.x + s * (w / 2 - 0.02), FIRE.hearth.h + (my - mt - FIRE.hearth.h) / 2, Z0 + d + 0.015], [0, 0, 0], 1);
    }
    return b.done();
  }, [E]);
  const m = useMemo(() => ({ mantel: std(E.beam ? "#b48656" : E.mantel, E.beam ? 0.8 : 0.45, 0, E.beam ? { map: oakGrain() } : {}), hearth: std(era === "e26" ? "#6a6a68" : era === "e15" ? "#3a3a3c" : "#8a5a48", 0.7) }), [E, era]);
  if (!surround) return null;
  const mats: Record<string, THREE.Material> = { brick: surround, ...m };
  const M = LIVING_MARKS;
  return (
    <group>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={k === "mantel"} receiveShadow />)}
      <Fire era={era} tod={tod} f={f} light={lite ? 0 : light} />
      <Stockings era={era} full={stockingsFull ?? tod === "morning"} />
      <MantelGarland era={era} />
      {E.candles !== "none" ? <Candles kind={E.candles} tod={tod} xs={[-0.86, 0.86]} /> : null}
      <Cards spots={[[0.36, 0.1, -0.2], [0.5, 0.12, 0.25], [0.66, 0.08, -0.1], [-0.68, 0.1, 0.15]]} />
      {cookies ? <MilkCookies pos={[M.cookies[0], M.cookies[1] + 0.001, M.cookies[2]]} /> : null}
      {potato ? <PotatoFace pos={M.potato} rotY={0.12} /> : null}
      {!above ? null : E.above === "picture"
        ? <Frame pos={[FIRE.x, 1.78, Z0 + (E.full ? FIRE.d : 0) + 0.003]} w={0.72} h={0.54} map={mantelPicture(era)} frame={era === "e62" ? "#c8a050" : "#5a3a22"} mat={0.04} />
        : <Wreath pos={[FIRE.x, 1.8, Z0 + 0.01]} r={0.27} bow={era === "e26" ? "#a8463a" : "#b82a2a"} />}
      {above && (era === "e62" || era === "e98") ? <Wreath pos={[FIRE.x, 1.78, Z0 + (E.full ? FIRE.d : 0) + 0.04]} r={0.13} /> : null}
      <FireTools pos={[FIRE.x + FIRE.w / 2 + 0.14, 0, Z0 + 0.22]} />
    </group>
  );
};

/** the hook's close-up treats (own layout around a big potato): a glass of milk on its left, a cookie plate on its right.
 *  pos = the shelf point under the potato; milkX / plateX are offsets along x, both on the shelf top */
export const MantelTreats: React.FC<{ pos: V3; milkX?: number; plateX?: number; plateZ?: number; milkZ?: number }> = ({ pos, milkX = -0.18, plateX = 0.185, plateZ = 0.012, milkZ = -0.05 }) => {
  const m = useMemo(() => ({ glass: new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }), milk: std("#fbfaf4", 0.5), plate: std("#f6f3ea", 0.25), cookie: std("#c48a4a", 0.9), chip: std("#3a2418", 0.8) }), []);
  return (
    <group position={pos}>
      <group position={[milkX, 0.003, milkZ]}>
        <mesh material={m.milk} position-y={0.05} castShadow><cylinderGeometry args={[0.028, 0.025, 0.1, 24]} /></mesh>
        <NoInk><mesh material={m.glass} position-y={0.062}><cylinderGeometry args={[0.032, 0.028, 0.124, 24, 1, true]} /></mesh></NoInk>
      </group>
      <group position={[plateX, 0.003, plateZ]}>
        <mesh material={m.plate} position-y={0.006} receiveShadow castShadow><cylinderGeometry args={[0.068, 0.056, 0.012, 32]} /></mesh>
        {[[-0.02, -0.012], [0.022, 0.006], [-0.004, 0.018]].map(([x, z], i) => (
          <group key={i} position={[x, 0.017 + i * 0.009, z]} rotation={[0.05 * (i - 1), i * 1.3, 0.04 * i]}>
            <mesh material={m.cookie} castShadow><cylinderGeometry args={[0.03, 0.028, 0.008, 20]} /></mesh>
            {[0, 1, 2, 3].map((k) => <mesh key={k} material={m.chip} position={[Math.cos(k * 1.7) * 0.015, 0.0045, Math.sin(k * 1.7) * 0.015]}><sphereGeometry args={[0.0038, 6, 4]} /></mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
};
