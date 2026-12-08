// Video 03 street: ONE American suburban street (layout, lots, house specs, era palettes). Data only.
// World (metres, y up). The street runs along x. North-side houses face +z (front walls at z = 0), south-side houses
// face -z (front walls at z = 29.8). Sun sets in the west (-x), low, from the street side.
//   north: porch z 0 .. 2.45 · sidewalk z 7.4 .. 8.9 · planting strip 8.9 .. 10.1 (lamp, poles, trees) · curb z 10.1
//   road z 10.1 .. 19.7 (centre 14.9) · south: curb 19.7 · strip 19.7 .. 20.9 · sidewalk 20.9 .. 22.4 · fronts z 29.8
//   north lots x = -77.5 | -62 -47 -31.5 -16 [0 = HERO] | 22 44 (story lots 15.5 m apart) · south x = -77 .. 55 every 22 m
//   MIXED mode (houseEras): the 5 story lots are n0..n3 + hero (x = -62 .. 0), left -> right on screen when the
//   camera looks at the porches from the street, so a move along them runs 1962 -> 2026 ending at the hero house.
//   Far blocks: parallel streets every 64 m (z = 14.9 - 64 k) with simple instanced houses (aerial, backgrounds).
import type { Era } from "../../timeline";

export type V3 = [number, number, number];
export const ROAD = {
  front: 0, porchZ: 2.45, walk0: 7.4, walk1: 8.9, strip: 9.5, curbN: 10.1, centre: 14.9, curbS: 19.7,
  walkS0: 20.9, walkS1: 22.4, frontS: 29.8, width: 9.6, pitch: 64,
};
export const LOT_W = 22;

export type RoomKind = "living" | "bedroom" | "kitchen" | "kid" | "attic" | "hall";
export type Win = { x: number; y: number; w: number; h: number; panes?: [number, number]; shutters?: boolean; mullion?: boolean; room?: RoomKind };
export type GarageSpec = { side: 1 | -1; w: number; d: number; setback: number; eave: number; rise: number };
export type HouseSpec = {
  form: "gable" | "side" | "cape";  // gable: front gable, ridge along z · side: side gable, ridge along x · cape: steep side gable + dormers
  w: number; d: number;             // main body width (x) and depth (z)
  floor: number;                    // first-floor height (porch deck)
  eave: number; rise: number; oh: number;
  porch: "full" | "portico" | "stoop";
  garage?: GarageSpec;
  ground: Win[]; upper: Win[]; attic?: Win; dormers?: number[];
  door: number;                     // x of the front door centre
  chimney?: [number, number];
  wainscot?: boolean;               // brick lower wall (ranch)
};

// ---------------------------------------------------------------- house types
const W1 = (x: number, y: number, w = 0.95, h = 1.5, o: Partial<Win> = {}): Win => ({ x, y, w, h, shutters: true, ...o });
/** the hero house (the video-01 house, parametrised): two-storey front gable, full porch, attached garage on the right
 *  with a low-pitch roof (kids sit on its front edge), the upstairs-left double window = the boy's bedroom */
export const HERO_SPEC: HouseSpec = {
  form: "gable", w: 8.4, d: 10, floor: 0.6, eave: 6.0, rise: 2.8, oh: 0.45, porch: "full",
  garage: { side: 1, w: 6.4, d: 7, setback: 1.2, eave: 3.05, rise: 1.0 },
  ground: [W1(-2.45, 2.22, 0.95, 1.55, { room: "living" }), W1(2.45, 2.22, 0.95, 1.55, { room: "kitchen" })],
  upper: [{ x: -2.3, y: 4.72, w: 1.6, h: 1.3, mullion: true, room: "kid" }, W1(2.4, 4.75, 0.88, 1.38, { room: "bedroom" })],
  attic: { x: 0, y: 7.05, w: 0.78, h: 0.62, panes: [3, 1], room: "attic" },
  door: 0, chimney: [2.55, -6.2],
};
const COLONIAL: HouseSpec = {
  form: "side", w: 10.6, d: 8.6, floor: 0.5, eave: 5.75, rise: 2.2, oh: 0.35, porch: "portico",
  ground: [W1(-3.7, 2.05, 0.9, 1.45, { room: "living" }), W1(-1.95, 2.05, 0.9, 1.45, { room: "living" }), W1(1.95, 2.05, 0.9, 1.45, { room: "kitchen" }), W1(3.7, 2.05, 0.9, 1.45, { room: "kitchen" })],
  upper: [-3.7, -1.95, 0, 1.95, 3.7].map((x) => W1(x, 4.6, 0.85, 1.25, { room: x === 0 ? "hall" : "bedroom" })),
  door: 0, chimney: [-4.6, -4.3],
};
const RANCH: HouseSpec = {
  form: "side", w: 13, d: 9, floor: 0.35, eave: 3.3, rise: 1.45, oh: 0.6, porch: "stoop", wainscot: true,
  garage: { side: 1, w: 6.6, d: 7.6, setback: -0.3, eave: 3.0, rise: 1.2 },
  ground: [{ x: -3.4, y: 1.75, w: 2.4, h: 1.45, panes: [2, 1], mullion: true, room: "living" }, W1(1.5, 1.85, 1.0, 1.25, { room: "kitchen" }), W1(4.6, 1.85, 1.0, 1.25, { room: "bedroom" })],
  upper: [], door: -0.9, chimney: [-5.2, -4.5],
};
const CAPE: HouseSpec = {
  form: "cape", w: 9.6, d: 8.4, floor: 0.45, eave: 3.35, rise: 3.5, oh: 0.3, porch: "stoop",
  ground: [W1(-2.6, 1.9, 0.95, 1.45, { room: "living" }), W1(2.6, 1.9, 0.95, 1.45, { room: "living" })],
  upper: [], dormers: [-2.3, 2.3], door: 0, chimney: [3.9, -4.2],
};
const GABLE2: HouseSpec = {
  form: "gable", w: 7.8, d: 9.4, floor: 0.6, eave: 5.85, rise: 2.6, oh: 0.4, porch: "full",
  ground: [W1(-2.2, 2.15, 0.9, 1.5, { room: "living" }), W1(2.2, 2.15, 0.9, 1.5, { room: "living" })],
  upper: [W1(-1.9, 4.65, 0.85, 1.3, { room: "bedroom" }), W1(1.9, 4.65, 0.85, 1.3, { room: "bedroom" })],
  attic: { x: 0, y: 6.85, w: 0.7, h: 0.6, panes: [3, 1], room: "attic" }, door: 0, chimney: [-2.4, -5.8],
};
const COLONIAL_G: HouseSpec = { ...COLONIAL, w: 10, garage: { side: 1, w: 6.4, d: 7.2, setback: 0.8, eave: 3.0, rise: 1.0 },
  ground: [W1(-3.5, 2.05, 0.9, 1.45, { room: "living" }), W1(-1.8, 2.05, 0.9, 1.45, { room: "living" }), W1(1.8, 2.05, 0.9, 1.45, { room: "kitchen" }), W1(3.5, 2.05, 0.9, 1.45, { room: "kitchen" })],
  upper: [-3.5, -1.8, 0, 1.8, 3.5].map((x) => W1(x, 4.6, 0.85, 1.25, { room: x === 0 ? "hall" : "bedroom" })) };

// ---------------------------------------------------------------- lots
export type Lot = {
  id: string; side: "N" | "S"; x: number;  // lot centre x
  ox: number;                              // house body centre offset from the lot centre (local, + = house's right)
  setback: number;                         // extra distance of the front wall from the standard line (m)
  spec: HouseSpec; pal: number;            // palette slot
  drive: [number, number];                 // driveway local x range (house-local, + = the house's right)
  climbTree?: boolean;                     // a big climbable tree in the front yard (Jennifer up a tree), at CLIMB_AT
  yardTree?: [number, number];             // local x, z (from the front wall, + = toward the street) of a front-yard tree
};
export const LOTS: Lot[] = [
  { id: "nm", side: "N", x: -77.5, ox: 0, setback: 0.5, spec: { ...RANCH, w: 11, garage: undefined, ground: [{ x: -2.6, y: 1.75, w: 2.2, h: 1.45, panes: [2, 1], mullion: true, room: "living" }, W1(2.0, 1.85, 1.0, 1.25, { room: "kitchen" }), W1(4.0, 1.85, 0.9, 1.25, { room: "bedroom" })] }, pal: 7, drive: [5.0, 7.8] },
  { id: "n0", side: "N", x: -62, ox: 0, setback: 0.6, spec: CAPE, pal: 0, drive: [5.2, 8.0], yardTree: [-3.0, 5.4] },
  { id: "n1", side: "N", x: -47, ox: 0, setback: -0.4, spec: { ...COLONIAL, w: 10.4 }, pal: 1, drive: [5.6, 8.4] },
  { id: "n2", side: "N", x: -31.5, ox: 0, setback: 0.3, spec: GABLE2, pal: 2, drive: [4.4, 7.2], yardTree: [-2.7, 6.1] },
  { id: "n3", side: "N", x: -16, ox: 0, setback: -0.2, spec: { ...COLONIAL, w: 10, ground: [W1(-3.5, 2.05, 0.9, 1.45, { room: "living" }), W1(-1.8, 2.05, 0.9, 1.45, { room: "living" }), W1(1.8, 2.05, 0.9, 1.45, { room: "kitchen" }), W1(3.5, 2.05, 0.9, 1.45, { room: "kitchen" })], upper: [-3.5, -1.8, 0, 1.8, 3.5].map((x) => W1(x, 4.6, 0.85, 1.25, { room: x === 0 ? "hall" : "bedroom" })) }, pal: 3, drive: [-8.2, -5.4], climbTree: true },
  { id: "hero", side: "N", x: 0, ox: 0, setback: 0, spec: HERO_SPEC, pal: 4, drive: [4.6, 10.2] },
  { id: "n5", side: "N", x: 22, ox: 1.2, setback: 0.4, spec: RANCH, pal: 5, drive: [6.9, 13.1] },
  { id: "n6", side: "N", x: 44, ox: 0, setback: -0.3, spec: COLONIAL_G, pal: 6, drive: [5.4, 11.0] },
  // across the street (they face -z; local + = their right = world -x)
  { id: "s0", side: "S", x: -77, ox: 0, setback: 0.5, spec: RANCH, pal: 7, drive: [6.9, 13.1] },
  { id: "s1", side: "S", x: -55, ox: 0, setback: -0.2, spec: GABLE2, pal: 8, drive: [4.6, 7.4], yardTree: [-6, 5] },
  { id: "s2", side: "S", x: -33, ox: 0, setback: 0.3, spec: COLONIAL_G, pal: 9, drive: [5.4, 11.0] },
  { id: "s3", side: "S", x: -11, ox: 0.6, setback: 0, spec: CAPE, pal: 10, drive: [6.2, 9.0], yardTree: [-6.2, 4.8] },
  { id: "s4", side: "S", x: 11, ox: -0.5, setback: 0.4, spec: { ...COLONIAL, w: 10.2 }, pal: 11, drive: [6.2, 8.8] },
  { id: "s5", side: "S", x: 33, ox: 0.8, setback: -0.3, spec: RANCH, pal: 12, drive: [6.9, 13.1] },
  { id: "s6", side: "S", x: 55, ox: 0, setback: 0.2, spec: GABLE2, pal: 13, drive: [4.6, 7.4], yardTree: [5.8, 5.2] },
];
/** house-local trunk position of the climbable tree (lot n3: its right side yard, next to the hero lot) */
export const CLIMB_AT: [number, number] = [7.4, 4.3];
export const HERO_LOT = LOTS.find((l) => l.id === "hero")!;
/** the 5 story lots of the MIXED (hook) mode, left -> right (x = -62 .. 0) */
export const STORY_LOTS = ["n0", "n1", "n2", "n3", "hero"];
/** suggested MIXED order: 1962 .. 2026 along the porches, the 2026 house = the hero house (the boy upstairs) */
export const HOOK_ERAS: Era[] = ["e62", "e84", "e02", "e17", "e26"];

/** world transform of a lot's house: position of the front-wall centre and yaw */
export function lotFrame(l: Lot): { pos: V3; rotY: number; dir: 1 | -1 } {
  if (l.side === "N") return { pos: [l.x + l.ox, 0, ROAD.front - l.setback], rotY: 0, dir: 1 };
  return { pos: [l.x - l.ox, 0, ROAD.frontS + l.setback], rotY: Math.PI, dir: -1 };
}
/** house-local point (x right, y up, z toward the street from the front wall) -> world */
export function lotToWorld(l: Lot, p: V3): V3 {
  const { pos, dir } = lotFrame(l);
  return [pos[0] + dir * p[0], p[1], pos[2] + dir * p[2]];
}

/** era of a lot in MIXED mode: story lots take houseEras[i]; other lots take the era of the nearest story lot by x */
export function lotEra(l: Lot, era: Era, houseEras?: Era[]): Era {
  if (!houseEras || !houseEras.length) return era;
  const idx = STORY_LOTS.indexOf(l.id);
  if (idx >= 0) return houseEras[Math.min(idx, houseEras.length - 1)] ?? era;
  const xs = STORY_LOTS.map((id) => LOTS.find((q) => q.id === id)!.x);
  let best = 0;
  xs.forEach((x, i) => { if (Math.abs(x - l.x) < Math.abs(xs[best] - l.x)) best = i; });
  return houseEras[Math.min(best, houseEras.length - 1)] ?? era;
}

// ---------------------------------------------------------------- era palettes
export type Pal = { siding: string; trim: string; frame: string; door: string; shutter: string; roof: string; brick?: string };
const P = (siding: string, trim: string, door: string, shutter: string, roof: string, frame = trim): Pal => ({ siding, trim, frame, door, shutter, roof });
/** per era: hero first (slot 4 uses HERO_PAL), then a list the other lots pick from by slot */
export const HERO_PAL: Record<Era, Pal> = {
  e62: P("#eec4b2", "#f6f3ea", "#a8302a", "#3d6b5c", "#8e928a"),          // 1950s pink, white trim, red door
  e84: P("#ad9070", "#5b4030", "#6a3a22", "#4a2e1e", "#5c4c42"),          // tan with brown trim (earth tones)
  e02: P("#d6cbb0", "#f4f2ec", "#3f5a3a", "#2f4a32", "#6a645e"),          // beige vinyl, hunter green
  e17: P("#8f969b", "#f2f1ee", "#2a3a5a", "#2b2b2b", "#4e4c4a"),          // greige grey, navy door
  e26: P("#efeee9", "#f2f1ee", "#1c1c1e", "#1c1c1e", "#3a3a3c", "#1d1e20"), // modern farmhouse: white, black frames
};
export const ERA_PALS: Record<Era, Pal[]> = {
  e62: [P("#a9cfc0", "#f6f3ea", "#2f6f6a", "#2f5a4c", "#8a918a"), P("#e8c6c4", "#f6f3ea", "#3c5a8a", "#6a4a3a", "#9a948c"), P("#b9cfe0", "#f6f3ea", "#c33a2c", "#2c3e50", "#858a8a"),
    P("#f1ede2", "#f6f3ea", "#e0a030", "#3d6b5c", "#7f8582"), P("#d9e6c6", "#f6f3ea", "#a8352d", "#3a5a40", "#8e8a80"), P("#efe0c0", "#f6f3ea", "#2f6f6a", "#7a4a3a", "#8a8a84")],
  e84: [P("#8c6c4c", "#efe7d6", "#4a2e1e", "#3a2618", "#55473f"), P("#c7b289", "#5a3e2a", "#7a4a22", "#5a3e2a", "#5e5048"), P("#9c8c5c", "#efe7d6", "#5a3a1e", "#4a3a1a", "#4f4842"),
    P("#a8705a", "#efe7d6", "#5a2e1e", "#4a2a1e", "#584a44"), P("#d3c5a5", "#6a4a32", "#6a3a22", "#6a4a32", "#5a4c44"), P("#b7a48a", "#efe7d6", "#4a2e1e", "#4a3a2a", "#544842")],
  e02: [P("#ddd2b6", "#f4f2ec", "#6b2530", "#5a2028", "#6a645e"), P("#c8c1ab", "#f4f2ec", "#3f5a3a", "#2f4a32", "#625e5a"), P("#e8e3cf", "#f4f2ec", "#2a3e5a", "#2a3e5a", "#68625c"),
    P("#b9c4b6", "#f4f2ec", "#6b2530", "#3f5a3a", "#5e5a56"), P("#cfd3d4", "#f4f2ec", "#3f5a3a", "#2a3e5a", "#66625e"), P("#d9c9a6", "#f4f2ec", "#5a2028", "#5a2028", "#6a645e")],
  e17: [P("#a9a8a2", "#f2f1ee", "#1e1e1e", "#2b2b2b", "#4b4947"), P("#6f7a82", "#f2f1ee", "#9a2a22", "#2b2b2b", "#454545"), P("#c6c2b8", "#f2f1ee", "#2a3a5a", "#3a4656", "#4e4c4a"),
    P("#e4e2dc", "#f2f1ee", "#2a3a5a", "#2b2b2b", "#4a4846"), P("#8b928a", "#f2f1ee", "#1e1e1e", "#2b2b2b", "#484644"), P("#b3aea3", "#f2f1ee", "#5a2a22", "#3a4656", "#4c4a48")],
  e26: [P("#3b3e42", "#efeee9", "#b8823a", "#1c1c1e", "#2f2f31", "#1d1e20"), P("#8a9682", "#efeee9", "#1c1c1e", "#1c1c1e", "#38383a", "#1d1e20"), P("#efeee9", "#efeee9", "#2f4a5a", "#1c1c1e", "#3a3a3c", "#1d1e20"),
    P("#d6d2c8", "#efeee9", "#1c1c1e", "#2b2b2b", "#3c3c3e", "#1d1e20"), P("#5b6670", "#efeee9", "#b8823a", "#1c1c1e", "#333335", "#1d1e20"), P("#e9e6de", "#efeee9", "#1c1c1e", "#1c1c1e", "#3a3a3c", "#1d1e20")],
};
export const palFor = (l: Lot, era: Era): Pal => (l.id === "hero" ? HERO_PAL[era] : ERA_PALS[era][l.pal % ERA_PALS[era].length]);

/** street trees grow with the decades (a new 1950s subdivision has saplings) */
export const TREE_SCALE: Record<Era, number> = { e62: 0.62, e84: 0.82, e02: 0.95, e17: 1.0, e26: 1.04 };
/** utility poles with overhead wires in the older eras (buried later) */
export const HAS_POLES: Record<Era, boolean> = { e62: true, e84: true, e02: true, e17: false, e26: false };
