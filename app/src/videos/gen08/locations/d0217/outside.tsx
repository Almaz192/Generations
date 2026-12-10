// Video 08 (agent D): what the 2017 bedroom window shows, night <-> day (tod 0..1, a pure function of the frame, written
// while rendering): a sky dome (night blue with stars + a moon / blue day with a warm horizon + a sun disc), a lawn and
// street, a row of houses across the road (lit windows at night, dark glass by day), a streetlight (lit at night) and
// one big tree close to the window. Everything on the no-ink layer (colours land on screen as painted).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Build, NoInk, paint, prism } from "../../../gen01/locations/house/kit";
import { untone } from "../../../../engine/tone";
import type { V3 } from "../../../../engine/camera";

const C = (s: string) => new THREE.Color(s);
const mix = (a: string, b: string, t: number) => C(a).lerp(C(b), t);
const unt = (c: THREE.Color) => { const t = untone("#" + c.getHexString()); return new THREE.Vector3(t.r, t.g, t.b); };
const SKY = {
  night: { top: "#0c1230", mid: "#18224a", hor: "#2e3a66", glow: "#5a4a60" },
  day: { top: "#3f8fe0", mid: "#7fbdf0", hor: "#cfe8f6", glow: "#fff0c8" },
};

export const Outside: React.FC<{ tod: number }> = ({ tod }) => {
  const sky = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlow; varying vec3 vP;
      void main(){ float h = clamp(vP.y, 0.0, 1.0);
        vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.18, h)); c = mix(c, uTop, smoothstep(0.18, 0.7, h));
        c = mix(c, uGlow, (1.0 - smoothstep(0.0, 0.06, h)) * 0.55);
        gl_FragColor = vec4(c, 1.0); }`,
  }), []);
  (["top", "mid", "hor", "glow"] as const).forEach((k) => (sky.uniforms[`u${k[0].toUpperCase()}${k.slice(1)}`].value as THREE.Vector3).copy(unt(mix(SKY.night[k], SKY.day[k], tod))));

  const g = useMemo(() => {
    const b = new Build();
    const houses: { x: number; z: number; w: number; d: number; h: number }[] = [
      { x: -7.5, z: -24, w: 8, d: 7, h: 5.6 }, { x: 4.5, z: -22, w: 9, d: 7, h: 3.2 }, { x: 16, z: -25, w: 8, d: 7, h: 5.8 },
    ];
    const wins: { p: V3; w: number; h: number; lit: boolean }[] = [];
    houses.forEach((hs, i) => {
      b.at([hs.x, 0, hs.z], 0, () => {
        b.box(`house${i % 2}`, hs.w, hs.h, hs.d, [0, hs.h / 2, 0], [0, 0, 0], 2);
        b.add("roof", prism([[-hs.w / 2 - 0.4, 0], [hs.w / 2 + 0.4, 0], [0, 2.4]], hs.d + 0.8, 2), [0, hs.h, hs.d / 2 + 0.4]);
        const rows = hs.h > 4 ? [1.4, 4.0] : [1.4];
        rows.forEach((y, r) => [-hs.w * 0.3, 0, hs.w * 0.3].forEach((x, c) => wins.push({ p: [hs.x + x, y, hs.z + hs.d / 2 + 0.02], w: 1.0, h: 1.2, lit: (i * 7 + r * 3 + c) % 3 !== 1 })));
        b.box("door", 1.0, 2.1, 0.05, [hs.w * 0.12, 1.05, hs.d / 2 + 0.02]);
      });
    });
    // the big tree just outside the window: trunk + three lumpy crowns
    const tree = new Build();
    tree.box("trunk", 0.5, 4.2, 0.5, [0, 2.1, 0]);
    return { geo: b.done(), wins, trunk: tree.done() };
  }, []);
  const m = useMemo(() => ({
    house0: paint("#2a3048", 0.9), house1: paint("#34324a", 0.9), roof: paint("#141826", 0.95), door: paint("#2a2026", 0.8),
    lawn: paint("#18221e", 1), street: paint("#1a1c24", 1), trunk: paint("#3a2c22", 1),
    leaf: paint("#2c4a30", 1),
    lit: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffb56a", emissiveIntensity: 2.4, roughness: 1 }),
    dark: paint("#1a1e2c", 0.4), pole: paint("#2a2a2e", 0.6),
    lamp: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ff9a3a", emissiveIntensity: 6, roughness: 1 }),
    moon: new THREE.MeshBasicMaterial({ color: "#f4f1e0", toneMapped: false, transparent: true, depthWrite: false, fog: false }),
    sun: new THREE.MeshBasicMaterial({ color: "#fff3c4", toneMapped: false, transparent: true, depthWrite: false, fog: false }),
    star: new THREE.MeshBasicMaterial({ color: "#fff6df", toneMapped: false, transparent: true, depthWrite: false, fog: false }),
  }), []);
  const dayMix = (n: string, d: string) => mix(n, d, tod);
  m.house0.color.copy(dayMix("#2a3048", "#c9b79c")); m.house1.color.copy(dayMix("#34324a", "#9fb4c6"));
  m.roof.color.copy(dayMix("#141826", "#6a4a40")); m.lawn.color.copy(dayMix("#18221e", "#4f8a40")); m.street.color.copy(dayMix("#1a1c24", "#6c6c70"));
  m.trunk.color.copy(dayMix("#3a2c22", "#6a4a32")); m.leaf.color.copy(dayMix("#2c4a30", "#4f9a3a")); m.dark.color.copy(dayMix("#1a1e2c", "#6f8aa0"));
  m.lit.emissiveIntensity = 2.4 * (1 - tod); m.lamp.emissiveIntensity = 6 * (1 - tod);
  m.moon.opacity = 1 - tod; m.star.opacity = (1 - tod) * 0.9; m.sun.opacity = tod;
  const stars = useMemo(() => Array.from({ length: 42 }, (_, i) => {
    const a = (Math.sin(i * 12.9898) * 43758.5453) % 1, b = (Math.sin(i * 78.233) * 43758.5453) % 1;
    return [Math.abs(a) * 70 - 35, 25 + Math.abs(b) * 40, -100, 0.18 + Math.abs((a * b) % 1) * 0.22] as [number, number, number, number];
  }), []);
  return (
    <NoInk>
      <mesh material={sky} renderOrder={-10}><sphereGeometry args={[120, 32, 16]} /></mesh>
      {stars.map((s, i) => <mesh key={i} position={[s[0], s[1], s[2]]} material={m.star} renderOrder={-9}><circleGeometry args={[s[3], 6]} /></mesh>)}
      <mesh position={[-14, 30, -100]} material={m.moon} renderOrder={-9}><circleGeometry args={[3.2, 28]} /></mesh>
      <mesh position={[18, 34, -100]} material={m.sun} renderOrder={-9}><circleGeometry args={[5.5, 28]} /></mesh>
      {Object.entries(g.geo).map(([k, geo]) => <mesh key={k} geometry={geo} material={(m as unknown as Record<string, THREE.Material>)[k]} />)}
      {g.wins.map((w, i) => <mesh key={i} position={w.p} material={w.lit ? m.lit : m.dark}><planeGeometry args={[w.w, w.h]} /></mesh>)}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, -14]} material={m.lawn}><planeGeometry args={[90, 24]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -14.5]} material={m.street}><planeGeometry args={[90, 6]} /></mesh>
      <mesh position={[-1.5, 2.6, -11.5]} material={m.pole}><cylinderGeometry args={[0.07, 0.09, 5.2, 8]} /></mesh>
      <mesh position={[-1.5, 5.15, -11.9]} material={m.lamp}><boxGeometry args={[0.5, 0.12, 0.3]} /></mesh>
      {/* the big tree outside the window, a little to the right of it */}
      <group position={[3.6, 0, -9]}>
        <mesh geometry={g.trunk.trunk} material={m.trunk} />
        {[[0, 5.2, 0, 2.3], [-1.3, 4.5, 0.4, 1.7], [1.4, 4.7, -0.3, 1.8]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} material={m.leaf}><sphereGeometry args={[r, 14, 10]} /></mesh>)}
      </group>
      <pointLight position={[-1.5, 4.6, -12]} color="#ff9a4a" intensity={14 * (1 - tod)} distance={12} decay={2} />
    </NoInk>
  );
};
