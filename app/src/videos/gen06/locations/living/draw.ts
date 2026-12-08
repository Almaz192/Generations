// Video 06 living room: everything DRAWN (brush kit characters/brush.js via gen01 genz/draw, channel fonts) as cached
// canvas textures. Power-of-two sizes, mipmaps + anisotropy (owner: no moire / shimmer). All invented, no brands:
// wallpapers per era, wrapping papers, a braided rug, the snowy street seen through the window (eve / morning), the
// tree's needle spray, Christmas cards, pictures over the mantel, the potato skin, the 1962 B&W TV commercial
// ("FUNNY FACE KIT 98¢": a potato with a plastic face dancing), a yule-log TV picture.
import * as THREE from "three";
import { B, DISPLAY, HAND, Pt, rect, text } from "../../../gen01/locations/genz/draw";
import type { Era6 } from "../../eras";

const cache = new Map<string, THREE.CanvasTexture>();
/** cached sRGB canvas texture (power-of-two, mipmapped, anisotropic) */
export function tex6(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const k = `g06l|${key}`;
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

// ---------------------------------------------------------------- wallpapers (tile 512, repeat ~0.55 m)
export const wallpaper = (era: Era6) => tex6(`wall-${era}`, 512, 512, (g) => {
  const r = rnd(11);
  if (era === "e62") {
    // pale celery ground with a small atomic-age motif in rows (starbursts + boomerangs)
    g.fillStyle = "#e6e4c4"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 128 + (y % 2) * 64 + 32, cy = y * 128 + 48;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B.stroke(g, [[cx, cy], [cx + Math.cos(a) * 14, cy + Math.sin(a) * 14]], { w: 2, seed: x * 7 + y + k, color: "#b07a4a" }); }
      B.dab(g, cx, cy, 3, 3, "#c0563f", x + y * 5);
      const bx = cx + 52, by = cy + 52;
      B.fill(g, B.wobble([[bx - 16, by], [bx, by - 9], [bx + 16, by], [bx, by - 3]], 0.6, x + y * 3, true), "#6f9a8a");
    }
  } else if (era === "e81") {
    // wood-look paneling: vertical grooves, warm stained boards
    g.fillStyle = "#8a5a34"; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = B.mix("#8a5a34", x % 128 ? "#7a4c2a" : "#9a6a40", 0.5); g.fillRect(x, 0, 64, 512);
      for (let k = 0; k < 14; k++) { const yy = r() * 512, xx = x + 6 + r() * 52; B.stroke(g, [[xx, yy], [xx + (r() - 0.5) * 6, yy + 60 + r() * 90]], { w: 1.2, seed: x + k, color: "rgba(60,32,16,0.35)" }); }
      g.fillStyle = "#3a2214"; g.fillRect(x, 0, 3, 512);
    }
  } else if (era === "e98") {
    // hunter green with tiny cream fleur dots + a thin stripe (90s country)
    g.fillStyle = "#3e5a46"; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,240,210,0.07)"; g.fillRect(x + 28, 0, 8, 512); }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = x * 64 + (y % 2) * 32 + 8, cy = y * 64 + 32;
      B.dab(g, cx, cy, 3.2, 4.2, "#d8c79a", x * 9 + y); B.dab(g, cx - 4, cy + 4, 2, 2.4, "#b89a5e", x + y * 7);
    }
  } else if (era === "e15") {
    g.fillStyle = "#c9c6c0"; g.fillRect(0, 0, 512, 512);           // greige paint (plaster texture does the rest)
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},0.025)`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  } else {
    g.fillStyle = "#e9e1d4"; g.fillRect(0, 0, 512, 512);           // warm white limewash
    for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,250,240" : "120,100,80"},0.03)`; g.fillRect(r() * 512, r() * 512, 6, 6); }
  }
}, true);

// ---------------------------------------------------------------- wrapping paper (256 tile)
export const wrapPaper = (era: Era6, k: number) => tex6(`wrap-${era}-${k}`, 256, 256, (g) => {
  const P: Record<Era6, [string, string, string][]> = {
    e62: [["#c8302e", "#f4efe2", "#2e7a4a"], ["#3f8ac0", "#f4efe2", "#e8c14a"], ["#f2d8de", "#c8302e", "#ffffff"], ["#2e7a4a", "#f4efe2", "#c8302e"]],
    e81: [["#b82a24", "#e8c14a", "#2a5a34"], ["#2a5a34", "#e8c14a", "#b82a24"], ["#e8d8b0", "#8a3a24", "#3a6a3a"], ["#1e3a6a", "#e8e0c8", "#c8302e"]],
    e98: [["#9a1e2a", "#e8c860", "#1e4a2e"], ["#1e4a2e", "#f0e4c4", "#9a1e2a"], ["#2a3a7a", "#f0f0f4", "#c0c4d0"], ["#e8c860", "#9a1e2a", "#1e4a2e"]],
    e15: [["#f4f0ea", "#c89a8a", "#a8b4a8"], ["#d8c4a8", "#ffffff", "#8a9a8a"], ["#2e3a4a", "#e8c89a", "#ffffff"], ["#f4f0ea", "#2e3a4a", "#c8a06a"]],
    e26: [["#c8b49a", "#f4efe6", "#7a8a6e"], ["#7a8a6e", "#f4efe6", "#c8b49a"], ["#a8463a", "#f4efe6", "#e8d8c0"], ["#f4efe6", "#a8463a", "#7a8a6e"]],
  };
  const [bg, a, b] = P[era][k % 4];
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  const style = (k + ["e62", "e81", "e98", "e15", "e26"].indexOf(era)) % 4;
  if (style === 0) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {  // stars / snowflakes
    const cx = x * 64 + (y % 2) * 32 + 16, cy = y * 64 + 32;
    for (let q = 0; q < 6; q++) { const an = (q / 6) * Math.PI * 2 + 0.2; B.stroke(g, [[cx, cy], [cx + Math.cos(an) * 10, cy + Math.sin(an) * 10]], { w: 2.2, seed: x + y * 4 + q, color: a }); }
  }
  else if (style === 1) for (let x = -256; x < 512; x += 42) { B.stroke(g, [[x, 0], [x + 256, 256]], { w: 10, seed: x + 300, color: a }); B.stroke(g, [[x + 16, 0], [x + 272, 256]], { w: 3, seed: x + 400, color: b }); }
  else if (style === 2) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) B.dab(g, x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 5, 5, (x + y) % 3 ? a : b, x * 8 + y);
  else for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {            // little trees
    const cx = x * 64 + (y % 2) * 32 + 20, cy = y * 64 + 34;
    B.fill(g, B.wobble([[cx, cy - 18], [cx + 12, cy + 12], [cx - 12, cy + 12]], 0.8, x + y * 4, true), a);
    B.dab(g, cx, cy - 20, 3, 3, b, x * 3 + y);
  }
}, true);

// ---------------------------------------------------------------- rugs
/** 1962 oval braided rug (whole rug in one 1024 x 512 texture, alpha outside the oval) */
export const braidedRug = () => tex6("rug62", 1024, 512, (g) => {
  const cols = ["#7a3a2c", "#c8a46a", "#3f5a4a", "#a8643a", "#6a5a48", "#c87a4a", "#4a3a30"];
  for (let i = 0; i < 22; i++) {
    const k = 1 - i / 22, rx = 505 * k, ry = 250 * k;
    g.beginPath(); g.ellipse(512, 256, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = cols[(i * 3) % cols.length]; g.fill();
    // braid ticks
    const n = Math.round(rx * 0.25);
    for (let q = 0; q < n; q++) { const a = (q / n) * Math.PI * 2; const x = 512 + Math.cos(a) * (rx - 5), y = 256 + Math.sin(a) * (ry - 5); g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + 0.9) * 6, y + Math.sin(a + 0.9) * 6); g.stroke(); }
  }
});
/** 1998 / 2015 / 2026 area rug patterns (512 tile, whole rug) */
export const areaRug = (era: Era6) => tex6(`rug-${era}`, 512, 512, (g) => {
  if (era === "e98") {   // oriental-ish: burgundy field, navy border, a cream medallion
    g.fillStyle = "#1e2a4a"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#7a1e26"; g.fillRect(36, 36, 440, 440);
    B.stroke(g, rect(28, 28, 456, 456), { w: 4, seed: 3, color: "#d8c49a" });
    B.fill(g, B.wobble([[256, 120], [380, 256], [256, 392], [132, 256]], 2, 5, true), "#d8c49a");
    B.fill(g, B.wobble([[256, 160], [340, 256], [256, 352], [172, 256]], 2, 6, true), "#2a4a5a");
    for (let k = 0; k < 4; k++) B.dab(g, k % 2 ? 90 : 422, k < 2 ? 90 : 422, 26, 26, "#c8a46a", k);
  } else if (era === "e15") {  // grey + white trellis
    g.fillStyle = "#9a9a98"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = x * 64 + 32, cy = y * 64 + 32; B.stroke(g, [[cx - 30, cy], [cx, cy - 30], [cx + 30, cy], [cx, cy + 30], [cx - 30, cy]], { w: 4, seed: x * 8 + y, color: "#efeeea" }); }
  } else {                  // 2026 cream wool with a faint terracotta border
    g.fillStyle = "#e4dccc"; g.fillRect(0, 0, 512, 512);
    const r = rnd(3);
    for (let k = 0; k < 2000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "120,100,80"},0.06)`; g.fillRect(r() * 512, r() * 512, 2, 4); }
    B.stroke(g, rect(30, 30, 452, 452), { w: 6, seed: 7, color: "#b8765a" });
  }
});

// ---------------------------------------------------------------- the street through the window (1024 x 512)
export const streetView = (tod: "eve" | "morning", era: Era6) => tex6(`street-${tod}-${era}`, 1024, 512, (g) => {
  const eve = tod === "eve";
  const sky = g.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, eve ? "#0e1838" : "#9cc2e8"); sky.addColorStop(1, eve ? "#34507e" : "#e8eef4");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  const r = rnd(5);
  if (eve) for (let k = 0; k < 60; k++) B.dab(g, r() * 1024, r() * 200, 1.4, 1.4, "#f4f0ff", k);
  // houses across the street
  const houses = [[60, 240, 260, 130], [380, 250, 300, 120], [740, 236, 260, 134]];
  houses.forEach(([x, y, w, h], i) => {
    const wall = eve ? ["#2e3450", "#3a3448", "#2a3a44"][i] : ["#c8b8a0", "#a8b8c4", "#d8c8b4"][i];
    B.fill(g, B.wobble(rect(x, y, w, h), 1.2, i + 1, true), wall);
    B.fill(g, B.wobble([[x - 18, y + 2], [x + w / 2, y - 70], [x + w + 18, y + 2]], 1.2, i + 9, true), eve ? "#e8ecf4" : "#f4f6f8"); // snowy roof
    for (const wx of [0.2, 0.62]) B.fill(g, B.wobble(rect(x + w * wx, y + 34, 44, 46), 0.8, i * 5 + wx * 10, true), eve ? "#ffc070" : "#5a6a7a");
    // Christmas lights along the eave
    const cols = era === "e15" || era === "e26" ? ["#ffd9a0"] : ["#ff4a3a", "#4ad06a", "#3a8aff", "#ffc83a"];
    for (let q = 0; q <= 14; q++) { const t = q / 14, lx = x - 10 + (w + 20) * t; B.dab(g, lx, y + 6 + Math.sin(t * Math.PI * 7) * 3, eve ? 4 : 3, eve ? 4 : 3, eve ? cols[q % cols.length] : B.mix(cols[q % cols.length], "#888888", 0.5), q + i * 20); }
  });
  // snowy lawn + street
  B.fill(g, B.wobble([[0, 360], [1024, 352], [1024, 512], [0, 512]], 2, 4, true), eve ? "#b8c4dc" : "#f2f4f8");
  B.fill(g, B.wobble([[0, 392], [1024, 384], [1024, 420], [0, 428]], 1, 5, true), eve ? "#4a5068" : "#9a9ca4");
  // a snowy shrub + falling snow
  B.dab(g, 900, 470, 70, 34, eve ? "#3a4a4e" : "#4a6a4e", 8); B.dab(g, 900, 452, 64, 18, eve ? "#d8e0f0" : "#ffffff", 9);
  for (let k = 0; k < 90; k++) B.dab(g, r() * 1024, r() * 512, 2.2, 2.2, eve ? "rgba(240,244,255,0.85)" : "rgba(255,255,255,0.9)", 100 + k);
});

// ---------------------------------------------------------------- the tree: a needle spray (alpha) 512 x 256
/** coarse on purpose (owner: no shimmer): each twig has an opaque soft-lobed body under its needles, and fewer, thicker,
 *  longer needles, so the card is mostly solid and its alpha edge (alphaTest 0.5, opaque) is low-frequency and survives
 *  the mip chain without thinning out */
/** needle-card material flags: opaque pass (fixed draw order, depth write), cut at alpha 0.5 but with a 1-px smoothed
 *  edge (three's alpha-to-coverage shader path: smoothstep over fwidth) blended over what is already drawn; meshes
 *  using it get renderOrder 1 so walls/floor are drawn first (no halo) */
export const NEEDLE_MAT = { alphaTest: 0.5, alphaToCoverage: true, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: true } as const;
export const needleSpray = (seed: number, tone: string) => tex6(`needles4-${seed}-${tone}`, 512, 256, (g) => {
  const r = rnd(seed);
  g.clearRect(0, 0, 512, 256);
  g.filter = "blur(2.2px)";                       // a soft low-pass: no needle thinner than ~4 texels
  const body = B.mix(tone, "#0e2a16", 0.18);
  const twig = (x0: number, y0: number, x1: number, y1: number, len: number) => {
    // the body: a tapered dark-green band along the twig
    const n0 = 8;
    for (let i = 0; i < n0; i++) {
      const t = i / n0, t1 = (i + 1) / n0;
      g.strokeStyle = body; g.lineCap = "round"; g.lineWidth = len * 1.25 * (1 - 0.45 * t);
      g.beginPath(); g.moveTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); g.lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1); g.stroke();
    }
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 5.5);
    for (let i = 0; i < n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, side = i % 2 ? 1 : -1;
      const a = Math.atan2(y1 - y0, x1 - x0) + side * (0.7 + r() * 0.3), L = len * (0.85 + r() * 0.3) * (1 - 0.3 * t);
      const c = B.mix(tone, r() > 0.5 ? "#0e2a16" : "#4e7a46", r() * 0.22);
      g.strokeStyle = c; g.lineWidth = 5.5 + r() * 1.8; g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    g.strokeStyle = B.mix(tone, "#4a3220", 0.45); g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  twig(8, 128, 498, 124 + (r() - 0.5) * 10, 34);
  for (let k = 0; k < 6; k++) {
    const t = 0.16 + k * 0.13, x = 8 + 490 * t, side = k % 2 ? 1 : -1;
    twig(x, 128, x + 80 + r() * 50, 128 + side * (58 + r() * 28), 26);
  }
});

// ---------------------------------------------------------------- small drawn things
/** a Christmas card (front), 256 x 256 */
export const xmasCard = (k: number) => tex6(`card-${k}`, 256, 256, (g) => {
  const bgs = ["#f4efe2", "#b82a2a", "#1e4a2e", "#2a3a6a", "#f2e6d0"];
  g.fillStyle = bgs[k % 5]; g.fillRect(0, 0, 256, 256);
  const ink = k % 5 === 0 || k % 5 === 4 ? "#b82a2a" : "#f4efe2";
  if (k % 3 === 0) { B.fill(g, B.wobble([[128, 50], [190, 190], [66, 190]], 1.5, k, true), k % 5 === 2 ? "#e8e0c8" : "#2e6a3e"); B.dab(g, 128, 48, 10, 10, "#e8c14a", k); }
  else if (k % 3 === 1) { B.dab(g, 128, 150, 54, 50, "#f8f8f8", k); B.dab(g, 128, 84, 34, 32, "#f8f8f8", k + 1); B.dab(g, 120, 80, 4, 4, "#222", k + 2); B.dab(g, 138, 80, 4, 4, "#222", k + 3); B.dab(g, 130, 92, 6, 3, "#e8742a", k + 4); }
  else for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; B.stroke(g, [[128, 128], [128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70]], { w: 5, seed: k + q, color: ink }); }
  text(g, "Noel", 128, 228, { size: 30, font: HAND, color: ink, align: "center" });
});
/** potato skin (512 tile): tan with darker speckles, eyes and scuffs */
export const potatoSkin = () => tex6("potato-skin", 512, 512, (g) => {
  g.fillStyle = "#b8925e"; g.fillRect(0, 0, 512, 512);
  const r = rnd(42);
  for (let k = 0; k < 160; k++) B.dab(g, r() * 512, r() * 512, 10 + r() * 30, 8 + r() * 20, r() > 0.5 ? "rgba(150,110,60,0.35)" : "rgba(214,180,120,0.35)", k);
  for (let k = 0; k < 900; k++) { g.fillStyle = r() > 0.4 ? "rgba(90,60,30,0.5)" : "rgba(230,200,150,0.5)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  for (let k = 0; k < 10; k++) { const x = r() * 512, y = r() * 512; B.dab(g, x, y, 6, 4, "#6a4a28", 200 + k); B.dab(g, x + 1, y - 1, 3, 2, "#8a6a3a", 300 + k); }
}, true);

/** picture over the mantel per era (512 x 512) */
export const mantelPicture = (era: Era6) => tex6(`mantel-pic-${era}`, 512, 512, (g) => {
  if (era === "e62" || era === "e98") {        // a winter landscape painting
    g.fillStyle = era === "e62" ? "#8ab0c8" : "#6a8aa8"; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[0, 300], [140, 200], [260, 280], [380, 180], [512, 260], [512, 512], [0, 512]], 4, 3, true), "#eef2f6");
    for (let k = 0; k < 6; k++) { const x = 60 + k * 80, y = 330 + (k % 2) * 30; B.fill(g, B.wobble([[x, y - 90], [x + 34, y], [x - 34, y]], 1.5, k, true), "#2e4a3a"); }
    B.fill(g, B.wobble(rect(300, 330, 120, 80), 1.5, 9, true), "#8a3a2c"); B.fill(g, B.wobble([[290, 332], [360, 280], [430, 332]], 1.5, 10, true), "#f4f4f4");
    B.dab(g, 330, 370, 12, 14, "#ffcf6a", 11);
  } else if (era === "e81") {                  // a sailing ship print in browns
    g.fillStyle = "#d8c49a"; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[0, 340], [512, 330], [512, 512], [0, 512]], 3, 2, true), "#5a6a6a");
    B.fill(g, B.wobble([[150, 330], [380, 330], [350, 370], [180, 370]], 1.5, 3, true), "#5a3a24");
    B.fill(g, B.wobble([[260, 120], [260, 320], [170, 320]], 1.5, 4, true), "#f0e6d0");
    B.fill(g, B.wobble([[270, 140], [270, 320], [350, 320]], 1.5, 5, true), "#e8dcc4");
    B.stroke(g, [[262, 100], [262, 330]], { w: 4, seed: 6, color: "#3a2a1a" });
  } else {                                     // a round mirror look (cool grey-blue gradient with a soft reflection)
    g.fillStyle = era === "e15" ? "#b8c2c8" : "#cfc8bc"; g.fillRect(0, 0, 512, 512);
    B.fill(g, B.wobble([[60, 420], [200, 120], [260, 130], [120, 450]], 3, 7, true), "rgba(255,255,255,0.18)");
  }
});

// ---------------------------------------------------------------- TV pictures
/** 1962 commercial: our own "FUNNY FACE KIT" — a potato with plastic eyes / nose / mouth dancing in a spotlight, a
 *  jingle title card, the price "98¢". Black and white (painted in greys). 512 x 512 (shown 4:3). Frame i = 0..7. */
export const COMMERCIAL_FRAMES = 8;
export const commercialFrame = (i: number, phase: "dance" | "price") => tex6(`ad62-${phase}-${i % COMMERCIAL_FRAMES}`, 512, 512, (g) => {
  const f = i % COMMERCIAL_FRAMES;
  g.fillStyle = "#5a5a5a"; g.fillRect(0, 0, 512, 512);
  // studio spotlight floor
  const sp = g.createRadialGradient(256, 330, 20, 256, 330, 260); sp.addColorStop(0, "#d8d8d8"); sp.addColorStop(1, "#4a4a4a");
  g.fillStyle = sp; g.fillRect(0, 0, 512, 512);
  B.fill(g, B.wobble([[0, 380], [512, 372], [512, 512], [0, 512]], 2, 3, true), "#8a8a8a");
  // the potato: bounces and tilts with the frame
  const bob = Math.abs(Math.sin((f / COMMERCIAL_FRAMES) * Math.PI * 2)) * 34, tilt = Math.sin((f / COMMERCIAL_FRAMES) * Math.PI * 4) * 0.22;
  const cx = phase === "price" ? 170 : 256, cy = 260 - bob, s = phase === "price" ? 0.82 : 1;
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(s, s);
  B.dab(g, 0, 118 + bob / s, 80, 16, "rgba(40,40,40,0.5)", 3);                         // floor shadow
  // feet (plastic shoes) + arms
  B.dab(g, -40, 108, 30, 14, "#2a2a2a", 4); B.dab(g, 40, 108, 30, 14, "#2a2a2a", 5);
  const arm = f % 2 ? -1 : 1;
  B.stroke(g, [[-80, 10], [-120, -30 * arm], [-130, -60 * arm]], { w: 9, seed: 6, color: "#e8e8e8" });
  B.stroke(g, [[80, 10], [120, 30 * arm], [132, 0]], { w: 9, seed: 7, color: "#e8e8e8" });
  const body = B.wobble(B.blob(0, 0, 92, 110, { seed: 8, wob: 0.06 }), 1.5, 9, true);
  B.fill(g, body, "#a8a8a8"); B.outline(g, body, { w: 4, seed: 10, color: "#1a1a1a" });
  for (let k = 0; k < 8; k++) B.dab(g, Math.sin(k * 2.1) * 60, Math.cos(k * 1.7) * 70, 4, 3, "#7a7a7a", 20 + k);
  // plastic face: two white eyes with black pupils, a big round nose, smiling lips, a little hat
  for (const ex of [-30, 30]) { B.dab(g, ex, -34, 20, 22, "#f6f6f6", 30 + ex); B.outline(g, B.blob(ex, -34, 20, 22, { seed: 31 + ex }), { w: 3, seed: 32, color: "#1a1a1a" }); B.dab(g, ex + 4, -30, 9, 10, "#111", 33 + ex); }
  B.dab(g, 0, 2, 22, 18, "#404040", 34); B.dab(g, -6, -4, 7, 5, "#8a8a8a", 35);
  const lip = B.wobble([[-40, 36], [0, 30], [40, 36], [0, 62]], 1, 36, true);
  B.fill(g, lip, "#2e2e2e"); B.stroke(g, [[-30, 40], [0, 46], [30, 40]], { w: 3, seed: 37, color: "#f0f0f0" });
  B.fill(g, B.wobble(rect(-36, -132, 72, 30), 1, 38, true), "#1e1e1e"); B.fill(g, B.wobble(rect(-56, -106, 112, 10), 1, 39, true), "#1e1e1e");
  g.restore();
  // notes of the jingle
  if (phase === "dance") for (let k = 0; k < 3; k++) { const x = 80 + k * 170 + (f % 2) * 10, y = 90 + ((k + f) % 3) * 16; B.dab(g, x, y + 30, 11, 9, "#f0f0f0", 50 + k); B.stroke(g, [[x + 10, y + 30], [x + 10, y - 10]], { w: 4, seed: 60 + k, color: "#f0f0f0" }); }
  // title / price card
  if (phase === "price") {
    text(g, "FUNNY", 370, 150, { size: 64, font: DISPLAY, color: "#f6f6f6", ink: "#1a1a1a", lw: 6, align: "center", rot: -0.05 });
    text(g, "FACE KIT", 370, 214, { size: 52, font: DISPLAY, color: "#f6f6f6", ink: "#1a1a1a", lw: 6, align: "center", rot: -0.05 });
    const pop = 1 + 0.06 * Math.sin(f * 1.6);
    g.save(); g.translate(370, 330); g.scale(pop, pop);
    B.dab(g, 0, 0, 88, 66, "#f0f0f0", 70); B.outline(g, B.blob(0, 0, 88, 66, { seed: 71 }), { w: 5, seed: 72, color: "#1a1a1a" });
    text(g, "98¢", 0, 6, { size: 72, font: DISPLAY, color: "#1a1a1a", align: "center" });
    g.restore();
  } else {
    text(g, "FUNNY FACE KIT!", 256, 418, { size: 50, font: DISPLAY, color: "#f6f6f6", ink: "#1a1a1a", lw: 6, align: "center" });
  }
  // picture noise + rolling bar (kinescope look)
  const r = rnd(500 + f);
  for (let k = 0; k < 1400; k++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(0, ((f * 64) % 512), 512, 40);
});

/** yule-log TV picture (2015 / 2026 default screen), 512 x 512 (16:9 content), frame 0..5 */
export const YULE_FRAMES = 6;
export const yuleFrame = (i: number) => tex6(`yule-${i % YULE_FRAMES}`, 512, 512, (g) => {
  const f = i % YULE_FRAMES;
  g.fillStyle = "#140c08"; g.fillRect(0, 0, 512, 512);
  B.fill(g, B.wobble(rect(0, 380, 512, 132), 2, 1, true), "#2a1a12");
  for (let k = 0; k < 9; k++) B.fill(g, B.wobble(rect(k * 60 - 10, 60, 56, 320), 1.5, 3 + k, true), (k % 2 ? "#3a2418" : "#33200f"));
  const r = rnd(70 + f);
  B.dab(g, 256, 390, 190, 70, "rgba(255,120,30,0.25)", 4);
  for (let k = 0; k < 14; k++) {
    const x = 130 + k * 19 + (r() - 0.5) * 10, h = 80 + r() * 130;
    B.fill(g, B.wobble([[x - 18, 380], [x + (r() - 0.5) * 20, 380 - h], [x + 18, 380]], 2, k * 7 + f, true), k % 3 ? "#ff8a2a" : "#ffc04a");
    B.fill(g, B.wobble([[x - 8, 380], [x, 380 - h * 0.5], [x + 8, 380]], 1.5, k * 9 + f, true), "#fff0a0");
  }
  B.fill(g, B.wobble([[90, 400], [420, 380], [430, 430], [100, 446]], 2, 8, true), "#5a3a24");
  B.fill(g, B.wobble([[140, 420], [380, 440], [370, 470], [130, 462]], 2, 9, true), "#4a2e1c");
});

/** a kid's letter to Santa (256 x 512 = a 0.2 x 0.27 m sheet's 2:3 area, top = the far edge): era paper (1962 lined
 *  tablet paper, 1981 stationery with holly, 1998 loose-leaf with holes, 2015 / 2026 lined) + "Dear Santa," and `lines`
 *  handwritten lines (0..7, the letter grows while the kid writes). Text upright in the texture; lay the sheet turned to
 *  the kid (paper rule), so a camera facing the kid sees it upside-down. */
export const LETTER_LINES = 7;
export const santaLetter = (era: Era6, lines: number) => tex6(`letter-${era}-${Math.max(0, Math.min(LETTER_LINES, Math.round(lines)))}`, 256, 512, (g) => {
  const n = Math.max(0, Math.min(LETTER_LINES, Math.round(lines)));
  const bg = { e62: "#f3ecd8", e81: "#fbf2f0", e98: "#fbfbf6", e15: "#fdfdfb", e26: "#fbfaf4" }[era];
  g.fillStyle = bg; g.fillRect(0, 0, 256, 512);
  // drawn in a 256 x 364 space (the sheet's 0.19 x 0.27 aspect), stretched to the 512-high texture
  g.save(); g.scale(1, 512 / 364);
  const rule = era === "e81" ? "rgba(200,60,60,0.35)" : "rgba(80,120,200,0.4)";
  for (let y = 84; y < 356; y += 34) { g.fillStyle = rule; g.fillRect(14, y, 228, 1.5); }
  if (era !== "e81") { g.fillStyle = "rgba(220,80,80,0.45)"; g.fillRect(38, 0, 2, 364); }
  if (era === "e98") for (const y of [50, 182, 314]) B.dab(g, 18, y, 7, 7, "#d8d4c8", y);
  if (era === "e81") { for (let k = 0; k < 3; k++) B.dab(g, 210 + k * 10, 30 + (k % 2) * 8, 10, 7, "#2e7a3e", 80 + k); B.dab(g, 222, 40, 5, 5, "#c82a2a", 84); }
  if (era === "e62") { g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(0, 0, 256, 9); }
  const ink = { e62: "#2e2e3a", e81: "#2a3a8a", e98: "#5a2a8a", e15: "#1a1a24", e26: "#22304a" }[era];
  text(g, "Dear Santa,", 48, 66, { size: 30, font: HAND, color: ink });
  const r = rnd(900 + ["e62", "e81", "e98", "e15", "e26"].indexOf(era) * 31);
  for (let i = 0; i < n; i++) {
    const y = 84 + (i + 1) * 34 - 9, x0 = 48 + (i === 0 ? 14 : 0), x1 = 120 + r() * 110;
    const P: Pt[] = [];
    for (let x = x0; x <= x1; x += 6) P.push([x, y + Math.sin(x * 0.35 + i) * 4 + (r() - 0.5) * 3 - (x % 18 < 6 ? 5 : 0)]);
    B.stroke(g, P, { w: 2.6, seed: 40 + i, color: ink, smooth: false });
  }
  g.restore();
});

/** chunky knit (neutral light grey, multiplies the material colour): rows of V stitches, 256 tile */
export const knit = () => tex6("knit", 256, 256, (g) => {
  g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const x = c * 32, y = r * 32;
    for (const s of [-1, 1]) {
      const P: Pt[] = [[x + 16, y + 30], [x + 16 + s * 13, y + 4]];
      B.stroke(g, P, { w: 9, seed: r * 31 + c * 7 + (s > 0 ? 1 : 0), color: "#ffffff", smooth: false });
      B.stroke(g, [[x + 16 + s * 2, y + 30], [x + 16 + s * 15, y + 6]], { w: 2, seed: r * 17 + c, color: "rgba(0,0,0,0.25)", smooth: false });
    }
  }
}, true);
export type { Pt };
/** oak beam grain (repeat tile = 1 m x 1 m at the Build kit's world UVs): long wavy streaks along x, a few knots and
 *  hand-cut adze marks; neutral grey-brown so the material colour tints it */
export const oakGrain = () => tex6("oak-grain", 1024, 1024, (g) => {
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
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + R() * 0.05})`; const x = R() * 1024, y = R() * 1024; g.beginPath(); g.ellipse(x, y, 30 + R() * 40, 6 + R() * 8, 0, 0, Math.PI * 2); g.fill(); }
}, true);
