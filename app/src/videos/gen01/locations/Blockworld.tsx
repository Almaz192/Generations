// L2 BLOCKWORLD: a generic blocky online-game server plaza (our own look: chunky bevelled voxels, painterly brush
// textures, no pixel art, no studs, no real game's UI). Gen Alpha stands on a stepped gold pedestal in the middle;
// a crowd of blocky players bows to him in waves while gold game coins rain down. A year later the same plaza is
// empty and quiet (mode "empty").
// World (metres, y up): pedestal at the origin, Alpha's soles at BLOCK.pedestalTop [0, 1.2, 0]; crowd ring r 3.3-7.4
// around it with a red-carpet aisle toward +z; stone plaza r 9.6, flags + curb at its edge; trees / mounds / floating
// signs at r 11-26; voxel hills from r 31, mountains from r 70, floating islands and clouds in the sky.
// Every animation is a pure function of the absolute frame with a start-frame parameter (see the helpers below).
import React from "react";
import { useStage } from "../../../engine/context";
import { LookRig, RigProps } from "../../../engine/rig";
import { HDRI } from "../../../engine/assets";
import { orbit, crane } from "../../../engine/camera";
import type { CamKey } from "../../../engine/camera";
import { BLOCK } from "./blockworld/layout";
import { Sky, SKY, Ground, Pedestal, Surroundings, Flags, Signs, Distance, Clouds } from "./blockworld/scenery";
import { Crowd } from "./blockworld/crowd";
import { Coins, Twinkles } from "./blockworld/coins";
import type { ShowerOpts } from "./blockworld/coins";
import { Pets } from "./blockworld/pets";
import type { PetKind } from "./blockworld/pets";

export { BLOCK, groundY } from "./blockworld/layout";
export { bowWave, avatarPose, makeCrowd, bowShare } from "./blockworld/crowd";
export type { Avatar } from "./blockworld/crowd";
export { coinShower, Twinkles } from "./blockworld/coins";
export type { ShowerOpts, CoinState } from "./blockworld/coins";
export { petPop, PET_SLOTS } from "./blockworld/pets";
export type { PetKind } from "./blockworld/pets";

// ---------------------------------------------------------------- Alpha's skins
/** game skins for Alpha's card (`colors` of <Card gen="alpha">): hoodie, trousers, shoes, controller */
export const SKINS: Record<string, string>[] = [
  { top: "#ffcc2e", pants: "#e0a10f", shoe: "#fff1a8", prop: "#ffcc2e" },          // gold
  { top: "#ff4fa3", pants: "#33c3ff", shoe: "#ffe23a", prop: "#7cf07c" },          // rainbow-ish
  { top: "#3fbf5a", pants: "#1f7a3a", shoe: "#b6f05a", prop: "#ffd23a" },          // dragon green
  { top: "#6a4cff", pants: "#2a1f6e", shoe: "#ff7ae0", prop: "#3fe0ff" },          // galaxy
  { top: "#ff5a1f", pants: "#3a2320", shoe: "#ffb31a", prop: "#ff5a1f" },          // lava
  { top: "#9be7ff", pants: "#3d8fd6", shoe: "#ffffff", prop: "#9be7ff" },          // ice
  { top: "#ff9ad5", pants: "#fff07a", shoe: "#7ae0ff", prop: "#ff9ad5" },          // candy
  { top: "#2b2b3a", pants: "#2b2b3a", shoe: "#e5443a", prop: "#e5443a" },          // ninja
  { top: "#b7fff4", pants: "#36d6c3", shoe: "#ffffff", prop: "#36d6c3" },          // diamond
];
/** the plain grey starter skin of the year-later shot */
export const DEFAULT_SKIN: Record<string, string> = { top: "#a9abb0", pants: "#6f727a", shoe: "#8c8f95", sole: "#d9d9d9", sock: "#d9d9d9", prop: "#8c8f95" };
/** Alpha's skin at frame f: undefined (his own clothes) before f0, then a new skin every `every` frames (cycling),
 *  frozen on the last one shown from `until` on */
export function skinAt(f: number, f0: number, every = 6, until?: number): Record<string, string> | undefined {
  if (f < f0) return undefined;
  const k = Math.floor((Math.min(f, until ?? Infinity) - f0) / every);
  return SKINS[((k % SKINS.length) + SKINS.length) % SKINS.length];
}
/** frames where the skin changes (for a twinkle burst or a "pop" SFX) */
export const skinSwaps = (f0: number, until: number, every = 6) => Array.from({ length: Math.max(0, Math.floor((until - f0) / every) + 1) }, (_, i) => f0 + i * every);
/** happy bounce of the year-later shot: soles height offset in m (hops of `period` frames from f0) */
export function alphaHop(f: number, f0: number, height = 0.2, period = 13) {
  if (f < f0) return 0;
  const u = ((f - f0) % period) / period;
  return height * Math.sin(Math.PI * u) ** 0.8;
}

// ---------------------------------------------------------------- light
/** LookRig defaults for this location: the "game" look, a fixed high sun, closer haze, shadow box over the plaza */
export const BLOCK_RIG: Partial<RigProps> = {
  look: "game", sunWorld: BLOCK.sunWorld, target: [0, 0.8, 0], shadowSize: 10.5,
  keyI: 3.0, fillI: 1.05, sky: "#d8ecff", ground: "#8fc06a", bg: SKY.horizon, fog: [SKY.horizon, 20, 140], envI: 0.55,
};
export const BlockRig: React.FC<Partial<RigProps>> = (p) => <LookRig {...BLOCK_RIG} {...p} />;

// ---------------------------------------------------------------- the location
export type BlockworldProps = {
  mode?: "rich" | "empty";        // "empty" = a year later: no crowd, coins, pets, carpet (default "rich")
  crowd?: number;                 // avatar count (default 72, 40-80 reads well)
  cheerAt?: number | null;        // crowd starts jumping / waving (default: coinsAt)
  bowAt?: number | null;          // bowing waves start (outward from the pedestal, one bow every 26 f)
  coinsAt?: number | null;        // coin throw + shower starts
  coins?: ShowerOpts;
  petsAt?: number | null;         // first pet pops; then every `petGap` frames
  petGap?: number;
  pets?: PetKind[];               // pop order (default dog, dragon, cat)
  skinFx?: { from: number; until: number; every?: number } | null; // twinkle burst at Alpha on every skin swap
  hdri?: boolean;                 // environment reflections (coins, gold) from the plaza HDRI (default true)
  distance?: boolean;             // hills, mountains, islands (default true)
  keepOut?: [number, number, number][]; // [x, z, radius] crowd-free spots for a camera inside the crowd (see BLOCK_KEEPOUT)
};

export const Blockworld: React.FC<BlockworldProps> = ({
  mode = "rich", crowd = 72, cheerAt, bowAt = null, coinsAt = null, coins, petsAt = null, petGap = 9, pets, skinFx = null, hdri = true, distance = true, keepOut,
}) => {
  const { f } = useStage();
  const rich = mode !== "empty";
  const A = BLOCK.pedestalTop;
  const tw: [number, number, number, number][] = rich && skinFx ? skinSwaps(skinFx.from, skinFx.until, skinFx.every).map((s) => [s, A[0], A[1] + 0.75, A[2]]) : [];
  return (
    <group>
      {hdri ? <HDRI path="hdri/ulmer_muenster_1k.hdr" intensity={0.55} /> : null}
      <Sky />
      <Ground carpet={rich} />
      <Pedestal />
      <Surroundings />
      <Flags f={f} />
      <Signs f={f} />
      {distance ? <Distance /> : null}
      <Clouds f={f} />
      {rich ? <Crowd f={f} count={crowd} cheerAt={cheerAt === undefined ? coinsAt : cheerAt} bowAt={bowAt} keepOut={keepOut} /> : null}
      {rich ? <Coins f0={coinsAt} opts={coins} /> : null}
      {rich ? <Pets petsAt={petsAt} gap={petGap} order={pets} /> : null}
      {tw.length ? <Twinkles at={tw} spread={0.75} size={0.32} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- suggested cameras
/** crowd keep-out zones matching BLOCK_CAMS.kingCrowd (the camera path at r 6.4, 30-44 deg) */
export const BLOCK_KEEPOUT = {
  crowd: [30, 34, 38, 42, 46].map((a) => [Math.sin((a * Math.PI) / 180) * 6.4, Math.cos((a * Math.PI) / 180) * 6.4, 1.45] as [number, number, number]),
};
/** camera starting points tested on the stills (absolute frames f0..f1); the lead re-times them to the words */
export const BLOCK_CAMS = {
  /** low "king" angle from the carpet aisle (the crowd at both sides): looking up at Alpha, pets and coins against the sky */
  king: (f0: number, f1: number): CamKey[] => [{ f: f0, pos: orbit([0, 0.95, 0], 5.3, 0, -7, 7, f0, f1), look: [0, 1.9, 0], fov: 42 }],
  /** tighter, lower orbit right at the pedestal (stays inside the carpet aisle, |x| < 1.25): Alpha big against the sky */
  kingLow: (f0: number, f1: number): CamKey[] => [{ f: f0, pos: orbit([0, 0.9, 0], 3.2, 0, -20, 16, f0, f1), look: [0, 1.78, 0], fov: 50 }],
  /** over the worshippers' heads (pass keepOut={BLOCK_KEEPOUT.crowd} to <Blockworld>): rows of players between the
   *  lens and the pedestal; when they bow, their heads drop and reveal Alpha */
  kingCrowd: (f0: number, f1: number): CamKey[] => [{ f: f0, pos: orbit([0, 1.42, 0], 6.4, 0, 30, 44, f0, f1), look: [0, 1.85, 0], fov: 40 }],
  /** wide of the bowing crowd and the coin shower, from above the carpet, slowly craning down */
  wide: (f0: number, f1: number): CamKey[] => [{ f: f0, pos: crane([1.0, 5.8, 12.8], [2.4, 5.2, 11.8], [3.2, 4.6, 10.4], f0, f1), look: [0, 1.25, 0], fov: 46 }],
  /** year later: a slow medium orbit around lonely Alpha */
  empty: (f0: number, f1: number): CamKey[] => [{ f: f0, pos: orbit([0, 3.9, 0], 7.4, 0, 26, -18, f0, f1), look: [0, 1.35, 0], fov: 40 }],
};
