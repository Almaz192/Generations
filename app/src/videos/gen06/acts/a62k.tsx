// Video 06 act file — agent B. s4 [B.s4, B.s5) "The potato? You took it from Mom's kitchen."
// The 1962 kitchen of video 05, dressed for Christmas (wreath, cards, lights, poinsettia, a potato bin on the left wall).
// Camera: one slow glide from the right side of the room toward the left wall (the range, Mom, the boy at the bin).
//   "The potato?"  the boy on tiptoe takes a potato from the bin (mischievous)
//   "took"         Mom at the range turns her head to him, one eyebrow up
//   "kitchen"      he stands proud with the potato wearing its plastic face (cut on action inside the shot)
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, glide } from "../../../engine/camera";
import type { CrowdPerson } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE } from "../eras";
import { People, lerp3 } from "./common";
import { pose, expr, eid, outf } from "../locations/b/castB";
import { KitchenXmas, XK } from "../locations/b/kitchenXmas";

const LIGHT = { boy: { gain: 0.98, tint: "#fff2e0" }, mom: { gain: 0.95, tint: "#ffe8cc" } };
const S4 = B.s4, S5 = B.s5;
const TURN = B.took - 5;                    // Mom looks over her shoulder just before "took"
const PROUD = B.kitchen - 10;               // the face is on the potato for "kitchen"

function people(f: number): CrowdPerson[] {
  const boy: CrowdPerson = f < PROUD
    ? { id: eid("kidBoomer"), outfit: outf("kid62"), variant: 0, pose: pose("grabPotato"), frame: f < TURN - 6 ? 0 : 1, expr: expr(f < TURN ? "mischievous" : "uhoh"), pos: XK.boy, seed: 1, shadow: 0.7, ...LIGHT.boy }
    : { id: eid("kidBoomer"), outfit: outf("kid62"), variant: 0, pose: pose("holdPotatoFace"), frame: f < PROUD + 10 ? 0 : 1, expr: expr("proud"), pos: XK.boy, seed: 1, shadow: 0.7, ...LIGHT.boy };
  // stoveTurn faces screen-left: flipped she stands with her back to the boy (screen-left), the pot on her right
  const mom: CrowdPerson = { id: eid("mom62"), outfit: outf("mom1962"), variant: 0, pose: pose("stoveTurn"), frame: f < TURN ? 0 : 1, expr: expr(f < TURN ? "neutral" : "judge"), flip: true, pos: XK.mom, seed: 2, shadow: 0.7, ...LIGHT.mom };
  return [mom, boy];
}

export const act62k = (): Shot[] => {
  const m0 = S4 + 2, m1 = S5 - 2;
  const P0: V3 = [2.3, 1.3, 0.3], L0: V3 = [-2.0, 0.95, 0.3];
  const P1: V3 = [1.45, 1.2, -0.02], L1: V3 = [-2.0, 1.0, 0.0];
  const bface: V3 = [XK.boy[0], 1.0, XK.boy[2]];
  return [{
    id: "s4", from: S4, to: S5, look: "interior", grade: ERA_GRADE.e62, bloom: 0.55,
    cam: [{ f: S4, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 50 }],
    dof: { blur: 5, focus: (f: number) => lerp3(bface, [XK.mom[0], 1.4, XK.mom[2]], 0.35 * glide((f - TURN) / 14)) },
    scene: ({ f }) => (<>
      <KitchenXmas />
      <People people={people(f)} shadow={0.6} />
    </>),
  }];
};
