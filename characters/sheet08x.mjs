// Video 08 check sheets ("How did every generation ask their crush out?") -> out/sheet08x_*.png
//   groups: boomer (1962) · x86 (1986 classroom) · mill (2002) · z17 (2017) · a26 (Alpha + millennial dad 2026) · faces (close-ups)
//   Blue crosses = anchors (extras: extraAnchors(...).pts; main cast: anchors(...)); dashed = desk / seat lines.
//   usage: node sheet08x.mjs [group ...|all] [--scale 0.5]
//   dev:   DEV='[[id,outfit,variant,pose,frame,expr,opts], ["@alpha",pose,expr,opts], ...]' node sheet08x.mjs dev --scale 1
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const ALLG = ["boomer", "x86", "mill", "z17", "a26", "faces"];
const todo = new Set(want.includes("all") ? ALLG : want.length ? want : ["boomer"]);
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




const WILT = { colors: { wilted: true } };
if (todo.has("boomer")) save("sheet08x_boomer.png", [
  row("1962 teenBoomer (outfit teen62): walkFlowers 0-3 (nervous), knock 0 / 1, freeze (gulp)", [
    ["teenBoomer", "teen62", 0, "walkFlowers", 0, "nervous"], ["teenBoomer", "teen62", 0, "walkFlowers", 1, "nervous"], ["teenBoomer", "teen62", 0, "walkFlowers", 2, "nervous"], ["teenBoomer", "teen62", 0, "walkFlowers", 3, "nervous"],
    ["teenBoomer", "teen62", 0, "knock", 0, "nervous"], ["teenBoomer", "teen62", 0, "knock", 1, "hopeful"], ["teenBoomer", "teen62", 0, "freeze", 0, "gulp"]], SC ?? 0.5),
  row("1962 teenBoomer: sofaFlowers 0 / 1 (polite nod -> glazed, wilted), dad62 doorOpen (judge / stern), armchairTalk 0 / 1 (delighted / excited)", [
    ["teenBoomer", "teen62", 0, "sofaFlowers", 0, "shySmile"], ["teenBoomer", "teen62", 0, "sofaFlowers", 1, "glazed", WILT], ["teenBoomer", "teen62", 0, "walkFlowers", 0, "sad", WILT],
    ["dad62", "dad1962", 0, "doorOpen", 0, "judge"], ["dad62", "dad1962", 0, "doorOpen", 0, "stern"], ["dad62", "dad1962", 0, "armchairTalk", 0, "delighted"], ["dad62", "dad1962", 0, "armchairTalk", 1, "excited"]], SC ?? 0.5),
  row("1962 crush62 (outfit teen62g): stairsWave 0 / 1 (hopeful -> sad), stand", [
    ["crush62", "teen62g", 0, "stairsWave", 0, "hopeful"], ["crush62", "teen62g", 0, "stairsWave", 1, "hopeful"], ["crush62", "teen62g", 0, "stairsWave", 1, "sad"], ["crush62", "teen62g", 0, "stand", 0, "sad"]], SC ?? 0.5),
]);
if (todo.has("x86")) save("sheet08x_x86.png", [
  row("1986 teenX (outfit teen86): deskWrite 0 / 1 (nervous), deskPass 0 / 1 (hopeful), deskHope, sink 0 / 1 (mortified)", [
    ["teenX", "teen86", 0, "deskWrite", 0, "nervous"], ["teenX", "teen86", 0, "deskWrite", 1, "nervous"], ["teenX", "teen86", 0, "deskPass", 0, "hopeful"], ["teenX", "teen86", 0, "deskPass", 1, "hopeful"],
    ["teenX", "teen86", 0, "deskHope", 0, "hopeful"], ["teenX", "teen86", 0, "sink", 0, "mortified"], ["teenX", "teen86", 0, "sink", 1, "mortified"]], SC ?? 0.5),
  row("1986 crushX (outfit teen86b): deskRead 0 / 1 (shock -> shySmile), deskBlush (embarrassed); teach85 (teacher1985): snatchNote 0 / 1 (stern), readNote 0 / 1 (deadpan, readers)", [
    ["crushX", "teen86b", 0, "deskRead", 0, "shock"], ["crushX", "teen86b", 0, "deskRead", 1, "shySmile"], ["crushX", "teen86b", 0, "deskBlush", 0, "embarrassed"],
    ["teach85", "teacher1985", 0, "snatchNote", 0, "stern"], ["teach85", "teacher1985", 0, "snatchNote", 1, "stern"], ["teach85", "teacher1985", 0, "readNote", 0, "deadpan"], ["teach85", "teacher1985", 0, "readNote", 1, "judge"]], SC ?? 0.5),
  row("1986 classmates (video 04 kids in kid84 / kid99): laughPoint 0 / 1 (laugh)", [
    ["boyCurly", "kid84", 1, "laughPoint", 0, "laugh"], ["girlPony", "kid84", 2, "laughPoint", 1, "laugh"], ["boyRed", "kid84", 3, "laughPoint", 0, "laugh"], ["girlBraids", "kid84", 4, "laughPoint", 1, "laugh"],
    ["teenA", "kid84", 0, "laughPoint", 0, "laugh"], ["teenD", "kid84", 2, "laughPoint", 1, "laugh"], ["crushX", "teen86b", 1, "stand", 0, "neutral"]], SC ?? 0.5),
]);
if (todo.has("mill")) save("sheet08x_mill.png", [
  row("2002 teenMill (outfit teen02): typeCRT 0 / 1 (hopeful), despairCRT 0 / 1 (despair / shock); mom02 phoneEarChat 0 / 1 (chatty)", [
    ["teenMill", "teen02", 0, "typeCRT", 0, "hopeful"], ["teenMill", "teen02", 0, "typeCRT", 1, "hopeful"], ["teenMill", "teen02", 0, "despairCRT", 0, "despair"], ["teenMill", "teen02", 0, "despairCRT", 1, "shock"],
    ["mom02", "mom2002", 0, "phoneEarChat", 0, "chatty"], ["mom02", "mom2002", 0, "phoneEarChat", 1, "chatty"], ["teenMill", "teen02", 0, "stand", 0, "hopeful"]], SC ?? 0.5),
]);
const BLZ = { colors: { blanket: "#5a6a8a" } };
if (todo.has("z17")) save("sheet08x_z17.png", [
  row("2017 teenZ (bed: outfit pj17z, colors.blanket): bedPhone 0 / 1 (hopeful), bedCheck 0 / 1 / 2 (tired, sad, stone), stand (teen17z)", [
    ["teenZ", "pj17z", 0, "bedPhone", 0, "hopeful", BLZ], ["teenZ", "pj17z", 0, "bedPhone", 1, "hopeful", BLZ], ["teenZ", "pj17z", 0, "bedCheck", 0, "tired", BLZ], ["teenZ", "pj17z", 0, "bedCheck", 1, "sad", BLZ],
    ["teenZ", "pj17z", 0, "bedCheck", 2, "stone", BLZ], ["teenZ", "pj17z", 0, "bedPhone", 0, "stone", BLZ], ["teenZ", "teen17z", 0, "stand", 0, "neutral"]], SC ?? 0.5),
]);
if (todo.has("a26")) save("sheet08x_a26.png", [
  row("2026 Alpha (main cast, seated cross-legged, tablet back to us): tabletHold, tabletType / B, sendSquint, cheerTablet", [
    ["@alpha", "tabletHold", "proud"], ["@alpha", "tabletHold", "smug"], ["@alpha", "tabletType", "smug"], ["@alpha", "tabletTypeB", "smug"], ["@alpha", "sendSquint", "squeezeHope"], ["@alpha", "cheerTablet", "happy"], ["@alpha", "cheerTablet", "laugh"]], SC ?? 0.5),
  row("2026 her dad = millennial in the armchair, glasses down the nose: armchairTablet (close) / armchairTabletB (arm's length)", [
    ["@millennial", "armchairTablet", "confused"], ["@millennial", "armchairTablet", "squint"], ["@millennial", "armchairTabletB", "squint"], ["@millennial", "armchairTabletB", "confused"], ["@millennial", "armchairTablet", "shock"]], SC ?? 0.5),
]);
if (todo.has("faces")) save("sheet08x_faces.png", [
  closeRow("close-ups: the askers (kid face -> teen) and 1962", [["kidBoomer", "kid62", 0, "stand", 0, "neutral"], ["teenBoomer", "teen62", 0, "knock", 0, "nervous"], ["teenBoomer", "teen62", 0, "freeze", 0, "gulp"], ["teenBoomer", "teen62", 0, "sofaFlowers", 1, "glazed"], ["dad62", "dad1962", 0, "doorOpen", 0, "judge"], ["dad62", "dad1962", 0, "armchairTalk", 0, "delighted"], ["crush62", "teen62g", 0, "stairsWave", 1, "sad"]], SC ?? 0.5),
  closeRow("close-ups: 1986", [["kidX", "kid84", 0, "stand", 0, "neutral"], ["teenX", "teen86", 0, "deskWrite", 1, "nervous"], ["teenX", "teen86", 0, "deskHope", 0, "hopeful"], ["teenX", "teen86", 0, "sink", 0, "mortified"], ["crushX", "teen86b", 0, "deskRead", 1, "shySmile"], ["teach85", "teacher1985", 0, "readNote", 1, "deadpan"], ["boyCurly", "kid84", 1, "laughPoint", 0, "laugh"]], SC ?? 0.5),
  closeRow("close-ups: 2026", [["@alpha", "tabletHold", "proud"], ["@alpha", "tabletType", "smug"], ["@alpha", "sendSquint", "squeezeHope"], ["@alpha", "cheerTablet", "happy"], ["@millennial", "armchairTablet", "confused"], ["@millennial", "armchairTabletB", "squint"]], SC ?? 0.5),
  closeRow("close-ups: 2002 / 2017", [["kidMill", "kid02", 0, "stand", 0, "neutral"], ["teenMill", "teen02", 0, "typeCRT", 0, "hopeful"], ["teenMill", "teen02", 0, "despairCRT", 0, "despair"], ["mom02", "mom2002", 0, "phoneEarChat", 1, "chatty"], ["kidZ", "kid17", 0, "stand", 0, "neutral"], ["teenZ", "pj17z", 0, "bedPhone", 0, "hopeful", BLZ], ["teenZ", "teen17z", 0, "stand", 0, "stone"]], SC ?? 0.5),
]);
if (todo.has("dev")) { // DEV='[["kidBoomer","kid62",0,"bedCough",0,"fakeCough"], ...]' node sheet08x.mjs dev --scale 1.1
  const list = JSON.parse(process.env.DEV || "[]");
  if (process.env.CLOSE) save("sheet08x_dev.png", [closeRow("dev close", list, SC ?? 1.4)]);
  else save("sheet08x_dev.png", [row("dev", list, SC ?? 1.1)]);
}
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
