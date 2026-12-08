// Video 04 school surfaces, generated in code (no downloads): vinyl composition tile (VCT) floors, painted concrete
// block (CMU) walls, acoustic ceiling tiles with the T-bar grid, glazed 4" wall tile + 2" mosaic floor (bathroom), steel
// locker doors. Each returns an albedo (sRGB) + a normal map (OpenGL) made from a height canvas, cached by key; the
// albedo is near-neutral where a material `color` paints it (block, lockers, wall tile). Materials: surfaceMat().
// Surfaces are architecture (not drawings), so they are geometric; everything DRAWN lives in draw.ts (brush kit).
import * as THREE from "three";
import { hash, rng } from "../../../gen02/locations/wh/kit";

type Px = CanvasRenderingContext2D;
const cache = new Map<string, THREE.Texture>();
function canvasTex(key: string, w: number, h: number, srgb: boolean, draw: (g: Px) => void) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
/** normal map (OpenGL, tiling) from a grey height canvas drawn by `draw` (white = high) */
function normalTex(key: string, w: number, h: number, strength: number, draw: (g: Px) => void) {
  return canvasTex(`${key}|n`, w, h, false, (g) => {
    const hc = document.createElement("canvas"); hc.width = w; hc.height = h;
    const hg = hc.getContext("2d")!;
    draw(hg);
    const H = hg.getImageData(0, 0, w, h).data, out = g.createImageData(w, h), o = out.data;
    const at = (x: number, y: number) => H[((((y + h) % h) * w + ((x + w) % w)) << 2)] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(nx, ny, 1), i = (y * w + x) << 2;
      o[i] = (nx / l * 0.5 + 0.5) * 255; o[i + 1] = (ny / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
  });
}
const grey = (v: number, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
const hexA = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const jit = (c: string, k: number) => { const n = parseInt(c.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 + k)))); return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`; };

export type Surf = { map: THREE.Texture; normal: THREE.Texture; size: [number, number] };   // size = metres one tile of the texture covers

// ---------------------------------------------------------------- VCT floor
/** 12" vinyl composition tile: `cols` tile colours chosen by `pick(i, j)`, through-chip specks + a faint marbled
 *  streak per tile, thin dark seams. 4 x 4 tiles per texture (1.22 m). */
export function vctFloor(key: string, cols: string[], pick: (i: number, j: number) => number, speck: string[] = ["#ffffff", "#5a5048"], streak = 0.12): Surf {
  const N = 4, P = 1024, T = P / N;
  const map = canvasTex(`vct|${key}`, P, P, true, (g) => {
    const r = rng(hash(key.length, 3) * 99 + 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const base = cols[pick(i, j) % cols.length], x0 = i * T, y0 = j * T;
      g.fillStyle = jit(base, (r() - 0.5) * 0.05); g.fillRect(x0, y0, T, T);
      // marbled streak: a few long soft strokes in one direction per tile (alternating like real VCT installs)
      const vert = (i + j) % 2 === 0;
      for (let s = 0; s < 6; s++) {
        g.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${streak * (0.4 + r() * 0.6)})` : `rgba(0,0,0,${streak * 0.5 * r()})`;
        g.lineWidth = 2 + r() * 7; g.beginPath();
        const a = x0 + r() * T, b = y0 + r() * T;
        if (vert) { g.moveTo(a, y0); g.bezierCurveTo(a + (r() - 0.5) * 30, y0 + T * 0.3, a + (r() - 0.5) * 30, y0 + T * 0.7, a + (r() - 0.5) * 20, y0 + T); }
        else { g.moveTo(x0, b); g.bezierCurveTo(x0 + T * 0.3, b + (r() - 0.5) * 30, x0 + T * 0.7, b + (r() - 0.5) * 30, x0 + T, b + (r() - 0.5) * 20); }
        g.stroke();
      }
      for (let s = 0; s < 260; s++) { g.fillStyle = hexA(speck[s % speck.length], 0.35 + r() * 0.5); const d = 1 + r() * 2.6; g.fillRect(x0 + r() * T, y0 + r() * T, d, d * (0.6 + r() * 0.8)); }
    }
    // seams + scuffs (a few grey arcs from shoes)
    g.fillStyle = "rgba(40,34,30,0.55)";
    for (let k = 0; k <= N; k++) { g.fillRect(k * T - 1, 0, 2, P); g.fillRect(0, k * T - 1, P, 2); }
    for (let s = 0; s < 14; s++) { g.strokeStyle = `rgba(30,26,24,${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const cx = r() * P, cy = r() * P, R = 20 + r() * 60, a0 = r() * 6; g.arc(cx, cy, R, a0, a0 + 0.4 + r() * 0.8); g.stroke(); }
  });
  const normal = normalTex(`vct|${key}`, 512, 512, 3, (g) => {
    g.fillStyle = grey(200); g.fillRect(0, 0, 512, 512);
    g.fillStyle = grey(150); const t = 512 / N;
    for (let k = 0; k <= N; k++) { g.fillRect(k * t - 1, 0, 2, 512); g.fillRect(0, k * t - 1, 512, 2); }
  });
  return { map, normal, size: [1.2192, 1.2192] };
}

// ---------------------------------------------------------------- painted concrete block
/** 8" x 16" painted CMU in running bond: near-white albedo (the material colour is the paint), tooled concave joints,
 *  pitted block faces. 5 blocks x 10 courses per texture (2.03 m). */
export function cmuWall(): Surf {
  const P = 1024, BW = P / 5, BH = P / 10;
  const map = canvasTex("cmu", P, P, true, (g) => {
    const r = rng(17);
    g.fillStyle = grey(236); g.fillRect(0, 0, P, P);
    for (let c = 0; c < 10; c++) for (let b = -1; b < 6; b++) {
      const x = b * BW + (c % 2 ? BW / 2 : 0), y = c * BH;
      g.fillStyle = grey(228 + r() * 16, 0.6); g.fillRect(x + 3, y + 3, BW - 6, BH - 6);
      for (let s = 0; s < 14; s++) { g.fillStyle = grey(214 + r() * 20, 0.3); const d = 1 + r() * 2; g.fillRect(x + r() * BW, y + r() * BH, d, d); }
    }
    g.fillStyle = grey(212);
    for (let c = 0; c <= 10; c++) g.fillRect(0, c * BH - 2, P, 4);
    for (let c = 0; c < 10; c++) for (let b = -1; b < 7; b++) { const x = b * BW + (c % 2 ? BW / 2 : 0); g.fillRect(x - 2, c * BH, 4, BH); }
  });
  const normal = normalTex("cmu", 512, 512, 4, (g) => {
    const r = rng(23), bw = 512 / 5, bh = 512 / 10;
    g.fillStyle = grey(210); g.fillRect(0, 0, 512, 512);
    for (let s = 0; s < 700; s++) { g.fillStyle = grey(188 + r() * 16, 0.6); const d = 1 + r() * 1.5; g.fillRect(r() * 512, r() * 512, d, d); }
    g.fillStyle = grey(120);
    for (let c = 0; c <= 10; c++) g.fillRect(0, c * bh - 2, 512, 4);
    for (let c = 0; c < 10; c++) for (let b = -1; b < 7; b++) { const x = b * bw + (c % 2 ? bw / 2 : 0); g.fillRect(x - 2, c * bh, 4, bh); }
    g.fillStyle = grey(160);
    for (let c = 0; c <= 10; c++) { g.fillRect(0, c * bh - 3, 512, 1); g.fillRect(0, c * bh + 2, 512, 1); }
  });
  return { map, normal, size: [2.032, 2.032] };
}

// ---------------------------------------------------------------- acoustic ceiling
/** 2' x 2' fissured mineral-fibre tiles in a white T-bar grid (2 x 2 tiles per texture, 1.22 m) */
export function ceilingTile(): Surf {
  const P = 512, T = P / 2;
  const map = canvasTex("ceil", P, P, true, (g) => {
    const r = rng(31);
    g.fillStyle = grey(236); g.fillRect(0, 0, P, P);
    for (let s = 0; s < 900; s++) { g.strokeStyle = grey(170 + r() * 40, 0.5); g.lineWidth = 1; g.beginPath(); const x = r() * P, y = r() * P; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 9, y + (r() - 0.5) * 9); g.lineTo(x + (r() - 0.5) * 12, y + (r() - 0.5) * 12); g.stroke(); }
    for (let s = 0; s < 500; s++) { g.fillStyle = grey(160, 0.5); g.fillRect(r() * P, r() * P, 1.5, 1.5); }
    // one tile slightly yellowed (a water stain ring is a school classic)
    g.fillStyle = "rgba(190,160,90,0.08)"; g.beginPath(); g.ellipse(T * 1.5, T * 0.5, 50, 38, 0.3, 0, 7); g.fill();
    g.fillStyle = grey(250);
    for (let k = 0; k <= 2; k++) { g.fillRect(k * T - 6, 0, 12, P); g.fillRect(0, k * T - 6, P, 12); }
    g.fillStyle = grey(200);
    for (let k = 0; k <= 2; k++) { g.fillRect(k * T + 5, 0, 1.5, P); g.fillRect(0, k * T + 5, P, 1.5); }
  });
  const normal = normalTex("ceil", 512, 512, 3, (g) => {
    const r = rng(37);
    g.fillStyle = grey(160); g.fillRect(0, 0, 512, 512);
    for (let s = 0; s < 1600; s++) { g.fillStyle = grey(110 + r() * 30, 0.8); g.fillRect(r() * 512, r() * 512, 1.5 + r() * 2, 1.5 + r() * 2); }
    g.fillStyle = grey(235);
    for (let k = 0; k <= 2; k++) { g.fillRect(k * 256 - 6, 0, 12, 512); g.fillRect(0, k * 256 - 6, 512, 12); }
  });
  return { map, normal, size: [1.2192, 1.2192] };
}

// ---------------------------------------------------------------- glazed wall tile + mosaic
/** 4.25" glazed wall tile, pillowed edges, light grout; near-white (material colour = glaze). 10 x 10 tiles (1.08 m). */
export function wallTile(): Surf {
  const N = 10, P = 1000, T = P / N;
  const map = canvasTex("wtile", P, P, true, (g) => {
    const r = rng(41);
    g.fillStyle = grey(196); g.fillRect(0, 0, P, P);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { g.fillStyle = grey(240 + r() * 12); g.fillRect(i * T + 2, j * T + 2, T - 4, T - 4); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(i * T + 8, j * T + 6, T * 0.5, 3); }
  });
  const normal = normalTex("wtile", 500, 500, 5, (g) => {
    const t = 50;
    g.fillStyle = grey(90); g.fillRect(0, 0, 500, 500);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { g.fillStyle = grey(140 + k * 18); g.fillRect(i * t + 1 + k, j * t + 1 + k, t - 2 - 2 * k, t - 2 - 2 * k); }
  });
  return { map, normal, size: [1.08, 1.08] };
}
/** 2" square mosaic floor: two-tone random blend (beige + brown flecks), dark grout. 12 x 12 tiles (0.61 m). */
export function mosaicFloor(a = "#d9cbb2", b = "#9a8466", c = "#efe6d4"): Surf {
  const N = 12, P = 600, T = P / N;
  const map = canvasTex(`mosaic|${a}${b}`, P, P, true, (g) => {
    const r = rng(43);
    g.fillStyle = "#6e665c"; g.fillRect(0, 0, P, P);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = r(); g.fillStyle = jit(v < 0.16 ? b : v < 0.3 ? c : a, (r() - 0.5) * 0.08); g.fillRect(i * T + 2, j * T + 2, T - 4, T - 4); }
  });
  const normal = normalTex(`mosaic|${a}${b}`, 300, 300, 4, (g) => {
    g.fillStyle = grey(80); g.fillRect(0, 0, 300, 300);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { g.fillStyle = grey(200); g.fillRect(i * 25 + 1.5, j * 25 + 1.5, 22, 22); }
  });
  return { map, normal, size: [0.61, 0.61] };
}

// ---------------------------------------------------------------- lockers
/** one steel locker door (12" x 72" face): pressed border, two louvre vent groups, recessed lift handle, number plate.
 *  Neutral albedo (material colour = paint). UV 0..1 over the door face. */
export function lockerDoor(): Surf {
  const W = 128, H = 768;
  const vents = (g: Px, col: string, y0: number) => { g.fillStyle = col; for (let k = 0; k < 5; k++) g.fillRect(30, y0 + k * 12, W - 60, 5); };
  const map = canvasTex("locker", W, H, true, (g) => {
    g.fillStyle = grey(222); g.fillRect(0, 0, W, H);
    g.fillStyle = grey(206); g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4); g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H);
    vents(g, grey(60), 40); vents(g, grey(60), H - 110);
    g.fillStyle = grey(120); g.fillRect(W - 40, 380, 18, 70); g.fillStyle = grey(175); g.fillRect(W - 37, 395, 12, 40);
    g.fillStyle = "rgb(214,196,150)"; g.fillRect(W / 2 - 22, 12, 44, 16);
    g.fillStyle = "rgba(0,0,0,0.05)"; for (let k = 0; k < 6; k++) g.fillRect(8 + k * 19, 130 + (k % 3) * 120, 2, 140);   // dents / scuffs
  });
  const normal = normalTex("locker", W, H, 4, (g) => {
    g.fillStyle = grey(170); g.fillRect(0, 0, W, H);
    g.fillStyle = grey(200); g.fillRect(8, 8, W - 16, H - 16);
    vents(g, grey(90), 40); vents(g, grey(90), H - 110);
    g.fillStyle = grey(100); g.fillRect(W - 40, 380, 18, 70);
  });
  return { map, normal, size: [1, 1] };
}

// ---------------------------------------------------------------- material helper
/** a MeshStandardMaterial over a surface: own texture clones with repeat = (w / size, h / size) for a face of w x h m */
export function surfaceMat(s: Surf, o: { color?: string; rough?: number; normalScale?: number; repeat?: [number, number]; metal?: number; env?: number } = {}) {
  const rep = o.repeat ?? [1, 1];
  const cl = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(rep[0], rep[1]); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
  const m = new THREE.MeshStandardMaterial({ map: cl(s.map), normalMap: cl(s.normal), roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, color: o.color ?? "#ffffff" });
  if (o.normalScale !== undefined) m.normalScale.set(o.normalScale, o.normalScale);
  if (o.env !== undefined) m.envMapIntensity = o.env;
  return m;
}
