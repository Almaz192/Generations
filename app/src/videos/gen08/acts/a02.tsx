// Video 08, act 2002 (Millennials): the family room (kitchen behind, the beige family PC in front). Agent D.
//   s7  [608,724)  over the screen -> his face: he types "do u wanna go out sometime?" in our chat app (frames 628-698)
//   s8  [724,796)  low pass along the cable: tower -> modem (lights blink) -> the phone wall jack
//   s9  [796,886)  one composition: Mom (kitchen, behind) picks up the phone at 814; the screen dies at 872; his despair
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { Family02, MOM02, MOM_LIGHT } from "../locations/d0217/room02";
import { D02, DESK_Y, monScreen } from "../locations/d0217/pc02";
import type { ChatBeats } from "../locations/d0217/chat02";
import { cardAt, headOf, pts, smooth } from "../locations/d0217/util";
import { People } from "./common";

/** the chat's beats (absolute frames): typing 628-698 (laptop typing sound ~625-699), Send, the line dies */
export const CHAT: ChatBeats = { type0: 628, type1: 698, send: 806, dead: 872 };
export const MOM_PICKUP = 814;                  // "picked" (the kitchen phone leaves its base)
export const MODEM_FROM = 726;                  // the dial-up screech

const BOY_LIGHT = { gain: 1.0, tint: "#dfe6ff" };
const boyAt = (pose: "typeCRT" | "despairCRT", frame: number, expr: CrowdPerson["expr"], look = -0.5): CrowdPerson =>
  cardAt("teenMill", "teen02", pose, frame, pts("teenMill", pose, frame).desk, [D02.boy[0], DESK_Y, D02.boy[2]], { expr, look, ...BOY_LIGHT });
const boyFace = (): V3 => headOf(boyAt("typeCRT", 0, "hopeful"));

/** him at the computer: typing while the letters come, hopeful; Send; waits; at the crash he sinks into despair */
function boy(f: number): CrowdPerson {
  if (f >= CHAT.dead + 3) return boyAt("despairCRT", cycleFrame(f - CHAT.dead, 2, 14), f < CHAT.dead + 12 ? "shock" : "despair", 0);
  if (f >= CHAT.dead) return boyAt("typeCRT", 0, "shock", 0);
  const typing = (f >= CHAT.type0 && f < CHAT.type1 + 4) || (f >= CHAT.send - 2 && f < CHAT.send + 3);
  const expr = f >= CHAT.send ? (f > CHAT.send + 30 ? "nervous" : "hopeful") : "hopeful";
  return boyAt("typeCRT", typing ? cycleFrame(f, 2, 3) : 0, expr);
}
/** Mom: stands at the peninsula until "picked", then the handset is at her ear and she chats */
function mom(f: number): CrowdPerson {
  const base = { id: "mom02" as const, outfit: "mom2002" as const, pos: MOM02, gain: MOM_LIGHT.gain, tint: MOM_LIGHT.tint, shadow: 0.5, variant: 0, seed: 1 };
  if (f < MOM_PICKUP - 2) return { ...base, pose: "stand", frame: 0, expr: "happy" };
  return { ...base, pose: "phoneEarChat", frame: cycleFrame(f, 2, 16), expr: "chatty" };
}

export const act02 = (): Shot[] => {
  // wide start: the screen (about half the frame) AND his whole face are in frame from the first frame, so nothing is cut
  // by the edge; then a slow push-in toward him
  const s7a: V3 = [1.12, 1.2, 3.45], s7aL: V3 = [1.08, 1.04, 1.1];
  const s7b: V3 = [1.16, 1.32, 3.1], s7bL: V3 = [1.14, 1.24, 1.0];
  return [
    {
      id: "s7", from: B.s7, to: B.s8, xfade: ERA_XFADE, look: "interior", grade: eraGradeIn("e02", "e86", B.s7), bloom: 0.6,
      cam: [{ f: B.s7, pos: s7a, look: s7aL, fov: 40 }, { f: B.s7 + 30, dur: 80, pos: s7b, look: s7bL, fov: 40 }],
      dof: { blur: 5, focus: (f: number) => { const u = smooth(B.s7 + 30, B.s7 + 110, f), a = monScreen(), b = boyFace(); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] as V3; } },
      scene: ({ f }) => (<>
        <Family02 f={f} beats={CHAT} face={boyFace()} modemBlink="idle" handset dome={0.75} />
        <People people={[boy(f)]} />
      </>),
    },
    {
      id: "s8", from: B.s8, to: B.s9, look: "interior", grade: ERA_GRADE.e02, bloom: 0.6,
      cam: [{ f: B.s8, pos: [1.8, 0.78, 2.75], look: [2.25, 0.34, 1.15], fov: 50 }, { f: B.s8 + 4, dur: 66, pos: [1.98, 0.74, 2.6], look: [2.62, 0.42, 0.9], fov: 50 }],
      dof: { blur: 7, focus: (f: number) => { const u = smooth(B.s8 + 6, B.s9 - 6, f); return [2.3 + 0.3 * u, 0.15 + 0.1 * u, 1.35 - 0.3 * u] as V3; } },
      scene: ({ f }) => (<>
        <Family02 f={f} beats={CHAT} face={boyFace()} modemBlink="busy" handset dome={0.75} />
      </>),
    },
    {
      id: "s9", from: B.s9, to: B.s10, look: "interior", grade: ERA_GRADE.e02, bloom: 0.6,
      cam: [{ f: B.s9, pos: [1.08, 1.32, 3.45], look: [1.08, 1.1, 0.3], fov: 46, push: 0.08 }],
      dof: { blur: 8, focus: (f: number) => { const u = smooth(B.s9 + 34, B.s9 + 66, f), b = boyFace(); return [MOM02[0] + (b[0] - MOM02[0]) * u, 1.3 + (b[1] - 1.3) * u, MOM02[2] + (b[2] - MOM02[2]) * u] as V3; } },
      scene: ({ f }) => (<>
        <Family02 f={f} beats={CHAT} face={boyFace()} modemBlink={f >= CHAT.dead ? "dead" : "idle"} handset={f < MOM_PICKUP - 2} dome={0.8} />
        <People people={[boy(f), mom(f)]} />
      </>),
    },
  ];
};
