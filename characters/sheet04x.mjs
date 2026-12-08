// Video 04 check sheets ("What Schools Banned"): school kids, school adults, scale -> out/sheet04x_*.png
//   kids   : era kids (cols) x neutral / happy / shock, close-ups of the new expressions, every new kid pose / frame
//            (cols) x the cast kids + generic kids (rows), era outfit colour variants
//   adults : principal, barber, six era teachers x stand / expressions / their poses, teacher outfit colour variants
//   scale  : kids next to the teachers on one ground at true size, 0.25 m grid
// usage: node sheet04x.mjs [kids|adults|scale|all ...] [--scale 0.4]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), SC = si >= 0 ? Number(args[si + 1]) : null;
const want = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const todo = new Set(want.length && !want.includes("all") ? want : ["kids", "adults", "scale"]);
const X = await import(`./styles/extras.js?t=${Date.now()}`);
const BG = X.meta.bg, CW = 300, CH = 520, HH = 300, INK = "#2c1a12", MPU = 0.0046;

// who wears what (variant 0 = our cast kid in that era)
const KIDS = [["kidBoomerMop", "kid68", 0], ["kidBoomerCut", "kid68", 0], ["kidX", "kid84", 0], ["kidMill", "kid99", 0], ["kidZ", "kid07", 0],
  ["boy62a", "kid68", 1], ["boyBuzz", "kid68", 2], ["girlPony", "kid68", 1], ["jenBangs", "kid68", 2], ["girlShort", "kid68", 3],
  ["boyCurly", "kid84", 1], ["boyRed", "kid84", 2], ["girlBraids", "kid84", 3],
  ["boy02", "kid99", 1], ["boyBlond", "kid99", 2], ["boyBuzz", "kid99", 3], ["boyRed", "kid99", 4],
  ["girlCurly", "kid07", 1], ["boyCurly", "kid07", 3],
  ["girl17", "kid26", 1], ["boyBlond", "kid26", 2], ["girlBraids", "kid26", 3], ["boyCurly", "kid26", 4], ["girlShort", "kid26", 5], ["jenPuffs", "kid26", 0]];
const ADULTS = [["principal68", "suit", 1], ["barber68", "barber1968", 0], ["teach68", "teacher1968", 0], ["teach85", "teacher1985", 0],
  ["teach99", "teacher1999", 0], ["teach07", "teacher2007", 0], ["teach17", "teacher2017", 0], ["teach26", "teacher2026", 0]];
const KID_POSES = ["barberChair", "fanCards", "ewRecoil", "beg", "binderOpen", "traderShout", "offerCard", "heelysGlide", "spinner", "sitSpinner", "handOver", "sitTable", "sitTableTurn", "sitDesk"];
const ADULT_POSES = ["pointAway", "snipScissors", "rulerCheck", "snatch", "sweepIn", "holdMug", "holdTablet", "sitDesk"];
const POSE_EXPR = { barberChair: "squeeze", fanCards: "smug", ewRecoil: "ew", beg: "plead", binderOpen: "happy", traderShout: "yell", offerCard: "blank", heelysGlide: "happy",
  spinner: "grin", sitSpinner: "blank", handOver: "sad", sitTable: "awkward", sitTableTurn: "terrified", sitDesk: "neutral",
  pointAway: "stern", snipScissors: "neutral", rulerCheck: "stern", snatch: "stern", sweepIn: "stern", holdMug: "neutral", holdTablet: "neutral" };
const frames = (list) => list.flatMap((p) => Array.from({ length: X.POSE_FRAMES[p] }, (_, f) => [p, f]));
const NEW_EXPRS = ["ew", "squeeze", "smug", "terrified", "stern", "sad", "plead"];

function label(g, text, size = 13) {
  g.font = `bold ${size}px sans-serif`;
  const w = g.measureText(text).width + 10;
  g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(4, 4, w, size + 6);
  g.fillStyle = INK; g.fillText(text, 9, size + 5);
}
/** full cell; marks: anchors to show as small crosses (seat / desk / prop points) */
function full(g, opts, text, marks = false) {
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, CH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, CH - 4); g.clip();
  g.fillStyle = "rgba(60,77,140,0.12)"; g.fillRect(2, 500, CW - 4, 2);
  X.drawExtra(g, opts);
  if (marks) {
    const A = X.extraAnchors(opts.id, opts.pose, opts.frame || 0);
    g.strokeStyle = "rgba(0,150,255,0.85)"; g.lineWidth = 2;
    for (const [k, p] of Object.entries(A.pts || {})) {
      if (!p) continue;
      g.beginPath(); g.moveTo(p[0] - 5, p[1]); g.lineTo(p[0] + 5, p[1]); g.moveTo(p[0], p[1] - 5); g.lineTo(p[0], p[1] + 5); g.stroke();
      if (k === "desk" || k === "seat") { g.setLineDash([4, 4]); g.beginPath(); g.moveTo(20, p[1]); g.lineTo(280, p[1]); g.stroke(); g.setLineDash([]); }
    }
  }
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
const m = (id, pose = "stand", frame = 0) => ((500 - X.extraInfo(id, pose, frame).crownY) * MPU).toFixed(2);
const look = ([id, outfit, v]) => ({ id, outfit, colors: X.variantColors(outfit, v) });

if (todo.has("kids")) {
  const s = SC ?? 0.34;
  const A = block({ title: "video 04 school kids in era outfits (kid68 / kid84 / kid99 / kid07 / kid26): neutral / happy / shock — sole-to-crown m", rows: ["neutral", "happy", "shock"], cols: KIDS, scale: s,
    colLabel: ([id]) => `${id} ${m(id)}`,
    draw: cnt((g, expr, K) => full(g, { ...look(K), pose: "stand", expr }, `${K[1]} v${K[2]} · ${expr}`)) });
  const CU = [KIDS[0], KIDS[1], KIDS[2], KIDS[3], KIDS[4], KIDS[6], KIDS[10], KIDS[12], KIDS[14], KIDS[17], KIDS[19], KIDS[21]];
  const B = block({ title: "new expressions (close-ups): ew squeeze smug terrified stern sad plead", rows: NEW_EXPRS, cols: CU, h: HH, scale: s, colLabel: ([id]) => id,
    draw: cnt((g, expr, K) => closeUp(g, { ...look(K), pose: "stand", expr }, expr)) });
  const PF = frames(KID_POSES), PK = [KIDS[0], KIDS[2], KIDS[3], KIDS[4], KIDS[10], KIDS[12], KIDS[13], KIDS[19]];
  const half = Math.ceil(PF.length / 2);
  const poseBlock = (list, title) => block({ title, rows: PK, cols: list, scale: s, colLabel: ([p, f]) => `${p}${X.POSE_FRAMES[p] > 1 ? " " + f : ""}`,
    draw: cnt((g, K, [pose, frame]) => full(g, { ...look(K), pose, frame, expr: POSE_EXPR[pose] }, `${K[0]} · ${POSE_EXPR[pose]}`, true)) });
  const VAR = [["kid68", "boyCurly"], ["kid68", "girlPony"], ["kid99", "boyRed"], ["kid07", "girlCurly"], ["kid26", "boyBlond"]];
  const C = block({ title: "era outfit colour variants (variantColors(outfit, v))", rows: VAR, cols: [0, 1, 2, 3, 4, 5], scale: s * 0.8, colLabel: (v) => `variant ${v}`,
    draw: cnt((g, [outfit, id], v) => { if (v >= X.OUTFIT_VARIANTS[outfit]) { g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, CW, CH); return; } full(g, { id, outfit, pose: "stand", colors: X.variantColors(outfit, v) }, `${outfit} v${v}`); }) });
  save("sheet04x_kids.png", [A, B, poseBlock(PF.slice(0, half), "new kid poses (1/2) — blue crosses = anchors (pts), dashed = seat / desk line"), poseBlock(PF.slice(half), "new kid poses (2/2)"), C]);
}

if (todo.has("adults")) {
  const s = SC ?? 0.4;
  const COLS = [["stand", 0, "neutral"], ["stand", 0, "stern"], ["stand", 0, "shock"], ...frames(ADULT_POSES).map(([p, f]) => [p, f, POSE_EXPR[p]])];
  const A = block({ title: "video 04 school adults: principal (suit v1), barber, teachers 1968 / 1985 / 1999 / 2007 / 2017 / 2026 x poses (blue = anchors)", rows: ADULTS, cols: COLS, scale: s,
    colLabel: ([p, f, e]) => `${p}${X.POSE_FRAMES[p] > 1 ? " " + f : ""} ${e}`,
    draw: cnt((g, K, [pose, frame, expr]) => full(g, { ...look(K), pose, frame, expr }, `${K[0]} ${m(K[0])}m`, pose !== "stand")) });
  const CU = block({ title: "close-ups: neutral / stern / happy / shock / sad / terrified", rows: ["neutral", "stern", "happy", "shock", "sad", "terrified"], cols: ADULTS, h: HH, scale: s * 0.8, colLabel: ([id]) => id,
    draw: cnt((g, expr, K) => closeUp(g, { ...look(K), pose: "stand", expr }, expr)) });
  const VAR = [["suit", "principal68"], ["barber1968", "barber68"], ["teacher1968", "teach68"], ["teacher1985", "teach85"], ["teacher1999", "teach99"], ["teacher2007", "teach07"], ["teacher2017", "teach17"], ["teacher2026", "teach26"]];
  const B = block({ title: "teacher outfit colour variants", rows: VAR, cols: [0, 1, 2, 3], scale: s * 0.7, colLabel: (v) => `variant ${v}`,
    draw: cnt((g, [outfit, id], v) => { if (v >= X.OUTFIT_VARIANTS[outfit]) { g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, CW, CH); return; } full(g, { id, outfit, pose: "stand", colors: X.variantColors(outfit, v) }, `${outfit} v${v}`); }) });
  save("sheet04x_adults.png", [A, CU, B]);
}

if (todo.has("scale")) { // everyone on one ground at true size (MPU), a 0.25 m grid
  const PX = SC ?? 240, Hm = 2.0;
  const line = [ADULTS[0], KIDS[0], ADULTS[1], KIDS[1], ADULTS[2], KIDS[5], ADULTS[3], KIDS[2], KIDS[10], ADULTS[4], KIDS[3], KIDS[13], ADULTS[5], KIDS[4], ADULTS[6], KIDS[17], ADULTS[7], KIDS[19], KIDS[20], ["kidBoomer", "kid62", 0]];
  const stepM = 0.6, Wm = line.length * stepM + 0.8, W = Math.round(Wm * PX), H = Math.round((Hm + 0.2) * PX), gy = Math.round(Hm * PX);
  const cv = createCanvas(W, H), g = cv.getContext("2d");
  g.fillStyle = "#f3e5c8"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(60,77,140,0.25)"; g.lineWidth = 1; g.font = "bold 14px sans-serif"; g.fillStyle = "rgba(60,77,140,0.8)";
  for (let hm = 0; hm <= Hm + 0.001; hm += 0.25) { const y = gy - hm * PX; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(`${hm.toFixed(2)} m`, 4, y - 3); }
  g.fillStyle = "rgba(60,77,140,0.35)"; g.fillRect(0, gy, W, 3);
  line.forEach((K, i) => {
    const k = MPU * PX, cx = (0.7 + i * stepM) * PX;
    g.save(); g.translate(cx - 150 * k, gy - 500 * k); g.scale(k, k);
    X.drawExtra(g, { ...look(K), pose: "stand", expr: "neutral" }); n++;
    g.restore();
    g.fillStyle = INK; g.font = "bold 12px sans-serif"; g.fillText(`${K[0]} ${m(K[0])}`, cx - 44, gy + 18 + (i % 2) * 14);
  });
  g.fillStyle = INK; g.font = "bold 18px sans-serif"; g.fillText("video 04 scale check: kids and teachers at true size on one ground (grid 0.25 m); last = kidBoomer 1962 for reference", 8, 22);
  const url = new URL("./out/sheet04x_scale.png", import.meta.url);
  fs.writeFileSync(url, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(url.pathname).replace(/^\/([A-Z]:)/, "$1"), `${W}x${H}`);
}
console.log(`${n} drawings, ${((Date.now() - t0) / Math.max(1, n)).toFixed(1)} ms each`);
