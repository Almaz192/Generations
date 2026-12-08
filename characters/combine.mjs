// Stack the style sheets (out/<id>.png) into one overview image: out/overview.png
import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";

const STYLES = (process.argv[2] || "inkcolor:Ink & colour (main),caricature:Caricature (colour source),inkhatch:Ink & hatch (line source)")
  .split(",").map((s) => s.split(":"));
const imgs = [];
for (const [id, title] of STYLES) imgs.push([await loadImage(fs.readFileSync(new URL(`./out/${id}.png`, import.meta.url))), title]);
const W = imgs[0][0].width, BAND = 56, GAP = 18;
const H = imgs.reduce((s, [im]) => s + im.height + BAND + GAP, 0);
const cv = createCanvas(W, H), g = cv.getContext("2d");
g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, W, H);
let y = 0;
for (const [im, title] of imgs) {
  g.fillStyle = "#1f1d33"; g.font = "bold 30px sans-serif"; g.fillText(title, 16, y + 38);
  g.font = "18px sans-serif"; g.fillStyle = "#6b6680";
  g.fillText("Gen Alpha · Gen Z · Millennial · Gen X · Boomer", W - 470, y + 36);
  g.drawImage(im, 0, y + BAND);
  y += im.height + BAND + GAP;
}
fs.writeFileSync(new URL("./out/overview.png", import.meta.url), cv.toBuffer("image/png"));
console.log("overview", W, "x", H);
