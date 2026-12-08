// Video 06, 2026 Christmas Eve kitchen (agent E): everything DRAWN (brush kit characters/brush.js, channel fonts).
// Cached canvas textures, power-of-two sizes (mipmaps + anisotropy from gen01 paintTex): Alpha's letter (lined paper +
// kid handwriting), the game poster on his tablet (our own sunny palm-tree city at sunset, no title), his writing hand with
// a pen, his head + shoulder seen over the shoulder, cookies, Christmas cards.
import { paintTex } from "../../../gen01/paint";
import { B, HAND, DISPLAY, INK, Pt, rect, rrect, text, hash } from "../../../gen01/locations/genz/draw";

// ---------------------------------------------------------------- Alpha's own colours (characters/styles/inkcolor.js COL.alpha)
const SKIN = "#f6c8a2", HAIR = "#7c4524", HOOD = "#ff7f2a", BLUSH = "#f4876c", PEN_BLUE = "#2a4fb8";
const shadeOf = (c: string) => B.mix(c, "#6a4a52", 0.24);
const inkC = (g: CanvasRenderingContext2D, P: Pt[], w: number, seed: number) => B.outline(g, P, { w, seed, heavy: 0.7, k: 0.62, pieces: 2, over: 0.07, color: INK, jit: 0.22 });
function tube(a: Pt, b: Pt, wa: number, wb: number): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
}

// ================================================================ the letter (US letter sheet 0.216 x 0.279 m)
/** design space 1024 x 1323 (canvas 1024 x 2048: drawn with a non-uniform scale, mapped back by the plane) */
export const SHEET = { w: 1024, h: 1323, mw: 0.216, mh: 0.279, cw: 1024, ch: 2048 };
const RULE0 = 236, RULE_DY = 84;
export const ruleY = (k: number) => RULE0 + RULE_DY * k;
/** handwritten rows: text, rule index, size, x start; `x0`/`x1` (design px of the written extent) are measured when drawn */
type Row = { text: string; k: number; size: number; x: number; x0: number; x1: number; y: number; under?: boolean };
export const ROWS: Row[] = [
  { text: "Dear Santa,", k: 0, size: 84, x: 150, x0: 0, x1: 0, y: 0 },
  { text: "1. PS5 ........ $599.99", k: 2, size: 80, x: 150, x0: 0, x1: 0, y: 0 },
  { text: "2. GTA 6 ....... $79.99", k: 3, size: 80, x: 150, x0: 0, x1: 0, y: 0 },
  { text: "- - - - - - - - - - - - -", k: 4, size: 60, x: 150, x0: 0, x1: 0, y: 0 },
  { text: "TOTAL: $679.98", k: 6, size: 96, x: 150, x0: 0, x1: 0, y: 0, under: true },
];
export const ROW_COUNT = ROWS.length;
/** reveal segments, filled when the ink texture is drawn: the text rows in order, then the underline strokes (design px) */
export const SEGS: { v0: number; v1: number; x0: number; x1: number }[] = [];

/** lined notebook sheet: cream paper, blue rules, red margin, three punched holes, a doodled tree + snowflakes on top */
export const paperTex = () => paintTex("g06e-paper", SHEET.cw, SHEET.ch, (g) => {
  g.scale(SHEET.cw / SHEET.w, SHEET.ch / SHEET.h);
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, SHEET.w, SHEET.h);
  for (let i = 0; i < 18; i++) B.dab(g, hash(i, 2) * SHEET.w, hash(i, 5) * SHEET.h, 90 + hash(i, 7) * 90, 70, "rgba(190,170,120,0.05)", i);
  for (let k = 0; k < 13; k++) B.stroke(g, [[34, ruleY(k)], [SHEET.w - 30, ruleY(k) + (k % 2 ? 1.5 : -1)]], { w: 3.2, seed: 20 + k, color: "#8fb4dc", taper: [0.02, 0.02] });
  B.stroke(g, [[118, 0], [121, SHEET.h]], { w: 4, seed: 40, color: "#e58a8a", taper: [0, 0] });
  for (const y of [190, 660, 1130]) { B.fill(g, B.blob(52, y, 17, 17, { seed: y, wob: 0.04 }), "#d9d4c6"); B.fill(g, B.blob(52, y, 11, 11, { seed: y + 1, wob: 0.04 }), "#a9a496"); }
  // top-right doodle: a little tree with a star, two snowflakes (green / red / yellow marker)
  const tx = 840, ty = 150;
  B.fill(g, [[tx, ty - 96], [tx + 62, ty + 8], [tx - 62, ty + 8]], "#4fae5a"); B.outline(g, [[tx, ty - 96], [tx + 62, ty + 8], [tx - 62, ty + 8]], { w: 5, seed: 41, color: "#1f5a2a", k: 0.4 });
  B.fill(g, [[tx, ty - 40], [tx + 78, ty + 60], [tx - 78, ty + 60]], "#4fae5a"); B.outline(g, [[tx, ty - 40], [tx + 78, ty + 60], [tx - 78, ty + 60]], { w: 5, seed: 42, color: "#1f5a2a", k: 0.4 });
  B.fill(g, rect(tx - 10, ty + 60, 20, 26), "#8a5a34");
  for (const [x, y, c] of [[tx - 18, ty - 20, "#e03a3a"], [tx + 24, ty + 14, "#ffd23a"], [tx - 34, ty + 40, "#ffd23a"], [tx + 40, ty + 44, "#e03a3a"]] as [number, number, string][]) B.fill(g, B.blob(x, y, 7, 7, { seed: x }), c);
  B.stroke(g, [[tx - 12, ty - 100], [tx + 12, ty - 100], [tx - 10, ty - 120], [tx, ty - 90], [tx + 10, ty - 120], [tx - 12, ty - 100]], { w: 4, seed: 43, color: "#e6b020" });
  for (const [x, y, r] of [[660, 120, 30], [950, 60, 22]] as [number, number, number][]) for (let a = 0; a < 3; a++) {
    const t = (a * Math.PI) / 3 + 0.3; B.stroke(g, [[x - Math.cos(t) * r, y - Math.sin(t) * r], [x + Math.cos(t) * r, y + Math.sin(t) * r]], { w: 4, seed: x + a, color: "#5aa8e6", taper: [0.2, 0.2] });
  }
});

/** the handwriting (transparent): blue ballpoint, kid letters (jittered baseline / slant per character); measures each row */
export const inkTex = () => paintTex("g06e-ink", SHEET.cw, SHEET.ch, (g) => {
  g.scale(SHEET.cw / SHEET.w, SHEET.ch / SHEET.h);
  g.clearRect(0, 0, SHEET.w, SHEET.h);
  const under: { v0: number; v1: number; x0: number; x1: number }[] = [];
  g.textBaseline = "alphabetic"; g.fillStyle = PEN_BLUE; g.strokeStyle = PEN_BLUE; g.lineJoin = "round"; g.lineCap = "round";
  SEGS.length = 0;
  ROWS.forEach((r, ri) => {
    g.font = `${r.size}px "${HAND}"`;
    const base = ruleY(r.k) - 9;
    let x = r.x;
    r.y = base;
    for (let i = 0; i < r.text.length; i++) {
      const ch = r.text[i], w = g.measureText(ch).width * (ch === " " ? 1 : 1.02);
      if (ch !== " ") {
        g.save();
        g.translate(x + w / 2, base + (hash(i, ri + 3) - 0.5) * 7);
        g.rotate((hash(i, ri + 11) - 0.5) * 0.12);
        g.lineWidth = 2.4; g.globalAlpha = 0.93;
        g.fillText(ch, -w / 2, 0); g.strokeText(ch, -w / 2, 0);
        g.restore();
      }
      x += w;
    }
    r.x0 = r.x - 8; r.x1 = x + 6;
    SEGS.push({ v0: base - r.size * 1.0, v1: base + 16, x0: r.x0, x1: r.x1 });
    if (r.under) {
      under.push({ v0: base + 16, v1: base + 40, x0: r.x - 16, x1: x + 10 }, { v0: base + 40, v1: base + 68, x0: r.x - 24, x1: x + 26 });            // the double underline (kid style: two quick strokes, the second a little longer)
      B.stroke(g, [[r.x - 6, base + 22], [(r.x + x) / 2, base + 27], [x + 8, base + 20]], { w: 7, seed: 71, color: PEN_BLUE, taper: [0.08, 0.15] });
      B.stroke(g, [[r.x - 14, base + 44], [(r.x + x) / 2, base + 50], [x + 22, base + 41]], { w: 7, seed: 72, color: PEN_BLUE, taper: [0.08, 0.15] });
    }
  });
  SEGS.push(...under);
});

// ================================================================ the game poster on his tablet (our own, no title)
export const POSTER = { w: 1280, h: 896, cw: 2048, ch: 1024 };
export const posterTex = () => paintTex("g06e-poster", POSTER.cw, POSTER.ch, (g) => {
  g.scale(POSTER.cw / POSTER.w, POSTER.ch / POSTER.h);
  const W = POSTER.w, H = POSTER.h;
  // flat sky bands, deep purple at the top to sunny yellow at the horizon
  const bands = ["#3b2a78", "#5a2f86", "#8a3a90", "#b8438a", "#e0566f", "#f77f58", "#ffa94e", "#ffd25e"];
  const hz = 560;
  bands.forEach((c, i) => B.fill(g, rect(0, (hz / bands.length) * i - 2, W, hz / bands.length + 4), c));
  // sun with soft stripes
  const sun = B.blob(W * 0.5, hz - 70, 190, 190, { seed: 5, wob: 0.015, n: 80 });
  B.fill(g, sun, "#fff2b8");
  B.clip(g, sun, () => { for (let k = 0; k < 5; k++) B.fill(g, rect(W * 0.5 - 200, hz - 70 + 20 + k * 30, 400, 6 + k * 3), "#ffb458"); });
  // distant skyline (violet) with lit windows
  const sky: Pt[] = [[0, hz]];
  let x = 0, i = 0;
  while (x < W) { const w = 50 + hash(i, 3) * 70, h = 90 + hash(i, 4) * 190; sky.push([x, hz - h], [x + w, hz - h]); x += w; i++; }
  sky.push([W, hz]);
  B.fill(g, sky, "#6a3a8e");
  for (let k = 0; k < 120; k++) { const wx = hash(k, 8) * W, wy = hz - 20 - hash(k, 9) * 190; B.fill(g, rect(wx, wy, 6, 9), hash(k, 6) > 0.5 ? "#ffd96a" : "#ff9ac0"); }
  // sea strip + glints
  B.fill(g, rect(0, hz, W, 90), "#ff8a6a");
  for (let k = 0; k < 16; k++) B.stroke(g, [[W * 0.5 - 150 + hash(k, 1) * 300, hz + 8 + k * 5], [W * 0.5 - 100 + hash(k, 2) * 300, hz + 8 + k * 5]], { w: 5, seed: k, color: "#fff2b8", taper: [0.2, 0.2] });
  // near-mid buildings (pink / teal / cream, art-deco-ish blocks with awnings) along the street
  const mid: [number, number, number, string][] = [[40, 380, 150, "#ff6f91"], [200, 320, 130, "#3fc1b0"], [340, 410, 120, "#ffe1a8"], [820, 400, 130, "#ff6f91"], [960, 340, 150, "#3fc1b0"], [1110, 420, 150, "#ffe1a8"]];
  for (const [bx, top, bw, c] of mid) {
    const P = B.wobble(B.roundPoly(rect(bx, top + 100, bw, hz + 150 - top - 100), 6), 1.2, bx);
    B.fill(g, P, c); B.flatShadow(g, P, shadeOf(c), 14, 16); B.outline(g, P, { w: 5, seed: bx + 1, color: "#3a1c4a", k: 0.4 });
    for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) B.fill(g, rect(bx + 22 + q * (bw / 2 - 4), top + 128 + r * 60, 26, 34), "#fff2b8");
  }
  // road + palm-lined sidewalk
  B.fill(g, rect(0, hz + 90, W, H - hz - 90), "#4a2c5e");
  B.fill(g, [[W * 0.5 - 40, hz + 90], [W * 0.5 + 40, hz + 90], [W * 0.8, H], [W * 0.2, H]], "#5c3a72");
  for (let k = 0; k < 6; k++) B.stroke(g, [[W * 0.5, hz + 100 + k * 55], [W * 0.5, hz + 128 + k * 55]], { w: 6 + k * 2, seed: k, color: "#ffd25e", taper: [0.1, 0.1] });
  // two big palms in the foreground (dark silhouettes against the sky), one on each side
  const palm = (px: number, py: number, s: number, lean: number, seed: number) => {
    const trunk = B.smooth([[px, py], [px + lean * 0.4, py - 190 * s], [px + lean, py - 380 * s]], false, 3);
    B.stroke(g, trunk, { w: 22 * s, seed, color: "#2a1840", taper: [0.2, 0.55] });
    const top: Pt = [px + lean, py - 380 * s];
    for (let a = 0; a < 8; a++) {
      const ang = -Math.PI / 2 + (a - 3.5) * 0.52, L = (170 + hash(a, seed) * 60) * s;
      const mid: Pt = [top[0] + Math.cos(ang) * L * 0.6, top[1] + Math.sin(ang) * L * 0.6 - 30 * s];
      const end: Pt = [top[0] + Math.cos(ang) * L, top[1] + Math.sin(ang) * L * 0.55 + 52 * s];
      B.stroke(g, B.smooth([top, mid, end], false, 3), { w: 26 * s, seed: seed + a, color: "#241438", taper: [0.15, 0.9] });
    }
  };
  palm(120, H + 20, 1.05, 70, 31); palm(1170, H + 30, 0.95, -60, 41); palm(300, hz + 110, 0.5, 20, 51); palm(1000, hz + 110, 0.5, -20, 61);
  // a little open-top car cruising (generic, no badge)
  const cx = 640, cy = 735;
  const body = B.wobble(B.roundPoly([[cx - 110, cy], [cx + 110, cy], [cx + 104, cy - 38], [cx + 40, cy - 52], [cx - 30, cy - 52], [cx - 108, cy - 34]], 12), 1, 9);
  B.fill(g, body, "#ff4a6a"); B.outline(g, body, { w: 5, seed: 7, color: "#3a1c4a", k: 0.4 });
  for (const wx of [cx - 62, cx + 66]) { B.fill(g, B.blob(wx, cy + 2, 24, 24, { seed: wx }), "#2a1840"); B.fill(g, B.blob(wx, cy + 2, 10, 10, { seed: wx + 2 }), "#ffe1a8"); }
  // tablet UI: status bar, a pre-order pill with the price
  B.fill(g, rect(0, 0, W, 54), "rgba(20,10,40,0.45)");
  text(g, "7:15", 40, 28, { size: 32, font: HAND, color: "#ffffff" });
  B.stroke(g, [[W - 140, 28], [W - 104, 28]], { w: 8, seed: 3, color: "#ffffff" }); B.stroke(g, [[W - 90, 18], [W - 90, 38]], { w: 10, seed: 4, color: "#ffffff" });
  const pill = B.wobble(B.roundPoly(rect(W / 2 - 210, H - 92, 420, 62), 31), 1, 77);
  B.fill(g, pill, "#ffffff"); B.outline(g, pill, { w: 5, seed: 78, color: "#3a1c4a", k: 0.4 });
  text(g, "OUT NOW", W / 2, H - 60, { size: 38, font: DISPLAY, color: "#3a1c4a", align: "center" });
});

// ================================================================ his writing hand (top view, a stick pen)
/** design 1408 x 2304 px = 0.24 m wide; texture up = away from him, right = his right. The pen tip at HAND_TIP */
export const HAND_TEX = { w: 1408, h: 2304, m: 0.235, cw: 1024, ch: 2048 };
export const HAND_TIP: Pt = [300, 300];
export const handTex = () => paintTex("g06e-hand", HAND_TEX.cw, HAND_TEX.ch, (g) => {
  g.scale(HAND_TEX.cw / HAND_TEX.w, HAND_TEX.ch / HAND_TEX.h);
  const T = HAND_TIP, d: Pt = [0.74, 0.67];
  const at = (u: number, v: number): Pt => [T[0] + u * d[0] - v * d[1], T[1] + u * d[1] + v * d[0]];
  const W = 46;
  const wrist = at(470, 40), dir: Pt = [0.3, 0.95];
  const elbow: Pt = [wrist[0] + dir[0] * 2100, wrist[1] + dir[1] * 2100];
  const arm = B.wobble(B.smooth([...tube(wrist, elbow, 230, 280)], true, 2), 2.5, 11, true);
  const handP = B.wobble(B.smooth([at(190, -95), at(300, -150), at(430, -140), at(510, -60), at(510, 120), at(420, 185), at(290, 175), at(210, 110), at(165, 10)], true, 2), 3, 12, true);
  const ang = Math.atan2(d[1], d[0]);
  const index = B.blob(...at(205, -32), 112, 44, { nTop: 2.2, nBot: 2.2, rot: ang, wob: 0.05, seed: 13, n: 60 });
  const thumb = B.blob(...at(215, 70), 92, 42, { nTop: 2.2, nBot: 2.2, rot: ang - 0.55, wob: 0.05, seed: 14, n: 60 });
  for (const P of [arm, handP, index]) B.fill(g, B.movePts(P, 26, 34), "rgba(70,48,44,0.16)");
  const skin = (P: Pt[], w: number, seed: number, sh = 16) => { B.fill(g, P, SKIN); if (sh) B.flatShadow(g, P, shadeOf(SKIN), sh, sh * 1.25); inkC(g, P, w, seed); };
  skin(arm, W, 22, 18); skin(handP, W * 0.9, 23, 14); skin(thumb, W * 0.7, 24, 0);
  // the orange hoodie sleeve over the forearm, a ribbed cuff at its end
  const s0: Pt = [wrist[0] + dir[0] * 250, wrist[1] + dir[1] * 250];
  const sleeve = B.wobble(B.smooth([...tube(s0, elbow, 330, 360)], true, 2), 2.5, 17, true);
  B.fill(g, sleeve, HOOD); B.flatShadow(g, sleeve, shadeOf(HOOD), 16, 20); inkC(g, sleeve, W, 18);
  const cuff = B.wobble(B.smooth([...tube(s0, [s0[0] + dir[0] * 90, s0[1] + dir[1] * 90], 335, 335)], true, 2), 1.5, 19, true);
  B.fill(g, cuff, B.mix(HOOD, "#8a3a10", 0.22)); inkC(g, cuff, W * 0.7, 20);
  for (let k = -3; k <= 3; k++) B.stroke(g, [[s0[0] + k * 44 - dir[1] * 0, s0[1] + 6], [s0[0] + k * 44 + dir[0] * 80, s0[1] + 84]], { w: 5, seed: 90 + k, color: B.mix(HOOD, "#6a2a08", 0.5), taper: [0.2, 0.2] });
  for (let k = 0; k < 3; k++) B.stroke(g, [at(290 + k * 6, -128 + k * 78), at(325 + k * 6, -112 + k * 78)], { w: W * 0.32, seed: 26 + k, color: INK, taper: [0.3, 0.4] });
  B.stroke(g, [at(440, 150), at(370, 168), at(300, 160)], { w: W * 0.3, seed: 30, color: INK, taper: [0.3, 0.3] });
  // the pen: a plain blue stick pen (white grip, silver tip), resting in the web of the thumb, index finger over it
  const L = 560, hw = 21;
  B.fill(g, B.movePts([at(70, -hw), at(L, -hw), at(L, hw), at(70, hw)], 14, 18), "rgba(70,48,44,0.2)");
  B.fill(g, [at(110, -hw), at(L, -hw), at(L, hw), at(110, hw)], PEN_BLUE);
  B.stroke(g, [at(116, hw * 0.35), at(L - 6, hw * 0.35)], { w: 6, seed: 15, color: B.mix(PEN_BLUE, "#ffffff", 0.45), taper: [0.05, 0.05] });
  B.fill(g, [at(0, 0), at(40, -9), at(80, -hw * 0.8), at(80, hw * 0.8), at(40, 9)], "#c9ced6");
  B.fill(g, [at(78, -hw - 1), at(190, -hw - 1), at(190, hw + 1), at(78, hw + 1)], "#f4f2ec");
  B.fill(g, [at(L - 120, -hw - 2), at(L + 8, -hw - 2), at(L + 8, hw + 2), at(L - 120, hw + 2)], B.mix(PEN_BLUE, "#0a1a50", 0.3));   // cap clip end
  inkC(g, [at(-2, 0), at(80, -hw * 0.9), at(L + 10, -hw - 2), at(L + 14, 0), at(L + 10, hw + 2), at(80, hw * 0.9)], W * 0.5, 17);
  B.stroke(g, [at(190, -hw), at(190, hw)], { w: W * 0.3, seed: 18, color: INK });
  skin(index, W * 0.7, 25, 0);
});

// ================================================================ his head + right shoulder from behind-right ("lost profile")
/** design 1700 x 2200 (canvas 2048 x 2048); head centre at OTS_HEAD, radius OTS_R. The left, right and bottom edges cut
 *  the head / body: keep them outside the frame. */
export const OTS_TEX = { w: 1700, h: 2200, cw: 2048, ch: 2048 };
export const OTS_HEAD: Pt = [190, 470];
export const OTS_R = 430;
export const otsTex = () => paintTex("g06e-ots", OTS_TEX.cw, OTS_TEX.ch, (g) => {
  g.scale(OTS_TEX.cw / OTS_TEX.w, OTS_TEX.ch / OTS_TEX.h);
  const [cx, cy] = OTS_HEAD, R = OTS_R, W = 30;
  const torso = B.wobble(B.smooth([[-60, 1010], [60, 905], [200, 862], [420, 858], [620, 900], [790, 990], [900, 1120], [1000, 1400], [1100, 2300], [-60, 2300]], true, 2), 3, 40, true);
  const armA: Pt = [800, 1090], armB: Pt = [1420, 1660];
  const sleeve = B.wobble(B.smooth([...tube(armA, armB, 360, 330)], true, 2), 2.5, 41, true);
  const upperArm = B.wobble(B.smooth(tube([1380, 1620], [1800, 2000], 260, 250), true, 2), 2.5, 42, true);
  B.fill(g, upperArm, SKIN); B.flatShadow(g, upperArm, shadeOf(SKIN), 14, 18); inkC(g, upperArm, W, 44);
  B.fill(g, torso, HOOD); B.flatShadow(g, torso, shadeOf(HOOD), 18, 22); inkC(g, torso, W, 43);
  for (let k = 0; k < 4; k++) B.stroke(g, [[300 + k * 110, 1320 + k * 40], [330 + k * 115, 1900]], { w: 8, seed: 80 + k, color: B.mix(HOOD, "#8a3a10", 0.5), taper: [0.1, 0.4] });
  B.fill(g, sleeve, HOOD); B.flatShadow(g, sleeve, shadeOf(HOOD), 14, 18); inkC(g, sleeve, W, 45);
  B.stroke(g, B.smooth([[1290, 1800], [1420, 1690], [1520, 1520]], false, 2), { w: W * 0.8, seed: 46, color: INK, taper: [0.15, 0.15] });
  // the bunched hood at the back of the neck (a big soft lump), the neck above it
  const neck = B.wobble(B.smooth([[cx - 90, cy + 300], [cx + 250, cy + 290], [cx + 270, 880], [cx - 70, 885]], true, 2), 2, 47, true);
  B.fill(g, neck, SKIN); B.flatShadow(g, neck, shadeOf(SKIN), 0, -40); inkC(g, neck, W * 0.8, 48);
  const hood = B.wobble(B.smooth([[cx - 220, 960], [cx - 150, 800], [cx + 20, 770], [cx + 230, 820], [cx + 330, 940], [cx + 200, 1030], [cx - 80, 1040]], true, 2), 3, 49, true);
  B.fill(g, hood, B.mix(HOOD, "#ffffff", 0.06)); B.flatShadow(g, hood, shadeOf(HOOD), 14, 20); inkC(g, hood, W, 50);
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
  B.fill(g, ear, SKIN); B.dab(g, cx + 296, cy + 46, 32, 52, B.rgba("#e9a58e", 0.9), 163, -0.18);
  inkC(g, ear, W * 0.85, 164);
  B.stroke(g, B.smooth([[cx + 278, cy - 20], [cx + 306, cy], [cx + 308, cy + 46], [cx + 290, cy + 84]], false, 2), { w: W * 0.45, seed: 165, color: INK, taper: [0.3, 0.4] });
});

// ================================================================ cookies, cards, small drawn bits
/** a cookie top (256 x 256, transparent): kind 0 star, 1 tree, 2 gingerbread, 3 round with sprinkles */
export const cookieTex = (kind: number) => paintTex(`g06e-cookie${kind}`, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const c = 128;
  const col = ["#e8b86a", "#d9ad63", "#b9783a", "#ecc07a"][kind];
  let P: Pt[];
  if (kind === 0) P = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 52 : 112; return [c + Math.cos(a) * r, c + Math.sin(a) * r] as Pt; });
  else if (kind === 1) P = [[c, 16], [c + 50, 90], [c + 24, 90], [c + 76, 160], [c + 28, 160], [c + 28, 214], [c - 28, 214], [c - 28, 160], [c - 76, 160], [c - 24, 90], [c - 50, 90]];
  else if (kind === 2) P = [[c - 28, 24], [c + 28, 24], [c + 36, 80], [c + 100, 70], [c + 106, 112], [c + 40, 130], [c + 70, 220], [c + 20, 226], [c, 160], [c - 20, 226], [c - 70, 220], [c - 40, 130], [c - 106, 112], [c - 100, 70], [c - 36, 80]];
  else P = B.blob(c, c, 98, 98, { seed: 4, wob: 0.03, n: 40 });
  const S = kind === 3 ? P : B.wobble(B.roundPoly(P, 10), 1.2, kind + 3, true);
  B.fill(g, S, col); B.flatShadow(g, S, B.mix(col, "#7a4a1a", 0.4), 10, 14); B.outline(g, S, { w: 6, seed: kind + 9, color: "#6a3e1a", k: 0.4 });
  if (kind === 0) B.stroke(g, [[c - 40, c - 6], [c - 14, c + 20], [c + 14, c - 6], [c + 40, c + 20]], { w: 8, seed: 3, color: "#fffdf4" });
  if (kind === 1) { B.stroke(g, [[c - 20, 100], [c + 20, 118], [c - 30, 140], [c + 30, 168]], { w: 8, seed: 5, color: "#4fae5a" }); for (const [x, y, k] of [[c - 12, 96, "#e03a3a"], [c + 20, 150, "#ffd23a"], [c - 30, 170, "#e03a3a"]] as [number, number, string][]) B.fill(g, B.blob(x, y, 7, 7, { seed: x }), k); }
  if (kind === 2) { for (const y of [100, 128, 156]) B.fill(g, B.blob(c, y, 7, 7, { seed: y }), "#e03a3a"); B.stroke(g, [[c - 16, 54], [c, 64], [c + 16, 54]], { w: 6, seed: 7, color: "#fffdf4" }); }
  if (kind === 3) for (let i = 0; i < 12; i++) B.stroke(g, [[c - 60 + hash(i, 1) * 120, c - 60 + hash(i, 2) * 120], [c - 52 + hash(i, 1) * 120, c - 56 + hash(i, 2) * 120]], { w: 8, seed: i, color: ["#e03a3a", "#4fae5a", "#ffd23a", "#5aa8e6"][i % 4] });
});

/** a Christmas card (256 x 384): kind 0 snowman, 1 tree, 2 stocking + holly, 3 santa hat, 4 reindeer-ish star */
export const cardTex = (kind: number) => paintTex(`g06e-card${kind}`, 256, 512, (g) => {
  g.scale(1, 512 / 384);
  const bg = ["#d9322e", "#2f7d4a", "#f6efe0", "#2b4fa0", "#f2c230"][kind];
  const P = B.wobble(rect(4, 4, 248, 376), 1.2, kind + 70, true);
  B.fill(g, P, bg); B.outline(g, P, { w: 5, seed: kind + 71, color: "#5a3a2a", k: 0.3 });
  const inner = B.wobble(rect(22, 22, 212, 340), 1, kind + 72, true);
  B.fill(g, inner, kind === 2 ? "#e8f2fa" : "#fbf5e6"); B.outline(g, inner, { w: 3, seed: kind + 73, color: "#8a6a4a", k: 0.3 });
  const c = 128;
  if (kind === 0) {
    B.fill(g, B.blob(c, 270, 62, 58, { seed: 3 }), "#ffffff"); B.fill(g, B.blob(c, 190, 44, 42, { seed: 4 }), "#ffffff");
    B.outline(g, B.blob(c, 270, 62, 58, { seed: 3 }), { w: 4, seed: 5, color: INK, k: 0.3 }); B.outline(g, B.blob(c, 190, 44, 42, { seed: 4 }), { w: 4, seed: 6, color: INK, k: 0.3 });
    B.fill(g, [[c - 36, 160], [c + 36, 160], [c + 24, 120], [c - 24, 120]], "#2a2a30");
    B.fill(g, [[c - 4, 192], [c + 40, 198], [c - 4, 202]], "#ff8a3d");
  } else if (kind === 1) {
    B.fill(g, [[c, 80], [c + 70, 220], [c - 70, 220]], "#2f7d4a"); B.fill(g, [[c, 150], [c + 90, 310], [c - 90, 310]], "#2f7d4a");
    B.fill(g, rect(c - 14, 310, 28, 34), "#8a5a34"); B.fill(g, B.blob(c, 74, 14, 14, { seed: 8 }), "#ffd23a");
    for (const [x, y] of [[c - 20, 190], [c + 28, 240], [c - 40, 280], [c + 50, 296]] as Pt[]) B.fill(g, B.blob(x, y, 8, 8, { seed: x }), "#e03a3a");
  } else if (kind === 2) {
    B.fill(g, [[c - 30, 90], [c + 30, 90], [c + 30, 220], [c + 70, 250], [c + 40, 290], [c - 30, 250]], "#d9322e"); B.fill(g, rect(c - 36, 84, 72, 26), "#ffffff");
    for (const [x, y] of [[c - 60, 310], [c - 36, 320]] as Pt[]) B.fill(g, B.blob(x, y, 20, 10, { seed: x, rot: 0.6 }), "#2f7d4a");
    B.fill(g, B.blob(c - 46, 316, 7, 7, { seed: 2 }), "#d9322e");
  } else if (kind === 3) {
    B.fill(g, [[c - 70, 250], [c + 70, 250], [c + 10, 90]], "#d9322e"); B.fill(g, rect(c - 80, 244, 160, 34), "#ffffff"); B.fill(g, B.blob(c + 18, 86, 20, 20, { seed: 4 }), "#ffffff");
  } else {
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; B.stroke(g, [[c, 200], [c + Math.cos(a) * 70, 200 + Math.sin(a) * 70]], { w: 16, seed: i, color: "#d9322e", taper: [0.1, 0.5] }); }
  }
  text(g, ["HAPPY", "MERRY", "JOY", "NOEL", "HO HO"][kind], c, 345, { size: 34, font: DISPLAY, color: ["#d9322e", "#2f7d4a", "#2b4fa0", "#d9322e", "#2b4fa0"][kind], align: "center" });
});

/** a gift tag / envelope face for "SANTA" (the letter's envelope, 512 x 256) */
export const envelopeTex = () => paintTex("g06e-envelope", 512, 256, (g) => {
  const P = B.wobble(rect(4, 4, 504, 248), 1.5, 3, true);
  B.fill(g, P, "#fbf5e6"); B.outline(g, P, { w: 5, seed: 5, color: "#8a6a4a", k: 0.3 });
  B.stroke(g, [[8, 8], [256, 150], [504, 8]], { w: 4, seed: 6, color: "#b89a70", taper: [0.1, 0.1] });
  text(g, "TO: SANTA", 256, 184, { size: 44, font: HAND, color: PEN_BLUE, align: "center" });
  text(g, "NORTH POLE", 256, 226, { size: 30, font: HAND, color: PEN_BLUE, align: "center" });
  B.fill(g, rect(432, 20, 54, 62), "#e03a3a"); B.stroke(g, [[440, 30], [478, 72]], { w: 4, seed: 9, color: "#ffffff" });
});

/** the milk + cookies plate card is 3D; the wreath ring colour map (256 x 256, transparent): green ring, red bow, berries */
export const wreathTex = () => paintTex("g06e-wreath", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, r = 86 + (i % 2) * 6; B.stroke(g, [[128 + Math.cos(a) * (r - 12), 128 + Math.sin(a) * (r - 12)], [128 + Math.cos(a + 0.3) * (r + 18), 128 + Math.sin(a + 0.3) * (r + 18)]], { w: 20, seed: i, color: i % 3 ? "#2f7d4a" : "#3d9a58", taper: [0.2, 0.5] }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7; B.fill(g, B.blob(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88, 7, 7, { seed: i }), "#d9322e"); }
  const bow = [[128, 226], [92, 250], [96, 214]] as Pt[], bow2 = [[128, 226], [164, 250], [160, 214]] as Pt[];
  B.fill(g, bow, "#d9322e"); B.fill(g, bow2, "#d9322e"); B.fill(g, B.blob(128, 226, 10, 10, { seed: 3 }), "#b0201c");
});

/** a very small paper snowflake on the window (128 x 128, transparent) */
export const snowflakeTex = (k: number) => paintTex(`g06e-snow${k}`, 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  for (let a = 0; a < 3; a++) { const t = (a * Math.PI) / 3 + k * 0.3; B.stroke(g, [[64 - Math.cos(t) * 52, 64 - Math.sin(t) * 52], [64 + Math.cos(t) * 52, 64 + Math.sin(t) * 52]], { w: 7, seed: a + k, color: "#ffffff", taper: [0.2, 0.2] }); }
});

void rrect;
