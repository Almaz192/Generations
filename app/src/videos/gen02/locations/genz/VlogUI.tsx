// Video 02, Gen Z world: the short-video app frame over the vlog (DOM canvas on top of the 3D shot, 1080 x 1920).
// Our own invented UI (no real app look): clip progress segments, "friends / for u" tabs, the creator's title text
// "A DAY IN THE LIFE / OF THE PRESIDENT", die-cut stickers "5AM" / "matcha" / "signing stuff" popping on the beats,
// a right action column (her avatar, a likes counter that keeps climbing, comments, share, a spinning sound disc),
// floating hearts, a comment ticker, the handle @whitehouse.gz with caption and hashtags, and the scrubber.
//   <VlogUI t beats? likesFrom? likesTo? />   t = local frame of the vlog (same clock and beats as <VlogSet>)
//   drawVlogUI(g, t, beats, opts)             the same drawing on any 1080 x 1920 canvas
// Everything is brush-drawn (characters/brush.js) with the channel fonts.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
import { genOf } from "../../../../engine/cast";
import type { Gen } from "../../../../engine/cast";
import { useFonts } from "../../../../engine/fonts";
import { B, C, DISPLAY, HAND, INK, clamp01, easeIn, hash, heart, panel, pop, text, textW } from "../../../gen01/locations/genz/draw";
import { GZ, badge, fmtShort, sticker, StickerIcon } from "./draw2";
import { VlogBeats, vlogBeats } from "./VlogSet";

type Style = { drawCharacter: (g: CanvasRenderingContext2D, gen: Gen, o: Record<string, unknown>) => void; headBox: (gen: Gen) => { cx: number; cy: number; r: number } };
const STYLE = STYLE_MOD as unknown as Style;

export const VLOG_TITLE: [string, string] = ["A DAY IN THE LIFE", "OF THE PRESIDENT"];
export type VlogSticker = { at: keyof VlogBeats; label: string; color: string; icon: StickerIcon; x: number; y: number; rot: number };
/** the three stickers: beat, text, look and where they sit on the 1080 x 1920 frame */
export const VLOG_STICKERS: VlogSticker[] = [
  { at: "am5", label: "5AM", color: GZ.gold, icon: "clock", x: 300, y: 1265, rot: -0.12 },
  { at: "matcha", label: "matcha", color: GZ.mint, icon: "cup", x: 330, y: 1240, rot: 0.08 },
  { at: "sign", label: "signing stuff", color: "#ff8cc6", icon: "pen", x: 430, y: 1255, rot: -0.06 },
];
const COMMENTS: [string, string, string][] = [
  ["lil.bean", "5AM?? respect", C.pink], ["deku_irl", "president core", C.mint], ["matchagirl", "the matcha >>>", GZ.matcha], ["xX_bryce", "she ate", "#7fc8ff"],
  ["mom", "proud of u sweetie", C.gold], ["kai", "slay, madam president", C.lav], ["moon.child", "sign my permission slip", "#ff9c6b"], ["hr_dept", "who let her cook", C.pink],
];
export type VlogUIOpts = { likesFrom?: number; likesTo?: number; title?: [string, string]; stickers?: VlogSticker[]; showTitle?: boolean };

// ---------------------------------------------------------------- pieces
let avatarCv: HTMLCanvasElement | null = null;
/** her face in a pink ring (drawn once with the character style, 2x) */
function avatar(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  if (!avatarCv) {
    const S = 2, R = 64;
    avatarCv = document.createElement("canvas"); avatarCv.width = avatarCv.height = R * 2 * S;
    const a = avatarCv.getContext("2d")!;
    a.scale(S, S);
    const disc = B.blob(R, R, R - 6, R - 6.5, { seed: 3, wob: 0.02 });
    B.fill(a, disc, "#ffd6ea");
    B.clip(a, disc, () => {
      const gen = genOf("z"), hb = STYLE.headBox(gen), k = (R * 0.78) / hb.r;
      a.save(); a.translate(R - hb.cx * k, R + 10 - hb.cy * k); a.scale(k, k);
      STYLE.drawCharacter(a, gen, { pose: "default", expr: "happy", seed: 4 });
      a.restore();
    });
    B.outline(a, disc, { w: 7, seed: 5, color: GZ.pink, k: 0.2 });
  }
  g.drawImage(avatarCv, cx - r, cy - r, r * 2, r * 2);
}
function bubble(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const P = B.wobble(B.smooth([[x - r, y + r * 0.1], [x - r * 0.85, y - r * 0.8], [x + r * 0.85, y - r * 0.8], [x + r, y + r * 0.1], [x + r * 0.6, y + r * 0.72], [x - r * 0.05, y + r * 0.74], [x - r * 0.7, y + r * 1.2], [x - r * 0.58, y + r * 0.62]], true, 1), r * 0.02, seed);
  B.fill(g, P, "#ffffff"); B.outline(g, P, { w: r * 0.11, seed: seed + 1, color: INK, k: 0.3 });
  for (let i = 0; i < 3; i++) B.dab(g, x - r * 0.4 + i * r * 0.4, y - r * 0.05, r * 0.09, r * 0.09, INK, seed + 2 + i);
}
function shareArrow(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const P = B.wobble([[x - r, y + r * 0.7], [x - r * 0.75, y - r * 0.15], [x + r * 0.15, y - r * 0.35], [x + r * 0.15, y - r * 0.85], [x + r, y - r * 0.05], [x + r * 0.15, y + r * 0.75], [x + r * 0.15, y + r * 0.25], [x - r * 0.45, y + r * 0.2]], r * 0.02, seed);
  B.fill(g, P, "#ffffff"); B.outline(g, P, { w: r * 0.11, seed: seed + 1, color: INK, k: 0.3 });
}
function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  g.save(); g.translate(x, y); g.rotate(t * 0.12);
  const D = B.blob(0, 0, r, r, { seed: 30, wob: 0.03 });
  B.fill(g, D, "#2a2433"); B.outline(g, D, { w: r * 0.1, seed: 31, color: INK });
  for (let i = 0; i < 2; i++) B.stroke(g, B.arcPts(0, 0, r * (0.55 + i * 0.2), r * (0.55 + i * 0.2), 0.3, 1.6, 12), { w: 2.5, seed: 32 + i, color: "#5a5068", taper: [0.2, 0.2] });
  B.dab(g, 0, 0, r * 0.36, r * 0.36, GZ.pink, 34);
  B.dab(g, 0, 0, r * 0.08, r * 0.08, INK, 35);
  g.restore();
  for (let i = 0; i < 2; i++) { // notes drifting off the disc
    const a = ((t * 1.4 + i * 30) % 60) / 60, nx = x - 20 - a * 70, ny = y - 30 - a * 90;
    g.save(); g.globalAlpha = Math.sin(a * Math.PI);
    B.dab(g, nx, ny, 9, 7, "#ffffff", 40 + i, -0.3);
    B.stroke(g, [[nx + 8, ny - 2], [nx + 9, ny - 34], [nx + 22, ny - 26]], { w: 4, seed: 42 + i, color: "#ffffff", taper: [0, 0.3] });
    g.restore();
  }
}
function noteIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  B.dab(g, x, y + s * 0.5, s * 0.36, s * 0.28, "#ffffff", 50, -0.3);
  B.stroke(g, [[x + s * 0.3, y + s * 0.45], [x + s * 0.32, y - s * 0.55], [x + s * 0.8, y - s * 0.3]], { w: s * 0.16, seed: 51, color: "#ffffff", taper: [0, 0.3] });
}

// ---------------------------------------------------------------- the whole frame
export function drawVlogUI(g: CanvasRenderingContext2D, t: number, beats?: Partial<VlogBeats>, o: VlogUIOpts = {}) {
  const b = vlogBeats(beats), W = 1080, H = 1920;
  const { likesFrom = 1_180_000, likesTo = 3_400_000, title = VLOG_TITLE, stickers = VLOG_STICKERS, showTitle = true } = o;
  const prog = clamp01(t / Math.max(1, b.end));
  // clip progress segments (one per sticker clip)
  const segs = [[b.am5, b.matcha], [b.matcha, b.sign], [b.sign, b.end]], sx0 = 34, sw = (W - 68 - 20) / 3;
  segs.forEach(([a, e], i) => {
    const x = sx0 + i * (sw + 10), u = clamp01((t - a) / Math.max(1, e - a));
    B.stroke(g, [[x, 40], [x + sw, 41]], { w: 7, seed: 60 + i, color: "rgba(255,255,255,0.38)", taper: [0.04, 0.04], jit: 0.05 });
    if (u > 0) B.stroke(g, [[x, 40], [x + sw * u, 41]], { w: 7, seed: 63 + i, color: "#ffffff", taper: [0.04, 0.04], jit: 0.05 });
  });
  // tabs + search
  text(g, "friends", W / 2 - 110, 112, { size: 40, font: DISPLAY, color: "rgba(255,255,255,0.62)", ink: "rgba(30,15,40,0.5)", lw: 3, align: "center" });
  text(g, "for u", W / 2 + 100, 112, { size: 44, font: DISPLAY, color: "#ffffff", ink: INK, lw: 4, align: "center" });
  B.stroke(g, [[W / 2 + 62, 146], [W / 2 + 138, 144]], { w: 7, seed: 66, color: "#ffffff", taper: [0.15, 0.15] });
  B.outline(g, B.blob(W - 70, 104, 20, 20, { seed: 67, wob: 0.05 }), { w: 6, seed: 68, color: "#ffffff" });
  B.stroke(g, [[W - 56, 118], [W - 40, 134]], { w: 7, seed: 69, color: "#ffffff", taper: [0, 0.2] });
  // the creator's title text (pops in at beats.title, then breathes a little)
  if (showTitle && t >= b.title) {
    const s = pop((t - b.title) / 8) * (1 + 0.012 * Math.sin(t * 0.21));
    g.save(); g.translate(W / 2, 300); g.rotate(-0.035); g.scale(s, s);
    const fs1 = Math.min(96, 96 * 960 / Math.max(1, textW(g, title[0], 96, DISPLAY))), fs2 = Math.min(96, 96 * 960 / Math.max(1, textW(g, title[1], 96, DISPLAY)));
    text(g, title[0], 0, 0, { size: fs1, font: DISPLAY, color: "#ffffff", ink: INK, lw: fs1 * 0.1, align: "center" });
    text(g, title[1], 0, fs1 * 1.06, { size: fs2, font: DISPLAY, color: GZ.gold, ink: INK, lw: fs2 * 0.1, align: "center" });
    g.restore();
  }
  // stickers: each pops on its beat and leaves when the next one comes
  stickers.forEach((st, i) => {
    const at = b[st.at], next = i + 1 < stickers.length ? b[stickers[i + 1].at] : Infinity;
    if (t < at || t >= next + 4) return;
    let s = pop((t - at) / 7, 2.8);
    if (t >= next) s *= 1 - easeIn((t - next + 1) / 4);
    if (s <= 0.01) return;
    g.save(); g.translate(st.x, st.y); g.scale(s, s);
    sticker(g, 0, 0, st.label, { size: 112, color: st.color, icon: st.icon, rot: st.rot + Math.sin(t * 0.15 + i) * 0.015, seed: 80 + i * 10 });
    g.restore();
  });
  // right action column
  const cx = W - 92, likes = likesFrom * Math.pow(likesTo / likesFrom, prog);
  avatar(g, cx, 880, 62);
  const pl = B.blob(cx, 944, 21, 21, { seed: 70, wob: 0.05 });
  B.fill(g, pl, GZ.hot); B.outline(g, pl, { w: 3.5, seed: 71, color: INK });
  B.stroke(g, [[cx - 9, 944], [cx + 9, 944]], { w: 5, seed: 72, color: "#ffffff", taper: [0, 0] }); B.stroke(g, [[cx, 935], [cx, 953]], { w: 5, seed: 73, color: "#ffffff", taper: [0, 0] });
  const beat = 1 + 0.08 * Math.max(0, Math.sin(t * 0.5));
  heart(g, cx, 1062, 48 * beat, GZ.red, 74, 0, 6);
  text(g, fmtShort(likes), cx, 1132, { size: 36, font: DISPLAY, color: "#ffffff", ink: INK, lw: 4, align: "center" });
  bubble(g, cx, 1228, 46, 75);
  text(g, fmtShort(48_200 + prog * 61_000), cx, 1300, { size: 34, font: DISPLAY, color: "#ffffff", ink: INK, lw: 4, align: "center" });
  shareArrow(g, cx, 1392, 44, 76);
  text(g, "share", cx, 1458, { size: 32, font: HAND, color: "#ffffff", ink: INK, lw: 3, align: "center" });
  disc(g, cx, 1592, 50, t);
  // hearts floating up from the like button
  for (let i = Math.max(0, Math.floor((t - 56) / 6)); i <= Math.floor(t / 6); i++) {
    const age = t - i * 6; if (age < 0) continue;
    const x = cx - 78 + Math.sin(age * 0.17 + i * 1.3) * 20 - hash(i, 5) * 36 - age * 2.4, y = 1030 - age * 10;
    if (y < 520) continue;
    g.save(); g.globalAlpha = clamp01((y - 520) / 220) * clamp01(age / 3);
    heart(g, x, y, (22 + 12 * hash(i, 6)) * pop(age / 6), [GZ.pink, GZ.red, GZ.lav, "#ff9cd0", GZ.hot][i % 5], 90 + (i % 9), Math.sin(age * 0.1 + i) * 0.3, 3.4);
    g.restore();
  }
  // comment ticker (newest at the bottom, two visible)
  const every = 16, n = Math.floor((t + 6) / every);
  for (let j = 0; j < 2; j++) {
    const i = n - j; if (i < 0) continue;
    const [name, msg, col] = COMMENTS[i % COMMENTS.length];
    const age = t + 6 - i * every, y = 1500 - j * 82 - Math.max(0, 6 - age) * 6, a = (j ? 0.75 : 1) * clamp01(age / 4);
    g.save(); g.globalAlpha = a;
    const w = textW(g, name, 28, DISPLAY) + textW(g, msg, 36) + 112;
    panel(g, 36, y - 34, Math.min(W - 230, w), 68, 30, "rgba(28,14,44,0.55)", { ink: null, seed: 100 + (i % 7) });
    B.dab(g, 72, y, 19, 19, col, 110 + (i % 5)); B.outline(g, B.blob(72, y, 19, 19, { seed: 115 + (i % 5), wob: 0.05 }), { w: 3, seed: 120, color: INK });
    text(g, name, 102, y - 1, { size: 28, font: DISPLAY, color: col, ink: INK, lw: 2.5 });
    text(g, msg, 114 + textW(g, name, 28, DISPLAY), y + 1, { size: 36, color: "#ffffff", ink: INK, lw: 2.5 });
    g.restore();
  }
  // handle, caption, hashtags, sound
  text(g, GZ.handle, 40, 1620, { size: 50, font: DISPLAY, color: "#ffffff", ink: INK, lw: 5 });
  badge(g, 58 + textW(g, GZ.handle, 50, DISPLAY), 1616, 17, 130);
  text(g, "day 1 as president. no gatekeeping", 40, 1686, { size: 44, color: "#ffffff", ink: INK, lw: 4 });
  text(g, "#dayinthelife  #president  #matcha", 40, 1740, { size: 40, color: "#ffd6ea", ink: INK, lw: 4 });
  noteIcon(g, 48, 1796, 34);
  text(g, "original sound  -  whitehouse.gz", 92, 1800, { size: 36, color: "#ffffff", ink: INK, lw: 3.5 });
  // scrubber
  B.stroke(g, [[0, H - 22], [W, H - 21]], { w: 5, seed: 140, color: "rgba(255,255,255,0.35)", taper: [0, 0] });
  B.stroke(g, [[0, H - 22], [W * prog, H - 21]], { w: 5, seed: 141, color: "#ffffff", taper: [0, 0] });
  B.dab(g, W * prog, H - 22, 9, 9, "#ffffff", 142);
}

// ---------------------------------------------------------------- DOM host
export type VlogUIProps = VlogUIOpts & { t: number; beats?: Partial<VlogBeats> };
/** the app frame as a DOM layer (put it in a shot's `overlay`); redrawn every frame */
export const VlogUI: React.FC<VlogUIProps> = ({ t, beats, ...o }) => {
  const ready = useFonts();
  const ref = useRef<HTMLCanvasElement>(null);
  const dpr = typeof window !== "undefined" ? Math.max(1, window.devicePixelRatio || 1) : 1;
  const key = JSON.stringify([t, beats ?? null, o]);
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv || !ready) return;
    const g = cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawVlogUI(g, t, beats, o);
  }, [key, ready, dpr]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <canvas ref={ref} width={1080 * dpr} height={1920 * dpr} style={{ width: 1080, height: 1920 }} />
    </AbsoluteFill>
  );
};
