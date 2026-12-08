// Video 04 props: everything DRAWN (brush kit characters/brush.js, channel fonts), as cached canvas textures. All
// invented, no brands, no real look-alikes:
//   stickerFront(i)   8 gross-funny sticker cards (snot bubble, slime blob, stinky foot, burp, popped eye, worm lunch,
//                     giant zit, hairy one-eye), a sound word on the banner instead of a name; stickerBack()
//   monsterCard(i)    8 shiny monster trading cards (own creatures, element frames, drawn holo stripes); cardBack()
//   binderPage(seed, side)  a 9-pocket sleeve page with 9 cards (composited from the card canvases)
//   focusHeader / focusTray  the "HELPS YOU FOCUS!" box art; rulerFace(); keyboardTex(); paperTop(kind)
//   drawLaptop(g, screen, t)   invented AI chat writing an essay -> big BLOCKED overlay (per frame, DrawTexture)
//   drawLock(g, t) phone lock screen with notifications; drawWatch(g, t) smartwatch face
//   handTex(look, state)  the teacher's hand that drops a phone / watch / glasses (pinch -> open)
//   sneakerUpper(col) / sneakerSole()  the wheeled sneaker skins; pocketTag(n) caddy numbers; chalkBox(); mugPrint()
import * as THREE from "three";
import { B, DISPLAY, HAND, INK, Pt, panel, paintTex, rect, rrect, text, textW, clamp01, hash, pop, easeOut } from "./kit";

const K = 1.6;                 // texels per design unit for the cards
export const CARD = { w: 250, h: 350 };
const cv = (t: THREE.Texture) => t.image as HTMLCanvasElement;
const lw = (s: number) => Math.max(1.4, s);

// ================================================================ shared little drawings
function ink(g: CanvasRenderingContext2D, P: Pt[], fill: string, w = 3.2, seed = 1, k = 0.4) {
  B.fill(g, P, fill); B.outline(g, P, { w, seed, color: INK, k });
}
function eye(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, o: { px?: number; py?: number; white?: string; iris?: string; lid?: number } = {}) {
  const { px = 0, py = 0, white = "#ffffff", iris, lid = 0 } = o;
  const P = B.blob(x, y, r, r * 1.05, { seed, wob: 0.05 });
  B.fill(g, P, white);
  if (iris) B.dab(g, x + px * r * 0.4, y + py * r * 0.4, r * 0.55, r * 0.55, iris, seed + 1);
  B.dab(g, x + px * r * 0.45, y + py * r * 0.45, r * 0.32, r * 0.34, INK, seed + 2);
  if (lid > 0) B.fill(g, B.blob(x, y - r * (1 - lid) * 0.9, r * 1.06, r * lid, { seed: seed + 3, wob: 0.05 }), "#000000aa");
  B.outline(g, P, { w: lw(r * 0.16), seed: seed + 4, color: INK, k: 0.3 });
}
function fly(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) {
  B.fill(g, B.blob(x - s * 0.5, y - s * 0.7, s * 0.6, s * 0.4, { seed, rot: -0.5, wob: 0.06 }), "rgba(255,255,255,0.85)");
  B.fill(g, B.blob(x + s * 0.5, y - s * 0.7, s * 0.6, s * 0.4, { seed: seed + 1, rot: 0.5, wob: 0.06 }), "rgba(255,255,255,0.85)");
  B.dab(g, x, y, s * 0.55, s * 0.45, INK, seed + 2);
  B.stroke(g, [[x - s * 1.6, y + s * 1.2], [x - s * 0.9, y + s * 0.4]], { w: 1.4, seed: seed + 3, color: INK, taper: [0.5, 0.2] });
}
function stinkLine(g: CanvasRenderingContext2D, x: number, y: number, h: number, seed: number, col = "#6fae3a") {
  const P: Pt[] = [];
  for (let i = 0; i <= 10; i++) P.push([x + Math.sin(i * 0.9 + seed) * 6, y - (i / 10) * h]);
  B.stroke(g, P, { w: 5, seed, color: col, taper: [0.3, 0.6] });
}
/** a radiating burst background (brush strokes from the centre) */
function burst(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, col: string, n = 14, seed = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(i, seed) * 0.2;
    const P: Pt[] = [[cx, cy], [cx + Math.cos(a - 0.09) * R, cy + Math.sin(a - 0.09) * R], [cx + Math.cos(a + 0.09) * R, cy + Math.sin(a + 0.09) * R]];
    B.fill(g, B.wobble(P, 2, seed + i, true), col);
  }
}
/** a big-headed kid face: head blob + ears + hair tuft (returns nothing; draws at cx, cy with radius r) */
function kidHead(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, skin: string, hair: string, seed: number, o: { tilt?: number; jaw?: number } = {}) {
  const { tilt = 0, jaw = 0.05 } = o;
  for (const s of [-1, 1]) {
    const E = B.blob(cx + s * r * 0.98, cy + r * 0.05, r * 0.2, r * 0.26, { seed: seed + 10 + s, wob: 0.06 });
    ink(g, E, skin, lw(r * 0.06), seed + 12 + s);
  }
  const H = B.blob(cx, cy, r, r * 1.02, { seed, wob: 0.03, nTop: 2.2, nBot: 2.0, egg: jaw, rot: tilt });
  ink(g, H, skin, lw(r * 0.075), seed + 1, 0.5);
  B.flatShadow(g, H, B.mix(skin, "#7d5a8c", 0.28), r * 0.18, -r * 0.12);
  B.outline(g, H, { w: lw(r * 0.075), seed: seed + 1, color: INK, k: 0.5 });
  // hair: a messy tuft over the crown
  const T: Pt[] = [];
  for (let i = 0; i <= 9; i++) { const a = Math.PI * (1.08 + (i / 9) * 0.84); const rr = r * (1.02 + (i % 2 ? 0.16 : 0.02)); T.push([cx + Math.cos(a + tilt) * rr, cy + Math.sin(a + tilt) * rr]); }
  T.push([cx + r * 0.6, cy - r * 0.55], [cx - r * 0.2, cy - r * 0.68], [cx - r * 0.7, cy - r * 0.5]);
  ink(g, B.wobble(B.smooth(T, true, 1), r * 0.02, seed + 2), hair, lw(r * 0.06), seed + 3);
}

// ================================================================ gross stickers
const STICKER_BG = ["#5ec8d8", "#8c5bd6", "#ff9a3d", "#ff7eb0", "#ffd23f", "#7cc4ff", "#9be15d", "#ff5a4a"];
const STICKER_BAN = [["EWW!", "#ffe14a"], ["SLIME!", "#a8f04a"], ["PEE-YOO!", "#fff3d6"], ["BURP!", "#7cf0d0"], ["BOING!", "#ff6a5a"], ["YUM?!", "#ffd23f"], ["POP!", "#ff8fc0"], ["GROSS!", "#ffe14a"]] as const;
export const STICKERS = STICKER_BG.length;
const SKINS = ["#f2c49a", "#d99a6c", "#f6d2b0", "#b9785a", "#f0bf96", "#e6b088", "#f4caa4", "#c98e68"];

function stickerArt(g: CanvasRenderingContext2D, i: number) {
  const cx = 125, cy = 160, sk = SKINS[i], sd = 40 + i * 17;
  switch (i) {
    case 0: { // snot bubble: cross-eyed kid, a huge green bubble from the nose
      kidHead(g, cx - 8, cy - 6, 70, sk, "#7a4a2a", sd);
      eye(g, cx - 34, cy - 22, 17, sd + 20, { px: 0.8, py: 0.3 }); eye(g, cx + 14, cy - 24, 14, sd + 21, { px: -0.9, py: 0.4 });
      const M = B.wobble(B.smooth([[cx - 40, cy + 34], [cx - 10, cy + 44], [cx + 22, cy + 34], [cx + 6, cy + 56], [cx - 26, cy + 54]], true, 1), 1, sd + 22);
      ink(g, M, "#7a1f2b", 3, sd + 23);
      const bub = B.blob(cx + 46, cy + 22, 42, 40, { seed: sd + 24, wob: 0.03 });
      ink(g, bub, "#b8ec6a", 4, sd + 25);
      B.fill(g, B.blob(cx + 34, cy + 6, 13, 7, { seed: sd + 26, rot: -0.6, wob: 0.1 }), "#e2ffb0");
      B.stroke(g, [[cx - 6, cy + 10], [cx + 6, cy + 20], [cx + 10, cy + 40]], { w: 9, seed: sd + 27, color: "#9bd84a", taper: [0.1, 0.5] });
      B.stroke(g, [[cx - 14, cy + 14], [cx - 20, cy + 40], [cx - 16, cy + 58]], { w: 7, seed: sd + 28, color: "#9bd84a", taper: [0.1, 0.7] });
      break;
    }
    case 1: { // slime monster: a drooling green blob, one big eye + one small
      const Bd = B.wobble(B.blob(cx, cy + 6, 82, 74, { seed: sd, nTop: 1.8, nBot: 2.6, wob: 0.06 }), 4, sd + 1);
      ink(g, Bd, "#6fd64a", 4.4, sd + 2, 0.55);
      B.flatShadow(g, Bd, "#3f9a3a", 16, -12);
      B.outline(g, Bd, { w: 4.4, seed: sd + 2, color: INK, k: 0.55 });
      for (let k = 0; k < 4; k++) { const x = cx - 54 + k * 34; B.stroke(g, [[x, cy + 66], [x + 2, cy + 86 + (k % 2) * 14]], { w: 13, seed: sd + 3 + k, color: "#6fd64a", taper: [0.05, 0.4] }); }
      eye(g, cx - 26, cy - 22, 26, sd + 10, { px: 0.4, py: 0.2, iris: "#ffcf3a" }); eye(g, cx + 30, cy - 34, 13, sd + 11, { px: -0.5, py: 0.5 });
      const M = B.wobble(B.smooth([[cx - 44, cy + 18], [cx + 40, cy + 12], [cx + 30, cy + 46], [cx - 30, cy + 48]], true, 1), 1.2, sd + 12);
      ink(g, M, "#5a1630", 3.4, sd + 13);
      for (const x of [-30, -12, 8, 24]) B.fill(g, B.wobble([[cx + x, cy + 17], [cx + x + 10, cy + 16], [cx + x + 5, cy + 27]], 0.6, sd + x, true), "#fff8e8");
      B.stroke(g, [[cx + 18, cy + 44], [cx + 22, cy + 70], [cx + 18, cy + 92]], { w: 9, seed: sd + 14, color: "#c2f26a", taper: [0.1, 0.6] });
      break;
    }
    case 2: { // stinky foot: kid pinching nose behind a giant bare foot with stink lines + flies
      kidHead(g, cx + 40, cy - 54, 46, sk, "#2c1a12", sd);
      B.stroke(g, [[cx + 24, cy - 40], [cx + 36, cy - 46]], { w: 3, seed: sd + 1, color: INK }); B.stroke(g, [[cx + 48, cy - 46], [cx + 60, cy - 40]], { w: 3, seed: sd + 2, color: INK });
      B.dab(g, cx + 42, cy - 34, 9, 7, B.mix(sk, "#c0392b", 0.3), sd + 3);
      B.stroke(g, B.arcPts(cx + 42, cy - 12, 14, 7, Math.PI * 1.1, Math.PI * 1.9, 12), { w: 3, seed: sd + 4, color: INK });
      const F = B.wobble(B.smooth([[cx - 96, cy + 70], [cx - 90, cy + 20], [cx - 60, cy - 6], [cx - 10, cy + 6], [cx + 30, cy + 30], [cx + 60, cy + 58], [cx + 40, cy + 92], [cx - 60, cy + 96]], true, 1), 2, sd + 5);
      ink(g, F, B.mix(sk, "#ffd9b8", 0.2), 4.4, sd + 6, 0.5);
      const toes: [number, number, number][] = [[cx + 62, cy + 50, 15], [cx + 52, cy + 30, 12], [cx + 38, cy + 16, 11], [cx + 22, cy + 6, 10], [cx + 6, cy, 9]];
      toes.forEach(([x, y, r], k) => { const T = B.blob(x, y, r, r * 0.9, { seed: sd + 10 + k, wob: 0.06 }); ink(g, T, B.mix(sk, "#ffd9b8", 0.2), 2.6, sd + 20 + k); B.dab(g, x + r * 0.2, y - r * 0.2, r * 0.45, r * 0.35, "#e8d26a", sd + 30 + k); });
      stinkLine(g, cx - 40, cy - 6, 50, sd + 40); stinkLine(g, cx - 10, cy - 12, 60, sd + 41); stinkLine(g, cx - 66, cy + 6, 44, sd + 42);
      fly(g, cx - 70, cy - 60, 6, sd + 50); fly(g, cx - 20, cy - 86, 5, sd + 51); fly(g, cx - 92, cy - 20, 5, sd + 52);
      break;
    }
    case 3: { // burp: round monster kid, mouth wide open, a green cloud puff
      kidHead(g, cx - 18, cy + 10, 72, "#ffb06a", "#8a3c1a", sd, { jaw: 0.12 });
      eye(g, cx - 46, cy - 18, 15, sd + 20, { px: -0.3, py: -0.6, lid: 0.35 }); eye(g, cx - 4, cy - 20, 13, sd + 21, { px: 0.2, py: -0.6, lid: 0.35 });
      const M = B.blob(cx - 18, cy + 38, 30, 24, { seed: sd + 22, wob: 0.06 });
      ink(g, M, "#5a1630", 3.4, sd + 23); B.dab(g, cx - 18, cy + 50, 14, 7, "#ff7d95", sd + 24);
      const cl: [number, number, number][] = [[cx + 40, cy + 6, 26], [cx + 70, cy - 20, 24], [cx + 56, cy - 52, 22], [cx + 86, cy - 64, 18], [cx + 30, cy - 34, 18]];
      cl.forEach(([x, y, r], k) => ink(g, B.blob(x, y, r, r * 0.86, { seed: sd + 30 + k, wob: 0.06 }), "#b6e86a", 3, sd + 40 + k));
      fly(g, cx + 80, cy + 30, 5, sd + 50);
      break;
    }
    case 4: { // popped eye on a spring
      kidHead(g, cx - 10, cy + 8, 68, sk, "#c0392b", sd);
      eye(g, cx - 36, cy - 8, 15, sd + 20, { px: 0.2, py: 0.1 });
      B.dab(g, cx + 14, cy - 6, 14, 12, "#5a1630", sd + 21);
      const S: Pt[] = []; for (let k = 0; k <= 60; k++) { const u = k / 60; S.push([cx + 16 + u * 50 + Math.sin(u * 28) * 9, cy - 8 - u * 70 + Math.cos(u * 28) * 5]); }
      B.stroke(g, S, { w: 3.2, seed: sd + 22, color: "#9aa3ad", taper: [0.1, 0.1] });
      eye(g, cx + 70, cy - 82, 24, sd + 23, { px: -0.6, py: 0.5, iris: "#3f8ee8" });
      B.stroke(g, [[cx + 54, cy - 70], [cx + 60, cy - 66]], { w: 2.4, seed: sd + 24, color: "#d6402f" }); B.stroke(g, [[cx + 84, cy - 66], [cx + 80, cy - 62]], { w: 2.4, seed: sd + 25, color: "#d6402f" });
      const M = B.wobble(B.smooth([[cx - 52, cy + 34], [cx + 20, cy + 30], [cx + 10, cy + 56], [cx - 38, cy + 58]], true, 1), 1, sd + 26);
      ink(g, M, "#ffffff", 3.2, sd + 27);
      for (let k = 0; k < 4; k++) B.stroke(g, [[cx - 40 + k * 15, cy + 33], [cx - 41 + k * 15, cy + 56]], { w: 1.8, seed: sd + 30 + k, color: INK });
      break;
    }
    case 5: { // worm lunch: kid biting a sandwich with worms hanging out
      kidHead(g, cx + 6, cy - 30, 60, sk, "#e8b23a", sd);
      eye(g, cx - 16, cy - 50, 14, sd + 20, { px: 0.3, py: 0.6 }); eye(g, cx + 26, cy - 52, 13, sd + 21, { px: -0.3, py: 0.6 });
      const sw = B.wobble(B.roundPoly([[cx - 80, cy + 10], [cx + 80, cy + 4], [cx + 84, cy + 56], [cx - 82, cy + 62]], 18), 2, sd + 22);
      ink(g, sw, "#e8b46a", 4, sd + 23);
      B.fill(g, B.wobble([[cx - 80, cy + 30], [cx + 82, cy + 24], [cx + 82, cy + 38], [cx - 80, cy + 44]], 2, sd + 24, true), "#6fbf4a");
      for (let k = 0; k < 6; k++) {
        const x = cx - 70 + k * 28, P: Pt[] = [];
        for (let j = 0; j <= 12; j++) P.push([x + Math.sin(j * 0.9 + k) * 7, cy + 44 + j * 4.5]);
        B.stroke(g, P, { w: 8, seed: sd + 30 + k, color: "#ff8fa8", taper: [0.05, 0.4] });
        B.dab(g, P[12][0], P[12][1], 4, 3.5, "#ff8fa8", sd + 40 + k);
      }
      B.stroke(g, B.arcPts(cx + 6, cy - 6, 16, 9, Math.PI * 0.1, Math.PI * 0.9, 12), { w: 3.4, seed: sd + 25, color: INK });
      break;
    }
    case 6: { // giant zit: cross-eyed kid looking at a huge zit on the nose, sweat drops
      kidHead(g, cx, cy, 76, sk, "#5a3a22", sd);
      eye(g, cx - 28, cy - 22, 17, sd + 20, { px: 0.8, py: 0.6 }); eye(g, cx + 28, cy - 22, 17, sd + 21, { px: -0.8, py: 0.6 });
      ink(g, B.blob(cx, cy + 6, 16, 14, { seed: sd + 22, wob: 0.06 }), B.mix(sk, "#c0392b", 0.35), 3, sd + 23);
      ink(g, B.blob(cx + 2, cy - 2, 13, 11, { seed: sd + 24, wob: 0.06 }), "#fff2a8", 2.8, sd + 25);
      B.dab(g, cx + 6, cy - 6, 3, 2.2, "#ffffff", sd + 26);
      for (const [x, y] of [[-46, 24], [40, 30], [-20, 44], [52, -50]] as const) B.dab(g, cx + x, cy + y, 5, 4, B.mix(sk, "#c0392b", 0.45), sd + x);
      B.stroke(g, B.arcPts(cx, cy + 50, 20, 8, Math.PI * 1.15, Math.PI * 1.85, 12), { w: 3.4, seed: sd + 27, color: INK });
      B.dab(g, cx + 70, cy - 40, 5, 9, "#8fd6ff", sd + 28); B.dab(g, cx - 74, cy - 30, 4, 8, "#8fd6ff", sd + 29);
      break;
    }
    default: { // hairy one-eyed monster, tongue out, flies
      const Bd = B.blob(cx, cy + 8, 80, 82, { seed: sd, wob: 0.05 });
      const fur: Pt[] = []; for (let k = 0; k < Bd.length; k += 4) { const [x, y] = Bd[k]; const a = Math.atan2(y - cy - 8, x - cx); fur.push([x + Math.cos(a) * (k % 8 ? 2 : 11), y + Math.sin(a) * (k % 8 ? 2 : 11)]); }
      ink(g, B.smooth(fur, true, 1), "#8a5ad6", 4, sd + 1, 0.55);
      eye(g, cx, cy - 22, 32, sd + 10, { px: 0.2, py: 0.3, iris: "#7cf0d0" });
      const M = B.wobble(B.smooth([[cx - 46, cy + 30], [cx + 46, cy + 26], [cx + 30, cy + 58], [cx - 30, cy + 60]], true, 1), 1, sd + 11);
      ink(g, M, "#3a0f2a", 3.4, sd + 12);
      const T = B.wobble(B.smooth([[cx - 10, cy + 44], [cx + 22, cy + 42], [cx + 24, cy + 90], [cx + 4, cy + 100], [cx - 10, cy + 84]], true, 1), 1, sd + 13);
      ink(g, T, "#ff6f91", 3, sd + 14);
      B.stroke(g, [[cx + 6, cy + 52], [cx + 10, cy + 86]], { w: 2, seed: sd + 15, color: "#c0405f" });
      fly(g, cx + 76, cy - 70, 6, sd + 20); fly(g, cx - 82, cy - 54, 5, sd + 21); fly(g, cx + 88, cy + 20, 5, sd + 22);
    }
  }
}
/** sticker front i (0..7): white die-cut border, colour panel with a burst, the gross character, sound-word banner */
export const stickerFront = (i: number) => paintTex(`g04-sticker-${i % STICKERS}`, Math.round(CARD.w * K), Math.round(CARD.h * K), (g) => {
  g.scale(K, K);
  const n = i % STICKERS, sd = 300 + n * 13;
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, CARD.w, CARD.h);
  const P = rrect(12, 12, CARD.w - 24, 272, 10, sd, 0.8);
  B.fill(g, P, STICKER_BG[n]);
  B.clip(g, P, () => burst(g, 125, 160, 260, B.mix(STICKER_BG[n], "#ffffff", 0.28), 16, sd + 1));
  B.clip(g, P, () => stickerArt(g, n));
  B.outline(g, P, { w: 3.6, seed: sd + 2, color: INK, k: 0.35 });
  const [word, col] = STICKER_BAN[n];
  const ban = rrect(18, 290, CARD.w - 36, 48, 8, sd + 3, 0.8);
  B.fill(g, ban, col); B.outline(g, ban, { w: 3.2, seed: sd + 4, color: INK, k: 0.3 });
  text(g, word, 125, 316, { size: word.length > 6 ? 34 : 40, font: DISPLAY, color: "#ffffff", ink: INK, lw: 4, align: "center", rot: -0.03 });
  // the die-cut line around the panel
  B.outline(g, rrect(7, 7, CARD.w - 14, CARD.h - 14, 14, sd + 5, 0.6), { w: 1.2, seed: sd + 6, color: "rgba(60,50,40,0.35)", k: 0.1 });
});
/** sticker backing: pale blue-grey paper, two diagonal peel slits, faint printed lines */
export const stickerBack = () => paintTex("g04-sticker-back", Math.round(CARD.w * K), Math.round(CARD.h * K), (g) => {
  g.scale(K, K);
  g.fillStyle = "#dfe6ea"; g.fillRect(0, 0, CARD.w, CARD.h);
  for (let y = 40; y < 320; y += 22) B.stroke(g, [[30, y], [220, y + 1]], { w: 2, seed: y, color: "rgba(90,110,130,0.35)", taper: [0.05, 0.05] });
  B.stroke(g, [[20, 120], [230, 230]], { w: 1.6, seed: 3, color: "rgba(60,70,80,0.5)" });
  B.stroke(g, [[20, 150], [230, 260]], { w: 1.6, seed: 4, color: "rgba(60,70,80,0.5)" });
  text(g, "PEEL", 125, 62, { size: 30, font: DISPLAY, color: "rgba(80,100,120,0.6)", align: "center" });
});

// ================================================================ monster trading cards
type Mon = { name: string; el: string; frame: string; bg: string; pow: number };
const MONS: Mon[] = [
  { name: "Gloomp", el: "water", frame: "#3f8ee8", bg: "#9fd6ff", pow: 60 },
  { name: "Mossgrum", el: "leaf", frame: "#3cb35a", bg: "#c8eaa0", pow: 90 },
  { name: "Flarenail", el: "fire", frame: "#e8562a", bg: "#ffc07a", pow: 70 },
  { name: "Jellowisp", el: "ghost", frame: "#8c5bd6", bg: "#e2cdfa", pow: 50 },
  { name: "Batticus", el: "ghost", frame: "#5a3fa8", bg: "#cfc4f2", pow: 80 },
  { name: "Cactoo", el: "leaf", frame: "#2f9a6a", bg: "#ffe3a8", pow: 40 },
  { name: "Frostusk", el: "water", frame: "#2a6fb8", bg: "#d8f0ff", pow: 110 },
  { name: "Zapfin", el: "spark", frame: "#e0a21a", bg: "#fff0a0", pow: 70 },
];
export const MONSTERS = MONS.length;
function elIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number, el: string, seed: number) {
  const col = { water: "#3f8ee8", leaf: "#3cb35a", fire: "#e8562a", ghost: "#8c5bd6", spark: "#f2c21a" }[el] ?? "#999";
  const P = B.blob(x, y, r, r, { seed, wob: 0.05 });
  ink(g, P, col, 2, seed + 1);
  const s = r * 0.55;
  if (el === "water") B.fill(g, B.wobble(B.smooth([[x, y - s * 1.1], [x + s * 0.7, y + s * 0.2], [x, y + s * 0.9], [x - s * 0.7, y + s * 0.2]], true, 1), 0.4, seed + 2), "#ffffff");
  else if (el === "leaf") B.fill(g, B.blob(x, y, s * 0.55, s, { seed: seed + 2, rot: 0.6, wob: 0.06 }), "#ffffff");
  else if (el === "fire") B.fill(g, B.wobble(B.smooth([[x, y - s * 1.1], [x + s * 0.8, y + s * 0.4], [x, y + s * 0.9], [x - s * 0.8, y + s * 0.4]], true, 1), 0.4, seed + 2), "#fff3a0");
  else if (el === "ghost") B.fill(g, B.blob(x, y, s * 0.8, s, { seed: seed + 2, wob: 0.08 }), "#ffffff");
  else B.fill(g, B.wobble([[x - s * 0.2, y - s], [x + s * 0.6, y - s * 0.1], [x, y], [x + s * 0.3, y + s], [x - s * 0.6, y + s * 0.1], [x, y]], 0.3, seed + 2, true), "#ffffff");
}
function creature(g: CanvasRenderingContext2D, i: number, cx: number, cy: number) {
  const sd = 500 + i * 23;
  switch (i) {
    case 0: { // Gloomp: a blue jelly blob with one big eye and a water curl on top
      const Bd = B.blob(cx, cy + 10, 54, 46, { seed: sd, nTop: 1.6, nBot: 3, wob: 0.04 });
      ink(g, Bd, "#5aa8f0", 3.4, sd + 1, 0.5); B.flatShadow(g, Bd, "#3a7ac8", 10, -8); B.outline(g, Bd, { w: 3.4, seed: sd + 1, color: INK, k: 0.5 });
      B.stroke(g, B.arcPts(cx + 4, cy - 40, 12, 12, Math.PI * 0.2, Math.PI * 1.7, 20), { w: 7, seed: sd + 2, color: "#5aa8f0" });
      eye(g, cx - 4, cy + 2, 18, sd + 3, { px: 0.3, py: 0.2, iris: "#1f3f7a" });
      B.stroke(g, B.arcPts(cx - 2, cy + 30, 12, 6, Math.PI * 0.15, Math.PI * 0.85, 10), { w: 2.8, seed: sd + 4, color: INK });
      for (const s of [-1, 1]) B.stroke(g, [[cx + s * 46, cy + 22], [cx + s * 64, cy + 10]], { w: 7, seed: sd + 5 + s, color: "#5aa8f0", taper: [0.1, 0.4] });
      break;
    }
    case 1: { // Mossgrum: a stone golem with a mossy top and stubby arms
      const Bd = B.wobble(B.roundPoly([[cx - 44, cy - 30], [cx + 42, cy - 34], [cx + 52, cy + 44], [cx - 52, cy + 48]], 16), 3, sd);
      ink(g, Bd, "#9a9aa6", 3.6, sd + 1, 0.5); B.flatShadow(g, Bd, "#6f6f7c", 12, -8); B.outline(g, Bd, { w: 3.6, seed: sd + 1, color: INK, k: 0.5 });
      const moss = B.wobble(B.smooth([[cx - 50, cy - 26], [cx - 30, cy - 46], [cx, cy - 40], [cx + 24, cy - 50], [cx + 48, cy - 30], [cx + 36, cy - 18], [cx - 40, cy - 14]], true, 1), 2, sd + 2);
      ink(g, moss, "#5fbf4a", 3, sd + 3);
      eye(g, cx - 18, cy + 2, 9, sd + 4, { px: 0.2, py: 0.3 }); eye(g, cx + 18, cy, 10, sd + 5, { px: -0.2, py: 0.3 });
      B.stroke(g, [[cx - 14, cy + 26], [cx + 14, cy + 24]], { w: 3.2, seed: sd + 6, color: INK });
      for (const s of [-1, 1]) ink(g, B.blob(cx + s * 64, cy + 20, 14, 18, { seed: sd + 7 + s, wob: 0.06 }), "#8a8a96", 3, sd + 9 + s);
      B.stroke(g, [[cx - 30, cy + 30], [cx - 20, cy + 20]], { w: 2, seed: sd + 11, color: "#6f6f7c" });
      break;
    }
    case 2: { // Flarenail: a snail with a little volcano shell
      const body = B.wobble(B.smooth([[cx - 66, cy + 44], [cx - 50, cy + 10], [cx - 40, cy - 10], [cx - 30, cy + 20], [cx + 60, cy + 34], [cx + 58, cy + 50], [cx - 60, cy + 54]], true, 1), 1.4, sd);
      ink(g, body, "#ffb35a", 3.2, sd + 1);
      const shell = B.wobble(B.smooth([[cx - 14, cy + 30], [cx - 4, cy - 30], [cx + 10, cy - 40], [cx + 22, cy - 40], [cx + 36, cy - 28], [cx + 56, cy + 30]], true, 1), 1.4, sd + 2);
      ink(g, shell, "#8a4a2a", 3.4, sd + 3, 0.5);
      B.fill(g, B.wobble([[cx + 6, cy - 34], [cx + 26, cy - 36], [cx + 24, cy - 28], [cx + 8, cy - 26]], 1, sd + 4, true), "#ff6a2a");
      for (let k = 0; k < 3; k++) { const P: Pt[] = []; for (let j = 0; j <= 8; j++) P.push([cx + 14 + k * 6 + Math.sin(j + k) * 4, cy - 40 - j * 4]); B.stroke(g, P, { w: 4, seed: sd + 5 + k, color: ["#ffd23f", "#ff8a3d", "#ff5a3a"][k], taper: [0.1, 0.8] }); }
      B.stroke(g, [[cx - 46, cy - 6], [cx - 52, cy - 30]], { w: 3, seed: sd + 9, color: INK }); B.stroke(g, [[cx - 38, cy - 6], [cx - 34, cy - 30]], { w: 3, seed: sd + 10, color: INK });
      eye(g, cx - 52, cy - 34, 7, sd + 11, { px: 0.3 }); eye(g, cx - 33, cy - 34, 7, sd + 12, { px: 0.3 });
      B.stroke(g, B.arcPts(cx - 44, cy + 14, 8, 4, Math.PI * 0.1, Math.PI * 0.9, 8), { w: 2.4, seed: sd + 13, color: INK });
      break;
    }
    case 3: { // Jellowisp: a pink jellyfish ghost with wavy tentacles
      for (let k = 0; k < 5; k++) { const x = cx - 32 + k * 16, P: Pt[] = []; for (let j = 0; j <= 10; j++) P.push([x + Math.sin(j * 0.8 + k) * 6, cy + 10 + j * 6]); B.stroke(g, P, { w: 6, seed: sd + k, color: "#ff9ccf", taper: [0.05, 0.7] }); }
      const D = B.blob(cx, cy - 6, 48, 36, { seed: sd + 6, nTop: 1.8, nBot: 4, wob: 0.04 });
      ink(g, D, "#ffb6dc", 3.4, sd + 7, 0.5);
      eye(g, cx - 16, cy - 8, 9, sd + 8, { py: 0.4 }); eye(g, cx + 16, cy - 8, 9, sd + 9, { py: 0.4 });
      B.dab(g, cx - 28, cy + 6, 6, 4, "#ff6fa8", sd + 10); B.dab(g, cx + 28, cy + 6, 6, 4, "#ff6fa8", sd + 11);
      B.stroke(g, B.arcPts(cx, cy + 8, 7, 5, Math.PI * 0.1, Math.PI * 0.9, 8), { w: 2.4, seed: sd + 12, color: INK });
      break;
    }
    case 4: { // Batticus: a purple bat-cat, big ears, wings
      for (const s of [-1, 1]) {
        const Wg = B.wobble(B.smooth([[cx + s * 20, cy - 4], [cx + s * 74, cy - 34], [cx + s * 80, cy + 6], [cx + s * 66, cy + 2], [cx + s * 58, cy + 20], [cx + s * 46, cy + 12], [cx + s * 30, cy + 22]], true, 1), 1, sd + s);
        ink(g, Wg, "#6a4ac0", 3, sd + 2 + s);
      }
      const H = B.blob(cx, cy + 4, 34, 32, { seed: sd + 4, wob: 0.04 });
      for (const s of [-1, 1]) ink(g, B.wobble([[cx + s * 10, cy - 22], [cx + s * 34, cy - 56], [cx + s * 32, cy - 14]], 1, sd + 5 + s, true), "#8c6ad8", 3, sd + 7 + s);
      ink(g, H, "#8c6ad8", 3.4, sd + 9, 0.5);
      eye(g, cx - 12, cy, 10, sd + 10, { iris: "#ffd23f", py: 0.2 }); eye(g, cx + 12, cy, 10, sd + 11, { iris: "#ffd23f", py: 0.2 });
      B.fill(g, B.wobble([[cx - 6, cy + 18], [cx - 2, cy + 26], [cx + 2, cy + 18]], 0.3, sd + 12, true), "#ffffff");
      B.fill(g, B.wobble([[cx + 6, cy + 18], [cx + 4, cy + 25], [cx + 10, cy + 18]], 0.3, sd + 13, true), "#ffffff");
      break;
    }
    case 5: { // Cactoo: a green cactus bird with a pink flower crest
      const Bd = B.blob(cx, cy + 14, 36, 50, { seed: sd, wob: 0.04 });
      ink(g, Bd, "#5fbf6a", 3.4, sd + 1, 0.5); B.flatShadow(g, Bd, "#3f9a52", 8, -6); B.outline(g, Bd, { w: 3.4, seed: sd + 1, color: INK, k: 0.5 });
      for (let k = 0; k < 9; k++) { const x = cx - 22 + (k % 3) * 22, y = cy - 10 + Math.floor(k / 3) * 22; B.stroke(g, [[x, y], [x - 4, y - 5]], { w: 1.6, seed: sd + 2 + k, color: "#1f5a2a" }); }
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ink(g, B.blob(cx + Math.cos(a) * 10, cy - 42 + Math.sin(a) * 10, 9, 7, { seed: sd + 20 + k, rot: a, wob: 0.06 }), "#ff7eb0", 2, sd + 30 + k); }
      B.dab(g, cx, cy - 42, 5, 5, "#ffd23f", sd + 40);
      eye(g, cx - 12, cy - 8, 8, sd + 41, { px: 0.3 }); eye(g, cx + 12, cy - 8, 8, sd + 42, { px: 0.3 });
      ink(g, B.wobble([[cx - 6, cy + 4], [cx + 18, cy + 8], [cx - 4, cy + 14]], 0.4, sd + 43, true), "#ffb03a", 2, sd + 44);
      for (const s of [-1, 1]) ink(g, B.blob(cx + s * 40, cy + 6, 10, 18, { seed: sd + 45 + s, rot: s * 0.4, wob: 0.06 }), "#5fbf6a", 2.6, sd + 47 + s);
      break;
    }
    case 6: { // Frostusk: an ice walrus with tusks and a snow cap
      const Bd = B.blob(cx, cy + 16, 62, 42, { seed: sd, nTop: 1.6, nBot: 2.6, wob: 0.04 });
      ink(g, Bd, "#bfe4f6", 3.6, sd + 1, 0.5); B.flatShadow(g, Bd, "#8cc0de", 10, -8); B.outline(g, Bd, { w: 3.6, seed: sd + 1, color: INK, k: 0.5 });
      ink(g, B.blob(cx, cy - 22, 30, 14, { seed: sd + 2, wob: 0.08 }), "#ffffff", 3, sd + 3);
      eye(g, cx - 18, cy, 8, sd + 4); eye(g, cx + 18, cy, 8, sd + 5);
      ink(g, B.blob(cx, cy + 18, 22, 13, { seed: sd + 6, wob: 0.05 }), "#e6f6ff", 2.8, sd + 7);
      for (const s of [-1, 1]) ink(g, B.wobble([[cx + s * 8, cy + 26], [cx + s * 15, cy + 28], [cx + s * 13, cy + 58]], 0.4, sd + 8 + s, true), "#fff8e0", 2.4, sd + 10 + s);
      break;
    }
    default: { // Zapfin: a yellow flying fish with a lightning fin
      const Bd = B.wobble(B.smooth([[cx - 54, cy], [cx - 20, cy - 30], [cx + 30, cy - 24], [cx + 54, cy], [cx + 30, cy + 26], [cx - 20, cy + 28]], true, 1), 1.4, sd);
      ink(g, Bd, "#ffd84a", 3.4, sd + 1, 0.5);
      ink(g, B.wobble([[cx + 50, cy], [cx + 80, cy - 26], [cx + 72, cy], [cx + 82, cy + 26]], 0.6, sd + 2, true), "#ffb02a", 3, sd + 3);
      ink(g, B.wobble([[cx - 4, cy - 26], [cx + 10, cy - 56], [cx + 6, cy - 40], [cx + 24, cy - 48], [cx + 16, cy - 24]], 0.5, sd + 4, true), "#3f8ee8", 2.8, sd + 5);
      eye(g, cx - 30, cy - 6, 10, sd + 6, { px: -0.3 });
      B.stroke(g, B.arcPts(cx - 34, cy + 12, 9, 5, Math.PI * 0.1, Math.PI * 0.9, 8), { w: 2.4, seed: sd + 7, color: INK });
      for (let k = 0; k < 3; k++) B.stroke(g, [[cx - 6 + k * 14, cy - 10], [cx - 2 + k * 14, cy + 14]], { w: 2, seed: sd + 8 + k, color: "#e0a21a" });
    }
  }
}
/** drawn holo shine: diagonal pastel rainbow brush stripes (low alpha), `ph` shifts them */
function holo(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, ph = 0, a = 0.32) {
  const cols = ["#ff8fb0", "#ffd36a", "#9af0b0", "#8fd0ff", "#c6a2ff"];
  for (let k = -3; k < 10; k++) {
    const x0 = x + k * 34 + ph * 34, c = cols[(k + 30) % cols.length];
    const P: Pt[] = [[x0, y + h], [x0 + 18, y + h], [x0 + 18 + h * 0.55, y], [x0 + h * 0.55, y]];
    B.fill(g, B.wobble(P, 1.5, seed + k, true), B.rgba(c, a));
  }
  for (let k = 0; k < 7; k++) { const sx = x + hash(k, seed) * w, sy = y + hash(k, seed + 1) * h, r = 4 + hash(k, seed + 2) * 5; const P: Pt[] = []; for (let j = 0; j < 8; j++) { const aa = (j / 8) * Math.PI * 2, rr = j % 2 ? r * 0.3 : r; P.push([sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr]); } B.fill(g, P, "rgba(255,255,255,0.85)"); }
}
/** monster card i: element frame, name + power, art window with the creature + holo stripes, an attack box */
export const monsterCard = (i: number, ph = 0) => paintTex(`g04-mon-${i % MONSTERS}-${ph}`, Math.round(CARD.w * K), Math.round(CARD.h * K), (g) => {
  g.scale(K, K);
  const n = i % MONSTERS, m = MONS[n], sd = 700 + n * 31;
  g.fillStyle = "#cfd5de"; g.fillRect(0, 0, CARD.w, CARD.h);
  holo(g, 0, 0, CARD.w, CARD.h, sd + 90, ph, 0.22);
  const fr = rrect(10, 10, CARD.w - 20, CARD.h - 20, 10, sd, 0.6);
  B.fill(g, fr, m.frame);
  const inner = rrect(16, 16, CARD.w - 32, CARD.h - 32, 7, sd + 1, 0.5);
  B.fill(g, inner, B.mix(m.frame, "#ffffff", 0.72));
  text(g, m.name, 24, 34, { size: 25, font: DISPLAY, color: INK, align: "left" });
  text(g, String(m.pow), 196, 35, { size: 24, font: DISPLAY, color: "#c0392b", align: "right" });
  elIcon(g, 214, 33, 11, m.el, sd + 2);
  const win = rrect(22, 52, CARD.w - 44, 150, 4, sd + 3, 0.4);
  B.fill(g, win, m.bg);
  B.clip(g, win, () => { burst(g, 125, 128, 200, B.mix(m.bg, "#ffffff", 0.35), 12, sd + 4); creature(g, n, 125, 128); holo(g, 22, 52, CARD.w - 44, 150, sd + 5, ph, 0.34); });
  B.outline(g, win, { w: 3, seed: sd + 6, color: INK, k: 0.3 });
  B.fill(g, rrect(36, 206, CARD.w - 72, 16, 6, sd + 7, 0.4), B.mix(m.frame, "#ffffff", 0.35));
  B.stroke(g, [[50, 214], [200, 214]], { w: 2, seed: sd + 8, color: "rgba(40,30,20,0.4)", taper: [0.1, 0.1] });
  // attack
  elIcon(g, 36, 246, 9, m.el, sd + 9);
  text(g, ["Big Splash", "Rock Hug", "Hot Shell", "Glow Sting", "Night Swoop", "Spike Peck", "Ice Tusk", "Zap Dash"][n], 52, 247, { size: 21, font: HAND, color: INK, align: "left" });
  text(g, String(Math.round(m.pow * 0.5)), 216, 248, { size: 22, font: DISPLAY, color: INK, align: "right" });
  for (let k = 0; k < 3; k++) B.stroke(g, [[30, 272 + k * 14], [CARD.w - 30 - (k === 2 ? 70 : 0), 272 + k * 14]], { w: 2, seed: sd + 10 + k, color: "rgba(40,30,20,0.35)", taper: [0.05, 0.05] });
  // rarity star + number
  const st: Pt[] = []; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j / 10) * Math.PI * 2, r = j % 2 ? 3.4 : 8; st.push([210 + Math.cos(a) * r, 322 + Math.sin(a) * r]); }
  ink(g, st, "#ffd23f", 1.4, sd + 14);
  text(g, `${String(12 + n * 17).padStart(3, "0")}/150`, 30, 323, { size: 14, font: HAND, color: "rgba(40,30,20,0.6)", align: "left" });
});
/** card back (own design): navy, a light border, a big brush star in a ring */
export const cardBack = () => paintTex("g04-mon-back", Math.round(CARD.w * K), Math.round(CARD.h * K), (g) => {
  g.scale(K, K);
  g.fillStyle = "#1f2f6e"; g.fillRect(0, 0, CARD.w, CARD.h);
  B.outline(g, rrect(14, 14, CARD.w - 28, CARD.h - 28, 10, 2, 0.5), { w: 6, seed: 3, color: "#6fa8ff", k: 0.2 });
  burst(g, 125, 175, 180, "#2a3f8a", 18, 4);
  B.outline(g, B.blob(125, 175, 70, 70, { seed: 5, wob: 0.02 }), { w: 8, seed: 6, color: "#ffcf3a", k: 0.2 });
  const st: Pt[] = []; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j / 10) * Math.PI * 2, r = j % 2 ? 22 : 52; st.push([125 + Math.cos(a) * r, 175 + Math.sin(a) * r]); }
  ink(g, B.wobble(st, 1, 7), "#ffcf3a", 3, 8);
});

/** 9-pocket sleeve page (design 225 x 280 = mm), 9 cards from `seed`; side "R" = holes on the left (spine) edge */
export const PAGE = { w: 225, h: 280 };
export const binderPage = (seed: number, side: "L" | "R", cover = "#2f5fb3") => paintTex(`g04-page-${seed}-${side}-${cover}`, PAGE.w * 4, PAGE.h * 4, (g) => {
  g.scale(4, 4);
  g.fillStyle = "#eef1f4"; g.fillRect(0, 0, PAGE.w, PAGE.h);
  const cw = 63.5, ch = 88.9, gx = (PAGE.w - 18 - cw * 3) / 4 + 0, x0 = side === "R" ? 18 : 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = x0 + gx + c * (cw + gx), y = 4 + r * (ch + 3.2), k = (seed * 7 + r * 3 + c * 5) % MONSTERS;
    g.save(); g.translate(x + cw / 2, y + ch / 2); g.rotate((hash(r * 3 + c, seed) - 0.5) * 0.03);
    g.drawImage(cv(monsterCard(k, (r + c + seed) % 3)), -cw / 2, -ch / 2, cw, ch);
    g.restore();
    B.outline(g, rect(x - 1.2, y - 1.2, cw + 2.4, ch + 2.4), { w: 0.7, seed: r * 9 + c, color: "rgba(150,160,175,0.7)", k: 0.1 });
  }
  const hx = side === "R" ? 7 : PAGE.w - 7;
  for (const y of [40, 140, 240]) B.dab(g, hx, y, 3.4, 3.4, cover, y);
});

// ================================================================ HELPS YOU FOCUS box
export const focusHeader = () => paintTex("g04-focus-header", 800, 560, (g) => {
  g.scale(2, 2);
  g.fillStyle = "#ffd23f"; g.fillRect(0, 0, 400, 280);
  burst(g, 300, 190, 260, "#ffe47a", 16, 3);
  B.outline(g, rrect(8, 8, 384, 264, 14, 4, 0.6), { w: 6, seed: 5, color: "#e8562a", k: 0.2 });
  text(g, "HELPS YOU", 200, 64, { size: 58, font: DISPLAY, color: "#ffffff", ink: INK, lw: 5, align: "center", rot: -0.04 });
  text(g, "FOCUS!", 186, 150, { size: 104, font: DISPLAY, color: "#3f8ee8", ink: INK, lw: 7, align: "center", rot: -0.04 });
  // a drawn spinner with motion arcs
  const sx = 318, sy = 226;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 - 0.3; ink(g, B.blob(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26, 17, 17, { seed: 10 + k, wob: 0.04 }), "#e8562a", 3, 20 + k); }
  ink(g, B.blob(sx, sy, 20, 20, { seed: 13, wob: 0.04 }), "#e8562a", 3, 23);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 - 0.3; B.dab(g, sx + Math.cos(a) * 26, sy + Math.sin(a) * 26, 7, 7, "#c9ccd2", 30 + k); }
  B.dab(g, sx, sy, 9, 9, "#c9ccd2", 33);
  B.stroke(g, B.arcPts(sx, sy, 62, 62, Math.PI * 1.1, Math.PI * 1.55, 16), { w: 5, seed: 34, color: INK, taper: [0.4, 0.4] });
  B.stroke(g, B.arcPts(sx, sy, 62, 62, Math.PI * 0.1, Math.PI * 0.55, 16), { w: 5, seed: 35, color: INK, taper: [0.4, 0.4] });
  text(g, "fidget spinners · ages 6+", 112, 238, { size: 22, font: HAND, color: INK, align: "center" });
});
export const focusTray = () => paintTex("g04-focus-tray", 800, 240, (g) => {
  g.scale(2, 2);
  g.fillStyle = "#3f8ee8"; g.fillRect(0, 0, 400, 120);
  for (let k = 0; k < 9; k++) { const x = 24 + k * 44; B.dab(g, x, 22, 6, 6, k % 2 ? "#ffd23f" : "#ffffff", k); }
  text(g, "SPIN • CALM • FOCUS", 200, 74, { size: 38, font: DISPLAY, color: "#ffffff", ink: INK, lw: 4, align: "center" });
});

// ================================================================ ruler (12 in / 30 cm), keyboard, desk papers
export const rulerFace = () => paintTex("g04-ruler", 1220, 128, (g) => {
  g.fillStyle = "#e2b77a"; g.fillRect(0, 0, 1220, 128);
  for (let k = 0; k < 60; k++) B.stroke(g, [[0, 6 + k * 2.1], [1220, 6 + k * 2.1 + Math.sin(k) * 3]], { w: 1, seed: k, color: "rgba(150,100,50,0.12)", taper: [0, 0] });
  const ppi = 1200 / 12, x0 = 10;
  for (let i = 0; i <= 96; i++) {
    const x = x0 + (i / 8) * ppi, L = i % 8 === 0 ? 38 : i % 4 === 0 ? 26 : i % 2 === 0 ? 18 : 11;
    B.stroke(g, [[x, 2], [x, 2 + L]], { w: i % 8 === 0 ? 3 : 2, seed: i, color: INK, taper: [0, 0.3] });
    if (i % 8 === 0 && i > 0 && i < 96) text(g, String(i / 8), x, 54, { size: 26, font: HAND, color: INK, align: "center" });
  }
  const ppc = 1200 / 30.48;
  for (let i = 0; i <= 300; i++) {
    const x = x0 + (i / 10) * ppc; if (x > 1214) break;
    const L = i % 10 === 0 ? 26 : i % 5 === 0 ? 17 : 9;
    B.stroke(g, [[x, 126], [x, 126 - L]], { w: i % 10 === 0 ? 2.4 : 1.3, seed: 400 + i, color: INK, taper: [0, 0.3] });
    if (i % 10 === 0 && i > 0 && i < 300) text(g, String(i / 10), x, 88, { size: 15, font: HAND, color: INK, align: "center" });
  }
  text(g, "INCHES", 610, 64, { size: 14, font: HAND, color: "rgba(40,30,20,0.55)", align: "center" });
});
export const keyboardTex = () => paintTex("g04-keyboard", 1160, 440, (g) => {
  g.scale(2, 2);
  g.fillStyle = "#2a2c31"; g.fillRect(0, 0, 580, 220);
  const rows = [14, 14, 13, 12, 9], kw = 36;
  rows.forEach((n, r) => {
    let x = 14 + (r === 4 ? 70 : r * 6);
    for (let c = 0; c < n; c++) {
      const w = r === 4 && c === 4 ? kw * 4.2 : kw;
      B.fill(g, rrect(x, 10 + r * 40, w - 4, 34, 4, r * 20 + c, 0.3), "#16171a");
      if (!(r === 4 && c === 4)) B.dab(g, x + w / 2 - 2, 27 + r * 40, 4.5, 4, "rgba(220,224,230,0.55)", r * 31 + c);
      x += w;
    }
  });
});
const PAPER_TITLES: Record<string, [string, string]> = { spell: ["SPELLING TEST", "#2c1a12"], ditto: ["MATH QUIZ", "#6a3fa8"], book: ["BOOK REPORT", "#2c1a12"], quiz: ["POP QUIZ", "#1f3f7a"] };
/** the top sheet of a paper stack (letter, design 216 x 279) */
export const paperTop = (kind: keyof typeof PAPER_TITLES | string, seed = 1) => paintTex(`g04-paper-${kind}-${seed}`, 432, 558, (g) => {
  g.scale(2, 2);
  const [title, col] = PAPER_TITLES[kind] ?? PAPER_TITLES.spell;
  g.fillStyle = kind === "ditto" ? "#f4f1f6" : "#fbfaf4"; g.fillRect(0, 0, 216, 279);
  text(g, title, 108, 26, { size: 20, font: DISPLAY, color: col, align: "center" });
  B.stroke(g, [[20, 44], [120, 44]], { w: 1.4, seed: seed + 1, color: col });
  text(g, "Name:", 22, 58, { size: 12, font: HAND, color: col, align: "left" });
  B.stroke(g, [[52, 62], [150, 62]], { w: 1.2, seed: seed + 2, color: col });
  for (let k = 0; k < 11; k++) {
    const y = 86 + k * 17; text(g, `${k + 1}.`, 20, y, { size: 11, font: HAND, color: col, align: "left" });
    B.stroke(g, [[36, y + 3], [70 + hash(k, seed) * 120, y + 3]], { w: 1.4, seed: seed + 10 + k, color: B.rgba(col, 0.7), taper: [0.1, 0.1] });
  }
  if (seed % 2) { text(g, "A+", 178, 52, { size: 30, font: DISPLAY, color: "#d6402f", align: "center", rot: -0.2 }); B.outline(g, B.blob(178, 52, 24, 20, { seed: seed + 30, wob: 0.06 }), { w: 2, seed: seed + 31, color: "#d6402f" }); }
});
export const chalkBox = () => paintTex("g04-chalk", 320, 200, (g) => {
  g.fillStyle = "#f4f1e6"; g.fillRect(0, 0, 320, 200);
  B.fill(g, B.wobble(rect(0, 120, 320, 80), 1.5, 2, true), "#2f6fb8");
  text(g, "CHALK", 160, 70, { size: 70, font: DISPLAY, color: "#2f6fb8", align: "center" });
  text(g, "12 white sticks", 160, 160, { size: 26, font: HAND, color: "#ffffff", align: "center" });
});
/** caddy pocket number tag */
export const pocketTag = (n: number) => paintTex(`g04-tag-${n}`, 96, 60, (g) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 96, 60);
  text(g, String(n), 48, 32, { size: 40, font: DISPLAY, color: "#1f2f6e", align: "center" });
});
/** a mug print: brush apple + "#1 TEACHER" (1999) */
export const mugPrint = () => paintTex("g04-mug", 512, 160, (g) => {
  g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, 512, 160);
  for (const x of [128, 384]) {
    ink(g, B.blob(x - 70, 80, 26, 24, { seed: x, wob: 0.05 }), "#d6402f", 3, x + 1);
    B.stroke(g, [[x - 70, 58], [x - 66, 46]], { w: 3, seed: x + 2, color: "#5a3a22" });
    text(g, "#1 TEACHER", x + 20, 82, { size: 30, font: DISPLAY, color: "#1f3f7a", align: "center" });
  }
});

// ================================================================ screens (drawn per state into a DrawTexture)
export const LAPTOP = { dw: 640, dh: 360 };
export type LaptopScreen = "chat" | "blocked" | "off" | "login";
const ESSAY = ["The Causes of the Civil War", "The Civil War began in 1861 after", "years of conflict between the North", "and the South over slavery, states'", "rights and the future of the West.", "Tensions grew as new states joined", "the Union, and compromises failed", "one after another. In this essay I"];
const words = ESSAY.slice(1).join(" ").split(" ");
/** laptop screen: an invented AI chat ("SmartyBot") writes an essay; from `blockAt` a big BLOCKED card slams in.
 *  t = local frame. Key the texture with laptopKey(). */
export function drawLaptop(g: CanvasRenderingContext2D, screen: LaptopScreen, t: number, o: { blockAt?: number } = {}) {
  const W = LAPTOP.dw, H = LAPTOP.dh;
  if (screen === "off") { g.fillStyle = "#050608"; g.fillRect(0, 0, W, H); return; }
  g.fillStyle = "#f3f5fa"; g.fillRect(0, 0, W, H);
  // browser bar
  g.fillStyle = "#dde2ec"; g.fillRect(0, 0, W, 30);
  B.fill(g, rrect(90, 6, 360, 18, 9, 3, 0.3), "#ffffff");
  text(g, "smartybot.ai/chat", 104, 15, { size: 13, font: HAND, color: "#6a7488", align: "left" });
  for (let k = 0; k < 3; k++) B.dab(g, 18 + k * 18, 15, 5, 5, ["#ff6a5a", "#ffcf3a", "#5ad67a"][k], k);
  if (screen === "login") { text(g, "Sign in with your school account", W / 2, H / 2, { size: 26, font: HAND, color: "#2a3448", align: "center" }); return; }
  // app header: brush robot icon + name
  B.fill(g, B.blob(34, 56, 15, 14, { seed: 4, wob: 0.05 }), "#7a4cff");
  B.dab(g, 29, 54, 3, 3.4, "#ffffff", 5); B.dab(g, 39, 54, 3, 3.4, "#ffffff", 6);
  B.stroke(g, [[30, 62], [38, 62]], { w: 2, seed: 7, color: "#ffffff" });
  text(g, "SmartyBot", 56, 56, { size: 24, font: DISPLAY, color: "#2a2050", align: "left" });
  // the kid's prompt (right bubble)
  const pr = "write my essay. 5 paragraphs. make it sound like me";
  const pIn = pop(clamp01(t / 6));
  if (pIn > 0) {
    g.save(); g.translate(W - 20, 92); g.scale(pIn, pIn);
    B.fill(g, rrect(-430, -16, 430, 38, 14, 8, 0.4), "#3f8ee8");
    text(g, pr, -416, 3, { size: 18, font: HAND, color: "#ffffff", align: "left" });
    g.restore();
  }
  // the bot's answer types out fast
  const shown = Math.max(0, Math.floor((t - 8) * 1.6));
  if (t > 8) {
    B.fill(g, B.blob(34, 140, 13, 12, { seed: 9, wob: 0.05 }), "#7a4cff");
    B.fill(g, rrect(56, 124, 560, 222, 12, 10, 0.4), "#ffffff");
    text(g, ESSAY[0], 72, 146, { size: 22, font: DISPLAY, color: "#2a2050", align: "left" });
    let line = "", y = 176, n = 0;
    for (const w of words) {
      if (n >= shown) break;
      const next = line ? `${line} ${w}` : w;
      if (textW(g, next, 19) > 520) { text(g, line, 72, y, { size: 19, font: HAND, color: "#2a3448", align: "left" }); y += 25; line = w; } else line = next;
      n++;
    }
    if (line) {
      text(g, line, 72, y, { size: 19, font: HAND, color: "#2a3448", align: "left" });
      if ((t | 0) % 6 < 4) B.fill(g, rect(74 + textW(g, line, 19), y - 9, 9, 18), "#7a4cff");
    }
  }
  // BLOCKED: screen dims, a red card slams in with a lock
  const b0 = o.blockAt ?? (screen === "blocked" ? -1e9 : 1e9);
  const bt = t - b0;
  if (bt >= 0) {
    g.fillStyle = `rgba(20,16,30,${0.55 * clamp01(bt / 3)})`; g.fillRect(0, 0, W, H);
    const s = 1.5 - 0.5 * pop(clamp01(bt / 7), 2.2), sh = bt < 8 ? Math.sin(bt * 2.6) * (8 - bt) * 0.9 : 0;
    g.save(); g.translate(W / 2 + sh, H / 2 + 4); g.scale(s, s); g.rotate(-0.04);
    const P = rrect(-250, -108, 500, 216, 22, 11, 0.8);
    B.fill(g, P, "#e23b2e"); B.outline(g, P, { w: 6, seed: 12, color: INK, k: 0.3 });
    B.outline(g, rrect(-236, -94, 472, 188, 16, 13, 0.6), { w: 3, seed: 14, color: "rgba(255,255,255,0.7)", k: 0.2 });
    // padlock
    B.stroke(g, B.arcPts(-168, -24, 26, 30, Math.PI, Math.PI * 2, 18), { w: 10, seed: 15, color: "#ffffff", taper: [0, 0] });
    const lk = rrect(-204, -26, 72, 62, 10, 16, 0.6); B.fill(g, lk, "#ffffff"); B.outline(g, lk, { w: 4, seed: 17, color: INK, k: 0.3 });
    B.dab(g, -168, 0, 8, 9, "#e23b2e", 18); B.stroke(g, [[-168, 4], [-168, 20]], { w: 6, seed: 19, color: "#e23b2e" });
    text(g, "BLOCKED", 50, -12, { size: 92, font: DISPLAY, color: "#ffffff", ink: INK, lw: 6, align: "center" });
    text(g, "by your school", 50, 58, { size: 30, font: HAND, color: "#ffffff", align: "center" });
    g.restore();
  }
}
export const laptopKey = (screen: LaptopScreen, t: number, o: { blockAt?: number } = {}) => {
  const b0 = o.blockAt ?? (screen === "blocked" ? -1e9 : 1e9), bt = t - b0;
  const typ = Math.max(0, Math.floor((t - 8) * 1.6));
  return `${screen}|${Math.min(t, 8) | 0}|${Math.min(typ, words.length)}|${(t | 0) % 6 < 4 ? 1 : 0}|${bt >= 0 ? Math.min(12, bt | 0) : -1}`;
};

export const LOCK = { dw: 390, dh: 844 };
/** phone lock screen (2026, Alpha): brush wallpaper, big time, two notification cards popping in with t */
export function drawLock(g: CanvasRenderingContext2D, t: number, o: { time?: string; n?: number } = {}) {
  const W = LOCK.dw, H = LOCK.dh;
  g.fillStyle = "#ff8a3d"; g.fillRect(0, 0, W, H);
  B.fill(g, B.wobble([[0, 380], [120, 330], [260, 400], [390, 340], [390, 844], [0, 844]], 6, 3, true), "#ff6a2a");
  B.fill(g, B.wobble([[0, 560], [140, 500], [270, 580], [390, 520], [390, 844], [0, 844]], 6, 4, true), "#c84a8a");
  B.fill(g, B.wobble([[0, 720], [160, 680], [390, 740], [390, 844], [0, 844]], 6, 5, true), "#5a3fa8");
  B.dab(g, 300, 250, 46, 46, "#ffd23f", 6);
  B.fill(g, rrect(155, 22, 80, 26, 13, 7, 0.2), "#0a0a0c");
  text(g, o.time ?? "8:07", W / 2, 150, { size: 120, font: DISPLAY, color: "#fff8ee", align: "center" });
  text(g, "Tuesday, March 3", W / 2, 228, { size: 30, font: HAND, color: "#fff8ee", align: "center" });
  const notes: [string, string, string][] = [["squad chat", "47 new messages", "#5ad67a"], ["streak", "ends in 1 hour!!", "#ffcf3a"], ["Mom", "did u eat lunch?", "#3f8ee8"]];
  const n = o.n ?? 3;
  notes.slice(0, n).forEach(([a, b, c], k) => {
    const u = pop(clamp01((t - k * 5) / 6));
    if (u <= 0) return;
    g.save(); g.translate(W / 2, 470 + k * 118); g.scale(u, u);
    B.fill(g, rrect(-176, -50, 352, 100, 22, 20 + k, 0.4), "rgba(255,248,238,0.92)");
    B.fill(g, B.blob(-130, 0, 26, 26, { seed: 30 + k, wob: 0.04 }), c);
    text(g, a, -92, -16, { size: 28, font: DISPLAY, color: "#2a2050", align: "left" });
    text(g, b, -92, 20, { size: 27, font: HAND, color: "#2a3448", align: "left" });
    g.restore();
  });
}
export const lockKey = (t: number, o: { time?: string; n?: number } = {}) => `${o.time ?? ""}|${o.n ?? 3}|${[0, 1, 2].map((k) => Math.round(clamp01((t - k * 5) / 6) * 8)).join(",")}`;

export const WATCH = { dw: 200, dh: 240 };
/** smartwatch face: big time, three brush activity arcs, a heart rate */
export function drawWatch(g: CanvasRenderingContext2D, t: number, o: { time?: string; on?: number } = {}) {
  const W = WATCH.dw, H = WATCH.dh;
  g.fillStyle = "#050507"; g.fillRect(0, 0, W, H);
  if ((o.on ?? 1) <= 0) return;
  text(g, o.time ?? "10:42", W / 2, 64, { size: 66, font: DISPLAY, color: "#fff8ee", align: "center" });
  const cols = ["#ff4a6a", "#9af04a", "#4ad6ff"], cx = 70, cy = 160;
  cols.forEach((c, k) => {
    const r = 46 - k * 14, fr = [0.78, 0.55, 0.9][k];
    B.stroke(g, B.arcPts(cx, cy, r, r, -Math.PI / 2, Math.PI * 1.5, 40), { w: 10, seed: 40 + k, color: B.mix(c, "#000000", 0.7), taper: [0, 0] });
    B.stroke(g, B.arcPts(cx, cy, r, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr, 40), { w: 10, seed: 50 + k, color: c, taper: [0, 0.1] });
  });
  const beat = 1 + 0.15 * Math.max(0, Math.sin(t * 0.9));
  g.save(); g.translate(150, 150); g.scale(beat, beat);
  B.fill(g, B.wobble(B.smooth([[0, 10], [-14, -2], [-12, -12], [-4, -12], [0, -6], [4, -12], [12, -12], [14, -2]], true, 1), 0.4, 60), "#ff4a6a");
  g.restore();
  text(g, "92", 150, 186, { size: 28, font: DISPLAY, color: "#fff8ee", align: "center" });
}
export const watchKey = (t: number, o: { time?: string; on?: number } = {}) => `${o.time ?? ""}|${o.on ?? 1}|${Math.round(Math.max(0, Math.sin(t * 0.9)) * 4)}`;

// ================================================================ the teacher's hand (drop: pinch -> open)
export type HandLook = { skin: string; sleeve: string; cuff?: string; nail?: string };
export const TEACHER_HANDS: Record<string, HandLook> = {
  t68: { skin: "#f0c6a0", sleeve: "#3a3f52", cuff: "#f4f1ea" },
  t85: { skin: "#e2ad86", sleeve: "#b0485a", nail: "#c45a5a" },
  t99: { skin: "#c98e68", sleeve: "#4a6a8a", cuff: "#e8e4dc" },
  t17: { skin: "#f2c8a6", sleeve: "#7a8a5a" },
  t26: { skin: "#d9a07a", sleeve: "#3f5f8a", cuff: "#e8e4dc" },
};
export const HAND_CARD = { w: 300, h: 600, pinch: [150, 520] as [number, number] };
/** a hand coming down from the top holding something by its top edge at HAND_CARD.pinch (state 0 = pinch, 1 = open) */
export const handTex = (h: HandLook, state: 0 | 1) => paintTex(`g04-hand-${h.skin}${h.sleeve}${h.cuff ?? ""}-${state}`, 600, 1200, (g) => {
  g.scale(2, 2);
  g.clearRect(0, 0, 300, 600);
  const sh = B.mix(h.skin, "#7d5a8c", 0.28), px = HAND_CARD.pinch[0], py = HAND_CARD.pinch[1];
  // sleeve from the top
  const sl = B.wobble(B.smooth([[96, -10], [210, -10], [214, 300], [196, 360], [104, 364], [86, 300]], true, 1), 1.4, 3);
  B.fill(g, sl, h.sleeve); B.flatShadow(g, sl, B.mix(h.sleeve, "#2a2040", 0.35), 16, -8); B.outline(g, sl, { w: 6, seed: 4, color: INK, k: 0.4 });
  if (h.cuff) { const cf = B.wobble(B.smooth([[100, 336], [200, 334], [198, 366], [102, 368]], true, 1), 0.8, 5); B.fill(g, cf, h.cuff); B.outline(g, cf, { w: 4, seed: 6, color: INK, k: 0.3 }); }
  // back of the hand / palm
  const open = state === 1;
  const palm = B.wobble(B.smooth([[110, 362], [194, 360], [204, 420], [190, open ? 470 : 482], [158, open ? 476 : 494], [118, open ? 470 : 484], [104, 420]], true, 1), 1.2, 7);
  // fingers behind (index / middle) going down past the pinch line
  const fing: [number, number, number][] = open ? [[176, 470, 0.5], [158, 478, 0.2], [138, 476, -0.1]] : [[170, 490, 0.12], [154, 496, 0.02], [138, 492, -0.08]];
  fing.forEach(([x, y, a], k) => {
    const L = open ? 52 : 40, ex = x + Math.sin(a) * L, ey = y + Math.cos(a) * L;
    B.stroke(g, [[x, y - 30], [ex, ey]], { w: 22, seed: 10 + k, color: INK, taper: [0, 0.05] });
    B.stroke(g, [[x, y - 30], [ex, ey]], { w: 16, seed: 10 + k, color: k === 0 ? h.skin : sh, taper: [0, 0.05] });
  });
  B.fill(g, palm, h.skin); B.flatShadow(g, palm, sh, 12, -10); B.outline(g, palm, { w: 5, seed: 8, color: INK, k: 0.4 });
  // thumb: in front, its tip on the pinch point (open: lifted away to the left)
  const tx = open ? px - 46 : px - 6, ty = open ? py - 26 : py + 4;
  const th = B.wobble(B.smooth([[112, 410], [126, 400], [tx + 10, ty - 14], [tx + 8, ty + 8], [tx - 8, ty + 10], [106, 440]], true, 1), 0.8, 20);
  B.fill(g, th, h.skin); B.flatShadow(g, th, sh, 8, -6); B.outline(g, th, { w: 4.5, seed: 21, color: INK, k: 0.4 });
  const nl = B.blob(tx + 1, ty - 1, 7, 8, { seed: 22, wob: 0.06 }); B.fill(g, nl, h.nail ?? B.mix(h.skin, "#ffffff", 0.35)); B.outline(g, nl, { w: 1.6, seed: 23, color: INK, k: 0.3 });
  B.stroke(g, [[150, 400], [176, 396]], { w: 2.4, seed: 24, color: INK, taper: [0.4, 0.4] });
});

// ================================================================ wheeled sneaker skins
/** upper: u = heel -> toe, v = right base -> top -> left base. Plain white / grey with one accent colour, laces,
 *  eyelets, a dark collar opening at the heel top, a round wheel badge (own symbol) on both sides near the heel. */
export const sneakerUpper = (accent: string) => paintTex(`g04-sneaker-up-${accent}`, 1024, 512, (g) => {
  const W = 1024, H = 512;
  g.fillStyle = "#f4f2ee"; g.fillRect(0, 0, W, H);
  const side = (v0: number, v1: number, s: number) => {
    const y = (v: number) => v0 + (v1 - v0) * v;   // v: 0 base .. 1 top of this side
    // mudguard band along the base, heel counter, toe cap with perforations, two plain diagonal side stripes,
    // an eyelet row along the top edge, stitching
    B.fill(g, B.wobble([[0, y(0)], [W, y(0)], [W, y(0.22)], [0, y(0.18)]], 3, s, true), "#c9ccd2");
    B.fill(g, B.wobble([[0, y(0)], [210, y(0)], [236, y(0.96)], [0, y(0.96)]], 3, s + 1, true), accent);
    B.fill(g, B.wobble([[790, y(0)], [W, y(0)], [W, y(0.92)], [870, y(0.78)], [780, y(0.3)]], 3, s + 2, true), "#dfe2e7");
    for (let k = 0; k < 14; k++) B.dab(g, 840 + (k % 5) * 30, y(0.38 + Math.floor(k / 5) * 0.14), 4.5, 4.5, "#9aa1ab", s + 30 + k);
    for (const [x0, w] of [[330, 46], [420, 46]] as const) B.fill(g, B.wobble([[x0, y(0.2)], [x0 + w, y(0.2)], [x0 + w + 210, y(0.86)], [x0 + 210, y(0.86)]], 2, s + 3 + x0, true), accent);
    B.stroke(g, [[220, y(0.06)], [244, y(0.92)]], { w: 3, seed: s + 4, color: "rgba(40,40,50,0.35)" });
    B.stroke(g, [[786, y(0.06)], [866, y(0.7)]], { w: 3, seed: s + 5, color: "rgba(40,40,50,0.35)" });
    B.stroke(g, [[240, y(0.24)], [1000, y(0.26)]], { w: 3, seed: s + 6, color: "rgba(40,40,50,0.28)" });
    for (let k = 0; k < 6; k++) B.dab(g, 350 + k * 68, y(0.9), 7, 6, "#7a808a", s + 40 + k);
    // heel pull tab
    B.fill(g, B.wobble([[0, y(0.7)], [40, y(0.7)], [40, y(1)], [0, y(1)]], 1, s + 9, true), "#2a2a30");
  };
  // canvas y = (1 - v) * H (flipY): right side v 0..0.5 -> y H..H/2, left side v 1..0.5 -> y 0..H/2
  side(H, H * 0.5, 10);
  side(0, H * 0.5, 20);
  // top strip (v ~ 0.5): tongue + laces + eyelets in the lace zone, dark collar opening at the heel
  B.fill(g, B.wobble([[0, H * 0.34], [300, H * 0.36], [310, H * 0.64], [0, H * 0.66]], 3, 30, true), "#2a2a30");
  B.stroke(g, [[0, H * 0.33], [300, H * 0.35], [310, H * 0.65], [0, H * 0.67]], { w: 10, seed: 31, color: accent });
  B.fill(g, B.wobble([[330, H * 0.4], [740, H * 0.43], [740, H * 0.57], [330, H * 0.6]], 2, 32, true), "#e6e8ec");
  for (let k = 0; k < 6; k++) {
    const x = 350 + k * 68;
    B.dab(g, x, H * 0.38, 8, 8, "#9aa1ab", 40 + k); B.dab(g, x, H * 0.62, 8, 8, "#9aa1ab", 50 + k);
    B.stroke(g, [[x, H * 0.38], [x + 60, H * 0.62]], { w: 11, seed: 60 + k, color: accent });
    B.stroke(g, [[x, H * 0.62], [x + 60, H * 0.38]], { w: 11, seed: 70 + k, color: B.mix(accent, "#ffffff", 0.3) });
  }
});
/** sole: v = perimeter fraction (0 = top-right edge, right wall, bottom, left wall). White walls, dark tread bottom. */
export const sneakerSole = () => paintTex("g04-sneaker-sole", 1024, 256, (g) => {
  g.fillStyle = "#f6f4f0"; g.fillRect(0, 0, 1024, 256);
  B.fill(g, rect(0, 256 * 0.25, 1024, 256 * 0.5), "#3a3d44");
  for (let k = 0; k < 40; k++) { const x = 20 + k * 25; B.stroke(g, [[x, 70], [x + 12, 128], [x, 186]], { w: 5, seed: k, color: "#2a2c31" }); }
  B.stroke(g, [[0, 256 * 0.12], [1024, 256 * 0.12]], { w: 4, seed: 90, color: "#9aa1ab" });
  B.stroke(g, [[0, 256 * 0.88], [1024, 256 * 0.88]], { w: 4, seed: 91, color: "#9aa1ab" });
});
