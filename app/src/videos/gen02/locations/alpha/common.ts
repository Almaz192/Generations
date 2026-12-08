// Gen Alpha world (video 02, "9 PM"): shared helpers for the set pieces. Re-exports the video-01 Blockworld kit and brush
// painter (imported, never edited) plus a few materials every piece needs: an untoned screen material (canvas pixels land
// on screen as drawn, gain > ~1.6 blooms), HDR glow sprites and the NOINK layer object.
import * as THREE from "three";
import { NOINK } from "../../../../engine/ink";
import { UNTONE_GLSL } from "../../../../engine/tone";

export { BR, paintTex, DISPLAY, HAND } from "../../../gen01/paint";
export { vox, mat, Pool, liveMesh, Xf, HIDDEN, hash, rng, clamp01, lerp, smooth, easeOut, ATLAS, noise2 } from "../../../gen01/locations/blockworld/kit";
export type { V3, Atlas } from "../../../gen01/locations/blockworld/kit";
export * as TX from "../../../gen01/locations/blockworld/textures";

/** `layers={NOINK_L}` puts a JSX mesh on NOINK from creation (never in an effect) */
export const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);

const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = vec4( position, 1.0 );
  #ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map; uniform float uGain; uniform float uOpacity; uniform vec3 uTint; varying vec2 vUv;
${UNTONE_GLSL}
void main() {
  vec4 tx = texture2D( map, vUv );
  float a = tx.a * uOpacity;
  if ( a < 0.02 ) discard;
  gl_FragColor = vec4( untoneNeutral( tx.rgb ) * uGain * uTint, a );
  #include <fog_fragment>
}`;
/** a screen / billboard surface showing `map` as drawn (untoned), times gain (1 = exact colours; 1.6-3 = glowing) */
export function screenMat(map: THREE.Texture | null, gain = 1, o: { transparent?: boolean; fog?: boolean; side?: THREE.Side; depthWrite?: boolean } = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: o.transparent ?? false, fog: o.fog ?? false, side: o.side ?? THREE.FrontSide,
    depthWrite: o.depthWrite ?? true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uGain: { value: gain }, uOpacity: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) } }]),
  });
  m.uniforms.map.value = map;
  return m;
}
/** additive glow material for sprites / light cubes (colour is HDR: components > 1 bloom) */
export const glowMat = (map: THREE.Texture | null, r: number, g: number, b: number, o: { fog?: boolean } = {}) =>
  new THREE.MeshBasicMaterial({ map, color: new THREE.Color(r, g, b), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: o.fog ?? false });

/** 0..1 ramp of t over [a, b] */
export const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / Math.max(1e-6, b - a)));
/** overshoot ease (pop-ins) */
export const backOut = (u: number, s = 2.2) => { const x = Math.min(1, Math.max(0, u)) - 1; return 1 + x * x * ((s + 1) * x + s); };
/** damped wobble after an impact at u = 0 (0 before) */
export const wob = (u: number, freq = 1.6, decay = 1.3) => (u > 0 ? Math.sin(u * Math.PI * freq) * Math.exp(-u * decay) : 0);

/** POSES of the inkcolor style (to check for poses another agent may add later) */
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
const POSES = (STYLE_MOD as unknown as { POSES: Record<string, string[]> }).POSES;
export const hasPose = (gen: string, pose: string) => !!POSES[gen]?.includes(pose);
/** the "six seven" gesture for Alpha: podium67a / podium67b alternating every `every` frames from `from` when the style
 *  has them, else "cheer"; before `from` -> `before` */
export function pose67(t: number, from = 0, every = 4, before = "default") {
  if (t < from) return before;
  if (!hasPose("alpha", "podium67a") || !hasPose("alpha", "podium67b")) return "cheer";
  return Math.floor((t - from) / every) % 2 ? "podium67b" : "podium67a";
}
/** keyed pose list for <Card pose> covering [from, to) (frames are the caller's frame base) */
export function pose67Keys(from: number, to: number, every = 4, before = "default"): [number, string][] {
  const out: [number, string][] = [[Math.min(0, from - 1), before]];
  for (let f = from; f < to; f += every) out.push([f, pose67(f, from, every, before)]);
  return out;
}
