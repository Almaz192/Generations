// inkcolor: "Ink & colour". The inkhatch line work, construction, poses and props, coloured with the caricature palette.
// System (so a sixth person can be drawn the same way):
//  - one warm ink, one heavy brush weight (LW) that swells toward the shadow side (bottom-right) and thins/breaks on
//    the light side (top-left); contours in 1-2 overshooting strokes, the odd pen gap or double re-stroke.
//  - flat local colours per person (COL), the key garment laid in like a marker that spills a hair past the line.
//  - ONE shading device, as in the caricature style: a hard flat shadow = the fill mixed 30% toward COOL, on the rim
//    the light (top-left) cannot reach (shape minus itself shifted toward the light). Necks sit fully in that tone.
//  - big irregular heads, nose = one brush line, dot eyes, eyebrows do the acting, age = wrinkles/hair/posture/props.
//  - hair rules: dark/brown hair = flat mass; greying hair = ink strands over the hair colour; white hair = cloud puffs.
//
// API (video 01): drawCharacter(g, gen, { expr, seed, blink, look, headDy, pose, prop, colors, mouth })
//   expr   EXPRS_ALL (per person: EXPRS[id]); blink 0 open .. 0.5 half .. 1 shut; look -1..1 head turn to screen-left/right
//   headDy px the head drops (nod); pose POSES[id]; prop PROPS[id][pose]; colors = overrides of COL[id] entries;
//   mouth  MOUTH_SHAPES ("closed" | "small" | "open" | "wide" | "o") replaces the expression's mouth (reaction flaps).
//   Unknown options are ignored; the defaults draw exactly the original sheet. seatY(gen, pose) = seat / floor contact y.
//   headBox(gen, { pose, headDy }) gives the head of that pose (headBox(gen) = the standing default).
import { rng, blob, wobble, smooth, resample, fill, stroke, outline, dab, flatShadow, mix, lerp, lerpP, movePts, rotPts, centroid, trace, CELL } from "../brush.js";

// ---------------------------------------------------------------- per-call options (set by drawCharacter)
// expr, blink 0..1, look -1..1 (head turn toward screen-left / right), headDy (nod), pose, prop, mouth override, jaw drop
let CUR = { expr: "neutral", blink: 0, look: 0, headDy: 0, pose: "default", prop: null, mouth: null, jaw: 0 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** (1-f)*A + f*B: returns A and B bit-exactly at f = 0 / 1 (keeps the default drawing identical) */
const mixv = (A, B, f) => (1 - f) * A + f * B;
/** how "far" a side (-1 screen-left, +1 screen-right) is for head turn t: 0 near ... 1 far (1/0 for every default) */
const farOf = (side, t) => clamp01((side * t) / 0.15);

export const meta = { id: "inkcolor", name: "Ink & colour", bg: "#f3e5c8" };

// ---------------------------------------------------------------- palette + weights (caricature palette)
const INK = "#2c1a12";                // warm dark ink
const PAPER = "#fbf5e6";              // eye whites, teeth
const MOUTH = "#5e1e22", TONGUE = "#d9655c", BLUSH = "#f07c6a";
const COOL = "#3e4d8c";               // the one shadow tint
const tone = (c, k = 0.3) => mix(c, COOL, k);
let SKIN = "#f0c6a0";                 // current person's skin (set in drawCharacter)
const COL = {
  alpha: { skin: "#f6c8a2", hair: "#7c4524", top: "#ff7f2a", pants: "#4f6db8", shoe: "#e5443a", sole: "#f7f2e6", sock: "#f7f2e6", prop: "#2fb5a5", prop2: "#ffd23a" },
  z: { skin: "#c98e68", hair: "#2e1f1c", top: "#b6a3e8", pants: "#7f9fcb", shoe: "#f4f0e6", sole: "#e0d9c8", prop: "#f28fb2" },
  millennial: { skin: "#f0c6a0", hair: "#8a5530", beard: "#7a4628", top: "#c88a3c", tee: "#ebe5d5", pants: "#56688f", shoe: "#f1ede2", sole: "#dcd3c1", sleeve: "#9a6a43", lid: "#f4efe3" },
  x: { skin: "#e2ad86", hair: "#5e2f2a", streak: "#bdb6b8", top: "#6a91c6", tee: "#efe7d7", pants: "#5c6585", shoe: "#6b3f26", sole: "#3a2a22", shades: "#3c3346" },
  boomer: { skin: "#f1bfa2", hair: "#e9e6df", brow: "#bdb7af", nose: "#eea08c", top: "#8fb6d9", tee: "#f3efe6", pants: "#bfa878", shoe: "#6d4a31", sole: "#3a2a22", belt: "#5a3a26", buckle: "#d8b45a", cane: "#86532f" },
};
const LW = 5.8;                       // contour weight (heavy brush)
const SOLE = CELL.sole;

// ---------------------------------------------------------------- small geometry helpers
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function nrm(P) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
}
function inside(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const coarse = (P) => { const k = Math.max(1, Math.floor(P.length / 90)); return P.filter((_, i) => i % k === 0); };
/** closed shape through control points; sharp = keep corners */
const shp = (ctrl, seed, wob = 0.9, sharp = false) => wobble(sharp ? resample(ctrl, true, 1.5) : smooth(ctrl, true, 1.5), wob, seed, true);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const P2 = (x, y) => [x, y];

// ---------------------------------------------------------------- ink primitives
/** open brush line */
const brush = (g, P, w, seed, taper = [0.3, 0.35], o = {}) => stroke(g, P, { w, taper, tip: 0.07, jit: 0.26, seed, color: INK, ...o });

/** closed contour: 1-2 overshooting strokes, heavier toward the shadow; optional pen gap on the light side and a
 *  thin double re-stroke on the heavy side (what a real pen leaves behind) */
function ink(g, P, o = {}) {
  const { w = LW, seed = 1, heavy = 0.7, k = 0.62, gap = 0, dbl = 0, pieces = 2, gapAt = -2.3, color = INK } = o;
  const Pr = resample(P, true, 1.2), n = Pr.length, [cx, cy] = centroid(Pr);
  const angOf = (p) => Math.atan2(p[1] - cy, p[0] - cx);
  const press = (s, p) => 1 + k * Math.cos(angOf(p) - heavy);
  const nearest = (a) => { let bi = 0, bd = 9; Pr.forEach((p, i) => { const d = Math.abs(angDiff(angOf(p), a)); if (d < bd) { bd = d; bi = i; } }); return bi; };
  if (gap > 0) {
    const bi = nearest(gapAt), gl = Math.max(3, Math.floor(gap * n)), Q = [];
    for (let i = Math.ceil(gl / 2); i < n - Math.floor(gl / 2) + Math.floor(n * 0.03); i++) Q.push(Pr[(bi + i) % n]);
    stroke(g, Q, { w, taper: [0.07, 0.09], tip: 0.08, jit: 0.22, seed, press, color, smooth: false });
  } else {
    outline(g, Pr, { w, seed, heavy, k, pieces, over: 0.07, color, jit: 0.22 });
  }
  if (dbl > 0) {
    const len = Math.floor(dbl * n), st = nearest(heavy + 0.5) - Math.floor(len / 2), Q = [];
    for (let i = 0; i < len; i++) {
      const p = Pr[((st + i) % n + n) % n], dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1;
      const off = w * (0.55 + 0.35 * Math.sin((i / len) * Math.PI));
      Q.push([p[0] + (dx / l) * off, p[1] + (dy / l) * off]);
    }
    stroke(g, Q, { w: w * 0.32, taper: [0.35, 0.4], tip: 0.05, seed: seed + 9, color, smooth: false });
  }
}

/** the one shadow: hard flat tone (fill mixed toward COOL) on the rim away from the light; s = depth */
function shade(g, P, o = {}) {
  const c = o.color; if (!c) return;
  const s = o.s ?? 6;
  flatShadow(g, P, tone(c, o.k ?? 0.3), -0.75 * s, -s);
}

/** flat fill; for the key garment a marker wash that spills a hair past the line on the shadow side */
function paint(g, P, color, seed, wash = false) {
  if (wash) {
    const r = rng(seed * 1.7 + 3);
    fill(g, wobble(P, 0.7, seed + 0.37, true), color, 0.8 + r() * 0.6, 0.7 + r() * 0.5);
  }
  fill(g, P, color);
}

/** left/right sides of a tube along a path with widths per control point */
function sides(path, widths) {
  const C = smooth(path, false, 1.5), n = C.length, N = nrm(C);
  const cl = [0]; for (let i = 1; i < path.length; i++) cl.push(cl[i - 1] + dist(path[i - 1], path[i]));
  const cc = [0]; for (let i = 1; i < n; i++) cc.push(cc[i - 1] + dist(C[i - 1], C[i]));
  const T = cl[cl.length - 1] || 1, L = cc[n - 1] || 1;
  const wAt = (s) => {
    const x = s * T; let i = 0;
    while (i < cl.length - 2 && cl[i + 1] < x) i++;
    const t = Math.max(0, Math.min(1, (x - cl[i]) / ((cl[i + 1] - cl[i]) || 1)));
    return lerp(widths[i], widths[i + 1], t);
  };
  const A = [], B = [];
  C.forEach((p, i) => { const h = wAt(cc[i] / L) / 2; A.push([p[0] + N[i][0] * h, p[1] + N[i][1] * h]); B.push([p[0] - N[i][0] * h, p[1] - N[i][1] * h]); });
  return { A, B, C };
}

/** a sleeve / limb in front of the body: filled tube, flat shadow, two open side lines, cuff line (no line at the root) */
function limb(g, path, widths, o = {}) {
  const { color = PAPER, seed = 1, w = LW * 0.8, cuff = true, wash = false, shadeIt = true, extra = null } = o;
  const { A, B } = sides(path, widths);
  const poly = [...A, ...B.slice().reverse()];
  paint(g, poly, color, seed, wash);
  if (shadeIt) shade(g, poly, { color, s: 5 });
  const ax = A.reduce((s, p) => s + p[0] + p[1] * 0.3, 0), bx = B.reduce((s, p) => s + p[0] + p[1] * 0.3, 0), hA = ax > bx;
  brush(g, A, w * (hA ? 1.25 : 0.75), seed + 2, [0.14, 0.12]);
  brush(g, B, w * (hA ? 0.75 : 1.25), seed + 3, [0.14, 0.12]);
  if (cuff) {
    const a = A[A.length - 1], b = B[B.length - 1], m = lerpP(a, b, 0.5), tdir = [path[path.length - 1][0] - path[path.length - 2][0], path[path.length - 1][1] - path[path.length - 2][1]], tl = Math.hypot(...tdir) || 1;
    brush(g, [a, [m[0] + (tdir[0] / tl) * 2.5, m[1] + (tdir[1] / tl) * 2.5], b], w * 0.85, seed + 4, [0.2, 0.2]);
  }
  return poly;
}

/** trousers / shorts: one closed shape from two leg paths (down the outer side, up the inner side, crotch, ...) */
function pants(g, L, R, wL, wR, o = {}) {
  const { color = "#bfa878", seed = 1, crotchY, wash = false } = o;
  const a = sides(L, wL), b = sides(R, wR);
  const lIn = a.B.filter((p) => p[1] > crotchY + 2), rIn = b.A.filter((p) => p[1] > crotchY + 2);
  const crotch = [(L[0][0] + R[0][0]) / 2 + 1, crotchY];
  const poly = [...a.A, ...lIn.slice().reverse(), crotch, ...rIn, ...b.B.slice().reverse()];
  const P = wobble(resample(poly, true, 1.5), 0.6, seed, true);
  paint(g, P, color, seed, wash);
  shade(g, P, { color, s: 5 });
  ink(g, P, { w: LW * 0.92, seed: seed + 2 });
  // crease / fold marks at the knees
  for (const [leg, ww] of [[a, wL], [b, wR]]) {
    const k = Math.floor(leg.C.length * 0.55), p = leg.C[k];
    brush(g, [[p[0] - 3, p[1] - 3], [p[0] + 2, p[1] + 1]], 1.7, seed + 5 + k, [0.4, 0.4]);
  }
  return P;
}

/** mitten hand: ang = direction wrist -> fingertips, s = size, thumb on side (+1/-1) */
function hand(g, x, y, ang, s, seed, o = {}) {
  const { side = 1, kind = "relax", color = SKIN } = o;
  const shapes = {
    relax: [[-0.1, -0.42], [0.4, -0.5], [0.9, -0.42], [1.14, -0.14], [1.12, 0.12], [0.92, 0.32], [0.62, 0.38], [0.52, 0.66], [0.32, 0.72], [0.18, 0.5], [-0.1, 0.42]],
    fist: [[-0.1, -0.45], [0.35, -0.55], [0.75, -0.45], [0.88, -0.1], [0.8, 0.3], [0.55, 0.52], [0.25, 0.6], [0.05, 0.5], [-0.1, 0.35]],
    grip: [[-0.1, -0.44], [0.4, -0.52], [0.78, -0.4], [0.9, -0.05], [0.82, 0.3], [0.62, 0.42], [0.66, 0.72], [0.46, 0.8], [0.2, 0.56], [-0.1, 0.42]],
    // video 01: flat open hand (palm up / presenting), spread waving hand, pointing hand (index finger out)
    open: [[-0.1, -0.4], [0.45, -0.5], [0.95, -0.48], [1.35, -0.36], [1.52, -0.12], [1.5, 0.12], [1.3, 0.3], [0.85, 0.38], [0.62, 0.42], [0.7, 0.68], [0.62, 0.9], [0.42, 0.86], [0.22, 0.56], [-0.1, 0.44]],
    wave: [[-0.1, -0.42], [0.5, -0.55], [1.0, -0.72], [1.3, -0.62], [1.48, -0.3], [1.56, 0.0], [1.48, 0.3], [1.25, 0.5], [0.85, 0.46], [0.8, 0.72], [0.66, 0.98], [0.44, 0.92], [0.24, 0.58], [-0.1, 0.44]],
    point: [[-0.1, -0.45], [0.35, -0.55], [0.75, -0.45], [0.88, -0.1], [0.8, 0.3], [0.55, 0.52], [0.25, 0.6], [0.05, 0.5], [-0.1, 0.35]],
  };
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (u, v) => [x + (u * ca - v * side * sa) * s, y + (u * sa + v * side * ca) * s];
  if (kind === "point") { // the index finger first, the fist over its root
    const Fp = wobble(smooth([[0.45, 0.0], [1.25, -0.03], [1.62, 0.04], [1.7, 0.2], [1.58, 0.34], [1.2, 0.36], [0.45, 0.4]].map(([u, v]) => at(u, v)), true, 1), 0.3, seed + 3, true);
    fill(g, Fp, color); ink(g, Fp, { w: LW * 0.56, seed: seed + 4, pieces: 1, k: 0.5 });
  }
  const S = wobble(smooth((shapes[kind] || shapes.relax).map(([u, v]) => at(u, v)), true, 1), 0.35, seed, true);
  if (o.cast) fill(g, movePts(S, o.cast[0], o.cast[1]), tone(color)); // flat shadow the hand casts on the face
  fill(g, S, color);
  ink(g, S, { w: LW * 0.62, seed, pieces: 1, k: 0.5 });
  if (kind === "relax") {
    brush(g, [at(1.0, -0.06), at(0.66, -0.1)], 1.5, seed + 1, [0.3, 0.5]);
    brush(g, [at(0.94, 0.16), at(0.68, 0.14)], 1.4, seed + 2, [0.3, 0.5]);
  } else if (kind === "fist" || kind === "grip") {
    brush(g, [at(0.78, -0.2), at(0.5, -0.22)], 1.5, seed + 1, [0.3, 0.5]);
    brush(g, [at(0.8, 0.08), at(0.52, 0.06)], 1.4, seed + 2, [0.3, 0.5]);
  } else if (kind === "point") {
    brush(g, [at(0.78, -0.24), at(0.5, -0.26)], 1.5, seed + 1, [0.3, 0.5]);
  } else if (kind === "open") {
    brush(g, [at(1.36, -0.2), at(0.95, -0.22)], 1.4, seed + 1, [0.3, 0.5]);
    brush(g, [at(1.45, 0.02), at(1.0, 0.02)], 1.4, seed + 2, [0.3, 0.5]);
    brush(g, [at(1.32, 0.2), at(0.98, 0.22)], 1.3, seed + 3, [0.3, 0.5]);
  } else if (kind === "wave") {
    brush(g, [at(1.34, -0.5), at(1.0, -0.36)], 1.5, seed + 1, [0.2, 0.5]);
    brush(g, [at(1.53, -0.15), at(1.08, -0.12)], 1.5, seed + 2, [0.2, 0.5]);
    brush(g, [at(1.47, 0.18), at(1.06, 0.16)], 1.4, seed + 3, [0.2, 0.5]);
  }
}

/** big open hand with separate spread fingers (facepalm): palm + 4 fingers + thumb, outlined as one union
 *  (every piece inked at double width, then all filled), with the flat shadow it casts. thumb on side (+1/-1) */
function bigHand(g, x, y, ang, s, seed, o = {}) {
  const { side = 1, color = SKIN, cast = null } = o, ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (u, v) => [x + (u * ca - v * side * sa) * s, y + (u * sa + v * side * ca) * s];
  const piece = (u, v, a, len, wd, k) => { // capsule from (u, v) along local angle a
    const [cx, cy] = at(u + Math.cos(a) * len / 2, v + Math.sin(a) * len / 2);
    return blob(cx, cy, (len / 2) * s, (wd / 2) * s, { nTop: 2.3, nBot: 2.3, rot: ang + a * side, wob: 0.06, seed: seed + k, n: 48 });
  };
  const parts = [
    blob(...at(0.42, 0.04), 0.52 * s, 0.54 * s, { nTop: 2.4, nBot: 2.2, rot: ang, wob: 0.04, seed, n: 60 }),
    piece(0.78, 0.36, 0.3, 0.74, 0.25, 1), piece(0.84, 0.1, 0.08, 0.84, 0.26, 2),
    piece(0.82, -0.16, -0.1, 0.78, 0.25, 3), piece(0.72, -0.4, -0.32, 0.6, 0.23, 4),
    piece(0.3, 0.42, 1.05, 0.62, 0.27, 5),
  ];
  if (cast) for (const P of parts) fill(g, movePts(P, cast[0], cast[1]), tone(color));
  parts.forEach((P, i) => ink(g, P, { w: LW * 1.05, seed: seed + 10 + i, pieces: 1, k: 0.5 }));
  for (const P of parts) fill(g, P, color);
  brush(g, [at(0.62, 0.3), at(0.7, 0.05), at(0.66, -0.25)], 1.5, seed + 20, [0.3, 0.3]); // knuckle crease
}

/** shoe at ankle x, toe pointing dir (-1/+1). kinds: sneaker, chunky, boot, loafer */
function shoe(g, ax, dir, o = {}) {
  const { tip = 0 } = o;
  if (tip) { // heel lifted: rotate the whole shoe about its toe
    const tx = ax + dir * 0.66 * (o.len || 32), ty = o.y || SOLE;
    g.save(); g.translate(tx, ty); g.rotate(-dir * tip); g.translate(-tx, -ty);
    shoe(g, ax, dir, { ...o, tip: 0 });
    g.restore();
    return;
  }
  const { len = 32, h = 16, kind = "sneaker", seed = 1, color = PAPER, sole: soleC = "#e0d9c8", y = SOLE, lift = 0 } = o;
  const X = (u) => ax + dir * u * len;
  const sole = kind === "chunky" ? 7 : kind === "boot" ? 4.5 : kind === "loafer" ? 3 : 4.5;
  const top = kind === "boot" ? h * 2.1 : h;
  const ctrl = [
    [X(-0.36), y - 1 - lift], [X(0.1), y + 0.5], [X(0.62), y - 0.5], [X(0.74), y - h * 0.38], [X(0.6), y - h * 0.72],
    [X(0.28), y - h * 0.9], [X(0.02), y - top], [X(-0.3), y - top * 0.98], [X(-0.4), y - h * 0.55],
  ];
  const P = shp(ctrl, seed, 0.5);
  fill(g, P, color);
  shade(g, P, { color, s: 3 });
  // sole band
  const S = shp([[X(-0.38), y + 0.5], [X(0.66), y + 0.5], [X(0.72), y - sole], [X(-0.38), y - sole]], seed + 2, 0.3, true);
  fill(g, S, soleC); brush(g, [[X(-0.36), y - sole], [X(0.7), y - sole - 0.5]], 2.2, seed + 3, [0.1, 0.2]);
  ink(g, P, { w: LW * 0.78, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
  if (kind === "sneaker" || kind === "chunky") {
    for (let i = 0; i < 3; i++) brush(g, [[X(0.02 + i * 0.12), y - h * (0.88 - i * 0.1)], [X(0.12 + i * 0.12), y - h * (0.72 - i * 0.1)]], 1.6, seed + 5 + i, [0.3, 0.3]);
  }
}

// ---------------------------------------------------------------- head + face
function bulge(P, cx, cy, ang, width, amt) {
  return P.map(([x, y]) => {
    const a = Math.atan2(y - cy, x - cx), d = angDiff(a, ang), k = Math.exp(-(d * d) / (2 * width * width)) * amt, l = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / l) * k, y + ((y - cy) / l) * k];
  });
}
function headShape(H, shock, seed) {
  let P = blob(H.x, H.y, H.a, H.b, { nTop: H.nTop, nBot: H.nBot, egg: H.egg || 0, asym: H.asym || 0, wob: 0.02, seed: seed + 0.11 });
  for (const [ang, wd, amt] of H.bumps || []) P = bulge(P, H.x, H.y, ang, wd, amt);
  if (shock) P = P.map(([x, y]) => [x, y > H.y + H.b * 0.2 ? H.y + H.b * 0.2 + (y - H.y - H.b * 0.2) * (H.jaw ?? 1.13) : y]);
  else if (CUR.jaw) { // partial jaw drop (laughing / giant grin)
    const j = 1 + ((H.jaw ?? 1.13) - 1) * CUR.jaw;
    P = P.map(([x, y]) => [x, y > H.y + H.b * 0.2 ? H.y + H.b * 0.2 + (y - H.y - H.b * 0.2) * j : y]);
  }
  return P;
}
/** head turn: the person's own 3/4 turn plus the `look` option (features slide ~18% of the head width at |look| = 1) */
const turnOf = (H) => {
  const t = H.turn + 0.65 * (CUR.look || 0), a = Math.abs(t), m = (H.turnMax ?? 0.7) - 0.2;
  return a <= m ? t : Math.sign(t) * (m + 0.2 * Math.tanh((a - m) / 0.2)); // soft limit: features stay inside the head
};
function ears(g, H, E, seed) {
  const t = turnOf(H);
  for (const side of [-1, 1]) {
    const f = farOf(side, t), hide = clamp01((side * t - 0.4) / 0.5), show = clamp01((-side * t - 0.4) / 0.5);
    const x = H.x + side * H.a * (mixv(0.96, 0.9, f) - 0.1 * hide + 0.03 * show), y = H.y + H.b * (E.y ?? 0.08);
    const P = blob(x + side * E.rx * 0.45, y, E.rx * (mixv(1, 0.85, f) - 0.3 * hide), E.ry, { seed: seed + side * 3.1, wob: 0.05, nTop: 2.2, nBot: 1.7, rot: side * 0.18 });
    fill(g, P, SKIN);
    shade(g, P, { color: SKIN, s: 2.5 });
    ink(g, P, { w: LW * 0.72, seed: seed + side * 5.3, pieces: 1 });
    brush(g, [[x + side * E.rx * 0.85, y - E.ry * 0.55], [x + side * E.rx * 0.25, y - E.ry * 0.15], [x + side * E.rx * 0.35, y + E.ry * 0.3], [x + side * E.rx * 0.75, y + E.ry * 0.5]], 2.4, seed + side * 7, [0.3, 0.4]);
  }
}

function faceFrame(C, seed) {
  const H = C.H, F = C.F, r = rng(seed * 13 + 7);
  const t = turnOf(H), d = t >= 0 ? 1 : -1, d0 = H.turn >= 0 ? 1 : -1;
  // dd: continuous facing direction (= d for every default turn); used where a hard flip would jump mid-turn
  const dd = d * Math.min(1, Math.abs(t) / 0.15);
  const fx = H.x + t * H.a * 0.55, ey = H.y + F.eyeY * H.b, es = F.es * H.a, at = Math.abs(t);
  const E = [-1, 1].map((side) => {
    const f = farOf(side, t);
    return { side, far: f > 0.5, f, x: fx + side * es * mixv(1 + at * 0.18, 1 - at * 0.5, f), y: ey + (side < 0 ? 0.9 : -0.7) + (r() - 0.5), k: mixv(1.06, 0.88, f) };
  });
  // sq(side): how much a side of the face is squeezed by the look, relative to the person's own turn (1 by default)
  const at0 = Math.abs(H.turn), spread = (side, tt, aa) => mixv(1 + aa * 0.18, 1 - aa * 0.5, farOf(side, tt));
  const sq = (side) => spread(side, t, at) / spread(side, H.turn, at0);
  return { H, F, t, d, dd, d0, fx, ey, es, E, mx: fx + dd * H.a * 0.04, my: H.y + F.mouthY * H.b, r, ex: EXPR[CUR.expr] || EXPR.neutral, f: (side) => farOf(side, t), sq };
}

function eyes(g, X, seed, shock) {
  const { F, E, H } = X;
  if (!shock && ((X.ex.eyes && X.ex.eyes !== "dot") || X.ex.squint)) return eyesEx(g, X, seed, X.ex.eyes || "dot");
  for (const e of E) {
    const s = seed + e.side * 4.4;
    if (shock) {
      const rx = H.a * F.shockEye[0] * e.k, ry = H.a * F.shockEye[1] * e.k;
      const P = blob(e.x, e.y - 4, rx, ry, { seed: s, wob: 0.05, nTop: 2.1, nBot: 1.9, rot: e.side * 0.08 });
      fill(g, P, PAPER);
      ink(g, P, { w: LW * 0.62, seed: s + 1, pieces: 1, k: 0.5 });
      dab(g, e.x + X.dd * 1.2 - e.side * 0.6 + (CUR.look || 0) * 0.035 * H.a, e.y - 3.5, 2.5, 2.9, INK, s + 2);
    } else {
      const [rx, ry] = F.eye;
      dab(g, e.x, e.y, rx * e.k, ry * e.k, INK, s, e.side * 0.1);
      if (F.lid) { // heavy lid over the top of the eye
        const lw = rx * 2.2 * e.k, ly = e.y - ry * e.k * F.lid;
        g.save(); g.fillStyle = SKIN; g.fillRect(e.x - lw * 0.7, ly - 9, lw * 1.4, 9 - 0.2); g.restore();
        brush(g, [[e.x - lw * 0.62, ly + 1.2], [e.x, ly - 0.8], [e.x + lw * 0.62, ly + 1.4]], 2.8, s + 3, [0.25, 0.3]);
      }
      if (F.lash) brush(g, [[e.x + e.side * rx * 0.9, e.y - ry * 0.4], [e.x + e.side * (rx + 4), e.y - ry * 0.9]], 1.8, s + 5, [0.1, 0.6]);
    }
  }
  if (CUR.blink > 0) for (const e of E) { // blink: the lid comes down over the eye from wherever it rests
    const s = seed + e.side * 4.4;
    if (shock) lidOver(g, e, e.x, e.y - 4, H.a * F.shockEye[0] * e.k, H.a * F.shockEye[1] * e.k, CUR.blink, s + 6, { lash: F.lash, grow: 0 });
    else { const a0 = F.lid ? 0.47 : 0; lidOver(g, e, e.x, e.y, F.eye[0] * e.k, F.eye[1] * e.k, a0 + (1 - a0) * CUR.blink, s + 6, { lash: false, w: F.lid ? 2.8 : 2.5, grow: a0 }); } // the neutral eye keeps its own lash
  }
}

function brows(g, X, seed, shock) {
  const { F, E, H } = X, B = F.brow;
  for (const e of E) {
    const i = e.side < 0 ? 0 : 1, [lift, tilt] = (!shock && X.ex.brow && browOf(X, e.side)) || (shock ? B.shock[i] : B.neutral[i]);
    const len = B.len * H.a * mixv(1, 0.85, e.f), by = X.ey - B.y * H.b - lift;
    const inner = [e.x - e.side * len * 0.38, by - tilt], outer = [e.x + e.side * len * 0.62, by + tilt * 0.4 + (shock ? 3 : 0)];
    const mid = [lerp(inner[0], outer[0], 0.45), lerp(inner[1], outer[1], 0.45) - (shock ? 6 : X.ex.arch ?? (B.arch || 1.5))];
    if (B.bushy) {
      const P3 = e.side < 0 ? [outer, mid, inner] : [inner, mid, outer], tp = e.side < 0 ? [0.45, 0.08] : [0.08, 0.45];
      brush(g, P3, B.w + 2.6, seed + e.side * 9, tp);
      if (B.color) brush(g, P3, B.w - 1.4, seed + e.side * 9 + 1, tp, { color: B.color });
      for (let k = 0; k < 3; k++) { const p = lerpP(inner, outer, 0.2 + k * 0.3); brush(g, [[p[0], p[1] - 1], [p[0] + e.side * 3, p[1] - 6]], 1.6, seed + e.side * 9 + 2 + k, [0.1, 0.8]); }
    } else {
      brush(g, e.side < 0 ? [outer, mid, inner] : [inner, mid, outer], B.w * (shock ? 1.15 : 1), seed + e.side * 9, e.side < 0 ? [0.55, 0.12] : [0.12, 0.55]);
    }
  }
}

function nose(g, X, seed) {
  const { F, H, fx, ey, dd: d } = X, N = F.nose, L = N.len * H.b, o = N.out;
  const x = (u) => fx + d * u;
  noseFront(g, X, seed);
  if (N.kind === "button") {
    brush(g, [[x(1), ey + L * 0.55], [x(o + 3), ey + L * 0.85], [x(o), ey + L * 1.04], [x(-3), ey + L * 0.98]], 3.2, seed, [0.3, 0.35]);
    return;
  }
  if (N.kind === "bulb") {
    if (N.color) fill(g, blob(x(o * 0.62), ey + L * 0.9, o * 0.5, L * 0.24, { wob: 0.06, seed: seed + 5 }), N.color);
    brush(g, [[x(-1), ey - 4], [x(2), ey + L * 0.35], [x(o * 0.55), ey + L * 0.66], [x(o), ey + L * 0.8], [x(o * 1.02), ey + L * 1.0], [x(o * 0.6), ey + L * 1.1], [x(o * 0.15), ey + L * 1.06]], 3.8, seed, [0.25, 0.25]);
    brush(g, [[x(o * 0.15), ey + L * 1.06], [x(-o * 0.25), ey + L * 1.0], [x(-o * 0.35), ey + L * 0.9]], 2.6, seed + 1, [0.2, 0.5]);
    dab(g, x(o * 0.3), ey + L * 0.98, 2, 1.5, INK, seed + 2);
    return;
  }
  // "hook": one expressive line from the brow down the bridge, out to the tip and curling back under
  brush(g, [[x(-1), ey - 3], [x(1.5), ey + L * 0.45], [x(o), ey + L * 0.9], [x(o * 0.75), ey + L * 1.04], [x(-2), ey + L * 1.0]], 3.4, seed, [0.32, 0.28]);
  dab(g, x(o * 0.2), ey + L * 0.95, 1.6, 1.2, INK, seed + 2);
}

function mouth(g, X, seed, shock) {
  const { F, H, mx, my, d0: d } = X, k = F.mouthW * H.a, r = rng(seed + 31);
  if (CUR.mouth && MOUTHS[CUR.mouth]) return MOUTHS[CUR.mouth](g, X, seed);
  if (!shock && X.ex.mouth) return mouthEx(g, X, seed, X.ex.mouth);
  if (shock) { // per-person shock mouth: F.sm = { w, h, nTop, nBot, rot, teeth: top|both|bottom|none, gap }
    const S = F.sm || {}, w = k * (S.w ?? 0.95), h = H.b * (S.h ?? 0.36), cy = (S.y != null ? H.y + S.y * H.b : my) + h * 0.55, ry = h * 0.62;
    const P = blob(mx, cy, w * 0.62, ry, { nTop: S.nTop ?? 2.3, nBot: S.nBot ?? 1.8, rot: d * (S.rot ?? 0.07), seed: seed + 2, wob: 0.06 });
    fill(g, P, MOUTH);
    g.save(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    fill(g, blob(mx + d * 2, cy + ry * 0.85, w * 0.42, ry * 0.5, { seed: seed + 4, wob: 0.05 }), TONGUE);
    const tt = S.teeth ?? "top";
    if (tt === "top" || tt === "both") {
      const y1 = cy - ry + Math.min(7, ry * 0.4);
      fill(g, shp([[mx - w, cy - ry - 6], [mx + w, cy - ry - 6], [mx + w, y1 - 0.5], [mx - w, y1 + 0.8]], seed + 5, 0.4, true), PAPER);
      if (S.gap) fill(g, shp([[mx + d * 3, cy - ry - 4], [mx + d * 9, cy - ry - 4], [mx + d * 9, y1 + 2], [mx + d * 3, y1 + 2]], seed + 6, 0.3, true), MOUTH);
      brush(g, [[mx - w * 0.6, y1 + 0.5], [mx + w * 0.6, y1]], 1.4, seed + 7, [0.3, 0.3]);
    }
    if (tt === "bottom" || tt === "both") {
      const y2 = cy + ry - Math.min(6, ry * 0.35);
      fill(g, shp([[mx - w, y2 + 0.5], [mx + w, y2 - 0.5], [mx + w, cy + ry + 6], [mx - w, cy + ry + 6]], seed + 9, 0.4, true), PAPER);
      brush(g, [[mx - w * 0.6, y2], [mx + w * 0.6, y2 + 0.5]], 1.4, seed + 10, [0.3, 0.3]);
      if (tt === "bottom") for (const u of [-0.25, 0.2]) brush(g, [[mx + u * w, y2 + 1], [mx + u * w + 0.5, cy + ry]], 1.2, seed + 11 + u, [0.2, 0.2]);
    }
    g.restore();
    ink(g, P, { w: LW * 0.68, seed: seed + 8, pieces: 1, k: 0.55 });
    return;
  }
  const j = () => (r() - 0.5) * 1.6;
  switch (F.mouth) {
    case "grin": { // open toothy grin, gap tooth
      const P = shp([[mx - k * 0.55, my - 2 + j()], [mx, my - 1], [mx + k * 0.5, my - 4 + j()], [mx + k * 0.3, my + 6], [mx - k * 0.05, my + 8.5], [mx - k * 0.4, my + 4]], seed, 0.4);
      fill(g, P, MOUTH);
      g.save(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
      fill(g, shp([[mx - k, my - 8], [mx + k, my - 8], [mx + k, my + 2.6], [mx - k, my + 3.6]], seed + 1, 0.3, true), PAPER);
      fill(g, shp([[mx + d * 2, my - 4], [mx + d * 6.5, my - 4], [mx + d * 6.5, my + 4], [mx + d * 2, my + 4]], seed + 2, 0.2, true), MOUTH);
      g.restore();
      ink(g, P, { w: LW * 0.52, seed: seed + 3, pieces: 1, k: 0.6, heavy: 1.4 });
      brush(g, [[mx - k * 0.62, my - 0.5], [mx - k * 0.7, my - 4]], 1.8, seed + 4, [0.3, 0.5]); // cheek dimple
      break;
    }
    case "flat":
      brush(g, [[mx - k * 0.5, my + 1 + j()], [mx - k * 0.1, my - 0.4], [mx + k * 0.45, my + 1.8 + j()]], 3.0, seed, [0.3, 0.4]);
      brush(g, [[mx - k * 0.15, my + 6], [mx + k * 0.12, my + 6.4]], 1.8, seed + 1, [0.4, 0.4]);
      break;
    case "tired":
      brush(g, [[mx - k * 0.5, my + 0.5], [mx - k * 0.05, my + 1.8], [mx + k * 0.42, my - 1.6 + j()]], 3.0, seed, [0.3, 0.35]);
      break;
    case "smirk":
      brush(g, [[mx - d * k * 0.45, my + 2 + j()], [mx - d * k * 0.05, my + 1.6], [mx + d * k * 0.3, my - 0.6], [mx + d * k * 0.5, my - 5]], 3.2, seed, [0.25, 0.3]);
      brush(g, [[mx + d * k * 0.56, my - 7], [mx + d * k * 0.62, my - 2]], 1.8, seed + 1, [0.4, 0.4]);
      brush(g, [[mx - d * k * 0.1, my + 7.5], [mx + d * k * 0.14, my + 7.2]], 1.6, seed + 2, [0.4, 0.4]);
      break;
    case "purse":
      brush(g, [[mx - k * 0.45, my + 2.2], [mx - k * 0.05, my - 0.6], [mx + k * 0.4, my + 2.6 + j()]], 3.0, seed, [0.3, 0.35]);
      brush(g, [[mx - k * 0.2, my + 7], [mx + k * 0.05, my + 8], [mx + k * 0.25, my + 6.6]], 1.8, seed + 1, [0.4, 0.4]);
      break;
  }
}

/** caricature-style shock face (used for Gen Z): big near-touching round eyes with pinpoint pupils, brows with the inner
 *  ends shot up and arched, a tall egg mouth (top teeth + tongue) hung under the nose */
function caricShock(g, X, seed, Q, drawNose) {
  const { H, d0: d, dd, fx } = X, a = H.a, ey0 = H.y + Q.eyeY * H.b - 0.1 * a, E = [];
  for (const side of [-1, 1]) {
    const fr = X.f(side), r = mixv(0.28, 0.25, fr) * a;
    const ex = fx + side * (0.27 + mixv(0.02, 0, fr)) * a, ey = ey0 + (side > 0 ? -1.2 : 0.8);
    const P = blob(ex, ey, r, r * 1.07, { nTop: 2.1, nBot: 1.9, wob: 0.035, seed: seed + side, rot: side * 0.1 });
    fill(g, P, PAPER);
    dab(g, ex + dd * r * 0.08 + (CUR.look || 0) * 0.04 * a, ey + r * 0.06, 0.05 * a, 0.055 * a, INK, seed + 3 + side);
    ink(g, P, { w: LW * 0.6, seed: seed + 5 + side, pieces: 1, k: 0.5 });
    E.push({ ex, ey, rx: r, ry: r * 1.07, side });
  }
  if (CUR.blink > 0) for (const e of E) lidOver(g, e, e.ex, e.ey, e.rx, e.ry, CUR.blink, seed + 30 + e.side, { lash: true, grow: 0 });
  for (const e of E) {
    const side = e.side, inn = -0.12, out = 0.0, arch = 0.1;
    const by = e.ey - e.ry - 0.16 * a, xi = e.ex - side * e.rx * 0.45, xo = e.ex + side * (e.rx + 0.08 * a);
    const P3 = [[xi, by + inn * a], [lerp(xi, xo, 0.42), by + ((inn + out) / 2 - arch) * a], [xo, by + out * a]];
    brush(g, P3, Q.bw * a + 4, seed + 9 + side, [0.06, 0.38], { color: SKIN });
    brush(g, P3, Q.bw * a, seed + 9 + side, [0.08, 0.42]);
  }
  drawNose();
  if (CUR.mouth) { MOUTHS[CUR.mouth](g, X, seed + 20); return; }
  const noseBot = X.ey + X.F.nose.len * H.b * 1.05;
  const my = Math.max(H.y + 0.52 * H.b, noseBot + 0.14 * a), mx = X.mx, mw = Q.mw * a, mh = Q.mh * a, cy = my + mh * 0.75;
  const M = blob(mx, cy, mw, mh, { nTop: 2.3, nBot: 1.9, egg: -0.12, rot: d * 0.07, wob: 0.05, seed: seed + 20 });
  fill(g, M, MOUTH);
  g.save(); g.beginPath(); M.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  fill(g, blob(mx + d * mw * 0.15, cy + mh * 0.9, mw * 0.8, mh * 0.45, { wob: 0.05, seed: seed + 21 }), TONGUE);
  fill(g, blob(mx, cy - mh, mw * 1.2, mh * 0.32, { wob: 0.04, seed: seed + 22 }), PAPER);
  g.restore();
  ink(g, M, { w: LW * 0.62, seed: seed + 23, pieces: 1, k: 0.5 });
}

// ---------------------------------------------------------------- expressions (video 01 set)
// Brows do the acting. eyes: dot | smile | arc | half | narrow | droop | wet | coin | shades | peek.
// brow: [[lift, tilt] screen-left, [lift, tilt] screen-right] or { near, far } (near = the side turned toward the viewer);
// tilt > 0 lifts the inner end (worry), < 0 drops it (frown). jaw = fraction of the shock jaw drop.
const EXPR = {
  neutral: {},
  shock: {},
  laugh: { eyes: "arc", brow: [[8, 3.5], [9, 3]], arch: 4, mouth: "laugh", jaw: 0.55, tear: true },
  happy: { eyes: "smile", brow: [[9, 0.5], [10, 0]], arch: 4.5, mouth: "grin", jaw: 0.2 },
  smug: { eyes: "half", brow: { near: [11, 0.5], far: [0, -2.4] }, arch: 3.5, mouth: "smirk" },
  judge: { eyes: "narrow", brow: [[-1, -5], [0, -4.5]], arch: 0.4, mouth: "side" },
  cry: { eyes: "wet", brow: [[7, 7], [8, 6.5]], arch: 1.2, mouth: "wobble", tears: true },
  sad: { eyes: "droop", brow: [[4, 6], [5, 5.5]], arch: 0.6, mouth: "down" },
  confused: { eyes: "dot", squint: true, brow: { near: [13, 1.5], far: [-1.5, -4] }, arch: 3, mouth: "wavy", q: true },
  coin: { eyes: "coin", brow: [[13, 1], [14, 0.5]], arch: 5, mouth: "giant", jaw: 0.6 },
  cool: { eyes: "shades", brow: [[2, -1.2], [4, -0.6]], arch: 2, mouth: "dry" },
  shadesDown: { eyes: "peek", brow: { near: [8, 0.5], far: [0, -1.2] }, arch: 3, mouth: "tiny" },
};
export const EXPRS_ALL = Object.keys(EXPR);
/** which expressions each person needs for video 01 (any expression works on anyone; these are the tested ones) */
export const EXPRS = {
  alpha: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused", "coin"],
  z: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused"],
  millennial: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused"],
  x: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused", "cool", "shadesDown"],
  boomer: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused"],
};
const TEAR = "#9fd2ee", GOLD = "#ffd23a";

function browOf(X, side) {
  const b = X.ex.brow;
  if (Array.isArray(b)) return b[side < 0 ? 0 : 1];
  return side === -X.d0 ? b.near : b.far;
}

/** eyelid over an eye box (centre x, y; half size rx, ry): skin covers the eye from the top down to amt (0 open .. 1 shut),
 *  the lid edge is one brush line. tilt > 0 drops the outer end (sad), < 0 drops the inner end (cross). */
function lidOver(g, e, x, y, rx, ry, amt, seed, o = {}) {
  if (amt <= 0.02) { if (o.lash) brush(g, [[x + e.side * rx * 0.9, y - ry * 0.4], [x + e.side * (rx + 4), y - ry * 0.9]], 1.8, seed + 5, [0.1, 0.6]); return; }
  amt = Math.min(1, amt);
  const { tilt = 0, pad = 3.6 } = o;
  const gr = o.grow != null ? clamp01((amt - o.grow) / 0.12) : 1, lift = (1 - gr) * 3.5;
  const w = (o.w ?? 2.6) * (0.1 + 0.9 * gr); // a blink lid grows in from nothing (no pop on the first frame)
  const ly = y - ry * 1.08 + 2.06 * ry * amt, cur = lerp(-ry * 0.55, ry * 0.25, amt), ext = rx + 2.4, L = [];
  for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; L.push([x + u * ext, ly + cur * (1 - u * u) + tilt * u * e.side * 0.5]); }
  g.save(); trace(g, blob(x, y, rx + pad, ry + pad, { wob: 0, n: 40 })); g.clip();
  fill(g, [...movePts(L, 0, -lift), [x + ext + 4, y - ry - 24], [x - ext - 4, y - ry - 24]], SKIN);
  g.restore();
  brush(g, L, w, seed, [0.3, 0.35]);
  if (o.lash && !(o.grow > 0)) { const p = e.side > 0 ? L[6] : L[0]; brush(g, [[p[0] - e.side * 1.5, p[1] - 0.5], [p[0] + e.side * 3.5, p[1] - 3.2]], 1.8, seed + 5, [0.1, 0.6]); }
}
/** lower lid pushed up from below by amt (0..1 of the eye height); bow > 0 = cheek bulge (smiling) */
function lidUnder(g, e, x, y, rx, ry, amt, seed, o = {}) {
  const { bow = 0, w = 1.8, pad = 3.6 } = o;
  const ly = y + ry * 1.08 - 2.06 * ry * amt, ext = rx + 2.2, L = [];
  for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; L.push([x + u * ext, ly - bow * ry * (1 - u * u)]); }
  g.save(); trace(g, blob(x, y, rx + pad, ry + pad, { wob: 0, n: 40 })); g.clip();
  fill(g, [...L, [x + ext + 4, y + ry + 24], [x - ext - 4, y + ry + 24]], SKIN);
  g.restore();
  brush(g, L.slice(1, 6), w, seed, [0.35, 0.35]);
}
/** a brush tear drop: round body (radius r) with its tip pointing along ang */
function drop(g, x, y, r, ang, seed) {
  const P = [[x + Math.cos(ang) * r * 2.1, y + Math.sin(ang) * r * 2.1]];
  for (let i = 0; i <= 10; i++) { const t = ang + 0.75 + (i / 10) * (Math.PI * 2 - 1.5); P.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
  const S = wobble(smooth(P, true, 0.8), 0.25, seed, true);
  fill(g, S, TEAR);
  ink(g, S, { w: 1.7, seed: seed + 1, pieces: 1, k: 0.5 });
}
/** hand-drawn game coin (used for the coin eyes and the cheer spray). squash < 1 = seen edge-on while tumbling */
function coin(g, x, y, r, seed, o = {}) {
  const { squash = 1, rot = 0, w = LW * 0.5 } = o;
  const P = blob(x, y, r * squash, r, { wob: 0.05, seed, rot, nTop: 2.1, nBot: 1.9 });
  fill(g, P, GOLD); shade(g, P, { color: GOLD, s: Math.max(1.5, r * 0.22) });
  ink(g, P, { w, seed: seed + 1, pieces: 1, k: 0.5 });
  if (r * squash > 4.5) {
    const ring = blob(x, y, r * squash * 0.64, r * 0.66, { wob: 0.07, seed: seed + 2, rot, n: 40 });
    ink(g, ring, { w: Math.max(1.1, r * 0.12), seed: seed + 3, pieces: 1, k: 0.4, color: mix(GOLD, "#9a5a10", 0.65) });
    const c = Math.cos(rot), s2 = Math.sin(rot), h = r * 0.34;
    brush(g, [[x + s2 * h * 0.9 - c * 0.4, y - c * h], [x - s2 * h + c * 0.3, y + c * h]], Math.max(1.4, r * 0.2), seed + 4, [0.25, 0.25], { color: mix(GOLD, "#9a5a10", 0.75) });
  }
}

function eyesEx(g, X, seed, kind) {
  const { F, E, H, ex } = X, a = H.a, look = CUR.look || 0, fem = !!F.lash;
  if (kind === "shades" && !F.shades) kind = "half";
  for (const e of E) {
    const s = seed + e.side * 4.4, rx = F.eye[0] * e.k, ry = F.eye[1] * e.k, px = e.x + look * 0.035 * a;
    let amt0 = 0, lid = {}, box = [e.x, e.y, rx, ry];
    switch (kind) {
      case "dot":
        dab(g, px, e.y, rx, ry, INK, s, e.side * 0.1);
        amt0 = F.lid ? 0.47 : 0;
        if (ex.squint && e.side !== -X.d0) amt0 = Math.max(amt0, 0.36);
        lid = { w: 2.6 };
        break;
      case "smile": // happy: the cheeks push the lower lids up into a half-moon
        dab(g, px, e.y - 0.5, rx * 1.12, ry * 1.12, INK, s, e.side * 0.1);
        box = [e.x, e.y - 0.5, rx * 1.12, ry * 1.12];
        lidUnder(g, e, e.x, e.y - 0.5, rx * 1.12, ry * 1.12, 0.42, s + 2, { bow: 0.45, w: 2.2 });
        amt0 = F.lid ? 0.2 : 0;
        break;
      case "arc": { // laugh: squeezed shut into arcs, a crease at the outer corner
        const y0 = e.y + 0.5;
        brush(g, [[e.x - rx * 1.75, y0 + ry * 0.55], [e.x - rx * 0.7, y0 - ry * 0.55], [e.x + rx * 0.6, y0 - ry * 0.6], [e.x + rx * 1.75, y0 + ry * 0.5]], 3.6, s, [0.3, 0.3]);
        brush(g, [[e.x + e.side * (rx * 2.1 + 1), y0 + ry * 0.2], [e.x + e.side * (rx * 2.1 + 5), y0 - ry * 0.25]], 1.5, s + 1, [0.2, 0.6]);
        brush(g, [[e.x + e.side * (rx * 2.1 + 1), y0 + ry * 0.75], [e.x + e.side * (rx * 2.1 + 5), y0 + ry * 1.0]], 1.4, s + 2, [0.2, 0.6]);
        if (fem) brush(g, [[e.x + e.side * rx * 1.6, y0 + ry * 0.3], [e.x + e.side * (rx * 1.6 + 3.5), y0 - ry * 0.1]], 1.7, s + 3, [0.1, 0.6]);
        continue;
      }
      case "half": // smug: heavy lids half down
        dab(g, px, e.y, rx, ry, INK, s, e.side * 0.1);
        amt0 = 0.55; lid = { w: 3.0, tilt: -0.6 };
        break;
      case "narrow": // judging: lids down, lower lids up, inner ends pulled down
        dab(g, px, e.y, rx, ry * 0.95, INK, s, e.side * 0.1);
        lidUnder(g, e, e.x, e.y, rx, ry, 0.3, s + 2, { w: 1.6 });
        amt0 = 0.46; lid = { w: 3.0, tilt: -3 };
        break;
      case "droop": // sad: lids droop at the outer corners, eyes sink a little
        dab(g, px, e.y + 1, rx, ry, INK, s, e.side * 0.1);
        box = [e.x, e.y + 1, rx, ry];
        amt0 = 0.44; lid = { w: 2.6, tilt: 4 };
        break;
      case "wet": { // nearly crying: bigger eyes, water welling on the lower lid (flat tint, no gloss), wobbly lower lid
        dab(g, px, e.y - 0.8, rx * 1.25, ry * 1.25, INK, s, e.side * 0.1);
        box = [e.x, e.y - 0.8, rx * 1.25, ry * 1.25];
        const W = blob(e.x, e.y + ry * 0.78, rx * 1.55, ry * 0.42, { wob: 0.08, seed: s + 2, nTop: 1.8, nBot: 2.2 });
        fill(g, W, TEAR);
        brush(g, [[e.x - rx * 1.7, e.y + ry * 0.7], [e.x - rx * 0.6, e.y + ry * 1.28], [e.x + rx * 0.5, e.y + ry * 1.18], [e.x + rx * 1.7, e.y + ry * 0.72]], 1.8, s + 3, [0.3, 0.3], { wob: 0.5 });
        amt0 = F.lid ? 0.22 : 0.04; lid = { w: 2.3, tilt: 1.4 };
        break;
      }
      case "coin": { // gold game coins instead of eyes
        const r = a * 0.165 * e.k;
        coin(g, e.x + look * 0.03 * a, e.y - 1.5, r, s, { rot: e.side * 0.12, w: LW * 0.55 });
        box = [e.x, e.y - 1.5, r * 1.05, r * 1.05];
        amt0 = 0; lid = { pad: 4.5 };
        break;
      }
      case "peek": // looking over the lowered sunglasses straight at the viewer: knowing heavy lids
        dab(g, e.x, e.y, rx * 1.1, ry * 1.1, INK, s, e.side * 0.1);
        box = [e.x, e.y, rx * 1.1, ry * 1.1];
        amt0 = 0.3; lid = { w: 3.0, tilt: -0.8 };
        break;
      case "shades":
        continue; // drawn by the person's own glasses (blink changes nothing behind dark lenses)
    }
    const amt = amt0 + (1 - amt0) * CUR.blink;
    lidOver(g, e, box[0], box[1], box[2], box[3], amt, s + 6, { lash: fem, ...lid });
  }
}

/** front-view part of the nose (nostril wing), grows in only while the head passes through a frontal view */
function noseFront(g, X, seed) {
  const fw = 1 - Math.abs(X.dd); if (fw < 0.04) return;
  const { F, H, fx, ey } = X, L = F.nose.len * H.b, hw = (F.nose.out * 0.5 + 2) * fw;
  brush(g, [[fx - hw, ey + L * 0.84], [fx - hw * 0.45, ey + L * 1.02], [fx + hw * 0.45, ey + L * 1.04], [fx + hw, ey + L * 0.85]], 0.6 + 2.4 * fw, seed + 5, [0.35, 0.35]);
}

/** open mouth: shape P, dark fill, top teeth band (to y = teethY), optional bottom teeth, tongue, gap tooth, ink */
function openMouth(g, X, seed, P, o = {}) {
  const { mx, my, d0: d } = X, k = X.F.mouthW * X.H.a, { teethY = null, botY = null, tongue = [0, 0.7, 0.5, 0.28] } = o;
  fill(g, P, MOUTH);
  g.save(); trace(g, P); g.clip();
  fill(g, blob(mx + d * k * tongue[0], my + k * tongue[1], k * tongue[2], k * tongue[3], { seed: seed + 4, wob: 0.05 }), TONGUE);
  if (teethY != null) {
    fill(g, shp([[mx - k * 1.5, my - k], [mx + k * 1.5, my - k], [mx + k * 1.5, teethY - 0.6], [mx - k * 1.5, teethY + 0.8]], seed + 5, 0.4, true), PAPER);
    if (X.F.mouth === "grin") fill(g, shp([[mx + d * 2, my - k], [mx + d * 7, my - k], [mx + d * 7, teethY + 1.5], [mx + d * 2, teethY + 1.5]], seed + 6, 0.2, true), MOUTH);
    brush(g, [[mx - k * 0.5, teethY + 0.3], [mx + k * 0.5, teethY - 0.2]], 1.3, seed + 7, [0.3, 0.3]);
  }
  if (botY != null) fill(g, shp([[mx - k * 1.5, botY + 0.5], [mx + k * 1.5, botY - 0.5], [mx + k * 1.5, my + k * 2], [mx - k * 1.5, my + k * 2]], seed + 9, 0.4, true), PAPER);
  g.restore();
  ink(g, P, { w: LW * 0.58, seed: seed + 8, pieces: 1, k: 0.55, heavy: 1.4 });
}

function mouthEx(g, X, seed, kind) {
  const { F, H, mx, my, d0: d } = X, k = F.mouthW * H.a;
  switch (kind) {
    case "laugh": {
      const P = shp([[mx - k * 0.84, my - 3.5 - d * 1.2], [mx - k * 0.3, my - 1.2], [mx + k * 0.3, my - 1.6], [mx + k * 0.86, my - 4.5 + d * 1.2], [mx + k * 0.62, my + k * 0.5], [mx + k * 0.08, my + k * 0.9], [mx - k * 0.52, my + k * 0.64]], seed, 0.4);
      openMouth(g, X, seed, P, { teethY: my + k * 0.16, tongue: [0.1, 0.74, 0.52, 0.3] });
      for (const side of [-1, 1]) brush(g, [[mx + side * k * 0.98, my - 7], [mx + side * k * 1.08, my - 1], [mx + side * k * 0.98, my + 4]], 1.7, seed + 10 + side, [0.4, 0.4]);
      break;
    }
    case "grin": case "giant": {
      const z = kind === "giant" ? 1.22 : 1, kk = k * z;
      const P = shp([[mx - kk * 0.88, my - 5 - d], [mx - kk * 0.3, my - 0.8], [mx + kk * 0.3, my - 1.1], [mx + kk * 0.9, my - 6 + d], [mx + kk * 0.52, my + kk * (0.36 + 0.18 * (z - 1) * 5)], [mx, my + kk * (0.48 + 0.12 * (z - 1) * 5)], [mx - kk * 0.52, my + kk * (0.33 + 0.18 * (z - 1) * 5)]], seed, 0.4);
      openMouth(g, X, seed, P, { teethY: my + kk * 0.17, botY: kind === "giant" ? my + kk * 0.62 : null, tongue: [0.05, kind === "giant" ? 0.55 : 0.5, 0.42, 0.18] });
      for (const side of [-1, 1]) brush(g, [[mx + side * kk * 0.94, my - 8.5], [mx + side * kk * 1.02, my - 3]], 1.8, seed + 10 + side, [0.4, 0.4]);
      break;
    }
    case "smirk":
      brush(g, [[mx - d * k * 0.5, my + 2], [mx - d * k * 0.05, my + 1.8], [mx + d * k * 0.32, my - 0.3], [mx + d * k * 0.56, my - 5.5]], 3.2, seed, [0.25, 0.3]);
      brush(g, [[mx + d * k * 0.62, my - 8], [mx + d * k * 0.7, my - 2.5]], 1.8, seed + 1, [0.4, 0.4]);
      brush(g, [[mx - d * k * 0.1, my + 7.5], [mx + d * k * 0.16, my + 7.2]], 1.6, seed + 2, [0.4, 0.4]);
      break;
    case "side": { // judging: flat, pulled to one side, a tuck in that cheek
      const sx = mx + d * k * 0.2;
      brush(g, [[sx - d * k * 0.48, my + 2.2], [sx - d * k * 0.1, my + 0.9], [sx + d * k * 0.36, my + 0.2]], 3.1, seed, [0.25, 0.3]);
      brush(g, [[sx + d * k * 0.46, my - 3.5], [sx + d * k * 0.52, my + 2.5]], 1.9, seed + 1, [0.4, 0.4]);
      brush(g, [[sx - k * 0.16, my + 7], [sx + k * 0.1, my + 7.3]], 1.6, seed + 2, [0.4, 0.4]);
      break;
    }
    case "wobble": { // trying to smile through it
      const P = [];
      for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; P.push([mx + u * k * 0.56, my + 2 - 4.2 * u * u + 1.3 * Math.sin(u * Math.PI * 2.6) * (1 - 0.4 * u * u)]); }
      brush(g, P, 2.9, seed, [0.25, 0.25]);
      brush(g, [[mx - k * 0.22, my + 10], [mx, my + 8.6], [mx + k * 0.2, my + 10.2]], 1.6, seed + 1, [0.4, 0.4]);
      break;
    }
    case "down":
      brush(g, [[mx - k * 0.36, my + 3.4], [mx - k * 0.05, my - 0.6], [mx + k * 0.34, my + 3.8]], 3.0, seed, [0.3, 0.35]);
      break;
    case "wavy": {
      const P = [];
      for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; P.push([mx + d * k * 0.06 + u * k * 0.4, my + 1 + 1.7 * Math.sin(u * Math.PI * 1.5 + 0.5)]); }
      brush(g, P, 2.6, seed, [0.25, 0.3]);
      break;
    }
    case "dry":
      brush(g, [[mx - d * k * 0.5, my + 1.4], [mx + d * k * 0.08, my + 1.2], [mx + d * k * 0.42, my - 0.8], [mx + d * k * 0.54, my - 3.4]], 3.0, seed, [0.25, 0.3]);
      brush(g, [[mx - d * k * 0.12, my + 7], [mx + d * k * 0.14, my + 7.2]], 1.6, seed + 2, [0.4, 0.4]);
      break;
    case "tiny":
      brush(g, [[mx - d * k * 0.26, my + 1.2], [mx + d * k * 0.14, my + 0.8], [mx + d * k * 0.32, my - 2.6]], 2.8, seed, [0.25, 0.3]);
      brush(g, [[mx + d * k * 0.4, my - 5], [mx + d * k * 0.45, my - 0.8]], 1.5, seed + 1, [0.4, 0.4]);
      break;
    default: return false;
  }
  return true;
}

/** mouth override for reaction flaps (opts.mouth) */
const MOUTHS = {
  closed(g, X, seed) { const { mx, my } = X, k = X.F.mouthW * X.H.a; brush(g, [[mx - k * 0.42, my + 0.8], [mx - k * 0.02, my + 1.8], [mx + k * 0.4, my - 0.2]], 3.0, seed, [0.3, 0.35]); },
  small(g, X, seed) { const { mx, my } = X, k = X.F.mouthW * X.H.a; openMouth(g, X, seed, blob(mx, my + 2.5, k * 0.3, k * 0.19, { wob: 0.07, seed: seed + 1, rot: X.d0 * 0.08 }), { tongue: [0.05, 0.33, 0.22, 0.1] }); },
  open(g, X, seed) { const { mx, my } = X, k = X.F.mouthW * X.H.a; openMouth(g, X, seed, blob(mx, my + k * 0.32, k * 0.44, k * 0.34, { wob: 0.06, seed: seed + 1, nTop: 2.4, nBot: 1.8, rot: X.d0 * 0.06 }), { teethY: my + k * 0.12, tongue: [0.05, 0.56, 0.32, 0.16] }); },
  wide(g, X, seed) { const { mx, my, d0: d } = X, k = X.F.mouthW * X.H.a; openMouth(g, X, seed, shp([[mx - k * 0.8, my - 2 - d], [mx, my - 0.8], [mx + k * 0.8, my - 2.6 + d], [mx + k * 0.56, my + k * 0.56], [mx, my + k * 0.8], [mx - k * 0.56, my + k * 0.56]], seed, 0.4), { teethY: my + k * 0.16, tongue: [0.05, 0.68, 0.48, 0.26] }); },
  o(g, X, seed) { const { mx, my } = X, k = X.F.mouthW * X.H.a; openMouth(g, X, seed, blob(mx, my + k * 0.3, k * 0.25, k * 0.33, { wob: 0.07, seed: seed + 1, nTop: 2, nBot: 2, rot: X.d0 * 0.1 }), { tongue: [0.03, 0.52, 0.2, 0.12] }); },
};
export const MOUTH_SHAPES = Object.keys(MOUTHS);

/** small brush "?" (confused) */
function qmark(g, x, y, sz, seed) {
  brush(g, [[x - sz * 0.42, y - sz * 0.5], [x - sz * 0.3, y - sz * 0.86], [x + sz * 0.05, y - sz], [x + sz * 0.4, y - sz * 0.8], [x + sz * 0.38, y - sz * 0.45], [x + sz * 0.05, y - sz * 0.2], [x - sz * 0.02, y + sz * 0.12]], sz * 0.16, seed, [0.15, 0.3]);
  dab(g, x - sz * 0.01, y + sz * 0.42, sz * 0.1, sz * 0.11, INK, seed + 1);
}
/** extras drawn over the finished face: tears, the "?" */
function faceExtras(g, X, seed) {
  const { ex, E, F, H } = X;
  if (ex.tears) {
    for (const e of E) {
      const near = e.side === -X.d0, rx = F.eye[0] * e.k, ry = F.eye[1] * e.k, tx = e.x + e.side * rx * (near ? 0.9 : 0.6);
      brush(g, [[tx - e.side * 0.5, e.y + ry * 1.2], [tx + e.side * 0.6, e.y + ry * 1.2 + (near ? 9 : 4)]], 2.2, seed + e.side, [0.2, 0.2], { color: TEAR });
      drop(g, tx + e.side * 1, e.y + ry * 1.2 + (near ? 14 : 8), near ? 3.4 : 2.5, -Math.PI / 2 - e.side * 0.15, seed + 3 + e.side);
    }
  }
  if (ex.tear) { // one tear of laughter flying off the near eye
    const e = E.find((q) => q.side === -X.d0) || E[0], rx = F.eye[0] * e.k;
    drop(g, e.x + e.side * (rx * 2.2 + 4), e.y - 4, 2.8, e.side > 0 ? Math.PI + 0.5 : -0.5, seed + 7);
  }
  if (ex.q) { const R = Math.max(H.a, H.b) * 1.35; qmark(g, H.x - X.d0 * R * 0.766, H.y - R * 0.643, 22, seed + 9); }
}

/** Gen X sunglasses worn on the eyes (cool) or slid down to the tip of the nose (shadesDown): flat dark lenses, no shine */
function shadesOn(g, X, seed, low) {
  const { H, E, F, ey } = X, L = F.nose.len * H.b, c = COL.x.shades, lens = [];
  for (const e of E) {
    const cx = e.x + e.side * 1.2, cy = low ? ey + L * 0.88 : e.y + 1.4;
    const rx = 12.8 * e.k, ry = (low ? 6.4 : 9) * e.k;
    const P = blob(cx, cy, rx, ry, { seed: seed + e.side, wob: 0.05, nTop: 2.8, nBot: 1.7, rot: e.side * 0.07 + (low ? X.d0 * 0.05 : 0) });
    fill(g, P, c);
    ink(g, P, { w: 2.5, seed: seed + 3 + e.side, pieces: 1, k: 0.35 });
    lens.push({ side: e.side, cx, cy, rx, ry });
  }
  const [a, b] = lens[0].side < 0 ? lens : [lens[1], lens[0]];
  brush(g, [[a.cx + a.rx - 2, a.cy - a.ry * 0.4], [(a.cx + b.cx) / 2, Math.min(a.cy, b.cy) - a.ry * 0.7 - 1], [b.cx - b.rx + 2, b.cy - b.ry * 0.4]], 2.6, seed + 7, [0.1, 0.1]);
  const n = X.d0 > 0 ? a : b; // temple arm on the near side, back to the ear
  brush(g, [[n.cx + n.side * (n.rx - 1.5), n.cy - n.ry * 0.45], [H.x + n.side * H.a * 0.98, low ? ey + 4 : n.cy - n.ry * 0.6]], 2.4, seed + 8, [0.1, 0.4]);
}

function drawHead(g, C, seed, shock) {
  const dy = CUR.headDy || 0;
  if (dy) { g.save(); g.translate(0, dy); }
  drawHeadAt(g, C, seed, shock);
  if (dy) g.restore();
}
/** run fn shifted down by the nod (for hair that hangs behind the shoulders) */
function withDy(g, fn) { const dy = CUR.headDy || 0; if (dy) { g.save(); g.translate(0, dy); } fn(); if (dy) g.restore(); }

function drawHeadAt(g, C, seed, shock) {
  const H = C.H;
  g.save();
  g.translate(H.x, H.y); g.rotate(H.rot || 0); g.translate(-H.x, -H.y);
  C.hairBehindHead?.(g, H, seed, shock);
  ears(g, H, C.ear, seed + 40);
  const P = headShape(H, shock, seed);
  fill(g, P, SKIN);
  flatShadow(g, P, tone(SKIN), -6, -8);
  ink(g, P, { w: LW * 1.08, seed: seed + 22, gap: 0.07, dbl: 0.16 });
  const X = faceFrame(C, seed);
  if (shock && H.pop) { g.save(); g.translate(0, -H.pop); }
  C.hair?.(g, H, seed, shock, X);
  if (shock && H.pop) g.restore();
  C.under?.(g, X, seed, shock);   // beard, wrinkles that sit under features
  if (shock && C.F.port) caricShock(g, X, seed + 50, C.F.port, () => nose(g, X, seed + 70));
  else {
    eyes(g, X, seed + 50, shock);
    brows(g, X, seed + 60, shock);
    nose(g, X, seed + 70);
    mouth(g, X, seed + 80, shock);
  }
  C.over?.(g, X, seed, shock);    // glasses, wrinkles, freckles
  if (!shock) faceExtras(g, X, seed + 120);
  if (shock && !C.F.port) { // forehead lines from the brow lift
    const fy = X.ey - C.F.brow.y * H.b - C.F.brow.shock[0][0] - 9;
    brush(g, [[X.fx - H.a * 0.28, fy + 1], [X.fx, fy - 1.5], [X.fx + H.a * 0.24, fy + 0.5]], 1.7, seed + 90, [0.35, 0.35]);
    brush(g, [[X.fx - H.a * 0.18, fy - 5.5], [X.fx + H.a * 0.14, fy - 6.2]], 1.5, seed + 91, [0.35, 0.35]);
  }
  g.restore();
  if (shock) { // radiating shock marks
    const r = rng(seed + 95);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + side * (0.62 + i * 0.3), R0 = H.b * (1.18 + r() * 0.05), R1 = R0 + 14 + r() * 6 - i * 2;
      const c = [H.x, H.y - 4];
      brush(g, [[c[0] + Math.cos(a) * R0 * 1.08, c[1] + Math.sin(a) * R0], [c[0] + Math.cos(a) * R1 * 1.08, c[1] + Math.sin(a) * R1]], 3.2, seed + 96 + i + side, [0.1, 0.6]);
    }
  }
}

/** simple neck, sitting fully in the shadow tone */
function neck(g, top, bot, w, seed, chinY) {
  const P = shp([[top[0] - w / 2, top[1]], [top[0] + w / 2, top[1]], [bot[0] + w / 2 + 2, bot[1]], [bot[0] - w / 2 - 2, bot[1]]], seed, 0.3, true);
  fill(g, P, tone(SKIN, 0.2));
  brush(g, [[top[0] - w / 2, top[1]], [bot[0] - w / 2 - 1.5, bot[1]]], LW * 0.55, seed + 1, [0.1, 0.3]);
  brush(g, [[top[0] + w / 2, top[1]], [bot[0] + w / 2 + 1.5, bot[1]]], LW * 0.75, seed + 2, [0.1, 0.3]);
}

/** garment body: paint + one flat shadow + contour */
function garment(g, ctrl, color, seed, o = {}) {
  const { wash = false, w = LW, gap = 0, dbl = 0, wob = 0.9, sharp = false, s = 6 } = o;
  const P = shp(ctrl, seed, wob, sharp);
  paint(g, P, color, seed, wash);
  shade(g, P, { color, s });
  ink(g, P, { w, seed: seed + 2, gap, dbl });
  return P;
}

// ---------------------------------------------------------------- hair helpers
/** hair cap following the skull from angle a0 to a1 (canvas angles, through the top), lifted, with an inner edge */
function capOuter(H, a0, a1, lift, n = 24, jag = null) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + (a1 - a0) * (i / n), L = lift + (jag ? jag(i / n) : 0);
    out.push([H.x + (H.a + L) * Math.cos(t), H.y + (H.b + L) * Math.sin(t)]);
  }
  return out;
}
/** strand marks inside an ink or paper hair mass */
function strands(g, list, color, seed, w = 1.6) { list.forEach((P, i) => brush(g, P, w, seed + i * 1.3, [0.3, 0.5], { color })); }
/** one strand family: from the parting round the skull (ellipse inflated by `off`) to the side, then falling to endY */
function strandPath(H, part, side, off, endY, flick = 6) {
  let a0 = Math.atan2(part[1] - H.y, part[0] - H.x); if (a0 < 0) a0 += Math.PI * 2;
  const a1 = side < 0 ? Math.PI * 1.02 : Math.PI * 1.98, pts = [];
  for (let i = 0; i <= 12; i++) { const t = a0 + (a1 - a0) * (i / 12); pts.push([H.x + (H.a + off) * Math.cos(t), H.y + (H.b + off) * Math.sin(t)]); }
  const l = pts[pts.length - 1];
  if (endY > l[1] + 6) pts.push([l[0] + side * 1.5, lerp(l[1], endY, 0.55)], [l[0] + side * flick, endY]);
  return pts;
}
/** mid-tone hair drawn as flowing ink strands, clipped to the hair mass P (the hand-drawn alternative to a flat fill) */
function flowHair(g, P, H, o = {}) {
  const { part, seed = 1, endY = H.y + H.b, offs = [-16, 20], step = 2.8, w = 1.35, light = null, flick = 6, color = INK } = o, r = rng(seed);
  g.save(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  for (const side of [-1, 1]) {
    for (let off = offs[0]; off <= offs[1]; off += step * (0.75 + r() * 0.5)) {
      const lit = light && light(side, off);
      if (lit && r() < 0.6) continue;
      brush(g, strandPath(H, part, side, off, endY + r() * 8, flick * (0.6 + r() * 0.8)), w * (lit ? 0.6 : 0.75 + r() * 0.55), seed + off * 0.37 + side * 3, [0.12, 0.45], { color });
    }
  }
  g.restore();
}

// ================================================================ the five people
// Each person = H (head), F (face), ear, pose {pivot, tilt}: the torso frame rotates about the pivot (gesture /
// contrapposto / stoop), legs(g,s) are drawn in world space, top(g,s,shock) in the torso frame (hair behind, neck,
// torso, arms, props); hair / under / over are head hooks (drawn in the head's own tilted frame).
const toWorld = (pose, p) => { const [x, y] = pose.shift ? [p[0] + pose.shift[0], p[1] + pose.shift[1]] : p, [px, py] = pose.pivot, c = Math.cos(pose.tilt), s = Math.sin(pose.tilt); return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]; };
const toLocal = (pose, p) => toWorld({ pivot: pose.pivot, tilt: -pose.tilt }, p);

// ----- Gen Alpha: 10, compact & bouncy (tilted, up on one toe), big round head, orange hoodie, controller, headphones
const ALPHA = {
  pose: { pivot: [150, 440], tilt: -0.07 },
  ground: [104, 200],
  H: { pop: 7, x: 158, y: 289, a: 61, b: 55, nTop: 2.2, nBot: 1.75, egg: 0.05, asym: 0.02, rot: 0.13, turn: 0.22, bumps: [[0.55, 0.35, 5], [2.6, 0.35, 5.5], [-1.2, 0.3, 3]] },
  F: {
    eyeY: 0.14, es: 0.4, eye: [6, 7.6], shockEye: [0.21, 0.27],
    brow: { y: 0.38, len: 0.36, w: 5.4, neutral: [[5, 2], [9, -1]], shock: [[11, 3], [13, 3]] },
    nose: { kind: "button", len: 0.3, out: 6 }, mouth: "grin", mouthY: 0.56, mouthW: 0.4, sm: { y: 0.5, w: 1.05, h: 0.44, nTop: 2, nBot: 2, rot: 0.05, teeth: "top", gap: true },
  },
  ear: { rx: 10, ry: 14, y: 0.12 },
  hair(g, H, s) {
    const r = rng(s + 5);
    const outer = capOuter(H, Math.PI * 0.96, Math.PI * 2.04, 6, 26, (t) => (Math.floor(t * 26) % 3 === 0 ? 7 + r() * 6 : r() * 2));
    const fringeY = H.y - H.b * 0.6, R = H.x + H.a * 1.02, L = H.x - H.a * 1.0;
    const inner = [[R, H.y - H.b * 0.05], [R - 8, fringeY + 2], [H.x + 30, fringeY - 2], [H.x + 22, fringeY + 9], [H.x + 12, fringeY - 1], [H.x + 2, fringeY + 11], [H.x - 8, fringeY], [H.x - 20, fringeY + 8], [H.x - 32, fringeY - 1], [L + 8, fringeY + 6], [L, H.y - H.b * 0.02]];
    const P = wobble(resample([...outer, ...inner], true, 1.5), 0.7, s + 6, true);
    fill(g, P, COL.alpha.hair); shade(g, P, { color: COL.alpha.hair, s: 6 });
    ink(g, P, { w: LW * 0.7, seed: s + 7 });
    brush(g, [[H.x - 4, H.y - H.b - 4], [H.x + 6, H.y - H.b - 18], [H.x + 16, H.y - H.b - 14]], 4.2, s + 8, [0.2, 0.7]);
  },
  over(g, X, s, shock) { // blush, freckles + round cheek lines
    const { H, fx, ey } = X, r = rng(s + 300);
    for (const side of [-1, 1]) {
      const cx = fx + side * H.a * 0.46 * X.sq(side), cy = ey + H.b * 0.28;
      fill(g, blob(cx, cy, 0.13 * H.a, 0.08 * H.a, { wob: 0.06, seed: s + 299 + side }), mix(SKIN, BLUSH, 0.45));
      for (let i = 0; i < 3; i++) dab(g, cx + (r() - 0.5) * 9, cy + (r() - 0.5) * 5, 1.4, 1.3, mix(SKIN, "#7a3e22", 0.55), s + 301 + i + side);
      if (!shock) brush(g, [[cx + side * 6, cy - 4], [cx + side * 9, cy + 3], [cx + side * 6, cy + 9]], 1.8, s + 310 + side, [0.4, 0.4]);
    }
    // big headphones on the head: white band over the black hair, cups over the ears
    const band = sides(capOuter(H, Math.PI * 1.04, Math.PI * 1.96, 11, 30), new Array(31).fill(9));
    const BP = [...band.A, ...band.B.slice().reverse()];
    fill(g, BP, COL.alpha.prop2); shade(g, BP, { color: COL.alpha.prop2, s: 2.5 });
    brush(g, band.A, 3.2, s + 321, [0.1, 0.1]); brush(g, band.B, 2.6, s + 322, [0.1, 0.1]);
    for (const side of [-1, 1]) {
      const fr = X.f(side), cx = H.x + side * (H.a + mixv(3, 0, fr)), cy = H.y + H.b * 0.1;
      const yoke = [[cx - side * 1, cy - 26], [cx + side * 2, cy - 14]];
      brush(g, yoke, 4, s + 323 + side, [0.1, 0.1]);
      const P = blob(cx, cy, mixv(13, 10, fr), 18, { seed: s + 325 + side, wob: 0.04, nTop: 2.4, nBot: 2.2, rot: side * 0.08 });
      fill(g, P, COL.alpha.prop2); shade(g, P, { color: COL.alpha.prop2, s: 4 });
      ink(g, P, { w: LW * 0.72, seed: s + 329 + side, pieces: 1 });
      brush(g, [[cx - side * mixv(7, 5, fr), cy - 12], [cx - side * mixv(9, 7, fr), cy], [cx - side * mixv(7, 5, fr), cy + 12]], 2.2, s + 331 + side, [0.3, 0.3]);
    }
  },
  legs(g, s) {
    limb(g, [[138, 442], [136, 465], [134, 482]], [13, 11.5, 10.5], { color: SKIN, seed: s + 1, cuff: false });
    limb(g, [[163, 442], [171, 460], [175, 474]], [13, 11.5, 10.5], { color: SKIN, seed: s + 2, cuff: false });
    limb(g, [[134, 477], [133, 490]], [12, 12], { color: COL.alpha.sock, seed: s + 3 });
    limb(g, [[175, 470], [177, 482]], [12, 12], { color: COL.alpha.sock, seed: s + 4 });
    shoe(g, 133, -1, { len: 31, h: 15, kind: "sneaker", color: COL.alpha.shoe, sole: COL.alpha.sole, seed: s + 5 });
    shoe(g, 178, 1, { len: 31, h: 15, kind: "sneaker", color: COL.alpha.shoe, sole: COL.alpha.sole, seed: s + 6, tip: 0.38 });
    brush(g, [[160, 482], [156, 490]], 1.6, s + 7, [0.3, 0.3]); brush(g, [[166, 486], [163, 494]], 1.6, s + 8, [0.3, 0.3]); // bounce ticks
    pants(g, [[137, 424], [135, 452]], [[165, 424], [169, 452]], [30, 26], [30, 27], { color: COL.alpha.pants, seed: s + 9, crotchY: 440 });
  },
  torso(g, s, sh = 0) { // body + clothes without the arms (sh = shoulder lift for a shrug)
    const L = (P) => shrugPts(P, 352, sh); const A = COL.alpha.top;
    garment(g, L([[116, 356], [124, 336], [150, 330], [178, 334], [186, 352], [170, 360], [132, 362]]), A, s + 9, { wash: true, w: LW * 0.85 });
    neck(g, [150, 330], [150, 356], 19, s + 10, 343);
    garment(g, L([[130, 350], [112, 362], [108, 386], [111, 412], [112, 432], [150, 437], [189, 431], [191, 408], [192, 384], [188, 360], [170, 350], [150, 356]]), A, s + 11, { wash: true, dbl: 0.15 });
    brush(g, [[126, 430], [129, 409], [171, 408], [175, 429]], 2.2, s + 12, [0.15, 0.15]);
    brush(g, [[142, 356], [141, 372], [143, 381]], 1.9, s + 13, [0.1, 0.3]); dab(g, 143, 383, 2, 2.4, INK, s + 14);
    brush(g, [[158, 356], [160, 370], [159, 378]], 1.9, s + 15, [0.1, 0.3]); dab(g, 159, 380, 2, 2.4, INK, s + 16);
  },
  top(g, s) {
    const A = COL.alpha.top;
    this.torso(g, s);
    limb(g, [[117, 366], [103, 392], [127, 409]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
    limb(g, [[184, 364], [198, 389], [173, 407]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
    const pad = shp([[124, 404], [138, 398], [162, 398], [176, 403], [181, 414], [174, 422], [164, 416], [136, 416], [126, 422], [119, 413]], s + 19, 0.5);
    fill(g, pad, COL.alpha.prop); shade(g, pad, { color: COL.alpha.prop, s: 4 }); ink(g, pad, { w: LW * 0.6, seed: s + 26, pieces: 1 });
    dab(g, 166, 405, 2.4, 2.4, COL.alpha.prop2, s + 20); dab(g, 171, 409, 2.4, 2.4, INK, s + 21);
    brush(g, [[133, 408], [141, 408]], 2, s + 22, [0.1, 0.1]); brush(g, [[137, 404], [137, 412]], 2, s + 23, [0.1, 0.1]);
    hand(g, 127, 412, -0.5, 13, s + 24, { kind: "grip", side: -1 });
    hand(g, 174, 411, Math.PI + 0.5, 13, s + 25, { kind: "grip", side: 1 });
  },
};

// ----- Gen Z: 22, slim S-curve (hip out, head the other way), giant lilac hoodie, wide trousers, chunky sneakers, phone
const ZED = {
  pose: { pivot: [148, 362], tilt: 0.05 },
  ground: [106, 206],
  H: { pop: 5, x: 141, y: 183, a: 46, b: 58, nTop: 2.0, nBot: 2.25, egg: -0.02, asym: 0.0, rot: -0.11, turn: -0.2, jaw: 1.06, bumps: [[0.6, 0.35, 2.5], [Math.PI - 0.6, 0.35, 2.5]] },
  F: {
    eyeY: 0.06, es: 0.38, eye: [4.8, 5.8], lid: 0.12, lash: true, shockEye: [0.21, 0.26],
    brow: { y: 0.3, len: 0.42, w: 4.4, neutral: [[1, -1], [4, -0.6]], shock: [[10, 3], [12, 2.5]], arch: 2.5 },
    nose: { kind: "hook", len: 0.36, out: 7 }, port: { eyeY: -0.1, bw: 0.13, mw: 0.21, mh: 0.33 }, mouth: "flat", mouthY: 0.6, mouthW: 0.38, sm: { w: 0.5, h: 0.24, nTop: 2, nBot: 2, rot: -0.1, teeth: "none" },
  },
  ear: { rx: 8, ry: 12, y: 0.1 },
  hairBack(g, s) {
    const H = this.H;
    const P = shp([[H.x - 30, H.y - H.b - 6], [H.x + 26, H.y - H.b - 8], [H.x + H.a + 10, H.y - 18], [H.x + H.a + 14, H.y + 40], [H.x + H.a + 18, H.y + 88], [H.x + 20, H.y + 92], [H.x - 24, H.y + 94], [H.x - H.a - 18, H.y + 90], [H.x - H.a - 14, H.y + 40], [H.x - H.a - 10, H.y - 16]], s + 1, 1.2);
    fill(g, P, COL.z.hair); shade(g, P, { color: COL.z.hair, s: 6 });
    ink(g, P, { w: LW * 0.8, seed: s + 2 });
    for (let i = 0; i < 6; i++) brush(g, [[H.x - 52 + i * 21, H.y + 84], [H.x - 54 + i * 21 + 3, H.y + 98 + (i % 2) * 4]], 4, s + 3 + i, [0.1, 0.8]);
  },
  hair(g, H, s, shock, X) {
    const part = [X.fx - 2, H.y - H.b - 3];
    for (const side of [-1, 1]) {
      const P = shp([part, [H.x + side * H.a * 0.6, H.y - H.b * 0.98], [H.x + side * (H.a + 7), H.y - H.b * 0.45], [H.x + side * (H.a + 8), H.y + H.b * 0.1], [H.x + side * (H.a + 2), H.y + H.b * 0.55], [H.x + side * (H.a - 7), H.y + H.b * 0.15], [X.fx + side * H.a * 0.52, H.y - H.b * 0.64], [X.fx + side * 9, H.y - H.b * 0.86]], s + side * 3, 0.6);
      fill(g, P, COL.z.hair); shade(g, P, { color: COL.z.hair, s: 5 });
      ink(g, P, { w: LW * 0.62, seed: s + side * 5 });
    }
    const bx = H.x - X.d0 * (H.a + 1), by = H.y + H.b * 0.22; // earbud
    fill(g, blob(bx, by, 3.4, 3.8, { seed: s + 31, wob: 0.05 }), PAPER);
    ink(g, blob(bx, by, 3.4, 3.8, { seed: s + 31, wob: 0.05 }), { w: 1.6, seed: s + 32, pieces: 1 });
  },
  legs(g, s) {
    shoe(g, 134, -1, { len: 34, h: 17, kind: "chunky", color: COL.z.shoe, sole: COL.z.sole, seed: s + 1 });
    shoe(g, 184, 1, { len: 34, h: 17, kind: "chunky", color: COL.z.shoe, sole: COL.z.sole, seed: s + 2, tip: 0.16 });
    pants(g, [[128, 352], [129, 425], [134, 486]], [[166, 350], [166, 424], [182, 482]], [38, 42, 50], [36, 42, 48], { color: COL.z.pants, seed: s + 3, crotchY: 380 });
  },
  torso(g, s, sh = 0) { // body + clothes without the arms (sh = shoulder lift for a shrug)
    const L = (P) => shrugPts(P, 258, sh); const A = COL.z.top;
    withDy(g, () => this.hairBack(g, s + 100));
    neck(g, [143, 226], [146, 258], 17, s + 4, 236);
    garment(g, L([[124, 252], [146, 246], [172, 252], [184, 258], [172, 268], [150, 264], [126, 268], [112, 258]]), A, s + 5, { wash: true, w: LW * 0.8 });
    garment(g, L([[126, 256], [100, 266], [92, 300], [96, 338], [98, 374], [146, 380], [196, 372], [199, 336], [201, 298], [194, 266], [170, 256], [148, 266]]), A, s + 6, { wash: true, dbl: 0.14 });
    brush(g, [[104, 364], [146, 369], [190, 362]], 2.2, s + 7, [0.15, 0.15]);
    brush(g, [[140, 266], [139, 288]], 1.9, s + 8, [0.1, 0.4]); brush(g, [[156, 266], [158, 284]], 1.9, s + 9, [0.1, 0.4]);
  },
  top(g, s) {
    const A = COL.z.top;
    this.torso(g, s);
    limb(g, [[100, 268], [86, 320], [92, 368]], [32, 30, 30], { color: A, wash: true, seed: s + 10 });
    hand(g, 93, 370, Math.PI / 2 + 0.1, 10, s + 11, { kind: "relax", side: 1 });
    limb(g, [[195, 268], [212, 318], [186, 318]], [30, 28, 26], { color: A, wash: true, seed: s + 13 });
    const ph = shp([[166, 284], [182, 282], [184, 314], [168, 316]], s + 14, 0.3, true);
    fill(g, ph, COL.z.prop); shade(g, ph, { color: COL.z.prop, s: 3 }); ink(g, ph, { w: LW * 0.55, seed: s + 17, pieces: 1 }); dab(g, 177, 289, 2.2, 2.2, INK, s + 15);
    hand(g, 186, 314, Math.PI + 0.35, 12, s + 16, { kind: "grip", side: 1 });
  },
};

// ----- Millennial: 38, slight hunch, weight on one leg, mustard cardigan over tee, chinos, coffee, glasses, beard
const MILL = {
  pose: { pivot: [150, 345], tilt: -0.035 },
  ground: [100, 196],
  H: { pop: 5, x: 156, y: 178, a: 51, b: 59, nTop: 2.4, nBot: 2.7, egg: 0.04, asym: 0.02, rot: 0.08, turn: 0.18, bumps: [[0.5, 0.25, 3], [2.64, 0.25, 3]] },
  F: {
    eyeY: 0.04, es: 0.37, eye: [4.4, 5.2], shockEye: [0.17, 0.21],
    brow: { y: 0.32, len: 0.4, w: 5, neutral: [[3, 3.6], [2, 3]], shock: [[10, 4], [12, 3]] },
    nose: { kind: "hook", len: 0.4, out: 10 }, mouth: "tired", mouthY: 0.56, mouthW: 0.36, sm: { w: 1.3, h: 0.3, nTop: 4, nBot: 1.5, rot: 0.04, teeth: "both" },
  },
  ear: { rx: 9, ry: 14, y: 0.06 },
  hair(g, H, s) { // side-swept, receding temples
    const outer = capOuter(H, Math.PI * 1.0, Math.PI * 2.0, 6, 24, (t) => 7 * Math.sin(t * Math.PI) * (t < 0.5 ? 1.25 : 0.75));
    const inner = [[H.x + H.a + 1, H.y - H.b * 0.15], [H.x + H.a * 0.8, H.y - H.b * 0.56], [H.x + H.a * 0.5, H.y - H.b * 0.64], [H.x + H.a * 0.15, H.y - H.b * 0.6], [H.x - H.a * 0.2, H.y - H.b * 0.68], [H.x - H.a * 0.5, H.y - H.b * 0.8], [H.x - H.a * 0.8, H.y - H.b * 0.5], [H.x - H.a - 1, H.y - H.b * 0.1]];
    const P = shp([...outer, ...inner], s + 4, 0.7);
    fill(g, P, COL.millennial.hair); shade(g, P, { color: COL.millennial.hair, s: 6 });
    ink(g, P, { w: LW * 0.7, seed: s + 5 });
  },
  under(g, X, s, shock) { // trimmed beard: flat beard colour along the jaw + moustache
    const { H, mx, my } = X, jaw = shock ? 1.13 : 1;
    const P = shp([[H.x - H.a * 0.98, H.y + H.b * 0.05], [H.x - H.a * 0.75, H.y + H.b * 0.15], [mx - 16, my - 8], [mx, my - 10], [mx + 16, my - 8], [H.x + H.a * 0.8, H.y + H.b * 0.15], [H.x + H.a * 0.98, H.y + H.b * 0.05], [H.x + H.a * 0.9, H.y + H.b * 0.6 * jaw], [H.x + H.a * 0.4, H.y + H.b * 0.98 * jaw], [H.x - H.a * 0.1, H.y + H.b * 1.04 * jaw], [H.x - H.a * 0.6, H.y + H.b * 0.9 * jaw], [H.x - H.a * 0.94, H.y + H.b * 0.5 * jaw]], s + 7, 0.8);
    const head = headShape(H, shock, s);
    g.save(); g.beginPath(); head.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    fill(g, P, COL.millennial.beard); flatShadow(g, P, tone(COL.millennial.beard), -4.5, -6);
    ink(g, P, { w: LW * 0.45, seed: s + 8, pieces: 1, k: 0.4 });
    g.restore();
    fill(g, blob(mx, my + 1, H.a * 0.26, 6, { seed: s + 10, wob: 0.1 }), SKIN);
  },
  over(g, X, s, shock) {
    const { H, E } = X;
    for (const e of E) {
      if (!shock) brush(g, [[e.x - 6, e.y + 8.5], [e.x, e.y + 11], [e.x + 6, e.y + 9]], 1.8, s + 200 + e.side, [0.3, 0.3]);
      const rx = H.a * 0.24 * e.k, ry = H.a * 0.21 * e.k;
      ink(g, blob(e.x, e.y - 1, rx, ry, { seed: s + 210 + e.side, wob: 0.04, nTop: 2.4, nBot: 2.0 }), { w: 3.8, seed: s + 220 + e.side, pieces: 1, k: 0.4 });
    }
    const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
    brush(g, [[a.x + H.a * 0.24 * a.k - 1, a.y - 4], [(a.x + b.x) / 2, a.y - 6], [b.x - H.a * 0.24 * b.k + 1, b.y - 4]], 2.8, s + 230, [0.1, 0.1]);
    brush(g, [[a.x - H.a * 0.24 * a.k, a.y - 3], [H.x - H.a * 0.97, a.y - 5]], 2.6, s + 231, [0.1, 0.4]);
  },
  legs(g, s) {
    shoe(g, 118, -1, { len: 32, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole, seed: s + 1 });
    shoe(g, 163, 1, { len: 32, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole, seed: s + 2 });
    pants(g, [[133, 338], [125, 416], [119, 486]], [[168, 338], [167, 418], [162, 486]], [30, 24, 19], [30, 24, 19], { color: COL.millennial.pants, seed: s + 3, crotchY: 366 });
  },
  torso(g, s, sh = 0) { // body + clothes without the arms (sh = shoulder lift for a shrug)
    const L = (P) => shrugPts(P, 248, sh); const A = COL.millennial.top;
    neck(g, [154, 226], [151, 248], 19, s + 4, 232);
    garment(g, L([[134, 242], [110, 252], [104, 282], [108, 320], [110, 348], [150, 352], [192, 346], [194, 318], [196, 282], [194, 250], [168, 240], [151, 250]]), COL.millennial.tee, s + 5, { });
    garment(g, L([[136, 241], [108, 252], [102, 282], [104, 322], [106, 358], [134, 362], [140, 322], [137, 282], [142, 254]]), A, s + 6, { wash: true });
    garment(g, L([[166, 239], [194, 249], [198, 282], [196, 322], [195, 356], [168, 361], [161, 322], [163, 282], [160, 252]]), A, s + 7, { wash: true, dbl: 0.18 });
    for (let i = 0; i < 4; i++) dab(g, 137 - i * 0.3, 280 + i * 22, 2.4, 2.4, INK, s + 8 + i);
  },
  top(g, s) {
    const A = COL.millennial.top;
    this.torso(g, s);
    limb(g, [[106, 254], [96, 302], [116, 340]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
    brush(g, [[110, 344], [124, 341]], 2.2, s + 13, [0.2, 0.2]);
    limb(g, [[194, 252], [208, 304], [186, 300]], [26, 23, 21], { color: A, wash: true, seed: s + 14 });
    const cup = shp([[166, 266], [188, 266], [185, 304], [169, 304]], s + 15, 0.4, true);
    paint(g, cup, PAPER, s + 15); shade(g, cup, { color: PAPER, s: 4 });
    fill(g, shp([[167, 276], [187, 276], [186, 290], [168, 290]], s + 17, 0.3, true), COL.millennial.sleeve);
    ink(g, cup, { w: LW * 0.6, seed: s + 18, pieces: 1 });
    brush(g, [[167, 276], [187, 276]], 1.6, s + 19, [0.1, 0.1]); brush(g, [[168, 290], [186, 290]], 1.6, s + 20, [0.1, 0.1]);
    const lid = shp([[163, 268], [191, 268], [189, 260], [165, 260]], s + 21, 0.3, true);
    fill(g, lid, COL.millennial.lid); ink(g, lid, { w: LW * 0.5, seed: s + 22, pieces: 1 });
    brush(g, [[172, 252], [170, 244], [174, 238]], 1.4, s + 24, [0.3, 0.5]); brush(g, [[180, 252], [182, 243]], 1.3, s + 25, [0.3, 0.5]); // steam
    hand(g, 190, 296, Math.PI + 0.25, 13, s + 23, { kind: "grip", side: 1 });
  },
};

// ----- Gen X: 52, hip out + hand on hip, red jacket, black bob with a grey streak, sunglasses up, boots, dry smirk
const GENX = {
  pose: { pivot: [148, 330], tilt: -0.07 },
  ground: [96, 196],
  H: { x: 153, y: 166, a: 46, b: 59, nTop: 2.0, nBot: 1.9, egg: -0.05, asym: 0.0, rot: -0.04, turn: -0.22, bumps: [[0.15, 0.22, 3], [Math.PI - 0.15, 0.22, 3], [Math.PI / 2, 0.3, -2]] },
  F: {
    eyeY: 0.04, es: 0.38, eye: [4.4, 5.4], lash: true, shades: true, shockEye: [0.2, 0.25],
    brow: { y: 0.31, len: 0.42, w: 4.8, neutral: [[0, -2.2], [11, 0.8]], shock: [[11, 3], [13, 3]], arch: 3 },
    nose: { kind: "hook", len: 0.38, out: 9 }, mouth: "smirk", mouthY: 0.58, mouthW: 0.38, sm: { w: 0.9, h: 0.32, nTop: 2.6, nBot: 1.7, rot: 0.28, teeth: "top" },
  },
  ear: { rx: 8, ry: 12, y: 0.1 },
  part(H) { return [H.x + H.a * 0.3, H.y - H.b - 6]; },
  hairBack(g, s) { // layered shoulder-length bob, ends flicked out, drawn as ink strands over pale grey
    const H = this.H, part = this.part(H), endY = H.y + 74;
    const P = shp([[H.x - 40, H.y - H.b - 2], [H.x + 34, H.y - H.b - 4], [H.x + H.a + 14, H.y - 12], [H.x + H.a + 18, H.y + 36], [H.x + H.a + 30, H.y + 72], [H.x + H.a + 6, H.y + 78], [H.x + 4, H.y + 72], [H.x - H.a + 2, H.y + 80], [H.x - H.a - 28, H.y + 74], [H.x - H.a - 18, H.y + 36], [H.x - H.a - 14, H.y - 12]], s + 1, 1.2);
    fill(g, P, COL.x.hair); shade(g, P, { color: COL.x.hair, s: 7 });
    flowHair(g, P, H, { part, seed: s + 2, endY, offs: [-6, 34], step: 2.4, w: 1.5, flick: 14, color: mix(COL.x.hair, INK, 0.6) });
    ink(g, P, { w: LW * 0.8, seed: s + 4 });
  },
  hair(g, H, s, shock, X) {
    const part = this.part(H), endY = H.y + H.b * 0.4;
    const P = shp([[H.x - H.a - 11, H.y + H.b * 0.4], [H.x - H.a - 10, H.y - H.b * 0.4], [H.x - H.a * 0.5, H.y - H.b - 9], part, [H.x + H.a * 0.8, H.y - H.b * 0.82], [H.x + H.a + 9, H.y - H.b * 0.3], [H.x + H.a + 10, H.y + H.b * 0.38], [H.x + H.a - 2, H.y + H.b * 0.05], [H.x + H.a * 0.6, H.y - H.b * 0.64], [H.x + H.a * 0.35, H.y - H.b * 0.74], [H.x - H.a * 0.1, H.y - H.b * 0.66], [H.x - H.a * 0.55, H.y - H.b * 0.44], [H.x - H.a * 0.82, H.y - H.b * 0.02], [H.x - H.a * 0.86, H.y + H.b * 0.34]], s + 3, 0.7);
    fill(g, P, COL.x.hair); shade(g, P, { color: COL.x.hair, s: 6 });
    // grey streak = the strand band next to the parting, left paper-light and only sparsely drawn
    const lit = (side, off) => side < 0 && off > -9 && off < 3;
    const band = [...strandPath(H, part, -1, -9, endY, 6), ...strandPath(H, part, -1, 3, endY, 6).reverse()];
    g.save(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    fill(g, band, COL.x.streak); flatShadow(g, band, tone(COL.x.streak), -3, -4);
    g.restore();
    flowHair(g, P, H, { part, seed: s + 4, endY, offs: [-26, 14], step: 2.4, w: 1.5, light: lit, flick: 4, color: mix(COL.x.hair, INK, 0.6) });
    ink(g, P, { w: LW * 0.72, seed: s + 6, gap: 0.05 });
    // sunglasses pushed up on the head (unless they are on the nose: cool / shadesDown)
    if (X.ex.eyes !== "shades" && X.ex.eyes !== "peek") for (const side of [-1, 1]) {
      const L = blob(H.x + side * 17 + 4, H.y - H.b - 3, 13, 8.5, { seed: s + 10 + side, wob: 0.05, nTop: 2.6, nBot: 1.7, rot: side * 0.12 });
      ink(g, L, { w: 3.5, seed: s + 12 + side, pieces: 1, k: 0.2, color: PAPER });
      fill(g, L, COL.x.shades);
      ink(g, L, { w: 2.2, seed: s + 13 + side, pieces: 1, k: 0.3 });
    }
    if (X.ex.eyes !== "shades" && X.ex.eyes !== "peek") brush(g, [[H.x - 1, H.y - H.b - 5], [H.x + 4, H.y - H.b - 8], [H.x + 9, H.y - H.b - 5]], 2.6, s + 14, [0.1, 0.1]);
    const ex = H.x - X.d0 * (H.a + 6), ey = H.y + H.b * 0.42; // small hoop earring
    ink(g, blob(ex, ey, 4, 5, { seed: s + 15, wob: 0.06 }), { w: 1.8, seed: s + 16, pieces: 1 });
  },
  over(g, X, s, shock) { // one forehead line, crow's feet, short smile lines
    const { H, E, fx, ey, mx, my, d } = X;
    brush(g, [[fx - H.a * 0.2, ey - H.b * 0.52], [fx + 1, ey - H.b * 0.56], [fx + H.a * 0.2, ey - H.b * 0.53]], 1.5, s + 400, [0.4, 0.4]);
    for (const e of E) {
      const ox = e.x + e.side * mixv(10, 8, e.f);
      brush(g, [[ox, e.y - 1], [ox + e.side * 5, e.y - 3]], 1.4, s + 401 + e.side, [0.3, 0.5]);
      brush(g, [[ox, e.y + 2], [ox + e.side * 5, e.y + 4]], 1.4, s + 403 + e.side, [0.3, 0.5]);
    }
    if (!shock) for (const side of [-1, 1]) brush(g, [[mx + side * 18 * X.sq(side), my - 12], [mx + side * 21 * X.sq(side), my - 4]], 1.6, s + 410 + side, [0.3, 0.5]);
    if (X.ex.eyes === "shades" || X.ex.eyes === "peek") shadesOn(g, X, s + 440, X.ex.eyes === "peek");
  },
  legs(g, s) {
    shoe(g, 104, -1, { len: 30, h: 15, kind: "boot", color: COL.x.shoe, sole: COL.x.sole, seed: s + 1 });
    shoe(g, 152, 1, { len: 30, h: 15, kind: "boot", color: COL.x.shoe, sole: COL.x.sole, seed: s + 2 });
    pants(g, [[130, 330], [118, 404], [106, 470]], [[168, 323], [160, 405], [152, 470]], [32, 23, 19], [32, 23, 19], { color: COL.x.pants, seed: s + 3, crotchY: 352 });
  },
  torso(g, s, sh = 0) { // body + clothes without the arms (sh = shoulder lift for a shrug)
    const L = (P) => shrugPts(P, 238, sh); const A = COL.x.top;
    withDy(g, () => this.hairBack(g, s + 100));
    neck(g, [151, 214], [148, 238], 18, s + 4, 222);
    garment(g, L([[132, 232], [104, 244], [100, 280], [106, 312], [112, 338], [150, 342], [184, 334], [190, 310], [194, 278], [190, 242], [162, 232], [147, 244]]), COL.x.tee, s + 5, { });
    garment(g, L([[132, 232], [102, 242], [96, 276], [100, 312], [104, 334], [130, 337], [137, 300], [134, 262], [140, 240]]), A, s + 6, { wash: true });
    garment(g, L([[162, 232], [192, 242], [198, 276], [194, 310], [190, 330], [166, 334], [160, 300], [162, 262], [156, 240]]), A, s + 7, { wash: true, dbl: 0.18 });
    garment(g, L([[128, 230], [140, 236], [140, 268], [128, 258], [114, 248]]), A, s + 8, { wash: true, w: LW * 0.7 });
    garment(g, L([[166, 230], [156, 236], [157, 266], [168, 256], [182, 246]]), A, s + 9, { wash: true, w: LW * 0.7 });
    brush(g, [[178, 278], [180, 300]], 1.8, s + 10, [0.2, 0.2]);
  },
  top(g, s) {
    const A = COL.x.top;
    this.torso(g, s);
    limb(g, [[101, 246], [95, 292], [100, 334]], [26, 22, 19], { color: A, wash: true, seed: s + 11 });
    hand(g, 100, 336, Math.PI / 2 + 0.05, 13, s + 12, { kind: "relax", side: -1 });
    limb(g, [[192, 246], [220, 290], [186, 326]], [26, 22, 20], { color: A, wash: true, seed: s + 13 });
    hand(g, 186, 328, Math.PI * 0.82, 13, s + 14, { kind: "fist", side: 1 });
  },
};

// ----- Boomer: 70, 3/4 view, stooped forward lean (hump + belly), olive cardigan, high belt, cane, bald, big ears/nose
const BOOM = {
  pose: { pivot: [148, 368], tilt: 0.13 },
  ground: [104, 250],
  H: { x: 170, y: 206, a: 53, b: 56, nTop: 2.1, nBot: 1.65, egg: 0.13, asym: 0.0, rot: 0.05, turn: 0.32, turnMax: 0.6, bumps: [[0.85, 0.3, 6], [2.3, 0.3, 6], [-Math.PI / 2, 0.5, 2]] },
  F: {
    eyeY: -0.02, es: 0.39, eye: [4.3, 4.8], shockEye: [0.17, 0.21],
    brow: { y: 0.27, len: 0.5, w: 5.8, bushy: true, color: COL.boomer.brow, neutral: [[2, -2.4], [6, -1.4]], shock: [[13, 3], [15, 3]] },
    nose: { kind: "bulb", len: 0.52, out: 16, color: COL.boomer.nose }, mouth: "purse", mouthY: 0.7, mouthW: 0.32, sm: { y: 0.5, w: 0.85, h: 0.46, nTop: 2.2, nBot: 1.6, rot: 0.05, teeth: "bottom" },
  },
  ear: { rx: 14, ry: 22, y: 0.14 },
  hair(g, H, s, shock, X) { // white cloud puffs over the ears, bald dome with a few combed wisps
    const Hp = headShape(H, shock, s);
    const at = (t, lift) => { let best = Hp[0], bd = 9; for (const p of Hp) { const d = Math.abs(angDiff(Math.atan2(p[1] - H.y, p[0] - H.x), t)); if (d < bd) { bd = d; best = p; } } const dx = best[0] - H.x, dy = best[1] - H.y, l = Math.hypot(dx, dy); return [best[0] + (dx / l) * lift, best[1] + (dy / l) * lift]; };
    for (const side of [-1, 1]) {
      const k = mixv(1, 0.8, X.f(side)), r = rng(s + side * 9);
      const [cx, cy] = at(side < 0 ? Math.PI * 1.1 : Math.PI * 1.9, 3 * k), rx = 11 * k, ry = 19, pts = [];
      for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI * 2, R = 1 + 0.2 * Math.abs(Math.sin(t * 3.5 + r())); pts.push([cx + Math.cos(t) * rx * R, cy + Math.sin(t) * ry * R]); }
      const P = rotPts(wobble(pts, 0.5, s + side, true), side * 0.35, cx, cy);
      fill(g, P, COL.boomer.hair);
      shade(g, P, { color: COL.boomer.hair, s: 4 });
      ink(g, P, { w: LW * 0.5, seed: s + side * 3.3, pieces: 1, k: 0.5 });
      brush(g, [[cx - side * 2, cy - 8], [cx + side * 4, cy - 3], [cx + side * 1, cy + 3]], 1.4, s + side * 4.4, [0.3, 0.4]);
      brush(g, [[cx + side * 1, cy + 6], [cx + side * 6, cy + 10]], 1.3, s + side * 5.4, [0.3, 0.4]);
    }
    brush(g, [[H.x - H.a * 0.45, H.y - H.b * 0.86], [H.x - H.a * 0.05, H.y - H.b * 0.99], [H.x + H.a * 0.4, H.y - H.b * 0.9]], 1.4, s + 9, [0.3, 0.4]);
    brush(g, [[H.x - H.a * 0.35, H.y - H.b * 0.78], [H.x + H.a * 0.1, H.y - H.b * 0.88], [H.x + H.a * 0.45, H.y - H.b * 0.8]], 1.2, s + 10, [0.3, 0.4]);
  },
  over(g, X, s, shock) {
    const { H, E, fx, ey, mx, my, d } = X;
    for (const side of [-1, 1]) fill(g, blob(fx + side * 0.46 * H.a * X.sq(side), ey + 0.36 * H.b, 0.13 * H.a, 0.08 * H.a, { wob: 0.06, seed: s + 498 + side }), mix(SKIN, BLUSH, 0.45));
    for (let i = 0; i < 3; i++) brush(g, [[fx - H.a * (0.36 - i * 0.04), ey - H.b * (0.52 + i * 0.12)], [fx, ey - H.b * (0.56 + i * 0.12) - 1], [fx + H.a * (0.32 - i * 0.04), ey - H.b * (0.52 + i * 0.12)]], 1.6, s + 500 + i, [0.35, 0.35]);
    for (const e of E) {
      const ox = e.x + e.side * mixv(12, 9, e.f);
      for (let i = -1; i <= 1; i++) brush(g, [[ox, e.y + i * 3], [ox + e.side * 6, e.y + i * 5 - 1]], 1.3, s + 510 + i + e.side * 3, [0.3, 0.5]);
      brush(g, [[e.x - 5, e.y + 7], [e.x, e.y + 9.5], [e.x + 6, e.y + 7]], 1.4, s + 520 + e.side, [0.3, 0.3]);
      if (!shock) brush(g, [[e.x - 7, e.y - 1], [e.x - 1, e.y - 5.5], [e.x + 7, e.y - 1.5]], 2.4, s + 525 + e.side, [0.3, 0.3]); // heavy lids
    }
    for (const side of [-1, 1]) {
      const k = mixv(1.1, 0.8, X.f(side)) * X.sq(side);
      brush(g, [[fx + side * 14 * k + X.dd * 4, ey + H.b * 0.3], [mx + side * 19 * k, my - 2], [mx + side * 17 * k, my + 10]], 1.9, s + 530 + side, [0.3, 0.4]);
      brush(g, [[mx + side * 26 * k, my + 10], [mx + side * 24 * k, my + 20]], 1.5, s + 540 + side, [0.4, 0.4]);
    }
    brush(g, [[mx - 10, my + 22], [mx + 2, my + 26], [mx + 12, my + 22]], 1.4, s + 545, [0.4, 0.4]); // chin crease
    const up = CUR.pose === "facepalm"; // facepalm: readers pushed up onto the forehead
    if (up) { g.save(); g.translate(0, -27); }
    for (const e of E) { // half-moon readers low on the nose
      const yy = e.y + 9, rx = 11 * e.k, P = shp([[e.x - rx, yy - 3], [e.x + rx, yy - 3], [e.x + rx * 0.8, yy + 6], [e.x, yy + 8], [e.x - rx * 0.8, yy + 6]], s + 550 + e.side, 0.3);
      ink(g, P, { w: 2.6, seed: s + 560 + e.side, pieces: 1, k: 0.4 });
    }
    const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
    brush(g, [[a.x + 11 * a.k, a.y + 6], [(a.x + b.x) / 2, a.y + 4], [b.x - 11 * b.k, b.y + 6]], 2.2, s + 570, [0.1, 0.1]);
    brush(g, [[a.x - 11 * a.k, a.y + 6], [H.x - H.a * 0.98, a.y + 2]], 2, s + 571, [0.1, 0.4]);
    if (up) g.restore();
  },
  legs(g, s) {
    shoe(g, 128, 1, { len: 30, h: 13, kind: "loafer", color: COL.boomer.shoe, sole: COL.boomer.sole, seed: s + 2 });
    shoe(g, 173, 1, { len: 32, h: 13, kind: "loafer", color: COL.boomer.shoe, sole: COL.boomer.sole, seed: s + 3 });
    pants(g, [[132, 356], [141, 428], [131, 488]], [[168, 354], [184, 424], [175, 488]], [36, 28, 23], [36, 28, 23], { color: COL.boomer.pants, seed: s + 4, crotchY: 394 });
  },
  torso(g, s, sh = 0) { // body + clothes without the arms (sh = shoulder lift for a shrug)
    const L = (P) => shrugPts(P, 270, sh); const A = COL.boomer.top;
    neck(g, [178, 250], [164, 274], 26, s + 5, 262);
    // knit cardigan worn on the body: one garment, rounded shoulders, the belly pushing the front open
    garment(g, L([[150, 266], [128, 268], [112, 280], [104, 304], [102, 338], [104, 380], [140, 388], [192, 388], [216, 376], [226, 346], [222, 314], [212, 288], [200, 272], [184, 262]]), A, s + 15, { wash: true, dbl: 0.16 });
    // front opening (centre-front sits right of middle in 3/4): polo, high belt, trousers wrapped over the belly
    const open = shp(L([[160, 268], [184, 263], [194, 292], [206, 326], [211, 356], [206, 389], [172, 389], [167, 352], [163, 316], [159, 288]]), s + 40, 0.5);
    g.save(); g.beginPath(); open.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    fill(g, open, COL.boomer.tee); flatShadow(g, open, tone(COL.boomer.tee), -4, -5);
    const tr = [[140, 346], [240, 336], [240, 400], [140, 400]];
    fill(g, tr, COL.boomer.pants); fill(g, [[140, 352], [240, 342], [240, 366], [140, 372]], tone(COL.boomer.pants));
    fill(g, shp([[140, 342], [240, 332], [240, 341], [140, 351]], s + 42, 0.3, true), COL.boomer.belt);
    brush(g, [[140, 342], [240, 332]], 1.6, s + 50, [0, 0]); brush(g, [[140, 351], [240, 341]], 1.6, s + 51, [0, 0]);
    const bk = shp([[186, 336], [197, 335], [198, 345], [187, 346]], s + 43, 0.3, true); fill(g, bk, COL.boomer.buckle); ink(g, bk, { w: 1.8, seed: s + 44, pieces: 1 });
    brush(g, L([[172, 276], [174, 302]]), 1.8, s + 7, [0.1, 0.2]); dab(g, 175, 288, 1.8, 1.8, INK, s + 8); dab(g, 176, 297, 1.8, 1.8, INK, s + 9);
    g.restore();
    // the cardigan's front bands: buttons on one, the other band hanging open over the belly
    brush(g, L([[160, 268], [159, 290], [163, 318], [167, 352], [172, 389]]), LW * 0.85, s + 45, [0.1, 0.05]);
    brush(g, L([[184, 263], [194, 292], [206, 326], [211, 356], [206, 389]]), LW * 1.05, s + 46, [0.1, 0.05]);
    for (let i = 0; i < 4; i++) { const y = 300 + i * 24; dab(g, 158 + (y - 300) * 0.12, y, 2.8, 2.8, INK, s + 17 + i); }
    // ribbed hem + patch pocket: reads as knit
    const hemY = (x) => (x < 140 ? lerp(380, 388, (x - 104) / 36) : x < 192 ? 388 : lerp(388, 376, (x - 192) / 24));
    brush(g, [[106, hemY(106) - 8], [140, hemY(140) - 8], [166, hemY(166) - 8]], 1.6, s + 47, [0.1, 0.1]);
    for (let x = 110; x < 164; x += 6) brush(g, [[x, hemY(x) - 7], [x + 0.6, hemY(x) - 1]], 1.2, s + 48 + x, [0.2, 0.2]);
    brush(g, [[118, 340], [119, 362], [144, 364], [145, 342]], 1.8, s + 49, [0.1, 0.1]);
    garment(g, L([[150, 266], [168, 274], [160, 290]]), COL.boomer.tee, s + 10, { w: LW * 0.6, sharp: true, wob: 0.3 });
    garment(g, L([[188, 262], [172, 274], [184, 290]]), COL.boomer.tee, s + 11, { w: LW * 0.6, sharp: true, wob: 0.3 });
  },
  top(g, s) {
    const A = COL.boomer.top, pose = this.pose;
    this.torso(g, s);
    // far arm hanging at his side (sleeve continuous with the body), ribbed cuff
    limb(g, [[118, 280], [104, 326], [112, 366]], [26, 23, 21], { color: A, wash: true, seed: s + 1 });
    for (const u of [-6, 0, 6]) brush(g, [[112 + u, 360], [112 + u * 1.05, 366]], 1.1, s + 50 + u, [0.2, 0.2]);
    hand(g, 113, 368, Math.PI / 2 + 0.15, 12, s + 2, { kind: "relax", side: 1 });
    // near arm reaching forward onto the cane
    limb(g, [[200, 274], [212, 318], [232, 344]], [26, 23, 21], { color: A, wash: true, seed: s + 23 });
    const foot = toLocal(pose, [244, 499]);
    const caneP = [[236, 352], [lerp(236, foot[0], 0.5), lerp(352, foot[1], 0.5)], foot], hook = [[224, 356], [227, 344], [238, 342], [240, 354]];
    brush(g, caneP, 8, s + 24, [0.02, 0.03]); brush(g, hook, 8, s + 25, [0.15, 0.03]);
    brush(g, caneP, 4.2, s + 27, [0.02, 0.03], { color: COL.boomer.cane, jit: 0.05 }); brush(g, hook, 4.2, s + 28, [0.15, 0.03], { color: COL.boomer.cane, jit: 0.05 });
    hand(g, 234, 348, Math.PI / 2 - 0.3, 13, s + 26, { kind: "fist", side: -1 });
  },
};

// ================================================================ video 01 poses
// A pose = overrides of the person: pose frame {pivot, tilt}, H (head position), legs(g,s), top(g,s) in the torso frame,
// after(g,s) drawn over the head (props in front of the face, flying things), seatY for seated poses, props list.
/** shoulder lift: points above y0 rise by dy, fading out over `band` px below it (shrug / arms up) */
function shrugPts(P, y0, dy, band = 30) { return dy ? P.map(([x, y]) => [x, y - dy * clamp01((y0 + band - y) / band)]) : P; }

/** sleeve tube (shoulder -> elbow -> wrist) + hand. h: { kind, side (thumb side), ang (default = forearm direction), s, off } */
function arm(g, path, widths, color, seed, h = {}) {
  limb(g, path, widths, { color, wash: true, seed });
  if (h.kind === "none") return;
  const [x, y] = path[path.length - 1], p = path[path.length - 2];
  const ang = h.ang ?? Math.atan2(y - p[1], x - p[0]), off = h.off ?? 0;
  hand(g, x + Math.cos(ang) * off, y + Math.sin(ang) * off, ang, h.s ?? 13, seed + 30, { kind: h.kind || "relax", side: h.side ?? 1, cast: h.cast });
}
/** two or three little brush arcs (waving, jingling, shaking) around (x, y) */
function ticks(g, x, y, r, a0, seed, n = 2, w = 2) {
  for (let i = 0; i < n; i++) {
    const R = r + i * 7, a = a0 + (i - (n - 1) / 2) * 0.08;
    brush(g, [[x + Math.cos(a - 0.45) * R, y + Math.sin(a - 0.45) * R], [x + Math.cos(a) * (R + 1.5), y + Math.sin(a) * (R + 1.5)], [x + Math.cos(a + 0.45) * R, y + Math.sin(a + 0.45) * R]], w, seed + i, [0.35, 0.35]);
  }
}
/** short speed lines behind a flying thing (direction ang = where it is going) */
function speed(g, x, y, ang, seed, n = 3, len = 12) {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * 6, bx = x - c * (8 + (i % 2) * 4) - s * o, by = y - s * (8 + (i % 2) * 4) + c * o;
    brush(g, [[bx, by], [bx - c * len, by - s * len]], 1.8, seed + i, [0.1, 0.7]);
  }
}

// ----- Gen Alpha
ALPHA.poses = {
  cheer: { // both arms up, a spray of gold coins
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 4);
      arm(g, [[124, 362], [92, 350], [74, 318]], [22, 20, 18], A, s + 17, { kind: "wave", side: 1, s: 13, ang: -Math.PI / 2 - 0.35 });
      arm(g, [[178, 360], [214, 352], [236, 322]], [22, 20, 18], A, s + 18, { kind: "wave", side: -1, s: 13, ang: -Math.PI / 2 + 0.4 });
    },
    after(g, s) {
      const r = rng(s + 77);
      const C = [[58, 278, 8], [40, 250, 6.5], [80, 246, 7.5], [56, 214, 7], [96, 204, 6], [30, 216, 5.5], [76, 180, 5.5],
        [250, 284, 8], [270, 254, 6.5], [232, 244, 7.5], [258, 214, 7], [214, 202, 6], [280, 222, 5.5], [238, 178, 5.5], [150, 196, 6.5], [124, 184, 5], [180, 186, 5.5]];
      for (const [x, y, rr] of C) coin(g, x, y, rr, s + x * 0.37 + y * 0.11, { squash: 0.3 + r() * 0.7, rot: (r() - 0.5) * 1.4 });
      for (const [x, y, a] of [[44, 288, -2.1], [262, 296, -1.0], [150, 214, -1.57]]) speed(g, x, y, a, s + x, 2, 9);
    },
  },
  shrug: {
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 7);
      arm(g, [[120, 360], [100, 394], [78, 384]], [22, 20, 18], A, s + 17, { kind: "open", side: 1, ang: Math.PI + 0.3, s: 12.5 });
      arm(g, [[180, 358], [202, 392], [224, 380]], [22, 20, 18], A, s + 18, { kind: "open", side: -1, ang: -0.3, s: 12.5 });
    },
  },
};


/** brush capitals for short labels (S T A F only need to exist; unknown letters are skipped). x, y = top-left, h = cap height */
const GLYPHS = {
  S: [[[0.92, 0.16], [0.6, 0], [0.16, 0.08], [0.1, 0.36], [0.5, 0.5], [0.88, 0.64], [0.86, 0.92], [0.44, 1.02], [0.06, 0.86]]],
  T: [[[0, 0.02], [1, 0]], [[0.5, 0.02], [0.52, 1]]],
  A: [[[0, 1], [0.48, 0], [0.54, 0], [1, 1]], [[0.22, 0.64], [0.8, 0.62]]],
  F: [[[0.14, 1], [0.12, 0.02], [0.96, 0]], [[0.14, 0.48], [0.74, 0.47]]],
};
function letters(g, text, x, y, h, seed, w = 1.9, color = INK) {
  let cx = x;
  for (const ch of text) {
    for (const [i, P] of (GLYPHS[ch] || []).entries()) brush(g, P.map(([u, v]) => [cx + u * h * 0.66, y + v * h]), w, seed + cx + i, [0.12, 0.12], { color, smooth: ch === "S" });
    cx += h * 0.66 + h * 0.3;
  }
}
/** the pink phone (same as the default pose), centre x, y, rotation */
function phone(g, x, y, rot, seed) {
  const P = rotPts([[x - 8, y - 16], [x + 8, y - 17], [x + 9, y + 15], [x - 7, y + 16]], rot, x, y);
  const ph = shp(P, seed, 0.3, true);
  fill(g, ph, COL.z.prop); shade(g, ph, { color: COL.z.prop, s: 3 }); ink(g, ph, { w: LW * 0.55, seed: seed + 3, pieces: 1 });
  const [cx, cy] = rotPts([[x + 1, y - 11]], rot, x, y)[0]; dab(g, cx, cy, 2.2, 2.2, INK, seed + 1);
}

// ----- Gen Z
const zPhoneArm = (g, s) => { // the default right arm with the phone held at the chest
  limb(g, [[195, 268], [212, 318], [186, 318]], [30, 28, 26], { color: COL.z.top, wash: true, seed: s + 13 });
  const ph = shp([[166, 284], [182, 282], [184, 314], [168, 316]], s + 14, 0.3, true);
  fill(g, ph, COL.z.prop); shade(g, ph, { color: COL.z.prop, s: 3 }); ink(g, ph, { w: LW * 0.55, seed: s + 17, pieces: 1 }); dab(g, 177, 289, 2.2, 2.2, INK, s + 15);
  hand(g, 186, 314, Math.PI + 0.35, 12, s + 16, { kind: "grip", side: 1 });
};
ZED.poses = {
  wave: { // free hand up waving, phone in the other
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s, 2);
      arm(g, [[106, 272], [70, 262], [56, 220]], [32, 30, 28], A, s + 10, { kind: "wave", side: 1, s: 14, ang: -Math.PI / 2 - 0.3 });
      zPhoneArm(g, s);
    },
    after(g, s) { ticks(g, 50, 202, 20, Math.PI + 0.35, s + 50, 2, 2.2); ticks(g, 50, 202, 20, -Math.PI / 2 - 0.25, s + 60, 2, 2.2); },
  },
  toss: { // "I quit": one arm flung up and out, the STAFF badge flying off the hand; phone in the other hand
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s, 3);
      limb(g, [[100, 268], [86, 320], [92, 366]], [32, 30, 30], { color: A, wash: true, seed: s + 10 });
      phone(g, 92, 386, 0.08, s + 20);
      hand(g, 93, 368, Math.PI / 2 + 0.1, 11.5, s + 11, { kind: "grip", side: 1 });
      arm(g, [[190, 272], [226, 246], [248, 206]], [30, 28, 26], A, s + 13, { kind: "wave", side: -1, s: 14 });
    },
    after(g, s) {
      // lanyard: an inked ribbon loop trailing from the badge back toward the open hand
      const cx = 236, cy = 134, rot = 0.32, strap = "#2fb5a5";
      const loop = [[cx - 6, cy - 14], [cx - 26, cy - 40], [cx - 4, cy - 72], [cx + 30, cy - 60], [cx + 34, cy - 26], [cx + 8, cy - 14]];
      brush(g, loop, 7.5, s + 30, [0.05, 0.05]); brush(g, loop, 4.2, s + 31, [0.05, 0.05], { color: strap, jit: 0.05 });
      g.save(); g.translate(cx, cy); g.rotate(rot);
      const card = shp([[-29, -15], [29, -16], [30, 16], [-28, 17]], s + 32, 0.4, true);
      const band = shp([[-29, -15], [29, -16], [29, -6], [-29, -5]], s + 33, 0.3, true);
      fill(g, card, PAPER); shade(g, card, { color: PAPER, s: 3 });
      g.save(); trace(g, card); g.clip(); fill(g, band, mix(strap, COL.z.top, 0.25)); g.restore();
      ink(g, card, { w: LW * 0.55, seed: s + 34, pieces: 1 });
      fill(g, shp([[-5, -19], [5, -19], [5, -12], [-5, -12]], s + 35, 0.2, true), "#c9cdd6");
      ink(g, shp([[-5, -19], [5, -19], [5, -12], [-5, -12]], s + 35, 0.2, true), { w: 1.6, seed: s + 36, pieces: 1 });
      letters(g, "STAFF", -23, -1.5, 10.5, s + 40, 2.1);
      g.restore();
      speed(g, cx - 4, cy + 30, -1.0, s + 50, 3, 11);
    },
  },
  point: { // guru pose: one hand points up and out, the other open, palm up
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s, 2);
      arm(g, [[104, 272], [82, 318], [56, 312]], [32, 30, 28], A, s + 10, { kind: "open", side: 1, ang: Math.PI + 0.2, s: 13.5 });
      arm(g, [[190, 270], [226, 246], [246, 206]], [30, 28, 26], A, s + 13, { kind: "point", side: -1, s: 14, ang: -1.1 });
    },
  },
  shrug: {
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s, 8);
      arm(g, [[104, 266], [84, 314], [58, 302]], [32, 30, 28], A, s + 10, { kind: "open", side: 1, ang: Math.PI + 0.3, s: 13.5 });
      arm(g, [[192, 266], [214, 314], [240, 302]], [30, 28, 26], A, s + 13, { kind: "open", side: -1, ang: -0.3, s: 13.5 });
    },
  },
};


const BRASS = "#d9b44a", STEEL = "#c3c8d2";
/** a key: bow (with its hole) at x, y on the ring, blade of length len pointing along ang, teeth on one edge */
function key(g, x, y, ang, len, seed, color = BRASS, big = 1) {
  const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [x + (u * c - v * s) * big, y + (u * s + v * c) * big];
  const blade = shp([at(11, -2.6), at(13 + len, -2.4), at(15 + len, 0), at(13 + len, 2.6), at(13 + len * 0.8, 2.6), at(12 + len * 0.74, 5), at(13 + len * 0.62, 2.6), at(12 + len * 0.52, 5.2), at(13 + len * 0.42, 2.6), at(11, 2.8)], seed, 0.25, true);
  fill(g, blade, color); shade(g, blade, { color, s: 1.6 }); ink(g, blade, { w: 1.9, seed: seed + 1, pieces: 1, k: 0.4 });
  const [bx, by] = at(7, 0), bow = blob(bx, by, 7.6 * big, 6.6 * big, { wob: 0.06, seed: seed + 2, rot: ang, nTop: 2.4, nBot: 2.2 });
  fill(g, bow, color); shade(g, bow, { color, s: 1.8 }); ink(g, bow, { w: 2.2, seed: seed + 3, pieces: 1, k: 0.4 });
  const [hx, hy] = at(4, 0); dab(g, hx, hy, 2.1 * big, 2.1 * big, INK, seed + 4);
}
/** a split key ring (hand-drawn loop) at x, y radius r */
function ring(g, x, y, r, seed) {
  const P = blob(x, y, r, r * 0.94, { wob: 0.06, seed, n: 60 });
  ink(g, P, { w: 2.1, seed: seed + 1, pieces: 1, k: 0.3 });
  brush(g, P.slice(8, 30).map(([px, py]) => [x + (px - x) * 0.78, y + (py - y) * 0.78]), 1.2, seed + 2, [0.3, 0.3], { color: STEEL });
}
/** comically huge avocado toast on a plate tilted toward the viewer */
function avoToast(g, x, y, seed) {
  const plate = blob(x, y, 50, 22, { wob: 0.05, seed, rot: -0.06, nTop: 2.1, nBot: 2.0 });
  fill(g, plate, PAPER); shade(g, plate, { color: PAPER, s: 4 });
  ink(g, plate, { w: LW * 0.62, seed: seed + 1, pieces: 1 });
  ink(g, blob(x - 1, y - 1, 38, 15, { wob: 0.05, seed: seed + 2, rot: -0.06 }), { w: 1.4, seed: seed + 3, pieces: 1, k: 0.3, color: mix(PAPER, COOL, 0.35) });
  const tx = x - 2, ty = y - 14, R = rng(seed + 4);
  // the slice: crust edge below (thickness), then the top face with its domed top
  const top = shp([[tx - 36, ty + 8], [tx - 38, ty - 12], [tx - 30, ty - 30], [tx - 12, ty - 38], [tx + 10, ty - 38], [tx + 28, ty - 31], [tx + 37, ty - 14], [tx + 35, ty + 9], [tx, ty + 12]], seed + 5, 0.8);
  const side = movePts(top, 1.5, 6);
  fill(g, side, "#9c5a2c"); ink(g, side, { w: LW * 0.6, seed: seed + 6, pieces: 1 });
  fill(g, top, "#b9773e"); ink(g, top, { w: LW * 0.62, seed: seed + 7, pieces: 1 });
  const crumb = shp([[tx - 30, ty + 4], [tx - 32, ty - 12], [tx - 25, ty - 26], [tx - 10, ty - 32], [tx + 9, ty - 32], [tx + 23, ty - 26], [tx + 31, ty - 12], [tx + 29, ty + 5], [tx, ty + 7]], seed + 8, 0.6);
  fill(g, crumb, "#ecc887");
  // smashed avocado with a lumpy edge, darker chunks, chilli flakes
  const av = [];
  for (let i = 0; i < 26; i++) { const t = (i / 26) * Math.PI * 2, rr = 1 + 0.12 * Math.sin(t * 5 + 1) + (R() - 0.5) * 0.12; av.push([tx + Math.cos(t) * 25 * rr, ty - 12 + Math.sin(t) * 16 * rr]); }
  const A = wobble(smooth(av, true, 1.2), 0.6, seed + 9, true);
  fill(g, A, "#93c24e"); shade(g, A, { color: "#93c24e", s: 3 });
  ink(g, A, { w: 1.8, seed: seed + 10, pieces: 1, k: 0.4 });
  for (let i = 0; i < 6; i++) dab(g, tx - 16 + R() * 32, ty - 22 + R() * 18, 3 + R() * 2, 2.2 + R() * 1.4, "#5f8f2c", seed + 11 + i, R() * 3);
  for (let i = 0; i < 9; i++) dab(g, tx - 18 + R() * 36, ty - 24 + R() * 22, 1.1, 0.9, "#c8442a", seed + 20 + i, R() * 3);
}

// ----- Millennial
const millPocketArm = (g, s) => { // default left arm, hand in the pocket
  limb(g, [[106, 254], [96, 302], [116, 340]], [26, 23, 20], { color: COL.millennial.top, wash: true, seed: s + 12 });
  brush(g, [[110, 344], [124, 341]], 2.2, s + 13, [0.2, 0.2]);
};
MILL.poses = {
  holdUp: { // prop "keys" (house keys on a ring) or "toast" (huge avocado toast on a plate), held up high
    props: ["keys", "toast"],
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s, 4);
      millPocketArm(g, s);
      if (CUR.prop === "toast") arm(g, [[184, 266], [230, 226], [240, 178]], [26, 24, 21], A, s + 14, { kind: "none" });
      else arm(g, [[184, 266], [228, 222], [236, 172]], [26, 24, 21], A, s + 14, { kind: "none" });
    },
    after(g, s) {
      if (CUR.prop === "toast") {
        avoToast(g, 232, 134, s + 60);
        hand(g, 244, 172, Math.PI + 0.25, 14, s + 44, { kind: "open", side: -1 });
      } else {
        key(g, 229, 146, -2.35, 22, s + 62, STEEL, 1.3);
        key(g, 243, 146, -0.8, 24, s + 66, BRASS, 1.3);
        key(g, 236, 144, -1.62, 20, s + 70, mix(BRASS, STEEL, 0.45), 1.15);
        ring(g, 236, 153, 8.5, s + 60);
        hand(g, 236, 178, -Math.PI / 2 - 0.08, 14.5, s + 44, { kind: "fist", side: -1 });
        ticks(g, 236, 118, 50, -2.45, s + 80, 2, 2.2); ticks(g, 236, 118, 50, -0.7, s + 84, 2, 2.2);
      }
    },
  },
  floor: { // sitting on the floor hugging his knees
    pose: { pivot: [150, 470], tilt: -0.02 },
    H: { x: 153, y: 296 },
    seatY: 490,
    legs() {},
    top(g, s) {
      const A = COL.millennial.top, P = COL.millennial.pants, dy = 296 - 178;
      // hips and thighs behind the shins, spreading at the sides
      garment(g, [[106, 456], [126, 444], [174, 444], [196, 456], [204, 480], [196, 494], [104, 494], [96, 480]], P, s + 1, { w: LW * 0.9 });
      g.save(); g.translate(-3, dy); this.torso(g, s); g.restore();
      shoe(g, 123, -1, { len: 27, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole, seed: s + 2 });
      shoe(g, 177, 1, { len: 27, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole, seed: s + 3 });
      // shins standing up in front, knees on top
      garment(g, [[112, 412], [114, 394], [129, 386], [143, 392], [146, 410], [142, 450], [139, 488], [113, 488], [111, 450]], P, s + 4, { w: LW * 0.92 });
      garment(g, [[154, 410], [157, 392], [171, 386], [186, 393], [189, 412], [189, 450], [187, 488], [161, 488], [158, 450]], P, s + 5, { w: LW * 0.92 });
      brush(g, [[121, 400], [131, 397]], 1.7, s + 6, [0.4, 0.4]); brush(g, [[165, 399], [176, 397]], 1.7, s + 7, [0.4, 0.4]);
      // arms round the shins, hands clasped in front
      arm(g, [[110, 368], [96, 414], [134, 438]], [26, 23, 20], A, s + 12, { kind: "grip", side: -1, s: 13, ang: 0.15 });
      arm(g, [[194, 366], [206, 412], [168, 440]], [26, 23, 21], A, s + 14, { kind: "fist", side: 1, s: 13, ang: Math.PI - 0.2 });
    },
  },
  shrug: {
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s, 8);
      arm(g, [[110, 256], [90, 300], [62, 290]], [26, 23, 20], A, s + 12, { kind: "open", side: 1, ang: Math.PI + 0.3, s: 13.5 });
      arm(g, [[190, 254], [212, 298], [240, 288]], [26, 23, 21], A, s + 14, { kind: "open", side: -1, ang: -0.3, s: 13.5 });
    },
  },
};


// ----- Gen X: seated on a bench (the engine adds the bench and a 3D briefcase), legs crossed, takeaway coffee
/** takeaway cup: white body, kraft sleeve, dark lid; centre x, y, rotation */
function xCup(g, x, y, rot, seed) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const body = shp([[-10.5, -12], [10.5, -12], [8.2, 16], [-8.4, 16]], seed, 0.4, true);
  fill(g, body, PAPER); shade(g, body, { color: PAPER, s: 3 });
  fill(g, shp([[-10, -3], [10, -3], [9, 8], [-9, 8]], seed + 1, 0.3, true), "#b98a54");
  ink(g, body, { w: LW * 0.55, seed: seed + 2, pieces: 1 });
  brush(g, [[-10, -3], [10, -3.4]], 1.4, seed + 3, [0.1, 0.1]); brush(g, [[-9, 8], [9, 7.6]], 1.4, seed + 4, [0.1, 0.1]);
  const lid = shp([[-12.5, -11], [12.5, -11], [10.5, -17.5], [-10.5, -17.5]], seed + 5, 0.3, true);
  fill(g, lid, "#3a2f33"); ink(g, lid, { w: LW * 0.45, seed: seed + 6, pieces: 1 });
  g.restore();
}
const X_SIT = { pivot: [150, 330], tilt: -0.03, shift: [0, 46] };
function xLegsCrossed(g, s) { // world space: buttocks on the seat at y 404, knees toward screen-left
  const P = COL.x.pants, bo = { len: 30, h: 15, kind: "boot", color: COL.x.shoe, sole: COL.x.sole };
  // under leg: thigh forward-left, shin straight down, boot flat on the floor
  shoe(g, 104, -1, { ...bo, seed: s + 1 });
  limb(g, [[162, 394], [110, 398], [102, 424], [104, 470]], [34, 28, 22, 19], { color: P, seed: s + 2 });
  // hips on the seat (flat underneath)
  garment(g, [[122, 372], [182, 366], [198, 384], [194, 404], [120, 405], [110, 390]], P, s + 3, { w: LW * 0.9 });
  // top leg crossed over the other knee, shin hanging down-left, boot dangling
  g.save(); g.translate(66, 444); g.rotate(0.42); g.translate(-66, -444);
  shoe(g, 66, -1, { ...bo, seed: s + 4, y: 474 });
  g.restore();
  limb(g, [[156, 386], [104, 376], [86, 394], [67, 442]], [34, 28, 22, 19], { color: P, seed: s + 5 });
  brush(g, [[112, 386], [104, 392]], 1.7, s + 6, [0.4, 0.4]);
}
GENX.poses = {
  sit: { // legs crossed, coffee in one hand resting on the knee, the other hand on the bench
    pose: X_SIT, seatY: 404,
    legs(g, s) { xLegsCrossed(g, s); },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      arm(g, [[192, 246], [210, 294], [214, 342]], [26, 22, 20], A, s + 13, { kind: "open", side: -1, ang: Math.PI / 2 + 0.15, s: 13 });
      limb(g, [[101, 246], [88, 286], [98, 312]], [26, 22, 19], { color: A, wash: true, seed: s + 11 });
      xCup(g, 84, 306, -0.05, s + 30);
      hand(g, 98, 312, Math.PI - 0.15, 13, s + 12, { kind: "grip", side: -1 });
    },
  },
  sip: { // seated as "sit", the cup raised to the mouth
    pose: X_SIT, seatY: 404,
    legs(g, s) { xLegsCrossed(g, s); },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      arm(g, [[192, 246], [210, 294], [214, 342]], [26, 22, 20], A, s + 13, { kind: "open", side: -1, ang: Math.PI / 2 + 0.15, s: 13 });
    },
    after(g, s) {
      arm(g, [[103, 250], [92, 296], [116, 236]], [26, 22, 19], COL.x.top, s + 11, { kind: "none" });
      xCup(g, 127, 210, 0.6, s + 30);
      hand(g, 116, 236, -1.05, 13, s + 12, { kind: "grip", side: 1 });
    },
  },
};

// ----- Boomer
const boomFarArm = (g, s) => { // the default far arm hanging at his side
  limb(g, [[118, 280], [104, 326], [112, 366]], [26, 23, 21], { color: COL.boomer.top, wash: true, seed: s + 1 });
  for (const u of [-6, 0, 6]) brush(g, [[112 + u, 360], [112 + u * 1.05, 366]], 1.1, s + 50 + u, [0.2, 0.2]);
  hand(g, 113, 368, Math.PI / 2 + 0.15, 12, s + 2, { kind: "relax", side: 1 });
};
/** RV key fob: a tiny camper van */
function rvFob(g, x, y, rot, seed) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const body = shp([[-19, -11], [9, -11], [17, -3], [18, 8], [-19, 8]], seed, 0.4, true);
  fill(g, body, PAPER); shade(g, body, { color: PAPER, s: 2.5 });
  g.save(); trace(g, body); g.clip(); fill(g, [[-22, 0], [22, 0], [22, 4], [-22, 4]], "#e5443a"); g.restore();
  fill(g, shp([[8, -8], [13, -3], [8, -3]], seed + 1, 0.2, true), "#8fb6d9");
  fill(g, shp([[-14, -7], [-3, -7], [-3, -2], [-14, -2]], seed + 2, 0.2, true), "#8fb6d9");
  ink(g, body, { w: 2.2, seed: seed + 3, pieces: 1, k: 0.4 });
  for (const wx of [-10, 9]) { dab(g, wx, 9, 4, 4, INK, seed + 4 + wx); dab(g, wx, 9, 1.6, 1.6, STEEL, seed + 5 + wx); }
  g.restore();
}
const BOOM_POSE = { pivot: [148, 368], tilt: 0.1 };
BOOM.poses = {
  facepalm: { // one palm over the eyes (glasses pushed up), the other fist on the hip
    pose: BOOM_POSE, H: { rot: 0.12 },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s);
      arm(g, [[118, 282], [88, 320], [106, 350]], [26, 23, 21], A, s + 1, { kind: "fist", side: -1, s: 12.5, ang: 0.35 });
    },
    after(g, s) {
      arm(g, [[200, 284], [242, 280], [196, 222]], [26, 24, 21], COL.boomer.top, s + 23, { kind: "none" });
      bigHand(g, 192, 219, -2.3, 33, s + 90, { side: -1, cast: [5, 6] });
    },
  },
  holdUp: { // prop "keys": RV keys held up proudly
    props: ["keys"],
    pose: BOOM_POSE,
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 3);
      boomFarArm(g, s);
      arm(g, [[190, 290], [230, 254], [226, 206]], [26, 23, 21], A, s + 23, { kind: "none" });
    },
    after(g, s) {
      key(g, 222, 174, -2.05, 22, s + 62, STEEL, 1.25);
      key(g, 232, 175, -1.3, 24, s + 66, BRASS, 1.25);
      rvFob(g, 250, 192, 0.45, s + 72);
      ring(g, 227, 180, 8.5, s + 60);
      brush(g, [[232, 185], [239, 189]], 2, s + 74, [0.2, 0.2]);
      hand(g, 226, 210, -Math.PI / 2 - 0.05, 14.5, s + 44, { kind: "fist", side: -1 });
      ticks(g, 226, 152, 38, -2.35, s + 80, 2, 2.2); ticks(g, 226, 152, 38, -0.95, s + 84, 2, 2.2);
    },
  },
  shrug: {
    pose: BOOM_POSE,
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 7);
      arm(g, [[120, 278], [98, 328], [70, 318]], [26, 23, 21], A, s + 1, { kind: "open", side: 1, ang: Math.PI + 0.3, s: 13.5 });
      arm(g, [[200, 276], [226, 326], [254, 314]], [26, 23, 21], A, s + 23, { kind: "open", side: -1, ang: -0.3, s: 13.5 });
    },
  },
};

const CHAR = { alpha: ALPHA, z: ZED, millennial: MILL, x: GENX, boomer: BOOM };

/** the person for one call: the base person plus the pose overrides (pose frame, head position, legs / top / after) */
function personFor(gen, pose) {
  const base = CHAR[gen.id] || MILL, P = pose && pose !== "default" && base.poses && base.poses[pose];
  if (!P) return base;
  const C = Object.create(base);
  for (const k of Object.keys(P)) C[k] = P[k];
  if (P.H) C.H = { ...base.H, ...P.H };
  return C;
}

// ---------------------------------------------------------------- contract
/** poses each person can take (opts.pose) */
export const POSES = Object.fromEntries(Object.entries(CHAR).map(([id, C]) => [id, ["default", ...Object.keys(C.poses || {})]]));
/** props a pose can hold (opts.prop) */
export const PROPS = Object.fromEntries(Object.entries(CHAR).map(([id, C]) => [id, Object.fromEntries(Object.entries(C.poses || {}).filter(([, P]) => P.props).map(([k, P]) => [k, P.props]))]));

/** y (cell px) where the buttocks touch the seat ("sit"/"sip") or the floor ("floor"); null for standing poses */
export function seatY(gen, pose) {
  const C = personFor(gen, pose);
  return C.seatY ?? null;
}

/** head centre + radius (for close-ups). Optional opts.pose / opts.headDy give the head of that pose. */
export function headBox(gen, opts) {
  const C = personFor(gen, opts && opts.pose), [x, y] = toWorld(C.pose, [C.H.x, C.H.y + ((opts && opts.headDy) || 0)]);
  return { cx: x, cy: y, r: C.H.b * 1.04 };
}

const CUR0 = { ...CUR };
const MOUTH_JAW = { closed: 0, small: 0, o: 0.25, open: 0.3, wide: 0.5 };

export function drawCharacter(g, gen, opts = {}) {
  const { expr = "neutral", seed = 1, blink = 0, look = 0, headDy = 0, pose = "default", prop = null, colors = null, mouth = null } = opts || {};
  const base = CHAR[gen.id] || MILL, C = personFor(gen, pose), id = CHAR[gen.id] ? gen.id : "millennial";
  let ek = EXPR[expr] ? expr : "neutral";
  if ((ek === "cool" || ek === "shadesDown") && !C.F.shades) ek = "smug";
  const shock = ek === "shock", s = seed * 10, mo = mouth && MOUTHS[mouth] ? mouth : null;
  CUR = {
    expr: ek, blink: clamp01(Number(blink) || 0), look: Math.max(-1, Math.min(1, Number(look) || 0)), headDy: Number(headDy) || 0,
    pose: C === base ? "default" : pose, prop, mouth: mo, jaw: mo ? MOUTH_JAW[mo] : EXPR[ek].jaw || 0,
  };
  const col0 = COL[id];
  if (colors && typeof colors === "object") COL[id] = { ...col0, ...colors };
  try {
    SKIN = (COL[gen.id] || COL.millennial).skin;
    g.save();
    g.lineJoin = "round"; g.lineCap = "round";
    C.legs(g, s + 1, shock);
    const [px, py] = C.pose.pivot;
    g.translate(px, py); g.rotate(C.pose.tilt); g.translate(-px, -py);
    if (C.pose.shift) g.translate(C.pose.shift[0], C.pose.shift[1]); // seated: the whole upper body drops
    C.top(g, s + 2, shock);
    drawHead(g, C, s + 3, shock);
    C.after?.(g, s + 4, shock);
    g.restore();
  } finally {
    COL[id] = col0;
    CUR = { ...CUR0 };
  }
}
