// Video 03, the street acts: hook (MIXED street, five eras along one curb), 1962 (whistle, three streets away, the
// beagle), 1984 (the streetlight rule, the garage roof, mom yells, five Jennifers), 2026 (dad on the lawn, the tracker,
// the boy in the window — the last frame = the first frame: the loop).
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, crane } from "../../../engine/camera";
import { Card, SeatedCard } from "../../../engine/cast";
import { cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson } from "../../../engine/crowd";
import { Animal } from "../../../engine/animals";
import { B, Era } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { Street, STREET, STREET_CAMS, HOOK_ERAS, lampAt, LOOP_FRAME, AERIAL_RIG } from "../locations/Street";
import { SmartPhone, SCREEN_CAMS, HANDS, phoneScreenPoint } from "../locations/screens";
import type { PhonePose } from "../locations/screens";
import { People, along, keyAt, lerp3, ramp } from "./common";

const S = B;
const H = STREET.hero;
const DUSK = { gain: 1.08, tint: "#ffd9ae" };          // kids under the sodium lamps / porch light (night card light is dim)
const SUN = { gain: 1, tint: "#fff0e0" };

/** the grey pigeon on the hero lamp, a slow idle (head turns, a fluff now and then) */
const Pigeon: React.FC<{ era: Era; f: number; flip?: boolean }> = ({ era, f, flip }) => (
  <Animal kind="pigeon" pose={(["idle", "headL", "idle", "headR", "idle", "fluff"] as const)[cycleFrame(f, 6, 13, 5)]} pos={STREET.lamp.top[era]} shadow={0} flip={flip} />
);

/** Christmas backpack beside the boy's window seat: navy pack, red ribbon cross + bow (code-built, plain) */
const Backpack: React.FC<{ pos: V3 }> = ({ pos }) => {
  const o = useMemo(() => {
    const pack = new THREE.MeshStandardMaterial({ color: "#2e4a7a", roughness: 0.85 });
    const red = new THREE.MeshStandardMaterial({ color: "#c8262c", roughness: 0.55 });
    const body = new THREE.BoxGeometry(0.3, 0.38, 0.17); const pocket = new THREE.BoxGeometry(0.22, 0.16, 0.05);
    const band = new THREE.BoxGeometry(0.035, 0.39, 0.175), band2 = new THREE.BoxGeometry(0.305, 0.035, 0.175);
    const loop = new THREE.TorusGeometry(0.055, 0.016, 8, 16);
    return { pack, red, body, pocket, band, band2, loop };
  }, []);
  return (
    <group position={[pos[0], pos[1] + 0.19, pos[2]]} rotation-y={0.35}>
      <mesh geometry={o.body} material={o.pack} castShadow receiveShadow />
      <mesh geometry={o.pocket} material={o.pack} position={[0, -0.08, 0.1]} castShadow />
      <mesh geometry={o.band} material={o.red} />
      <mesh geometry={o.band2} material={o.red} position={[0, 0.04, 0]} />
      <mesh geometry={o.loop} material={o.red} position={[-0.05, 0.21, 0.02]} rotation={[0.3, 0.4, 0.6]} scale={[1, 0.6, 1]} />
      <mesh geometry={o.loop} material={o.red} position={[0.05, 0.21, 0.02]} rotation={[0.3, -0.4, -0.6]} scale={[1, 0.6, 1]} />
    </group>
  );
};

// ================================================================ hook
function hookShots(): Shot[] {
  const k = STREET.hookKids;
  const kids = (f: number): CrowdPerson[] => {
    const up = f >= S.darkEnd + 4;                          // the lamp came on: they look up / freeze
    return [
      { id: "kidBoomer", outfit: "kid62", pose: "holdBall", expr: up ? "uhoh" : "happy", pos: k.skate, ...SUN },
      { id: "kidX", outfit: "kid84", pose: up ? "bmxStop" : "bmx", frame: cycleFrame(f, 2, 6), expr: up ? "uhoh" : "grin", pos: up ? lerp3(k.bmx, [k.bmx[0] + 1.6, k.bmx[1], k.bmx[2]], 1) : lerp3(k.bmx, [k.bmx[0] + 1.6, k.bmx[1], k.bmx[2]], ramp(f, 0, S.darkEnd + 4)), ...SUN },
      { id: "kidMill", outfit: "kid02", pose: up ? "stand" : "waveBig", frame: cycleFrame(f, 2, 7), expr: up ? "uhoh" : "grin", pos: k.ball, ...SUN },
      { id: "kidZ", outfit: "kid17", pose: "skate", frame: cycleFrame(f, 2, 8), expr: up ? "uhoh" : "happy", pos: lerp3(k.scooter, [k.scooter[0] - 2.2, k.scooter[1], k.scooter[2]], ramp(f, 0, S.s2)), flip: true, ...SUN },
    ];
  };
  const parents = (f: number) => {
    const P0 = STREET.storyPorches;
    const step = (i: number) => ramp(f, S.s2 + 2 + i * 3, S.s2 + 12 + i * 3) * 0.35;   // they step out to the porch edge
    const P = P0.map((p, i) => [p[0], p[1], p[2] + step(i)] as V3);
    const people: CrowdPerson[] = [];
    people.push({ id: "dad62", outfit: "dad1962", pose: f >= S.one ? "whistle" : "stand", frame: cycleFrame(f, 2, 8), expr: f >= S.one ? "puff" : "neutral", pos: P[0], ...SUN });
    people.push({ id: "mom84", outfit: "mom1984", pose: f >= S.one ? "yellCupped" : "stand", frame: cycleFrame(f, 2, 8), expr: f >= S.one ? "yell" : "neutral", pos: P[1], ...SUN });
    people.push({ id: "mom02", outfit: "mom2002", pose: "phoneEar", expr: "bored", pos: P[2], ...SUN });
    return people;
  };
  return [
    // s1 = one continuous crane; on "dark" the street goes from sunset to dusk: the same camera rendered twice and
    // dissolved (s1 sunset -> s1d dusk, 16 frames), so the sky darkens while the lamps, porches and windows come on
    {
      id: "s1", from: 0, to: S.dark - 8, look: "sunset", grade: ERA_GRADE.e26, bloom: 0.6,
      cam: STREET_CAMS.s1Crane(0, 80), dof: { blur: (f) => 6 * (1 - ramp(f, 0, 40)), focus: (f) => (f < 40 ? STREET.lamp.top.e26 : k.ball) },
      scene: ({ f }) => (<>
        <Street era="e26" houseEras={HOOK_ERAS} lamp={0} heroWindows={{ 2: 1 }} rigOverrides={{ shadowSize: 40, target: [-8, 0, 8] }} />
        <Pigeon era="e26" f={f} />
        <SeatedCard gen="alpha" seat={H.windowSeat} pose="sillTablet" expr="chew" scale={0.92} gain={0.95} tint="#ffe2c0" />
        <People people={kids(f)} />
      </>),
    },
    {
      id: "s1d", from: S.dark - 8, to: S.s2, xfade: 16, look: "night", grade: (f) => ({ from: ERA_GRADE.e26, to: "night", t: 0.72 * ramp(f, S.dark - 8, S.dark + 14) }), bloom: 0.85,
      cam: STREET_CAMS.s1Crane(0, 80), dof: { blur: (f) => 6 * (1 - ramp(f, 0, 40)), focus: (f) => (f < 40 ? STREET.lamp.top.e26 : k.ball) },
      scene: ({ f }) => (<>
        <Street era="e26" houseEras={HOOK_ERAS} time="dusk" lamp={lampAt("e26", f, S.dark)} lamps={(g) => lampAt("e26", g, S.dark + 4)} heroWindows={{ 2: 1 }} rigOverrides={{ shadowSize: 40, target: [-8, 0, 8] }} />
        <Pigeon era="e26" f={f} />
        <SeatedCard gen="alpha" seat={H.windowSeat} pose="sillTablet" expr="chew" scale={0.92} gain={1.0} tint="#ffe2c0" />
        <People people={kids(f).map((p) => ({ ...p, ...DUSK }))} />
      </>),
    },
    {
      id: "s2", from: S.s2, to: S.s3, look: "night", grade: { from: ERA_GRADE.e26, to: "night", t: 0.72 }, bloom: 0.8,
      cam: [{ f: S.s2, pos: dolly([-10, 1.75, 7.4], [4.0, 1.65, 7.4], S.s2, S.never + 4), look: dolly([-46, 1.3, 1.3], [0.5, 1.45, 1.7], S.s2, S.never + 4), fov: 34 },
        { f: S.never + 4, dur: 1, pos: [4.0, 1.65, 7.4], look: [0.5, 1.45, 1.7], fov: 34, push: 0.25 }],
      dof: { blur: 3, focus: (f) => lerp3([-15.4, 1.6, 1.5], [0.6, 1.6, 1.8], ramp(f, S.s2, S.never + 4)) },
      scene: ({ f }) => (<>
        <Street era="e26" houseEras={HOOK_ERAS} time="dusk" lamp={1} rigOverrides={{ shadowSize: 50, target: [-25, 0, 6] }} />
        <People people={parents(f).map((p) => ({ ...p, ...DUSK }))} />
        <Card gen="x" pos={[STREET.storyPorches[3][0], STREET.storyPorches[3][1], STREET.storyPorches[3][2] + ramp(f, S.s2 + 11, S.s2 + 21) * 0.35]} pose="standKeys" expr="deadpan" gain={DUSK.gain} tint={DUSK.tint} />
        <Card gen="millennial" pos={STREET.storyPorches[4]} pose={f >= S.never - 4 ? "porchShrug" : "default"} expr={f >= S.never - 4 ? "sad" : "neutral"} gain={DUSK.gain} tint={DUSK.tint} />
      </>),
    },
  ];
}

// ================================================================ 1962
function shots62(): Shot[] {
  const fb = STREET.farBoy;
  const boy = (f: number): CrowdPerson => {
    if (f < S.away) return { id: "kidBoomer", outfit: "kid62", pose: "holdBall", expr: f < S.heard + 6 ? "happy" : "shock", pos: fb, ...SUN };
    if (f < S.away + 8) return { id: "kidBoomer", outfit: "kid62", pose: "dropBall", expr: "shock", pos: fb, ...SUN };
    return { id: "kidBoomer", outfit: "kid62", pose: "run", frame: cycleFrame(f, 4, 2), expr: "uhoh", pos: lerp3(fb, [fb[0] - 3.5, fb[1], fb[2] + 2.5], ramp(f, S.away + 8, S.s5)), flip: true, ...SUN };
  };
  const pals = (f: number): CrowdPerson[] => [
    { id: "boy62a", outfit: "kid62", variant: 1, pose: f < S.away ? "stand" : "stand", expr: f < S.heard + 8 ? "happy" : "uhoh", pos: [fb[0] + 3.0, fb[1], fb[2] - 2.4], ...SUN },
    { id: "boy62b", outfit: "kid62", variant: 2, pose: "stand", expr: f < S.heard + 10 ? "grin" : "shock", pos: [fb[0] - 3.2, fb[1], fb[2] - 3.2], flip: true, ...SUN },
  ];
  const beagle = (f: number) => {
    const t0 = S.s5 + 2, t1 = S.dog - 4;
    if (f < t1) return <Animal kind="beagle" pose="run" frame={cycleFrame(f, 4, 2)} pos={along(H.beaglePath, ramp(f, t0, t1))} flip={false} />;
    return <Animal kind="beagle" pose={f < S.dog + 10 ? "lookUp" : "sit"} frame={cycleFrame(f, 2, 5)} pos={H.beagle} />;
  };
  const boyHome = (f: number): CrowdPerson | null => {
    const t0 = S.dog + 2;
    if (f < t0) return null;
    const a: V3 = [-3.0, 0.03, 5.6], arrive: V3 = [1.5, 0.03, 3.15];
    return f < t0 + 14
      ? { id: "kidBoomer", outfit: "kid62", pose: "run", frame: cycleFrame(f, 4, 2), expr: "uhoh", pos: lerp3(a, arrive, ramp(f, t0, t0 + 14)), ...SUN }
      : { id: "kidBoomer", outfit: "kid62", pose: "stand", expr: "awkward", pos: arrive, ...SUN };
  };
  return [
    {
      id: "s3", from: S.s3, to: S.s4, xfade: ERA_XFADE, look: "sunset", grade: eraGradeIn("e62", "e26", S.s3), bloom: 0.55,
      cam: STREET_CAMS.s3Porch(S.s3, S.s4 - S.s3), dof: { blur: 6, focus: [H.dad62[0], 2.1, H.dad62[2]] },
      scene: ({ f }) => (<>
        <Street era="e62" rigOverrides={{ shadowSize: 14, target: [0, 0, 2] }} />
        <People people={[{ id: "dad62", outfit: "dad1962", pose: f < S.whistled - 8 ? "stand" : "whistle", frame: f < S.whistled ? 0 : cycleFrame(f, 2, 9), expr: f < S.whistled - 8 ? "neutral" : "puff", pos: H.dad62, ...SUN }]} />
      </>),
    },
    {
      id: "s4", from: S.s4, to: S.s5, look: "sunset", grade: ERA_GRADE.e62, bloom: 0.5,
      // from high over street 2 (the streets between him and home), a smooth curved descent between two houses down to
      // the boy on street 3, the detailed 1962 houses + trees + cars behind him
      cam: [{ f: S.s4, pos: crane([4, 42, fb[2] + 92], [6, 14, fb[2] + 27], [fb[0] - 3.5, 1.65, fb[2] + 8.5], S.s4, S.s5 - 2),
        look: dolly([fb[0] + 1, 0, fb[2] - 4], [fb[0], 0.95, fb[2]], S.s4, S.s5 - 2), fov: 42 }],
      dof: { blur: (f) => 4 * ramp(f, S.s4 + 30, S.s5), focus: [fb[0], 0.9, fb[2]] },
      scene: ({ f }) => (<>
        <Street era="e62" aerial rigOverrides={AERIAL_RIG} />
        <People people={[boy(f), ...pals(f)]} />
      </>),
    },
    {
      id: "s5", from: S.s5, to: S.s6, look: "sunset", grade: ERA_GRADE.e62, bloom: 0.55,
      cam: STREET_CAMS.s5Porch(S.s5, S.s6 - S.s5), dof: { blur: 5, focus: [0.3, 1.2, 2.2] },
      scene: ({ f }) => {
        const bh = boyHome(f);
        return (<>
          <Street era="e62" rigOverrides={{ shadowSize: 14, target: [0, 0, 2] }} />
          <People people={[{ id: "dad62", outfit: "dad1962", pose: "stand", expr: f < S.dog ? "neutral" : "blank", look: f < S.dog ? 0 : -0.5, pos: H.dad62, ...SUN }, ...(bh ? [bh] : [])]} />
          {beagle(f)}
        </>);
      },
    },
  ];
}

// ================================================================ 1984
function shots84(): Shot[] {
  const J = STREET.jennifers;
  const lamp84 = (f: number) => lampAt("e84", f, S.streetlights - 2);
  const bmxGirl = (f: number): CrowdPerson => {
    const stop = S.rule + 6;
    const p = lerp3([J.bmx[0] - 1.1, J.bmx[1], J.bmx[2] + 0.2], J.bmx, ramp(f, S.s6, stop));
    return f < stop ? { id: "kidX", outfit: "kid84", pose: "bmx", frame: cycleFrame(f, 2, 5), expr: "grin", pos: p, ...DUSK }
      : { id: "kidX", outfit: "kid84", pose: "bmxStop", expr: f < S.streetlights + 4 ? "neutral" : "uhoh", pos: J.bmx, ...DUSK };
  };
  const roofKids = (f: number): CrowdPerson[] => {
    const R = H.garageRoof, ids = ["jenPuffs", "kidX", "jenPigtails", "jenBangs"] as const;
    return R.map((p, i) => ({ id: ids[i], outfit: "kid84" as const, variant: i === 1 ? 0 : i + 1, pose: "sitRoof" as const, expr: (["happy", "grin", "happy", "grin"] as const)[(i + (f > S.nobody ? 1 : 0)) % 4], pos: p, ...DUSK }));
  };
  /** five Jennifers playing in front of the hero house (all readable in one frame); on "Jennifers" they freeze and
   *  turn, on "ran" each runs to a different front door */
  const JEN: { id: CrowdPerson["id"]; variant: number; pose: CrowdPerson["pose"]; frames: number; pos: V3; door: V3; d0: number }[] = [
    { id: "kidX", variant: 0, pose: "bmxStop", frames: 1, pos: [-4.2, -0.1, 13.6], door: STREET.hero.door, d0: 0 },
    { id: "jenBangs", variant: 4, pose: "skate", frames: 2, pos: [-1.4, -0.1, 15.2], door: STREET.jenniferDoors.skates, d0: 1 },
    { id: "jenPigtails", variant: 2, pose: "jumpRope", frames: 2, pos: [-2.7, 0.04, 8.5], door: STREET.jenniferDoors.rope, d0: 2 },
    { id: "jenPerm", variant: 1, pose: "holdBall", frames: 1, pos: [1.6, -0.1, 13.2], door: STREET.jenniferDoors.roof, d0: 3 },
    { id: "jenPuffs", variant: 3, pose: "waveBig", frames: 2, pos: [0.9, 0.04, 8.3], door: STREET.jenniferDoors.tree, d0: 1 },
  ];
  const jen = (f: number): CrowdPerson[] => {
    const shock = f >= S.jennifers + 2, run = S.ran;
    return JEN.map((g) => {
      if (f < run + g.d0) return { id: g.id, outfit: "kid84", variant: g.variant, pose: shock ? (g.pose === "bmxStop" ? "bmxStop" : "stand") : g.pose, frame: cycleFrame(f, g.frames, 6), expr: shock ? "shock" : "happy", pos: g.pos, ...DUSK };
      const dx = g.door[0] - g.pos[0], dz = g.door[2] - g.pos[2], l = Math.hypot(dx, dz) || 1, d = Math.min(l, 0.11 * (f - run - g.d0));
      return { id: g.id, outfit: "kid84", variant: g.variant, pose: "run", frame: cycleFrame(f, 4, 2), expr: "uhoh", pos: [g.pos[0] + (dx / l) * d, g.pos[1], g.pos[2] + (dz / l) * d], flip: dx < 0, ...DUSK };
    });
  };
  return [
    {
      id: "s6", from: S.s6, to: S.s7, xfade: ERA_XFADE, look: "night", grade: eraGradeIn("e84", "e62", S.s6), bloom: 0.75,
      cam: [{ f: S.s6, pos: crane([J.bmx[0] + 1.3, 1.15, J.bmx[2] + 4.6], [J.bmx[0] + 2.0, 2.4, J.bmx[2] + 4.9], [J.bmx[0] + 2.0, 4.8, J.bmx[2] + 4.6], S.s6 + 10, S.on + 2),
        look: dolly([J.bmx[0] - 0.4, 0.75, J.bmx[2]], [STREET.lamp.top.e84[0], STREET.lamp.top.e84[1] - 0.2, STREET.lamp.top.e84[2]], S.s6 + 10, S.on + 2), fov: 42 }], dof: { blur: 3, focus: (f) => (f < S.streetlights - 10 ? J.bmx : STREET.lamp.top.e84) },
      scene: ({ f }) => (<>
        <Street era="e84" lamp={lamp84} lamps={(g) => lampAt("e84", g, S.streetlights + 6)} rigOverrides={{ shadowSize: 20 }} />
        <Pigeon era="e84" f={f} />
        <People people={[bmxGirl(f)]} />
      </>),
    },
    {
      id: "s7", from: S.s7, to: S.s8, look: "night", grade: ERA_GRADE.e84, bloom: 0.7,
      cam: STREET_CAMS.s7Roof(S.s7, S.s8 - S.s7), dof: { blur: 4, focus: H.garageRoof[1] },
      scene: ({ f }) => (<>
        <Street era="e84" lamp={1} rigOverrides={{ shadowSize: 16, target: [7, 2, 0] }} />
        <People people={roofKids(f)} />
      </>),
    },
    {
      id: "s8", from: S.s8, to: S.s9, look: "night", grade: ERA_GRADE.e84, bloom: 0.7,
      cam: STREET_CAMS.s8Mom(S.s8, S.s9 - S.s8), dof: { blur: 6, focus: [H.mom84[0], 2.0, H.mom84[2]] },
      scene: ({ f }) => (<>
        <Street era="e84" lamp={1} rigOverrides={{ shadowSize: 12, target: [0, 1, 2] }} />
        <People people={[{ id: "mom84", outfit: "mom1984", pose: f < S.yelled - 6 ? "stand" : "yellCupped", frame: cycleFrame(f, 2, 7), expr: f < S.yelled - 6 ? "neutral" : "yell", pos: H.mom84, ...DUSK }]} />
      </>),
    },
    {
      id: "s9", from: S.s9, to: S.s10a, look: "night", grade: ERA_GRADE.e84, bloom: 0.7,
      cam: [{ f: S.s9, pos: dolly([-0.6, 2.4, 23.5], [-0.6, 3.6, 26.0], S.s9, S.s10a, (u) => u), look: [-0.9, 0.9, 11.2], fov: 42 }],
      dof: { blur: 2, focus: [-1, 1, 12] },
      scene: ({ f }) => (<>
        <Street era="e84" lamp={1} rigOverrides={{ shadowSize: 40 }} />
        <Pigeon era="e84" f={f} />
        <People people={jen(f)} />
      </>),
    },
  ];
}

// ================================================================ 2026
const PH26: PhonePose = { pos: [STREET.hero.dad26[0] - 0.04, 1.2, STREET.hero.dad26[2] + 0.62], rot: [0.1, -0.08, -0.05] };
function shots26(): Shot[] {
  const d = H.dad26;
  return [
    {
      id: "s17", from: S.s17, to: S.s18, xfade: ERA_XFADE, look: "sunset", grade: eraGradeIn("e26", "e17", S.s17), bloom: 0.55,
      cam: STREET_CAMS.s17Pull(S.s17, S.s18 - S.s17 - 4), dof: { blur: 3, focus: [d[0], 1.5, d[2]] },
      scene: ({ f }) => (<>
        <Street era="e26" lamp={0} heroWindows={{ 2: 1 }} rigOverrides={{ shadowSize: 18, target: [0, 0, 3] }} />
        <Card gen="millennial" pos={d} pose={f < S.outside - 2 ? (cycleFrame(f, 2, 6) ? "beckonB" : "beckon") : "porchShrug"} expr={f < S.outside - 2 ? "plead" : "sad"} />
        <SeatedCard gen="alpha" seat={H.windowSeat} pose="sillTablet" expr="chew" scale={0.92} gain={0.95} tint="#ffe2c0" />
        <Backpack pos={H.backpack} />
      </>),
    },
    {
      id: "s18", from: S.s18, to: S.s19, look: "sunset", grade: ERA_GRADE.e26, bloom: 0.5,
      cam: SCREEN_CAMS.atScreen("2026", PH26, S.s18, { dist: 0.42, fov: 40, dy: -0.03, lift: 0.085, push: 0.2 }),
      dof: { blur: 16, focus: phoneScreenPoint("2026", PH26, 195, 300) },
      scene: ({ f }) => (<>
        <Street era="e26" lamp={0} heroWindows={{ 2: 1 }} rigOverrides={{ shadowSize: 14, target: [d[0], 0, d[2]] }} />
        <Card gen="millennial" pos={[d[0], d[1], d[2] - 0.6]} pose="default" expr={keyAt(f, [[0, "neutral"], [S.backpack, "sigh"]] as [number, string][])} look={0.1} />
        <SmartPhone model="2026" screen="tracker26" t={f - S.s18} {...PH26} hand={HANDS.m} handTint="#f6dcc8" reflect={0.5} />
      </>),
    },
    {
      id: "s19", from: S.s19, to: S.end, look: "sunset", grade: ERA_GRADE.e26, bloom: 0.6,
      cam: STREET_CAMS.s19Rise(S.s19, S.end - S.s19 - 6),
      dof: { blur: (f) => 6 * ramp(f, S.s19 + 20, S.end - 6), focus: (f) => (f < S.end - 14 ? H.windowGlass : STREET.lamp.top.e26) },
      scene: ({ f }) => (<>
        <Street era="e26" lamp={0} heroWindows={{ 2: 1 }} rigOverrides={{ shadowSize: 18, target: [-2, 0, 4] }} />
        <Pigeon era="e26" f={f} />
        <SeatedCard gen="alpha" seat={H.windowSeat} pose={cycleFrame(f, 2, 6) ? "waveChipsB" : "waveChips"} expr="chew"
          mouth={(["closed", "small", "closed", "open"] as const)[cycleFrame(f, 4, 3)]} scale={0.92} gain={0.95} tint="#ffe2c0" />
        <Backpack pos={H.backpack} />
      </>),
    },
  ];
}

export const streetHook = hookShots, street62 = shots62, street84 = shots84, street26 = shots26;
void LOOP_FRAME;
