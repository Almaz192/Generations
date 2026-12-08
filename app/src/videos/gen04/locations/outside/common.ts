// Video 04 exterior sets + the 1968 barbershop: shared kit. Everything structural comes UNCHANGED from video 03's street
// kit (gen03/locations/street/kit.tsx: Build, slab, worldBox, materials, instancing, sky dome, NoInk) and its props
// (trees, shrubs, bikes, hoop, trash cans), cars (one per era, no badges) and far houses. Nothing in gen03 is edited.
// Sizes in metres, y up. Anything DRAWN goes through the brush kit (./draw.ts -> characters/brush.js).
export {
  Build, slab, rectPts, worldBox, prism, paint, std, glow, NoInk, NOINK_L, instanced, mtx, rng, hash, clamp01, lerp, smooth,
  tube, sagPts, lathe, StreetSky, Halo, TX, BR, paintTex, DISPLAY, HAND,
} from "../../../gen03/locations/street/kit";
export type { V3, Pt, SkyProps } from "../../../gen03/locations/street/kit";
export { addWindow } from "../../../gen03/locations/street/window";
export { Trees, Shrubs, Bike, Hoop, TrashCan, PM } from "../../../gen03/locations/street/props";
export type { TreeSpot, ShrubSpot } from "../../../gen03/locations/street/props";
export { Car, CAR_COLORS } from "../../../gen03/locations/street/cars";
export { FarHouses } from "../../../gen03/locations/street/far";
export type { FarHouse } from "../../../gen03/locations/street/far";
export { useCloth } from "../../../gen03/locations/rooms/cloth";
export { LightShaft, DustMotes } from "../../../gen01/locations/house/kit";
import type { RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../gen03/locations/street/kit";

const n3 = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

/** the two outdoor times of video 04: a 1968 school morning (sun low in the east, warm, long soft shadows) and a 1985
 *  recess at midday (sun high, warm white). `rig` goes to <LookRig>, `sky` to <StreetSky>. Looks: "golden" / "day". */
export type OutTime = "morning" | "midday";
export const OUT_TIMES: Record<OutTime, { rig: RigProps; sky: { top: string; horizon: string; low: string; glow: string; glowK: number; disc: number; clouds: number; cloud: string; cloudLit: string; sun: V3 }; hdri: number; leaf: string; grass: string }> = {
  morning: {
    rig: { look: "golden", keyColor: "#ffd09a", keyI: 3.7, sky: "#bcd0ec", ground: "#8f7a5c", fillI: 0.9, fog: ["#d9d4c8", 60, 420], bg: "#b8d0ea", sunWorld: n3([0.42, 0.5, 0.76]) },
    sky: { top: "#5f8fd0", horizon: "#f4dcb8", low: "#c8b8a0", glow: "#ffd9a8", glowK: 0.7, disc: 1.2, clouds: 0.45, cloud: "#c9cad6", cloudLit: "#fff0da", sun: n3([0.42, 0.5, 0.76]) },
    hdri: 0.5, leaf: "#6a9048", grass: "#dcebb0",
  },
  midday: {
    rig: { look: "day", keyColor: "#ffdcae", keyI: 3.9, sky: "#dfe4ee", ground: "#b8a07e", fillI: 1.0, fog: ["#cfdcea", 70, 480], bg: "#9cc4ec", sunWorld: n3([0.38, 0.82, 0.44]) },
    sky: { top: "#5f92d6", horizon: "#dbe8f2", low: "#b8bcc0", glow: "#fff2d8", glowK: 0.45, disc: 0.8, clouds: 0.55, cloud: "#dfe4ec", cloudLit: "#ffffff", sun: n3([0.38, 0.82, 0.44]) },
    hdri: 0.6, leaf: "#6a9446", grass: "#d8e8a4",
  },
};
