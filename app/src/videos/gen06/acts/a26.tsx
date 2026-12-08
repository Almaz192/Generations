// Video 06 act file — owner: agent E (only writer). Gen Alpha, Christmas Eve 2026, the kitchen table (frames via B / T beats only):
//   s13  [s13, s14)    era change (e15 -> e26): front, Alpha writes "Dear Santa," by hand, concentrated; cookies cooling, candle,
//                       cards, the little tree through the doorway. Slow push.
//   s14  [s14, s14b)   over his shoulder (the sheet lies turned TO HIM): the handwriting appears under the pen tip in time with
//                       the words: "1. PS5 ........ $599.99" at "PlayStation", "2. GTA 6 ....... $79.99" at "GTA".
//   s14b [s14b, s15)   s14ba: his tablet on its stand: our own game poster (a sunny palm-tree city at sunset); s14bb: his dreamy
//                       face lit by it, slow push.
//   s15  [s15, s16)    s15a: the bottom of the letter: "TOTAL: $679.98" written, underlined twice; s15b: Alpha leans back, smug.
//   s16  [s16, s17)    Grandpa (our Boomer, ~70) holds the letter (turned to him), squints, takes his glasses off and brings the
//                       sheet close on "twice": shock.
// PAPER RULE (owner): every sheet / screen is turned to the person using it; close-ups over his shoulder (drawn head sprite).
import React from "react";
import type { Shot, Dof } from "../../../engine/Stage";
import type { CamKey, V3 } from "../../../engine/camera";
import { dolly, glide } from "../../../engine/camera";
import { Card, mpuOf } from "../../../engine/cast";
import { POSE_FRAMES } from "../../../engine/crowd";
import * as INK_MOD from "../../../../../characters/styles/inkcolor.js";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { clamp01, lerp3 } from "./common";
import { Kitchen26, K26, TabletStand, TABLET, Letter, HandPen, OtsAlpha, sheetPoint, SHEET, SEGS, ruleY, posterTex, paperTex, inkTex } from "../locations/e26";
import * as THREE from "three";

void POSE_FRAMES;
const INK = INK_MOD as unknown as { POSES: Record<string, string[]>; EXPRS_ALL: string[]; anchors: (gen: unknown, pose: string) => Record<string, [number, number]> };
const aPose = (want: string, fb: string) => (INK.POSES.alpha.includes(want) ? want : fb);
const aExpr = (want: string, fb: string) => (INK.EXPRS_ALL.includes(want) ? want : fb);
const bPose = (want: string, fb: string) => (INK.POSES.boomer.includes(want) ? want : fb);

type Cam = { cam: CamKey[]; dof: Dof };
const G26 = ERA_GRADE.e26;
const base = (id: string, from: number, to: number, c: Cam, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: c.cam, dof: c.dof, look: "interior", grade: G26, bloom: 0.6, scene, ...extra });

const S13 = B.s13, S14 = B.s14, S14B = B.s14b, S15 = B.s15, S16 = B.s16, S17 = B.s17;
/** s14b: the poster on the tablet until just before "thirteen", then his face */
const S14BB = S14B + 38;

// ================================================================ Alpha at the table (card maths from video 04 / 05: desk anchor on the table top)
const ALPHA_S = 0.78;
const mpuA = mpuOf("alpha", undefined, ALPHA_S);
const TOP = K26.table.top, AX = K26.alphaX, AZ = K26.alphaZ;
const A_WRITE = aPose("penWrite", "deskStare"), A_WRITE_B = aPose("penWriteB", A_WRITE);
const A_LEAN = aPose("leanBack", aPose("handsBehindHead", A_WRITE));
const A_DREAM = aPose("tabletDream", aPose("deskStare", A_WRITE));
const ALPHA_POS: V3 = [AX, TOP - (500 - 440) * mpuA, AZ];
const alphaFace = (cx = 142, cy = 321): V3 => [ALPHA_POS[0] + (cx - 150) * mpuA, ALPHA_POS[1] + (500 - cy) * mpuA, ALPHA_POS[2]];
const FACE = alphaFace();
const LIGHT_A = K26.light.alpha;
/** the card's pen (penWrite pen anchor (133, 438)) in the world */
const PEN_CARD: V3 = [ALPHA_POS[0] + (133 - 150) * mpuA, TOP, AZ];

// ================================================================ the letter on the table
/** the sheet lies in front of him, turned to him: top edge away (+z) and a little toward his left (+x), a right-hander's tilt */
const TILT = 0.24, LROT = Math.PI + TILT;
// the sheet: its near-him edge (v = SHEET.h) 4 cm in front of his card plane, the middle toward his right hand
const LP: V3 = (() => {
  const mid = sheetPoint(SHEET.w / 2, SHEET.h, [0, TOP, 0], LROT, 0);          // middle of the near edge, relative to the centre
  return [AX - 0.075 - mid[0], TOP, AZ + 0.045 - mid[2]];
})();
const sp = (u: number, v: number, lift = 0.0031): V3 => sheetPoint(u, v, LP, LROT, lift);

/** the writing schedule: [from, to] frames per segment (SEGS order: Dear Santa / PS5 / GTA / dashes / TOTAL / underline 1 / underline 2) */
const SCHED: [number, number][] = [
  [B.wrote - 4, S14 - 3],
  [B.playstation - 3, B.playstation + 26],
  [B.gta - 4, B.gta + 19],
  [B.gta + 21, S14B - 1],
  [B.total - 2, B.total + 15],
  [B.total + 15, B.total + 20],
  [B.total + 20, B.total + 24],
];
const prog = (f: number, k: number) => { const [a, b] = SCHED[k]; return clamp01((f - a) / (b - a)); };
const reveal = (f: number) => SCHED.map((_, k) => prog(f, k));
/** pen tip in design px of the sheet: along the segment's baseline with a little writing zig-zag */
function tipPx(k: number, r: number, f: number): [number, number] {
  const s = SEGS[k];
  if (!s) return [200, ruleY(0)];
  const x = s.x0 + 8 + r * (s.x1 - s.x0 - 14);
  const mid = (s.v0 + s.v1) / 2;
  const isUnder = k >= 5;
  return [x, isUnder ? mid : s.v1 - 18 - 10 * Math.abs(Math.sin(f * 1.7 + r * 20))];
}
/** where the pen is at frame f: writing along the active segment, else gliding (lifted) from the last one to the next */
function penAt(f: number): { tip: V3; writing: boolean } {
  paperTex(); inkTex();
  let last = -1;
  for (let k = 0; k < SCHED.length; k++) if (f >= SCHED[k][0]) last = k;
  if (last < 0) { const [u, v] = tipPx(0, 0, 0); return { tip: sp(u, v), writing: false }; }
  const [a, b] = SCHED[last];
  if (f <= b) { const [u, v] = tipPx(last, prog(f, last), f); return { tip: sp(u, v), writing: true }; }
  const nx = SCHED[last + 1];
  const [u0, v0] = tipPx(last, 1, f);
  if (!nx) return { tip: sp(u0, v0), writing: false };
  const [u1, v1] = tipPx(last + 1, 0, f);
  const t = clamp01((f - b) / Math.max(1, nx[0] - b)), e = glide(t);
  void a;
  const p = sp(u0 + (u1 - u0) * e, v0 + (v1 - v0) * e);
  return { tip: [p[0], p[1] + 0.014 * Math.sin(Math.PI * t), p[2]], writing: false };
}

// ================================================================ over-the-shoulder cameras (video 05 maths) + the head sprite
type Ots = { pos: V3; f: V3; r: V3; u: V3 };
function camOts(target: V3, dist: number, side: number, yaw = TILT, pitch = 0.9): Ots {
  const f: V3 = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const r: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)];                         // screen-right = his right
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { pos: [target[0] - f[0] * dist + r[0] * side, target[1] - f[1] * dist, target[2] - f[2] * dist + r[2] * side], f, r, u };
}
/** the head + shoulder card in the foreground, placed along the mid camera's ray so the head centre lands at `head` px (1080 x 1920) */
function otsCard(c: Ots, head: [number, number] = [-70, 820], fovDeg = 38, pxPerTex = 0.8, dS = 0.42) {
  const tanV = Math.tan((fovDeg / 2) * Math.PI / 180), tanH = tanV * 1080 / 1920;
  const TEXW = 1700, TEXH = 2200, HX = 190, HY = 470;
  const h = (TEXH * pxPerTex / 1920) * 2 * dS * tanV;
  const cx = head[0] + (TEXW / 2 - HX) * pxPerTex, cy = head[1] + (TEXH / 2 - HY) * pxPerTex;
  const nx = (cx - 540) / 540, ny = -(cy - 960) / 960;
  const pos = [0, 1, 2].map((i) => c.pos[i] + dS * (c.f[i] + nx * tanH * c.r[i] + ny * tanV * c.u[i])) as V3;
  return { pos, cam: c.pos, h };
}

// s14: the middle of the list: row 1-2 area
const D14 = sp(330, ruleY(2.5));
const O14a = camOts(D14, 0.68, -0.03, TILT, 1.08), O14b = camOts(D14, 0.58, 0.03, TILT, 1.08), O14m = camOts(D14, 0.63, 0, TILT, 1.08);
const SP14 = otsCard(O14m, [-520, 1260]);
const L14 = sp(340, ruleY(4.0));
// s15a: the bottom of the list (TOTAL)
const D15 = sp(330, ruleY(5.8));
const O15a = camOts(D15, 0.8, -0.02), O15b = camOts(D15, 0.66, 0.025), O15m = camOts(D15, 0.73, 0);
const SP15 = otsCard(O15m, [-340, 860]);

// ================================================================ the tablet (on its stand, to his left, screen turned to him)
const TAB_POS: V3 = [AX + 0.36, TOP, AZ + 0.36];
const TAB_ROT = Math.atan2(AX - TAB_POS[0], AZ - TAB_POS[2]);
const TAB_TILT = 0.32;
const TAB_C: V3 = (() => {                                                  // centre of the screen in the world
  const ly = 0.014 + (TABLET.h / 2) * Math.cos(TAB_TILT), lz = 0.02 - (TABLET.h / 2) * Math.sin(TAB_TILT) + TABLET.t / 2 - 0.004;
  return [TAB_POS[0] + lz * Math.sin(TAB_ROT), TAB_POS[1] + ly, TAB_POS[2] + lz * Math.cos(TAB_ROT)];
})();
const TAB_N: V3 = [Math.sin(TAB_ROT) * Math.cos(TAB_TILT), Math.sin(TAB_TILT), Math.cos(TAB_ROT) * Math.cos(TAB_TILT)];
const Tablet: React.FC<{ glow?: number }> = ({ glow = 1 }) => {
  const mat = React.useMemo(() => new THREE.MeshBasicMaterial({ map: posterTex(), toneMapped: false }), []);
  mat.color.setScalar(1.0 * glow);
  return (
    <>
      <TabletStand pos={TAB_POS} rotY={TAB_ROT} tilt={TAB_TILT} screen={mat} />
      <pointLight position={[TAB_C[0] + TAB_N[0] * 0.12, TAB_C[1] + TAB_N[1] * 0.12, TAB_C[2] + TAB_N[2] * 0.12]} color="#ffb48a" intensity={0.2 * glow} distance={1.2} decay={2} />
    </>
  );
};
// s14ba: over his shoulder, the camera a little left of his head so the poster fills the frame; slow push
const O14t = (d: number, side: number): Ots => {
  // aim along the tablet's normal reversed, a bit from behind-right of him: yaw so we look toward the tablet centre
  const yaw = Math.atan2(TAB_C[0] - (AX - 0.2), TAB_C[2] - (AZ - 0.5));
  return camOts(TAB_C, d, side, yaw, 0.5);
};
const O14ta = O14t(0.8, -0.02), O14tb = O14t(0.7, 0.015), O14tm = O14t(0.75, 0);
const SP14t = otsCard(O14tm, [-330, 1520], 36, 0.62);

// ================================================================ Grandpa (our Boomer, ~70): stands by the table's end, the window behind him
const GP: V3 = [0.52, 0, 0.05];
const mpuG = mpuOf("boomer", undefined, 1);
const G_FACE: V3 = [GP[0], GP[1] + (500 - 215) * mpuG, GP[2]];
const G_READ = bPose("readLetter", "default"), G_GLASSES = bPose("glassesOff", G_READ);
const LIGHT_G = K26.light.grandpa;
/** Christmas-sweater colours (our main-cast Boomer): a red cardigan over a cream shirt */
const GRANDPA_COLORS = { top: "#b8332e", tee: "#f6efe0" };

// ================================================================ shots
export function act26(): Shot[] {
  const alphaCard = (f: number, pose: string, expr: string, look = 0, extra: Record<string, unknown> = {}) => (
    <Card gen="alpha" pos={ALPHA_POS} scale={ALPHA_S} shadow={0} pose={pose} expr={expr} look={look} extra={extra} {...LIGHT_A} />
  );
  const lt = (f: number) => <Letter pos={LP} rotY={LROT} reveal={reveal(f)} />;

  // ---- s13: front, slow push; the doorway tree on the left, cookies cooling behind him
  const c13: Cam = {
    cam: [{ f: S13, pos: dolly([-0.25, 1.45, 3.3], [-0.45, 1.4, 2.9], S13, S14, glide), look: dolly([-1.0, 1.0, -0.4], [-0.92, 0.99, -0.4], S13, S14, glide), fov: 44 }],
    dof: { blur: 6, focus: FACE },
  };
  // ---- s14: over his shoulder, the sheet turned to him; one slow push + a drift
  const c14: Cam = {
    cam: [{ f: S14, pos: dolly(O14a.pos, O14b.pos, S14, S14B + 2, glide), look: L14, fov: 38 }],
    dof: { blur: 3, focus: D14 },
  };
  // ---- s14b: the tablet (over his shoulder), then his face
  const c14a: Cam = {
    cam: [{ f: S14B, pos: dolly(O14ta.pos, O14tb.pos, S14B, S14BB + 2, glide), look: TAB_C, fov: 36 }],
    dof: { blur: 4, focus: TAB_C },
  };
  const c14b: Cam = {
    cam: [{ f: S14BB, pos: dolly([-0.62, 1.3, 2.35], [-0.76, 1.25, 1.85], S14BB, S15, glide), look: dolly([-0.8, 1.08, -0.3], [-0.82, 1.17, -0.3], S14BB, S15, glide), fov: 32 }],
    dof: { blur: 6, focus: FACE },
  };
  // ---- s15a: over his shoulder on the total (1 s), s15b: he leans back, smug (1 s)
  const S15M = S15 + 30;
  const c15a: Cam = {
    cam: [{ f: S15, pos: dolly(O15a.pos, O15b.pos, S15, S15M + 2, glide), look: D15, fov: 38 }],
    dof: { blur: 3, focus: D15 },
  };
  const c15b: Cam = {
    cam: [{ f: S15M, pos: dolly([-0.5, 1.3, 2.4], [-0.62, 1.28, 2.1], S15M, S16, glide), look: [-0.82, 1.14, -0.3], fov: 33 }],
    dof: { blur: 6, focus: FACE },
  };
  // ---- s16: Grandpa
  // one camera, one slow push; it holds still around the pose swap (glasses off, sheet to the face) so the swap reads as one action
  const SW = T.at("read");
  const push16 = (f: number) => 0.5 * glide((f - S16) / (SW - 4 - S16)) + 0.5 * glide((f - (SW + 6)) / (S17 - (SW + 6)));
  const at16 = (a: V3, b: V3) => (f: number): V3 => lerp3(a, b, push16(f));
  const c16: Cam = {
    cam: [{ f: S16, pos: at16([0.34, 1.45, 3.3], [0.5, 1.38, 2.7]), look: at16([0.6, 1.1, 0.0], [0.6, 1.2, 0.0]), fov: 34 }],
    dof: { blur: 6, focus: G_FACE },
  };

  const hand = (f: number, O: { cam: V3; pos: V3; h: number }) => { const p = penAt(f); void O; return <HandPen tip={p.tip} facing={LROT} turn={-0.38} {...LIGHT_A} />; };

  return [
    base("s13", S13, S14, c13, ({ f }) => (<>
      <Kitchen26 f={f} />
      {lt(f)}
      {alphaCard(f, Math.floor((f - S13) / 5) % 2 ? A_WRITE_B : A_WRITE, "neutral", 0, { down: 0.8 })}
    </>), { xfade: ERA_XFADE, grade: eraGradeIn("e26", "e15", S13) }),
    base("s14", S14, S14B, c14, ({ f }) => (<>
      <Kitchen26 f={f} chair={false} />
      {lt(f)}
      {hand(f, SP14)}
      <OtsAlpha pos={SP14.pos} cam={SP14.cam} h={SP14.h} {...LIGHT_A} />
    </>)),
    base("s14ba", S14B, S14BB, c14a, ({ f }) => (<>
      <Kitchen26 f={f} chair={false} tablet={<Tablet />} />
      {lt(f)}
      <HandPen tip={penAt(S14B - 1).tip} facing={LROT} turn={-0.38} {...LIGHT_A} />
      <OtsAlpha pos={SP14t.pos} cam={SP14t.cam} h={SP14t.h} {...LIGHT_A} />
    </>)),
    base("s14bb", S14BB, S15, c14b, ({ f }) => (<>
      <Kitchen26 f={f} tablet={<Tablet />} />
      {lt(f)}
      {alphaCard(f, A_DREAM, aExpr("serene", "happy"), 0.5, { down: 0.35, screenGlow: 0.5 })}
    </>)),
    base("s15a", S15, S15 + 30, c15a, ({ f }) => (<>
      <Kitchen26 f={f} chair={false} tablet={<Tablet glow={0.8} />} />
      {lt(f)}
      {hand(f, SP15)}
      <OtsAlpha pos={SP15.pos} cam={SP15.cam} h={SP15.h} {...LIGHT_A} />
    </>)),
    base("s15b", S15 + 30, S16, c15b, ({ f }) => (<>
      <Kitchen26 f={f} tablet={<Tablet glow={0.8} />} />
      {lt(f)}
      {alphaCard(f, A_LEAN, aExpr("smug", "happy"), 0)}
    </>)),
    base("s16", S16, S17, c16, ({ f }) => (<>
      <Kitchen26 f={f} chair={false} tablet={<Tablet glow={0.8} />} />
      {lt(f)}
      <Card gen="boomer" pos={GP} shadow={0.8} pose={f < SW ? G_READ : G_GLASSES} expr={f < T.at("total") - 3 ? "confused" : "shock"} look={0} colors={GRANDPA_COLORS} {...LIGHT_G} />
    </>)),
  ];
}
