// Video 08 act file — owner: agent A. s16, the finale [B.s16, B.end): "Her dad still had to figure out what skibidi means."
//   Her living room 2026 (the same room box, same armchair as the hook), day.
//   s16a [B.s16, FIN_CUT): HIS POV on her tablet (his hands at its sides, his lap below): slow push in while he pecks
//     "what does skibidi mean" into a search bar (hesitating before "skibidi"), results pop up — readable to the viewer.
//   s16b [FIN_CUT, B.end): front on HER DAD (our main-cast Millennial, reading glasses) in THE armchair, squinting at
//     the tablet in his lap, confused; one slow push that ends EXACTLY on the hook's first framing (LOOP_CAM) — the loop.
// Cast (CAST.md, stand-ins until READY — see locations/living/cast.ts): millennial armchairTablet (confused / squint).
// Sound events (for the mix): tablet taps at TAP_FRAMES (one soft tap per letter), the search "whoosh" + results pop at
//   RESULTS_AT; a small confused "hm" breath / glasses push at ~FIN_CUT + 8.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide } from "../../../engine/camera";
import { Crowd } from "../../../engine/crowd";
import { SeatedCard } from "../../../engine/cast";
import { B } from "../timeline";
import { ERA_GRADE } from "../eras";
import { LivingRoom8, ARMCHAIR, ARMCHAIR_SOLES, LOOP_CAM, Tablet8, searchScreen, SEARCH_Q, kidFace, heldFrame, SEAT_Y, aPose, aExpr } from "../locations/living";
import { PovHands } from "../locations/living/ots";
import { dad26 } from "../locations/living/cast";
import { clamp01, lerp3 } from "./common";

const G26 = ERA_GRADE.e26;
export const FIN_CUT = B.s16 + 44;

// ---------------------------------------------------------------- typing: letter i appears at TAP_FRAMES[i]
const TYPE0 = B.s16 + 3;
/** per-letter frame gaps: "what " "does " quick-ish, a stall before "skibidi" (how do you even spell it), " mean" */
const GAPS = [0, 1, 1, 1, 2, /*does*/ 1, 1, 1, 1, 2, /*skibidi*/ 5, 1, 1, 2, 1, 1, 1, /*mean*/ 2, 1, 1, 1, 1];
export const TAP_FRAMES = GAPS.reduce<number[]>((a, g, i) => [...a, (i ? a[i - 1] : TYPE0) + g], []);
export const RESULTS_AT = TAP_FRAMES[SEARCH_Q.length - 1] + 4;
const typed = (f: number) => TAP_FRAMES.filter((t) => f >= t).length;
/** the key that flashes under his thumb for 1 frame after each tap (any key: the keyboard has no letters) */
const pressed = (f: number) => { const i = TAP_FRAMES.indexOf(f) >= 0 ? TAP_FRAMES.indexOf(f) : TAP_FRAMES.indexOf(f - 1); return i < 0 || SEARCH_Q[i] === " " ? -1 : (SEARCH_Q.charCodeAt(i) * 7) % 27; };
const screenAt = (f: number) => f >= RESULTS_AT ? searchScreen(SEARCH_Q.length, true, false) : searchScreen(typed(f), false, Math.floor(f / 8) % 2 === 0, pressed(f));

// ---------------------------------------------------------------- the tablet in his hands: a frame from his armchair
const TH = ARMCHAIR.rotY;
const FWD: V3 = [Math.sin(TH), 0, Math.cos(TH)];
const tabletFrame = (at: V3, tilt: number) => ({ at, ...heldFrame(TH, tilt) });
// s16a: the POV tablet (in front of his chest, his eyes ~0.6 m back along its normal)
const SOLES = ARMCHAIR_SOLES;
const POV_TAB = tabletFrame([SOLES[0] + FWD[0] * 0.14, 0.8, SOLES[2] + FWD[2] * 0.14], 0.95);
const povCam = (d: number, lift: number) => {
  const { at, n, up } = POV_TAB;
  const look: V3 = [at[0] - up.x * lift, at[1] - up.y * lift, at[2] - up.z * lift];
  return { pos: [look[0] + n.x * d, look[1] + n.y * d, look[2] + n.z * d] as V3, look };
};
const ua = (f: number) => glide((f - B.s16) / (FIN_CUT - B.s16));
const POV_A = povCam(0.68, 0.06), POV_B = povCam(0.56, 0.05);
// s16b: the tablet in his lap (we see its back), in front of the card plane
const LAP_TAB = tabletFrame([SOLES[0] + FWD[0] * 0.17, 0.66, SOLES[2] + FWD[2] * 0.17], 0.85);

// ---------------------------------------------------------------- s16b camera: a slow push that lands on LOOP_CAM
const ub = (f: number) => glide((f - FIN_CUT) / (B.end - 1 - FIN_CUT));
const B0 = { pos: [LOOP_CAM.pos[0] + 0.1, LOOP_CAM.pos[1] + 0.03, LOOP_CAM.pos[2] + 0.55] as V3, look: [LOOP_CAM.look[0] + 0.03, LOOP_CAM.look[1] - 0.02, LOOP_CAM.look[2]] as V3, fov: LOOP_CAM.fov + 3 };
// HER DAD 2026 = the main-cast Millennial (cast8 armchairTablet: A = tablet up close, head forward; B = at arm's length,
// head back — he switches to B on "means", squinting). Stand-in (extra dad15 + a 3D tablet in his lap) if it is missing.
const MILL_A = aPose("millennial", "armchairTablet", ""), MILL_B = aPose("millennial", "armchairTabletB", MILL_A);
export const ARM_LENGTH_AT = B.s16 + 57;   // "means" (1481)
const DAD = (f: number) => dad26(f < FIN_CUT + 30 ? "confused" : "squint", { look: 0.15 });
const DAD_FACE: V3 = MILL_A ? [SOLES[0], 1.1, SOLES[2]] : kidFace(DAD(FIN_CUT));
const Dad26: React.FC<{ f: number }> = ({ f }) => MILL_A ? (
  <SeatedCard gen="millennial" pose={f < ARM_LENGTH_AT ? MILL_A : MILL_B} expr={aExpr(f < ARM_LENGTH_AT ? "confused" : "squint", "confused")}
    seat={[SOLES[0], SEAT_Y, SOLES[2]]} look={0.1} gain={1} tint="#fff4ea" floorY={0} />
) : (
  <>
    <Crowd people={[DAD(f)]} maxNear={2} shadow={0.6} cull={false} />
    <group position={LAP_TAB.at} quaternion={LAP_TAB.q}>
      <Tablet8 pos={[0, 0, 0]} screen={searchScreen(SEARCH_Q.length, true, false)} glow={1} light={0.8} />
    </group>
  </>
);

export const actFin = (): Shot[] => [
  {
    id: "s16a", from: B.s16, to: FIN_CUT, look: "interior", bloom: 0.45, grade: G26,
    cam: [{ f: B.s16, pos: (f: number) => lerp3(POV_A.pos, POV_B.pos, ua(f)), look: (f: number) => lerp3(POV_A.look, POV_B.look, ua(f)), fov: 50 }],
    dof: { blur: 5, focus: POV_TAB.at },
    scene: ({ f }) => (
      <LivingRoom8 era="e26" tod="day">
        <group position={POV_TAB.at} quaternion={POV_TAB.q}>
          <Tablet8 pos={[0, 0, 0]} screen={screenAt(f)} glow={1} light={0.6} />
          <PovHands />
        </group>
      </LivingRoom8>
    ),
  },
  {
    id: "s16b", from: FIN_CUT, to: B.end, look: "interior", bloom: 0.5, grade: G26,
    cam: [{ f: FIN_CUT, pos: (f: number) => lerp3(B0.pos, LOOP_CAM.pos, ub(f)), look: (f: number) => lerp3(B0.look, LOOP_CAM.look, ub(f)), fov: (f: number) => B0.fov + (LOOP_CAM.fov - B0.fov) * ub(f) }],
    dof: { blur: 4, focus: DAD_FACE },
    scene: ({ f }) => (
      <LivingRoom8 era="e26" tod="day">
        <Dad26 f={f} />
      </LivingRoom8>
    ),
  },
];
void clamp01;
