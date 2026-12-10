// Video 08, 2026 (agent E): over-the-shoulder helpers. The camera sits behind-right of Alpha (he faces +z, the tablet is in
// front of him, its screen toward him and so toward us); his head / arms are drawn cards that face the camera
// (gen06's lost-profile head sprite is reused, the raised arms are ours). camOts / otsCard are video 06's maths.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { UNTONE_GLSL } from "../../../../engine/tone";
import { NoInk } from "../../../gen01/locations/house/kit";
import { otsTex, OTS_TEX } from "../../../gen06/locations/e26/art";
import { armsTex, ARMS_TEX } from "./art";

export type Ots = { pos: V3; f: V3; r: V3; u: V3 };
/** camera `dist` from `target` along the view direction (yaw about y, pitch down), shifted `side` along screen-right */
export function camOts(target: V3, dist: number, side: number, yaw = 0, pitch = 0.45): Ots {
  const f: V3 = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const r: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)];
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { pos: [target[0] - f[0] * dist + r[0] * side, target[1] - f[1] * dist, target[2] - f[2] * dist + r[2] * side], f, r, u };
}
/** the head card in the foreground, placed along the mid camera's ray so the head centre lands at `head` px (1080 x 1920) */
export function otsCard(c: Ots, head: [number, number], fovDeg = 38, pxPerTex = 0.55, dS = 0.42) {
  const tanV = Math.tan((fovDeg / 2) * Math.PI / 180), tanH = tanV * 1080 / 1920;
  const TEXW = OTS_TEX.w, TEXH = OTS_TEX.h, HX = 190, HY = 470;
  const h = (TEXH * pxPerTex / 1920) * 2 * dS * tanV;
  const cx = head[0] + (TEXW / 2 - HX) * pxPerTex, cy = head[1] + (TEXH / 2 - HY) * pxPerTex;
  const nx = (cx - 540) / 540, ny = -(cy - 960) / 960;
  const pos = [0, 1, 2].map((i) => c.pos[i] + dS * (c.f[i] + nx * tanH * c.r[i] + ny * tanV * c.u[i])) as V3;
  return { pos, cam: c.pos, h, dS, tanV, tanH };
}
function spriteMat(tex: THREE.Texture, gain: number, tint: string) {
  const t = new THREE.Color(tint);
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
    uniforms: { map: { value: tex }, uMul: { value: new THREE.Vector3(t.r * gain, t.g * gain, t.b * gain) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec3 uMul; varying vec2 vUv;
      ${UNTONE_GLSL}
      void main(){ vec4 tx = texture2D(map, vUv); if (tx.a < 0.03) discard; gl_FragColor = vec4(untoneNeutral(tx.rgb * uMul), tx.a); }`,
  });
}
const _o = new THREE.Object3D();
const Billboard: React.FC<{ tex: () => THREE.Texture; aspect: number; pos: V3; cam: V3; h: number; gain?: number; tint?: string; order?: number }> = ({ tex, aspect, pos, cam, h, gain = 0.97, tint = "#fff2e0", order = 4 }) => {
  const mat = useMemo(() => spriteMat(tex(), gain, tint), [tex, gain, tint]);
  _o.position.set(...pos); _o.up.set(0, 1, 0); _o.lookAt(cam[0], cam[1], cam[2]);
  const q = _o.quaternion.clone();
  return <NoInk><mesh material={mat} position={pos} quaternion={q} renderOrder={order}><planeGeometry args={[h * aspect, h]} /></mesh></NoInk>;
};
/** his head + right shoulder from behind-right (gen06 sprite), `h` m tall */
export const OtsHead: React.FC<{ pos: V3; cam: V3; h: number; gain?: number; tint?: string }> = (p) => <Billboard {...p} tex={otsTex} aspect={OTS_TEX.w / OTS_TEX.h} />;
/** both arms thrown up (same design size as the head sprite; centred on `pos`) */
export const OtsArms: React.FC<{ pos: V3; cam: V3; h: number; gain?: number; tint?: string }> = (p) => <Billboard {...p} tex={armsTex} aspect={ARMS_TEX.w / ARMS_TEX.h} order={5} />;
