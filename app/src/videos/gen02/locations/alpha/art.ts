// Gen Alpha world: every hand-drawn surface of the 9 PM set pieces, painted with the brush kit (characters/brush.js),
// text in the channel fonts. Our own designs only: a generic eagle emblem (wings spread, white head, a game controller in
// its talons, NOT the presidential seal), a plain dollar-like note with no portrait, our game coin (gold, a green "block
// buck" cube with $, NOT any real game's currency), blocky schoolbooks, generic phone / tablet screens, the live address
// broadcast (the kid president at the podium), the stock board with invented tickers, and the "6 7".
import * as THREE from "three";
import { BR, paintTex, DISPLAY, HAND } from "./common";
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
import { genOf } from "../../../../engine/cast";

type G = CanvasRenderingContext2D;
type Pt = [number, number];
type Style = { drawCharacter: (g: G, gen: unknown, o: Record<string, unknown>) => void; headBox: (gen: unknown, o?: Record<string, unknown>) => { cx: number; cy: number; r: number } };
const STYLE = STYLE_MOD as unknown as Style;
export const INK = "#2c1a12";
export const rectPts = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const starPts = (cx: number, cy: number, R: number, r: number, n = 5, rot = -Math.PI / 2): Pt[] =>
  Array.from({ length: n * 2 }, (_, i) => { const a = rot + (i * Math.PI) / n, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as Pt; });
const mirrorX = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [-x, y] as Pt).reverse();
const brushRect = (g: G, x: number, y: number, w: number, h: number, color: string, seed: number, r = 6, amp = 1.2) =>
  BR.fill(g, BR.wobble(BR.roundPoly(rectPts(x, y, w, h), r), amp, seed), color);
const inkRect = (g: G, x: number, y: number, w: number, h: number, seed: number, wd = 4, color = INK, r = 6) =>
  BR.outline(g, BR.roundPoly(rectPts(x, y, w, h), r), { w: wd, seed, color, k: 0.3 });
/** canvas text with a fitted size (never wider than maxW) */
function fitText(g: G, s: string, x: number, y: number, size: number, maxW: number, font = DISPLAY) {
  g.font = `${size}px "${font}"`;
  const w = g.measureText(s).width;
  if (w > maxW) g.font = `${Math.floor((size * maxW) / w)}px "${font}"`;
  g.fillText(s, x, y);
}
/** inked display text: flat drop shadow, ink stroke, fill */
export function inkText(g: G, s: string, x: number, y: number, size: number, fill: string, o: { maxW?: number; ink?: string; lw?: number; shadow?: number; font?: string; align?: CanvasTextAlign } = {}) {
  g.save();
  g.textAlign = o.align ?? "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = `${size}px "${o.font ?? DISPLAY}"`;
  if (o.maxW) { const w = g.measureText(s).width; if (w > o.maxW) g.font = `${Math.floor((size * o.maxW) / w)}px "${o.font ?? DISPLAY}"`; }
  const sh = o.shadow ?? size * 0.06, lw = o.lw ?? size * 0.14;
  if (sh) { g.fillStyle = o.ink ?? INK; g.fillText(s, x + sh, y + sh); }
  if (lw) { g.strokeStyle = o.ink ?? INK; g.lineWidth = lw; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
  g.restore();
}

// ---------------------------------------------------------------- eagle emblem
/** our generic eagle emblem on a navy roundel: wings spread, white head, a game controller in its talons, five stars
 *  under it. Centre (cx, cy), radius R (design is 100 units). */
export function drawEagle(g: G, cx: number, cy: number, R: number, seed = 1, ring = true) {
  g.save(); g.translate(cx, cy); g.scale(R / 100, R / 100);
  if (ring) {
    BR.fill(g, BR.blob(0, 0, 100, 100, { seed, wob: 0.012 }), "#1f3a7a");
    BR.outline(g, BR.blob(0, 0, 97, 97, { seed: seed + 1, wob: 0.01 }), { w: 10, seed: seed + 2, color: "#e8b23a", k: 0.25 });
    BR.outline(g, BR.blob(0, 0, 84, 84, { seed: seed + 3, wob: 0.012 }), { w: 3, seed: seed + 4, color: "#e8b23a", k: 0.2 });
    for (let k = 0; k < 5; k++) { const a = ((30 + k * 30) * Math.PI) / 180; BR.fill(g, BR.wobble(starPts(Math.cos(a) * 70, Math.sin(a) * 70, 8, 3.4), 0.4, seed + 10 + k), "#f6e7b8"); }
  }
  // wings: feather tips scalloped along the lower edge
  const wing: Pt[] = [[-10, -14], [-24, -36], [-44, -54], [-66, -64], [-84, -62], [-93, -48], [-88, -31], [-78, -34], [-82, -15], [-70, -20], [-70, -1], [-60, -9], [-56, 10], [-48, -1], [-38, 14], [-14, 12]];
  for (const W of [wing, mirrorX(wing)]) {
    const P = BR.wobble(W, 0.8, seed + (W === wing ? 20 : 21));
    BR.fill(g, P, "#6e4322");
    BR.outline(g, P, { w: 4, seed: seed + 22, color: INK, k: 0.35 });
    const s = W === wing ? 1 : -1;
    for (let k = 0; k < 4; k++) BR.stroke(g, [[s * -(22 + k * 4), -22 + k * 9], [s * -(52 + k * 7), -38 + k * 13], [s * -(74 + k * 3), -40 + k * 14]], { w: 2.6, seed: seed + 30 + k, color: "#a06a3a", taper: [0.3, 0.5] });
  }
  // tail fan, body
  const tail = BR.wobble(BR.roundPoly([[-14, 26], [14, 26], [24, 58], [0, 64], [-24, 58]], 4), 0.8, seed + 40);
  BR.fill(g, tail, "#f6f1e6"); BR.outline(g, tail, { w: 3.5, seed: seed + 41, color: INK });
  for (const x of [-10, 0, 10]) BR.stroke(g, [[x * 0.5, 34], [x * 1.4, 58]], { w: 2, seed: seed + 42 + x, color: "#b9ad95" });
  const body = BR.blob(0, 6, 20, 30, { seed: seed + 43, wob: 0.03 });
  BR.fill(g, body, "#5e391b"); BR.outline(g, body, { w: 4, seed: seed + 44, color: INK, k: 0.4 });
  // the controller in its talons
  const pad = BR.wobble(BR.roundPoly([[-30, 34], [30, 34], [34, 50], [22, 58], [10, 50], [-10, 50], [-22, 58], [-34, 50]], 6), 0.6, seed + 50);
  BR.fill(g, pad, "#3a3f4a"); BR.outline(g, pad, { w: 3.5, seed: seed + 51, color: INK });
  BR.stroke(g, [[-22, 42], [-10, 42]], { w: 3, seed: seed + 52, color: "#d6d9de", taper: [0, 0] });
  BR.stroke(g, [[-16, 36.5], [-16, 47.5]], { w: 3, seed: seed + 53, color: "#d6d9de", taper: [0, 0] });
  BR.dab(g, 14, 40, 3.6, 3.6, "#ff4b4b", seed + 54); BR.dab(g, 21, 45, 3.6, 3.6, "#4bd66b", seed + 55);
  for (const x of [-12, -4, 4, 12]) BR.stroke(g, [[x, 28], [x + (x < 0 ? -1 : 1), 37]], { w: 3.2, seed: seed + 60 + x, color: "#f0b21a", taper: [0.1, 0.5] });
  // neck + head + beak
  BR.fill(g, BR.blob(0, -16, 14, 11, { seed: seed + 70, wob: 0.04 }), "#f6f1e6");
  const head = BR.blob(1, -30, 16, 15, { seed: seed + 71, wob: 0.03 });
  BR.fill(g, head, "#f8f4ea"); BR.outline(g, head, { w: 3.5, seed: seed + 72, color: INK, k: 0.4 });
  const beak = BR.wobble(BR.roundPoly([[8, -33], [27, -28], [23, -19], [11, -22]], 3), 0.5, seed + 73);
  BR.fill(g, beak, "#ffc21a"); BR.outline(g, beak, { w: 2.6, seed: seed + 74, color: INK });
  BR.dab(g, 5, -33, 2.6, 3, INK, seed + 75);
  BR.stroke(g, [[-3, -39], [10, -36]], { w: 2.6, seed: seed + 76, color: INK, taper: [0.2, 0.3] });
  g.restore();
}
export const eagleTex = (bg = "transparent") => paintTex(`a-eagle-${bg}`, 512, 512, (g) => {
  if (bg !== "transparent") { g.fillStyle = bg; g.fillRect(0, 0, 512, 512); }
  drawEagle(g, 256, 256, 240, 5);
});

// ---------------------------------------------------------------- flag (generic stars and stripes, brush painted)
export function drawFlag(g: G, x: number, y: number, w: number, h: number, seed = 1) {
  BR.fill(g, BR.wobble(rectPts(x, y, w, h), Math.max(0.6, h * 0.006), seed), "#f4efe4");
  const sh = h / 13;
  for (let i = 0; i < 13; i += 2) BR.stroke(g, [[x, y + (i + 0.5) * sh], [x + w * 0.5, y + (i + 0.5) * sh + sh * 0.04], [x + w, y + (i + 0.5) * sh]], { w: sh * 1.02, color: "#c8283a", seed: seed + i, taper: [0, 0], jit: 0.05 });
  const cw = w * 0.42, ch = sh * 7;
  BR.fill(g, BR.wobble(rectPts(x, y, cw, ch), Math.max(0.5, h * 0.005), seed + 20), "#26386e");
  for (let r = 0; r < 9; r++) {
    const n = r % 2 ? 5 : 6;
    for (let c = 0; c < n; c++) {
      const sx = x + cw * ((c + (r % 2 ? 1 : 0.5)) / 6), sy = y + ch * ((r + 0.6) / 9.6);
      BR.fill(g, starPts(sx, sy, ch * 0.045, ch * 0.019), "#f4efe4");
    }
  }
}
export const flagTex = () => paintTex("a-flag", 512, 320, (g) => { drawFlag(g, 0, 0, 512, 320, 7); });

// ---------------------------------------------------------------- the dollar bill (generic, no portrait)
export const billTex = () => paintTex("a-bill", 512, 220, (g) => {
  const W = 512, H = 220, ink = "#2f5a3a";
  g.fillStyle = "#cfe0bd"; g.fillRect(0, 0, W, H);
  BR.fill(g, BR.wobble(BR.roundPoly(rectPts(12, 12, W - 24, H - 24), 10), 1.2, 3), "#bcd6a8");
  BR.outline(g, BR.roundPoly(rectPts(20, 20, W - 40, H - 40), 8), { w: 4, seed: 4, color: ink, k: 0.3 });
  BR.outline(g, BR.roundPoly(rectPts(30, 30, W - 60, H - 60), 6), { w: 1.6, seed: 5, color: ink, k: 0.2 });
  for (let i = 0; i < 9; i++) BR.stroke(g, [[150 + i * 7, 168], [176 + i * 7, 56]], { w: 1.6, seed: i + 9, color: "#8fb486" });
  for (let i = 0; i < 9; i++) BR.stroke(g, [[300 + i * 7, 56], [326 + i * 7, 168]], { w: 1.6, seed: i + 29, color: "#8fb486" });
  const oval = BR.blob(W * 0.5, H * 0.5, 64, 70, { seed: 2, wob: 0.03 });
  BR.fill(g, oval, "#a9c995"); BR.outline(g, oval, { w: 5, seed: 6, color: ink, k: 0.4 });
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = ink; g.font = `92px "${DISPLAY}"`; g.fillText("$", W * 0.5, H * 0.54);
  g.font = `46px "${DISPLAY}"`; g.fillText("1", 62, 58); g.fillText("1", W - 62, H - 54); g.fillText("1", W - 62, 58); g.fillText("1", 62, H - 54);
  g.font = `30px "${HAND}"`; g.fillText("ONE", 118, H - 50); g.fillText("ONE", W - 118, 54);
  BR.outline(g, BR.blob(110, 112, 28, 28, { seed: 7 }), { w: 3, seed: 8, color: ink });
  BR.fill(g, starPts(110, 112, 18, 8), "#7fa877");
});

// ---------------------------------------------------------------- the game coin (ours)
/** isometric green "block buck" cube with a $ on its front faces, centre (cx, cy), radius a */
export function drawBlockBuck(g: G, cx: number, cy: number, a: number, seed = 1) {
  const P = (deg: number): Pt => [cx + Math.cos((deg * Math.PI) / 180) * a, cy + Math.sin((deg * Math.PI) / 180) * a];
  const C: Pt = [cx, cy];
  const top = BR.wobble([C, P(210), P(270), P(330)], a * 0.012, seed), left = BR.wobble([C, P(90), P(150), P(210)], a * 0.012, seed + 1), right = BR.wobble([C, P(330), P(30), P(90)], a * 0.012, seed + 2);
  BR.fill(g, top, "#9cf27e"); BR.fill(g, left, "#3fc25c"); BR.fill(g, right, "#26943f");
  // $ painted on the two side faces (affine onto each face)
  const face = (o: Pt, ux: Pt, uy: Pt, col: string, s: number) => {
    g.save(); g.transform((ux[0] - o[0]) / 100, (ux[1] - o[1]) / 100, (uy[0] - o[0]) / 100, (uy[1] - o[1]) / 100, o[0], o[1]);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `86px "${DISPLAY}"`;
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; g.strokeText("$", 50, 56); g.fillStyle = col; g.fillText("$", 50, 56);
    g.restore(); void s;
  };
  face(P(210), C, P(150), "#f3ffe6", seed);          // left face: origin upper-left, x -> centre, y -> lower-left
  face(C, P(330), P(90), "#e2f7d4", seed + 1);       // right face: origin centre, x -> upper-right, y -> bottom
  for (const [F, k] of [[top, 3], [left, 4], [right, 5]] as [Pt[], number][]) BR.outline(g, F, { w: a * 0.055, seed: seed + k, color: INK, k: 0.3 });
  BR.stroke(g, [P(222), P(262)], { w: a * 0.05, seed: seed + 9, color: "#e9ffd9", taper: [0.3, 0.5] });
}
export const coinFaceTex = () => paintTex("a-coin-face", 512, 512, (g) => {
  g.fillStyle = "#e9a521"; g.fillRect(0, 0, 512, 512);
  BR.fill(g, BR.blob(256, 256, 252, 252, { seed: 301, wob: 0.006 }), "#f2b42c");
  BR.fill(g, BR.blob(256, 256, 206, 206, { seed: 302, wob: 0.01 }), "#ffcd45");
  BR.outline(g, BR.blob(256, 256, 208, 208, { seed: 303, wob: 0.01 }), { w: 12, seed: 304, color: "#a8650f", k: 0.35 });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; BR.fill(g, BR.wobble(starPts(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230, 13, 5.5, 5, a), 0.6, 310 + k), "#fff0a6"); }
  drawBlockBuck(g, 256, 268, 122, 320);
  g.save(); g.globalAlpha = 0.85;
  BR.stroke(g, [[120, 190], [150, 132], [204, 96]], { w: 16, color: "#ffffff", seed: 330, taper: [0.3, 0.4] });
  g.restore();
});
export const coinEdgeTex = () => {
  const t = paintTex("a-coin-edge", 256, 32, (g) => {
    g.fillStyle = "#f2b42c"; g.fillRect(0, 0, 256, 32);
    for (let x = 2; x < 256; x += 8) BR.stroke(g, [[x, 2], [x + 0.5, 30]], { w: 3, color: "#c27c0e", seed: x, taper: [0.1, 0.1], smooth: false });
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); t.needsUpdate = true;
  return t;
};
/** soft round glow (white on transparent, used additively) */
export const glowTex = () => paintTex("a-glow", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 14; i++) { g.globalAlpha = 0.07; BR.dab(g, 64, 64, 62 - i * 4.2, 62 - i * 4.2, "#ffffff", 400 + i, 0, 0.05); }
  g.globalAlpha = 1;
});

// ---------------------------------------------------------------- schoolbooks
export type BookLook = { title: string; color: string; doodle: "math" | "pencil" | "atom" | "abc" | "globe" };
export const BOOKS: BookLook[] = [
  { title: "MATH", color: "#e5443a", doodle: "math" },
  { title: "HOMEWORK", color: "#3a86ff", doodle: "pencil" },
  { title: "SCIENCE", color: "#3fbf5a", doodle: "atom" },
  { title: "READING", color: "#8f5cff", doodle: "abc" },
  { title: "HISTORY", color: "#ff9f1c", doodle: "globe" },
];
const dark = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return `#${c.getHexString()}`; };
/** cover texture, 304 x 400 (= the book's front face, 0.95 x 1.25) */
export const bookCoverTex = (b: BookLook) => paintTex(`a-book-cover-${b.title}`, 304, 400, (g) => {
  g.fillStyle = b.color; g.fillRect(0, 0, 304, 400);
  for (let i = 0; i < 6; i++) BR.stroke(g, [[-10, 40 + i * 64], [310, 50 + i * 62]], { w: 10, seed: 500 + i, color: dark(b.color, 0.9), taper: [0, 0], jit: 0.3 });
  brushRect(g, 10, 10, 284, 380, dark(b.color, 1.0), 501, 10);
  BR.outline(g, BR.roundPoly(rectPts(18, 18, 268, 364), 10), { w: 6, seed: 502, color: "#fff6dc", k: 0.3 });
  brushRect(g, 34, 60, 236, 96, "#fff6dc", 503, 10, 1.5);
  inkRect(g, 34, 60, 236, 96, 504, 4);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK;
  fitText(g, b.title, 152, 112, 66, 212);
  const cx = 152, cy = 266;
  if (b.doodle === "math") { inkText(g, "2+2", cx, cy - 22, 70, "#fff6dc", { lw: 8 }); inkText(g, "= ?", cx, cy + 50, 60, "#ffe14d", { lw: 8 }); }
  else if (b.doodle === "pencil") {
    const P = BR.wobble(BR.roundPoly([[cx - 90, cy + 40], [cx + 60, cy - 70], [cx + 84, cy - 46], [cx - 66, cy + 64]], 6), 1, 505);
    BR.fill(g, P, "#ffd23a"); BR.outline(g, P, { w: 6, seed: 506, color: INK });
    BR.fill(g, [[cx - 90, cy + 40], [cx - 66, cy + 64], [cx - 104, cy + 80]], "#f2c79a"); BR.dab(g, cx - 99, cy + 74, 6, 6, INK, 507);
    BR.fill(g, BR.wobble([[cx + 60, cy - 70], [cx + 84, cy - 46], [cx + 98, cy - 60], [cx + 74, cy - 84]], 0.8, 508), "#ff8fa3");
  } else if (b.doodle === "atom") {
    for (let k = 0; k < 3; k++) BR.outline(g, BR.blob(cx, cy, 92, 30, { seed: 510 + k, rot: (k * Math.PI) / 3, wob: 0.02 }), { w: 6, seed: 511 + k, color: "#fff6dc", k: 0.2 });
    BR.dab(g, cx, cy, 18, 18, "#ffe14d", 515); BR.outline(g, BR.blob(cx, cy, 18, 18, { seed: 516 }), { w: 4, seed: 517, color: INK });
  } else if (b.doodle === "abc") { inkText(g, "ABC", cx, cy, 86, "#fff6dc", { lw: 9 }); }
  else {
    const O = BR.blob(cx, cy, 70, 70, { seed: 520, wob: 0.02 });
    BR.fill(g, O, "#7ae0ff"); BR.fill(g, BR.blob(cx - 18, cy - 10, 34, 24, { seed: 521, wob: 0.15 }), "#5ad15a"); BR.fill(g, BR.blob(cx + 30, cy + 26, 22, 16, { seed: 522, wob: 0.15 }), "#5ad15a");
    BR.outline(g, O, { w: 6, seed: 523, color: INK });
  }
});
export const bookBackTex = (b: BookLook) => paintTex(`a-book-back-${b.title}`, 304, 400, (g) => {
  g.fillStyle = dark(b.color, 0.92); g.fillRect(0, 0, 304, 400);
  BR.outline(g, BR.roundPoly(rectPts(18, 18, 268, 364), 10), { w: 5, seed: 530, color: dark(b.color, 0.7), k: 0.3 });
  for (let i = 0; i < 7; i++) BR.stroke(g, [[50, 110 + i * 28], [250 - (i % 3) * 30, 112 + i * 28]], { w: 4, seed: 531 + i, color: dark(b.color, 0.75) });
});
/** spine, 72 x 400 (0.22 x 1.25), title running bottom to top */
export const bookSpineTex = (b: BookLook) => paintTex(`a-book-spine-${b.title}`, 72, 400, (g) => {
  g.fillStyle = dark(b.color, 0.85); g.fillRect(0, 0, 72, 400);
  for (const y of [26, 374]) BR.stroke(g, [[0, y], [72, y + 1]], { w: 6, seed: 540 + y, color: "#fff6dc", taper: [0, 0] });
  g.save(); g.translate(36, 200); g.rotate(-Math.PI / 2);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff6dc"; fitText(g, b.title, 0, 3, 40, 300);
  g.restore();
});
/** page edges (lines along the long side) */
export const pagesTex = () => paintTex("a-book-pages", 256, 64, (g) => {
  g.fillStyle = "#fbf3dc"; g.fillRect(0, 0, 256, 64);
  for (let y = 3; y < 64; y += 4) BR.stroke(g, [[0, y], [256, y + ((y * 5) % 3) - 1]], { w: 1.2, seed: y, color: "#d9ccaa", taper: [0, 0] });
});
/** shredded book paper: ruled page strips | coloured cover strips (one 256 x 256 atlas, picked per strip by uv) */
export const shredTex = () => paintTex("a-shred", 256, 256, (g) => {
  g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 256; y += 12) BR.stroke(g, [[0, y], [128, y + 1]], { w: 1.6, seed: y, color: "#8fb0d9", taper: [0, 0] });
  BR.stroke(g, [[22, 0], [22, 256]], { w: 2, seed: 9, color: "#e58a8a", taper: [0, 0] });
  for (let i = 0; i < 12; i++) BR.stroke(g, [[30 + (i % 3) * 20, 20 + i * 20], [70 + (i % 4) * 12, 22 + i * 20]], { w: 2.2, seed: 20 + i, color: "#4a4a5a" });
  BOOKS.slice(0, 4).forEach((b, k) => { g.fillStyle = b.color; g.fillRect(128 + k * 32, 0, 32, 256); });
});

// ---------------------------------------------------------------- phones and tablets
export type PhoneScreen = "apps" | "lock" | "off" | "chat";
const APP_COLS = ["#ff5a5a", "#ffb02e", "#ffe14d", "#5ad15a", "#2ec4b6", "#3a86ff", "#8f5cff", "#ff5ac8", "#ffffff"];
export const phoneScreenTex = (kind: PhoneScreen) => paintTex(`a-phone-${kind}`, 128, 256, (g) => {
  const W = 128, H = 256, r = BR.rng(kind.length * 17);
  if (kind === "off") {
    g.fillStyle = "#0b0d14"; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = 0.35; BR.stroke(g, [[20, 70], [70, 22]], { w: 10, seed: 3, color: "#8fa3c8", taper: [0.3, 0.3] }); g.restore();
    return;
  }
  g.fillStyle = kind === "lock" ? "#4b3fbf" : kind === "chat" ? "#f4f4f8" : "#1d2a52"; g.fillRect(0, 0, W, H);
  if (kind === "lock") {
    for (let i = 0; i < 5; i++) BR.stroke(g, [[-10, 160 + i * 22], [138, 120 + i * 26]], { w: 14, seed: 40 + i, color: i % 2 ? "#6a4cff" : "#3a2fa0", taper: [0, 0] });
    g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `44px "${DISPLAY}"`; g.fillText("9:00", W / 2, 70);
    return;
  }
  if (kind === "chat") {
    for (let i = 0; i < 6; i++) { const me = i % 2 === 1, w = 50 + r() * 30; brushRect(g, me ? W - w - 10 : 10, 22 + i * 38, w, 26, me ? "#3a86ff" : "#dcdce6", 50 + i, 10, 0.8); }
    return;
  }
  for (let row = 0; row < 5; row++) for (let col = 0; col < 4; col++) {
    const x = 12 + col * 28, y = 30 + row * 36;
    brushRect(g, x, y, 20, 20, APP_COLS[Math.floor(r() * APP_COLS.length)], 60 + row * 4 + col, 6, 0.6);
  }
  brushRect(g, 10, 222, 108, 24, "#2b3a6a", 90, 10, 0.6);
});
/** a fresh tablet's welcome screen: flat teal, our block-buck cube, a brush smile (no logos) */
export const tabletHelloTex = () => paintTex("a-tablet-hello", 320, 224, (g) => {
  g.fillStyle = "#1f8f96"; g.fillRect(0, 0, 320, 224);
  for (let i = 0; i < 5; i++) BR.stroke(g, [[-10, 40 + i * 44], [330, 20 + i * 48]], { w: 18, seed: 700 + i, color: i % 2 ? "#23a0a6" : "#1b7f86", taper: [0, 0] });
  drawBlockBuck(g, 160, 100, 56, 710);
  BR.stroke(g, [[120, 176], [160, 194], [200, 176]], { w: 9, seed: 711, color: "#ffffff", taper: [0.25, 0.3] });
});

// ---------------------------------------------------------------- the live broadcast (960 x 600 design)
export type BroadcastState = { pose: string; mouth?: string | null; expr?: string; dot: boolean; blink?: number };
export const BC_W = 960, BC_H = 600;
/** the presidential address on air: studio curtain, two flags, the kid president behind the podium with the eagle
 *  emblem, a lower third "PRESIDENTIAL ADDRESS" with a red LIVE box (blinking dot), a 9:00 PM bug */
export function drawBroadcast(g: G, s: BroadcastState, W = BC_W, H = BC_H) {
  g.save(); g.scale(W / BC_W, H / BC_H);
  const w = BC_W, h = BC_H;
  g.fillStyle = "#1b2c66"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) BR.stroke(g, [[i * 64 + 10, -10], [i * 64 + 22, h * 0.5], [i * 64 + 8, h + 10]], { w: 26 + (i % 3) * 8, seed: 800 + i, color: i % 2 ? "#23387e" : "#15224f", taper: [0, 0] });
  // flags on poles at both sides
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? 70 : w - 70;
    BR.stroke(g, [[x0, 40], [x0, h * 0.8]], { w: 9, seed: 810 + side, color: "#d9b25a", taper: [0, 0] });
    BR.dab(g, x0, 36, 11, 11, "#ffd23a", 812 + side);
    g.save(); g.translate(x0 + side * 6, 60); g.scale(side, 1); drawFlag(g, 0, 0, 150, 96, 820); g.restore();
  }
  // the kid president
  const gen = genOf("alpha"), opts: Record<string, unknown> = { expr: s.expr ?? "smug", pose: s.pose, seed: 1 };
  if (s.mouth) opts.mouth = s.mouth;
  if (s.blink) opts.blink = s.blink;
  const hb = STYLE.headBox(gen, { pose: s.pose }), k = (h * 0.15) / hb.r;
  g.save(); g.translate(w / 2 - hb.cx * k, h * 0.3 - hb.cy * k); g.scale(k, k); STYLE.drawCharacter(g, gen, opts); g.restore();
  // podium + mics + emblem
  const pod = BR.wobble(BR.roundPoly([[w / 2 - 190, h * 0.58], [w / 2 + 190, h * 0.58], [w / 2 + 160, h + 20], [w / 2 - 160, h + 20]], 8), 1.4, 830);
  BR.fill(g, pod, "#6e4527");
  BR.fill(g, BR.wobble(rectPts(w / 2 - 205, h * 0.55, 410, 30), 1, 831), "#8a5a33");
  BR.outline(g, BR.roundPoly(rectPts(w / 2 - 205, h * 0.55, 410, 30), 6), { w: 4, seed: 832, color: INK });
  BR.outline(g, pod, { w: 5, seed: 833, color: INK, k: 0.3 });
  for (const sx of [-1, 1]) {
    BR.stroke(g, [[w / 2 + sx * 30, h * 0.55], [w / 2 + sx * 44, h * 0.47], [w / 2 + sx * 30, h * 0.43]], { w: 5, seed: 840 + sx, color: "#2a2a30", taper: [0, 0.1] });
    BR.dab(g, w / 2 + sx * 28, h * 0.425, 10, 13, "#2a2a30", 842 + sx);
  }
  drawEagle(g, w / 2, h * 0.72, 62, 850);
  // lower third
  brushRect(g, 26, h * 0.83, w * 0.7, 74, "#f7f3ea", 860, 8, 1.4);
  g.fillStyle = "#1b2c66"; g.textAlign = "left"; g.textBaseline = "middle"; fitText(g, "PRESIDENTIAL ADDRESS", 46, h * 0.83 + 40, 50, w * 0.7 - 40);
  brushRect(g, 26 + w * 0.7 + 12, h * 0.83, w - (26 + w * 0.7 + 12) - 26, 74, "#d9182a", 861, 8, 1.4);
  const lx = 26 + w * 0.7 + 12;
  if (s.dot) BR.dab(g, lx + 40, h * 0.83 + 37, 15, 15, "#ffffff", 862);
  else BR.outline(g, BR.blob(lx + 40, h * 0.83 + 37, 14, 14, { seed: 863 }), { w: 3, seed: 864, color: "#ffd6d6" });
  g.fillStyle = "#ffffff"; g.font = `54px "${DISPLAY}"`; g.fillText("LIVE", lx + 66, h * 0.83 + 41);
  // 9:00 PM bug
  brushRect(g, w - 196, 26, 170, 56, "#0d1638", 870, 8, 1);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = `40px "${DISPLAY}"`; g.fillText("9:00 PM", w - 111, 57);
  g.restore();
}
/** broadcast state at local frame t of the address: talking mouth flaps, LIVE dot blinking every 15 f, the 6-7 gesture
 *  from `sixAt` (podium67a / b every 4 f, else cheer) */
export function broadcastAt(t: number, o: { sixAt?: number | null; expr?: string; pose67?: (t: number) => string } = {}): BroadcastState {
  const six = o.sixAt != null && t >= o.sixAt;
  const flap = ["closed", "open", "small", "wide", "closed", "o"][Math.floor(Math.max(0, t) / 3) % 6];
  return {
    pose: six && o.pose67 ? o.pose67(t) : "default",
    mouth: six ? null : flap, expr: six ? "laugh" : o.expr ?? "smug",
    dot: Math.floor(Math.max(0, t) / 15) % 2 === 0,
  };
}

// ---------------------------------------------------------------- stock board (1600 x 1000 design)
export const TICKERS = ["LOOTZ", "NOOBX", "YEETO", "BLOKK", "CUBIX", "GAMRZ", "COINZ", "SNAKZ", "PIXLO", "DRIPZ", "MOBZY", "VIBEZ", "LAGGO", "SPAWN", "POGGO", "RIZZO", "BRUHX", "GLOWY"];
export type BoardState = { t: number; flip0: number; flipStep: number; plunge0: number; plunge1: number };
const BOARD_GREEN = "#38e070", BOARD_RED = "#ff2a3a";
/** price / change of ticker i (invented numbers, deterministic) */
const tick = (i: number) => { const r = BR.rng(900 + i); return { p: 20 + r() * 380, c: 0.4 + r() * 6 }; };
function arrow(g: G, x: number, y: number, s: number, up: boolean, col: string, seed: number) {
  const P: Pt[] = up ? [[x, y - s], [x + s, y + s * 0.6], [x - s, y + s * 0.6]] : [[x, y + s], [x + s, y - s * 0.6], [x - s, y - s * 0.6]];
  BR.fill(g, BR.wobble(P, 0.6, seed), col);
}
export function drawBoard(g: G, s: BoardState, W = 1600, H = 1000) {
  g.save(); g.scale(W / 1600, H / 1000);
  const t = s.t, crashed = t >= s.plunge0;
  g.fillStyle = crashed ? "#2a0208" : "#0b1120"; g.fillRect(0, 0, 1600, 1000);
  // header
  brushRect(g, 20, 16, 1560, 86, crashed ? "#5a0612" : "#16223e", 950, 8, 1.2);
  g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = "#ffffff"; g.font = `60px "${DISPLAY}"`;
  g.fillText("BLOCK STOCK EXCHANGE", 48, 64);
  g.textAlign = "right"; g.fillStyle = crashed ? BOARD_RED : "#ffd23a"; g.fillText("9:01 PM", 1550, 64);
  // chart panel
  const px = 30, py = 126, pw = 970, ph = 560;
  brushRect(g, px, py, pw, ph, crashed ? "#3a0610" : "#0f1a33", 951, 8, 1.2);
  for (let i = 1; i < 5; i++) BR.stroke(g, [[px + 20, py + (ph * i) / 5], [px + pw - 20, py + (ph * i) / 5]], { w: 2, seed: 952 + i, color: crashed ? "#5a1220" : "#22325a", taper: [0, 0] });
  for (let i = 1; i < 7; i++) BR.stroke(g, [[px + (pw * i) / 7, py + 20], [px + (pw * i) / 7, py + ph - 20]], { w: 2, seed: 958 + i, color: crashed ? "#5a1220" : "#22325a", taper: [0, 0] });
  g.textAlign = "left"; g.fillStyle = "#ffffff"; g.font = `52px "${DISPLAY}"`; g.fillText("BLOK 500", px + 30, py + 52);
  // the line: drifts up with noise, then drops straight down off the panel
  const N = 46, x0 = px + 30, x1 = px + pw * 0.8, r = BR.rng(970);
  const pts: Pt[] = [];
  let v = 0.32;
  const live = Math.min(N, Math.floor(N * 0.72 + Math.max(0, t) * 0.5));
  for (let i = 0; i <= live; i++) { v += 0.012 + (r() - 0.45) * 0.05; pts.push([x0 + ((x1 - x0) * i) / N, py + ph * (0.9 - Math.min(0.75, v))]); }
  const last = pts[pts.length - 1];
  const pu = Math.min(1, Math.max(0, (t - s.plunge0) / Math.max(1, s.plunge1 - s.plunge0)));
  const lineCol = crashed ? BOARD_RED : BOARD_GREEN;
  g.save(); g.beginPath(); g.rect(px, py, pw, ph + 400); g.clip();
  BR.stroke(g, pts, { w: 11, seed: 975, color: lineCol, taper: [0.02, 0], jit: 0.08 });
  if (crashed) {
    const yEnd = last[1] + (py + ph + 300 - last[1]) * pu ** 0.7;
    BR.stroke(g, [last, [last[0] + 6, yEnd]], { w: 13, seed: 976, color: BOARD_RED, taper: [0, 0.2], jit: 0.05 });
    arrow(g, last[0] + 6, Math.min(yEnd, py + ph - 30), 26, false, BOARD_RED, 977);
  } else BR.dab(g, last[0], last[1], 11, 11, BOARD_GREEN, 978);
  g.restore();
  // index value
  g.textAlign = "right"; g.font = `64px "${DISPLAY}"`;
  if (crashed) { g.fillStyle = BOARD_RED; g.fillText(`-${Math.round(40 + 59.9 * pu)}%`, px + pw - 30, py + 56); }
  else { g.fillStyle = BOARD_GREEN; g.fillText("+2.4%", px + pw - 30, py + 56); }
  // ticker cells: 2 columns x 6 rows at the right, 2 x 3 under the chart; each flips green -> red in a cascade
  const cells: [number, number, number, number][] = [];
  for (let row = 0; row < 6; row++) for (let col = 0; col < 2; col++) cells.push([1030 + col * 280, 126 + row * 145, 266, 132]);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) cells.push([30 + col * 328, 710 + row * 140, 314, 126]);
  cells.forEach(([cx, cy, cw, chh], i) => {
    const order = (cx > 1000 ? 0 : 3) + Math.floor((cy - 126) / 145) + (cx > 1000 ? (cx - 1030) / 280 : (cx - 30) / 328) * 0.5;
    const tf = s.flip0 + order * s.flipStep, u = (t - tf) / 4;            // 4-frame split-flap
    const red = u >= 0.5, sq = u > 0 && u < 1 ? Math.abs(Math.cos(u * Math.PI)) : 1;
    const { p, c } = tick(i), col = red ? BOARD_RED : BOARD_GREEN;
    g.save(); g.translate(cx + cw / 2, cy + chh / 2); g.scale(1, Math.max(0.04, sq)); g.translate(-(cx + cw / 2), -(cy + chh / 2));
    brushRect(g, cx, cy, cw, chh, red ? "#4a0410" : "#0f1a33", 1000 + i, 6, 1);
    BR.stroke(g, [[cx + 8, cy + chh / 2], [cx + cw - 8, cy + chh / 2 + 1]], { w: 2, seed: 1030 + i, color: "#000000", taper: [0, 0] });
    g.textAlign = "left"; g.fillStyle = "#ffffff"; fitText(g, TICKERS[i % TICKERS.length], cx + 16, cy + 36, 44, cw - 90);
    arrow(g, cx + cw - 36, cy + 36, 18, !red, col, 1050 + i);
    g.fillStyle = col; g.font = `40px "${DISPLAY}"`; g.fillText(red ? (p * 0.04).toFixed(2) : p.toFixed(2), cx + 16, cy + chh - 34);
    g.textAlign = "right"; g.fillText(red ? `-${(88 + c * 1.9).toFixed(1)}%` : `+${c.toFixed(1)}%`, cx + cw - 14, cy + chh - 34);
    g.restore();
  });
  g.restore();
}

// ---------------------------------------------------------------- "6 7" (hand-brushed digits)
type Digit = "6" | "7" | "67";
const DIGITS: Record<"6" | "7", Pt[][]> = {
  "6": [[[560, 170], [440, 190], [330, 300], [270, 470], [285, 660], [380, 800], [520, 820], [620, 730], [640, 590], [560, 480], [430, 470], [330, 560], [300, 640]]],
  "7": [[[910, 200], [1100, 186], [1330, 196]], [[1330, 196], [1240, 380], [1160, 590], [1110, 820]]],
};
const DIGIT_C: Record<"6" | "7", Pt> = { "6": [455, 495], "7": [1120, 503] };
/** the giant "6 7": fat brush digits, inked, with a flat dark shadow and an orange shade side (transparent background).
 *  "67" = both side by side on 1600 x 1000; "6" / "7" alone = that digit centred on 900 x 1000 (stack them in a 9:16 frame). */
export const sixSevenTex = (which: Digit = "67") => paintTex(`a-six-seven-${which}`, which === "67" ? 1600 : 900, 1000, (g) => {
  g.clearRect(0, 0, 1600, 1000);
  const ds = (which === "67" ? ["6", "7"] : [which]) as ("6" | "7")[];
  if (which !== "67") { const c = DIGIT_C[which]; g.translate(450 - c[0], 500 - c[1]); }
  const strokes: [Pt[], number][] = [];
  ds.forEach((d) => DIGITS[d].forEach((p, k) => strokes.push([p, (d === "6" ? 0 : 1) + k])));
  const pass = (dx: number, dy: number, w: number, col: string, seedK: number) => {
    for (const [p, k] of strokes) BR.stroke(g, p.map(([x, y]) => [x + dx, y + dy] as Pt), { w, seed: 1100 + k * 7 + seedK, color: col, taper: [0.08, 0.12], tip: 0.5, jit: 0.1 });
  };
  pass(22, 26, 190, "#2c1a12", 0);        // flat drop shadow
  pass(0, 0, 196, "#2c1a12", 1);          // ink rim
  pass(4, 6, 150, "#ff8a1f", 2);          // orange shade side
  pass(-3, -3, 138, "#ffd23a", 3);        // yellow face
  g.save(); g.globalAlpha = 0.9;
  if (ds.includes("6")) BR.stroke(g, [[470, 230], [380, 300], [330, 420]], { w: 26, seed: 1190, color: "#fff7c2", taper: [0.3, 0.4] });
  if (ds.includes("7")) BR.stroke(g, [[960, 186], [1140, 176]], { w: 24, seed: 1191, color: "#fff7c2", taper: [0.3, 0.4] });
  g.restore();
});
