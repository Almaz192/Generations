// Video 06: the era TV in the back-left corner of the living room (agent A), built in code, no logos.
//   1962 a wooden console on tapered legs (B&W round-cornered tube, cloth speaker grille, two knobs, rabbit ears)
//   1981 a wood-grain floor console (colour tube, side grilles, dial strip, a doily + a plant on top)
//   1998 a grey CRT on an oak entertainment stand with a VCR (video 03's TVStand)
//   2015 a flat LED TV on a centre stand on a walnut media console
//   2026 a big thin flat TV on feet on a low oak console + a soundbar
// The screen: `screen` = a THREE.Texture (drawn picture, 4:3 or 16:9 content in a square POT texture, cropped to the
// glass aspect) OR a React node rendered in the glass's local frame (origin = glass centre, +z out of the glass, x
// right, metres; size TVS[era].sw x sh); `null` = off. Without `screen`, 2015 / 2026 show a yule log, older sets are
// off. The TV light (`glow` colour) is a visible source: the glass.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NoInk } from "../../../gen01/locations/house/kit";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { TVStand } from "../../../gen03/locations/rooms/crt";
import type { Era6 } from "../../eras";
import { TVS, TV_GLASS_Z } from "./layout";
import { yuleFrame } from "./draw";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const VERT = /* glsl */ `
varying vec2 vUv; uniform float uBulge;
void main() { vUv = uv; vec3 p = position; vec2 q = uv * 2.0 - 1.0; p.z += uBulge * (1.0 - 0.5 * dot(q, q));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const FRAG = /* glsl */ `
uniform sampler2D map; uniform float uGain; uniform float uOn; uniform float uLines; uniform float uBW; uniform float uVis; uniform float uBarrel; uniform float uRound;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  vec2 uv = 0.5 + c * (1.0 + uBarrel * dot(c, c));
  vec2 tuv = vec2(uv.x, 0.5 + (uv.y - 0.5) * uVis);
  vec3 col = texture2D(map, clamp(tuv, 0.0, 1.0)).rgb;
  if (uBW > 0.5) { float l = dot(col, vec3(0.299, 0.587, 0.114)); col = vec3(l) * vec3(0.96, 1.0, 1.04); }
  float line = 1.0 - uLines * pow(sin(uv.y * 3.14159 * 150.0), 2.0);
  float vig = 1.0 - (uRound > 0.5 ? 0.6 : 0.15) * pow(length(c * vec2(1.0, 1.2)) * 1.3, 3.0);
  // round-cornered tube mask (1962 / 1981 / 1998)
  vec2 d = max(abs(c) - vec2(0.5 - 0.09 * uRound), 0.0);
  float edge = 1.0 - smoothstep(0.075 * uRound - 0.012, 0.075 * uRound + 0.004, length(d));
  vec3 off = vec3(0.03, 0.033, 0.036) + 0.04 * (1.0 - length(c) * 1.4) * uRound;
  gl_FragColor = vec4(mix(off, col * line * vig * uGain, uOn * edge), 1.0);
}`;

export type TvScreenArg = THREE.Texture | React.ReactNode | null | undefined;
/** the glass of a set: a shader quad (bulged for tubes) showing `tex`, or off */
const Glass: React.FC<{ era: Era6; tex: THREE.Texture | null; gain?: number }> = ({ era, tex, gain }) => {
  const T = TVS[era], tube = era === "e62" || era === "e81" || era === "e98";
  const geo = useMemo(() => new THREE.PlaneGeometry(T.sw, T.sh, 24, 18), [T.sw, T.sh]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { map: { value: null }, uGain: { value: 1.4 }, uOn: { value: 1 }, uLines: { value: tube ? 0.09 : 0 }, uBW: { value: era === "e62" ? 1 : 0 }, uVis: { value: 1 }, uBulge: { value: tube ? 0.02 : 0 }, uBarrel: { value: tube ? 0.07 : 0 }, uRound: { value: tube ? 1 : 0 } },
  }), [era, tube]);
  mat.uniforms.map.value = tex; mat.uniforms.uOn.value = tex ? 1 : 0;
  mat.uniforms.uVis.value = T.sh / T.sw; mat.uniforms.uGain.value = gain ?? (tube ? 1.45 : 1.25);
  return <NoInk><mesh geometry={geo} material={mat} position={[0, T.screenY, TV_GLASS_Z[era]]} /></NoInk>;
};

// ---------------------------------------------------------------- sets
const Console62: React.FC = () => {
  const wood = useCloth("dark_wood", "#8a5a34", 1, 1);
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.98, 0.8, 0.46, 3, 0.02), leg: new THREE.CylinderGeometry(0.018, 0.01, 0.17, 10), mask: new RoundedBoxGeometry(0.6, 0.47, 0.02, 3, 0.03) }), []);
  const m = useMemo(() => ({ leg: std("#3a2616", 0.5), brass: std("#c8a050", 0.3, 0.9), cloth: std("#c8b89a", 0.95), knob: std("#2a2420", 0.35), mask: std("#d8c8a8", 0.4), ant: std("#c0c4c8", 0.25, 0.9), dark: std("#141416", 0.5) }), []);
  if (!wood) return null;
  const T = TVS.e62;
  return (
    <group>
      <mesh geometry={g.body} material={wood} position={[0, 0.16 + 0.4, 0]} castShadow receiveShadow />
      {[[-0.43, -0.17], [0.43, -0.17], [-0.43, 0.17], [0.43, 0.17]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={m.leg} position={[x, 0.085, z]} rotation={[z > 0 ? 0.12 : -0.12, 0, x > 0 ? -0.12 : 0.12]} castShadow />)}
      {/* screen mask (cream) round the tube, the speaker cloth below, brass trim, two knobs right */}
      <mesh geometry={g.mask} material={m.mask} position={[0, T.screenY, 0.226]} />
      <mesh material={m.dark} position={[0, T.screenY, 0.238]}><planeGeometry args={[T.sw + 0.02, T.sh + 0.02]} /></mesh>
      <mesh material={m.cloth} position={[0, 0.33, 0.234]}><boxGeometry args={[0.8, 0.2, 0.01]} /></mesh>
      <mesh material={m.brass} position={[0, 0.445, 0.236]}><boxGeometry args={[0.86, 0.012, 0.012]} /></mesh>
      {[0.66, 0.84].map((y) => <mesh key={y} material={m.knob} position={[0.36, y - 0.04, 0.245]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.032, 0.035, 0.03, 18]} /></mesh>)}
      {/* rabbit ears */}
      <group position={[0.1, 0.96, -0.05]}>
        <mesh material={m.dark} position-y={0.02}><sphereGeometry args={[0.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.ant} position={[s * 0.13, 0.27, -0.02]} rotation={[-0.1, 0, -s * 0.5]}><cylinderGeometry args={[0.003, 0.004, 0.56, 6]} /></mesh>)}
      </group>
    </group>
  );
};
const Console81: React.FC = () => {
  const wood = useCloth("dark_wood", "#6a4426", 1.2, 1);
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(1.0, 0.78, 0.5, 2, 0.012), bez: new RoundedBoxGeometry(0.62, 0.5, 0.02, 3, 0.02) }), []);
  const m = useMemo(() => ({ grille: std("#3a2a1e", 0.95), bez: std("#2a2420", 0.4), silver: std("#b8bcc2", 0.3, 0.8), knob: std("#1e1c1a", 0.3), doily: std("#f4f0e6", 1, 0, { side: THREE.DoubleSide }), pot: std("#a8643a", 0.7), leaf: std("#3f6a3a", 0.7), plinth: std("#2a1c12", 0.6) }), []);
  if (!wood) return null;
  const T = TVS.e81;
  return (
    <group>
      <mesh material={m.plinth} position={[0, 0.03, 0]}><boxGeometry args={[0.96, 0.06, 0.46]} /></mesh>
      <mesh geometry={g.body} material={wood} position={[0, 0.06 + 0.39, 0]} castShadow receiveShadow />
      <mesh geometry={g.bez} material={m.bez} position={[0, T.screenY, 0.246]} />
      {/* side grille + dial strip on the right */}
      <mesh material={m.grille} position={[0.405, 0.3, 0.252]}><boxGeometry args={[0.15, 0.34, 0.01]} /></mesh>
      <mesh material={m.silver} position={[0.405, 0.62, 0.253]}><boxGeometry args={[0.15, 0.18, 0.01]} /></mesh>
      {[0.66, 0.58].map((y, i) => <mesh key={i} material={m.knob} position={[0.405, y, 0.268]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.03, 0.032, 0.03, 16]} /></mesh>)}
      {/* a doily, a spider plant on top */}
      <mesh material={m.doily} position={[0.18, 0.846, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.16, 24]} /></mesh>
      <mesh material={m.pot} position={[0.18, 0.9, 0]} castShadow><cylinderGeometry args={[0.07, 0.055, 0.11, 16]} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={m.leaf} position={[0.18 + Math.cos(i * 0.7) * 0.06, 0.99, Math.sin(i * 0.7) * 0.05]} rotation={[Math.sin(i * 0.7) * 0.9, 0, -Math.cos(i * 0.7) * 0.9]} castShadow><boxGeometry args={[0.012, 0.22, 0.004]} /></mesh>)}
    </group>
  );
};
const Crt98: React.FC<{ lf: number }> = ({ lf }) => {
  const g = useMemo(() => {
    const back = new THREE.CylinderGeometry(0.25, 0.42, 0.4, 4, 1, false, Math.PI / 4); back.rotateX(-Math.PI / 2); back.scale(1.06, 0.9, 1);
    return { bez: new RoundedBoxGeometry(0.74, 0.62, 0.14, 4, 0.035), back, rec: new RoundedBoxGeometry(0.61, 0.47, 0.02, 3, 0.02) };
  }, []);
  const m = useMemo(() => ({ body: std("#8e9094", 0.4, 0.05), back: std("#7a7c80", 0.5), rec: std("#1a1a1c", 0.4), btn: std("#4a4c50", 0.4) }), []);
  const T = TVS.e98, y0 = T.standTop;
  return (
    <group>
      {/* video 03's oak stand faces -z: turn it to the room */}
      <TVStand pos={[0, 0, 0]} rotY={Math.PI} lf={lf} />
      <group position={[0, y0 + 0.33, 0]}>
        <mesh geometry={g.bez} material={m.body} position={[0, 0, 0.18]} castShadow receiveShadow />
        <mesh geometry={g.back} material={m.back} position={[0, 0.01, -0.12]} castShadow receiveShadow />
        <mesh geometry={g.rec} material={m.rec} position={[0, T.screenY - y0 - 0.33, 0.246]} />
        {[0, 1, 2].map((k) => <mesh key={k} material={m.btn} position={[0.22 + k * 0.035, -0.255, 0.252]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.009, 0.009, 0.01, 12]} /></mesh>)}
      </group>
      <mesh material={m.back} position={[0, y0 + 0.008, 0.02]}><boxGeometry args={[0.5, 0.016, 0.34]} /></mesh>
    </group>
  );
};
const Flat: React.FC<{ era: "e15" | "e26" }> = ({ era }) => {
  const T = TVS[era], big = era === "e26";
  const wood = useCloth("dark_wood", big ? "#c8965e" : "#5a3a26", 1.4, 0.6);
  const m = useMemo(() => ({ bez: std("#0e0e10", 0.35, 0.2), stand: std("#1c1c1e", 0.3, 0.6), bar: std("#1a1a1c", 0.6), leg: std("#1c1b1a", 0.4, 0.6), basket: std("#c8a878", 0.9), book: std("#3a5a6a", 0.8) }), []);
  if (!wood) return null;
  const cw = big ? 1.6 : 1.5, ch = T.standTop, cd = 0.4;
  return (
    <group>
      {/* console */}
      <mesh material={wood} position={[0, big ? ch / 2 + 0.06 : ch / 2, -0.02]} castShadow receiveShadow><boxGeometry args={[cw, big ? ch - 0.12 : ch, cd]} /></mesh>
      {big ? [-1, 1].map((s) => <mesh key={s} material={m.leg} position={[s * (cw / 2 - 0.08), 0.03, -0.02]}><boxGeometry args={[0.03, 0.06, cd - 0.06]} /></mesh>) : null}
      {[-1, 0, 1].map((k) => <mesh key={k} material={m.bar} position={[k * cw / 3, (big ? ch / 2 + 0.06 : ch / 2), cd / 2 - 0.016]}><boxGeometry args={[0.005, (big ? ch - 0.12 : ch) - 0.06, 0.004]} /></mesh>)}
      {/* TV: thin panel + stand */}
      <mesh material={m.bez} position={[0, T.screenY, 0.004]} castShadow><boxGeometry args={[T.sw + 0.03, T.sh + 0.03, big ? 0.03 : 0.05]} /></mesh>
      <mesh material={m.stand} position={[0, ch + 0.05, 0.0]}><boxGeometry args={[big ? 0.5 : 0.28, 0.012, 0.2]} /></mesh>
      <mesh material={m.stand} position={[0, ch + (T.screenY - T.sh / 2 - ch) / 2, -0.02]}><boxGeometry args={[0.06, T.screenY - T.sh / 2 - ch, 0.03]} /></mesh>
      {big ? <mesh material={m.bar} position={[0, ch + 0.035, 0.1]}><boxGeometry args={[0.9, 0.06, 0.09]} /></mesh> : null}
      {/* a basket of throws + books inside the console look */}
      <mesh material={m.basket} position={[cw / 2 - 0.25, ch + 0.1, -0.02]} castShadow><cylinderGeometry args={[0.13, 0.11, 0.2, 20]} /></mesh>
      <mesh material={m.book} position={[-cw / 2 + 0.25, ch + 0.03, 0]} rotation-y={0.2} castShadow><boxGeometry args={[0.26, 0.06, 0.2]} /></mesh>
    </group>
  );
};

export type EraTVProps = { era: Era6; f?: number; screen?: TvScreenArg; glow?: string; light?: number; gain?: number };
export const EraTV: React.FC<EraTVProps> = ({ era, f = 0, screen, glow, light = 1, gain }) => {
  const T = TVS[era];
  const isTex = screen instanceof THREE.Texture;
  const def = screen === undefined && (era === "e15" || era === "e26") ? yuleFrame(Math.floor(f / 5)) : null;
  const tex = isTex ? (screen as THREE.Texture) : def;
  const node = !isTex && screen !== undefined && screen !== null ? screen as React.ReactNode : null;
  const on = !!tex || !!node;
  const col = glow ?? (era === "e62" ? "#cfd8ea" : def ? "#ff9a4a" : "#c8d4ff");
  return (
    <group position={T.pos} rotation-y={T.rotY}>
      {era === "e62" ? <Console62 /> : era === "e81" ? <Console81 /> : era === "e98" ? <Crt98 lf={f} /> : <Flat era={era} />}
      <Glass era={era} tex={tex} gain={gain} />
      {node ? <group position={[0, T.screenY, TV_GLASS_Z[era] + 0.003]}>{node}</group> : null}
      {on && light > 0 ? (
        <>
          <pointLight position={[0, T.screenY, TV_GLASS_Z[era] + 0.45]} color={col} intensity={(era === "e15" || era === "e26" ? 1.6 : 1.1) * light} distance={0} decay={1.9} />
          <pointLight position={[0, T.screenY + 0.2, TV_GLASS_Z[era] + 1.2]} color={col} intensity={0.5 * light} distance={0} decay={1.6} />
        </>
      ) : null}
    </group>
  );
};
