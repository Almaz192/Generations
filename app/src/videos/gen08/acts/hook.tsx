// Video 08 act file — owner: agent A. s1, the hook [B.s1, B.s2): "How did every generation ask their crush out?"
//   1962, her family's living room (video 06's room box, no Christmas), day. Opens CLOSE on HER DAD in his armchair
//   (stern; the loop frame = s16's last frame), then ONE fast, energetic pull-back (first ~1 s) over the room to the wide:
//   the nervous Boomer teen with flowers on the sofa next to him, the starburst clock above them, the hall doorway behind.
//   Then the same composition waves through 1986 (the Gen X girl writing / folding a note at the coffee table), 2002 (the
//   Millennial at the beige family PC in the sofa's place), 2017 (the Gen Z boy on the sofa with his phone), 2026 (Alpha
//   on the sofa with his tablet), ~0.4 s each with short dissolves; one continuous camera runs through all five
//   sub-shots. The top ~35% of the frame stays calm wall / ceiling for the title (burned in by Captions.tsx).
// Cast (CAST.md, READY; see locations/living/cast.ts): dad62 sofaSit + a 3D folded newspaper (armchairPaper requested),
//   teenBoomer sofaFlowers (nervous), teenX deskWrite (nervous), teenMill typeCRT (hopeful), teenZ bedPhone on the sofa
//   under a throw (hopeful), alpha tabletHold (smug).
// Sound events (for the mix): pull-back whoosh f 4-27 (B.s1 + 4 .. + 27); era dissolves (soft whooshes) at HOOK_CUTS
//   (30, 42, 53, 65); 1962 baseball TV murmur under f 0-30; pencil scratch under 1986, keyboard clicks under 2002, a
//   phone tap under 2017, a tablet tap under 2026.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide, ease } from "../../../engine/camera";
import { SeatedCard } from "../../../engine/cast";
import { Crowd, CrowdPerson, cycleFrame } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, Era8 } from "../eras";
import { LivingRoom8, COFFEE, MPU, pts, LOOP_CAM, WIDE_CAM, SEAT_Y, ARMCHAIR, ARMCHAIR_SOLES, SOFA, Newspaper8, Phone8, Bouquet8, sofaSoles, baseballFrame, BALL_FRAMES, tvShow, kidFace, aPose, aExpr } from "../locations/living";
import { dad62, teenBoomer, teenX, teenMill, teenZ, teenBoomerGrip, teenBoomerReady, PAPER_READY, PHONE_READY } from "../locations/living/cast";
import { clamp01, lerp3 } from "./common";

// ---------------------------------------------------------------- timing: 1962 (the open + pull-back) + four era sub-shots
const STEP = (B.s2 - (B.s1 + 18)) / 5;
const ERAS: Era8[] = ["e62", "e86", "e02", "e17", "e26"];
/** frames where the later era sub-shots start (1986, 2002, 2017, 2026; dissolve into each over HOOK_XF frames) */
export const HOOK_CUTS = ERAS.slice(1).map((_, i) => Math.round(B.s1 + 18 + STEP * (i + 1)));
const HOOK_XF = 4;

// ---------------------------------------------------------------- one continuous camera
const PULL0 = B.s1 + 4, PULL1 = B.s1 + 27, DRIFT0 = B.s1 + 24;
const pull = (f: number) => glide((f - PULL0) / (PULL1 - PULL0));
const drift = (f: number) => ease.inOut((f - DRIFT0) / (B.s2 - DRIFT0));
const W2 = { pos: [0.12, 1.29, 3.55] as V3, look: [0.1, 0.93, -1.0] as V3 };
// the pull lands on WIDE_CAM, then a slow push toward W2 over the era wave
const add3 = (a: V3, b: V3, c: V3, k: number): V3 => [a[0] + (b[0] - c[0]) * k, a[1] + (b[1] - c[1]) * k, a[2] + (b[2] - c[2]) * k];
const camAt = (f: number): { pos: V3; look: V3 } => {
  const d = drift(f);
  return {
    pos: add3(lerp3(LOOP_CAM.pos, WIDE_CAM.pos, pull(f)), W2.pos, WIDE_CAM.pos, d),
    look: add3(lerp3(LOOP_CAM.look, WIDE_CAM.look, pull(f)), W2.look, WIDE_CAM.look, d),
  };
};
const camFov = (f: number) => LOOP_CAM.fov + (WIDE_CAM.fov - LOOP_CAM.fov) * pull(f);

// ---------------------------------------------------------------- who is in the room per era
const ALPHA_S = 0.78;
const people = (era: Era8, f: number): CrowdPerson[] => {
  if (era === "e62") return [dad62("paper", 0, "stern", { look: 0 }), teenBoomer(0, "nervous", { look: -0.5 })];
  if (era === "e86") return [teenX(0, "nervous", { look: 0.5 })];
  if (era === "e02") return [teenMill(cycleFrame(f, 2, 3), "hopeful", { look: -0.5 })];
  if (era === "e17") return [teenZ(cycleFrame(f, 2, 4), "hopeful", { look: 0 })];
  return [];
};
/** a face to focus on per era (the teen) */
const teenFace = (era: Era8): V3 => {
  if (era === "e26") return [sofaSoles(0)[0], SEAT_Y + 0.45, sofaSoles(0)[2]];
  const p = people(era, 0);
  return kidFace(p[p.length - 1]);
};
const DAD_FACE = kidFace(dad62("paper", 0, "stern"));
const TV = (era: Era8, f: number) => era === "e62" ? baseballFrame(Math.floor(f / 3) % BALL_FRAMES) : era === "e86" ? tvShow("e86", Math.floor(f / 8)) : era === "e02" ? null : undefined;

/** props in the stand-ins' laps (until cast8 draws dad62 armchairPaper / teenZ sofaPhone) */
const AF: V3 = [Math.sin(ARMCHAIR.rotY), 0, Math.cos(ARMCHAIR.rotY)];
const PAPER_AT: V3 = [ARMCHAIR_SOLES[0] + AF[0] * 0.16, 0.63, ARMCHAIR_SOLES[2] + AF[2] * 0.16];
const SF: V3 = [Math.sin(SOFA.rotY), 0, Math.cos(SOFA.rotY)], S0 = sofaSoles(0);
const PHONE_AT: V3 = [S0[0] + SF[0] * 0.14, 0.68, S0[2] + SF[2] * 0.14];

/** 1986: her note paper on the coffee table, under her pencil point (pts.pen) */
const GIRL_X = teenX(0, "nervous"), PEN = pts(GIRL_X.id, GIRL_X.pose, 0).pen;
const NOTE_AT: V3 = [GIRL_X.pos[0] + ((PEN?.[0] ?? 150) - 150) * MPU * (GIRL_X.scale ?? 1), COFFEE.top + 0.003, GIRL_X.pos[2] + 0.13];
const NoteSheet: React.FC = () => <mesh position={NOTE_AT} rotation={[-Math.PI / 2, 0, 0.18]} receiveShadow><planeGeometry args={[0.2, 0.15]} /><meshStandardMaterial color="#f6f2e6" roughness={0.9} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>;
const BOY_GRIP = teenBoomerGrip(teenBoomer(0, "nervous"));

// ---------------------------------------------------------------- shots
const shot = (id: string, era: Era8, from: number, to: number, xfade?: number): Shot => ({
  id, from, to, look: "interior", grade: ERA_GRADE[era], bloom: 0.5, xfade,
  cam: [{ f: B.s1, pos: (f: number) => camAt(f).pos, look: (f: number) => camAt(f).look, fov: camFov }],
  dof: {
    // close: dad sharp, the room soft; wide: the teen's face sharp, a little depth
    blur: (f: number) => 7 - 4 * pull(f),
    focus: (f: number) => lerp3(DAD_FACE, lerp3(DAD_FACE, teenFace(era), 0.6), clamp01((f - PULL0) / (PULL1 - PULL0))),
  },
  scene: ({ f }) => (
    <LivingRoom8 era={era} tod="day" clockTime={4.25} tvScreen={TV(era, f)} tvLight={0.8}>
      {people(era, f).length ? <Crowd people={people(era, f)} maxNear={3} shadow={0.6} cull={false} /> : null}
      {era === "e62" && !PAPER_READY ? <Newspaper8 pos={PAPER_AT} yaw={ARMCHAIR.rotY} tilt={0.55} /> : null}
      {era === "e62" && !teenBoomerReady ? <Bouquet8 grip={BOY_GRIP} face={camAt(f).pos} wilt={0} scale={1.4} tilt={0.1} /> : null}
      {era === "e86" ? <NoteSheet /> : null}
      {era === "e17" && !PHONE_READY ? <Phone8 pos={PHONE_AT} yaw={SOFA.rotY} tilt={0.75} /> : null}
      {era === "e26" ? <SeatedCard gen="alpha" pose={aPose("alpha", "tabletHold", "sillTablet")} expr={aExpr("smug", "happy")} scale={ALPHA_S} seat={[sofaSoles(0)[0], SEAT_Y, sofaSoles(0)[2]]} look={0} gain={1} tint="#fff4ea" floorY={0} /> : null}
    </LivingRoom8>
  ),
});

export const actHook = (): Shot[] => [
  shot("s1-e62", "e62", B.s1, HOOK_CUTS[0]),
  ...ERAS.slice(1).map((era, i) => shot(`s1-${era}`, era, HOOK_CUTS[i], i === 3 ? B.s2 : HOOK_CUTS[i + 1], HOOK_XF)),
];
