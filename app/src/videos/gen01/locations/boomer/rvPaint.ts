// Hand-painted canvas textures for the RV prop (props/RV.tsx): side livery, front/rear stripe decals, curtained
// windows, the bumper sticker, the licence plate and the awning fabric. All marks go through the brush kit; text uses
// the channel fonts. Generic 70s colours (cream / brown / burnt orange / amber), no brand, no logo.
import * as THREE from "three";
import { BR, DISPLAY, HAND, paintTex } from "../../paint";

type Pt = [number, number];
export const RV_COL = {
  cream: "#efe5cf", seam: "#d6c9ac", skirt: "#5b3a22", orange: "#d8642a", amber: "#e9a63a", brown: "#6e4325",
  curtain: "#bf6a2e", curtainDk: "#86431d", curtainLt: "#dc8c4d", interior: "#20262d",
};

/** stripe centre line of the side livery (metres): flat, sweeping up over the last 2 m at the rear */
export const stripeY = (s: number) => {
  const t = Math.min(1, Math.max(0, (-2.3 - s) / 2.1));
  return 1.18 + 0.74 * t * t * (3 - 2 * t);
};
/** the three stripes as offsets from the centre line [bottom, top] in m */
export const STRIPES: [number, number, string][] = [[-0.17, -0.05, RV_COL.orange], [-0.02, 0.06, RV_COL.amber], [0.09, 0.14, RV_COL.brown]];
export const SKIRT_TOP = 0.86;

const band = (X: (s: number) => number, Y: (y: number) => number, s0: number, s1: number, lo: (s: number) => number, hi: (s: number) => number): Pt[] => {
  const top: Pt[] = [], bot: Pt[] = [];
  for (let i = 0; i <= 60; i++) { const s = s0 + ((s1 - s0) * i) / 60; top.push([X(s), Y(hi(s))]); bot.push([X(s), Y(lo(s))]); }
  return [...top, ...bot.reverse()];
};

/** side livery for the extruded body caps: u = s / 9 + 0.5, v = y / 3.4 (s, y in metres) */
export const SIDE_TEX = { s0: -4.5, len: 9, h: 3.4 };
export const sideLivery = () => paintTex("rv-side", 2048, 774, (g) => {
  const PX = 2048 / SIDE_TEX.len, X = (s: number) => (s - SIDE_TEX.s0) * PX, Y = (y: number) => (SIDE_TEX.h - y) * PX;
  g.fillStyle = RV_COL.cream; g.fillRect(0, 0, 2048, 774);
  // faint vertical panel joints of the fibreglass sides, and a roof-edge rib
  [-3.3, -1.15, 0.85, 3.05].forEach((s, i) => BR.stroke(g, [[X(s), Y(3.08)], [X(s) + 1, Y(0.9)]], { w: 3, seed: 40 + i, color: RV_COL.seam, taper: [0.05, 0.05], jit: 0.3 }));
  BR.stroke(g, [[X(-4.5), Y(3.03)], [X(4.5), Y(3.03)]], { w: 6, seed: 50, color: RV_COL.brown, taper: [0, 0], jit: 0.12 });
  // brown skirt
  BR.fill(g, BR.wobble(band(X, Y, -4.6, 4.6, () => 0.3, () => SKIRT_TOP), 1.2, 3, true), RV_COL.skirt);
  BR.stroke(g, [[X(-4.5), Y(SKIRT_TOP + 0.035)], [X(4.5), Y(SKIRT_TOP + 0.035)]], { w: 4, seed: 51, color: RV_COL.brown, taper: [0, 0], jit: 0.2 });
  // the stripes
  STRIPES.forEach(([lo, hi, c], i) => BR.fill(g, BR.wobble(band(X, Y, -4.6, 4.6, (s) => stripeY(s) + lo, (s) => stripeY(s) + hi), 1.1, 7 + i, true), c));
  // road grime: soft dabs low behind the wheels and along the skirt
  const r = BR.rng(9);
  for (let i = 0; i < 40; i++) {
    const s = -4.4 + r() * 8.8, y = 0.5 + r() * 0.5;
    BR.dab(g, X(s), Y(y), 14 + r() * 30, 5 + r() * 9, `rgba(52,34,20,${0.05 + r() * 0.07})`, 60 + i, (r() - 0.5) * 0.3);
  }
});

/** a flat W x H decal of the same paint scheme (front / rear faces): x0..x1 and y0..y1 in metres, stripes at stripeY(sAt) */
export const faceDecal = (key: string, w: number, y0: number, y1: number, sAt: number) => {
  const PX = 228, cw = Math.round(w * PX), ch = Math.round((y1 - y0) * PX);
  return paintTex(`rv-face-${key}`, cw, ch, (g) => {
    const X = (x: number) => (x + w / 2) * PX, Y = (y: number) => (y1 - y) * PX;
    g.fillStyle = RV_COL.cream; g.fillRect(0, 0, cw, ch);
    const yc = stripeY(sAt);
    BR.fill(g, BR.wobble(band(X, Y, -w / 2 - 0.1, w / 2 + 0.1, () => y0 - 0.2, () => SKIRT_TOP), 1, 13, true), RV_COL.skirt);
    BR.stroke(g, [[X(-w / 2), Y(SKIRT_TOP + 0.035)], [X(w / 2), Y(SKIRT_TOP + 0.035)]], { w: 4, seed: 14, color: RV_COL.brown, taper: [0, 0] });
    STRIPES.forEach(([lo, hi, c], i) => BR.fill(g, BR.wobble(band(X, Y, -w / 2 - 0.1, w / 2 + 0.1, () => yc + lo, () => yc + hi), 1, 15 + i, true), c));
    if (y1 > 3) BR.stroke(g, [[X(-w / 2), Y(3.03)], [X(w / 2), Y(3.03)]], { w: 6, seed: 18, color: RV_COL.brown, taper: [0, 0] });
  });
};

/** window glass seen from outside: dark cabin, 70s orange curtains drawn to the sides, a valance on top */
export const curtainTex = (open = 0.5) => paintTex(`rv-curtain-${open}`, 256, 160, (g) => {
  g.fillStyle = RV_COL.interior; g.fillRect(0, 0, 256, 160);
  const side = (x0: number, dir: 1 | -1, seed: number) => {
    const wv = 128 * (1 - open) * 0.9 + 20;
    const pts: Pt[] = [[x0, 0], [x0 + dir * wv, 0]];
    for (let i = 0; i <= 10; i++) { const y = (i / 10) * 160; pts.push([x0 + dir * (wv - 14 * Math.sin(i * 0.9) - (i > 6 ? (i - 6) * 7 : 0)), y]); }
    pts.push([x0, 160]);
    BR.fill(g, pts, RV_COL.curtain);
    for (let k = 1; k < 5; k++) { const x = x0 + dir * (wv * k) / 5; BR.stroke(g, [[x, 4], [x + dir * 3, 80], [x - dir * 4, 156]], { w: 4, seed: seed + k, color: k % 2 ? RV_COL.curtainDk : RV_COL.curtainLt, taper: [0.2, 0.3] }); }
  };
  side(0, 1, 3); side(256, -1, 11);
  BR.fill(g, BR.wobble([[0, 0], [256, 0], [256, 26], [0, 30]], 1.4, 5, true), RV_COL.curtainDk);
  for (let x = 8; x < 256; x += 22) BR.stroke(g, [[x, 6], [x + 2, 26]], { w: 3, seed: x, color: RV_COL.curtain });
});

/** fit a text to a max width at a given font size (shrinks only) */
const fit = (g: CanvasRenderingContext2D, txt: string, family: string, size: number, maxW: number) => {
  g.font = `${size}px "${family}"`;
  const w = g.measureText(txt).width;
  const k = w > maxW ? maxW / w : 1;
  g.font = `${Math.floor(size * k)}px "${family}"`;
  return Math.floor(size * k);
};
const star = (cx: number, cy: number, r: number, rot = -Math.PI / 2): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
};

/** THE bumper sticker: "WE'RE SPENDING OUR / KIDS' INHERITANCE" (0.62 x 0.175 m), sun-faded, one corner peeling */
export const STICKER_SIZE: [number, number] = [0.62, 0.175];
export const stickerTex = () => paintTex("rv-sticker", 1024, 290, (g) => {
  const W = 1024, H = 290, navy = "#1d2c5e", red = "#c92a2c", paper = "#fbf6ea";
  g.clearRect(0, 0, W, H);
  const card = BR.wobble(BR.roundPoly([[6, 6], [W - 6, 6], [W - 6, H - 6], [6, H - 6]], 22), 1.2, 4, true);
  BR.fill(g, card, paper);
  BR.outline(g, BR.roundPoly([[22, 22], [W - 22, 22], [W - 22, H - 22], [22, H - 22]], 16), { w: 9, seed: 5, color: navy, k: 0.25 });
  BR.outline(g, BR.roundPoly([[38, 38], [W - 38, 38], [W - 38, H - 38], [38, H - 38]], 12), { w: 4, seed: 6, color: red, k: 0.2 });
  // stars at both ends
  BR.fill(g, BR.wobble(star(100, 145, 44), 1.2, 7, true), red);
  BR.fill(g, BR.wobble(star(W - 100, 145, 44), 1.2, 8, true), navy);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  // line 1
  fit(g, "WE'RE SPENDING OUR", DISPLAY, 74, 700);
  g.fillStyle = navy; g.fillText("WE'RE SPENDING OUR", W / 2, 104);
  // line 2, bigger, red with a navy ink edge
  fit(g, "KIDS' INHERITANCE", DISPLAY, 112, 740);
  g.strokeStyle = navy; g.lineWidth = 7; g.strokeText("KIDS' INHERITANCE", W / 2 + 3, 206 + 3);
  g.fillStyle = red; g.fillText("KIDS' INHERITANCE", W / 2, 206);
  // sun-faded scuffs
  const r = BR.rng(12);
  for (let i = 0; i < 9; i++) {
    const x = 60 + r() * (W - 120), y = 40 + r() * (H - 80);
    BR.stroke(g, [[x, y], [x + 30 + r() * 60, y + (r() - 0.5) * 10]], { w: 2 + r() * 2.5, seed: 30 + i, color: "rgba(255,255,255,0.55)", taper: [0.3, 0.3] });
  }
  // peeling top-right corner: the curled flap and its shadow
  g.save(); g.globalCompositeOperation = "destination-out";
  BR.fill(g, [[W - 70, 0], [W, 0], [W, 64]], "#000"); g.restore();
  BR.fill(g, BR.wobble([[W - 72, 4], [W - 6, 62], [W - 46, 58]], 0.8, 9, true), "#d9d2c2");
  BR.stroke(g, [[W - 72, 4], [W - 46, 58], [W - 6, 62]], { w: 3, seed: 10, color: "#8d8574", taper: [0.2, 0.2] });
});

/** licence plate (generic, invented): "RETIRED", "EST. 1946" */
export const plateTex = () => paintTex("rv-plate", 512, 256, (g) => {
  g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, 512, 256);
  BR.outline(g, BR.roundPoly([[12, 12], [500, 12], [500, 244], [12, 244]], 18), { w: 8, seed: 3, color: "#1f5a3c", k: 0.2 });
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#d8642a"; g.font = `44px "${HAND}"`; g.fillText("EST. 1946", 256, 54);
  g.fillStyle = "#1f5a3c"; fit(g, "RETIRED", DISPLAY, 120, 430); g.fillText("RETIRED", 256, 160);
  [[40, 40], [472, 40], [40, 216], [472, 216]].forEach(([x, y], i) => BR.dab(g, x, y, 7, 7, "#9a9a92", 20 + i));
});

/** rolled awning fabric: bands along the roll (orange / cream / brown), 0.6 m per tile along v */
export const awningTex = () => {
  const t = paintTex("rv-awning", 64, 256, (g) => {
    const cols = [RV_COL.orange, RV_COL.cream, RV_COL.brown, RV_COL.cream];
    cols.forEach((c, i) => BR.fill(g, BR.wobble([[-4, i * 64], [68, i * 64], [68, i * 64 + 64], [-4, i * 64 + 64]], 0.8, i + 2, true), c));
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** chrome-ringed grille: dark slots between bright bars */
export const grilleTex = () => paintTex("rv-grille", 512, 160, (g) => {
  g.fillStyle = "#1b1c1e"; g.fillRect(0, 0, 512, 160);
  for (let i = 0; i < 5; i++) BR.stroke(g, [[6, 18 + i * 31], [506, 18 + i * 31]], { w: 9, seed: i + 3, color: "#c9ccd0", taper: [0.02, 0.02], jit: 0.1 });
  for (let i = 1; i < 8; i++) BR.stroke(g, [[i * 64, 8], [i * 64, 152]], { w: 5, seed: i + 11, color: "#8e9296", taper: [0.05, 0.05] });
});
