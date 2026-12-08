// Video 04 outside sets: everything DRAWN, as cached canvas textures (brush kit characters/brush.js via gen01 draw
// helpers, channel fonts). All invented / generic: the school name (MAPLE GROVE SCHOOL), the barbershop's window
// lettering, price board, 1968 calendar, haircut chart, magazines, the barber pole stripes, hair tufts, paper cut-outs
// taped in classroom windows, the hallway bulletin board, painted playground lines, chalk, chain-link mesh, the flag,
// the yellow SCHOOL crossing sign. No logos, no real brands.
import * as THREE from "three";
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, INK, Pt, rect, rrect, text, panel } from "../../../gen01/locations/genz/draw";

const rep = (t: THREE.Texture, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// ---------------------------------------------------------------- 1968 school front
/** cast-stone name panel over the entrance: cream stone, incised letters (dark groove + light lower lip) */
export const schoolSign = () => paintTex("g04o-school-sign", 1280, 160, (g) => {
  g.fillStyle = "#d9cdb2"; g.fillRect(0, 0, 1280, 160);
  const r = B.rng(4);
  for (let i = 0; i < 260; i++) B.dab(g, r() * 1280, r() * 160, 2 + r() * 6, 1.5 + r() * 4, r() < 0.5 ? "rgba(150,130,100,0.18)" : "rgba(255,250,235,0.22)", i);
  B.stroke(g, [[0, 6], [1280, 8]], { w: 5, seed: 2, color: "rgba(120,100,80,0.45)", taper: [0, 0] });
  B.stroke(g, [[0, 153], [1280, 151]], { w: 5, seed: 3, color: "rgba(120,100,80,0.45)", taper: [0, 0] });
  text(g, "MAPLE GROVE SCHOOL", 642, 88, { size: 104, font: DISPLAY, color: "rgba(255,248,230,0.85)", align: "center" });
  text(g, "MAPLE GROVE SCHOOL", 640, 84, { size: 104, font: DISPLAY, color: "#5a4c3c", align: "center" });
  for (let i = 0; i < 40; i++) B.dab(g, r() * 1280, r() * 160, 1 + r() * 3, 1 + r() * 2, "rgba(90,80,60,0.25)", 300 + i); // weathering
});

/** what you see through a classroom window: dim upper room, globe lights, the top of a chalkboard / flag / clock.
 *  `era` 68 | 85, `seed` varies it. 256 x 384 (= 1.3 m x 2.0 m at the glass) */
export const roomGlimpse = (era: 68 | 85, seed: number) => paintTex(`g04o-glimpse-${era}-${seed}`, 256, 384, (g) => {
  const r = B.rng(seed * 7 + era);
  g.fillStyle = era === 68 ? "#6c6a58" : "#6a6862"; g.fillRect(0, 0, 256, 384);
  B.fill(g, B.wobble(rect(0, 0, 256, 70), 2, seed, true), era === 68 ? "#8a8870" : "#86847a");          // ceiling
  for (const x of [60 + r() * 40, 180 + r() * 40]) {                                                 // light fixtures
    if (era === 68) { B.stroke(g, [[x, 0], [x, 30]], { w: 2, seed: x, color: "#2e2a22" }); B.dab(g, x, 42, 17, 15, "#fff4d0", x + 1); }
    else B.fill(g, rrect(x - 40, 54, 80, 12, 3, x, 0.6), "#f4f6ea");
  }
  B.fill(g, B.wobble(rect(0, 210, 256, 120), 2, seed + 3, true), era === 68 ? "#3d4a3a" : "#3a4644");    // board / wall band
  B.fill(g, B.wobble(rect(0, 200, 256, 12), 1, seed + 4, true), "#8a6a42");
  if (r() < 0.6) B.dab(g, 40 + r() * 170, 140, 16, 16, "#f2ecda", seed + 5);   // wall clock
  for (let i = 0; i < 5; i++) { const x = r() * 220, y = 230 + r() * 70; B.stroke(g, [[x, y], [x + 20 + r() * 30, y + (r() - 0.5) * 6]], { w: 2.5, seed: seed * 9 + i, color: "rgba(240,240,230,0.55)" }); }
  // window art taped to the glass
  const art = era === 68 ? ["#e2852e", "#c9452a", "#e6b23a", "#7a9a3a"] : ["#f0763a", "#f2c23a", "#58a0d8", "#e85a8a", "#7cc04e"];
  const n = 1 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const x = 40 + r() * 176, y = 150 + r() * 190, c = art[Math.floor(r() * art.length)], s = 18 + r() * 14;
    if (era === 68 && r() < 0.5) {   // a paper autumn leaf / apple
      const P = B.blob(x, y, s, s * 0.85, { seed: seed + i, wob: 0.12 });
      B.fill(g, P, c); B.outline(g, P, { w: 2.2, seed: seed + i + 0.5, color: "#3a2416", k: 0.3 });
      B.stroke(g, [[x, y - s * 0.8], [x + 3, y - s * 1.25]], { w: 3, seed: i, color: "#4a3018" });
    } else {                          // a child's crayon drawing on paper
      B.fill(g, rrect(x - s, y - s * 1.2, s * 2, s * 2.4, 2, seed + i, 0.6), "#f6f2e4");
      B.dab(g, x, y - s * 0.3, s * 0.5, s * 0.5, c, seed + i + 2);
      B.stroke(g, [[x - s * 0.7, y + s * 0.7], [x, y + s * 0.3], [x + s * 0.7, y + s * 0.8]], { w: 3, seed: seed + i + 3, color: art[(i + 1) % art.length] });
    }
  }
});

/** hallway bulletin board seen through the open door (1968) */
export const bulletin68 = () => paintTex("g04o-bulletin68", 512, 320, (g) => {
  g.fillStyle = "#b98a58"; g.fillRect(0, 0, 512, 320);
  panel(g, 6, 6, 500, 308, 4, "#c99a62", { ink: "#5a3a1c", lw: 6, seed: 2 });
  const r = B.rng(12);
  text(g, "WELCOME BACK!", 256, 46, { size: 40, font: DISPLAY, color: "#e8ecf0", ink: "#2a3a6a", align: "center" });
  for (let i = 0; i < 7; i++) {
    const x = 30 + (i % 4) * 118 + r() * 10, y = 86 + Math.floor(i / 4) * 112 + r() * 8;
    B.fill(g, rrect(x, y, 96, 90, 2, i, 0.6), ["#f4f0e2", "#f2e08a", "#bfe0f2", "#f4c8c0"][i % 4]);
    for (let k = 0; k < 4; k++) B.stroke(g, [[x + 10, y + 18 + k * 16], [x + 70 + r() * 16, y + 18 + k * 16]], { w: 2, seed: i * 9 + k, color: "rgba(40,40,60,0.55)" });
    B.dab(g, x + 48, y + 4, 4, 4, "#c03a2a", i + 40);
  }
});

/** yellow school-zone sign (pentagon, black border): "SCHOOL" (no pictograms) */
export const schoolXing = () => paintTex("g04o-xing", 256, 300, (g) => {
  g.clearRect(0, 0, 256, 300);
  const P: Pt[] = B.wobble(B.roundPoly([[128, 8], [248, 110], [248, 292], [8, 292], [8, 110]], 10), 1, 3);
  B.fill(g, P, "#f2c81e");
  B.outline(g, B.roundPoly([[128, 26], [230, 116], [230, 276], [26, 276], [26, 116]], 8), { w: 7, seed: 4, color: "#1a1a18", k: 0.2 });
  text(g, "SCHOOL", 128, 200, { size: 58, font: DISPLAY, color: "#1a1a18", align: "center" });
});

/** the 1968 flag (13 stripes, a blue field with 50 dabbed stars), 512 x 270 */
export const flagTex = () => paintTex("g04o-flag", 512, 270, (g) => {
  const H = 270, sh = H / 13;
  for (let i = 0; i < 13; i++) B.fill(g, B.wobble(rect(-4, i * sh - 0.5, 520, sh + 1), 0.8, i, true), i % 2 ? "#f4f0e6" : "#b5262c");
  B.fill(g, B.wobble(rect(-4, -4, 210, sh * 7 + 4), 1, 20, true), "#2a3a6e");
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
    const x = 18 + c * 34 + (r % 2 ? 17 : 0), y = 10 + r * 15.5;
    B.stroke(g, [[x - 4, y], [x + 4, y]], { w: 2.2, seed: r * 9 + c, color: "#f4f0e6", taper: [0.3, 0.3] });
    B.stroke(g, [[x, y - 4], [x, y + 4]], { w: 2.2, seed: r * 9 + c + 50, color: "#f4f0e6", taper: [0.3, 0.3] });
  }
});

/** chalk hopscotch + a sun on the sidewalk (decal, transparent), 512 x 1024 = 1.2 m x 2.4 m */
export const chalkHop = (seed = 1) => paintTex(`g04o-chalk-${seed}`, 512, 1024, (g) => {
  g.clearRect(0, 0, 512, 1024);
  const ch = "rgba(238,110,150,0.85)", r = B.rng(seed);
  const box = (x: number, y: number, w: number, h: number, n: string, s: number) => {
    B.outline(g, B.wobble(rect(x, y, w, h), 2, s, true), { w: 11, seed: s, color: ch, k: 0.2, jit: 0.4 });
    text(g, n, x + w / 2, y + h / 2, { size: 76, font: HAND, color: ch, align: "center" });
  };
  let y = 900, k = 1;
  for (const row of [1, 2, 1, 2, 1, 2]) {
    if (row === 1) box(176, y - 130, 160, 130, String(k++), k * 3);
    else { box(96, y - 130, 160, 130, String(k++), k * 3); box(256, y - 130, 160, 130, String(k++), k * 5); }
    y -= 130;
  }
  B.outline(g, B.arcPts(256, y - 10, 90, 70, Math.PI, Math.PI * 2, 30), { w: 5, seed: 99, color: ch, k: 0.2 });
  text(g, "HOME", 256, y - 34, { size: 44, font: HAND, color: ch, align: "center" });
  const cols = ["rgba(250,200,90,0.8)", "rgba(240,130,170,0.75)", "rgba(130,200,240,0.75)"];
  B.dab(g, 70 + r() * 20, 110, 26, 26, cols[0], seed + 7);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; B.stroke(g, [[80 + Math.cos(a) * 36, 110 + Math.sin(a) * 36], [80 + Math.cos(a) * 56, 110 + Math.sin(a) * 56]], { w: 5, seed: i + 70, color: cols[0] }); }
});

// ---------------------------------------------------------------- 1968 barbershop
/** window lettering, painted on the glass's outside: gold with a dark shadow. `mirror` = seen from inside */
export const shopLettering = (mirror: boolean) => paintTex(`g04o-shopletters-${mirror ? 1 : 0}`, 1024, 360, (g) => {
  g.clearRect(0, 0, 1024, 360);
  if (mirror) { g.translate(1024, 0); g.scale(-1, 1); }
  const arc = (s: string, cy: number, R: number, size: number, sweep: number) => {
    const n = s.length;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * sweep, x = 512 + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      text(g, s[i], x + 4, y + 5, { size, font: DISPLAY, color: "#3a1e10", align: "center", rot: a + Math.PI / 2 });
      text(g, s[i], x, y, { size, font: DISPLAY, color: "#e8b84a", align: "center", rot: a + Math.PI / 2, ink: "#7a4a1a", lw: 3 });
    }
  };
  arc("BARBER SHOP", 900, 760, 92, 0.78);
  text(g, "HAIRCUTS  ·  SHAVES", 514, 302, { size: 46, font: HAND, color: "#3a1e10", align: "center" });
  text(g, "HAIRCUTS  ·  SHAVES", 512, 298, { size: 46, font: HAND, color: "#f2e6c8", align: "center" });
});

/** price board on the wall (1968 prices) */
export const priceBoard = () => paintTex("g04o-prices", 384, 512, (g) => {
  g.fillStyle = "#2c3a2e"; g.fillRect(0, 0, 384, 512);
  panel(g, 8, 8, 368, 496, 6, "#24302a", { ink: "#8a6a3a", lw: 10, seed: 3 });
  text(g, "PRICES", 192, 64, { size: 54, font: DISPLAY, color: "#f2e6c8", align: "center" });
  B.stroke(g, [[70, 104], [314, 102]], { w: 4, seed: 2, color: "#e8b84a" });
  const rows: [string, string][] = [["HAIRCUT", "1.75"], ["BOYS", "1.25"], ["FLAT TOP", "2.00"], ["SHAVE", "1.00"], ["SHAMPOO", ".75"]];
  rows.forEach(([a, b], i) => {
    const y = 160 + i * 66;
    text(g, a, 40, y, { size: 38, font: HAND, color: "#f2ecd8" });
    text(g, b, 344, y, { size: 38, font: HAND, color: "#e8b84a", align: "right" });
    for (let k = 0; k < 6; k++) B.dab(g, 200 + k * 14, y + 6, 1.6, 1.6, "rgba(240,230,200,0.5)", i * 9 + k);
  });
  text(g, "NO APPOINTMENT NEEDED", 192, 486, { size: 22, font: HAND, color: "#c9c0a0", align: "center" });
});

/** a 1968 wall calendar: an invented landscape picture + month grid */
export const calendar68 = () => paintTex("g04o-cal68", 256, 400, (g) => {
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 256, 400);
  B.fill(g, B.wobble(rect(12, 12, 232, 170), 1, 2, true), "#8cc0e0");
  B.fill(g, B.wobble([[12, 130], [70, 80], [120, 120], [170, 70], [244, 120], [244, 182], [12, 182]], 2, 3, true), "#5a8a5a");
  B.fill(g, B.wobble([[12, 160], [244, 150], [244, 182], [12, 182]], 1.5, 4, true), "#3e6a8a");
  B.dab(g, 200, 44, 16, 16, "#f6d66a", 5);
  text(g, "SEPTEMBER 1968", 128, 206, { size: 28, font: DISPLAY, color: "#b5262c", align: "center" });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const d = r * 7 + c - 0; if (d < 1 || d > 30) continue;
    text(g, String(d), 26 + c * 34, 244 + r * 32, { size: 20, font: HAND, color: c === 0 ? "#b5262c" : "#2a2a2a", align: "center" });
  }
  text(g, "Main St. Hardware", 128, 388, { size: 16, font: HAND, color: "#5a5a5a", align: "center" });
});

/** haircut style chart (crew cut, flat top, ivy league, butch, regular, princeton): six brush heads */
export const stylesChart = () => paintTex("g04o-styles", 384, 512, (g) => {
  g.fillStyle = "#efe6d0"; g.fillRect(0, 0, 384, 512);
  panel(g, 6, 6, 372, 500, 4, "#f4ecd8", { ink: "#3a2a1a", lw: 6, seed: 7 });
  text(g, "POPULAR STYLES", 192, 44, { size: 34, font: DISPLAY, color: "#2a3a6a", align: "center" });
  const names = ["CREW CUT", "FLAT TOP", "IVY", "BUTCH", "REGULAR", "PRINCETON"];
  names.forEach((n, i) => {
    const cx = 72 + (i % 3) * 120, cy = 150 + Math.floor(i / 3) * 190;
    const head = B.blob(cx, cy, 38, 46, { seed: i + 3, wob: 0.05 });
    B.fill(g, head, "#e8b48a"); B.outline(g, head, { w: 3, seed: i + 4, color: INK, k: 0.3 });
    const hairTop = i === 1 ? B.wobble(rect(cx - 38, cy - 64, 76, 30), 1, i, true) : B.blob(cx, cy - 36, 40, i === 3 ? 12 : i === 4 ? 22 : 18, { seed: i + 11, wob: 0.06 });
    B.fill(g, hairTop, ["#5a3a22", "#2a1e16", "#7a4a26", "#3a2a1c", "#6a4424", "#8a5a30"][i]);
    if (i === 4 || i === 5) B.stroke(g, [[cx - 18, cy - 52], [cx - 4, cy - 30]], { w: 2.5, seed: i, color: "#e8d0b0" });   // the part
    B.dab(g, cx - 13, cy - 2, 3, 3.6, INK, i + 20); B.dab(g, cx + 12, cy - 1, 3, 3.4, INK, i + 21);
    B.stroke(g, [[cx - 10, cy + 22], [cx + 2, cy + 25], [cx + 11, cy + 21]], { w: 2.5, seed: i + 30, color: INK });
    text(g, n, cx, cy + 74, { size: 22, font: HAND, color: "#2a2a2a", align: "center" });
  });
});

/** invented magazine covers for the waiting table (title words only, no real titles) */
export const magazine = (i: number) => paintTex(`g04o-mag-${i}`, 160, 210, (g) => {
  const pal = [["#c03a2a", "#f4e6c0"], ["#2a5a8a", "#f2f2e8"], ["#e8a23a", "#2a2a2a"], ["#3a7a4a", "#f4f0e0"]][i % 4];
  g.fillStyle = "#f4f0e4"; g.fillRect(0, 0, 160, 210);
  B.fill(g, B.wobble(rect(0, 0, 160, 50), 1, i, true), pal[0]);
  text(g, ["SPEEDWAY", "FISHING", "WEEKEND", "SPORT"][i % 4], 80, 27, { size: 30, font: DISPLAY, color: pal[1], align: "center" });
  B.fill(g, B.wobble(rect(14, 62, 132, 120), 1.5, i + 3, true), ["#8cb6d8", "#6a9a6a", "#e8c08a", "#d8a07a"][i % 4]);
  B.dab(g, 80, 128, 34, 28, ["#c8463c", "#4a6a8a", "#7a4a2a", "#2a4a7a"][i % 4], i + 5);
  text(g, "35¢", 140, 196, { size: 18, font: HAND, color: "#2a2a2a", align: "right" });
});

/** barber pole stripes (red / white / blue diagonals, slightly wobbly edges), tiles around the cylinder */
export const poleStripes = () => {
  const t = paintTex("g04o-pole", 256, 256, (g) => {
    g.fillStyle = "#f6f2ea"; g.fillRect(0, 0, 256, 256);
    const band = (off: number, col: string, w: number, s: number) => {
      for (const k of [-1, 0, 1]) {
        const x = off + k * 256;
        B.fill(g, B.wobble([[x, 256], [x + w, 256], [x + w + 256, 0], [x + 256, 0]], 1.2, s + k, true), col);
      }
    };
    band(0, "#c42a26", 62, 1);
    band(128, "#2a4a9a", 40, 5);
  });
  return rep(t, 2, 1.4);
};

/** a tuft of cut hair (transparent): curved brush strands converging at one end. `i` variant, `color` hair colour */
export const hairTuft = (i: number, color: string) => paintTex(`g04o-tuft-${i}-${color}`, 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  const r = B.rng(i * 13 + 5), n = 9 + Math.floor(r() * 6), cx = 64 + (r() - 0.5) * 10, cy = 66;
  const dark = B.mix(color, "#000000", 0.35), light = B.mix(color, "#ffffff", 0.18);
  for (let k = 0; k < n; k++) {
    const a = -0.9 + (k / n) * 1.8 + (r() - 0.5) * 0.3, L = 34 + r() * 22, bend = (r() - 0.5) * 16;
    const p0: Pt = [cx - Math.cos(a) * L * 0.5, cy - Math.sin(a) * L * 0.55], p2: Pt = [cx + Math.cos(a) * L * 0.5, cy + Math.sin(a) * L * 0.55];
    const p1: Pt = [(p0[0] + p2[0]) / 2 - Math.sin(a) * bend, (p0[1] + p2[1]) / 2 + Math.cos(a) * bend];
    B.stroke(g, [p0, p1, p2], { w: 2.6 + r() * 2.2, seed: i * 31 + k, color: k % 3 === 0 ? dark : k % 3 === 1 ? color : light, taper: [0.45, 0.45], jit: 0.25 });
  }
});

// ---------------------------------------------------------------- 1985 schoolyard
/** painted four-square court: 3.2 m square, quarters with 1-4 in the corners and KING, worn paint. 1024 x 1024 */
export const fourSquare = (seed = 1) => paintTex(`g04o-4sq-${seed}`, 1024, 1024, (g) => {
  g.clearRect(0, 0, 1024, 1024);
  const paintC = "rgba(246,240,222,0.92)", yel = "rgba(242,196,62,0.9)", r = B.rng(seed);
  const line = (a: Pt, b: Pt, c: string, s: number, w = 18) => B.stroke(g, [a, [(a[0] + b[0]) / 2 + (r() - 0.5) * 3, (a[1] + b[1]) / 2 + (r() - 0.5) * 3], b], { w, seed: s, color: c, taper: [0.01, 0.01], jit: 0.12 });
  const m = 40, M = 984;
  line([m, m], [M, m], paintC, 1); line([M, m], [M, M], paintC, 2); line([M, M], [m, M], paintC, 3); line([m, M], [m, m], paintC, 4);
  line([512, m], [512, M], paintC, 5); line([m, 512], [M, 512], paintC, 6);
  const labels = ["KING", "2", "3", "4"];
  [[276, 276], [748, 276], [748, 748], [276, 748]].forEach(([x, y], i) => text(g, labels[i], x, y, { size: i ? 200 : 150, font: DISPLAY, color: yel, align: "center", rot: (r() - 0.5) * 0.1 }));
  // wear: asphalt showing through the paint (erase)
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 700; i++) B.dab(g, r() * 1024, r() * 1024, 1 + r() * 5, 1 + r() * 4, "rgba(0,0,0,0.85)", i);
  g.globalCompositeOperation = "source-over";
});

/** painted hopscotch (yellow paint), 512 x 1536 = 1.1 m x 3.3 m */
export const paintedHop = (seed = 2) => paintTex(`g04o-phop-${seed}`, 512, 1536, (g) => {
  g.clearRect(0, 0, 512, 1536);
  const c = "rgba(242,196,62,0.92)", wc = "rgba(246,240,222,0.92)";
  const box = (x: number, y: number, w: number, h: number, n: string, s: number) => {
    B.outline(g, B.wobble(rect(x, y, w, h), 1.5, s, true), { w: 14, seed: s, color: c, k: 0.15, jit: 0.1 });
    text(g, n, x + w / 2, y + h / 2, { size: 90, font: DISPLAY, color: wc, align: "center" });
  };
  let y = 1500, k = 1;
  for (const row of [1, 1, 2, 1, 2, 1, 2, 1]) {
    if (row === 1) box(166, y - 170, 180, 170, String(k++), k * 3);
    else { box(76, y - 170, 180, 170, String(k++), k * 3); box(256, y - 170, 180, 170, String(k++), k * 5); }
    y -= 170;
  }
  const r = B.rng(seed);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 400; i++) B.dab(g, r() * 512, r() * 1536, 1 + r() * 5, 1 + r() * 4, "rgba(0,0,0,0.85)", i);
  g.globalCompositeOperation = "source-over";
});

/** chalk scribbles on the asphalt (hearts, names, a smiley, arrows), transparent 1024 x 512 = 3 m x 1.5 m */
export const chalkYard = (seed = 3) => paintTex(`g04o-chalky-${seed}`, 1024, 512, (g) => {
  g.clearRect(0, 0, 1024, 512);
  const cols = ["rgba(250,248,240,0.75)", "rgba(250,200,90,0.75)", "rgba(240,130,170,0.7)", "rgba(130,200,240,0.7)"];
  const r = B.rng(seed);
  text(g, "JENNY + MIKE", 300, 120, { size: 70, font: HAND, color: cols[2], align: "center", rot: -0.08 });
  B.outline(g, B.blob(760, 260, 80, 80, { seed: 4, wob: 0.06 }), { w: 7, seed: 5, color: cols[1], k: 0.2 });
  B.dab(g, 735, 240, 8, 10, cols[1], 6); B.dab(g, 785, 240, 8, 10, cols[1], 7);
  B.stroke(g, [[720, 290], [760, 315], [800, 290]], { w: 7, seed: 8, color: cols[1] });
  for (let i = 0; i < 6; i++) B.stroke(g, [[80 + i * 70, 380 + r() * 20], [120 + i * 70, 330 + r() * 30]], { w: 8, seed: 20 + i, color: cols[i % 4] });
  text(g, "TAG! YOU'RE IT", 300, 450, { size: 54, font: HAND, color: cols[3], align: "center", rot: 0.05 });
});

/** chain-link mesh tile (transparent): diamond wires, galvanised, slightly irregular. One tile = 0.12 m x 0.12 m */
export const chainLink = () => {
  const t = paintTex("g04o-chain", 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    const col = "#b4b8b8", r = B.rng(5);
    for (const k of [-1, 0, 1]) {
      B.stroke(g, [[0 + k * 128, 0], [64 + k * 128, 64 + (r() - 0.5) * 2], [128 + k * 128, 128]], { w: 5, seed: 1 + k, color: col, taper: [0, 0], jit: 0.08 });
      B.stroke(g, [[128 + k * 128, 0], [64 + k * 128, 64 + (r() - 0.5) * 2], [0 + k * 128, 128]], { w: 5, seed: 4 + k, color: col, taper: [0, 0], jit: 0.08 });
    }
    B.stroke(g, [[-2, 62], [8, 66]], { w: 3, seed: 9, color: "#8a8e90", taper: [0, 0] });
  });
  t.generateMipmaps = true;
  return t;
};

/** paper art taped in the classroom windows of 1985 (turkey hands, snowflakes, apples) is in roomGlimpse(85, …);
 *  a painted wall target for ball games on the brick (1985 yard), 512 x 512 */
export const wallTarget = () => paintTex("g04o-target", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const cols = ["rgba(236,232,218,0.9)", "rgba(196,48,40,0.9)"];
  for (let i = 0; i < 4; i++) B.fill(g, B.blob(256, 256, 230 - i * 56, 230 - i * 56, { seed: i + 2, wob: 0.03 }), cols[i % 2]);
  const r = B.rng(9);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 300; i++) B.dab(g, r() * 512, r() * 512, 1 + r() * 6, 1 + r() * 5, "rgba(0,0,0,0.8)", i);
  g.globalCompositeOperation = "source-over";
});
