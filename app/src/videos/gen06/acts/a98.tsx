// Video 06 act file — owner: agent C (only writer). 1998, Millennials: "In 1998, Millennials begged for a Furby, a furry robot that
// talked, blinked, and learned new words. It woke them up at three a.m. And it had no off switch."
// Contract: act98() tiles [B.s7, B.s10) with the beats of timeline.ts.
//   s7a  682  era change (e81 -> e98): Christmas morning 1998, the living room by the tree; low on the rug, the gift box in front
//             of the Millennial boy (kneeling, begging, then joy); on "Furby" the lid flips up and OUR furry robot rises out of it
//   s7b  774  cut on action: he holds the toy up, it "talks" (beak + sound arcs) on "talked" and blinks on "blinked"; slow push that
//             glides from the toy up to his face on "learned"; overjoyed
//   s8   883  (v2, owner 2026-12-07) his 1998 bedroom, bedtime lamp: the toy chatters non-stop in his hands (beak, sound arcs); he is fed up,
//             turns it over and searches the fur: on "switch" its back is toward us: a battery door with ONE screw, no switch
//   s9   969  close on his hands and face: the screwdriver unscrews the door (977-1010), the door pops off and the batteries drop on "screwdriver"
//             (1015); the toy goes quiet, turns to face him, its eyes droop shut; relief
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Crowd } from "../../../engine/crowd";
import type { CrowdPerson, ExtraExpr, ExtraPose } from "../../../engine/crowd";
import { EXTRA_EXPRS, EXTRA_POSES, extraMpu } from "../../../engine/crowd";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { clamp01, keyAt, ramp } from "./common";
import { Living98 } from "../locations/c98/living98";
import { LIVING_MARKS as LM } from "../locations/living/layout";
import { Bedroom98 } from "../locations/c98/bedroom98";
import { BEDROOM98, BED98 } from "../locations/c98/layout98";
import { PaperScraps, Gift, ToyBox, Screwdriver, Battery, Fist, CupHand } from "../locations/c98/props98";
import { FuzzToy } from "../locations/c98/toy";
import { anchorsOf, cardPtFront } from "../locations/c98/cardmath";

const at = T.at;
const sh = (id: string, from: number, to: number, rest: Omit<Shot, "id" | "from" | "to">): Shot => ({ id, from, to, look: "interior", grade: ERA_GRADE.e98, bloom: 0.6, ...rest });
/** a pose / expression once cast6 has drawn it, else the stand-in */
const pose = (want: string, standIn: ExtraPose): ExtraPose => (EXTRA_POSES.includes(want as ExtraPose) ? (want as ExtraPose) : standIn);
const ex = (want: string, standIn: ExtraExpr): ExtraExpr => (EXTRA_EXPRS.includes(want as ExtraExpr) ? (want as ExtraExpr) : standIn);

const ID = "kidMill" as const;
const MPU = extraMpu(ID);
const OUTFIT = "xmasPJ" as const;
const BLANKET = "#34548e";

// ---------------------------------------------------------------- beats (frames from the voice)
const T_LID = B.furby - 14, T_LID1 = B.furby + 2;                  // the lid flips up
const T_RISE0 = B.furby - 4, T_RISE1 = B.furby + 14;                // the toy rises
const T_S7B = B.furby + 12;                                         // cut: he holds it up
const T_TALK = B.talked - 1, T_TALK1 = B.blinked + 1;               // beak chatter on "talked"
const T_BLINK = B.blinked;                                          // lids shut on "blinked"
const T_LEARN = at("learned");
const T_REASON = B.reason, T_SWITCH = B.switch;                     // s8: "for some reason" / "switch"
const T_SHUT = B.shut, T_SCREW = B.screwdriver;                     // s9: "shut it up" / "screwdriver"

/** the beak of the toy while it talks: open / shut every ~3 frames inside [a, b) */
const chatter = (f: number, a: number, b: number) => (f >= a && f < b ? (Math.floor((f - a) / 3) % 2 === 0 ? 1 : 0.15) : 0);
/** eyelid of the toy: 4-frame blinks at the given frames (1 = shut) */
const shutAt = (f: number, starts: number[]) => starts.some((s) => f - s >= 0 && f - s < 4);

// ================================================================ s7: Christmas morning, the box
const SPOT = LM.rugTree;                                            // the kid's spot on the rug by the tree (soles)
const KID7: V3 = [SPOT[0], 0, SPOT[2]];
const BOX7: V3 = [SPOT[0] - 0.3, 0, SPOT[2] + 0.5];
const KID_L7 = { gain: 1.0, tint: "#fff1e2" };
function kid7(f: number, p: ExtraPose, expr: ExtraExpr, frame = 0): CrowdPerson {
  const blink = (f % 77 > 73) ? 1 : undefined;
  return { id: ID, outfit: OUTFIT, variant: 0, pose: p, frame, expr, pos: KID7, seed: 5, blink, gain: KID_L7.gain, tint: KID_L7.tint };
}
const FH = (d: number, fov: number) => 2 * d * Math.tan((fov / 2) * Math.PI / 180);          // frame height at distance d
const mid = (a: number, b: number, u: number) => a + (b - a) * u;

export function act98(): Shot[] {
  // ---- s7a camera: pulled back and level: the begging boy stands behind the box, the lid flips up in front of him
  const c7a = { f: B.s7, pos: dolly([1.55, 0.95, 2.55], [1.3, 0.9, 2.2], B.s7, T_S7B), look: dolly([0.62, 0.9, -0.5], [0.64, 0.92, -0.55], B.s7, T_S7B), fov: 42 };
  // ---- s7b camera: medium on the kneeling kid + the toy at his chest; push in, the look glides from the toy up to his face on "learned"
  const A7 = anchorsOf(ID, "unboxToy", 0);
  const faceY = (500 - A7.head.cy) * MPU, toyY = (500 - (A7.pts.toy ?? [150, 352])[1]) * MPU;
  const e7b = (f: number) => ease.inOut(clamp01((f - T_LEARN + 8) / 40));
  const d0 = 3.4, d1 = 2.8;
  const lookToy: V3 = [KID7[0], (faceY + toyY) / 2 - 0.02 * FH(d0, 38), KID7[2]], lookFace: V3 = [KID7[0], faceY - 0.1 * FH(d1, 38), KID7[2]];
  const c7b = {
    f: T_S7B,
    pos: dolly([KID7[0] + 0.55, lookToy[1] + 0.05, KID7[2] + d0], [KID7[0] + 0.3, lookFace[1] + 0.02, KID7[2] + d1], T_S7B, B.s8),
    look: (f: number): V3 => { const u = e7b(f); return [mid(lookToy[0], lookFace[0], u), mid(lookToy[1], lookFace[1], u), mid(lookToy[2], lookFace[2], u)]; },
    fov: 38,
  };

  // ---- s8 / s9 stage: his bed at bedtime lamp, he kneels on the mattress (s8) / sits up (s9); the toy, screwdriver, batteries are 3D
  const L8 = BEDROOM98.lie;
  const TS = 0.34;                                                   // toy size (m per unit)
  const KID8: V3 = [1.75, L8[1], L8[2]];
  const A8 = anchorsOf(ID, "holdChest", 0);
  const c8 = { f: B.s8, pos: dolly([KID8[0] + 0.85, 1.5, KID8[2] + 2.5], [KID8[0] + 0.45, 1.46, KID8[2] + 2.0], B.s8, B.s9), look: dolly([KID8[0] - 0.02, 1.45, KID8[2]], [KID8[0] - 0.02, 1.43, KID8[2]], B.s8, B.s9), fov: 40 };
  const kid8 = (f: number): CrowdPerson => ({
    id: ID, outfit: OUTFIT, variant: 0, pose: "holdChest" as ExtraPose, frame: 0, expr: keyAt(f, [[0, "judge"], [T_REASON + 8, "frustrated"], [T_SWITCH - 10, "angry"], [T_SWITCH + 6, "tired"]] as [number, ExtraExpr][]),
    pos: KID8, seed: 5, blink: (f % 61 > 57) ? 1 : undefined, gain: BEDROOM98.lightNL.gain, tint: BEDROOM98.lightNL.tint, colors: { blanket: BLANKET },
  });
  const KID9: V3 = [1.85, L8[1], L8[2] + 0.02];
  const A9 = anchorsOf(ID, "holdBackEmpty", 0);
  const c9a = { f: B.s9, pos: dolly([KID9[0] + 0.7, 1.28, KID9[2] + 2.5], [KID9[0] + 0.35, 1.2, KID9[2] + 1.95], B.s9, B.s10), look: dolly([KID9[0] - 0.12, 1.08, KID9[2]], [KID9[0] - 0.12, 1.06, KID9[2]], B.s9, B.s10), fov: 40 };
  /** a point of the toy's own frame (feet at its origin, front +z) in the world */
  const tw = (P: V3, ry: number, l: V3): V3 => [P[0] + (l[0] * Math.cos(ry) + l[2] * Math.sin(ry)) * TS, P[1] + l[1] * TS, P[2] + (-l[0] * Math.sin(ry) + l[2] * Math.cos(ry)) * TS];
  const yawTo = (cam: V3, c: V3) => Math.atan2(cam[0] - c[0], cam[2] - c[2]);

  return [
    // ---------------------------------------------------------------- s7a: the box, the begging, the lid flips up
    sh("s7", B.s7, T_S7B, {
      xfade: ERA_XFADE, grade: eraGradeIn("e98", "e81", B.s7), bloom: 0.7,
      cam: [c7a], dof: { blur: 7, focus: (f: number): V3 => (f < T_RISE0 ? BOX7.map((v, i) => (i === 1 ? 0.3 : v)) as V3 : [KID7[0], 0.8, KID7[2]]) },
      scene: ({ f }) => {
        const lid = ramp(f, T_LID, T_LID1), rise = 0.42 * ramp(f, T_RISE0, T_RISE1);
        const expr = keyAt(f, [[0, ex("plead", "neutral")], [B.furby - 18, ex("gape", "shock")], [B.furby, "happy"]] as [number, ExtraExpr][]);
        return (<>
          <Living98 />
          <PaperScraps center={[BOX7[0] - 0.15, 0, BOX7[2] + 0.1]} spread={0.75} n={10} seed={3} />
          <ToyBox pos={BOX7} rotY={0.1} lid={lid} rise={rise} toy={f >= T_RISE0 - 2 ? { blink: f < T_RISE0 + 8 ? 1 - ramp(f, T_RISE0 + 2, T_RISE0 + 8) : 0, wiggle: 0.05 * Math.sin(f * 0.9) * lid } : null} />
          <Gift pos={[BOX7[0] + 0.62, 0, BOX7[2] - 0.35]} kind="green" rotY={0.5} />
          <Crowd people={[kid7(f, pose("beg", "stand"), expr)]} maxNear={4} shadow={0.7} cull={false} />
        </>);
      },
    }),
    // ---------------------------------------------------------------- s7b: the toy talks and blinks; push to his face
    sh("s7b", T_S7B, B.s8, {
      bloom: 0.7,
      cam: [c7b], dof: { blur: 7, focus: (f: number): V3 => (f < T_LEARN - 8 ? [KID7[0], toyY, KID7[2] + 0.1] : lookFace) },
      scene: ({ f }) => {
        const beak = f >= T_LEARN + 2 && f < B.s8 ? chatter(f, T_LEARN + 2, B.s8) > 0.5 : chatter(f, T_TALK, T_TALK1 + 3) > 0.5;
        const shut = shutAt(f, [T_BLINK, T_LEARN + 14]);
        const frame = (beak ? 1 : 0) + (shut ? 2 : 0);
        const expr = keyAt(f, [[0, "happy"], [T_BLINK + 4, "grin"], [T_LEARN, ex("gape", "shock")], [T_LEARN + 8, "grin"]] as [number, ExtraExpr][]);
        return (<>
          <Living98 />
          <PaperScraps center={[KID7[0] - 0.4, 0, KID7[2] + 0.55]} spread={0.7} n={9} seed={5} />
          <Gift pos={[KID7[0] + 0.55, 0, KID7[2] + 0.3]} kind="red" size={[0.28, 0.2, 0.22]} rotY={0.3} />
          <Crowd people={[kid7(f, pose("unboxToy", "stand"), expr, frame)]} maxNear={4} shadow={0.7} cull={false} />
        </>);
      },
    }),
    // ---------------------------------------------------------------- s8: the toy will not stop talking; he turns it over: no switch
    sh("s8", B.s8, B.s9, {
      bloom: 0.8,
      cam: [c8], dof: { blur: 8, focus: (f: number): V3 => [KID8[0], 1.3, KID8[2] + 0.2] },
      scene: ({ f, cam }) => {
        const spin = Math.PI * ease.inOut(clamp01((f - (T_SWITCH - 28)) / 24));             // 921 -> 945: turned around, back to us on "switch"
        const shake = f < T_SWITCH - 28 ? (f > T_REASON - 2 ? 0.1 * Math.sin(f * 1.1) * Math.min(1, (f - T_REASON + 2) / 6) : 0) : (spin < Math.PI * 0.98 ? 0.14 * Math.sin(f * 0.9) : 0);
        const beakOn = f < T_SWITCH - 6;
        const talk = chatter(f, B.s8, T_SWITCH - 6);
        const c = cardPtFront(KID8, cam.pos, [A8.pts.toy?.[0] ?? 150, (A8.pts.toy?.[1] ?? 352) + 16], MPU, 0.16);
        const ry = yawTo(cam.pos, c) + spin;
        const lift = 0.05 * ease.inOut(clamp01((f - (T_SWITCH - 6)) / 14));                  // lifts it toward us to show the back
        const P: V3 = [c[0], c[1] - 0.58 * TS + lift, c[2]];
        const hy = (A8.pts.toy?.[1] ?? 352) + 12, hx = 0.2 / MPU;                              // his hands: at the toy's flanks, lifting with it
        const hL = cardPtFront(KID8, cam.pos, [150 - hx, hy], MPU, 0.2), hR = cardPtFront(KID8, cam.pos, [150 + hx, hy], MPU, 0.2);
        hL[1] += lift; hR[1] += lift;
        return (<>
          <Bedroom98 clock="12:00" clockOn={0} nightLight={1} toy={null} starGlow={0.4} moon={0.7} rigOverrides={{ keyColor: "#ffd2a0", keyI: 0.45 }} />
          <Crowd people={[kid8(f)]} maxNear={4} shadow={0.5} cull={false} />
          <CupHand pos={hL} side={-1} />
          <CupHand pos={hR} side={1} />
          <FuzzToy pos={P} rotY={ry} size={TS} back lift={0.45} beak={beakOn ? talk : 0} sound={beakOn && talk > 0.5 ? 1 : 0} wiggle={shake} cavBats />
        </>);
      },
    }),
    // ---------------------------------------------------------------- s9: the screwdriver; door off, batteries out, silence
    sh("s9", B.s9, B.s10, {
      bloom: 0.8,
      cam: [c9a], dof: { blur: 8, focus: (f: number): V3 => [KID9[0] + 0.02, 1.1, KID9[2] + 0.2] },
      scene: ({ f, cam }) => {
        const u = clamp01((f - T_SHUT) / (1011 - T_SHUT));                                   // unscrewing 977 -> 1011
        const screwOut = ease.inOut(u);
        const doorOff = 2 * clamp01((f - 1011) / 16);                                        // the door pops off 1011 -> 1027 and drops away
        const dead = f >= T_SCREW;                                                            // batteries out: silence
        const turn = Math.PI * (1 - ease.inOut(clamp01((f - (T_SCREW + 8)) / 14)));            // turns the toy to face him 1023 -> 1037 (pi = back to us)
        const c = cardPtFront(KID9, cam.pos, [110, 440], MPU, 0.16);
        const ry = yawTo(cam.pos, c) + turn;
        const P: V3 = [c[0], c[1] - 0.58 * TS, c[2]];
        const buzz = dead ? 0 : 0.05 * Math.sin(f * 2.3);
        const hand = cardPtFront(KID9, cam.pos, A9.pts.screwdriver ?? [195, 439], MPU, 0.16);
        // the tip rides on the screw (it backs out as the screw lifts) while the fist stays over his drawn hand; after the door pops
        // off (1011-1023) the arm lifts and the tip swings up and away about the fist
        const screw = tw(P, yawTo(cam.pos, c) + Math.PI, [0.12, 0.44, -0.51 - 0.07 * screwOut]);
        const spin = screwOut * Math.PI * 6 + 0.12 * Math.sin(f * 0.9);
        const away = ease.inOut(clamp01((f - 1011) / 12));
        const wob = 0.012 * Math.sin(spin * 2) * (1 - away);                                 // the wrist works a little with each turn
        const grip: V3 = [hand[0], hand[1] + wob, hand[2]];
        const dist = Math.hypot(screw[0] - grip[0], screw[1] - grip[1], screw[2] - grip[2]);
        const sdScale = Math.min(3.4, Math.max(1.4, dist / 0.1345));
        let dir: V3 = [(screw[0] - grip[0]) / dist, (screw[1] - grip[1]) / dist, (screw[2] - grip[2]) / dist];
        const th = 0.4 * away, ct = Math.cos(th), st = Math.sin(th);                         // swing up about the fist (camera-plane rotation)
        dir = [dir[0] * ct - dir[1] * st, dir[0] * st + dir[1] * ct, dir[2]];
        const tip: V3 = [grip[0] + dir[0] * 0.1345 * sdScale, grip[1] + dir[1] * 0.1345 * sdScale, grip[2] + dir[2] * 0.1345 * sdScale];
        // batteries: two AAs tumble out of the bay on "screwdriver", bounce once on the blanket and settle
        const tb = (f - T_SCREW) / 30, bay = tw(P, yawTo(cam.pos, c) + Math.PI, [0, 0.34, -0.55]);
        const floor = KID9[1] + 0.13;
        const fall = (t: number, k: number): { y: number; rot: number } => {
          if (t < 0) return { y: bay[1], rot: 0 };
          const g = 9.8, t1 = Math.sqrt(2 * Math.max(0.01, bay[1] - floor) / g);
          if (t < t1) return { y: bay[1] - 0.5 * g * t * t, rot: t * 9 * k };
          const t2 = t - t1, v = 0.3 * g * t1, tu = 2 * v / g;                               // one small bounce
          if (t2 < tu) return { y: floor + v * t2 - 0.5 * g * t2 * t2, rot: t1 * 9 * k + t2 * 5 * k };
          return { y: floor, rot: Math.PI / 2 };
        };
        const b0 = fall(tb, 1), b1 = fall(tb - 0.04, -1.3);
        const expr = keyAt(f, [[0, ex("focus", "determined")], [T_SCREW - 6, ex("worried", "uhoh")], [T_SCREW + 8, ex("relief", "happy")]] as [number, ExtraExpr][]);
        return (<>
          <Bedroom98 clock="12:00" clockOn={0} nightLight={1} toy={null} starGlow={0.4} moon={0.7} rigOverrides={{ keyColor: "#ffd2a0", keyI: 0.45 }} />
          <Crowd people={[{ id: ID, outfit: OUTFIT, variant: 0, pose: "holdBackEmpty" as ExtraPose, frame: 0, expr, pos: KID9, seed: 5, blink: (f % 67 > 63) ? 1 : undefined, gain: BEDROOM98.lightNL.gain, tint: BEDROOM98.lightNL.tint, colors: { blanket: BLANKET } }]} maxNear={4} shadow={0.5} cull={false} />
          <FuzzToy pos={P} rotY={ry} size={TS} lift={0.45} back screwOut={screwOut} doorOff={doorOff} cavBats={tb < 0} wiggle={buzz} blink={dead ? ease.inOut(clamp01((f - (T_SCREW + 14)) / 14)) : 0} beak={0} sound={0} />
          <Screwdriver tip={tip} from={grip} spin={spin} scale={sdScale} />
          <Fist pos={grip} dir={dir} s={sdScale} />
          {tb >= 0 && tb < 4 ? <>
            <Battery pos={[bay[0] - 0.03, b0.y, bay[2]]} rot={[0, 0, b0.rot]} scale={1.5} />
            <Battery pos={[bay[0] + 0.04, b1.y, bay[2] + 0.02]} rot={[0.3, 0, b1.rot]} scale={1.5} />
          </> : null}
        </>);
      },
    }),
  ];
}
void BED98;
