// Video 02 shared screen overlays: DOM on top of the 3D canvas, timed in absolute frames (useCurrentFrame), drawn with
// the brush kit (characters/brush.js) in the channel fonts. Each drawing is made once per distinct look in a layout
// effect (runs before the frame is captured) and animated with CSS transforms; only the clock hands, the static noise,
// the impact specks and the ink wipe are redrawn per frame. Put them in a shot's `overlay` or in <Shots overlay>.
//
//   WORLDS[id]       per world (id = GenId: boomer | x | millennial | z | alpha): look, title, years, clock time, palette
//   <WorldTitle>     opening title of a world: brush panel styled per world, slam-in 6 f, years tag pops at +3, exit 5 f.
//                    Panel centred at y (default 600, spans ~370-830); keep it on screen >= 30 f (readable in 1 s).
//   <Clock>          top-right clock tag (right edge x 1040, y 180-304): hands spin from `from` to `time` (fast turns =
//                    time passing), digits flip when the hands land, accent colour of the world. First one pops in
//                    (7 f); hand-over: <Clock until={cut} exit={false}/> then <Clock at={cut} from="8 AM" .../>.
//   <LawStamp>       rubber-stamp headline: "KICKER: HEADLINE" (e.g. "NEW LAW: IT'S 1985"), paper slip + ink imprint,
//                    slams in 5 f with shake + flying specks, holds, leaves in 5 f. Centred at (540, 760) by default.
//                    Variants law (red) / passed (green) / rejected (crimson) / mental (violet). stampKick(at) = camera kick.
//   <WorldSwitch>    "channel switch" over a hard cut at `at`: 8 frames of TV static centred on the cut (cut hidden
//                    under full static at at-2..at), tinted with the incoming world; kind "ink" = a paper brush wipe.
//   <Stripes>        hook: five horizontal bands (384 px each), each an <OffthreadVideo> clip or React children laid out
//                    as a 1080x1920 frame (focusY = which source row sits at the band centre), per-band flicker /
//                    static / blackout / "out" schedule, hand-drawn ink dividers. ominous(start) = "one by one" schedule.
//
// How a video uses <Stripes> (hook 0-5 s and the loop at the end):
//   1. Render one clip per world: a normal 1080x1920 composition of that world's White House + president with a slow
//      camera move, framed so the subject sits in rows ~770-1150 (the band window at focusY 960), 150-180 frames,
//      `npx remotion render ... --codec=h264 --muted` into app/public/<video>/hook/<world>.mp4 (half size is fine:
//      the band shows the frame at 1x width, so render at --scale=1 for sharpness, or 0.75 to save time).
//   2. In the hook shot's overlay (or <Shots overlay>):
//        <Stripes at={0} until={tl.at("destroys>")+20}
//          bands={["boomer","x","millennial","z","alpha"].map((w) => ({ src: staticFile(`gen02/hook/${w}.mp4`) }))}
//          flicker={ominous(tl.at("destroys"), { gap: 5 })} />
//      The canvas under it can be a cheap empty shot (bands are opaque); the clips start at the Stripes' `at`
//      (`startFrom` skips into a clip). For the loop at the end, mount the same element again at the cut frame.
//   3. A band can be live React instead of a clip: { children: <MyPainting/>, focusY: 700, drift: [0.4, 0] }.
//      Five live WebGL canvases at once are slow; prefer clips for 3D.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, useCurrentFrame } from "remotion";
import * as BRUSH_MOD from "../../../characters/brush.js";
import { DISPLAY, HAND } from "./fonts";
import { INK, PAPER, backOut } from "./labels";
import type { GenId } from "./cast";
import type { LookName } from "./looks";
import type { Kick } from "./camera";

export { VhsTune, VhsEffect, VHS_DEFAULT, VHS_LOOKS } from "./vhs";
export type { VhsOptions } from "./vhs";

type Pt = [number, number];
type Brush = {
  rng: (seed: number) => () => number;
  wobble: (pts: Pt[], amp: number, seed: number, closed?: boolean, oct?: number[]) => Pt[];
  roundPoly: (pts: Pt[], r: number | number[], step?: number) => Pt[];
  blob: (cx: number, cy: number, a: number, b: number, o?: Record<string, unknown>) => Pt[];
  rotPts: (pts: Pt[], a: number, cx: number, cy: number) => Pt[];
  movePts: (pts: Pt[], dx: number, dy: number) => Pt[];
  scalePts: (pts: Pt[], k: number | [number, number], cx: number, cy: number) => Pt[];
  fill: (g: CanvasRenderingContext2D, pts: Pt[], color: string, dx?: number, dy?: number) => void;
  outline: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  stroke: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  dab: (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, seed?: number, rot?: number, wob?: number) => void;
  clip: (g: CanvasRenderingContext2D, pts: Pt[], fn: () => void) => void;
  mix: (a: string, b: string, t: number) => string;
};
const BR = BRUSH_MOD as unknown as Brush;

// ---------------- worlds ----------------
export type WorldId = GenId;
export type WorldStyle = {
  id: WorldId; look: LookName; name: string; years: string; time: string;
  accent: string;                 // clock rim + digits, switch tint
  paper: string; ink: string;     // title panel fill and its ink
  fill: string; fill2?: string;   // title letters (line 1 / line 2)
  shadow: string;                 // flat letter shadow
  tag: string; tagInk: string;    // years tag
  burst: string;                  // impact lines
  tilt: number;                   // title tilt (deg)
};
export const WORLDS: Record<WorldId, WorldStyle> = {
  boomer: { id: "boomer", look: "era70s", name: "BOOMERS' AMERICA", years: "1946–1964", time: "8 AM", accent: "#d9621f",
    paper: "#f5e3c0", ink: "#3a2212", fill: "#e2622a", shadow: "#7a3b1c", tag: "#f0b43c", tagInk: "#3a2212", burst: "#3a2212", tilt: -2 },
  x: { id: "x", look: "vhs80s", name: "GEN X'S AMERICA", years: "1965–1980", time: "11 AM", accent: "#ff2fa8",
    paper: "#1b1040", ink: "#0d0820", fill: "#d9f3ff", fill2: "#ff6fcf", shadow: "#2fe6ff", tag: "#2fe6ff", tagInk: "#160c38", burst: "#2fe6ff", tilt: -3 },
  millennial: { id: "millennial", look: "wellness", name: "MILLENNIALS' AMERICA", years: "1981–1996", time: "2 PM", accent: "#6f8f66",
    paper: "#f6eee3", ink: "#4f3d32", fill: "#dc7e66", shadow: "#b9c9ad", tag: "#c3d1b6", tagInk: "#4c3c32", burst: "#7d6656", tilt: -1.5 },
  z: { id: "z", look: "neonZ", name: "GEN Z'S AMERICA", years: "1997–2012", time: "6 PM", accent: "#b23cff",
    paper: "#1c0b33", ink: "#12061f", fill: "#ff5fd2", fill2: "#c79bff", shadow: "#7a2cff", tag: "#ff5fd2", tagInk: "#1c0b33", burst: "#ff5fd2", tilt: -3.5 },
  alpha: { id: "alpha", look: "game", name: "GEN ALPHA'S AMERICA", years: "2013–2024", time: "9 PM", accent: "#2f9e2a",
    paper: "#8b5a2b", ink: "#1d1a2e", fill: "#ffd23a", shadow: "#1d1a2e", tag: "#5ecb3e", tagInk: "#1d1a2e", burst: "#1d1a2e", tilt: -2.5 },
};
/** worlds in story order (hook bands top to bottom) */
export const WORLD_ORDER: WorldId[] = ["boomer", "x", "millennial", "z", "alpha"];

// ---------------- drawing helpers ----------------
const dprOf = () => (typeof window !== "undefined" ? Math.max(1, window.devicePixelRatio || 1) : 1);
type Draw = (g: CanvasRenderingContext2D) => void;
/** a canvas of w x h CSS px drawn in design units by draw(); redrawn only when `id` changes */
const Paint: React.FC<{ w: number; h: number; id: string; draw: Draw; style?: React.CSSProperties }> = ({ w, h, id, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const dr = useRef(draw);
  dr.current = draw;
  const dpr = dprOf();
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    dr.current(g);
  }, [id, dpr, w, h]);
  return <canvas ref={ref} width={Math.ceil(w * dpr)} height={Math.ceil(h * dpr)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, ...style }} />;
};
/** a fixed pw x ph pixel buffer (noise) stretched to w x h CSS px; draw(img) fills the ImageData */
const PixelPaint: React.FC<{ pw: number; ph: number; w: number; h: number; id: string; draw: (img: ImageData) => void; style?: React.CSSProperties }> = ({ pw, ph, w, h, id, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const dr = useRef(draw);
  dr.current = draw;
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d")!;
    const img = g.createImageData(pw, ph);
    dr.current(img);
    g.putImageData(img, 0, 0);
  }, [id, pw, ph]);
  return <canvas ref={ref} width={pw} height={ph} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, imageRendering: "pixelated", ...style }} />;
};

let mctx: CanvasRenderingContext2D | null = null;
const measure = (font: string, s: string) => {
  if (!mctx) mctx = document.createElement("canvas").getContext("2d")!;
  mctx.font = font;
  return mctx.measureText(s).width;
};
const fD = (px: number) => `${px}px "${DISPLAY}"`;
const fH = (px: number) => `${px}px "${HAND}"`;

type LineOpts = {
  hand?: boolean; fill: string; bands?: [number, number, string][];   // bands: [y0, y1, colour] in em from the line centre
  ink?: string; inkW?: number; shadow?: string; sdx?: number; sdy?: number; seed?: number; jit?: number; track?: number; dy?: number;
};
/** width of a text line laid out by inkLine */
const lineW = (text: string, size: number, o: { hand?: boolean; track?: number } = {}) => {
  const font = (o.hand ? fH : fD)(size), tr = (o.track ?? -0.015) * size, cs = [...text];
  return cs.reduce((a, ch) => a + measure(font, ch), 0) + tr * (cs.length - 1);
};
const fit = (text: string, maxW: number, maxSize: number, o: { hand?: boolean; track?: number } = {}) =>
  Math.min(maxSize, (maxSize * maxW) / Math.max(1, lineW(text, maxSize, o)));
/** hand-inked text line centred at (cx, cy): seeded per-glyph tilt and bob, flat offset shadow, two ink passes, fill */
function inkLine(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number, o: LineOpts) {
  const font = (o.hand ? fH : fD)(size), tr = (o.track ?? -0.015) * size;
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.miterLimit = 2;
  const cs = [...text], ws = cs.map((ch) => measure(font, ch));
  const W = ws.reduce((a, b) => a + b, 0) + tr * (cs.length - 1);
  const r = BR.rng(o.seed ?? 1), jit = o.jit ?? 1, y = cy + (o.dy ?? 0.06) * size;
  let x = cx - W / 2;
  const gl = cs.map((ch, i) => { const c = { ch, x: x + ws[i] / 2, rot: (r() - 0.5) * 0.08 * jit, dy: (r() - 0.5) * size * 0.05 * jit }; x += ws[i] + tr; return c; });
  const each = (fn: (ch: string) => void) => { for (const c of gl) { if (c.ch === " ") continue; g.save(); g.translate(c.x, y + c.dy); g.rotate(c.rot); fn(c.ch); g.restore(); } };
  const iw = o.inkW ?? size * 0.11, ink = o.ink ?? INK;
  if (o.shadow) {
    const sx = o.sdx ?? size * 0.045, sy = o.sdy ?? size * 0.065;
    g.fillStyle = o.shadow; g.strokeStyle = o.shadow; g.lineWidth = iw;
    each((ch) => { if (iw > 0) g.strokeText(ch, sx, sy); g.fillText(ch, sx, sy); });
  }
  if (iw > 0) {
    g.strokeStyle = ink; g.lineWidth = iw; each((ch) => g.strokeText(ch, 0, 0));
    g.lineWidth = iw * 0.72; each((ch) => g.strokeText(ch, size * 0.012, size * 0.014));
  }
  if (o.bands) {
    for (const [y0, y1, col] of o.bands) {
      g.save(); g.beginPath(); g.rect(cx - W / 2 - size, y + y0 * size, W + 2 * size, (y1 - y0) * size); g.clip();
      g.fillStyle = col; each((ch) => g.fillText(ch, 0, 0)); g.restore();
    }
  } else { g.fillStyle = o.fill; each((ch) => g.fillText(ch, 0, 0)); }
  return W;
}
/** wobbly rounded rectangle (centre, size) as brush points */
const wobRect = (cx: number, cy: number, w: number, h: number, r: number, amp: number, seed: number, oct?: number[]) =>
  BR.wobble(BR.roundPoly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], r), amp, seed, true, oct);
/** 4-point sparkle / n-point star as points */
const starPts = (cx: number, cy: number, R: number, r: number, n: number, rot = 0): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n - Math.PI / 2, k = i % 2 ? r : R; pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]); }
  return pts;
};
const heartPts = (cx: number, cy: number, s: number): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    pts.push([cx + s * 0.032 * 16 * Math.sin(t) ** 3, cy - s * 0.032 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - s * 0.08]);
  }
  return pts;
};
/** fast deterministic PRNG for noise buffers */
const prng = (seed: number) => {
  let a = (Math.imul(Math.floor(seed) | 0, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
  return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
};
const hexRGB = (c: string): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** TV static into img: rows are banded (rowAlpha(y) 0..1 per pixel row), grain mixed with a per-row level, tinted */
function staticInto(img: ImageData, seed: number, rowAlpha: (y: number) => number, tint: string = "#ffffff", tintK = 0.3) {
  const { width: W, height: H, data } = img, r = prng(seed), [tr, tg, tb] = hexRGB(tint);
  const mr = 1 - tintK + (tintK * tr) / 255, mg = 1 - tintK + (tintK * tg) / 255, mb = 1 - tintK + (tintK * tb) / 255;
  let rowV = 0;
  for (let y = 0; y < H; y++) {
    const al = rowAlpha(y);
    if (y % 2 === 0 || r() < 0.3) rowV = r();
    const o = y * W * 4;
    if (al <= 0) { for (let x = 0; x < W; x++) data[o + x * 4 + 3] = 0; continue; }
    const A = Math.round(al * 255);
    for (let x = 0; x < W; x++) {
      const v = (0.62 * r() + 0.38 * rowV) * 255, i = o + x * 4;
      data[i] = v * mr; data[i + 1] = v * mg; data[i + 2] = v * mb; data[i + 3] = A;
    }
  }
}

// ---------------- <WorldTitle> ----------------
export type WorldTitleProps = {
  world: WorldId; at: number; until?: number;
  name?: string; years?: string;   // default WORLDS[world]
  y?: number;                      // panel centre y on screen (default 600)
  x?: number;                      // panel centre x (default 540)
  scale?: number; seed?: number;
};
const TCW = 1080, TCH = 820, TCY = 400;   // title canvas and the panel centre inside it
type TitleLayout = { l1: string; l2: string; S: number; pw: number; ph: number; y1: number; y2: number };
const titleLayout = (name: string): TitleLayout => {
  const i = name.lastIndexOf(" ");
  const l1 = i > 0 ? name.slice(0, i) : name, l2 = i > 0 ? name.slice(i + 1) : "";
  const S = Math.round(Math.min(172, fit(l1, 840, 172), l2 ? fit(l2, 840, 172) : 172));
  const tw = Math.max(lineW(l1, S), l2 ? lineW(l2, S) : 0);
  const gap = S * 0.96, ph = (l2 ? gap * 2 : gap) + 112, pw = Math.max(560, tw + 150);
  return { l1, l2, S, pw, ph, y1: TCY - (l2 ? gap / 2 : 0), y2: TCY + gap / 2 };
};
function drawTitle(g: CanvasRenderingContext2D, ws: WorldStyle, L: TitleLayout, seed: number) {
  const cx = TCW / 2, cy = TCY, w = L.pw, h = L.ph, id = ws.id;
  const panel = wobRect(cx, cy, w, h, id === "alpha" ? 10 : id === "millennial" ? 46 : 28, id === "alpha" ? 1 : 2.4, seed);
  // ---- behind the panel ----
  if (id === "boomer") {
    const cols = ["#7a3b1c", "#e2742b", "#f0b43c"];
    cols.forEach((c, i) => {
      const pts: Pt[] = []; for (let x = -80; x <= TCW + 80; x += 40) pts.push([x, cy + 20 + (i - 1) * 54 + 22 * Math.sin(x / 165 + 0.7)]);
      BR.stroke(g, pts, { w: 52, color: c, taper: [0, 0], jit: 0.08, seed: seed + i * 3 });
    });
  } else if (id === "x") {
    // retro sun above the panel (two flat colours, cut by gaps) + a neon floor grid below
    const sy = cy - h / 2 + 8, R = 150, sun = BR.blob(cx, sy, R, R, { wob: 0.01, seed: seed + 4 });
    BR.clip(g, sun, () => {
      g.fillStyle = "#ffb13b"; g.fillRect(cx - R - 10, sy - R - 10, 2 * R + 20, R * 0.75);
      g.fillStyle = "#ff3fa4"; g.fillRect(cx - R - 10, sy - R * 0.26, 2 * R + 20, R * 1.4);
      g.globalCompositeOperation = "destination-out";
      [0.5, 0.66, 0.8].forEach((t, i) => g.fillRect(cx - R - 10, sy - R + t * R, 2 * R + 20, 7 + i * 4));
      g.globalCompositeOperation = "source-over";
    });
    const gy0 = cy + h / 2 + 16, gy1 = gy0 + 96;
    for (let i = 0; i < 3; i++) {
      const y = gy0 + (gy1 - gy0) * (i / 2) ** 1.5, hw = w * 0.36 + i * 34;
      BR.stroke(g, [[cx - hw, y], [cx + hw, y]], { w: 5, color: "#2fe6ff", taper: [0.15, 0.15], seed: seed + 10 + i });
    }
    for (let i = -3; i <= 3; i++) BR.stroke(g, [[cx + i * 60, gy0], [cx + i * 118, gy1]], { w: 4.5, color: "#ff3fb4", taper: [0.05, 0.35], seed: seed + 20 + i });
  } else if (id === "millennial") {
    BR.fill(g, BR.blob(cx - w * 0.34, cy - h * 0.36, 200, 150, { wob: 0.05, seed: seed + 5, rot: -0.3 }), "#f2cbbd");
    BR.fill(g, BR.blob(cx + w * 0.37, cy + h * 0.38, 175, 130, { wob: 0.05, seed: seed + 6, rot: 0.4 }), "#c9d6bc");
  }
  // ---- the panel ----
  if (id === "z") {
    const sticker = wobRect(cx, cy, w + 40, h + 40, 46, 2.4, seed + 1);
    BR.fill(g, sticker, ws.shadow, 14, 16);
    BR.fill(g, sticker, "#ffffff");
    BR.outline(g, sticker, { w: 5, seed: seed + 2, color: ws.ink, heavy: Math.PI * 0.35 });
    BR.fill(g, panel, ws.paper);
  } else if (id === "alpha") {
    BR.fill(g, panel, ws.ink, 0, 14);
    const B = 68, cols = Math.ceil(w / B), rows = Math.ceil(h / B), bw = w / cols, bh = h / rows, r = BR.rng(seed + 9);
    BR.clip(g, panel, () => {
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x0 = cx - w / 2 + i * bw, y0 = cy - h / 2 + j * bh;
        const blk = wobRect(x0 + bw / 2, y0 + bh / 2, bw - 3, bh - 3, 5, 1.2, seed + i * 7 + j * 13);
        if (j === 0) {
          BR.fill(g, blk, "#5ecb3e");
          BR.clip(g, blk, () => { g.fillStyle = "#3f9e2c"; g.fillRect(x0, y0 + bh * 0.66, bw, bh); });
        } else {
          BR.fill(g, blk, j % 2 === i % 2 ? "#8b5a2b" : "#93612f");
          for (let k = 0; k < 3; k++) BR.fill(g, wobRect(x0 + 10 + r() * (bw - 20), y0 + 10 + r() * (bh - 20), 9 + r() * 5, 9 + r() * 5, 2, 0.6, seed + k), r() < 0.5 ? "#6b4320" : "#a8743c");
        }
        BR.outline(g, blk, { w: 3, seed: seed + i + j * 31, color: "#3b2414", k: 0.3 });
      }
    });
  } else {
    BR.fill(g, panel, id === "millennial" ? "#e4d6c4" : id === "x" ? ws.ink : ws.shadow, 12, 14);
    BR.fill(g, panel, ws.paper);
  }
  if (id === "x") {
    BR.outline(g, panel, { w: 11, seed: seed + 2, color: "#ff3fb4", heavy: Math.PI * 0.35, k: 0.3 });
    BR.outline(g, BR.scalePts(panel, [(w - 22) / w, (h - 22) / h], cx, cy), { w: 3.5, seed: seed + 3, color: "#ffc2ea", k: 0.2 });
  } else if (id !== "z") {
    BR.outline(g, panel, { w: id === "millennial" ? 6.5 : 10, seed: seed + 2, color: ws.ink, heavy: Math.PI * 0.35 });
  }
  // ---- the words ----
  const S = L.S, base: LineOpts = { fill: ws.fill, ink: ws.ink, shadow: ws.shadow, seed: seed + 40 };
  const per: Partial<LineOpts> =
    id === "x" ? { bands: [[-0.8, 0.0, ws.fill], [0.0, 0.075, "#ffffff"], [0.075, 0.8, ws.fill2!]], inkW: S * 0.12 } :
    id === "millennial" ? { inkW: S * 0.095, sdx: S * 0.04, sdy: S * 0.05 } :
    id === "alpha" ? { inkW: S * 0.16, sdx: 0, sdy: S * 0.085, jit: 0.5 } :
    id === "z" ? { inkW: S * 0.11 } : {};
  inkLine(g, L.l1, cx, L.y1, S, { ...base, ...per });
  if (L.l2) inkLine(g, L.l2, cx, L.y2, S, { ...base, ...per, fill: ws.fill2 && id !== "x" ? ws.fill2 : ws.fill, seed: seed + 41 });
  // ---- in front ----
  if (id === "millennial") {
    const sx = cx + w / 2 - 70, sy = cy - h / 2 + 16, stem: Pt[] = [[sx, sy + 30], [sx + 30, sy - 30], [sx + 80, sy - 75], [sx + 140, sy - 100]];
    BR.stroke(g, stem, { w: 8, color: "#6e8a66", taper: [0.1, 0.4], seed: seed + 50 });
    [[0.25, -1], [0.45, 1], [0.6, -1], [0.78, 1], [0.95, -1]].forEach(([t, side], i) => {
      const k = Math.floor(t * (stem.length - 1)), u = t * (stem.length - 1) - k, a = stem[k], b = stem[Math.min(stem.length - 1, k + 1)];
      const px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * 0.9;
      const lf = BR.blob(px + Math.cos(ang) * 26, py + Math.sin(ang) * 26, 30, 13, { rot: ang, wob: 0.04, seed: seed + 60 + i, nTop: 2.6, nBot: 2.6 });
      BR.fill(g, lf, "#a9bf9c"); BR.outline(g, lf, { w: 3, seed: seed + 70 + i, color: "#5f7a58", k: 0.3 });
    });
  } else if (id === "z") {
    const sp: [number, number, number, string][] = [[cx - w / 2 - 30, cy - h / 2 + 6, 46, "#ff5fd2"], [cx + w / 2 + 26, cy - h / 2 + 40, 34, "#c79bff"],
      [cx + w / 2 - 10, cy + h / 2 + 30, 40, "#ffffff"], [cx - w / 2 + 40, cy + h / 2 + 34, 26, "#c79bff"], [cx + w * 0.18, cy - h / 2 - 34, 22, "#ffffff"]];
    sp.forEach(([x, y, R, c], i) => {
      const pts = BR.wobble(starPts(x, y, R, R * 0.28, 4, 0.12 * (i - 2)), 1.2, seed + 80 + i);
      BR.fill(g, pts, c); BR.outline(g, pts, { w: 3.5, seed: seed + 90 + i, color: ws.ink, k: 0.3 });
    });
  } else if (id === "alpha") {
    const cube = (x: number, y: number, s: number, top: string, front: string, side: string, sd: number) => {
      const d = s * 0.32, F: Pt[] = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
      const T: Pt[] = [[x, y], [x + d, y - d], [x + s + d, y - d], [x + s, y]], Sd: Pt[] = [[x + s, y], [x + s + d, y - d], [x + s + d, y + s - d], [x + s, y + s]];
      for (const [p, c] of [[F, front], [T, top], [Sd, side]] as [Pt[], string][]) { const q = BR.wobble(p.length ? BR.roundPoly(p, 3) : p, 0.8, sd); BR.fill(g, q, c); BR.outline(g, q, { w: 3.5, seed: sd + 1, color: ws.ink, k: 0.2 }); }
    };
    cube(cx - w / 2 - 46, cy - h / 2 - 40, 62, "#ffe680", "#ffd23a", "#d9a520", seed + 100);
    cube(cx + w / 2 - 20, cy + h / 2 - 8, 54, "#7be05a", "#8b5a2b", "#6b4320", seed + 110);
  }
}
function drawBurst(g: CanvasRenderingContext2D, ws: WorldStyle, L: TitleLayout, seed: number) {
  const cx = TCW / 2, cy = TCY, r = BR.rng(seed + 200), n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.25, ca = Math.cos(a), sa = Math.sin(a);
    const ex = L.pw / 2 + 34, ey = L.ph / 2 + 34, k = 1 / Math.max(Math.abs(ca) / ex, Math.abs(sa) / ey);   // ray leaves the panel box
    const r0 = k + 8 + r() * 14, r1 = r0 + 50 + r() * 70;
    BR.stroke(g, [[cx + ca * r0, cy + sa * r0], [cx + ca * r1, cy + sa * r1]], { w: 9 + r() * 5, color: ws.burst, taper: [0.2, 0.6], seed: seed + 210 + i });
  }
}
export const WorldTitle: React.FC<WorldTitleProps> = ({ world, at, until, name, years, y = 600, x = 540, scale = 1, seed = 3 }) => {
  const f = useCurrentFrame();
  if (f < at || (until !== undefined && f >= until + 5)) return null;
  const ws = WORLDS[world], nm = name ?? ws.name, yr = years ?? ws.years;
  const L = titleLayout(nm), u = f - at;
  // slam-in (6 f) with a squash, then a slow creep so it is never static; exit: anticipation, shrink, fade (5 f)
  const SL = [2.3, 1.5, 1.07, 0.94, 1.02, 1.0], RT = [-7, -3.5, -0.8, 0.5, 0.1, 0], OP = [0.55, 1, 1, 1, 1, 1];
  let s = u < 6 ? SL[u] : 1 + Math.min(0.04, 0.0016 * (u - 6)), rot = ws.tilt + (u < 6 ? RT[u] : 0), op = u < 6 ? OP[u] : 1;
  if (until !== undefined && f >= until) { const e = f - until; s *= [1.05, 0.8, 0.55, 0.3, 0.1][e]; op *= [1, 0.9, 0.7, 0.45, 0.15][e]; }
  const bu = u >= 1 && u <= 7 ? u : 0, burstOp = [0, 1, 1, 0.85, 0.6, 0.35, 0.15, 0.05][bu];
  // years tag
  const tS = 60, tw = Math.round(lineW(yr, tS, { hand: true, track: 0.02 }) + 92), th = 100;
  const tx = TCW / 2 + L.pw / 2 - tw + 44, ty = TCY + L.ph / 2 - 36;
  const ts = u < 3 ? 0 : backOut((u - 3 + 1) / 6);
  const key = `${world}|${nm}|${seed}|${L.S}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x - TCW / 2, top: y - TCY, width: TCW, height: TCH, transformOrigin: `${TCW / 2}px ${TCY}px`,
        transform: `scale(${s * scale}) rotate(${rot}deg)`, opacity: op }}>
        {burstOp > 0 ? <Paint w={TCW} h={TCH} id={`burst|${key}`} draw={(g) => drawBurst(g, ws, L, seed)}
          style={{ opacity: burstOp, transformOrigin: `${TCW / 2}px ${TCY}px`, transform: `scale(${0.86 + 0.05 * bu})` }} /> : null}
        <Paint w={TCW} h={TCH} id={`title|${key}`} draw={(g) => drawTitle(g, ws, L, seed)} />
        {ts > 0 ? (
          <div style={{ position: "absolute", left: tx, top: ty, width: tw, height: th, transformOrigin: "50% 50%", transform: `scale(${ts}) rotate(${4 - ws.tilt}deg)` }}>
            <Paint w={tw} h={th} id={`years|${key}|${yr}`} draw={(g) => {
              const p = wobRect(tw / 2, th / 2, tw - 16, th - 18, 16, 1.4, seed + 300);
              BR.fill(g, p, ws.tagInk, 5, 6); BR.fill(g, p, ws.tag);
              BR.outline(g, p, { w: 5, seed: seed + 301, color: ws.tagInk, heavy: Math.PI * 0.35 });
              inkLine(g, yr, tw / 2, th / 2 - 2, tS, { hand: true, fill: ws.tagInk, inkW: 0, seed: seed + 302, track: 0.02, jit: 0.6, dy: 0.02 });
            }} />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- <Clock> ----------------
export type ClockProps = {
  time: string;          // "8 AM", "11 AM", "9:00 PM"
  world: WorldId;        // accent colour
  at: number; until?: number;
  from?: string;         // previous time: hands spin from it, digits flip from it (default: hands from 12, digits pop)
  spin?: number;         // frames of the hand spin (default 18)
  x?: number; y?: number; // right edge x (default 1040) and top y (default 180)
  scale?: number; seed?: number; accent?: string;
  pop?: boolean;         // pop-in on arrival (default: only without `from`; with `from` the clock is already on screen)
  exit?: boolean;        // shrink away at `until` (default true); false = hard hand-over to the next world's <Clock from>
};
const parseTime = (t: string) => {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?\s*$/.exec(t);
  if (!m) return { h: 12, m: 0 };
  let h = Number(m[1]) % 12; const mm = Number(m[2] ?? 0);
  if (m[3] && m[3].toUpperCase() === "PM") h += 12;
  if (!m[3] && Number(m[1]) >= 12) h = Number(m[1]);
  return { h, m: mm };
};
const CTH = 124, CFX = 66, CFY = 62, CFR = 47, CTX = 128, CTS = 62;
const easeIO = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const Clock: React.FC<ClockProps> = ({ time, world, at, until, from, spin = 18, x = 1040, y = 180, scale = 1, seed = 9, accent, pop, exit = true }) => {
  const f = useCurrentFrame();
  if (f < at || (until !== undefined && f >= until + (exit ? 5 : 0))) return null;
  const ws = WORLDS[world], acc = accent ?? ws.accent, u = f - at;
  const label = time.trim().toUpperCase(), old = from ? from.trim().toUpperCase() : "";
  const lw = Math.max(lineW(label, CTS), old ? lineW(old, CTS) : 0), TW = Math.round(CTX + lw + 38);
  // hands: minutes since `from` (or 12:00), at most 3 visual turns of the minute hand
  const t1 = parseTime(label), t0 = from ? parseTime(old) : { h: 0, m: 0 };
  let dm = t1.h * 60 + t1.m - (t0.h * 60 + t0.m); if (dm < 0) dm += 24 * 60;
  const s0 = 3, land = s0 + spin, p = easeIO((u - s0) / spin);
  const minTurn = dm > 180 ? 3 * 360 + ((dm * 6) % 360) : dm * 6;
  const tick = u === land ? 7 : u === land + 1 ? -2.5 : 0;
  const aMin = t0.m * 6 + minTurn * p + tick, aHr = ((t0.h % 12) * 60 + t0.m) * 0.5 + dm * 0.5 * p + tick * 0.15;
  // pop-in, landing bump, exit
  let s = (pop ?? !from) && u < 7 ? backOut((u + 1) / 7) : 1;
  if (u >= land && u < land + 3) s *= [1.08, 1.03, 1.0][u - land];
  if (until !== undefined && f >= until) s *= [0.95, 0.7, 0.45, 0.22, 0.06][f - until];
  const wig = u >= land && u < land + 4 ? [3, -2, 1, 0][u - land] : 0;
  // digits flip when the hands land: old folds away (2 f), new unfolds with a small overshoot (3 f)
  const fu = u - (land - 2);
  const showNew = !old || fu >= 2, flipY = fu < 0 ? 1 : fu < 2 ? (old ? [0.55, 0.08][fu] : 0) : fu < 5 ? [0.35, 1.12, 1.0][fu - 2] : 1;
  const txt = showNew ? label : old, txtVisible = showNew ? (old ? true : fu >= 2) : true;
  const handsId = `${aMin.toFixed(1)}|${aHr.toFixed(1)}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x - TW, top: y, width: TW, height: CTH, transformOrigin: "100% 0%", transform: `scale(${s * scale}) rotate(${-2 + wig}deg)` }}>
        <Paint w={TW} h={CTH} id={`clockbg|${world}|${TW}|${acc}|${seed}`} draw={(g) => {
          const p0 = wobRect(TW / 2, CTH / 2, TW - 14, CTH - 14, 24, 1.3, seed);
          BR.fill(g, p0, INK, 5, 7); BR.fill(g, p0, PAPER);
          BR.outline(g, p0, { w: 6, seed: seed + 1, color: INK, heavy: Math.PI * 0.35 });
          const face = BR.blob(CFX, CFY, CFR, CFR * 0.97, { wob: 0.025, seed: seed + 2 });
          BR.fill(g, face, "#ffffff");
          BR.outline(g, face, { w: 9, seed: seed + 3, color: acc, k: 0.35 });
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2, big = i % 3 === 0, r0 = CFR - (big ? 15 : 11), r1 = CFR - 7;
            BR.stroke(g, [[CFX + Math.sin(a) * r0, CFY - Math.cos(a) * r0], [CFX + Math.sin(a) * r1, CFY - Math.cos(a) * r1]], { w: big ? 4.5 : 2.6, color: INK, taper: [0.2, 0.2], seed: seed + 10 + i });
          }
        }} />
        <Paint w={TW} h={CTH} id={`hands|${handsId}|${acc}`} draw={(g) => {
          const hand = (deg: number, len: number, w: number, c: string, sd: number) => {
            const a = (deg * Math.PI) / 180;
            BR.stroke(g, [[CFX - Math.sin(a) * 7, CFY + Math.cos(a) * 7], [CFX + Math.sin(a) * len * 0.5, CFY - Math.cos(a) * len * 0.5], [CFX + Math.sin(a) * len, CFY - Math.cos(a) * len]],
              { w, color: c, taper: [0.05, 0.45], tip: 0.3, seed: sd });
          };
          hand(aHr, 23, 7.5, INK, seed + 30);
          hand(aMin, 34, 5, acc, seed + 31);
          BR.dab(g, CFX, CFY, 5, 5, INK, seed + 32);
        }} />
        {txtVisible ? (
          <div style={{ position: "absolute", left: CTX - 6, top: 0, width: lw + 30, height: CTH, transformOrigin: "50% 50%", transform: `scaleY(${flipY})` }}>
            <Paint w={lw + 30} h={CTH} id={`clocktxt|${txt}|${acc}|${seed}`} draw={(g) => inkLine(g, txt, 6 + lineW(txt, CTS) / 2, CTH / 2, CTS, { fill: acc, ink: INK, inkW: 8, shadow: INK, sdx: 3, sdy: 4, seed: seed + 40, jit: 0.5 })} />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- <LawStamp> ----------------
export type StampVariant = "law" | "passed" | "rejected" | "mental";
export const STAMP_INK: Record<StampVariant, string> = { law: "#cf2b26", passed: "#1d9446", rejected: "#b5122a", mental: "#6a4fc9" };
export type LawStampProps = {
  text: string;            // "NEW LAW: IT'S 1985" (kicker before the colon, headline after) or just "PASSED"
  at: number; until?: number;
  variant?: StampVariant;  // default "law"
  x?: number; y?: number;  // centre on screen (default 540, 760)
  scale?: number; tilt?: number; seed?: number;
  color?: string;          // ink override
  paper?: boolean;         // paper slip under the imprint (default true); false = ink straight onto what is below
};
/** camera kick for the shot at the stamp's impact (add to the shot's `kicks`) */
export const stampKick = (at: number, strength = 3): Kick => [at + 2, strength];
type StampLayout = { kick: string | null; head: string[]; HS: number; KS: number; iw: number; ih: number; sw: number; sh: number; cw: number; ch: number };
const stampLayout = (text: string, v: StampVariant): StampLayout => {
  const c = text.indexOf(":"), kick = c > 0 ? text.slice(0, c).trim() : null, h = (c > 0 ? text.slice(c + 1) : text).trim();
  let head = [h];
  if (lineW(h, 150) > 800 && h.includes(" ")) {   // balanced two-line wrap
    const sp = [...h].map((ch, i) => (ch === " " ? i : -1)).filter((i) => i > 0);
    const best = sp.reduce((a, b) => (Math.abs(b - h.length / 2) < Math.abs(a - h.length / 2) ? b : a));
    head = [h.slice(0, best), h.slice(best + 1)];
  }
  const HS = Math.round(Math.min(150, ...head.map((l) => fit(l, 780, 150))));
  const KS = kick ? Math.round(Math.min(66, fit(kick, 600, 66))) : 0;
  const tw = Math.max(...head.map((l) => lineW(l, HS)), kick ? lineW(kick, KS) + 170 : 0);
  const flank = !kick && v !== "law" ? 190 : 0;
  const iw = Math.max(420, tw + 130 + flank), ih = (kick ? KS * 1.3 + 26 : 0) + head.length * HS * 0.94 + 92;
  const sw = iw + 76, sh = ih + 76;
  return { kick, head, HS, KS, iw, ih, sw, sh, cw: sw + 260, ch: sh + 260 };
};
function drawStamp(g: CanvasRenderingContext2D, L: StampLayout, v: StampVariant, ink: string, paper: boolean, seed: number) {
  const cx = L.cw / 2, cy = L.ch / 2, r = BR.rng(seed + 5);
  if (paper) {
    const slip = wobRect(cx, cy, L.sw, L.sh, 6, 2.6, seed, [5, 9, 13, 19]);
    BR.fill(g, slip, "rgba(20,10,6,0.38)", 12, 16);
    BR.fill(g, slip, "#f8efd9");
    BR.outline(g, slip, { w: 4.5, seed: seed + 1, color: INK, heavy: Math.PI * 0.35, k: 0.4 });
  }
  // the imprint on its own layer, then ink texture (speckles, dry patches, streaks) knocked out of it
  const layer = document.createElement("canvas");
  layer.width = g.canvas.width; layer.height = g.canvas.height;
  const q = layer.getContext("2d")!;
  q.setTransform(g.getTransform());
  const round = v === "passed" ? 34 : v === "mental" ? L.ih / 2 - 4 : 8;
  const outer = wobRect(cx, cy, L.iw, L.ih, round, 2.2, seed + 2), inner = wobRect(cx, cy, L.iw - 34, L.ih - 34, Math.max(4, round - 16), 1.8, seed + 3);
  BR.outline(q, outer, { w: v === "rejected" ? 15 : 12, seed: seed + 4, color: ink, k: 0.25, jit: 0.3 });
  if (v !== "rejected") BR.outline(q, inner, { w: 4.5, seed: seed + 6, color: ink, k: 0.2, jit: 0.3 });
  let yy = cy - L.ih / 2 + 46;
  const icon = (x: number, y: number, s: number, sd: number) => {
    if (v === "mental") BR.fill(q, BR.wobble(heartPts(x, y, s), 0.8, sd), ink);
    else if (v === "passed") BR.stroke(q, [[x - s * 0.5, y], [x - s * 0.12, y + s * 0.4], [x + s * 0.55, y - s * 0.45]], { w: s * 0.24, color: ink, taper: [0.1, 0.3], seed: sd, smooth: false });
    else if (v === "rejected") { BR.stroke(q, [[x - s * 0.45, y - s * 0.45], [x + s * 0.45, y + s * 0.45]], { w: s * 0.22, color: ink, seed: sd }); BR.stroke(q, [[x + s * 0.45, y - s * 0.45], [x - s * 0.45, y + s * 0.45]], { w: s * 0.22, color: ink, seed: sd + 1 }); }
    else BR.fill(q, BR.wobble(starPts(x, y, s * 0.55, s * 0.23, 5, 0.1), 0.6, sd), ink);
  };
  const stampText = (t: string, y: number, S: number, sd: number) => inkLine(q, t, cx, y, S, { fill: ink, ink, inkW: S * 0.035, seed: sd, jit: 0.45 });
  if (L.kick) {
    const kw = stampText(L.kick, yy + L.KS * 0.55, L.KS, seed + 10);
    icon(cx - kw / 2 - 50, yy + L.KS * 0.55, L.KS * 0.8, seed + 11); icon(cx + kw / 2 + 50, yy + L.KS * 0.55, L.KS * 0.8, seed + 12);
    yy += L.KS * 1.3;
    BR.stroke(q, [[cx - L.iw * 0.4, yy], [cx, yy + 2], [cx + L.iw * 0.4, yy - 1]], { w: 6, color: ink, taper: [0.06, 0.06], seed: seed + 13 });
    yy += 26;
  }
  let hw = 0;
  L.head.forEach((line, i) => { hw = Math.max(hw, stampText(line, yy + L.HS * 0.47 + i * L.HS * 0.94, L.HS, seed + 20 + i)); });
  if (!L.kick && v !== "law") {
    const iy = yy + (L.head.length * L.HS * 0.94) / 2 - L.HS * 0.02, is = Math.min(L.HS * 0.55, 70);
    icon(cx - hw / 2 - 72, iy, is, seed + 25); icon(cx + hw / 2 + 72, iy, is, seed + 26);
  }
  q.globalCompositeOperation = "destination-out";
  const x0 = cx - L.iw / 2 - 10, y0 = cy - L.ih / 2 - 10, W = L.iw + 20, H = L.ih + 20;
  const nSpk = Math.round((W * H) / 520);
  for (let i = 0; i < nSpk; i++) { q.globalAlpha = 0.5 + r() * 0.5; BR.dab(q, x0 + r() * W, y0 + r() * H, 0.6 + r() * 2.4, 0.6 + r() * 2, "#000", seed + i, r() * 3); }
  for (let i = 0; i < 12; i++) { q.globalAlpha = 0.07 + r() * 0.12; BR.fill(q, BR.blob(x0 + r() * W, y0 + r() * H, 50 + r() * 90, 8 + r() * 18, { wob: 0.18, seed: seed + 400 + i, rot: -0.15 + (r() - 0.5) * 0.3 }), "#000"); }
  for (let i = 0; i < 5; i++) {
    q.globalAlpha = 0.22 + r() * 0.25; const yy0 = y0 + r() * H, sl = (r() - 0.5) * 40;
    BR.stroke(q, [[x0 - 20, yy0], [x0 + W + 20, yy0 + sl]], { w: 1.5 + r() * 3.5, color: "#000", seed: seed + 500 + i, taper: [0.2, 0.2], wob: 2 });
  }
  q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = paper ? 0.94 : 1; if (paper) g.globalCompositeOperation = "multiply";
  g.drawImage(layer, 0, 0);
  g.restore();
}
export const LawStamp: React.FC<LawStampProps> = ({ text, at, until, variant = "law", x = 540, y = 760, scale = 1, tilt, seed = 17, color, paper = true }) => {
  const f = useCurrentFrame();
  if (f < at || (until !== undefined && f >= until + 5)) return null;
  const L = stampLayout(text.toUpperCase(), variant), ink = color ?? STAMP_INK[variant], u = f - at, rr = BR.rng(seed);
  const tl = tilt ?? (variant === "rejected" ? -9 : -5) + (rr() - 0.5) * 3;
  // falls onto the screen (2 f), hits, squashes, settles; shake decays over 8 f; slow creep; exit 5 f
  const SL = [2.7, 1.75, 1.06, 0.93, 1.03, 1.0], RT = [-9, -5, -0.5, 0.8, -0.2, 0], OP = [0.5, 0.85, 1, 1, 1, 1];
  let s = u < 6 ? SL[u] : 1 + Math.min(0.035, 0.0012 * (u - 6)), op = u < 6 ? OP[u] : 1;
  const rot = tl + (u < 6 ? RT[u] : 0);
  let dx = 0, dy = 0;
  if (u >= 2 && u < 10) { const a = 16 * (1 - (u - 2) / 8), q = BR.rng(seed * 31 + u); dx = (q() - 0.5) * 2 * a; dy = (q() - 0.5) * 2 * a; }
  if (until !== undefined && f >= until) { const e = f - until; s *= [1.06, 0.8, 0.5, 0.25, 0.08][e]; op *= [1, 0.85, 0.6, 0.35, 0.1][e]; }
  const key = `${text}|${variant}|${ink}|${paper}|${seed}`;
  const sp = u >= 2 && u < 8 ? u - 2 : -1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x - L.cw / 2 + dx, top: y - L.ch / 2 + dy, width: L.cw, height: L.ch, transformOrigin: "50% 50%",
        transform: `scale(${s * scale}) rotate(${rot}deg)`, opacity: op }}>
        <Paint w={L.cw} h={L.ch} id={`stamp|${key}`} draw={(g) => drawStamp(g, L, variant, ink, paper, seed)} />
        {sp >= 0 ? <Paint w={L.cw} h={L.ch} id={`specks|${key}|${sp}`} draw={(g) => {
          const q = BR.rng(seed + 900), cx = L.cw / 2, cy = L.ch / 2;
          g.globalAlpha = [1, 0.9, 0.75, 0.55, 0.35, 0.15][sp];
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2 + q() * 0.3, ca = Math.cos(a), sa = Math.sin(a);
            const k = 1 / Math.max(Math.abs(ca) / (L.sw / 2), Math.abs(sa) / (L.sh / 2)), d = k + 10 + sp * (12 + q() * 14), rad = (5 + q() * 6) * (1 - sp * 0.12);
            BR.dab(g, cx + ca * d, cy + sa * d, rad, rad * (0.7 + q() * 0.3), ink, seed + 920 + i, a);
          }
        }} /> : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- <WorldSwitch> ----------------
export type WorldSwitchProps = {
  at: number;                  // the hard cut between the two worlds' shots
  to?: WorldId;                // incoming world (static tint); default neutral
  kind?: "static" | "ink";     // channel-switch static (default) or a paper brush wipe
  dur?: number;                // total frames, <= 8 (default 8), centred on the cut: [at - dur/2, at + dur/2)
  seed?: number;
};
const COV8 = [0.22, 0.55, 0.92, 1, 1, 0.72, 0.36, 0.12];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** ink wipe: five fat paper brush strokes painted down the frame (alternating direction), then lifted in the same order */
function drawWipe(g: CanvasRenderingContext2D, k: number, D: number, seed: number) {
  const half = D / 2, sc = 8 / D, r = BR.rng(seed + 3);
  for (let i = 0; i < 5; i++) {
    const y = 192 + i * 384, sl = (r() - 0.5) * 40, dir = i % 2 ? -1 : 1, path: Pt[] = [];
    for (let j = 0; j <= 16; j++) { const t = j / 16, x = dir > 0 ? -260 + 1600 * t : 1340 - 1600 * t; path.push([x, y + sl * (t - 0.5) + Math.sin(t * 5 + i) * 9]); }
    const t1 = clamp01(((k + 1) * sc - i * 0.45) / 1.6), t0 = clamp01(((k - half) * sc - 0.3 - i * 0.35) / 1.5);
    if (t1 - t0 < 0.02) continue;
    const a = Math.floor(t0 * 16), b = Math.max(a + 1, Math.ceil(t1 * 16)), seg = path.slice(a, b + 1);
    const tp: [number, number] = [t0 > 0 ? 0.2 : 0.04, t1 < 1 ? 0.07 : 0.04];   // dry tail when lifting, round loaded head
    BR.stroke(g, seg, { w: 556, color: INK, taper: tp, tip: 0.42, jit: 0.07, seed: seed + i });
    BR.stroke(g, seg, { w: 540, color: PAPER, taper: tp, tip: 0.4, jit: 0.07, seed: seed + i });
    for (let s = 0; s < 3; s++) {
      const off = (r() - 0.5) * 360, q = seg.map(([px, py]) => [px, py + off] as Pt);
      BR.stroke(g, q, { w: 4 + r() * 5, color: "#eadfc6", taper: [0.3, 0.3], seed: seed + 40 + i * 3 + s });
    }
  }
}
const at8 = (arr: number[], k: number, dur: number) => arr[Math.min(7, Math.round((k / Math.max(1, dur - 1)) * 7))];
export const WorldSwitch: React.FC<WorldSwitchProps> = ({ at, to, kind = "static", dur = 8, seed = 5 }) => {
  const f = useCurrentFrame();
  const D = Math.max(2, Math.min(8, Math.round(dur))), half = Math.floor(D / 2), k = f - (at - half);
  if (k < 0 || k >= D) return null;
  if (kind === "ink") {
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <Paint w={1080} h={1920} id={`wipe|${at}|${k}|${D}|${seed}`} draw={(g) => drawWipe(g, k, D, seed)} />
      </AbsoluteFill>
    );
  }
  const cov = at8(COV8, k, D), tint = to ? WORLDS[to].accent : "#ffffff", after = k >= half;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <PixelPaint pw={540} ph={960} w={1080} h={1920} id={`sw|${at}|${k}|${seed}|${tint}`} draw={(img) => {
        const r = prng(seed * 977 + at * 31 + k), rows = new Float32Array(960);
        for (let yy = 0; yy < 960;) { const hh = 3 + Math.floor(r() * (cov > 0.9 ? 90 : 40)), on = r() < cov; const a = on ? (cov > 0.95 ? 1 : 0.7 + 0.3 * r()) : 0; for (let j = 0; j < hh && yy < 960; j++, yy++) rows[yy] = a; }
        if (cov > 0.95) { const by = Math.floor(r() * 960); for (let j = 0; j < 70; j++) rows[(by + j) % 960] = Math.min(rows[(by + j) % 960], 0.82); }
        staticInto(img, seed * 131 + at + k * 17, (yy) => rows[yy], tint, after ? 0.5 : 0.22);
        if (k === half - 1) { for (let yy = 474; yy < 486; yy++) for (let xx = 0; xx < 540; xx++) { const i = (yy * 540 + xx) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 250; img.data[i + 3] = 255; } }
      }} />
    </AbsoluteFill>
  );
};

// ---------------- <Stripes> ----------------
export type StripeBand = {
  src?: string;                 // clip (staticFile(...)) played muted with <OffthreadVideo>, starting at the Stripes' `at`
  startFrom?: number;           // frames to skip into the clip
  playbackRate?: number;
  children?: React.ReactNode;   // or live content, laid out as a 1080x1920 frame
  focusY?: number;              // row of the 1080x1920 source shown at the band centre (default 960)
  zoom?: number;                // >= 1 (default 1)
  drift?: [number, number];     // slow pan of the source in px per frame (stills / children)
};
export type FlickerKind = "flicker" | "static" | "blackout" | "out";
export type FlickerEvent = { at: number; kind?: FlickerKind; dur?: number };
export type StripesProps = {
  bands: StripeBand[];          // top to bottom (5 for the hook)
  at?: number; until?: number;  // shown in [at, until)
  flicker?: FlickerEvent[][];   // per band, absolute frames (see ominous())
  dividers?: boolean;           // hand-drawn ink dividers (default true)
  seed?: number;
};
/** "stripes flicker one by one, ominously": each band in `order` gets a flicker `gap` frames after the previous one;
 *  `out` (frame) then kills every band one by one (static burst, CRT line, black) and they stay dark. */
export function ominous(start: number, o: { order?: number[]; gap?: number; dur?: number; out?: number; outGap?: number; n?: number } = {}): FlickerEvent[][] {
  const n = o.n ?? 5, order = o.order ?? [2, 0, 4, 1, 3], gap = o.gap ?? 7, dur = o.dur ?? 8;
  const ev: FlickerEvent[][] = Array.from({ length: n }, () => []);
  order.filter((b) => b < n).forEach((b, i) => ev[b].push({ at: start + i * gap, kind: "flicker", dur }));
  if (o.out !== undefined) order.filter((b) => b < n).forEach((b, i) => ev[b].push({ at: o.out! + i * (o.outGap ?? 3), kind: "out" }));
  return ev;
}
type BandFx = { bright: number; stat: number; black: number; dx: number; line: number };
const FL_B = [0.25, 1, 0.06, 0.7, 0.0, 0.9, 0.35, 1], FL_S = [0.6, 0.08, 0.85, 0.22, 0.9, 0.12, 0.5, 0];
function bandFx(evs: FlickerEvent[] | undefined, f: number, seed: number): BandFx {
  const fx: BandFx = { bright: 1, stat: 0, black: 0, dx: 0, line: 0 };
  for (const e of evs ?? []) {
    const u = f - e.at, kind = e.kind ?? "flicker";
    if (u < 0) continue;
    const r = BR.rng(seed * 53 + f);
    if (kind === "flicker") {
      const d = e.dur ?? 8; if (u >= d) continue;
      const i = Math.min(7, Math.floor((u / d) * 8));
      fx.bright = Math.min(fx.bright, FL_B[i]); fx.stat = Math.max(fx.stat, FL_S[i]); fx.dx += (r() - 0.5) * 70 * FL_S[i];
    } else if (kind === "static") {
      const d = e.dur ?? 6; if (u >= d) continue;
      fx.stat = Math.max(fx.stat, 0.9); fx.bright = Math.min(fx.bright, 0.6); fx.dx += (r() - 0.5) * 30;
    } else if (kind === "blackout") {
      const d = e.dur ?? 10; if (u >= d) continue;
      fx.black = 1; if (u === 0) fx.stat = Math.max(fx.stat, 0.8);
    } else {   // out: static burst, collapse to a bright line, black for good
      if (u < 3) { fx.stat = Math.max(fx.stat, [0.85, 0.95, 0.8][u]); fx.bright = Math.min(fx.bright, [0.6, 0.3, 0.2][u]); fx.dx += (r() - 0.5) * 50; }
      else { fx.black = 1; if (u < 5) fx.line = Math.max(fx.line, [1, 0.35][u - 3]); }
    }
  }
  return fx;
}
export const Stripes: React.FC<StripesProps> = ({ bands, at = 0, until, flicker, dividers = true, seed = 7 }) => {
  const f = useCurrentFrame();
  if (f < at || (until !== undefined && f >= until)) return null;
  const n = Math.max(1, bands.length), H = 1920 / n, lf = f - at;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", background: "#050307" }}>
      {bands.map((b, i) => {
        const fx = bandFx(flicker?.[i], f, seed + i * 11), fy = b.focusY ?? 960, z = Math.max(1, b.zoom ?? 1);
        const ddx = (b.drift?.[0] ?? 0) * lf + fx.dx, ddy = (b.drift?.[1] ?? 0) * lf;
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: i * H, width: 1080, height: H, overflow: "hidden", background: "#050307" }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: `540px ${fy}px`,
              transform: `translate(${ddx}px, ${H / 2 - fy + ddy}px) scale(${z})`,
              filter: fx.bright < 0.999 ? `brightness(${fx.bright.toFixed(3)}) saturate(${(0.5 + 0.5 * fx.bright).toFixed(3)})` : undefined }}>
              {b.src ? (
                <Sequence from={at} layout="none">
                  <OffthreadVideo src={b.src} startFrom={b.startFrom} playbackRate={b.playbackRate} muted style={{ width: 1080, height: 1920, objectFit: "cover", display: "block" }} />
                </Sequence>
              ) : b.children}
            </div>
            {fx.stat > 0.01 ? <PixelPaint pw={540} ph={Math.round(H / 2)} w={1080} h={H} id={`bst|${i}|${f}|${seed}`} style={{ opacity: fx.stat }}
              draw={(img) => staticInto(img, seed * 71 + i * 1009 + f * 13, () => 1, "#c9b8ff", 0.15)} /> : null}
            {fx.black > 0 ? <div style={{ position: "absolute", inset: 0, background: "#050307", opacity: fx.black }} /> : null}
            {fx.line > 0 ? <div style={{ position: "absolute", left: 1080 * (0.5 - 0.5 * fx.line), width: 1080 * fx.line, top: H / 2 - 3, height: 6, background: "#f4f0ff", borderRadius: 3 }} /> : null}
          </div>
        );
      })}
      {dividers && n > 1 ? <Paint w={1080} h={1920} id={`div|${n}|${seed}`} draw={(g) => {
        const r = BR.rng(seed + 3);
        for (let i = 1; i < n; i++) {
          const y = i * H, sl = (r() - 0.5) * 10, pts: Pt[] = [];
          for (let x = -40; x <= 1120; x += 60) pts.push([x, y + sl * (x / 1080 - 0.5) + (r() - 0.5) * 2.5]);
          BR.stroke(g, pts, { w: 17, color: PAPER, taper: [0.03, 0.03], jit: 0.25, seed: seed + i * 5 });
          BR.stroke(g, pts, { w: 7.5, color: INK, taper: [0.03, 0.03], jit: 0.35, seed: seed + i * 5 + 1, wob: 1.2 });
        }
      }} /> : null}
    </AbsoluteFill>
  );
};
