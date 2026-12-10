// READY — the 2026 screens (agent D). Everything DRAWN with the brush kit (characters/brush.js via gen01 genz/draw) and
// the channel fonts, a pure function of (kind, t, opts). Design space 640 x 360 (the laptop glass, gen04 LAPTOP_M); big
// type, few words (read on a phone). All invented: no logos, no real apps.
//   "mimic"   Alpha's Chromebook (t = frames since a2's start; beats in MimicBeats): desktop -> click the MIMIC icon
//             (openAt) -> splash "AI that copies anyone" -> home (COPY A VOICE) -> voice: Mom's message + waveform
//             (voiceAt) -> VOICE COPIED ✓ (copiedAt) -> [videoAt < callAt: the old "making a video" step] -> the VOICE call:
//             "Mom" (AI voice) calling School office (callAt), connected + talking (talkAt), bubble "He's sick today."
//   "ended"   a4: the call ended ✓ card; at dingAt a big NEW EMAIL toast drops in from the top
//   "email"   a5: the email "Feel better! :)" / "Here's your link to join class from home." + JOIN CLASS (pulses at joinAt)
//   "class"   the video-class grid (drawClassGrid: the teacher waving in the big tile, 7 classmates, "You" = Alpha in
//             pajamas waving weakly); joinAt = tiles pop in one by one (h2 may reuse it)
//   "office"  the secretary's monitor (a3): the parent call ("Leo's mom", live waveform) on the left, ATTENDANCE on the
//             right, EXCUSED ✓ at excuseAt, CLASS LINK SENT at sendAt
//   email: linkAt highlights "link", clickAt = the cursor clicks JOIN CLASS; class grid layout "big" = teacher + "You" 2x2
import { B, DISPLAY, HAND, INK, Pt, clamp01, hash, pop, rect, rrect, text, textW } from "../../../gen01/locations/genz/draw";
import { paintExtra, paintCast, exId, exPose, exExpr, exOutfit, exFrames, aPose, aExpr } from "./people2d";
import type { CastLook } from "./people2d";

export const SCR7 = { dw: 640, dh: 360 };
const W = 640, H = 360;
export type A26Screen = "off" | "mimic" | "ended" | "email" | "class" | "office";

// ---------------------------------------------------------------- palette
const VIO = "#1d1640", VIO2 = "#2c2160", LAV = "#b45cff", PINK = "#ff5ad1", MINT = "#38dca8", CREAM = "#fff7ec", GREEN = "#2fbf5a";

// ---------------------------------------------------------------- small drawn bits
const ease = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
function check(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number, color = GREEN) {
  const c = B.blob(x, y, s, s * 0.96, { seed, wob: 0.04 });
  B.fill(g, c, color);
  B.stroke(g, [[x - s * 0.45, y + s * 0.02], [x - s * 0.12, y + s * 0.36], [x + s * 0.48, y - s * 0.34]], { w: s * 0.26, seed: seed + 1, color: "#ffffff", taper: [0.05, 0.1] });
}
/** the MIMIC icon: a round face split in two colours (the original + its copy), two eyes, one grin */
export function mimicIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed = 1) {
  const face = B.blob(x, y, r, r * 0.97, { seed, wob: 0.035 });
  B.fill(g, face, LAV);
  B.clip(g, face, () => B.fill(g, rect(x, y - r * 1.2, r * 1.3, r * 2.4), PINK));
  B.outline(g, face, { w: Math.max(1.5, r * 0.11), seed: seed + 1, color: INK, k: 0.35 });
  B.dab(g, x - r * 0.36, y - r * 0.18, r * 0.13, r * 0.18, INK, seed + 2);
  B.dab(g, x + r * 0.36, y - r * 0.18, r * 0.13, r * 0.18, INK, seed + 3);
  B.stroke(g, B.arcPts(x, y + r * 0.08, r * 0.46, r * 0.38, 0.35, Math.PI - 0.35, 16), { w: Math.max(1.4, r * 0.11), seed: seed + 4, color: INK, taper: [0.2, 0.2] });
}
function micIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, seed: number) {
  const cap = B.blob(x, y - s * 0.25, s * 0.32, s * 0.5, { seed, wob: 0.03 });
  B.fill(g, cap, color);
  B.stroke(g, B.arcPts(x, y - s * 0.05, s * 0.52, s * 0.5, 0.1, Math.PI - 0.1, 14), { w: s * 0.12, seed: seed + 1, color, taper: [0, 0] });
  B.stroke(g, [[x, y + s * 0.45], [x, y + s * 0.72]], { w: s * 0.12, seed: seed + 2, color, taper: [0, 0] });
  B.stroke(g, [[x - s * 0.3, y + s * 0.74], [x + s * 0.3, y + s * 0.74]], { w: s * 0.12, seed: seed + 3, color, taper: [0, 0] });
}
function filmIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, seed: number) {
  B.fill(g, rrect(x - s * 0.62, y - s * 0.42, s * 0.9, s * 0.84, s * 0.14, seed, 0.4), color);
  B.fill(g, B.wobble([[x + s * 0.32, y - s * 0.1], [x + s * 0.7, y - s * 0.38], [x + s * 0.7, y + s * 0.38], [x + s * 0.32, y + s * 0.1]], 0.6, seed + 1, true), color);
}
function phoneIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, seed: number) {
  const P: Pt[] = [[x - s * 0.5, y - s * 0.38], [x - s * 0.26, y - s * 0.56], [x - s * 0.08, y - s * 0.22], [x - s * 0.22, y - s * 0.08], [x + s * 0.1, y + s * 0.22], [x + s * 0.24, y + s * 0.08], [x + s * 0.56, y + s * 0.28], [x + s * 0.38, y + s * 0.52], [x - s * 0.5, y - s * 0.1]];
  B.fill(g, B.wobble(B.roundPoly(P, s * 0.12), 0.5, seed, true), color);
}
function envelope(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, color = "#ffffff") {
  const P = rrect(x - w / 2, y - h / 2, w, h, h * 0.12, seed, 0.6);
  B.fill(g, P, color); B.outline(g, P, { w: Math.max(2, h * 0.08), seed: seed + 1, color: INK, k: 0.3 });
  B.stroke(g, [[x - w / 2 + 3, y - h / 2 + 3], [x, y + h * 0.08], [x + w / 2 - 3, y - h / 2 + 3]], { w: Math.max(2, h * 0.08), seed: seed + 2, color: INK, taper: [0.1, 0.1] });
}
/** a drawn smiley (instead of an emoji glyph) */
function smiley(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const f = B.blob(x, y, r, r, { seed, wob: 0.04 });
  B.fill(g, f, "#ffd23a"); B.outline(g, f, { w: Math.max(1.5, r * 0.12), seed: seed + 1, color: INK, k: 0.3 });
  B.dab(g, x - r * 0.34, y - r * 0.2, r * 0.11, r * 0.17, INK, seed + 2); B.dab(g, x + r * 0.34, y - r * 0.2, r * 0.11, r * 0.17, INK, seed + 3);
  B.stroke(g, B.arcPts(x, y + r * 0.02, r * 0.52, r * 0.46, 0.4, Math.PI - 0.4, 14), { w: Math.max(1.4, r * 0.12), seed: seed + 4, color: INK, taper: [0.2, 0.2] });
}
function cursor(g: CanvasRenderingContext2D, x: number, y: number, s = 1, click = 0) {
  if (click > 0 && click < 1) { g.save(); g.globalAlpha = 1 - click; B.outline(g, B.blob(x, y, 8 + 18 * click, 8 + 18 * click, { seed: 7, wob: 0.03 }), { w: 3, seed: 8, color: "#ffffff", k: 0.2 }); g.restore(); }
  const P: Pt[] = [[x, y], [x, y + 22 * s], [x + 6 * s, y + 17 * s], [x + 10 * s, y + 26 * s], [x + 14 * s, y + 24 * s], [x + 10 * s, y + 15 * s], [x + 17 * s, y + 15 * s]];
  B.fill(g, P, "#ffffff"); B.outline(g, P, { w: 2.2 * s, seed: 9, color: INK, k: 0.2 });
}
/** the laptop's own bottom shelf: a slim bar, a few round app dots, the time (school morning) */
function shelf(g: CanvasRenderingContext2D, dots = true) {
  g.fillStyle = "rgba(16,14,30,0.72)"; g.fillRect(0, H - 22, W, 22);
  if (dots) for (let k = 0; k < 5; k++) B.dab(g, 262 + k * 29, H - 11, 7.5, 7.5, ["#3a8ee8", "#ffcf3a", "#5ad67a", "#ff6a5a", LAV][k], 40 + k);
  text(g, "8:12", W - 30, H - 11, { size: 14, font: HAND, color: "#ffffff", align: "center" });
}
const appBar = (g: CanvasRenderingContext2D, right?: string) => {
  g.fillStyle = VIO2; g.fillRect(0, 0, W, 44);
  mimicIcon(g, 28, 22, 15, 51);
  text(g, "MIMIC", 54, 24, { size: 26, font: DISPLAY, color: "#ffffff", align: "left" });
  B.fill(g, rrect(150, 12, 36, 22, 9, 52, 0.3), PINK);
  text(g, "AI", 168, 24, { size: 17, font: DISPLAY, color: "#ffffff", align: "center" });
  if (right) text(g, right, W - 20, 24, { size: 18, font: HAND, color: "#cfc6ff", align: "right" });
};

// ---------------------------------------------------------------- Mom (mom26: an AI video of her, "too smooth")
export type MomOpts = { talk?: boolean; t?: number; smooth?: boolean; ai?: boolean };
const MOM_ID = () => exId("mom26", "womanLong");
const momLook = (t: number, talk: boolean, ai = false) => {
  const id = MOM_ID(), pose = exPose("callTalk", "stand"), n = exFrames(pose);
  const fr = talk && n > 1 ? Math.floor(t / 4) % n : 0;
  const expr = ai ? exExpr("aiSmile", "happy") : talk && n <= 1 ? (Math.floor(t / 4) % 2 ? exExpr("grin", "happy") : "happy") : "happy";
  return { id, outfit: id === "mom26" ? exOutfit("mom2026", "casual") : "casual", pose, frame: fr, expr, look: 0, seed: 26 };
};
/** a video frame of Mom inside (x, y, w, h): her living room behind, head + shoulders; `smooth` = the AI sheen */
export function momVideo(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, o: MomOpts = {}) {
  const { talk = false, smooth = true, ai = false } = o;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  // a tidy, too-perfect living room: warm wall, a framed print, a plant, a lamp glow
  g.fillStyle = "#efd9c0"; g.fillRect(x, y, w, h);
  B.fill(g, rect(x, y + h * 0.78, w, h * 0.22), "#d9bfa2");
  B.fill(g, rrect(x + w * 0.08, y + h * 0.12, w * 0.22, h * 0.26, 3, 61, 0.4), "#9cc3c9");
  B.outline(g, rrect(x + w * 0.08, y + h * 0.12, w * 0.22, h * 0.26, 3, 61, 0.4), { w: 2, seed: 62, color: "#8a6a4a", k: 0.2 });
  B.fill(g, B.blob(x + w * 0.86, y + h * 0.62, w * 0.08, h * 0.2, { seed: 63, wob: 0.08 }), "#5f9a5a");
  g.save(); g.globalAlpha = 0.5; B.dab(g, x + w * 0.82, y + h * 0.18, w * 0.12, w * 0.12, "#fff2c8", 64); g.restore();
  const r = Math.min(w * 0.17, h * 0.27);
  g.save();
  if (smooth) g.filter = `blur(${(r * 0.012).toFixed(2)}px) saturate(1.12) brightness(1.04)`;
  paintExtra(g, momLook(t, talk, ai), x + w * 0.5, y + h * 0.42, r);
  g.restore();
  if (smooth) {
    // the "too perfect" AI glow: a soft halo + two sparkles that twinkle
    g.save(); g.globalAlpha = 0.16; B.dab(g, x + w * 0.5, y + h * 0.42, r * 1.5, r * 1.5, "#ffffff", 65); g.restore();
    for (let k = 0; k < 2; k++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 0.5 + k * 2.4), sx = x + w * (0.3 + k * 0.42), sy = y + h * (0.24 + k * 0.08), s = r * 0.16 * (0.6 + 0.4 * tw);
      B.fill(g, [[sx, sy - s * 1.6], [sx + s * 0.35, sy - s * 0.35], [sx + s * 1.6, sy], [sx + s * 0.35, sy + s * 0.35], [sx, sy + s * 1.6], [sx - s * 0.35, sy + s * 0.35], [sx - s * 1.6, sy], [sx - s * 0.35, sy - s * 0.35]], "#ffffff");
    }
  }
  g.restore();
}

// ---------------------------------------------------------------- "mimic": a1 + a2
export type MimicBeats = { openAt: number; voiceAt: number; copiedAt: number; videoAt: number; callAt: number; talkAt: number; bubbleAt: number };
export const MIMIC_DEFAULT: MimicBeats = { openAt: 40, voiceAt: 75, copiedAt: 102, videoAt: 112, callAt: 132, talkAt: 138, bubbleAt: 148 };
function desktop(g: CanvasRenderingContext2D, t: number, b: MimicBeats) {
  // morning wallpaper: peach sky, soft hills
  const bands = ["#ffd8b0", "#ffcaa6", "#f7b8a6", "#e8a8b0"];
  bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 70, W, 74); });
  B.fill(g, B.wobble([[0, 250], [140, 205], [300, 240], [470, 190], [640, 228], [640, 360], [0, 360]], 5, 70, true), "#8ab89a");
  B.fill(g, B.wobble([[0, 300], [220, 268], [430, 300], [640, 272], [640, 360], [0, 360]], 4, 71, true), "#6a9a80");
  B.dab(g, 500, 96, 34, 34, "#fff0c0", 72);
  // the dock: 5 app tiles, the MIMIC one in the middle
  B.fill(g, rrect(156, 284, 328, 62, 18, 73, 0.4), "rgba(255,255,255,0.55)");
  const cols = ["#3a8ee8", "#ffcf3a", null, "#5ad67a", "#ff6a5a"];
  cols.forEach((c, k) => {
    const x = 196 + k * 62;
    if (c) B.fill(g, rrect(x - 22, 293, 44, 44, 11, 74 + k, 0.4), c);
    else { B.fill(g, rrect(x - 24, 291, 48, 48, 12, 74 + k, 0.4), VIO); mimicIcon(g, x, 315, 17, 80); }
  });
  // cursor glides to the icon, clicks at openAt
  const u = ease((t - (b.openAt - 22)) / 18), cx = 430 + (318 - 430) * u, cy = 160 + (318 - 160) * u;
  cursor(g, cx, cy, 1.1, (t - b.openAt + 1) / 6);
  shelf(g, false);
}
function splash(g: CanvasRenderingContext2D, t: number) {
  g.fillStyle = VIO; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 18; i++) B.dab(g, 30 + hash(i, 81) * 580, 20 + hash(i, 82) * 300, 1.5 + hash(i, 83) * 2, 1.5 + hash(i, 83) * 2, "#e8deff", 84 + i);
  const s = pop(clamp01(t / 7));
  g.save(); g.translate(320, 128); g.scale(s, s); mimicIcon(g, 0, 0, 58, 85); g.restore();
  text(g, "MIMIC", 320, 232, { size: 72, font: DISPLAY, color: "#ffffff", ink: INK, lw: 6, align: "center", alpha: clamp01((t - 2) / 4) });
  text(g, "AI that copies anyone", 320, 290, { size: 30, font: HAND, color: "#d9ccff", align: "center", alpha: clamp01((t - 5) / 4) });
}
function home(g: CanvasRenderingContext2D, t: number) {
  g.fillStyle = VIO; g.fillRect(0, 0, W, H);
  appBar(g);
  const card = (x: number, label1: string, label2: string, col: string, icon: (x: number, y: number) => void, hot: boolean, seed: number) => {
    const P = rrect(x, 74, 270, 240, 22, seed, 0.5);
    B.fill(g, P, hot ? col : VIO2);
    B.outline(g, P, { w: 3, seed: seed + 1, color: hot ? "#ffffff" : col, k: 0.2 });
    icon(x + 135, 150);
    text(g, label1, x + 135, 236, { size: 38, font: DISPLAY, color: "#ffffff", align: "center" });
    text(g, label2, x + 135, 278, { size: 38, font: DISPLAY, color: "#ffffff", align: "center" });
  };
  const hot = t > 6;
  card(36, "COPY A", "VOICE", PINK, (x, y) => micIcon(g, x, y, 58, "#ffffff", 90), hot, 91);
  card(334, "MAKE A", "VIDEO", LAV, (x, y) => filmIcon(g, x, y, 62, "#ffffff", 92), false, 93);
  cursor(g, 210 + 10 * ease(t / 8), 250 - 30 * ease(t / 8), 1.1, hot ? (t - 6) / 6 : 0);
}
function waveform(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, p: number, col: string, dim: string, t: number) {
  const n = 42, bw = w / n;
  for (let i = 0; i < n; i++) {
    const a = 0.25 + 0.75 * Math.abs(Math.sin(i * 0.9) * 0.6 + Math.sin(i * 0.37 + 1) * 0.5) * (0.65 + 0.35 * hash(i, 101));
    const on = i / n < p, live = on && i / n > p - 0.08;
    const hh = h * a * (live ? 1 + 0.25 * Math.sin(t * 2 + i) : 1);
    B.fill(g, rrect(x + i * bw + bw * 0.18, y - hh / 2, bw * 0.64, hh, bw * 0.3, 102 + i, 0), on ? col : dim);
  }
}
function voice(g: CanvasRenderingContext2D, t: number, b: MimicBeats) {
  g.fillStyle = VIO; g.fillRect(0, 0, W, H);
  appBar(g, "copy a voice");
  // Mom's sample chip: her face in a circle + "Mom"
  const cx = 92, cy = 128;
  B.clip(g, B.blob(cx, cy, 46, 46, { seed: 110, wob: 0.02 }), () => momVideo(g, cx - 70, cy - 56, 140, 112, 0, { smooth: false }));
  B.outline(g, B.blob(cx, cy, 46, 46, { seed: 110, wob: 0.02 }), { w: 3.5, seed: 111, color: PINK, k: 0.2 });
  text(g, "Mom", 160, 112, { size: 50, font: DISPLAY, color: "#ffffff", align: "left" });
  text(g, "voice message, 0:08", 162, 152, { size: 22, font: HAND, color: "#b9addf", align: "left" });
  const copied = t >= b.copiedAt;
  const p = clamp01((t - b.voiceAt + 4) / Math.max(1, b.copiedAt - b.voiceAt));
  waveform(g, 40, 232, 560, 92, copied ? 1 : p, copied ? GREEN : PINK, "#4a3f80", t);
  if (!copied) {
    text(g, `Copying voice... ${Math.round(p * 100)}%`, 320, 312, { size: 28, font: HAND, color: "#ffffff", align: "center" });
  } else {
    const u = pop(clamp01((t - b.copiedAt) / 6));
    g.save(); g.translate(320, 232); g.scale(u, u);
    B.fill(g, rrect(-250, -48, 500, 96, 30, 112, 0.5), GREEN);
    B.outline(g, rrect(-250, -48, 500, 96, 30, 112, 0.5), { w: 4, seed: 113, color: INK, k: 0.3 });
    text(g, "VOICE COPIED", -24, 4, { size: 50, font: DISPLAY, color: "#ffffff", ink: INK, lw: 4, align: "center" });
    check(g, 196, 0, 30, 114, "#ffffff");
    B.stroke(g, [[183, 1], [192, 12], [210, -12]], { w: 7, seed: 115, color: GREEN, taper: [0.05, 0.1] });
    g.restore();
  }
  shelf(g, false);
}
function making(g: CanvasRenderingContext2D, t: number, b: MimicBeats) {
  g.fillStyle = VIO; g.fillRect(0, 0, W, H);
  appBar(g, "make a video");
  const p = clamp01((t - b.videoAt) / Math.max(1, b.callAt - b.videoAt - 3));
  // Mom's face resolving: blocky (drawn small + scaled up) -> smooth
  const x = 150, y = 58, w = 340, h = 210;
  const k = p < 0.75 ? [8, 14, 24, 40][Math.min(3, Math.floor(p * 5.4))] : 0;
  if (k) {
    const cv = document.createElement("canvas"); cv.width = k * 1.62 | 0; cv.height = k;
    const c = cv.getContext("2d")!; c.scale(cv.width / w, cv.height / h); momVideo(c, 0, 0, w, h, 0, { smooth: false });
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(cv, x, y, w, h); g.restore();
  } else momVideo(g, x, y, w, h, t, { smooth: true });
  B.outline(g, rrect(x, y, w, h, 10, 120, 0.4), { w: 4, seed: 121, color: LAV, k: 0.2 });
  B.fill(g, rrect(150, 290, 340, 18, 9, 122, 0.2), "#3a2f70");
  B.fill(g, rrect(150, 290, Math.max(18, 340 * p), 18, 9, 123, 0.2), PINK);
  text(g, "Making video...", 320, 326, { size: 26, font: HAND, color: "#ffffff", align: "center" });
}
/** Mom's round avatar (her photo) with a ring */
function momAvatar(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, ring: string, seed: number, ai = false, t = 0) {
  const c = B.blob(cx, cy, r, r, { seed, wob: 0.02 });
  B.clip(g, c, () => momVideo(g, cx - r * 1.5, cy - r * 1.2, r * 3, r * 2.4, t, { smooth: false, ai, talk: ai && t > 0 }));
  B.outline(g, c, { w: Math.max(3, r * 0.08), seed: seed + 1, color: ring, k: 0.2 });
}
/** the call (v2: a VOICE call made with the copied voice): "Calling School office..." -> connected, Mom's avatar
 *  pulsing with an "AI voice" tag, her live waveform, her line in a bubble */
function call(g: CanvasRenderingContext2D, t: number, b: MimicBeats, label = "School office") {
  g.fillStyle = VIO; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) B.dab(g, 30 + hash(i, 181) * 580, 20 + hash(i, 182) * 300, 1.5 + hash(i, 183) * 2, 1.5 + hash(i, 183) * 2, "#4a3f90", 184 + i);
  appBar(g, "call");
  const talking = t >= b.talkAt;
  const u = pop(clamp01((t - b.callAt) / 6));
  // ringing rings / talking pulse around the avatar
  const cx = 150, cy = 178, r = 74;
  for (let k = 0; k < 2; k++) {
    const ph = ((t - b.callAt) / 14 + k * 0.5) % 1;
    g.save(); g.globalAlpha = (1 - ph) * 0.55 * u;
    B.outline(g, B.blob(cx, cy, r + 8 + ph * 40, r + 8 + ph * 40, { seed: 186 + k, wob: 0.02 }), { w: 4, seed: 188 + k, color: talking ? PINK : MINT, k: 0.1 });
    g.restore();
  }
  momAvatar(g, cx, cy, r, PINK, 190, true, talking ? t - b.talkAt + 1 : 0);
  // the "AI voice" tag under her
  B.fill(g, rrect(cx - 62, cy + r - 6, 124, 32, 14, 192, 0.3), PINK);
  text(g, "AI voice", cx, cy + r + 10, { size: 22, font: DISPLAY, color: "#ffffff", align: "center" });
  text(g, "Mom", 270, 96, { size: 50, font: DISPLAY, color: "#ffffff", align: "left" });
  // the call pill: green phone + who we call
  g.save(); g.translate(270, 150); g.scale(u, u);
  const tw = textW(g, label, 32, DISPLAY) + 84;
  B.fill(g, rrect(0, -24, tw, 48, 24, 193, 0.4), GREEN);
  B.outline(g, rrect(0, -24, tw, 48, 24, 193, 0.4), { w: 3, seed: 194, color: INK, k: 0.25 });
  phoneIcon(g, 32, 1, 28, "#ffffff", 195);
  text(g, label, 60, 2, { size: 32, font: DISPLAY, color: "#ffffff", align: "left" });
  g.restore();
  if (!talking) {
    const dots = ".".repeat(1 + (Math.floor((t - b.callAt) / 5) % 3));
    text(g, `Calling${dots}`, 272, 200, { size: 28, font: HAND, color: "#d9ccff", align: "left", alpha: u });
  } else {
    const secs = Math.max(0, Math.floor((t - b.talkAt) / 30));
    text(g, `0:0${Math.min(9, secs + 1)}`, 272, 200, { size: 28, font: HAND, color: "#d9ccff", align: "left" });
    const n = 30, bw = 330 / n;
    for (let i = 0; i < n; i++) {
      const a = 0.18 + 0.82 * Math.abs(Math.sin(t * 0.9 + i * 1.3) * 0.6 + Math.sin(t * 0.37 + i * 0.5) * 0.4) * (0.6 + 0.4 * hash(i, 199));
      B.fill(g, rrect(272 + i * bw + bw * 0.18, 250 - 28 * a, bw * 0.64, 56 * a, bw * 0.3, 200 + i, 0), PINK);
    }
  }
  shelf(g, false);
  if (t >= b.bubbleAt) {
    const v = pop(clamp01((t - b.bubbleAt) / 6));
    g.save(); g.translate(430, 312); g.scale(v, v);
    const P = B.wobble([[-180, -32], [180, -32], [186, 28], [-120, 32], [-170, 52], [-152, 30], [-186, 26]], 1.2, 196, true);
    B.fill(g, P, "#ffffff"); B.outline(g, P, { w: 3.5, seed: 197, color: INK, k: 0.3 });
    text(g, "He's sick today.", 0, 0, { size: 34, font: HAND, color: "#1e1a30", align: "center" });
    g.restore();
  }
}
export function drawMimic(g: CanvasRenderingContext2D, t: number, b: MimicBeats = MIMIC_DEFAULT) {
  if (t < b.openAt) return desktop(g, t, b);
  if (t < b.openAt + 12) return splash(g, t - b.openAt);
  if (t < b.voiceAt - 4) return home(g, t - b.openAt - 12);
  if (t < b.videoAt) return voice(g, t, b);
  if (t < b.callAt) return making(g, t, b);
  return call(g, t, b);
}
const mimicKey = (t: number, b: MimicBeats) => {
  const f = Math.floor(t);
  if (f < b.openAt - 23) return "m|desk0";
  if (f >= b.openAt + 12 + 14 && f < b.voiceAt - 4) return "m|home";
  return `m|${f}`;
};

// ---------------------------------------------------------------- "ended" (a4): call ended -> NEW EMAIL toast
export type EndedBeats = { dingAt: number };
function ended(g: CanvasRenderingContext2D, t: number, b: EndedBeats) {
  g.fillStyle = VIO; g.fillRect(0, 0, W, H);
  appBar(g);
  check(g, 320, 150, 62, 140);
  text(g, "CALL ENDED", 320, 252, { size: 52, font: DISPLAY, color: "#ffffff", align: "center" });
  text(g, "School office · 0:12", 320, 298, { size: 26, font: HAND, color: "#b9addf", align: "center" });
  shelf(g);
  if (t >= b.dingAt) {
    const u = pop(clamp01((t - b.dingAt) / 7), 1.8);
    g.save(); g.translate(0, (u - 1) * 150);
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 0, W, 150 * u);
    const P = rrect(40, 14, 560, 118, 22, 141, 0.5);
    B.fill(g, P, "#ffd23a"); B.outline(g, P, { w: 4, seed: 142, color: INK, k: 0.3 });
    envelope(g, 112, 72, 92, 64, 143);
    B.dab(g, 154, 44, 13, 13, "#ff3a3a", 144);
    text(g, "NEW EMAIL", 186, 56, { size: 50, font: DISPLAY, color: "#1e1a30", align: "left" });
    text(g, "from: School office", 188, 104, { size: 30, font: HAND, color: "#3a3450", align: "left" });
    g.restore();
  }
}
const endedKey = (t: number, b: EndedBeats) => `e|${Math.max(-1, Math.min(Math.floor(t) - b.dingAt, 8))}`;

// ---------------------------------------------------------------- "email" (a5)
export type EmailBeats = { openAt: number; joinAt: number; linkAt?: number; clickAt?: number };
function email(g: CanvasRenderingContext2D, t: number, b: EmailBeats) {
  g.fillStyle = "#e9ecf3"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, 40);
  envelope(g, 30, 20, 30, 21, 150, "#ffd23a");
  text(g, "Inbox", 56, 21, { size: 24, font: HAND, color: "#3a4256", align: "left" });
  const u = ease((t - b.openAt) / 7);
  g.save(); g.translate(0, (1 - u) * 300);
  const P = rrect(18, 50, 604, 282, 16, 151, 0.4);
  B.fill(g, P, "#ffffff"); B.outline(g, P, { w: 2.5, seed: 152, color: "#c9cfdc", k: 0.2 });
  // sender: a school-bell avatar + "School office"
  B.fill(g, B.blob(56, 86, 22, 22, { seed: 153, wob: 0.03 }), "#2f6fd6");
  B.fill(g, B.wobble([[46, 94], [48, 78], [56, 72], [64, 78], [66, 94]], 0.6, 154, true), "#ffd23a");
  text(g, "School office", 90, 86, { size: 24, font: HAND, color: "#5a6276", align: "left" });
  text(g, "Feel better!", 40, 138, { size: 50, font: DISPLAY, color: "#1e2a4a", align: "left" });
  smiley(g, 40 + textW(g, "Feel better!", 50, DISPLAY) + 34, 134, 22, 155);
  if (b.linkAt !== undefined && t >= b.linkAt) {
    // "link": a yellow highlighter stroke grows behind the word
    const x0 = 40 + textW(g, "Here's your ", 36, HAND), lw = textW(g, "link", 36, HAND), k = ease((t - b.linkAt) / 5);
    B.stroke(g, [[x0 - 4, 194], [x0 - 4 + (lw + 8) * k, 192]], { w: 30, seed: 159, color: "rgba(255,214,58,0.75)", taper: [0, 0] });
  }
  text(g, "Here's your link to join", 40, 190, { size: 36, font: HAND, color: "#2a3044", align: "left" });
  text(g, "class from home.", 40, 228, { size: 36, font: HAND, color: "#2a3044", align: "left" });
  const pulse = t >= b.joinAt ? 1 + 0.07 * Math.sin(((t - b.joinAt) / 10) * Math.PI * 2) * Math.max(0, 1 - (t - b.joinAt) / 40) + 0.04 * pop(clamp01((t - b.joinAt) / 5)) : 1;
  const pressed = b.clickAt !== undefined && t >= b.clickAt && t < b.clickAt + 4;
  g.save(); g.translate(320, 284); g.scale(pressed ? 0.94 : pulse, pressed ? 0.94 : pulse);
  const btn = rrect(-170, -32, 340, 64, 30, 156, 0.4);
  B.fill(g, btn, pressed ? "#1f4fa6" : "#2f6fd6"); B.outline(g, btn, { w: 3.5, seed: 157, color: INK, k: 0.3 });
  filmIcon(g, -120, 0, 30, "#ffffff", 158);
  text(g, "JOIN CLASS", 22, 3, { size: 40, font: DISPLAY, color: "#ffffff", align: "center" });
  g.restore();
  g.restore();
  if (b.clickAt !== undefined && t >= b.clickAt - 16) {
    const v = ease((t - (b.clickAt - 16)) / 14);
    cursor(g, 560 + (380 - 560) * v, 350 + (292 - 350) * v, 1.2, (t - b.clickAt + 1) / 6);
  }
}
const emailKey = (t: number, b: EmailBeats) => {
  const f = Math.floor(t), lk = b.linkAt === undefined ? -1 : Math.max(-1, Math.min(f - b.linkAt, 6)), ck = b.clickAt === undefined ? -99 : Math.max(-17, Math.min(f - b.clickAt, 8));
  return `em|${Math.max(b.openAt - 1, Math.min(f, b.openAt + 8))}|${f >= b.joinAt ? Math.min(f - b.joinAt, 45) : -1}|${lk}|${ck}`;
};

// ---------------------------------------------------------------- "class": the video-class grid (READY for h2)
export type ClassGridOpts = {
  /** tiles pop in one by one from this local frame (undefined = all there) */
  joinAt?: number;
  /** the "You" tile: Alpha (default: pajamas stand-in, despair, weak wave) */
  self?: CastLook | null;
  /** teacher waves (2-frame waveBig every 7 frames) */
  wave?: boolean;
  /** "big": the teacher and "You" side by side (2x2 each), 4 classmates below (a4: his face falls in his own tile) */
  layout?: "grid" | "big";
};
export const CLASS_GRID = { x0: 6, y0: 38, x1: 634, y1: 330, cols: 4, rows: 3, gap: 6 };
const KIDS: { id: string; outfit: string; expr: string; bg: string; name: string }[] = [
  { id: "girlBraids", outfit: "kid26", expr: "happy", bg: "#bfe0f0", name: "Ava" },
  { id: "boyCurly", outfit: "kid26", expr: "bored", bg: "#f3d9a8", name: "Noah" },
  { id: "girlPony", outfit: "kid26", expr: "neutral", bg: "#d6c8f0", name: "Mia" },
  { id: "boyBuzz", outfit: "kid26", expr: "tired", bg: "#c8e6c0", name: "Liam" },
  { id: "girlCurly", outfit: "kid26", expr: "smirk", bg: "#f6c6c6", name: "Zoe" },
  { id: "boyRed", outfit: "pajamas", expr: "tired", bg: "#e6dccb", name: "Ethan" },
  { id: "girlShort", outfit: "kid26", expr: "happy", bg: "#c6dcef", name: "Lily" },
];
export const tileRect = (c: number, r: number, cw = 1, rh = 1) => {
  const G = CLASS_GRID, tw = (G.x1 - G.x0 - G.gap * (G.cols - 1)) / G.cols, th = (G.y1 - G.y0 - G.gap * (G.rows - 1)) / G.rows;
  return { x: G.x0 + c * (tw + G.gap), y: G.y0 + r * (th + G.gap), w: tw * cw + G.gap * (cw - 1), h: th * rh + G.gap * (rh - 1) };
};
/** design-space centre of the "You" tile (cameras) */
export const SELF_TILE = (() => { const r = tileRect(3, 2); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; })();
function tile(g: CanvasRenderingContext2D, R: { x: number; y: number; w: number; h: number }, bg: string, seed: number, body: () => void, name: string, ring?: string) {
  const P = rrect(R.x, R.y, R.w, R.h, 8, seed, 0);
  g.save(); g.beginPath(); P.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.clip();
  g.fillStyle = bg; g.fillRect(R.x, R.y, R.w, R.h);
  // a bit of each kid's home behind them: a shelf line / a window
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(R.x + R.w * (0.08 + hash(seed, 3) * 0.5), R.y + R.h * 0.12, R.w * 0.28, R.h * 0.3);
  body();
  g.fillStyle = "rgba(10,10,20,0.55)"; const nw = textW(g, name, 15) + 14; g.fillRect(R.x, R.y + R.h - 20, nw, 20);
  text(g, name, R.x + 7, R.y + R.h - 10, { size: 15, font: HAND, color: "#ffffff", align: "left" });
  g.restore();
  if (ring) B.outline(g, P, { w: 4, seed: seed + 1, color: ring, k: 0.1 });
}
export function drawClassGrid(g: CanvasRenderingContext2D, t: number, o: ClassGridOpts = {}) {
  const { joinAt, wave = true } = o;
  g.fillStyle = "#1b1f2c"; g.fillRect(0, 0, W, H);
  // top bar: made-up class app, period, LIVE
  B.fill(g, B.blob(22, 19, 11, 11, { seed: 160, wob: 0.04 }), MINT);
  text(g, "Period 1 · Math", 42, 20, { size: 21, font: HAND, color: "#e8ecf6", align: "left" });
  B.fill(g, rrect(W - 88, 7, 78, 25, 12, 161, 0.3), "#e8423a");
  B.dab(g, W - 74, 19.5, 5, 5, "#ffffff", 162);
  text(g, "LIVE", W - 42, 20, { size: 18, font: DISPLAY, color: "#ffffff", align: "center" });
  const shown = (k: number) => (joinAt === undefined ? 1 : pop(clamp01((t - joinAt - k * 2) / 5)));
  const popTile = (k: number, R: { x: number; y: number; w: number; h: number }, fn: () => void) => {
    const s = shown(k);
    if (s <= 0) { B.fill(g, rrect(R.x, R.y, R.w, R.h, 8, 170 + k, 0), "#262b3a"); return; }
    g.save(); g.translate(R.x + R.w / 2, R.y + R.h / 2); g.scale(s, s); g.translate(-R.x - R.w / 2, -R.y - R.h / 2); fn(); g.restore();
  };
  // teacher: the big tile, waving (green ring = speaking)
  const T = tileRect(0, 0, 2, 2);
  const tid = exId("teach26", "teach17"), wf = wave ? Math.floor(t / 7) % Math.max(1, exFrames("waveBig")) : 0;
  popTile(0, T, () => tile(g, T, "#cfe3d4", 180, () => {
    // her classroom behind: a board strip
    g.fillStyle = "#f6f6f2"; g.fillRect(T.x + T.w * 0.05, T.y + T.h * 0.1, T.w * 0.9, T.h * 0.3);
    text(g, "2 + 3 x 4 = ?", T.x + T.w * 0.72, T.y + T.h * 0.25, { size: 18, font: HAND, color: "#2f6fd6", align: "center" });
    paintExtra(g, { id: tid, outfit: tid === "teach26" ? "teacher2026" : "teacher2017", pose: "waveBig", frame: wf, expr: "happy", look: 0, seed: 77 }, T.x + T.w * 0.46, T.y + T.h * 0.5, T.h * 0.2);
  }, "Ms. Park", MINT));
  // classmates
  const big = o.layout === "big";
  const spots: [number, number][] = big ? [[0, 2], [1, 2], [2, 2], [3, 2]] : [[2, 0], [3, 0], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2]];
  spots.forEach(([c, r], i) => {
    const R = tileRect(c, r), k = KIDS[i];
    popTile(i + (big ? 2 : 1), R, () => tile(g, R, k.bg, 190 + i * 3, () => {
      paintExtra(g, { id: exId(k.id, "boyCurly"), outfit: exOutfit(k.outfit, "kid17"), pose: "stand", expr: exExpr(k.expr, "neutral"), look: (hash(i, 5) - 0.5) * 0.6, seed: 300 + i }, R.x + R.w / 2, R.y + R.h * 0.52, R.h * 0.25);
    }, k.name));
  });
  // "You": Alpha in pajamas, bedhead, a weak wave
  const S = big ? tileRect(2, 0, 2, 2) : tileRect(3, 2);
  const self: CastLook = o.self ?? { gen: "alpha", pose: aPose("alpha", "bedWave", "default"), expr: aExpr("despair", "sad"), extra: { bedhead: true } };
  popTile(big ? 1 : 8, S, () => tile(g, S, "#c9c2e6", 220, () => {
    // his bedroom behind him: the lilac wall, an LED strip, the headboard + pillow
    g.fillStyle = "#b45cff"; g.fillRect(S.x, S.y + S.h * 0.08, S.w, S.h * 0.025);
    g.fillStyle = "#e8e2f4"; g.fillRect(S.x + S.w * 0.12, S.y + S.h * 0.5, S.w * 0.76, S.h * 0.5);
    g.fillStyle = "#f6f3fb"; g.fillRect(S.x + S.w * 0.2, S.y + S.h * 0.6, S.w * 0.6, S.h * 0.2);
    paintCast(g, self, S.x + S.w / 2, S.y + S.h * (big ? 0.46 : 0.5), S.h * (big ? 0.2 : 0.24));
  }, "You", "#ffd23a"));
  // bottom controls
  for (const [x, c] of [[272, "#3a4258"], [320, "#3a4258"], [368, "#e8423a"]] as [number, string][]) B.dab(g, x, 345, 11, 11, c, x);
  micIcon(g, 272, 343, 12, "#ffffff", 230); filmIcon(g, 322, 345, 12, "#ffffff", 231);
  B.stroke(g, [[361, 347], [375, 347]], { w: 4, seed: 232, color: "#ffffff", taper: [0, 0] });
}
const classKey = (t: number, o: ClassGridOpts) => {
  const f = Math.floor(t), j = o.joinAt;
  const wf = o.wave === false ? 0 : Math.floor(f / 7) % Math.max(1, exFrames("waveBig"));
  return `c|${o.layout ?? "grid"}|${j === undefined ? "all" : Math.max(-1, Math.min(f - j, 30))}|${wf}|${JSON.stringify(o.self ?? null)}`;
};

// ---------------------------------------------------------------- "office": the secretary's monitor (a3)
export type OfficeBeats = { excuseAt: number; talk?: boolean; sendAt?: number };
export const STUDENT = "Leo M.";
function office(g: CanvasRenderingContext2D, t: number, b: OfficeBeats) {
  g.fillStyle = "#e9edf2"; g.fillRect(0, 0, W, H);
  // left: the parent's phone call (the copied voice): her photo, "Leo's mom", a live waveform while she talks
  B.fill(g, rect(10, 10, 300, 340), VIO2);
  B.fill(g, rrect(10, 10, 300, 34, 10, 240, 0.3), GREEN);
  phoneIcon(g, 30, 27, 18, "#ffffff", 241);
  text(g, "Parent call", 48, 28, { size: 24, font: DISPLAY, color: "#ffffff", align: "left" });
  momAvatar(g, 160, 128, 64, "#ffffff", 242);
  text(g, "Leo's mom", 160, 222, { size: 36, font: DISPLAY, color: "#ffffff", align: "center" });
  const talk = b.talk ?? true, n = 22, bw = 240 / n;
  for (let i = 0; i < n; i++) {
    const a = talk && t < b.excuseAt + 4 ? 0.18 + 0.82 * Math.abs(Math.sin(t * 0.9 + i * 1.3) * 0.6 + Math.sin(t * 0.37 + i * 0.5) * 0.4) * (0.6 + 0.4 * hash(i, 243)) : 0.12;
    B.fill(g, rrect(40 + i * bw + bw * 0.18, 276 - 30 * a, bw * 0.64, 60 * a, bw * 0.3, 244 + i, 0), MINT);
  }
  text(g, `0:${String(12 + Math.floor(t / 30)).padStart(2, "0")}`, 160, 330, { size: 22, font: HAND, color: "#cfc6ff", align: "center" });
  // right: ATTENDANCE
  B.fill(g, rect(322, 10, 308, 340), "#ffffff");
  text(g, "ATTENDANCE", 476, 34, { size: 30, font: DISPLAY, color: "#2a3450", align: "center" });
  const rows = ["Ava K.", "Noah T.", STUDENT, "Mia R."];
  rows.forEach((nm, i) => {
    const y = 78 + i * 56, hero = nm === STUDENT;
    B.fill(g, rect(330, y - 24, 292, 50), hero ? "#fff4d6" : i % 2 ? "#f4f6f9" : "#ffffff");
    text(g, nm, 342, y + 1, { size: hero ? 28 : 24, font: HAND, color: "#2a3044", align: "left" });
    if (!hero) { B.dab(g, 590, y, 9, 9, GREEN, 250 + i); return; }
    if (t < b.excuseAt) { B.fill(g, rrect(486, y - 16, 124, 32, 12, 255, 0.3), "#c9ced8"); text(g, "ABSENT", 548, y + 1, { size: 22, font: DISPLAY, color: "#ffffff", align: "center" }); }
  });
  if (t >= b.excuseAt) {
    // the big green EXCUSED ✓ across the panel
    const u = pop(clamp01((t - b.excuseAt) / 6));
    g.save(); g.translate(476, 268); g.scale(u, u); g.rotate(-0.04);
    const P = rrect(-146, -44, 292, 88, 18, 256, 0.5);
    B.fill(g, P, GREEN); B.outline(g, P, { w: 4, seed: 257, color: INK, k: 0.3 });
    text(g, "EXCUSED", -22, 4, { size: 48, font: DISPLAY, color: "#ffffff", ink: INK, lw: 3.5, align: "center" });
    check(g, 104, 0, 26, 258, "#ffffff");
    B.stroke(g, [[93, 1], [101, 11], [117, -10]], { w: 6, seed: 259, color: GREEN, taper: [0.05, 0.1] });
    g.restore();
    // the hero row turns green too
    B.fill(g, rrect(486, 78 + 2 * 56 - 16, 124, 32, 12, 260, 0.3), GREEN);
    text(g, "EXCUSED", 548, 78 + 2 * 56 + 1, { size: 21, font: DISPLAY, color: "#ffffff", align: "center" });
  }
  if (b.sendAt !== undefined && t >= b.sendAt) {
    // "then sent a link": a blue chip under the stamp
    const v = pop(clamp01((t - b.sendAt) / 6));
    g.save(); g.translate(476, 330); g.scale(v, v);
    B.fill(g, rrect(-140, -17, 280, 34, 14, 262, 0.3), "#2f6fd6");
    envelope(g, -112, 0, 30, 21, 263);
    text(g, "CLASS LINK SENT", 14, 2, { size: 22, font: DISPLAY, color: "#ffffff", align: "center" });
    g.restore();
  }
}
const officeKey = (t: number, b: OfficeBeats) => `o|${Math.floor(t)}|${b.excuseAt}|${b.talk ?? true}|${b.sendAt ?? -1}`;

// ---------------------------------------------------------------- entry points
export type A26Opts = { mimic?: MimicBeats; ended?: EndedBeats; email?: EmailBeats; grid?: ClassGridOpts; office?: OfficeBeats };
export function drawA26(g: CanvasRenderingContext2D, kind: A26Screen, t: number, o: A26Opts = {}) {
  if (kind === "off") { g.fillStyle = "#050608"; g.fillRect(0, 0, W, H); return; }
  if (kind === "mimic") return drawMimic(g, t, o.mimic ?? MIMIC_DEFAULT);
  if (kind === "ended") return ended(g, t, o.ended ?? { dingAt: 30 });
  if (kind === "email") return email(g, t, o.email ?? { openAt: 0, joinAt: 46 });
  if (kind === "class") return drawClassGrid(g, t, o.grid ?? {});
  if (kind === "office") return office(g, t, o.office ?? { excuseAt: 14 });
}
/** texture key: only what changes the picture */
export function keyA26(kind: A26Screen, t: number, o: A26Opts = {}) {
  if (kind === "off") return "off";
  if (kind === "mimic") return mimicKey(t, o.mimic ?? MIMIC_DEFAULT);
  if (kind === "ended") return endedKey(t, o.ended ?? { dingAt: 30 });
  if (kind === "email") return emailKey(t, o.email ?? { openAt: 0, joinAt: 46 });
  if (kind === "class") return classKey(t, o.grid ?? {});
  return officeKey(t, o.office ?? { excuseAt: 14 });
}
