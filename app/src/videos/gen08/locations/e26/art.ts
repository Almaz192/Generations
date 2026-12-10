// Video 08, 2026 (agent E): everything DRAWN for Alpha's room: the sunny window view and the head / arm sprites for the
// over-the-shoulder shots. Brush kit (characters/brush.js via gen01 draw), cached canvas textures (paintTex).
import { paintTex } from "../../../gen01/paint";
import { B, INK, Pt, rrect, hash } from "../../../gen01/locations/genz/draw";

const SKIN = "#f6c8a2", HOOD = "#ff7f2a";
const shadeOf = (c: string) => B.mix(c, "#6a4a52", 0.24);
const inkC = (g: CanvasRenderingContext2D, P: Pt[], w: number, seed: number) => B.outline(g, P, { w, seed, heavy: 0.7, k: 0.62, pieces: 2, over: 0.07, color: INK, jit: 0.22 });
export function tube(a: Pt, b: Pt, wa: number, wb: number): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
}

// ================================================================ the window view (a sunny afternoon, suburb)
export const dayView = () => paintTex("g08e-day-view", 512, 512, (g) => {
  const bands = ["#5aa6ee", "#6cb4f2", "#82c3f5", "#9ad0f6", "#b8e0f8", "#d8eefa"];
  bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 52, 512, 60); });
  B.dab(g, 400, 70, 60, 60, "rgba(255,244,200,0.55)", 5);
  B.fill(g, B.blob(400, 70, 24, 24, { seed: 9, wob: 0.04 }), "#fff6cf");
  for (const [x, y, s] of [[90, 90, 1.0], [250, 150, 0.8], [440, 200, 0.7]] as [number, number, number][]) {
    for (const [dx, dy, r] of [[0, 0, 40], [40, 8, 32], [-38, 10, 30], [14, -18, 30]] as [number, number, number][]) B.fill(g, B.blob(x + dx * s, y + dy * s, r * s, r * 0.7 * s, { seed: x + dx, wob: 0.05 }), "#ffffff");
  }
  // roofs across the street (warm walls, red / grey roofs) + a leafy tree
  const wall = B.wobble([[0, 512], [0, 340], [170, 340], [170, 512]], 2, 70, true);
  B.fill(g, wall, "#e8d2a8");
  B.fill(g, B.wobble([[-10, 345], [85, 270], [180, 345]], 2, 71, true), "#b8503c");
  const wall2 = B.wobble([[250, 512], [250, 360], [470, 360], [470, 512]], 2, 72, true);
  B.fill(g, wall2, "#c8dcec");
  B.fill(g, B.wobble([[240, 365], [360, 290], [480, 365]], 2, 73, true), "#58607a");
  for (const [x, y] of [[30, 390], [110, 390], [280, 400], [350, 400], [420, 400]] as Pt[]) B.fill(g, rrect(x, y, 36, 42, 3, x, 0.6), hash(x, 3) < 0.5 ? "#7ab0d8" : "#9ac4e0");
  const tree = B.blob(210, 300, 74, 100, { seed: 74, wob: 0.09 });
  B.stroke(g, [[210, 360], [212, 512]], { w: 18, seed: 75, color: "#6a4a2a" });
  B.fill(g, tree, "#4f9a4a");
  B.dab(g, 185, 270, 40, 36, "#79c25a", 76);
  g.fillStyle = "#6aa84a"; g.fillRect(0, 470, 512, 42);
});

// ================================================================ over-the-shoulder sprites (cards facing the camera)
/** arms thrown up, seen from behind: two hoodie sleeves rising from the bottom edge to two fists. Design 1700 x 2200 (as
 *  gen06's head sprite, so both share one scale): the arms are centred, the sprite is placed next to / over the head card */
export const ARMS_TEX = { w: 1700, h: 2200, cw: 2048, ch: 2048 };
export const armsTex = () => paintTex("g08e-armsup", ARMS_TEX.cw, ARMS_TEX.ch, (g) => {
  g.scale(ARMS_TEX.cw / ARMS_TEX.w, ARMS_TEX.ch / ARMS_TEX.h);
  const W = 30;
  for (const s of [-1, 1]) {
    const base: Pt = [850 + s * 420, 2300], elbow: Pt = [850 + s * 640, 1500], hand: Pt = [850 + s * 700, 760];
    const upper = B.wobble(B.smooth(tube(base, elbow, 400, 330), true, 2), 2.5, 120 + s, true);
    B.fill(g, upper, HOOD); B.flatShadow(g, upper, shadeOf(HOOD), s * 14, 18); inkC(g, upper, W, 121 + s);
    const fore = B.wobble(B.smooth(tube(elbow, [hand[0], hand[1] + 200], 330, 270), true, 2), 2.5, 124 + s, true);
    B.fill(g, fore, HOOD); B.flatShadow(g, fore, shadeOf(HOOD), s * 12, 16); inkC(g, fore, W, 125 + s);
    // ribbed cuff + the fist (back of the hand toward us, thumb over the fingers)
    const cuff = B.wobble(B.smooth(tube([hand[0], hand[1] + 230], [hand[0], hand[1] + 150], 275, 275), true, 2), 1.5, 126 + s, true);
    B.fill(g, cuff, B.mix(HOOD, "#8a3a10", 0.22)); inkC(g, cuff, W * 0.7, 127 + s);
    const fist = B.blob(hand[0], hand[1] + 40, 150, 175, { nTop: 2.2, nBot: 2.2, wob: 0.04, seed: 128 + s, n: 70 });
    B.fill(g, fist, SKIN); B.flatShadow(g, fist, shadeOf(SKIN), s * 8, 12); inkC(g, fist, W * 0.9, 129 + s);
    for (let k = 0; k < 3; k++) B.stroke(g, [[hand[0] - 80 + k * 66, hand[1] - 90], [hand[0] - 80 + k * 66 + s * 4, hand[1] - 30]], { w: 11, seed: 130 + k + s * 5, color: INK, taper: [0.3, 0.5] });
    for (let k = 0; k < 3; k++) B.stroke(g, [[hand[0] - 20 + k * 22, elbow[1] + 80 + k * 14], [hand[0] + 14 + k * 22, elbow[1] + 110 + k * 14]], { w: 7, seed: 140 + k + s, color: B.mix(HOOD, "#8a3a10", 0.5), taper: [0.2, 0.3] });
  }
});

/** two thumbs over a tablet's lower corners, seen from behind (design 1024 x 512; the tablet's bottom edge at y 150) */
export const THUMBS_TEX = { w: 1024, h: 512, cw: 1024, ch: 512 };
export const thumbsTex = () => paintTex("g08e-thumbs", THUMBS_TEX.cw, THUMBS_TEX.ch, (g) => {
  const W = 11;
  for (const s of [-1, 1]) {
    const x0 = 512 + s * 360;
    // sleeve + wrist coming up from the bottom corner
    const sleeve = B.wobble(B.smooth([[x0 + s * 20, 530], [x0 + s * 200, 520], [x0 + s * 150, 250], [x0 + s * 40, 220]], true, 2), 2, 150 + s, true);
    B.fill(g, sleeve, HOOD); B.flatShadow(g, sleeve, shadeOf(HOOD), s * 8, 8); inkC(g, sleeve, W, 151 + s);
    const hand = B.wobble(B.smooth([[x0 - s * 40, 280], [x0 + s * 40, 200], [x0 + s * 120, 230], [x0 + s * 130, 330], [x0 + s * 60, 380], [x0 - s * 30, 360]], true, 2), 1.5, 152 + s, true);
    B.fill(g, hand, SKIN); B.flatShadow(g, hand, shadeOf(SKIN), s * 4, 6); inkC(g, hand, W, 153 + s);
    const thumb = B.wobble(B.smooth([[x0 + s * 30, 250], [x0 - s * 60, 200], [x0 - s * 120, 190], [x0 - s * 150, 215], [x0 - s * 110, 250], [x0 - s * 20, 290]], true, 2), 1.2, 154 + s, true);
    B.fill(g, thumb, SKIN); B.flatShadow(g, thumb, shadeOf(SKIN), s * 3, 4); inkC(g, thumb, W * 0.9, 155 + s);
    B.stroke(g, B.smooth([[x0 - s * 100, 200], [x0 - s * 118, 214], [x0 - s * 106, 232]], false, 2), { w: 4, seed: 156 + s, color: B.mix(SKIN, INK, 0.5) });
  }
});
