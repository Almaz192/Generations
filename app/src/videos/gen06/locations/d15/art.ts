// Video 06, 2015 (agent D): everything drawn (brush kit) for the garage and the TV news. Textures are made once, cached.
import * as THREE from "three";
import { paintTex } from "../../../gen01/paint";
import { B as BR, DISPLAY, HAND } from "../../../gen01/locations/genz/draw";

type Pt = [number, number];
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rr = (x: number, y: number, w: number, h: number, r: number, seed: number, wob = 0.8) => BR.wobble(BR.roundPoly(rect(x, y, w, h), r), wob, seed, true);

const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, font = DISPLAY, align: CanvasTextAlign = "center", rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px "${font}"`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
};

/** a flame pictogram (brush): teardrop with an inner tongue */
export function flame(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, c1: string, c2: string, seed = 3) {
  const P: Pt[] = [[0, -1.0], [0.28, -0.55], [0.55, -0.12], [0.5, 0.4], [0.2, 0.82], [0, 0.9], [-0.22, 0.8], [-0.5, 0.4], [-0.52, -0.05], [-0.3, -0.35], [-0.2, -0.1], [-0.1, -0.55]]
    .map(([x, y]) => [cx + x * s, cy + y * s] as Pt);
  const S = BR.smooth(BR.wobble(P, s * 0.02, seed, true), true, 4);
  BR.fill(g, S, c1);
  const Q: Pt[] = [[0, -0.3], [0.22, 0.12], [0.2, 0.5], [0, 0.72], [-0.2, 0.5], [-0.2, 0.1]].map(([x, y]) => [cx + x * s, cy + y * s + s * 0.08] as Pt);
  BR.fill(g, BR.smooth(Q, true, 4), c2);
}

// ---------------------------------------------------------------- the fire extinguisher label (wrapped round the bottle)
export const extLabel = () => paintTex("g06-ext-label", 512, 512, (g) => {
  g.fillStyle = "#d3281f"; g.fillRect(0, 0, 512, 512);
  // a worn white label panel on the front (u 0.25..0.75 is the face the camera sees)
  BR.fill(g, rr(150, 70, 212, 330, 16, 3, 1.2), "#f6f1e4");
  BR.outline(g, rr(150, 70, 212, 330, 16, 3, 1.2), { w: 5, color: "#4a1a14" });
  flame(g, 256, 150, 46, "#e8402a", "#ffb934", 5);
  // the hand-drawn "no flame" lines are not needed; a plain pictogram + words
  label(g, "FIRE", 256, 230, 54, "#c3231a");
  label(g, "EXTINGUISHER", 256, 276, 32, "#c3231a");
  BR.stroke(g, [[176, 300], [336, 298]], { w: 4, seed: 8, color: "#4a1a14", taper: [0.2, 0.2] });
  label(g, "A  B  C", 256, 338, 40, "#2a2a30");
  label(g, "PULL  AIM  SQUEEZE  SWEEP", 256, 376, 15, "#5a4a44", HAND);
  // scuffs
  for (let i = 0; i < 9; i++) BR.dab(g, 30 + ((i * 53) % 90), 40 + ((i * 97) % 400), 14 + (i % 3) * 6, 3, "#b82219", i + 2);
});

/** the red wall sign above it (a plain pictogram: no real standard's artwork) */
export const extSign = () => paintTex("g06-ext-sign", 512, 512, (g) => {
  g.scale(512 / 384, 1);
  g.fillStyle = "#d3281f"; g.fillRect(0, 0, 384, 512);
  BR.outline(g, rr(14, 14, 356, 484, 22, 7, 1.2), { w: 7, color: "#f6f1e4" });
  // extinguisher pictogram (white): bottle + hose + flames
  const b = rr(88, 150, 88, 190, 30, 2, 1);
  BR.fill(g, b, "#f6f1e4");
  BR.fill(g, rr(112, 112, 40, 48, 8, 4, 0.8), "#f6f1e4");
  BR.stroke(g, [[134, 118], [196, 104], [230, 140], [236, 190]], { w: 12, seed: 5, color: "#f6f1e4", taper: [0.1, 0.3] });
  flame(g, 290, 258, 50, "#f6f1e4", "#d3281f", 9);
  flame(g, 230, 292, 30, "#f6f1e4", "#d3281f", 2);
  label(g, "FIRE", 192, 396, 70, "#f6f1e4");
  label(g, "EXTINGUISHER", 192, 450, 44, "#f6f1e4");
});

// ---------------------------------------------------------------- cardboard boxes
export const boxFront = (what: string, seed = 1) => paintTex(`g06-xbox-${what}`, 512, 512, (g) => {
  g.scale(1, 512 / 384);
  g.fillStyle = "#b9894f"; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 40; i++) BR.dab(g, (i * 97) % 512, (i * 53) % 384, 30, 3, i % 2 ? "#c4955a" : "#ae7e45", i + seed);
  BR.fill(g, rect(0, 168, 512, 28), "#8a6330");                      // flap seam
  BR.fill(g, rect(0, 174, 512, 14), "#d9c28f");                      // tape
  // marker lettering
  g.save(); g.translate(256, 262); g.rotate(-0.03);
  g.font = `110px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#b21f1a"; g.fillText("XMAS", 0, 0); g.restore();
  label(g, what, 256, 336, 44, "#1f1a16", HAND, "center", -0.02);
  // a green tree sketch
  BR.stroke(g, [[420, 300], [450, 240], [480, 300], [420, 300]], { w: 6, seed: 3, color: "#2f6a3a" });
});
export const boxSide = (seed = 2) => paintTex(`g06-xbox-side-${seed}`, 256, 256, (g) => {
  g.fillStyle = "#a9794a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) BR.dab(g, (i * 71) % 256, (i * 43) % 256, 22, 3, i % 2 ? "#b4845a" : "#9c6c3e", i + seed);
  BR.fill(g, rect(0, 120, 256, 12), "#d9c28f");
});

// ---------------------------------------------------------------- pegboard with tool outlines
export const pegboard = () => paintTex("g06-pegboard", 1024, 512, (g) => {
  g.scale(1024 / 768, 1);
  g.fillStyle = "#b99a6a"; g.fillRect(0, 0, 768, 512);
  for (let y = 18; y < 512; y += 36) for (let x = 18; x < 768; x += 36) { g.fillStyle = "rgba(60,40,20,0.55)"; g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
  const col = "#e6e0d2", ink = "#3a2a1c";
  const tool = (pts: Pt[], seed: number, fill?: string) => { const S = BR.smooth(BR.wobble(pts, 1.2, seed, true), true, 4); BR.fill(g, S, fill ?? "#cdb88c"); BR.outline(g, S, { w: 4, color: ink }); };
  // hammer, wrench, saw, pliers, tape measure, screwdriver rack, hanging drill
  tool([[90, 70], [250, 70], [250, 100], [185, 100], [185, 220], [155, 220], [155, 100], [90, 100]], 1, "#d9d3c6");
  tool([[310, 60], [340, 60], [350, 110], [400, 190], [372, 230], [330, 170], [300, 110]], 2, "#d9d3c6");
  tool([[440, 90], [700, 90], [700, 120], [560, 150], [440, 130]], 3, "#e4dfd0");
  tool([[90, 300], [130, 300], [150, 370], [170, 300], [210, 300], [190, 420], [110, 420]], 4, "#d9d3c6");
  tool([[290, 310], [400, 310], [400, 400], [290, 400]], 5, "#e8a22b");
  for (let i = 0; i < 4; i++) tool([[470 + i * 46, 300], [490 + i * 46, 300], [490 + i * 46, 410], [470 + i * 46, 410]], 6 + i, i % 2 ? "#d9d3c6" : "#c93b2a");
  tool([[640, 280], [720, 280], [720, 330], [690, 330], [690, 440], [660, 440], [660, 330], [640, 330]], 11, "#3b6fa0");
  void col;
});

// ---------------------------------------------------------------- paint can label + wrapping
export const paintLabel = (col: string, seed: number) => paintTex(`g06-paint-${col}`, 256, 128, (g) => {
  g.fillStyle = "#c8c9cc"; g.fillRect(0, 0, 256, 128);
  BR.fill(g, rect(0, 26, 256, 76), "#f1ebdd");
  BR.fill(g, rect(0, 26, 256, 22), col);
  label(g, "PAINT", 64, 78, 34, "#2a2a30");
  for (let i = 0; i < 5; i++) BR.dab(g, 150 + ((i * 29) % 90), 74 + ((i * 13) % 20), 12, 3, "#8a8a90", i + seed);
  BR.dab(g, 40 + (seed * 17) % 180, 104, 16, 6, col, seed);          // a drip
});

// ---------------------------------------------------------------- the TV news (our own channel)
export const NEWS = { w: 640, h: 360 };
export type NewsBeats = {
  /** frame the lower third "HOVERBOARD FIRES" slides in */
  lower: number;
  /** frame the footage starts (a smoking hoverboard) and the flame flares */
  footage: number;
  fire: number;
  /** breaking-news sting frame (red bar flashes) */
  sting?: number;
};
const flicker = (f: number, k: number) => 0.5 + 0.5 * Math.sin(f * 0.9 + k) * Math.sin(f * 0.37 + k * 2);

/** the footage: a hoverboard on a driveway at dusk, smoke curling from the wheel, a small flame at `fire` */
function drawFootage(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lf: number, fireK: number) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // dusk garage floor + wall
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#3a3d52"); sky.addColorStop(0.62, "#6a5c66"); sky.addColorStop(0.63, "#4c4a52"); sky.addColorStop(1, "#2d2c34");
  g.fillStyle = sky; g.fillRect(x, y, w, h);
  g.fillStyle = "#26252c"; g.fillRect(x, y + h * 0.63, w, 4);
  // the board (side view): two wheels with a body between
  const cx = x + w * 0.5, cy = y + h * 0.74, s = w / 640;
  BR.fill(g, BR.roundPoly([[cx - 140 * s, cy - 36 * s], [cx + 140 * s, cy - 36 * s], [cx + 150 * s, cy - 12 * s], [cx - 150 * s, cy - 12 * s]], 10), "#34363f");
  BR.fill(g, BR.roundPoly([[cx - 110 * s, cy - 50 * s], [cx + 110 * s, cy - 50 * s], [cx + 110 * s, cy - 34 * s], [cx - 110 * s, cy - 34 * s]], 6), "#17171b");
  for (const sx of [-1, 1]) {
    g.fillStyle = "#14141a"; g.beginPath(); g.arc(cx + sx * 135 * s, cy - 6 * s, 38 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e86aae"; g.beginPath(); g.arc(cx + sx * 135 * s, cy - 6 * s, 20 * s, 0, Math.PI * 2); g.fill();
  }
  // smoke columns (rise, widen, fade)
  for (let i = 0; i < 12; i++) {
    const t = ((lf * 0.018 + i / 12) % 1), px = cx - 135 * s + Math.sin(i * 2.7 + lf * 0.05) * 14 * s + t * 24 * s, py = cy - 40 * s - t * h * 0.55, r = (10 + t * 46) * s;
    g.fillStyle = `rgba(${150 - t * 40},${150 - t * 40},${158 - t * 40},${0.62 * (1 - t) + 0.08})`; g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
  }
  // a small orange flame on the left wheel cover after `fireK`
  if (fireK > 0) {
    const fx = cx - 135 * s, fy = cy - 42 * s, k = fireK * (0.8 + 0.4 * flicker(lf, 1));
    flame(g, fx, fy - 20 * s * k, 38 * s * k, "#ff7a22", "#ffe17a", 6);
    const gl = g.createRadialGradient(fx, fy, 4, fx, fy, 120 * s * k);
    gl.addColorStop(0, "rgba(255,150,50,0.5)"); gl.addColorStop(1, "rgba(255,150,50,0)"); g.fillStyle = gl; g.fillRect(x, y, w, h);
  }
  g.restore();
}

/** one frame of the news (design 640 x 360): anchor desk, a "channel 7" bug, the footage box, the lower third + ticker */
export function drawNews(g: CanvasRenderingContext2D, f: number, b: NewsBeats, mode: "news" | "off" = "news") {
  const W = NEWS.w, H = NEWS.h;
  // studio: blue gradient wall with a soft globe motif
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#0e2a5c"); bg.addColorStop(1, "#1a4f93"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(160,200,255,0.18)"; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(W * 0.82, H * 0.3, 40 + i * 22, 22 + i * 12, 0.3, 0, Math.PI * 2); g.stroke(); }
  void mode;
  // the anchor: simple painted torso at the left (suit, tie), a head with brush wobble
  const ax = 118, ay = 150;
  BR.fill(g, BR.smooth(BR.wobble([[ax - 78, H], [ax - 70, ay + 78], [ax - 30, ay + 58], [ax + 30, ay + 58], [ax + 70, ay + 78], [ax + 78, H]], 2, 2, true), true, 4), "#20232d");
  BR.fill(g, BR.smooth([[ax - 12, ay + 56], [ax + 12, ay + 56], [ax + 6, ay + 120], [ax - 6, ay + 120]], true, 3), "#ffffff");
  BR.fill(g, BR.smooth([[ax - 5, ay + 66], [ax + 5, ay + 66], [ax + 9, ay + 128], [ax, ay + 140], [ax - 9, ay + 128]], true, 3), "#c4332e");
  BR.fill(g, BR.blob(ax, ay + 20, 34, 40, { seed: 3 } as never), "#d9a27c");
  BR.fill(g, BR.smooth(BR.wobble([[ax - 36, ay + 6], [ax - 30, ay - 22], [ax, ay - 36], [ax + 30, ay - 22], [ax + 36, ay + 6], [ax + 22, ay - 8], [ax - 22, ay - 8]], 1.5, 5, true), true, 3), "#4a3526");
  g.fillStyle = "#2a1810"; g.beginPath(); g.arc(ax - 12, ay + 14, 3.2, 0, 7); g.arc(ax + 13, ay + 15, 3.2, 0, 7); g.fill();
  BR.stroke(g, [[ax - 10, ay + 36], [ax, ay + 40], [ax + 11, ay + 35]], { w: 3, seed: 4, color: "#7b3a2a" });
  // the desk edge
  BR.fill(g, rect(0, H - 54, W, 54), "#16181f");
  // the footage window (top right), appears at `footage`
  const fk = Math.min(1, Math.max(0, (f - b.footage) / 6));
  if (fk > 0) {
    const bx = 250, by = 36, bw = 360, bh = 202;
    g.save(); g.globalAlpha = fk;
    BR.fill(g, rr(bx - 7, by - 7, bw + 14, bh + 14, 6, 4, 0.5), "#f4f4f2");
    drawFootage(g, bx, by, bw, bh, f - b.footage, Math.min(1, Math.max(0, (f - b.fire) / 5)));
    // little "FILE" tag
    BR.fill(g, rr(bx + 8, by + 8, 52, 20, 3, 2, 0.3), "#1a1a1f"); label(g, "FILE", bx + 34, by + 19, 14, "#ffffff", HAND);
    g.restore();
  }
  // lower third: a red "BREAKING" tab + headline bar sliding in from the left
  const lk = Math.min(1, Math.max(0, (f - b.lower) / 8)), le = 1 - (1 - lk) ** 3;
  if (lk > 0) {
    const x = -420 + 420 * le + 18, y = 262;
    BR.fill(g, rr(x, y, 130, 36, 4, 5, 0.4), "#d3282c"); label(g, "BREAKING", x + 65, y + 19, 21, "#ffffff");
    BR.fill(g, rr(x + 126, y, 460, 36, 4, 6, 0.4), "#ffffff");
    label(g, "HOVERBOARD FIRES", x + 126 + 230, y + 19, 31, "#14213d");
    BR.fill(g, rr(x + 20, y + 40, 540, 22, 3, 7, 0.3), "#14213d");
    label(g, "RECALL EXPECTED  -  CHECK YOUR BOARD  -  DO NOT CHARGE OVERNIGHT", x + 290 - ((f - b.lower) * 2.2) % 120, y + 51, 15, "#ffd84a", HAND);
  }
  // channel bug + clock
  BR.fill(g, rr(W - 106, 12, 94, 40, 5, 8, 0.4), "#e8b02a"); label(g, "NEWS 7", W - 59, 33, 26, "#14213d");
  BR.fill(g, rr(14, 12, 130, 26, 4, 9, 0.4), "#14213d"); label(g, "LIVE  7:00", 79, 26, 16, "#ffffff", HAND);
  // breaking sting: a red flash band
  if (b.sting !== undefined && f >= b.sting && f < b.sting + 5) { g.fillStyle = `rgba(210,40,44,${0.5 * (1 - (f - b.sting) / 5)})`; g.fillRect(0, 0, W, H); }
}
export const newsKey = (f: number, b: NewsBeats) =>
  [Math.min(Math.max(f - b.lower, -1), 10), f >= b.footage ? Math.min(f - b.footage, 6) : -1, f >= b.footage ? (f - b.footage) : 0, Math.min(Math.max(f - b.fire, -1), 6), b.sting !== undefined && f >= b.sting && f < b.sting + 5 ? f : 0, f - b.lower].join("|");

/** a calm "morning" channel for the TV in s10: a parade of colour blobs and a snowy banner (our own art) */
export function drawParade(g: CanvasRenderingContext2D, f: number) {
  const W = NEWS.w, H = NEWS.h;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#9fd0ff"); bg.addColorStop(1, "#e8f3ff"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff"; g.fillRect(0, H * 0.72, W, H * 0.28);
  const cols = ["#e8453c", "#f4b73a", "#3aa86b", "#3a78d8", "#c04fd0"];
  for (let i = 0; i < 9; i++) {
    const x = ((i * 120 - f * 1.6) % (W + 160)) - 40, y = H * 0.55 - ((i * 37) % 70), r = 46 + (i % 3) * 12;
    BR.fill(g, BR.blob(x, y, r, r * 1.15, { seed: i } as never), cols[i % cols.length]);
    BR.stroke(g, [[x, y + r], [x + 2, H * 0.78]], { w: 3, seed: i, color: "#555" });
  }
  label(g, "HOLIDAY PARADE", W / 2, 54, 52, "#c3262c");
  BR.fill(g, rr(W - 106, 12, 94, 40, 5, 8, 0.4), "#e8b02a"); label(g, "NEWS 7", W - 59, 33, 26, "#14213d");
}

// ---------------------------------------------------------------- 3D textures wrapped round the news TV etc. are in tv15.tsx

export const newsTexSize = (k: number) => [Math.round(NEWS.w * k), Math.round(NEWS.h * k)] as const;
export { THREE };
