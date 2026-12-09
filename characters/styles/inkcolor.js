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
// Video 02 additions (sheets: characters/out/sheet02_<id>.png, node sheet02.mjs):
//   expr proud | confident | serene | twitch (+ opt twitch 0..1 = lid / brow jerk of the wide eye; animate it per frame);
//   poses: everyone sign + handOnHeart; boomer fistSlam -> fistDown, proud; z vlog; millennial yoga (prop "icedcoffee" =
//   yogaCoffee), yogaCoffee, yogaWarrior; alpha podium67a <-> podium67b (swap every 4-5 frames); x armsCrossed.
//   anchors(gen, pose, prop) = named cell-px points of a pose (pen tip, desk top, fist, phone, cup, palms ...).
// Video 03 additions (sheets: characters/out/sheet03_<id>.png, node sheet03.mjs):
//   expr deadpan (Gen X) | plead, sigh (millennial) | chew (Alpha; alternate with opts.mouth closed/small/open = chewing);
//   opts down 0..1 = gaze down (lids lower, features slide down; poses set their own default), screenGlow 0..1 = flat
//   screen light on the lower face; poses: x couchPhone (prop "sip" = couchSip), couchSip, standKeys; millennial beckon /
//   beckonB (swap = wave), phoneDown, porchShrug; alpha sillTablet, waveChips / waveChipsB (swap = wave). See the
//   "video 03 poses" section for anchors and seatY.
// Video 04 additions (sheet: characters/out/sheet04_alpha.png, node sheet04.mjs), Alpha at school:
//   expr goodbye (opt quiver 0..1 = lip wobble) | worried | awkwardSilent | terrified (tested on Alpha, draw on anyone);
//   opts headphones "head" | "neck" | "off", smartGlasses (bool) + glassesLight 0..1; pose field `look` = default head turn;
//   poses deskStare / deskStareB, handOverPhone, watchOff, deskLaptop, deskLaptopUp, filmTeacher, lunchSit / lunchSitB,
//   turnSpeak. anchors() of these poses also give face points (glasses = camera dot, mouth). See "video 04 poses".
import { rng, blob, wobble, smooth, resample, fill, stroke, outline, dab, flatShadow, mix, lerp, lerpP, movePts, rotPts, centroid, trace, CELL } from "../brush.js";

// ---------------------------------------------------------------- per-call options (set by drawCharacter)
// expr, blink 0..1, look -1..1 (head turn toward screen-left / right), headDy (nod), pose, prop, mouth override, jaw drop
let CUR = { expr: "neutral", blink: 0, look: 0, headDy: 0, pose: "default", prop: null, mouth: null, jaw: 0, eyePop: 1, eyeGlow: 0, twitch: 0, chin: 0, down: 0, dlid: 0, puff: 0, glow: 0 };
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
  if (kind === "peace") { // video 02: index + middle finger up in a V, the fist over their roots
    for (const [u0, v0, a1, L, k] of [[0.42, -0.22, -0.27, 1.38, 0], [0.42, 0.12, 0.13, 1.44, 1]]) {
      const [cx, cy] = at(u0 + (Math.cos(a1) * L) / 2, v0 + (Math.sin(a1) * L) / 2);
      const Fp = blob(cx, cy, (L / 2) * s, 0.18 * s, { nTop: 2.3, nBot: 2.3, rot: ang + a1 * side, wob: 0.06, seed: seed + 3 + k, n: 48 });
      fill(g, Fp, color); ink(g, Fp, { w: LW * 0.52, seed: seed + 5 + k, pieces: 1, k: 0.5 });
    }
  }
  const S = wobble(smooth((shapes[kind] || (kind === "peace" ? shapes.fist : shapes.relax)).map(([u, v]) => at(u, v)), true, 1), 0.35, seed, true);
  if (o.cast) fill(g, movePts(S, o.cast[0], o.cast[1]), tone(color)); // flat shadow the hand casts on the face
  fill(g, S, color);
  ink(g, S, { w: LW * 0.62, seed, pieces: 1, k: 0.5 });
  if (kind === "relax") {
    brush(g, [at(1.0, -0.06), at(0.66, -0.1)], 1.5, seed + 1, [0.3, 0.5]);
    brush(g, [at(0.94, 0.16), at(0.68, 0.14)], 1.4, seed + 2, [0.3, 0.5]);
  } else if (kind === "fist" || kind === "grip") {
    brush(g, [at(0.78, -0.2), at(0.5, -0.22)], 1.5, seed + 1, [0.3, 0.5]);
    brush(g, [at(0.8, 0.08), at(0.52, 0.06)], 1.4, seed + 2, [0.3, 0.5]);
  } else if (kind === "point" || kind === "peace") {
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
  if (CUR.puff) { const k = CUR.puff * 0.1 * H.a; P = bulge(bulge(P, H.x, H.y, 0.62, 0.3, k), H.x, H.y, Math.PI - 0.62, 0.3, k); } // video 03: full cheeks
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
  const cu = CUR.chin ? CUR.chin * 0.3 * H.b : 0; // chin up (video 02): the features ride up the turned-back face
  const cd = CUR.down ? CUR.down * 0.1 * H.b : 0;  // gaze down (video 03): the features slide down the face
  const fx = H.x + t * H.a * 0.55, ey = (cu ? H.y + F.eyeY * H.b - cu : H.y + F.eyeY * H.b) + cd, es = F.es * H.a, at = Math.abs(t);
  const E = [-1, 1].map((side) => {
    const f = farOf(side, t);
    return { side, far: f > 0.5, f, x: fx + side * es * mixv(1 + at * 0.18, 1 - at * 0.5, f), y: ey + (side < 0 ? 0.9 : -0.7) + (r() - 0.5), k: mixv(1.06, 0.88, f) };
  });
  // sq(side): how much a side of the face is squeezed by the look, relative to the person's own turn (1 by default)
  const at0 = Math.abs(H.turn), spread = (side, tt, aa) => mixv(1 + aa * 0.18, 1 - aa * 0.5, farOf(side, tt));
  const sq = (side) => spread(side, t, at) / spread(side, H.turn, at0);
  return { H, F, t, d, dd, d0, fx, ey, es, E, mx: fx + dd * H.a * 0.04, my: (cu ? H.y + F.mouthY * H.b - cu * 0.8 : H.y + F.mouthY * H.b) + cd * 0.85, r, ex: EXPR[CUR.expr] || EXPR.neutral, f: (side) => farOf(side, t), sq };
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
  const bl = Math.max(CUR.blink, CUR.dlid || 0); // video 03: a downward gaze lowers the lids too
  if (bl > 0) for (const e of E) { // blink: the lid comes down over the eye from wherever it rests
    const s = seed + e.side * 4.4;
    if (shock) lidOver(g, e, e.x, e.y - 4, H.a * F.shockEye[0] * e.k, H.a * F.shockEye[1] * e.k, bl, s + 6, { lash: F.lash, grow: 0 });
    else { const a0 = F.lid ? 0.47 : 0; lidOver(g, e, e.x, e.y, F.eye[0] * e.k, F.eye[1] * e.k, a0 + (1 - a0) * bl, s + 6, { lash: false, w: F.lid ? 2.8 : 2.5, grow: a0 }); } // the neutral eye keeps its own lash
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
  logo: { eyes: "logo", brow: [[13, 1], [14, 0.5]], arch: 5, mouth: "giant", jaw: 0.6 },   // game logo eyes: a tilted square with a square hole (opts eyePop, eyeGlow)
  cash: { eyes: "cash", brow: [[13, 1], [14, 0.5]], arch: 5, mouth: "giant", jaw: 0.6 },   // green block-bucks for eyes (opts eyePop, eyeGlow)
  cool: { eyes: "shades", brow: [[2, -1.2], [4, -0.6]], arch: 2, mouth: "dry" },
  shadesDown: { eyes: "peek", brow: { near: [8, 0.5], far: [0, -1.2] }, arch: 3, mouth: "tiny" },
  // video 02. chin = the head tips back (rad) and the features ride up (a pose can add its own `chin`; the larger wins)
  proud: { eyes: "content", brow: [[9, 0.6], [10, 0.3]], arch: 3.6, mouth: "content", chin: 0.1 },      // smug-content
  confident: { eyes: "half", brow: [[3, -1.4], [4, -1.1]], arch: 2.2, mouth: "smirk", chin: 0.1 },     // half-lid smug, chin up
  serene: { eyes: "closed", brow: [[7, 2.2], [7.5, 1.8]], arch: 2.6, mouth: "content" },               // shut eyes, calm smile
  twitch: { eyes: "twitch", brow: twitchBrow, arch: 3, mouth: "strained", twitch: true },              // serene, but the near eye wide and twitching (opt twitch 0..1)
  // video 03. puff = full cheeks 0..1 (the head swells at the jaw); breath / crumbs = small marks over the face
  deadpan: { eyes: "flat", brow: [[1.5, -0.2], [2, -0.2]], arch: 0.3, mouth: "line" },                // stone face: flat lids, level brows, flat line
  plead: { eyes: "hope", brow: [[9, 7.5], [10, 7]], arch: 1.2, mouth: "hope", jaw: 0.15 },             // "come on!": inner brows up, hopeful open mouth
  sigh: { eyes: "shut", brow: [[4, 3.6], [4.5, 3.2]], arch: 0.8, mouth: "puff", puff: 0.5, breath: true }, // eyes shut, cheeks puffed, the air going out
  chew: { eyes: "full", brow: [[7, 1.2], [9, 0.4]], arch: 2.6, mouth: "chew", puff: 1.3, crumbs: true },   // cheeks full, mouth shut and lumpy (alternate with opts.mouth)
};
/** twitch: the brow over the wide (near) eye is hiked up and jerks down with opts.twitch; the other one stays serene */
function twitchBrow(X, side) {
  const tw = CUR.twitch || 0;
  if (side !== -X.d0) return [7, 2];
  return [13 - 6 * tw + Math.sin(tw * 37) * 1.2 * tw, -0.8 - 2.6 * tw];
}
export const EXPRS_ALL = Object.keys(EXPR);
/** which expressions each person needs for video 01 (any expression works on anyone; these are the tested ones) */
export const EXPRS = {
  alpha: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused", "coin", "cash", "logo"],
  z: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused"],
  millennial: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused"],
  x: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused", "cool", "shadesDown"],
  boomer: ["neutral", "shock", "laugh", "happy", "smug", "judge", "cry", "sad", "confused"],
};
/** video 02 additions (tested on everyone; the script uses proud = boomer, serene/twitch = millennial, confident = alpha) */
for (const id of Object.keys(EXPRS)) EXPRS[id].push("proud", "confident", "serene", "twitch");
/** video 03 additions (the script uses deadpan = Gen X, plead / sigh = millennial, chew = Alpha) */
EXPRS.x.push("deadpan"); EXPRS.millennial.push("plead", "sigh"); EXPRS.alpha.push("chew");
const TEAR = "#9fd2ee", GOLD = "#ffd23a";

function browOf(X, side) {
  const b = X.ex.brow;
  if (typeof b === "function") return b(X, side);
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
/** a shut, calm eye (serene): the lid line bowed down like a small smile, a short lash at the outer corner for the women */
function closedEye(g, e, rx, ry, fem, seed) {
  const y0 = e.y + ry * 0.1, hw = rx * 1.6 + 1.5, L = [];
  for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; L.push([e.x + u * hw, y0 + ry * 0.62 * (1 - u * u) + 0.6 * u * e.side]); }
  brush(g, L, 3.2, seed, [0.3, 0.3]);
  if (fem) { const p = e.side > 0 ? L[6] : L[0]; brush(g, [[p[0] - e.side * 1, p[1] + 0.2], [p[0] + e.side * 3.6, p[1] + 2.4]], 1.8, seed + 5, [0.1, 0.6]); }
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

/** an original game-money symbol for eyes: a little isometric green block with a "$" on its front face, and a green
 *  money glow made of loose brush dabs (no gradients). glow 0..1 */
function cashBlock(g, x, y, r, seed, o = {}) {
  const { rot = 0, glow = 0, w = LW * 0.55 } = o;
  const R = (P) => rotPts(P, rot, x, y);
  if (glow > 0.01) {
    g.save();
    for (const [k, al] of [[1.75, 0.12], [1.45, 0.16], [1.2, 0.2]]) {
      g.globalAlpha = al * glow;
      fill(g, blob(x, y, r * k, r * k, { wob: 0.09, seed: seed + k * 3, n: 44 }), "#7dff5e");
    }
    g.restore();
    if (glow > 0.45) for (let i = 0; i < 4; i++) {
      const a = rot + i * Math.PI / 2 + Math.PI / 4, d0 = r * 1.35, d1 = r * (1.75 + 0.15 * glow);
      brush(g, [[x + Math.cos(a) * d0, y + Math.sin(a) * d0], [x + Math.cos(a) * d1, y + Math.sin(a) * d1]], 1.6, seed + 9 + i, [0.2, 0.5], { color: "#3fbf3a" });
    }
  }
  const c = 0.87 * r, top = R([[x, y - r], [x + c, y - r * 0.5], [x, y], [x - c, y - r * 0.5]]);
  const lf = R([[x - c, y - r * 0.5], [x, y], [x, y + r], [x - c, y + r * 0.5]]);
  const rt = R([[x, y], [x + c, y - r * 0.5], [x + c, y + r * 0.5], [x, y + r]]);
  fill(g, wobble(lf, 0.5, seed + 1), "#43b24a"); fill(g, wobble(rt, 0.5, seed + 2), "#2c8a3d"); fill(g, wobble(top, 0.5, seed + 3), "#9df37a");
  const out = R([[x, y - r], [x + c, y - r * 0.5], [x + c, y + r * 0.5], [x, y + r], [x - c, y + r * 0.5], [x - c, y - r * 0.5]]);
  ink(g, out, { w, seed: seed + 4, pieces: 1, k: 0.5 });
  brush(g, R([[x, y], [x, y + r * 0.98]]), Math.max(1.1, r * 0.09), seed + 5, [0.2, 0.2], { color: "#1f5e2a" });
  brush(g, R([[x, y], [x + c * 0.98, y - r * 0.49]]), Math.max(1.1, r * 0.09), seed + 6, [0.2, 0.2], { color: "#1f5e2a" });
  brush(g, R([[x, y], [x - c * 0.98, y - r * 0.49]]), Math.max(1.1, r * 0.09), seed + 7, [0.2, 0.2], { color: "#1f5e2a" });
  // "$" on the left (front) face, drawn as two brush strokes
  const fx = x - c * 0.48, fy = y + r * 0.27, h = r * 0.36;
  brush(g, R([[fx + h * 0.42, fy - h * 0.62], [fx - h * 0.1, fy - h * 0.72], [fx - h * 0.42, fy - h * 0.3], [fx, fy], [fx + h * 0.4, fy + h * 0.32], [fx + h * 0.05, fy + h * 0.74], [fx - h * 0.45, fy + h * 0.62]]), Math.max(1.3, r * 0.14), seed + 8, [0.15, 0.25], { color: "#f2ffe6" });
  brush(g, R([[fx + h * 0.02, fy - h * 1.0], [fx - h * 0.02, fy + h * 1.0]]), Math.max(1.1, r * 0.1), seed + 10, [0.2, 0.2], { color: "#f2ffe6" });
}

/** a tilted white square with a square hole, brush-drawn (the owner's game logo for Alpha's eyes), soft blue glow */
function logoMark(g, x, y, r, seed, o = {}) {
  const { rot = 0.26, glow = 0, w = LW * 0.5 } = o;
  const sq = (h) => rotPts([[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]], rot, x, y);
  if (glow > 0.01) {
    g.save();
    for (const [k, al] of [[1.8, 0.12], [1.5, 0.16], [1.25, 0.2]]) {
      g.globalAlpha = al * glow;
      fill(g, blob(x, y, r * k, r * k, { wob: 0.08, seed: seed + k * 3, n: 44 }), "#7fb2ff");
    }
    g.restore();
  }
  const outer = wobble(sq(r * 0.92), 0.45, seed + 1), hole = wobble(sq(r * 0.27), 0.25, seed + 2);
  fill(g, outer, "#ffffff");
  ink(g, outer, { w, seed: seed + 3, pieces: 1, k: 0.5 });
  fill(g, hole, "#3156f0");
  ink(g, hole, { w: Math.max(1, w * 0.45), seed: seed + 4, pieces: 1, k: 0.4 });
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
      case "logo": { // game-logo eyes: pop (eyePop) and glow (eyeGlow) are animated by the engine
        const r = a * 0.17 * e.k * (CUR.eyePop || 1);
        logoMark(g, e.x + look * 0.03 * a, e.y - 1.5, r, s, { rot: 0.26 + e.side * 0.04, glow: CUR.eyeGlow || 0, w: LW * 0.5 });
        box = [e.x, e.y - 1.5, r * 1.05, r * 1.05];
        amt0 = 0; lid = { pad: 4.5 };
        break;
      }
      case "cash": { // green block-bucks instead of eyes: pop (eyePop) and money glow (eyeGlow) are animated by the engine
        const r = a * 0.185 * e.k * (CUR.eyePop || 1);
        cashBlock(g, e.x + look * 0.03 * a, e.y - 1.5, r, s, { rot: e.side * 0.1, glow: CUR.eyeGlow || 0, w: LW * 0.55 });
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
      case "content": // proud / pleased: relaxed half lids, the cheeks push the lower lids up a little
        dab(g, px, e.y, rx, ry, INK, s, e.side * 0.1);
        lidUnder(g, e, e.x, e.y, rx, ry, 0.28, s + 2, { bow: 0.35, w: 2 });
        amt0 = 0.5; lid = { w: 3.0, tilt: 0.8 };
        break;
      case "closed": // serene: shut, the lid line bowed down like a small smile
        closedEye(g, e, rx, ry, fem, s);
        continue;
      case "twitch": { // the near eye wide open with a pinpoint pupil; the lid / lower lid jerk with CUR.twitch; the other eye shut
        if (e.side !== -X.d0) { closedEye(g, e, rx, ry, fem, s); continue; }
        const tw = CUR.twitch || 0, cx = e.x + Math.sin(tw * 41) * 0.9 * tw, cy = e.y - 2 + Math.cos(tw * 29) * 0.7 * tw;
        const wx = a * F.shockEye[0] * e.k * 0.92, wy = a * F.shockEye[1] * e.k * 0.92;
        const P = blob(cx, cy, wx, wy, { seed: s, wob: 0.05, nTop: 2.1, nBot: 1.9, rot: e.side * 0.08 });
        fill(g, P, PAPER);
        ink(g, P, { w: LW * 0.55, seed: s + 1, pieces: 1, k: 0.5 });
        dab(g, cx + look * 0.03 * a + X.dd * 0.8, cy + 0.6, 2.1, 2.3, INK, s + 2);
        if (tw > 0.02) lidUnder(g, e, cx, cy, wx, wy, 0.24 * tw, s + 3, { w: 1.7, pad: 2.6 });
        box = [cx, cy, wx, wy]; amt0 = 0.06 + 0.42 * tw; lid = { w: 2.5, tilt: -2.4 * tw, pad: 2.6 };
        break;
      }
      // video 03
      case "flat": // deadpan: level half lids, the lower lids pushed up flat (not amused)
        dab(g, px, e.y, rx, ry, INK, s, e.side * 0.1);
        lidUnder(g, e, e.x, e.y, rx, ry, 0.2, s + 2, { w: 1.7 });
        amt0 = 0.5; lid = { w: 3.1, tilt: 0 };
        break;
      case "hope": // pleading: big round dot eyes, the outer lid corners sagging a little (puppy look)
        dab(g, px, e.y - 1, rx * 1.28, ry * 1.28, INK, s, e.side * 0.1);
        box = [e.x, e.y - 1, rx * 1.28, ry * 1.28];
        amt0 = 0.14; lid = { w: 2.4, tilt: 3.2 };
        break;
      case "shut": { // sigh: shut and weary, the lid line arched with its outer end sagging
        const y0 = e.y + ry * 0.35, hw = rx * 1.55 + 1.5, L = [];
        for (let i = 0; i <= 6; i++) { const u = -1 + i / 3; L.push([e.x + u * hw, y0 - ry * 0.5 * (1 - u * u) + 1.8 * u * e.side]); }
        brush(g, L, 3.0, s, [0.3, 0.3]);
        if (fem) { const p = e.side > 0 ? L[6] : L[0]; brush(g, [[p[0] - e.side * 1, p[1] - 0.2], [p[0] + e.side * 3.4, p[1] + 2.2]], 1.8, s + 5, [0.1, 0.6]); }
        continue;
      }
      case "full": // chewing with full cheeks: the cheeks push the lower lids up
        dab(g, px, e.y - 0.5, rx, ry, INK, s, e.side * 0.1);
        box = [e.x, e.y - 0.5, rx, ry];
        lidUnder(g, e, e.x, e.y - 0.5, rx, ry, 0.32, s + 2, { bow: 0.45, w: 2.1 });
        amt0 = F.lid ? 0.24 : 0.06; lid = { w: 2.6, tilt: -0.4 };
        break;
      // video 04 (see the "video 04 poses" section)
      case "side": case "wide": case "worry": {
        const o = eyes04(g, X, e, s, kind, rx, ry, px);
        box = o.box; amt0 = o.amt0; lid = o.lid;
        break;
      }
    }
    const amt = amt0 + (1 - amt0) * Math.max(CUR.blink, CUR.dlid || 0);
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
    case "content": case "strained": { // closed contented smile; strained = the corner under the twitching eye jerks up
      const tw = kind === "strained" ? CUR.twitch || 0 : 0, P = [];
      for (let i = 0; i <= 8; i++) {
        const u = -1 + i / 4, ts = u * -d > 0 ? Math.abs(u) : 0; // ts: how far along toward the twitch-side corner
        P.push([mx + u * k * 0.52, my + 1.8 - 3.4 * u * u - d * u * 0.6 - ts * ts * 3 * tw + Math.sin(u * 9) * 0.5 * tw]);
      }
      brush(g, P, 3.0, seed, [0.25, 0.25]);
      for (const side of [-1, 1]) {
        const up = side === -d ? 3 * tw : 0;
        brush(g, [[mx + side * k * 0.6, my - 4.2 - up], [mx + side * k * 0.64, my - 0.6 - up]], 1.7, seed + 2 + side, [0.4, 0.4]);
      }
      brush(g, [[mx - k * 0.13, my + 7], [mx + k * 0.13, my + 7.3]], 1.6, seed + 4, [0.4, 0.4]);
      break;
    }
    // video 03
    case "line": // deadpan: one flat line, the corners pressed in
      brush(g, [[mx - k * 0.5, my + 1.6], [mx - k * 0.05, my + 1.1], [mx + k * 0.48, my + 1.7]], 3.1, seed, [0.2, 0.22]);
      for (const side of [-1, 1]) brush(g, [[mx + side * k * 0.56, my - 1.2], [mx + side * k * 0.58, my + 3.6]], 1.5, seed + 2 + side, [0.4, 0.4]);
      brush(g, [[mx - k * 0.12, my + 7.4], [mx + k * 0.12, my + 7.6]], 1.6, seed + 5, [0.4, 0.4]);
      break;
    case "hope": { // pleading: open and rounded, the corners lifted a little ("come on!")
      const P = shp([[mx - k * 0.62, my - 1 - d * 0.6], [mx - k * 0.2, my + 0.6], [mx + k * 0.2, my + 0.4], [mx + k * 0.62, my - 1.6 + d * 0.6], [mx + k * 0.44, my + k * 0.52], [mx, my + k * 0.74], [mx - k * 0.44, my + k * 0.5]], seed, 0.4);
      openMouth(g, X, seed, P, { teethY: my + k * 0.16, tongue: [0.04, 0.66, 0.36, 0.2] });
      break;
    }
    case "puff": { // sigh: a small round pursed mouth letting the air out
      const P = blob(mx + d * 1.5, my + 3, k * 0.21, k * 0.18, { wob: 0.08, seed: seed + 1, nTop: 2, nBot: 2, rot: d * 0.1 });
      fill(g, P, MOUTH); ink(g, P, { w: LW * 0.48, seed: seed + 2, pieces: 1, k: 0.5 });
      break;
    }
    case "chew": { // chewing, mouth shut: a short lumpy line pushed to one side
      const cx = mx + d * k * 0.12, P = [];
      for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; P.push([cx + u * k * 0.42, my + 1.8 - 1.8 * u * u + 1.4 * Math.sin(u * 7.5 + 0.6)]); }
      brush(g, P, 2.9, seed, [0.25, 0.25]);
      brush(g, [[cx - k * 0.12, my + 7.8], [cx + k * 0.1, my + 8.2]], 1.6, seed + 1, [0.4, 0.4]);
      break;
    }
    // video 04
    case "pout": case "grimace": case "pressed": case "uh": mouth04(g, X, seed, kind); break;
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
  if (ex.twitch && (CUR.twitch || 0) > 0.1) { // twitch marks flick out from the outer corner of the wide eye
    const tw = CUR.twitch, e = E.find((q) => q.side === -X.d0) || E[0], R0 = Math.max(H.a * F.shockEye[0] * e.k, 12) + 4;
    for (let i = 0; i < 3; i++) {
      const an = (e.side > 0 ? 0 : Math.PI) - e.side * (0.75 - i * 0.6), R1 = R0 + 3 + 5 * tw;
      brush(g, [[e.x + Math.cos(an) * R0, e.y - 3 + Math.sin(an) * R0], [e.x + Math.cos(an) * R1, e.y - 3 + Math.sin(an) * R1]], 1.9, seed + 11 + i, [0.15, 0.5]);
    }
  }
  if (ex.crumbs) { // video 03 chew: chip crumbs at the near mouth corner and on the chin
    const k = F.mouthW * H.a, d = X.d0;
    for (const [u, v, r, i] of [[0.64, 2, 3.2, 0], [0.86, 9, 2.4, 1], [0.24, 12, 2.7, 2]]) { // little angular shards
      const cx = X.mx + d * k * u, cy = X.my + v, a = i * 1.3 + 0.4;
      const C = shp([0, 1.9, 3.1, 4.4].map((t, j) => [cx + Math.cos(a + t) * r * (j % 2 ? 0.7 : 1.1), cy + Math.sin(a + t) * r * (j % 2 ? 0.6 : 0.9)]), seed + 30 + i, 0.15, true);
      fill(g, C, CHIP); ink(g, C, { w: 1.2, seed: seed + 33 + i, pieces: 1, k: 0.3 });
    }
  }
  if (ex.breath) { // video 03 sigh: a little lumpy puff of air in front of the mouth, outside the face on the near side
    const d = X.d0, bx = H.x + d * (H.a + 15), by = X.my + 7, C = [];
    for (let i = 0; i < 36; i++) { const t = (i / 36) * Math.PI * 2, r = 1 + 0.22 * Math.abs(Math.cos(1.5 * t + 0.4)); C.push([bx + Math.cos(t) * 9 * r, by + Math.sin(t) * 6.5 * r]); }
    const P = wobble(smooth(C, true, 1), 0.3, seed + 40, true);
    fill(g, P, PAPER); ink(g, P, { w: 2, seed: seed + 41, pieces: 1, k: 0.4 });
    for (let i = 0; i < 2; i++) brush(g, [[bx + d * (13 + i * 2), by - 5 + i * 9], [bx + d * (22 + i * 3), by - 6 + i * 11]], 1.7, seed + 42 + i, [0.15, 0.55]);
  }
  if (ex.sweat || ex.welling || ex.tremble) extras04(g, X, seed); // video 04: sweat drops, a welling tear, shaking marks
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
  const sg = H.turn >= 0 ? 1 : -1; // video 03: a downward gaze tips the face forward a little
  g.translate(H.x, H.y); g.rotate(CUR.chin || CUR.down ? (H.rot || 0) - sg * CUR.chin + sg * CUR.down * 0.06 : H.rot || 0); g.translate(-H.x, -H.y);
  C.hairBehindHead?.(g, H, seed, shock);
  ears(g, H, C.ear, seed + 40);
  const P = headShape(H, shock, seed);
  fill(g, P, SKIN);
  flatShadow(g, P, tone(SKIN), -6, -8);
  if (CUR.glow) screenLight(g, P, H, seed); // video 03: a screen held below lights the lower face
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
  if (CUR.glasses) smartGlasses(g, X, seed + 400); // video 04: smart glasses with a camera at the hinge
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

/** video 03: light from a screen held below the face = one flat pale tone over the lower face (hard edge, no gradient) */
function screenLight(g, P, H, seed) {
  g.save(); trace(g, P); g.clip();
  fill(g, blob(H.x + H.turn * H.a * 0.35, H.y + H.b * 1.08, H.a * 0.88, H.b * 0.58, { wob: 0.06, seed: seed + 140, n: 48 }), mix(SKIN, "#d8ecff", 0.5 * CUR.glow));
  g.restore();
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
    if (CUR.bedhead) bedhead7(g, H, s); // video 07: opts.bedhead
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
    if (CUR.phones === "neck" || CUR.phones === "off") return; // video 04: round the neck (drawn with the torso) / none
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
      if (CUR.pose === "glassesOff") break; // video 06: the readers are in his hand
      const yy = e.y + 9, rx = 11 * e.k, P = shp([[e.x - rx, yy - 3], [e.x + rx, yy - 3], [e.x + rx * 0.8, yy + 6], [e.x, yy + 8], [e.x - rx * 0.8, yy + 6]], s + 550 + e.side, 0.3);
      ink(g, P, { w: 2.6, seed: s + 560 + e.side, pieces: 1, k: 0.4 });
    }
    const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
    if (CUR.pose !== "glassesOff") {
    brush(g, [[a.x + 11 * a.k, a.y + 6], [(a.x + b.x) / 2, a.y + 4], [b.x - 11 * b.k, b.y + 6]], 2.2, s + 570, [0.1, 0.1]);
    brush(g, [[a.x - 11 * a.k, a.y + 6], [H.x - H.a * 0.98, a.y + 2]], 2, s + 571, [0.1, 0.4]);
    }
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

// ================================================================ video 02 poses ("Every Generation Runs America for a Day")
// Everyone: sign (big pen at desk height; the paper is the engine's), handOnHeart (right hand flat on the chest).
// Boomer fistSlam / fistDown / proud; Z vlog (sign = e-signing on her phone); millennial yoga (tree) / yogaCoffee /
// yogaWarrior; Alpha podium67a / podium67b (the "six seven" palms-up seesaw: alternate a/b every 4-5 frames).
// `anchors` = torso-frame points the engine needs (see anchors()): pen tip, fist, phone, cup, palms, desk / podium top.
// `chin` = the pose tips the head back (rad), see EXPR.chin.
const PEN = "#2f3a63", STRAW = "#4fb59a";
/** big signing pen: nib tip at (tx, ty), barrel running back along ang (tip -> cap end), length len */
function bigPen(g, tx, ty, ang, len, seed) {
  const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [tx + u * c - v * s, ty + u * s + v * c], hw = 4.4;
  const barrel = shp([at(10, -3.6), at(len - 4, -hw), at(len, -hw * 0.55), at(len + 0.5, 0), at(len, hw * 0.55), at(len - 4, hw), at(10, 3.6)], seed, 0.3, true);
  fill(g, barrel, PEN); shade(g, barrel, { color: PEN, s: 2.2 });
  ink(g, barrel, { w: LW * 0.5, seed: seed + 1, pieces: 1, k: 0.4 });
  brush(g, [at(len * 0.6, -hw - 0.3), at(len * 0.6 + 0.4, hw + 0.3)], 2.6, seed + 2, [0.1, 0.1], { color: BRASS });     // gold band
  brush(g, [at(len - 3, -hw - 1.2), at(len * 0.66, -hw - 1.6)], 2.2, seed + 3, [0.1, 0.4], { color: BRASS });          // clip
  const nib = shp([at(0, 0), at(8, -2.4), at(11.5, -3.4), at(11.5, 3.4), at(8, 2.4)], seed + 4, 0.12, true);
  fill(g, nib, STEEL); ink(g, nib, { w: 1.7, seed: seed + 5, pieces: 1, k: 0.4 });
}
/** big iced coffee: clear plastic cup (pale cool tint), coffee with a milk swirl, ice cubes, dome lid, straw; centre x, y */
function icedCoffee(g, x, y, rot, seed) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const cup = shp([[-15.5, -21], [15.5, -21], [11.5, 27], [-11.5, 27]], seed, 0.35, true);
  fill(g, cup, "#e3ebee");
  g.save(); trace(g, cup); g.clip();
  const cof = shp([[-20, -11], [20, -13], [20, 32], [-20, 32]], seed + 1, 0.6, true);
  fill(g, cof, "#7b4a2a"); flatShadow(g, cof, tone("#7b4a2a"), 3, -4);
  fill(g, wobble(smooth([[-20, -2], [-6, -6], [6, 1], [20, -4], [20, 6], [6, 10], [-6, 4], [-20, 8]], true, 1.2), 0.6, seed + 2, true), "#c39a72");
  g.restore();
  for (const [ix, iy, r, k] of [[-7, -9, 0.3, 0], [5, -6, -0.25, 1], [-1, 4, 0.1, 2]]) {
    const cube = shp(rotPts([[ix - 4.5, iy - 4.5], [ix + 4.5, iy - 4.5], [ix + 4.5, iy + 4.5], [ix - 4.5, iy + 4.5]], r, ix, iy), seed + 3 + k, 0.3, true);
    fill(g, cube, "#eef6f7"); ink(g, cube, { w: 1.4, seed: seed + 6 + k, pieces: 1, k: 0.3 });
  }
  ink(g, cup, { w: LW * 0.6, seed: seed + 9, pieces: 1 });
  brush(g, [[3, -30], [6, -52], [10, -62]], 7.6, seed + 10, [0.05, 0.05]);
  brush(g, [[3, -30], [6, -52], [10, -62]], 4.2, seed + 11, [0.05, 0.05], { color: STRAW, jit: 0.05 });
  const lid = shp([[-18, -20], [18, -20], [17, -25], [9, -32], [-9, -32], [-17, -25]], seed + 12, 0.3);
  fill(g, lid, "#f1eee6"); shade(g, lid, { color: "#f1eee6", s: 2.5 }); ink(g, lid, { w: LW * 0.5, seed: seed + 13, pieces: 1 });
  brush(g, [[-17, -23.5], [17, -23.5]], 1.4, seed + 14, [0.1, 0.1]);
  g.restore();
}
/** palms pressed together, fingers along ang (wrist -> fingertips), the thumbs lying in front */
function prayerHands(g, x, y, ang, s, seed, color = SKIN) {
  const ca = Math.cos(ang), sa = Math.sin(ang), at = (u, v) => [x + (u * ca - v * sa) * s, y + (u * sa + v * ca) * s];
  const P = wobble(smooth([at(-0.1, -0.5), at(0.8, -0.58), at(1.6, -0.44), at(2.15, -0.2), at(2.36, 0), at(2.15, 0.2), at(1.6, 0.44), at(0.8, 0.58), at(-0.1, 0.5)], true, 1), 0.3, seed, true);
  fill(g, P, color); shade(g, P, { color, s: 3 });
  ink(g, P, { w: LW * 0.6, seed: seed + 1, pieces: 1, k: 0.5 });
  brush(g, [at(2.2, 0), at(1.2, 0.03)], 1.6, seed + 2, [0.3, 0.3]);
  for (const v of [-1, 1]) {
    brush(g, [at(1.9, v * 0.25), at(1.5, v * 0.34)], 1.3, seed + 3 + v, [0.3, 0.4]);
    brush(g, [at(1.55, v * 0.4), at(1.2, v * 0.47)], 1.2, seed + 5 + v, [0.3, 0.4]);
  }
  const T = blob(...at(0.62, 0.04), 0.44 * s, 0.17 * s, { rot: ang, nTop: 2.3, nBot: 2.3, wob: 0.06, seed: seed + 7, n: 40 });
  fill(g, T, color); ink(g, T, { w: LW * 0.45, seed: seed + 8, pieces: 1, k: 0.5 });
}
/** phone seen from the front: pink case rim, dark screen with a white signature scribble on a sign line */
function phoneFront(g, x, y, rot, seed) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const body = shp([[-11.5, -21], [11.5, -22], [12.5, 20], [-10.5, 21]], seed, 0.3, true);
  fill(g, body, COL.z.prop); ink(g, body, { w: LW * 0.55, seed: seed + 1, pieces: 1 });
  fill(g, shp([[-8.5, -17], [9, -17.8], [9.5, 16.5], [-8, 17]], seed + 2, 0.25, true), "#2d2a44");
  brush(g, [[-6, 3], [-4, -3], [-2, 4], [0.5, -2], [2, 3.5], [4, 0], [6.5, 1.5]], 1.7, seed + 3, [0.1, 0.3], { color: PAPER });
  brush(g, [[-6.5, 8], [6.5, 7.6]], 1.1, seed + 4, [0.1, 0.1], { color: "#8c88a6" });
  g.restore();
}
/** small impact lines bursting sideways and up from a contact point */
function impact(g, x, y, seed) {
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const a = (side > 0 ? 0 : Math.PI) - side * (0.12 + i * 0.45), r0 = 20 + i * 1.5, r1 = r0 + 17 - i * 2.5;
    brush(g, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], 3.1, seed + i + side * 5, [0.1, 0.6]);
  }
}
/** writing arm: sleeve to the wrist, the pen (tip on the paper), the hand gripping it */
function penArm(g, path, widths, color, seed, o) {
  limb(g, path, widths, { color, wash: true, seed });
  const [wx, wy] = path[path.length - 1];
  bigPen(g, o.tip[0], o.tip[1], o.pen ?? -2.25, o.len ?? 46, seed + 40);
  hand(g, wx, wy, o.ang, o.s ?? 14, seed + 30, { kind: "grip", side: o.side ?? 1 });
}

// ----- Gen Alpha
const ALPHA_67 = { pivot: [150, 440], tilt: -0.04 };
/** six-seven: palms up, forearms forward; hi = which hand is up (-1 screen-left, +1 screen-right) */
function alpha67(hi) {
  const yL = hi < 0 ? 366 : 404, yR = hi > 0 ? 366 : 404, xL = hi < 0 ? 90 : 86, xR = hi > 0 ? 210 : 214;
  return {
    pose: ALPHA_67,
    anchors: { palmL: [xL - 12, yL - 4], palmR: [xR + 12, yR - 4], podiumTop: [150, 418] },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 2);
      arm(g, [[120, 364], [101, 398], [xL, yL]], [22, 20, 18], A, s + 17, { kind: "open", side: 1, ang: Math.PI + (hi < 0 ? 0.25 : -0.05), s: 14 });
      arm(g, [[180, 362], [199, 398], [xR, yR]], [22, 20, 18], A, s + 18, { kind: "open", side: -1, ang: hi > 0 ? -0.25 : 0.05, s: 14 });
    },
    after(g, s) { // motion: lines under the rising palm, over the falling one
      const [xu, yu, xd, yd] = hi < 0 ? [xL - 12, yL, xR + 12, yR] : [xR + 12, yR, xL - 12, yL];
      speed(g, xu, yu + 6, -Math.PI / 2, s + 50, 3, 10);
      speed(g, xd, yd - 14, Math.PI / 2, s + 54, 3, 10);
    },
  };
}
Object.assign(ALPHA.poses, {
  podium67a: alpha67(-1),
  podium67b: alpha67(1),
  handOnHeart: {
    anchors: { hand: [160, 390] },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s);
      arm(g, [[184, 364], [197, 396], [193, 424]], [22, 20, 18], A, s + 18, { kind: "relax", side: 1, ang: Math.PI / 2 - 0.08, s: 12 });
      arm(g, [[117, 366], [106, 404], [144, 396]], [22, 20, 18], A, s + 17, { kind: "open", side: -1, ang: -0.35, s: 13.5 });
    },
  },
  sign: {
    anchors: { pen: [146, 428], desk: [160, 428] },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 2);
      arm(g, [[182, 364], [199, 398], [180, 418]], [22, 20, 18], A, s + 18, { kind: "open", side: 1, ang: Math.PI - 0.5, s: 13 });
      penArm(g, [[118, 366], [104, 400], [132, 414]], [22, 20, 18], A, s + 17, { tip: [146, 428], ang: 0.75, s: 13, len: 40 });
    },
  },
});

// ----- Gen Z
Object.assign(ZED.poses, {
  vlog: { // selfie: phone held up front at arm's length (we see its back), the other hand a peace sign by her face
    anchors: { phone: [46, 172] },
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s, 3);
      arm(g, [[194, 270], [228, 252], [216, 214]], [30, 28, 26], A, s + 13, { kind: "peace", side: -1, ang: -Math.PI / 2 + 0.22, s: 14 });
      arm(g, [[102, 270], [68, 248], [52, 206]], [32, 30, 28], A, s + 10, { kind: "none" });
      g.save(); g.translate(46, 172); g.scale(1.4, 1.4); g.translate(-46, -172); phone(g, 46, 172, -0.22, s + 20); g.restore();
      hand(g, 52, 206, -Math.PI / 2 - 0.3, 13, s + 11, { kind: "grip", side: 1 });
    },
  },
  sign: { // e-signing: phone at desk height, the other forefinger drawing the signature on the screen
    anchors: { phone: [168, 334], desk: [168, 352] },
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s, 2);
      limb(g, [[195, 268], [214, 320], [188, 344]], [30, 28, 26], { color: A, wash: true, seed: s + 13 });
      phoneFront(g, 168, 334, 0.28, s + 20);
      hand(g, 188, 344, Math.PI + 0.45, 12, s + 16, { kind: "grip", side: 1 });
      arm(g, [[102, 270], [92, 324], [144, 338]], [32, 30, 28], A, s + 10, { kind: "point", side: -1, ang: -0.4, s: 11.5 });
    },
  },
  handOnHeart: { // phone hanging in the other hand
    anchors: { hand: [158, 300] },
    top(g, s) {
      const A = COL.z.top;
      this.torso(g, s);
      limb(g, [[195, 268], [210, 320], [206, 364]], [30, 28, 26], { color: A, wash: true, seed: s + 13 });
      phone(g, 207, 384, -0.08, s + 20);
      hand(g, 206, 366, Math.PI / 2 - 0.1, 11.5, s + 16, { kind: "grip", side: -1 });
      arm(g, [[100, 270], [92, 322], [140, 306]], [32, 30, 28], A, s + 10, { kind: "open", side: -1, ang: -0.35, s: 14 });
    },
  },
});

// ----- Millennial
const MILL_UP = { pivot: [150, 345], tilt: 0 };
/** tree pose legs (world): standing on the screen-left leg, the other knee out to the side, its sole on the inner knee */
function millTreeLegs(g, s) {
  const P = COL.millennial.pants, sh = { len: 30, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole };
  shoe(g, 141, 1, { ...sh, seed: s + 1 });
  limb(g, [[138, 352], [139, 420], [141, 487]], [30, 24, 19], { color: P, seed: s + 2 });
  garment(g, [[110, 336], [190, 336], [196, 352], [184, 368], [158, 376], [150, 368], [128, 376], [112, 364]], P, s + 3, { w: LW * 0.9 });
  g.save(); g.translate(153, 424); g.rotate(Math.PI / 2); shoe(g, 0, 1, { ...sh, len: 28, h: 13, y: 0, seed: s + 4 }); g.restore();
  limb(g, [[166, 352], [198, 368], [221, 385], [226, 399], [214, 408], [190, 414], [168, 417]], [30, 28, 26, 25, 23, 21, 19], { color: P, seed: s + 5 });
  brush(g, [[212, 380], [219, 390]], 1.7, s + 6, [0.4, 0.4]);
}
/** warrior II legs (world): wide stance, front knee bent over the ankle (screen-right), back leg straight */
function millWarriorLegs(g, s) {
  const sh = { len: 32, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole };
  shoe(g, 62, -1, { ...sh, seed: s + 1 });
  shoe(g, 238, 1, { ...sh, seed: s + 2 });
  pants(g, [[134, 370], [100, 428], [66, 486]], [[168, 370], [204, 382], [228, 398], [236, 424], [238, 486]], [32, 25, 19], [32, 29, 26, 23, 19], { color: COL.millennial.pants, seed: s + 3, crotchY: 392 });
}
const millYogaTop = { // tree-pose arms: elbows out beside the head, forearms over its top, palms pressed together above it
  top(g, s) { this.torso(g, s, 10); },
  after(g, s) {
    const A = COL.millennial.top;
    limb(g, [[110, 248], [82, 172], [138, 112]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
    limb(g, [[192, 246], [224, 170], [166, 112]], [26, 23, 20], { color: A, wash: true, seed: s + 14 });
    prayerHands(g, 152, 116, -Math.PI / 2, 17, s + 40);
  },
};
const millCoffeeTop = { // tree pose, a big iced coffee held up high, the other hand at the heart
  top(g, s) {
    const A = COL.millennial.top;
    this.torso(g, s, 6);
    arm(g, [[106, 254], [96, 304], [142, 296]], [26, 23, 20], A, s + 12, { kind: "open", side: 1, ang: -Math.PI / 2 - 0.12, s: 13 });
    limb(g, [[192, 250], [228, 208], [232, 150]], [26, 24, 21], { color: A, wash: true, seed: s + 14 });
  },
  after(g, s) {
    icedCoffee(g, 233, 118, 0.06, s + 60);
    hand(g, 232, 152, -Math.PI / 2 - 0.05, 14, s + 44, { kind: "grip", side: -1 });
  },
};
Object.assign(MILL.poses, {
  yoga: { // tree pose, palms together overhead. prop "icedcoffee" = the yogaCoffee drawing
    pose: MILL_UP, propPose: { icedcoffee: "yogaCoffee" },
    anchors: { palms: [152, 76] },
    legs(g, s) { millTreeLegs(g, s); },
    ...millYogaTop,
  },
  yogaCoffee: {
    props: ["icedcoffee"], pose: MILL_UP,
    anchors: { cup: [233, 118], strawTop: [243, 56] },
    legs(g, s) { millTreeLegs(g, s); },
    ...millCoffeeTop,
  },
  yogaWarrior: { // warrior II: wide stance, arms out level, gazing over the front (screen-right) hand
    pose: { pivot: [150, 345], tilt: 0, shift: [0, 28] }, H: { turn: 0.42 },
    anchors: { handL: [16, 250], handR: [284, 250] },
    legs(g, s) { millWarriorLegs(g, s); },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s, 2);
      arm(g, [[108, 256], [70, 252], [34, 250]], [26, 23, 20], A, s + 12, { kind: "open", side: 1, ang: Math.PI - 0.03, s: 12 });
      arm(g, [[192, 254], [230, 252], [266, 250]], [26, 23, 21], A, s + 14, { kind: "open", side: -1, ang: 0.03, s: 12 });
    },
  },
  handOnHeart: {
    anchors: { hand: [164, 284] },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s);
      arm(g, [[194, 252], [208, 300], [204, 342]], [26, 23, 21], A, s + 14, { kind: "relax", side: 1, ang: Math.PI / 2 - 0.08, s: 13 });
      arm(g, [[106, 254], [98, 302], [146, 290]], [26, 23, 20], A, s + 12, { kind: "open", side: -1, ang: -0.35, s: 14 });
    },
  },
  sign: {
    anchors: { pen: [146, 344], desk: [160, 344] },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s);
      arm(g, [[194, 254], [212, 302], [188, 330]], [26, 23, 21], A, s + 14, { kind: "open", side: 1, ang: Math.PI - 0.5, s: 14 });
      penArm(g, [[106, 256], [96, 304], [130, 326]], [26, 23, 20], A, s + 12, { tip: [146, 344], ang: 0.75 });
    },
  },
});

// ----- Gen X
Object.assign(GENX.poses, {
  sign: {
    anchors: { pen: [141, 333], desk: [155, 333] },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      arm(g, [[192, 248], [208, 294], [182, 320]], [26, 22, 20], A, s + 13, { kind: "open", side: 1, ang: Math.PI - 0.5, s: 14 });
      penArm(g, [[101, 248], [92, 294], [125, 315]], [26, 22, 19], A, s + 11, { tip: [141, 333], ang: 0.75 });
    },
  },
  handOnHeart: { // the other fist stays on her hip
    anchors: { hand: [158, 276] },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      limb(g, [[192, 246], [220, 290], [186, 326]], [26, 22, 20], { color: A, wash: true, seed: s + 13 });
      hand(g, 186, 328, Math.PI * 0.82, 13, s + 14, { kind: "fist", side: 1 });
      arm(g, [[101, 248], [94, 294], [140, 284]], [26, 22, 19], A, s + 11, { kind: "open", side: -1, ang: -0.35, s: 14 });
    },
  },
  armsCrossed: { // arms folded across the middle (the default is the hand-on-hip stance)
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      arm(g, [[101, 248], [92, 298], [176, 302]], [26, 22, 19], A, s + 11, { kind: "relax", side: -1, ang: -0.15, s: 12.5 });
      arm(g, [[192, 248], [206, 296], [124, 290]], [26, 22, 20], A, s + 13, { kind: "fist", side: 1, ang: Math.PI + 0.2, s: 12.5 });
    },
  },
});

// ----- Boomer
Object.assign(BOOM.poses, {
  fistSlam: { // fist cocked high, about to come down on the desk (key 1 of 2)
    pose: { pivot: [148, 368], tilt: 0.03 },
    anchors: { fist: [242, 156] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 5);
      boomFarArm(g, s);
      arm(g, [[200, 276], [248, 248], [242, 182]], [26, 23, 21], A, s + 23, { kind: "fist", side: -1, s: 19, ang: -Math.PI / 2 - 0.08 });
    },
    after(g, s) { ticks(g, 242, 160, 27, -2.4, s + 80, 2, 2.6); ticks(g, 242, 160, 27, -0.75, s + 84, 2, 2.6); },
  },
  fistDown: { // the fist lands on the desk (key 2 of 2): leaning into it, impact lines at the desk top
    pose: { pivot: [148, 368], tilt: 0.12 },
    anchors: { fist: [263, 348], desk: [263, 360] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s);
      boomFarArm(g, s);
      arm(g, [[200, 278], [246, 304], [262, 336]], [26, 23, 21], A, s + 23, { kind: "fist", side: -1, s: 19, ang: Math.PI / 2 - 0.1 });
    },
    after(g, s) { impact(g, 263, 360, s + 90); },
  },
  sign: {
    pose: BOOM_POSE,
    anchors: { pen: [172, 368], desk: [186, 368] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s);
      penArm(g, [[118, 282], [106, 334], [156, 352]], [26, 23, 21], A, s + 1, { tip: [172, 368], ang: 0.6 });
      arm(g, [[200, 276], [236, 318], [214, 354]], [26, 23, 21], A, s + 23, { kind: "open", side: 1, ang: Math.PI - 0.5, s: 14 });
    },
  },
  proud: { // chest out, hands on hips, chin up
    pose: { pivot: [148, 368], tilt: 0.03 }, chin: 0.08,
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 2);
      arm(g, [[118, 282], [80, 322], [108, 356]], [26, 23, 21], A, s + 1, { kind: "fist", side: -1, s: 12.5, ang: 0.3 });
      arm(g, [[200, 276], [244, 314], [220, 352]], [26, 23, 21], A, s + 23, { kind: "fist", side: 1, s: 12.5, ang: Math.PI - 0.3 });
    },
  },
  handOnHeart: { // no cane: the near arm hangs, the far hand crosses to his heart
    pose: BOOM_POSE,
    anchors: { hand: [188, 306] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s);
      arm(g, [[200, 276], [216, 322], [212, 362]], [26, 23, 21], A, s + 23, { kind: "relax", side: -1, ang: Math.PI / 2 - 0.05, s: 12 });
      arm(g, [[118, 282], [112, 332], [170, 312]], [26, 23, 21], A, s + 1, { kind: "open", side: -1, ang: -0.3, s: 14 });
    },
  },
});

// ================================================================ video 03 poses ("Home Before Dark")
// Gen X (the 2017 mom): couchPhone (seated as "sit": phone up at the chest in the screen-right hand, tea mug in the other;
//   prop "sip" = couchSip), couchSip (the mug at her lips, the phone still up), standKeys (stepping off toward
//   screen-left, phone at the chest, car keys dangling from the raised other hand).
// Millennial (the 2026 dad): beckon / beckonB (one arm up waving big, a frisbee in the other hand; swap a/b every 5-7
//   frames = the wave), phoneDown (phone in both hands at the chest, looking down), porchShrug (shoulders up, one palm
//   up, coffee mug in the other hand).
// Alpha (window seat, cross-legged): sillTablet (tablet in both hands on the lap, a bag of chips beside him, eyes on the
//   screen, screen light on the face), waveChips / waveChipsB (waving down with an open palm at shoulder height, the
//   chips bag in the other hand, the tablet left on the lap; swap a/b = the wave).
// Pose fields: `down` = default gaze down 0..1 (opts.down overrides; lids lower, features slide down, face tips
// forward), `glow` = default screen light on the face 0..1 (opts.screenGlow overrides), seatY, anchors: screen (phone
// screen centre), mug (mug mouth), keys (key ring), tablet (tablet centre), chips (bag centre), hand (waving palm),
// frisbee (disc centre), palm (open shrug palm).
const TEA = "#b0692e", COFFEE = "#5a3720", GLASS = "#d6ecff", PHONE_X = "#31405c", PHONE_M = "#3f5a52";
const MUG_X = "#9cbfa4", MUG_M = "#c8574a", FRISBEE = "#e5443a", TABLET = "#c5c9d2", BAG = "#f2b51d", BAG2 = "#d8402e", CHIP = "#efc35a";
/** inverse of toWorld (world cell px -> torso frame), for anchors of things drawn in world space */
const fromWorld = (pose, p) => { const [x, y] = toLocal(pose, p); return pose.shift ? [x - pose.shift[0], y - pose.shift[1]] : [x, y]; };

/** ceramic mug from the front: handle on side hs (+1 screen-right / -1 screen-left), the drink at the rim, optional
 *  tea-bag string + tag hanging over the far side, two steam curls when upright. centre x, y, rotation */
function mug(g, x, y, rot, seed, o = {}) {
  const { color = MUG_X, drink = TEA, hs = 1, tag = false, steam = true } = o;
  g.save(); g.translate(x, y); g.rotate(rot);
  const hdl = [[hs * 9.5, -7], [hs * 17, -7.5], [hs * 19.5, -0.5], [hs * 16.5, 5.5], [hs * 9.5, 6]];
  brush(g, hdl, 7.4, seed, [0.05, 0.05]); brush(g, hdl, 3.3, seed + 1, [0.05, 0.05], { color, jit: 0.05 });
  const body = shp([[-11, -12], [11, -12.5], [10.2, 12.4], [-10.4, 12.8]], seed + 2, 0.35, true);
  fill(g, body, color); shade(g, body, { color, s: 3 });
  ink(g, body, { w: LW * 0.55, seed: seed + 3, pieces: 1 });
  const rim = blob(0, -12.2, 10.4, 2.5, { wob: 0.05, seed: seed + 4, n: 40 });
  fill(g, rim, drink); ink(g, rim, { w: 1.5, seed: seed + 5, pieces: 1, k: 0.4 });
  if (tag) {
    brush(g, [[-hs * 3, -12.6], [-hs * 9.5, -11.2], [-hs * 11, -3]], 1.2, seed + 6, [0.1, 0.1]);
    const T = shp([[-hs * 14.5, -3], [-hs * 7.8, -3.4], [-hs * 8, 5], [-hs * 14.2, 5.4]], seed + 7, 0.25, true);
    fill(g, T, "#f6ecd4"); ink(g, T, { w: 1.4, seed: seed + 8, pieces: 1, k: 0.3 });
  }
  g.restore();
  if (steam) for (const [u, k] of [[-3.5, 0], [3.5, 1]]) {
    const bx = x + u, by = y - 17;
    brush(g, [[bx, by], [bx - 2.5, by - 6], [bx + 1.5, by - 12], [bx - 1, by - 18]], 1.5, seed + 10 + k, [0.3, 0.5]);
  }
}
/** phone held up toward the face, seen from behind: case, one camera dot (no marks), and the lit screen edge showing
 *  along the top (the screen faces the holder). centre x, y, rotation */
function phoneBack(g, x, y, rot, seed, o = {}) {
  const { color = PHONE_X, w = 19, h = 31 } = o, hw = w / 2, hh = h / 2;
  g.save(); g.translate(x, y); g.rotate(rot);
  const lit = shp([[-hw + 1.2, -hh - 3.4], [hw - 0.8, -hh - 3.8], [hw - 0.2, -hh + 1.5], [-hw + 0.6, -hh + 1.6]], seed, 0.2, true);
  fill(g, lit, GLASS); ink(g, lit, { w: 1.5, seed: seed + 1, pieces: 1, k: 0.3 });
  const body = shp([[-hw, -hh + 2], [-hw + 2.5, -hh], [hw - 2.5, -hh - 0.4], [hw, -hh + 2], [hw + 0.4, hh - 2], [hw - 2.5, hh], [-hw + 2.5, hh + 0.4], [-hw + 0.3, hh - 2]], seed + 2, 0.3);
  fill(g, body, color); shade(g, body, { color, s: 2.5 });
  ink(g, body, { w: LW * 0.5, seed: seed + 3, pieces: 1 });
  dab(g, -hw + 5, -hh + 5.5, 2.4, 2.4, mix(color, INK, 0.65), seed + 4);
  g.restore();
}
/** tablet held toward the face, seen from behind: plain back (one camera dot, no marks), the lit screen edge along the
 *  top. centre x, y, rotation, w x h (h small = tilted far back / lying on the lap) */
function tabletBack(g, x, y, rot, seed, o = {}) {
  const { w = 86, h = 46 } = o, hw = w / 2, hh = h / 2, e = Math.min(4.5, h * 0.1);
  g.save(); g.translate(x, y); g.rotate(rot);
  const lit = shp([[-hw + 3, -hh - e], [hw - 2.5, -hh - e - 0.5], [hw - 0.5, -hh + 2], [-hw + 0.5, -hh + 2.5]], seed, 0.25, true);
  fill(g, lit, GLASS); ink(g, lit, { w: 1.6, seed: seed + 1, pieces: 1, k: 0.3 });
  const body = shp([[-hw, -hh + 4], [-hw + 4, -hh], [hw - 4, -hh - 0.5], [hw, -hh + 4], [hw + 0.5, hh - 4], [hw - 4, hh], [-hw + 4, hh + 0.5], [-hw + 0.5, hh - 4]], seed + 2, 0.4);
  fill(g, body, TABLET); shade(g, body, { color: TABLET, s: 3.5 });
  ink(g, body, { w: LW * 0.58, seed: seed + 3, pieces: 1 });
  dab(g, hw - 8, -hh + 7, 2.6, 2.6, mix(TABLET, INK, 0.6), seed + 4);
  g.restore();
}
/** foil snack bag, no brand: crimped top and bottom edges, a wavy band and one drawn chip on the front; open = chips
 *  peeking out of the torn top. centre x, y, rotation, w x h */
function chipsBag(g, x, y, rot, seed, o = {}) {
  const { w = 32, h = 44, open = true } = o, hw = w / 2, hh = h / 2;
  g.save(); g.translate(x, y); g.rotate(rot);
  if (open) for (const [cx, cy, r, a, k] of [[-5, -hh - 2, 6.5, -0.5, 0], [5, -hh - 4, 7, 0.6, 1], [0, -hh + 1, 6, 0.1, 2]]) {
    const C = blob(cx, cy, r, r * 0.72, { wob: 0.14, seed: seed + 20 + k, rot: a, n: 30 });
    fill(g, C, CHIP); ink(g, C, { w: 1.7, seed: seed + 23 + k, pieces: 1, k: 0.4 });
  }
  const top = [], bot = [];
  for (let i = 0; i <= 8; i++) { const u = -hw + (i / 8) * w; top.push([u, -hh + (i % 2 ? -1.8 : 0.6)]); bot.push([u, hh + (i % 2 ? 1.6 : -0.4)]); }
  const body = wobble(resample([...top, [hw + 2, -hh * 0.3], [hw + 1.5, hh * 0.5], ...bot.reverse(), [-hw - 1.5, hh * 0.5], [-hw - 2, -hh * 0.3]], true, 1.5), 0.4, seed, true);
  fill(g, body, BAG); shade(g, body, { color: BAG, s: 3.5 });
  g.save(); trace(g, body); g.clip();
  fill(g, wobble(smooth([[-hw - 4, hh * 0.18], [0, hh * 0.05], [hw + 4, hh * 0.22], [hw + 4, hh * 0.62], [0, hh * 0.5], [-hw - 4, hh * 0.66]], true, 1.2), 0.5, seed + 1, true), BAG2);
  g.restore();
  const C = blob(0, -hh * 0.2, w * 0.24, w * 0.17, { wob: 0.12, seed: seed + 2, rot: -0.3, n: 30 });
  fill(g, C, CHIP); ink(g, C, { w: 1.6, seed: seed + 3, pieces: 1, k: 0.4 });
  for (let i = 0; i < 3; i++) dab(g, -w * 0.1 + i * w * 0.09, -hh * 0.24 + (i % 2) * 2.5, 0.9, 0.8, mix(CHIP, "#8a4a12", 0.6), seed + 4 + i);
  ink(g, body, { w: LW * 0.55, seed: seed + 5, pieces: 1 });
  for (const yy of [-hh + 3.5, hh - 3]) brush(g, [[-hw + 2, yy], [hw - 2, yy + 0.4]], 1.3, seed + 7 + yy, [0.1, 0.1]);
  g.restore();
}
/** car keys hanging from a ring at x, y: a plain remote fob (buttons only, no marks) and one key; sw = swing (rad) */
function carKeys(g, x, y, sw, seed) {
  key(g, x + 2, y + 3, Math.PI / 2 - 0.42 + sw, 17, seed + 10, STEEL, 1.05);
  g.save(); g.translate(x, y + 4); g.rotate(sw);
  brush(g, [[0, -1], [0.4, 6.5]], 2.3, seed + 3, [0.1, 0.1]);
  const F = shp([[-6.8, 6], [6.6, 5.6], [7.3, 26.5], [-7, 27]], seed + 4, 0.3);
  fill(g, F, "#2c2c33"); ink(g, F, { w: 2.3, seed: seed + 5, pieces: 1, k: 0.4 });
  for (const [by, k] of [[12, 0], [18.5, 1]]) dab(g, 0, by, 2.6, 1.9, "#9aa0ad", seed + 6 + k);
  g.restore();
  ring(g, x, y, 6.5, seed);
}
/** flying disc seen at an angle: plain top, one rim ring, flat shadow. centre x, y, half sizes rx, ry, rotation */
function frisbee(g, x, y, rx, ry, rot, seed) {
  const D = blob(x, y, rx, ry, { wob: 0.04, seed, rot, nTop: 2.1, nBot: 2.0, n: 64 });
  fill(g, D, FRISBEE); shade(g, D, { color: FRISBEE, s: 3.5 });
  ink(g, D, { w: LW * 0.6, seed: seed + 1, pieces: 1, k: 0.5 });
  ink(g, blob(x - 0.8, y - 0.8, rx * 0.7, ry * 0.68, { wob: 0.05, seed: seed + 2, rot, n: 48 }), { w: 1.7, seed: seed + 3, pieces: 1, k: 0.35, color: mix(FRISBEE, INK, 0.55) });
}

// ----- Gen X
const X_TEA = { color: MUG_X, drink: TEA, hs: -1, tag: true };
/** the screen-right arm: forearm across the chest, the phone up in the hand, its screen toward her face */
function xPhoneArm(g, s) {
  limb(g, [[192, 246], [211, 282], [205, 298], [183, 301]], [26, 23, 21, 20], { color: COL.x.top, wash: true, seed: s + 13 });
  phoneBack(g, 163, 283, -0.12, s + 40);
  hand(g, 179, 295, Math.PI + 0.14, 13, s + 14, { kind: "fist", side: 1 }); // fingers curled round the back of the phone
}
/** walking legs (world): stepping off toward screen-left, the back boot's heel up */
function xStrideLegs(g, s) {
  const bo = { len: 30, h: 15, kind: "boot", color: COL.x.shoe, sole: COL.x.sole };
  shoe(g, 188, -1, { ...bo, seed: s + 2, tip: -0.32 });
  shoe(g, 88, -1, { ...bo, seed: s + 1 });
  pants(g, [[130, 330], [112, 404], [90, 470]], [[168, 323], [172, 404], [178, 460]], [32, 23, 19], [32, 23, 19], { color: COL.x.pants, seed: s + 3, crotchY: 352 });
}
const X_WALK = { pivot: [148, 330], tilt: -0.1 };
Object.assign(GENX.poses, {
  couchPhone: { // seated as "sit": the phone up at the chest, eyes on it, a mug of tea in the other hand on the knee
    pose: X_SIT, seatY: 404, down: 1, propPose: { sip: "couchSip" },
    anchors: { screen: [162, 284], mug: [86, 292] },
    legs(g, s) { xLegsCrossed(g, s); },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      limb(g, [[101, 246], [88, 288], [100, 314]], [26, 22, 19], { color: A, wash: true, seed: s + 11 });
      mug(g, 86, 304, -0.04, s + 30, X_TEA);
      hand(g, 100, 314, Math.PI - 0.15, 13, s + 12, { kind: "grip", side: -1 });
      xPhoneArm(g, s);
    },
  },
  couchSip: { // as couchPhone, the mug raised to her lips, still looking at the phone
    pose: X_SIT, seatY: 404, down: 1,
    anchors: { screen: [162, 284], mug: [134, 202] },
    legs(g, s) { xLegsCrossed(g, s); },
    top(g, s) { this.torso(g, s); xPhoneArm(g, s); },
    after(g, s) {
      arm(g, [[103, 250], [92, 296], [116, 236]], [26, 22, 19], COL.x.top, s + 11, { kind: "none" });
      mug(g, 128, 212, 0.55, s + 30, { ...X_TEA, steam: false });
      hand(g, 117, 236, -1.05, 13, s + 12, { kind: "grip", side: 1 });
    },
  },
  standKeys: { // up and leaving: stepping off toward screen-left, phone still at the chest, car keys dangling up high
    pose: X_WALK, down: 0.4,
    anchors: { screen: [162, 284], keys: [58, 200] },
    legs(g, s) { xStrideLegs(g, s); },
    top(g, s) { this.torso(g, s, 2); xPhoneArm(g, s); },
    after(g, s) {
      arm(g, [[103, 250], [88, 266], [68, 216]], [26, 22, 19], COL.x.top, s + 11, { kind: "none" });
      carKeys(g, 58, 200, 0.1, s + 60);
      hand(g, 68, 216, -1.95, 13, s + 12, { kind: "fist", side: 1 });
      ticks(g, 58, 214, 30, Math.PI + 0.1, s + 80, 2, 2.2);
    },
  },
});

// ----- Millennial
const M_MUG = { color: MUG_M, drink: COFFEE };
/** beckon: one arm up waving big at the house, a frisbee hanging from the other hand. k = 0 / 1: the hand tilted out / in */
function millBeckon(k) {
  const [hx, hy, ang] = k ? [232, 160, -Math.PI / 2 - 0.26] : [250, 166, -Math.PI / 2 + 0.4];
  const cx = hx + Math.cos(ang) * 10, cy = hy + Math.sin(ang) * 10; // palm centre
  return {
    chin: 0.04,
    anchors: { hand: [cx, cy], frisbee: [94, 370] },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s, 4);
      limb(g, [[106, 254], [97, 302], [104, 344]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
      frisbee(g, 94, 370, 21, 16, 0.22, s + 40);
      hand(g, 104, 347, Math.PI / 2 + 0.12, 13, s + 13, { kind: "grip", side: 1 });
      limb(g, [[190, 256], [236, 228], [hx, hy]], [26, 24, 21], { color: A, wash: true, seed: s + 14 });
      bigHand(g, hx, hy + 2, ang, 17, s + 44, { side: -1 }); // open palm to the house, fingers spread
    },
    after(g, s) { ticks(g, cx, cy - 2, 30, ang - 1.15, s + 80, 2, 2.2); ticks(g, cx, cy - 2, 30, ang + 1.15, s + 84, 2, 2.2); },
  };
}
Object.assign(MILL.poses, {
  beckon: millBeckon(0),
  beckonB: millBeckon(1),
  phoneDown: { // the phone in both hands at the chest, looking down at it
    down: 1,
    anchors: { screen: [152, 290] },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s);
      limb(g, [[106, 254], [100, 304], [130, 310]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
      limb(g, [[194, 252], [206, 302], [176, 312]], [26, 23, 21], { color: A, wash: true, seed: s + 14 });
      phoneBack(g, 152, 290, 0.04, s + 40, { color: PHONE_M, w: 23, h: 37 });
      hand(g, 134, 303, -0.12, 12.5, s + 41, { kind: "fist", side: -1 }); // fingers curled round the back of the phone
      hand(g, 171, 305, Math.PI + 0.12, 12.5, s + 42, { kind: "fist", side: 1 });
    },
  },
  porchShrug: { // nothing to do: shoulders up, one palm up, the coffee mug held out in the other hand
    H: { rot: 0.15 },
    anchors: { mug: [252, 266], palm: [52, 284] },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s, 8);
      arm(g, [[110, 256], [90, 300], [62, 290]], [26, 23, 20], A, s + 12, { kind: "open", side: 1, ang: Math.PI + 0.3, s: 13.5 });
      limb(g, [[190, 254], [212, 298], [236, 292]], [26, 23, 21], { color: A, wash: true, seed: s + 14 });
      mug(g, 252, 280, 0.06, s + 40, { ...M_MUG, hs: -1 });
      hand(g, 236, 292, -0.4, 13, s + 15, { kind: "grip", side: -1 });
    },
  },
});

// ----- Gen Alpha
const ALPHA_SIT = { pivot: [150, 478], tilt: -0.02, shift: [0, 40] };
/** cross-legged on the window seat (world, seat top y 498): thighs out to the knees, the shins crossed in front, sneakers
 *  tucked under the opposite knees */
function alphaCrossLegs(g, s) {
  const P = COL.alpha.pants, so = COL.alpha.sock, sh = { len: 24, h: 12, kind: "sneaker", color: COL.alpha.shoe, sole: COL.alpha.sole, y: 498 };
  garment(g, [[112, 460], [188, 460], [206, 468], [214, 480], [208, 492], [150, 495], [92, 492], [86, 480], [94, 468]], P, s + 1, { w: LW * 0.9 });
  // shins crossed in front (the screen-left one behind), the feet tucked in just inside the knees
  limb(g, [[86, 488], [140, 488], [186, 490]], [15, 13, 12], { color: SKIN, seed: s + 6, cuff: false });
  limb(g, [[214, 489], [160, 490], [114, 492]], [15, 13, 12], { color: SKIN, seed: s + 9, cuff: false });
  limb(g, [[180, 490], [190, 490]], [12, 12], { color: so, seed: s + 7 });
  limb(g, [[120, 492], [110, 492]], [12, 12], { color: so, seed: s + 10 });
  shoe(g, 192, 1, { ...sh, seed: s + 8 });
  shoe(g, 108, -1, { ...sh, seed: s + 11 });
  for (const [kx, k] of [[80, 0], [220, 1]]) { // bare knees out at the sides
    const K = blob(kx, 484, 12.5, 11, { wob: 0.08, seed: s + 2 + k, nTop: 2.1, nBot: 2.3, rot: (k ? 1 : -1) * 0.25 });
    fill(g, K, SKIN); shade(g, K, { color: SKIN, s: 3 }); ink(g, K, { w: LW * 0.68, seed: s + 4 + k, pieces: 1 });
  }
}
const A_BAG = [40, 474]; // world: the chips bag standing on the seat beside him (sillTablet)
/** waveChips: the screen-right hand waves down at dad (open palm at shoulder height), the other holds the chips bag;
 *  the tablet is left on the lap. k = 0 / 1: palm up / flapped down */
function alphaWave(k) {
  const [hx, hy, ang] = k ? [228, 368, -0.62] : [226, 356, -Math.PI / 2 + 0.5];
  const cx = hx + Math.cos(ang) * 8, cy = hy + Math.sin(ang) * 8; // palm centre
  return {
    pose: ALPHA_SIT, seatY: 498, down: 0.5,
    anchors: { hand: [cx, cy], chips: [100, 396], tablet: [150, 438] },
    legs(g, s) { alphaCrossLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 2);
      tabletBack(g, 150, 438, 0.03, s + 40, { w: 84, h: 26 });
      limb(g, [[184, 362], [214, 386], [hx, hy]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      bigHand(g, hx, hy + 1, ang, 13.5, s + 44, { side: -1 }); // open palm, fingers spread
      limb(g, [[117, 366], [96, 398], [114, 404]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      chipsBag(g, 100, 396, -0.12, s + 50, { w: 30, h: 42 });
      hand(g, 116, 402, Math.PI + 0.25, 12, s + 19, { kind: "fist", side: 1 }); // fingers round the side of the bag
    },
    after(g, s) { ticks(g, cx, cy - 2, 25, ang - 1.2, s + 80, 2, 2.1); ticks(g, cx, cy - 2, 25, ang + 1.2, s + 84, 2, 2.1); },
  };
}
Object.assign(ALPHA.poses, {
  sillTablet: { // cross-legged on the window seat, the tablet in both hands on the lap, eyes on it, chips beside him
    pose: ALPHA_SIT, seatY: 498, down: 1, glow: 0.6,
    anchors: { tablet: [150, 422], chips: fromWorld(ALPHA_SIT, A_BAG) },
    legs(g, s) { chipsBag(g, A_BAG[0], A_BAG[1], 0.06, s + 50, { w: 32, h: 46 }); alphaCrossLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s);
      limb(g, [[117, 366], [96, 396], [101, 422]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      limb(g, [[184, 364], [204, 394], [199, 422]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      tabletBack(g, 150, 422, 0, s + 40, { w: 88, h: 46 });
      hand(g, 106, 425, -0.1, 12, s + 19, { kind: "fist", side: -1 }); // fingers curled round the back edges
      hand(g, 194, 425, Math.PI + 0.1, 12, s + 20, { kind: "fist", side: 1 });
    },
  },
  waveChips: alphaWave(0),
  waveChipsB: alphaWave(1),
});

// ================================================================ video 04 poses ("What Schools Banned", Alpha at school 2026)
// Alpha only. Seated poses sit on a plain school chair (ALPHA_CHAIR, seatY 466; feet flat on the floor at 500) behind a
// 3D desk / lunch table whose top edge goes on the `desk` / `table` anchor (everything below it is hidden by the 3D top).
//   deskStare / deskStareB   hands flat on the desk, fingers twitching (swap A/B every 3-4 frames), staring off to the
//                            side (default look 0.8 = screen-right; use with shock / terrified)
//   handOverPhone            standing, leaning back, the phone held out to screen-right in both hands (use with goodbye)
//   watchOff                 standing, the screen-right forearm up showing the smartwatch (anchor watch) (use with worried)
//   deskLaptop               seated, leaning in to a laptop (3D prop), hands on the keys (anchor keys)
//   deskLaptopUp             as deskLaptop, the hands sprung up off the keys (the shock beat)
//   filmTeacher              standing, chin up, smart glasses on, a finger on the glasses' arm, other hand in the pocket (smug)
//   lunchSit / lunchSitB     seated stiff at the lunch table, hands in an empty phone grip, thumbs twitching (swap A/B)
//   turnSpeak                as lunchSit, the head turned to the neighbour (default look 1), leaning in (use with terrified)
// Expressions: goodbye (wet eyes, pouting lip; opts.quiver 0..1 = lip wobble phase, animate it), worried (eek teeth, sweat),
//   awkwardSilent (side-eye whites, lips pressed, sweat), terrified (pinpoint stare, "uh" mouth, sweat, shaking marks).
// Options: headphones "head" | "neck" | "off" (school poses default "neck": the cups on the hood collar, any pose),
//   smartGlasses true (any pose: plain dark frames, a camera dot at the screen-left hinge), glassesLight 0..1 (its light).
// Pose fields: look = default head turn (opts.look overrides), phones = default headphones, glasses = default smart
//   glasses, headAnchors = also export face points (glasses = the camera dot, mouth). anchors are in cell px.
const FRAME = "#29242e", LED = "#ff3d2e", STRAP = "#35313b", WATCH = "#1d1b22", WSCREEN = "#243552";
const ALPHA_CHAIR = { pivot: [150, 462], tilt: -0.02, shift: [0, 24] };

/** smart-glasses geometry from the face frame: the two lenses and the camera at the screen-left hinge (head frame) */
function glassesGeom(X) {
  const { H, E } = X, a = H.a;
  const L = E.map((e) => ({ side: e.side, f: e.f, cx: e.x + e.side * (1 - e.f) * 0.8, cy: e.y - 3, rx: a * 0.255 * e.k * mixv(1, 0.84, e.f), ry: a * 0.225 * e.k }));
  const l = L.find((q) => q.side < 0);
  return { L, cam: [l.cx - l.rx * 1.0, l.cy - l.ry * 0.62] };
}
/** plain thick dark frames (clear lenses, no logo), the near temple arm back to the ear (under the cups when the
 *  headphones are on), a tiny camera at the screen-left hinge with its recording light (CUR.led) */
function smartGlasses(g, X, seed) {
  const { H } = X, { L, cam } = glassesGeom(X);
  for (const q of L) { // wayfarer-ish lens: a straight wide top, the outer corner up, the bottom rounding in
    const o = q.side, C = [[-0.98, -0.9], [0, -0.98], [1.0, -0.86], [1.02, -0.2], [0.86, 0.55], [0.45, 0.95], [-0.3, 0.98], [-0.86, 0.66], [-1.0, 0.0]].map(([u, v]) => [q.cx + o * u * q.rx, q.cy + v * q.ry]);
    const P = shp(o > 0 ? C : C.reverse(), seed + o, 0.4);
    ink(g, P, { w: 4.4, seed: seed + 3 + o, pieces: 1, k: 0.3, color: FRAME });
    brush(g, [[q.cx - q.rx * 0.98, q.cy - q.ry * 0.86], [q.cx, q.cy - q.ry * 0.98], [q.cx + q.rx * 0.98, q.cy - q.ry * 0.86]], 7.2, seed + 6 + o, [0.12, 0.12], { color: FRAME }); // heavy top bar
  }
  const [a, b] = L[0].side < 0 ? L : [L[1], L[0]];
  brush(g, [[a.cx + a.rx * 0.85, a.cy - a.ry * 0.55], [(a.cx + a.rx + b.cx - b.rx) / 2, Math.min(a.cy, b.cy) - a.ry * 0.7], [b.cx - b.rx * 0.85, b.cy - b.ry * 0.55]], 4.8, seed + 9, [0.15, 0.15], { color: FRAME });
  const n = X.d0 > 0 ? a : b, ex = H.x + n.side * H.a * (CUR.phones === "neck" || CUR.phones === "off" ? 0.86 : 0.8);
  brush(g, [[n.cx + n.side * n.rx * 0.95, n.cy - n.ry * 0.6], [ex, n.cy - n.ry * 0.5 + 1]], 5, seed + 10, [0.05, 0.3], { color: FRAME }); // the thick temple arm
  dab(g, cam[0], cam[1], 3.5, 3.2, "#121015", seed + 11);
  if (CUR.led > 0.02) {
    g.save(); g.globalAlpha = 0.32 * CUR.led; fill(g, blob(cam[0], cam[1], 6.5, 6.2, { wob: 0.08, seed: seed + 12, n: 36 }), "#ff8d74"); g.restore();
    if (CUR.led > 0.5) for (let i = 0; i < 3; i++) { const an = -Math.PI / 2 - 0.55 - i * 0.55; brush(g, [[cam[0] + Math.cos(an) * 6.5, cam[1] + Math.sin(an) * 6.5], [cam[0] + Math.cos(an) * 10.5, cam[1] + Math.sin(an) * 10.5]], 1.4, seed + 13 + i, [0.2, 0.5], { color: LED }); }
  }
  dab(g, cam[0], cam[1], 1.6, 1.5, mix("#5a2a26", LED, CUR.led), seed + 16);
}
/** a head-frame point -> torso frame, with the turn / chin / gaze / nod of the current call (as drawHead does) */
function headToTorso(C, p) {
  const H = C.H, sg = H.turn >= 0 ? 1 : -1, rot = CUR.chin || CUR.down ? (H.rot || 0) - sg * CUR.chin + sg * CUR.down * 0.06 : H.rot || 0;
  const [x, y] = rotPts([p], rot, H.x, H.y)[0];
  return [x, y + (CUR.headDy || 0)];
}
/** anchors() face points of a video 04 pose at its defaults: glasses = the camera dot, mouth = the mouth centre */
function headAnchors04(C, gen) {
  const keep = CUR;
  try {
    CUR = { ...CUR0, look: Math.max(-1, Math.min(1, C.look || 0)), chin: C.chin || 0, down: clamp01(C.down || 0) };
    CUR.dlid = CUR.down * 0.36;
    const X = faceFrame(C, 13), w = (p) => toWorld(C.pose, headToTorso(C, p)).map((v) => Math.round(v));
    return { glasses: w(glassesGeom(X).cam), mouth: w([X.mx, X.my + 3]) };
  } finally { CUR = keep; }
}

// ---- faces
Object.assign(EXPR, {
  goodbye: { eyes: "wet", brow: [[6, 6.5], [7, 6]], arch: 1, mouth: "pout", welling: true },          // farewell to the phone: wet eyes, the lip pushed out and wobbling
  worried: { eyes: "worry", brow: [[8, 5.5], [9, 5]], arch: 1.4, mouth: "grimace", sweat: 1 },        // "eek": inner brows up, teeth clenched, a sweat drop
  awkwardSilent: { eyes: "side", brow: [[5, 1.6], [6, 1.1]], arch: 1.6, mouth: "pressed", sweat: 1 }, // the lunch silence: side-eye, lips pressed shut
  terrified: { eyes: "wide", brow: [[12, 7], [13, 6.5]], arch: 1.2, mouth: "uh", sweat: 2, tremble: true }, // about to speak out loud
});
EXPRS_ALL.push("goodbye", "worried", "awkwardSilent", "terrified");
EXPRS.alpha.push("goodbye", "worried", "awkwardSilent", "terrified");

/** video 04 eye kinds: worry (small dot eyes, lids sagging outward), wide (terrified: big whites, pinpoint pupils, shaky
 *  lower lids), side (awkward: whites with the pupils cut to one side: opts.look, else the way the head turns) */
function eyes04(g, X, e, s, kind, rx, ry, px) {
  const a = X.H.a, look = CUR.look || 0;
  if (kind === "worry") {
    dab(g, px, e.y + 0.5, rx * 0.92, ry * 0.92, INK, s, e.side * 0.1);
    return { box: [e.x, e.y + 0.5, rx * 0.92, ry * 0.92], amt0: 0.18, lid: { w: 2.6, tilt: 2.4 } };
  }
  const wide = kind === "wide", wx = a * (wide ? 0.19 : 0.15) * e.k, wy = a * (wide ? 0.225 : 0.175) * e.k, cy = e.y - (wide ? 3.5 : 2);
  const P = blob(e.x, cy, wx, wy, { seed: s, wob: 0.05, nTop: 2.1, nBot: 1.9, rot: e.side * 0.08 });
  fill(g, P, PAPER); ink(g, P, { w: LW * (wide ? 0.55 : 0.5), seed: s + 1, pieces: 1, k: 0.5 });
  if (wide) {
    dab(g, e.x + X.dd * 1.2 + look * 0.06 * a, cy + 1.2, 1.9, 2.1, INK, s + 2);
    lidUnder(g, e, e.x, cy, wx, wy, 0.12, s + 3, { w: 1.6, pad: 2.6 });
    return { box: [e.x, cy, wx, wy], amt0: 0.03, lid: { w: 2.4, tilt: 2.6, pad: 2.6 } };
  }
  const gd = look ? Math.sign(look) : X.d0;
  dab(g, e.x + gd * wx * 0.5, cy + 0.8, 2.8, 3.1, INK, s + 2);
  return { box: [e.x, cy, wx, wy], amt0: 0.22, lid: { w: 2.6, tilt: -0.5, pad: 2.6 } };
}
/** video 04 mouths: pout (goodbye, opts.quiver wobbles the lip), grimace (clenched teeth), pressed (lips shut tight), uh */
function mouth04(g, X, seed, kind) {
  const { F, H, mx, my, d0: d } = X, k = F.mouthW * H.a, q = (CUR.quiver || 0) * Math.PI * 2;
  if (kind === "pout") { // shut and turned down, the lower lip pushed out under it, wobbling; the chin crumples
    const U = [], B = [];
    for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; U.push([mx + u * k * 0.55, my + 3.5 - 5 * (1 - u * u) + 1.1 * Math.sin(u * 7 + q)]); }
    for (let i = 0; i <= 8; i++) { const u = 1 - i / 4; B.push([mx + u * k * 0.4, my + 2.5 + 7.5 * (1 - u * u) + 1.3 * Math.sin(u * 9 + q * 1.3 + 1)]); }
    const lip = wobble(smooth([...U.slice(1, 8), ...B.slice(1, 8)], true, 1), 0.25, seed + 1, true);
    fill(g, lip, mix(SKIN, TONGUE, 0.4));
    brush(g, B, 2.2, seed + 2, [0.3, 0.3]);
    brush(g, U, 3.2, seed, [0.2, 0.2]);
    brush(g, [[mx - k * 0.2, my + 15.5], [mx, my + 14.2], [mx + k * 0.2, my + 15.8]], 1.6, seed + 5, [0.4, 0.4]); // the chin crumpling
    return;
  }
  if (kind === "grimace") { // stretched lips over clenched teeth, the corners pulled down a little
    const w = k * 0.56, h = k * 0.22;
    const P = shp([[mx - w, my + 2], [mx - w * 0.45, my - 1.2], [mx + w * 0.45, my - 1], [mx + w, my + 2.4], [mx + w * 0.86, my + h * 2 + 1.6], [mx, my + h * 2 + 2.4], [mx - w * 0.86, my + h * 2 + 1.2]], seed, 0.3);
    fill(g, P, PAPER);
    g.save(); trace(g, P); g.clip();
    brush(g, [[mx - w, my + h + 1.2], [mx, my + h + 1.6], [mx + w, my + h + 1.4]], 1.5, seed + 1, [0.05, 0.05]);
    for (const [u, i] of [[-0.52, 0], [-0.17, 1], [0.18, 2], [0.53, 3]]) brush(g, [[mx + u * w, my - 1], [mx + u * w + 0.4, my + h * 2 + 3]], 1.15, seed + 2 + i, [0.1, 0.1]);
    g.restore();
    ink(g, P, { w: LW * 0.5, seed: seed + 6, pieces: 1, k: 0.55, heavy: 1.4 });
    for (const side of [-1, 1]) brush(g, [[mx + side * (w + 2), my - 1.5], [mx + side * (w + 3.5), my + 4]], 1.6, seed + 8 + side, [0.4, 0.4]);
    return;
  }
  if (kind === "pressed") { // lips pressed in: one tight wavy line, the corners dug in, a chin line
    const P = [];
    for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; P.push([mx + u * k * 0.4, my + 2 + 0.9 * Math.sin(u * 5.5 + 0.8) - 0.5 * u * d]); }
    brush(g, P, 3.1, seed, [0.2, 0.2]);
    for (const side of [-1, 1]) brush(g, [[mx + side * k * 0.47, my - 1], [mx + side * k * 0.52, my + 4.5]], 1.7, seed + 2 + side, [0.4, 0.4]);
    brush(g, [[mx - k * 0.16, my + 7.5], [mx + k * 0.16, my + 7.8]], 1.6, seed + 5, [0.4, 0.4]);
    return;
  }
  // uh: small, open, the top edge arched up and wobbly, the corners pulled down (scared, about to say something)
  const P = shp([[mx - k * 0.4, my + 6], [mx - k * 0.24, my + 1.8], [mx - k * 0.04, my + 0.6], [mx + k * 0.16, my + 1.2], [mx + k * 0.38, my + 5.6], [mx + k * 0.26, my + k * 0.42], [mx, my + k * 0.4], [mx - k * 0.26, my + k * 0.43]], seed, 0.35);
  openMouth(g, X, seed, P, { teethY: my + k * 0.14, tongue: [0.02, 0.5, 0.24, 0.1] });
}
/** video 04 face extras: sweat drops on the temple the face is turned away from (the free skin), a tear welling on the
 *  near eye, shaking marks beside the head */
function extras04(g, X, seed) {
  const { ex, E, F, H } = X;
  if (ex.sweat) for (let i = 0; i < ex.sweat; i++) {
    const sd = -X.d, x = H.x + sd * H.a * (0.74 - i * 0.04) + X.t * H.a * 0.12, y = H.y - H.b * (0.32 - i * 0.3);
    drop(g, x, y, 3.4 - i * 0.6, -Math.PI / 2 + sd * 0.3, seed + 60 + i);
  }
  if (ex.welling) {
    const e = E.find((q) => q.side === -X.d0) || E[0], rx = F.eye[0] * e.k, ry = F.eye[1] * e.k;
    drop(g, e.x + e.side * rx * 0.7, e.y + ry * 1.75, 2.7, -Math.PI / 2 - e.side * 0.35, seed + 64);
  }
  if (ex.tremble) for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
    const x = H.x + side * (H.a + 25 + i * 6), y = H.y - 6 + i * 13;
    brush(g, [[x, y - 5], [x + side * 1.5, y + 5]], 2.3, seed + 70 + i + side * 3, [0.3, 0.3]);
  }
}

// ---- body bits
/** the big headphones hanging round the neck: the band behind the neck, the cups lying on the hood collar (torso frame) */
ALPHA.neckPhones = function (g, s, sh = 0) {
  CUR.neckDone = true;
  const Y = COL.alpha.prop2, up = sh * 0.8;
  const band = sides([[127, 353 - up], [124, 341 - up], [137, 330 - up], [163, 329 - up], [176, 340 - up], [173, 352 - up]], [8, 8, 8, 8, 8, 8]);
  const BP = [...band.A, ...band.B.slice().reverse()];
  fill(g, BP, Y); shade(g, BP, { color: Y, s: 2.5 });
  brush(g, band.A, 2.8, s + 1, [0.1, 0.1]); brush(g, band.B, 2.4, s + 2, [0.1, 0.1]);
  for (const side of [-1, 1]) {
    const cx = 150 + side * 21, cy = 360 - up - (side > 0 ? 1 : 0);
    brush(g, [[cx + side * 2, cy - 12], [cx + side * 4, cy - 17]], 4, s + 3 + side, [0.1, 0.1]); // yoke
    const P = blob(cx, cy, 11.5, 13.5, { seed: s + 5 + side, wob: 0.04, nTop: 2.3, nBot: 2.2, rot: side * 0.55 });
    fill(g, P, Y); shade(g, P, { color: Y, s: 3.5 });
    ink(g, P, { w: LW * 0.68, seed: s + 7 + side, pieces: 1 });
    brush(g, [[cx - side * 3, cy - 10], [cx - side * 7.5, cy - 1], [cx - side * 5, cy + 9]], 2.2, s + 9 + side, [0.3, 0.3]); // cushion rim
  }
};
/** sneaker seen from the front (toe to the viewer), sole on y */
function shoeFront(g, x, y, w, h, seed) {
  const C = COL.alpha.shoe;
  const P = shp([[x - w * 0.5, y - 0.5], [x - w * 0.53, y - h * 0.45], [x - w * 0.36, y - h * 0.9], [x, y - h], [x + w * 0.36, y - h * 0.9], [x + w * 0.53, y - h * 0.45], [x + w * 0.5, y - 0.5], [x, y + 0.6]], seed, 0.4);
  fill(g, P, C); shade(g, P, { color: C, s: 2.5 });
  g.save(); trace(g, P); g.clip();
  fill(g, shp([[x - w, y - 3.8], [x + w, y - 3.6], [x + w, y + 2], [x - w, y + 2]], seed + 2, 0.3, true), COL.alpha.sole);
  g.restore();
  ink(g, P, { w: LW * 0.7, seed: seed + 3, pieces: 1 });
  brush(g, [[x - w * 0.47, y - 3.8], [x + w * 0.47, y - 3.6]], 1.7, seed + 4, [0.1, 0.1]);
  for (let i = 0; i < 2; i++) brush(g, [[x - 3.2, y - h * (0.86 - i * 0.2)], [x + 3.2, y - h * (0.83 - i * 0.2)]], 1.5, seed + 5 + i, [0.3, 0.3]);
}
/** seated on a school chair (world): the shorts over the thighs coming at the viewer, bare knees, shins down, socks,
 *  sneakers flat on the floor at 500; the seat contact at y 466 (seatY) */
function alphaChairLegs(g, s) {
  for (const [x, k] of [[127, 0], [173, 1]]) {
    limb(g, [[x, 474], [x + (k ? 1 : -1), 488]], [15.5, 13], { color: SKIN, seed: s + 1 + k, cuff: false });
    limb(g, [[x + (k ? 1 : -1), 485], [x + (k ? 1 : -1), 491]], [13.5, 13.5], { color: COL.alpha.sock, seed: s + 3 + k });
    shoeFront(g, x + (k ? 1.5 : -1.5), 500, 25, 13, s + 5 + k);
  }
  for (const [kx, k] of [[125, 0], [175, 1]]) {
    const K = blob(kx, 474, 13.5, 9.5, { wob: 0.08, seed: s + 7 + k, nTop: 2.1, nBot: 2.4, rot: (k ? 1 : -1) * 0.1 });
    fill(g, K, SKIN); shade(g, K, { color: SKIN, s: 3 }); ink(g, K, { w: LW * 0.66, seed: s + 9 + k, pieces: 1 });
  }
  garment(g, [[108, 447], [192, 447], [204, 456], [206, 468], [188, 471], [160, 467], [150, 470], [140, 467], [112, 471], [94, 468], [96, 456]], COL.alpha.pants, s + 11, { w: LW * 0.9 });
  brush(g, [[150, 457], [150.5, 468]], 1.9, s + 12, [0.3, 0.3]);
}
/** standing still (world): both soles flat, feet a little apart (no bounce) */
function alphaFlatLegs(g, s) {
  limb(g, [[138, 442], [135, 465], [131, 482]], [13, 11.5, 10.5], { color: SKIN, seed: s + 1, cuff: false });
  limb(g, [[163, 442], [167, 463], [170, 482]], [13, 11.5, 10.5], { color: SKIN, seed: s + 2, cuff: false });
  limb(g, [[131, 477], [130, 490]], [12, 12], { color: COL.alpha.sock, seed: s + 3 });
  limb(g, [[170, 477], [171, 490]], [12, 12], { color: COL.alpha.sock, seed: s + 4 });
  shoe(g, 129, -1, { len: 31, h: 15, kind: "sneaker", color: COL.alpha.shoe, sole: COL.alpha.sole, seed: s + 5 });
  shoe(g, 173, 1, { len: 31, h: 15, kind: "sneaker", color: COL.alpha.shoe, sole: COL.alpha.sole, seed: s + 6 });
  pants(g, [[137, 424], [135, 452]], [[165, 424], [168, 452]], [30, 26], [30, 27], { color: COL.alpha.pants, seed: s + 9, crotchY: 440 });
}
/** a hand lying flat on a desk / keyboard seen from the front and a little above: the back of the hand as a wide flat
 *  mitten, four short finger tabs along its front edge (toward the viewer = down the picture), the thumb lying inward.
 *  x, y = middle of the back of the hand; side +1 = thumb to screen-right (the screen-left hand); lift[i] 0..1 lifts
 *  finger i (index..little) up off the desk (the tab rises, shortens and shows a crease). one union outline (as bigHand).
 *  returns the fingertips */
function flatHand(g, x, y, side, s, seed, o = {}) {
  const { lift = [0, 0, 0, 0], tilt = 0, color = SKIN } = o, R = (P) => (tilt ? rotPts(P, tilt * side, x, y) : P);
  const parts = [R(blob(x, y, 1.02 * s, 0.5 * s, { nTop: 2.2, nBot: 2.7, wob: 0.04, seed, n: 60 }))], tips = [];
  for (let i = 0; i < 4; i++) {
    const l = lift[i], fx = x + side * s * (0.6 - i * 0.39), len = s * (0.62 - 0.08 * i - 0.24 * l), wd = s * (0.3 - 0.02 * i);
    const top = y + s * (0.22 - 0.42 * l), a = Math.PI / 2 - side * (0.14 - 0.09 * i);
    const cx = fx + Math.cos(a) * len / 2, cy = top + Math.sin(a) * len / 2;
    parts.push(R(blob(cx, cy, len / 2 + wd * 0.3, wd / 2, { nTop: 2.3, nBot: 2.3, rot: a, wob: 0.06, seed: seed + 1 + i, n: 40 })));
    tips.push(R([[fx + Math.cos(a) * (len + wd * 0.3), top + Math.sin(a) * (len + wd * 0.3)]])[0]);
  }
  const ta = side > 0 ? 0.42 : Math.PI - 0.42, tx = x + side * s * 0.86, ty = y + s * 0.02;
  parts.push(R(blob(tx + Math.cos(ta) * s * 0.3, ty + Math.sin(ta) * s * 0.3, s * 0.42, s * 0.16, { nTop: 2.3, nBot: 2.3, rot: ta, wob: 0.06, seed: seed + 6, n: 40 })));
  parts.forEach((P, i) => ink(g, P, { w: LW * 0.95, seed: seed + 10 + i, pieces: 1, k: 0.5 }));
  for (const P of parts) fill(g, P, color);
  for (let i = 0; i < 3; i++) { // knuckle ticks between the fingers on the back of the hand
    const kx = x + side * s * (0.41 - i * 0.39);
    brush(g, R([[kx, y + s * 0.05], [kx + side * 0.6, y + s * 0.3]]), 1.3, seed + 20 + i, [0.3, 0.4]);
  }
  lift.forEach((l, i) => { // a lifted finger: a crease across the bent knuckle
    if (l <= 0.3) return;
    const fx = x + side * s * (0.6 - i * 0.39), cy = y + s * (0.22 - 0.42 * l) + s * 0.16;
    brush(g, R([[fx - s * 0.12, cy], [fx + s * 0.12, cy + 0.6]]), 1.3, seed + 24 + i, [0.3, 0.3]);
  });
  return tips;
}
/** 2-3 short twitch marks flicking out from (x, y) around direction ang */
function twitchMarks(g, x, y, ang, seed, n = 2, r0 = 5, len = 5.5) {
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * 0.6;
    brush(g, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * (r0 + len), y + Math.sin(a) * (r0 + len)]], 1.7, seed + i, [0.15, 0.5]);
  }
}
/** an empty phone grip: a loose fist round nothing, the thumb up over where the screen would be. x, y = fist; side -1 =
 *  the screen-left hand (thumb leans to screen-right); bend 0 = thumb up .. 1 = thumb bent down tapping. returns the thumb tip */
function emptyGrip(g, x, y, side, bend, seed) {
  const a = -Math.PI / 2 - side * (0.95 + 0.6 * bend), L = 11.5 - 2.5 * bend, bx = x - side * 3, by = y - 8;
  const T = blob(bx + (Math.cos(a) * L) / 2, by + (Math.sin(a) * L) / 2, L / 2 + 2.6, 3.4, { nTop: 2.3, nBot: 2.3, rot: a, wob: 0.06, seed: seed + 1, n: 40 });
  fill(g, T, SKIN); ink(g, T, { w: LW * 0.55, seed: seed + 2, pieces: 1, k: 0.5 });
  hand(g, x, y, side < 0 ? -0.35 : Math.PI + 0.35, 12, seed + 3, { kind: "fist", side: side < 0 ? -1 : 1 });
  return [bx + Math.cos(a) * (L + 2), by + Math.sin(a) * (L + 2)];
}
/** a plain smartwatch on the wrist: dark strap across the wrist, the face (lit screen with an activity ring and a dash,
 *  no logo) toward the viewer, a crown on one side. ang = forearm direction (elbow -> hand) */
function smartWatch(g, x, y, ang, seed, k = 1.25) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(k, k);
  const band = shp([[-5.5, -11], [5.5, -11], [5.5, 11], [-5.5, 11]], seed, 0.3, true);
  fill(g, band, STRAP); ink(g, band, { w: 2.2, seed: seed + 1, pieces: 1, k: 0.4 });
  const face = shp([[-9.5, -6.5], [-8, -8], [8, -8.2], [9.5, -6.5], [9.6, 6.5], [8, 8], [-8, 8.2], [-9.6, 6.6]], seed + 2, 0.25);
  fill(g, face, WATCH); ink(g, face, { w: 2.4, seed: seed + 3, pieces: 1, k: 0.4 });
  const scr = shp([[-6.8, -5.6], [6.8, -5.8], [7, 5.6], [-6.9, 5.8]], seed + 4, 0.2);
  fill(g, scr, WSCREEN);
  const R = []; for (let i = 0; i <= 10; i++) { const t = -2.2 + i * 0.42; R.push([-0.5 + Math.cos(t) * 3.4, -0.2 + Math.sin(t) * 3.4]); }
  brush(g, R, 1.5, seed + 5, [0.1, 0.2], { color: "#86f0b4" });
  brush(g, [[-3.5, 3.6], [3.2, 3.5]], 1.2, seed + 6, [0.2, 0.2], { color: "#b8f1ff" });
  dab(g, 0, -10.3, 1.8, 1.4, "#55505c", seed + 7);
  g.restore();
}
/** Alpha's own phone from behind (teal case, camera bump, a star sticker of his, the lit screen edge along the top) */
function alphaPhone(g, x, y, rot, seed) {
  phoneBack(g, x, y, rot, seed, { color: COL.alpha.prop, w: 23, h: 39 });
  g.save(); g.translate(x, y); g.rotate(rot);
  const St = []; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 6; St.push([1.5 + Math.cos(t) * r, 5 + Math.sin(t) * r]); }
  const S = shp(St, seed + 20, 0.2, true);
  fill(g, S, COL.alpha.prop2); ink(g, S, { w: 1.3, seed: seed + 21, pieces: 1, k: 0.3 });
  g.restore();
}

// ---- poses
/** desk hands: flat on the desk (desk line y 412 torso frame), lift = per-hand finger lifts, ticks at the lifted fingertips */
function alphaDeskStare(k) {
  const lifts = k ? [[0.9, 0, 0, 0.75], [0, 0.9, 0, 0]] : [[0, 0.9, 0, 0], [0.85, 0, 0, 0.7]];
  return {
    pose: ALPHA_CHAIR, seatY: 466, look: 0.8, phones: "neck", headAnchors: true,
    anchors: { desk: [150, 416], handL: [108, 400], handR: [193, 399] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 4); this.neckPhones(g, s + 60, 4);
      limb(g, [[117, 362], [94, 388], [101, 394]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      limb(g, [[184, 360], [208, 386], [200, 393]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      [[113, 400, 1, 0], [188, 399, -1, 1]].forEach(([x, y, side, i]) => { // side = the way the thumb points
        const tips = flatHand(g, x, y, side, 15, s + 30 + i * 10, { lift: lifts[i], tilt: 0.12 });
        tips.forEach((t, j) => { if (lifts[i][j] > 0.3) twitchMarks(g, t[0], t[1] - 9, -Math.PI / 2 - side * 0.35, s + 50 + i * 5 + j, 2, 7, 6); });
      });
    },
  };
}
/** lunch hands: an empty phone grip at the table (table line y 412 torso frame); bend = thumbs [left, right] */
function alphaLunch(bend, o = {}) {
  return {
    pose: ALPHA_CHAIR, seatY: 466, phones: "neck", headAnchors: true, ...o,
    anchors: { table: [150, 416], handL: [133, 404], handR: [167, 404] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top, sh = o.sh ?? 6;
      this.torso(g, s, sh); this.neckPhones(g, s + 60, sh);
      limb(g, [[117, 364 - sh], [106, 392], [124, 402]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      limb(g, [[184, 362 - sh], [195, 390], [176, 401]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      const tl = emptyGrip(g, 132, 403, -1, bend[0], s + 30), tr = emptyGrip(g, 168, 403, 1, bend[1], s + 40);
      if (!o.still) { twitchMarks(g, tl[0], tl[1], -Math.PI / 2 - 0.5, s + 50); twitchMarks(g, tr[0], tr[1], -Math.PI / 2 + 0.5, s + 55); }
    },
  };
}
/** laptop: leaning in, the hands on the keys (up = sprung up off them) */
function alphaLaptop(up) {
  return {
    pose: ALPHA_CHAIR, seatY: 466, H: { y: up ? 287 : 294 }, down: up ? 0.15 : 0.55, phones: "neck", headAnchors: true,
    anchors: up ? { keys: [150, 412], desk: [150, 416], handL: [96, 366], handR: [206, 364] } : { keys: [150, 412], desk: [150, 416], handL: [122, 404], handR: [178, 403] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, up ? 7 : 3); this.neckPhones(g, s + 60, up ? 7 : 3);
      if (up) {
        limb(g, [[117, 360], [92, 396], [99, 374]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
        limb(g, [[184, 358], [210, 394], [203, 372]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
        bigHand(g, 99, 375, -Math.PI / 2 - 0.4, 13.5, s + 30, { side: 1 });
        bigHand(g, 203, 373, -Math.PI / 2 + 0.4, 13.5, s + 40, { side: -1 });
        speed(g, 95, 378, -Math.PI / 2 - 0.3, s + 50, 3, 9); speed(g, 207, 376, -Math.PI / 2 + 0.3, s + 55, 3, 9);
      } else { // typing: fingers half curled on the keys
        limb(g, [[117, 364], [100, 391], [116, 397]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
        limb(g, [[184, 362], [201, 389], [185, 396]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
        flatHand(g, 127, 400, 1, 13.5, s + 30, { lift: [0.55, 0.3, 0.6, 0.4], tilt: 0.08 });
        flatHand(g, 174, 399, -1, 13.5, s + 40, { lift: [0.35, 0.6, 0.25, 0.55], tilt: 0.08 });
      }
    },
  };
}
Object.assign(ALPHA.poses, {
  deskStare: alphaDeskStare(0),
  deskStareB: alphaDeskStare(1),
  handOverPhone: { // leaning back, the phone held out to screen-right in both hands, eyes on it
    pose: { pivot: [150, 440], tilt: -0.13 }, H: { rot: 0.22 }, look: 0.45, down: 0.4, phones: "neck", headAnchors: true, props: ["phone", "none"],
    anchors: { phone: [226, 370], handL: [211, 380], handR: [242, 376] },
    legs(g, s) { alphaFlatLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 2); this.neckPhones(g, s + 60, 2);
      limb(g, [[184, 364], [222, 384], [242, 380]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      limb(g, [[118, 366], [142, 396], [204, 386]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      if (CUR.prop !== "none") alphaPhone(g, 226, 370, 0.1, s + 40); // prop "none": the phone already taken, hands still out
      hand(g, 211, 382, -0.3, 12.5, s + 41, { kind: CUR.prop === "none" ? "grip" : "fist", side: -1 });
      hand(g, 243, 378, Math.PI + 0.3, 12.5, s + 42, { kind: CUR.prop === "none" ? "grip" : "fist", side: 1 });
    },
  },
  watchOff: { // the screen-right forearm held up, the smartwatch on the wrist to the viewer (the teacher's hand takes it)
    pose: { pivot: [150, 440], tilt: -0.05 }, look: 0.35, phones: "neck", headAnchors: true, props: ["watch", "none"],
    anchors: { watch: [226, 345], wrist: [226, 345], hand: [228, 323] },
    legs(g, s) { alphaFlatLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 2); this.neckPhones(g, s + 60, 2);
      limb(g, [[117, 366], [104, 396], [110, 422]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      hand(g, 111, 424, Math.PI / 2 - 0.05, 12, s + 19, { kind: "fist", side: -1 });
      const ang = Math.atan2(352 - 392, 225 - 215);
      limb(g, [[184, 364], [215, 392], [225, 354]], [22, 20, 17], { color: A, wash: true, seed: s + 18 });
      limb(g, [[225, 355], [227.5, 336]], [14, 13.5], { color: SKIN, seed: s + 20, cuff: false, shadeIt: false });
      hand(g, 228, 333, ang - 0.05, 12.5, s + 21, { kind: "fist", side: 1 });
      if (CUR.prop !== "none") smartWatch(g, 226.3, 345, ang, s + 40); // prop "none": the watch taken off, bare wrist
    },
  },
  deskLaptop: alphaLaptop(0),
  deskLaptopUp: alphaLaptop(1),
  filmTeacher: { // chin up, smart glasses on, a finger on the glasses' arm as if recording, the other hand in the pocket
    chin: 0.12, glasses: true, phones: "neck", headAnchors: true,
    anchors: {},
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s); this.neckPhones(g, s + 60);
      limb(g, [[184, 364], [201, 392], [172, 414]], [22, 20, 18], { color: A, wash: true, seed: s + 18, cuff: false });
      brush(g, [[171, 408], [175, 429]], 2.2, s + 12, [0.15, 0.15]); // the pocket edge over the tucked-in hand
    },
    after(g, s) {
      const cam = headToTorso(this, glassesGeom(faceFrame(this, s - 1)).cam), tip = [cam[0] - 6.5, cam[1] + 2.5];
      const ang = -1.32, hs = 12, hx = tip[0] - Math.cos(ang) * 1.62 * hs, hy = tip[1] - Math.sin(ang) * 1.62 * hs;
      limb(g, [[118, 366], [84, 350], [hx - Math.cos(ang) * 3, hy - Math.sin(ang) * 3]], [22, 20, 18], { color: COL.alpha.top, wash: true, seed: s + 17 });
      hand(g, hx, hy, ang, hs, s + 24, { kind: "point", side: -1 });
    },
  },
  lunchSit: alphaLunch([0, 0.15]),
  lunchSitB: alphaLunch([1, 0.85]),
  turnSpeak: alphaLunch([0.1, 0.2], { look: 1, H: { x: 163, rot: 0.17 }, sh: 8, still: true }),
});

// ================================================================ video 05 poses ("How every generation did homework", Alpha 2026)
// Alpha only (sheet: characters/out/sheet05x_alpha.png, node sheet05x.mjs alpha). Seated poses use the video 04 school
// chair (ALPHA_CHAIR, seatY 466) and the same desk line (anchor desk = cell y 440 after the chair shift).
//   penWrite / penWriteB   writing with a plain stick pen (screen-left hand = his right), the other hand flat on the
//                          paper, head tilted toward the pen, eyes down; swap A/B every 3-4 frames = the pen moving.
//                          anchors: pen (nib on the paper), desk, head (head centre, for the match cut with kidBoomer
//                          writeHand). Use with confused / sigh / sad / neutral.
//   penStare               the pen held up in front of his face (screen-left hand), eyes on it; anchor pen (the nib)
//   handsBehindHead        leaning back on the chair, elbows out, both hands behind the head (smug / proud)
//   bedBall / bedBallB     lying on his back on a bed, head on screen-RIGHT, knees up, face turned to the camera; arms up:
//                          A = hands open just after the toss, B = hands closed round the caught ball. No bed and no ball
//                          drawn (the ball is 3D). seatY = the back / mattress contact line (y 500); anchor ball = the
//                          point between the hands (where the ball is caught / leaves)
const PEN5 = "#f1f3f6", PEN5_CAP = "#2f5fb3";
/** a plain stick ballpoint (white barrel, blue cap end + clip, no brand): nib tip at (tx, ty), barrel back along ang */
function stickPen(g, tx, ty, ang, len, seed) {
  const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [tx + u * c - v * s, ty + u * s + v * c], hw = 3.3;
  const cone = shp([at(0, 0), at(6.5, -2.2), at(8.5, -2.6), at(8.5, 2.6), at(6.5, 2.2)], seed + 4, 0.1, true);
  fill(g, cone, "#c9ccd2"); ink(g, cone, { w: 1.4, seed: seed + 5, pieces: 1, k: 0.4 });
  const barrel = shp([at(8, -2.8), at(len - 3, -hw), at(len, -hw * 0.7), at(len + 0.8, 0), at(len, hw * 0.7), at(len - 3, hw), at(8, 2.8)], seed, 0.25, true);
  fill(g, barrel, PEN5); shade(g, barrel, { color: PEN5, s: 1.6 });
  g.save(); trace(g, barrel); g.clip();
  fill(g, shp([at(len - 9, -6), at(len + 4, -6), at(len + 4, 6), at(len - 9, 6)], seed + 2, 0.2, true), PEN5_CAP);
  g.restore();
  ink(g, barrel, { w: LW * 0.42, seed: seed + 1, pieces: 1, k: 0.4 });
  brush(g, [at(len - 2, -hw - 1.3), at(len - 13, -hw - 1.6)], 1.8, seed + 3, [0.1, 0.4], { color: PEN5_CAP }); // clip
  dab(g, ...at(0.6, 0), 1, 1, INK, seed + 6);
}
/** a writing grip seen from the front: the pen under a fist that holds it a third of the way up, the nib poking out
 *  below, the thumb over the barrel. tip = the nib, ang = barrel direction (tip -> cap end), side = thumb side.
 *  returns the wrist (where the forearm ends) */
function penGrip(g, tip, ang, side, s, seed, o = {}) {
  const c = Math.cos(ang), sn = Math.sin(ang), at = (u, v) => [tip[0] + u * c - v * side * sn, tip[1] + u * sn + v * side * c];
  if (!o.noPen) stickPen(g, tip[0], tip[1], ang, o.len ?? 54, seed + 20);
  const wr = at(9 + 0.95 * s, 2.5);
  hand(g, wr[0], wr[1], ang + Math.PI + side * 0.12, s, seed + 3, { kind: "fist", side });
  const T = blob(...at(12, -3.4), 6.6, 3.3, { nTop: 2.3, nBot: 2.3, rot: ang - side * 0.15, wob: 0.06, seed: seed + 4, n: 36 }); // thumb along the barrel
  fill(g, T, SKIN); ink(g, T, { w: LW * 0.46, seed: seed + 5, pieces: 1, k: 0.5 });
  return wr;
}
/** penWrite (k 0 / 1): the writing hand on the desk at screen-left, the other hand flat on the paper */
function alphaPenWrite(k) {
  const tip = k ? [140, 413] : [133, 414], ang = -2.25 + (k ? 0.06 : 0);
  return {
    pose: ALPHA_CHAIR, seatY: 466, H: { x: 145, y: 297, rot: -0.2, turn: -0.12 }, look: -0.15, down: 0.7, phones: "neck", headAnchors: true,
    anchors: { desk: [150, 416], pen: tip, handL: [tip[0] - 14, tip[1] - 14], handR: [186, 403], head: [145, 297] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 3); this.neckPhones(g, s + 60, 3);
      limb(g, [[184, 362], [207, 388], [196, 397]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      flatHand(g, 186, 403, -1, 15, s + 40, { tilt: 0.1 });
      const wr = [tip[0] + Math.cos(ang) * 22 + 2, tip[1] + Math.sin(ang) * 22 + 2];
      limb(g, [[117, 364], [92, 390], [wr[0] - 3, wr[1] + 1]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      penGrip(g, tip, ang, 1, 14, s + 30);
      if (k) { // the pen moving: two little scratch ticks beside the nib
        brush(g, [[tip[0] + 8, tip[1] - 4], [tip[0] + 13, tip[1] - 7]], 1.5, s + 50, [0.2, 0.5]);
        brush(g, [[tip[0] + 9, tip[1] + 1], [tip[0] + 15, tip[1] - 0.5]], 1.5, s + 51, [0.2, 0.5]);
      }
    },
  };
}
/** bedBall (k 0 = hands open after the toss, 1 = hands closed round the caught ball): the whole lying body is drawn
 *  scaled BED_K about the bed contact and moved BED_DX (legs() sets the transform for everything after it: legs, top,
 *  head; drawCharacter's own save / restore ends it). Head on screen-right, knees up. Anchors are in the final cell. */
const BED_K = 0.8, BED_DX = -16, BED_O = [150, 500];
const bedW = (p) => [Math.round(BED_O[0] + (p[0] - BED_O[0]) * BED_K + BED_DX), Math.round(BED_O[1] + (p[1] - BED_O[1]) * BED_K)];
function alphaBed(k) {
  const hl = k ? [172, 312] : [160, 318], hr = k ? [200, 310] : [212, 314];
  return {
    pose: { pivot: [150, 500], tilt: 0 }, seatY: 500, H: { x: 232, y: 428, rot: 0.98, turn: 0.32 }, look: 0.15, phones: "neck",
    anchors: { ball: bedW([186, 304]), handL: bedW([hl[0], hl[1] + 4]), handR: bedW([hr[0], hr[1] + 4]), head: bedW([232, 428]) },
    legs(g, s) {
      g.translate(BED_O[0] + BED_DX, BED_O[1]); g.scale(BED_K, BED_K); g.translate(-BED_O[0], -BED_O[1]); // kept for top + head
      const C = COL.alpha;
      for (const [hip, kn, an, i] of [[[104, 468], [66, 404], [52, 476], 0], [[92, 474], [44, 414], [26, 480], 1]]) { // knees up, feet flat
        limb(g, [hip, kn], [27, 22], { color: SKIN, seed: s + 1 + i, cuff: false });
        limb(g, [kn, [an[0] + 2, an[1] - 6]], [20, 15], { color: SKIN, seed: s + 3 + i, cuff: false });
        limb(g, [[an[0] + 1, an[1] - 8], [an[0], an[1] + 4]], [14, 14], { color: C.sock, seed: s + 5 + i });
        shoe(g, an[0] - 2, -1, { len: 31, h: 15, kind: "sneaker", color: C.shoe, sole: C.sole, seed: s + 7 + i, y: 500 });
        const K = blob(kn[0], kn[1], 13, 12, { wob: 0.08, seed: s + 9 + i, nTop: 2.1, nBot: 2.3 });
        fill(g, K, SKIN); shade(g, K, { color: SKIN, s: 3 }); ink(g, K, { w: LW * 0.66, seed: s + 11 + i, pieces: 1 });
      }
      garment(g, [[70, 430], [92, 420], [128, 438], [134, 470], [126, 497], [96, 500], [78, 488], [82, 466], [62, 452]], C.pants, s + 13, { w: LW * 0.9 });
      brush(g, [[96, 446], [112, 470]], 1.8, s + 14, [0.3, 0.3]);
    },
    top(g, s) {
      const A = COL.alpha.top;
      g.save(); g.translate(170, 462); g.rotate(Math.PI / 2); g.translate(-150, -386); // the upright torso turned a quarter
      this.torso(g, s, 0); this.neckPhones(g, s + 60, 0);
      g.restore();
      limb(g, [[192, 440], [150, 392], [hl[0] - 2, hl[1] + 16]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      limb(g, [[198, 436], [222, 384], [hr[0] + 2, hr[1] + 16]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      if (k) { // caught: both hands curled round the (3D) ball
        hand(g, hl[0], hl[1] + 10, -Math.PI / 2 + 0.55, 13, s + 30, { kind: "grip", side: 1 });
        hand(g, hr[0], hr[1] + 10, -Math.PI / 2 - 0.55, 13, s + 31, { kind: "grip", side: -1 });
      } else { // just tossed: palms up, fingers spread, little "up" lines over them
        hand(g, hl[0], hl[1] + 10, -Math.PI / 2 - 0.25, 13, s + 30, { kind: "open", side: 1 });
        hand(g, hr[0], hr[1] + 10, -Math.PI / 2 + 0.25, 13, s + 31, { kind: "open", side: -1 });
        speed(g, 186, 286, -Math.PI / 2, s + 40, 3, 9);
      }
    },
  };
}
Object.assign(ALPHA.poses, {
  penWrite: alphaPenWrite(0),
  penWriteB: alphaPenWrite(1),
  penStare: { // the pen held up beside the face, nib up, staring at it like an alien object
    pose: ALPHA_CHAIR, seatY: 466, H: { x: 162, y: 292, rot: 0.12, turn: -0.32 }, look: -0.6, phones: "neck", headAnchors: true,
    anchors: { desk: [150, 416], pen: [88, 232], handL: [88, 306], handR: [186, 403] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 4); this.neckPhones(g, s + 60, 4);
      limb(g, [[184, 362], [207, 388], [196, 397]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      flatHand(g, 186, 403, -1, 15, s + 40, { tilt: 0.1 });
    },
    after(g, s) { // over the head edge: the forearm up at screen-left, the pen held upright in the fingertips
      const A = COL.alpha.top, ang = Math.PI / 2 + 0.06, tip = [88, 232];
      limb(g, [[118, 366], [76, 394], [86, 324]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      g.save(); g.translate(tip[0], tip[1]); g.scale(1.3, 1.3); g.translate(-tip[0], -tip[1]);
      stickPen(g, tip[0], tip[1], ang, 56, s + 20);
      g.restore();
      hand(g, 87, 322, -Math.PI / 2 - 0.05, 15, s + 30, { kind: "grip", side: -1 });
      ticks(g, 72, 224, 16, -Math.PI * 0.82, s + 40, 2);
    },
  },
  handsBehindHead: { // leaning back on the chair, chin up, elbows out wide, both hands hidden behind the head
    pose: ALPHA_CHAIR, seatY: 466, H: { x: 152, y: 298, rot: 0.04, turn: 0.15 }, chin: 0.08, phones: "neck", headAnchors: true,
    anchors: { desk: [150, 416], elbowL: [66, 300], elbowR: [236, 298] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      limb(g, [[120, 360], [70, 318], [112, 270]], [22, 22, 20], { color: A, wash: true, seed: s + 17, cuff: false });
      limb(g, [[180, 358], [232, 316], [190, 268]], [22, 22, 20], { color: A, wash: true, seed: s + 18, cuff: false });
      this.torso(g, s, 9); this.neckPhones(g, s + 60, 9);
      for (const [x, y, sd, i] of [[68, 318, -1, 0], [234, 316, 1, 1]]) { // the elbow points: a fold crease each
        brush(g, [[x - sd * 2, y - 9], [x + sd * 4, y], [x - sd * 1, y + 9]], 1.8, s + 30 + i, [0.3, 0.3]);
      }
    },
  },
  bedBall: alphaBed(0),
  bedBallB: alphaBed(1),
});

// ================================================================ video 06 poses ("What did every generation ask Santa for?")
// Alpha: giftPotato (standing, holding the potato with the plastic face out in both hands; anchors potato), tabletDream (seated at a
//   table, one elbow on it and the chin on the hand, the other hand flat: dreamy; anchors desk, head). Grandpa (boomer):
//   readLetter (a sheet held in both hands at the chest, its blank BACK to us; anchors sheet), glassesOff (the readers in the screen-left
//   hand, the sheet brought up close to the face; the readers are NOT on his nose in this pose; anchors sheet, glasses),
//   giveGift (both palms up, held out toward the kid). All new: existing drawings are untouched.
const POTATO_I = "#c8996a", POTATO_I_D = "#8f6238", RED_I = "#d63a3a", SHEET_I = "#f6efd9";
/** the real potato with the plastic face stuck on, centre C (a lumpy russet, size w x h) */
function potatoFaceI(g, C, w, h, rot, s) {
  g.save(); g.translate(C[0], C[1]); g.rotate(rot);
  const B = blob(0, 0, w / 2, h / 2, { seed: s, wob: 0.09, nTop: 2.3, nBot: 2.05, egg: 0.1, n: 64 });
  fill(g, B, POTATO_I); shade(g, B, { color: POTATO_I, s: 3.5 });
  const r = rng(s + 5);
  for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * w * 0.7, y = (r() - 0.5) * h * 0.6; dab(g, x, y, 1.3 + r() * 1.2, 1 + r(), mix(POTATO_I, POTATO_I_D, 0.85), s + 10 + i); }
  ink(g, B, { w: LW * 0.62, seed: s + 2, pieces: 2 });
  for (const [i, sd] of [-1, 1].entries()) {
    const x = sd * w * 0.2, y = -h * 0.14, E = blob(x, y, 8, 8.4, { seed: s + 50 + i, wob: 0.03, n: 36 });
    fill(g, E, "#fbf8ee"); ink(g, E, { w: 1.9, seed: s + 53 + i, pieces: 1, k: 0.4 });
    dab(g, x + sd * 0.8, y + 0.6, 3.5, 3.7, INK, s + 56 + i); dab(g, x - 0.4 + sd * 0.8, y - 1, 1.1, 1.1, PAPER, s + 58 + i);
  }
  const N = blob(0, h * 0.07, 6.2, 5.8, { seed: s + 60, wob: 0.04, n: 32 });
  fill(g, N, RED_I); ink(g, N, { w: 1.8, seed: s + 61, pieces: 1, k: 0.4 }); dab(g, -2, h * 0.07 - 2, 1.5, 1.4, "#f7a0a0", s + 62);
  const y0 = h * 0.28, M = shp([[-12, y0], [-6, y0 - 4.5], [0, y0 - 2.6], [6, y0 - 4.5], [12, y0], [6.5, y0 + 5.5], [0, y0 + 7], [-6.5, y0 + 5.5]], s + 64, 0.25);
  fill(g, M, RED_I); ink(g, M, { w: 1.8, seed: s + 65, pieces: 1, k: 0.4 }); brush(g, [[-11, y0 + 0.2], [0, y0 + 1.4], [11, y0 + 0.2]], 1.3, s + 66, [0.2, 0.2], { color: mix(RED_I, INK, 0.55) });
  g.restore();
}
/** a sheet of paper seen from its BACK (blank, faint see-through lines), centre C, w x h, tilted rot */
function sheetBackI(g, C, w, h, rot, s) {
  g.save(); g.translate(C[0], C[1]); g.rotate(rot);
  const Q = shp([[-w / 2, -h / 2], [w / 2, -h / 2 + 1], [w / 2 - 1, h / 2], [-w / 2 + 1, h / 2 - 1]], s, 0.5, true);
  fill(g, Q, SHEET_I); shade(g, Q, { color: SHEET_I, s: 3 });
  for (let i = 0; i < 6; i++) { const y = -h * 0.34 + i * h * 0.12; brush(g, [[-w * 0.36, y], [w * 0.3 - (i % 3) * 7, y + 0.6]], 1.1, s + 4 + i, [0.1, 0.2], { color: mix(SHEET_I, INK, 0.12) }); }
  ink(g, Q, { w: LW * 0.5, seed: s + 2, pieces: 1, k: 0.4 });
  g.restore();
}
/** half-moon reading glasses held at C (the bridge), pointing along ang */
function readersI(g, C, ang, s) {
  g.save(); g.translate(C[0], C[1]); g.rotate(ang);
  for (const [i, sd] of [-1, 1].entries()) {
    const L = shp([[sd * 5 - 9 * sd, -9], [sd * 5 + 12 * sd, -9], [sd * 5 + 11 * sd, 2], [sd * 5 + 2 * sd, 8], [sd * 5 - 7 * sd, 3]], s + i, 0.3);
    ink(g, L, { w: 2.6, seed: s + 3 + i, pieces: 1, k: 0.4 });
    brush(g, [[sd * 5 + 4 * sd, -6], [sd * 5 + 9 * sd, -5]], 1.1, s + 6 + i, [0.2, 0.2], { color: "#cfe0ea" });
  }
  brush(g, [[-6, -6], [0, -8], [6, -6]], 2.2, s + 8, [0.1, 0.1]);
  brush(g, [[-21, -9], [-34, -2]], 2, s + 9, [0.1, 0.3]); brush(g, [[21, -9], [34, -2]], 2, s + 10, [0.1, 0.3]);
  g.restore();
}
Object.assign(ALPHA.poses, {
  giftPotato: { // standing, the potato-face held out in both hands at the belly (forearms forward)
    anchors: { potato: [150, 410], handL: [118, 420], handR: [182, 420] },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 2);
      limb(g, [[117, 366], [100, 398], [122, 420]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      limb(g, [[184, 364], [201, 396], [180, 420]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      potatoFaceI(g, [150, 408], 88, 66, 0.05, s + 40);
      hand(g, 126, 424, -0.55, 13, s + 30, { kind: "grip", side: 1 });
      hand(g, 176, 424, Math.PI + 0.55, 13, s + 31, { kind: "grip", side: -1 });
    },
  },
  tabletDream: { // seated at a table: the screen-left elbow on it, the cheek on the hand, the other hand flat; a far look
    pose: ALPHA_CHAIR, seatY: 466, H: { x: 150, y: 296, rot: -0.22, turn: 0.1 }, look: 0.5, chin: 0.05, phones: "neck", headAnchors: true,
    anchors: { desk: [150, 416], head: [150, 296], handL: [118, 332], handR: [186, 403] },
    legs(g, s) { alphaChairLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 6); this.neckPhones(g, s + 60, 6);
      limb(g, [[184, 362], [207, 388], [196, 397]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      flatHand(g, 186, 403, -1, 15, s + 40, { tilt: 0.1 });
    },
    after(g, s) {
      const A = COL.alpha.top;
      limb(g, [[118, 366], [88, 410], [96, 360], [112, 336]], [22, 20, 18, 17], { color: A, wash: true, seed: s + 17 });
      hand(g, 114, 332, -1.2, 13, s + 30, { kind: "relax", side: -1 });
    },
  },
});
Object.assign(BOOM.poses, {
  readLetter: { // the sheet held in both hands at the chest, its blank back to us, head bent to it
    pose: { pivot: [148, 368], tilt: 0.04 }, H: { rot: 0.1 }, down: 0.5,
    anchors: { sheet: [159, 304] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 1);
      limb(g, [[118, 282], [94, 326], [126, 348]], [26, 23, 21], { color: A, wash: true, seed: s + 1 });
      limb(g, [[200, 276], [230, 322], [192, 346]], [26, 23, 21], { color: A, wash: true, seed: s + 23 });
      sheetBackI(g, [159, 304], 88, 96, 0.04, s + 40);
      hand(g, 124, 352, -0.5, 14, s + 44, { kind: "grip", side: 1 });
      hand(g, 195, 350, Math.PI + 0.5, 14, s + 45, { kind: "grip", side: -1 });
    },
  },
  glassesOff: { // the readers in the screen-left hand, the sheet held up close in the other
    pose: { pivot: [148, 368], tilt: 0.0 }, H: { rot: -0.06 }, chin: 0.06,
    anchors: { sheet: [236, 214], glasses: [57, 252] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 4);
      limb(g, [[118, 282], [66, 304], [58, 270]], [26, 23, 21], { color: A, wash: true, seed: s + 1 });
      limb(g, [[200, 276], [244, 268], [232, 236]], [26, 23, 21], { color: A, wash: true, seed: s + 23 });
    },
    after(g, s) {
      readersI(g, [57, 252], -0.1, s + 60);
      hand(g, 58, 266, -Math.PI / 2 + 0.05, 14, s + 44, { kind: "grip", side: 1 });
      sheetBackI(g, [240, 196], 84, 96, 0.16, s + 40);
      hand(g, 232, 238, -Math.PI / 2 - 0.4, 14, s + 45, { kind: "grip", side: -1 });
    },
  },
  giveGift: { // proud and warm: both palms up, held out toward the kid
    pose: { pivot: [148, 368], tilt: 0.12 }, H: { rot: 0.04 },
    anchors: { palmL: [64, 340], palmR: [250, 332] },
    top(g, s) {
      const A = COL.boomer.top;
      this.torso(g, s, 2);
      arm(g, [[118, 282], [92, 330], [66, 340]], [26, 23, 21], A, s + 1, { kind: "open", side: 1, ang: Math.PI + 0.12, s: 14 });
      arm(g, [[200, 276], [232, 324], [256, 330]], [26, 23, 21], A, s + 23, { kind: "open", side: -1, ang: -0.12, s: 14 });
    },
  },
});

// ==== VIDEO07 BEGIN
// ================================================================ video 07 poses ("How did every generation fake being sick?")
// Alpha (2026, sitting up in bed, a blanket over the lap; pajamas = colors { top, pants }, blanket = colors.blanket; headphones
//   default "off"; opts.bedhead = true messes the hair up). seatY 500 = the mattress surface (the blanket reaches 26 px under it).
//   bedCough / bedCoughB   the screen-left fist up at the mouth, a big theatrical cough (B: head dipped, shoulders up, cough ticks)
//   bedLaptop / bedLaptopB hands on the keys of a laptop on his lap (the laptop is 3D: put its keyboard centre on anchor keys);
//                          B = the other fingers lifted (swap every 3-4 frames = typing). bedLaptopUp = hands sprung up off the keys
//   bedWave / bedWaveB     a weak little wave (screen-right hand at shoulder height), the other hand on the keys
//   anchors: keys, head, handL, handR (cell px). Expressions added: mischievous, sneaky, fakeCough, despair (any person).
// Gen X (x) as the 2017 mom (home clothes = colors { top: robe, tee, pants, shoe, sole }):
//   doorMug        standing in a doorway, a coffee mug held at the chest (screen-left hand), the other fist on the hip (deadpan)
//   shrugMug       a shrug with the mug: shoulders up, the other palm turned up ("okay"; use with meh)
//   walk / walkB   stepping off toward screen-left (2 frames: stride / passing), the mug in hand, head turned away to screen-left
//   anchors: mug (the mug's mouth). Expression added: meh.
// All new: existing drawings are untouched (hash-checked).
Object.assign(EXPR, {
  mischievous: { eyes: "half", brow: { near: [12, 1], far: [-1.5, -3.6] }, arch: 3.8, mouth: "grin", jaw: 0.12 },   // an idea: lids low, one brow up, a toothy grin
  sneaky: { eyes: "side", brow: { near: [8, 0.6], far: [-1, -2.6] }, arch: 2.8, mouth: "smirk" },                   // the side-eye peek at the camera (opts.look)
  fakeCough: { eyes: "shut", brow: [[3, 4], [3.5, 3.6]], arch: 0.8, mouth: "puff", puff: 0.7 },                     // eyes squeezed shut, cheeks puffed
  despair: { eyes: "droop", brow: [[8, 8], [9, 7.5]], arch: 0.6, mouth: "pout", welling: true },                     // dead inside: brows up in the middle, lids down, lip out
  meh: { eyes: "flat", brow: [[6, 2.6], [7, 2.2]], arch: 1.2, mouth: "wavy" },                                       // "okay...": a shrug face
});
EXPRS_ALL.push("mischievous", "sneaky", "fakeCough", "despair", "meh");
EXPRS.alpha.push("mischievous", "sneaky", "fakeCough", "despair"); EXPRS.x.push("meh");

/** bedhead (Alpha, opts.bedhead): flattened on one side, tufts sticking out on the other and on the crown */
function bedhead7(g, H, s) {
  const tufts = [[-0.72, -0.78, -2.3, 16], [-0.4, -0.98, -1.9, 19], [0.05, -1.06, -1.5, 15], [0.55, -0.92, -1.1, 17], [0.92, -0.5, -0.5, 13]];
  for (const [i, [u, v, a, L]] of tufts.entries()) {
    const x = H.x + u * H.a, y = H.y + v * H.b, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const P = shp([[x - n[0] * 7, y - n[1] * 7], [x + d[0] * L * 0.6 - n[0] * 3, y + d[1] * L * 0.6 - n[1] * 3], [x + d[0] * L, y + d[1] * L], [x + d[0] * L * 0.55 + n[0] * 2, y + d[1] * L * 0.55 + n[1] * 2], [x + n[0] * 7, y + n[1] * 7]], s + 70 + i, 0.3);
    fill(g, P, COL.alpha.hair); ink(g, P, { w: LW * 0.5, seed: s + 80 + i, pieces: 1, k: 0.5 });
  }
  brush(g, [[H.x - H.a * 0.3, H.y - H.b * 0.62], [H.x + H.a * 0.1, H.y - H.b * 0.78]], 1.6, s + 90, [0.3, 0.4]);
}

/** three short straight ticks fanned out from C along a0 (a cough / a jolt) */
function burst7(g, C, a0, s, r0 = 28) {
  for (const [i, da] of [-0.5, 0, 0.5].entries()) { const u = [Math.cos(a0 + da), Math.sin(a0 + da)]; brush(g, [[C[0] + u[0] * r0, C[1] + u[1] * r0], [C[0] + u[0] * (r0 + (i === 1 ? 13 : 10)), C[1] + u[1] * (r0 + (i === 1 ? 13 : 10))]], 2.6, s + i, [0.1, 0.7]); }
}
// ---- Alpha in bed
const ALPHA_BED7 = { pivot: [150, 478], tilt: -0.02, shift: [0, 50] }; // the torso dropped onto the mattress (local y 437 = the seat)
const ALPHA_BLANKET7 = "#6f7fc0";
/** the blanket over the lap (torso-local coords; its lower edge 26 px under the mattress line) */
function alphaBlanket7(g, s) {
  const c = COL.alpha.blanket || ALPHA_BLANKET7;
  const B = shp([[38, 478], [40, 450], [62, 424], [100, 410], [150, 406], [200, 410], [238, 424], [260, 450], [262, 478]], s, 0.9);
  garment(g, B, c, s, { wash: true, w: LW * 0.8 });
  g.save(); trace(g, B); g.clip();
  for (let i = 0; i < 6; i++) brush(g, [[52 + i * 40, 414], [58 + i * 40, 478]], 5, s + 5 + i, [0.05, 0.05], { color: mix(c, PAPER, 0.28), jit: 0.1 });
  g.restore();
  brush(g, [[92, 446], [150, 456], [206, 444]], 1.6, s + 20, [0.3, 0.3], { color: mix(c, INK, 0.5) });
}
const A7_KEYS = [150, 412];
function alphaBed7(kind, k) {
  const cough = kind === "cough", up = kind === "up", wave = kind === "wave";
  const H = cough ? (k ? { y: 296, rot: 0.24, turn: 0.18 } : { y: 289, rot: 0.1, turn: 0.2 }) : up ? { y: 285, rot: 0.06 } : wave ? { y: 292, rot: 0.2 } : { y: 293, rot: 0.08 };
  const [hx, hy, ang] = k ? [222, 352, -0.7] : [218, 342, -Math.PI / 2 + 0.55]; // the weak wave: palm up / flopped over
  const wcx = hx + Math.cos(ang) * 8, wcy = hy + Math.sin(ang) * 8;
  const fist = cough ? (k ? [150, 343] : [152, 336]) : null; // the wrist of the cough fist
  const anchors = { keys: A7_KEYS, head: [158, H.y] };
  if (cough) Object.assign(anchors, { fist: [fist[0] + 6, fist[1] - 7], handR: [184, 414] });
  else if (up) Object.assign(anchors, { handL: [96, 366], handR: [206, 364] });
  else if (wave) Object.assign(anchors, { hand: [wcx, wcy], handL: [127, 404] });
  else Object.assign(anchors, { handL: [127, 404], handR: [174, 403] });
  return {
    pose: ALPHA_BED7, seatY: 500, H, phones: "off", look: cough ? 0.1 : wave ? 0 : 0.05, down: cough || up ? 0 : wave ? 0.2 : 0.55, anchors,
    legs() {},
    top(g, s) {
      const A = COL.alpha.top, sh = cough ? (k ? 11 : 7) : up ? 7 : 3;
      this.torso(g, s, sh);
      alphaBlanket7(g, s + 90);
      if (cough) { // the other arm resting on the blanket
        limb(g, [[184, 364 - sh], [204, 392], [186, 410]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
        hand(g, 184, 413, Math.PI - 0.4, 13, s + 25, { kind: "relax", side: 1 });
      } else if (up) {
        limb(g, [[117, 360], [92, 396], [99, 374]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
        limb(g, [[184, 358], [210, 394], [203, 372]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
        bigHand(g, 99, 375, -Math.PI / 2 - 0.4, 13.5, s + 30, { side: 1 });
        bigHand(g, 203, 373, -Math.PI / 2 + 0.4, 13.5, s + 40, { side: -1 });
        speed(g, 95, 378, -Math.PI / 2 - 0.3, s + 50, 3, 9); speed(g, 207, 376, -Math.PI / 2 + 0.3, s + 55, 3, 9);
      } else {
        limb(g, [[117, 364], [100, 391], [116, 397]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
        flatHand(g, 127, 400, 1, 13.5, s + 30, { lift: k ? [0.35, 0.6, 0.25, 0.55] : [0.55, 0.3, 0.6, 0.4], tilt: 0.08 });
        if (wave) {
          limb(g, [[184, 362], [214, 384], [hx, hy]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
          bigHand(g, hx, hy + 1, ang, 13, s + 44, { side: -1 });
        } else {
          limb(g, [[184, 362], [201, 389], [185, 396]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
          flatHand(g, 174, 399, -1, 13.5, s + 40, { lift: k ? [0.55, 0.3, 0.6, 0.4] : [0.35, 0.6, 0.25, 0.55], tilt: 0.08 });
        }
      }
    },
    after(g, s) {
      if (cough) { // the fist up at the mouth (over the chin), the elbow down at his side
        const A = COL.alpha.top, sh = k ? 11 : 7;
        limb(g, [[117, 366 - sh], [98, 394 - sh * 0.5], [fist[0] - 6, fist[1] + 8]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
        hand(g, fist[0], fist[1], -0.85, 21, s + 30, { kind: "fist", side: -1 });
        if (k) for (const [j, a0] of [-0.35, Math.PI + 0.35].entries()) burst7(g, [fist[0] + 6, fist[1] - 8], a0, s + 40 + j * 5, j ? 24 : 30); // the cough burst
      }
      if (wave) { ticks(g, wcx, wcy - 2, 22, ang - 1.1, s + 80, 1, 1.9); }
    },
  };
}
Object.assign(ALPHA.poses, {
  bedCough: alphaBed7("cough", 0),
  bedCoughB: alphaBed7("cough", 1),
  bedLaptop: alphaBed7("laptop", 0),
  bedLaptopB: alphaBed7("laptop", 1),
  bedLaptopUp: alphaBed7("up", 0),
  bedWave: alphaBed7("wave", 0),
  bedWaveB: alphaBed7("wave", 1),
});

// ---- Gen X as the 2017 mom
const X_COFFEE7 = { color: "#e9e3d6", drink: COFFEE, hs: -1 };
/** passing position (world): the legs together under her, stepping off toward screen-left, the back heel up */
function xPassLegs7(g, s) {
  const bo = { len: 30, h: 15, kind: "boot", color: COL.x.shoe, sole: COL.x.sole };
  shoe(g, 160, -1, { ...bo, seed: s + 2, tip: -0.25 });
  shoe(g, 116, -1, { ...bo, seed: s + 1 });
  pants(g, [[130, 330], [122, 404], [118, 470]], [[168, 323], [166, 404], [160, 462]], [32, 23, 19], [32, 23, 19], { color: COL.x.pants, seed: s + 3, crotchY: 352 });
}
Object.assign(GENX.poses, {
  doorMug: { // in the doorway, the mug at the chest in the screen-left hand, the other fist on the hip
    anchors: { mug: [134, 262] },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s);
      limb(g, [[192, 246], [220, 290], [186, 326]], [26, 22, 20], { color: A, wash: true, seed: s + 13 });
      hand(g, 186, 328, Math.PI * 0.82, 13, s + 14, { kind: "fist", side: 1 });
      limb(g, [[101, 248], [90, 296], [120, 292]], [26, 22, 19], { color: A, wash: true, seed: s + 11 });
      mug(g, 134, 276, 0.02, s + 30, X_COFFEE7);
      hand(g, 122, 290, -0.25, 13, s + 12, { kind: "grip", side: -1 });
    },
  },
  shrugMug: { // "okay": shoulders up, the mug held out a little, the other palm turned up
    H: { y: 172, rot: 0.06 }, anchors: { mug: [118, 264], palm: [246, 282] },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s, 9);
      arm(g, [[192, 238], [226, 280], [246, 282]], [26, 22, 20], A, s + 13, { kind: "open", side: -1, ang: -0.45, s: 14 });
      limb(g, [[101, 240], [80, 290], [104, 294]], [26, 22, 19], { color: A, wash: true, seed: s + 11 });
      mug(g, 118, 278, -0.04, s + 30, { ...X_COFFEE7, steam: false });
      hand(g, 106, 292, -0.25, 13, s + 12, { kind: "grip", side: -1 });
    },
  },
  walk: xWalk7(0),
  walkB: xWalk7(1),
});
/** walking off to screen-left with the mug (k 0 = stride, 1 = passing) */
function xWalk7(k) {
  return {
    pose: X_WALK, H: { turn: -0.7, rot: -0.02 }, look: -0.6, down: 0.25,
    anchors: { mug: [76, 270] },
    legs(g, s) { if (k) xPassLegs7(g, s); else xStrideLegs(g, s); },
    top(g, s) {
      const A = COL.x.top;
      this.torso(g, s, 1);
      limb(g, [[192, 246], [210, 292], k ? [204, 330] : [222, 326]], [26, 22, 20], { color: A, wash: true, seed: s + 13 }); // the free arm swinging back
      hand(g, k ? 204 : 222, k ? 332 : 328, Math.PI / 2 - (k ? 0.1 : 0.4), 13, s + 14, { kind: "relax", side: 1 });
      limb(g, [[101, 248], [84, 292], [64, 286]], [26, 22, 19], { color: A, wash: true, seed: s + 11 });
      mug(g, 76, 284 + k, 0.0, s + 30, { ...X_COFFEE7, steam: false });
      hand(g, 66, 296, -0.2, 13, s + 12, { kind: "grip", side: -1 });
    },
  };
}
// ==== VIDEO07 END
// ==== VIDEO08 BEGIN
// ================================================================ video 08 poses ("How did every generation ask their crush out?")
// Alpha (2026) cross-legged on his bed / a seat (as sillTablet: seatY 498 = the seat surface), the tablet's BACK to us (its screen
//   faces him and lights his face):
//   tabletHold        the tablet held up in both hands at the chest, eyes on it (proud / smug)
//   tabletType / B    the same, the two thumbs over the top edge typing (alternate A / B every 3-4 frames; smug)
//   sendSquint        eyes squeezed shut, the screen-right index finger jabbing SEND over the top edge (squeezeHope)
//   cheerTablet       both arms up, the tablet still in the screen-right hand (happy / laugh)
//   anchors: tablet (the tablet centre), head, tap (cheerTablet: tablet; sendSquint: the fingertip)
// Millennial as HER DAD 2026 (seated in an armchair: seatY 404 = the cushion; feet on the floor), his glasses pushed down the nose:
//   armchairTablet / B  A = the tablet held up close to the face, head pushed forward; B = held out at arm's length, head pulled back
//   (confused / squint). anchors: tablet, head.
// Expressions added: squeezeHope (eyes squeezed shut, brows up, lips pressed), squint (narrowed eyes, one brow down). Any person.
// All new: existing drawings are untouched (hash-checked).
Object.assign(EXPR, {
  squeezeHope: { eyes: "shut", brow: [[9, 6], [10, 5.5]], arch: 1.2, mouth: "pressed" },
  squint: { eyes: "narrow", squint: true, brow: { near: [-1, -3.6], far: [5, 1.5] }, arch: 0.8, mouth: "wavy" },
});
EXPRS_ALL.push("squeezeHope", "squint");
EXPRS.alpha.push("squeezeHope", "proud", "smug"); EXPRS.millennial.push("squint");

/** a thumb lying over the tablet's top edge (base at the edge, tip toward the screen centre) */
function thumb8(g, x, y, ang, s, L = 13) {
  const T = blob(x + Math.cos(ang) * L / 2, y + Math.sin(ang) * L / 2, L / 2 + 2.4, 4.4, { nTop: 2.3, nBot: 2.3, rot: ang, wob: 0.06, seed: s, n: 40 });
  fill(g, T, SKIN); ink(g, T, { w: LW * 0.5, seed: s + 1, pieces: 1, k: 0.5 });
  return [x + Math.cos(ang) * (L + 2), y + Math.sin(ang) * (L + 2)];
}
const A8_TAB = [150, 392];
/** Alpha holding the tablet up (kind: hold | type | send) */
function alphaTablet8(kind, k) {
  const type = kind === "type", send = kind === "send";
  const anchors = { tablet: A8_TAB, head: [158, 289] };
  if (send) anchors.tap = [176, 356];
  return {
    pose: ALPHA_SIT, seatY: 498, down: send ? 0 : 0.75, glow: 0.65, H: { rot: send ? 0.02 : 0.1 },
    anchors,
    legs(g, s) { alphaCrossLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, send ? 5 : 1);
      limb(g, [[117, 366], [90, 394], [104, 404]], [22, 20, 18], { color: A, wash: true, seed: s + 17 });
      if (send) limb(g, [[184, 364], [214, 380], [190, 356]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      else limb(g, [[184, 364], [210, 394], [196, 404]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      tabletBack(g, A8_TAB[0], A8_TAB[1], send ? -0.04 : 0.02, s + 40, { w: 96, h: 64 });
      hand(g, 104, 404, -0.15, 12.5, s + 19, { kind: "fist", side: -1 }); // fingers round the back edge
      if (!send) hand(g, 196, 404, Math.PI + 0.15, 12.5, s + 20, { kind: "fist", side: 1 });
      if (type) { // the thumbs over the top edge, one pressed down (k)
        thumb8(g, 112, 362 + (k ? 0 : 3), -0.35 + (k ? 0 : 0.35), s + 60, k ? 12 : 16);
        thumb8(g, 188, 362 + (k ? 3 : 0), Math.PI + 0.35 - (k ? 0.35 : 0), s + 62, k ? 16 : 12);
      }
    },
    after(g, s) {
      if (send) { // the jabbing index finger over the top edge (drawn over the chin line), tap ticks
        hand(g, 182, 352, Math.PI / 2 + 0.5, 13, s + 30, { kind: "point", side: 1 });
        ticks(g, 172, 362, 16, -Math.PI / 2, s + 40, 3, 2);
      }
      if (type) { ticks(g, k ? 124 : 176, 356, 12, -Math.PI / 2 + (k ? -0.3 : 0.3), s + 50, 2, 1.8); }
    },
  };
}
Object.assign(ALPHA.poses, {
  tabletHold: alphaTablet8("hold", 0),
  tabletType: alphaTablet8("type", 0),
  tabletTypeB: alphaTablet8("type", 1),
  sendSquint: alphaTablet8("send", 0),
  cheerTablet: { // both arms up (as cheer), seated cross-legged, the tablet still in the screen-right hand; hearts are the shot's
    pose: ALPHA_SIT, seatY: 498, H: { rot: 0.02 }, anchors: { tablet: [244, 300], head: [158, 289] },
    legs(g, s) { alphaCrossLegs(g, s); },
    top(g, s) {
      const A = COL.alpha.top;
      this.torso(g, s, 4);
      arm(g, [[124, 362], [92, 350], [74, 318]], [22, 20, 18], A, s + 17, { kind: "wave", side: 1, s: 13, ang: -Math.PI / 2 - 0.35 });
      limb(g, [[178, 360], [214, 352], [236, 322]], [22, 20, 18], { color: A, wash: true, seed: s + 18 });
      tabletBack(g, 246, 300, 0.35, s + 40, { w: 70, h: 48 });
      hand(g, 238, 318, -Math.PI / 2 + 0.4, 13, s + 19, { kind: "fist", side: -1 });
    },
    after(g, s) { for (const [x, y, a] of [[56, 300, -2.1], [262, 250, -0.9], [150, 214, -1.57]]) speed(g, x, y, a, s + x, 2, 9); },
  },
});

// ---- the millennial dad, seated in the armchair
const MILL_SIT8 = { pivot: [150, 345], tilt: -0.03, shift: [0, 50] };
function millLegsSit8(g, s) { // world: buttocks on the cushion at y 404, the thighs coming toward us (foreshortened), knees apart, feet flat
  const P = COL.millennial.pants, so = { len: 32, h: 14, kind: "sneaker", color: COL.millennial.shoe, sole: COL.millennial.sole };
  shoe(g, 100, -1, { ...so, seed: s + 1 });
  shoe(g, 202, 1, { ...so, seed: s + 2 });
  limb(g, [[104, 420], [102, 452], [104, 484]], [26, 22, 20], { color: P, seed: s + 3 }); // shins
  limb(g, [[198, 420], [200, 452], [198, 484]], [26, 22, 20], { color: P, seed: s + 4 });
  garment(g, [[112, 380], [190, 378], [204, 392], [198, 404], [150, 408], [104, 404], [98, 392]], P, s + 5, { w: LW * 0.9 }); // the seat of the trousers
  for (const [kx, k] of [[104, -1], [198, 1]]) { // the thighs toward us: a short fat shape from the hip to the knee, the knee cap in front
    const T = shp([[150 + k * 6, 388], [kx + k * 4, 392], [kx + k * 22, 410], [kx + k * 14, 432], [kx - k * 14, 434], [150 + k * 2, 412]], s + 6 + k, 0.6);
    garment(g, T, P, s + 8 + k, { w: LW * 0.85 });
    const K = blob(kx, 424, 17, 13, { wob: 0.08, seed: s + 10 + k, nTop: 2.2, nBot: 2.3 });
    fill(g, K, mix(P, PAPER, 0.12)); shade(g, K, { color: P, s: 3 }); ink(g, K, { w: LW * 0.7, seed: s + 12 + k, pieces: 1 });
  }
}
/** his own glasses, pushed down to the tip of the nose (dy) — drawn instead of the usual frames */
function millGlassesLow8(g, X, s, shock, dy) {
  const { H, E } = X;
  for (const e of E) {
    if (!shock) brush(g, [[e.x - 6, e.y + 8.5], [e.x, e.y + 11], [e.x + 6, e.y + 9]], 1.8, s + 200 + e.side, [0.3, 0.3]);
    const rx = H.a * 0.22 * e.k, ry = H.a * 0.15 * e.k;
    ink(g, blob(e.x, e.y + dy, rx, ry, { seed: s + 210 + e.side, wob: 0.04, nTop: 2.2, nBot: 2.0 }), { w: 3.6, seed: s + 220 + e.side, pieces: 1, k: 0.4 });
  }
  const [a, b] = E[0].x < E[1].x ? E : [E[1], E[0]];
  brush(g, [[a.x + H.a * 0.22 * a.k - 1, a.y + dy - 2], [(a.x + b.x) / 2, a.y + dy - 4], [b.x - H.a * 0.22 * b.k + 1, b.y + dy - 2]], 2.6, s + 230, [0.1, 0.1]);
  brush(g, [[a.x - H.a * 0.22 * a.k, a.y + dy - 2], [H.x - H.a * 0.97, a.y - 4]], 2.4, s + 231, [0.1, 0.4]);
}
function millTablet8(k) {
  const T = k ? [150, 332] : [150, 270], tw = k ? 84 : 96, th = k ? 54 : 64;
  return {
    pose: MILL_SIT8, seatY: 404, down: k ? 0.5 : 0.8, glow: 0.55, H: k ? { y: 170, rot: -0.06 } : { y: 186, rot: 0.14 }, look: 0,
    anchors: { tablet: T, head: k ? [156, 170] : [156, 186] },
    over(g, X, s, shock) { millGlassesLow8(g, X, s, shock, k ? 15 : 12); },
    legs(g, s) { millLegsSit8(g, s); },
    top(g, s) {
      const A = COL.millennial.top;
      this.torso(g, s);
      const hy = T[1] + 10, hxL = T[0] - tw / 2 + 4, hxR = T[0] + tw / 2 - 4;
      if (k) { // arms out straight, the tablet at arm's length
        limb(g, [[106, 254], [104, 300], [hxL, hy]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
        limb(g, [[194, 252], [198, 300], [hxR, hy]], [26, 23, 21], { color: A, wash: true, seed: s + 14 });
      } else { // elbows tucked, the tablet up close under his nose
        limb(g, [[106, 254], [90, 304], [hxL, hy]], [26, 23, 20], { color: A, wash: true, seed: s + 12 });
        limb(g, [[194, 252], [212, 304], [hxR, hy]], [26, 23, 21], { color: A, wash: true, seed: s + 14 });
      }
      tabletBack(g, T[0], T[1], k ? 0.03 : -0.02, s + 40, { w: tw, h: th });
      hand(g, hxL, hy, -0.15, 13, s + 19, { kind: "fist", side: -1 });
      hand(g, hxR, hy, Math.PI + 0.15, 13, s + 20, { kind: "fist", side: 1 });
    },
  };
}
Object.assign(MILL.poses, {
  armchairTablet: millTablet8(0),
  armchairTabletB: millTablet8(1),
});
// ==== VIDEO08 END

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

/** video 02: named points of a pose in cell px (x right, y down; soles at y 500), e.g. anchors(gen, "sign").pen = the pen
 *  tip on the paper, .desk = a point on the desk top, fist / phone / cup / hand / palmL / palmR / podiumTop. {} if none.
 *  prop resolves aliases (millennial "yoga" + "icedcoffee" = "yogaCoffee"). */
export function anchors(gen, pose, prop) {
  const base = CHAR[gen.id] || MILL, C = personFor(gen, (prop && base.poses?.[pose]?.propPose?.[prop]) || pose);
  const A = Object.fromEntries(Object.entries(C.anchors || {}).map(([k, p]) => [k, toWorld(C.pose, p).map((v) => Math.round(v))]));
  return C.headAnchors ? { ...A, ...headAnchors04(C, gen) } : A; // video 04: points on the face (glasses camera, mouth)
}

const CUR0 = { ...CUR };
const MOUTH_JAW = { closed: 0, small: 0, o: 0.25, open: 0.3, wide: 0.5 };

export function drawCharacter(g, gen, opts = {}) {
  const { expr = "neutral", seed = 1, blink = 0, look = null, headDy = 0, pose = "default", prop = null, colors = null, mouth = null, eyePop = 1, eyeGlow = 0, twitch = 0, down = null, screenGlow = null } = opts || {};
  const base = CHAR[gen.id] || MILL, pz = (prop && base.poses?.[pose]?.propPose?.[prop]) || pose;
  const C = personFor(gen, pz), id = CHAR[gen.id] ? gen.id : "millennial";
  let ek = EXPR[expr] ? expr : "neutral";
  if ((ek === "cool" || ek === "shadesDown") && !C.F.shades) ek = "smug";
  const shock = ek === "shock", s = seed * 10, mo = mouth && MOUTHS[mouth] ? mouth : null;
  CUR = {
    expr: ek, blink: clamp01(Number(blink) || 0), look: Math.max(-1, Math.min(1, Number(look ?? C.look ?? 0) || 0)), headDy: Number(headDy) || 0,
    pose: C === base ? "default" : pz, prop, mouth: mo, jaw: mo ? MOUTH_JAW[mo] : EXPR[ek].jaw || 0,
    eyePop: Math.max(0.2, Number(eyePop) || 1), eyeGlow: clamp01(Number(eyeGlow) || 0),
    twitch: clamp01(Number(twitch) || 0), chin: Math.max(C.chin || 0, EXPR[ek].chin || 0),
  };
  // video 03: gaze down (pose default, opts.down overrides), full cheeks (expression), screen light on the face
  CUR.down = clamp01(Number(down ?? C.down ?? 0) || 0); CUR.dlid = CUR.down * 0.36;
  CUR.puff = EXPR[ek].puff || 0; CUR.glow = clamp01(Number(screenGlow ?? C.glow ?? 0) || 0);
  // video 04: headphones "head" | "neck" | "off", smartGlasses on/off + glassesLight 0..1 (camera light), lip quiver phase
  CUR.phones = String(opts?.headphones ?? C.phones ?? "head");
  CUR.glasses = (opts?.smartGlasses ?? C.glasses) ? 1 : 0; CUR.led = clamp01(Number(opts?.glassesLight ?? 1) || 0);
  CUR.quiver = Number(opts?.quiver) || 0;
  if (opts?.bedhead) CUR.bedhead = true; // video 07: messy morning hair (Alpha)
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
    if (CUR.phones === "neck" && !CUR.neckDone && C.neckPhones) C.neckPhones(g, s + 5); // video 04 (poses draw it under their arms)
    drawHead(g, C, s + 3, shock);
    C.after?.(g, s + 4, shock);
    g.restore();
  } finally {
    COL[id] = col0;
    CUR = { ...CUR0 };
  }
}
