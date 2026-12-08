// Video 04 school: everything DRAWN (brush kit characters/brush.js, channel fonts), as cached canvas textures. All
// invented and generic, no brands: the six boards (1968 slate chalk, 1985 green chalk, 1999 / 2007 marker whiteboard,
// 2017 projected interactive board, 2026 smart display), alphabet strips, era posters, cork bulletin boards with kids'
// work, a pull-down map, a globe, the flag, the view out of the windows, vending fronts, the lunch menu board, milk
// carton labels, computer screens of each era, the phone-pouch caddy, hallway flyers + banner, worksheets.
import * as THREE from "three";
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, INK, Pt, rect, rrect, text, panel, sparkle, heart } from "../../../gen01/locations/genz/draw";

type G = CanvasRenderingContext2D;
const layer = (w: number, h: number, fn: (g: G) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")!); return c; };
/** chalk / marker grain: knock random specks out of a layer */
const grain = (g: G, w: number, h: number, n: number, seed: number, size = 2.2) => {
  const r = B.rng(seed); g.save(); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.6})`; const d = 0.6 + r() * size; g.fillRect(r() * w, r() * h, d, d); }
  g.restore();
};
const wline = (g: G, pts: Pt[], w: number, color: string, seed: number, taper: [number, number] = [0.15, 0.2]) => B.stroke(g, pts, { w, seed, color, taper });
/** hand-written line of text (channel hand font) with a tiny wobble of baseline per word */
const hand = (g: G, s: string, x: number, y: number, size: number, color: string, o: { font?: string; align?: CanvasTextAlign; rot?: number; alpha?: number } = {}) =>
  text(g, s, x, y, { size, font: o.font ?? HAND, color, align: o.align ?? "left", rot: o.rot ?? 0, alpha: o.alpha ?? 1 });

// ================================================================ boards (texture covers the writing surface)
export const BOARD_PX: [number, number] = [1600, 500];
/** 1968 black slate chalkboard: erased haze, the date, a cursive-ish greeting, spelling words, arithmetic, a little
 *  drawn apple */
export const board68 = () => paintTex("g04-board68", 1600, 500, (g) => {
  g.fillStyle = "#23272a"; g.fillRect(0, 0, 1600, 500);
  const r = B.rng(3);
  for (let i = 0; i < 26; i++) B.dab(g, r() * 1600, r() * 500, 80 + r() * 160, 20 + r() * 40, "rgba(220,226,230,0.05)", i, r() * 0.4 - 0.2, 0.2);
  const chalk = layer(1600, 500, (c) => {
    const W = "#f2f2ea";
    hand(c, "Monday, September 9, 1968", 1560, 46, 40, W, { align: "right" });
    hand(c, "Good morning, boys and girls!", 60, 70, 62, W, { rot: -0.01 });
    wline(c, [[60, 108], [790, 104]], 3, W, 4);
    hand(c, "Spelling:", 60, 170, 48, W);
    ["1. neighbor", "2. because", "3. arithmetic", "4. friend", "5. people"].forEach((s, i) => hand(c, s, 90, 228 + i * 52, 42, W));
    hand(c, "  24", 560, 200, 54, W); hand(c, "x  3", 560, 254, 54, W); wline(c, [[548, 286], [668, 284]], 4, W, 9); hand(c, "  72", 560, 324, 54, W);
    hand(c, "Arithmetic p. 41", 520, 410, 44, W);
    // apple doodle + "Mrs. Miller" + "4th grade"
    B.outline(c, B.blob(1340, 300, 70, 64, { seed: 12, wob: 0.07 }), { w: 4, seed: 13, color: W, k: 0.25 });
    wline(c, [[1340, 238], [1352, 200]], 4, W, 14); B.outline(c, B.blob(1376, 214, 22, 11, { seed: 15, wob: 0.1 }), { w: 3, seed: 16, color: W });
    hand(c, "Mrs. Miller", 1130, 140, 50, W); hand(c, "Room 4", 1150, 196, 40, W);
    hand(c, "Do NOT erase", 1180, 440, 34, "#ffe28a");
    grain(c, 1600, 500, 26000, 21);
  });
  g.globalAlpha = 0.9; g.drawImage(chalk, 0, 0); g.globalAlpha = 1;
});
/** 1985 green chalkboard: math, SPELLING TEST FRIDAY!, a coloured-chalk star, homework box */
export const board85 = () => paintTex("g04-board85", 1600, 500, (g) => {
  g.fillStyle = "#2f5446"; g.fillRect(0, 0, 1600, 500);
  const r = B.rng(5);
  for (let i = 0; i < 30; i++) B.dab(g, r() * 1600, r() * 500, 90 + r() * 180, 18 + r() * 40, "rgba(230,240,232,0.06)", i + 40, r() * 0.5 - 0.25, 0.2);
  const chalk = layer(1600, 500, (c) => {
    const W = "#eef4ee";
    hand(c, "SPELLING TEST FRIDAY!", 60, 70, 64, "#ffe9a0"); wline(c, [[56, 110], [700, 106]], 4, "#ffe9a0", 3);
    hand(c, "Homework:", 60, 180, 48, W); hand(c, "Math p. 88  #1-15", 90, 238, 44, W); hand(c, "Read ch. 6", 90, 292, 44, W);
    B.outline(c, rrect(44, 140, 520, 190, 14, 7, 1.2), { w: 3.5, seed: 8, color: W, k: 0.3 });
    hand(c, "348", 780, 180, 58, W); hand(c, "+ 275", 742, 240, 58, W); wline(c, [[736, 276], [912, 274]], 4, W, 11); hand(c, "623", 780, 318, 58, W);
    hand(c, "3/4 = 6/8", 1000, 200, 54, W); hand(c, "1/2 + 1/4 = ?", 1000, 270, 54, W);
    sparkle(c, 1480, 110, 46, "#ffb3d0", 19);
    hand(c, "Mr. Davis - Room 12", 1050, 430, 40, W); hand(c, "NO gum, please :)", 60, 440, 40, "#bfe4ff");
    grain(c, 1600, 500, 24000, 22);
  });
  g.globalAlpha = 0.92; g.drawImage(chalk, 0, 0); g.globalAlpha = 1;
});
/** dry-erase whiteboard (1999 / 2007): marker writing, ghost of old writing, magnets */
const whiteboard = (key: string, lines: { s: string; x: number; y: number; size: number; c: string }[], extra?: (g: G) => void) => paintTex(key, 1600, 500, (g) => {
  g.fillStyle = "#f6f7f4"; g.fillRect(0, 0, 1600, 500);
  const r = B.rng(key.length);
  const ghost = layer(1600, 500, (c) => { for (let i = 0; i < 12; i++) wline(c, [[r() * 1500, 60 + r() * 400], [r() * 1500 + 200, 60 + r() * 400]], 14, "rgba(120,140,170,0.07)", i); });
  g.drawImage(ghost, 0, 0);
  const ink = layer(1600, 500, (c) => { for (const l of lines) hand(c, l.s, l.x, l.y, l.size, l.c); extra?.(c); grain(c, 1600, 500, 6000, 31, 1.4); });
  g.drawImage(ink, 0, 0);
});
export const board99 = () => whiteboard("g04-board99", [
  { s: "Homework: Math p. 112  #1-20", x: 50, y: 64, size: 54, c: "#1f4fb0" },
  { s: "Book reports due FRIDAY!!", x: 50, y: 140, size: 54, c: "#c8302a" },
  { s: "Spelling: millennium, computer, science", x: 50, y: 216, size: 44, c: "#1d7a3e" },
  { s: "Days until summer: 24", x: 1040, y: 430, size: 46, c: "#7a2fa8" },
  { s: "Ms. Carter", x: 1250, y: 64, size: 46, c: "#1d1d22" },
], (c) => {
  // planet diagram: sun + 3 orbits
  B.fill(c, B.blob(260, 380, 56, 54, { seed: 3, wob: 0.05 }), "rgba(240,180,40,0.75)");
  for (let k = 1; k <= 3; k++) B.outline(c, B.arcPts(260, 380, 90 + k * 70, 34 + k * 20, 0, Math.PI * 2, 70), { w: 3, seed: 5 + k, color: "#1f4fb0", k: 0.15 });
  B.dab(c, 260 + 160, 380 - 8, 14, 14, "#1f4fb0", 9); B.dab(c, 260 - 300, 380, 1, 1, "#1f4fb0", 10); B.dab(c, 260 + 30, 380 + 74, 18, 18, "#c8302a", 11);
  for (const [x, col] of [[900, "#c8302a"], [960, "#1f4fb0"], [1500, "#1d7a3e"]] as [number, string][]) B.dab(c, x, 300, 18, 18, col, x);   // magnets
});
export const board07 = () => whiteboard("g04-board07", [
  { s: "Field trip forms due Wed!", x: 50, y: 70, size: 56, c: "#c8302a" },
  { s: "Vocab: enormous, glide, forbidden", x: 50, y: 150, size: 48, c: "#1f4fb0" },
  { s: "Science fair  ->  Room 21", x: 50, y: 226, size: 46, c: "#1d7a3e" },
  { s: "Mr. Reyes", x: 1260, y: 64, size: 46, c: "#1d1d22" },
]);
/** 2017 interactive whiteboard: the projected lesson (bright, slight keystone glow), toolbar on the left */
export const iwb17 = () => paintTex("g04-iwb17", 1600, 1000, (g) => {
  g.fillStyle = "#fbfcff"; g.fillRect(0, 0, 1600, 1000);
  B.fill(g, rect(0, 0, 110, 1000), "#e6ecf6");
  ["#3a7bd5", "#e0505a", "#2fa36b", "#f0b43a", "#7a5ad0"].forEach((c, i) => B.fill(g, rrect(26, 60 + i * 120, 58, 58, 12, i + 2, 0.6), c));
  text(g, "FRACTIONS!", 860, 120, { size: 110, font: DISPLAY, color: "#3a7bd5", align: "center" });
  const pie = (cx: number, cy: number, n: number, k: number, seed: number) => {
    B.fill(g, B.blob(cx, cy, 130, 128, { seed, wob: 0.02 }), "#f4efe2");
    for (let i = 0; i < k; i++) { const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2; B.fill(g, [[cx, cy], ...B.arcPts(cx, cy, 128, 126, a0, a1, 16)], ["#f0b43a", "#e0505a", "#2fa36b"][seed % 3]); }
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; B.stroke(g, [[cx, cy], [cx + Math.cos(a) * 128, cy + Math.sin(a) * 128]], { w: 4, seed: seed + i, color: INK }); }
    B.outline(g, B.blob(cx, cy, 130, 128, { seed, wob: 0.02 }), { w: 5, seed: seed + 9, color: INK, k: 0.2 });
  };
  pie(400, 470, 4, 3, 3); pie(860, 470, 8, 5, 4); pie(1320, 470, 2, 1, 5);
  text(g, "3/4", 400, 680, { size: 90, font: DISPLAY, color: INK, align: "center" });
  text(g, "5/8", 860, 680, { size: 90, font: DISPLAY, color: INK, align: "center" });
  text(g, "1/2", 1320, 680, { size: 90, font: DISPLAY, color: INK, align: "center" });
  text(g, "Which one is the biggest?", 860, 840, { size: 62, font: HAND, color: "#e0505a", align: "center" });
  B.stroke(g, [[620, 910], [1100, 900]], { w: 7, seed: 77, color: "#3a7bd5" });
});
/** 2026 smart display (dark UI): today's lesson card, a timer, a no-phones card */
export const smart26 = () => paintTex("g04-smart26", 1600, 900, (g) => {
  g.fillStyle = "#13202e"; g.fillRect(0, 0, 1600, 900);
  B.fill(g, rect(0, 0, 1600, 86), "#1c2d40");
  text(g, "Room 214  ·  Period 3", 40, 44, { size: 38, font: HAND, color: "#9fb6cc" });
  text(g, "10:42", 1560, 44, { size: 40, font: HAND, color: "#e6eef6", align: "right" });
  panel(g, 50, 130, 960, 520, 26, "#f4f1ea", { ink: null, seed: 3 });
  text(g, "Persuasive Essays", 90, 210, { size: 76, font: DISPLAY, color: "#1f3a5a" });
  ["1. Pick a side", "2. Three reasons", "3. Write it by HAND"].forEach((s, i) => text(g, s, 100, 320 + i * 96, { size: 60, font: HAND, color: "#2c3a48" }));
  B.stroke(g, [[460, 548], [800, 540]], { w: 6, seed: 9, color: "#e0505a" });
  panel(g, 1060, 130, 490, 250, 26, "#2b4a68", { ink: null, seed: 5 });
  text(g, "WORK TIME", 1305, 190, { size: 46, font: DISPLAY, color: "#9fd4ff", align: "center" });
  text(g, "12:00", 1305, 300, { size: 110, font: DISPLAY, color: "#ffffff", align: "center" });
  panel(g, 1060, 410, 490, 240, 26, "#3a2a34", { ink: null, seed: 6 });
  // a phone with a stroke through it (brush)
  const ph = rrect(1150, 450, 90, 160, 16, 7, 0.6); B.outline(g, ph, { w: 7, seed: 8, color: "#ffb3a8", k: 0.2 });
  B.stroke(g, [[1130, 620], [1260, 440]], { w: 9, seed: 10, color: "#ff6f61" });
  text(g, "PHONES", 1395, 500, { size: 46, font: DISPLAY, color: "#ffd2cc", align: "center" });
  text(g, "AWAY", 1395, 560, { size: 46, font: DISPLAY, color: "#ffd2cc", align: "center" });
  for (let i = 0; i < 6; i++) B.fill(g, rrect(60 + i * 250, 700, 220, 150, 18, 20 + i, 0.5), ["#2b4a68", "#2f5a4a", "#5a3a5a", "#5a4a2a", "#2a4a5a", "#4a2a3a"][i]);
  ["Essay draft", "Vocab quiz", "Lab notes", "Reading log", "Field trip", "Club news"].forEach((s, i) => text(g, s, 170 + i * 250, 775, { size: 34, font: HAND, color: "#e6eef6", align: "center" }));
});

// ================================================================ strips, posters, boards
/** the alphabet strip over the board: manuscript cards with ruled guide lines (1968 / 1985) */
export const alphaStrip = (era: "e68" | "e85") => paintTex(`g04-alpha-${era}`, 2600, 100, (g) => {
  g.clearRect(0, 0, 2600, 100);
  const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", cw = 100;
  for (let i = 0; i < 26; i++) {
    const x = i * cw, bg = era === "e68" ? "#f3ecd6" : ["#ffd84a", "#7fc8ff", "#ff9cb8", "#9be08a"][i % 4];
    B.fill(g, rrect(x + 3, 4, cw - 6, 92, 4, i + 3, 0.6), bg);
    g.fillStyle = "rgba(200,60,60,0.5)"; g.fillRect(x + 8, 74, cw - 16, 2); g.fillStyle = "rgba(60,90,200,0.35)"; g.fillRect(x + 8, 26, cw - 16, 1.5); g.fillRect(x + 8, 50, cw - 16, 1.5);
    text(g, `${L[i]}${L[i].toLowerCase()}`, x + cw / 2, 50, { size: 52, font: HAND, color: era === "e68" ? "#1f2a44" : INK, align: "center" });
  }
});

type Poster = (g: G, w: number, h: number) => void;
const POSTERS: Record<string, Poster> = {
  // 1968
  calendar68: (g, w, h) => {
    g.fillStyle = "#f6efdc"; g.fillRect(0, 0, w, h);
    B.fill(g, rect(0, 0, w, 120), "#b8362f"); text(g, "SEPTEMBER", w / 2, 64, { size: 66, font: DISPLAY, color: "#fff6e0", align: "center" });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { B.outline(g, rect(20 + c * 51, 140 + r * 74, 48, 70), { w: 1.6, seed: r * 7 + c, color: "#8a7a6a", k: 0.1 }); const d = r * 7 + c - 0; if (d > 0 && d <= 30) text(g, `${d}`, 26 + c * 51, 156 + r * 74, { size: 20, font: HAND, color: "#4a3a2a" }); }
    B.dab(g, 20 + 1 * 51 + 24, 140 + 1 * 74 + 40, 16, 15, "#d6402f", 9);
  },
  manners68: (g, w, h) => {
    g.fillStyle = "#e9f0dc"; g.fillRect(0, 0, w, h);
    text(g, "GOOD MANNERS", w / 2, 70, { size: 56, font: DISPLAY, color: "#2f5a3a", align: "center" });
    B.fill(g, B.blob(w / 2, 250, 110, 108, { seed: 4, wob: 0.05 }), "#f6c84a"); B.outline(g, B.blob(w / 2, 250, 110, 108, { seed: 4, wob: 0.05 }), { w: 5, seed: 5, color: INK, k: 0.3 });
    B.dab(g, w / 2 - 36, 226, 9, 13, INK, 6); B.dab(g, w / 2 + 36, 226, 9, 13, INK, 7); B.stroke(g, B.arcPts(w / 2, 262, 50, 36, 0.3, Math.PI - 0.3, 20), { w: 6, seed: 8, color: INK });
    ["Say please", "Say thank you", "Raise your hand", "Take turns"].forEach((s, i) => text(g, `• ${s}`, 50, 420 + i * 56, { size: 40, font: HAND, color: "#2c2a26" }));
  },
  safety68: (g, w, h) => {
    g.fillStyle = "#f4e49a"; g.fillRect(0, 0, w, h);
    text(g, "LOOK BOTH", w / 2, 70, { size: 58, font: DISPLAY, color: "#2a2620", align: "center" }); text(g, "WAYS!", w / 2, 136, { size: 58, font: DISPLAY, color: "#c8302a", align: "center" });
    B.fill(g, rect(0, 400, w, 140), "#6a6a6a"); for (let i = 0; i < 6; i++) B.fill(g, rect(20 + i * 70, 460, 40, 14), "#f4f0e0");
    B.dab(g, w / 2, 300, 34, 34, "#e9c09a", 3); B.fill(g, rrect(w / 2 - 40, 330, 80, 120, 20, 4, 1), "#3a6ab8"); B.outline(g, B.blob(w / 2, 300, 34, 34, { seed: 3 }), { w: 4, seed: 4, color: INK });
  },
  // 1985
  read85: (g, w, h) => {
    g.fillStyle = "#2a2f6e"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) B.dab(g, (i * 97) % w, (i * 53) % (h * 0.6), 3, 3, "#fff6c0", i);
    text(g, "READING", w / 2, 80, { size: 66, font: DISPLAY, color: "#ffd84a", align: "center", ink: "#1a1a40", lw: 6 });
    text(g, "takes you places!", w / 2, 150, { size: 42, font: HAND, color: "#ffffff", align: "center" });
    // rocket made of a book
    B.fill(g, B.wobble([[w / 2 - 70, 470], [w / 2, 230], [w / 2 + 70, 470]], 2, 3, true), "#ff5a5a"); B.outline(g, B.wobble([[w / 2 - 70, 470], [w / 2, 230], [w / 2 + 70, 470]], 2, 3, true), { w: 5, seed: 4, color: INK });
    B.fill(g, rrect(w / 2 - 80, 470, 160, 60, 6, 5, 1), "#7fc8ff"); B.outline(g, rrect(w / 2 - 80, 470, 160, 60, 6, 5, 1), { w: 4, seed: 6, color: INK });
    for (let i = 0; i < 3; i++) B.dab(g, w / 2 - 40 + i * 40, 560 + i * 8, 18, 30, ["#ffd84a", "#ff9c3a", "#ff5a5a"][i], 7 + i);
  },
  food85: (g, w, h) => {
    g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, w, h);
    text(g, "THE BASIC FOUR", w / 2, 60, { size: 46, font: DISPLAY, color: "#2f7a3a", align: "center" });
    const q = [["MILK", "#7fb8ff"], ["MEAT", "#e0705a"], ["FRUIT & VEG", "#7fd06a"], ["BREAD", "#e8b84a"]];
    q.forEach(([s, c], i) => { const x = (i % 2) * (w / 2) + 14, y = 100 + Math.floor(i / 2) * 250; B.fill(g, rrect(x, y, w / 2 - 28, 230, 16, i + 1, 1), c); text(g, s, x + (w / 2 - 28) / 2, y + 200, { size: 34, font: DISPLAY, color: "#ffffff", align: "center", ink: INK, lw: 4 }); B.dab(g, x + 90, y + 90, 46, 42, "#ffffff", i + 9); });
  },
  stars85: (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    text(g, "SUPER READERS", w / 2, 56, { size: 46, font: DISPLAY, color: "#7a3fb8", align: "center" });
    const names = ["Amy", "Josh", "Kim", "Matt", "Lisa", "Tony", "Beth", "Chris"];
    names.forEach((n, i) => { text(g, n, 20, 120 + i * 58, { size: 32, font: HAND, color: INK }); g.fillStyle = "#c9ccd8"; g.fillRect(120, 140 + i * 58, w - 140, 2); for (let k = 0; k < 2 + ((i * 3) % 5); k++) sparkle(g, 150 + k * 44, 118 + i * 58, 16, ["#ffd84a", "#ff6f9a", "#5ab0ff"][k % 3], i * 9 + k); });
  },
  computer85: (g, w, h) => {
    g.fillStyle = "#e8e2d2"; g.fillRect(0, 0, w, h);
    text(g, "COMPUTERS", w / 2, 64, { size: 54, font: DISPLAY, color: "#3a3a3a", align: "center" }); text(g, "are our friends", w / 2, 120, { size: 38, font: HAND, color: "#3a3a3a", align: "center" });
    B.fill(g, rrect(w / 2 - 110, 190, 220, 170, 10, 3, 1), "#d8ccb0"); B.fill(g, rrect(w / 2 - 86, 210, 172, 120, 6, 4, 0.6), "#1a2a1a");
    text(g, "HELLO!", w / 2, 270, { size: 36, font: HAND, color: "#7aff8a", align: "center" });
    B.fill(g, rrect(w / 2 - 140, 380, 280, 50, 8, 5, 1), "#d8ccb0"); for (let i = 0; i < 12; i++) B.fill(g, rect(w / 2 - 128 + i * 22, 392, 16, 12), "#bdb196");
    ["Clean hands", "No food", "Be gentle"].forEach((s, i) => text(g, `• ${s}`, 60, 490 + i * 46, { size: 34, font: HAND, color: INK }));
  },
  // 1999
  solar99: (g, w, h) => {
    g.fillStyle = "#101634"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) B.dab(g, (i * 131) % w, (i * 71) % h, 1.6, 1.6, "#ffffff", i);
    text(g, "OUR SOLAR SYSTEM", w / 2, 50, { size: 38, font: DISPLAY, color: "#ffd84a", align: "center" });
    B.fill(g, B.blob(-40, h / 2, 150, 200, { seed: 3 }), "#ffb83a");
    [["#b0a090", 10], ["#e8c080", 16], ["#5aa0e8", 17], ["#d0603a", 12], ["#d8a870", 40], ["#e8d090", 34], ["#9ad8e8", 24], ["#4a6ad8", 23]].forEach(([c, r], i) => B.dab(g, 140 + i * 36, 160 + ((i * 97) % 380), r as number, r as number, c as string, i + 5));
  },
  times99: (g, w, h) => {
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h);
    text(g, "TIMES TABLES", w / 2, 50, { size: 44, font: DISPLAY, color: "#d0453b", align: "center" });
    for (let r = 1; r <= 10; r++) for (let c = 1; c <= 6; c++) text(g, `${r * c}`, 30 + c * 56, 90 + r * 46, { size: 30, font: HAND, color: r === c ? "#d0453b" : "#2c3a5a", align: "center" });
  },
  sport99: (g, w, h) => {
    g.fillStyle = "#3a8ad8"; g.fillRect(0, 0, w, h);
    text(g, "NEVER", w / 2, 80, { size: 66, font: DISPLAY, color: "#ffffff", align: "center", ink: "#1a3a6a", lw: 6 }); text(g, "GIVE UP!", w / 2, 160, { size: 66, font: DISPLAY, color: "#ffd84a", align: "center", ink: "#1a3a6a", lw: 6 });
    B.fill(g, B.blob(w / 2, 380, 110, 110, { seed: 4 }), "#f08a3a"); B.outline(g, B.blob(w / 2, 380, 110, 110, { seed: 4 }), { w: 5, seed: 5, color: INK });
    B.stroke(g, [[w / 2 - 108, 380], [w / 2 + 108, 380]], { w: 4, seed: 6, color: INK }); B.stroke(g, [[w / 2, 272], [w / 2, 488]], { w: 4, seed: 7, color: INK });
  },
  // 2007 (hall) / 2017
  spirit07: (g, w, h) => {
    g.fillStyle = "#7a1f2a"; g.fillRect(0, 0, w, h);
    text(g, "SPIRIT", w / 2, 90, { size: 76, font: DISPLAY, color: "#ffd84a", align: "center", ink: "#2a0a10", lw: 7 }); text(g, "WEEK!", w / 2, 180, { size: 76, font: DISPLAY, color: "#ffffff", align: "center", ink: "#2a0a10", lw: 7 });
    ["MON  pajama day", "TUE  crazy hair", "WED  twin day", "THU  80s day", "FRI  school colors"].forEach((s, i) => text(g, s, 40, 280 + i * 60, { size: 36, font: HAND, color: "#ffeecc" }));
  },
  talent07: (g, w, h) => {
    g.fillStyle = "#1a1a2a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) B.stroke(g, [[w / 2, -20], [i * (w / 8), h * 0.6]], { w: 30, seed: i, color: "rgba(255,240,160,0.12)" });
    text(g, "TALENT", w / 2, 300, { size: 80, font: DISPLAY, color: "#ff5fa8", align: "center", ink: "#ffffff", lw: 4 }); text(g, "SHOW", w / 2, 390, { size: 80, font: DISPLAY, color: "#5ad8ff", align: "center", ink: "#ffffff", lw: 4 });
    text(g, "sign up in the office", w / 2, 500, { size: 36, font: HAND, color: "#ffffff", align: "center" });
  },
  vote07: (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    text(g, "VOTE", w / 2, 90, { size: 90, font: DISPLAY, color: "#2f5fd0", align: "center" }); text(g, "JESS", w / 2, 200, { size: 90, font: DISPLAY, color: "#d0453b", align: "center" });
    text(g, "for class president!", w / 2, 280, { size: 40, font: HAND, color: INK, align: "center" });
    B.fill(g, B.blob(w / 2, 430, 80, 80, { seed: 9 }), "#e9c09a"); B.outline(g, B.blob(w / 2, 430, 80, 80, { seed: 9 }), { w: 4, seed: 10, color: INK }); B.stroke(g, B.arcPts(w / 2, 446, 36, 24, 0.3, Math.PI - 0.3, 16), { w: 5, seed: 11, color: INK });
    for (const s of [-1, 1]) B.dab(g, w / 2 + s * 26, 416, 7, 9, INK, 12 + s);
  },
  mindset17: (g, w, h) => {
    g.fillStyle = "#fdf3e7"; g.fillRect(0, 0, w, h);
    text(g, "I can't do it...", w / 2, 120, { size: 52, font: HAND, color: "#6a6a6a", align: "center" });
    text(g, "YET!", w / 2, 250, { size: 130, font: DISPLAY, color: "#ff7a5a", align: "center" });
    for (let i = 0; i < 5; i++) heart(g, 70 + i * 66, 420, 20, ["#ff7a9a", "#ffb84a", "#5ac8a8", "#7a9aff", "#c87aff"][i], i + 3);
    text(g, "growth mindset", w / 2, 520, { size: 40, font: HAND, color: "#3a8a7a", align: "center" });
  },
  kind17: (g, w, h) => {
    g.fillStyle = "#5ac8b8"; g.fillRect(0, 0, w, h);
    text(g, "BE", w / 2, 160, { size: 110, font: DISPLAY, color: "#ffffff", align: "center" }); text(g, "KIND", w / 2, 300, { size: 130, font: DISPLAY, color: "#fff2a0", align: "center" });
    heart(g, w / 2, 470, 60, "#ff6f8a", 4);
  },
  // 2026
  phonefree26: (g, w, h) => {
    g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, w, h);
    text(g, "PHONE-FREE", w / 2, 80, { size: 54, font: DISPLAY, color: "#1f3a5a", align: "center" }); text(g, "SCHOOL", w / 2, 150, { size: 54, font: DISPLAY, color: "#1f3a5a", align: "center" });
    const ph = rrect(w / 2 - 60, 220, 120, 220, 22, 7, 0.6); B.outline(g, ph, { w: 8, seed: 8, color: "#1f3a5a", k: 0.2 });
    B.stroke(g, [[w / 2 - 110, 470], [w / 2 + 110, 190]], { w: 12, seed: 10, color: "#e0505a" });
    text(g, "bell to bell", w / 2, 530, { size: 42, font: HAND, color: "#3a4a5a", align: "center" });
  },
  think26: (g, w, h) => {
    g.fillStyle = "#24364a"; g.fillRect(0, 0, w, h);
    text(g, "THINK", w / 2, 110, { size: 80, font: DISPLAY, color: "#ffd84a", align: "center" });
    text(g, "before you", w / 2, 190, { size: 44, font: HAND, color: "#e6eef6", align: "center" }); text(g, "POST", w / 2, 270, { size: 80, font: DISPLAY, color: "#5ad8ff", align: "center" });
    ["True?", "Helpful?", "Kind?"].forEach((s, i) => text(g, `- ${s}`, 80, 370 + i * 60, { size: 40, font: HAND, color: "#e6eef6" }));
  },
  ai26: (g, w, h) => {
    g.fillStyle = "#e9f2ee"; g.fillRect(0, 0, w, h);
    text(g, "YOUR WORDS.", w / 2, 90, { size: 52, font: DISPLAY, color: "#2a5a4a", align: "center" }); text(g, "YOUR BRAIN.", w / 2, 160, { size: 52, font: DISPLAY, color: "#2a5a4a", align: "center" });
    B.fill(g, B.blob(w / 2, 340, 110, 90, { seed: 4, wob: 0.12 }), "#f2a7b8"); B.outline(g, B.blob(w / 2, 340, 110, 90, { seed: 4, wob: 0.12 }), { w: 5, seed: 5, color: INK });
    for (let i = 0; i < 4; i++) B.stroke(g, B.arcPts(w / 2 - 50 + i * 34, 330, 20, 30, 0, Math.PI * 1.4, 12), { w: 3.5, seed: 6 + i, color: INK });
    text(g, "write it yourself", w / 2, 500, { size: 40, font: HAND, color: "#2a5a4a", align: "center" });
  },
};
export type PosterId = keyof typeof POSTERS;
export const poster = (id: PosterId) => paintTex(`g04-poster-${id}`, 400, 560, (g) => {
  POSTERS[id](g, 400, 560);
  B.outline(g, rect(3, 3, 394, 554), { w: 3, seed: 2, color: "rgba(0,0,0,0.25)", k: 0.1 });
});

/** cork bulletin board (w x h m) with a scalloped border and pinned kids' work of the era */
export const corkBoard = (era: "e68" | "e85" | "e99" | "e07" | "e17" | "e26", wM: number, hM: number) => paintTex(`g04-cork-${era}-${wM}x${hM}`, Math.round(wM * 400), Math.round(hM * 400), (g) => {
  const w = Math.round(wM * 400), h = Math.round(hM * 400), r = B.rng(era.length * 7 + wM * 13);
  g.fillStyle = "#b8865a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 140; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,56,30,0.35)" : "rgba(230,190,140,0.35)"; g.fillRect(r() * w, r() * h, 1.5 + r() * 2, 1.5 + r() * 2); }
  const bg = { e68: "#3a6ab8", e85: "#e0505a", e99: "#2fa36b", e07: "#7a1f2a", e17: "#f0b43a", e26: "#5a8a9a" }[era];
  B.fill(g, rect(0, 0, w, h * 0.18), bg);
  const title = { e68: "OUR BEST WORK", e85: "STAR STUDENTS", e99: "WHAT WE LEARNED", e07: "CLUB NEWS", e17: "WE ARE AWESOME", e26: "OUR ESSAYS" }[era];
  text(g, title, w / 2, h * 0.09, { size: h * 0.1, font: DISPLAY, color: "#ffffff", align: "center", ink: INK, lw: 4 });
  // scalloped border
  const sc = { e68: "#e0c070", e85: "#ffd84a", e99: "#7a5ad0", e07: "#ffd84a", e17: "#5ac8b8", e26: "#e6e0d4" }[era];
  for (let x = 0; x < w; x += 36) { B.dab(g, x + 18, h - 6, 20, 14, sc, x); B.dab(g, x + 18, 6, 20, 14, sc, x + 1); }
  for (let y = 0; y < h; y += 36) { B.dab(g, 6, y + 18, 14, 20, sc, y + 2); B.dab(g, w - 6, y + 18, 14, 20, sc, y + 3); }
  // pinned papers: worksheets, drawings, a gold star
  const n = Math.max(3, Math.floor(wM * 3.2));
  for (let i = 0; i < n; i++) {
    const pw = 90 + r() * 40, ph = 120 + r() * 30, x = 30 + (i + 0.5) * ((w - 60) / n) - pw / 2 + (r() - 0.5) * 20, y = h * 0.24 + r() * (h * 0.7 - ph);
    g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate((r() - 0.5) * 0.12);
    const paper = era === "e68" ? "#f4ecd4" : ["#ffffff", "#fff6c8", "#e8f4ff", "#ffe8f0"][i % 4];
    B.fill(g, rrect(-pw / 2, -ph / 2, pw, ph, 3, i + 4, 0.5), paper);
    const kind = (i + era.length) % 3;
    if (kind === 0) { for (let k = 0; k < 6; k++) B.stroke(g, [[-pw / 2 + 10, -ph / 2 + 20 + k * 16], [pw / 2 - 12 - r() * 20, -ph / 2 + 20 + k * 16]], { w: 2, seed: i * 9 + k, color: "#5a6a8a" }); text(g, "A+", pw / 2 - 22, ph / 2 - 20, { size: 24, font: HAND, color: "#d0453b", align: "center" }); }
    else if (kind === 1) { B.dab(g, 0, -10, pw * 0.25, pw * 0.25, ["#ffcf3a", "#ff7a5a", "#7ac8ff"][i % 3], i); B.fill(g, rect(-pw / 2 + 6, ph / 2 - 40, pw - 12, 30), "#7ad06a"); B.stroke(g, [[-20, 30], [-20, -2], [0, -18], [20, -2], [20, 30]], { w: 3, seed: i, color: "#c0392b" }); }
    else { B.dab(g, -pw * 0.15, -ph * 0.1, pw * 0.22, ph * 0.2, "#e9c09a", i + 2); B.stroke(g, [[-pw * 0.15, 0], [-pw * 0.15, ph * 0.3]], { w: 4, seed: i, color: "#3a6ab8" }); sparkle(g, pw * 0.25, -ph * 0.3, 14, "#ffd84a", i + 6); }
    B.dab(g, 0, -ph / 2 + 6, 5, 5, ["#d0453b", "#3a6ab8", "#2fa36b", "#f0b43a"][i % 4], i + 8);   // push pin
    g.restore();
  }
});

/** pull-down world map (invented-blobby continents on ocean blue, grid lines) */
export const worldMap = () => paintTex("g04-map", 1024, 640, (g) => {
  g.fillStyle = "#b9d8e4"; g.fillRect(0, 0, 1024, 640);
  for (let i = 1; i < 8; i++) { g.fillStyle = "rgba(60,90,120,0.18)"; g.fillRect(i * 128, 0, 1.5, 640); }
  for (let i = 1; i < 5; i++) { g.fillStyle = "rgba(60,90,120,0.18)"; g.fillRect(0, i * 128, 1024, 1.5); }
  const land: [number, number, number, number, string][] = [[220, 200, 130, 110, "#e8c87a"], [270, 420, 70, 120, "#a8d07a"], [520, 190, 90, 70, "#e8a8a0"], [540, 380, 80, 130, "#e8d070"], [740, 220, 170, 110, "#c0d890"], [840, 470, 70, 46, "#f0b87a"]];
  land.forEach(([x, y, a, b, c], i) => { const P = B.blob(x, y, a, b, { seed: 30 + i, wob: 0.22 }); B.fill(g, P, c); B.outline(g, P, { w: 2.5, seed: 40 + i, color: "#6a5a4a", k: 0.2 }); });
  B.fill(g, rect(0, 0, 1024, 40), "#2a3a5a"); text(g, "THE WORLD", 512, 22, { size: 30, font: DISPLAY, color: "#f4ecd4", align: "center" });
});
/** a globe's equirect texture (same invented continents) */
export const globeTex = () => paintTex("g04-globe", 1024, 512, (g) => {
  g.fillStyle = "#9ec8e0"; g.fillRect(0, 0, 1024, 512);
  const land: [number, number, number, number, string][] = [[200, 170, 120, 100, "#e8c87a"], [250, 360, 60, 100, "#a8d07a"], [520, 160, 90, 60, "#e8a8a0"], [540, 320, 80, 110, "#e8d070"], [760, 180, 170, 90, "#c0d890"], [860, 380, 70, 40, "#f0b87a"]];
  land.forEach(([x, y, a, b, c], i) => { const P = B.blob(x, y, a, b, { seed: 30 + i, wob: 0.22 }); B.fill(g, P, c); B.outline(g, P, { w: 2.5, seed: 40 + i, color: "#6a5a4a", k: 0.2 }); });
  for (let i = 1; i < 6; i++) { g.fillStyle = "rgba(60,80,110,0.25)"; g.fillRect(0, i * 85, 1024, 1.5); }
});
/** the flag (brush stripes, a canton of white dabs) */
export const flagTex = () => paintTex("g04-flag", 600, 316, (g) => {
  for (let i = 0; i < 13; i++) B.fill(g, B.wobble(rect(0, i * 24.3, 600, 24.6), 0.6, i + 1, true), i % 2 ? "#f4f0e6" : "#b8323a");
  B.fill(g, rect(0, 0, 250, 170), "#2a3a7a");
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) B.dab(g, 20 + c * 42 + (r % 2 ? 21 : 0), 12 + r * 18, 4, 4, "#f4f0e6", r * 9 + c);
});

/** the view out of the school windows: bright sky, a tree line, a lawn, the bus loop / a far building (soft, it is
 *  overexposed through the glass) */
export const windowView = (kind: "day" | "court") => paintTex(`g04-view-${kind}`, 1024, 768, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 768);
  sky.addColorStop(0, "#9cc8f0"); sky.addColorStop(0.6, "#d8ecfa"); sky.addColorStop(1, "#eef6fb");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 6; i++) B.dab(g, 100 + i * 180, 120 + (i % 3) * 40, 120, 30, "rgba(255,255,255,0.6)", i, 0, 0.2);
  if (kind === "court") { B.fill(g, rect(560, 330, 420, 200), "#b88a6a"); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) B.fill(g, rect(590 + c * 64, 360 + r * 52, 40, 30), "#dfe8ee"); }
  for (let i = 0; i < 18; i++) { const x = i * 62 - 20 + (i % 3) * 9, y = 470 - (i % 4) * 22; B.dab(g, x, y, 70 + (i % 3) * 20, 90 + (i % 4) * 16, ["#6f9a5a", "#5f8a4e", "#7fa868", "#58804a"][i % 4], i + 3); }
  B.fill(g, rect(0, 540, 1024, 228), "#8fb070");
  B.fill(g, B.wobble([[0, 640], [1024, 610], [1024, 690], [0, 720]], 2, 5, true), "#b8b4aa");   // the bus loop
  if (kind === "day") { B.fill(g, rrect(620, 590, 260, 70, 10, 6, 1), "#f0b83a"); for (let k = 0; k < 6; k++) B.fill(g, rect(640 + k * 38, 600, 26, 22), "#3a4a5a"); }
});

// ================================================================ screens
/** 1985 classroom computer: green text on black (an invented BASIC-ish prompt) */
export const screen85 = () => paintTex("g04-scr85", 320, 240, (g) => {
  g.fillStyle = "#0a120a"; g.fillRect(0, 0, 320, 240);
  ["MATH BLASTER... no.", "]RUN ADDITION", "", "7 + 5 = ?  12", "GOOD JOB, KIM!", "", "]_"].forEach((s, i) => text(g, s, 16, 24 + i * 30, { size: 24, font: HAND, color: "#7aff8a" }));
});
/** 1999 CRT: an invented edu game (teal desktop window, a cartoon frog jumping math answers) */
export const screen99 = (i: number) => paintTex(`g04-scr99-${i % 3}`, 320, 240, (g) => {
  g.fillStyle = "#2a8a8a"; g.fillRect(0, 0, 320, 240);
  panel(g, 14, 14, 292, 200, 4, "#f4f0e6", { ink: null, seed: i + 1 });
  B.fill(g, rect(14, 14, 292, 22), "#1f3a8a"); text(g, ["MATH FROG", "TYPE QUEST", "MAP RACE"][i % 3], 22, 25, { size: 16, font: DISPLAY, color: "#ffffff" });
  if (i % 3 === 0) { B.dab(g, 160, 150, 34, 26, "#5ac85a", 3); B.dab(g, 148, 132, 8, 8, "#ffffff", 4); B.dab(g, 172, 132, 8, 8, "#ffffff", 5); ["12", "15", "9"].forEach((s, k) => { B.dab(g, 70 + k * 90, 190, 30, 12, "#7a5a3a", k); text(g, s, 70 + k * 90, 190, { size: 18, font: HAND, color: "#ffffff", align: "center" }); }); text(g, "8 + 7 = ?", 160, 70, { size: 28, font: HAND, color: INK, align: "center" }); }
  else if (i % 3 === 1) { text(g, "the quick brown fox", 160, 90, { size: 24, font: HAND, color: INK, align: "center" }); text(g, "the quick br_", 160, 140, { size: 24, font: HAND, color: "#1f3a8a", align: "center" }); }
  else { for (let k = 0; k < 5; k++) B.dab(g, 60 + k * 50, 120 + (k % 2) * 30, 22, 18, ["#e8c87a", "#a8d07a", "#e8a8a0"][k % 3], k); }
  B.fill(g, rect(0, 220, 320, 20), "#c9c4b4"); B.fill(g, rect(4, 223, 50, 14), "#b8b2a2");
});
/** 2007 flat LCD: a blue desktop with a word processor window */
export const screen07 = () => paintTex("g04-scr07", 320, 240, (g) => {
  g.fillStyle = "#3a6ad0"; g.fillRect(0, 0, 320, 240);
  panel(g, 20, 20, 280, 190, 4, "#ffffff", { ink: null, seed: 3 }); B.fill(g, rect(20, 20, 280, 18), "#2a4aa0");
  for (let k = 0; k < 7; k++) B.stroke(g, [[34, 60 + k * 18], [260 - (k % 3) * 30, 60 + k * 18]], { w: 2.5, seed: k, color: "#5a6a8a" });
  B.fill(g, rect(0, 226, 320, 14), "#2a4a8a");
});
/** 2026 student laptop: a document app with a writing prompt (invented UI) */
export const laptop26 = (i: number) => paintTex(`g04-lap26-${i % 4}`, 400, 260, (g) => {
  g.fillStyle = ["#eef2f6", "#f6f2ea", "#eaf2ee", "#f2eef6"][i % 4]; g.fillRect(0, 0, 400, 260);
  B.fill(g, rect(0, 0, 400, 30), ["#3a6ad0", "#2a8a6a", "#7a5ad0", "#d0603a"][i % 4]);
  text(g, ["My essay", "Lab report", "Reading log", "Notes"][i % 4], 14, 15, { size: 18, font: HAND, color: "#ffffff" });
  for (let k = 0; k < 8; k++) B.stroke(g, [[24, 56 + k * 22], [370 - ((k * 37 + i * 19) % 90), 56 + k * 22]], { w: 3, seed: k + i * 9, color: "#7a8494" });
});
/** the overhead projector's transparency, as it lands on the pull-down screen */
export const projected99 = () => paintTex("g04-proj99", 600, 500, (g) => {
  g.fillStyle = "#fbfaf2"; g.fillRect(0, 0, 600, 500);
  text(g, "Today's Agenda", 300, 60, { size: 50, font: HAND, color: "#1f3a8a", align: "center" });
  ["1. Journal", "2. Fractions p. 112", "3. Science: magnets", "4. Library 1:15"].forEach((s, k) => text(g, s, 70, 140 + k * 70, { size: 42, font: HAND, color: k === 1 ? "#c8302a" : "#1d1d22" }));
  B.stroke(g, [[60, 420], [540, 412]], { w: 4, seed: 5, color: "#1d7a3e" });
});

// ================================================================ 2026 phone-pouch caddy, cafeteria, hall
/** hanging clear-pocket caddy: 5 x 6 numbered pockets (number labels brush-drawn), a header strip (texture for the
 *  pocket panel; phones are geometry) */
export const caddyTex = () => paintTex("g04-caddy", 500, 640, (g) => {
  g.fillStyle = "#3a4048"; g.fillRect(0, 0, 500, 640);
  B.fill(g, rect(0, 0, 500, 70), "#2a2f36"); text(g, "PHONES", 250, 36, { size: 44, font: DISPLAY, color: "#ffd84a", align: "center" });
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
    const x = 14 + c * 96, y = 84 + r * 92, n = r * 5 + c + 1;
    B.fill(g, rect(x, y, 86, 84), "rgba(210,226,236,0.55)");
    B.stroke(g, [[x + 2, y + 2], [x + 84, y + 2]], { w: 3, seed: n, color: "rgba(255,255,255,0.8)" });
    B.fill(g, rrect(x + 26, y + 60, 34, 20, 4, n, 0.4), "#f4f1ea"); text(g, `${n}`, x + 43, y + 70, { size: 18, font: HAND, color: INK, align: "center" });
  }
});
/** lunch menu board over the serving line */
export const menuBoard = () => paintTex("g04-menu", 1200, 380, (g) => {
  g.fillStyle = "#1f2a24"; g.fillRect(0, 0, 1200, 380);
  text(g, "TODAY'S LUNCH", 600, 60, { size: 64, font: DISPLAY, color: "#ffd84a", align: "center" });
  ["Chicken tacos", "Corn  ·  Black beans", "Apple slices  ·  Milk"].forEach((s, k) => text(g, s, 600, 150 + k * 70, { size: 54, font: HAND, color: "#f4f1ea", align: "center" }));
  B.stroke(g, [[220, 104], [980, 100]], { w: 4, seed: 4, color: "#7ad06a" });
});
/** vending machine front (lit window of snacks in coils, keypad, slot); i picks the snack palette */
export const vendingFront = (i: number) => paintTex(`g04-vend-${i}`, 512, 1024, (g) => {
  g.fillStyle = i ? "#c83a3a" : "#2a3a6a"; g.fillRect(0, 0, 512, 1024);
  B.fill(g, rect(30, 60, 340, 760), "#f4f8fb");
  const pal = i ? ["#3a8ad8", "#f0f0f0", "#e04a3a", "#7ad06a"] : ["#f0b43a", "#e04a3a", "#5a3a2a", "#3a8a4a", "#d8d0c0"];
  for (let r = 0; r < 6; r++) {
    B.fill(g, rect(30, 60 + r * 126 + 116, 340, 8), "#9aa4ae");
    for (let c = 0; c < 5; c++) for (let d = 0; d < 2; d++) { const x = 50 + c * 66 + d * 4, y = 80 + r * 126 + d * 4; B.fill(g, rrect(x, y, 52, i ? 96 : 84, i ? 14 : 6, r * 9 + c, 0.8), pal[(r * 3 + c) % pal.length]); if (!i) B.stroke(g, [[x + 8, y + 40], [x + 44, y + 38]], { w: 4, seed: r + c, color: "rgba(255,255,255,0.7)" }); }
    for (let c = 0; c < 5; c++) text(g, `${String.fromCharCode(65 + r)}${c + 1}`, 76 + c * 66, 60 + r * 126 + 110, { size: 14, font: HAND, color: "#2a2a2a", align: "center" });
  }
  B.fill(g, rect(390, 120, 100, 300), "#d8dee4"); for (let k = 0; k < 12; k++) B.fill(g, rrect(402 + (k % 3) * 30, 140 + Math.floor(k / 3) * 46, 22, 30, 4, k, 0.4), "#3a3f46");
  B.fill(g, rect(400, 460, 80, 20), "#1a1a1a"); B.fill(g, rect(60, 860, 280, 110), "#1a1a1e");
  text(g, i ? "COLD DRINKS" : "SNACKS", 200, 28, { size: 36, font: DISPLAY, color: "#ffffff", align: "center" });
});
/** milk carton side label (generic, no brand) */
export const milkLabel = (choc: boolean) => paintTex(`g04-milk-${choc}`, 256, 256, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  B.fill(g, rect(0, 150, 256, 106), choc ? "#7a4a2a" : "#3a7ad0");
  text(g, choc ? "CHOCOLATE" : "LOW FAT", 128, 70, { size: 34, font: DISPLAY, color: choc ? "#7a4a2a" : "#3a7ad0", align: "center" });
  text(g, "MILK", 128, 120, { size: 48, font: DISPLAY, color: choc ? "#7a4a2a" : "#3a7ad0", align: "center" });
  B.dab(g, 128, 200, 30, 20, "#ffffff", 4);
});
/** hallway banner over the lockers (invented mascot) */
export const hallBanner = () => paintTex("g04-banner", 1600, 300, (g) => {
  g.fillStyle = "#7a1f2a"; g.fillRect(0, 0, 1600, 300);
  text(g, "GO TIGERS!", 800, 150, { size: 170, font: DISPLAY, color: "#ffd84a", align: "center", ink: "#2a0a10", lw: 10 });
  for (let k = 0; k < 6; k++) B.dab(g, 120 + k * 270, 260, 40, 10, "#ffd84a", k);
});
export const exitSign = () => paintTex("g04-exit", 256, 128, (g) => {
  g.fillStyle = "#fbf6ee"; g.fillRect(0, 0, 256, 128);
  text(g, "EXIT", 128, 66, { size: 84, font: DISPLAY, color: "#e0302a", align: "center" });
});
/** a worksheet / notebook page on a desk (i varies the content) */
export const worksheet = (i: number, era: string) => paintTex(`g04-ws-${era}-${i % 4}`, 220, 286, (g) => {
  g.fillStyle = era === "e68" ? "#f2e8cc" : "#fbfbf6"; g.fillRect(0, 0, 220, 286);
  for (let k = 0; k < 11; k++) { g.fillStyle = "rgba(90,120,190,0.45)"; g.fillRect(0, 40 + k * 22, 220, 1.4); }
  g.fillStyle = "rgba(210,70,70,0.5)"; g.fillRect(30, 0, 1.4, 286);
  text(g, ["Name: ______", "Spelling", "Math", "My summer"][i % 4], 40, 20, { size: 18, font: HAND, color: "#2c3a5a" });
  for (let k = 0; k < 5 + (i % 4); k++) B.stroke(g, [[40, 36 + k * 22], [80 + ((k * 53 + i * 31) % 120), 36 + k * 22]], { w: 2, seed: k + i * 7, color: era === "e68" ? "#3a3a5a" : "#2a2a3a" });
});

/** stall-door doodles (pen + marker on the painted metal, half scrubbed off): initials, a heart, a little monster */
export const stallDoodles = () => paintTex("g04-stall", 512, 768, (g) => {
  g.clearRect(0, 0, 512, 768);
  hand(g, "J.T. + K.M.", 120, 160, 46, "rgba(40,40,80,0.75)", { rot: -0.08 });
  heart(g, 300, 230, 26, "rgba(200,40,60,0.7)", 3);
  hand(g, "CARDS 4 TRADE", 90, 380, 40, "rgba(20,20,20,0.7)", { rot: 0.05 });
  hand(g, "see Danny", 140, 430, 34, "rgba(20,20,20,0.6)", { rot: 0.04 });
  B.outline(g, B.blob(330, 560, 44, 40, { seed: 7, wob: 0.15 }), { w: 4, seed: 8, color: "rgba(30,90,40,0.7)", k: 0.3 });
  B.dab(g, 318, 552, 5, 6, "rgba(30,90,40,0.8)", 9); B.dab(g, 342, 552, 5, 6, "rgba(30,90,40,0.8)", 10);
  B.stroke(g, [[312, 576], [348, 574]], { w: 3, seed: 11, color: "rgba(30,90,40,0.7)" });
  grain(g, 512, 768, 5000, 12, 2);
});

/** the bathroom mirror, painted: a pale blue-grey glass with a soft smeared "reflection" of the opposite side (stall
 *  doors, the tile band, the lamp strip) and two faint wipe streaks; reads as a mirror without real reflections */
export const mirrorTex = () => paintTex("g04-mirror99", 1400, 300, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, "#dfe9ea"); gr.addColorStop(1, "#b9cacc");
  g.fillStyle = gr; g.fillRect(0, 0, 1400, 300);
  const r = B.rng(41);
  // the tile band + cap of the opposite wall (low), the stall doors (muted green-grey blocks with dark gaps)
  B.dab(g, 700, 262, 760, 26, "rgba(70,120,110,0.22)", 2, 0, 0.3);
  for (let i = 0; i < 5; i++) { const x = 760 + i * 120 + r() * 10; B.dab(g, x, 170, 50, 110, "rgba(120,150,140,0.28)", 10 + i, 0, 0.25); B.dab(g, x + 58, 170, 5, 112, "rgba(40,60,60,0.22)", 20 + i, 0, 0.2); }
  // urinal-wall end + a door frame (left), lamp strip glow (top)
  B.dab(g, 180, 160, 120, 120, "rgba(150,170,170,0.22)", 31, 0, 0.3);
  B.dab(g, 700, 14, 640, 10, "rgba(255,255,250,0.55)", 32, 0, 0.2);
  // two faint wipe streaks
  for (const [x, w] of [[420, 40], [500, 16], [1080, 34]] as [number, number][]) { g.save(); g.translate(x, 150); g.rotate(-0.5); B.dab(g, 0, 0, w, 210, "rgba(255,255,255,0.16)", x, 0, 0.3); g.restore(); }
  // water spots, a smudge
  for (let i = 0; i < 40; i++) B.dab(g, r() * 1400, 200 + r() * 95, 2 + r() * 3, 2 + r() * 3, "rgba(255,255,255,0.35)", 50 + i, 0, 0.2);
  B.dab(g, 980, 230, 60, 22, "rgba(120,130,130,0.12)", 99, 0.2, 0.4);
});
