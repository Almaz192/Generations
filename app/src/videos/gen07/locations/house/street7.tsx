// Video 07 (agent B): a COPY of video 03's Street (gen03/locations/Street.tsx, unchanged there) re-dressed for "the school morning":
// a bright morning time-of-day, a re-painted hero house (heroPal) + shifted neighbour palettes, own cars (cars prop),
// no far cluster. Original header follows.
// Video 03 main location: ONE American suburban street in five eras (1962, 1984, 2002, 2017, 2026).
//   <Street era="e84" lamp={(f) => lampAt("e84", f, B.on)} />          the whole street dressed in one era
//   <Street era="e26" houseEras={HOOK_ERAS} />                         MIXED (hook): each story lot in its own era
// The hero house (x = 0) is the video-01 house generalised (porch, porch light, upstairs bedroom window with a lit
// room behind it, attached garage with a low-pitch roof). Four story neighbours to its left (x = -88 .. -22), two to
// its right, seven across the street, simple far blocks around (three parallel streets for the 1962 aerial).
// Era dressing (ERA_NOTES): cars at the curb (code-built, no logos), picket fences + milk box (1962), BMX + hoop
// (1984), satellite dish (2002), boxes on the porch (2017), solar panels + doorbell camera + EV with a charger cable +
// a cobwebbed kid's bike (2026), utility poles with wires (1962-2002), TV antennas (1962-1984), trees that grow.
// THE STREETLIGHT stands at the hero curb (STREET.lamp.base): fixture per era (street/lamp.tsx), `lamp` = warm-up.
// Light: one sun from the west, low (SUN_DIR); "dusk" = sun just under the horizon, lamps / porches / windows on.
// Marks and camera suggestions: street/marks.ts (STREET), street/cams.ts (STREET_CAMS).
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import type { LookName } from "../../../../engine/looks";
import type { Era } from "../../../gen03/timeline";
import { Build, StreetSky, TX, V3, hash } from "../../../gen03/locations/street/kit";
import { LOTS, Lot, ROAD, lotFrame, lotEra, palFor, TREE_SCALE, HAS_POLES, HERO_LOT, STORY_LOTS, lotToWorld, CLIMB_AT, ERA_PALS, HERO_PAL, HERO_SPEC } from "../../../gen03/locations/street/layout";
import type { Pal } from "../../../gen03/locations/street/layout";
import { House, useHouseMats, PORCH_Z, garageInfo, houseGeo } from "../../../gen03/locations/street/house";
import { litPattern, kidSeatInfo } from "../../../gen03/locations/street/rooms";
import { Antenna, Bike, cobwebPlanes, Dish, DoorbellCam, fenceGeo, Hoop, Mailbox, MilkBox, SolarArray, TrashCan, Trees, TreeSpot, UtilityPoles, PoleSpot, ClimbTree, Shrubs, ShrubSpot, PM } from "../../../gen03/locations/street/props";
import { Car, CAR_COLORS, ChargerCable } from "../../../gen03/locations/street/cars";
import { StreetLamp, lampTypeOf, LampType } from "../../../gen03/locations/street/lamp";
import { FAR, FarHouses, farHouses, farGroundGeo, farDrivesGeo, FarTrees, FarFences, FAR_BOY_LOTS_X, streetZ } from "../../../gen03/locations/street/far";

export * from "../../../gen03/locations/street/marks";
export * from "../../../gen03/locations/street/cams";
export { lampAt, lampTop, lampTypeOf, LAMP_HEAD } from "../../../gen03/locations/street/lamp";
export { HOOK_ERAS, LOTS, ROAD, HERO_LOT } from "../../../gen03/locations/street/layout";

// ---------------------------------------------------------------- time of day
export type StreetTime = "sunset" | "golden" | "dusk" | "night" | "morning";
export const DEFAULT_TIME: Record<Era, StreetTime> = { e62: "sunset", e84: "dusk", e02: "dusk", e17: "dusk", e26: "sunset" };
/** the look to put on a shot (card light + rig preset) for a time of day */
export const TIME_LOOK: Record<StreetTime, LookName> = { sunset: "sunset", golden: "golden", dusk: "night", night: "night", morning: "day" };
const n3 = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
/** the sun: west (-x), low, from the street side (+z): long shadows across the lawns toward the houses' right */
export const SUN_DIR: V3 = n3([-0.78, 0.2, 0.6]);
type TimeSet = { rig: RigProps; sky: { top: string; horizon: string; low: string; glow: string; glowK: number; disc: number; clouds: number; cloud: string; cloudLit: string; sun: V3 }; hdri: number; windows: number; porch: number; lamps: number; dusk: number; leaf: string; grass: string };
export const STREET_TIMES: Record<StreetTime, TimeSet> = {
  sunset: {
    rig: { look: "sunset", keyColor: "#ffa86a", keyI: 3.6, sky: "#b6b0cc", ground: "#8a7254", fillI: 0.85, fog: ["#e6a486", 70, 520], bg: "#f0a070", sunWorld: SUN_DIR },
    sky: { top: "#5d7cb6", horizon: "#f7b27c", low: "#c48a74", glow: "#ffb070", glowK: 1.1, disc: 1.6, clouds: 0.65, cloud: "#9a8aa6", cloudLit: "#ffb88a", sun: SUN_DIR },
    hdri: 0.32, windows: 0.22, porch: 0, lamps: 0, dusk: 0.15, leaf: "#6e9448", grass: "#e4f0a4",
  },
  golden: {
    rig: { look: "golden", keyColor: "#ffbe80", keyI: 3.3, sky: "#b4bcd8", ground: "#7a604c", fillI: 0.85, fog: ["#ecc09a", 80, 560], bg: "#f6c08a", sunWorld: n3([-0.75, 0.26, 0.6]) },
    sky: { top: "#6a8cc4", horizon: "#f8cc96", low: "#d0a080", glow: "#ffc888", glowK: 0.9, disc: 1.4, clouds: 0.5, cloud: "#b0a4b4", cloudLit: "#ffd0a0", sun: n3([-0.75, 0.26, 0.6]) },
    hdri: 0.4, windows: 0.12, porch: 0, lamps: 0, dusk: 0, leaf: "#6e944a", grass: "#e4f0a4",
  },
  dusk: {
    rig: { look: "night", keyColor: "#9aaee6", keyI: 0.8, sky: "#7282c0", ground: "#3a3440", fillI: 1.05, fog: ["#6a5a7c", 60, 520], bg: "#26345e", sunWorld: n3([-0.7, 0.45, 0.5]) },
    sky: { top: "#1c2a55", horizon: "#e89a72", low: "#4a4058", glow: "#ff9868", glowK: 0.9, disc: 0, clouds: 0.55, cloud: "#3c3c5e", cloudLit: "#e8807a", sun: n3([-0.82, -0.03, 0.57]) },
    hdri: 0.14, windows: 0.78, porch: 1, lamps: 1, dusk: 1, leaf: "#56783e", grass: "#b4c290",
  },
  morning: {
    rig: { look: "day", keyColor: "#fff2dc", keyI: 3.0, sky: "#bcd2ee", ground: "#8a8a6a", fillI: 1.05, fog: ["#d6e4f2", 90, 620], bg: "#bcd6f0", sunWorld: n3([-0.55, 0.55, 0.62]) },
    sky: { top: "#5f98dc", horizon: "#e6eef2", low: "#cfd9dc", glow: "#fff0d0", glowK: 0.5, disc: 0.8, clouds: 0.5, cloud: "#dfe6ee", cloudLit: "#ffffff", sun: n3([-0.55, 0.55, 0.62]) },
    hdri: 0.5, windows: 0.3, porch: 0, lamps: 0, dusk: 0, leaf: "#6f9a46", grass: "#cfe28c",
  },
  night: {
    rig: { look: "night", keyColor: "#7f94d0", keyI: 0.35, sky: "#3a4678", ground: "#1a1820", fillI: 0.55, fog: ["#202a4a", 30, 260], bg: "#141c38", sunWorld: n3([-0.3, 0.8, 0.4]) },
    sky: { top: "#0e1630", horizon: "#3a4470", low: "#1e2236", glow: "#5a6aa0", glowK: 0.3, disc: 0, clouds: 0.3, cloud: "#262a44", cloudLit: "#4a4a6a", sun: n3([-0.82, -0.1, 0.57]) },
    hdri: 0.05, windows: 0.8, porch: 1, lamps: 1, dusk: 1, leaf: "#3e5a34", grass: "#7a8468",
  },
};

// ---------------------------------------------------------------- props
export type StreetProps = {
  era: Era;                                  // the street's era (all lots, unless houseEras)
  houseEras?: Era[];                         // MIXED: eras of the 5 story lots x = -88 .. 0 (HOOK_ERAS = 1962 .. 2026)
  time?: StreetTime;                         // default by era (DEFAULT_TIME); mixed: "sunset"
  lamp?: number | ((f: number) => number);   // THE streetlight warm-up 0..1 (lampAt); default: on at dusk, off at sunset
  lamps?: number | ((f: number) => number);  // the other streetlights (default: same as `lamp`)
  porch?: number;                            // porch lights 0..1 (default by time)
  windows?: number;                          // share of lit front windows 0..1 (default by time)
  heroWindows?: Partial<Record<number, number>>; // hero windows lit per index (0,1 ground · 2 = the boy's room · 3 · 4 attic)
  rig?: boolean;                             // include the light rig (default true)
  rigOverrides?: RigProps;                   // e.g. { shadowSize: 40, target: [...] } for wide shots
  hdri?: boolean;
  far?: boolean;                             // far blocks (default true)
  aerial?: boolean;                          // the detailed cluster on street #3 around the far boy (shot 4)
  cars?: boolean;                            // default true
  hideLots?: string[];                       // lot ids to leave out
  hideCars?: string[];                       // car ids to leave out (see carList)
  heroPal?: Partial<Pal>;                    // v07: re-paint the hero house (siding / trim / door / shutters / roof)
  palShift?: number;                         // v07: neighbours take the next palette slot(s)
  carsOnly?: string[];                       // v07: keep only these car ids (default: all that are not hidden)
};

const val = (v: number | ((f: number) => number) | undefined, f: number, d: number) => (v === undefined ? d : typeof v === "function" ? v(f) : v);

// ---------------------------------------------------------------- ground
const GrassMat = (tint: string) => TX("grass004", "rough", { repeat: [1, 1], color: tint });
const Ground: React.FC<{ grass: string; aerial: boolean }> = ({ grass, aerial }) => {
  const gm = usePBR(GrassMat(grass));
  const asphalt = usePBR(TX("asphalt_04", "arm", { color: "#6c6c6e" }));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  useMemo(() => conc?.color.setRGB(1.55, 1.52, 1.46), [conc]);
  const geo = useMemo(() => {
    const b = new Build();
    // lawn blocks between the streets (the road surfaces sit lower, the lawns must not cover them)
    const zs = FAR.streets.map(streetZ).sort((a, c) => a - c), E = aerial ? 1400 : 420;
    const zb: [number, number][] = [[-E, zs[0] - ROAD.width / 2]];
    for (let i = 0; i < zs.length - 1; i++) zb.push([zs[i] + ROAD.width / 2, zs[i + 1] - ROAD.width / 2]);
    zb.push([zs[zs.length - 1] + ROAD.width / 2, E]);
    const xb: [number, number][] = [[-E, -176 - ROAD.width / 2], [-176 + ROAD.width / 2, 132 - ROAD.width / 2], [132 + ROAD.width / 2, E]];
    for (const [z0, z1] of zb) for (const [x0, x1] of xb) b.box("grass", x1 - x0, 0.02, z1 - z0, [(x0 + x1) / 2, -0.01, (z0 + z1) / 2], [0, 0, 0], 1.6);
    // our street (near part): road, curbs, sidewalks (1.5 m slabs), driveways, walks
    const X0 = -110, X1 = 70;
    b.box("asphalt", X1 - X0, 0.02, ROAD.width, [(X0 + X1) / 2, -0.11, ROAD.centre], [0, 0, 0], 4);
    for (const [zc, s] of [[ROAD.curbN, 1], [ROAD.curbS, -1]] as [number, number][]) b.box("conc", X1 - X0, 0.18, 0.16, [(X0 + X1) / 2, -0.04, zc - s * 0.08 + s * 0.0], [0, 0, 0], 2.5);
    for (const z of [(ROAD.walk0 + ROAD.walk1) / 2, (ROAD.walkS0 + ROAD.walkS1) / 2]) for (let x = X0; x < X1; x += 1.5) b.box("conc", 1.486, 0.05, 1.5, [x + 0.75, 0.015, z], [0, 0, 0], 2.5);
    for (const l of LOTS) {
      const fr = lotFrame(l), dir = fr.dir, sb = l.setback;
      const g = l.spec.garage ? garageInfo(l.spec) : null;
      const zStart = g ? -l.spec.garage!.setback + 0.05 : -1.5;
      const zWalk = (ROAD.walk0 + sb), zCurb = ROAD.curbN + sb;
      const toW = (x: number, z: number): V3 => [fr.pos[0] + dir * x, 0, fr.pos[2] + dir * z];
      // driveway (to the sidewalk), apron through the planting strip
      const [dx0, dx1] = l.drive, dcx = (dx0 + dx1) / 2;
      const a = toW(dcx, (zStart + zWalk) / 2);
      b.box("conc", dx1 - dx0, 0.04, zWalk - zStart, [a[0], 0.012, a[2]], [0, 0, 0], 2.5);
      const ap = toW(dcx, ROAD.walk1 + sb + (ROAD.curbN - ROAD.walk1) / 2);
      b.box("conc", dx1 - dx0 + 0.6, 0.045, ROAD.curbN - ROAD.walk1, [ap[0], 0.012, ap[2]], [0, 0, 0], 2.5);
      // front walk from the steps to the sidewalk
      const stepsEnd = l.spec.porch === "full" ? PORCH_Z + 0.6 : l.spec.porch === "portico" ? 1.7 + 0.9 : 1.3 + 0.4;
      const wz0 = stepsEnd, wz1 = zWalk, n = Math.max(2, Math.round((wz1 - wz0) / 1.2)), sl = (wz1 - wz0) / n;
      for (let i = 0; i < n; i++) { const p = toW(l.spec.door, wz0 + sl * (i + 0.5)); b.box("conc", 1.2, 0.04, sl - 0.014, [p[0], 0.01, p[2]], [0, 0, 0], 2.5); }
      void zCurb;
    }
    return b.done();
  }, [aerial]);
  if (!gm || !asphalt || !conc) return null;
  const m: Record<string, THREE.Material> = { grass: gm, asphalt, conc };
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} receiveShadow castShadow={k === "conc"} />)}</group>;
};
const FarGround: React.FC<{ houses: ReturnType<typeof farHouses> }> = ({ houses }) => {
  const asphalt = usePBR(TX("asphalt_04", "arm", { color: "#6c6c6e" }));
  const conc = usePBR(TX("brushed_concrete", "arm", { normalScale: 0.6 }));
  useMemo(() => conc?.color.setRGB(1.5, 1.47, 1.42), [conc]);
  const geo = useMemo(() => ({ ...farGroundGeo(), drives: farDrivesGeo(houses) }), [houses]);
  if (!asphalt || !conc) return null;
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={k === "asphalt" ? asphalt : conc} receiveShadow />)}</group>;
};

// ---------------------------------------------------------------- one lot: house + era props
type LotCfg = { lot: Lot; era: Era; time: StreetTime; porch: number; windows: number; heroWindows?: Partial<Record<number, number>>; f: number; heroPal?: Partial<Pal>; palShift?: number };
const LotView: React.FC<LotCfg> = ({ lot, era, time, porch, windows, heroWindows, heroPal, palShift = 0 }) => {
  const pal: Pal = lot.id === "hero" ? { ...HERO_PAL[era], ...heroPal } : ERA_PALS[era][(lot.pal + palShift) % ERA_PALS[era].length];
  const mats = useHouseMats(pal, era);
  const fr = lotFrame(lot), spec = lot.spec, isHero = lot.id === "hero";
  const seed = Math.round(lot.x * 3 + (lot.side === "S" ? 500 : 0));
  const TS = STREET_TIMES[time];
  const force: Partial<Record<number, number>> = isHero ? { ...(era === "e26" ? { 0: 0, 1: 0, 2: 1, 3: 0, 4: 0 } : {}), ...(heroWindows ?? {}) } : {};
  const lit = litPattern(spec, seed + ["e62", "e84", "e02", "e17", "e26"].indexOf(era) * 17, windows, force);
  const porchOn = porch > 0 && (isHero || hash(seed, 21) < 0.7) ? porch : 0;
  const rooms = { lit, dim: time === "dusk" || time === "night" ? 0.08 : 0.3, seed, kidSeat: isHero };
  const gi = garageInfo(spec);
  const W2 = spec.w / 2, F = spec.floor, RIDGE = spec.eave + spec.rise;
  const props: React.ReactNode[] = [];
  const P = (k: string, n: React.ReactNode) => props.push(<React.Fragment key={k}>{n}</React.Fragment>);
  const sb = lot.setback;
  // shrubs along the foundation
  const shrubs: ShrubSpot[] = [];
  const zS = spec.porch === "full" ? PORCH_Z + 0.42 : 0.55;
  for (const x of [-W2 + 0.6, -W2 + 1.6, W2 - 1.6, W2 - 0.6]) if (Math.abs(x - spec.door) > 1.4) shrubs.push({ pos: [x, 0.28, zS + hash(x, seed) * 0.2], s: [0.48, 0.42, 0.44] });
  // mailbox at the curb end of the drive, on the planting strip
  P("mb", <Mailbox pos={[lot.drive[0] - 0.7, 0, ROAD.walk1 + sb + 0.55]} rotY={0} color={era === "e26" ? "#1d1e20" : era === "e62" ? "#3a4a5a" : "#2a2c30"} />);
  // roof antenna (1962, 1984)
  if (era === "e62" || era === "e84") P("ant", <Antenna pos={spec.form === "gable" ? [0, RIDGE + 0.05, -spec.d + 1.6] : [W2 * 0.45, RIDGE + 0.05, -spec.d / 2]} rotY={hash(seed, 4) * 3} />);
  // picket fence (1962)
  if (era === "e62" && (isHero || hash(seed, 8) < 0.55)) {
    const zf = 7.15 + sb;
    const g = fenceGeo(-11 - lot.ox, 11 - lot.ox, zf, [[spec.door - 0.62, spec.door + 0.62], [lot.drive[0] - 0.2, lot.drive[1] + 0.2]]);
    P("fence", <mesh geometry={g} material={PM.white} castShadow receiveShadow />);
  }
  // milk box by the door (1962)
  if (era === "e62") P("milk", <MilkBox pos={[spec.door - 0.85, F, 0.32]} rotY={0.15} />);
  // BMX bikes + hoop (1984)
  if (era === "e84") {
    if (isHero || hash(seed, 9) < 0.5) P("bmx", <Bike pos={[isHero ? -2.4 : -1.8, 0, isHero ? 5.2 : 4.6]} rotY={0.6 + hash(seed, 2)} color={["#d42a2a", "#2a5ad4", "#e8c020", "#1aa070"][Math.floor(hash(seed, 3) * 4)]} lying />);
    if (isHero) P("bmx2", <Bike pos={[gi ? gi.xc - 2.9 : 5, 0, (gi?.zf ?? 0) + 1.2]} rotY={Math.PI / 2 + 0.2} color="#2a5ad4" lean={0.0} />);
    if (isHero) P("hoop", <Hoop pos={[lot.drive[1] + 0.45, 0, 6.6 + sb]} rotY={-Math.PI / 2 - 0.25} />);
  }
  // satellite dish (2002)
  if (era === "e02" && (isHero || hash(seed, 10) < 0.6)) {
    if (spec.porch === "full") P("dish", <Dish pos={[W2 - 0.7, F + 2.96, 1.3]} rot={[0.12, -0.5, 0]} />);
    else P("dish", <Dish pos={[W2 - 1.0, spec.eave + spec.rise * 0.25 + 0.1, -spec.d * 0.125]} rot={[Math.atan2(spec.rise, spec.d / 2), -0.4, 0]} />);
  }
  // porch boxes (2017)
  if (era === "e17" && isHero) for (const [i, b] of [[0.5, 0.42, 0.36, -0.95, 0.4], [0.36, 0.28, 0.3, -1.0, 0.4], [0.62, 0.3, 0.44, -1.55, 0.45]].entries()) {
    const [w, h, d, x, z] = b;
    P(`box${i}`, <mesh position={[x, F + (i === 1 ? 0.42 : 0) + h / 2, z]} rotation-y={i * 0.3} castShadow receiveShadow material={CARDBOARD}><boxGeometry args={[w, h, d]} /></mesh>);
  }
  // trash cans / bins by the garage or at the curb
  if (gi) P("bins", <><TrashCan pos={[gi.x1 + 0.5 * (spec.garage!.side), 0, gi.zf - 0.6]} era={era} /><TrashCan pos={[gi.x1 + 0.5 * spec.garage!.side, 0, gi.zf - 1.4]} era={era} color="grey" /></>);
  // 2026: doorbell camera, solar panels, the cobwebbed kid's bike by the garage
  if (era === "e26") {
    P("bell", <DoorbellCam pos={[spec.door - 0.62, F + 1.25, 0.05]} />);
    if (spec.form === "gable" && (isHero || hash(seed, 12) < 0.5)) {
      const a = Math.atan2(spec.rise, W2), t = 0.5, x = t * W2 * 1.0, y = RIDGE - t * spec.rise + 0.09;
      P("solar", <SolarArray pos={[x, y, -spec.d * 0.42]} rot={[0, 0, -a]} cols={3} rows={4} />);
    } else if (spec.form === "side" && hash(seed, 12) < 0.6) {
      const a = Math.atan2(spec.rise, spec.d / 2);
      P("solar", <SolarArray pos={[0, spec.eave + spec.rise * 0.5 + 0.09, -spec.d * 0.25]} rot={[a, 0, 0]} cols={Math.floor(spec.w / 1.15) - 2} rows={2} />);
    }
    if (isHero && gi) {
      const ga = gi.slope;
      P("gsolar", <SolarArray pos={[gi.xc + 0.1, gi.edgeY + 0.75 * Math.sin(ga) + 0.06, gi.edgeZ - 0.75 * Math.cos(ga) - 0.35]} rot={[ga, 0, 0]} cols={5} rows={1} />);
      P("kidbike", <><Bike pos={[gi.x1 - 0.55, 0, gi.zf + 0.34]} rotY={0} color="#3aa0d8" kind="kid" lean={-0.16} />{cobwebPlanes([gi.x1 - 0.55, 0, gi.zf + 0.34], 0.34)}</>);
    }
  }
  // the climbable tree (lot n3)
  if (lot.climbTree) P("climb", <ClimbTree pos={[CLIMB_AT[0], 0, CLIMB_AT[1]]} rotY={0.25} scale={Math.max(0.75, TREE_SCALE[era])} leaf={TS.leaf} />);
  if (!mats) return null;
  return (
    <group position={fr.pos} rotation-y={fr.rotY}>
      <House lot={lot} era={era} pal={pal} mats={mats} porch={porchOn} rooms={rooms} />
      <Shrubs spots={shrubs} leaf={TS.leaf} />
      {props}
      {isHero && porchOn > 0 ? <pointLight position={[0.82, F + 1.7, 0.45]} color="#ffc98a" intensity={9 * porchOn} decay={2} distance={0} /> : null}
      {isHero && porchOn > 0 && gi ? <pointLight position={[gi.xc, 2.1, gi.zf + 0.6]} color="#ffc98a" intensity={7 * porchOn} decay={2} distance={0} /> : null}
    </group>
  );
};
const CARDBOARD = new THREE.MeshStandardMaterial({ color: "#b48a5a", roughness: 0.9 });

// ---------------------------------------------------------------- cars, lamps, poles, trees
export type CarSpot = { id: string; era: Era; pos: V3; rotY: number; color: string; roof?: string };
/** where the cars are (world): the hero curb car per era, a few neighbours; MIXED: one per story lot at its curb */
export function carList(era: Era, houseEras?: Era[]): CarSpot[] {
  const out: CarSpot[] = [];
  const curbN = (x: number): V3 => [x, 0, ROAD.curbN + 1.05], curbS = (x: number): V3 => [x, 0, ROAD.curbS - 1.05];
  const drive = (id: string, z = 3.6, flip = false): { pos: V3; rotY: number } => {
    const l = LOTS.find((q) => q.id === id)!, fr = lotFrame(l), dcx = (l.drive[0] + l.drive[1]) / 2;
    return { pos: lotToWorld(l, [dcx, 0, z]), rotY: fr.rotY + (flip ? -Math.PI / 2 : Math.PI / 2) };
  };
  if (houseEras && houseEras.length) {
    STORY_LOTS.forEach((id, i) => {
      const e = houseEras[Math.min(i, houseEras.length - 1)], l = LOTS.find((q) => q.id === id)!;
      if (e === "e26" && id === "hero") { const d = drive("hero", 2.6, true); out.push({ id: `mix-${id}`, era: e, ...d, color: CAR_COLORS.e26[0] }); }
      else out.push({ id: `mix-${id}`, era: e, pos: curbN(l.x + 1.2), rotY: Math.PI, color: CAR_COLORS[e][i % 5], roof: e === "e62" ? "#efe9dc" : undefined });
    });
    return out;
  }
  const C = CAR_COLORS[era];
  if (era === "e26") { const d = drive("hero", 2.6, true); out.push({ id: "hero", era, ...d, color: C[0] }); }
  else out.push({ id: "hero", era, pos: curbN(1.0), rotY: Math.PI, color: C[0], roof: era === "e62" ? "#efe9dc" : undefined });
  out.push({ id: "n1", era, pos: curbN(-64.5), rotY: Math.PI, color: C[1], roof: era === "e62" ? "#f2ead8" : undefined });
  out.push({ id: "n3", era, ...drive("n3", 4.2), color: C[2] });
  out.push({ id: "n5", era, ...drive("n5", 3.2), color: C[3] });
  out.push({ id: "s2", era, pos: curbS(-26), rotY: 0, color: C[4] });
  out.push({ id: "s4", era, ...drive("s4", 4.0), color: C[1] });
  out.push({ id: "s1", era, pos: curbS(-49), rotY: 0, color: C[3] });
  return out;
}

export type LampSpot = { id: string; type: LampType; base: V3; dir: 1 | -1; hero: boolean };
/** the streetlights (world): THE lamp at the hero curb + every 44 m alternating sides; MIXED: one per story lot */
export function lampList(era: Era, houseEras?: Era[]): LampSpot[] {
  const N = (x: number): V3 => [x, 0, ROAD.strip], S = (x: number): V3 => [x, 0, ROAD.curbS + 0.6];
  if (houseEras && houseEras.length) {
    return STORY_LOTS.map((id, i): LampSpot => { const l = LOTS.find((q) => q.id === id)!; return { id: `lamp-${id}`, type: lampTypeOf(houseEras[Math.min(i, houseEras.length - 1)]), base: N(l.x - 3.6), dir: 1, hero: id === "hero" }; })
      .concat([{ id: "lamp-s1", type: lampTypeOf(houseEras[houseEras.length - 1]), base: S(18.4), dir: -1, hero: false }]);
  }
  const t = lampTypeOf(era), other: LampType = era === "e17" ? "led" : t;
  return [
    { id: "hero", type: t, base: N(-3.6), dir: 1, hero: true },
    { id: "n-47", type: other, base: N(-47.6), dir: 1, hero: false },
    { id: "n-91", type: t, base: N(-91.6), dir: 1, hero: false },
    { id: "n40", type: t, base: N(40.4), dir: 1, hero: false },
    { id: "s18", type: other, base: S(18.4), dir: -1, hero: false },
    { id: "s-25", type: t, base: S(-25.6), dir: -1, hero: false },
    { id: "s-69", type: t, base: S(-69.6), dir: -1, hero: false },
  ];
}
const POLES_X = [-101, -60, -14.5, 25];
const streetTreeSpots = (eraAt: (x: number) => Era, avoid: number[]): TreeSpot[] => {
  const out: TreeSpot[] = [];
  for (const [z, side] of [[ROAD.strip, "N"], [ROAD.curbS + 0.6, "S"]] as [number, "N" | "S"][]) {
    for (let x = -104; x < 66; x += 11) {
      const xx = x + (side === "S" ? 5.5 : 0);
      if (avoid.some((a) => Math.abs(a - xx) < 3.2)) continue;
      if (side === "N" && xx > 30 && xx < 42) continue;   // keeps the porch lineup view (STREET_CAMS.s2Lineup) open
      if (side === "S" && xx > -27 && xx < -4) continue;  // their long sunset shadows would cover the hero facade
      const drives = LOTS.filter((l) => l.side === side).map((l) => { const fr = lotFrame(l); const a = fr.pos[0] + fr.dir * l.drive[0], b = fr.pos[0] + fr.dir * l.drive[1]; return [Math.min(a, b), Math.max(a, b)]; });
      if (drives.some(([a, b]) => xx > a - 2.6 && xx < b + 2.6)) continue;
      out.push({ pos: [xx, 0, z], scale: TREE_SCALE[eraAt(xx)] * (0.9 + 0.25 * hash(xx, 3)) });
    }
  }
  for (const l of LOTS) if (l.yardTree) { const p = lotToWorld(l, [l.yardTree[0], 0, l.yardTree[1] + l.setback]); out.push({ pos: p, scale: TREE_SCALE[eraAt(p[0])] * 1.05 }); }
  // back-yard trees (seen over the roofs)
  for (const l of LOTS) { const p = lotToWorld(l, [hash(l.x, 5) * 8 - 4, 0, -14 - hash(l.x, 6) * 3]); out.push({ pos: p, scale: 1.25 * Math.max(0.7, TREE_SCALE[eraAt(p[0])]) }); }
  return out;
};

// v07: the boy's double window gets plain one-light sashes (the face between the curtains must not sit behind muntins)
export const HERO7 = { ...HERO_SPEC, upper: [{ ...HERO_SPEC.upper[0], panes: [1, 1] as [number, number] }, ...HERO_SPEC.upper.slice(1)] };
// ---------------------------------------------------------------- the location
export const Street7: React.FC<StreetProps> = (p) => {
  const st = useStage();
  const f = st.f;
  const mixed = !!p.houseEras && p.houseEras.length > 0;
  const time: StreetTime = p.time ?? (mixed ? "sunset" : DEFAULT_TIME[p.era]);
  const TS = STREET_TIMES[time];
  const lampOn = val(p.lamp, f, TS.lamps), othersOn = val(p.lamps, f, p.lamp === undefined ? TS.lamps : lampOn);
  const porch = p.porch ?? TS.porch, windows = p.windows ?? TS.windows;
  const eraAt = (x: number) => { const l = LOTS.filter((q) => q.side === "N").reduce((a, q) => (Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a)); return lotEra(l, p.era, p.houseEras); };
  const lots = LOTS.filter((l) => !(p.hideLots ?? []).includes(l.id)).map((l) => (l.id === "hero" ? { ...l, spec: HERO7 } : l));
  const cars = p.cars === false ? [] : carList(p.era, p.houseEras).filter((c) => !(p.hideCars ?? []).includes(c.id) && (!p.carsOnly || p.carsOnly.includes(c.id)));
  const lamps = lampList(p.era, p.houseEras);
  const poles: PoleSpot[] = POLES_X.filter((x) => HAS_POLES[eraAt(x)]).map((x, i) => ({ x, z: ROAD.strip + 0.15, transformer: i % 2 === 1 }));
  const drops = useMemo(() => {
    const out: { from: number; to: V3 }[] = [];
    for (const l of LOTS.filter((q) => q.side === "N")) {
      const near = poles.reduce<PoleSpot | null>((a, q) => (!a || Math.abs(q.x - l.x) < Math.abs(a.x - l.x) ? q : a), null);
      if (!near || Math.abs(near.x - l.x) > 26) continue;
      out.push({ from: near.x, to: lotToWorld(l, [l.spec.w / 2 - 0.4, l.spec.eave - 0.3, -0.6]) });
    }
    return out;
  }, [JSON.stringify(poles)]); // eslint-disable-line react-hooks/exhaustive-deps
  const treeSpots = useMemo(() => streetTreeSpots(eraAt, [...POLES_X, ...lamps.map((l) => l.base[0])]), [p.era, JSON.stringify(p.houseEras)]); // eslint-disable-line react-hooks/exhaustive-deps
  const farEra = mixed ? "e62" : p.era;
  const far = useMemo(() => (p.far === false ? [] : farHouses(farEra)), [farEra, p.far]);
  const hero = HERO_LOT;
  void hero; void houseGeo; void kidSeatInfo; void palFor; void CAR_COLORS; void FAR_BOY_LOTS_X;
  return (
    <group>
      {p.rig !== false ? <LookRig shadowSize={30} {...TS.rig} {...p.rigOverrides} /> : null}
      {p.hdri !== false ? <HDRI path="hdri/evening_road_01_puresky_1k.hdr" intensity={TS.hdri} rotation={95} /> : null}
      <StreetSky {...TS.sky} />
      <Ground grass={TS.grass} aerial={!!p.aerial} />
      {far.length ? <><FarHouses houses={far} lit={TS.windows > 0.5 ? 1 : 0} /><FarGround houses={far} /><FarFences houses={far} /><FarTrees houses={far} scale={Math.max(0.78, TREE_SCALE[farEra])} leaf={TS.leaf} /></> : null}
      {lots.map((l) => <LotView key={l.id} lot={l} era={lotEra(l, p.era, p.houseEras)} time={time} porch={porch} windows={windows} heroWindows={l.id === "hero" ? p.heroWindows : undefined} f={f} heroPal={p.heroPal} palShift={p.palShift} />)}
      
      {cars.map((c) => <Car key={c.id} era={c.era} pos={c.pos} rotY={c.rotY} color={c.color} roof={c.roof} />)}
      {cars.filter((c) => c.era === "e26" && (c.id === "hero" || c.id === "mix-hero")).map((c) => <ChargerCable key={`cc-${c.id}`} wall={[4.62, 1.15, -1.2 + 0.07]} port={[c.pos[0] - 0.955, 0.82, c.pos[2] - 1.95]} />)}
      {lamps.map((l) => <StreetLamp key={l.id} type={l.type} base={l.base} dir={l.dir} on={l.hero ? lampOn : othersOn} dusk={TS.dusk} light={l.hero || (Math.abs(l.base[0]) < 60 && othersOn > 0)} shadows={l.hero} intensity={0.3 + 0.7 * TS.dusk} />)}
      {poles.length ? <UtilityPoles poles={poles} drops={drops} /> : null}
      <Trees spots={treeSpots} leaf={TS.leaf} />
    </group>
  );
};

