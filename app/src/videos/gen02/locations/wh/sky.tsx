// Sky dome for the White House worlds: a three-stop gradient (zenith, mid, horizon) in ON-SCREEN colours (untone),
// an optional soft sun glow in a world direction, and optional stars (procedural, fixed). Never outlined, no fog.
import React, { useMemo } from "react";
import * as THREE from "three";
import { untone } from "../../../../engine/tone";
import { useStage } from "../../../../engine/context";
import { NOINK_L, V3 } from "./kit";

export type SkySpec = {
  top: string; mid?: string; horizon: string;     // on-screen colours
  midAt?: number;                                  // elevation (0..1 of the zenith) of the mid stop (default 0.18)
  sunDir?: V3; sunColor?: string; sunSize?: number; sunGlow?: number;   // glow around a direction (no disc)
  stars?: number;                                  // 0..1 star density / brightness
};

const vec = (c: string) => { const u = untone(c); return new THREE.Vector3(u.r, u.g, u.b); };

/** the dome follows the camera (the camera far plane is 1000 m) */
export const WhSky: React.FC<{ spec: SkySpec; radius?: number }> = ({ spec, radius = 900 }) => {
  const { cam } = useStage();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: vec(spec.top) }, uMid: { value: vec(spec.mid ?? spec.top) }, uHor: { value: vec(spec.horizon) },
      uMidAt: { value: spec.midAt ?? 0.18 },
      uSun: { value: new THREE.Vector3(...(spec.sunDir ?? [0, 1, 0])).normalize() }, uSunC: { value: vec(spec.sunColor ?? "#ffffff") },
      uSunSize: { value: spec.sunSize ?? 0.12 }, uSunGlow: { value: spec.sunDir ? spec.sunGlow ?? 0.5 : 0 },
      uStars: { value: spec.stars ?? 0 },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: /* glsl */ `
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform float uMidAt;
      uniform vec3 uSun; uniform vec3 uSunC; uniform float uSunSize; uniform float uSunGlow; uniform float uStars;
      varying vec3 vP;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float e = clamp(vP.y, 0.0, 1.0);
        vec3 c = e < uMidAt ? mix(uHor, uMid, pow(e / uMidAt, 0.85)) : mix(uMid, uTop, pow((e - uMidAt) / (1.0 - uMidAt), 0.8));
        if (vP.y < 0.0) c = uHor;
        float d = 1.0 - dot(normalize(vP), uSun);
        c = mix(c, uSunC, uSunGlow * exp(-d / (uSunSize * uSunSize * 2.0)));
        if (uStars > 0.0 && vP.y > 0.05) {
          vec2 g = vec2(atan(vP.z, vP.x) * 160.0, asin(vP.y) * 160.0);
          vec2 cell = floor(g), f = fract(g) - 0.5;
          float r = h21(cell), s = step(0.985 - 0.02 * uStars, r);
          float tw = smoothstep(0.32, 0.0, length(f + (vec2(h21(cell + 3.1), h21(cell + 7.7)) - 0.5) * 0.5));
          c += s * tw * uStars * smoothstep(0.05, 0.4, vP.y) * vec3(0.9, 0.9, 1.0) * (0.4 + 0.6 * h21(cell + 1.7));
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  }), [JSON.stringify(spec)]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh material={mat} position={cam.pos} renderOrder={-10} layers={NOINK_L} frustumCulled={false}><sphereGeometry args={[radius, 48, 24]} /></mesh>;
};
