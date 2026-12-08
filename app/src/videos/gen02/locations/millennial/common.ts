// Video 02, Millennial world ("MILLENNIALS' AMERICA", 2 PM): shared helpers for the set pieces. Look = "wellness"
// (engine/looks.ts: soft beige, plants, pastel, low contrast). Re-exports the gen02 White House kit (brush kit, paint
// textures, instancing helpers) so every file here imports from one place.
import * as THREE from "three";
import { GRADES } from "../../../../engine/looks";
import type { GradeParams } from "../../../../engine/grade";
import type { RigProps } from "../../../../engine/rig";

export { BR, paintTex, DISPLAY, HAND, hash, rng, clamp01, lerp, smooth, easeOut, easeInOut, std, glow, instanced, mtx, NOINK_L, Build, worldBox, prism, paint, NoInk, Model, TX } from "../wh/kit";
export type { V3, Pt } from "../wh/kit";

/** the world's shot grade: the "wellness" look (beige, lifted blacks, pastel) */
export const MILL_GRADE: GradeParams = GRADES.wellness;
/** January: the same airy wellness curve, shifted cold (blue shadows / mids, less warm highlights) */
export const MILL_GRADE_COLD: GradeParams = {
  ...GRADES.wellness,
  sat: [0.74, 0.84, 0.82],
  tintS: [0.022, -0.006], tintM: [0.012, -0.004], tintH: [0.002, 0.0],
};

/** soft beige interior daylight (office, calendar wall): sun through the windows from screen left */
export const MILL_INTERIOR_RIG: Partial<RigProps> = {
  look: "wellness", keyColor: "#fff0dc", keyI: 2.1, sky: "#fbf2e6", ground: "#d8c4a8", fillI: 1.35, bg: "#efe4d3", envI: 0.9,
};
/** spring street (Friday in pajamas): warm pastel afternoon */
export const MILL_STREET_RIG: Partial<RigProps> = {
  look: "wellness", keyColor: "#fff0dc", keyI: 2.4, sky: "#f7ece0", ground: "#cdb89c", fillI: 1.25, bg: "#efe2d6", fog: ["#efe2d6", 40, 260], envI: 0.9,
};
/** January street: low cold sun, snow bounce from below, white-blue haze */
export const MILL_WINTER_RIG: Partial<RigProps> = {
  look: "wellness", keyColor: "#e9efff", keyI: 1.5, sky: "#e2eaf6", ground: "#eef2f8", fillI: 1.55, bg: "#d9e2ee", fog: ["#dde5ef", 18, 150], envI: 0.75,
};

/** pastel palette of the world (mats, pots, awnings, chairs) */
export const PASTEL = ["#e8b4b8", "#b5d3c5", "#c7b8e0", "#f2d0a4", "#a9c9e0", "#f4e1d2", "#cfe0b4", "#f2c6d6", "#bfe3e0"];

/** deterministic jitter in [-1, 1] at integer frame f (shiver, tremble) */
export const jitter = (f: number, seed = 1) => {
  const v = Math.sin(Math.floor(f) * 91.7 + seed * 37.3) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};

/** a canvas-drawn circle sprite (snowflakes) */
let flakeTex: THREE.CanvasTexture | null = null;
export const flakeTexture = () => {
  if (flakeTex) return flakeTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.55, "rgba(255,255,255,0.9)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  flakeTex = new THREE.CanvasTexture(cv);
  flakeTex.colorSpace = THREE.SRGBColorSpace;
  return flakeTex;
};
