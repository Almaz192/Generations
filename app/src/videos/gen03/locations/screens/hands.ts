// Video 03 screens: the hand that holds a smartphone (palm + sleeve behind it, fingertips over the left edge) and its
// thumb (taps the screen), brush-drawn like video 01's (gen01/locations/genz/draw.ts shapes) but with skin / sleeve /
// nail colours per person. Presets: HANDS.x (mom 2017, our Gen X), HANDS.m (dad 2026, our millennial), HANDS.z (the
// Gen Z girl 2017, big hoodie). Canvas designs: HOLD 360 x 760 with the phone rect HOLD.phone; THUMB 340 x 560, tip at
// (THUMB.tipX, THUMB.tipY).
import { B, INK } from "./common";
import type { Pt } from "./common";
import { paintTex } from "../../../gen01/paint";

export type HandLook = { skin: string; sleeve: string; nail?: string; cuff?: string };
export const HANDS: Record<"x" | "m" | "z", HandLook> = {
  x: { skin: "#e2ad86", sleeve: "#6a91c6", nail: "#c45a5a", cuff: "#efe7d7" },   // Gen X mom: denim-blue cardigan, red nails
  m: { skin: "#f0c6a0", sleeve: "#c88a3c", nail: "#f3cdb8" },                    // millennial dad: mustard overshirt
  z: { skin: "#c98e68", sleeve: "#b6a3e8", nail: "#ff8fc0" },                    // Gen Z girl: lilac hoodie, pink nails
};
const shade = (c: string) => B.mix(c, "#7d5a8c", 0.3);

export const HOLD = { w: 360, h: 760, phone: [60, 40, 240, 520] as [number, number, number, number] };
export function drawHoldBack(g: CanvasRenderingContext2D, h: HandLook) {
  const palm = B.wobble(B.smooth([[40, 330], [58, 300], [150, 360], [300, 420], [330, 520], [300, 640], [250, 760], [70, 760], [40, 640], [20, 480]], true, 1.2), 1.5, 21);
  B.fill(g, palm, h.skin);
  B.flatShadow(g, palm, shade(h.skin), 26, -16);
  B.outline(g, palm, { w: 6, seed: 22, color: INK, k: 0.45 });
  const sl = B.wobble(B.smooth([[24, 690], [140, 655], [296, 676], [306, 760], [14, 760]], true, 1), 1.4, 23);
  B.fill(g, sl, h.sleeve);
  B.flatShadow(g, sl, shade(h.sleeve), 18, -10);
  B.outline(g, sl, { w: 6, seed: 24, color: INK, k: 0.4 });
  if (h.cuff) { const cf = B.wobble(B.smooth([[30, 694], [140, 662], [292, 682], [294, 700], [140, 682], [32, 712]], true, 1), 0.8, 26); B.fill(g, cf, h.cuff); }
  B.stroke(g, [[70, 724], [120, 714]], { w: 3, seed: 25, color: INK, taper: [0.3, 0.3] });
}
/** fingertips wrapping over the LEFT edge of the phone (x 60), in front of it */
export function drawHoldFront(g: CanvasRenderingContext2D, h: HandLook) {
  const tips: [number, number, number][] = [[50, 262, 0.05], [48, 322, 0.0], [51, 382, -0.06], [56, 438, -0.12]];
  tips.forEach(([x, y, rot], i) => {
    const F = B.wobble(B.rotPts(B.smooth([[10, y - 18], [x - 4, y - 19], [x + 12, y - 13], [x + 17, y + 1], [x + 11, y + 15], [x - 4, y + 18], [10, y + 16]], true, 1), rot, x, y), 0.7, 30 + i);
    B.fill(g, F, h.skin);
    B.flatShadow(g, F, B.mix(h.skin, "#7d5a8c", 0.25), -4, -8);
    const N = B.wobble(B.rotPts(B.smooth([[x + 1, y - 10], [x + 10, y - 9], [x + 13, y + 1], [x + 9, y + 9], [x + 2, y + 8]], true, 1), rot, x, y), 0.4, 40 + i);
    B.fill(g, N, h.nail ?? "#f2c2b6"); B.outline(g, N, { w: 1.6, seed: 50 + i, color: INK, k: 0.3 });
    B.outline(g, F, { w: 4, seed: 60 + i, color: INK, k: 0.4 });
  });
}

export const THUMB = { w: 340, h: 560, tipX: 44, tipY: 34 };
export function drawThumb(g: CanvasRenderingContext2D, h: HandLook, press = 0) {
  const skin = B.mix(h.skin, "#9b5f44", press * 0.22), nail = B.mix(h.nail ?? "#f7c9c0", "#8a5050", press * 0.25);
  const T: Pt[] = B.smooth([[30, 60], [34, 34], [52, 22], [74, 30], [94, 74], [124, 140], [166, 200], [226, 262], [300, 300], [360, 330], [360, 580], [200, 580], [140, 470], [96, 330], [64, 200], [42, 112]], true, 1.2);
  const P = B.wobble(T, 1.4, 11);
  B.fill(g, P, skin);
  B.flatShadow(g, P, shade(skin), -14, -12);
  const N = B.wobble(B.smooth([[40, 50], [44, 36], [56, 30], [68, 36], [72, 56], [60, 66], [46, 64]], true, 1), 0.6, 13);
  B.fill(g, N, nail); B.outline(g, N, { w: 2.4, seed: 14, color: INK, k: 0.3 });
  B.stroke(g, [[66, 112], [80, 104], [94, 100]], { w: 2.6, seed: 15, color: INK, taper: [0.3, 0.3] });
  B.stroke(g, [[72, 122], [84, 117]], { w: 2, seed: 16, color: INK, taper: [0.3, 0.3] });
  B.stroke(g, [[150, 330], [190, 300], [240, 292]], { w: 2.4, seed: 20, color: INK, taper: [0.4, 0.4] });
  B.outline(g, P, { w: 5, seed: 17, color: INK, k: 0.45, heavy: 0.6 });
  const S = B.wobble(B.smooth([[214, 600], [250, 470], [372, 430], [372, 600]], true, 1), 1.2, 18);
  B.fill(g, S, h.sleeve); B.outline(g, S, { w: 4.5, seed: 19, color: INK, k: 0.4 });
}

const hk = (h: HandLook) => `${h.skin}${h.sleeve}${h.nail ?? ""}${h.cuff ?? ""}`;
export const holdBackTex = (h: HandLook) => paintTex(`g3-hold-back-${hk(h)}`, HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawHoldBack(g, h); });
export const holdFrontTex = (h: HandLook) => paintTex(`g3-hold-front-${hk(h)}`, HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawHoldFront(g, h); });
export const thumbTex = (h: HandLook, press: 0 | 1) => paintTex(`g3-thumb-${press}-${hk(h)}`, THUMB.w * 2, THUMB.h * 2, (g) => { g.scale(2, 2); drawThumb(g, h, press); });
