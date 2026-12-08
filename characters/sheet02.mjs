// Video 02 check sheets for the inkcolor style: one PNG per person -> out/sheet02_<id>.png
//   section 1: the new expressions (head close-ups, default pose) + twitch 0 / 0.5 / 1 + a blink and a look on them
//   section 2: the new poses (full body, a sensible expression); red crosses = anchors(gen, pose, prop)
//   section 3: the new poses with other expressions / looks (combination check)
// usage: node sheet02.mjs [id ...] [--scale 1]
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import { GENS } from "./gens.js";

const args = process.argv.slice(2);
const si = args.indexOf("--scale"), S = si >= 0 ? Number(args[si + 1]) : 1;
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--scale");
const mod = await import(`./styles/inkcolor.js?t=${Date.now()}`);
const BG = mod.meta?.bg || "#f3e5c8", COLS = 6, CW = 300, HH = 300, BODY = 520, BAND = 26;

// the video 02 poses per person, with the expression (and prop) to show them in
const POSES02 = {
  alpha: [["podium67a", "confident"], ["podium67b", "confident"], ["handOnHeart", "proud"], ["sign", "confident"]],
  z: [["vlog", "happy"], ["sign", "smug"], ["handOnHeart", "neutral"]],
  millennial: [["yoga", "serene"], ["yogaCoffee", "serene", "icedcoffee"], ["yogaWarrior", "neutral"], ["handOnHeart", "neutral"], ["sign", "neutral"]],
  x: [["sign", "smug"], ["handOnHeart", "cool"], ["armsCrossed", "cool"]],
  boomer: [["fistSlam", "judge"], ["fistDown", "judge"], ["sign", "proud"], ["proud", "proud"], ["handOnHeart", "proud"]],
};
// combinations: [opts, label]
const COMBOS = {
  alpha: [[{ pose: "podium67a", expr: "happy" }], [{ pose: "podium67b", expr: "smug", look: 1 }], [{ pose: "sign", expr: "neutral", blink: 1 }]],
  z: [[{ pose: "vlog", expr: "laugh" }], [{ pose: "vlog", expr: "serene" }], [{ pose: "handOnHeart", expr: "proud" }]],
  millennial: [[{ pose: "yogaCoffee", prop: "icedcoffee", expr: "twitch", twitch: 1 }], [{ pose: "yoga", prop: "icedcoffee", expr: "twitch", twitch: 0 }],
    [{ pose: "yogaWarrior", expr: "serene" }], [{ pose: "yoga", expr: "twitch", twitch: 0.5 }]],
  x: [[{ pose: "sign", expr: "cool" }], [{ pose: "handOnHeart", expr: "serene" }], [{ pose: "sign", expr: "proud" }]],
  boomer: [[{ pose: "fistDown", expr: "shock" }], [{ pose: "fistSlam", expr: "confused", look: -1 }], [{ pose: "proud", expr: "neutral" }], [{ pose: "sign", expr: "judge" }]],
};
const NEW_EXPRS = ["proud", "confident", "serene", "twitch"];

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
  const A = mod.anchors ? mod.anchors(gen, opts.pose, opts.prop) : {};
  g.font = "10px sans-serif";
  for (const [name, [x, y]] of Object.entries(A)) {
    g.fillStyle = "#d0202a"; g.fillRect(x - 5, y - 0.75, 10, 1.5); g.fillRect(x - 0.75, y - 5, 1.5, 10);
    g.fillText(name, x + 4, y - 3);
  }
  label(g, text); g.restore();
}
const fmt = (o) => Object.entries(o).filter(([k]) => k !== "pose").map(([k, v]) => (k === "expr" || k === "prop" ? v : `${k} ${v}`)).join(" · ");

for (const gen of GENS) {
  if (ids.length && !ids.includes(gen.id)) continue;
  const seed = GENS.indexOf(gen) + 1;
  const exprs = [[{ expr: "neutral" }, "neutral (ref)"], ...NEW_EXPRS.map((e) => [{ expr: e }, e]),
    [{ expr: "twitch", twitch: 0.5 }, "twitch · twitch 0.5"], [{ expr: "twitch", twitch: 1 }, "twitch · twitch 1"],
    [{ expr: "serene", blink: 1 }, "serene · blink 1"], [{ expr: "twitch", blink: 0.5 }, "twitch · blink 0.5"],
    [{ expr: "proud", look: -1 }, "proud · look -1"], [{ expr: "confident", look: 1 }, "confident · look 1"]];
  const poses = [[{ expr: "neutral" }, "default · neutral"], ...(POSES02[gen.id] || []).map(([p, e, prop]) => [{ pose: p, expr: e, ...(prop ? { prop } : {}) }, `${p} · ${prop ? prop + " · " : ""}${e}`])];
  const combos = (COMBOS[gen.id] || []).map(([o]) => [o, `${o.pose} · ${fmt(o)}`]);
  const sections = [
    { title: `${gen.label}: video 02 expressions`, h: HH, cells: exprs, draw: closeUp },
    { title: "video 02 poses (red = anchors)", h: BODY, cells: poses, draw: fullBody },
    { title: "combinations", h: BODY, cells: combos, draw: fullBody },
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
  const file = new URL(`./out/sheet02_${gen.id}.png`, import.meta.url);
  fs.writeFileSync(file, cv.toBuffer("image/png"));
  console.log("wrote", decodeURIComponent(file.pathname).replace(/^\/([A-Z]:)/, "$1"));
}
