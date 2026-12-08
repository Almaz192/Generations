// L1 WHITE HOUSE in five worlds (video 02): one recognisable neoclassical mansion (north facade: painted stone, 11
// window bays with pediments, a columned portico with pediment and oval, roof balustrade, chimneys, a US flag on the
// roof), the lawn, the horseshoe drive, the fountain, the iron fence, trees and a far obelisk, dressed and lit per world:
//   boomer     1970s warm morning, three period cars on the drive
//   genx       1980s neon dusk: synthwave striped sun, neon outline of the house, glowing grid lawn, palms, chrome
//   millennial soft beige afternoon, pastel planters everywhere (drive, steps, deck, sills, roof, hanging)
//   genz       evening party: ring lights + neon signs on the lawn, coloured uplights, string lights, lit windows
//   alpha      a blocky voxel version (the video-01 Blockworld kit look) on a grass-tile lawn
// World (metres, y up, see wh/layout.ts): facade z = 0 (x -21..21), portico to z = 11, steps to z = 12.7, drive
// z ~13-19 in front of the steps, fountain at z = 80, fence z = 172. Every world shares this footprint and the cameras.
// `t` = frames (flag, fountain, clouds, flicker); default = the stage frame.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Stage } from "../../../engine/Stage";
import type { Shot } from "../../../engine/Stage";
import { useFonts } from "../../../engine/fonts";
import { useStage } from "../../../engine/context";
import { LookRig, RigProps } from "../../../engine/rig";
import { HDRI } from "../../../engine/assets";
import { dolly } from "../../../engine/camera";
import type { CamKey, V3 } from "../../../engine/camera";
import type { LookName } from "../../../engine/looks";
import type { GradeArg } from "../../../engine/post";
import type { InkOptions } from "../../../engine/ink";
import { WhiteHouseFacade, FacadeStyle } from "./wh/facade";
import { Lawn, Fountain, Fence, Hedges, Trees, defaultTreeSpots, Obelisk, TreeSpot } from "./wh/grounds";
import { WhSky, SkySpec } from "./wh/sky";
import { FlagPole } from "./wh/flag";
import { Car70s, BOOMER_CARS, FacadeNeon, SynthSun, NeonGrid, Planters, BigRingLight, NeonSign, Uplights, StringLights } from "./wh/dress";
import { Palms } from "../../gen01/locations/boomer/palms";
import type { PalmSpot } from "../../gen01/locations/boomer/palms";
import { VoxelWhiteHouse, VOXEL_RIG } from "./wh/voxel";
import { WHL } from "./wh/layout";

export { WHL } from "./wh/layout";
export { FlagPole, usFlagTex, navyFlagTex } from "./wh/flag";
export { Car70s, NeonTube, BigRingLight, NeonSign } from "./wh/dress";

export type WhWorld = "boomer" | "genx" | "millennial" | "genz" | "alpha";

// ---------------------------------------------------------------- per-world look
type WorldSpec = {
  look: LookName;                    // the shot's look (card light + base grade)
  grade?: GradeArg;                  // suggested shot grade (overrides the look's)
  rig: Partial<RigProps>;
  sky: SkySpec;
  facade: FacadeStyle;
  grass: [number, number, number]; leaf: string;   // lawn albedo multiplier, tree / hedge tint
  hdri: { path: string; intensity: number };
  wind: number;
};
export const WH_WORLDS: Record<Exclude<WhWorld, "alpha">, WorldSpec> = {
  boomer: {
    look: "golden",
    rig: { sunWorld: [0.62, 0.36, 0.7], keyColor: "#ffe4c2", keyI: 3.0, sky: "#d9c7b0", ground: "#8a7350", fillI: 0.85, bg: "#f2d6aa", fog: ["#efd3a8", 160, 1300], envI: 0.75 },
    sky: { top: "#6f9fd0", mid: "#b9cbd6", horizon: "#f6dcb0", midAt: 0.16, sunDir: [0.62, 0.36, 0.7], sunColor: "#fff0cc", sunSize: 0.35, sunGlow: 0.45 },
    facade: { wall: [1.92, 1.88, 1.82], trim: [1.95, 1.92, 1.88], door: "#3f2a1c", roof: "#6a6560", glass: "warm", sky: ["#e8d2a8", "#7d8fa0"] },
    grass: [1.75, 1.6, 1.0], leaf: "#6f8a3e", hdri: { path: "hdri/ulmer_muenster_1k.hdr", intensity: 0.55 }, wind: 0.8,
  },
  genx: {
    look: "neon",
    rig: { sunWorld: [-0.55, 0.32, 0.75], keyColor: "#ff7fd0", keyI: 1.5, sky: "#7a5cff", ground: "#2c1040", fillI: 1.05, bg: "#2a1350", fog: ["#5a2a78", 140, 1100], envI: 0.55 },
    sky: { top: "#1a1250", mid: "#6a2a8c", horizon: "#ff7a9a", midAt: 0.14 },
    facade: { wall: [1.6, 1.58, 1.66], trim: [1.65, 1.63, 1.7], door: "#2a2440", roof: "#3a3448", glass: "night", litColor: "#ffb0e8", lit: 0.35 },
    grass: [0.62, 0.78, 0.82], leaf: "#2f4a40", hdri: { path: "hdri/evening_road_01_puresky_1k.hdr", intensity: 0.5 }, wind: 1.0,
  },
  millennial: {
    look: "day",
    grade: { from: "day", to: "interior", t: 0.5 },
    rig: { sunWorld: [-0.5, 0.62, 0.6], keyColor: "#ffdcc0", keyI: 2.5, sky: "#f6e2d8", ground: "#c2ab92", fillI: 1.3, bg: "#f3dfd2", fog: ["#f2ddd0", 130, 1100], envI: 0.85 },
    sky: { top: "#a9cbe8", mid: "#f0dcd6", horizon: "#f9d4bc", midAt: 0.22, sunDir: [-0.5, 0.62, 0.6], sunColor: "#fff6ea", sunSize: 0.5, sunGlow: 0.3 },
    facade: { wall: [1.9, 1.86, 1.82], trim: [1.94, 1.9, 1.88], door: "#9fb59a", roof: "#8a817a", glass: "warm", sky: ["#e6ddd4", "#9aa8b0"] },
    grass: [1.8, 1.95, 1.3], leaf: "#86c06a", hdri: { path: "hdri/suburban_garden_1k.hdr", intensity: 0.45 }, wind: 0.6,
  },
  genz: {
    look: "neon",
    rig: { sunWorld: [0.45, 0.5, 0.75], keyColor: "#9aa6ff", keyI: 0.9, sky: "#5a46c8", ground: "#1c1030", fillI: 0.85, bg: "#140c30", fog: ["#2a1a5a", 140, 1000], envI: 0.35 },
    sky: { top: "#0c0a2e", mid: "#2a1a6a", horizon: "#b04a9a", midAt: 0.12, stars: 0.7 },
    facade: { wall: [1.5, 1.48, 1.56], trim: [1.55, 1.52, 1.6], door: "#2a2040", roof: "#2c2638", glass: "night", litColor: "#ffb2dc", lit: 1.0 },
    grass: [0.42, 0.52, 0.55], leaf: "#26402e", hdri: { path: "hdri/evening_road_01_puresky_1k.hdr", intensity: 0.3 }, wind: 0.7,
  },
};
/** ink for shots where the house is seen from afar: the default lines turn every window reveal, cornice step and wing
 *  corner into a thick black sliver that crawls when the camera moves (owner, 2026-11-29). Thinner far lines, creases
 *  only on real corners, depth lines only on real jumps; the silhouette still reads. */
export const WH_INK: InkOptions = { widthNear: 4.2, widthFar: 1.7, distFar: 70, creaseScale: 0.45, angleLo: 58, angleHi: 72, depthLo: 0.025, depthHi: 0.06 };
/** look / grade to put on the shot for each world */
export const WH_LOOK: Record<WhWorld, { look: LookName; grade?: GradeArg; bloom?: number }> = {
  boomer: { look: "golden" }, genx: { look: "neon", bloom: 0.8 }, millennial: { look: "day", grade: { from: "day", to: "interior", t: 0.5 } },
  genz: { look: "neon", bloom: 0.9 }, alpha: { look: "game" },
};

// ---------------------------------------------------------------- cameras + marks
/** Cameras (absolute frames f0..f1). Stripe = the hook: the picture sits in the CENTRE BAND (y 768-1152) of the
 *  1080x1920 frame; show it through a 384-px window (crop) and the five worlds stack into one 1080x1920 hook.
 *  Full = a 9:16 front-on frame: house + flag in the upper half, lawn, fountain and the president below. */
export const WH_CAMS = {
  /** hook strip: low lens 160 m out, the house + flag and a big president fill the centre band */
  stripe: { pos: [0, 0.3, 160] as V3, look: [0, 8.1, 0] as V3, fov: 40 },
  /** full 9:16 frame: hero angle, the portico and 3 bays each side fill the width, flag; sky above for the world title */
  full: { pos: [0, 1.2, 56] as V3, look: [0, 7.0, 0] as V3, fov: 42 },
  /** full 9:16 frame, the whole house with the fountain and the lawn */
  fullWide: { pos: [0, 1.7, 116] as V3, look: [0, 6.6, 0] as V3, fov: 46 },
  /** hook strip: slow sideways drift (parallax president vs house), `drift` m over the shot */
  stripeDrift(f0: number, f1: number, drift = 2.2): CamKey[] {
    const p = WH_CAMS.stripe.pos, l = WH_CAMS.stripe.look;
    return [{ f: f0, pos: dolly([p[0] - drift / 2, p[1], p[2]], [p[0] + drift / 2, p[1], p[2]], f0, f1, (u) => u), look: dolly([l[0] - drift / 4, l[1], l[2]], [l[0] + drift / 4, l[1], l[2]], f0, f1, (u) => u), fov: WH_CAMS.stripe.fov }];
  },
  /** full frame: slow push toward the portico (cam = "full" or "fullWide") */
  fullPush(f0: number, f1: number, push = 0.12, cam: "full" | "fullWide" = "full"): CamKey[] {
    const c = WH_CAMS[cam];
    return [{ f: f0, pos: c.pos, look: c.look, fov: c.fov, push }];
  },
};
/** where the president card stands (soles) for each camera */
export const WH_MARKS = {
  stripe: [0, 0, 142] as V3,    // 18 m from the stripe lens: the card fills ~2/3 of the strip height, feet inside
  full: [0, 0, 48.5] as V3,     // 7.5 m from the full lens: lower half, head at the portico base
  fullWide: [-2.8, 0, 107] as V3, // left of the fountain jet
};

// ---------------------------------------------------------------- world dressings
const GENX_PALMS: PalmSpot[] = (() => {
  const out: PalmSpot[] = [];
  for (const s of [-1, 1]) {
    // lining the axis toward the portico: trunks just outside the full frame, fronds overhang it; more for the stripe
    ([[6.2, 27, 1.3], [8.8, 12.5, 1.4], [13.5, 6, 1.5], [24, 4, 1.5], [27, 36, 1.4], [30, 66, 1.3], [34, 104, 1.3]] as [number, number, number][])
      .forEach(([x, z, k], i) => out.push({ pos: [s * x, 0, z], scale: k, rotY: i * 1.3 + (s > 0 ? 2 : 0), variant: (i + (s > 0 ? 1 : 0)) % 3 }));
    ([[44, 20, 1.5], [48, 60, 1.6], [52, 110, 1.6], [40, 140, 1.5]] as [number, number, number][]).forEach(([x, z, k], i) => out.push({ pos: [s * x, 0, z], scale: k, rotY: i * 0.9, variant: (i + 2) % 3 }));
    // behind the house: crowns against the striped sun
    ([[9, -33, 1.75], [15.5, -38, 1.9], [21, -30, 1.7], [4, -44, 1.95]] as [number, number, number][])
      .forEach(([x, z, k], i) => out.push({ pos: [s * x, 0, z], scale: k, rotY: i * 2.1, variant: i % 3 }));
  }
  return out;
})();
const DEFAULT_TREES = defaultTreeSpots();
/** Gen X keeps only the screen behind the house and the far tree line: palms take the sides */
const GENX_TREES = DEFAULT_TREES.filter((s) => s.pos[2] < -25);
const BoomerDress: React.FC = () => <group>{BOOMER_CARS.map((c, i) => <Car70s key={i} {...c} />)}</group>;
const GenXDress: React.FC<{ stripe: boolean }> = ({ stripe }) => (
  <group>
    {stripe ? <SynthSun elev={2.0} radius={7.2} /> : <SynthSun elev={16} radius={10.5} />}
    <FacadeNeon top="#ff4fd8" base="#3ff0ff" />
    <NeonGrid color="#ff4fd8" />
    <Palms spots={GENX_PALMS} />
  </group>
);
const GENZ_RINGS: { pos: V3; rotY: number; color: string }[] = [
  { pos: [-3.4, 0, 37], rotY: 0.2, color: "#fff0f6" }, { pos: [3.6, 0, 36], rotY: -0.2, color: "#f6e8ff" },
  { pos: [-6.6, 0, 26], rotY: 0.3, color: "#ffe6f2" }, { pos: [6.9, 0, 25], rotY: -0.3, color: "#fff0f6" },
  { pos: [-10, 0, 17.5], rotY: 0.4, color: "#f0f0ff" }, { pos: [10.4, 0, 18], rotY: -0.4, color: "#fff0f6" },
  { pos: [-16, 0, 96], rotY: 0.4, color: "#ffe6f2" }, { pos: [17, 0, 104], rotY: -0.5, color: "#f6e8ff" },
  { pos: [-7, 0, 122], rotY: 0.2, color: "#fff0f6" }, { pos: [8, 0, 128], rotY: -0.2, color: "#ffe6f2" },
];
const GenZDress: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {GENZ_RINGS.map((r, i) => <BigRingLight key={i} {...r} R={0.75} h={2.7} light={i < 4} />)}
    <NeonSign pos={[-5.2, 0, 31]} rotY={0.25} shape="heart" color="#ff4fa8" size={1.0} h={2.3} />
    <NeonSign pos={[5.4, 0, 30]} rotY={-0.25} shape="bolt" color="#4fe8ff" size={1.0} h={2.3} />
    <NeonSign pos={[-8.4, 0, 21]} rotY={0.35} shape="star" color="#c88aff" size={1.1} h={2.5} />
    <NeonSign pos={[8.8, 0, 21.5]} rotY={-0.35} shape="heart" color="#ff6ad5" size={1.0} h={2.4} />
    <NeonSign pos={[-12, 0, 84]} rotY={0.2} shape="bolt" color="#ff4fa8" size={1.3} h={2.6} />
    <NeonSign pos={[13, 0, 90]} rotY={-0.2} shape="star" color="#4fe8ff" size={1.3} h={2.6} />
    <FacadeNeon top="#c06aff" base="#ff4fa8" intensity={3.5} />
    <Uplights colors={["#ff4fa8", "#8a5aff", "#4fd8ff", "#8a5aff", "#ff4fa8"]} />
    <StringLights t={t} />
  </group>
);

// ---------------------------------------------------------------- the location
export type WhiteHouseProps = {
  world: WhWorld;
  t?: number;                       // frames (default: the stage frame)
  rig?: boolean;                    // include the world's light rig (default true)
  rigOverrides?: Partial<RigProps>;
  hdri?: boolean;                   // environment reflections (default true)
  trees?: boolean; fence?: boolean; monument?: boolean; dressing?: boolean; // default true
  treeSpots?: TreeSpot[];
  framing?: "full" | "stripe";      // camera family of the shot: "stripe" keeps the flag pole short enough for the strip and
                                    // drops the Gen X sun low; "full" raises the flag above the pediment (default "full")
};

export const WhiteHouse: React.FC<WhiteHouseProps> = ({ world, t, rig = true, rigOverrides, hdri = true, trees = true, fence = true, monument = true, dressing = true, treeSpots, framing = "full" }) => {
  const st = useStage();
  const f = t ?? st.f;
  if (world === "alpha") return <VoxelWhiteHouse t={f} rig={rig} rigOverrides={rigOverrides} hdri={hdri} flagH={framing === "stripe" ? WHL.flagH : WHL.flagHFull + 1.2} />;
  const w = WH_WORLDS[world];
  return (
    <group>
      {rig ? <LookRig look={w.look} target={[0, 5, 20]} shadowSize={36} {...w.rig} {...rigOverrides} /> : null}
      {hdri ? <HDRI path={w.hdri.path} intensity={w.hdri.intensity} /> : null}
      <WhSky spec={w.sky} />
      <Lawn grass={w.grass} stripes={world === "boomer" || world === "millennial" ? 0.55 : 0.25} drive={world === "genx" || world === "genz" ? [0.8, 0.78, 0.9] : [1.25, 1.22, 1.16]} />
      <WhiteHouseFacade style={w.facade} />
      <FlagPole pos={WHL.flag} height={framing === "stripe" ? WHL.flagH : WHL.flagHFull} size={3.3} t={f} wind={w.wind} rotY={0.25} seed={2} />
      <Hedges tint={w.leaf} />
      <Fountain t={f} chrome={world === "genx"} glowColor={world === "genz" ? "#8a5aff" : world === "genx" ? "#ff4fd8" : undefined} water={world === "genx" || world === "genz" ? "#3a3a7a" : "#6f9fb6"} />
      {fence ? <Fence lampGlow={world === "genz" || world === "genx" ? 1 : 0} lampColor={world === "genx" ? "#ff9ae8" : "#ffe2b0"} spearColor={world === "genx" ? "#e6eaf2" : undefined} /> : null}
      {trees ? <Trees spots={treeSpots ?? (world === "genx" ? GENX_TREES : DEFAULT_TREES)} leaf={w.leaf} /> : null}
      {monument ? <Obelisk color={world === "genx" ? "#c9a0d8" : world === "genz" ? "#6a5a9a" : "#ece4d6"} /> : null}
      {dressing && world === "boomer" ? <BoomerDress /> : null}
      {dressing && world === "genx" ? <GenXDress stripe={framing === "stripe"} /> : null}
      {dressing && world === "millennial" ? <Planters leaf={w.leaf} /> : null}
      {dressing && world === "genz" ? <GenZDress t={f} /> : null}
    </group>
  );
};

export { VOXEL_RIG };

/** The hook layout: up to five shots (use WH_CAMS.stripe / stripeDrift) stacked as 1080 x 384 strips, each showing the
 *  CENTRE BAND (y 768-1152) of its own 1080 x 1920 canvas. One WebGL canvas per strip (5 full renders per frame). */
export const WhStripeStack: React.FC<{ shots: Shot[]; alpha?: number[] }> = ({ shots, alpha }) => {
  const ok = useFonts();
  if (!ok) return null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shots.map((s, i) => (
        <div key={s.id} style={{ position: "absolute", left: 0, top: i * 384, width: 1080, height: 384, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -768, width: 1080, height: 1920 }}><Stage shot={s} alpha={alpha?.[i] ?? 1} /></div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
