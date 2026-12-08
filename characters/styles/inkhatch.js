// inkhatch: "Ink and hatch". Sketchbook / editorial-cartoon look.
// System (so a sixth person can be drawn the same way):
//  - one warm ink, one heavy brush weight (LW) that swells toward the shadow side (bottom-right) and thins/breaks on
//    the light side (top-left); contours in 1-2 overshooting strokes, the odd pen gap or double re-stroke.
//  - paper-light fills (PAPER, SKIN, pale garments) + ONE accent spot colour per person on the key garment, laid in
//    like a quick marker wash slightly off the line.
//  - the only shading device is hand hatching (HANG angle, HSTEP spacing), in the rim the light cannot reach
//    (shape minus itself shifted toward the light) plus cast shadows (under chin, under hem, on the ground).
//  - big irregular heads, nose = one brush line, dot eyes, eyebrows do the acting, age = wrinkles/hair/posture/props.
import { rng, blob, wobble, smooth, resample, fill, stroke, outline, dab, hatch, lerp, lerpP, movePts, rotPts, centroid, CELL } from "../brush.js";

export const meta = { id: "inkhatch", name: "Ink and hatch", bg: "#f2ecdf" };

// ---------------------------------------------------------------- palette + weights
const INK = "#231b1f";
const PAPER = "#fdfaf3";
const SKIN = "#f9e9d8";
const MOUTH = "#5a2129";
const TONGUE = "#c0707a";
const HAIRMID = "#8f837b"; // ink-strand hair sits on this warm mid tone
const PALE = { grey: "#ebe9e3", khaki: "#efe5d1", denim: "#e1e6e7", stone: "#e7e4dc", sock: "#fdfaf3" };
const ACCENT = { alpha: "#ee7b2b", z: "#b9a2e6", millennial: "#dba82c", x: "#d6392c", boomer: "#8f8c3c" };
const LW = 5.8;                       // contour weight (heavy brush)
const HW = 1.25, HSTEP = 4.4, HANG = -1.0; // hatching: width, spacing, angle (up-right strokes)
const LIGHT = [-9, -6];               // shift toward the light; the uncovered rim is the shadow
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

/** hand hatching in the shadow rim of P (+ optional extra cover region, e.g. a cast shadow) */
function shade(g, P, o = {}) {
  const { dx = LIGHT[0], dy = LIGHT[1], seed = 1, step = HSTEP, ang = HANG, w = HW, extra = null, len = 0.86, rim = true } = o;
  const C = coarse(P), Q = movePts(C, dx, dy);
  const cover = (x, y) => (inside(C, x, y) && ((rim && !inside(Q, x, y)) || (extra ? extra(x, y) : false))) ? 1 : 0;
  hatch(g, P, { ang, step, w, color: INK, seed, cover, len });
}

/** flat paper-light fill, or for the accent: a marker wash that spills a little past the line on the shadow side */
function paint(g, P, color, seed, wash = false) {
  if (wash) {
    const r = rng(seed * 1.7 + 3);
    fill(g, wobble(P, 1.3, seed + 0.37, true), color, 1.8 + r() * 1.2, 1.4 + r() * 0.9);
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

/** a sleeve / limb in front of the body: filled tube, hatched, two open side lines, cuff line (no line at the root) */
function limb(g, path, widths, o = {}) {
  const { color = PAPER, seed = 1, w = LW * 0.8, cuff = true, wash = false, shadeIt = true, extra = null } = o;
  const { A, B } = sides(path, widths);
  const poly = [...A, ...B.slice().reverse()];
  paint(g, poly, color, seed, wash);
  if (shadeIt) shade(g, poly, { seed: seed + 1, extra });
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
  const { color = PALE.grey, seed = 1, crotchY, hemY = null, wash = false, extra = null } = o;
  const a = sides(L, wL), b = sides(R, wR);
  const lIn = a.B.filter((p) => p[1] > crotchY + 2), rIn = b.A.filter((p) => p[1] > crotchY + 2);
  const crotch = [(L[0][0] + R[0][0]) / 2 + 1, crotchY];
  const poly = [...a.A, ...lIn.slice().reverse(), crotch, ...rIn, ...b.B.slice().reverse()];
  const P = wobble(resample(poly, true, 1.5), 0.6, seed, true);
  paint(g, P, color, seed, wash);
  shade(g, P, { seed: seed + 1, extra: hemY ? (x, y) => y < hemY + 11 : extra });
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
  };
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (u, v) => [x + (u * ca - v * side * sa) * s, y + (u * sa + v * side * ca) * s];
  const S = wobble(smooth((shapes[kind] || shapes.relax).map(([u, v]) => at(u, v)), true, 1), 0.35, seed, true);
  fill(g, S, color);
  ink(g, S, { w: LW * 0.62, seed, pieces: 1, k: 0.5 });
  if (kind === "relax") {
    brush(g, [at(1.0, -0.06), at(0.66, -0.1)], 1.5, seed + 1, [0.3, 0.5]);
    brush(g, [at(0.94, 0.16), at(0.68, 0.14)], 1.4, seed + 2, [0.3, 0.5]);
  } else if (kind === "fist" || kind === "grip") {
    brush(g, [at(0.78, -0.2), at(0.5, -0.22)], 1.5, seed + 1, [0.3, 0.5]);
    brush(g, [at(0.8, 0.08), at(0.52, 0.06)], 1.4, seed + 2, [0.3, 0.5]);
  }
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
  const { len = 32, h = 16, kind = "sneaker", seed = 1, color = PAPER, y = SOLE, lift = 0 } = o;
  const X = (u) => ax + dir * u * len;
  const sole = kind === "chunky" ? 7 : kind === "boot" ? 4.5 : kind === "loafer" ? 3 : 4.5;
  const top = kind === "boot" ? h * 2.1 : h;
  const ctrl = [
    [X(-0.36), y - 1 - lift], [X(0.1), y + 0.5], [X(0.62), y - 0.5], [X(0.74), y - h * 0.38], [X(0.6), y - h * 0.72],
    [X(0.28), y - h * 0.9], [X(0.02), y - top], [X(-0.3), y - top * 0.98], [X(-0.4), y - h * 0.55],
  ];
  const P = shp(ctrl, seed, 0.5);
  const dark = kind === "boot" || kind === "loafer";
  fill(g, P, dark ? INK : color);
  if (!dark) shade(g, P, { seed: seed + 1, dx: -dir * 5, dy: -6 });
  // sole band
  const S = shp([[X(-0.38), y + 0.5], [X(0.66), y + 0.5], [X(0.72), y - sole], [X(-0.38), y - sole]], seed + 2, 0.3, true);
  if (!dark) { fill(g, S, PAPER); brush(g, [[X(-0.36), y - sole], [X(0.7), y - sole - 0.5]], 2.2, seed + 3, [0.1, 0.2]); }
  else brush(g, [[X(-0.34), y - sole], [X(0.64), y - sole - 0.5]], 1.5, seed + 3, [0.1, 0.2], { color: PAPER });
  ink(g, P, { w: LW * 0.78, seed: seed + 4, heavy: dir > 0 ? 0.5 : 2.4 });
  if (kind === "sneaker" || kind === "chunky") {
    for (let i = 0; i < 3; i++) brush(g, [[X(0.02 + i * 0.12), y - h * (0.88 - i * 0.1)], [X(0.12 + i * 0.12), y - h * (0.72 - i * 0.1)]], 1.6, seed + 5 + i, [0.3, 0.3]);
  }
}

/** hatched ground shadow under the feet */
function ground(g, x0, x1, seed) {
  const r = rng(seed * 3 + 11);
  for (let i = 0; i < 5; i++) {
    const y = SOLE + 2 + i * 3.2, sh = i * 6 + r() * 6, a = x0 + sh + 6, b = x1 - sh * 0.6 + 10;
    if (b - a < 8) continue;
    brush(g, [[a, y + r() * 1.5], [(a + b) / 2, y + 0.6], [b, y - r() * 1.5]], 1.4, seed + i * 3.3, [0.3, 0.3]);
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
  if (shock) P = P.map(([x, y]) => [x, y > H.y + H.b * 0.2 ? H.y + H.b * 0.2 + (y - H.y - H.b * 0.2) * 1.13 : y]);
  return P;
}
function ears(g, H, E, seed) {
  const d = H.turn >= 0 ? 1 : -1;
  for (const side of [-1, 1]) {
    const far = side === d;
    const x = H.x + side * H.a * (far ? 0.9 : 0.96), y = H.y + H.b * (E.y ?? 0.08);
    const P = blob(x + side * E.rx * 0.45, y, E.rx * (far ? 0.85 : 1), E.ry, { seed: seed + side * 3.1, wob: 0.05, nTop: 2.2, nBot: 1.7, rot: side * 0.18 });
    fill(g, P, SKIN);
    shade(g, P, { seed: seed + side, dx: side * 5, dy: -2, step: 3.6, rim: true });
    ink(g, P, { w: LW * 0.72, seed: seed + side * 5.3, pieces: 1 });
    brush(g, [[x + side * E.rx * 0.85, y - E.ry * 0.55], [x + side * E.rx * 0.25, y - E.ry * 0.15], [x + side * E.rx * 0.35, y + E.ry * 0.3], [x + side * E.rx * 0.75, y + E.ry * 0.5]], 2.4, seed + side * 7, [0.3, 0.4]);
  }
}

function faceFrame(C, seed) {
  const H = C.H, F = C.F, r = rng(seed * 13 + 7);
  const t = H.turn, d = t >= 0 ? 1 : -1;
  const fx = H.x + t * H.a * 0.55, ey = H.y + F.eyeY * H.b, es = F.es * H.a;
  const E = [-1, 1].map((side) => {
    const far = side === d;
    return { side, far, x: fx + side * es * (far ? 1 - Math.abs(t) * 0.5 : 1 + Math.abs(t) * 0.18), y: ey + (side < 0 ? 0.9 : -0.7) + (r() - 0.5), k: far ? 0.88 : 1.06 };
  });
  return { H, F, t, d, fx, ey, es, E, mx: fx + d * H.a * 0.04, my: H.y + F.mouthY * H.b, r };
}

function eyes(g, X, seed, shock) {
  const { F, E, H } = X;
  for (const e of E) {
    const s = seed + e.side * 4.4;
    if (shock) {
      const rx = H.a * F.shockEye[0] * e.k, ry = H.a * F.shockEye[1] * e.k;
      const P = blob(e.x, e.y - 4, rx, ry, { seed: s, wob: 0.05, nTop: 2.1, nBot: 1.9, rot: e.side * 0.08 });
      fill(g, P, PAPER);
      ink(g, P, { w: LW * 0.62, seed: s + 1, pieces: 1, k: 0.5 });
      dab(g, e.x + X.d * 1.2 - e.side * 0.6, e.y - 3.5, 2.5, 2.9, INK, s + 2);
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
}

function brows(g, X, seed, shock) {
  const { F, E, H } = X, B = F.brow;
  for (const e of E) {
    const i = e.side < 0 ? 0 : 1, [lift, tilt] = shock ? B.shock[i] : B.neutral[i];
    const len = B.len * H.a * (e.far ? 0.85 : 1), by = X.ey - B.y * H.b - lift;
    const inner = [e.x - e.side * len * 0.38, by - tilt], outer = [e.x + e.side * len * 0.62, by + tilt * 0.4 + (shock ? 3 : 0)];
    const mid = [lerp(inner[0], outer[0], 0.45), lerp(inner[1], outer[1], 0.45) - (shock ? 6 : B.arch || 1.5)];
    if (B.bushy) {
      for (let k = 0; k < 3; k++) brush(g, [[inner[0], inner[1] + k * 1.6 - 1], [mid[0], mid[1] + k * 1.8 - 1.5], [outer[0], outer[1] + k * 1.2]], B.w * 0.62, seed + e.side * 9 + k, [0.2, 0.5]);
    } else {
      brush(g, e.side < 0 ? [outer, mid, inner] : [inner, mid, outer], B.w * (shock ? 1.15 : 1), seed + e.side * 9, e.side < 0 ? [0.55, 0.12] : [0.12, 0.55]);
    }
  }
}

function nose(g, X, seed) {
  const { F, H, fx, ey, d } = X, N = F.nose, L = N.len * H.b, o = N.out;
  const x = (u) => fx + d * u;
  if (N.kind === "button") {
    brush(g, [[x(1), ey + L * 0.55], [x(o + 3), ey + L * 0.85], [x(o), ey + L * 1.04], [x(-3), ey + L * 0.98]], 3.2, seed, [0.3, 0.35]);
    return;
  }
  if (N.kind === "bulb") {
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
  const { F, H, mx, my, d } = X, k = F.mouthW * H.a, r = rng(seed + 31);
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

function drawHead(g, C, seed, shock) {
  const H = C.H;
  g.save();
  g.translate(H.x, H.y); g.rotate(H.rot || 0); g.translate(-H.x, -H.y);
  C.hairBehindHead?.(g, H, seed, shock);
  ears(g, H, C.ear, seed + 40);
  const P = headShape(H, shock, seed);
  fill(g, P, SKIN);
  shade(g, P, { seed: seed + 21, dx: -8, dy: -3, step: 4.2, w: 1.1 });
  ink(g, P, { w: LW * 1.08, seed: seed + 22, gap: 0.07, dbl: 0.16 });
  const X = faceFrame(C, seed);
  if (shock && H.pop) { g.save(); g.translate(0, -H.pop); }
  C.hair?.(g, H, seed, shock, X);
  if (shock && H.pop) g.restore();
  C.under?.(g, X, seed, shock);   // beard, wrinkles that sit under features
  eyes(g, X, seed + 50, shock);
  brows(g, X, seed + 60, shock);
  nose(g, X, seed + 70);
  mouth(g, X, seed + 80, shock);
  C.over?.(g, X, seed, shock);    // glasses, wrinkles, freckles
  if (shock) { // forehead lines from the brow lift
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

/** simple neck with the head's cast shadow hatched under the chin */
function neck(g, top, bot, w, seed, chinY) {
  const P = shp([[top[0] - w / 2, top[1]], [top[0] + w / 2, top[1]], [bot[0] + w / 2 + 2, bot[1]], [bot[0] - w / 2 - 2, bot[1]]], seed, 0.3, true);
  fill(g, P, SKIN);
  shade(g, P, { seed, extra: (x, y) => y < chinY + 9 });
  brush(g, [[top[0] - w / 2, top[1]], [bot[0] - w / 2 - 1.5, bot[1]]], LW * 0.55, seed + 1, [0.1, 0.3]);
  brush(g, [[top[0] + w / 2, top[1]], [bot[0] + w / 2 + 1.5, bot[1]]], LW * 0.75, seed + 2, [0.1, 0.3]);
}

/** garment body: paint + hatch (rim + optional cast) + contour */
function garment(g, ctrl, color, seed, o = {}) {
  const { wash = false, extra = null, w = LW, gap = 0, dbl = 0, wob = 0.9, sharp = false, rim = true } = o;
  const P = shp(ctrl, seed, wob, sharp);
  paint(g, P, color, seed, wash);
  shade(g, P, { seed: seed + 1, extra, rim });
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
  const { part, seed = 1, endY = H.y + H.b, offs = [-16, 20], step = 2.8, w = 1.35, light = null, flick = 6 } = o, r = rng(seed);
  g.save(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  for (const side of [-1, 1]) {
    for (let off = offs[0]; off <= offs[1]; off += step * (0.75 + r() * 0.5)) {
      const lit = light && light(side, off);
      if (lit && r() < 0.6) continue;
      brush(g, strandPath(H, part, side, off, endY + r() * 8, flick * (0.6 + r() * 0.8)), w * (lit ? 0.6 : 0.75 + r() * 0.55), seed + off * 0.37 + side * 3, [0.12, 0.45]);
    }
  }
  g.restore();
}

// ================================================================ the five people
// Each person = H (head), F (face), ear, pose {pivot, tilt}: the torso frame rotates about the pivot (gesture /
// contrapposto / stoop), legs(g,s) are drawn in world space, top(g,s,shock) in the torso frame (hair behind, neck,
// torso, arms, props); hair / under / over are head hooks (drawn in the head's own tilted frame).
const toWorld = (pose, [x, y]) => { const [px, py] = pose.pivot, c = Math.cos(pose.tilt), s = Math.sin(pose.tilt); return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]; };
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
    fill(g, P, INK);
    ink(g, P, { w: LW * 0.7, seed: s + 7 });
    brush(g, [[H.x - 4, H.y - H.b - 4], [H.x + 6, H.y - H.b - 18], [H.x + 16, H.y - H.b - 14]], 4.2, s + 8, [0.2, 0.7]);
  },
  over(g, X, s, shock) { // freckles + round cheek lines
    const { H, fx, ey } = X, r = rng(s + 300);
    for (const side of [-1, 1]) {
      const cx = fx + side * H.a * 0.46, cy = ey + H.b * 0.28;
      for (let i = 0; i < 3; i++) dab(g, cx + (r() - 0.5) * 9, cy + (r() - 0.5) * 5, 1.1, 1.0, INK, s + 301 + i + side);
      if (!shock) brush(g, [[cx + side * 6, cy - 4], [cx + side * 9, cy + 3], [cx + side * 6, cy + 9]], 1.8, s + 310 + side, [0.4, 0.4]);
    }
    // big headphones on the head: white band over the black hair, cups over the ears
    const band = sides(capOuter(H, Math.PI * 1.04, Math.PI * 1.96, 11, 30), new Array(31).fill(9));
    const BP = [...band.A, ...band.B.slice().reverse()];
    fill(g, BP, PAPER); shade(g, BP, { seed: s + 320, step: 3.4 });
    brush(g, band.A, 3.2, s + 321, [0.1, 0.1]); brush(g, band.B, 2.6, s + 322, [0.1, 0.1]);
    for (const side of [-1, 1]) {
      const far = side === X.d, cx = H.x + side * (H.a + (far ? 0 : 3)), cy = H.y + H.b * 0.1;
      const yoke = [[cx - side * 1, cy - 26], [cx + side * 2, cy - 14]];
      brush(g, yoke, 4, s + 323 + side, [0.1, 0.1]);
      const P = blob(cx, cy, far ? 10 : 13, 18, { seed: s + 325 + side, wob: 0.04, nTop: 2.4, nBot: 2.2, rot: side * 0.08 });
      fill(g, P, PAPER); shade(g, P, { seed: s + 327 + side, step: 3.2 });
      ink(g, P, { w: LW * 0.72, seed: s + 329 + side, pieces: 1 });
      brush(g, [[cx - side * (far ? 5 : 7), cy - 12], [cx - side * (far ? 7 : 9), cy], [cx - side * (far ? 5 : 7), cy + 12]], 2.2, s + 331 + side, [0.3, 0.3]);
    }
  },
  legs(g, s) {
    limb(g, [[138, 442], [136, 465], [134, 482]], [13, 11.5, 10.5], { color: SKIN, seed: s + 1, cuff: false });
    limb(g, [[163, 442], [171, 460], [175, 474]], [13, 11.5, 10.5], { color: SKIN, seed: s + 2, cuff: false });
    limb(g, [[134, 477], [133, 490]], [12, 12], { color: PAPER, seed: s + 3 });
    limb(g, [[175, 470], [177, 482]], [12, 12], { color: PAPER, seed: s + 4 });
    shoe(g, 133, -1, { len: 31, h: 15, kind: "sneaker", seed: s + 5 });
    shoe(g, 178, 1, { len: 31, h: 15, kind: "sneaker", seed: s + 6, tip: 0.38 });
    brush(g, [[160, 482], [156, 490]], 1.6, s + 7, [0.3, 0.3]); brush(g, [[166, 486], [163, 494]], 1.6, s + 8, [0.3, 0.3]); // bounce ticks
    pants(g, [[137, 424], [135, 452]], [[165, 424], [169, 452]], [30, 26], [30, 27], { color: PALE.denim, seed: s + 9, crotchY: 440, hemY: 428 });
  },
  top(g, s) {
    const A = ACCENT.alpha;
    garment(g, [[116, 356], [124, 336], [150, 330], [178, 334], [186, 352], [170, 360], [132, 362]], A, s + 9, { wash: true, w: LW * 0.85 });
    neck(g, [150, 330], [150, 356], 19, s + 10, 343);
    garment(g, [[130, 350], [112, 362], [108, 386], [111, 412], [112, 432], [150, 437], [189, 431], [191, 408], [192, 384], [188, 360], [170, 350], [150, 356]], A, s + 11, { wash: true, dbl: 0.15, extra: (x, y) => y < 360 });
    brush(g, [[126, 430], [129, 409], [171, 408], [175, 429]], 2.2, s + 12, [0.15, 0.15]);
    brush(g, [[142, 356], [141, 372], [143, 381]], 1.9, s + 13, [0.1, 0.3]); dab(g, 143, 383, 2, 2.4, INK, s + 14);
    brush(g, [[158, 356], [160, 370], [159, 378]], 1.9, s + 15, [0.1, 0.3]); dab(g, 159, 380, 2, 2.4, INK, s + 16);
    limb(g, [[117, 366], [103, 392], [127, 409]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
    limb(g, [[184, 364], [198, 389], [173, 407]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
    const pad = shp([[124, 404], [138, 398], [162, 398], [176, 403], [181, 414], [174, 422], [164, 416], [136, 416], [126, 422], [119, 413]], s + 19, 0.5);
    fill(g, pad, INK);
    dab(g, 166, 405, 2.2, 2.2, PAPER, s + 20); dab(g, 171, 409, 2.2, 2.2, PAPER, s + 21);
    brush(g, [[133, 408], [141, 408]], 1.8, s + 22, [0.1, 0.1], { color: PAPER }); brush(g, [[137, 404], [137, 412]], 1.8, s + 23, [0.1, 0.1], { color: PAPER });
    hand(g, 127, 412, -0.5, 13, s + 24, { kind: "grip", side: -1 });
    hand(g, 174, 411, Math.PI + 0.5, 13, s + 25, { kind: "grip", side: 1 });
  },
};

// ----- Gen Z: 22, slim S-curve (hip out, head the other way), giant lilac hoodie, wide trousers, chunky sneakers, phone
const ZED = {
  pose: { pivot: [148, 362], tilt: 0.05 },
  ground: [106, 206],
  H: { x: 141, y: 183, a: 45, b: 58, nTop: 2.0, nBot: 1.55, egg: -0.08, asym: 0.0, rot: -0.11, turn: -0.2, bumps: [[Math.PI / 2, 0.28, 3], [0.2, 0.25, 2.5], [Math.PI - 0.2, 0.25, 2.5]] },
  F: {
    eyeY: 0.06, es: 0.38, eye: [4.8, 5.8], lid: 0.12, lash: true, shockEye: [0.21, 0.26],
    brow: { y: 0.3, len: 0.42, w: 4.4, neutral: [[1, -1], [4, -0.6]], shock: [[10, 3], [12, 2.5]], arch: 2.5 },
    nose: { kind: "hook", len: 0.36, out: 7 }, mouth: "flat", mouthY: 0.6, mouthW: 0.38, sm: { w: 0.5, h: 0.24, nTop: 2, nBot: 2, rot: -0.1, teeth: "none" },
  },
  ear: { rx: 8, ry: 12, y: 0.1 },
  hairBack(g, s) {
    const H = this.H;
    const P = shp([[H.x - 30, H.y - H.b - 6], [H.x + 26, H.y - H.b - 8], [H.x + H.a + 10, H.y - 18], [H.x + H.a + 14, H.y + 40], [H.x + H.a + 18, H.y + 88], [H.x + 20, H.y + 92], [H.x - 24, H.y + 94], [H.x - H.a - 18, H.y + 90], [H.x - H.a - 14, H.y + 40], [H.x - H.a - 10, H.y - 16]], s + 1, 1.2);
    fill(g, P, INK);
    ink(g, P, { w: LW * 0.8, seed: s + 2 });
    for (let i = 0; i < 6; i++) brush(g, [[H.x - 52 + i * 21, H.y + 84], [H.x - 54 + i * 21 + 3, H.y + 98 + (i % 2) * 4]], 4, s + 3 + i, [0.1, 0.8]);
  },
  hair(g, H, s, shock, X) {
    const part = [X.fx - 2, H.y - H.b - 3];
    for (const side of [-1, 1]) {
      const P = shp([part, [H.x + side * H.a * 0.6, H.y - H.b * 0.98], [H.x + side * (H.a + 7), H.y - H.b * 0.45], [H.x + side * (H.a + 8), H.y + H.b * 0.1], [H.x + side * (H.a + 2), H.y + H.b * 0.55], [H.x + side * (H.a - 7), H.y + H.b * 0.15], [X.fx + side * H.a * 0.46, H.y - H.b * 0.56], [X.fx + side * 7, H.y - H.b * 0.8]], s + side * 3, 0.6);
      fill(g, P, INK);
      ink(g, P, { w: LW * 0.62, seed: s + side * 5 });
    }
    const bx = H.x - X.d * (H.a + 1), by = H.y + H.b * 0.22; // earbud
    fill(g, blob(bx, by, 3.4, 3.8, { seed: s + 31, wob: 0.05 }), PAPER);
    ink(g, blob(bx, by, 3.4, 3.8, { seed: s + 31, wob: 0.05 }), { w: 1.6, seed: s + 32, pieces: 1 });
  },
  legs(g, s) {
    shoe(g, 134, -1, { len: 34, h: 17, kind: "chunky", seed: s + 1 });
    shoe(g, 184, 1, { len: 34, h: 17, kind: "chunky", seed: s + 2, tip: 0.16 });
    pants(g, [[128, 352], [129, 425], [134, 486]], [[166, 350], [166, 424], [182, 482]], [38, 42, 50], [36, 42, 48], { color: PALE.stone, seed: s + 3, crotchY: 380, hemY: 372 });
  },
  top(g, s) {
    const A = ACCENT.z;
    this.hairBack(g, s + 100);
    neck(g, [143, 226], [146, 258], 17, s + 4, 236);
    garment(g, [[124, 252], [146, 246], [172, 252], [184, 258], [172, 268], [150, 264], [126, 268], [112, 258]], A, s + 5, { wash: true, w: LW * 0.8 });
    garment(g, [[126, 256], [100, 266], [92, 300], [96, 338], [98, 374], [146, 380], [196, 372], [199, 336], [201, 298], [194, 266], [170, 256], [148, 266]], A, s + 6, { wash: true, dbl: 0.14, extra: (x, y) => y < 272 && Math.abs(x - 148) < 26 });
    brush(g, [[104, 364], [146, 369], [190, 362]], 2.2, s + 7, [0.15, 0.15]);
    brush(g, [[140, 266], [139, 288]], 1.9, s + 8, [0.1, 0.4]); brush(g, [[156, 266], [158, 284]], 1.9, s + 9, [0.1, 0.4]);
    limb(g, [[100, 268], [86, 320], [92, 368]], [32, 30, 30], { color: A, wash: true, seed: s + 10 });
    hand(g, 93, 370, Math.PI / 2 + 0.1, 10, s + 11, { kind: "relax", side: 1 });
    limb(g, [[195, 268], [212, 318], [186, 318]], [30, 28, 26], { color: A, wash: true, seed: s + 13 });
    const ph = shp([[166, 284], [182, 282], [184, 314], [168, 316]], s + 14, 0.3, true);
    fill(g, ph, INK); dab(g, 177, 289, 2, 2, PAPER, s + 15);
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
    fill(g, P, INK);
    ink(g, P, { w: LW * 0.7, seed: s + 5 });
  },
  under(g, X, s, shock) { // trimmed beard: cross-hatched along the jaw + moustache
    const { H, mx, my } = X, jaw = shock ? 1.13 : 1;
    const P = shp([[H.x - H.a * 0.98, H.y + H.b * 0.05], [H.x - H.a * 0.75, H.y + H.b * 0.15], [mx - 16, my - 8], [mx, my - 10], [mx + 16, my - 8], [H.x + H.a * 0.8, H.y + H.b * 0.15], [H.x + H.a * 0.98, H.y + H.b * 0.05], [H.x + H.a * 0.9, H.y + H.b * 0.6 * jaw], [H.x + H.a * 0.4, H.y + H.b * 0.98 * jaw], [H.x - H.a * 0.1, H.y + H.b * 1.04 * jaw], [H.x - H.a * 0.6, H.y + H.b * 0.9 * jaw], [H.x - H.a * 0.94, H.y + H.b * 0.5 * jaw]], s + 7, 0.8);
    const head = headShape(H, shock, s);
    g.save(); g.beginPath(); head.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    hatch(g, P, { ang: 1.25, step: 3.0, w: 1.3, color: INK, seed: s + 8, len: 0.8 });
    hatch(g, P, { ang: -1.2, step: 4.2, w: 1.1, color: INK, seed: s + 9, len: 0.7, cover: (x, y) => (y > my ? 1 : 0) });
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
    shoe(g, 118, -1, { len: 32, h: 14, kind: "sneaker", seed: s + 1 });
    shoe(g, 163, 1, { len: 32, h: 14, kind: "sneaker", seed: s + 2 });
    pants(g, [[133, 338], [125, 416], [119, 486]], [[168, 338], [167, 418], [162, 486]], [30, 24, 19], [30, 24, 19], { color: PALE.khaki, seed: s + 3, crotchY: 366, hemY: 350 });
  },
  top(g, s) {
    const A = ACCENT.millennial;
    neck(g, [154, 226], [151, 248], 19, s + 4, 232);
    garment(g, [[134, 242], [110, 252], [104, 282], [108, 320], [110, 348], [150, 352], [192, 346], [194, 318], [196, 282], [194, 250], [168, 240], [151, 250]], PAPER, s + 5, { extra: (x, y) => y < 258 && Math.abs(x - 151) < 24 });
    garment(g, [[136, 241], [108, 252], [102, 282], [104, 322], [106, 358], [134, 362], [140, 322], [137, 282], [142, 254]], A, s + 6, { wash: true });
    garment(g, [[166, 239], [194, 249], [198, 282], [196, 322], [195, 356], [168, 361], [161, 322], [163, 282], [160, 252]], A, s + 7, { wash: true, dbl: 0.18 });
    for (let i = 0; i < 4; i++) dab(g, 137 - i * 0.3, 280 + i * 22, 2.4, 2.4, INK, s + 8 + i);
    limb(g, [[106, 254], [96, 302], [116, 340]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
    brush(g, [[110, 344], [124, 341]], 2.2, s + 13, [0.2, 0.2]);
    limb(g, [[194, 252], [208, 304], [186, 300]], [26, 23, 21], { color: A, wash: true, seed: s + 14 });
    const cup = shp([[166, 266], [188, 266], [185, 304], [169, 304]], s + 15, 0.4, true);
    paint(g, cup, PAPER, s + 15); shade(g, cup, { seed: s + 16 });
    fill(g, shp([[167, 276], [187, 276], [186, 290], [168, 290]], s + 17, 0.3, true), PALE.khaki);
    ink(g, cup, { w: LW * 0.6, seed: s + 18, pieces: 1 });
    brush(g, [[167, 276], [187, 276]], 1.6, s + 19, [0.1, 0.1]); brush(g, [[168, 290], [186, 290]], 1.6, s + 20, [0.1, 0.1]);
    const lid = shp([[163, 268], [191, 268], [189, 260], [165, 260]], s + 21, 0.3, true);
    fill(g, lid, PAPER); ink(g, lid, { w: LW * 0.5, seed: s + 22, pieces: 1 });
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
    eyeY: 0.04, es: 0.38, eye: [4.4, 5.4], lash: true, shockEye: [0.2, 0.25],
    brow: { y: 0.31, len: 0.42, w: 4.8, neutral: [[0, -2.2], [11, 0.8]], shock: [[11, 3], [13, 3]], arch: 3 },
    nose: { kind: "hook", len: 0.38, out: 9 }, mouth: "smirk", mouthY: 0.58, mouthW: 0.38, sm: { w: 0.9, h: 0.32, nTop: 2.6, nBot: 1.7, rot: 0.28, teeth: "top" },
  },
  ear: { rx: 8, ry: 12, y: 0.1 },
  part(H) { return [H.x + H.a * 0.3, H.y - H.b - 6]; },
  hairBack(g, s) { // layered shoulder-length bob, ends flicked out, drawn as ink strands over pale grey
    const H = this.H, part = this.part(H), endY = H.y + 74;
    const P = shp([[H.x - 40, H.y - H.b - 2], [H.x + 34, H.y - H.b - 4], [H.x + H.a + 14, H.y - 12], [H.x + H.a + 18, H.y + 36], [H.x + H.a + 30, H.y + 72], [H.x + H.a + 6, H.y + 78], [H.x + 4, H.y + 72], [H.x - H.a + 2, H.y + 80], [H.x - H.a - 28, H.y + 74], [H.x - H.a - 18, H.y + 36], [H.x - H.a - 14, H.y - 12]], s + 1, 1.2);
    fill(g, P, HAIRMID);
    flowHair(g, P, H, { part, seed: s + 2, endY, offs: [-6, 34], step: 1.9, w: 1.7, flick: 14 });
    shade(g, P, { seed: s + 3, dx: -6, dy: -10, step: 3.2, ang: 1.2 });
    ink(g, P, { w: LW * 0.8, seed: s + 4 });
  },
  hair(g, H, s, shock, X) {
    const part = this.part(H), endY = H.y + H.b * 0.4;
    const P = shp([[H.x - H.a - 11, H.y + H.b * 0.4], [H.x - H.a - 10, H.y - H.b * 0.4], [H.x - H.a * 0.5, H.y - H.b - 9], part, [H.x + H.a * 0.8, H.y - H.b * 0.82], [H.x + H.a + 9, H.y - H.b * 0.3], [H.x + H.a + 10, H.y + H.b * 0.38], [H.x + H.a - 2, H.y + H.b * 0.05], [H.x + H.a * 0.6, H.y - H.b * 0.64], [H.x + H.a * 0.35, H.y - H.b * 0.74], [H.x - H.a * 0.1, H.y - H.b * 0.66], [H.x - H.a * 0.55, H.y - H.b * 0.44], [H.x - H.a * 0.82, H.y - H.b * 0.02], [H.x - H.a * 0.86, H.y + H.b * 0.34]], s + 3, 0.7);
    fill(g, P, HAIRMID);
    // grey streak = the strand band next to the parting, left paper-light and only sparsely drawn
    const lit = (side, off) => side < 0 && off > -9 && off < 3;
    const band = [...strandPath(H, part, -1, -9, endY, 6), ...strandPath(H, part, -1, 3, endY, 6).reverse()];
    g.save(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    fill(g, band, PAPER);
    g.restore();
    flowHair(g, P, H, { part, seed: s + 4, endY, offs: [-26, 14], step: 1.9, w: 1.7, light: lit, flick: 4 });
    ink(g, P, { w: LW * 0.72, seed: s + 6, gap: 0.05 });
    // sunglasses pushed up on the head
    for (const side of [-1, 1]) {
      const L = blob(H.x + side * 17 + 4, H.y - H.b - 3, 13, 8.5, { seed: s + 10 + side, wob: 0.05, nTop: 2.6, nBot: 1.7, rot: side * 0.12 });
      ink(g, L, { w: 3.5, seed: s + 12 + side, pieces: 1, k: 0.2, color: PAPER });
      fill(g, L, INK);
      ink(g, L, { w: 2.2, seed: s + 13 + side, pieces: 1, k: 0.3 });
    }
    brush(g, [[H.x - 1, H.y - H.b - 5], [H.x + 4, H.y - H.b - 8], [H.x + 9, H.y - H.b - 5]], 2.6, s + 14, [0.1, 0.1]);
    const ex = H.x - X.d * (H.a + 6), ey = H.y + H.b * 0.42; // small hoop earring
    ink(g, blob(ex, ey, 4, 5, { seed: s + 15, wob: 0.06 }), { w: 1.8, seed: s + 16, pieces: 1 });
  },
  over(g, X, s, shock) { // one forehead line, crow's feet, short smile lines
    const { H, E, fx, ey, mx, my, d } = X;
    brush(g, [[fx - H.a * 0.2, ey - H.b * 0.52], [fx + 1, ey - H.b * 0.56], [fx + H.a * 0.2, ey - H.b * 0.53]], 1.5, s + 400, [0.4, 0.4]);
    for (const e of E) {
      const ox = e.x + e.side * (e.far ? 8 : 10);
      brush(g, [[ox, e.y - 1], [ox + e.side * 5, e.y - 3]], 1.4, s + 401 + e.side, [0.3, 0.5]);
      brush(g, [[ox, e.y + 2], [ox + e.side * 5, e.y + 4]], 1.4, s + 403 + e.side, [0.3, 0.5]);
    }
    if (!shock) for (const side of [-1, 1]) brush(g, [[mx + side * 18, my - 12], [mx + side * 21, my - 4]], 1.6, s + 410 + side, [0.3, 0.5]);
  },
  legs(g, s) {
    shoe(g, 104, -1, { len: 30, h: 15, kind: "boot", seed: s + 1 });
    shoe(g, 152, 1, { len: 30, h: 15, kind: "boot", seed: s + 2 });
    pants(g, [[130, 330], [118, 404], [106, 470]], [[168, 323], [160, 405], [152, 470]], [32, 23, 19], [32, 23, 19], { color: PALE.denim, seed: s + 3, crotchY: 352, hemY: 334 });
  },
  top(g, s) {
    const A = ACCENT.x;
    this.hairBack(g, s + 100);
    neck(g, [151, 214], [148, 238], 18, s + 4, 222);
    garment(g, [[132, 232], [104, 244], [100, 280], [106, 312], [112, 338], [150, 342], [184, 334], [190, 310], [194, 278], [190, 242], [162, 232], [147, 244]], PAPER, s + 5, { extra: (x, y) => y < 248 && Math.abs(x - 147) < 22 });
    garment(g, [[132, 232], [102, 242], [96, 276], [100, 312], [104, 334], [130, 337], [137, 300], [134, 262], [140, 240]], A, s + 6, { wash: true });
    garment(g, [[162, 232], [192, 242], [198, 276], [194, 310], [190, 330], [166, 334], [160, 300], [162, 262], [156, 240]], A, s + 7, { wash: true, dbl: 0.18 });
    garment(g, [[128, 230], [140, 236], [140, 268], [128, 258], [114, 248]], A, s + 8, { wash: true, w: LW * 0.7 });
    garment(g, [[166, 230], [156, 236], [157, 266], [168, 256], [182, 246]], A, s + 9, { wash: true, w: LW * 0.7 });
    brush(g, [[178, 278], [180, 300]], 1.8, s + 10, [0.2, 0.2]);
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
  H: { x: 170, y: 206, a: 53, b: 56, nTop: 2.1, nBot: 1.65, egg: 0.13, asym: 0.0, rot: 0.05, turn: 0.32, bumps: [[0.85, 0.3, 6], [2.3, 0.3, 6], [-Math.PI / 2, 0.5, 2]] },
  F: {
    eyeY: -0.02, es: 0.39, eye: [4.3, 4.8], shockEye: [0.17, 0.21],
    brow: { y: 0.27, len: 0.5, w: 5.8, bushy: true, neutral: [[2, -2.4], [6, -1.4]], shock: [[13, 3], [15, 3]] },
    nose: { kind: "bulb", len: 0.52, out: 16 }, mouth: "purse", mouthY: 0.7, mouthW: 0.32, sm: { y: 0.5, w: 0.85, h: 0.46, nTop: 2.2, nBot: 1.6, rot: 0.05, teeth: "bottom" },
  },
  ear: { rx: 14, ry: 22, y: 0.14 },
  hair(g, H, s, shock, X) { // white cloud puffs over the ears, bald dome with a few combed wisps
    const Hp = headShape(H, shock, s);
    const at = (t, lift) => { let best = Hp[0], bd = 9; for (const p of Hp) { const d = Math.abs(angDiff(Math.atan2(p[1] - H.y, p[0] - H.x), t)); if (d < bd) { bd = d; best = p; } } const dx = best[0] - H.x, dy = best[1] - H.y, l = Math.hypot(dx, dy); return [best[0] + (dx / l) * lift, best[1] + (dy / l) * lift]; };
    for (const side of [-1, 1]) {
      const far = side === X.d, k = far ? 0.8 : 1, r = rng(s + side * 9);
      const [cx, cy] = at(side < 0 ? Math.PI * 1.1 : Math.PI * 1.9, 3 * k), rx = 11 * k, ry = 19, pts = [];
      for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI * 2, R = 1 + 0.2 * Math.abs(Math.sin(t * 3.5 + r())); pts.push([cx + Math.cos(t) * rx * R, cy + Math.sin(t) * ry * R]); }
      const P = rotPts(wobble(pts, 0.5, s + side, true), side * 0.35, cx, cy);
      fill(g, P, PAPER);
      shade(g, P, { seed: s + side * 2, dx: -side * 4, dy: -5, step: 3.2, w: 1 });
      ink(g, P, { w: LW * 0.5, seed: s + side * 3.3, pieces: 1, k: 0.5 });
      brush(g, [[cx - side * 2, cy - 8], [cx + side * 4, cy - 3], [cx + side * 1, cy + 3]], 1.4, s + side * 4.4, [0.3, 0.4]);
      brush(g, [[cx + side * 1, cy + 6], [cx + side * 6, cy + 10]], 1.3, s + side * 5.4, [0.3, 0.4]);
    }
    brush(g, [[H.x - H.a * 0.45, H.y - H.b * 0.86], [H.x - H.a * 0.05, H.y - H.b * 0.99], [H.x + H.a * 0.4, H.y - H.b * 0.9]], 1.4, s + 9, [0.3, 0.4]);
    brush(g, [[H.x - H.a * 0.35, H.y - H.b * 0.78], [H.x + H.a * 0.1, H.y - H.b * 0.88], [H.x + H.a * 0.45, H.y - H.b * 0.8]], 1.2, s + 10, [0.3, 0.4]);
  },
  over(g, X, s, shock) {
    const { H, E, fx, ey, mx, my, d } = X;
    for (let i = 0; i < 3; i++) brush(g, [[fx - H.a * (0.36 - i * 0.04), ey - H.b * (0.52 + i * 0.12)], [fx, ey - H.b * (0.56 + i * 0.12) - 1], [fx + H.a * (0.32 - i * 0.04), ey - H.b * (0.52 + i * 0.12)]], 1.6, s + 500 + i, [0.35, 0.35]);
    for (const e of E) {
      const ox = e.x + e.side * (e.far ? 9 : 12);
      for (let i = -1; i <= 1; i++) brush(g, [[ox, e.y + i * 3], [ox + e.side * 6, e.y + i * 5 - 1]], 1.3, s + 510 + i + e.side * 3, [0.3, 0.5]);
      brush(g, [[e.x - 5, e.y + 7], [e.x, e.y + 9.5], [e.x + 6, e.y + 7]], 1.4, s + 520 + e.side, [0.3, 0.3]);
      if (!shock) brush(g, [[e.x - 7, e.y - 1], [e.x - 1, e.y - 5.5], [e.x + 7, e.y - 1.5]], 2.4, s + 525 + e.side, [0.3, 0.3]); // heavy lids
    }
    for (const side of [-1, 1]) {
      const k = side === d ? 0.8 : 1.1;
      brush(g, [[fx + side * 14 * k + d * 4, ey + H.b * 0.3], [mx + side * 19 * k, my - 2], [mx + side * 17 * k, my + 10]], 1.9, s + 530 + side, [0.3, 0.4]);
      brush(g, [[mx + side * 26 * k, my + 10], [mx + side * 24 * k, my + 20]], 1.5, s + 540 + side, [0.4, 0.4]);
    }
    brush(g, [[mx - 10, my + 22], [mx + 2, my + 26], [mx + 12, my + 22]], 1.4, s + 545, [0.4, 0.4]); // chin crease
    for (const e of E) { // half-moon readers low on the nose
      const yy = e.y + 9, rx = 11 * e.k, P = shp([[e.x - rx, yy - 3], [e.x + rx, yy - 3], [e.x + rx * 0.8, yy + 6], [e.x, yy + 8], [e.x - rx * 0.8, yy + 6]], s + 550 + e.side, 0.3);
      ink(g, P, { w: 2.6, seed: s + 560 + e.side, pieces: 1, k: 0.4 });
    }
    const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
    brush(g, [[a.x + 11 * a.k, a.y + 6], [(a.x + b.x) / 2, a.y + 4], [b.x - 11 * b.k, b.y + 6]], 2.2, s + 570, [0.1, 0.1]);
    brush(g, [[a.x - 11 * a.k, a.y + 6], [H.x - H.a * 0.98, a.y + 2]], 2, s + 571, [0.1, 0.4]);
  },
  legs(g, s) {
    shoe(g, 128, 1, { len: 30, h: 13, kind: "loafer", seed: s + 2 });
    shoe(g, 173, 1, { len: 32, h: 13, kind: "loafer", seed: s + 3 });
    pants(g, [[132, 356], [141, 428], [131, 488]], [[168, 354], [184, 424], [175, 488]], [36, 28, 23], [36, 28, 23], { color: PALE.grey, seed: s + 4, crotchY: 394, hemY: 362 });
  },
  top(g, s) {
    const A = ACCENT.boomer, pose = this.pose;
    neck(g, [178, 250], [164, 274], 26, s + 5, 262);
    // knit cardigan worn on the body: one garment, rounded shoulders, the belly pushing the front open
    garment(g, [[150, 266], [128, 268], [112, 280], [104, 304], [102, 338], [104, 380], [140, 388], [192, 388], [216, 376], [226, 346], [222, 314], [212, 288], [200, 272], [184, 262]], A, s + 15, { wash: true, dbl: 0.16, extra: (x, y) => y > 366 && x > 186 });
    // front opening (centre-front sits right of middle in 3/4): polo, high belt, trousers wrapped over the belly
    const open = shp([[160, 268], [184, 263], [194, 292], [206, 326], [211, 356], [206, 389], [172, 389], [167, 352], [163, 316], [159, 288]], s + 40, 0.5);
    g.save(); g.beginPath(); open.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    fill(g, open, PAPER);
    fill(g, [[140, 346], [240, 336], [240, 400], [140, 400]], PALE.grey);
    hatch(g, open, { ang: HANG, step: HSTEP, w: HW, color: INK, seed: s + 41, cover: (x, y) => (y > 350 && y < 372 ? 1 : 0), len: 0.8 });
    fill(g, shp([[140, 342], [240, 332], [240, 341], [140, 351]], s + 42, 0.3, true), INK);
    const bk = shp([[186, 336], [197, 335], [198, 345], [187, 346]], s + 43, 0.3, true); fill(g, bk, PAPER); ink(g, bk, { w: 1.8, seed: s + 44, pieces: 1 });
    brush(g, [[172, 276], [174, 302]], 1.8, s + 7, [0.1, 0.2]); dab(g, 175, 288, 1.8, 1.8, INK, s + 8); dab(g, 176, 297, 1.8, 1.8, INK, s + 9);
    g.restore();
    // the cardigan's front bands: buttons on one, the other band hanging open over the belly
    brush(g, [[160, 268], [159, 290], [163, 318], [167, 352], [172, 389]], LW * 0.85, s + 45, [0.1, 0.05]);
    brush(g, [[184, 263], [194, 292], [206, 326], [211, 356], [206, 389]], LW * 1.05, s + 46, [0.1, 0.05]);
    for (let i = 0; i < 4; i++) { const y = 300 + i * 24; dab(g, 158 + (y - 300) * 0.12, y, 2.8, 2.8, INK, s + 17 + i); }
    // ribbed hem + patch pocket: reads as knit
    const hemY = (x) => (x < 140 ? lerp(380, 388, (x - 104) / 36) : x < 192 ? 388 : lerp(388, 376, (x - 192) / 24));
    brush(g, [[106, hemY(106) - 8], [140, hemY(140) - 8], [166, hemY(166) - 8]], 1.6, s + 47, [0.1, 0.1]);
    for (let x = 110; x < 164; x += 6) brush(g, [[x, hemY(x) - 7], [x + 0.6, hemY(x) - 1]], 1.2, s + 48 + x, [0.2, 0.2]);
    brush(g, [[118, 340], [119, 362], [144, 364], [145, 342]], 1.8, s + 49, [0.1, 0.1]);
    garment(g, [[150, 266], [168, 274], [160, 290]], PAPER, s + 10, { w: LW * 0.6, sharp: true, wob: 0.3 });
    garment(g, [[188, 262], [172, 274], [184, 290]], PAPER, s + 11, { w: LW * 0.6, sharp: true, wob: 0.3 });
    // far arm hanging at his side (sleeve continuous with the body), ribbed cuff
    limb(g, [[118, 280], [104, 326], [112, 366]], [26, 23, 21], { color: A, wash: true, seed: s + 1 });
    for (const u of [-6, 0, 6]) brush(g, [[112 + u, 360], [112 + u * 1.05, 366]], 1.1, s + 50 + u, [0.2, 0.2]);
    hand(g, 113, 368, Math.PI / 2 + 0.15, 12, s + 2, { kind: "relax", side: 1 });
    // near arm reaching forward onto the cane
    limb(g, [[200, 274], [212, 318], [232, 344]], [26, 23, 21], { color: A, wash: true, seed: s + 23 });
    const foot = toLocal(pose, [244, 499]);
    brush(g, [[236, 352], [lerp(236, foot[0], 0.5), lerp(352, foot[1], 0.5)], foot], 5, s + 24, [0.02, 0.05]);
    brush(g, [[224, 356], [227, 344], [238, 342], [240, 354]], 5, s + 25, [0.2, 0.05]);
    hand(g, 234, 348, Math.PI / 2 - 0.3, 13, s + 26, { kind: "fist", side: -1 });
  },
};

const CHAR = { alpha: ALPHA, z: ZED, millennial: MILL, x: GENX, boomer: BOOM };

// ---------------------------------------------------------------- contract
export function headBox(gen) {
  const C = CHAR[gen.id] || MILL, [x, y] = toWorld(C.pose, [C.H.x, C.H.y]);
  return { cx: x, cy: y, r: C.H.b * 1.04 };
}

export function drawCharacter(g, gen, { expr = "neutral", seed = 1 } = {}) {
  const C = CHAR[gen.id] || MILL, shock = expr === "shock", s = seed * 10;
  g.save();
  g.lineJoin = "round"; g.lineCap = "round";
  ground(g, C.ground[0], C.ground[1], s + 0.5);
  C.legs(g, s + 1, shock);
  const [px, py] = C.pose.pivot;
  g.translate(px, py); g.rotate(C.pose.tilt); g.translate(-px, -py);
  C.top(g, s + 2, shock);
  drawHead(g, C, s + 3, shock);
  g.restore();
}
