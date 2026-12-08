// Video 05, 1962 kitchen: everything DRAWN (brush kit characters/brush.js via the gen01 helpers, channel fonts), as
// cached canvas textures. All invented and generic: the checkered linoleum, the boomerang formica, red gingham, the
// family encyclopedia (maroon spines with gold letters, no title), its pages, the wide-ruled notebook he copies into,
// the purple ditto arithmetic worksheet with the long division in pencil, a 1962 wall calendar.
// Progressive handwriting = one cached texture per step (quantised progress), so a held step costs nothing.
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, INK, Pt, rect, rrect, text, hash } from "../../../gen01/locations/genz/draw";

const PENCIL = "#55545c";
const DITTO = "#6c4fae";
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// ---------------------------------------------------------------- floor, formica, gingham
/** checkered linoleum: 4 x 4 tiles (cream / charcoal), slightly wonky edges, worn tones, scuffs. 1024 px = 1.2 m */
export const checkerFloor = () => paintTex("g05k-checker", 1024, 1024, (g) => {
  g.fillStyle = "#e9e0c8"; g.fillRect(0, 0, 1024, 1024);
  const n = 4, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const dark = (i + j) % 2 === 1, v = hash(i * 7 + j, 3);
    const col = dark ? B.mix("#2f3336", "#454a4e", v * 0.6) : B.mix("#f1e9d4", "#e2d6b8", v * 0.7);
    B.fill(g, B.wobble(rect(i * s + 1.5, j * s + 1.5, s - 3, s - 3), 1.2, i * 13 + j * 5 + 1, true), col);
    // worn patches + a few scuffs on every tile
    for (let k = 0; k < 3; k++) B.dab(g, i * s + s * (0.2 + 0.6 * hash(i + k, j + 9)), j * s + s * (0.2 + 0.6 * hash(j + k, i + 4)), s * 0.12, s * 0.05, dark ? "rgba(255,255,255,0.05)" : "rgba(90,70,40,0.06)", i * 31 + j + k, hash(k, i + j) * 3);
    if (hash(i, j + 21) < 0.5) B.stroke(g, [[i * s + s * 0.3, j * s + s * 0.62], [i * s + s * 0.55, j * s + s * 0.58]], { w: 2.2, seed: i * 5 + j, color: dark ? "rgba(255,255,255,0.08)" : "rgba(60,40,20,0.12)" });
  }
  // grout seams
  for (let k = 0; k <= n; k++) {
    B.stroke(g, [[k * s, 0], [k * s, 1024]], { w: 2.5, seed: 50 + k, color: "rgba(40,30,20,0.35)" });
    B.stroke(g, [[0, k * s], [1024, k * s]], { w: 2.5, seed: 60 + k, color: "rgba(40,30,20,0.35)" });
  }
});

/** "boomerang" formica: a pastel base with scattered boomerangs and gold / black flecks. 512 px = 0.5 m, tiles */
export const formica = (base: string) => paintTex(`g05k-formica-${base}`, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  const cols = [B.mix(base, "#ffffff", 0.45), B.mix(base, "#2a3a44", 0.28), "#e7c35e", "#f1ede2"];
  for (let k = 0; k < 46; k++) {
    const x = hash(k, 1) * 512, y = hash(k, 2) * 512, a = hash(k, 3) * Math.PI * 2, L = 16 + hash(k, 4) * 14;
    const c = cols[k % cols.length];
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      const p0: Pt = [x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L], p1: Pt = [x + ox, y + oy], p2: Pt = [x + ox + Math.cos(a + 1.2) * L, y + oy + Math.sin(a + 1.2) * L];
      B.stroke(g, [p0, p1, p2], { w: 5, seed: k, color: c, taper: [0.4, 0.4] });
    }
  }
  for (let k = 0; k < 220; k++) B.dab(g, hash(k, 7) * 512, hash(k, 8) * 512, 1.3, 1.1, k % 3 ? "rgba(40,40,40,0.35)" : "#d9b552", k);
});

/** red gingham (café curtains): overlapping translucent bands, 256 px = one repeat of 4 checks */
export const gingham = () => paintTex("g05k-gingham", 256, 256, (g) => {
  g.fillStyle = "#fbf6ec"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 4; k++) {
    B.fill(g, B.wobble(rect(k * 64, -4, 32, 264), 0.8, k + 1, true), "rgba(196,48,44,0.5)");
    B.fill(g, B.wobble(rect(-4, k * 64, 264, 32), 0.8, k + 11, true), "rgba(196,48,44,0.5)");
  }
});

// ---------------------------------------------------------------- the family encyclopedia
/** the 20 volumes (letter labels only, no title): index 10 is "M" (the one on the table) */
export const VOLUMES = ["A", "B", "C", "Ch-Cz", "D", "E", "F", "G", "H", "I-J", "M", "K-L", "N-O", "P", "Q-R", "S", "Sn-Sz", "T", "U-V", "W-Z"];
export const VOL_M = 10;
/** one volume's spine (128 x 512 px = 0.055 x 0.22 m): maroon cloth, gold bands, a dark label with the letters */
export const spine = (i: number) => paintTex(`g05k-spine-${i}`, 128, 512, (g) => {
  g.fillStyle = "#6a1d22"; g.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 14; k++) B.stroke(g, [[6 + k * 9, 4], [8 + k * 9, 508]], { w: 2, seed: k + i, color: "rgba(0,0,0,0.12)" });
  const band = (y: number, s: number) => { B.stroke(g, [[8, y], [120, y + 1]], { w: 5, seed: s, color: "#d8ae52" }); B.stroke(g, [[8, y + 12], [120, y + 11]], { w: 3, seed: s + 1, color: "#d8ae52" }); };
  band(34, i * 5 + 1); band(452, i * 5 + 3);
  B.fill(g, rrect(16, 120, 96, 150, 6, i + 7, 0.6), "#2a1012");
  B.outline(g, rrect(16, 120, 96, 150, 6, i + 8, 0.6), { w: 3, seed: i + 9, color: "#d8ae52", k: 0.2 });
  const L = VOLUMES[i];
  text(g, L, 64, 178, { size: L.length > 2 ? 34 : 64, font: DISPLAY, color: "#e8c066", align: "center", maxW: 88 });
  text(g, String(i < VOL_M ? i + 1 : i + 1), 64, 240, { size: 34, font: HAND, color: "#e8c066", align: "center" });
  B.dab(g, 64, 360, 18, 18, "#d8ae52", i + 30);   // gold seal
  B.dab(g, 64, 360, 11, 11, "#6a1d22", i + 31);
});
/** cover board (front) of a volume: maroon cloth, gold frame lines (256 x 340 px) */
export const coverBoard = () => paintTex("g05k-cover", 256, 340, (g) => {
  g.fillStyle = "#6a1d22"; g.fillRect(0, 0, 256, 340);
  B.outline(g, rrect(16, 16, 224, 308, 4, 3, 0.5), { w: 4, seed: 4, color: "#d8ae52", k: 0.2 });
  B.outline(g, rrect(28, 28, 200, 284, 4, 5, 0.5), { w: 2, seed: 6, color: "#d8ae52", k: 0.2 });
  B.dab(g, 128, 170, 30, 30, "#d8ae52", 7); B.dab(g, 128, 170, 20, 20, "#6a1d22", 8);
});

/** fake printed text: rows of word blocks (soft grey brush strokes) in a column */
function printLines(g: CanvasRenderingContext2D, x: number, y: number, w: number, rows: number, lh: number, seed: number) {
  for (let r = 0; r < rows; r++) {
    let cx = x + (r % 7 === 0 ? 14 : 0);
    const end = x + w - (r % 7 === 6 ? w * 0.45 : 0);
    let k = 0;
    while (cx < end - 8) {
      const ww = 10 + hash(r * 31 + k, seed) * 34, e = Math.min(end, cx + ww);
      B.stroke(g, [[cx, y + r * lh], [e, y + r * lh]], { w: lh * 0.36, seed: seed + r * 17 + k, color: "rgba(50,40,36,0.62)", taper: [0.05, 0.05] });
      cx = e + 6 + hash(k, r + seed) * 3; k++;
    }
  }
}
/** an encyclopedia page (512 x 680 px = 0.155 x 0.205 m). kind: "mississippi" (left: article, right: steamboat
 *  illustration + more article), or a generic page with another headword (flipping past) */
export const bookPage = (side: "L" | "R", head = "MISSISSIPPI RIVER", seed = 1) => paintTex(`g05k-page-${side}-${head}-${seed}`, 512, 680, (g) => {
  g.fillStyle = "#f3ead2"; g.fillRect(0, 0, 512, 680);
  // gutter shading toward the spine
  const gx = side === "L" ? 512 : 0;
  for (let k = 0; k < 10; k++) B.stroke(g, [[gx + (side === "L" ? -k * 4 : k * 4), 0], [gx + (side === "L" ? -k * 4 : k * 4), 680]], { w: 5, seed: k + seed, color: `rgba(120,90,50,${0.05 - k * 0.004})` });
  text(g, side === "L" ? head.split(" ")[0].slice(0, 3) + "–" : head.split(" ")[0].slice(0, 3) + "–", side === "L" ? 40 : 472, 34, { size: 22, font: HAND, color: "#3a2c24", align: side === "L" ? "left" : "right" });
  const colW = 200, x0 = side === "L" ? 46 : 46, x1 = x0 + colW + 24;
  if (side === "L" || head !== "MISSISSIPPI RIVER") {
    text(g, head, x0, 78, { size: head.length > 14 ? 30 : 36, font: DISPLAY, color: "#2c2018", maxW: 420 });
    printLines(g, x0, 116, colW, 26, 20, seed * 3 + 1);
    printLines(g, x1, 66, colW, 29, 20, seed * 3 + 2);
    if (head !== "MISSISSIPPI RIVER") { // a small map / diagram box on generic pages
      B.fill(g, rrect(x1, 650 - 90, colW, 80, 3, seed + 4, 0.5), "#e4d8b8");
      B.outline(g, rrect(x1, 650 - 90, colW, 80, 3, seed + 5, 0.5), { w: 2, seed: seed + 6, color: "#5a4a3a", k: 0.2 });
    }
  } else {
    // the steamboat plate (brush): river, a paddle-wheeler with two stacks and smoke
    const px = 46, py = 60, pw = 420, ph = 250;
    B.fill(g, rrect(px, py, pw, ph, 3, 11, 0.5), "#e8dcc0");
    B.fill(g, B.wobble([[px, py + 170], [px + pw, py + 160], [px + pw, py + ph], [px, py + ph]], 2, 12, true), "#9fb7c4");
    const hull: Pt[] = [[px + 90, py + 168], [px + 330, py + 168], [px + 312, py + 192], [px + 108, py + 192]];
    B.fill(g, B.wobble(hull, 1.5, 13, true), "#f4f0e6"); B.outline(g, B.wobble(hull, 1.5, 14, true), { w: 3, seed: 15, color: "#2c2018" });
    for (const [y, x0b, x1b] of [[148, 110, 300], [128, 140, 270]] as [number, number, number][]) {
      const d: Pt[] = [[px + x0b, py + y], [px + x1b, py + y], [px + x1b, py + y + 20], [px + x0b, py + y + 20]];
      B.fill(g, B.wobble(d, 1, y, true), "#efe6d2"); B.outline(g, B.wobble(d, 1, y + 1, true), { w: 2.4, seed: y + 2, color: "#2c2018" });
    }
    for (const sx of [170, 230]) { B.stroke(g, [[px + sx, py + 128], [px + sx + 2, py + 60]], { w: 9, seed: sx, color: "#2c2018" }); B.dab(g, px + sx + 10, py + 46, 18, 12, "rgba(80,70,70,0.45)", sx + 1); B.dab(g, px + sx + 30, py + 30, 22, 13, "rgba(80,70,70,0.3)", sx + 2); }
    const wheel = B.blob(px + 335, py + 170, 26, 26, { seed: 19, wob: 0.04 });
    B.fill(g, wheel, "#c0392b"); B.outline(g, wheel, { w: 3, seed: 20, color: "#2c2018" });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; B.stroke(g, [[px + 335 - Math.cos(a) * 24, py + 170 - Math.sin(a) * 24], [px + 335 + Math.cos(a) * 24, py + 170 + Math.sin(a) * 24]], { w: 2, seed: 21 + k, color: "#2c2018" }); }
    B.outline(g, rrect(px, py, pw, ph, 3, 22, 0.5), { w: 2.5, seed: 23, color: "#2c2018", k: 0.2 });
    text(g, "A paddle steamer on the river, 1880.", px + pw / 2, py + ph + 24, { size: 22, font: HAND, color: "#3a2c24", align: "center" });
    printLines(g, x0, 370, colW, 13, 20, seed * 3 + 7);
    printLines(g, x1, 370, colW, 13, 20, seed * 3 + 8);
  }
  text(g, String(380 + seed * 2 + (side === "R" ? 1 : 0)), 256, 660, { size: 20, font: HAND, color: "#3a2c24", align: "center" });
});

// ---------------------------------------------------------------- the notebook he copies into
const COPY = [
  "The Mississippi River",
  "The Mississippi River is one of",
  "the longest rivers in North",
  "America. It flows 2,340 miles",
  "from Minnesota to the Gulf of",
  "Mexico. Paddle steamers carried",
  "cotton and people up and down",
];
const COPY_STEPS = 24;
/** wide-ruled notebook page (768 x 1000 px = 0.2 x 0.26 m) with the copied paragraph written to `p` 0..1 in pencil */
export const notebookPage = (p: number) => {
  const step = Math.round(clamp01(p) * COPY_STEPS);
  return paintTex(`g05k-notebook-${step}`, 768, 1000, (g) => {
    g.fillStyle = "#fbfaf2"; g.fillRect(0, 0, 768, 1000);
    for (let k = 0; k < 28; k++) B.stroke(g, [[0, 120 + k * 33], [768, 120 + k * 33]], { w: 1.6, seed: k + 3, color: "rgba(120,160,210,0.75)" });
    B.stroke(g, [[110, 0], [111, 1000]], { w: 2, seed: 2, color: "rgba(215,80,80,0.75)" });
    for (const y of [180, 500, 820]) { B.dab(g, 40, y, 13, 13, "#e9e2cc", y); B.outline(g, B.blob(40, y, 13, 13, { seed: y + 1, wob: 0.05 }), { w: 1.5, seed: y + 2, color: "rgba(90,80,60,0.4)" }); }
    // the paragraph, letter by letter
    const total = COPY.reduce((a, l) => a + l.length, 0);
    let left = Math.round((step / COPY_STEPS) * total);
    COPY.forEach((line, i) => {
      if (left <= 0) return;
      const s = line.slice(0, left); left -= line.length;
      // the title above the first rule, then every second rule (a 4th grader's big hand skips lines)
      text(g, s, i === 0 ? 250 : 124, i === 0 ? 96 : 120 + (2 * i) * 33 - 17, { size: i === 0 ? 50 : 44, font: HAND, color: PENCIL, alpha: 0.9, rot: -0.008 + 0.004 * (i % 3) });
    });
    text(g, "Bobby  -  Oct. 9", 740, 60, { size: 34, font: HAND, color: PENCIL, align: "right", alpha: 0.85 });
  });
};

// ---------------------------------------------------------------- the arithmetic worksheet (purple ditto + pencil)
export const DIV_STEPS = 12;
/** the long division's grid on the worksheet texture (px): dividend left x, bracket top y, digit width, row height */
const DIV_X = 330, DIV_Y = 500, DIV_D = 92, DIV_R = 98;
/** centre of a digit cell (row -1 = the quotient above the bracket, 0 = the dividend, 1.. = the work below) */
const divCell = (col: number, row: number): [number, number] => [DIV_X + col * DIV_D + DIV_D / 2, DIV_Y + 64 + row * DIV_R + (row < 0 ? 18 : 0)];
/** where the pencil tip ends each step (the last stroke of the step's last digit), worksheet texture px (1024 x 1324);
 *  index = step 1..DIV_STEPS (step 6 = the rubbing: the eraser's centre). [0] = the pencil waiting above the problem */
export const DIV_TIP: [number, number][] = (() => {
  const end = (c: number, r: number): [number, number] => { const [x, y] = divCell(c, r); return [x + 14, y + 26]; };
  return [[DIV_X - 110, DIV_Y + 250], end(1, -1), end(1, 1), end(1, 2), end(2, 2), end(2, -1), divCell(2, -1), end(2, -1), end(2, 3), end(3, 4), end(3, -1), end(3, 5), [DIV_X + 4 * DIV_D + 84, DIV_Y - 104]];
})();
/** a 1962 mimeographed worksheet (1024 x 1324 px = 0.216 x 0.279 m): purple printed heading and problems, the big long
 *  division 7248 / 16 worked in pencil up to step `s` (0..DIV_STEPS): 4, -64, 84, (6 erased) 5, -80, 48, 3, -48, 0.
 *  `smudge` adds the rubbed-out grey patches of the erasing. */
export const worksheet = (s: number) => {
  const st = Math.max(0, Math.min(DIV_STEPS, Math.round(s)));
  return paintTex(`g05k-sheet-${st}`, 1024, 1324, (g) => {
    g.fillStyle = "#faf6ea"; g.fillRect(0, 0, 1024, 1324);
    // ditto purple print, slightly fuzzy (a soft copy under the crisp one)
    const ditto = (t: string, x: number, y: number, size: number, o: { align?: CanvasTextAlign; font?: string } = {}) => {
      text(g, t, x + 1.5, y + 1.5, { size, font: o.font ?? HAND, color: "rgba(140,110,200,0.35)", align: o.align ?? "left" });
      text(g, t, x, y, { size, font: o.font ?? HAND, color: DITTO, align: o.align ?? "left" });
    };
    ditto("ARITHMETIC", 512, 78, 64, { align: "center", font: DISPLAY });
    ditto("Long Division  -  Show your work!", 512, 138, 38, { align: "center" });
    ditto("Name:", 70, 210, 36); B.stroke(g, [[170, 226], [520, 226]], { w: 2, seed: 3, color: DITTO });
    text(g, "Bobby", 190, 206, { size: 46, font: HAND, color: PENCIL, alpha: 0.9, rot: -0.03 });
    ditto("Grade 4", 954, 210, 36, { align: "right" });
    // problem 1, done
    ditto("1.   384 ÷ 8 =", 70, 300, 44);
    text(g, "48", 360, 298, { size: 50, font: HAND, color: PENCIL, alpha: 0.9 });
    B.stroke(g, [[420, 296], [436, 312], [466, 274]], { w: 4, seed: 9, color: "rgba(85,84,92,0.7)" });
    // problem 2: THE long division, big, in the middle
    ditto("2.", 70, 400, 44);
    const X = DIV_X, Y = DIV_Y, D = DIV_D;     // dividend left x, top of the bracket y, digit width
    ditto("16", X - 170, Y + 62, 96);
    B.stroke(g, [[X - 32, Y + 110], [X - 12, Y + 60], [X - 30, Y + 6]], { w: 6, seed: 21, color: DITTO, taper: [0.1, 0.1] });
    B.stroke(g, [[X - 30, Y + 4], [X + 4 * D + 40, Y + 2]], { w: 6, seed: 22, color: DITTO, taper: [0.05, 0.05] });
    "7248".split("").forEach((c, i) => ditto(c, X + i * D + D / 2, Y + 64, 96, { align: "center" }));
    const pen = (t: string, col: number, row: number, k = 0) => { const [x, y] = divCell(col, row); text(g, t, x, y, { size: 92, font: HAND, color: PENCIL, align: "center", alpha: 0.92, rot: (hash(col * 7 + row, k) - 0.5) * 0.08 }); };
    const rule = (c0: number, c1: number, row: number, seed: number) => B.stroke(g, [[X + c0 * D + 8, Y + 64 + row * DIV_R + 46], [X + c1 * D + D - 8, Y + 64 + row * DIV_R + 44]], { w: 5, seed, color: "rgba(85,84,92,0.85)", taper: [0.1, 0.1] });
    const smear = (cx: number, cy: number, w: number, h: number, seed: number) => {
      for (let k = 0; k < 5; k++) B.dab(g, cx + (hash(k, seed) - 0.5) * w * 0.5, cy + (hash(k, seed + 1) - 0.5) * h * 0.4, w * 0.45, h * 0.35, "rgba(150,140,140,0.13)", seed + k, hash(k, seed + 2));
    };
    // quotient row = -1 (above the bracket): 4 at col 1, 5 at col 2, 3 at col 3
    if (st >= 1) pen("4", 1, -1);
    if (st >= 2) { pen("-", -0.55, 1); pen("6", 0, 1); pen("4", 1, 1); rule(0, 1, 1, 31); }
    if (st >= 3) { pen("8", 1, 2); }
    if (st >= 4) { pen("4", 2, 2, 1); B.stroke(g, [[X + 2 * D + 46, Y + 20], [X + 2 * D + 40, Y + 64 + 2 * DIV_R - 48]], { w: 2.5, seed: 33, color: "rgba(85,84,92,0.5)" }); }
    if (st === 5) pen("6", 2, -1);                  // the wrong digit ...
    if (st >= 6) { const a = divCell(2, -1), b = divCell(2, 3); smear(a[0], a[1], 110, 120, 41); smear(b[0], b[1], 140, 110, 44); }   // ... rubbed out
    if (st >= 7) pen("5", 2, -1, 2);
    if (st >= 8) { pen("-", 0.45, 3); pen("8", 1, 3, 3); pen("0", 2, 3, 3); rule(1, 2, 3, 35); }
    if (st >= 9) { pen("4", 2, 4, 4); pen("8", 3, 4, 4); B.stroke(g, [[X + 3 * D + 46, Y + 20], [X + 3 * D + 40, Y + 64 + 4 * DIV_R - 48]], { w: 2.5, seed: 37, color: "rgba(85,84,92,0.5)" }); }
    if (st >= 10) pen("3", 3, -1, 5);
    if (st >= 11) { pen("-", 1.45, 5); pen("4", 2, 5, 6); pen("8", 3, 5, 6); rule(2, 3, 5, 39); }
    if (st >= 12) { pen("0", 3, 6, 7); B.stroke(g, [[X + 4 * D + 24, Y - 70], [X + 4 * D + 44, Y - 50], [X + 4 * D + 84, Y - 104]], { w: 5, seed: 43, color: "rgba(85,84,92,0.8)" }); }
    // problems 3 and 4, not started (the worksheet goes on and on)
    ditto("3.   936 ÷ 12 =", 70, 1262, 44);
    ditto("4.   5175 ÷ 25 =", 560, 1262, 44);
  });
};

// ---------------------------------------------------------------- the wall calendar (October 1962)
/** a hardware-store wall calendar (320 x 480 px): a brush picture of a pumpkin patch + the month grid */
export const calendar62 = () => paintTex("g05k-calendar", 320, 480, (g) => {
  g.fillStyle = "#f7f1e2"; g.fillRect(0, 0, 320, 480);
  B.fill(g, rrect(16, 16, 288, 190, 3, 2, 0.6), "#bcd8e8");
  B.fill(g, B.wobble([[16, 130], [120, 112], [304, 126], [304, 206], [16, 206]], 2, 3, true), "#9cb86a");
  B.fill(g, B.wobble([[180, 120], [180, 70], [222, 40], [264, 70], [264, 120]], 1.5, 4, true), "#c0392b");
  B.fill(g, B.wobble([[176, 72], [222, 36], [268, 72], [268, 80], [222, 46], [176, 80]], 1, 5, true), "#5a3a2a");
  for (const [x, y, r] of [[60, 170, 18], [110, 182, 14], [150, 168, 12], [240, 186, 16]] as [number, number, number][]) { B.dab(g, x, y, r, r * 0.8, "#e88a2a", x); B.stroke(g, [[x, y - r * 0.8], [x + 2, y - r - 6]], { w: 3, seed: x + 1, color: "#3a5a2a" }); }
  B.outline(g, rrect(16, 16, 288, 190, 3, 6, 0.6), { w: 2, seed: 7, color: INK, k: 0.2 });
  text(g, "OCTOBER 1962", 160, 232, { size: 30, font: DISPLAY, color: "#8a2a22", align: "center" });
  const days = ["S", "M", "T", "W", "T", "F", "S"];
  days.forEach((d, i) => text(g, d, 34 + i * 42, 266, { size: 18, font: HAND, color: "#3a2c24", align: "center" }));
  const first = new Date(1962, 9, 1).getDay();
  for (let d = 1; d <= 31; d++) {
    const k = first + d - 1, c = k % 7, r = Math.floor(k / 7);
    text(g, String(d), 34 + c * 42, 296 + r * 34, { size: 20, font: HAND, color: c === 0 ? "#b03a2e" : "#2c2018", align: "center" });
  }
  B.dab(g, 34 + ((first + 8) % 7) * 42, 296 + Math.floor((first + 8) / 7) * 34, 16, 13, "rgba(200,50,40,0)", 9);
  B.outline(g, B.blob(34 + ((first + 8) % 7) * 42, 296 + Math.floor((first + 8) / 7) * 34, 16, 13, { seed: 10, wob: 0.08 }), { w: 2.5, seed: 11, color: "#c0392b" });
});

// ---------------------------------------------------------------- 2026: the hero's paper (match cut twin of the worksheet)
/** lined school paper (768 x 1000 px) with an essay started in blue pen, `p` 0..1 written (Alpha, s16) */
const ESSAY = ["My Summer", "This summer I went to my", "grandma's house. We went", "to the lake and"];
export const essayPage = (p: number) => {
  const step = Math.round(clamp01(p) * 12);
  return paintTex(`g05k-essay-${step}`, 768, 1000, (g) => {
    g.fillStyle = "#fcfcf8"; g.fillRect(0, 0, 768, 1000);
    for (let k = 0; k < 28; k++) B.stroke(g, [[0, 120 + k * 33], [768, 120 + k * 33]], { w: 1.6, seed: k + 5, color: "rgba(120,160,210,0.75)" });
    B.stroke(g, [[110, 0], [111, 1000]], { w: 2, seed: 4, color: "rgba(215,80,80,0.75)" });
    const total = ESSAY.reduce((a, l) => a + l.length, 0);
    let left = Math.round((step / 12) * total);
    ESSAY.forEach((line, i) => {
      if (left <= 0) return;
      const s = line.slice(0, left); left -= line.length;
      text(g, s, i === 0 ? 260 : 124, i === 0 ? 96 : 120 + (2 * i) * 33 - 17, { size: i === 0 ? 50 : 44, font: HAND, color: "#2a3f8a", alpha: 0.92, rot: (i % 2 ? 0.012 : -0.01) });
    });
    // a crossed-out false start (he is not used to this)
    if (step >= 6) B.stroke(g, [[124, 120 + 8 * 33 - 17], [300, 120 + 8 * 33 - 21]], { w: 4, seed: 9, color: "#2a3f8a" });
  });
};

// ---------------------------------------------------------------- s5 insert, over his shoulder (the boy's own look:
// kidBoomer skin / crew cut / kid62 striped tee from characters/styles/extras.js, drawn with the same brush and ink)
const SKIN62 = "#f1bfa2", HAIR62 = "#b07f4e", TEE62 = "#f4efe6", STRIPE62 = "#d0453b", BLUSH62 = "#f07c6a", EAR62 = "#e9a58e";
const PENCIL_Y = "#f2c230", WOOD = "#e6c49a", FERRULE = "#c7a54a", RUBBER = "#ef8f98";
const shadeOf = (c: string) => B.mix(c, "#6a4a52", 0.24);
/** closed ink contour, heavier toward the bottom-right (the extras' ink) */
const inkC = (g: CanvasRenderingContext2D, P: Pt[], w: number, seed: number) => B.outline(g, P, { w, seed, heavy: 0.7, k: 0.62, pieces: 2, over: 0.07, color: INK, jit: 0.22 });
/** a tube between two side lines (limbs), widths at the ends */
function tube(a: Pt, b: Pt, wa: number, wb: number): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
}

/** his writing hand seen from above, lying in the table plane (1408 x 2304 px = 0.275 x 0.45 m): texture up = away from
 *  him, right = his right. kind "pencil": a #2 pencil in a writing grip, tip at HAND_TIP; "eraser": the pink eraser
 *  block under the fingertips, its centre at HAND_TIP. The forearm runs off the bottom-right corner (toward his elbow). */
export const HAND_TEX = { w: 1408, h: 2304, m: 0.275 };
export const HAND_TIP: [number, number] = [300, 300];
export const handTex = (kind: "pencil" | "eraser") => paintTex(`g05k-hand-${kind}`, HAND_TEX.w, HAND_TEX.h, (g) => {
  const T = HAND_TIP, d: Pt = [0.74, 0.67];                 // pencil direction: tip -> top end (toward his right shoulder)
  const at = (u: number, v: number): Pt => [T[0] + u * d[0] - v * d[1], T[1] + u * d[1] + v * d[0]]; // u along, v across (+v = toward his left/away)
  const W = 46;                                             // ink width (the close-up's line)
  // forearm (wrist -> off the corner) and the hand: back of the hand up, knuckles toward the tip
  const wrist = at(470, 40), elbow: Pt = [wrist[0] + 0.3 * 2100, wrist[1] + 0.95 * 2100];   // long: runs off the frame
  const arm = B.wobble(B.smooth([...tube(wrist, elbow, 250, 300)], true, 2), 2.5, 11, true);
  const handP = B.wobble(B.smooth([at(190, -95), at(300, -150), at(430, -140), at(510, -60), at(510, 120), at(420, 185), at(290, 175), at(210, 110), at(165, 10)], true, 2), 3, 12, true);
  const ang = Math.atan2(d[1], d[0]);
  const index = B.blob(...at(205, -32), 112, 44, { nTop: 2.2, nBot: 2.2, rot: ang, wob: 0.05, seed: 13, n: 60 });   // fingertip ~95 px from the tip
  const thumb = B.blob(...at(215, 70), 92, 42, { nTop: 2.2, nBot: 2.2, rot: ang - 0.55, wob: 0.05, seed: 14, n: 60 });
  // soft contact shadow on the paper (the hand rests on it)
  for (const P of [arm, handP, index]) B.fill(g, B.movePts(P, 26, 34), "rgba(70,48,44,0.16)");
  const skin = (P: Pt[], w: number, seed: number, sh = 16) => { B.fill(g, P, SKIN62); if (sh) B.flatShadow(g, P, shadeOf(SKIN62), sh, sh * 1.25); inkC(g, P, w, seed); };
  skin(arm, W, 22, 18); skin(handP, W * 0.9, 23, 14); skin(thumb, W * 0.7, 24, 0);
  // knuckle creases + the curled fingers under the hand + freckles
  for (let k = 0; k < 3; k++) B.stroke(g, [at(290 + k * 6, -128 + k * 78), at(325 + k * 6, -112 + k * 78)], { w: W * 0.32, seed: 26 + k, color: INK, taper: [0.3, 0.4] });
  B.stroke(g, [at(440, 150), at(370, 168), at(300, 160)], { w: W * 0.3, seed: 30, color: INK, taper: [0.3, 0.3] });
  B.dab(g, ...at(370, 30), 7, 6, B.mix(SKIN62, "#a0603a", 0.45), 31);
  B.dab(g, ...at(400, 60), 6, 5, B.mix(SKIN62, "#a0603a", 0.45), 32);
  if (kind === "pencil") {
    // the pencil ON TOP of the hand (it rests in the web of the thumb, its end sticks out toward his shoulder):
    // graphite tip, sharpened wood cone, yellow hex body, brass ferrule, pink eraser; the index finger over it
    const L = 600, hw = 21;
    B.fill(g, B.movePts([at(70, -hw), at(L, -hw), at(L, hw), at(70, hw)], 14, 18), "rgba(70,48,44,0.2)");
    B.fill(g, [at(70, -hw), at(L - 70, -hw), at(L - 70, hw), at(70, hw)], PENCIL_Y);
    B.stroke(g, [at(76, hw * 0.35), at(L - 72, hw * 0.35)], { w: 6, seed: 15, color: B.mix(PENCIL_Y, "#b08020", 0.5), taper: [0.05, 0.05] });
    B.fill(g, [at(0, 0), at(70, -hw), at(70, hw)], WOOD); B.fill(g, [at(0, 0), at(18, -5.5), at(18, 5.5)], "#3a3a40");
    B.fill(g, [at(L - 70, -hw - 2), at(L - 28, -hw - 2), at(L - 28, hw + 2), at(L - 70, hw + 2)], FERRULE);
    B.fill(g, B.wobble([at(L - 28, -hw), at(L + 4, -hw * 0.85), at(L + 10, 0), at(L + 4, hw * 0.85), at(L - 28, hw)], 1, 16, true), RUBBER);
    inkC(g, [at(-2, 0), at(70, -hw), at(L + 6, -hw), at(L + 12, 0), at(L + 6, hw), at(70, hw)], W * 0.5, 17);
    B.stroke(g, [at(70, -hw), at(70, hw)], { w: W * 0.3, seed: 18, color: INK });
    B.stroke(g, [at(L - 70, -hw), at(L - 70, hw)], { w: W * 0.3, seed: 19, color: INK });
    skin(index, W * 0.7, 25, 0);
  } else {
    // the pink eraser block under the fingertips (worn round at the rubbing end)
    const E = B.wobble(B.smooth([at(-60, -70), at(80, -78), at(96, -40), at(96, 40), at(80, 78), at(-60, 70), at(-78, 30), at(-78, -30)], true, 2), 2, 20, true);
    B.fill(g, B.movePts(E, 20, 26), "rgba(70,48,44,0.16)");
    B.fill(g, E, RUBBER); B.flatShadow(g, E, B.mix(RUBBER, "#a05060", 0.3), 10, 12);
    inkC(g, E, W * 0.55, 21);
    skin(index, W * 0.7, 25, 0);
  }
});

/** his head + right shoulder from behind-right ("lost profile": crew-cut back of the head, the right ear, the cheek line
 *  with blush and freckles, eyelashes looking down; the striped tee, the right arm going down to the table). Drawn for a
 *  camera behind his right shoulder; 1700 x 2200 px, the head centre at OTS_HEAD, radius OTS_R (px). His back and the
 *  right sleeve fill the bottom (the forearm on the table comes out from under the sleeve). The texture's left, right
 *  and bottom edges cut the head and body: keep them outside the frame. */
export const OTS_TEX = { w: 1700, h: 2200 };
export const OTS_HEAD: [number, number] = [190, 470];
export const OTS_R = 430;
export const otsTex = () => paintTex("g05k-ots", OTS_TEX.w, OTS_TEX.h, (g) => {
  const [cx, cy] = OTS_HEAD, R = OTS_R, W = 30;
  // body: back + right shoulder in the striped tee, the right arm (sleeve, then bare) going down to the table
  const torso = B.wobble(B.smooth([[-60, 1010], [60, 905], [200, 862], [420, 858], [620, 900], [790, 990], [900, 1120], [1000, 1400], [1100, 2300], [-60, 2300]], true, 2), 3, 40, true);
  const armA: Pt = [800, 1090], armB: Pt = [1420, 1660];
  const sleeve = B.wobble(B.smooth([...tube(armA, armB, 360, 330)], true, 2), 2.5, 41, true);  // the right sleeve, toward the table
  const upperArm = B.wobble(B.smooth(tube([1380, 1620], [1800, 2000], 260, 250), true, 2), 2.5, 42, true); // bare, to the elbow
  const stripes = (P: Pt[], seed: number, tilt = -40) => B.clip(g, P, () => { for (let y = 560; y < 2400; y += 74) B.stroke(g, [[-80, y + 14], [1800, y + tilt]], { w: 34, seed: seed + y, color: STRIPE62, taper: [0.02, 0.02], jit: 0.06 }); });
  B.fill(g, upperArm, SKIN62); B.flatShadow(g, upperArm, shadeOf(SKIN62), 14, 18); inkC(g, upperArm, W, 44);
  B.fill(g, torso, TEE62); stripes(torso, 50); B.flatShadow(g, torso, shadeOf(TEE62), 18, 22); inkC(g, torso, W, 43);
  B.fill(g, sleeve, TEE62); stripes(sleeve, 60, 420); B.flatShadow(g, sleeve, shadeOf(TEE62), 14, 18); inkC(g, sleeve, W, 45);
  B.stroke(g, B.smooth([[1290, 1800], [1420, 1690], [1520, 1520]], false, 2), { w: W * 0.8, seed: 46, color: INK, taper: [0.15, 0.15] });  // cuff
  // neck (nape) and the tee's round collar seen from behind
  const neck = B.wobble(B.smooth([[cx - 90, cy + 300], [cx + 250, cy + 290], [cx + 270, 880], [cx - 70, 885]], true, 2), 2, 47, true);
  B.fill(g, neck, SKIN62); B.flatShadow(g, neck, shadeOf(SKIN62), 0, -40); inkC(g, neck, W * 0.8, 48);
  B.stroke(g, [[cx - 110, 880], [cx + 90, 902], [cx + 300, 872]], { w: W * 0.9, seed: 49, color: INK, taper: [0.1, 0.1] });
  // the head: skin, then the crew cut over the back / top, the hairline in front of the ear and down the nape
  const head = B.blob(cx, cy, R, R * 0.98, { nTop: 2.15, nBot: 2.35, egg: -0.05, rot: 0.12, wob: 0.01, seed: 51, n: 160 });
  B.fill(g, head, SKIN62);
  const hair: Pt[] = B.smooth([[cx - R - 60, cy - R - 60], [cx + R + 60, cy - R - 60], [cx + R - 40, cy - 250], [cx + 315, cy - 120], [cx + 262, cy + 40], [cx + 238, cy + 210], [cx + 170, cy + 300], [cx + 40, cy + 345], [cx - 140, cy + 330], [cx - R - 60, cy + 300]], true, 2);
  B.clip(g, head, () => {
    B.fill(g, hair, HAIR62);
    B.flatShadow(g, hair, B.mix(HAIR62, "#4a2a1a", 0.3), 0, 26);
    // crew-cut texture: short strokes fanning from the crown (top-left)
    const r = B.rng(52), crown: Pt = [cx - 120, cy - 270];
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, rr = 60 + r() * 420, p: Pt = [crown[0] + Math.cos(a) * rr, crown[1] + Math.sin(a) * rr * 0.9];
      const q: Pt = [p[0] + Math.cos(a) * 34, p[1] + Math.sin(a) * 30];
      B.stroke(g, [p, q], { w: 7, seed: 60 + i, color: B.mix(HAIR62, "#3a2014", 0.42), taper: [0.3, 0.5] });
    }
    // cheek: blush + freckles on the visible right cheek
    B.dab(g, cx + 372, cy + 150, 52, 34, B.rgba(BLUSH62, 0.55), 53, -0.4);
    for (const [x, y] of [[cx + 352, cy + 122], [cx + 384, cy + 112], [cx + 366, cy + 160]] as Pt[]) B.dab(g, x, y, 6, 5, "#c07a5a", x);
  });
  B.stroke(g, B.smooth([[cx + 315, cy - 120], [cx + 262, cy + 40], [cx + 238, cy + 210], [cx + 170, cy + 300], [cx + 40, cy + 345], [cx - 140, cy + 330]], false, 2), { w: W * 0.45, seed: 54, color: INK, taper: [0.2, 0.3] });
  inkC(g, head, W * 1.05, 55);
  // eyelashes (he looks down at the paper) peeking past the cheek line, the tip of the nose
  for (let k = 0; k < 3; k++) B.stroke(g, [[cx + R - 26, cy + 4 + k * 17], [cx + R + 30 + k * 7, cy + 26 + k * 22]], { w: 11, seed: 56 + k, color: INK, taper: [0.15, 0.6] });
  const nose = B.blob(cx + R - 2, cy + 112, 22, 24, { wob: 0.05, seed: 59, n: 40 });
  B.fill(g, nose, SKIN62); B.stroke(g, B.arcPts(cx + R - 2, cy + 112, 22, 24, -1.3, 1.5, 20), { w: W * 0.5, seed: 61, color: INK, taper: [0.2, 0.2] });
  // the big right ear (extras earK 1.5): skin, inner curl, a warm inner shade
  const ear = B.blob(cx + 300, cy + 40, 74, 112, { nTop: 2.2, nBot: 2.0, rot: -0.18, wob: 0.03, seed: 62, n: 70 });
  B.fill(g, ear, SKIN62); B.dab(g, cx + 306, cy + 46, 40, 66, B.rgba(EAR62, 0.9), 63, -0.18);
  inkC(g, ear, W * 0.85, 64);
  B.stroke(g, B.smooth([[cx + 286, cy - 30], [cx + 318, cy - 6], [cx + 322, cy + 50], [cx + 300, cy + 96]], false, 2), { w: W * 0.45, seed: 65, color: INK, taper: [0.3, 0.4] });
});
