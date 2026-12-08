// Video 03 check sheets: kids, era adults, animals, scale -> out/sheet03x_*.png
//   kids    : every kid / teen (cols) x neutral / happy / shock (full body) + close-ups of the new expressions,
//             then every new pose / frame (cols) x the four cast kids + generic kids (rows)
//   adults  : the era adults (+ other people in the era outfits, colour variants) x their poses
//   animals : beagle + pigeon, every pose / frame, also the far tier
//   scale   : kids next to adult extras and the beagle (+ pigeon) on one ground at true size, 0.25 m grid
// usage: node sheet03x.mjs [kids|adults|animals|scale|all ...] [--scale 0.4]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const todo = new Set(want.length && !want.includes("all") ? want : ["kids", "adults", "animals", "scale"]);
const X = await import(`./styles/extras.js?t=${Date.now()}`);
const AN = await import(`./styles/animals.js?t=${Date.now()}`);
const BG = X.meta.bg, CW = 300, CH = 520, HH = 300, INK = "#2c1a12", MPU = 0.0046;

const CAST = ["kidBoomer", "kidX", "kidMill", "kidZ"];
const KIDS = [...CAST, "jenPerm", "jenPigtails", "jenPuffs", "jenBangs", "boy62a", "boy62b", "boy02", "girl17", "teenA", "teenB", "teenC", "teenD", "teenE", "teenF"];
const ERA = { kidBoomer: "kid62", boy62a: "kid62", boy62b: "kid62", kidX: "kid84", jenPerm: "kid84", jenPigtails: "kid84", jenPuffs: "kid84", jenBangs: "kid84", kidMill: "kid02", boy02: "kid02", kidZ: "kid17", girl17: "kid17" };
const outfitOf = (id) => ERA[id] || "teen17party";
const variantOf = (id) => (CAST.includes(id) ? 0 : 1 + (KIDS.indexOf(id) % 4));
const NEW_POSES = ["run", "whistle", "yellCupped", "holdBall", "dropBall", "sitRoof", "sitGamepad", "sitGamepadBag", "hidePhone", "danceSelfie", "jumpRope", "skate", "phoneEar", "tapFingers", "waveBig", "bmx", "bmxStop"];
const POSE_FRAMES = NEW_POSES.flatMap((p) => Array.from({ length: X.POSE_FRAMES[p] }, (_, f) => [p, f]));
const POSE_EXPR = { run: "happy", whistle: ["neutral", "puff"], yellCupped: "yell", holdBall: "shock", dropBall: "shock", sitRoof: "happy", sitGamepad: "grin", sitGamepadBag: "grin", hidePhone: ["neutral", "wink"], danceSelfie: "happy", jumpRope: "happy", skate: "happy", phoneEar: "bored", tapFingers: "bored", waveBig: "happy", bmx: "happy", bmxStop: "uhoh" };
const exprFor = (pose, f) => { const e = POSE_EXPR[pose] || "neutral"; return Array.isArray(e) ? e[f % e.length] : e; };
const NEW_EXPRS = ["wink", "yell", "puff", "grin", "uhoh", "chew"];

function label(g, text, size = 13) {
  g.font = `bold ${size}px sans-serif`;
  const w = g.measureText(text).width + 10;
  g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(4, 4, w, size + 6);
  g.fillStyle = INK; g.fillText(text, 9, size + 5);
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
/** one block: title band, column titles, rows x cols of cells (draw(g, row, col, i, j)) -> canvas at scale */
function block({ title, rows, cols, w = CW, h = CH, draw, scale, colLabel = (c) => String(c.label ?? c), rowLabel }) {
  const BAND = 30, W = cols.length * w, H = BAND * 2 + rows.length * h;
  const cv = createCanvas(Math.round(W * scale), Math.round(H * scale)), g = cv.getContext("2d");
  g.scale(scale, scale); g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
  g.fillStyle = INK; g.font = "bold 22px sans-serif"; g.fillText(title, 8, 23);
  g.font = "bold 16px sans-serif";
  cols.forEach((c, j) => g.fillText(colLabel(c), j * w + 8, BAND + 21));
  rows.forEach((r, i) => cols.forEach((c, j) => { g.save(); g.translate(j * w, BAND * 2 + i * h); draw(g, r, c, i, j); g.restore(); }));
  return cv;
}
/** stack blocks vertically into one sheet */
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
const m = (id, pose = "stand", frame = 0) => ((500 - X.extraInfo(id, pose, frame).crownY) * MPU).toFixed(2);

if (todo.has("kids")) {
  const s = SC ?? 0.36;
  const A = block({ title: "video 03 kids & teens (era outfits): neutral / happy / shock — sole-to-crown in m", rows: ["neutral", "happy", "shock"], cols: KIDS, scale: s,
    colLabel: (id) => `${id} ${m(id)}`,
    draw: cnt((g, expr, id) => full(g, { id, outfit: outfitOf(id), pose: "stand", expr, colors: X.variantColors(outfitOf(id), variantOf(id)) }, `${outfitOf(id)} · ${expr}`)) });
  const B = block({ title: "new expressions (close-ups)", rows: NEW_EXPRS, cols: KIDS, h: HH, scale: s,
    draw: cnt((g, expr, id) => closeUp(g, { id, outfit: outfitOf(id), pose: "stand", expr, colors: X.variantColors(outfitOf(id), variantOf(id)) }, expr)) });
  const half = Math.ceil(POSE_FRAMES.length / 2), PK = [...CAST, "jenPigtails", "boy62b", "girl17", "teenC"];
  const poseBlock = (list, title) => block({ title, rows: PK, cols: list, scale: s, colLabel: ([p, f]) => `${p}${X.POSE_FRAMES[p] > 1 ? " " + f : ""}`,
    draw: cnt((g, id, [pose, frame]) => full(g, { id, outfit: outfitOf(id), pose, frame, expr: exprFor(pose, frame), colors: X.variantColors(outfitOf(id), variantOf(id)) }, `${id}`)) });
  save("sheet03x_kids.png", [A, B, poseBlock(POSE_FRAMES.slice(0, half), "new poses (1/2): cast kids + generic kids"), poseBlock(POSE_FRAMES.slice(half), "new poses (2/2)")]);
}

if (todo.has("adults")) {
  const s = SC ?? 0.42;
  const ADULT_POSES = [["stand", 0, "neutral"], ["stand", 0, "happy"], ["stand", 0, "shock"], ["whistle", 0, "neutral"], ["whistle", 1, "puff"], ["yellCupped", 0, "yell"], ["yellCupped", 1, "yell"], ["phoneEar", 0, "bored"], ["tapFingers", 0, "bored"], ["tapFingers", 1, "bored"], ["waveBig", 0, "happy"], ["waveBig", 1, "happy"], ["run", 1, "uhoh"]];
  const ADULTS = [["dad62", "dad1962"], ["mom84", "mom1984"], ["mom02", "mom2002"], ["manGlasses", "dad1962"], ["womanCurly", "mom1984"], ["womanBlonde", "mom2002"]];
  const A = block({ title: "video 03 era adults: dad1962 / mom1984 / mom2002 (+ other people in the era outfits) x poses", rows: ADULTS, cols: ADULT_POSES, scale: s,
    colLabel: ([p, f, e]) => `${p}${X.POSE_FRAMES[p] > 1 ? " " + f : ""} ${e}`,
    draw: cnt((g, [id, outfit], [pose, frame, expr], i) => full(g, { id, outfit, pose, frame, expr, colors: X.variantColors(outfit, i >= 3 ? 1 : 0) }, `${id} ${m(id)}m`)) });
  const VAR = ["dad1962", "mom1984", "mom2002", "kid62", "kid84", "kid02", "kid17", "teen17party"];
  const who = { dad1962: "dad62", mom1984: "mom84", mom2002: "mom02", kid62: "boy62a", kid84: "jenBangs", kid02: "boy02", kid17: "girl17", teen17party: "teenD" };
  const B = block({ title: "outfit colour variants (variantColors(outfit, v))", rows: VAR, cols: [0, 1, 2, 3, 4], scale: s * 0.8, colLabel: (v) => `variant ${v}`,
    draw: cnt((g, outfit, v) => { if (v >= X.OUTFIT_VARIANTS[outfit]) { g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, CW, CH); return; } full(g, { id: who[outfit], outfit, pose: "stand", colors: X.variantColors(outfit, v) }, `${outfit} v${v}`); }) });
  save("sheet03x_adults.png", [A, B]);
}

if (todo.has("animals")) {
  const s = SC ?? 0.9, AC = AN.ANIMAL_CELL;
  const cells = AN.ANIMALS.flatMap((kind) => AN.ANIMAL_POSES[kind].flatMap((pose) => Array.from({ length: AN.ANIMAL_FRAMES[kind][pose] }, (_, f) => [kind, pose, f])));
  const draw = (g, [kind, pose, frame], det = 1) => {
    g.fillStyle = BG; g.fillRect(2, 2, AC.w - 4, AC.h - 4);
    g.save(); g.beginPath(); g.rect(2, 2, AC.w - 4, AC.h - 4); g.clip();
    g.fillStyle = "rgba(60,77,140,0.12)"; g.fillRect(2, AC.sole, AC.w - 4, 2);
    AN.drawAnimal(g, { kind, pose, frame, detail: det }); n++;
    label(g, `${kind} ${pose}${AN.ANIMAL_FRAMES[kind][pose] > 1 ? " " + frame : ""}${det ? "" : " (far)"}`);
    g.restore();
  };
  const per = 6, rowsA = [];
  for (let i = 0; i < cells.length; i += per) rowsA.push(cells.slice(i, i + per));
  const A = block({ title: "video 03 animals (cell 300x300, ground y 285): beagle 0.38 m at the shoulder, pigeon 0.32 m long", rows: rowsA, cols: [0, 1, 2, 3, 4, 5], w: AC.w, h: AC.h, scale: s, colLabel: () => "",
    draw: (g, row, j) => { if (row[j]) draw(g, row[j]); else { g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, AC.w, AC.h); } } });
  const B = block({ title: "far tier (detail 0)", rows: [0], cols: [["beagle", "stand", 0], ["beagle", "run", 1], ["beagle", "sit", 0], ["pigeon", "idle", 0], ["pigeon", "headL", 0], ["pigeon", "fluff", 0]], w: AC.w, h: AC.h, scale: s * 0.6, colLabel: () => "",
    draw: (g, r, c) => draw(g, c, 0) });
  save("sheet03x_animals.png", [A, B]);
}

if (todo.has("scale")) { // everyone on one ground at true size (MPU), a 0.25 m grid
  const PX = SC ?? 260, Hm = 2.0; // px per metre
  const line = [["dad62", "dad1962"], ["mom84", "mom1984"], ["kidBoomer", "kid62"], ["boy62a", "kid62", 1], ["kidX", "kid84"], ["jenPigtails", "kid84", 2], ["kidMill", "kid02"], ["boy02", "kid02", 1], ["kidZ", "kid17"], ["girl17", "kid17", 1], ["teenA", "teen17party"], ["teenB", "teen17party", 1], ["mom02", "mom2002"], ["manYoung", "casual"]];
  const stepM = 0.62, Wm = line.length * stepM + 2.2, W = Math.round(Wm * PX), H = Math.round((Hm + 0.2) * PX), gy = Math.round(Hm * PX);
  const cv = createCanvas(W, H), g = cv.getContext("2d");
  g.fillStyle = "#f3e5c8"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(60,77,140,0.25)"; g.lineWidth = 1; g.font = "bold 14px sans-serif"; g.fillStyle = "rgba(60,77,140,0.8)";
  for (let hm = 0; hm <= Hm + 0.001; hm += 0.25) { const y = gy - hm * PX; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(`${hm.toFixed(2)} m`, 4, y - 3); }
  g.fillStyle = "rgba(60,77,140,0.35)"; g.fillRect(0, gy, W, 3);
  line.forEach(([id, outfit, v = 0], i) => {
    const k = MPU * PX, cx = (0.9 + i * stepM) * PX;
    g.save(); g.translate(cx - 150 * k, gy - 500 * k); g.scale(k, k);
    X.drawExtra(g, { id, outfit, pose: "stand", expr: "neutral", colors: X.variantColors(outfit, v) }); n++;
    g.restore();
    g.fillStyle = INK; g.font = "bold 13px sans-serif"; g.fillText(`${id} ${m(id)}`, cx - 40, gy + 22);
  });
  for (const [kind, pose, xm] of [["beagle", "stand", line.length * stepM + 1.0], ["pigeon", "idle", line.length * stepM + 1.75]]) {
    const I = AN.animalInfo(kind, pose, 0), k = I.mpu * PX, cx = xm * PX;
    g.save(); g.translate(cx - 150 * k, gy - AN.ANIMAL_CELL.sole * k); g.scale(k, k); AN.drawAnimal(g, { kind, pose }); g.restore(); n++;
    g.fillStyle = INK; g.fillText(`${kind} ${((AN.ANIMAL_CELL.sole - I.topY) * I.mpu).toFixed(2)} m top`, cx - 50, gy + 22);
  }
  g.fillStyle = INK; g.font = "bold 18px sans-serif"; g.fillText("video 03 scale check: true sizes on one ground (grid 0.25 m)", 8, 22);
  const url = new URL("./out/sheet03x_scale.png", import.meta.url);
  fs.writeFileSync(url, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(url.pathname).replace(/^\/([A-Z]:)/, "$1"), `${W}x${H}`);
}
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
