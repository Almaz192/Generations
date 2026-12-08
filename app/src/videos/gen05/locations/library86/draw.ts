// Video 05 library 1986: everything DRAWN (brush kit characters/brush.js, channel fonts), as cached canvas textures.
// All invented, no brands: the drawer-label atlas of the card catalog (brass holders with hand-lettered ranges), the
// cornice plaques, index-card faces (typed-looking entries, red head line, blue rules), the red set's spines (gold
// bands + volume numbers), the "QUIET PLEASE" sign, a call-number chart, a "NEW BOOKS" card, a date-due slip.
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, INK, Pt, rect, rrect, text } from "../../../gen01/locations/genz/draw";

type G = CanvasRenderingContext2D;

// ---------------------------------------------------------------- the catalog drawer labels (one atlas)
/** label atlas: ATLAS.cols x ATLAS.rows cells of CELL_PX; drawer i uses cell i % (cols * rows) */
export const LABEL_ATLAS = { cols: 16, rows: 32, w: 128, h: 64 };
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** the hand-lettered range on drawer n of N (alphabetical through the wall: "Ab–Al", "Am–Ar", ...) */
function rangeOf(n: number, N: number) {
  const a = (n / N) * 26 * 26, b = ((n + 1) / N) * 26 * 26 - 1;
  const two = (v: number) => ABC[Math.min(25, Math.floor(v / 26))] + ABC[Math.min(25, Math.floor(v % 26))].toLowerCase();
  return `${two(a)}–${two(b)}`;
}
export const labelAtlas = () => paintTex("g05-lib-labels", LABEL_ATLAS.cols * LABEL_ATLAS.w, LABEL_ATLAS.rows * LABEL_ATLAS.h, (g) => {
  const { cols, rows, w, h } = LABEL_ATLAS, N = cols * rows;
  for (let i = 0; i < N; i++) {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    // brass frame (the whole cell, so the quad is opaque), a little worn
    g.fillStyle = "#a07a34"; g.fillRect(x, y, w, h);
    B.fill(g, rrect(x + 3, y + 3, w - 6, h - 6, 6, i, 0.6), "#d2aa58");
    B.fill(g, rrect(x + 5, y + 5, w - 10, 6, 3, i + 1, 0.4), "#ecd08a");
    // the card in the holder
    const P = rrect(x + 12, y + 14, w - 24, h - 26, 2, i + 2, 0.5);
    B.fill(g, P, i % 7 === 3 ? "#efe6cf" : "#f6f0de");
    text(g, rangeOf(i % 480, 480), x + w / 2, y + h / 2 + 2, { size: 25, font: HAND, color: "#2a2630", align: "center", maxW: w - 30 });
    // the frame's lips over the card + the two rivets
    B.stroke(g, [[x + 10, y + 13], [x + w - 10, y + 12]], { w: 2.2, seed: i + 3, color: "#7a5a24" });
    for (const rx of [x + 7, x + w - 7]) B.dab(g, rx, y + h / 2, 2.6, 2.6, "#6e5020", i + 4);
  }
});

/** brass plaques on the cornice: one per section */
export const PLAQUES = ["A – C", "D – G", "H – L", "M – R", "S – Z"];
export const plaqueTex = (i: number) => paintTex(`g05-lib-plaque-${i}`, 320, 110, (g) => {
  g.fillStyle = "#8a6428"; g.fillRect(0, 0, 320, 110);
  B.fill(g, rrect(6, 6, 308, 98, 10, i + 7, 0.6), "#d6b062");
  B.outline(g, rrect(16, 16, 288, 78, 8, i + 8, 0.6), { w: 3, seed: i + 9, color: "#7a5620", k: 0.2 });
  text(g, PLAQUES[i], 160, 58, { size: 56, font: DISPLAY, color: "#4a3414", align: "center" });
});

// ---------------------------------------------------------------- index cards
const ENTRIES = [
  ["599.5 MAR", "Martin, Ellen.", "Whales and dolphins /", "by Ellen Martin. -- New York :", "Harbor Press, 1979.", "64 p. : ill.", "1. Whales. 2. Dolphins."],
  ["599.5 OLS", "Olsen, Peter.", "The great blue whale /", "Peter Olsen ; drawings by", "Ann Gray. -- 1982.", "48 p. : ill.", "1. Whales."],
  ["551.46 REE", "Reed, Thomas.", "Life in the deep sea /", "by Thomas Reed. -- Boston :", "Tidewater Books, 1977.", "96 p. : ill.", "1. Marine animals."],
  ["597 WEB", "Webb, Laura.", "Sharks! /", "Laura Webb. -- 1984.", "32 p. : col. ill.", "", "1. Sharks."],
];
/** the face of an index card (3 x 5 in, landscape), entry variant i; `guide` = a buff guide card with a tab */
export const cardFace = (i: number) => paintTex(`g05-lib-card-${i % 4}`, 400, 240, (g) => {
  const E = ENTRIES[i % ENTRIES.length];
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 400, 240);
  for (let y = 70; y < 236; y += 22) B.stroke(g, [[6, y], [394, y + 0.6]], { w: 1.2, seed: y + i, color: "#9fb6d8", taper: [0, 0] });
  B.stroke(g, [[6, 48], [394, 47]], { w: 2.2, seed: 3 + i, color: "#d65a5a", taper: [0, 0] });
  B.stroke(g, [[66, 4], [67, 236]], { w: 1.4, seed: 5 + i, color: "#d68a8a", taper: [0, 0] });
  text(g, E[0], 10, 30, { size: 26, font: HAND, color: "#2a2a3a" });
  E.slice(1).forEach((s, k) => s && text(g, s, k ? 96 : 76, 62 + k * 22, { size: 22, font: HAND, color: "#2a2a3a" }));
  // the punched rod hole at the bottom centre
  B.dab(g, 200, 226, 9, 7, "#d8d0bc", 11 + i);
  // a little thumb grime on the top edge
  B.dab(g, 330 + (i * 13) % 40, 8, 26, 6, "rgba(120,100,70,0.12)", 13 + i);
});
/** a guide card (buff, taller tab on top with a letter pair) */
export const guideFace = (i: number) => paintTex(`g05-lib-guide-${i % 3}`, 400, 280, (g) => {
  g.clearRect(0, 0, 400, 280);
  const tx = [40, 160, 280][i % 3];
  B.fill(g, rect(0, 40, 400, 240), "#e6c98a");
  B.fill(g, rrect(tx, 0, 90, 52, 8, i + 2, 0.5), "#e6c98a");
  text(g, ["Wh", "Wi", "Wo"][i % 3], tx + 45, 24, { size: 30, font: HAND, color: "#3a2a12", align: "center" });
});

// ---------------------------------------------------------------- books
/** spine of the red set (cloth red, two gold bands, gold title lines, volume number); 96 x 480 */
export const redSpine = (vol: number) => paintTex(`g05-lib-red-${vol}`, 96, 480, (g) => {
  g.fillStyle = "#a8282a"; g.fillRect(0, 0, 96, 480);
  const r = B.rng(vol * 7 + 1);
  for (let i = 0; i < 40; i++) B.dab(g, r() * 96, r() * 480, 6 + r() * 10, 2 + r() * 4, "rgba(70,10,12,0.12)", i);
  for (const y of [34, 420]) { B.fill(g, rect(4, y, 88, 14), "#d9b04a"); B.fill(g, rect(4, y + 20, 88, 5), "#d9b04a"); }
  for (const [y, w] of [[120, 60], [150, 48], [178, 56]] as [number, number][]) B.stroke(g, [[48 - w / 2, y], [48 + w / 2, y + 0.5]], { w: 5, seed: y + vol, color: "#e2bc5a", taper: [0.2, 0.2] });
  text(g, `${vol}`, 48, 330, { size: 64, font: DISPLAY, color: "#efcb62", align: "center" });
});
/** the front cover of THE red volume (the one hugged across the room): red cloth, gold frame + title block */
export const redCover = () => paintTex("g05-lib-red-cover", 240, 320, (g) => {
  g.fillStyle = "#a8282a"; g.fillRect(0, 0, 240, 320);
  const r = B.rng(31);
  for (let i = 0; i < 50; i++) B.dab(g, r() * 240, r() * 320, 8 + r() * 12, 3 + r() * 4, "rgba(70,10,12,0.12)", i);
  B.stroke(g, [[22, 20], [218, 21], [219, 300], [21, 299], [22, 20]], { w: 5, seed: 3, color: "#d9b04a", taper: [0, 0] });
  B.fill(g, rrect(52, 92, 136, 74, 8), "#d9b04a");
  B.fill(g, rrect(60, 100, 120, 58, 6), "#a8282a");
  text(g, "3", 120, 150, { size: 52, font: DISPLAY, color: "#efcb62", align: "center" });
  B.fill(g, rect(0, 0, 18, 320), "#8e1f22");
});
/** a plain encyclopedia-like spine set for the reference shelf (navy, gold band, letter) */
export const refSpine = (i: number) => paintTex(`g05-lib-ref-${i % 12}`, 96, 520, (g) => {
  g.fillStyle = i % 2 ? "#23355e" : "#25385f"; g.fillRect(0, 0, 96, 520);
  B.fill(g, rect(6, 40, 84, 10), "#c9a24a"); B.fill(g, rect(6, 470, 84, 10), "#c9a24a");
  text(g, ABC[(i * 2) % 26], 48, 200, { size: 54, font: DISPLAY, color: "#d8b45a", align: "center" });
});

// ---------------------------------------------------------------- signs and wall pieces
/** "QUIET PLEASE": a routed oak board with cream letters (1.3 x 0.34 m) */
export const quietSign = () => paintTex("g05-lib-quiet", 1040, 272, (g) => {
  g.fillStyle = "#5a3a1e"; g.fillRect(0, 0, 1040, 272);
  const r = B.rng(4);
  for (let i = 0; i < 60; i++) B.stroke(g, [[0, r() * 272], [1040, r() * 272]], { w: 2 + r() * 3, seed: i, color: "rgba(40,22,8,0.25)", taper: [0, 0] });
  B.outline(g, rrect(18, 18, 1004, 236, 16, 5, 0.8), { w: 6, seed: 6, color: "#f2e2b8", k: 0.2 });
  text(g, "QUIET  PLEASE", 520, 142, { size: 150, font: DISPLAY, color: "#f6e8c4", align: "center", maxW: 960 });
});
/** a call-number chart poster (no names: number ranges + little drawn icons) 0.6 x 0.84 m */
export const callChart = () => paintTex("g05-lib-chart", 480, 672, (g) => {
  g.fillStyle = "#f4ead0"; g.fillRect(0, 0, 480, 672);
  B.fill(g, rect(0, 0, 480, 96), "#2f5a8a");
  text(g, "FIND IT ON", 240, 34, { size: 38, font: DISPLAY, color: "#fff4d0", align: "center" });
  text(g, "THE SHELF!", 240, 74, { size: 38, font: DISPLAY, color: "#ffd84a", align: "center" });
  const rows: [string, string, string][] = [["000", "Reference", "#c8402f"], ["200", "Myths", "#7a4fb8"], ["300", "People", "#2f8a5a"], ["500", "Science", "#e08a2a"], ["600", "How-to", "#3a6ab8"], ["700", "Art & Sports", "#d4507a"], ["800", "Poems", "#5a8a2a"], ["900", "History", "#8a5a2a"]];
  rows.forEach(([n, s, c], i) => {
    const y = 128 + i * 66;
    B.fill(g, rrect(22, y - 24, 110, 50, 10, i + 3, 0.7), c);
    text(g, n, 77, y + 2, { size: 36, font: DISPLAY, color: "#fff8e6", align: "center" });
    text(g, s, 150, y + 2, { size: 38, font: HAND, color: INK });
    B.stroke(g, [[150, y + 26], [450, y + 27]], { w: 1.6, seed: i + 30, color: "rgba(60,40,20,0.25)", taper: [0, 0] });
  });
});
/** "NEW BOOKS" tent card on a display shelf */
export const newBooks = () => paintTex("g05-lib-new", 400, 200, (g) => {
  g.fillStyle = "#fff6dc"; g.fillRect(0, 0, 400, 200);
  B.outline(g, rrect(10, 10, 380, 180, 12, 3, 0.8), { w: 5, seed: 4, color: "#c8402f", k: 0.3 });
  text(g, "NEW", 200, 70, { size: 70, font: DISPLAY, color: "#c8402f", align: "center" });
  text(g, "BOOKS!", 200, 140, { size: 62, font: DISPLAY, color: "#2f5a8a", align: "center" });
});
/** the date-due card in a pocket (for the desk / the returns pile) */
export const dateDue = () => paintTex("g05-lib-due", 256, 400, (g) => {
  g.fillStyle = "#f2ead2"; g.fillRect(0, 0, 256, 400);
  text(g, "DATE DUE", 128, 30, { size: 34, font: DISPLAY, color: "#8a2a2a", align: "center" });
  for (let y = 60; y < 396; y += 34) B.stroke(g, [[8, y], [248, y]], { w: 1.4, seed: y, color: "#b8a890", taper: [0, 0] });
  B.stroke(g, [[128, 50], [128, 396]], { w: 1.4, seed: 2, color: "#b8a890", taper: [0, 0] });
  const stamps = ["OCT 3", "OCT 17", "NOV 7", "NOV 21", "DEC 5"];
  stamps.forEach((s, i) => text(g, `${s}  '86`, 64, 77 + i * 34, { size: 22, font: HAND, color: i % 2 ? "#5a3a8a" : "#2a4a8a", align: "center", rot: (i % 3 - 1) * 0.04 }));
});
/** a kids' reading poster for 1986 (invented: a bookworm in glasses) */
export const wormPoster = () => paintTex("g05-lib-worm", 400, 560, (g) => {
  g.fillStyle = "#ffe9a8"; g.fillRect(0, 0, 400, 560);
  text(g, "BE A", 200, 60, { size: 58, font: DISPLAY, color: "#2f6a3a", align: "center" });
  text(g, "BOOKWORM!", 200, 124, { size: 62, font: DISPLAY, color: "#c8402f", align: "center", maxW: 370 });
  // the worm: a chain of green blobs over an open book
  B.fill(g, B.wobble([[60, 470], [200, 430], [340, 470], [340, 500], [200, 470], [60, 500]] as Pt[], 2, 7, true), "#f6f0e0");
  B.outline(g, B.wobble([[60, 470], [200, 430], [340, 470], [340, 500], [200, 470], [60, 500]] as Pt[], 2, 7, true), { w: 5, seed: 8, color: INK, k: 0.3 });
  for (let i = 0; i < 6; i++) { const P = B.blob(110 + i * 34, 400 - Math.sin(i * 0.9) * 40, 30, 28, { seed: 20 + i, wob: 0.06 }); B.fill(g, P, i % 2 ? "#7cc46a" : "#6ab85a"); B.outline(g, P, { w: 4, seed: 30 + i, color: INK, k: 0.3 }); }
  const H = B.blob(300, 300, 50, 46, { seed: 41, wob: 0.05 }); B.fill(g, H, "#7cc46a"); B.outline(g, H, { w: 5, seed: 42, color: INK, k: 0.3 });
  for (const ex of [282, 320]) { B.outline(g, B.blob(ex, 290, 16, 15, { seed: ex, wob: 0.06 }), { w: 4, seed: ex + 1, color: INK }); B.dab(g, ex + 2, 292, 5, 6, INK, ex + 2); }
  B.stroke(g, [[296, 290], [306, 290]], { w: 4, seed: 9, color: INK });
  B.stroke(g, B.arcPts(300, 318, 18, 10, 0.3, Math.PI - 0.3, 12), { w: 4, seed: 10, color: INK });
});

// ---------------------------------------------------------------- the s7 "x-ray" highlight (owner fix, draft 1)
// A warm, hand-drawn glow: every side of the outline its own wobbly brush stroke a little past the corners, a soft halo
// under it (canvas shadow), a pale-gold core line on top; drawn on in X_STEPS frames (perimeter first, then the "3").
export const X_STEPS = 6;
const XR = { halo: "rgba(255,176,52,1)", line: "rgba(255,204,100,0.95)", core: "#fff4c8", fill: "rgba(255,220,140,0.16)" };
/** the glowing outline of the box (x, y, w, h), its first `p` (0..1) of the perimeter (clockwise from the top-left) */
function glowRect(g: G, x: number, y: number, w: number, h: number, p: number, seed: number, lw: number, spread = 1) {
  const o = lw * 1.6;
  const sides: [Pt, Pt][] = [[[x - o, y], [x + w + o, y + 0.6]], [[x + w, y - o], [x + w - 0.6, y + h + o]], [[x + w + o, y + h], [x - o, y + h - 0.6]], [[x, y + h + o], [x + 0.6, y - o]]];
  const len = [w, h, w, h];
  let left = p * 2 * (w + h);
  const parts: [Pt, Pt][] = [];
  for (let i = 0; i < 4 && left > 0; i++) {
    const k = Math.min(1, left / len[i]), [a, b] = sides[i];
    parts.push([a, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]]);
    left -= len[i];
  }
  const pass = (color: string, width: number, blur: number, sd: number) => {
    g.save(); g.shadowColor = XR.halo; g.shadowBlur = blur;
    parts.forEach(([a, b], i) => B.stroke(g, [a, b], { w: width, seed: seed + i * 7 + sd, color, taper: [0.3, 0.35], wob: lw * 0.35 }));
    g.restore();
  };
  pass(XR.line, lw * 2.2, lw * 8 * spread, 0); pass(XR.line, lw * 1.8, lw * 5 * spread, 0); pass(XR.core, lw, lw * 1.5, 3);
}
/** a few short drawn "shine" ticks out of a corner (cx, cy), fanning around angle `ang` */
function shine(g: G, cx: number, cy: number, ang: number, len: number, lw: number, seed: number) {
  g.save(); g.shadowColor = XR.halo; g.shadowBlur = lw * 5;
  [-0.55, 0, 0.55].forEach((da, i) => {
    const a = ang + da, r0 = len * 0.45, r1 = r0 + len * (i === 1 ? 1 : 0.7);
    B.stroke(g, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], { w: lw * 1.4, seed: seed + i, color: XR.core, taper: [0.2, 0.6] });
  });
  g.restore();
}
/** glowing "3" (the missing volume's number); `edge` = a thin amber rim so it reads on a bright ground */
function glow3(g: G, x: number, y: number, size: number, edge = false) {
  g.save(); g.shadowColor = XR.halo; g.shadowBlur = size * 0.45;
  text(g, "3", x, y, { size, font: DISPLAY, color: XR.line, align: "center", ink: edge ? "rgba(150,62,12,0.9)" : null, lw: size * 0.13 });
  g.shadowBlur = size * 0.12;
  text(g, "3", x, y, { size, font: DISPLAY, color: XR.core, align: "center" });
  g.restore();
}
/** the ghost of volume 3's spine where it should stand (metres; px per metre GHOST.px): spine + glow margin */
export const GHOST = { w: 0.052, h: 0.27, pad: 0.05, px: 1600 };
export const ghostSpine = (step: number) => {
  const { w, h, pad, px } = GHOST, W = Math.round((w + 2 * pad) * px), H = Math.round((h + 2 * pad) * px);
  return paintTex(`g05-lib-ghost-${step}`, W, H, (g) => {
    g.clearRect(0, 0, W, H);
    const x = pad * px, y = pad * px, sw = w * px, sh = h * px;
    B.fill(g, rrect(x, y, sw, sh, 5, 7, 0.6), `rgba(255,220,140,${(0.08 * Math.min(1, step / X_STEPS)).toFixed(3)})`);
    glowRect(g, x, y, sw, sh, Math.min(1, step / (X_STEPS - 1)), 11, 4.4, 0.6);
    if (step < X_STEPS) return;
    // the set's gold bands (as on its neighbours' spines), the number, two shine marks
    for (const v of [34 / 480, 420 / 480]) { g.save(); g.shadowColor = XR.halo; g.shadowBlur = 14; B.stroke(g, [[x + 10, y + sh * v + 6], [x + sw - 10, y + sh * v + 7]], { w: 5, seed: v * 100, color: XR.line, taper: [0.2, 0.2] }); g.restore(); }
    glow3(g, x + sw / 2, y + sh * (330 / 480), 96, true);
    shine(g, x + sw + 6, y - 6, -Math.PI / 4, 30, 3, 21);
    shine(g, x - 6, y + sh + 6, (3 * Math.PI) / 4, 26, 3, 25);
  });
};
/** the soft warm halo behind the ghost (a blurred brush dab) */
export const xrayHalo = () => paintTex("g05-lib-xray-halo", 160, 160, (g) => {
  g.clearRect(0, 0, 160, 160);
  g.save(); g.filter = "blur(22px)";
  B.dab(g, 80, 80, 42, 42, "rgba(255,196,96,0.55)", 5, 0, 0.12);
  B.dab(g, 80, 80, 22, 22, "rgba(255,226,150,0.5)", 6, 0, 0.1);
  g.restore();
});
/** the same glow around THE book in the walker's arms (the extras hugBook book: back cover to us, 42 x 56 design
 *  units, tilted 0.06 rad), with the x-rayed "3"; `u` px per design unit, `pad` units of glow margin */
export const BOOK_GLOW = { w: 42, h: 56, rot: 0.06, pad: 20, u: 4 };
export const bookGlow = (step: number) => {
  const { w, h, rot, pad, u } = BOOK_GLOW, W = (w + 2 * pad) * u, H = (h + 2 * pad) * u;
  return paintTex(`g05-lib-bookglow-${step}`, W, H, (g) => {
    g.clearRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(rot);
    const m = 5 * u, bw = w * u + 2 * m, bh = h * u + 2 * m;
    B.fill(g, rrect(-bw / 2, -bh / 2, bw, bh, 10, 9, 0.8), `rgba(255,220,140,${(0.14 * Math.min(1, step / X_STEPS)).toFixed(3)})`);
    glowRect(g, -bw / 2, -bh / 2, bw, bh, Math.min(1, step / (X_STEPS - 1)), 23, 4.4);
    if (step >= X_STEPS) {
      glow3(g, -6, 6, 26 * u);
      shine(g, bw / 2 + 8, -bh / 2 - 8, -Math.PI / 4, 40, 4, 31);
      shine(g, -bw / 2 - 8, bh / 2 + 8, (3 * Math.PI) / 4, 34, 4, 35);
    }
    g.restore();
  });
};
