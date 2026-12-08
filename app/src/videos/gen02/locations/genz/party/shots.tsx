// Video 02, Gen Z world, 6 PM -> night: "And the White House throws the biggest party in its history, where everyone's
// filming." Shot builder (contract of ../shots.tsx): every beat in LOCAL frames from `from`, defaults in PARTY_BEATS
// (from the voice: 0 = "And" 50.23 s; "biggest" 37, "party" 46, "history" 69, "everyone's" 94, "filming" 110, end 128).
//   partyShots({ from, to?, beats? }) -> 3 shots:
//     pg-party-wide    0 .. stage      high over the crowd (seen from behind: thousands of glowing phone screens), the
//                                      lit White House, the stage + beams; cranes down and pushes toward the stage
//     pg-party-stage   stage .. reveal behind the front rows: the DJ goes wild on the beat, the Gen Z president films
//                                      beside him, strobes, confetti; foreground phones show the stage on their screens
//     pg-party-reveal  reveal .. to    from the stage edge on the front-row faces lit by their phones, then on
//                                      "filming" the camera rises and pulls back: EVERY single person is filming
// Look: neonZ (shot grade), the White House genz rig, bloom 0.9.
import React from "react";
import { Card } from "../../../../../engine/cast";
import { Crowd } from "../../../../../engine/crowd";
import { crane, dolly, ease } from "../../../../../engine/camera";
import type { CamKey, V3 } from "../../../../../engine/camera";
import type { Shot } from "../../../../../engine/Stage";
import { WhiteHouse } from "../../WhiteHouse";
import { FacadeNeon, Uplights, StringLights } from "../../wh/dress";
import { ZPOSE_VLOG } from "../shots";
import { PARTY, beatPhase } from "./layout";
import { PartyCrowd } from "./PartyCrowd";
import { PartyStage } from "./PartyStage";
import { ConfettiRain } from "./Confetti";

/** local frames */
export type PartyBeats = {
  beat: number;          // frames per club beat (14 = 128.6 BPM)
  stage: number;         // cut to the stage shot
  reveal: number;        // cut to the reveal shot (front-row faces)
  rise: number;          // the reveal camera starts rising ("filming")
  riseDur: number;
  end: number;           // default length of the whole piece
  flashes: number[];     // strobe hits
};
export const PARTY_BEATS: PartyBeats = { beat: 14, stage: 56, reveal: 94, rise: 103, riseDur: 26, end: 132, flashes: [37, 46, 60, 74, 88, 109] };

/** strobe 0..1 at local frame lf */
export const partyFlash = (lf: number, b: PartyBeats = PARTY_BEATS) => b.flashes.reduce((a, f0) => (lf >= f0 ? Math.max(a, Math.exp(-(lf - f0) / 1.6)) : a), 0);

/** cameras (absolute frame keys) */
export const PARTY_CAMS = {
  /** high over the back of the crowd -> down toward the stage (keeps moving through the cut) */
  wide(f0: number, len: number): CamKey[] {
    const f1 = f0 + Math.round(len * 1.3);
    return [{ f: f0, pos: crane([3.2, 18.5, 116], [1.6, 13.5, 84], [0.4, 7.4, 50], f0, f1, ease.out), look: dolly([0, 6.8, 8], [0, 4.2, 15.5], f0, f1, ease.out), fov: 46 }];
  },
  /** behind the front rows, on the DJ (slow push + a little drift) */
  stage(f0: number): CamKey[] {
    return [{ f: f0, pos: [-0.7, 3.0, 27.6], look: [0.6, 2.45, 16.8], fov: 32, push: 0.3, track: [0.006, 0, 0] }];
  },
  /** front-row faces from the stage edge, then the rise over the whole lawn */
  reveal(f0: number, rise: number, riseDur: number): CamKey[] {
    return [
      { f: f0, pos: [0.55, 2.6, 21.25], look: [0.15, 1.2, 29], fov: 38, push: 0.25 },
      { f: rise, dur: riseDur, pos: [0, 17, 17.2], look: [0, 0, 54], fov: 50, push: 0.08 },
    ];
  },
};

// ---------------------------------------------------------------- scene parts
const DJ_ID = "manYoung" as const;
/** the DJ: djDecks frames swapped every half beat, a hop on every beat ("going wild") */
const DJ: React.FC<{ lf: number; beat: number }> = ({ lf, beat }) => {
  const ph = beatPhase(lf, beat), hop = 0.11 * Math.max(0, Math.sin(Math.PI * Math.min(1, ph * 1.6)));
  const frame = Math.floor(lf / Math.max(2, Math.round(beat / 2))) % 2;
  const [x, y, z] = PARTY.dj;
  return <Crowd people={[{ id: DJ_ID, outfit: "dj", pose: "djDecks", frame, expr: "happy", pos: [x, y + hop, z], seed: 3 }]} maxNear={2} shadow={0.6} />;
};
/** Gen Z president beside the DJ, filming (vlog pose: phone up, selfie) */
const President: React.FC<{ lf: number; beat: number }> = ({ lf, beat }) => {
  const ph = beatPhase(lf + 3, beat), b = 0.04 * Math.max(0, Math.sin(Math.PI * ph)) ** 2;
  const [x, y, z] = PARTY.president;
  return <Card gen="z" pos={[x, y + b, z]} pose={ZPOSE_VLOG} expr="happy" />;
};
const World: React.FC<{ lf: number }> = ({ lf }) => (
  <>
    <WhiteHouse world="genz" dressing={false} t={lf} />
    <FacadeNeon top="#c06aff" base="#ff4fa8" intensity={3.5} />
    <Uplights colors={["#ff4fa8", "#8a5aff", "#4fd8ff", "#8a5aff", "#ff4fa8"]} />
    <StringLights t={lf} />
  </>
);

export type PartyShotsOpts = { from: number; to?: number; beats?: Partial<PartyBeats>; id?: string; xfadeIn?: number };
export function partyShots({ from, to, beats, id = "pg-party", xfadeIn }: PartyShotsOpts): Shot[] {
  const b: PartyBeats = { ...PARTY_BEATS, ...beats }, F = (x: number) => from + x, end = to ?? F(b.end);
  const look = "neonZ" as const, bloom = 0.9;
  const fl = (f: number) => partyFlash(f - from, b);
  return [
    {
      id: `${id}-wide`, from: F(0), to: F(b.stage), look, bloom, xfade: xfadeIn,
      cam: PARTY_CAMS.wide(F(0), b.stage), dof: { blur: 2.5, focus: [0, 3, 18] },
      scene: ({ f }) => {
        const lf = f - from, flash = fl(f);
        return (
          <>
            <World lf={lf} />
            <PartyStage lf={lf} beat={b.beat} flash={flash} />
            <DJ lf={lf} beat={b.beat} />
            <President lf={lf} beat={b.beat} />
            <PartyCrowd view="back" lf={lf} beat={b.beat} flash={flash} />
            <ConfettiRain t={lf} center={[0, 9, 46]} size={[44, 18, 56]} n={2600} piece={0.11} />
          </>
        );
      },
    },
    {
      id: `${id}-stage`, from: F(b.stage), to: F(b.reveal), look, bloom,
      cam: PARTY_CAMS.stage(F(b.stage)), dof: { blur: 4, focus: [0.3, 3.1, 16.8] },
      scene: ({ f }) => {
        const lf = f - from, flash = fl(f);
        return (
          <>
            <World lf={lf} />
            <PartyStage lf={lf} beat={b.beat} flash={flash} />
            <DJ lf={lf} beat={b.beat} />
            <President lf={lf} beat={b.beat} />
            <PartyCrowd view="back" lf={lf} beat={b.beat} flash={flash} clipNear={1.1} />
            <ConfettiRain t={lf} center={[0, 5, 24]} size={[16, 10, 16]} n={1400} piece={0.07} seed={9} />
          </>
        );
      },
    },
    {
      id: `${id}-reveal`, from: F(b.reveal), to: end, look, bloom,
      cam: PARTY_CAMS.reveal(F(b.reveal), F(b.rise), b.riseDur),
      dof: { blur: (f: number) => 8 * (1 - ease.inOut((f - F(b.rise)) / b.riseDur)), focus: (f: number): V3 => (f < F(b.rise) ? [0.2, 2.0, 24.4] : [0, 1.5, 40]) },
      scene: ({ f }) => {
        const lf = f - from, flash = fl(f);
        return (
          <>
            <World lf={lf} />
            <PartyStage lf={lf} beat={b.beat} flash={flash} beamOpacity={0.45} floor={false} />
            <PartyCrowd view="front" lf={lf} beat={b.beat} flash={flash} />
            <ConfettiRain t={lf} center={[0, 7, 34]} size={[30, 14, 26]} n={1800} piece={0.08} seed={13} />
          </>
        );
      },
    },
  ];
}
