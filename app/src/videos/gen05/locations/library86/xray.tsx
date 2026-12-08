// Video 05 library 1986 (agent B): the s7 "x-ray" highlight (owner fix, draft 1). On "book" a warm, hand-drawn glowing
// ghost of the missing volume 3 draws itself into the gap (spine outline + its "3", a soft halo, a slow pulse); on
// "checked out" the same glow rings THE book in the walker's arms. Additive, no depth test (it shows through volume 4's
// lean like an x-ray), never inked, no light cast (a highlight, not a lamp). The DOF still blurs it with what is behind.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { STACKS, SHELF, RED_SET } from "./layout";
import { ghostSpine, bookGlow, xrayHalo, GHOST, BOOK_GLOW, X_STEPS } from "./draw";

/** the ghost spine's centre: on S1's +x face where volume 3 stood, a hair proud of its neighbours' spines */
export const GHOST_AT: V3 = [STACKS[0].x + SHELF.depth / 2 - 0.006, SHELF.levels[RED_SET.level] + 0.02 + GHOST.h / 2, RED_SET.z - (RED_SET.missing + 0.5) * RED_SET.thick];
/** draw-on step at frame f for a highlight that starts at f0 (0 = nothing yet .. X_STEPS = complete, one per frame) */
export const xrayStep = (f: number, f0: number) => Math.max(0, Math.min(X_STEPS, Math.floor(f - f0) + 1));
/** the soft pulse 0..1 (period 18 frames, 0 at the start) */
export const xrayPulse = (f: number, f0: number) => 0.5 - 0.5 * Math.cos((2 * Math.PI * Math.max(0, f - f0)) / 18);

const OPTS = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false };
/** brightness: the core line crosses the bloom threshold only at the top of the pulse */
const gainAt = (pulse: number) => 1.45 + 0.85 * pulse;

export const GapGhost: React.FC<{ step: number; a: number; pulse: number }> = ({ step, a, pulse }) => {
  const m = useMemo(() => ({
    ghost: Array.from({ length: X_STEPS }, (_, i) => new THREE.MeshBasicMaterial({ map: ghostSpine(i + 1), ...OPTS })),
    halo: new THREE.SpriteMaterial({ map: xrayHalo(), ...OPTS }),
    geo: new THREE.PlaneGeometry(GHOST.w + 2 * GHOST.pad, GHOST.h + 2 * GHOST.pad),
  }), []);
  if (step <= 0 || a <= 0) return null;
  const mat = m.ghost[step - 1];
  mat.opacity = a; mat.color.setScalar(gainAt(pulse));
  m.halo.opacity = a * Math.min(1, step / X_STEPS) * (0.3 + 0.25 * pulse);
  return (
    <NoInk>
      <sprite material={m.halo} position={GHOST_AT} scale={[0.15, 0.4, 1]} renderOrder={30} />
      <mesh geometry={m.geo} material={mat} position={GHOST_AT} rotation-y={Math.PI / 2} renderOrder={31} />
    </NoInk>
  );
};

/** the glow around the walker's book: `pos` = the book's centre in the world (on his card), `mpu` = his metres per
 *  design unit */
export const BookGlow: React.FC<{ pos: V3; mpu: number; step: number; a: number; pulse: number }> = ({ pos, mpu, step, a, pulse }) => {
  const mats = useMemo(() => Array.from({ length: X_STEPS }, (_, i) => new THREE.SpriteMaterial({ map: bookGlow(i + 1), ...OPTS })), []);
  if (step <= 0 || a <= 0) return null;
  const mat = mats[step - 1];
  mat.opacity = a; mat.color.setScalar(gainAt(pulse));
  const { w, h, pad } = BOOK_GLOW;
  return (
    <NoInk>
      <sprite material={mat} position={pos} scale={[(w + 2 * pad) * mpu, (h + 2 * pad) * mpu, 1]} renderOrder={31} />
    </NoInk>
  );
};
