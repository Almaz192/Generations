// Gen Z locations: shared brush helpers (everything drawn goes through characters/brush.js), the $NUGGET mascot, hearts,
// confetti, the thumb / holding hand and the STAFF badge. All functions are deterministic (seeded) and draw in design
// units on a pre-scaled Canvas2D context.
import * as BRUSH_MOD from "../../../../../../characters/brush.js";
import { DISPLAY, HAND } from "../../../../engine/fonts";

export type Pt = [number, number];
type Brush = {
  roundPoly: (pts: Pt[], r: number | number[], step?: number) => Pt[];
  wobble: (pts: Pt[], amp: number, seed: number, closed?: boolean) => Pt[];
  fill: (g: CanvasRenderingContext2D, pts: Pt[], color: string, dx?: number, dy?: number) => void;
  outline: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  stroke: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  dab: (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, seed?: number, rot?: number, wob?: number) => void;
  blob: (cx: number, cy: number, a: number, b: number, o?: Record<string, unknown>) => Pt[];
  rng: (seed: number) => () => number;
  smooth: (pts: Pt[], closed?: boolean, step?: number) => Pt[];
  arcPts: (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n?: number, rot?: number) => Pt[];
  rotPts: (pts: Pt[], a: number, cx: number, cy: number) => Pt[];
  movePts: (pts: Pt[], dx: number, dy: number) => Pt[];
  scalePts: (pts: Pt[], k: number | [number, number], cx: number, cy: number) => Pt[];
  clip: (g: CanvasRenderingContext2D, pts: Pt[], fn: () => void) => void;
  flatShadow: (g: CanvasRenderingContext2D, pts: Pt[], color: string, lx: number, ly: number) => void;
  mix: (a: string, b: string, t: number) => string;
  rgba: (c: string, a: number) => string;
};
export const B = BRUSH_MOD as unknown as Brush;
export { DISPLAY, HAND };

export const INK = "#2c1a12";
export const PAPER = "#fbf5e6";
export const SKIN = "#c98e68";       // Gen Z skin (inkcolor COL.z.skin)
export const SLEEVE = "#b6a3e8";     // Gen Z top
export const CASE_PINK = "#f28fb2";  // her phone (inkcolor COL.z.prop)
export const C = {
  pink: "#ff5fa2", hot: "#ff3d8b", lav: "#b9a2ff", purple: "#7a4cff", mint: "#5fe0b4", green: "#38d97a", red: "#ff4a3d",
  gold: "#ffc93a", nugget: "#e9a23b", crust: "#c97a26", crumb: "#f6c76a", navy: "#17132b", navy2: "#221c3d", grey: "#9b97ad",
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const easeIn = (u: number) => clamp01(u) ** 3;
export const smoothstep = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
/** overshoot pop 0 -> 1 (back-out) */
export const pop = (u: number, s = 2.4) => { if (u <= 0) return 0; if (u >= 1) return 1; const x = u - 1; return 1 + x * x * ((s + 1) * x + s); };
/** 0..1 hash */
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** a slightly wonky rounded rectangle (points) */
export const rrect = (x: number, y: number, w: number, h: number, r: number, seed = 1, wob = 0.8): Pt[] =>
  wob ? B.wobble(B.roundPoly(rect(x, y, w, h), r), wob, seed) : B.roundPoly(rect(x, y, w, h), r);

/** filled brush panel with an optional ink outline */
export function panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string,
  o: { ink?: string | null; lw?: number; seed?: number; wob?: number; k?: number } = {}) {
  const { ink = INK, lw = 3, seed = 1, wob = 0.8, k = 0.35 } = o;
  const P = rrect(x, y, w, h, r, seed, wob);
  B.fill(g, P, fill);
  if (ink) B.outline(g, P, { w: lw, seed: seed + 0.5, color: ink, k });
  return P;
}

export type TextOpts = { size: number; font?: string; color?: string; align?: CanvasTextAlign; base?: CanvasTextBaseline; ink?: string | null; lw?: number; alpha?: number; rot?: number; maxW?: number };
/** channel-font text, optionally with a round ink outline behind it (titles, stickers) */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextOpts) {
  const { size, font = HAND, color = INK, align = "left", base = "middle", ink = null, lw = size * 0.16, alpha = 1, rot = 0, maxW } = o;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y); if (rot) g.rotate(rot);
  g.font = `${size}px "${font}"`; g.textAlign = align; g.textBaseline = base;
  if (ink) { g.lineJoin = "round"; g.miterLimit = 2; g.lineWidth = lw * 2; g.strokeStyle = ink; maxW ? g.strokeText(s, 0, 0, maxW) : g.strokeText(s, 0, 0); }
  g.fillStyle = color; maxW ? g.fillText(s, 0, 0, maxW) : g.fillText(s, 0, 0);
  g.restore();
}
export const textW = (g: CanvasRenderingContext2D, s: string, size: number, font = HAND) => { g.save(); g.font = `${size}px "${font}"`; const w = g.measureText(s).width; g.restore(); return w; };

/** hand-drawn heart centred at x, y, half-width r */
export function heartPts(x: number, y: number, r: number, rot = 0, seed = 1): Pt[] {
  const P: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2, hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    P.push([x + (hx / 16) * r, y + (hy / 16) * r + r * 0.1]);
  }
  const R = rot ? B.rotPts(P, rot, x, y) : P;
  return B.wobble(R, r * 0.03, seed);
}
export function heart(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, seed = 1, rot = 0, lw = Math.max(1.5, r * 0.16)) {
  const P = heartPts(x, y, r, rot, seed);
  B.fill(g, P, color);
  B.outline(g, P, { w: lw, seed: seed + 2, color: INK, k: 0.4 });
}

/** a brush star / sparkle (4 points) */
export function sparkle(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, seed = 1) {
  const P: Pt[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.28 : r; P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  const S = B.wobble(B.smooth(P, true, 1), r * 0.03, seed);
  B.fill(g, S, color); B.outline(g, S, { w: Math.max(1.2, r * 0.12), seed: seed + 1, color: INK, k: 0.3 });
}

/** confetti burst: n pieces launched from (x, y) at local frame t (0 = launch), falling with gravity */
export function confetti(g: CanvasRenderingContext2D, x: number, y: number, t: number, o: { n?: number; spread?: number; seed?: number; scale?: number; colors?: string[] } = {}) {
  if (t < 0) return;
  const { n = 46, spread = 1, seed = 7, scale = 1, colors = [C.pink, C.gold, C.mint, C.lav, "#4fc3ff", "#ff8a3d"] } = o;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (hash(i, seed) - 0.5) * Math.PI * 1.5 * spread, v = (7 + 11 * hash(i, seed + 1)) * scale;
    const px = x + Math.cos(a) * v * t * 0.9 + Math.sin(t * 0.25 + i) * 4 * scale;
    const py = y + Math.sin(a) * v * t + 0.42 * scale * t * t;
    const rot = t * (0.15 + 0.3 * hash(i, seed + 2)) + i, col = colors[i % colors.length];
    const w = (5 + 6 * hash(i, seed + 3)) * scale, h = w * (0.45 + 0.4 * hash(i, seed + 4));
    const squash = Math.abs(Math.cos(t * 0.3 + i));
    g.save(); g.translate(px, py); g.rotate(rot);
    if (i % 3 === 0) B.dab(g, 0, 0, w * 0.55, w * 0.55 * Math.max(0.2, squash), col, i + seed);
    else B.fill(g, B.wobble(rect(-w / 2, -h / 2 * Math.max(0.15, squash), w, h * Math.max(0.15, squash)), 0.4, i), col);
    g.restore();
  }
}

// ---------------------------------------------------------------- $NUGGET
export type NuggetPose = { bounce?: number; lean?: number; arms?: number; legs?: number; eye?: number; mood?: "happy" | "sad" | "dead"; boil?: number; chain?: boolean };
/** the $NUGGET mascot: a goofy chicken nugget with googly button eyes, tiny arms and legs. (x, y) = body centre,
 *  s = scale (body ~120 x 100 units at s = 1). bounce: squash/stretch -1..1, lean radians, arms/legs 0..1 phase. */
export function nugget(g: CanvasRenderingContext2D, x: number, y: number, s: number, p: NuggetPose = {}) {
  const { bounce = 0, lean = 0, arms = 0, legs = 0, eye = 0, mood = "happy", boil = 0, chain = true } = p;
  const sd = 31 + boil * 5.3;
  g.save();
  g.translate(x, y); g.rotate(lean); g.scale(s * (1 - bounce * 0.08), s * (1 + bounce * 0.1));
  const lw = 4.2;
  // legs (behind the body): thin brush legs with chunky sneakers
  for (const side of [-1, 1]) {
    const kick = side * Math.sin(legs * Math.PI * 2) * 12, lift = Math.max(0, Math.sin(legs * Math.PI * 2 * side)) * 10;
    const hx = side * 24, hy = 40, fx = hx + kick * 0.6 + side * 4, fy = 82 - lift;
    B.stroke(g, [[hx, hy], [hx + kick * 0.3 + side * 2, 62 - lift * 0.4], [fx, fy]], { w: 5.2, seed: sd + side, color: INK, taper: [0.05, 0.05] });
    const shoe = B.blob(fx + side * 7, fy + 4, 13, 7.5, { seed: sd + 3 + side, wob: 0.05, rot: side * 0.12 });
    B.fill(g, shoe, "#ffffff"); B.fill(g, B.blob(fx + side * 7, fy + 8, 13, 3.4, { seed: sd + 5 + side, wob: 0.05 }), C.red);
    B.outline(g, shoe, { w: 2.6, seed: sd + 6 + side, color: INK, k: 0.3 });
  }
  // arms: little brush arms waving (arms 0..1 = down .. up)
  for (const side of [-1, 1]) {
    const up = mood === "happy" ? clamp01(arms + (side > 0 ? 0.15 : 0)) : 0.1, a = side > 0 ? -0.2 - up * 1.3 : Math.PI + 0.2 + up * 1.3;
    const sx = side * 52, sy = 2, ex = sx + Math.cos(a) * 26, ey = sy + Math.sin(a) * 26;
    B.stroke(g, [[sx, sy], [(sx + ex) / 2 + side * 3, (sy + ey) / 2 + 3], [ex, ey]], { w: 5, seed: sd + 9 + side, color: INK, taper: [0.05, 0.1] });
    B.dab(g, ex + Math.cos(a) * 4, ey + Math.sin(a) * 4, 6.5, 6, C.crumb, sd + 11 + side);
    B.outline(g, B.blob(ex + Math.cos(a) * 4, ey + Math.sin(a) * 4, 6.5, 6, { seed: sd + 12 + side, wob: 0.08 }), { w: 2, seed: sd + 13 + side, color: INK });
  }
  // body: a lumpy nugget (superellipse + low-frequency lumps), crust ring + lighter top + crumbs
  const body = B.wobble(B.blob(0, 0, 60, 50, { nTop: 2.6, nBot: 2.4, egg: -0.06, asym: 0.04, wob: 0.035, seed: sd }), 2.2, sd + 1);
  B.fill(g, body, mood === "dead" ? "#b98a4c" : C.crust);
  const top = B.wobble(B.blob(-3, -5, 52, 41, { nTop: 2.5, nBot: 2.3, wob: 0.05, seed: sd + 2 }), 1.6, sd + 3);
  B.fill(g, top, mood === "dead" ? "#c9a064" : C.nugget);
  const r = B.rng(sd + 4);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 44, cx = Math.cos(a) * d * 1.05, cy = Math.sin(a) * d * 0.85;
    B.dab(g, cx, cy, 1.6 + r() * 2.6, 1.2 + r() * 2, r() < 0.55 ? C.crumb : C.crust, sd + 20 + i, r() * 3);
  }
  B.outline(g, body, { w: lw, seed: sd + 5, color: INK, k: 0.5, heavy: 1.3 });
  // googly button eyes (different sizes), loose pupils
  const eyes: [number, number, number][] = [[-20, -14, 17], [19, -16, 14.5]];
  eyes.forEach(([ex, ey, er], i) => {
    const P = B.blob(ex, ey, er, er * 0.96, { seed: sd + 40 + i, wob: 0.05 });
    B.fill(g, P, "#ffffff"); B.outline(g, P, { w: 2.8, seed: sd + 42 + i, color: INK, k: 0.3 });
    if (mood === "dead") {
      const k = er * 0.45;
      B.stroke(g, [[ex - k, ey - k], [ex + k, ey + k]], { w: 3, seed: sd + 44 + i, color: INK, taper: [0.1, 0.1] });
      B.stroke(g, [[ex + k, ey - k], [ex - k, ey + k]], { w: 3, seed: sd + 46 + i, color: INK, taper: [0.1, 0.1] });
    } else {
      const ang = eye * 2.3 + i * 1.7, rr = er * 0.38;
      const px = ex + Math.cos(ang) * rr, py = ey + Math.abs(Math.sin(ang)) * rr * (mood === "sad" ? 1 : 0.8);
      B.dab(g, px, py, er * 0.5, er * 0.5, INK, sd + 48 + i);
      // button holes
      B.dab(g, px - er * 0.14, py - er * 0.12, 1.3, 1.3, "#ffffff", sd + 50 + i); B.dab(g, px + er * 0.14, py + er * 0.1, 1.3, 1.3, "#ffffff", sd + 52 + i);
    }
  });
  // mouth
  if (mood === "happy") {
    const M: Pt[] = [[-22, 10], [-10, 14], [8, 14], [22, 8], [16, 26], [2, 32], [-14, 28]];
    const mouth = B.wobble(B.smooth(M, true, 1), 0.6, sd + 60);
    B.fill(g, mouth, "#7a1f2b");
    B.fill(g, B.blob(1, 26, 10, 5.5, { seed: sd + 61, wob: 0.08 }), "#ff7d95");
    B.outline(g, mouth, { w: 3, seed: sd + 62, color: INK, k: 0.3 });
    B.fill(g, B.wobble(B.roundPoly([[-12, 13], [6, 14], [5, 19], [-11, 18]], 2), 0.3, sd + 63), "#ffffff");
  } else {
    B.stroke(g, B.arcPts(0, 32, 16, 8, Math.PI * 1.15, Math.PI * 1.85, 16), { w: 3.4, seed: sd + 64, color: INK, taper: [0.2, 0.2] });
    if (mood === "sad") B.dab(g, 30, -2, 3.2, 5, "#7fc8ff", sd + 65);
  }
  // gold chain with a $ medallion (meme-coin bling)
  if (chain && mood === "happy") {
    B.stroke(g, B.arcPts(0, 18, 34, 22, 0.15 * Math.PI, 0.85 * Math.PI, 20), { w: 3, seed: sd + 70, color: "#b8860b", taper: [0.1, 0.1] });
    const md = B.blob(0, 44, 10, 10, { seed: sd + 71, wob: 0.06 });
    B.fill(g, md, C.gold); B.outline(g, md, { w: 2.2, seed: sd + 72, color: INK });
    text(g, "$", 0, 45, { size: 13, font: DISPLAY, color: INK, align: "center" });
  }
  if (mood !== "happy") { // a bandage
    g.save(); g.translate(-30, -40); g.rotate(-0.5);
    B.fill(g, rrect(-14, -5, 28, 10, 4, sd + 80, 0.3), "#f3d2b0"); B.outline(g, rrect(-14, -5, 28, 10, 4, sd + 80, 0.3), { w: 1.8, seed: sd + 81, color: INK });
    g.restore();
  }
  g.restore();
}

/** a gold coin (front-on), r radius, squash 0..1 (spin) */
export function coin(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed = 1, squash = 1) {
  const P = B.blob(x, y, r * Math.max(0.15, squash), r, { seed, wob: 0.05 });
  B.fill(g, P, C.gold); B.outline(g, P, { w: Math.max(1.4, r * 0.14), seed: seed + 1, color: INK });
  if (squash > 0.5) text(g, "$", x, y + r * 0.08, { size: r * 1.2, font: DISPLAY, color: "#a86e00", align: "center" });
}

/** a small rocket doodle pointing along ang (radians, 0 = right), with a flickering flame */
export function rocket(g: CanvasRenderingContext2D, x: number, y: number, s: number, ang: number, t: number, seed = 3) {
  g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2); g.scale(s, s);
  const fl = 1 + 0.25 * Math.sin(t * 1.9);
  const flame = B.wobble(B.smooth([[-7, 18], [0, 18 + 22 * fl], [7, 18]], true, 1), 0.8, seed + Math.floor(t / 2));
  B.fill(g, flame, "#ff8a3d"); B.fill(g, B.smooth([[-3.5, 18], [0, 18 + 12 * fl], [3.5, 18]], true, 1), C.gold);
  const body: Pt[] = B.smooth([[0, -26], [9, -8], [9, 16], [-9, 16], [-9, -8]], true, 1);
  B.fill(g, [[-9, 6], [-17, 20], [-9, 16]], C.red); B.fill(g, [[9, 6], [17, 20], [9, 16]], C.red);
  B.outline(g, [[-9, 6], [-17, 20], [-9, 16]], { w: 1.6, seed: seed + 1, color: INK }); B.outline(g, [[9, 6], [17, 20], [9, 16]], { w: 1.6, seed: seed + 2, color: INK });
  B.fill(g, body, "#f2f0ea"); B.outline(g, body, { w: 2.4, seed: seed + 3, color: INK });
  B.dab(g, 0, -4, 4.2, 4.2, "#4fc3ff", seed + 4); B.outline(g, B.blob(0, -4, 4.2, 4.2, { seed: seed + 5 }), { w: 1.4, seed: seed + 6, color: INK });
  g.restore();
}

// ---------------------------------------------------------------- hands (cards in front of / behind the phone)
/** the thumb pointing up-left (tip at tipX, tipY), running down-right into the ball of the hand and the sleeve; the
 *  canvas is big enough that its cut edges (right, bottom) always lie outside the phone */
export const THUMB = { w: 340, h: 560, tipX: 44, tipY: 34 };
export function drawThumb(g: CanvasRenderingContext2D, press = 0) {
  const skin = B.mix(SKIN, "#9b5f44", press * 0.25), nail = B.mix("#f7c9c0", "#e8a898", press * 0.4);
  const T: Pt[] = B.smooth([[30, 60], [34, 34], [52, 22], [74, 30], [94, 74], [124, 140], [166, 200], [226, 262], [300, 300], [360, 330], [360, 580], [200, 580], [140, 470], [96, 330], [64, 200], [42, 112]], true, 1.2);
  const P = B.wobble(T, 1.4, 11);
  B.fill(g, P, skin);
  B.flatShadow(g, P, B.mix(skin, "#7d5a8c", 0.3), -14, -12);
  const N = B.wobble(B.smooth([[40, 50], [44, 36], [56, 30], [68, 36], [72, 56], [60, 66], [46, 64]], true, 1), 0.6, 13);
  B.fill(g, N, nail); B.outline(g, N, { w: 2.4, seed: 14, color: INK, k: 0.3 });
  B.stroke(g, [[66, 112], [80, 104], [94, 100]], { w: 2.6, seed: 15, color: INK, taper: [0.3, 0.3] });
  B.stroke(g, [[72, 122], [84, 117]], { w: 2, seed: 16, color: INK, taper: [0.3, 0.3] });
  B.stroke(g, [[150, 330], [190, 300], [240, 292]], { w: 2.4, seed: 20, color: INK, taper: [0.4, 0.4] }); // palm crease
  B.outline(g, P, { w: 5, seed: 17, color: INK, k: 0.45, heavy: 0.6 });
  const S = B.wobble(B.smooth([[214, 600], [250, 470], [372, 430], [372, 600]], true, 1), 1.2, 18);
  B.fill(g, S, SLEEVE); B.outline(g, S, { w: 4.5, seed: 19, color: INK, k: 0.4 });
}

/** the holding hand BEHIND the phone: palm + wrist + sleeve, phone outline area = design rect (60..300, 40..560) of a
 *  360 x 760 canvas; the parts that stick out below / left of the phone are what the viewer sees */
export const HOLD = { w: 360, h: 760, phone: [60, 40, 240, 520] as [number, number, number, number] };
export function drawHoldBack(g: CanvasRenderingContext2D) {
  const palm = B.wobble(B.smooth([[40, 330], [58, 300], [150, 360], [300, 420], [330, 520], [300, 640], [250, 760], [70, 760], [40, 640], [20, 480]], true, 1.2), 1.5, 21);
  B.fill(g, palm, SKIN);
  B.flatShadow(g, palm, B.mix(SKIN, "#7d5a8c", 0.3), 26, -16);
  B.outline(g, palm, { w: 6, seed: 22, color: INK, k: 0.45 });
  const sl = B.wobble(B.smooth([[30, 690], [140, 660], [290, 680], [300, 760], [20, 760]], true, 1), 1.4, 23);
  B.fill(g, sl, SLEEVE); B.outline(g, sl, { w: 6, seed: 24, color: INK, k: 0.4 });
  B.stroke(g, [[70, 720], [120, 712]], { w: 3, seed: 25, color: INK, taper: [0.3, 0.3] });
}
/** fingertips wrapping over the LEFT edge of the phone (in front of it), same canvas as drawHoldBack */
export function drawHoldFront(g: CanvasRenderingContext2D) {
  // x = where the fingertip's far edge sits (the phone's left edge is x 60): only ~3-5 mm of each tip shows on the front
  const tips: [number, number, number][] = [[50, 262, 0.05], [48, 322, 0.0], [51, 382, -0.06], [56, 438, -0.12]];
  tips.forEach(([x, y, rot], i) => {
    const F = B.wobble(B.rotPts(B.smooth([[10, y - 18], [x - 4, y - 19], [x + 12, y - 13], [x + 17, y + 1], [x + 11, y + 15], [x - 4, y + 18], [10, y + 16]], true, 1), rot, x, y), 0.7, 30 + i);
    B.fill(g, F, SKIN);
    B.flatShadow(g, F, B.mix(SKIN, "#7d5a8c", 0.25), -4, -8);
    const N = B.wobble(B.rotPts(B.smooth([[x + 1, y - 10], [x + 10, y - 9], [x + 13, y + 1], [x + 9, y + 9], [x + 2, y + 8]], true, 1), rot, x, y), 0.4, 40 + i);
    B.fill(g, N, "#f2c2b6"); B.outline(g, N, { w: 1.6, seed: 50 + i, color: INK, k: 0.3 });
    B.outline(g, F, { w: 4, seed: 60 + i, color: INK, k: 0.4 });
  });
}

// ---------------------------------------------------------------- STAFF badge (the 3D flying one)
export const BADGE = { w: 260, h: 420 };
/** front of the lanyard badge: card in the lower part, the ribbon loop above it (cut-out on transparent) */
export function drawBadge(g: CanvasRenderingContext2D, back = false) {
  const strap = "#2fb5a5";
  const loop = B.smooth([[120, 236], [60, 170], [64, 70], [130, 30], [196, 70], [200, 170], [140, 236]], false, 1.2);
  B.stroke(g, loop, { w: 20, seed: 1, color: INK, taper: [0.02, 0.02] });
  B.stroke(g, loop, { w: 12, seed: 2, color: strap, taper: [0.02, 0.02], jit: 0.05 });
  if (!back) for (let i = 0; i < 5; i++) { const p = loop[Math.floor((i + 0.5) * loop.length / 5)]; text(g, "*", p[0], p[1] + 3, { size: 14, font: DISPLAY, color: "#ffffff", align: "center" }); }
  const card = rrect(30, 230, 200, 160, 14, 3, 1.2);
  B.fill(g, card, PAPER);
  B.clip(g, card, () => { B.fill(g, rect(20, 220, 220, 46), B.mix(strap, SLEEVE, 0.25)); });
  B.outline(g, card, { w: 6, seed: 4, color: INK, k: 0.4 });
  const clipR = rrect(112, 214, 36, 26, 5, 5, 0.4);
  B.fill(g, clipR, "#c9cdd6"); B.outline(g, clipR, { w: 3.4, seed: 6, color: INK });
  if (!back) {
    text(g, "STAFF", 130, 318, { size: 56, font: DISPLAY, color: INK, align: "center" });
    text(g, "employee #4471", 130, 364, { size: 22, font: HAND, color: "#5a4a40", align: "center" });
  } else {
    for (let i = 0; i < 18; i++) { const x = 60 + i * 8 + (i % 3) * 2; B.stroke(g, [[x, 300], [x + 0.5, 360]], { w: 1.5 + (i % 4), seed: 7 + i, color: INK, taper: [0, 0] }); }
    text(g, "if found, don't", 130, 270 + 2, { size: 20, font: HAND, color: "#ffffff", align: "center" });
  }
}

/** live-stream heart sprite (for the 3D hearts): 128 x 128 */
export function drawHeartSprite(g: CanvasRenderingContext2D, color: string, seed: number) {
  heart(g, 64, 62, 46, color, seed, 0, 7);
}
