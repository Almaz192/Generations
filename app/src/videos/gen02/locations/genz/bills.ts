// Video 02, Gen Z world: "a law only passes if it gets a million likes". Bills are posts of our own invented social app
// (no real app look): avatar = a brush Capitol dome, handle @whitehouse.gz, a title, a brush-drawn picture, a likes
// counter that crawls (NATIONAL BUDGET, stuck at 12) or rockets past 1,000,000 (FREE CONCERT TICKETS) with confetti,
// a "likes to become law" bar and a REJECTED / PASSED rubber stamp.
//   drawBillPost(g, x, y, w, spec, t)   one post (design width 362 -> any w); returns its height
//   drawFeed(g, t, W, H, posts)         the phone screen (390 x 844): status bar, header, the rule banner, two posts
//   billLikes(spec, t)                  the counter at local frame t (for sound cues: .passAt = frame it crosses 1M)
// All pure functions of the local frame t (30 fps).
import { B, C, DISPLAY, HAND, INK, Pt, clamp01, confetti, easeIn, easeOut, heart, lerp, panel, pop, rect, rrect, sparkle, text, textW } from "../../../gen01/locations/genz/draw";
import { GZ, capitol, badge, drawStamp, fmtInt, stampSlam } from "./draw2";

export type BillState = "rejected" | "passed";
/** local frames: in = card appears (pop), count = counter starts, countDur = frames to reach the target,
 *  stamp = the stamp slams (default count + countDur + 4) */
export type BillBeats = { in: number; count: number; countDur: number; stamp: number };
export const BILL_BEATS: BillBeats = { in: 0, count: 6, countDur: 34, stamp: 44 };
export type BillPostSpec = {
  title: string;
  likes?: number;        // rejected: where the crawl stops (e.g. 12)
  likesFrom?: number;    // start of the counter (default 0 / 40)
  likesTo?: number;      // passed: the target it rockets to (then creeps past it), default 1,000,000
  state: BillState;
  art?: "budget" | "tickets";   // picture in the post (default: from the state)
  number?: number;       // "bill #002"
  comments?: number;
  beats?: Partial<BillBeats>;
  stamp?: boolean;       // draw our own stamp (set false when the shared overlay stamp is used); default true
  seed?: number;
};
export const LAW_LIKES = 1_000_000;
export const POST_W = 362, POST_H = 314;

export const billBeats = (s: BillPostSpec): BillBeats => {
  const b = { ...BILL_BEATS, ...(s.beats ?? {}) };
  if (s.beats?.stamp === undefined) b.stamp = b.count + b.countDur + 4;
  return b;
};

/** the likes counter at local frame t: value, progress 0..1 of the count, passAt = frame it reaches the target */
export function billLikes(s: BillPostSpec, t: number) {
  const b = billBeats(s), u = clamp01((t - b.count) / b.countDur), passAt = b.count + b.countDur;
  if (s.state === "rejected") {
    const from = s.likesFrom ?? 0, to = s.likes ?? 12;
    // a crawl: quick first likes, then it stalls (ease-out, integer steps)
    return { v: Math.floor(lerp(from, to, easeOut(u * 1.15)) + 1e-6), u, passAt, passed: false };
  }
  const from = Math.max(1, s.likesFrom ?? 40), to = s.likesTo ?? LAW_LIKES;
  let v = from * Math.pow(to / from, easeIn(u) * 0.35 + u * u * 0.65);
  if (t >= passAt) v = to * (1 + 0.27 * (1 - Math.exp(-(t - passAt) / 16)));   // keeps climbing past the target
  return { v, u, passAt, passed: v >= to };
}

// ---------------------------------------------------------------- the pictures
function artBudget(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  g.fillStyle = "#e9e6df"; g.fillRect(x, y, w, h);
  // a dull spreadsheet: grid, numbers nobody reads
  const cols = [x + 8, x + 70, x + 150, x + 214], rows = 6, rh = (h - 16) / rows;
  for (let i = 0; i <= rows; i++) B.stroke(g, [[x + 6, y + 8 + i * rh], [x + 236, y + 8 + i * rh + (i % 2 ? 0.6 : -0.6)]], { w: 1.4, seed: seed + i, color: "#b8b2a6", taper: [0.02, 0.02] });
  cols.forEach((cx, i) => B.stroke(g, [[cx, y + 8], [cx + 0.6, y + h - 8]], { w: 1.3, seed: seed + 20 + i, color: "#b8b2a6", taper: [0.02, 0.02] }));
  const R = B.rng(seed + 3), labels = ["roads", "schools", "tax", "debt", "misc", "???"];
  for (let i = 0; i < rows; i++) {
    text(g, labels[i], cols[0] + 4, y + 8 + (i + 0.5) * rh, { size: 13, color: "#6d675e" });
    for (let c = 1; c < 3; c++) text(g, `${Math.floor(R() * 900 + 100)},${Math.floor(R() * 900 + 100)}`, cols[c] + 4, y + 8 + (i + 0.5) * rh, { size: 12.5, color: "#8a847a" });
  }
  // a beige pie and a yawn "zzz"
  const pcx = x + w - 52, pcy = y + h / 2 + 4, pr = 34;
  [[0.55, "#c9c2b4"], [0.3, "#a8a395"], [0.15, "#dcd6ca"]].reduce((a, [v, col], i) => {
    const a1 = a + (v as number) * Math.PI * 2;
    const P: Pt[] = [[pcx, pcy], ...B.arcPts(pcx, pcy, pr, pr, a, a1, 16)];
    B.fill(g, B.wobble(P, 0.4, seed + 40 + i), col as string); B.outline(g, P, { w: 2, seed: seed + 44 + i, color: INK, k: 0.2 });
    return a1;
  }, -Math.PI / 2);
  text(g, "z z z", pcx + 6, y + 18, { size: 18, font: DISPLAY, color: "#a8a395", rot: -0.15, align: "center" });
}
function artTickets(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, seed: number) {
  g.fillStyle = "#3a1f78"; g.fillRect(x, y, w, h);
  // stage lights: flat beams turning
  for (let i = 0; i < 5; i++) {
    const bx = x + 30 + i * (w - 60) / 4, a = -Math.PI / 2 + Math.sin(t * 0.08 + i * 1.3) * 0.35;
    const L = h * 1.3, sp = 0.16;
    B.fill(g, [[bx, y + h], [bx + Math.cos(a - sp) * L, y + h + Math.sin(a - sp) * L], [bx + Math.cos(a + sp) * L, y + h + Math.sin(a + sp) * L]], i % 2 ? "rgba(255,95,210,0.32)" : "rgba(120,210,255,0.28)");
  }
  const R = B.rng(seed);
  for (let i = 0; i < 12; i++) sparkle(g, x + R() * w, y + R() * h * 0.7, 3 + R() * 4, i % 2 ? C.gold : "#ffffff", seed + 10 + i);
  // two tickets fanned out
  const ticket = (cx: number, cy: number, rot: number, col: string, s: number) => {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    const T = B.wobble(B.roundPoly([[-74, -32], [74, -32], [74, -10], [66, 0], [74, 10], [74, 32], [-74, 32], [-74, 10], [-66, 0], [-74, -10]], 5), 0.6, s);
    B.fill(g, T, col); B.outline(g, T, { w: 3, seed: s + 1, color: INK, k: 0.35 });
    for (let k = 0; k < 6; k++) B.dab(g, 40, -26 + k * 10.5, 1.6, 1.6, INK, s + 2 + k);
    text(g, "ADMIT", -12, -10, { size: 19, font: DISPLAY, color: INK, align: "center" });
    text(g, "EVERYONE", -12, 12, { size: 17, font: DISPLAY, color: INK, align: "center" });
    sparkle(g, 57, 0, 8, "#ffffff", s + 9);
    g.restore();
  };
  ticket(x + w / 2 - 34, y + h / 2 + 8, -0.16, C.gold, seed + 30);
  ticket(x + w / 2 + 40, y + h / 2 - 4, 0.12, "#ff7ac2", seed + 40);
  // music notes bobbing
  for (let i = 0; i < 3; i++) {
    const nx = x + 26 + i * (w - 52) / 2, ny = y + 26 + Math.sin(t * 0.25 + i * 2) * 5;
    B.dab(g, nx, ny + 12, 5.5, 4.4, "#ffffff", seed + 50 + i, -0.3);
    B.stroke(g, [[nx + 5, ny + 11], [nx + 6, ny - 8], [nx + 14, ny - 3]], { w: 2.4, seed: seed + 53 + i, color: "#ffffff", taper: [0, 0.3] });
  }
}

// ---------------------------------------------------------------- icons
function bubbleIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const P = B.wobble(B.smooth([[x - r, y + r * 0.1], [x - r * 0.8, y - r * 0.8], [x + r * 0.8, y - r * 0.8], [x + r, y + r * 0.1], [x + r * 0.6, y + r * 0.7], [x - r * 0.1, y + r * 0.72], [x - r * 0.75, y + r * 1.15], [x - r * 0.6, y + r * 0.6]], true, 1), 0.4, seed);
  B.outline(g, P, { w: 2.6, seed: seed + 1, color: INK, k: 0.3 });
}
function shareIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  B.stroke(g, [[x - r, y + r * 0.7], [x - r * 0.6, y - r * 0.2], [x + r * 0.5, y - r * 0.3]], { w: 2.8, seed, color: INK, taper: [0.1, 0] });
  B.fill(g, [[x + r * 0.35, y - r * 0.85], [x + r * 1.05, y - r * 0.3], [x + r * 0.4, y + r * 0.25]], INK);
}
function saveIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const P = B.wobble([[x - r * 0.6, y - r], [x + r * 0.6, y - r], [x + r * 0.6, y + r], [x, y + r * 0.45], [x - r * 0.6, y + r]], 0.3, seed);
  B.outline(g, P, { w: 2.4, seed: seed + 1, color: INK, k: 0.3 });
}

// ---------------------------------------------------------------- one post
/** fit a title into maxW: DISPLAY size <= maxSize */
const fitSize = (g: CanvasRenderingContext2D, s: string, maxW: number, maxSize: number) => Math.min(maxSize, maxSize * maxW / Math.max(1, textW(g, s, maxSize, DISPLAY)));

export type PostDrawOpts = { stampScale?: number; confetti?: boolean };
/** one bill post at (x, y) with width w (design 362); returns its height. t = local frame of the post */
export function drawBillPost(g: CanvasRenderingContext2D, x: number, y: number, w: number, s: BillPostSpec, t: number, o: PostDrawOpts = {}) {
  const b = billBeats(s), sd = s.seed ?? (s.state === "passed" ? 300 : 200), k = w / POST_W;
  const L = billLikes(s, t), stamped = t >= b.stamp, rejected = s.state === "rejected";
  const sl = stampSlam(t - b.stamp);
  g.save(); g.translate(x, y); g.scale(k, k);
  // a little jolt when the stamp lands
  if (stamped && t - b.stamp < 6) { const j = [5, -4, 3, -2, 1, 0][Math.floor(t - b.stamp)] ?? 0; g.translate(j * 0.6, j); }
  const H = POST_H;
  panel(g, 0, 0, POST_W, H, 22, rejected && stamped ? "#f1ede6" : GZ.card, { lw: 3.2, seed: sd });
  // header
  capitol(g, 32, 34, 22, sd + 1);
  text(g, GZ.handle, 62, 26, { size: 19, font: DISPLAY, color: INK });
  badge(g, 68 + textW(g, GZ.handle, 19, DISPLAY), 25, 9, sd + 2);
  text(g, `bill #${String(s.number ?? (rejected ? 1 : 2)).padStart(3, "0")}  ·  ${rejected ? "3h" : "2m"}`, 62, 48, { size: 15, color: "#8b8496" });
  for (let i = 0; i < 3; i++) B.dab(g, 322 + i * 9, 30, 2.4, 2.4, INK, sd + 3 + i);
  // title
  const fs = fitSize(g, s.title, POST_W - 32, 34);
  text(g, s.title, 16, 84, { size: fs, font: DISPLAY, color: rejected ? "#3c3446" : GZ.purple });
  // picture
  const ax = 14, ay = 104, aw = POST_W - 28, ah = 112;
  const frame = rrect(ax, ay, aw, ah, 14, sd + 6, 0.6);
  B.clip(g, frame, () => ((s.art ?? (rejected ? "budget" : "tickets")) === "budget" ? artBudget(g, ax, ay, aw, ah, sd + 7) : artTickets(g, ax, ay, aw, ah, t, sd + 7)));
  B.outline(g, frame, { w: 2.6, seed: sd + 8, color: INK, k: 0.3 });
  // action row: like (pops every time the number changes on the crawl), comments, share, save
  const ry = 240, liked = !rejected && L.v > 1000;
  const bump = rejected ? (L.v !== billLikes(s, t - 1).v && t >= b.count ? 1.25 : 1) : liked ? 1 + 0.12 * Math.max(0, Math.sin(t * 0.9)) : 1;
  heart(g, 30, ry, 14 * bump, liked ? GZ.red : rejected ? "#ffffff" : "#ffd0e4", sd + 9, 0, 2.6);
  const likesTxt = fmtInt(L.v);
  text(g, likesTxt, 52, ry + 2, { size: liked ? 23 : 21, font: DISPLAY, color: liked ? GZ.hot : "#5d566a" });
  const cx0 = Math.max(150, 64 + textW(g, likesTxt, 23, DISPLAY) + 22);
  bubbleIcon(g, cx0, ry - 1, 12, sd + 12);
  text(g, rejected ? "1" : fmtInt(Math.min(s.comments ?? 48_210, L.v * 0.04)), cx0 + 20, ry + 2, { size: 18, font: DISPLAY, color: "#5d566a" });
  shareIcon(g, POST_W - 70, ry, 11, sd + 13);
  saveIcon(g, POST_W - 26, ry, 11, sd + 14);
  // likes-to-become-law bar
  const by = 262, bw = POST_W - 28, frac = Math.min(1, L.v / LAW_LIKES);
  const track = rrect(14, by, bw, 15, 7.5, sd + 15, 0.4);
  B.fill(g, track, "#ebe5f2");
  if (frac > 0) {
    const fw = Math.max(9, bw * frac);
    B.clip(g, track, () => B.fill(g, B.wobble(rect(10, by - 2, fw + 4, 19), 0.5, sd + 16), L.passed ? GZ.green : rejected ? "#c9c2d6" : GZ.pink));
  }
  B.outline(g, track, { w: 2, seed: sd + 17, color: INK, k: 0.25 });
  const label = L.passed ? `${fmtInt(L.v)} / ${fmtInt(LAW_LIKES)}  -  it's law!` : `${fmtInt(L.v)} / ${fmtInt(LAW_LIKES)} likes to become law`;
  text(g, label, 16, 294, { size: 15.5, color: L.passed ? "#1f9d55" : "#7a7287" });
  // the stamp (over the title + picture)
  if (s.stamp !== false && sl.a > 0) drawStamp(g, POST_W / 2, 150, rejected ? "REJECTED" : "PASSED", rejected ? "#e0312b" : "#14a34a", { scale: (o.stampScale ?? 1) * (rejected ? 0.98 : 1.1), rot: rejected ? -0.2 : -0.14, u: t - b.stamp });
  // confetti out of the heart when it crosses the target
  if (o.confetti !== false && !rejected && t >= L.passAt - 1) confetti(g, 30, ry - 10, (t - L.passAt + 1) * 1.05, { n: 56, spread: 1.5, scale: 1.25, seed: sd + 20 });
  g.restore();
  return H * k;
}

// ---------------------------------------------------------------- the phone screen: the feed
export const FEED = { W: 390, H: 844, postX: 14, post1Y: 148, post2Y: 476 };
function statusBar(g: CanvasRenderingContext2D, W: number, clock: string) {
  const col = "#ffffff";
  text(g, clock, 26, 24, { size: 20, font: DISPLAY, color: col });
  for (let i = 0; i < 4; i++) B.stroke(g, [[W - 104 + i * 7, 31], [W - 104 + i * 7, 27 - i * 3.2]], { w: 4, seed: 3 + i, color: col, taper: [0, 0] });
  const bat = rrect(W - 66, 16, 38, 18, 5, 9, 0.3);
  B.outline(g, bat, { w: 2.2, seed: 10, color: col, k: 0.2 });
  B.fill(g, rrect(W - 62, 20, 16, 10, 2.5, 11, 0.3), C.gold);
  B.stroke(g, [[W - 25, 22], [W - 25, 28]], { w: 3, seed: 12, color: col, taper: [0, 0] });
  B.dab(g, W / 2, 24, 9, 9, "#0b0b10", 13);
}
function navBar(g: CanvasRenderingContext2D, W: number, H: number) {
  const y = H - 44;
  B.stroke(g, [[0, y - 22], [W, y - 21]], { w: 1.6, seed: 70, color: "rgba(255,255,255,0.18)", taper: [0, 0] });
  // home, search, +, inbox, me (our own doodles)
  const xs = [W * 0.1, W * 0.3, W * 0.5, W * 0.7, W * 0.9], c = "#ffffff";
  B.outline(g, B.wobble([[xs[0] - 12, y + 10], [xs[0] - 12, y - 3], [xs[0], y - 13], [xs[0] + 12, y - 3], [xs[0] + 12, y + 10]], 0.3, 71), { w: 2.8, seed: 72, color: c, k: 0.2 });
  B.outline(g, B.blob(xs[1] - 2, y - 2, 9, 9, { seed: 73, wob: 0.05 }), { w: 2.8, seed: 74, color: c });
  B.stroke(g, [[xs[1] + 5, y + 5], [xs[1] + 12, y + 12]], { w: 3, seed: 75, color: c, taper: [0, 0.2] });
  panel(g, xs[2] - 22, y - 14, 44, 28, 9, GZ.pink, { lw: 2.4, seed: 76 });
  B.stroke(g, [[xs[2] - 8, y], [xs[2] + 8, y]], { w: 3.4, seed: 77, color: "#ffffff", taper: [0, 0] });
  B.stroke(g, [[xs[2], y - 8], [xs[2], y + 8]], { w: 3.4, seed: 78, color: "#ffffff", taper: [0, 0] });
  B.outline(g, rrect(xs[3] - 13, y - 10, 26, 20, 4, 79, 0.3), { w: 2.6, seed: 80, color: c, k: 0.2 });
  B.stroke(g, [[xs[3] - 12, y - 8], [xs[3], y + 1], [xs[3] + 12, y - 8]], { w: 2.2, seed: 81, color: c, taper: [0.1, 0.1] });
  B.outline(g, B.blob(xs[4], y - 6, 6, 6, { seed: 82, wob: 0.05 }), { w: 2.6, seed: 83, color: c });
  B.stroke(g, B.arcPts(xs[4], y + 12, 11, 9, Math.PI * 1.1, Math.PI * 1.9, 10), { w: 2.6, seed: 84, color: c, taper: [0.1, 0.1] });
  B.stroke(g, [[W / 2 - 62, H - 10], [W / 2 + 62, H - 10]], { w: 5, seed: 85, color: "#ffffff", taper: [0.05, 0.05] });
}
export type FeedOpts = { clock?: string; banner?: boolean; offsets?: [number, number] };
/** the phone screen: two posts stacked (posts[0] on top). Each post runs on its own beats (local frames of the feed). */
export function drawFeed(g: CanvasRenderingContext2D, t: number, W: number, H: number, posts: BillPostSpec[], o: FeedOpts = {}) {
  const { clock = "6:07", banner = true } = o;
  g.fillStyle = "#2b1f55"; g.fillRect(0, 0, W, H);
  // flat neon blobs behind the cards (no gradients): a pink and a cyan shape
  B.fill(g, B.blob(W * 0.1, H * 0.33, 150, 120, { seed: 90, wob: 0.08 }), "#3c2470");
  B.fill(g, B.blob(W * 0.95, H * 0.7, 160, 140, { seed: 91, wob: 0.08 }), "#33206a");
  statusBar(g, W, clock);
  // header: the account
  capitol(g, 34, 72, 17, 95);
  text(g, GZ.handle, 60, 66, { size: 21, font: DISPLAY, color: "#ffffff" });
  badge(g, 66 + textW(g, GZ.handle, 21, DISPLAY), 64, 8, 96);
  text(g, "official laws · 1.2M followers", 60, 88, { size: 15, color: "#c9bfe6" });
  // bell
  B.outline(g, B.wobble(B.smooth([[W - 40, 78], [W - 38, 62], [W - 28, 56], [W - 18, 62], [W - 16, 78]], true, 1), 0.3, 97), { w: 2.6, seed: 98, color: "#ffffff", k: 0.2 });
  B.dab(g, W - 28, 82, 3, 3, "#ffffff", 99);
  // the rule, pinned
  if (banner) {
    const P = rrect(14, 104, W - 28, 32, 15, 100, 0.5);
    B.fill(g, P, C.gold); B.outline(g, P, { w: 2.4, seed: 101, color: INK, k: 0.3 });
    text(g, "NEW RULE:  1,000,000 likes = law", W / 2, 121, { size: 17, font: DISPLAY, color: INK, align: "center" });
  }
  const ys = [FEED.post1Y + (o.offsets?.[0] ?? 0), FEED.post2Y + (o.offsets?.[1] ?? 0)];
  posts.slice(0, 2).forEach((p, i) => {
    const bt = billBeats(p), sc = pop((t - bt.in) / 8);
    if (t < bt.in) return;
    const w = W - 28, cx = FEED.postX + w / 2, cy = ys[i] + POST_H / 2;
    g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
    drawBillPost(g, FEED.postX, ys[i], w, p, t);
    g.restore();
  });
  navBar(g, W, H);
}

/** frame from which the feed stops changing (cache key quantisation) */
export function feedSettle(posts: BillPostSpec[]) {
  return Math.max(...posts.map((p) => { const b = billBeats(p); return Math.max(b.stamp + 8, b.count + b.countDur + (p.state === "passed" ? 90 : 4)); }));
}
