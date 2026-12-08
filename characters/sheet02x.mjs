// Video 02 check sheets for the extras (styles/extras.js) -> out/sheet02x_*.png
//   people : every outfit (rows) x every person (cols), standing, neutral
//   poses  : every pose / frame (rows) x every person (cols) in a fitting outfit
//   expr   : head close-ups, every person (rows) x expressions + blink + glance
//   far    : the far crowd tier as the engine draws it (detail 0 at 1/4 size), every outfit x person
//   outfits: one sheet per outfit, every pose / frame (rows) x every person (cols)  -> sheet02x_<outfit>.png
// usage: node sheet02x.mjs [people|poses|expr|far|outfits|all ...] [--scale 0.5]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const todo = new Set(want.length && !want.includes("all") ? want : ["people", "poses", "expr", "far", "outfits"]);
const X = await import(`./styles/extras.js?t=${Date.now()}`);
const BG = X.meta.bg, CW = 300, CH = 520, HH = 300, BAND = 26, LABEL = 34;
const POSE_FRAMES = X.EXTRA_POSES.flatMap((p) => Array.from({ length: X.POSE_FRAMES[p] }, (_, f) => [p, f]));
const POSE_OUTFIT = { stand: "casual", raiseHand: "general", glanceL: "general", glanceR: "suit", handOnHeart: "fan", holdIcedCoffee: "winter", phoneUp: "party", holdTablet: "casual", djDecks: "dj", moonwalk: "fan", yogaTree: "yoga", yogaWarrior: "yoga", yogaDog: "yoga", sitRelax: "pajamas" };
const POSE_EXPR = { raiseHand: "awkward", glanceL: "awkward", glanceR: "awkward", handOnHeart: "happy", djDecks: "happy", phoneUp: "blank", holdTablet: "blank", sitRelax: "happy", moonwalk: "happy", yogaTree: "neutral", yogaDog: "neutral" };

function label(g, text, size = 13) {
  g.font = `bold ${size}px sans-serif`;
  const w = g.measureText(text).width + 10;
  g.fillStyle = "rgba(255,255,255,0.78)"; g.fillRect(4, 4, w, size + 6);
  g.fillStyle = "#2c1a12"; g.fillText(text, 9, size + 5);
}
function full(g, opts, text) {
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, CH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, CH - 4); g.clip();
  g.fillStyle = "rgba(60,77,140,0.12)"; g.fillRect(2, 500, CW - 4, 2);
  X.drawExtra(g, opts);
  if (text) label(g, text);
  g.restore();
}
function closeUp(g, opts, text) {
  const hb = X.extraInfo(opts.id, opts.pose, opts.frame).head, k = (HH * 0.8) / (2.7 * hb.r);
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, HH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.save(); g.translate(CW / 2, HH / 2 + 12); g.scale(k, k); g.translate(-hb.cx, -hb.cy);
  X.drawExtra(g, opts);
  g.restore(); if (text) label(g, text); g.restore();
}
/** a grid sheet: rows x cols of cells, row titles in a left band, column titles on top */
function sheet(file, { rows, cols, h, draw, scale, title }) {
  const W = LABEL * 0 + cols.length * CW, H = BAND + BAND + rows.length * h;
  const cv = createCanvas(Math.round(W * scale), Math.round(H * scale)), g = cv.getContext("2d");
  g.scale(scale, scale); g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#2c1a12"; g.font = "bold 18px sans-serif"; g.fillText(title, 8, 19);
  g.font = "bold 15px sans-serif";
  cols.forEach((c, j) => g.fillText(String(c.label ?? c), j * CW + 8, BAND + 18));
  rows.forEach((r, i) => cols.forEach((c, j) => {
    g.save(); g.translate(j * CW, BAND * 2 + i * h);
    draw(g, r, c, i, j);
    g.restore();
  }));
  fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
  const url = new URL(`./out/${file}`, import.meta.url);
  fs.writeFileSync(url, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(url.pathname).replace(/^\/([A-Z]:)/, "$1"), `${cv.width}x${cv.height}`);
}
const t0 = Date.now(); let n = 0;
const cnt = (fn) => (...a) => { n++; return fn(...a); };

if (todo.has("people")) sheet("sheet02x_people.png", {
  title: "extras: outfits (rows) x people (cols), stand, neutral", rows: X.OUTFITS, cols: X.EXTRA_IDS, h: CH, scale: SC ?? 0.5,
  draw: cnt((g, outfit, id) => full(g, { id, outfit, pose: "stand", expr: "neutral" }, `${outfit}`)),
});
if (todo.has("poses")) sheet("sheet02x_poses.png", {
  title: "extras: poses / frames (rows) x people (cols)", rows: POSE_FRAMES, cols: X.EXTRA_IDS, h: CH, scale: SC ?? 0.4,
  draw: cnt((g, [pose, frame], id, i, j) => {
    const outfit = POSE_OUTFIT[pose] || "casual", expr = POSE_EXPR[pose] || "neutral";
    full(g, { id, outfit, pose, frame, expr, colors: X.variantColors(outfit, j) }, `${pose}${X.POSE_FRAMES[pose] > 1 ? " " + frame : ""} · ${outfit}`);
  }),
});
if (todo.has("expr")) {
  const cols = [...X.EXTRA_EXPRS.map((e) => ({ label: e, o: { expr: e } })), { label: "blink", o: { expr: "neutral", blink: 1 } }, { label: "glanceL", o: { expr: "awkward", pose: "glanceL" } }, { label: "glanceR", o: { expr: "neutral", pose: "glanceR" } }, { label: "lit (phone)", o: { expr: "blank", pose: "phoneUp" } }];
  sheet("sheet02x_expr.png", {
    title: "extras: expressions (close-ups)", rows: X.EXTRA_IDS, cols, h: HH, scale: SC ?? 0.5,
    draw: cnt((g, id, c, i) => closeUp(g, { id, outfit: i % 2 ? "suit" : "casual", pose: "stand", ...c.o }, `${id}`)),
  });
}
if (todo.has("far")) { // the far tier: detail 0 drawn at 1/4 size, then shown 2x (what the crowd atlas holds)
  const k = 0.25, cw = CW * k, ch = CH * k, Z = 2, cols = X.EXTRA_IDS.length, rows = X.OUTFITS.length + 2;
  const cv = createCanvas(cols * cw * Z, rows * ch * Z + 30), g = cv.getContext("2d");
  g.fillStyle = "#9cb07a"; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = "#2c1a12"; g.font = "bold 16px sans-serif"; g.fillText("far tier (detail 0, 1/4 size, shown 2x): outfits + moonwalk 0 + yogaDog", 6, 20);
  const cell = createCanvas(cw, ch), cg = cell.getContext("2d");
  const rowsDef = [...X.OUTFITS.map((o) => ({ outfit: o, pose: "stand" })), { outfit: "fan", pose: "moonwalk" }, { outfit: "yoga", pose: "yogaDog" }];
  rowsDef.forEach((r, i) => X.EXTRA_IDS.forEach((id, j) => {
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, cw, ch);
    cg.setTransform(k, 0, 0, k, 0, 0);
    X.drawExtra(cg, { id, ...r, expr: "neutral", detail: 0, colors: X.variantColors(r.outfit, j) }); n++;
    g.imageSmoothingEnabled = true;
    g.drawImage(cell, j * cw * Z, 30 + i * ch * Z, cw * Z, ch * Z);
  }));
  const url = new URL("./out/sheet02x_far.png", import.meta.url);
  fs.writeFileSync(url, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(url.pathname).replace(/^\/([A-Z]:)/, "$1"));
}
if (todo.has("outfits")) for (const outfit of X.OUTFITS) sheet(`sheet02x_${outfit}.png`, {
  title: `extras in "${outfit}": poses / frames (rows) x people (cols)`, rows: POSE_FRAMES, cols: X.EXTRA_IDS, h: CH, scale: SC ?? 0.3,
  draw: cnt((g, [pose, frame], id) => full(g, { id, outfit, pose, frame, expr: POSE_EXPR[pose] || "neutral" }, `${pose}${X.POSE_FRAMES[pose] > 1 ? " " + frame : ""}`)),
});
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
