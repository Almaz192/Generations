// retro: "Retro-modern" — mid-century TV-animation geometry, drawn by hand.
//
// CONSTRUCTION RULES (enough to draw a sixth person):
//  1. Every shape is a polygon with small rounded corners (roundPoly) that is then wobbled (hp()): no ruler lines.
//  2. Every shape is printed: flat colour, plus the same colour plate shifted OFF (right/down) so it spills past the
//     ink line, plus halftone dots on the shadow side (lower-left; light comes from the upper right, where the faces
//     look), then ONE tapered brush outline that is heavier on the lower-left. No gradients, no highlights.
//  3. Heads are distinctive flat-sided shapes; faces turn 3/4 to the viewer's right: ear on the left, a triangular
//     wedge nose on the right that breaks the head contour. Eyes are ink dots under arched or flat lids. Brows are
//     thick tapered strokes drawn last (over hair). Shock = big white eyes with pin pupils, brows fly up, jaw drops.
//  4. Limbs are tubes with a mitred, angular elbow/knee; hands are one-piece mittens with a thumb; shoes pointy/blocky.
//  5. Palette: mustard, teal, coral, olive, cream, dusty blue, brick, tan, charcoal. Max 3 colours per outfit.
//  6. Age: head shape (kid round-square, Z long narrow, Millennial rectangle+block beard, X angular, Boomer pear/jowl),
//     then hair, wrinkles, posture, clothes, one prop.
import { wobble, roundPoly, resample, outline, stroke, fill, dab, halftone, movePts, mix, rgba, arcPts, clip, blob, lerpP } from "../brush.js";

export const meta = { id: "retro", name: "Retro-modern", bg: "#f2e6cb" };

const INK = "#2b1e18";
const OFF = [3.6, 3.0];            // print misregistration of every colour plate
const SHADE_ANG = Math.PI * 0.72;  // halftone grows toward the lower-left
const HEAVY = Math.PI * 0.7;       // outlines are heavier on the lower-left
const FACE_T0 = 0.86;              // faces get only a sliver of small, soft dots
const face = (skin) => ({ t0: FACE_T0, rMax: 1.25, htc: mix(skin, "#4a2012", 0.28) });
const C = {
  mustard: "#dda13a", teal: "#2f8a83", coral: "#e2704f", olive: "#8e8a3c", cream: "#f8efda", blue: "#7094b6",
  brick: "#a8432e", tan: "#c9a06a", denim: "#5e80a6", char: "#4b4757", brown: "#6e4430", white: "#fdf7ea",
  mouth: "#6b2020", tongue: "#e0705e", lens: "#36645f",
};
const shade = (c) => mix(c, "#4a2012", 0.4);

// ---------------- helpers ----------------
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
/** hand-made polygon: rounded corners + wobble */
const hp = (pts, r, seed, amp = 0.9) => wobble(roundPoly(pts, r, 1.5), amp * 1.35, seed, true, [3, 5, 8, 13]);
/** open polyline with slightly rounded inner corners (keeps angles) */
function roundOpen(pts, r = 3) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1], p = pts[i], p1 = pts[i + 1], d0 = dist(p, p0), d1 = dist(p, p1), rr = Math.min(r, d0 / 2, d1 / 2);
    const a = lerpP(p, p0, rr / d0), b = lerpP(p, p1, rr / d1);
    for (let j = 0; j <= 6; j++) { const t = j / 6, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]); }
  }
  out.push(pts[pts.length - 1]);
  return resample(out, false, 1.2);
}
/** ink line (open), tapered */
function line(g, pts, w, seed, taper = [0.25, 0.35], o = {}) {
  const P = o.sharp ? roundOpen(pts, o.r ?? 3) : pts;
  stroke(g, P, { w, seed, taper, color: o.color || INK, wob: o.wob ?? 0.45, smooth: !o.sharp, tip: 0.14, jit: 0.22 });
}
/** the print: colour + off-register colour plate, halftone, brush outline */
function shape(g, pts, col, o = {}) {
  const { w = 4.2, seed = 1, ht = true, t0 = 0.55, ink = true, htc = null, rMax = 1.7, ang = SHADE_ANG } = o;
  const sp = movePts(pts, OFF[0], OFF[1]);
  fill(g, pts, col); fill(g, sp, col);
  if (ht) halftone(g, sp, { ang, step: 4.6, rMax, t0, t1: 1, color: htc || shade(col) });
  if (ink) outline(g, pts, { w, seed, heavy: HEAVY, k: 0.5, color: INK });
}
/** tube polygon along a path with per-vertex widths; mitred joints = angular elbows/knees */
function tube(path, ws) {
  const n = path.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const p = path[i];
    const dP = i > 0 ? unit([p[0] - path[i - 1][0], p[1] - path[i - 1][1]]) : null;
    const dN = i < n - 1 ? unit([path[i + 1][0] - p[0], path[i + 1][1] - p[1]]) : null;
    const nP = dP && [-dP[1], dP[0]], nN = dN && [-dN[1], dN[0]];
    let nx, ny, m = 1;
    if (nP && nN) { nx = nP[0] + nN[0]; ny = nP[1] + nN[1]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; m = 1 / Math.max(0.45, nx * nN[0] + ny * nN[1]); }
    else [nx, ny] = nP || nN;
    const h = (ws[i] / 2) * m;
    L.push([p[0] + nx * h, p[1] + ny * h]); R.push([p[0] - nx * h, p[1] - ny * h]);
  }
  return [...L, ...R.reverse()];
}
function limb(g, path, ws, col, sd, o = {}) { shape(g, hp(tube(path, ws), o.r ?? 3, sd(), 0.6), col, { w: 3.8, seed: sd(), t0: 0.35, ...o }); }
/** one-piece mitten hand: wrist at (x,y), pointing along ang; side flips the thumb */
function mitt(g, x, y, ang, s, col, sd, side = 1) {
  const T = (u, v) => [x + Math.cos(ang) * u * s - Math.sin(ang) * v * s * side, y + Math.sin(ang) * u * s + Math.cos(ang) * v * s * side];
  const P = [T(-3, -5), T(4, -6.5), T(7.5, -12.5), T(11, -11), T(10.5, -6), T(16.5, -4.5), T(18.5, 1), T(15.5, 6.5), T(6, 7), T(-3, 5.5)];
  shape(g, hp(P, [2, 2, 3, 2.5, 1.5, 4, 5, 4, 4, 2], sd(), 0.3), col, { w: 3, seed: sd(), ht: false });
}
/** shoes: x = middle of the foot at the sole, dir = toe direction */
function shoe(g, x, dir, kind, col, sd, accent) {
  const P = (pts) => pts.map(([u, y]) => [x + u * dir, y]);
  if (kind === "pointy") {
    shape(g, hp(P([[-11, 486], [4, 484], [20, 491], [31, 499], [-12, 500]]), [5, 6, 6, 2, 3], sd(), 0.5), col, { w: 3.6, seed: sd() });
  } else if (kind === "chunky") {
    shape(g, hp(P([[-13, 478], [4, 476], [19, 485], [23, 492], [-14, 492]]), [6, 7, 6, 3, 3], sd(), 0.5), col, { w: 3.4, seed: sd(), ht: false });
    shape(g, hp(P([[-17, 489], [27, 489], [28, 500], [-17, 501]]), 3, sd(), 0.5), accent || C.white, { w: 3.4, seed: sd(), ht: false });
    line(g, P([[-6, 483], [8, 484]]), 2.2, sd());
  } else if (kind === "boot") {
    shape(g, hp(P([[-11, 448], [9, 448], [10, 480], [24, 489], [26, 500], [-13, 500]]), [3, 3, 6, 6, 2, 2], sd(), 0.5), col, { w: 3.6, seed: sd(), t0: 0.3 });
    line(g, P([[-12, 494], [24, 494]]), 2.4, sd());
  } else { // loafer
    shape(g, hp(P([[-12, 484], [6, 482], [21, 489], [25, 500], [-13, 500]]), [5, 6, 6, 2, 3], sd(), 0.5), col, { w: 3.6, seed: sd() });
    line(g, P([[2, 487], [14, 490]]), 2.2, sd());
  }
}
/** halftone ground shadow */
function ground(g, x0, x1, sd) {
  const pts = hp([[x0, 495], [(x0 + x1) / 2, 491], [x1, 495], [x1 + 4, 502], [x1 - 6, 508], [x0 + 6, 508], [x0 - 4, 502]], 6, sd(), 0.8);
  halftone(g, pts, { ang: 0, step: 4.2, rMax: 1.5, t0: -3, t1: 1, color: rgba(INK, 0.4) });
}
/** jaw drop for shock: points below cy move down, more toward the chin */
const jaw = (pts, cy, span, amt) => pts.map(([x, y]) => [x, y + amt * Math.max(0, Math.min(1, (y - cy) / span)) ** 1.3]);

// ---------------- face kit ----------------
/** one eye. o.lid: "arch" | "half" | "heavy"; o.kid = white almond + big pupil */
function eye(g, x, y, s, o, shock, sd) {
  const { lid = "arch", kid = false, lash = 0, tilt = 0, look = [1.2, 1.5] } = o;
  if (shock) {
    const w = blob(x, y - 5 * s, 13 * s, 17 * s, { nTop: 1.7, nBot: 2.3, wob: 0.06, seed: sd(), rot: tilt, n: 60 });
    shape(g, w, C.white, { w: 3.4, seed: sd(), ht: false });
    dab(g, x + look[0] * s, y - 4 * s + look[1], 3.1 * s, 3.5 * s, INK, sd());
    return;
  }
  if (kid) {
    const w = blob(x, y, 10 * s, 11.5 * s, { nTop: 1.8, nBot: 2.2, wob: 0.06, seed: sd(), n: 60 });
    shape(g, w, C.white, { w: 2.6, seed: sd(), ht: false });
    dab(g, x + 2.4 * s, y + 1.8 * s, 5.6 * s, 6.6 * s, INK, sd());
    return;
  }
  if (lid === "arch") {
    dab(g, x, y, 3.9 * s, 4.8 * s, INK, sd());
    line(g, arcPts(x, y + 3 * s, 8.5 * s, 9.5 * s, Math.PI * 1.14, Math.PI * 1.86, 16, tilt), 2.8, sd(), [0.3, 0.35]);
  } else {
    const ly = y + (lid === "heavy" ? 0.8 : -1.2) * s;
    clip(g, [[x - 12 * s, ly - tilt * 10], [x + 12 * s, ly + tilt * 10], [x + 12 * s, y + 14 * s], [x - 12 * s, y + 14 * s]], () => dab(g, x, y, 4.4 * s, 5.3 * s, INK, sd()));
    line(g, [[x - 8.5 * s, ly - tilt * 8.5 + 0.8], [x, ly - 0.6], [x + 8.5 * s, ly + tilt * 8.5 + 0.6]], 3.0, sd(), [0.2, 0.3]);
  }
  if (lash) line(g, [[x + lash * 7.5 * s, y - 1.5 * s], [x + lash * 12 * s, y - 6 * s]], 2.4, sd(), [0.1, 0.7]);
  if (o.crease) line(g, arcPts(x, y + 1 * s, 9 * s, 8.5 * s, Math.PI * 1.2, Math.PI * 1.8, 12, tilt), 2, sd(), [0.4, 0.4]); // heavier, older lid
}
/** brow: x,y = middle (neutral); inward = direction toward the nose (+1 / -1); lift = extra raise */
function brow(g, x, y, s, inward, shock, sd, lift = 0, w = 4.6) {
  const P = shock
    ? [[x - inward * 13 * s, y - 6 * s], [x - inward * 2 * s, y - 18 * s], [x + inward * 11 * s, y - 12 * s]]
    : [[x - inward * 10 * s, y + 1.5 * s], [x - inward * 1 * s, y - 2.5 * s - lift], [x + inward * 9 * s, y + 0.5 * s - lift * 0.4]];
  line(g, P, w, sd(), inward > 0 ? [0.55, 0.15] : [0.15, 0.55], { sharp: true, r: 5 });
}
/** wedge nose: [top, tip, bottom] sits ON the head contour and breaks it; only the outer edges are inked,
 *  plus a short nostril return into the face */
function nose(g, pts, skin, sd, w = 3.8) {
  const [t, p, b] = pts, back = [Math.min(t[0], b[0]) - 9, (t[1] + b[1]) / 2];
  const P = hp([t, p, b, back], [3, 4, 3, 6], sd(), 0.3);
  fill(g, P, skin); fill(g, movePts(P, OFF[0], OFF[1]), skin);
  line(g, [t, p, b], w, sd(), [0.3, 0.12], { sharp: true, r: 4 });
  line(g, [b, [b[0] - 6, b[1] - 4]], w * 0.75, sd(), [0.05, 0.6], { wob: 0.1 });
}
/** shock lifts the fringe: points move up more the lower they sit between top and bottom */
const lift = (pts, top, bottom, amt) => pts.map(([x, y]) => [x, y - amt * Math.max(0, Math.min(1, (y - top) / (bottom - top)))]);
/** open shock mouth with tongue. kind: "adult" (top teeth), "kid" (wide grin-scream, gap in the teeth),
 *  "old" (small dropped jaw, narrow at the top, no teeth showing) */
function shockMouth(g, x, y, w, h, sd, tilt = 0, kind = "adult") {
  const pts = kind === "kid"
    ? [[x - w * 0.52, y - h * 0.42 + tilt], [x + w * 0.52, y - h * 0.5 - tilt], [x + w * 0.42, y + h * 0.1], [x + w * 0.05, y + h * 0.52], [x - w * 0.4, y + h * 0.2]]
    : kind === "old"
      ? [[x - w * 0.3, y - h * 0.42 + tilt], [x + w * 0.34, y - h * 0.46 - tilt], [x + w * 0.48, y + h * 0.18], [x + w * 0.02, y + h * 0.54], [x - w * 0.46, y + h * 0.24]]
      : [[x - w * 0.5, y - h * 0.38 + tilt], [x + w * 0.48, y - h * 0.46 - tilt], [x + w * 0.36, y + h * 0.36], [x - w * 0.02, y + h * 0.56], [x - w * 0.42, y + h * 0.38]];
  const P = hp(pts, kind === "kid" ? [5, 5, 10, 10, 10] : [6, 6, 9, 9, 9], sd(), 0.6);
  const sp = movePts(P, OFF[0], OFF[1]);
  fill(g, P, C.mouth); fill(g, sp, C.mouth);
  clip(g, P, () => {
    fill(g, blob(x + 2, y + h * 0.55, w * 0.36, h * 0.3, { seed: sd(), wob: 0.05, n: 40 }), C.tongue);
    const top = y - h * 0.7, bot = (k) => y - h * (kind === "kid" ? 0.2 : 0.24) + k;
    if (kind === "kid") {
      fill(g, hp([[x - w * 0.6, top], [x - w * 0.05, top], [x - w * 0.05, bot(1)], [x - w * 0.6, bot(2)]], 2, sd(), 0.4), C.white);
      fill(g, hp([[x + w * 0.1, top], [x + w * 0.6, top], [x + w * 0.6, bot(-1)], [x + w * 0.1, bot(0)]], 2, sd(), 0.4), C.white);
    } else if (kind !== "old") {
      fill(g, hp([[x - w * 0.6, top], [x + w * 0.6, top], [x + w * 0.6, bot(-1)], [x - w * 0.6, bot(1)]], 2, sd(), 0.5), C.white);
    }
  });
  outline(g, P, { w: 3.8, seed: sd(), heavy: HEAVY, k: 0.5, color: INK });
}
/** halftone blush */
function blush(g, x, y, r, sd) {
  halftone(g, blob(x, y, r, r * 0.8, { seed: sd(), wob: 0.08, n: 40 }), { step: 3.6, rMax: 1.25, t0: -4, t1: 1, color: C.coral });
}
/** shock "take" lines above the head */
function takeLines(g, x, top, sd) {
  for (const [dx, a, l] of [[-40, -2.3, 14], [0, -1.6, 17], [40, -0.85, 14]]) {
    const p0 = [x + dx + Math.cos(a) * 4, top + Math.sin(a) * 4], p1 = [x + dx + Math.cos(a) * (4 + l), top + Math.sin(a) * (4 + l)];
    line(g, [p0, p1], 3.6, sd(), [0.1, 0.6], { wob: 0.2 });
  }
}

// ---------------- the five ----------------
function drawKid(g, sh, sd) {
  const skin = "#c98c5d", hair = "#2e2420";
  ground(g, 100, 206, sd);
  limb(g, [[131, 462], [127, 484]], [12, 11], skin, sd, { ht: false });
  limb(g, [[170, 462], [174, 484]], [12, 11], skin, sd, { ht: false });
  shoe(g, 127, -1, "chunky", C.teal, sd, C.white);
  shoe(g, 175, 1, "chunky", C.teal, sd, C.white);
  shape(g, hp([[108, 428], [192, 426], [202, 468], [158, 470], [150, 452], [142, 470], [98, 468]], [8, 8, 4, 3, 2, 3, 4], sd()), C.blue, { seed: sd() });
  // hoodie
  shape(g, hp([[114, 352], [186, 350], [200, 392], [204, 438], [96, 440], [100, 392]], [18, 18, 10, 6, 6, 10], sd(), 1.1), C.coral, { seed: sd() });
  shape(g, hp([[116, 346], [150, 336], [186, 344], [178, 366], [150, 372], [124, 366]], 10, sd()), C.coral, { seed: sd(), t0: 0.2 });
  line(g, [[141, 368], [139, 384], [142, 396]], 2.4, sd()); line(g, [[161, 368], [163, 386], [160, 398]], 2.4, sd());
  // headphones round the neck: band behind the neck, two big cups on the collar
  limb(g, [[114, 352], [130, 336], [150, 330], [172, 334], [188, 350]], [8, 8, 8, 8, 8], C.mustard, sd, { ht: false, w: 3.2 });
  shape(g, hp([[139, 334], [163, 334], [163, 360], [139, 360]], 3, sd(), 0.4), skin, { w: 3.2, seed: sd(), t0: -1 });
  for (const [x, y, a] of [[116, 356, 0.35], [186, 354, -0.35]]) {
    const cup = blob(x, y, 14, 12, { nTop: 2.6, nBot: 2.6, rot: a, wob: 0.04, seed: sd(), n: 60 });
    shape(g, cup, C.mustard, { w: 3.4, seed: sd(), t0: 0.25 });
    shape(g, blob(x + 1, y - 1, 8, 6.5, { nTop: 2.4, nBot: 2.4, rot: a, wob: 0.06, seed: sd(), n: 40 }), C.char, { w: 2.2, seed: sd(), ht: false });
  }
  // head
  const cy = 292;
  shape(g, hp([[84, 292], [99, 282], [106, 316], [93, 322], [80, 308]], 7, sd(), 0.4), skin, { w: 3.4, seed: sd(), t0: 0.2 });
  line(g, [[93, 293], [89, 304], [95, 313]], 2.3, sd());
  let H = hp([[100, 252], [148, 236], [198, 244], [212, 286], [206, 326], [170, 346], [124, 344], [96, 312]], [26, 30, 24, 26, 26, 24, 26, 24], sd(), 1.1);
  if (sh) H = jaw(H, cy, 54, 14);
  shape(g, H, skin, { w: 4.6, seed: sd(), ...face(skin) });
  // face
  blush(g, 126, 320, 10, sd); blush(g, 203, 315, 6.5, sd);
  eye(g, sh ? 137 : 139, 294, 1, { kid: true }, sh, sd);
  eye(g, sh ? 183 : 181, 292, 0.9, { kid: true }, sh, sd);
  nose(g, [[206, 300], [217, 314], [204, 318]], skin, sd, 3.4);
  if (sh) shockMouth(g, 170, 334, 44, 30, sd, 3, "kid");
  else {
    const M = hp([[157, 321], [195, 316], [189, 331], [174, 337], [162, 331]], [3, 3, 6, 6, 5], sd(), 0.4);
    fill(g, M, C.mouth); fill(g, movePts(M, OFF[0], OFF[1]), C.mouth);
    clip(g, M, () => {
      fill(g, hp([[164, 315], [173, 315], [173, 325], [164, 326]], 1.5, sd(), 0.3), C.white);
      fill(g, hp([[178, 314], [187, 314], [187, 324], [178, 325]], 1.5, sd(), 0.3), C.white);
      fill(g, blob(178, 338, 10, 5, { seed: sd(), n: 30 }), C.tongue);
    });
    outline(g, M, { w: 3.4, seed: sd(), heavy: HEAVY, color: INK });
  }
  // hair cap + cowlick
  const tuft = sh ? [[142, 232], [136, 196], [150, 180], [152, 204], [172, 186], [162, 232]] : [[142, 232], [146, 212], [158, 202], [155, 216], [168, 210], [162, 232]];
  shape(g, hp(tuft, [3, 2, 2, 3, 2, 4], sd(), 0.4), hair, { w: 3.4, seed: sd(), ht: false });
  let HR = hp([[93, 274], [97, 248], [126, 228], [176, 226], [206, 244], [215, 270], [203, 266], [193, 254], [181, 264], [166, 251], [149, 261], [131, 253], [113, 264], [104, 282]], [10, 20, 20, 20, 18, 5, 3, 4, 3, 4, 3, 4, 3, 6], sd(), 0.9);
  if (sh) HR = lift(HR, 226, 262, 13);
  shape(g, HR, hair, { w: 4.2, seed: sd(), t0: 0.5, htc: "#6b5a50" });
  brow(g, 137, 272, 1, 1, sh, sd, 0, 4.8);
  brow(g, 182, 269, 0.9, -1, sh, sd, 3, 4.8);
  if (sh) takeLines(g, 152, 214, sd);
  // arms + tablet
  limb(g, [[116, 362], [100, 406], [120, 422]], [19, 16, 14], C.coral, sd);
  limb(g, [[185, 360], [204, 402], [184, 418]], [19, 16, 14], C.coral, sd);
  shape(g, hp([[115, 398], [186, 393], [189, 444], [118, 448]], 6, sd(), 0.7), C.char, { seed: sd(), t0: 0.4 });
  shape(g, hp([[160, 404], [167, 410], [175, 407], [170, 415], [174, 424], [165, 419], [158, 425], [159, 415], [152, 410], [161, 410]], 1, sd(), 0.3), C.mustard, { w: 2.4, seed: sd(), ht: false });
  dab(g, 126, 405, 2, 2, C.white, sd());
  mitt(g, 112, 424, -0.25, 1, skin, sd, 1);
  mitt(g, 192, 420, Math.PI + 0.25, 1, skin, sd, -1);
}

function drawZ(g, sh, sd) {
  const skin = "#f1c6a2", hair = "#3a2722", hairHt = "#6e5048";
  ground(g, 82, 222, sd);
  shoe(g, 108, -1, "chunky", C.white, sd, C.white);
  shoe(g, 192, 1, "chunky", C.white, sd, C.white);
  // back hair (long, past the shoulders)
  shape(g, hp([[106, 146], [122, 114], [158, 104], [194, 118], [207, 166], [206, 292], [184, 298], [176, 250], [130, 250], [124, 300], [100, 294], [102, 196]], [10, 18, 18, 14, 10, 4, 4, 6, 6, 4, 4, 10], sd(), 1), hair, { seed: sd(), htc: hairHt });
  // body skin (midriff), cropped top, giant trousers
  shape(g, hp([[122, 300], [180, 300], [180, 336], [122, 336]], 4, sd(), 0.5), skin, { w: 3.6, seed: sd(), t0: 0.2 });
  shape(g, hp([[121, 330], [181, 330], [198, 420], [216, 484], [160, 487], [151, 400], [142, 487], [86, 484], [104, 420]], [6, 6, 12, 3, 3, 2, 3, 3, 12], sd(), 1.2), C.teal, { seed: sd(), t0: 0.45 });
  line(g, [[150, 342], [151, 398]], 2.4, sd());
  shape(g, hp([[143, 226], [162, 226], [163, 252], [142, 252]], 3, sd(), 0.4), skin, { w: 3.2, seed: sd(), t0: -1 });
  shape(g, hp([[116, 250], [186, 249], [184, 312], [118, 314]], [16, 16, 4, 4], sd()), C.mustard, { seed: sd() });
  line(g, [[136, 251], [151, 262], [166, 251]], 2.6, sd());
  // head
  const cy = 180;
  let H = hp([[124, 132], [172, 128], [184, 170], [178, 212], [155, 236], [131, 226], [118, 182]], [16, 16, 18, 14, 9, 14, 14], sd(), 1);
  if (sh) H = jaw(H, cy, 56, 14);
  shape(g, H, skin, { w: 4.4, seed: sd(), ...face(skin) });
  // face
  blush(g, 130, 202, 7, sd);
  eye(g, sh ? 137 : 139, 179, 1, { lid: "half", lash: -1, tilt: 0.02 }, sh, sd);
  eye(g, sh ? 172 : 170, 177, 0.86, { lid: "half", lash: 1, tilt: -0.03 }, sh, sd);
  nose(g, [[181, 179], [195, 200], [179, 204]], skin, sd, 3.4);
  if (sh) shockMouth(g, 157, 226, 21, 28, sd, -2);
  else {
    const L = hp([[149, 214], [168, 211], [165, 219], [153, 220]], [3, 3, 4, 4], sd(), 0.3);
    fill(g, L, C.coral); fill(g, movePts(L, OFF[0], OFF[1]), C.coral);
    line(g, [[146, 214], [158, 214.5], [170, 211]], 3, sd(), [0.25, 0.4]);
  }
  // front hair: curtain bangs with a middle part
  let BL = hp([[157, 110], [134, 116], [114, 140], [108, 182], [110, 232], [121, 222], [123, 178], [128, 152], [146, 136]], [6, 12, 14, 10, 4, 4, 10, 10, 6], sd(), 0.8);
  let BR = hp([[160, 110], [184, 120], [196, 150], [188, 146], [176, 136], [164, 132]], [6, 12, 6, 6, 8, 6], sd(), 0.6);
  if (sh) { BL = lift(BL, 110, 150, 7); BR = lift(BR, 110, 146, 7); }
  shape(g, BL, hair, { w: 4, seed: sd(), t0: 0.5, htc: hairHt });
  shape(g, BR, hair, { w: 4, seed: sd(), t0: 0.5, htc: hairHt });
  // claw clip at the back + earbud
  shape(g, hp([[98, 134], [110, 124], [118, 138], [106, 150]], 3, sd(), 0.3), C.coral, { w: 3, seed: sd(), ht: false });
  shape(g, hp([[118, 190], [125, 188], [126, 196], [123, 207], [119, 206]], 2.5, sd(), 0.2), C.white, { w: 2.6, seed: sd(), ht: false });
  brow(g, 138, 162, 0.95, 1, sh, sd, 0, 3.8);
  brow(g, 171, 158, 0.85, -1, sh, sd, 3, 3.8);
  if (sh) takeLines(g, 152, 98, sd);
  // arms: left hanging, right holding the phone
  limb(g, [[118, 260], [106, 302], [111, 338]], [13, 12, 11], skin, sd, { t0: 0.4 });
  limb(g, [[118, 258], [113, 282]], [18, 16], C.mustard, sd, { ht: false });
  mitt(g, 111, 338, Math.PI / 2 - 0.05, 0.95, skin, sd, -1);
  limb(g, [[184, 260], [204, 306], [182, 292]], [13, 12, 11], skin, sd, { t0: 0.4 });
  limb(g, [[184, 258], [190, 282]], [18, 16], C.mustard, sd, { ht: false });
  shape(g, hp([[160, 256], [183, 259], [180, 298], [157, 295]], 4, sd(), 0.4), C.coral, { w: 3.4, seed: sd(), t0: 0.3 });
  dab(g, 165, 264, 2.2, 2.2, INK, sd());
  mitt(g, 184, 294, -2.4, 0.95, skin, sd, 1);
}

function drawMillennial(g, sh, sd) {
  const skin = "#e8b088", hair = "#6b4128", beard = "#7c4e2e";
  ground(g, 96, 210, sd);
  shoe(g, 132, -1, "pointy", C.brown, sd);
  shoe(g, 174, 1, "pointy", C.brown, sd);
  shape(g, hp([[112, 352], [194, 352], [192, 486], [164, 488], [154, 392], [146, 488], [116, 486]], [6, 6, 4, 4, 3, 4, 4], sd(), 1), C.tan, { seed: sd() });
  line(g, [[150, 356], [151, 380]], 2.2, sd());
  // back arm
  limb(g, [[112, 262], [98, 312], [104, 354]], [19, 16, 14], C.olive, sd);
  mitt(g, 104, 354, Math.PI / 2, 1, skin, sd, -1);
  // torso: cardigan + tee, rounded hunched shoulders
  shape(g, hp([[110, 252], [196, 246], [208, 360], [100, 362]], [26, 22, 8, 8], sd(), 1.2), C.olive, { seed: sd() });
  shape(g, hp([[138, 250], [172, 248], [158, 312]], [4, 4, 6], sd(), 0.5), C.cream, { w: 3.2, seed: sd(), ht: false });
  line(g, [[158, 314], [160, 360]], 2.6, sd());
  for (const y of [326, 344]) dab(g, 166, y, 2.6, 2.4, INK, sd());
  // head pushed forward (hunch)
  g.save(); g.translate(6, 4);
  shape(g, hp([[142, 222], [168, 222], [168, 250], [142, 250]], 3, sd(), 0.4), skin, { w: 3.2, seed: sd(), t0: -1 });
  const cy = 168;
  shape(g, hp([[93, 152], [106, 148], [110, 178], [98, 182], [88, 166]], 6, sd(), 0.4), skin, { w: 3.4, seed: sd(), t0: 0.2 });
  line(g, [[99, 156], [96, 166], [101, 175]], 2.2, sd());
  let H = hp([[108, 112], [194, 108], [203, 168], [197, 222], [119, 228], [106, 170]], [12, 12, 8, 14, 14, 8], sd(), 1);
  if (sh) H = jaw(H, cy, 58, 16);
  shape(g, H, skin, { w: 4.4, seed: sd(), ...face(skin) });
  // block beard
  let B = hp([[106, 166], [117, 168], [124, 196], [150, 208], [182, 203], [196, 186], [203, 168], [201, 214], [186, 238], [124, 240], [108, 220]], [3, 3, 8, 6, 8, 4, 3, 10, 10, 10, 8], sd(), 0.8);
  if (sh) B = jaw(B, cy, 58, 16);
  shape(g, B, beard, { w: 4, seed: sd(), t0: 0.45 });
  // eyes behind glasses
  eye(g, sh ? 136 : 138, 162, 1, { lid: "heavy", tilt: 0.03 }, sh, sd);
  eye(g, sh ? 178 : 176, 160, 0.9, { lid: "heavy", tilt: -0.02 }, sh, sd);
  if (!sh) { line(g, [[132, 176], [143, 177]], 2.2, sd(), [0.3, 0.4]); line(g, [[171, 174], [181, 174]], 2.2, sd(), [0.3, 0.4]); }
  nose(g, [[201, 156], [222, 186], [197, 192]], skin, sd);
  if (sh) shockMouth(g, 160, 224, 30, 32, sd, 3);
  else {
    line(g, [[148, 206], [163, 207], [178, 202]], 3.2, sd(), [0.25, 0.4]);
    line(g, [[156, 213], [166, 213]], 2.2, sd(), [0.3, 0.3]);
  }
  // hair: side-swept, receding a little at the temple
  let HR = hp([[100, 146], [102, 112], [124, 90], [172, 84], [206, 100], [212, 126], [190, 112], [160, 112], [136, 118], [116, 136], [113, 162]], [6, 14, 18, 16, 10, 3, 8, 8, 8, 6, 4], sd(), 0.9);
  if (sh) HR = lift(HR, 84, 130, 9);
  shape(g, HR, hair, { seed: sd(), t0: 0.5 });
  // glasses (slip down the nose in shock)
  g.save();
  if (sh) { g.translate(156, 182); g.rotate(0.13); g.translate(-156, -160); }
  const lens = (pts) => outline(g, hp(pts, 4, sd(), 0.3), { w: 3.8, seed: sd(), heavy: HEAVY, k: 0.4, color: INK });
  lens([[122, 150], [152, 149], [153, 172], [124, 174]]);
  lens([[163, 148], [189, 147], [190, 169], [165, 171]]);
  line(g, [[152, 156], [158, 153], [163, 155]], 3, sd(), [0.1, 0.1]);
  line(g, [[123, 156], [104, 158]], 3, sd(), [0.05, 0.4]);
  g.restore();
  brow(g, 138, 142, 1, 1, sh, sd, 0, 4.8);
  brow(g, 177, 139, 0.9, -1, sh, sd, 4, 4.8);
  if (sh) takeLines(g, 156, 80, sd);
  g.restore();
  // front arm with coffee
  limb(g, [[196, 262], [216, 318], [190, 322]], [19, 16, 14], C.olive, sd);
  shape(g, hp([[171, 286], [197, 286], [193, 326], [175, 326]], [2, 2, 4, 4], sd(), 0.4), C.cream, { w: 3.4, seed: sd(), t0: 0.4 });
  shape(g, hp([[168, 280], [200, 280], [198, 290], [170, 290]], 3, sd(), 0.3), C.white, { w: 3.2, seed: sd(), ht: false });
  shape(g, hp([[172, 298], [195, 298], [194, 312], [174, 312]], 2, sd(), 0.3), C.brick, { w: 2.8, seed: sd(), ht: false });
  mitt(g, 196, 320, Math.PI + 0.15, 1, skin, sd, -1);
}

function drawX(g, sh, sd) {
  const skin = "#b47a52", hair = "#8f3f2a", grey = "#cfc8ba";
  ground(g, 92, 216, sd);
  shoe(g, 128, -1, "boot", C.brown, sd);
  shoe(g, 176, 1, "boot", C.brown, sd);
  shape(g, hp([[110, 342], [196, 342], [192, 456], [166, 458], [154, 384], [146, 458], [114, 456]], [6, 6, 4, 4, 3, 4, 4], sd(), 1), C.char, { seed: sd(), htc: "#2e2b36" });
  // back hair: shoulder length, flicked out
  shape(g, hp([[100, 150], [112, 112], [152, 98], [192, 108], [209, 150], [206, 222], [224, 252], [194, 252], [150, 250], [110, 254], [82, 256], [100, 224]], [6, 14, 14, 10, 6, 8, 2, 4, 4, 4, 2, 8], sd(), 1), hair, { seed: sd() });
  // back arm hanging
  limb(g, [[110, 258], [98, 306], [104, 348]], [20, 17, 15], C.denim, sd);
  mitt(g, 104, 348, Math.PI / 2, 1, skin, sd, -1);
  // jacket + tee
  shape(g, hp([[104, 246], [200, 244], [206, 350], [100, 352]], [14, 14, 6, 6], sd(), 1.2), C.denim, { seed: sd() });
  shape(g, hp([[136, 247], [168, 247], [164, 350], [140, 350]], [6, 6, 2, 2], sd(), 0.6), C.brick, { w: 3.4, seed: sd(), t0: 0.4 });
  shape(g, hp([[118, 244], [146, 250], [134, 280]], 3, sd(), 0.4), C.denim, { w: 3.4, seed: sd(), ht: false });
  shape(g, hp([[186, 242], [158, 250], [172, 280]], 3, sd(), 0.4), C.denim, { w: 3.4, seed: sd(), ht: false });
  line(g, [[112, 296], [130, 298]], 2.4, sd()); line(g, [[174, 296], [194, 294]], 2.4, sd());
  line(g, [[104, 336], [136, 337]], 2.2, sd()); line(g, [[168, 336], [204, 335]], 2.2, sd());
  // neck
  shape(g, hp([[140, 220], [164, 220], [164, 250], [140, 250]], 3, sd(), 0.4), skin, { w: 3.2, seed: sd(), t0: -1 });
  // head: sharp angular
  const cy = 172;
  let H = hp([[118, 122], [182, 116], [195, 160], [181, 206], [154, 231], [127, 218], [108, 172]], [8, 8, 6, 8, 5, 8, 6], sd(), 1);
  if (sh) H = jaw(H, cy, 58, 14);
  shape(g, H, skin, { w: 4.4, seed: sd(), ...face(skin) });
  // face: two forehead lines, crow's feet, lid creases, smile brackets, dry smirk
  if (!sh) {
    line(g, [[138, 137], [150, 135], [163, 138]], 2.1, sd(), [0.4, 0.4]);
    line(g, [[141, 143], [151, 141.5], [160, 143.5]], 2, sd(), [0.4, 0.4]);
    line(g, [[127, 163], [121, 159]], 2.2, sd(), [0.1, 0.6]); line(g, [[127, 169], [121, 172]], 2.2, sd(), [0.1, 0.6]);
    line(g, [[146, 238], [156, 240]], 2, sd(), [0.3, 0.4]); // neck line
  }
  eye(g, sh ? 137 : 139, 169, 1, { lid: "half", lash: -1, crease: true, tilt: 0.03 }, sh, sd);
  eye(g, sh ? 175 : 172, 167, 0.88, { lid: "heavy", lash: 1, crease: true, tilt: -0.05 }, sh, sd);
  if (!sh) {
    line(g, [[140, 204], [136, 212], [140, 220]], 2.3, sd(), [0.25, 0.4]); // smile lines
    line(g, [[178, 196], [173, 203]], 2.2, sd(), [0.2, 0.5]);
    line(g, [[145, 214], [158, 216], [171, 208]], 3.2, sd(), [0.25, 0.25], { sharp: true });
    line(g, [[170, 207], [174, 211]], 2.4, sd(), [0.2, 0.2]);
  } else shockMouth(g, 158, 222, 23, 32, sd, -3);
  nose(g, [[192, 170], [205, 189], [187, 193]], skin, sd, 3.6);
  // front hair: side-part sweep high across the forehead + a wide grey streak
  let FH = hp([[108, 152], [112, 118], [148, 102], [196, 114], [208, 152], [199, 140], [185, 127], [160, 122], [136, 126], [118, 138], [112, 168]], [6, 12, 14, 10, 4, 6, 8, 8, 8, 6, 3], sd(), 0.9);
  let GS = hp([[130, 108], [152, 101], [192, 118], [206, 146], [193, 129], [168, 119], [146, 114]], [4, 6, 6, 3, 6, 6, 4], sd(), 0.4);
  if (sh) { FH = lift(FH, 100, 140, 9); GS = lift(GS, 100, 140, 9); }
  shape(g, FH, hair, { seed: sd(), t0: 0.5 });
  shape(g, GS, grey, { w: 3, seed: sd(), ht: false });
  // sunglasses pushed up
  g.save(); if (sh) g.translate(0, -6);
  shape(g, hp([[120, 110], [146, 104], [148, 120], [126, 124]], 5, sd(), 0.3), C.lens, { w: 3.4, seed: sd(), ht: false });
  shape(g, hp([[156, 102], [184, 103], [182, 118], [158, 120]], 5, sd(), 0.3), C.lens, { w: 3.4, seed: sd(), ht: false });
  line(g, [[146, 108], [151, 105], [156, 106]], 3, sd(), [0.1, 0.1]);
  g.restore();
  brow(g, 138, 153, 1, 1, sh, sd, -2, 4.6);
  brow(g, 174, 149, 0.88, -1, sh, sd, 6, 4.6);
  if (sh) takeLines(g, 154, 92, sd);
  // front arm: hand on hip, sharp elbow
  limb(g, [[196, 256], [230, 304], [198, 338]], [20, 17, 15], C.denim, sd);
  mitt(g, 200, 338, Math.PI - 0.55, 1, skin, sd, 1);
}

function drawBoomer(g, sh, sd) {
  const skin = "#efbb9c", hair = "#ddd6ca", polo = C.cream;
  ground(g, 104, 240, sd);
  // cane
  limb(g, [[246, 372], [254, 498]], [6, 6], C.brown, sd, { ht: false, w: 3 });
  shoe(g, 136, 1, "loafer", C.brown, sd);
  shoe(g, 182, 1, "loafer", C.brown, sd);
  // trousers pulled high over the belly, knees a little forward
  shape(g, hp([[116, 338], [234, 330], [240, 360], [224, 400], [212, 440], [208, 482], [180, 484], [174, 420], [164, 410], [158, 484], [128, 484], [122, 420], [114, 380]], [10, 14, 22, 14, 6, 4, 4, 4, 3, 4, 4, 6, 10], sd(), 1), C.olive, { seed: sd() });
  // back arm
  limb(g, [[124, 284], [110, 332], [124, 372]], [19, 16, 14], C.brick, sd);
  mitt(g, 124, 372, Math.PI / 2 - 0.25, 1, skin, sd, -1);
  // polo with belly, belt, open cardigan; rounded upper back (stoop)
  shape(g, hp([[140, 264], [202, 256], [228, 294], [244, 326], [238, 346], [126, 352], [116, 304]], [20, 18, 24, 26, 10, 10, 20], sd(), 1.2), polo, { seed: sd() });
  shape(g, hp([[116, 336], [240, 326], [242, 342], [116, 351]], 3, sd(), 0.6), C.brown, { w: 3.4, seed: sd(), ht: false });
  shape(g, hp([[208, 328], [223, 327], [223, 343], [208, 344]], 2, sd(), 0.3), C.mustard, { w: 2.6, seed: sd(), ht: false });
  shape(g, hp([[106, 304], [118, 268], [166, 258], [156, 300], [146, 376], [112, 374], [104, 336]], [16, 22, 6, 10, 4, 4, 12], sd(), 1), C.brick, { seed: sd() });
  shape(g, hp([[194, 256], [214, 262], [236, 300], [228, 310], [206, 298]], [6, 16, 14, 4, 6], sd(), 0.8), C.brick, { seed: sd() });
  for (const y of [292, 318, 344]) dab(g, 154 - (y - 290) * 0.12, y, 2.6, 2.4, INK, sd());
  // polo collar
  shape(g, hp([[164, 256], [180, 264], [168, 278]], 2, sd(), 0.3), polo, { w: 3, seed: sd(), ht: false });
  shape(g, hp([[200, 252], [184, 264], [196, 276]], 2, sd(), 0.3), polo, { w: 3, seed: sd(), ht: false });
  // head: pear with jowls, pushed forward and down (stoop)
  g.save(); g.translate(12, 7);
  const cy = 196;
  let H = hp([[124, 140], [178, 134], [194, 176], [214, 218], [198, 252], [136, 258], [112, 228], [114, 180]], [22, 20, 14, 18, 16, 18, 14, 14], sd(), 1);
  if (sh) H = jaw(H, cy, 60, 22);
  shape(g, H, skin, { w: 4.6, seed: sd(), ...face(skin) });
  // fluffy side hair round the back (bald top) + temple tuft + two stray hairs
  let SH = hp([[118, 158], [108, 162], [112, 172], [104, 180], [110, 190], [104, 202], [112, 210], [110, 222], [124, 216], [130, 196], [128, 174], [136, 160], [128, 152]], [3, 2, 3, 2, 3, 2, 3, 3, 6, 8, 8, 4, 4], sd(), 0.5);
  let TT = hp([[180, 150], [192, 158], [196, 170], [189, 166], [192, 176], [184, 168]], 2, sd(), 0.3);
  if (sh) { SH = SH.map(([x, y]) => [x - (x < 124 ? 4 : 0), y - 3]); TT = lift(TT, 150, 176, 6); }
  shape(g, SH, hair, { w: 3.4, seed: sd(), t0: 0.35 });
  shape(g, TT, hair, { w: 3, seed: sd(), ht: false });
  // big ear, drawn over the hair
  shape(g, hp([[97, 182], [113, 176], [122, 196], [118, 226], [106, 241], [93, 231], [90, 204]], [6, 8, 6, 8, 6, 6, 6], sd(), 0.5), skin, { w: 3.6, seed: sd(), t0: 0.45, htc: mix(skin, "#4a2012", 0.28) });
  line(g, [[108, 188], [101, 202], [103, 218], [110, 230]], 2.4, sd());
  line(g, [[110, 200], [113, 212]], 2, sd(), [0.3, 0.3]);
  line(g, [[146, 140], [150, 128], [160, 126]], 2, sd(), [0.2, 0.5], { wob: 0.8 });
  line(g, [[156, 138], [162, 129], [170, 130]], 2, sd(), [0.2, 0.5], { wob: 0.8 });
  // wrinkles
  if (!sh) for (const [y, x0, x1] of [[154, 146, 178], [162, 144, 180], [170, 150, 176]]) line(g, [[x0, y + 1], [(x0 + x1) / 2, y - 1], [x1, y + 1]], 2.1, sd(), [0.4, 0.4]);
  // eyes
  eye(g, sh ? 152 : 156, 198, 0.95, { lid: "arch" }, sh, sd);
  eye(g, sh ? 182 : 185, 194, 0.82, { lid: "arch" }, sh, sd);
  if (!sh) { line(g, [[142, 196], [136, 193]], 2, sd()); line(g, [[143, 201], [137, 204]], 2, sd()); line(g, [[198, 190], [203, 186]], 2, sd()); }
  // reading glasses low on the nose (slip further in shock); the far lens hides behind the nose
  const ly = sh ? 9 : 0;
  outline(g, hp([[142, 209 + ly], [170, 207 + ly], [169, 221 + ly], [144, 223 + ly]], [2, 2, 4, 4], sd(), 0.3), { w: 3.2, seed: sd(), heavy: HEAVY, k: 0.4, color: INK });
  outline(g, hp([[184, 205 + ly], [204, 204 + ly], [203, 217 + ly], [186, 218 + ly]], [2, 2, 4, 4], sd(), 0.3), { w: 3.2, seed: sd(), heavy: HEAVY, k: 0.4, color: INK });
  line(g, [[141, 209 + ly], [171, 207 + ly]], 4.2, sd(), [0.1, 0.1], { wob: 0.2 }); // heavy top bar of the readers
  line(g, [[142, 212 + ly], [120, 204 + ly]], 2.8, sd(), [0.05, 0.4]);
  // nose: big wedge over the far lens
  nose(g, [[196, 180], [242, 232], [200, 240]], skin, sd, 4.2);
  line(g, [[170, 211 + ly], [186, 208 + ly]], 2.8, sd(), [0.1, 0.1]);
  dab(g, 210, 235, 3, 2.2, INK, sd(), 0.3);
  // folds + mouth
  if (!sh) {
    line(g, [[194, 238], [186, 248], [190, 258]], 2.4, sd(), [0.2, 0.5]);
    line(g, [[130, 236], [134, 250]], 2.4, sd(), [0.3, 0.5]);
    line(g, [[166, 248], [180, 249], [192, 245]], 3, sd(), [0.25, 0.4]);
  } else {
    shockMouth(g, 172, 263, 19, 26, sd, 2, "old");
    line(g, [[150, 244], [146, 258], [150, 272]], 2.6, sd(), [0.2, 0.5]); // jowls bracket the dropped jaw
    line(g, [[194, 246], [197, 260], [192, 272]], 2.6, sd(), [0.2, 0.5]);  }
  // bushy brows
  const bb = (x, y, s, dir, up) => {
    const P = [[x - 13 * s * dir, y + 4], [x - 2 * s * dir, y - 4 - up], [x + 12 * s * dir, y - 1 - up * 0.6], [x + 10 * s * dir, y + 6 - up * 0.3], [x - 2 * s * dir, y + 3 - up]];
    shape(g, hp(P, 3, sd(), 0.5), hair, { w: 3.2, seed: sd(), ht: false });
  };
  bb(154, sh ? 164 : 183, 1, 1, sh ? 9 : 0);
  bb(187, sh ? 158 : 178, 0.85, -1, sh ? 9 : 3);
  if (sh) takeLines(g, 158, 118, sd);
  g.restore();
  // front arm on the cane
  limb(g, [[212, 274], [248, 318], [240, 366]], [19, 16, 14], C.brick, sd);
  limb(g, [[234, 366], [242, 356], [256, 358], [260, 372]], [6, 6, 6, 6], C.brown, sd, { ht: false, w: 3 });
  mitt(g, 240, 366, Math.PI / 2 + 0.2, 1, skin, sd, 1);
}

// ---------------- contract ----------------
const HEAD = {
  alpha: { cx: 154, cy: 290, r: 58 },
  z: { cx: 154, cy: 178, r: 58 },
  millennial: { cx: 162, cy: 170, r: 60 },
  x: { cx: 154, cy: 170, r: 58 },
  boomer: { cx: 176, cy: 204, r: 62 },
};
export function headBox(gen) { return { ...(HEAD[gen.id] || HEAD.z) }; }

const DRAW = { alpha: drawKid, z: drawZ, millennial: drawMillennial, x: drawX, boomer: drawBoomer };
export function drawCharacter(g, gen, { expr = "neutral", seed = 1 } = {}) {
  let k = seed * 97.13;
  const sd = () => (k += 1.618);
  (DRAW[gen.id] || drawZ)(g, expr === "shock", sd);
}
