// Video 07 act file — owner: agent A. 1962 in the bedroom [B.b1, B.b4): "Boomers held the thermometer up to a hot light
// bulb… just a little too long. A hundred and eight degrees. Mom checked if they were still breathing…"
//   b1  [B.b1, B.b2)   the 1962 room (the hook's 2026 dissolves into it, same framing): kidBoomer sits up in bed and holds
//       the glass thermometer up to the bare bulb of the bedside lamp (warm glow on his face), a sly glance at the door
//       (screen-right), back to the thermometer. Slow glide in toward the bed + lamp.
//   b2  [B.b2, CUT2)   close insert: the thermometer by the glowing bulb, his hand on it; the silver column climbs past 100
//       and hits the very top (108) at "hundred"; the bulb glows hotter. Slow push in.
//   b2r [CUT2, B.b3)   his face by the hot bulb, the thermometer in his hand: at "degrees" his eyes go wide (uh-oh). Slow
//       push in, focus from the thermometer to his eyes. (The close insert can't hold his face too: the bulb is 0.5 m
//       from him, so a readable 108 and his eyes don't fit one frame — the reaction gets its own 1.3 s shot.)
//   b3  [B.b3, B.b4)   medium two-shot from the front-right: mom62 at the bedside reads the thermometer (deadpan, eyebrow
//       up), then bends and holds her flat hand under his nose at "breathing"; he freezes. Slow drift.
// Sound events (for the mix): BULB_HUM_AT (bulb hum in from b1, swelling in b2), RISE (the thermometer's rise whoosh:
// RISE[0]..RISE[1], top hit at B.hundred), UHOH (his eyes go wide), MOM_CHECK (her hand under his nose).
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { glide, ease } from "../../../engine/camera";
import { Crowd, CrowdPerson, OUTFITS, Outfit } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { SickRoom, SICKROOM_MARKS as M, GlassThermometer, THERMO, BULB, BEDSIDE, DUVET } from "../locations/bedroom";
import * as EX_MOD from "../../../../../characters/styles/extras.js";
import { xPose, xExpr, pts, MPU, kidFace } from "../../gen06/locations/living";
import { clamp01, lerp3 } from "./common";
import { hookCam } from "./hook";

const xOutfit = (want: string, fb: Outfit) => ((OUTFITS as string[]).includes(want) ? want : fb) as Outfit;
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const nrm3 = (a: V3): V3 => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------------------------------------------------------------- beats
const CUT2 = B.degrees - 6;
export const BULB_HUM_AT = B.b1;
export const RISE = [B.b2 + 6, B.hundred] as const;
export const UHOH = B.degrees - 2;
export const MOM_CHECK = B.breathing - 2;
const L = M.light.e62, LAMP = M.light.lamp;
const tintMix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("");
};

// ---------------------------------------------------------------- the kid (kidBoomer, 1962 pajamas)
const KID_OUT = xOutfit("pj62", "pajamas");
const KID_COL = { ...(KID_OUT === "pajamas" ? { top: "#8fb4d8", pants: "#8fb4d8", trim: "#2a4a7a" } : {}), blanket: DUVET.e62 };
/** cast7: bedThermo = arm out to screen-left with the drawn thermometer (frame 0 sly, 1 uh-oh); bedThermoEmpty = the same hand, empty */
const P_DRAWN = xPose("bedThermo", "holdBackEmpty"), P_EMPTY = xPose("bedThermoEmpty", "holdBackEmpty");
const P_SIT = xPose("holdBackEmpty", "flipToy");
/** 1962: he sits a little toward the lamp so the drawn thermometer's tip (pts.thermoTip) reaches the bare bulb */
const KID62: V3 = add3(M.kidSit, [0.05, 0, 0]);
type Pose = typeof P_DRAWN;
const kidCard = (pose: Pose, expr: string, o: Partial<CrowdPerson> = {}): CrowdPerson =>
  ({ id: "kidBoomer", outfit: KID_OUT, colors: KID_COL, pose, frame: 0, seed: 1, expr: xExpr(expr, "neutral"), look: 0, pos: KID62, shadow: 0, ...L, ...o });
/** an anchor (cell px) of a card standing at `soles` and turned to the camera at `cam`, in world metres */
function cardPoint(soles: V3, a: [number, number], cam: V3, scale = 1): V3 {
  const d = nrm3([soles[0] - cam[0], 0, soles[2] - cam[2]]), r: V3 = [-d[2], 0, d[0]];
  return add3(add3(soles, r, (a[0] - 150) * MPU * scale), [0, (500 - a[1]) * MPU * scale, 0]);
}
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { handL?: [number, number] } };
/** his fist (the grip) in the empty pose */
const FIST_A = (EXA.extraAnchors("kidBoomer", P_EMPTY, 0).handL ?? pts("kidBoomer", P_EMPTY).thermo ?? [100, 425]) as [number, number];
/** the reading: 98.6 at rest, creeps up after "bulb", accelerates through b2 to the very top (108) at "hundred" */
const reading = (f: number) => {
  if (f < B.bulb) return 98.6;
  if (f < B.b2) return 98.6 + 0.9 * ease.inOut((f - B.bulb) / (B.b2 - B.bulb));
  const u = clamp01((f - RISE[0]) / (RISE[1] - RISE[0]));
  return f < RISE[0] ? 99.5 : 99.5 + 8.5 * (u * u * (1.6 - 0.6 * u));
};
const heatAt = (f: number) => clamp01((f - B.b2) / (B.hundred - B.b2)) * 0.85 + clamp01((f - B.hundred) / 20) * 0.15;
const kidLight = (k: number) => ({ tint: tintMix(L.tint, LAMP.tint, k), gain: L.gain + 0.05 * k });

// ---------------------------------------------------------------- b1: the thermometer to the bulb (the drawn one, medium shot)
const b1A = hookCam(B.b1 - 1);
const b1B = { pos: [-0.24, 1.24, 1.2] as V3, look: [-0.38, 0.98, -1.28] as V3, fov: 40 };
const g1 = (f: number) => glide((f - B.b1) / (B.b2 - B.b1));
const b1Pos = (f: number) => lerp3(b1A.pos, b1B.pos, g1(f)), b1Look = (f: number) => lerp3(b1A.look, b1B.look, g1(f)), b1Fov = (f: number) => b1A.fov + (b1B.fov - b1A.fov) * g1(f);
/** a sly glance at the door (screen-right) on "boomers", back to the thermometer after "thermometer" */
const b1Look_ = (f: number) => (f < B.boomers ? -0.5 : f < B.thermometer + 6 ? 0.5 : -0.5);
const b1Expr = (f: number) => (f < B.boomers ? "mischievous" : f < B.thermometer + 6 ? "sly" : "mischievous");
const b1Shot: Shot = {
  id: "b1", from: B.b1, to: B.b2, look: "interior", grade: eraGradeIn("e62", "e26", B.b1), bloom: 0.6, xfade: ERA_XFADE,
  cam: [{ f: B.b1, pos: b1Pos, look: b1Look, fov: b1Fov }],
  dof: { blur: (f: number) => 3.5 + 2.5 * g1(f), focus: () => lerp3(kidFace(kidCard(P_DRAWN, "sly")), BULB.e62, 0.4) },
  scene: ({ f }) => {
    const k = 0.35 + 0.25 * clamp01((f - B.bulb) / 12);
    return (
      <SickRoom era="e62" heat={0.2 * clamp01((f - B.bulb) / 12)}>
        <Crowd people={[kidCard(P_DRAWN, b1Expr(f), { look: b1Look_(f), ...kidLight(k) })]} maxNear={2} shadow={0} cull={false} />
      </SickRoom>
    );
  },
};

// ---------------------------------------------------------------- b2: the close insert (108) — the 3D thermometer
/** b2 camera: in front of the lamp, a little low and to the right, looking at the bulb .. fist span */
const C2c: V3 = [-0.42, 0.96, -0.32];
/** the 3D thermometer: the mercury end just in front of the bare bulb, the other end in his fist (seen from b2's camera) */
const TH2 = (() => {
  const tip = add3(BULB.e62, [0.03, -0.012, 0.055]);
  const grip = cardPoint(KID62, FIST_A, C2c);
  const u = sub3(grip, tip), lu = len3(u);
  // the 108 mark sits 10 cm before the fist: the fist (drawn on the card, in front) holds the blank glass end
  const x108 = THERMO.stripX0 + (THERMO.stripX1 - THERMO.stripX0) * 0.93;
  const scale = (lu - 0.1) / x108;
  return { pos: tip, rot: [0, Math.atan2(-u[2], u[0]), Math.atan2(u[1], Math.hypot(u[0], u[2]))] as V3, scale, grip };
})();
const th2Pt = (r: number): V3 => {
  const x = THERMO.stripX0 + (THERMO.stripX1 - THERMO.stripX0) * ((r - 94) / 14 * 0.81 + 0.12);
  const c = Math.cos(TH2.rot[1]), s = Math.sin(TH2.rot[1]), cz = Math.cos(TH2.rot[2]), sz = Math.sin(TH2.rot[2]);
  const lx = x * TH2.scale;
  return add3(TH2.pos, [lx * cz * c, lx * sz, -lx * cz * s]);
};
/** b2 framing: the tube runs across ~90% of the frame (bulb end at the left, 108 near the right edge); the frame's right
 *  edge stops just past 108 so his fist and face stay out of the shot. Camera square to the tube, from the C2c side. */
const U2 = nrm3(sub3(TH2.grip, TH2.pos));
const L2E = add3(TH2.pos, U2, -0.03), R2E = add3(th2Pt(108), U2, 0.03);
const MID2 = add3(lerp3(L2E, R2E, 0.5), [0, -0.004, 0]);
const D2 = (() => { const d = sub3(C2c, MID2), k = d[0] * U2[0] + d[1] * U2[1] + d[2] * U2[2]; return nrm3(sub3(d, U2.map((v) => v * k) as V3)); })();
const DIST2 = (len3(sub3(R2E, L2E)) / 2) / (Math.tan((32 / 2) * Math.PI / 180) * (1080 / 1920));
const C2a = add3(MID2, D2, DIST2 * 0.97), C2b = add3(MID2, D2, DIST2 * 0.91);
const g2 = (f: number) => ease.inOut((f - B.b2) / (CUT2 - B.b2));
const b2Pos = (f: number) => lerp3(C2a, C2b, g2(f));
const b2Shot: Shot = {
  id: "b2", from: B.b2, to: CUT2, look: "interior", grade: ERA_GRADE.e62, bloom: 0.75,
  cam: [{ f: B.b2, pos: b2Pos, look: () => MID2, fov: 32 }],
  dof: { blur: 6, focus: () => th2Pt(102) },
  scene: ({ f }) => (
    <SickRoom era="e62" heat={heatAt(f)}>
      <Crowd people={[kidCard(P_EMPTY, f < B.hundred ? "sly" : "uhoh", { frame: f < B.hundred ? 0 : 1, look: -0.5, ...kidLight(1) })]} maxNear={2} shadow={0} cull={false} />
      <GlassThermometer reading={reading(f)} pos={TH2.pos} rot={TH2.rot} scale={TH2.scale} glow={0.3 + 0.6 * heatAt(f)} />
    </SickRoom>
  ),
};

// ---------------------------------------------------------------- b2r: his face — uh-oh (the drawn thermometer again)
const FACE: V3 = kidFace(kidCard(P_DRAWN, "uhoh"));
/** whole face + the drawn thermometer + the bare bulb: ~1 m wide frame (bulb glow at the left .. his ear at the right) */
const C2r = { a: add3(FACE, [-0.17, -0.1, 2.55]), b: add3(FACE, [-0.17, -0.1, 2.4]) };
const L2r: V3 = add3(FACE, [-0.18, -0.15, 0]);
const g2r = (f: number) => ease.inOut((f - CUT2) / (B.b3 - CUT2));
const b2rPos = (f: number) => lerp3(C2r.a, C2r.b, g2r(f));
const b2rShot: Shot = {
  id: "b2r", from: CUT2, to: B.b3, look: "interior", grade: ERA_GRADE.e62, bloom: 0.7,
  cam: [{ f: CUT2, pos: b2rPos, look: () => L2r, fov: 40 }],
  dof: { blur: 7, focus: (f: number) => lerp3(BULB.e62, FACE, ease.inOut((f - CUT2) / 18)) },
  scene: ({ f }) => (
    <SickRoom era="e62" heat={1}>
      <Crowd people={[kidCard(P_DRAWN, f < UHOH ? "sly" : "uhoh", { frame: f < UHOH ? 0 : 1, look: f < UHOH ? -0.5 : 0, ...kidLight(1) })]} maxNear={2} shadow={0} cull={false} />
    </SickRoom>
  ),
};

// ---------------------------------------------------------------- b3: Mom checks he's still breathing
const P_READ = xPose("readThermo", "stand"), P_CHECK = xPose("checkBreath", "handOver");
const C3a: V3 = [1.53, 1.13, 2.45], C3b: V3 = [1.5, 1.12, 2.35];
const L3: V3 = [0.55, 1.18, -0.95];
const g3 = (f: number) => ease.inOut((f - B.b3) / (B.b4 - B.b3));
const b3Pos = (f: number) => lerp3(C3a, C3b, g3(f));
const NOSE: V3 = add3(kidFace(kidCard(P_SIT, "uhoh")), [0, -0.04, 0.02]);
/** Mom stands in front of the bed on the door side, ~1.7x nearer the camera than the kid, so her bent pose reaches
 *  across (1.8x nearer): her flat hand (pts.hand) lands just under his nose (seen from the camera at "breathing") and her head stays
 *  clear of his (no face overlap). Her feet are below the frame. */
const MOM_POS: V3 = (() => {
  const cam = b3Pos(B.breathing), hand = (pts("mom62", P_CHECK).hand ?? [50, 282]) as [number, number];
  const d = nrm3([NOSE[0] - cam[0], 0, NOSE[2] - cam[2]]);
  const palm = add3(add3(NOSE, [0, -0.11, 0]), [-d[2], 0, d[0]], 0.06), dm = len3(sub3(palm, cam)) / 1.8;   // just under the nose
  const target = add3(cam, nrm3(sub3(palm, cam)), dm);
  let p: V3 = [target[0], 0, target[2]];
  for (let i = 0; i < 4; i++) { const off = sub3(cardPoint(p, hand, cam), p); p = sub3(target, off); }
  return p;
})();
/** reading the thermometer she stands back by the bed (clear of him, whole); over the 10 frames before the check she
 *  steps in toward the camera to MOM_POS and bends over him */
const MOM_READ: V3 = [1.03, 0, -0.3];
const momPos = (f: number): V3 => lerp3(MOM_READ, MOM_POS, ease.inOut((f - (MOM_CHECK - 10)) / 10));
const mom = (f: number): CrowdPerson => {
  const check = f >= MOM_CHECK;
  return { id: "mom62", outfit: xOutfit("mom1962", "casual" as Outfit), pose: check ? P_CHECK : P_READ, frame: 0, seed: 1, expr: xExpr(check ? "deadpan" : "eyebrow", "deadpan"), look: check ? -0.5 : 0, pos: momPos(f), shadow: 0.5, ...BEDSIDE.light };
};
const b3Shot: Shot = {
  id: "b3", from: B.b3, to: B.b4, look: "interior", grade: ERA_GRADE.e62, bloom: 0.55,
  cam: [{ f: B.b3, pos: b3Pos, look: () => L3, fov: 46 }],
  dof: { blur: 3, focus: () => lerp3(NOSE, add3(MOM_POS, [0, 1.35, 0]), 0.5) },
  scene: ({ f }) => (
    <SickRoom era="e62" heat={0.6} doorOpen={2.9}>{/* door swung back to the wall: out of this camera */}
      <Crowd people={[kidCard(P_SIT, f < MOM_CHECK ? "awkward" : "uhoh", { look: f < MOM_CHECK ? 0.5 : 0.3 }), mom(f)]} maxNear={3} shadow={0.6} cull={false} />
    </SickRoom>
  ),
};

export const act62 = (): Shot[] => [b1Shot, b2Shot, b2rShot, b3Shot];
