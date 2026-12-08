// Video 05, 2006 school (agent C): everything DRAWN for the computer lab, the hall and the report, as cached canvas
// textures (brush kit characters/brush.js + channel fonts). All invented, no logos, no site names:
//   wikiScreen(state)  our own grey-white encyclopedia page in an unnamed browser (no globe, no name in the header);
//                      states: "page", "select" (select-all blue), then docScreen "paste" / "print" (a plain word
//                      processor with the pasted page: blue links + [1] marks), the print dialog "Page 1 of 14"
//   labScreen(i)       the other kids' CRTs: desktop, typing game, paint, search page, login, the same wiki page
//   reportTex(marked)  the printed report (b/w laser print of the page) + the red pen: "NOT A SOURCE!" and a circled F
//   rulesPoster, printLimit, timeLimit (15 MIN per student), signUpSheet (the aide's clipboard), labSign (hall flag
//   sign), waitSign (taped paper), safetyPoster, homeRowPoster, keysTex
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, INK, Pt, rect, rrect, text, panel } from "../../../gen01/locations/genz/draw";

type G = CanvasRenderingContext2D;
const LINK = "#2a5db0", SEL = "#3166c8", RED = "#d3262b";

// ---------------------------------------------------------------- shared bits
/** a line of "text" as a brush stroke with blue link spans; returns nothing (white = selected) */
function textLine(g: G, x: number, y: number, len: number, seed: number, o: { w?: number; col?: string; link?: string; sel?: boolean; links?: boolean; under?: boolean } = {}) {
  const w = o.w ?? 2.2, col = o.sel ? "#ffffff" : o.col ?? "#2a2a2e", lk = o.sel ? "#e8f0ff" : o.link ?? LINK;
  // words: short strokes with gaps, a couple of them links
  let cx = x, k = 0;
  while (cx < x + len - 6) {
    const wl = Math.min(x + len - cx, 10 + ((seed * 13 + k * 29) % 34));
    const isLink = (o.links ?? true) && (seed * 7 + k * 5) % 9 === 0;
    B.stroke(g, [[cx, y], [cx + wl, y + 0.3]], { w, seed: seed * 31 + k, color: isLink ? lk : col, taper: [0.12, 0.12] });
    if (isLink && o.under) B.stroke(g, [[cx, y + w + 1.6], [cx + wl, y + w + 1.8]], { w: 1, seed: seed * 17 + k, color: lk, taper: [0.05, 0.05] });
    cx += wl + 5 + ((seed + k) % 3);
    k++;
  }
}
/** a tiny superscript footnote mark [n] */
const footnote = (g: G, x: number, y: number, n: number, sel = false, size = 10) => text(g, `[${n}]`, x, y - 4, { size, font: HAND, color: sel ? "#ffffff" : LINK });
/** the drawn sun + planets picture of the page (also printed in grey on the report) */
function planetsPic(g: G, x: number, y: number, w: number, h: number, grey = false, seed = 3) {
  const c = (col: string, gr: string) => (grey ? gr : col);
  B.fill(g, rect(x, y, w, h), c("#0d1330", "#3a3a3a"));
  for (let i = 0; i < 26; i++) B.dab(g, x + ((i * 97 + seed * 11) % w), y + ((i * 53) % h), 1.1, 1.1, c("#ffffff", "#d8d8d8"), i);
  B.fill(g, B.blob(x + w * 0.06, y + h / 2, w * 0.22, h * 0.48, { seed }), c("#ffb83a", "#bdbdbd"));
  const P: [string, string, number][] = [["#b0a090", "#9a9a9a", 0.035], ["#e8c080", "#c4c4c4", 0.05], ["#5aa0e8", "#8a8a8a", 0.052], ["#d0603a", "#7a7a7a", 0.04], ["#d8a870", "#aaaaaa", 0.11], ["#e8d090", "#c8c8c8", 0.09]];
  P.forEach(([col, gr, r], i) => B.dab(g, x + w * (0.33 + i * 0.12), y + h * (0.5 + ((i % 2) ? 0.12 : -0.1)), w * r, w * r, c(col, gr), seed + i + 5));
  B.stroke(g, B.arcPts(x + w * (0.33 + 4 * 0.12), y + h * 0.5, w * 0.17, w * 0.04, 0.2, Math.PI * 2 - 0.2, 24), { w: 1.4, seed: seed + 20, color: c("#e8d8b0", "#e0e0e0") });
}
/** the mouse arrow (white with an ink rim) */
function arrow(g: G, x: number, y: number, s = 1) {
  const P: Pt[] = [[0, 0], [0, 17], [4.5, 13], [7.5, 20], [10, 19], [7, 12], [12.5, 12]].map(([a, b]) => [x + a * s, y + b * s] as Pt);
  B.fill(g, P, "#ffffff"); B.outline(g, P, { w: 1.4 * s, seed: 4, color: "#111", k: 0.1 });
}
/** browser window chrome (no name anywhere): grey frame, round back / forward buttons, an empty address field */
function browserChrome(g: G, W: number, H: number, s: number) {
  g.fillStyle = "#3a6ea5"; g.fillRect(0, 0, W, H);                        // desktop behind
  B.fill(g, rect(0, 0, W, 22 * s), "#cfcac0");
  for (let i = 0; i < 3; i++) B.fill(g, rrect(W - (16 + i * 18) * s, 5 * s, 13 * s, 12 * s, 2 * s, i + 1, 0.4), i === 0 ? "#c8503a" : "#e4e0d8");
  B.fill(g, rect(0, 22 * s, W, 26 * s), "#e6e2da");
  for (let i = 0; i < 2; i++) { B.dab(g, (16 + i * 26) * s, 35 * s, 9 * s, 9 * s, "#5a8a3a", 7 + i); B.stroke(g, i ? [[(12 + i * 26) * s, 35 * s], [(20 + i * 26) * s, 35 * s]] : [[20 * s, 35 * s], [12 * s, 35 * s]], { w: 2 * s, seed: 9 + i, color: "#ffffff" }); }
  B.fill(g, rrect(70 * s, 27 * s, W - 90 * s, 16 * s, 3 * s, 3, 0.3), "#ffffff");
  B.stroke(g, [[78 * s, 35 * s], [190 * s, 35 * s]], { w: 1.8 * s, seed: 11, color: "#9a9a9a" });
  B.fill(g, rect(0, H - 14 * s, W, 14 * s), "#d4d0c8");                    // a plain grey task strip
}

// ================================================================ the encyclopedia page (hero screen, 640 x 480)
export type WikiState = "page" | "select";
/** the grey-white encyclopedia article "Solar System" (our own design: no logo, no site name); `select` = select all */
export const wikiScreen = (state: WikiState, cursor = 0) => paintTex(`g05c-wiki-${state}-${cursor}`, 640, 480, (g) => wikiPage(g, 640, 480, state === "select", cursor));
function wikiPage(g: G, W: number, H: number, sel: boolean, cursor: number) {
  const s = W / 640;
  browserChrome(g, W, H, s);
  const top = 48 * s, bot = H - 14 * s;
  B.fill(g, rect(0, top, W, bot - top), "#ffffff");
  // left column: an empty grey corner (no logo) + navigation links
  B.fill(g, rect(0, top, 112 * s, bot - top), sel ? SEL : "#f6f6f6");
  B.fill(g, rrect(22 * s, top + 12 * s, 66 * s, 54 * s, 6 * s, 2, 0.4), sel ? "#5a86d8" : "#ebebeb");
  for (let i = 0; i < 9; i++) textLine(g, 12 * s, top + (86 + i * 17) * s, (50 + ((i * 23) % 40)) * s, 40 + i, { w: 1.8 * s, col: LINK, sel, links: false });
  // tabs + title
  const x0 = 124 * s;
  for (let i = 0; i < 3; i++) B.fill(g, rrect(x0 + i * 62 * s, top + 6 * s, 56 * s, 16 * s, 3 * s, i + 4, 0.3), sel ? "#5a86d8" : i ? "#f2f4f8" : "#ffffff");
  B.stroke(g, [[x0, top + 22 * s], [W - 8 * s, top + 22 * s]], { w: 1.2 * s, seed: 5, color: "#a2a9b1" });
  if (sel) B.fill(g, rect(x0 - 4 * s, top + 26 * s, W - x0 - 4 * s, bot - top - 26 * s), SEL);
  text(g, "Solar System", x0, top + 50 * s, { size: 36 * s, font: HAND, color: sel ? "#ffffff" : "#111111" });
  B.stroke(g, [[x0, top + 72 * s], [W - 10 * s, top + 72 * s]], { w: 1.3 * s, seed: 6, color: sel ? "#a8c4f0" : "#a2a9b1" });
  // infobox with the picture
  const bx = 468 * s, by = top + 84 * s, bw = 158 * s, bh = 170 * s;
  B.fill(g, rect(bx, by, bw, bh), sel ? "#4a7ad8" : "#f8f9fa"); B.outline(g, rect(bx, by, bw, bh), { w: 1.2 * s, seed: 7, color: sel ? "#a8c4f0" : "#a2a9b1", k: 0.05 });
  planetsPic(g, bx + 8 * s, by + 8 * s, bw - 16 * s, 82 * s, false, 3);
  for (let i = 0; i < 5; i++) textLine(g, bx + 8 * s, by + (104 + i * 14) * s, (bw - 24) * (0.6 + 0.4 * ((i * 7) % 3) / 2), 60 + i, { w: 1.6 * s, sel });
  // body: paragraphs with links + footnote marks, a section heading, the references at the bottom
  let y = top + 92 * s, k = 0;
  const para = (n: number, wide: number) => { for (let i = 0; i < n; i++, k++) { const len = (i === n - 1 ? 0.55 : 1) * wide; textLine(g, x0, y, len, 80 + k, { sel }); if ((k * 5) % 7 === 2) footnote(g, x0 + len + 3 * s, y, 1 + (k % 9), sel); y += 15 * s; } y += 8 * s; };
  para(5, 330 * s); para(4, 330 * s);
  text(g, "Planets", x0, y + 6 * s, { size: 22 * s, font: HAND, color: sel ? "#ffffff" : "#111111" }); B.stroke(g, [[x0, y + 18 * s], [bx - 12 * s, y + 18 * s]], { w: 1.1 * s, seed: 8, color: sel ? "#a8c4f0" : "#a2a9b1" }); y += 30 * s;
  para(4, 470 * s);
  text(g, "References", x0, y + 6 * s, { size: 20 * s, font: HAND, color: sel ? "#ffffff" : "#111111" }); y += 24 * s;
  for (let i = 0; i < 4 && y < bot - 8 * s; i++) { text(g, `${i + 1}. ^`, x0, y, { size: 11 * s, font: HAND, color: sel ? "#ffffff" : LINK }); textLine(g, x0 + 30 * s, y, (260 + ((i * 41) % 150)) * s, 120 + i, { w: 1.6 * s, sel }); y += 14 * s; }
  // scrollbar
  B.fill(g, rect(W - 9 * s, top, 9 * s, bot - top), "#e8e6e0"); B.fill(g, rect(W - 8 * s, top + 4 * s, 7 * s, 90 * s), "#c0bcb4");
  if (cursor === 1) arrow(g, 300 * s, 210 * s, 1.3 * s);
  if (cursor === 2) arrow(g, 520 * s, 380 * s, 1.3 * s);
}

// ================================================================ the word processor (hero screen)
export type DocState = "paste" | "print";
/** a plain word processor (no name) with the whole page pasted in: blue underlined links, [1] marks, the picture;
 *  `print` adds the print dialog "Page 1 of 14" */
export const docScreen = (state: DocState, prog = 0) => paintTex(`g05c-doc-${state}-${prog}`, 640, 480, (g) => {
  const W = 640, H = 480;
  g.fillStyle = "#3a6ea5"; g.fillRect(0, 0, W, H);
  B.fill(g, rect(0, 0, W, 22), "#5b7fbe");
  text(g, "My Report", 10, 11, { size: 15, font: HAND, color: "#ffffff" });
  for (let i = 0; i < 3; i++) B.fill(g, rrect(W - (16 + i * 18), 5, 13, 12, 2, i + 1, 0.4), i === 0 ? "#c8503a" : "#e4e0d8");
  B.fill(g, rect(0, 22, W, 40), "#ece9e2");
  for (let i = 0; i < 6; i++) B.stroke(g, [[10 + i * 40, 31], [34 + i * 40, 31]], { w: 1.6, seed: i, color: "#6a6a6a" });
  ["B", "I", "U"].forEach((c, i) => { B.fill(g, rrect(10 + i * 24, 40, 20, 18, 3, i + 2, 0.3), "#f8f6f2"); text(g, c, 20 + i * 24, 49, { size: 14, font: DISPLAY, color: "#333" }); });
  B.fill(g, rrect(90, 40, 110, 18, 3, 9, 0.3), "#ffffff"); B.stroke(g, [[96, 49], [150, 49]], { w: 1.6, seed: 12, color: "#888" });
  B.fill(g, rect(0, 62, W, H - 76), "#8e8e8e");
  // the page
  const px = 110, pw = 420;
  B.fill(g, rect(px, 72, pw, H - 86), "#ffffff");
  const x0 = px + 40;
  text(g, "Solar System", x0, 108, { size: 30, font: HAND, color: "#111111" });
  B.stroke(g, [[x0, 126], [px + pw - 40, 126]], { w: 1.2, seed: 6, color: "#a2a9b1" });
  // the pasted picture box at the right (with its grey frame)
  B.fill(g, rect(px + pw - 150, 136, 110, 110), "#f8f9fa"); B.outline(g, rect(px + pw - 150, 136, 110, 110), { w: 1, seed: 7, color: "#a2a9b1", k: 0.05 });
  planetsPic(g, px + pw - 144, 142, 98, 56, false, 3);
  for (let i = 0; i < 3; i++) textLine(g, px + pw - 144, 214 + i * 12, 80, 60 + i, { w: 1.4 });
  let y = 142, k = 0;
  for (let i = 0; i < 18 && y < H - 30; i++, k++) {
    const wide = y < 250 ? pw - 200 : pw - 80, len = (i % 5 === 4 ? 0.5 : 1) * wide;
    textLine(g, x0, y, len, 80 + k, { under: true, w: 2 });
    if ((k * 5) % 7 === 2) footnote(g, x0 + len + 3, y, 1 + (k % 9));
    y += (i % 5 === 4) ? 22 : 14;
  }
  B.fill(g, rect(0, H - 14, W, 14), "#d4d0c8");
  if (state === "print") {
    const dx = 190, dy = 170, dw = 260, dh = 118;
    B.fill(g, rect(dx + 6, dy + 6, dw, dh), "rgba(0,0,0,0.25)");
    B.fill(g, rect(dx, dy, dw, dh), "#ece9e2"); B.fill(g, rect(dx, dy, dw, 22), "#5b7fbe");
    text(g, "Print", dx + 10, dy + 11, { size: 15, font: HAND, color: "#ffffff" });
    // a little printer with a sheet
    B.fill(g, rrect(dx + 18, dy + 44, 44, 26, 4, 3, 0.5), "#c8c4bc"); B.fill(g, rect(dx + 26, dy + 36, 28, 12), "#ffffff");
    text(g, "Printing...", dx + 78, dy + 46, { size: 22, font: HAND, color: "#222" });
    text(g, "Page 1 of 14", dx + 78, dy + 70, { size: 18, font: HAND, color: "#444" });
    B.fill(g, rect(dx + 18, dy + 88, dw - 36, 14), "#ffffff"); B.outline(g, rect(dx + 18, dy + 88, dw - 36, 14), { w: 1, seed: 4, color: "#888", k: 0.05 });
    const n = 2 + prog * 4;
    for (let i = 0; i < n; i++) B.fill(g, rect(dx + 21 + i * 14, dy + 91, 11, 8), "#3aa84a");
  }
});

// ================================================================ the other monitors (320 x 240)
export const LAB_SCREENS = 6;
/** the other kids' screens: 0 desktop icons, 1 typing game, 2 paint, 3 a plain search page, 4 the same wiki page,
 *  5 student login */
export const labScreen = (i: number) => paintTex(`g05c-lab-${i % LAB_SCREENS}`, 320, 240, (g) => {
  const v = i % LAB_SCREENS, W = 320, H = 240;
  if (v === 4) { wikiPage(g, W, H, false, 0); return; }
  g.fillStyle = "#3a6ea5"; g.fillRect(0, 0, W, H);
  B.fill(g, rect(0, H - 14, W, 14), "#d4d0c8");
  if (v === 0) {
    for (let k = 0; k < 6; k++) { B.fill(g, rrect(12 + (k % 2) * 44, 12 + Math.floor(k / 2) * 50, 26, 24, 4, k, 0.6), ["#f0d070", "#e8e8e0", "#7ab0e8", "#e07a5a", "#8ad07a", "#d8c8a8"][k]); B.stroke(g, [[10 + (k % 2) * 44, 46 + Math.floor(k / 2) * 50], [40 + (k % 2) * 44, 46 + Math.floor(k / 2) * 50]], { w: 1.6, seed: k, color: "#ffffff" }); }
    panel(g, 120, 40, 180, 130, 3, "#ffffff", { ink: null, seed: 3 }); B.fill(g, rect(120, 40, 180, 16), "#5b7fbe");
    for (let k = 0; k < 5; k++) textLine(g, 130, 72 + k * 18, 140, 200 + k, { w: 1.8, links: false });
  } else if (v === 1) {
    B.fill(g, rect(10, 10, 300, 200), "#1e2a44");
    text(g, "TYPE TURBO", 160, 34, { size: 26, font: DISPLAY, color: "#ffd84a", align: "center" });
    B.fill(g, rrect(30, 70, 260, 40, 6, 3, 0.6), "#f4f0e6"); text(g, "the quick brown fox", 160, 90, { size: 22, font: HAND, color: INK, align: "center" });
    B.fill(g, rrect(30, 124, 260, 40, 6, 4, 0.6), "#f4f0e6"); text(g, "the quick br_", 50, 144, { size: 22, font: HAND, color: "#2a5db0" });
    B.dab(g, 80, 190, 30, 12, "#e0503a", 5); B.dab(g, 66, 200, 8, 8, "#222", 6); B.dab(g, 96, 200, 8, 8, "#222", 7);
    text(g, "38 WPM", 250, 192, { size: 18, font: DISPLAY, color: "#7aff8a", align: "center" });
  } else if (v === 2) {
    B.fill(g, rect(10, 10, 300, 210), "#ece9e2"); B.fill(g, rect(46, 22, 256, 190), "#ffffff");
    for (let k = 0; k < 8; k++) B.fill(g, rect(16, 22 + k * 22, 22, 18), ["#000", "#e03a3a", "#3a6ae0", "#3ab04a", "#f0d040", "#e080c0", "#8a5a3a", "#ffffff"][k]);
    B.fill(g, B.blob(170, 110, 60, 50, { seed: 5 }), "#f0d040"); B.outline(g, B.blob(170, 110, 60, 50, { seed: 5 }), { w: 3, seed: 6, color: INK });
    B.dab(g, 150, 100, 6, 8, INK, 7); B.dab(g, 188, 100, 6, 8, INK, 8); B.stroke(g, B.arcPts(170, 120, 26, 16, 0.3, Math.PI - 0.3, 14), { w: 3, seed: 9, color: INK });
    B.stroke(g, [[70, 190], [120, 170], [160, 196], [230, 168], [290, 186]], { w: 4, seed: 10, color: "#3ab04a" });
  } else if (v === 3) {
    B.fill(g, rect(6, 6, 308, 214), "#ffffff");
    B.fill(g, rrect(60, 92, 200, 24, 10, 3, 0.4), "#ffffff"); B.outline(g, rrect(60, 92, 200, 24, 10, 3, 0.4), { w: 1.6, seed: 4, color: "#9a9a9a", k: 0.05 });
    text(g, "solar system for kids", 72, 104, { size: 16, font: HAND, color: "#333" });
    B.fill(g, rrect(130, 126, 60, 20, 4, 5, 0.4), "#e8e6e0"); text(g, "Search", 160, 136, { size: 14, font: HAND, color: "#333", align: "center" });
    B.dab(g, 160, 56, 22, 22, "#f0b83a", 11); B.dab(g, 160, 56, 10, 10, "#ffe08a", 12);
  } else {
    B.fill(g, rect(0, 0, W, H - 14), "#2a5a9a");
    panel(g, 70, 60, 180, 110, 6, "#ece9e2", { ink: null, seed: 5 });
    text(g, "Student Login", 160, 80, { size: 20, font: HAND, color: "#223", align: "center" });
    for (let k = 0; k < 2; k++) { B.fill(g, rect(90, 98 + k * 26, 140, 18), "#ffffff"); B.outline(g, rect(90, 98 + k * 26, 140, 18), { w: 1, seed: k, color: "#888", k: 0.05 }); }
    text(g, "ID: 40217", 96, 107, { size: 14, font: HAND, color: "#333" }); text(g, "* * * * *", 96, 133, { size: 14, font: HAND, color: "#333" });
  }
});

// ================================================================ the report (US letter, 510 x 660)
/** the printed report (black laser print of the pasted page); `marked` adds the teacher's red pen: "NOT A SOURCE!"
 *  across it, a circled F, "See me." */
export const REPORT_PX: [number, number] = [510, 660];
export const reportTex = (marked: boolean) => paintTex(`g05c-report-${marked}`, 510, 660, (g) => {
  const W = 510, H = 660;
  g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, W, H);
  text(g, "Josh M.   Period 4", 40, 34, { size: 20, font: HAND, color: "#2a2a2a" });
  text(g, "Solar System", 40, 82, { size: 44, font: HAND, color: "#111111" });
  B.stroke(g, [[40, 108], [W - 40, 108]], { w: 1.4, seed: 6, color: "#9a9a9a" });
  planetsPic(g, W - 190, 124, 150, 92, true, 3);
  B.outline(g, rect(W - 196, 118, 162, 150), { w: 1.2, seed: 7, color: "#9a9a9a", k: 0.05 });
  for (let i = 0; i < 3; i++) textLine(g, W - 186, 232 + i * 11, 120, 60 + i, { w: 1.4, col: "#555", link: "#555" });
  let y = 126, k = 0;
  for (let i = 0; i < 30 && y < H - 40; i++, k++) {
    const wide = y < 276 ? W - 250 : W - 80, len = (i % 6 === 5 ? 0.5 : 1) * wide;
    textLine(g, 40, y, len, 80 + k, { w: 2.1, col: "#2a2a2a", link: "#444", under: true });
    if ((k * 5) % 7 === 2) text(g, `[${1 + (k % 9)}]`, 40 + len + 3, y - 4, { size: 11, font: HAND, color: "#333" });
    y += i % 6 === 5 ? 24 : 15;
  }
  text(g, "1", W / 2, H - 18, { size: 14, font: HAND, color: "#666", align: "center" });
  if (!marked) return;
  // the red pen (brush strokes + the hand font, a little pressure wobble)
  g.save();
  g.translate(W / 2 - 10, H / 2 + 30); g.rotate(-0.32);
  text(g, "NOT A SOURCE!", 0, 0, { size: 78, font: HAND, color: RED, align: "center", ink: RED, lw: 1.6 });
  B.stroke(g, [[-210, 44], [-60, 50], [90, 44], [215, 40]], { w: 5, seed: 31, color: RED, taper: [0.1, 0.3] });
  B.stroke(g, [[-190, 60], [0, 66], [200, 56]], { w: 4, seed: 32, color: RED, taper: [0.1, 0.35] });
  g.restore();
  // circled F (top right), the loop overshoots like a real pen
  text(g, "F", W - 84, 66, { size: 110, font: HAND, color: RED, align: "center", ink: RED, lw: 2.2 });
  B.stroke(g, B.arcPts(W - 84, 68, 60, 56, -1.2, Math.PI * 2 - 0.8, 48), { w: 5.5, seed: 33, color: RED, taper: [0.15, 0.4] });
  text(g, "See me.", 70, H - 70, { size: 40, font: HAND, color: RED, rot: -0.06 });
});

// ================================================================ walls
/** COMPUTER LAB RULES poster (400 x 560) */
export const rulesPoster = () => paintTex("g05c-rules", 400, 560, (g) => {
  g.fillStyle = "#fbf3d2"; g.fillRect(0, 0, 400, 560);
  B.fill(g, rect(0, 0, 400, 150), "#2f5aa8");
  text(g, "COMPUTER LAB", 200, 56, { size: 44, font: DISPLAY, color: "#ffffff", align: "center", ink: "#14284e", lw: 4 });
  text(g, "RULES", 200, 112, { size: 58, font: DISPLAY, color: "#ffd84a", align: "center", ink: "#14284e", lw: 5 });
  ["No food or drinks", "Ask before you print", "No games!", "Save your work", "Log off when done"].forEach((s, i) => {
    B.dab(g, 40, 196 + i * 62, 15, 15, ["#e0503a", "#f0a83a", "#3ab04a", "#3a8ad8", "#8a5ad8"][i], i + 3);
    text(g, `${i + 1}`, 40, 196 + i * 62, { size: 22, font: DISPLAY, color: "#ffffff", align: "center" });
    text(g, s, 70, 198 + i * 62, { size: 34, font: HAND, color: "#2a2a2e" });
  });
  B.fill(g, rrect(300, 470, 74, 58, 6, 4, 0.8), "#d8ccb0"); B.fill(g, rrect(308, 478, 58, 40, 4, 5, 0.6), "#2a3a5a"); B.outline(g, rrect(300, 470, 74, 58, 6, 4, 0.8), { w: 3, seed: 6, color: INK });
});
/** the hand-made sign over the printer: PRINT LIMIT: 5 PAGES! (300 x 210) */
export const printLimit = () => paintTex("g05c-limit", 300, 210, (g) => {
  g.fillStyle = "#fbfbf6"; g.fillRect(0, 0, 300, 210);
  text(g, "PRINT LIMIT:", 150, 56, { size: 44, font: HAND, color: "#2a2a8a", align: "center" });
  text(g, "5 PAGES!", 150, 124, { size: 64, font: HAND, color: RED, align: "center" });
  B.stroke(g, [[60, 160], [150, 166], [244, 158]], { w: 4, seed: 5, color: RED });
  text(g, "- Mrs. K", 230, 190, { size: 24, font: HAND, color: "#2a2a8a", align: "center" });
});
/** the hall flag sign over the lab door (both faces the same; 512 x 160) */
export const labSign = () => paintTex("g05c-labsign", 512, 160, (g) => {
  g.fillStyle = "#1f3566"; g.fillRect(0, 0, 512, 160);
  B.outline(g, rect(8, 8, 496, 144), { w: 4, seed: 3, color: "#e8e2cc", k: 0.08 });
  text(g, "COMPUTER LAB", 256, 70, { size: 66, font: DISPLAY, color: "#ffffff", align: "center" });
  text(g, "room 114", 256, 124, { size: 32, font: HAND, color: "#ffd84a", align: "center" });
});
/** taped paper by the lab door (300 x 390) */
export const waitSign = () => paintTex("g05c-wait", 300, 390, (g) => {
  g.fillStyle = "#fbfbf6"; g.fillRect(0, 0, 300, 390);
  text(g, "LAB FULL!", 150, 80, { size: 62, font: HAND, color: RED, align: "center" });
  text(g, "please wait", 150, 170, { size: 46, font: HAND, color: "#1a1a6a", align: "center" });
  text(g, "in line", 150, 226, { size: 46, font: HAND, color: "#1a1a6a", align: "center" });
  B.stroke(g, B.arcPts(150, 300, 40, 26, 0.3, Math.PI - 0.3, 16), { w: 5, seed: 5, color: "#1a1a6a" });
  B.dab(g, 132, 276, 5, 7, "#1a1a6a", 6); B.dab(g, 168, 276, 5, 7, "#1a1a6a", 7);
});
/** the hand-made sign on the back wall over the low shelf: 15 MIN PER STUDENT! (420 x 300) */
export const timeLimit = () => paintTex("g05c-15min", 420, 300, (g) => {
  g.fillStyle = "#fffbe8"; g.fillRect(0, 0, 420, 300);
  text(g, "15 MIN", 210, 92, { size: 104, font: HAND, color: RED, align: "center" });
  text(g, "per student!", 210, 176, { size: 52, font: HAND, color: "#1a1a6a", align: "center" });
  B.stroke(g, [[70, 210], [210, 218], [352, 208]], { w: 5, seed: 8, color: RED });
  text(g, "sign up at the desk", 210, 262, { size: 34, font: HAND, color: "#1a1a6a", align: "center" });
});
/** the sign-up sheet on the aide's clipboard: every slot taken (300 x 400; the clip is 3D) */
export const signUpSheet = () => paintTex("g05c-signup", 300, 400, (g) => {
  g.fillStyle = "#fbfbf6"; g.fillRect(0, 0, 300, 400);
  text(g, "SIGN-UP", 150, 62, { size: 46, font: HAND, color: "#1a1a6a", align: "center" });
  for (let i = 0; i < 8; i++) {
    const y = 112 + i * 34;
    B.stroke(g, [[22, y + 10], [280, y + 11]], { w: 1.4, seed: 40 + i, color: "#8aa8d8", taper: [0, 0] });
    text(g, `${i + 1}`, 30, y, { size: 22, font: HAND, color: "#1a1a6a", align: "center" });
    textLine(g, 52, y - 2, 120 + ((i * 37) % 90), i + 21, { w: 2.6, col: ["#1a1a6a", "#2a2a2e", "#3a3a8a"][i % 3], links: false });
  }
  text(g, "FULL", 210, 380, { size: 34, font: HAND, color: RED, align: "center" });
});
/** the globe on the low shelf: blue sea, brush blobs for land (equirect, 256 x 128) */
export const globeTex = () => paintTex("g05c-globe", 256, 128, (g) => {
  g.fillStyle = "#4a86c8"; g.fillRect(0, 0, 256, 128);
  ([[40, 40, 26, 22, "#7ab04a"], [62, 86, 14, 24, "#8ab85a"], [128, 38, 30, 16, "#c8b06a"], [138, 74, 18, 26, "#7ab04a"], [196, 42, 34, 20, "#8ab85a"], [214, 92, 16, 10, "#c8b06a"], [128, 122, 60, 8, "#eef2f4"]] as [number, number, number, number, string][])
    .forEach(([x, y, rx, ry, c], i) => B.fill(g, B.blob(x, y, rx, ry, { seed: i + 3 }), c));
});
/** THINK BEFORE YOU CLICK (400 x 560) */
export const safetyPoster = () => paintTex("g05c-safety", 400, 560, (g) => {
  g.fillStyle = "#e6f2fb"; g.fillRect(0, 0, 400, 560);
  text(g, "THINK", 200, 70, { size: 76, font: DISPLAY, color: "#d0453b", align: "center", ink: "#ffffff", lw: 4 });
  text(g, "before you", 200, 140, { size: 44, font: HAND, color: "#223", align: "center" });
  text(g, "CLICK!", 200, 210, { size: 76, font: DISPLAY, color: "#2f5aa8", align: "center", ink: "#ffffff", lw: 4 });
  const m = B.blob(200, 380, 80, 112, { seed: 6 });
  B.fill(g, m, "#e8e2d2"); B.outline(g, m, { w: 5, seed: 7, color: INK });
  B.stroke(g, [[200, 270], [200, 352]], { w: 4, seed: 8, color: INK }); B.stroke(g, [[124, 352], [276, 352]], { w: 4, seed: 9, color: INK });
  B.stroke(g, [[200, 268], [210, 230], [250, 220]], { w: 4, seed: 10, color: INK });
  B.dab(g, 176, 410, 8, 11, INK, 11); B.dab(g, 224, 410, 8, 11, INK, 12); B.stroke(g, B.arcPts(200, 432, 22, 14, 0.3, Math.PI - 0.3, 12), { w: 4, seed: 13, color: INK });
});
/** HOME ROW keyboard poster (560 x 300) */
export const homeRowPoster = () => paintTex("g05c-homerow", 560, 300, (g) => {
  g.fillStyle = "#fff6e0"; g.fillRect(0, 0, 560, 300);
  text(g, "HOME ROW", 280, 50, { size: 54, font: DISPLAY, color: "#3a8a4a", align: "center" });
  "ASDF JKL;".split("").forEach((c, i) => { if (c === " ") return; const x = 40 + i * 56; B.fill(g, rrect(x, 110, 48, 48, 6, i, 0.6), i < 4 ? "#f0c060" : "#7ab8f0"); B.outline(g, rrect(x, 110, 48, 48, 6, i, 0.6), { w: 2.5, seed: i + 9, color: INK }); text(g, c, x + 24, 134, { size: 30, font: DISPLAY, color: INK, align: "center" }); });
  text(g, "fingers here!", 280, 220, { size: 40, font: HAND, color: "#2a2a2e", align: "center" });
});
/** beige keyboard keys from above (256 x 90) */
export const keysTex = () => paintTex("g05c-keys", 256, 90, (g) => {
  g.fillStyle = "#cfc6b0"; g.fillRect(0, 0, 256, 90);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
    const w = r === 4 && c > 4 && c < 10 ? 0 : 12, x = 6 + c * 13.2 + (r % 2) * 3, y = 6 + r * 15;
    if (!w) continue;
    B.fill(g, rrect(x, y, 11, 12, 2, r * 20 + c, 0.25), "#ebe4d2");
  }
  B.fill(g, rrect(80, 66, 70, 12, 2, 99, 0.25), "#ebe4d2");
  for (let k = 0; k < 3; k++) for (let c = 0; c < 4; c++) B.fill(g, rrect(212 + c * 10, 8 + k * 15, 9, 12, 2, k * 4 + c + 120, 0.25), "#ebe4d2");
});
/** the back of a beige tower: the fan grille, ports (128 x 256) */
export const towerBack = () => paintTex("g05c-tower", 128, 256, (g) => {
  g.fillStyle = "#d9d1bc"; g.fillRect(0, 0, 128, 256);
  B.fill(g, rect(10, 12, 108, 60), "#4a4a48");
  for (let k = 0; k < 6; k++) B.fill(g, rect(16 + k * 16, 20, 10, 8), "#2a2a2a");
  B.dab(g, 64, 120, 34, 34, "#3a3a38", 3); for (let k = 0; k < 5; k++) B.stroke(g, [[34, 104 + k * 8], [94, 104 + k * 8]], { w: 2, seed: k, color: "#22221f" });
  for (let k = 0; k < 5; k++) B.fill(g, rect(14, 170 + k * 14, 100, 6), "#b8b09a");
});
/** the front of the tower: drive bays, the power button, a green LED (128 x 256) */
export const towerFront = () => paintTex("g05c-towerf", 128, 256, (g) => {
  g.fillStyle = "#e0d8c4"; g.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 2; k++) { B.fill(g, rect(12, 14 + k * 26, 104, 20), "#d2c9b2"); B.stroke(g, [[22, 24 + k * 26], [80, 24 + k * 26]], { w: 2, seed: k, color: "#8a826e" }); }
  B.fill(g, rect(34, 72, 60, 14), "#d2c9b2"); B.stroke(g, [[44, 79], [84, 79]], { w: 2, seed: 4, color: "#5a5446" });
  B.dab(g, 64, 140, 11, 11, "#c8bea6", 5); B.dab(g, 64, 140, 6, 6, "#a8a08a", 6); B.dab(g, 90, 140, 3, 3, "#5aff6a", 7);
  for (let k = 0; k < 6; k++) B.stroke(g, [[24, 200 + k * 7], [104, 200 + k * 7]], { w: 1.6, seed: 10 + k, color: "#bdb49c" });
});
/** a printed page lying face up in the printer tray (same as the unmarked report) */
export const printedPage = () => reportTex(false);

/** colour of the CRT glow in each screen state (card tint / light) */
export const SCREEN_GLOW = { wiki: "#eef2ff", select: "#c8d8ff", doc: "#e8ecf6" };
