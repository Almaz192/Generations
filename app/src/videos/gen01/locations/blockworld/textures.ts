// Blockworld canvas textures, drawn once (paintTex cache). Everything with a shape the viewer reads (faces, emblems,
// signs, cracks, grass flecks, bevel light) goes through the brush kit, so nothing is ruler-perfect.
// Greyscale textures are tinted per instance (instanceColor multiplies the map); coloured ones are used as painted.
import * as THREE from "three";
import { BR, paintTex, DISPLAY } from "../../paint";

type Pt = [number, number];
type G = CanvasRenderingContext2D;
export const INK = "#2c1a12";

// ---------------------------------------------------------------- small painters
function speckle(g: G, x0: number, y0: number, w: number, h: number, n: number, cols: string[], seed: number, r0: number, r1: number, alpha = 1) {
  const r = BR.rng(seed);
  g.save(); g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const rr = r0 + (r1 - r0) * r();
    BR.dab(g, x0 + r() * w, y0 + r() * h, rr, rr * (0.55 + 0.45 * r()), cols[Math.floor(r() * cols.length)], seed + i * 0.37, r() * 3, 0.18);
  }
  g.restore();
}
function flecks(g: G, x0: number, y0: number, w: number, h: number, n: number, cols: string[], seed: number, len: [number, number], width: number, ang?: number) {
  const r = BR.rng(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * w, y = y0 + r() * h, L = len[0] + (len[1] - len[0]) * r(), a = ang ?? r() * Math.PI * 2;
    BR.stroke(g, [[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], { w: width * (0.7 + 0.6 * r()), color: cols[Math.floor(r() * cols.length)], seed: seed + i, taper: [0.3, 0.45], smooth: false });
  }
}
/** relief of a flat tile: light brush edge top + left, dark groove bottom + right (tile seen from above) */
function tileRelief(g: G, x0: number, s: number, seed: number, light: string, dark: string, la = 0.85, da = 0.75) {
  g.save();
  g.globalAlpha = la;
  BR.stroke(g, [[x0 + 10, 9], [x0 + s * 0.5, 7], [x0 + s - 12, 9]], { w: s * 0.04, color: light, seed, taper: [0.08, 0.3] });
  BR.stroke(g, [[x0 + 9, s - 12], [x0 + 7, s * 0.5], [x0 + 9, 10]], { w: s * 0.04, color: light, seed: seed + 1, taper: [0.3, 0.08] });
  g.globalAlpha = da;
  BR.stroke(g, [[x0 + 8, s - 7], [x0 + s * 0.5, s - 6], [x0 + s - 6, s - 7]], { w: s * 0.05, color: dark, seed: seed + 2, taper: [0.25, 0.04] });
  BR.stroke(g, [[x0 + s - 7, 8], [x0 + s - 6, s * 0.5], [x0 + s - 7, s - 6]], { w: s * 0.05, color: dark, seed: seed + 3, taper: [0.25, 0.04] });
  g.restore();
}
function crack(g: G, x: number, y: number, seed: number, color: string, len = 40) {
  const r = BR.rng(seed), pts: Pt[] = [[x, y]];
  let a = r() * Math.PI * 2;
  for (let i = 0; i < 3; i++) { a += (r() - 0.5) * 1.4; const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * len / 3, p[1] + Math.sin(a) * len / 3]); }
  BR.stroke(g, pts, { w: 2.6, color, seed, taper: [0.2, 0.5] });
}
const rectPts = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const star = (cx: number, cy: number, R: number, r: number, n = 5, rot = -Math.PI / 2): Pt[] =>
  Array.from({ length: n * 2 }, (_, i) => { const a = rot + (i * Math.PI) / n, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as Pt; });

// ---------------------------------------------------------------- ground tiles (top-down, tinted)
export const tileStone = () => paintTex("bw-tile-stone", 256, 256, (g) => {
  g.fillStyle = "#eeeeee"; g.fillRect(0, 0, 256, 256);
  speckle(g, 0, 0, 256, 256, 70, ["#e0e0e0", "#f8f8f8", "#d6d6d6"], 11, 4, 13);
  crack(g, 70, 150, 3, "#b8b8b8", 46); crack(g, 180, 70, 5, "#c2c2c2", 30);
  tileRelief(g, 0, 256, 21, "#ffffff", "#9a9a9a");
});
export const tileGrass = () => paintTex("bw-tile-grass", 256, 256, (g) => {
  g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, 256, 256);
  speckle(g, 0, 0, 256, 256, 120, ["#d2d2d2", "#f4f4f4", "#c6c6c6", "#ffffff"], 31, 4, 10);
  flecks(g, 0, 0, 256, 256, 90, ["#ffffff", "#b4b4b4", "#f0f0f0"], 41, [8, 16], 3.2);
  tileRelief(g, 0, 256, 51, "#fafafa", "#b0b0b0", 0.6, 0.55);
});
/** red carpet strip (v repeats along its length): woven speckle and gold borders */
export const carpetTex = () => {
  const t = paintTex("bw-carpet", 128, 256, (g) => {
    g.fillStyle = "#d42a3c"; g.fillRect(0, 0, 128, 256);
    speckle(g, 0, 0, 128, 256, 60, ["#c01f31", "#e2404f", "#b81a2c"], 61, 3, 8);
    for (const x of [9, 119]) BR.stroke(g, [[x, -10], [x + 1, 128], [x, 266]], { w: 13, color: "#ffcf3a", seed: x, taper: [0, 0], jit: 0.1 });
    for (const x of [20, 108]) BR.stroke(g, [[x, -10], [x, 266]], { w: 3, color: "#a86a10", seed: x + 3, taper: [0, 0] });
    for (let y = 16; y < 256; y += 64) BR.fill(g, BR.wobble(BR.roundPoly(star(64, y + 16, 15, 7, 4, 0), 3), 0.8, y), "#e85a66");
  });
  t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
};

// ---------------------------------------------------------------- blocks
/** grass block atlas: top | side (dirt + drippy grass fringe) | bottom; painted colours */
export const grassBlock = () => paintTex("bw-grass-block", 768, 256, (g) => {
  // top
  g.fillStyle = "#79c74c"; g.fillRect(0, 0, 256, 256);
  speckle(g, 0, 0, 256, 256, 110, ["#6bb842", "#88d45a", "#62ad3c", "#93dc66"], 71, 4, 11);
  flecks(g, 0, 0, 256, 256, 60, ["#a4e676", "#5aa236"], 72, [8, 15], 3.2);
  // dirt (side + bottom)
  for (const x0 of [256, 512]) {
    g.fillStyle = "#a4704a"; g.fillRect(x0, 0, 256, 256);
    speckle(g, x0, 0, 256, 256, 90, ["#8d5c3a", "#b98058", "#7d4f31", "#c19070"], 81 + x0, 4, 12);
    speckle(g, x0, 0, 256, 256, 14, ["#c9b9a2", "#9c8f80"], 91 + x0, 5, 9);
  }
  // fringe on the side cell
  const r = BR.rng(5), pts: Pt[] = [[250, -4], [516, -4]];
  for (let x = 512; x >= 256; x -= 16) pts.push([x, 54 + r() * 22 + (r() < 0.25 ? 26 : 0)]);
  BR.fill(g, BR.wobble(pts, 2.2, 7), "#5ea83b");
  BR.fill(g, BR.wobble(pts.map(([x, y]) => [x, y - 9] as Pt), 2.2, 8), "#79c74c");
  speckle(g, 256, 0, 256, 50, 24, ["#88d45a", "#6bb842"], 99, 4, 9);
});
/** stone block (tinted): speckle, chips, a faint darker rim */
export const stoneBlock = () => paintTex("bw-stone-block", 256, 256, (g) => {
  g.fillStyle = "#ececec"; g.fillRect(0, 0, 256, 256);
  speckle(g, 0, 0, 256, 256, 80, ["#dcdcdc", "#f9f9f9", "#d2d2d2"], 101, 4, 13);
  crack(g, 60, 80, 7, "#bdbdbd", 40); crack(g, 190, 190, 9, "#c4c4c4", 36);
  g.save(); g.globalAlpha = 0.35;
  BR.outline(g, BR.roundPoly(rectPts(10, 10, 236, 236), 14), { w: 9, seed: 103, color: "#9c9c9c", k: 0.3 });
  g.restore();
});
/** bark (painted colours) */
export const woodBlock = () => paintTex("bw-wood", 256, 256, (g) => {
  g.fillStyle = "#8a5a36"; g.fillRect(0, 0, 256, 256);
  const r = BR.rng(111);
  for (let i = 0; i < 46; i++) {
    const x = r() * 256, y = r() * 256, L = 40 + r() * 110;
    BR.stroke(g, [[x, y], [x + (r() - 0.5) * 8, y + L]], { w: 3 + r() * 5, color: r() < 0.5 ? "#6c4225" : "#a3703f", seed: 112 + i, taper: [0.3, 0.3] });
  }
});
/** leaves (tinted) */
export const leafBlock = () => paintTex("bw-leaf", 256, 256, (g) => {
  g.fillStyle = "#d2d2d2"; g.fillRect(0, 0, 256, 256);
  speckle(g, 0, 0, 256, 256, 150, ["#f2f2f2", "#bababa", "#e2e2e2", "#c4c4c4"], 121, 7, 16);
  speckle(g, 0, 0, 256, 256, 40, ["#9a9a9a"], 122, 3, 6);
});
/** soft speckle for cloth, fur and anything plain (tinted) */
export const fleck = () => paintTex("bw-fleck", 128, 128, (g) => {
  g.fillStyle = "#f1f1f1"; g.fillRect(0, 0, 128, 128);
  speckle(g, 0, 0, 128, 128, 40, ["#e4e4e4", "#fbfbfb", "#dcdcdc"], 131, 3, 7);
});
/** gold block atlas: four sides with a brush crown | plain top and bottom (painted) */
export const goldBlock = () => paintTex("bw-gold", 512, 256, (g) => {
  for (const x0 of [0, 256]) {
    g.fillStyle = "#f2b42c"; g.fillRect(x0, 0, 256, 256);
    speckle(g, x0, 0, 256, 256, 40, ["#e39d1b", "#f8c64a"], 141 + x0, 4, 10);
    g.save(); g.globalAlpha = 0.75;
    for (let i = 0; i < 3; i++) BR.stroke(g, [[x0 + 30 + i * 70, 236], [x0 + 110 + i * 70, 20]], { w: 12 - i * 3, color: "#ffe486", seed: 150 + i + x0, taper: [0.3, 0.3] });
    g.restore();
  }
  // crown emblem
  const C: Pt[] = [[52, 190], [204, 190], [214, 82], [168, 128], [128, 62], [88, 128], [42, 82]];
  const P = BR.wobble(BR.roundPoly(C, 9), 1.6, 160);
  BR.fill(g, P.map(([x, y]) => [x + 6, y + 7] as Pt), "#a8650f");
  BR.fill(g, P, "#ffe36e");
  BR.outline(g, P, { w: 8, seed: 161, color: "#5a3208", heavy: Math.PI * 0.4 });
  BR.stroke(g, [[60, 166], [196, 166]], { w: 6, color: "#c27c0e", seed: 162 });
  for (const [x, y, c] of [[128, 150, "#e5443a"], [84, 152, "#3aa0ff"], [172, 152, "#3fcf6a"]] as [number, number, string][]) {
    BR.dab(g, x, y, 11, 12, c, x, 0.2); BR.dab(g, x - 3, y - 4, 3.5, 3, "#ffffff", x + 1);
  }
  for (const [x, y] of [[42, 78], [128, 56], [214, 78]] as Pt[]) BR.dab(g, x, y, 10, 10, "#ffe36e", x + y), BR.outline(g, BR.blob(x, y, 10, 10, { seed: x }), { w: 5, seed: x + 2, color: "#5a3208" });
});

// ---------------------------------------------------------------- avatar faces (front | blank), tinted by skin
export const FACE_KINDS = ["smile", "grin", "stars", "joy", "awe"] as const;
export type FaceKind = typeof FACE_KINDS[number];
function eyes(g: G, seed: number, rx = 12, ry = 17, y = 112) {
  BR.dab(g, 84, y, rx, ry, INK, seed, 0.08); BR.dab(g, 170, y - 2, rx * 0.94, ry * 1.05, INK, seed + 1, -0.06);
  BR.dab(g, 80, y - 6, rx * 0.32, ry * 0.26, "#ffffff", seed + 2); BR.dab(g, 166, y - 8, rx * 0.3, ry * 0.25, "#ffffff", seed + 3);
}
function openMouth(g: G, seed: number, w = 84, h = 46, y = 160) {
  const P: Pt[] = [[128 - w / 2, y], [128 + w / 2, y - 3], [128 + w * 0.3, y + h * 0.75], [128, y + h], [128 - w * 0.32, y + h * 0.72]];
  const M = BR.wobble(BR.roundPoly(P, 14), 1.2, seed);
  BR.fill(g, M, "#4a1414");
  BR.dab(g, 130, y + h * 0.7, w * 0.26, h * 0.24, "#ff6b6b", seed + 1);
  BR.outline(g, M, { w: 6, seed: seed + 2, color: INK, k: 0.4 });
}
export const faceTex = (kind: FaceKind) => paintTex(`bw-face-${kind}`, 512, 256, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 256);
  speckle(g, 256, 0, 256, 256, 24, ["#f2f2f2", "#ebebeb"], 171, 5, 10);
  speckle(g, 0, 0, 256, 256, 10, ["#f4f4f4"], 172, 5, 10);
  const s = 180 + FACE_KINDS.indexOf(kind) * 10;
  g.save(); g.globalAlpha = 0.45;
  BR.dab(g, 58, 156, 20, 11, "#ff8f8f", s + 5); BR.dab(g, 198, 154, 19, 11, "#ff8f8f", s + 6);
  g.restore();
  if (kind === "smile") {
    eyes(g, s);
    BR.stroke(g, [[88, 162], [128, 188], [168, 160]], { w: 8, color: INK, seed: s + 7, taper: [0.25, 0.3] });
  } else if (kind === "grin") {
    eyes(g, s, 12, 16, 108); openMouth(g, s + 9, 88, 44, 156);
  } else if (kind === "stars") {
    for (const [x, y, k] of [[84, 112, 0], [170, 110, 1]]) {
      const P = BR.wobble(BR.roundPoly(star(x, y, 30, 13), 4), 1.2, s + k);
      BR.fill(g, P, "#ffd23a"); BR.outline(g, P, { w: 6, seed: s + 3 + k, color: INK, k: 0.3 });
    }
    openMouth(g, s + 9, 70, 36, 162);
  } else if (kind === "joy") {
    BR.stroke(g, [[62, 122], [84, 98], [106, 120]], { w: 8, color: INK, seed: s + 1, taper: [0.25, 0.25] });
    BR.stroke(g, [[148, 120], [170, 96], [192, 118]], { w: 8, color: INK, seed: s + 2, taper: [0.25, 0.25] });
    openMouth(g, s + 9, 96, 52, 150);
  } else {
    eyes(g, s, 15, 20, 108);
    const O = BR.blob(128, 178, 15, 19, { seed: s + 4, wob: 0.05 });
    BR.fill(g, O, "#4a1414"); BR.outline(g, O, { w: 5, seed: s + 5, color: INK });
  }
});
/** shirt fronts: 0 plain, 1 star badge, 2 stripe (tinted by the shirt colour; base is a light grey) */
export const shirtTex = (v: number) => paintTex(`bw-shirt-${v}`, 512, 256, (g) => {
  g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 512, 256);
  speckle(g, 0, 0, 512, 256, 50, ["#e6e6e6", "#ffffff"], 201 + v, 4, 9);
  BR.stroke(g, [[80, 10], [128, 54], [176, 10]], { w: 9, color: "#c4c4c4", seed: 205 + v });   // collar
  if (v === 1) {
    const P = BR.wobble(BR.roundPoly(star(128, 140, 50, 22), 5), 1.5, 210);
    BR.fill(g, P, "#ffffff"); BR.outline(g, P, { w: 7, seed: 211, color: "#3a3a3a", k: 0.35 });
  } else if (v === 2) {
    BR.stroke(g, [[-6, 132], [128, 126], [262, 132]], { w: 40, color: "#ffffff", seed: 212, taper: [0, 0], jit: 0.08 });
    BR.stroke(g, [[-6, 190], [128, 186], [262, 190]], { w: 18, color: "#7a7a7a", seed: 213, taper: [0, 0], jit: 0.08 });
  }
});

// ---------------------------------------------------------------- coins and sparkles
export const coinFace = () => paintTex("bw-coin-face", 256, 256, (g) => {
  g.fillStyle = "#f6b52a"; g.fillRect(0, 0, 256, 256);
  BR.fill(g, BR.blob(128, 128, 104, 104, { seed: 221, wob: 0.015 }), "#ffcd45");
  BR.outline(g, BR.blob(128, 128, 104, 104, { seed: 222, wob: 0.015 }), { w: 12, seed: 223, color: "#b8730c", k: 0.35 });
  const P = BR.wobble(BR.roundPoly(star(128, 134, 70, 31), 8), 1.6, 224);
  BR.fill(g, P.map(([x, y]) => [x + 5, y + 6] as Pt), "#c98410");
  BR.fill(g, P, "#fff0a6");
  BR.outline(g, P, { w: 8, seed: 225, color: "#9a5a08", k: 0.4 });
  g.save(); g.globalAlpha = 0.85;
  BR.stroke(g, [[66, 92], [86, 62], [118, 46]], { w: 11, color: "#ffffff", seed: 226, taper: [0.3, 0.4] });
  g.restore();
});
export const coinEdge = () => {
  const t = paintTex("bw-coin-edge", 128, 32, (g) => {
    g.fillStyle = "#ffc93a"; g.fillRect(0, 0, 128, 32);
    for (let x = 2; x < 128; x += 6) BR.stroke(g, [[x, 2], [x + 0.5, 30]], { w: 2.2, color: "#e09a1a", seed: x, taper: [0.1, 0.1], smooth: false });
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); t.needsUpdate = true;
  return t;
};
/** four-point twinkle, white on transparent (used additively) */
export const sparkleTex = () => paintTex("bw-sparkle", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  const P = BR.wobble(BR.roundPoly(star(64, 64, 60, 9, 4, 0), 3), 0.6, 231);
  BR.fill(g, P, "#ffffff");
  g.save(); g.globalAlpha = 0.55;
  BR.fill(g, BR.wobble(BR.roundPoly(star(64, 64, 32, 6, 4, Math.PI / 4), 2), 0.5, 232), "#ffffff");
  g.restore();
  BR.dab(g, 64, 64, 13, 13, "#ffffff", 233);
});

// ---------------------------------------------------------------- floating signs (sign | wood), painted
export const signTex = (word: string, color: string, icon: "coin" | "paw" | "crown" | "play", seed: number) => paintTex(`bw-sign-${word}`, 512, 256, (g) => {
  for (const x0 of [0, 256]) {
    g.fillStyle = x0 ? "#b77f4a" : "#c98d55"; g.fillRect(x0, 0, 256, 256);
    for (let i = 0; i < 4; i++) BR.stroke(g, [[x0 - 4, 30 + i * 64], [x0 + 128, 32 + i * 64], [x0 + 260, 30 + i * 64]], { w: 3, color: "#9a6537", seed: seed + i + x0 });
    flecks(g, x0, 0, 256, 256, 26, ["#a8713f", "#d9a06a"], seed + 9 + x0, [14, 30], 3, 0.05);
  }
  const F = BR.wobble(BR.roundPoly(rectPts(12, 14, 232, 228), 18), 1.4, seed + 20);
  BR.outline(g, F, { w: 10, seed: seed + 21, color: INK, heavy: Math.PI * 0.35 });
  // icon
  const cx = 128, cy = 86;
  if (icon === "coin") {
    const B = BR.blob(cx, cy, 40, 40, { seed: seed + 30, wob: 0.03 });
    BR.fill(g, B, "#ffc93a"); BR.outline(g, B, { w: 7, seed: seed + 31, color: INK });
    BR.fill(g, BR.wobble(BR.roundPoly(star(cx, cy + 2, 24, 11), 3), 0.8, seed + 32), "#fff0a6");
  } else if (icon === "paw") {
    BR.dab(g, cx, cy + 12, 26, 21, "#fff3e0", seed + 33); BR.outline(g, BR.blob(cx, cy + 12, 26, 21, { seed: seed + 34 }), { w: 6, seed: seed + 35, color: INK });
    for (const [dx, dy] of [[-28, -18], [-10, -32], [10, -32], [28, -18]]) { BR.dab(g, cx + dx, cy + dy, 9, 11, "#fff3e0", seed + dx); BR.outline(g, BR.blob(cx + dx, cy + dy, 9, 11, { seed: seed + dy }), { w: 4.5, seed: seed + dx + 1, color: INK }); }
  } else if (icon === "crown") {
    const P = BR.wobble(BR.roundPoly([[cx - 46, cy + 30], [cx + 46, cy + 30], [cx + 52, cy - 30], [cx + 22, cy], [cx, cy - 40], [cx - 22, cy], [cx - 52, cy - 30]], 6), 1.2, seed + 36);
    BR.fill(g, P, "#ffd23a"); BR.outline(g, P, { w: 7, seed: seed + 37, color: INK });
  } else {
    const P = BR.wobble(BR.roundPoly([[cx - 26, cy - 36], [cx + 38, cy], [cx - 26, cy + 36]], 10), 1.2, seed + 38);
    BR.fill(g, P, "#5ad15a"); BR.outline(g, P, { w: 7, seed: seed + 39, color: INK });
  }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = `86px "${DISPLAY}"`;
  g.save(); g.translate(128, 188); g.rotate((BR.rng(seed)() - 0.5) * 0.06);
  g.fillStyle = INK; g.fillText(word, 4, 6);
  g.strokeStyle = INK; g.lineWidth = 15; g.strokeText(word, 0, 0);
  g.fillStyle = color; g.fillText(word, 0, 0);
  g.restore();
});

// ---------------------------------------------------------------- pet heads (face | fur), painted
export type PetKind = "dog" | "cat" | "dragon";
export const PET_FUR: Record<PetKind, string> = { dog: "#e3a75e", cat: "#f39a3c", dragon: "#4cc46a" };
export const petFace = (kind: PetKind) => paintTex(`bw-pet-${kind}`, 512, 256, (g) => {
  const fur = PET_FUR[kind], s = kind === "dog" ? 300 : kind === "cat" ? 320 : 340;
  for (const x0 of [0, 256]) {
    g.fillStyle = fur; g.fillRect(x0, 0, 256, 256);
    if (kind === "cat") for (let i = 0; i < 4; i++) BR.stroke(g, [[x0 + 40 + i * 58, 0], [x0 + 46 + i * 58, 60]], { w: 14, color: "#d9741c", seed: s + i + x0, taper: [0, 0.6] });
    else if (kind === "dragon") speckle(g, x0, 0, 256, 256, 34, ["#3aa858", "#5fd67c"], s + x0, 8, 14);
    else speckle(g, x0, 0, 256, 256, 30, ["#d6994f", "#ecb873"], s + x0, 6, 12);
  }
  if (kind === "dog") {
    eyes(g, s, 14, 18, 100);
    BR.dab(g, 128, 146, 19, 13, INK, s + 8, 0.05); BR.dab(g, 122, 141, 6, 3.5, "#8a6a60", s + 9);
    BR.stroke(g, [[96, 168], [116, 184], [128, 170], [140, 184], [160, 168]], { w: 7, color: INK, seed: s + 4, taper: [0.25, 0.25] });
    BR.dab(g, 136, 204, 15, 19, "#ff6b8a", s + 5); BR.outline(g, BR.blob(136, 204, 15, 19, { seed: s + 6 }), { w: 4, seed: s + 7, color: INK });
  } else if (kind === "cat") {
    for (const [x, k] of [[84, 0], [170, 1]]) {
      BR.dab(g, x, 104, 20, 22, "#b7f05a", s + k); BR.outline(g, BR.blob(x, 104, 20, 22, { seed: s + 2 + k }), { w: 5, seed: s + 4 + k, color: INK });
      BR.dab(g, x + 2, 106, 6, 17, INK, s + 6 + k); BR.dab(g, x - 5, 96, 4, 4, "#ffffff", s + 8 + k);
    }
    BR.fill(g, BR.wobble(BR.roundPoly([[114, 150], [142, 150], [128, 166]], 5), 0.6, s + 9), "#ff7fa0");
    BR.stroke(g, [[104, 182], [116, 190], [128, 176], [140, 190], [152, 182]], { w: 6, color: INK, seed: s + 10, taper: [0.25, 0.25] });
    for (const [a, b] of [[[96, 160], [30, 150]], [[96, 172], [34, 180]], [[160, 160], [226, 150]], [[160, 172], [222, 180]]] as [Pt, Pt][]) BR.stroke(g, [a, b], { w: 3.5, color: INK, seed: a[0] + b[1], taper: [0.2, 0.6] });
  } else {
    for (const [x, k] of [[80, 0], [174, 1]]) {
      BR.dab(g, x, 96, 22, 18, "#ffe14d", s + k); BR.outline(g, BR.blob(x, 96, 22, 18, { seed: s + 2 + k }), { w: 5, seed: s + 4 + k, color: INK });
      BR.dab(g, x + 3, 98, 6, 15, INK, s + 6 + k);
      BR.stroke(g, [[x - 26, 66 + k * 2], [x + 22, 74 - k * 6]], { w: 8, color: "#2f8a48", seed: s + 8 + k, taper: [0.2, 0.3] });
    }
    BR.stroke(g, [[86, 180], [128, 196], [172, 178]], { w: 7, color: INK, seed: s + 10, taper: [0.25, 0.3] });
    BR.fill(g, BR.wobble(BR.roundPoly([[106, 184], [118, 186], [111, 204]], 3), 0.5, s + 11), "#ffffff");
  }
});
