// Video 08, act 2017 (Gen Z, a BOY): his bedroom at night, the bed under the window, our own DM app. Agent D.
//   s10 [886,978)  s10a: his face lit by the phone (886-930); s10b: the screen from the reader's side, "hey" typed (938-962)
//                  and sent at 970 (the camera glide goes on through s11a)
//   s11 [978,1057) s11a: "Seen" at 986 (screen close-up, until 1010); s11b: the window cycles night/day at 1010, 1027,
//                  1036, 1044 while he keeps checking (bedCheck variants, gloomier)
//   s12 [1057,1132) typing dots 1068, her "lol" at 1083 (ping), his stone face; slow push on face + screen in one frame
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { extraInfo } from "../../../engine/crowd";
import type { CrowdPerson } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { Bedroom8 } from "../locations/d0217/room17";
import { Phone8 } from "../locations/d0217/phone8";
import type { DmBeats } from "../locations/d0217/dm17";
import { anchorOf, cardAt, headOf, mixHex, smooth } from "../locations/d0217/util";
import { ScreenGlow } from "../../gen03/locations/screens";
import { People } from "./common";

const SEEN = 986;
/** the DM thread's beats (absolute frames); "hey" keys at 938 / 950 / 962, Send 970 ("hey" is voiced 969-973) */
export const DM: DmBeats = { k0: 938, k1: 962, send: 970, deliver: 976, seen: SEEN, days: B.s12, dots: 1068, reply: 1083 };
/** the window flips (frame -> day?) and the boy's "check again" beats */
export const FLIPS: [number, number][] = [[1010, 1], [1027, 0], [1036, 1], [1044, 0]];
export const PING = 1083;

/** night 0 .. day 1, with 5-frame ramps at the flips */
export const todAt = (f: number) => { let t = 0; for (const [fr, d] of FLIPS) { const u = smooth(fr - 2, fr + 3, f); t = t + (d - t) * u; } return t; };

const DUVET = "#5f7396";
const BOY: V3 = [0.9, 0.58, -1.95];                       // soles on the mattress, head in front of the window
const boy17 = (pose: "bedPhone" | "bedCheck", frame: number, expr: CrowdPerson["expr"], tod: number, extra: Partial<CrowdPerson> = {}): CrowdPerson => {
  const head = extraInfo("teenZ", pose, frame).head;
  return cardAt("teenZ", "pj17z", pose, frame, [head.cx, 500], BOY, {
    expr, colors: { blanket: DUVET }, shadow: 0.4,
    gain: 1.04, tint: mixHex("#ffeedd", "#fff2e0", tod), ...extra,
  });
};
const faceGlow = (p: CrowdPerson, on = 1, tod = 0) => {
  const ph = anchorOf(p, "phone");
  return ph ? <ScreenGlow screen={[ph[0], ph[1] + 0.04, ph[2] + 0.12]} face={headOf(p)} color="#ffd9b8" intensity={0.05 * on * (1 - 0.8 * tod)} distance={2} wash={0.22 * on * (1 - 0.7 * tod)} radius={0.22} /> : null;
};

export const act17 = (): Shot[] => {
  const S11B = FLIPS[0][0];                               // 1010: the cut into the wide room is the first "day"
  // POV phone (screen toward us, the holder's hand behind it): one camera glide through s10b + s11a
  const PH: V3 = [0.9, 1.12, -1.35];
  const povCam = [
    { f: B.s10 + 44, pos: [0.93, 1.12, -0.78] as V3, look: [0.9, 1.1, -1.35] as V3, fov: 36 },
    { f: B.s10 + 50, dur: 74, pos: [0.92, 1.12, -0.92] as V3, look: [0.9, 1.12, -1.35] as V3, fov: 36 },
  ];
  const povScene = (f: number) => (<>
    <Bedroom8 tod={0} />
    <Phone8 pos={PH} rot={[-0.1, 0, 0.03]} scale={1.7} beats={DM} boyHand handTint="#e6dcd6" gain={1.1} />
  </>);
  const s10a = B.s10, s10b = B.s10 + 44;
  return [
    {
      id: "s10a", from: s10a, to: s10b, xfade: ERA_XFADE, look: "interior", grade: eraGradeIn("e17", "e02", B.s10), bloom: 0.7,
      cam: [{ f: s10a, pos: [0.9, 1.3, 1.0], look: [0.9, 1.2, -1.95], fov: 40 }, { f: s10a + 3, dur: 40, pos: [0.9, 1.28, 0.6], look: [0.9, 1.2, -1.95], fov: 40 }],
      dof: { blur: 6, focus: [0.9, 1.3, -1.95] },
      scene: ({ f }) => {
        const p = boy17("bedPhone", Math.floor(f / 4) % 2, f < s10a + 20 ? "hopeful" : "hopeful", 0);
        return (<><Bedroom8 tod={0} /><People people={[p]} />{faceGlow(p)}</>);
      },
    },
    {
      id: "s10b", from: s10b, to: B.s11, look: "interior", grade: ERA_GRADE.e17, bloom: 0.7,
      cam: povCam, dof: { blur: 12, focus: PH },
      scene: ({ f }) => povScene(f),
    },
    {
      id: "s11a", from: B.s11, to: S11B, look: "interior", grade: ERA_GRADE.e17, bloom: 0.7,
      cam: povCam, dof: { blur: 12, focus: PH },
      scene: ({ f }) => povScene(f),
    },
    {
      id: "s11b", from: S11B, to: B.s12, look: "interior", grade: ERA_GRADE.e17, bloom: 0.6,
      cam: [{ f: S11B, pos: [0.9, 1.3, 1.6], look: [0.9, 1.15, -2.0], fov: 46, push: 0.03 }],
      dof: { blur: 4, focus: [0.9, 1.3, -1.95] },
      scene: ({ f }) => {
        const tod = todAt(f);
        const k = f >= 1044 ? 3 : f >= 1036 ? 2 : f >= 1025 ? 1 : 0;
        const pose: ["bedCheck", number, CrowdPerson["expr"]][] = [["bedCheck", 0, "tired"], ["bedCheck", 1, "sad"], ["bedCheck", 2, "sad"], ["bedCheck", 0, "deadpan"]];
        const [ps, fr, ex] = pose[k];
        const p = boy17(ps, fr, ex, tod);
        return (<><Bedroom8 tod={tod} /><People people={[p]} />{fr !== 1 ? faceGlow(p, 0.8, tod) : null}</>);
      },
    },
    {
      id: "s12", from: B.s12, to: B.s13, look: "interior", grade: ERA_GRADE.e17, bloom: 0.7,
      cam: [{ f: B.s12, pos: [0.9, 1.3, 0.95], look: [0.9, 1.14, -1.95], fov: 38 }, { f: B.s12 + 6, dur: 66, pos: [0.9, 1.2, 0.4], look: [0.9, 1.12, -1.95], fov: 38 }],
      dof: { blur: 5, focus: [0.9, 1.2, -1.95] },
      scene: ({ f }) => {
        const expr: CrowdPerson["expr"] = f < PING ? "sad" : f < PING + 10 ? "hopeful" : "stone";
        const p = boy17("bedPhone", 0, expr, 0);
        const ph = anchorOf(p, "phone") ?? [0.9, 0.96, -1.95];
        return (<>
          <Bedroom8 tod={0} />
          <People people={[p]} />
          <Phone8 pos={[ph[0], ph[1], ph[2] + 0.09]} rot={[0, 0, 0.05]} scale={2.8} beats={DM} spill={0.6} />
          {faceGlow(p)}
        </>);
      },
    },
  ];
};
