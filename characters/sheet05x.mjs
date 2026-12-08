// Video 05 check sheets ("How every generation did homework") -> out/sheet05x_*.png
//   kids   : kidBoomer at the 1962 kitchen table, kidX at the card catalog, kid84 walkers hugging the red book, kidMill
//            2006 (queue / CRT / the report), kidZ 2017 (phone over the sheet, with / without phone), the kid26 class
//            writing (4 variants), close-ups of the new expressions
//   adults : dad62, the new librarian86 (+ outfit variants), teach07 handBack, teach17 eyebrow, teach26 sofa / laptop / basket
//   alpha  : the new Alpha poses (inkcolor.js) with anchors and seat / desk lines
//   match  : Alpha penWrite <-> kidBoomer writeHand (the match cut): side by side + an overlay aligned on desk line and head
// Blue crosses = anchors (extraAnchors(...).pts / inkcolor anchors), dashed = seat / desk line.
// usage: node sheet05x.mjs [kids|adults|alpha|match|all ...] [--scale 0.4]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const todo = new Set(want.length && !want.includes("all") ? want : ["kids", "adults", "alpha", "match"]);
const X = await import(`./styles/extras.js?t=${Date.now()}`);
const I = await import(`./styles/inkcolor.js?t=${Date.now()}`);
const { GENS } = await import("./gens.js");
const ALPHA = GENS.find((q) => q.id === "alpha");
const BG = X.meta.bg, CW = 300, CH = 520, HH = 300, INK = "#2c1a12", MPU = 0.0046;

function label(g, text, size = 13) {
  g.font = `bold ${size}px sans-serif`;
  const w = g.measureText(text).width + 10;
  g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(4, 4, w, size + 6);
  g.fillStyle = INK; g.fillText(text, 9, size + 5);
}
function cross(g, p, k, lineY) {
  g.beginPath(); g.moveTo(p[0] - 5, p[1]); g.lineTo(p[0] + 5, p[1]); g.moveTo(p[0], p[1] - 5); g.lineTo(p[0], p[1] + 5); g.stroke();
  if (lineY) { g.setLineDash([4, 4]); g.beginPath(); g.moveTo(20, p[1]); g.lineTo(280, p[1]); g.stroke(); g.setLineDash([]); }
}
function cell(g, fn, text) {
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, CH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, CH - 4); g.clip();
  g.fillStyle = "rgba(60,77,140,0.12)"; g.fillRect(2, 500, CW - 4, 2);
  fn();
  if (text) label(g, text);
  g.restore();
}
/** extras cell with its anchors */
function full(g, opts, text, marks = true) {
  cell(g, () => {
    X.drawExtra(g, opts);
    if (!marks) return;
    const A = X.extraAnchors(opts.id, opts.pose, opts.frame || 0);
    g.strokeStyle = "rgba(0,150,255,0.85)"; g.lineWidth = 2;
    for (const [k, p] of Object.entries(A.pts || {})) if (p) cross(g, p, k, k === "desk" || k === "seat");
  }, text);
}
/** Alpha (inkcolor) cell with its anchors and seat line */
function alphaCell(g, pose, expr, text) {
  cell(g, () => {
    I.drawCharacter(g, ALPHA, { pose, expr });
    const A = I.anchors(ALPHA, pose) || {}, sy = I.seatY(ALPHA, pose);
    g.strokeStyle = "rgba(0,150,255,0.85)"; g.lineWidth = 2;
    for (const [k, p] of Object.entries(A)) if (Array.isArray(p)) cross(g, p, k, k === "desk");
    if (sy != null) cross(g, [150, sy], "seat", true);
  }, text);
}
function closeUp(g, opts, text) {
  const hb = X.extraInfo(opts.id, opts.pose, opts.frame).head, k = (HH * 0.8) / (2.7 * hb.r);
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, HH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.save(); g.translate(CW / 2, HH / 2 + 12); g.scale(k, k); g.translate(-hb.cx, -hb.cy);
  X.drawExtra(g, opts);
  g.restore(); if (text) label(g, text); g.restore();
}
function block({ title, rows, cols, w = CW, h = CH, draw, scale, colLabel = (c) => String(c.label ?? c) }) {
  const BAND = 30, W = cols.length * w, H = BAND * 2 + rows.length * h;
  const cv = createCanvas(Math.round(W * scale), Math.round(H * scale)), g = cv.getContext("2d");
  g.scale(scale, scale); g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
  g.fillStyle = INK; g.font = "bold 22px sans-serif"; g.fillText(title, 8, 23);
  g.font = "bold 16px sans-serif";
  cols.forEach((c, j) => g.fillText(colLabel(c), j * w + 8, BAND + 21));
  rows.forEach((r, i) => cols.forEach((c, j) => { g.save(); g.translate(j * w, BAND * 2 + i * h); draw(g, r, c, i, j); g.restore(); }));
  return cv;
}
function save(file, blocks) {
  const W = Math.max(...blocks.map((b) => b.width)), H = blocks.reduce((s, b) => s + b.height + 12, 0);
  const cv = createCanvas(W, H), g = cv.getContext("2d");
  g.fillStyle = "#d8cfbf"; g.fillRect(0, 0, W, H);
  let y = 0; for (const b of blocks) { g.drawImage(b, 0, y); y += b.height + 12; }
  fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
  const url = new URL(`./out/${file}`, import.meta.url);
  fs.writeFileSync(url, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(url.pathname).replace(/^\/([A-Z]:)/, "$1"), `${W}x${H}`);
}
const t0 = Date.now(); let n = 0;
const cnt = (fn) => (...a) => { n++; return fn(...a); };
const look = (id, outfit, v = 0) => ({ id, outfit, colors: X.variantColors(outfit, v) });
/** a row of [id, outfit, variant, pose, frame, expr, extra opts] cells */
const row = (title, list, scale) => block({ title, rows: [0], cols: list, scale, colLabel: ([id, , , pose, f]) => `${pose}${X.POSE_FRAMES[pose] > 1 ? " " + f : ""}`,
  draw: cnt((g, _r, [id, outfit, v, pose, frame, expr, o]) => full(g, { ...look(id, outfit, v), pose, frame, expr, ...(o || {}) }, `${id} · ${expr}${o?.look != null ? " look " + o.look : ""}`)) });

if (todo.has("kids")) {
  const s = SC ?? 0.36;
  const B62 = ["kidBoomer", "kid62", 0];
  const A = row("kidBoomer 1962 kitchen table (kid62 v0): copyBook / writeHand (pencil = pts.pencil, top = pts.pencilTop, pts.book) · headOnBook · lookUpScared · countFingers · flipPages (pts.page)", [
    [...B62, "copyBook", 0, "focus"], [...B62, "copyBook", 1, "focus"], [...B62, "writeHand", 0, "neutral"], [...B62, "writeHand", 1, "sad"], [...B62, "headOnBook", 0, "despair"],
    [...B62, "lookUpScared", 0, "terrified"], [...B62, "countFingers", 0, "tired"], [...B62, "countFingers", 1, "tired"], [...B62, "flipPages", 0, "worried"], [...B62, "flipPages", 1, "worried"]], s);
  const B = row("kidX 1986 (kid84 v0): catalogFlip 0-2 (pts.hand = fingertips, pts.cards / pts.drawer; no drawer drawn) · jawDrop · kid84 walkers hugBook 0-3 (red book, pts.book)", [
    ["kidX", "kid84", 0, "catalogFlip", 0, "determined"], ["kidX", "kid84", 0, "catalogFlip", 1, "determined"], ["kidX", "kid84", 0, "catalogFlip", 2, "determined"], ["kidX", "kid84", 0, "jawDrop", 0, "gape"],
    ["boyCurly", "kid84", 1, "hugBook", 0, "smug"], ["girlBraids", "kid84", 3, "hugBook", 1, "happy"], ["boyRed", "kid84", 2, "hugBook", 2, "smug"], ["girlPony", "kid84", 4, "hugBook", 3, "happy"]], s);
  const M = ["kidMill", "kid02", 0], Z = ["kidZ", "kid17", 0];
  const C = row("kidMill 2006 (kid02 v0): queueStand 0/1 (backpack) · crtSit 0/1 (frame 1 = click, pts.mouse) · paperSad 0 = report / 1 = hands only (pts.paper) — kidZ 2017: phoneOverSheet / phoneOverSheetNone (pts.phone) — queueStand on other kids", [
    [...M, "queueStand", 0, "bored"], [...M, "queueStand", 1, "bored"], [...M, "crtSit", 0, "relief"], [...M, "crtSit", 1, "smug"], [...M, "paperSad", 0, "sad"], [...M, "paperSad", 1, "sad"],
    [...Z, "phoneOverSheet", 0, "relief"], [...Z, "phoneOverSheet", 1, "smirk"], [...Z, "phoneOverSheetNone", 0, "smirk"], [...Z, "phoneOverSheetNone", 1, "relief"], ["girlShort", "kid07", 1, "queueStand", 0, "bored"], ["boyBlond", "kid07", 2, "queueStand", 1, "bored"]], s);
  const CLASS = [["girl17", "kid26", 1], ["boyBlond", "kid26", 2], ["girlBraids", "kid26", 3], ["boyCurly", "kid26", 4], ["girlShort", "kid26", 5], ["jenPuffs", "kid26", 0]];
  const PW = [[0, "focus"], [1, "bored"], [2, "bored"], [3, "neutral"], ["sitSeat", "neutral"]];
  const D = block({ title: "kid26 class: penWrite frames 0-3 = 4 writing variants (0 writer L, 1 lefty, 2 head on the fist, 3 hunched; pts.pen) — last column sitSeat (same soles / seat)", rows: CLASS, cols: PW, scale: s,
    colLabel: ([f, e]) => (f === "sitSeat" ? "sitSeat 0 (reference)" : `penWrite ${f} · ${e}`),
    draw: cnt((g, [id, outfit, v], [f, expr]) => full(g, { ...look(id, outfit, v), pose: f === "sitSeat" ? "sitSeat" : "penWrite", frame: f === "sitSeat" ? 0 : f, expr }, id)) });
  const NEW = ["focus", "despair", "tired", "determined", "gape", "shush", "relief", "smirk", "eyebrow", "deadpan", "deadpanDown", "asleep", "worried"];
  const CU = [["kidBoomer", "kid62", 0], ["kidX", "kid84", 0], ["kidMill", "kid02", 0], ["kidZ", "kid17", 0], ["girlBraids", "kid26", 3], ["librarian86", "librarian1986", 0], ["teach17", "teacher2017", 0], ["teach26", "teacher2026", 0]];
  const E = block({ title: "new expressions (close-ups): " + NEW.join(" "), rows: NEW, cols: CU, h: HH, scale: s, colLabel: ([id]) => id,
    draw: cnt((g, expr, [id, outfit, v]) => closeUp(g, { ...look(id, outfit, v), pose: "stand", expr }, expr)) });
  save("sheet05x_kids.png", [A, B, C, D, E]);
}

if (todo.has("adults")) {
  const s = SC ?? 0.4;
  const A = row("dad62 armsCrossed · librarian86 (NEW, outfit librarian1986) stand / shush · teach07 handBack 0 (sheet, pts.paper) / 1 (let go) · teach17 sitDesk + eyebrow / deadpanDown", [
    ["dad62", "dad1962", 0, "armsCrossed", 0, "stern"], ["librarian86", "librarian1986", 0, "stand", 0, "neutral"], ["librarian86", "librarian1986", 0, "stand", 0, "stern"], ["librarian86", "librarian1986", 0, "shush", 0, "shush"],
    ["teach07", "teacher2007", 0, "handBack", 0, "stern"], ["teach07", "teacher2007", 0, "handBack", 1, "stern"],
    ["teach17", "teacher2017", 0, "sitDesk", 0, "deadpanDown"], ["teach17", "teacher2017", 0, "sitDesk", 0, "eyebrow", { look: 0 }], ["teach17", "teacher2017", 0, "sitDesk", 0, "eyebrow", { look: 0.9 }]], s);
  const B = row("teach26 2026: sofaDoze 0 / 1 (zz) · laptopSit (no laptop drawn; pts.keys = keyboard, lit face) · basketHold (gadget basket, pts.basket)", [
    ["teach26", "teacher2026", 0, "sofaDoze", 0, "asleep"], ["teach26", "teacher2026", 0, "sofaDoze", 1, "asleep"], ["teach26", "teacher2026", 0, "laptopSit", 0, "deadpan"],
    ["teach26", "teacher2026", 0, "laptopSit", 0, "deadpanDown"], ["teach26", "teacher2026", 0, "basketHold", 0, "neutral"], ["teach26", "teacher2026", 0, "basketHold", 0, "stern"]], s);
  const C = block({ title: "librarian1986 colour variants (variantColors) · librarian86 shush at 5 m reading size (detail 0)", rows: [0], cols: [0, 1, 2, "far"], scale: s, colLabel: (v) => (v === "far" ? "detail 0" : `variant ${v}`),
    draw: cnt((g, _r, v) => full(g, { ...look("librarian86", "librarian1986", v === "far" ? 0 : v), pose: v === "far" ? "shush" : "stand", expr: v === "far" ? "shush" : "neutral", detail: v === "far" ? 0 : 1 }, `librarian1986 ${v}`, false)) });
  save("sheet05x_adults.png", [A, B, C]);
}

if (todo.has("alpha")) {
  const s = SC ?? 0.4;
  const COLS = [["penWrite", "confused"], ["penWrite", "sigh"], ["penWriteB", "sad"], ["penStare", "confused"], ["handsBehindHead", "smug"], ["bedBall", "deadpan"], ["bedBallB", "proud"], ["deskLaptop", "neutral"]];
  const A = block({ title: "Alpha (inkcolor.js) video 05 poses — desk line = anchors.desk (cell y 440 like deskLaptop), seat = seatY; bedBall: back on the bed at y 500, ball = anchors.ball", rows: [0], cols: COLS, scale: s,
    colLabel: ([p, e]) => `${p} · ${e}`,
    draw: cnt((g, _r, [pose, expr]) => alphaCell(g, pose, expr, pose === "deskLaptop" ? "reference: deskLaptop" : `alpha ${pose}`)) });
  save("sheet05x_alpha.png", [A]);
}

if (todo.has("match")) { // the match cut: Alpha penWrite <-> kidBoomer writeHand
  const s = SC ?? 0.5;
  const kid = { ...look("kidBoomer", "kid62", 0), pose: "writeHand", frame: 0, expr: "neutral" };
  const KA = X.extraAnchors("kidBoomer", "writeHand", 0), AA = I.anchors(ALPHA, "penWrite");
  // fit the kid onto Alpha: same desk line, same head-centre height above it, pencil point on the pen point (x)
  const k = (AA.desk[1] - AA.head[1]) / (KA.pts.desk[1] - KA.head.cy);
  const tx = AA.pen[0] - KA.pts.pencil[0] * k, ty = AA.desk[1] - KA.pts.desk[1] * k;
  const cols = ["alpha", "kid", "overlay"];
  const A = block({ title: `match cut: kid x${k.toFixed(3)}, moved (${tx.toFixed(1)}, ${ty.toFixed(1)}) onto Alpha (desk line, head, pen x)`,
    rows: [0], cols, scale: s, colLabel: (c) => c,
    draw: cnt((g, _r, c) => {
      if (c === "alpha") return alphaCell(g, "penWrite", "confused", "alpha penWrite");
      if (c === "kid") return full(g, kid, "kidBoomer writeHand 0");
      cell(g, () => {
        I.drawCharacter(g, ALPHA, { pose: "penWrite", expr: "confused" });
        g.save(); g.globalAlpha = 0.55; g.translate(tx, ty); g.scale(k, k); X.drawExtra(g, kid); g.restore();
        g.strokeStyle = "rgba(0,150,255,0.85)"; g.lineWidth = 2; cross(g, AA.desk, "desk", true); cross(g, AA.pen, "pen");
      }, "overlay (kid at 55%)");
    }) });
  save("sheet05x_match.png", [A]);
}
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
