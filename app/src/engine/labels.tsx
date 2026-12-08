// Text and graphics on top of the story. No subtitles (owner's decision).
//  In-world billboards (canvas textures, camera-facing, NOINK, untoned so colours land as drawn):
//    <MoneyCounter>  "$1,000,000" above a head: tweened value or slot-machine spin, green / gold glow / red loss flash, pop-in
//    <NameLabel>     paper tag "GEN ALPHA" / "2010-2024" with a brush border
//  Screen overlays (DOM, outside the 3D canvas): <TopCaption> slam-in, <TitleCard> full screen, <PopupCard> (a post).
// Everything drawn uses the brush kit (characters/brush.js); text uses the channel fonts (fonts.ts).
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as BRUSH_MOD from "../../../characters/brush.js";
import { useStage } from "./context";
import { NOINK } from "./ink";
import { camQuat } from "./camera";
import type { V3 } from "./camera";
import { canvasTexture, screenPx, tierFor } from "./texcache";
import { UNTONE_GLSL } from "./tone";
import { DISPLAY, HAND } from "./fonts";

type Pt = [number, number];
type Brush = {
  roundPoly: (pts: Pt[], r: number | number[], step?: number) => Pt[];
  wobble: (pts: Pt[], amp: number, seed: number, closed?: boolean) => Pt[];
  fill: (g: CanvasRenderingContext2D, pts: Pt[], color: string) => void;
  outline: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  stroke: (g: CanvasRenderingContext2D, pts: Pt[], o?: Record<string, unknown>) => void;
  dab: (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, seed?: number, rot?: number, wob?: number) => void;
  blob: (cx: number, cy: number, a: number, b: number, o?: Record<string, unknown>) => Pt[];
  rng: (seed: number) => () => number;
};
const BR = BRUSH_MOD as unknown as Brush;

export const INK = "#2c1a12";        // the characters' warm ink
export const PAPER = "#fbf5e6";
export const MONEY = { normal: "#57c84d", gold: "#ffc93a", loss: "#ff4a3d" };

// ---------------- small animation helpers ----------------
/** overshoot ease (pop-ins) */
export const backOut = (u: number, s = 2.2) => { const x = Math.min(1, Math.max(0, u)) - 1; return 1 + x * x * ((s + 1) * x + s); };
/** pop-in scale at frame f for something appearing at `at` (0 before), over `dur` frames */
export const popScale = (f: number, at: number | undefined, dur = 7) => (at === undefined ? 1 : f < at ? 0 : backOut((f - at + 1) / dur));
/** "$1,000,000" (negative: "-$12,000") */
export const formatMoney = (v: number, prefix = "$") => `${v < 0 ? "-" : ""}${prefix}${Math.round(Math.abs(v)).toLocaleString("en-US")}`;

// ---------------- billboard material ----------------
const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const FRAG = /* glsl */ `
uniform sampler2D map; uniform float uGlow; uniform float uOpacity; varying vec2 vUv;
${UNTONE_GLSL}
void main() {
  vec4 tx = texture2D( map, vUv );
  float a = tx.a * uOpacity;
  if ( a < 0.03 ) discard;
  float halo = 1.0 - smoothstep( 0.7, 0.95, tx.a );                                    // halo pixels, not the glyphs
  vec3 c = untoneNeutral( tx.rgb ) + tx.rgb * uGlow * 6.0 * halo;                        // glow: HDR energy for the bloom
  gl_FragColor = vec4( c, a );
}`;
class Board {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial;
  constructor() {
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide,
      uniforms: { map: { value: new THREE.Texture() }, uGlow: { value: 0 }, uOpacity: { value: 1 } } });
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0); // anchor: bottom centre
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = 3;
  }
  dispose() { this.mat.dispose(); this.mesh.geometry.dispose(); }
}
const useBoard = () => { const b = useMemo(() => new Board(), []); useEffect(() => () => b.dispose(), [b]); return b; };
const _q = new THREE.Quaternion();
/** place a board: bottom centre at pos, `h` metres tall (design height dh, width dw), facing the camera */
const placeBoard = (b: Board, st: ReturnType<typeof useStage>, pos: V3, dw: number, dh: number, h: number, scale: number, dx = 0) => {
  b.mesh.position.set(pos[0], pos[1], pos[2]);
  b.mesh.quaternion.copy(camQuat(st.cam, _q));
  b.mesh.scale.set((h * dw) / dh * scale, h * scale, 1);
  if (dx) b.mesh.translateX(dx * h);
  b.mesh.visible = scale > 0.001;
};
const tierOf = (st: ReturnType<typeof useStage>, pos: V3, h: number, dh: number) => {
  const d = Math.hypot(st.cam.pos[0] - pos[0], st.cam.pos[1] - pos[1], st.cam.pos[2] - pos[2]);
  return tierFor(dh, screenPx(h, d, st.cam.fov, st.pxH), 1.4, 4);
};

// ---------------- money counter ----------------
let measureCtx: CanvasRenderingContext2D | null = null;
const measure = (font: string, s: string) => {
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d")!;
  measureCtx.font = font;
  return measureCtx.measureText(s).width;
};
const FS = 100;            // design font size
const PAD = 36;            // room for outline, drop shadow and glow
const fontD = (px: number) => `${px}px "${DISPLAY}"`;
const fontH = (px: number) => `${px}px "${HAND}"`;

type Glyph = { ch: string; x: number; w: number; p?: number };  // p = rolling digit position (slot mode)
/** hand-inked text: a seeded wobble per glyph, two offset ink strokes, a flat drop shadow, then the fill */
function inkGlyphs(g: CanvasRenderingContext2D, glyphs: Glyph[], y: number, fill: string, seed: number, cellH: number, halo = false) {
  g.font = fontD(FS); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (halo) {
    // soft halo (alpha < .7): the shader adds HDR energy only there, so the bloom glows around crisp digits
    const k = g.getTransform().a, r0 = BR.rng(seed);
    g.save(); g.globalAlpha = 0.6; g.shadowColor = fill; g.shadowBlur = 26 * k; g.fillStyle = fill;
    for (const gl of glyphs) { r0(); r0(); g.fillText(gl.ch === "," ? "," : gl.p === undefined ? gl.ch : "8", gl.x + gl.w / 2, y); }
    g.restore();
  }
  const r = BR.rng(seed);
  for (const gl of glyphs) {
    const rot = (r() - 0.5) * 0.07, dy = (r() - 0.5) * 5, w1 = 15 + r() * 3, w2 = 12 + r() * 3, ox = (r() - 0.5) * 1.6;
    const cx = gl.x + gl.w / 2;
    const one = (ch: string, oy: number) => {
      g.save(); g.translate(cx, y + dy + oy); g.rotate(rot);
      g.fillStyle = INK; g.fillText(ch, 5, 8);                                   // flat drop shadow
      g.strokeStyle = INK; g.lineWidth = w1; g.strokeText(ch, 0, 0);
      g.lineWidth = w2; g.strokeText(ch, ox, 1);                                 // second, offset ink pass
      g.fillStyle = fill; g.fillText(ch, 0, 0);
      g.restore();
    };
    if (gl.p === undefined) { one(gl.ch, 0); continue; }
    // slot reel: current and next digit, clipped to the digit's window
    const base = Math.floor(gl.p), fr = gl.p - base;
    if (fr < 0.02) { one(String(((base % 10) + 10) % 10), 0); continue; }
    g.save(); g.beginPath(); g.rect(gl.x - 14, y - FS * 0.56, gl.w + 28, FS * 1.2); g.clip();   // reel window
    one(String(((base % 10) + 10) % 10), -fr * cellH);
    one(String((((base + 1) % 10) + 10) % 10), (1 - fr) * cellH);
    g.restore();
  }
}

export type CounterState = "normal" | "gold" | "loss";
export type MoneyCounterProps = {
  pos: V3;                  // bottom centre of the counter (e.g. headTop(...) from cast.tsx)
  value?: number;           // shown value (tween it with tween())
  spin?: { from: number; dur: number; to: number; start?: number };  // slot-machine roll to `to` (frames)
  state?: CounterState;
  stateAt?: number;         // frame the state began (gold pulse phase, red flash timing)
  popAt?: number;           // pop-in frame (hidden before)
  size?: number;            // text height in m (default 0.2)
  prefix?: string;
  seed?: number;
};
export const MoneyCounter: React.FC<MoneyCounterProps> = ({ pos, value = 0, spin, state = "normal", stateAt = 0, popAt, size = 0.2, prefix = "$", seed = 3 }) => {
  const st = useStage(), f = st.f, b = useBoard();
  // layout from the final string (spin: the target), digits in fixed-width cells so nothing jumps while counting
  const shown = spin ? spin.to : value, text = formatMoney(shown, prefix);
  const digitW = Math.max(...[..."0123456789"].map((d) => measure(fontD(FS), d)));
  const glyphs: Glyph[] = [];
  let x = PAD;
  const digits = [...text].filter((c) => c >= "0" && c <= "9").length;
  let di = 0;
  for (const ch of text) {
    const isD = ch >= "0" && ch <= "9", w = isD ? digitW : measure(fontD(FS), ch) * (ch === "," ? 0.9 : 1);
    const gl: Glyph = { ch, x, w };
    if (isD && spin) {
      const startStr = String(Math.abs(Math.round(spin.start ?? 0))).padStart(digits, "0").slice(-digits);
      const s0 = Number(startStr[di]), t = Number(ch), spins = 2 + di;
      const stop = spin.from + spin.dur * (0.45 + 0.55 * (digits > 1 ? di / (digits - 1) : 1));
      const u = Math.min(1, Math.max(0, (f - spin.from) / Math.max(1, stop - spin.from)));
      const e = 1 - (1 - u) ** 3;
      gl.p = Math.round((s0 + (t - s0 + 10 * spins) * e) * 30) / 30;  // quantised: fewer distinct drawings
    }
    if (isD) di++;
    glyphs.push(gl); x += w - 4;
  }
  const DW = x + PAD, DH = FS * 1.2 + PAD * 2;
  // colour state
  const since = f - stateAt;
  const flashOn = state === "loss" && since >= 0 && since < 14 && Math.floor(since / 2) % 2 === 0;
  const fill = state === "gold" ? MONEY.gold : state === "loss" ? (flashOn ? "#ffd2c8" : MONEY.loss) : MONEY.normal;
  const halo = state === "gold" || flashOn;
  b.mat.uniforms.uGlow.value = state === "gold" ? 0.8 + 0.25 * Math.sin(since * 0.3) : flashOn ? 0.6 : 0;
  const shake = state === "loss" && since >= 0 && since < 10 ? (since % 2 ? -1 : 1) * 0.04 * (1 - since / 10) : 0;
  // texture
  const k = tierOf(st, pos, size * 1.2 + 0.1, DH);
  const key = `money|${fill}|${halo}|${seed}|${glyphs.map((g) => g.ch + (g.p ?? "")).join("")}`;
  b.mat.uniforms.map.value = canvasTexture(key, Math.ceil(DW * k), Math.ceil(DH * k), k, f,
    (g) => inkGlyphs(g, glyphs, DH / 2, fill, seed, FS * 1.3, halo), false);
  placeBoard(b, st, pos, DW, DH, (size * DH) / FS, popScale(f, popAt), shake);
  return <primitive object={b.mesh} dispose={null} />;
};

// ---------------- name label ----------------
/** paper tag with a brush border, drawn in design units */
function drawTag(g: CanvasRenderingContext2D, w: number, h: number, pad: number, seed: number, fill = PAPER) {
  const pts = BR.wobble(BR.roundPoly([[pad, pad], [w - pad, pad], [w - pad, h - pad], [pad, h - pad]], 22), 1.6, seed);
  BR.fill(g, pts, fill);
  BR.outline(g, pts, { w: 6.5, seed: seed + 1, color: INK, heavy: Math.PI * 0.35 });
}
export type NameLabelProps = {
  pos: V3;                 // bottom centre
  title: string;           // "GEN ALPHA"
  sub?: string;            // "2010–2024"
  size?: number;           // tag height in m (default 0.3)
  popAt?: number;
  tilt?: number;           // degrees (default: seeded, about +-2)
  seed?: number;
  color?: string;          // title colour (default ink)
  paper?: string;
};
export const NameLabel: React.FC<NameLabelProps> = ({ pos, title, sub, size = 0.3, popAt, tilt, seed = 5, color = INK, paper = PAPER }) => {
  const st = useStage(), f = st.f, b = useBoard();
  const t1 = 64, t2 = 46, padIn = 34, pad = 14;
  const w = Math.max(measure(fontD(t1), title), sub ? measure(fontH(t2), sub) : 0) + padIn * 2 + pad * 2;
  const h = pad * 2 + (sub ? 150 : 104);
  const rot = ((tilt ?? (BR.rng(seed)() - 0.5) * 4) * Math.PI) / 180;
  const DW = w + 24, DH = h + 24;   // room for the tilt
  const k = tierOf(st, pos, size, DH);
  b.mat.uniforms.map.value = canvasTexture(`tag|${title}|${sub}|${seed}|${color}|${paper}|${rot.toFixed(3)}`, Math.ceil(DW * k), Math.ceil(DH * k), k, f, (g) => {
    g.translate(DW / 2, DH / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
    drawTag(g, w, h, pad, seed, paper);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = color; g.font = fontD(t1); g.fillText(title, w / 2, pad + (sub ? 52 : h / 2 - pad + 4));
    if (sub) { g.fillStyle = INK; g.font = fontH(t2); g.fillText(sub, w / 2, pad + 108); }
  }, false);
  placeBoard(b, st, pos, DW, DH, (size * DH) / h, popScale(f, popAt));
  return <primitive object={b.mesh} dispose={null} />;
};

// ---------------- screen overlays (DOM) ----------------
/** a brush-drawn panel on a DOM canvas (paper strip, card, bubble) */
export const BrushPanel: React.FC<{ w: number; h: number; fill?: string; ink?: string; seed?: number; radius?: number; lineW?: number; style?: React.CSSProperties }> =
  ({ w, h, fill = PAPER, ink = INK, seed = 7, radius = 26, lineW = 7, style }) => {
    const ref = useRef<HTMLCanvasElement>(null);
    const dpr = typeof window !== "undefined" ? Math.max(1, window.devicePixelRatio || 1) : 1;
    useLayoutEffect(() => {
      const cv = ref.current; if (!cv) return;
      const g = cv.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const p = lineW * 1.6;
      const pts = BR.wobble(BR.roundPoly([[p, p], [w - p, p], [w - p, h - p], [p, h - p]], radius), Math.min(2.5, h * 0.012), seed);
      BR.fill(g, pts, fill);
      if (lineW > 0) BR.outline(g, pts, { w: lineW, seed: seed + 1, color: ink, heavy: Math.PI * 0.35 });
    }, [w, h, fill, ink, seed, radius, lineW, dpr]);
    return <canvas ref={ref} width={Math.ceil(w * dpr)} height={Math.ceil(h * dpr)} style={{ width: w, height: h, position: "absolute", ...style }} />;
  };

const inkText = (px: number, color: string, stroke = INK): React.CSSProperties => ({
  color, WebkitTextStroke: `${Math.max(2, px * 0.09)}px ${stroke}`, paintOrder: "stroke fill",
  textShadow: `${px * 0.05}px ${px * 0.07}px 0 ${stroke}`,
});

/** slam-in caption at the top of the frame (scale 2.2 -> 1 with a squash), optional exit */
export const TopCaption: React.FC<{ text: string; at: number; until?: number; top?: number; size?: number; color?: string; panel?: boolean; tilt?: number; seed?: number }> =
  ({ text, at, until, top = 200, size = 92, color = "#ffffff", panel = true, tilt = -2, seed = 11 }) => {
    const f = useCurrentFrame();
    if (f < at || (until !== undefined && f >= until + 5)) return null;
    const u = f - at;
    const SL = [2.3, 1.55, 1.08, 0.93, 0.98, 1.0];
    let s = u < SL.length ? SL[u] : 1, op = Math.min(1, (u + 1) / 2);
    if (until !== undefined && f >= until) { const e = (f - until + 1) / 5; s *= 1 - 0.4 * e; op *= 1 - e; }
    const tw = measure(fontD(size), text) + size * 0.9, th = size * 1.55;
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: "50%", top, width: tw, height: th, marginLeft: -tw / 2, transform: `scale(${s}) rotate(${tilt}deg)`, opacity: op }}>
          {panel ? <BrushPanel w={tw} h={th} fill={INK} ink={INK} seed={seed} radius={18} lineW={0} /> : null}
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontSize: size, lineHeight: 1, paddingTop: size * 0.12, ...inkText(size, color) }}>{text}</div>
        </div>
      </AbsoluteFill>
    );
  };

/** full-screen title card ("1 YEAR LATER"): paper page, slams in, fades out */
export const TitleCard: React.FC<{ text: string; sub?: string; at: number; until: number; bg?: string; color?: string; seed?: number }> =
  ({ text, sub, at, until, bg = "#f3e5c8", color = INK, seed = 21 }) => {
    const f = useCurrentFrame();
    if (f < at || f >= until) return null;
    const u = f - at, out = until - f;
    const op = Math.min(1, (u + 1) / 3, out / 4);
    const s = u < 6 ? [1.6, 1.25, 1.06, 0.97, 1.0, 1.0][u] : 1 + 0.002 * (u - 6);  // creep, never static
    const pw = Math.min(1040, Math.max(measure(fontD(150), text), sub ? measure(fontH(70), sub) : 0) + 170), ph = sub ? 430 : 330;
    return (
      <AbsoluteFill style={{ background: bg, opacity: op, alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <BrushPanel w={pw} h={ph} fill={PAPER} seed={seed} radius={30} lineW={9} style={{ left: (1080 - pw) / 2, top: (1920 - ph) / 2, transform: `scale(${s})` }} />
        <div style={{ position: "relative", textAlign: "center", transform: `scale(${s})` }}>
          <div style={{ fontFamily: DISPLAY, fontSize: 150, lineHeight: 1, color, paddingTop: 18, whiteSpace: "nowrap" }}>{text}</div>
          {sub ? <div style={{ fontFamily: HAND, fontSize: 70, color: INK, marginTop: 18 }}>{sub}</div> : null}
        </div>
      </AbsoluteFill>
    );
  };

/** pop-up card, e.g. a social-media post (no real brand): avatar, name, handle, text, likes */
export const PopupCard: React.FC<{ at: number; until?: number; x?: number; y?: number; width?: number; name: string; handle?: string; text: string;
  likes?: number; avatar?: string; tilt?: number; seed?: number }> =
  ({ at, until, x = 90, y = 1180, width = 900, name, handle, text, likes, avatar = "#ff7f2a", tilt = 1.5, seed = 31 }) => {
    const f = useCurrentFrame();
    if (f < at || (until !== undefined && f >= until + 5)) return null;
    let s = backOut((f - at + 1) / 8), op = 1;
    if (until !== undefined && f >= until) { const e = (f - until + 1) / 5; s *= 1 - 0.5 * e; op = 1 - e; }
    const lines = Math.max(1, Math.ceil(measure(fontH(54), text) / (width - 110)));
    const h = 210 + lines * 64 + (likes !== undefined ? 70 : 0);
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: x, top: y, width, height: h, transform: `scale(${s}) rotate(${tilt}deg)`, transformOrigin: "50% 100%", opacity: op }}>
          <BrushPanel w={width} h={h} fill="#ffffff" seed={seed} radius={34} lineW={8} />
          <AvatarDot color={avatar} seed={seed} />
          <div style={{ position: "absolute", left: 180, top: 50, fontFamily: DISPLAY, fontSize: 50, color: INK, lineHeight: 1 }}>{name}</div>
          {handle ? <div style={{ position: "absolute", left: 180, top: 104, fontFamily: HAND, fontSize: 40, color: "#7a6a60" }}>{handle}</div> : null}
          <div style={{ position: "absolute", left: 55, right: 55, top: 175, fontFamily: HAND, fontSize: 54, lineHeight: "64px", color: INK }}>{text}</div>
          {likes !== undefined ? <div style={{ position: "absolute", left: 55, bottom: 40, fontFamily: DISPLAY, fontSize: 42, color: "#e5443a" }}>♥ {likes.toLocaleString("en-US")}</div> : null}
        </div>
      </AbsoluteFill>
    );
  };
const AvatarDot: React.FC<{ color: string; seed: number }> = ({ color, seed }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const dpr = typeof window !== "undefined" ? Math.max(1, window.devicePixelRatio || 1) : 1;
  useLayoutEffect(() => {
    const g = ref.current?.getContext("2d"); if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 110, 110);
    const pts = BR.blob(55, 55, 44, 44, { wob: 0.03, seed });
    BR.fill(g, pts, color); BR.outline(g, pts, { w: 6, seed: seed + 2, color: INK });
  }, [color, seed, dpr]);
  return <canvas ref={ref} width={110 * dpr} height={110 * dpr} style={{ position: "absolute", left: 50, top: 36, width: 110, height: 110 }} />;
};
