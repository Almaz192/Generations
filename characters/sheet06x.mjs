// Video 06 check sheets ("What did every generation ask Santa for?") -> out/sheet06x_*.png
//   boomer : kidBoomer 1962 (TV on the rug, box, kit parts, potato) + mom62 at the stove
//   cube   : kidX / kid84 / dad81 with the colour cube
//   (more groups below as they are drawn)
// Blue crosses = anchors (extraAnchors(...).pts). usage: node sheet06x.mjs [group ...] [--scale 0.4]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const todo = new Set(want.length && !want.includes("all") ? want : ["boomer"]);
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
const look = (id, outfit, v = 0, colors) => ({ id, outfit, colors: { ...X.variantColors(outfit, v), ...(colors || {}) } });
/** a row of [id, outfit, variant, pose, frame, expr, extra opts] cells */
const row = (title, list, scale) => block({ title, rows: [0], cols: list, scale, colLabel: ([id, , , pose, f]) => `${pose}${X.POSE_FRAMES[pose] > 1 ? " " + f : ""}`,
  draw: cnt((g, _r, [id, outfit, v, pose, frame, expr, o]) => full(g, { ...look(id, outfit, v, o?.colors), pose, frame, expr, ...(o || {}) }, `${id} · ${expr}`)) });


if (todo.has("boomer")) {
  const s = SC ?? 0.4, B = ["kidBoomer", "kid62", 0];
  const A = row("kidBoomer 1962: tvSit 0-2 (awe / excited / plead) · openBox 0-1 (joy / confused; pts.box) · holdPart 0-3 (eyes / nose / mouth / empty)", [
    [...B, "tvSit", 0, "awe"], [...B, "tvSit", 1, "excited"], [...B, "tvSit", 2, "plead"], [...B, "openBox", 0, "joy"], [...B, "openBox", 1, "confused"],
    [...B, "holdPart", 0, "happy"], [...B, "holdPart", 1, "happy"], [...B, "holdPart", 2, "happy"], [...B, "holdPart", 3, "confused"]], s);
  const C = row("kidBoomer: grabPotato 0-1 (mischievous) · holdPotatoFace 0-1 (proud) — mom62 stoveTurn 0-1 (judge)", [
    [...B, "grabPotato", 0, "mischievous"], [...B, "grabPotato", 1, "mischievous"], [...B, "holdPotatoFace", 0, "proud"], [...B, "holdPotatoFace", 1, "proud"],
    ["mom62", "mom1962", 0, "stoveTurn", 0, "neutral"], ["mom62", "mom1962", 0, "stoveTurn", 1, "judge"], ["mom62", "mom1962", 1, "stand", 0, "happy"]], s);
  save("sheet06x_boomer.png", [A, C]);
}

//@@GROUPS@@
if (todo.has("cube")) {
  const s = SC ?? 0.55, X1 = ["kidX", "kid81", 0], BR = ["boyCurly", "kid81", 1], D81 = ["dad81", "dad1981", 0];
  const A = row("kidX 1981 (kid81 sweater): cubeTwist 0-2 (frustrated -> angry) · cubePeel 0-1 (sly) · cubeShow (smug) — kid84 brother cubeTry 0-1 (squint) — dad81 cubeTry / giveUp 0-1", [
    [...X1, "cubeTwist", 0, "frustrated"], [...X1, "cubeTwist", 1, "frustrated"], [...X1, "cubeTwist", 2, "angry"], [...X1, "cubePeel", 0, "sly"], [...X1, "cubePeel", 1, "sly"], [...X1, "cubeShow", 0, "smug"],
    [...BR, "cubeTry", 0, "squint"], [...BR, "cubeTry", 1, "confused"], [...D81, "cubeTry", 0, "confused"], [...D81, "giveUp", 0, "worried"], [...D81, "giveUp", 1, "awkward"]], s);
  save("sheet06x_cube.png", [A]);
}
if (todo.has("main")) { // inkcolor cast: Alpha giftPotato / tabletDream, Grandpa (boomer) readLetter / glassesOff / giveGift, Gen X mom on the sofa
  const sc = SC ?? 0.55, G = (id) => GENS.find((q) => q.id === id), XM = { top: "#b8322e", tee: "#f3ead6" };
  const cells = [
    ["alpha", "giftPotato", "confused"], ["alpha", "giftPotato", "awkwardSilent"], ["alpha", "tabletDream", "serene"], ["alpha", "tabletDream", "happy"],
    ["boomer", "readLetter", "confused", XM], ["boomer", "readLetter", "shock", XM], ["boomer", "glassesOff", "shock", XM], ["boomer", "giveGift", "proud", XM], ["boomer", "giveGift", "happy", XM],
    ["x", "couchPhone", "shock"], ["x", "sit", "shock"]];
  const A = block({ title: "inkcolor cast: Alpha giftPotato / tabletDream — Grandpa readLetter / glassesOff / giveGift — Gen X mom on the sofa (shock)", rows: [0], cols: cells, scale: sc, colLabel: ([id, pose]) => `${id} ${pose}`,
    draw: cnt((g, _r, [id, pose, expr, colors]) => cell(g, () => {
      I.drawCharacter(g, G(id), { pose, expr, colors });
      const An = I.anchors(G(id), pose) || {}, sy = I.seatY(G(id), pose);
      g.strokeStyle = "rgba(0,150,255,0.85)"; g.lineWidth = 2;
      for (const [k, p] of Object.entries(An)) if (Array.isArray(p)) cross(g, p, k, k === "desk");
      if (sy != null) cross(g, [150, sy], "seat", true);
    }, `${id} · ${expr}`)) });
  save("sheet06x_main.png", [A]);
}
if (todo.has("dev")) { // DEV='[["kidBoomer","kid62",0,"openBox",0,"joy"], ...]' node sheet06x.mjs dev --scale 1.1
  const list = JSON.parse(process.env.DEV || "[]");
  save("sheet06x_dev.png", [row("dev", list, SC ?? 1.1)]);
}
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
