// Video 08 (agent D): OUR OWN 2017 DM app on the Gen Z boy's phone (a dark navy messenger with teal bubbles, round avatars,
// a chunky send arrow: no Instagram / Snapchat look, no logo), brush-drawn. 360 x 640 design units (the video 03 2017
// phone). The thread with "mia.s": the keyboard + "hey" typed letter by letter -> Send -> his teal bubble -> "Delivered"
// -> "Seen" with her tiny avatar -> (days later) typing dots -> her grey bubble "lol". Pure function of (frame, beats).
import { B, DISPLAY, HAND, INK, clamp01, easeOut, hash, panel, pop, rect, rrect, text, textW } from "../../../gen03/locations/screens/common";
import type { Pt } from "../../../gen03/locations/screens/common";

export const DW = 360, DH = 640;
export type DmBeats = { k0: number; k1: number; send: number; deliver: number; seen: number; days: number; dots: number; reply: number; word?: string };
const BG = "#141a30", BAR = "#1d2542", TEAL = "#1fc2a4", GREYB = "#3a4266";

/** letters typed at frame f ("hey": one key press at k0, mid, k1) */
export const dmTyped = (f: number, b: DmBeats) => {
  const w = b.word ?? "hey";
  if (f < b.k0) return 0;
  return Math.min(w.length, 1 + Math.floor(((f - b.k0) / Math.max(1, b.k1 - b.k0)) * (w.length - 1) + 0.999));
};
export const dmKey = (f: number, b: DmBeats) =>
  `${dmTyped(f, b)}|${f >= b.send ? Math.min(12, f - b.send) : -1}|${f >= b.deliver}|${f >= b.seen ? Math.min(8, f - b.seen) : -1}|${f >= b.days}|${f >= b.dots && f < b.reply ? Math.floor(f / 4) % 3 : -1}|${f >= b.reply ? Math.min(10, f - b.reply) : -1}|${f >= b.k0 && f < b.k1 + 6 ? Math.floor(f - b.k0) : -9}`;

function avatar(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed = 1) {
  const face = B.blob(x, y, r, r, { seed, wob: 0.03 });
  B.fill(g, face, "#e3a47c");
  const hair: Pt[] = B.arcPts(x, y - r * 0.05, r * 1.02, r * 1.0, Math.PI * 1.02, Math.PI * 1.98, 24);
  B.fill(g, [...hair, [x + r * 0.9, y - r * 0.25], [x, y - r * 0.5], [x - r * 0.9, y - r * 0.25]], "#4a2c1e");
  B.dab(g, x - r * 0.33, y + r * 0.1, r * 0.09, r * 0.12, INK, seed + 1);
  B.dab(g, x + r * 0.33, y + r * 0.1, r * 0.09, r * 0.12, INK, seed + 2);
  B.stroke(g, [[x - r * 0.2, y + r * 0.5], [x, y + r * 0.58], [x + r * 0.2, y + r * 0.5]], { w: Math.max(1.2, r * 0.07), seed: seed + 3, color: INK, taper: [0.2, 0.2] });
  B.outline(g, face, { w: Math.max(1.4, r * 0.08), seed: seed + 4, color: INK, k: 0.3 });
}
function status(g: CanvasRenderingContext2D) {
  text(g, "10:42", DW / 2, 14, { size: 17, font: DISPLAY, color: "#cfd6f4", align: "center" });
  for (let i = 0; i < 4; i++) B.stroke(g, [[12 + i * 5.4, 18], [12 + i * 5.4, 18 - (4 + i * 2.7)]], { w: 3.2, seed: 3 + i, color: "#cfd6f4", taper: [0, 0.1] });
  text(g, "21%", DW - 14, 14, { size: 15, color: "#cfd6f4", align: "right" });
}

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
function keyboard(g: CanvasRenderingContext2D, f: number, b: DmBeats, y0: number) {
  const w = b.word ?? "hey", n = dmTyped(f, b);
  const pressed = n > 0 && (f - (b.k0 + ((n - 1) / Math.max(1, w.length - 1)) * (b.k1 - b.k0))) < 3 ? w[n - 1] : "";
  B.fill(g, rect(0, y0, DW, DH - y0), "#222b4d");
  ROWS.forEach((row, r) => {
    const kw = 32, gap = 3.6, tot = row.length * (kw + gap), x0 = (DW - tot) / 2 + gap / 2 + (r === 2 ? 14 : 0);
    [...row].forEach((c, i) => {
      const on = c === pressed, x = x0 + i * (kw + gap), y = y0 + 10 + r * 52;
      panel(g, x, y, kw, 44, 7, on ? "#ffffff" : "#4a5580", { ink: null, seed: r * 20 + i, wob: 0.2 });
      text(g, c, x + kw / 2, y + 23, { size: 28, color: on ? INK : "#ffffff", align: "center" });
    });
  });
  panel(g, 70, y0 + 10 + 3 * 52, 220, 40, 7, "#4a5580", { ink: null, seed: 90, wob: 0.2 });
}

export function drawDm(g: CanvasRenderingContext2D, f: number, b: DmBeats) {
  const word = b.word ?? "hey", n = dmTyped(f, b), sent = f >= b.send;
  g.fillStyle = BG; g.fillRect(0, 0, DW, DH);
  // ---- header
  B.fill(g, rect(-4, -4, DW + 8, 100), BAR);
  status(g);
  B.stroke(g, [[26, 56], [14, 68], [26, 80]], { w: 4, seed: 71, color: "#ffffff", taper: [0.1, 0.1] });
  avatar(g, 66, 68, 22, 5);
  text(g, "mia.s", 100, 60, { size: 30, color: "#ffffff" });
  text(g, f >= b.days ? "Active 3d ago" : "Active now", 100, 84, { size: 19, color: f >= b.days ? "#8a93b8" : "#3be0b8" });
  // ---- thread
  const kb = !sent || f < b.send + 8;
  const slide = sent ? easeOut((f - b.send - 2) / 8) : 0;           // the keyboard drops away after Send
  if (!sent || slide < 1) keyboard(g, f, b, 404 + slide * 240);
  if (!sent) {
    text(g, "mia.s", DW / 2, 190, { size: 26, color: "#8a93b8", align: "center" });
    text(g, "say hi", DW / 2, 222, { size: 22, color: "#5a6488", align: "center" });
    // input bar + typed text
    panel(g, 14, 338, 270, 52, 26, "#2a3358", { ink: null, seed: 80, wob: 0.2 });
    text(g, word.slice(0, n), 34, 365, { size: 36, color: "#ffffff" });
    if (Math.floor(f / 8) % 2 === 0) B.stroke(g, [[36 + textW(g, word.slice(0, n), 36), 346], [36 + textW(g, word.slice(0, n), 36), 384]], { w: 3, seed: 81, color: TEAL, taper: [0, 0] });
    B.fill(g, B.blob(322, 364, 25, 25, { seed: 82, wob: 0.02 }), n >= word.length ? TEAL : "#3a4570");
    B.fill(g, [[311, 372], [311, 356], [335, 364]], "#ffffff");
  } else {
    const barY = 404 + slide * 240 - 64;
    panel(g, 14, Math.min(560, barY), 270, 48, 24, "#2a3358", { ink: null, seed: 80, wob: 0.2 });
    text(g, "message...", 34, Math.min(560, barY) + 25, { size: 24, color: "#5a6488" });
    B.fill(g, B.blob(322, Math.min(560, barY) + 24, 22, 22, { seed: 82, wob: 0.02 }), "#3a4570");
    // ---- his bubble
    const u = pop(clamp01((f - b.send) / 7), 1.7), w = textW(g, word, 46) + 46;
    g.save(); g.translate(DW - 22, 140); g.scale(0.6 + 0.4 * u, 0.6 + 0.4 * u); g.globalAlpha = clamp01(u * 3);
    panel(g, -w, -34, w, 68, 32, TEAL, { ink: null, seed: 83, wob: 0.4 });
    text(g, word, -w / 2, 2, { size: 46, color: "#06201a", align: "center" });
    g.restore();
    // ---- status under it
    const st = f >= b.seen ? (f >= b.days ? "Seen 3d ago" : "Seen") : f >= b.deliver ? "Delivered" : "Sent";
    const sy = 198;
    if (f >= b.seen) {
      const su = pop(clamp01((f - b.seen) / 6), 2);
      avatar(g, DW - 148 - (f >= b.days ? 38 : 0), sy - 2, 14 * Math.min(1, su), 9);
      text(g, st, DW - 24, sy, { size: f >= b.days ? 24 : 32, color: "#ffffff", align: "right", alpha: clamp01(su * 2) });
    } else text(g, st, DW - 24, sy, { size: 24, color: "#8a93b8", align: "right" });
    // ---- her reply
    if (f >= b.dots && f < b.reply) {
      panel(g, 22, 222, 92, 52, 26, GREYB, { ink: null, seed: 84, wob: 0.3 });
      const ph = Math.floor(f / 4) % 3;
      for (let i = 0; i < 3; i++) B.fill(g, B.blob(48 + i * 20, 248 - (i === ph ? 5 : 0), 6, 6, { seed: 85 + i, wob: 0.02 }), "#ffffff");
    }
    if (f >= b.reply) {
      const ru = pop(clamp01((f - b.reply) / 8), 1.8), rw = textW(g, "lol", 112) + 60;
      g.save(); g.translate(22, 218); g.scale(0.55 + 0.45 * ru, 0.55 + 0.45 * ru); g.globalAlpha = clamp01(ru * 3);
      panel(g, 0, 0, rw, 136, 62, GREYB, { ink: null, seed: 86, wob: 0.4 });
      text(g, "lol", rw / 2, 72, { size: 112, color: "#ffffff", align: "center" });
      g.restore();
      avatar(g, 36, 218 + 154, 12, 12);
    }
  }
  void kb; void hash; void rrect; void HAND;
}
