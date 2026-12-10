// Video 08 living room (agent A): everything DRAWN (brush kit characters/brush.js via gen01 genz/draw, channel fonts) as
// cached canvas textures. Power-of-two sizes, mipmaps + anisotropy (owner: no moire / shimmer). All invented, no
// brands. Copied from video 06's living/draw.ts (wallpapers, rugs, oak grain) without the Christmas art, plus: pictures
// over the mantel (no snow), the clock dials, the hall wallpaper, the 1962 B&W baseball broadcast, the 2026 tablet
// search page ("what does skibidi mean").
import * as THREE from "three";
import { B, DISPLAY, HAND, Pt, rect, text } from "../../../gen01/locations/genz/draw";
import type { Era8 } from "../../eras";

const cache = new Map<string, THREE.CanvasTexture>();
/** cached sRGB canvas texture (power-of-two, mipmapped, anisotropic) */
export function tex8(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const k = `g08l|${key}`;
  let t = cache.get(k);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(k, t);
  return t;
}
const rnd = (s: number) => B.rng(s);
/** blur a canvas in place; `wrap` repeats the tile around so seamless tiles stay seamless (flicker rule: no hairline texture detail) */
function blur(g: CanvasRenderingContext2D, w: number, h: number, px: number, wrap = false) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(g.canvas, 0, 0);
  g.clearRect(0, 0, w, h);
  g.save(); g.filter = `blur(${px}px)`;
  if (wrap) { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) g.drawImage(c, dx, dy); } else g.drawImage(c, 0, 0);
  g.restore();
}

// ---------------------------------------------------------------- wallpapers (tile 512, repeat ~0.6 m)
export const wallpaper = (era: Era8) => tex8(`wall-${era}`, 512, 512, (g) => {
  const r = rnd(11);
  if (era === "e62") {
    // pale celery ground with a small atomic-age motif in rows (starbursts + boomerangs)
    g.fillStyle = "#e6e4c4"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 128 + (y % 2) * 64 + 32, cy = y * 128 + 48;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B.stroke(g, [[cx, cy], [cx + Math.cos(a) * 14, cy + Math.sin(a) * 14]], { w: 4, seed: x * 7 + y + k, color: "#b07a4a" }); }
      B.dab(g, cx, cy, 5, 5, "#c0563f", x + y * 5);
      const bx = cx + 52, by = cy + 52;
      B.fill(g, B.wobble([[bx - 16, by], [bx, by - 9], [bx + 16, by], [bx, by - 3]], 0.6, x + y * 3, true), "#6f9a8a");
    }
  } else if (era === "e86") {
    // wood-look paneling: vertical grooves, warm stained boards
    g.fillStyle = "#8a5a34"; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = B.mix("#8a5a34", x % 128 ? "#7a4c2a" : "#9a6a40", 0.5); g.fillRect(x, 0, 64, 512);
      for (let k = 0; k < 14; k++) { const yy = r() * 512, xx = x + 6 + r() * 52; B.stroke(g, [[xx, yy], [xx + (r() - 0.5) * 6, yy + 60 + r() * 90]], { w: 1.2, seed: x + k, color: "rgba(60,32,16,0.35)" }); }
      g.fillStyle = "#3a2214"; g.fillRect(x, 0, 3, 512);
    }
  } else if (era === "e02") {
    // hunter green with tiny cream fleur dots + a thin stripe (late-90s country)
    g.fillStyle = "#3e5a46"; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,240,210,0.07)"; g.fillRect(x + 28, 0, 8, 512); }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = x * 64 + (y % 2) * 32 + 8, cy = y * 64 + 32;
      B.dab(g, cx, cy, 3.2, 4.2, "#d8c79a", x * 9 + y); B.dab(g, cx - 4, cy + 4, 2, 2.4, "#b89a5e", x + y * 7);
    }
  } else if (era === "e17") {
    g.fillStyle = "#c9c6c0"; g.fillRect(0, 0, 512, 512);           // greige paint (plaster texture does the rest)
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},0.025)`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  } else {
    g.fillStyle = "#e9e1d4"; g.fillRect(0, 0, 512, 512);           // warm white limewash
    for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,250,240" : "120,100,80"},0.03)`; g.fillRect(r() * 512, r() * 512, 6, 6); }
  }
  blur(g, 512, 512, era === "e62" || era === "e02" ? 1.6 : 2.4, true);   // soft motifs: no hairline dots that sparkle when the camera drifts
}, true);

// ---------------------------------------------------------------- rugs
/** 1962 oval braided rug (whole rug in one 1024 x 512 texture, alpha outside the oval) */
export const braidedRug = () => tex8("rug62", 1024, 512, (g) => {
  const cols = ["#7a3a2c", "#c8a46a", "#3f5a4a", "#a8643a", "#6a5a48", "#c87a4a", "#4a3a30"];
  for (let i = 0; i < 22; i++) {
    const k = 1 - i / 22, rx = 505 * k, ry = 250 * k;
    g.beginPath(); g.ellipse(512, 256, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = cols[(i * 3) % cols.length]; g.fill();
  }
  blur(g, 1024, 512, 2.2);   // braid ticks removed + soft ring edges (they shimmered)
});
/** 2002 / 2017 / 2026 area rug patterns (512, whole rug) */
export const areaRug = (era: Era8) => tex8(`rug-${era}`, 512, 512, (g) => {
  if (era === "e02") {   // oriental-ish: burgundy field, navy border, a cream medallion
    g.fillStyle = "#1e2a4a"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#7a1e26"; g.fillRect(36, 36, 440, 440);
    B.stroke(g, rect(28, 28, 456, 456), { w: 4, seed: 3, color: "#d8c49a" });
    B.fill(g, B.wobble([[256, 120], [380, 256], [256, 392], [132, 256]], 2, 5, true), "#d8c49a");
    B.fill(g, B.wobble([[256, 160], [340, 256], [256, 352], [172, 256]], 2, 6, true), "#2a4a5a");
    for (let k = 0; k < 4; k++) B.dab(g, k % 2 ? 90 : 422, k < 2 ? 90 : 422, 26, 26, "#c8a46a", k);
  } else if (era === "e17") {  // grey + white trellis
    g.fillStyle = "#9a9a98"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = x * 64 + 32, cy = y * 64 + 32; B.stroke(g, [[cx - 30, cy], [cx, cy - 30], [cx + 30, cy], [cx, cy + 30], [cx - 30, cy]], { w: 4, seed: x * 8 + y, color: "#efeeea" }); }
  } else {                  // 2026 cream wool with a faint terracotta border
    g.fillStyle = "#e4dccc"; g.fillRect(0, 0, 512, 512);
    const r = rnd(3);
    for (let k = 0; k < 2000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "120,100,80"},0.06)`; g.fillRect(r() * 512, r() * 512, 2, 4); }
    B.stroke(g, rect(30, 30, 452, 452), { w: 6, seed: 7, color: "#b8765a" });
  }
});

/** picture over the mantel per era (512 x 512): 1962 a summer lake painting, 1986 a sailing ship print, 2002 a
 *  covered-bridge print, 2017 / 2026 a round mirror look */
export const mantelPicture = (era: Era8) => tex8(`mantel-pic-${era}`, 512, 512, (g) => {
  if (era === "e62" || era === "e02") {
    const s62 = era === "e62";
    g.fillStyle = s62 ? "#9cc4e0" : "#e8c89a"; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[0, 250], [130, 180], [250, 240], [390, 160], [512, 230], [512, 512], [0, 512]], 4, 3, true), s62 ? "#5a8a5a" : "#8a6a3a");
    B.fill(g, B.wobble([[0, 330], [512, 320], [512, 512], [0, 512]], 3, 4, true), s62 ? "#4a7aa8" : "#6a8a4a");
    for (let k = 0; k < 5; k++) { const x = 40 + k * 100, y = 300 + (k % 2) * 16; B.fill(g, B.wobble([[x, y - 80], [x + 30, y], [x - 30, y]], 1.5, k, true), s62 ? "#2e5a3a" : "#4a5a2a"); }
    if (s62) { B.fill(g, B.wobble([[230, 400], [330, 400], [310, 420], [250, 420]], 1, 9, true), "#8a3a2c"); B.stroke(g, [[280, 400], [282, 330]], { w: 3, seed: 10, color: "#3a2a1a" }); B.fill(g, B.wobble([[284, 335], [320, 392], [284, 392]], 1, 11, true), "#f4f0e4"); B.dab(g, 430, 90, 30, 30, "#ffe08a", 12); }
    else { B.fill(g, B.wobble(rect(180, 230, 170, 90), 1.5, 9, true), "#a83a2c"); B.fill(g, B.wobble([[170, 232], [265, 180], [360, 232]], 1.5, 10, true), "#5a3a24"); B.fill(g, B.wobble(rect(240, 262, 50, 58), 1, 11, true), "#2a1a12"); }
  } else if (era === "e86") {
    g.fillStyle = "#d8c49a"; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[0, 340], [512, 330], [512, 512], [0, 512]], 3, 2, true), "#5a6a6a");
    B.fill(g, B.wobble([[150, 330], [380, 330], [350, 370], [180, 370]], 1.5, 3, true), "#5a3a24");
    B.fill(g, B.wobble([[260, 120], [260, 320], [170, 320]], 1.5, 4, true), "#f0e6d0");
    B.fill(g, B.wobble([[270, 140], [270, 320], [350, 320]], 1.5, 5, true), "#e8dcc4");
    B.stroke(g, [[262, 100], [262, 330]], { w: 4, seed: 6, color: "#3a2a1a" });
  } else {
    g.fillStyle = era === "e17" ? "#b8c2c8" : "#cfc8bc"; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[60, 420], [200, 120], [260, 130], [120, 450]], 3, 7, true), "rgba(255,255,255,0.18)");
  }
});

/** a brush-drawn family snapshot (256) */
export const familySnap = (k: number) => tex8(`snap-${k}`, 256, 256, (g) => {
  g.fillStyle = ["#9cc4e4", "#c8d8a8", "#e8c8a8", "#b8c8e0"][k % 4]; g.fillRect(0, 0, 256, 256);
  B.fill(g, B.wobble([[0, 170], [256, 160], [256, 256], [0, 256]], 2, k + 3, true), ["#e9d2a0", "#7a9a5a", "#c89a6a", "#f2f2f2"][k % 4]);
  for (let p = 0; p < 2 + (k % 2); p++) { const x = 70 + p * 60; B.dab(g, x, 170, 18, 44, ["#d6402f", "#3a7bd5", "#e8b83a"][(p + k) % 3], k * 3 + p); B.dab(g, x, 118, 15, 16, ["#c98e68", "#8a5a3a", "#f0c8a0"][(p + k) % 3], k * 5 + p); }
});

/** clock dial per style (512): cream / white face, brush numerals or ticks */
export const clockDial = (style: "starburst" | "tambour" | "carriage" | "modern" | "minimal") => tex8(`dial-${style}`, 512, 512, (g) => {
  const bg = style === "modern" ? "#f6f4f0" : style === "minimal" ? "#efe8dc" : style === "starburst" ? "#f2e8d0" : "#f4ecd8";
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  const cx = 256, cy = 256, ink = "#2a1e16";
  if (style === "tambour" || style === "carriage") {
    B.stroke(g, B.blob(cx, cy, 236, 236, { seed: 3, wob: 0.01 }), { w: 6, seed: 4, color: "#8a6a3a" });
    const num = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; text(g, num[i], cx + Math.sin(a) * 184, cy - Math.cos(a) * 184 + 14, { size: 44, font: HAND, color: ink, align: "center" }); }
  } else if (style === "modern") {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; text(g, String(i || 12), cx + Math.sin(a) * 190, cy - Math.cos(a) * 190 + 18, { size: 58, font: DISPLAY, color: ink, align: "center" }); }
  } else {
    // ticks only (starburst / minimal): 12 strong brush ticks
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, L = i % 3 ? 36 : 62; B.stroke(g, [[cx + Math.sin(a) * (230 - L), cy - Math.cos(a) * (230 - L)], [cx + Math.sin(a) * 226, cy - Math.cos(a) * 226]], { w: i % 3 ? 12 : 18, seed: i + 5, color: style === "starburst" ? "#7a5a2a" : ink }); }
  }
  B.dab(g, cx, cy, 14, 14, ink, 9);
});

/** hall wallpaper (512 tile): warm stripes per era */
export const hallPaper = (era: Era8) => tex8(`hall-${era}`, 512, 512, (g) => {
  const P: Record<Era8, [string, string]> = { e62: ["#e8d8b4", "#d4b88a"], e86: ["#d8c4a0", "#b89a6a"], e02: ["#efe6cf", "#d8c8a4"], e17: ["#dcd8d0", "#cfcac2"], e26: ["#ece4d6", "#e0d6c4"] };
  const [a, b] = P[era];
  g.fillStyle = a; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = b; g.fillRect(x + 20, 0, 18, 512); }
  if (era === "e62") for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) B.dab(g, x * 64 + 54, y * 64 + 30, 4, 5, "#b0603a", x * 3 + y);
}, true);

// ---------------------------------------------------------------- TV pictures
/** 1962 B&W baseball broadcast (512, shown 4:3): a pitcher-over-the-shoulder view, the batter at the plate, a
 *  scoreboard strip; frame i = 0..7 (wind-up, pitch, swing). Greys only (the glass shader makes it B&W anyway). */
export const BALL_FRAMES = 8;
export const baseballFrame = (i: number) => tex8(`ball62-${i % BALL_FRAMES}`, 512, 512, (g) => {
  const f = i % BALL_FRAMES;
  g.fillStyle = "#6a6a6a"; g.fillRect(0, 0, 512, 512);
  // grass + the infield dirt (the camera behind the pitcher, looking at home plate)
  B.fill(g, B.wobble([[0, 150], [512, 140], [512, 512], [0, 512]], 2, 2, true), "#8a8a8a");
  B.fill(g, B.wobble([[60, 512], [256, 230], [452, 512]], 2, 3, true), "#b4b4b4");
  B.fill(g, B.wobble([[0, 140], [512, 132], [512, 170], [0, 176]], 1.5, 4, true), "#4a4a4a");          // the outfield wall
  for (let k = 0; k < 18; k++) B.dab(g, 14 + k * 28, 120 + (k % 2) * 5, 9, 12, "#3a3a3a", 10 + k);     // the crowd
  // home plate + the batter (right-handed, bat up; swings at f >= 5) + catcher + umpire
  B.fill(g, B.wobble([[236, 262], [276, 262], [282, 272], [256, 282], [230, 272]], 0.6, 5, true), "#efefef");
  B.dab(g, 256, 252, 30, 22, "#3e3e3e", 6); B.dab(g, 256, 230, 16, 14, "#2e2e2e", 7);                   // catcher + ump
  const swing = f >= 5;
  B.dab(g, 214, 230, 12, 30, "#e6e6e6", 8); B.dab(g, 214, 196, 10, 10, "#d8d8d8", 9); B.dab(g, 214, 190, 10, 6, "#2a2a2a", 10);
  B.stroke(g, swing ? [[222, 214], [290, 222]] : [[220, 206], [236, 162]], { w: 6, seed: 11, color: "#c8c8c8" });
  // the pitcher (big, foreground, from behind): wind-up -> throw
  const ph = Math.min(f, 4) / 4;
  B.dab(g, 256, 470, 64, 90, "#ececec", 12); B.dab(g, 256, 372, 34, 32, "#e0e0e0", 13); B.dab(g, 256, 352, 30, 14, "#2a2a2a", 14);
  B.stroke(g, [[292, 410], [330 - ph * 20, 380 - ph * 110], [320 - ph * 70, 330 - ph * 120]], { w: 18, seed: 15, color: "#ececec" });
  // the ball in flight (f 4..6)
  if (f >= 3 && f <= 6) { const t = (f - 3) / 3; B.dab(g, 256 + (1 - t) * 30, 330 - t * 70, 7 - t * 3, 7 - t * 3, "#ffffff", 16); }
  // score strip
  g.fillStyle = "rgba(20,20,20,0.75)"; g.fillRect(16, 20, 210, 46);
  text(g, "HOME 3  VIS 2", 120, 52, { size: 28, font: DISPLAY, color: "#f2f2f2", align: "center" });
  // kinescope noise + rolling bar
  const r = rnd(700 + f);
  for (let k = 0; k < 1400; k++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(0, ((f * 64) % 512), 512, 40);
});

/** a later-era TV picture: a soft generic show (2017 / 2026: a nature show; 1986 / 2002: a cartoon-ish game show) */
export const tvShow = (era: Era8, i: number) => tex8(`show-${era}-${i % 4}`, 512, 512, (g) => {
  const f = i % 4;
  if (era === "e17" || era === "e26") {
    const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, "#7ab4e0"); sky.addColorStop(1, "#cfe6f2");
    g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[0, 300], [140, 220], [300, 280], [512, 200], [512, 512], [0, 512]], 3, 3, true), "#4a8a5a");
    B.fill(g, B.wobble([[0, 380], [512, 360], [512, 512], [0, 512]], 3, 4, true), "#3a6a4a");
    const x = 150 + f * 40; B.dab(g, x, 330, 40, 22, "#8a5a3a", 5); B.dab(g, x + 34, 312, 14, 12, "#7a4a2a", 6);
  } else {
    g.fillStyle = era === "e86" ? "#3a4a8a" : "#2a5a9a"; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 3; k++) { B.fill(g, B.wobble(rect(60 + k * 140, 260, 110, 140), 1.5, k + 3, true), ["#d8402e", "#e8b83a", "#3aa86a"][k]); B.dab(g, 115 + k * 140, 220, 26, 28, "#e8c8a0", k + 9); }
    text(g, era === "e86" ? "WIN BIG!" : "QUIZ!", 256, 140, { size: 70, font: DISPLAY, color: "#fbf5e6", ink: "#1a1a1a", lw: 8, align: "center", rot: f % 2 ? -0.04 : 0.04 });
  }
});

// ---------------------------------------------------------------- the 2026 tablet: our own search page
/** the tablet screen (1024 x 768, landscape 4:3; drawn upright): a search bar with `query` typed up to `n` characters
 *  (+ a caret), and when `results` is on, three result cards + "People also ask". No real search-engine look. */
export const SEARCH_Q = "what does skibidi mean";
export const searchScreen = (n: number, results: boolean, caret: boolean, press = -1) => tex8(`search-${n}-${results ? 1 : 0}-${caret ? 1 : 0}-${press}`, 1024, 768, (g) => {
  g.fillStyle = "#f7f5f1"; g.fillRect(0, 0, 1024, 768);
  // status bar + our own round "find" logo
  g.fillStyle = "#e9e5de"; g.fillRect(0, 0, 1024, 44);
  text(g, "9:41", 40, 31, { size: 26, font: DISPLAY, color: "#3a3430" });
  B.dab(g, 990, 22, 22, 10, "#3a3430", 1);
  B.dab(g, 140, 120, 34, 34, "#ff9440", 2); B.dab(g, 140, 120, 18, 18, "#f7f5f1", 3);
  B.stroke(g, [[152, 132], [170, 150]], { w: 10, seed: 4, color: "#ff9440" });
  text(g, "find it", 190, 134, { size: 44, font: DISPLAY, color: "#3a3430" });
  // the search bar
  g.fillStyle = "#ffffff"; g.strokeStyle = "#c8c0b4"; g.lineWidth = 4;
  g.beginPath(); g.roundRect(60, 190, 904, 104, 52); g.fill(); g.stroke();
  const q = SEARCH_Q.slice(0, Math.max(0, Math.min(SEARCH_Q.length, n)));
  g.save(); g.font = `600 54px "${HAND}"`; g.fillStyle = "#1e1a16"; g.textBaseline = "middle"; g.fillText(q, 112, 244);
  const w = g.measureText(q).width; g.restore();
  if (caret) { g.fillStyle = "#2a6ae0"; g.fillRect(118 + w, 214, 5, 60); }
  if (!results) {
    // the on-screen keyboard (bottom), brush keys
    g.fillStyle = "#dcd6cc"; g.fillRect(0, 470, 1024, 298);
    let idx = 0;
    for (let row = 0; row < 3; row++) for (let k = 0; k < 10 - row; k++, idx++) { const x = 40 + row * 40 + k * 96, y = 490 + row * 90; g.fillStyle = idx === press ? "#9fc0f5" : "#fbfaf7"; g.beginPath(); g.roundRect(x, y, 82, 72, 12); g.fill(); }
    return;
  }
  const cards: [string, string, string][] = [
    ["skibidi", "slang. (no fixed meaning) used to sound cool, or weird, or both.", "#2a6ae0"],
    ["What does skibidi mean? Parents ask", "It depends... on the kid. Ask again later.", "#2a6ae0"],
    ["fanum tax meaning", "when a friend takes some of your food (or your heart?)", "#2a6ae0"],
  ];
  cards.forEach(([h, d, c], i) => {
    const y = 330 + i * 140;
    g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(60, y, 904, 120, 18); g.fill();
    text(g, h, 90, y + 50, { size: 42, font: HAND, color: c });
    text(g, d, 90, y + 96, { size: 30, font: HAND, color: "#5a524a" });
  });
});
export type { Pt };

/** oak beam grain (repeat tile = 1 m x 1 m at the Build kit's world UVs) */
export const oakGrain = () => tex8("oak-grain", 1024, 1024, (g) => {
  g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 1024, 1024);
  const R = rnd(626);
  for (let i = 0; i < 150; i++) {
    const y0 = R() * 1024, a = 2 + R() * 7, ph = R() * 6, tone = R();
    const col = tone < 0.5 ? `rgba(70,50,35,${0.16 + R() * 0.2})` : `rgba(255,250,240,${0.1 + R() * 0.12})`;
    g.strokeStyle = col; g.lineWidth = 1 + R() * 3.5; g.beginPath();
    for (let x = -8; x <= 1032; x += 16) { const y = y0 + Math.sin(x / (90 + 60 * tone) + ph) * a; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  }
  for (let k = 0; k < 4; k++) {
    const cx = 120 + R() * 800, cy = 100 + R() * 820;
    for (let r = 4; r < 40; r += 6) { g.strokeStyle = `rgba(60,40,28,${0.35 - r * 0.006})`; g.lineWidth = 2.2; g.beginPath(); g.ellipse(cx, cy, r * 2.4, r * 0.7, 0, 0, Math.PI * 2); g.stroke(); }
  }
}, true);

/** a broadsheet page (512 x 704): our own masthead "THE EVENING STAR", a headline, a photo box, columns of grey lines.
 *  `side` 0 = front page, 1 = the sports page (a baseball box score look) */
export const newsPage = (side: 0 | 1) => tex8(`news-${side}`, 512, 704, (g) => {
  g.fillStyle = "#ece6d6"; g.fillRect(0, 0, 512, 704);
  const R = rnd(800 + side);
  text(g, side ? "SPORTS" : "THE EVENING STAR", 256, 62, { size: side ? 52 : 44, font: DISPLAY, color: "#262220", align: "center" });
  g.fillStyle = "#262220"; g.fillRect(30, 84, 452, 4); g.fillRect(30, 92, 452, 1.5);
  text(g, side ? "HOME TEAM TAKES THE PENNANT" : "CITY OPENS NEW BRIDGE", 256, 136, { size: 30, font: DISPLAY, color: "#262220", align: "center" });
  // the photo box
  g.fillStyle = "#9a948a"; g.fillRect(40, 160, side ? 200 : 432, 150);
  g.fillStyle = "#6e6860"; for (let i = 0; i < 5; i++) g.fillRect(56 + R() * (side ? 150 : 380), 200 + R() * 90, 20 + R() * 40, 10 + R() * 40);
  // columns of text lines
  const cols = side ? [[260, 160], [40, 330], [260, 330]] : [[40, 330], [190, 330], [340, 330]];
  for (const [x0, y0] of cols) for (let y = y0; y < 680; y += 38) { const w = (side && x0 === 260 && y0 === 160 ? 212 : 132) * (0.75 + R() * 0.25); g.fillStyle = `rgba(40,36,32,${0.28 + R() * 0.1})`; g.fillRect(x0, y, w, 18); }
  blur(g, 512, 704, 3);   // bars, not hairline type (no shimmer)
});

/** his bouquet (256 x 512, transparent; the hand grip at (128, 470)): a paper cone, stems and five carnations / daisies.
 *  `wilt` 0 = fresh, 1 = wilted (heads drooping over the rim, duller colours, a fallen petal) */
export const bouquetTex = (wilt: 0 | 1) => tex8(`bouquet-${wilt}`, 256, 512, (g) => {
  g.clearRect(0, 0, 256, 512);
  const INKC = "#2a1a14", W = 6;
  const ink = (P: Pt[], s: number, w = W) => B.outline(g, P, { w, seed: s, color: INKC, k: 0.5 });
  const dull = (c: string) => (wilt ? B.mix(c, "#7a6a50", 0.38) : c);
  // stems (behind the cone's back half)
  const heads: [number, number, string, number][] = wilt
    ? [[58, 262, "#d8344a", 0], [98, 236, "#f2c43a", 1], [150, 246, "#f07aa0", 0], [196, 270, "#d8344a", 1], [128, 214, "#fbf6ea", 1]]
    : [[70, 120, "#d8344a", 0], [118, 82, "#f2c43a", 1], [170, 110, "#f07aa0", 0], [204, 160, "#d8344a", 1], [128, 150, "#fbf6ea", 1]];
  for (const [x, y] of heads) {
    const mid: Pt = wilt ? [x * 0.4 + 128 * 0.6, 200] : [(x + 128) / 2, (y + 300) / 2];
    B.stroke(g, B.smooth([[128, 330], mid, [x, y]], false, 3), { w: 7, seed: x + y, color: dull("#4f8a3a") });
  }
  // leaves
  for (const [x, y, r] of [[78, 250, -0.6], [180, 240, 0.6]] as [number, number, number][]) {
    const L = B.blob(x, wilt ? y + 40 : y, 16, 46, { rot: wilt ? r * 2.2 : r, seed: x, wob: 0.04, n: 30 });
    B.fill(g, L, dull("#5f9c45")); ink(L, x + 1, 4);
  }
  // blooms
  for (const [x, y, c, kind] of heads) {
    if (kind === 0) {   // carnation: a ruffled round
      const P = B.blob(x, y, 30, wilt ? 22 : 28, { wob: 0.16, seed: x * 3, n: 40, rot: wilt ? 0.9 : 0 });
      B.fill(g, P, dull(c)); B.flatShadow(g, P, B.mix(dull(c), "#5a1a20", 0.35), 4, 6); ink(P, x * 3 + 1, 5);
      B.stroke(g, B.smooth([[x - 14, y - 2], [x, y + 6], [x + 14, y - 4]], false, 2), { w: 3, seed: x, color: B.mix(dull(c), "#5a1a20", 0.5) });
    } else {             // daisy: petals around a yellow eye
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (wilt ? 0.3 : 0), len = wilt ? 17 : 24;
        const px = x + Math.cos(a) * len, py = y + Math.sin(a) * len * (wilt ? 0.6 : 1) + (wilt ? Math.abs(Math.sin(a)) * 8 : 0);
        const pe = B.blob(px, py, 7, wilt ? 12 : 14, { rot: a + Math.PI / 2, seed: x + i, wob: 0.05, n: 18 });
        B.fill(g, pe, dull(c === "#f2c43a" ? "#fbf6ea" : c)); ink(pe, x + i + 50, 2.5);
      }
      const e = B.blob(x, y, 11, 11, { seed: x + 9, n: 20 }); B.fill(g, e, dull("#f2b02a")); ink(e, x + 10, 3);
    }
  }
  if (wilt) { const pe = B.blob(200, 440, 10, 6, { rot: 0.5, seed: 99, n: 16 }); B.fill(g, pe, dull("#d8344a")); ink(pe, 98, 2.5); }
  // the paper cone (over the stems' feet): open at the top, the point in his fist
  const cone = B.wobble(B.smooth([[54, 290], [128, 270], [202, 290], [148, 478], [128, 492], [108, 478]], true, 2), 1.2, 7, true);
  B.fill(g, cone, "#f4ead8"); B.flatShadow(g, cone, "#d9c8ae", 8, 10); ink(cone, 8, W);
  B.stroke(g, B.smooth([[70, 300], [128, 330], [186, 300]], false, 2), { w: 3, seed: 9, color: "#c9b493" });
  // a ribbon at the grip
  const rb = B.blob(128, 420, 26, 10, { seed: 11, n: 24 }); B.fill(g, rb, "#d8344a"); ink(rb, 12, 3);
});
