// Video 08, 2026 (agent E): OUR OWN blocky game on Alpha's tablet (no logo, no "R" tile, no real font or pets).
// Chunky cube avatars with thick ink outlines (squat bodies, stubby legs, no T-pose), a sunny block plaza, a glowing
// rare pet (a winged cube cat), our own chat UI (chunky green SEND button, chat rows) in Luckiest Guy + Patrick Hand.
// Landscape 1024 x 768. drawGame(g, state) is pure: the act computes the state from the frame.
import { B, DISPLAY, HAND, INK, Pt, clamp01, easeOut, hash, panel, pop, rect, smoothstep, text, textW, heartPts } from "../../../gen01/locations/genz/draw";
import { layer, paste, ctxScale } from "../../../gen03/locations/screens/common";

export const GW = 1024, GH = 768;
export type Msg = { who: "kai" | "lily"; text: string; age: number };
export type GameState = {
  f: number;           // global frame (idle bobbing, sparkles)
  gift: number;        // frames since the gift began (< 0 = not yet)
  rare: number;        // frames since "RARE PET!" popped (< 0 = not yet)
  rareOut: number;     // 0..1 banner fade-out
  typed: string;       // the input field
  msgs: Msg[];         // chat log (age = frames since the line appeared)
  dots: number;        // frames since "LILY is typing" dots began (< 0 = none)
  press: number;       // frames since SEND was tapped (< 0 = none)
  yes: number;         // frames since the YES reply (< 0 = none)
};
export const GAME0: GameState = { f: 0, gift: -1, rare: -1, rareOut: 0, typed: "", msgs: [], dots: -1, press: -1, yes: -1 };

const NAVY = "#2a1f4a";
const mix = (a: string, b: string, t: number) => B.mix(a, b, t);

// ------------------------------------------------------------ block helpers
/** a chunky cube seen slightly from the right and above: front face (x, y, w, h), top and right faces of depth d */
function box(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, d: number, col: string, seed: number, lw = 5) {
  const top: Pt[] = [[x, y], [x + d * 0.8, y - d * 0.6], [x + w + d * 0.8, y - d * 0.6], [x + w, y]];
  const side: Pt[] = [[x + w, y], [x + w + d * 0.8, y - d * 0.6], [x + w + d * 0.8, y + h - d * 0.6], [x + w, y + h]];
  const front = rect(x, y, w, h);
  B.fill(g, front, col); B.fill(g, top, mix(col, "#ffffff", 0.35)); B.fill(g, side, mix(col, NAVY, 0.28));
  for (const [P, s] of [[front, 0], [top, 1], [side, 2]] as [Pt[], number][]) B.outline(g, P, { w: lw, seed: seed + s, color: NAVY, k: 0.15 });
}
const star4 = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, rot = 0, a = 1) => {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot);
  g.beginPath();
  for (let i = 0; i < 8; i++) { const ang = (i * Math.PI) / 4, rr = i % 2 ? r * 0.3 : r; g.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
  g.closePath(); g.fillStyle = col; g.fill(); g.restore();
};
const glowDisc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.save(); g.globalAlpha *= a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore();
};

// ------------------------------------------------------------ the plaza (static, cached)
function plaza(g: CanvasRenderingContext2D) {
  // sky
  const sky = g.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, "#4aa8f0"); sky.addColorStop(1, "#bfe6fb");
  g.fillStyle = sky; g.fillRect(0, 0, GW, 430);
  B.fill(g, rect(780, 70, 80, 80), "#fff3b0"); B.outline(g, rect(780, 70, 80, 80), { w: 5, seed: 3, color: "#e8a83a", k: 0.15 });
  for (const [x, y, s] of [[120, 120, 1], [470, 70, 0.8], [640, 170, 0.7]] as [number, number, number][]) {
    for (const [dx, dw, dy, dh] of [[0, 150, 20, 44], [30, 90, 0, 40], [100, 110, 26, 36]] as number[][]) {
      const R = rect(x + dx * s, y + dy * s, dw * s, dh * s); B.fill(g, R, "#ffffff"); B.outline(g, R, { w: 4, seed: x + dx, color: "#8ab0d8", k: 0.15 });
    }
  }
  // far block hills + houses
  const hills: [number, number, number, string][] = [[0, 330, 240, "#79c25a"], [240, 300, 200, "#6ab24c"], [440, 335, 230, "#79c25a"], [670, 305, 190, "#6ab24c"], [860, 330, 170, "#79c25a"]];
  for (const [x, y, w, c] of hills) { const R = rect(x, y, w, 120); B.fill(g, R, c); B.outline(g, R, { w: 4, seed: x, color: NAVY, k: 0.12 }); }
  box(g, 70, 255, 130, 110, 40, "#ff9a5a", 11); box(g, 66, 232, 138, 26, 44, "#c0463a", 13);
  box(g, 780, 262, 110, 100, 36, "#8ac4f0", 17); box(g, 776, 240, 118, 24, 40, "#4a5a9a", 19);
  // ground: perspective rows of two-tone grass tiles + a cream plaza path in the middle
  let y = 400;
  for (let i = 0; y < GH; i++) {
    const h = 20 + i * 9;
    for (let x = -200; x < GW + 200; x += 130 + i * 40) {
      const c = ((x + 200) / (130 + i * 40) + i) % 2 < 1 ? "#7fd058" : "#6fc24a";
      g.fillStyle = c; g.fillRect(x, y, 130 + i * 40, h);
    }
    g.fillStyle = "rgba(42,31,74,0.18)"; g.fillRect(0, y, GW, 3);
    y += h;
  }
  g.fillStyle = "#f2e3b8"; g.beginPath(); g.moveTo(300, 400); g.lineTo(730, 400); g.lineTo(1040, GH); g.lineTo(0, GH); g.closePath(); g.fill();
  g.strokeStyle = "rgba(42,31,74,0.22)"; g.lineWidth = 4;
  for (let i = 1; i < 7; i++) { const yy = 400 + (GH - 400) * (i / 7) ** 1.6; g.beginPath(); g.moveTo(300 - (300 * (yy - 400)) / 368, yy); g.lineTo(730 + (310 * (yy - 400)) / 368, yy); g.stroke(); }
  for (const x of [-180, -60, 60, 180, 300, 420, 540]) { g.beginPath(); g.moveTo(512 + (x - 120) * 0.1, 400); g.lineTo(512 + (x - 120) * 1.5, GH); g.stroke(); }
  // block trees
  const tree = (x: number, yb: number, s: number, seed: number) => {
    box(g, x, yb - 90 * s, 28 * s, 90 * s, 12 * s, "#a0643a", seed);
    box(g, x - 40 * s, yb - 190 * s, 108 * s, 110 * s, 30 * s, "#3fae4a", seed + 5);
    box(g, x - 18 * s, yb - 262 * s, 66 * s, 80 * s, 22 * s, "#56c45a", seed + 9);
  };
  tree(22, 470, 1.1, 21); tree(940, 480, 1.2, 31); tree(200, 420, 0.7, 41); tree(760, 420, 0.7, 51);
  // a block fountain in the back of the plaza
  box(g, 440, 372, 150, 34, 30, "#b8c4d8", 61); box(g, 480, 336, 70, 40, 18, "#9ad8f0", 63); box(g, 502, 300, 26, 40, 10, "#c8e8fa", 65);
}

// ------------------------------------------------------------ avatars
type Look = { skin: string; shirt: string; pants: string; hair: string; kind: "kai" | "lily" };
const KAI: Look = { skin: "#f4c28a", shirt: "#2f9be8", pants: "#3a4a8a", hair: "#6a3a1e", kind: "kai" };
const LILY: Look = { skin: "#f6cba0", shirt: "#ff6fa8", pants: "#7a4cff", hair: "#f2b83a", kind: "lily" };
/** a squat block avatar; (cx, fy) = bottom centre of its feet. mood: "proud" | "wow" | "shy" | "joy" */
function avatar(g: CanvasRenderingContext2D, cx: number, fy: number, L: Look, o: { hop?: number; arm?: number; mood: string; face?: number; seed: number; blink?: number }) {
  const hop = o.hop ?? 0, y0 = fy - hop, s = o.seed;
  // legs
  box(g, cx - 46, y0 - 58, 40, 58, 14, L.pants, s + 1); box(g, cx + 6, y0 - 58, 40, 58, 14, L.pants, s + 4);
  // arms (lowered at the sides; the raised one offers the gift)
  const arm = o.arm ?? 0;
  const aLy = y0 - 150, aH = 78;
  box(g, cx - 82, aLy + (arm > 0.5 ? 0 : 6), 30, aH, 12, L.skin, s + 7);
  if (arm > 0.5) box(g, cx + 54, aLy - 4, 60, 28, 12, L.shirt, s + 10);   // the right sleeve reaching out
  else box(g, cx + 52, aLy + 6, 30, aH, 12, L.skin, s + 10);
  // torso (a squat block with a belly stripe)
  box(g, cx - 54, y0 - 150, 108, 94, 26, L.shirt, s + 13);
  B.fill(g, rect(cx - 54, y0 - 98, 108, 16), mix(L.shirt, "#ffffff", 0.45));
  // head: a cube
  const hx = cx - 58, hy = y0 - 262;
  box(g, hx, hy, 116, 108, 30, L.skin, s + 16);
  const eyeY = hy + 44, mood = o.mood;
  const eye = (ex: number) => {
    if (mood === "joy" || mood === "proud") {            // closed happy arcs
      B.stroke(g, B.smooth([[ex - 14, eyeY + 6], [ex, eyeY - 8], [ex + 14, eyeY + 6]], false, 2), { w: 8, seed: ex, color: NAVY, taper: [0.2, 0.2] });
    } else {
      B.fill(g, rect(ex - 12, eyeY - 14, 24, mood === "wow" ? 34 : 28), NAVY); B.fill(g, rect(ex - 7, eyeY - 10, 9, 9), "#ffffff");
    }
  };
  eye(hx + 34); eye(hx + 82);
  const mw = mood === "wow" ? 22 : 40;
  if (mood === "wow") { B.fill(g, rect(hx + 58 - mw / 2, hy + 74, mw, 22), NAVY); }
  else B.stroke(g, B.smooth([[hx + 58 - mw, hy + 74], [hx + 58, hy + 90], [hx + 58 + mw, hy + 74]], false, 2), { w: 8, seed: s + 3, color: NAVY, taper: [0.2, 0.2] });
  B.fill(g, rect(hx + 12, hy + 66, 22, 12), "rgba(255,90,120,0.55)"); B.fill(g, rect(hx + 84, hy + 66, 22, 12), "rgba(255,90,120,0.55)");
  // hair
  if (L.kind === "kai") {
    box(g, hx - 4, hy - 26, 124, 40, 32, L.hair, s + 20);
    box(g, hx + 10, hy - 54, 30, 34, 14, L.hair, s + 23); box(g, hx + 62, hy - 48, 30, 28, 14, L.hair, s + 26);
  } else {
    box(g, hx - 4, hy - 24, 124, 36, 32, L.hair, s + 20);
    box(g, hx - 28, hy + 10, 30, 84, 12, L.hair, s + 23); box(g, hx + 114, hy + 10, 30, 84, 12, L.hair, s + 26);
    box(g, hx + 44, hy - 50, 36, 30, 12, "#ff3d6a", s + 29);                 // a bow
  }
}
function nameTag(g: CanvasRenderingContext2D, name: string, cx: number, y: number, col: string) {
  g.save(); g.font = `30px "${DISPLAY}"`; const w = g.measureText(name).width + 34; g.restore();
  panel(g, cx - w / 2, y - 20, w, 40, 10, "rgba(255,255,255,0.92)", { ink: NAVY, lw: 4, seed: name.length, wob: 0 });
  text(g, name, cx, y + 1, { size: 28, font: DISPLAY, color: col, align: "center" });
}

// ------------------------------------------------------------ gift + pet
function giftBox(g: CanvasRenderingContext2D, x: number, y: number, s: number, lid = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -40, -34, 80, 68, 24, "#ff5a6a", 71);
  B.fill(g, rect(-8, -34, 16, 68), "#ffd23a");
  box(g, -46, -58 - lid, 92, 28, 26, "#ff7a86", 74);
  B.fill(g, rect(-8, -58 - lid, 16, 28), "#ffd23a");
  box(g, -24, -84 - lid, 22, 26, 8, "#ffd23a", 77); box(g, 4, -84 - lid, 22, 26, 8, "#ffd23a", 80);
  g.restore();
}
/** the rare pet: a golden winged cube cat with a halo, rainbow wings, a star on its chest */
function pet(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, f: number) {
  const bob = Math.sin(f * 0.18) * 7, flap = Math.sin(f * 0.5) * 0.28;
  g.save(); g.translate(cx, cy + bob); g.scale(s, s);
  // aura + slowly turning rays
  glowDisc(g, 0, 0, 230, "rgba(255,226,120,0.95)", 0.8);
  g.save(); g.rotate(f * 0.015);
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? "rgba(255,250,200,0.38)" : "rgba(255,226,120,0.3)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -200); g.lineTo(26, -200); g.closePath(); g.fill(); }
  g.restore();
  // wings (flapping blocks, rainbow)
  for (const sg of [-1, 1]) {
    g.save(); g.translate(sg * 64, -6); g.rotate(sg * (0.5 + flap));
    box(g, sg > 0 ? 0 : -64, -52, 64, 22, 10, "#ff7ab8", 81 + sg); box(g, sg > 0 ? 0 : -64, -30, 64, 22, 10, "#ffd23a", 84 + sg); box(g, sg > 0 ? 0 : -64, -8, 64, 22, 10, "#5ad0ff", 87 + sg);
    g.restore();
  }
  box(g, 78, 28, 22, 22, 8, "#ffb62a", 90); box(g, 98, 8, 22, 22, 8, "#ffd23a", 91);   // tail
  star4(g, 118, -6, 18, "#ffffff", f * 0.05);
  box(g, -60, -10, 120, 86, 26, "#ffcf3a", 93);                                       // body
  star4(g, 0, 36, 22, "#ffffff", 0.2);
  box(g, -52, 66, 36, 22, 10, "#ffb62a", 95); box(g, 16, 66, 36, 22, 10, "#ffb62a", 96);       // paws
  box(g, -62, -92, 124, 86, 30, "#ffd84a", 97);                                       // head
  box(g, -62, -120, 32, 34, 10, "#ffb62a", 100); box(g, 30, -120, 32, 34, 10, "#ffb62a", 101);   // ears
  B.fill(g, rect(-46, -60, 22, 26), NAVY); B.fill(g, rect(24, -60, 22, 26), NAVY); B.fill(g, rect(-41, -56, 8, 8), "#ffffff"); B.fill(g, rect(29, -56, 8, 8), "#ffffff");
  B.fill(g, rect(-10, -38, 20, 12), "#ff7aa8");
  B.stroke(g, B.smooth([[-22, -22], [0, -12], [22, -22]], false, 2), { w: 6, seed: 4, color: NAVY, taper: [0.2, 0.2] });
  // halo
  g.save(); g.strokeStyle = NAVY; g.lineWidth = 16; g.beginPath(); g.ellipse(0, -140, 52, 14, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#fff3a0"; g.lineWidth = 8; g.beginPath(); g.ellipse(0, -140, 52, 14, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  g.restore();
}
const sparkles = (g: CanvasRenderingContext2D, cx: number, cy: number, age: number, n: number, R: number, seed: number) => {
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * Math.PI * 2, sp = 0.5 + hash(i, seed + 3), u = clamp01((age - hash(i, seed + 7) * 4) / 30);
    if (u <= 0 || u >= 1) continue;
    const r = R * easeOut(u) * sp, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8 - 20 * u;
    star4(g, x, y, (10 + hash(i, seed + 9) * 16) * (1 - u * 0.5), i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ffe45a" : "#ff9ad0", age * 0.1 + i, 1 - u * u);
  }
};
const hearts = (g: CanvasRenderingContext2D, age: number, n: number, x0: number, x1: number, seed: number) => {
  for (let i = 0; i < n; i++) {
    const t0 = hash(i, seed) * 10, u = (age - t0) / 70;
    if (u <= 0 || u >= 1) continue;
    const x = x0 + (x1 - x0) * hash(i, seed + 1) + Math.sin(u * 7 + i) * 24, y = 720 - u * 620, r = 22 + hash(i, seed + 2) * 30 * (0.6 + u * 0.4);
    const P = heartPts(x, y, r, Math.sin(u * 5 + i) * 0.25, i + 1);
    g.save(); g.globalAlpha *= (u < 0.12 ? u / 0.12 : 1 - smoothstep((u - 0.65) / 0.35));
    B.fill(g, P, i % 3 === 0 ? "#ff3d7a" : i % 3 === 1 ? "#ff6fa8" : "#ff9ac0"); B.outline(g, P, { w: 5, seed: i + 4, color: "#a0184a", k: 0.2 }); g.restore();
  }
};

// ------------------------------------------------------------ chat UI
export const CHAT = { x: 30, y: 34, w: 860, size: 88, lineH: 94, gap: 18 };
/** word-wrap `s` to `maxW` canvas px at `size` */
function wrap(g: CanvasRenderingContext2D, s: string, size: number, maxW: number): string[] {
  const out: string[] = []; let cur = "";
  for (const w of s.split(" ")) {
    const t = cur ? cur + " " + w : w;
    if (cur && textW(g, t, size) > maxW) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
/** the chat is the hero: big opaque bubbles stacked in the upper-middle of the screen, each new line pops in */
function chat(g: CanvasRenderingContext2D, s: GameState) {
  if (s.yes >= 0) return;                                   // the reply screen is the big YES
  type Row = { who: "kai" | "lily"; lines: string[]; age: number; dots: boolean };
  const rows: Row[] = s.msgs.map((m) => ({ who: m.who, lines: wrap(g, m.text, CHAT.size, CHAT.w - 70), age: m.age, dots: false }));
  if (s.dots >= 0) rows.push({ who: "lily", lines: [""], age: s.dots, dots: true });
  if (!rows.length) return;
  const hOf = (r: Row) => (r.dots ? 120 : r.lines.length * CHAT.lineH + 36);
  let keep = rows.slice(), tot = 0;
  const total = () => keep.reduce((a, r) => a + hOf(r) + CHAT.gap, 0);
  while (keep.length > 1 && (tot = total()) > 600) keep = keep.slice(1);
  let y = CHAT.y;
  keep.forEach((r) => {
    const h = hOf(r), u = 0.3 + 0.7 * pop(clamp01(r.age / 6), 1.9), kai = r.who === "kai";
    const w = r.dots ? 230 : Math.min(CHAT.w, Math.max(...r.lines.map((l) => textW(g, l, CHAT.size))) + 70);
    const x = kai ? CHAT.x : CHAT.x;
    g.save(); g.translate(x, y + h); g.scale(u, u); g.translate(0, -h); g.globalAlpha *= clamp01((r.age + 1) / 3);
    panel(g, 6, 8, w, h, 34, "rgba(30,24,60,0.4)", { ink: null, seed: 3, wob: 0 });                 // soft shadow
    panel(g, 0, 0, w, h, 34, kai ? "#2f8ae8" : "#ff6fa8", { ink: NAVY, lw: 6, seed: 5, wob: 0 });
    if (r.dots) {
      for (let k = 0; k < 3; k++) { const on = (Math.floor(s.dots / 6) % 4) > k; B.fill(g, B.blob(60 + k * 54, h / 2 + (on ? -8 : 4), 17, 17, { seed: k, wob: 0.03 }), on ? "#ffffff" : "#ffc2dc"); }
    } else r.lines.forEach((l, i) => text(g, l, 35, 36 + CHAT.lineH * i + CHAT.lineH / 2 - 4, { size: CHAT.size, font: HAND, color: "#ffffff", ink: NAVY, lw: 3.2 }));
    g.restore();
    y += h + CHAT.gap;
  });
}
function inputBar(g: CanvasRenderingContext2D, s: GameState, chatOn: boolean) {
  if (!chatOn || s.yes >= 0) return;
  const x = 18, y = 644, w = 988, h = 104;
  panel(g, x, y, w - 236, h, 28, "#ffffff", { ink: NAVY, lw: 6, seed: 13, wob: 0 });
  if (s.typed) {
    text(g, s.typed, x + 30, y + h / 2 + 3, { size: 72, font: HAND, color: "#1e1a3a" });
    if (Math.floor(s.f / 8) % 2 === 0) B.fill(g, rect(x + 34 + textW(g, s.typed, 72), y + 18, 6, h - 36), "#1e1a3a");
  } else text(g, "Say something...", x + 30, y + h / 2 + 3, { size: 64, font: HAND, color: "#a8a4c0" });
  const p = s.press >= 0 && s.press < 8 ? Math.sin((s.press / 8) * Math.PI) : 0;
  const bw = 216, bx = x + w - 222 + p * 3, by = y + p * 5;
  panel(g, bx, by, bw, h - p * 5, 28, p > 0 ? "#6af08a" : "#3ad65e", { ink: NAVY, lw: 6, seed: 15, wob: 0 });
  if (p > 0) glowDisc(g, bx + bw / 2, by + h / 2, 150, "rgba(255,255,255,0.9)", p * 0.6);
  text(g, "SEND", bx + bw / 2, by + (h - p * 5) / 2 + 3, { size: 66, font: DISPLAY, color: "#ffffff", ink: "#1a6a30", lw: 4, align: "center" });
}
function sideButtons(g: CanvasRenderingContext2D) {
  const items: [string, string][] = [["#ffb62a", "bag"], ["#5ac8ff", "shop"], ["#ff7ab8", "emote"]];
  items.forEach(([c, k], i) => {
    const cx = 960, cy = 120 + i * 96;
    const P = B.blob(cx, cy, 36, 36, { seed: 30 + i, wob: 0.02, n: 60 }); B.fill(g, P, c); B.outline(g, P, { w: 5, seed: 31 + i, color: NAVY, k: 0.15 });
    if (k === "bag") { B.fill(g, rect(cx - 16, cy - 8, 32, 24), "#ffffff"); B.stroke(g, [[cx - 8, cy - 8], [cx - 8, cy - 18], [cx + 8, cy - 18], [cx + 8, cy - 8]], { w: 5, seed: 3, color: "#ffffff" }); }
    if (k === "shop") { B.fill(g, rect(cx - 18, cy - 4, 36, 22), "#ffffff"); B.fill(g, rect(cx - 22, cy - 14, 44, 12), "#ff5a6a"); }
    if (k === "emote") { const P2 = heartPts(cx, cy, 16, 0, 5); B.fill(g, P2, "#ffffff"); }
  });
}

// ------------------------------------------------------------ the whole screen
export function drawGame(g: CanvasRenderingContext2D, s: GameState) {
  const k = ctxScale(g);
  paste(g, layer("g08e-plaza", GW, GH, k, plaza), 0, 0, GW, GH);
  const t = s.gift;
  // Kai walks in and holds the gift; Lily waits, then hops
  const walk = clamp01(t / 14), kx = 170 + 240 * smoothstep(walk) + (t > 24 ? -30 * smoothstep((t - 24) / 12) : 0);
  const kHop = t >= 0 && t < 14 ? Math.abs(Math.sin(t * 0.9)) * 12 : t > 34 ? Math.max(0, Math.sin((t - 34) * 0.5)) * 18 : 0;
  const lHop = t > 22 ? Math.abs(Math.sin((t - 22) * 0.42)) * 26 * (t < 60 ? 1 : 0.5) : 0;
  const lMood = t > 22 ? "wow" : "shy";
  const FY = 650, LX = 760;
  nameTag(g, "KAI", kx, FY - 345 - kHop, "#2f9be8"); nameTag(g, "LILY", LX, FY - 345 - lHop, "#e8408a");
  avatar(g, LX, FY, LILY, { hop: lHop, arm: 0, mood: s.yes >= 0 ? "joy" : t > 60 ? "joy" : lMood, seed: 200 });
  avatar(g, kx, FY, KAI, { hop: kHop, arm: t >= 4 && t < 20 ? 1 : 0, mood: t > 30 ? "proud" : "shy", seed: 100 });
  if (t >= 4 && t < 19) {                        // the gift box: held out, then passed toward Lily
    const u = clamp01((t - 4) / 15);
    giftBox(g, kx + 120 + 90 * u, FY - 130 - 20 * Math.sin(u * Math.PI), 0.9 + 0.1 * u, 0);
  }
  if (t >= 19) {                                // it opens: lid pops, light burst, the pet rises
    const a = t - 19;
    if (a < 8) giftBox(g, 640, FY - 140, 1, a * 5);
    glowDisc(g, 600, FY - 170, 380 * easeOut(clamp01(a / 10)), "rgba(255,246,190,1)", 1 - clamp01((a - 6) / 20));
    const grow = pop(clamp01((a - 2) / 20), 2.2);
    const py = FY - 140 - 200 * easeOut(clamp01(a / 24));
    pet(g, 640 - 70 * smoothstep(a / 40), py, 1.1 * grow, s.f);
    sparkles(g, 620, FY - 190, a, 26, 320, 5);
    if (a > 8) sparkles(g, 600, FY - 250, a - 8, 14, 240, 9);
  }
  if (s.rare >= 0) {                            // RARE PET! banner
    const u = pop(clamp01(s.rare / 9), 2.6), fade = 1 - s.rareOut;
    g.save(); g.globalAlpha *= fade; g.translate(512, 118); g.rotate(-0.05); g.scale(u * 0.78, u * 0.78);
    for (let i = 0; i < 16; i++) { g.save(); g.rotate((i / 16) * Math.PI * 2 + s.rare * 0.02); g.fillStyle = i % 2 ? "rgba(255,240,150,0.5)" : "rgba(255,190,60,0.4)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -240); g.lineTo(30, -240); g.closePath(); g.fill(); g.restore(); }
    const bw = 640, bh = 150;
    const P: Pt[] = B.wobble(B.roundPoly(rect(-bw / 2, -bh / 2, bw, bh), 34), 0.6, 41);
    B.fill(g, B.movePts(P, 8, 10), "rgba(42,31,74,0.5)");
    B.fill(g, P, "#ff4aa0"); B.outline(g, P, { w: 10, seed: 42, color: NAVY, k: 0.2 });
    const P2 = B.wobble(B.roundPoly(rect(-bw / 2 + 14, -bh / 2 + 14, bw - 28, bh - 28), 26), 0.6, 43);
    B.stroke(g, [...P2, P2[0]], { w: 6, seed: 44, color: "#ffe45a" });
    text(g, "RARE PET!", 0, 6, { size: 112, font: DISPLAY, color: "#ffe45a", ink: "#7a1a4a", lw: 7, align: "center" });
    for (const [x, y, r, c] of [[-bw / 2 - 20, -bh / 2 + 10, 34, "#ffffff"], [bw / 2 + 24, bh / 2 - 6, 30, "#ffe45a"], [bw / 2 - 40, -bh / 2 - 14, 22, "#ffffff"]] as [number, number, number, string][]) star4(g, x, y, r, c, s.rare * 0.07);
    g.restore();
    sparkles(g, 512, 140, s.rare, 18, 380, 15);
  } else if (t >= 62) { /* nothing */ }
  sideButtons(g);
  chat(g, s);
  inputBar(g, s, s.msgs.length > 0 || s.typed.length > 0 || s.dots >= 0 || t >= 58);
  if (s.yes >= 0) {
    const u = clamp01(s.yes / 6);
    glowDisc(g, 512, 380, 700, "rgba(255,120,170,1)", 0.55 * (1 - clamp01((s.yes - 14) / 30)) * u);
    hearts(g, s.yes, 22, 40, 984, 3);
    hearts(g, s.yes - 10, 14, 200, 820, 11);
    // the big reply: "YES" + a heart, popping in the middle of the screen
    const u2 = pop(clamp01(s.yes / 9), 2.4);
    g.save(); g.translate(512, 360); g.rotate(-0.06); g.scale(u2, u2);
    const hp = heartPts(290, -20, 96, 0.1, 21);
    B.fill(g, B.movePts(hp, 8, 10), "rgba(42,31,74,0.45)");
    B.fill(g, hp, "#ff3d7a"); B.outline(g, hp, { w: 9, seed: 22, color: "#a0184a", k: 0.2 });
    text(g, "YES", -90, 0, { size: 330, font: DISPLAY, color: "#ffe45a", ink: "#7a1a4a", lw: 16, align: "center" });
    g.restore();
  }
}
/** key for the texture cache: every field that changes the picture */
export const gameKey = (s: GameState) => `${s.f}|${s.gift}|${s.rare}|${s.rareOut.toFixed(2)}|${s.typed}|${s.msgs.map((m) => m.who + m.text + Math.min(8, m.age)).join(",")}|${s.dots}|${s.press}|${s.yes}`;
