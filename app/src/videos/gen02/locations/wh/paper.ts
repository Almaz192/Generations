// Brush-drawn paper things for the Oval Office: the rug with an ORIGINAL eagle emblem (no seal, no shield, no text),
// the declaration document (title lettering, filler text, a signature that writes itself, a rubber stamp), the wall
// calendar pages (one per year), a landscape painting, door / panel / book textures. Everything through the brush kit;
// text in the channel fonts.
import { BR, DISPLAY, HAND, paintTex, rng, Pt } from "./kit";

type G = CanvasRenderingContext2D;
export const INK = "#2c1a12";
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const starPts = (cx: number, cy: number, R: number, r = R * 0.42, rot = -Math.PI / 2): Pt[] =>
  Array.from({ length: 10 }, (_, i) => { const a = rot + (i * Math.PI) / 5, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as Pt; });
const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 160): Pt[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; });

/** hand lettering: each glyph slightly rotated / lifted (seeded), centred on x */
export function letter(g: G, s: string, x: number, y: number, size: number, color: string, seed = 1, font = DISPLAY, spacing = 0.04) {
  g.save();
  g.font = `${size}px "${font}"`; g.textBaseline = "alphabetic"; g.fillStyle = color;
  const ws = [...s].map((ch) => g.measureText(ch).width + size * spacing), W = ws.reduce((a, b) => a + b, 0) - size * spacing;
  const r = rng(seed);
  let cx = x - W / 2;
  [...s].forEach((ch, i) => {
    g.save(); g.translate(cx + ws[i] / 2, y + (r() - 0.5) * size * 0.06); g.rotate((r() - 0.5) * 0.07);
    g.textAlign = "center"; g.fillText(ch, 0, 0); g.restore();
    cx += ws[i];
  });
  g.restore();
  return W;
}

// ---------------------------------------------------------------- the rug (top view, 2048 x 1640 = the ellipse)
export type RugColors = { field: string; border: string; band: string; emblem: string; emblemDark: string; star: string };
export const RUG_70S: RugColors = { field: "#d6a448", border: "#7a4a22", band: "#e9c46e", emblem: "#f6e3a6", emblemDark: "#8a5a26", star: "#fff2c8" };
export const RUG_80S: RugColors = { field: "#3e5f93", border: "#1f2f55", band: "#9fb6d8", emblem: "#e8c25a", emblemDark: "#1c2a4c", star: "#f4ecd2" };
/** an original eagle: frontal, wings raised in a V, fanned tail, head turned, nothing in its claws */
function eagle(g: G, cx: number, cy: number, s: number, fill: string, dark: string, seed: number) {
  const P = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [cx + x * s, cy + y * s]);
  const wing = (m: number): Pt[] => P([[0.1 * m, -0.05], [0.5 * m, -0.42], [0.82 * m, -0.78], [0.98 * m, -0.86], [0.92 * m, -0.62], [1.0 * m, -0.55], [0.86 * m, -0.4], [0.94 * m, -0.3], [0.76 * m, -0.18], [0.82 * m, -0.06], [0.55 * m, 0.04], [0.22 * m, 0.12]]);
  for (const m of [-1, 1]) {
    const w = BR.wobble(BR.roundPoly(wing(m), 6 * s / 100), 1.5, seed + m, true);
    BR.fill(g, w, fill);
    BR.outline(g, w, { w: 5 * s / 100, color: dark, seed: seed + 3 + m, k: 0.3 });
    for (let k = 0; k < 4; k++) BR.stroke(g, P([[0.28 * m + k * 0.13 * m, -0.05 - k * 0.12], [0.5 * m + k * 0.12 * m, -0.3 - k * 0.14]]), { w: 3 * s / 100, color: dark, seed: seed + 10 + k, taper: [0.3, 0.5] });
  }
  const body = BR.wobble(P([[-0.2, -0.12], [0.2, -0.12], [0.24, 0.2], [0.14, 0.46], [0, 0.52], [-0.14, 0.46], [-0.24, 0.2]]), 1.2, seed + 5, true);
  BR.fill(g, body, fill); BR.outline(g, body, { w: 5 * s / 100, color: dark, seed: seed + 6, k: 0.3 });
  const tail = BR.wobble(P([[-0.1, 0.48], [0.1, 0.48], [0.26, 0.78], [0.08, 0.72], [0, 0.82], [-0.08, 0.72], [-0.26, 0.78]]), 1.0, seed + 7, true);
  BR.fill(g, tail, fill); BR.outline(g, tail, { w: 4 * s / 100, color: dark, seed: seed + 8, k: 0.3 });
  const head = BR.wobble(P([[-0.12, -0.14], [-0.1, -0.3], [0.02, -0.38], [0.14, -0.34], [0.26, -0.3], [0.17, -0.24], [0.12, -0.16]]), 0.8, seed + 9, true);
  BR.fill(g, head, "#fbf6e8"); BR.outline(g, head, { w: 4 * s / 100, color: dark, seed: seed + 11, k: 0.3 });
  BR.fill(g, P([[0.2, -0.33], [0.32, -0.3], [0.22, -0.25]]), "#e2a83a");
  BR.dab(g, cx + 0.07 * s, cy - 0.31 * s, 2.6 * s / 100, 2.4 * s / 100, dark, seed + 12);
  for (const m of [-1, 1]) BR.stroke(g, P([[0.06 * m, 0.42], [0.1 * m, 0.56], [0.16 * m, 0.6]]), { w: 4 * s / 100, color: "#e2a83a", seed: seed + 13 + m, taper: [0.2, 0.4] });
}
export const rugTex = (c: RugColors, key: string) => paintTex(`oval-rug-${key}`, 2048, 1640, (g) => {
  const W = 2048, H = 1640, cx = W / 2, cy = H / 2;
  g.clearRect(0, 0, W, H);
  BR.fill(g, BR.wobble(ellipse(cx, cy, W / 2 - 6, H / 2 - 6), 2, 1, true), c.border);
  BR.fill(g, BR.wobble(ellipse(cx, cy, W / 2 - 70, H / 2 - 70), 2, 2, true), c.band);
  // border motif: small dabs around the band
  for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; BR.dab(g, cx + Math.cos(a) * (W / 2 - 38), cy + Math.sin(a) * (H / 2 - 38), 9, 9, c.band, i); }
  BR.fill(g, BR.wobble(ellipse(cx, cy, W / 2 - 120, H / 2 - 120), 2, 3, true), c.field);
  // woven texture: faint brush flecks
  const r = rng(5);
  g.save(); g.globalAlpha = 0.08;
  for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H; BR.stroke(g, [[x, y], [x + 18, y + (r() - 0.5) * 3]], { w: 3, color: r() < 0.5 ? "#000000" : "#ffffff", seed: i, taper: [0.3, 0.3] }); }
  g.restore();
  // inner ring of 13 stars + a sunburst of short rays, then the eagle
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; BR.stroke(g, [[cx + Math.cos(a) * 300, cy + Math.sin(a) * 270], [cx + Math.cos(a) * 520, cy + Math.sin(a) * 440]], { w: 10, color: c.band, seed: 40 + i, taper: [0.1, 0.6] }); }
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 - Math.PI / 2; BR.fill(g, BR.wobble(starPts(cx + Math.cos(a) * 600, cy + Math.sin(a) * 500, 34), 0.8, 60 + i), c.star); }
  BR.outline(g, BR.wobble(ellipse(cx, cy, 680, 580), 3, 7, true), { w: 10, color: c.band, seed: 8, k: 0.2 });
  eagle(g, cx, cy + 30, 300, c.emblem, c.emblemDark, 21);
});

// ---------------------------------------------------------------- the declaration document (portrait, 1000 x 1320)
export const DOC = { w: 1000, h: 1320 };
/** a cursive signature path (design px, inside the 1000 x 1320 page): a tall capital loop, looped humps of varying
 *  height (a prolate cycloid), then an underline flourish sweeping back left */
const SIG: Pt[] = (() => {
  const out: Pt[] = [], x0 = 452, y0 = 1092, a = 8.5, b = 15, H = [118, 34, 30, 92, 28, 44, 26, 30];
  for (let i = 0; i <= 26; i++) { const t = (i / 26) * Math.PI * 2; out.push([x0 - 18 + Math.sin(t) * 22 - t * 2, y0 - 12 - (1 - Math.cos(t * 0.5)) * 70 + Math.sin(t) * 6]); }
  const N = H.length, steps = N * 22;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * N * Math.PI * 2, k = Math.min(N - 1, Math.floor(t / (Math.PI * 2)));
    out.push([x0 + a * t - b * Math.sin(t), y0 - (H[k] * (1 - Math.cos(t))) / 2 + Math.sin(t * 0.37) * 4]);
  }
  const [ex, ey] = out[out.length - 1];
  out.push([ex + 22, ey + 6], [ex + 30, ey + 22], [ex - 40, ey + 40], [x0 + 120, y0 + 44], [x0 - 10, y0 + 38], [x0 - 60, y0 + 26]);
  return out;
})();
export function drawDocument(g: G, title: string, signed: number, seed = 3) {
  const { w: W, h: H } = DOC;
  g.fillStyle = "#f3ead2"; g.fillRect(0, 0, W, H);
  const r = rng(seed);
  g.save(); g.globalAlpha = 0.1;
  for (let i = 0; i < 60; i++) BR.dab(g, r() * W, r() * H, 20 + r() * 40, 10 + r() * 20, "#c9b48a", i);
  for (const [a, b] of [[[0, 6], [W, 8]], [[0, H - 6], [W, H - 8]], [[6, 0], [8, H]], [[W - 6, 0], [W - 8, H]]] as [Pt, Pt][]) BR.stroke(g, [a, b], { w: 22, color: "#b89b62", seed: a[0] + b[1], taper: [0, 0] });
  g.restore();
  BR.outline(g, rect(46, 46, W - 92, H - 92), { w: 9, color: "#7a1f24", seed: 1, k: 0.2 });
  BR.outline(g, rect(64, 64, W - 128, H - 128), { w: 4, color: "#7a1f24", seed: 2, k: 0.2 });
  // title: split at the colon: "DECLARATION OF WAR:" / "GERMANY"
  const [l1, l2] = title.includes(":") ? [title.slice(0, title.indexOf(":") + 1), title.slice(title.indexOf(":") + 1).trim()] : [title, ""];
  const fit = (s: string, max: number, size: number) => { g.save(); g.font = `${size}px "${DISPLAY}"`; const wv = g.measureText(s).width; g.restore(); return Math.min(size, (size * max) / Math.max(1, wv * 1.08)); };
  const s1 = fit(l1, W - 200, 78), s2 = l2 ? fit(l2, W - 220, 150) : 0;
  letter(g, l1, W / 2, 205, s1, INK, seed + 1);
  if (l2) letter(g, l2, W / 2, 205 + s2 + 20, s2, "#7a1f24", seed + 2);
  const yLine = 205 + (l2 ? s2 + 60 : 50);
  BR.stroke(g, [[180, yLine], [W / 2, yLine + 6], [W - 180, yLine]], { w: 8, color: INK, seed: 9, taper: [0.3, 0.3] });
  // body text (neutral filler) + scribble lines
  g.save(); g.fillStyle = "#3a2a20"; g.font = `40px "${HAND}"`; g.textAlign = "left";
  const lines = ["Whereas the President has decided,", "and whereas it is very important,", "it is hereby declared, effective", "IMMEDIATELY, as follows:"];
  lines.forEach((s, i) => g.fillText(s, 130, yLine + 80 + i * 56));
  g.restore();
  for (let i = 0; i < 6; i++) {
    const y = yLine + 330 + i * 52, x1 = W - 130 - (i === 5 ? 300 : r() * 60);
    const pts: Pt[] = []; for (let x = 130; x <= x1; x += 22) pts.push([x, y + Math.sin(x * 0.09 + i) * 5 + (r() - 0.5) * 4]);
    BR.stroke(g, pts, { w: 5, color: "#6a5646", seed: 20 + i, taper: [0.1, 0.2] });
  }
  // signature line + label
  BR.stroke(g, [[420, 1110], [W - 120, 1112]], { w: 4, color: INK, seed: 31, taper: [0, 0] });
  g.save(); g.fillStyle = INK; g.font = `44px "${DISPLAY}"`; g.fillText("X", 370, 1104); g.font = `36px "${HAND}"`; g.textAlign = "center"; g.fillText("THE PRESIDENT", (420 + W - 120) / 2, 1160); g.restore();
  if (signed > 0) {
    const n = Math.max(2, Math.round(SIG.length * Math.min(1, signed)));
    BR.stroke(g, SIG.slice(0, n), { w: 7, color: "#1c2a6a", seed: 41, taper: [0.15, signed >= 1 ? 0.3 : 0.02], tip: 0.3 });
  }
}
/** where the signing pen tip is (0..1 along the signature) in page uv (0..1, y down) */
export const signatureTip = (signed: number): [number, number] => { const p = SIG[Math.min(SIG.length - 1, Math.max(0, Math.round((SIG.length - 1) * Math.min(1, signed))))]; return [p[0] / DOC.w, p[1] / DOC.h]; };

/** the rubber stamp (transparent): a rotated red box with brush-worn lettering */
export const stampTex = (text: string, color = "#c8202c") => paintTex(`oval-stamp-${text}-${color}`, 720, 300, (g) => {
  g.clearRect(0, 0, 720, 300);
  g.save(); g.translate(360, 150); g.rotate(-0.1); g.translate(-360, -150);
  BR.outline(g, BR.wobble(rect(40, 50, 640, 200), 2, 3, true), { w: 16, color, seed: 4, k: 0.15 });
  BR.outline(g, BR.wobble(rect(62, 72, 596, 156), 2, 5, true), { w: 6, color, seed: 6, k: 0.15 });
  const size = Math.min(120, 1100 / Math.max(4, text.length));
  letter(g, text, 360, 150 + size * 0.36, size, color, 12);
  // worn ink: knock out specks
  g.globalCompositeOperation = "destination-out";
  const r = rng(9);
  for (let i = 0; i < 140; i++) BR.dab(g, 40 + r() * 640, 50 + r() * 200, 2 + r() * 5, 1.5 + r() * 3, "#000", i);
  g.restore();
});

// ---------------------------------------------------------------- wall calendar page (480 x 660)
export const CAL = { w: 480, h: 660 };
export function drawCalendarPage(g: G, year: number, accent = "#c8302c") {
  const { w: W, h: H } = CAL;
  g.fillStyle = "#f6efdc"; g.fillRect(0, 0, W, H);
  BR.fill(g, BR.wobble(rect(-6, -6, W + 12, 150), 1.5, year, true), accent);
  g.save(); g.fillStyle = "#fff6e4"; g.font = `52px "${HAND}"`; g.textAlign = "center"; g.fillText("JANUARY", W / 2, 118); g.restore();
  letter(g, String(year), W / 2, 330, 190, INK, year);
  // day grid: 5 rows x 7 brush ticks with tiny numbers
  g.save(); g.fillStyle = "#6a5646"; g.font = `24px "${HAND}"`; g.textAlign = "center";
  const start = (year * 5 + Math.floor(year / 4)) % 7;
  for (let d = 1; d <= 31; d++) { const k = d - 1 + start, cx = 60 + (k % 7) * 60, cy = 400 + Math.floor(k / 7) * 48; g.fillText(String(d), cx, cy); }
  g.restore();
  for (let rI = 0; rI <= 5; rI++) BR.stroke(g, [[34, 372 + rI * 48], [W - 34, 373 + rI * 48]], { w: 2, color: "#cdbf9e", seed: year + rI, taper: [0, 0] });
  BR.outline(g, rect(8, 8, W - 16, H - 16), { w: 5, color: "#b9a77f", seed: year + 50, k: 0.1 });
}

// ---------------------------------------------------------------- decor
/** a generic landscape painting (river valley at dawn) */
export const paintingTex = (key: string, sky = "#f2d39a") => paintTex(`oval-painting-${key}`, 720, 520, (g) => {
  const W = 720, H = 520;
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  BR.fill(g, BR.wobble([[0, 260], [180, 200], [330, 240], [480, 180], [720, 230], [720, 520], [0, 520]], 4, 3, true), "#8aa0a8");
  BR.fill(g, BR.wobble([[0, 330], [240, 290], [420, 320], [720, 290], [720, 520], [0, 520]], 4, 4, true), "#6f8a5a");
  BR.fill(g, BR.wobble([[200, 520], [330, 360], [380, 360], [560, 520]], 3, 5, true), "#a9c2c8");
  BR.fill(g, BR.wobble([[0, 420], [200, 400], [260, 520], [0, 520]], 3, 6, true), "#4f6a40");
  BR.dab(g, 560, 120, 46, 44, "#fff1c8", 7);
  for (let i = 0; i < 9; i++) BR.dab(g, 40 + i * 22, 380 - (i % 3) * 14, 22, 30, "#3f5a34", 20 + i);
});
/** painted door panels */
export const ovalDoorTex = (color: string) => paintTex(`oval-door-${color}`, 300, 640, (g) => {
  g.fillStyle = color; g.fillRect(0, 0, 300, 640);
  for (const [x, y, w, h] of [[30, 30, 240, 150], [30, 210, 240, 190], [30, 430, 240, 180]]) {
    BR.outline(g, rect(x, y, w, h), { w: 8, color: "rgba(0,0,0,0.22)", seed: x + y, k: 0.2 });
    BR.stroke(g, [[x + 8, y + h - 6], [x + w - 6, y + h - 6]], { w: 5, color: "rgba(255,255,255,0.3)", seed: y, taper: [0, 0] });
  }
  BR.dab(g, 262, 330, 10, 10, "#d8b25a", 2);
});
/** wainscot panels (repeats along the wall every 1.2 m) */
export const wainscotTex = (base: string, line: string) => paintTex(`oval-wains-${base}`, 512, 400, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 400);
  BR.outline(g, rect(40, 60, 432, 270), { w: 9, color: line, seed: 3, k: 0.2 });
  BR.outline(g, rect(62, 82, 388, 226), { w: 4, color: line, seed: 4, k: 0.2 });
});
/** the bright view through a window: sky and soft garden (on purpose overexposed) */
export const windowViewTex = (key: string, sky: [string, string], ground: string) => paintTex(`oval-view-${key}`, 300, 640, (g) => {
  g.fillStyle = sky[0]; g.fillRect(0, 0, 300, 640);
  BR.fill(g, BR.wobble([[0, 300], [300, 280], [300, 640], [0, 640]], 3, 2, true), sky[1]);
  for (let i = 0; i < 12; i++) BR.dab(g, (i * 53) % 300, 470 + (i % 3) * 30, 60, 40, ground, i);
  BR.fill(g, BR.wobble([[0, 560], [300, 545], [300, 640], [0, 640]], 2, 3, true), ground);
  const mun = "#f7f4ec";
  for (const x of [100, 200]) BR.stroke(g, [[x, 0], [x + 1, 640]], { w: 9, color: mun, seed: x, taper: [0, 0] });
  for (const y of [128, 256, 320, 384, 512]) BR.stroke(g, [[0, y], [300, y + 1]], { w: y === 320 ? 18 : 9, color: mun, seed: y, taper: [0, 0] });
  BR.outline(g, rect(5, 5, 290, 630), { w: 12, color: mun, seed: 9, k: 0.1 });
});
/** book spines for the shelves (greyscale-ish, tinted per instance) */
export const spineTex = () => paintTex("oval-spines", 128, 256, (g) => {
  g.fillStyle = "#d8d0c4"; g.fillRect(0, 0, 128, 256);
  for (const y of [30, 52, 200, 222]) BR.stroke(g, [[0, y], [128, y + 1]], { w: 6, color: "#f2e2b0", seed: y, taper: [0, 0] });
  BR.stroke(g, [[64, 80], [64, 170]], { w: 10, color: "#bdb3a4", seed: 3, taper: [0.2, 0.2] });
});
/** cassette in the boombox window */
export const cassetteTex = () => paintTex("oval-cassette", 256, 160, (g) => {
  g.fillStyle = "#26262c"; g.fillRect(0, 0, 256, 160);
  BR.fill(g, BR.wobble(rect(28, 26, 200, 108), 1.2, 2, true), "#e9e2d0");
  BR.fill(g, BR.wobble(rect(40, 36, 176, 34), 1, 3, true), "#ff5aa8");
  g.save(); g.fillStyle = INK; g.font = `24px "${HAND}"`; g.textAlign = "center"; g.fillText("MIX '85", 128, 62); g.restore();
  for (const x of [88, 168]) { BR.dab(g, x, 102, 20, 20, "#3a3a40", x); BR.dab(g, x, 102, 8, 8, "#e9e2d0", x + 1); }
});
