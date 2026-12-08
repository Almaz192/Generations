// Video 04 check sheet for the inkcolor style: Gen Alpha at school -> out/sheet04_alpha.png
//   section 1: the new expressions and options as head close-ups (goodbye + lip quiver, worried, awkwardSilent, terrified,
//              headphones round the neck, smart glasses with the camera light on / off)
//   section 2: the new poses, full design size, each with neutral and its key expression; red crosses = anchors(),
//              the blue band = the seat (seatY) for seated poses, the green line = the desk / table top anchor
//   section 3: the same poses at 1/4 and 1/8 size (do they read small?)
// usage: node sheet04.mjs [--scale 1]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import { GENS } from "./gens.js";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), S = si >= 0 ? Number(args[si + 1]) : 1;
const mod = await import(`./styles/inkcolor.js?t=${Date.now()}`);
const BG = mod.meta?.bg || "#f3e5c8", COLS = 6, CW = 300, HH = 300, BODY = 520, BAND = 26;
const gen = GENS.find((g) => g.id === "alpha"), seed = 1;

// close-ups: [opts, label]
const EXPR04 = [
  [{ expr: "neutral" }, "neutral (ref)"], [{ expr: "neutral", headphones: "neck" }, "neutral · headphones neck"],
  [{ expr: "goodbye", headphones: "neck" }, "goodbye"], [{ expr: "goodbye", headphones: "neck", quiver: 0.5 }, "goodbye · quiver .5"],
  [{ expr: "worried", headphones: "neck" }, "worried"], [{ expr: "awkwardSilent", headphones: "neck" }, "awkwardSilent"],
  [{ expr: "awkwardSilent", headphones: "neck", look: -1 }, "awkwardSilent · look -1"], [{ expr: "terrified", headphones: "neck" }, "terrified"],
  [{ expr: "terrified", headphones: "neck", look: 1 }, "terrified · look 1"], [{ expr: "terrified", headphones: "neck", blink: 0.5 }, "terrified · blink .5"],
  [{ expr: "shock", smartGlasses: true, headphones: "neck" }, "shock · smartGlasses"], [{ expr: "smug", smartGlasses: true, headphones: "neck" }, "smug · smartGlasses"],
  [{ expr: "neutral", smartGlasses: true, glassesLight: 0 }, "smartGlasses · light 0 · phones head"], [{ expr: "goodbye", down: 0.4, headphones: "neck" }, "goodbye · down .4"],
];
// poses: [pose, expr, extra opts]
const POSES04 = [
  ["deskStare", "neutral"], ["deskStare", "shock"], ["deskStareB", "shock"], ["deskStare", "terrified"],
  ["handOverPhone", "neutral"], ["handOverPhone", "goodbye"], ["handOverPhone", "goodbye", { prop: "none" }],
  ["watchOff", "neutral"], ["watchOff", "worried"], ["watchOff", "worried", { prop: "none" }],
  ["deskLaptop", "neutral"], ["deskLaptop", "shock"], ["deskLaptopUp", "shock"],
  ["filmTeacher", "neutral"], ["filmTeacher", "smug"], ["deskStare", "smug", { smartGlasses: true }],
  ["lunchSit", "neutral"], ["lunchSit", "awkwardSilent"], ["lunchSitB", "awkwardSilent"],
  ["turnSpeak", "neutral"], ["turnSpeak", "terrified"], ["deskStare", "shock", { headphones: "head" }],
];

function label(g, text) {
  g.font = "bold 13px sans-serif";
  const w = g.measureText(text).width + 10;
  g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(4, 4, w, 19);
  g.fillStyle = "#2c1a12"; g.fillText(text, 9, 18);
}
function closeUp(g, opts, text) {
  const hb = mod.headBox(gen, opts), k = (HH * 0.8) / (2.6 * hb.r);
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, HH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.save(); g.translate(CW / 2, HH / 2 + 10); g.scale(k, k); g.translate(-hb.cx, -hb.cy);
  mod.drawCharacter(g, gen, { seed, ...opts });
  g.restore(); label(g, text); g.restore();
}
function seatBand(g, pose) {
  const sy = mod.seatY(gen, pose);
  if (sy == null) return;
  g.fillStyle = "rgba(60,77,140,0.16)"; g.fillRect(2, sy, CW - 4, BODY - 2 - sy);
  g.fillStyle = "rgba(60,77,140,0.5)"; g.fillRect(2, sy - 0.75, CW - 4, 1.5);
}
function fullBody(g, opts, text) {
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, BODY - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, BODY - 4); g.clip();
  seatBand(g, opts.pose);
  mod.drawCharacter(g, gen, { seed, ...opts });
  const A = mod.anchors(gen, opts.pose, opts.prop);
  const top = A.desk || A.table;
  if (top) { g.fillStyle = "rgba(30,140,60,0.55)"; g.fillRect(2, top[1] - 0.75, CW - 4, 1.5); }
  g.font = "10px sans-serif";
  for (const [name, [x, y]] of Object.entries(A)) {
    g.fillStyle = "#d0202a"; g.fillRect(x - 5, y - 0.75, 10, 1.5); g.fillRect(x - 0.75, y - 5, 1.5, 10);
    g.fillText(name, x + 4, y - 3);
  }
  label(g, text); g.restore();
}
function smallStrip(g, cells, W) {
  const cell = createCanvas(CW, BODY), c = cell.getContext("2d");
  let x = 8, y = 6;
  for (const [opts] of cells) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = BG; c.fillRect(0, 0, CW, BODY);
    seatBand(c, opts.pose);
    mod.drawCharacter(c, gen, { seed, ...opts });
    if (x + CW / 4 + CW / 8 + 6 > W) { x = 8; y += BODY / 4 + 10; }
    g.drawImage(cell, x, y, CW / 4, BODY / 4);
    g.drawImage(cell, x + CW / 4 + 6, y + BODY / 8, CW / 8, BODY / 8);
    x += CW / 4 + CW / 8 + 20;
  }
  return y + BODY / 4 + 10;
}
const fmt = (pose, expr, ex) => [pose, ...Object.entries(ex || {}).map(([k, v]) => `${k} ${v}`), expr].join(" · ");

const poses = POSES04.map(([p, e, ex]) => [{ pose: p, expr: e, ...(ex || {}) }, fmt(p, e, ex)]);
const keyPoses = []; const seen = new Set();
for (const [p, e, ex] of POSES04) if (!seen.has(p) && e !== "neutral" && !ex) { seen.add(p); keyPoses.push([{ pose: p, expr: e }]); }
const sections = [
  { title: "Gen Alpha: video 04 expressions + options (headphones round the neck, smart glasses)", h: HH, cells: EXPR04, draw: closeUp },
  { title: "video 04 poses (red = anchors, blue band = seat at seatY, green = desk / table top)", h: BODY, cells: poses, draw: fullBody },
];
const W = COLS * CW, perRow = Math.floor((W - 8) / (CW / 4 + CW / 8 + 20)), SMALL = Math.ceil(keyPoses.length / perRow) * (BODY / 4 + 10) + 12;
const H = sections.reduce((t, s) => t + BAND + Math.ceil(s.cells.length / COLS) * s.h, 0) + BAND + SMALL;
const cv = createCanvas(Math.round(W * S), Math.round(H * S)), g = cv.getContext("2d");
g.scale(S, S); g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
let y = 0;
for (const sec of sections) {
  g.fillStyle = "#2c1a12"; g.font = "bold 16px sans-serif"; g.fillText(sec.title, 8, y + 19);
  y += BAND;
  sec.cells.forEach(([opts, text], i) => {
    g.save(); g.translate((i % COLS) * CW, y + Math.floor(i / COLS) * sec.h);
    sec.draw(g, opts, text);
    g.restore();
  });
  y += Math.ceil(sec.cells.length / COLS) * sec.h;
}
g.fillStyle = "#2c1a12"; g.font = "bold 16px sans-serif"; g.fillText("small size: 1/4 and 1/8 (key expression)", 8, y + 19);
y += BAND;
g.save(); g.translate(0, y); smallStrip(g, keyPoses, W); g.restore();
fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
const file = new URL("./out/sheet04_alpha.png", import.meta.url);
fs.writeFileSync(file, cv.toBuffer("image/png"));
console.log("wrote", decodeURIComponent(file.pathname).replace(/^\/([A-Z]:)/, "$1"));
