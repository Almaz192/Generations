// Video 05, 2017 Gen Z (agent D): the drawn things of the act — all brush (characters/brush.js) + channel fonts, no logos.
//   worksheet   "ALGEBRA 1 · HW 4.2": an answer column on the LEFT (boxes 1-8), the printed problems to the right.
//               kinds: "maddie" (our Gen Z girl's sheet: 1-3 in pencil, #4 blank with a crossed-out try, 5-8 blank),
//               "tyler" (the posted answers, ink, #4 = the wrong "x = 5.5"), "graded" (a copied sheet: same answers,
//               red checks + the SAME red circle on #4). Design units: 0.5 mm (SW x SH = 432 x 558 = US letter).
//   nameTag     a handwritten name on a transparent strip (decal over a graded sheet's "Name:" line)
//   drawSolver  our own photo-math solver (no name, no logo): a camera viewfinder with corner brackets that lock on
//               problem 4 -> shutter -> the problem card + the solution steps slide in one by one -> the answer box
//   drawChat    our own group chat ("Period 3 Math", no logo): earlier messages, "typing...", the answer-sheet photo
//               lands, replies + reaction chips pop in (the list scrolls up)
// Phone screens are 360 x 640 design units (the video 03 2017 phone). Everything is a pure function of the frame.
import { B, C, DISPLAY, HAND, INK, clamp01, easeOut, hash, layer, panel, pop, rect, rrect, text, textW, ctxScale } from "../../../gen03/locations/screens/common";
import type { Pt } from "../../../gen03/locations/screens/common";
import { paintTex } from "../../../gen01/paint";
import { heart, sparkle } from "../../../gen01/locations/genz/draw";

// ================================================================ the worksheet
export const SW = 432, SH = 558;                     // 0.5 mm units
export const SHEET_M = { w: 0.216, h: 0.279 };       // metres
export const PROBLEMS = ["3x + 4 = 19", "5x - 2 = 18", "x/3 + 2 = 6", "2(x + 3) = 14", "7x = 3x + 20", "4(x - 1) = 12", "9 - x = 2", "6x + 1 = 4x + 9"];
/** the copied answers (#4 is the group chat's mistake; the right answer is x = 4) */
export const COPIED = ["x = 5", "x = 4", "x = 12", "x = 5.5", "x = 5", "x = 4", "x = 7", "x = 4"];
export const RED = "#d6402f";
const PRINT = "#2f2f36", FAINT = "#b9b6ae";
export const rowY = (i: number) => 100 + i * 54;     // top of answer row i (0-based)
/** the answer box of row i (design units): x, y, w, h */
export const ansBox = (i: number) => [18, rowY(i), 64, 38] as const;
export type SheetKind = "maddie" | "tyler" | "graded";
export type SheetOpts = { kind: SheetKind; pen?: string; seed?: number; name?: string };

function hand(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, seed: number, align: CanvasTextAlign = "center") {
  text(g, s, x + (hash(seed, 1) - 0.5) * 2, y + (hash(seed, 2) - 0.5) * 2, { size: size * (0.96 + hash(seed, 3) * 0.08), font: HAND, color, align, rot: (hash(seed, 4) - 0.5) * 0.07 });
}
function check(g: CanvasRenderingContext2D, x: number, y: number, s: number, col: string, seed = 1, w = s * 0.2) {
  B.stroke(g, [[x - s * 0.5, y], [x - s * 0.12, y + s * 0.38], [x + s * 0.55, y - s * 0.46]], { w, seed, color: col, taper: [0.1, 0.25] });
}
/** the red-pen ring round answer box #4 (one shape for every graded sheet: "the same red circle") */
export function redCircle(g: CanvasRenderingContext2D, seed = 77) {
  const [x, y, w, h] = ansBox(3), cx = x + w / 2, cy = y + h / 2;
  const P = B.arcPts(cx, cy, 39, 27, -2.2, -2.2 + Math.PI * 2.12, 70, -0.06);
  B.stroke(g, B.wobble(P, 1.2, seed, false), { w: 3.6, seed: seed + 1, color: RED, taper: [0.08, 0.2], jit: 0.2 });
}

export function drawWorksheet(g: CanvasRenderingContext2D, o: SheetOpts) {
  const seed = o.seed ?? 1, pen = o.pen ?? (o.kind === "maddie" ? "#6a6a72" : "#2c4fa8");
  g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, SW, SH);
  // header (print)
  text(g, "ALGEBRA 1", 22, 34, { size: 23, font: DISPLAY, color: PRINT });
  text(g, "HW 4.2  ·  Solve for x. Show your work.", 196, 35, { size: 15, font: HAND, color: PRINT });
  B.stroke(g, [[18, 50], [216, 51], [414, 50]], { w: 1.6, seed: 3, color: FAINT, taper: [0, 0], jit: 0.05 });
  text(g, "Name:", 18, 68, { size: 14, font: HAND, color: PRINT });
  B.stroke(g, [[54, 75], [176, 75]], { w: 1.2, seed: 4, color: FAINT, taper: [0, 0], jit: 0.05 });
  text(g, "Period: 3", 330, 68, { size: 14, font: HAND, color: PRINT });
  text(g, "ANSWERS", 50, 91, { size: 11, font: HAND, color: "#8a877e", align: "center" });
  for (let i = 0; i < 8; i++) {
    const [bx, by, bw, bh] = ansBox(i);
    B.outline(g, rrect(bx, by, bw, bh, 5, 10 + i, 0.4), { w: 1.4, seed: 20 + i, color: FAINT, k: 0.15 });
    text(g, String(i + 1), bx + 5, by + 9, { size: 10, font: HAND, color: "#9a978e" });
    text(g, `${i + 1})   ${PROBLEMS[i]}`, 104, by + 19, { size: 19, font: HAND, color: PRINT });
    for (let k = 0; k < 30; k++) B.dab(g, 106 + k * 10.2, by + 43, 0.9, 0.7, "#d8d5cc", 40 + k);
  }
  text(g, "Check your answers before you turn it in!", SW / 2, 540, { size: 12, font: HAND, color: "#8a877e", align: "center" });
  // handwriting
  if (o.kind === "maddie") {
    hand(g, "Maddie", 98, 66, 21, pen, seed + 5);
    ["x = 5", "x = 4", "x = 12"].forEach((a, i) => { const [bx, by, bw, bh] = ansBox(i); hand(g, a, bx + bw / 2, by + bh / 2 + 1, 19, pen, seed + 10 + i); });
    // #4: a crossed-out try in the work space, a "?" in the box, an eraser smudge
    const y4 = rowY(3);
    B.fill(g, B.blob(50, y4 + 20, 22, 11, { seed: 61, wob: 0.12 }), "rgba(150,146,150,0.18)");
    hand(g, "?", 50, y4 + 20, 22, pen, seed + 31);
    hand(g, "2x + 3 = 14", 286, y4 + 33, 15, pen, seed + 32, "left");
    B.stroke(g, [[282, y4 + 34], [370, y4 + 31]], { w: 2, seed: 62, color: pen, taper: [0.1, 0.1] });
    B.stroke(g, [[284, y4 + 27], [368, y4 + 38]], { w: 1.8, seed: 63, color: pen, taper: [0.1, 0.1] });
  } else {
    if (o.kind === "tyler") hand(g, "Tyler", 92, 66, 21, pen, seed + 5);
    COPIED.forEach((a, i) => { const [bx, by, bw, bh] = ansBox(i); hand(g, a, bx + bw / 2 - 2, by + bh / 2 + 1, a.length > 5 ? 17 : 19, pen, seed + 10 + i); });
  }
  if (o.kind === "graded") {
    for (let i = 0; i < 8; i++) if (i !== 3) { const [bx, by] = ansBox(i); check(g, bx + 70, by + 14, 15, RED, 90 + i, 2.6); }
    redCircle(g);
  }
}
/** a cached worksheet texture (k texels per design unit) */
export const worksheetTex = (o: SheetOpts, k = 2.4) => paintTex(`g05z-ws-${o.kind}-${o.pen ?? ""}-${o.seed ?? 1}-${k}`, Math.round(SW * k), Math.round(SH * k), (g) => { g.scale(k, k); drawWorksheet(g, o); });
/** a worksheet as a cached canvas layer (for drawing it into the phone screens) */
const sheetLayer = (o: SheetOpts, k: number) => layer(`g05z-sheet-${o.kind}-${o.pen ?? ""}-${o.seed ?? 1}`, SW, SH, k, (g) => drawWorksheet(g, o));

/** handwritten name on a transparent strip: design 112 x 30 units (56 x 15 mm), the name's left edge at x 4 */
export const NAME_TAG = { w: 112, h: 30, x: 50, y: 52 };   // where it sits on the sheet (design units, top-left)
export const nameTag = (name: string, pen: string, k = 4) => paintTex(`g05z-name-${name}-${pen}-${k}`, Math.round(NAME_TAG.w * k), Math.round(NAME_TAG.h * k), (g) => {
  g.scale(k, k);
  const s = name.length * 7 + pen.length;
  text(g, name, 6 + (hash(s, 1) - 0.5) * 3, 15 + (hash(s, 2) - 0.5) * 2, { size: 19 + hash(s, 3) * 3, font: HAND, color: pen, rot: (hash(s, 4) - 0.5) * 0.12 });
});
export const CLASS_NAMES = ["Jake", "Emma", "Liam", "Ava", "Noah", "Mia", "Ethan", "Zoe", "Mason", "Lily", "Logan", "Chloe", "Owen", "Ella", "Lucas", "Grace", "Ryan", "Nora", "Dylan", "Ruby", "Caleb", "Maya", "Tyler", "Sofia", "Eli", "Harper", "Jack", "Leah", "Max", "Aria"];
export const CLASS_PENS = ["#2c4fa8", "#55555e", "#26262c", "#3a3f9a", "#5a4a8a"];

// ================================================================ phone chrome (2017, 360 x 640)
const W = 360, H = 640;
function bars(g: CanvasRenderingContext2D, x: number, y: number, col: string) {
  for (let i = 0; i < 4; i++) B.stroke(g, [[x + i * 5.4, y], [x + i * 5.4, y - (4 + i * 2.7)]], { w: 3.2, seed: 3 + i, color: col, taper: [0, 0.1] });
}
function status(g: CanvasRenderingContext2D, light: boolean, clock = "10:14") {
  const col = light ? "#ffffff" : INK;
  bars(g, 12, 17, col);
  text(g, clock, W / 2, 12, { size: 15, font: DISPLAY, color: col, align: "center" });
  text(g, "61%", W - 60, 13, { size: 14, color: col, align: "right" });
  const P = rrect(W - 54, 6, 23, 12, 3, 9, 0.25);
  B.outline(g, P, { w: 1.7, seed: 10, color: col, k: 0.2 });
  B.fill(g, rrect(W - 51.5, 8.5, 12, 7, 1.8, 11, 0.2), light ? "#ffffff" : C.green);
}
const ACC = "#6b4cff", ACC2 = "#efe9ff", GOOD = "#25a865";

// ================================================================ solver
/** solver beats, absolute frames: brackets lock, shutter, steps, answer */
export type SolverBeats = { start: number; lock: number; snap: number; steps: [number, number, number]; answer: number };
const STEPS: [string, string][] = [["Distribute the 2", "2x + 6 = 14"], ["Subtract 6 from both sides", "2x = 8"], ["Divide both sides by 2", "x = 4"]];
/** where problem 4 sits in the viewfinder (screen units) and the sheet -> screen mapping */
const CROP = { x: 92, y: rowY(3) - 6, w: 250, h: 52 };          // problem 4 on the sheet (design units)
const VF = { sx: 1.02, ox: 180 - (CROP.x + CROP.w / 2) * 1.02, oy: 268 - (CROP.y + CROP.h / 2) * 1.02 };   // screen = sheet * sx + o
const P4: [number, number, number, number] = [CROP.x * VF.sx + VF.ox, CROP.y * VF.sx + VF.oy, CROP.w * VF.sx, CROP.h * VF.sx];
function corners(g: CanvasRenderingContext2D, r: [number, number, number, number], col: string, len: number, w: number, seed: number) {
  const [x, y, ww, hh] = r;
  const L = Math.min(len, ww * 0.4, hh * 0.45);
  const C4: [Pt, Pt, Pt][] = [[[x, y + L], [x, y], [x + L, y]], [[x + ww - L, y], [x + ww, y], [x + ww, y + L]], [[x + ww, y + hh - L], [x + ww, y + hh], [x + ww - L, y + hh]], [[x + L, y + hh], [x, y + hh], [x, y + hh - L]]];
  C4.forEach((c, i) => { B.stroke(g, c, { w: w + 2.4, seed: seed + i, color: INK, taper: [0.05, 0.05] }); B.stroke(g, c, { w, seed: seed + i + 10, color: col, taper: [0.05, 0.05] }); });
}
function viewfinder(g: CanvasRenderingContext2D, f: number, b: SolverBeats) {
  const k = ctxScale(g), t = f - b.start;
  const lk = Math.min(4, Math.max(1, Math.ceil(k * VF.sx * 2) / 2));
  const shake = 1 - clamp01((f - b.lock) / 6) * 0.85;
  const jx = (Math.sin(t * 0.47) * 2.6 + Math.sin(t * 1.13) * 1.2) * shake, jy = (Math.cos(t * 0.39) * 2.2 + Math.sin(t * 0.91) * 1.1) * shake, rot = Math.sin(t * 0.21) * 0.012 * shake;
  g.fillStyle = "#3a3a40"; g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2 + jx, H / 2 + jy); g.rotate(rot - 0.02); g.translate(-W / 2, -H / 2);
  g.drawImage(sheetLayer({ kind: "maddie" }, lk), VF.ox, VF.oy, SW * VF.sx, SH * VF.sx);
  g.restore();
  // the camera feed is a bit darker at the edges: flat bands (no gradient)
  g.fillStyle = "rgba(20,18,30,0.16)"; g.fillRect(0, 0, W, 86); g.fillRect(0, H - 120, W, 120);
  // brackets: wide -> tight round problem 4, then they flash
  const u = easeOut((f - b.start - 4) / Math.max(1, b.lock - b.start - 4));
  const wide: [number, number, number, number] = [26, 120, W - 52, 380];
  const tgt: [number, number, number, number] = [P4[0] - 10 + jx, P4[1] - 10 + jy, P4[2] + 20, P4[3] + 20];
  const r = wide.map((v, i) => v + (tgt[i] - v) * u) as [number, number, number, number];
  const locked = f >= b.lock;
  corners(g, r, locked ? "#ffd23a" : "#ffffff", 26, 5, 30);
  if (locked) {
    g.save(); g.globalAlpha = 0.18 * (1 - clamp01((f - b.snap) / 6)); B.fill(g, rrect(r[0], r[1], r[2], r[3], 8, 31, 0.3), "#ffd23a"); g.restore();
  }
  // hint pill
  const hint = locked ? "Got it!" : "Point at a problem", hw = textW(g, hint, 17) + 30;
  panel(g, W / 2 - hw / 2, 52, hw, 32, 16, locked ? "#ffd23a" : "#ffffff", { lw: 2.2, seed: 40, wob: 0.4 });
  text(g, hint, W / 2, 68.5, { size: 17, align: "center", color: INK });
  // shutter
  const press = f >= b.snap && f < b.snap + 4 ? 0.88 : 1, cx = W / 2, cy = H - 64;
  B.fill(g, B.blob(cx, cy, 31 * press, 31 * press, { seed: 50, wob: 0.03 }), "#ffffff");
  B.outline(g, B.blob(cx, cy, 31 * press, 31 * press, { seed: 50, wob: 0.03 }), { w: 3, seed: 51, color: INK, k: 0.3 });
  B.outline(g, B.blob(cx, cy, 24 * press, 24 * press, { seed: 52, wob: 0.04 }), { w: 2.2, seed: 53, color: "#c9c4d6", k: 0.2 });
  // a little gallery square + a lightning glyph (camera chrome)
  panel(g, 34, H - 82, 36, 36, 8, "#e9e4d8", { lw: 2, seed: 54, wob: 0.4 });
  B.stroke(g, [[W - 54, H - 78], [W - 62, H - 62], [W - 50, H - 64], [W - 58, H - 46]], { w: 3, seed: 55, color: "#ffffff", taper: [0.1, 0.1] });
  status(g, true);
  // shutter blink: a quick light veil on the screen only
  if (f >= b.snap && f < b.snap + 4) { g.fillStyle = `rgba(255,255,255,${[0.55, 0.35, 0.18, 0.06][f - b.snap]})`; g.fillRect(0, 0, W, H); }
}
const CARD_Y = [214, 308, 402], ANS_Y = 500;
function stepCard(g: CanvasRenderingContext2D, i: number, f: number, f0: number) {
  const u = clamp01((f - f0) / 9);
  if (u <= 0) return;
  const s = pop(u, 1.8), x = 18 + (1 - easeOut(u)) * 220, y = CARD_Y[i];
  g.save(); g.globalAlpha *= clamp01(u * 2.2);
  g.translate(x + 162, y + 40); g.scale(0.85 + 0.15 * s, 0.85 + 0.15 * s); g.translate(-x - 162, -y - 40);
  panel(g, x, y, 324, 80, 14, "#ffffff", { lw: 2.4, seed: 60 + i, wob: 0.5 });
  B.dab(g, x + 26, y + 26, 14, 14, ACC, 64 + i);
  text(g, String(i + 1), x + 26, y + 27, { size: 17, font: DISPLAY, color: "#ffffff", align: "center" });
  text(g, STEPS[i][0], x + 50, y + 24, { size: 15, color: "#7a7488" });
  text(g, STEPS[i][1], x + 50, y + 55, { size: 28, color: INK });
  g.restore();
}
export function drawSolver(g: CanvasRenderingContext2D, f: number, b: SolverBeats) {
  const T0 = b.snap + 3;   // the solution UI takes over
  if (f < T0) { viewfinder(g, f, b); return; }
  const u = easeOut((f - T0) / 8);
  g.fillStyle = "#f6f3fb"; g.fillRect(0, 0, W, H);
  // header bar
  B.fill(g, rect(-4, -4, W + 8, 86), "#ffffff");
  B.stroke(g, [[0, 82], [W / 2, 83.5], [W, 82]], { w: 2.2, seed: 70, color: "#ddd6ea", taper: [0, 0] });
  status(g, false);
  B.stroke(g, [[26, 48], [16, 58], [26, 68]], { w: 3.4, seed: 71, color: INK, taper: [0.1, 0.1] });
  text(g, "Solution", W / 2, 58, { size: 22, font: DISPLAY, color: ACC, align: "center" });
  // the snapped problem: the bracket crop flies up into the problem card
  const from: [number, number, number, number] = [P4[0] - 10, P4[1] - 10, P4[2] + 20, P4[3] + 20], to: [number, number, number, number] = [18, 94, 324, 94];
  const r = from.map((v, i) => v + (to[i] - v) * u) as [number, number, number, number];
  panel(g, r[0], r[1], r[2], r[3], 14, ACC2, { lw: 2.4, seed: 72, wob: 0.5 });
  const k = ctxScale(g), lk = Math.min(4, Math.max(1, Math.ceil(k * 2) / 2));
  const cw = 120 * u + (r[2] - 12) * (1 - u), ch = r[3] - 16;
  B.clip(g, rrect(r[0] + 6, r[1] + 8, cw, ch, 8, 73, 0.3), () => {
    const sc = ch / (CROP.h + 20), x0 = r[0] + 6 - (CROP.x - 10) * sc, y0 = r[1] + 8 - (CROP.y - 10) * sc;
    g.drawImage(sheetLayer({ kind: "maddie" }, lk), x0, y0, SW * sc, SH * sc);
  });
  if (u > 0.6) {
    g.save(); g.globalAlpha *= clamp01((u - 0.6) / 0.4);
    text(g, "2(x + 3) = 14", r[0] + 138, r[1] + 42, { size: 27, color: INK });
    text(g, "Solve for x", r[0] + 139, r[1] + 70, { size: 14, color: "#7a7488" });
    g.restore();
  }
  // "Steps" label + the cards
  if (f >= b.steps[0] - 6) text(g, "Steps", 22, 203, { size: 15, font: DISPLAY, color: "#9a92b0", alpha: clamp01((f - b.steps[0] + 6) / 6) });
  b.steps.forEach((f0, i) => stepCard(g, i, f, f0));
  // the answer box
  const ua = clamp01((f - b.answer) / 8);
  if (ua > 0) {
    const s = pop(ua, 2.2);
    g.save(); g.translate(W / 2, ANS_Y + 46); g.scale(s, s); g.translate(-W / 2, -ANS_Y - 46);
    panel(g, 30, ANS_Y, 300, 92, 18, "#e8f8ee", { ink: GOOD, lw: 4, seed: 80, wob: 0.6 });
    text(g, "x = 4", W / 2 - 20, ANS_Y + 48, { size: 46, color: INK, align: "center" });
    const cx = 286, cy = ANS_Y + 46;
    B.dab(g, cx, cy, 22, 22, GOOD, 81);
    B.stroke(g, [[cx - 10, cy + 1], [cx - 3, cy + 9], [cx + 11, cy - 8]], { w: 5, seed: 82, color: "#ffffff", taper: [0.1, 0.2] });
    g.restore();
    if (ua >= 1) sparkle(g, 52, ANS_Y + 6, 9, C.gold, 83 + Math.floor((f - b.answer) / 5) % 2);
  }
  // home bar
  B.stroke(g, [[W / 2 - 56, H - 12], [W / 2 + 56, H - 12]], { w: 4.5, seed: 84, color: INK, taper: [0.05, 0.05] });
}
export const solverKey = (f: number, b: SolverBeats) => {
  if (f >= b.answer + 12) return `solver|end|${Math.floor((f - b.answer) / 5) % 2}`;
  if (f >= b.snap + 3 + 10 && f < b.steps[0]) return "solver|card";
  return `solver|${f}`;
};

// ================================================================ group chat
export type ChatBeats = { start: number; typing: number; photo: number; text: number; heart: number; replies: [number, number, number]; star: number };
type Msg = { kind: "text" | "photo" | "typing"; who: string; col: string; me?: boolean; body?: string; at: number; until?: number };
const PEOPLE: Record<string, string> = { Maya: "#e0567a", Jake: "#3a8fd6", Tyler: "#e8862f", Ava: "#2fb38a", You: ACC };
const msgH = (m: Msg) => (m.kind === "photo" ? 268 : m.kind === "typing" ? 44 : 58);
function avatarDisc(g: CanvasRenderingContext2D, x: number, y: number, who: string) {
  B.dab(g, x, y, 15, 15, PEOPLE[who] ?? "#999", who.length * 13);
  text(g, who[0], x, y + 1, { size: 15, font: DISPLAY, color: "#ffffff", align: "center" });
}
function bubble(g: CanvasRenderingContext2D, m: Msg, y: number, f: number) {
  const me = !!m.me, h = msgH(m);
  if (m.kind === "typing") {
    avatarDisc(g, 26, y + h - 18, m.who);
    panel(g, 48, y + 4, 70, 34, 17, "#ffffff", { lw: 2, seed: 90, wob: 0.4 });
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin((f * 0.45) - i * 0.9)) * 4; B.dab(g, 66 + i * 17, y + 21 - bob, 4, 4, "#9a92b0", 91 + i); }
    return;
  }
  if (m.kind === "photo") {
    avatarDisc(g, 26, y + h - 18, m.who);
    text(g, m.who, 52, y + 8, { size: 13, color: m.col });
    panel(g, 48, y + 18, 214, 244, 16, "#ffffff", { lw: 2.4, seed: 95, wob: 0.4 });
    // the photo: the answer sheet on a desk, shot at a slant
    const k = ctxScale(g), lk = Math.min(3, Math.max(1, Math.ceil(k * 0.6 * 2) / 2));
    B.clip(g, rrect(54, y + 24, 202, 232, 11, 96, 0.3), () => {
      g.fillStyle = "#b9875a"; g.fillRect(54, y + 24, 202, 232);
      for (let i = 0; i < 7; i++) B.stroke(g, [[50, y + 40 + i * 34], [262, y + 44 + i * 34 + hash(i, 3) * 6]], { w: 1.6, seed: 97 + i, color: "#a87650", taper: [0, 0] });
      g.save(); g.translate(155, y + 140); g.rotate(-0.07); g.scale(0.5, 0.5); g.translate(-SW / 2, -SH / 2);
      g.fillStyle = "rgba(60,40,20,0.35)"; g.fillRect(8, 10, SW, SH);
      g.drawImage(sheetLayer({ kind: "tyler", seed: 3 }, lk), 0, 0, SW, SH);
      g.restore();
    });
    return;
  }
  const body = m.body ?? "", tw = Math.min(250, textW(g, body, 19) + 30);
  if (me) {
    panel(g, W - 18 - tw, y + 8, tw, 42, 18, ACC, { lw: 2.2, seed: 100 + body.length, wob: 0.4 });
    text(g, body, W - 18 - tw / 2, y + 29, { size: 19, color: "#ffffff", align: "center" });
  } else {
    avatarDisc(g, 26, y + h - 22, m.who);
    text(g, m.who, 52, y + 6, { size: 13, color: m.col });
    panel(g, 48, y + 14, tw, 40, 18, "#ffffff", { lw: 2.2, seed: 110 + body.length, wob: 0.4 });
    text(g, body, 48 + tw / 2, y + 34, { size: 19, color: INK, align: "center" });
  }
}
function chatMsgs(b: ChatBeats): Msg[] {
  return [
    { kind: "text", who: "Maya", col: PEOPLE.Maya, body: "did anyone finish the hw??", at: -999 },
    { kind: "text", who: "Jake", col: PEOPLE.Jake, body: "#4 is impossible", at: -999 },
    { kind: "text", who: "You", col: ACC, me: true, body: "same lol", at: -999 },
    { kind: "typing", who: "Tyler", col: PEOPLE.Tyler, at: b.typing, until: b.photo },
    { kind: "photo", who: "Tyler", col: PEOPLE.Tyler, at: b.photo },
    { kind: "text", who: "Tyler", col: PEOPLE.Tyler, body: "all 8. ur welcome", at: b.text },
    { kind: "text", who: "Maya", col: PEOPLE.Maya, body: "TYSM!!", at: b.replies[0] },
    { kind: "text", who: "Jake", col: PEOPLE.Jake, body: "legend", at: b.replies[1] },
    { kind: "text", who: "Ava", col: PEOPLE.Ava, body: "copying rn", at: b.replies[2] },
  ];
}
const BOTTOM = H - 74;   // the list's bottom (above the input bar)
export function drawChat(g: CanvasRenderingContext2D, f: number, b: ChatBeats) {
  g.fillStyle = "#f4f1fa"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) B.dab(g, 30 + hash(i, 1) * 300, 110 + hash(i, 2) * 440, 2.2, 2.2, "#e7e1f2", 300 + i);   // a faint wallpaper
  const all = chatMsgs(b).filter((m) => f >= m.at && (m.until === undefined || f < m.until));
  // layout from the bottom; the newest slides up into place (6 frames)
  let y = BOTTOM;
  const placed: { m: Msg; y: number; u: number }[] = [];
  for (let i = all.length - 1; i >= 0; i--) {
    const m = all[i], h = msgH(m) + 6, u = m.at < -100 ? 1 : easeOut((f - m.at) / 6);
    y -= h * (i === all.length - 1 ? u : 1);
    placed.push({ m, y, u });
  }
  for (const p of placed) {
    if (p.y + msgH(p.m) < 70) continue;
    const s = p.m.kind === "photo" ? pop(clamp01((f - p.m.at) / 9), 1.9) : pop(clamp01((f - p.m.at) / 6), 1.6);
    const ox = p.m.me ? W - 30 : 40, oy = p.y + msgH(p.m);
    g.save(); g.translate(ox, oy); g.scale(Math.max(0.01, s), Math.max(0.01, s)); g.translate(-ox, -oy);
    bubble(g, p.m, p.y, f);
    // reaction chips on the photo
    if (p.m.kind === "photo") {
      const hu = clamp01((f - b.heart) / 6);
      if (hu > 0) {
        const n = Math.min(23, 1 + Math.floor(Math.max(0, f - b.heart) / 2.2)), hs = pop(hu, 2.4);
        g.save(); g.translate(92, p.y + 262); g.scale(hs, hs); g.translate(-92, -p.y - 262);
        panel(g, 60, p.y + 248, 72, 28, 14, "#ffffff", { lw: 2, seed: 120, wob: 0.4 });
        heart(g, 78, p.y + 262, 8, "#ff5f7e", 121);
        text(g, String(n), 108, p.y + 263, { size: 16, font: DISPLAY, color: INK, align: "center" });
        g.restore();
      }
      const su = clamp01((f - b.star) / 6);
      if (su > 0) {
        const n = Math.min(9, 1 + Math.floor(Math.max(0, f - b.star) / 3)), ss = pop(su, 2.4);
        g.save(); g.translate(170, p.y + 262); g.scale(ss, ss); g.translate(-170, -p.y - 262);
        panel(g, 138, p.y + 248, 66, 28, 14, "#ffffff", { lw: 2, seed: 122, wob: 0.4 });
        sparkle(g, 155, p.y + 262, 9, C.gold, 123);
        text(g, String(n), 182, p.y + 263, { size: 16, font: DISPLAY, color: INK, align: "center" });
        g.restore();
      }
    }
    g.restore();
  }
  // header (over the list)
  B.fill(g, rect(-4, -4, W + 8, 88), "#ffffff");
  B.stroke(g, [[0, 84], [W / 2, 85.5], [W, 84]], { w: 2.2, seed: 130, color: "#ddd6ea", taper: [0, 0] });
  status(g, false);
  B.stroke(g, [[22, 46], [12, 57], [22, 68]], { w: 3.4, seed: 131, color: INK, taper: [0.1, 0.1] });
  ["Maya", "Jake", "Tyler"].forEach((w, i) => avatarDisc(g, 48 + i * 13, 57, w));
  text(g, "Period 3 Math", 96, 50, { size: 21, font: DISPLAY, color: INK });
  text(g, "28 members", 97, 72, { size: 14, color: "#8a8498" });
  // input bar
  B.fill(g, rect(-4, H - 64, W + 8, 70), "#ffffff");
  B.stroke(g, [[0, H - 64], [W, H - 63]], { w: 2, seed: 132, color: "#ddd6ea", taper: [0, 0] });
  panel(g, 54, H - 52, 240, 34, 17, "#f4f1fa", { lw: 1.8, seed: 133, wob: 0.4 });
  text(g, "Message...", 72, H - 34, { size: 16, color: "#a49eb4" });
  B.outline(g, rrect(16, H - 48, 26, 22, 5, 134, 0.3), { w: 2.4, seed: 135, color: "#8a8498", k: 0.2 });
  B.dab(g, 29, H - 37, 5, 5, "#8a8498", 136);
  B.dab(g, W - 34, H - 35, 15, 15, ACC, 137);
  B.stroke(g, [[W - 41, H - 35], [W - 27, H - 35]], { w: 2.6, seed: 138, color: "#ffffff", taper: [0.1, 0.1] });
  B.stroke(g, [[W - 33, H - 41], [W - 27, H - 35], [W - 33, H - 29]], { w: 2.6, seed: 139, color: "#ffffff", taper: [0.1, 0.1] });
  // incoming-message banner glow at the top edge? no: the pings are sound only
}
export const chatKey = (f: number, b: ChatBeats) => {
  if (f < b.typing) return "chat|idle";
  return `chat|${f}`;
};
