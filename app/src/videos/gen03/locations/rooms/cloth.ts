// Fabric / wood materials with a NEUTRAL albedo: some CC0 scans carry a strong colour of their own (velour_velvet is
// raspberry, brown_leather and dark_wood are dark brown), so a tint can't turn them grey / navy / honey oak. useCloth()
// swaps the albedo for a grey copy whose mean is lifted to ~0.8 (cached per source image; each material keeps its own
// repeat), so `color` IS the colour. Set while rendering (useMemo), never in an effect.
import { useMemo } from "react";
import * as THREE from "three";
import { usePBR, PBRSet } from "../../../../engine/assets";
import { TX } from "../../../gen01/locations/house/kit";

export const tex = (name: string, rx: number, ry: number, extra: Partial<PBRSet> = {}): PBRSet => TX(name, "arm", { repeat: [rx, ry], ...extra });

const lumaCache = new Map<string, THREE.Texture>();
function lumaOf(src: THREE.Texture, key: string) {
  let t = lumaCache.get(key);
  if (t) return t;
  const img = src.image as CanvasImageSource & { width: number; height: number };
  const w = img.width, h = img.height, cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), a = d.data;
  let sum = 0;
  for (let i = 0; i < a.length; i += 4) sum += 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2];
  const k = 228 / Math.max(1, sum / (w * h));
  for (let i = 0; i < a.length; i += 4) { const l = Math.min(255, (0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]) * k); a[i] = a[i + 1] = a[i + 2] = l; }
  g.putImageData(d, 0, 0);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  lumaCache.set(key, t);
  return t;
}
/** usePBR + the albedo replaced by its neutral copy (set while rendering, at creation of the material) */
export function useCloth(name: string, color: string, rx: number, ry: number, extra: Partial<PBRSet> = {}) {
  const m = usePBR(tex(name, rx, ry, { color, ...extra }));
  useMemo(() => {
    if (!m || !m.map || m.userData.luma) return;
    const src = m.map, c = lumaOf(src, name).clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.copy(src.repeat); c.anisotropy = 8; c.colorSpace = THREE.SRGBColorSpace; c.needsUpdate = true;
    m.map = c; m.userData.luma = true; m.needsUpdate = true;
  }, [m, name]);
  return m;
}

