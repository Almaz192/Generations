// Video 08 (agent D): OUR OWN 2002 chat app on the family CRT ("Chirp!": a little yellow chick in a speech bubble as the
// buddy icon, NOT the real running man, no logo, no brand), brush-drawn in the channel style. 640 x 480 design units.
//   a teal desktop with hills, two desktop icons and a taskbar; the chat window with the title bar, the log of the
//   earlier chat, the input box ("do u wanna go out sometime?" typed letter by letter), a yellow Send button;
//   after Send the line sits in the log with "sending..."; at `dead` a "Connection lost" dialog pops up and the line
//   turns red ("not sent"). A pure function of (frame, beats): the caller makes the cache key with chatKey().
import { B, DISPLAY, HAND, INK, clamp01, easeOut, hash, panel, pop, rect, rrect, text, textW } from "../../../gen03/locations/screens/common";
import type { Pt } from "../../../gen03/locations/screens/common";

export const CW = 640, CH = 480;
export const MSG = "do u wanna go out sometime?";
export type ChatBeats = { type0: number; type1: number; send: number; dead: number; msg?: string };
const BLUE = "#1f4fa8", BLUE2 = "#3d7ae0", GREY = "#d4d0c4", YEL = "#ffd42e";

/** how many letters are typed at frame f (even, with a tiny wobble) */
export const typed = (f: number, b: ChatBeats) => {
  const n = (b.msg ?? MSG).length, u = clamp01((f - b.type0) / Math.max(1, b.type1 - b.type0));
  return f < b.type0 ? 0 : Math.min(n, Math.floor(u * n + 0.999 * (u > 0 ? 1 : 0)));
};
export const chatKey = (f: number, b: ChatBeats) =>
  `${typed(f, b)}|${f >= b.send}|${f >= b.dead}|${f >= b.send && f < b.dead ? Math.floor((f - b.send) / 5) % 4 : 0}|${f >= b.type1 && f < b.send ? Math.floor(f / 8) % 2 : 0}|${f >= b.send && f < b.send + 3}|${f >= b.dead ? Math.min(6, f - b.dead) : 0}|${f >= b.type1 - 20 && f < b.send ? 1 : 0}`;

/** the yellow chick buddy icon (our own), centred at x, y, radius r */
export function chick(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed = 1) {
  // speech-bubble tail under the chick, then the round yellow body, a tuft, an eye, an orange beak, a little wing
  const tail: Pt[] = [[x - r * 0.35, y + r * 0.7], [x - r * 0.75, y + r * 1.15], [x + r * 0.1, y + r * 0.9]];
  B.fill(g, tail, YEL); B.outline(g, B.wobble(tail, r * 0.03, seed + 1, true), { w: Math.max(1.4, r * 0.1), seed: seed + 2, color: INK, k: 0.3 });
  const body = B.blob(x, y, r, r * 0.95, { seed, wob: 0.04 });
  B.fill(g, body, YEL); B.outline(g, body, { w: Math.max(1.6, r * 0.11), seed: seed + 3, color: INK, k: 0.3 });
  const tuft: Pt[] = [[x - r * 0.1, y - r * 0.92], [x, y - r * 1.3], [x + r * 0.12, y - r * 0.9]];
  B.fill(g, tuft, YEL); B.outline(g, tuft, { w: Math.max(1.3, r * 0.08), seed: seed + 4, color: INK, k: 0.3 });
  const beak: Pt[] = [[x + r * 0.55, y - r * 0.02], [x + r * 1.05, y + r * 0.12], [x + r * 0.5, y + r * 0.3]];
  B.fill(g, beak, "#ff9a2e"); B.outline(g, beak, { w: Math.max(1.3, r * 0.08), seed: seed + 5, color: INK, k: 0.3 });
  B.dab(g, x + r * 0.22, y - r * 0.2, r * 0.1, r * 0.13, INK, seed + 6);
  B.dab(g, x - r * 0.45, y + r * 0.2, r * 0.3, r * 0.2, "#f2b81a", seed + 7);
}

function desktop(g: CanvasRenderingContext2D) {
  g.fillStyle = "#3b86c6"; g.fillRect(0, 0, CW, CH);
  B.fill(g, B.wobble([[0, 300], [140, 262], [300, 280], [470, 244], [CW, 270], [CW, CH], [0, CH]], 3, 11, true), "#58a850");
  B.fill(g, B.wobble([[0, 360], [180, 330], [360, 352], [CW, 322], [CW, CH], [0, CH]], 3, 12, true), "#3f8a3e");
  B.dab(g, 540, 80, 36, 36, "#ffe27a", 14);
  for (let i = 0; i < 4; i++) B.dab(g, 90 + i * 140, 70 + (i % 2) * 34, 50, 14, "rgba(255,255,255,0.7)", 20 + i);
  // desktop icons: a folder and a CD
  const fo: Pt[] = [[22, 112], [70, 112], [70, 150], [22, 150]];
  B.fill(g, B.roundPoly(fo, 3), "#f4c542"); B.outline(g, B.roundPoly(fo, 3), { w: 2, seed: 21, color: INK, k: 0.3 });
  text(g, "My Stuff", 46, 168, { size: 20, color: "#ffffff", align: "center", ink: "#1a3a6a", lw: 2.4 });
  B.fill(g, B.blob(46, 224, 24, 24, { seed: 22, wob: 0.02 }), "#e8ecf4"); B.outline(g, B.blob(46, 224, 24, 24, { seed: 22, wob: 0.02 }), { w: 2, seed: 23, color: INK, k: 0.3 });
  B.fill(g, B.blob(46, 224, 6, 6, { seed: 24, wob: 0.02 }), "#3b86c6");
  text(g, "Music", 46, 262, { size: 20, color: "#ffffff", align: "center", ink: "#1a3a6a", lw: 2.4 });
}
function taskbar(g: CanvasRenderingContext2D, dead: boolean) {
  B.fill(g, rect(0, 446, CW, 34), GREY);
  B.stroke(g, [[0, 447], [CW, 447]], { w: 2, seed: 30, color: "#ffffff", taper: [0, 0] });
  panel(g, 6, 451, 84, 25, 5, "#58b04a", { lw: 2, seed: 31, wob: 0.3 });
  text(g, "Start", 48, 464, { size: 22, font: DISPLAY, color: "#ffffff", align: "center", ink: "#2a5a22", lw: 1.6 });
  panel(g, 100, 451, 190, 25, 4, dead ? "#bdb9ad" : "#e6e2d6", { lw: 1.8, seed: 32, wob: 0.3 });
  chick(g, 118, 463, 8, 3);
  text(g, "Chirp! - jess_xo", 130, 464, { size: 17, color: INK });
  text(g, "7:42 PM", CW - 12, 464, { size: 19, color: INK, align: "right" });
}
function mouse(g: CanvasRenderingContext2D, x: number, y: number) {
  const P: Pt[] = [[x, y], [x, y + 26], [x + 7, y + 20], [x + 12, y + 31], [x + 17, y + 29], [x + 12, y + 18], [x + 21, y + 18]];
  B.fill(g, P, "#ffffff"); B.outline(g, P, { w: 2.2, seed: 40, color: INK, k: 0.3 });
}

export function drawChat(g: CanvasRenderingContext2D, f: number, b: ChatBeats) {
  const msg = b.msg ?? MSG, n = typed(f, b), sent = f >= b.send, dead = f >= b.dead;
  desktop(g);
  // ---- the chat window
  const X = 84, Y = 16, W = 540, H = 420;
  panel(g, X, Y, W, H, 8, GREY, { lw: 3, seed: 50, wob: 0.5 });
  const tb = B.roundPoly(rect(X + 4, Y + 4, W - 8, 38), 6);
  B.fill(g, tb, dead ? "#8a8fa0" : BLUE);
  B.fill(g, B.roundPoly(rect(X + 4, Y + 4, (W - 8) * 0.6, 38), 6), dead ? "#a0a5b4" : BLUE2);
  chick(g, X + 28, Y + 24, 12, 5);
  text(g, "Chirp!  -  jess_xo", X + 52, Y + 24, { size: 27, color: "#ffffff", ink: "#12306a", lw: 1.4 });
  for (let i = 0; i < 3; i++) panel(g, X + W - 98 + i * 30, Y + 11, 25, 25, 4, i === 2 ? "#e35a4a" : GREY, { lw: 1.8, seed: 51 + i, wob: 0.3 });
  text(g, "x", X + W - 98 + 60 + 12.5, Y + 22, { size: 22, color: "#ffffff", align: "center" });
  text(g, "File    Edit    People    Help", X + 16, Y + 62, { size: 20, color: INK });
  B.stroke(g, [[X + 8, Y + 76], [X + W - 8, Y + 76]], { w: 1.6, seed: 56, color: "#a8a498", taper: [0, 0] });
  // ---- the log
  const LX = X + 10, LY = Y + 84, LW = W - 20, LH = 196;
  B.fill(g, rect(LX, LY, LW, LH), "#ffffff"); B.outline(g, rect(LX, LY, LW, LH), { w: 2.2, seed: 57, color: "#6a6658", k: 0.25 });
  const lines: [string, string, string][] = [["jess_xo", "#c43a52", "hey!! did u see the new ep"], ["me", "#1f4fa8", "ya lol so good"], ["jess_xo", "#c43a52", "omg i know!! ok brb"]];
  let y = LY + 26;
  for (const [who, col, what] of lines) {
    text(g, who + ":", LX + 10, y, { size: 27, color: col });
    text(g, what, LX + 10 + textW(g, who + ":", 27) + 10, y, { size: 27, color: INK });
    y += 34;
  }
  if (sent) {
    const bad = dead, wob = hash(1, 2);
    text(g, "me:", LX + 10, y, { size: 27, color: BLUE });
    text(g, msg, LX + 10 + textW(g, "me:", 27) + 10, y, { size: 27, color: bad ? "#b02a2a" : INK, maxW: LW - 90 });
    const note = bad ? "! not sent" : "sending" + ".".repeat(1 + (Math.floor((f - b.send) / 5) % 3));
    text(g, note, LX + LW - 12, y + 30, { size: 22, color: bad ? "#c42a2a" : "#7a7668", align: "right", rot: bad ? 0.01 * wob : 0 });
  }
  // ---- the input box
  const IX = X + 10, IY = Y + 290, IW = W - 20, IH = 62;
  B.fill(g, rect(IX, IY, IW, IH), "#ffffff"); B.outline(g, rect(IX, IY, IW, IH), { w: 2.6, seed: 58, color: "#4a463a", k: 0.25 });
  const shown = sent ? "" : msg.slice(0, n);
  text(g, shown, IX + 12, IY + 32, { size: 36, color: INK });
  if (!sent && (n < msg.length || Math.floor(f / 8) % 2 === 0)) {
    const cx = IX + 12 + textW(g, shown, 36) + 3;
    B.stroke(g, [[cx, IY + 12], [cx, IY + 52]], { w: 3, seed: 59, color: INK, taper: [0, 0] });
  }
  // ---- buttons + status
  const down = f >= b.send && f < b.send + 3;
  panel(g, X + W - 150, Y + 364, 132, 44, 8, down ? "#e0b81e" : YEL, { lw: 2.8, seed: 60, wob: 0.4 });
  text(g, "Send", X + W - 150 + 66, Y + 387 + (down ? 2 : 0), { size: 30, font: DISPLAY, color: INK, align: "center" });
  text(g, dead ? "jess_xo is offline" : "jess_xo is online", X + 16, Y + 388, { size: 22, color: dead ? "#8a8a80" : "#2a8a3a" });
  B.dab(g, X + 16 + (dead ? 0 : 0), Y + 372, 0, 0, "#000", 1);
  taskbar(g, dead);
  // the pointer rides to the Send button before the click
  if (!sent && f >= b.type1 - 20) {
    const u = easeOut((f - (b.type1 - 20)) / 28);
    mouse(g, 300 + (X + W - 90 - 300) * u, 330 + (Y + 392 - 330) * u);
  } else if (sent && f < b.send + 60) mouse(g, X + W - 90, Y + 392);
  // ---- Connection lost
  if (dead) {
    const u = pop(clamp01((f - b.dead) / 5), 1.6), s = 0.82 + 0.18 * u;
    g.save(); g.translate(CW / 2, 240); g.scale(s, s); g.translate(-CW / 2, -240);
    g.fillStyle = "rgba(20,24,40,0.28)"; g.fillRect(0, 0, CW, CH);
    panel(g, 118, 118, 404, 232, 8, GREY, { lw: 3.4, seed: 70, wob: 0.5 });
    B.fill(g, B.roundPoly(rect(122, 122, 396, 38), 6), "#b02a2a");
    text(g, "Chirp!", 138, 142, { size: 27, color: "#ffffff" });
    // red circle with an X
    const ci = B.blob(184, 232, 30, 30, { seed: 71, wob: 0.03 });
    B.fill(g, ci, "#d33a2a"); B.outline(g, ci, { w: 3, seed: 72, color: INK, k: 0.3 });
    B.stroke(g, [[170, 218], [198, 246]], { w: 7, seed: 73, color: "#ffffff", taper: [0.05, 0.05] });
    B.stroke(g, [[198, 218], [170, 246]], { w: 7, seed: 74, color: "#ffffff", taper: [0.05, 0.05] });
    text(g, "Connection lost", 232, 214, { size: 40, font: DISPLAY, color: INK });
    text(g, "Your message was not sent.", 232, 254, { size: 27, color: "#3a362c" });
    panel(g, 240, 288, 120, 42, 6, "#ece8dc", { lw: 2.6, seed: 75, wob: 0.4 });
    text(g, "OK", 300, 310, { size: 30, color: INK, align: "center" });
    g.restore();
  }
}
void rrect;
void easeOut;
