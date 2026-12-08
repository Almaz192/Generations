// Video 06 act file — owner: agent A. s1, the hook [B.s1, B.s2): "What did every generation ask Santa for?"
//   Christmas Eve 1962: close on the mantel (the potato with a plastic face = the loop object, the glass of milk and
//   the cookie plate for Santa, the garland behind), then ONE unbroken pull-back and rise over the same 1962 room to the
//   Boomer kid writing his letter behind the coffee table; only then the room waves through the next Christmases (1981
//   -> 1998 -> 2015 -> 2026, ~0.4 s each, short dissolves), each with its own kid writing (owner 2026-12-07: the first
//   scene never changes without a reason; an era change comes with the next generation's kid). One continuous camera
//   (a function of the absolute frame) runs through all five sub-shots. No generation label here.
// Sound events (for the mix): pull-back whoosh f 4-27; era dissolves at HOOK_CUTS (30, 42, 53, 65); pen-on-paper
// scratch under the writers f ~22-77; fire crackle under the open (f 0-30).
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide, ease } from "../../../engine/camera";
import { Card, mpuOf } from "../../../engine/cast";
import { Crowd, CrowdPerson, ExtraId, Outfit, ExtraPose, cycleFrame } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, Era6 } from "../eras";
import { LivingRoom, LIVING_MARKS, COFFEE, PotatoFace, MantelTreats, Letter, LETTER_SIZE, writerAt, kidFace, pts, xExpr, aPose, aExpr, INK_ANCHORS } from "../locations/living";
import { clamp01, lerp3 } from "./common";

// ---------------------------------------------------------------- timing: 1962 (the open + pull-back) + four era sub-shots
const STEP = (B.s2 - (B.s1 + 18)) / 5;
const ERAS: Era6[] = ["e62", "e81", "e98", "e15", "e26"];
/** frames where the later era sub-shots start (1981, 1998, 2015, 2026; dissolve into each over HOOK_XF frames) */
export const HOOK_CUTS = ERAS.slice(1).map((_, i) => Math.round(B.s1 + 18 + STEP * (i + 1)));
const HOOK_XF = 4;

// ---------------------------------------------------------------- one continuous camera
// the open: the hook's own big potato (scale 1.75) on the 1962 mantel, milk left, cookies right, the garland behind; a
// 30 deg look down so the shelf + one whole stocking under it fill the lower frame (no flat mantel face)
const HP = { x: -0.17, s: 1.75 };
const HOOK_POT: V3 = [HP.x, LIVING_MARKS.potato[1], LIVING_MARKS.potato[2] + 0.025];
const P0: V3 = [HP.x + 0.01, 1.95, HOOK_POT[2] + 1.3], L0: V3 = [HP.x + 0.01, 1.18, HOOK_POT[2]];   // the neighbour stockings just outside both edges
const P1: V3 = [0.12, 1.53, 2.3], L1: V3 = [0.04, 0.63, -1.0];        // up and back over the room
const P2: V3 = [-0.02, 1.46, 2.16], L2: V3 = [0.04, 0.61, -1.0];      // easing in on the writer
const PULL0 = B.s1 + 4, PULL1 = B.s1 + 27, DRIFT0 = B.s1 + 22;   // the pull lands on the 1962 writer before 1981 comes in
const pull = (f: number) => glide((f - PULL0) / (PULL1 - PULL0));
const drift = (f: number) => ease.inOut((f - DRIFT0) / (B.s2 - DRIFT0));
const add3 = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const camPos = (f: number): V3 => add3(add3(P0, sub3(P1, P0), pull(f)), sub3(P2, P1), drift(f));
const camLook = (f: number): V3 => add3(add3(L0, sub3(L1, L0), pull(f)), sub3(L2, L1), drift(f));
const camFov = (f: number) => 35 + 16 * pull(f);
const POTATO: V3 = [HP.x, HOOK_POT[1] + 0.104 * HP.s, HOOK_POT[2] + 0.04 * HP.s];   // its eyes

// ---------------------------------------------------------------- the writers (CAST names; poses exist in extras.js)
type Writer = { id: ExtraId; outfit: Outfit; pose: ExtraPose; frames: number; expr: string };
const WRITERS: Record<Exclude<Era6, "e26">, Writer> = {
  e62: { id: "kidBoomer", outfit: "kid62", pose: "writeHand" as ExtraPose, frames: 2, expr: "focus" },
  e81: { id: "kidX", outfit: "kid81", pose: "penWrite" as ExtraPose, frames: 4, expr: "squint" },
  e98: { id: "kidMill", outfit: "xmasPJ", pose: "penWrite" as ExtraPose, frames: 4, expr: "excited" },
  e15: { id: "kidZ", outfit: "kid17", pose: "penWrite" as ExtraPose, frames: 4, expr: "dreamy" },
};
const LIGHT = LIVING_MARKS.light.eve;
const writer = (era: Exclude<Era6, "e26">, f: number): CrowdPerson => {
  const w = WRITERS[era];
  return writerAt(w.id, w.outfit, w.pose, cycleFrame(f, w.frames, 3), { expr: xExpr(w.expr, "focus"), look: 0, gain: LIGHT.gain, tint: LIGHT.tint });
};
// Alpha (main cast) writing: penWrite exists; seated so the desk anchor sits on the coffee-table top
const ALPHA_S = 0.78;
const A_POSE = aPose("alpha", "penWrite", "deskStare");
const A_MPU = mpuOf("alpha", undefined, ALPHA_S);
const CARD_Z = COFFEE.pos[2] - COFFEE.d / 2 - 0.005;   // 5 mm behind the table's far edge
const alphaPos = (pose: string): V3 => {
  const d = INK_ANCHORS("alpha", pose).desk ?? [150, 440];
  return [COFFEE.pos[0], COFFEE.top + 0.004 - (500 - d[1]) * A_MPU, CARD_Z];
};
/** the letter: on the table in front of the writer, turned to them (rotY PI + a right-hander's tilt), its far edge
 *  just in front of the card plane (the pen tip lands on its far part), centred a little right (screen) of the pen tip */
const TILT = 0.22;
const letterAt = (penX: number): V3 => {
  const halfZ = (LETTER_SIZE[1] / 2) * Math.cos(TILT) + (LETTER_SIZE[0] / 2) * Math.sin(TILT);
  return [penX + 0.06, COFFEE.top, CARD_Z + 0.013 + halfZ];
};
const penXOf = (era: Era6, p?: CrowdPerson): number => {
  if (era === "e26") return COFFEE.pos[0] + ((INK_ANCHORS("alpha", A_POSE).pen?.[0] ?? 133) - 150) * A_MPU;
  const w = WRITERS[era as Exclude<Era6, "e26">], a = pts(w.id, w.pose, 0), x = (a.pen ?? a.pencil ?? [140, 0])[0];
  return (p?.pos[0] ?? COFFEE.pos[0]) + (x - 150) * 0.0046;
};
const faceOf = (era: Era6, f: number): V3 => {
  if (era === "e26") return [COFFEE.pos[0], alphaPos(A_POSE)[1] + (500 - 321) * A_MPU, CARD_Z];
  return kidFace(writer(era as Exclude<Era6, "e26">, f));
};

const Writers: React.FC<{ era: Era6; f: number; from: number }> = ({ era, f, from }) => {
  const lines = Math.min(6, 2 + Math.floor((f - from) / 3));
  if (era === "e26") {
    return (
      <>
        <Card gen="alpha" pose={A_POSE} expr={aExpr("smug", "happy")} scale={ALPHA_S} pos={alphaPos(A_POSE)} look={0} shadow={0} gain={LIGHT.gain} tint={LIGHT.tint} />
        <Letter era={era} pos={letterAt(penXOf(era))} rotY={Math.PI + TILT} lines={lines} />
      </>
    );
  }
  const p = writer(era, f);
  return (
    <>
      <Crowd people={[p]} maxNear={2} shadow={0} cull={false} />
      <Letter era={era} pos={letterAt(penXOf(era, p))} rotY={Math.PI + TILT} lines={lines} />
    </>
  );
};

// ---------------------------------------------------------------- shots
/** eras whose mantel carries the hook's big potato + its milk and cookies (1962: the open; 2026: the loop) */
const HERO: Partial<Record<Era6, boolean>> = { e62: true, e26: true };
const shot = (id: string, era: Era6, from: number, to: number, xfade?: number): Shot => ({
  id, from, to, look: "interior", grade: ERA_GRADE[era], bloom: 0.6, xfade,
  cam: [{ f: B.s1, pos: camPos, look: camLook, fov: camFov }],
  dof: {
    // close: the potato sharp, the room soft; wide: the writer's face sharp, a little depth
    blur: (f: number) => 9 - 6 * pull(f),
    focus: (f: number) => lerp3(POTATO, faceOf(era, f), clamp01((f - PULL0) / (PULL1 - PULL0 - 6))),
  },
  scene: ({ f }) => (
    <LivingRoom era={era} tod="eve" potato={false} cookies={!HERO[era]} mantelAbove={era !== "e62"} armchair={false}>
      {HERO[era] ? <><PotatoFace pos={HOOK_POT} rotY={0} scale={HP.s} /><MantelTreats pos={HOOK_POT} /></> : null}
      <Writers era={era} f={f} from={from} />
    </LivingRoom>
  ),
});

export const actHook = (): Shot[] => [
  shot("s1-e62", "e62", B.s1, HOOK_CUTS[0]),
  ...ERAS.slice(1).map((era, i) => shot(`s1-${era}`, era, HOOK_CUTS[i], i === 3 ? B.s2 : HOOK_CUTS[i + 1], HOOK_XF)),
];
