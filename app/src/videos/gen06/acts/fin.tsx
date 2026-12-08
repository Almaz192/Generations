// Video 06 act file — owner: agent A. s17 [B.s17, B.end): "So Grandpa gave him a potato."
//   Christmas morning 2026 by the tree. s17a: Alpha stands on the rug holding Grandpa's just-unwrapped gift at his belly:
//   the open box (torn paper at his feet) with THE 3D POTATO-FACE (the hook's model) standing in the tissue. Alpha is
//   confused, then awkward; Grandpa (our Boomer, ~70, red cardigan) beside him, palms up toward the gift, proud. One slow
//   push-in. s17b (on "potato"): long-lens close-up, the 3D potato the hero (~30% of the frame width, as in the hook's
//   first frame), his awkward face above it, held to the end. All heads stay below the label zone (y >= 430 of 1920), so
//   the potato's eye line sits lower than in the hook (~1320 instead of ~620).
// Sound events (for the mix): gift-wrap rip + tissue rustle at B.s17 (he has just torn it open), Grandpa's proud
// "hm!" around B.grandpa2 + 4, the close-up hit at POT_CUT.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide } from "../../../engine/camera";
import { Card, mpuOf } from "../../../engine/cast";
import { B } from "../timeline";
import { ERA_GRADE } from "../eras";
import { LivingRoom, LIVING_MARKS, OpenGiftBox, WrapScraps, aPose, aExpr, INK_ANCHORS } from "../locations/living";
import { lerp3, keyAt } from "./common";

const G26 = ERA_GRADE.e26;
export const POT_CUT = B.potato3 - 4;
const LIGHT = LIVING_MARKS.light.morning;

// Alpha (giftPotato: standing, the potato-face held in both hands at the belly) on the rug in front of the tree;
// Grandpa (giveGift: palms up toward him, proud) beside him, a step back; the empty gift box + torn paper at Alpha's feet
const ALPHA_S = 0.78, A_MPU = mpuOf("alpha", undefined, ALPHA_S);
const A_POSE = aPose("alpha", "giftPotato", "default");
const ALPHA: V3 = [0.62, 0, -0.72];
const POT = INK_ANCHORS("alpha", A_POSE).potato ?? [148, 410];
const POTATO_PT: V3 = [ALPHA[0] + (POT[0] - 150) * A_MPU, (500 - POT[1]) * A_MPU, ALPHA[2]];
const ALPHA_FACE: V3 = [ALPHA[0], (500 - 289) * A_MPU, ALPHA[2]];
const G_POSE = aPose("boomer", "giveGift", "proud");
const GRANDPA: V3 = [0.98, 0, -1.12];
const SWEATER = { top: "#b8322e", tee: "#f3ead6" };
// the gift box held at his belly (3D, in front of the card; its back 1 cm off the card plane): narrow, so his drawn hands
// show at its sides; the tissue high, the 3D potato standing in it (its eyes ~0.52 m, under his chin); it hides the
// pose's drawn potato
const HB = { size: [0.22, 0.2, 0.18] as V3, y: 0.214, potato: 1.6 };
const HELD: V3 = [POTATO_PT[0] - 0.002, HB.y, ALPHA[2] + 0.01 + HB.size[2] / 2];
const HELD_FILL = (0.354 - HB.y + 0.012 * HB.potato) / HB.size[1];
const POT_EYES: V3 = [HELD[0], 0.354 + 0.104 * HB.potato, HELD[2] + 0.01 + 0.04 * HB.potato];

// s17a: one slow push on the two-shot
const F0 = B.s17 + 1, F1 = POT_CUT;
const u = (f: number) => glide((f - F0) / (F1 - F0));
const PA: V3 = [0.05, 1.0, 1.9], PB: V3 = [0.13, 0.98, 1.65];
const LA: V3 = [0.82, 0.87, -0.9], LB: V3 = [0.82, 0.85, -0.9];
// s17b: the 3D potato-face (and Alpha's face above it) on a long lens, held to the end with a hair of push; his head top
// stays at y >= 430 (label zone)
const QA: V3 = [HELD[0] + 0.1, 0.75, ALPHA[2] + 1.96], QB: V3 = [HELD[0] + 0.1, 0.75, ALPHA[2] + 1.88];
const QL: V3 = [HELD[0] + 0.01, 0.69, ALPHA[2]];

const Scene17: React.FC<{ f: number }> = ({ f }) => (
  <LivingRoom era="e26" tod="morning" potato={false} cookies={false} coffee={false} gifts={[0, 2, 4, 5, 6, 7]}>
    <OpenGiftBox era="e26" pos={HELD} size={HB.size} paper={1} ribbon="#a8463a" tissueColor="#eef0ec" lid="none" potato potatoScale={HB.potato} fill={HELD_FILL} />
    <WrapScraps era="e26" pos={[ALPHA[0] - 0.05, 0.006, ALPHA[2] + 0.3]} spread={0.3} n={7} papers={[1, 2]} bow="#a8463a" seed={7} />
    <Card gen="alpha" pose={A_POSE} expr={keyAt<string>(f, [[0, aExpr("confused", "neutral")], [B.grandpa2 + 8, aExpr("awkwardSilent", "awkward")]])}
      scale={ALPHA_S} pos={ALPHA} gain={LIGHT.gain} tint={LIGHT.tint} />
    <Card gen="boomer" pose={G_POSE} expr={aExpr("proud", "happy")} colors={SWEATER} pos={GRANDPA} gain={LIGHT.gain} tint={LIGHT.tint} />
  </LivingRoom>
);

export const actFin = (): Shot[] => [
  {
    id: "s17a", from: B.s17, to: POT_CUT, look: "interior", bloom: 0.5, grade: G26,
    cam: [{ f: B.s17, pos: (f: number) => lerp3(PA, PB, u(f)), look: (f: number) => lerp3(LA, LB, u(f)), fov: 48 }],
    dof: { blur: 5, focus: lerp3(ALPHA_FACE, POT_EYES, 0.4) },
    scene: ({ f }) => <Scene17 f={f} />,
  },
  {
    id: "s17b", from: POT_CUT, to: B.end, look: "interior", bloom: 0.5, grade: G26,
    cam: [{ f: POT_CUT, pos: (f: number) => lerp3(QA, QB, glide((f - POT_CUT) / (B.end - POT_CUT))), look: QL, fov: 30 }],
    dof: { blur: 10, focus: POT_EYES },
    scene: ({ f }) => <Scene17 f={f} />,
  },
];
