// Video 07 act file — owner: agent A. The hook [B.h1, B.b1): ONE question, "How did every generation fake being sick to
// skip school?" (script v2).
//   h1 [B.h1, B.b1)  ONE bed by the bedside lamp, one composition: the room waves 1962 (kidBoomer) -> 1986 (kidX) on
//      "generation" -> 2001 (kidMill) on "fake" -> 2017 (kidZ) on "sick" -> 2026 (Alpha) on "skip". Each kid sits up in
//      bed and fake-coughs into a fist (eyes squeezed, shoulders hopping); Alpha's cough is the biggest (two hops) and
//      ends in a sneaky peek at the camera. One continuous camera (a function of the absolute frame) runs through all five
//      sub-shots: close on the 1962 face, eased back fast to HOOK_CAM (the loop framing: a6 ends there), then a slow
//      breath in. Era wave = a 4-frame dissolve + the grade of each era (the composition never changes).
// Sound events (for the mix): coughs at COUGHS (frames); era waves at HOOK_CUTS (a soft "whoosh" each).
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide, ease } from "../../../engine/camera";
import { SeatedCard } from "../../../engine/cast";
import { PJ26 } from "./a26";   // Alpha's pajamas = D's a1..a5
import { Crowd, CrowdPerson, ExtraId, OUTFITS, Outfit } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, Era7 } from "../eras";
import { SickRoom, SICKROOM_MARKS as M, HOOK_CAM, DUVET } from "../locations/bedroom";
import { xPose, xExpr, aPose, aExpr, kidFace } from "../../gen06/locations/living";
import { lerp3 } from "./common";

const xOutfit = (want: string, fb: Outfit) => ((OUTFITS as string[]).includes(want) ? want : fb) as Outfit;
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- the era wave
const ERAS: Era7[] = ["e62", "e86", "e01", "e17", "e26"];
/** where each era's sub-shot starts: a frame before its word, so the new era is fully in 3 frames after the word starts */
export const HOOK_CUTS = [B.generation - 1, B.fake - 1, B.sick - 1, B.skip - 1];
const XF = 4;
const starts = [B.h1, ...HOOK_CUTS], ends = [...HOOK_CUTS, B.b1];

type Kid = { id: ExtraId; outfit: Outfit; colors?: Record<string, string>; seed: number };
const KIDS: Record<Exclude<Era7, "e26">, Kid> = {
  e62: { id: "kidBoomer", outfit: xOutfit("pj62", "pajamas"), colors: { top: "#8fb4d8", pants: "#8fb4d8", trim: "#2a4a7a" }, seed: 1 },
  e86: { id: "kidX", outfit: xOutfit("pj86", "pajamas"), colors: { top: "#f2b6c6", pants: "#f2b6c6", trim: "#c25f7f" }, seed: 2 },
  e01: { id: "kidMill", outfit: xOutfit("pj01", "pajamas"), colors: { top: "#e8743a", pants: "#3a5a8a", trim: "#2a3a5a" }, seed: 3 },
  e17: { id: "kidZ", outfit: xOutfit("pj17", "pajamas"), colors: { top: "#c8c4d8", pants: "#5a5a6a", trim: "#8a86a0" }, seed: 4 },
};
const COUGH = xPose("bedCough", "holdBackEmpty"), COUGH_T = xPose("bedCoughTicks", COUGH);
const E_COUGH = xExpr("fakeCough", "squeeze");
/** the cough beats (absolute frames): one per short sub-shot, two in the longer 1962 / 1986 ones, Alpha's two big ones */
const coughAt = (i: number): number[] => {
  const a = starts[i], len = ends[i] - a;
  if (i === 4) return [a + 2, a + 9];
  return len >= 22 ? [a + 1, a + 11] : [a + 1];
};
export const COUGHS = ERAS.flatMap((_, i) => coughAt(i));
/** a cough "hop": shoulders jerk up and settle over 7 frames */
const hop = (f: number, at: number[]) => at.reduce((s, c) => { const k = f - c; return s + (k >= 0 && k < 8 ? Math.sin((Math.PI * k) / 8) * Math.exp(-k / 4) : 0); }, 0);
const kid = (era: Exclude<Era7, "e26">, f: number): CrowdPerson => {
  const i = ERAS.indexOf(era), k = KIDS[era], cs = coughAt(i);
  const pos = add3(M.kidSit, [0, 0.008 * hop(f, cs), 0]);
  // on each cough: the "ticks" card, shoulders up (frame 1) for 3 frames, then settling (frame 0)
  const k0 = cs.map((c) => f - c).filter((d) => d >= 0 && d < 7).sort((a, b) => a - b)[0];
  const pose = k0 === undefined ? COUGH : COUGH_T, frame = k0 !== undefined && k0 < 3 ? 1 : 0;
  return { id: k.id, outfit: k.outfit, colors: { ...(k.outfit === "pajamas" ? k.colors : {}), blanket: DUVET[era] }, pose, frame, seed: k.seed, expr: E_COUGH, look: 0, pos, shadow: 0, ...M.light[era] };
};

// ---------------------------------------------------------------- Alpha (2026): the biggest cough, then the sneaky peek
const A_S = M.alphaScale;
const A_COUGH = aPose("alpha", "bedCough", "tabletDream"), A_COUGH_B = aPose("alpha", "bedCoughB", A_COUGH);
const alphaPose = (f: number) => (coughAt(4).some((c) => f - c >= 0 && f - c < 5) ? A_COUGH_B : A_COUGH);
const A_PEEK = B.skip + 14;                         // after the second hop settles: the side-eye at the camera
const alphaExpr = (f: number) => (f < A_PEEK ? aExpr("fakeCough", "laugh") : aExpr("sneaky", "smug"));

// one continuous camera: close on the 1962 face -> eased back to HOOK_CAM by ~f 26 -> a slow breath in to the end
const FACE0: V3 = kidFace({ ...kid("e62", 0), pos: M.kidSit });
const C0 = { pos: add3(FACE0, [0.02, -0.02, 2.0]), look: add3(FACE0, [0, -0.12, 0]), fov: 38 };
const PULL0 = B.h1 + 2, PULL1 = B.h1 + 26;
const pull = (f: number) => glide((f - PULL0) / (PULL1 - PULL0));
const breath = (f: number) => ease.inOut((f - PULL1) / (B.b1 - PULL1));
const BREATH: V3 = [-0.03, -0.03, -0.24];
const h1Pos = (f: number): V3 => add3(lerp3(C0.pos, HOOK_CAM.pos, pull(f)), BREATH, breath(f));
const h1Look = (f: number): V3 => lerp3(C0.look, HOOK_CAM.look, pull(f));
const h1Fov = (f: number) => C0.fov + (HOOK_CAM.fov - C0.fov) * pull(f);
/** the hook's camera at frame f (b1 starts from its last state) */
export const hookCam = (f: number) => ({ pos: h1Pos(f), look: h1Look(f), fov: h1Fov(f) });

const h1Shot = (era: Era7, i: number): Shot => ({
  id: `h1-${era}`, from: starts[i], to: ends[i], look: "interior", grade: ERA_GRADE[era], bloom: 0.55, xfade: i ? XF : undefined,
  cam: [{ f: B.h1, pos: h1Pos, look: h1Look, fov: h1Fov }],
  dof: { blur: (f: number) => 7 - 3.5 * pull(f), focus: (f: number) => (era === "e26" ? add3(M.alphaSit, [0, 0.45 * A_S, 0]) : kidFace(kid(era, f))) },
  scene: ({ f }) => (
    <SickRoom era={era}>
      {era === "e26"
        ? <SeatedCard gen="alpha" colors={PJ26} pose={alphaPose(f)} expr={alphaExpr(f)} look={f < A_PEEK ? 0 : 1} scale={A_S} seat={add3(M.alphaSit, [0, 0.012 * hop(f, coughAt(4)), 0])} shadow={0} gain={M.light.e26.gain} tint={M.light.e26.tint} />
        : <Crowd people={[kid(era, f)]} maxNear={2} shadow={0} cull={false} />}
    </SickRoom>
  ),
});

export const actHook = (): Shot[] => ERAS.map((era, i) => h1Shot(era, i));
