// 2002 living-room electronics, built in code, no logos: a chunky 27" CRT TV (tapered back, curved glass showing the
// invented brush-drawn fighting game with soft scanlines; its light flickers with the picture), an oak TV cabinet with
// a VCR (blinking 12:00) and a game console (plain box, two ports, green LED), and two corded controllers whose cables
// snake from the console across the carpet. Every glow is a visible source (screen, LEDs).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { useCloth } from "./cloth";
import { paintTex } from "../../../gen01/paint";
import { DISPLAY } from "../../../gen01/locations/genz/draw";
import { gameFrame, GAME_FRAMES, GAME_LIGHT } from "./draw";

export const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const glow = (color: string, intensity: number) => new THREE.MeshStandardMaterial({ color: "#000000", emissive: color, emissiveIntensity: intensity, roughness: 1 });

/** game frame index at local frame lf (a new picture every 5 frames) */
export const gameIndex = (lf: number) => Math.floor(Math.max(0, lf) / 5) % GAME_FRAMES;

// ---------------------------------------------------------------- CRT
const SW = 0.56, SH = 0.42; // visible glass (4:3)
const CRT_VERT = /* glsl */ `
varying vec2 vUv;
uniform float uBulge;
void main() {
  vUv = uv;
  vec3 p = position;
  vec2 q = vec2(p.x / ${(SW / 2).toFixed(3)}, p.y / ${(SH / 2).toFixed(3)});
  p.z += uBulge * (1.0 - 0.5 * dot(q, q));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const CRT_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uGain; uniform float uOn; uniform float uLines;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  vec2 uv = 0.5 + c * (1.0 + 0.06 * dot(c, c));                       // slight barrel
  vec3 col = texture2D(map, clamp(uv, 0.0, 1.0)).rgb;
  float line = 1.0 - 0.1 * pow(sin(uv.y * 3.14159 * uLines), 2.0);     // soft scanlines
  float vig = 1.0 - 0.55 * pow(length(c * vec2(1.0, 1.25)) * 1.25, 3.0);
  float edge = smoothstep(0.5, 0.47, abs(c.x)) * smoothstep(0.5, 0.46, abs(c.y));
  vec3 off = vec3(0.025, 0.03, 0.035);                                 // the dark glass when off
  gl_FragColor = vec4(mix(off, col * line * vig * uGain, uOn) * edge + off * (1.0 - edge), 1.0);
}`;

export type CRTProps = { pos: V3; rotY?: number; lf: number; on?: number; gain?: number; light?: number; frame?: number };
/** the TV, body centre-bottom at `pos` (sits on a surface at pos.y), screen facing -z (then rotated by rotY) */
export const CRT: React.FC<CRTProps> = ({ pos, rotY = 0, lf, on = 1, gain = 1.55, light = 1, frame }) => {
  const g = useMemo(() => {
    // tapered back: a frustum from the bezel back (0.66 x 0.56) to the tube neck (0.36 x 0.32)
    const back = new THREE.CylinderGeometry(0.25, 0.44, 0.42, 4, 1, false, Math.PI / 4);
    back.rotateX(Math.PI / 2); back.scale(1.06, 0.9, 1);
    const screen = new THREE.PlaneGeometry(SW, SH, 24, 18);
    return {
      bezel: new RoundedBoxGeometry(0.74, 0.62, 0.14, 4, 0.035),
      back,
      recess: new RoundedBoxGeometry(SW + 0.05, SH + 0.05, 0.02, 3, 0.02),
      screen,
      grille: new THREE.BoxGeometry(0.5, 0.008, 0.004),
      btn: new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12),
      led: new THREE.SphereGeometry(0.0045, 8, 6),
      foot: new THREE.BoxGeometry(0.5, 0.02, 0.32),
    };
  }, []);
  const m = useMemo(() => ({
    body: std("#2b2b2e", 0.42, 0.05), back: std("#232326", 0.55), recess: std("#141416", 0.4), grille: std("#111113", 0.6), btn: std("#3c3c40", 0.4),
    led: glow("#7dff8a", 4), screen: new THREE.ShaderMaterial({ vertexShader: CRT_VERT, fragmentShader: CRT_FRAG, uniforms: { map: { value: null }, uGain: { value: 1.5 }, uOn: { value: 1 }, uLines: { value: 110 }, uBulge: { value: 0.022 } } }),
  }), []);
  const fi = frame ?? gameIndex(lf);
  m.screen.uniforms.map.value = gameFrame(fi);
  m.screen.uniforms.uGain.value = gain; m.screen.uniforms.uOn.value = on;
  const flick = 0.9 + 0.1 * Math.sin(lf * 1.7) * Math.sin(lf * 0.43 + 1);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.foot} material={m.back} position={[0, 0.01, 0.12]} castShadow receiveShadow />
      <group position={[0, 0.33, 0]}>
        <mesh geometry={g.bezel} material={m.body} position={[0, 0, -0.18]} castShadow receiveShadow />
        <mesh geometry={g.back} material={m.back} position={[0, 0.01, 0.12]} castShadow receiveShadow />
        <mesh geometry={g.recess} material={m.recess} position={[0, 0.035, -0.246]} />
        <NoInk><mesh geometry={g.screen} material={m.screen} position={[0, 0.035, -0.256]} rotation-y={Math.PI} /></NoInk>
        {/* speaker grille + buttons + power LED under the glass */}
        {[0, 1, 2, 3].map((k) => <mesh key={k} geometry={g.grille} material={m.grille} position={[-0.06, -0.225 - k * 0.014, -0.251]} />)}
        {[0, 1, 2].map((k) => <mesh key={k} geometry={g.btn} material={m.btn} position={[0.25 + k * 0.03, -0.245, -0.252]} rotation-x={Math.PI / 2} />)}
        <NoInk><mesh geometry={g.led} material={m.led} position={[0.21, -0.245, -0.254]} /></NoInk>
      </group>
      {on > 0 ? (
        <>
          <pointLight position={[0, 0.38, -0.55]} color={GAME_LIGHT[fi]} intensity={4.2 * light * on * flick} distance={0} decay={1.8} />
          <pointLight position={[0, 0.9, -0.9]} color={GAME_LIGHT[fi]} intensity={1.0 * light * on * flick} distance={0} decay={1.5} />
        </>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- VCR display + cabinet + console
const vcrTex = () => paintTex("g03-vcr-1200", 256, 64, (g) => {
  g.fillStyle = "#0a0f0c"; g.fillRect(0, 0, 256, 64);
  g.fillStyle = "#7dff9a"; g.font = `40px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("12:00", 128, 34);
});

export type TVStandProps = { pos: V3; rotY?: number; lf: number };
/** oak entertainment stand 1.2 x 0.6 x 0.5: open shelves facing -z (then rotated by rotY) with the
 *  VCR (12:00 blinks) on the top shelf and the console on the bottom shelf; the CRT goes on the top (y 0.6) */
export const TVStand: React.FC<TVStandProps> = ({ pos, rotY = 0, lf }) => {
  const oak = useCloth("dark_wood", "#c8925a", 1.2, 0.6);
  const g = useMemo(() => ({
    top: new THREE.BoxGeometry(1.2, 0.035, 0.5), side: new THREE.BoxGeometry(0.03, 0.56, 0.48), shelf: new THREE.BoxGeometry(1.14, 0.025, 0.46),
    back: new THREE.BoxGeometry(1.14, 0.56, 0.01), kick: new THREE.BoxGeometry(1.14, 0.05, 0.02),
    vcr: new RoundedBoxGeometry(0.43, 0.09, 0.3, 2, 0.008), slot: new THREE.BoxGeometry(0.2, 0.012, 0.004),
    con: new RoundedBoxGeometry(0.3, 0.075, 0.25, 3, 0.012), disc: new THREE.BoxGeometry(0.27, 0.003, 0.2), port: new THREE.BoxGeometry(0.028, 0.016, 0.004),
    disp: new THREE.PlaneGeometry(0.075, 0.02), led: new THREE.SphereGeometry(0.004, 8, 6),
  }), []);
  const m = useMemo(() => ({
    vcr: std("#1f1f22", 0.45, 0.2), slot: std("#050506", 0.7), con: std("#2e2f33", 0.5), conTop: std("#3a3b40", 0.45),
    disp: new THREE.MeshBasicMaterial({ map: vcrTex(), toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.2) }), led: glow("#59ff76", 4.5), port: std("#0c0c0e", 0.6),
  }), []);
  if (!oak) return null;
  const blink = Math.floor(lf / 15) % 2 === 0;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.top} material={oak} position={[0, 0.5825, 0]} castShadow receiveShadow />
      <mesh geometry={g.side} material={oak} position={[-0.585, 0.285, 0]} castShadow receiveShadow />
      <mesh geometry={g.side} material={oak} position={[0.585, 0.285, 0]} castShadow receiveShadow />
      <mesh geometry={g.shelf} material={oak} position={[0, 0.3, 0]} receiveShadow />
      <mesh geometry={g.shelf} material={oak} position={[0, 0.06, 0]} receiveShadow />
      <mesh geometry={g.back} material={oak} position={[0, 0.285, 0.24]} receiveShadow />
      <mesh geometry={g.kick} material={oak} position={[0, 0.025, -0.22]} />
      {/* VCR on the upper shelf, front toward -z */}
      <group position={[-0.25, 0.3125 + 0.045, -0.06]}>
        <mesh geometry={g.vcr} material={m.vcr} castShadow />
        <mesh geometry={g.slot} material={m.slot} position={[-0.06, 0.01, -0.151]} />
        {blink ? <NoInk><mesh geometry={g.disp} material={m.disp} position={[0.13, 0.0, -0.152]} rotation-y={Math.PI} /></NoInk> : null}
      </group>
      {/* console on the lower shelf */}
      <group position={[0.15, 0.0725 + 0.0375, -0.08]}>
        <mesh geometry={g.con} material={m.con} castShadow />
        <mesh geometry={g.disc} material={m.conTop} position={[0, 0.038, 0.01]} />
        {[-0.06, 0.06].map((x) => <mesh key={x} geometry={g.port} material={m.port} position={[x, -0.012, -0.126]} />)}
        <NoInk><mesh geometry={g.led} material={m.led} position={[0.12, 0.012, -0.126]} /></NoInk>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- controllers + cables
/** a generic gamepad (no logos): rounded body, two angled grips, d-pad, four face buttons, two sticks */
export const Controller: React.FC<{ pos: V3; rot?: V3; color?: string; scale?: number }> = ({ pos, rot = [0, 0, 0], color = "#2a2b30", scale = 1 }) => {
  const g = useMemo(() => {
    const grip = new THREE.CapsuleGeometry(0.022, 0.05, 6, 12);
    return { body: new RoundedBoxGeometry(0.13, 0.03, 0.07, 3, 0.014), grip, pad: new THREE.BoxGeometry(0.028, 0.006, 0.009), btn: new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 10), stick: new THREE.CylinderGeometry(0.009, 0.011, 0.012, 14) };
  }, []);
  const m = useMemo(() => ({ body: std(color, 0.55), pad: std("#16161a", 0.5), b: ["#d9473f", "#3f8ee8", "#4cc06a", "#e8c13f"].map((c) => std(c, 0.4)) }), [color]);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh geometry={g.body} material={m.body} position-y={0.016} castShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={g.grip} material={m.body} position={[s * 0.05, 0.016, 0.035]} rotation={[Math.PI / 2 - 0.15, 0, s * 0.45]} castShadow />)}
      <mesh geometry={g.pad} material={m.pad} position={[-0.038, 0.033, -0.004]} />
      <mesh geometry={g.pad} material={m.pad} position={[-0.038, 0.033, -0.004]} rotation-y={Math.PI / 2} />
      {[[0.03, -0.012], [0.042, 0], [0.03, 0.012], [0.018, 0]].map(([x, z], i) => <mesh key={i} geometry={g.btn} material={m.b[i]} position={[x + 0.006, 0.033, z - 0.004]} />)}
      {[-0.016, 0.016].map((x) => <mesh key={x} geometry={g.stick} material={m.pad} position={[x, 0.036, 0.016]} />)}
    </group>
  );
};

/** a cable lying on the floor through world points (first point may be up at the console), as a thin tube */
export const Cable: React.FC<{ pts: V3[]; r?: number; color?: string }> = ({ pts, r = 0.0035, color = "#1c1c20" }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), Math.max(24, pts.length * 14), r, 6, false), [JSON.stringify(pts), r]); // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => std(color, 0.55), [color]);
  return <mesh geometry={geo} material={mat} castShadow />;
};
