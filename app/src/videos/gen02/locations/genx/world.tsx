// Gen X's America (video 02, 11 AM, 1980s): the shared daylight world look of the Gen X act. Shots use look "vhs80s"
// (grade + VHS tape pass); the light is warm late-morning sun from high up, the sky is an 80s postcard: saturated
// cyan-blue zenith melting into a pink haze at the horizon, a few brush-painted cumulus clouds, pastel mesas far away.
//   GX_SUN / GX_RIG    sun direction + <LookRig {...GX_RIG} target=… /> preset (override per location)
//   GX_LOOK            look / bloom to put on a shot
//   <GxSky/>           gradient dome (follows the camera) + <GxClouds/> + optional <GxMesas/> horizon band
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { untone } from "../../../../engine/tone";
import { UNTONE_GLSL } from "../../../../engine/tone";
import type { LookName } from "../../../../engine/looks";
import { WhSky, SkySpec } from "../wh/sky";
import { BR, paintTex, NOINK_L, rng, V3, Pt } from "../wh/kit";

const nrm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
/** world direction toward the 11 AM sun: high (~50 deg), from +z / +x (in front of the usual cameras, slightly right) */
export const GX_SUN: V3 = nrm([0.42, 0.95, 0.55]);
/** light rig: warm high sun, cool-blue sky fill, warm ground bounce, light pink haze far away */
export const GX_RIG = {
  sunWorld: GX_SUN, keyColor: "#ffe2c0", keyI: 3.1, sky: "#9fd0ff", ground: "#d2a37e", fillI: 1.2,
  bg: "#6fb8ee", fog: ["#f3c6d4", 160, 1100] as [string, number, number], envI: 0.8,
};
export const GX_LOOK: { look: LookName; bloom: number } = { look: "vhs80s", bloom: 0.55 };
export const GX_SKY: SkySpec = { top: "#1c6fd0", mid: "#6fc0f2", horizon: "#ffc4cf", midAt: 0.15, sunDir: GX_SUN, sunColor: "#fff6e6", sunSize: 0.22, sunGlow: 0.4 };
export const GX_HDRI = { path: "hdri/country_club_1k.hdr", intensity: 0.75 };

// ---------------------------------------------------------------- clouds
/** a flat brush-painted 80s cumulus: white puffs, one flat lavender-pink shadow along the bottom (no gradients) */
const cloudTex = (seed: number) => paintTex(`gx-cloud-${seed}`, 1024, 384, (g) => {
  g.clearRect(0, 0, 1024, 384);
  const r = BR.rng(seed), puffs: [number, number, number][] = [];
  const n = 7 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = 150 + t * 724 + (r() - 0.5) * 40;
    const R = (70 + r() * 60) * (0.55 + 0.45 * Math.sin(Math.PI * t));
    puffs.push([x, 250 - R * (0.55 + r() * 0.35), R]);
  }
  const base: Pt[] = [[110, 300], [914, 300], [900, 268], [124, 268]];
  // shadow layer (whole silhouette in the shadow tone), then the lit puffs shifted up-left over it
  BR.fill(g, BR.wobble(base, 2, seed, true), "#e9b8d2");
  for (const [x, y, R] of puffs) BR.fill(g, BR.blob(x, y, R, R * 0.92, { seed: seed + x, wob: 0.06 }), "#e9b8d2");
  for (const [x, y, R] of puffs) BR.fill(g, BR.blob(x - R * 0.12, y - R * 0.14, R * 0.86, R * 0.78, { seed: seed + x + 1, wob: 0.06 }), "#fffaf4");
});
export type CloudSpot = { dir: number; elev: number; size: number; seed: number };
/** default clouds: around the whole horizon, low (3..14 deg), each `size` deg wide */
export const GX_CLOUDS: CloudSpot[] = (() => {
  const r = rng(85), out: CloudSpot[] = [];
  for (let i = 0; i < 14; i++) out.push({ dir: i * (360 / 14) + (r() - 0.5) * 18, elev: 4 + r() * 11, size: 16 + r() * 16, seed: 1 + (i % 5) });
  return out;
})();
/** camera-locked sky clouds (they sit at `dist` m from the lens, so they never get closer); billboards, no fog, no ink */
export const GxClouds: React.FC<{ spots?: CloudSpot[]; dist?: number; gain?: number }> = ({ spots = GX_CLOUDS, dist = 820, gain = 1 }) => {
  const { cam } = useStage();
  const mats = useMemo(() => [1, 2, 3, 4, 5].map((s) => new THREE.ShaderMaterial({
    uniforms: { map: { value: cloudTex(s) }, uGain: { value: gain } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform float uGain; varying vec2 vUv; ${UNTONE_GLSL}
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.02) discard; gl_FragColor = vec4(untoneNeutral(t.rgb) * uGain, t.a); }`,
  })), [gain]);
  return (
    <group>
      {spots.map((c, i) => {
        const a = (c.dir * Math.PI) / 180, e = (c.elev * Math.PI) / 180;
        const p: V3 = [cam.pos[0] + Math.sin(a) * Math.cos(e) * dist, cam.pos[1] + Math.sin(e) * dist, cam.pos[2] + Math.cos(a) * Math.cos(e) * dist];
        const w = 2 * dist * Math.tan((c.size * Math.PI) / 360);
        return <mesh key={i} material={mats[(c.seed - 1) % 5]} position={p} rotation-y={a + Math.PI} renderOrder={-9} layers={NOINK_L}><planeGeometry args={[w, w * 0.375]} /></mesh>;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- far mesas (horizon band)
const mesaTex = () => paintTex("gx-mesas", 2048, 256, (g) => {
  g.clearRect(0, 0, 2048, 256);
  const r = BR.rng(19);
  const ridge = (col: string, y0: number, seed: number, flat: boolean) => {
    const pts: Pt[] = [[-10, 260]];
    let x = -10;
    while (x < 2060) {
      if (flat && r() < 0.35) { // a mesa: steep sides, flat top
        const w = 60 + r() * 160, h = 40 + r() * 70;
        pts.push([x, y0], [x + 14, y0 - h], [x + w - 14, y0 - h - (r() - 0.5) * 6], [x + w, y0]);
        x += w + 10;
      } else { pts.push([x, y0 - r() * 18 * (flat ? 1 : 2.4)]); x += 22 + r() * 30; }
    }
    pts.push([2060, y0], [2060, 260]);
    BR.fill(g, BR.wobble(pts, 1.2, seed, true), col);
  };
  ridge("#e7a9c6", 200, 3, true);
  ridge("#c98fbe", 228, 5, false);
  g.fillStyle = "#c98fbe"; g.fillRect(0, 228, 2048, 28);
});
/** a band of pastel mesas around the world at radius `r` (centre `center`), no fog, no ink */
export const GxMesas: React.FC<{ center?: V3; radius?: number; height?: number }> = ({ center = [0, 0, 0], radius = 900, height = 90 }) => {
  const mat = useMemo(() => {
    const t = mesaTex().clone(); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: t }, uRep: { value: 4 }, uHaze: { value: new THREE.Vector3(...(() => { const c = untone("#ffc4cf"); return [c.r, c.g, c.b] as V3; })()) } },
      side: THREE.BackSide, transparent: true, depthWrite: true, fog: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform sampler2D map; uniform float uRep; uniform vec3 uHaze; varying vec2 vUv; ${UNTONE_GLSL}
        void main(){ vec4 t = texture2D(map, vec2(vUv.x * uRep, vUv.y)); if (t.a < 0.5) discard;
          vec3 c = untoneNeutral(t.rgb); gl_FragColor = vec4(mix(c, uHaze, 0.18), 1.0); }`,
    });
  }, []);
  // 256 px ~ height m; the band's foot sits a little under the ground plane
  return <mesh material={mat} position={[center[0], center[1] + height * 0.5 - height * 0.12, center[2]]} renderOrder={-8} layers={NOINK_L}><cylinderGeometry args={[radius, radius, height, 128, 1, true]} /></mesh>;
};

/** the sky: gradient dome + clouds */
export const GxSky: React.FC<{ clouds?: boolean | CloudSpot[] }> = ({ clouds = true }) => (
  <>
    <WhSky spec={GX_SKY} />
    {clouds ? <GxClouds spots={Array.isArray(clouds) ? clouds : undefined} /> : null}
  </>
);
