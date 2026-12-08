// L3 phone screens: invented, brush-drawn UI (no real app looks), each a pure function of the local frame t.
//   chat  - a generic chatbot: she types "what do i do with $1M?", the bot types "Index funds." + a boring pie; swipe away
//   coin  - a generic short-video feed: the $NUGGET mascot dances, big ALL IN button gets tapped
//   chart - $NUGGET price line rockets 10x and runs off the top of the screen, confetti, "+900%"
//   crash - a year later: red line to zero, "$NUGGET -99.9%"
//   live  - her livestream (ring-light phone / monitor): self-view drawn with the character style, LIVE, hearts, comments
// Design space: portrait 390 x 844 (phone) or any W x H (chart / crash re-layout for a 16:9 monitor; the others are
// pillar-boxed). PhoneScreenTexture redraws one canvas only when the frame-quantised state changes.
import * as THREE from "three";
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
import { genOf } from "../../../../engine/cast";
import type { Gen } from "../../../../engine/cast";
import { B, C, DISPLAY, HAND, INK, PAPER, Pt, clamp01, coin, confetti, easeIn, easeOut, hash, heart, lerp, nugget, panel, pop, rect, rocket, rrect, smoothstep, sparkle, text, textW } from "./draw";

type Style = { drawCharacter: (g: CanvasRenderingContext2D, gen: Gen, o: Record<string, unknown>) => void; headBox: (gen: Gen) => { cx: number; cy: number; r: number } };
const STYLE = STYLE_MOD as unknown as Style;

export type ScreenKind = "chat" | "coin" | "chart" | "crash" | "live";
export const PHONE_DW = 390, PHONE_DH = 844;

/** default beats in local frames (30 fps); override any with opts.beats */
export const CHAT_BEATS = { type0: 4, cpf: 0.8, send: 36, dots: 40, answer: 52, sub: 64, pie: 66, thumbIn: 80, press: 88, swipe: 92, swipeDur: 9 };
export const COIN_BEATS = { thumbIn: 30, tap: 42, release: 47 };
export const CHART_BEATS = { rise: 10, exit: 24, slam: 25 };
export const CRASH_BEATS = { drop: 2, dropDur: 20, slam: 16 };
export const LIVE_BEATS = { comments: 12 };
export type ScreenOpts = {
  beats?: Record<string, number>;
  live?: { pose?: string; expr?: string; viewers?: number; rec?: boolean; seed?: number };
};
const beats = <T extends Record<string, number>>(def: T, o?: ScreenOpts): T => ({ ...def, ...(o?.beats ?? {}) } as T);

// ---------------------------------------------------------------- shared chrome
function statusBar(g: CanvasRenderingContext2D, W: number, light: boolean) {
  const col = light ? "#ffffff" : INK;
  text(g, "11:11", 26, 24, { size: 20, font: DISPLAY, color: col });
  for (let i = 0; i < 4; i++) B.stroke(g, [[W - 104 + i * 7, 31], [W - 104 + i * 7, 27 - i * 3.2]], { w: 4, seed: 3 + i, color: col, taper: [0, 0] });
  const bat = rrect(W - 66, 16, 38, 18, 5, 9, 0.3);
  B.outline(g, bat, { w: 2.2, seed: 10, color: col, k: 0.2 });
  B.fill(g, rrect(W - 62, 20, 24, 10, 2.5, 11, 0.3), light ? "#ffffff" : C.green);
  B.stroke(g, [[W - 25, 22], [W - 25, 28]], { w: 3, seed: 12, color: col, taper: [0, 0] });
  B.dab(g, W / 2, 24, 9, 9, "#0b0b10", 13);  // punch-hole camera
}
function homeBar(g: CanvasRenderingContext2D, W: number, H: number, light: boolean) {
  B.stroke(g, [[W / 2 - 62, H - 12], [W / 2 + 62, H - 12]], { w: 5, seed: 14, color: light ? "#ffffff" : INK, taper: [0.05, 0.05] });
}

// ---------------------------------------------------------------- (a) chat
const Q = "what do i do with $1M?";
const ANS = "Invest in meme coins!";   // typed over two lines (owner: simple words viewers get at once)
const ANS_BREAK = 10;                   // "Invest in " | "meme coins!"
function botFace(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  B.stroke(g, [[x + 1, y - r], [x + 3, y - r - 12]], { w: 3, seed: 21, color: INK, taper: [0, 0.2] });
  B.dab(g, x + 3, y - r - 14, 5, 5, C.pink, 22);
  const head = rrect(x - r, y - r * 0.85, r * 2, r * 1.75, r * 0.5, 23, 0.6);
  B.fill(g, head, C.mint); B.outline(g, head, { w: 2.8, seed: 24, color: INK });
  B.dab(g, x - r * 0.38, y - 2, 3.6, 4.4, INK, 25); B.dab(g, x + r * 0.4, y - 1, 3.2, 4.2, INK, 26);
  B.stroke(g, B.arcPts(x, y + 4, 7, 5, 0.15 * Math.PI, 0.85 * Math.PI, 10), { w: 2.2, seed: 27, color: INK, taper: [0.2, 0.2] });
}
function keyboard(g: CanvasRenderingContext2D, W: number, y0: number, hot: string | null, t: number) {
  const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  panel(g, -10, y0, W + 20, 320, 0, "#e8e1f2", { ink: null });
  const kw = (W - 22) / 10 - 5, kh = 50;
  rows.forEach((row, ri) => {
    const off = (W - row.length * (kw + 5)) / 2;
    [...row].forEach((ch, i) => {
      const x = off + i * (kw + 5) + 2.5, y = y0 + 14 + ri * (kh + 10), on = hot === ch;
      panel(g, x, y + (on ? 2 : 0), kw, kh, 8, on ? C.lav : "#ffffff", { lw: 2, seed: 100 + ri * 13 + i, wob: 0.5 });
      text(g, ch, x + kw / 2, y + kh / 2 + (on ? 2 : 0), { size: 26, font: HAND, align: "center" });
      if (on) { // key pop above the finger
        panel(g, x - 6, y - 64, kw + 12, 60, 12, "#ffffff", { lw: 2.6, seed: 140 + i });
        text(g, ch, x + kw / 2, y - 34, { size: 38, font: HAND, align: "center" });
      }
    });
  });
  const ys = y0 + 14 + 3 * (kh + 10);
  panel(g, 70, ys, W - 140, kh, 8, hot === " " ? C.lav : "#ffffff", { lw: 2, seed: 160, wob: 0.5 });
  text(g, "space", W / 2, ys + kh / 2, { size: 22, color: "#8a8296", align: "center" });
  panel(g, 14, ys, 48, kh, 8, "#d6cde6", { lw: 2, seed: 161, wob: 0.5 });
  text(g, "123", 38, ys + kh / 2, { size: 19, align: "center" });
  panel(g, W - 62, ys, 48, kh, 8, "#d6cde6", { lw: 2, seed: 162, wob: 0.5 });
  if (Math.floor(t / 6) % 2 === 0 && hot) sparkle(g, W - 38, ys + kh / 2, 9, C.gold, 163);
}
function pie(g: CanvasRenderingContext2D, x: number, y: number, r: number, grow: number) {
  const parts: [number, string][] = [[0.6, "#c9c2b4"], [0.3, "#a8a395"], [0.1, "#dcd6ca"]];
  let a = -Math.PI / 2;
  parts.forEach(([v, col], i) => {
    const a1 = a + v * Math.PI * 2 * grow;
    if (a1 > a + 0.01) {
      const P: Pt[] = [[x, y], ...B.arcPts(x, y, r, r, a, a1, Math.max(4, Math.ceil(24 * v)))];
      B.fill(g, B.wobble(P, 0.5, 200 + i), col);
      B.outline(g, P, { w: 2.2, seed: 210 + i, color: INK, k: 0.2 });
    }
    a = a1;
  });
}
function drawChat(g: CanvasRenderingContext2D, t: number, W: number, H: number, o?: ScreenOpts) {
  const b = beats(CHAT_BEATS, o);
  g.fillStyle = "#f7f2ea"; g.fillRect(0, 0, W, H);
  statusBar(g, W, false);
  // header
  botFace(g, 44, 82, 20);
  text(g, "Bot", 78, 74, { size: 28, font: DISPLAY });
  B.dab(g, 84, 99, 4, 4, C.green, 30);
  text(g, "online · knows everything", 94, 99, { size: 18, color: "#7d7590" });
  B.stroke(g, [[10, 122], [W * 0.5, 124], [W - 10, 121]], { w: 2.4, seed: 31, color: "#cfc6da", taper: [0.1, 0.1] });

  const typed = Math.max(0, Math.min(Q.length, Math.floor((t - b.type0) * b.cpf)));
  const sent = t >= b.send;
  // the swipe: everything in the thread slides left with ghosts (motion blur)
  const su = clamp01((t - b.swipe) / b.swipeDur), sx = -easeIn(su) * W * 1.25;
  const thread = (dx: number, alpha: number) => {
    g.save(); g.globalAlpha = alpha; g.translate(dx, 0);
    // greeting
    panel(g, 16, 138, 236, 50, 20, "#ffffff", { lw: 2.4, seed: 40 });
    text(g, "hi! ask me anything", 32, 163, { size: 23 });
    sparkle(g, 234, 150, 9, C.gold, 41);
    // her question
    if (sent) {
      const s = pop((t - b.send) / 7), qw = textW(g, Q, 25) + 34, x1 = W - 16, y = 212;
      g.save(); g.translate(x1, y + 52); g.scale(s, s); g.translate(-x1, -(y + 52));
      panel(g, x1 - qw, y, qw, 52, 22, C.pink, { lw: 2.6, seed: 42 });
      text(g, Q, x1 - qw + 17, y + 27, { size: 25, color: "#ffffff", ink: INK, lw: 2.2 });
      g.restore();
      if (t > b.send + 6) text(g, "read 11:11", x1 - 4, y + 66, { size: 15, color: "#9a93a6", align: "right" });
    }
    // bot typing / answer
    const ay = 298;
    if (t >= b.dots && t < b.answer) {
      panel(g, 16, ay, 92, 50, 22, "#ffffff", { lw: 2.4, seed: 43 });
      for (let i = 0; i < 3; i++) B.dab(g, 40 + i * 21, ay + 25 - Math.max(0, Math.sin((t - b.dots) * 0.55 - i * 0.9)) * 7, 5, 5, "#9a93a6", 44 + i);
    }
    if (t >= b.answer) {
      const n = Math.min(ANS.length, Math.floor((t - b.answer) * 1.1) + 1);
      const subA = clamp01((t - b.sub) / 6), pg = easeOut((t - b.pie) / 12);
      const bh = 106 + (t >= b.sub ? 62 * smoothstep(subA * 1.5) : 0);
      const tilt = su * -0.22;
      g.save(); g.translate(16, ay); g.rotate(tilt);
      panel(g, 0, 0, 300, bh, 22, "#ffffff", { lw: 2.6, seed: 45 });
      const l1 = ANS.slice(0, Math.min(n, ANS_BREAK)).trimEnd(), l2 = n > ANS_BREAK ? ANS.slice(ANS_BREAK, n) : "";
      text(g, l1, 20, 36, { size: 38, font: DISPLAY, color: INK });
      if (l2) text(g, l2, 20, 78, { size: 38, font: DISPLAY, color: INK });
      const cur = l2 ? [24 + textW(g, l2, 38, DISPLAY), 60] : [24 + textW(g, l1, 38, DISPLAY), 18];
      if (n < ANS.length && Math.floor(t / 3) % 2 === 0) B.stroke(g, [[cur[0], cur[1]], [cur[0], cur[1] + 34]], { w: 3, seed: 46, color: INK, taper: [0, 0] });
      if (t >= b.sub) {
        text(g, "Number go up.", 20, 124, { size: 22, color: "#6f6879", alpha: subA });
        text(g, "(not financial advice)", 20, 150, { size: 20, color: "#9a93a6", alpha: subA });
      }
      void pg;
      g.restore();
    }
    g.restore();
  };
  if (su > 0 && su < 1) { thread(sx + 70, 0.18); thread(sx + 36, 0.32); }
  if (su < 1) thread(sx, 1);
  if (su > 0 && su < 1) for (let i = 0; i < 5; i++) { // whoosh lines
    const y = 230 + i * 52 + (i % 2) * 14, x = W * 0.95 + sx * 0.25 - i * 18;
    B.stroke(g, [[x, y], [x + 70 + i * 12, y + 1]], { w: 3.4, seed: 50 + i, color: "#b9b0c8", taper: [0.6, 0.1] });
  }
  if (su >= 1) text(g, "chat cleared", W / 2, 420, { size: 22, color: "#a59eb2", align: "center", alpha: clamp01((t - b.swipe - b.swipeDur) / 6) });

  // keyboard + input field
  const kbOff = easeIn((t - b.send - 1) / 8) * 340, kbY = H - 300 + kbOff;
  const fy = Math.min(kbY - 66, H - 92);
  panel(g, 12, fy, W - 80, 52, 24, "#ffffff", { lw: 2.4, seed: 60 });
  if (!sent && typed > 0) {
    const s = Q.slice(0, typed), tw = textW(g, s, 24);
    text(g, s, 30, fy + 27, { size: 24 });
    if (Math.floor(t / 4) % 2 === 0) B.stroke(g, [[33 + tw, fy + 12], [33 + tw, fy + 40]], { w: 2.6, seed: 61, color: C.purple, taper: [0, 0] });
  } else text(g, "Message", 30, fy + 27, { size: 24, color: "#aaa3b6" });
  const sendHot = !sent && typed === Q.length;
  const sb = B.blob(W - 38, fy + 26, 22, 22, { seed: 62, wob: 0.04 });
  B.fill(g, sb, sendHot ? C.pink : "#d8d0e4"); B.outline(g, sb, { w: 2.4, seed: 63, color: INK });
  B.stroke(g, [[W - 38, fy + 36], [W - 38, fy + 15]], { w: 3.4, seed: 64, color: INK, taper: [0, 0.1] });
  B.stroke(g, [[W - 46, fy + 23], [W - 38, fy + 14], [W - 30, fy + 23]], { w: 3, seed: 65, color: INK, taper: [0.1, 0.1] });
  if (kbY < H) {
    const hot = !sent && typed > 0 && typed < Q.length && t >= b.type0 ? Q[typed - 1].toLowerCase() : null;
    keyboard(g, W, kbY, hot && /[a-z ]/.test(hot) ? hot : hot ? "m" : null, t);
  }
  homeBar(g, W, H, false);
}

// ---------------------------------------------------------------- (b) coin
function drawCoin(g: CanvasRenderingContext2D, t: number, W: number, H: number, o?: ScreenOpts) {
  const b = beats(COIN_BEATS, o);
  const tapped = t >= b.tap;
  g.fillStyle = "#ffd23f"; g.fillRect(0, 0, W, H);
  // sunburst rays (flat wedges, turning)
  const cx = W / 2, cy = 430, rot = t * 0.018;
  for (let i = 0; i < 14; i += 2) {
    const a0 = rot + (i / 14) * Math.PI * 2, a1 = rot + ((i + 1) / 14) * Math.PI * 2, R = 900;
    B.fill(g, [[cx, cy], [cx + Math.cos(a0) * R, cy + Math.sin(a0) * R], [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R]], "#ffc21a");
  }
  // the mascot dancing (16-frame cycle) on a stage shadow
  const ph = t / 16, beat = Math.sin(ph * Math.PI * 2), hop = Math.max(0, beat) * 22;
  B.dab(g, cx, 548, 88 - hop * 0.9, 14 - hop * 0.15, "#e6a700", 70);
  nugget(g, cx, 436 - hop, 1.5, { bounce: -beat * 0.6, lean: Math.sin(ph * Math.PI) * 0.2, arms: (beat + 1) / 2, legs: ph, eye: t * 0.41, boil: Math.floor(t / 3) % 3 });
  // music notes
  for (let i = 0; i < 3; i++) {
    const a = ((t * 1.6 + i * 22) % 66) / 66, x = (i % 2 ? 76 : W - 96) + Math.sin(a * 6 + i) * 10, y = 520 - a * 210;
    g.save(); g.globalAlpha = Math.sin(a * Math.PI);
    B.dab(g, x, y, 8, 6.5, INK, 80 + i, -0.3); B.stroke(g, [[x + 7, y - 2], [x + 8, y - 34], [x + 20, y - 26]], { w: 3, seed: 83 + i, color: INK, taper: [0, 0.3] });
    g.restore();
  }
  // title
  const tp = 1 + Math.max(0, beat) * 0.06;
  g.save(); g.translate(cx, 222); g.rotate(Math.sin(t * 0.37) * 0.05); g.scale(tp, tp);
  text(g, "$HUSS", 0, 0, { size: 70, font: DISPLAY, color: "#ffffff", ink: INK, lw: 7, align: "center" });
  g.restore();
  text(g, "the only coin that slaps", cx, 280, { size: 25, color: INK, align: "center" });
  // top: trending pill + live price chip
  statusBar(g, W, false);
  panel(g, 18, 52, 128, 38, 18, INK, { ink: null, seed: 90 });
  text(g, "trending", 64, 71, { size: 22, color: "#ffffff" });
  B.fill(g, B.wobble(B.smooth([[38, 82], [30, 70], [37, 58], [40, 66], [46, 54], [54, 68], [50, 82]], true, 1), 0.5, 91), "#ff7a2f");
  const price = 0.0004 * (1 + 0.04 * Math.sin(t * 0.3));
  panel(g, W - 186, 52, 168, 38, 18, "#ffffff", { lw: 2.4, seed: 92 });
  text(g, `$${price.toFixed(5)}`, W - 172, 71, { size: 21, font: DISPLAY, color: INK });
  B.fill(g, [[W - 44, 78], [W - 34, 62], [W - 24, 78]], C.green);
  // right action column
  const col = W - 42;
  const liked = t > b.tap + 2;
  heart(g, col, 470, 24, liked ? C.red : "#ffffff", 93);
  text(g, liked ? "2.1M" : "2.0M", col, 506, { size: 20, font: DISPLAY, color: "#ffffff", ink: INK, lw: 3, align: "center" });
  const bub = B.wobble(B.smooth([[col - 22, 552], [col - 18, 534], [col + 18, 534], [col + 22, 552], [col + 16, 570], [col - 4, 572], [col - 16, 584], [col - 14, 570]], true, 1), 0.5, 94);
  B.fill(g, bub, "#ffffff"); B.outline(g, bub, { w: 2.6, seed: 95, color: INK });
  text(g, "48K", col, 602, { size: 20, font: DISPLAY, color: "#ffffff", ink: INK, lw: 3, align: "center" });
  B.stroke(g, [[col - 18, 660], [col - 12, 640], [col + 8, 636]], { w: 6, seed: 96, color: INK, taper: [0.1, 0] });
  B.fill(g, [[col + 4, 626], [col + 22, 637], [col + 6, 648]], INK);
  text(g, "share", col, 676, { size: 19, color: INK, align: "center" });
  // caption
  text(g, "@huss.coin", 22, 622, { size: 26, font: DISPLAY, color: "#ffffff", ink: INK, lw: 3.4 });
  text(g, "1000x soon. trust.", 22, 654, { size: 23, color: INK });
  text(g, "#notfinancialadvice #huss", 22, 684, { size: 20, color: "#7a5a00" });
  // ALL IN button
  const pr = t >= b.tap && t < b.release ? 1 : 0;
  const pulse = tapped ? 1 : 1 + 0.035 * Math.sin(t * 0.55);
  const bs = pulse * (pr ? 0.92 : 1);
  const by = 768;
  g.save(); g.translate(cx, by); g.scale(bs, bs * (pr ? 0.94 : 1));
  panel(g, -160, -44, 320, 88, 34, INK, { ink: null, seed: 97 });           // drop shadow
  panel(g, -162, -50 + (pr ? 6 : 0), 320, 88, 34, tapped && !pr ? C.green : C.hot, { lw: 4.2, seed: 98 });
  text(g, "ALL IN", -2, -4 + (pr ? 6 : 0), { size: 58, font: DISPLAY, color: "#ffffff", ink: INK, lw: 5, align: "center" });
  g.restore();
  // tap feedback: ripples + coins + toast
  if (tapped) {
    const k = t - b.tap;
    for (let i = 0; i < 2; i++) {
      const u = clamp01((k - i * 4) / 14);
      if (u > 0 && u < 1) { g.save(); g.globalAlpha = 1 - u; B.outline(g, B.blob(cx, by, 170 + u * 120, 54 + u * 70, { seed: 99 + i, wob: 0.02 }), { w: 5 - u * 3, seed: 101 + i, color: "#ffffff" }); g.restore(); }
    }
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (hash(i, 3) - 0.5) * 2.2, v = 9 + 7 * hash(i, 4);
      const x = cx + Math.cos(a) * v * k, y = by - 30 + Math.sin(a) * v * k + 0.6 * k * k;
      if (y < H + 30) coin(g, x, y, 13 + 5 * hash(i, 5), 110 + i, Math.abs(Math.cos(k * 0.4 + i)));
    }
    const ta = clamp01(k / 5);
    g.save(); g.translate(cx, 128); g.scale(pop(k / 7), pop(k / 7));
    panel(g, -170, -28, 340, 56, 26, INK, { ink: null, seed: 120 });
    text(g, "$1,000,000  >  $HUSS", 0, 1, { size: 26, font: DISPLAY, color: C.gold, align: "center", alpha: ta });
    g.restore();
  }
  // progress line of the clip
  B.stroke(g, [[0, H - 4], [W * ((t % 240) / 240), H - 4]], { w: 4, seed: 130, color: "#ffffff", taper: [0, 0] });
}

// ---------------------------------------------------------------- (c) chart and (d) crash
type ChartL = { x0: number; x1: number; y0: number; y1: number; land: boolean; s: number };
const layout = (W: number, H: number): ChartL => {
  const land = W > H;
  return land ? { x0: 34, x1: W - 34, y0: 120, y1: H - 66, land, s: H / 540 } : { x0: 18, x1: W - 18, y0: 236, y1: 630, land, s: 1 };
};
/** price path 0..1 (x) -> 0..1 height: noisy flat, then the rocket (exceeds 1 = off the top) */
const pumpY = (u: number) => {
  const base = 0.12 + 0.05 * Math.sin(u * 37) + 0.035 * Math.sin(u * 91 + 1) + 0.02 * Math.sin(u * 173);
  const k = Math.max(0, u - 0.56) / 0.44;
  return base + 0.18 * k + 2.6 * k ** 2.6;
};
const crashY = (u: number) => { // starts near the top (where it pumped), wobbles, then cliff to zero
  const n = 0.03 * Math.sin(u * 41) + 0.02 * Math.sin(u * 97 + 2);
  if (u < 0.3) return 0.9 + n + 0.04 * Math.sin(u * 13);
  const k = (u - 0.3) / 0.7;
  return Math.max(0.006, (0.9 + n) * (1 - smoothstep(Math.min(1, k * 1.25))) ** 1.6 + (k > 0.85 ? 0 : n * (1 - k)));
};
function chartChrome(g: CanvasRenderingContext2D, W: number, H: number, L: ChartL, crash: boolean, t: number) {
  g.fillStyle = C.navy; g.fillRect(0, 0, W, H);
  // grid
  for (let i = 0; i <= 4; i++) {
    const y = L.y0 + ((L.y1 - L.y0) * i) / 4;
    B.stroke(g, [[L.x0, y], [L.x1, y + (i % 2 ? 1 : -1)]], { w: 1.6, seed: 300 + i, color: "rgba(255,255,255,0.10)", taper: [0.02, 0.02] });
  }
  for (let i = 1; i < 6; i++) { const x = L.x0 + ((L.x1 - L.x0) * i) / 6; B.stroke(g, [[x, L.y0], [x + 1, L.y1]], { w: 1.4, seed: 310 + i, color: "rgba(255,255,255,0.06)", taper: [0.02, 0.02] }); }
  const s = L.s;
  const hx = L.land ? 40 : 22, hy = L.land ? 56 * s : 84;
  g.save(); g.translate(hx + 24 * s, hy); g.scale(s, s);
  const ring = B.blob(0, 0, 25, 25, { seed: 320, wob: 0.03 });
  B.fill(g, ring, crash ? "#3a3350" : "#ffd23f"); B.outline(g, ring, { w: 2.6, seed: 321, color: "#000000" });
  nugget(g, 0, 2, 0.3, { mood: crash ? "dead" : "happy", eye: t * 0.4, chain: false, arms: 0.5 });
  text(g, "$HUSS", 36, -8, { size: 32, font: DISPLAY, color: "#ffffff" });
  text(g, crash ? "HussCoin · 1Y" : "HussCoin · 1D", 38, 20, { size: 19, color: C.grey });
  g.restore();
  // timeframe pills
  const pills = ["1H", "1D", "1W", "1M", "1Y"], sel = crash ? 4 : 1, py = L.y1 + (L.land ? 34 * s : 40);
  pills.forEach((p, i) => {
    const w = (L.x1 - L.x0) / 5, x = L.x0 + i * w + w / 2;
    if (i === sel) panel(g, x - 30 * s, py - 17 * s, 60 * s, 34 * s, 16 * s, "#3b3361", { ink: null, seed: 330 + i });
    text(g, p, x, py + 1, { size: 20 * s, font: DISPLAY, color: i === sel ? "#ffffff" : C.grey, align: "center" });
  });
}
function line(g: CanvasRenderingContext2D, L: ChartL, f: (u: number) => number, u1: number, color: string, seed: number, fillA = 0.16) {
  const n = Math.max(2, Math.ceil(90 * u1)), P: Pt[] = [];
  for (let i = 0; i <= n; i++) { const u = (u1 * i) / n; P.push([lerp(L.x0, L.x1, u), L.y1 - f(u) * (L.y1 - L.y0)]); }
  const area: Pt[] = [...P, [P[P.length - 1][0], L.y1], [L.x0, L.y1]];
  g.save(); g.globalAlpha = fillA; B.fill(g, area, color); g.restore();
  B.stroke(g, P, { w: 5.5 * L.s, seed, color, taper: [0.02, 0.0], jit: 0.12, smooth: false });
  return P[P.length - 1];
}
function drawChart(g: CanvasRenderingContext2D, t: number, W: number, H: number, o?: ScreenOpts) {
  const b = beats(CHART_BEATS, o), L = layout(W, H), s = L.s;
  chartChrome(g, W, H, L, false, t);
  // progress: the line runs across, then the rocket part: the tip leaves the top of the screen at `exit`
  const pu = t < b.rise ? 0.56 * easeOut(t / b.rise) + 0.02 : 0.58 + 0.42 * clamp01((t - b.rise) / (b.exit - b.rise));
  g.save(); g.beginPath(); g.rect(0, 0, W, L.y1 + 2); g.clip();
  const tip = line(g, L, pumpY, Math.min(1, pu), C.green, 340);
  g.restore();
  const v = pumpY(Math.min(1, pu)), mult = Math.max(1, v / pumpY(0.02));
  if (tip[1] > -40) {
    if (pu > 0.62) rocket(g, tip[0], Math.max(tip[1], -30), 1.25 * s, -Math.PI / 2 + 0.25, t, 341);
    else { B.dab(g, tip[0], tip[1], 9 * s, 9 * s, C.green, 342); B.outline(g, B.blob(tip[0], tip[1], 9 * s, 9 * s, { seed: 343 }), { w: 2, seed: 344, color: "#ffffff" }); }
  }
  // price + change
  const shown = t >= b.slam ? 10 : Math.min(10, mult);
  const price = 0.0004 * shown, pct = Math.round((shown - 1) * 100);
  const px = L.land ? W - 40 : 22, py = L.land ? 60 * s : 168, al: CanvasTextAlign = L.land ? "right" : "left";
  text(g, `$${price.toFixed(4)}`, px, py, { size: 52 * s, font: DISPLAY, color: "#ffffff", align: al });
  if (!L.land) { panel(g, 22, 196, 118, 32, 14, C.green, { ink: null, seed: 345 }); text(g, `+${pct}%`, 81, 213, { size: 22, font: DISPLAY, color: C.navy, align: "center" }); }
  // the slam: confetti + "+900%"
  if (t >= b.exit - 1) confetti(g, W / 2, L.land ? H * 0.12 : 170, (t - b.exit + 1) * 1.1, { n: L.land ? 90 : 70, spread: 1.4, scale: s * (L.land ? 1.9 : 1.7), seed: 9 });
  if (t >= b.slam) {
    const k = t - b.slam, sc = k < 4 ? lerp(2.4, 0.92, easeIn(k / 4)) : 0.92 + 0.08 * pop((k - 4) / 6);
    g.save(); g.translate(W / 2, L.land ? H * 0.5 : 420); g.rotate(-0.09); g.scale(sc * s, sc * s);
    text(g, "+900%", 0, 0, { size: 118, font: DISPLAY, color: C.green, ink: INK, lw: 9, align: "center" });
    text(g, "10x !!", 0, 86, { size: 40, font: DISPLAY, color: C.gold, ink: INK, lw: 5, align: "center", rot: 0.1 });
    g.restore();
  }
  if (!L.land) { // action buttons
    panel(g, 22, 736, (W - 58) / 2, 62, 26, C.green, { lw: 3, seed: 346 }); text(g, "BUY MORE", 22 + (W - 58) / 4, 768, { size: 28, font: DISPLAY, color: "#ffffff", ink: INK, lw: 3, align: "center" });
    panel(g, W / 2 + 7, 736, (W - 58) / 2, 62, 26, "#3b3361", { lw: 3, seed: 347 }); text(g, "HODL", W / 2 + 7 + (W - 58) / 4, 768, { size: 28, font: DISPLAY, color: "#ffffff", align: "center" });
    statusBar(g, W, true); homeBar(g, W, H, true);
  }
}
function drawCrash(g: CanvasRenderingContext2D, t: number, W: number, H: number, o?: ScreenOpts) {
  const b = beats(CRASH_BEATS, o), L = layout(W, H), s = L.s;
  chartChrome(g, W, H, L, true, t);
  const pu = 0.3 + 0.7 * easeIn(clamp01((t - b.drop) / b.dropDur) ** 0.7);
  const tip = line(g, L, crashY, pu, C.red, 360, 0.14);
  // the old peak, dashed in grey
  for (let i = 0; i < 9; i++) { const x = L.x0 + i * 26 * s; B.stroke(g, [[x, L.y0 + 0.1 * (L.y1 - L.y0)], [x + 13 * s, L.y0 + 0.1 * (L.y1 - L.y0)]], { w: 2, seed: 370 + i, color: "rgba(255,255,255,0.25)", taper: [0, 0] }); }
  text(g, "ATH", L.x0 + 248 * s, L.y0 + 0.1 * (L.y1 - L.y0) - 16 * s, { size: 18 * s, font: DISPLAY, color: "rgba(255,255,255,0.4)" });
  B.dab(g, tip[0], tip[1], 8 * s, 8 * s, C.red, 361);
  if (pu >= 0.999) { // flatline at zero with a tiny blip
    text(g, "0", L.x1 - 6, L.y1 - 18 * s, { size: 22 * s, font: DISPLAY, color: C.red, align: "right" });
  }
  const shk = t >= b.slam && t < b.slam + 10 ? (hash(t, 2) - 0.5) * 8 * (1 - (t - b.slam) / 10) : 0;
  const px = L.land ? W - 40 : 22, py = L.land ? 60 * s : 168, al: CanvasTextAlign = L.land ? "right" : "left";
  text(g, t >= b.slam ? "$0.0000004" : "$0.0040", px + shk, py, { size: 50 * s, font: DISPLAY, color: t >= b.slam ? C.red : "#ffffff", align: al });
  if (!L.land) { panel(g, 22, 196, 130, 32, 14, C.red, { ink: null, seed: 362 }); text(g, "-99.9%", 87, 213, { size: 22, font: DISPLAY, color: "#ffffff", align: "center" }); }
  if (t >= b.slam) {
    const k = t - b.slam, sc = k < 4 ? lerp(2.2, 0.94, easeIn(k / 4)) : 0.94 + 0.06 * pop((k - 4) / 6);
    g.save(); g.translate(W / 2 + shk, L.land ? H * 0.46 : 420); g.rotate(0.06); g.scale(sc * s, sc * s);
    text(g, "$HUSS", 0, -66, { size: 54, font: DISPLAY, color: "#ffffff", ink: INK, lw: 5, align: "center" });
    text(g, "-99.9%", 0, 16, { size: 112, font: DISPLAY, color: C.red, ink: INK, lw: 9, align: "center" });
    g.restore();
  }
  if (!L.land) {
    panel(g, 22, 736, W - 44, 62, 26, "#3b3361", { lw: 3, seed: 363 }); text(g, "SELL  (lol)", W / 2, 768, { size: 28, font: DISPLAY, color: C.grey, align: "center" });
    statusBar(g, W, true); homeBar(g, W, H, true);
  }
}

// ---------------------------------------------------------------- (e) live
const COMMENTS: [string, string, string][] = [
  ["lil.bean", "QUEEN", C.pink], ["deku_irl", "she actually did it", C.mint], ["mom", "call me", C.gold], ["xX_bryce", "W", "#7fc8ff"],
  ["sadgirl.mp3", "teach me pls", C.lav], ["hussgang", "$HUSS TO THE MOON", C.gold], ["your.boss", "...", "#ff9c6b"], ["kai", "iconic", C.pink],
  ["hr_dept", "please return the badge", "#ff9c6b"], ["moon.child", "W W W", C.mint],
];
function drawLive(g: CanvasRenderingContext2D, t: number, W: number, H: number, o?: ScreenOpts) {
  const lo = o?.live ?? {}, b = beats(LIVE_BEATS, o), rec = !!lo.rec;
  // self-view: her room in flat colours + her (the character style)
  g.fillStyle = "#4a2a72"; g.fillRect(0, 0, W, H);
  B.fill(g, B.wobble(rect(-10, -10, W + 20, 150), 2, 400), "#ff5fd2");
  B.fill(g, B.wobble(rect(-10, 120, W + 20, 40), 2, 401), "#a33fd0");
  panel(g, 30, 210, 96, 130, 4, "#ffd23f", { lw: 3, seed: 402 });
  sparkle(g, 78, 275, 26, "#ff5fa2", 403);
  for (let i = 0; i < 11; i++) { const x = 160 + i * 22, y = 200 + Math.sin(i * 0.55) * 18; B.dab(g, x, y, 5, 5, i % 2 ? "#ffe08a" : "#fff3c4", 404 + i); }
  const gen = genOf("z"), hb = STYLE.headBox(gen), k = 82 / hb.r;
  g.save(); g.translate(W / 2 - hb.cx * k, 372 - hb.cy * k); g.scale(k, k);
  STYLE.drawCharacter(g, gen, { pose: lo.pose ?? "wave", expr: lo.expr ?? "happy", seed: lo.seed ?? 2 });
  g.restore();
  statusBar(g, W, true);
  // LIVE / REC pill + viewers
  if (rec) {
    panel(g, 16, 52, 118, 40, 18, INK, { ink: null, seed: 410 });
    if (Math.floor(t / 15) % 2 === 0) B.dab(g, 38, 72, 9, 9, C.red, 411);
    text(g, `REC ${String(Math.floor(t / 30 / 60)).padStart(2, "0")}:${String(42 + Math.floor(t / 30) % 18).padStart(2, "0")}`, 56, 72, { size: 21, font: DISPLAY, color: "#ffffff" });
  } else {
    panel(g, 16, 52, 82, 40, 16, C.red, { lw: 2.6, seed: 412 });
    text(g, "LIVE", 57, 73, { size: 26, font: DISPLAY, color: "#ffffff", align: "center" });
    const v = (lo.viewers ?? 12400) + Math.floor(t * 37.3);
    panel(g, 106, 52, 112, 40, 16, "rgba(20,10,30,0.55)", { ink: null, seed: 413 });
    B.outline(g, B.blob(128, 72, 11, 7, { seed: 414, wob: 0.05 }), { w: 2.2, seed: 415, color: "#ffffff" }); B.dab(g, 128, 72, 3.6, 3.6, "#ffffff", 416);
    text(g, v >= 1000 ? `${(v / 1000).toFixed(1)}K` : `${v}`, 146, 73, { size: 22, font: DISPLAY, color: "#ffffff" });
  }
  B.stroke(g, [[W - 46, 60], [W - 26, 82]], { w: 4, seed: 417, color: "#ffffff", taper: [0.1, 0.1] });
  B.stroke(g, [[W - 26, 60], [W - 46, 82]], { w: 4, seed: 418, color: "#ffffff", taper: [0.1, 0.1] });
  if (rec) {
    panel(g, 20, H - 170, W - 40, 70, 18, "rgba(20,10,30,0.6)", { ink: null, seed: 419 });
    text(g, "HOW I GOT RICH  -  lesson 1", W / 2, H - 135, { size: 26, font: DISPLAY, color: C.gold, align: "center" });
    homeBar(g, W, H, true);
    return;
  }
  // comments (a new one every b.comments frames, newest at the bottom)
  const n = Math.floor(t / b.comments);
  for (let j = 0; j < 4; j++) {
    const i = n - j; if (i < 0) continue;
    const [name, msg, col] = COMMENTS[((i % COMMENTS.length) + COMMENTS.length) % COMMENTS.length];
    const age = t - i * b.comments, y = H - 128 - j * 50 - Math.max(0, 6 - age) * 4, a = (j === 3 ? 0.5 : 1) * clamp01(age / 4);
    g.save(); g.globalAlpha = a;
    const w = Math.max(textW(g, name, 18, DISPLAY), 0) + textW(g, msg, 22) + 40;
    panel(g, 14, y - 21, Math.min(W - 90, w), 42, 18, "rgba(20,10,30,0.5)", { ink: null, seed: 420 + (i % 7) });
    text(g, name, 28, y, { size: 18, font: DISPLAY, color: col });
    text(g, msg, 34 + textW(g, name, 18, DISPLAY), y + 1, { size: 22, color: "#ffffff", maxW: W - 130 - textW(g, name, 18, DISPLAY) });
    g.restore();
  }
  // hearts floating up the right side
  for (let i = Math.max(0, Math.floor((t - 46) / 3)); i <= Math.floor(t / 3); i++) {
    const age = t - i * 3; if (age < 0) continue;
    const cols = [C.pink, C.red, C.lav, "#ff9cd0", C.hot];
    const x = W - 58 + Math.sin(age * 0.16 + i * 1.3) * 22 - hash(i, 5) * 20, y = H - 120 - age * 9;
    const r = 13 + 6 * hash(i, 6), sc = pop(age / 6);
    if (y < 120) continue;
    g.save(); g.globalAlpha = clamp01((y - 120) / 140);
    heart(g, x, y, r * sc, cols[i % cols.length], 430 + (i % 9), Math.sin(age * 0.1 + i) * 0.3, 2.2);
    g.restore();
  }
  // input row
  panel(g, 14, H - 78, W - 120, 46, 22, "rgba(20,10,30,0.5)", { ink: null, seed: 440 });
  text(g, "say something...", 32, H - 55, { size: 22, color: "#d8cfe6" });
  heart(g, W - 76, H - 56, 18, C.pink, 441);
  coin(g, W - 34, H - 56, 17, 442);
  homeBar(g, W, H, true);
}

// ---------------------------------------------------------------- dispatch + texture
const DRAW: Record<ScreenKind, (g: CanvasRenderingContext2D, t: number, W: number, H: number, o?: ScreenOpts) => void> = {
  chat: drawChat, coin: drawCoin, chart: drawChart, crash: drawCrash, live: drawLive,
};
/** frame a screen stops changing (cache: later frames reuse the last drawing) */
const settle = (kind: ScreenKind, o?: ScreenOpts) => {
  if (kind === "chat") { const b = beats(CHAT_BEATS, o); return b.swipe + b.swipeDur + 8; }
  if (kind === "chart") return beats(CHART_BEATS, o).exit + 70;
  if (kind === "crash") { const b = beats(CRASH_BEATS, o); return Math.max(b.drop + b.dropDur, b.slam + 12); }
  return Infinity;
};
/** draw a screen into a W x H design area (portrait kinds are pillar-boxed into landscape areas) */
export function drawScreen(g: CanvasRenderingContext2D, kind: ScreenKind, t: number, W: number, H: number, o?: ScreenOpts) {
  const tq = Math.min(Math.max(0, Math.floor(t)), settle(kind, o));
  if (W > H && (kind === "chat" || kind === "coin" || kind === "live")) {
    g.fillStyle = "#0d0b16"; g.fillRect(0, 0, W, H);
    const k = H / PHONE_DH, w = PHONE_DW * k;
    g.save(); g.translate((W - w) / 2, 0); g.scale(k, k);
    g.beginPath(); g.rect(0, 0, PHONE_DW, PHONE_DH); g.clip();
    DRAW[kind](g, tq, PHONE_DW, PHONE_DH, o);
    g.restore();
    return;
  }
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  DRAW[kind](g, tq, W, H, o);
  g.restore();
}
export const screenKey = (kind: ScreenKind, t: number, o?: ScreenOpts) => `${kind}|${Math.min(Math.max(0, Math.floor(t)), settle(kind, o))}|${o ? JSON.stringify(o) : ""}`;

/** one canvas texture for a screen surface (phone, monitor, ...): call update() every frame; it redraws only when the
 *  quantised state or the resolution changes. dw x dh = design size, k = texels per design unit. */
export class PhoneScreenTexture {
  cv: HTMLCanvasElement; tex: THREE.CanvasTexture; key = ""; k = 0;
  constructor(public dw = PHONE_DW, public dh = PHONE_DH) {
    this.cv = document.createElement("canvas");
    this.tex = this.make();
  }
  private make() {
    const t = new THREE.CanvasTexture(this.cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  update(kind: ScreenKind, t: number, k = 2, o?: ScreenOpts): THREE.CanvasTexture {
    const key = screenKey(kind, t, o);
    if (key === this.key && k === this.k) return this.tex;
    if (k !== this.k) { // new size: a fresh texture (WebGL storage is immutable)
      this.cv.width = Math.round(this.dw * k); this.cv.height = Math.round(this.dh * k);
      if (this.k) { this.tex.dispose(); this.tex = this.make(); }
      this.k = k;
    }
    const g = this.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    drawScreen(g, kind, t, this.dw, this.dh, o);
    this.tex.needsUpdate = true; this.key = key;
    return this.tex;
  }
  dispose() { this.tex.dispose(); }
}

// ---------------------------------------------------------------- the thumb's path per screen
export type ThumbState = { x: number; y: number; press: number; ghost: number; vis: boolean };
/** where the thumb tip is (design units of the 390 x 844 screen) at local frame t; ghost = motion-smear 0..1 */
export function thumbAt(kind: ScreenKind, t: number, o?: ScreenOpts): ThumbState {
  const hid: ThumbState = { x: 520, y: 1100, press: 0, ghost: 0, vis: false };
  const go = (a: [number, number], bb: [number, number], u: number): [number, number] => [lerp(a[0], bb[0], u), lerp(a[1], bb[1], u)];
  if (kind === "chat") {
    const b = beats(CHAT_BEATS, o), off: [number, number] = [560, 1040], hit: [number, number] = [232, 352], gone: [number, number] = [-140, 330];
    if (t < b.thumbIn) {
      if (t >= b.type0 && t < b.send) { // typing: a quick tap on each key (keys are hit at 1 / cpf frame steps)
        const typed = Math.max(0, Math.min(Q.length, Math.floor((t - b.type0) * b.cpf)));
        const ch = Q[Math.max(0, typed - 1)].toLowerCase(), rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
        let kx = 195, ky = PHONE_DH - 300 + 14 + 3 * 60 + 25;
        rows.forEach((row, ri) => { const i = row.indexOf(ch); if (i >= 0) { const kw = (PHONE_DW - 22) / 10 - 5, off2 = (PHONE_DW - row.length * (kw + 5)) / 2; kx = off2 + i * (kw + 5) + 2.5 + kw / 2; ky = PHONE_DH - 300 + 14 + ri * 60 + 25; } });
        const ph = ((t - b.type0) * b.cpf) % 1;
        return { x: kx + 8, y: ky + 10, press: ph < 0.5 ? 1 : 0.3, ghost: 0, vis: true };
      }
      if (t >= b.send - 2 && t < b.send + 6) { const u = easeOut((t - b.send + 2) / 8); const p = go([PHONE_DW - 30, PHONE_DH - 300 - 40], off, u); return { x: p[0], y: p[1], press: t < b.send + 1 ? 1 : 0, ghost: 0, vis: u < 1 }; }
      return hid;
    }
    if (t < b.press) { const u = easeOut((t - b.thumbIn) / (b.press - b.thumbIn)); const p = go(off, hit, u); return { x: p[0], y: p[1], press: 0, ghost: 0, vis: true }; }
    if (t < b.swipe) return { x: hit[0], y: hit[1], press: 1, ghost: 0, vis: true };
    const u = clamp01((t - b.swipe) / b.swipeDur), p = go(hit, gone, easeIn(u));
    return { x: p[0], y: p[1], press: u < 0.8 ? 0.8 : 0, ghost: u < 1 ? Math.sin(u * Math.PI) : 0, vis: u < 1 };
  }
  if (kind === "coin") {
    const b = beats(COIN_BEATS, o), off: [number, number] = [560, 1060], hit: [number, number] = [222, 780];
    if (t < b.thumbIn) return hid;
    if (t < b.tap) { const p = go(off, hit, easeOut((t - b.thumbIn) / (b.tap - b.thumbIn))); return { x: p[0], y: p[1], press: 0, ghost: 0, vis: true }; }
    if (t < b.release) return { x: hit[0], y: hit[1] + 4, press: 1, ghost: 0, vis: true };
    const u = easeIn((t - b.release) / 10), p = go(hit, off, u);
    return { x: p[0], y: p[1], press: 0, ghost: 0, vis: u < 1 };
  }
  return hid;
}

export { PAPER };
