// Video 06, agent C (1998): everything DRAWN in the Millennial boy's world as cached canvas textures (brush kit, channel
// fonts). Invented and generic: posters (rocket, dinosaur, wave), a pennant, the toy's box art, a plaid blanket, a seven-
// segment clock face, glow-in-the-dark stars. All canvases are power-of-two (mipmaps + anisotropy via paintTex).
import { paintTex } from "../../../gen01/paint";
import { B, DISPLAY, HAND, rect, text } from "../../../gen03/locations/screens/common";
import * as THREE from "three";

// ---------------------------------------------------------------- posters (256 x 512 or 512 x 512)
/** space poster: night sky, ringed planet, a stubby rocket, "BLAST OFF" */
export const posterRocket = () => paintTex("g06c-poster-rocket", 256, 512, (g) => {
  g.fillStyle = "#1c2350"; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 40; k++) { const r = B.rng(k + 3); B.dab(g, r() * 256, r() * 330, 1.6, 1.6, "#fff7d0", k); }
  B.dab(g, 170, 150, 52, 52, "#e8884a", 4);
  B.stroke(g, [[96, 168], [170, 140], [244, 118]], { w: 9, seed: 5, color: "#f3d28a", taper: [0.2, 0.2] });
  B.fill(g, B.wobble([[100, 400], [112, 260], [130, 220], [148, 260], [158, 400]], 2, 6, true), "#f4efe6");
  B.fill(g, B.wobble([[112, 262], [130, 220], [148, 262]], 1.5, 7, true), "#d8453a");
  B.dab(g, 130, 300, 11, 11, "#4aa8d8", 8);
  B.fill(g, B.wobble([[100, 380], [78, 420], [104, 408]], 1.5, 9, true), "#d8453a");
  B.fill(g, B.wobble([[158, 380], [180, 420], [152, 408]], 1.5, 10, true), "#d8453a");
  B.fill(g, B.wobble([[112, 400], [130, 470], [148, 400]], 2, 11, true), "#ffb02e");
  text(g, "BLAST OFF", 128, 495, { size: 52, font: DISPLAY, color: "#fff3c8", ink: "#0e1230", lw: 4, align: "center" });
});
/** dinosaur poster: sunny jungle, a green T-rex outline, "DINO WORLD" */
export const posterDino = () => paintTex("g06c-poster-dino", 256, 512, (g) => {
  g.fillStyle = "#9fd7a0"; g.fillRect(0, 0, 256, 512);
  B.fill(g, B.wobble(rect(0, 0, 256, 190), 2, 2, true), "#f6d78a");
  B.dab(g, 190, 90, 36, 36, "#fff1a8", 3);
  B.fill(g, B.wobble([[0, 330], [60, 280], [140, 320], [256, 270], [256, 512], [0, 512]], 3, 4, true), "#4c9a58");
  B.fill(g, B.wobble([[40, 380], [60, 300], [110, 270], [150, 280], [176, 250], [214, 262], [210, 296], [170, 300], [168, 340], [150, 440], [120, 440], [124, 360], [96, 380], [60, 430], [30, 420]], 2, 5, true), "#3f8f4a");
  B.dab(g, 188, 268, 4, 4, "#fff", 6);
  B.stroke(g, [[168, 296], [186, 292], [204, 296]], { w: 2.5, seed: 7, color: "#2c1a12" });
  text(g, "DINO WORLD", 128, 478, { size: 50, font: DISPLAY, color: "#fffbe8", ink: "#264d2c", lw: 4, align: "center" });
});
/** wave poster (square): orange sun, a big blue curl, "RADICAL" */
export const posterWave = () => paintTex("g06c-poster-wave", 512, 512, (g) => {
  g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, 512, 512);
  B.dab(g, 350, 170, 78, 78, "#ff7a4a", 4);
  B.fill(g, B.wobble([[0, 330], [90, 250], [210, 230], [330, 270], [380, 340], [300, 330], [200, 330], [120, 400], [0, 420]], 3, 5, true), "#2c86c8");
  B.fill(g, B.wobble([[0, 400], [120, 380], [260, 410], [512, 380], [512, 512], [0, 512]], 3, 6, true), "#1c5f9c");
  B.stroke(g, [[40, 330], [120, 270], [220, 256], [320, 290]], { w: 7, seed: 8, color: "#e9f6ff", taper: [0.2, 0.5] });
  text(g, "RADICAL", 256, 470, { size: 72, font: DISPLAY, color: "#fffbe8", ink: "#0e3a63", lw: 5, align: "center" });
});
/** felt pennant, 512 x 256: a school-spirit triangle with a star (no real school) */
export const pennant = () => paintTex("g06c-pennant", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256);
  B.fill(g, B.wobble([[6, 20], [506, 128], [6, 236]], 2, 3, true), "#c8402f");
  B.stroke(g, [[10, 22], [504, 128], [10, 234]], { w: 5, seed: 4, color: "#f6e3a8" });
  B.dab(g, 120, 128, 40, 40, "#f6e3a8", 5);
  text(g, "GO TEAM", 290, 150, { size: 54, font: DISPLAY, color: "#fff3d0", align: "center", rot: 0 });
});

// ---------------------------------------------------------------- the toy's box art (512 x 512 front)
export const boxFront = () => paintTex("g06c-toybox-front", 512, 512, (g) => {
  g.fillStyle = "#ffd14a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; B.stroke(g, [[256, 290], [256 + Math.cos(a) * 340, 290 + Math.sin(a) * 340]], { w: 26, seed: k + 3, color: k % 2 ? "#ffc12c" : "#ffe27a", taper: [0.1, 0.1] }); }
  B.fill(g, B.wobble(rect(30, 34, 452, 96), 3, 3, true), "#2c86c8");
  text(g, "FUZZ PAL", 256, 108, { size: 82, font: DISPLAY, color: "#fff8dc", ink: "#10345c", lw: 6, align: "center" });
  // a picture of the toy: teal fuzzy body, big eyes, orange beak, pink-lined ears
  B.fill(g, B.wobble([[186, 220], [168, 150], [200, 198]], 1.5, 4, true), "#4db4c9");
  B.fill(g, B.wobble([[326, 220], [344, 150], [312, 198]], 1.5, 5, true), "#4db4c9");
  B.dab(g, 256, 320, 128, 118, "#4db4c9", 6);
  B.dab(g, 256, 360, 80, 70, "#f6e8c8", 7);
  B.dab(g, 212, 270, 40, 40, "#fffbea", 8); B.dab(g, 300, 270, 40, 40, "#fffbea", 9);
  B.dab(g, 216, 274, 15, 15, "#1b1420", 10); B.dab(g, 296, 274, 15, 15, "#1b1420", 11);
  B.fill(g, B.wobble([[236, 312], [276, 312], [256, 340]], 1.5, 12, true), "#f5a02a");
  text(g, "Talks! Blinks!", 256, 456, { size: 52, font: HAND, color: "#3a2410", align: "center" });
  text(g, "Learns new words!", 256, 500, { size: 44, font: HAND, color: "#3a2410", align: "center" });
});
export const boxSide = () => paintTex("g06c-toybox-side", 256, 256, (g) => {
  g.fillStyle = "#2c86c8"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 9; k++) { const r = B.rng(k + 9); B.dab(g, r() * 256, r() * 256, 10, 10, "#ffd14a", k); }
  text(g, "FUZZ PAL", 128, 150, { size: 54, font: DISPLAY, color: "#fff8dc", ink: "#10345c", lw: 4, align: "center" });
});

// ---------------------------------------------------------------- plaid blanket (512 x 512, tiles)
export const plaid = () => {
  const t = paintTex("g06c-plaid2", 256, 256, (g) => {
    g.fillStyle = "#2f4f86"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(190,45,45,0.82)";
    g.fillRect(32, 0, 48, 256); g.fillRect(0, 32, 256, 48);
    g.fillStyle = "rgba(235,215,160,0.9)";
    g.fillRect(12, 0, 5, 256); g.fillRect(0, 12, 256, 5); g.fillRect(150, 0, 3, 256); g.fillRect(0, 150, 256, 3);
    g.fillStyle = "rgba(15,25,55,0.22)";
    g.fillRect(150 + 20, 0, 36, 256); g.fillRect(0, 150 + 20, 256, 36);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// ---------------------------------------------------------------- seven-segment clock face (256 x 128)
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
export const clockFace = (str: string, colon = true) => paintTex(`g06c-clock-${str}-${colon ? 1 : 0}`, 256, 128, (g) => {
  g.fillStyle = "#1a0505"; g.fillRect(0, 0, 256, 128);
  const col = "#ff3b2a", dim = "rgba(120,20,14,0.28)";
  const seg = (x: number, y: number, w: number, h: number, on: boolean) => { g.fillStyle = on ? col : dim; g.beginPath(); g.moveTo(x - w / 2 + h / 2, y - h / 2); g.lineTo(x + w / 2 - h / 2, y - h / 2); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2 - h / 2, y + h / 2); g.lineTo(x - w / 2 + h / 2, y + h / 2); g.lineTo(x - w / 2, y); g.closePath(); g.fill(); };
  const digit = (cx: number, ch: string) => {
    const on = SEG[ch] || "", W = 34, H = 9, L = 40;
    seg(cx, 64 - L, W, H, on.includes("a")); seg(cx, 64, W, H, on.includes("g")); seg(cx, 64 + L, W, H, on.includes("d"));
    const v = (x: number, y: number, o: boolean) => { g.fillStyle = o ? col : dim; g.beginPath(); g.moveTo(x - H / 2, y - L / 2 + 3); g.lineTo(x + H / 2, y - L / 2 + 3); g.lineTo(x + H / 2, y + L / 2 - 3); g.lineTo(x - H / 2, y + L / 2 - 3); g.closePath(); g.fill(); };
    v(cx - W / 2 - 2, 64 - L / 2, on.includes("f")); v(cx + W / 2 + 2, 64 - L / 2, on.includes("b")); v(cx - W / 2 - 2, 64 + L / 2, on.includes("e")); v(cx + W / 2 + 2, 64 + L / 2, on.includes("c"));
  };
  const [a, b, c, d] = str.replace(":", "").split("");
  if (a !== "0" && a !== " ") digit(46, a);
  digit(104, b); digit(176, c); digit(228 - 0, d);
  if (colon) { g.fillStyle = col; g.fillRect(133, 48, 9, 9); g.fillRect(133, 76, 9, 9); }
});

// ---------------------------------------------------------------- glow-in-the-dark stars (128 x 128 sprite sheet of one star)
export const glowStar = () => paintTex("g06c-star", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 56, a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([64 + Math.cos(a) * r, 66 + Math.sin(a) * r]); }
  B.fill(g, B.wobble(pts, 1.4, 3, true), "#d6ff78");
  B.outline(g, B.wobble(pts, 1.4, 3, true), { color: "#8fd13a", w: 3 });
});

// ---------------------------------------------------------------- Christmas wrapping paper (256 x 256, tiles)
export const wrap = (kind: "red" | "green" | "gold") => {
  const bg = { red: "#c8352f", green: "#2f7a4a", gold: "#e3b94a" }[kind], dot = { red: "#f6efe0", green: "#f1d36a", gold: "#c8352f" }[kind];
  const t = paintTex(`g06c-wrap-${kind}`, 256, 256, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = 32 + i * 64 + (j % 2) * 32, y = 32 + j * 64;
      B.dab(g, x, y, 7, 7, dot, i * 7 + j);
      B.stroke(g, [[x - 13, y], [x + 13, y]], { w: 2, seed: i + j * 5, color: dot });
      B.stroke(g, [[x, y - 13], [x, y + 13]], { w: 2, seed: i + j * 5 + 1, color: dot });
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
