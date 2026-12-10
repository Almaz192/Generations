// Video 07, 2026 (agent D): Alpha's head + right shoulder from behind-right ("lost profile": ear, cheek, the tip of the
// nose at the edge) for the over-the-shoulder screen shots (a2, a5, a6a). A re-dress of video 06's otsTex
// (gen06/locations/e26/art.ts: same drawing) in his pajama top, with a "bedhead" option (extra tufts sticking up).
// <OtsAlpha7 pos cam h top bedhead/>: a drawn card facing the camera position `cam`, centred at `pos`, `h` m tall.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { UNTONE_GLSL } from "../../../../engine/tone";
import { NoInk } from "../../../gen01/locations/house/kit";
import { paintTex } from "../../../gen01/paint";
import { B, INK, Pt } from "../../../gen01/locations/genz/draw";

const SKIN = "#f6c8a2", HAIR = "#7c4524", BLUSH = "#f4876c";
const shadeOf = (c: string) => B.mix(c, "#6a4a52", 0.24);
const inkC = (g: CanvasRenderingContext2D, P: Pt[], w: number, seed: number) => B.outline(g, P, { w, seed, heavy: 0.7, k: 0.62, pieces: 2, over: 0.07, color: INK, jit: 0.22 });
function tube(a: Pt, b: Pt, wa: number, wb: number): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
}
/** design 1700 x 2200 (canvas 2048 x 2048); head centre at OTS_HEAD, radius OTS_R. The left, right and bottom edges cut
 *  the head / body: keep them outside the frame. */
export const OTS_TEX = { w: 1700, h: 2200, cw: 2048, ch: 2048 };
export const OTS_HEAD: Pt = [190, 470];
export const OTS_R = 430;
export const otsTex7 = (TOP = "#4f7fd0", bedhead = true, grin = false) => paintTex(`g07d-ots-${TOP}-${bedhead ? 1 : 0}-${grin ? 1 : 0}`, OTS_TEX.cw, OTS_TEX.ch, (g) => {
  g.scale(OTS_TEX.cw / OTS_TEX.w, OTS_TEX.ch / OTS_TEX.h);
  const [cx, cy] = OTS_HEAD, R = OTS_R, W = 30;
  const torso = B.wobble(B.smooth([[-60, 1010], [60, 905], [200, 862], [420, 858], [620, 900], [790, 990], [900, 1120], [1000, 1400], [1100, 2300], [-60, 2300]], true, 2), 3, 40, true);
  const armA: Pt = [800, 1090], armB: Pt = [1420, 1660];
  const sleeve = B.wobble(B.smooth([...tube(armA, armB, 360, 330)], true, 2), 2.5, 41, true);
  const upperArm = B.wobble(B.smooth(tube([1380, 1620], [1800, 2000], 260, 250), true, 2), 2.5, 42, true);
  B.fill(g, upperArm, TOP); B.flatShadow(g, upperArm, shadeOf(TOP), 14, 18); inkC(g, upperArm, W, 44); // long pajama sleeve
  B.fill(g, torso, TOP); B.flatShadow(g, torso, shadeOf(TOP), 18, 22); inkC(g, torso, W, 43);
  for (let k = 0; k < 4; k++) B.stroke(g, [[300 + k * 110, 1320 + k * 40], [330 + k * 115, 1900]], { w: 8, seed: 80 + k, color: B.mix(TOP, "#8a3a10", 0.5), taper: [0.1, 0.4] });
  B.fill(g, sleeve, TOP); B.flatShadow(g, sleeve, shadeOf(TOP), 14, 18); inkC(g, sleeve, W, 45);
  B.stroke(g, B.smooth([[1290, 1800], [1420, 1690], [1520, 1520]], false, 2), { w: W * 0.8, seed: 46, color: INK, taper: [0.15, 0.15] });
  // the bunched hood at the back of the neck (a big soft lump), the neck above it
  const neck = B.wobble(B.smooth([[cx - 90, cy + 300], [cx + 250, cy + 290], [cx + 270, 880], [cx - 70, 885]], true, 2), 2, 47, true);
  B.fill(g, neck, SKIN); B.flatShadow(g, neck, shadeOf(SKIN), 0, -40); inkC(g, neck, W * 0.8, 48);
  const hood = B.wobble(B.smooth([[cx - 220, 960], [cx - 150, 800], [cx + 20, 770], [cx + 230, 820], [cx + 330, 940], [cx + 200, 1030], [cx - 80, 1040]], true, 2), 3, 49, true);
  B.fill(g, hood, B.mix(TOP, "#ffffff", 0.06)); B.flatShadow(g, hood, shadeOf(TOP), 14, 20); inkC(g, hood, W, 50);
  B.stroke(g, B.smooth([[cx - 120, 840], [cx + 20, 900], [cx + 200, 880]], false, 2), { w: W * 0.5, seed: 51, color: INK, taper: [0.2, 0.3] });
  // the head
  const head = B.blob(cx, cy, R, R * 0.98, { nTop: 2.15, nBot: 2.35, egg: -0.05, rot: 0.12, wob: 0.01, seed: 151, n: 160 });
  B.fill(g, head, SKIN);
  const hair: Pt[] = B.smooth([[cx - R - 60, cy - R - 60], [cx + R + 60, cy - R - 60], [cx + R - 40, cy - 250], [cx + 322, cy - 150], [cx + 270, cy + 10], [cx + 232, cy + 150], [cx + 170, cy + 250], [cx + 40, cy + 310], [cx - 140, cy + 320], [cx - R - 60, cy + 120]], true, 2);
  B.clip(g, head, () => {
    B.fill(g, hair, HAIR);
    B.flatShadow(g, hair, B.mix(HAIR, "#3a1c0c", 0.35), 0, 26);
    const r = B.rng(152);
    for (let i = 0; i < 46; i++) {                       // messy flowing strands from the whorl at the crown
      const a = r() * Math.PI * 2, rr = 50 + r() * 400, p: Pt = [cx - 90 + Math.cos(a) * rr, cy - 230 + Math.sin(a) * rr * 0.9];
      const q: Pt = [p[0] + Math.cos(a + 0.6) * 90, p[1] + Math.sin(a + 0.6) * 80];
      B.stroke(g, B.smooth([p, [(p[0] + q[0]) / 2 + 12, (p[1] + q[1]) / 2 - 10], q], false, 3), { w: 11, seed: 160 + i, color: B.mix(HAIR, i % 2 ? "#3a1c0c" : "#b0733c", 0.45), taper: [0.3, 0.6] });
    }
    B.dab(g, cx + 372, cy + 150, 52, 34, B.rgba(BLUSH, 0.6), 153, -0.4);
    for (const [x, y] of [[cx + 352, cy + 126], [cx + 386, cy + 118], [cx + 366, cy + 164], [cx + 398, cy + 150]] as Pt[]) B.dab(g, x, y, 6, 5, "#c07a5a", x);
  });
  B.stroke(g, B.smooth([[cx + 322, cy - 150], [cx + 270, cy + 10], [cx + 232, cy + 150], [cx + 170, cy + 250], [cx + 40, cy + 310], [cx - 140, cy + 320]], false, 2), { w: W * 0.45, seed: 154, color: INK, taper: [0.2, 0.3] });
  // tufts sticking out of the top / back (outside the head: drawn over it)
  for (const [x, y, rot, s] of [[-170, -R - 10, -0.5, 1], [10, -R - 40, 0.1, 1.15], [150, -R - 10, 0.5, 0.95], [-300, -R + 120, -0.9, 0.9]] as [number, number, number, number][]) {
    const tuft = B.blob(cx + x, cy + y, 70 * s, 120 * s, { nTop: 1.6, nBot: 2.2, rot, wob: 0.04, seed: 170 + x, n: 50 });
    B.fill(g, tuft, HAIR); inkC(g, tuft, W * 0.7, 171 + x);
  }
  inkC(g, head, W * 1.05, 155);
  for (let k = 0; k < 3; k++) B.stroke(g, [[cx + R - 26, cy + 4 + k * 17], [cx + R + 30 + k * 7, cy + 26 + k * 22]], { w: 11, seed: 156 + k, color: INK, taper: [0.15, 0.6] });
  const nose = B.blob(cx + R - 2, cy + 112, 22, 24, { wob: 0.05, seed: 159, n: 40 });
  B.fill(g, nose, SKIN); B.stroke(g, B.arcPts(cx + R - 2, cy + 112, 22, 24, -1.3, 1.5, 20), { w: W * 0.5, seed: 161, color: INK, taper: [0.2, 0.2] });
  const ear = B.blob(cx + 290, cy + 40, 62, 90, { nTop: 2.2, nBot: 2.0, rot: -0.18, wob: 0.03, seed: 162, n: 70 });
  if (bedhead) {
    // bedhead: a few big tufts standing up / sideways off the crown
    for (const [x, y, rot, s] of [[-60, -R - 70, -0.25, 1.1], [120, -R - 60, 0.35, 1.0], [-260, -R + 30, -0.75, 0.95], [260, -R + 40, 0.8, 0.85]] as [number, number, number, number][]) {
      const tuft = B.blob(cx + x, cy + y, 60 * s, 135 * s, { nTop: 1.4, nBot: 2.2, rot, wob: 0.05, seed: 190 + x, n: 50 });
      B.fill(g, tuft, HAIR); inkC(g, tuft, W * 0.7, 191 + x);
    }
  }
  if (grin) {
    // the grin at the edge of the lost profile: the cheek bunches up, a mouth corner curls up under the nose
    const cheek = B.blob(cx + R - 40, cy + 170, 70, 52, { wob: 0.04, seed: 201, n: 40, rot: -0.3 });
    B.fill(g, cheek, SKIN); B.dab(g, cx + R - 40, cy + 165, 44, 26, B.rgba(BLUSH, 0.55), 202, -0.3);
    B.stroke(g, B.smooth([[cx + R - 110, cy + 236], [cx + R - 50, cy + 248], [cx + R + 4, cy + 214]], false, 2), { w: W * 0.6, seed: 203, color: INK, taper: [0.3, 0.2] });
    B.stroke(g, B.smooth([[cx + R - 70, cy + 120], [cx + R - 40, cy + 100], [cx + R - 4, cy + 112]], false, 2), { w: W * 0.4, seed: 204, color: INK, taper: [0.3, 0.3] });
  }
  // pajama piping along the shoulder seam
  B.stroke(g, B.smooth([[230, 900], [520, 880], [780, 1000]], false, 2), { w: 16, seed: 199, color: "#ffffff", taper: [0.2, 0.2] });
});

function spriteMat(tex: THREE.Texture, gain: number, tint: string) {
  const t = new THREE.Color(tint);
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
    uniforms: { map: { value: tex }, uA: { value: 1 }, uMul: { value: new THREE.Vector3(t.r * gain, t.g * gain, t.b * gain) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec3 uMul; uniform float uA; varying vec2 vUv;
      ${UNTONE_GLSL}
      void main(){ vec4 tx = texture2D(map, vUv); if (tx.a < 0.03) discard; gl_FragColor = vec4(untoneNeutral(tx.rgb * uMul), tx.a * uA); }`,
  });
}
const _ots = new THREE.Object3D();
/** `grin` = the cheek / mouth-corner grin variant; `slump` 0..1 = he sinks (the sprite slides down a little, along the
 *  camera's up vector) */
export const OtsAlpha7: React.FC<{ pos: V3; cam: V3; h: number; top?: string; bedhead?: boolean; grin?: boolean; slump?: number; gain?: number; tint?: string }> = ({ pos, cam, h, top, bedhead = true, grin = false, slump = 0, gain = 0.95, tint = "#fff2e0" }) => {
  const mat = useMemo(() => spriteMat(otsTex7(top, bedhead, grin), gain, tint), [top, bedhead, grin, gain, tint]);
  _ots.position.set(...pos); _ots.up.set(0, 1, 0); _ots.lookAt(cam[0], cam[1], cam[2]);
  const q = _ots.quaternion.clone();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(-0.06 * h * Math.max(0, Math.min(1, slump)));
  const p: V3 = [pos[0] + up.x, pos[1] + up.y, pos[2] + up.z];
  return (
    <NoInk><mesh material={mat} position={p} quaternion={q} renderOrder={4}>
      <planeGeometry args={[h * OTS_TEX.w / OTS_TEX.h, h]} />
    </mesh></NoInk>
  );
};
