// Video 03 street marks (world metres, y = ground / seat height under a card's soles). Cards stand ON these points;
// seats are surface points for <SeatedCard seat=...>. Computed from the layout, so they follow any layout change.
import type { Era } from "../../timeline";
import { LOTS, Lot, ROAD, HERO_SPEC, lotToWorld, lotFrame, TREE_SCALE, STORY_LOTS, V3, CLIMB_AT } from "./layout";
import { garageInfo, PORCH_Z } from "./house";
import { kidSeatInfo } from "./rooms";
import { lampTop, lampEmit, lampTypeOf, LampType } from "./lamp";
import { CLIMB } from "./props";
import { streetZ, FAR_BOY_LOTS_X } from "./far";

const lot = (id: string) => LOTS.find((l) => l.id === id)!;
const ROADY = -0.1;               // asphalt top
const WALKY = 0.04;               // sidewalk top
/** a house's front door threshold (world) */
export const doorOf = (id: string): V3 => { const l = lot(id); return lotToWorld(l, [l.spec.door, l.spec.floor, 0.05]); };
/** where a parent stands on a porch / stoop, facing the street: a little right of the door, near the front edge */
export const porchSpot = (id: string, dx = 0.55): V3 => {
  const l = lot(id), s = l.spec, z = s.porch === "full" ? PORCH_Z - 0.75 : s.porch === "portico" ? 1.15 : 0.85;
  return lotToWorld(l, [s.door + dx, s.floor, z + l.setback * 0]);
};
const g = garageInfo(HERO_SPEC)!;
const kid = kidSeatInfo(HERO_SPEC)!;
/** seats along the hero garage roof front edge (left -> right), slightly up the slope from the gutter */
const roofSeat = (x: number): V3 => [x, +(g.edgeY + 0.28 * Math.sin(g.slope)).toFixed(3), +(g.edgeZ - 0.28 * Math.cos(g.slope) - 0.06).toFixed(3)];
/** the climbable tree's limb (lot n3) in an era (the tree is scaled with the decades) */
export const treeSeat = (era: Era): V3 => {
  const l = lot("n3"), s = Math.max(0.75, TREE_SCALE[era]), r = 0.25, [x, y, z] = CLIMB.seat;
  const lx = CLIMB_AT[0] + s * (x * Math.cos(r) + z * Math.sin(r)), lz = CLIMB_AT[1] + s * (-x * Math.sin(r) + z * Math.cos(r));
  return lotToWorld(l, [lx, s * y, lz]);
};
const LAMP_BASE: V3 = [-3.6, 0, ROAD.strip];
const tops = (base: V3) => ({ e62: lampTop("inc", base), e84: lampTop("sodium", base), e02: lampTop("sodium", base), e17: lampTop("sodium", base), e26: lampTop("led", base) } as Record<Era, V3>);

export const STREET = {
  /** THE streetlight at the hero curb: pole foot, the head's emitter and the top of the head (the pigeon stands here) */
  lamp: {
    base: LAMP_BASE,
    top: tops(LAMP_BASE),
    emit: { e62: lampEmit("inc", LAMP_BASE), e84: lampEmit("sodium", LAMP_BASE), e02: lampEmit("sodium", LAMP_BASE), e17: lampEmit("sodium", LAMP_BASE), e26: lampEmit("led", LAMP_BASE) } as Record<Era, V3>,
    /** 2017: the next lamp down the street (already LED) */
    led17Top: lampTop("led", [-47.6, 0, ROAD.strip]),
    typeOf: (era: Era): LampType => lampTypeOf(era),
  },
  hero: {
    door: doorOf("hero"),
    porchLight: [0.82, HERO_SPEC.floor + 1.85, 0.12] as V3,
    /** 1962: dad on the porch (top of the steps, right of the door) */
    dad62: [0.62, HERO_SPEC.floor, 1.75] as V3,
    /** 1962: the beagle sits at dad's feet (its right) / runs in from the lawn along this path */
    beagle: [0.05, HERO_SPEC.floor, 2.05] as V3,
    beaglePath: [[-5.5, 0.0, 7.6], [-1.6, 0.03, 4.6], [0, 0.03, 3.3], [0, 0.2, 2.75], [0.05, HERO_SPEC.floor, 2.05]] as V3[],
    /** 1962: the boy arrives out of breath on the walk below the steps */
    boyArrive: [-0.45, 0.03, 4.3] as V3,
    /** 1984: mom yelling from the porch, under the porch light */
    mom84: [0.55, HERO_SPEC.floor, 1.45] as V3,
    /** 2026: dad on the lawn (right of the walk), the house with the lit upstairs window behind him */
    dad26: [2.3, 0.0, 5.6] as V3,
    lawnL: [-2.6, 0.0, 5.3] as V3,
    walk: [0, 0.03, 4.8] as V3,
    driveway: [7.4, 0.032, 4.5] as V3,
    /** 2026: the boy's window seat (inside, behind the glass): seat surface, the spot beside him (backpack), glass centre */
    windowSeat: kid.seat as V3, backpack: kid.side as V3, windowGlass: kid.glass as V3,
    /** garage roof front edge: 4 seats (left -> right) for kids sitting with legs over the gutter; edge line y / z */
    garageRoof: [5.2, 6.55, 7.9, 9.25].map(roofSeat) as V3[],
    garageEdge: { y: g.edgeY, z: g.edgeZ, x0: g.x0, x1: g.x1 },
    /** 2026: the cobwebbed kid's bike by the garage, the EV's charger on the garage pier */
    kidBike: [g.x1 - 0.55, 0, g.zf + 0.34] as V3,
    charger: [4.62, 1.15, -1.13] as V3,
  },
  /** porch spots of the 5 story lots (1962 .. 2026 in MIXED mode, left -> right) */
  storyPorches: STORY_LOTS.map((id) => porchSpot(id)) as V3[],
  storyDoors: STORY_LOTS.map((id) => doorOf(id)) as V3[],
  /** hook: kids playing in the street (ball, BMX, scooter, skateboard), in front of the 2017 / 2026 houses */
  hookKids: { ball: [-7.5, ROADY, 13.4] as V3, bmx: [-14.5, ROADY, 16.2] as V3, scooter: [-1.8, ROADY, 16.4] as V3, skate: [-21.5, ROADY, 13.8] as V3 },
  /** 1984 "five Jennifers": where each girl is, and the front door each one runs to */
  jennifers: {
    bmx: [-4.2, ROADY, 13.8] as V3,                  // our Gen X on her BMX (in the street, by the lamp)
    skates: [3.5, ROADY, 16.2] as V3,
    rope: [-2.0, WALKY, (ROAD.walk0 + ROAD.walk1) / 2] as V3,
    roof: roofSeat(6.55),
    tree: treeSeat("e84"),
  },
  jenniferDoors: { bmx: doorOf("hero"), skates: doorOf("s4"), rope: doorOf("n3"), roof: doorOf("n5"), tree: doorOf("s3") } as Record<string, V3>,
  /** 1962 aerial: the boy with the ball three streets away (street #3, on the road) and the porch he hears from */
  farBoy: [FAR_BOY_LOTS_X + 1.5, ROADY, streetZ(3) + 1.6] as V3,
  farStreets: [streetZ(1), streetZ(2), streetZ(3)],
};

/** lot helpers for directors */
export const lotDoor = doorOf;
export const lotPos = (id: string) => lotFrame(lot(id)).pos;
export type { Lot };
