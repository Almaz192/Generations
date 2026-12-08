// Video 03 check sheets for the inkcolor style: one PNG per person -> out/sheet03_<id>.png  (Gen X, millennial, Alpha)
//   section 1: the new expressions as head close-ups (+ gaze down, blink, look, screen light, chew mouth flaps)
//   section 2: the new poses, full design size, each with neutral and its key expression; red crosses = anchors(),
//              the blue band = the seat (seatY) for seated poses
//   section 3: the same poses at 1/4 and 1/8 size (do they read small?)
// usage: node sheet03.mjs [id ...] [--scale 1]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import { GENS } from "./gens.js";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), S = si >= 0 ? Number(args[si + 1]) : 1;
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const mod = await import(`./styles/inkcolor.js?t=${Date.now()}`);
const BG = mod.meta?.bg || "#f3e5c8", COLS = 6, CW = 300, HH = 300, BODY = 520, BAND = 26;

// close-ups: [opts, label]
const EXPR03 = {
  x: [[{ expr: "neutral" }, "neutral (ref)"], [{ expr: "deadpan" }, "deadpan"], [{ expr: "deadpan", down: 1 }, "deadpan · down 1"],
    [{ expr: "deadpan", blink: 0.5 }, "deadpan · blink 0.5"], [{ expr: "deadpan", look: -1 }, "deadpan · look -1"],
    [{ expr: "neutral", down: 1 }, "neutral · down 1"], [{ expr: "deadpan", down: 0.6, screenGlow: 0.8 }, "deadpan · down .6 · screenGlow .8"]],
  millennial: [[{ expr: "neutral" }, "neutral (ref)"], [{ expr: "plead" }, "plead"], [{ expr: "sigh" }, "sigh"],
    [{ expr: "plead", look: 1 }, "plead · look 1"], [{ expr: "plead", blink: 0.5 }, "plead · blink 0.5"], [{ expr: "plead", pose: "beckon" }, "plead · beckon (chin up)"],
    [{ expr: "sigh", down: 1 }, "sigh · down 1"], [{ expr: "neutral", down: 1 }, "neutral · down 1"]],
  alpha: [[{ expr: "neutral" }, "neutral (ref)"], [{ expr: "chew" }, "chew"], [{ expr: "chew", mouth: "closed" }, "chew · mouth closed"],
    [{ expr: "chew", mouth: "small" }, "chew · mouth small"], [{ expr: "chew", mouth: "open" }, "chew · mouth open"], [{ expr: "chew", mouth: "o" }, "chew · mouth o"],
    [{ expr: "chew", blink: 1 }, "chew · blink 1"], [{ expr: "chew", down: 0.5 }, "chew · down 0.5"],
    [{ expr: "neutral", down: 1, screenGlow: 0.6 }, "neutral · down 1 · glow .6"]],
};
// poses: [pose, expr, extra opts]
const POSES03 = {
  x: [["couchPhone", "neutral"], ["couchPhone", "deadpan"], ["couchSip", "neutral"], ["couchSip", "deadpan"], ["standKeys", "neutral"], ["standKeys", "deadpan"],
    ["couchPhone", "deadpan", { prop: "sip" }], ["couchPhone", "deadpan", { screenGlow: 0.8 }], ["standKeys", "deadpan", { down: 0 }]],
  millennial: [["beckon", "neutral"], ["beckon", "plead"], ["beckonB", "plead"], ["phoneDown", "neutral"], ["phoneDown", "sigh"], ["porchShrug", "neutral"],
    ["porchShrug", "sad"], ["porchShrug", "sigh"]],
  alpha: [["sillTablet", "neutral"], ["sillTablet", "chew"], ["waveChips", "neutral"], ["waveChips", "chew"], ["waveChipsB", "chew"], ["waveChips", "chew", { mouth: "open" }],
    ["sillTablet", "chew", { screenGlow: 0 }]],
};

function label(g, text) {
  g.font = "bold 13px sans-serif";
  const w = g.measureText(text).width + 10;
  g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(4, 4, w, 19);
  g.fillStyle = "#2c1a12"; g.fillText(text, 9, 18);
}
function closeUp(g, gen, opts, text, seed) {
  const hb = mod.headBox(gen, opts), k = (HH * 0.8) / (2.6 * hb.r);
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, HH - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.save(); g.translate(CW / 2, HH / 2 + 10); g.scale(k, k); g.translate(-hb.cx, -hb.cy);
  mod.drawCharacter(g, gen, { seed, ...opts });
  g.restore(); label(g, text); g.restore();
}
function seatBand(g, gen, pose) {
  const sy = mod.seatY(gen, pose);
  if (sy == null) return;
  g.fillStyle = "rgba(60,77,140,0.16)"; g.fillRect(2, sy, CW - 4, BODY - 2 - sy);
  g.fillStyle = "rgba(60,77,140,0.5)"; g.fillRect(2, sy - 0.75, CW - 4, 1.5);
}
function fullBody(g, gen, opts, text, seed) {
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, BODY - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, BODY - 4); g.clip();
  seatBand(g, gen, opts.pose);
  mod.drawCharacter(g, gen, { seed, ...opts });
  const A = mod.anchors(gen, opts.pose, opts.prop);
  g.font = "10px sans-serif";
  for (const [name, [x, y]] of Object.entries(A)) {
    g.fillStyle = "#d0202a"; g.fillRect(x - 5, y - 0.75, 10, 1.5); g.fillRect(x - 0.75, y - 5, 1.5, 10);
    g.fillText(name, x + 4, y - 3);
  }
  label(g, text); g.restore();
}
/** small-size strip: every distinct new pose (key expression) at 1/4 and 1/8 size */
function smallStrip(g, gen, cells, seed, W) {
  const cell = createCanvas(CW, BODY), c = cell.getContext("2d");
  let x = 8;
  for (const [opts] of cells) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = BG; c.fillRect(0, 0, CW, BODY);
    seatBand(c, gen, opts.pose);
    mod.drawCharacter(c, gen, { seed, ...opts });
    g.drawImage(cell, x, 6, CW / 4, BODY / 4);
    g.drawImage(cell, x + CW / 4 + 6, 6 + BODY / 8, CW / 8, BODY / 8);
    x += CW / 4 + CW / 8 + 20;
    if (x > W - CW / 2) break;
  }
}
const fmt = (pose, expr, ex) => [pose, ...Object.entries(ex || {}).map(([k, v]) => (k === "prop" || k === "mouth" ? `${k} ${v}` : `${k} ${v}`)), expr].join(" · ");

for (const gen of GENS) {
  if (!POSES03[gen.id] || (ids.length && !ids.includes(gen.id))) continue;
  const seed = GENS.indexOf(gen) + 1;
  const poses = POSES03[gen.id].map(([p, e, ex]) => [{ pose: p, expr: e, ...(ex || {}) }, fmt(p, e, ex)]);
  const keyPoses = []; const seen = new Set();
  for (const [p, e, ex] of POSES03[gen.id]) if (!seen.has(p) && e !== "neutral" && !ex) { seen.add(p); keyPoses.push([{ pose: p, expr: e }]); }
  const sections = [
    { title: `${gen.label}: video 03 expressions`, h: HH, cells: EXPR03[gen.id], draw: closeUp },
    { title: "video 03 poses (red = anchors, blue band = seat at seatY)", h: BODY, cells: poses, draw: fullBody },
  ];
  const cols = Math.min(COLS, Math.max(...sections.map((s) => s.cells.length)));
  const W = cols * CW, SMALL = BODY / 4 + 12;
  const H = sections.reduce((t, s) => t + BAND + Math.ceil(s.cells.length / cols) * s.h, 0) + BAND + SMALL;
  const cv = createCanvas(Math.round(W * S), Math.round(H * S)), g = cv.getContext("2d");
  g.scale(S, S); g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
  let y = 0;
  for (const sec of sections) {
    g.fillStyle = "#2c1a12"; g.font = "bold 16px sans-serif"; g.fillText(sec.title, 8, y + 19);
    y += BAND;
    sec.cells.forEach(([opts, text], i) => {
      g.save(); g.translate((i % cols) * CW, y + Math.floor(i / cols) * sec.h);
      sec.draw(g, gen, opts, text, seed);
      g.restore();
    });
    y += Math.ceil(sec.cells.length / cols) * sec.h;
  }
  g.fillStyle = "#2c1a12"; g.font = "bold 16px sans-serif"; g.fillText("small size: 1/4 and 1/8 (key expression)", 8, y + 19);
  y += BAND;
  g.save(); g.translate(0, y); smallStrip(g, gen, keyPoses, seed, W); g.restore();
  fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
  const file = new URL(`./out/sheet03_${gen.id}.png`, import.meta.url);
  fs.writeFileSync(file, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(file.pathname).replace(/^\/([A-Z]:)/, "$1"));
}
