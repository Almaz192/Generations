// shapecode: "Shape-and-colour code".
// Every generation owns one head SHAPE and one non-realistic head COLOUR (skin = head colour, hands too):
//   Gen Alpha = round / mint, Gen Z = squircle / lilac, Millennial = tall egg / millennial pink,
//   Gen X = soft rectangle / denim blue-grey, Boomer = pear (wide jaw) / ochre.
// One shared face kit (white eyes + ink pupils, heavy brush brows that act, small nose mark, crooked mouth),
// one dark-indigo brush ink, one flat shadow tone (colour mixed 20% toward the ink, light from top-left).
// Construction rules (to draw a sixth person): pick a shape + colour, hair lives INSIDE the head contour (clipped) or
// BEHIND it, the head outline is always drawn last so the shape code is never broken; limbs are outlined tapered tubes
// in the sleeve/trouser colour, mitten hands in the head colour, shoes are fat rounded wedges pointing outward.
import { rng, blob, roundPoly, wobble, outline, stroke, fill, clip, flatShadow, dab, mix, lerp, lerpP, smooth, CELL } from "../brush.js";

export const meta = { id: "shapecode", name: "Shape & Colour Code", bg: "#f4ecdb" };

const INK = "#23204a", EYE = "#fffaf0", MOUTH = "#4b1c3c", TONGUE = "#ec7a86", WHITE = "#fbf6ea";
const LW = 5, HW = 5.8, FW = 3.3;          // body line, head line, face-feature line
const LX = -8, LY = -7;                     // flat shadow: shape shifted toward the light (top-left)
const shade = (c) => mix(c, INK, 0.2);

// ---------------- the code: one shape + one colour per generation ----------------
const HEAD = {
  alpha:      { shape: "round",    skin: "#98e4c6", cx: 150, cy: 286, a: 61, b: 59 },
  z:          { shape: "squircle", skin: "#c3a6ee", cx: 150, cy: 174, a: 61, b: 56 },
  millennial: { shape: "egg",      skin: "#f5a9b8", cx: 150, cy: 166, a: 47, b: 64 },
  x:          { shape: "rect",     skin: "#8fa9cb", cx: 150, cy: 166, a: 45, b: 62 },
  boomer:     { shape: "pear",     skin: "#e6bd6b", cx: 146, cy: 196, a: 47, b: 60, lean: 0.055, pivot: [140, 404] },
};
function headPts(shape, cx, cy, a, b, seed) {
  const o = { seed, n: 160 };
  switch (shape) {
    case "round": return blob(cx, cy, a, b, { ...o, nTop: 2.05, nBot: 2.15, asym: 0.015, rot: 0.03, wob: 0.026 });
    case "squircle": return blob(cx, cy, a, b, { ...o, nTop: 3.5, nBot: 3.2, rot: -0.03, wob: 0.022 });
    case "egg": return blob(cx, cy, a, b, { ...o, nTop: 2.0, nBot: 2.0, egg: -0.17, rot: 0.035, wob: 0.022 });
    case "rect": return blob(cx, cy, a, b, { ...o, nTop: 5.2, nBot: 4.6, rot: 0.02, wob: 0.02 });
    case "pear": return blob(cx, cy, a, b, { ...o, nTop: 1.9, nBot: 3.0, egg: 0.3, rot: -0.025, wob: 0.022 });
  }
}
const makeHead = (id, seed, expr) => {
  const S = HEAD[id], k = expr === "shock" ? 1.11 : 1, top = S.cy - S.b;
  const pts = headPts(S.shape, S.cx, S.cy, S.a, S.b, seed + 0.31).map(([x, y]) => [x, top + (y - top) * k]);
  return { ...S, pts };
};

export function headBox(gen) {
  const S = HEAD[gen.id] || HEAD.millennial;
  let cx = S.cx, cy = S.cy;
  if (S.lean) { const [px, py] = S.pivot, t = S.lean; [cx, cy] = [px + (cx - px) * Math.cos(t) - (cy - py) * Math.sin(t), py + (cx - px) * Math.sin(t) + (cy - py) * Math.cos(t)]; }
  return { cx, cy, r: Math.max(S.a * (S.shape === "pear" ? 1.25 : 1), S.b) };
}

// ---------------- helpers ----------------
const ln = (g, pts, w, seed, o = {}) => stroke(g, pts, { w, seed, color: INK, taper: [0.2, 0.3], ...o });
function paint(g, pts, col, seed, o = {}) {
  fill(g, pts, col);
  if (o.shade !== false) flatShadow(g, pts, shade(col), o.lx ?? LX, o.ly ?? LY);
  outline(g, pts, { w: o.w ?? LW, seed, color: INK, heavy: 0.9, k: o.k ?? 0.6, start: o.start ?? null });
}
function fillOutside(g, win, col) {
  g.beginPath(); g.rect(-2000, -2000, 4000, 4000);
  win.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath(); g.fillStyle = col; g.fill("evenodd");
}
/** left / right x of a closed contour at height y */
function edgeAt(pts, y) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) {
      const x = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
      lo = Math.min(lo, x); hi = Math.max(hi, x);
    }
  }
  return [lo, hi];
}
/** closed outline of a tapered tube along a path (limbs, necks, canes): width w0 at the start, w1 at the end */
function tube(path, w0, w1) {
  const P = smooth(path, false, 2), n = P.length, cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum[n - 1] || 1, Lf = [], Rt = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const h = lerp(w0, w1, cum[i] / L) / 2;
    Lf.push([P[i][0] + nx * h, P[i][1] + ny * h]); Rt.push([P[i][0] - nx * h, P[i][1] - ny * h]);
  }
  const cap = (p, r, t0, t1) => { const o = []; for (let k = 1; k < 9; k++) { const t = t0 + ((t1 - t0) * k) / 9; o.push([p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r]); } return o; };
  const de = Math.atan2(P[n - 1][1] - P[n - 2][1], P[n - 1][0] - P[n - 2][0]);
  const ds = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]);
  return [...Lf, ...cap(P[n - 1], w1 / 2, de + Math.PI / 2, de - Math.PI / 2), ...Rt.reverse(), ...cap(P[0], w0 / 2, ds - Math.PI / 2, ds - 1.5 * Math.PI)];
}
const limbPart = (g, path, w0, w1, col, seed) => paint(g, wobble(tube(path, w0, w1), 0.8, seed, true), col, seed + 0.5, { w: LW * 0.9, lx: -5, ly: -4, start: 0 });
/** limb = outlined tapered tube; a sharply bent limb (elbow folded back) is drawn as upper + lower tube, elbow cap showing */
function limb(g, path, w0, w1, col, seed) {
  if (path.length === 3) {
    const [a, b, c] = path, t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let d = Math.abs(t2 - t1); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d > 1.0) { const wm = (w0 + w1) / 2; limbPart(g, [a, b], w0, wm, col, seed); limbPart(g, [b, c], wm, w1, col, seed + 0.25); return; }
  }
  limbPart(g, path, w0, w1, col, seed);
}

/** mitten hand: ang = wrist -> fingertips, s = size, ts = which side the thumb sits (+1 / -1) */
function mitten(g, x, y, ang, s, col, seed, ts = 1) {
  const c = Math.cos(ang), sn = Math.sin(ang);
  const T = ([u, v]) => [x + u * c - v * sn, y + u * sn + v * c];
  // palm widens toward the fingertips; the thumb sticks out at an angle
  const palm = blob(0, 0, s, s * 0.78, { nTop: 2.5, nBot: 2.3, wob: 0.05, seed, n: 56 }).map(([u, v]) => T([u + s * 0.8, v * (0.88 + 0.22 * (u / s))]));
  const thumb = blob(s * 0.5, ts * s * 0.8, s * 0.62, s * 0.34, { wob: 0.05, seed: seed + 1, n: 40, rot: 0.8 * ts }).map(T);
  fill(g, thumb, col); outline(g, thumb, { w: FW, seed: seed + 2, color: INK, k: 0.4 });
  fill(g, palm, col); outline(g, palm, { w: FW + 0.5, seed: seed + 3, color: INK, k: 0.4 });
}
/** fat rounded shoe; x = ankle centre, dir = which way the toe points, optional coloured sole band */
function shoe(g, x, dir, len, h, col, seed, sole = null) {
  const y = CELL.sole + 1;
  const P = [[x - dir * len * 0.36, y - h], [x + dir * len * 0.16, y - h], [x + dir * len * 0.66, y - h * 0.42], [x + dir * len * 0.64, y], [x - dir * len * 0.42, y]];
  const pts = wobble(roundPoly(P, [h * 0.5, h * 0.8, h * 0.5, 4, 5]), 0.6, seed);
  fill(g, pts, col);
  if (sole) clip(g, pts, () => {
    fill(g, [[x - 80, y - h * 0.32], [x + 80, y - h * 0.32 - dir], [x + 80, y + 6], [x - 80, y + 6]], sole);
    ln(g, [[x - dir * len * 0.5, y - h * 0.32], [x + dir * len * 0.7, y - h * 0.32 - dir]], 2.4, seed + 1, { taper: [0, 0] });
  });
  flatShadow(g, pts, shade(col), -4, -4);
  outline(g, pts, { w: LW * 0.9, seed: seed + 2, color: INK, heavy: 0.9 });
}
/** trousers: one shape, waist + two legs with a crotch notch */
function trousers(cx, top, crotch, ankle, o = {}) {
  const { waist = 36, legX = 19, hem = 11, thigh = 2, knee = 0, flare = 0, inner = 3 } = o;
  const midY = lerp(top, crotch, 0.6);
  const P = [
    [cx - waist, top], [cx + waist, top], [cx + waist + thigh, midY],
    [cx + legX + hem + flare + knee, ankle], [cx + legX - hem - flare * 0.25 + knee, ankle], [cx + inner, crotch],
    [cx - inner, crotch], [cx - legX + hem + flare * 0.25 - knee, ankle], [cx - legX - hem - flare - knee, ankle],
    [cx - waist - thigh, midY],
  ];
  return roundPoly(P, [8, 8, 30, 3, 3, 4, 4, 3, 3, 30]);
}
function ground(g, cx, w, seed) { fill(g, blob(cx, CELL.sole + 1, w, 7, { wob: 0.03, seed, n: 60 }), mix(meta.bg, INK, 0.12)); }
const rr = (cx, cy, w, h, r, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return roundPoly([[-w, -h], [w, -h], [w, h], [-w, h]], r).map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
};

// ---------------- shared face kit ----------------
function face(g, H, F, expr, seed) {
  const r = rng(seed * 3.7 + 11), shock = expr === "shock";
  const fx = H.cx + (F.turn || 0);
  const eyes = [-1, 1].map((s) => {
    const near = s * (F.turn || 0) > 0;
    const m = 1 + (r() - 0.5) * 0.12 + (near ? 0.04 : -0.03);
    let rx = F.ex * m, ry = F.ey * m * (1 + (r() - 0.5) * 0.1);
    let x = fx + s * F.sp + (r() - 0.5) * 1.6, y = F.y + (r() - 0.5) * 2.6;
    if (shock) { rx *= 1.3; ry *= 1.45; y -= ry * 0.12; x += s * 1.5; }
    return { s, x, y, rx, ry };
  });
  for (const E of eyes) eye(g, E, F, H, shock, seed + E.s * 3.3);
  const brows = eyes.map((E) => brow(g, E, F, H, shock, seed + 20 + E.s * 4.1));
  nose(g, F, H, seed + 30);
  const mx = H.cx + (F.turn || 0) * 1.2 + (F.mouthDx || 0);
  if (shock) shockMouth(g, F, H, mx, seed + 40);
  else MOUTHS[F.mouth || "flat"](g, mx, F.mouthY, F, H, seed + 40);
  return { eyes, brows, mx };
}
function eye(g, E, F, H, shock, seed) {
  const ep = blob(E.x, E.y, E.rx, E.ry, { nTop: 2.25, nBot: 1.85, rot: E.s * 0.07, wob: 0.04, seed, n: 64 });
  fill(g, ep, EYE);
  const lid = shock ? 0 : F.lid ? F.lid[E.s > 0 ? 1 : 0] : 0;
  const ly = E.y - E.ry + lid * 2 * E.ry, lt = (F.lidTilt || 0) * E.s * E.rx;
  const L0 = [E.x - E.rx * 1.6, ly - lt * 1.6], M = [E.x, ly + E.ry * 0.14], L1 = [E.x + E.rx * 1.6, ly + lt * 1.6];
  clip(g, ep, () => {
    const lk = shock ? [0, -0.05] : F.look || [0, 0];
    const pr = Math.min(E.rx, E.ry) * (shock ? 0.27 : F.pupil || 0.52);
    dab(g, E.x + lk[0] * E.rx * 0.42, E.y + lk[1] * E.ry * 0.38, pr, pr * 1.1, INK, seed + 1);
    if (lid > 0) fill(g, [[E.x - E.rx * 2, E.y - E.ry * 3], [E.x + E.rx * 2, E.y - E.ry * 3], L1, M, L0], H.skin);
  });
  if (lid > 0) {
    const k = 1.08 / 1.6;
    stroke(g, [lerpP(M, L0, k), M, lerpP(M, L1, k)], { w: FW * 1.25, taper: [0.25, 0.25], seed: seed + 2, color: INK });
  }
  outline(g, ep, { w: FW, seed: seed + 3, color: INK, k: 0.45, heavy: Math.PI / 2 });
}
function brow(g, E, F, H, shock, seed) {
  const B = F.brow[E.s > 0 ? 1 : 0];
  const L = (F.browLen || 2.5) * F.ex * (shock ? 1.15 : 1);
  const by = E.y - E.ry - (F.browGap ?? 6) - (shock ? H.b * 0.16 + (E.s > 0 ? 2 : 0) : -(B.dy || 0));
  const tilt = shock ? -0.5 * F.ex : B.tilt || 0;        // + = inner end lower (cross), - = inner end higher (worried)
  const arch = shock ? 0.8 * F.ex : B.arch ?? 3;
  const outer = shock ? 0.25 * F.ex : B.outer ?? 1.5;
  const bx = E.x + E.s * (shock ? 3 : 1);
  const P = [[bx - E.s * L * 0.5, by + tilt], [bx + E.s * L * 0.06, by - arch], [bx + E.s * L * 0.52, by + outer]];
  stroke(g, P, { w: F.browW + 7, taper: [0.08, 0.4], tip: 0.55, jit: 0.08, seed, color: H.skin });
  stroke(g, P, { w: F.browW, taper: [0.1, 0.6], tip: 0.3, jit: 0.22, seed, color: INK });
  return P;
}
function nose(g, F, H, seed) {
  const nx = H.cx + (F.turn || 0) * 1.5 + (F.noseDx || 0), ny = F.noseY;
  if (F.nose === "bulb") {
    const p = blob(nx, ny, 13, 11.5, { nTop: 2.2, nBot: 1.8, egg: 0.15, rot: 0.1, wob: 0.04, seed, n: 60 });
    paint(g, p, H.skin, seed + 1, { w: FW + 0.6, lx: -4, ly: -4 });
    dab(g, nx + 6, ny + 5, 2.4, 1.7, INK, seed + 2, 0.3);
    return;
  }
  if (F.nose === "tiny") { stroke(g, [[nx - 4.5, ny - 2], [nx - 1, ny + 2], [nx + 4, ny + 1], [nx + 5.5, ny - 3]], { w: FW, taper: [0.4, 0.4], seed, color: INK }); return; }
  const s = 1;
  stroke(g, [[nx + 1.5 * s, ny - 10 * s], [nx - 4 * s, ny + 1.5 * s], [nx + 0.5 * s, ny + 3.5 * s], [nx + 5 * s, ny + 1.5 * s]], { w: FW * 1.05, taper: [0.55, 0.3], seed, color: INK });
}
const MOUTHS = {
  // kid: open grin, one front tooth missing
  grin(g, mx, my, F, H, seed) {
    const mp = smooth([[mx - 17, my - 6], [mx - 6, my - 2], [mx + 6, my - 3], [mx + 17, my - 9], [mx + 12, my + 3], [mx + 2, my + 9], [mx - 10, my + 5]], true, 1.2);
    fill(g, mp, MOUTH);
    clip(g, mp, () => {
      fill(g, rr(mx - 5, my - 3, 3.6, 3.6, 1.5, -0.08), EYE);
      fill(g, rr(mx + 7.5, my - 4.5, 3.6, 3.6, 1.5, -0.12), EYE);
      dab(g, mx + 2, my + 9, 9, 4.5, TONGUE, seed + 1);
    });
    outline(g, mp, { w: FW, seed: seed + 2, color: INK, k: 0.5 });
    stroke(g, [[mx - 19, my - 9], [mx - 16, my - 5]], { w: FW * 0.8, taper: [0.4, 0.4], seed: seed + 3, color: INK });
  },
  // unimpressed: short crooked line, one corner sinks
  flat(g, mx, my, F, H, seed) {
    stroke(g, [[mx - 11, my - 1], [mx - 2, my], [mx + 6, my + 1], [mx + 11, my + 3.5]], { w: FW * 1.15, taper: [0.25, 0.35], seed, color: INK });
  },
  // tired half smile
  soft(g, mx, my, F, H, seed) {
    stroke(g, [[mx - 10, my - 1], [mx - 2, my + 2], [mx + 7, my + 1], [mx + 11, my - 3]], { w: FW * 1.15, taper: [0.3, 0.3], seed, color: INK });
  },
  // dry smirk: one corner pulled up, tiny dimple tick
  smirk(g, mx, my, F, H, seed) {
    stroke(g, [[mx - 12, my + 2], [mx - 3, my + 2.5], [mx + 6, my], [mx + 12, my - 5]], { w: FW * 1.2, taper: [0.25, 0.25], seed, color: INK });
    stroke(g, [[mx + 13.5, my - 8], [mx + 15, my - 3]], { w: FW * 0.8, taper: [0.4, 0.4], seed: seed + 1, color: INK });
  },
  // grumpy: corners down, lower lip pushed
  frown(g, mx, my, F, H, seed) {
    stroke(g, [[mx - 13, my + 4], [mx - 5, my - 1], [mx + 5, my - 1.5], [mx + 13, my + 3]], { w: FW * 1.2, taper: [0.25, 0.3], seed, color: INK });
    stroke(g, [[mx - 5, my + 6], [mx + 1, my + 7.5], [mx + 6, my + 6]], { w: FW * 0.8, taper: [0.4, 0.4], seed: seed + 1, color: INK });
  },
};
function shockMouth(g, F, H, mx, seed) {
  let chin = -Infinity; for (const [x, y] of H.pts) if (Math.abs(x - mx) < 12) chin = Math.max(chin, y);
  const top = F.noseY + (F.nose === "bulb" ? 13 : 6), bot = chin - 7;
  const h = Math.min(F.ex * (F.shockH || 1.8), (bot - top) / 2), w = Math.max(F.ex * (F.shockW || 1.4), h * 0.72);
  const my = top + h + (bot - top - 2 * h) * 0.35;
  const mp = blob(mx, my, w, h, { nTop: 2.3, nBot: 1.9, egg: 0.16, rot: 0.07, asym: 0.04, wob: 0.035, seed, n: 72 });
  fill(g, mp, MOUTH);
  clip(g, mp, () => {
    dab(g, mx + w * 0.15, my + h * 0.92, w * 0.8, h * 0.45, TONGUE, seed + 1);
    if (F.teeth === "gap") {
      fill(g, rr(mx - w * 0.38, my - h * 0.92, w * 0.3, h * 0.3, 2, 0.07), EYE);
      fill(g, rr(mx + w * 0.42, my - h * 0.86, w * 0.3, h * 0.3, 2, 0.07), EYE);
    } else fill(g, blob(mx + 1, my - h * 1.02, w * 1.3, h * 0.36, { wob: 0.05, seed: seed + 2, n: 48 }), EYE);
  });
  outline(g, mp, { w: FW * 1.2, seed: seed + 3, color: INK, k: 0.5 });
}
function shockLines(g, H, seed, ext = 0) {
  const r = rng(seed + 77);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const th = -Math.PI / 2 + s * (0.55 + i * 0.36) + (r() - 0.5) * 0.08;
    const c = Math.cos(th), sn = Math.sin(th);
    const R = 1 / Math.sqrt((c / H.a) ** 2 + (sn / H.b) ** 2) + ext;
    const r0 = R + 10 + r() * 3, r1 = R + 26 + r() * 5 - i * 2;
    stroke(g, [[H.cx + c * r0, H.cy + sn * r0], [H.cx + c * r1, H.cy + sn * r1]], { w: 4.8, taper: [0.15, 0.6], seed: seed + i + s * 5, color: INK });
  }
}
function drawHead(g, H, expr, seed, P) {
  if (P.behind) P.behind();
  if (P.ears) for (const s of [-1, 1]) {
    const { y, rx, ry } = P.ears, [l, r] = edgeAt(H.pts, y), ex = s < 0 ? l : r;
    const ep = blob(ex + s * rx * 0.35, y, rx, ry, { rot: s * 0.15, wob: 0.05, seed: seed + 40 + s, n: 48, egg: 0.1 });
    paint(g, ep, H.skin, seed + 42 + s, { w: LW * 0.85, lx: -3, ly: -3 });
    stroke(g, [[ex + s * rx * 0.55, y - ry * 0.45], [ex + s * rx * 0.85, y], [ex + s * rx * 0.4, y + ry * 0.42]], { w: FW * 0.9, taper: [0.3, 0.4], seed: seed + 44 + s, color: INK });
    if (P.ears.extra) P.ears.extra(ex + s * rx * 0.35, y, s);
  }
  fill(g, H.pts, H.skin);
  flatShadow(g, H.pts, shade(H.skin), LX, LY);
  if (P.inside) clip(g, H.pts, () => P.inside());
  let info; clip(g, H.pts, () => { info = face(g, H, P.F, expr, seed + 50); });
  if (P.afterFace) P.afterFace(info);
  outline(g, H.pts, { w: HW, seed: seed + 60, color: INK, heavy: 0.9, k: 0.62, over: 0.07 });
  if (P.over) P.over(info);
  if (expr === "shock") shockLines(g, H, seed + 70, P.ext || 0);
  return info;
}

// ---------------- Gen Alpha: round mint kid, loud hoodie, controller, headphones round the neck ----------------
function drawAlpha(g, expr, seed) {
  const H = makeHead("alpha", seed, expr), { cx, cy: hc, skin } = H;
  const HOOD = "#ff7a3d", JOG = "#3b4a8f", HAIR = "#5c3424", PADC = "#4c4785", PHONES = "#a083e6";
  ground(g, cx, 60, seed);
  paint(g, wobble(trousers(cx, 404, 448, 482, { waist: 38, legX: 20, hem: 11 }), 0.6, seed + 1), JOG, seed + 2);
  for (const s of [-1, 1]) ln(g, [[cx + s * 10, 472], [cx + s * 20, 473], [cx + s * 31, 472]], 2.4, seed + 3 + s);
  for (const s of [-1, 1]) shoe(g, cx + s * 21, s, 38, 19, WHITE, seed + 5 + s, "#ff7a3d");
  const body = wobble(roundPoly([[cx - 37, 336], [cx + 37, 336], [cx + 45, 424], [cx - 45, 424]], [22, 22, 9, 9]), 0.8, seed + 8);
  paint(g, body, HOOD, seed + 9);
  ln(g, [[cx - 42, 412], [cx, 414], [cx + 42, 411]], 2.4, seed + 10);
  // hood bunched round the neck + drawstrings
  paint(g, blob(cx, 342, 46, 14, { wob: 0.04, seed: seed + 11, n: 60 }), HOOD, seed + 12, { lx: -3, ly: -4 });
  for (const s of [-1, 1]) { ln(g, [[cx + s * 9, 352], [cx + s * 11, 366], [cx + s * 9, 378]], 2.4, seed + 13 + s); dab(g, cx + s * 9, 380, 2.6, 3.2, WHITE, seed + 15 + s); }
  // headphones round the neck
  paint(g, tube([[cx - 36, 352], [cx, 368], [cx + 36, 352]], 7, 7), PHONES, seed + 17, { w: 3.4, shade: false });
  for (const s of [-1, 1]) paint(g, blob(cx + s * 38, 352, 9, 12, { wob: 0.05, rot: s * 0.35, seed: seed + 18 + s, n: 48 }), PADC, seed + 20 + s, { w: 4, lx: -3, ly: -3 });
  // arms in, holding the controller
  for (const s of [-1, 1]) limb(g, [[cx + s * 34, 352], [cx + s * 52, 382], [cx + s * 30, 400]], 20, 16, HOOD, seed + 22 + s);
  const pad = wobble(roundPoly([[cx - 30, 392], [cx + 30, 392], [cx + 37, 404], [cx + 34, 418], [cx + 22, 420], [cx + 13, 410], [cx - 13, 410], [cx - 22, 420], [cx - 34, 418], [cx - 37, 404]], [8, 8, 6, 6, 5, 4, 4, 5, 6, 6]), 0.5, seed + 24);
  paint(g, pad, PADC, seed + 25, { w: 4, lx: -3, ly: -3 });
  ln(g, [[cx - 22, 400], [cx - 14, 400]], 3, seed + 26, { taper: [0, 0] }); ln(g, [[cx - 18, 396], [cx - 18, 404]], 3, seed + 27, { taper: [0, 0] });
  [["#ffd35c", 16, 398], ["#8fdcbf", 22, 395], ["#ff7a3d", 22, 402], ["#c3a6ee", 28, 398]].forEach(([c, dx, y], i) => dab(g, cx + dx, y, 2.6, 2.6, c, seed + 28 + i));
  mitten(g, cx - 30, 404, 0.9, 9.8, skin, seed + 32, -1);
  mitten(g, cx + 30, 404, Math.PI - 0.9, 9.8, skin, seed + 34, 1);
  drawHead(g, H, expr, seed, {
    ears: { y: hc + 8, rx: 9, ry: 12 },
    behind: () => {
      // one cowlick curl sprouting from the crown
      paint(g, smooth([[cx - 8, hc - 54], [cx - 9, hc - 68], [cx + 2, hc - 80], [cx + 18, hc - 82], [cx + 10, hc - 74], [cx + 7, hc - 64], [cx + 10, hc - 54]], true, 1.5), HAIR, seed + 36, { shade: false, w: 4 });
    },
    inside: () => {
      // rounded mop: soft scalloped locks swept to one side
      const cap = smooth([[cx - 80, hc - 90], [cx + 80, hc - 90], [cx + 78, hc - 4], [cx + 60, hc - 14], [cx + 52, hc - 6], [cx + 42, hc - 18], [cx + 28, hc - 30], [cx + 22, hc - 24], [cx + 6, hc - 34], [cx - 10, hc - 42], [cx - 16, hc - 36], [cx - 28, hc - 42], [cx - 46, hc - 30], [cx - 58, hc - 12], [cx - 78, hc - 4]], true, 1.5);
      fill(g, cap, HAIR);
      outline(g, cap, { w: 4, seed: seed + 38, color: INK });
      [[-34, 26], [-27, 30], [-38, 32], [30, 27], [37, 31], [27, 32]].forEach(([dx, dy], i) => dab(g, cx + dx, hc + dy, 1.8, 1.6, mix(skin, INK, 0.45), seed + 39 + i));
    },
    F: { y: hc + 6, sp: 22, ex: 10.5, ey: 12.5, turn: 3, look: [0.1, 0.15], pupil: 0.56, brow: [{ dy: -3, tilt: 1, arch: 3 }, { dy: 1, tilt: 2, arch: 2 }], browW: 7, nose: "tiny", noseY: hc + 22, mouthY: hc + 37, mouth: "grin", teeth: "gap" },
  });
}

// ---------------- Gen Z: lilac squircle, curtain bangs, cropped top + wide trousers, phone ----------------
function drawZ(g, expr, seed) {
  const H = makeHead("z", seed, expr), { cx, cy: hc, skin } = H;
  const TOP = "#ffd35c", PANTS = "#2f6f6b", HAIR = "#3d2627", CASE = "#ff7a59";
  ground(g, cx, 74, seed);
  // long hair behind everything
  const back = wobble(roundPoly([[cx - 62, hc - 48], [cx - 32, hc - 70], [cx + 32, hc - 70], [cx + 62, hc - 48], [cx + 72, hc + 10], [cx + 72, hc + 80], [cx + 80, hc + 98], [cx + 52, hc + 94], [cx - 52, hc + 94], [cx - 80, hc + 98], [cx - 72, hc + 80], [cx - 72, hc + 10]], [20, 30, 30, 20, 20, 8, 3, 3, 3, 3, 8, 20]), 1, seed + 1);
  paint(g, back, HAIR, seed + 2, { shade: false });
  // hanging arm (behind body)
  limb(g, [[cx - 36, 256], [cx - 47, 300], [cx - 50, 342]], 15, 12, skin, seed + 3);
  limb(g, [[cx - 34, 252], [cx - 43, 282]], 25, 22, TOP, seed + 4);
  mitten(g, cx - 50, 341, Math.PI / 2 + 0.08, 10.5, skin, seed + 5, 1);
  for (const s of [-1, 1]) shoe(g, cx + s * 34, s, 46, 23, WHITE, seed + 6 + s, skin);
  paint(g, wobble(roundPoly([[cx - 33, 304], [cx + 33, 304], [cx + 33, 334], [cx - 33, 334]], 6), 0.6, seed + 8), skin, seed + 9);
  ln(g, [[cx + 2, 318], [cx + 3, 323]], 2.2, seed + 10);
  const pants = wobble(roundPoly([[cx - 36, 326], [cx + 36, 326], [cx + 44, 380], [cx + 64, 490], [cx + 8, 490], [cx + 2, 398], [cx - 2, 398], [cx - 8, 490], [cx - 64, 490], [cx - 44, 380]], [8, 8, 30, 4, 4, 4, 4, 4, 4, 30]), 0.8, seed + 11);
  paint(g, pants, PANTS, seed + 12);
  ln(g, [[cx - 35, 336], [cx, 337], [cx + 35, 335]], 2.4, seed + 13);
  for (const s of [-1, 1]) ln(g, [[cx + s * 24, 404], [cx + s * 30, 446], [cx + s * 33, 484]], 2.2, seed + 14 + s);
  const top = wobble(roundPoly([[cx - 39, 246], [cx + 39, 246], [cx + 35, 312], [cx - 35, 312]], [16, 16, 6, 6]), 0.7, seed + 16);
  paint(g, top, TOP, seed + 17);
  limb(g, [[cx, hc + 30], [cx, 254]], 22, 22, skin, seed + 18);
  // phone arm (in front)
  limb(g, [[cx + 36, 256], [cx + 55, 298], [cx + 34, 292]], 15, 12, skin, seed + 19);
  limb(g, [[cx + 34, 252], [cx + 44, 282]], 25, 22, TOP, seed + 20);
  paint(g, rr(cx + 24, 266, 10, 17, 4, -0.15), CASE, seed + 21, { w: 4, lx: -3, ly: -3 });
  dab(g, cx + 18, 254, 2.6, 2.6, INK, seed + 22);
  mitten(g, cx + 34, 290, -Math.PI / 2 - 0.6, 9.8, skin, seed + 23, -1);
  drawHead(g, H, expr, seed, {
    ext: 14,
    inside: () => {
      const win = roundPoly([[cx - 70, hc + 90], [cx - 61, hc + 6], [cx - 48, hc - 18], [cx - 24, hc - 32], [cx - 3, hc - 42], [cx + 3, hc - 42], [cx + 24, hc - 32], [cx + 48, hc - 18], [cx + 61, hc + 6], [cx + 70, hc + 90]], [0, 20, 20, 16, 4, 4, 16, 20, 20, 0]);
      fillOutside(g, win, HAIR);
      outline(g, win, { w: 4, seed: seed + 24, color: INK });
      ln(g, [[cx + 1, hc - 64], [cx, hc - 46]], 2.4, seed + 25);
      for (const s of [-1, 1]) ln(g, [[cx + s * 8, hc - 52], [cx + s * 28, hc - 44], [cx + s * 46, hc - 28]], 2, seed + 26 + s, { taper: [0.5, 0.5] });
    },
    afterFace: ({ eyes }) => {
      for (const E of eyes) ln(g, [[E.x + E.s * E.rx * 0.8, E.y - E.ry * 0.45], [E.x + E.s * (E.rx + 6), E.y - E.ry * 0.9]], 2.6, seed + 28 + E.s, { taper: [0.1, 0.7] });
    },
    over: () => {
      const [l, r] = edgeAt(H.pts, hc + 18);
      for (const [x, s] of [[l, -1], [r, 1]]) {
        const bud = blob(x + s * 1, hc + 18, 4.5, 5, { wob: 0.05, seed: seed + 30 + s, n: 30 });
        fill(g, bud, WHITE); outline(g, bud, { w: 2.4, seed: seed + 32 + s, color: INK });
        ln(g, [[x + s * 1, hc + 22], [x + s * 2, hc + 32]], 3.2, seed + 34 + s, { color: WHITE });
      }
    },
    F: { y: hc + 4, sp: 22, ex: 10, ey: 11, turn: -3, look: [0.45, 0.55], pupil: 0.55, lid: [0.5, 0.45], lidTilt: 0.05, brow: [{ dy: 3, tilt: 0, arch: 1.5, outer: 1 }, { dy: 1, tilt: -1, arch: 2.5 }], browW: 6.4, halo: true, nose: "hook", noseY: hc + 22, mouthY: hc + 36, mouth: "flat" },
  });
}

// ---------------- Millennial: pink tall egg, side-swept hair, beard, round glasses, cardigan, coffee ----------------
function drawMillennial(g, expr, seed) {
  const H = makeHead("millennial", seed, expr), { cx, cy: hc, skin } = H;
  const CARD = "#3f8a68", TEE = "#f0c04e", CHINO = "#c99f6a", SHOE = "#7a4a30", HAIR = "#6b4128", CUP = "#c98b52";
  ground(g, cx, 62, seed);
  paint(g, wobble(trousers(cx, 336, 382, 484, { waist: 36, legX: 18, hem: 11 }), 0.6, seed + 1), CHINO, seed + 2);
  for (const s of [-1, 1]) shoe(g, cx + s * 19, s, 38, 17, SHOE, seed + 3 + s, "#efe3cc");
  limb(g, [[cx - 40, 252], [cx - 52, 300], [cx - 50, 342]], 21, 16, CARD, seed + 5);
  mitten(g, cx - 50, 341, Math.PI / 2 + 0.06, 10.5, skin, seed + 6, 1);
  const torso = wobble(roundPoly([[cx - 44, 240], [cx + 44, 240], [cx + 41, 348], [cx - 41, 348]], [28, 28, 8, 8]), 0.8, seed + 7);
  paint(g, torso, CARD, seed + 8);
  clip(g, torso, () => fill(g, [[cx - 15, 230], [cx + 13, 230], [cx + 12, 352], [cx - 14, 352]], TEE));
  for (const s of [-1, 1]) ln(g, [[cx + s * 13 - 1, 246], [cx + s * 13, 300], [cx + s * 13 - 1, 346]], 3, seed + 9 + s, { taper: [0.05, 0.1] });
  [278, 304, 330].forEach((y, i) => dab(g, cx - 18, y, 2.6, 2.6, "#efe3cc", seed + 11 + i));
  ln(g, [[cx - 40, 336], [cx - 16, 337]], 2.2, seed + 14); ln(g, [[cx + 15, 337], [cx + 40, 336]], 2.2, seed + 15);
  limb(g, [[cx, hc + 40], [cx, 250]], 20, 20, skin, seed + 16);
  // coffee arm
  limb(g, [[cx + 40, 252], [cx + 58, 302], [cx + 40, 298]], 21, 16, CARD, seed + 17);
  const cup = wobble(roundPoly([[cx + 19, 262], [cx + 43, 262], [cx + 39, 298], [cx + 23, 298]], 3), 0.4, seed + 18);
  paint(g, cup, CUP, seed + 19, { w: 4, lx: -3, ly: -3 });
  clip(g, cup, () => fill(g, [[cx, 274], [cx + 60, 274], [cx + 60, 286], [cx, 286]], "#efe3cc"));
  outline(g, cup, { w: 4, seed: seed + 20, color: INK });
  paint(g, rr(cx + 31, 259, 15, 4.5, 2.5, -0.02), WHITE, seed + 21, { w: 3.6, shade: false });
  if (expr !== "shock") for (const d of [-5, 4]) ln(g, [[cx + 30 + d, 250], [cx + 27 + d, 242], [cx + 32 + d, 234], [cx + 29 + d, 226]], 2.2, seed + 22 + d, { taper: [0.4, 0.5] });
  mitten(g, cx + 40, 290, Math.PI + 0.35, 10.5, skin, seed + 24, 1);
  drawHead(g, H, expr, seed, {
    ears: { y: hc + 6, rx: 8, ry: 12 },
    inside: () => {
      const cap = smooth([[cx - 80, hc - 120], [cx + 80, hc - 120], [cx + 80, hc - 6], [cx + 54, hc - 8], [cx + 44, hc - 18], [cx + 30, hc - 28], [cx + 12, hc - 36], [cx - 6, hc - 42], [cx - 20, hc - 52], [cx - 26, hc - 44], [cx - 38, hc - 38], [cx - 50, hc - 24], [cx - 80, hc - 22]], true, 1.5);
      fill(g, cap, HAIR); outline(g, cap, { w: 4, seed: seed + 26, color: INK });
      ln(g, [[cx - 18, hc - 56], [cx + 4, hc - 52], [cx + 26, hc - 42], [cx + 40, hc - 28]], 2.2, seed + 27, { taper: [0.5, 0.5] }); ln(g, [[cx - 4, hc - 62], [cx + 22, hc - 54], [cx + 38, hc - 42]], 2, seed + 27.5, { taper: [0.5, 0.5] });
      const shock = expr === "shock";
      const beard = roundPoly([[cx - 80, hc - 22], [cx - 42, hc - 20], [cx - 40, hc + 12], [cx - 30, hc + 30], [cx - 14, hc + 28], [cx, hc + 26], [cx + 14, hc + 28], [cx + 30, hc + 30], [cx + 40, hc + 12], [cx + 42, hc - 20], [cx + 80, hc - 22], [cx + 80, hc + 120], [cx - 80, hc + 120]], 8);
      const win = blob(cx + 4, hc + (shock ? 46 : 38), shock ? 18 : 12, shock ? 22 : 6.5, { wob: 0.05, seed: seed + 28, n: 40 });
      g.save(); g.beginPath(); beard.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      win.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = HAIR; g.fill("evenodd"); g.restore();
      outline(g, beard, { w: 3.6, seed: seed + 29, color: INK });
      outline(g, win, { w: 3, seed: seed + 30, color: INK });
    },
    afterFace: ({ eyes }) => {
      if (expr !== "shock") for (const E of eyes) ln(g, [[E.x - 7, E.y + E.ry + 5], [E.x, E.y + E.ry + 7], [E.x + 7, E.y + E.ry + 5]], 2.2, seed + 31 + E.s, { taper: [0.4, 0.4] });
    },
    over: ({ eyes }) => {
      const S = HEAD.millennial, F = 19;
      for (const s of [-1, 1]) {
        const x = cx + 3 + s * F, y = hc + 4, E = eyes[s < 0 ? 0 : 1];
        const fr = blob(x, y, Math.max(15, E.rx + 3), Math.max(13.5, E.ry + 2.5), { wob: 0.03, seed: seed + 33 + s, n: 60 });
        outline(g, fr, { w: 3.2, seed: seed + 35 + s, color: INK, k: 0.4 });
        const [l, r] = edgeAt(H.pts, y - 4);
        ln(g, [[x + s * Math.max(15, E.rx + 3), y - 4], [s < 0 ? l + 2 : r - 2, y - 6]], 2.8, seed + 37 + s, { taper: [0.1, 0.1] });
      }
      ln(g, [[cx - 3, hc + 2], [cx + 3, hc], [cx + 9, hc + 2]], 3, seed + 39, { taper: [0.1, 0.1] });
    },
    F: { y: hc + 4, sp: 19, ex: 9, ey: 10, turn: 3, look: [-0.1, 0.1], pupil: 0.5, lid: [0.28, 0.32], lidTilt: 0.1, brow: [{ dy: 1, tilt: -1.5, arch: 2.5 }, { dy: -1, tilt: -2, arch: 3 }], browW: 6.2, browGap: 9, halo: true, nose: "hook", noseY: hc + 22, mouthY: hc + 38, mouth: "soft", shockDy: 8, shockH: 1.9 },
  });
}

// ---------------- Gen X: denim soft rectangle, shoulder hair with grey streak, shades up, leather jacket ----------------
function drawX(g, expr, seed) {
  const H = makeHead("x", seed, expr), { cx, cy: hc, skin } = H;
  const JACKET = "#a9502f", TEE = "#3a3656", JEANS = "#4c6594", BOOT = "#3b2c33", HAIR = "#8f3d2a", STREAK = "#b7b2c4", SHADES = "#3a2f55";
  ground(g, cx, 62, seed);
  const back = wobble(roundPoly([[cx - 38, hc + 4], [cx + 38, hc + 4], [cx + 54, hc + 22], [cx + 57, hc + 54], [cx + 70, hc + 72], [cx + 48, hc + 72], [cx + 30, hc + 66], [cx - 30, hc + 66], [cx - 48, hc + 72], [cx - 70, hc + 72], [cx - 57, hc + 54], [cx - 54, hc + 22]], [10, 10, 14, 10, 3, 6, 6, 6, 6, 3, 10, 14]), 0.8, seed + 1);
  paint(g, back, HAIR, seed + 2, { shade: false });
  paint(g, wobble(trousers(cx, 324, 372, 470, { waist: 35, legX: 18, hem: 12 }), 0.6, seed + 3), JEANS, seed + 4);
  for (const s of [-1, 1]) {
    paint(g, wobble(rr(cx + s * 19, 466, 14, 22, 4), 0.4, seed + 5 + s), BOOT, seed + 7 + s, { lx: -3, ly: -3 });
    shoe(g, cx + s * 20, s, 40, 18, BOOT, seed + 9 + s, "#1f1b2e");
  }
  limb(g, [[cx + 42, 250], [cx + 50, 300], [cx + 48, 342]], 21, 16, JACKET, seed + 11);
  mitten(g, cx + 48, 341, Math.PI / 2 - 0.06, 10.5, skin, seed + 12, -1);
  const torso = wobble(roundPoly([[cx - 46, 238], [cx + 46, 238], [cx + 43, 330], [cx - 43, 330]], [18, 18, 8, 8]), 0.8, seed + 13);
  paint(g, torso, JACKET, seed + 14);
  clip(g, torso, () => fill(g, [[cx - 13, 230], [cx + 13, 230], [cx + 17, 334], [cx - 17, 334]], TEE));
  limb(g, [[cx, hc + 38], [cx, 246]], 23, 23, skin, seed + 15);
  for (const s of [-1, 1]) {
    paint(g, roundPoly([[cx + s * 12, 238], [cx + s * 32, 244], [cx + s * 16, 290]], [3, 4, 3]), JACKET, seed + 16 + s, { w: 3.8, lx: -3, ly: -3 });
    ln(g, [[cx + s * 16, 290], [cx + s * 17, 330]], 3, seed + 18 + s, { taper: [0.05, 0.1] });
  }
  for (let y = 296; y < 326; y += 7) ln(g, [[cx + 19, y], [cx + 23, y]], 2, seed + y, { taper: [0, 0] });
  // hand on hip
  limb(g, [[cx - 42, 250], [cx - 74, 290], [cx - 40, 322]], 21, 16, JACKET, seed + 20);
  mitten(g, cx - 40, 322, 0.75, 10.5, skin, seed + 21, -1);
  drawHead(g, H, expr, seed, {
    ext: 2,
    ears: { y: hc + 8, rx: 7.5, ry: 11, extra: (x, y, s) => ln(g, [[x - 3, y + 9], [x - 4, y + 16], [x + 1, y + 19], [x + 4, y + 14], [x + 2, y + 9]], 2.2, seed + 22 + s, { color: "#c9952e", taper: [0.1, 0.1] }) },
    inside: () => {
      const cap = roundPoly([[cx - 80, hc - 130], [cx + 80, hc - 130], [cx + 80, hc - 24], [cx + 48, hc - 26], [cx + 30, hc - 36], [cx + 14, hc - 46], [cx - 4, hc - 38], [cx - 24, hc - 30], [cx - 42, hc - 22], [cx - 52, hc - 4], [cx - 80, hc - 4]], 10);
      fill(g, cap, HAIR);
      outline(g, cap, { w: 4, seed: seed + 24, color: INK });
      const lock = wobble(tube([[cx + 12, hc - 70], [cx + 2, hc - 52], [cx - 16, hc - 38], [cx - 40, hc - 26], [cx - 56, hc - 8]], 13, 9), 0.4, seed + 23);
      clip(g, cap, () => { fill(g, lock, STREAK); outline(g, lock, { w: 3, seed: seed + 23.5, color: INK, k: 0.4 }); });
      ln(g, [[cx + 14, hc - 62], [cx + 14, hc - 47]], 2.2, seed + 25);
    },
    afterFace: ({ eyes, mx }) => {
      ln(g, [[cx - 16, hc - 22], [cx - 4, hc - 24], [cx + 8, hc - 22]], 2.2, seed + 26, { taper: [0.4, 0.4] });
      for (const E of eyes) { const ox = E.x + E.s * (E.rx + 3); ln(g, [[ox, E.y + 1], [ox + E.s * 6, E.y - 1]], 2, seed + 29 + E.s, { taper: [0.2, 0.5] }); ln(g, [[E.x - 6, E.y + E.ry + 5], [E.x + 5, E.y + E.ry + 5.5]], 1.9, seed + 30.5 + E.s, { taper: [0.4, 0.4] }); }
      for (const s of [-1, 1]) ln(g, [[mx + s * 19, hc + 24], [mx + s * 22, hc + 32], [mx + s * 20, hc + 40]], 2.2, seed + 27 + s, { taper: [0.4, 0.4] });
    },
    over: () => {
      for (const s of [-1, 1]) {
        const lens = blob(cx + s * 15 + 2, hc - 45 + (s > 0 ? 2 : 0), 12, 8, { nTop: 3, nBot: 2, rot: s * 0.08 - 0.06, wob: 0.03, seed: seed + 30 + s, n: 48 });
        fill(g, lens, SHADES); outline(g, lens, { w: 3.4, seed: seed + 32 + s, color: INK });
      }
      ln(g, [[cx - 2, hc - 46], [cx + 5, hc - 47]], 3, seed + 34, { taper: [0, 0] });
    },
    F: { y: hc + 6, sp: 19, ex: 9.5, ey: 10.5, turn: -3, look: [0.35, 0], pupil: 0.5, lid: [0.34, 0.14], lidTilt: -0.05, brow: [{ dy: 3, tilt: 2, arch: 1 }, { dy: -5, tilt: -1, arch: 5 }], browW: 6.4, halo: true, nose: "hook", noseY: hc + 26, mouthY: hc + 40, mouth: "smirk" },
  });
}

// ---------------- Boomer: ochre pear, bald top + white side tufts, big ears/nose, readers, polo belly, cane ----------------
// The whole upper body is drawn in a frame leaned toward the cane (BOOMER_LEAN around the hip); legs/cane stay planted.
function drawBoomer(g, expr, seed) {
  const H = makeHead("boomer", seed, expr), { cx: hx, cy: hc, skin } = H, cx = 140;
  const [px, py] = HEAD.boomer.pivot, th = HEAD.boomer.lean;
  const R = ([x, y]) => [px + (x - px) * Math.cos(th) - (y - py) * Math.sin(th), py + (x - px) * Math.sin(th) + (y - py) * Math.cos(th)];
  const leaned = (fn) => { g.save(); g.translate(px, py); g.rotate(th); g.translate(-px, -py); fn(); g.restore(); };
  const POLO = "#93bde3", PANTS = "#8f8576", BELT = "#6e4a2c", SHOE = "#6e4029", HAIR = "#f6f2ea", CANE = "#a26b3b";
  ground(g, cx + 14, 76, seed);
  for (const s of [-1, 1]) limb(g, [[cx + s * 23, 464], [cx + s * 23, 488]], 19, 19, WHITE, seed + 6 + s);
  leaned(() => {
    limb(g, [[cx - 42, 266], [cx - 56, 312], [cx - 55, 352]], 15, 13, skin, seed + 1);
    limb(g, [[cx - 40, 262], [cx - 52, 294]], 27, 23, POLO, seed + 2);
    mitten(g, cx - 55, 351, Math.PI / 2 + 0.05, 11, skin, seed + 3, 1);
    // round upper back rises behind the head, droopy shoulders, belly
    const torso = wobble(roundPoly([[cx - 30, 246], [cx + 2, 232], [cx + 32, 246], [cx + 46, 266], [cx + 54, 296], [cx + 60, 318], [cx + 52, 334], [cx - 48, 334], [cx - 56, 316], [cx - 50, 294], [cx - 44, 266]], [12, 24, 12, 14, 16, 16, 8, 8, 16, 16, 14]), 0.8, seed + 4);
    paint(g, torso, POLO, seed + 5);
  });
  // trousers pulled up over the belly: waist points leaned, legs planted
  const pantsPts = [R([cx - 55, 312]), R([cx + 59, 312]), R([cx + 59, 334]), R([cx + 40, 372]), [cx + 37, 472], [cx + 9, 472], [cx + 3, 396], [cx - 3, 396], [cx - 9, 472], [cx - 35, 472], R([cx - 38, 372]), R([cx - 57, 334])];
  paint(g, wobble(roundPoly(pantsPts, [5, 5, 22, 18, 3, 3, 4, 4, 3, 3, 18, 22]), 0.6, seed + 8), PANTS, seed + 9);
  for (const s of [-1, 1]) ln(g, [[cx + s * 23, 404], [cx + s * 23, 438], [cx + s * 23, 468]], 2, seed + 10 + s, { taper: [0.3, 0.3] });
  leaned(() => {
    paint(g, wobble(roundPoly([[cx - 57, 309], [cx + 61, 309], [cx + 61, 321], [cx - 58, 321]], 3), 0.4, seed + 12), BELT, seed + 13, { w: 3.6, shade: false });
    paint(g, rr(cx + 4, 315, 6, 6, 2), "#d9a640", seed + 14, { w: 3, shade: false });
  });
  for (const s of [-1, 1]) shoe(g, cx + s * 24, s, 42, 16, SHOE, seed + 15 + s, "#3a2420");
  // cane arm + cane (cane planted, crook under the leaned hand)
  leaned(() => {
    limb(g, [[cx + 42, 266], [cx + 60, 312], [cx + 70, 352]], 15, 13, skin, seed + 17);
    limb(g, [[cx + 40, 262], [cx + 52, 294]], 27, 23, POLO, seed + 18);
  });
  const [kx, ky] = R([cx + 72, 350]);
  paint(g, wobble(tube([[kx - 12, ky + 14], [kx - 12, ky], [kx - 3, ky - 7], [kx + 7, ky - 2], [kx + 9, ky + 11], [cx + 88, 497]], 8, 7.5), 0.3, seed + 19), CANE, seed + 20, { w: 3.6, lx: -2, ly: -2 });
  leaned(() => {
    mitten(g, cx + 70, 348, Math.PI / 2 + 0.1, 11, skin, seed + 21, -1);
    // polo collar + placket under the sunk chin
    for (const s of [-1, 1]) paint(g, roundPoly([[hx + s * 22, 244], [hx + s * 2, 254], [hx + s * 14, 270]], [3, 3, 3]), POLO, seed + 22 + s, { w: 3.6, shade: false });
    ln(g, [[hx + 1, 256], [hx, 286]], 2.6, seed + 24); dab(g, hx + 5, 270, 2.3, 2.3, WHITE, seed + 25); dab(g, hx + 5, 282, 2.3, 2.3, WHITE, seed + 26);
    drawHead(g, H, expr, seed, {
      ears: { y: hc + 4, rx: 12.5, ry: 19 },
      behind: () => {
        // white horseshoe tufts at the temples, above the ears (behind the head: the pear contour stays clean)
        for (const s of [-1, 1]) {
          const [l, r] = edgeAt(H.pts, hc - 10), x = s < 0 ? l : r;
          const p = wobble(smooth([[x - s * 10, hc - 30], [x + s * 6, hc - 30], [x + s * 13, hc - 22], [x + s * 10, hc - 16], [x + s * 16, hc - 10], [x + s * 12, hc - 3], [x + s * 15, hc + 4], [x - s * 10, hc + 6]], true, 1.5), 0.5, seed + 31 + s, true);
          paint(g, p, HAIR, seed + 33 + s, { shade: false, w: 4 });
        }
      },
      afterFace: ({ eyes, brows, mx }) => {
        [[-26, 14], [-33, 10], [-40, 6]].forEach(([dy, hw], i) => ln(g, [[hx - hw + 1, hc + dy + 1], [hx + 1, hc + dy - 1], [hx + hw + 1, hc + dy + 1]], 2.2, seed + 35 + i, { taper: [0.4, 0.4] }));
        for (const E of eyes) {
          const ox = E.x + E.s * (E.rx + 3);
          ln(g, [[ox, E.y - 2], [ox + E.s * 7, E.y - 5]], 2, seed + 38 + E.s, { taper: [0.2, 0.5] });
          ln(g, [[ox, E.y + 3], [ox + E.s * 7, E.y + 5]], 2, seed + 40 + E.s, { taper: [0.2, 0.5] });
        }
        for (const s of [-1, 1]) {
          ln(g, [[hx + 6 + s * 14, hc + 20], [hx + 6 + s * 19, hc + 32], [mx + s * 17, hc + 44]], 2.4, seed + 42 + s, { taper: [0.3, 0.5] });
          ln(g, [[mx + s * 26, hc + 44], [mx + s * 25, hc + 54]], 2.2, seed + 44 + s, { taper: [0.4, 0.4] });
        }
        for (const P of brows) ln(g, [P[2], [P[2][0] + Math.sign(P[2][0] - P[0][0]) * 5, P[2][1] - 4]], 3.4, seed + 46, { taper: [0.1, 0.7] });
      },
      over: ({ eyes }) => {
        for (const E of eyes) {
          const lens = rr(E.x + E.s * 1, hc + 9, 13, 7, 4, E.s * 0.05);
          outline(g, wobble(lens, 0.3, seed + 48 + E.s), { w: 3.2, seed: seed + 50 + E.s, color: INK, k: 0.4 });
        }
        ln(g, [[eyes[0].x + 12, hc + 7], [hx + 6, hc + 5], [eyes[1].x - 12, hc + 7]], 2.8, seed + 52, { taper: [0.1, 0.1] });
        ln(g, [[hx - 2, hc - 58], [hx + 3, hc - 66], [hx + 9, hc - 62], [hx + 5, hc - 57]], 2.4, seed + 53, { taper: [0.2, 0.5] });
      },
      F: { y: hc - 4, sp: 18, ex: 8.8, ey: 9.2, turn: 5, look: [0.2, 0.2], pupil: 0.55, lid: [0.38, 0.3], lidTilt: -0.08, brow: [{ dy: 2, tilt: 3, arch: 2 }, { dy: -2, tilt: 2, arch: 4 }], browW: 8.5, browLen: 2.7, nose: "bulb", noseY: hc + 16, mouthY: hc + 38, mouth: "frown", shockDy: 8, shockH: 1.7 },
    });
  });
}

const DRAW = { alpha: drawAlpha, z: drawZ, millennial: drawMillennial, x: drawX, boomer: drawBoomer };
export function drawCharacter(g, gen, { expr = "neutral", seed = 1 } = {}) {
  (DRAW[gen.id] || drawMillennial)(g, expr, seed);
}
