// Video 08 living room (agent A): soft drawn surface textures that do not shimmer when the camera drifts (the photo
// scans — waffle cotton, velour, dark_wood, red_brick — sparkled ~2% of the frame in the flicker probe). Low-contrast,
// blurred, mipmapped canvas tiles in a neutral light grey (mean ~0.94), so the material `color` IS the colour (same
// contract as gen03 useCloth). useSoft() is a drop-in for useCloth(name, color, rx, ry): set in useMemo, never in effects.
import { useMemo } from "react";
import * as THREE from "three";
import { B } from "../../../gen01/locations/genz/draw";
import { tex8 } from "./draw";

/** blur the whole canvas in place (a soft pass after drawing) */
export function soften(g: CanvasRenderingContext2D, w: number, h: number, px: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const t = c.getContext("2d")!; t.drawImage(g.canvas, 0, 0);
  g.save(); g.filter = `blur(${px}px)`;
  // draw 3x3 copies so the blur wraps across the tile edges
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) g.drawImage(c, dx, dy);
  g.restore();
}
const grey = (v: number) => { const k = Math.round(Math.max(0, Math.min(255, v))); return `rgb(${k},${k},${k})`; };

export type SoftKind = "fabric" | "wood" | "brick" | "plain";
const draw: Record<SoftKind, (g: CanvasRenderingContext2D, S: number) => void> = {
  // a faint mottle + a very soft weave
  fabric: (g, S) => {
    g.fillStyle = grey(240); g.fillRect(0, 0, S, S);
    const r = B.rng(31);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "60,60,60"},0.05)`; const s = 10 + r() * 30; g.beginPath(); g.ellipse(r() * S, r() * S, s, s * 0.7, r() * 3, 0, Math.PI * 2); g.fill(); }
    for (let y = 0; y < S; y += 8) { g.fillStyle = "rgba(0,0,0,0.025)"; g.fillRect(0, y, S, 3); }
    soften(g, S, S, 2.5);
  },
  // broad, soft grain bands (low frequency; no thin dark lines)
  wood: (g, S) => {
    g.fillStyle = grey(238); g.fillRect(0, 0, S, S);
    const r = B.rng(57);
    for (let i = 0; i < 22; i++) {
      const y0 = r() * S, a = 3 + r() * 9, ph = r() * 6, dark = r() < 0.55;
      g.strokeStyle = dark ? `rgba(70,50,35,${0.05 + r() * 0.06})` : `rgba(255,255,255,${0.05 + r() * 0.05})`; g.lineWidth = 6 + r() * 14;
      g.beginPath();
      for (let x = -16; x <= S + 16; x += 16) { const y = y0 + Math.sin((x / S) * Math.PI * 2 + ph) * a; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    soften(g, S, S, 4);
  },
  // running-bond bricks (4 courses x 2 per tile), soft light mortar, a slight per-brick tone
  brick: (g, S) => {
    g.fillStyle = grey(250); g.fillRect(0, 0, S, S);
    const r = B.rng(77), rows = 8, ch = S / rows, cw = S / 4, m = 6;
    for (let row = 0; row < rows; row++) for (let k = -1; k < 5; k++) {
      const x = k * cw + (row % 2) * cw / 2, y = row * ch, v = 222 + r() * 22;
      g.fillStyle = grey(v); g.fillRect(x + m / 2, y + m / 2, cw - m, ch - m);
    }
    soften(g, S, S, 2.5);
  },
  plain: (g, S) => { g.fillStyle = grey(240); g.fillRect(0, 0, S, S); },
};
export const softTex = (kind: SoftKind) => tex8(`soft-${kind}`, 512, 512, (g) => draw[kind](g, 512), true);

/** drop-in for useCloth: a soft drawn tile `kind` repeated rx x ry per face, tinted `color` */
export function useSoft(kind: SoftKind, color: string, rx: number, ry: number, roughness = 0.85) {
  return useMemo(() => {
    const t = softTex(kind).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, color, roughness, metalness: 0 });
  }, [kind, color, rx, ry, roughness]);
}
