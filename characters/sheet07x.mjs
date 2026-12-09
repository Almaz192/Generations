// Video 07 check sheets ("How did every generation fake being sick?") -> out/sheet07x_*.png
//   groups: beds (hook coughs) · boomer (1962) · x86 (1986) · mill (2001) · z17 (2017) · a26 (2026) · faces (close-ups)
//   Blue crosses = anchors (extras: extraAnchors(...).pts; main cast: anchors(...)); dashed = desk / seat lines.
//   usage: node sheet07x.mjs [group ...|all] [--scale 0.5]
//   dev:   DEV='[[id,outfit,variant,pose,frame,expr,opts], ["@alpha",pose,expr,opts], ...]' node sheet07x.mjs dev --scale 1
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const ALLG = ["beds", "boomer", "x86", "mill", "z17", "a26", "faces"];
const todo = new Set(want.includes("all") ? ALLG : want.length ? want : ["beds"]);
const X = await import(`./styles/extras.js?t=${Date.now()}`);
const I = await import(`./styles/inkcolor.js?t=${Date.now()}`);
const { GENS } = await import("./gens.js");
const ALPHA = GENS.find((q) => q.id === "alpha"), GEN = (id) => GENS.find((q) => q.id === id);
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
/** main-cast (inkcolor) cell with its anchors and seat line */
function mainCell(g, gen, pose, expr, opts, text) {
  cell(g, () => {
    I.drawCharacter(g, gen, { pose, expr, ...(opts || {}) });
    const A = I.anchors(gen, pose) || {}, sy = I.seatY(gen, pose);
    g.strokeStyle = "rgba(0,150,255,0.85)"; g.lineWidth = 2;
    for (const [k, p] of Object.entries(A)) if (Array.isArray(p)) cross(g, p, k, k === "desk");
    if (sy != null) cross(g, [150, sy], "seat", true);
  }, text);
}
function closeUp(g, opts, text, zoom = 2.7, dyc = 0) {
  const hb = X.extraInfo(opts.id, opts.pose, opts.frame).head, k = (HH * 0.8) / (zoom * hb.r);
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, HH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.save(); g.translate(CW / 2, HH / 2 + 12); g.scale(k, k); g.translate(-hb.cx, -hb.cy - dyc);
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
const isMain = (e) => typeof e[0] === "string" && e[0].startsWith("@");
const row = (title, list, scale) => block({ title, rows: [0], cols: list, scale,
  colLabel: (e) => isMain(e) ? e[1] : `${e[3]}${X.POSE_FRAMES[e[3]] > 1 ? " " + e[4] : ""}`,
  draw: cnt((g, _r, e) => {
    if (isMain(e)) { const [gid, pose, expr, o] = e; return mainCell(g, GEN(gid.slice(1)), pose, expr, o, `${gid.slice(1)} · ${expr}`); }
    const [id, outfit, v, pose, frame, expr, o] = e; full(g, { ...look(id, outfit, v, o?.colors), pose, frame, expr, ...(o || {}) }, `${id} · ${expr}`);
  }) });
/** head close-up of a main-cast pose */
function mainClose(g, gen, pose, expr, opts, text, zoom = 2.4) {
  const hb = I.headBox(gen, { pose }), k = (HH * 0.8) / (zoom * hb.r);
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, HH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.save(); g.translate(CW / 2, HH / 2 + 12); g.scale(k, k); g.translate(-hb.cx, -hb.cy);
  I.drawCharacter(g, gen, { pose, expr, ...(opts || {}) });
  g.restore(); if (text) label(g, text); g.restore();
}
const closeRow = (title, list, scale) => block({ title, rows: [0], cols: list, w: CW, h: HH, scale,
  colLabel: (e) => isMain(e) ? e[1] : `${e[3]} ${e[4]}`,
  draw: cnt((g, _r, e) => {
    if (isMain(e)) { const [gid, pose, expr, o] = e; return mainClose(g, GEN(gid.slice(1)), pose, expr, o, `${gid.slice(1)} · ${expr}`); }
    const [id, outfit, v, pose, frame, expr, o] = e; closeUp(g, { ...look(id, outfit, v, o?.colors), pose, frame, expr, ...(o || {}) }, `${id} · ${expr}`);
  }) });




// era pajamas: variant 0 of pj62 / pj86 / pj01 / pj17; blankets per era (the 3D bedspread is A's, this is the lap blanket in the card)
const BL = { e62: "#8a3f3a", e86: "#3f7f8a", e01: "#5a6fb0", e17: "#9a8a7a", e26: "#4a5470" };
const PJ26 = { top: "#8fb6e0", pants: "#8fb6e0", blanket: BL.e26 };
if (todo.has("beds")) save("sheet07x_beds.png", [
  row("hook: bedCough (0 / 1) with fakeCough, then sneaky (look 1) - kidBoomer 1962, kidX 1986", [
    ["kidBoomer", "pj62", 0, "bedCough", 0, "fakeCough", { colors: { blanket: BL.e62 } }], ["kidBoomer", "pj62", 0, "bedCoughTicks", 1, "fakeCough", { colors: { blanket: BL.e62 } }], ["kidBoomer", "pj62", 0, "bedCough", 0, "sneaky", { look: 1, colors: { blanket: BL.e62 } }],
    ["kidX", "pj86", 0, "bedCough", 0, "fakeCough", { colors: { blanket: BL.e86 } }], ["kidX", "pj86", 0, "bedCoughTicks", 1, "fakeCough", { colors: { blanket: BL.e86 } }], ["kidX", "pj86", 0, "bedCough", 0, "sneaky", { look: 1, colors: { blanket: BL.e86 } }]], SC ?? 0.5),
  row("hook: kidMill 2001, kidZ 2017", [
    ["kidMill", "pj01", 0, "bedCough", 0, "fakeCough", { colors: { blanket: BL.e01 } }], ["kidMill", "pj01", 0, "bedCoughTicks", 1, "fakeCough", { colors: { blanket: BL.e01 } }], ["kidMill", "pj01", 0, "bedCough", 0, "sneaky", { look: 1, colors: { blanket: BL.e01 } }],
    ["kidZ", "pj17", 0, "bedCough", 0, "fakeCough", { colors: { blanket: BL.e17 } }], ["kidZ", "pj17", 0, "bedCoughTicks", 1, "fakeCough", { colors: { blanket: BL.e17 } }], ["kidZ", "pj17", 0, "bedCough", 0, "sneaky", { look: 1, colors: { blanket: BL.e17 } }]], SC ?? 0.5),
  row("hook: Alpha 2026 (pajamas + bedhead) bedCough / bedCoughB / sneaky", [
    ["@alpha", "bedCough", "fakeCough", { colors: PJ26, bedhead: true }], ["@alpha", "bedCoughB", "fakeCough", { colors: PJ26, bedhead: true }], ["@alpha", "bedCough", "sneaky", { colors: PJ26, bedhead: true, look: 1 }],
    ["@alpha", "bedCough", "fakeCough", { colors: PJ26 }]], SC ?? 0.5),
]);
if (todo.has("boomer")) save("sheet07x_boomer.png", [
  row("1962 kidBoomer: bedThermo 0 (sly) / 1 (uhoh), bedThermoEmpty (anchors thermo + thermoTip), coatLunch 0 / 1", [
    ["kidBoomer", "pj62", 0, "bedThermo", 0, "sly", { colors: { blanket: BL.e62 } }], ["kidBoomer", "pj62", 0, "bedThermo", 1, "uhoh", { colors: { blanket: BL.e62 } }], ["kidBoomer", "pj62", 0, "bedThermoEmpty", 0, "sly", { colors: { blanket: BL.e62 } }],
    ["kidBoomer", "pj62", 0, "bedCough", 0, "terrified", { colors: { blanket: BL.e62 } }], ["kidBoomer", "coat62", 0, "coatLunch", 0, "sad"], ["kidBoomer", "coat62", 0, "coatLunch", 1, "sad"]], SC ?? 0.5),
  row("1962 mom62: readThermo (eyebrow / deadpan), checkBreath 0 / 1 (anchor hand), pointOut", [
    ["mom62", "mom1962", 0, "readThermo", 0, "eyebrow"], ["mom62", "mom1962", 0, "readThermo", 1, "deadpan"], ["mom62", "mom1962", 0, "checkBreath", 0, "deadpan"], ["mom62", "mom1962", 0, "checkBreath", 1, "eyebrow"],
    ["mom62", "mom1962", 0, "pointOut", 0, "stern"], ["mom62", "mom1962", 0, "pointOut", 1, "stern"]], SC ?? 0.5),
]);
if (todo.has("x86")) save("sheet07x_x86.png", [
  row("1986 kidX (latchkey on the string): standBowl 0 / 1, writeNote 0 / 1 (desk + pen), proudLean", [
    ["kidX", "pj86", 0, "standBowl", 0, "neutral"], ["kidX", "pj86", 0, "standBowl", 1, "bored"], ["kidX", "pj86", 0, "writeNote", 0, "concentrate"], ["kidX", "pj86", 0, "writeNote", 1, "concentrate"],
    ["kidX", "pj86", 0, "proudLean", 0, "smug"], ["kidX", "kid84", 0, "proudLean", 0, "smug"]], SC ?? 0.5),
]);
if (todo.has("mill")) save("sheet07x_mill.png", [
  row("2001 kidMill: bedDryer 0 (off, sly) / 1 (on, squintHot), bedDryerHide 0 / 1 (alarmed), bedWeak (fakeSick / sly)", [
    ["kidMill", "pj01", 0, "bedDryer", 0, "sly", { colors: { blanket: BL.e01 } }], ["kidMill", "pj01", 0, "bedDryer", 1, "squintHot", { colors: { blanket: BL.e01 } }], ["kidMill", "pj01", 0, "bedDryerHide", 0, "alarmed", { colors: { blanket: BL.e01 } }],
    ["kidMill", "pj01", 0, "bedDryerHide", 1, "alarmed", { colors: { blanket: BL.e01 } }], ["kidMill", "pj01", 0, "bedWeak", 0, "fakeSick", { colors: { blanket: BL.e01 } }], ["kidMill", "pj01", 0, "bedWeak", 0, "sly", { look: 0.6, colors: { blanket: BL.e01 } }]], SC ?? 0.5),
  row("2001 mom02: doorThermo 0 / 1 (knowing), feelForehead 0 / 1 (anchor hand: worried, ouch)", [
    ["mom02", "mom2002", 0, "doorThermo", 0, "knowing"], ["mom02", "mom2002", 0, "doorThermo", 1, "knowing"], ["mom02", "mom2002", 0, "feelForehead", 0, "worried"], ["mom02", "mom2002", 0, "feelForehead", 0, "ouch"],
    ["mom02", "mom2002", 0, "feelForehead", 1, "worried"], ["mom02", "mom2002", 0, "feelForehead", 1, "ouch"]], SC ?? 0.5),
]);
const XHOME = { top: "#a98fb8", tee: "#ece6f0", pants: "#7d86a8", shoe: "#d9c3a5", sole: "#a8906c" };
if (todo.has("z17")) save("sheet07x_z17.png", [
  row("2017 kidZ: bedScroll 0 / 1 (neutral / bored / smug), bedShrug", [
    ["kidZ", "pj17", 0, "bedScroll", 0, "neutral", { colors: { blanket: BL.e17 } }], ["kidZ", "pj17", 0, "bedScroll", 1, "bored", { colors: { blanket: BL.e17 } }], ["kidZ", "pj17", 0, "bedScroll", 0, "smug", { colors: { blanket: BL.e17 } }],
    ["kidZ", "pj17", 0, "bedShrug", 0, "bored", { colors: { blanket: BL.e17 } }], ["kidZ", "pj17", 0, "bedShrug", 0, "smug", { colors: { blanket: BL.e17 } }]], SC ?? 0.5),
  row("2017 Mom = main cast x in home clothes (colors): doorMug, shrugMug, walk / walkB", [
    ["@x", "doorMug", "deadpan", { colors: XHOME }], ["@x", "doorMug", "judge", { colors: XHOME }], ["@x", "shrugMug", "meh", { colors: XHOME }], ["@x", "walk", "deadpan", { colors: XHOME }], ["@x", "walkB", "deadpan", { colors: XHOME }]], SC ?? 0.5),
]);
if (todo.has("a26")) save("sheet07x_a26.png", [
  row("2026 Alpha in bed (pajamas, bedhead): bedLaptop (mischievous / smug), bedLaptopB, bedLaptopUp (shock), bedLaptop (despair), bedWave / B", [
    ["@alpha", "bedLaptop", "mischievous", { colors: PJ26 }], ["@alpha", "bedLaptopB", "smug", { colors: PJ26 }], ["@alpha", "bedLaptopUp", "shock", { colors: PJ26 }], ["@alpha", "bedLaptop", "despair", { colors: PJ26, bedhead: true }],
    ["@alpha", "bedWave", "despair", { colors: PJ26, bedhead: true }], ["@alpha", "bedWaveB", "deadpan", { colors: PJ26, bedhead: true }]], SC ?? 0.5),
  row("2026 mom26: doorNo 0 / 1 (stern), callTalk 0 / 1 / 2, callTalk + aiSmile (the AI copy)", [
    ["mom26", "mom2026", 0, "doorNo", 0, "stern"], ["mom26", "mom2026", 0, "doorNo", 1, "stern"], ["mom26", "mom2026", 0, "callTalk", 0, "neutral"], ["mom26", "mom2026", 0, "callTalk", 1, "happy"],
    ["mom26", "mom2026", 0, "callTalk", 2, "neutral"], ["mom26", "mom2026", 0, "callTalk", 1, "aiSmile"]], SC ?? 0.5),
  row("2026 secretary26 (office desk): deskMonitor 0 / 1 (the nod), deskClick 0 / 1; classmates = existing kids in kid26", [
    ["secretary26", "secretary2026", 0, "deskMonitor", 0, "neutral"], ["secretary26", "secretary2026", 0, "deskMonitor", 1, "happy"], ["secretary26", "secretary2026", 0, "deskClick", 0, "neutral"], ["secretary26", "secretary2026", 0, "deskClick", 1, "happy"],
    ["boyCurly", "kid26", 1, "stand", 0, "happy"], ["girlPony", "kid26", 2, "stand", 0, "bored"]], SC ?? 0.5),
]);
if (todo.has("faces")) save("sheet07x_faces.png", [
  closeRow("close-ups: hook coughs + sneaky", [["kidBoomer", "pj62", 0, "bedCough", 0, "fakeCough"], ["kidX", "pj86", 0, "bedCough", 0, "sneaky", { look: 1 }], ["kidMill", "pj01", 0, "bedCough", 1, "fakeCough"], ["kidZ", "pj17", 0, "bedCough", 0, "sneaky", { look: 1 }], ["@alpha", "bedCough", "fakeCough", { colors: PJ26, bedhead: true }], ["@alpha", "bedCough", "sneaky", { colors: PJ26, bedhead: true, look: 1 }]], SC ?? 0.5),
  closeRow("close-ups: 1962 / 1986", [["kidBoomer", "pj62", 0, "bedThermo", 0, "sly"], ["kidBoomer", "pj62", 0, "bedThermo", 1, "uhoh"], ["mom62", "mom1962", 0, "readThermo", 0, "eyebrow"], ["mom62", "mom1962", 0, "checkBreath", 0, "deadpan"], ["kidX", "pj86", 0, "writeNote", 0, "concentrate"], ["kidX", "pj86", 0, "proudLean", 0, "smug"]], SC ?? 0.5),
  closeRow("close-ups: 2001 / 2017", [["kidMill", "pj01", 0, "bedDryer", 0, "squintHot"], ["kidMill", "pj01", 0, "bedDryerHide", 0, "alarmed"], ["kidMill", "pj01", 0, "bedWeak", 0, "fakeSick"], ["mom02", "mom2002", 0, "doorThermo", 0, "knowing"], ["mom02", "mom2002", 0, "feelForehead", 0, "ouch"], ["kidZ", "pj17", 0, "bedScroll", 0, "bored"]], SC ?? 0.5),
  closeRow("close-ups: 2017 / 2026", [["@x", "shrugMug", "meh", { colors: XHOME }], ["@alpha", "bedLaptop", "mischievous", { colors: PJ26 }], ["@alpha", "bedLaptopUp", "shock", { colors: PJ26 }], ["@alpha", "bedWave", "despair", { colors: PJ26, bedhead: true }], ["mom26", "mom2026", 0, "doorNo", 0, "stern"], ["mom26", "mom2026", 0, "callTalk", 1, "aiSmile"]], SC ?? 0.5),
]);
if (todo.has("dev")) { // DEV='[["kidBoomer","kid62",0,"bedCough",0,"fakeCough"], ...]' node sheet07x.mjs dev --scale 1.1
  const list = JSON.parse(process.env.DEV || "[]");
  if (process.env.CLOSE) save("sheet07x_dev.png", [closeRow("dev close", list, SC ?? 1.4)]);
  else save("sheet07x_dev.png", [row("dev", list, SC ?? 1.1)]);
}
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
