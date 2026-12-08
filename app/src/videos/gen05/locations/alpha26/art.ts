// Video 05, 2026 (agent E): everything DRAWN for the Gen Alpha pieces, through the brush kit (characters/brush.js via
// gen01 genz/draw) and the channel fonts. All invented, no brands, no logos:
//   posterRacer / posterHoops / posterSlime   Alpha's bedroom posters (invented game art, a basketball, a goo monster)
//   duskView()                                what the bedroom window sees (blue-hour sky, roofs, one tree, lit windows)
//   essayPage(k)                              a printed essay page (title on page 0, ragged lines of type)
//   notebookPage(seed, written)               blue-lined notebook paper (+ handwriting when written > 0)
//   drawScreen26(g, kind, t)                  the laptop screens (640 x 360 design, keyed by screenKey26):
//     "doc"    a word-processor page + a "printing" toast (the hook: NO chat, no AI words)
//     "chat"   OUR chat app (no logo, no name): one line typed into the box, sent, the essay pours out in seconds
//     "auto"   the teacher's gradebook ticking green checks by itself (the hook: no AI words)
//     "check"  the teacher's checker: the essay pasted in, a checking bar runs across, the green check + A
import { B, DISPLAY, HAND, INK, Pt, clamp01, hash, pop, rect, rrect, text, textW, paintTex } from "../../../gen04/locations/props/kit";

export const SCR = { dw: 640, dh: 360 };
const W = SCR.dw, H = SCR.dh;
export type Screen26 = "doc" | "chat" | "auto" | "check" | "off" | "desktop";

// ================================================================ essay text (US topic, invented wording)
export const ESSAY_TITLE = "The Causes of the Civil War";
const ESSAY = "The Civil War began in 1861 after decades of growing conflict between the North and the South. The deepest cause was slavery, and the question of whether it would spread into the new western territories. Compromises in 1820 and 1850 only delayed the fight. When Abraham Lincoln won the election of 1860, eleven Southern states left the Union, and the first shots were fired at Fort Sumter. In this essay I will explain the economic, political and moral causes of the war, and why every compromise failed. First, the economies of the two regions grew apart. The North built factories and railroads, while the South depended on cotton grown by enslaved people. Second, new states upset the balance in the Senate. Third, books, newspapers and speeches turned more Americans against slavery every year.";
const WORDS = ESSAY.split(" ");
export const PROMPT = "write a 5 paragraph essay on the causes of the civil war";

/** wrap words into lines of max width (px at `size`) */
function wrap(g: CanvasRenderingContext2D, words: string[], maxW: number, size: number, font = HAND) {
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textW(g, next, size, font) > maxW && line) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

// ================================================================ posters
const posterBase = (g: CanvasRenderingContext2D, w: number, h: number, bg: string, seed: number) => {
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, w, h);
  B.fill(g, rrect(10, 10, w - 20, h - 20, 6, seed, 0.6), bg);
};
/** invented racing game: a little hover-car leaving a speed trail, title + "2" */
export const posterRacer = () => paintTex("g05e-poster-racer", 420, 590, (g) => {
  posterBase(g, 420, 590, "#1d2350", 3);
  for (let i = 0; i < 26; i++) B.dab(g, 30 + hash(i, 1) * 360, 30 + hash(i, 2) * 330, 2 + hash(i, 3) * 2.5, 2 + hash(i, 3) * 2.5, "#f6f0ff", i);
  B.fill(g, B.blob(320, 110, 46, 44, { seed: 5, wob: 0.04 }), "#ff7a3a");
  B.outline(g, B.blob(320, 110, 46, 44, { seed: 5, wob: 0.04 }), { w: 5, seed: 6, color: INK, k: 0.3 });
  // speed trail
  for (let k = 0; k < 4; k++) B.stroke(g, [[40, 300 + k * 18], [190, 292 + k * 14]], { w: 9 - k, seed: 10 + k, color: ["#ffd23a", "#ff7a3a", "#ff3a7a", "#7a5aff"][k] });
  // the car
  const car: Pt[] = B.wobble([[180, 300], [215, 262], [300, 255], [345, 280], [352, 312], [190, 322]], 2, 7, true);
  B.fill(g, car, "#3ad6c2"); B.outline(g, car, { w: 6, seed: 8, color: INK, k: 0.35 });
  const glass: Pt[] = B.wobble([[228, 268], [292, 262], [318, 282], [236, 286]], 1.5, 9, true);
  B.fill(g, glass, "#c9f2ff"); B.outline(g, glass, { w: 4, seed: 11, color: INK, k: 0.3 });
  B.dab(g, 220, 326, 24, 7, "#ff7a3a", 12); B.dab(g, 322, 326, 24, 7, "#ff7a3a", 13);
  text(g, "NEON", 210, 420, { size: 66, font: DISPLAY, color: "#ffd23a", ink: INK, lw: 7, align: "center" });
  text(g, "DRIFT", 210, 486, { size: 66, font: DISPLAY, color: "#ff3a7a", ink: INK, lw: 7, align: "center" });
  text(g, "2", 352, 470, { size: 90, font: DISPLAY, color: "#3ad6c2", ink: INK, lw: 8, align: "center", rot: 0.12 });
});
/** a basketball swooshing into a hoop (sport poster, no team) */
export const posterHoops = () => paintTex("g05e-poster-hoops", 420, 590, (g) => {
  posterBase(g, 420, 590, "#f6a23a", 21);
  B.fill(g, rect(10, 380, 400, 200), "#e2842a");
  // backboard + rim + net
  const bb: Pt[] = B.wobble(rect(110, 90, 200, 130), 2, 22, true);
  B.fill(g, bb, "#fbf6ea"); B.outline(g, bb, { w: 6, seed: 23, color: INK, k: 0.3 });
  B.outline(g, B.wobble(rect(170, 150, 80, 56), 1.5, 24, true), { w: 4, seed: 25, color: "#e23b2e", k: 0.2 });
  B.stroke(g, [[150, 222], [270, 222]], { w: 8, seed: 26, color: "#e23b2e", taper: [0, 0] });
  for (let k = 0; k < 5; k++) B.stroke(g, [[156 + k * 27, 226], [172 + k * 19, 290]], { w: 3, seed: 27 + k, color: "#fbf6ea" });
  B.stroke(g, [[170, 262], [252, 262]], { w: 3, seed: 33, color: "#fbf6ea" });
  // ball (brush blob, seams) + motion arcs
  const ball = B.blob(250, 330, 52, 50, { seed: 40, wob: 0.035 });
  B.fill(g, ball, "#e8602a"); B.outline(g, ball, { w: 6, seed: 41, color: INK, k: 0.35 });
  B.stroke(g, [[200, 330], [300, 332]], { w: 4, seed: 42, color: INK }); B.stroke(g, [[250, 282], [252, 378]], { w: 4, seed: 43, color: INK });
  B.stroke(g, [[212, 296], [236, 330], [214, 366]], { w: 3.5, seed: 44, color: INK }); B.stroke(g, [[288, 296], [266, 330], [290, 366]], { w: 3.5, seed: 45, color: INK });
  for (let k = 0; k < 3; k++) B.stroke(g, [[90 - k * 10, 420 - k * 30], [150, 390 - k * 22], [190, 370 - k * 10]], { w: 5, seed: 46 + k, color: "#fbf6ea" });
  text(g, "NOTHING", 210, 470, { size: 54, font: DISPLAY, color: "#fbf6ea", ink: INK, lw: 6, align: "center" });
  text(g, "BUT NET", 210, 530, { size: 54, font: DISPLAY, color: "#1d2350", ink: null, align: "center" });
});
/** a goofy green goo monster (invented) */
export const posterSlime = () => paintTex("g05e-poster-slime", 420, 590, (g) => {
  posterBase(g, 420, 590, "#7a4cff", 51);
  const body: Pt[] = B.wobble([[90, 420], [100, 260], [150, 170], [230, 150], [310, 190], [340, 300], [345, 420], [300, 445], [260, 425], [215, 450], [170, 428], [125, 450]], 5, 52, true);
  B.fill(g, body, "#8ae04a"); B.outline(g, body, { w: 7, seed: 53, color: INK, k: 0.35 });
  B.dab(g, 180, 260, 26, 30, "#fbf6ea", 54); B.dab(g, 262, 250, 32, 36, "#fbf6ea", 55);
  B.dab(g, 186, 266, 10, 12, INK, 56); B.dab(g, 254, 258, 13, 15, INK, 57);
  const mouth: Pt[] = B.wobble([[170, 330], [280, 322], [262, 372], [200, 378]], 2, 58, true);
  B.fill(g, mouth, "#3a1a2a"); B.outline(g, mouth, { w: 5, seed: 59, color: INK, k: 0.3 });
  B.fill(g, B.wobble([[205, 330], [228, 330], [222, 350]], 1, 60, true), "#fbf6ea");
  for (let k = 0; k < 4; k++) B.dab(g, 110 + k * 70, 470 + (k % 2) * 12, 9, 13, "#8ae04a", 61 + k);
  text(g, "GOO", 210, 540, { size: 70, font: DISPLAY, color: "#ffd23a", ink: INK, lw: 7, align: "center", rot: -0.04 });
});

// ================================================================ the window view (blue hour, suburb)
export const duskView = () => paintTex("g05e-dusk-view", 512, 512, (g) => {
  const bands = ["#1c2a5c", "#26386e", "#34508e", "#5a6aa4", "#8a8fb8", "#c99a8e"];
  bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 52, 512, 60); });
  // roofs across the street + a big tree, flat dark shapes with lit windows
  const roofs: Pt[] = B.wobble([[0, 512], [0, 330], [70, 280], [150, 330], [150, 300], [250, 250], [350, 300], [350, 340], [430, 300], [512, 340], [512, 512]], 3, 70, true);
  B.fill(g, roofs, "#1a1e34");
  for (const [x, y] of [[40, 380], [96, 380], [200, 350], [268, 350], [210, 420], [400, 380], [460, 380]] as Pt[]) B.fill(g, rrect(x, y, 30, 34, 3, x, 0.6), hash(x, 3) < 0.7 ? "#ffc274" : "#2a3050");
  const tree = B.blob(470, 230, 70, 110, { seed: 71, wob: 0.09 });
  B.fill(g, tree, "#141a2a");
  B.stroke(g, [[470, 300], [472, 512]], { w: 16, seed: 72, color: "#141a2a" });
  for (let i = 0; i < 9; i++) B.dab(g, 30 + hash(i, 74) * 380, 20 + hash(i, 75) * 110, 1.6, 1.6, "#e8ecff", i);
});

// ================================================================ the teacher's living room (wall art)
/** a cheerful lake-and-hills print (the teacher's living room) */
export const lakePrint = () => paintTex("g05e-lake-print", 420, 320, (g) => {
  g.fillStyle = "#f3ecdc"; g.fillRect(0, 0, 420, 320);
  B.fill(g, rrect(14, 14, 392, 292, 4, 201, 0.5), "#bfd8e4");
  B.fill(g, B.blob(320, 80, 34, 32, { seed: 202, wob: 0.05 }), "#f6c75a");
  const hillA: Pt[] = B.wobble([[14, 210], [90, 120], [170, 170], [250, 100], [340, 160], [406, 130], [406, 230], [14, 230]], 3, 203, true);
  B.fill(g, hillA, "#6f9a72");
  const hillB: Pt[] = B.wobble([[14, 200], [120, 160], [230, 200], [406, 180], [406, 236], [14, 236]], 3, 204, true);
  B.fill(g, hillB, "#4f7a5a");
  B.fill(g, rrect(14, 228, 392, 78, 3, 205, 0.4), "#7fb0cc");
  for (let i = 0; i < 6; i++) B.stroke(g, [[40 + i * 60, 250 + (i % 3) * 14], [80 + i * 60, 250 + (i % 3) * 14]], { w: 3, seed: 206 + i, color: "#e8f4fa" });
  B.fill(g, B.wobble([[180, 262], [236, 262], [228, 274], [188, 274]], 1.2, 212, true), "#c0603a");
  B.stroke(g, [[208, 262], [208, 232]], { w: 2.5, seed: 213, color: "#5a3a2a" });
  B.fill(g, B.wobble([[210, 234], [230, 256], [210, 256]], 1, 214, true), "#fbf6ea");
});
/** a framed school award (invented school; text is part of the world) */
export const awardPrint = () => paintTex("g05e-award", 360, 280, (g) => {
  g.fillStyle = "#fbf7ea"; g.fillRect(0, 0, 360, 280);
  B.outline(g, rrect(16, 16, 328, 248, 4, 221, 0.5), { w: 4, seed: 222, color: "#2f5f9a", k: 0.25 });
  text(g, "Maple Grove Middle School", 180, 62, { size: 20, font: HAND, color: "#2a3040", align: "center" });
  text(g, "TEACHER", 180, 112, { size: 38, font: DISPLAY, color: "#2f5f9a", align: "center" });
  text(g, "OF THE YEAR", 180, 152, { size: 30, font: DISPLAY, color: "#2f5f9a", align: "center" });
  text(g, "2024", 180, 196, { size: 22, font: HAND, color: "#2a3040", align: "center" });
  B.fill(g, B.blob(292, 222, 22, 22, { seed: 223, wob: 0.06 }), "#e0b040");
  B.stroke(g, [[284, 240], [278, 262]], { w: 5, seed: 224, color: "#c0392b" });
  B.stroke(g, [[300, 240], [306, 262]], { w: 5, seed: 225, color: "#c0392b" });
});

// ================================================================ printed pages / notebooks
/** a printed essay page (letter paper, 612 x 792 design): title on page 0, justified-ish lines of type */
export const essayPage = (k: number) => paintTex(`g05e-essay-${k}`, 408, 528, (g) => {
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 408, 528);
  let y = 50;
  if (k === 0) {
    text(g, "Name: ______  Period 3", 40, 30, { size: 13, font: HAND, color: "#2a2a30" });
    text(g, ESSAY_TITLE, 204, 70, { size: 24, font: HAND, color: "#1a1a20", align: "center" });
    y = 104;
  }
  g.font = `15px "${HAND}"`;
  const lines = wrap(g, WORDS.slice((k * 37) % WORDS.length).concat(WORDS), 330, 15).slice(0, k === 0 ? 20 : 24);
  lines.forEach((l, i) => { text(g, (i === 0 && k === 0 ? "     " : "") + l, 40, y + i * 18.5, { size: 15, font: HAND, color: "#2a2a30" }); });
  text(g, `${k + 1}`, 204, 506, { size: 13, font: HAND, color: "#6a6a70", align: "center" });
});
/** blue-lined notebook paper with a red margin; `written` 0..1 fills lines with pencil handwriting */
export const notebookPage = (seed: number, written: number) => paintTex(`g05e-nb-${seed}-${Math.round(written * 8)}`, 300, 390, (g) => {
  g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, 300, 390);
  for (let i = 0; i < 15; i++) B.stroke(g, [[0, 50 + i * 22], [300, 50 + i * 22 + (hash(i, seed) - 0.5)]], { w: 1.4, seed: seed + i, color: "#8fb4e0", taper: [0, 0], jit: 0.05 });
  B.stroke(g, [[44, 0], [45, 390]], { w: 1.6, seed: seed + 40, color: "#e88a8a", taper: [0, 0], jit: 0.05 });
  const n = Math.round(written * 12);
  for (let i = 0; i < n; i++) {
    const len = i === n - 1 ? 60 + hash(i, seed + 1) * 120 : 190 + hash(i, seed + 2) * 50;
    const pts: Pt[] = [];
    for (let x = 0; x <= len; x += 6) pts.push([52 + x, 44 + i * 22 + Math.sin(x * 0.55 + i + seed) * 3 + (hash(x, i + seed) - 0.5) * 2]);
    B.stroke(g, pts, { w: 1.7, seed: seed * 3 + i, color: "#3a3c48", jit: 0.3 });
  }
});

// ================================================================ laptop screens
const header = (g: CanvasRenderingContext2D, title: string, accent: string) => {
  g.fillStyle = "#e6e9f0"; g.fillRect(0, 0, W, 30);
  for (let k = 0; k < 3; k++) B.dab(g, 18 + k * 18, 15, 5, 5, ["#ff6a5a", "#ffcf3a", "#5ad67a"][k], k);
  text(g, title, 80, 16, { size: 15, font: HAND, color: "#4a5468", align: "left" });
  g.fillStyle = accent; g.fillRect(0, 30, W, 3);
};
const check = (g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number, color = "#2fbf5a") => {
  const c = B.blob(x, y, s, s * 0.96, { seed, wob: 0.04 });
  B.fill(g, c, color);
  B.stroke(g, [[x - s * 0.45, y + s * 0.02], [x - s * 0.12, y + s * 0.36], [x + s * 0.48, y - s * 0.34]], { w: s * 0.26, seed: seed + 1, color: "#ffffff", taper: [0.05, 0.1] });
};

/** the essay streaming as chat answer text: `n` words shown inside (x, y, w), lines of size px; scrolls to keep the
 *  newest line at most at yMax */
function streamText(g: CanvasRenderingContext2D, n: number, x: number, y: number, w: number, size: number, yMax: number, title = true) {
  g.font = `${size}px "${HAND}"`;
  const lines = wrap(g, WORDS.slice(0, Math.min(n, WORDS.length)), w, size);
  const lh = size * 1.28, top = title ? y + size * 1.6 : y;
  const total = top + lines.length * lh, scroll = Math.max(0, total - yMax);
  g.save(); g.beginPath(); g.rect(0, y - size, W, yMax - y + size * 1.4); g.clip();
  if (title) text(g, ESSAY_TITLE, x, y - scroll, { size: size * 1.25, font: DISPLAY, color: "#1e2236", align: "left" });
  lines.forEach((l, i) => text(g, l, x, top + i * lh - scroll, { size, font: HAND, color: "#2a3040", align: "left" }));
  g.restore();
  return lines.length;
}

/** draw a laptop screen at local frame t (frames since the shot's own zero; each kind documents its beats) */
export function drawScreen26(g: CanvasRenderingContext2D, kind: Screen26, t: number, o: ScreenOpts = {}) {
  if (kind === "off") { g.fillStyle = "#050608"; g.fillRect(0, 0, W, H); return; }
  if (kind === "desktop") {
    g.fillStyle = "#2a2f6a"; g.fillRect(0, 0, W, H);
    B.fill(g, B.wobble([[0, 240], [160, 200], [330, 250], [480, 190], [640, 230], [640, 360], [0, 360]], 5, 90, true), "#ff8a3d");
    B.fill(g, B.wobble([[0, 300], [200, 270], [420, 310], [640, 280], [640, 360], [0, 360]], 4, 91, true), "#ff6a2a");
    g.fillStyle = "rgba(240,242,250,0.85)"; g.fillRect(0, 336, W, 24);
    for (let k = 0; k < 6; k++) B.fill(g, rrect(200 + k * 42, 340, 28, 16, 4, k + 92, 0.4), ["#3a8ee8", "#ffcf3a", "#5ad67a", "#ff6a5a", "#7a4cff", "#2a3448"][k]);
    return;
  }
  if (kind === "doc") {
    // word processor: the essay page in the middle, a "printing" toast bottom-right (the hook: no chat, no AI)
    g.fillStyle = "#d9dde6"; g.fillRect(0, 0, W, H);
    header(g, "Essay - Civil War.doc", "#3a6ee8");
    B.fill(g, rect(150, 44, 340, 330), "#ffffff");
    text(g, ESSAY_TITLE, 320, 70, { size: 17, font: HAND, color: "#1e2236", align: "center" });
    g.font = `11px "${HAND}"`;
    wrap(g, WORDS, 290, 11).slice(0, 19).forEach((l, i) => text(g, l, 170, 94 + i * 14, { size: 11, font: HAND, color: "#3a4050" }));
    const pr = o.printing ?? 1;
    if (pr > 0) {
      g.save(); g.translate(0, (1 - pop(clamp01(pr * 3))) * 60);
      B.fill(g, rrect(420, 286, 200, 56, 10, 93, 0.4), "#2a3044");
      // printer icon
      B.fill(g, rrect(436, 300, 34, 22, 4, 94, 0.3), "#e6e9f0");
      B.fill(g, rect(442, 294, 22, 8), "#ffffff"); B.fill(g, rect(442, 318, 22, 12), "#ffffff");
      text(g, "Printing...", 482, 306, { size: 15, font: HAND, color: "#ffffff" });
      const p = Math.floor(((t / 20) % 3)) + 1;
      text(g, `page ${p} of 3`, 482, 326, { size: 12, font: HAND, color: "#b8c0d8" });
      g.restore();
    }
    return;
  }
  if (kind === "chat") {
    // OUR chat app (no logo, no name). Beats (t in frames): typeAt..sendAt the one line types into the box; sendAt the
    // line jumps up as the kid's bubble; answerAt.. the essay pours out (~ 9 words a frame, so a whole page in ~2 s)
    const { typeAt = 0, sendAt = 30, answerAt = 40 } = o;
    g.fillStyle = "#f5f6fa"; g.fillRect(0, 0, W, H);
    header(g, "New chat", "#ff8a3d");
    // left rail: chat list (grey bars)
    g.fillStyle = "#e9ebf2"; g.fillRect(0, 33, 120, H - 33);
    B.fill(g, rrect(10, 44, 100, 24, 8, 95, 0.3), "#ff8a3d"); text(g, "+ New", 60, 56, { size: 14, font: HAND, color: "#ffffff", align: "center" });
    for (let k = 0; k < 6; k++) B.fill(g, rrect(12, 84 + k * 26, 64 + hash(k, 96) * 30, 10, 4, 97 + k, 0.3), "#cfd3de");
    // input box (bottom)
    const typed = Math.max(0, Math.min(PROMPT.length, Math.floor(((t - typeAt) / Math.max(1, sendAt - typeAt)) * PROMPT.length)));
    const sent = t >= sendAt;
    B.fill(g, rrect(136, 312, 490, 38, 16, 98, 0.3), "#ffffff");
    B.outline(g, rrect(136, 312, 490, 38, 16, 98, 0.3), { w: 2, seed: 99, color: "#c8ccd8", k: 0.2 });
    if (!sent) {
      if (typed > 0) text(g, PROMPT.slice(0, typed), 152, 331, { size: 15, font: HAND, color: "#1e2236", maxW: 420 });
      else text(g, "Type a message...", 152, 331, { size: 15, font: HAND, color: "#9aa0b4" });
      if ((t | 0) % 10 < 6) B.fill(g, rect(154 + (typed > 0 ? Math.min(420, textW(g, PROMPT.slice(0, typed), 15)) : 0), 322, 2, 18), "#1e2236");
    } else text(g, "Type a message...", 152, 331, { size: 15, font: HAND, color: "#9aa0b4" });
    // send arrow (lights up when there is text)
    B.fill(g, B.blob(604, 331, 13, 13, { seed: 100, wob: 0.05 }), typed > 0 && !sent ? "#ff8a3d" : "#d6d9e2");
    B.stroke(g, [[598, 333], [604, 325], [610, 333]], { w: 2.6, seed: 101, color: "#ffffff" }); B.stroke(g, [[604, 326], [604, 338]], { w: 2.6, seed: 102, color: "#ffffff" });
    if (sent) {
      const u = pop(clamp01((t - sendAt) / 5));
      g.save(); g.translate(624, 52); g.scale(u, u);
      const bw = Math.min(400, textW(g, PROMPT, 15) + 28);
      B.fill(g, rrect(-bw, 0, bw, 30, 13, 103, 0.3), "#ff8a3d");
      text(g, PROMPT, -bw + 14, 15, { size: 15, font: HAND, color: "#ffffff", maxW: bw - 24 });
      g.restore();
    }
    if (t >= answerAt) {
      const n = Math.floor((t - answerAt) * 9);
      // the reply card grows with the text; a tiny brush "assistant" dot (no logo)
      B.dab(g, 146, 104, 7, 7, "#ff8a3d", 104);
      streamText(g, n, 164, 110, 440, 15, 300, true);
      if (n < WORDS.length && (t | 0) % 4 < 3) B.dab(g, 600, 296, 4, 4, "#ff8a3d", 105);
    } else if (sent) {
      for (let k = 0; k < 3; k++) B.dab(g, 160 + k * 14, 108 + Math.sin(t * 0.8 + k) * 3, 4, 4, "#b8bccb", 106 + k);
    }
    return;
  }
  if (kind === "auto") {
    // the teacher's gradebook ticks itself: one row after another gets a green check (every `every` frames from t 0),
    // the last one at lastAt with a bigger pop
    const { every = 7, lastAt = 24 } = o;
    g.fillStyle = "#f6f4ef"; g.fillRect(0, 0, W, H);
    header(g, "Gradebook - Period 3 - Essays", "#2fbf5a");
    // 6 big rows (readable on a phone from across the room): the top three are already graded at t 0
    const names = ["Ava M.", "Liam R.", "Noah T.", "Mia K.", "Ethan B.", "Zoe P."];
    names.forEach((nm, i) => {
      const y = 50 + i * 50;
      B.fill(g, rect(20, y, 600, 44), i % 2 ? "#ffffff" : "#eef0ec");
      text(g, nm, 36, y + 22, { size: 24, font: HAND, color: "#2a3040" });
      text(g, "Civil War essay", 196, y + 22, { size: 19, font: HAND, color: "#6a7080" });
      const last = i === names.length - 1;
      const at = last ? lastAt : (i - 3) * every + 4;
      const u = clamp01((t - at) / 6);
      if (u > 0) {
        g.save(); g.translate(560, y + 22); const sc = pop(u) * (last ? 1.45 : 1); g.scale(sc, sc);
        check(g, 0, 0, 16, 110 + i);
        g.restore();
        if (u >= 1) text(g, i % 3 ? "A" : "A-", 470, y + 22, { size: 26, font: DISPLAY, color: "#2fbf5a", align: "center" });
      }
    });
    return;
  }
  if (kind === "check") {
    // the teacher's checker. Beats: pasteAt the essay drops into the box; scanAt..doneAt the checking bar runs across
    // (a band sweeping down the text + a progress bar); doneAt the big green check and the grade
    const { pasteAt = 0, scanAt = 10, doneAt = 40 } = o;
    g.fillStyle = "#f4f5f9"; g.fillRect(0, 0, W, H);
    header(g, "AI Essay Checker", "#2fbf5a");
    B.fill(g, rrect(24, 46, 400, 296, 10, 120, 0.3), "#ffffff");
    B.outline(g, rrect(24, 46, 400, 296, 10, 120, 0.3), { w: 2, seed: 121, color: "#d0d4e0", k: 0.2 });
    if (t < pasteAt) text(g, "Paste the essay here", 224, 194, { size: 18, font: HAND, color: "#a0a6b8", align: "center" });
    else {
      const u = pop(clamp01((t - pasteAt) / 5), 1.6);
      g.save(); g.globalAlpha = clamp01((t - pasteAt) / 3); g.translate(0, (1 - u) * 14);
      text(g, ESSAY_TITLE, 40, 70, { size: 18, font: DISPLAY, color: "#1e2236" });
      g.font = `12px "${HAND}"`;
      wrap(g, WORDS, 360, 12).slice(0, 17).forEach((l, i) => text(g, l, 40, 96 + i * 14.5, { size: 12, font: HAND, color: "#3a4050" }));
      g.restore();
    }
    // right panel: the bar + the result
    text(g, "Checking", 532, 70, { size: 18, font: HAND, color: "#2a3040", align: "center" });
    const p = clamp01((t - scanAt) / Math.max(1, doneAt - scanAt));
    B.fill(g, rrect(446, 90, 172, 22, 10, 122, 0.2), "#e2e5ee");
    if (p > 0) B.fill(g, rrect(446, 90, Math.max(20, 172 * p), 22, 10, 123, 0.2), "#2fbf5a");
    text(g, `${Math.round(p * 100)}%`, 532, 130, { size: 16, font: HAND, color: "#4a5468", align: "center" });
    if (p > 0 && p < 1) {
      // scan band over the essay
      const y = 52 + p * 280;
      g.fillStyle = "rgba(47,191,90,0.18)"; g.fillRect(28, y - 12, 392, 24);
      B.stroke(g, [[28, y], [420, y]], { w: 2.5, seed: 124, color: "#2fbf5a", taper: [0, 0] });
    }
    if (t >= doneAt) {
      const u = pop(clamp01((t - doneAt) / 6));
      g.save(); g.translate(532, 228); g.scale(u, u);
      check(g, 0, 0, 46, 125);
      g.restore();
      if (t >= doneAt + 4) text(g, "Grade: A", 532, 304, { size: 26, font: DISPLAY, color: "#2fbf5a", ink: null, align: "center" });
    }
    return;
  }
}
export type ScreenOpts = { printing?: number; typeAt?: number; sendAt?: number; answerAt?: number; every?: number; lastAt?: number; pasteAt?: number; scanAt?: number; doneAt?: number };
/** texture key: only what changes the picture */
export function screenKey26(kind: Screen26, t: number, o: ScreenOpts = {}) {
  const f = Math.floor(t);
  if (kind === "off" || kind === "desktop") return kind;
  if (kind === "doc") return `doc|${Math.round(clamp01((o.printing ?? 1) * 3) * 6)}|${Math.floor((f / 20) % 3)}`;
  if (kind === "chat") {
    const { typeAt = 0, sendAt = 30, answerAt = 40 } = o;
    const typed = Math.max(0, Math.min(PROMPT.length, Math.floor(((f - typeAt) / Math.max(1, sendAt - typeAt)) * PROMPT.length)));
    return `chat|${typed}|${f >= sendAt ? Math.min(6, f - sendAt) : -1}|${f >= answerAt ? Math.min(WORDS.length, (f - answerAt) * 9) : -1}|${f % 10 < 6 ? 1 : 0}|${f % 4 < 3 ? 1 : 0}|${f >= sendAt && f < answerAt ? f : 0}`;
  }
  if (kind === "auto") return `auto|${o.every ?? 7}|${o.lastAt ?? 24}|${Math.max(-60, Math.min(f, (o.lastAt ?? 24) + 8))}`;
  return `check|${o.pasteAt ?? 0}|${o.scanAt ?? 10}|${o.doneAt ?? 40}|${Math.max(-1, Math.min(f, (o.doneAt ?? 40) + 8))}`;
}
