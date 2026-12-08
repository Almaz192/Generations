// Act 0, the hook (0 .. "Boomers'"), voice: "Every generation gets to run America for ONE day! And one of them...
// DESTROYS it before midnight!" Shots through the same <Shots> table as the rest of the video (cuts on words):
//   h-lawn    [0, "to")          golden morning (boomer world): the camera rushes from the fountain toward the portico,
//                                the five leads sprint across the lawn for the door, staggered (Alpha first, Boomer last)
//   h-oval    ["to", "for")      the Oval Office: a generic outgoing president (grey-haired extra in a dark suit) behind the
//                                desk; the Boomer bursts in and body-checks him out of frame on "America" (whip + kick),
//                                takes the spot, proud; the other four pile in around the desk
//   h-chair   ["for", "And")     musical chairs at the desk: Boomer -> X -> Millennial -> Z -> Alpha pop into the
//                                president's chair, each with its world's light flash; the wall clock spins a whole day;
//                                kick on "ONE"
//   h-lineup  ["And", "DESTROYS") a police lineup against a brush height chart, harsh top light, slow ominous push
//   h-night   ["DESTROYS", "before") smash cut: the White House at night, the windows blow out one by one with sparks
//   h-map     ["before", end-10) the US map from space goes dark coast to coast (alpha's USMapBlackout, sped up); the
//                                clock (HookTitle) lands on 12:00 on "midnight"
//   h-black   [end-10, "Boomers'") black; the world switch into the Boomers sits at "Boomers'" (mirrors the ending)
// The big typed title on top lives in acts/hookTitle.tsx.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Card } from "../../../engine/cast";
import type { GenId } from "../../../engine/cast";
import { dolly, ease, tween } from "../../../engine/camera";
import type { CamKey, Kick, V3 } from "../../../engine/camera";
import type { Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { WhiteHouse, WH_LOOK } from "../locations/WhiteHouse";
import { OvalOffice, OVAL, Boombox } from "../locations/OvalOffice";
import { DeskChair, ovalAt } from "../locations/wh/oval";
import { USMapBlackout, MapRig, MAP } from "../locations/alpha";
import { B } from "../timeline";
import { RunCard, runCycle, DustPuffs, OutgoingPresident, WallClock, LineupRoom, LINEUP, WindowBlowout, blowoutSchedule } from "./hookSets";

export const HOOK_END = B.boomer;
/** hook cut frames (absolute) */
export const HK = {
  oval: B.hTo, chair: B.hFor, lineup: B.hAnd, night: B.destroys, map: B.before, black: HOOK_END - 10,
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const seg = (f: number, f0: number, f1: number) => Math.min(1, Math.max(0, (f - f0) / Math.max(1, f1 - f0)));

// ---------------------------------------------------------------- h-lawn: the race to the door
const LAWN_END = HK.oval;
const lawnU = (f: number) => 1 - (1 - seg(f, 0, LAWN_END)) ** 1.2;       // the camera is already flying at frame 0
const LAWN_CAM = { p0: [-3.4, 2.8, 96] as V3, p1: [-0.8, 1.55, 52] as V3, l0: [-0.8, 7.0, 0] as V3, l1: [-0.3, 5.4, 0] as V3 };
const lawnCam = (f: number) => lerp3(LAWN_CAM.p0, LAWN_CAM.p1, lawnU(f));
type Runner = { gen: GenId; s: [number, number]; e: [number, number]; pose?: string; expr: string; period: number; hop: number; ph: number };
const RUNNERS: Runner[] = [
  { gen: "alpha", s: [-5.6, 70], e: [-0.5, 39.4], pose: "cheer", expr: "laugh", period: 5, hop: 0.26, ph: 1 },
  { gen: "z", s: [-3.0, 71.5], e: [1.4, 40.9], expr: "happy", period: 6, hop: 0.22, ph: 3 },
  { gen: "millennial", s: [-7.8, 73], e: [-2.4, 42.4], expr: "happy", period: 6, hop: 0.2, ph: 0 },
  { gen: "x", s: [-4.2, 74.5], e: [0.55, 43.9], expr: "confident", period: 6, hop: 0.18, ph: 4 },
  { gen: "boomer", s: [-6.4, 76], e: [-1.45, 45.4], expr: "judge", period: 8, hop: 0.13, ph: 2 },
];
const runnerAt = (r: Runner, f: number): V3 => { const u = seg(f, 0, LAWN_END); return [lerp(r.s[0], r.e[0], u), 0, lerp(r.s[1], r.e[1], u)]; };
/** dust puffs left on the lawn at each runner's last two landings */
const lawnPuffs = (f: number) => RUNNERS.flatMap((r) => [0, 1].map((k) => {
  const L = f - ((((f + r.ph) % r.period) + r.period) % r.period) - k * r.period, p = runnerAt(r, Math.max(0, L));
  return { pos: [p[0] - 0.22, 0.02, p[2] + 0.15] as V3, age: L >= 0 ? f - L : -1, size: r.gen === "alpha" ? 0.42 : 0.52 };
}));

// ---------------------------------------------------------------- h-oval: the body-check
const P = OVAL.president;
const SHOVE = B.america;
const ovalSlide = (f: number, keys: [number, number][]) => tween(f, keys, ease.out);
/** the five: x keys (absolute frames), soles z, expressions / poses */
const OVAL_IN: { gen: GenId; z: number; x: [number, number][]; expr: [number, string][]; pose?: [number, string][]; look?: number; flip?: boolean }[] = [
  { gen: "boomer", z: P[2] + 0.04, x: [[HK.oval + 1, -3.4], [SHOVE - 2, -0.78], [SHOVE, -0.78], [SHOVE + 3, 0]], expr: [[HK.oval, "judge"], [SHOVE + 4, "proud"]], pose: [[HK.oval, "default"], [SHOVE + 4, "proud"]] },
  { gen: "x", z: P[2] - 0.18, x: [[HK.oval + 3, -3.6], [SHOVE - 1, -1.42]], expr: [[HK.oval, "confident"], [SHOVE, "shock"], [SHOVE + 8, "smug"]] },
  { gen: "z", z: P[2] - 0.26, x: [[SHOVE - 1, -3.7], [SHOVE + 6, -0.84]], expr: [[HK.oval, "happy"], [SHOVE + 6, "laugh"]] },
  { gen: "millennial", z: P[2] + 0.12, x: [[SHOVE + 6, 3.6], [SHOVE + 11, 0.84]], expr: [[HK.oval, "shock"], [SHOVE + 12, "happy"]], look: -0.5 },
  { gen: "alpha", z: P[2] + 0.2, x: [[SHOVE + 7, 3.8], [SHOVE + 12, 1.38]], expr: [[HK.oval, "laugh"]], pose: [[HK.oval, "cheer"]], look: -0.4 },
];
/** knocked sideways on the hit (fast enough that his shocked face clears the Boomer), then sliding out of frame */
const presX = (f: number) => tween(f, [[SHOVE, 0], [SHOVE + 2, 0.85], [SHOVE + 7, 4.8]], (u) => u);

// ---------------------------------------------------------------- h-chair: musical chairs
const SWAPS: { gen: GenId; at: number; pose?: string; prop?: string; expr: string; light: string; flash: string; lift?: number }[] = [
  { gen: "boomer", at: HK.chair, pose: "proud", expr: "proud", light: "#ffa040", flash: "#ff9a3c" },
  { gen: "x", at: HK.chair + 6, pose: "armsCrossed", expr: "cool", light: "#ff3fc0", flash: "#ff2fa8" },
  { gen: "millennial", at: B.one, pose: "yogaCoffee", prop: "icedcoffee", expr: "serene", light: "#a6e08e", flash: "#9fd28a" },
  { gen: "z", at: B.day - 1, pose: "vlog", expr: "happy", light: "#b45aff", flash: "#b23cff" },
  { gen: "alpha", at: B.day + 6, pose: "podium67a", expr: "confident", light: "#3fe04a", flash: "#2fd03a", lift: 0.36 },
];
const swapAt = (f: number) => { let i = 0; SWAPS.forEach((s, j) => { if (f >= s.at) i = j; }); return i; };
const CHAIR_Z = OVAL.desk[2] - 1.07, SEAT_Z = OVAL.desk[2] - 0.68;
const CLOCK = (() => { const { p, yaw } = ovalAt(Math.PI + 0.215, 0.07); return { pos: [p[0], 2.02, p[2]] as V3, rotY: yaw }; })();
const DAY0 = HK.chair, DAY1 = B.dayEnd + 4;
const dayHours = (f: number) => 8 + 24 * ease.inOut(seg(f, DAY0, DAY1));
const POPS = [0.7, 1.16, 1.05, 0.98, 1.0], FL = [1, 0.55, 0.3, 0.14, 0.05];

// ---------------------------------------------------------------- h-lineup
const LINE: { gen: GenId; pose?: string; expr: [number, string][]; look: [number, number][]; extra?: (f: number) => Record<string, unknown> }[] = [
  { gen: "boomer", expr: [[HK.lineup, "confused"]], look: [[HK.lineup, 0], [B.them, 0.9]] },
  { gen: "x", pose: "armsCrossed", expr: [[HK.lineup, "cool"]], look: [[HK.lineup, 0]] },
  { gen: "millennial", expr: [[HK.lineup, "twitch"]], look: [[HK.lineup, 0.3], [B.them + 2, -0.8]], extra: (f) => ({ twitch: Math.round((0.5 + 0.5 * Math.sin(f * 2.1)) * 4) / 4 }) },
  { gen: "z", expr: [[HK.lineup, "smug"]], look: [[HK.lineup, -0.7], [B.them + 1, 0.8]] },
  { gen: "alpha", expr: [[HK.lineup, "serene"], [B.them + 5, "smug"]], look: [[HK.lineup, 0], [B.them + 5, -1]] },
];
const keyedNum = (f: number, keys: [number, number][]) => { let v = keys[0][1]; for (const [k, x] of keys) if (f >= k) v = x; return v; };

// ---------------------------------------------------------------- h-night
const NIGHT_T0 = HK.night;
const BLOW = blowoutSchedule(2, B.it - HK.night - 1);
const MAP_SPEED = (MAP.black1 - (MAP.out0 - 3)) / (HK.black - HK.map);   // the whole blackout squeezed into [map, black)

export const HOOK_SHOTS: Shot[] = [
  {
    id: "h-lawn", from: 0, to: HK.oval, ...WH_LOOK.boomer,
    cam: [{ f: 0, pos: lawnCam, look: (f: number) => lerp3(LAWN_CAM.l0, LAWN_CAM.l1, lawnU(f)), fov: 44 }],
    dof: { blur: 3.5, focus: (f: number) => runnerAt(RUNNERS[3], f) },
    scene: ({ f }) => (<>
      <WhiteHouse world="boomer" />
      <DustPuffs puffs={lawnPuffs(f)} />
      {RUNNERS.map((r, i) => {
        const p = runnerAt(r, f), rc = runCycle(f, { period: r.period, hop: r.hop, phase: r.ph, dir: 1, lean: 0.11 });
        return <RunCard key={r.gen} gen={r.gen} pos={[p[0], rc.hop, p[2]]} shadowY={0} lean={rc.lean} squash={rc.squash} pose={r.pose} expr={r.expr} look={0.55} seed={i + 1} />;
      })}
    </>),
  },
  {
    id: "h-oval", from: HK.oval, to: HK.chair, look: "era70s",
    cam: [
      { f: HK.oval, pos: [0.2, 1.62, 3.0], look: [0, 1.12, P[2] + 0.3], fov: 50, push: 0.5 },
      { f: SHOVE, dur: 5, pos: [0.25, 1.5, 2.1], look: [0.1, 1.12, P[2]], fov: 48, push: 0.3 },
    ],
    kicks: [[B.run + 1, 2.2], [SHOVE + 1, 3.8], [SHOVE + 3, 1.4]],
    dof: { blur: 6, focus: [0, 1.25, P[2]] },
    scene: ({ f }) => {
      const px = presX(f), py = tween(f, [[SHOVE, 0], [SHOVE + 3, 0.3], [SHOVE + 7, 0.08]]);
      return (<>
        <OvalOffice world="boomer" />
        {px < 4.5 ? <OutgoingPresident pos={[px, py, P[2] - 0.15]} expr={f >= SHOVE ? "shock" : "awkward"} lean={-0.55 * seg(f, SHOVE, SHOVE + 6)} look={f >= SHOVE ? -0.6 : 0} /> : null}
        {OVAL_IN.map((c, i) => {
          if (f < c.x[0][0]) return null;
          const x = ovalSlide(f, c.x), moving = f < c.x[c.x.length - 1][0];
          const rc = runCycle(f, { period: 5, hop: moving ? 0.16 : 0, phase: i * 2, dir: Math.sign(c.x[c.x.length - 1][1] - c.x[0][1]) || 1, lean: moving ? 0.12 : 0 });
          return <RunCard key={c.gen} gen={c.gen} pos={[x, rc.hop, c.z]} shadowY={0} lean={rc.lean} squash={rc.squash} expr={c.expr} pose={c.pose} look={c.look ?? (c.gen === "boomer" ? 0.3 : 0)} />;
        })}
      </>);
    },
  },
  {
    id: "h-chair", from: HK.chair, to: HK.lineup, look: "era70s",
    cam: [{ f: HK.chair, pos: [0.42, 1.44, 0.45], look: [-0.32, 1.52, OVAL.desk[2] - 1.0], fov: 46, push: 0.3 }],
    kicks: [...SWAPS.slice(1).map((s): Kick => [s.at + 1, 1.3]), [B.one + 1, 3.4]],
    dof: { blur: 6, focus: [0, 1.4, SEAT_Z] },
    scene: ({ f }) => {
      const i = swapAt(f), s = SWAPS[i], u = f - s.at, h0 = dayHours(f), h1 = dayHours(f + 1);
      const sc = POPS[Math.min(u, POPS.length - 1)], fl = u < FL.length ? FL[u] : 0;
      const speed = Math.abs(h1 - h0) * 360;   // minute hand degrees per frame
      return (<>
        <OvalOffice world="boomer" chair={false} />
        <group position={[0, 0, CHAIR_Z]} scale={1.3}><DeskChair pos={[0, 0, 0]} leather={null} color="#5a3420" /></group>
        <WallClock pos={CLOCK.pos} rotY={CLOCK.rotY} R={0.36} hours={h0} spin={(speed - 50) / 90} />
        {s.gen === "x" ? <Boombox /> : null}
        <Card gen={s.gen} pos={[0, (s.lift ?? 0) + (u < 3 ? [0.12, 0.08, 0.03][u] : 0), SEAT_Z]} pose={s.gen === "alpha" ? (Math.floor(u / 4) % 2 ? "podium67b" : "podium67a") : s.pose}
          prop={s.prop} expr={s.expr} scale={sc} blink={u < 6 ? 0 : undefined} shadow={s.lift ? 0 : 1} />
        <pointLight color={s.light} intensity={8 + 60 * fl} distance={6} decay={2} position={[0.3, 2.3, OVAL.desk[2] + 0.2]} />
        <pointLight color={s.light} intensity={14} distance={4} decay={2} position={[0, 2.2, CHAIR_Z - 0.8]} />
      </>);
    },
    overlay: ({ f }) => {
      const s = SWAPS[swapAt(f)], u = f - s.at, o = [0.42, 0.24, 0.11, 0.04][u] ?? 0;
      return o > 0 ? <AbsoluteFill style={{ background: s.flash, opacity: o, mixBlendMode: "screen" }} /> : null;
    },
  },
  {
    id: "h-lineup", from: HK.lineup, to: HK.night, look: "bank",
    cam: [{ f: HK.lineup, pos: [0.1, 1.25, 6.9], look: [0, 1.36, 0], fov: 50, push: 0.4 }],
    dof: { blur: 4, focus: [0, 1.3, LINEUP.z] },
    bloom: 0.35,
    scene: ({ f }) => (<>
      <LineupRoom />
      {LINE.map((c, i) => (
        <Card key={c.gen} gen={c.gen} pos={[LINEUP.xs[i], 0, LINEUP.z]} pose={c.pose} expr={c.expr} look={keyedNum(f, c.look)} castShadow extra={c.extra?.(f)} seed={i + 1} />
      ))}
    </>),
  },
  {
    id: "h-night", from: HK.night, to: HK.map, ...WH_LOOK.genz,
    cam: [{ f: HK.night, pos: [0, 1.6, 68], look: [0, 7.6, 0], fov: 46, push: 0.5, roll: -2.5 }],
    kicks: [[HK.night + 1, 3.6], [B.it + 1, 2.6]],
    dof: { blur: 2, focus: [0, 6, 6] },
    scene: ({ f }) => (<>
      {/* the moonlight dims as the windows die (the house goes dark with them) */}
      <WhiteHouse world="genz" dressing={false} rigOverrides={{ keyI: tween(f, [[HK.night, 0.9], [B.it + 2, 0.45]]), fillI: tween(f, [[HK.night, 0.85], [B.it + 2, 0.5]]) }} />
      <WindowBlowout t={f - NIGHT_T0} pops={BLOW.pops} fan={BLOW.fan} lantern={BLOW.lantern} />
    </>),
  },
  {
    id: "h-map", from: HK.map, to: HK.black, look: "game",
    cam: [{ f: HK.map, pos: dolly([5.5, 25, 15.5], [-5, 26.5, 15.5], HK.map, HK.black, ease.inOut), look: dolly([5.5, 0, -0.6], [-5, 0, -0.6], HK.map, HK.black, ease.inOut), fov: 46 }] as CamKey[],
    kicks: [[B.midnight + 1, 2.4]],
    dof: { blur: 0 },
    scene: ({ f }) => (<><MapRig /><USMapBlackout t={Math.round((MAP.out0 - 3 + (f - HK.map) * MAP_SPEED) * 2) / 2} /></>),
  },
  {
    id: "h-black", from: HK.black, to: HOOK_END, look: "night", ink: false, bloom: 0,
    cam: [{ f: HK.black, pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }],
    scene: () => <LookRig look="night" bg="#000000" fog={undefined} keyI={0} fillI={0} shadows={false} envI={0} />,
    overlay: () => <AbsoluteFill style={{ background: "#000" }} />,   // pure black (the night grade would tint it)
  },
];
