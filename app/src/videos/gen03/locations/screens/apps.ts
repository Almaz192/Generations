// Video 03 smartphone screens: invented, plain, brush-drawn UIs (characters/brush.js + channel fonts), no logos, no
// real-app look-alikes. Each is a pure function of the local frame t.
//   map17      2017 family-locator map: suburban streets, the daughter's avatar on a pin "Ava's house", pulse ring,
//              "Live" chip (blinking dot), bottom card "Maddie · At Ava's house · since 6:12 PM · 84%"
//   story17    2017 social story: progress bars, round avatar + username + "now", the picture = a brush party snapshot
//              (string lights, fence, teens, the girl dancing to camera: two poses alternate on the beat), reply bar
//   storyPost  the posting moment: the same snapshot in the editor, the thumb presses "Your story", the picture shrinks
//              into the avatar bubble, the ring fills, "Posted" toast with a check
//   tracker26  2026 item tracker: aerial view of the house (roof with solar panels, driveway, lawn, tree), one dot exactly
//              on the roof "Backpack" with a soft pulse ring, sheet "Backpack · Home" + "Last moved: Dec 25"
//   off17 / off26  black glass (screen off)
// Design spaces: 2017 = 360 x 640 (16:9), 2026 = 390 x 844. drawApp(g, screen, t, W, H, o) on a pre-scaled context.
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
import * as EXTRAS_MOD from "../../../../../../characters/styles/extras.js";
import { genOf } from "../../../../engine/cast";
import type { Gen } from "../../../../engine/cast";
import { B, C, DISPLAY, HAND, INK, clamp01, ctxScale, easeIn, easeOut, hash, layer, lerp, panel, pop, rect, rrect, smoothstep, text, textW } from "./common";
import type { Pt } from "./common";

type Style = { drawCharacter: (g: CanvasRenderingContext2D, gen: Gen, o: Record<string, unknown>) => void; headBox: (gen: Gen) => { cx: number; cy: number; r: number } };
const STYLE = STYLE_MOD as unknown as Style;
type Extras = { drawExtra: (g: CanvasRenderingContext2D, o: Record<string, unknown>) => void; extraInfo: (id: string, pose?: string, frame?: number) => { head: { cx: number; cy: number; r: number } } };
const EXTRAS = EXTRAS_MOD as unknown as Extras;

export type AppScreen = "map17" | "story17" | "storyPost" | "tracker26" | "off";
export const D17 = { w: 360, h: 640 }, D26 = { w: 390, h: 844 };

export type AppOpts = {
  clock?: string;          // status-bar time ("8:47")
  kid?: string;            // the daughter on the map ("Maddie")
  place?: string;          // pin label ("Ava's house")
  since?: string;          // "since 6:12 PM"
  user?: string;           // story username ("maddie.k")
  item?: string;           // tracker item ("Backpack")
  lastMoved?: string;      // "Dec 25"
  beats?: Partial<typeof STORY_BEATS & typeof POST_BEATS & typeof MAP_BEATS>;
  /** custom selfie for the story picture (design 360 x 640, girl centred around x 180, head ~y 300); step = dance step */
  dancer?: (g: CanvasRenderingContext2D, step: number) => void;
  /** director (2026-12-02): draw the story selfie with this extras kid instead of the adult Gen Z card ("kidZ") */
  dancerId?: string;
  dancerOutfit?: string;
};
export const MAP_BEATS = { pulse: 30, blink: 16 };
export const STORY_BEATS = { step: 9, seg: 150, seg0: 40 };   // dance step (frames), current segment length, its start fill %
export const POST_BEATS = { thumbIn: 2, press: 16, release: 21, fly: 21, flyDur: 12, ring: 26, ringDur: 14, done: 40 };
const bt = <T extends Record<string, number>>(def: T, o?: AppOpts): T => ({ ...def, ...((o?.beats ?? {}) as Partial<T>) } as T);

const TEAL = "#1f8f8a", BLUE = "#2f7cf6", WHITE = "#ffffff", PAPER2 = "#fbf7ee", GREY = "#8c8578";

// ---------------------------------------------------------------- shared chrome
function bars(g: CanvasRenderingContext2D, x: number, y: number, col: string, s = 1, n = 4) {
  for (let i = 0; i < n; i++) B.stroke(g, [[x + i * 6 * s, y], [x + i * 6 * s, y - (4 + i * 3) * s]], { w: 3.6 * s, seed: 3 + i, color: col, taper: [0, 0.1] });
}
function battery(g: CanvasRenderingContext2D, x: number, y: number, col: string, fillCol: string, s = 1, lvl = 0.84) {
  const P = rrect(x, y - 7 * s, 26 * s, 14 * s, 3.5 * s, 9, 0.25);
  B.outline(g, P, { w: 1.9 * s, seed: 10, color: col, k: 0.2 });
  B.fill(g, rrect(x + 3 * s, y - 4 * s, 20 * s * lvl, 8 * s, 2 * s, 11, 0.2), fillCol);
  B.stroke(g, [[x + 28.5 * s, y - 3 * s], [x + 28.5 * s, y + 3 * s]], { w: 2.4 * s, seed: 12, color: col, taper: [0, 0] });
}
function status17(g: CanvasRenderingContext2D, W: number, light: boolean, clock: string) {
  const col = light ? WHITE : INK;
  bars(g, 12, 17, col, 0.9);
  text(g, clock, W / 2, 12, { size: 15, font: DISPLAY, color: col, align: "center" });
  text(g, "84%", W - 64, 13, { size: 14, color: col, align: "right" });
  battery(g, W - 58, 12, col, light ? WHITE : C.green, 0.85);
}
function status26(g: CanvasRenderingContext2D, W: number, light: boolean, clock: string) {
  const col = light ? WHITE : INK;
  text(g, clock, 34, 26, { size: 19, font: DISPLAY, color: col });
  B.dab(g, W / 2, 25, 8.5, 8.5, "#050507", 13);                       // punch-hole camera
  bars(g, W - 98, 31, col, 1);
  battery(g, W - 64, 25, col, light ? WHITE : C.green, 1, 0.72);
}
function homeBar(g: CanvasRenderingContext2D, W: number, H: number, light: boolean) {
  B.stroke(g, [[W / 2 - 64, H - 12], [W / 2 + 64, H - 12]], { w: 5, seed: 14, color: light ? WHITE : INK, taper: [0.05, 0.05] });
}
const pill = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, o: { ink?: string | null; lw?: number; seed?: number } = {}) =>
  panel(g, x, y, w, h, h / 2, fill, { ink: o.ink === undefined ? INK : o.ink, lw: o.lw ?? 2.4, seed: o.seed ?? 1, wob: 0.5 });

/** the daughter's face in a disc (character style, cached), ring colour optional */
function avatar(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, ring: string | null = TEAL, expr = "happy") {
  const k = Math.min(6, Math.max(1, Math.ceil(ctxScale(g) * r / 64 * 2) / 2));
  const cv = layer(`g3-avatar-${expr}-${ring}`, 128, 128, k, (a) => {
    const R = 64, disc = B.blob(R, R, R - 6, R - 6.5, { seed: 3, wob: 0.02 });
    B.fill(a, disc, "#ffd9b8");
    B.clip(a, disc, () => {
      const gen = genOf("z"), hb = STYLE.headBox(gen), kk = (R * 0.8) / hb.r;
      a.save(); a.translate(R - hb.cx * kk, R + 12 - hb.cy * kk); a.scale(kk, kk);
      STYLE.drawCharacter(a, gen, { pose: "default", expr, seed: 4 });
      a.restore();
    });
    if (ring) B.outline(a, disc, { w: 7, seed: 5, color: ring, k: 0.2 }); else B.outline(a, disc, { w: 3.5, seed: 5, color: INK, k: 0.3 });
  });
  g.drawImage(cv, cx - r, cy - r, r * 2, r * 2);
}
/** brush ring (pulse): a wobbly closed outline */
function ring(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, col: string, w: number, alpha: number, seed: number) {
  if (alpha <= 0.01) return;
  g.save(); g.globalAlpha *= alpha;
  B.outline(g, B.blob(cx, cy, rx, ry, { seed, wob: 0.015, n: 90 }), { w, seed: seed + 1, color: col, k: 0.25 });
  g.restore();
}
function check(g: CanvasRenderingContext2D, x: number, y: number, s: number, col: string, seed = 1) {
  B.stroke(g, [[x - s * 0.5, y], [x - s * 0.12, y + s * 0.38], [x + s * 0.55, y - s * 0.42]], { w: s * 0.22, seed, color: col, taper: [0.1, 0.15] });
}

// ================================================================ map17
const PIN17: Pt = [212, 356];      // the friend's house (pin tip on the map)
const HOME17: Pt = [70, 488];
type Street = { pts: Pt[]; w: number; name?: string; at?: number; col?: string };
const STREETS17: Street[] = [
  { pts: [[-20, 200], [80, 190], [170, 215], [260, 250], [380, 236]], w: 20, name: "Maple St", at: 0.32 },
  { pts: [[262, 60], [258, 220], [252, 400], [246, 700]], w: 27, name: "Oak Ave", at: 0.72, col: "#ffe7a6" },
  { pts: [[-20, 420], [90, 410], [170, 430], [252, 440]], w: 20, name: "Birch Ln", at: 0.45 },
  { pts: [[120, 422], [128, 520], [118, 700]], w: 18, name: "Elm Ct", at: 0.55 },
  { pts: [[252, 560], [320, 548], [380, 560]], w: 18 },
  { pts: [[30, 60], [40, 130], [80, 190]], w: 16 },
];
const distSeg = (p: Pt, a: Pt, b: Pt) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; const t = clamp01(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const distStreets = (p: Pt) => Math.min(...STREETS17.map((s) => { const P = B.smooth(s.pts, false, 6); let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, distSeg(p, P[i - 1], P[i]) - s.w / 2); return d; }));

function mapArt17(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#efe6cf"; g.fillRect(0, 0, W, H);
  // park + pond
  const park = B.blob(318, 600, 70, 52, { seed: 31, wob: 0.06 });
  B.fill(g, park, "#c3e3a2");
  for (let i = 0; i < 9; i++) B.dab(g, 280 + hash(i, 1) * 80, 570 + hash(i, 2) * 60, 7 + hash(i, 3) * 4, 7 + hash(i, 4) * 4, "#9ccc7c", 40 + i);
  const pond = B.blob(78, 300, 40, 26, { seed: 33, wob: 0.07 });
  B.fill(g, pond, "#b6dcf2"); B.outline(g, pond, { w: 1.8, seed: 34, color: "#8ab9d6", k: 0.2 });
  // houses along the streets (skip ones that touch a street)
  let n = 0;
  for (const s of STREETS17) {
    const P = B.smooth(s.pts, false, 4);
    for (let i = 6; i < P.length - 6; i += 9) {
      const a = P[i - 1], b = P[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), ny = Math.cos(ang);
      for (const side of [-1, 1]) {
        const off = s.w / 2 + 16, c: Pt = [P[i][0] + nx * off * side, P[i][1] + ny * off * side];
        if (c[0] < -10 || c[0] > W + 10 || c[1] < 70 || c[1] > H + 10) continue;
        if (distStreets(c) < 9) continue;
        if (Math.hypot(c[0] - PIN17[0], c[1] - PIN17[1]) < 26 || Math.hypot(c[0] - HOME17[0], c[1] - HOME17[1]) < 24) continue;
        if (Math.hypot(c[0] - 318, c[1] - 600) < 70 || Math.hypot(c[0] - 78, c[1] - 300) < 46) continue;
        const hw = 10 + hash(n, 5) * 3, hh = 8 + hash(n, 6) * 2;
        const R = B.rotPts(rect(c[0] - hw, c[1] - hh, hw * 2, hh * 2), ang, c[0], c[1]);
        B.fill(g, B.wobble(B.roundPoly(R, 2), 0.4, 60 + n), "#ddd2b9");
        B.outline(g, B.wobble(B.roundPoly(R, 2), 0.4, 60 + n), { w: 1.2, seed: 61 + n, color: "#b8aa8c", k: 0.2 });
        n++;
      }
    }
  }
  // streets: grey edge, then the white (or yellow) road on top
  for (const s of STREETS17) B.stroke(g, s.pts, { w: s.w + 4, seed: 70 + s.w, color: "#cfc4aa", taper: [0, 0], jit: 0.04 });
  for (const s of STREETS17) B.stroke(g, s.pts, { w: s.w, seed: 80 + s.w, color: s.col ?? "#ffffff", taper: [0, 0], jit: 0.05 });
  // street names along the streets
  for (const s of STREETS17) {
    if (!s.name) continue;
    const P = B.smooth(s.pts, false, 4), i = Math.floor(P.length * (s.at ?? 0.5)), a = P[i - 2], b = P[i + 2];
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    text(g, s.name, P[i][0], P[i][1] + 1, { size: 12.5, color: "#8a7f68", align: "center", rot: ang });
  }
  // the friend's house (pin) + mom's home
  const fh = B.wobble(B.roundPoly(B.rotPts(rect(PIN17[0] - 13, PIN17[1] - 10, 26, 20), 0.12, PIN17[0], PIN17[1]), 2.5), 0.4, 90);
  B.fill(g, fh, "#d5c8ab"); B.outline(g, fh, { w: 1.4, seed: 91, color: "#a8987a", k: 0.2 });
  const hm = B.wobble(B.roundPoly(B.rotPts(rect(HOME17[0] - 13, HOME17[1] - 10, 26, 20), -0.08, HOME17[0], HOME17[1]), 2.5), 0.4, 92);
  B.fill(g, hm, "#ffe2bf"); B.outline(g, hm, { w: 2, seed: 93, color: "#e39a52", k: 0.2 });
  // little roof glyph + "Home"
  B.stroke(g, [[HOME17[0] - 7, HOME17[1] + 1], [HOME17[0], HOME17[1] - 6], [HOME17[0] + 7, HOME17[1] + 1]], { w: 2.2, seed: 94, color: "#d9782e", taper: [0.1, 0.1] });
  text(g, "Home", HOME17[0], HOME17[1] + 22, { size: 14, color: "#c7672a", align: "center", font: HAND });
}
function drawMap17(g: CanvasRenderingContext2D, t: number, W: number, H: number, o: AppOpts) {
  const b = bt(MAP_BEATS, o), k = ctxScale(g);
  g.drawImage(layer("g3-map17", W, H, Math.min(4, Math.ceil(k * 2) / 2), (c) => mapArt17(c, W, H)), 0, 0, W, H);
  // pulse rings under the pin (two staggered, on the ground: flattened)
  for (let j = 0; j < 2; j++) {
    const u = (((t + j * b.pulse / 2) % b.pulse) + b.pulse) % b.pulse / b.pulse;
    ring(g, PIN17[0], PIN17[1], 12 + u * 52, (12 + u * 52) * 0.55, TEAL, 3.2 - u * 1.6, (1 - u) * 0.8, 120 + j);
  }
  B.fill(g, B.blob(PIN17[0], PIN17[1], 9, 5, { seed: 125, wob: 0.05 }), "rgba(31,143,138,0.35)");
  // pin: teardrop + avatar in its head, gentle bob
  const by = Math.sin(t * 0.18) * 2.2, hx = PIN17[0], hy = PIN17[1] - 46 + by;
  const drop = B.wobble(B.smooth([[hx, PIN17[1] - 2 + by * 0.3], [hx - 13, hy + 22], [hx - 27, hy + 2], [hx - 22, hy - 20], [hx, hy - 29], [hx + 22, hy - 20], [hx + 27, hy + 2], [hx + 13, hy + 22]], true, 1), 0.5, 130);
  B.fill(g, drop, TEAL); B.outline(g, drop, { w: 2.6, seed: 131, color: INK, k: 0.3 });
  avatar(g, hx, hy, 21, null);
  // label bubble
  const lab = o.place ?? "Ava's house", lw = textW(g, lab, 17) + 26, ly = hy - 58;
  pill(g, hx - lw / 2, ly, lw, 30, WHITE, { seed: 140, lw: 2.2 });
  B.fill(g, [[hx - 7, ly + 29], [hx + 7, ly + 29], [hx + 1, ly + 38]], WHITE);
  B.stroke(g, [[hx - 7, ly + 30], [hx + 1, ly + 38], [hx + 7, ly + 30]], { w: 2, seed: 141, color: INK, taper: [0.1, 0.1] });
  text(g, lab, hx, ly + 15.5, { size: 17, align: "center" });
  // header
  B.fill(g, rect(-4, -4, W + 8, 82), PAPER2);
  B.stroke(g, [[0, 78], [W * 0.5, 79.5], [W, 78]], { w: 2.4, seed: 150, color: "#d8ccb4", taper: [0, 0] });
  status17(g, W, false, o.clock ?? "8:47");
  text(g, "Family Map", 16, 52, { size: 24, font: DISPLAY, color: TEAL });
  for (let i = 0; i < 3; i++) B.dab(g, W - 40 + i * 9, 52, 2.8, 2.8, INK, 151 + i);
  // Live chip (dot blinks)
  const cx = W - 84, cy = 98;
  pill(g, cx, cy, 68, 28, WHITE, { seed: 160, lw: 2 });
  if (Math.floor(t / b.blink) % 2 === 0) B.dab(g, cx + 16, cy + 14, 5.5, 5.5, "#ff4a3d", 161);
  else B.outline(g, B.blob(cx + 16, cy + 14, 5, 5, { seed: 162, wob: 0.04 }), { w: 1.6, seed: 163, color: "#ff4a3d" });
  text(g, "Live", cx + 41, cy + 14.5, { size: 17, align: "center", color: INK });
  // bottom card
  const y0 = H - 124;
  panel(g, 12, y0, W - 24, 108, 18, WHITE, { lw: 2.6, seed: 170, wob: 0.6 });
  avatar(g, 52, y0 + 54, 27, TEAL);
  text(g, o.kid ?? "Maddie", 92, y0 + 32, { size: 23, font: DISPLAY, color: INK });
  text(g, `At ${o.place ?? "Ava's house"}`, 92, y0 + 59, { size: 19, color: INK });
  text(g, o.since ?? "since 6:12 PM", 92, y0 + 83, { size: 15, color: GREY });
  battery(g, W - 64, y0 + 32, INK, C.green, 0.9);
  text(g, "84%", W - 72, y0 + 33, { size: 14, color: GREY, align: "right" });
}

// ================================================================ story picture (shared by story17 / storyPost)
function partyArt(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#211d44"; g.fillRect(0, 0, W, H);
  // far trees + house roofline
  B.fill(g, B.wobble(B.smooth([[-20, 250], [30, 190], [70, 210], [110, 160], [160, 196], [210, 170], [250, 200], [300, 150], [350, 190], [390, 170], [390, 330], [-20, 330]], true, 2), 3, 200), "#17142f");
  B.fill(g, B.wobble([[230, 330], [230, 230], [300, 196], [390, 236], [390, 330]], 1.5, 201), "#2a2550");
  B.fill(g, rrect(262, 262, 36, 30, 3, 202, 0.5), "#ffcf7a");                       // lit window
  B.stroke(g, [[280, 262], [280, 292]], { w: 2.2, seed: 203, color: "#2a2550", taper: [0, 0] });
  // fence
  for (let i = 0; i < 16; i++) {
    const x = -10 + i * 25, P = B.wobble([[x, 360], [x + 3, 318], [x + 11, 310], [x + 20, 318], [x + 22, 360]], 0.6, 210 + i);
    B.fill(g, P, i % 2 ? "#4b3f63" : "#463b5d"); B.outline(g, P, { w: 1.6, seed: 230 + i, color: "#1a1530", k: 0.2 });
  }
  B.fill(g, rect(-10, 356, W + 20, H), "#2f3d33");                                  // lawn at night
  // background teens (dancing), darkened by the night
  const teens: [string, string, number, number, number, number][] = [["womanBlonde", "party", 52, 362, 0.48, 1], ["manYoung", "casual", 300, 368, 0.5, 0], ["womanBun", "party", 128, 376, 0.44, 0], ["manDark", "party", 236, 372, 0.46, 1]];
  teens.forEach(([id, outfit, x, y, s, fr], i) => {
    g.save(); g.translate(x - 150 * s, y - 500 * s + 150); g.scale(s, s);
    EXTRAS.drawExtra(g, { id, outfit, pose: "raiseHand", frame: fr, expr: "happy", seed: 30 + i, colors: undefined });
    g.restore();
  });
  g.fillStyle = "rgba(24,20,56,0.42)"; g.fillRect(0, 300, W, H - 300);
}
/** string lights: catenaries of warm bulbs with flat halo dabs (twinkle per frame) */
function stringLights(g: CanvasRenderingContext2D, t: number, W: number) {
  const lines: [Pt, Pt, number][] = [[[-20, 90], [W + 20, 120], 70], [[-20, 190], [W + 20, 150], 60]];
  lines.forEach(([a, b2, sag], li) => {
    const P: Pt[] = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; P.push([lerp(a[0], b2[0], u), lerp(a[1], b2[1], u) + sag * 4 * u * (1 - u)]); }
    B.stroke(g, P, { w: 2.2, seed: 300 + li, color: "#0d0b1c", taper: [0, 0] });
    for (let i = 1; i < 24; i += 2) {
      const [x, y] = P[i], tw = 0.75 + 0.25 * Math.sin(t * 0.35 + i * 1.7 + li);
      g.save(); g.globalAlpha = 0.22 * tw; B.dab(g, x, y + 7, 17, 17, "#ffd98a", 310 + i); g.restore();
      g.save(); g.globalAlpha = 0.35 * tw; B.dab(g, x, y + 7, 9.5, 9.5, "#fff0c2", 330 + i); g.restore();
      B.dab(g, x, y + 7, 4.6, 5.6, i % 6 === 1 ? "#ffb35c" : "#ffe7a0", 350 + i);
    }
  });
}
/** the girl dancing to the camera (character style, two poses alternating on the beat; cached per pose + resolution) */
function dancer(g: CanvasRenderingContext2D, step: number, W: number) {
  const gen = genOf("z"), hb = STYLE.headBox(gen), s = 92 / hb.r;
  const tier = Math.min(8, Math.max(1, Math.ceil(ctxScale(g) * s * 2) / 2));
  const side = step % 2, expr = step % 4 < 2 ? "laugh" : "happy";
  const cv = layer(`g3-dancer-${side}-${expr}`, 300, 520, tier, (c) => {
    if (side) { c.translate(300, 0); c.scale(-1, 1); }
    STYLE.drawCharacter(c, gen, { pose: "point", expr, seed: 2, look: 0 });
  });
  const bob = [0, 7, 2, 9][step % 4], tilt = [-0.05, 0.03, 0.05, -0.03][step % 4];
  const hx = side ? 300 - hb.cx : hb.cx;
  g.save();
  g.translate(W / 2, 318 + bob); g.rotate(tilt); g.scale(s, s); g.translate(-hx, -hb.cy);
  g.drawImage(cv, 0, 0, 300, 520);
  g.restore();
}
/** the story selfie drawn with an extras kid (video 03: the 13-year-old Gen Z girl, kidZ in kid17) */
function dancerExtra(g: CanvasRenderingContext2D, step: number, W: number, id: string, outfit: string) {
  const side = step % 2, expr = step % 4 < 2 ? "grin" : "happy", fr = side;
  const hb = EXTRAS.extraInfo(id, "danceSelfie", fr).head, s = 92 / hb.r;
  const tier = Math.min(8, Math.max(1, Math.ceil(ctxScale(g) * s * 2) / 2));
  const cv = layer(`g3-dancerx-${id}-${outfit}-${fr}-${expr}`, 300, 520, tier, (c) => {
    EXTRAS.drawExtra(c, { id, outfit, pose: "danceSelfie", frame: fr, expr, look: 0 });
  });
  const bob = [0, 7, 2, 9][step % 4], tilt = [-0.05, 0.03, 0.05, -0.03][step % 4];
  g.save();
  g.translate(W / 2, 318 + bob); g.rotate(tilt); g.scale(s, s); g.translate(-hb.cx, -hb.cy);
  g.drawImage(cv, 0, 0, 300, 520);
  g.restore();
}
/** the whole snapshot (background cached; lights + girl per frame) */
function storyPicture(g: CanvasRenderingContext2D, t: number, W: number, H: number, o: AppOpts, step: number) {
  const k = ctxScale(g);
  g.drawImage(layer("g3-party", W, H, Math.min(4, Math.ceil(k * 2) / 2), (c) => partyArt(c, W, H)), 0, 0, W, H);
  stringLights(g, t, W);
  if (o.dancer) o.dancer(g, step); else if (o.dancerId) dancerExtra(g, step, W, o.dancerId, o.dancerOutfit ?? "kid17"); else dancer(g, step, W);
}

// ================================================================ story17
function drawStory17(g: CanvasRenderingContext2D, t: number, W: number, H: number, o: AppOpts) {
  const b = bt(STORY_BEATS, o), step = Math.floor(t / b.step);
  storyPicture(g, t, W, H, o, step);
  // top shade band so the chrome reads (flat, translucent)
  g.fillStyle = "rgba(10,8,26,0.28)"; g.fillRect(0, 0, W, 76);
  // progress: 3 segments, first done, second filling
  const segs = 3, x0 = 8, gap = 5, sw = (W - x0 * 2 - gap * (segs - 1)) / segs, fillU = clamp01(b.seg0 / 100 + t / b.seg);
  for (let i = 0; i < segs; i++) {
    const x = x0 + i * (sw + gap);
    B.stroke(g, [[x, 9], [x + sw, 9]], { w: 3.4, seed: 400 + i, color: "rgba(255,255,255,0.42)", taper: [0, 0], jit: 0.05 });
    const u = i === 0 ? 1 : i === 1 ? fillU : 0;
    if (u > 0.01) B.stroke(g, [[x, 9], [x + sw * u, 9]], { w: 3.4, seed: 410 + i, color: WHITE, taper: [0, 0], jit: 0.05 });
  }
  avatar(g, 30, 40, 17, "#ffc93a");
  text(g, o.user ?? "maddie.k", 56, 39, { size: 18, color: WHITE, ink: "rgba(10,8,26,0.55)", lw: 2.2 });
  text(g, "now", 64 + textW(g, o.user ?? "maddie.k", 18), 40, { size: 15, color: "rgba(255,255,255,0.8)" });
  for (let i = 0; i < 3; i++) B.dab(g, W - 50 + i * 7, 40, 2.4, 2.4, WHITE, 420 + i);
  B.stroke(g, [[W - 22, 32], [W - 10, 46]], { w: 2.8, seed: 425, color: WHITE, taper: [0.1, 0.1] });
  B.stroke(g, [[W - 10, 32], [W - 22, 46]], { w: 2.8, seed: 426, color: WHITE, taper: [0.1, 0.1] });
  // reply bar
  const ry = H - 58;
  pill(g, 12, ry, W - 110, 40, "rgba(10,8,26,0.25)", { ink: "rgba(255,255,255,0.9)", lw: 2, seed: 430 });
  text(g, "Send message", 30, ry + 20.5, { size: 17, color: "rgba(255,255,255,0.92)" });
  // heart + paper plane
  const hx = W - 76, hy = ry + 20;
  B.outline(g, B.wobble(B.smooth([[hx, hy + 10], [hx - 12, hy - 1], [hx - 10, hy - 10], [hx - 3, hy - 11], [hx, hy - 6], [hx + 3, hy - 11], [hx + 10, hy - 10], [hx + 12, hy - 1]], true, 1), 0.4, 440), { w: 2.4, seed: 441, color: WHITE });
  const px = W - 34, py = ry + 20;
  B.outline(g, [[px - 13, py - 2], [px + 13, py - 12], [px + 4, py + 13], [px, py + 2]], { w: 2.4, seed: 442, color: WHITE, k: 0.2 });
}

// ================================================================ storyPost
/** where the thumb tip is (design units) at local frame t, and how hard it presses */
export function postThumbAt(t: number, W: number, H: number, o?: AppOpts) {
  const b = bt(POST_BEATS, o), hit: Pt = [74, H - 46], off: Pt = [W + 120, H + 160];
  if (t < b.thumbIn) return { x: off[0], y: off[1], press: 0, vis: false };
  if (t < b.press) { const u = easeOut((t - b.thumbIn) / (b.press - b.thumbIn)); return { x: lerp(off[0], hit[0], u), y: lerp(off[1], hit[1], u), press: 0, vis: true }; }
  if (t < b.release) return { x: hit[0], y: hit[1], press: 1, vis: true };
  const u = easeIn((t - b.release) / 9);
  return { x: lerp(hit[0], off[0], u), y: lerp(hit[1], off[1], u), press: 0, vis: u < 1 };
}
function drawStoryPost(g: CanvasRenderingContext2D, t: number, W: number, H: number, o: AppOpts) {
  const b = bt(POST_BEATS, o), ax = 46, ay = H - 46;
  const fly = clamp01((t - b.fly) / b.flyDur), fe = easeIn(fly);
  // behind: the live camera view (same yard, darker) once the snapshot starts to fly
  if (fly > 0) {
    storyPicture(g, t, W, H, o, Math.floor(t / 9) + 1);
    g.fillStyle = "rgba(8,6,20,0.45)"; g.fillRect(0, 0, W, H);
  }
  // the snapshot (frozen dance step), shrinking into the avatar
  if (fly < 1) {
    const sc = lerp(1, 0.07, fe), cx = lerp(W / 2, ax, fe), cy = lerp(H / 2, ay, fe);
    g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-W / 2, -H / 2);
    if (fly > 0) { g.beginPath(); g.rect(0, 0, W, H); g.clip(); }
    storyPicture(g, Math.min(t, b.fly), W, H, o, 1);
    if (fly > 0) { B.outline(g, rrect(2, 2, W - 4, H - 4, 22, 500, 0.4), { w: 8, seed: 501, color: WHITE, k: 0.2 }); }
    g.restore();
  }
  if (fly === 0) {
    // editor chrome: close, tools
    B.stroke(g, [[18, 30], [36, 48]], { w: 3.4, seed: 510, color: WHITE, taper: [0.1, 0.1] });
    B.stroke(g, [[36, 30], [18, 48]], { w: 3.4, seed: 511, color: WHITE, taper: [0.1, 0.1] });
    text(g, "Aa", W - 112, 40, { size: 24, font: DISPLAY, color: WHITE, ink: "rgba(10,8,26,0.5)", lw: 2 });
    const sx = W - 64, sy = 40; // sticker smiley
    B.outline(g, B.blob(sx, sy, 12, 12, { seed: 512, wob: 0.03 }), { w: 2.6, seed: 513, color: WHITE });
    B.dab(g, sx - 4, sy - 3, 1.8, 2.2, WHITE, 514); B.dab(g, sx + 4, sy - 3, 1.8, 2.2, WHITE, 515);
    B.stroke(g, B.arcPts(sx, sy + 1, 6, 5, 0.2 * Math.PI, 0.8 * Math.PI, 8), { w: 2, seed: 516, color: WHITE, taper: [0.2, 0.2] });
    B.stroke(g, [[W - 34, 52], [W - 20, 28]], { w: 3, seed: 517, color: WHITE, taper: [0.4, 0.05] });   // pen
  }
  // bottom: "Your story" (pressed) + "Send to"
  const pr = t >= b.press && t < b.release ? 1 : 0, bs = pr ? 0.93 : 1;
  g.save(); g.translate(ax + 52, ay); g.scale(bs, bs); g.translate(-(ax + 52), -ay);
  pill(g, ax - 32, ay - 26, 150, 52, pr ? "#fff3b8" : WHITE, { seed: 520, lw: 2.4 });
  avatar(g, ax, ay, 19, "#ffc93a");
  text(g, "Your story", ax + 26, ay + 1, { size: 18, color: INK });
  g.restore();
  // ring filling around the avatar while it uploads
  const ru = clamp01((t - b.ring) / b.ringDur);
  if (ru > 0 && ru < 1) B.stroke(g, B.arcPts(ax, ay, 25, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ru, Math.max(3, Math.round(40 * ru))), { w: 4.4, seed: 530, color: TEAL, taper: [0, 0] });
  pill(g, W - 132, ay - 24, 118, 48, "#ffc93a", { seed: 540, lw: 2.4 });
  text(g, "Send to", W - 104, ay + 1, { size: 18, color: INK });
  B.stroke(g, [[W - 36, ay - 8], [W - 28, ay], [W - 36, ay + 8]], { w: 2.8, seed: 541, color: INK, taper: [0.1, 0.1] });
  // toast
  if (t >= b.done) {
    const u = pop((t - b.done) / 8), tw = 190;
    g.save(); g.translate(W / 2, H * 0.2); g.scale(u, u);
    panel(g, -tw / 2, -26, tw, 52, 26, WHITE, { lw: 2.6, seed: 550 });
    B.dab(g, -tw / 2 + 28, 0, 14, 14, TEAL, 551); check(g, -tw / 2 + 28, 0, 15, WHITE, 552);
    text(g, "Posted!", 14, 1, { size: 22, font: DISPLAY, color: INK, align: "center" });
    g.restore();
  }
}

// ================================================================ tracker26
const ROOF26: Pt = [196, 292];     // the dot: exactly on the roof ridge area
function trackerArt26(g: CanvasRenderingContext2D, W: number, H: number) {
  // lawn with mow stripes
  g.fillStyle = "#9fcf72"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) if (i % 2) B.fill(g, B.wobble(rect(-10, 40 + i * 44, W + 20, 44), 1, 600 + i), "#a8d67b");
  // street + sidewalk + curb (bottom of the map)
  B.fill(g, B.wobble(rect(-10, 470, W + 20, 26), 0.8, 620), "#e6e2d8");
  B.fill(g, B.wobble(rect(-10, 498, W + 20, 120), 0.8, 621), "#c4c0b8");
  for (let i = 0; i < 6; i++) B.stroke(g, [[i * 80 - 10, 556], [i * 80 + 30, 556]], { w: 3.5, seed: 622 + i, color: "#f2ead2", taper: [0.05, 0.05] });
  // driveway
  B.fill(g, B.wobble([[262, 360], [318, 360], [326, 498], [254, 498]], 0.8, 630), "#dcd6cb");
  // big tree crown (top-left) with its flat shadow
  B.fill(g, B.blob(92, 146, 78, 70, { seed: 640, wob: 0.09 }), "rgba(40,80,30,0.35)");
  const crown = B.blob(78, 130, 76, 68, { seed: 641, wob: 0.1 });
  B.fill(g, crown, "#5f9e48");
  for (let i = 0; i < 7; i++) B.dab(g, 50 + hash(i, 7) * 60, 104 + hash(i, 8) * 56, 16 + hash(i, 9) * 8, 14 + hash(i, 10) * 8, i % 2 ? "#6fae55" : "#548f3f", 650 + i);
  B.outline(g, crown, { w: 2.2, seed: 660, color: "#3b6b2c", k: 0.3 });
  // neighbours' roofs at the edges
  B.fill(g, B.wobble(rect(-60, 250, 90, 120), 1, 670), "#9a8e86"); B.fill(g, B.wobble(rect(352, 230, 90, 130), 1, 671), "#8f8a95");
  // house shadow
  B.fill(g, B.wobble(rect(112, 238, 186, 124), 1, 680), "rgba(40,60,30,0.32)");
  // main hip roof: 4 faces (top lit, bottom face with solar panels)
  const x0 = 100, y0 = 226, x1 = 288, y1 = 350, rx0 = 150, rx1 = 238, ry = (y0 + y1) / 2;
  const top: Pt[] = [[x0, y0], [x1, y0], [rx1, ry], [rx0, ry]], bot: Pt[] = [[rx0, ry], [rx1, ry], [x1, y1], [x0, y1]];
  const lft: Pt[] = [[x0, y0], [rx0, ry], [x0, y1]], rgt: Pt[] = [[x1, y0], [x1, y1], [rx1, ry]];
  B.fill(g, B.wobble(top, 0.5, 690), "#8a7d76"); B.fill(g, B.wobble(bot, 0.5, 691), "#776b66");
  B.fill(g, B.wobble(lft, 0.5, 692), "#6e635e"); B.fill(g, B.wobble(rgt, 0.5, 693), "#958982");
  // shingle rows (short brush dashes)
  for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) {
    const y = y0 + 8 + r * 10; if (y > ry - 4) continue;
    const x = x0 + 20 + c * 19 + (r % 2) * 9; if (x < x0 + (y - y0) * 0.75 + 6 || x > x1 - (y - y0) * 0.75 - 12) continue;
    B.stroke(g, [[x, y], [x + 11, y]], { w: 1.3, seed: 700 + r * 9 + c, color: "#6f645e", taper: [0.2, 0.2] });
  }
  // solar panels on the lower face: 2 rows x 4
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const px = 152 + c * 22, py = ry + 9 + r * 26;
    B.fill(g, rrect(px, py, 20, 24, 1.5, 760 + r * 4 + c, 0.3), "#2d3a5c");
    B.stroke(g, [[px + 10, py + 2], [px + 10, py + 22]], { w: 1, seed: 770 + c, color: "#5b6b92", taper: [0, 0] });
    B.stroke(g, [[px + 2, py + 12], [px + 18, py + 12]], { w: 1, seed: 780 + r, color: "#5b6b92", taper: [0, 0] });
  }
  // ridge + hips
  for (const [a, c] of [[[rx0, ry], [rx1, ry]], [[x0, y0], [rx0, ry]], [[x0, y1], [rx0, ry]], [[x1, y0], [rx1, ry]], [[x1, y1], [rx1, ry]]] as [Pt, Pt][]) B.stroke(g, [a, c], { w: 2.6, seed: 790 + a[0], color: "#5e534f", taper: [0.1, 0.1] });
  B.outline(g, B.wobble([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.5, 795), { w: 2.6, seed: 796, color: INK, k: 0.3 });
  // garage wing (right, lower)
  const g0: Pt[] = [[288, 268], [338, 268], [338, 362], [288, 362]];
  B.fill(g, B.wobble(g0, 0.5, 800), "#8f8279"); B.stroke(g, [[313, 272], [313, 358]], { w: 2.2, seed: 801, color: "#5e534f", taper: [0.1, 0.1] });
  B.outline(g, B.wobble(g0, 0.5, 802), { w: 2.4, seed: 803, color: INK, k: 0.3 });
  // porch roof + walk to the sidewalk
  B.fill(g, B.wobble(rect(168, 350, 58, 18), 0.5, 810), "#a39189");
  B.fill(g, B.wobble(rect(188, 368, 16, 102), 0.5, 811), "#dcd6cb");
}
function drawTracker26(g: CanvasRenderingContext2D, t: number, W: number, H: number, o: AppOpts) {
  const b = bt(MAP_BEATS, { beats: { pulse: 36, ...(o.beats ?? {}) } } as AppOpts), k = ctxScale(g);
  g.drawImage(layer("g3-tracker26", W, H, Math.min(4, Math.ceil(k * 2) / 2), (c) => trackerArt26(c, W, H)), 0, 0, W, H);
  const [dx, dy] = ROOF26;
  // soft pulse rings (two staggered) + a faint accuracy disc
  g.save(); g.globalAlpha = 0.16; B.fill(g, B.blob(dx, dy, 40, 40, { seed: 820, wob: 0.03 }), BLUE); g.restore();
  for (let j = 0; j < 2; j++) {
    const u = (((t + j * b.pulse / 2) % b.pulse) + b.pulse) % b.pulse / b.pulse;
    ring(g, dx, dy, 28 + u * 62, 28 + u * 62, BLUE, 3.4 - u * 1.8, (1 - u) * 0.7, 830 + j);
  }
  // the dot: white disc, blue core, backpack icon
  const disc = B.blob(dx, dy, 25, 25, { seed: 840, wob: 0.025 });
  B.fill(g, disc, WHITE); B.outline(g, disc, { w: 2.6, seed: 841, color: INK, k: 0.3 });
  B.fill(g, B.blob(dx, dy, 19.5, 19.5, { seed: 842, wob: 0.03 }), BLUE);
  backpackIcon(g, dx, dy + 1, 1, WHITE, BLUE);
  // label
  const lab = o.item ?? "Backpack", lw = textW(g, lab, 25, DISPLAY) + 32, ly = dy - 80;
  pill(g, dx - lw / 2, ly, lw, 42, WHITE, { seed: 850, lw: 2.4 });
  B.fill(g, [[dx - 9, ly + 41], [dx + 9, ly + 41], [dx + 1, ly + 52]], WHITE);
  B.stroke(g, [[dx - 9, ly + 42], [dx + 1, ly + 52], [dx + 9, ly + 42]], { w: 2.2, seed: 851, color: INK, taper: [0.1, 0.1] });
  text(g, lab, dx, ly + 22, { size: 25, align: "center", font: DISPLAY, color: INK });
  // top: back pill
  pill(g, 16, 58, 104, 40, WHITE, { seed: 860, lw: 2.2 });
  B.stroke(g, [[40, 70], [32, 78], [40, 86]], { w: 3, seed: 861, color: INK, taper: [0.1, 0.1] });
  text(g, "Items", 52, 79, { size: 20, color: INK });
  status26(g, W, false, o.clock ?? "7:21");
  // bottom sheet
  const sy = H - 302;
  B.fill(g, B.wobble(B.roundPoly([[0, sy], [W, sy], [W, H + 40], [0, H + 40]], [30, 30, 0, 0]), 0.6, 870), WHITE);
  B.stroke(g, [[0, sy + 2], [W, sy + 2]], { w: 2, seed: 871, color: "#e4ded2", taper: [0, 0] });
  B.stroke(g, [[W / 2 - 22, sy + 14], [W / 2 + 22, sy + 14]], { w: 5, seed: 872, color: "#cfc8bb", taper: [0.1, 0.1] });
  B.fill(g, B.blob(56, sy + 64, 28, 28, { seed: 873, wob: 0.025 }), BLUE);
  backpackIcon(g, 56, sy + 65, 1.25, WHITE, BLUE);
  text(g, lab, 100, sy + 52, { size: 30, font: DISPLAY, color: INK });
  text(g, "At home  ·  40 ft", 100, sy + 84, { size: 19, color: GREY });
  // the gag line, with a marker swipe under the date
  const lm = `Last moved: ${o.lastMoved ?? "Dec 25"}`, lx = 26, lyy = sy + 136;
  const dw = textW(g, o.lastMoved ?? "Dec 25", 30, DISPLAY), lwid = textW(g, lm, 30, DISPLAY);
  B.stroke(g, [[lx + 30 + lwid - dw - 4, lyy + 7], [lx + 30 + lwid + 6, lyy + 5]], { w: 20, seed: 880, color: "rgba(255,214,58,0.6)", taper: [0.05, 0.08] });
  clockIcon(g, lx + 1, lyy, 12);
  text(g, lm, lx + 30, lyy + 2, { size: 30, font: DISPLAY, color: INK });
  // buttons
  pill(g, 24, sy + 176, 162, 56, BLUE, { seed: 890, lw: 2.4 });
  text(g, "Ring it", 105, sy + 205, { size: 22, font: DISPLAY, color: WHITE, align: "center" });
  pill(g, 204, sy + 176, 162, 56, "#efe9dd", { seed: 891, lw: 2.4 });
  text(g, "Share", 285, sy + 205, { size: 22, font: DISPLAY, color: INK, align: "center" });
  homeBar(g, W, H, false);
}
function backpackIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number, col: string, bg: string) {
  const body = B.wobble(B.roundPoly([[x - 9 * s, y - 6 * s], [x + 9 * s, y - 6 * s], [x + 10 * s, y + 11 * s], [x - 10 * s, y + 11 * s]], 4 * s), 0.3, 900);
  B.fill(g, body, col);
  B.stroke(g, B.arcPts(x, y - 6 * s, 5 * s, 5 * s, Math.PI, Math.PI * 2, 10), { w: 2.4 * s, seed: 901, color: col, taper: [0, 0] });
  B.fill(g, rrect(x - 6 * s, y + 2 * s, 12 * s, 6 * s, 2 * s, 902, 0.2), bg);
}
function clockIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  B.outline(g, B.blob(x + r, y, r, r, { seed: 910, wob: 0.03 }), { w: 2.2, seed: 911, color: INK });
  B.stroke(g, [[x + r, y - r * 0.6], [x + r, y], [x + r * 1.5, y + r * 0.25]], { w: 2, seed: 912, color: INK, taper: [0.1, 0.1] });
}

// ================================================================ entry points
/** draw one screen on a context pre-scaled to the design units W x H */
export function drawApp(g: CanvasRenderingContext2D, screen: AppScreen, t: number, W: number, H: number, o: AppOpts = {}) {
  g.save();
  g.lineJoin = "round"; g.lineCap = "round";
  try {
    if (screen === "off") { g.fillStyle = "#050507"; g.fillRect(0, 0, W, H); return; }
    if (screen === "map17") drawMap17(g, t, W, H, o);
    else if (screen === "story17") drawStory17(g, t, W, H, o);
    else if (screen === "storyPost") drawStoryPost(g, t, W, H, o);
    else if (screen === "tracker26") drawTracker26(g, t, W, H, o);
  } finally { g.restore(); }
}
/** a texture key that changes only when the picture does */
export function appKey(screen: AppScreen, t: number, o: AppOpts = {}) {
  const f = Math.floor(t);
  const oo = { ...o, dancer: o.dancer ? "fn" : undefined };
  return `${screen}|${screen === "off" ? 0 : f}|${JSON.stringify(oo)}`;
}
