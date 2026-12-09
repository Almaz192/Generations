// extras: background people ("extras") for video 02 in the "Ink & colour" look of inkcolor.js: the same warm ink, heavy
// brush contour (1-2 overshooting strokes, heavier toward the bottom-right), flat local colours, ONE flat cool shadow on
// the rim away from the light, marker wash on the key garment. Everything is drawn with brush.js.
// Simpler than the main cast: one small 2D rig (pelvis -> spine -> shoulders / neck -> head, hips -> knees -> ankles,
// shoulders -> elbows -> wrists) drives every person, outfit and pose; they are mostly seen small.
//
// Cell contract (same as inkcolor): 300 x 520 design units, centre x 150, ground contact (soles, or the seat on the
// ground for sitRelax, or hands + feet for yogaDog) at y 500.
//
// API
//   drawExtra(g, { id, outfit, pose, frame, expr, seed, colors, look, blink, detail })
//     id      EXTRA_IDS: ten generic adults (mixed ages, sexes, skins, hair)
//     outfit  OUTFITS; colors = overrides of the outfit colours (variantColors(outfit, v) = ready-made variants)
//     pose    EXTRA_POSES; frame 0 .. POSE_FRAMES[pose]-1 (moonwalk 4, raiseHand 2 = half-raised / lowered, djDecks 2)
//     expr    EXTRA_EXPRS (neutral, awkward, happy, bored, blank, shock)
//     seed    line wobble (default: the person's index); look -1..1 pupils to screen-left / right (glanceL/R set it);
//     blink   0..1; detail 1 = full, 0 = simplified for far crowd tiers (faster, same silhouette, slightly bolder ink)
//   extraInfo(id, pose, frame) -> { crownY, head: { cx, cy, r }, contactY, footprint } for the engine / sheets
//   extraAnchors(id, pose, frame) -> hands / head / pelvis / prop points (pillow, ball, pad) / bike (video 03)
// Video 03 (see "video 03 additions"): 21 more people (cast kids kidBoomer kidX kidMill kidZ, Jennifers, 1962 / 2002 /
// 2017 kids, teens teenA-F, era adults dad62 mom84 mom02; kids are built from KID factors, kh solved from hgt), 8 era
// outfits, 17 poses (run, whistle, yellCupped, holdBall, dropBall, sitRoof, sitGamepad(Bag), hidePhone, danceSelfie,
// jumpRope, skate, phoneEar, tapFingers, waveBig, bmx, bmxStop) and 6 expressions (wink yell puff grin uhoh chew).
// Sheets: characters/sheet03x.mjs. Everything from videos 01-02 draws bit-identically.
import { rng, blob, wobble, smooth, resample, fill, stroke, outline, dab, flatShadow, mix, lerp, lerpP, movePts, rotPts, centroid, trace, CELL } from "../brush.js";

export const meta = { id: "extras", name: "Ink & colour extras", bg: "#f3e5c8" };

// ---------------------------------------------------------------- palette + weights (as inkcolor)
const INK = "#2c1a12", PAPER = "#fbf5e6", MOUTH = "#5e1e22", TONGUE = "#d9655c", BLUSH = "#f07c6a", COOL = "#3e4d8c";
const TEAR = "#9fd2ee", GOLD = "#d9b44a", LIT = "#eaf6ff";
const tone = (c, k = 0.3) => mix(c, COOL, k);
const LW0 = 5.8;
let LW = LW0, DET = 1, SKIN = "#f0c6a0";
const SOLE = CELL.sole, PI = Math.PI, D = PI / 2, U = -PI / 2;

// ---------------------------------------------------------------- small helpers
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mixv = (A, B, f) => (1 - f) * A + f * B;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const dirv = (a) => [Math.cos(a), Math.sin(a)];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function nrm(P) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
}
/** closed shape through control points; sharp = keep corners */
const shp = (ctrl, seed, wob = 0.9, sharp = false) => wobble(sharp ? resample(ctrl, true, 1.5) : smooth(ctrl, true, 1.5), wob, seed, true);
const clipTo = (g, P, fn) => { g.save(); trace(g, P); g.clip(); fn(); g.restore(); };

// ---------------------------------------------------------------- ink primitives (inkcolor's, with a detail switch)
const brush = (g, P, w, seed, taper = [0.3, 0.35], o = {}) => stroke(g, P, { w, taper, tip: 0.07, jit: 0.26, seed, color: INK, ...o });
function ink(g, P, o = {}) {
  const { w = LW, seed = 1, heavy = 0.7, k = 0.62, gap = 0, dbl = 0, pieces = 2, gapAt = -2.3, color = INK } = o;
  const Pr = resample(P, true, DET ? 1.2 : 2), n = Pr.length, [cx, cy] = centroid(Pr);
  const angOf = (p) => Math.atan2(p[1] - cy, p[0] - cx);
  const press = (s, p) => 1 + k * Math.cos(angOf(p) - heavy);
  const nearest = (a) => { let bi = 0, bd = 9; Pr.forEach((p, i) => { const d = Math.abs(angDiff(angOf(p), a)); if (d < bd) { bd = d; bi = i; } }); return bi; };
  if (gap > 0 && DET) {
    const bi = nearest(gapAt), gl = Math.max(3, Math.floor(gap * n)), Q = [];
    for (let i = Math.ceil(gl / 2); i < n - Math.floor(gl / 2) + Math.floor(n * 0.03); i++) Q.push(Pr[(bi + i) % n]);
    stroke(g, Q, { w, taper: [0.07, 0.09], tip: 0.08, jit: 0.22, seed, press, color, smooth: false });
  } else {
    outline(g, Pr, { w, seed, heavy, k, pieces: DET ? pieces : 1, over: 0.07, color, jit: 0.22 });
  }
  if (dbl > 0 && DET) {
    const len = Math.floor(dbl * n), st = nearest(heavy + 0.5) - Math.floor(len / 2), Q = [];
    for (let i = 0; i < len; i++) {
      const p = Pr[((st + i) % n + n) % n], dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1;
      const off = w * (0.55 + 0.35 * Math.sin((i / len) * Math.PI));
      Q.push([p[0] + (dx / l) * off, p[1] + (dy / l) * off]);
    }
    stroke(g, Q, { w: w * 0.32, taper: [0.35, 0.4], tip: 0.05, seed: seed + 9, color, smooth: false });
  }
}
/** the one shadow: hard flat tone on the rim away from the light (top-left); s = depth */
function shade(g, P, o = {}) {
  const c = o.color; if (!c) return;
  const s = o.s ?? 6;
  flatShadow(g, P, tone(c, o.k ?? 0.3), -0.75 * s, -s);
}
/** flat fill; the key garment gets a marker wash that spills a hair past the line */
function paint(g, P, color, seed, wash = false) {
  if (wash && DET) { const r = rng(seed * 1.7 + 3); fill(g, wobble(P, 0.7, seed + 0.37, true), color, 0.8 + r() * 0.6, 0.7 + r() * 0.5); }
  fill(g, P, color);
}
function garment(g, P, color, seed, o = {}) {
  paint(g, P, color, seed, o.wash);
  shade(g, P, { color, s: o.s ?? 6 });
  ink(g, P, { w: o.w ?? LW, seed: seed + 2, gap: o.gap ?? 0, dbl: o.dbl ?? 0 });
  return P;
}
/** sides of a tube along a path with widths per control point */
function sides(path, widths) {
  const C = smooth(path, false, 1.5), n = C.length, N = nrm(C);
  const cl = [0]; for (let i = 1; i < path.length; i++) cl.push(cl[i - 1] + dist(path[i - 1], path[i]));
  const cc = [0]; for (let i = 1; i < n; i++) cc.push(cc[i - 1] + dist(C[i - 1], C[i]));
  const T = cl[cl.length - 1] || 1, L = cc[n - 1] || 1;
  const wAt = (s) => {
    const x = s * T; let i = 0;
    while (i < cl.length - 2 && cl[i + 1] < x) i++;
    const t = clamp01((x - cl[i]) / ((cl[i + 1] - cl[i]) || 1));
    return lerp(widths[i], widths[i + 1], t);
  };
  const A = [], B = [];
  C.forEach((p, i) => { const h = wAt(cc[i] / L) / 2; A.push([p[0] + N[i][0] * h, p[1] + N[i][1] * h]); B.push([p[0] - N[i][0] * h, p[1] - N[i][1] * h]); });
  return { A, B, C };
}
/** limb / sleeve: filled tube, flat shadow, two open side lines, cuff line (no line at the root) */
function limb(g, path, widths, o = {}) {
  const { color = PAPER, seed = 1, w = LW * 0.8, cuff = true, wash = false, cuffColor = null } = o;
  const { A, B } = sides(path, widths);
  const poly = [...A, ...B.slice().reverse()];
  paint(g, poly, color, seed, wash);
  shade(g, poly, { color, s: 5 });
  const ax = A.reduce((s, p) => s + p[0] + p[1] * 0.3, 0), bx = B.reduce((s, p) => s + p[0] + p[1] * 0.3, 0), hA = ax > bx;
  brush(g, A, w * (hA ? 1.25 : 0.75), seed + 2, [0.14, 0.12]);
  brush(g, B, w * (hA ? 0.75 : 1.25), seed + 3, [0.14, 0.12]);
  if (cuff) {
    const a = A[A.length - 1], b = B[B.length - 1], m = lerpP(a, b, 0.5), pe = path[path.length - 1], pp = path[path.length - 2];
    const td = [pe[0] - pp[0], pe[1] - pp[1]], tl = Math.hypot(...td) || 1;
    if (cuffColor) brush(g, [a, b], 4, seed + 5, [0.1, 0.1], { color: cuffColor });
    brush(g, [a, [m[0] + (td[0] / tl) * 2.5, m[1] + (td[1] / tl) * 2.5], b], w * 0.85, seed + 4, [0.2, 0.2]);
  }
  return poly;
}
/** path cut at fraction t of its length (from the start) */
function cutPath(P, t) {
  const L = []; let tot = 0;
  for (let i = 1; i < P.length; i++) { L.push(dist(P[i - 1], P[i])); tot += L[i - 1]; }
  let want = tot * t; const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    if (want <= L[i - 1]) { out.push(lerpP(P[i - 1], P[i], want / (L[i - 1] || 1))); return out; }
    want -= L[i - 1]; out.push(P[i]);
  }
  return out;
}

/** mitten hand (inkcolor's shapes): ang = wrist -> fingertips, s = size, thumb on side (+1/-1) */
function hand(g, x, y, ang, s, seed, o = {}) {
  const { side = 1, kind = "relax", color = SKIN } = o;
  const shapes = {
    relax: [[-0.1, -0.42], [0.4, -0.5], [0.9, -0.42], [1.14, -0.14], [1.12, 0.12], [0.92, 0.32], [0.62, 0.38], [0.52, 0.66], [0.32, 0.72], [0.18, 0.5], [-0.1, 0.42]],
    fist: [[-0.1, -0.45], [0.35, -0.55], [0.75, -0.45], [0.88, -0.1], [0.8, 0.3], [0.55, 0.52], [0.25, 0.6], [0.05, 0.5], [-0.1, 0.35]],
    grip: [[-0.1, -0.44], [0.4, -0.52], [0.78, -0.4], [0.9, -0.05], [0.82, 0.3], [0.62, 0.42], [0.66, 0.72], [0.46, 0.8], [0.2, 0.56], [-0.1, 0.42]],
    open: [[-0.1, -0.4], [0.45, -0.5], [0.95, -0.48], [1.35, -0.36], [1.52, -0.12], [1.5, 0.12], [1.3, 0.3], [0.85, 0.38], [0.62, 0.42], [0.7, 0.68], [0.62, 0.9], [0.42, 0.86], [0.22, 0.56], [-0.1, 0.44]],
    wave: [[-0.1, -0.42], [0.5, -0.55], [1.0, -0.72], [1.3, -0.62], [1.48, -0.3], [1.56, 0.0], [1.48, 0.3], [1.25, 0.5], [0.85, 0.46], [0.8, 0.72], [0.66, 0.98], [0.44, 0.92], [0.24, 0.58], [-0.1, 0.44]],
    // video 03: two fingers out (whistle), index finger out (shh), cupped (yell), flat on a counter
    two: [[-0.1, -0.45], [0.35, -0.55], [0.82, -0.5], [1.34, -0.44], [1.44, -0.24], [1.38, -0.04], [1.3, 0.1], [0.86, 0.14], [0.8, 0.34], [0.55, 0.54], [0.25, 0.6], [0.05, 0.5], [-0.1, 0.35]],
    point: [[-0.1, -0.45], [0.35, -0.55], [0.82, -0.5], [1.46, -0.44], [1.54, -0.3], [1.46, -0.17], [0.9, -0.14], [0.86, 0.22], [0.6, 0.5], [0.28, 0.6], [0.05, 0.5], [-0.1, 0.35]],
    cup: [[-0.1, -0.42], [0.4, -0.52], [0.92, -0.52], [1.26, -0.38], [1.36, -0.12], [1.24, 0.12], [0.9, 0.3], [0.6, 0.38], [0.56, 0.62], [0.36, 0.7], [0.18, 0.5], [-0.1, 0.42]],
    flat: [[-0.1, -0.36], [0.45, -0.42], [1.0, -0.4], [1.32, -0.26], [1.4, -0.04], [1.3, 0.16], [0.95, 0.26], [0.62, 0.3], [0.55, 0.5], [0.34, 0.55], [0.18, 0.4], [-0.1, 0.36]],
  };
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (u, v) => [x + (u * ca - v * side * sa) * s, y + (u * sa + v * side * ca) * s];
  const cnt = kind === "count2" ? 2 : kind === "count3" ? 3 : 0; // video 05: counting on the fingers (n fingers up out of a fist)
  for (let i = 0; i < cnt; i++) {
    const v0 = -0.34 + i * 0.25, a1 = -0.14 + i * 0.13, c = at(0.62 + Math.cos(a1) * 0.52, v0 + Math.sin(a1) * 0.52);
    const F = blob(c[0], c[1], 0.58 * s, 0.15 * s, { nTop: 2.3, nBot: 2.3, rot: ang + a1 * side, wob: 0.06, seed: seed + 30 + i, n: 36 });
    fill(g, F, color); ink(g, F, { w: LW * 0.5, seed: seed + 33 + i, pieces: 1, k: 0.5 });
  }
  const S = wobble(smooth((shapes[kind] || (cnt ? shapes.fist : shapes.relax)).map(([u, v]) => at(u, v)), true, 1), 0.35, seed, true);
  fill(g, S, color);
  ink(g, S, { w: LW * 0.6, seed, pieces: 1, k: 0.5 });
  if (!DET) return;
  if (kind === "relax") brush(g, [at(1.0, -0.06), at(0.66, -0.1)], 1.4, seed + 1, [0.3, 0.5]);
  else if (kind === "fist" || kind === "grip") brush(g, [at(0.78, -0.2), at(0.5, -0.22)], 1.4, seed + 1, [0.3, 0.5]);
  else if (kind === "open") { brush(g, [at(1.36, -0.2), at(0.95, -0.22)], 1.3, seed + 1, [0.3, 0.5]); brush(g, [at(1.42, 0.04), at(1.0, 0.04)], 1.3, seed + 2, [0.3, 0.5]); }
  else if (kind === "wave") { brush(g, [at(1.34, -0.5), at(1.0, -0.36)], 1.4, seed + 1, [0.2, 0.5]); brush(g, [at(1.5, -0.12), at(1.08, -0.1)], 1.4, seed + 2, [0.2, 0.5]); brush(g, [at(1.45, 0.2), at(1.06, 0.17)], 1.3, seed + 3, [0.2, 0.5]); }
  else if (kind === "two") { brush(g, [at(1.32, -0.24), at(0.86, -0.18)], 1.3, seed + 1, [0.3, 0.5]); brush(g, [at(0.78, 0.2), at(0.5, 0.24)], 1.3, seed + 2, [0.3, 0.5]); }
  else if (kind === "point") brush(g, [at(0.8, 0.0), at(0.5, 0.06)], 1.3, seed + 1, [0.3, 0.5]);
  else if (kind === "cup" || kind === "flat") brush(g, [at(1.1, -0.18), at(0.7, -0.2)], 1.3, seed + 1, [0.3, 0.5]);
}

/** shoe at ankle x, sole line y, toe pointing dir (-1/+1). kinds: sneaker, chunky, boot, loafer, heel, slipper, bare.
 *  tip = heel lift (rotation about the toe), rot = free rotation about (ax, y) */
function shoe(g, ax, dir, o = {}) {
  const y0 = o.y ?? SOLE;
  if (o.kind === "hidden6") return; // video 06: kneeling, the feet are behind the knees
  if (o.rot) { g.save(); g.translate(ax, y0); g.rotate(o.rot); g.translate(-ax, -y0); shoe(g, ax, dir, { ...o, rot: 0 }); g.restore(); return; }
  if (o.tip) {
    const tx = ax + dir * 0.66 * (o.len || 26);
    g.save(); g.translate(tx, y0); g.rotate(dir * o.tip); g.translate(-tx, -y0);
    shoe(g, ax, dir, { ...o, tip: 0 });
    g.restore();
    return;
  }
  if (o.kind === "canvas" || o.kind === "skate") return shoe3(g, ax, dir, o); // video 03
  if (SHOE4[o.kind]) return shoe4(g, ax, dir, o); // video 04
  const { len = 26, h = 13, kind = "sneaker", seed = 1, color = PAPER, sole: soleC = "#e0d9c8", y = SOLE } = o;
  const X = (u) => ax + dir * u * len;
  if (kind === "bare") { // a foot: low arch, toes as two ticks
    const P = shp([[X(-0.32), y - 1], [X(0.2), y + 0.5], [X(0.7), y - 0.5], [X(0.8), y - h * 0.42], [X(0.55), y - h * 0.62], [X(0.1), y - h * 0.75], [X(-0.28), y - h * 0.9], [X(-0.38), y - h * 0.45]], seed, 0.4);
    fill(g, P, SKIN); shade(g, P, { color: SKIN, s: 2.5 });
    ink(g, P, { w: LW * 0.62, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
    if (DET) for (let i = 0; i < 2; i++) brush(g, [[X(0.62 + i * 0.08), y - h * 0.08], [X(0.6 + i * 0.08), y - h * 0.34]], 1.2, seed + 5 + i, [0.3, 0.3]);
    return;
  }
  if (kind === "heel") { // pointed pump with a little heel block
    const P = shp([[X(-0.3), y - 6], [X(0.3), y - 2], [X(0.8), y], [X(0.72), y - h * 0.5], [X(0.3), y - h * 0.55], [X(-0.05), y - h * 0.95], [X(-0.32), y - h * 0.9]], seed, 0.4);
    fill(g, P, color); shade(g, P, { color, s: 2.5 });
    const hb = shp([[X(-0.3), y - 7], [X(-0.18), y - 6], [X(-0.22), y + 0.5], [X(-0.3), y + 0.5]], seed + 2, 0.2, true);
    fill(g, hb, mix(color, INK, 0.4));
    ink(g, P, { w: LW * 0.62, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
    brush(g, [[X(-0.28), y - 6], [X(-0.24), y + 0.5]], 2.2, seed + 6, [0.1, 0.1]);
    return;
  }
  const sole = kind === "chunky" ? 6 : kind === "boot" ? 4 : kind === "loafer" ? 2.6 : kind === "slipper" ? 3.4 : 4;
  const top = kind === "boot" ? h * 2.0 : kind === "slipper" ? h * 0.85 : h;
  const ctrl = kind === "slipper"
    ? [[X(-0.36), y - 1], [X(0.1), y + 0.5], [X(0.66), y - 0.5], [X(0.82), y - h * 0.5], [X(0.6), y - h * 0.95], [X(0.2), y - h * 0.9], [X(-0.3), y - top], [X(-0.42), y - h * 0.4]]
    : [[X(-0.36), y - 1], [X(0.1), y + 0.5], [X(0.62), y - 0.5], [X(0.74), y - h * 0.38], [X(0.6), y - h * 0.72], [X(0.28), y - h * 0.9], [X(0.02), y - top], [X(-0.3), y - top * 0.98], [X(-0.4), y - h * 0.55]];
  const P = shp(ctrl, seed, 0.5);
  fill(g, P, color);
  shade(g, P, { color, s: 3 });
  const S = shp([[X(-0.38), y + 0.5], [X(0.66), y + 0.5], [X(0.72), y - sole], [X(-0.38), y - sole]], seed + 2, 0.3, true);
  fill(g, S, soleC); brush(g, [[X(-0.36), y - sole], [X(0.7), y - sole - 0.5]], 1.8, seed + 3, [0.1, 0.2]);
  ink(g, P, { w: LW * 0.72, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
  if (DET && (kind === "sneaker" || kind === "chunky")) for (let i = 0; i < 3; i++) brush(g, [[X(0.04 + i * 0.12), y - h * (0.86 - i * 0.1)], [X(0.13 + i * 0.12), y - h * (0.7 - i * 0.1)]], 1.4, seed + 5 + i, [0.3, 0.3]);
}

/** eyelid over an eye box: skin covers the eye from the top down to amt (0 open .. 1 shut), the lid edge is one brush line */
function lidOver(g, e, x, y, rx, ry, amt, seed, o = {}) {
  if (amt <= 0.02) return;
  amt = Math.min(1, amt);
  const { tilt = 0, pad = 3.2, w = 2.4 } = o;
  const ly = y - ry * 1.08 + 2.06 * ry * amt, cur = lerp(-ry * 0.55, ry * 0.25, amt), ext = rx + 2.2, L = [];
  for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; L.push([x + u * ext, ly + cur * (1 - u * u) + tilt * u * e.side * 0.5]); }
  g.save(); trace(g, blob(x, y, rx + pad, ry + pad, { wob: 0, n: 32 })); g.clip();
  fill(g, [...L, [x + ext + 4, y - ry - 20], [x - ext - 4, y - ry - 20]], o.skin || SKIN);
  g.restore();
  brush(g, L, w, seed, [0.3, 0.35]);
}
/** hair cap following the skull from angle a0 to a1 (through the top), lifted, with optional jag(t) */
function capOuter(H, a0, a1, lift, n = 24, jag = null) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * (i / n), L = lift + (jag ? jag(i / n) : 0); out.push([H.x + (H.a + L) * Math.cos(t), H.y + (H.b + L) * Math.sin(t)]); }
  return out;
}
/** neck in the shadow tone */
function neck(g, top, bot, w, seed) {
  const P = shp([[top[0] - w / 2, top[1]], [top[0] + w / 2, top[1]], [bot[0] + w / 2 + 2, bot[1]], [bot[0] - w / 2 - 2, bot[1]]], seed, 0.3, true);
  fill(g, P, tone(SKIN, 0.2));
  brush(g, [[top[0] - w / 2, top[1]], [bot[0] - w / 2 - 1.5, bot[1]]], LW * 0.5, seed + 1, [0.1, 0.3]);
  brush(g, [[top[0] + w / 2, top[1]], [bot[0] + w / 2 + 1.5, bot[1]]], LW * 0.7, seed + 2, [0.1, 0.3]);
}
/** brush digits for jersey numbers (unit box, y down) */
const DIGITS = {
  0: [[[0.55, 0], [0.12, 0.18], [0.04, 0.6], [0.32, 1], [0.78, 0.94], [0.96, 0.5], [0.84, 0.1], [0.52, 0.0]]],
  1: [[[0.22, 0.22], [0.6, 0], [0.58, 1]]],
  2: [[[0.08, 0.22], [0.45, 0], [0.86, 0.16], [0.8, 0.46], [0.08, 1], [0.96, 0.98]]],
  3: [[[0.1, 0.1], [0.6, 0], [0.86, 0.22], [0.42, 0.48], [0.9, 0.7], [0.6, 1], [0.06, 0.9]]],
  4: [[[0.72, 1], [0.7, 0], [0.04, 0.7], [0.96, 0.68]]],
  5: [[[0.9, 0.02], [0.2, 0], [0.12, 0.44], [0.64, 0.4], [0.92, 0.7], [0.55, 1], [0.06, 0.9]]],
  9: [[[0.9, 0.38], [0.5, 0.55], [0.1, 0.34], [0.42, 0], [0.86, 0.12], [0.88, 0.6], [0.6, 1], [0.14, 0.95]]],
};
function digits(g, text, x, y, h, color, seed) { // x, y = centre
  const w = h * 0.62, gap = h * 0.16, tot = text.length * w + (text.length - 1) * gap;
  let cx = x - tot / 2;
  for (const ch of text) {
    for (const [i, P] of (DIGITS[ch] || []).entries()) {
      const Q = P.map(([u, v]) => [cx + u * w, y - h / 2 + v * h]);
      brush(g, Q, h * 0.3, seed + cx + i, [0.05, 0.05], { jit: 0.08 });
      brush(g, Q, h * 0.17, seed + cx + i + 0.5, [0.05, 0.05], { color, jit: 0.08 });
    }
    cx += w + gap;
  }
}

// ================================================================ the ten extras
// sw / ww / hw: half widths of shoulders / waist / hips (design units); belly widens the waist; kh: height factor;
// head a, b: half width / half height; hairStyle, nose, beard, glasses ... pick the drawing parts.
const HEADK = 1.1; // the drawn heads are 10% bigger than the numbers below (reads better small)
const PEOPLE = {
  manYoung:    { sex: "m", age: 23, skin: "#eab48a", hair: "#6b3f22", kh: 1.02, sw: 40, ww: 26, hw: 27, belly: 0, head: { a: 42, b: 50, nTop: 2.3, nBot: 1.9, egg: 0.03 }, hairStyle: "messy", nose: "hook", bw: 4.4 },
  manDark:     { sex: "m", age: 33, skin: "#9a6646", hair: "#1c1411", kh: 1.04, sw: 44, ww: 30, hw: 29, belly: 0, head: { a: 44, b: 50, nTop: 2.7, nBot: 2.2, egg: -0.02 }, hairStyle: "fade", beard: "stubble", nose: "wide", bw: 4.8 },
  manGlasses:  { sex: "m", age: 41, skin: "#f1cba6", hair: "#1d1b24", kh: 0.97, sw: 40, ww: 30, hw: 28, belly: 3, head: { a: 41, b: 51, nTop: 2.2, nBot: 2.5, egg: 0.02 }, hairStyle: "sidePart", glasses: "square", nose: "button", bw: 4.2 },
  manGrey:     { sex: "m", age: 56, skin: "#e8b496", hair: "#a9a49e", kh: 1.0, sw: 43, ww: 35, hw: 32, belly: 9, head: { a: 45, b: 51, nTop: 2.4, nBot: 1.75, egg: 0.06 }, hairStyle: "greyShort", tache: true, nose: "bulb", bw: 5, wrinkles: 1 },
  manOld:      { sex: "m", age: 71, skin: "#7a4d32", hair: "#ece8e0", kh: 0.95, sw: 41, ww: 33, hw: 30, belly: 5, head: { a: 44, b: 49, nTop: 2.0, nBot: 1.8, egg: 0.08 }, hairStyle: "bald", beard: "white", nose: "bulb", bw: 4.6, wrinkles: 2 },
  womanBlonde: { sex: "f", age: 25, skin: "#f6d0b2", hair: "#e6bf66", kh: 0.96, sw: 34, ww: 22, hw: 29, belly: 0, head: { a: 39, b: 49, nTop: 2.0, nBot: 2.2 }, hairStyle: "ponytail", nose: "button", bw: 3.6 },
  womanCurly:  { sex: "f", age: 44, skin: "#a06848", hair: "#2a1a14", kh: 0.98, sw: 36, ww: 27, hw: 33, belly: 2, head: { a: 41, b: 49, nTop: 2.2, nBot: 2.0 }, hairStyle: "afro", nose: "wide", bw: 3.8, earrings: true },
  womanLong:   { sex: "f", age: 34, skin: "#d9a37c", hair: "#2e1d18", kh: 0.97, sw: 35, ww: 23, hw: 30, belly: 0, head: { a: 40, b: 50, nTop: 2.0, nBot: 2.3 }, hairStyle: "long", nose: "hook", bw: 3.6 },
  womanBun:    { sex: "f", age: 29, skin: "#6c432e", hair: "#151012", kh: 1.0, sw: 35, ww: 23, hw: 30, belly: 0, head: { a: 40, b: 50, nTop: 2.1, nBot: 2.1 }, hairStyle: "bun", nose: "wide", bw: 3.8, earrings: true },
  womanSilver: { sex: "f", age: 66, skin: "#f3c6b0", hair: "#d8dade", kh: 0.93, sw: 36, ww: 30, hw: 33, belly: 4, head: { a: 42, b: 49, nTop: 2.1, nBot: 1.9, egg: 0.04 }, hairStyle: "bob", glasses: "round", nose: "hook", bw: 3.8, wrinkles: 1.5 },
  // ---- video 03: kids + teens (kid: 1 = child build: big round head, short limbs, round cheeks; 0.5 = teen) and era
  // adults. hgt = sole-to-crown in m standing: kh is solved from it (see KID below), body widths are absolute.
  // the young versions of our cast (inkcolor.js colours): 1962 boomer boy, 1984 Gen X girl, 2002 millennial boy, 2017 Gen Z girl
  kidBoomer:   { sex: "m", age: 8, kid: 1, hgt: 1.28, skin: "#f1bfa2", hair: "#b07f4e", sw: 28, ww: 24, hw: 23, belly: 0, head: { a: 46, b: 47, nTop: 2.15, nBot: 2.35, egg: -0.05 }, hairStyle: "crew", nose: "kidBig", bw: 3.4, earK: 1.5, freckles: 1 },
  kidX:        { sex: "f", age: 10, kid: 1, hgt: 1.40, skin: "#e2ad86", hair: "#5e2f2a", sw: 28, ww: 22, hw: 24, belly: 0, head: { a: 45, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "sidePony", scrunchie: "#ff5fa8", nose: "kid", bw: 3.2, latchkey: true },
  kidMill:     { sex: "m", age: 13, kid: 0.8, hgt: 1.57, skin: "#f0c6a0", hair: "#8a5530", sw: 32, ww: 25, hw: 25, belly: 0, head: { a: 44, b: 48, nTop: 2.2, nBot: 2.2, egg: -0.02 }, hairStyle: "spiky", glasses: "round", nose: "kid", bw: 3.8 },
  kidZ:        { sex: "f", age: 13, kid: 0.8, hgt: 1.55, skin: "#c98e68", hair: "#2e1f1c", sw: 30, ww: 22, hw: 26, belly: 0, head: { a: 43, b: 48, nTop: 2.15, nBot: 2.2, egg: -0.02 }, hairStyle: "long", nose: "kid", bw: 3.4, spiral: "#f28fb2" },
  // the other four "Jennifers" (1984, ~10)
  jenPerm:     { sex: "f", age: 10, kid: 1, hgt: 1.38, skin: "#f6d0b2", hair: "#e3bb62", sw: 28, ww: 22, hw: 24, belly: 0, head: { a: 45, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "perm", nose: "kid", bw: 3.0 },
  jenPigtails: { sex: "f", age: 9, kid: 1, hgt: 1.33, skin: "#f3c4a4", hair: "#b4532d", sw: 27, ww: 22, hw: 23, belly: 0, head: { a: 45, b: 46, nTop: 2.15, nBot: 2.35, egg: -0.05 }, hairStyle: "pigtails", ties: "#3fa9e0", nose: "kid", bw: 3.0, freckles: 1 },
  jenPuffs:    { sex: "f", age: 10, kid: 1, hgt: 1.42, skin: "#7a4a30", hair: "#1c1411", sw: 28, ww: 22, hw: 24, belly: 0, head: { a: 45, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "puffs", ties: "#ffd23a", nose: "kidWide", bw: 3.4 },
  jenBangs:    { sex: "f", age: 10, kid: 1, hgt: 1.37, skin: "#ecc59c", hair: "#1a1418", sw: 27, ww: 22, hw: 23, belly: 0, head: { a: 44, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "bangsBob", nose: "kid", bw: 3.2 },
  // 1962 playmates (~8)
  boy62a:      { sex: "m", age: 8, kid: 1, hgt: 1.30, skin: "#eab48a", hair: "#3a2418", sw: 28, ww: 24, hw: 23, belly: 0, head: { a: 45, b: 47, nTop: 2.2, nBot: 2.3, egg: -0.04 }, hairStyle: "sidePart", nose: "kid", bw: 3.6 },
  boy62b:      { sex: "m", age: 9, kid: 1, hgt: 1.33, skin: "#8a5a3c", hair: "#1c1411", sw: 28, ww: 24, hw: 23, belly: 0, head: { a: 46, b: 47, nTop: 2.2, nBot: 2.3, egg: -0.04 }, hairStyle: "fade", nose: "kidWide", bw: 3.8 },
  // the 2002 friend (~13) and the 2017 friend (~13)
  boy02:       { sex: "m", age: 13, kid: 0.8, hgt: 1.58, skin: "#6e452f", hair: "#141012", sw: 32, ww: 26, hw: 25, belly: 0, head: { a: 44, b: 48, nTop: 2.3, nBot: 2.2, egg: -0.02 }, hairStyle: "fade", nose: "kidWide", bw: 4.0 },
  girl17:      { sex: "f", age: 13, kid: 0.8, hgt: 1.56, skin: "#f2cfae", hair: "#c99a5e", sw: 29, ww: 22, hw: 25, belly: 0, head: { a: 43, b: 48, nTop: 2.15, nBot: 2.2, egg: -0.02 }, hairStyle: "bun", nose: "kid", bw: 3.2 },
  // 2017 party teens (~16)
  teenA:       { sex: "m", age: 16, kid: 0.5, hgt: 1.70, skin: "#eab48a", hair: "#4a2e1e", sw: 37, ww: 25, hw: 26, belly: 0, head: { a: 42, b: 49, nTop: 2.3, nBot: 2.0, egg: 0 }, hairStyle: "messy", nose: "button", bw: 4.2 },
  teenB:       { sex: "f", age: 16, kid: 0.5, hgt: 1.63, skin: "#f6d0b2", hair: "#ecd08a", sw: 32, ww: 21, hw: 27, belly: 0, head: { a: 40, b: 48, nTop: 2.1, nBot: 2.2 }, hairStyle: "long", nose: "kid", bw: 3.4 },
  teenC:       { sex: "m", age: 16, kid: 0.5, hgt: 1.72, skin: "#5e3a28", hair: "#141012", sw: 38, ww: 26, hw: 26, belly: 0, head: { a: 42, b: 49, nTop: 2.5, nBot: 2.1, egg: -0.02 }, hairStyle: "fade", nose: "wide", bw: 4.4 },
  teenD:       { sex: "f", age: 16, kid: 0.5, hgt: 1.62, skin: "#b07650", hair: "#2a1a14", sw: 32, ww: 22, hw: 28, belly: 0, head: { a: 40, b: 48, nTop: 2.2, nBot: 2.1 }, hairStyle: "afro", nose: "kidWide", bw: 3.6, earrings: true },
  teenE:       { sex: "m", age: 16, kid: 0.5, hgt: 1.67, skin: "#f1cba6", hair: "#c4783e", sw: 35, ww: 24, hw: 25, belly: 0, head: { a: 41, b: 49, nTop: 2.2, nBot: 2.0, egg: 0.02 }, hairStyle: "spiky", nose: "kid", bw: 3.8, freckles: 1 },
  teenF:       { sex: "f", age: 16, kid: 0.5, hgt: 1.64, skin: "#d9a37c", hair: "#2e1d18", sw: 32, ww: 22, hw: 27, belly: 0, head: { a: 40, b: 48, nTop: 2.1, nBot: 2.2 }, hairStyle: "bun", nose: "kid", bw: 3.4, earrings: true },
  // era adults: 1962 dad (flat-top), 1984 mom (big perm), 2002 mom (flipped hair with chunky highlights)
  dad62:       { sex: "m", age: 38, skin: "#f1cba6", hair: "#4a3020", kh: 1.03, sw: 42, ww: 31, hw: 29, belly: 2, head: { a: 43, b: 50, nTop: 2.6, nBot: 2.1, egg: 0 }, hairStyle: "flattop", nose: "hook", bw: 4.8 },
  mom84:       { sex: "f", age: 36, skin: "#f3d0b4", hair: "#8a4a28", kh: 0.97, sw: 35, ww: 24, hw: 30, belly: 0, head: { a: 40, b: 49, nTop: 2.0, nBot: 2.1 }, hairStyle: "perm", nose: "button", bw: 3.8, earrings: true, lips: "#c2404f" },
  mom02:       { sex: "f", age: 40, skin: "#e8b896", hair: "#6e4a30", hair2: "#e6c27a", kh: 0.97, sw: 35, ww: 24, hw: 30, belly: 0, head: { a: 40, b: 49, nTop: 2.05, nBot: 2.1 }, hairStyle: "flip", nose: "hook", bw: 3.6, earrings: true },
  // ---- video 04 (school bans). Our boomer boy in 1968 (~12, 1.40 m): kidBoomer's face, ears and freckles (seedAs = the
  // same line wobble), only the hair differs: kidBoomerMop = shaggy mop-top (fringe to the brows, over the ear tops),
  // kidBoomerCut = the fresh buzz cut after the barber
  kidBoomerMop: { sex: "m", age: 12, kid: 1, hgt: 1.40, skin: "#f1bfa2", hair: "#b07f4e", sw: 28, ww: 24, hw: 23, belly: 0, head: { a: 46, b: 47, nTop: 2.15, nBot: 2.35, egg: -0.05 }, hairStyle: "mop", nose: "kidBig", bw: 3.4, earK: 1.5, freckles: 1, seedAs: "kidBoomer" },
  kidBoomerCut: { sex: "m", age: 12, kid: 1, hgt: 1.40, skin: "#f1bfa2", hair: "#b07f4e", sw: 28, ww: 24, hw: 23, belly: 0, head: { a: 46, b: 47, nTop: 2.15, nBot: 2.35, egg: -0.05 }, hairStyle: "buzz", nose: "kidBig", bw: 3.4, earK: 1.5, freckles: 1, seedAs: "kidBoomer" },
  // generic school kids (any era by outfit): short / timeless hair
  boyCurly:    { sex: "m", age: 10, kid: 1, hgt: 1.38, skin: "#e8b98f", hair: "#3a2418", sw: 28, ww: 23, hw: 23, belly: 0, head: { a: 45, b: 47, nTop: 2.2, nBot: 2.3, egg: -0.04 }, hairStyle: "curls", nose: "kid", bw: 3.6 },
  boyBuzz:     { sex: "m", age: 11, kid: 1, hgt: 1.43, skin: "#6a4430", hair: "#141012", sw: 29, ww: 24, hw: 24, belly: 0, head: { a: 46, b: 47, nTop: 2.25, nBot: 2.25, egg: -0.03 }, hairStyle: "buzz", nose: "kidWide", bw: 3.8 },
  boyRed:      { sex: "m", age: 12, kid: 0.8, hgt: 1.50, skin: "#f6d0b2", hair: "#c4652e", sw: 31, ww: 25, hw: 25, belly: 2, head: { a: 44, b: 48, nTop: 2.2, nBot: 2.2, egg: -0.02 }, hairStyle: "messy", nose: "kid", bw: 3.6, freckles: 1 },
  boyBlond:    { sex: "m", age: 10, kid: 1, hgt: 1.36, skin: "#f3c9a6", hair: "#e3bd62", sw: 27, ww: 22, hw: 23, belly: 0, head: { a: 45, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "bowl", nose: "kid", bw: 3.0 },
  girlBraids:  { sex: "f", age: 10, kid: 1, hgt: 1.40, skin: "#7a4a30", hair: "#1c1411", sw: 27, ww: 22, hw: 24, belly: 0, head: { a: 45, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "braids", ties: "#ff7a3c", nose: "kidWide", bw: 3.2 },
  girlPony:    { sex: "f", age: 11, kid: 1, hgt: 1.42, skin: "#f3d2b6", hair: "#8a5530", sw: 28, ww: 22, hw: 24, belly: 0, head: { a: 45, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "ponytail", nose: "kid", bw: 3.0 },
  girlShort:   { sex: "f", age: 10, kid: 1, hgt: 1.35, skin: "#eccaa0", hair: "#1a1418", sw: 27, ww: 22, hw: 23, belly: 0, head: { a: 44, b: 47, nTop: 2.15, nBot: 2.3, egg: -0.04 }, hairStyle: "bob", nose: "kid", bw: 3.2 },
  girlCurly:   { sex: "f", age: 12, kid: 0.8, hgt: 1.50, skin: "#c98e68", hair: "#4a2a1a", sw: 29, ww: 22, hw: 26, belly: 0, head: { a: 43, b: 48, nTop: 2.15, nBot: 2.2, egg: -0.02 }, hairStyle: "afro", nose: "kidWide", bw: 3.4 },
  // school adults: 1968 principal (grey crew cut, glasses, stern) + barber (slick side part, moustache); one teacher per era
  principal68: { sex: "m", age: 56, skin: "#efc3a2", hair: "#8e8780", kh: 1.04, sw: 45, ww: 36, hw: 32, belly: 9, head: { a: 45, b: 52, nTop: 2.6, nBot: 1.8, egg: 0.04 }, hairStyle: "crew", glasses: "square", nose: "hook", bw: 5.6, wrinkles: 1.3 },
  barber68:    { sex: "m", age: 47, skin: "#e3b08a", hair: "#241a18", kh: 1.0, sw: 42, ww: 33, hw: 30, belly: 6, head: { a: 44, b: 50, nTop: 2.3, nBot: 1.9, egg: 0.02 }, hairStyle: "sidePart", tache: true, nose: "bulb", bw: 4.8, wrinkles: 0.8 },
  teach68:     { sex: "m", age: 31, skin: "#f2cfae", hair: "#6b4a2e", kh: 1.02, sw: 38, ww: 27, hw: 27, belly: 0, head: { a: 40, b: 52, nTop: 2.2, nBot: 2.4, egg: 0 }, hairStyle: "sidePart", glasses: "square", nose: "button", bw: 4.0 },
  teach85:     { sex: "f", age: 38, skin: "#f0c8a6", hair: "#a8682e", kh: 0.97, sw: 35, ww: 24, hw: 31, belly: 0, head: { a: 40, b: 49, nTop: 2.0, nBot: 2.1 }, hairStyle: "bigHair", nose: "hook", bw: 3.8, earrings: true, lips: "#c2404f" },
  teach99:     { sex: "m", age: 45, skin: "#c48a62", hair: "#2a1e18", kh: 1.0, sw: 43, ww: 34, hw: 31, belly: 7, head: { a: 44, b: 50, nTop: 2.4, nBot: 2.0, egg: 0.03 }, hairStyle: "greyShort", beard: "goatee", nose: "wide", bw: 4.6, wrinkles: 0.6 },
  teach07:     { sex: "f", age: 30, skin: "#f6d6bc", hair: "#7a4a2a", kh: 0.96, sw: 34, ww: 23, hw: 29, belly: 0, head: { a: 39, b: 49, nTop: 2.0, nBot: 2.2 }, hairStyle: "bob", glasses: "square", nose: "button", bw: 3.4 },
  teach17:     { sex: "m", age: 33, skin: "#e9b48e", hair: "#5a3a22", kh: 1.03, sw: 41, ww: 29, hw: 28, belly: 1, head: { a: 42, b: 50, nTop: 2.4, nBot: 2.0, egg: 0 }, hairStyle: "messy", beard: "full", nose: "hook", bw: 4.6 },
  teach26:     { sex: "f", age: 41, skin: "#b98059", hair: "#1e1614", kh: 0.97, sw: 35, ww: 25, hw: 31, belly: 1, head: { a: 40, b: 49, nTop: 2.1, nBot: 2.1 }, hairStyle: "long", glasses: "round", nose: "wide", bw: 3.8, earrings: true },
};
export const EXTRA_IDS = Object.keys(PEOPLE);
EXTRA_IDS.forEach((id, i) => { const P = PEOPLE[id]; P.idx = i; P.id = id; P.head = { ...P.head, a: P.head.a * HEADK, b: P.head.b * HEADK }; });
const NUMBERS = ["15", "4", "31", "9", "2", "19", "5", "12", "3", "40"];
// video 03: the child / teen build. Proportion factors (all default 1 for the adults): legK / spK / armK limb + spine
// lengths, limbW limb thickness, handK / footK hand + shoe size, neckK / neckW neck length + width, tK torso shape
// constants; face (faceFrame): eyeY / eyeX / eyeK eye height, spacing, size, mouthY / mouthK.
const KID = {
  1: { legK: 0.92, spK: 0.86, armK: 0.9, limbW: 1.3, armW: 1.12, armOut: 0.13, handK: 1.3, footK: 1.22, neckK: 0.45, neckW: 0.82, tK: 0.62, face: { eyeY: 0.14, eyeX: 0.41, eyeK: 1.32, mouthY: 0.52, mouthK: 0.78 } },
  0.8: { legK: 0.97, spK: 0.9, armK: 0.95, limbW: 1.14, armW: 1.04, armOut: 0.09, handK: 1.12, footK: 1.1, neckK: 0.7, neckW: 0.85, tK: 0.78, face: { eyeY: 0.12, eyeX: 0.4, eyeK: 1.2, mouthY: 0.54, mouthK: 0.86 } },
  0.5: { legK: 1, spK: 0.97, armK: 1, limbW: 1.0, armOut: 0.04, handK: 1.03, footK: 1.02, neckK: 0.9, neckW: 0.92, tK: 0.92, face: { eyeY: 0.08, eyeX: 0.38, eyeK: 1.08, mouthY: 0.55, mouthK: 0.94 } },
};

// ================================================================ outfits
// top / lower / feet / hat pick the drawing parts; col = colours (overridable via opts.colors)
const OUTFIT_DEF = {
  general: { top: "uniform", sleeves: "long", lower: "trousers", feet: "loafer", hat: "peakCap", hem: 22, bulk: 2,
    col: { top: "#3f5437", pants: "#36472f", stripe: "#1f2a1a", shirt: "#ece6d4", tie: "#25201c", shoe: "#1f1a18", sole: "#120f0e", cap: "#3f5437", visor: "#1e1a18", gold: GOLD } },
  suit: { top: "suit", sleeves: "long", lower: "trousers", feet: "loafer", hem: 22, bulk: 1,
    col: { top: "#2e3549", pants: "#2e3549", shirt: "#f2eee4", tie: "#b33a3a", shoe: "#2b1e17", sole: "#151010" } },
  fan: { top: "jersey", sleeves: "short", lower: "trousers", feet: "sneaker", hem: 12,
    col: { top: "#d63a3a", trim: "#f4efe6", num: "#f4efe6", pants: "#4f6db8", shoe: "#f1ede2", sole: "#d9d0bf" } },
  yoga: { top: "tank", sleeves: "none", lower: "leggings", feet: "bare", hem: 6,
    col: { top: "#7fc8b6", pants: "#3d3550" } },
  pajamas: { top: "pj", sleeves: "long", lower: "pj", feet: "slipper", hem: 14,
    col: { top: "#9ec3ea", pants: "#9ec3ea", pattern: "#f6f1e6", trim: "#5b7fb5", shoe: "#cdb79c", sole: "#a89070" } },
  winter: { top: "puffer", sleeves: "long", lower: "trousers", feet: "boot", hat: "beanie", hem: 24, bulk: 9, mittens: true,
    col: { top: "#d9534f", pants: "#3d4a66", hat: "#2f5d8a", pom: "#f4efe6", scarf: "#e8c25a", shoe: "#6b4429", sole: "#2e221c" } },
  party: { top: "party", sleeves: "short", lower: "trousers", feet: "loafer", hem: 12,
    col: { top: "#e0643c", pattern: "#ffd23a", pants: "#262a36", dress: "#c2408f", shoe: "#1d1a1a", sole: "#111" } },
  dj: { top: "tee", sleeves: "short", lower: "trousers", feet: "sneaker", hat: "ballcap", phones: true, hem: 12,
    col: { top: "#2b2b33", print: "#ff5ad8", pants: "#3c4560", cap: "#e04a3a", phones: "#26262c", shoe: "#f1ede2", sole: "#d9d0bf" } },
  casual: { top: "tee", sleeves: "short", lower: "trousers", feet: "sneaker", hem: 12,
    col: { top: "#5f8fbf", pants: "#4b5f86", shoe: "#f1ede2", sole: "#d9d0bf", print: "#f4efe6" } },
  // ---- video 03 era outfits (variant 0 = the young version of our cast in that era)
  kid62: { top: "stripeTee", sleeves: "short", lower: "rolled", feet: "canvas", hem: 10,
    col: { top: "#f4efe6", stripe: "#d0453b", pants: "#3f5f9a", cuff: "#7f9ccc", shoe: "#c8453b", toe: "#f4efe6", sole: "#e9e2d0" } },
  kid84: { top: "bigTee", sleeves: "short", sleeveLen: 0.48, sleeveW: 2, lower: "shorts", socks: "tube", feet: "sneaker", hem: 20, bulk: 4,
    col: { top: "#f2f0e8", print: "#ff5fa8", print2: "#3fb6d6", pants: "#6f93c6", sock: "#f6f3ea", sockStripe: "#d0453b", sockStripe2: "#2f6fb8", shoe: "#f1ede2", sole: "#d9d0bf" } },
  kid02: { top: "bigTee", sleeves: "short", sleeveLen: 0.52, sleeveW: 3, lower: "cargo", socks: "ankle", feet: "chunky", hem: 22, bulk: 5,
    col: { top: "#c88a3c", print: "#f4efe6", pants: "#7d7a5e", pocket: "#6b684f", sock: "#f6f3ea", shoe: "#4a4f5c", sole: "#e9e2d0", lace: "#c8453b" } },
  kid17: { top: "hoodie", sleeves: "long", lower: "leggings", feet: "sneaker", hem: 22, bulk: 5,
    col: { top: "#b6a3e8", pants: "#26242c", shoe: "#f4f0e6", sole: "#e0d9c8" } },
  teen17party: { top: "bigTee", sleeves: "short", sleeveLen: 0.45, sleeveW: 2, lower: "trousers", feet: "sneaker", hem: 16, bulk: 3,
    col: { top: "#2b2b33", print: "#f4efe6", pants: "#3c4560", shoe: "#f1ede2", sole: "#d9d0bf", flannel: "#b8433a", crop: "#f28fb2", skirt: "#2a2a32" } },
  dad1962: { top: "shortShirt", sleeves: "short", lower: "trousers", feet: "loafer", hem: 6, bulk: 1,
    col: { top: "#f6f3ec", tie: "#2f4f7a", tieStripe: "#c9a24a", pants: "#6d6a63", belt: "#3a2a22", buckle: "#d9b44a", shoe: "#2b1e17", sole: "#151010" } },
  mom1984: { top: "padBlouse", sleeves: "long", lower: "highJeans", feet: "sneaker", hem: 4, bulk: 3, pad: 9,
    col: { top: "#e0457b", pants: "#7fa3d6", belt: "#f2efe6", shoe: "#f4f0e6", sole: "#e0d9c8" } },
  mom2002: { top: "velour", sleeves: "long", lower: "lowJeans", feet: "sneaker", hem: 10, bulk: 3,
    col: { top: "#d98bb6", trim: "#f4efe6", zip: "#d9d0bf", pants: "#5f7fb5", shoe: "#f4f0e6", sole: "#e0d9c8" } },
  // ---- video 04 (school): era kids (variant 0 = our cast kid in that era) and school adults. kid68: boys = knit polo
  // (v0 red / white stripes = our boomer boy) + slacks + canvas shoes, girls = dress with a round collar, knee socks,
  // strap shoes. kid99: ringer tee (some boys an open flannel) + baggy jeans. kid07: open zip hoodie over a tee, flared
  // jeans, wheeled sneakers. kid26: hoodie + joggers. The principal wears "suit" (variant 1 grey / 3 brown).
  kid68: { top: "polo", sleeves: "short", sleeveLen: 0.42, lower: "trousers", feet: "canvas", hem: 8, bulk: 1,
    col: { top: "#f4efe6", stripe: "#d0453b", collar: "#f4efe6", pants: "#34496e", shoe: "#c8453b", toe: "#f4efe6", sole: "#e9e2d0",
      dress: "#7fa3d6", sash: "#2f4f7a", sock: "#f6f3ea", sockStripe: "#f6f3ea", sockStripe2: "#f6f3ea", mary: "#2a2226" } },
  kid99: { top: "bigTee", sleeves: "short", sleeveLen: 0.52, sleeveW: 3, lower: "baggy", feet: "chunky", hem: 22, bulk: 5,
    col: { top: "#c88a3c", print: "#f4efe6", pants: "#6f8fb8", flannel: "#3f6a8a", shoe: "#4a4f5c", sole: "#e9e2d0", lace: "#c8453b" } },
  kid07: { top: "zipHoodie", sleeves: "long", lower: "jeans07", feet: "heelys", hem: 16, bulk: 4,
    col: { top: "#b6a3e8", shirt: "#f4efe6", print: "#f28fb2", zip: "#d9d6e8", pants: "#5f7fb5", shoe: "#f4f0e6", sole: "#e0d9c8", wheel: "#3a3a44" } },
  kid26: { top: "hoodie", sleeves: "long", lower: "joggers", feet: "chunky", hem: 20, bulk: 5,
    col: { top: "#8fa88a", pants: "#3a3d46", shoe: "#f4f0e6", sole: "#e0d9c8" } },
  teacher1968: { top: "tieShirt", sleeves: "short", lower: "trousers", feet: "loafer", hem: 6, bulk: 1,
    col: { top: "#f6f3ec", tie: "#26303f", clip: GOLD, pen: "#2f4f7a", pants: "#5c5a55", belt: "#2a1e18", buckle: "#c9c2b0", shoe: "#2b1e17", sole: "#151010" } },
  barber1968: { top: "barberTunic", sleeves: "short", sleeveLen: 0.42, lower: "trousers", feet: "loafer", hem: 18, bulk: 2,
    col: { top: "#f4f6f4", trim: "#c9d4dc", comb: "#2f2f36", pants: "#2e2f36", shoe: "#1f1a18", sole: "#111111" } },
  teacher1985: { top: "blazer", sleeves: "long", lower: "trousers", feet: "heel", hem: 14, bulk: 3, pad: 10,
    col: { top: "#2f8fa8", shirt: "#f6f1e6", bow: "#f6f1e6", btn: GOLD, pants: "#2c2c34", shoe: "#1f1a1d", sole: "#111111" } },
  teacher1999: { top: "sweaterVest", sleeves: "long", lower: "trousers", feet: "loafer", hem: 8, bulk: 2,
    col: { top: "#bcd3ea", vest: "#7a2f3a", vest2: "#b5707a", tie: "#2f3f5a", pants: "#c6b089", shoe: "#5a3a22", sole: "#2a1c14" } },
  teacher2007: { top: "cardigan", sleeves: "long", lower: "trousers", feet: "loafer", hem: 14, bulk: 3, lanyard: true,
    col: { top: "#6f2f4f", shirt: "#e9e2d0", pants: "#2c2f3a", shoe: "#2a2226", sole: "#111111", lanyard: "#2f6fb8", badge: "#f4efe6" } },
  teacher2017: { top: "polo", sleeves: "short", sleeveLen: 0.4, lower: "trousers", feet: "sneaker", hem: 10, bulk: 2, lanyard: true,
    col: { top: "#2f5d7a", collar: "#2f5d7a", pants: "#b9a47e", shoe: "#4a4f5c", sole: "#e0d9c8", lanyard: "#d0453b", badge: "#f4efe6", cup: "#f4f4f0" } },
  teacher2026: { top: "cardigan", sleeves: "long", lower: "trousers", feet: "sneaker", hem: 14, bulk: 3, lanyard: true,
    col: { top: "#c9b79a", shirt: "#3a4a5a", pants: "#3d4a66", shoe: "#f4f0e6", sole: "#e0d9c8", lanyard: "#2fa88a", badge: "#f4efe6" } },
};
export const OUTFITS = Object.keys(OUTFIT_DEF);
const VARIANTS = {
  general: [{}, { top: "#46593b", cap: "#46593b", pants: "#3c4d33" }, { top: "#37492f", cap: "#37492f", pants: "#30402a" }],
  suit: [{}, { top: "#3b3d44", pants: "#3b3d44", tie: "#2f5d8a" }, { top: "#1f2330", pants: "#1f2330", tie: "#d9b44a" }, { top: "#6b5a48", pants: "#6b5a48", tie: "#7a2f3a" }],
  fan: [{}, { top: "#2f5fb3", trim: "#ffd23a", num: "#ffd23a" }, { top: "#2e8b57", trim: "#f4efe6", num: "#f4efe6" }, { top: "#f4efe6", trim: "#d63a3a", num: "#d63a3a" }],
  yoga: [{}, { top: "#f28fb2", pants: "#2f3444" }, { top: "#f4efe6", pants: "#5a6fae" }, { top: "#b6a3e8", pants: "#3d3550" }],
  pajamas: [{}, { top: "#f2b6c6", pants: "#f2b6c6", trim: "#c25f7f" }, { top: "#a8d5a2", pants: "#a8d5a2", trim: "#4f8a4a" }, { top: "#e8d7a8", pants: "#e8d7a8", trim: "#9a7a3a" }],
  winter: [{}, { top: "#2f5d8a", hat: "#d9534f", scarf: "#f4efe6" }, { top: "#e8c25a", hat: "#3a3a44", scarf: "#d9534f" }, { top: "#3a3a44", hat: "#e8c25a", scarf: "#5fa8d3" }],
  party: [{}, { top: "#5fa8d3", pattern: "#f4efe6", dress: "#e8c25a" }, { top: "#7a4fd6", pattern: "#ffd23a", dress: "#d9534f" }, { top: "#2fb5a5", pattern: "#f4efe6", dress: "#2f2f3a" }],
  dj: [{}, { top: "#f4efe6", print: "#3a46ff", cap: "#2a2a30" }, { top: "#d9534f", print: "#ffd23a", cap: "#26262c" }],
  casual: [{}, { top: "#c88a3c" }, { top: "#7f9f5a" }, { top: "#e5e0d4", print: "#d9534f" }, { top: "#b04a5a" }],
  // video 03
  kid62: [{}, { top: "#f2e9c8", stripe: "#2f6fb8", pants: "#4a6aa5" }, { top: "#e9f0e2", stripe: "#3f8a4a", pants: "#6b5a44", cuff: "#8a7860", shoe: "#2f5f9a" },
    { top: "#f6e7a8", stripe: "#c8792a", pants: "#3a5590", shoe: "#3a3a40" }, { top: "#e8eef6", stripe: "#7a3a8a", pants: "#4a6aa5", shoe: "#d0453b" }],
  kid84: [{}, { top: "#ffd23a", print: "#2f6fb8", print2: "#ff5fa8", pants: "#5d83bd", sockStripe: "#2f9a5a", sockStripe2: "#ffd23a" },
    { top: "#3fb6d6", print: "#f4efe6", print2: "#ffd23a", pants: "#7a9ccc", sockStripe: "#ff5fa8", sockStripe2: "#7a4fd6", shoe: "#ff7fb0" },
    { top: "#ff7fb0", print: "#f4efe6", print2: "#3fb6d6", pants: "#4f6fa8", sockStripe: "#2f6fb8", sockStripe2: "#d0453b" },
    { top: "#9f7ae0", print: "#ffd23a", print2: "#2fd0a0", pants: "#6f93c6", sockStripe: "#ffd23a", sockStripe2: "#2f6fb8", shoe: "#3a3a40" }],
  kid02: [{}, { top: "#3c6fb8", print: "#ffd23a", pants: "#4a4d56", pocket: "#3c3f47", shoe: "#2c2c32" }, { top: "#d8d8d2", print: "#d0453b", pants: "#6b7b8c", pocket: "#5a6878" },
    { top: "#b8433a", print: "#f4efe6", pants: "#2f3f5a", pocket: "#283550", shoe: "#e9e2d0", lace: "#2f3f5a" }],
  kid17: [{}, { top: "#f2a7c4", pants: "#3a3a44" }, { top: "#a8d5c2", pants: "#2c2f3a", shoe: "#26262c", sole: "#f4f0e6" }, { top: "#f4efe6", pants: "#6f88b8" }, { top: "#3a3a44", pants: "#26242c" }],
  teen17party: [{}, { top: "#f4efe6", print: "#d0453b", pants: "#2f3f5a", flannel: "#3f6a4a", crop: "#ffd23a", skirt: "#5f7fb5" },
    { top: "#7a2f3a", print: "#f4efe6", pants: "#5f7fb5", flannel: "#2f4f7a", crop: "#f4efe6", skirt: "#2b2b33" },
    { top: "#3a6fb5", print: "#ffd23a", pants: "#2b2b33", flannel: "#b8433a", crop: "#b6a3e8", skirt: "#7a2f3a" },
    { top: "#e8c25a", print: "#2b2b33", pants: "#4a4d56", flannel: "#26262c", crop: "#2fb5a5", skirt: "#26262c" }],
  dad1962: [{}, { top: "#e9eef6", tie: "#7a2f3a", tieStripe: "#e9e2d0", pants: "#4a4e58" }, { top: "#f6efdc", tie: "#3a5a3a", tieStripe: "#d9b44a", pants: "#7a6a52" }],
  mom1984: [{}, { top: "#2fb5a5", belt: "#ffd23a" }, { top: "#7a4fd6", belt: "#f2efe6", pants: "#5d83bd" }, { top: "#ffd23a", belt: "#e0457b" }],
  mom2002: [{}, { top: "#8fb6e0", trim: "#f4efe6" }, { top: "#3a3a44", trim: "#f28fb2", pants: "#7fa3d6" }, { top: "#b8a0d8", trim: "#f4efe6" }],
  // video 04 (kid68: `dress` / `sash` = the girls' dress)
  kid68: [{}, { top: "#cfe0ef", stripe: "#cfe0ef", collar: "#f4efe6", pants: "#5a5650", shoe: "#2f3f5a", dress: "#e8a0b4", sash: "#a8405a" },
    { top: "#f2e3b0", stripe: "#2f6fb8", collar: "#f2e3b0", pants: "#4a4e58", shoe: "#3a3a40", dress: "#f2d36b", sash: "#b8772a" },
    { top: "#e8eee2", stripe: "#e8eee2", collar: "#3f8a4a", pants: "#6b5a44", shoe: "#2f5f9a", dress: "#9fc9a8", sash: "#3f7a4a" },
    { top: "#a8c4a0", stripe: "#a8c4a0", collar: "#f4efe6", pants: "#34496e", shoe: "#c8453b", dress: "#c9b6e4", sash: "#6a4a9a" }],
  kid99: [{}, { top: "#2f3f6a", print: "#f4efe6", pants: "#4a5a78", flannel: "#7a2f3a" }, { top: "#3f7a4a", print: "#f2e9c8", pants: "#c6b089", flannel: "#2f3f5a", shoe: "#2c2c32" },
    { top: "#d8d8d2", print: "#c8453b", pants: "#2f3f5a", flannel: "#b8433a" }, { top: "#b8433a", print: "#2b2b33", pants: "#6b7b8c", flannel: "#3a3a44", shoe: "#e9e2d0", lace: "#2f3f5a" }],
  kid07: [{}, { top: "#ff7fb0", shirt: "#2b2b33", print: "#ffd23a", zip: "#f4d0e0", pants: "#3a4a66" }, { top: "#3a3a44", shirt: "#e8c25a", print: "#2f6fb8", zip: "#8a8a96", pants: "#5f7fb5" },
    { top: "#5fa8d3", shirt: "#f4efe6", print: "#d0453b", zip: "#d0e4f0", pants: "#2f3f5a", shoe: "#2b2b33" }, { top: "#e0643c", shirt: "#f4efe6", print: "#2f9a5a", zip: "#f4d6c8", pants: "#6f88b8" }],
  kid26: [{}, { top: "#2b2b33", pants: "#5a5e66" }, { top: "#e6dccb", pants: "#3d4a66" }, { top: "#b6a3e8", pants: "#2c2f3a" }, { top: "#5f7fb5", pants: "#26262c" }, { top: "#d9534f", pants: "#2b2b33", shoe: "#2b2b33", sole: "#f4f0e6" }],
  teacher1968: [{}, { top: "#e9eef6", tie: "#7a2f3a", pants: "#4a4e58" }, { top: "#f6efdc", tie: "#3a5a3a", pants: "#7a6a52" }],
  barber1968: [{}, { top: "#eaf2f6", trim: "#9fb4cc" }],
  teacher1985: [{}, { top: "#a84a7a", btn: "#f4efe6" }, { top: "#d9b44a", pants: "#3a3a44", btn: "#2c2c34" }],
  teacher1999: [{}, { top: "#f4efe6", vest: "#2f4f3a", vest2: "#7a9a6a", tie: "#7a2f3a", pants: "#7a7466" }, { top: "#e9d9c0", vest: "#3a4a6a", vest2: "#8a9ac0", tie: "#c9a24a" }],
  teacher2007: [{}, { top: "#2f4f6a", shirt: "#f2d6dc", lanyard: "#d0453b" }, { top: "#8a8a5a", shirt: "#f4efe6", lanyard: "#3a3a44" }],
  teacher2017: [{}, { top: "#7a2f3a", collar: "#7a2f3a", lanyard: "#2f6fb8" }, { top: "#4a6a4a", collar: "#4a6a4a", pants: "#4a4e58", lanyard: "#ffd23a" }],
  teacher2026: [{}, { top: "#5a6a8a", shirt: "#f4efe6", lanyard: "#e0643c" }, { top: "#3a3a44", shirt: "#c9d8e8", pants: "#6f88b8", lanyard: "#b6a3e8" }],
};
/** colour variants per outfit (count) and the overrides of variant v (pass as opts.colors) */
export const OUTFIT_VARIANTS = Object.fromEntries(Object.entries(VARIANTS).map(([k, v]) => [k, v.length]));
export const variantColors = (outfit, v) => { const L = VARIANTS[outfit] || [{}]; return { ...L[(((v | 0) % L.length) + L.length) % L.length] }; };

/** resolved outfit for a person: kinds + colours (party: shirt for men, dress for women; casual: hoodie on some) */
function outfitFor(P, outfit, colors) {
  const O = OUTFIT_DEF[outfit] || OUTFIT_DEF.casual, col = { ...O.col, ...(colors || {}) };
  const R = { ...O, name: outfit, col };
  if (outfit === "party") {
    if (P.sex === "f") { R.top = "dress"; R.sleeves = "none"; R.lower = "legs"; R.feet = "heel"; R.col.shoe = colors?.shoe || mix(col.dress, INK, 0.35); }
    else R.top = "shirt";
  }
  if (outfit === "casual" && P.idx % 3 === 1) { R.top = "hoodie"; R.sleeves = "long"; R.hem = 16; R.bulk = 3; }
  if (outfit === "teen17party") { // boys: big tee or an open flannel over it; girls: crop top + high jeans or a skirt
    if (P.sex === "f") { R.top = "crop"; R.sleeves = "short"; R.sleeveLen = 0.3; R.sleeveW = 1; R.hem = 0; R.bulk = 0; if ((P.idx >> 1) % 2) { R.lower = "skirt"; R.feet = "sneaker"; } else R.lower = "highJeans"; }
    else if ((P.idx >> 1) % 2) { R.top = "flannel"; R.sleeves = "long"; R.hem = 18; R.bulk = 4; }
  }
  if ((outfit === "kid84" || outfit === "kid02") && !P.kid) R.hem = 14; // an adult in the era clothes: not oversized
  // video 04: 1968 girls wear a dress (knee socks, strap shoes); some 1999 boys an open flannel; adults not oversized
  if (outfit === "kid68" && P.sex === "f") { R.top = "dress68"; R.lower = "legs"; R.socks = "tube"; R.feet = "maryJane"; R.sleeveLen = 0.3; R.sleeveW = 3; R.col = { ...R.col, top: R.col.dress, shoe: R.col.mary }; }
  if (outfit === "kid99" && P.sex === "m" && P.id !== "kidMill" && P.idx % 3 === 2) { R.top = "flannel"; R.sleeves = "long"; R.hem = 18; R.bulk = 4; }
  if ((outfit === "kid99" || outfit === "kid07" || outfit === "kid26") && !P.kid) R.hem = 12;
  return R;
}

// ================================================================ poses (a small 2D rig)
// Angles are canvas angles (0 = screen-right, D = down, U = up). L / R = the limb on the screen-left / screen-right.
// arm: u upper-arm angle, f forearm angle, hand kind (relax fist grip open wave), side = thumb side, ha = hand angle,
//      k arm length factor, fk forearm factor, back = drawn behind the body.  leg: t thigh, s shin, dir toe direction,
//      tip heel lift, rot free foot rotation, air = not touching the ground, back = drawn first.
// pose: spine tilt (+ = top to screen-right), turn (-1..1 body/head toward screen-left/right), shrug, head {tilt, dy,
//      turn, rot}, look (pupils), px (pelvis x shift), hipK / shK (profile: joints closer), seat (pelvis on the ground),
//      groundHands, lit (face lit by a screen), eyesDown / eyesUp, armsOver (front arms over the head), prop.
const LEN = { neck: 15, spine: 90, ua: 54, fa: 50, th: 74, sh: 70, foot: 11 };
const A = (u, f, hand = "relax", o = {}) => ({ u, f, hand, ...o });
const G = (t, s, o = {}) => ({ t, s, dir: 1, ...o });
const LEGS = { legL: G(D + 0.05, D + 0.01, { dir: -1 }), legR: G(D - 0.06, D - 0.02) };
const HANG_L = A(D + 0.16, D + 0.05, "relax", { side: -1 }), HANG_R = A(D - 0.14, D - 0.04, "relax", { side: 1 });
const SIT4 = { legL: G(D + 0.46, D - 0.05, { dir: -1, tk: 0.42 }), legR: G(D - 0.46, D + 0.05, { tk: 0.42 }) }; // video 04: on a chair, front view
const POSE_DEF = {
  stand: { spine: 0.02, head: { tilt: 0.02 }, armL: HANG_L, armR: HANG_R, ...LEGS },
  raiseHand: { frames: [
    { spine: -0.03, shrug: 3, head: { tilt: -0.05 }, armL: A(D + 0.12, D + 0.04, "relax", { side: -1 }), armR: A(-0.62, U - 0.1, "wave", { side: -1, ha: U - 0.05 }), ...LEGS },
    { spine: 0.01, shrug: 2, head: { tilt: 0.07 }, armL: A(D + 0.12, D + 0.04, "relax", { side: -1 }), armR: A(D - 0.55, -0.75, "open", { side: -1, ha: -1.1 }), ...LEGS },
  ] },
  glanceL: { spine: 0, shrug: 4, look: -1, head: { tilt: 0.05 }, armL: A(D + 0.07, D + 0.02, "relax", { side: -1 }), armR: A(D - 0.06, D - 0.02, "relax", { side: 1 }), legL: G(D + 0.03, D, { dir: -1 }), legR: G(D - 0.03, D - 0.01) },
  glanceR: { spine: 0, shrug: 4, look: 1, head: { tilt: -0.05 }, armL: A(D + 0.07, D + 0.02, "relax", { side: -1 }), armR: A(D - 0.06, D - 0.02, "relax", { side: 1 }), legL: G(D + 0.03, D, { dir: -1 }), legR: G(D - 0.03, D - 0.01) },
  handOnHeart: { spine: -0.02, head: { tilt: -0.05 }, armL: A(D - 0.24, -0.42, "open", { side: 1, ha: -0.95, fk: 0.95 }), armR: HANG_R, ...LEGS },
  holdIcedCoffee: { spine: 0.01, head: { tilt: 0.02 }, armL: HANG_L, armR: A(D - 0.16, PI - 0.3, "grip", { side: 1, ha: PI + 0.1, fk: 0.5 }), prop: "icedCoffee", ...LEGS },
  phoneUp: { spine: -0.04, head: { tilt: -0.1 }, eyesUp: true, lit: true, armsOver: true, armL: HANG_L, armR: A(-1.28, -1.8, "grip", { side: -1, ha: U - 0.1, k: 1.12 }), prop: "phone", ...LEGS },
  // video 02 (Gen Z party): phoneUp seen FROM BEHIND (drawBack: back of the head, no face; the lit screen faces the viewer)
  phoneUpBack: { back: true, spine: -0.04, head: { tilt: -0.1 }, armsOver: true, armL: HANG_L, armR: A(-1.28, -1.8, "grip", { side: -1, ha: U - 0.1, k: 1.12 }), prop: "phoneScreen", ...LEGS },
  // video 02 (generals): a timid HALF-raised hand close to the body ("um ... ?"): frame 0 = on its way (hand at the
  // chest), frame 1 = up beside the face (elbow low, forearm up, open palm). armsOver: the hand is drawn over the head.
  raiseHalf: { armsOver: true, frames: [
    { spine: -0.01, shrug: 2, head: { tilt: 0.04 }, armL: A(D + 0.12, D + 0.04, "relax", { side: -1 }), armR: A(D - 0.2, -0.5, "open", { side: -1, ha: -0.75 }), ...LEGS },
    { spine: -0.03, shrug: 5, head: { tilt: 0.09 }, armL: A(D + 0.12, D + 0.04, "relax", { side: -1 }), armR: A(D - 0.8, U - 0.05, "open", { side: -1, ha: U - 0.12 }), ...LEGS },
  ] },
  holdTablet: { spine: 0.03, head: { tilt: 0.17, dy: 3 }, eyesDown: true, lit: true,
    armL: A(D + 0.1, 0.5, "grip", { side: 1, fk: 0.42, ha: -0.4 }), armR: A(D - 0.1, PI - 0.5, "grip", { side: -1, fk: 0.42, ha: PI + 0.4 }), prop: "tablet", ...LEGS },
  djDecks: { prop: "decks", frames: [
    { spine: 0.02, head: { tilt: -0.03 }, armL: A(D + 0.24, D - 0.3, "relax", { side: -1, fk: 0.78, ha: D - 0.2 }), armR: A(D - 0.24, D + 0.3, "relax", { side: 1, fk: 0.78, ha: D + 0.2 }), ...LEGS },
    { spine: 0.05, shrug: -3, head: { tilt: 0.12, dy: 7 }, armL: A(D + 0.3, D - 0.42, "relax", { side: -1, fk: 0.72, ha: D - 0.3 }), armR: A(D - 0.12, D + 0.55, "relax", { side: 1, fk: 0.66, ha: D + 0.5 }), legL: G(D + 0.09, D - 0.02, { dir: -1 }), legR: G(D - 0.02, D - 0.08) },
  ] },
  moonwalk: { turn: -0.72, hipK: 0.3, shK: 0.35, legOrder: ["L", "R"], frames: [
    { spine: -0.09, head: { tilt: 0.03 }, armL: A(D - 0.35, D - 0.05, "relax", { side: 1, back: true }), armR: A(D + 0.25, D + 0.8, "fist", { side: 1 }),
      legL: G(D + 0.1, D + 0.05, { dir: -1 }), legR: G(D + 0.24, D - 0.45, { dir: -1, tip: 0.85 }) },
    { spine: -0.07, head: { tilt: 0.05 }, armL: A(D - 0.12, D + 0.1, "relax", { side: 1, back: true }), armR: A(D + 0.06, D + 0.5, "fist", { side: 1 }),
      legL: G(D - 0.04, D - 0.02, { dir: -1 }), legR: G(D + 0.14, D - 0.24, { dir: -1, tip: 0.45 }) },
    { spine: -0.09, head: { tilt: 0.03 }, armL: A(D + 0.25, D + 0.8, "fist", { side: 1, back: true }), armR: A(D - 0.35, D - 0.05, "relax", { side: 1 }),
      legL: G(D + 0.24, D - 0.45, { dir: -1, tip: 0.85 }), legR: G(D + 0.1, D + 0.05, { dir: -1 }) },
    { spine: -0.07, head: { tilt: 0.05 }, armL: A(D + 0.06, D + 0.5, "fist", { side: 1, back: true }), armR: A(D - 0.12, D + 0.1, "relax", { side: 1 }),
      legL: G(D + 0.14, D - 0.24, { dir: -1, tip: 0.45 }), legR: G(D - 0.04, D - 0.02, { dir: -1 }) },
  ] },
  yogaTree: { spine: 0, head: { tilt: 0 }, legOrder: ["L", "R"],
    armL: A(D + 0.6, -0.2, "open", { side: -1, ha: U + 0.05, fk: 0.9 }), armR: A(D - 0.6, PI + 0.2, "open", { side: 1, ha: U - 0.05, fk: 0.9 }),
    legL: G(D + 0.02, D, { dir: -1 }), legR: G(0.72, PI - 0.22, { dir: 1, air: true, rot: 1.2, foot: "bare" }) },
  yogaWarrior: { spine: 0, turn: -0.12, head: { tilt: 0, turn: -0.55 }, look: -1, k: 0.78,
    armL: A(PI + 0.03, PI, "open", { side: 1, k: 0.8, ha: PI }), armR: A(-0.03, 0, "open", { side: -1, k: 0.8, ha: 0 }),
    legL: G(2.35, D + 0.06, { dir: -1 }), legR: G(1.03, 1.03, { dir: 1, rot: -0.08 }) },
  yogaDog: { spine: -2.32, turn: -0.75, hipK: 0.3, shK: 0.35, px: 38, groundHands: true, head: { rot: -1.0, turn: -0.6 }, legOrder: ["L", "R"],
    armL: A(2.22, 2.22, "open", { side: 1, back: true, ha: PI - 0.1 }), armR: A(2.12, 2.12, "open", { side: 1, ha: PI - 0.05 }),
    legL: G(1.2, 1.2, { dir: 1, back: true, tip: 0.35 }), legR: G(1.26, 1.26, { dir: 1, tip: 0.3 }) },
  sitRelax: { spine: -0.5, turn: 0.45, seat: true, px: -28, head: { tilt: 0.3, turn: 0.4 }, legOrder: ["L", "R"],
    armL: A(D + 0.42, D + 0.2, "open", { side: -1, back: true, ha: PI - 0.2 }), armR: A(D - 0.25, -0.1, "relax", { side: 1, fk: 0.9, ha: 0.2 }),
    legL: G(-0.22, 0.42, { dir: 1, rot: -1.15 }), legR: G(-0.12, 0.3, { dir: 1, rot: -1.25 }) },
  // video 02 (Gen X stadium): sitting on a stadium bench seen from the FRONT, feet on the floor (the soles are the contact,
  // the pelvis is ~0.45 m up): thighs toward the viewer (foreshortened, leg option tk = thigh length factor), knees apart,
  // hands resting on the knees. frame 1 = getting up (half-way, pushing off the thighs); then "stand".
  sitSeat: { legOrder: ["L", "R"], frames: [
    { spine: 0, shrug: 3, head: { tilt: 0.04 },
      armL: A(D + 0.35, D - 0.1, "relax", { side: -1, fk: 1.06, ha: D - 0.1 }), armR: A(D - 0.35, D + 0.1, "relax", { side: 1, fk: 1.06, ha: D + 0.1 }),
      legL: G(D + 1.05, D - 0.25, { dir: -1, tk: 0.4 }), legR: G(D - 1.05, D + 0.25, { tk: 0.4 }) },
    { spine: 0, shrug: -1, head: { tilt: -0.02, dy: 4 },
      armL: A(D + 0.3, D - 0.3, "relax", { side: -1, fk: 0.95, ha: D - 0.2 }), armR: A(D - 0.3, D + 0.3, "relax", { side: 1, fk: 0.95, ha: D + 0.2 }),
      legL: G(D + 0.42, D - 0.12, { dir: -1, tk: 0.66 }), legR: G(D - 0.42, D + 0.12, { tk: 0.66 }) },
  ] },
  // video 02 (millennial act, "iced coffee, even in January"): a HUGE iced coffee held in both hands (prop bigCoffee,
  // cupZ = cup size). frame 0 = sipping (cup: "mouth" puts the straw tip on the mouth), frame 1 = lowered (cup centre
  // at [dx, dy] from the pelvis). Arms with `ik` reach a point on the cup ([dx, dy] in cup units from its centre).
  sipIcedCoffee: { prop: "bigCoffee", cupZ: 2.0, armsOver: true, frames: [
    { spine: 0.0, shrug: 4, head: { tilt: 0.07 }, cup: "mouth",
      armL: A(D + 0.3, 0, "grip", { side: 1, ha: -0.25, ik: [-15, 8] }), armR: A(D - 0.3, PI, "grip", { side: -1, ha: PI + 0.25, ik: [15, 10] }), ...LEGS },
    { spine: 0.01, shrug: 5, head: { tilt: -0.04 }, cup: [22, -30],
      armL: A(D + 0.3, 0, "grip", { side: 1, ha: -0.2, ik: [-15, 10] }), armR: A(D - 0.3, PI, "grip", { side: -1, ha: PI + 0.2, ik: [15, 6] }), ...LEGS },
  ] },
  // ================================================================ video 03 poses
  // v3 poses go through rig3: an arm / leg `at` = IK target (mouth, ear, hip, knee, ball, pad, pillow, counter, grip,
  // pedal, ground), `off` = offset (head units for mouth / ear, ball radii, pad half-widths, units for the rest),
  // `tip` = the target sits `tip` hand-sizes from the wrist along the hand angle `ha`, `elb` = preferred elbow / knee
  // direction. `lift` raises the whole figure (jumps). Props are drawn in layers (props3). Facing: runners / riders /
  // skaters go to screen-right (mirror the card to go left).
  run: { v3: true, turn: 0.3, legOrder: ["R", "L"], look: 0.5, frames: [
    { spine: 0.15, head: { tilt: -0.13, turn: 0.2 },
      armL: A(D + 0.75, D - 0.55, "fist", { side: 1, ha: D - 0.4 }), armR: A(D - 0.6, -0.5, "fist", { side: 1, back: true, ha: -0.6 }),
      legL: G(D - 0.62, D - 0.18), legR: G(D + 0.45, D + 1.3, { back: true, air: true, rot: 0.95 }) },
    { spine: 0.1, head: { tilt: -0.08, turn: 0.2 },
      armL: A(D + 0.25, D - 1.15, "fist", { side: 1, ha: -0.4 }), armR: A(D - 0.1, D - 1.4, "fist", { side: 1, back: true, ha: -0.5 }),
      legL: G(D + 0.03, D + 0.07), legR: G(D - 1.12, D + 0.12, { back: true, air: true, rot: 0.35 }) },
    { spine: 0.15, head: { tilt: -0.13, turn: 0.2 },
      armL: A(D - 0.6, -0.5, "fist", { side: 1, ha: -0.6 }), armR: A(D + 0.75, D - 0.55, "fist", { side: 1, back: true, ha: D - 0.4 }),
      legL: G(D + 0.45, D + 1.3, { air: true, rot: 0.95 }), legR: G(D - 0.62, D - 0.18, { back: true }) },
    { spine: 0.1, head: { tilt: -0.08, turn: 0.2 },
      armL: A(D - 0.1, D - 1.4, "fist", { side: 1, ha: -0.5 }), armR: A(D + 0.25, D - 1.15, "fist", { side: 1, back: true, ha: -0.4 }),
      legL: G(D - 1.12, D + 0.12, { air: true, rot: 0.35 }), legR: G(D + 0.03, D + 0.07, { back: true }) },
  ] },
  // two fingers in the mouth (frame 0 = inhale, 1 = blow; pair it with expr "puff"), the other fist on the hip
  whistle: { v3: true, armsOver: true, frames: [
    { spine: -0.04, shrug: 7, head: { tilt: -0.06 },
      armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }), armR: A(D - 0.3, U, "two", { side: -1, at: "mouth", off: [0.02, 0.06], ha: U - 0.32, tip: 1.2, hs: 1.3, elb: [1, 0.6] }), ...LEGS },
    { spine: 0.03, shrug: 2, head: { tilt: 0.07, dy: 1 },
      armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }), armR: A(D - 0.3, U, "two", { side: -1, at: "mouth", off: [0.02, 0.06], ha: U - 0.32, tip: 1.2, hs: 1.3, elb: [1, 0.6] }),
      legL: G(D + 0.07, D + 0.01, { dir: -1 }), legR: G(D - 0.08, D - 0.03) },
  ] },
  // hands cupped at the mouth (pair with expr "yell"); frame 1 = leaning into the shout
  yellCupped: { v3: true, armsOver: true, frames: [
    { spine: -0.03, shrug: 5, head: { tilt: -0.1 },
      armL: A(D + 0.3, -0.9, "cup", { side: 1, at: "mouth", off: [-0.6, 0.12], ha: U + 0.5, tip: 0.5, k: 0.72, elb: [-0.6, 1] }),
      armR: A(D - 0.3, PI + 0.9, "cup", { side: -1, at: "mouth", off: [0.6, 0.12], ha: U - 0.5, tip: 0.5, k: 0.72, elb: [0.6, 1] }), ...LEGS },
    { spine: 0.05, shrug: 8, head: { tilt: -0.03, dy: 2 },
      armL: A(D + 0.3, -0.9, "cup", { side: 1, at: "mouth", off: [-0.6, 0.12], ha: U + 0.5, tip: 0.5, k: 0.72, elb: [-0.6, 1] }),
      armR: A(D - 0.3, PI + 0.9, "cup", { side: -1, at: "mouth", off: [0.6, 0.12], ha: U - 0.5, tip: 0.5, k: 0.72, elb: [0.6, 1] }),
      legL: G(D + 0.03, D - 0.05, { dir: -1 }), legR: G(D - 0.1, D - 0.02) },
  ] },
  // a playground ball held over the head about to throw / dropped (falling in front, hands open)
  holdBall: { v3: true, ball: "over", spine: -0.03, shrug: 4, head: { tilt: -0.04 },
    armL: A(U - 0.6, U - 0.1, "open", { side: 1, at: "ball", off: [-0.95, 0.1], ha: U + 0.35, tip: 0.5, stretch: true, elb: [-1, 0.2] }),
    armR: A(U + 0.6, U + 0.1, "open", { side: -1, at: "ball", off: [0.95, 0.1], ha: U - 0.35, tip: 0.5, stretch: true, elb: [1, 0.2] }), ...LEGS },
  dropBall: { v3: true, armsOver: true, ball: "drop", spine: -0.02, shrug: 7, head: { tilt: -0.03 },
    armL: A(U - 0.95, U - 0.38, "open", { side: 1, ha: U - 0.55 }), armR: A(U + 0.95, U + 0.38, "open", { side: -1, ha: U + 0.55 }),
    legL: G(D + 0.07, D + 0.0, { dir: -1 }), legR: G(D - 0.07, D - 0.0) },
  // sitting on a roof edge, knees up, a popsicle at the chin (contact = the seat)
  sitRoof: { v3: true, seat: true, armsOver: true, turn: 0.45, px: -34, legOrder: ["R", "L"], prop: "popsicle", spine: -0.3, shrug: 4, head: { tilt: 0.26, turn: 0.24 },
    armL: A(D - 0.3, U, "grip", { side: -1, at: "mouth", off: [0.42, 0.62], ha: U + 0.62, tip: 0.15, elb: [0.5, 1] }),
    armR: A(D - 0.5, 0.1, "relax", { side: 1, back: true, at: "knee", off: [6, -2], ha: 0.7, tip: 0.45, elb: [0.2, 1] }),
    legR: G(-0.22, D + 0.95, { back: true }), legL: G(-0.42, D + 0.82, { over: true }) },
  // cross-legged on the floor with a corded game controller, button-mashing (2 frames); ...Bag = sunk in a beanbag
  sitGamepad: { v3: true, seat: true, prop: "gamepad", legOrder: ["L", "R"], frames: [
    { spine: 0.03, shrug: 4, head: { tilt: 0.06, dy: 1 }, pad: [0, 0, -0.03],
      armL: A(D + 0.4, -0.4, "grip", { side: 1, at: "pad", off: [-0.95, 0.15], ha: -0.55, tip: 0.5 }), armR: A(D - 0.4, PI + 0.4, "grip", { side: -1, at: "pad", off: [0.95, 0.15], ha: PI + 0.55, tip: 0.5 }),
      legL: G(PI - 0.42, 0.1, { dir: 1, tk: 0.8, rot: -0.35 }), legR: G(0.42, PI - 0.1, { dir: -1, tk: 0.8, rot: -0.35 }) },
    { spine: 0.06, shrug: 6, head: { tilt: 0.1, dy: 3 }, pad: [1.5, 2.5, 0.08],
      armL: A(D + 0.4, -0.4, "grip", { side: 1, at: "pad", off: [-0.95, 0.15], ha: -0.45, tip: 0.5 }), armR: A(D - 0.4, PI + 0.4, "grip", { side: -1, at: "pad", off: [0.95, 0.15], ha: PI + 0.65, tip: 0.5 }),
      legL: G(PI - 0.42, 0.1, { dir: 1, tk: 0.8, rot: -0.35 }), legR: G(0.42, PI - 0.1, { dir: -1, tk: 0.8, rot: -0.35 }) },
  ] },
  sitGamepadBag: { v3: true, seat: true, bag: true, prop: "gamepad", legOrder: ["L", "R"], frames: [
    { spine: -0.12, shrug: 4, head: { tilt: 0.16, dy: 1 }, pad: [0, 0, -0.03],
      armL: A(D + 0.4, -0.4, "grip", { side: 1, at: "pad", off: [-0.95, 0.15], ha: -0.55, tip: 0.5 }), armR: A(D - 0.4, PI + 0.4, "grip", { side: -1, at: "pad", off: [0.95, 0.15], ha: PI + 0.55, tip: 0.5 }),
      legL: G(PI - 0.6, 0.25, { dir: 1, tk: 0.8, rot: -0.35 }), legR: G(0.6, PI - 0.25, { dir: -1, tk: 0.8, rot: -0.35 }) },
    { spine: -0.09, shrug: 6, head: { tilt: 0.2, dy: 3 }, pad: [1.5, 2.5, 0.08],
      armL: A(D + 0.4, -0.4, "grip", { side: 1, at: "pad", off: [-0.95, 0.15], ha: -0.45, tip: 0.5 }), armR: A(D - 0.4, PI + 0.4, "grip", { side: -1, at: "pad", off: [0.95, 0.15], ha: PI + 0.65, tip: 0.5 }),
      legL: G(PI - 0.6, 0.25, { dir: 1, tk: 0.8, rot: -0.35 }), legR: G(0.6, PI - 0.25, { dir: -1, tk: 0.8, rot: -0.35 }) },
  ] },
  // bending to tuck a phone under a pillow (to screen-right; frame 0 = phone going in, 1 = pillow pressed down), the
  // other hand finger to the lips (pair frame 1 with expr "wink")
  hidePhone: { v3: true, armsOver: true, turn: 0.22, px: -34, legOrder: ["R", "L"], frames: [
    { spine: 0.5, shrug: 2, head: { tilt: -0.4, turn: 0.1 }, prop: "pillowPhone", pillow: [96, 8],
      armL: A(D - 0.2, U, "point", { side: -1, at: "mouth", off: [0.02, 0.02], ha: U + 0.06, tip: 1.25, elb: [-1, 0.5] }),
      armR: A(0.5, 0.9, "grip", { side: 1, at: "pillow", off: [-72, -6], ha: 0.25, tip: 0.5, elb: [0.3, 1] }),
      legL: G(D - 0.1, D + 0.02), legR: G(D + 0.14, D + 0.04, { back: true }) },
    { spine: 0.44, shrug: 3, head: { tilt: -0.36, turn: 0.16 }, prop: "pillow", pillow: [96, 8],
      armL: A(D - 0.2, U, "point", { side: -1, at: "mouth", off: [0.02, 0.02], ha: U + 0.06, tip: 1.25, elb: [-1, 0.5] }),
      armR: A(0.5, 0.9, "flat", { side: 1, at: "pillow", off: [-14, -14], ha: 0.25, tip: 0.6, elb: [0.3, 1] }),
      legL: G(D - 0.1, D + 0.02), legR: G(D + 0.14, D + 0.04, { back: true }) },
  ] },
  // dancing while filming herself: the phone at arm's length up-right (we see its back), 2 frames
  danceSelfie: { v3: true, prop: "selfie", look: 0.7, eyesUp: true, frames: [
    { spine: -0.1, px: -5, shrug: 4, head: { tilt: 0.08, turn: 0.22 },
      armL: A(U - 0.7, U - 0.2, "wave", { side: 1, ha: U - 0.3 }), armR: A(-0.62, -0.95, "grip", { side: -1, ha: U - 0.35 }),
      legL: G(D + 0.24, D - 0.14, { dir: -1 }), legR: G(D - 0.14, D - 0.03) },
    { spine: 0.08, px: 5, shrug: 2, head: { tilt: 0.14, turn: 0.26 },
      armL: A(PI - 0.4, U - 0.6, "fist", { side: 1, ha: U - 0.45 }), armR: A(-0.58, -0.9, "grip", { side: -1, ha: U - 0.35 }),
      legL: G(D + 0.12, D + 0.04, { dir: -1 }), legR: G(D - 0.26, D + 0.14) },
  ] },
  // skipping rope: frame 0 = rope over the head (behind), 1 = in the air, rope under the feet
  jumpRope: { v3: true, prop: "rope", frames: [
    { spine: 0, shrug: 2, head: { tilt: 0.03 }, rope: "over",
      armL: A(D + 0.5, D - 0.05, "grip", { side: -1, ha: D + 0.55 }), armR: A(D - 0.5, D + 0.05, "grip", { side: 1, ha: D - 0.55 }),
      legL: G(D + 0.1, D - 0.06, { dir: -1 }), legR: G(D - 0.1, D + 0.06) },
    { spine: 0, shrug: 4, head: { tilt: -0.03 }, rope: "under", lift: 20,
      armL: A(D + 0.42, D + 0.8, "grip", { side: -1, ha: D + 1.15 }), armR: A(D - 0.42, D - 0.8, "grip", { side: 1, ha: D - 1.15 }),
      legL: G(D + 0.3, D - 0.12, { dir: -1, tip: 0.35 }), legR: G(D - 0.3, D + 0.12, { tip: 0.35 }) },
  ] },
  // roller skating (quad skates drawn as the feet), gliding to screen-right, arms out; 2 frames
  skate: { v3: true, turn: 0.22, legOrder: ["R", "L"], look: 0.3, frames: [
    { spine: 0.12, shrug: 2, head: { tilt: -0.1, turn: 0.14 },
      armL: A(PI - 0.55, PI - 0.25, "open", { side: -1, ha: PI - 0.15 }), armR: A(0.7, 0.35, "open", { side: 1, back: true, ha: 0.25 }),
      legL: G(D - 0.2, D + 0.16, { foot: "skate" }), legR: G(D + 0.55, D + 0.8, { foot: "skate", back: true, air: true, rot: 0.2 }) },
    { spine: 0.08, shrug: 3, head: { tilt: -0.06, turn: 0.14 },
      armL: A(PI - 0.3, PI + 0.1, "open", { side: -1, ha: PI + 0.2 }), armR: A(0.45, 0.05, "open", { side: 1, back: true, ha: -0.05 }),
      legL: G(D - 0.42, D - 0.05, { foot: "skate", air: true, rot: -0.12 }), legR: G(D + 0.12, D + 0.12, { foot: "skate", back: true }) },
  ] },
  // adults: a cordless phone at the ear (other fist on the hip); tapFingers = the same + the free hand flat on a
  // counter (counterH m above the ground; frame 0 fingers down, 1 fingers up)
  phoneEar: { v3: true, armsOver: true, prop: "cordless", spine: 0.03, shrug: 3, head: { tilt: 0.14 }, look: -0.4,
    armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }),
    armR: A(D - 0.2, U, "grip", { side: -1, at: "ear", off: [0.02, 0.55], ha: U + 0.1, tip: 0.2, elb: [1, 0.9] }),
    legL: G(D + 0.1, D + 0.02, { dir: -1 }), legR: G(D - 0.04, D - 0.02) },
  tapFingers: { v3: true, armsOver: true, prop: "cordless", counterH: 0.92, frames: [
    { spine: -0.06, shrug: 3, head: { tilt: 0.1 }, look: -0.6,
      armL: A(D + 0.6, PI - 0.3, "flat", { side: 1, at: "counter", ha: PI - 0.2, tip: 0.5, elb: [-0.4, 1] }),
      armR: A(D - 0.2, U, "grip", { side: -1, at: "ear", off: [0.02, 0.55], ha: U + 0.1, tip: 0.2, elb: [1, 0.9] }),
      legL: G(D + 0.08, D + 0.02, { dir: -1 }), legR: G(D - 0.06, D - 0.02) },
    { spine: -0.06, shrug: 3, head: { tilt: 0.1 }, look: -0.6, tap: true,
      armL: A(D + 0.6, PI - 0.3, "flat", { side: 1, at: "counter", ha: PI + 0.22, tip: 0.5, elb: [-0.4, 1] }),
      armR: A(D - 0.2, U, "grip", { side: -1, at: "ear", off: [0.02, 0.55], ha: U + 0.1, tip: 0.2, elb: [1, 0.9] }),
      legL: G(D + 0.08, D + 0.02, { dir: -1 }), legR: G(D - 0.06, D - 0.02) },
  ] },
  // a big overhead wave (2 frames, side to side)
  waveBig: { v3: true, frames: [
    { spine: -0.05, shrug: 6, head: { tilt: -0.07 }, armL: HANG_L, armR: A(-0.75, -1.0, "wave", { side: -1, ha: -1.05 }), ...LEGS },
    { spine: 0.04, shrug: 6, head: { tilt: 0.04 }, armL: HANG_L, armR: A(-0.95, -1.62, "wave", { side: -1, ha: -1.75 }), ...LEGS },
  ] },
  // riding a BMX (drawn with the card, wheels on the ground, to screen-right): 2 pedalling frames; bmxStop = off the
  // saddle, near foot down, looking up (same bike, same place in the cell)
  bmx: { v3: true, bike: "ride", prop: "bmx", turn: 0.42, legOrder: ["R", "L"], look: 0.35, frames: [
    { spine: 0.45, shrug: 3, head: { tilt: -0.42, turn: 0.2 }, crank: 0.55,
      armL: A(0.6, 0.4, "fist", { side: 1, at: "grip", ha: 0.15, tip: 0.3, elb: [0.2, 1] }), armR: A(0.6, 0.4, "fist", { side: 1, back: true, at: "grip", off: [-5, -3], ha: 0.15, tip: 0.3, elb: [0.2, 1] }),
      legL: G(0.5, 1.9, { at: "pedal" }), legR: G(0.5, 1.9, { at: "pedal", back: true }) },
    { spine: 0.45, shrug: 3, head: { tilt: -0.4, turn: 0.2, dy: 1 }, crank: 0.55 + PI,
      armL: A(0.6, 0.4, "fist", { side: 1, at: "grip", ha: 0.15, tip: 0.3, elb: [0.2, 1] }), armR: A(0.6, 0.4, "fist", { side: 1, back: true, at: "grip", off: [-5, -3], ha: 0.15, tip: 0.3, elb: [0.2, 1] }),
      legL: G(0.5, 1.9, { at: "pedal" }), legR: G(0.5, 1.9, { at: "pedal", back: true }) },
  ] },
  bmxStop: { v3: true, bike: "stop", prop: "bmx", turn: 0.36, legOrder: ["R", "L"], look: 0.2, eyesUp: true, crank: 2.55,
    spine: 0.26, shrug: 4, head: { tilt: -0.62, turn: 0.14 },
    armL: A(0.6, 0.4, "fist", { side: 1, at: "grip", ha: 0.15, tip: 0.3, elb: [0.2, 1] }), armR: A(0.6, 0.4, "fist", { side: 1, back: true, at: "grip", off: [-5, -3], ha: 0.15, tip: 0.3, elb: [0.2, 1] }),
    legL: G(D, D, { at: "ground", off: [-4, 0] }), legR: G(0.5, 1.9, { at: "pedal", back: true }) },
  // ================================================================ video 04 poses (school bans)
  // v3 + v4: rig4 adds `sit` (on a chair, front view, soles on the floor / footrest: pts.seat = seat surface, pts.desk =
  // desk / table top under the hands), arm `at4: "desk"` (off = [u, v] x k from the desk point) and the props (props4:
  // drawn with the card, anchors in pts). Facing: pointing / gliding / sweeping go to screen-right (flip the card).
  // the principal sends the boy home: pointing arm out to screen-right, fist on the hip
  pointAway: { v3: true, v4: true, spine: 0.04, shrug: 3, head: { tilt: -0.05, turn: 0.12 }, look: 0.25,
    armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }),
    armR: A(-0.12, -0.18, "point", { side: 1, ha: -0.18, k: 1.03 }),
    legL: G(D + 0.09, D + 0.02, { dir: -1 }), legR: G(D - 0.1, D - 0.03) },
  // the barber at work on a client at his screen-left: scissors up (frame 0 open, 1 snip shut), comb in the other hand
  snipScissors: { v3: true, v4: true, armsOver: true, prop4: "scissors", eyesDown: true, look: -0.6, frames: [
    { snip: 1, spine: -0.08, shrug: 4, head: { tilt: -0.16, turn: -0.3 },
      armL: A(D + 0.4, U, "grip", { side: 1, at: [-80, 80], ha: U - 0.85, tip: 0.3, elb: [-1, 0.9] }),
      armR: A(D - 0.4, PI, "grip", { side: -1, at: [-34, 62], ha: PI + 0.2, tip: 0.3, elb: [1, 0.9] }), ...LEGS },
    { snip: 0, spine: -0.07, shrug: 4, head: { tilt: -0.14, turn: -0.3, dy: 1 },
      armL: A(D + 0.4, U, "grip", { side: 1, at: [-78, 76], ha: U - 0.75, tip: 0.3, elb: [-1, 0.9] }),
      armR: A(D - 0.4, PI, "grip", { side: -1, at: [-34, 65], ha: PI + 0.25, tip: 0.3, elb: [1, 0.9] }), ...LEGS },
  ] },
  // in the barber chair under a cape (the chair is 3D; the soles = the footrest): pair with expr "squeeze";
  // frame 1 = hair clippings on the cape
  barberChair: { v3: true, v4: true, sit: true, cape: true, armsOver: true, frames: [
    { spine: 0, shrug: 6, head: { tilt: 0.02, dy: 1 }, armL: A(D + 0.1, D + 0.02, "relax", { side: -1, back: true }), armR: A(D - 0.1, D - 0.02, "relax", { side: 1, back: true }),
      legL: G(D + 0.5, D + 0.04, { dir: -1, tk: 0.42 }), legR: G(D - 0.5, D - 0.04, { tk: 0.42 }) },
    { clip: true, spine: 0, shrug: 7, head: { tilt: -0.03, dy: 1 }, armL: A(D + 0.1, D + 0.02, "relax", { side: -1, back: true }), armR: A(D - 0.1, D - 0.02, "relax", { side: 1, back: true }),
      legL: G(D + 0.5, D + 0.04, { dir: -1, tk: 0.42 }), legR: G(D - 0.5, D - 0.04, { tk: 0.42 }) },
  ] },
  // the 1968 teacher holds a wooden ruler upright beside a head at his screen-right (pts.rulerTop / rulerBot), squints
  // (expr "stern"), the other fist on the hip
  rulerCheck: { v3: true, v4: true, prop4: "ruler", spine: 0.1, shrug: 3, head: { tilt: 0.14, turn: 0.32 }, look: 0.9,
    armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }),
    armR: A(0.6, 0.2, "grip", { side: -1, at: [72, 80], ha: U, tip: 0.25, elb: [1, 0.6] }),
    legL: G(D + 0.05, D + 0.01, { dir: -1 }), legR: G(D - 0.14, D - 0.05) },
  // showing off a fanned stack of gross stickers (our own designs), the other fist on the hip; 2 frames (the fan wiggles)
  fanCards: { v3: true, v4: true, armsOver: true, prop4: "fan", look: 0.5, frames: [
    { fan: 0, spine: -0.03, shrug: 4, head: { tilt: 0.06, turn: 0.1 },
      armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }),
      armR: A(-0.5, U, "grip", { side: -1, at: [88, 70], ha: U + 0.3, tip: 0.3, elb: [1, 0.9] }), ...LEGS },
    { fan: 1, spine: 0.02, shrug: 5, head: { tilt: 0.1, turn: 0.14, dy: 1 },
      armL: A(D + 0.5, 0.6, "fist", { side: -1, at: "hip", ha: 0.55, tip: 0.3 }),
      armR: A(-0.5, U, "grip", { side: -1, at: [86, 78], ha: U + 0.18, tip: 0.3, elb: [1, 0.9] }),
      legL: G(D + 0.07, D + 0.01, { dir: -1 }), legR: G(D - 0.08, D - 0.03) },
  ] },
  // "ewww": hands up, leaning away (to screen-left) from something at screen-right; pair with expr "ew"
  ewRecoil: { v3: true, v4: true, spine: -0.14, shrug: 7, look: 0.7, head: { tilt: -0.18, turn: -0.12, dy: -2 },
    armL: A(D + 0.6, U, "open", { side: 1, at: [-80, 74], ha: U - 0.45, tip: 0.55, elb: [-1, 0.2] }),
    armR: A(D - 0.4, U, "open", { side: -1, at: [74, 84], ha: U + 0.4, tip: 0.55, elb: [1, 0.2] }),
    legL: G(D + 0.18, D + 0.08, { dir: -1 }), legR: G(D - 0.02, D - 0.14, { tip: 0.25 }) },
  // begging "show me one!": hands clasped at the chest, leaning in to screen-right, looking up (expr "plead")
  beg: { v3: true, v4: true, spine: 0.12, shrug: 6, look: 0.4, eyesUp: true, head: { tilt: 0.16, turn: 0.18 },
    armL: A(D + 0.3, -0.4, "grip", { side: 1, at: [-4, 44], ha: -0.6, tip: 0.35, elb: [-1, 0.3] }),
    armR: A(D - 0.3, PI + 0.4, "fist", { side: -1, at: [5, 48], ha: PI + 0.55, tip: 0.25, elb: [1, 0.3] }),
    legL: G(D + 0.02, D - 0.04, { dir: -1, tip: 0.2 }), legR: G(D - 0.12, D - 0.04) },
  // seated at a desk, an open binder of shiny monster cards propped on the desk (pages to the viewer), eyes on it
  binderOpen: { v3: true, v4: true, sit: true, prop4: "binderOpen", eyesDown: true, look: 0.1, spine: 0.02, shrug: 4, head: { tilt: 0.1, dy: 2 },
    armL: A(D + 0.3, 0, "grip", { side: 1, at4: "desk", off: [-54, -12], ha: -0.9, tip: 0.3, elb: [-1, 0.4] }),
    armR: A(D - 0.3, PI, "grip", { side: -1, at4: "desk", off: [54, -12], ha: PI + 0.9, tip: 0.3, elb: [1, 0.4] }), ...SIT4 },
  // the teacher confiscates: frame 0 = grabs at screen-right and claps the binder shut, 1 = holds it shut at the chest
  snatch: { v3: true, v4: true, prop4: "binderSnap", frames: [
    { snap: 0, spine: 0.24, shrug: 5, look: 0.7, head: { tilt: -0.16, turn: 0.28 },
      armL: A(D, 0, "open", { side: 1, at: [44, 40], ha: 0.5, tip: 0.55, elb: [-0.2, 1] }),
      armR: A(0.2, PI, "open", { side: -1, at: [96, 54], ha: PI - 0.5, tip: 0.55, elb: [1, 0.2] }),
      legL: G(D - 0.06, D - 0.02, { dir: -1 }), legR: G(D - 0.24, D - 0.08) },
    { snap: 1, spine: -0.03, shrug: 2, look: 0.15, head: { tilt: -0.08, turn: 0.06 },
      armL: A(D + 0.3, -0.3, "grip", { side: 1, at: [-20, 64], ha: 0.15, tip: 0.35, elb: [-1, 0.5] }),
      armR: A(D - 0.3, PI + 0.3, "grip", { side: -1, at: [20, 66], ha: PI - 0.15, tip: 0.35, elb: [1, 0.5] }), ...LEGS },
  ] },
  // bent over a desk at screen-right, sweeping things toward herself with the forearm (counterH = desk height, m):
  // frame 0 = reaching out, 1 = pulled in (pts.sweep = the sweeping hand)
  sweepIn: { v3: true, v4: true, counterH: 0.74, look: 0.6, frames: [
    { spine: 0.44, shrug: 2, px: -24, head: { tilt: -0.38, turn: 0.22 },
      armL: A(D + 0.05, D - 0.05, "relax", { side: -1 }),
      armR: A(0.3, 0, "cup", { side: -1, at: "counter", off: [200, 0], ha: 0.1, tip: 0.85, elb: [0.2, -1] }),
      legL: G(D + 0.14, D + 0.04, { dir: -1 }), legR: G(D - 0.2, D - 0.06) },
    { spine: 0.4, shrug: 3, px: -24, head: { tilt: -0.34, turn: 0.22, dy: 1 },
      armL: A(D + 0.05, D - 0.05, "relax", { side: -1 }),
      armR: A(0.3, 0, "cup", { side: -1, at: "counter", off: [150, -2], ha: -0.1, tip: 0.85, elb: [0.2, -1] }),
      legL: G(D + 0.14, D + 0.04, { dir: -1 }), legR: G(D - 0.2, D - 0.06) },
  ] },
  // the "tiny Wall Street" broker: a fan of monster cards waved high, the other arm out, yelling (expr "yell"); 2 frames
  traderShout: { v3: true, v4: true, armsOver: true, prop4: "cardsUp", look: 0.3, frames: [
    { spine: -0.05, shrug: 7, head: { tilt: -0.1, turn: 0.1 },
      armL: A(D + 0.85, PI - 0.25, "open", { side: 1, ha: PI - 0.4 }),
      armR: A(-1.2, -1.5, "grip", { side: -1, ha: U - 0.15, k: 1.05 }), ...LEGS },
    { spine: 0.04, shrug: 8, head: { tilt: -0.02, turn: 0.1, dy: 1 },
      armL: A(D + 0.6, PI - 0.6, "open", { side: 1, ha: PI - 0.8 }),
      armR: A(-1.0, -1.85, "grip", { side: -1, ha: U - 0.4, k: 1.05 }),
      legL: G(D + 0.08, D + 0.02, { dir: -1 }), legR: G(D - 0.1, D - 0.03) },
  ] },
  // a trader holding one card up and out to screen-right (pts.card), a little stack in the other hand (pts.stack)
  offerCard: { v3: true, v4: true, armsOver: true, prop4: "oneCard", spine: 0.06, shrug: 4, head: { tilt: 0.04, turn: 0.15 }, look: 0.5,
    armL: A(D + 0.3, -0.4, "grip", { side: 1, at: [-8, 52], ha: -0.5, tip: 0.3, elb: [-1, 0.5] }),
    armR: A(-0.5, -0.8, "grip", { side: -1, at: [92, 98], ha: U + 0.55, tip: 0.3, elb: [1, 0.6] }), ...LEGS },
  // gliding to screen-right on wheeled sneakers: heels down, toes up, arms out for balance; 2 frames
  heelysGlide: { v3: true, v4: true, turn: 0.2, legOrder: ["R", "L"], look: 0.35, frames: [
    { spine: -0.06, shrug: 3, head: { tilt: -0.06, turn: 0.16 },
      armL: A(PI - 0.45, PI - 0.15, "open", { side: -1, ha: PI - 0.05 }), armR: A(0.55, 0.25, "open", { side: 1, back: true, ha: 0.15 }),
      legL: G(D - 0.36, D - 0.3, { foot: "heelysUp" }), legR: G(D + 0.3, D + 0.22, { foot: "heelysUp", back: true }) },
    { spine: -0.03, shrug: 4, head: { tilt: -0.03, turn: 0.16, dy: 1 },
      armL: A(PI - 0.3, PI + 0.1, "open", { side: -1, ha: PI + 0.2 }), armR: A(0.35, -0.05, "open", { side: 1, back: true, ha: -0.1 }),
      legL: G(D - 0.3, D - 0.26, { foot: "heelysUp" }), legR: G(D + 0.26, D + 0.2, { foot: "heelysUp", back: true }) },
  ] },
  // spinning a fidget spinner held up at face height (frame 0 / 1 = the spinner turned + motion arcs); sitSpinner = the
  // same at a desk, the other hand on the desk (pts.spinner)
  spinner: { v3: true, v4: true, armsOver: true, prop4: "spinner", look: 0.7, frames: [
    { spin: 0, spine: 0.0, shrug: 3, head: { tilt: 0.1, turn: 0.15 },
      armL: HANG_L, armR: A(D - 0.3, U, "grip", { side: -1, at: [84, 88], ha: U + 0.2, tip: 0.35, elb: [1, 0.5] }), ...LEGS },
    { spin: 1, spine: 0.0, shrug: 3, head: { tilt: 0.1, turn: 0.15 },
      armL: HANG_L, armR: A(D - 0.3, U, "grip", { side: -1, at: [84, 88], ha: U + 0.2, tip: 0.35, elb: [1, 0.5] }), ...LEGS },
  ] },
  sitSpinner: { v3: true, v4: true, sit: true, armsOver: true, prop4: "spinner", look: 0.7, frames: [
    { spin: 0, spine: 0.02, shrug: 3, head: { tilt: 0.1, turn: 0.15 },
      armL: A(D + 0.3, 0, "flat", { side: 1, at4: "desk", off: [-24, -2], ha: 0.25, tip: 0.8, elb: [-1, 0.3] }),
      armR: A(D - 0.3, U, "grip", { side: -1, at: [84, 88], ha: U + 0.2, tip: 0.35, elb: [1, 0.5] }), ...SIT4 },
    { spin: 1, spine: 0.02, shrug: 3, head: { tilt: 0.1, turn: 0.15 },
      armL: A(D + 0.3, 0, "flat", { side: 1, at4: "desk", off: [-24, -2], ha: 0.25, tip: 0.8, elb: [-1, 0.3] }),
      armR: A(D - 0.3, U, "grip", { side: -1, at: [84, 88], ha: U + 0.2, tip: 0.35, elb: [1, 0.5] }), ...SIT4 },
  ] },
  // handing a phone over reluctantly (to screen-right, pts.phone), the other hand at the chest; frame 1 = letting go
  handOver: { v3: true, v4: true, prop4: "phoneOut", spine: -0.07, shrug: 4, head: { tilt: 0.1, turn: -0.18 }, look: 0.7, frames: [
    { give: 0, armL: A(D + 0.2, -0.6, "fist", { side: 1, at: [-6, 70], ha: 0.2, tip: 0.3, elb: [-1, 0.6] }),
      armR: A(-0.3, -0.1, "grip", { side: -1, at: [74, 70], ha: -0.1, tip: 0.3, elb: [0.3, 1] }),
      legL: G(D + 0.1, D + 0.03, { dir: -1 }), legR: G(D - 0.04, D - 0.01) },
    { give: 1, armL: A(D + 0.2, -0.6, "fist", { side: 1, at: [-6, 70], ha: 0.2, tip: 0.3, elb: [-1, 0.6] }),
      armR: A(-0.3, -0.1, "open", { side: -1, at: [78, 68], ha: -0.25, tip: 0.3, elb: [0.3, 1] }),
      legL: G(D + 0.1, D + 0.03, { dir: -1 }), legR: G(D - 0.04, D - 0.01) },
  ] },
  // at the lunch table: hands on the table curled round a phone that is not there, thumbs twitching (2 frames);
  // sitTableTurn = head turned to the neighbour at screen-right; sitDesk = hands folded on a school desk
  sitTable: { v3: true, v4: true, sit: true, look: -0.2, frames: [
    { thumbs: 0, spine: 0, shrug: 5, head: { tilt: 0.06 },
      armL: A(D + 0.3, 0, "fist", { side: 1, at4: "desk", off: [-13, -4], ha: -0.3, tip: 0.5, elb: [-0.5, 1] }),
      armR: A(D - 0.3, PI, "fist", { side: -1, at4: "desk", off: [13, -4], ha: PI + 0.3, tip: 0.5, elb: [0.5, 1] }), ...SIT4 },
    { thumbs: 1, spine: 0, shrug: 5, head: { tilt: 0.06 },
      armL: A(D + 0.3, 0, "fist", { side: 1, at4: "desk", off: [-13, -4], ha: -0.36, tip: 0.5, elb: [-0.5, 1] }),
      armR: A(D - 0.3, PI, "fist", { side: -1, at4: "desk", off: [13, -4], ha: PI + 0.36, tip: 0.5, elb: [0.5, 1] }), ...SIT4 },
  ] },
  sitTableTurn: { v3: true, v4: true, sit: true, thumbs: 0, spine: 0.03, shrug: 6, look: 1, head: { tilt: 0.02, turn: 0.55 },
    armL: A(D + 0.3, 0, "fist", { side: 1, at4: "desk", off: [-13, -4], ha: -0.3, tip: 0.5, elb: [-0.5, 1] }),
    armR: A(D - 0.3, PI, "fist", { side: -1, at4: "desk", off: [13, -4], ha: PI + 0.3, tip: 0.5, elb: [0.5, 1] }), ...SIT4 },
  sitDesk: { v3: true, v4: true, sit: true, spine: 0, shrug: 3, head: { tilt: 0.04 },
    armL: A(D + 0.3, 0, "flat", { side: 1, at4: "desk", off: [-12, -1], ha: 0.3, tip: 0.8, elb: [-1, 0.3] }),
    armR: A(D - 0.3, PI, "flat", { side: -1, at4: "desk", off: [10, -4], ha: PI - 0.3, tip: 0.8, elb: [1, 0.3] }), ...SIT4 },
  // the 2017 teacher's coffee: a paper cup held at the chest (pts.cup)
  holdMug: { v3: true, v4: true, prop4: "cup", spine: 0.02, shrug: 2, head: { tilt: 0.04 },
    armL: HANG_L, armR: A(D - 0.2, PI + 0.9, "grip", { side: -1, at: [24, 62], ha: PI + 0.1, tip: 0.2, elb: [1, 0.6] }), ...LEGS },
};
export const EXTRA_POSES = Object.keys(POSE_DEF);
export const POSE_FRAMES = Object.fromEntries(EXTRA_POSES.map((p) => [p, POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1]));
/** contact-shadow width per pose (fraction of the cell width) */
export const POSE_FOOTPRINT = { stand: 0.34, raiseHand: 0.34, glanceL: 0.32, glanceR: 0.32, handOnHeart: 0.34, holdIcedCoffee: 0.34, phoneUp: 0.34, holdTablet: 0.34, djDecks: 0.78, moonwalk: 0.42, yogaTree: 0.3, yogaWarrior: 0.66, yogaDog: 0.68, sitRelax: 0.72, sipIcedCoffee: 0.36, sitSeat: 0.4 };

function poseOf(pose, frame) {
  const B = POSE_DEF[pose] || POSE_DEF.stand;
  if (!B.frames) return B;
  const n = B.frames.length, F = B.frames[(((frame | 0) % n) + n) % n];
  return { ...B, ...F, head: { ...(B.head || {}), ...(F.head || {}) } };
}

/** joints of person P in pose S (cell coordinates, grounded at y 500) */
function rig(P, S) {
  const k = P.kh, sp = S.spine ?? 0, up = [Math.sin(sp), -Math.cos(sp)], rt = [Math.cos(sp), Math.sin(sp)];
  const turn = S.turn ?? 0, wk = 1 - 0.3 * Math.abs(turn), sh = S.shrug ?? 0;
  const pel = S.bike ? bikePelvis(P, S, k) : [150 + (S.px ?? 0), 345];
  const chest = add(pel, up, LEN.spine * k * (P.spK ?? 1));
  const shW = (P.sw - 7) * wk * (S.shK ?? 1);
  const arm = (side, Ad) => {
    const s0 = add(add(chest, rt, side * shW + turn * 5), up, -7 * (P.tK ?? 1) + sh), ak = (Ad.k ?? 1) * k * (P.armK ?? 1);
    if (P.armOut && Math.abs(angDiff(Ad.u, D)) < 0.45 && !Ad.at) Ad = { ...Ad, u: Ad.u - side * P.armOut, f: Ad.f - side * P.armOut * 0.6 };
    const el = add(s0, dirv(Ad.u), LEN.ua * ak), wr = add(el, dirv(Ad.f), LEN.fa * ak * (Ad.fk ?? 1));
    return { side, sh: s0, el, wr, def: Ad, ak };
  };
  const hipJ = 14 * wk * (S.hipK ?? 1) * (P.hipJ ?? 1);
  const leg = (side, Ld) => {
    const hip = add(pel, rt, side * hipJ + turn * 3), kn = add(hip, dirv(Ld.t), LEN.th * k * (Ld.tk ?? 1) * (P.legK ?? 1)), an = add(kn, dirv(Ld.s), LEN.sh * k * (P.legK ?? 1));
    const lift = Ld.tip ? 0.6 * 29 * k * (P.footK ?? 1) * Math.sin(Ld.tip) : 0;
    const L = { side, hip, kn, an, def: Ld, sole: an[1] + LEN.foot * k + lift };
    if (Ld.foot === "skate") L.sole += SKATE_H * k * (P.footK ?? 1);
    return L;
  };
  const hd = S.head || {}, hrot = hd.rot ?? sp + (hd.tilt ?? 0);
  const neckTop = add(chest, up, LEN.neck * k * (P.neckK ?? 1) + sh * 0.35);
  const hdir = [Math.sin(hrot), -Math.cos(hrot)];
  const hc = add(neckTop, hdir, P.head.b * 0.84);
  const J = { k, sp, up, rt, turn, wk, sh, pel, chest, neckTop, arms: [arm(-1, S.armL), arm(1, S.armR)], legs: [leg(-1, S.legL), leg(1, S.legR)],
    head: { x: hc[0], y: hc[1] + (hd.dy ?? 0), rot: hrot, turn: hd.turn ?? turn * 0.85 } };
  if (S.cup) { // a big cup held in both hands: place the cup, then the arms with `ik` reach for it
    const z = (S.cupZ ?? 2) * k;
    let C;
    if (S.cup === "mouth") { // straw tip (cup centre + [7, -56] x z) on the mouth
      const m = rotPts([[J.head.x + Math.max(-0.75, Math.min(0.75, J.head.turn)) * P.head.a * 0.55, J.head.y + P.head.b * 0.58]], hrot, J.head.x, J.head.y)[0];
      C = [m[0] - 7 * z, m[1] + 56 * z];
    } else C = [pel[0] + S.cup[0] * k, pel[1] + S.cup[1] * k];
    J.cup = C; J.cupZ = z;
    J.arms = J.arms.map((Ar) => (Ar.def.ik ? { ...Ar, ...reach(Ar, [C[0] + Ar.def.ik[0] * z, C[1] + Ar.def.ik[1] * z], k) } : Ar));
  }
  if (S.v3) rig3(P, S, J); // video 03 poses: IK targets, props, bike (may set J.ground / J.pts)
  if (S.v4) rig4(P, S, J); // video 04 poses: seat / desk, desk targets, prop anchors
  if (S.v5) rig5(P, S, J); // video 05 poses: writing props, head on the desk, prop anchors
  if (S.v6) rig6(P, S, J); // video 06 poses: kneeling, toys in the hands, hoverboard, prop anchors
  if (S.v7) rig7(P, S, J); // video 07 poses: bed / thermometer / dryer / phone holds, prop anchors
  if (S.v8) rig8(P, S, J); // video 08 poses: bouquet / note / pencil / newspaper holds, slide under the desk, prop anchors
  // ground the pose: the lowest contact goes to the sole line
  let low = -1e9;
  for (const L of J.legs) if (!L.def.air) low = Math.max(low, L.sole);
  if (S.groundHands) for (const Ar of J.arms) low = Math.max(low, Ar.wr[1] + 7 * k);
  if (S.seat) low = pel[1] + 16 * k;
  if (J.ground != null) low = J.ground;
  const dy = SOLE - low - (S.lift ? S.lift * k : 0);
  const mv = (p) => { p[0] += 0; p[1] += dy; };
  [J.pel, J.chest, J.neckTop].forEach(mv);
  for (const Ar of J.arms) [Ar.sh, Ar.el, Ar.wr].forEach(mv);
  for (const L of J.legs) { [L.hip, L.kn, L.an].forEach(mv); L.sole += dy; }
  J.head.y += dy;
  if (J.cup) mv(J.cup);
  if (J.pts) for (const p of Object.values(J.pts)) mv(p);
  return J;
}
/** two-bone reach: shoulder -> elbow -> wrist toward target T (elbow bent out to the arm's own side) */
function reach(Ar, T, k) {
  const d0 = Ar.def, ak = Ar.ak ?? (d0.k ?? 1) * k, l1 = LEN.ua * ak, l2 = LEN.fa * ak * (d0.fk ?? 1), s0 = Ar.sh;
  const dx = T[0] - s0[0], dy = T[1] - s0[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5)), a = Math.atan2(dy, dx);
  const b = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const u = Ar.side * Math.cos(a + b) > Ar.side * Math.cos(a - b) ? a + b : a - b;
  const el = add(s0, dirv(u), l1), f = Math.atan2(T[1] - el[1], T[0] - el[0]), wr = add(el, dirv(f), l2);
  return { el, wr, def: { ...d0, u, f } };
}
/** torso local frame: u across (screen-right +), v up the spine from the pelvis */
const W = (J) => (u, v) => [J.pel[0] + J.rt[0] * u + J.up[0] * v, J.pel[1] + J.rt[1] * u + J.up[1] * v];

// ================================================================ expressions
// eyes: dot | smile | half | blank | shock ; brow: [[lift, tilt] screen-left, [lift, tilt] screen-right] (tilt > 0 lifts the
// inner end = worry) ; mouth: flat | grimace | grin | down | line | o
const EXPR = {
  neutral: { eyes: "dot", brow: [[0, 0], [0, 0]], mouth: "flat" },
  awkward: { eyes: "dot", brow: [[6, 3.6], [4, 2.6]], mouth: "grimace", sweat: true },
  happy: { eyes: "smile", brow: [[6, 0.5], [7, 0]], arch: 3.5, mouth: "grin" },
  bored: { eyes: "half", brow: [[-1.5, -0.8], [-1, -0.6]], arch: 0.6, mouth: "down" },
  blank: { eyes: "blank", brow: [[4, 0.2], [4, 0.2]], arch: 0.8, mouth: "line" },
  shock: { eyes: "shock", brow: [[12, 3], [12, 3]], arch: 5, mouth: "o" },
  cold: { eyes: "dot", brow: [[6, 3.4], [5, 2.8]], arch: 1.2, mouth: "grimace", rosy: true },   // video 02: chattering teeth, rosy cheeks
  // video 03
  wink: { eyes: "wink", brow: [[-1.5, -0.6], [7, 0.2]], arch: 2.6, mouth: "smirk" },
  yell: { eyes: "dot", brow: [[10, 2.6], [10, 2.6]], arch: 3.6, mouth: "yell" },
  puff: { eyes: "dot", brow: [[2, -1.6], [2, -1.6]], arch: 1.4, mouth: "pursed", puff: true },
  grin: { eyes: "squint", brow: [[6, 0.4], [7, 0]], arch: 3.2, mouth: "teeth" },
  uhoh: { eyes: "shock", brow: [[9, 4.4], [8, 4]], arch: 1.6, mouth: "grimaceWide", sweat: true },
  chew: { eyes: "half", brow: [[1, 0], [1.5, 0]], arch: 1.2, mouth: "chew" },
  // video 04
  ew: { eyes: "ew", brow: [[-2.5, -2.4], [6, 1.4]], arch: 1, mouth: "ewTongue" },
  squeeze: { eyes: "squeeze", brow: [[-3, -2.6], [-3, -2.6]], arch: 1.6, mouth: "grimaceWide" },
  smug: { eyes: "half", brow: [[0, -0.8], [8, 0.3]], arch: 2.8, mouth: "smirk" },
  terrified: { eyes: "terror", brow: [[13, 4.8], [12, 4.4]], arch: 1.6, mouth: "grimaceWide", sweat: true },
  stern: { eyes: "stern", brow: [[-3, -3.8], [-3, -3.8]], arch: 0.6, mouth: "press" },
  sad: { eyes: "sad", brow: [[5, 4.4], [5, 4.2]], arch: 0.4, mouth: "down" },
  plead: { eyes: "blank", brow: [[9, 5], [9, 4.8]], arch: 0.6, mouth: "pursed" },
};
export const EXTRA_EXPRS = Object.keys(EXPR);

// ================================================================ head
function headFrame(P, J) {
  const hd = P.head;
  return { x: J.head.x, y: J.head.y, a: hd.a, b: hd.b, nTop: hd.nTop ?? 2.2, nBot: hd.nBot ?? 2.0, egg: hd.egg ?? 0, rot: J.head.rot, turn: Math.max(-0.75, Math.min(0.75, J.head.turn)) };
}
const headPts = (H, seed) => blob(H.x, H.y, H.a, H.b, { nTop: H.nTop, nBot: H.nBot, egg: H.egg, wob: 0.02, seed: seed + 0.11, n: DET ? 120 : 64 });
function faceFrame(H, P, S, look) {
  const Fc = P.face || {};
  const t = H.turn, at = Math.abs(t), fx = H.x + t * H.a * 0.55, ey = H.y + H.b * (Fc.eyeY ?? 0.05), es = H.a * (Fc.eyeX ?? 0.37);
  const E = [-1, 1].map((side) => {
    const f = clamp01((side * t) / 0.15);
    return { side, f, x: fx + side * es * mixv(1 + at * 0.15, 1 - at * 0.55, f), y: ey + (side < 0 ? 0.6 : -0.5), k: mixv(1.04, 0.84, f) * (Fc.eyeK ?? 1) };
  });
  const d = t >= 0 ? 1 : -1;
  return { H, t, d, fx, ey, E, mx: fx + d * H.a * 0.03, my: H.y + H.b * (Fc.mouthY ?? 0.56), k: H.a * 0.34 * (Fc.mouthK ?? 1), look, fem: P.sex === "f", S };
}
function ears(g, H, seed, P) {
  const t = H.turn, ek = P?.earK ?? 1;
  for (const side of [-1, 1]) {
    const f = clamp01((side * t) / 0.15), hide = clamp01((side * t - 0.35) / 0.4);
    if (hide > 0.95) continue;
    const x = H.x + side * H.a * (mixv(0.95, 0.88, f) - 0.1 * hide), y = H.y + H.b * 0.1, rx = 8 * (1 - 0.4 * hide) * ek, ry = 11 * ek;
    const P = blob(x + side * rx * 0.45, y, rx, ry, { seed: seed + side * 3.1, wob: 0.05, nTop: 2.2, nBot: 1.7, rot: side * 0.18, n: 40 });
    fill(g, P, SKIN); shade(g, P, { color: SKIN, s: 2.2 });
    ink(g, P, { w: LW * 0.66, seed: seed + side * 5.3, pieces: 1 });
    if (DET) brush(g, [[x + side * rx * 0.8, y - ry * 0.5], [x + side * rx * 0.25, y - ry * 0.1], [x + side * rx * 0.4, y + ry * 0.35]], 2, seed + side * 7, [0.3, 0.4]);
  }
}

// ----- hair styles: back(g, H, P, s) is drawn behind the body, front(g, H, P, s, X) over the head
function hairMass(g, P, color, seed, w = 0.66) { fill(g, P, color); shade(g, P, { color, s: 5 }); ink(g, P, { w: LW * w, seed }); }
const HAIR = {
  messy: {
    front(g, H, P, s) {
      const r = rng(s + 5);
      const outer = capOuter(H, PI * 0.97, PI * 2.03, 5, 24, (t) => (Math.floor(t * 24) % 3 === 0 ? 5 + r() * 5 : r() * 2));
      const fy = H.y - H.b * 0.5, R = H.x + H.a, L = H.x - H.a;
      const inner = [[R, H.y - H.b * 0.1], [R - 6, fy + 2], [H.x + 22, fy - 3], [H.x + 14, fy + 7], [H.x + 4, fy - 2], [H.x - 6, fy + 8], [H.x - 16, fy - 1], [H.x - 26, fy + 6], [L + 6, fy + 2], [L, H.y - H.b * 0.08]];
      hairMass(g, wobble(resample([...outer, ...inner], true, 1.5), 0.7, s + 6, true), P.hair, s + 7);
      if (DET) brush(g, [[H.x - 4, H.y - H.b - 3], [H.x + 5, H.y - H.b - 14], [H.x + 14, H.y - H.b - 11]], 3.6, s + 8, [0.2, 0.7]);
    },
  },
  fade: {
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 1.03, PI * 1.97, 3, 20);
      const inner = [[H.x + H.a * 0.97, H.y - H.b * 0.18], [H.x + H.a * 0.74, H.y - H.b * 0.5], [H.x + H.a * 0.3, H.y - H.b * 0.6], [H.x - H.a * 0.3, H.y - H.b * 0.61], [H.x - H.a * 0.74, H.y - H.b * 0.5], [H.x - H.a * 0.97, H.y - H.b * 0.18]];
      hairMass(g, shp([...outer, ...inner], s + 4, 0.5), P.hair, s + 5, 0.5);
    },
  },
  sidePart: {
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.98, PI * 2.02, 6, 24, (t) => 4 * Math.sin(t * PI));
      const inner = [[H.x + H.a, H.y - H.b * 0.12], [H.x + H.a * 0.8, H.y - H.b * 0.55], [H.x + H.a * 0.4, H.y - H.b * 0.72], [H.x - H.a * 0.05, H.y - H.b * 0.6], [H.x - H.a * 0.4, H.y - H.b * 0.66], [H.x - H.a * 0.78, H.y - H.b * 0.5], [H.x - H.a, H.y - H.b * 0.1]];
      hairMass(g, shp([...outer, ...inner], s + 4, 0.6), P.hair, s + 5, 0.68);
      if (DET) brush(g, [[H.x - H.a * 0.38, H.y - H.b - 5], [H.x - H.a * 0.3, H.y - H.b * 0.8]], 1.6, s + 6, [0.2, 0.5], { color: mix(P.hair, PAPER, 0.35) });
    },
  },
  greyShort: {
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.98, PI * 2.02, 4, 22);
      const inner = [[H.x + H.a, H.y - H.b * 0.05], [H.x + H.a * 0.86, H.y - H.b * 0.42], [H.x + H.a * 0.58, H.y - H.b * 0.55], [H.x + H.a * 0.3, H.y - H.b * 0.8], [H.x - H.a * 0.3, H.y - H.b * 0.82], [H.x - H.a * 0.58, H.y - H.b * 0.55], [H.x - H.a * 0.86, H.y - H.b * 0.42], [H.x - H.a, H.y - H.b * 0.05]];
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 7; i++) { const x = H.x - H.a * 0.9 + i * H.a * 0.3; brush(g, [[x, H.y - H.b * 0.95], [x + 4, H.y - H.b * 0.6], [x + 2, H.y - H.b * 0.2]], 1.3, s + 10 + i, [0.3, 0.4], { color: mix(P.hair, INK, 0.45) }); } });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
    },
  },
  bald: {
    front(g, H, P, s) {
      for (const side of [-1, 1]) {
        const f = clamp01((side * H.turn) / 0.3);
        const M = shp([[H.x + side * H.a * 0.88, H.y - H.b * 0.42], [H.x + side * (H.a + 5), H.y - H.b * 0.3], [H.x + side * (H.a + 6), H.y + H.b * 0.0], [H.x + side * (H.a + 2), H.y + H.b * 0.2], [H.x + side * H.a * 0.9, H.y - H.b * 0.05]], s + side * 3, 0.5);
        if (f > 0.9) continue;
        fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 2.5 }); ink(g, M, { w: LW * 0.45, seed: s + side * 4, pieces: 1 });
      }
      if (DET) brush(g, [[H.x - H.a * 0.3, H.y - H.b * 0.88], [H.x, H.y - H.b * 0.95], [H.x + H.a * 0.28, H.y - H.b * 0.88]], 1.3, s + 9, [0.35, 0.35]);
    },
  },
  ponytail: {
    back(g, H, P, s) {
      const x = H.x - H.turn * H.a * 0.4, side = H.turn > 0.2 ? -1 : 1;
      const M = shp([[x + side * H.a * 0.5, H.y - H.b * 0.8], [x + side * H.a * 1.2, H.y - H.b * 0.55], [x + side * H.a * 1.32, H.y + H.b * 0.2], [x + side * H.a * 1.18, H.y + H.b * 1.0], [x + side * H.a * 1.0, H.y + H.b * 0.55], [x + side * H.a * 0.78, H.y - H.b * 0.15]], s + 1, 0.8);
      hairMass(g, M, P.hair, s + 2, 0.62);
      if (DET) brush(g, [[x + side * H.a * 0.95, H.y - H.b * 0.3], [x + side * H.a * 1.15, H.y + H.b * 0.5]], 1.4, s + 3, [0.3, 0.4], { color: mix(P.hair, INK, 0.45) });
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.98, PI * 2.02, 5, 24);
      const inner = [[H.x + H.a, H.y - H.b * 0.05], [H.x + H.a * 0.72, H.y - H.b * 0.5], [H.x + H.a * 0.2, H.y - H.b * 0.66], [H.x - H.a * 0.32, H.y - H.b * 0.63], [H.x - H.a * 0.76, H.y - H.b * 0.45], [H.x - H.a, H.y - H.b * 0.05]];
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 4; i++) brush(g, [[H.x - H.a * 0.6 + i * 18, H.y - H.b * 0.55], [H.x - H.a * 0.3 + i * 16, H.y - H.b * 0.95], [H.x + H.a * 0.4, H.y - H.b * 1.05]], 1.3, s + 10 + i, [0.3, 0.5], { color: mix(P.hair, INK, 0.4) }); });
      ink(g, M, { w: LW * 0.62, seed: s + 5 });
      const tx = H.x - H.turn * H.a * 0.4 + (H.turn > 0.2 ? -1 : 1) * H.a * 0.7;
      fill(g, blob(tx, H.y - H.b * 0.62, 5, 6, { seed: s + 6, wob: 0.06, n: 30 }), "#d9534f");
    },
  },
  afro: {
    back(g, H, P, s, hat) {
      if (hat) return;
      const cx = H.x, cy = H.y - H.b * 0.42, rx = H.a * 1.32, ry = H.b * 1.02, r = rng(s), pts = [];
      for (let i = 0; i < 90; i++) { const t = (i / 90) * PI * 2, R = 1 + 0.07 * Math.abs(Math.sin(t * 7 + r())); pts.push([cx + Math.cos(t) * rx * R, cy + Math.sin(t) * ry * R]); }
      hairMass(g, wobble(pts, 0.6, s + 1, true), P.hair, s + 2, 0.66);
      if (DET) for (let i = 0; i < 9; i++) { const a = r() * PI * 2, d = 0.4 + r() * 0.45; brush(g, [[cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d], [cx + Math.cos(a + 0.3) * rx * d + 3, cy + Math.sin(a + 0.3) * ry * d]], 1.4, s + 20 + i, [0.3, 0.3], { color: mix(P.hair, PAPER, 0.2) }); }
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.97, PI * 2.03, 4, 24);
      const r = rng(s + 3), inner = [];
      for (let i = 0; i <= 10; i++) { const u = 1 - (i / 10) * 2; inner.push([H.x + u * H.a * 1.0, H.y - H.b * (0.48 + 0.16 * (1 - u * u)) + (i % 2 ? 3 : -1) + r()]); }
      hairMass(g, shp([...outer, ...inner], s + 4, 0.6), P.hair, s + 5, 0.6);
    },
  },
  long: {
    back(g, H, P, s) {
      const x = H.x, y = H.y;
      const M = shp([[x - H.a * 0.8, y - H.b * 1.02], [x + H.a * 0.8, y - H.b * 1.02], [x + H.a * 1.12, y - H.b * 0.3], [x + H.a * 1.18, y + H.b * 0.6], [x + H.a * 1.28, y + H.b * 1.6], [x + H.a * 0.6, y + H.b * 1.72], [x - H.a * 0.6, y + H.b * 1.74], [x - H.a * 1.28, y + H.b * 1.6], [x - H.a * 1.18, y + H.b * 0.6], [x - H.a * 1.12, y - H.b * 0.3]], s + 1, 1.1);
      hairMass(g, M, P.hair, s + 2, 0.75);
      if (DET) for (let i = 0; i < 5; i++) brush(g, [[x - H.a * 1.1 + i * H.a * 0.55, y + H.b * 1.55], [x - H.a * 1.12 + i * H.a * 0.55 + 2, y + H.b * 1.76]], 3.4, s + 3 + i, [0.1, 0.8]);
    },
    front(g, H, P, s, X) {
      const part = [X.fx - 2, H.y - H.b - 3];
      for (const side of [-1, 1]) {
        const M = shp([part, [H.x + side * H.a * 0.6, H.y - H.b * 0.98], [H.x + side * (H.a + 6), H.y - H.b * 0.45], [H.x + side * (H.a + 7), H.y + H.b * 0.1], [H.x + side * (H.a + 2), H.y + H.b * 0.6], [H.x + side * (H.a - 6), H.y + H.b * 0.15], [X.fx + side * H.a * 0.5, H.y - H.b * 0.62], [X.fx + side * 8, H.y - H.b * 0.86]], s + side * 3, 0.6);
        hairMass(g, M, P.hair, s + side * 5, 0.6);
      }
    },
  },
  bun: {
    back(g, H, P, s, hat) {
      if (hat) return;
      const bx = H.x - H.turn * H.a * 0.3, by = H.y - H.b * 1.08;
      const M = blob(bx, by, H.a * 0.44, H.a * 0.4, { seed: s + 1, wob: 0.06, n: 48 });
      hairMass(g, M, P.hair, s + 2, 0.62);
      if (DET) brush(g, [[bx - H.a * 0.25, by - 2], [bx, by - H.a * 0.2], [bx + H.a * 0.25, by - 4]], 1.4, s + 3, [0.3, 0.3], { color: mix(P.hair, PAPER, 0.25) });
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.98, PI * 2.02, 3.5, 24);
      const inner = [[H.x + H.a, H.y - H.b * 0.05], [H.x + H.a * 0.74, H.y - H.b * 0.46], [H.x + H.a * 0.25, H.y - H.b * 0.62], [H.x - H.a * 0.25, H.y - H.b * 0.62], [H.x - H.a * 0.74, H.y - H.b * 0.46], [H.x - H.a, H.y - H.b * 0.05]];
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 4; i++) brush(g, [[H.x - H.a * 0.7 + i * 20, H.y - H.b * 0.5], [H.x - H.a * 0.2 + i * 10, H.y - H.b * 1.02]], 1.3, s + 10 + i, [0.3, 0.5], { color: mix(P.hair, PAPER, 0.22) }); });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
    },
  },
  bob: {
    back(g, H, P, s) {
      const x = H.x, y = H.y;
      const M = shp([[x - H.a * 0.8, y - H.b * 1.04], [x + H.a * 0.8, y - H.b * 1.04], [x + H.a * 1.14, y - H.b * 0.3], [x + H.a * 1.2, y + H.b * 0.5], [x + H.a * 0.92, y + H.b * 0.74], [x - H.a * 0.92, y + H.b * 0.74], [x - H.a * 1.2, y + H.b * 0.5], [x - H.a * 1.14, y - H.b * 0.3]], s + 1, 1);
      hairMass(g, M, P.hair, s + 2, 0.7);
    },
    front(g, H, P, s) {
      const part = [H.x + H.a * 0.3, H.y - H.b - 5];
      const M = shp([[H.x - H.a - 9, H.y + H.b * 0.55], [H.x - H.a - 9, H.y - H.b * 0.4], [H.x - H.a * 0.5, H.y - H.b - 8], part, [H.x + H.a * 0.8, H.y - H.b * 0.8], [H.x + H.a + 8, H.y - H.b * 0.3], [H.x + H.a + 9, H.y + H.b * 0.5], [H.x + H.a - 2, H.y + H.b * 0.1], [H.x + H.a * 0.55, H.y - H.b * 0.6], [H.x + H.a * 0.2, H.y - H.b * 0.7], [H.x - H.a * 0.2, H.y - H.b * 0.55], [H.x - H.a * 0.62, H.y - H.b * 0.35], [H.x - H.a * 0.84, H.y + H.b * 0.05], [H.x - H.a * 0.86, H.y + H.b * 0.48]], s + 3, 0.7);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 8; i++) { const o = -14 + i * 4.5; brush(g, [[part[0] - 4, part[1] + 4], [H.x - H.a * 0.3 + o, H.y - H.b * 0.75 + o * 0.3], [H.x - H.a * 0.95 + o * 0.3, H.y + H.b * 0.2], [H.x - H.a * 0.98 + o * 0.2, H.y + H.b * 0.55]], 1.2, s + 10 + i, [0.2, 0.4], { color: mix(P.hair, INK, 0.35) }); } });
      ink(g, M, { w: LW * 0.62, seed: s + 6, gap: 0.05 });
    },
  },
};

// ----- hats (over the hair) and headphones
function peakCap(g, H, O, X, s) {
  const c = O.col, x = H.x, y = H.y, a = H.a, b = H.b;
  const crown = shp([[x - a * 0.98, y - b * 0.62], [x - a * 1.3, y - b * 0.98], [x - a * 1.06, y - b * 1.2], [x + a * 1.06, y - b * 1.2], [x + a * 1.3, y - b * 0.98], [x + a * 0.98, y - b * 0.62]], s + 1, 0.6);
  garment(g, crown, c.cap, s + 1, { w: LW * 0.8, s: 4 });
  const band = shp([[x - a * 0.98, y - b * 0.42], [x + a * 0.98, y - b * 0.42], [x + a * 1.0, y - b * 0.66], [x - a * 1.0, y - b * 0.66]], s + 3, 0.4, true);
  fill(g, band, mix(c.cap, INK, 0.45)); ink(g, band, { w: LW * 0.6, seed: s + 4, pieces: 1 });
  brush(g, [[x - a * 0.9, y - b * 0.47], [x + a * 0.9, y - b * 0.47]], 2.4, s + 5, [0.1, 0.1], { color: c.gold });
  const vis = shp([[x - a * 0.86, y - b * 0.44], [x + a * 0.86, y - b * 0.44], [x + a * 0.7, y - b * 0.3], [x + X.t * a * 0.3, y - b * 0.24], [x - a * 0.7, y - b * 0.3]], s + 6, 0.4);
  fill(g, vis, c.visor); ink(g, vis, { w: LW * 0.6, seed: s + 7, pieces: 1 });
  const ex = x + X.t * a * 0.45, ey = y - b * 0.8; // a plain gold badge, no real insignia
  fill(g, blob(ex, ey, 7, 8, { seed: s + 8, wob: 0.06, n: 36 }), c.gold);
  ink(g, blob(ex, ey, 7, 8, { seed: s + 8, wob: 0.06, n: 36 }), { w: 1.8, seed: s + 9, pieces: 1 });
  if (DET) brush(g, [[ex - 3, ey + 2], [ex, ey - 4], [ex + 3, ey + 2]], 1.3, s + 10, [0.2, 0.2], { color: mix(c.gold, INK, 0.5) });
}
function ballCap(g, H, O, X, s) {
  const c = O.col, x = H.x, y = H.y, a = H.a, b = H.b;
  const dome = shp([...capOuter(H, PI * 0.99, PI * 2.01, 6, 20), [x + a * 1.02, y - b * 0.4], [x - a * 1.02, y - b * 0.4]], s + 1, 0.5);
  garment(g, dome, c.cap, s + 1, { w: LW * 0.8, s: 4 });
  if (DET) { brush(g, [[x + X.t * a * 0.3, y - b - 5], [x + X.t * a * 0.5, y - b * 0.44]], 1.4, s + 2, [0.2, 0.2]); dab(g, x + X.t * a * 0.25, y - b - 6, 3.5, 2.5, mix(c.cap, INK, 0.3), s + 3); }
  const d = X.t >= 0 ? 1 : -1;
  const brim = shp([[x - a * 0.92, y - b * 0.42], [x + a * 0.95, y - b * 0.42], [x + d * a * 0.9, y - b * 0.3], [x + X.t * a * 0.4, y - b * 0.2], [x - d * a * 0.6, y - b * 0.3]], s + 4, 0.4);
  fill(g, brim, mix(c.cap, INK, 0.2)); ink(g, brim, { w: LW * 0.62, seed: s + 5, pieces: 1 });
}
function beanie(g, H, O, X, s) {
  const c = O.col, x = H.x, y = H.y, a = H.a, b = H.b;
  const dome = shp([...capOuter(H, PI * 0.98, PI * 2.02, 7, 20), [x + a * 1.04, y - b * 0.42], [x - a * 1.04, y - b * 0.42]], s + 1, 0.6);
  garment(g, dome, c.hat, s + 1, { w: LW * 0.8, s: 4 });
  const cuff = shp([[x - a * 1.08, y - b * 0.34], [x + a * 1.08, y - b * 0.34], [x + a * 1.08, y - b * 0.64], [x - a * 1.08, y - b * 0.66]], s + 3, 0.5);
  garment(g, cuff, mix(c.hat, INK, 0.12), s + 3, { w: LW * 0.7, s: 3 });
  if (DET) for (let i = -5; i <= 5; i++) brush(g, [[x + i * a * 0.18, y - b * 0.37], [x + i * a * 0.18 + 0.5, y - b * 0.61]], 1.1, s + 10 + i, [0.2, 0.2], { color: mix(c.hat, INK, 0.45) });
  const r = rng(s + 5), pts = [], px = x + X.t * a * 0.2, py = y - b - 14;
  for (let i = 0; i < 40; i++) { const t = (i / 40) * PI * 2, R = 12 * (1 + 0.12 * Math.abs(Math.sin(t * 5 + r()))); pts.push([px + Math.cos(t) * R, py + Math.sin(t) * R]); }
  const pom = wobble(pts, 0.4, s + 6, true);
  fill(g, pom, c.pom); shade(g, pom, { color: c.pom, s: 3 }); ink(g, pom, { w: LW * 0.55, seed: s + 7, pieces: 1 });
}
function headphones(g, H, O, X, s) {
  const c = O.col.phones, band = sides(capOuter(H, PI * 1.05, PI * 1.95, 11, 26), new Array(27).fill(6));
  const BP = [...band.A, ...band.B.slice().reverse()];
  fill(g, BP, c); brush(g, band.A, 2.4, s + 1, [0.1, 0.1]); brush(g, band.B, 2, s + 2, [0.1, 0.1]);
  for (const side of [-1, 1]) {
    const f = clamp01((side * X.t) / 0.2), cx = H.x + side * (H.a + mixv(2, -3, f)), cy = H.y + H.b * 0.08;
    const P = blob(cx, cy, mixv(10, 7, f), 14, { seed: s + 3 + side, wob: 0.04, nTop: 2.4, nBot: 2.2, rot: side * 0.08, n: 40 });
    fill(g, P, c); shade(g, P, { color: c, s: 3 }); ink(g, P, { w: LW * 0.66, seed: s + 5 + side, pieces: 1 });
    if (DET) brush(g, [[cx - side * 4, cy - 9], [cx - side * 6, cy], [cx - side * 4, cy + 9]], 1.8, s + 7 + side, [0.3, 0.3], { color: O.col.print || "#ff5ad8" });
  }
}

// ----- face parts
function eyes(g, X, ex, s, blink) {
  const { H, look, S } = X, dn = S.eyesDown, upk = S.eyesUp;
  for (const e of X.E) {
    const ss = s + e.side * 4.4, rx = 3.6 * e.k, ry = 4.4 * e.k, px = e.x + look * 2.4 + X.t * 0.5;
    let box = [e.x, e.y, rx, ry], amt0 = 0, lid = {};
    let kind = ex.eyes;
    if (dn && kind !== "smile" && kind !== "shock" && !EYES_KEEP5[kind]) kind = "down"; // video 05: shut eyes stay shut
    switch (kind) {
      case "smile":
        brush(g, [[e.x - 5.2, e.y + 1.8], [e.x - 1, e.y - 2.8], [e.x + 5.2, e.y + 1.6]], 2.8, ss, [0.25, 0.25]);
        continue;
      case "half":
        dab(g, px, e.y + 0.6, rx, ry * 0.95, INK, ss, e.side * 0.1);
        amt0 = 0.52; lid = { w: 2.8, tilt: -0.5 };
        break;
      case "down":
        dab(g, e.x + look * 1.5, e.y + 1.6, rx * 0.95, ry * 0.8, INK, ss, e.side * 0.1);
        amt0 = 0.5; lid = { w: 2.6, tilt: 0.4 };
        break;
      case "blank": case "shock": {
        const big = kind === "shock", erx = (big ? 6.6 : 5.4) * e.k, ery = (big ? 7.8 : 6.0) * e.k, ey = e.y - (big ? 2 : 0.5);
        const P = blob(e.x, ey, erx, ery, { seed: ss, wob: 0.05, nTop: 2.1, nBot: 1.9, rot: e.side * 0.08, n: 36 });
        fill(g, P, PAPER); ink(g, P, { w: LW * 0.42, seed: ss + 1, pieces: 1, k: 0.5 });
        dab(g, e.x + look * erx * 0.45 + X.t * 1.2, ey + (upk ? -ery * 0.4 : 0.4), big ? 1.8 : 1.9, big ? 2.1 : 2.2, INK, ss + 2);
        box = [e.x, ey, erx, ery];
        break;
      }
      case "wink": // video 03: the screen-left eye shut as a happy arc, the other a dot
        if (e.side < 0) { brush(g, [[e.x - 5.4 * e.k, e.y + 0.5], [e.x - 0.6, e.y + 3.2 * e.k], [e.x + 5 * e.k, e.y + 0.2]], 2.9, ss, [0.25, 0.25]); brush(g, [[e.x + 4.6 * e.k, e.y], [e.x + 7.5 * e.k, e.y - 2.2]], 1.6, ss + 3, [0.2, 0.6]); continue; }
        dab(g, px, e.y, rx, ry, INK, ss, e.side * 0.1);
        break;
      case "squint": // video 03 grin: dot eye pushed up by the cheek (a lower lid line)
        dab(g, px, e.y - 0.4, rx, ry * 0.92, INK, ss, e.side * 0.1);
        g.save(); trace(g, blob(e.x, e.y, rx + 3, ry + 3, { wob: 0, n: 32 })); g.clip();
        fill(g, [[e.x - rx - 5, e.y + ry * 0.35], [e.x, e.y + ry * 0.05], [e.x + rx + 5, e.y + ry * 0.35], [e.x + rx + 5, e.y + ry + 6], [e.x - rx - 5, e.y + ry + 6]], SKIN);
        g.restore();
        brush(g, [[e.x - rx - 1.5, e.y + ry * 0.55], [e.x, e.y + ry * 0.22], [e.x + rx + 1.5, e.y + ry * 0.55]], 1.8, ss + 6, [0.3, 0.3]);
        break;
      // ---- video 04
      case "squeeze": { // shut tight: > <, tips toward the nose, creases at the outer corner
        const w2 = 5.4 * e.k, h2 = 3.8 * e.k, dx = -e.side;
        brush(g, [[e.x - dx * w2, e.y - h2], [e.x + dx * w2 * 0.75, e.y + 0.4], [e.x - dx * w2, e.y + h2]], 3, ss, [0.2, 0.2]);
        if (DET) { brush(g, [[e.x - dx * (w2 + 2), e.y - h2 - 1], [e.x - dx * (w2 + 5), e.y - h2 - 3]], 1.4, ss + 2, [0.3, 0.5]); brush(g, [[e.x - dx * (w2 + 2), e.y + h2 + 0.5], [e.x - dx * (w2 + 5), e.y + h2 + 2.5]], 1.4, ss + 3, [0.3, 0.5]); }
        continue;
      }
      case "terror": { // eyes wide open, pinprick pupils, a line under each eye
        const erx = 7 * e.k, ery = 8.6 * e.k, ey2 = e.y - 2.2;
        const Pe = blob(e.x, ey2, erx, ery, { seed: ss, wob: 0.07, nTop: 2.1, nBot: 1.9, rot: e.side * 0.1, n: 36 });
        fill(g, Pe, PAPER); ink(g, Pe, { w: LW * 0.42, seed: ss + 1, pieces: 1, k: 0.5 });
        dab(g, e.x + look * erx * 0.35 + X.t * 1.2 - e.side * 0.8, ey2 + 0.6, 1.25, 1.4, INK, ss + 2);
        if (DET) brush(g, [[e.x - erx * 0.75, ey2 + ery + 2.4], [e.x, ey2 + ery + 3.8], [e.x + erx * 0.75, ey2 + ery + 2.4]], 1.2, ss + 3, [0.3, 0.3]);
        box = [e.x, ey2, erx, ery];
        break;
      }
      case "stern": // narrowed under a hard lid sloping down to the nose
        dab(g, px, e.y + 0.8, rx, ry * 0.95, INK, ss, e.side * 0.1);
        amt0 = 0.46; lid = { w: 3.1, tilt: -5.5 };
        break;
      case "sad": // looking down, drooping lids (outer ends low)
        dab(g, e.x + look * 1.5, e.y + 1.4, rx * 0.95, ry * 0.86, INK, ss, e.side * 0.1);
        amt0 = 0.34; lid = { w: 2.4, tilt: 3.4 };
        break;
      case "ew": // the screen-left eye screwed shut, the other narrowed over a pushed-up cheek
        if (e.side < 0) { const w2 = 4.8 * e.k; brush(g, [[e.x - w2, e.y - 1.5], [e.x + w2 * 0.8, e.y + 1], [e.x - w2 * 0.9, e.y + 3.4]], 2.8, ss, [0.2, 0.2]); continue; }
        dab(g, px, e.y + 0.4, rx, ry * 0.9, INK, ss, e.side * 0.1);
        if (DET) brush(g, [[e.x - rx - 1.5, e.y + ry * 0.75], [e.x, e.y + ry * 0.45], [e.x + rx + 1.5, e.y + ry * 0.75]], 1.6, ss + 6, [0.3, 0.3]);
        amt0 = 0.42; lid = { w: 2.8, tilt: -3 };
        break;
      case "shut5": case "shutSad5": case "sleep5": { // video 05: closed eyes (relief: a soft arc; despair: down-turned; asleep: low arc + lash)
        const w2 = 5.2 * e.k, sad = kind === "shutSad5", y0 = e.y + (kind === "sleep5" ? 2 : 0.6);
        brush(g, [[e.x - w2, y0 + (sad ? 2.4 : -0.4)], [e.x, y0 + (sad ? -1.2 : 2.6)], [e.x + w2, y0 + (sad ? 2.4 : -0.4)]], 2.8, ss, [0.25, 0.25]);
        if (DET && kind === "sleep5") brush(g, [[e.x + e.side * w2 * 0.9, y0], [e.x + e.side * (w2 + 2.6), y0 + 2]], 1.4, ss + 3, [0.3, 0.5]);
        continue;
      }
      case "tired5": // video 05: heavy drooping lids, bags under the eyes
        dab(g, px, e.y + 1.4, rx, ry * 0.9, INK, ss, e.side * 0.1);
        if (DET) brush(g, [[e.x - rx - 1, e.y + ry + 2.2], [e.x, e.y + ry + 3.6], [e.x + rx + 1, e.y + ry + 2]], 1.3, ss + 3, [0.3, 0.3]);
        amt0 = 0.6; lid = { w: 2.6, tilt: 2.2 };
        break;
      case "flat5": // video 05 deadpan: level half lids, the pupils still follow look
        dab(g, px, e.y + 0.8, rx, ry * 0.92, INK, ss, e.side * 0.1);
        amt0 = 0.5; lid = { w: 3, tilt: 0 };
        break;
      case "awe6": case "excited6": case "dream6": case "squint6": { const r6 = eyes6(g, X, e, kind, ss, rx, ry, px, upk); if (r6 === "skip") continue; if (r6) { box = r6.box; amt0 = r6.amt0 || 0; lid = r6.lid || {}; } break; } // video 06
      case "aiEye7": eyes7(g, X, e, kind, ss, rx, ry); continue; // video 07
      default: // dot
        dab(g, px, e.y + (upk ? -1.2 : 0), rx, ry, INK, ss, e.side * 0.1);
        if (X.fem && DET) brush(g, [[e.x + e.side * rx * 0.9, e.y - ry * 0.4], [e.x + e.side * (rx + 3.5), e.y - ry * 0.9]], 1.6, ss + 5, [0.1, 0.6]);
    }
    const amt = amt0 + (1 - amt0) * (blink || 0);
    if (amt > 0.02) lidOver(g, e, box[0], box[1], box[2], box[3], amt, ss + 6, lid);
  }
}
function brows(g, X, ex, s, P) {
  const { H } = X;
  for (const e of X.E) {
    const i = e.side < 0 ? 0 : 1, [lift, tilt] = ex.brow[i];
    const len = 0.34 * H.a * mixv(1, 0.82, e.f), by = X.ey - 0.3 * H.b - lift;
    const inner = [e.x - e.side * len * 0.4, by - tilt], outer = [e.x + e.side * len * 0.6, by + tilt * 0.4];
    const mid = [lerp(inner[0], outer[0], 0.45), lerp(inner[1], outer[1], 0.45) - (ex.archs ? ex.archs[i] : ex.arch ?? 1.6)]; // archs: video 05 per-brow arch
    const col = P.hairStyle === "bald" || P.hair === "#ece8e0" ? mix(P.hair, INK, 0.55) : INK;
    brush(g, e.side < 0 ? [outer, mid, inner] : [inner, mid, outer], P.bw * (ex.eyes === "shock" ? 1.1 : 1), s + e.side * 9, e.side < 0 ? [0.55, 0.12] : [0.12, 0.55], { color: col });
  }
}
function nose(g, X, s, P) {
  const { H, fx, ey, d } = X, L = 0.36 * H.b, x = (u) => fx + d * u;
  switch (P.nose) {
    case "button":
      brush(g, [[x(1), ey + L * 0.55], [x(6), ey + L * 0.86], [x(3), ey + L * 1.04], [x(-3), ey + L * 0.98]], 2.9, s, [0.3, 0.35]);
      break;
    case "bulb": {
      const o = 11;
      fill(g, blob(x(o * 0.55), ey + L * 0.92, o * 0.5, L * 0.22, { wob: 0.06, seed: s + 5, n: 32 }), mix(SKIN, BLUSH, 0.35));
      brush(g, [[x(-1), ey - 4], [x(2), ey + L * 0.35], [x(o * 0.6), ey + L * 0.68], [x(o), ey + L * 0.86], [x(o * 0.95), ey + L * 1.04], [x(o * 0.5), ey + L * 1.12], [x(o * 0.1), ey + L * 1.06]], 3.4, s, [0.25, 0.25]);
      brush(g, [[x(o * 0.1), ey + L * 1.06], [x(-o * 0.3), ey + L * 0.98]], 2.2, s + 1, [0.2, 0.5]);
      break;
    }
    case "wide": {
      const fw = 1 - Math.abs(X.t) * 0.8, hw = 8 * fw + 3;
      brush(g, [[x(1), ey + 1], [x(2), ey + L * 0.55]], 2, s + 2, [0.3, 0.5]);
      brush(g, [[fx - hw, ey + L * 0.72], [fx - hw * 0.8, ey + L * 1.0], [fx - hw * 0.25, ey + L * 1.04]], 2.8, s, [0.3, 0.3]);
      brush(g, [[fx + hw * 0.25, ey + L * 1.04], [fx + hw * 0.8, ey + L * 1.0], [fx + hw, ey + L * 0.72]], 2.8, s + 1, [0.3, 0.3]);
      break;
    }
    case "kid": // video 03: a tiny upturned tick
      brush(g, [[x(0), ey + L * 0.62], [x(4), ey + L * 0.84], [x(0.5), ey + L * 0.98]], 2.6, s, [0.3, 0.35]);
      break;
    case "kidBig": // the young boomer: already a bigger round nose
      fill(g, blob(x(1.5), ey + L * 0.84, 6.5, 5, { wob: 0.06, seed: s + 5, n: 32 }), mix(SKIN, BLUSH, 0.28));
      brush(g, [[x(-6), ey + L * 0.8], [x(-1), ey + L * 1.04], [x(5), ey + L * 1.02], [x(8), ey + L * 0.78]], 2.8, s, [0.3, 0.35]);
      break;
    case "kidWide": { // a small wide nose: two little nostril curls
      const hw = 6 * (1 - Math.abs(X.t) * 0.7) + 2;
      brush(g, [[fx - hw, ey + L * 0.72], [fx - hw * 0.7, ey + L * 0.95], [fx - hw * 0.2, ey + L * 0.98]], 2.4, s, [0.3, 0.3]);
      brush(g, [[fx + hw * 0.2, ey + L * 0.98], [fx + hw * 0.7, ey + L * 0.95], [fx + hw, ey + L * 0.72]], 2.4, s + 1, [0.3, 0.3]);
      break;
    }
    default: { // hook
      const o = 8;
      brush(g, [[x(-1), ey - 3], [x(1.5), ey + L * 0.45], [x(o), ey + L * 0.9], [x(o * 0.75), ey + L * 1.04], [x(-2), ey + L * 1.0]], 3.1, s, [0.32, 0.28]);
    }
  }
}
function openMouth(g, X, s, P, o = {}) {
  const { mx, my, k } = X;
  fill(g, P, MOUTH);
  clipTo(g, P, () => {
    if (o.tongue) fill(g, blob(mx, my + k * o.tongue[0], k * o.tongue[1], k * o.tongue[2], { seed: s + 4, wob: 0.05, n: 32 }), TONGUE);
    if (o.teethY != null) fill(g, shp([[mx - k * 1.5, my - k], [mx + k * 1.5, my - k], [mx + k * 1.5, o.teethY - 0.6], [mx - k * 1.5, o.teethY + 0.8]], s + 5, 0.4, true), PAPER);
  });
  ink(g, P, { w: LW * 0.52, seed: s + 8, pieces: 1, k: 0.55, heavy: 1.4 });
}
function mouth(g, X, ex, s) {
  const { mx, my, k, d } = X;
  switch (ex.mouth) {
    case "grimace": { // awkward: wide, tight, clenched teeth
      const P = shp([[mx - k * 0.85, my - 1], [mx - k * 0.2, my - 2.2], [mx + k * 0.5, my - 1.2], [mx + k * 0.9, my - 3.5], [mx + k * 0.7, my + 6], [mx, my + 7], [mx - k * 0.7, my + 5]], s, 0.4);
      fill(g, P, PAPER);
      if (DET) { brush(g, [[mx - k * 0.75, my + 2.4], [mx + k * 0.78, my + 1.6]], 1.4, s + 1, [0.2, 0.2]); for (const u of [-0.4, 0, 0.4]) brush(g, [[mx + u * k, my - 1], [mx + u * k + 0.4, my + 5.5]], 1.1, s + 2 + u, [0.2, 0.2]); }
      ink(g, P, { w: LW * 0.5, seed: s + 3, pieces: 1, k: 0.5 });
      break;
    }
    case "grin": {
      const P = shp([[mx - k * 0.88, my - 4 - d], [mx - k * 0.3, my - 0.6], [mx + k * 0.3, my - 0.9], [mx + k * 0.9, my - 5 + d], [mx + k * 0.52, my + k * 0.42], [mx, my + k * 0.55], [mx - k * 0.52, my + k * 0.38]], s, 0.4);
      openMouth(g, X, s, P, { teethY: my + k * 0.18, tongue: [0.55, 0.42, 0.2] });
      if (DET) for (const side of [-1, 1]) brush(g, [[mx + side * k * 0.96, my - 7.5], [mx + side * k * 1.03, my - 2.5]], 1.6, s + 10 + side, [0.4, 0.4]);
      break;
    }
    case "down":
      brush(g, [[mx - k * 0.42, my + 3.2], [mx - k * 0.05, my + 0.2], [mx + k * 0.4, my + 3.6]], 2.8, s, [0.3, 0.35]);
      break;
    case "line":
      brush(g, [[mx - k * 0.32, my + 1.2], [mx + k * 0.3, my + 1]], 2.6, s, [0.25, 0.25]);
      break;
    case "o":
      openMouth(g, X, s, blob(mx, my + k * 0.42, k * 0.36, k * 0.5, { wob: 0.07, seed: s + 1, nTop: 2, nBot: 2, rot: d * 0.08, n: 40 }), { tongue: [0.72, 0.25, 0.14] });
      break;
    // ---- video 03
    case "smirk": // wink: one corner pulled up
      brush(g, [[mx - k * 0.5, my + 1.5], [mx, my + 2.6], [mx + k * 0.5, my - 0.8], [mx + k * 0.7, my - 3.6]], 2.8, s, [0.3, 0.3]);
      if (DET) brush(g, [[mx + k * 0.78, my - 6], [mx + k * 0.86, my - 1.5]], 1.5, s + 1, [0.4, 0.4]);
      break;
    case "yell": { // a huge open shout: tall rounded mouth, top teeth, tongue
      const P = shp([[mx - k * 1.05, my - k * 0.35], [mx - k * 0.3, my - k * 0.62], [mx + k * 0.4, my - k * 0.58], [mx + k * 1.08, my - k * 0.3], [mx + k * 0.95, my + k * 1.0], [mx + k * 0.3, my + k * 1.62], [mx - k * 0.4, my + k * 1.58], [mx - k * 0.98, my + k * 0.95]], s, 0.5);
      openMouth(g, X, s, P, { teethY: my - k * 0.28, tongue: [1.35, 0.62, 0.36] });
      break;
    }
    case "pursed": // puffed cheeks: a small tight o
      fill(g, blob(mx, my + 2, k * 0.2, k * 0.18, { wob: 0.08, seed: s + 1, n: 28 }), MOUTH);
      ink(g, blob(mx, my + 2, k * 0.24, k * 0.22, { wob: 0.08, seed: s + 2, n: 28 }), { w: LW * 0.46, seed: s + 3, pieces: 1, k: 0.4 });
      break;
    case "teeth": { // big closed grin: a wide smile band of teeth, corners up
      const P = shp([[mx - k * 0.95, my - 4.5 - d], [mx - k * 0.4, my - 0.6], [mx + k * 0.4, my - 0.8], [mx + k * 0.98, my - 5 + d], [mx + k * 0.6, my + k * 0.3], [mx, my + k * 0.4], [mx - k * 0.6, my + k * 0.28]], s, 0.4);
      fill(g, P, PAPER);
      if (DET) { brush(g, [[mx - k * 0.78, my - 1.5], [mx, my + 1.2], [mx + k * 0.8, my - 1.8]], 1.3, s + 1, [0.2, 0.2]); for (const u of [-0.45, 0, 0.45]) brush(g, [[mx + u * k, my - 0.5], [mx + u * k + 0.4, my + k * 0.28]], 1.1, s + 2 + u, [0.2, 0.2]); }
      ink(g, P, { w: LW * 0.5, seed: s + 3, pieces: 1, k: 0.5 });
      if (DET) for (const side of [-1, 1]) brush(g, [[mx + side * k * 1.05, my - 8], [mx + side * k * 1.1, my - 3]], 1.6, s + 10 + side, [0.4, 0.4]);
      break;
    }
    case "grimaceWide": { // uh-oh: wide clenched teeth, corners pulled down
      const P = shp([[mx - k * 1.05, my + 2], [mx - k * 0.4, my - 2.5], [mx + k * 0.4, my - 2.8], [mx + k * 1.05, my + 1.5], [mx + k * 0.8, my + 8], [mx, my + 8.5], [mx - k * 0.8, my + 8.5]], s, 0.4);
      fill(g, P, PAPER);
      if (DET) { brush(g, [[mx - k * 0.95, my + 3.2], [mx + k * 0.95, my + 2.8]], 1.4, s + 1, [0.2, 0.2]); for (const u of [-0.6, -0.2, 0.2, 0.6]) brush(g, [[mx + u * k, my - 2], [mx + u * k + 0.4, my + 7.5]], 1.1, s + 2 + u, [0.2, 0.2]); }
      ink(g, P, { w: LW * 0.52, seed: s + 3, pieces: 1, k: 0.5 });
      break;
    }
    case "chew": { // mouth pushed to one side by a full cheek
      brush(g, [[mx - k * 0.1, my + 1.5], [mx + k * 0.3, my + 2.8], [mx + k * 0.62, my + 0.8]], 2.8, s, [0.3, 0.3]);
      const C = blob(mx + k * 1.05, my - 2, k * 0.42, k * 0.36, { wob: 0.06, seed: s + 4, n: 32 });
      fill(g, C, mix(SKIN, BLUSH, 0.25));
      if (DET) brush(g, [[mx + k * 0.75, my - 7], [mx + k * 1.15, my - 9], [mx + k * 1.45, my - 5]], 1.6, s + 5, [0.3, 0.3]);
      break;
    }
    // ---- video 04
    case "ewTongue": { // "ew": a lopsided grimace with the tongue stuck out
      const Pm = shp([[mx - k * 0.82, my + 1.5], [mx - k * 0.25, my - 1.8], [mx + k * 0.45, my - 0.8], [mx + k * 0.92, my + 3.5], [mx + k * 0.45, my + k * 0.42], [mx - k * 0.3, my + k * 0.45]], s, 0.4);
      fill(g, Pm, MOUTH); ink(g, Pm, { w: LW * 0.5, seed: s + 8, pieces: 1, k: 0.55, heavy: 1.4 });
      const Tg = blob(mx + k * 0.08, my + k * 0.62, k * 0.3, k * 0.36, { seed: s + 4, wob: 0.06, nTop: 2.4, nBot: 1.9, n: 34 });
      fill(g, Tg, TONGUE); ink(g, Tg, { w: LW * 0.42, seed: s + 5, pieces: 1, k: 0.4 });
      if (DET) brush(g, [[mx + k * 0.08, my + k * 0.4], [mx + k * 0.1, my + k * 0.78]], 1.3, s + 6, [0.3, 0.4], { color: mix(TONGUE, INK, 0.4) });
      break;
    }
    case "press": // stern: lips pressed into a flat line, the corners pulled down
      brush(g, [[mx - k * 0.52, my + 3.4], [mx - k * 0.36, my + 1.3], [mx + k * 0.36, my + 1.1], [mx + k * 0.52, my + 3.2]], 2.9, s, [0.22, 0.22]);
      break;
    // ---- video 05
    case "tongue5": { // concentrating: lips shut, the tongue tip poking out of one corner
      brush(g, [[mx - k * 0.45, my + 1.5], [mx + k * 0.05, my + 2.4], [mx + k * 0.36, my + 1.2]], 2.6, s, [0.3, 0.3]);
      const Tg = blob(mx + k * 0.5, my + 3.2, k * 0.2, k * 0.17, { seed: s + 4, wob: 0.06, n: 30, rot: 0.5 });
      fill(g, Tg, TONGUE); ink(g, Tg, { w: LW * 0.38, seed: s + 5, pieces: 1, k: 0.4 });
      break;
    }
    case "wobble5": { // despair: a wavy, down-turned mouth, a little open
      const Pm = shp([[mx - k * 0.55, my + 4.5], [mx - k * 0.25, my + 1.2], [mx, my + 2.2], [mx + k * 0.25, my + 1], [mx + k * 0.56, my + 4.8], [mx + k * 0.2, my + 6], [mx - k * 0.2, my + 6.2]], s, 0.35);
      fill(g, Pm, MOUTH); ink(g, Pm, { w: LW * 0.46, seed: s + 8, pieces: 1, k: 0.5, heavy: 1.4 });
      break;
    }
    case "gape5": { // jaw dropped: a tall open mouth hanging down, the tongue low
      const Pm = shp([[mx - k * 0.42, my - 0.5], [mx, my - 1.6], [mx + k * 0.42, my - 0.4], [mx + k * 0.48, my + k * 0.9], [mx + k * 0.3, my + k * 1.55], [mx, my + k * 1.7], [mx - k * 0.3, my + k * 1.55], [mx - k * 0.48, my + k * 0.9]], s, 0.45);
      openMouth(g, X, s, Pm, { tongue: [1.32, 0.34, 0.2] });
      break;
    }
    case "soft5": // relief / content: a small soft smile
      brush(g, [[mx - k * 0.42, my + 0.4], [mx, my + 3.2], [mx + k * 0.42, my + 0.2]], 2.6, s, [0.3, 0.3]);
      break;
    case "slack5": // asleep: a small slack open mouth
      openMouth(g, X, s, blob(mx + d * 1.5, my + k * 0.3, k * 0.2, k * 0.22, { wob: 0.08, seed: s + 1, n: 30 }), {});
      break;
    case "o6": case "grinOpen6": case "snarl6": case "squig6": case "sly6": case "oSmall6": case "dream6": mouth6(g, X, ex, s); break; // video 06
    case "aiSmile7": case "talk7a": case "talk7b": mouth7(g, X, ex, s); break; // video 07
    default: // flat, a little lift at one corner
      brush(g, [[mx - k * 0.45, my + 1.2], [mx - k * 0.05, my + 1.8], [mx + k * 0.42, my - 0.6]], 2.8, s, [0.3, 0.35]);
  }
}
function beard(g, X, P, s) {
  const { H, mx, my } = X;
  if (P.beard === "stubble") {
    const Bp = shp([[H.x - H.a * 0.98, H.y + H.b * 0.2], [H.x - H.a * 0.7, H.y + H.b * 0.42], [mx - 14, my - 6], [mx + 14, my - 6], [H.x + H.a * 0.7, H.y + H.b * 0.42], [H.x + H.a * 0.98, H.y + H.b * 0.2], [H.x + H.a * 0.9, H.y + H.b * 0.7], [H.x, H.y + H.b * 1.08], [H.x - H.a * 0.9, H.y + H.b * 0.7]], s, 0.6);
    clipTo(g, headPts(H, s - 60), () => fill(g, Bp, mix(SKIN, P.hair, 0.3)));
    fill(g, blob(mx, my + 1, H.a * 0.24, 5, { seed: s + 1, wob: 0.1, n: 30 }), mix(SKIN, P.hair, 0.15));
  } else if (P.beard === "white") {
    const Bp = shp([[H.x - H.a * 0.97, H.y + H.b * 0.22], [H.x - H.a * 0.66, H.y + H.b * 0.5], [mx - 13, my - 4], [mx + 13, my - 4], [H.x + H.a * 0.66, H.y + H.b * 0.5], [H.x + H.a * 0.97, H.y + H.b * 0.22], [H.x + H.a * 0.88, H.y + H.b * 0.8], [H.x + H.a * 0.4, H.y + H.b * 1.16], [H.x, H.y + H.b * 1.24], [H.x - H.a * 0.4, H.y + H.b * 1.16], [H.x - H.a * 0.88, H.y + H.b * 0.8]], s, 0.9);
    fill(g, Bp, P.hair); flatShadow(g, Bp, tone(P.hair), -3.5, -4.5);
    ink(g, Bp, { w: LW * 0.5, seed: s + 2, pieces: 1, k: 0.4 });
    fill(g, blob(mx, my + 2, H.a * 0.2, 3.6, { seed: s + 3, wob: 0.1, n: 30 }), mix(P.skin, MOUTH, 0.5));
  } else if (P.beard === "goatee") { // video 04: a chin tuft (the moustache comes from moustache())
    const Bp = shp([[mx - 10, my + 8], [mx - 3, my + 6], [mx + 3, my + 6], [mx + 10, my + 8], [mx + 8, my + 17], [mx, my + 22], [mx - 8, my + 17]], s, 0.5);
    fill(g, Bp, P.hair); ink(g, Bp, { w: LW * 0.42, seed: s + 2, pieces: 1, k: 0.4 });
  } else if (P.beard === "full") { // video 04: a full short beard along the jaw
    const Bp = shp([[H.x - H.a * 0.98, H.y + H.b * 0.12], [H.x - H.a * 0.74, H.y + H.b * 0.42], [mx - 12, my - 5], [mx + 12, my - 5], [H.x + H.a * 0.74, H.y + H.b * 0.42], [H.x + H.a * 0.98, H.y + H.b * 0.12], [H.x + H.a * 0.9, H.y + H.b * 0.78], [H.x + H.a * 0.45, H.y + H.b * 1.12], [H.x, H.y + H.b * 1.2], [H.x - H.a * 0.45, H.y + H.b * 1.12], [H.x - H.a * 0.9, H.y + H.b * 0.78]], s, 0.8);
    fill(g, Bp, P.hair); flatShadow(g, Bp, tone(P.hair), -3.5, -4.5);
    if (DET) clipTo(g, Bp, () => { for (let i = 0; i < 8; i++) { const u = -0.8 + i * 0.23; brush(g, [[H.x + u * H.a, H.y + H.b * 0.62], [H.x + u * H.a * 0.9, H.y + H.b * 0.98]], 1.2, s + 10 + i, [0.3, 0.3], { color: mix(P.hair, PAPER, 0.2) }); } });
    ink(g, Bp, { w: LW * 0.5, seed: s + 2, pieces: 1, k: 0.4 });
    fill(g, blob(mx, my + 2, H.a * 0.2, 3.6, { seed: s + 3, wob: 0.1, n: 30 }), mix(P.skin, MOUTH, 0.5));
  }
}
function moustache(g, X, P, s) {
  const { mx, my, k } = X;
  if (P.tache) {
    const M = shp([[mx - k * 0.9, my + 1], [mx - k * 0.5, my - 7], [mx, my - 8], [mx + k * 0.5, my - 7], [mx + k * 0.92, my + 1], [mx + k * 0.3, my - 2], [mx, my - 3], [mx - k * 0.3, my - 2]], s, 0.4);
    fill(g, M, mix(P.hair, INK, 0.15)); ink(g, M, { w: LW * 0.45, seed: s + 1, pieces: 1, k: 0.4 });
  } else if (P.beard === "white") {
    const M = shp([[mx - k * 0.9, my + 2], [mx - k * 0.45, my - 7], [mx + k * 0.45, my - 7], [mx + k * 0.92, my + 2], [mx, my - 2]], s, 0.4);
    fill(g, M, P.hair); ink(g, M, { w: LW * 0.4, seed: s + 1, pieces: 1, k: 0.4 });
  } else if (P.beard === "goatee" || P.beard === "full") { // video 04
    const M = shp([[mx - k * 0.85, my + 2], [mx - k * 0.45, my - 6], [mx + k * 0.45, my - 6], [mx + k * 0.88, my + 2], [mx + k * 0.3, my - 1.5], [mx - k * 0.3, my - 1.5]], s, 0.4);
    fill(g, M, P.hair); ink(g, M, { w: LW * 0.4, seed: s + 1, pieces: 1, k: 0.4 });
  }
}
function wrinkles(g, X, P, s) {
  if (!P.wrinkles || !DET) return;
  const { H, E, fx, ey, mx, my } = X;
  brush(g, [[fx - H.a * 0.24, ey - H.b * 0.55], [fx, ey - H.b * 0.58], [fx + H.a * 0.24, ey - H.b * 0.55]], 1.4, s, [0.4, 0.4]);
  if (P.wrinkles > 1) brush(g, [[fx - H.a * 0.16, ey - H.b * 0.66], [fx + H.a * 0.16, ey - H.b * 0.67]], 1.3, s + 1, [0.4, 0.4]);
  for (const e of E) {
    const ox = e.x + e.side * mixv(9, 7, e.f);
    brush(g, [[ox, e.y - 1], [ox + e.side * 4.5, e.y - 3]], 1.2, s + 3 + e.side, [0.3, 0.5]);
    brush(g, [[ox, e.y + 2], [ox + e.side * 4.5, e.y + 4]], 1.2, s + 5 + e.side, [0.3, 0.5]);
  }
  if (P.wrinkles > 1.2) for (const side of [-1, 1]) brush(g, [[mx + side * 15, my - 11], [mx + side * 18, my - 2]], 1.4, s + 8 + side, [0.3, 0.5]);
}
function glasses(g, X, P, s) {
  const { H, E } = X, sq = P.glasses === "square";
  for (const e of E) {
    const rx = (sq ? 9.5 : 8.5) * e.k, ry = (sq ? 7.5 : 8) * e.k;
    const Gp = sq ? shp([[e.x - rx, e.y - ry], [e.x + rx, e.y - ry], [e.x + rx, e.y + ry * 0.9], [e.x - rx, e.y + ry]], s + e.side, 0.3) : blob(e.x, e.y, rx, ry, { seed: s + e.side, wob: 0.04, n: 36 });
    ink(g, Gp, { w: 2.6, seed: s + 3 + e.side, pieces: 1, k: 0.35 });
  }
  const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]], rx = sq ? 9.5 : 8.5;
  brush(g, [[a.x + rx * a.k - 1, a.y - 2], [(a.x + b.x) / 2, a.y - 4], [b.x - rx * b.k + 1, b.y - 2]], 2.2, s + 6, [0.1, 0.1]);
  const far = X.t >= 0 ? a : b;
  brush(g, [[far.x - Math.sign(X.t || 1) * rx * far.k, far.y - 3], [H.x - Math.sign(X.t || 1) * H.a * 0.97, far.y - 5]], 2, s + 7, [0.1, 0.4]);
}

function drawHead(g, P, O, J, S, ex, s, o) {
  const H = headFrame(P, J), hat = O.hat;
  g.save();
  g.translate(H.x, H.y); g.rotate(H.rot); g.translate(-H.x, -H.y);
  ears(g, H, s + 40, P);
  const Hp = headPts(H, s);
  const lit = S.lit && !P.noLit; // video 08: P.noLit = one fixed skin tone
  fill(g, Hp, lit ? tone(SKIN, 0.32) : SKIN);
  if (lit) { // lit by a screen: the front of the face in a cool light tone, the rest in shade (flat, no gradient)
    const X0 = faceFrame(H, P, S, 0);
    clipTo(g, Hp, () => fill(g, blob(X0.fx, H.y + H.b * 0.28, H.a * 0.78, H.b * 0.8, { seed: s + 2, wob: 0.05, n: 48 }), mix(SKIN, LIT, 0.32)));
  } else flatShadow(g, Hp, tone(SKIN), -5, -7);
  ink(g, Hp, { w: LW * 1.04, seed: s + 22, gap: 0.07, dbl: 0.14 });
  const X = faceFrame(H, P, S, o.look ?? S.look ?? 0);
  if (P.beard) beard(g, X, P, s + 140);
  const child = (P.kid ?? 0) >= 0.8;
  if (DET && P.sex === "f" && !child) for (const side of [-1, 1]) fill(g, blob(X.fx + side * H.a * 0.48, X.ey + H.b * 0.3, 0.12 * H.a, 0.07 * H.a, { wob: 0.06, seed: s + 299 + side, n: 28 }), mix(SKIN, BLUSH, 0.35));
  if (child) kidCheeks(g, X, P, ex, s + 290);
  if (ex.rosy && DET) for (const side of [-1, 1]) fill(g, blob(X.fx + side * H.a * 0.5, X.ey + H.b * 0.32, 0.17 * H.a, 0.1 * H.a, { wob: 0.08, seed: s + 297 + side, n: 28 }), mix(SKIN, BLUSH, 0.6));
  // hair over the head (under a hat only the part below the hat band)
  const hs = HAIR[P.hairStyle];
  if (hs?.front) {
    if (hat) { g.save(); g.beginPath(); g.rect(H.x - 300, H.y - H.b * 0.45, 600, 600); g.clip(); hs.front(g, H, P, s + 200, X); g.restore(); }
    else hs.front(g, H, P, s + 200, X);
  }
  eyes(g, X, ex, s + 50, o.blink);
  brows(g, X, ex, s + 60, P);
  nose(g, X, s + 70, P);
  if (ex.puff) puffCheeks(g, X, P, s + 280);
  mouth(g, X, ex, s + 80);
  if (P.lips) lips(g, X, ex, P, s + 85);
  moustache(g, X, P, s + 150);
  wrinkles(g, X, P, s + 160);
  if (P.glasses) glasses(g, X, P, s + 170);
  if (P.chain5) chain5(g, X, P, s + 175); // video 05: the librarian glasses chain
  if (P.earrings) { const ex2 = H.x - X.d * (H.a + 3), ey2 = H.y + H.b * 0.36; fill(g, blob(ex2, ey2, 2.8, 3.2, { seed: s + 180, wob: 0.06, n: 24 }), GOLD); ink(g, blob(ex2, ey2, 2.8, 3.2, { seed: s + 180, wob: 0.06, n: 24 }), { w: 1.4, seed: s + 181, pieces: 1 }); }
  if (ex.sweat && DET) { // one sweat drop at the temple
    const sx = H.x + X.d * H.a * 0.78, sy = H.y - H.b * 0.35, Q = [[sx, sy - 7]];
    for (let i = 0; i <= 10; i++) { const t = -D + 0.75 + (i / 10) * (PI * 2 - 1.5); Q.push([sx + Math.cos(t) * 3.2, sy + Math.sin(t) * 3.2]); }
    const Sd = wobble(smooth(Q, true, 0.8), 0.25, s + 190, true);
    fill(g, Sd, TEAR); ink(g, Sd, { w: 1.5, seed: s + 191, pieces: 1, k: 0.5 });
  }
  if (ex.fx6) fx6(g, X, ex, P, s + 195); // video 06: anger vein, sparkle
  if (ex.fx7 || S.blown7) fx7(g, X, ex, P, s + 196); // video 07: AI glitch ticks, hair blown by the dryer
  if (ex.fx8 || S.fx8) fx8(g, X, ex, P, S, s + 197); // video 08: red face, reading glasses on the nose, gulp
  if (hat === "peakCap") peakCap(g, H, O, X, s + 300);
  else if (hat === "ballcap") ballCap(g, H, O, X, s + 300);
  else if (hat === "beanie") beanie(g, H, O, X, s + 300);
  if (O.phones) headphones(g, H, O, X, s + 320);
  g.restore();
}
/** back hair (behind the body), in the head's frame */
function drawHairBack(g, P, O, J, s) {
  const hs = HAIR[P.hairStyle]; if (!hs?.back) return;
  const H = headFrame(P, J);
  g.save(); g.translate(H.x, H.y); g.rotate(H.rot); g.translate(-H.x, -H.y);
  hs.back(g, H, P, s, O.hat);
  g.restore();
}

// ================================================================ body: legs, torso, arms, props
function legWidths(O, k) {
  const w = O.lower === "leggings" ? [27, 25, 17, 14] : O.lower === "legs" ? [23, 21, 16, 13] : O.lower === "pj" ? [35, 33, 28, 26] : [35, 32, 26, 22];
  return w.map((v) => v * k);
}
function drawLeg(g, L, P, O, J, s) {
  if (LOWER3[O.lower] || O.socks || L.def.foot === "skate") return drawLeg3(g, L, P, O, J, s); // video 03
  const k = J.k, ext = add(L.hip, J.up, 16 * k), path = [ext, L.hip, L.kn, L.an];
  const lower = O.lower, col = lower === "legs" ? SKIN : O.col.pants, ws = legWidths(O, k * (P.limbW ?? 1));
  const poly = limb(g, path, ws, { color: col, seed: s, cuff: lower !== "legs", wash: false });
  if (DET && lower === "pj") clipTo(g, poly, () => { for (let i = -6; i <= 6; i++) { const o = i * 8; brush(g, [add(add(ext, J.rt, o), J.up, 10), add(add(L.an, J.rt, o * 0.8), J.up, -10)], 2, s + 20 + i, [0.05, 0.05], { color: O.col.pattern, jit: 0.1 }); } });
  if (O.name === "general") brush(g, [lerpP(L.hip, L.kn, 0.05).map((v, i) => v + (i ? 0 : L.side * ws[1] * 0.36)), [L.kn[0] + L.side * ws[2] * 0.36, L.kn[1]], [L.an[0] + L.side * ws[3] * 0.34, L.an[1] - 3]], 2.2, s + 30, [0.05, 0.1], { color: O.col.stripe });
  // foot
  const kind = L.def.foot || O.feet, len = (kind === "boot" ? 30 : kind === "bare" ? 27 : 29) * k * (P.footK ?? 1), h = (kind === "sneaker" ? 15 : 12.5) * k * (P.footK ?? 1);
  const fo = { len, h, kind, color: O.col.shoe || PAPER, sole: O.col.sole || "#e0d9c8", seed: s + 40, y: L.sole, tip: L.def.tip || 0 };
  if (L.def.rot) { fo.rot = L.def.rot * L.def.dir; fo.y = L.an[1] + LEN.foot * k * 0.6; }
  shoe(g, L.an[0], L.def.dir, fo);
}
/** torso outline in the local frame (u across, v up the spine): shoulders, chest, waist, hips, hem */
function bodyLocal(P, J, O, o = {}) {
  const k = J.k, SP = LEN.spine * k * (P.spK ?? 1), wk = J.wk, sh = J.sh, b = o.bulk ?? (O.bulk || 0), T = P.tK ?? 1;
  const sw = (P.sw + b + (O.pad ?? 0)) * wk, cw = (P.sw * 0.95 + b) * wk, ww = (P.ww + (P.belly || 0) + b) * wk, hw = (P.hw + b * 0.5) * wk;
  const hem = (o.hem ?? O.hem) * k, nw = 9 * wk * (P.neckW ?? 1) + b * 0.3;
  const half = [[nw, SP + 3 + sh * 0.5], [sw * 0.7, SP + 1 + sh], [sw, SP - 9 * T + sh * 0.6], [cw, SP - 30 * T], [ww, SP * 0.42], [hw, 3], [hw * 1.03, -hem]];
  return { pts: [...half.map(([u, v]) => [-u, v]), [0, -hem - 2], ...half.slice().reverse()], SP, sw, cw, ww, hw, hem, nw };
}
function drawTorso(g, P, O, J, s) {
  const w = W(J), B = bodyLocal(P, J, O), { SP, nw, sw, ww, hw, hem } = B, c = O.col, fu = J.turn * sw * 0.45;
  const toW = (L) => L.map(([u, v]) => w(u, v));
  const body = (col, o = {}) => garment(g, shp(toW(o.pts || B.pts), s + (o.ds || 0), 0.9), col, s + (o.ds || 0), { wash: o.wash ?? true, dbl: DET ? 0.12 : 0 });
  if (TOP3[O.top]) return TOP3[O.top](g, { P, O, J, s, w, B, toW, body, c, fu }); // video 03 tops
  switch (O.top) {
    case "uniform": case "suit": {
      const T = body(c.top);
      // shirt V, tie, lapels
      const V = shp(toW([[fu - nw + 1, SP + 3], [fu + nw - 1, SP + 3], [fu, SP - 40]]), s + 3, 0.3, true);
      fill(g, V, c.shirt);
      const tie = shp(toW([[fu - 3, SP + 1], [fu + 3, SP + 1], [fu + 4.5, SP - 32], [fu, SP - 40], [fu - 4.5, SP - 32]]), s + 4, 0.3, true);
      fill(g, tie, c.tie); if (DET) ink(g, tie, { w: 1.5, seed: s + 5, pieces: 1, k: 0.3 });
      for (const side of [-1, 1]) {
        const lp = shp(toW([[fu + side * (nw - 1), SP + 3], [fu + side * (nw + 5), SP - 6], [fu + side * sw * 0.5, SP - 26], [fu + side * 2, SP - 44], [fu + side * 3, SP - 30]]), s + 6 + side, 0.4, true);
        fill(g, lp, tone(c.top, 0.18)); ink(g, lp, { w: LW * 0.42, seed: s + 8 + side, pieces: 1, k: 0.4 });
      }
      const btn = O.top === "uniform" ? c.gold : INK;
      for (let i = 0; i < (O.top === "uniform" ? 3 : 2); i++) dab(g, ...w(fu + 2, SP - 52 - i * 15), 2.4, 2.4, btn, s + 10 + i);
      if (O.top === "uniform") {
        // shoulder boards, ribbon rack (generic colours) on the left breast (screen right), two plain medals
        for (const side of [-1, 1]) brush(g, toW([[fu * 0.3 + side * (nw + 4), SP + 2], [side * sw * 0.92, SP - 6]]), 4.2, s + 20 + side, [0.1, 0.1], { color: mix(c.top, INK, 0.3) });
        for (const side of [-1, 1]) if (DET) brush(g, toW([[side * (nw + 6), SP - 1], [side * sw * 0.86, SP - 7]]), 1.4, s + 22 + side, [0.1, 0.1], { color: c.gold });
        const RC = ["#c0392b", "#2f5fb3", "#e8c25a", "#2e8b57", "#f4efe6", "#7a2f3a", "#5fa8d3", "#d9534f", "#3a7a3a"];
        const rx0 = fu + 9, rows = 3, cols = 3, rw = 6.5, rh = 4;
        for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
          const u = rx0 + q * rw + (r % 2) * 1.5, v = SP - 26 - r * rh;
          const R = toW([[u, v], [u + rw - 0.6, v], [u + rw - 0.6, v - rh + 0.6], [u, v - rh + 0.6]]);
          fill(g, R, RC[(r * cols + q + P.idx) % RC.length]);
        }
        if (DET) ink(g, toW([[rx0 - 0.5, SP - 25.5], [rx0 + cols * rw + 1.5, SP - 25.5], [rx0 + cols * rw + 1.5, SP - 26 - rows * rh], [rx0 - 0.5, SP - 26 - rows * rh]]), { w: 1.2, seed: s + 30, pieces: 1, k: 0.2 });
        for (let q = 0; q < 2; q++) {
          const u = fu - 26 + q * 9, v = SP - 30;
          fill(g, toW([[u, v], [u + 5, v], [u + 5, v - 8], [u, v - 8]]), RC[(q * 3 + 1) % RC.length]);
          const m = w(u + 2.5, v - 12);
          dab(g, m[0], m[1], 3.6, 3.8, c.gold, s + 31 + q);
          if (DET) ink(g, blob(m[0], m[1], 3.6, 3.8, { seed: s + 31 + q, wob: 0.06, n: 20 }), { w: 1.2, seed: s + 33 + q, pieces: 1 });
        }
        if (DET) for (const side of [-1, 1]) brush(g, toW([[fu + side * sw * 0.32, 14], [fu + side * sw * 0.72, 12]]), 1.6, s + 35 + side, [0.1, 0.1]);
      } else if (DET) { // pocket square
        fill(g, shp(toW([[fu + sw * 0.4, SP - 28], [fu + sw * 0.62, SP - 28], [fu + sw * 0.52, SP - 21]]), s + 36, 0.2, true), PAPER);
      }
      return T;
    }
    case "jersey": {
      const T = body(c.top);
      clipTo(g, T, () => {
        for (const side of [-1, 1]) brush(g, toW([[side * (ww - 4), SP - 22], [side * (hw - 3), -hem + 2]]), 5, s + 3 + side, [0.02, 0.02], { color: c.trim, jit: 0.05 });
      });
      brush(g, toW([[fu - nw - 2, SP + 3], [fu, SP - 15], [fu + nw + 2, SP + 3]]), 4.2, s + 5, [0.1, 0.1], { color: c.trim });
      brush(g, toW([[fu - nw, SP + 2], [fu, SP - 13], [fu + nw, SP + 2]]), 1.6, s + 6, [0.1, 0.1]);
      const [nx, ny] = w(fu * 1.1, SP - 46);
      digits(g, NUMBERS[P.idx % NUMBERS.length], nx, ny, 22 * J.k, c.num, s + 7);
      return T;
    }
    case "tank": {
      body(SKIN, { wash: false, ds: 50 });
      const pts = [[fu - sw * 0.56, SP + 1], [fu - sw * 0.32, SP + 1], [fu - nw * 0.8, SP - 14], [fu, SP - 19], [fu + nw * 0.8, SP - 14], [fu + sw * 0.32, SP + 1], [fu + sw * 0.56, SP + 1], [B.cw * 0.97, SP - 26], [ww, SP * 0.42], [hw, 3], [hw * 1.03, -hem], [0, -hem - 2], [-hw * 1.03, -hem], [-hw, 3], [-ww, SP * 0.42], [-B.cw * 0.97, SP - 26]];
      return garment(g, shp(toW(pts), s + 3, 0.8), c.top, s + 3, { wash: true, dbl: DET ? 0.12 : 0 });
    }
    case "dress": {
      body(SKIN, { wash: false, ds: 50 });
      const pts = [[fu - sw * 0.5, SP + 1], [fu - sw * 0.4, SP + 1], [fu - nw * 0.9, SP - 18], [fu, SP - 22], [fu + nw * 0.9, SP - 18], [fu + sw * 0.4, SP + 1], [fu + sw * 0.5, SP + 1], [B.cw * 0.95, SP - 26], [ww * 0.95, SP * 0.42], [hw, 3], [hw * 1.03, -6], [-hw * 1.03, -6], [-hw, 3], [-ww * 0.95, SP * 0.42], [-B.cw * 0.95, SP - 26]];
      const T = garment(g, shp(toW(pts), s + 3, 0.8), c.dress, s + 3, { wash: true, dbl: DET ? 0.12 : 0 });
      if (DET) brush(g, toW([[-ww * 0.95, SP * 0.4], [fu, SP * 0.36], [ww * 0.95, SP * 0.4]]), 1.6, s + 4, [0.1, 0.1]);
      return T;
    }
    case "pj": {
      const T = body(c.top);
      if (DET) clipTo(g, T, () => { for (let i = -6; i <= 6; i++) brush(g, toW([[i * 8, SP + 6], [i * 8 + 1, -hem - 4]]), 2, s + 20 + i, [0.05, 0.05], { color: c.pattern, jit: 0.1 }); });
      for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 1), SP + 3], [fu + side * (nw + 9), SP - 8], [fu + side * 2, SP - 12]]), s + 3 + side, 0.3, true); fill(g, C, c.trim); ink(g, C, { w: 1.6, seed: s + 5 + side, pieces: 1, k: 0.3 }); }
      brush(g, toW([[fu + 1, SP - 10], [fu + 1.5, -hem]]), 1.8, s + 7, [0.05, 0.1]);
      for (let i = 0; i < 4; i++) dab(g, ...w(fu + 4, SP - 20 - i * 18), 2.2, 2.2, c.trim, s + 8 + i);
      return T;
    }
    case "puffer": {
      const T = body(c.top);
      clipTo(g, T, () => { for (const v of [SP - 22, SP - 46, SP - 70, 4]) brush(g, toW([[-ww - 6, v + 2], [fu, v - 3], [ww + 6, v + 2]]), 1.8, s + 3 + v, [0.1, 0.1], { color: mix(c.top, INK, 0.55) }); });
      brush(g, toW([[fu, SP - 4], [fu + 1, -hem]]), 1.8, s + 8, [0.05, 0.1]);
      // high collar + scarf with a hanging end
      const col = shp(toW([[fu - nw - 7, SP + 13], [fu + nw + 7, SP + 13], [fu + nw + 9, SP - 2], [fu - nw - 9, SP - 2]]), s + 9, 0.5);
      garment(g, col, c.scarf, s + 9, { w: LW * 0.7, s: 3 });
      const end = shp(toW([[fu + nw - 4, SP - 1], [fu + nw + 6, SP - 1], [fu + nw + 8, SP - 40], [fu + nw - 2, SP - 42]]), s + 11, 0.5);
      garment(g, end, c.scarf, s + 11, { w: LW * 0.62, s: 3 });
      if (DET) for (let i = 0; i < 3; i++) brush(g, toW([[fu + nw - 2 + i * 3, SP - 42], [fu + nw - 2 + i * 3, SP - 47]]), 1.6, s + 13 + i, [0.1, 0.5]);
      return T;
    }
    case "shirt": {
      const T = body(c.top);
      if (DET) clipTo(g, T, () => { const r = rng(s + 20); for (let i = 0; i < 26; i++) { const u = -ww + r() * ww * 2, v = -hem + r() * (SP + hem); dab(g, ...w(u, v), 2.4, 2.4, c.pattern, s + 21 + i); } });
      const V = shp(toW([[fu - nw, SP + 3], [fu + nw, SP + 3], [fu, SP - 16]]), s + 3, 0.3, true);
      fill(g, V, tone(SKIN, 0.15));
      for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 1), SP + 4], [fu + side * (nw + 10), SP - 6], [fu + side * 1, SP - 17]]), s + 4 + side, 0.3, true); fill(g, C, c.top); ink(g, C, { w: 1.7, seed: s + 6 + side, pieces: 1, k: 0.3 }); }
      brush(g, toW([[fu, SP - 17], [fu + 1, -hem]]), 1.6, s + 8, [0.05, 0.1]);
      return T;
    }
    case "hoodie": {
      // the hood lies behind the neck: drawn first so the body overlaps its lower edge
      const hood = shp(toW([[fu - nw - 13, SP + 4], [fu - nw - 9, SP + 16], [fu, SP + 12], [fu + nw + 9, SP + 16], [fu + nw + 13, SP + 4]]), s + 2, 0.6);
      garment(g, hood, tone(c.top, 0.12), s + 2, { w: LW * 0.7, s: 3 });
      const T = body(c.top);
      brush(g, toW([[fu - nw - 4, SP + 3], [fu, SP - 6], [fu + nw + 4, SP + 3]]), 2, s + 3, [0.1, 0.1]);
      for (const side of [-1, 1]) brush(g, toW([[fu + side * 4, SP - 4], [fu + side * 5, SP - 26]]), 2.2, s + 4 + side, [0.1, 0.4], { color: PAPER });
      if (DET) brush(g, toW([[fu - ww * 0.7, 6], [fu - ww * 0.6, 26], [fu + ww * 0.6, 26], [fu + ww * 0.7, 6]]), 1.7, s + 6, [0.1, 0.1]);
      return T;
    }
    default: { // tee
      const T = body(c.top);
      brush(g, toW([[fu - nw - 2, SP + 3], [fu, SP - 5], [fu + nw + 2, SP + 3]]), 1.9, s + 3, [0.1, 0.1]);
      if (O.name === "dj") { // a zigzag print (generic)
        brush(g, toW([[fu - 8, SP - 26], [fu + 4, SP - 36], [fu - 4, SP - 42], [fu + 9, SP - 54]]), 4.4, s + 4, [0.1, 0.2], { color: c.print });
      } else if (DET && O.col.print && P.idx % 2 === 0) {
        brush(g, toW([[fu - ww * 0.7, SP - 34], [fu + ww * 0.7, SP - 34]]), 5, s + 5, [0.05, 0.05], { color: c.print, jit: 0.05 });
      }
      return T;
    }
  }
}
function drawSkirt(g, P, O, J, s) {
  const w = W(J), k = J.k, B = bodyLocal(P, J, O), hw = B.hw, L = 58 * k;
  const pts = [[-B.ww * 0.95, 10], [B.ww * 0.95, 10], [hw * 1.05, -4], [hw * 1.45, -L], [hw * 0.5, -L - 3], [-hw * 0.5, -L - 2], [-hw * 1.45, -L + 1], [-hw * 1.05, -4]];
  garment(g, shp(pts.map(([u, v]) => w(u, v)), s, 0.9), O.col.dress, s, { wash: true });
  if (DET) brush(g, [w(-hw * 0.4, -10), w(-hw * 0.6, -L + 4)], 1.5, s + 3, [0.3, 0.4]);
}
function armWidths(O, k) {
  const b = O.top === "puffer" ? 8 : O.top === "uniform" || O.top === "suit" || O.top === "hoodie" ? 2 : (ARM_B3[O.top] ?? 0);
  return [25 + b, 24 + b, 21 + b * 0.9, 18 + b * 0.7].map((v) => v * k);
}
let CUR_V6 = false; // set per drawExtra call (video 06 poses)
function drawArm(g, Ar, P, O, J, s) {
  const k = J.k, d = Ar.def, ext = add(Ar.sh, dirv(d.u), -7 * k), path = [ext, Ar.sh, Ar.el, Ar.wr], ws = armWidths(O, k * (P.armW ?? P.limbW ?? 1));
  let sl = null;
  if (O.sleeves === "long" && CUR_V6) { // video 06: a sharply bent elbow would cross the tube's side lines; round the bend
    const e = Ar.el, a1 = Math.atan2(Ar.sh[1] - e[1], Ar.sh[0] - e[0]), a2 = Math.atan2(Ar.wr[1] - e[1], Ar.wr[0] - e[0]);
    let da = Math.abs(a1 - a2); if (da > Math.PI) da = 2 * Math.PI - da;
    if (da < 1.9) { const k1 = 0.8, e1 = add(e, [Ar.sh[0] - e[0], Ar.sh[1] - e[1]], k1), e2 = add(e, [Ar.wr[0] - e[0], Ar.wr[1] - e[1]], k1), m = [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2]; path.splice(2, 1, e1, m, e2); ws.splice(2, 1, ws[2], ws[2] * 0.97, ws[2] * 0.97); path.splice(3,1, add(m,[m[0]-e[0],m[1]-e[1]],0.0)); }
  }
  if (O.sleeves === "long") {
    sl = (SLEEVE3[O.top] ? limb3 : limb)(g, path, ws, { color: O.top === "flannel" ? O.col.flannel : O.col.top, seed: s, wash: true, cuffColor: O.top === "pj" ? O.col.trim : null, deco: SLEEVE3[O.top] ? sleeveDeco(g, O, J, s, path) : null });
    if (DET && O.top === "puffer") { const { A, B } = sides(path, ws); const n = A.length; for (const t of [0.35, 0.65]) { const i = Math.floor(n * t); brush(g, [A[i], B[i]], 1.6, s + 9 + t, [0.1, 0.1], { color: mix(O.col.top, INK, 0.55) }); } }
  } else {
    limb(g, path, ws.map((v) => v * 0.84), { color: SKIN, seed: s, cuff: false });
    if (O.sleeves === "short") {
      const sp = cutPath(path, O.sleeveLen ?? 0.38);
      sl = (SLEEVE3[O.top] ? limb3 : limb)(g, sp, [ws[0] + 3 + (O.sleeveW ?? 0), ws[1] + 3 + (O.sleeveW ?? 0), ws[2] + 4 + (O.sleeveW ?? 0)].slice(0, sp.length), { color: O.top === "dress" ? O.col.dress : O.top === "crop" ? O.col.crop : O.col.top, seed: s + 5, wash: true, cuffColor: O.top === "jersey" ? O.col.trim : null, deco: SLEEVE3[O.top] ? sleeveDeco(g, O, J, s, sp) : null });
    }
  }
  if (P.spiral) sleeve3(g, Ar, P, O, J, s, path, sl); // video 03: the wrist hair tie
}
function drawHand(g, Ar, P, O, J, s) {
  const d = Ar.def, ang = d.ha ?? d.f;
  hand(g, Ar.wr[0], Ar.wr[1], ang, 12.5 * J.k * (d.hs ?? 1) * (P.handK ?? 1), s, { kind: d.hand || "relax", side: d.side ?? 1, color: O.mittens ? O.col.hat : SKIN });
}

// ----- props (all original, no logos)
function icedCoffee(g, x, y, s, z = 1) { // big clear cup: coffee + ice, dome lid, straw (z = size)
  g.save(); g.translate(x, y); g.scale(z, z); g.translate(-x, -y);
  const cup = shp([[x - 15, y - 26], [x + 15, y - 26], [x + 11, y + 24], [x - 11, y + 24]], s, 0.4, true);
  fill(g, cup, "#e6f0f2");
  clipTo(g, cup, () => {
    fill(g, shp([[x - 16, y - 14], [x + 16, y - 16], [x + 16, y + 30], [x - 16, y + 30]], s + 1, 0.4, true), "#9a6440");
    fill(g, shp([[x - 16, y + 8], [x + 16, y + 6], [x + 16, y + 30], [x - 16, y + 30]], s + 2, 0.4, true), "#7e4e31");
    if (DET) for (const [ix, iy, r] of [[-7, -12, 5], [5, -15, 4.5], [0, -4, 4.2], [8, -2, 3.8]]) { const Q = rotPts([[x + ix - r, y + iy - r], [x + ix + r, y + iy - r], [x + ix + r, y + iy + r], [x + ix - r, y + iy + r]], (ix + iy) * 0.1, x + ix, y + iy); fill(g, shp(Q, s + ix, 0.3, true), "#d2e6ec"); }
  });
  ink(g, cup, { w: LW * 0.55, seed: s + 3, pieces: 1 });
  const lid = blob(x, y - 28, 17, 7, { seed: s + 4, wob: 0.05, nTop: 1.8, nBot: 2.4, n: 36 });
  fill(g, lid, "#f2f7f8"); ink(g, lid, { w: LW * 0.45, seed: s + 5, pieces: 1 });
  brush(g, [[x + 3, y - 32], [x + 7, y - 56]], 5.8, s + 6, [0.02, 0.02]);
  brush(g, [[x + 3, y - 32], [x + 7, y - 56]], 3.4, s + 7, [0.02, 0.02], { color: "#2fb5a5", jit: 0.05 });
  g.restore();
}
function phoneBack(g, x, y, rot, s) { // seen from behind (filming), the screen glow spills around the edge
  const P = rotPts([[x - 9, y - 16], [x + 9, y - 16], [x + 9, y + 16], [x - 9, y + 16]], rot, x, y);
  const glow = rotPts([[x - 12, y - 19], [x + 12, y - 19], [x + 12, y + 19], [x - 12, y + 19]], rot, x, y);
  fill(g, shp(glow, s + 1, 0.6), mix(LIT, "#ffffff", 0.3));
  const ph = shp(P, s, 0.3, true);
  fill(g, ph, "#2c2c34"); ink(g, ph, { w: LW * 0.5, seed: s + 2, pieces: 1 });
  const [cx, cy] = rotPts([[x - 4, y - 10]], rot, x, y)[0];
  dab(g, cx, cy, 2.6, 2.6, "#555a66", s + 3); dab(g, cx, cy, 1.2, 1.2, INK, s + 4);
}
function tablet(g, x, y, s) { // plain tablet seen from the back (no logo), tilted toward the person
  const P = shp([[x - 34, y - 20], [x + 34, y - 20], [x + 32, y + 22], [x - 32, y + 22]], s, 0.4, true);
  fill(g, P, "#8d929c"); shade(g, P, { color: "#8d929c", s: 3 });
  ink(g, P, { w: LW * 0.55, seed: s + 1, pieces: 1 });
  dab(g, x - 26, y - 13, 2.4, 2.4, INK, s + 2);
}
function decks(g, s, c) { // DJ console: front panel, top with two platters and a mixer (generic, no brand)
  const top = shp([[40, 366], [260, 366], [246, 340], [54, 340]], s, 0.4, true);
  const front = shp([[40, 366], [260, 366], [262, 446], [38, 446]], s + 1, 0.4, true);
  fill(g, front, "#2c2b33"); shade(g, front, { color: "#2c2b33", s: 4 });
  if (DET) for (let i = 0; i < 6; i++) dab(g, 70 + i * 32, 400, 3, 3, i % 2 ? "#ff5ad8" : "#5fa8d3", s + 20 + i);
  ink(g, front, { w: LW * 0.8, seed: s + 2 });
  fill(g, top, "#4a4955"); ink(g, top, { w: LW * 0.7, seed: s + 3 });
  for (const px of [96, 204]) {
    const pl = blob(px, 353, 36, 9, { seed: s + px, wob: 0.03, n: 40 });
    fill(g, pl, "#1d1c22"); ink(g, pl, { w: 2.2, seed: s + px + 1, pieces: 1, k: 0.3 });
    fill(g, blob(px, 353, 9, 3, { seed: s + px + 2, wob: 0.04, n: 24 }), c.print || "#ff5ad8");
  }
  const mx = shp([[136, 343], [164, 343], [166, 364], [134, 364]], s + 4, 0.3, true);
  fill(g, mx, "#34333c"); ink(g, mx, { w: 1.8, seed: s + 5, pieces: 1 });
  if (DET) for (let i = 0; i < 3; i++) { dab(g, 143, 347 + i * 6, 2, 1.6, PAPER, s + 6 + i); dab(g, 157, 347 + i * 6, 2, 1.6, PAPER, s + 9 + i); }
}

// ================================================================ back views (video 02: the party crowd seen from behind)
// Poses with `back: true` draw the person from behind: legs, back of the garment (no buttons / lapels / V), the back of
// the head (skull, ears, hair cap down to the nape; long hair, bob, bun, afro and ponytail as seen from behind; bald:
// only the fringe), then the arms; prop "phoneScreen" = the phone held up with its LIT SCREEN toward the viewer.
function drawHeadBack(g, P, O, J, s) {
  const H = { ...headFrame(P, J), turn: 0 }, st = P.hairStyle, hc = P.hair;
  g.save(); g.translate(H.x, H.y); g.rotate(H.rot); g.translate(-H.x, -H.y);
  if (st !== "long" && st !== "bob") ears(g, H, s + 40, P);
  const Hp = headPts(H, s);
  fill(g, Hp, SKIN); flatShadow(g, Hp, tone(SKIN), -5, -7);
  ink(g, Hp, { w: LW * 1.0, seed: s + 22, gap: 0.07 });
  const cap = (nape, lift) => { // hair over the back of the skull (wrapping behind the ears) down to a ragged nape line
    const outer = capOuter(H, PI * 0.86, PI * 2.14, lift, 26), r = rng(s + 7), inner = [];
    for (let i = 0; i <= 8; i++) { const u = 1 - (i / 8) * 2; inner.push([H.x + u * H.a * 1.03, H.y + H.b * (nape - 0.14 * u * u) + (i % 2 ? 2.5 : -1) * (0.5 + r())]); }
    const M = shp([...outer, ...inner], s + 5, 0.6);
    hairMass(g, M, hc, s + 6, 0.62);
    if (DET) clipTo(g, M, () => { for (let i = 0; i < 5; i++) { const x = H.x - H.a * 0.6 + i * H.a * 0.3; brush(g, [[x, H.y - H.b * 0.9], [x + 2, H.y - H.b * 0.3], [x - 1, H.y + H.b * nape * 0.7]], 1.3, s + 30 + i, [0.3, 0.4], { color: mix(hc, INK, 0.4) }); } });
    return M;
  };
  if (st === "bald") { // a thin horseshoe fringe low around the back of the head
    const M = shp([[H.x - H.a * 1.0, H.y - H.b * 0.05], [H.x - H.a * 0.55, H.y + H.b * 0.3], [H.x, H.y + H.b * 0.38], [H.x + H.a * 0.55, H.y + H.b * 0.3], [H.x + H.a * 1.0, H.y - H.b * 0.05], [H.x + H.a * 1.03, H.y + H.b * 0.3], [H.x + H.a * 0.5, H.y + H.b * 0.6], [H.x, H.y + H.b * 0.66], [H.x - H.a * 0.5, H.y + H.b * 0.6], [H.x - H.a * 1.03, H.y + H.b * 0.3]], s + 3, 0.6);
    hairMass(g, M, hc, s + 4, 0.45);
    if (DET) clipTo(g, M, () => { for (let i = 0; i < 9; i++) { const x = H.x - H.a * 0.9 + i * H.a * 0.225; brush(g, [[x, H.y + H.b * 0.1], [x + 1, H.y + H.b * 0.62]], 1.1, s + 12 + i, [0.3, 0.3], { color: mix(hc, INK, 0.3) }); } });
  } else if (st === "afro") {
    HAIR.afro.back(g, H, P, s + 500, null);
  } else if (st === "long" || st === "bob") { // rounded over the skull, falling to the shoulders (long) / the jaw (bob)
    const L = st === "long" ? 1.72 : 0.86, wd = st === "long" ? 1.3 : 1.16, lift = 6;
    const top = capOuter(H, PI * 0.9, PI * 2.1, lift, 26);
    const M = shp([...top, [H.x + H.a * (wd - 0.08), H.y + H.b * 0.7], [H.x + H.a * wd, H.y + H.b * L], [H.x + H.a * 0.5, H.y + H.b * (L + 0.05)], [H.x - H.a * 0.5, H.y + H.b * (L + 0.06)], [H.x - H.a * wd, H.y + H.b * L], [H.x - H.a * (wd - 0.08), H.y + H.b * 0.7]], s + 5, 0.8);
    hairMass(g, M, hc, s + 6, 0.7);
    if (DET) clipTo(g, M, () => { for (let i = 0; i < 6; i++) { const x = H.x - H.a * 0.75 + i * H.a * 0.3; brush(g, [[x, H.y - H.b * 0.8], [x + 2, H.y + H.b * 0.2], [x + (i - 2.5) * 2, H.y + H.b * (L - 0.1)]], 1.3, s + 30 + i, [0.3, 0.4], { color: mix(hc, INK, 0.35) }); } });
    if (DET && st === "long") for (let i = 0; i < 5; i++) brush(g, [[H.x - H.a * 1.1 + i * H.a * 0.55, H.y + H.b * (L - 0.15)], [H.x - H.a * 1.12 + i * H.a * 0.55 + 2, H.y + H.b * (L + 0.04)]], 3.2, s + 40 + i, [0.1, 0.8]);
  } else {
    cap(st === "fade" || st === "greyShort" ? 0.74 : 0.88, st === "fade" ? 2 : 5);
    if (st === "bun") HAIR.bun.back(g, H, P, s + 500, null);
    if (st === "ponytail") { // tied at the back of the crown, hanging down the middle
      const M = shp([[H.x - 7, H.y - H.b * 0.35], [H.x + 7, H.y - H.b * 0.35], [H.x + 11, H.y + H.b * 0.4], [H.x + 6, H.y + H.b * 1.25], [H.x - 2, H.y + H.b * 1.4], [H.x - 9, H.y + H.b * 0.6]], s + 8, 0.8);
      hairMass(g, M, hc, s + 9, 0.6);
      fill(g, blob(H.x, H.y - H.b * 0.32, 7, 4.5, { seed: s + 10, wob: 0.06, n: 30 }), "#d9534f");
    }
  }
  g.restore();
}
function drawTorsoBack(g, P, O, J, s) {
  const w = W(J), B = bodyLocal(P, J, O), { SP, nw, sw, ww, hw, hem } = B, c = O.col;
  const toW = (L) => L.map(([u, v]) => w(u, v));
  if (O.top === "dress" || O.top === "tank") {
    garment(g, shp(toW(B.pts), s + 50, 0.9), SKIN, s + 50, { wash: false });
    const pts = [[-sw * 0.5, SP + 1], [-sw * 0.36, SP + 1], [-nw * 0.9, SP - 9], [0, SP - 11], [nw * 0.9, SP - 9], [sw * 0.36, SP + 1], [sw * 0.5, SP + 1], [B.cw * 0.95, SP - 26], [ww * 0.95, SP * 0.42], [hw, 3], [hw * 1.03, O.top === "dress" ? -6 : -hem], [-hw * 1.03, O.top === "dress" ? -6 : -hem], [-hw, 3], [-ww * 0.95, SP * 0.42], [-B.cw * 0.95, SP - 26]];
    return garment(g, shp(toW(pts), s + 3, 0.8), O.top === "dress" ? c.dress : c.top, s + 3, { wash: true, dbl: DET ? 0.12 : 0 });
  }
  const T = garment(g, shp(toW(B.pts), s, 0.9), c.top, s, { wash: true, dbl: DET ? 0.12 : 0 });
  if (O.top === "shirt" && DET) clipTo(g, T, () => { const r = rng(s + 20); for (let i = 0; i < 26; i++) { const u = -ww + r() * ww * 2, v = -hem + r() * (SP + hem); dab(g, ...w(u, v), 2.4, 2.4, c.pattern, s + 21 + i); } });
  if (O.top === "hoodie") { const hood = shp(toW([[-nw - 13, SP + 6], [nw + 13, SP + 6], [nw + 10, SP - 24], [0, SP - 30], [-nw - 10, SP - 24]]), s + 2, 0.6); garment(g, hood, tone(c.top, 0.12), s + 2, { w: LW * 0.7, s: 3 }); }
  else brush(g, toW([[-nw - 3, SP + 3], [0, SP - 1], [nw + 3, SP + 3]]), O.top === "shirt" ? 3.4 : 2, s + 4, [0.1, 0.1]);
  if (DET && O.top !== "hoodie") brush(g, toW([[0, SP - 6], [0.5, SP * 0.5]]), 1.3, s + 5, [0.2, 0.5], { color: mix(c.top, INK, 0.35) });
  return T;
}
function phoneScreen(g, x, y, rot, s) { // the screen side, held up filming: lit screen with the stage on it, REC dot
  const R = (L) => rotPts(L, rot, x, y);
  const ph = shp(R([[x - 9, y - 16], [x + 9, y - 16], [x + 9, y + 16], [x - 9, y + 16]]), s, 0.3, true);
  fill(g, ph, "#24242c");
  const sc = shp(R([[x - 7, y - 13.5], [x + 7, y - 13.5], [x + 7, y + 13.5], [x - 7, y + 13.5]]), s + 1, 0.15, true);
  fill(g, sc, mix(LIT, "#ffffff", 0.25));
  if (DET) clipTo(g, sc, () => {
    fill(g, shp(R([[x - 8, y - 15], [x + 8, y - 15], [x + 8, y + 1], [x - 8, y + 1]]), s + 2, 0.2, true), "#6a4ad0");
    fill(g, blob(x, y - 1, 6, 4, { seed: s + 3, wob: 0.06, n: 24 }), "#ff8ad8");
    const [dx, dy] = R([[x, y + 1]])[0];
    dab(g, dx, dy, 2, 3.4, INK, s + 4);
    const [rx, ry] = R([[x - 4.5, y - 11]])[0];
    dab(g, rx, ry, 1.3, 1.3, "#e8403a", s + 5);
  });
  ink(g, ph, { w: LW * 0.5, seed: s + 6, pieces: 1 });
}
function drawBack(g, P, O, S, J, s) {
  const order = (S.legOrder || ["L", "R"]).map((q) => J.legs[q === "L" ? 0 : 1]);
  for (const L of order) drawLeg(g, L, P, O, J, s + 600 + L.side * 30);
  if (O.top === "dress") drawSkirt(g, P, O, J, s + 650);
  neck(g, add(J.neckTop, [Math.sin(J.head.rot), -Math.cos(J.head.rot)], 6), add(J.chest, J.up, 2), 17 * J.k * (P.neckW ?? 1), s + 680);
  drawTorsoBack(g, P, O, J, s + 700);
  drawHeadBack(g, P, O, J, s + 900);
  J.arms.forEach((Ar, i) => drawArm(g, Ar, P, O, J, s + 400 + i * 40));
  J.arms.forEach((Ar, i) => drawHand(g, Ar, P, O, J, s + 420 + i * 40));   // the hand is behind the phone
  const R = J.arms[1];
  if (S.prop === "phoneScreen") phoneScreen(g, R.wr[0] - 2, R.wr[1] - 20 * J.k, -0.12, s + 840);
}
/** where a pose's phone sits in the cell (for engine overlays, e.g. a glowing screen quad): centre x / y, phone w / h,
 *  screen w / h (design units) and rotation (canvas radians, + = clockwise); null for poses without a phone */
export function extraPropAt(id, pose = "stand", frame = 0) {
  const P = PEOPLE[id] || PEOPLE[EXTRA_IDS[0]], S = poseOf(pose, frame);
  if (S.prop !== "phone" && S.prop !== "phoneScreen") return null;
  const J = rig(P, S), R = J.arms[1];
  return { x: R.wr[0] - 2, y: R.wr[1] - 20 * J.k, w: 18, h: 32, screenW: 14, screenH: 27, rot: -0.12, back: !!S.back };
}

// ================================================================ video 03 additions
// Kids / teens (child build via KID factors, kh solved from hgt), era outfits (kid62 kid84 kid02 kid17 teen17party
// dad1962 mom1984 mom2002), new hair styles, expressions and v3 poses (IK targets + props drawn with the card: BMX,
// playground ball, jump rope, roller skates, corded controller, beanbag, pillow + phone, popsicle, cordless phone).
// Nothing here runs for the video 01-02 people / outfits / poses (they draw bit-identically).
const SKATE_H = 13, BALL_R = 24, PAD_W = 18, FX = 0.82, MPU0 = 0.0046;
const ARM_B3 = { padBlouse: 3, velour: 2, flannel: 2, bigTee: 0 };
const SLEEVE3 = { stripeTee: 1, flannel: 1, velour: 1 };
const LOWER3 = { rolled: 1, shorts: 1, cargo: 1, skirt: 1, highJeans: 1, lowJeans: 1 };
const WAIST3 = { highJeans: 1 };

/** limb (as limb()) with a decoration step between the paint and the shadow / ink (stripes, checks, socks) */
function limb3(g, path, widths, o = {}) {
  const { color = PAPER, seed = 1, w = LW * 0.8, cuff = true, wash = false, cuffColor = null, deco = null } = o;
  const { A, B } = sides(path, widths);
  const poly = [...A, ...B.slice().reverse()];
  paint(g, poly, color, seed, wash);
  if (deco) clipTo(g, poly, () => deco(poly, A, B));
  shade(g, poly, { color, s: 5 });
  const ax = A.reduce((s, p) => s + p[0] + p[1] * 0.3, 0), bx = B.reduce((s, p) => s + p[0] + p[1] * 0.3, 0), hA = ax > bx;
  brush(g, A, w * (hA ? 1.25 : 0.75), seed + 2, [0.14, 0.12]);
  brush(g, B, w * (hA ? 0.75 : 1.25), seed + 3, [0.14, 0.12]);
  if (cuff) {
    const a = A[A.length - 1], b = B[B.length - 1], m = lerpP(a, b, 0.5), pe = path[path.length - 1], pp = path[path.length - 2];
    const td = [pe[0] - pp[0], pe[1] - pp[1]], tl = Math.hypot(...td) || 1;
    if (cuffColor) brush(g, [a, b], 4, seed + 5, [0.1, 0.1], { color: cuffColor });
    brush(g, [a, [m[0] + (td[0] / tl) * 2.5, m[1] + (td[1] / tl) * 2.5], b], w * 0.85, seed + 4, [0.2, 0.2]);
  }
  return poly;
}
/** garment with a decoration step (clipped) between paint and shadow / ink */
function garment3(g, P, color, seed, deco, o = {}) {
  paint(g, P, color, seed, o.wash ?? true);
  if (deco && (DET || o.always)) clipTo(g, P, () => deco(P));
  shade(g, P, { color, s: o.s ?? 6 });
  ink(g, P, { w: o.w ?? LW, seed: seed + 2, dbl: o.dbl ?? (DET ? 0.12 : 0) });
  return P;
}
/** part of a path between fractions t0..t1 of its length */
function subPath(P, t0, t1) {
  const a = cutPath(P, t1), rev = a.slice().reverse(), L = (Q) => { let s = 0; for (let i = 1; i < Q.length; i++) s += dist(Q[i - 1], Q[i]); return s; };
  const tot = L(P) * t1 || 1, keep = (t1 - t0) * L(P) / tot;
  return cutPath(rev, Math.min(1, keep)).reverse();
}

// ---------------------------------------------------------------- hair styles
Object.assign(HAIR, {
  crew: { // 1962 boy: short crew cut with a little waxed front flick
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.99, PI * 2.01, 4.5, 26);
      const fy = H.y - H.b * 0.56;
      const inner = [[H.x + H.a, H.y - H.b * 0.12], [H.x + H.a * 0.86, H.y - H.b * 0.44], [H.x + H.a * 0.5, fy], [H.x + 9, fy - 4], [H.x - 2, fy + 1], [H.x - H.a * 0.5, fy + 2], [H.x - H.a * 0.86, H.y - H.b * 0.44], [H.x - H.a, H.y - H.b * 0.12]];
      const M = shp([...outer, ...inner], s + 4, 0.5);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 15; i++) { const u = -0.95 + i * 0.135; brush(g, [[H.x + u * H.a, H.y - H.b * 1.06], [H.x + u * H.a * 0.97, H.y - H.b * 0.74]], 1.2, s + 10 + i, [0.3, 0.3], { color: mix(P.hair, INK, 0.42) }); } });
      ink(g, M, { w: LW * 0.58, seed: s + 5 });
      if (DET) brush(g, [[H.x - 7, fy - 1], [H.x + 1, fy - 12], [H.x + 11, fy - 9]], 3.2, s + 8, [0.2, 0.6], { color: mix(P.hair, INK, 0.6) });
    },
  },
  sidePony: { // 1984 girl: side-swept fringe, ponytail high on the side with a scrunchie
    back(g, H, P, s) {
      const sd = H.turn < -0.2 ? -1 : 1, tx = H.x + sd * H.a * 0.8, ty = H.y - H.b * 0.66;
      const M = shp([[tx - sd * 8, ty - 4], [tx + sd * 12, ty - 12], [tx + sd * 30, ty - 4], [tx + sd * 40, ty + 20], [tx + sd * 37, ty + 50], [tx + sd * 26, ty + 74], [tx + sd * 22, ty + 48], [tx + sd * 14, ty + 22], [tx - sd * 2, ty + 10]], s + 1, 0.9);
      hairMass(g, M, P.hair, s + 2, 0.66);
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 4; i++) brush(g, [[tx + sd * (6 + i * 6), ty - 4], [tx + sd * (22 + i * 4), ty + 22], [tx + sd * (18 + i * 5), ty + 62]], 1.3, s + 3 + i, [0.3, 0.4], { color: mix(P.hair, INK, 0.45) }); });
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.98, PI * 2.02, 5, 24);
      const fy = H.y - H.b * 0.42;
      const inner = [[H.x + H.a, H.y - H.b * 0.05], [H.x + H.a * 0.82, H.y - H.b * 0.5], [H.x + H.a * 0.42, H.y - H.b * 0.66], [H.x + H.a * 0.1, fy - 8], [H.x - H.a * 0.3, fy - 1], [H.x - H.a * 0.66, fy + 5], [H.x - H.a * 0.92, H.y - H.b * 0.12], [H.x - H.a, H.y + H.b * 0.08]];
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 5; i++) brush(g, [[H.x + H.a * 0.5 - i * 4, H.y - H.b * 0.98], [H.x - H.a * 0.1 - i * 9, H.y - H.b * 0.62], [H.x - H.a * 0.55 - i * 8, H.y - H.b * 0.38]], 1.3, s + 10 + i, [0.3, 0.5], { color: mix(P.hair, INK, 0.4) }); });
      ink(g, M, { w: LW * 0.62, seed: s + 5 });
      const sd = H.turn < -0.2 ? -1 : 1, tx = H.x + sd * H.a * 0.8, ty = H.y - H.b * 0.66, r = rng(s + 7), pts = [];
      for (let i = 0; i < 44; i++) { const t = (i / 44) * PI * 2, R = 1 + 0.16 * Math.abs(Math.sin(t * 4 + r())); pts.push([tx + Math.cos(t) * 9 * R, ty + Math.sin(t) * 7.5 * R]); }
      const Sc = wobble(pts, 0.4, s + 8, true);
      fill(g, Sc, P.scrunchie || "#ff5fa8"); shade(g, Sc, { color: P.scrunchie || "#ff5fa8", s: 2.5 });
      ink(g, Sc, { w: LW * 0.5, seed: s + 9, pieces: 1 });
      if (DET) for (let i = 0; i < 3; i++) brush(g, [[tx - 6 + i * 6, ty - 5], [tx - 4 + i * 6, ty + 4]], 1.1, s + 11 + i, [0.3, 0.3]);
    },
  },
  spiky: { // 2002 boy: gelled spikes on top and a spiky fringe
    front(g, H, P, s) {
      const N = 8, outer = [];
      for (let i = 0; i <= N * 4; i++) {
        const t = i / (N * 4), ang = PI * 0.98 + PI * 1.04 * t, fr = (t * N + 0.5) % 1, sp = 1 - Math.abs(2 * fr - 1), top = Math.max(0, -Math.sin(ang));
        const L = 4 + sp * (3 + 12 * top * top);
        outer.push([H.x + (H.a + L) * Math.cos(ang), H.y + (H.b + L) * Math.sin(ang)]);
      }
      const fy = H.y - H.b * 0.5, inner = [[H.x + H.a, H.y - H.b * 0.1], [H.x + H.a * 0.8, fy + 2]];
      for (let i = 0; i <= 6; i++) { const u = 0.62 - i * 0.2; inner.push([H.x + u * H.a, fy + (i % 2 ? 9 : -2)]); }
      inner.push([H.x - H.a * 0.84, fy + 4], [H.x - H.a, H.y - H.b * 0.1]);
      const M = wobble(resample([...outer, ...inner], true, 1.5), 0.5, s + 4, true);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 6; i++) { const u = -0.7 + i * 0.28; brush(g, [[H.x + u * H.a, H.y - H.b * 0.55], [H.x + u * H.a * 1.05, H.y - H.b - 8]], 1.3, s + 10 + i, [0.3, 0.2], { color: mix(P.hair, INK, 0.45) }); } });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
    },
  },
  pigtails: { // centre part, two bunches at the sides with bobbles
    back(g, H, P, s) {
      for (const sd of [-1, 1]) {
        const rx = H.x + sd * H.a * 0.92, ry = H.y - H.b * 0.12;
        const M = shp([[rx - sd * 2, ry - 10], [rx + sd * 16, ry - 14], [rx + sd * 30, ry - 4], [rx + sd * 34, ry + 18], [rx + sd * 28, ry + 40], [rx + sd * 20, ry + 30], [rx + sd * 12, ry + 14], [rx - sd * 2, ry + 8]], s + 1 + sd, 0.8);
        hairMass(g, M, P.hair, s + 2 + sd, 0.64);
        if (DET) brush(g, [[rx + sd * 12, ry - 6], [rx + sd * 26, ry + 10], [rx + sd * 26, ry + 30]], 1.3, s + 4 + sd, [0.3, 0.4], { color: mix(P.hair, INK, 0.45) });
      }
    },
    front(g, H, P, s, X) {
      const outer = capOuter(H, PI * 0.97, PI * 2.03, 4, 24), part = X.fx;
      const inner = [[H.x + H.a, H.y + H.b * 0.0], [H.x + H.a * 0.8, H.y - H.b * 0.45], [part + H.a * 0.35, H.y - H.b * 0.62], [part + 2, H.y - H.b * 0.86], [part - 2, H.y - H.b * 0.86], [part - H.a * 0.35, H.y - H.b * 0.62], [H.x - H.a * 0.8, H.y - H.b * 0.45], [H.x - H.a, H.y + H.b * 0.0]];
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) brush(g, [[part + sd * 3, H.y - H.b - 2], [part + sd * (12 + i * 9), H.y - H.b * 0.8], [H.x + sd * H.a * (0.8 + i * 0.06), H.y - H.b * 0.3]], 1.2, s + 10 + i + sd * 5, [0.3, 0.4], { color: mix(P.hair, INK, 0.4) }); });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
      for (const sd of [-1, 1]) { const bx = H.x + sd * (H.a + 3), by = H.y - H.b * 0.14; dab(g, bx, by, 5.5, 6.5, P.ties || "#3fa9e0", s + 20 + sd); ink(g, blob(bx, by, 5.5, 6.5, { wob: 0.06, seed: s + 20 + sd, n: 30 }), { w: 1.6, seed: s + 22 + sd, pieces: 1 }); }
    },
  },
  perm: { // big 80s perm: a curly cloud wider than the head, curly bangs
    back(g, H, P, s, hat) {
      if (hat) return;
      const cx = H.x, cy = H.y - H.b * 0.08, rx = H.a * 1.5, ry = H.b * 1.14, r = rng(s), pts = [];
      for (let i = 0; i < 110; i++) { const t = (i / 110) * PI * 2, R = 1 + 0.06 * Math.abs(Math.sin(t * 9 + r())); pts.push([cx + Math.cos(t) * rx * R, Math.min(H.y + H.b * 0.95, cy + Math.sin(t) * ry * R)]); }
      const M = wobble(pts, 0.8, s + 1, true);
      hairMass(g, M, P.hair, s + 2, 0.7);
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 22; i++) { const a = r() * PI * 2, d = 0.3 + r() * 0.62, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d; brush(g, [[x - 3, y - 2], [x, y - 4], [x + 3, y - 1], [x + 1, y + 2]], 1.4, s + 20 + i, [0.3, 0.3], { color: mix(P.hair, INK, 0.45) }); } });
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.95, PI * 2.05, 7, 26, (t) => 3 * Math.abs(Math.sin(t * PI * 6)));
      const inner = [[H.x + H.a * 1.04, H.y - H.b * 0.05]];
      for (let i = 0; i <= 8; i++) { const u = 0.92 - i * 0.23; inner.push([H.x + u * H.a, H.y - H.b * (0.42 + 0.12 * (1 - u * u)) + (i % 2 ? 6 : -2)]); }
      inner.push([H.x - H.a * 1.04, H.y - H.b * 0.05]);
      const M = shp([...outer, ...inner], s + 4, 0.7);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { const r = rng(s + 9); for (let i = 0; i < 9; i++) { const x = H.x - H.a * 0.8 + i * H.a * 0.2, y = H.y - H.b * (0.62 + r() * 0.3); brush(g, [[x - 3, y], [x, y - 3], [x + 3, y]], 1.3, s + 12 + i, [0.3, 0.3], { color: mix(P.hair, INK, 0.45) }); } });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
    },
  },
  bangsBob: { // straight bob to the jaw with blunt bangs
    back(g, H, P, s) {
      const x = H.x, y = H.y;
      const M = shp([[x - H.a * 0.8, y - H.b * 1.04], [x + H.a * 0.8, y - H.b * 1.04], [x + H.a * 1.14, y - H.b * 0.3], [x + H.a * 1.18, y + H.b * 0.5], [x + H.a * 1.08, y + H.b * 0.7], [x - H.a * 1.08, y + H.b * 0.7], [x - H.a * 1.18, y + H.b * 0.5], [x - H.a * 1.14, y - H.b * 0.3]], s + 1, 0.8);
      hairMass(g, M, P.hair, s + 2, 0.7);
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.93, PI * 2.07, 6, 26);
      const by = H.y - H.b * 0.3;
      const M = shp([...outer, [H.x + H.a + 6, H.y + H.b * 0.6], [H.x + H.a * 0.78, H.y + H.b * 0.62], [H.x + H.a * 0.76, by + 1], [H.x + H.a * 0.3, by + 2], [H.x - H.a * 0.3, by + 1], [H.x - H.a * 0.76, by + 2], [H.x - H.a * 0.78, H.y + H.b * 0.62], [H.x - H.a - 6, H.y + H.b * 0.6]], s + 4, 0.5);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 7; i++) { const u = -0.7 + i * 0.23; brush(g, [[H.x + u * H.a * 0.8, H.y - H.b * 0.95], [H.x + u * H.a, by + 1]], 1.2, s + 10 + i, [0.3, 0.2], { color: mix(P.hair, PAPER, 0.22) }); } });
      ink(g, M, { w: LW * 0.62, seed: s + 5 });
    },
  },
  puffs: { // two afro puffs with bobbles
    back(g, H, P, s, hat) {
      if (hat) return;
      for (const sd of [-1, 1]) {
        const cx = H.x + sd * H.a * 0.74, cy = H.y - H.b * 0.95, r = rng(s + sd), pts = [], R0 = H.a * 0.5;
        for (let i = 0; i < 60; i++) { const t = (i / 60) * PI * 2, R = R0 * (1 + 0.08 * Math.abs(Math.sin(t * 6 + r()))); pts.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R * 0.92]); }
        hairMass(g, wobble(pts, 0.5, s + 2 + sd, true), P.hair, s + 3 + sd, 0.62);
        if (DET) for (let i = 0; i < 4; i++) { const a = r() * PI * 2, d = r() * 0.6; brush(g, [[cx + Math.cos(a) * R0 * d, cy + Math.sin(a) * R0 * d], [cx + Math.cos(a) * R0 * d + 3, cy + Math.sin(a) * R0 * d - 1]], 1.3, s + 6 + i + sd, [0.3, 0.3], { color: mix(P.hair, PAPER, 0.25) }); }
      }
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.99, PI * 2.01, 3, 24);
      const inner = [[H.x + H.a, H.y - H.b * 0.08], [H.x + H.a * 0.76, H.y - H.b * 0.48], [H.x + H.a * 0.3, H.y - H.b * 0.62], [H.x - H.a * 0.3, H.y - H.b * 0.62], [H.x - H.a * 0.76, H.y - H.b * 0.48], [H.x - H.a, H.y - H.b * 0.08]];
      hairMass(g, shp([...outer, ...inner], s + 4, 0.5), P.hair, s + 5, 0.55);
      for (const sd of [-1, 1]) { const bx = H.x + sd * H.a * 0.62, by = H.y - H.b * 0.98; const T = blob(bx, by, 6, 4, { wob: 0.06, seed: s + 20 + sd, rot: sd * 0.5, n: 30 }); fill(g, T, P.ties || "#ffd23a"); ink(g, T, { w: 1.6, seed: s + 22 + sd, pieces: 1 }); }
    },
  },
  flattop: { // 1962 dad: a flat-top, short sides
    front(g, H, P, s) {
      const top = H.y - H.b - 15;
      const M = shp([[H.x - H.a * 1.02, H.y - H.b * 0.1], [H.x - H.a * 1.05, H.y - H.b * 0.62], [H.x - H.a * 0.9, top + 6], [H.x - H.a * 0.5, top + 1], [H.x + H.a * 0.5, top], [H.x + H.a * 0.9, top + 5], [H.x + H.a * 1.05, H.y - H.b * 0.62], [H.x + H.a * 1.02, H.y - H.b * 0.1],
        [H.x + H.a * 0.9, H.y - H.b * 0.42], [H.x + H.a * 0.5, H.y - H.b * 0.62], [H.x, H.y - H.b * 0.65], [H.x - H.a * 0.5, H.y - H.b * 0.62], [H.x - H.a * 0.9, H.y - H.b * 0.42]], s + 4, 0.4, true);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 16; i++) { const u = -0.9 + i * 0.12; brush(g, [[H.x + u * H.a, top - 1], [H.x + u * H.a, top + 12]], 1.1, s + 10 + i, [0.2, 0.4], { color: mix(P.hair, INK, 0.45) }); } });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
    },
  },
  flip: { // 2002 mom: shoulder-length, ends flipped out, chunky highlights, side part
    back(g, H, P, s) {
      const x = H.x, y = H.y;
      const M = shp([[x - H.a * 0.8, y - H.b * 1.04], [x + H.a * 0.8, y - H.b * 1.04], [x + H.a * 1.14, y - H.b * 0.3], [x + H.a * 1.12, y + H.b * 0.62], [x + H.a * 1.44, y + H.b * 0.98], [x + H.a * 1.1, y + H.b * 0.96], [x - H.a * 1.1, y + H.b * 0.96], [x - H.a * 1.44, y + H.b * 0.98], [x - H.a * 1.12, y + H.b * 0.62], [x - H.a * 1.14, y - H.b * 0.3]], s + 1, 0.9);
      hairMass(g, M, P.hair, s + 2, 0.7);
      if (DET && P.hair2) clipTo(g, M, () => { for (const u of [-1.0, 1.02]) brush(g, [[x + u * H.a * 0.9, y - H.b * 0.6], [x + u * H.a * 1.08, y + H.b * 0.3], [x + u * H.a * 1.28, y + H.b * 0.92]], 5, s + 3 + u, [0.2, 0.3], { color: P.hair2 }); });
    },
    front(g, H, P, s, X) {
      const part = [H.x + H.a * 0.35, H.y - H.b - 4];
      for (const sd of [-1, 1]) {
        const big = sd < 0;
        const M = shp([part, [H.x + sd * H.a * (big ? 0.55 : 0.75), H.y - H.b * 0.98], [H.x + sd * (H.a + 7), H.y - H.b * 0.45], [H.x + sd * (H.a + 8), H.y + H.b * 0.3], [H.x + sd * (H.a + 16), H.y + H.b * 0.72], [H.x + sd * (H.a - 3), H.y + H.b * 0.62], [H.x + sd * (H.a - 8), H.y + H.b * 0.1], [H.x + sd * H.a * 0.55, H.y - H.b * (big ? 0.5 : 0.62)], [part[0] + sd * (big ? 26 : 6), H.y - H.b * (big ? 0.6 : 0.82)]], s + sd * 3, 0.6);
        fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
        if (DET && P.hair2) clipTo(g, M, () => { for (let i = 0; i < 2; i++) brush(g, [[part[0] - sd * 2 - i * 8 * sd * -1, part[1] + 4], [H.x + sd * H.a * (0.6 + i * 0.25), H.y - H.b * 0.5], [H.x + sd * (H.a + 4 + i * 4), H.y + H.b * 0.4]], 4.6, s + 20 + i + sd * 4, [0.2, 0.3], { color: P.hair2 }); });
        ink(g, M, { w: LW * 0.6, seed: s + 7 + sd });
      }
    },
  },
});

// ---------------------------------------------------------------- face extras
/** children: round blush, cheek curves, freckles */
function kidCheeks(g, X, P, ex, s) {
  if (!DET) { for (const side of [-1, 1]) fill(g, blob(X.fx + side * X.H.a * 0.5, X.ey + X.H.b * 0.32, 0.15 * X.H.a, 0.09 * X.H.a, { wob: 0.06, seed: s + side, n: 24 }), mix(SKIN, BLUSH, 0.45)); return; }
  const { H, fx, ey } = X, r = rng(s + 1);
  for (const side of [-1, 1]) {
    const f = clamp01((side * X.t) / 0.3), cx = fx + side * H.a * mixv(0.5, 0.4, f), cy = ey + H.b * 0.3;
    fill(g, blob(cx, cy, 0.15 * H.a * mixv(1, 0.8, f), 0.09 * H.a, { wob: 0.06, seed: s + 3 + side, n: 30 }), mix(SKIN, BLUSH, 0.42));
    if (P.freckles) for (let i = 0; i < 4; i++) dab(g, cx + (r() - 0.5) * 12 - side * 2, cy - 3 + (r() - 0.5) * 6, 1.3, 1.2, mix(SKIN, "#7a3e22", 0.5), s + 10 + i + side * 7);
    if (!ex.puff && ex.eyes !== "shock" && ex.mouth !== "yell" && f < 0.6) brush(g, [[cx + side * 7, cy - 5], [cx + side * 10, cy + 1], [cx + side * 7, cy + 7]], 1.6, s + 20 + side, [0.4, 0.4]);
  }
}
/** puffed cheeks (whistling / holding breath): two skin balloons swelling past the jaw line */
function puffCheeks(g, X, P, s) {
  const { H, fx, ey } = X;
  for (const side of [-1, 1]) {
    const f = clamp01((side * X.t) / 0.3), cx = fx + side * H.a * mixv(0.74, 0.6, f), cy = ey + H.b * 0.42, rx = H.a * 0.4, ry = H.b * 0.34;
    const C = blob(cx, cy, rx, ry, { wob: 0.05, seed: s + side, nTop: 2, nBot: 2.2, n: 48 });
    fill(g, C, SKIN);
    fill(g, blob(cx + side * 2, cy + 2, rx * 0.55, ry * 0.45, { wob: 0.06, seed: s + 4 + side, n: 30 }), mix(SKIN, BLUSH, 0.5));
    const arc = C.filter((p) => side * (p[0] - cx) > -rx * 0.15 && p[1] > cy - ry * 0.9);
    if (arc.length > 3) { const i0 = arc.reduce((bi, p, i) => (p[1] < arc[bi][1] ? i : bi), 0); brush(g, [...arc.slice(i0), ...arc.slice(0, i0)], LW * 0.85, s + 8 + side, [0.2, 0.25]); }
    if (DET) brush(g, [[cx - side * rx * 0.1, cy - ry * 0.55], [cx + side * rx * 0.25, cy - ry * 0.7]], 1.4, s + 12 + side, [0.3, 0.3]);
  }
}
/** lipstick (mom 1984) under closed mouth lines */
function lips(g, X, ex, P, s) {
  if (!["flat", "line", "down", "smirk"].includes(ex.mouth)) return;
  const { mx, my, k } = X;
  fill(g, blob(mx, my + 4, k * 0.34, 2.6, { wob: 0.08, seed: s, n: 28 }), P.lips);
}

// ---------------------------------------------------------------- shoes: canvas sneakers, quad roller skates
function shoe3(g, ax, dir, o) {
  const { len = 26, h = 13, kind, seed = 1, color = PAPER, sole: soleC = "#e0d9c8", y = SOLE } = o;
  const X = (u) => ax + dir * u * len;
  if (kind === "canvas") { // low canvas sneaker: coloured upper, white rubber toe cap + sole band, laces
    const top = h * 0.82;
    const P = shp([[X(-0.36), y - 1], [X(0.1), y + 0.5], [X(0.66), y - 0.5], [X(0.78), y - h * 0.34], [X(0.62), y - h * 0.62], [X(0.26), y - top], [X(-0.02), y - top * 1.05], [X(-0.3), y - top], [X(-0.4), y - h * 0.5]], seed, 0.5);
    fill(g, P, color); shade(g, P, { color, s: 3 });
    clipTo(g, P, () => {
      fill(g, shp([[X(0.42), y + 2], [X(0.85), y + 2], [X(0.85), y - h * 0.8], [X(0.5), y - h * 0.5], [X(0.42), y - h * 0.2]], seed + 1, 0.3), o.toe || PAPER);
      fill(g, shp([[X(-0.5), y + 2], [X(0.9), y + 2], [X(0.9), y - 3.6], [X(-0.5), y - 3.6]], seed + 2, 0.2, true), soleC);
    });
    brush(g, [[X(-0.36), y - 3.6], [X(0.72), y - 4]], 1.5, seed + 3, [0.1, 0.2]);
    ink(g, P, { w: LW * 0.68, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
    if (DET) for (let i = 0; i < 2; i++) brush(g, [[X(0.06 + i * 0.14), y - top * (0.95 - i * 0.12)], [X(0.16 + i * 0.14), y - top * (0.78 - i * 0.12)]], 1.3, seed + 5 + i, [0.3, 0.3]);
    return;
  }
  // skate: boot on a plate, two wheels near + two far, toe stop; y = where the wheels touch
  const wr = SKATE_H * 0.42 * (len / 29), yb = y - SKATE_H * (len / 29), bootC = o.boot || "#f4efe6", wheelC = o.wheel || "#ff5fa8";
  for (const u of [-0.22, 0.55]) { const W2 = blob(X(u + 0.08), y - wr - 2.5, wr * 0.9, wr, { wob: 0.04, seed: seed + 20 + u, n: 28 }); fill(g, W2, mix(wheelC, INK, 0.35)); ink(g, W2, { w: 1.4, seed: seed + 22 + u, pieces: 1 }); }
  const plate = shp([[X(-0.36), yb + 3], [X(0.72), yb + 3], [X(0.74), yb - 1], [X(-0.38), yb - 1]], seed + 1, 0.2, true);
  fill(g, plate, "#6c6f78"); ink(g, plate, { w: 1.5, seed: seed + 2, pieces: 1 });
  const top = h * 2.1;
  const B = shp([[X(-0.38), yb - 0.5], [X(0.66), yb - 0.5], [X(0.76), yb - h * 0.42], [X(0.5), yb - h * 0.8], [X(0.2), yb - h], [X(0.08), yb - top], [X(-0.32), yb - top * 0.98], [X(-0.42), yb - h * 0.5]], seed + 3, 0.5);
  fill(g, B, bootC); shade(g, B, { color: bootC, s: 3 });
  ink(g, B, { w: LW * 0.7, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
  if (DET) for (let i = 0; i < 4; i++) brush(g, [[X(0.0), yb - h * (0.95 + i * 0.28)], [X(0.16), yb - h * (0.85 + i * 0.28)]], 1.3, seed + 5 + i, [0.3, 0.3]);
  dab(g, X(0.8), yb + 1, 4, 3.4, "#d0453b", seed + 9);
  for (const u of [-0.22, 0.55]) { const W1 = blob(X(u), y - wr, wr, wr, { wob: 0.04, seed: seed + 10 + u, n: 30 }); fill(g, W1, wheelC); ink(g, W1, { w: 1.6, seed: seed + 12 + u, pieces: 1 }); dab(g, X(u), y - wr, 1.6, 1.6, PAPER, seed + 14 + u); }
}

// ---------------------------------------------------------------- legs: shorts, cargo, rolled jeans, socks, skates
const LW3 = { trousers: [35, 32, 26, 22], leggings: [27, 25, 17, 14], pj: [35, 33, 28, 26], rolled: [34, 32, 27, 25], highJeans: [36, 33, 27, 24], lowJeans: [34, 31, 26, 31] };
function drawLeg3(g, L, P, O, J, s) {
  const k = J.k, lk = k * (P.limbW ?? 1), ext = add(L.hip, J.up, 16 * k), path = [ext, L.hip, L.kn, L.an], low = O.lower, c = O.col;
  const bare = low === "shorts" || low === "cargo" || low === "skirt" || low === "legs";
  if (bare) {
    limb(g, path, [23, 21, 16, 13].map((v) => v * lk), { color: SKIN, seed: s, cuff: false });
    if (O.socks) { // tube socks (to below the knee, two stripes) or ankle socks
      const t0 = O.socks === "tube" ? 0.64 : 0.9, sp = subPath(path, t0, 1);
      if (sp.length >= 2) limb3(g, sp, [19, 17, 15, 15].slice(0, sp.length).map((v) => v * lk), { color: c.sock || PAPER, seed: s + 7, cuff: false,
        deco: O.socks === "tube" ? () => { const q = subPath(path, t0 + 0.035, t0 + 0.05), q2 = subPath(path, t0 + 0.075, t0 + 0.09), wv = 24 * lk; for (const [Q, col] of [[q, c.sockStripe || "#d0453b"], [q2, c.sockStripe2 || "#2f6fb8"]]) { const m = Q[Math.floor(Q.length / 2)] || Q[0]; brush(g, [[m[0] - wv, m[1]], [m[0] + wv, m[1]]], 3.4 * lk, s + 9, [0.02, 0.02], { color: col, jit: 0.05 }); } } : null });
    }
    if (low === "shorts") limb(g, cutPath(path, 0.44), [38, 37, 35].map((v) => v * lk), { color: c.pants, seed: s + 3, wash: false, cuffColor: mix(c.pants, PAPER, 0.35) });
    if (low === "cargo") {
      const sp = cutPath(path, 0.7);
      limb3(g, sp, [40, 39, 37, 36].slice(0, sp.length).map((v) => v * lk), { color: c.pants, seed: s + 3, deco: () => {
        const m = lerpP(L.hip, L.kn, 0.62), pw = 9 * lk, ph = 11 * lk, cx = m[0] + L.side * 9 * lk;
        const Pk = shp([[cx - pw, m[1] - ph], [cx + pw, m[1] - ph], [cx + pw, m[1] + ph], [cx - pw, m[1] + ph]], s + 5, 0.3, true);
        fill(g, Pk, c.pocket || mix(c.pants, INK, 0.15)); ink(g, Pk, { w: 1.5, seed: s + 6, pieces: 1, k: 0.3 });
        brush(g, [[cx - pw, m[1] - ph + 4], [cx + pw, m[1] - ph + 4]], 1.3, s + 8, [0.1, 0.1]);
      } });
    }
  } else {
    const ws = (LW3[low] || LW3.trousers).map((v) => v * lk);
    limb(g, path, ws, { color: c.pants, seed: s, cuff: true, wash: false });
    if (low === "rolled") { const sp = subPath(path, 0.86, 0.95); if (sp.length >= 2) limb(g, sp, [ws[3] + 5, ws[3] + 5, ws[3] + 5].slice(0, sp.length), { color: c.cuff || mix(c.pants, PAPER, 0.35), seed: s + 4 }); }
    if (low === "joggers" || low === "baggy" || low === "jeans07") legs4(g, L, path, ws, lk, c, low, s); // video 04
    if (DET && (low === "highJeans" || low === "lowJeans" || low === "rolled")) brush(g, [lerpP(L.hip, L.kn, 0.2), lerpP(L.kn, L.an, 0.85)].map((p) => [p[0] + L.side * 5 * lk, p[1]]), 1.2, s + 9, [0.2, 0.2], { color: mix(c.pants, PAPER, 0.4) });
  }
  // foot
  const kind = L.def.foot || O.feet, fk = k * (P.footK ?? 1), len = (kind === "boot" ? 30 : kind === "bare" ? 27 : 29) * fk, h = (kind === "sneaker" || kind === "skate" ? 15 : 12.5) * fk;
  const fo = { len, h, kind, color: c.shoe || PAPER, sole: c.sole || "#e0d9c8", toe: c.toe, boot: c.skate, wheel: c.wheel, seed: s + 40, y: L.sole, tip: L.def.tip || 0 };
  if (L.def.rot) { fo.rot = L.def.rot * L.def.dir; fo.y = L.an[1] + LEN.foot * k * 0.6 + (kind === "skate" ? SKATE_H * fk : 0); }
  shoe(g, L.an[0], L.def.dir, fo);
  if (DET && kind === "chunky" && c.lace) brush(g, [[L.an[0] + L.def.dir * 2 * fk, L.sole - 12 * fk], [L.an[0] + L.def.dir * 9 * fk, L.sole - 9 * fk]], 2, s + 45, [0.2, 0.2], { color: c.lace });
}

// ---------------------------------------------------------------- tops
function crewNeck(g, toW, fu, nw, SP, s) { brush(g, toW([[fu - nw - 2, SP + 3], [fu, SP - 5], [fu + nw + 2, SP + 3]]), 1.9, s, [0.1, 0.1]); }
const TOP3 = {
  stripeTee(g, { J, s, B, toW, c, fu }) {
    const { SP, nw, ww, hem } = B, st = Math.max(9, 15 * J.k);
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => { for (let v = SP - 8 * J.k; v > -hem - st; v -= st) brush(g, toW([[-ww * 1.8, v], [fu, v - 1], [ww * 1.8, v]]), st * 0.46, s + 20 + v, [0.02, 0.02], { color: c.stripe, jit: 0.06 }); }, { always: true });
    crewNeck(g, toW, fu, nw, SP, s + 3);
    return T;
  },
  bigTee(g, { O, J, s, B, toW, c, fu }) {
    const { SP, nw, ww, hem } = B;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => {
      const k = J.k, cx = fu, cy = SP - 38 * k * (O.name === "teen17party" ? 1.2 : 1);
      if (O.name === "kid84") { for (const [i, col] of [[0, c.print], [1, c.print2]]) brush(g, toW([[cx - 22 * k + i * 6 * k, cy - 12 * k], [cx, cy + 12 * k - i * 6 * k], [cx + 22 * k - i * 6 * k, cy - 12 * k]]), 7 * k, s + 30 + i, [0.05, 0.05], { color: col, jit: 0.05 }); }
      else if (O.name === "kid02") { for (const i of [0, 1]) brush(g, toW([[-ww * 1.6, cy + 6 * k - i * 11 * k], [ww * 1.6, cy + 6 * k - i * 11 * k]]), 5.5 * k, s + 30 + i, [0.02, 0.02], { color: c.print, jit: 0.05 }); }
      else { // plain tee with a contrast chest pocket and ringer neck
        const pk = shp(toW([[cx + 6 * k, cy + 12 * k], [cx + 22 * k, cy + 12 * k], [cx + 21 * k, cy - 4 * k], [cx + 7 * k, cy - 4 * k]]), s + 30, 0.3, true);
        fill(g, pk, c.print); ink(g, pk, { w: 1.4, seed: s + 31, pieces: 1, k: 0.3 });
        brush(g, toW([[fu - B.nw - 3, SP + 3], [fu, SP - 6], [fu + B.nw + 3, SP + 3]]), 4.2, s + 32, [0.1, 0.1], { color: c.print });
      }
    }, { always: false });
    crewNeck(g, toW, fu, nw, SP, s + 3);
    if (DET) brush(g, toW([[fu - ww * 0.6, -hem + 8 * J.k], [fu - ww * 0.2, -hem + 14 * J.k]]), 1.3, s + 4, [0.3, 0.3], { color: mix(c.top, INK, 0.35) });
    return T;
  },
  crop(g, { P, J, s, B, toW, c, fu }) {
    const { SP, nw, sw, ww, hw } = B, cw = B.cw ?? sw * 0.95;
    const pts = [[fu - nw - 3, SP + 3], [-sw * 0.7, SP + 1], [-sw, SP - 9 * (P.tK ?? 1)], [-ww * 0.98, SP * 0.42], [-hw * 0.95, 8], [0, 7], [hw * 0.95, 8], [ww * 0.98, SP * 0.42], [sw, SP - 9 * (P.tK ?? 1)], [sw * 0.7, SP + 1], [fu + nw + 3, SP + 3], [fu, SP - 10]];
    const T = garment(g, shp(toW(pts), s, 0.8), c.crop, s, { wash: true, dbl: DET ? 0.12 : 0 });
    return T;
  },
  flannel(g, { J, s, B, toW, c, fu, body }) {
    const { SP, nw, sw, ww, hw, hem } = B;
    body(c.top, { ds: 40, wash: false });
    crewNeck(g, toW, fu, nw, SP, s + 41);
    for (const side of [-1, 1]) {
      const pts = [[fu + side * (nw + 1), SP + 3], [side * sw * 0.7, SP + 1], [side * sw, SP - 9], [side * ww, SP * 0.42], [side * hw, 3], [side * hw * 1.03, -hem], [fu + side * 9, -hem - 1], [fu + side * 8, SP * 0.4], [fu + side * (nw + 2), SP - 16]];
      garment3(g, shp(toW(pts), s + side * 5, 0.6, true), c.flannel, s + side * 5, () => {
        const k = J.k, st = 11 * k, dk = mix(c.flannel, INK, 0.45);
        for (let u = -sw * 1.2; u < sw * 1.2; u += st) brush(g, toW([[u, SP + 6], [u + 1, -hem - 6]]), 2.4 * k, s + 60 + u, [0.02, 0.02], { color: dk, jit: 0.1 });
        for (let v = SP; v > -hem - 6; v -= st) brush(g, toW([[-sw * 1.3, v], [sw * 1.3, v]]), 2.4 * k, s + 80 + v, [0.02, 0.02], { color: dk, jit: 0.1 });
      }, { dbl: 0, w: LW * 0.85 });
    }
    return null;
  },
  shortShirt(g, { P, J, s, B, toW, c, fu, w }) { // 1962 dad: white short-sleeve shirt, open collar, loosened tie, belt
    const { SP, nw, sw, ww, hw, hem } = B;
    const T = garment(g, shp(toW(B.pts), s, 0.9), c.top, s, { wash: true, dbl: DET ? 0.12 : 0 });
    const V = shp(toW([[fu - nw + 1, SP + 3], [fu + nw - 1, SP + 3], [fu + 1, SP - 13]]), s + 3, 0.3, true);
    fill(g, V, tone(SKIN, 0.12));
    // loosened tie: the knot pulled down, hanging a bit askew
    const kx = fu + 2, ky = SP - 12, tl = 46 * J.k;
    const knot = shp(toW([[kx - 4, ky + 3], [kx + 4, ky + 3], [kx + 3, ky - 4], [kx - 2.5, ky - 4]]), s + 4, 0.3, true);
    const tie = shp(toW([[kx - 3, ky - 3], [kx + 3, ky - 3], [kx + 9, ky - tl + 4], [kx + 5, ky - tl - 2], [kx + 1, ky - tl + 3]]), s + 5, 0.3, true);
    garment3(g, tie, c.tie, s + 5, () => { for (let i = 1; i < 5; i++) brush(g, toW([[kx - 6, ky - i * tl / 5 + 4], [kx + 12, ky - i * tl / 5 - 4]]), 2.2, s + 50 + i, [0.05, 0.05], { color: c.tieStripe }); }, { w: 2, s: 2, dbl: 0, always: true });
    fill(g, knot, mix(c.tie, INK, 0.15)); ink(g, knot, { w: 1.6, seed: s + 6, pieces: 1 });
    brush(g, toW([[kx - 4, ky + 3], [fu - nw - 2, SP + 2]]), 1.6, s + 7, [0.2, 0.2], { color: mix(c.tie, INK, 0.2) });
    brush(g, toW([[kx + 4, ky + 3], [fu + nw + 2, SP + 2]]), 1.6, s + 8, [0.2, 0.2], { color: mix(c.tie, INK, 0.2) });
    for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 1), SP + 4], [fu + side * (nw + 11), SP - 7], [fu + side * 2, SP - 15]]), s + 9 + side, 0.3, true); fill(g, C, c.top); ink(g, C, { w: 1.7, seed: s + 11 + side, pieces: 1, k: 0.3 }); }
    if (DET) { brush(g, toW([[fu + 1, SP - 15], [fu + 1.5, 6]]), 1.4, s + 13, [0.05, 0.1]); const pk = toW([[fu + sw * 0.32, SP - 24], [fu + sw * 0.7, SP - 24], [fu + sw * 0.7, SP - 40], [fu + sw * 0.32, SP - 40]]); ink(g, pk, { w: 1.3, seed: s + 14, pieces: 1, k: 0.2 }); brush(g, toW([[fu + sw * 0.42, SP - 18], [fu + sw * 0.44, SP - 30]]), 2.4, s + 15, [0.1, 0.1], { color: "#2f4f7a" }); }
    const belt = shp(toW([[-hw * 1.02, 9], [hw * 1.02, 9], [hw * 1.03, 1], [-hw * 1.03, 1]]), s + 16, 0.3, true);
    fill(g, belt, c.belt); ink(g, belt, { w: 1.6, seed: s + 17, pieces: 1, k: 0.3 });
    const [bx, by] = w(fu, 5); fill(g, shp([[bx - 4, by - 4], [bx + 4, by - 4], [bx + 4, by + 4], [bx - 4, by + 4]], s + 18, 0.3, true), c.buckle);
    return T;
  },
  padBlouse(g, { J, s, B, toW, c, fu, w }) { // 1984 mom: shoulder pads, big collar, bloused waist
    const { SP, nw, sw, ww } = B;
    const T = garment(g, shp(toW(B.pts), s, 0.9), c.top, s, { wash: true, dbl: DET ? 0.12 : 0 });
    const V = shp(toW([[fu - nw, SP + 3], [fu + nw, SP + 3], [fu, SP - 24]]), s + 3, 0.3, true);
    fill(g, V, tone(SKIN, 0.12));
    for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 2), SP + 4], [fu + side * (nw + 13), SP - 3], [fu + side * (nw + 7), SP - 15], [fu + side * 1, SP - 25]]), s + 5 + side, 0.4); fill(g, C, c.top); shade(g, C, { color: c.top, s: 2 }); ink(g, C, { w: 1.9, seed: s + 7 + side, pieces: 1, k: 0.3 }); }
    if (DET) { for (const side of [-1, 1]) brush(g, toW([[side * sw * 0.86, SP - 2], [side * sw * 0.78, SP - 12]]), 1.3, s + 9 + side, [0.3, 0.3], { color: mix(c.top, INK, 0.4) }); for (let i = 0; i < 3; i++) dab(g, ...w(fu + 1, SP - 30 - i * 13), 2, 2, mix(c.top, PAPER, 0.5), s + 12 + i); }
    return T;
  },
  velour(g, { J, s, B, toW, c, fu }) { // 2002 mom: velour zip track top, stand collar, side trim stripes
    const { SP, nw, sw, ww, hw, hem } = B;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => { for (const side of [-1, 1]) brush(g, toW([[side * sw * 0.98, SP - 8], [side * ww * 1.0, SP * 0.42], [side * hw * 1.03, -hem]]), 3.4, s + 20 + side, [0.02, 0.02], { color: c.trim, jit: 0.05 }); }, { always: true });
    const col = shp(toW([[fu - nw - 5, SP + 9], [fu + nw + 5, SP + 9], [fu + nw + 6, SP - 3], [fu - nw - 6, SP - 3]]), s + 4, 0.4);
    garment(g, col, mix(c.top, INK, 0.08), s + 4, { w: LW * 0.6, s: 2 });
    brush(g, toW([[fu, SP + 8], [fu + 1, -hem]]), 2.6, s + 6, [0.05, 0.1], { color: c.zip });
    brush(g, toW([[fu, SP + 8], [fu + 1, -hem]]), 1.1, s + 7, [0.05, 0.1]);
    const [zx, zy] = toW([[fu + 1, SP - 20]])[0]; fill(g, shp([[zx - 2, zy - 1], [zx + 2, zy - 1], [zx + 2.5, zy + 8], [zx - 2.5, zy + 8]], s + 8, 0.2, true), c.zip); ink(g, shp([[zx - 2, zy - 1], [zx + 2, zy - 1], [zx + 2.5, zy + 8], [zx - 2.5, zy + 8]], s + 8, 0.2, true), { w: 1.1, seed: s + 9, pieces: 1 });
    brush(g, toW([[-hw * 1.02, -hem + 5], [hw * 1.02, -hem + 5]]), 1.4, s + 10, [0.1, 0.1], { color: mix(c.top, INK, 0.45) });
    return T;
  },
};
/** sleeve decorations (inside limb3 for SLEEVE3 tops) and the wrist hair tie */
function sleeve3(g, Ar, P, O, J, s, path, sl) {
  if (P.spiral && Ar.side < 0) { // a spiral phone-cord hair tie on the wrist
    const d = dirv(Ar.def.f), n = [-d[1], d[0]], c0 = add(Ar.wr, d, -5 * J.k), r = 8.5 * J.k * (P.limbW ?? 1), Q = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * PI * 6; Q.push([c0[0] + n[0] * r * Math.cos(a) + d[0] * (t * 8 - 4), c0[1] + n[1] * r * Math.cos(a) + d[1] * (t * 8 - 4)]); }
    brush(g, Q, 3.6, s + 70, [0.1, 0.1], { smooth: true });
    brush(g, Q, 2.2, s + 71, [0.1, 0.1], { color: P.spiral });
  }
}
/** a sleeve's decoration callback for limb3 (stripes / checks / trim stripe) */
function sleeveDeco(g, O, J, s, path) {
  const c = O.col, k = J.k;
  return (poly) => {
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = Math.min(...ys) - 4, y1 = Math.max(...ys) + 4;
    if (O.top === "stripeTee") { const st = Math.max(9, 15 * k); for (let y = y0 + 3; y < y1; y += st) brush(g, [[x0, y], [x1, y + 1]], st * 0.46, s + 90 + y, [0.02, 0.02], { color: c.stripe, jit: 0.06 }); }
    else if (O.top === "flannel") { const st = 11 * k, dk = mix(c.flannel, INK, 0.45); for (let x = x0; x < x1; x += st) brush(g, [[x, y0], [x + 1, y1]], 2.4 * k, s + 91 + x, [0.02, 0.02], { color: dk, jit: 0.1 }); for (let y = y0; y < y1; y += st) brush(g, [[x0, y], [x1, y]], 2.4 * k, s + 92 + y, [0.02, 0.02], { color: dk, jit: 0.1 }); }
    else if (O.top === "velour") { const { A, B } = sides(path, armWidths(O, k).map((v) => v * 0.7)); const out = A.reduce((t, p) => t + p[0], 0) < B.reduce((t, p) => t + p[0], 0) ? A : B; brush(g, out, 3, s + 93, [0.02, 0.02], { color: c.trim }); }
    else if (O.top === "polo" && c.stripe && c.stripe !== c.top) { const st = Math.max(9, 15 * k); for (let y = y0 + 3; y < y1; y += st) brush(g, [[x0, y], [x1, y + 1]], st * 0.46, s + 94 + y, [0.02, 0.02], { color: c.stripe, jit: 0.06 }); } // video 04
  };
}
/** high-waisted jeans over the tucked top (rise + belt + fly), the latchkey on its string */
function waist3(g, P, O, J, s) {
  const w = W(J), B = bodyLocal(P, J, O), { SP, ww, hw } = B, c = O.col, k = J.k, fu = J.turn * B.sw * 0.45;
  const toW = (L) => L.map(([u, v]) => w(u, v));
  if (O.lower === "highJeans") {
    const top = SP * 0.3, wt = lerp(hw, ww, 0.6), pts = [[-wt * 1.0, top], [wt * 1.0, top], [hw * 1.02, 3], [hw * 1.05, -14 * k], [0, -16 * k], [-hw * 1.05, -14 * k], [-hw * 1.02, 3]];
    garment(g, shp(toW(pts), s, 0.7), c.pants, s, { wash: false, s: 4 });
    const belt = shp(toW([[-wt * 1.01, top + 1], [wt * 1.01, top + 1], [wt * 1.02, top - 6], [-wt * 1.02, top - 6]]), s + 3, 0.3, true);
    fill(g, belt, c.belt || INK); ink(g, belt, { w: 1.6, seed: s + 4, pieces: 1, k: 0.3 });
    if (DET) { brush(g, toW([[fu + 2, top - 7], [fu + 3, -6 * k]]), 1.4, s + 5, [0.1, 0.3]); for (const side of [-1, 1]) brush(g, toW([[side * wt * 0.5, top - 8], [side * hw * 0.85, top * 0.3]]), 1.3, s + 6 + side, [0.2, 0.3]); }
  }
  if (P.latchkey) { // a house key on a string round the neck
    const ky = SP - 34 * k * (P.tK ?? 1), kp = w(fu + 2, ky), nl = w(fu - B.nw - 1, SP + 1), nr = w(fu + B.nw + 1, SP + 1);
    brush(g, [nl, [lerp(nl[0], kp[0], 0.5) - 2, lerp(nl[1], kp[1], 0.6)], kp], 1.5, s + 10, [0.05, 0.05], { color: "#3a2a22" });
    brush(g, [nr, [lerp(nr[0], kp[0], 0.5) + 2, lerp(nr[1], kp[1], 0.6)], kp], 1.5, s + 11, [0.05, 0.05], { color: "#3a2a22" });
    const bow = blob(kp[0], kp[1] + 4, 4.2, 3.8, { wob: 0.06, seed: s + 12, n: 28 });
    fill(g, bow, GOLD); ink(g, bow, { w: 1.3, seed: s + 13, pieces: 1 });
    dab(g, kp[0], kp[1] + 4, 1.3, 1.3, INK, s + 14);
    const bl = shp([[kp[0] - 1.6, kp[1] + 7], [kp[0] + 1.6, kp[1] + 7], [kp[0] + 1.6, kp[1] + 18], [kp[0] - 1.6, kp[1] + 18]], s + 15, 0.2, true);
    fill(g, bl, GOLD); ink(g, bl, { w: 1.1, seed: s + 16, pieces: 1 });
    brush(g, [[kp[0] + 1.6, kp[1] + 13], [kp[0] + 4, kp[1] + 13.5], [kp[0] + 1.6, kp[1] + 16]], 1.1, s + 17, [0.1, 0.1]);
  }
}

// ---------------------------------------------------------------- rig: IK targets, bike, props
/** two-bone IK from root to T (bone lengths l1, l2), the middle joint on the side of `pref` */
function ik2(root, T, l1, l2, pref) {
  const dx = T[0] - root[0], dy = T[1] - root[1], dd = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5)), a = Math.atan2(dy, dx);
  const b = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd))));
  const sc = (u) => Math.cos(u) * pref[0] + Math.sin(u) * pref[1], u = sc(a + b) >= sc(a - b) ? a + b : a - b;
  const mid = add(root, dirv(u), l1), f = Math.atan2(T[1] - mid[1], T[0] - mid[0]);
  return { u, f, mid, end: add(mid, dirv(f), l2) };
}
/** head-local offset (units from the head centre, unrotated) -> cell point */
function headPoint(J, dx, dy) { const h = J.head, c = Math.cos(h.rot), sn = Math.sin(h.rot); return [h.x + dx * c - dy * sn, h.y + dx * sn + dy * c]; }
/** the BMX: geometry in the cell (wheels on the sole line), the riding hip so the legs reach the pedals, the grips in
 *  reach of the riding shoulders. Same for every frame of bmx / bmxStop of one person. */
function bikeGeo(P, k) {
  const ws = 0.5 + 0.5 * k, R = 54 * ws, X0 = 150 - 18 * ws, Y = SOLE, BB = [X0, Y - 60 * ws];
  const G = { ws, R, BB, crank: 30 * ws, RA: [X0 - 78 * ws * FX, Y - R], FA: [X0 + 126 * ws * FX, Y - R],
    ST: [X0 - 20 * ws * FX, Y - 126 * ws], HT: [X0 + 100 * ws * FX, Y - 136 * ws], HB: [X0 + 110 * ws * FX, Y - 100 * ws] };
  const Lg = (LEN.th + LEN.sh) * k * (P.legK ?? 1), flen = 29 * k * (P.footK ?? 1);
  const hx = BB[0] - 0.16 * Lg, ax = BB[0] - 0.22 * flen, ay = BB[1] + G.crank - LEN.foot * k, dx = ax - hx;
  const hy = ay - Math.sqrt(Math.max(1, (0.9 * Lg) ** 2 - dx * dx));
  G.hip = [hx, hy]; G.saddle = [hx - 4, hy + 15 * k]; G.Lg = Lg;
  const sp = 0.45, SPn = LEN.spine * k * (P.spK ?? 1), chest = [hx + Math.sin(sp) * SPn, hy - Math.cos(sp) * SPn];
  const aL = (LEN.ua + LEN.fa) * k * (P.armK ?? 1);
  G.grip = add([chest[0], chest[1] + 5 * k], dirv(0.7), 0.66 * aL);
  G.stem = [G.HT[0] + 4 * ws, G.HT[1] - 8 * ws];
  return G;
}
function bikePelvis(P, S, k) {
  const G = bikeGeo(P, k);
  if (S.bike === "stop") return [G.BB[0] + 6 * G.ws, SOLE - LEN.foot * k - 0.95 * G.Lg];
  return [...G.hip];
}
function rig3(P, S, J) {
  const k = J.k, Hh = P.head, F = P.face || {}, t = Math.max(-0.75, Math.min(0.75, J.head.turn)), d = t >= 0 ? 1 : -1;
  const pts = (J.pts = {}), torso = W(J), SP = LEN.spine * k * (P.spK ?? 1);
  const hsz = (Ad) => 12.5 * k * (Ad.hs ?? 1) * (P.handK ?? 1);
  let low = -1e9;
  for (const L of J.legs) if (!L.def.air) low = Math.max(low, L.sole);
  if (S.seat) low = J.pel[1] + 16 * k;
  if (S.bag) J.ground = low + 30 * k;
  const mouthAt = (o = [0, 0]) => headPoint(J, t * Hh.a * 0.55 + d * Hh.a * 0.03 + o[0] * Hh.a, Hh.b * (F.mouthY ?? 0.56) + o[1] * Hh.b);
  const earAt = (side, o = [0, 0]) => headPoint(J, side * Hh.a * 0.96 + o[0] * Hh.a, Hh.b * 0.1 + o[1] * Hh.b);
  if (S.ball === "over") pts.ball = headPoint(J, 0, -Hh.b - BALL_R * 0.72);
  if (S.ball === "drop") pts.ball = torso(12 * k, SP * 0.22);
  if (S.prop === "gamepad") { const p = S.pad || [0, 0, 0]; pts.pad = add(torso(0, SP * 0.28), [p[0], p[1]]); }
  if (S.pillow) pts.pillow = [Math.min(238, J.pel[0] + S.pillow[0] * k), J.pel[1] + S.pillow[1] * k]; // stays inside the cell
  if (S.bike) {
    const G = bikeGeo(P, k), c = S.crank ?? 0;
    J.bike = { ...G, pedal: [[G.BB[0] + Math.cos(c) * G.crank * FX, G.BB[1] + Math.sin(c) * G.crank], [G.BB[0] + Math.cos(c + PI) * G.crank * FX - 3 * G.ws, G.BB[1] + Math.sin(c + PI) * G.crank - 2 * G.ws]] };
    J.ground = SOLE;
  }
  const target = (at, side, o = [0, 0]) => {
    switch (at) {
      case "mouth": return mouthAt(o);
      case "ear": return earAt(side, o);
      case "hip": return torso(side * ((P.ww + (P.belly || 0)) * J.wk + 3) + o[0], SP * 0.36 + o[1]);
      case "knee": { const L = J.legs[side < 0 ? 0 : 1]; return [L.kn[0] + o[0], L.kn[1] + o[1]]; }
      case "ball": return [pts.ball[0] + o[0] * BALL_R, pts.ball[1] + o[1] * BALL_R];
      case "pad": return [pts.pad[0] + o[0] * PAD_W, pts.pad[1] + o[1] * PAD_W];
      case "pillow": return [pts.pillow[0] + o[0] * k, pts.pillow[1] + o[1] * k];
      case "counter": return [J.pel[0] - 66 * k + o[0], low - (S.counterH ?? 0.92) / MPU0 + o[1]];
      case "grip": return [J.bike.grip[0] + o[0], J.bike.grip[1] + o[1]];
      default: return Array.isArray(at) ? torso(at[0] * k, at[1] * k) : null;
    }
  };
  J.arms = J.arms.map((Ar) => {
    const Ad = Ar.def;
    if (!Ad.at) return Ar;
    let T = target(Ad.at, Ar.side, Ad.off || [0, 0]);
    if (!T) return Ar;
    if (Ad.tip) T = add(T, dirv(Ad.ha ?? 0), -hsz(Ad) * Ad.tip);
    let l1 = LEN.ua * Ar.ak, l2 = LEN.fa * Ar.ak * (Ad.fk ?? 1);
    if (Ad.stretch) { const f = dist(Ar.sh, T) / ((l1 + l2) * 0.96); if (f > 1) { l1 *= f; l2 *= f; } } // cartoon reach (hidden behind the head)
    const r = ik2(Ar.sh, T, l1, l2, Ad.elb || [Ar.side, 0.3]);
    return { ...Ar, el: r.mid, wr: r.end, def: { ...Ad, u: r.u, f: r.f } };
  });
  J.legs = J.legs.map((L) => {
    const Ld = L.def;
    if (!Ld.at) return L;
    const l1 = LEN.th * k * (Ld.tk ?? 1) * (P.legK ?? 1), l2 = LEN.sh * k * (P.legK ?? 1), flen = 29 * k * (P.footK ?? 1);
    let T;
    if (Ld.at === "pedal") { const pd = J.bike.pedal[Ld.back ? 1 : 0]; T = [pd[0] - (Ld.dir ?? 1) * 0.22 * flen, pd[1] - LEN.foot * k]; }
    else if (Ld.at === "ground") T = [L.hip[0] + (Ld.off?.[0] ?? 0), (J.ground ?? SOLE) - LEN.foot * k];
    else return L;
    const r = ik2(L.hip, T, l1, l2, Ld.elb || [Ld.dir ?? 1, -0.2]);
    return { ...L, kn: r.mid, an: r.end, def: { ...Ld, t: r.u, s: r.f }, sole: r.end[1] + LEN.foot * k };
  });
}

// ---------------------------------------------------------------- props
function tubes(g, segs, w, color, seed, inkW = 3) {
  segs.forEach(([a, b], i) => brush(g, [a, b], w + inkW, seed + i, [0.02, 0.02], { jit: 0.1 }));
  segs.forEach(([a, b], i) => brush(g, [a, b], w, seed + 20 + i, [0.02, 0.02], { color, jit: 0.08 }));
}
function wheel(g, C, R, ws, seed, mag) {
  const rx = R * FX, out = blob(C[0], C[1], rx, R, { wob: 0.008, seed, n: 80 }), inn = blob(C[0], C[1], rx * 0.8, R * 0.8, { wob: 0.008, seed: seed + 1, n: 80 });
  const rimO = blob(C[0], C[1], rx * 0.8, R * 0.8, { wob: 0.008, seed: seed + 1, n: 80 }), rimI = blob(C[0], C[1], rx * 0.7, R * 0.7, { wob: 0.008, seed: seed + 2, n: 80 });
  // mag spokes first (they meet the rim), then rim ring, tyre ring
  const sp = [];
  for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i / 5) * PI * 2 + seed * 0.01; sp.push([[C[0], C[1]], [C[0] + Math.cos(a) * rx * 0.74, C[1] + Math.sin(a) * R * 0.74]]); }
  tubes(g, sp, 5 * ws, mag, seed + 10, 2.6);
  fill(g, [...rimO, ...rimI.slice().reverse()], "#c4c8ce");
  brush(g, [...rimI, rimI[0]], 1.3, seed + 3, [0, 0]);
  fill(g, [...out, ...inn.slice().reverse()], "#2b2626");
  ink(g, out, { w: LW * 0.62, seed: seed + 4, pieces: 1 });
  const hub = blob(C[0], C[1], 6 * ws * FX, 6 * ws, { wob: 0.06, seed: seed + 5, n: 24 });
  fill(g, hub, "#c4c8ce"); ink(g, hub, { w: 1.5, seed: seed + 6, pieces: 1 });
}
function drawBike(g, B, O, s) {
  const { ws, R } = B, c = O.col, FR = c.bike || "#d0453b", PAD = c.bikePad || "#ffd23a", MAG = c.bikeMag || "#3a3a42", CH = "#b8bcc4";
  const [near, far] = B.pedal;
  // far crank + pedal (behind the frame)
  tubes(g, [[B.BB, far]], 4 * ws, CH, s + 1, 2.4);
  const fp = shp([[far[0] - 7 * ws, far[1] - 2.5 * ws], [far[0] + 7 * ws, far[1] - 2.5 * ws], [far[0] + 7 * ws, far[1] + 2.5 * ws], [far[0] - 7 * ws, far[1] + 2.5 * ws]], s + 2, 0.3, true);
  fill(g, fp, "#3a3a42"); ink(g, fp, { w: 1.4, seed: s + 3, pieces: 1 });
  wheel(g, B.RA, R, ws, s + 10, MAG);
  wheel(g, B.FA, R, ws, s + 30, MAG);
  // chain + chainring
  brush(g, [[B.BB[0], B.BB[1] - 9 * ws], [B.RA[0], B.RA[1] - 4.5 * ws]], 1.6, s + 50, [0.05, 0.05], { color: "#4a4a52" });
  brush(g, [[B.BB[0], B.BB[1] + 9 * ws], [B.RA[0], B.RA[1] + 4.5 * ws]], 1.6, s + 51, [0.05, 0.05], { color: "#4a4a52" });
  const ring = blob(B.BB[0], B.BB[1], 11 * ws * FX, 11 * ws, { wob: 0.04, seed: s + 52, n: 36 });
  fill(g, ring, CH); ink(g, ring, { w: 1.6, seed: s + 53, pieces: 1 });
  // seat post + saddle, stem + bars
  tubes(g, [[B.ST, B.saddle]], 4.5 * ws, CH, s + 60, 2.4);
  const bar = [B.HT, B.stem, [B.stem[0] - 2 * ws, B.stem[1] - 14 * ws], [B.grip[0] + 5 * ws, B.grip[1] + 3 * ws], B.grip];
  brush(g, bar, 5.5 * ws + 3, s + 61, [0.02, 0.02], { jit: 0.1 }); brush(g, bar, 5.5 * ws, s + 62, [0.02, 0.02], { color: CH, jit: 0.08 });
  // frame (ink pass, then colour pass, so joints stay clean)
  tubes(g, [[B.RA, B.BB], [B.RA, B.ST], [B.BB, B.ST], [B.ST, B.HT], [B.HB, B.BB], [B.HT, B.HB], [B.HB, B.FA]], 6.5 * ws, FR, s + 70, 3.2);
  // pads: top tube and crossbar
  const tp = sides([lerpP(B.ST, B.HT, 0.25), lerpP(B.ST, B.HT, 0.78)], [10 * ws, 10 * ws]);
  const tpP = [...tp.A, ...tp.B.slice().reverse()];
  fill(g, tpP, PAD); shade(g, tpP, { color: PAD, s: 2 }); ink(g, tpP, { w: 1.8, seed: s + 80, pieces: 1 });
  const cb = lerpP(B.stem, bar[2], 0.7), cp = blob(cb[0], cb[1], 8 * ws, 4.5 * ws, { wob: 0.05, seed: s + 81, n: 28 });
  fill(g, cp, PAD); ink(g, cp, { w: 1.5, seed: s + 82, pieces: 1 });
  const sad = shp([[B.saddle[0] - 16 * ws, B.saddle[1] - 2], [B.saddle[0] + 10 * ws, B.saddle[1] - 5 * ws], [B.saddle[0] + 15 * ws, B.saddle[1] - 1], [B.saddle[0] + 6 * ws, B.saddle[1] + 4 * ws], [B.saddle[0] - 14 * ws, B.saddle[1] + 4 * ws]], s + 83, 0.4);
  fill(g, sad, "#2c2a30"); ink(g, sad, { w: 1.8, seed: s + 84, pieces: 1 });
  const gr = blob(B.grip[0], B.grip[1], 5 * ws, 4 * ws, { wob: 0.06, seed: s + 85, n: 24 });
  fill(g, gr, "#2c2a30");
  // near crank + pedal
  tubes(g, [[B.BB, near]], 4.5 * ws, CH, s + 90, 2.6);
  const np = shp([[near[0] - 8 * ws, near[1] - 3 * ws], [near[0] + 8 * ws, near[1] - 3 * ws], [near[0] + 8 * ws, near[1] + 3 * ws], [near[0] - 8 * ws, near[1] + 3 * ws]], s + 91, 0.3, true);
  fill(g, np, "#3a3a42"); ink(g, np, { w: 1.5, seed: s + 92, pieces: 1 });
  dab(g, B.BB[0], B.BB[1], 3, 3, "#6c6f78", s + 93);
}
function ballDraw(g, C, s, falling) {
  const r = BALL_R, col = "#d0453b", P = blob(C[0], C[1], r, r * 0.98, { wob: 0.015, seed: s, n: 64 });
  fill(g, P, col); shade(g, P, { color: col, s: 5 });
  if (DET) { brush(g, [[C[0] - r * 0.92, C[1] - r * 0.05], [C[0] - r * 0.2, C[1] + r * 0.28], [C[0] + r * 0.6, C[1] + r * 0.12], [C[0] + r * 0.95, C[1] - r * 0.15]], 1.5, s + 1, [0.2, 0.2], { color: mix(col, INK, 0.5) }); for (let i = 0; i < 4; i++) dab(g, C[0] - r * 0.4 + i * r * 0.28, C[1] - r * 0.45 + (i % 2) * 4, 1.4, 1.4, mix(col, INK, 0.3), s + 3 + i); }
  ink(g, P, { w: LW * 0.72, seed: s + 2 });
  if (falling) for (let i = -1; i <= 1; i++) brush(g, [[C[0] + i * r * 0.5, C[1] - r - 6 - Math.abs(i) * 3], [C[0] + i * r * 0.55, C[1] - r - 20 - Math.abs(i) * 3]], 2, s + 10 + i, [0.3, 0.4]);
}
function gamepadDraw(g, C, rot, s) { // a generic corded controller (no brand marks): grey body, d-pad, four plain buttons
  const z = 0.62, x = C[0], y = C[1];
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z);
  const body = shp([[-26, -7], [-10, -9], [10, -9], [26, -7], [31, 4], [27, 15], [19, 16], [12, 6], [-12, 6], [-19, 16], [-27, 15], [-31, 4]], s, 0.4);
  fill(g, body, "#55575f"); shade(g, body, { color: "#55575f", s: 3 });
  ink(g, body, { w: LW * 0.9, seed: s + 1, pieces: 1 });
  if (DET) {
    brush(g, [[-24, 0], [-14, 0]], 3.6, s + 2, [0.05, 0.05], { color: "#26262c" }); brush(g, [[-19, -5], [-19, 5]], 3.6, s + 3, [0.05, 0.05], { color: "#26262c" });
    for (const [bx, by] of [[17, -4], [22, 0], [17, 4], [12, 0]]) dab(g, bx, by, 2.4, 2.4, "#26262c", s + 4 + bx + by);
    dab(g, -6, 3, 2.6, 2.6, "#2c2c32", s + 9); dab(g, 6, 3, 2.6, 2.6, "#2c2c32", s + 10);
  }
  g.restore();
}
function cableDraw(g, C, s) { // from the controller down to the floor, running toward the viewer (under the ground line)
  const x = C[0], y = C[1] + 5;
  brush(g, [[x, y], [x + 4, y + 18], [x - 6, SOLE - 6], [x + 14, SOLE + 1], [x + 36, SOLE + 8], [x + 44, SOLE + 20]], 2.4, s, [0.05, 0.05], { color: "#2a2a30" });
}
function popsicleDraw(g, wr, ha, hs, s) { // an ice pop on a stick held in the fist, pointing along the hand
  const d = dirv(ha), n = [-d[1], d[0]], base = add(wr, d, hs * 0.55), P = (u, v) => [base[0] + d[0] * u + n[0] * v, base[1] + d[1] * u + n[1] * v];
  brush(g, [P(-8, 0), P(14, 0)], 4.5, s, [0.1, 0.1], { color: "#d9b37a" });
  const pop = shp([P(12, -7), P(12, 7), P(34, 7.5), P(40, 4), P(38, -1), P(42, -6), P(36, -7.5)], s + 1, 0.4);
  garment3(g, pop, "#ff8a3c", s + 1, () => fill(g, shp([P(10, -9), P(10, 9), P(22, 9), P(22, -9)], s + 2, 0.3, true), "#e0457b"), { w: LW * 0.55, s: 2, dbl: 0, always: true, wash: false });
}
function pillowDraw(g, C, lifted, s) {
  const x = C[0], y = C[1], lift = lifted ? 12 : 0;
  const P = shp([[x - 48, y - 10 - lift], [x - 16, y - 15 - lift * 0.4], [x + 20, y - 14], [x + 48, y - 11], [x + 52, y + 2], [x + 48, y + 12], [x + 16, y + 14], [x - 20, y + 13], [x - 48, y + 11 - lift * 0.6], [x - 53, y - lift * 0.7]], s, 0.6);
  fill(g, P, "#eef0f8"); shade(g, P, { color: "#eef0f8", s: 5 });
  if (DET) brush(g, [[x - 40, y - 2 - lift * 0.4], [x - 4, y + 1], [x + 40, y]], 1.3, s + 1, [0.3, 0.3], { color: "#b9bfd6" });
  ink(g, P, { w: LW * 0.72, seed: s + 2 });
}
function phoneFlat(g, C, ang, s) { // a phone held flat, sliding under the pillow (pink case)
  const d = dirv(ang), n = [-d[1], d[0]], P = (u, v) => [C[0] + d[0] * u + n[0] * v, C[1] + d[1] * u + n[1] * v];
  const ph = shp([P(-6, -5), P(34, -5), P(34, 5), P(-6, 5)], s, 0.25, true);
  fill(g, ph, "#f28fb2"); ink(g, ph, { w: LW * 0.5, seed: s + 1, pieces: 1 });
  brush(g, [P(-4, -1.5), P(32, -1.5)], 3, s + 2, [0.05, 0.05], { color: "#2c2c34" });
}
function cordlessDraw(g, wr, ha, hs, s) { // cordless handset (back side toward us), stubby antenna on top
  const d = dirv(ha), n = [-d[1], d[0]], c0 = add(wr, d, hs * 0.55), P = (u, v) => [c0[0] + d[0] * u + n[0] * v, c0[1] + d[1] * u + n[1] * v];
  brush(g, [P(24, 3), P(36, 4)], 5.5, s, [0.1, 0.2]); brush(g, [P(24, 3), P(35, 4)], 3, s + 1, [0.1, 0.2], { color: "#3a3a42" });
  const ph = shp([P(-20, -6), P(-8, -6.5), P(26, -5.5), P(27, 5.5), P(-8, 6.5), P(-20, 6)], s + 2, 0.35);
  fill(g, ph, "#e6e0d0"); shade(g, ph, { color: "#e6e0d0", s: 2.5 });
  if (DET) for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) dab(g, ...P(14 + i * 3.5, j * 2.6), 0.9, 0.9, "#6c6f78", s + 5 + i * 3 + j);
  ink(g, ph, { w: LW * 0.55, seed: s + 3, pieces: 1 });
}
function ropeDraw(g, J, mode, s, col, hs) {
  const [Lh, Rh] = J.arms.map((Ar) => add(Ar.wr, dirv(Ar.def.ha ?? D), hs * 1.5));
  const crown = J.head.y - 60, mid = (Lh[0] + Rh[0]) / 2;
  const Q = mode === "over"
    ? [Lh, [Lh[0] - 34, Lh[1] - 90], [mid - 40, crown - 18], [mid + 40, crown - 18], [Rh[0] + 34, Rh[1] - 90], Rh]
    : [Lh, [Lh[0] - 10, SOLE - 26], [mid - 46, SOLE + 1], [mid + 46, SOLE + 1], [Rh[0] + 10, SOLE - 26], Rh];
  brush(g, Q, 5.4, s, [0.05, 0.05], { jit: 0.08 });
  brush(g, Q, 3, s + 1, [0.05, 0.05], { color: col, jit: 0.06 });
}
function ropeHandles(g, J, s, hs) {
  for (const Ar of J.arms) { const d = dirv(Ar.def.ha ?? D), a = add(Ar.wr, d, hs * 0.1), b = add(Ar.wr, d, hs * 1.55); brush(g, [a, b], 7.5, s + Ar.side, [0.1, 0.1]); brush(g, [a, b], 4.6, s + 2 + Ar.side, [0.1, 0.1], { color: "#d9a066" }); }
}
function beanbagDraw(g, J, s, col) {
  const x = J.pel[0], top = J.chest[1] - 4, y0 = SOLE;
  const P = shp([[x - 84, y0 - 2], [x - 40, y0 + 2], [x + 40, y0 + 2], [x + 84, y0 - 2], [x + 92, y0 - 34], [x + 70, top + 36], [x + 34, top + 2], [x - 30, top], [x - 70, top + 32], [x - 92, y0 - 32]], s, 1.2);
  garment(g, P, col, s, { wash: false, s: 8 });
  if (DET) { brush(g, [[x - 64, top + 46], [x - 50, top + 70], [x - 58, y0 - 30]], 1.6, s + 3, [0.3, 0.3], { color: mix(col, INK, 0.45) }); brush(g, [[x + 60, top + 40], [x + 54, y0 - 40]], 1.6, s + 4, [0.3, 0.3], { color: mix(col, INK, 0.45) }); }
}
/** video 03 props, by layer: back (beanbag, rope behind), mid (the bike, between the far and near legs), hand (held
 *  props, under the hands), afterHands, top (falling ball, rope under the feet, controller cable, tap marks) */
function props3(g, layer, { P, O, S, J, s }) {
  const k = J.k, c = O.col, pts = J.pts || {}, L = J.arms[0], R = J.arms[1], hs = 12.5 * k * (P.handK ?? 1);
  if (layer === "back") {
    if (S.bag) beanbagDraw(g, J, s + 860, c.bag || "#3c5a8a");
    if (S.rope === "over") ropeDraw(g, J, "over", s + 870, c.rope || "#ff5fa8", hs);
  } else if (layer === "mid") {
    if (S.prop === "bmx" && J.bike) drawBike(g, J.bike, O, s + 880);
  } else if (layer === "hand") {
    if (S.ball === "over") ballDraw(g, pts.ball, s + 890, false);
    if (S.prop === "gamepad") gamepadDraw(g, pts.pad, S.pad?.[2] ?? 0, s + 892);
    if (S.prop === "popsicle") popsicleDraw(g, L.wr, L.def.ha ?? U, hs, s + 894);
    if (S.prop === "pillowPhone") { phoneFlat(g, add(R.wr, dirv(R.def.ha ?? 0), hs * 0.3), R.def.ha ?? 0, s + 896); pillowDraw(g, pts.pillow, true, s + 897); }
    if (S.prop === "pillow") pillowDraw(g, pts.pillow, false, s + 897);
    if (S.prop === "selfie") { const a = R.def.ha ?? U, p = add(R.wr, dirv(a), hs * 0.9); phoneBack(g, p[0], p[1], a + PI / 2, s + 898); }
    if (S.prop === "cordless") cordlessDraw(g, R.wr, R.def.ha ?? U, hs, s + 899);
    if (S.prop === "rope") ropeHandles(g, J, s + 900, hs);
  } else if (layer === "top") {
    if (S.ball === "drop") ballDraw(g, pts.ball, s + 890, true);
    if (S.rope === "under") ropeDraw(g, J, "under", s + 870, c.rope || "#ff5fa8", hs);
    if (S.prop === "gamepad") cableDraw(g, pts.pad, s + 905);
    if (S.tap && DET) { const tp = add(L.wr, dirv(L.def.ha ?? PI), hs * 1.5); for (let i = 0; i < 2; i++) brush(g, [[tp[0] - 4 + i * 7, tp[1] - 8 - i * 2], [tp[0] - 2 + i * 7, tp[1] - 14 - i * 2]], 1.6, s + 910 + i, [0.3, 0.3]); }
  }
}
Object.assign(POSE_FOOTPRINT, { run: 0.42, whistle: 0.34, yellCupped: 0.34, holdBall: 0.34, dropBall: 0.34, sitRoof: 0.6, sitGamepad: 0.62, sitGamepadBag: 0.84,
  hidePhone: 0.42, danceSelfie: 0.38, jumpRope: 0.42, skate: 0.44, phoneEar: 0.34, tapFingers: 0.36, waveBig: 0.34, bmx: 0.84, bmxStop: 0.84 });

/** video 03: hands / head / prop points of a pose in cell units (to line up 3D things: a counter under the flat hand,
 *  a bed under the pillow, a window sill under the seat ...). Multiply (SOLE 500 - y) by the card's metres per unit. */
export function extraAnchors(id, pose = "stand", frame = 0) {
  const P = PEOPLE[id] || PEOPLE[EXTRA_IDS[0]], J = rig(P, poseOf(pose, frame)), cp = (p) => (p ? [p[0], p[1]] : null);
  const pts = Object.fromEntries(Object.entries(J.pts || {}).map(([k2, v]) => [k2, cp(v)]));
  return { handL: cp(J.arms[0].wr), handR: cp(J.arms[1].wr), head: { cx: J.head.x, cy: J.head.y, r: P.head.b * 1.06 }, pelvis: cp(J.pel), pts, bike: J.bike ? { BB: cp(J.bike.BB), RA: cp(J.bike.RA), FA: cp(J.bike.FA), R: J.bike.R } : null };
}

// ================================================================ video 04 additions (school bans)
// People kidBoomerMop / kidBoomerCut (our boomer boy in 1968: kidBoomer's face via seedAs, mop-top / fresh buzz cut),
// school kids boyCurly boyBuzz boyRed boyBlond girlBraids girlPony girlShort girlCurly, school adults principal68
// barber68 teach68 teach85 teach99 teach07 teach17 teach26. Outfits kid68 kid99 kid07 kid26 teacher1968 barber1968
// teacher1985 teacher1999 teacher2007 teacher2017 teacher2026. Hair mop bowl buzz curls braids bigHair, beards goatee /
// full, expressions ew squeeze smug terrified stern sad plead, 20 poses (rig4 + props4), shoes heelys / heelysUp /
// maryJane, lowers baggy / joggers. Nothing here runs for the older people / outfits / poses (hash-checked).
const DESK_K = 0.5; // desk / table top above the seat, share of the seat-to-shoulder height (cartoon torsos are short)
const CAPE = "#eef1f2", CAPE_LN = "#a9bdd3", WOOD = "#d9ad6e", STEEL = "#b9bec6";
const SPIN_COLS = ["#3fb6d6", "#ff5fa8", "#ffd23a", "#7a4fd6", "#2fd08a", "#ff7a3c", "#e8403a", "#5a5e6a"];
const CASE_COLS = ["#2c2c34", "#f28fb2", "#5fa8d3", "#e8c25a", "#7a9a6a", "#f4efe6", "#b6a3e8", "#d0453b"];
const STICK_BG = ["#7fc8e0", "#ffd23a", "#ff8a8a", "#b6e08a", "#c9a8f0", "#ffb35c"];
const MON_BG = ["#e8603a", "#3f8fd6", "#3fae6a", "#9a5fd0", "#e8c23a", "#3fb6b0"];
const MON_BODY = ["#ffd23a", "#ff8a5c", "#8fd0ff", "#b6e08a", "#f2a0d8", "#d9c0ff"];
Object.assign(ARM_B3, { blazer: 3, cardigan: 3, zipHoodie: 3, barberTunic: 1 });
Object.assign(SLEEVE3, { polo: 1 });
Object.assign(LOWER3, { baggy: 1, joggers: 1, jeans07: 1 });
Object.assign(LW3, { baggy: [40, 38, 35, 36], joggers: [37, 34, 27, 21], jeans07: [34, 31, 25, 24] });
const SHOE4 = { heelys: 1, heelysUp: 1, maryJane: 1 };

// ---------------------------------------------------------------- hair
/** mop-top: the shaggy back mass behind the head, down to the nape (the bowl cut has none) */
function mopBack(g, H, P, s, hat, neat) {
  if (hat || neat) return;
  const x = H.x, y = H.y, a = H.a, b = H.b, wd = 1.18, lo = 0.44;
  const ctrl = [[x - a * wd, y + b * lo], [x - a * (wd + 0.06), y - b * 0.2], [x - a * 0.95, y - b * 0.95], [x, y - b * 1.2], [x + a * 0.95, y - b * 0.95], [x + a * (wd + 0.06), y - b * 0.2], [x + a * wd, y + b * lo]];
  for (let i = 0; i <= 6; i++) { const u = 1 - i / 3; ctrl.push([x + u * a * (wd - 0.12), y + b * (lo + (i % 2 ? -0.1 : 0.05))]); }
  const M = shp(ctrl, s + 1, 1.0);
  hairMass(g, M, P.hair, s + 2, 0.66);
  if (DET) clipTo(g, M, () => { for (let i = 0; i < 7; i++) { const u = -0.9 + i * 0.3; brush(g, [[x + u * a * 0.9, y - b * 0.3], [x + u * a * 1.15, y + b * 0.5]], 1.3, s + 4 + i, [0.3, 0.4], { color: mix(P.hair, INK, 0.42) }); } });
}
/** mop-top front: a shaggy helmet, the fringe in pointed clumps down to the brows (the brows are drawn over it), the
 *  sides over the tops of the big ears (the lobes show); neat = a bowl cut (blunt fringe higher up, trim sides) */
function mopFront(g, H, P, s, X, neat) {
  const x = H.x, y = H.y, a = H.a, b = H.b, r = rng(s + 3);
  const side = neat ? 4 : 13, top = neat ? 6 : 9, a0 = PI - (neat ? 0.02 : 0.08), a1 = 2 * PI + (neat ? 0.02 : 0.08);
  const outer = capOuter(H, a0, a1, top, 36, (t) => { const c2 = Math.cos(a0 + (a1 - a0) * t) ** 2; return side * c2 + (neat ? 0 : (Math.floor(t * 36) % 3 === 0 ? 2.5 : 0) * c2); });
  const fx = (X.fx - x) * 0.6, fy = y + b * (neat ? -0.27 : -0.17), N = neat ? 8 : 7;
  const inner = [[x + a + side * 0.35, y + b * (neat ? 0.0 : 0.07)], [x + a * 0.97, y - b * (neat ? 0.04 : 0.02)], [x + a * 0.9, fy + (neat ? 2 : 5)]];
  for (let i = 0; i <= N * 2; i++) { // valleys (even) and clump tips (odd), the tips swept a little to screen-right
    const u = 0.84 - (1.68 * i) / (N * 2), tipD = neat ? 1.8 : 6 + r() * 4;
    inner.push([x + fx + u * a * 0.9 + (i % 2 && !neat ? 3 : 0), fy + (i % 2 ? tipD : (neat ? 0 : -1 + r() * 1.5)) + (neat ? 0 : u * 2)]);
  }
  inner.push([x - a * 0.9, fy + (neat ? 2 : 5)], [x - a * 0.97, y - b * (neat ? 0.04 : 0.02)], [x - a - side * 0.35, y + b * (neat ? 0.0 : 0.07)]);
  const M = wobble(resample([...outer, ...inner], true, 1.5), neat ? 0.4 : 0.7, s + 6, true);
  fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
  if (DET) clipTo(g, M, () => {
    const n = neat ? 13 : 11, dk = mix(P.hair, INK, neat ? 0.32 : 0.42);
    for (let i = 0; i < n; i++) { const u = -0.95 + (i * 1.9) / (n - 1); brush(g, [[x + u * a * 0.3, y - b * 1.1], [x + u * a * 0.8, y - b * 0.62], [x + u * a * 1.0 + fx * 0.5, fy + 5]], neat ? 1.1 : 1.3, s + 10 + i, [0.3, 0.3], { color: dk }); }
    if (neat) brush(g, [[x - a * 0.5, y - b * 0.95], [x, y - b * 1.08], [x + a * 0.45, y - b * 0.96]], 2.4, s + 30, [0.3, 0.3], { color: mix(P.hair, PAPER, 0.3) });
  });
  ink(g, M, { w: LW * (neat ? 0.55 : 0.62), seed: s + 7 });
  if (DET && !neat) brush(g, [[x - 6, y - b - 7], [x + 4, y - b - 16], [x + 12, y - b - 11]], 3, s + 9, [0.2, 0.6], { color: mix(P.hair, INK, 0.5) });
}
Object.assign(HAIR, {
  mop: { back(g, H, P, s, hat) { mopBack(g, H, P, s, hat, false); }, front(g, H, P, s, X) { mopFront(g, H, P, s, X, false); } },
  bowl: { back(g, H, P, s, hat) { mopBack(g, H, P, s, hat, true); }, front(g, H, P, s, X) { mopFront(g, H, P, s, X, true); } },
  buzz: { // a fresh short buzz cut (after the barber): the scalp shows through, a high clean hairline
    front(g, H, P, s) {
      const outer = capOuter(H, PI, PI * 2, 2.2, 26);
      const inner = [[H.x + H.a, H.y - H.b * 0.12], [H.x + H.a * 0.86, H.y - H.b * 0.46], [H.x + H.a * 0.42, H.y - H.b * 0.64], [H.x + H.a * 0.08, H.y - H.b * 0.6], [H.x - H.a * 0.2, H.y - H.b * 0.66], [H.x - H.a * 0.62, H.y - H.b * 0.58], [H.x - H.a * 0.9, H.y - H.b * 0.42], [H.x - H.a, H.y - H.b * 0.12]];
      const M = shp([...outer, ...inner], s + 4, 0.45), col = mix(P.hair, SKIN, 0.28);
      fill(g, M, col); shade(g, M, { color: col, s: 3 });
      if (DET) clipTo(g, M, () => { const r = rng(s + 9), dk = mix(P.hair, INK, 0.25); for (let i = 0; i < 70; i++) dab(g, H.x - H.a + r() * H.a * 2, H.y - H.b * 1.06 + r() * H.b * 0.98, 0.9, 0.8, dk, s + 20 + i); });
      ink(g, M, { w: LW * 0.48, seed: s + 5, pieces: 1 });
    },
  },
  curls: { // short curly hair: a bumpy cap a little wider than the head, curl ticks
    back(g, H, P, s, hat) {
      if (hat) return;
      const cx = H.x, cy = H.y - H.b * 0.32, rx = H.a * 1.16, ry = H.b * 0.9, r = rng(s), pts = [];
      for (let i = 0; i < 80; i++) { const t = (i / 80) * PI * 2, R = 1 + 0.07 * Math.abs(Math.sin(t * 8 + r())); pts.push([cx + Math.cos(t) * rx * R, Math.min(H.y + H.b * 0.3, cy + Math.sin(t) * ry * R)]); }
      hairMass(g, wobble(pts, 0.6, s + 1, true), P.hair, s + 2, 0.62);
    },
    front(g, H, P, s) {
      const outer = capOuter(H, PI * 0.97, PI * 2.03, 6, 44, (t) => 4 * Math.abs(Math.sin(t * PI * 11)));
      const r = rng(s + 3), inner = [[H.x + H.a * 1.02, H.y - H.b * 0.02]];
      for (let i = 0; i <= 8; i++) { const u = 0.86 - i * 0.215; inner.push([H.x + u * H.a, H.y - H.b * (0.46 + 0.1 * (1 - u * u)) + (i % 2 ? 5 : -1) + r()]); }
      inner.push([H.x - H.a * 1.02, H.y - H.b * 0.02]);
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { const lt = mix(P.hair, PAPER, 0.25); for (let i = 0; i < 12; i++) { const px = H.x - H.a * 0.85 + (i % 6) * H.a * 0.34 + (i > 5 ? H.a * 0.17 : 0), py = H.y - H.b * (i > 5 ? 0.66 : 0.92) + r() * 4; brush(g, [[px - 3, py + 1], [px - 1, py - 3], [px + 3, py - 2], [px + 2, py + 2]], 1.4, s + 12 + i, [0.3, 0.3], { color: lt }); } });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
    },
  },
  braids: { // centre part, two plaits falling in front of the shoulders, bobbles
    front(g, H, P, s, X) {
      const outer = capOuter(H, PI * 0.97, PI * 2.03, 4, 24), part = X.fx;
      const inner = [[H.x + H.a, H.y + H.b * 0.05], [H.x + H.a * 0.8, H.y - H.b * 0.45], [part + H.a * 0.35, H.y - H.b * 0.62], [part + 2, H.y - H.b * 0.86], [part - 2, H.y - H.b * 0.86], [part - H.a * 0.35, H.y - H.b * 0.62], [H.x - H.a * 0.8, H.y - H.b * 0.45], [H.x - H.a, H.y + H.b * 0.05]];
      const M = shp([...outer, ...inner], s + 4, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 4 });
      if (DET) clipTo(g, M, () => { for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) brush(g, [[part + sd * 3, H.y - H.b - 2], [part + sd * (12 + i * 9), H.y - H.b * 0.8], [H.x + sd * H.a * (0.8 + i * 0.06), H.y - H.b * 0.2]], 1.2, s + 10 + i + sd * 5, [0.3, 0.4], { color: mix(P.hair, PAPER, 0.2) }); });
      ink(g, M, { w: LW * 0.6, seed: s + 5 });
      for (const sd of [-1, 1]) { // a plait: a chain of lobes from behind the ear down to the chest, then a bobble and a tuft
        const x0 = H.x + sd * H.a * 0.92, y0 = H.y + H.b * 0.08, n = 6, seg = H.b * 0.27, wv = H.a * 0.17;
        for (let i = n - 1; i >= 0; i--) {
          const cy = y0 + seg * (i + 0.5), cx = x0 + sd * (3 + i * 1.2) + (i % 2 ? 2 : -2);
          const Lb = blob(cx, cy, wv, seg * 0.62, { seed: s + 30 + i + sd * 7, wob: 0.06, rot: (i % 2 ? 0.35 : -0.35) * sd, n: 30 });
          fill(g, Lb, P.hair); ink(g, Lb, { w: LW * 0.45, seed: s + 40 + i + sd * 7, pieces: 1, k: 0.4 });
        }
        const ty = y0 + seg * n + 2, tx = x0 + sd * (3 + n * 1.2);
        const tu = shp([[tx - 4, ty + 2], [tx + 4, ty + 2], [tx + 6, ty + 12], [tx, ty + 10], [tx - 5, ty + 12]], s + 54 + sd, 0.5);
        fill(g, tu, P.hair); ink(g, tu, { w: 1.4, seed: s + 56 + sd, pieces: 1 });
        const Bb = blob(tx, ty, 5.5, 4.5, { wob: 0.06, seed: s + 50 + sd, n: 28 });
        fill(g, Bb, P.ties || "#ff7a3c"); ink(g, Bb, { w: 1.5, seed: s + 52 + sd, pieces: 1 });
      }
    },
  },
  bigHair: { // 1985 teased big hair: a wide, high mass to the shoulders, feathered bangs swept back
    back(g, H, P, s, hat) {
      if (hat) return;
      const cx = H.x, cy = H.y - H.b * 0.22, rx = H.a * 1.55, ry = H.b * 1.22, r = rng(s), pts = [], yb = H.y + H.b * 0.95;
      for (let i = 0; i < 100; i++) { const t = (i / 100) * PI * 2, R = 1 + 0.045 * Math.sin(t * 7 + r() * 0.5); pts.push([cx + Math.cos(t) * rx * R, Math.min(yb + 6 * Math.sin(t * 9), cy + Math.sin(t) * ry * R)]); }
      const M = wobble(pts, 0.8, s + 1, true);
      hairMass(g, M, P.hair, s + 2, 0.7);
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, j = i >> 1; brush(g, [[cx + sd * rx * 0.3, cy - ry * 0.7 + j * 6], [cx + sd * rx * (0.75 + j * 0.04), cy - ry * 0.1 + j * 10], [cx + sd * rx * (0.8 + j * 0.03), yb - 10 + j * 2]], 1.4, s + 10 + i, [0.3, 0.4], { color: mix(P.hair, INK, 0.4) }); } });
    },
    front(g, H, P, s) {
      const x = H.x, y = H.y, a = H.a, b = H.b, outer = capOuter(H, PI * 0.95, PI * 2.05, 9, 28);
      const inner = [[x + a * 1.05, y - b * 0.02], [x + a * 0.9, y - b * 0.38], [x + a * 0.58, y - b * 0.5], [x + a * 0.36, y - b * 0.66], [x + a * 0.08, y - b * 0.5], [x - a * 0.22, y - b * 0.6], [x - a * 0.5, y - b * 0.48], [x - a * 0.8, y - b * 0.56], [x - a * 0.95, y - b * 0.3], [x - a * 1.05, y - b * 0.02]];
      const M = shp([...outer, ...inner], s + 4, 0.7);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 6; i++) { const u = -0.8 + i * 0.32; brush(g, [[x + u * a * 0.5, y - b * 0.55], [x + u * a * 0.8, y - b * 0.95], [x + u * a * 1.05, y - b * 0.7]], 1.4, s + 10 + i, [0.3, 0.4], { color: mix(P.hair, INK, 0.38) }); } });
      ink(g, M, { w: LW * 0.62, seed: s + 5 });
    },
  },
});

// ---------------------------------------------------------------- tops
/** a lanyard: two cords from the collar to an ID badge on the chest (teachers 2007+) */
function lanyard4(g, { J, B, toW, c, fu, s }) {
  const { SP, nw } = B, k = J.k, bv = SP - 54 * k, bu = fu + 2;
  const A1 = toW([[fu - nw - 3, SP + 2]])[0], A2 = toW([[fu + nw + 3, SP + 2]])[0], T = toW([[bu, bv + 1]])[0];
  for (const [p, sd] of [[A1, -1], [A2, 1]]) { const m = lerpP(p, T, 0.5), Q = [p, [m[0] + sd * 2.5, m[1]], T]; brush(g, Q, 3.6, s + 1 + sd, [0.05, 0.05]); brush(g, Q, 2.1, s + 3 + sd, [0.05, 0.05], { color: c.lanyard || "#2f6fb8" }); }
  const bw = 10 * k, bh = 13 * k, card = shp(toW([[bu - bw, bv], [bu + bw, bv], [bu + bw, bv - bh * 2], [bu - bw, bv - bh * 2]]), s + 5, 0.25, true);
  fill(g, card, c.badge || PAPER);
  if (DET) {
    fill(g, shp(toW([[bu - bw * 0.72, bv - bh * 0.4], [bu - bw * 0.05, bv - bh * 0.4], [bu - bw * 0.05, bv - bh * 1.3], [bu - bw * 0.72, bv - bh * 1.3]]), s + 7, 0.2, true), mix(SKIN, COOL, 0.15));
    for (let i = 0; i < 3; i++) brush(g, toW([[bu + bw * 0.15, bv - bh * (0.5 + i * 0.35)], [bu + bw * 0.75, bv - bh * (0.5 + i * 0.35)]]), 1.1, s + 8 + i, [0.1, 0.1], { color: "#8a8f99" });
  }
  ink(g, card, { w: 1.5, seed: s + 6, pieces: 1, k: 0.3 });
  const cp = toW([[bu, bv + 2]])[0]; dab(g, cp[0], cp[1], 2.2, 2.6, STEEL, s + 12);
}
function star4(g, x, y, r, col, s) { const Q = []; for (let i = 0; i < 10; i++) { const t = -D + (i * PI) / 5, rr = i % 2 ? r * 0.45 : r; Q.push([x + Math.cos(t) * rr, y + Math.sin(t) * rr]); } const S2 = shp(Q, s, 0.2, true); fill(g, S2, col); ink(g, S2, { w: 1.1, seed: s + 1, pieces: 1, k: 0.2 }); }
Object.assign(TOP3, {
  polo(g, { O, J, s, B, toW, c, fu }) { // knit polo: collar, placket, buttons (kid68 v0: red / white stripes); teachers: lanyard
    const { SP, nw, ww, hem } = B, k = J.k, st = Math.max(9, 15 * k), striped = c.stripe && c.stripe !== c.top, cc = c.collar || c.top;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, striped ? () => { for (let v = SP - 10 * k; v > -hem - st; v -= st) brush(g, toW([[-ww * 1.8, v], [fu, v - 1], [ww * 1.8, v]]), st * 0.46, s + 20 + v, [0.02, 0.02], { color: c.stripe, jit: 0.06 }); } : null, { always: true });
    const pl = shp(toW([[fu - 4.5, SP + 2], [fu + 4.5, SP + 2], [fu + 4.5, SP - 26 * k], [fu - 4.5, SP - 26 * k]]), s + 3, 0.3, true);
    fill(g, pl, cc); ink(g, pl, { w: 1.4, seed: s + 4, pieces: 1, k: 0.3 });
    for (let i = 0; i < 2; i++) { const p = toW([[fu + 0.5, SP - 8 * k - i * 11 * k]])[0]; dab(g, p[0], p[1], 1.8, 1.8, mix(cc, INK, 0.5), s + 5 + i); }
    for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 2), SP + 6], [fu + side * (nw + 13), SP - 3], [fu + side * (nw + 9), SP - 10], [fu + side * 2, SP - 7]]), s + 7 + side, 0.35, true); fill(g, C, cc); shade(g, C, { color: cc, s: 2 }); ink(g, C, { w: 1.8, seed: s + 9 + side, pieces: 1, k: 0.3 }); }
    if (O.lanyard) lanyard4(g, { J, B, toW, c, fu, s: s + 40 });
    return T;
  },
  dress68(g, { P, J, s, B, toW, c, fu }) { // 1968 schoolgirl: A-line dress to the knee, round (Peter Pan) collar, sash, buttons
    const { SP, nw, sw, cw, ww, hw } = B, k = J.k, T = P.tK ?? 1, L = LEN.th * k * (P.legK ?? 1) * 0.95;
    const half = [[nw, SP + 3], [sw * 0.7, SP + 1], [sw, SP - 9 * T], [cw, SP - 30 * T], [ww * 0.96, SP * 0.42], [hw * 1.28, -L * 0.4], [hw * 1.62, -L]];
    const pts = [...half.map(([u, v]) => [-u, v]), [0, -L - 2], ...half.slice().reverse()];
    const Dr = garment3(g, shp(toW(pts), s, 0.9), c.top, s, () => {
      if (c.sash) brush(g, toW([[-ww * 1.4, SP * 0.42], [ww * 1.4, SP * 0.42]]), 6 * k + 2, s + 20, [0.02, 0.02], { color: c.sash, jit: 0.05 });
      for (const u of [-0.55, 0, 0.55]) brush(g, toW([[u * hw, SP * 0.36], [u * hw * 1.7, -L + 3]]), 1.3, s + 22 + u, [0.2, 0.3], { color: mix(c.top, INK, 0.38) });
    }, { always: true });
    for (const side of [-1, 1]) { const q = toW([[fu + side * (nw + 5), SP - 1]])[0], C = blob(q[0], q[1], 8 * k + 3, 5.5 * k + 2, { seed: s + 30 + side, wob: 0.05, rot: side * 0.3, n: 30 }); fill(g, C, c.collar || PAPER); ink(g, C, { w: 1.6, seed: s + 32 + side, pieces: 1, k: 0.3 }); }
    for (let i = 0; i < 3; i++) { const p = toW([[fu + 0.5, SP - 16 - i * 12 * k]])[0]; dab(g, p[0], p[1], 1.9, 1.9, c.collar || PAPER, s + 34 + i); }
    return Dr;
  },
  zipHoodie(g, { P, J, s, B, toW, c, fu, body }) { // 2007: an open zip hoodie over a tee with a little star print
    const { SP, nw, sw, cw, ww, hw, hem } = B, k = J.k, T = P.tK ?? 1;
    const hood = shp(toW([[fu - nw - 14, SP + 4], [fu - nw - 10, SP + 17], [fu, SP + 13], [fu + nw + 10, SP + 17], [fu + nw + 14, SP + 4]]), s + 2, 0.6);
    garment(g, hood, tone(c.top, 0.12), s + 2, { w: LW * 0.7, s: 3 });
    body(c.shirt, { ds: 40, wash: false });
    crewNeck(g, toW, fu, nw, SP, s + 3);
    if (DET) { const p = toW([[fu, SP - 30 * k]])[0]; star4(g, p[0], p[1], 6 * k + 2, c.print, s + 4); }
    for (const side of [-1, 1]) {
      const pts = [[fu + side * (nw + 3), SP + 4], [side * sw * 0.72, SP + 1], [side * sw, SP - 9 * T], [side * cw, SP - 30 * T], [side * ww * 1.02, SP * 0.42], [side * hw * 1.02, 3], [side * hw * 1.04, -hem], [fu + side * 11, -hem - 1], [fu + side * 9, SP * 0.4], [fu + side * (nw + 2), SP - 18]];
      garment(g, shp(toW(pts), s + side * 5, 0.6), c.top, s + side * 5, { wash: true, dbl: 0, w: LW * 0.85 });
      brush(g, toW([[fu + side * (nw + 2.5), SP - 16], [fu + side * 9.5, SP * 0.4], [fu + side * 11, -hem + 1]]), 2.2, s + 8 + side, [0.05, 0.05], { color: c.zip || "#c9ccd2" });
      if (DET) brush(g, toW([[fu + side * 13, SP * 0.18], [side * hw * 0.8, SP * 0.06]]), 1.3, s + 10 + side, [0.2, 0.2], { color: mix(c.top, INK, 0.4) });
      brush(g, toW([[fu + side * (nw + 1), SP + 2], [fu + side * (nw + 2), SP - 20 * k]]), 1.8, s + 12 + side, [0.1, 0.4], { color: PAPER });
    }
    return null;
  },
  tieShirt(g, { J, s, B, toW, c, fu, w }) { // 1968 teacher: white short-sleeve shirt, narrow straight tie with a clip, pens, belt
    const { SP, nw, sw, hw } = B, k = J.k;
    const T = garment(g, shp(toW(B.pts), s, 0.9), c.top, s, { wash: true, dbl: DET ? 0.12 : 0 });
    if (DET) brush(g, toW([[fu + 1, SP - 10], [fu + 1.5, 8]]), 1.2, s + 16, [0.05, 0.1]);
    const tl = 58 * k, tie = shp(toW([[fu - 2.6, SP - 2], [fu + 2.6, SP - 2], [fu + 3.4, SP - tl + 6], [fu, SP - tl], [fu - 3.4, SP - tl + 6]]), s + 4, 0.25, true);
    fill(g, tie, c.tie); ink(g, tie, { w: 1.4, seed: s + 5, pieces: 1, k: 0.3 });
    const knot = shp(toW([[fu - 3.6, SP + 3], [fu + 3.6, SP + 3], [fu + 2.6, SP - 3], [fu - 2.6, SP - 3]]), s + 6, 0.25, true);
    fill(g, knot, mix(c.tie, INK, 0.15)); ink(g, knot, { w: 1.3, seed: s + 7, pieces: 1 });
    brush(g, toW([[fu - 5, SP - 30 * k], [fu + 5, SP - 30 * k]]), 1.8, s + 8, [0.1, 0.1], { color: c.clip || GOLD });
    for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 1), SP + 4], [fu + side * (nw + 10), SP - 6], [fu + side * 3, SP - 12]]), s + 9 + side, 0.3, true); fill(g, C, c.top); ink(g, C, { w: 1.6, seed: s + 11 + side, pieces: 1, k: 0.3 }); }
    if (DET) {
      const pu = fu + sw * 0.32, pk = toW([[pu, SP - 24], [pu + sw * 0.36, SP - 24], [pu + sw * 0.36, SP - 40], [pu, SP - 40]]);
      for (let i = 0; i < 2; i++) brush(g, toW([[pu + 4 + i * 5, SP - 17], [pu + 4.5 + i * 5, SP - 30]]), 2.6, s + 13 + i, [0.1, 0.1], { color: i ? "#c0392b" : (c.pen || "#2f4f7a") });
      ink(g, pk, { w: 1.3, seed: s + 15, pieces: 1, k: 0.2 });
    }
    const belt = shp(toW([[-hw * 1.02, 9], [hw * 1.02, 9], [hw * 1.03, 1], [-hw * 1.03, 1]]), s + 17, 0.3, true);
    fill(g, belt, c.belt); ink(g, belt, { w: 1.6, seed: s + 18, pieces: 1, k: 0.3 });
    const [bx, by] = w(fu, 5); fill(g, shp([[bx - 4, by - 4], [bx + 4, by - 4], [bx + 4, by + 4], [bx - 4, by + 4]], s + 19, 0.3, true), c.buckle);
    return T;
  },
  barberTunic(g, { J, s, B, toW, c, fu }) { // 1968 barber: white tunic, stand collar, side-buttoned, a comb in the breast pocket
    const { SP, nw, sw, hem } = B;
    const T = garment(g, shp(toW(B.pts), s, 0.9), c.top, s, { wash: true, dbl: DET ? 0.12 : 0 });
    const col = shp(toW([[fu - nw - 3, SP + 8], [fu + nw + 3, SP + 8], [fu + nw + 4, SP - 1], [fu - nw - 4, SP - 1]]), s + 3, 0.35);
    garment(g, col, c.top, s + 3, { w: LW * 0.55, s: 2 });
    const edge = toW([[fu + nw + 3, SP - 1], [fu + sw * 0.42, SP - 14], [fu + sw * 0.5, SP - 40], [fu + sw * 0.5, -hem + 2]]);
    brush(g, edge, 1.7, s + 5, [0.05, 0.15]);
    for (const t of [0.12, 0.34, 0.56, 0.78]) { const cp = cutPath(edge, t), p = cp[cp.length - 1]; dab(g, p[0] - 3.5, p[1], 2.1, 2.1, c.trim || "#c9d4dc", s + 6 + t * 10); }
    const pu = fu - sw * 0.72, pk = toW([[pu, SP - 24], [pu + sw * 0.4, SP - 24], [pu + sw * 0.4, SP - 42], [pu, SP - 42]]);
    const cm = shp(toW([[pu + 3, SP - 12], [pu + 7, SP - 12], [pu + 7.5, SP - 30], [pu + 2.5, SP - 30]]), s + 11, 0.2, true);
    fill(g, cm, c.comb || "#2f2f36");
    if (DET) for (let i = 0; i < 4; i++) brush(g, toW([[pu + 3 + i * 1.3, SP - 13], [pu + 3 + i * 1.3, SP - 17]]), 0.8, s + 12 + i, [0.1, 0.1], { color: c.top });
    fill(g, shp(pk, s + 16, 0.2, true), c.top); ink(g, pk, { w: 1.4, seed: s + 17, pieces: 1, k: 0.2 });
    return T;
  },
  blazer(g, { J, s, B, toW, c, fu, body }) { // 1985 teacher: blouse with a soft bow, open blazer, wide lapels, big shoulders (pad)
    const { SP, nw, sw, cw, ww, hw, hem } = B;
    body(c.shirt, { ds: 40, wash: false });
    for (const side of [-1, 1]) {
      const pts = [[fu + side * (nw + 1), SP + 3], [side * sw * 0.72, SP + 1], [side * sw, SP - 9], [side * cw, SP - 30], [side * ww * 1.02, SP * 0.42], [side * hw, 3], [side * hw * 1.03, -hem], [fu + side * 6, -hem - 1], [fu + side * 4, SP * 0.4], [fu + side * (nw + 2), SP - 26]];
      garment(g, shp(toW(pts), s + side * 5, 0.6), c.top, s + side * 5, { wash: true, dbl: 0, w: LW * 0.9 });
      const lp = shp(toW([[fu + side * (nw + 1), SP + 3], [fu + side * (nw + 15), SP - 6], [fu + side * (nw + 12), SP - 16], [fu + side * (nw + 5), SP - 30], [fu + side * 4, SP * 0.42 + 2], [fu + side * (nw + 2), SP - 26]]), s + 8 + side, 0.4, true);
      fill(g, lp, tone(c.top, 0.2)); ink(g, lp, { w: LW * 0.4, seed: s + 10 + side, pieces: 1, k: 0.35 });
    }
    for (let i = 0; i < 2; i++) { const p = toW([[fu - 10, SP * 0.42 - 6 - i * 16]])[0]; dab(g, p[0], p[1], 2.8, 2.8, c.btn || GOLD, s + 14 + i); }
    const bw0 = toW([[fu, SP - 2]])[0];
    for (const side of [-1, 1]) {
      const Tl = shp([[bw0[0] + side * 1, bw0[1] + 2], [bw0[0] + side * 5, bw0[1] + 3], [bw0[0] + side * 7, bw0[1] + 20], [bw0[0] + side * 2, bw0[1] + 18]], s + 24 + side, 0.4);
      fill(g, Tl, c.bow || c.shirt); ink(g, Tl, { w: 1.3, seed: s + 26 + side, pieces: 1 });
      const L1 = blob(bw0[0] + side * 7, bw0[1] + 1, 7, 4.5, { seed: s + 20 + side, wob: 0.06, rot: side * 0.25, n: 28 });
      fill(g, L1, c.bow || c.shirt); ink(g, L1, { w: 1.4, seed: s + 22 + side, pieces: 1 });
    }
    dab(g, bw0[0], bw0[1] + 1, 3, 3, mix(c.bow || c.shirt, INK, 0.15), s + 28);
    return null;
  },
  sweaterVest(g, { J, s, B, toW, c, fu, body }) { // 1999 teacher: long-sleeve shirt + tie under a V-neck sweater vest (argyle hint)
    const { SP, nw, sw, cw, ww, hw, hem } = B, k = J.k;
    body(c.top, { ds: 40, wash: false });
    for (const side of [-1, 1]) { const C = shp(toW([[fu + side * (nw - 1), SP + 4], [fu + side * (nw + 10), SP - 6], [fu + side * 3, SP - 12]]), s + 3 + side, 0.3, true); fill(g, C, c.top); ink(g, C, { w: 1.6, seed: s + 5 + side, pieces: 1, k: 0.3 }); }
    const tie = shp(toW([[fu - 3.5, SP - 1], [fu + 3.5, SP - 1], [fu + 5, SP - 30], [fu, SP - 36], [fu - 5, SP - 30]]), s + 7, 0.3, true);
    fill(g, tie, c.tie); ink(g, tie, { w: 1.4, seed: s + 8, pieces: 1, k: 0.3 });
    const vb = SP - 40, pts = [[fu - nw - 4, SP + 2], [-sw * 0.6, SP + 1], [-cw * 0.84, SP - 28], [-ww, SP * 0.42], [-hw, 3], [-hw * 1.03, -hem], [0, -hem - 2], [hw * 1.03, -hem], [hw, 3], [ww, SP * 0.42], [cw * 0.84, SP - 28], [sw * 0.6, SP + 1], [fu + nw + 4, SP + 2], [fu, vb]];
    const V = garment3(g, shp(toW(pts), s + 10, 0.6, true), c.vest, s + 10, () => {
      const dk = c.vest2 || mix(c.vest, PAPER, 0.35), st = 16 * k;
      for (let i = -6; i <= 6; i++) { brush(g, toW([[i * st - 60, SP + 10], [i * st + 60, -hem - 20]]), 1.3, s + 20 + i, [0.02, 0.02], { color: dk, jit: 0.1 }); brush(g, toW([[i * st + 60, SP + 10], [i * st - 60, -hem - 20]]), 1.3, s + 40 + i, [0.02, 0.02], { color: dk, jit: 0.1 }); }
    });
    brush(g, toW([[-hw * 1.02, -hem + 6], [hw * 1.02, -hem + 6]]), 1.4, s + 60, [0.1, 0.1], { color: mix(c.vest, INK, 0.45) });
    brush(g, toW([[fu - nw - 2, SP + 1], [fu, vb + 4], [fu + nw + 2, SP + 1]]), 1.4, s + 61, [0.1, 0.1], { color: mix(c.vest, INK, 0.45) });
    return V;
  },
  cardigan(g, { O, J, s, B, toW, c, fu, body }) { // open cardigan over a plain top (teachers 2007 / 2026), lanyard on top
    const { SP, nw, sw, cw, ww, hw, hem } = B;
    body(c.shirt, { ds: 40, wash: false });
    brush(g, toW([[fu - nw - 3, SP + 3], [fu, SP - 8], [fu + nw + 3, SP + 3]]), 1.8, s + 2, [0.1, 0.1]);
    for (const side of [-1, 1]) {
      const pts = [[fu + side * (nw + 1), SP + 3], [side * sw * 0.72, SP + 1], [side * sw, SP - 9], [side * cw, SP - 30], [side * ww * 1.02, SP * 0.42], [side * hw * 1.02, 3], [side * hw * 1.05, -hem], [fu + side * 16, -hem - 1], [fu + side * 14, SP * 0.35], [fu + side * (nw + 5), SP - 30]];
      garment(g, shp(toW(pts), s + side * 5, 0.6), c.top, s + side * 5, { wash: true, dbl: 0, w: LW * 0.85 });
      if (DET) brush(g, toW([[fu + side * 16.5, -hem + 7], [side * hw * 1.0, -hem + 7]]), 1.3, s + 8 + side, [0.1, 0.1], { color: mix(c.top, INK, 0.4) });
      if (DET) brush(g, toW([[fu + side * (nw + 6), SP - 28], [fu + side * 15, SP * 0.36], [fu + side * 17, -hem + 2]]), 1.2, s + 10 + side, [0.1, 0.1], { color: mix(c.top, INK, 0.35) });
    }
    for (let i = 0; i < 4; i++) { const p = toW([[fu - 14.5 + i * 0.6, SP * 0.3 - i * 15 + 22]])[0]; dab(g, p[0], p[1], 2, 2, mix(c.top, PAPER, 0.45), s + 14 + i); }
    if (O.lanyard) lanyard4(g, { J, B, toW, c, fu, s: s + 40 });
    return null;
  },
});

// ---------------------------------------------------------------- legs + shoes
/** joggers: an elastic ankle cuff + a side stripe; baggy jeans: a seam and folds where the hem piles on the shoe */
function legs4(g, L, path, ws, lk, c, low, s) {
  if (low === "joggers") {
    const sp = subPath(path, 0.88, 1);
    if (sp.length >= 2) limb(g, sp, [ws[3] + 2, ws[3] + 2, ws[3] + 2, ws[3] + 2].slice(0, sp.length), { color: mix(c.pants, INK, 0.12), seed: s + 4 });
    if (DET) brush(g, subPath(path, 0.25, 0.85).map((p) => [p[0] + L.side * 8 * lk, p[1]]), 1.6, s + 6, [0.2, 0.2], { color: c.stripe || mix(c.pants, PAPER, 0.3) });
  } else if (DET) {
    brush(g, [lerpP(L.hip, L.kn, 0.2), lerpP(L.kn, L.an, 0.85)].map((p) => [p[0] + L.side * 6 * lk, p[1]]), 1.2, s + 9, [0.2, 0.2], { color: mix(c.pants, PAPER, 0.4) });
    if (low === "baggy") for (let i = 0; i < 2; i++) { const q = lerpP(L.kn, L.an, 0.72 + i * 0.12); brush(g, [[q[0] - 9 * lk, q[1] - 2], [q[0], q[1] + 1.5], [q[0] + 8 * lk, q[1] - 1]], 1.2, s + 10 + i, [0.3, 0.3], { color: mix(c.pants, INK, 0.35) }); }
  }
}
/** heelys (a chunky skate sneaker with a wheel set in the heel, the wheel bottom on the sole line), heelysUp (the same
 *  tipped toes-up about the wheel: gliding), maryJane (girls' strap shoe) */
function shoe4(g, ax, dir, o) {
  const { len = 26, h = 13, kind, seed = 1, color = PAPER, sole: soleC = "#e0d9c8", y = SOLE } = o;
  const X = (u) => ax + dir * u * len;
  if (kind === "heelysUp") {
    const cx = X(-0.22);
    g.save(); g.translate(cx, y); g.rotate(-dir * 0.42); g.translate(-cx, -y);
    shoe4(g, ax, dir, { ...o, kind: "heelys" });
    g.restore();
    return;
  }
  if (kind === "maryJane") {
    const P = shp([[X(-0.34), y - 0.5], [X(0.1), y + 0.5], [X(0.64), y - 0.5], [X(0.76), y - h * 0.36], [X(0.58), y - h * 0.66], [X(0.2), y - h * 0.62], [X(-0.04), y - h * 0.7], [X(-0.3), y - h * 0.72], [X(-0.4), y - h * 0.4]], seed, 0.45);
    fill(g, P, color); shade(g, P, { color, s: 2.5 });
    brush(g, [[X(-0.36), y - 2.6], [X(0.7), y - 2.8]], 1.6, seed + 2, [0.1, 0.2], { color: mix(color, PAPER, 0.25) });
    ink(g, P, { w: LW * 0.66, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
    brush(g, [[X(-0.02), y - h * 0.7], [X(0.18), y - h * 0.98], [X(0.32), y - h * 0.66]], 2.4, seed + 5, [0.1, 0.1], { color: mix(color, INK, 0.2) });
    dab(g, X(0.3), y - h * 0.68, 1.4, 1.4, GOLD, seed + 6);
    return;
  }
  const top = h * 1.05, sh = 5;
  const P = shp([[X(-0.36), y - 1], [X(0.1), y + 0.5], [X(0.64), y - 0.5], [X(0.78), y - h * 0.4], [X(0.62), y - h * 0.74], [X(0.3), y - h * 0.9], [X(0.04), y - top], [X(-0.3), y - top * 0.98], [X(-0.42), y - h * 0.55]], seed, 0.5);
  fill(g, P, color); shade(g, P, { color, s: 3 });
  const S2 = shp([[X(-0.42), y + 0.5], [X(0.7), y + 0.5], [X(0.76), y - sh], [X(-0.42), y - sh]], seed + 2, 0.3, true);
  fill(g, S2, soleC); brush(g, [[X(-0.4), y - sh], [X(0.74), y - sh - 0.5]], 1.8, seed + 3, [0.1, 0.2]);
  ink(g, P, { w: LW * 0.72, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
  if (DET) for (let i = 0; i < 3; i++) brush(g, [[X(0.04 + i * 0.12), y - h * (0.86 - i * 0.1)], [X(0.13 + i * 0.12), y - h * (0.7 - i * 0.1)]], 1.4, seed + 5 + i, [0.3, 0.3]);
  const wr = Math.max(4, 0.19 * len), wx = X(-0.22), W1 = blob(wx, y - wr, wr, wr, { wob: 0.04, seed: seed + 10, n: 28 });
  fill(g, W1, o.wheel || "#3a3a44"); ink(g, W1, { w: 1.5, seed: seed + 11, pieces: 1 });
  dab(g, wx, y - wr, wr * 0.38, wr * 0.38, STEEL, seed + 12);
}

// ---------------------------------------------------------------- rig4: seat / desk, desk targets, prop anchors
function rig4(P, S, J) {
  const k = J.k, pts = J.pts || (J.pts = {}), p4 = (J.p4 = {}), hs = 12.5 * k * (P.handK ?? 1);
  if (S.sit) { // seated on a chair seen from the front: the seat surface under the pelvis, the desk / table top above it
    pts.seat = [J.pel[0], J.pel[1] + 16 * k];
    pts.desk = [J.pel[0], pts.seat[1] - (S.deskK ?? DESK_K) * (LEN.spine * k * (P.spK ?? 1) + 16 * k)]; // deskK: video 05 per-pose desk height
  }
  J.arms = J.arms.map((Ar) => {
    const Ad = Ar.def;
    if (Ad.at4 !== "desk" || !pts.desk) return Ar;
    const o = Ad.off || [0, 0];
    let T = [pts.desk[0] + o[0] * k, pts.desk[1] + o[1] * k];
    if (Ad.tip) T = add(T, dirv(Ad.ha ?? 0), -hs * (Ad.hs ?? 1) * Ad.tip);
    const r = ik2(Ar.sh, T, LEN.ua * Ar.ak, LEN.fa * Ar.ak * (Ad.fk ?? 1), Ad.elb || [Ar.side, 0.3]);
    return { ...Ar, el: r.mid, wr: r.end, def: { ...Ad, u: r.u, f: r.f } };
  });
  const L = J.arms[0], R = J.arms[1], ang = (Ar) => Ar.def.ha ?? Ar.def.f, at = (Ar, d) => add(Ar.wr, dirv(ang(Ar)), d * hs);
  switch (S.prop4) {
    case "ruler": { const g0 = at(R, 0.55); pts.rulerTop = add(g0, dirv(ang(R)), 52 * k); pts.rulerBot = add(g0, dirv(ang(R)), -16 * k); break; }
    case "scissors": pts.scissorsAt = at(L, 0.55); pts.scissors = add(pts.scissorsAt, dirv(ang(L)), 40 * k); p4.sa = ang(L); pts.combAt = at(R, 0.5); p4.ca = ang(R); break;
    case "fan": case "cardsUp": pts.cards = at(R, 0.7); p4.fa = ang(R); break;
    case "oneCard": pts.card = at(R, 1.9); p4.ca = ang(R); pts.stack = at(L, 0.75); p4.sa = ang(L); break;
    case "binderOpen": pts.binder = [pts.desk[0], pts.desk[1]]; break;
    case "binderSnap": pts.binder = lerpP(at(L, 0.6), at(R, 0.6), 0.5); break;
    case "spinner": pts.spinner = at(R, 0.95); break;
    case "phoneOut": pts.phone = at(R, 1.05); p4.pa = ang(R); break;
    case "cup": pts.cup = at(R, 0.45); break;
  }
  if (S.counterH) pts.sweep = at(R, 0.6);
}

// ---------------------------------------------------------------- props (all our own designs, no brands)
function rulerDraw(g, a, b, w, s) { // a wooden school ruler from a to b, inch ticks
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / l, d[0] / l], P = (t, v) => [a[0] + d[0] * t + n[0] * v, a[1] + d[1] * t + n[1] * v];
  const R = shp([P(0, -w / 2), P(1, -w / 2), P(1, w / 2), P(0, w / 2)], s, 0.25, true);
  fill(g, R, WOOD); shade(g, R, { color: WOOD, s: 2 });
  if (DET) for (let i = 1; i < 12; i++) brush(g, [P(i / 12, -w / 2), P(i / 12, -w / 2 + (i % 3 ? w * 0.3 : w * 0.55))], 1, s + i, [0.1, 0.1], { color: mix(WOOD, INK, 0.6) });
  ink(g, R, { w: LW * 0.45, seed: s + 20, pieces: 1, k: 0.3 });
}
function scissorsDraw(g, at, a, open, k, s) { // barber scissors: two long steel blades crossing at the pivot, finger rings at the hand
  const pv = add(at, dirv(a), 8 * k), Lb = 30 * k + 2, op = open ? 0.38 : 0.06, dk = mix(STEEL, INK, 0.5);
  for (const sd of [-1, 1]) {
    const ring = add(pv, dirv(a - sd * op / 2), -13 * k - 2), Rg = blob(ring[0], ring[1], 4 * k + 1.6, 3 * k + 1.3, { seed: s + 4 + sd, wob: 0.06, rot: a, n: 24 });
    brush(g, [ring, pv], 3, s + 6 + sd, [0.1, 0.1], { color: dk });
    ink(g, Rg, { w: 2.4, seed: s + 5 + sd, pieces: 1, k: 0.2, color: dk });
    const d = dirv(a + (sd * op) / 2), n = [-d[1], d[0]], Bl = shp([add(pv, n, -2 * k - 0.6), add(pv, d, Lb), add(pv, n, 2 * k + 0.6)], s + sd, 0.2, true);
    fill(g, Bl, STEEL); ink(g, Bl, { w: 1.3, seed: s + 2 + sd, pieces: 1, k: 0.3 });
  }
  dab(g, pv[0], pv[1], 1.6, 1.6, INK, s + 9);
}
function combDraw(g, at, a, k, s, col) { // a pocket comb along angle a from the grip
  const d = dirv(a), n = [-d[1], d[0]], P = (u, v) => [at[0] + d[0] * u + n[0] * v, at[1] + d[1] * u + n[1] * v], Lc = 30 * k, wc = 6 * k;
  const C = shp([P(-6 * k, -wc / 2), P(Lc, -wc / 2), P(Lc, wc / 2), P(-6 * k, wc / 2)], s, 0.2, true);
  fill(g, C, col);
  if (DET) for (let i = 0; i < 10; i++) brush(g, [P(4 * k + i * 2.6 * k, wc * 0.05), P(4 * k + i * 2.6 * k, wc * 0.5)], 0.9, s + i, [0.1, 0.1], { color: PAPER });
  ink(g, C, { w: 1.4, seed: s + 20, pieces: 1, k: 0.2 });
}
function grossFace(g, x, y, r, i, s) { // a gross cartoon kid face (our own): odd skin, mismatched eyes, tongue / snot / teeth, drool
  const H = blob(x, y, r, r * 1.02, { seed: s, wob: 0.07, n: 36 });
  fill(g, H, ["#9bd36a", "#f2a0b8", "#e0c060", "#a8e0d0", "#f0b070", "#c8a8f0"][i % 6]); ink(g, H, { w: 1.2, seed: s + 1, pieces: 1, k: 0.3 });
  const e1 = r * 0.3, e2 = r * 0.18;
  dab(g, x - r * 0.38, y - r * 0.22, e1, e1 * 1.1, PAPER, s + 2); dab(g, x + r * 0.36, y - r * 0.18, e2, e2, PAPER, s + 3);
  dab(g, x - r * 0.32, y - r * 0.18, e1 * 0.42, e1 * 0.42, INK, s + 4); dab(g, x + r * 0.38, y - r * 0.16, e2 * 0.5, e2 * 0.5, INK, s + 5);
  const M = shp([[x - r * 0.5, y + r * 0.22], [x + r * 0.5, y + r * 0.2], [x + r * 0.3, y + r * 0.58], [x - r * 0.25, y + r * 0.6]], s + 6, 0.3);
  fill(g, M, MOUTH);
  if (!DET) return;
  if (i % 3 === 0) fill(g, blob(x + r * 0.1, y + r * 0.62, r * 0.22, r * 0.26, { seed: s + 7, wob: 0.06, n: 20 }), TONGUE);
  if (i % 3 === 1) brush(g, [[x + r * 0.05, y + r * 0.02], [x + r * 0.08, y + r * 0.45]], r * 0.16, s + 8, [0.2, 0.6], { color: "#8fd04a" });
  if (i % 3 === 2) for (const u of [-0.2, 0.12]) dab(g, x + u * r, y + r * 0.3, r * 0.09, r * 0.13, PAPER, s + 9 + u);
  brush(g, [[x + r * 0.32, y + r * 0.55], [x + r * 0.38, y + r * 0.98]], r * 0.13, s + 12, [0.2, 0.6], { color: "#a8e070" });
}
function monsterDoodle(g, x, y, r, i, s) { // a made-up pocket monster: round body, horns, big eyes, little feet
  const body = MON_BODY[i % 6];
  for (const sd of [-1, 1]) { const E = shp([[x + sd * r * 0.35, y - r * 0.55], [x + sd * r * 0.78, y - r * 1.05], [x + sd * r * 0.72, y - r * 0.4]], s + sd, 0.2); fill(g, E, mix(body, INK, 0.15)); ink(g, E, { w: 0.9, seed: s + 2 + sd, pieces: 1 }); }
  const B = blob(x, y, r * 0.82, r * 0.72, { seed: s + 4, wob: 0.06, n: 32 });
  fill(g, B, body); ink(g, B, { w: 1.1, seed: s + 5, pieces: 1, k: 0.3 });
  if (!DET) return;
  for (const sd of [-1, 1]) { dab(g, x + sd * r * 0.3, y - r * 0.12, r * 0.2, r * 0.24, PAPER, s + 6 + sd); dab(g, x + sd * r * 0.27, y - r * 0.08, r * 0.1, r * 0.12, INK, s + 8 + sd); }
  brush(g, [[x - r * 0.22, y + r * 0.28], [x, y + r * 0.38], [x + r * 0.22, y + r * 0.28]], 1.1, s + 10, [0.2, 0.2]);
  for (const sd of [-1, 1]) dab(g, x + sd * r * 0.4, y + r * 0.72, r * 0.18, r * 0.1, mix(body, INK, 0.25), s + 11 + sd);
}
/** one card face, centre (cx, cy), angle a: "sticker" = a gross-kid sticker (white border, odd face, name strip),
 *  "monster" = a trading card (silver border, monster art, a flat shiny band on every other card, text lines) */
function cardDraw(g, cx, cy, a, w, h, kind, i, s) {
  g.save(); g.translate(cx, cy); g.rotate(a);
  const stk = kind === "sticker", hw = w / 2, hh = h / 2, m = w * 0.1, artB = stk ? hh * 0.5 : hh * 0.12;
  const out = shp([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], s, 0.2, true);
  fill(g, out, stk ? "#fbf7ee" : "#c9d2de");
  const art = shp([[-hw + m, -hh + m], [hw - m, -hh + m], [hw - m, artB], [-hw + m, artB]], s + 1, 0.15, true), bg = (stk ? STICK_BG : MON_BG)[i % 6];
  fill(g, art, bg);
  if (!stk && i % 2 === 0 && DET) clipTo(g, art, () => { for (let j = -2; j <= 2; j++) brush(g, [[-hw + j * w * 0.34, hh], [hw + j * w * 0.34, -hh]], w * 0.09, s + 6 + j, [0.02, 0.02], { color: mix(bg, PAPER, 0.45), jit: 0.05 }); });
  const fr = Math.min(hw - m, (artB + hh - m) / 2) * 0.72, fy = (-hh + m + artB) / 2;
  if (stk) grossFace(g, 0, fy + 1, fr, i, s + 3); else monsterDoodle(g, 0, fy + 2, fr, i, s + 3);
  if (stk) { const bar = shp([[-hw + m, hh - m - h * 0.17], [hw - m, hh - m - h * 0.17], [hw - m, hh - m], [-hw + m, hh - m]], s + 8, 0.15, true); fill(g, bar, "#d0453b"); if (DET) brush(g, [[-hw * 0.5, hh - m - h * 0.085], [hw * 0.45, hh - m - h * 0.085]], 1.4, s + 9, [0.2, 0.2], { color: PAPER }); }
  else if (DET) for (let j = 0; j < 3; j++) brush(g, [[-hw + m * 1.4, artB + h * (0.1 + j * 0.11)], [hw - m * (j === 2 ? 4 : 1.4), artB + h * (0.1 + j * 0.11)]], 1, s + 10 + j, [0.1, 0.1], { color: "#6c7380" });
  ink(g, art, { w: 0.9, seed: s + 12, pieces: 1, k: 0.2 });
  ink(g, out, { w: 1.5, seed: s + 13, pieces: 1, k: 0.3 });
  g.restore();
}
function fanDraw(g, at, a, n, kind, k, s, spread) { // n cards fanned out of the grip (a = the middle card's direction)
  const w = (kind === "sticker" ? 27 : 22) * k + 5, h = w * 1.38;
  for (let i = 0; i < n; i++) { const t = i - (n - 1) / 2, aa = a + t * spread, c0 = add(at, dirv(aa), h * 0.5); cardDraw(g, c0[0], c0[1], aa + PI / 2, w, h, kind, i + (kind === "sticker" ? 0 : 2), s + i * 7); }
}
function binderOpenDraw(g, C, k, s, col) { // an open ring binder propped on the desk: two pages of card sleeves toward the viewer
  const x = C[0], y = C[1], w = 46 * k + 6, h = 44 * k + 4, tw = w * 0.92;
  const cov = shp([[x - w - 5, y + 2], [x + w + 5, y + 2], [x + tw + 3, y - h - 4], [x - tw - 3, y - h - 4]], s, 0.3, true);
  fill(g, cov, col); shade(g, cov, { color: col, s: 3 }); ink(g, cov, { w: LW * 0.6, seed: s + 1, pieces: 1 });
  for (const sd of [-1, 1]) {
    const pg = shp([[x + sd * 3, y - 1], [x + sd * w, y - 1], [x + sd * tw, y - h], [x + sd * 3, y - h]], s + 2 + sd, 0.2, true);
    fill(g, pg, "#f2efe6");
    const X2 = (u, v) => x + sd * (6 + u * (lerp(w, tw, v) - 9)), Y2 = (v) => y - 3 - v * (h - 5);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
      const v0 = (r + 0.1) / 3, v1 = (r + 0.9) / 3, u0 = (q + 0.1) / 3, u1 = (q + 0.9) / 3, j = r * 3 + q + (sd > 0 ? 9 : 0);
      const cd = shp([[X2(u0, v0), Y2(v0)], [X2(u1, v0), Y2(v0)], [X2(u1, v1), Y2(v1)], [X2(u0, v1), Y2(v1)]], s + 10 + j, 0.15, true);
      fill(g, cd, "#c9d2de");
      const ic = shp([[lerp(X2(u0, v0), X2(u1, v0), 0.15), Y2(lerp(v0, v1, 0.4))], [lerp(X2(u0, v0), X2(u1, v0), 0.85), Y2(lerp(v0, v1, 0.4))], [lerp(X2(u0, v1), X2(u1, v1), 0.85), Y2(lerp(v0, v1, 0.88))], [lerp(X2(u0, v1), X2(u1, v1), 0.15), Y2(lerp(v0, v1, 0.88))]], s + 30 + j, 0.1, true);
      fill(g, ic, MON_BG[(j * 5) % 6]);
      if (DET) { const mc = centroid(ic); dab(g, mc[0], mc[1], 2.6 * k + 0.6, 2.2 * k + 0.6, MON_BODY[(j * 7) % 6], s + 50 + j); if (j % 3 === 1) brush(g, [[mc[0] - 4 * k - 1, mc[1] + 3], [mc[0] + 4 * k + 1, mc[1] - 3]], 1.6, s + 70 + j, [0.1, 0.1], { color: mix(MON_BG[(j * 5) % 6], PAPER, 0.55) }); }
    }
    ink(g, pg, { w: 1.3, seed: s + 4 + sd, pieces: 1, k: 0.3 });
  }
  for (let j = 0; j < 3; j++) { const R = blob(x, y - h * (0.2 + j * 0.3), 2.6, 4.4, { seed: s + 90 + j, wob: 0.05, n: 20 }); ink(g, R, { w: 1.8, seed: s + 93 + j, pieces: 1, k: 0.2, color: mix(STEEL, INK, 0.45) }); }
}
function binderShut(g, C, a, k, s, col, clap) { // a closed ring binder, cover to the viewer (clap: card corners peek out + slap lines)
  g.save(); g.translate(C[0], C[1]); g.rotate(a);
  const w = 36 * k + 4, h = 48 * k + 4;
  if (clap) for (const [v, cc] of [[-h * 0.2, MON_BG[1]], [h * 0.15, MON_BG[4]]]) { const T = shp([[w / 2 - 4, v - 6], [w / 2 + 7, v - 2], [w / 2 + 5, v + 7], [w / 2 - 4, v + 6]], s + 20 + v, 0.2, true); fill(g, T, cc); ink(g, T, { w: 1, seed: s + 22 + v, pieces: 1 }); }
  const Cv = shp([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], s, 0.25, true);
  fill(g, Cv, col); shade(g, Cv, { color: col, s: 3 });
  fill(g, shp([[-w / 2, -h / 2], [-w / 2 + 7, -h / 2], [-w / 2 + 7, h / 2], [-w / 2, h / 2]], s + 1, 0.2, true), mix(col, INK, 0.25));
  const lb = shp([[-w * 0.18, -h * 0.32], [w * 0.36, -h * 0.32], [w * 0.36, -h * 0.1], [-w * 0.18, -h * 0.1]], s + 2, 0.2, true);
  fill(g, lb, PAPER); ink(g, lb, { w: 1.1, seed: s + 3, pieces: 1, k: 0.2 });
  ink(g, Cv, { w: LW * 0.6, seed: s + 4, pieces: 1 });
  if (clap && DET) for (let j = -1; j <= 1; j++) brush(g, [[w / 2 + 10, j * h * 0.22], [w / 2 + 20, j * h * 0.3]], 2, s + 30 + j, [0.3, 0.4]);
  g.restore();
}
function spinnerDraw(g, C, rot, col, k, s, blur) { // a plain three-lobe fidget spinner (no brand), bearings, pinched at the centre
  const R = 15 * k + 3, x = C[0], y = C[1], d0 = R * 0.6, r0 = R * 0.38, rl = R * 0.4, pts = [];
  for (let i = 0; i < 96; i++) {
    const t = (i / 96) * PI * 2; let rr = r0;
    for (let j = 0; j < 3; j++) { const dd = angDiff(t, rot + (j * PI * 2) / 3), sn = d0 * Math.sin(dd); if (Math.abs(sn) < rl) rr = Math.max(rr, d0 * Math.cos(dd) + Math.sqrt(rl * rl - sn * sn)); }
    pts.push([x + Math.cos(t) * rr, y + Math.sin(t) * rr]);
  }
  if (blur && DET) for (let j = 0; j < 3; j++) { const a0 = rot + (j * PI * 2) / 3, Q = []; for (let i = 0; i <= 8; i++) { const t = a0 - 0.25 - i * 0.12; Q.push([x + Math.cos(t) * R * 1.18, y + Math.sin(t) * R * 1.18]); } brush(g, Q, 1.8, s + 20 + j, [0.1, 0.6], { color: mix(col, PAPER, 0.3) }); }
  const B = wobble(pts, 0.25, s, true);
  fill(g, B, col); shade(g, B, { color: col, s: 2 }); ink(g, B, { w: LW * 0.5, seed: s + 1, pieces: 1, k: 0.3 });
  for (let j = 0; j < 3; j++) { const p = add([x, y], dirv(rot + (j * PI * 2) / 3), d0), Bb = blob(p[0], p[1], rl * 0.5, rl * 0.5, { seed: s + 5 + j, wob: 0.05, n: 20 }); fill(g, Bb, STEEL); if (DET) ink(g, Bb, { w: 0.9, seed: s + 8 + j, pieces: 1 }); }
  const th = blob(x + 1, y + 1, r0 * 0.7, r0 * 0.62, { seed: s + 11, wob: 0.06, rot: 0.4, n: 24 }); // the pinching thumb tip
  fill(g, th, SKIN); ink(g, th, { w: 1.2, seed: s + 12, pieces: 1, k: 0.3 });
}
function phoneHeld(g, C, a, col, k, s) { // a phone seen from the back (plain case, camera square), long axis along a
  g.save(); g.translate(C[0], C[1]); g.rotate(a + PI / 2);
  const w = 15 * k + 3, h = 30 * k + 5, Pp = shp([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], s, 0.25, true);
  fill(g, Pp, col); shade(g, Pp, { color: col, s: 2 });
  const cs = w * 0.42, cam = shp([[-w / 2 + 2.5, -h / 2 + 2.5], [-w / 2 + 2.5 + cs, -h / 2 + 2.5], [-w / 2 + 2.5 + cs, -h / 2 + 2.5 + cs], [-w / 2 + 2.5, -h / 2 + 2.5 + cs]], s + 2, 0.2, true);
  fill(g, cam, mix(col, INK, 0.45));
  if (DET) { dab(g, -w / 2 + 2.5 + cs * 0.3, -h / 2 + 2.5 + cs * 0.3, cs * 0.18, cs * 0.18, INK, s + 3); dab(g, -w / 2 + 2.5 + cs * 0.7, -h / 2 + 2.5 + cs * 0.7, cs * 0.18, cs * 0.18, INK, s + 4); }
  ink(g, Pp, { w: LW * 0.5, seed: s + 1, pieces: 1 });
  g.restore();
}
function cupDraw(g, C, k, s, lid) { // a paper coffee cup: cardboard sleeve, plastic lid (no logo)
  const x = C[0], y = C[1], z = k;
  const cup = shp([[x - 9 * z, y - 13 * z], [x + 9 * z, y - 13 * z], [x + 7 * z, y + 14 * z], [x - 7 * z, y + 14 * z]], s, 0.3, true);
  fill(g, cup, "#f6f3ec"); shade(g, cup, { color: "#f6f3ec", s: 2 });
  const sl = shp([[x - 8.4 * z, y - 5 * z], [x + 8.4 * z, y - 5 * z], [x + 7.8 * z, y + 6 * z], [x - 7.8 * z, y + 6 * z]], s + 1, 0.25, true);
  fill(g, sl, "#b8865a"); ink(g, sl, { w: 1.1, seed: s + 2, pieces: 1, k: 0.2 });
  ink(g, cup, { w: LW * 0.5, seed: s + 3, pieces: 1 });
  const ld = shp([[x - 10.5 * z, y - 12 * z], [x + 10.5 * z, y - 12 * z], [x + 9 * z, y - 17 * z], [x - 9 * z, y - 17 * z]], s + 4, 0.25, true);
  fill(g, ld, lid); ink(g, ld, { w: 1.4, seed: s + 5, pieces: 1 });
}
function capeDraw(g, P, S, J, s) { // barber cape from the neck over the shoulders to below the knees; S.clip = hair clippings on it
  const k = J.k, w = W(J), B = bodyLocal(P, J, { bulk: 0, hem: 0 }), sw = B.sw, SP = B.SP, px = J.pel[0];
  const kn = J.legs.map((L) => L.kn), ky = Math.max(kn[0][1], kn[1][1]) + 12 * k, kx = Math.max(...kn.map((q) => Math.abs(q[0] - px))) + 26 * k;
  const nk = w(0, SP + 2);
  const pts = [[nk[0] - 10 * k - 2, nk[1] - 1], [nk[0] + 10 * k + 2, nk[1] - 1], w(sw + 12, SP - 3), w(sw + 22, SP - 26), [px + kx + 16, ky - 6], [px + kx * 0.4, ky + 4], [px - kx * 0.4, ky + 3], [px - kx - 16, ky - 7], w(-sw - 22, SP - 26), w(-sw - 12, SP - 3)];
  const C = shp(pts, s, 0.8);
  garment3(g, C, CAPE, s, () => {
    const xs = C.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (let x = x0 + 4; x < x1; x += 7) brush(g, [[x, nk[1] - 4], [x + (x - px) * 0.25, ky + 8]], 1.1, s + 20 + x, [0.02, 0.02], { color: CAPE_LN, jit: 0.1 });
    for (const u of [-0.5, 0.1, 0.6]) brush(g, [[px + u * sw * 0.6, nk[1] + 10], [px + u * kx * 0.8, ky - 4]], 1.6, s + 40 + u, [0.3, 0.4], { color: tone(CAPE, 0.45) });
  }, { always: true, w: LW * 0.95 });
  const band = shp([[nk[0] - 11 * k - 2, nk[1] + 4], [nk[0] + 11 * k + 2, nk[1] + 4], [nk[0] + 12 * k + 2, nk[1] - 5], [nk[0] - 12 * k - 2, nk[1] - 5]], s + 5, 0.3);
  fill(g, band, PAPER); ink(g, band, { w: 1.5, seed: s + 6, pieces: 1, k: 0.3 });
  if (S.clip) {
    const r = rng(s + 7);
    for (let i = 0; i < 8; i++) { // curved locks of hair lying on the cape
      const c = [px + (r() - 0.5) * kx * 1.6, nk[1] + 10 + r() * (ky - nk[1]) * 0.6], a0 = r() * PI, l = 10 + r() * 8, Q = [];
      for (let j = 0; j <= 6; j++) { const t = j / 6 - 0.5; Q.push(add(c, dirv(a0 + t * 1.1), l * 0.5 * (1 + Math.abs(t) * 0.2))); }
      brush(g, Q, 4.2, s + 10 + i, [0.3, 0.5]); brush(g, Q, 2.4, s + 30 + i, [0.3, 0.5], { color: P.hair });
    }
  }
}
function thumbsDraw(g, J, P, f, s) { // sitTable: idle thumbs on top of the curled hands (frame 1 = flicked, with twitch ticks)
  const hs = 12.5 * J.k * (P.handK ?? 1);
  for (const Ar of J.arms) {
    const a = Ar.def.ha ?? 0, d = dirv(a), sd = Ar.def.side ?? 1, vd = [-d[1] * sd, d[0] * sd], up = vd[1] < 0 ? vd : [-vd[0], -vd[1]];
    const base = add(add(Ar.wr, d, hs * 0.5), up, hs * 0.42), ta = Math.atan2(d[1] + up[1] * (f ? 1.6 : 0.5), d[0] + up[0] * (f ? 1.6 : 0.5));
    const c = add(base, dirv(ta), hs * 0.28), T = blob(c[0], c[1], hs * 0.34, hs * 0.19, { seed: s + Ar.side, wob: 0.06, rot: ta, n: 24 });
    fill(g, T, SKIN); ink(g, T, { w: 1.3, seed: s + 2 + Ar.side, pieces: 1, k: 0.3 });
    if (f && DET) { const tp = add(c, dirv(ta), hs * 0.45); for (const o of [-0.5, 0.5]) brush(g, [add(tp, dirv(ta + o), 3), add(tp, dirv(ta + o), 8)], 1.3, s + 5 + o + Ar.side, [0.3, 0.3]); }
  }
}
/** video 04 props by layer: torso (the barber cape), hand (held props under the fingers), afterHands (the spinner),
 *  top (the twitching thumbs) */
function props4(g, layer, { P, O, S, J, s }) {
  const k = J.k, c = O.col, pts = J.pts || {}, p4 = J.p4 || {}, pi = P.seedAs ? PEOPLE[P.seedAs].idx : P.idx;
  if (layer === "torso") { if (S.cape) capeDraw(g, P, S, J, s + 950); return; }
  if (layer === "hand") {
    switch (S.prop4) {
      case "ruler": rulerDraw(g, pts.rulerBot, pts.rulerTop, 8 * k + 2, s + 960); break;
      case "scissors": combDraw(g, pts.combAt, p4.ca, k, s + 964, c.comb || "#2f2f36"); scissorsDraw(g, pts.scissorsAt, p4.sa, S.snip, k, s + 968); break;
      case "fan": fanDraw(g, pts.cards, p4.fa + (S.fan ? 0.06 : -0.03), 5, "sticker", k, s + 972, S.fan ? 0.3 : 0.25); break;
      case "cardsUp": fanDraw(g, pts.cards, p4.fa, 3, "monster", k, s + 972, 0.32); break;
      case "oneCard": {
        const w = 24 * k + 5, h = w * 1.38;
        for (let i = 0; i < 3; i++) cardDraw(g, pts.stack[0] + i * 1.2, pts.stack[1] - i * 1.5, p4.sa + PI / 2 + 0.1 - i * 0.06, w * 0.9, h * 0.9, "monster", 5 - i, s + 976 + i);
        cardDraw(g, pts.card[0], pts.card[1], p4.ca + PI / 2, w, h, "monster", pi, s + 980);
        break;
      }
      case "binderOpen": binderOpenDraw(g, pts.binder, k, s + 984, c.binder || "#2f6fb8"); break;
      case "binderSnap": binderShut(g, pts.binder, S.snap ? 0.04 : -0.5, k, s + 984, c.binder || "#2f6fb8", !S.snap); break;
      case "phoneOut": phoneHeld(g, pts.phone, p4.pa + (S.give ? 0.35 : 0), CASE_COLS[pi % CASE_COLS.length], k, s + 988); break;
      case "cup": cupDraw(g, pts.cup, k, s + 990, c.cup || "#f4f4f0"); break;
    }
  } else if (layer === "afterHands") {
    if (S.prop4 === "spinner") spinnerDraw(g, pts.spinner, (S.spin ? 0.75 : 0) + pi * 0.4, SPIN_COLS[pi % SPIN_COLS.length], k, s + 992, S.spin);
  } else if (layer === "top") {
    if (S.thumbs != null) thumbsDraw(g, J, P, S.thumbs, s + 996);
  }
}
Object.assign(POSE_FOOTPRINT, { pointAway: 0.36, snipScissors: 0.34, barberChair: 0.4, rulerCheck: 0.36, fanCards: 0.34, ewRecoil: 0.38, beg: 0.36, binderOpen: 0.42, snatch: 0.42, sweepIn: 0.46,
  traderShout: 0.34, offerCard: 0.34, heelysGlide: 0.42, spinner: 0.34, sitSpinner: 0.42, handOver: 0.36, sitTable: 0.42, sitTableTurn: 0.42, sitDesk: 0.42, holdMug: 0.34 });

// ================================================================ video 05 additions (how every generation did homework)
// People librarian86 (1980s school librarian: bun, round glasses on a bead chain) + outfit librarian1986 (cardigan over a
// blouse, slacks). Expressions focus (eyes down, tongue out) despair tired determined gape shush relief smirk eyebrow
// deadpan deadpanDown asleep. Poses (rig5 + props5, all props our own, no brands): kidBoomer at the 1962 kitchen table
// copyBook / writeHand (yellow pencil) headOnBook lookUpScared countFingers; dad62 armsCrossed; kidX catalogFlip / jawDrop;
// librarian shush; kid hugBook (walk, red book); kidMill queueStand / crtSit / paperSad; teach07 handBack; kidZ
// phoneOverSheet(None); teach26 sofaDoze / laptopSit / basketHold; kid26 penWrite (4 variants). Seated poses use the
// video 04 chair contract (pts.seat / pts.desk); penWrite keeps sitSeat's legs (same soles / seat as sitSeat).
// Sheets: characters/sheet05x.mjs. Nothing here runs for the older people / outfits / poses (hash-checked).
const EYES_KEEP5 = { shut5: 1, shutSad5: 1, sleep5: 1 };
const PENCIL = "#f2c230", WOOD5 = "#efcf9c", LEAD = "#3a3a40", FERRULE = "#c3c8d0", ERASER = "#f08a9a";
const PEN5 = "#eef2f6", PEN5_CAP = "#2f5fb3", RED5 = "#d42a2a", CARD5 = "#f7f1de", CARD5_LN = "#8fb0dc";
const BOOK5 = "#b8322e", BOOK5_GOLD = "#e0b84a", BEIGE5 = "#e3dccb", BASKET5 = "#cfa86a";
const PACK5 = ["#3a5f9a", "#c8453b", "#2f8a5a", "#3a3a44", "#7a4fd6", "#e0943a", "#2fa8b8", "#8a2f4a"];
const SEAT02 = { legL: G(D + 1.05, D - 0.25, { dir: -1, tk: 0.4 }), legR: G(D - 1.05, D + 0.25, { tk: 0.4 }) }; // sitSeat frame 0 legs

// ---------------------------------------------------------------- people, outfit, expressions
PEOPLE.librarian86 = { sex: "f", age: 54, skin: "#f0c8a6", hair: "#8c7b6c", kh: 0.95, sw: 35, ww: 27, hw: 32, belly: 3, head: { a: 40, b: 49, nTop: 2.0, nBot: 2.0, egg: 0.03 }, hairStyle: "bun", glasses: "round", nose: "hook", bw: 3.6, wrinkles: 0.8, lips: "#b0505a", chain5: true };
{ const id = "librarian86", P = PEOPLE[id]; P.idx = EXTRA_IDS.length; P.id = id; P.head = { ...P.head, a: P.head.a * HEADK, b: P.head.b * HEADK }; EXTRA_IDS.push(id); }
OUTFIT_DEF.librarian1986 = { top: "cardigan", sleeves: "long", lower: "trousers", feet: "loafer", hem: 14, bulk: 3,
  col: { top: "#b5707a", shirt: "#f4efe6", pants: "#6b5444", shoe: "#3a2a22", sole: "#151010" } };
OUTFITS.push("librarian1986");
VARIANTS.librarian1986 = [{}, { top: "#6f8a6a", shirt: "#f2e6c8" }, { top: "#7a6a9a", pants: "#4a4e58" }];
OUTFIT_VARIANTS.librarian1986 = VARIANTS.librarian1986.length;
Object.assign(EXPR, {
  focus: { eyes: "down", brow: [[-1, -2.4], [1.5, -1.4]], arch: 1.2, mouth: "tongue5" },        // copying: eyes on the page, tongue out
  despair: { eyes: "shutSad5", brow: [[8, 6], [8, 5.6]], arch: 0.6, mouth: "wobble5" },          // head on the book
  tired: { eyes: "tired5", brow: [[2, 2.6], [2.5, 2.4]], arch: 0.6, mouth: "line" },             // heavy lids, bags
  determined: { eyes: "dot", brow: [[1, -3.6], [1.5, -3.4]], arch: 0.8, mouth: "press" },        // brows down, lips pressed
  gape: { eyes: "shock", brow: [[14, 2.6], [14, 2.6]], arch: 4.5, mouth: "gape5" },              // jaw hanging
  shush: { eyes: "stern", brow: [[-2, -3], [-2, -3]], arch: 0.6, mouth: "pursed" },              // "shhh"
  relief: { eyes: "shut5", brow: [[7, 3.4], [7.5, 3]], arch: 1.2, mouth: "soft5" },              // eyes shut, soft smile (stays shut with eyesDown)
  smirk: { eyes: "half", brow: [[0, -0.6], [6.5, 0.4]], arch: 2.2, mouth: "smirk" },
  eyebrow: { eyes: "flat5", brow: [[3.2, 0.4], [-4.2, -1.4]], archs: [4.6, 0.2], mouth: "line" }, // deadpan, the screen-LEFT brow up (clear of low fringes); pupils follow look
  deadpan: { eyes: "flat5", brow: [[1, -0.2], [1.2, -0.2]], arch: 0.4, mouth: "line" },
  deadpanDown: { eyes: "down", brow: [[1, -0.2], [1.2, -0.2]], arch: 0.4, mouth: "line" },       // deadpan looking down (at the desk)
  asleep: { eyes: "sleep5", brow: [[3, 0.8], [3, 0.6]], arch: 0.8, mouth: "slack5" },
  worried: { eyes: "dot", brow: [[6, 4.2], [6, 4]], arch: 0.6, mouth: "wobble5" },               // the answer is not in the book
});
EXTRA_EXPRS.push("focus", "despair", "tired", "determined", "gape", "shush", "relief", "smirk", "eyebrow", "deadpan", "deadpanDown", "asleep", "worried");

// ---------------------------------------------------------------- poses
// prop5: pencil | pen (writing hand = `writer` "L" / "R", pts.pencil / pts.pen = the point on the paper), cards (index
// cards in the screen-left hand, card = flip frame), book (hugged red book, pts.book), pack (backpack + straps), mouse
// (pts.mouse), paper (held report, pts.paper; noPaper = hands only), sheetOut (one sheet held out + a stack, pts.paper),
// phoneFlat (pts.phone; noPhone = hands only), basket (pts.basket). headAt = [u, h]: the head lying on the desk (u x k
// from pts.desk, centre h head-widths above it). zz = sleep marks. lit = the face in screen light (rig of video 02).
const WRITE_L = (off, ha, o = {}) => A(D + 0.4, 0, "fist", { side: 1, at4: "desk", off, ha, elb: [-1, 0.45], ...o });
const WRITE_R = (off, ha, o = {}) => A(D - 0.4, PI, "fist", { side: -1, at4: "desk", off, ha, elb: [1, 0.45], ...o });
const FLAT_R = (off = [28, -1], o = {}) => A(D - 0.3, PI, "flat", { side: -1, at4: "desk", off, ha: PI - 0.3, tip: 0.8, elb: [1, 0.3], ...o });
const FLAT_L = (off = [-28, -1], o = {}) => A(D + 0.3, 0, "flat", { side: 1, at4: "desk", off, ha: 0.3, tip: 0.8, elb: [-1, 0.3], ...o });
const WALK5 = [ // a gentle walk to screen-right (contact, passing, contact, passing)
  { legL: G(D - 0.3, D - 0.12), legR: G(D + 0.3, D + 0.46, { back: true, tip: 0.55 }), bob: 0 },
  { legL: G(D - 0.02, D + 0.04), legR: G(D + 0.12, D + 0.62, { back: true, air: true, rot: 0.5 }), bob: 1 },
  { legL: G(D + 0.3, D + 0.46, { tip: 0.55 }), legR: G(D - 0.3, D - 0.12, { back: true }), bob: 0 },
  { legL: G(D + 0.12, D + 0.62, { air: true, rot: 0.5 }), legR: G(D - 0.02, D + 0.04, { back: true }), bob: 1 },
];
Object.assign(POSE_DEF, {
  // ---- kidBoomer at the kitchen table (1962)
  copyBook: { v3: true, v4: true, v5: true, sit: true, prop5: "pencil", writer: "L", eyesDown: true, look: -0.3, frames: [
    { spine: 0.02, shrug: 4, head: { tilt: -0.16, dy: 3, turn: -0.12 }, armL: WRITE_L([-46, -16], 0.15), armR: FLAT_R([46, -1]), ...SIT4 },
    { spine: 0.02, shrug: 4, head: { tilt: -0.14, dy: 3, turn: -0.1 }, scratch: true, armL: WRITE_L([-39, -16], 0.08), armR: FLAT_R([46, -1]), ...SIT4 },
  ] },
  writeHand: { v3: true, v4: true, v5: true, sit: true, deskK: 0.22, prop5: "pencil", writer: "L", look: -0.25, frames: [
    { spine: 0.01, shrug: 3, head: { tilt: -0.2, dy: -6, turn: -0.14 }, armL: WRITE_L([-46, -16], 0.15), armR: FLAT_R([46, -1]), ...SIT4 },
    { spine: 0.01, shrug: 3, head: { tilt: -0.19, dy: -6, turn: -0.12 }, scratch: true, armL: WRITE_L([-39, -16], 0.08), armR: FLAT_R([46, -1]), ...SIT4 },
  ] },
  headOnBook: { v3: true, v4: true, v5: true, sit: true, headAt: [24, 0.92], spine: 0.06, shrug: 8, head: { rot: 1.1, turn: 0.12 },
    armL: A(D + 0.5, 0, "flat", { side: 1, at4: "desk", off: [-62, -2], ha: PI - 0.1, tip: 0.9, elb: [-1, 0.2] }),
    armR: A(D - 0.4, PI, "relax", { side: -1, at4: "desk", off: [86, -3], ha: 0.15, tip: 0.9, elb: [1, 0.1] }), ...SIT4 },
  lookUpScared: { v3: true, v4: true, v5: true, sit: true, prop5: "pencil", writer: "L", look: 0.9, eyesUp: true, spine: -0.03, shrug: 7, head: { tilt: 0.05, turn: 0.32, dy: -3 },
    armL: WRITE_L([-46, -16], 0.15), armR: FLAT_R([46, -1]), ...SIT4 },
  countFingers: { v3: true, v4: true, v5: true, sit: true, armsOver: true, prop5: "pencil", writer: "L", look: 0.7, frames: [
    { spine: -0.01, shrug: 3, head: { tilt: 0.1, turn: 0.2, dy: 2 }, armL: WRITE_L([-46, -16], 0.15), armR: A(D - 0.3, U, "count2", { side: -1, at: [66, 56], ha: U + 0.1, tip: 0.2, elb: [1, 0.7] }), ...SIT4 },
    { spine: -0.01, shrug: 3, head: { tilt: 0.12, turn: 0.2, dy: 2 }, armL: WRITE_L([-46, -16], 0.15), armR: A(D - 0.3, U, "count3", { side: -1, at: [68, 58], ha: U + 0.18, tip: 0.2, elb: [1, 0.7] }), ...SIT4 },
  ] },
  flipPages: { v3: true, v4: true, v5: true, sit: true, eyesDown: true, look: 0.2, frames: [ // flicking a page over (the pages are 3D, pts.page = fingertips)
    { page: 0, spine: 0.02, shrug: 4, head: { tilt: 0.08, dy: 3, turn: 0.08 }, armL: FLAT_L([-40, -1]),
      armR: A(D - 0.3, PI, "relax", { side: -1, at4: "desk", off: [34, -10], ha: PI + 0.5, tip: 0.6, elb: [1, 0.4] }), ...SIT4 },
    { page: 1, spine: 0.02, shrug: 4, head: { tilt: 0.04, dy: 3, turn: 0.04 }, armL: FLAT_L([-40, -1]),
      armR: A(D - 0.3, PI, "relax", { side: -1, at4: "desk", off: [8, -24], ha: PI + 1.2, tip: 0.6, elb: [1, 0.4] }), ...SIT4 },
  ] },
  // ---- dad62 in the doorway
  armsCrossed: { v3: true, spine: -0.02, shrug: 3, head: { tilt: -0.04 },
    armL: A(D + 0.3, -0.2, "fist", { side: 1, at: [24, 56], ha: -0.25, elb: [-1, 0.25] }),
    armR: A(D - 0.3, PI + 0.2, "fist", { side: -1, at: [-26, 52], ha: PI + 0.25, elb: [1, 0.25] }),
    legL: G(D + 0.09, D + 0.02, { dir: -1 }), legR: G(D - 0.11, D - 0.03) },
  // ---- kidX at the card catalog (1986): body 3/4 to screen-left, hands in a drawer at her screen-left (drawer is 3D)
  catalogFlip: { v3: true, v5: true, prop5: "cards", cardsAt: [-80, 46], turn: -0.4, look: -0.55, frames: [0, 1, 2].map((c) => ({ card: c,
    spine: -0.05 + c * 0.01, shrug: 3, head: { tilt: 0.06 + c * 0.02, turn: -0.22, dy: 1 },
    armL: A(D + 0.6, PI - 0.5, "grip", { side: 1, ha: D + 0.5 - c * 0.25, elb: [-0.2, 1] }),
    armR: A(D + 0.3, PI - 0.3, "flat", { side: -1, at: [-58, 40], ha: PI - 0.35, tip: 0.7, elb: [0.3, 1] }),
    legL: G(D + 0.12, D + 0.04, { dir: -1 }), legR: G(D - 0.04, D - 0.02, { dir: -1 }) })) },
  jawDrop: { v3: true, spine: 0.02, shrug: -2, head: { tilt: 0.02, dy: 2 }, look: -0.3,
    armL: A(PI - 0.75, PI - 0.3, "open", { side: 1, ha: PI - 0.45 }),
    armR: A(D - 0.1, D - 0.03, "relax", { side: 1 }), legL: G(D + 0.06, D + 0.01, { dir: -1 }), legR: G(D - 0.07, D - 0.02) },
  // ---- the librarian: finger to the lips, the other fist on the hip
  shush: { v3: true, armsOver: true, spine: 0.05, shrug: 4, head: { tilt: 0.06 },
    armL: A(D + 0.5, 0.6, "fist", { side: 1, at: "hip", ha: 0.5, tip: 0.3, elb: [-1, -0.2] }),
    armR: A(D - 0.2, U, "point", { side: 1, at: "mouth", off: [0.02, 0.05], ha: U - 0.06, tip: 1.25, elb: [1, 0.5] }),
    legL: G(D + 0.07, D + 0.01, { dir: -1 }), legR: G(D - 0.09, D - 0.03) },
  // ---- a kid walking off hugging the one book (red, gold band on the spine)
  hugBook: { v3: true, v5: true, prop5: "book", turn: 0.3, look: 0.35, legOrder: ["R", "L"], frames: WALK5.map((w, i) => ({
    spine: 0.02 + (i % 2) * 0.02, shrug: 5, head: { tilt: -0.04 + (i % 2) * 0.02, turn: 0.2, dy: w.bob }, legL: w.legL, legR: w.legR,
    armL: A(D + 0.3, -0.3, "grip", { side: 1, at: [-16, 40 + (i % 2)], ha: 0.25, tip: 0.45, elb: [-1, 0.4] }),
    armR: A(D - 0.3, PI + 0.3, "grip", { side: -1, at: [36, 58 + (i % 2)], ha: PI - 0.2, tip: 0.45, elb: [1, 0.9] }) })) },
  // ---- kidMill 2006
  queueStand: { v3: true, v5: true, prop5: "pack", frames: [
    { spine: 0.05, shrug: 6, head: { tilt: 0.1, dy: 2 }, look: 0.4,
      armL: A(D + 0.2, -0.6, "grip", { side: 1, at: [-17, 46], ha: U + 0.35, tip: 0.3, elb: [-1, 0.9] }),
      armR: A(D - 0.2, PI + 0.6, "grip", { side: -1, at: [17, 46], ha: U - 0.35, tip: 0.3, elb: [1, 0.9] }),
      legL: G(D + 0.16, D + 0.04, { dir: -1 }), legR: G(D - 0.03, D - 0.01) },
    { spine: -0.04, shrug: 5, head: { tilt: -0.12, dy: 3 }, look: -0.3,
      armL: A(D + 0.2, -0.6, "grip", { side: 1, at: [-17, 44], ha: U + 0.35, tip: 0.3, elb: [-1, 0.9] }),
      armR: A(D - 0.2, PI + 0.6, "grip", { side: -1, at: [17, 48], ha: U - 0.35, tip: 0.3, elb: [1, 0.9] }),
      legL: G(D + 0.03, D + 0.01, { dir: -1 }), legR: G(D - 0.16, D - 0.04) },
  ] },
  crtSit: { v3: true, v4: true, v5: true, sit: true, deskK: 0.36, lit: true, prop5: "mouse", frames: [0, 1].map((c) => ({ click: c,
    spine: -0.01, shrug: 1, head: { tilt: -0.02, dy: -9 },
    armL: A(D + 0.3, 0, "flat", { side: 1, at4: "desk", off: [-46, -7 - c], ha: PI + 0.1, tip: 0.7, elb: [-1, 0.2] }), armR: FLAT_R([28, -2]), ...SIT4 })) },
  paperSad: { v3: true, v4: true, v5: true, sit: true, armsOver: true, prop5: "paper", eyesDown: true, frames: [0, 1].map((c) => ({ noPaper: !!c,
    spine: 0.02, shrug: 7, head: { tilt: 0.08, dy: -3 },
    armL: A(D + 0.3, -0.5, "grip", { side: 1, at4: "desk", off: [-30, -25], ha: -0.2, tip: 0.3, elb: [-1, 0.5] }),
    armR: A(D - 0.3, PI + 0.5, "grip", { side: -1, at4: "desk", off: [30, -26], ha: PI + 0.2, tip: 0.3, elb: [1, 0.5] }), ...SIT4 })) },
  // ---- teach07 hands the report back down to a desk at her screen-right (frame 1 = let go, the sheet is 3D)
  handBack: { v3: true, v5: true, prop5: "sheetOut", look: 0.75, frames: [0, 1].map((c) => ({ noPaper: !!c,
    spine: 0.16, shrug: 3, px: -10, head: { tilt: -0.08, turn: 0.22 },
    armL: A(D + 0.3, -0.4, "grip", { side: 1, at: [-6, 56], ha: -0.2, tip: 0.3, elb: [-1, 0.5] }),
    armR: A(0.6, 0.4, c ? "open" : "grip", { side: -1, at: [74, 60], ha: 0.45, tip: 0.4, elb: [0.3, -1] }),
    legL: G(D + 0.06, D + 0.02, { dir: -1 }), legR: G(D - 0.18, D - 0.06) })) },
  // ---- kidZ: phone held flat over the worksheet (noPhone = the same hands, empty, for a 3D phone)
  phoneOverSheet: { v3: true, v4: true, v5: true, sit: true, lit: true, prop5: "phoneFlat", eyesDown: true, frames: [0, 1].map((c) => ({
    spine: 0.02, shrug: 6, head: { tilt: 0.06 + c * 0.02, dy: 4 },
    armL: A(D + 0.3, -0.4, "grip", { side: 1, at4: "desk", off: [-27 + c, -27 - c], ha: -0.1, tip: 0.35, elb: [-1, 0.5] }),
    armR: A(D - 0.3, PI + 0.4, "grip", { side: -1, at4: "desk", off: [27 + c, -27 - c], ha: PI + 0.1, tip: 0.35, elb: [1, 0.5] }), ...SIT4 })) },
  // ---- teach26 2026
  sofaDoze: { v3: true, v4: true, v5: true, sit: true, frames: [0, 1].map((c) => ({ zz: !!c,
    spine: 0.1, shrug: -1, head: { rot: 0.62, dy: 9, turn: 0.15 },
    armL: A(D + 0.2, 0.5, "relax", { side: 1, at: [4, 10], ha: 0.3, tip: 0.6, elb: [-1, 0.6] }),
    armR: A(D - 0.2, PI - 0.5, "relax", { side: -1, at: [16, 4], ha: PI - 0.2, tip: 0.6, elb: [1, 0.6] }), ...SIT4 })) },
  laptopSit: { v3: true, v4: true, v5: true, sit: true, lit: true, keys: true, spine: 0, shrug: 4, head: { tilt: 0.06, dy: 3 },
    armL: A(D + 0.3, 0.2, "flat", { side: 1, at: [-15, 22], ha: D - 0.55, tip: 0.7, elb: [-1, 0.4] }),
    armR: A(D - 0.3, PI - 0.2, "flat", { side: -1, at: [15, 22], ha: D + 0.55, tip: 0.7, elb: [1, 0.4] }), ...SIT4 },
  basketHold: { v3: true, v5: true, prop5: "basket", spine: 0.0, shrug: 4, head: { tilt: 0.04 },
    armL: A(D + 0.2, 0.3, "grip", { side: 1, at: [-34, 26], ha: 0.6, tip: 0.3, elb: [-1, 0.3] }),
    armR: A(D - 0.2, PI - 0.3, "grip", { side: -1, at: [34, 26], ha: PI - 0.6, tip: 0.3, elb: [1, 0.3] }),
    legL: G(D + 0.08, D + 0.02, { dir: -1 }), legR: G(D - 0.1, D - 0.03) },
  // ---- kid26 class: writing on paper at a desk, 4 variants (sitSeat legs = same soles / seat as sitSeat)
  penWrite: { v3: true, v4: true, v5: true, sit: true, prop5: "pen", eyesDown: true, frames: [
    { writer: "L", spine: 0.01, shrug: 4, head: { tilt: -0.16, dy: 4, turn: -0.1 }, armL: WRITE_L([-14, -12], 0.3), armR: FLAT_R([28, -1]), ...SEAT02 },
    { writer: "R", spine: -0.01, shrug: 4, head: { tilt: 0.16, dy: 4, turn: 0.1 }, armL: FLAT_L([-28, -1]), armR: WRITE_R([14, -12], PI - 0.3), ...SEAT02 },
    { writer: "L", armsOver: false, spine: 0.04, shrug: 6, head: { tilt: 0.26, dy: 6, turn: 0.15 }, armL: WRITE_L([-16, -12], 0.32),
      armR: A(D - 0.3, U, "fist", { side: -1, at: "mouth", off: [0.75, 0.25], ha: U - 0.4, tip: 0.5, elb: [0.4, 1] }), ...SEAT02 },
    { writer: "L", spine: 0.0, shrug: 8, head: { tilt: -0.06, dy: 12 }, armL: WRITE_L([-12, -11], 0.28), armR: FLAT_R([26, -1]), ...SEAT02 },
  ] },
});
POSE_DEF.phoneOverSheetNone = { ...POSE_DEF.phoneOverSheet, prop5: "phoneHands" }; // the same hands, no phone (a 3D phone goes on pts.phone)
for (const p of ["copyBook", "writeHand", "headOnBook", "lookUpScared", "countFingers", "flipPages", "armsCrossed", "catalogFlip", "jawDrop", "shush", "hugBook", "queueStand", "crtSit", "paperSad", "handBack", "phoneOverSheet", "phoneOverSheetNone", "sofaDoze", "laptopSit", "basketHold", "penWrite"]) {
  EXTRA_POSES.push(p); POSE_FRAMES[p] = POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1;
}
Object.assign(POSE_FOOTPRINT, { copyBook: 0.42, writeHand: 0.42, headOnBook: 0.46, lookUpScared: 0.42, countFingers: 0.42, flipPages: 0.42, armsCrossed: 0.34, catalogFlip: 0.42,
  jawDrop: 0.38, shush: 0.34, hugBook: 0.38, queueStand: 0.38, crtSit: 0.42, paperSad: 0.42, handBack: 0.42, phoneOverSheet: 0.42, phoneOverSheetNone: 0.42,
  sofaDoze: 0.44, laptopSit: 0.42, basketHold: 0.38, penWrite: 0.42 });

// ---------------------------------------------------------------- rig5: head on the desk, held props, prop anchors
function rig5(P, S, J) {
  const k = J.k, pts = J.pts || (J.pts = {}), p5 = (J.p5 = {}), hs = 12.5 * k * (P.handK ?? 1), torso = W(J);
  if (S.headAt && pts.desk) { J.head.x = pts.desk[0] + S.headAt[0] * k; J.head.y = pts.desk[1] - S.headAt[1] * P.head.a; pts.book = [J.head.x, pts.desk[1]]; }
  const L = J.arms[0], R = J.arms[1], ang = (Ar) => Ar.def.ha ?? Ar.def.f, at = (Ar, d) => add(Ar.wr, dirv(ang(Ar)), d * hs);
  switch (S.prop5) {
    case "pencil": case "pen": { // the point on the paper (pts.pencil / pts.pen), the top end out of the fist up and outward
      const Wr = S.writer === "R" ? R : L, a0 = S.pa ?? -2.35, pa = S.writer === "R" ? PI - a0 : a0, F = at(Wr, 0.5);
      p5.pa = pa; p5.tip = add(F, dirv(pa), -1.0 * hs); p5.end = add(F, dirv(pa), 2.5 * hs); pts[S.prop5] = p5.tip; pts[S.prop5 + "Top"] = p5.end; // shared: grounded with pts
      if (pts.desk && !pts.book) pts.book = [pts.desk[0] + (S.writer === "R" ? -34 : 34) * k, pts.desk[1]];
      break;
    }
    case "cards": { // index cards standing in a drawer (the drawer is 3D): the hand flips the front card
      const cw = 34 * k + 7, ch = 21 * k + 5, base = torso(S.cardsAt[0] * k, S.cardsAt[1] * k), fa = -0.3 * (S.card ?? 0);
      const top = add(base, [Math.sin(fa), -Math.cos(fa)], ch * 0.92);
      p5.cards = base; p5.fa = fa; p5.cw = cw; p5.ch = ch;
      const Ad = L.def, ha = Ad.ha, T = add(top, dirv(ha), -hs * 0.55);
      const r = ik2(L.sh, T, LEN.ua * L.ak, LEN.fa * L.ak * (Ad.fk ?? 1), Ad.elb || [-1, 0.3]);
      J.arms[0] = { ...L, el: r.mid, wr: r.end, def: { ...Ad, u: r.u, f: r.f } };
      pts.hand = add(J.arms[0].wr, dirv(ha), hs * 1.05); pts.cards = base; pts.drawer = [base[0], base[1] + 4 * k]; // base shared with p5: grounded
      break;
    }
    case "book": pts.book = torso(9 * k, 54 * k); break;
    case "mouse": pts.mouse = add(at(L, 0.62), [-3 * k, 5 * k]); break;
    case "paper": pts.paper = add(lerpP(L.wr, R.wr, 0.5), [0, -2 * k]); break;
    case "sheetOut": pts.paper = add(at(R, 0.8), [3 * k, 21 * k]); pts.stack = at(L, 0.45); p5.sa = ang(L); break;
    case "phoneFlat": case "phoneHands": pts.phone = add(lerpP(at(L, 0.5), at(R, 0.5), 0.5), [0, 1 * k]); p5.pw = dist(at(L, 0.5), at(R, 0.5)) + 8 * k; break;
    case "basket": pts.basket = add(lerpP(L.wr, R.wr, 0.5), [0, 20 * k]); break;
  }
  if (S.keys) pts.keys = lerpP(at(L, 0.7), at(R, 0.7), 0.5);
  if (S.page != null) pts.page = at(R, 1.05);
}

// ---------------------------------------------------------------- video 05 props (all our own designs, no brands)
const FONT5 = { // tiny brush capitals (unit box 0.6 x 1) for the red-pen note
  N: [[[0, 1], [0, 0], [0.6, 1], [0.6, 0]]], O: [[[0.3, 0], [0.6, 0.22], [0.6, 0.78], [0.3, 1], [0, 0.78], [0, 0.22], [0.3, 0]]],
  T: [[[0, 0], [0.6, 0]], [[0.3, 0], [0.3, 1]]], A: [[[0, 1], [0.3, 0], [0.6, 1]], [[0.13, 0.62], [0.47, 0.62]]],
  S: [[[0.6, 0.12], [0.42, 0], [0.15, 0.02], [0.02, 0.22], [0.15, 0.45], [0.48, 0.55], [0.6, 0.78], [0.45, 1], [0.15, 1], [0, 0.86]]],
  U: [[[0, 0], [0, 0.78], [0.15, 1], [0.45, 1], [0.6, 0.78], [0.6, 0]]], R: [[[0, 1], [0, 0], [0.45, 0], [0.6, 0.15], [0.6, 0.35], [0.45, 0.5], [0, 0.5]], [[0.28, 0.5], [0.6, 1]]],
  C: [[[0.6, 0.15], [0.45, 0], [0.15, 0], [0, 0.22], [0, 0.78], [0.15, 1], [0.45, 1], [0.6, 0.85]]], E: [[[0.6, 0], [0, 0], [0, 1], [0.6, 1]], [[0, 0.5], [0.45, 0.5]]],
  F: [[[0.6, 0], [0, 0], [0, 1]], [[0, 0.48], [0.42, 0.48]]], "!": [[[0.15, 0], [0.15, 0.68]], [[0.15, 0.92], [0.16, 0.98]]], Z: [[[0, 0], [0.7, 0], [0, 1], [0.7, 1]]],
};
function write5(g, text, x, y, h, rot, color, w, seed) { // x, y = the start of the line (left, middle)
  const c = Math.cos(rot), sn = Math.sin(rot), adv = h * 0.82;
  let cx = 0;
  for (const ch of text) {
    for (const [i, Q] of (FONT5[ch] || []).entries()) {
      const pts = Q.map(([u, v]) => { const px = cx + u * h, py = (v - 0.5) * h; return [x + px * c - py * sn, y + px * sn + py * c]; });
      brush(g, pts, w, seed + cx * 3 + i, [0.06, 0.1], { color, jit: 0.12 });
    }
    cx += ch === " " ? adv * 0.6 : ch === "!" ? adv * 0.45 : adv;
  }
}
function quad5(cx, cy, a, w, h) { const c = Math.cos(a), sn = Math.sin(a); return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [cx + u * c - v * sn, cy + u * sn + v * c]); }
function stick5(g, T, E, kind, w, s) { // a yellow #2 pencil (point T -> eraser E) or a plain stick pen (point -> blue cap)
  const d = [E[0] - T[0], E[1] - T[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l], n = [-u[1], u[0]];
  const P = (t, v) => [T[0] + u[0] * t + n[0] * v, T[1] + u[1] * t + n[1] * v], hw = w / 2, cl = w * 2.1;
  const pencil = kind === "pencil", body = pencil ? PENCIL : PEN5;
  const cone = shp([P(0, -0.4), P(cl, -hw), P(cl, hw), P(0, 0.4)], s, 0.15, true);
  fill(g, cone, pencil ? WOOD5 : "#c9ccd2");
  const B = shp([P(cl, -hw), P(l - (pencil ? w * 1.9 : w * 1.6), -hw), P(l - (pencil ? w * 1.9 : w * 1.6), hw), P(cl, hw)], s + 1, 0.15, true);
  fill(g, B, body); shade(g, B, { color: body, s: 1.5 });
  if (pencil) {
    brush(g, [P(cl + 1, 0), P(l - w * 2, 0)], 0.8, s + 2, [0.1, 0.1], { color: mix(PENCIL, "#c08a10", 0.6), jit: 0.05 });
    const Fe = shp([P(l - w * 1.9, -hw - 0.3), P(l - w * 0.9, -hw - 0.3), P(l - w * 0.9, hw + 0.3), P(l - w * 1.9, hw + 0.3)], s + 3, 0.12, true);
    fill(g, Fe, FERRULE); brush(g, [P(l - w * 1.4, -hw), P(l - w * 1.4, hw)], 0.7, s + 4, [0.1, 0.1], { color: mix(FERRULE, INK, 0.4) });
    const Er = shp([P(l - w * 0.9, -hw), P(l, -hw * 0.85), P(l + 0.6, 0), P(l, hw * 0.85), P(l - w * 0.9, hw)], s + 5, 0.15, true);
    fill(g, Er, ERASER); ink(g, Fe, { w: 1.1, seed: s + 6, pieces: 1, k: 0.3 }); ink(g, Er, { w: 1.1, seed: s + 7, pieces: 1, k: 0.3 });
    dab(g, T[0], T[1], 1.3, 1.3, LEAD, s + 8);
  } else {
    const Cp = shp([P(l - w * 1.6, -hw - 0.4), P(l, -hw * 0.8), P(l + 0.6, 0), P(l, hw * 0.8), P(l - w * 1.6, hw + 0.4)], s + 5, 0.15, true);
    fill(g, Cp, PEN5_CAP); ink(g, Cp, { w: 1.1, seed: s + 7, pieces: 1, k: 0.3 });
    brush(g, [P(cl + 2, hw * 0.3), P(l - w * 2, hw * 0.3)], 0.9, s + 2, [0.1, 0.1], { color: mix(PEN5_CAP, PEN5, 0.4), jit: 0.05 }); // the ink tube inside
    dab(g, T[0], T[1], 1.1, 1.1, PEN5_CAP, s + 8);
  }
  ink(g, B, { w: 1.3, seed: s + 9, pieces: 1, k: 0.3 });
  ink(g, cone, { w: 1.1, seed: s + 10, pieces: 1, k: 0.3 });
}
function scratch5(g, T, pa, k, s) { // the point moving: two little scratch ticks beside it
  for (const o of [-1, 1]) { const c = add(T, dirv(pa + PI / 2), o * (5 * k + 2)); brush(g, [add(c, dirv(pa + PI + o * 0.5), 2), add(c, dirv(pa + PI + o * 0.5), 6 * k + 3)], 1.3, s + o, [0.3, 0.3]); }
}
function indexCard5(g, cx, cy, a, w, h, s, face = true) { // a 3 x 5 card: cream, red header line, blue lines
  const Q = shp(quad5(cx, cy, a, w, h), s, 0.15, true);
  fill(g, Q, CARD5);
  if (face && DET) {
    const c = Math.cos(a), sn = Math.sin(a), at = (u, v) => [cx + u * c - v * sn, cy + u * sn + v * c];
    brush(g, [at(-w * 0.44, -h * 0.26), at(w * 0.44, -h * 0.26)], 0.9, s + 1, [0.05, 0.05], { color: RED5, jit: 0.05 });
    for (let i = 0; i < 3; i++) brush(g, [at(-w * 0.44, -h * 0.04 + i * h * 0.18), at(w * 0.44, -h * 0.04 + i * h * 0.18)], 0.7, s + 2 + i, [0.05, 0.05], { color: CARD5_LN, jit: 0.05 });
    brush(g, [at(-w * 0.36, -h * 0.36), at(w * (0.04 + (s % 3) * 0.08), -h * 0.36)], 1.1, s + 6, [0.1, 0.1], { color: mix(INK, CARD5, 0.35), jit: 0.1 }); // a typed title
  }
  ink(g, Q, { w: 1.2, seed: s + 7, pieces: 1, k: 0.3 });
}
function cards5(g, J, S, s) {
  const { cards: b, fa, cw, ch } = J.p5, up = (a) => [Math.sin(a), -Math.cos(a)];
  for (let i = 2; i >= 1; i--) { const c = add(add(b, up(0.06 * i), ch * 0.5), [-3 * i, -2.5 * i]); indexCard5(g, c[0], c[1], 0.06 * i, cw, ch, s + i * 11, false); }
  const c = add(b, up(fa), ch * 0.5 * Math.cos(fa * 0.6));
  indexCard5(g, c[0], c[1], fa, cw, ch * (0.94 + 0.06 * Math.cos(fa)), s + 40);
}
function book5(g, C, a, k, s) { // the hugged red volume: back cover to us, the spine (gold bands) on the screen-right edge
  const w = 40 * k + 10, h = 54 * k + 12, c = Math.cos(a), sn = Math.sin(a), at = (u, v) => [C[0] + u * c - v * sn, C[1] + u * sn + v * c];
  const pg = shp([at(-w / 2 + 2, -h / 2 - 3), at(w / 2 - 6, -h / 2 - 3), at(w / 2 - 6, -h / 2 + 2), at(-w / 2 + 2, -h / 2 + 2)], s, 0.15, true);
  fill(g, pg, CARD5); ink(g, pg, { w: 1.1, seed: s + 1, pieces: 1, k: 0.3 });
  const Bk = shp([at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], s + 2, 0.2, true);
  fill(g, Bk, BOOK5); shade(g, Bk, { color: BOOK5, s: 2.5 });
  const sp = shp([at(w / 2 - 9, -h / 2), at(w / 2 + 1, -h / 2), at(w / 2 + 1, h / 2), at(w / 2 - 9, h / 2)], s + 3, 0.15, true);
  fill(g, sp, mix(BOOK5, INK, 0.2));
  for (const v of [-0.34, -0.24, 0.3]) { const G2 = shp([at(w / 2 - 9, h * v - 2), at(w / 2 + 1, h * v - 2), at(w / 2 + 1, h * v + 2), at(w / 2 - 9, h * v + 2)], s + 4 + v, 0.1, true); fill(g, G2, BOOK5_GOLD); }
  brush(g, [at(w / 2 - 9, -h / 2 + 1), at(w / 2 - 9, h / 2 - 1)], 1.2, s + 6, [0.1, 0.1], { color: mix(BOOK5, INK, 0.5) });
  ink(g, Bk, { w: LW * 0.55, seed: s + 7, pieces: 1, k: 0.4 });
}
function pack5(g, P, O, J, layer, s) { // a backpack: the bag behind the body, the straps over the shoulders
  const k = J.k, w = W(J), SP = LEN.spine * k * (P.spK ?? 1), col = O.col.pack || PACK5[(P.seedAs ? PEOPLE[P.seedAs].idx : P.idx) % PACK5.length], strap = mix(col, INK, 0.35);
  if (layer === "back") {
    const hw = (P.sw + 7) * J.wk, B = shp([w(-hw, SP * 0.12), w(hw, SP * 0.12), w(hw + 2, SP * 0.86), w(hw * 0.55, SP + 9 * k), w(-hw * 0.55, SP + 9 * k), w(-hw - 2, SP * 0.86)], s, 0.5);
    fill(g, B, col); shade(g, B, { color: col, s: 4 }); ink(g, B, { w: LW * 0.7, seed: s + 1, pieces: 1 });
    return;
  }
  for (const [i, Ar] of J.arms.entries()) {
    const sd = Ar.side, top = add(Ar.sh, [-sd * 8 * k, -3 * k]), hold = add(Ar.wr, dirv(Ar.def.ha ?? Ar.def.f), 6 * k), bot = w(sd * (P.sw - 6) * J.wk, SP * 0.3);
    const path = [top, lerpP(top, hold, 0.5), hold, bot];
    brush(g, path, 8 * k + 4.5, s + 10 + i, [0.05, 0.05], { jit: 0.1 });
    brush(g, path, 8 * k + 1.5, s + 12 + i, [0.05, 0.05], { color: strap, jit: 0.08 });
  }
}
function mouse5(g, C, k, click, s) { // a beige ball mouse under the palm, the cord off toward the screen
  brush(g, [[C[0] + 2, C[1] - 5 * k], [C[0] + 6, C[1] - 14 * k], [C[0] + 2, C[1] - 24 * k]], 2.6, s, [0.1, 0.3], { color: mix(BEIGE5, INK, 0.3) });
  const M = blob(C[0], C[1], 12 * k + 3, 7.5 * k + 2, { seed: s + 1, wob: 0.05, n: 32, rot: 0.05 });
  fill(g, M, BEIGE5); shade(g, M, { color: BEIGE5, s: 2 }); ink(g, M, { w: 1.4, seed: s + 2, pieces: 1, k: 0.3 });
  if (click && DET) for (const o of [-0.6, 0, 0.6]) brush(g, [add(C, dirv(U + o), 14 * k + 4), add(C, dirv(U + o), 20 * k + 6)], 1.5, s + 3 + o, [0.3, 0.3]);
}
function report5(g, C, a, k, s) { // the printed report held up to us: grey text lines, a red "F" in a circle, "NOT A SOURCE!"
  const w = 48 * k + 10, h = 62 * k + 12, c = Math.cos(a), sn = Math.sin(a), at = (u, v) => [C[0] + u * c - v * sn, C[1] + u * sn + v * c];
  const Q = shp([at(-w / 2, -h / 2), at(w / 2, -h / 2 + 1), at(w / 2 - 1, h / 2), at(-w / 2 + 1, h / 2)], s, 0.25, true);
  fill(g, Q, "#fbfbf6"); shade(g, Q, { color: "#fbfbf6", s: 2 });
  if (DET) {
    brush(g, [at(-w * 0.38, -h * 0.4), at(w * 0.1, -h * 0.4)], 2.2, s + 1, [0.1, 0.1], { color: "#5a5e66", jit: 0.05 }); // title
    for (let i = 0; i < 9; i++) { const v = -h * 0.28 + i * h * 0.085, r = 0.38 - ((i * 7) % 5) * 0.06; brush(g, [at(-w * 0.38, v), at(w * r, v)], 1.0, s + 2 + i, [0.05, 0.05], { color: "#9aa0aa", jit: 0.05 }); }
  }
  ink(g, Q, { w: 1.5, seed: s + 20, pieces: 1, k: 0.3 });
  const fh = 13 * k + 4, fc = at(w * 0.24, -h * 0.3);
  write5(g, "F", fc[0] - fh * 0.22, fc[1], fh, a + 0.08, RED5, 2.2, s + 30);
  const ring = blob(fc[0] + 0.6, fc[1] + 0.5, fh * 0.72, fh * 0.68, { seed: s + 31, wob: 0.08, n: 36, rot: 0.3 });
  brush(g, [...ring.slice(4), ring[0], ring[1], ring[2], ring[3], ring[4], ring[5]], 1.7, s + 32, [0.2, 0.3], { color: RED5 });
  const th = 6.4 * k + 2.2, p1 = at(-w * 0.26, h * 0.08), p2 = at(-w * 0.38, h * 0.3);
  write5(g, "NOT A", p1[0], p1[1], th, a - 0.3, RED5, 1.5, s + 40);
  write5(g, "SOURCE!", p2[0], p2[1], th, a - 0.3, RED5, 1.5, s + 60);
  const u1 = at(-w * 0.36, h * 0.4), u2 = at(w * 0.4, h * 0.16);
  brush(g, [u1, lerpP(u1, u2, 0.5), u2], 1.4, s + 80, [0.1, 0.5], { color: RED5 });
}
function sheet5(g, C, a, k, s) { // one sheet hanging from the fingers, seen at a slant (handBack)
  const w = 38 * k + 8, h = 44 * k + 8, c = Math.cos(a), sn = Math.sin(a), at = (u, v) => [C[0] + u * c - v * sn, C[1] + u * sn + v * c];
  const Q = shp([at(-w / 2, -h / 2), at(w / 2, -h / 2 + 4), at(w / 2 + 3, h / 2), at(-w / 2 + 4, h / 2 - 3)], s, 0.25, true);
  fill(g, Q, "#fbfbf6"); shade(g, Q, { color: "#fbfbf6", s: 2 });
  if (DET) { for (let i = 0; i < 5; i++) brush(g, [at(-w * 0.36, -h * 0.25 + i * h * 0.13), at(w * 0.3, -h * 0.22 + i * h * 0.13)], 0.9, s + 1 + i, [0.05, 0.05], { color: "#9aa0aa" });
    write5(g, "F", ...at(w * 0.18, -h * 0.34), 8 * k + 3, a, RED5, 1.6, s + 10); }
  ink(g, Q, { w: 1.4, seed: s + 20, pieces: 1, k: 0.3 });
}
function stack5(g, C, a, k, s) { // a stack of papers held against the chest
  const w = 34 * k + 6, h = 44 * k + 8;
  for (let i = 2; i >= 0; i--) { const Q = shp(quad5(C[0] - 4 + i * 2, C[1] - 8 * k + i * 1.5, a - 1.45 + i * 0.05, h, w), s + i * 5, 0.2, true); fill(g, Q, i ? "#efeadb" : "#fbfbf6"); ink(g, Q, { w: 1.2, seed: s + i * 5 + 1, pieces: 1, k: 0.3 }); }
}
function phoneFlat5(g, C, w, k, col, s) { // a phone held flat, screen up, seen almost edge-on: lit screen top + lilac case rim
  const d = 9 * k + 3, th = 3.5 * k + 1.5, x = C[0], y = C[1];
  const top = shp([[x - w / 2 + 2.5, y - d / 2], [x + w / 2 - 2.5, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]], s, 0.15, true);
  const rim = shp([[x - w / 2, y + d / 2], [x + w / 2, y + d / 2], [x + w / 2 - 0.5, y + d / 2 + th], [x - w / 2 + 0.5, y + d / 2 + th]], s + 1, 0.15, true);
  fill(g, rim, col); fill(g, top, col);
  const scr = shp([[x - w / 2 + 4.5, y - d / 2 + 1.3], [x + w / 2 - 4.5, y - d / 2 + 1.3], [x + w / 2 - 2.5, y + d / 2 - 1.1], [x - w / 2 + 2.5, y + d / 2 - 1.1]], s + 2, 0.1, true);
  fill(g, scr, "#2a3248");
  if (DET) brush(g, [[x - w * 0.16, y - d * 0.1], [x + w * 0.22, y - d * 0.1]], 1.6, s + 3, [0.2, 0.2], { color: mix("#2a3248", LIT, 0.55) }); // glow on the glass
  ink(g, top, { w: 1.1, seed: s + 5, pieces: 1, k: 0.3 }); ink(g, rim, { w: 1.2, seed: s + 6, pieces: 1, k: 0.3 });
}
function basket5(g, C, k, s, part) { // a wicker basket of collected gadgets held in front (phones peek over the rim)
  const w = 74 * k + 10, h = 40 * k + 8, x = C[0], y = C[1];
  if (part === "phones") {
    const cols = ["#2c2c34", "#f28fb2", "#5fa8d3", "#e8c25a"];
    [[-0.28, -0.25], [-0.05, 0.1], [0.2, -0.12], [0.34, 0.2]].forEach(([u, a], i) => { const Q = shp(quad5(x + u * w, y - h * 0.62, a, 14 * k + 3, 26 * k + 4), s + i * 3, 0.15, true); fill(g, Q, cols[i]); ink(g, Q, { w: 1.2, seed: s + i * 3 + 1, pieces: 1, k: 0.3 }); });
    return;
  }
  const B = shp([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w * 0.4, y + h / 2], [x - w * 0.4, y + h / 2]], s + 20, 0.4);
  fill(g, B, BASKET5); shade(g, B, { color: BASKET5, s: 3 });
  if (DET) clipTo(g, B, () => {
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const cx = x - w / 2 + (i + (r % 2) * 0.5) * (w / 8.5), cy = y - h / 2 + 6 + r * (h / 4.6); brush(g, [[cx - w / 22, cy], [cx + w / 22, cy + 1.5]], 1.0, s + 30 + r * 10 + i, [0.3, 0.3], { color: mix(BASKET5, INK, 0.4) }); }
  });
  ink(g, B, { w: LW * 0.6, seed: s + 21, pieces: 1, k: 0.4 });
  const rim = shp([[x - w / 2 - 2, y - h / 2 - 4], [x + w / 2 + 2, y - h / 2 - 4], [x + w / 2 + 1, y - h / 2 + 3], [x - w / 2 - 1, y - h / 2 + 3]], s + 22, 0.3);
  fill(g, rim, mix(BASKET5, "#8a5a2a", 0.4)); ink(g, rim, { w: 1.5, seed: s + 23, pieces: 1, k: 0.3 });
}
function zz5(g, J, P, s) { // asleep: two "z" marks rising off the head
  const H = J.head, x = H.x + P.head.a * 0.9, y = H.y - P.head.b * 0.9;
  write5(g, "Z", x, y, 9, -0.15, INK, 1.8, s); write5(g, "Z", x + 10, y - 13, 13, -0.2, INK, 2.1, s + 5);
}
/** the 1980s librarian: a bead chain from the glasses' temples down past the jaw (in the head frame) */
function chain5(g, X, P, s) {
  const { H, E } = X, [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
  for (const [e, sd] of [[a, -1], [b, 1]]) {
    if (sd * X.t < -0.35) continue; // the far side hides behind the head when turned
    const p0 = [e.x + sd * 8.5 * e.k, e.y], Q = smooth([p0, [H.x + sd * H.a * 0.98, e.y + H.b * 0.3], [H.x + sd * H.a * 0.82, H.y + H.b * 1.12], [H.x + sd * H.a * 0.4, H.y + H.b * 1.32]], false, 1.5);
    brush(g, Q, 0.9, s + sd, [0.05, 0.05], { color: "#8a6a2a", jit: 0.05 });
    if (DET) for (let i = 2; i < Q.length; i += 3) dab(g, Q[i][0], Q[i][1], 1.1, 1.1, GOLD, s + i + sd);
  }
}
/** video 05 props by layer: back (the backpack), torso (straps, hugged book, stack of papers), hand (pencil / pen,
 *  index cards, mouse, report, sheet, flat phone, basket under the fingers), afterHands (scratch / click ticks), top (zz) */
function props5(g, layer, { P, O, S, J, s }) {
  const k = J.k, pts = J.pts || {}, p5 = J.p5 || {}, pi = P.seedAs ? PEOPLE[P.seedAs].idx : P.idx;
  if (layer === "back") { if (S.prop5 === "pack") pack5(g, P, O, J, "back", s + 1000); return; }
  if (layer === "torso") {
    if (S.prop5 === "pack") pack5(g, P, O, J, "straps", s + 1010);
    if (S.prop5 === "sheetOut") stack5(g, pts.stack, p5.sa, k, s + 1030);
    return;
  }
  if (layer === "hand") {
    switch (S.prop5) {
      case "pencil": case "pen": stick5(g, p5.tip, p5.end, S.prop5, 6 * k + 2, s + 1040); break;
      case "cards": cards5(g, J, S, s + 1050); break;
      case "book": book5(g, pts.book, 0.06, k, s + 1020); break;
      case "mouse": mouse5(g, pts.mouse, k, S.click, s + 1060); break;
      case "paper": if (!S.noPaper) report5(g, pts.paper, -0.04, k, s + 1070); break;
      case "sheetOut": if (!S.noPaper) sheet5(g, pts.paper, 0.18, k, s + 1080); break;
      case "phoneFlat": phoneFlat5(g, pts.phone, p5.pw, k, "#b6a3e8", s + 1090); break;
      case "basket": basket5(g, pts.basket, k, s + 1100, "phones"); basket5(g, pts.basket, k, s + 1100, "basket"); break;
    }
    return;
  }
  if (layer === "afterHands") {
    if (S.scratch && p5.tip) scratch5(g, p5.tip, p5.pa, k, s + 1120);
    return;
  }
  if (layer === "top" && S.zz) zz5(g, J, P, s + 1130);
}

// ==== VIDEO06 BEGIN
// ================================================================ video 06 additions (Santa / Christmas)
// People mom62 (1962 mom: set flip, apron over a dress), dad81 (1981 dad: moustache, chunky sweater), dad15 (2015 dad:
// beard, flannel). Outfits kid81 (80s Christmas sweater), dad1981, dad2015, mom1962, xmasPJ (Christmas pyjamas).
// Expressions awe excited joy confused mischievous proud judge frustrated angry sly dreamy squint. Poses (rig6): kneeling,
// cross-legged on the rug, tiptoe, seated poses with held toys. Held props are drawn with the card (brush): real potato,
// potato with the plastic face, the kit parts (eyes / nose / mouth), a 3x3 colour cube, our furry robot toy (front /
// back), a screwdriver, a hoverboard, a gift-box lid. Sheets: characters/sheet06x.mjs. Nothing here runs for the older
// people / outfits / poses (hash-checked).
const POTATO6 = "#c8996a", POTATO6_D = "#8f6238", RED6 = "#d63a3a", PIN6 = "#aeb4bd";
const CUBE6 = ["#d0453b", "#f08a2c", "#f4efe6", "#f2cf3a", "#3aa05a", "#2f6fb8"], CUBE6_BODY = "#26262e";
const TOY6 = "#2b8a90", TOY6_D = "#1b6168", TOY6_BELLY = "#f3e6bd", TOY6_BEAK = "#f0902a", TOY6_EAR = "#f28fb2";
const BOARD6 = "#2c2e36", BOARD6_HI = "#5b6070";

// ---------------------------------------------------------------- people, outfits
function addPerson6(id, def) { PEOPLE[id] = def; const P = def; P.idx = EXTRA_IDS.length; P.id = id; P.head = { ...P.head, a: P.head.a * HEADK, b: P.head.b * HEADK }; EXTRA_IDS.push(id); }
addPerson6("mom62", { sex: "f", age: 34, skin: "#f3d0b4", hair: "#6a3a22", kh: 0.96, sw: 34, ww: 23, hw: 30, belly: 0, head: { a: 40, b: 49, nTop: 2.0, nBot: 2.1 }, hairStyle: "flip", nose: "button", bw: 3.6, earrings: true, lips: "#c2404f" });
addPerson6("dad81", { sex: "m", age: 40, skin: "#eab48a", hair: "#4a3020", kh: 1.02, sw: 42, ww: 32, hw: 29, belly: 4, head: { a: 44, b: 50, nTop: 2.4, nBot: 2.0, egg: 0.02 }, hairStyle: "messy", tache: true, nose: "bulb", bw: 4.6 });
addPerson6("dad15", { sex: "m", age: 38, skin: "#e9b48e", hair: "#3a2a20", kh: 1.01, sw: 41, ww: 30, hw: 28, belly: 2, head: { a: 43, b: 50, nTop: 2.3, nBot: 2.0, egg: 0.01 }, hairStyle: "sidePart", beard: "stubble", nose: "hook", bw: 4.4 });
OUTFIT_DEF.kid81 = { top: "xmas6", sleeves: "long", lower: "trousers", feet: "sneaker", hem: 16, bulk: 5,
  col: { top: "#c8453b", print: "#f4efe6", print2: "#2f8a5a", pants: "#6f93c6", shoe: "#f1ede2", sole: "#d9d0bf" } };
OUTFIT_DEF.dad1981 = { top: "xmas6", sleeves: "long", lower: "trousers", feet: "sneaker", hem: 12, bulk: 4,
  col: { top: "#3f6a8a", print: "#f4efe6", print2: "#d0453b", pants: "#b5a07c", shoe: "#f1ede2", sole: "#d9d0bf" } };
OUTFIT_DEF.dad2015 = { top: "flannel", sleeves: "long", lower: "trousers", feet: "sneaker", hem: 14, bulk: 3,
  col: { top: "#2b2b33", flannel: "#b8433a", pants: "#4b5f86", shoe: "#f1ede2", sole: "#d9d0bf" } };
OUTFIT_DEF.mom1962 = { top: "apron6", sleeves: "short", sleeveLen: 0.34, sleeveW: 2, lower: "legs", feet: "heel", hem: 10, bulk: 1,
  col: { top: "#8fb6d9", sash: "#e8f0f8", collar: "#f6f1e6", apron: "#f8f4ea", trim: "#d0453b", shoe: "#5a3a2a", sole: "#2a1c14" } };
OUTFIT_DEF.xmasPJ = { top: "pj", sleeves: "long", lower: "pj", feet: "slipper", hem: 14,
  col: { top: "#c8453b", pants: "#c8453b", pattern: "#f6f1e6", trim: "#2f7a4a", shoe: "#2f7a4a", sole: "#1f4a2e" } };
OUTFITS.push("kid81", "dad1981", "dad2015", "mom1962", "xmasPJ");
VARIANTS.kid81 = [{}, { top: "#2f6fb8", print: "#f4efe6", print2: "#d0453b", pants: "#5d83bd" }, { top: "#2f8a5a", print: "#f4efe6", print2: "#d0453b", pants: "#7a8fb0" }, { top: "#7a3a8a", print: "#f2cf3a", print2: "#f4efe6", pants: "#6f93c6" }];
VARIANTS.dad1981 = [{}, { top: "#7a2f3a", print2: "#f2cf3a" }, { top: "#2f6a4a", print2: "#f4efe6", pants: "#8a7a62" }];
VARIANTS.dad2015 = [{}, { flannel: "#2f5f8a", top: "#f4efe6" }, { flannel: "#4a6a3a", top: "#2b2b33" }];
VARIANTS.mom1962 = [{}, { top: "#f2b6c6", sash: "#f8e0e8" }, { top: "#a8d5a2", sash: "#e4f2e2" }];
VARIANTS.xmasPJ = [{}, { top: "#2f7a4a", pants: "#2f7a4a", pattern: "#f6f1e6", trim: "#c8453b", shoe: "#c8453b", sole: "#6a2020" }, { top: "#f6f1e6", pants: "#f6f1e6", pattern: "#c8453b", trim: "#2f7a4a", shoe: "#2f7a4a" }, { top: "#3a5f9a", pants: "#3a5f9a", pattern: "#f6f1e6", trim: "#c8453b", shoe: "#c8453b" }];
for (const o of ["kid81", "dad1981", "dad2015", "mom1962", "xmasPJ"]) OUTFIT_VARIANTS[o] = VARIANTS[o].length;
// (xmas6 sleeves: plain limb)
Object.assign(ARM_B3, { xmas6: 2, apron6: 0 });
Object.assign(TOP3, {
  xmas6(g, { J, s, B, toW, c, fu }) { // an 80s sweater: a Fair-Isle band across the chest, a zig-zag, a hem band, ribbed neck
    const { SP, nw, ww, hem } = B, k = J.k, cy = SP - 34 * k;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => {
      brush(g, toW([[-ww * 1.8, cy], [ww * 1.8, cy]]), 6.5 * k + 1.5, s + 20, [0.02, 0.02], { color: c.print, jit: 0.05 });
      brush(g, toW([[-ww * 1.8, cy - 17 * k], [ww * 1.8, cy - 17 * k]]), 5 * k + 1, s + 21, [0.02, 0.02], { color: c.print2, jit: 0.05 });
      const Z = []; let i = 0; for (let u = -ww * 1.5; u <= ww * 1.5; u += 8 * k + 2) Z.push([u, cy - 8.5 * k + (i++ % 2 ? 4.5 * k : -4.5 * k)]);
      brush(g, toW(Z), 2.4 * k + 0.6, s + 22, [0.02, 0.02], { color: c.print, jit: 0.06 });
      for (let u = -ww * 1.4; u <= ww * 1.4; u += 16 * k + 4) { const p = toW([[u, cy - 28 * k]])[0]; dab(g, p[0], p[1], 2.6 * k + 0.6, 2.6 * k + 0.6, c.print, s + 40 + u); }
      brush(g, toW([[-ww * 1.8, -hem + 5 * k], [ww * 1.8, -hem + 5 * k]]), 7 * k + 1, s + 23, [0.02, 0.02], { color: c.print2, jit: 0.05 });
    }, { always: true });
    brush(g, toW([[fu - nw - 3, SP + 3], [fu, SP - 6], [fu + nw + 3, SP + 3]]), 3.4, s + 3, [0.1, 0.1], { color: c.print });
    crewNeck(g, toW, fu, nw, SP, s + 4);
    return T;
  },
  apron6(g, args) { // 1962 mom: the dress68 shape with a white apron (bib, pocket, red trim, ties) over it
    const { P, J, s, B, toW, c, fu } = args, { SP, sw, ww, hw } = B, k = J.k, L = LEN.th * k * (P.legK ?? 1) * 0.95;
    const Dr = TOP3.dress68(g, args);
    const pts = [[-12 * k - 2, SP - 8], [12 * k + 2, SP - 8], [ww * 0.78, SP * 0.4], [hw * 1.3, -L * 0.1], [hw * 1.5, -L * 0.72], [-hw * 1.5, -L * 0.72], [-hw * 1.3, -L * 0.1], [-ww * 0.78, SP * 0.4]];
    const Ap = garment(g, shp(toW(pts), s + 50, 0.6), c.apron, s + 50, { wash: true, w: LW * 0.8, s: 3 });
    brush(g, toW([[-hw * 1.5, -L * 0.72 + 4 * k], [hw * 1.5, -L * 0.72 + 4 * k]]), 3.4 * k + 1, s + 51, [0.02, 0.02], { color: c.trim, jit: 0.05 });
    for (const side of [-1, 1]) brush(g, toW([[side * (12 * k + 2), SP - 8], [side * (sw * 0.55), SP + 2]]), 1.8, s + 52 + side, [0.1, 0.1], { color: c.apron });
    const pk = shp(toW([[-12 * k, SP * 0.14], [12 * k, SP * 0.14], [11 * k, -SP * 0.14], [-11 * k, -SP * 0.14]]), s + 54, 0.3, true);
    fill(g, pk, mix(c.apron, INK, 0.05)); ink(g, pk, { w: 1.4, seed: s + 55, pieces: 1, k: 0.3 });
    brush(g, toW([[-12 * k, SP * 0.14], [12 * k, SP * 0.14]]), 2, s + 56, [0.05, 0.05], { color: c.trim });
    return Dr;
  },
});

// ---------------------------------------------------------------- expressions
Object.assign(EXPR, {
  awe: { eyes: "awe6", brow: [[13, 3], [13, 3]], arch: 4, mouth: "o6" },                        // wide shining eyes, a little round "ooh"
  excited: { eyes: "excited6", brow: [[12, 1.2], [13, 1]], arch: 4, mouth: "grinOpen6", rosy: true },
  joy: { eyes: "excited6", brow: [[11, 0.8], [11, 0.6]], arch: 3.5, mouth: "teeth", rosy: true },
  confused: { eyes: "dot", brow: [[9, 3.6], [-1.5, -2.4]], arch: 1.4, mouth: "squig6" },         // one brow up, a wavy mouth
  mischievous: { eyes: "half", brow: [[-1.5, -3.4], [9.5, 1]], arch: 2, mouth: "sly6" },       // sideways glance, lopsided grin
  proud: { eyes: "smile", brow: [[8, 0.6], [9, 0]], arch: 3, mouth: "grin", rosy: true },
  judge: { eyes: "flat5", brow: [[3.2, 0.4], [-4.2, -1.4]], archs: [4.6, 0.2], mouth: "press" }, // flat lids, ONE brow up, pressed lips
  frustrated: { eyes: "stern", brow: [[-2, -4.5], [-2, -4.5]], arch: 0.6, mouth: "grimaceWide" },
  angry: { eyes: "stern", brow: [[-4, -6.4], [-4, -6.4]], arch: 0.4, mouth: "snarl6", fx6: "vein" },
  sly: { eyes: "half", brow: [[0, -3.6], [8.5, 0.6]], arch: 2.4, mouth: "smirk" },
  dreamy: { eyes: "dream6", brow: [[7, 3], [7, 2.8]], arch: 2, mouth: "soft5", rosy: true, fx6: "spark" },
  squint: { eyes: "squint6", brow: [[-1, -2.6], [4.5, 1.6]], arch: 1, mouth: "squig6" },         // squinting hard at something small
});
EXTRA_EXPRS.push("awe", "excited", "joy", "confused", "mischievous", "proud", "judge", "frustrated", "angry", "sly", "dreamy", "squint");

/** video 06 eyes: awe6 (big round, shining), excited6 (bigger iris, two highlights), dream6 (half lidded, soft), squint6 */
function eyes6(g, X, e, kind, ss, rx, ry, px, upk) {
  const t = X.t, look = X.look;
  if (kind === "awe6" || kind === "excited6") {
    const big = kind === "excited6", erx = (big ? 6.6 : 6.8) * e.k, ery = (big ? 7.4 : 8.0) * e.k, ey = e.y - 1.6;
    const Pe = blob(e.x, ey, erx, ery, { seed: ss, wob: 0.04, nTop: 2.05, nBot: 1.95, rot: e.side * 0.06, n: 40 });
    fill(g, Pe, PAPER); ink(g, Pe, { w: LW * 0.44, seed: ss + 1, pieces: 1, k: 0.5 });
    const ir = (big ? 5.1 : 4.4) * e.k, ix = e.x + look * erx * 0.3 + t * 1.2, iy = ey + (upk || !big ? -ery * 0.2 : 0.6);
    dab(g, ix, iy, ir, ir * 1.04, INK, ss + 2);
    dab(g, ix - ir * 0.34, iy - ir * 0.38, ir * 0.36, ir * 0.36, PAPER, ss + 3);
    if (DET) dab(g, ix + ir * 0.38, iy + ir * 0.34, ir * 0.17, ir * 0.17, PAPER, ss + 4);
    return "skip";
  }
  if (kind === "dream6") {
    const ey = e.y + 0.4;
    dab(g, e.x + look * 1.6 + t * 0.6, ey - (upk ? 1.4 : 0.6), rx * 1.08, ry * 1.0, INK, ss, e.side * 0.1);
    dab(g, e.x + look * 1.6 + t * 0.6 - rx * 0.3, ey - 2.2, rx * 0.34, rx * 0.34, PAPER, ss + 1);
    if (DET) brush(g, [[e.x + e.side * rx * 0.9, e.y - ry * 0.3], [e.x + e.side * (rx + 4), e.y - ry * 0.9]], 1.6, ss + 5, [0.1, 0.6]);
    return { box: [e.x, ey, rx, ry], amt0: 0.3, lid: { w: 2.4, tilt: -1.2 } };
  }
  // squint6: both eyes narrowed to a hard slit under a flat lid, a cheek line under each
  dab(g, e.x + look * 1.2, e.y + 1.2, rx * 0.95, ry * 0.8, INK, ss, e.side * 0.1);
  if (DET) brush(g, [[e.x - rx - 1.5, e.y + ry * 0.9], [e.x, e.y + ry * 0.6], [e.x + rx + 1.5, e.y + ry * 0.9]], 1.5, ss + 6, [0.3, 0.3]);
  return { box: [e.x, e.y + 1.2, rx, ry * 0.8], amt0: e.side < 0 ? 0.62 : 0.5, lid: { w: 2.8, tilt: -1 } };
}
function mouth6(g, X, ex, s) {
  const { mx, my, k, d } = X;
  switch (ex.mouth) {
    case "o6": openMouth(g, X, s, blob(mx, my + k * 0.42, k * 0.3, k * 0.46, { wob: 0.06, seed: s + 1, nTop: 2, nBot: 2, rot: d * 0.06, n: 40 }), { tongue: [0.74, 0.22, 0.12] }); break;
    case "oSmall6": fill(g, blob(mx, my + 3, k * 0.2, k * 0.22, { wob: 0.08, seed: s + 1, n: 28 }), MOUTH); break;
    case "grinOpen6": { // a big open smile: top teeth, the tongue, cheek creases
      const Pm = shp([[mx - k * 0.95, my - 4], [mx - k * 0.3, my - 0.8], [mx + k * 0.3, my - 1], [mx + k * 0.95, my - 4.4], [mx + k * 0.78, my + k * 0.62], [mx + k * 0.3, my + k * 1.0], [mx - k * 0.3, my + k * 1.0], [mx - k * 0.78, my + k * 0.6]], s, 0.4);
      openMouth(g, X, s, Pm, { teethY: my + k * 0.12, tongue: [0.74, 0.5, 0.26] });
      if (DET) for (const side of [-1, 1]) brush(g, [[mx + side * k * 1.05, my - 8], [mx + side * k * 1.12, my - 2.5]], 1.6, s + 10 + side, [0.4, 0.4]);
      break;
    }
    case "snarl6": { // bared teeth: upper and lower row, corners pulled down
      const Pm = shp([[mx - k * 0.95, my + 4.5], [mx - k * 0.45, my - 3.4], [mx + k * 0.45, my - 3.6], [mx + k * 0.95, my + 4.2], [mx + k * 0.55, my + 10], [mx - k * 0.55, my + 10]], s, 0.4);
      fill(g, Pm, PAPER);
      if (DET) { brush(g, [[mx - k * 0.8, my + 3.4], [mx + k * 0.8, my + 3.2]], 1.5, s + 1, [0.2, 0.2]); for (const u of [-0.5, -0.17, 0.17, 0.5]) brush(g, [[mx + u * k, my - 3], [mx + u * k + 0.4, my + 9]], 1.1, s + 2 + u, [0.2, 0.2]); }
      ink(g, Pm, { w: LW * 0.55, seed: s + 3, pieces: 1, k: 0.5 });
      break;
    }
    case "squig6": brush(g, [[mx - k * 0.5, my + 1.8], [mx - k * 0.2, my + 3.6], [mx + k * 0.1, my + 0.6], [mx + k * 0.38, my + 3.2], [mx + k * 0.56, my + 1]], 2.6, s, [0.25, 0.25]); break;
    case "sly6": { // lopsided grin: one corner high, a few top teeth
      const Pm = shp([[mx - k * 0.55, my + 1.5], [mx, my + 3.2], [mx + k * 0.7, my - 1], [mx + k * 0.92, my - 4.5], [mx + k * 0.5, my + k * 0.4], [mx - k * 0.05, my + k * 0.34]], s, 0.4);
      fill(g, Pm, PAPER);
      if (DET) for (const u of [0.05, 0.3, 0.55]) brush(g, [[mx + u * k, my + 1], [mx + u * k + 0.5, my + k * 0.34]], 1.1, s + 2 + u, [0.2, 0.2]);
      ink(g, Pm, { w: LW * 0.5, seed: s + 3, pieces: 1, k: 0.5 });
      break;
    }
    default: brush(g, [[mx - k * 0.42, my + 0.4], [mx, my + 3.2], [mx + k * 0.42, my + 0.2]], 2.6, s, [0.3, 0.3]);
  }
}
function fx6(g, X, ex, P, s) {
  const { H, d } = X;
  if (ex.fx6 === "vein") { // anger cross at the temple: four red arcs
    const x = H.x + d * H.a * 0.62, y = H.y - H.b * 0.62, r = 6.5;
    for (let i = 0; i < 4; i++) { const a0 = (i * PI) / 2 + 0.4; brush(g, [[x + Math.cos(a0 + 0.15) * 2.2, y + Math.sin(a0 + 0.15) * 2.2], [x + Math.cos(a0 + 0.55) * r, y + Math.sin(a0 + 0.55) * r * 0.9], [x + Math.cos(a0 + 1.0) * 2.4, y + Math.sin(a0 + 1.0) * 2.4]], 1.9, s + i, [0.2, 0.2], { color: RED5 }); }
  } else if (ex.fx6 === "spark") { // dreamy: a little four-point sparkle off the head
    const x = H.x + H.a * 1.02, y = H.y - H.b * 0.78, r = 8;
    const Q = []; for (let i = 0; i < 8; i++) { const a = -D + (i * PI) / 4, rr = i % 2 ? r * 0.28 : r; Q.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    const S2 = shp(Q, s, 0.15, true); fill(g, S2, "#ffe27a"); ink(g, S2, { w: 1.3, seed: s + 1, pieces: 1, k: 0.4 });
  }
}

// ---------------------------------------------------------------- props (all our own designs, no brands)
function potatoFace6(g, w, h, s) { // plastic eyes (white balls, black pupils), a red nose bulb and red lips, stuck on the potato (local, centre 0,0)
  for (const [i, sd] of [-1, 1].entries()) {
    const x = sd * w * 0.2, y = -h * 0.14, E = blob(x, y, 8, 8.4, { seed: s + i, wob: 0.03, n: 36 });
    fill(g, E, "#fbf8ee"); ink(g, E, { w: 1.9, seed: s + 3 + i, pieces: 1, k: 0.4 });
    dab(g, x + sd * 0.8, y + 0.6, 3.5, 3.7, INK, s + 6 + i); dab(g, x - 0.4 + sd * 0.8, y - 1, 1.1, 1.1, PAPER, s + 8 + i);
  }
  const N = blob(0, h * 0.07, 6.2, 5.8, { seed: s + 10, wob: 0.04, n: 32 });
  fill(g, N, RED6); ink(g, N, { w: 1.8, seed: s + 11, pieces: 1, k: 0.4 }); dab(g, -2, h * 0.07 - 2, 1.5, 1.4, "#f7a0a0", s + 12);
  const y0 = h * 0.28, M = shp([[-12, y0], [-6, y0 - 4.5], [0, y0 - 2.6], [6, y0 - 4.5], [12, y0], [6.5, y0 + 5.5], [0, y0 + 7], [-6.5, y0 + 5.5]], s + 14, 0.25);
  fill(g, M, RED6); ink(g, M, { w: 1.8, seed: s + 15, pieces: 1, k: 0.4 }); brush(g, [[-11, y0 + 0.2], [0, y0 + 1.4], [11, y0 + 0.2]], 1.3, s + 16, [0.2, 0.2], { color: mix(RED6, INK, 0.55) });
}
function potato6(g, C, w, h, rot, s, face) { // a lumpy russet potato (centre C, width w, height h), optionally with the plastic face
  g.save(); g.translate(C[0], C[1]); g.rotate(rot);
  const B = blob(0, 0, w / 2, h / 2, { seed: s, wob: 0.09, nTop: 2.3, nBot: 2.05, egg: 0.1, n: 64 });
  fill(g, B, POTATO6); shade(g, B, { color: POTATO6, s: 3.5 });
  if (DET) clipTo(g, B, () => {
    const r = rng(s + 5);
    for (let i = 0; i < 10; i++) dab(g, (r() - 0.5) * w * 0.84, (r() - 0.5) * h * 0.74, 1.3 + r() * 1.2, 1 + r(), mix(POTATO6, POTATO6_D, 0.85), s + 10 + i);
    brush(g, [[-w * 0.32, -h * 0.2], [-w * 0.06, -h * 0.3], [w * 0.3, -h * 0.22]], 1.5, s + 30, [0.3, 0.3], { color: mix(POTATO6, PAPER, 0.35) });
  });
  ink(g, B, { w: LW * 0.62, seed: s + 2, pieces: 2 });
  if (face) potatoFace6(g, w, h, s + 50);
  g.restore();
}
function part6(g, C, kind, rot, s, z = 1) { // one kit part held up (pin visible): "eyes" (a pair), "nose", "mouth"
  g.save(); g.translate(C[0], C[1]); g.rotate(rot); g.scale(z, z);
  const pin = (x, y, l) => { const Pp = shp([[x - 2.2, y], [x + 2.2, y], [x + 1.6, y + l], [x - 1.6, y + l]], s + x, 0.2, true); fill(g, Pp, PIN6); ink(g, Pp, { w: 1.3, seed: s + 3 + x, pieces: 1, k: 0.3 }); };
  if (kind === "eyes") {
    for (const [i, sd] of [-1, 1].entries()) {
      pin(sd * 12, 6, 12);
      const E = blob(sd * 12, -2, 11, 11.6, { seed: s + i, wob: 0.03, n: 40 });
      fill(g, E, "#fbf8ee"); shade(g, E, { color: "#fbf8ee", s: 2 }); ink(g, E, { w: 2.2, seed: s + 3 + i, pieces: 1, k: 0.4 });
      dab(g, sd * 12 + sd * 0.8, -1.5, 5.2, 5.5, INK, s + 6 + i); dab(g, sd * 12 - 1, -4, 1.8, 1.8, PAPER, s + 8 + i);
    }
  } else if (kind === "nose") {
    pin(0, 6, 13);
    const N = blob(0, -2, 12, 11, { seed: s, wob: 0.04, n: 36 });
    fill(g, N, RED6); shade(g, N, { color: RED6, s: 2 }); ink(g, N, { w: 2.2, seed: s + 1, pieces: 1, k: 0.4 }); dab(g, -4, -5.5, 2.6, 2.3, "#f7a0a0", s + 2);
  } else {
    pin(0, 6, 12);
    const M = shp([[-19, 0], [-9, -8], [0, -4.6], [9, -8], [19, 0], [10, 10], [0, 12.4], [-10, 10]], s, 0.3);
    fill(g, M, RED6); shade(g, M, { color: RED6, s: 2 }); ink(g, M, { w: 2.2, seed: s + 1, pieces: 1, k: 0.4 });
    brush(g, [[-18, 0.4], [0, 2.4], [18, 0.4]], 1.7, s + 2, [0.2, 0.2], { color: mix(RED6, INK, 0.55) });
    brush(g, [[-9, -5], [-3, -4.4]], 1.4, s + 3, [0.2, 0.2], { color: "#f7a0a0" });
  }
  g.restore();
}
/** a 3 x 3 colour cube (no logo) in isometric view: centre C, total height H. yaw turns the cube, twist turns the top
 *  layer (mid-twist), mode "scrambled" | "solved" (re-glued: each sticker a bit crooked). */
function cube6(g, C, H, s, o = {}) {
  const e = H / 4, yaw = o.yaw ?? 0, tw = o.twist ?? 0, mode = o.mode || "scrambled", r = rng(s + 7);
  const proj = ([x, y, z]) => [C[0] + (x - z) * 0.866 * e, C[1] + (x + z) * 0.5 * e - y * e];
  const rotY = ([x, y, z], a) => [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)];
  const FACE = {
    top: { n: [0, 1, 0], p: (a, b) => [a, 1, b], col: 2 }, px: { n: [1, 0, 0], p: (a, b) => [1, b, a], col: 5 }, pz: { n: [0, 0, 1], p: (a, b) => [a, b, 1], col: 0 },
    nx: { n: [-1, 0, 0], p: (a, b) => [-1, b, a], col: 4 }, nz: { n: [0, 0, -1], p: (a, b) => [a, b, -1], col: 1 },
  };
  const stickers = [], parts = []; let peelQ = null;
  for (const [name, F] of Object.entries(FACE)) {
    for (const layer of ["low", "top"]) {
      if (name === "top" && layer === "low") continue;
      const a0 = name === "top" ? 0 : layer === "top" ? 2 : 0, a1 = name === "top" ? 3 : layer === "top" ? 3 : 2; // rows (b index) of this part
      const ang = yaw + (layer === "top" ? tw : 0);
      const nrm3 = rotY(F.n, ang);
      if (nrm3[0] + nrm3[1] + nrm3[2] <= 0.05 && name !== "top") continue;
      const lo = -1 + (2 * a0) / 3, hi = -1 + (2 * a1) / 3;
      const bb = name === "top" ? [-1, 1] : [lo, hi];
      const cell = (i, j, k2) => { // cell corners in 3D (inset k2)
        const x0 = -1 + (2 * i) / 3 + k2, x1 = -1 + (2 * (i + 1)) / 3 - k2, y0 = name === "top" ? -1 + (2 * j) / 3 + k2 : -1 + (2 * j) / 3 + k2, y1 = name === "top" ? -1 + (2 * (j + 1)) / 3 - k2 : -1 + (2 * (j + 1)) / 3 - k2;
        return [F.p(x0, y0), F.p(x1, y0), F.p(x1, y1), F.p(x0, y1)].map((q) => rotY(q, ang));
      };
      // body (black) of the part
      const bq = [F.p(-1, bb[0]), F.p(1, bb[0]), F.p(1, bb[1]), F.p(-1, bb[1])].map((q) => rotY(q, ang));
      parts.push({ layer, name, poly: bq.map(proj), depth: layer === "top" ? 1 : 0 });
      for (let i = 0; i < 3; i++) for (let j = a0; j < a1; j++) {
        const sc = mode === "solved" ? F.col : Math.floor(r() * 6);
        const q = cell(i, j, 0.075).map(proj);
        const cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4, jit = mode === "solved" ? (r() - 0.5) * 0.28 : 0, sh = mode === "solved" ? [(r() - 0.5) * e * 0.12, (r() - 0.5) * e * 0.1] : [0, 0];
        const q2 = jit ? q.map(([x, y]) => { const dx = x - cx, dy = y - cy; return [cx + dx * Math.cos(jit) - dy * Math.sin(jit) + sh[0], cy + dx * Math.sin(jit) + dy * Math.cos(jit) + sh[1]]; }) : q;
        if (o.peel && name === "top" && i === 2 && j === 0) { peelQ = q; continue; } // this sticker is being peeled off
        stickers.push({ layer, q: q2, col: CUBE6[sc], depth: layer === "top" ? 1 : 0 });
      }
    }
  }
  for (const dp of [0, 1]) {
    for (const P of parts) if (P.depth === dp) { fill(g, P.poly, CUBE6_BODY); }
    for (const S of stickers) if (S.depth === dp) { fill(g, S.q, S.col); if (DET) ink(g, S.q, { w: 0.8, seed: s + S.q[0][0], pieces: 1, k: 0.3 }); }
    for (const P of parts) if (P.depth === dp) ink(g, P.poly, { w: 1.7, seed: s + P.poly[0][0], pieces: 1, k: 0.4 });
  }
  if (peelQ) { // a sticker lifted from one edge, curling up: bare plastic under it, the flap in its colour with a pale back
    const lift = o.peel === 2 ? 24 : 13, q = peelQ, up = [3, -lift], hinge = [q[0], q[1]];
    fill(g, q, mix(CUBE6_BODY, "#8a8a92", 0.25));
    const flapBack = shp([q[0], q[1], add(q[1], up, 1), add(q[0], up, 1)], s + 90, 0.25, true), fl = shp([add(q[0], up, 1), add(q[1], up, 1), add(q[2], up, 0.78), add(q[3], up, 0.78)], s + 91, 0.25, true);
    fill(g, flapBack, "#f4efe6"); ink(g, flapBack, { w: 1.2, seed: s + 92, pieces: 1, k: 0.3 });
    fill(g, fl, CUBE6[1]); ink(g, fl, { w: 1.3, seed: s + 93, pieces: 1, k: 0.3 });
    void hinge;
  }
}
function lid6(g, C, w, a, s, col = RED6) { // a gift-box lid held up: top face, front band, a white ribbon cross and a bow
  g.save(); g.translate(C[0], C[1]); g.rotate(a);
  const hw = w / 2, th = 16, dp = 14, RIB = "#f4efe6";
  const top = shp([[-hw + dp, -dp], [hw + dp, -dp], [hw, 0], [-hw, 0]], s, 0.3, true), front = shp([[-hw, 0], [hw, 0], [hw - 1, th], [-hw + 1, th]], s + 1, 0.3, true);
  fill(g, front, mix(col, INK, 0.12)); fill(g, top, col); shade(g, top, { color: col, s: 2 });
  const rb = shp([[-6, 0], [6, 0], [6, th], [-6, th]], s + 2, 0.2, true); fill(g, rb, RIB);
  const rt = shp([[-hw + dp * 0.5 - 5, -dp * 0.5 + 0.5], [hw + dp * 0.5 - 5, -dp * 0.5 + 0.5], [hw + dp * 0.5 + 5, -dp * 0.5 - 0.5], [-hw + dp * 0.5 + 5, -dp * 0.5 - 0.5]].map(([x, y]) => [x, y]), s + 3, 0.2, true); // ribbon along the top
  fill(g, shp([[-6 + dp * 0.5, -dp], [6 + dp * 0.5, -dp], [6, 0], [-6, 0]], s + 3, 0.2, true), RIB);
  ink(g, top, { w: 1.9, seed: s + 4, pieces: 1, k: 0.4 }); ink(g, front, { w: 1.9, seed: s + 5, pieces: 1, k: 0.4 });
  for (const sd of [-1, 1]) { const bx = dp * 0.5 + sd * 9, B = blob(bx, -dp - 5, 10, 6.4, { seed: s + 6 + sd, wob: 0.05, rot: sd * 0.5, n: 30 }); fill(g, B, RIB); ink(g, B, { w: 1.7, seed: s + 8 + sd, pieces: 1, k: 0.4 }); }
  const kn = blob(dp * 0.5, -dp - 4, 4.6, 4.2, { seed: s + 10, wob: 0.05, n: 24 }); fill(g, kn, mix(RIB, col, 0.25)); ink(g, kn, { w: 1.5, seed: s + 11, pieces: 1, k: 0.4 });
  g.restore();
}

function furOutline6(cx, cy, rx, ry, n, amp, seed) { // a soft fuzzy outline: irregular clumps of short fur (smoothed, no regular spikes)
  const r = rng(seed), p1 = r() * 6.28, p2 = r() * 6.28, p3 = r() * 6.28, pts = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * PI * 2, sp = 1 + amp * (0.5 * Math.sin(t * 7 + p1) + 0.35 * Math.sin(t * 11 + p2) + 0.25 * Math.sin(t * 17 + p3) + (r() - 0.5) * 0.7) - amp * 0.3; pts.push([cx + Math.cos(t) * rx * sp, cy + Math.sin(t) * ry * sp]); }
  return pts;
}
function furTicks6(g, cx, cy, rx, ry, n, color, seed, down = 1) { // short brush ticks inside a fur shape
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const a = r() * PI * 2, d = 0.25 + r() * 0.62, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d; brush(g, [[x - 2.5, y - 3 * down], [x, y + 1 * down], [x + 2.5, y - 2.4 * down]], 1.3, seed + i, [0.3, 0.3], { color }); }
}
/** our furry robot toy, FRONT: a fluffy teal ball with cat-ears, big heavy-lidded eyes, a small orange beak, orange feet.
 *  o.beak 0 shut / 1 open (talking), o.eyes 0 open / 1 shut (blink) */
function toy6(g, C, W, s, o = {}) {
  const [cx, cy] = C, rx = W * 0.5, ry = W * 0.52;
  g.save();
  for (const sd of [-1, 1]) { // ears (behind the body): a triangle with a pink inside
    const Ea = shp([[cx + sd * rx * 0.5, cy - ry * 0.7], [cx + sd * rx * 0.92, cy - ry * 1.24], [cx + sd * rx * 0.16, cy - ry * 0.98]], s + sd, 0.3, true);
    fill(g, Ea, TOY6); ink(g, Ea, { w: LW * 0.6, seed: s + 3 + sd, pieces: 1 });
    fill(g, shp([[cx + sd * rx * 0.5, cy - ry * 0.84], [cx + sd * rx * 0.8, cy - ry * 1.12], [cx + sd * rx * 0.26, cy - ry * 1.0]], s + 5 + sd, 0.2, true), TOY6_EAR);
    const Fa = blob(cx + sd * rx * 0.46, cy + ry * 1.0, W * 0.13, W * 0.07, { seed: s + 7 + sd, wob: 0.05, n: 28 }); fill(g, Fa, TOY6_BEAK); ink(g, Fa, { w: 1.7, seed: s + 9 + sd, pieces: 1, k: 0.4 });
  }
  const B = shp(furOutline6(cx, cy, rx, ry, 56, 0.11, s + 11), s + 12, 0.5);
  fill(g, B, TOY6); shade(g, B, { color: TOY6, s: 4 });
  if (DET) clipTo(g, B, () => furTicks6(g, cx, cy, rx, ry, 30, TOY6_D, s + 20));
  const Bl = shp(furOutline6(cx, cy + ry * 0.42, rx * 0.56, ry * 0.52, 30, 0.09, s + 40), s + 41, 0.4);
  fill(g, Bl, TOY6_BELLY);
  if (DET) clipTo(g, Bl, () => furTicks6(g, cx, cy + ry * 0.42, rx * 0.56, ry * 0.52, 14, mix(TOY6_BELLY, "#c9a84a", 0.6), s + 50));
  ink(g, B, { w: LW * 0.66, seed: s + 13, pieces: 2 });
  for (const sd of [-1, 1]) { // a tuft on the head
    const Tf = shp([[cx + sd * 5, cy - ry * 0.96], [cx + sd * 9 + sd * 3, cy - ry * 1.22], [cx + sd * 1, cy - ry * 0.98]], s + 60 + sd, 0.2, true); fill(g, Tf, TOY6); ink(g, Tf, { w: 1.6, seed: s + 62 + sd, pieces: 1, k: 0.4 });
  }
  const er = W * 0.16, ey = cy - ry * 0.14;
  for (const [i, sd] of [-1, 1].entries()) {
    const ex = cx + sd * rx * 0.4;
    if (o.eyes) { // shut: a heavy lid, an arc with two lashes
      const Lz = blob(ex, ey, er, er, { seed: s + 70 + i, wob: 0.03, n: 36 }); fill(g, Lz, TOY6_D); ink(g, Lz, { w: 2.2, seed: s + 72 + i, pieces: 1, k: 0.4 });
      brush(g, [[ex - er * 0.7, ey + 1], [ex, ey + er * 0.42], [ex + er * 0.7, ey + 1]], 2.6, s + 74 + i, [0.2, 0.2]);
      brush(g, [[ex + sd * er * 0.62, ey + 3], [ex + sd * er * 0.95, ey + 7]], 1.5, s + 76 + i, [0.2, 0.4]);
    } else {
      const Ew = blob(ex, ey, er, er * 1.04, { seed: s + 70 + i, wob: 0.03, n: 36 }); fill(g, Ew, "#fbf8ee"); ink(g, Ew, { w: 2.2, seed: s + 72 + i, pieces: 1, k: 0.4 });
      dab(g, ex + sd * -0.4, ey + er * 0.14, er * 0.56, er * 0.58, INK, s + 74 + i); dab(g, ex - er * 0.2, ey - er * 0.14, er * 0.2, er * 0.2, PAPER, s + 76 + i);
      clipTo(g, Ew, () => { fill(g, [[ex - er - 2, ey - er - 3], [ex + er + 2, ey - er - 3], [ex + er + 2, ey - er * 0.32 + sd * 2], [ex - er - 2, ey - er * 0.32 - sd * 2]], TOY6_D); }); // the heavy lid
      brush(g, [[ex - er * 1.05, ey - er * 0.32 - sd * 2], [ex + er * 1.05, ey - er * 0.32 + sd * 2]], 2.4, s + 78 + i, [0.1, 0.1]);
    }
  }
  const by = cy + ry * 0.16, bw = W * 0.13; // the beak
  if (o.beak) {
    const U = shp([[cx - bw, by - 2], [cx + bw, by - 2], [cx, by + 7]], s + 80, 0.2, true), Dn = shp([[cx - bw * 0.8, by + 11], [cx + bw * 0.8, by + 11], [cx, by + 19]], s + 81, 0.2, true);
    const Mo = shp([[cx - bw * 0.9, by + 1], [cx + bw * 0.9, by + 1], [cx + bw * 0.7, by + 12], [cx - bw * 0.7, by + 12]], s + 82, 0.2, true);
    fill(g, Mo, MOUTH); fill(g, shp([[cx - bw * 0.4, by + 12], [cx + bw * 0.4, by + 12], [cx, by + 6]], s + 83, 0.2, true), TONGUE);
    fill(g, Dn, TOY6_BEAK); ink(g, Dn, { w: 1.7, seed: s + 84, pieces: 1, k: 0.4 }); fill(g, U, TOY6_BEAK); ink(g, U, { w: 1.7, seed: s + 85, pieces: 1, k: 0.4 });
  } else {
    const Bk = shp([[cx - bw, by - 1], [cx + bw, by - 1], [cx + 2, by + 13], [cx - 2, by + 13]], s + 80, 0.2, true); fill(g, Bk, TOY6_BEAK); shade(g, Bk, { color: TOY6_BEAK, s: 1.6 }); ink(g, Bk, { w: 1.7, seed: s + 81, pieces: 1, k: 0.4 });
    brush(g, [[cx, by + 1], [cx, by + 9]], 1.1, s + 82, [0.2, 0.2], { color: mix(TOY6_BEAK, INK, 0.5) });
  }
  g.restore();
}
/** the toy upside down, seen from its BACK: smooth cream panel, a small square battery door with two screws, no switch.
 *  Feet nubs at the top, the ears hang at the bottom. */
function toyBack6(g, C, W, s) {
  const [cx, cy] = C, rx = W * 0.5, ry = W * 0.52;
  for (const sd of [-1, 1]) {
    const Ea = shp([[cx + sd * rx * 0.5, cy + ry * 0.7], [cx + sd * rx * 0.92, cy + ry * 1.24], [cx + sd * rx * 0.16, cy + ry * 0.98]], s + sd, 0.3, true);
    fill(g, Ea, TOY6); ink(g, Ea, { w: LW * 0.6, seed: s + 3 + sd, pieces: 1 });
    const Fa = blob(cx + sd * rx * 0.46, cy - ry * 1.02, W * 0.13, W * 0.07, { seed: s + 7 + sd, wob: 0.05, n: 28 }); fill(g, Fa, TOY6_BEAK); ink(g, Fa, { w: 1.7, seed: s + 9 + sd, pieces: 1, k: 0.4 });
  }
  const B = shp(furOutline6(cx, cy, rx, ry, 56, 0.11, s + 11), s + 12, 0.5);
  fill(g, B, TOY6); shade(g, B, { color: TOY6, s: 4 });
  if (DET) clipTo(g, B, () => furTicks6(g, cx, cy, rx, ry, 34, TOY6_D, s + 20, -1));
  ink(g, B, { w: LW * 0.66, seed: s + 13, pieces: 2 });
  const Pn = blob(cx, cy + ry * 0.02, rx * 0.56, ry * 0.62, { seed: s + 30, wob: 0.03, n: 48 }); // the smooth bare panel
  fill(g, Pn, "#efe3b8"); shade(g, Pn, { color: "#efe3b8", s: 3 }); ink(g, Pn, { w: 2.4, seed: s + 31, pieces: 1, k: 0.4 });
  const dw = W * 0.3, dh = W * 0.24, Dr = shp([[cx - dw / 2, cy - dh / 2], [cx + dw / 2, cy - dh / 2], [cx + dw / 2, cy + dh / 2], [cx - dw / 2, cy + dh / 2]], s + 32, 0.25, true);
  fill(g, Dr, "#c9ccd2"); shade(g, Dr, { color: "#c9ccd2", s: 2 }); ink(g, Dr, { w: 2.2, seed: s + 33, pieces: 1, k: 0.4 });
  brush(g, [[cx - dw * 0.36, cy + dh * 0.1], [cx + dw * 0.36, cy + dh * 0.1]], 1.2, s + 34, [0.1, 0.1], { color: mix("#c9ccd2", INK, 0.45) }); // the door's seam / finger notch
  for (const [i, sd] of [-1, 1].entries()) {
    const sx = cx + sd * dw * 0.34, sy = cy - dh * 0.3, Sc = blob(sx, sy, 3.6, 3.6, { seed: s + 36 + i, wob: 0.04, n: 20 });
    fill(g, Sc, "#8d939e"); ink(g, Sc, { w: 1.5, seed: s + 38 + i, pieces: 1, k: 0.4 }); brush(g, [[sx - 2.2, sy - 0.4], [sx + 2.2, sy + 0.5]], 1.2, s + 40 + i, [0.1, 0.1]); brush(g, [[sx - 0.3, sy - 2.2], [sx + 0.3, sy + 2.3]], 1.2, s + 42 + i, [0.1, 0.1]);
  }
}
function screwdriver6(g, T, E, s) { // a plain screwdriver: red handle with grip ridges, steel shaft, flat tip
  const d = [E[0] - T[0], E[1] - T[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l], n = [-u[1], u[0]], Pq = (t, v) => [T[0] + u[0] * t + n[0] * v, T[1] + u[1] * t + n[1] * v];
  const sh = shp([Pq(0, -1.1), Pq(l * 0.56, -2), Pq(l * 0.56, 2), Pq(0, 1.1)], s, 0.15, true); fill(g, sh, "#c3c8d0"); ink(g, sh, { w: 1.4, seed: s + 1, pieces: 1, k: 0.3 });
  const tp = shp([Pq(-3, -2.6), Pq(1, -1.4), Pq(1, 1.4), Pq(-3, 2.6)], s + 2, 0.12, true); fill(g, tp, "#9aa1ad");
  const hd = shp([Pq(l * 0.52, -4.2), Pq(l * 0.78, -6), Pq(l * 0.98, -5.2), Pq(l, -3), Pq(l, 3), Pq(l * 0.98, 5.2), Pq(l * 0.78, 6), Pq(l * 0.52, 4.2)], s + 3, 0.2, true);
  fill(g, hd, "#d0453b"); shade(g, hd, { color: "#d0453b", s: 1.8 });
  for (let i = 0; i < 4; i++) brush(g, [Pq(l * (0.62 + i * 0.07), -5), Pq(l * (0.62 + i * 0.07), 5)], 1.1, s + 6 + i, [0.1, 0.1], { color: mix("#d0453b", INK, 0.45) });
  ink(g, hd, { w: 1.6, seed: s + 10, pieces: 1, k: 0.3 });
}
function spoon6(g, C, a, s) { // a wooden spoon held at C, bowl toward angle a
  const u = dirv(a), n = [-u[1], u[0]], Pq = (t, v) => [C[0] + u[0] * t + n[0] * v, C[1] + u[1] * t + n[1] * v];
  brush(g, [Pq(-26, 0), Pq(20, 0)], 5.6, s, [0.05, 0.05], { jit: 0.1 }); brush(g, [Pq(-26, 0), Pq(20, 0)], 3.2, s + 1, [0.05, 0.05], { color: WOOD, jit: 0.08 });
  const Bw = blob(...Pq(30, 0), 11, 8, { seed: s + 2, wob: 0.04, rot: a, n: 32 }); fill(g, Bw, WOOD); shade(g, Bw, { color: WOOD, s: 2 }); ink(g, Bw, { w: 2, seed: s + 3, pieces: 1, k: 0.4 });
}
function boardShape6(g, cx, yTop, hw, s, col = BOARD6) { // a plain hoverboard from the front: two wheels at the ends, a deck between
  for (const [i, sd] of [-1, 1].entries()) {
    const wx = cx + sd * hw, W1 = blob(wx, yTop + 18, 9.5, 18, { seed: s + i, wob: 0.03, n: 40 });
    fill(g, W1, "#1d1e24"); shade(g, W1, { color: "#1d1e24", s: 2 }); ink(g, W1, { w: 2.2, seed: s + 3 + i, pieces: 1, k: 0.4 });
    const Hb = blob(wx + sd * 1.4, yTop + 18, 5.2, 9.5, { seed: s + 6 + i, wob: 0.03, n: 28 }); fill(g, Hb, "#c9ccd2"); ink(g, Hb, { w: 1.5, seed: s + 8 + i, pieces: 1, k: 0.4 });
  }
  const Dk = shp([[cx - hw - 2, yTop - 1], [cx + hw + 2, yTop - 1], [cx + hw + 5, yTop + 12], [cx - hw - 5, yTop + 12]], s + 10, 0.45);
  fill(g, Dk, col); shade(g, Dk, { color: col, s: 2.5 }); ink(g, Dk, { w: LW * 0.7, seed: s + 11, pieces: 1 });
  brush(g, [[cx - hw * 0.9, yTop + 3], [cx + hw * 0.9, yTop + 3]], 1.5, s + 12, [0.1, 0.1], { color: BOARD6_HI });
  for (const sd of [-1, 1]) { const Pd = blob(cx + sd * hw * 0.45, yTop - 1.5, hw * 0.28, 3.4, { seed: s + 14 + sd, wob: 0.04, n: 28 }); fill(g, Pd, "#17181d"); } // the foot pads
}

// ---------------------------------------------------------------- rig6
function rig6(P, S, J) {
  const k = J.k, pts = J.pts || (J.pts = {}), p6 = (J.p6 = { holds: [] }), hs = 12.5 * k * (P.handK ?? 1);
  for (const Lg of J.legs) if (Lg.def.sk != null) { Lg.an = add(Lg.kn, dirv(Lg.def.s), LEN.sh * k * (P.legK ?? 1) * Lg.def.sk); Lg.sole = Lg.an[1] + LEN.foot * k; } // kneeling: foreshortened shins
  const L = J.arms[0], R = J.arms[1], ang = (Ar) => Ar.def.ha ?? Ar.def.f, at = (Ar, d) => add(Ar.wr, dirv(ang(Ar)), d * hs);
  for (const h of [].concat(S.hold6 || [])) {
    const dd = h.d ?? 0.6, A = h.by === "L" ? at(L, dd) : h.by === "R" ? at(R, dd) : lerpP(at(L, dd), at(R, dd), 0.5);
    const C = [A[0] + (h.dx ?? 0), A[1] + (h.dy ?? 0)];
    p6.holds.push({ ...h, C, spread: dist(at(L, dd), at(R, dd)) }); pts[h.pt || h.kind] = C; // same array: grounded with pts
  }
  if (S.board6 === "ride") { let low = -1e9; for (const Lg of J.legs) if (!Lg.def.air) low = Math.max(low, Lg.sole); J.ground = low + 36; pts.board = [(J.legs[0].an[0] + J.legs[1].an[0]) / 2, low]; } // the figure stands on the deck
  if (S.blanket6) p6.blanket = true;
}
/** video 06 props by layer: back (the hoverboard under the feet), torso (a blanket over the lap), hand (held things),
 *  top (the blanket pulled up to the nose, fists on its edge) */
function props6(g, layer, { P, O, S, J, s }) {
  const k = J.k, p6 = J.p6 || { holds: [] }, hs = 12.5 * k * (P.handK ?? 1);
  if (layer === "back") {
    if (S.board6 === "ride") { const a = J.legs[0].an[0], b = J.legs[1].an[0], cx = (a + b) / 2, y0 = Math.max(J.legs[0].sole, J.legs[1].sole); boardShape6(g, cx, y0, Math.max(60, Math.abs(b - a) / 2 + 30), s + 1200); }
    return;
  }
  if (layer === "afterHands") { if (S.blanket6 === "lap") blanketLap6(g, J, O, s + 1210); return; }
  if (layer === "torso") return;
  if (layer === "hand") {
    for (const [i, h] of p6.holds.entries()) {
      const ss = s + 1220 + i * 40;
      switch (h.kind) {
        case "potato": potato6(g, h.C, h.w ?? 62, h.h ?? 48, h.rot ?? 0.1, ss, false); break;
        case "potatoFace": potato6(g, h.C, h.w ?? 66, h.h ?? 52, h.rot ?? 0, ss, true); break;
        case "eyes": case "nose": case "mouth": part6(g, h.C, h.kind, h.rot ?? 0, ss, h.z ?? 1.5); break;
        case "cube": cube6(g, h.C, h.w ?? 70, ss, { yaw: h.yaw, twist: h.twist, mode: h.mode, peel: h.peel }); break;
        case "lid": lid6(g, h.C, h.w ?? 96, h.rot ?? 0, ss); break;
        case "toy": toy6(g, h.C, h.w ?? 96, ss, { beak: h.beak, eyes: h.eyes }); break;
        case "toyBack": toyBack6(g, h.C, h.w ?? 112, ss); break;
        case "screwdriver": { const u = dirv(h.rot ?? 2.4); screwdriver6(g, add(h.C, u, 58), add(h.C, u, -28), ss); break; }
        case "spoon": spoon6(g, h.C, h.rot ?? 0.5, ss); break;
        case "board": boardShape6(g, h.C[0], h.C[1] - 18, (h.w ?? 124) / 2, ss); break;
      }
    }
    return;
  }
  if (layer === "top" && S.blanket6 === "nose") blanketNose6(g, P, O, J, s + 1230, hs);
}
function blanketLap6(g, J, O, s) { // a blanket over the lap and legs of someone sitting up in bed
  const x = J.pel[0], y = J.pel[1] - 4 * J.k, hw = 96, col = O.col.blanket || "#3f6aa5";
  const B = shp([[x - hw - 6, SOLE + 26], [x - hw - 4, y + 52], [x - hw * 0.72, y + 12], [x - hw * 0.3, y - 2], [x + hw * 0.3, y - 4], [x + hw * 0.72, y + 10], [x + hw + 4, y + 48], [x + hw + 6, SOLE + 26]], s, 0.9);
  garment(g, B, col, s, { wash: true, w: LW * 0.8, s: 4 });
  if (DET) { clipTo(g, B, () => { for (let i = 0; i < 6; i++) brush(g, [[x - hw + i * 36, y + 4], [x - hw + i * 36 + 6, SOLE]], 5, s + 5 + i, [0.05, 0.05], { color: mix(col, PAPER, 0.28), jit: 0.1 }); }); brush(g, [[x - hw * 0.6, y + 30], [x - hw * 0.1, y + 40], [x + hw * 0.4, y + 32]], 1.6, s + 20, [0.3, 0.3], { color: mix(col, INK, 0.5) }); }
}
function blanketNose6(g, P, O, J, s, hs) { // the blanket pulled up to the nose, both fists gripping its edge beside the cheeks
  const H = J.head, x = H.x, yT = H.y + P.head.b * 0.4, col = O.col.blanket || "#3f6aa5", hw = 118;
  const B = shp([[x - hw, SOLE + 26], [x - hw - 2, yT + 90], [x - hw * 0.8, yT + 34], [x - hw * 0.5, yT + 8], [x - 22, yT + 1], [x, yT + 4], [x + 22, yT + 1], [x + hw * 0.5, yT + 8], [x + hw * 0.8, yT + 34], [x + hw + 2, yT + 90], [x + hw, SOLE + 26]], s, 0.9);
  garment(g, B, col, s, { wash: true, w: LW * 0.85, s: 5 });
  if (DET) { clipTo(g, B, () => { for (let i = 0; i < 7; i++) brush(g, [[x - hw + 12 + i * 34, yT + 12], [x - hw + 20 + i * 34, SOLE]], 5, s + 5 + i, [0.05, 0.05], { color: mix(col, PAPER, 0.28), jit: 0.1 }); }); for (const sd of [-1, 1]) brush(g, [[x + sd * 30, yT + 8], [x + sd * 56, yT + 40], [x + sd * 50, yT + 80]], 1.7, s + 20 + sd, [0.3, 0.3], { color: mix(col, INK, 0.5) }); }
  for (const sd of [-1, 1]) hand(g, x + sd * (P.head.a * 0.95 + 4), yT + 12, sd > 0 ? -2.2 : -0.94, hs * 1.1, s + 30 + sd, { kind: "grip", side: -sd, color: SKIN });
}

// ---------------------------------------------------------------- poses
// hold6 = what is in the hands: { kind, by: "L" | "R" | "both", d (hand sizes along the hand), dx, dy, w, rot ... } (an array
// for two things); anchors in pts (pts.potato / pts.part / pts.cube / pts.lid / pts.toy / pts.screwdriver / pts.board).
// kneel = legs with `sk` (shin foreshortening): knees on the rug, pelvis on the heels. seat: cross-legged on the floor.
// Facing: stoveTurn faces screen-left (stove at screen-left); everything else faces the camera.
const CROSS6 = { legL: G(PI - 0.42, 0.1, { dir: 1, tk: 0.8, rot: -0.35 }), legR: G(0.42, PI - 0.1, { dir: -1, tk: 0.8, rot: -0.35 }) };
const KNEEL6 = { legL: G(D + 0.14, D + 0.1, { dir: -1, sk: 0.08, foot: "hidden6" }), legR: G(D - 0.14, D - 0.1, { dir: 1, sk: 0.08, foot: "hidden6" }) };
const ARM6L = (at, ha, hand = "grip", o = {}) => A(D + 0.3, -0.3, hand, { side: 1, at, ha, tip: 0.3, elb: [-1, 0.4], ...o });
const ARM6R = (at, ha, hand = "grip", o = {}) => A(D - 0.3, PI + 0.3, hand, { side: -1, at, ha, tip: 0.3, elb: [1, 0.4], ...o });
const V6 = { v3: true, v4: true, v6: true };
Object.assign(POSE_DEF, {
  // ---- kidBoomer 1962: cross-legged on the rug in front of the TV (frame 0 = awed, hands on the knees; 1 = excited, fists
  // up; 2 = turned to the parents, hands clasped: "pleeease")
  tvSit: { ...V6, seat: true, legOrder: ["L", "R"], eyesUp: true, frames: [
    { spine: 0.0, shrug: 3, head: { tilt: 0, dy: -3 }, look: 0.1, armL: ARM6L("knee", 0.3, "relax", { at: "knee", off: [6, -10], ha: 0.35, tip: 0.5 }), armR: ARM6R("knee", PI - 0.35, "relax", { at: "knee", off: [-6, -10], ha: PI - 0.35, tip: 0.5 }), ...CROSS6 },
    { spine: -0.04, shrug: 7, head: { tilt: -0.05, dy: -4 }, look: 0.1, armL: ARM6L([-52, 82], -0.7, "fist"), armR: ARM6R([52, 82], PI + 0.7, "fist"), ...CROSS6 },
    { spine: 0.06, shrug: 5, head: { tilt: 0.12, turn: 0.4, dy: -2 }, look: 0.9, armL: ARM6L([-4, 44], -0.6, "grip", { tip: 0.35 }), armR: ARM6R([5, 48], PI + 0.55, "fist", { tip: 0.25 }), ...CROSS6 },
  ] },
  // kneeling at the gift box (the box is 3D, between his knees; pts.box): 0 = lid lifted high (joy), 1 = lid held low, looking in (confused)
  openBox: { ...V6, frames: [
    { armsOver: true, spine: -0.02, shrug: 6, head: { tilt: -0.04, dy: -2 }, hold6: { kind: "lid", by: "R", d: 0.5, dy: -6, dx: 6, w: 84, rot: -0.28, pt: "lid" }, armL: A(D + 0.3, 0.3, "open", { side: 1, at: [-44, 26], ha: 0.5, tip: 0.5, elb: [-1, 0.4] }), armR: ARM6R([74, 104], -1.1, "grip", { ha: -1.2, elb: [1, 0.8] }), ...KNEEL6 },
    { spine: 0.08, shrug: 3, head: { tilt: 0.12, dy: 2, turn: -0.12 }, hold6: { kind: "lid", by: "L", d: 0.5, dy: 4, w: 70, rot: -0.35, pt: "lid" }, armL: ARM6L([-50, 18], -0.2), armR: A(D - 0.3, PI + 0.4, "open", { side: -1, at: [48, 52], ha: PI + 0.9, tip: 0.5, elb: [1, 0.4] }), ...KNEEL6 },
  ] },
  // kneeling, one part held up in the right hand (frame 0 eyes, 1 nose, 2 mouth); frame 3 = empty hands, palms up (no potato!)
  holdPart: { ...V6, frames: ["eyes", "nose", "mouth", null].map((kind, i) => ({
    spine: i === 3 ? 0.0 : -0.02, shrug: i === 3 ? 8 : 4, head: { tilt: i === 3 ? 0.14 : 0.04, dy: -1 }, ...(kind ? { hold6: { kind, by: "R", d: 0.9, dy: -4, pt: "part" } } : {}),
    armL: i === 3 ? A(D + 0.4, PI - 0.2, "open", { side: -1, at: [-46, 36], ha: -0.3 + PI, tip: 0.5, elb: [-1, 0.4] }) : ARM6L("knee", 0.3, "relax", { at: "knee", off: [-2, -10], ha: 0.35, tip: 0.5 }),
    armR: i === 3 ? A(D - 0.4, 0.2, "open", { side: 1, at: [46, 36], ha: -0.3, tip: 0.5, elb: [1, 0.4] }) : ARM6R([40, 78], -1.3, "grip", { tip: 0.5, ha: -1.4 }), ...KNEEL6 })) },
  // on tiptoe at the kitchen basket, both hands on a potato (frame 0 = reaching, 1 = pulled in, glancing at Mom to screen-right)
  grabPotato: { ...V6, frames: [
    { spine: 0.06, shrug: 6, look: 0.6, head: { tilt: 0.04, turn: 0.2, dy: -1 }, hold6: { kind: "potato", by: "both", d: 0.6, dy: 2, pt: "potato" }, armL: ARM6L([-14, 62], 0.2, "grip", { tip: 0.5, ha: -0.2 }), armR: ARM6R([14, 62], PI - 0.2, "grip", { tip: 0.5, ha: PI + 0.2 }), legL: G(D + 0.04, D, { dir: -1, tip: 0.6 }), legR: G(D - 0.05, D - 0.02, { tip: 0.6 }) },
    { spine: 0.02, shrug: 4, look: 0.9, head: { tilt: 0.1, turn: 0.4, dy: 1 }, hold6: { kind: "potato", by: "both", d: 0.6, dy: 2, pt: "potato" }, armL: ARM6L([-12, 40], 0.2, "grip", { tip: 0.5, ha: -0.2 }), armR: ARM6R([14, 40], PI - 0.2, "grip", { tip: 0.5, ha: PI + 0.2 }), legL: G(D + 0.04, D, { dir: -1, tip: 0.6 }), legR: G(D - 0.05, D - 0.02, { tip: 0.6 }) },
  ] },
  // the proud finish: the potato with the plastic face held at the chest (frame 1 = lifted a little)
  holdPotatoFace: { ...V6, frames: [0, 1].map((c) => ({
    spine: -0.01, shrug: 4 + c * 2, head: { tilt: -0.04, dy: -1 }, hold6: { kind: "potatoFace", by: "both", d: 0.6, dy: -3 - c * 6, pt: "potato" },
    armL: ARM6L([-16, 42 + c * 6], 0.3, "grip", { tip: 0.5, ha: 0.1 }), armR: ARM6R([16, 42 + c * 6], PI - 0.3, "grip", { tip: 0.5, ha: PI - 0.1 }), legL: G(D + 0.07, D + 0.01, { dir: -1 }), legR: G(D - 0.09, D - 0.03) })) },
  // ---- mom62 at the stove (faces screen-left, spoon in the pot; frame 1 = looks over her shoulder at us, brow up)
  stoveTurn: { ...V6, turn: -0.42, frames: [
    { spine: -0.04, shrug: 3, head: { tilt: -0.04, turn: -0.5 }, look: -0.8, hold6: { kind: "spoon", by: "R", d: 0.5, rot: 2.2, pt: "spoon" }, armL: A(D + 0.5, 0.6, "fist", { side: 1, at: "hip", ha: 0.55, tip: 0.3, elb: [-1, -0.2] }), armR: A(D - 0.2, PI - 0.4, "grip", { side: -1, at: [-52, 34], ha: 2.2, tip: 0.2, elb: [0.4, 1] }), legL: G(D + 0.05, D + 0.01, { dir: -1 }), legR: G(D - 0.09, D - 0.03, { dir: -1 }) },
    { spine: -0.02, shrug: 4, head: { tilt: 0.06, turn: 0.5 }, look: 0.9, hold6: { kind: "spoon", by: "R", d: 0.5, rot: 2.2, pt: "spoon" }, armL: A(D + 0.5, 0.6, "fist", { side: 1, at: "hip", ha: 0.55, tip: 0.3, elb: [-1, -0.2] }), armR: A(D - 0.2, PI - 0.4, "grip", { side: -1, at: [-52, 34], ha: 2.2, tip: 0.2, elb: [0.4, 1] }), legL: G(D + 0.05, D + 0.01, { dir: -1 }), legR: G(D - 0.09, D - 0.03, { dir: -1 }) },
  ] },
  // ---- the colour cube (our own: plain colours). kidX cross-legged on the rug: cubeTwist 0..2 = the top layer turning
  cubeTwist: { ...V6, seat: true, legOrder: ["L", "R"], frames: [0, 0.5, 0.95].map((tw, i) => ({
    spine: 0.04, shrug: 4 + i, head: { tilt: 0.05 + i * 0.03, dy: 1 }, look: 0, hold6: { kind: "cube", by: "both", d: 0.5, dy: -2, w: 58, twist: tw, yaw: 0.1 + i * 0.05, mode: "scrambled", pt: "cube" },
    armL: ARM6L([-30, 42], 0.2, "grip", { tip: 0.4, ha: -0.1 + i * 0.1 }), armR: ARM6R([30, 42], PI - 0.2, "grip", { tip: 0.4, ha: PI + 0.1 - i * 0.1 }), ...CROSS6 })) },
  // peeling a sticker off with a thumbnail (the cube in the screen-left hand), sly; frame 1 = the sticker is up
  cubePeel: { ...V6, seat: true, legOrder: ["L", "R"], frames: [0, 1].map((c) => ({
    spine: 0.04, shrug: 3, head: { tilt: 0.08, turn: 0.12, dy: 1 }, look: 0.3, hold6: { kind: "cube", by: "L", d: 0.6, dx: 8, dy: -10, w: 62, yaw: 0.3, mode: "scrambled", peel: c + 1, pt: "cube" },
    armL: ARM6L([-6, 40], 0.1, "grip", { tip: 0.4, ha: -0.4 }), armR: A(D - 0.3, PI + 0.5, "point", { side: -1, at: [30, 44 + c * 3], ha: PI + 0.1 - c * 0.2, tip: 0.5, elb: [1, 0.5] }), ...CROSS6 })) },
  // the "solved" cube held up beside the face, the other fist on the hip: smug
  cubeShow: { ...V6, frames: [
    { spine: -0.03, shrug: 4, head: { tilt: -0.08, turn: 0.1 }, look: 0.3, hold6: { kind: "cube", by: "R", d: 0.6, dy: -6, w: 62, yaw: 0.2, mode: "solved", pt: "cube" }, armL: A(D + 0.5, 0.6, "fist", { side: 1, at: "hip", ha: 0.55, tip: 0.3, elb: [-1, -0.2] }), armR: ARM6R([70, 96], -1.3, "grip", { tip: 0.3, ha: -1.5, elb: [1, 0.8] }), legL: G(D + 0.07, D + 0.01, { dir: -1 }), legR: G(D - 0.09, D - 0.03) },
  ] },
  // seated on the sofa (chair contract: pts.seat) squinting at a scrambled cube held in front of the face; frame 1 = turning it
  cubeTry: { ...V6, sit: true, frames: [0, 1].map((c) => ({
    spine: 0.02, shrug: 4, head: { tilt: 0.06 - c * 0.08, dy: 0 }, look: 0, hold6: { kind: "cube", by: "both", d: 0.5, dy: -4, w: 54, yaw: 0.2 + c * 0.5, twist: c * 0.35, mode: "scrambled", pt: "cube" },
    armL: ARM6L([-22, 38], 0.1, "grip", { tip: 0.4, ha: -0.1 }), armR: ARM6R([22, 38], PI - 0.1, "grip", { tip: 0.4, ha: PI + 0.1 }), ...SIT4 })) },
  // the dad gives up: a shrug, the cube handed back to screen-right (frame 1 = hand open, the cube let go; no cube drawn)
  giveUp: { ...V6, sit: true, frames: [0, 1].map((c) => ({
    spine: -0.04, shrug: 9, head: { tilt: -0.1, dy: 0 }, look: 0.6, ...(c ? {} : { hold6: { kind: "cube", by: "R", d: 0.7, w: 54, yaw: 0.3, mode: "scrambled", pt: "cube" } }),
    armL: A(D + 0.5, PI - 0.1, "open", { side: -1, at: [-58, 30], ha: PI + 0.2, tip: 0.5, elb: [-1, 0.5] }), armR: A(D - 0.4, 0.1, c ? "open" : "grip", { side: 1, at: [66, 40], ha: 0.1, tip: 0.5, elb: [1, 0.6] }), ...SIT4 })) },
});
for (const p of ["tvSit", "openBox", "holdPart", "grabPotato", "holdPotatoFace", "stoveTurn", "cubeTwist", "cubePeel", "cubeShow", "cubeTry", "giveUp"]) { EXTRA_POSES.push(p); POSE_FRAMES[p] = POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1; }
Object.assign(POSE_FOOTPRINT, { tvSit: 0.66, openBox: 0.5, holdPart: 0.5, grabPotato: 0.38, holdPotatoFace: 0.38, stoveTurn: 0.36, cubeTwist: 0.66, cubePeel: 0.66, cubeShow: 0.38, cubeTry: 0.42, giveUp: 0.42 });

// ---------------------------------------------------------------- poses, part 2 (kidMill toy, kidZ board, dad15 sofa)
// unboxToy: kneeling, the furry toy held at the chest facing us. frames: 0 eyes open / beak shut, 1 beak open, 2 eyes shut, 3 beak open + eyes shut.
// bedScared: seat-height figure, the blanket pulled to the nose (props6 "top" layer), fists on its edge; pair with terrified / asleep.
// flipToy: sitting up in bed (blanket over the lap), the toy upside down (its BACK to us) in the screen-left hand, a screwdriver in the other.
// hoverRide: stands on a hoverboard (drawn under the feet), selfie phone up-right. holdBoard: the board held in front. doorSad: standing slumped.
Object.assign(POSE_DEF, {
  unboxToy: { ...V6, frames: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([bk, ey], i) => ({
    spine: -0.01, shrug: 5, head: { tilt: (i % 2 ? 0.05 : -0.03), dy: -1 }, hold6: { kind: "toy", by: "both", d: 0.5, dy: -2, w: 84, beak: bk, eyes: ey, pt: "toy" },
    armL: ARM6L([-34, 52], 0.5, "grip", { tip: 0.4, ha: 0.3 }), armR: ARM6R([34, 52], PI - 0.5, "grip", { tip: 0.4, ha: PI - 0.3 }), ...KNEEL6 })) },
  bedScared: { ...V6, seat: true, legOrder: ["L", "R"], blanket6: "nose", spine: 0, shrug: 6, head: { tilt: 0.02, dy: 6 }, look: 0,
    armL: ARM6L([-30, 60], 0.5, "grip", { tip: 0.4 }), armR: ARM6R([30, 60], PI - 0.5, "grip", { tip: 0.4 }), ...CROSS6 },
  flipToy: { ...V6, seat: true, legOrder: ["L", "R"], blanket6: "lap", eyesDown: true, spine: 0.03, shrug: 3, head: { tilt: 0.1, dy: 2 }, look: 0.2,
    hold6: [{ kind: "toyBack", by: "L", d: 0.3, dy: 6, dx: -22, w: 82, pt: "toy" }, { kind: "screwdriver", by: "R", d: 0.3, rot: 3.35, pt: "screwdriver" }],
    armL: ARM6L([-34, 64], 0.5, "grip", { tip: 0.4, ha: 0.1 }), armR: ARM6R([42, 46], PI - 0.6, "grip", { tip: 0.4, ha: PI + 0.3 }), ...CROSS6 },
  hoverRide: { ...V6, board6: "ride", prop: "selfie", look: 0.5, eyesUp: true, spine: -0.06, shrug: 4, head: { tilt: 0.08, turn: 0.2 },
    armL: A(D + 0.55, 0.9, "relax", { side: 1, at: [-52, 50], ha: 0.3, tip: 0.7, elb: [-1, 0.2] }), armR: A(-0.62, -0.95, "grip", { side: -1, ha: U - 0.35 }),
    legL: G(D + 0.2, D + 0.06, { dir: -1 }), legR: G(D - 0.2, D - 0.06) },
  holdBoard: { ...V6, sit: true, frames: [{ spine: 0.03, shrug: 7, head: { tilt: 0.04, dy: 2 }, hold6: { kind: "board", by: "both", d: 0.4, dy: 0, w: 140, pt: "board" },
    armL: ARM6L([-50, 50], 0.5, "grip", { tip: 0.4 }), armR: ARM6R([50, 50], PI - 0.5, "grip", { tip: 0.4 }), ...SIT4 }] },
  doorSad: { ...V6, spine: 0.08, shrug: -1, head: { tilt: 0.1, dy: 6 }, eyesDown: true,
    armL: A(D + 0.16, D + 0.05, "relax", { side: -1 }), armR: A(D - 0.14, D - 0.04, "relax", { side: 1 }), legL: G(D + 0.05, D + 0.01, { dir: -1 }), legR: G(D - 0.06, D - 0.02) },
  sofaSit: { ...V6, sit: true, frames: [0, 1].map((c) => ({ spine: 0.02, shrug: 4 + c * 2, head: { tilt: c * 0.08, dy: 0 },
    armL: A(D + 0.3, 0.2, "relax", { side: 1, at4: "knee", off: [-6, -4], ha: 0.3, tip: 0.5, elb: [-1, 0.5] }), armR: A(D - 0.3, PI - 0.2, "relax", { side: -1, at4: "knee", off: [6, -4], ha: PI - 0.3, tip: 0.5, elb: [1, 0.5] }), ...SIT4 })) },
  carryBoard: { ...V6, frames: [{ spine: -0.02, shrug: 4, head: { tilt: 0 }, hold6: { kind: "board", by: "both", d: 0.4, dy: 6, w: 150, pt: "board" },
    armL: ARM6L([-52, 36], 0.5, "grip", { tip: 0.4 }), armR: ARM6R([52, 36], PI - 0.5, "grip", { tip: 0.4 }), legL: G(D + 0.07, D + 0.01, { dir: -1 }), legR: G(D - 0.09, D - 0.03) }] },
});
for (const p of ["unboxToy", "bedScared", "flipToy", "hoverRide", "holdBoard", "doorSad", "sofaSit", "carryBoard"]) { EXTRA_POSES.push(p); POSE_FRAMES[p] = POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1; }
Object.assign(POSE_FOOTPRINT, { unboxToy: 0.5, bedScared: 0.66, flipToy: 0.66, hoverRide: 0.5, holdBoard: 0.38, doorSad: 0.34, sofaSit: 0.42, carryBoard: 0.38 });
// video 06 v2 (agent C): the same hands as unboxToy / flipToy but nothing drawn in them (the 3D toy, screwdriver and batteries are placed at
// the anchors pts.toy / pts.screwdriver by the shot). holdChest: kneeling, both hands at the chest; holdBackEmpty: sits up in bed, blanket on the lap.
{
  const noDraw6 = (h) => [].concat(h).map((x) => ({ ...x, kind: "anchor" }));
  Object.assign(POSE_DEF, {
    holdChest: { ...POSE_DEF.unboxToy, frames: [{ ...POSE_DEF.unboxToy.frames[0], hold6: noDraw6(POSE_DEF.unboxToy.frames[0].hold6) }] },
    holdBackEmpty: { ...POSE_DEF.flipToy, hold6: noDraw6(POSE_DEF.flipToy.hold6) },
  });
  for (const p of ["holdChest", "holdBackEmpty"]) { EXTRA_POSES.push(p); POSE_FRAMES[p] = POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1; }
  Object.assign(POSE_FOOTPRINT, { holdChest: 0.5, holdBackEmpty: 0.66 });
}

// ==== VIDEO06 END
// ==== VIDEO07 BEGIN
// ================================================================ video 07 additions ("How did every generation fake being sick?")
// New: expressions fakeCough sneaky knowing ouch alarmed fakeSick meh concentrate aiSmile; pajama outfits pj62 pj86 pj01 pj17,
// coat62 (1962 winter coat + cap), mom2026, secretary2026; people mom26 (Alpha's mom) and secretary26 (school office); poses
// (flag v7, rig7 + props7): bedCough(Ticks), bedThermo(Empty), coatLunch, readThermo, checkBreath, pointOut, standBowl, writeNote,
// proudLean, bedDryer, bedDryerHide, bedWeak, doorThermo, feelForehead, bedScroll, bedShrug, doorNo, callTalk, deskMonitor,
// deskClick. Held things drawn in the card (brush, our own designs, no brands): glass + digital thermometers, lunchbox, cereal
// box + bowl + spoon, hair dryer, smartphone (back), mouse, mug. Sheets: characters/sheet07x.mjs.
// Nothing here runs for the older people / outfits / poses / expressions (hash-checked).
const V7 = { v3: true, v4: true, v6: true, v7: true };
const BED7 = { ...V7, seat: true, legOrder: ["L", "R"], blanket6: "lap", ...CROSS6 };

// ---------------------------------------------------------------- expressions
Object.assign(EXPR, {
  fakeCough: { eyes: "squeeze", brow: [[4, 4], [4, 4]], arch: 1.2, mouth: "pursed", puff: true },       // eyes squeezed shut, cheeks puffed (the fist covers the mouth)
  sneaky: { eyes: "flat5", brow: [[-1.5, -1.6], [8, 1]], arch: 2.2, mouth: "smirk" },                   // side-eye peek (pass look -1 / 1), half smile
  knowing: { eyes: "flat5", brow: [[3.2, 0.4], [-4.2, -1.4]], archs: [4.6, 0.2], mouth: "smirk" },     // "I know your tricks": one brow up, a dry half smile
  ouch: { eyes: "squeeze", brow: [[9, 3.4], [9, 3.4]], arch: 2.4, mouth: "grimaceWide" },              // flinch: eyes squeezed, teeth bared (hot!)
  alarmed: { eyes: "shock", brow: [[13, 4.6], [12, 4.2]], arch: 1.8, mouth: "grimaceWide", sweat: true },
  fakeSick: { eyes: "tired5", brow: [[8, 5.2], [8, 5]], arch: 0.6, mouth: "wobble5" },                  // weak: heavy lids, worried brows, a trembling lip
  meh: { eyes: "half", brow: [[7, 3], [7, 2.6]], arch: 1, mouth: "squig6" },                            // "okay..." (shrug face)
  concentrate: { eyes: "down", brow: [[-1, -2.4], [1.5, -1.4]], arch: 1.2, mouth: "tongue5" },         // tongue out at a corner, eyes down
  squintHot: { eyes: "squint6", brow: [[-1, -2.6], [4.5, 1.6]], arch: 1, mouth: "squig6", rosy: true },  // squinting into the hot air, red cheeks
  aiSmile: { eyes: "aiEye7", brow: [[7, 0.6], [7, 0.6]], arch: 3, mouth: "aiSmile7", fx7: "ai" },     // the "too smooth" AI copy: fixed, even smile, glassy eyes, glitch ticks
});
EXTRA_EXPRS.push("fakeCough", "sneaky", "knowing", "ouch", "alarmed", "fakeSick", "meh", "concentrate", "squintHot", "aiSmile");
/** video 07 eyes: aiEye7 = round, glassy, perfectly level, a ring iris (no lid) */
function eyes7(g, X, e, kind, ss, rx, ry) {
  const ey = e.y - 1, erx = 5.4 * e.k, ery = 5.8 * e.k;
  const Pe = blob(e.x, ey, erx, ery, { seed: ss, wob: 0.02, n: 40 });
  fill(g, Pe, PAPER); ink(g, Pe, { w: LW * 0.4, seed: ss + 1, pieces: 1, k: 0.4 });
  dab(g, e.x + X.look * 1.2, ey + 0.4, 3.4 * e.k, 3.4 * e.k, "#3f7fa8", ss + 2, 0, 0.02);
  dab(g, e.x + X.look * 1.2, ey + 0.4, 1.7 * e.k, 1.7 * e.k, INK, ss + 3, 0, 0.02);
  return "skip";
}
function mouth7(g, X, ex, s) {
  const { mx, my, k } = X;
  if (ex.mouth === "aiSmile7") { // a wide, symmetric, closed smile: one smooth curve, two dimples
    brush(g, [[mx - k * 0.8, my - 2.4], [mx - k * 0.4, my + 2.6], [mx, my + 3.8], [mx + k * 0.4, my + 2.6], [mx + k * 0.8, my - 2.4]], 2.8, s, [0.25, 0.25]);
    if (DET) for (const sd of [-1, 1]) brush(g, [[mx + sd * k * 0.92, my - 4.6], [mx + sd * k * 0.86, my - 0.6]], 1.4, s + 2 + sd, [0.3, 0.3]);
  } else if (ex.mouth === "talk7a") openMouth(g, X, s, blob(mx, my + k * 0.3, k * 0.36, k * 0.3, { wob: 0.06, seed: s + 1, nTop: 2, nBot: 2, n: 36 }), { tongue: [0.7, 0.2, 0.1] });
  else if (ex.mouth === "talk7b") openMouth(g, X, s, blob(mx, my + k * 0.2, k * 0.48, k * 0.16, { wob: 0.06, seed: s + 1, nTop: 2.4, nBot: 2, n: 36 }), {});
}
function fx7(g, X, ex, P, s) {
  const { H } = X;
  if (ex.fx7 === "ai" && DET) { // a few cyan / magenta "glitch" ticks off the side of the head
    for (const [i, [v, c]] of [[-0.5, "#3fd0e0"], [-0.1, "#e04ab0"], [0.35, "#3fd0e0"]].entries()) {
      const y = H.y + v * H.b, x0 = H.x + H.a * (1.02 + i * 0.03);
      brush(g, [[x0, y], [x0 + 12 + i * 4, y]], 3, s + i, [0.05, 0.05], { color: c, jit: 0.04 });
      brush(g, [[H.x - H.a * 1.04 - i * 3, y + 7], [H.x - H.a * 1.04 - 12 - i * 5, y + 7]], 3, s + 5 + i, [0.05, 0.05], { color: c === "#3fd0e0" ? "#e04ab0" : "#3fd0e0", jit: 0.04 });
    }
  }
  if (ex.fx7 === "blown" || X.S?.blown7) { // hair blown back by the dryer: three streaming strands off the far side of the head
    for (let i = 0; i < 3; i++) brush(g, [[H.x - H.a * 0.6 - i * 4, H.y - H.b * (0.9 - i * 0.12)], [H.x - H.a * 1.05 - i * 6, H.y - H.b * (0.98 - i * 0.14)], [H.x - H.a * 1.4 - i * 8, H.y - H.b * (0.86 - i * 0.16)]], 2.2, s + 20 + i, [0.1, 0.6], { color: mix(P.hair, INK, 0.45) });
  }
}

// ---------------------------------------------------------------- outfits: era pajamas, 1962 coat, 2026 adults
OUTFIT_DEF.pj62 = { top: "pj", sleeves: "long", lower: "pj", feet: "slipper", hem: 14, col: { top: "#e6eef6", pants: "#e6eef6", pattern: "#3f6aa5", trim: "#3f6aa5", shoe: "#8a6a4a", sole: "#5a4030" } };
OUTFIT_DEF.pj86 = { top: "pj", sleeves: "long", lower: "pj", feet: "slipper", hem: 14, col: { top: "#f4b0cf", pants: "#f4b0cf", pattern: "#fff4fa", trim: "#7fd0c0", shoe: "#f4b0cf", sole: "#c27ea0" } };
OUTFIT_DEF.pj01 = { top: "pj", sleeves: "long", lower: "pj", feet: "slipper", hem: 14, col: { top: "#7fb07f", pants: "#7fb07f", pattern: "#3f7a4a", trim: "#d9b95a", shoe: "#6a8a6a", sole: "#445a44" } };
OUTFIT_DEF.pj17 = { top: "pj", sleeves: "long", lower: "pj", feet: "slipper", hem: 14, col: { top: "#cfcbdc", pants: "#cfcbdc", pattern: "#e9e6f1", trim: "#8a7fb8", shoe: "#8a7fb8", sole: "#5e5486" } };
VARIANTS.pj62 = [{}, { top: "#f6efe0", pants: "#f6efe0", pattern: "#b8493e", trim: "#b8493e" }, { top: "#dfeadf", pants: "#dfeadf", pattern: "#4f7f5a", trim: "#4f7f5a" }];
VARIANTS.pj86 = [{}, { top: "#b9d6f2", pants: "#b9d6f2", pattern: "#fff4fa", trim: "#f08fb4" }, { top: "#d9c3f0", pants: "#d9c3f0", pattern: "#fff4fa", trim: "#7fd0c0" }];
VARIANTS.pj01 = [{}, { top: "#8fb2dd", pants: "#8fb2dd", pattern: "#3f5f95", trim: "#d9b95a" }, { top: "#e0a36a", pants: "#e0a36a", pattern: "#a8642f", trim: "#6a8a6a" }];
VARIANTS.pj17 = [{}, { top: "#b7c9c9", pants: "#b7c9c9", pattern: "#e2eded", trim: "#6a8f8f" }, { top: "#e7c6d4", pants: "#e7c6d4", pattern: "#f6e6ee", trim: "#b8728f" }];
OUTFIT_DEF.coat62 = { top: "coat62", sleeves: "long", lower: "trousers", feet: "boot", hat: "beanie", hem: 20, bulk: 7,
  col: { top: "#a64b3a", gold: "#d8b45a", scarf: "#e3c26a", pants: "#4a4f5e", hat: "#3d4a66", pom: "#3d4a66", shoe: "#4a3526", sole: "#241810" } };
VARIANTS.coat62 = [{}, { top: "#3f6a8a", scarf: "#d9534f", hat: "#a64b3a", pom: "#a64b3a" }, { top: "#5f7a4a", scarf: "#e3c26a", hat: "#3a3a44", pom: "#3a3a44" }];
OUTFIT_DEF.mom2026 = { top: "cardigan", sleeves: "long", lower: "joggers", feet: "sneaker", hem: 14, bulk: 3,
  col: { top: "#e9dcc6", shirt: "#4f6a7a", pants: "#3a3d46", shoe: "#f4f0e6", sole: "#e0d9c8" } };
VARIANTS.mom2026 = [{}, { top: "#9fb7c9", shirt: "#f4efe6", pants: "#5a5e6a" }, { top: "#c98a7a", shirt: "#f4efe6", pants: "#2f3440" }];
OUTFIT_DEF.secretary2026 = { top: "cardigan", sleeves: "long", lower: "trousers", feet: "loafer", hem: 14, bulk: 3, lanyard: true,
  col: { top: "#b8728f", shirt: "#f4efe6", pants: "#4a4e58", shoe: "#3a2a22", sole: "#151010", lanyard: "#3f6aa5", badge: "#f4efe6" } };
VARIANTS.secretary2026 = [{}, { top: "#6f8a9a", shirt: "#f2e6c8" }, { top: "#8a7a5a", shirt: "#f4efe6" }];
OUTFITS.push("pj62", "pj86", "pj01", "pj17", "coat62", "mom2026", "secretary2026");
for (const o of ["pj62", "pj86", "pj01", "pj17", "coat62", "mom2026", "secretary2026"]) OUTFIT_VARIANTS[o] = VARIANTS[o].length;
ARM_B3.coat62 = 5;
Object.assign(TOP3, {
  coat62(g, { J, s, B, toW, c, fu }) { // a wool car coat: centre seam, two columns of big buttons, a turned-down collar and a wrapped scarf
    const { SP, nw, ww, hem } = B, k = J.k;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => {
      brush(g, toW([[fu, SP - 8], [fu + 1, -hem]]), 2, s + 1, [0.05, 0.1], { color: mix(c.top, INK, 0.5) });
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const p = toW([[fu + sd * 8 * k, SP - 26 - i * 17 * k]])[0]; dab(g, p[0], p[1], 3.3, 3.3, c.gold, s + 3 + i + sd); dab(g, p[0], p[1], 1, 1, INK, s + 20 + i + sd); }
      brush(g, toW([[-ww * 1.8, -hem + 8], [ww * 1.8, -hem + 8]]), 1.6, s + 30, [0.02, 0.02], { color: mix(c.top, INK, 0.4), jit: 0.05 });
    }, { always: true });
    for (const sd of [-1, 1]) { const C = shp(toW([[fu + sd * (nw - 2), SP + 5], [fu + sd * (nw + 13), SP - 9], [fu + sd * 3, SP - 20]]), s + 6 + sd, 0.3, true); fill(g, C, mix(c.top, INK, 0.12)); ink(g, C, { w: 1.7, seed: s + 8 + sd, pieces: 1, k: 0.3 }); }
    const sc = shp(toW([[fu - nw - 6, SP + 10], [fu + nw + 6, SP + 10], [fu + nw + 8, SP - 2], [fu, SP - 7], [fu - nw - 8, SP - 2]]), s + 12, 0.5);
    garment(g, sc, c.scarf, s + 12, { w: LW * 0.7, s: 3 });
    if (DET) for (let i = 0; i < 3; i++) brush(g, toW([[fu - nw + i * nw * 0.9, SP + 8], [fu - nw + i * nw * 0.9 + 3, SP - 3]]), 1.6, s + 14 + i, [0.1, 0.1], { color: mix(c.scarf, INK, 0.35) });
    return T;
  },
});

// ---------------------------------------------------------------- people
// mom26: Alpha's mom (~36, low messy bun, small hoops); secretary26: the school office lady (~55, grey-blonde set hair,
// glasses on a chain, cardigan + lanyard)
addPerson6("mom26", { sex: "f", age: 36, skin: "#f0c3a0", hair: "#5a3a26", kh: 0.97, sw: 35, ww: 23, hw: 30, belly: 0, head: { a: 40, b: 49, nTop: 2.05, nBot: 2.15 }, hairStyle: "bun", nose: "button", bw: 3.6, earrings: true });
addPerson6("secretary26", { sex: "f", age: 55, skin: "#f2c9ae", hair: "#cdb894", kh: 0.95, sw: 36, ww: 28, hw: 33, belly: 4, head: { a: 41, b: 49, nTop: 2.05, nBot: 1.95, egg: 0.03 }, hairStyle: "perm", glasses: "square", chain5: true, nose: "hook", bw: 3.6, wrinkles: 1, lips: "#b0505a", earrings: true });

// ---------------------------------------------------------------- props (all our own designs, no brands)
const GLASS7 = "#eaf4f8", MERC7 = "#8d96a3", PHONE7 = "#2a2b33", CASE7 = "#9a8fd0";
/** a glass clinical thermometer: bulb end at t = 0, drawn along rot (bulb -> top), centre C, length len; reading 0..1 = how far the silver line climbed */
function thermo7(g, C, len, rot, s, o = {}) {
  const u = dirv(rot), n = [-u[1], u[0]], P = (t, v) => [C[0] + u[0] * (t - len / 2) + n[0] * v, C[1] + u[1] * (t - len / 2) + n[1] * v], hw = o.w ?? 5.4, rd = o.reading ?? 0.55;
  const body = shp([P(8, -hw), P(len * 0.5, -hw - 0.5), P(len - 6, -hw), P(len + 1, -hw * 0.45), P(len + 1, hw * 0.45), P(len - 6, hw), P(len * 0.5, hw + 0.5), P(8, hw)], s, 0.2, true);
  fill(g, body, GLASS7);
  const bulb = blob(...P(5, 0), hw * 1.35, hw * 1.25, { seed: s + 1, wob: 0.04, n: 28, rot });
  fill(g, bulb, GLASS7); ink(g, bulb, { w: 1.5, seed: s + 2, pieces: 1, k: 0.3 });
  dab(g, ...P(5, 0), hw * 0.8, hw * 0.8, MERC7, s + 3);
  const col = shp([P(6, -1.5), P(10 + (len - 22) * rd, -1.4), P(10 + (len - 22) * rd, 1.4), P(6, 1.5)], s + 4, 0.1, true);
  fill(g, col, MERC7); ink(g, col, { w: 0.9, seed: s + 5, pieces: 1, k: 0.2 });
  for (let i = 0; i <= 14; i++) { const t = 16 + (i * (len - 30)) / 14; brush(g, [P(t, -hw + 0.6), P(t, -hw + (i % 5 === 0 ? 4.6 : 2.4))], 1, s + 8 + i, [0.1, 0.1]); }
  ink(g, body, { w: 1.5, seed: s + 6, pieces: 1, k: 0.3 });
}
/** a 2001 digital thermometer: white plastic stick, a small grey display, a silver tip; tip end at t = 0 along rot */
function thermoDigital7(g, C, len, rot, s) {
  const u = dirv(rot), n = [-u[1], u[0]], P = (t, v) => [C[0] + u[0] * (t - len / 2) + n[0] * v, C[1] + u[1] * (t - len / 2) + n[1] * v];
  const body = shp([P(10, -3.2), P(len * 0.45, -5.5), P(len - 4, -7), P(len + 1, -4), P(len + 1, 4), P(len - 4, 7), P(len * 0.45, 5.5), P(10, 3.2)], s, 0.25, true);
  fill(g, body, "#f4f3ee"); shade(g, body, { color: "#f4f3ee", s: 2 });
  const tip = shp([P(0, -1.8), P(11, -2.6), P(11, 2.6), P(0, 1.8)], s + 1, 0.15, true);
  fill(g, tip, "#c3c8d0"); ink(g, tip, { w: 1.2, seed: s + 2, pieces: 1, k: 0.3 });
  const scr = shp([P(len * 0.52, -3.4), P(len * 0.8, -4.2), P(len * 0.8, 4.2), P(len * 0.52, 3.4)], s + 3, 0.15, true);
  fill(g, scr, "#b9c4b0"); ink(g, scr, { w: 1.1, seed: s + 4, pieces: 1, k: 0.3 });
  dab(g, ...P(len * 0.9, 0), 2.6, 2.6, "#7fb0d9", s + 5);
  ink(g, body, { w: 1.6, seed: s + 6, pieces: 1, k: 0.3 });
}
/** the cough burst: three short ticks fanned out from C along a0 */
function coughTicks7(g, C, a0, s) {
  for (const [i, da] of [-0.62, 0, 0.62].entries()) { const u = dirv(a0 + da); brush(g, [add(C, u, 14), add(C, u, 27 - (i === 1 ? 0 : 4))], 2.4, s + i, [0.1, 0.7]); }
}
/** a plain metal lunchbox hanging from a grip at C (handle on top, latch, a dented corner) */
function lunchbox7(g, C, s, o = {}) {
  const w = o.w ?? 50, h = o.h ?? 35, col = o.color || "#7f9fbd", x0 = C[0] - w / 2, y0 = C[1] + 12;
  brush(g, [[C[0] - 17, y0 + 1], [C[0] - 13, C[1] - 1], [C[0] + 13, C[1] - 1], [C[0] + 17, y0 + 1]], 4.6, s, [0.1, 0.1]);
  brush(g, [[C[0] - 17, y0 + 1], [C[0] - 13, C[1] - 1], [C[0] + 13, C[1] - 1], [C[0] + 17, y0 + 1]], 2.2, s + 1, [0.1, 0.1], { color: "#b9bec6" });
  const B = shp([[x0, y0], [x0 + w, y0 + 1], [x0 + w + 2, y0 + h], [x0 - 1, y0 + h + 1]], s + 2, 0.45);
  fill(g, B, col); shade(g, B, { color: col, s: 3 });
  clipTo(g, B, () => { brush(g, [[x0 - 2, y0 + h * 0.5], [x0 + w + 3, y0 + h * 0.5 + 1]], 5, s + 3, [0.02, 0.02], { color: "#d9534f", jit: 0.05 }); });
  brush(g, [[x0 + 3, y0 + 9], [x0 + w - 3, y0 + 9]], 1.2, s + 4, [0.1, 0.1], { color: mix(col, INK, 0.4) });
  const L = shp([[C[0] - 5, y0 + 2], [C[0] + 5, y0 + 2], [C[0] + 5, y0 + 12], [C[0] - 5, y0 + 12]], s + 5, 0.2, true); fill(g, L, "#d8b45a"); ink(g, L, { w: 1.3, seed: s + 6, pieces: 1, k: 0.3 });
  for (const sd of [-1, 1]) dab(g, C[0] + sd * (w / 2 - 6), y0 + h - 7, 1.6, 1.6, mix(col, INK, 0.5), s + 7 + sd);
  brush(g, [[x0 + w - 12, y0 + h - 3], [x0 + w - 6, y0 + h - 10]], 1.3, s + 9, [0.2, 0.2], { color: mix(col, INK, 0.5) }); // the dent
  ink(g, B, { w: LW * 0.6, seed: s + 10, pieces: 1, k: 0.4 });
}
/** a cereal bowl seen a little from above: centre C of the rim, width w; milk and floating O's (o.full = 0 empty .. 1) */
function bowl7(g, C, w, s, o = {}) {
  const rx = w / 2, ry = w * 0.17, col = o.color || "#eef1f4", band = o.band || "#4f7fb0", [cx, cy] = C;
  const body = shp([[cx - rx, cy], [cx - rx * 0.96, cy + ry * 1.5], [cx - rx * 0.62, cy + ry * 2.55], [cx - rx * 0.3, cy + ry * 2.9], [cx + rx * 0.3, cy + ry * 2.9], [cx + rx * 0.62, cy + ry * 2.55], [cx + rx * 0.96, cy + ry * 1.5], [cx + rx, cy]], s, 0.5);
  fill(g, body, col); shade(g, body, { color: col, s: 3 });
  clipTo(g, body, () => { brush(g, [[cx - rx, cy + ry * 1.2], [cx, cy + ry * 1.7], [cx + rx, cy + ry * 1.2]], 6, s + 1, [0.02, 0.02], { color: band, jit: 0.04 }); });
  ink(g, body, { w: LW * 0.7, seed: s + 2, pieces: 1, k: 0.4 });
  const rim = blob(cx, cy, rx, ry, { seed: s + 3, wob: 0.03, n: 48 });
  fill(g, rim, col); ink(g, rim, { w: LW * 0.6, seed: s + 4, pieces: 1, k: 0.4 });
  const milk = blob(cx, cy + 1.5, rx * 0.9, ry * 0.78, { seed: s + 5, wob: 0.03, n: 44 });
  fill(g, milk, o.dry ? "#e9d9b6" : "#f7f3e3"); ink(g, milk, { w: 1.3, seed: s + 6, pieces: 1, k: 0.3 });
  const r = rng(s + 9);
  for (let i = 0; i < (o.os ?? 16); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.82, x = cx + Math.cos(a) * rx * 0.9 * d, y = cy + 1.5 + Math.sin(a) * ry * 0.74 * d;
    dab(g, x, y, 6.2 * (w / 150), 3.6 * (w / 150), "#e2ad4a", s + 20 + i); dab(g, x, y, 2.2 * (w / 150), 1.3 * (w / 150), o.dry ? "#e9d9b6" : "#f7f3e3", s + 40 + i);
  }
}
/** our cereal box ("O's": a big ring O on the front, a wavy band), tipped by rot; the open top at -h/2; falling O's when pouring */
function cerealBox7(g, C, rot, s, o = {}) {
  const w = o.w ?? 50, h = o.h ?? 70, col = o.color || "#e8b23a";
  g.save(); g.translate(C[0], C[1]); g.rotate(rot);
  const B = shp([[-w / 2, -h / 2], [w / 2, -h / 2 - 1], [w / 2 + 1, h / 2], [-w / 2 - 1, h / 2 + 1]], s, 0.4, true);
  fill(g, B, col); shade(g, B, { color: col, s: 3 });
  clipTo(g, B, () => {
    brush(g, [[-w / 2 - 2, h * 0.28], [0, h * 0.22], [w / 2 + 2, h * 0.3]], 9, s + 1, [0.02, 0.02], { color: "#3f6aa5", jit: 0.05 });
    const Ring = blob(0, -h * 0.08, w * 0.28, w * 0.28, { seed: s + 2, wob: 0.05, n: 36 });
    fill(g, Ring, "#d9534f"); ink(g, Ring, { w: 1.6, seed: s + 3, pieces: 1, k: 0.4 });
    const Hole = blob(0, -h * 0.08, w * 0.12, w * 0.12, { seed: s + 4, wob: 0.05, n: 28 });
    fill(g, Hole, col); ink(g, Hole, { w: 1.4, seed: s + 5, pieces: 1, k: 0.4 });
  });
  ink(g, B, { w: LW * 0.6, seed: s + 6, pieces: 1, k: 0.4 });
  brush(g, [[-w / 2, -h / 2 + 6], [w / 2, -h / 2 + 5]], 1.3, s + 7, [0.1, 0.1], { color: mix(col, INK, 0.5) });
  g.restore();
  if (o.pour) { // O's falling from the open top toward o.pour (a point)
    const u = dirv(rot - D), top = add(C, u, h / 2), r = rng(s + 30);
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, x = lerp(top[0], o.pour[0], t) + (r() - 0.5) * 8, y = lerp(top[1], o.pour[1], t); dab(g, x, y, 4.4, 2.8, "#e2ad4a", s + 40 + i); dab(g, x, y, 1.5, 1, "#f7f3e3", s + 50 + i); }
  }
}
function spoon7(g, T, a, s, len = 46) { // a steel spoon: its bowl at T, the handle running along a
  const u = dirv(a);
  brush(g, [add(T, u, 8), add(T, u, len)], 3.2, s, [0.2, 0.05], { color: mix("#b9bec6", INK, 0.45) });
  brush(g, [add(T, u, 8), add(T, u, len)], 1.7, s + 1, [0.2, 0.05], { color: "#d6dae0" });
  const Bw = blob(T[0], T[1], 9.5, 6.4, { seed: s + 2, wob: 0.04, rot: a, n: 28 }); fill(g, Bw, "#d6dae0"); ink(g, Bw, { w: 1.7, seed: s + 3, pieces: 1, k: 0.4 });
}
/** a smartphone seen from its BACK (screen toward the user): a slab in a case, a camera bump, a soft glow at the edges */
function phoneBack7(g, C, rot, s, o = {}) {
  const w = o.w ?? 42, h = o.h ?? 78, P = (u, v) => rotPts([[C[0] + u, C[1] + v]], rot, C[0], C[1])[0];
  if (o.glow !== false) fill(g, shp([P(-w / 2 - 4, -h / 2 - 4), P(w / 2 + 4, -h / 2 - 4), P(w / 2 + 4, h / 2 + 4), P(-w / 2 - 4, h / 2 + 4)], s, 0.8), mix(LIT, "#ffffff", 0.3));
  const ph = shp([P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)], s + 1, 0.4, true);
  fill(g, ph, o.case || CASE7); shade(g, ph, { color: o.case || CASE7, s: 2 }); ink(g, ph, { w: LW * 0.6, seed: s + 2, pieces: 1, k: 0.4 });
  const cam = blob(...P(-w / 2 + 11, -h / 2 + 11), 7, 7, { seed: s + 3, wob: 0.05, n: 24 }); fill(g, cam, PHONE7); ink(g, cam, { w: 1.4, seed: s + 4, pieces: 1, k: 0.4 });
  dab(g, ...P(-w / 2 + 11, -h / 2 + 11), 2.6, 2.6, "#555a66", s + 5);
}
/** a computer mouse, centre C */
function mouse7(g, C, rot, s, col = "#3a3d46") {
  const M = blob(C[0], C[1], 12, 17, { seed: s, wob: 0.04, rot, n: 32, nTop: 2.2, nBot: 1.8 });
  fill(g, M, col); shade(g, M, { color: col, s: 2 }); ink(g, M, { w: 1.7, seed: s + 1, pieces: 1, k: 0.4 });
  const u = dirv(rot - Math.PI / 2); brush(g, [add(C, u, -2), add(C, u, 14)], 1.2, s + 2, [0.1, 0.1], { color: mix(col, PAPER, 0.4) });
}
/** a ceramic mug from the front: centre C, handle on side hs */
function mug7(g, C, s, o = {}) {
  const col = o.color || "#d9654c", hs = o.hs ?? 1, [x, y] = C;
  const hdl = [[x + hs * 10, y - 7], [x + hs * 18, y - 7], [x + hs * 20, y], [x + hs * 17, y + 6], [x + hs * 10, y + 6]];
  brush(g, hdl, 7, s, [0.05, 0.05]); brush(g, hdl, 3.2, s + 1, [0.05, 0.05], { color: col, jit: 0.05 });
  const body = shp([[x - 11, y - 12], [x + 11, y - 12.5], [x + 10.2, y + 12.4], [x - 10.4, y + 12.8]], s + 2, 0.35, true);
  fill(g, body, col); shade(g, body, { color: col, s: 3 }); ink(g, body, { w: LW * 0.55, seed: s + 3, pieces: 1 });
  const rim = blob(x, y - 12.2, 10.4, 2.5, { wob: 0.05, seed: s + 4, n: 40 }); fill(g, rim, "#5a3720"); ink(g, rim, { w: 1.4, seed: s + 5, pieces: 1, k: 0.4 });
}
/** our 2001 hair dryer (a chunky pistol shape, own design): the nozzle at N pointing along a, the handle down from the body.
 *  o.on = air lines out of the nozzle; o.len = barrel length */
function dryer7(g, N, a, s, o = {}) {
  const len = o.len ?? 62, col = o.color || "#8a6fc0", u = dirv(a), n = [-u[1], u[0]], up = n[1] < 0 ? n : [-n[0], -n[1]];
  const P = (t, v) => [N[0] - u[0] * t + up[0] * v, N[1] - u[1] * t + up[1] * v]; // t back from the nozzle, v "up"
  // handle (down from the body, angled back), a switch, the cord
  const Hd = shp([P(len * 0.55, -8), P(len * 0.78, -8), P(len * 0.9, -46), P(len * 0.68, -48)], s, 0.35);
  fill(g, Hd, col); shade(g, Hd, { color: col, s: 2.5 }); ink(g, Hd, { w: LW * 0.55, seed: s + 1, pieces: 1, k: 0.4 });
  const Sw = shp([P(len * 0.6, -16), P(len * 0.66, -16), P(len * 0.68, -24), P(len * 0.62, -24)], s + 2, 0.1, true); fill(g, Sw, "#f2cf3a"); ink(g, Sw, { w: 1.1, seed: s + 3, pieces: 1, k: 0.3 });
  if (o.cord !== false) brush(g, [P(len * 0.8, -47), P(len * 0.86, -62), P(len * 0.74, -78), P(len * 0.84, -96)], 2.4, s + 4, [0.05, 0.3], { color: "#3a3a44" });
  // barrel
  const Bd = shp([P(6, -8), P(len * 0.85, -12), P(len, -13), P(len + 2, 0), P(len, 13), P(len * 0.85, 12), P(6, 8)], s + 5, 0.3);
  fill(g, Bd, col); shade(g, Bd, { color: col, s: 3 }); ink(g, Bd, { w: LW * 0.62, seed: s + 6, pieces: 1, k: 0.4 });
  // back vent (a round grille) and the nozzle concentrator
  const V = blob(...P(len - 1, 0), 7, 12.5, { seed: s + 7, wob: 0.04, n: 30, rot: a }); fill(g, V, mix(col, INK, 0.35)); ink(g, V, { w: 1.5, seed: s + 8, pieces: 1, k: 0.3 });
  if (DET) for (let i = -1; i <= 1; i++) brush(g, [P(len - 1 - 3, i * 6 - 3), P(len - 1 + 3, i * 6 + 3)], 1.1, s + 9 + i, [0.1, 0.1], { color: "#d9d6e8" });
  const Nz = shp([P(-2, -6), P(9, -9), P(9, 9), P(-2, 6)], s + 12, 0.2, true); fill(g, Nz, "#3a3a44"); ink(g, Nz, { w: 1.5, seed: s + 13, pieces: 1, k: 0.3 });
  if (o.on) for (const [i, v] of [-6, 0, 6].entries()) brush(g, [add(add(N, u, 10), up, v), add(add(N, u, 26 + (i % 2) * 6), up, v * 1.6)], 2, s + 20 + i + (o.on === 2 ? 7 : 0), [0.6, 0.1], { color: "#ffffff" });
}

// ---------------------------------------------------------------- rig7: holds and anchors
// hold7 = [{ kind, by: "L" | "R" | "both", d, dx, dy, rot, len, pt, torso: [u, v] (position from the pelvis instead of a hand) ... }]
// kinds drawn: thermo, thermoDigital, ticks, lunchbox, bowl, cereal, spoon, phone, mouse, mug, dryer; "anchor" = point only
function rig7(P, S, J) {
  const k = J.k, pts = J.pts || (J.pts = {}), p7 = (J.p7 = { holds: [] }), hs = 12.5 * k * (P.handK ?? 1), w = W(J);
  const L = J.arms[0], R = J.arms[1], ang = (Ar) => Ar.def.ha ?? Ar.def.f, at = (Ar, d) => add(Ar.wr, dirv(ang(Ar)), d * hs);
  for (const h of [].concat(S.hold7 || [])) {
    const dd = h.d ?? 0.6, A0 = h.torso ? w(h.torso[0] * k, h.torso[1] * k) : h.by === "L" ? at(L, dd) : h.by === "R" ? at(R, dd) : lerpP(at(L, dd), at(R, dd), 0.5);
    const C = [A0[0] + (h.dx ?? 0), A0[1] + (h.dy ?? 0)];
    p7.holds.push({ ...h, C }); pts[h.pt || h.kind] = C;
    if (h.len && (h.kind === "thermo" || h.tipPt)) pts[(h.pt || "thermo") + "Tip"] = add(C, dirv(h.rot ?? 0), -h.len / 2); // the bulb end
  }
  if (S.v5 && pts.pencil && !pts.pen) pts.pen = [pts.pencil[0], pts.pencil[1]]; // writeNote: the pencil point under the name the shots use
}
function props7(g, layer, { P, O, S, J, s }) {
  const p7 = J.p7 || { holds: [] };
  if (layer === "top") { for (const [i, h] of p7.holds.entries()) if (h.kind === "ticks") coughTicks7(g, h.C, h.rot ?? -2.4, s + 1500 + i * 40); return; } // over the head
  const L7 = layer === "hand" ? "hand" : layer === "afterHands" ? "afterHands" : layer === "back" ? "back" : null;
  if (!L7) return;
  for (const [i, h] of p7.holds.entries()) {
    if ((h.layer || "hand") !== L7) continue;
    const ss = s + 1500 + i * 40;
    switch (h.kind) {
      case "thermo": thermo7(g, h.C, h.len ?? 100, h.rot ?? -1, ss, { reading: h.reading }); break;
      case "thermoDigital": thermoDigital7(g, h.C, h.len ?? 70, h.rot ?? -1, ss); break;
      case "lunchbox": lunchbox7(g, h.C, ss, { color: O.col.lunch }); break;
      case "bowl": bowl7(g, h.C, h.w ?? 150, ss, { dry: h.dry, os: h.os }); break;
      case "cereal": cerealBox7(g, h.C, h.rot ?? 0, ss, { pour: h.pour ? add(h.C, h.pour) : null, w: h.w, h: h.h }); break;
      case "spoon": spoon7(g, h.C, h.rot ?? -1, ss, h.len); break;
      case "phone": phoneBack7(g, h.C, h.rot ?? 0, ss, { case: O.col.pcase, w: h.w, h: h.h }); break;
      case "mouse": mouse7(g, h.C, h.rot ?? 0, ss); break;
      case "mug": mug7(g, h.C, ss, { color: O.col.mug, hs: h.hs }); break;
      case "dryer": dryer7(g, h.C, h.rot ?? PI, ss, { on: h.on, len: h.len, color: O.col.dryer, cord: h.cord }); break;
    }
  }
}

// ---------------------------------------------------------------- poses (flag v7)
// BED poses (sitting up in bed, blanket over the lap, like flipToy): the sole line (y 500) = the mattress surface, the blanket
//   reaches 26 px under it; extraAnchors(...).pts.seat = the pelvis (seat) height. colors.blanket = the blanket colour.
// bedCough (2 frames = the cough jerk): a fist at the mouth, shoulders up; bedCoughTicks = the same + three cough ticks. Pair with
//   fakeCough (eyes squeezed) / sneaky (a peek at the camera, look -1 / 1).
const COUGH_L = (dy) => A(D + 0.3, U, "fist", { side: 1, at: "mouth", off: [-0.02, 0.2 + dy], ha: U + 0.85, tip: 0.55, hs: 1.5, elb: [-1, 1.3], stretch: true });
const COUGH_R = (dy) => ARM6R([46, 22 - dy], PI - 0.4, "fist", { tip: 0.4, ha: PI - 0.2 });
const TICKS7 = { kind: "ticks", by: "L", d: 0.6, dx: -62, dy: -30, rot: -2.6, pt: "ticks" };
// bedThermo (kidBoomer): the screen-LEFT arm stretched out toward the lamp, the glass thermometer held up in the fist, its bulb end
//   pointing screen-left (pts.thermoTip = the bulb end: put the lamp's bare bulb there; pts.thermo = the grip). Head turned to the
//   door (screen-right). frame 0 silver low, frame 1 silver high. bedThermoEmpty = the same hands, nothing drawn (A's 3D thermometer).
const THERMO_ARM = A(PI + 0.12, PI + 0.3, "grip", { side: 1, at: [-66, 76], ha: PI + 0.12, tip: 0.2, elb: [-1, 0.5], stretch: true });
const thermoFrames = (draw) => [0.3, 0.92].map((rd, i) => ({ spine: 0.03, shrug: 4, head: { tilt: 0.05, dy: 2 + i * 2, turn: 0.22 }, look: i ? 0.6 : 0.9,
  hold7: { kind: draw ? "thermo" : "anchor", by: "L", d: 0.5, dx: -24, dy: -2, rot: -0.16, len: 84, reading: rd, pt: "thermo", tipPt: true },
  armL: THERMO_ARM, armR: ARM6R([40, 22], PI - 0.4, "relax", { tip: 0.4, ha: PI - 0.3 }) }));
// mom62: readThermo = the glass thermometer held up at eye level (screen-right hand), head turned to it; checkBreath = bent
//   toward screen-LEFT (the bed), the screen-left hand flat, palm down, under the kid's nose (pts.hand; frame 1 a bit lower);
//   pointOut = stern, one arm out to screen-right pointing away (pts.point), the other fist on the hip. Mirror for the other side.
const HIP_L = A(D + 0.5, 0.6, "fist", { side: 1, at: "hip", ha: 0.55, tip: 0.3, elb: [-1, 0.2] });
const HIP_R = A(D - 0.5, PI - 0.6, "fist", { side: -1, at: "hip", ha: PI - 0.55, tip: 0.3, elb: [1, 0.2] });
Object.assign(POSE_DEF, {
  bedCough: { ...BED7, armsOver: true, frames: [
    { spine: 0.02, shrug: 9, head: { tilt: 0.05, dy: 3 }, look: 0.1, armL: COUGH_L(0), armR: COUGH_R(0) },
    { spine: 0.07, shrug: 12, head: { tilt: 0.12, dy: 7 }, look: 0.1, armL: COUGH_L(0.1), armR: COUGH_R(2) },
  ] },
  bedCoughTicks: { ...BED7, armsOver: true, frames: [
    { spine: 0.02, shrug: 9, head: { tilt: 0.05, dy: 3 }, look: 0.1, hold7: TICKS7, armL: COUGH_L(0), armR: COUGH_R(0) },
    { spine: 0.07, shrug: 12, head: { tilt: 0.12, dy: 7 }, look: 0.1, hold7: TICKS7, armL: COUGH_L(0.1), armR: COUGH_R(2) },
  ] },
  bedThermo: { ...BED7, frames: thermoFrames(true) },
  bedThermoEmpty: { ...BED7, frames: thermoFrames(false) },
  // coatLunch (kidBoomer 1962, outfit coat62): trudging to school, 2 walk frames to screen-right, a lunchbox in the screen-right hand (pts.lunchbox)
  coatLunch: { ...V7, turn: 0.3, look: 0.35, eyesDown: true, legOrder: ["R", "L"], frames: [0, 2].map((wi, i) => ({ spine: 0.06, shrug: 2, head: { tilt: 0.06, turn: 0.15, dy: 5 + WALK5[wi].bob }, legL: WALK5[wi].legL, legR: WALK5[wi].legR,
    hold7: { kind: "lunchbox", by: "R", d: 0.3, dy: 4, pt: "lunchbox" },
    armL: A(D + 0.2, D + 0.3 - i * 0.2, "relax", { side: 1, ha: D }), armR: A(D - 0.1 - i * 0.15, D + 0.1, "grip", { side: -1, ha: D, tip: 0.2 }) })) },
  readThermo: { ...V7, armsOver: true, frames: [0, 1].map((i) => ({ spine: -0.02, shrug: 3, head: { tilt: 0.06, turn: 0.35, dy: 1 }, look: 0.9,
    hold7: { kind: "thermo", by: "R", d: 0.5, dy: -2, rot: -1.5 + i * 0.12, len: 100, reading: 0.97, pt: "thermo" },
    armR: A(D - 0.3, U, "grip", { side: -1, at: [62, 142 - i * 3], ha: U + 0.1, tip: 0.2, elb: [1, 0.6] }), armL: HIP_L, ...LEGS })) },
  checkBreath: { ...V7, frames: [0, 1].map((i) => ({ spine: -0.16 - i * 0.04, shrug: 3, head: { tilt: -0.22, turn: -0.4, dy: 4 }, look: -0.9,
    hold7: { kind: "anchor", by: "L", d: 0.7, pt: "hand" },
    armL: A(D + 0.2, PI - 0.5, "flat", { side: -1, at: [-86, 84 - i * 12], ha: PI + 0.05, tip: 0.2, elb: [-1, 0.6] }), armR: HIP_R, ...LEGS })) },
  pointOut: { ...V7, frames: [0, 1].map((i) => ({ spine: -0.02, shrug: 4, head: { tilt: -0.04, turn: 0.4 }, look: 0.9,
    hold7: { kind: "anchor", by: "R", d: 1.5, pt: "point" },
    armR: A(D - 0.2, 0, "point", { side: -1, at: [112, 112 + i * 4], ha: 0.02 - i * 0.04, tip: 0.2, elb: [1, 0.3], stretch: true }), armL: HIP_L, ...LEGS })) },
});
// ---- kidX 1986 (latchkey: the house key on its string is part of kidX). standBowl: standing at the counter, frame 0 = pouring from our
//   cereal box (screen-right hand) into the bowl held in the other hand (pts.bowl, pts.box); frame 1 = the bowl held at the chest, a
//   spoon in it. writeNote: seated at the kitchen table (desk contract like writeHand: pts.desk = table top, pts.pen = pencil point),
//   writing with the screen-left hand, the other flat on the paper; 2 frames = the pencil moving. Pair with concentrate.
//   proudLean: seated, leaning back, both hands behind the head (smug).
Object.assign(POSE_DEF, {
  standBowl: { ...V7, frames: [
    { armsOver: true, spine: 0.02, shrug: 4, head: { tilt: 0.12, dy: 3, turn: -0.1 }, look: -0.3, eyesDown: true,
      hold7: [{ kind: "bowl", by: "L", d: 0.6, dx: 18, dy: -4, w: 70, dry: true, os: 7, pt: "bowl" }, { kind: "cereal", by: "R", d: 0.4, dx: -4, dy: -6, rot: -2.1, w: 40, h: 58, pour: [-46, 44], pt: "box" }],
      armL: A(D + 0.3, -0.2, "grip", { side: 1, at: [-30, 28], ha: -0.1, tip: 0.3, elb: [-1, 0.5] }), armR: A(D - 0.4, -0.5, "grip", { side: -1, at: [74, 70], ha: PI + 0.6, tip: 0.3, elb: [1, 0.8] }), ...LEGS },
    { spine: 0.0, shrug: 3, head: { tilt: 0.04, dy: 1 }, look: 0,
      hold7: [{ kind: "bowl", by: "both", d: 0.5, dy: -8, w: 74, os: 12, pt: "bowl" }, { kind: "spoon", torso: [10, 74], rot: -1.2, len: 40, layer: "afterHands", pt: "spoon" }],
      armL: A(D + 0.3, -0.3, "grip", { side: 1, at: [-28, 50], ha: 0.3, tip: 0.3, elb: [-1, 0.4] }), armR: A(D - 0.3, PI + 0.3, "grip", { side: -1, at: [28, 50], ha: PI - 0.3, tip: 0.3, elb: [1, 0.4] }), ...LEGS },
  ] },
  writeNote: { v3: true, v4: true, v5: true, v7: true, sit: true, prop5: "pencil", writer: "L", eyesDown: true, look: -0.3, frames: [
    { spine: 0.03, shrug: 5, head: { tilt: -0.18, dy: 4, turn: -0.12 }, armL: WRITE_L([-40, -16], 0.15), armR: FLAT_R([44, -1]), ...SIT4 },
    { spine: 0.03, shrug: 5, head: { tilt: -0.16, dy: 4, turn: -0.1 }, scratch: true, armL: WRITE_L([-33, -15], 0.08), armR: FLAT_R([44, -1]), ...SIT4 },
  ] },
  proudLean: { v3: true, v4: true, v7: true, sit: true, spine: -0.06, shrug: 6, head: { tilt: -0.1, dy: -2 }, look: 0.4,
    armL: A(PI + 0.9, -0.6, "fist", { side: 1, at: "ear", off: [0.1, -0.35], ha: -0.4, tip: 0.1, elb: [-1, 1.1], stretch: true }),
    armR: A(-0.9, PI + 0.6, "fist", { side: -1, at: "ear", off: [-0.1, -0.35], ha: PI + 0.4, tip: 0.1, elb: [1, 1.1], stretch: true }), ...SIT4 },
});
// ---- kidMill 2001 (in bed). bedDryer: our hair dryer held up at the screen-right side, aimed at his forehead (frame 0 = OFF, hair
//   normal; frames 1-2 = ON, hair blown back, the air lines flicker); pts.dryer = the nozzle. bedDryerHide: both hands shoving the dryer down under the blanket (its back end
//   and the cord stick out over the edge). bedWeak: slumped back against the pillow, head tipped to one side, hands limp on the
//   blanket (fakeSick; sly for the peek at the camera).
const DRY_L = ARM6L([-36, 26], 0.5, "relax", { tip: 0.4, ha: 0.9 });
const DRY_R = A(D - 0.6, U, "grip", { side: -1, at: [80, 92], ha: U + 0.5, tip: 0.2, elb: [1, 0.9] });
Object.assign(POSE_DEF, {
  bedDryer: { ...BED7, armsOver: true, frames: [0, 1, 2].map((i) => ({ blown7: i > 0, spine: -0.05, shrug: 6, head: { tilt: i ? -0.15 - (i % 2) * 0.02 : -0.08, dy: 3, turn: 0.12 }, look: i ? 0.6 : 0.9, eyesUp: i > 0,
    hold7: { kind: "dryer", by: "R", d: 0.2, dx: -40, dy: -30 - (i % 2), rot: PI + 0.55, len: 56, on: i, layer: "hand", pt: "dryer" },
    armL: DRY_L, armR: DRY_R })) },
  bedDryerHide: { ...BED7, frames: [0, 1].map((i) => ({ spine: 0.06, shrug: 9, head: { tilt: 0.1, dy: 6, turn: 0.15 }, look: 0.8,
    hold7: { kind: "dryer", torso: [34, -12 - i * 8], rot: 2.05, len: 56, layer: "hand", pt: "dryer" },
    armL: ARM6L([-4, 14 - i * 8], 0.3, "grip", { tip: 0.4, ha: 1.0 }), armR: ARM6R([46, 18 - i * 8], PI - 0.3, "grip", { tip: 0.4, ha: 1.9 }) })) },
  bedWeak: { ...BED7, spine: -0.1, shrug: -2, head: { tilt: -0.26, dy: 10, turn: 0.1 }, look: 0.2,
    armL: ARM6L([-40, 26], 0.6, "relax", { tip: 0.5, ha: 1.2 }), armR: ARM6R([44, 24], PI - 0.6, "relax", { tip: 0.5, ha: PI - 1.2 }) },
});
// ---- mom02 2001. doorThermo: standing, our digital thermometer held up beside the face (screen-right hand), frame 0 the other fist
//   on the hip, frame 1 a mug in it (pts.thermo, pts.mug). feelForehead: bent toward screen-LEFT (the bed), the screen-left hand
//   flat, palm toward the kid, at a sitting kid's forehead (frame 0) / lower, a kid lying back (frame 1); pts.hand = the palm.
Object.assign(POSE_DEF, {
  doorThermo: { ...V7, frames: [0, 1].map((i) => ({ spine: 0.02, shrug: 3, head: { tilt: 0.08, turn: 0.15 }, look: 0.1,
    hold7: [{ kind: "thermoDigital", by: "R", d: 0.4, dy: -26, dx: 2, rot: -1.62, len: 64, pt: "thermo" }, ...(i ? [{ kind: "mug", by: "L", d: 0.55, dx: -6, dy: 2, hs: -1, pt: "mug" }] : [])],
    armR: A(D - 0.3, U, "grip", { side: -1, at: [60, 132], ha: U + 0.1, tip: 0.2, elb: [1, 0.6] }),
    armL: i ? A(D + 0.3, -0.3, "grip", { side: 1, at: [-34, 70], ha: 0.2, tip: 0.3, elb: [-1, 0.4] }) : HIP_L, ...LEGS })) },
  feelForehead: { ...V7, frames: [0, 1].map((i) => ({ spine: -0.14 - i * 0.08, shrug: 3, head: { tilt: -0.14, turn: -0.4, dy: 4 }, look: -0.9,
    hold7: { kind: "anchor", by: "L", d: 0.7, pt: "hand" },
    armL: A(D + 0.2, PI - 0.3, "flat", { side: -1, at: [-76, 140 - i * 52], ha: PI - 0.25 + i * 0.25, tip: 0.2, elb: [-1, 0.3], stretch: true }), armR: HIP_R, ...LEGS })) },
});
// ---- kidZ 2017 (in bed). bedScroll: slouched back on the pillows, the phone held up in front of the chest in both hands, its BACK to
//   us (the screen faces her), eyes on it; 2 frames = the thumb flick. bedShrug: the same, the phone in the screen-left hand, the
//   other hand up, palm open ("eh"), one shoulder up, eyes still on the phone. pts.phone = the phone centre.
Object.assign(POSE_DEF, {
  bedScroll: { ...BED7, lit: true, eyesDown: true, frames: [0, 1].map((i) => ({ spine: -0.06, shrug: 2, head: { tilt: -0.14, dy: 7 }, look: 0.1,
    hold7: { kind: "phone", by: "both", d: 0.4, dy: -10, rot: -0.08, w: 40, h: 72, pt: "phone" },
    armL: ARM6L([-14, 74], -0.3, "grip", { tip: 0.4, ha: -0.5 }), armR: ARM6R([18, 74 + i * 2], PI + 0.3, "grip", { tip: 0.4, ha: PI + 0.6 - i * 0.3 }) })) },
  bedShrug: { ...BED7, lit: true, eyesDown: true, spine: -0.08, shrug: 4, head: { tilt: -0.2, dy: 6 }, look: 0.1,
    hold7: { kind: "phone", by: "L", d: 0.4, dx: 8, dy: -8, rot: 0.1, w: 40, h: 72, pt: "phone" },
    armL: ARM6L([-12, 70], -0.3, "grip", { tip: 0.4, ha: -0.4 }), armR: A(D - 0.9, U - 0.4, "open", { side: 1, at: [74, 92], ha: U + 0.3, tip: 0.5, elb: [1, 0.2] }) },
});
// ---- mom26 2026. doorNo: in the doorway, arms crossed, 2 frames = the head shake (turned left / right); stern. callTalk: standing, arms
//   down (D crops the head and shoulders for the call screen), 3 frames = talking mouth shapes; with aiSmile = the "too smooth" copy.
// ---- secretary26 2026: deskMonitor (seated at the office desk: pts.desk = desk top, looking to screen-right at a monitor, hands on the
//   desk; 2 frames = a nod), deskClick (the screen-right hand on a mouse at screen-right, pts.mouse; 2 frames = the click).
const CROSS_L = A(D + 0.3, -0.2, "fist", { side: 1, at: [24, 56], ha: -0.25, elb: [-1, 0.25] }), CROSS_R = A(D - 0.3, PI + 0.2, "fist", { side: -1, at: [-26, 52], ha: PI + 0.25, elb: [1, 0.25] });
Object.assign(POSE_DEF, {
  doorNo: { ...V7, frames: [0, 1].map((i) => ({ spine: -0.02, shrug: 4, head: { tilt: i ? 0.1 : -0.1, turn: i ? 0.55 : -0.55 }, look: i ? 0.7 : -0.7,
    armL: CROSS_L, armR: CROSS_R, legL: G(D + 0.09, D + 0.02, { dir: -1 }), legR: G(D - 0.11, D - 0.03) })) },
  callTalk: { ...V7, frames: ["talk7a", null, "talk7b"].map((m, i) => ({ mouth7: m, // null = the expression's own mouth spine: 0.01, shrug: 2, head: { tilt: i === 2 ? 0.05 : 0.02, dy: 0 }, look: 0,
    armL: HANG_L, armR: HANG_R, ...LEGS })) },
  deskMonitor: { v3: true, v4: true, v7: true, sit: true, turn: 0.2, frames: [0, 1].map((i) => ({ spine: 0.02, shrug: 3, head: { tilt: 0.04 + i * 0.1, turn: 0.4, dy: i * 4 }, look: 0.9,
    armL: FLAT_L([-36, -1]), armR: FLAT_R([30, -1]), ...SIT4 })) },
  deskClick: { v3: true, v4: true, v7: true, sit: true, turn: 0.2, frames: [0, 1].map((i) => ({ spine: 0.03, shrug: 3, head: { tilt: 0.06, turn: 0.4, dy: 1 }, look: 0.9,
    hold7: { kind: "mouse", by: "R", d: 0.45, dy: 2 + i, rot: 0.1, layer: "hand", pt: "mouse" },
    armL: FLAT_L([-36, -1]), armR: A(D - 0.3, PI, "flat", { side: -1, at4: "desk", off: [62, -4 + i], ha: 0.2, tip: 0.5, elb: [1, 0.3] }), ...SIT4 })) },
});
const POSES7 = ["bedCough", "bedCoughTicks", "bedThermo", "bedThermoEmpty", "coatLunch", "readThermo", "checkBreath", "pointOut", "standBowl", "writeNote", "proudLean",
  "bedDryer", "bedDryerHide", "bedWeak", "doorThermo", "feelForehead", "bedScroll", "bedShrug", "doorNo", "callTalk", "deskMonitor", "deskClick"];
for (const p of POSES7) { EXTRA_POSES.push(p); POSE_FRAMES[p] = POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1; }
Object.assign(POSE_FOOTPRINT, { bedCough: 0.66, bedCoughTicks: 0.66, bedThermo: 0.66, bedThermoEmpty: 0.66, coatLunch: 0.42, readThermo: 0.36, checkBreath: 0.5, pointOut: 0.4,
  standBowl: 0.36, writeNote: 0.42, proudLean: 0.42, bedDryer: 0.66, bedDryerHide: 0.66, bedWeak: 0.66, doorThermo: 0.36, feelForehead: 0.5, bedScroll: 0.66, bedShrug: 0.66,
  doorNo: 0.34, callTalk: 0.34, deskMonitor: 0.42, deskClick: 0.42 });
// ==== VIDEO07 END
// ==== VIDEO08 BEGIN
// ================================================================ video 08 additions ("How did every generation ask their crush out?")
// People (the askers = teen versions of our cast kids: same face via seedAs, teen build kid 0.5): teenBoomer (1962, ~16),
// teenX (girl, 1986, ~14), teenMill (2002, ~14, frosted spikes), teenZ (BOY, 2017, ~17, curtains), crush62 (1962 girl),
// crushX (1986 boy, mullet). Outfits teen62 (Sunday best), teen62g (cardigan + skirt), teen86 (oversized sweater + high
// jeans), teen86b (denim jacket), teen02 (graphic tee + baggy jeans), teen17z (oversized hoodie), pj17z (bed tee).
// Expressions nervous hopeful mortified embarrassed shySmile glazed stone chatty delighted laugh gulp. Poses (flag v8,
// rig8 + props8): walkFlowers knock freeze sofaFlowers doorOpen armchairTalk stairsWave deskWrite deskPass deskHope sink
// deskRead deskBlush snatchNote readNote laughPoint typeCRT despairCRT phoneEarChat bedPhone bedCheck. Held things drawn in
// the card (brush, our own designs): bouquet (fresh / wilted), folded note, open note ("DO YOU LIKE ME?" [] YES [] NO + a
// heart, text toward the viewer; back side for readNote), pencil, newspaper. Sheets: characters/sheet08x.mjs.
// Nothing here runs for the older people / outfits / poses / expressions (hash-checked).
const V8 = { ...V7, v8: true };
const BED8 = { ...BED7, v8: true };
const NOTE8 = "#fbf8ee", NOTE8_LN = "#9cb8e0", NOTE8_MARGIN = "#e39a96", NOTE8_INK = "#3c3f58", HEART8 = "#d8343e";
const NEWS8 = "#ece6d6", STEM8 = "#4f8a3a", WRAP8 = "#efe2c4";
const FLOWER8 = ["#e0453b", "#f28fb2", "#f2cf3a", "#fbf5e6", "#d8343e", "#c86ab0", "#f08a2c"];

// ---------------------------------------------------------------- people
addPerson6("teenBoomer", { sex: "m", age: 16, kid: 0.5, hgt: 1.72, skin: "#f1bfa2", hair: "#b07f4e", sw: 37, ww: 25, hw: 26, belly: 0, head: { a: 43, b: 49, nTop: 2.2, nBot: 2.15, egg: -0.03 }, hairStyle: "sidePart", nose: "kidBig", bw: 3.6, earK: 1.35, freckles: 1, seedAs: "kidBoomer" });
addPerson6("teenX", { sex: "f", age: 14, kid: 0.5, hgt: 1.6, skin: "#e2ad86", hair: "#5e2f2a", sw: 31, ww: 21, hw: 26, belly: 0, head: { a: 41, b: 48, nTop: 2.15, nBot: 2.25, egg: -0.03 }, hairStyle: "permPony8", scrunchie: "#ff5fa8", nose: "kid", bw: 3.2, seedAs: "kidX" });
addPerson6("teenMill", { sex: "m", age: 14, kid: 0.5, hgt: 1.62, skin: "#f0c6a0", hair: "#8a5530", hair2: "#f2dc9a", sw: 34, ww: 24, hw: 25, belly: 0, head: { a: 42, b: 48, nTop: 2.2, nBot: 2.15, egg: -0.02 }, hairStyle: "frost8", glasses: "round", nose: "kid", bw: 3.8, seedAs: "kidMill" });
addPerson6("teenZ", { sex: "m", age: 17, kid: 0.5, hgt: 1.76, skin: "#c98e68", hair: "#2e1f1c", sw: 38, ww: 25, hw: 26, belly: 0, head: { a: 42, b: 49, nTop: 2.25, nBot: 2.05, egg: -0.01 }, hairStyle: "curtains8", nose: "kid", bw: 4.0, seedAs: "kidZ" });
addPerson6("crush62", { sex: "f", age: 16, kid: 0.5, hgt: 1.63, skin: "#f6d0b2", hair: "#3a2418", sw: 32, ww: 21, hw: 27, belly: 0, head: { a: 40, b: 48, nTop: 2.1, nBot: 2.2 }, hairStyle: "ponytail", nose: "kid", bw: 3.4 });
addPerson6("crushX", { sex: "m", age: 14, kid: 0.5, hgt: 1.66, skin: "#eab48a", hair: "#7a4a26", sw: 35, ww: 24, hw: 25, belly: 0, head: { a: 42, b: 49, nTop: 2.3, nBot: 2.0, egg: 0 }, hairStyle: "mullet8", nose: "button", bw: 3.8 });
// one fixed skin tone in every pose: no screen-light tint on the face for the video 08 people (drawHead checks P.noLit)
for (const id of ["teenBoomer", "teenX", "teenMill", "teenZ", "crush62", "crushX"]) PEOPLE[id].noLit = true;

// ---------------------------------------------------------------- hair
Object.assign(HAIR, {
  permPony8: { // 1986 teen girl: big permed volume on top, a curly side ponytail with the scrunchie (kidX's sidePony, grown up and permed)
    back(g, H, P, s) {
      const sd = H.turn < -0.2 ? -1 : 1, tx = H.x + sd * H.a * 0.86, ty = H.y - H.b * 0.62, r = rng(s + 1), Q = [];
      for (let i = 0; i <= 40; i++) { // a fat curly tail: bumpy outline
        const t = i / 40, ang = t * PI * 2, cx = tx + sd * 22, cy = ty + 30, rx = 21, ry = 40, bump = 1 + 0.12 * Math.abs(Math.sin(ang * 6 + r() * 0.6));
        Q.push([cx + Math.cos(ang) * rx * bump, cy + Math.sin(ang) * ry * bump]);
      }
      const M = wobble(Q, 0.6, s + 2, true);
      hairMass(g, M, P.hair, s + 3, 0.66);
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 7; i++) { const cx = tx + sd * (12 + (i % 3) * 13), cy = ty + 6 + i * 11; brush(g, [[cx - 6, cy], [cx, cy - 5], [cx + 6, cy], [cx + 2, cy + 5]], 1.3, s + 4 + i, [0.3, 0.3], { color: mix(P.hair, INK, 0.45) }); } });
    },
    front(g, H, P, s) {
      const r = rng(s + 5);
      const outer = capOuter(H, PI * 0.96, PI * 2.04, 13, 30, (t) => 3 + 4 * Math.abs(Math.sin(t * PI * 9 + r() * 0.4)));
      const fy = H.y - H.b * 0.4;
      const inner = [[H.x + H.a + 4, H.y + H.b * 0.06], [H.x + H.a * 0.84, H.y - H.b * 0.48], [H.x + H.a * 0.44, H.y - H.b * 0.62], [H.x + H.a * 0.1, fy - 6], [H.x - H.a * 0.3, fy + 1], [H.x - H.a * 0.66, fy + 6], [H.x - H.a * 0.94, H.y - H.b * 0.1], [H.x - H.a - 4, H.y + H.b * 0.12]];
      const M = shp([...outer, ...inner], s + 6, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => { for (let i = 0; i < 9; i++) { const cx = H.x - H.a * 0.8 + i * H.a * 0.2, cy = H.y - H.b * (0.78 + 0.1 * Math.sin(i * 1.7)); brush(g, [[cx - 5, cy + 2], [cx, cy - 4], [cx + 5, cy + 1]], 1.3, s + 10 + i, [0.3, 0.3], { color: mix(P.hair, INK, 0.42) }); } });
      ink(g, M, { w: LW * 0.62, seed: s + 7 });
      const sd = H.turn < -0.2 ? -1 : 1, tx = H.x + sd * H.a * 0.86, ty = H.y - H.b * 0.62, pts = [];
      for (let i = 0; i < 44; i++) { const t = (i / 44) * PI * 2, R = 1 + 0.16 * Math.abs(Math.sin(t * 4 + r())); pts.push([tx + Math.cos(t) * 10 * R, ty + Math.sin(t) * 8.5 * R]); }
      const Sc = wobble(pts, 0.4, s + 8, true);
      fill(g, Sc, P.scrunchie || "#ff5fa8"); shade(g, Sc, { color: P.scrunchie || "#ff5fa8", s: 2.5 });
      ink(g, Sc, { w: LW * 0.5, seed: s + 9, pieces: 1 });
      if (DET) for (let i = 0; i < 3; i++) brush(g, [[tx - 6 + i * 6, ty - 6], [tx - 4 + i * 6, ty + 5]], 1.1, s + 11 + i, [0.3, 0.3]);
    },
  },
  frost8: { // 2002 teen boy: kidMill's gelled spikes, the tips frosted (bleached)
    front(g, H, P, s, X) {
      HAIR.spiky.front(g, H, P, s, X);
      const N = 8;
      for (let j = 0; j < N; j++) {
        const t = (j + 0.5) / N - 0.5 / (N * 4) * 0, ang = PI * 0.98 + PI * 1.04 * t, top = Math.max(0, -Math.sin(ang));
        if (top < 0.35) continue;
        const L = 4 + 3 + 12 * top * top, tip = [H.x + (H.a + L) * Math.cos(ang), H.y + (H.b + L) * Math.sin(ang)], base = [H.x + (H.a - 4) * Math.cos(ang), H.y + (H.b - 4) * Math.sin(ang)];
        brush(g, [lerpP(base, tip, 0.25), lerpP(base, tip, 0.86)], 4.6, s + 30 + j, [0.6, 0.2], { color: P.hair2 || "#f2dc9a" });
      }
    },
  },
  curtains8: { // 2017 teen boy: fluffy middle-part "curtains" over the forehead
    front(g, H, P, s, X) {
      const r = rng(s + 5), part = X ? X.fx : H.x;
      const outer = capOuter(H, PI * 0.95, PI * 2.05, 8, 28, (t) => 2 + 4 * Math.abs(Math.sin(t * PI * 7 + r() * 0.5)));
      const inner = [[H.x + H.a + 3, H.y + H.b * 0.02], [H.x + H.a * 0.86, H.y - H.b * 0.26], [part + H.a * 0.42, H.y - H.b * 0.4], [part + 7, H.y - H.b * 0.56], [part, H.y - H.b * 0.7],
        [part - 7, H.y - H.b * 0.56], [part - H.a * 0.42, H.y - H.b * 0.4], [H.x - H.a * 0.86, H.y - H.b * 0.26], [H.x - H.a - 3, H.y + H.b * 0.02]];
      const M = shp([...outer, ...inner], s + 6, 0.6);
      fill(g, M, P.hair); shade(g, M, { color: P.hair, s: 5 });
      if (DET) clipTo(g, M, () => {
        for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) brush(g, [[part + sd * 3, H.y - H.b * (0.95 - i * 0.04)], [part + sd * (H.a * 0.32 + i * 6), H.y - H.b * (0.66 - i * 0.06)], [part + sd * (H.a * 0.7 + i * 5), H.y - H.b * (0.36 - i * 0.05)]], 1.3, s + 10 + i + sd * 5, [0.3, 0.5], { color: mix(P.hair, PAPER, 0.18) });
      });
      ink(g, M, { w: LW * 0.62, seed: s + 7 });
    },
  },
  mullet8: { // 1986 teen boy: short choppy top and fringe, long at the back (down to the shoulders)
    back(g, H, P, s) {
      const x = H.x, y = H.y;
      const M = shp([[x - H.a * 0.9, y - H.b * 0.2], [x + H.a * 0.9, y - H.b * 0.2], [x + H.a * 1.04, y + H.b * 0.45], [x + H.a * 0.74, y + H.b * 1.02], [x + H.a * 0.3, y + H.b * 1.12], [x - H.a * 0.3, y + H.b * 1.12], [x - H.a * 0.74, y + H.b * 1.02], [x - H.a * 1.04, y + H.b * 0.45]], s + 1, 1.1);
      hairMass(g, M, P.hair, s + 2, 0.7);
      if (DET) for (let i = 0; i < 4; i++) brush(g, [[x - H.a * 0.6 + i * H.a * 0.4, y + H.b * 0.94], [x - H.a * 0.62 + i * H.a * 0.4 + 2, y + H.b * 1.14]], 3, s + 3 + i, [0.1, 0.8]);
    },
    front(g, H, P, s, X) { HAIR.messy.front(g, H, P, s, X); },
  },
});

// ---------------------------------------------------------------- outfits
OUTFIT_DEF.teen62 = { top: "tieShirt", sleeves: "long", lower: "trousers", feet: "loafer", hem: 6, bulk: 1,
  col: { top: "#f6f3ec", tie: "#7a2f3a", clip: GOLD, pen: "#2f4f7a", pants: "#4a4e58", belt: "#2a1e18", buckle: "#c9c2b0", shoe: "#3a2418", sole: "#151010" } };
OUTFIT_DEF.teen62g = { top: "cardigan", sleeves: "long", lower: "skirt", socks: "tube", feet: "maryJane", hem: 10, bulk: 2,
  col: { top: "#e8a0b4", shirt: "#f6f1e6", skirt: "#3f5f9a", sock: "#f6f3ea", sockStripe: "#f6f3ea", sockStripe2: "#f6f3ea", shoe: "#2a2226", mary: "#2a2226", sole: "#151010" } };
OUTFIT_DEF.teen86 = { top: "sweater8", sleeves: "long", lower: "highJeans", feet: "sneaker", hem: 20, bulk: 6,
  col: { top: "#f4b0cf", print: "#3fb6d6", print2: "#ffd23a", pants: "#7fa3d6", belt: "#f2efe6", shoe: "#f4f0e6", sole: "#e0d9c8" } };
OUTFIT_DEF.teen86b = { top: "denim8", sleeves: "long", lower: "trousers", feet: "sneaker", hem: 16, bulk: 5,
  col: { top: "#5f86b8", tee: "#f4efe6", print: "#d0453b", pants: "#3a4258", shoe: "#f4f0e6", sole: "#e0d9c8" } };
OUTFIT_DEF.teen02 = { top: "graphic8", sleeves: "short", sleeveLen: 0.52, sleeveW: 3, lower: "baggy", feet: "chunky", hem: 22, bulk: 5,
  col: { top: "#2f3f6a", print: "#f2cf3a", print2: "#e0643c", pants: "#6f8fb8", shoe: "#4a4f5c", sole: "#e9e2d0", lace: "#c8453b" } };
OUTFIT_DEF.teen17z = { top: "hoodie", sleeves: "long", lower: "joggers", feet: "sneaker", hem: 24, bulk: 7,
  col: { top: "#8a8f9a", pants: "#2c2f3a", shoe: "#f4f0e6", sole: "#e0d9c8" } };
OUTFIT_DEF.pj17z = { top: "tee", sleeves: "short", sleeveLen: 0.48, sleeveW: 2, lower: "joggers", feet: "bare", hem: 18, bulk: 4,
  col: { top: "#d9d4c8", print: "#7a8a9a", print2: "#b8726a", pants: "#4a5068", blanket: "#6f7f9a" } };
VARIANTS.teen62 = [{}, { top: "#e9eef6", tie: "#2f4f7a", pants: "#5a5650" }, { top: "#f6efdc", tie: "#3a5a3a", pants: "#3a3a44" }];
VARIANTS.teen62g = [{}, { top: "#a8c8e8", skirt: "#7a2f3a" }, { top: "#f2e3b0", skirt: "#3a5a3a" }];
VARIANTS.teen86 = [{}, { top: "#7fd0c0", print: "#f28fb2", print2: "#7a4fd6" }, { top: "#b6a3e8", print: "#ffd23a", print2: "#3fb6d6" }];
VARIANTS.teen86b = [{}, { top: "#4a6fa0", tee: "#2b2b33", print: "#ffd23a" }, { top: "#7a9cc6", tee: "#d0453b", print: "#f4efe6" }];
VARIANTS.teen02 = [{}, { top: "#b8433a", print: "#f4efe6", print2: "#2b2b33" }, { top: "#d8d8d2", print: "#2f6fb8", print2: "#d0453b" }];
VARIANTS.teen17z = [{}, { top: "#2b2b33" }, { top: "#c9b79a" }, { top: "#5f7f6a" }];
VARIANTS.pj17z = [{}, { top: "#3a3d46", print: "#9aa3b0" }, { top: "#a8b8c8", print: "#f4efe6" }];
const OUTFITS8 = ["teen62", "teen62g", "teen86", "teen86b", "teen02", "teen17z", "pj17z"];
OUTFITS.push(...OUTFITS8);
for (const o of OUTFITS8) OUTFIT_VARIANTS[o] = VARIANTS[o].length;
Object.assign(ARM_B3, { sweater8: 5, denim8: 3, graphic8: 0 });
Object.assign(TOP3, {
  sweater8(g, { J, s, B, toW, c, fu }) { // an 80s oversized sweater: two big colour blocks slanting across the chest, a ribbed hem band, a wide neck
    const { SP, nw, ww, hem } = B, k = J.k;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => {
      const blk = (pts, col, ss) => { const Q = shp(toW(pts), ss, 0.4, true); fill(g, Q, col); };
      blk([[-ww * 2, SP - 18 * k], [ww * 0.2, SP - 18 * k], [-ww * 0.4, SP - 44 * k], [-ww * 2, SP - 44 * k]], c.print, s + 30);
      blk([[ww * 0.5, SP - 30 * k], [ww * 2, SP - 30 * k], [ww * 2, SP - 52 * k], [ww * 0.0, SP - 52 * k]], c.print2, s + 31);
      brush(g, toW([[-ww * 1.8, SP - 60 * k], [ww * 1.8, SP - 60 * k]]), 2.2 * k, s + 32, [0.02, 0.02], { color: mix(c.top, INK, 0.3), jit: 0.05 });
      brush(g, toW([[-ww * 1.8, -hem + 6 * k], [ww * 1.8, -hem + 6 * k]]), 8 * k, s + 33, [0.02, 0.02], { color: mix(c.top, INK, 0.12), jit: 0.04 });
      if (DET) for (let u = -ww * 1.6; u <= ww * 1.6; u += 6 * k + 2) brush(g, toW([[u, -hem + 1 * k], [u + 0.5, -hem + 10 * k]]), 1, s + 40 + u, [0.1, 0.1], { color: mix(c.top, INK, 0.35) });
    }, { always: true });
    brush(g, toW([[fu - nw - 6, SP + 3], [fu, SP - 8], [fu + nw + 6, SP + 3]]), 4.4, s + 3, [0.1, 0.1], { color: mix(c.top, INK, 0.14) });
    crewNeck(g, toW, fu, nw + 4, SP, s + 4);
    return T;
  },
  denim8(g, { J, s, B, toW, c, fu, body }) { // a denim jacket open over a tee: seams, two chest pocket flaps, copper buttons, a pointed collar
    const { SP, nw, sw, ww, hw, hem } = B, k = J.k;
    body(c.tee, { ds: 40, wash: false });
    crewNeck(g, toW, fu, nw, SP, s + 41);
    if (DET) { const p = toW([[fu, SP - 30 * k]])[0]; dab(g, p[0], p[1], 5 * k + 1, 5 * k + 1, c.print, s + 42); }
    for (const side of [-1, 1]) {
      const pts = [[fu + side * (nw + 1), SP + 3], [side * sw * 0.7, SP + 1], [side * sw, SP - 9], [side * ww, SP * 0.42], [side * hw, 3], [side * hw * 1.03, -hem], [fu + side * 10, -hem - 1], [fu + side * 9, SP * 0.4], [fu + side * (nw + 3), SP - 18]];
      garment3(g, shp(toW(pts), s + side * 5, 0.6, true), c.top, s + side * 5, () => {
        const dk = mix(c.top, INK, 0.32), sx = fu + side * (sw * 0.55);
        brush(g, toW([[sx, SP - 6], [sx - side * 2, -hem]]), 1.4, s + 60 + side, [0.05, 0.05], { color: dk });
        const fl = shp(toW([[fu + side * 14 * k, SP - 24 * k], [fu + side * 34 * k, SP - 24 * k], [fu + side * 34 * k, SP - 33 * k], [fu + side * 24 * k, SP - 37 * k], [fu + side * 14 * k, SP - 33 * k]]), s + 62 + side, 0.3, true);
        fill(g, fl, mix(c.top, INK, 0.1)); ink(g, fl, { w: 1.3, seed: s + 63 + side, pieces: 1, k: 0.3 });
        const bt = toW([[fu + side * 24 * k, SP - 30 * k]])[0]; dab(g, bt[0], bt[1], 2.2, 2.2, "#b8733a", s + 64 + side);
        brush(g, toW([[-hw * 1.4, -hem + 10 * k], [hw * 1.4, -hem + 10 * k]]), 1.4, s + 66, [0.02, 0.02], { color: dk, jit: 0.05 });
        for (let i = 0; i < 3; i++) { const p = toW([[fu + side * 13 * k, SP - 58 * k - i * 20 * k]])[0]; dab(g, p[0], p[1], 2.4, 2.4, "#b8733a", s + 70 + i + side * 4); }
      }, { dbl: 0, w: LW * 0.85 });
      const C = shp(toW([[fu + side * (nw - 1), SP + 5], [fu + side * (nw + 15), SP - 7], [fu + side * (nw + 6), SP - 22], [fu + side * (nw + 1), SP - 6]]), s + 80 + side, 0.3, true);
      fill(g, C, mix(c.top, INK, 0.08)); ink(g, C, { w: 1.6, seed: s + 82 + side, pieces: 1, k: 0.3 });
    }
    return null;
  },
  graphic8(g, { J, s, B, toW, c, fu }) { // a baggy tee with our own big graphic: a star with flames behind it (no brand)
    const { SP, nw, ww, hem } = B, k = J.k;
    const T = garment3(g, shp(toW(B.pts), s, 0.9), c.top, s, () => {
      const C = toW([[fu, SP - 40 * k]])[0], r = 17 * k + 2;
      for (let i = 0; i < 5; i++) { const a = U + (i - 2) * 0.42, b = add(C, dirv(a), r * 0.6); brush(g, [b, add(b, dirv(a + 0.2), r * 0.7), add(b, dirv(a - 0.1), r * 1.15)], 6 * k, s + 30 + i, [0.1, 0.9], { color: c.print2 }); }
      star4(g, C[0], C[1], r, c.print, s + 36);
    }, { always: false });
    crewNeck(g, toW, fu, nw, SP, s + 3);
    if (DET) brush(g, toW([[fu - ww * 0.6, -hem + 8 * k], [fu - ww * 0.2, -hem + 14 * k]]), 1.3, s + 4, [0.3, 0.3], { color: mix(c.top, INK, 0.35) });
    return T;
  },
});

// ---------------------------------------------------------------- expressions
Object.assign(EXPR, {
  nervous: { eyes: "dot", brow: [[8, 4.4], [7, 4]], arch: 0.8, mouth: "wobble5", sweat: true },          // worried brows, a wobbly mouth, a drop
  hopeful: { eyes: "awe6", brow: [[10, 3.6], [10, 3.4]], arch: 3, mouth: "soft5", rosy: true },         // big shining eyes, a small hopeful smile
  mortified: { eyes: "squeeze", brow: [[9, 4.8], [9, 4.6]], arch: 1, mouth: "grimaceWide", fx8: "red" }, // eyes squeezed, teeth bared, the face burning red
  embarrassed: { eyes: "down", brow: [[8, 4], [8, 3.8]], arch: 1.2, mouth: "wobble5", fx8: "red" },     // eyes down, red face
  shySmile: { eyes: "smile", brow: [[8, 2.6], [8, 2.4]], arch: 2.4, mouth: "soft5", rosy: true },
  glazed: { eyes: "blank", brow: [[2, 0.4], [2, 0.2]], arch: 0.6, mouth: "grimace" },                   // a frozen polite smile, eyes glazed over
  stone: { eyes: "flat5", brow: [[-0.5, -1.2], [-0.5, -1.2]], arch: 0.1, mouth: "line" },                   // dead-eyed deadpan ("lol")
  chatty: { eyes: "smile", brow: [[8, 1], [8, 0.8]], arch: 3.4, mouth: "talk7a" },                      // happily talking
  delighted: { eyes: "smile", brow: [[9, 1], [9, 0.8]], arch: 3.6, mouth: "grinOpen6", rosy: true },
  laugh: { eyes: "squeeze", brow: [[9, 2], [9, 1.8]], arch: 3.4, mouth: "grinOpen6", rosy: true, fx8: "haha" }, // laughing out loud: eyes squeezed, mouth wide, ha-ha ticks
  gulp: { eyes: "shock", brow: [[12, 4.4], [11, 4]], arch: 1.4, mouth: "pursed", sweat: true },
});
EXTRA_EXPRS.push("nervous", "hopeful", "mortified", "embarrassed", "shySmile", "glazed", "stone", "chatty", "delighted", "laugh", "gulp");
/** video 08 face extras (in the head frame): fx8 "red" = burning cheeks + heat ticks; "haha" = laugh ticks; S.readers8 = reading glasses low on the nose */
function fx8(g, X, ex, P, S, s) {
  const { H } = X;
  if (ex.fx8 === "red" && DET) {
    for (const sd of [-1, 1]) {
      const C = [X.fx + sd * H.a * 0.48, X.ey + H.b * 0.3], B = blob(C[0], C[1], 0.26 * H.a, 0.15 * H.a, { wob: 0.08, seed: s + sd, n: 30 });
      fill(g, B, mix(SKIN, "#e0453b", 0.62));
      for (let i = 0; i < 3; i++) brush(g, [[C[0] - 8 + i * 6, C[1] + 4], [C[0] - 4 + i * 6, C[1] - 5]], 1.3, s + 3 + i + sd * 5, [0.3, 0.3], { color: mix("#e0453b", INK, 0.3) });
    }
    for (let i = 0; i < 3; i++) { const x = H.x + (i - 1) * H.a * 0.5, y = H.y - H.b * 1.22 - (i === 1 ? 6 : 0); brush(g, [[x, y], [x + 3, y - 7], [x - 1, y - 13]], 1.8, s + 12 + i, [0.3, 0.3], { color: "#d8343e" }); }
  }
  if (ex.fx8 === "haha" && DET) for (const [i, [dx, dy]] of [[1.12, -0.5], [1.22, -0.15], [1.16, 0.2]].entries()) {
    const x = H.x + X.d * H.a * dx, y = H.y + H.b * dy; brush(g, [[x, y], [x + X.d * 11, y - 4 + i * 4]], 2.2, s + 20 + i, [0.2, 0.2]);
  }
  if (S.readers8) { // half-moon readers perched low on the nose
    const E = X.E;
    for (const e of E) {
      const rx = 9.5 * e.k, y0 = e.y + 4.2 * e.k, y1 = y0 + 9 * e.k;
      const Gp = shp([[e.x - rx, y0], [e.x + rx, y0], [e.x + rx * 0.82, y1 - 2], [e.x, y1 + 1], [e.x - rx * 0.82, y1 - 2]], s + 30 + e.side, 0.25);
      ink(g, Gp, { w: 2.4, seed: s + 32 + e.side, pieces: 1, k: 0.35 });
    }
    const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
    brush(g, [[a.x + 9.5 * a.k - 1, a.y + 5 * a.k], [(a.x + b.x) / 2, a.y + 3 * a.k], [b.x - 9.5 * b.k + 1, b.y + 5 * b.k]], 2, s + 36, [0.1, 0.1]);
    const far = X.t >= 0 ? a : b;
    brush(g, [[far.x - Math.sign(X.t || 1) * 9.5 * far.k, far.y + 5 * far.k], [H.x - Math.sign(X.t || 1) * H.a * 0.97, far.y - 3]], 1.8, s + 37, [0.1, 0.4]);
  }
}

// ---------------------------------------------------------------- props (all our own designs, no brands)
const FONT8 = { ...FONT5,
  D: [[[0, 0], [0, 1], [0.3, 1], [0.55, 0.8], [0.6, 0.5], [0.55, 0.2], [0.3, 0], [0, 0]]], Y: [[[0, 0], [0.3, 0.5], [0.6, 0]], [[0.3, 0.5], [0.3, 1]]],
  L: [[[0, 0], [0, 1], [0.55, 1]]], I: [[[0.3, 0], [0.3, 1]], [[0.1, 0], [0.5, 0]], [[0.1, 1], [0.5, 1]]], K: [[[0, 0], [0, 1]], [[0.6, 0], [0.05, 0.58]], [[0.2, 0.42], [0.6, 1]]],
  M: [[[0, 1], [0, 0], [0.3, 0.55], [0.6, 0], [0.6, 1]]], "?": [[[0.05, 0.2], [0.15, 0.03], [0.4, 0], [0.58, 0.15], [0.55, 0.35], [0.32, 0.5], [0.3, 0.7]], [[0.3, 0.92], [0.31, 0.98]]],
};
function write8(g, text, x, y, h, rot, color, w, seed) { // like write5 with the note letters
  const c = Math.cos(rot), sn = Math.sin(rot), adv = h * 0.8;
  let cx = 0;
  for (const ch of text) {
    for (const [i, Q] of (FONT8[ch] || []).entries()) {
      const pts = Q.map(([u, v]) => { const px = cx + u * h, py = (v - 0.5) * h; return [x + px * c - py * sn, y + px * sn + py * c]; });
      brush(g, pts, w, seed + cx * 3 + i, [0.06, 0.1], { color, jit: 0.1 });
    }
    cx += ch === " " ? adv * 0.55 : ch === "?" || ch === "I" ? adv * 0.85 : adv;
  }
  return cx;
}
const loc8 = (C, rot) => { const c = Math.cos(rot), sn = Math.sin(rot); return (u, v) => [C[0] + u * c - v * sn, C[1] + u * sn + v * c]; };
function heart8(g, P, cx, cy, r, s, col = HEART8) {
  const Q = []; for (let i = 0; i <= 32; i++) { const t = (i / 32) * PI * 2, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); Q.push(P(cx + (x * r) / 16, cy + (y * r) / 16)); }
  const Hs = wobble(Q, 0.25, s, true); fill(g, Hs, col); ink(g, Hs, { w: 1.2, seed: s + 1, pieces: 1, k: 0.3 });
}
/** the open note: lined notebook paper (fold creases), "DO YOU / LIKE ME?", [] YES [] NO, a heart. back = the back side (faint mirrored pencil) */
function noteOpen8(g, C, rot, s, o = {}) {
  const w = o.w ?? 96, h = o.h ?? 80, P = loc8(C, rot), sc = w / 96;
  const Q = shp([P(-w / 2, -h / 2), P(w / 2, -h / 2 + 1), P(w / 2 - 1, h / 2), P(-w / 2 + 1, h / 2 - 1)], s, 0.35, true);
  fill(g, Q, NOTE8);
  clipTo(g, Q, () => {
    if (!o.back) { for (let i = 0; i < 6; i++) { const v = -h / 2 + 12 * sc + i * 13 * sc; brush(g, [P(-w / 2, v), P(w / 2, v)], 0.9, s + 1 + i, [0.02, 0.02], { color: NOTE8_LN, jit: 0.04 }); } brush(g, [P(-w / 2 + 11 * sc, -h / 2), P(-w / 2 + 11 * sc, h / 2)], 1, s + 8, [0.02, 0.02], { color: NOTE8_MARGIN, jit: 0.04 }); }
    brush(g, [P(-w / 2, -h / 2), P(w / 2, h / 2)], 0.8, s + 9, [0.05, 0.05], { color: mix(NOTE8, INK, 0.16), jit: 0.05 }); // fold creases
    brush(g, [P(w / 2, -h / 2), P(-w / 2, h / 2)], 0.8, s + 10, [0.05, 0.05], { color: mix(NOTE8, INK, 0.16), jit: 0.05 });
  });
  ink(g, Q, { w: 1.4, seed: s + 11, pieces: 1, k: 0.3 });
  const th = 11.5 * sc, lw = 1.9 * sc + 0.3;
  if (o.back) { // the writing shows through, mirrored and faint
    const fc = mix(NOTE8, NOTE8_INK, 0.22), Pm = (u, v) => P(-u, v);
    const mw = (text, u, v, hh) => { const P0 = Pm(u, v); write8(g, text, P0[0], P0[1], hh, rot + PI, fc, lw * 0.8, s + 40); };
    mw("DO YOU", -w * 0.38, -h * 0.28, th); mw("LIKE ME?", -w * 0.38, -h * 0.06, th);
    return;
  }
  const t0 = P(-w * 0.38, -h * 0.28), t1 = P(-w * 0.38, -h * 0.06);
  write8(g, "DO YOU", t0[0], t0[1], th, rot, NOTE8_INK, lw, s + 20);
  write8(g, "LIKE ME?", t1[0], t1[1], th, rot, NOTE8_INK, lw, s + 30);
  const by = h * 0.25, bs = 8.5 * sc;
  for (const [u, text, i] of [[-w * 0.4, "YES", 0], [w * 0.06, "NO", 1]]) {
    const Bx = shp([P(u, by - bs / 2), P(u + bs, by - bs / 2), P(u + bs, by + bs / 2), P(u, by + bs / 2)], s + 40 + i, 0.2, true);
    ink(g, Bx, { w: 1.5 * sc + 0.2, seed: s + 42 + i, pieces: 1, k: 0.2, color: NOTE8_INK });
    const tp = P(u + bs + 4 * sc, by); write8(g, text, tp[0], tp[1], th * 0.86, rot, NOTE8_INK, lw, s + 44 + i * 5);
  }
  if (o.tick) brush(g, [P(-w * 0.4 + 1, by - 1), P(-w * 0.4 + bs * 0.4, by + bs * 0.4), P(-w * 0.4 + bs * 1.3, by - bs * 0.9)], 2.2 * sc, s + 50, [0.1, 0.3], { color: NOTE8_INK });
  heart8(g, P, w * 0.33, -h * 0.3, 8 * sc, s + 52);
}
/** the note folded into a paper triangle (side ~ size), a little lined paper showing */
function noteFold8(g, C, rot, s, size = 30) {
  const P = loc8(C, rot), r = size / 2;
  const Q = shp([P(-r, r * 0.6), P(r, r * 0.6), P(0, -r * 0.95)], s, 0.2, true);
  fill(g, Q, NOTE8);
  clipTo(g, Q, () => { for (let i = 0; i < 3; i++) brush(g, [P(-r, -r * 0.3 + i * r * 0.32), P(r, -r * 0.3 + i * r * 0.32)], 0.8, s + 1 + i, [0.02, 0.02], { color: NOTE8_LN, jit: 0.04 }); });
  brush(g, [P(-r * 0.5, r * 0.6), P(r * 0.02, -r * 0.2), P(r * 0.5, r * 0.6)], 0.9, s + 5, [0.1, 0.1], { color: mix(NOTE8, INK, 0.3) });
  ink(g, Q, { w: 1.5, seed: s + 6, pieces: 1, k: 0.3 });
}
/** a bouquet held at the grip G, flowers toward angle a: stems, a paper cone, 6 heads, leaves; wilted = heads drooping, faded */
function bouquet8(g, G, a, s, o = {}) {
  const u = dirv(a), n = [-u[1], u[0]], P = (t, v) => [G[0] + u[0] * t + n[0] * v, G[1] + u[1] * t + n[1] * v], wl = !!o.wilted, z = o.z ?? 1;
  const T = (t, v) => P(t * z, v * z);
  for (let i = -2; i <= 2; i++) brush(g, [T(-17, i * 1.6), T(4, i * 2.2), T(24, i * 4.2)], 2.3, s + i, [0.05, 0.1], { color: wl ? "#6f7a3a" : STEM8 });
  for (const sd of [-1, 1]) { // leaves
    const L = shp([T(18, sd * 8), T(28, sd * 20), T(36, sd * 24), T(30, sd * 13)], s + 10 + sd, 0.3);
    fill(g, L, wl ? "#7a7f3e" : "#5f9a46"); ink(g, L, { w: 1.3, seed: s + 12 + sd, pieces: 1, k: 0.3 });
  }
  const heads = [[38, -13], [44, -3], [39, 8], [47, 14], [50, -14], [53, 3]];
  heads.forEach(([t, v], i) => {
    const col0 = FLOWER8[(i + (o.mix ?? 0)) % FLOWER8.length], col = wl ? mix(col0, "#8a6a4a", 0.5) : col0;
    let c = T(t, v); if (wl) c = add(c, [0, 1], (8 + (i % 3) * 4) * z);
    const R = (wl ? 6 : 7.4) * z, Q = [];
    for (let j = 0; j <= 30; j++) { const ang = (j / 30) * PI * 2, r = R * (1 + 0.2 * Math.abs(Math.sin(ang * 2.5 + i))); Q.push([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r * (wl ? 0.75 : 1)]); }
    const Hd = wobble(Q, 0.3, s + 20 + i, true);
    fill(g, Hd, col); ink(g, Hd, { w: 1.3, seed: s + 30 + i, pieces: 1, k: 0.3 });
    dab(g, c[0], c[1] + (wl ? 1 : 0), 2.2 * z, 2.2 * z, col0 === "#f2cf3a" ? "#a8642f" : "#f2cf3a", s + 40 + i);
  });
  if (wl && DET) for (let i = 0; i < 3; i++) { const p = add(T(30 + i * 6, -8 + i * 9), [0, 1], 22 + i * 7); const Pt = blob(p[0], p[1], 3, 2, { seed: s + 50 + i, wob: 0.1, rot: i, n: 20 }); fill(g, Pt, mix(FLOWER8[i], "#8a6a4a", 0.5)); ink(g, Pt, { w: 1, seed: s + 54 + i, pieces: 1, k: 0.3 }); }
  const W2 = shp([T(-14, -6), T(-14, 6), T(29, 18), T(32, 0), T(29, -18)], s + 60, 0.3, true); // the paper cone
  fill(g, W2, WRAP8); shade(g, W2, { color: WRAP8, s: 2 }); ink(g, W2, { w: 1.6, seed: s + 61, pieces: 1, k: 0.3 });
  brush(g, [T(-2, -6), T(28, -12)], 1, s + 62, [0.2, 0.2], { color: mix(WRAP8, INK, 0.3) });
  brush(g, [T(-6, -5.5), T(-6, 5.5)], 3.2, s + 63, [0.05, 0.05], { color: "#d8343e" }); // a ribbon round the cone
}
/** a folded newspaper (grey columns, a headline bar; no real title) centred at C, long side along rot */
function news8(g, C, rot, s, o = {}) {
  const w = o.w ?? 70, h = o.h ?? 28, P = loc8(C, rot);
  const Q = shp([P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)], s, 0.25, true);
  fill(g, Q, NEWS8); shade(g, Q, { color: NEWS8, s: 2 });
  brush(g, [P(-w * 0.42, -h * 0.28), P(w * 0.1, -h * 0.28)], 3.4, s + 1, [0.05, 0.05], { color: "#4a4a50" });
  if (DET) for (let i = 0; i < 3; i++) for (let cI = 0; cI < 3; cI++) brush(g, [P(-w * 0.42 + cI * w * 0.3, h * (-0.02 + i * 0.16)), P(-w * 0.2 + cI * w * 0.3, h * (-0.02 + i * 0.16))], 0.9, s + 3 + i * 3 + cI, [0.1, 0.1], { color: "#8a8a90" });
  ink(g, Q, { w: 1.6, seed: s + 20, pieces: 1, k: 0.3 });
  brush(g, [P(-w / 2 + 2, h / 2 - 2), P(w / 2 - 2, h / 2 - 2)], 1, s + 21, [0.1, 0.1], { color: mix(NEWS8, INK, 0.35) }); // the fold edge
}
function swoosh8(g, C, a, s) { for (let i = 0; i < 3; i++) { const o = add(C, dirv(a + PI / 2), (i - 1) * 9); brush(g, [add(o, dirv(a), -16 - i * 4), add(o, dirv(a), -40 - i * 6)], 2, s + i, [0.6, 0.1]); } }

// ---------------------------------------------------------------- rig8: holds, anchors, sliding down
// hold8 = [{ kind, by: "L" | "R" | "both", d, dx, dy, rot, torso: [u, v] (place from the pelvis instead of a hand), pt, layer }]
// kinds: bouquet (rot = toward the flowers, wilted), noteOpen (w, h, back, tick), noteFold (size), pencil (rot = toward the
// eraser, len; pts[pt] = the point), news, swoosh, anchor (point only). S.sink8 = slide the upper body down (units x k).
function rig8(P, S, J) {
  const k = J.k, pts = J.pts || (J.pts = {}), p8 = (J.p8 = { holds: [] }), hs = 12.5 * k * (P.handK ?? 1), w = W(J);
  if (S.sink8) {
    const dy = S.sink8 * k, mv = (p) => { p[1] += dy; };
    [J.pel, J.chest, J.neckTop].forEach(mv); J.head.y += dy;
    for (const Ar of J.arms) [Ar.sh, Ar.el, Ar.wr].forEach(mv);
    for (const L of J.legs) { L.hip[1] += dy; L.kn[1] += dy * 0.35; }
  }
  const L = J.arms[0], R = J.arms[1], ang = (Ar) => Ar.def.ha ?? Ar.def.f, at = (Ar, d) => add(Ar.wr, dirv(ang(Ar)), d * hs);
  for (const h of [].concat(S.hold8 || [])) {
    const dd = h.d ?? 0.6, A0 = h.torso ? w(h.torso[0] * k, h.torso[1] * k) : h.by === "L" ? at(L, dd) : h.by === "R" ? at(R, dd) : lerpP(at(L, dd), at(R, dd), 0.5);
    const C = [A0[0] + (h.dx ?? 0), A0[1] + (h.dy ?? 0)];
    const H8 = { ...h, C };
    if (h.kind === "pencil") { const len = h.len ?? 44, u = dirv(h.rot ?? -2.3), tk = h.tipK ?? 0.32; H8.T = add(C, u, -len * tk); H8.E = add(C, u, len * (1 - tk)); pts[h.pt || "pencil"] = H8.T; pts[(h.pt || "pencil") + "Top"] = H8.E; }
    else pts[h.pt || h.kind] = C;
    p8.holds.push(H8);
  }
}
function props8(g, layer, { P, O, S, J, s }) {
  const p8 = J.p8 || { holds: [] };
  for (const [i, h] of p8.holds.entries()) {
    if ((h.layer || "hand") !== layer) continue;
    const ss = s + 1700 + i * 40;
    switch (h.kind) {
      case "bouquet": bouquet8(g, h.C, h.rot ?? U, ss, { wilted: h.wilted ?? O.col.wilted, z: h.z ?? 1.55, mix: h.mix }); break;
      case "noteOpen": noteOpen8(g, h.C, h.rot ?? 0, ss, { w: h.w, h: h.h, back: h.back, tick: h.tick }); break;
      case "noteFold": noteFold8(g, h.C, h.rot ?? 0, ss, h.size); break;
      case "pencil": stick5(g, h.T, h.E, "pencil", 5.2, ss); break;
      case "news": news8(g, h.C, h.rot ?? 0, ss, { w: h.w, h: h.h }); break;
      case "swoosh": swoosh8(g, h.C, h.rot ?? 0, ss); break;
    }
  }
}

// ---------------------------------------------------------------- poses (flag v8)
// ---- teenBoomer 1962. walkFlowers: 4-frame walk to screen-right (flip the card for screen-left), the bouquet held up in front in
//   the screen-right hand (pts.flowers = the grip). knock: facing screen-right, the screen-right fist knocking at a door on the right
//   (pts.knock = the knuckles; frame 0 = on the door, 1 = pulled back), the bouquet in the other hand. freeze: startled, shoulders
//   up, the bouquet clutched up in front with both hands. sofaFlowers: sitting stiffly on the front edge of a sofa / armchair (seat
//   contract: pts.seat), the bouquet lying across the knees; 2 frames = the polite nod.
//   Wilted bouquet: opts.colors = { wilted: true } (or any pose with it), e.g. for the end of the hour.
const WALK8 = WALK5;
Object.assign(POSE_DEF, {
  walkFlowers: { ...V8, turn: 0.3, look: 0.45, legOrder: ["R", "L"], frames: WALK8.map((wk, i) => ({ spine: 0.04, shrug: 7, head: { tilt: 0.03, turn: 0.25, dy: 2 + wk.bob }, legL: wk.legL, legR: wk.legR,
    hold8: { kind: "bouquet", by: "R", d: 0.25, rot: U + 0.4, pt: "flowers" },
    armR: A(D - 0.3, U, "grip", { side: -1, at: [38, 62 + wk.bob], ha: -0.5, tip: 0.3, elb: [1, 0.7] }),
    armL: A(i === 0 ? D + 0.3 : i === 2 ? D - 0.18 : D + 0.06, i === 0 ? D + 0.15 : i === 2 ? D - 0.3 : D + 0.0, "relax", { side: -1 }) })) },
  knock: { ...V8, turn: 0.45, look: 0.85, frames: [0, 1].map((i) => ({ spine: 0.02 + i * 0.02, shrug: 6, head: { tilt: 0.02, turn: 0.38 },
    hold8: [{ kind: "bouquet", by: "L", d: 0.25, rot: U - 0.2, pt: "flowers" }, { kind: "anchor", by: "R", d: 0.9, pt: "knock" }],
    armL: A(D + 0.3, U, "grip", { side: 1, at: [-20, 56], ha: U - 0.45, tip: 0.3, elb: [-1, 0.6] }),
    armR: A(-0.2, -0.1, "fist", { side: -1, at: [92 - i * 16, 112 - i * 4], ha: -0.15 + i * 0.25, tip: 0.3, elb: [1, 0.7] }), ...LEGS })) },
  freeze: { ...V8, spine: -0.04, shrug: 13, head: { tilt: -0.05, dy: -3 }, look: 0.5,
    hold8: { kind: "bouquet", by: "both", d: 0.3, rot: U, pt: "flowers" },
    armL: A(D + 0.3, U, "grip", { side: 1, at: [-9, 62], ha: 0.1, tip: 0.3, elb: [-1, 0.5] }), armR: A(D - 0.3, U, "grip", { side: -1, at: [9, 58], ha: PI - 0.1, tip: 0.3, elb: [1, 0.5] }),
    legL: G(D + 0.12, D + 0.04, { dir: -1 }), legR: G(D - 0.12, D - 0.04) },
  sofaFlowers: { ...V8, sit: true, frames: [0, 1].map((i) => ({ spine: 0.0, shrug: 8, head: { tilt: 0.02, dy: -1 + i * 5 }, look: 0.4,
    hold8: { kind: "bouquet", by: "L", d: 0.2, rot: -0.1, dy: 2, pt: "flowers" },
    armL: A(D + 0.3, 0.2, "grip", { side: 1, at: [-44, -6], ha: -0.1, tip: 0.3, elb: [-1, 0.3] }), armR: A(D - 0.3, PI - 0.2, "relax", { side: -1, at: [34, -4], ha: D - 0.2, tip: 0.5, elb: [1, 0.3] }), ...SIT4 })) },
});
// ---- dad62 (her dad). doorOpen: in the doorway, the screen-left hand flat on the door edge (pts.door), a folded newspaper in the other
//   hand (pts.news); stern (eyebrow / judge). armchairTalk: seated in his armchair (pts.seat), 2 frames of animated baseball talk
//   (a pointing "and then!" / an open hand up); delighted / excited.
Object.assign(POSE_DEF, {
  doorOpen: { ...V8, turn: 0.12, spine: 0.0, shrug: 3, head: { tilt: -0.05, turn: 0.22 }, look: 0.35,
    hold8: [{ kind: "news", by: "R", d: 0.5, rot: D - 0.25, dy: 6, pt: "news" }, { kind: "anchor", by: "L", d: 0.9, pt: "door" }],
    armL: A(PI, U, "flat", { side: 1, at: [-104, 86], ha: U - 0.1, tip: 0.3, elb: [-0.3, 1] }),
    armR: A(D - 0.12, D - 0.02, "grip", { side: 1, ha: D - 0.1 }), legL: G(D + 0.08, D + 0.02, { dir: -1 }), legR: G(D - 0.1, D - 0.03) },
  armchairTalk: { ...V8, sit: true, armsOver: true, frames: [0, 1].map((i) => ({ spine: -0.05, shrug: 4, head: { tilt: i ? 0.1 : -0.06, turn: 0.25, dy: 0 }, look: 0.6,
    armL: A(D + 0.3, 0.2, "relax", { side: 1, at: [-44, 14], ha: 0.7, tip: 0.4, elb: [-1, 0.2] }),
    armR: i ? A(-0.6, -1.2, "open", { side: -1, at: [74, 128], ha: -1.1, tip: 0.3, elb: [1, 0.9] }) : A(-0.3, -0.8, "point", { side: -1, at: [80, 108], ha: -0.7, tip: 0.3, elb: [1, 0.9] }), ...SIT4 })) },
});
// ---- crush62: stairsWave (standing, knees together, a small shy wave at shoulder height, the other hand at the waist; 2 frames).
Object.assign(POSE_DEF, {
  stairsWave: { ...V8, frames: [0, 1].map((i) => ({ spine: 0.03, shrug: 5, head: { tilt: 0.1, turn: 0.15 }, look: 0.5,
    armL: A(D + 0.3, -0.3, "relax", { side: 1, at: [-4, 44], ha: 0.2, tip: 0.3, elb: [-1, 0.4] }),
    armR: A(D - 0.2, U, "wave", { side: -1, at: [44, 112 + i * 2], ha: U + 0.3 - i * 0.4, tip: 0.3, elb: [1, 0.6] }),
    legL: G(D + 0.04, D + 0.02, { dir: -1 }), legR: G(D - 0.03, D + 0.05) })) },
});
// ---- the 1986 classroom (school desk contract like writeNote: pts.seat, pts.desk = desk top; the desk is 3D). teenX: deskWrite (pencil
//   in the screen-left hand, pts.pen = the point; frame 0 eyes on the paper, frame 1 a sideways glance to screen-right), deskPass (2
//   frames: the folded note handed out to screen-right, pts.note), deskHope (fists under the chin, looking to screen-right), sink (2
//   frames: sliding down under the desk, hands on the burning cheeks). crushX: deskRead (the open note held up in front, text toward
//   the viewer, the pencil hovering over YES: pts.note, pts.pencil = the point), deskBlush (both hands over the red face).
const SEAT8 = { v3: true, v4: true, v6: true, v7: true, v8: true, sit: true };
Object.assign(POSE_DEF, {
  deskWrite: { ...SEAT8, v5: true, prop5: "pencil", writer: "L", frames: [
    { eyesDown: true, look: -0.3, spine: 0.03, shrug: 6, head: { tilt: -0.16, dy: 4, turn: -0.1 }, armL: WRITE_L([-40, -16], 0.15), armR: FLAT_R([44, -1]), ...SIT4 },
    { look: 1, spine: 0.03, shrug: 6, head: { tilt: 0.04, dy: 3, turn: 0.3 }, armL: WRITE_L([-38, -16], 0.12), armR: FLAT_R([44, -1]), ...SIT4 },
  ] },
  deskPass: { ...SEAT8, turn: 0.25, look: 0.9, frames: [0, 1].map((i) => ({ spine: 0.05 + i * 0.05, shrug: 5, head: { tilt: 0.04, turn: 0.32 },
    hold8: { kind: "noteFold", by: "R", d: 0.9, dy: -6, rot: 0.2, size: 36, pt: "note" },
    armL: FLAT_L([-30, -1]), armR: A(0.2, -0.1, "grip", { side: -1, at: [70 + i * 30, 58 - i * 4], ha: -0.05, tip: 0.3, elb: [1, 0.3], stretch: true }), ...SIT4 })) },
  deskHope: { ...SEAT8, armsOver: true, spine: 0.04, shrug: 6, head: { tilt: 0.14, turn: 0.25, dy: 2 }, look: 0.9,
    armL: A(D + 0.3, U, "fist", { side: 1, at: "mouth", off: [-0.2, 0.78], ha: U + 0.5, tip: 0.3, elb: [-1, 0.8] }),
    armR: A(D - 0.3, U, "fist", { side: -1, at: "mouth", off: [0.2, 0.78], ha: U - 0.5, tip: 0.3, elb: [1, 0.8] }), ...SIT4 },
  sink: { ...SEAT8, armsOver: true, frames: [0, 1].map((i) => ({ sink8: 26 + i * 34, spine: 0.06 * (i ? -1 : 1), shrug: 10, head: { tilt: 0.1, dy: 2 }, look: 0,
    armL: A(D + 0.3, U, "flat", { side: 1, at: "mouth", off: [-0.72, -0.05], ha: U + 0.25, tip: 0.7, elb: [-1, 0.5] }),
    armR: A(D - 0.3, U, "flat", { side: -1, at: "mouth", off: [0.72, -0.05], ha: U - 0.25, tip: 0.7, elb: [1, 0.5] }), ...SIT4 })) },
  deskRead: { ...SEAT8, eyesDown: true, frames: [0, 1].map((i) => ({ spine: 0.02, shrug: 5, head: { tilt: 0.06, dy: 4 }, look: -0.1,
    hold8: [{ kind: "noteOpen", torso: [4, 52], rot: 0.03, w: 96, h: 78, pt: "note" }, { kind: "pencil", by: "L", d: 0.45, rot: PI - 0.95, len: 62, tipK: 0.6, pt: "pencil" }],
    armR: A(D - 0.3, PI + 0.2, "grip", { side: -1, at: [54, 52], ha: PI - 0.1, tip: 0.25, elb: [1, 0.4] }),
    armL: A(D + 0.3, -0.2, "grip", { side: 1, at: [-58 + i * 2, 8 + i * 4], ha: -0.95, tip: 0.2, elb: [-1, 0.3] }), ...SIT4 })) },
  deskBlush: { ...SEAT8, armsOver: true, spine: 0.03, shrug: 8, head: { tilt: 0.12, dy: 3 }, look: 0.4,
    armL: A(D + 0.3, U, "flat", { side: 1, at: "mouth", off: [-0.42, -0.12], ha: U + 0.2, tip: 0.75, elb: [-1, 0.6] }),
    armR: A(D - 0.3, U, "flat", { side: -1, at: "mouth", off: [0.42, -0.12], ha: U - 0.2, tip: 0.75, elb: [1, 0.6] }), ...SIT4 },
});
// ---- teach85 (outfit teacher1985). snatchNote: frame 0 = the screen-left hand swoops down to a desk at her screen-left and grabs
//   the open note (pts.note, speed lines), frame 1 = the note pulled up beside her shoulder. readNote: standing, the note held up in
//   the screen-right hand at chin height (its BACK to us, the writing faintly shows through), reading glasses low on the nose, the
//   other fist on the hip; 2 frames = mouth shapes (reading aloud); deadpan / judge.
Object.assign(POSE_DEF, {
  snatchNote: { ...V8, armsOver: true, frames: [
    { spine: -0.16, shrug: 4, head: { tilt: -0.12, turn: -0.35, dy: 2 }, look: -0.8, eyesDown: true,
      hold8: [{ kind: "noteOpen", by: "L", d: 0.6, rot: -0.3, w: 58, h: 47, pt: "note" }, { kind: "swoosh", by: "L", d: 0.4, rot: PI - 0.7, layer: "top" }],
      armL: A(PI - 0.4, PI - 0.2, "grip", { side: -1, at: [-100, 30], ha: PI - 0.35, tip: 0.3, elb: [-1, -0.3], stretch: true }), armR: HIP_R, ...LEGS },
    { spine: 0.02, shrug: 4, head: { tilt: 0.0, turn: -0.15 }, look: -0.4,
      hold8: { kind: "noteOpen", by: "L", d: 0.5, dy: -14, rot: 0.12, w: 58, h: 47, pt: "note" },
      armL: A(D + 0.4, U, "grip", { side: 1, at: [-48, 116], ha: U - 0.1, tip: 0.3, elb: [-1, 0.6] }), armR: HIP_R, ...LEGS },
  ] },
  readNote: { ...V8, fx8: true, readers8: true, frames: [null, "talk7b"].map((m) => ({ mouth7: m, spine: -0.02, shrug: 3, head: { tilt: 0.05, turn: 0.18, dy: 1 }, look: 0.55, eyesDown: true,
    hold8: { kind: "noteOpen", by: "R", d: 0.55, dx: 24, dy: -24, rot: -0.03, w: 78, h: 64, back: true, pt: "note" },
    armR: A(D - 0.3, U, "grip", { side: -1, at: [62, 106], ha: U + 0.15, tip: 0.25, elb: [1, 0.7] }), armL: HIP_L, ...LEGS })) },
});
// ---- the classmates (any kid / teen id, seated at a desk, pts.seat / pts.desk): laughPoint = leaning back laughing, pointing to
//   screen-right with the screen-right hand, the other hand on the belly; 2 frames = the laugh bounce (flip the card to point left).
Object.assign(POSE_DEF, {
  laughPoint: { ...SEAT8, frames: [0, 1].map((i) => ({ spine: -0.08 + i * 0.05, shrug: 6 + i * 3, head: { tilt: -0.14 + i * 0.12, dy: i * 3, turn: 0.15 }, look: 0.6,
    armL: A(D + 0.3, 0.3, "flat", { side: 1, at: [-6, 34 - i * 3], ha: 0.1, tip: 0.6, elb: [-1, 0.3] }),
    armR: A(-0.1, -0.2, "point", { side: -1, at: [96, 98 - i * 6], ha: -0.12, tip: 0.2, elb: [1, 0.3], stretch: true }), ...SIT4 })) },
});
// ---- teenMill 2002 at the family PC (desk contract like crtSit: pts.desk = the desk top, pts.keys = the keyboard under the hands, face
//   in screen light): typeCRT (2 frames, typing, hopeful), despairCRT (hands clutching the head; despair / shock).
Object.assign(POSE_DEF, {
  typeCRT: { ...SEAT8, deskK: 0.36, eyesUp: true, frames: [0, 1].map((i) => ({ spine: 0.01, shrug: 3, head: { tilt: 0.02 - i * 0.02, dy: -6 }, look: 0,
    hold8: { kind: "anchor", by: "both", d: 0.8, pt: "keys" },
    armL: A(D + 0.3, 0, "flat", { side: 1, at4: "desk", off: [-24, -7 - i * 3], ha: D - 0.6, tip: 0.7, elb: [-1, 0.3] }),
    armR: A(D - 0.3, PI, "flat", { side: -1, at4: "desk", off: [24, -10 + i * 3], ha: D + 0.6, tip: 0.7, elb: [1, 0.3] }), ...SIT4 })) },
  despairCRT: { ...SEAT8, deskK: 0.36, armsOver: true, frames: [0, 1].map((i) => ({ spine: 0.02 * (i ? -1 : 1), shrug: 9, head: { tilt: i ? 0.08 : -0.08, dy: 2 }, look: 0,
    armL: A(PI + 0.6, -0.6, "open", { side: 1, at: "ear", off: [0.05, -0.55], ha: U + 0.6, tip: 0.6, elb: [-1, -0.2], stretch: true }),
    armR: A(-0.6, PI + 0.6, "open", { side: -1, at: "ear", off: [-0.05, -0.55], ha: U - 0.6, tip: 0.6, elb: [1, -0.2], stretch: true }), ...SIT4 })) },
});
// ---- mom02 2002: phoneEarChat (standing, our cordless handset at the ear in the screen-right hand, the other hand gesturing while she
//   chats happily, oblivious; 2 frames). Pair with chatty.
Object.assign(POSE_DEF, {
  phoneEarChat: { ...V8, armsOver: true, prop: "cordless", frames: [0, 1].map((i) => ({ spine: 0.03 - i * 0.03, shrug: 3, head: { tilt: 0.14 - i * 0.04, turn: -0.1 }, look: -0.4,
    armL: i ? A(D + 0.4, -0.6, "open", { side: 1, at: [-48, 70], ha: U - 0.6, tip: 0.4, elb: [-1, 0.6] }) : A(D + 0.5, 0.6, "fist", { side: 1, at: "hip", ha: 0.55, tip: 0.3, elb: [-1, -0.2] }),
    armR: A(D - 0.2, U, "grip", { side: -1, at: "ear", off: [0.02, 0.55], ha: U + 0.1, tip: 0.2, elb: [1, 0.9] }),
    legL: G(D + 0.1, D + 0.02, { dir: -1 }), legR: G(D - 0.04 - i * 0.04, D - 0.02) })) },
});
// ---- teenZ 2017 in bed (like bedScroll: soles line = the mattress, blanket over the lap: colors.blanket; pts.seat = the pelvis; the
//   phone's BACK to us, its screen lighting his face; pts.phone). bedPhone: sitting up against the pillows, the phone up near the face in
//   both hands, 2 frames = the thumbs typing (hopeful). bedCheck: 3 variants = 0 slumped sideways into the pillow, phone held up in
//   one hand; 1 head back, the phone face-down on the chest (staring at the ceiling); 2 hunched forward over the phone in the lap.
Object.assign(POSE_DEF, {
  bedPhone: { ...BED8, armsOver: true, eyesDown: true, frames: [0, 1].map((i) => ({ spine: -0.08, shrug: 4, head: { tilt: -0.06, dy: 4 }, look: 0,
    hold7: { kind: "phone", by: "both", d: 0.35, dy: -10, rot: -0.04, w: 40, h: 70, pt: "phone" },
    armL: ARM6L([-15, 48], -0.3, "grip", { tip: 0.4, ha: -0.5 + i * 0.25 }), armR: ARM6R([17, 48 + (i ? 0 : 3)], PI + 0.3, "grip", { tip: 0.4, ha: PI + 0.5 - i * 0.2 }) })) },
  bedCheck: { ...BED8, frames: [
    { spine: -0.3, shrug: 3, head: { rot: -0.58, dy: 10, turn: 0.1 }, look: 0.4,
      hold7: { kind: "phone", by: "R", d: 0.4, dy: -6, rot: -0.35, w: 40, h: 72, pt: "phone" },
      armL: ARM6L([-30, 30], 0.6, "relax", { tip: 0.5, ha: 1.2 }), armR: ARM6R([6, 104], PI + 0.3, "grip", { tip: 0.4, ha: -0.4 }) },
    { spine: -0.06, shrug: -2, head: { tilt: -0.3, dy: 12 }, look: 0, eyesUp: true,
      hold7: { kind: "phone", torso: [0, 56], rot: 0.05, w: 40, h: 72, glow: false, pt: "phone" },
      armL: ARM6L([-18, 50], -0.4, "flat", { tip: 0.5, ha: -0.2 }), armR: ARM6R([18, 44], PI + 0.4, "flat", { tip: 0.5, ha: PI + 0.2 }) },
    { eyesDown: true, spine: 0.1, shrug: 11, head: { tilt: 0.12, dy: 14 }, look: 0,
      hold7: { kind: "phone", by: "both", d: 0.35, dy: -4, rot: 0.08, w: 40, h: 72, pt: "phone" },
      armL: ARM6L([-12, 40], -0.4, "grip", { tip: 0.4, ha: -0.5 }), armR: ARM6R([14, 40], PI + 0.4, "grip", { tip: 0.4, ha: PI + 0.5 }) },
  ] },
});
const POSES8 = ["walkFlowers", "knock", "freeze", "sofaFlowers", "doorOpen", "armchairTalk", "stairsWave", "deskWrite", "deskPass", "deskHope", "sink", "deskRead", "deskBlush",
  "snatchNote", "readNote", "laughPoint", "typeCRT", "despairCRT", "phoneEarChat", "bedPhone", "bedCheck"];
for (const p of POSES8) { EXTRA_POSES.push(p); POSE_FRAMES[p] = POSE_DEF[p].frames ? POSE_DEF[p].frames.length : 1; }
Object.assign(POSE_FOOTPRINT, { walkFlowers: 0.42, knock: 0.36, freeze: 0.36, sofaFlowers: 0.44, doorOpen: 0.4, armchairTalk: 0.46, stairsWave: 0.32, deskWrite: 0.42, deskPass: 0.42,
  deskHope: 0.42, sink: 0.42, deskRead: 0.42, deskBlush: 0.42, snatchNote: 0.46, readNote: 0.36, laughPoint: 0.44, typeCRT: 0.42, despairCRT: 0.42, phoneEarChat: 0.34,
  bedPhone: 0.66, bedCheck: 0.66 });
// ==== VIDEO08 END

// ================================================================ contract
const CUR0 = { DET: 1, LW: LW0, SKIN: "#f0c6a0" };
export function drawExtra(g, opts = {}) {
  const id = PEOPLE[opts.id] ? opts.id : EXTRA_IDS[0], P = PEOPLE[id];
  const outfit = OUTFIT_DEF[opts.outfit] ? opts.outfit : "casual", pose = POSE_DEF[opts.pose] ? opts.pose : "stand";
  const S = poseOf(pose, opts.frame || 0), O = outfitFor(P, outfit, opts.colors);
  const ex0 = EXPR[opts.expr] || EXPR.neutral, ex = S.mouth7 ? { ...ex0, mouth: S.mouth7 } : ex0, s = ((opts.seed ?? (P.seedAs ? PEOPLE[P.seedAs].idx : P.idx) + 1) * 10) | 0; // seedAs: video 04 hair variants
  DET = opts.detail === 0 ? 0 : 1; LW = LW0 * (DET ? 1 : 1.18); SKIN = P.skin;
  const J = rig(P, S);
  const arms = J.arms.map((Ar, i) => ({ Ar, s: s + 400 + i * 40 })), back = arms.filter((a) => a.Ar.def.back), front = arms.filter((a) => !a.Ar.def.back);
  const order = (S.legOrder || ["L", "R"]).map((q) => J.legs[q === "L" ? 0 : 1]);
  g.save();
  g.lineJoin = "round"; g.lineCap = "round";
  try {
    CUR_V6 = !!S.v6;
    if (S.back) { drawBack(g, P, O, S, J, s); return; }
    const v3 = S.v3 ? (layer) => props3(g, layer, { P, O, S, J, s, ex }) : null; // video 03 props by layer
    const v4 = S.v4 ? (layer) => props4(g, layer, { P, O, S, J, s, ex }) : null; // video 04 props by layer
    const v5 = S.v5 ? (layer) => props5(g, layer, { P, O, S, J, s, ex }) : null; // video 05 props by layer
    const v6 = S.v6 ? (layer) => props6(g, layer, { P, O, S, J, s, ex }) : null; // video 06 props by layer
    const v7 = S.v7 ? (layer) => props7(g, layer, { P, O, S, J, s, ex }) : null; // video 07 props by layer
    const v8 = S.v8 ? (layer) => props8(g, layer, { P, O, S, J, s, ex }) : null; // video 08 props by layer
    if (v3) v3("back");
    if (v5) v5("back");
    if (v6) v6("back");
    if (v7) v7("back");
    if (v8) v8("back");
    drawHairBack(g, P, O, J, s + 500);
    for (const a of back) { drawArm(g, a.Ar, P, O, J, a.s); drawHand(g, a.Ar, P, O, J, a.s + 20); }
    for (const L of order) if (L.def.back) drawLeg(g, L, P, O, J, s + 600 + L.side * 30);
    if (v3) v3("mid");
    for (const L of order) if (!L.def.back && !L.def.over) drawLeg(g, L, P, O, J, s + 600 + L.side * 30);
    if (O.top === "dress") drawSkirt(g, P, O, J, s + 650);
    if (O.lower === "skirt") drawSkirt(g, P, { ...O, col: { ...O.col, dress: O.col.skirt } }, J, s + 650);
    const chin = add(J.neckTop, [Math.sin(J.head.rot), -Math.cos(J.head.rot)], 6);
    neck(g, chin, add(J.chest, J.up, 2), 17 * J.k * (P.neckW ?? 1), s + 680);
    drawTorso(g, P, O, J, s + 700);
    if (WAIST3[O.lower] || P.latchkey) waist3(g, P, O, J, s + 760);
    if (v4) v4("torso"); // video 04: the barber cape over the body
    if (v5) v5("torso");
    if (v6) v6("torso");
    for (const L of order) if (L.def.over) drawLeg(g, L, P, O, J, s + 600 + L.side * 30); // video 03: knees toward the camera
    if (S.prop === "decks") decks(g, s + 800, O.col);
    const head = () => drawHead(g, P, O, J, S, ex, s + 900, { look: opts.look, blink: opts.blink });
    if (S.armsOver) head();
    for (const a of front) drawArm(g, a.Ar, P, O, J, a.s);
    const R = J.arms[1];
    if (S.prop === "icedCoffee") icedCoffee(g, R.wr[0] - 14 * J.k, R.wr[1] - 8, s + 820, 1.3 * J.k);
    if (S.prop === "bigCoffee" && J.cup) icedCoffee(g, J.cup[0], J.cup[1], s + 820, J.cupZ);
    if (S.prop === "phone") phoneBack(g, R.wr[0] - 2, R.wr[1] - 20 * J.k, -0.12, s + 840);
    if (v3) v3("hand");
    if (v4) v4("hand");
    if (v5) v5("hand");
    if (v6) v6("hand");
    if (v7) v7("hand");
    if (v8) v8("hand");
    for (const a of front) drawHand(g, a.Ar, P, O, J, a.s + 20);
    if (v3) v3("afterHands");
    if (v4) v4("afterHands");
    if (v5) v5("afterHands");
    if (v6) v6("afterHands");
    if (v7) v7("afterHands");
    if (v8) v8("afterHands");
    if (S.prop === "tablet") { // held from behind: the tablet covers the fingers, the thumbs come over its top edge
      const tx = (J.arms[0].wr[0] + R.wr[0]) / 2, ty = (J.arms[0].wr[1] + R.wr[1]) / 2 + 2;
      tablet(g, tx, ty, s + 830);
      for (const side of [-1, 1]) hand(g, tx + side * 26, ty - 22, D + side * 0.2, 6, s + 835 + side, { kind: "relax", side: -side, color: O.mittens ? O.col.hat : SKIN });
    }
    if (!S.armsOver) head();
    if (v3) v3("top");
    if (v4) v4("top");
    if (v5) v5("top");
    if (v6) v6("top");
    if (v7) v7("top");
    if (v8) v8("top");
  } finally {
    g.restore();
    DET = CUR0.DET; LW = CUR0.LW; SKIN = CUR0.SKIN;
  }
}

/** sizes for the engine and the sheets: crown y (top of the head, no hat) and head box of this pose, ground contact y
 *  and the contact-shadow width (fraction of the cell width) */
export function extraInfo(id, pose = "stand", frame = 0) {
  const P = PEOPLE[id] || PEOPLE[EXTRA_IDS[0]], J = rig(P, poseOf(pose, frame));
  return { crownY: J.head.y - P.head.b, head: { cx: J.head.x, cy: J.head.y, r: P.head.b * 1.06 }, contactY: SOLE, footprint: POSE_FOOTPRINT[pose] ?? 0.34 };
}
/** the people's descriptions (for pickers) */
export const EXTRA_PEOPLE = Object.fromEntries(EXTRA_IDS.map((id) => [id, { sex: PEOPLE[id].sex, age: PEOPLE[id].age }]));

// ---- video 03: child / teen builds (KID factors) and natural heights: kh is solved so the standing crown sits at hgt
for (const id of EXTRA_IDS) {
  const P = PEOPLE[id];
  if (P.kid) for (const [key, v] of Object.entries(KID[P.kid])) if (P[key] === undefined) P[key] = v;
  if (P.hgt) {
    const want = SOLE - P.hgt / MPU0, S0 = poseOf("stand", 0), crownAt = (kh) => { P.kh = kh; return rig(P, S0).head.y - P.head.b; };
    const c1 = crownAt(0.5), c2 = crownAt(1);
    P.kh = 0.5 + ((want - c1) / (c2 - c1)) * 0.5;
  }
}
