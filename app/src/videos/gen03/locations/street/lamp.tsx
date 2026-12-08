// THE STREETLIGHT of video 03 (one lamp at the hero curb, fixture per era) + the other lamps down the street:
//   e62 "inc"     incandescent bulb under a round enamel shade on a gooseneck arm, wooden pole
//   e84 / e02     "sodium" orange low-pressure sodium cobra-head on a davit arm, galvanised pole
//   e17           the hero lamp is still sodium, the next lamp down the street is already white LED
//   e26 "led"     flat LED head, white
// Emissive source + a real SpotLight pool on the ground (+ an air halo at dusk). Turn-on: lampAt(era, f, onFrame)
// gives the warm-up progress 0..1 (1962 flickers then holds, sodium glows dull red and warms to orange in ~1.5 s,
// LED snaps on). Local frame of a lamp: pole foot at the origin, arm toward +z (the road).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Era } from "../../timeline";
import { Halo, glow, paint, std, tube, lathe, V3, NoInk } from "./kit";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type LampType = "inc" | "sodium" | "led";
export const lampTypeOf = (era: Era): LampType => (era === "e62" ? "inc" : era === "e26" ? "led" : "sodium");

/** head geometry anchors (pole-local): the emitter centre, the top of the head (pigeon) */
export const LAMP_HEAD: Record<LampType, { emit: V3; top: V3 }> = {
  inc: { emit: [0, 7.33, 1.78], top: [0, 7.56, 1.78] },
  sodium: { emit: [0, 8.36, 2.62], top: [0, 8.56, 2.52] },
  led: { emit: [0, 8.4, 2.6], top: [0, 8.48, 2.55] },
};
/** world point on top of the lamp head (where the pigeon card stands) for a lamp at `base` with its arm toward `dir` (+1 = +z) */
export const lampTop = (type: LampType, base: V3, dir: 1 | -1 = 1): V3 => { const t = LAMP_HEAD[type].top; return [base[0] + t[0], base[1] + t[1], base[2] + dir * t[2]]; };
export const lampEmit = (type: LampType, base: V3, dir: 1 | -1 = 1): V3 => { const t = LAMP_HEAD[type].emit; return [base[0] + t[0], base[1] + t[1], base[2] + dir * t[2]]; };

/** warm-up progress 0..1 of a lamp switched on at onFrame (feed it to <Street lamp={...}/> or <StreetLamp on/>) */
export function lampAt(era: Era, f: number, onFrame: number): number {
  const t = f - onFrame;
  if (t < 0) return 0;
  const type = lampTypeOf(era);
  if (type === "inc") { const seq = [0.9, 0.1, 0, 0.85, 1, 0.25, 0, 0.7, 1, 1, 0.8, 1]; return t < seq.length ? seq[Math.floor(t)] : 1; }
  if (type === "led") { const seq = [0.35, 0.8, 0.95]; return t < seq.length ? seq[Math.floor(t)] : 1; }
  // low-pressure sodium: strike (a dull red glow) then warms to full orange over ~45 frames
  const u = Math.min(1, t / 45);
  return 0.06 + 0.94 * u * u * (3 - 2 * u);
}

const C = { incOn: new THREE.Color("#ffc68a"), sodRed: new THREE.Color("#ff2a10"), sodOn: new THREE.Color("#ff8a1c"), led: new THREE.Color("#eef3ff") };
/** light colour + strength for a type at progress p (sodium shifts from dull red to orange while it warms) */
export function lampLight(type: LampType, p: number): { color: THREE.Color; k: number } {
  if (p <= 0) return { color: C.incOn.clone(), k: 0 };
  if (type === "inc") return { color: C.incOn.clone(), k: p };
  if (type === "led") return { color: C.led.clone(), k: p };
  const s = Math.min(1, Math.max(0, (p - 0.08) / 0.85));
  return { color: C.sodRed.clone().lerp(C.sodOn, s * s * (3 - 2 * s)), k: 0.12 + 0.88 * p * p };
}

// ---------------------------------------------------------------- geometry per type (pole-local)
type Parts = Record<string, THREE.BufferGeometry>;
const parts = new Map<LampType, Parts>();
function lampParts(type: LampType): Parts {
  const hit = parts.get(type);
  if (hit) return hit;
  const g: Parts = {};
  const merge = (list: THREE.BufferGeometry[]) => {
    const ok = list.map((x) => { const n = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(n.attributes)) if (!["position", "normal"].includes(k)) n.deleteAttribute(k); return n; });
    return ok.length === 1 ? ok[0] : mergeAll(ok);
  };
  if (type === "inc") {
    g.pole = merge([new THREE.CylinderGeometry(0.1, 0.14, 8.6, 10).translate(0, 4.3 - 0.6, 0), new THREE.CylinderGeometry(0.115, 0.115, 0.06, 10).translate(0, 7.95, 0)]);
    g.arm = merge([tube([[0, 6.55, 0.08], [0, 7.25, 0.35], [0, 7.62, 0.95], [0, 7.62, 1.5], [0, 7.5, 1.78]], 0.028, 24, 6), tube([[0, 6.2, 0.1], [0, 6.75, 0.6], [0, 7.4, 0.95]], 0.016, 12, 5), new THREE.BoxGeometry(0.06, 0.45, 0.06).translate(0, 6.5, 0.12)]);
    const shadeOut = lathe(([[0.03, 0.12], [0.07, 0.105], [0.15, 0.06], [0.24, -0.005], [0.31, -0.07], [0.33, -0.085]] as [number, number][]).reverse(), 28);
    const shadeIn = lathe(([[0.32, -0.08], [0.24, -0.012], [0.15, 0.05], [0.07, 0.095], [0.03, 0.11]] as [number, number][]).reverse(), 28);
    g.shade = merge([shadeOut.translate(0, 7.43, 1.78), new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10).translate(0, 7.55, 1.78)]);
    g.shadeIn = merge([shadeIn.translate(0, 7.43, 1.78)]);
    g.bulb = merge([new THREE.SphereGeometry(0.075, 14, 10).scale(1, 1.25, 1).translate(0, 7.31, 1.78), new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10).translate(0, 7.43, 1.78)]);
  } else {
    g.pole = merge([new THREE.CylinderGeometry(0.075, 0.13, 8.3, 12).translate(0, 4.15, 0), new THREE.CylinderGeometry(0.2, 0.22, 0.5, 12).translate(0, 0.25, 0), new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12).translate(0, 8.3, 0)]);
    g.arm = merge([tube([[0, 7.6, 0.05], [0, 8.2, 0.12], [0, 8.42, 0.55], [0, 8.46, 1.4], [0, 8.44, 2.15]], 0.045, 24, 8)]);
    if (type === "sodium") {
      // cobra head: a lofted teardrop housing tilted up a little, a drop-glass refractor underneath
      const shell = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      shell.scale(0.2, 0.17, 0.48);
      shell.translate(0, 8.4, 2.6);
      const neck = new THREE.CylinderGeometry(0.06, 0.07, 0.3, 10).rotateX(Math.PI / 2).translate(0, 8.44, 2.2);
      g.head = merge([shell, neck, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 20).scale(1, 1, 2.35).translate(0, 8.4, 2.6)]);
      const bowl = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      bowl.scale(0.17, 0.12, 0.38);
      g.glass = merge([bowl.translate(0, 8.38, 2.62)]);
    } else {
      g.head = merge([new THREE.BoxGeometry(0.34, 0.07, 0.68).translate(0, 8.44, 2.6), new THREE.BoxGeometry(0.3, 0.03, 0.62).translate(0, 8.49, 2.6), new THREE.CylinderGeometry(0.05, 0.05, 0.24, 10).rotateX(Math.PI / 2).translate(0, 8.44, 2.2)]);
      g.glass = merge([new THREE.BoxGeometry(0.28, 0.012, 0.54).translate(0, 8.4, 2.62)]);
    }
  }
  parts.set(type, g);
  return g;
}
const mergeAll = (l: THREE.BufferGeometry[]) => mergeGeometries(l, false)!;

const MAT = {
  wood: paint("#4c3d31", 0.95),
  galv: std("#9ca2a6", 0.45, 0.75),
  dark: std("#4b5055", 0.5, 0.6),
  enamelOut: paint("#365646", 0.35),
  enamelIn: paint("#f1eee4", 0.3),
  arm: std("#3a3d40", 0.5, 0.6),
};

export type StreetLampProps = {
  type: LampType; base: V3; dir?: 1 | -1;
  on: number;               // warm-up progress 0..1 (lampAt)
  dusk?: number;            // 0 = sunset (small halo, gentle pool) .. 1 = dusk / night
  light?: boolean;          // a real SpotLight pool (default true)
  shadows?: boolean;        // the pool casts shadows (hero lamp)
  intensity?: number;       // pool strength multiplier
};
export const StreetLamp: React.FC<StreetLampProps> = ({ type, base, dir = 1, on, dusk = 1, light = true, shadows = false, intensity = 1 }) => {
  const g = lampParts(type);
  const { color, k } = lampLight(type, on);
  const mats = useMemo(() => ({
    glass: glow(type === "led" ? "#f4f7ff" : type === "inc" ? "#ffd9a0" : "#ff9a40", 1, { roughness: 0.3 }),
  }), [type]);
  const em = mats.glass as THREE.MeshStandardMaterial;
  em.emissive.copy(color); em.emissiveIntensity = 0.04 + k * (type === "inc" ? 5 : type === "sodium" ? 4.2 : 7);
  const spot = useMemo(() => {
    const s = new THREE.SpotLight();
    s.decay = 2; s.distance = 0;
    s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03;
    s.shadow.camera.near = 0.5; s.shadow.camera.far = 30;
    return s;
  }, []);
  const H = LAMP_HEAD[type], emit: V3 = [H.emit[0], H.emit[1] - 0.12, H.emit[2]];
  const cdMax = type === "inc" ? 260 : type === "sodium" ? 520 : 700;
  spot.color.copy(color); spot.intensity = k * cdMax * intensity;
  spot.angle = type === "led" ? 1.02 : 1.12; spot.penumbra = type === "led" ? 0.55 : 0.85;
  spot.castShadow = shadows;   // fixed per shot: switching shadows / mounting lights mid-shot would recompile shaders
  spot.position.set(...emit);
  spot.target.position.set(emit[0], 0, emit[2] + 0.4);
  const headMat = type === "inc" ? MAT.enamelOut : type === "sodium" ? MAT.galv : MAT.dark;
  return (
    <group position={base} rotation-y={dir > 0 ? 0 : Math.PI}>
      <mesh geometry={g.pole} material={type === "inc" ? MAT.wood : MAT.galv} castShadow receiveShadow />
      <mesh geometry={g.arm} material={type === "inc" ? MAT.arm : MAT.galv} castShadow />
      {g.shade ? <mesh geometry={g.shade} material={MAT.enamelOut} castShadow /> : null}
      {g.shadeIn ? <mesh geometry={g.shadeIn} material={MAT.enamelIn} /> : null}
      {g.head ? <mesh geometry={g.head} material={headMat} castShadow /> : null}
      {g.bulb ? <mesh geometry={g.bulb} material={mats.glass} /> : null}
      {g.glass ? <mesh geometry={g.glass} material={mats.glass} /> : null}
      {light ? <><primitive object={spot} dispose={null} /><primitive object={spot.target} dispose={null} /></> : null}
      <NoInk><Halo pos={[H.emit[0], H.emit[1] - 0.1, H.emit[2]]} size={type === "inc" ? 1.4 : 2.0} color={"#" + color.getHexString()} k={k * (0.18 + 0.5 * dusk)} /></NoInk>
    </group>
  );
};
