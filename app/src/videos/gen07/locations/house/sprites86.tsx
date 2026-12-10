// Video 07 (agent B): the x2 insert, over her shoulder. Everything drawn with the brush kit like video 05's s5 insert
// (gen05/locations/kitchen62: HandOnPaper / OtsBoy), but for kidX: her skin (#e2ad86), her pink pajama sleeve (pj86), her
// dark-brown hair + pink scrunchie, a pencil for the note and a ballpoint pen for the signature.
//   Hand86  = her right hand seen from above, lying in the table plane (1408 x 2304 px = 0.275 x 0.45 m), the pen / pencil
//             tip exactly at `tip`; the forearm (bare, then the pajama sleeve with a teal cuff) runs off the bottom-right.
//   OtsGirl = her head + right shoulder from behind-right ("lost profile": hair, the right ear, the cheek line with blush,
//             eyelashes looking down, the tip of the tongue at the corner of the mouth, the pink pajama shoulder).
import React, { useMemo } from "react";
import * as THREE from "three";
import { paintTex } from "../../../gen01/paint";
import { NoInk } from "../../../gen01/locations/house/kit";
import { B, INK, Pt } from "../../../gen01/locations/genz/draw";
import type { V3 } from "../../../../engine/camera";
import { UNTONE_GLSL } from "../../../../engine/tone";

const SKIN = "#e2ad86", HAIR = "#5e2f2a", TOP = "#f4b0cf", TRIM = "#7fd0c0", BLUSH = "#f0806a", EAR = "#d58d6f", SCRUNCH = "#ff5fa8";
const shadeOf = (c: string) => B.mix(c, "#6a4a52", 0.24);
const inkC = (g: CanvasRenderingContext2D, P: Pt[], w: number, seed: number) => B.outline(g, P, { w, seed, heavy: 0.7, k: 0.62, pieces: 2, over: 0.07, color: INK, jit: 0.22 });
function tube(a: Pt, b: Pt, wa: number, wb: number): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
}

// ---------------------------------------------------------------- the writing hand
export const HAND86 = { w: 1408, h: 2304, m: 0.275 };
export const HAND86_TIP: Pt = [300, 300];
export type WriteTool = "pencil" | "pen";
const handTex86 = (kind: WriteTool) => paintTex(`g07-hand-${kind}`, HAND86.w, HAND86.h, (g) => {
  const T = HAND86_TIP, d: Pt = [0.74, 0.67];
  const at = (u: number, v: number): Pt => [T[0] + u * d[0] - v * d[1], T[1] + u * d[1] + v * d[0]];
  const W = 46;
  const wrist = at(470, 40), dirA: Pt = [0.3, 0.95];
  const cuffAt: Pt = [wrist[0] + dirA[0] * 760, wrist[1] + dirA[1] * 760], elbow: Pt = [wrist[0] + dirA[0] * 2400, wrist[1] + dirA[1] * 2400];
  const arm = B.wobble(B.smooth([...tube(wrist, cuffAt, 238, 262)], true, 2), 2.5, 11, true);
  const sleeve = B.wobble(B.smooth([...tube(B.movePts([cuffAt], 0, 0)[0], elbow, 290, 340)], true, 2), 2.5, 13, true);
  const handP = B.wobble(B.smooth([at(190, -95), at(300, -150), at(430, -140), at(510, -60), at(510, 120), at(420, 185), at(290, 175), at(210, 110), at(165, 10)], true, 2), 3, 12, true);
  const ang = Math.atan2(d[1], d[0]);
  const index = B.blob(...at(205, -32), 112, 44, { nTop: 2.2, nBot: 2.2, rot: ang, wob: 0.05, seed: 13, n: 60 });
  const thumb = B.blob(...at(215, 70), 92, 42, { nTop: 2.2, nBot: 2.2, rot: ang - 0.55, wob: 0.05, seed: 14, n: 60 });
  for (const P of [arm, handP, index]) B.fill(g, B.movePts(P, 26, 34), "rgba(70,48,44,0.16)");
  const skin = (P: Pt[], w: number, seed: number, sh = 16) => { B.fill(g, P, SKIN); if (sh) B.flatShadow(g, P, shadeOf(SKIN), sh, sh * 1.25); inkC(g, P, w, seed); };
  B.fill(g, B.movePts(sleeve, 26, 34), "rgba(70,48,44,0.16)");
  skin(arm, W, 22, 18);
  // the pink pajama sleeve (candy dots), a teal cuff where it meets the arm
  B.fill(g, sleeve, TOP); B.flatShadow(g, sleeve, shadeOf(TOP), 14, 18);
  B.clip(g, sleeve, () => { for (let k = 0; k < 40; k++) { const t = k / 40, p: Pt = [cuffAt[0] + dirA[0] * 1700 * t + ((k * 97) % 7 - 3) * 40, cuffAt[1] + dirA[1] * 1700 * t + ((k * 53) % 5 - 2) * 50]; B.dab(g, p[0], p[1], 14, 14, "#fff4fa", 200 + k); } });
  inkC(g, sleeve, W, 24);
  B.stroke(g, B.smooth([[cuffAt[0] - 160, cuffAt[1] - 40], [cuffAt[0], cuffAt[1] + 20], [cuffAt[0] + 160, cuffAt[1] + 70]], false, 2), { w: 46, seed: 25, color: TRIM, taper: [0.1, 0.1] });
  skin(handP, W * 0.9, 23, 14); skin(thumb, W * 0.7, 24, 0);
  for (let k = 0; k < 3; k++) B.stroke(g, [at(290 + k * 6, -128 + k * 78), at(325 + k * 6, -112 + k * 78)], { w: W * 0.32, seed: 26 + k, color: INK, taper: [0.3, 0.4] });
  B.stroke(g, [at(440, 150), at(370, 168), at(300, 160)], { w: W * 0.3, seed: 30, color: INK, taper: [0.3, 0.3] });
  const L = 600, hw = kind === "pencil" ? 21 : 17;
  B.fill(g, B.movePts([at(70, -hw), at(L, -hw), at(L, hw), at(70, hw)], 14, 18), "rgba(70,48,44,0.2)");
  if (kind === "pencil") {
    const Y = "#f2c230", WOOD = "#e6c49a", FERR = "#c7a54a", RUB = "#ef8f98";
    B.fill(g, [at(70, -hw), at(L - 70, -hw), at(L - 70, hw), at(70, hw)], Y);
    B.stroke(g, [at(76, hw * 0.35), at(L - 72, hw * 0.35)], { w: 6, seed: 15, color: B.mix(Y, "#b08020", 0.5), taper: [0.05, 0.05] });
    B.fill(g, [at(0, 0), at(70, -hw), at(70, hw)], WOOD); B.fill(g, [at(0, 0), at(18, -5.5), at(18, 5.5)], "#3a3a40");
    B.fill(g, [at(L - 70, -hw - 2), at(L - 28, -hw - 2), at(L - 28, hw + 2), at(L - 70, hw + 2)], FERR);
    B.fill(g, B.wobble([at(L - 28, -hw), at(L + 4, -hw * 0.85), at(L + 10, 0), at(L + 4, hw * 0.85), at(L - 28, hw)], 1, 16, true), RUB);
    inkC(g, [at(-2, 0), at(70, -hw), at(L + 6, -hw), at(L + 12, 0), at(L + 6, hw), at(70, hw)], W * 0.5, 17);
    B.stroke(g, [at(70, -hw), at(70, hw)], { w: W * 0.3, seed: 18, color: INK });
  } else {
    // a plain ballpoint: white barrel, blue grip + cap, silver cone, a click button at the end (own design, no brand)
    B.fill(g, [at(90, -hw), at(L - 40, -hw), at(L - 40, hw), at(90, hw)], "#f6f3ea");
    B.fill(g, [at(90, -hw), at(250, -hw), at(250, hw), at(90, hw)], "#2d58b8");
    B.fill(g, [at(L - 160, -hw), at(L - 40, -hw), at(L - 40, hw), at(L - 160, hw)], "#2d58b8");
    B.fill(g, [at(0, 0), at(90, -hw), at(90, hw)], "#c9ced6"); B.fill(g, [at(0, 0), at(16, -4), at(16, 4)], "#1c2a5a");
    B.fill(g, [at(L - 40, -hw * 0.5), at(L + 8, -hw * 0.5), at(L + 8, hw * 0.5), at(L - 40, hw * 0.5)], "#d9dde4");
    inkC(g, [at(-2, 0), at(90, -hw), at(L - 40, -hw), at(L + 10, -hw * 0.5), at(L + 10, hw * 0.5), at(L - 40, hw), at(90, hw)], W * 0.5, 17);
    B.stroke(g, [at(90, -hw), at(90, hw)], { w: W * 0.3, seed: 18, color: INK });
    B.stroke(g, [at(250, -hw), at(250, hw)], { w: W * 0.25, seed: 19, color: INK });
  }
  skin(index, W * 0.7, 25, 0);
});

/** a drawn card's material: the texture's own colours on screen (the cast cards' untone path), x gain x tint, no lighting */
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
/** `tip` = world point on the paper where the pen touches, `rotY` = the paper's rotation (as in the NoteSheet), `lift` = metres above the paper */
export const Hand86: React.FC<{ tip: V3; rotY: number; kind: WriteTool; turn?: number; lift?: number; gain?: number; tint?: string }> = ({ tip, rotY, kind, turn = 0, lift = 0, gain = 0.97, tint = "#fff2e0" }) => {
  const mat = useMemo(() => spriteMat(handTex86(kind), gain, tint), [kind, gain, tint]);
  const W = HAND86.m, H = W * HAND86.h / HAND86.w, th = rotY + turn;
  const lx = (HAND86_TIP[0] / HAND86.w - 0.5) * W, ly = (0.5 - HAND86_TIP[1] / HAND86.h) * H;
  const ox = lx * Math.cos(th) - ly * Math.sin(th), oz = -(lx * Math.sin(th) + ly * Math.cos(th));
  return (
    <NoInk><mesh material={mat} position={[tip[0] - ox, tip[1] + 0.004 + lift, tip[2] - oz]} rotation={[-Math.PI / 2, 0, th]} renderOrder={3}>
      <planeGeometry args={[W, H]} />
    </mesh></NoInk>
  );
};

// ---------------------------------------------------------------- her head + shoulder from behind-right
export const OTSG = { w: 1700, h: 2200 };
export const OTSG_HEAD: Pt = [190, 470];
export const OTSG_R = 430;
const otsTexG = () => paintTex("g07-ots-girl", OTSG.w, OTSG.h, (g) => {
  const [cx, cy] = OTSG_HEAD, R = OTSG_R, W = 30;
  const torso = B.wobble(B.smooth([[-60, 1010], [60, 905], [200, 862], [420, 858], [620, 900], [790, 990], [900, 1120], [1000, 1400], [1100, 2300], [-60, 2300]], true, 2), 3, 40, true);
  const dots = (P: Pt[], seed: number) => B.clip(g, P, () => { for (let k = 0; k < 90; k++) B.dab(g, ((k * 211) % 1700), 880 + ((k * 137) % 1400), 15, 15, "#fff4fa", seed + k); });
  B.fill(g, torso, TOP); dots(torso, 300); B.flatShadow(g, torso, shadeOf(TOP), 18, 22); inkC(g, torso, W, 43);
  // neck + round collar (teal trim)
  const neck = B.wobble(B.smooth([[cx - 90, cy + 300], [cx + 250, cy + 290], [cx + 270, 880], [cx - 70, 885]], true, 2), 2, 47, true);
  B.fill(g, neck, SKIN); B.flatShadow(g, neck, shadeOf(SKIN), 0, -40); inkC(g, neck, W * 0.8, 48);
  B.stroke(g, [[cx - 110, 880], [cx + 90, 902], [cx + 300, 872]], { w: W * 1.3, seed: 49, color: TRIM, taper: [0.1, 0.1] });
  // the head, then a mass of dark hair over the back / top and down behind the ear; the pink scrunchie low at the back
  const head = B.blob(cx, cy, R, R * 0.98, { nTop: 2.15, nBot: 2.35, egg: -0.05, rot: 0.12, wob: 0.01, seed: 51, n: 160 });
  B.fill(g, head, SKIN);
  const hair: Pt[] = B.smooth([[cx - R - 80, cy - R - 80], [cx + R + 60, cy - R - 60], [cx + R - 20, cy - 250], [cx + 330, cy - 90], [cx + 280, cy + 60], [cx + 250, cy + 240], [cx + 160, cy + 380], [cx + 30, cy + 430], [cx - 160, cy + 420], [cx - R - 80, cy + 400]], true, 2);
  B.clip(g, head, () => {
    B.fill(g, hair, HAIR);
    B.flatShadow(g, hair, B.mix(HAIR, "#2a1410", 0.35), 0, 30);
    const r = B.rng(52), crown: Pt = [cx - 40, cy - 330];
    for (let i = 0; i < 80; i++) {                                 // long strands sweeping from the crown to the nape
      const a = (0.3 + r() * 2.6), rr = 70 + r() * 360, p: Pt = [crown[0] + Math.cos(a) * rr * 0.6 - 60, crown[1] + 40 + r() * 60];
      B.stroke(g, [p, [p[0] + (r() - 0.5) * 40, p[1] + 230 + r() * 260]], { w: 8, seed: 60 + i, color: B.mix(HAIR, "#150805", 0.3 + r() * 0.2), taper: [0.3, 0.6] });
    }
    B.dab(g, cx + 372, cy + 150, 52, 34, B.rgba(BLUSH, 0.55), 53, -0.4);
    for (const [x, y] of [[cx + 352, cy + 122], [cx + 384, cy + 112], [cx + 366, cy + 160]] as Pt[]) B.dab(g, x, y, 6, 5, "#b86a4a", x);
  });
  B.stroke(g, B.smooth([[cx + 330, cy - 90], [cx + 280, cy + 60], [cx + 250, cy + 240], [cx + 160, cy + 380], [cx + 30, cy + 430]], false, 2), { w: W * 0.45, seed: 54, color: INK, taper: [0.2, 0.3] });
  inkC(g, head, W * 1.05, 55);
  // the pink scrunchie round the back of the ponytail (left edge of the texture)
  const scr = B.blob(cx - 330, cy + 350, 95, 72, { seed: 70, wob: 0.06, n: 40 });
  B.fill(g, scr, SCRUNCH); B.flatShadow(g, scr, B.mix(SCRUNCH, "#7a1f4a", 0.35), 10, 14); inkC(g, scr, W * 0.8, 71);
  // eyelashes looking down at the paper, the tip of the nose, the TONGUE poking out at the corner of the mouth
  for (let k = 0; k < 3; k++) B.stroke(g, [[cx + R - 26, cy + 4 + k * 17], [cx + R + 30 + k * 7, cy + 26 + k * 22]], { w: 11, seed: 56 + k, color: INK, taper: [0.15, 0.6] });
  const nose = B.blob(cx + R - 2, cy + 112, 22, 24, { wob: 0.05, seed: 59, n: 40 });
  B.fill(g, nose, SKIN); B.stroke(g, B.arcPts(cx + R - 2, cy + 112, 22, 24, -1.3, 1.5, 20), { w: W * 0.5, seed: 61, color: INK, taper: [0.2, 0.2] });
  const tongue = B.blob(cx + R + 14, cy + 218, 52, 32, { nTop: 2.1, nBot: 2.1, rot: 0.25, wob: 0.03, seed: 75, n: 40 });
  B.fill(g, tongue, "#e8707e"); B.stroke(g, [[cx + R - 20, cy + 218], [cx + R + 56, cy + 222]], { w: 6, seed: 76, color: "#a8404e", taper: [0.2, 0.2] });
  inkC(g, tongue, W * 0.55, 77);
  const ear = B.blob(cx + 300, cy + 40, 74, 112, { nTop: 2.2, nBot: 2.0, rot: -0.18, wob: 0.03, seed: 62, n: 70 });
  B.fill(g, ear, SKIN); B.dab(g, cx + 306, cy + 46, 40, 66, B.rgba(EAR, 0.9), 63, -0.18);
  inkC(g, ear, W * 0.85, 64);
  B.stroke(g, B.smooth([[cx + 286, cy - 30], [cx + 318, cy - 6], [cx + 322, cy + 50], [cx + 300, cy + 96]], false, 2), { w: W * 0.45, seed: 65, color: INK, taper: [0.3, 0.4] });
});
const _o = new THREE.Object3D();
/** her head + shoulder: a card facing the camera position `cam`, centred at `pos`, `h` m tall */
export const OtsGirl: React.FC<{ pos: V3; cam: V3; h: number; gain?: number; tint?: string }> = ({ pos, cam, h, gain = 0.95, tint = "#fff2e0" }) => {
  const mat = useMemo(() => spriteMat(otsTexG(), gain, tint), [gain, tint]);
  _o.position.set(...pos); _o.up.set(0, 1, 0); _o.lookAt(cam[0], cam[1], cam[2]);
  const q = _o.quaternion.clone();
  return (
    <NoInk><mesh material={mat} position={pos} quaternion={q} renderOrder={4}>
      <planeGeometry args={[h * OTSG.w / OTSG.h, h]} />
    </mesh></NoInk>
  );
};
