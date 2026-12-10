// Video 08 (agent D): the Gen Z BOY's hand holding the phone (POV, screen toward the viewer): same layout as video 03's
// hold card (gen03 screens/hands.ts: palm + sleeve behind the phone, fingertips over its left edge) but broader palm and
// fingers, short plain nails (no polish), his own skin (teenZ #c98e68) and his pyjama-tee sleeve. HOLD maths are reused.
import { B, INK } from "../../../gen03/locations/screens/common";
import type { Pt } from "../../../gen03/locations/screens/common";
import { HOLD } from "../../../gen03/locations/screens/hands";
import { paintTex } from "../../../gen01/paint";

export const BOY_HAND = { skin: "#c98e68", sleeve: "#dcdaee", cuff: "#c7c4e2" };
const shade = (c: string) => B.mix(c, "#6a4a40", 0.3);
type H = typeof BOY_HAND;

export function drawBoyBack(g: CanvasRenderingContext2D, h: H = BOY_HAND) {
  const palm = B.wobble(B.smooth([[30, 330], [54, 296], [150, 352], [312, 416], [346, 520], [316, 650], [268, 760], [56, 760], [26, 640], [10, 480]], true, 1.2), 1.5, 21);
  B.fill(g, palm, h.skin);
  B.flatShadow(g, palm, shade(h.skin), 26, -16);
  B.outline(g, palm, { w: 6, seed: 22, color: INK, k: 0.45 });
  const sl = B.wobble(B.smooth([[10, 680], [140, 646], [312, 668], [326, 760], [0, 760]], true, 1), 1.4, 23);
  B.fill(g, sl, h.sleeve);
  B.flatShadow(g, sl, shade(h.sleeve), 18, -10);
  B.outline(g, sl, { w: 6, seed: 24, color: INK, k: 0.4 });
  const cf = B.wobble(B.smooth([[14, 686], [140, 654], [310, 674], [312, 694], [140, 676], [16, 706]], true, 1), 0.8, 26);
  B.fill(g, cf, h.cuff);
  // knuckle hairs / a crease so the back of the hand reads as his
  B.stroke(g, [[84, 730], [130, 720]], { w: 3, seed: 25, color: INK, taper: [0.3, 0.3] });
}
/** broader fingertips wrapping over the LEFT edge of the phone (x 60), short plain nails */
export function drawBoyFront(g: CanvasRenderingContext2D, h: H = BOY_HAND) {
  const tips: [number, number, number][] = [[50, 258, 0.05], [48, 324, 0.0], [51, 390, -0.06], [56, 452, -0.12]];
  tips.forEach(([x, y, rot], i) => {
    const F = B.wobble(B.rotPts(B.smooth([[4, y - 24], [x - 4, y - 25], [x + 14, y - 18], [x + 21, y + 1], [x + 14, y + 20], [x - 4, y + 24], [4, y + 22]], true, 1), rot, x, y), 0.8, 30 + i);
    B.fill(g, F, h.skin);
    B.flatShadow(g, F, B.mix(h.skin, "#6a4a40", 0.25), -4, -8);
    const N = B.wobble(B.rotPts(B.smooth([[x + 4, y - 9], [x + 12, y - 8], [x + 15, y + 1], [x + 11, y + 8], [x + 4, y + 7]], true, 1), rot, x, y), 0.4, 40 + i);
    B.fill(g, N, B.mix(h.skin, "#f2d6c4", 0.45)); B.outline(g, N, { w: 1.4, seed: 50 + i, color: INK, k: 0.25 });
    B.outline(g, F, { w: 4.5, seed: 60 + i, color: INK, k: 0.4 });
  });
}
export const boyBackTex = () => paintTex("g8d-boy-back", HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawBoyBack(g); });
export const boyFrontTex = () => paintTex("g8d-boy-front", HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawBoyFront(g); });
void ({} as Pt);
