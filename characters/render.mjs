// Render one style to a PNG sheet: row 1 = the five generations full body (neutral),
// row 2 = head close-ups with the "shock" expression.
// usage: node render.mjs <styleId> [scale]     -> out/<styleId>.png
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import { GENS } from "./gens.js";

const id = process.argv[2];
const S = Number(process.argv[3] || 1);
if (!id) { console.error("usage: node render.mjs <styleId> [scale]"); process.exit(1); }
const mod = await import(`./styles/${id}.js?t=${Date.now()}`);
const CW = 300, CH = 520, HH = 300, PAD = 10;
const W = GENS.length * CW, H = CH + HH + PAD;
const cv = createCanvas(Math.round(W * S), Math.round(H * S));
const g = cv.getContext("2d");
g.scale(S, S);
g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
const bg = mod.meta?.bg || "#f5eddc";

GENS.forEach((gen, i) => {
  // full body
  g.save();
  g.translate(i * CW, 0);
  g.fillStyle = bg; g.fillRect(2, 2, CW - 4, CH - 4);
  g.beginPath(); g.rect(2, 2, CW - 4, CH - 4); g.clip();
  mod.drawCharacter(g, gen, { expr: "neutral", seed: i + 1 });
  g.restore();
  // head close-up, shock
  const hb = mod.headBox(gen);
  const k = (HH * 0.8) / (2.6 * hb.r);
  g.save();
  g.translate(i * CW, CH + PAD);
  g.fillStyle = bg; g.fillRect(2, 2, CW - 4, HH - 4);
  g.beginPath(); g.rect(2, 2, CW - 4, HH - 4); g.clip();
  g.translate(CW / 2, HH / 2 + 10); g.scale(k, k); g.translate(-hb.cx, -hb.cy);
  mod.drawCharacter(g, gen, { expr: "shock", seed: i + 1 });
  g.restore();
});
fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
const file = new URL(`./out/${id}.png`, import.meta.url);
fs.writeFileSync(file, cv.toBuffer("image/png"));
console.log("wrote", decodeURIComponent(file.pathname).replace(/^\/([A-Z]:)/, "$1"));
