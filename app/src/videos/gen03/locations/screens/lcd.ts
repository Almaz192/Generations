// Video 03, 2002: the brick phone's small mono LCD (96 x 64 dots, yellow-green backlight), built in code as a dot
// matrix with a classic 5 x 7 character ROM (our own bitmaps), no operator name, no logo.
//   drawLcd(g, state, t, o)   design space LCD_DW x LCD_DH (dot pitch 6); t = local frame (ringing animation, blink)
//   states: idle (clock, backlight off) | ringing ("Mom" calling, shaking handset + waves) | missed1 | missed2 | missed3
// Realism: faint grid of unlit dots, dark dots cast a soft shadow on the backlight layer (old passive LCD look).
import { hash } from "./common";

export type BrickState = "idle" | "ringing" | "missed1" | "missed2" | "missed3";
export const LCD = { cols: 96, rows: 64, pitch: 6, dot: 5.1 };
export const LCD_DW = 640, LCD_DH = 480;   // whole window (dots centred, margins = lit backlight)
const OX = (LCD_DW - LCD.cols * LCD.pitch) / 2, OY = (LCD_DH - LCD.rows * LCD.pitch) / 2;

// ---------------------------------------------------------------- 5 x 7 font (8th row = descender)
const F: Record<string, string[]> = {
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  A: [".###.", "#...#", "#...#", "#...#", "#####", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "#.##.", "##..#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".###.", "#....", "#....", "#...#", ".###."],
  d: ["....#", "....#", ".##.#", "#..##", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#..#", ".#...", "###..", ".#...", ".#...", ".#..."],
  g: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "#.##.", "##..#", "#...#", "#...#", "#...#"],
  i: ["..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#...#", "#...#"],
  n: [".....", ".....", "#.##.", "##..#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "####.", "#....", "#...."],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".###.", "#....", ".###.", "....#", "####."],
  t: [".#...", ".#...", "###..", ".#...", ".#...", ".#..#", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#..##", ".##.#"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#...#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
};
// icons (any size)
const ICON: Record<string, string[]> = {
  // a classic handset, 9 x 7
  handset: [".##...##.", "#########", "###...###", "##.....##", "...###...", "..#####..", ".#######."],
  // missed-call arrow (small), 5 x 5: down-left arrow with a tick
  missArrow: ["#...#", "##..#", "#.#.#", "....#", "....#"],
  // envelope 9 x 6 (unused but handy)
  env: ["#########", "##.....##", "#.#...#.#", "#..###..#", "#.......#", "#########"],
};

type Dots = Uint8Array;   // cols * rows, 1 = dark dot
const put = (D: Dots, x: number, y: number) => { if (x >= 0 && y >= 0 && x < LCD.cols && y < LCD.rows) D[y * LCD.cols + x] = 1; };
function bitmap(D: Dots, rows: string[], x: number, y: number, s = 1) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) put(D, x + i * s + a, y + j * s + b); });
}
/** width in dots of a string at scale s (advance = 5s + gap) */
export const strW = (s: string, sc = 1, gap = sc) => s.length ? s.length * (5 * sc + gap) - gap : 0;
function str(D: Dots, s: string, x: number, y: number, sc = 1, gap = sc) {
  let cx = x;
  for (const ch of s) { bitmap(D, F[ch] ?? F[" "], cx, y, sc); cx += 5 * sc + gap; }
}
const strC = (D: Dots, s: string, y: number, sc = 1, gap = sc, cx = LCD.cols / 2) => str(D, s, Math.round(cx - strW(s, sc, gap) / 2), y, sc, gap);
function hline(D: Dots, x0: number, x1: number, y: number) { for (let x = x0; x <= x1; x++) put(D, x, y); }
function vline(D: Dots, x: number, y0: number, y1: number) { for (let y = y0; y <= y1; y++) put(D, x, y); }

/** status row: signal bars (left), clock (centre), battery (right) */
function status(D: Dots, clock: string, bars = 4) {
  for (let i = 0; i < 5; i++) if (i < bars) vline(D, 1 + i * 2, 6 - i, 6); // rising bars
  put(D, 0, 0); put(D, 1, 1); put(D, 2, 0); vline(D, 1, 1, 6);               // little antenna mark
  strC(D, clock, 0);
  // battery: body 11 x 6 with a nub, 3 cells
  hline(D, 83, 93, 0); hline(D, 83, 93, 6); vline(D, 83, 0, 6); vline(D, 93, 0, 6); vline(D, 94, 2, 4); vline(D, 95, 2, 4);
  for (let c = 0; c < 3; c++) for (let x = 85 + c * 3; x < 87 + c * 3; x++) vline(D, x, 2, 4);
}

export type LcdOpts = { caller?: string; clock?: string; lit?: boolean };
/** which dots are dark for a state at local frame t */
export function lcdDots(state: BrickState, t: number, o: LcdOpts = {}): Dots {
  const D = new Uint8Array(LCD.cols * LCD.rows);
  const clock = o.clock ?? "7:42", caller = o.caller ?? "Mom";
  if (state === "idle") {
    status(D, "", 4);
    strC(D, clock, 18, 3, 3);                     // big clock
    strC(D, "Menu", 55, 1);
    return D;
  }
  status(D, clock, 4);
  if (state === "ringing") {
    // handset shaking left / right (2 dots) with sound waves blinking
    const sh = [0, 1, 0, -1][Math.floor(t / 2) % 4], wv = Math.floor(t / 5) % 3;
    const hx = 48 - 9 + sh, hy = 10;
    bitmap(D, ICON.handset, hx, hy, 2);
    for (let w = 0; w <= wv; w++) {
      const r = 3 + w * 3;
      for (let a = -2; a <= 2; a++) { put(D, hx - 3 - r + Math.abs(a) - 1 + 0, hy + 7 + a * 2); put(D, hx + 18 + 2 + r - Math.abs(a), hy + 7 + a * 2); }
    }
    strC(D, caller, 28, 2, 2);
    strC(D, "calling", 45, 1);
    str(D, "Answer", 1, 56, 1);
    str(D, "Silence", LCD.cols - 1 - strW("Silence"), 56, 1);
    return D;
  }
  const n = state === "missed3" ? 3 : state === "missed2" ? 2 : 1;
  const l1 = `${n} missed`, l2 = n > 1 ? "calls" : "call";
  strC(D, l1, 12, 2, 1);
  // line 2: handset glyph + "call(s)"
  const gw = 18, gap = 5, w2 = gw + gap + strW(l2, 2, 1), x0 = Math.round(48 - w2 / 2);
  bitmap(D, ICON.handset, x0, 30, 2);
  bitmap(D, ICON.missArrow, 14, 1, 1);           // missed-call mark in the status row
  str(D, l2, x0 + gw + gap, 30, 2, 1);
  strC(D, "Show", 56, 1);
  return D;
}

/** backlight colours: lit (yellow-green, glowing) / off (grey-green, reflective) */
export const LCD_COL = { lit: "#a9d84a", litEdge: "#86bf3a", off: "#8b9478", offEdge: "#727b63", dot: "#17230f", dotOff: "#1d2219" };

/** draw the LCD for a state on a context pre-scaled to design units (LCD_DW x LCD_DH) */
export function drawLcd(g: CanvasRenderingContext2D, state: BrickState, t: number, o: LcdOpts = {}) {
  const lit = o.lit ?? state !== "idle";
  const bg = lit ? LCD_COL.lit : LCD_COL.off, edge = lit ? LCD_COL.litEdge : LCD_COL.offEdge;
  // backlight: flat panel, a slightly darker frame band along the edges (light guide falls off) — two flat steps
  g.fillStyle = edge; g.fillRect(0, 0, LCD_DW, LCD_DH);
  g.fillStyle = bg; g.fillRect(10, 10, LCD_DW - 20, LCD_DH - 20);
  if (lit) { g.fillStyle = "rgba(255,255,220,0.10)"; g.fillRect(OX - 6, OY - 6, LCD.cols * LCD.pitch + 12, LCD.rows * LCD.pitch + 12); }
  const D = lcdDots(state, t, o), p = LCD.pitch, s = LCD.dot, ins = (p - s) / 2;
  // faint unlit grid
  g.fillStyle = lit ? "rgba(40,70,10,0.07)" : "rgba(30,40,20,0.08)";
  for (let y = 0; y < LCD.rows; y++) for (let x = 0; x < LCD.cols; x++) if (!D[y * LCD.cols + x]) g.fillRect(OX + x * p + ins, OY + y * p + ins, s, s);
  // shadow of the dark dots on the backlight layer (offset down-right)
  g.fillStyle = lit ? "rgba(30,60,0,0.22)" : "rgba(20,30,10,0.2)";
  for (let y = 0; y < LCD.rows; y++) for (let x = 0; x < LCD.cols; x++) if (D[y * LCD.cols + x]) g.fillRect(OX + x * p + ins + 2.2, OY + y * p + ins + 2.6, s, s);
  // the dots (tiny per-dot density variation)
  for (let y = 0; y < LCD.rows; y++) for (let x = 0; x < LCD.cols; x++) {
    if (!D[y * LCD.cols + x]) continue;
    const a = 0.82 + 0.12 * hash(x * 131 + y, 7);
    g.fillStyle = lit ? `rgba(23,35,15,${a.toFixed(3)})` : `rgba(29,34,25,${(a * 0.92).toFixed(3)})`;
    g.fillRect(OX + x * p + ins, OY + y * p + ins, s, s);
  }
}
/** a key that changes only when the picture does */
export const lcdKey = (state: BrickState, t: number, o: LcdOpts = {}) =>
  `${state}|${state === "ringing" ? Math.floor(t / 2) % 4 + "," + (Math.floor(t / 5) % 3) : ""}|${o.caller ?? ""}|${o.clock ?? ""}|${o.lit ?? ""}`;
