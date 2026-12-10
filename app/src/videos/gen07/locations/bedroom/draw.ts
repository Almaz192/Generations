// Video 07 bedroom (agent A): everything DRAWN with the brush kit (characters/brush.js via gen01 genz/draw) and the
// channel fonts, as cached canvas textures (power-of-two, mipmapped, anisotropic: no moire). All invented, no brands:
// era wall papers / paints, the morning street through the window, bedspreads, rugs, posters + a pennant, the glass
// thermometer's printed scale (94-108 °F), and the hook's video-class screen (h2).
import * as THREE from "three";
import { B, DISPLAY, HAND, Pt, rect, text } from "../../../gen01/locations/genz/draw";
import type { Era7 } from "../../eras";
import { wallpaper as wallpaper6, braidedRug } from "../../../gen06/locations/living/draw";

const INK = "#2c1a12";
const cache = new Map<string, THREE.CanvasTexture>();
/** cached sRGB canvas texture (power-of-two, mipmapped, anisotropic) */
export function tex7(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const k = `g07a|${key}`;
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
const speckle = (g: CanvasRenderingContext2D, n: number, a: number, seed: number, sz = 4) => {
  const r = rnd(seed);
  for (let k = 0; k < n; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "70,50,40"},${a})`; g.fillRect(r() * 512, r() * 512, sz, sz); }
};

// ---------------------------------------------------------------- walls (512 tile, repeat every ~0.6 m)
export const wallTex = (era: Era7): THREE.Texture => {
  if (era === "e62") return wallpaper6("e62");
  return tex7(`wall-${era}`, 512, 512, (g) => {
    if (era === "e86") {
      // a girl's room 1986: dusty pink with thin cream pin-stripes and tiny teal sprigs
      g.fillStyle = "#e9c3c6"; g.fillRect(0, 0, 512, 512);
      for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,246,236,0.55)"; g.fillRect(x + 30, 0, 4, 512); }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const cx = x * 64 + (y % 2) * 32 + 12, cy = y * 64 + 30;
        B.dab(g, cx, cy, 3, 5, "#5aa8a0", x * 9 + y, 0.6); B.dab(g, cx + 4, cy - 3, 2.4, 2.4, "#f4f0e6", x + y * 3);
      }
    } else if (era === "e01") {
      // a boy's room 2001: sky-blue paint
      g.fillStyle = "#a9c6e2"; g.fillRect(0, 0, 512, 512); speckle(g, 500, 0.03, 4, 5);
    } else if (era === "e17") {
      g.fillStyle = "#f1e6e1"; g.fillRect(0, 0, 512, 512); speckle(g, 500, 0.025, 5, 5);    // blush white
    } else {
      g.fillStyle = "#c9d3c8"; g.fillRect(0, 0, 512, 512); speckle(g, 600, 0.03, 6, 6);     // sage limewash
    }
  }, true);
};

// ---------------------------------------------------------------- the street through the window (morning, autumn, no snow)
export const morningView = () => tex7("view-morning", 1024, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, "#8fbce6"); sky.addColorStop(1, "#e6eef4");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  // two soft clouds
  for (const [x, y, s] of [[230, 90, 1], [760, 60, 0.8]] as [number, number, number][]) for (let k = 0; k < 5; k++) B.dab(g, x + (k - 2) * 40 * s, y + (k % 2) * 10, 52 * s, 26 * s, "rgba(255,255,255,0.85)", k + x);
  // houses across the street (pastel siding, dark roofs, white trims)
  const houses: [number, number, number, number, string][] = [[40, 250, 280, 130, "#d8c8a8"], [390, 258, 300, 122, "#a9bccb"], [760, 246, 250, 134, "#e2d2c0"]];
  houses.forEach(([x, y, w, h, wall], i) => {
    B.fill(g, B.wobble(rect(x, y, w, h), 1.2, i + 1, true), wall);
    B.fill(g, B.wobble([[x - 16, y + 2], [x + w / 2, y - 64], [x + w + 16, y + 2]], 1.2, i + 9, true), "#5a4a46");
    for (const wx of [0.18, 0.62]) {
      B.fill(g, B.wobble(rect(x + w * wx, y + 30, 46, 48), 0.8, i * 5 + wx * 10, true), "#f6f2ea");
      B.fill(g, B.wobble(rect(x + w * wx + 5, y + 35, 36, 38), 0.8, i * 7 + wx * 10, true), "#6a7a8a");
    }
    B.fill(g, B.wobble(rect(x + w * 0.44, y + 58, 34, 72), 0.8, i * 3, true), ["#8a3a2a", "#2a4a5a", "#3a5a3a"][i]);
  });
  // lawns, a sidewalk, the street
  B.fill(g, B.wobble([[0, 372], [1024, 366], [1024, 512], [0, 512]], 2, 4, true), "#7ea05a");
  B.fill(g, B.wobble([[0, 398], [1024, 394], [1024, 432], [0, 438]], 1, 5, true), "#8e9096");
  B.fill(g, B.wobble([[0, 444], [1024, 440], [1024, 452], [0, 456]], 1, 6, true), "#cfcac0");
  // an autumn maple (left) + a shrub (right)
  B.fill(g, B.wobble([[150, 470], [160, 300], [172, 300], [184, 470]], 1.5, 11, true), "#5a3e2a");
  for (let k = 0; k < 16; k++) { const a = k * 0.9, r = 70 + (k % 4) * 14; B.dab(g, 166 + Math.cos(a) * r * 0.9, 250 + Math.sin(a) * r * 0.6, 54, 44, ["#d8762a", "#e2a03a", "#c8542a", "#9aa040"][k % 4], 40 + k); }
  B.dab(g, 900, 470, 74, 36, "#4a6a3e", 8); B.dab(g, 880, 455, 50, 22, "#5e8048", 9);
}, false);

// ---------------------------------------------------------------- bedspreads (repeat)
/** e62 chenille: cream ground with rows of tufted dots and a medallion lattice */
export const spreadTex = (era: Era7) => tex7(`spread-${era}`, 512, 512, (g) => {
  const r = rnd(21);
  if (era === "e62") {
    g.fillStyle = "#efe8d8"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < 512; x += 16) B.dab(g, x, y, 2.6, 2.6, "#e2d6bc", x + y);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const cx = x * 256 + 128, cy = y * 256 + 128;
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; B.dab(g, cx + Math.cos(a) * 64, cy + Math.sin(a) * 64, 5, 5, "#d6c6a2", k); B.dab(g, cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, 4, 4, "#c9b48c", k + 20); }
      B.dab(g, cx, cy, 10, 10, "#c9b48c", 3);
    }
  } else if (era === "e86") {
    // memphis-style: white ground, hot-pink / teal / yellow triangles and squiggles
    g.fillStyle = "#f6f2f2"; g.fillRect(0, 0, 512, 512);
    const cols = ["#ff5aa0", "#2ab4b0", "#ffd23a", "#7a5ad8"];
    for (let k = 0; k < 26; k++) {
      const x = r() * 512, y = r() * 512, s = 18 + r() * 22, c = cols[k % 4];
      if (k % 3 === 0) B.fill(g, B.wobble([[x, y - s], [x + s, y + s * 0.7], [x - s, y + s * 0.7]], 0.8, k, true), c);
      else if (k % 3 === 1) B.stroke(g, Array.from({ length: 7 }, (_, i) => [x - s + i * s / 3, y + (i % 2 ? -8 : 8)] as Pt), { w: 5, seed: k, color: c });
      else B.dab(g, x, y, s * 0.5, s * 0.5, c, k);
    }
  } else if (era === "e01") {
    // navy / green tartan
    g.fillStyle = "#24365a"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = "rgba(40,110,70,0.55)"; g.fillRect(i * 128 + 20, 0, 52, 512); g.fillRect(0, i * 128 + 20, 512, 52);
      g.fillStyle = "rgba(240,200,80,0.7)"; g.fillRect(i * 128 + 96, 0, 4, 512); g.fillRect(0, i * 128 + 96, 512, 4);
      g.fillStyle = "rgba(200,40,40,0.6)"; g.fillRect(i * 128 + 110, 0, 3, 512); g.fillRect(0, i * 128 + 110, 512, 3);
    }
  } else if (era === "e17") {
    // white waffle duvet with a grey stripe near the hem (the plaster-like texture comes from the cloth normal)
    g.fillStyle = "#f2efec"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(0,0,0,0.035)"; g.fillRect(0, y, 512, 2); }
    for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(0,0,0,0.035)"; g.fillRect(x, 0, 2, 512); }
  } else {
    g.fillStyle = "#34466e"; g.fillRect(0, 0, 512, 512); speckle(g, 400, 0.04, 9, 4);    // navy
  }
}, true);

// ---------------------------------------------------------------- rugs
export const rugTex = (era: Era7) => {
  if (era === "e62") return braidedRug();
  return tex7(`rug-${era}`, 512, 512, (g) => {
    const r = rnd(31);
    const base = era === "e86" ? "#f2a6c4" : era === "e01" ? "#3a5a8a" : era === "e17" ? "#f4f2ee" : "#e4dccc";
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "60,40,40"},${era === "e17" ? 0.05 : 0.07})`; g.fillRect(r() * 512, r() * 512, 2, 5); }
    if (era === "e01") {   // a road-map play rug: grey roads, white dashes
      for (const y of [150, 360]) { g.fillStyle = "#5a5e66"; g.fillRect(0, y, 512, 46); for (let x = 10; x < 512; x += 40) { g.fillStyle = "#f4f0e0"; g.fillRect(x, y + 21, 20, 4); } }
      g.fillStyle = "#5a5e66"; g.fillRect(300, 0, 46, 512);
      B.dab(g, 120, 260, 40, 30, "#4a8a4a", 3); B.dab(g, 430, 90, 34, 26, "#4a8a4a", 4);
    }
    if (era === "e26") B.stroke(g, rect(26, 26, 460, 460), { w: 6, seed: 7, color: "#b8765a" });
  });
};

// ---------------------------------------------------------------- posters + pennant (all invented)
const posterBase = (g: CanvasRenderingContext2D, w: number, h: number, bg: string) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); };
/** 1962: a felt pennant "EAGLES" (a made-up school team) */
export const pennant62 = () => tex7("pennant62", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256);
  const p: Pt[] = [[10, 20], [500, 128], [10, 236]];
  B.fill(g, B.wobble(p, 1, 3, true), "#a8282a");
  B.fill(g, B.wobble([[10, 20], [56, 30], [56, 226], [10, 236]], 0.8, 4, true), "#f4ecd8");
  text(g, "EAGLES", 230, 138, { size: 58, font: DISPLAY, color: "#f4ecd8", align: "center", ink: null });
});
/** 1962: a rocket-to-the-moon print */
export const poster62 = () => tex7("poster62", 256, 512, (g) => {
  posterBase(g, 256, 512, "#1e2a4a");
  for (let k = 0; k < 40; k++) B.dab(g, (k * 53) % 256, (k * 97) % 300, 1.6, 1.6, "#f4f0d0", k);
  B.dab(g, 190, 90, 34, 34, "#e8e2c4", 5);
  B.fill(g, B.wobble([[128, 150], [160, 250], [160, 380], [96, 380], [96, 250]], 1, 6, true), "#e8e4dc");
  B.fill(g, B.wobble([[96, 330], [60, 400], [96, 380]], 0.8, 7, true), "#c8402a"); B.fill(g, B.wobble([[160, 330], [196, 400], [160, 380]], 0.8, 8, true), "#c8402a");
  B.dab(g, 128, 400, 18, 30, "#ffb040", 9);
  text(g, "TO THE MOON!", 128, 470, { size: 30, font: DISPLAY, color: "#ffd25a", align: "center", ink: null });
});
/** 1986: a made-up pop act poster (neon grid sunset + a big star) */
export const poster86a = () => tex7("poster86a", 256, 512, (g) => {
  posterBase(g, 256, 512, "#1a1238");
  for (let k = 0; k < 6; k++) { g.fillStyle = ["#ff3a8a", "#ff6a5a", "#ffa24a", "#ffd24a", "#ff6a5a", "#ff3a8a"][k]; g.fillRect(0, 200 + k * 14, 256, 8); }
  for (let x = -256; x < 512; x += 32) B.stroke(g, [[128, 300], [x, 512]], { w: 2, seed: x, color: "#3ae0ff" });
  for (let y = 320; y < 512; y += 30) B.stroke(g, [[0, y], [256, y]], { w: 2, seed: y, color: "#3ae0ff" });
  text(g, "STARLITE", 128, 110, { size: 50, font: DISPLAY, color: "#ff5ab4", align: "center", ink: "#ffffff", lw: 3 });
  text(g, "summer tour", 128, 160, { size: 30, font: HAND, color: "#ffffff", align: "center", ink: null });
});
/** 1986: a unicorn + rainbow poster */
export const poster86b = () => tex7("poster86b", 256, 512, (g) => {
  posterBase(g, 256, 512, "#bfe6ff");
  ["#ff5a5a", "#ffa23a", "#ffe24a", "#5ad06a", "#4a8aff", "#9a5ad8"].forEach((c, i) => B.stroke(g, B.arcPts(128, 330, 150 - i * 14, 150 - i * 14, Math.PI, Math.PI * 2, 40), { w: 13, seed: i, color: c }));
  B.dab(g, 60, 330, 46, 24, "#ffffff", 3); B.dab(g, 196, 330, 46, 24, "#ffffff", 4);
  B.fill(g, B.wobble([[90, 420], [110, 360], [160, 350], [178, 300], [196, 320], [184, 370], [170, 420]], 1, 5, true), "#ffffff");
  B.fill(g, B.wobble([[178, 300], [196, 250], [190, 304]], 0.6, 6, true), "#ffd24a");
  text(g, "dream big", 128, 480, { size: 36, font: HAND, color: "#7a3aa8", align: "center", ink: null });
});
/** 2017: a "good vibes" lettering print */
export const poster17 = () => tex7("poster17", 256, 512, (g) => {
  posterBase(g, 256, 512, "#f6e6dc");
  B.dab(g, 128, 210, 90, 90, "#f2b8a8", 3);
  text(g, "good", 128, 190, { size: 54, font: HAND, color: "#3a2a2a", align: "center", ink: null });
  text(g, "vibes", 128, 250, { size: 54, font: HAND, color: "#3a2a2a", align: "center", ink: null });
  text(g, "only", 128, 310, { size: 40, font: HAND, color: "#c8705a", align: "center", ink: null });
  for (let k = 0; k < 7; k++) B.dab(g, 40 + k * 30, 420 + (k % 2) * 10, 6, 6, "#c8a06a", k);
});

// ---------------------------------------------------------------- the glass thermometer's printed scale (94 .. 108 °F)
/** scale strip, 1024 x 128: x from 0 (the bulb end, 94) to 1 (108) maps THERMO_SCALE.u0 .. u1 */
export const THERMO_SCALE = { u0: 0.12, u1: 0.93 };
export const thermoScale = () => tex7("thermo-scale-v2", 1024, 128, (g) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 1024, 128);
  const x = (v: number) => (THERMO_SCALE.u0 + (THERMO_SCALE.u1 - THERMO_SCALE.u0) * ((v - 94) / 14)) * 1024;
  // the glass bore (the mercury runs in it: THERMO_BORE_Y), ticks above it, big numbers under it
  g.fillStyle = "#e2ddd0"; g.fillRect(x(94) - 40, 40, x(108) - x(94) + 50, 16);
  for (let t = 94; t <= 108.001; t += 0.2) {
    const k = Math.round((t - 94) * 5), big = k % 5 === 0, mid = k % 5 === 0 && Math.round(t) % 2 === 0;
    g.fillStyle = INK; g.fillRect(x(t) - 1.5, 4, 3, big ? 32 : 16);
    if (mid) text(g, String(Math.round(t)), x(t), 102, { size: 50, font: DISPLAY, color: Math.round(t) >= 100 ? "#c42a1e" : INK, align: "center", ink: null });
  }
  // the normal mark: a red arrow at 98.6
  B.fill(g, [[x(98.6), 60], [x(98.6) - 9, 72], [x(98.6) + 9, 72]], "#c42a1e");
});
/** the bore's centre on the scale strip (0 = top .. 1 = bottom) */
export const THERMO_BORE_Y = 48 / 128;

// ---------------------------------------------------------------- the hook's video class (640 x 360 design units)
export const CLASS_DW = 640, CLASS_DH = 360;
/** the "wake up" + video-class grid on the hook laptop (h2). u = 0 off, 0..1 the join animation (tiles pop in);
 *  `wave` = the teacher's waving frame */
export function drawClass(g: CanvasRenderingContext2D, u: number, wave: number) {
  g.fillStyle = "#0e1116"; g.fillRect(0, 0, CLASS_DW, CLASS_DH);
  if (u <= 0) return;
  g.fillStyle = "#1c2230"; g.fillRect(0, 0, CLASS_DW, CLASS_DH);
  // top bar: a made-up class app
  g.fillStyle = "#2e7cf6"; g.fillRect(0, 0, CLASS_DW, 34);
  text(g, "ClassLoop", 14, 24, { size: 24, font: DISPLAY, color: "#ffffff", ink: null });
  B.dab(g, 600, 17, 8, 8, "#ff4a4a", 2);
  text(g, "LIVE", 586, 24, { size: 18, font: DISPLAY, color: "#ffffff", ink: null, align: "right" });
  // tiles 3 x 2: the teacher big on the left, classmates
  const tiles: [number, number, number, number][] = [[10, 44, 300, 250], [320, 44, 150, 122], [480, 44, 150, 122], [320, 172, 150, 122], [480, 172, 150, 122]];
  const bgs = ["#d8c8a8", "#a8c4d8", "#e2b8b8", "#b8d8b0", "#d0c0e0"];
  const skins = ["#e8b896", "#c98e68", "#f0c8a8", "#8a5a3e", "#e0a882"];
  const hairs = ["#6a3a1e", "#1e1a1a", "#d8a040", "#2a1a12", "#8a4a2a"];
  const shirts = ["#3a6a9a", "#e2692a", "#5aa05a", "#f2c84a", "#9a5ad8"];
  tiles.forEach(([x, y, w, h], i) => {
    const pop = Math.max(0, Math.min(1, u * 5 - i * 0.6));
    if (pop <= 0) { g.fillStyle = "#2a3040"; g.fillRect(x, y, w, h); return; }
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = bgs[i]; g.fillRect(x, y, w, h);
    const cx = x + w / 2, s = h / 120;
    // a person: shirt, head, hair, eyes, smile (brush shapes)
    B.fill(g, B.wobble([[cx - 46 * s, y + h], [cx - 40 * s, y + h - 34 * s], [cx + 40 * s, y + h - 34 * s], [cx + 46 * s, y + h]], 0.8, i + 3, true), shirts[i]);
    B.dab(g, cx, y + h - 64 * s, 26 * s, 30 * s, skins[i], i + 10, 0, 0.05);
    B.dab(g, cx, y + h - 86 * s, 27 * s, 13 * s, hairs[i], i + 20, 0, 0.1);
    B.dab(g, cx - 9 * s, y + h - 66 * s, 2.6 * s, 3.2 * s, INK, i + 30); B.dab(g, cx + 9 * s, y + h - 66 * s, 2.6 * s, 3.2 * s, INK, i + 31);
    B.stroke(g, B.arcPts(cx, y + h - 56 * s, 9 * s, 6 * s, 0.2, Math.PI - 0.2, 10), { w: 2 * s, seed: i, color: INK });
    if (i === 0) {
      // the teacher waves: a hand + forearm swinging
      const a = -0.5 + 0.5 * Math.sin(wave * 1.3);
      const hx = cx + 62 * s + Math.sin(a) * 18 * s, hy = y + h - 80 * s;
      B.stroke(g, [[cx + 40 * s, y + h - 30 * s], [hx, hy]], { w: 12 * s, seed: 5, color: shirts[0] });
      B.dab(g, hx, hy - 6 * s, 9 * s, 11 * s, skins[0], 6, a);
      g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(x + 6, y + h - 28, 150, 22);
      text(g, "Ms. Reyes", x + 14, y + h - 11, { size: 18, font: HAND, color: "#ffffff", ink: null });
    }
    g.restore();
    g.globalAlpha = 1;
  });
  // the bottom bar: mic / cam / leave
  g.fillStyle = "#121620"; g.fillRect(0, 304, CLASS_DW, 56);
  B.dab(g, 270, 332, 16, 16, "#3a4256", 1); B.dab(g, 320, 332, 16, 16, "#3a4256", 2); B.dab(g, 370, 332, 18, 14, "#e2442a", 3);
  text(g, "Period 1 - Homeroom", 14, 340, { size: 20, font: HAND, color: "#cfd6e6", ink: null });
}

// ---------------------------------------------------------------- the hallway behind the door (seen past Mom in the doorway)
/** a family snapshot in a frame (era colour cast: 1962 sepia, 1986 warm faded, 2001 bright, 2017/2026 crisp) */
export const hallPhoto = (era: Era7, k: number) => tex7(`hall-photo-${era}-${k}`, 256, 256, (g) => {
  const cast = era === "e62" ? ["#d9c8a4", "#8a7254", "#5a4632", "#b8a07a"] : era === "e86" ? ["#e8c8a0", "#c06a4a", "#5a6a8a", "#d8a070"]
    : era === "e01" ? ["#bfe0f4", "#3a8a4a", "#e06a3a", "#f2d27a"] : ["#e8eef2", "#7aa0b8", "#e8b08a", "#5a6a5a"];
  const r = rnd(77 + k * 13);
  g.fillStyle = cast[0]; g.fillRect(0, 0, 256, 256);
  if (k % 3 === 0) {
    // two grown-ups and a kid, heads in a row
    B.fill(g, B.wobble([[0, 196], [256, 190], [256, 256], [0, 256]], 1, k, true), cast[1]);
    ([[70, 120, 30, cast[2]], [180, 112, 32, cast[3]], [126, 160, 22, cast[2]]] as [number, number, number, string][]).forEach(([x, y, s, c], i) => {
      B.fill(g, B.wobble([[x - s * 1.3, 256], [x - s, y + s * 1.1], [x + s, y + s * 1.1], [x + s * 1.3, 256]], 1, i + k, true), c);
      B.dab(g, x, y, s * 0.78, s * 0.9, era === "e62" ? "#e8d4b0" : "#f0c8a4", i + 3 + k);
      B.dab(g, x, y - s * 0.55, s * 0.82, s * 0.45, i === 2 ? "#6a4a2a" : "#3a2a1a", i + 9 + k);
    });
  } else if (k % 3 === 1) {
    // a lake + hills (vacation)
    B.fill(g, B.wobble([[0, 120], [70, 80], [140, 110], [210, 70], [256, 100], [256, 256], [0, 256]], 1.5, k, true), cast[3]);
    B.fill(g, B.wobble([[0, 160], [256, 150], [256, 256], [0, 256]], 1, k + 1, true), cast[1]);
    B.dab(g, 200, 50, 18, 18, "#fff4d8", k + 2);
  } else {
    // a kid's school portrait (blue-grey backdrop)
    g.fillStyle = era === "e62" ? "#a89a80" : "#8aa0b8"; g.fillRect(0, 0, 256, 256);
    B.fill(g, B.wobble([[56, 256], [70, 186], [186, 186], [200, 256]], 1, k, true), cast[2]);
    B.dab(g, 128, 130, 44, 52, "#f0c8a4", k + 3); B.dab(g, 128, 92, 48, 28, "#5a3a22", k + 4);
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,30,20"},0.05)`; g.fillRect(r() * 256, r() * 256, 3, 3); }
});
/** the hallway runner rug */
export const runnerTex = (era: Era7) => tex7(`runner-${era}`, 256, 1024, (g) => {
  const [base, band, dot] = era === "e62" ? ["#8a2a26", "#d8b46a", "#2a3a5a"] : era === "e86" ? ["#5a7a8a", "#e8dccc", "#c86a5a"]
    : era === "e01" ? ["#6a4a3a", "#c8a46a", "#2a4a3a"] : era === "e17" ? ["#e8e2d8", "#3a3a40", "#c8b8a0"] : ["#c8c0b0", "#5a6a7a", "#e4dccc"];
  g.fillStyle = base; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = band; g.fillRect(14, 0, 10, 1024); g.fillRect(232, 0, 10, 1024);
  for (let y = 40; y < 1024; y += 96) { B.fill(g, B.wobble([[128, y], [170, y + 40], [128, y + 80], [86, y + 40]], 0.8, y, true), band); B.dab(g, 128, y + 40, 10, 10, dot, y + 1); }
  const r = rnd(91);
  for (let k = 0; k < 1800; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "30,20,20"},0.06)`; g.fillRect(r() * 256, r() * 1024, 2, 5); }
}, true);
