// Interior / street textures for the small 9 PM sets (living room, office, car, the screen-plaza) and the live
// broadcast texture shared by every screen: all brush-painted, no real brands or billboards.
import * as THREE from "three";
import { canvasTexture } from "../../../../engine/texcache";
import { BR, DISPLAY, HAND, paintTex, pose67 } from "./common";
import { broadcastAt, drawBroadcast, drawBlockBuck, drawEagle, drawFlag, INK, rectPts, BC_W, BC_H } from "./art";

type G = CanvasRenderingContext2D;

/** the live address texture at local frame t (cached per distinct picture: mouth, LIVE dot, pose) */
export function broadcastTex(t: number, frame: number, o: { sixAt?: number | null; expr?: string; w?: number; h?: number } = {}) {
  const s = broadcastAt(t, { sixAt: o.sixAt ?? null, expr: o.expr, pose67: (tt) => pose67(tt, o.sixAt ?? 0) });
  const w = o.w ?? BC_W, h = o.h ?? BC_H;
  return canvasTexture(`a-bc|${s.pose}|${s.mouth}|${s.expr}|${s.dot}`, w, h, 1, frame, (g) => drawBroadcast(g, s, w, h));
}

const speck = (g: G, w: number, h: number, n: number, cols: string[], seed: number, r0: number, r1: number) => {
  const r = BR.rng(seed);
  for (let i = 0; i < n; i++) { const rr = r0 + (r1 - r0) * r(); BR.dab(g, r() * w, r() * h, rr, rr * (0.5 + 0.5 * r()), cols[Math.floor(r() * cols.length)], seed + i * 0.37, r() * 3, 0.2); }
};
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };

/** wooden floor planks (repeat it: one tile = 4 planks x 1 m) */
export const plankTex = (rx = 1, ry = 1) => rep(paintTex("a-planks", 512, 512, (g) => {
  g.fillStyle = "#b07a4a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 4; k++) {
    const x = k * 128;
    g.fillStyle = ["#b07a4a", "#a46e40", "#ba8452", "#a87446"][k]; g.fillRect(x, 0, 128, 512);
    for (let i = 0; i < 7; i++) BR.stroke(g, [[x + 10 + i * 17, 0], [x + 14 + i * 17, 256], [x + 9 + i * 17, 512]], { w: 2, seed: k * 10 + i, color: "#8f5e33", taper: [0, 0], jit: 0.3 });
    BR.stroke(g, [[x + 1, 0], [x + 1, 512]], { w: 4, seed: 40 + k, color: "#5e3b1e", taper: [0, 0] });
    const y = 120 + ((k * 197) % 300);
    BR.stroke(g, [[x, y], [x + 128, y + 1]], { w: 3, seed: 50 + k, color: "#5e3b1e", taper: [0, 0] });
  }
}), rx, ry);
/** painted wall (greyish, tinted by the material colour) */
export const wallTex = (rx = 1, ry = 1) => rep(paintTex("a-wall", 256, 256, (g) => {
  g.fillStyle = "#ececec"; g.fillRect(0, 0, 256, 256);
  speck(g, 256, 256, 60, ["#e2e2e2", "#f6f6f6", "#dddddd"], 7, 6, 16);
}), rx, ry);
/** a window's night view: deep blue sky, a voxel skyline with lit windows, a moon (as drawn, untoned) */
export const nightViewTex = (seed = 1) => paintTex(`a-nightview-${seed}`, 512, 384, (g) => {
  const r = BR.rng(seed * 31);
  g.fillStyle = "#101a46"; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 40; i++) BR.dab(g, r() * 512, r() * 200, 1.5, 1.5, "#cfd8ff", 100 + i);
  BR.dab(g, 400, 70, 26, 26, "#fff2c4", 140);
  let x = -10;
  while (x < 520) {
    const w = 50 + r() * 70, h = 110 + r() * 200, y = 384 - h;
    BR.fill(g, BR.wobble(rectPts(x, y, w, h + 10), 1, 150 + x), r() < 0.5 ? "#1c2556" : "#232d63");
    for (let wy = y + 14; wy < 370; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r() < 0.42) BR.fill(g, BR.wobble(rectPts(wx, wy, 8, 11), 0.5, wx + wy), r() < 0.8 ? "#ffd27a" : "#9fd6ff");
    x += w + 4;
  }
});
/** rug: navy with a gold brush border and our block-buck */
export const rugTex = () => paintTex("a-rug", 512, 320, (g) => {
  g.fillStyle = "#2a3c7a"; g.fillRect(0, 0, 512, 320);
  BR.outline(g, BR.roundPoly(rectPts(18, 18, 476, 284), 14), { w: 12, seed: 3, color: "#e8b23a", k: 0.25 });
  BR.outline(g, BR.roundPoly(rectPts(40, 40, 432, 240), 10), { w: 4, seed: 4, color: "#e8b23a", k: 0.25 });
  drawBlockBuck(g, 256, 160, 70, 9);
});
/** small framed picture: a flag */
export const pictureTex = () => paintTex("a-picture", 320, 240, (g) => {
  g.fillStyle = "#6e4527"; g.fillRect(0, 0, 320, 240);
  drawFlag(g, 22, 22, 276, 196, 5);
  BR.outline(g, BR.roundPoly(rectPts(10, 10, 300, 220), 6), { w: 6, seed: 6, color: INK });
});
/** generic giant-screen ads of the plaza (our own art: no brands): 0 "GG" burst, 1 pixel hearts, 2 block buck, 3 colour bars,
 *  4 the eagle "9 PM ADDRESS" promo */
export const adTex = (k: number, phase = 0) => paintTex(`a-ad-${k}-${phase}`, 640, 400, (g) => {
  const r = BR.rng(500 + k * 7 + phase);
  if (k === 0) {
    g.fillStyle = phase ? "#ff3d9a" : "#7a2cff"; g.fillRect(0, 0, 640, 400);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; BR.stroke(g, [[320, 200], [320 + Math.cos(a) * 420, 200 + Math.sin(a) * 420]], { w: 40, seed: 510 + i, color: i % 2 ? "#ffe14d" : "#ffffff", taper: [0.6, 0] }); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `220px "${DISPLAY}"`;
    g.strokeStyle = INK; g.lineWidth = 26; g.strokeText("GG", 320, 214); g.fillStyle = phase ? "#7a2cff" : "#ff3d9a"; g.fillText("GG", 320, 214);
  } else if (k === 1) {
    g.fillStyle = "#ff5a8a"; g.fillRect(0, 0, 640, 400);
    const heart = [[0, 1, 1, 0, 1, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [0, 1, 1, 1, 1, 1, 0], [0, 0, 1, 1, 1, 0, 0], [0, 0, 0, 1, 0, 0, 0]];
    for (let n = 0; n < 5; n++) {
      const cx = 70 + n * 125 + (phase ? 30 : 0), cy = 90 + (n % 2) * 170, s = 15;
      heart.forEach((row, j) => row.forEach((v, i) => { if (v) BR.fill(g, BR.wobble(rectPts(cx + (i - 3.5) * s, cy + (j - 3) * s, s - 1, s - 1), 0.6, n * 50 + i + j * 7), "#ffffff"); }));
    }
  } else if (k === 2) {
    g.fillStyle = "#2ebf6a"; g.fillRect(0, 0, 640, 400);
    for (let i = 0; i < 6; i++) BR.stroke(g, [[-20, 40 + i * 70], [660, 10 + i * 74]], { w: 22, seed: 530 + i, color: i % 2 ? "#36d679" : "#26a85b", taper: [0, 0] });
    drawBlockBuck(g, 320, 196, 132 + (phase ? 10 : 0), 540);
  } else if (k === 3) {
    const cols = ["#ff4b4b", "#ffb02e", "#ffe14d", "#5ad15a", "#2ec4b6", "#3a86ff", "#8f5cff"];
    cols.forEach((c, i) => BR.fill(g, BR.wobble(rectPts(i * 92 - 2, -4, 96, 408), 1.5, 550 + i), cols[(i + phase) % cols.length] ?? c));
  } else {
    g.fillStyle = "#0f1a46"; g.fillRect(0, 0, 640, 400);
    drawEagle(g, 170, 200, 130, 560);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.font = `92px "${DISPLAY}"`; g.fillText("9 PM", 460, 160);
    g.fillStyle = "#ffd23a"; g.font = `58px "${DISPLAY}"`; g.fillText("ADDRESS", 460, 250);
  }
  void r;
});
/** news "zipper" band text texture (scroll it with offset.x): PRESIDENTIAL ADDRESS * LIVE * 9:00 PM * */
export const zipperTex = () => {
  const t = paintTex("a-zipper", 2048, 128, (g) => {
    g.fillStyle = "#06080f"; g.fillRect(0, 0, 2048, 128);
    g.textBaseline = "middle"; g.font = `86px "${DISPLAY}"`;
    const parts: [string, string][] = [["PRESIDENTIAL ADDRESS", "#ffffff"], ["  *  ", "#ff3b3b"], ["LIVE", "#ff3b3b"], ["  *  ", "#ff3b3b"], ["9:00 PM", "#ffd23a"], ["  *  ", "#ff3b3b"]];
    let x = 20;
    for (let rep2 = 0; rep2 < 2; rep2++) for (const [s, c] of parts) { g.fillStyle = c; g.fillText(s, x, 68); x += g.measureText(s).width; }
  });
  t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
};
/** plain text sign (hand font) */
export const signTex = (text: string, bg: string, fg: string) => paintTex(`a-sign-${text}-${bg}`, 512, 160, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `84px "${HAND}"`; g.fillText(text, 256, 84);
});
