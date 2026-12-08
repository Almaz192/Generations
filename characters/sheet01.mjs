// Video 01 check sheets for the inkcolor style: one PNG per person -> out/sheet01_<id>.png
//   section 1: every expression the person needs (head close-ups, default pose)
//   section 2: every pose (full body, a sensible expression, one cell per prop)
//   section 3: blink 0 / 0.5 / 1, look -1 / -0.5 / 0 / 0.5 / 1 (and a nod, headDy 6, for Gen X)
// usage: node sheet01.mjs [id ...] [--scale 1]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import { GENS } from "./gens.js";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), S = si >= 0 ? Number(args[si + 1]) : 1;
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const mod = await import(`./styles/inkcolor.js?t=${Date.now()}`);
const BG = mod.meta?.bg || "#f3e5c8", COLS = 6, CW = 300, HH = 300, BODY = 520, BAND = 26;

// sensible expression (and props) per pose
const POSE_EXPR = {
  alpha: { default: "neutral", cheer: "coin", shrug: "confused" },
  z: { default: "neutral", wave: "happy", toss: "smug", point: "smug", shrug: "confused" },
  millennial: { default: "neutral", holdUp: { keys: "cry", toast: "happy" }, floor: "sad", shrug: "confused" },
  x: { default: "neutral", sit: "shadesDown", sip: "cool" },
  boomer: { default: "neutral", facepalm: "judge", holdUp: "happy", shrug: "confused" },
};
const POSE_PROPS = { millennial: { holdUp: ["keys", "toast"] }, boomer: { holdUp: ["keys"] } };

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
function fullBody(g, gen, opts, text, seed) {
  g.fillStyle = BG; g.fillRect(2, 2, CW - 4, BODY - 4);
  g.save(); g.beginPath(); g.rect(2, 2, CW - 4, BODY - 4); g.clip();
  mod.drawCharacter(g, gen, { seed, ...opts });
  const sy = mod.seatY ? mod.seatY(gen, opts.pose) : null;
  if (sy != null) { g.fillStyle = "#c0392b"; g.fillRect(2, sy - 1, 14, 2); g.fillRect(CW - 16, sy - 1, 14, 2); }
  label(g, text); g.restore();
}

for (const gen of GENS) {
  if (ids.length && !ids.includes(gen.id)) continue;
  const seed = GENS.indexOf(gen) + 1;
  const exprs = (mod.EXPRS && mod.EXPRS[gen.id]) || ["neutral", "shock"];
  const poses = [];
  for (const p of (mod.POSES && mod.POSES[gen.id]) || ["default"]) {
    const ex = POSE_EXPR[gen.id]?.[p] || "neutral", props = POSE_PROPS[gen.id]?.[p] || (mod.PROPS && mod.PROPS[gen.id]?.[p]);
    if (props) for (const prop of props) { const e = typeof ex === "object" ? ex[prop] || "neutral" : ex; poses.push([{ pose: p, prop, expr: e }, `${p} · ${prop} · ${e}`]); }
    else poses.push([{ pose: p, expr: ex }, `${p} · ${ex}`]);
  }
  const motion = [
    [{ blink: 0 }, "blink 0"], [{ blink: 0.5 }, "blink 0.5"], [{ blink: 1 }, "blink 1"],
    [{ look: -1 }, "look -1"], [{ look: -0.5 }, "look -0.5"], [{ look: 0 }, "look 0"], [{ look: 0.5 }, "look 0.5"], [{ look: 1 }, "look 1"],
  ];
  if (gen.id === "x") motion.push([{ headDy: 6 }, "headDy 6"]);
  const sections = [
    { title: `${gen.label}: expressions`, h: HH, cells: exprs.map((e) => [{ expr: e }, e]), draw: closeUp },
    { title: "poses", h: BODY, cells: poses, draw: fullBody },
    { title: "blink / look", h: HH, cells: motion, draw: closeUp },
  ];
  const cols = Math.min(COLS, Math.max(...sections.map((s) => s.cells.length)));
  const W = cols * CW, H = sections.reduce((t, s) => t + BAND + Math.ceil(s.cells.length / cols) * s.h, 0);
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
  fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
  const file = new URL(`./out/sheet01_${gen.id}.png`, import.meta.url);
  fs.writeFileSync(file, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(file.pathname).replace(/^\/([A-Z]:)/, "$1"));
}
