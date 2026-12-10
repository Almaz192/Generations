// Video 08 living room (agent A): the drawn sprite for s16's POV insert (his eyes on her tablet — no back-of-head shot):
//   povTex   — HER DAD 2026's two hands gripping the tablet's sides (thumbs over the front bezel), his mustard sleeves
//              running down to the bottom corners, his jeans lap below the tablet (our main-cast Millennial's colours)
//   <PovHands> — that sprite laid in the tablet's own plane, just in front of its face (put it in the tablet's group)
import React, { useMemo } from "react";
import * as THREE from "three";
import { UNTONE_GLSL } from "../../../../engine/tone";
import { NoInk } from "../../../gen01/locations/house/kit";
import { B, INK, Pt } from "../../../gen01/locations/genz/draw";
import { tex8 } from "./draw";
import { TAB8 } from "./tablet";

const SKIN = "#f0c6a0", JACKET = "#c88a3c", JEANS = "#56688f";
const shadeOf = (c: string) => B.mix(c, "#6a4a52", 0.24);
const inkC = (g: CanvasRenderingContext2D, P: Pt[], w: number, seed: number) => B.outline(g, P, { w, seed, heavy: 0.7, k: 0.62, pieces: 2, over: 0.07, color: INK, jit: 0.22 });

/** 1024 x 1280 transparent: the tablet (with its bumper) spans x POV.x0..x1, y 0..POV.tab; the lap + sleeves below */
export const POV = { w: 1024, h: 1280, x0: 170, x1: 854, tab: 512 };
export const povTex = () => tex8("pov-dad26", POV.w, POV.h, (g) => {
  g.clearRect(0, 0, POV.w, POV.h);
  const W = 10;
  // the lap: two jeans thighs running away from him (toward the tablet), the gap between the knees
  for (const s of [-1, 1]) {
    const cx = 512 + s * 230;
    const thigh = B.wobble(B.smooth([[cx - 190, 1290], [cx - 170, 760], [cx - 120, 560], [cx, 530], [cx + 120, 560], [cx + 170, 760], [cx + 190, 1290]], true, 2), 2, 70 + s, true);
    B.fill(g, thigh, JEANS); B.flatShadow(g, thigh, shadeOf(JEANS), s * 10, 14); inkC(g, thigh, W, 71 + s);
    B.stroke(g, B.smooth([[cx - s * 60, 1280], [cx - s * 40, 900], [cx - s * 20, 640]], false, 2), { w: 5, seed: 72 + s, color: B.mix(JEANS, "#e8e2d0", 0.35), taper: [0.2, 0.4] });   // the seam
  }
  for (const s of [-1, 1]) {
    const ex = s < 0 ? POV.x0 : POV.x1, out = s;
    // the sleeve from the hand down-outward to the bottom corner
    const sleeve = B.wobble(B.smooth([[ex + out * 40, 380], [ex + out * 200, 340], [ex + out * 330, 1290], [ex + out * 20, 1290]], true, 2), 2, 60 + s, true);
    B.fill(g, sleeve, JACKET); B.flatShadow(g, sleeve, shadeOf(JACKET), out * 10, 12); inkC(g, sleeve, W, 61 + s);
    B.stroke(g, B.smooth([[ex + out * 60, 520], [ex + out * 170, 500]], false, 2), { w: W * 0.6, seed: 69 + s, color: INK, taper: [0.2, 0.2] });   // the cuff line
    // the hand round the tablet's edge
    const hand = B.wobble(B.smooth([[ex - out * 8, 230], [ex + out * 60, 200], [ex + out * 150, 250], [ex + out * 175, 360], [ex + out * 140, 470], [ex + out * 40, 480], [ex - out * 8, 420]], true, 2), 1.5, 62 + s, true);
    B.fill(g, hand, SKIN); B.flatShadow(g, hand, shadeOf(SKIN), 6, 8); inkC(g, hand, W, 63 + s);
    // the thumb over the bezel (pointing inward, low on the tablet so the results stay clear)
    const thumb = B.wobble(B.smooth([[ex + out * 30, 330], [ex - out * 50, 316], [ex - out * 92, 330], [ex - out * 88, 366], [ex - out * 40, 378], [ex + out * 30, 396]], true, 2), 1.2, 64 + s, true);
    B.fill(g, thumb, SKIN); B.flatShadow(g, thumb, shadeOf(SKIN), 3, 5); inkC(g, thumb, W * 0.9, 65 + s);
    B.stroke(g, B.smooth([[ex - out * 66, 328], [ex - out * 80, 344], [ex - out * 70, 360]], false, 2), { w: 4, seed: 66 + s, color: B.mix(SKIN, INK, 0.5) });   // the nail
  }
});
/** metres per sprite px (the tablet + bumper = POV.x1 - POV.x0 px) */
const K = (TAB8.w + 0.022) / (POV.x1 - POV.x0);

export function spriteMat(tex: THREE.Texture, gain: number, tint: string) {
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
/** his hands + lap in the tablet's local frame (tablet centre = origin, screen facing +z) */
export const PovHands: React.FC<{ gain?: number; tint?: string }> = ({ gain = 1, tint = "#fff4ea" }) => {
  const mat = useMemo(() => spriteMat(povTex(), gain, tint), [gain, tint]);
  const w = POV.w * K, h = POV.h * K, cy = -(POV.h / 2 - POV.tab / 2) * K;
  return <NoInk><mesh material={mat} position={[0, cy, TAB8.t / 2 + 0.012]} renderOrder={3}><planeGeometry args={[w, h]} /></mesh></NoInk>;
};
