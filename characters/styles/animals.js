// animals: a beagle and a grey city pigeon in the "Ink & colour" look (same warm ink, heavy overshooting brush contour,
// flat local colours, ONE flat cool shadow on the rim away from the light, no gloss / gradients / perfect circles).
// Drawn with brush.js only. Video 03 "Home before dark" (the neighbour's beagle, the pigeon on the streetlight).
//
// Cell contract (own cell, documented): 300 x 300 design units, centre x 150, ground contact (paws / feet) at y 285.
// Natural size: ANIMAL_INFO[kind].mpu metres per design unit (beagle 0.004: 0.38 m at the shoulder, ~0.6 m to the ear
// tops; pigeon 0.0021 -> 0.32 m beak to tail). Both face screen-right (mirror to face left);
// the heads turn toward the camera so the face reads.
//
// API
//   drawAnimal(g, { kind, pose, frame, seed, look, blink, detail })
//     kind   "beagle" | "pigeon"
//     pose   beagle: stand, sit (2 frames: tail wag), run (4 frames), lookUp (sitting, head up at someone tall; 2 frames
//            tail wag); pigeon: idle, headL, headR, fluff (each 1 frame; cycle idle/headL/idle/headR for life)
//     look   -1..1 pupils to screen-left / right; blink 0..1; detail 0 = simplified far tier
//   animalInfo(kind, pose, frame) -> { cell, mpu, topY, head: { cx, cy, r }, contactY, footprint }
import { rng, blob, wobble, smooth, resample, fill, stroke, outline, dab, flatShadow, mix, lerp, lerpP, centroid, trace } from "../brush.js";

export const meta = { id: "animals", name: "Ink & colour animals", bg: "#f3e5c8" };
export const ANIMAL_CELL = { w: 300, h: 300, cx: 150, sole: 285 };

const INK = "#2c1a12", PAPER = "#fbf5e6", COOL = "#3e4d8c", MOUTH = "#5e1e22", TONGUE = "#d9655c";
const tone = (c, k = 0.3) => mix(c, COOL, k);
const PI = Math.PI, D = PI / 2, U = -PI / 2, SOLE = ANIMAL_CELL.sole;
let LW = 5.2, DET = 1;
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const dirv = (a) => [Math.cos(a), Math.sin(a)];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const shp = (ctrl, seed, wob = 0.9, sharp = false) => wobble(sharp ? resample(ctrl, true, 1.5) : smooth(ctrl, true, 1.5), wob, seed, true);
const clipTo = (g, P, fn) => { g.save(); trace(g, P); g.clip(); fn(); g.restore(); };
const brush = (g, P, w, seed, taper = [0.3, 0.35], o = {}) => stroke(g, P, { w, taper, tip: 0.07, jit: 0.26, seed, color: INK, ...o });

function ink(g, P, o = {}) {
  const { w = LW, seed = 1, heavy = 0.7, k = 0.62, pieces = 2, color = INK } = o;
  outline(g, resample(P, true, DET ? 1.2 : 2), { w, seed, heavy, k, pieces: DET ? pieces : 1, over: 0.07, color, jit: 0.22 });
}
function shade(g, P, color, s = 6, k = 0.3) { flatShadow(g, P, tone(color, k), -0.75 * s, -s); }
function part(g, P, color, seed, o = {}) { fill(g, P, color); if (o.deco && (DET || o.always)) clipTo(g, P, () => o.deco(P)); shade(g, P, color, o.s ?? 5); if (o.ink !== false) ink(g, P, { w: o.w ?? LW, seed: seed + 2, pieces: o.pieces ?? 2 }); return P; }
/** side lines of a tube along a path with widths per control point */
function tubeSides(path, widths) {
  const C = smooth(path, false, 1.5), n = C.length;
  const N = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const cl = [0]; for (let i = 1; i < path.length; i++) cl.push(cl[i - 1] + dist(path[i - 1], path[i]));
  const cc = [0]; for (let i = 1; i < n; i++) cc.push(cc[i - 1] + dist(C[i - 1], C[i]));
  const T = cl[cl.length - 1] || 1, L = cc[n - 1] || 1;
  const wAt = (s) => { const x = s * T; let i = 0; while (i < cl.length - 2 && cl[i + 1] < x) i++; const t = Math.max(0, Math.min(1, (x - cl[i]) / ((cl[i + 1] - cl[i]) || 1))); return lerp(widths[i], widths[i + 1], t); };
  const A = [], B = [];
  C.forEach((p, i) => { const h = wAt(cc[i] / L) / 2; A.push([p[0] + N[i][0] * h, p[1] + N[i][1] * h]); B.push([p[0] - N[i][0] * h, p[1] - N[i][1] * h]); });
  return { A, B, poly: [...A, ...B.slice().reverse()] };
}
/** a leg / tail tube: fill, flat shadow, two open side lines (no line at the root), the end left to a paw */
function tube(g, path, widths, color, seed, o = {}) {
  const { A, B, poly } = tubeSides(path, widths);
  fill(g, poly, color);
  if (o.deco && DET) clipTo(g, poly, () => o.deco(poly));
  shade(g, poly, color, 4);
  const w = o.w ?? LW * 0.78;
  brush(g, A, w * 1.1, seed + 2, [0.12, 0.1]); brush(g, B, w * 0.9, seed + 3, [0.12, 0.1]);
  if (o.cap) { const a = A[A.length - 1], b = B[B.length - 1]; brush(g, [a, lerpP(a, b, 0.5), b], w * 0.8, seed + 4, [0.2, 0.2]); }
  return poly;
}

// ================================================================ beagle
const RUN_BODY_Y = 211; // body centre height in the gallop (the standing body height)
const BEAGLE = { white: "#f4efe6", tan: "#c98443", black: "#2f2622", nose: "#2a2020", eye: "#2a1c16", tongue: TONGUE };
// two-bone leg from a hip point: upper angle, lower angle, lengths; paw at the end
const leg2 = (hip, a1, l1, a2, l2) => { const j = add(hip, dirv(a1), l1), p = add(j, dirv(a2), l2); return [hip, j, p]; };
/** pose skeleton (cell coords, before grounding): body centre + angle, neck / head, four legs, tail */
function beaglePose(pose, frame) {
  const f = frame | 0, sit = pose === "sit" || pose === "lookUp";
  if (sit) {
    const wag = f % 2 ? 1 : 0;
    return { body: [140, 228], ang: -0.7, len: 94, dep: 46, head: [178, pose === "lookUp" ? 150 : 156], hrot: pose === "lookUp" ? -0.5 : -0.05, eyesUp: pose === "lookUp", mouth: pose === "lookUp" ? "pant" : "smile",
      fl: [[[174, 226], D - 0.05, 30, D + 0.04, 30], [[166, 226], D - 0.02, 30, D + 0.02, 30]], // near front, far front
      hl: [[[104, 272], 0.15, 6, PI - 0.15, 4, "sit"], [[96, 270], 0.2, 6, PI - 0.2, 4, "sit"]],  // haunch on the ground
      tail: wag ? [[102, 250], [80, 236], [68, 214]] : [[102, 250], [86, 230], [82, 206]], ears: wag ? 0.06 : -0.04 };
  }
  if (pose === "run") { // a 4-frame gallop: stretched (airborne), front landing, gathered, hind push-off; body height fixed
    const R = [
      { body: [150, 214], ang: 0.0, fl: [[[188, 214], -0.25, 29, 0.12, 27], [[182, 214], -0.05, 29, 0.35, 27]], hl: [[[112, 216], D + 0.85, 29, D + 1.2, 27], [[106, 216], D + 1.05, 29, D + 1.4, 27]], ears: -0.55, fly: -6, tail: [[100, 206], [80, 196], [62, 192]] },
      { body: [150, 220], ang: 0.08, fl: [[[188, 226], D - 0.18, 30, D + 0.06, 30], [[182, 226], D - 0.62, 29, D - 0.35, 28]], hl: [[[112, 220], D + 0.55, 29, D + 1.35, 24], [[106, 220], D + 0.8, 29, D + 1.6, 24]], ears: -0.2, fly: 0, tail: [[100, 208], [82, 198], [64, 196]] },
      { body: [150, 218], ang: -0.02, fl: [[[188, 222], D + 0.6, 28, D + 1.45, 22], [[182, 222], D + 0.4, 28, D + 1.25, 22]], hl: [[[112, 222], D - 0.8, 29, D - 0.2, 27], [[106, 222], D - 0.6, 29, D - 0.05, 27]], ears: 0.25, fly: -4, tail: [[100, 210], [82, 206], [66, 198]] },
      { body: [150, 220], ang: -0.08, fl: [[[188, 222], -0.15, 29, 0.25, 27], [[182, 222], 0.1, 29, 0.55, 27]], hl: [[[112, 226], D + 0.1, 30, D - 0.06, 30], [[106, 226], D + 0.35, 30, D + 0.15, 30]], ears: 0, fly: 0, tail: [[100, 208], [84, 196], [70, 186]] },
    ][((f % 4) + 4) % 4];
    return { ...R, len: 112, dep: 42, head: [214, R.body[1] - 46], hrot: 0.12, mouth: "pant", run: true };
  }
  // stand
  return { body: [146, 220], ang: 0.0, len: 112, dep: 44, head: [210, 166], hrot: -0.04, mouth: "smile", ears: 0,
    fl: [[[184, 228], D - 0.04, 30, D + 0.02, 30], [[176, 228], D + 0.04, 30, D - 0.02, 30]],
    hl: [[[110, 226], D - 0.15, 30, D + 0.35, 30], [[104, 226], D - 0.25, 30, D + 0.22, 30]],
    tail: [[98, 208], [86, 186], [80, 162]] };
}
function beagleHead(g, H, rot, o, s) {
  const { x, y } = H, C = BEAGLE, d = o.mouth;
  g.save(); g.translate(x, y); g.rotate(rot); g.translate(-x, -y);
  // far ear (behind the skull), hanging on the right side
  const earAng = o.ears || 0;
  const ear = (sx, flip, sd) => shp([[sx - 6 * flip, y - 12], [sx + 9 * flip, y - 16], [sx + 16 * flip, y + 6], [sx + 13 * flip + earAng * 30, y + 34], [sx + 3 * flip + earAng * 30, y + 42], [sx - 7 * flip + earAng * 26, y + 30], [sx - 9 * flip, y + 6]], sd, 0.6);
  part(g, ear(x + 16, 1, s + 1), mix(C.tan, INK, 0.18), s + 1, { s: 3, w: LW * 0.8 });
  // skull: tan with a white blaze down the middle, muzzle white, toward the camera / right
  const skull = blob(x, y, 25, 23, { nTop: 2.2, nBot: 2.1, egg: 0.08, wob: 0.03, seed: s + 3, n: 72 });
  fill(g, skull, C.tan);
  if (DET) clipTo(g, skull, () => fill(g, shp([[x + 1, y - 26], [x + 7, y - 26], [x + 11, y + 6], [x - 3, y + 8]], s + 4, 0.4), C.white));
  shade(g, skull, C.tan, 5);
  ink(g, skull, { w: LW * 0.95, seed: s + 5 });
  const mz = shp([[x - 2, y + 2], [x + 20, y - 2], [x + 34, y + 6], [x + 34, y + 18], [x + 22, y + 24], [x + 4, y + 22], [x - 6, y + 14]], s + 6, 0.5);
  part(g, mz, C.white, s + 6, { s: 3, w: LW * 0.85 });
  // nose, mouth
  const ns = blob(x + 31, y + 7, 6, 4.8, { wob: 0.06, seed: s + 7, n: 30 });
  fill(g, ns, C.nose); dab(g, x + 30, y + 5.5, 1.6, 1.2, mix(C.nose, PAPER, 0.35), s + 8);
  if (d === "pant") {
    const M = shp([[x + 12, y + 17], [x + 30, y + 16], [x + 26, y + 26], [x + 16, y + 26]], s + 9, 0.4);
    fill(g, M, MOUTH); clipTo(g, M, () => fill(g, blob(x + 21, y + 26, 6, 5, { wob: 0.06, seed: s + 10, n: 24 }), C.tongue)); ink(g, M, { w: 2, seed: s + 11, pieces: 1 });
    fill(g, shp([[x + 18, y + 24], [x + 25, y + 24], [x + 24, y + 34], [x + 19, y + 33]], s + 12, 0.3), C.tongue);
    brush(g, [[x + 19, y + 25], [x + 19.5, y + 33], [x + 24, y + 33]], 1.4, s + 13, [0.2, 0.2]);
  } else brush(g, [[x + 14, y + 18], [x + 22, y + 20], [x + 30, y + 15]], 2.2, s + 9, [0.3, 0.3]);
  brush(g, [[x + 31, y + 11], [x + 30, y + 15]], 1.6, s + 14, [0.2, 0.2]);
  // eyes (3/4: near one bigger), brows
  for (const [ex, ey, r, sd] of [[x - 2, y - 4, 4.4, -1], [x + 15, y - 6, 3.8, 1]]) {
    const lx = (o.look || 0) * 1.6, uy = o.eyesUp ? -1.6 : 0;
    dab(g, ex + lx, ey + uy, r * 0.9, r * 1.05, C.eye, s + 20 + sd);
    if (DET) dab(g, ex + lx - 1.1, ey + uy - 1.4, 1.1, 1.1, PAPER, s + 22 + sd, 0, 0.1);
    if (o.blink > 0.02) { g.save(); trace(g, blob(ex, ey, r + 2, r + 2.5, { wob: 0, n: 24 })); g.clip(); fill(g, [[ex - 8, ey - 10], [ex + 8, ey - 10], [ex + 8, ey - 6 + 12 * o.blink], [ex - 8, ey - 6 + 12 * o.blink]], C.tan); g.restore(); brush(g, [[ex - r - 1, ey - 4 + 8 * o.blink], [ex + r + 1, ey - 4 + 8 * o.blink]], 1.6, s + 24 + sd, [0.3, 0.3]); }
    brush(g, [[ex - 4, ey - 8 - (o.eyesUp ? 2 : 0) + sd], [ex + 1, ey - 10 - (o.eyesUp ? 2 : 0)], [ex + 5, ey - 8 - (o.eyesUp ? 2 : 0) - sd]], 1.8, s + 26 + sd, [0.3, 0.3]);
  }
  // near ear over the skull side, hanging on the left
  part(g, ear(x - 18, -1, s + 30), C.tan, s + 30, { s: 4, w: LW * 0.85 });
  g.restore();
}
function drawBeagle(g, o) {
  const P = beaglePose(o.pose, o.frame), C = BEAGLE, s = ((o.seed ?? 1) * 10) | 0;
  // ground: the lowest paw on the sole line
  const legs = [...P.fl.map((L) => [L, "f"]), ...P.hl.map((L) => [L, "h"])].map(([L, t]) => { const pts = leg2(L[0], L[1], L[2], L[3], L[4]); return { pts, t, sit: L[5] === "sit" }; });
  let low = -1e9; for (const L of legs) low = Math.max(low, L.pts[2][1] + 6);
  const dy = P.run ? Math.min(RUN_BODY_Y + (P.fly || 0) - P.body[1], SOLE - low) : SOLE - low, mv = (p) => [p[0], p[1] + dy];
  const body = mv(P.body), head = mv(P.head);
  const far = (i) => i === 1;
  // tail (behind), far legs, body, near legs, neck + head
  const tail = P.tail.map(mv);
  tube(g, tail, [11, 9, 7], C.tan, s + 1, { deco: (pl) => fill(g, blob(tail[2][0], tail[2][1], 9, 9, { wob: 0.05, seed: s + 2 }), C.white) });
  dab(g, tail[2][0] + (tail[2][0] - tail[1][0]) * 0.25, tail[2][1] + (tail[2][1] - tail[1][1]) * 0.25, 5.5, 5.5, C.white, s + 3);
  const drawLeg = (L, i, sd) => {
    const p = L.pts.map(mv), col = far(i) ? tone(C.white, 0.12) : C.white;
    if (L.sit) { // folded haunch: a thigh blob and a paw tucked under
      const pw = blob(p[0][0] + 26, SOLE - 6, 15, 6.5, { wob: 0.06, seed: sd + 3, n: 30 });
      const th = blob(p[0][0] + 8, SOLE - 24, 25, 22, { wob: 0.05, seed: sd, rot: -0.3, n: 48 });
      part(g, th, far(i) ? tone(C.tan, 0.12) : C.tan, sd, { s: 4, w: LW * 0.85 });
      part(g, pw, col, sd + 3, { s: 2, w: LW * 0.7, pieces: 1 });
      return;
    }
    tube(g, p, [14, 12, 10.5], col, sd, { deco: () => fill(g, blob(p[0][0], p[0][1], 12, 16, { wob: 0.05, seed: sd + 5 }), far(i) ? tone(C.tan, 0.12) : C.tan) });
    const ang = Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]), pw = blob(p[2][0] + 3, p[2][1] + 1, 8, 5, { wob: 0.06, seed: sd + 6, rot: ang - D, n: 30 });
    part(g, pw, col, sd + 6, { s: 2, w: LW * 0.68, pieces: 1 });
  };
  legs.forEach((L, i) => { if (far(i % 2)) drawLeg(L, 1, s + 40 + i * 9); });
  // body: tan with the black saddle on top, white belly / chest
  const B = blob(body[0], body[1], P.len / 2, P.dep / 2, { nTop: 2.3, nBot: 2.0, egg: 0.06, rot: P.ang, wob: 0.025, seed: s + 5, n: 80 });
  part(g, B, C.tan, s + 5, { s: 6, always: true, deco: () => {
    const ca = Math.cos(P.ang), sa = Math.sin(P.ang), Wp = (u, v) => [body[0] + u * ca - v * sa, body[1] + u * sa + v * ca];
    fill(g, shp([Wp(-P.len * 0.62, -P.dep * 0.7), Wp(P.len * 0.3, -P.dep * 0.75), Wp(P.len * 0.26, -P.dep * 0.1), Wp(0, P.dep * 0.02), Wp(-P.len * 0.4, -P.dep * 0.02)], s + 6, 0.8), C.black);
    fill(g, shp([Wp(-P.len * 0.2, P.dep * 0.32), Wp(P.len * 0.6, P.dep * 0.1), Wp(P.len * 0.6, P.dep * 0.8), Wp(-P.len * 0.3, P.dep * 0.8)], s + 7, 0.8), C.white);
  } });
  legs.forEach((L, i) => { if (!far(i % 2)) drawLeg(L, 0, s + 60 + i * 9); });
  // neck (tan + white throat) and the head
  const nb = add(body, dirv(P.ang), P.len * 0.36), nk = [nb, lerpP(nb, head, 0.55), [head[0] - 4, head[1] + 8]];
  tube(g, [[nb[0] - 4, nb[1] + 6], ...nk.slice(1)], [30, 26, 24], C.tan, s + 80, { deco: (pl) => fill(g, shp([[nb[0] + 4, nb[1] + 18], [head[0] + 12, head[1] + 14], [head[0] + 2, head[1] + 24], [nb[0] - 8, nb[1] + 24]], s + 81, 0.6), C.white) });
  beagleHead(g, { x: head[0], y: head[1] }, P.hrot, { mouth: P.mouth, ears: P.ears, eyesUp: P.eyesUp, look: o.look, blink: o.blink || 0 }, s + 100);
  if (P.run && DET && P.fly) for (let i = 0; i < 2; i++) brush(g, [[body[0] - P.len * 0.75 - i * 4, body[1] - 14 + i * 12], [body[0] - P.len * 0.95 - i * 4, body[1] - 14 + i * 12]], 2, s + 120 + i, [0.3, 0.5]);
}

// ================================================================ pigeon
const PIGEON = { grey: "#9aa1ad", light: "#c3c8d1", dark: "#4a4f5c", neckG: "#4f9a86", neckP: "#8a5a9a", feet: "#d9596a", eye: "#e8862f", beak: "#3a3436", cere: "#ece9e2" };
function drawPigeon(g, o) {
  const C = PIGEON, s = ((o.seed ?? 1) * 10) | 0, pose = o.pose || "idle", fl = pose === "fluff" ? 1 : 0;
  const bx = 146, by = 236 - fl * 2, bw = 56 + fl * 7, bh = 38 + fl * 8;
  // feet + legs (short, pink) under the body: contact at the sole line
  for (const [fx, sd] of [[138, 1], [158, 2]]) {
    brush(g, [[fx, by + bh * 0.5], [fx + 1, SOLE - 3]], 5, s + sd, [0.1, 0.2], { color: C.feet });
    brush(g, [[fx - 9, SOLE - 1], [fx + 1, SOLE - 3], [fx + 11, SOLE - 1]], 3.2, s + sd + 3, [0.2, 0.2], { color: C.feet });
    brush(g, [[fx - 9, SOLE + 0.5], [fx + 11, SOLE + 0.5]], 1.4, s + sd + 5, [0.3, 0.3]);
  }
  // tail (behind): grey with a dark band at the end
  const tail = shp([[bx - bw * 0.5, by + 2], [bx - bw * 1.3, by + 22], [bx - bw * 1.34, by + 36], [bx - bw * 0.45, by + 26]], s + 10, 0.5);
  part(g, tail, C.grey, s + 10, { s: 3, w: LW * 0.8, deco: () => fill(g, shp([[bx - bw * 1.12, by + 8], [bx - bw * 1.6, by + 8], [bx - bw * 1.6, by + 44], [bx - bw * 1.14, by + 44]], s + 11, 0.3, true), C.dark) });
  // body: plump, lighter grey back, the folded wing with two dark bars
  const body = blob(bx, by, bw, bh, { nTop: 2.2, nBot: 2.0, egg: -0.16, rot: -0.3, wob: 0.03, seed: s + 12, n: 80 });
  part(g, body, C.grey, s + 12, { s: 6 });
  const wing = shp([[bx + bw * 0.42, by - bh * 0.68], [bx - bw * 0.2, by - bh * 0.62], [bx - bw * 1.08, by + bh * 0.32], [bx - bw * 0.85, by + bh * 0.52], [bx - bw * 0.1, by + bh * 0.42], [bx + bw * 0.5, by + bh * 0.02]], s + 13, 0.5);
  part(g, wing, C.light, s + 13, { s: 3, w: LW * 0.7, pieces: 1, deco: () => { for (const t of [0.0, 0.24]) brush(g, [[bx - bw * (0.2 + t), by - bh * 0.4], [bx - bw * (0.38 + t), by + bh * 0.4]], 6, s + 14 + t * 10, [0.1, 0.1], { color: C.dark }); } });
  if (fl && DET) for (let i = 0; i < 5; i++) brush(g, [[bx - bw * 0.5 + i * 16, by + bh * 0.8], [bx - bw * 0.46 + i * 16, by + bh * 0.95]], 1.4, s + 30 + i, [0.3, 0.3]);
  // neck + head: the iridescent neck in two flat patches (green / purple), small round head
  const turn = pose === "headL" ? -1 : pose === "headR" ? 1 : 0.35, hx = bx + bw * 0.72 + (turn < 0 ? -6 : 0), hy = by - bh * 1.5 + fl * 12;
  const neck = shp([[bx + bw * 0.2, by - bh * 0.7], [hx - 14, hy + 2], [hx + 14, hy + 4], [bx + bw * 0.98, by - bh * 0.2], [bx + bw * 0.6, by + bh * 0.05]], s + 20, 0.6);
  part(g, neck, C.grey, s + 20, { s: 3, w: LW * 0.75, deco: () => { fill(g, blob(hx - 2, hy + 22, 16, 12, { wob: 0.06, seed: s + 21 }), C.neckG); fill(g, blob(hx + 6, hy + 30, 13, 9, { wob: 0.06, seed: s + 22 }), C.neckP); } });
  const head = blob(hx, hy, 18, 17, { wob: 0.04, seed: s + 23, n: 48 });
  part(g, head, mix(C.grey, C.dark, 0.25), s + 23, { s: 3, w: LW * 0.8 });
  // beak + eye by head turn: idle = 3/4 to the camera (beak to the right), headL / headR = profile
  const bd = turn < 0 ? -1 : 1, prof = Math.abs(turn) > 0.9;
  const bkx = hx + bd * (prof ? 15 : 12), bky = hy + 3;
  const bk = shp([[bkx - bd * 2, bky - 3.5], [bkx + bd * 11, bky + 0.5], [bkx - bd * 2, bky + 3.5]], s + 24, 0.2, true);
  fill(g, bk, C.beak); ink(g, bk, { w: 1.6, seed: s + 25, pieces: 1 });
  dab(g, bkx - bd * 0.5, bky - 3.5, 3, 2, C.cere, s + 26);
  const eyes = prof ? [[hx + bd * 4, hy - 3, 1]] : [[hx + 6, hy - 4, 1], [hx - 7, hy - 3, 0.8]];
  for (const [ex, ey, k] of eyes) {
    dab(g, ex, ey, 3.6 * k, 3.6 * k, C.eye, s + 27 + ex);
    dab(g, ex + (o.look || 0) * 0.8, ey, 1.6 * k, 1.8 * k, INK, s + 28 + ex);
    if (o.blink > 0.4) dab(g, ex, ey, 3.8 * k, 3.8 * k, mix(C.grey, C.dark, 0.25), s + 29 + ex);
    brush(g, [[ex - 3.6 * k, ey - 3.6 * k], [ex + 3.6 * k, ey - 3.6 * k]], 1.2, s + 30 + ex, [0.3, 0.3]);
  }
}

// ================================================================ contract
export const ANIMALS = ["beagle", "pigeon"];
export const ANIMAL_POSES = { beagle: ["stand", "sit", "run", "lookUp"], pigeon: ["idle", "headL", "headR", "fluff"] };
export const ANIMAL_FRAMES = { beagle: { stand: 1, sit: 2, run: 4, lookUp: 2 }, pigeon: { idle: 1, headL: 1, headR: 1, fluff: 1 } };
/** natural size: metres per design unit, the drawn top (standing) and the contact-shadow width (fraction of the cell) */
export const ANIMAL_INFO = { beagle: { mpu: 0.004, footprint: 0.62, shoulderM: 0.38 }, pigeon: { mpu: 0.0021, footprint: 0.5, lengthM: 0.32 } };
export function drawAnimal(g, opts = {}) {
  const kind = ANIMALS.includes(opts.kind) ? opts.kind : "beagle", poses = ANIMAL_POSES[kind];
  const pose = poses.includes(opts.pose) ? opts.pose : poses[0];
  DET = opts.detail === 0 ? 0 : 1; LW = (kind === "pigeon" ? 4.6 : 5.2) * (DET ? 1 : 1.18);
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  try { (kind === "pigeon" ? drawPigeon : drawBeagle)(g, { ...opts, pose, frame: opts.frame || 0 }); }
  finally { g.restore(); DET = 1; LW = 5.2; }
}
/** sizes for the engine: the drawn top (y) of a pose, head box, contact y, contact-shadow width (fraction of cell w) */
export function animalInfo(kind = "beagle", pose, frame = 0) {
  kind = ANIMALS.includes(kind) ? kind : "beagle";
  const I = ANIMAL_INFO[kind];
  if (kind === "pigeon") { const fl = pose === "fluff" ? 1 : 0, by = 236 - fl * 2, bh = 38 + fl * 8, hy = by - bh * 1.5 + fl * 12; return { cell: ANIMAL_CELL, mpu: I.mpu, topY: hy - 18, head: { cx: 146 + 56 * 0.72, cy: hy, r: 22 }, contactY: SOLE, footprint: I.footprint }; }
  const P = beaglePose(pose || "stand", frame);
  let low = -1e9; for (const L of [...P.fl, ...P.hl]) { const p = leg2(L[0], L[1], L[2], L[3], L[4]); low = Math.max(low, p[2][1] + 6); }
  const dy = P.run ? Math.min(RUN_BODY_Y + (P.fly || 0) - P.body[1], SOLE - low) : SOLE - low;
  return { cell: ANIMAL_CELL, mpu: I.mpu, topY: P.head[1] + dy - 28, head: { cx: P.head[0] + 8, cy: P.head[1] + dy + 4, r: 34 }, contactY: SOLE, footprint: I.footprint };
}
