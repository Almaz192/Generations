// Hand-drawn canvas textures for video 01 props (banknotes, stickers, signs). Everything drawn goes through the
// brush kit (characters/brush.js); text uses the channel fonts. Textures are made once and cached by key.
import * as THREE from "three";
import * as BRUSH_MOD from "../../../../characters/brush.js";
import { DISPLAY, HAND } from "../../engine/fonts";

type Pt = [number, number];
type Brush = {
  roundPoly: (pts: Pt[], r: number | number[], step?: number) => Pt[];
  wobble: (pts: Pt[], amp: number, seed: number, closed?: boolean) => Pt[];
  fill: (g: CanvasRenderingContext2D, pts: Pt[], color: string) => void;
  outline: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  stroke: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  dab: (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, seed?: number, rot?: number, wob?: number) => void;
  blob: (cx: number, cy: number, a: number, b: number, o?: Record<string, unknown>) => Pt[];
  rng: (seed: number) => () => number;
};
export const BR = BRUSH_MOD as unknown as Brush;
export { DISPLAY, HAND };

const cache = new Map<string, THREE.CanvasTexture>();
/** cached sRGB canvas texture drawn once */
export function paintTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** top of a banknote bundle: a generic green note (no real design) with a paper strap */
export const billTop = () => paintTex("bill-top", 512, 220, (g) => {
  const W = 512, H = 220, ink = "#2f5a3a";
  g.fillStyle = "#cfe0bd"; g.fillRect(0, 0, W, H);
  BR.fill(g, BR.wobble(BR.roundPoly(rect(14, 12, W - 28, H - 24), 10), 1.2, 3), "#bcd6a8");
  BR.outline(g, BR.roundPoly(rect(22, 20, W - 44, H - 40), 8), { w: 4, seed: 4, color: ink, k: 0.3 });
  BR.outline(g, BR.blob(W * 0.5, H * 0.5, 70, 62, { seed: 2, wob: 0.04 }), { w: 5, seed: 6, color: ink, k: 0.4 });
  BR.fill(g, BR.blob(W * 0.5, H * 0.5, 62, 54, { seed: 3, wob: 0.04 }), "#a9c995");
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `64px "${DISPLAY}"`; g.fillText("$", W * 0.5, H * 0.53);
  g.font = `40px "${DISPLAY}"`;
  g.fillText("100", 72, 52); g.fillText("100", W - 72, H - 48);
  for (let i = 0; i < 6; i++) BR.stroke(g, [[120 + i * 9, 150], [150 + i * 9, 70]], { w: 2, seed: i + 9, color: "#7fa877" });
  // paper strap across the middle
  BR.fill(g, BR.wobble(rect(W * 0.5 - 150, 0, 70, H), 1.5, 8), "#efe3c4");
  BR.stroke(g, [[W * 0.5 - 150, 0], [W * 0.5 - 149, H]], { w: 2.5, seed: 11, color: "#b9a47a" });
  BR.stroke(g, [[W * 0.5 - 80, 0], [W * 0.5 - 81, H]], { w: 2.5, seed: 12, color: "#b9a47a" });
  g.save(); g.translate(W * 0.5 - 115, H * 0.5); g.rotate(-Math.PI / 2);
  g.fillStyle = "#6b5530"; g.font = `30px "${HAND}"`; g.fillText("$10,000", 0, 2); g.restore();
});

/** the side of a bundle: stacked note edges */
export const billSide = () => paintTex("bill-side", 256, 64, (g) => {
  g.fillStyle = "#e4ecd8"; g.fillRect(0, 0, 256, 64);
  for (let y = 2; y < 64; y += 3) BR.stroke(g, [[0, y], [256, y + ((y * 7) % 3) - 1]], { w: 1.1, seed: y, color: y % 2 ? "#b6c8a6" : "#cfdcc2", taper: [0, 0] });
  BR.fill(g, BR.wobble(rect(96, 0, 40, 64), 1, 2), "#efe3c4");
});
