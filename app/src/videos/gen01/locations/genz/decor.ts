// Brush-drawn wall decor for the Gen Z room: generic posters (no real bands, brands or artworks), a polaroid strip,
// the night view out of the window and the year-later "HOW I GOT RICH" whiteboard. Each is a cached texture (paintTex).
import { paintTex } from "../../paint";
import { B, C, DISPLAY, HAND, INK, PAPER, Pt, heart, nugget, panel, rect, rrect, sparkle, text, coin } from "./draw";

const K = 2; // texels per design unit

/** poster 1: a grinning sun over rainbow arcs, "GOOD VIBES ONLY" (400 x 560) */
export const posterVibes = () => paintTex("genz-poster-vibes", 400 * K, 560 * K, (g) => {
  g.scale(K, K);
  g.fillStyle = "#ffe7d1"; g.fillRect(0, 0, 400, 560);
  const arcs = ["#ff7aa8", "#ffb35c", "#ffe066", "#7fd6a8", "#8fb3ff"];
  arcs.forEach((col, i) => {
    const r = 170 - i * 26, P: Pt[] = [...B.arcPts(200, 360, r, r, Math.PI, Math.PI * 2, 40), ...B.arcPts(200, 360, r - 24, r - 24, Math.PI * 2, Math.PI, 40)];
    B.fill(g, B.wobble(P, 1.2, 10 + i), col);
    B.outline(g, P, { w: 3, seed: 20 + i, color: INK, k: 0.25 });
  });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B.stroke(g, [[200 + Math.cos(a) * 66, 190 + Math.sin(a) * 66], [200 + Math.cos(a) * 96, 190 + Math.sin(a) * 96]], { w: 7, seed: 30 + i, color: "#ffb000", taper: [0.2, 0.4] }); }
  const sun = B.blob(200, 190, 56, 54, { seed: 40, wob: 0.03 });
  B.fill(g, sun, "#ffd23f"); B.outline(g, sun, { w: 5, seed: 41, color: INK });
  B.dab(g, 180, 180, 6, 8, INK, 42); B.dab(g, 220, 178, 5.5, 7.5, INK, 43);
  B.stroke(g, B.arcPts(200, 196, 24, 18, 0.15 * Math.PI, 0.85 * Math.PI, 14), { w: 4.4, seed: 44, color: INK, taper: [0.2, 0.2] });
  B.dab(g, 166, 204, 9, 5, "#ff8fa8", 45); B.dab(g, 236, 202, 9, 5, "#ff8fa8", 46);
  text(g, "GOOD VIBES", 200, 430, { size: 54, font: DISPLAY, color: "#ff5fa2", ink: INK, lw: 4, align: "center", rot: -0.03 });
  text(g, "only", 200, 486, { size: 44, font: HAND, color: INK, align: "center" });
  B.outline(g, rrect(10, 10, 380, 540, 6, 47, 1), { w: 4, seed: 48, color: INK, k: 0.2 });
});

/** poster 2: a cat in a space helmet on a tiny planet, "STAY WEIRD" (400 x 560) */
export const posterSpace = () => paintTex("genz-poster-space", 400 * K, 560 * K, (g) => {
  g.scale(K, K);
  g.fillStyle = "#2b2360"; g.fillRect(0, 0, 400, 560);
  for (let i = 0; i < 40; i++) { const r = B.rng(i + 3); B.dab(g, r() * 400, r() * 400, 1.5 + r() * 2.5, 1.5 + r() * 2.5, r() < 0.3 ? "#ffd23f" : "#ffffff", i); }
  sparkle(g, 70, 80, 16, "#ffd23f", 3); sparkle(g, 330, 140, 12, "#ff9cd0", 4);
  const pl = B.blob(200, 470, 190, 90, { seed: 5, wob: 0.02 });
  B.fill(g, pl, "#ff7aa8"); B.outline(g, pl, { w: 5, seed: 6, color: INK });
  for (let i = 0; i < 6; i++) B.dab(g, 80 + i * 50, 440 + (i % 2) * 22, 14, 7, "#e0558a", 7 + i);
  // cat
  const body = B.blob(200, 330, 62, 70, { seed: 8, wob: 0.03 });
  B.fill(g, body, "#f4f1ea"); B.outline(g, body, { w: 5, seed: 9, color: INK });
  const head = B.blob(200, 230, 58, 50, { seed: 10, wob: 0.03 });
  B.fill(g, [[150, 210], [158, 158], [186, 192]], "#f9a45c"); B.fill(g, [[250, 210], [242, 158], [214, 192]], "#f9a45c");
  B.outline(g, [[150, 210], [158, 158], [186, 192]], { w: 4, seed: 11, color: INK }); B.outline(g, [[250, 210], [242, 158], [214, 192]], { w: 4, seed: 12, color: INK });
  B.fill(g, head, "#f9a45c"); B.outline(g, head, { w: 5, seed: 13, color: INK });
  B.dab(g, 180, 228, 7, 9, INK, 14); B.dab(g, 220, 226, 6.5, 8.5, INK, 15);
  B.dab(g, 200, 244, 5, 3.5, "#ff6f91", 16);
  B.stroke(g, [[150, 246], [120, 240]], { w: 2.5, seed: 17, color: INK }); B.stroke(g, [[250, 246], [280, 240]], { w: 2.5, seed: 18, color: INK });
  // helmet: a brush ring (no gloss)
  B.outline(g, B.blob(200, 226, 84, 80, { seed: 19, wob: 0.02 }), { w: 6, seed: 20, color: "#bfe8ff" });
  B.outline(g, B.blob(200, 226, 88, 84, { seed: 21, wob: 0.02 }), { w: 3, seed: 22, color: INK });
  text(g, "STAY WEIRD", 200, 520, { size: 50, font: DISPLAY, color: "#ffd23f", ink: INK, lw: 4, align: "center" });
});

/** a strip of 3 taped polaroids with doodles (520 x 300) */
export const polaroids = () => paintTex("genz-polaroids", 520 * K, 300 * K, (g) => {
  g.scale(K, K);
  const doodles: ((x: number, y: number) => void)[] = [
    (x, y) => { heart(g, x, y, 34, C.pink, 50); },
    (x, y) => { B.dab(g, x, y + 10, 30, 22, "#7fd6a8", 51); B.dab(g, x - 14, y - 2, 6, 6, INK, 52); B.dab(g, x + 14, y - 2, 6, 6, INK, 53); text(g, "BFF", x, y + 40, { size: 26, font: DISPLAY, color: INK, align: "center" }); },
    (x, y) => { sparkle(g, x, y, 34, C.gold, 54); sparkle(g, x + 34, y - 30, 14, C.lav, 55); },
  ];
  [[90, 150, -0.08], [260, 140, 0.05], [430, 152, -0.04]].forEach(([x, y, r], i) => {
    g.save(); g.translate(x, y); g.rotate(r);
    panel(g, -78, -100, 156, 190, 4, "#fbfaf4", { lw: 3, seed: 60 + i });
    B.fill(g, rrect(-66, -88, 132, 128, 2, 63 + i, 0.6), ["#ffd6e8", "#d9f3ff", "#efe1ff"][i]);
    doodles[i](0, -26);
    B.fill(g, B.wobble(rect(-26, -112, 52, 22), 1, 66 + i), "rgba(255,240,170,0.85)");
    g.restore();
  });
}, );

/** night view through the window: sky, moon, city silhouettes with lit windows (512 x 640) */
export const nightView = () => paintTex("genz-night", 512 * K, 640 * K, (g) => {
  g.scale(K, K);
  g.fillStyle = "#231a4d"; g.fillRect(0, 0, 512, 640);
  B.fill(g, B.wobble(rect(-10, 380, 532, 280), 2, 70), "#3a2a6e");
  const moon = B.blob(380, 120, 46, 46, { seed: 71, wob: 0.03 });
  B.fill(g, moon, "#fff3c4"); B.outline(g, moon, { w: 3, seed: 72, color: INK, k: 0.2 });
  for (let i = 0; i < 26; i++) { const r = B.rng(i + 80); B.dab(g, r() * 512, r() * 300, 1.4 + r() * 1.6, 1.4 + r() * 1.6, "#ffffff", 80 + i); }
  const r = B.rng(90);
  let x = -10;
  while (x < 520) {
    const w = 50 + r() * 70, h = 160 + r() * 260, top = 640 - h;
    B.fill(g, B.wobble(rect(x, top, w, h + 10), 1, 91 + x), r() < 0.5 ? "#140f2e" : "#1b1440");
    for (let yy = top + 16; yy < 630; yy += 26) for (let xx = x + 10; xx < x + w - 12; xx += 18) if (r() < 0.32) B.fill(g, rect(xx, yy, 9, 13), r() < 0.7 ? "#ffd57a" : "#ff9cd0");
    x += w + 4;
  }
});

/** year-later whiteboard: marker lettering "HOW I GOT RICH" + steps + price sticker (900 x 560) */
export const courseBoard = () => paintTex("genz-course-board", 900 * K, 560 * K, (g) => {
  g.scale(K, K);
  g.fillStyle = "#f7f8f6"; g.fillRect(0, 0, 900, 560);
  for (let i = 0; i < 5; i++) B.stroke(g, [[40 + i * 170, 40 + i * 60], [180 + i * 170, 20 + i * 60]], { w: 18, seed: 100 + i, color: "rgba(170,180,200,0.10)", taper: [0.3, 0.3] }); // old smudges
  text(g, "HOW I GOT RICH", 450, 92, { size: 96, font: DISPLAY, color: "#2d5bd7", align: "center", rot: -0.025 });
  B.stroke(g, [[110, 152], [450, 146], [800, 156]], { w: 7, seed: 110, color: C.red, taper: [0.1, 0.3] });
  B.stroke(g, [[150, 168], [460, 164], [760, 172]], { w: 4, seed: 111, color: C.red, taper: [0.2, 0.4] });
  const steps = ["1. buy $HUSS", "2. it goes 10x", "3. sell this course"];
  steps.forEach((s, i) => text(g, s, 70, 230 + i * 70, { size: 52, font: HAND, color: i === 2 ? C.red : "#1d2433" }));
  // a crossed-out nugget doodle and an up-arrow chart
  nugget(g, 640, 300, 0.55, { mood: "dead", chain: false });
  B.stroke(g, [[590, 250], [700, 350]], { w: 6, seed: 120, color: C.red }); B.stroke(g, [[700, 250], [590, 350]], { w: 6, seed: 121, color: C.red });
  B.stroke(g, [[560, 500], [610, 470], [650, 485], [720, 410], [770, 390], [830, 330]], { w: 6, seed: 122, color: "#1f9d55", taper: [0.05, 0.05] });
  B.stroke(g, [[805, 330], [834, 326], [826, 356]], { w: 6, seed: 123, color: "#1f9d55", taper: [0.1, 0.1] });
  text(g, "(trust me)", 690, 535, { size: 34, font: HAND, color: "#1d2433", rot: -0.04 });
  // sticky note price
  g.save(); g.translate(170, 470); g.rotate(-0.08);
  B.fill(g, B.wobble(rect(-90, -60, 200, 120), 1.2, 130), "#ffe766");
  B.fill(g, B.wobble(rect(-30, -76, 70, 24), 1, 131), "rgba(255,255,255,0.7)");
  text(g, "ONLY", 10, -26, { size: 30, font: DISPLAY, color: INK, align: "center" });
  text(g, "$997", 10, 22, { size: 58, font: DISPLAY, color: C.red, align: "center" });
  g.restore();
  coin(g, 860, 60, 26, 140); coin(g, 40, 520, 20, 141);
  B.outline(g, rrect(6, 6, 888, 548, 4, 142, 0.6), { w: 3, seed: 143, color: "rgba(60,60,80,0.35)", k: 0.2 });
});

/** a monitor wallpaper / sticker sheet for the desk (keyboard top): pastel keycaps (512 x 160) */
export const keyboardTop = () => paintTex("genz-keyboard", 512 * K, 160 * K, (g) => {
  g.scale(K, K);
  g.fillStyle = "#efe6ff"; g.fillRect(0, 0, 512, 160);
  const cols = ["#ffffff", "#ffd6e8", "#d9f3ff"];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
    const w = 29, x = 8 + c * 33 + (r % 2) * 6, y = 8 + r * 30;
    if (x + w > 506) continue;
    B.fill(g, rrect(x, y, w, 25, 5, r * 20 + c, 0.3), cols[(r * 7 + c) % 3 === 0 ? 1 : (r + c) % 5 === 0 ? 2 : 0]);
  }
  B.fill(g, rrect(150, 128, 200, 25, 5, 150, 0.3), "#ffffff");
});

export { PAPER };
