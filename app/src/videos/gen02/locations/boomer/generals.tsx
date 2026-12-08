// Video 02, Boomers' America, 8 AM: "Nobody has the heart to tell him Germany's been an ally since 1955."
// The boomer Oval Office (era70s look) with a big Europe roll-down map on the east wall (red arrow on Germany), a row of
// five generals (extras, `general` outfit: generic, no real insignia) in front of it. They slowly glance at each other,
// one raises a hand halfway ... and lowers it. Awkward silence. The boomer president is proud behind the desk, oblivious.
// Shot builder (contract of genz/shots.tsx): beats in LOCAL frames from `from`, defaults in GENERALS_BEATS
// (0 = "Nobody" 11.03 s; "Germany's" 41, "ally" 66, end of "1955" 126).
//   generalsShots({ from, to?, beats? }) -> 3 shots:
//     pg-gen-wide    0 .. boomer       the map + the row of generals, slow push; the glances start
//     pg-gen-boomer  boomer .. back    cut to the proud boomer behind the desk (low hero angle, slow push)
//     pg-gen-row     back .. to        back on the generals, closer: the hand goes up halfway, then down; silence
import React from "react";
import { Card, blinkAt } from "../../../../engine/cast";
import { Crowd, CrowdPerson, ExtraId, ExtraPose } from "../../../../engine/crowd";
import type { CamKey, V3 } from "../../../../engine/camera";
import type { Shot } from "../../../../engine/Stage";
import { OvalOffice, OVAL } from "../OvalOffice";
import { EuropeMap, mapWorld } from "../EuropeMap";
import { ovalAt } from "../wh/oval";

// ---------------------------------------------------------------- layout (oval room metres, see OvalOffice.tsx)
const WALL = ovalAt(1.77, 0.24);
const N: V3 = [Math.sin(WALL.yaw), 0, Math.cos(WALL.yaw)];     // out of the wall, into the room
const T: V3 = [Math.cos(WALL.yaw), 0, -Math.sin(WALL.yaw)];    // along the wall: the map's left -> right
/** point `out` m in front of the map wall, `along` m to the map's right, at height y */
export const atWall = (out: number, along: number, y = 0): V3 => [WALL.p[0] + N[0] * out + T[0] * along, y, WALL.p[2] + N[2] * out + T[2] * along];
export const GEN_MAP = { pos: atWall(0, 0, 2.48), rotY: WALL.yaw, width: 2.0 };
/** Germany on the map (world), for camera looks */
export const GERMANY: V3 = mapWorld(10.2, 51.0, GEN_MAP);
const IDS: ExtraId[] = ["manGrey", "manDark", "womanSilver", "manOld", "manGlasses"];
/** soles of the five generals, screen left -> right as seen from the map cameras */
export const GENERAL_MARKS: V3[] = [[-0.96, 1.6], [-0.48, 1.42], [0, 1.64], [0.48, 1.44], [0.96, 1.72]].map(([a, o]) => atWall(o, a));

// ---------------------------------------------------------------- beats
export type GeneralsBeats = {
  boomer: number; back: number;     // cut to the boomer, cut back to the generals
  raise: number; lower: number;     // the hand goes up halfway, comes down
  end: number;                      // default length
  /** pose tracks per general (local frames): [frame, pose]; "raiseHalf" passes frame 0 for 3 frames on the way up / down */
  tracks?: [number, ExtraPose][][];
};
export const GENERALS_BEATS: GeneralsBeats = { boomer: 40, back: 66, raise: 72, lower: 99, end: 126 };
/** the timid half-raised hand (extras.js "raiseHalf": frame 0 on its way, frame 1 up beside the face; added for this
 *  scene, so not in the engine's ExtraPose union) */
const HALF = "raiseHalf" as ExtraPose;
/** who raises the hand (index into GENERAL_MARKS) */
export const RAISER = 4;
/** default pose tracks: slow glances at each other (the outer ones look inward), everyone looks at the raiser */
export function generalTracks(b: GeneralsBeats): [number, ExtraPose][][] {
  const r = b.raise, l = b.lower;
  return [
    [[0, "stand"], [12, "glanceR"], [36, "stand"], [50, "glanceR"], [r + 8, "glanceR"], [l + 1, "stand"], [l + 17, "glanceR"]],
    [[0, "stand"], [9, "glanceL"], [22, "glanceR"], [44, "glanceL"], [r + 2, "glanceR"], [l + 2, "stand"]],
    [[0, "stand"], [17, "glanceR"], [31, "glanceL"], [54, "stand"], [r + 3, "glanceR"], [l + 3, "stand"], [l + 19, "glanceL"]],
    [[0, "stand"], [11, "glanceL"], [27, "glanceR"], [47, "glanceL"], [60, "stand"], [r + 4, "glanceR"], [l + 1, "stand"], [l + 13, "glanceL"]],
    [[0, "stand"], [20, "glanceL"], [40, "stand"], [52, "glanceL"], [r - 6, "stand"], [r, HALF], [l, "stand"], [l + 11, "glanceL"]],
  ];
}
const trackAt = <T,>(tr: [number, T][], lf: number): T => { let v = tr[0][1]; for (const [f, p] of tr) if (lf >= f) v = p; return v; };

/** the five generals at local frame lf */
export function generalsPeople(lf: number, b: GeneralsBeats = GENERALS_BEATS): CrowdPerson[] {
  const tracks = b.tracks ?? generalTracks(b);
  return GENERAL_MARKS.map((pos, i) => {
    const pose = trackAt(tracks[i], lf), changes = tracks[i].map(([f]) => f);
    const blink = blinkAt(Math.round(lf), 40 + i * 7, changes);
    const up = tracks[i].find(([, p]) => p === HALF)?.[0] ?? b.raise;
    const frame = pose === HALF ? (lf - up < 3 || b.lower - lf <= 3 ? 0 : 1) : 0;
    return { id: IDS[i], outfit: "general", pose, frame, expr: "awkward", pos, seed: i + 2, variant: 0, blink };
  });
}

// ---------------------------------------------------------------- cameras
export const GENERALS_CAMS = {
  /** wide: the whole map with the arrow on top, the row of generals below (knees up), slow push */
  wide(f0: number): CamKey[] {
    return [{ f: f0, pos: atWall(8.3, 0.15, 1.2), look: atWall(0, 0.05, 2.0), fov: 40, push: 0.12 }];
  },
  /** the boomer behind the desk, low hero angle, slow push (oblivious, proud) */
  boomer(f0: number): CamKey[] {
    return [{ f: f0, pos: [0.55, 1.12, 0.9], look: [0.02, 1.42, OVAL.president[2]], fov: 40, push: 0.3, track: [-0.004, 0, 0] }];
  },
  /** medium on the generals (waist up) with Germany + the arrow above their heads, slow creep */
  row(f0: number): CamKey[] {
    return [{ f: f0, pos: atWall(5.7, 0.8, 1.45), look: atWall(0, 0.56, 2.0), fov: 38, push: 0.1 }];
  },
};

// ---------------------------------------------------------------- shots
export type GeneralsShotsOpts = { from: number; to?: number; beats?: Partial<GeneralsBeats>; id?: string; xfadeIn?: number };
export function generalsShots({ from, to, beats, id = "pg-gen", xfadeIn }: GeneralsShotsOpts): Shot[] {
  const b: GeneralsBeats = { ...GENERALS_BEATS, ...beats }, F = (x: number) => from + x, end = to ?? F(b.end);
  const look = "era70s" as const;
  const scene = (who: "generals" | "boomer") => ({ f }: { f: number }) => {
    const lf = f - from;
    return (
      <>
        <OvalOffice world="boomer" />
        <EuropeMap highlight="germany" arrow={1} pos={GEN_MAP.pos} rotY={GEN_MAP.rotY} width={GEN_MAP.width} />
        <Crowd people={generalsPeople(lf, b)} maxNear={6} shadow={0.75} />
        <Card gen="boomer" pos={OVAL.president} pose="proud" expr={who === "boomer" ? "proud" : "proud"} />
      </>
    );
  };
  return [
    { id: `${id}-wide`, from: F(0), to: F(b.boomer), look, xfade: xfadeIn, cam: GENERALS_CAMS.wide(F(0)), dof: { blur: 2.5, focus: atWall(1.5, 0, 1.6) }, scene: scene("generals") },
    { id: `${id}-boomer`, from: F(b.boomer), to: F(b.back), look, cam: GENERALS_CAMS.boomer(F(b.boomer)), dof: { blur: 6, focus: [0, 1.4, OVAL.president[2]] }, scene: scene("boomer") },
    { id: `${id}-row`, from: F(b.back), to: end, look, cam: GENERALS_CAMS.row(F(b.back)), dof: { blur: 3, focus: atWall(1.5, 0, 1.65) }, scene: scene("generals") },
  ];
}
