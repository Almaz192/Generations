// Video 02, Gen X act (11 AM, look "vhs80s"): ready-made shots for <Shots>. Every beat is in LOCAL frames from `from`
// (defaults in the exported *_BEATS, measured on voice/words.json), so the assembler can anchor them to words.
//   highwayShots({ from, to?, beats? })   "Every car on the road is now a DeLorean."  (default 66 f)
//   stadiumShots({ from, to?, beats? })   "And the new national anthem is Billie Jean. So before every game, the whole
//                                          stadium stands up..."  (default 160 f; upper ~30 % calm for 0..45 f: stamp)
//   moonwalkShots({ from, to?, beats? })  "...and moonwalks."  (default 64 f incl. a ~0.5 s tail)
import React from "react";
import type { CamKey, Kick } from "../../../../engine/camera";
import { crane, dolly, glide } from "../../../../engine/camera";
import type { Shot } from "../../../../engine/Stage";
import { LookRig } from "../../../../engine/rig";
import { GX_LOOK, GX_RIG } from "./world";
import { GullwingFleet, Highway, HW_CAMS, traffic } from "./Highway";
import { doorAngle } from "./car";
import { AnthemPresident, STAD, Stadium, StadiumCrowd, anthemCrowd, moonwalkCrowd } from "./Stadium";
import type { BoardMsg } from "./Stadium";

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

// ---------------------------------------------------------------- 1. highway
/** doors = local frame the doors start rising (all cars in sync, ~0.9 s, on "now"), doorDur = frames to fully open,
 *  len = default shot length */
export type HighwayBeats = { doors: number; doorDur: number; len: number };
export const HIGHWAY_BEATS: HighwayBeats = { doors: 27, doorDur: 14, len: 66 };
export type ShotOpts<B> = { from: number; to?: number; beats?: Partial<B>; id?: string; xfadeIn?: number };

export function highwayShots({ from, to, beats, id = "gx-highway", xfadeIn, cam = "crane" }: ShotOpts<HighwayBeats> & { cam?: "crane" | "track" }): Shot[] {
  const b = { ...HIGHWAY_BEATS, ...beats }, end = to ?? from + b.len;
  return [{
    id, from, to: end, look: GX_LOOK.look, bloom: GX_LOOK.bloom, xfade: xfadeIn,
    cam: HW_CAMS[cam](from, end),
    kicks: [[from + b.doors + b.doorDur - 2, 0.6]],
    dof: { blur: 2.5 },
    scene: ({ f }) => {
      const t = f - from;
      return (
        <>
          <LookRig {...GX_RIG} target={[6, 0, -18]} shadowSize={42} />
          <Highway />
          <GullwingFleet cars={traffic(t)} door={doorAngle(t, b.doors, b.doorDur)} />
        </>
      );
    },
  }];
}

// ---------------------------------------------------------------- 2. stadium (anthem)
/** stand = local frame the crowd starts getting up (word "stands"), stagger = spread of the start (frames), rise =
 *  frames getting up, heart = frames standing before the hand goes on the heart, board = the ribbon board switches
 *  from "WELCOME TO 1985" to "PLEASE RISE", presHeart = the president's hand on heart, calm = frames the upper ~30 %
 *  stays sky only (stamp), len = default shot length */
export type StadiumBeats = { stand: number; stagger: number; rise: number; heart: number; board: number; presHeart: number; calm: number; len: number };
export const STADIUM_BEATS: StadiumBeats = { stand: 140, stagger: 8, rise: 4, heart: 5, board: 106, presHeart: 138, calm: 45, len: 160 };

/** camera: wide establishing from high on the near side, a slow crane-push toward the main stand, settling low behind
 *  the field on the word "stands", then a small lift as everyone rises */
export function stadiumCams(from: number, b: StadiumBeats = STADIUM_BEATS): CamKey[] {
  const f1 = from + b.stand - 6, e = (u: number) => 0.45 * clamp01(u) + 0.55 * glide(u);
  return [
    { f: from, fov: (f) => 58 - 14 * e((f - from) / (f1 - from)),
      pos: crane([0, 15, 29], [0.2, 7, 15], [0.6, 3.0, 3.0], from, f1, e), look: dolly([0, 9.2, -34], [0, 6.0, -34], from, f1, e) },
    { f: from + b.stand, dur: 22, pos: [0.65, 3.45, 3.6], look: [0, 6.7, -34], fov: 44, push: 0.08 },
  ];
}
export function stadiumShots({ from, to, beats, id = "gx-stadium", xfadeIn, president = true }: ShotOpts<StadiumBeats> & { president?: boolean }): Shot[] {
  const b = { ...STADIUM_BEATS, ...beats }, end = to ?? from + b.len;
  return [{
    id, from, to: end, look: GX_LOOK.look, bloom: GX_LOOK.bloom, xfade: xfadeIn,
    cam: stadiumCams(from, b),
    kicks: [[from + b.stand + b.stagger, 0.45]],
    dof: { blur: (f) => 0.6 + 1.2 * clamp01((f - from) / b.stand), focus: [0, 4, -24] },
    scene: ({ f }) => {
      const t = f - from, board: BoardMsg = t >= b.board ? "rise" : "welcome";
      return (
        <>
          <LookRig {...GX_RIG} target={[0, 6, -30]} shadowSize={44} />
          <Stadium board={board} />
          <StadiumCrowd people={anthemCrowd(t, b)} />
          {president ? <AnthemPresident from={from} heartAt={b.presHeart} /> : null}
        </>
      );
    },
  }];
}

// ---------------------------------------------------------------- 3. moonwalk
/** zoom = frames of the opening crash zoom, glide = m per frame each fan slides backward, hold = video frames per
 *  pose frame (4 pose frames), len = default shot length */
export type MoonwalkBeats = { zoom: number; glide: number; hold: number; len: number };
export const MOONWALK_BEATS: MoonwalkBeats = { zoom: 8, glide: 0.02, hold: 4, len: 64 };

/** camera: worm's-eye from the field just in front of the main stand's wall, dutch, crash zoom in, then a slow track
 *  against the slide (screen-left) so the whole wall of fans glides right past the lens */
export function moonwalkCams(from: number, b: MoonwalkBeats = MOONWALK_BEATS): CamKey[] {
  const pos: [number, number, number] = [4.4, 1.45, -21.2], look: [number, number, number] = [-1.4, 8.4, -42];
  return [
    { f: from, pos, look, fov: 64, roll: -7 },
    { f: from + 1, dur: b.zoom, pos, look, fov: 46, roll: -7, track: [-0.022, 0.002, 0] },
  ];
}
export function moonwalkShots({ from, to, beats, id = "gx-moonwalk", xfadeIn, board = "stars" }: ShotOpts<MoonwalkBeats> & { board?: BoardMsg }): Shot[] {
  const b = { ...MOONWALK_BEATS, ...beats }, end = to ?? from + b.len;
  const kicks: Kick[] = [[from + b.zoom, 0.8]];
  return [{
    id, from, to: end, look: GX_LOOK.look, bloom: GX_LOOK.bloom, xfade: xfadeIn,
    cam: moonwalkCams(from, b), kicks,
    dof: { blur: 3, focus: [0, 4, -33] },
    scene: ({ f }) => (
      <>
        <LookRig {...GX_RIG} target={[0, 6, -32]} shadowSize={30} />
        <Stadium board={board} />
        <StadiumCrowd people={moonwalkCrowd(f - from, { glide: b.glide, hold: b.hold })} maxNear={40} />
      </>
    ),
  }];
}
export { STAD };
