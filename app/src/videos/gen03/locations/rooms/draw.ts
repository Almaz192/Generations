// Video 03 interiors: everything DRAWN in the rooms (brush kit characters/brush.js, channel fonts), as cached canvas
// textures. All invented and generic: the CRT game (two brush fighters, no real game), VHS / DVD spines, fridge door
// clutter, the kitchen clock face, the wallpaper border, 2017 posters / prints / letter board, snack packaging.
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, INK, Pt, rect, rrect, text, panel, heart, sparkle } from "../../../gen01/locations/genz/draw";

// ---------------------------------------------------------------- the CRT game (4:3), a few frames that cycle
export const GAME_FRAMES = 6;
/** invented 2-player fighting game on a CRT: brush-drawn arena, two chunky fighters, health bars, round number.
 *  Frame i (0..GAME_FRAMES-1) changes the poses / hit spark. 512 x 384. */
export const gameFrame = (i: number) => paintTex(`g03-game-${i % GAME_FRAMES}`, 512, 384, (g) => {
  const f = i % GAME_FRAMES;
  // arena: sky band, distant mountains, a stone floor
  g.fillStyle = "#3b2b78"; g.fillRect(0, 0, 512, 384);
  B.fill(g, B.wobble([[0, 120], [512, 112], [512, 384], [0, 384]], 2, 3, true), "#6a3fa8");
  B.fill(g, B.wobble([[0, 210], [60, 150], [120, 196], [190, 132], [270, 200], [350, 140], [430, 190], [512, 150], [512, 260], [0, 260]], 3, 4, true), "#2a1e55");
  B.dab(g, 410, 70, 34, 32, "#ffcf5a", 5);
  B.fill(g, B.wobble([[0, 262], [512, 258], [512, 384], [0, 384]], 2, 6, true), "#c9874a");
  for (let k = 0; k < 7; k++) B.stroke(g, [[k * 80 - 20, 384], [k * 80 + 40, 262]], { w: 3, seed: 7 + k, color: "#a8693a" });
  B.stroke(g, [[0, 300], [512, 296]], { w: 3, seed: 15, color: "#a8693a" });
  // health bars + round label
  const bar = (x: number, w: number, fillW: number, col: string, s: number) => {
    panel(g, x, 22, w, 22, 4, "#2a1630", { ink: "#fff3d6", lw: 3, seed: s });
    B.fill(g, rrect(x + 4, 26, Math.max(4, fillW), 14, 3, s + 1, 0.6), col);
  };
  const hitL = f >= 3 ? 0.62 : 0.8, hitR = f >= 1 ? 0.48 : 0.6;
  bar(18, 200, 192 * hitL, "#ffd23f", 20); bar(294, 200, 192 * hitR, "#ffd23f", 22);
  text(g, "ROUND 2", 256, 70, { size: 30, font: DISPLAY, color: "#fff3d6", ink: "#2a1630", lw: 4, align: "center" });
  // fighters: chunky brush bodies, poses per frame (guard, punch, kick)
  const fighter = (cx: number, dir: number, col: string, trim: string, pose: number, s: number) => {
    const by = 300;
    const legA: Pt[] = [[cx - 14 * dir, by - 70], [cx - 26 * dir, by]], legB: Pt[] = pose === 2 ? [[cx + 8 * dir, by - 74], [cx + 70 * dir, by - 96]] : [[cx + 10 * dir, by - 70], [cx + 26 * dir, by]];
    B.stroke(g, legA, { w: 20, seed: s, color: trim, taper: [0.1, 0.1] });
    B.stroke(g, legB, { w: 20, seed: s + 1, color: trim, taper: [0.1, 0.1] });
    const torso = B.blob(cx, by - 108, 30, 44, { seed: s + 2, wob: 0.05 });
    B.fill(g, torso, col); B.outline(g, torso, { w: 3.5, seed: s + 3, color: INK });
    const armTo: Pt = pose === 1 ? [cx + 74 * dir, by - 126] : [cx + 34 * dir, by - 140];
    B.stroke(g, [[cx + 10 * dir, by - 128], armTo], { w: 15, seed: s + 4, color: col, taper: [0.1, 0.1] });
    B.dab(g, armTo[0], armTo[1], 11, 10, "#f2c79a", s + 5);
    B.stroke(g, [[cx - 12 * dir, by - 126], [cx + 18 * dir, by - 150]], { w: 13, seed: s + 6, color: col, taper: [0.1, 0.1] });
    const head = B.blob(cx + 4 * dir, by - 170, 20, 21, { seed: s + 7, wob: 0.05 });
    B.fill(g, head, "#f2c79a"); B.outline(g, head, { w: 3, seed: s + 8, color: INK });
    B.stroke(g, [[cx - 18 * dir, by - 180], [cx + 24 * dir, by - 184]], { w: 7, seed: s + 9, color: trim, taper: [0.2, 0.4] });
    B.dab(g, cx + 12 * dir, by - 170, 2.6, 3.2, INK, s + 10);
  };
  const pl = [0, 1, 0, 2, 0, 1][f], pr = [0, 0, 2, 0, 1, 0][f];
  fighter(170 + (f % 3) * 4, 1, "#e84a4a", "#7a1f2a", pl, 30);
  fighter(350 - (f % 2) * 6, -1, "#3f8ee8", "#1a3a7a", pr, 50);
  if (pl === 1 || pr === 2) { const x = pl === 1 ? 262 : 250; sparkle(g, x, 176, 26, "#fff3a0", 60 + f); }
  text(g, "P1", 22, 58, { size: 18, font: DISPLAY, color: "#ffd23f", align: "left" });
  text(g, "P2", 490, 58, { size: 18, font: DISPLAY, color: "#ffd23f", align: "right" });
});
/** the average screen colour of each game frame (for the TV light that flickers with it) */
export const GAME_LIGHT = ["#b4c6ff", "#c6c2ff", "#d4c4f4", "#b0c8ff", "#c0bcff", "#ccc6ff"];

// ---------------------------------------------------------------- VHS / DVD spines (one strip per shelf, 1024 x 160)
const SPINES_02 = [
  { w: 30, c: "#1d1d22", l: "SUMMER 99", lc: "#f3efe6" }, { w: 30, c: "#f1ece0", l: "B-DAY", lc: "#c0392b" },
  { w: 30, c: "#2a3f78", l: "TAPE 4", lc: "#ffd23f" }, { w: 18, c: "#5a2c6e", l: "", lc: "" }, { w: 18, c: "#0e5a43", l: "", lc: "" },
  { w: 30, c: "#1d1d22", l: "XMAS 97", lc: "#ff6f61" }, { w: 30, c: "#e8d9b0", l: "DO NOT TAPE", lc: "#2c1a12" },
  { w: 18, c: "#b8262f", l: "", lc: "" }, { w: 18, c: "#1f2b44", l: "", lc: "" }, { w: 18, c: "#d07a1c", l: "", lc: "" },
  { w: 30, c: "#1d1d22", l: "GAME", lc: "#7fd6a8" }, { w: 30, c: "#3a5e9c", l: "MOVIES", lc: "#f3efe6" },
  { w: 18, c: "#e6e1d6", l: "", lc: "" }, { w: 30, c: "#202024", l: "BEACH", lc: "#ffd23f" }, { w: 18, c: "#6b1f2a", l: "", lc: "" },
];
/** a row of tape / case spines (book-like), `seed` reshuffles; returns the canvas texture (1024 x 160 px = 1 m x 0.2 m) */
export const spineStrip = (seed: number) => paintTex(`g03-spines-${seed}`, 1024, 160, (g) => {
  g.clearRect(0, 0, 1024, 160);
  const r = B.rng(seed);
  let x = 4;
  while (x < 1010) {
    const s = SPINES_02[Math.floor(r() * SPINES_02.length)], w = s.w * 1.32 * (0.92 + r() * 0.16), h = (s.w > 20 ? 150 : 138) - r() * 6;
    const P = rrect(x, 160 - h, w - 2, h, 2, Math.floor(r() * 99), 0.5);
    B.fill(g, P, s.c);
    B.stroke(g, [[x + 1, 160 - h + 2], [x + 1, 158]], { w: 2, seed: x, color: "rgba(0,0,0,0.35)" });
    if (s.l) {
      B.fill(g, rrect(x + 5, 160 - h + 18, w - 12, h - 36, 2, x + 3, 0.4), s.c === "#1d1d22" || s.c === "#202024" ? "#f3efe6" : B.mix(s.c, "#ffffff", 0.75));
      g.save(); g.translate(x + w / 2, 160 - h / 2); g.rotate(-Math.PI / 2);
      text(g, s.l, 0, 1, { size: 15, font: HAND, color: s.c === "#1d1d22" || s.c === "#202024" ? INK : s.lc, align: "center", maxW: h - 44 });
      g.restore();
    } else {
      B.stroke(g, [[x + w / 2 - 1, 160 - h + 14], [x + w / 2 - 1, 160 - h + 30]], { w: 3, seed: x + 7, color: "rgba(255,255,255,0.5)" });
    }
    x += w + (r() < 0.12 ? 14 : 0);
  }
});

// ---------------------------------------------------------------- fridge door clutter (front of the fridge, 512 x 1024)
/** kid's crayon drawing, a take-out menu, a school calendar, photo, magnets (all invented) on a transparent canvas */
export const fridgeClutter = () => paintTex("g03-fridge", 512, 1024, (g) => {
  g.clearRect(0, 0, 512, 1024);
  // crayon drawing: house + sun + stick family
  g.save(); g.translate(150, 300); g.rotate(-0.06);
  panel(g, -110, -120, 220, 170, 3, "#fbf8ee", { ink: null, seed: 3 });
  B.fill(g, B.wobble([[-60, 30], [-60, -30], [-10, -70], [40, -30], [40, 30]], 2, 4, true), "#ff9c6a");
  B.outline(g, B.wobble([[-60, 30], [-60, -30], [-10, -70], [40, -30], [40, 30]], 2, 5, true), { w: 3, seed: 6, color: "#c0392b" });
  B.dab(g, 70, -80, 20, 20, "#ffd23f", 7);
  for (let k = 0; k < 3; k++) B.stroke(g, [[60 + k * 16, 40], [60 + k * 16, 10]], { w: 3, seed: 8 + k, color: "#2a6fd6" });
  B.stroke(g, [[-100, 42], [100, 40]], { w: 5, seed: 12, color: "#3cb35a" });
  g.restore();
  B.dab(g, 150, 182, 13, 12, "#d6402f", 13); // magnet
  // take-out menu
  g.save(); g.translate(360, 250); g.rotate(0.05);
  panel(g, -80, -130, 160, 250, 2, "#fff4c4", { ink: null, seed: 20 });
  text(g, "HOT WOK", 0, -98, { size: 26, font: DISPLAY, color: "#c0392b", align: "center" });
  for (let k = 0; k < 9; k++) B.stroke(g, [[-62, -60 + k * 20], [40 + (k % 3) * 12, -60 + k * 20]], { w: 2.5, seed: 21 + k, color: "#8a6a4a" });
  g.restore();
  B.dab(g, 360, 128, 12, 12, "#2a6fd6", 31);
  // school calendar
  g.save(); g.translate(250, 640); g.rotate(0.02);
  panel(g, -140, -110, 280, 220, 2, "#ffffff", { ink: null, seed: 40 });
  B.fill(g, rect(-140, -110, 280, 36), "#3a7bd5");
  text(g, "MAY", 0, -92, { size: 24, font: DISPLAY, color: "#ffffff", align: "center" });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) B.outline(g, rect(-128 + c * 43, -66 + r * 42, 40, 38), { w: 1.6, seed: 41 + r * 7 + c, color: "#9aa8bc", k: 0.1 });
  B.outline(g, B.blob(-20, -2, 22, 18, { seed: 50 }), { w: 3, seed: 51, color: "#d6402f" });
  g.restore();
  B.dab(g, 250, 532, 12, 11, "#3cb35a", 52);
  // photo
  g.save(); g.translate(120, 840); g.rotate(-0.1);
  panel(g, -70, -55, 140, 110, 2, "#fbfbf6", { ink: null, seed: 60 });
  B.fill(g, rect(-60, -46, 120, 78), "#7fb0d8");
  B.fill(g, B.wobble([[-60, 32], [-20, 0], [10, 20], [60, -6], [60, 32]], 1.5, 61, true), "#5a8a4a");
  B.dab(g, -12, 6, 8, 12, "#c98e68", 62); B.dab(g, 14, 8, 7, 11, "#8a5a3a", 63);
  g.restore();
  B.dab(g, 120, 786, 11, 11, "#ffd23f", 64);
  // letter magnets
  "ABC".split("").forEach((ch, k) => text(g, ch, 340 + k * 38, 860 + (k % 2) * 10, { size: 46, font: DISPLAY, color: ["#d6402f", "#3cb35a", "#3a7bd5"][k], ink: "rgba(0,0,0,0.25)", lw: 2, rot: (k - 1) * 0.2 }));
});

// ---------------------------------------------------------------- kitchen wall clock face (512 x 512)
/** a plain kitchen clock face (numbers in HAND, brush ticks) */
export const clockFace = () => paintTex("g03-clock-face", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const P = B.blob(256, 256, 246, 246, { seed: 3, wob: 0.006, n: 80 });
  B.fill(g, P, "#fbf7ec");
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2, r0 = k % 5 ? 222 : 204;
    B.stroke(g, [[256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0], [256 + Math.sin(a) * 232, 256 - Math.cos(a) * 232]], { w: k % 5 ? 2.2 : 5, seed: k, color: INK });
  }
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    text(g, String(h), 256 + Math.sin(a) * 168, 262 - Math.cos(a) * 168, { size: 50, font: HAND, color: INK, align: "center" });
  }
});

// ---------------------------------------------------------------- wallpaper border (2002 living room, 1024 x 128)
/** country-style border: a trellis of ivy leaves and berries on cream, repeats horizontally */
export const wallBorder = () => paintTex("g03-wall-border", 1024, 128, (g) => {
  g.fillStyle = "#efe3c6"; g.fillRect(0, 0, 1024, 128);
  B.stroke(g, [[0, 10], [1024, 10]], { w: 4, seed: 2, color: "#7a3a2c" });
  B.stroke(g, [[0, 118], [1024, 118]], { w: 4, seed: 3, color: "#7a3a2c" });
  const vine: Pt[] = [];
  for (let x = 0; x <= 1024; x += 8) vine.push([x, 64 + Math.sin((x / 1024) * Math.PI * 8) * 22]);
  B.stroke(g, vine, { w: 3, seed: 4, color: "#4a6a3a" });
  for (let k = 0; k < 32; k++) {
    const x = k * 32 + 16, y = 64 + Math.sin((x / 1024) * Math.PI * 8) * 22, up = k % 2 ? -1 : 1;
    const L = B.blob(x + 6, y + up * 14, 11, 6, { seed: 10 + k, wob: 0.08 });
    B.fill(g, B.rotPts(L, up * 0.6, x, y), k % 3 ? "#5d8a4a" : "#3f6a38");
    if (k % 4 === 0) { B.dab(g, x - 6, y - up * 16, 5, 5, "#a8323a", 40 + k); B.dab(g, x + 2, y - up * 20, 4.5, 4.5, "#8a2430", 60 + k); }
  }
});

// ---------------------------------------------------------------- packaging (generic, no brands)
/** soda can wrap (u around the can), plain colour + brush band + "FIZZ" */
export const canWrap = (col: string, band: string, seed = 1) => paintTex(`g03-can-${col}-${band}`, 256, 128, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 128);
  B.fill(g, B.wobble([[0, 52], [256, 44], [256, 76], [0, 84]], 1.5, seed, true), band);
  text(g, "FIZZ", 64, 66, { size: 30, font: DISPLAY, color: "#fff8e8", align: "center", rot: -0.08 });
  text(g, "FIZZ", 192, 66, { size: 30, font: DISPLAY, color: "#fff8e8", align: "center", rot: -0.08 });
});
/** pizza box lid: cardboard, brush stamp "HOT & FRESH" and a pizza doodle (512 x 512) */
export const pizzaLid = () => paintTex("g03-pizza-lid", 512, 512, (g) => {
  g.fillStyle = "#c9a57a"; g.fillRect(0, 0, 512, 512);
  const r = B.rng(5);
  for (let k = 0; k < 90; k++) B.dab(g, r() * 512, r() * 512, 2 + r() * 4, 1 + r() * 2, "rgba(120,80,40,0.18)", k);
  B.outline(g, B.blob(256, 230, 120, 120, { seed: 3, wob: 0.02 }), { w: 8, seed: 4, color: "#b2342a" });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; B.stroke(g, [[256, 230], [256 + Math.cos(a) * 112, 230 + Math.sin(a) * 112]], { w: 4, seed: 10 + k, color: "#b2342a" }); }
  text(g, "HOT & FRESH", 256, 420, { size: 52, font: DISPLAY, color: "#b2342a", align: "center", rot: -0.03 });
});
/** cereal box front (2002 kitchen counter): "CRUNCH O's" invented, 256 x 384 */
export const cerealFront = () => paintTex("g03-cereal", 256, 384, (g) => {
  g.fillStyle = "#f2b632"; g.fillRect(0, 0, 256, 384);
  B.fill(g, B.wobble(rect(0, 0, 256, 96), 2, 3, true), "#d6402f");
  text(g, "CRUNCH", 128, 40, { size: 46, font: DISPLAY, color: "#fff3d6", ink: "#7a1f2a", lw: 3, align: "center" });
  text(g, "O's", 128, 82, { size: 34, font: DISPLAY, color: "#fff3d6", align: "center" });
  const bowl: Pt[] = [...B.arcPts(128, 250, 96, 70, 0, Math.PI, 30)];
  B.fill(g, bowl, "#3a7bd5"); B.outline(g, bowl, { w: 4, seed: 7, color: INK });
  for (let k = 0; k < 14; k++) { const r = B.rng(k + 20); B.outline(g, B.blob(50 + r() * 156, 238 + r() * 20, 13, 9, { seed: k }), { w: 6, seed: k + 40, color: "#e8a23a" }); }
});

// ---------------------------------------------------------------- 2017 wall art
/** living room print: big abstract brush shapes in terracotta / sage / sand on off-white (2017 boho), 600 x 800 */
export const abstractPrint = () => paintTex("g03-print-abstract", 600, 800, (g) => {
  g.fillStyle = "#f3eee4"; g.fillRect(0, 0, 600, 800);
  B.fill(g, B.blob(220, 300, 170, 150, { seed: 3, wob: 0.05 }), "#d08a62");
  B.fill(g, B.blob(400, 520, 150, 170, { seed: 4, wob: 0.06 }), "#a9b79a");
  B.fill(g, B.blob(260, 610, 90, 70, { seed: 5, wob: 0.07 }), "#e7cfa8");
  B.stroke(g, B.arcPts(300, 420, 210, 210, Math.PI * 1.05, Math.PI * 1.95, 40), { w: 9, seed: 6, color: "#3b332c", taper: [0.3, 0.4] });
  B.dab(g, 440, 210, 26, 26, "#3b332c", 7);
});
/** felt letter board (2017): black felt, white letters, oak frame drawn as part of the 3D frame */
export const letterBoard = (lines = ["HOME IS", "WHERE THE", "WIFI IS"]) => paintTex(`g03-letterboard-${lines.join("|")}`, 512, 384, (g) => {
  g.fillStyle = "#1f1e1d"; g.fillRect(0, 0, 512, 384);
  for (let y = 6; y < 384; y += 9) B.stroke(g, [[0, y], [512, y + 0.6]], { w: 1.4, seed: y, color: "rgba(255,255,255,0.06)" });
  lines.forEach((s, k) => text(g, s, 256, 110 + k * 82, { size: 62, font: DISPLAY, color: "#f4f1ea", align: "center" }));
});
/** teen posters (2017 bedroom, invented): pastel mountains + moon "DREAM", palm sunset "GOOD DAYS", 400 x 560 */
export const posterDream = () => paintTex("g03-poster-dream", 400, 560, (g) => {
  g.fillStyle = "#f6d9d4"; g.fillRect(0, 0, 400, 560);
  B.dab(g, 270, 160, 60, 60, "#fff3e2", 3);
  B.fill(g, B.wobble([[0, 420], [90, 260], [170, 360], [260, 220], [400, 400], [400, 560], [0, 560]], 2, 4, true), "#c9a6c6");
  B.fill(g, B.wobble([[0, 470], [120, 360], [220, 450], [330, 330], [400, 420], [400, 560], [0, 560]], 2, 5, true), "#8f7bb0");
  for (let k = 0; k < 18; k++) { const r = B.rng(k + 7); B.dab(g, r() * 400, r() * 200, 2, 2, "#ffffff", k); }
  text(g, "dream", 200, 515, { size: 64, font: HAND, color: "#fff8f2", align: "center" });
});
export const posterPalm = () => paintTex("g03-poster-palm", 400, 560, (g) => {
  g.fillStyle = "#ffb88a"; g.fillRect(0, 0, 400, 560);
  B.fill(g, B.wobble(rect(0, 0, 400, 120), 2, 2, true), "#ff9a8a");
  B.fill(g, B.wobble(rect(0, 120, 400, 140), 2, 3, true), "#ffc58f");
  B.dab(g, 200, 300, 90, 90, "#ffe08a", 4);
  B.fill(g, B.wobble(rect(0, 330, 400, 230), 2, 5, true), "#5fa8b8");
  B.stroke(g, [[110, 560], [128, 420], [150, 260]], { w: 12, seed: 6, color: "#2e2a3a", taper: [0.1, 0.5] });
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; B.stroke(g, [[150, 258], [150 + Math.cos(a) * 52, 258 + Math.sin(a) * 26 + 18], [150 + Math.cos(a) * 92, 262 + Math.sin(a) * 10 + 40]], { w: 9, seed: 7 + k, color: "#2e2a3a", taper: [0.2, 0.6] }); }
  text(g, "GOOD DAYS", 200, 500, { size: 46, font: DISPLAY, color: "#fff8f0", ink: "#2e2a3a", lw: 3, align: "center" });
});
/** polaroids on a string with clips: 3 tiny photo cards (520 x 260), transparent background */
export const photoString = () => paintTex("g03-photo-string", 520, 260, (g) => {
  g.clearRect(0, 0, 520, 260);
  const cols = ["#9ad1d4", "#f7b7a3", "#c8b6e2", "#ffe39f"];
  for (let k = 0; k < 4; k++) {
    const x = 70 + k * 125, y = 70 + Math.sin(k * 1.7) * 12;
    g.save(); g.translate(x, y); g.rotate((k - 1.5) * 0.08);
    panel(g, -46, 0, 92, 108, 2, "#fbfbf6", { ink: null, seed: 10 + k });
    B.fill(g, rect(-38, 8, 76, 72), cols[k]);
    if (k === 1) heart(g, 0, 44, 18, "#ff5fa2", 20);
    else { B.dab(g, -10, 54, 12, 18, "#c98e68", 21 + k); B.dab(g, 14, 56, 11, 17, "#8a5a3a", 25 + k); }
    B.fill(g, rect(-6, -10, 12, 18), "#d9c7a6");
    g.restore();
  }
});
