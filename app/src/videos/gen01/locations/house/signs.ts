// Brush-drawn textures for the Millennial's house: the yard sign (FOR SALE + a red SOLD slash), the house number,
// the doormat. Everything drawn goes through the brush kit (paint.ts BR); text uses the channel fonts. No real brands.
import { BR, DISPLAY, HAND, paintTex } from "../../paint";

type Pt = [number, number];
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const INK = "#2c1a12";

/** hand-lettered text: two offset ink passes then the fill, with a small per-letter wobble */
function letter(g: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, fill: string, { font = DISPLAY, ink = INK, inkW = 0, rot = 0, seed = 1, track = 0 } = {}) {
  g.save();
  g.translate(x, y); g.rotate(rot);
  g.font = `${px}px "${font}"`; g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round";
  const r = BR.rng(seed), widths = [...text].map((c) => g.measureText(c).width + track), W = widths.reduce((a, b) => a + b, 0) - track;
  let cx = -W / 2;
  [...text].forEach((c, i) => {
    const a = (r() - 0.5) * 0.06, dy = (r() - 0.5) * px * 0.04;
    g.save(); g.translate(cx + widths[i] / 2, dy); g.rotate(a); g.textAlign = "center";
    if (inkW) { g.strokeStyle = ink; g.lineWidth = inkW; g.strokeText(c, 0, 0); g.lineWidth = inkW * 0.7; g.strokeText(c, 1.2, 0.8); }
    g.fillStyle = fill; g.fillText(c, 0, 0);
    g.restore();
    cx += widths[i];
  });
  g.restore();
}

/** yard sign panel 1024 x 768 (world 0.61 x 0.46 m): FOR SALE in a blue header, a fake agency, then a red SOLD slash */
export const soldSignTex = () => paintTex("house-sold-sign", 1024, 768, (g) => {
  const W = 1024, H = 768;
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, W, H);
  // paper-white board with a faint brush grain
  for (let i = 0; i < 26; i++) BR.stroke(g, [[0, 20 + i * 29], [W, 24 + i * 29 + ((i * 7) % 5)]], { w: 1.4, seed: 40 + i, color: "rgba(160,150,130,0.18)", taper: [0.2, 0.2] });
  // blue header band
  BR.fill(g, BR.wobble(rect(34, 34, W - 68, 250), 2, 3), "#1f4e8c");
  letter(g, "FOR SALE", W / 2, 165, 168, "#fbf7ea", { inkW: 0, seed: 5, track: 6 });
  // agency + phone (invented)
  letter(g, "MAPLE & OAK HOMES", W / 2, 370, 70, "#1f4e8c", { seed: 7, track: 2 });
  letter(g, "555-0142", W / 2, 470, 92, INK, { font: HAND, seed: 9, track: 4 });
  // little house glyph in the corner
  const hx = 120, hy = 600;
  BR.stroke(g, [[hx - 60, hy], [hx, hy - 55], [hx + 60, hy]], { w: 9, seed: 11, color: "#1f4e8c" });
  BR.stroke(g, [[hx - 45, hy - 8], [hx - 45, hy + 52], [hx + 45, hy + 52], [hx + 45, hy - 8]], { w: 8, seed: 12, color: "#1f4e8c" });
  // border
  BR.outline(g, BR.roundPoly(rect(16, 16, W - 32, H - 32), 14), { w: 12, seed: 13, color: "#1f4e8c", k: 0.3 });
  // the red SOLD slash, slapped on diagonally
  g.save(); g.translate(W / 2 + 10, H / 2 + 70); g.rotate(-0.36);
  const band = BR.wobble(rect(-560, -105, 1120, 210), 3, 21);
  g.save(); g.translate(8, 10); BR.fill(g, band, "rgba(40,10,6,0.35)"); g.restore();   // flat drop shadow
  BR.fill(g, band, "#d8261c");
  BR.stroke(g, [[-560, -84], [560, -86]], { w: 6, seed: 22, color: "#fbe9de", taper: [0.05, 0.05] });
  BR.stroke(g, [[-560, 86], [560, 84]], { w: 6, seed: 23, color: "#fbe9de", taper: [0.05, 0.05] });
  letter(g, "SOLD!", 0, 6, 190, "#fff8ee", { inkW: 10, ink: "#7a0e08", seed: 25, track: 10 });
  g.restore();
});

/** back of the sign: plain board with the border */
export const signBackTex = () => paintTex("house-sign-back", 256, 192, (g) => {
  g.fillStyle = "#efe9dc"; g.fillRect(0, 0, 256, 192);
  BR.outline(g, BR.roundPoly(rect(6, 6, 244, 180), 6), { w: 5, seed: 3, color: "#1f4e8c", k: 0.3 });
});

/** brass-on-black house number plaque, 512 x 192 */
export const houseNumberTex = (n = "142") => paintTex(`house-number-${n}`, 512, 192, (g) => {
  g.fillStyle = "#1d1e22"; g.fillRect(0, 0, 512, 192);
  BR.outline(g, BR.roundPoly(rect(12, 12, 488, 168), 12), { w: 6, seed: 4, color: "#b9934a", k: 0.3 });
  letter(g, n, 256, 100, 130, "#d4ad5c", { seed: 6, track: 14 });
});

/** coir doormat, 512 x 320: brown fibres and a hand-lettered HOME */
export const doormatTex = () => paintTex("house-doormat", 512, 320, (g) => {
  g.fillStyle = "#9a7444"; g.fillRect(0, 0, 512, 320);
  const r = BR.rng(31);
  for (let i = 0; i < 520; i++) {
    const x = r() * 512, y = r() * 320, l = 6 + r() * 10, a = r() * Math.PI;
    BR.stroke(g, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], { w: 1.6 + r() * 1.4, seed: i, color: r() < 0.5 ? "#7d5a31" : "#b48c58", taper: [0.3, 0.3] });
  }
  BR.outline(g, BR.roundPoly(rect(18, 18, 476, 284), 10), { w: 10, seed: 33, color: "#3b2812", k: 0.2 });
  letter(g, "HOME", 256, 168, 132, "#2f1e0c", { seed: 35, track: 14 });
});

/** mailbox side decal: house number in white hand-painted letters, 256 x 128, transparent */
export const mailboxNumberTex = (n = "142") => paintTex(`mailbox-number-${n}`, 256, 128, (g) => {
  g.clearRect(0, 0, 256, 128);
  letter(g, n, 128, 66, 92, "#f6f1e6", { seed: 41, track: 8 });
});
