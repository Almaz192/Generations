// Video 07 (agent B): everything DRAWN in the 1986 kitchen and in the sick-note inserts (brush kit characters/brush.js via
// the gen01 helpers, channel fonts), as canvas textures. Static things = paintTex (cached once); the note being written
// = canvasTexture (engine/texcache: one drawing per quantised step, evicted when the budget is exceeded).
// Invented and generic: the wallpaper apple border, fridge clutter, "AT WORK" note, the child's sick note, the loopy
// "Linda Miller" signature, a notebook page of practised signatures.
import { paintTex } from "../../../gen01/paint";
import { canvasTexture } from "../../../../engine/texcache";
import { B, HAND, INK, Pt, rect, rrect, text, panel, hash } from "../../../gen01/locations/genz/draw";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const g_measure = document.createElement("canvas").getContext("2d")!;

// ---------------------------------------------------------------- wallpaper border (1024 x 128): apples + pinstripes
export const border86 = () => paintTex("g07-border86", 1024, 128, (g) => {
  g.fillStyle = "#f6ecd0"; g.fillRect(0, 0, 1024, 128);
  for (const y of [12, 20, 108, 116]) B.stroke(g, [[0, y], [1024, y + 0.6]], { w: y < 60 ? 5 : 4, seed: y, color: "#5c7fae" });
  for (let k = 0; k < 16; k++) {
    const x = k * 64 + 32, up = hash(k, 3) > 0.5;
    B.stroke(g, [[x, 64], [x + (up ? 4 : -4), 40]], { w: 3, seed: 30 + k, color: "#5a3a22" });
    B.fill(g, B.rotPts(B.blob(x + 11, 40, 15, 7, { seed: 40 + k, wob: 0.06 }), -0.5, x, 40), "#5d8a4a");
    const ap = B.blob(x, 78, 22, 21, { seed: 50 + k, wob: 0.05, n: 40 });
    B.fill(g, ap, k % 2 ? "#c8352f" : "#d9602f");
    B.dab(g, x - 8, 70, 6, 8, "rgba(255,255,255,0.35)", 60 + k, -0.5);
    B.outline(g, ap, { w: 3, seed: 70 + k, color: "#7a2a22", k: 0.3 });
    if (k < 15) B.dab(g, x + 32, 64, 5, 5, "#5c7fae", 80 + k);
  }
});

// ---------------------------------------------------------------- the fridge door: kid's drawing, coupon, lunch menu, photo
export const fridgeClutter86 = () => paintTex("g07-fridge86", 512, 1024, (g) => {
  g.clearRect(0, 0, 512, 1024);
  // school lunch menu (top right)
  g.save(); g.translate(360, 170); g.rotate(0.05);
  panel(g, -78, -112, 156, 224, 2, "#f3f7ec", { ink: null, seed: 3 });
  B.fill(g, rect(-78, -112, 156, 34), "#4f8f5a");
  text(g, "LUNCH", 0, -95, { size: 26, font: HAND, color: "#fffbe8", align: "center" });
  for (let k = 0; k < 7; k++) B.stroke(g, [[-60, -56 + k * 24], [10 + (k % 3) * 18, -56 + k * 24]], { w: 3, seed: 5 + k, color: "#6a6a62" });
  g.restore();
  B.dab(g, 360, 62, 12, 12, "#2f6fd0", 9);
  // a crayon drawing: house, sun, stick family (bottom left)
  g.save(); g.translate(150, 760); g.rotate(-0.07);
  panel(g, -112, -92, 224, 176, 3, "#fbf8ee", { ink: null, seed: 12 });
  B.fill(g, B.wobble([[-62, 38], [-62, -18], [-12, -56], [40, -18], [40, 38]], 2, 14, true), "#e8906a");
  B.outline(g, B.wobble([[-62, 38], [-62, -18], [-12, -56], [40, -18], [40, 38]], 2, 15, true), { w: 3, seed: 16, color: "#b0392b" });
  B.dab(g, 74, -58, 20, 20, "#f5cf3a", 17);
  for (let k = 0; k < 3; k++) B.stroke(g, [[62 + k * 16, 48], [62 + k * 16, 14]], { w: 3, seed: 18 + k, color: "#2a6fd6" });
  B.stroke(g, [[-104, 52], [104, 50]], { w: 5, seed: 22, color: "#3cb35a" });
  g.restore();
  B.dab(g, 150, 676, 13, 12, "#d6402f", 23);
  // pizza coupon (middle right)
  g.save(); g.translate(370, 600); g.rotate(-0.04);
  panel(g, -74, -58, 148, 116, 2, "#ffe9a8", { ink: null, seed: 30 });
  B.outline(g, rect(-66, -50, 132, 100), { w: 2, seed: 31, color: "#c0392b", k: 0.1 });
  text(g, "PIZZA", 0, -18, { size: 34, font: HAND, color: "#c0392b", align: "center" });
  text(g, "2 for 1", 0, 22, { size: 26, font: HAND, color: "#7a4a20", align: "center" });
  g.restore();
  B.dab(g, 370, 548, 11, 11, "#3cb35a", 32);
  // family photo (low right)
  g.save(); g.translate(380, 880); g.rotate(0.08);
  panel(g, -62, -48, 124, 96, 2, "#fbfbf6", { ink: null, seed: 40 });
  B.fill(g, rect(-54, -40, 108, 80), "#b8d4ec");
  for (const [x, c] of [[-26, "#d98a6a"], [4, "#7a8fd6"], [30, "#e8c15a"]] as [number, string][]) { B.dab(g, x, -2, 11, 14, c, x + 50); B.dab(g, x, -22, 8, 8, "#f0c8a4", x + 60); }
  g.restore();
});

// ---------------------------------------------------------------- the note on the fridge: AT WORK / BACK AT 6 / MOM
export const FRIDGE_NOTE = { w: 640, h: 640, m: 0.36 };   // metres of the pad sheet
export const fridgeNote = () => paintTex("g07-fridgenote", FRIDGE_NOTE.w, FRIDGE_NOTE.h, (g) => {
  g.clearRect(0, 0, 640, 640);
  const P = B.wobble([[18, 30], [622, 22], [630, 612], [14, 622]], 3, 5, true);
  B.fill(g, B.movePts(P, 8, 10), "rgba(60,40,30,0.18)");
  B.fill(g, P, "#f7e682");
  for (let k = 0; k < 9; k++) B.stroke(g, [[26, 118 + k * 56], [616, 112 + k * 56]], { w: 1.6, seed: 7 + k, color: "rgba(120,140,190,0.35)" });
  B.stroke(g, [[24, 70], [622, 66]], { w: 3, seed: 20, color: "rgba(200,150,60,0.5)" });
  const mk = (s: string, x: number, y: number, size: number, rot: number) => {
    for (const [dx, dy] of [[0, 0], [1.6, 0.8], [0.8, 1.6]]) text(g, s, x + dx, y + dy, { size, font: HAND, color: "#1d1a1a", align: "center", rot });
  };
  mk("AT WORK —", 320, 190, 120, -0.02);
  mk("BACK AT 6.", 320, 340, 118, 0.015);
  mk("— MOM", 360, 500, 104, -0.025);
  // a little heart
  B.fill(g, B.rotPts(B.blob(540, 500, 26, 24, { seed: 3, wob: 0.05 }), 0, 540, 500), "#d9453c");
  // the magnet (an apple) holding it
  const ap = B.blob(320, 52, 34, 32, { seed: 4, wob: 0.04, n: 40 });
  B.fill(g, ap, "#cf3a32"); B.dab(g, 308, 42, 9, 10, "rgba(255,255,255,0.4)", 6, -0.5);
  B.outline(g, ap, { w: 4, seed: 7, color: "#7a2a22", k: 0.3 });
  B.fill(g, B.rotPts(B.blob(342, 22, 16, 8, { seed: 8 }), -0.5, 342, 22), "#4f8a3f");
});

// ---------------------------------------------------------------- the oak table top (1024 px = 1 m): wide planks, soft low-contrast grain
export const tableTop86 = () => paintTex("g07-tabletop", 1024, 1024, (g) => {
  g.fillStyle = "#dca968"; g.fillRect(0, 0, 1024, 1024);
  const PL = 4, ph = 1024 / PL, cols = ["#dcaa6a", "#d6a262", "#e0b070", "#d9a766"];
  for (let i = 0; i < PL; i++) {
    B.fill(g, rect(0, i * ph + 2, 1024, ph - 4), cols[i]);
    for (let k = 0; k < 16; k++) {
      const y = i * ph + 14 + hash(i * 40 + k, 1) * (ph - 28), x0 = hash(i * 40 + k, 2) * 700;
      B.stroke(g, [[x0, y], [x0 + 200 + hash(i * 40 + k, 3) * 400, y + (hash(i * 40 + k, 4) - 0.5) * 10]], { w: 2.4 + hash(i * 40 + k, 5) * 2.4, seed: i * 50 + k, color: "rgba(140,88,40,0.34)", taper: [0.3, 0.3] });
    }
    B.stroke(g, [[0, i * ph + 1], [1024, i * ph + 2]], { w: 4, seed: 900 + i, color: "rgba(110,70,34,0.55)" });
  }
});

// ---------------------------------------------------------------- handwriting
const INK_BLUE = "#26429c";
const PENCIL_GREY = "#34343e";
/** the sick note's sentence, set on the ruled lines (page 1024 x 1324 px) */
export const NOTE_LINES = ["Please excuse Jenny", "from school today.", "She is sick."];
export const PAGE = { w: 1024, h: 1324, m: [0.216, 0.279] as [number, number] };
const LINE0 = 240, LINEP = 84;
const noteLineY = (i: number) => LINE0 + LINEP * (i + 1) - 12;   // baseline of text line i (the 3rd ruled line first)

type Glyph = { ch: string; x: number; y: number; size: number; rot: number; sk: number };
let noteLayout: Glyph[] | null = null;
/** where every character of the note goes (child's print: a bit big, crooked baseline, uneven spacing) */
function layoutNote(g: CanvasRenderingContext2D): Glyph[] {
  if (noteLayout) return noteLayout;
  const out: Glyph[] = [];
  NOTE_LINES.forEach((line, li) => {
    let x = 168 + (li === 1 ? 8 : 0) - (li === 2 ? 5 : 0);
    [...line].forEach((ch, ci) => {
      const size = (ci === 0 ? 104 : 88) * (0.8 + 0.4 * hash(li * 40 + ci, 1));       // uneven: a child's print
      g.font = `${size}px "${HAND}"`;
      const w = g.measureText(ch).width;
      const slope = (x - 168) * 0.03 * (li % 2 ? -1 : 1);
      out.push({ ch, x, y: noteLineY(li) + (hash(li * 40 + ci, 2) - 0.5) * 20 + slope, size, rot: (hash(li * 40 + ci, 3) - 0.5) * 0.3 + (li - 1) * 0.02, sk: (hash(li * 40 + ci, 6) - 0.35) * 0.3 });
      x += w + (hash(li * 40 + ci, 4) - 0.3) * 12;
    });
  });
  noteLayout = out;
  return out;
}
export const NOTE_CHARS = NOTE_LINES.reduce((a, l) => a + l.length, 0);

// ---- the signature "Linda Miller": a loopy adult cursive made of spline glyphs (unit box: x right, y up, x-height 1)
const GL: Record<string, Pt[]> = {
  L: [[1.0, 0.0], [0.2, 1.3], [0.0, 2.5], [0.45, 3.4], [1.0, 3.1], [0.95, 2.0], [0.5, 0.9], [0.05, 0.1], [0.0, -0.45], [0.55, -0.45], [1.2, 0.05], [1.9, 0.05]],
  i: [[0.0, 0.05], [0.15, 0.95], [0.35, 0.25], [0.55, 0.1], [0.85, 0.1]],
  n: [[0.0, 0.05], [0.1, 1.0], [0.12, 0.3], [0.5, 1.05], [0.7, 0.3], [0.85, 0.1], [1.1, 0.1]],
  d: [[0.0, 0.1], [0.35, 0.95], [0.15, 0.35], [0.0, 0.3], [0.3, 1.0], [0.85, 2.5], [1.15, 2.8], [0.95, 1.9], [0.8, 0.8], [0.85, 0.1], [1.2, 0.05], [1.5, 0.1]],
  a: [[0.8, 0.95], [0.3, 1.05], [0.0, 0.5], [0.35, 0.0], [0.75, 0.45], [0.85, 1.0], [0.85, 0.3], [1.0, 0.05], [1.3, 0.1]],
  M: [[0.0, 0.0], [0.2, 1.6], [0.1, 2.5], [0.6, 2.9], [0.8, 1.5], [0.9, 0.2], [1.1, 1.3], [1.5, 2.5], [1.85, 2.8], [1.6, 1.4], [1.5, 0.2], [1.9, 0.05], [2.3, 0.1]],
  l: [[0.0, 0.05], [0.3, 0.9], [0.55, 2.1], [0.75, 2.7], [0.9, 2.4], [0.65, 1.4], [0.4, 0.5], [0.3, 0.05], [0.6, 0.0], [1.0, 0.1]],
  e: [[0.0, 0.4], [0.5, 0.85], [0.85, 0.7], [0.4, 0.45], [0.0, 0.2], [0.35, -0.05], [0.8, 0.1], [1.15, 0.1]],
  r: [[0.0, 0.05], [0.1, 0.95], [0.15, 0.4], [0.5, 0.95], [0.75, 0.8], [0.9, 0.5]],
};
const ADV: Record<string, number> = { L: 1.9, i: 0.85, n: 1.1, d: 1.5, a: 1.3, M: 2.3, l: 1.0, e: 1.15, r: 0.9, " ": 0.7 };
function catmull(P: Pt[], n = 12): Pt[] {
  const out: Pt[] = [], Q = [P[0], ...P, P[P.length - 1]];
  for (let i = 1; i < Q.length - 2; i++) {
    const [p0, p1, p2, p3] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)) as Pt);
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
export type SigPath = { pts: Pt[]; w: number; h: number };
const sigCache = new Map<string, SigPath>();
/** the whole signature as one polyline (pen path, units; y up) plus its swash; wob = how clumsy (0 = the good one) */
export function signaturePath(seed = 0, wob = 0): SigPath {
  const key = `${seed}|${wob}`;
  const hit = sigCache.get(key);
  if (hit) return hit;
  const pts: Pt[] = [];
  let x0 = 0;
  for (const ch of "Lind aMiller") {
    if (ch === " ") { x0 += ADV[" "] * (1 + wob * (hash(seed, 9) - 0.5)); continue; }
    const sx = 1 + wob * (hash(seed + x0, 5) - 0.5) * 0.6, sy = 1 + wob * (hash(seed + x0, 6) - 0.5) * 0.9;
    const P = GL[ch].map(([x, y], i) => [x0 + x * sx + wob * (hash(seed * 7 + i + x0, 7) - 0.5) * 0.18, y * sy + wob * (hash(seed * 7 + i + x0, 8) - 0.5) * 0.18] as Pt);
    pts.push(...catmull(P));
    x0 += ADV[ch] * sx;
  }
  // the swash back under the name
  for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([x0 - 0.3 - u * (x0 - 0.6), -0.45 - 0.28 * Math.sin(u * Math.PI) + 0.08 * u]); }
  const slanted = pts.map(([x, y]) => [x + 0.3 * y, y] as Pt);
  const r = { pts: slanted, w: x0 + 1, h: 3.4 };
  sigCache.set(key, r);
  return r;
}
/** draw the first `p` (0..1) of a signature path at scale s px/unit, origin (ox, oy) = baseline start; returns the pen tip */
function inkPath(g: CanvasRenderingContext2D, sg: SigPath, p: number, ox: number, oy: number, s: number, color: string, lw: number): Pt {
  const n = Math.max(2, Math.floor(sg.pts.length * clamp01(p)));
  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath();
  for (let i = 0; i < n; i++) { const [x, y] = sg.pts[i]; i ? g.lineTo(ox + x * s, oy - y * s) : g.moveTo(ox + x * s, oy - y * s); }
  g.strokeStyle = color; g.globalAlpha = 0.22; g.lineWidth = lw * 1.9; g.stroke();     // ink bleed
  g.globalAlpha = 0.95; g.lineWidth = lw; g.stroke();
  g.restore();
  const [tx, ty] = sg.pts[n - 1];
  return [ox + tx * s, oy - ty * s];
}

// ---------------------------------------------------------------- the sick note sheet: lined paper, pencil, then the signature
export const SIG_AT = { x: 270, y: 990, s: 40 };   // signature baseline start (px) and px per unit (width ~ 14.5 units = 550 px)
const paperLines = (g: CanvasRenderingContext2D, seed = 5) => {
  g.fillStyle = "#fdfcf6"; g.fillRect(0, 0, PAGE.w, PAGE.h);
  // fibres / a faint fold
  for (let k = 0; k < 60; k++) B.dab(g, hash(k, 1) * PAGE.w, hash(k, 2) * PAGE.h, 5 + hash(k, 3) * 12, 2 + hash(k, 4) * 4, "rgba(150,130,100,0.05)", k, hash(k, 5) * 3);
  for (let k = 0; k < 15; k++) B.stroke(g, [[0, LINE0 + k * LINEP], [PAGE.w, LINE0 + k * LINEP + 1.4]], { w: 3, seed: seed + k, color: "rgba(110,150,205,0.7)" });
  B.stroke(g, [[132, 0], [134, PAGE.h]], { w: 3, seed: seed + 40, color: "rgba(214,84,84,0.7)" });
  B.outline(g, rect(5, 5, PAGE.w - 10, PAGE.h - 10), { w: 7, seed: seed + 50, color: "#3a2a22", k: 0.2 });   // her sheet's own ink edge
};
/** the pencilled sentence to `chars` characters and the signature to `sig` (0..1). Returns nothing; use sheetTipAt for the pen. */
export const noteSheet = (chars: number, sig: number, frame: number) => {
  const c = Math.round(Math.max(0, Math.min(NOTE_CHARS, chars)));
  const sq = Math.round(clamp01(sig) * 40);
  return canvasTexture(`g07-note|${c}|${sq}`, PAGE.w, PAGE.h, 1, frame, (g) => {
    paperLines(g);
    const L = layoutNote(g);
    for (let i = 0; i < c; i++) {
      const q = L[i];
      if (q.ch === " ") continue;
      g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.transform(1, 0, q.sk, 1, 0, 0);
      g.font = `${q.size}px "${HAND}"`; g.textBaseline = "alphabetic"; g.fillStyle = PENCIL_GREY; g.strokeStyle = PENCIL_GREY; g.lineJoin = "round"; g.globalAlpha = 0.95;
      g.fillText(q.ch, 0, 0);
      g.lineWidth = 3.2; g.strokeText(q.ch, 0, 0);                                            // chunky pencil lines
      g.globalAlpha = 0.5; g.fillText(q.ch, 2, 1.2); g.fillText(q.ch, -1, 1.6);          // the graphite builds up
      g.restore();
    }
    if (sq > 0) inkPath(g, signaturePath(0, 0), sq / 40, SIG_AT.x, SIG_AT.y, SIG_AT.s, INK_BLUE, 6.4);
  });
};
/** the pen tip (page px, x right / y down) while writing: the end of the last pencilled character, or the signature's tip */
export function noteTipAt(chars: number, sig: number): Pt {
  if (sig > 0) { const sg = signaturePath(0, 0), n = Math.max(2, Math.floor(sg.pts.length * clamp01(sig))), [x, y] = sg.pts[n - 1]; return [SIG_AT.x + x * SIG_AT.s, SIG_AT.y - y * SIG_AT.s]; }
  const L = layoutNote(g_measure);
  const i = Math.max(0, Math.min(NOTE_CHARS, Math.round(chars)) - 1), q = L[i] ?? L[0];
  g_measure.font = `${q.size}px "${HAND}"`;
  return [q.x + g_measure.measureText(q.ch).width + 2, q.y - 4];
}


// ---------------------------------------------------------------- the notebook page of practised signatures (static)
export const sigPage = () => paintTex("g07-sigpage", PAGE.w, PAGE.h, (g) => {
  g.fillStyle = "#fbfaf2"; g.fillRect(0, 0, PAGE.w, PAGE.h);
  for (let k = 0; k < 50; k++) B.dab(g, hash(k, 11) * PAGE.w, hash(k, 12) * PAGE.h, 5 + hash(k, 13) * 12, 2 + hash(k, 14) * 4, "rgba(150,130,100,0.05)", k, hash(k, 15) * 3);
  for (let k = 0; k < 29; k++) B.stroke(g, [[0, 96 + k * 44], [PAGE.w, 96 + k * 44 + 1.2]], { w: 2.2, seed: 5 + k, color: "rgba(110,150,205,0.55)" });
  B.stroke(g, [[116, 0], [118, PAGE.h]], { w: 3, seed: 40, color: "rgba(214,84,84,0.7)" });
  for (const y of [190, 662, 1134]) { B.fill(g, B.blob(46, y, 17, 17, { seed: y, n: 24, wob: 0.02 }), "#d8d2c0"); B.outline(g, B.blob(46, y, 17, 17, { seed: y, n: 24, wob: 0.02 }), { w: 2, seed: y + 1, color: "rgba(80,70,60,0.5)" }); }
  // header: "Linda Miller" practised in kid print first, then the loops
  const ROWS = 12, COLS = 3, X0 = 150, CW = 276, Y0 = 150, RP = 98;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c, wob = Math.max(0.06, 2.1 * (1 - r / 9.5)), s = 17 + hash(idx, 2) * 1.4;
      const ox = X0 + c * CW + (hash(idx, 3) - 0.5) * 10, oy = Y0 + r * RP + (hash(idx, 4) - 0.5) * 8;
      if (r === 0 && c < 2) {            // the very first tries: her own print, crossed out
        text(g, "Linda Miller", ox + 6, oy - 14, { size: 46, font: HAND, color: PENCIL_GREY, rot: (hash(idx, 8) - 0.5) * 0.05 });
        B.stroke(g, [[ox, oy - 16], [ox + 238, oy - 24]], { w: 4, seed: 90 + c, color: "#a03030", taper: [0.2, 0.2] });
        continue;
      }
      const sg = signaturePath(idx + 1, wob);
      inkPath(g, sg, 1, ox, oy, s * 0.92, r < 4 ? "#3a4a8a" : INK_BLUE, 2.6 + (r < 4 ? 0.8 : 0));
      if (r > 0 && r < 3 && hash(idx, 20) < 0.5) B.stroke(g, [[ox - 4, oy - 20], [ox + 250, oy - 28]], { w: 3.4, seed: 100 + idx, color: "rgba(160,40,40,0.8)", taper: [0.2, 0.2] });   // crossed out
    }
  }
  // the best one, big, at the bottom, with a tiny check mark
  inkPath(g, signaturePath(0, 0), 1, 330, 1286, 20, INK_BLUE, 3.4);
  B.stroke(g, [[860, 1240], [884, 1268], [930, 1210]], { w: 7, seed: 120, color: "#2f9a4a", taper: [0.2, 0.3] });
  B.outline(g, rect(5, 5, PAGE.w - 10, PAGE.h - 10), { w: 7, seed: 121, color: "#3a2a22", k: 0.2 });
});

export { rrect, INK };
