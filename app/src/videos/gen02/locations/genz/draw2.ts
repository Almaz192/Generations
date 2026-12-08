// Video 02, Gen Z world: brush helpers on top of the video-01 kit (gen01/locations/genz/draw.ts, imported, not edited).
//   capitol()    the @whitehouse.gz avatar: a little brush-drawn Capitol dome in a round badge
//   drawStamp()  rubber stamp "REJECTED" / "PASSED" (worn ink, double border), cached per word / colour / resolution
//   sticker()    die-cut vlog sticker ("5AM", "matcha", "signing stuff") with a doodle icon
//   PENHAND / drawPenHand()  her right hand holding a pink pom-pom pen (top view card, pen tip = anchor)
//   signaturePath()          the signature the pen writes (paper design units)
// Everything deterministic (seeded); draws in design units on a pre-scaled Canvas2D context.
import { B, C, DISPLAY, HAND, INK, PAPER, Pt, SKIN, SLEEVE, clamp01, hash, rect, rrect, sparkle, text, textW } from "../../../gen01/locations/genz/draw";

export { B, C, DISPLAY, HAND, INK, PAPER, SKIN, SLEEVE };
export type { Pt };

export const GZ = {
  handle: "@whitehouse.gz",
  pink: "#ff5fa2", hot: "#ff3d8b", lav: "#b9a2ff", purple: "#7a4cff", mint: "#5fe0b4", green: "#38d97a", red: "#ff4a3d",
  gold: "#ffc93a", navy: "#17132b", navy2: "#221c3d", grey: "#9b97ad", card: "#fffaf3", matcha: "#8fc25a",
};

/** "12", "1,000,000" */
export const fmtInt = (v: number) => Math.round(v).toLocaleString("en-US");
/** "980K", "1.24M" */
export const fmtShort = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, "")}M`;
  if (a >= 1e4) return `${Math.round(v / 1e3)}K`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return `${Math.round(v)}`;
};

// ---------------------------------------------------------------- avatar: the Capitol dome
/** round badge of radius r with a tiny white Capitol (steps, colonnade drum, ribbed dome, lantern) */
export function capitol(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed = 1, bg = "#ffb3d9") {
  const disc = B.blob(cx, cy, r, r * 0.97, { seed, wob: 0.03 });
  B.fill(g, disc, bg);
  const lw = Math.max(1.2, r * 0.07), white = "#fbf6ec";
  B.clip(g, disc, () => {
    B.fill(g, B.wobble(rect(cx - r * 1.2, cy + r * 0.52, r * 2.4, r), r * 0.02, seed + 1), "#7fd6a8"); // lawn
    const steps = B.wobble(rect(cx - r * 0.7, cy + r * 0.3, r * 1.4, r * 0.26), r * 0.015, seed + 2);
    B.fill(g, steps, white); B.outline(g, steps, { w: lw, seed: seed + 3, color: INK, k: 0.3 });
    const drum = B.wobble(rect(cx - r * 0.42, cy - r * 0.08, r * 0.84, r * 0.4), r * 0.015, seed + 4);
    B.fill(g, drum, white);
    for (let i = 0; i < 5; i++) { const x = cx - r * 0.3 + i * r * 0.15; B.stroke(g, [[x, cy - r * 0.02], [x + r * 0.005, cy + r * 0.27]], { w: lw * 0.7, seed: seed + 5 + i, color: INK, taper: [0.1, 0.1] }); }
    B.outline(g, drum, { w: lw, seed: seed + 11, color: INK, k: 0.3 });
    const dome = B.wobble(B.smooth([[cx - r * 0.36, cy - r * 0.08], ...B.arcPts(cx, cy - r * 0.08, r * 0.36, r * 0.4, Math.PI, Math.PI * 2, 18), [cx + r * 0.36, cy - r * 0.08]], true, 1), r * 0.01, seed + 12);
    B.fill(g, dome, white);
    B.stroke(g, [[cx, cy - r * 0.46], [cx, cy - r * 0.1]], { w: lw * 0.6, seed: seed + 13, color: INK, taper: [0.2, 0.2] });
    B.stroke(g, B.arcPts(cx, cy - r * 0.08, r * 0.2, r * 0.38, Math.PI * 1.15, Math.PI * 1.5, 8), { w: lw * 0.5, seed: seed + 14, color: INK, taper: [0.2, 0.2] });
    B.stroke(g, B.arcPts(cx, cy - r * 0.08, r * 0.2, r * 0.38, Math.PI * 1.5, Math.PI * 1.85, 8), { w: lw * 0.5, seed: seed + 15, color: INK, taper: [0.2, 0.2] });
    B.outline(g, dome, { w: lw, seed: seed + 16, color: INK, k: 0.3 });
    const lant = B.wobble(rect(cx - r * 0.07, cy - r * 0.62, r * 0.14, r * 0.16), r * 0.01, seed + 17);
    B.fill(g, lant, white); B.outline(g, lant, { w: lw * 0.8, seed: seed + 18, color: INK, k: 0.3 });
    B.dab(g, cx, cy - r * 0.67, r * 0.04, r * 0.06, INK, seed + 19);
  });
  B.outline(g, disc, { w: lw * 1.2, seed: seed + 20, color: INK, k: 0.35 });
}

/** a little "verified" mark of our own: a brush star badge */
export function badge(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed = 1) {
  sparkle(g, x, y, r, GZ.lav, seed);
}

// ---------------------------------------------------------------- rubber stamp
const stampCache = new Map<string, HTMLCanvasElement>();
export const STAMP_SIZE = 64; // design text size of a stamp at scale 1
/** stamp design size (w, h) at scale 1 */
export function stampBox(g: CanvasRenderingContext2D, word: string) {
  const tw = textW(g, word, STAMP_SIZE, DISPLAY);
  return { w: tw + 70, h: STAMP_SIZE * 1.6 };
}
function stampCanvas(g: CanvasRenderingContext2D, word: string, color: string, k: number) {
  const key = `${word}|${color}|${k}`;
  let cv = stampCache.get(key);
  if (cv) return cv;
  const { w, h } = stampBox(g, word);
  cv = document.createElement("canvas");
  cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
  const s = cv.getContext("2d")!;
  s.setTransform(k, 0, 0, k, 0, 0);
  const seed = word.length * 7 + color.length;
  const outer = rrect(5, 5, w - 10, h - 10, 12, seed, 1.4), inner = rrect(14, 14, w - 28, h - 28, 7, seed + 1, 1.1);
  B.outline(s, outer, { w: 7, seed: seed + 2, color, k: 0.35, jit: 0.3 });
  B.outline(s, inner, { w: 3, seed: seed + 3, color, k: 0.3, jit: 0.3 });
  text(s, word, w / 2, h / 2 + 4, { size: STAMP_SIZE, font: DISPLAY, color, align: "center" });
  // worn rubber: knock little holes and scratches out of the ink
  s.globalCompositeOperation = "destination-out";
  const r = B.rng(seed + 9);
  for (let i = 0; i < 70; i++) B.dab(s, r() * w, r() * h, 0.8 + r() * 2.4, 0.6 + r() * 1.8, "#000", seed + 20 + i, r() * 3);
  for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h; B.stroke(s, [[x, y], [x + 20 + r() * 40, y + (r() - 0.5) * 8]], { w: 1.2 + r() * 1.5, seed: seed + 100 + i, color: "#000", taper: [0.3, 0.3] }); }
  s.globalCompositeOperation = "source-over";
  stampCache.set(key, cv);
  return cv;
}
/** stamp slam at local frame u (frames since the hit; < 0 = nothing): 2.3x -> 0.92 -> 1 with a quick fade-in */
export const stampSlam = (u: number) => {
  if (u < 0) return { s: 0, a: 0 };
  const SL = [2.3, 1.6, 1.12, 0.92, 0.97, 1.0];
  return { s: u < SL.length ? SL[Math.floor(u)] : 1, a: Math.min(1, (u + 1) / 2) };
};
/** draw a stamp centred at (cx, cy), `scale` x design size, rotated `rot`; `u` = frames since the slam (animation) */
export function drawStamp(g: CanvasRenderingContext2D, cx: number, cy: number, word: string, color: string, o: { scale?: number; rot?: number; u?: number; alpha?: number } = {}) {
  const { scale = 1, rot = -0.2, u = 99, alpha = 0.94 } = o;
  const sl = stampSlam(u);
  if (sl.a <= 0) return;
  const m = g.getTransform(), k = Math.min(4, Math.max(1, Math.ceil(Math.hypot(m.a, m.b) * scale * Math.max(1, sl.s) * 2) / 2));
  const cv = stampCanvas(g, word, color, k), { w, h } = stampBox(g, word);
  g.save();
  g.globalAlpha *= alpha * sl.a;
  g.translate(cx, cy); g.rotate(rot); g.scale(scale * sl.s, scale * sl.s);
  g.drawImage(cv, -w / 2, -h / 2, w, h);
  g.restore();
}

// ---------------------------------------------------------------- stickers
export type StickerIcon = "clock" | "cup" | "pen" | null;
function iconClock(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  for (const s of [-1, 1]) { const b = B.blob(x + s * r * 0.62, y - r * 0.78, r * 0.32, r * 0.26, { seed: seed + s, wob: 0.06 }); B.fill(g, b, GZ.red); B.outline(g, b, { w: r * 0.1, seed: seed + 2 + s, color: INK }); }
  const f = B.blob(x, y, r, r * 0.96, { seed: seed + 5, wob: 0.03 });
  B.fill(g, f, "#ffffff"); B.outline(g, f, { w: r * 0.14, seed: seed + 6, color: INK, k: 0.4 });
  B.stroke(g, [[x, y + r * 0.05], [x, y - r * 0.55]], { w: r * 0.13, seed: seed + 7, color: INK, taper: [0.1, 0.3] });
  B.stroke(g, [[x, y + r * 0.05], [x + r * 0.42, y + r * 0.2]], { w: r * 0.13, seed: seed + 8, color: INK, taper: [0.1, 0.3] });
  for (const s of [-1, 1]) B.stroke(g, [[x + s * r * 0.55, y + r * 0.82], [x + s * r * 0.75, y + r * 1.08]], { w: r * 0.12, seed: seed + 9 + s, color: INK, taper: [0.1, 0.1] });
}
function iconCup(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  B.stroke(g, [[x + r * 0.1, y - r * 0.4], [x + r * 0.45, y - r * 1.25]], { w: r * 0.2, seed: seed + 1, color: GZ.pink, taper: [0, 0] });
  const cup = B.wobble(B.smooth([[x - r * 0.62, y - r * 0.6], [x + r * 0.62, y - r * 0.6], [x + r * 0.46, y + r * 0.95], [x - r * 0.46, y + r * 0.95]], true, 1), r * 0.02, seed);
  B.fill(g, cup, "#f3eee2");
  B.clip(g, cup, () => { B.fill(g, B.wobble(rect(x - r, y - r * 0.4, r * 2, r * 0.75), r * 0.06, seed + 2), GZ.matcha); B.dab(g, x - r * 0.15, y - r * 0.15, r * 0.18, r * 0.14, "#e8f6ff", seed + 3, 0.4); });
  B.outline(g, cup, { w: r * 0.13, seed: seed + 4, color: INK, k: 0.4 });
  B.stroke(g, [[x - r * 0.72, y - r * 0.62], [x + r * 0.72, y - r * 0.62]], { w: r * 0.16, seed: seed + 5, color: INK, taper: [0.1, 0.1] });
}
function iconPen(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  g.save(); g.translate(x, y); g.rotate(0.7);
  const fl = B.blob(0, -r * 0.95, r * 0.42, r * 0.38, { seed: seed + 1, wob: 0.12 });
  B.fill(g, fl, GZ.pink); B.outline(g, fl, { w: r * 0.1, seed: seed + 2, color: INK, jit: 0.4 });
  const body = B.wobble(B.smooth([[-r * 0.16, -r * 0.6], [r * 0.16, -r * 0.6], [r * 0.16, r * 0.62], [0, r * 1.05], [-r * 0.16, r * 0.62]], true, 1), r * 0.015, seed + 3);
  B.fill(g, body, "#ffffff"); B.outline(g, body, { w: r * 0.11, seed: seed + 4, color: INK, k: 0.3 });
  B.fill(g, B.wobble(rect(-r * 0.16, -r * 0.6, r * 0.32, r * 0.3), r * 0.01, seed + 5), GZ.lav);
  g.restore();
}
export type StickerOpts = { size?: number; color?: string; textColor?: string; rot?: number; icon?: StickerIcon; seed?: number; font?: string };
/** die-cut sticker centred at (cx, cy): flat drop shadow, white cut border, coloured panel, ink text and a doodle */
export function sticker(g: CanvasRenderingContext2D, cx: number, cy: number, label: string, o: StickerOpts = {}) {
  const { size = 80, color = GZ.gold, textColor = INK, rot = 0, icon = null, seed = 1, font = DISPLAY } = o;
  const tw = textW(g, label, size, font), ic = icon ? size * 0.95 : 0, pad = size * 0.32;
  const w = tw + ic + pad * 2 + (icon ? size * 0.12 : 0), h = size * 1.18 + pad * 0.6;
  g.save(); g.translate(cx, cy); g.rotate(rot);
  const cut = rrect(-w / 2 - size * 0.16, -h / 2 - size * 0.16, w + size * 0.32, h + size * 0.32, size * 0.42, seed, size * 0.025);
  B.fill(g, B.movePts(cut, size * 0.07, size * 0.11), "rgba(25,12,40,0.45)");
  B.fill(g, cut, "#ffffff");
  B.outline(g, cut, { w: Math.max(1.5, size * 0.045), seed: seed + 1, color: INK, k: 0.3 });
  const P = rrect(-w / 2, -h / 2, w, h, size * 0.3, seed + 2, size * 0.02);
  B.fill(g, P, color);
  B.outline(g, P, { w: Math.max(1.5, size * 0.06), seed: seed + 3, color: INK, k: 0.4 });
  const x0 = -w / 2 + pad;
  if (icon === "clock") iconClock(g, x0 + ic * 0.45, size * 0.06, size * 0.36, seed + 10);
  if (icon === "cup") iconCup(g, x0 + ic * 0.45, size * 0.08, size * 0.36, seed + 10);
  if (icon === "pen") iconPen(g, x0 + ic * 0.45, size * 0.04, size * 0.38, seed + 10);
  text(g, label, x0 + ic + (icon ? size * 0.12 : 0), size * 0.08, { size, font, color: textColor });
  g.restore();
}

// ---------------------------------------------------------------- hand holding the pom-pom pen (top view)
/** canvas design size and the pen tip (the anchor that sits on the paper) */
export const PENHAND = { w: 600, h: 520, tipX: 46, tipY: 46, ang: Math.atan2(170, 210) };
/** her right hand writing, seen from above: pen from the tip (upper left) back over the web of the hand, fist with an
 *  index finger and thumb pinching the pen, lavender sleeve running off the canvas (lower right) */
export function drawPenHand(g: CanvasRenderingContext2D) {
  const { tipX, tipY, ang } = PENHAND, d: Pt = [Math.cos(ang), Math.sin(ang)], n: Pt = [-d[1], d[0]];
  const P = (u: number, v: number): Pt => [tipX + d[0] * u + n[0] * v, tipY + d[1] * u + n[1] * v];
  const poly = (uv: [number, number][]) => uv.map(([u, v]) => P(u, v));
  const shadeC = B.mix(SKIN, "#7d5a8c", 0.3);
  // sleeve (wrist) running off the canvas
  const sl = B.wobble(B.smooth(poly([[205, -62], [600, -110], [600, 120], [215, 92]]), true, 1.2), 1.4, 3);
  B.fill(g, sl, SLEEVE); B.outline(g, sl, { w: 5, seed: 4, color: INK, k: 0.4 });
  B.stroke(g, [P(222, -48), P(232, 80)], { w: 3, seed: 5, color: INK, taper: [0.3, 0.3] });
  // the back of the hand / fist
  const fist = B.wobble(B.smooth(poly([[92, -26], [140, -50], [196, -48], [232, -10], [232, 52], [196, 82], [134, 84], [100, 58], [86, 18]]), true, 1.2), 1.2, 6);
  B.fill(g, fist, SKIN);
  B.flatShadow(g, fist, shadeC, 16, 14);
  // curled fingers under the pen (three knuckle bumps on the far side)
  [[118, 70], [150, 82], [182, 80]].forEach(([u, v], i) => {
    const F = B.wobble(B.blob(...P(u, v), 20, 15, { seed: 10 + i, wob: 0.06, rot: ang }), 0.6, 12 + i);
    B.fill(g, F, SKIN); B.outline(g, F, { w: 3.2, seed: 14 + i, color: INK, k: 0.4 });
  });
  B.outline(g, fist, { w: 5, seed: 7, color: INK, k: 0.45 });
  B.stroke(g, [P(150, 10), P(176, 20), P(200, 16)], { w: 2.4, seed: 8, color: INK, taper: [0.4, 0.4] }); // knuckle crease
  // the pen: gold tip, white barrel with a lavender grip, pink pom-pom at the back end
  const tipC = B.wobble(B.smooth(poly([[0, 0], [24, -6.5], [24, 6.5]]), true, 1), 0.3, 20);
  B.fill(g, tipC, "#e8c35a"); B.outline(g, tipC, { w: 2.4, seed: 21, color: INK, k: 0.3 });
  const barrel = B.wobble(B.smooth(poly([[22, -7], [300, -9], [304, 0], [300, 9], [22, 7]]), true, 1), 0.4, 22);
  B.fill(g, barrel, "#ffffff");
  B.clip(g, barrel, () => B.fill(g, poly([[22, -12], [80, -12], [80, 12], [22, 12]]), GZ.lav));
  B.outline(g, barrel, { w: 3, seed: 23, color: INK, k: 0.3 });
  // pom-pom: a fluffy blob of little dabs
  const [px, py] = P(318, 0), R = B.rng(31);
  B.fill(g, B.blob(px, py, 40, 37, { seed: 32, wob: 0.16 }), GZ.pink);
  for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, rr = 22 + R() * 20; B.dab(g, px + Math.cos(a) * rr, py + Math.sin(a) * rr, 6 + R() * 6, 5 + R() * 5, i % 3 ? GZ.pink : "#ff9cd0", 40 + i, R() * 3); }
  B.outline(g, B.blob(px, py, 44, 41, { seed: 33, wob: 0.18 }), { w: 3.2, seed: 34, color: INK, jit: 0.5, k: 0.3 });
  for (let i = 0; i < 7; i++) { const a = R() * Math.PI * 2; B.stroke(g, [[px + Math.cos(a) * 30, py + Math.sin(a) * 30], [px + Math.cos(a) * 46, py + Math.sin(a) * 46]], { w: 2, seed: 50 + i, color: INK, taper: [0.2, 0.6] }); }
  // thumb (near side of the pen) and index finger (over the pen) pinching it
  const th = B.wobble(B.smooth(poly([[66, -18], [76, -30], [128, -40], [150, -30], [146, -12], [100, -10], [72, -6]]), true, 1), 0.7, 60);
  B.fill(g, th, SKIN); B.flatShadow(g, th, shadeC, 4, 8); B.outline(g, th, { w: 4, seed: 61, color: INK, k: 0.4 });
  const nl = B.wobble(B.smooth(poly([[70, -16], [74, -26], [88, -27], [90, -15]]), true, 1), 0.4, 62);
  B.fill(g, nl, "#f2c2b6"); B.outline(g, nl, { w: 1.8, seed: 63, color: INK, k: 0.3 });
  const ix = B.wobble(B.smooth(poly([[52, 2], [60, -8], [110, -6], [150, 6], [156, 24], [130, 30], [84, 20], [56, 14]]), true, 1), 0.7, 64);
  B.fill(g, ix, SKIN); B.flatShadow(g, ix, shadeC, 6, 10); B.outline(g, ix, { w: 4.2, seed: 65, color: INK, k: 0.4 });
  const nl2 = B.wobble(B.smooth(poly([[56, 0], [62, -6], [76, -5], [78, 8], [62, 10]]), true, 1), 0.4, 66);
  B.fill(g, nl2, "#f2c2b6"); B.outline(g, nl2, { w: 1.8, seed: 67, color: INK, k: 0.3 });
  B.stroke(g, [P(104, 4), P(110, 18)], { w: 2.2, seed: 68, color: INK, taper: [0.3, 0.3] });
}

// ---------------------------------------------------------------- the signature
/** a loopy signature with a heart (paper design units of the 420 x 540 order), sampled densely */
export const signaturePath = (() => {
  const raw: Pt[] = [
    [118, 462], [132, 440], [150, 428], [158, 446], [146, 468], [160, 474], [178, 446], [186, 430], [192, 452], [184, 472], [200, 466],
    [214, 444], [226, 436], [230, 454], [220, 468], [238, 470], [252, 448], [262, 440], [270, 456], [262, 470], [280, 466], [300, 452],
    [318, 446], [340, 450], [356, 444],
  ];
  const s = B.smooth(raw, false, 1.5);
  const cum = [0];
  for (let i = 1; i < s.length; i++) cum.push(cum[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  return { pts: s, cum, len: cum[cum.length - 1] };
})();
/** point of the signature at progress p (0..1) */
export function signatureAt(p: number): Pt {
  const { pts, cum, len } = signaturePath, L = clamp01(p) * len;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < L) i++;
  const k = (L - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
}
/** draw the signature up to progress p */
export function drawSignature(g: CanvasRenderingContext2D, p: number, color = "#e0307f") {
  if (p <= 0) return;
  const { pts, cum, len } = signaturePath, L = clamp01(p) * len;
  const sub = pts.filter((_, i) => cum[i] <= L);
  sub.push(signatureAt(p));
  if (sub.length >= 2) B.stroke(g, sub, { w: 3.6, seed: 5, color, taper: [0.04, 0.02], jit: 0.35, smooth: false });
}

export { clamp01, hash };
