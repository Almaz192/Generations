// Canvas textures drawn once per distinct drawing (key) and reused, shared by every canvas of the page (crossfades
// stack two WebGL canvases; three uploads a texture per renderer). Least-recently-used drawings are evicted when the
// pixel budget is exceeded, never one used in the current frame.
import * as THREE from "three";
import { NOINK } from "./ink";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; px: number; used: number; tick: number };
const live = new Map<string, Entry>();
const BUDGET = 160e6; // canvas pixels kept (~640 MB of RGBA in CPU memory at worst; GPU copies are mip-mapped)
let total = 0, tick = 0;

const evict = (frame: number) => {
  if (total <= BUDGET) return;
  const old = [...live.entries()].filter(([, e]) => e.used !== frame).sort((a, b) => a[1].tick - b[1].tick);
  for (const [k, e] of old) {
    if (total <= BUDGET * 0.8) break;
    e.tex.dispose(); live.delete(k); total -= e.px;
  }
};

/** the texture for `key`, drawing it with draw(ctx) on a w x h canvas the first time (ctx is pre-scaled by k) */
export function canvasTexture(key: string, w: number, h: number, k: number, frame: number, draw: (g: CanvasRenderingContext2D) => void, mip = true) {
  const full = `${w}x${h}|${key}`;
  let e = live.get(full);
  if (!e) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const g = cv.getContext("2d")!;
    g.setTransform(k, 0, 0, k, 0, 0);
    draw(g);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    if (!mip) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; }
    e = { cv, tex, px: w * h, used: frame, tick: ++tick };
    live.set(full, e);
    total += e.px;
    evict(frame);
  }
  e.used = frame; e.tick = ++tick;
  return e.tex;
}

/** canvas scale tiers (x the design size); pick the smallest that gives >= `over` texels per screen pixel */
const TIERS = [0.25, 0.375, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5];
export function tierFor(designH: number, screenPx: number, over = 1.3, max = 5) {
  const want = (screenPx * over) / designH;
  for (const t of TIERS) if (t >= want && t <= max) return t;
  return Math.min(max, TIERS[TIERS.length - 1]);
}

/** on-screen height in px of something `h` metres tall at distance `d` (vertical fov in degrees) */
export const screenPx = (h: number, d: number, fovDeg: number, pxH: number) =>
  (h / (2 * Math.max(d, 0.05) * Math.tan((fovDeg * Math.PI) / 360))) * pxH;

// ---------------- texture stability (2026-12-06: owner "textures shimmer in motion") ----------------
const TEX_SLOTS = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "bumpMap", "alphaMap", "specularMap", "lightMap"] as const;
const isImage = (im: unknown) => typeof HTMLCanvasElement !== "undefined" && (im instanceof HTMLCanvasElement || im instanceof HTMLImageElement
  || (typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap) || (typeof OffscreenCanvas !== "undefined" && im instanceof OffscreenCanvas));

/** Make a world texture temporally stable when the camera moves: trilinear mip-mapping (no sparkle / moire when it is
 *  minified) and 16x anisotropic filtering (no swimming on floors and walls seen at grazing angles). Image / canvas
 *  textures only (data and render-target textures are left alone). Idempotent; returns the texture. Location code
 *  that builds a CanvasTexture / loads an image can wrap it: `stableTexture(new THREE.CanvasTexture(cv))`. */
export function stableTexture<T extends THREE.Texture>(tex: T, anisotropy = 16): T {
  if (!tex || (tex as unknown as { isRenderTargetTexture?: boolean }).isRenderTargetTexture || (tex as unknown as { isVideoTexture?: boolean }).isVideoTexture) return tex;
  const img = tex.image as unknown;
  if (!isImage(img)) return tex;
  let dirty = false;
  if (!tex.generateMipmaps || (tex.minFilter !== THREE.LinearMipmapLinearFilter && tex.minFilter !== THREE.NearestFilter)) {
    // NearestFilter is a deliberate pixel-art choice (left alone); everything else gets trilinear mips
    if (tex.minFilter !== THREE.NearestFilter) { tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; dirty = true; }
  }
  if (tex.anisotropy < anisotropy) { tex.anisotropy = anisotropy; dirty = true; }
  if (dirty && (img as { width?: number }).width) tex.needsUpdate = true;
  return tex;
}

const seenMats = new WeakSet<THREE.Material>();
/** stableTexture() on every texture of every WORLD material (layer 0, not NOINK cards / labels / sky) in the scene.
 *  Called by <Post> each frame before the scene is drawn; each material is processed once (cheap traversal). */
export function stabilizeSceneTextures(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !(o.layers.mask & 1) || o.layers.mask === 1 << NOINK || m.customDepthMaterial) return;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.Material[];
    for (const mat of mats) {
      if (!mat || seenMats.has(mat)) continue;
      seenMats.add(mat);
      const rec = mat as unknown as Record<string, THREE.Texture | null | undefined>;
      for (const k of TEX_SLOTS) { const t = rec[k]; if (t && (t as THREE.Texture).isTexture) stableTexture(t); }
    }
  });
}
