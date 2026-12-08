// Video 02 hook title (owner's request: big title text at the top, ONLY in the hook). Each phrase types itself letter
// by letter in sync with its words (a word's letters are spread over that word's voice duration, each letter pops with
// a small overshoot); the next phrase replaces the previous one. Channel DISPLAY font, white fill, thick dark ink outline
// (two passes, like the world titles), a flat offset shadow plus a soft blurred one. Centred at the top (y ~260-480),
// 1-2 lines, <= 960 px wide. Pure SVG, laid out during render (no effects). Also the midnight clock of the flash-forward.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DISPLAY } from "../../../engine/fonts";
import { Clock } from "../../../engine/overlays";
import { B } from "../timeline";
import * as BRUSH_MOD from "../../../../../characters/brush.js";

const rng = (BRUSH_MOD as unknown as { rng: (s: number) => () => number }).rng;

type TWord = { text: string; a: number; b: number; k?: number; fill?: string };
type Phrase = { words: TWord[]; from: number; until: number; fill?: string; shake?: boolean; seed: number };

const GOLD = "#ffc92e", RED = "#ff3b2f";
/** the phrases, every word typed over its own voice duration [a, b) */
export const HOOK_PHRASES: Phrase[] = [
  { seed: 1, from: B.every, until: B.hTo, words: [{ text: "EVERY", a: B.every, b: B.everyEnd }, { text: "GENERATION", a: B.generation, b: B.generationEnd }] },
  { seed: 2, from: B.hTo, until: B.hFor, words: [{ text: "RUNS", a: B.hTo, b: B.runEnd + 1 }, { text: "AMERICA", a: B.america, b: B.americaEnd }] },
  { seed: 3, from: B.hFor, until: B.dayEnd + 2, words: [{ text: "FOR", a: B.hFor, b: B.one - 2 }, { text: "ONE", a: B.one, b: B.oneEnd, k: 1.4, fill: GOLD }, { text: "DAY!", a: B.day, b: B.dayEnd }] },
  { seed: 4, from: B.hAnd, until: B.destroys, words: [{ text: "ONE", a: B.hAnd, b: B.one2End }, { text: "OF", a: B.of, b: B.ofEnd }, { text: "THEM...", a: B.them, b: B.themEnd }] },
  { seed: 5, from: B.destroys, until: B.before, fill: RED, shake: true, words: [{ text: "DESTROYS", a: B.destroys, b: B.destroysEnd }, { text: "IT", a: B.it, b: B.itEnd }] },
  { seed: 6, from: B.before, until: B.midnightEnd + 4, words: [{ text: "BEFORE", a: B.before, b: B.beforeEnd }, { text: "MIDNIGHT!", a: B.midnight, b: B.midnightEnd }] },
];

const S = 122;            // base letter size (px)
const MAXW = 940;         // widest line (glyph boxes; the outline adds ~12 px each side)
const CY = 372;           // block centre y
const TRACK = -0.01;      // letter spacing (em)
const GAP = 0.3;          // word gap (em)
const INK = "#140d08", SHADOW = "#2a1408";

let mctx: CanvasRenderingContext2D | null = null;
const ctx = () => (mctx ??= document.createElement("canvas").getContext("2d")!);
const wCache = new Map<string, number>();
const charW = (ch: string, px: number) => {
  const k = `${ch}|${px}`;
  let w = wCache.get(k);
  if (w === undefined) { const g = ctx(); g.font = `${px}px "${DISPLAY}"`; w = g.measureText(ch).width; wCache.set(k, w); }
  return w;
};
let capH = 0;
const capOf = () => { if (!capH) { const g = ctx(); g.font = `100px "${DISPLAY}"`; capH = g.measureText("H").actualBoundingBoxAscent / 100 || 0.72; } return capH; };

type Glyph = { ch: string; x: number; y: number; size: number; at: number; fill: string; rot: number };
type Laid = { glyphs: Glyph[] };
const layoutCache = new Map<number, Laid>();
function wordWidth(w: TWord, s: number) {
  const px = s * (w.k ?? 1), cs = [...w.text];
  return cs.reduce((a, ch) => a + charW(ch, px), 0) + TRACK * px * (cs.length - 1);
}
/** lines: one line if it fits at S (or at 0.92 S), else a greedy two-line wrap at S (shrunk if still too wide) */
function layout(p: Phrase, idx: number): Laid {
  const hit = layoutCache.get(idx);
  if (hit) return hit;
  const lineW = (ws: TWord[], s: number) => ws.reduce((a, w) => a + wordWidth(w, s), 0) + GAP * s * (ws.length - 1);
  let s = S, lines: TWord[][] = [p.words];
  if (lineW(p.words, S) > MAXW) {
    if (lineW(p.words, S * 0.92) <= MAXW) s = S * 0.92;
    else {
      let best: TWord[][] = [p.words], bestW = Infinity;
      for (let i = 1; i < p.words.length; i++) {
        const L = [p.words.slice(0, i), p.words.slice(i)], w = Math.max(...L.map((l) => lineW(l, S)));
        if (w < bestW) { bestW = w; best = L; }
      }
      lines = best;
      if (bestW > MAXW) s = (S * MAXW) / bestW;
    }
  }
  const r = rng(p.seed * 13 + 1), glyphs: Glyph[] = [];
  const lineH = lines.map((l) => Math.max(...l.map((w) => s * (w.k ?? 1))));
  const total = lineH.reduce((a, b) => a + b * 0.98, 0);
  let y = CY - total / 2;
  lines.forEach((l, li) => {
    const lh = lineH[li] * 0.98, base = y + lh / 2;   // letter centres of this line
    let x = 540 - lineW(l, s) / 2;
    for (const w of l) {
      const px = s * (w.k ?? 1), cs = [...w.text], n = cs.length, span = Math.max(1, w.b - w.a);
      cs.forEach((ch, i) => {
        const cw = charW(ch, px);
        glyphs.push({ ch, x: x + cw / 2, y: base + (lineH[li] - px) * 0.32, size: px, at: w.a + Math.floor((i * span) / n), fill: w.fill ?? p.fill ?? "#ffffff", rot: (r() - 0.5) * 5 });
        x += cw + TRACK * px;
      });
      x += GAP * s;
    }
    y += lh;
  });
  const laid = { glyphs };
  layoutCache.set(idx, laid);
  return laid;
}

// letter pop: scale / lift (em) / extra tilt (deg) per frame since it appeared
const POP_S = [0.3, 1.24, 1.1, 0.96, 1.02, 1.0], POP_Y = [0.28, -0.14, -0.05, 0.015, 0, 0], POP_R = [-12, 7, -3, 1, 0, 0];
const EXIT_S = [1.07, 0.86, 0.58, 0.3], EXIT_O = [1, 0.8, 0.5, 0.2];

type Pass = "shadow" | "ink" | "fill";
/** one pass of one letter; the title draws every letter's shadow, then every letter's ink, then every fill, so a popping
 *  neighbour never covers a letter's white (same layering as the world titles) */
const Letter: React.FC<{ g: Glyph; u: number; pass: Pass }> = ({ g, u, pass }) => {
  const k = Math.min(u, POP_S.length - 1), sz = g.size, cap = capOf() * sz;
  const tf = `translate(${g.x.toFixed(1)} ${(g.y + POP_Y[k] * sz).toFixed(1)}) rotate(${(g.rot + POP_R[k]).toFixed(2)}) scale(${POP_S[k]})`;
  const common = { x: 0, y: cap / 2, fontFamily: DISPLAY, fontSize: sz, textAnchor: "middle" as const, strokeLinejoin: "round" as const };
  const iw = sz * 0.2;
  return (
    <g transform={tf} opacity={u === 0 ? 0.85 : 1}>
      {pass === "shadow" ? <text {...common} dx={sz * 0.05} dy={sz * 0.075} fill={SHADOW} stroke={SHADOW} strokeWidth={iw}>{g.ch}</text> : null}
      {pass === "ink" ? <>
        <text {...common} fill="none" stroke={INK} strokeWidth={iw}>{g.ch}</text>
        <text {...common} dx={sz * 0.012} dy={sz * 0.016} fill="none" stroke={INK} strokeWidth={iw * 0.72}>{g.ch}</text>
      </> : null}
      {pass === "fill" ? <text {...common} fill={g.fill}>{g.ch}</text> : null}
    </g>
  );
};

/** the midnight clock: appears on the night White House, its hands spin from 9 PM and land on 12:00 on "midnight" */
const CLOCK_AT = B.destroys + 8, CLOCK_SCALE = 1.4;
const ClockTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < CLOCK_AT) return null;
  // the engine clock is anchored by its right edge: centre it (same width maths as <Clock>)
  const g = ctx(); g.font = `62px "${DISPLAY}"`;
  const lw = Math.max(...["12:00 AM", "9 PM"].map((t) => [...t].reduce((a, ch) => a + g.measureText(ch).width, 0) - 0.015 * 62 * (t.length - 1)));
  const TW = Math.round(128 + lw + 38);
  return <Clock world="alpha" time="12:00 AM" from="9 PM" at={CLOCK_AT} spin={B.midnight - CLOCK_AT - 3} until={B.boomer - 10} exit={false} pop accent="#e2342a"
    x={540 + (TW * CLOCK_SCALE) / 2} y={1596} scale={CLOCK_SCALE} seed={31} />;
};

export const HookTitle: React.FC = () => {
  const f = useCurrentFrame();
  const i = HOOK_PHRASES.findIndex((p, j) => f >= p.from && f < (HOOK_PHRASES[j + 1] && HOOK_PHRASES[j + 1].from <= p.until ? HOOK_PHRASES[j + 1].from : p.until + EXIT_S.length));
  const p = i >= 0 ? HOOK_PHRASES[i] : null;
  let body: React.ReactNode = null;
  if (p) {
    const L = layout(p, i), e = f - p.until;
    let s = 1 + Math.min(0.03, 0.0012 * (f - p.from)), op = 1, dx = 0, dy = 0;
    if (e >= 0) { s *= EXIT_S[e]; op = EXIT_O[e]; }
    if (p.shake) {   // DESTROYS IT: a hard shake on each word's hit, then a nervous tremble
      const hits = p.words.map((w) => f - w.a).filter((u) => u >= 0), u = Math.min(...hits), q = rng(f * 7 + 3);
      const a = u < 8 ? 16 * (1 - u / 8) + 3 : 3;
      dx = (q() - 0.5) * 2 * a; dy = (q() - 0.5) * 2 * a;
    }
    body = (
      <svg width={1080} height={760} viewBox="0 0 1080 760" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0px 10px 12px rgba(10,4,2,0.55))" }}>
        <g opacity={op} transform={`translate(${540 + dx} ${CY + dy}) scale(${s}) translate(-540 -${CY})`}>
          {(["shadow", "ink", "fill"] as Pass[]).map((pass) => (
            <g key={pass}>{L.glyphs.map((g, j) => (f >= g.at && g.ch !== " " ? <Letter key={j} g={g} u={f - g.at} pass={pass} /> : null))}</g>
          ))}
        </g>
      </svg>
    );
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {body}
      <ClockTag />
    </AbsoluteFill>
  );
};
