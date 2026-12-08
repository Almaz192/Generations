// caricature: "Caricature: noses and ears".
// Construction rules (enough to draw a sixth person):
//  * Head = lumpy potato `blob` (own nTop/nBot/egg/asym/rot per person, wobble ~0.03). Face turned a little toward `d`.
//  * Eyes small and close together (white ovals + pupil, lids for attitude). Brows heavy tapered ink, drawn last.
//  * Nose = one closed brush shape (bridge -> tip -> wing) that grows with age; ears = blobs with a C-fold, also growing.
//  * Bodies = soft sacks, limbs = tapered tubes, mitten hands, real shoes. Every shape: flat fill + ONE cool flat
//    shadow (light from top-left) + warm-ink brush outline, heavier at the bottom-right.
import { TAU, blob, roundPoly, arcPts, smooth, wobble, outline, stroke, fill, flatShadow, dab, mix, lerp, lerpP, clip, movePts, rotPts, CELL } from "../brush.js";

export const meta = { id: "caricature", name: "Caricature: noses and ears", bg: "#f3e5c8" };

// ---------------- system ----------------
const PI = Math.PI;
const INK = "#2c1a12";             // warm dark ink
const COOL = "#3e4d8c";            // the one shadow tint
const shade = (c, k = 0.3) => mix(c, COOL, k);
const HEAVY = PI * 0.36;           // outline weight points bottom-right (shadow side)
const LW = 4.6;                    // body outline weight
const PAPER = "#fbf5e6";           // eye whites, teeth
const MOUTH = "#5e1e22", TONGUE = "#d9655c", BLUSH = "#f07c6a";

/** flat fill + one hard cool shadow + brush outline */
function shape(g, pts, color, o = {}) {
  const s = o.sh ?? 6;
  fill(g, pts, color);
  if (s > 0) flatShadow(g, pts, o.shadow ?? shade(color, o.sk ?? 0.3), -0.75 * s, -s);
  if (o.w !== 0) outline(g, pts, { w: o.w ?? LW, seed: o.seed ?? 1, color: INK, heavy: HEAVY, k: o.k ?? 0.6, over: o.over ?? 0.05, jit: 0.2 });
}
const line = (g, pts, w, seed, o = {}) =>
  stroke(g, pts, { w, seed, color: o.color ?? INK, taper: o.taper ?? [0.25, 0.35], tip: o.tip ?? 0.12, jit: o.jit ?? 0.18, press: o.press });

/** closed tube around a centre line (limbs, sleeves, cane) */
function tube(path, w0, w1, o = {}) {
  const P = smooth(path, false, 2), n = P.length;
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const W = P.map((_, i) => { const s = i / (n - 1); return lerp(w0, w1, s) * (1 + (o.bulge || 0) * Math.sin(PI * s)); });
  const L = P.map((p, i) => [p[0] + N[i][0] * W[i] / 2, p[1] + N[i][1] * W[i] / 2]);
  const R = P.map((p, i) => [p[0] - N[i][0] * W[i] / 2, p[1] - N[i][1] * W[i] / 2]);
  const an = (i) => Math.atan2(N[i][1], N[i][0]);
  const capE = arcPts(P[n - 1][0], P[n - 1][1], W[n - 1] / 2, W[n - 1] / 2, an(n - 1), an(n - 1) - PI, 8).slice(1, -1);
  const capS = arcPts(P[0][0], P[0][1], W[0] / 2, W[0] / 2, an(0) + PI, an(0), 8).slice(1, -1);
  const pts = [...L, ...capE, ...R.reverse(), ...capS];
  return o.wob === 0 ? pts : wobble(pts, o.wob ?? 0.6, o.seed ?? 1, true);
}

/** trouser leg: top -> knee -> hem, flat-ish ends */
function pantLeg(top, knee, bot, w0, wk, w1, seed) {
  const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  const n0 = nrm(top, knee), n1 = nrm(top, bot), n2 = nrm(knee, bot);
  const off = (p, n, w, s) => [p[0] + s * n[0] * w / 2, p[1] + s * n[1] * w / 2];
  const pts = [off(top, n0, w0, 1), off(knee, n1, wk, 1), off(bot, n2, w1, 1), off(bot, n2, w1, -1), off(knee, n1, wk, -1), off(top, n0, w0, -1)];
  return wobble(roundPoly(pts, [3, 40, 4, 4, 40, 3]), 0.6, seed);
}

/** soft sack torso */
function sack(cx, top, bot, o) {
  const { sh, mid, hem, lean = 0, belly = 0, slope = 12, neck = 12, midY = 0.55, d = 1, hemC = 5, seed = 1, hump = 0 } = o;
  const h = bot - top, tx = cx + lean, hr = d < 0 ? hump : 0, hl = d > 0 ? hump : 0;   // hump = rounded upper back, behind the face side
  const P = [
    [tx - neck, top], [tx, top + 4], [tx + neck, top],
    [tx + sh * 0.8 + hr * 0.3, top + slope * 0.55 - hr], [tx + sh + hr * 0.4, top + slope * 1.4 - hr * 0.5],
    [cx + lean * 0.4 + mid + Math.max(0, d) * belly, top + h * midY],
    [cx + hem, bot - 3], [cx, bot + hemC], [cx - hem, bot - 3],
    [cx + lean * 0.4 - mid - Math.max(0, -d) * belly, top + h * midY],
    [tx - sh - hl * 0.4, top + slope * 1.4 - hl * 0.5], [tx - sh * 0.8 - hl * 0.3, top + slope * 0.55 - hl],
  ];
  return wobble(smooth(P, true, 1.5), 0.7, seed);
}

/** mitten hand: wrist at (x, y), fingers toward angle `ang`; thumb on +x side (o.flip mirrors) */
function mitten(g, x, y, ang, s, skin, seed, o = {}) {
  const f = o.flip ? -1 : 1, r = ang - PI / 2, c = Math.cos(r), si = Math.sin(r);
  const T = (pts) => pts.map(([u, v]) => [x + (u * f * c - v * si) * s, y + (u * f * si + v * c) * s]);
  const len = o.fist ? 0.8 : 1;
  const palm = T([[-0.4, -0.15], [-0.52, 0.35], [-0.5, 0.8 * len], [-0.3, 1.12 * len], [0.02, 1.2 * len], [0.32, 1.06 * len], [0.45, 0.72 * len], [0.42, 0.3], [0.36, -0.15]]);
  const thumb = T([[0.22, 0.12], [0.55, 0.22], [0.8, 0.48], [0.76, 0.72], [0.55, 0.72], [0.3, 0.55]]);
  shape(g, smooth(palm, true, 1), skin, { w: 3.1, seed, sh: s * 0.16 });
  shape(g, smooth(thumb, true, 1), skin, { w: 2.8, seed: seed + 1, sh: s * 0.1 });
  line(g, T([[-0.1, 0.7 * len], [-0.08, 1.04 * len]]), 2, seed + 2, { taper: [0.3, 0.5] });
}
/** sleeve tube + mitten that comes fully out of the cuff. o: { s, ang, flip, fist, ext, skinArm (bare forearm path) } */
function arm(g, C, path, w0, w1, color, seed, o = {}) {
  const n = path.length, p = path[n - 1], q = path[n - 2];
  const dir = Math.atan2(p[1] - q[1], p[0] - q[0]), ext = w1 * (o.ext ?? 0.36);
  const wx = p[0] + Math.cos(dir) * ext, wy = p[1] + Math.sin(dir) * ext;
  if (o.under) o.under(wx, wy);
  mitten(g, wx, wy, o.ang ?? dir, o.s ?? 20, C.S.skin, seed, { flip: o.flip, fist: o.fist });
  shape(g, tube(path, w0, w1, { seed: seed + 3 }), color, { seed: seed + 4, sh: 5 });
}
/** draw fn only outside the head (plus its outline), so ears can sit on top of hair */
function outsideHead(g, H, fn) {
  const P = H.pts.map((p) => {
    const dx = p[0] - H.cx, dy = p[1] - H.cy, l = Math.hypot(dx, dy) || 1;
    const off = 0.42 * 5.4 * (1 + 0.6 * Math.cos(Math.atan2(dy, dx) - HEAVY));
    return [p[0] + (dx / l) * off, p[1] + (dy / l) * off];
  });
  g.save(); g.beginPath(); g.rect(-4000, -4000, 8000, 8000);
  P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath(); g.clip("evenodd"); fn(); g.restore();
}
/** cloud-like tuft (scalloped contour: rounded bumps, sharp valleys) */
function fluff(cx, cy, rx, ry, bumps, seed, rot = 0) {
  const pts = [];
  for (let i = 0; i < 90; i++) {
    const t = (i / 90) * TAU, k = 1 + 0.2 * Math.abs(Math.sin((bumps * t) / 2 + seed));
    const x = rx * k * Math.cos(t), y = ry * k * Math.sin(t);
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return wobble(pts, 0.6, seed);
}

/** shoe standing on the sole line; dir = which way the toe points */
function shoe(g, x, dir, L, Hh, color, sole, seed, o = {}) {
  const y = CELL.sole, sH = o.soleH ?? 5;
  const heel = x - dir * L * 0.35, toe = x + dir * L * 0.65;
  const up = [
    [heel, y - sH + 1], [heel - dir * 1.5, y - Hh * 0.75], [x - dir * L * 0.12, y - Hh],
    [x + dir * L * 0.18, y - Hh * 0.92], [x + dir * L * 0.42, y - Hh * 0.55], [toe, y - Hh * 0.33], [toe + dir * 1, y - sH + 1],
  ];
  shape(g, wobble(smooth(up, true, 1.2), 0.5, seed), color, { w: 4, seed, sh: 3 });
  if (o.lace) line(g, [[x - dir * L * 0.02, y - Hh * 0.8], [x + dir * L * 0.2, y - Hh * 0.62]], 2.2, seed + 3);
  if (sH > 0) {
    const sp = wobble(roundPoly([[heel - dir * 2.5, y - sH], [toe + dir * 3, y - sH], [toe + dir * 3, y], [heel - dir * 2.5, y]], 3), 0.4, seed + 1);
    shape(g, sp, sole, { w: 3.4, seed: seed + 2, sh: 0 });
  }
}

// ---------------- head geometry ----------------
function headGeom(S, expr) {
  const h = S.head, jaw = expr === "shock" ? h.b * 0.12 : 0;
  const x = CELL.cx + S.hx, y = S.hy;
  const pts = blob(x, y + jaw / 2, h.a, h.b + jaw / 2, { nTop: h.nTop, nBot: h.nBot, egg: h.egg, asym: h.asym, rot: h.rot, wob: h.wob, seed: S.hseed });
  return { x, y, cx: x, cy: y + jaw / 2, a: h.a, b: h.b, jaw, pts, d: S.d, fx: x + S.d * h.a * 0.12 };
}
function onHead(H, t, off = 0) {
  const n = H.pts.length, f = ((((t / TAU) % 1) + 1) % 1) * n, i = Math.floor(f), u = f - i;
  const p = lerpP(H.pts[i % n], H.pts[(i + 1) % n], u);
  const dx = p[0] - H.cx, dy = p[1] - H.cy, l = Math.hypot(dx, dy) || 1;
  return [p[0] + (dx / l) * off, p[1] + (dy / l) * off];
}
function edgeX(H, y, side) {
  let best = null;
  for (const p of H.pts) if (Math.abs(p[1] - y) < 3 && (best === null || side * p[0] > side * best)) best = p[0];
  return best ?? H.x + side * H.a;
}

// ---------------- face parts ----------------
/** Nose = one closed brush shape, never a tube-with-a-ball: a WEDGE broad at the base (wing behind, tip turned to the
 *  facing side d), optional bridge bump + hook (aquiline), or for old age a wide ruddy POTATO with a big wing lobe.
 *  N.R = base size, N.len = length (units of head a). Returns outline points + nostril + wing crease. */
function nosePts(x, y, d, a, N) {
  const T = (P) => P.map(([u, v]) => [x + d * u, y + v]);
  if (N.type === "button") {
    const R = N.R * a, cy = y + N.len * a;
    return { pts: blob(x + d * R * 0.25, cy, R * 1.08, R * 0.86, { nTop: 2, nBot: 2.3, rot: d * 0.15, wob: 0.04, seed: 5, n: 60 }), button: [cy + R * 0.38, R] };
  }
  const W = N.R * a, L = N.len * a, px = (N.proj ?? 0.6) * W, top = (N.bw ?? 0.14) * W;
  const hook = (N.hook ?? 0) * W, up = (N.up ?? 0) * W, bump = (N.bump ?? 0) * W;
  if (N.type === "potato") {
    const P = [[-top, 0], [top, -0.02 * W], [top + px * 0.5 + 0.12 * W, L * 0.4], [px + 0.72 * W, L - 0.1 * W], [px + 0.62 * W, L + 0.42 * W],
      [px + 0.05 * W, L + 0.56 * W], [-0.45 * W, L + 0.5 * W], [-0.92 * W, L + 0.22 * W], [-0.82 * W, L - 0.22 * W], [-top - 0.3 * W, L * 0.45]];
    return { pts: smooth(T(P), true, 1), nos: T([[px * 0.2 - 0.05 * W, L + 0.36 * W]])[0], noR: [0.2 * W, 0.1 * W],
      crease: T([[-0.38 * W, L - 0.3 * W], [-0.62 * W, L + 0.02 * W], [-0.4 * W, L + 0.34 * W]]) };
  }
  const P = [[-top, 0], [top, -0.02 * W], [top + px * 0.45 + bump, L * 0.45], [px + 0.22 * W, L - 0.04 * W - up],
    [px + 0.04 * W, L + 0.2 * W + hook - up * 0.5], [px * 0.35, L + 0.28 * W], [-0.5 * W, L + 0.26 * W], [-0.86 * W, L - 0.04 * W], [-0.4 * W, L * 0.5]];
  return { pts: smooth(T(P), true, 1), nos: T([[px * 0.25 - 0.08 * W, L + 0.12 * W]])[0], noR: [0.2 * W, 0.09 * W],
    crease: T([[-0.36 * W, L - 0.28 * W], [-0.56 * W, L - 0.02 * W], [-0.32 * W, L + 0.16 * W]]) };
}

function faceLayout(C) {
  const { S, H } = C, a = H.a, N = S.nose;
  C.ey = H.y + S.eye.y * H.b;
  C.nx = H.fx; C.ny = C.ey + (0.03 + (N.drop ?? 0)) * a;
  C.nose = nosePts(C.nx, C.ny, H.d, a, N);
  C.noseBot = Math.max(...C.nose.pts.map((p) => p[1]));
  C.mx = H.fx + H.d * 0.05 * a;
  C.my = Math.max(H.y + S.mouth.y * H.b, C.noseBot + 0.14 * a);
  C.ears = {};
  for (const side of [-1, 1]) {
    const E = S.ear, front = side === H.d, s = E.s * a * (front ? 0.88 : 1);
    const yc = C.ey + s * (0.16 + (E.drop ?? 0));
    C.ears[side] = { s, yc, xe: edgeX(H, yc, side) + side * s * (front ? 0.17 : 0.27) };
  }
}

function drawEar(g, C, side) {
  const { S, H } = C, E = S.ear, { s, yc, xe } = C.ears[side], rot = side * 0.2;
  const ep = blob(xe, yc, s * 0.37, s * 0.5, { nTop: 2.3, nBot: 1.7, egg: -(0.2 + (E.lobe ?? 0)), rot, wob: 0.05, seed: S.hseed + side * 3.3 });
  outsideHead(g, H, () => {
    shape(g, ep, S.skin, { w: 4.2, seed: C.sd(70 + side), sh: s * 0.12 });
    dab(g, xe - side * s * 0.0, yc + s * 0.04, s * 0.1, s * 0.16, shade(S.skin, 0.3), C.sd(72 + side), rot);
    const a0 = side > 0 ? -0.6 * PI : -0.4 * PI, a1 = side > 0 ? 0.42 * PI : -1.42 * PI;
    line(g, arcPts(xe + side * s * 0.05, yc - s * 0.06, s * 0.2, s * 0.3, a0, a1, 16, rot), 2.6, C.sd(74 + side), { taper: [0.2, 0.5] });
  });
}

function drawEyes(g, C) {
  const { S, H } = C, a = H.a, E = S.eye, d = H.d, shock = C.expr === "shock";
  C.eyes = [];
  for (const side of [-1, 1]) {
    const k = side === d ? 0.92 : 1.0;
    if (shock) {
      const r = (side === d ? 0.25 : 0.28) * a * (E.shockK ?? 1);
      const ex = H.fx + side * (0.27 + (side === d ? 0 : 0.02)) * a, ey = C.ey - 0.1 * a + (side > 0 ? -1.2 : 0.8);
      const ep = blob(ex, ey, r, r * 1.07, { nTop: 2.1, nBot: 1.9, wob: 0.035, seed: C.sd(30 + side), rot: side * 0.1 });
      fill(g, ep, PAPER);
      dab(g, ex + d * r * 0.08, ey + r * 0.06, 0.05 * a, 0.055 * a, INK, C.sd(34 + side));
      outline(g, ep, { w: 3.4, seed: C.sd(32 + side), color: INK, heavy: HEAVY, k: 0.5 });
      C.eyes.push({ ex, ey, rx: r, ry: r * 1.07, side });
    } else {
      const rx = E.r * a * k, ry = E.r * 1.2 * a * k;
      const ex = H.fx + side * E.sp * a, ey = C.ey + (side > 0 ? -0.8 : 0.6);
      const ep = blob(ex, ey, rx, ry, { nTop: 2, nBot: 2.2, wob: 0.05, seed: C.sd(30 + side), rot: side * 0.12 });
      fill(g, ep, PAPER);
      clip(g, ep, () => dab(g, ex + d * rx * (E.look ?? 0.32), ey + ry * 0.1, rx * E.pupil, ry * E.pupil * 0.92, INK, C.sd(34 + side)));
      const lid = E.lid[side < 0 ? 0 : 1];
      const ly = ey - ry + 2 * ry * lid;
      if (lid > 0) clip(g, ep, () => { g.fillStyle = S.skin; g.fillRect(ex - rx * 2, ey - ry * 3, rx * 4, ly - (ey - ry * 3)); });
      outline(g, ep, { w: 2.3, seed: C.sd(32 + side), color: INK, heavy: HEAVY, k: 0.45 });
      if (lid > 0) line(g, [[ex - rx * 1.25, ly + side * 0.6], [ex, ly - 0.4], [ex + rx * 1.25, ly - side * 0.6]], 3.2, C.sd(36 + side), { taper: [0.2, 0.3] });
      if (E.lash) line(g, [[ex + side * rx * 0.8, ly - ry * 0.05], [ex + side * rx * 1.5, ly - ry * 0.45]], 2.6, C.sd(38 + side), { taper: [0.1, 0.7] });
      C.eyes.push({ ex, ey, rx, ry, side, ly });
    }
  }
}

function drawBrows(g, C) {
  const { S, H } = C, a = H.a, B = S.brow, shock = C.expr === "shock";
  for (const e of C.eyes) {
    const side = e.side, i = side < 0 ? 0 : 1;
    const [inn, out, arch] = shock ? (B.shock?.[i] ?? [-0.12, 0.0, 0.1]) : B.n[i];
    const by = e.ey - e.ry - (shock ? 0.16 : 0.1) * a;
    const xi = e.ex - side * (shock ? e.rx * 0.45 : 0.05 * a), xo = e.ex + side * (shock ? e.rx + 0.08 * a : 0.27 * a);
    const pi = [xi, by + inn * a], po = [xo, by + out * a];
    const pm = [lerp(xi, xo, 0.42), by + ((inn + out) / 2 - arch) * a];
    const w = B.w * a;
    if (B.bushy) {
      line(g, [pi, pm, po], w + 3, C.sd(40 + side), { taper: [0.08, 0.4], tip: 0.3, jit: 0.35 });
      line(g, [pi, pm, po], w - 1.2, C.sd(40 + side), { taper: [0.08, 0.45], tip: 0.3, color: B.color, jit: 0.35 });
      for (let j = 0; j < 3; j++) {
        const p = lerpP(pi, po, 0.2 + j * 0.3);
        line(g, [[p[0], p[1] - w * 0.15], [p[0] + side * w * 0.5, p[1] - w * 0.85]], 2.2, C.sd(44 + j + side), { taper: [0.1, 0.8] });
      }
    } else {
      if (B.key) line(g, [pi, pm, po], w + 4, C.sd(40 + side), { taper: [0.06, 0.38], tip: 0.4, jit: 0.22, color: S.skin });
      line(g, [pi, pm, po], w, C.sd(40 + side), { taper: [0.08, 0.42], tip: 0.25, jit: 0.22 });
    }
  }
}

function drawNose(g, C) {
  const { S, H } = C, a = H.a, d = H.d, N = S.nose, R = N.R * a, K = C.nose, pts = K.pts;
  clip(g, H.pts, () => fill(g, movePts(pts, Math.min(R * 0.32, 6), Math.min(R * 0.3, 5.5)), shade(S.skin, 0.3)));   // hard cast shadow
  shape(g, pts, N.color ?? S.skin, { w: 3.8, sh: R * 0.35, seed: C.sd(81) });
  if (K.button) {
    const [ty] = K.button;
    dab(g, C.nx - R * 0.28 + d * R * 0.2, ty, R * 0.17, R * 0.12, INK, C.sd(82), -0.3);
    dab(g, C.nx + R * 0.42 + d * R * 0.2, ty - 0.5, R * 0.15, R * 0.11, INK, C.sd(83), 0.3);
  } else {
    dab(g, K.nos[0], K.nos[1], K.noR[0], K.noR[1], INK, C.sd(82), d * 0.25);
    line(g, K.crease, 2.4, C.sd(84), { taper: [0.3, 0.3] });
  }
}

function drawMouth(g, C) {
  const { S, H } = C, a = H.a, d = H.d, M = S.mouth, mx = C.mx, my = C.my;
  if (C.expr === "shock") {
    const mw = (M.sw ?? 0.2) * a, mh = (M.sh ?? 0.28) * a, cy = my + mh * 0.75;
    const mp = blob(mx, cy, mw, mh, { nTop: 2.3, nBot: 1.9, egg: -0.12, rot: d * 0.07, wob: 0.05, seed: C.sd(50) });
    fill(g, mp, MOUTH);
    clip(g, mp, () => {
      fill(g, blob(mx + d * mw * 0.15, cy + mh * 0.9, mw * 0.8, mh * 0.45, { wob: 0.05, seed: C.sd(51) }), TONGUE);
      if (M.teeth !== false) {
        fill(g, blob(mx, cy - mh * 1.0, mw * 1.2, mh * 0.32, { wob: 0.04, seed: C.sd(53) }), PAPER);
        if (M.gap) fill(g, blob(mx + d * mw * 0.18, cy - mh * 0.78, mw * 0.13, mh * 0.12, { wob: 0.05, seed: C.sd(54) }), MOUTH);
      }
    });
    outline(g, mp, { w: 3.6, seed: C.sd(52), color: INK, heavy: HEAVY, k: 0.5 });
    return;
  }
  const A = (u, v) => [mx + u * a, my + v * a];
  switch (M.type) {
    case "grin": {
      const mp = smooth([A(-0.26, -0.04), A(0, -0.02), A(0.25, -0.09), A(0.13, 0.11), A(-0.1, 0.12)], true, 1);
      fill(g, mp, MOUTH);
      clip(g, mp, () => {
        fill(g, blob(mx, my - 0.1 * a, 0.36 * a, 0.12 * a, { wob: 0.06, seed: C.sd(54), rot: -0.08 }), PAPER);
        fill(g, blob(mx + 0.065 * a, my - 0.04 * a, 0.035 * a, 0.08 * a, { wob: 0.08, seed: C.sd(59) }), MOUTH);
        fill(g, blob(mx - 0.02 * a, my + 0.12 * a, 0.12 * a, 0.06 * a, { wob: 0.05, seed: C.sd(55) }), TONGUE);
      });
      outline(g, mp, { w: 3, seed: C.sd(56), color: INK, heavy: HEAVY, k: 0.5 });
      line(g, [A(-0.29, -0.09), A(-0.27, -0.01)], 2.2, C.sd(57));
      line(g, [A(0.27, -0.14), A(0.29, -0.06)], 2.2, C.sd(58));
      break;
    }
    case "flat":
      line(g, [A(-0.14, 0.01), A(0.02, 0.015), A(0.13, 0.035)], 3.2, C.sd(57), { taper: [0.3, 0.3] });
      line(g, [A(-0.05, 0.095), A(0.05, 0.09)], 2.2, C.sd(58), { taper: [0.4, 0.4] });
      break;
    case "meh":   // bored sideways smirk: flat, one corner tucked up, tiny lower lip
      line(g, [A(-d * 0.15, 0.03), A(-d * 0.02, 0.03), A(d * 0.12, -0.01)], 3.2, C.sd(57), { taper: [0.3, 0.25] });
      line(g, [A(d * 0.145, -0.035), A(d * 0.155, 0.015)], 2, C.sd(58));
      line(g, [A(-d * 0.05, 0.1), A(d * 0.04, 0.095)], 2.2, C.sd(59), { taper: [0.4, 0.4] });
      break;
    case "half":
      line(g, [A(-d * 0.17, 0.02), A(0, 0.035), A(d * 0.16, -0.02)], 3.2, C.sd(57), { taper: [0.3, 0.3] });
      break;
    case "smirk":
      line(g, [A(-d * 0.18, 0.015), A(-d * 0.02, 0.035), A(d * 0.16, -0.045)], 3.4, C.sd(57), { taper: [0.3, 0.25] });
      line(g, [A(d * 0.2, -0.085), A(d * 0.215, -0.01)], 2.2, C.sd(58));
      break;
    case "frown":
      line(g, [A(-0.2, 0.07), A(-0.06, 0.005), A(0.1, 0.01), A(0.21, 0.08)], 3.4, C.sd(57), { taper: [0.25, 0.25] });
      line(g, [A(-0.06, 0.1), A(0.06, 0.1)], 2.2, C.sd(58), { taper: [0.4, 0.4] });
      break;
  }
}

function drawLines(g, C) {
  const { S, H } = C, a = H.a, d = H.d, L = S.lines || [], shock = C.expr === "shock";
  const has = (k) => L.includes(k);
  if (has("blush")) for (const side of [-1, 1]) fill(g, blob(H.fx + side * 0.46 * a, C.ey + 0.34 * a, 0.13 * a, 0.08 * a, { wob: 0.06, seed: C.sd(90 + side) }), mix(S.skin, BLUSH, 0.45));
  if (has("freckles")) for (const side of [-1, 1]) for (let j = 0; j < 3; j++)
    dab(g, H.fx + side * (0.36 + 0.09 * j) * a, C.ey + (0.24 + 0.05 * ((j * 7) % 3)) * a, 1.5, 1.4, mix(S.skin, "#7a3e22", 0.55), C.sd(92 + j + side * 5));
  for (const e of C.eyes) {
    if (has("bags") && !shock) line(g, [[e.ex - e.rx * 0.9, e.ey + e.ry * 1.5], [e.ex, e.ey + e.ry * 1.75], [e.ex + e.rx * 0.9, e.ey + e.ry * 1.5]], 2.2, C.sd(100 + e.side), { taper: [0.4, 0.4] });
    if (has("crow")) for (let j = -1; j <= 1; j++)
      line(g, [[e.ex + e.side * (e.rx + 0.05 * a), e.ey + j * 0.06 * a], [e.ex + e.side * (e.rx + 0.15 * a), e.ey + j * 0.11 * a]], 2, C.sd(104 + j + e.side * 3), { taper: [0.2, 0.6] });
  }
  if (has("folds") || has("smile")) {
    const long = has("folds");
    for (const side of [-1, 1]) {
      const x0 = C.nx + side * 0.26 * a + d * 0.06 * a, y0 = C.noseBot - (long ? 0.12 : 0.05) * a;
      const pts = long
        ? [[x0, y0], [C.mx + side * 0.33 * a, C.my - 0.02 * a], [C.mx + side * 0.3 * a, C.my + 0.18 * a]]
        : [[x0, y0], [C.mx + side * 0.3 * a, C.my - 0.03 * a], [C.mx + side * 0.27 * a, C.my + 0.06 * a]];
      line(g, pts, 2.4, C.sd(110 + side), { taper: [0.3, 0.5] });
    }
  }
  const nf = has("forehead3") ? 3 : has("forehead1") ? 1 : 0;
  for (let j = 0; j < nf; j++) {
    const y = C.ey - (0.5 + j * 0.11 + (shock ? 0.14 : 0)) * a, w = (0.3 - j * 0.04) * a;
    line(g, [[H.fx - w, y + 0.02 * a], [H.fx - w * 0.2, y - (shock ? 0.05 : 0.015) * a], [H.fx + w * 0.4, y], [H.fx + w, y + 0.03 * a]], 2.2, C.sd(120 + j), { taper: [0.3, 0.4] });
  }
}

/** glasses in two passes: lenses + arms before the nose, bridge after it (a big nose overlaps the lenses) */
function drawGlasses(g, C, pass) {
  const { S, H } = C, a = H.a, d = H.d, shock = C.expr === "shock", G = S.glasses;
  if (!G) return;
  const metal = G === "reading", fw = metal ? 2.6 : 3.8;
  if (pass === 0) {
    C.lens = [];
    for (const e of C.eyes) {
      const r = shock ? (metal ? 0.19 * a : e.rx + 0.07 * a) : (metal ? 0.19 : 0.2) * a;
      const cy = shock ? (metal ? e.ey + e.ry + 0.06 * a : e.ey - 0.02 * a) : e.ey + (metal ? 0.09 : 0.01) * a;
      const lp = blob(e.ex, cy, r * (e.side === d ? 0.93 : 1), r * (metal ? 0.72 : 0.86), { nTop: metal ? 3.5 : 2.8, nBot: metal ? 2.2 : 2.6, wob: 0.03, seed: C.sd(130 + e.side) });
      outline(g, lp, { w: fw, seed: C.sd(132 + e.side), color: INK, heavy: HEAVY, k: 0.4 });
      C.lens.push({ x: e.ex, y: cy, r, side: e.side, top: cy - r * (metal ? 0.72 : 0.86) });
      const ear = C.ears[e.side];
      line(g, [[e.ex + e.side * r * 0.98, cy - r * 0.35], [ear.xe - e.side * ear.s * 0.1, ear.yc - ear.s * 0.3]], fw * 0.75, C.sd(136 + e.side), { taper: [0.05, 0.3] });
    }
  } else {
    const [l, r] = C.lens[0].side < 0 ? C.lens : [C.lens[1], C.lens[0]];
    const y = Math.min(l.top, r.top) + (metal ? 0.05 : 0.06) * a;
    line(g, [[l.x + l.r * 0.92, y + 0.02 * a], [H.fx + d * 0.02 * a, y - 0.04 * a], [r.x - r.r * 0.92, y + 0.02 * a]], fw * 0.85, C.sd(134), { taper: [0.1, 0.1] });
  }
}

function drawHead(g, C) {
  const { S, H } = C;
  faceLayout(C);
  fill(g, H.pts, S.skin);
  flatShadow(g, H.pts, shade(S.skin), -6, -8);
  outline(g, H.pts, { w: 5.4, seed: C.sd(20), color: INK, heavy: HEAVY, k: 0.6, over: 0.06 });
  if (S.beard) S.beard(g, C);
  drawEyes(g, C);
  drawLines(g, C);
  drawGlasses(g, C, 0);
  drawNose(g, C);
  drawGlasses(g, C, 1);
  drawMouth(g, C);
}

// ---------------- the five people ----------------
// ---- Gen Alpha: round melon head, button nose, mop, hoodie, tablet, headphones ----
function hairAlpha(g, C) {
  const { H, S } = C, a = H.a, b = H.b, out = [], N = 22;
  for (let i = 0; i <= N; i++) {
    const t = PI * 0.95 + PI * 1.1 * (i / N);
    out.push(onHead(H, t, 3 + 6 * Math.sin((PI * i) / N) + (i % 3 === 1 ? 6 : 0) + (i === 12 ? 10 : 0)));
  }
  const F = [], n = 10;
  for (let j = 0; j <= n; j++) {
    const u = 1 - (2 * j) / n;
    F.push([H.x + u * a * 0.92, H.y - b * 0.44 + b * 0.36 * u ** 4 + (j % 2 ? b * 0.12 : 0)]);
  }
  const hp = wobble(roundPoly([...out, ...F], 3.5), 0.8, C.sd(60));
  shape(g, hp, S.hairC, { seed: C.sd(61), sh: 6, w: 4.6 });
  for (const [t, o] of [[1.3, -8], [1.55, -6], [1.75, -9]]) {
    const p = onHead(H, PI * t, o);
    line(g, [[p[0] - 5, p[1] + 3], [p[0], p[1] - 2], [p[0] + 5, p[1] + 1]], 2, C.sd(62 + t), { taper: [0.4, 0.5] });
  }
}
function bodyAlpha(g, C) {
  const { S, sd } = C, cx = 150;
  const HOOD = "#ff7f2a", PANTS = "#4f6db8", SHOE = "#e5443a", SOLE = "#f7f2e6";
  for (const s of [-1, 1]) shape(g, pantLeg([cx + s * 14, 426], [cx + s * 16, 460], [cx + s * 17, 488], 28, 25, 23, sd(1 + s)), PANTS, { seed: sd(3 + s), sh: 5 });
  shoe(g, cx - 18, -1, 34, 20, SHOE, SOLE, sd(5), { soleH: 7, lace: true });
  shoe(g, cx + 19, 1, 38, 20, SHOE, SOLE, sd(6), { soleH: 7, lace: true });
  const tp = sack(cx, 336, 446, { sh: 38, mid: 47, hem: 43, slope: 16, neck: 16, seed: sd(7) });
  shape(g, tp, HOOD, { seed: sd(8), sh: 9 });
  line(g, [[cx - 40, 432], [cx, 436], [cx + 41, 431]], 2.6, sd(9));
  shape(g, blob(cx + 2, 345, 44, 15, { wob: 0.04, seed: sd(11), nTop: 2.2 }), shade(HOOD, 0.12), { seed: sd(12), sh: 0, w: 4 });
  for (const s of [-1, 1]) { line(g, [[cx + s * 10, 352], [cx + s * 12, 368], [cx + s * 10, 380]], 2.4, sd(13 + s)); dab(g, cx + s * 10, 382, 2.6, 3.4, PAPER, sd(15 + s)); }
  // tablet held in both hands
  const tab = wobble(roundPoly(rotPts([[cx - 36, 384], [cx + 38, 382], [cx + 40, 430], [cx - 35, 432]], -0.06, cx, 407), 8), 0.5, sd(17));
  shape(g, tab, "#2fb5a5", { seed: sd(18), w: 4.2, sh: 5 });
  dab(g, cx + 27, 391, 3, 3, INK, sd(19));
  dab(g, cx - 12, 410, 6, 6, "#ffd23a", sd(20));
  for (const s of [-1, 1]) arm(g, C, [[cx + s * 30, 352], [cx + s * 56, 382], [cx + s * 50, 400]], 22, 19, HOOD, sd(21 + s * 4), { s: 17, ang: s < 0 ? 0.15 : PI - 0.15, flip: s > 0, ext: 0.2 });
}
function accAlpha(g, C) {
  const { sd } = C, cx = 150, PH = "#ffd23a";
  shape(g, tube([[cx - 34, 350], [cx - 10, 364], [cx + 14, 364], [cx + 38, 348]], 7, 7, { seed: sd(140) }), PH, { seed: sd(141), sh: 2, w: 3.4 });
  for (const s of [-1, 1]) shape(g, blob(cx + s * 37 + 2, 346, 11, 14, { wob: 0.05, seed: sd(142 + s), rot: s * 0.3 }), PH, { seed: sd(144 + s), sh: 4, w: 4 });
}

// ---- Gen Z: narrow egg, small upturned nose, curtain bangs, oversized sweater, phone ----
function midZ(g, C) {
  // long straight hair lying over the shoulders, open in the middle for the neck
  const { H, S } = C, a = H.a, b = H.b;
  const P = [onHead(H, PI * 1.5, 7), onHead(H, PI * 1.85, 10), [H.x + a * 1.22, H.y + b * 0.3], [H.x + a * 1.3, H.y + b * 1.1], [H.x + a * 1.34, H.y + b * 1.72], [H.x + a * 1.08, H.y + b * 1.62],
    [H.x + a * 0.82, H.y + b * 1.74], [H.x + a * 0.6, H.y + b * 0.92], [H.x - a * 0.6, H.y + b * 0.92], [H.x - a * 0.82, H.y + b * 1.74], [H.x - a * 1.08, H.y + b * 1.62],
    [H.x - a * 1.34, H.y + b * 1.72], [H.x - a * 1.3, H.y + b * 1.1], [H.x - a * 1.22, H.y + b * 0.3], onHead(H, PI * 1.15, 10)];
  const hp = wobble(roundPoly(P, [20, 20, 20, 30, 4, 10, 4, 14, 14, 4, 10, 4, 30, 20, 20]), 1, C.sd(60));
  shape(g, hp, S.hairC, { seed: C.sd(61), sh: 6 });
  for (const side of [-1, 1]) line(g, [[H.x + side * a * 1.08, H.y + b * 0.6], [H.x + side * a * 1.12, H.y + b * 1.2], [H.x + side * a * 1.06, H.y + b * 1.5]], 2, C.sd(62 + side), { taper: [0.3, 0.5], color: mix(S.hairC, "#9a8ad0", 0.35) });
}
function hairZ(g, C) {
  const { H, S } = C, a = H.a, b = H.b, tp = PI * 1.5 + H.d * 0.12;
  const part = onHead(H, tp, 2);
  for (const side of [-1, 1]) {
    const out = [];
    for (let i = 0; i <= 10; i++) out.push(onHead(H, tp + side * (i / 10) * PI * 0.62, 6 + 3 * Math.sin((PI * i) / 10)));
    const inner = [[H.x + side * a * 0.93, H.y - b * 0.02], [H.x + side * a * 0.72, H.y - b * 0.38], [H.fx + side * a * 0.36, H.y - b * 0.6], [part[0] + side * a * 0.06, part[1] + b * 0.22]];
    const P = [...out, ...inner];
    shape(g, wobble(smooth(P, true, 1.5), 0.6, C.sd(66 + side)), S.hairC, { seed: C.sd(68 + side), sh: 5, w: 4.4 });
  }
  line(g, [[part[0], part[1] + 2], [part[0] + H.d * 2, part[1] + b * 0.18]], 2.2, C.sd(69), { taper: [0.1, 0.6] });
}
function bodyZ(g, C) {
  const { S, sd, H } = C, cx = 150;
  const TOP = "#b6a3e8", JEANS = "#7f9fcb", SNEAK = "#f4f0e6", SOLE = "#e0d9c8";
  // hanging arm behind the sweater
  arm(g, C, [[cx + 38, 258], [cx + 56, 300], [cx + 57, 334]], 30, 27, TOP, sd(1), { s: 19, flip: true, ext: 0.22 });
  shoe(g, cx - 27, -1, 40, 18, SNEAK, SOLE, sd(5), { soleH: 10 });
  shoe(g, cx + 27, 1, 36, 18, SNEAK, SOLE, sd(6), { soleH: 10 });
  for (const s of [-1, 1]) shape(g, pantLeg([cx + s * 17, 330], [cx + s * 24, 410], [cx + s * 28, 484], 36, 46, 58, sd(7 + s)), JEANS, { seed: sd(9 + s), sh: 6 });
  line(g, [[cx + 2, 336], [cx + 1, 372]], 2.2, sd(11));
  shape(g, tube([[H.x - 1, H.y + H.b * 0.75], [cx, 252]], 17, 19, { seed: sd(12) }), shade(S.skin, 0.2), { seed: sd(13), sh: 0, w: 4 });
  const tp = sack(cx, 244, 344, { sh: 50, mid: 51, hem: 48, slope: 18, neck: 13, seed: sd(14) });
  shape(g, tp, TOP, { seed: sd(15), sh: 9 });
  line(g, [[cx - 46, 332], [cx, 336], [cx + 46, 331]], 2.4, sd(16));
  line(g, [[cx - 14, 252], [cx, 258], [cx + 14, 251]], 2.4, sd(17));
  // phone hand
  const ph = wobble(roundPoly(rotPts([[cx - 42, 264], [cx - 22, 264], [cx - 22, 298], [cx - 42, 298]], 0.22, cx - 32, 281), 4), 0.3, sd(18));
  shape(g, ph, "#f28fb2", { seed: sd(19), w: 3.6, sh: 3 });
  dab(g, cx - 31, 270, 2.4, 2.4, INK, sd(20));
  arm(g, C, [[cx - 40, 258], [cx - 66, 304], [cx - 50, 310]], 30, 25, TOP, sd(21), { s: 19, ang: -1.15, ext: 0.1 });
}
function accZ(g, C) {
  for (const side of [-1, 1]) { const e = C.ears?.[side]; if (e) shape(g, blob(e.xe, e.yc + e.s * 0.06, 3.6, 3.6, { wob: 0.06, seed: C.sd(150 + side) }), PAPER, { w: 2.2, sh: 0, seed: C.sd(152 + side) }); }
}

// ---- Millennial: long pear head, long nose, beard, glasses, cardigan, coffee ----
function hairMill(g, C) {
  const { H, S } = C, a = H.a, b = H.b, d = H.d, out = [];
  for (let i = 0; i <= 18; i++) { const t = PI * 0.97 + PI * 1.06 * (i / 18); out.push(onHead(H, t, 4 + 6 * Math.sin((PI * i) / 18) + (d > 0 ? 3 * i / 18 : 3 * (1 - i / 18)))); }
  const s = d;   // the swoop falls toward the face side
  const inner = [[H.x + a * 0.92, H.y - b * 0.18], [H.x + a * 0.66 * 1, H.y - b * 0.5], [H.x + s * a * 0.32, H.y - b * (s > 0 ? 0.48 : 0.6)], [H.x - s * a * 0.1, H.y - b * 0.6], [H.x - a * 0.62, H.y - b * 0.55], [H.x - a * 0.92, H.y - b * 0.18]];
  if (s < 0) inner.reverse();
  const hp = wobble(smooth([...out, ...(s > 0 ? inner : inner)], true, 1.5), 0.7, C.sd(60));
  shape(g, hp, S.hairC, { seed: C.sd(61), sh: 6 });
  for (let j = 0; j < 3; j++) line(g, [[H.x - s * a * (0.5 - j * 0.12), H.y - b * (0.86 - j * 0.02)], [H.x + s * a * (0.1 + j * 0.1), H.y - b * (0.78 - j * 0.04)], [H.x + s * a * (0.4 + j * 0.08), H.y - b * (0.6 - j * 0.03)]], 2, C.sd(62 + j), { taper: [0.3, 0.5] });
}
function beardMill(g, C) {
  const { H, S } = C, a = H.a, b = H.b, out = [];
  for (let i = 0; i <= 20; i++) out.push(onHead(H, PI * 0.02 + PI * 0.96 * (i / 20), 3));
  const mx = C.mx, my = C.my;
  const inner = [[H.x - a * 0.86, H.y + b * 0.05], [H.x - a * 0.6, H.y + b * 0.42], [mx - 0.3 * a, my - 0.04 * a], [mx - 0.14 * a, C.noseBot + 0.02 * a], [mx + 0.12 * a, C.noseBot + 0.02 * a], [mx + 0.3 * a, my - 0.05 * a], [H.x + a * 0.62, H.y + b * 0.42], [H.x + a * 0.86, H.y + b * 0.05]];
  const bp = wobble(smooth([...out, ...inner], true, 1.5), 0.7, C.sd(64));
  shape(g, bp, S.beardC, { seed: C.sd(65), sh: 5, w: 4 });
  if (C.expr !== "shock") fill(g, blob(mx + H.d * 0.01 * a, my + 0.07 * a, 0.1 * a, 0.045 * a, { wob: 0.06, seed: C.sd(66) }), mix(S.skin, BLUSH, 0.25));
}
function bodyMill(g, C) {
  const { S, sd, H } = C, cx = 150;
  const CARD = "#c88a3c", TEE = "#ebe5d5", PANTS = "#56688f", SHOE = "#f1ede2", SOLE = "#dcd3c1";
  arm(g, C, [[cx - 34, 264], [cx - 49, 304], [cx - 48, 338]], 22, 19, CARD, sd(1), { s: 20 });
  for (const s of [-1, 1]) shape(g, pantLeg([cx + s * 15, 346], [cx + s * 16, 420], [cx + s * 17, 488], 30, 26, 22, sd(4 + s)), PANTS, { seed: sd(6 + s), sh: 5 });
  shoe(g, cx - 19, -1, 34, 16, SHOE, SOLE, sd(8), { soleH: 5, lace: true });
  shoe(g, cx + 19, 1, 38, 16, SHOE, SOLE, sd(9), { soleH: 5, lace: true });
  shape(g, tube([[H.x - 2, H.y + H.b * 0.7], [cx + 2, 254]], 20, 22, { seed: sd(10) }), shade(S.skin, 0.2), { seed: sd(11), sh: 0, w: 4 });
  const tp = sack(cx, 250, 358, { sh: 41, mid: 40, hem: 42, slope: 24, neck: 14, lean: 7, d: 1, hump: 8, seed: sd(12) });
  fill(g, tp, CARD); flatShadow(g, tp, shade(CARD), -6, -8);
  clip(g, tp, () => { const tee = wobble(smooth([[cx - 12, 240], [cx + 18, 240], [cx + 16, 300], [cx + 20, 366], [cx - 14, 366], [cx - 10, 300]], true, 1.5), 0.6, sd(13)); fill(g, tee, TEE); flatShadow(g, tee, shade(TEE), -4, -5); });
  outline(g, tp, { w: LW, seed: sd(14), color: INK, heavy: HEAVY, k: 0.6 });
  line(g, [[cx - 10, 248], [cx - 11, 300], [cx - 13, 360]], 2.8, sd(15), { taper: [0.05, 0.1] });
  line(g, [[cx + 17, 248], [cx + 16, 300], [cx + 19, 360]], 2.8, sd(16), { taper: [0.05, 0.1] });
  for (let j = 0; j < 3; j++) dab(g, cx + 23, 290 + j * 22, 2.4, 2.4, INK, sd(17 + j));
  line(g, [[cx - 34, 330], [cx - 18, 331]], 2.2, sd(20));
  // coffee
  shape(g, tube([[cx + 36, 264], [cx + 58, 316], [cx + 42, 302]], 22, 19, { seed: sd(26) }), CARD, { seed: sd(27), sh: 5 });
  const cupX = cx + 25, cupY = 284;
  const cup = wobble(roundPoly([[cupX - 11, cupY - 16], [cupX + 11, cupY - 16], [cupX + 8, cupY + 16], [cupX - 8, cupY + 16]], 2.5), 0.4, sd(21));
  shape(g, cup, PAPER, { seed: sd(22), w: 3.4, sh: 4 });
  clip(g, cup, () => fill(g, [[cupX - 14, cupY - 4], [cupX + 14, cupY - 4], [cupX + 14, cupY + 8], [cupX - 14, cupY + 8]], "#9a6a43"));
  shape(g, wobble(roundPoly([[cupX - 13, cupY - 22], [cupX + 13, cupY - 22], [cupX + 13, cupY - 15], [cupX - 13, cupY - 15]], 2.5), 0.4, sd(23)), "#f4efe3", { seed: sd(24), w: 3.2, sh: 2 });
  mitten(g, cx + 44, 300, PI + 0.3, 19, S.skin, sd(25), { flip: true, fist: true });
}

// ---- Gen X: angular head, hawk nose, shoulder-length hair + grey streak, sunglasses, denim, hand on hip ----
function midX(g, C) {
  const { H, S } = C, a = H.a, b = H.b;
  const P = [onHead(H, PI * 1.5, 8), onHead(H, PI * 1.9, 11), [H.x + a * 1.22, H.y + b * 0.5], [H.x + a * 1.28, H.y + b * 1.08], [H.x + a * 1.45, H.y + b * 1.38], [H.x + a * 1.0, H.y + b * 1.34],
    [H.x + a * 0.5, H.y + b * 1.0], [H.x - a * 0.5, H.y + b * 1.0], [H.x - a * 1.0, H.y + b * 1.34], [H.x - a * 1.45, H.y + b * 1.4], [H.x - a * 1.28, H.y + b * 1.08], [H.x - a * 1.22, H.y + b * 0.5], onHead(H, PI * 1.1, 11)];
  shape(g, wobble(smooth(P, true, 1.5), 1, C.sd(60)), S.hairC, { seed: C.sd(61), sh: 7 });
}
function hairX(g, C) {
  const { H, S } = C, a = H.a, b = H.b, d = H.d, out = [];
  for (let i = 0; i <= 20; i++) { const t = PI * 0.92 + PI * 1.16 * (i / 20); out.push(onHead(H, t, 7 + 7 * Math.sin((PI * i) / 20))); }
  // side part on the back side, big bang sweeping toward the face side (d)
  const pk = -d;
  let inner = [[H.x + pk * a * 0.9, H.y + b * 0.02], [H.x + pk * a * 0.62, H.y - b * 0.42], [H.x + pk * a * 0.36, H.y - b * 0.72], [H.x - pk * a * 0.1, H.y - b * 0.55], [H.x - pk * a * 0.55, H.y - b * 0.3], [H.x - pk * a * 0.92, H.y + b * 0.08]];
  if (pk < 0) inner = inner.reverse();
  const hp = wobble(smooth([...out, ...inner], true, 1.5), 0.8, C.sd(62));
  shape(g, hp, S.hairC, { seed: C.sd(63), sh: 7 });
  // the grey streak is its own outlined lock, so it reads as hair (not as a shine)
  const path = [[H.x + pk * a * 0.4, H.y - b * 1.15], [H.x + pk * a * 0.02, H.y - b * 0.86], [H.x - pk * a * 0.42, H.y - b * 0.55], [H.x - pk * a * 0.8, H.y - b * 0.12], [H.x - pk * a * 0.95, H.y + b * 0.2]];
  const lock = tube(path, 13, 6, { seed: C.sd(64) });
  clip(g, hp, () => {
    fill(g, lock, "#bdb6b8");
    flatShadow(g, lock, shade("#bdb6b8"), -3, -4);
    outline(g, lock, { w: 2.2, seed: C.sd(65), color: INK, heavy: HEAVY, k: 0.4 });
  });
  line(g, [[H.x + pk * a * 0.62, H.y - b * 0.72], [H.x + pk * a * 0.8, H.y - b * 0.4], [H.x + pk * a * 0.84, H.y - b * 0.1]], 2, C.sd(66), { taper: [0.3, 0.5] });
}
function bodyX(g, C) {
  const { S, sd, H } = C, cx = 150;
  const JACKET = "#6a91c6", TEE = "#efe7d7", JEANS = "#5c6585", BOOT = "#6b3f26", SOLE = "#3a2a22";
  arm(g, C, [[cx - 36, 254], [cx - 50, 300], [cx - 49, 336]], 23, 20, JACKET, sd(1), { s: 20 });
  for (const s of [-1, 1]) shape(g, pantLeg([cx + s * 15, 340], [cx + s * 17, 410], [cx + s * 18, 470], 30, 26, 24, sd(4 + s)), JEANS, { seed: sd(6 + s), sh: 5 });
  for (const s of [-1, 1]) {
    const x = cx + s * 19, t = s;   // toe points outward
    const bt = wobble(roundPoly([[x - t * 13, 458], [x + t * 12, 458], [x + t * 13, 482], [x + t * 25, 488], [x + t * 26, 496], [x - t * 14, 496]], [3, 3, 8, 6, 3, 3]), 0.5, sd(8 + s));
    shape(g, bt, BOOT, { seed: sd(10 + s), w: 4, sh: 4 });
    line(g, [[x - t * 13, 466], [x + t * 12, 466]], 2, sd(12 + s), { taper: [0.1, 0.1] });
    shape(g, wobble(roundPoly([[x - t * 15, 494], [x + t * 27, 494], [x + t * 27, 500], [x - t * 15, 500]], 2), 0.3, sd(14 + s)), SOLE, { seed: sd(16 + s), w: 3, sh: 0 });
  }
  shape(g, tube([[H.x, H.y + H.b * 0.7], [cx, 248]], 18, 20, { seed: sd(16) }), shade(S.skin, 0.2), { seed: sd(17), sh: 0, w: 4 });
  const tp = sack(cx, 242, 350, { sh: 46, mid: 41, hem: 41, slope: 9, neck: 14, seed: sd(18) });
  fill(g, tp, JACKET); flatShadow(g, tp, shade(JACKET), -6, -8);
  clip(g, tp, () => { const tee = wobble(smooth([[cx - 14, 238], [cx + 14, 238], [cx + 12, 300], [cx + 10, 360], [cx - 10, 360], [cx - 12, 300]], true, 1.5), 0.6, sd(19)); fill(g, tee, TEE); flatShadow(g, tee, shade(TEE), -4, -5); });
  outline(g, tp, { w: LW, seed: sd(20), color: INK, heavy: HEAVY, k: 0.6 });
  for (const s of [-1, 1]) {
    const lap = wobble(smooth([[cx + s * 13, 244], [cx + s * 30, 246], [cx + s * 24, 262], [cx + s * 13, 284]], true, 1.2), 0.4, sd(21 + s));
    shape(g, lap, shade(JACKET, 0.1), { seed: sd(23 + s), w: 3.2, sh: 0 });
    line(g, [[cx + s * 13, 284], [cx + s * 12, 350]], 2.6, sd(25 + s), { taper: [0.05, 0.1] });
    line(g, [[cx + s * 22, 290], [cx + s * 38, 290]], 2.2, sd(27 + s));
    dab(g, cx + s * 30, 296, 2.2, 2.2, INK, sd(29 + s));
  }
  line(g, [[cx - 40, 336], [cx, 338], [cx + 40, 335]], 2.2, sd(31));
  // hand on hip
  arm(g, C, [[cx + 38, 256], [cx + 72, 296], [cx + 54, 326]], 23, 20, JACKET, sd(32), { s: 19, ang: PI * 0.78, flip: true, ext: 0.15 });
}
function accX(g, C) {
  const { H } = C, a = H.a, b = H.b, d = H.d, y = H.y - b * (C.expr === "shock" ? 1.12 : 0.98);
  const lens = [];
  for (const side of [-1, 1]) {
    const x = H.fx + side * a * 0.24, lp = blob(x, y + side * d * -1.5, a * 0.19, a * 0.13, { nTop: 2.6, nBot: 1.8, rot: side * 0.12 + d * 0.06, wob: 0.04, seed: C.sd(160 + side) });
    shape(g, lp, "#3c3346", { seed: C.sd(162 + side), w: 3.6, sh: 0 });
    lens.push(x);
  }
  line(g, [[lens[0] + a * 0.17, y - 2], [H.fx, y - a * 0.06], [lens[1] - a * 0.17, y - 2]], 3, C.sd(164), { taper: [0.1, 0.1] });
}

// ---- Boomer: jowly potato, HUGE nose, huge ears, bald dome + side tufts, reading glasses, polo, belly, cane ----
function hairBoomer(g, C) {
  const { H, S } = C, a = H.a, b = H.b, d = H.d;
  for (const side of [-1, 1]) {
    // a scalloped crescent of white hair hugging the side of the dome, tucked behind the ear
    const k = side === d ? 0.85 : 1, t0 = side > 0 ? PI * 1.67 : PI * 0.96, t1 = side > 0 ? PI * 2.04 : PI * 1.33, out = [], inn = [], N = 28;
    for (let i = 0; i <= N; i++) {
      const u = i / N, t = lerp(t0, t1, u), env = Math.sin(PI * u) ** 0.6;
      out.push(onHead(H, t, a * k * (0.03 + 0.17 * env * (0.72 + 0.28 * Math.abs(Math.cos(u * PI * 3.5))))));
      inn.push(onHead(H, t, -a * 0.07 * env - 1));
    }
    shape(g, wobble([...out, ...inn.reverse()], 0.5, C.sd(60 + side)), S.hairC, { seed: C.sd(62 + side), sh: 4, w: 3.8 });
  }
  for (let j = 0; j < 3; j++) line(g, [onHead(H, PI * (1.32 + j * 0.05), -5 - j * 3), onHead(H, PI * (1.5 + j * 0.04), -3 - j * 2), onHead(H, PI * (1.68 + j * 0.03), -6 - j * 3)], 1.8, C.sd(64 + j), { taper: [0.3, 0.4], color: "#9a938d" });
}
function bodyBoomer(g, C) {
  const { S, sd, H } = C, cx = 150;
  const POLO = "#8fb6d9", PANTS = "#bfa878", SHOE = "#6d4a31", SOCK = "#f3efe6", BELT = "#5a3a26", CANE = "#86532f";
  // back arm
  arm(g, C, [[cx - 48, 292], [cx - 64, 322], [cx - 66, 350]], 19, 17, S.skin, sd(1), { s: 21 });
  shape(g, tube([[cx - 32, 270], [cx - 56, 304]], 32, 28, { seed: sd(4) }), POLO, { seed: sd(5), sh: 5 });
  for (const s of [-1, 1]) {
    shape(g, wobble(roundPoly([[cx + s * 18 - 11, 470], [cx + s * 18 + 11, 470], [cx + s * 18 + 10, 492], [cx + s * 18 - 10, 492]], 3), 0.4, sd(6 + s)), SOCK, { seed: sd(8 + s), w: 3.4, sh: 2 });
    shape(g, pantLeg([cx + s * 20, 366], [cx + s * 20 + 5, 428], [cx + s * 18, 474], 36, 32, 30, sd(10 + s)), PANTS, { seed: sd(12 + s), sh: 6 });
  }
  shoe(g, cx - 19, -1, 38, 15, SHOE, "#3a2a22", sd(14), { soleH: 4 });
  shoe(g, cx + 20, 1, 42, 15, SHOE, "#3a2a22", sd(15), { soleH: 4 });
  shape(g, tube([[H.x - 4, H.y + H.b * 0.75], [cx + 6, 268]], 30, 32, { seed: sd(16) }), shade(S.skin, 0.2), { seed: sd(17), sh: 0, w: 4 });
  const tp = sack(cx, 262, 384, { sh: 40, mid: 60, hem: 47, slope: 18, neck: 16, lean: 10, midY: 0.58, belly: 6, d: 1, hump: 16, seed: sd(18) });
  fill(g, tp, POLO); flatShadow(g, tp, shade(POLO), -7, -9);
  const wy = 328;
  clip(g, tp, () => {
    const pr = [[cx - 90, wy + 8], [cx, wy - 4], [cx + 90, wy + 6], [cx + 90, 420], [cx - 90, 420]];
    const pp = smooth(pr, true, 2); fill(g, pp, PANTS); flatShadow(g, pp, shade(PANTS), -6, -8);
    line(g, [[cx - 80, wy + 5], [cx, wy - 6], [cx + 80, wy + 4]], 9, sd(19), { color: BELT, taper: [0, 0], jit: 0.05 });
    line(g, [[cx - 80, wy + 10], [cx, wy - 1], [cx + 80, wy + 9]], 2.2, sd(20), { taper: [0, 0] });
    line(g, [[cx - 80, wy], [cx, wy - 11], [cx + 80, wy - 1]], 2.2, sd(21), { taper: [0, 0] });
  });
  shape(g, wobble(roundPoly([[cx + 6, wy - 12], [cx + 18, wy - 12], [cx + 18, wy + 1], [cx + 6, wy + 1]], 2), 0.3, sd(22)), "#d8b45a", { seed: sd(23), w: 2.6, sh: 0 });
  outline(g, tp, { w: LW, seed: sd(24), color: INK, heavy: HEAVY, k: 0.6 });
  line(g, [[cx + 2, 366], [cx + 1, 384]], 2.2, sd(25));
  // polo collar + placket
  for (const s of [-1, 1]) shape(g, wobble(smooth([[cx + 10 + s * 2, 262], [cx + 10 + s * 22, 264], [cx + 10 + s * 14, 278]], true, 1), 0.3, sd(26 + s)), POLO, { seed: sd(28 + s), w: 3.2, sh: 2 });
  line(g, [[cx + 10, 272], [cx + 10, 296]], 2.2, sd(30));
  for (let j = 0; j < 2; j++) dab(g, cx + 13, 280 + j * 10, 2, 2, INK, sd(31 + j));
  // cane arm
  const cane = tube([[cx + 62, 364], [cx + 66, 352], [cx + 78, 350], [cx + 82, 362], [cx + 84, 500]], 7, 7, { seed: sd(33) });
  shape(g, cane, CANE, { seed: sd(34), w: 3.4, sh: 2 });
  arm(g, C, [[cx + 56, 300], [cx + 70, 326], [cx + 70, 344]], 19, 17, S.skin, sd(35), { s: 20, flip: true, fist: true, ext: 0.1 });
  shape(g, tube([[cx + 46, 276], [cx + 62, 308]], 30, 27, { seed: sd(38) }), POLO, { seed: sd(39), sh: 5 });
}

const SPEC = {
  alpha: {
    d: 1, hx: 0, hy: 290, hseed: 3,
    head: { a: 58, b: 54, nTop: 2.0, nBot: 2.6, egg: 0.12, asym: 0.05, rot: -0.05, wob: 0.028 },
    skin: "#f6c8a2", hairC: "#7c4524",
    eye: { y: 0.06, sp: 0.23, r: 0.13, lid: [0, 0], pupil: 0.62 },
    brow: { w: 0.14, n: [[0.02, 0.04, 0.05], [-0.08, 0.0, 0.08]] },
    nose: { type: "button", R: 0.14, len: 0.2 },
    ear: { s: 0.52, lobe: 0 },
    mouth: { type: "grin", y: 0.5, sw: 0.24, sh: 0.34, gap: true },
    lines: ["blush", "freckles"],
    body: bodyAlpha, hair: hairAlpha, acc: accAlpha,
  },
  z: {
    d: -1, hx: 0, hy: 166, hseed: 7,
    head: { a: 46, b: 60, nTop: 2.1, nBot: 1.7, egg: -0.16, asym: -0.04, rot: 0.05, wob: 0.03 },
    skin: "#c98e68", hairC: "#2e1f1c",
    eye: { y: -0.1, sp: 0.2, r: 0.11, lid: [0.56, 0.4], pupil: 0.64, lash: true, look: -0.55 },
    brow: { w: 0.13, key: true, n: [[0.07, 0.05, 0.01], [-0.1, -0.05, 0.09]] },
    nose: { R: 0.17, len: 0.24, proj: 0.55, up: 0.12, bw: 0.18, drop: 0.08 },
    ear: { s: 0.55, lobe: 0 },
    mouth: { type: "meh", y: 0.52, sw: 0.21, sh: 0.33 },
    lines: [],
    body: bodyZ, mid: midZ, hair: hairZ, acc: accZ,
  },
  millennial: {
    d: 1, hx: 8, hy: 174, hseed: 11,
    head: { a: 50, b: 60, nTop: 2.0, nBot: 2.1, egg: 0.06, asym: 0.06, rot: -0.1, wob: 0.03 },
    skin: "#f0c6a0", hairC: "#8a5530", beardC: "#7a4628",
    eye: { y: -0.12, sp: 0.19, r: 0.1, lid: [0.38, 0.42], pupil: 0.62 },
    brow: { w: 0.14, n: [[0.02, 0.07, 0.03], [0.03, 0.08, 0.03]] },
    nose: { R: 0.25, len: 0.4, proj: 0.6, hook: 0.12, bump: 0.06, bw: 0.14 },
    ear: { s: 0.62, lobe: 0.04 },
    mouth: { type: "half", y: 0.58, sw: 0.22, sh: 0.33 },
    lines: ["bags"], glasses: "round",
    body: bodyMill, hair: hairMill, beard: beardMill,
  },
  x: {
    d: -1, hx: -2, hy: 165, hseed: 19,
    head: { a: 52, b: 58, nTop: 2.4, nBot: 2.7, egg: -0.06, asym: -0.06, rot: 0.06, wob: 0.03 },
    skin: "#e2ad86", hairC: "#5e2f2a",
    eye: { y: -0.12, sp: 0.2, r: 0.1, lid: [0.12, 0.36], pupil: 0.62, lash: true },
    brow: { w: 0.14, key: true, n: [[0.05, 0.06, 0.02], [-0.1, -0.05, 0.09]] },
    nose: { R: 0.27, len: 0.44, proj: 0.8, bump: 0.3, hook: 0.38, bw: 0.14 },
    ear: { s: 0.68, lobe: 0.06 },
    mouth: { type: "smirk", y: 0.58, sw: 0.22, sh: 0.32 },
    lines: ["forehead1", "smile"],
    body: bodyX, mid: midX, hair: hairX, acc: accX,
  },
  boomer: {
    d: 1, hx: 12, hy: 196, hseed: 23,
    head: { a: 56, b: 62, nTop: 1.8, nBot: 2.6, egg: 0.2, asym: 0.08, rot: 0.08, wob: 0.035 },
    skin: "#f1bfa2", hairC: "#e9e6df",
    eye: { y: -0.2, sp: 0.19, r: 0.085, lid: [0.25, 0.32], pupil: 0.64 },
    brow: { w: 0.15, bushy: true, color: "#bdb7af", n: [[0.06, -0.03, 0.05], [0.05, -0.02, 0.05]], shock: [[-0.06, 0.02, 0.08], [-0.06, 0.02, 0.08]] },
    nose: { type: "potato", R: 0.44, len: 0.3, proj: 0.3, bw: 0.3, color: "#eea08c" },
    ear: { s: 0.86, lobe: 0.14, drop: 0.04 },
    mouth: { type: "frown", y: 0.62, sw: 0.21, sh: 0.27 },
    lines: ["crow", "folds", "forehead3", "blush"], glasses: "reading",
    body: bodyBoomer, hair: hairBoomer,
  },
};

export function headBox(gen) {
  const S = SPEC[gen.id] || SPEC.millennial;
  return { cx: CELL.cx + S.hx + S.d * S.head.a * 0.06, cy: S.hy + 6, r: S.head.a * 1.08 };
}

export function drawCharacter(g, gen, { expr = "neutral", seed = 1 } = {}) {
  const S = SPEC[gen.id] || SPEC.millennial;
  const H = headGeom(S, expr);
  const C = { S, H, expr, sd: (k) => seed * 17.31 + k * 1.37 };
  g.save();
  if (S.back) S.back(g, C);
  S.body(g, C);
  if (S.mid) S.mid(g, C);
  drawHead(g, C);
  if (S.hair) S.hair(g, C);
  for (const side of [-1, 1]) drawEar(g, C, side);   // ears always on top of hair: they must read
  if (S.acc) S.acc(g, C);
  drawBrows(g, C);
  g.restore();
}
