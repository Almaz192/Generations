// Video 03 screen inserts: ready-made test shots (Shot objects for <Shots>) and the suggested cameras the edit can reuse
// with the real rooms. Every builder takes `from` (absolute first frame); beats inside are local to it.
//   brickShots({ from })     s11 + s12: the brick phone on the carpet: "Mom calling" buzzing -> "1 missed call" (s11);
//                            cut to "3 missed calls" with a last buzz, then a slow tilt-up + focus pull to the boy (s12)
//   map17Shot({ from, to })  s13: over mom's right shoulder onto the locator map in her hand (slow push-in)
//   story17Shot(...)         s15/s16: the story playing, phone held in the girl's hand at the party (POV)
//   postShot(...)            s15: the posting moment, her thumb presses "Your story"
//   tracker26Shot(...)       s18: dad holds the tracker app out to us, his tired face blurred behind
//   glowShot(...)            s16 look: mom on the sofa lit by her phone (screenGlowLight demo), phone back in the foreground
// SCREEN_CAMS.* compute the same cameras from any phone pose (for the location agents' rooms).
import React from "react";
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
import { Card, SeatedCard, genOf, mpuOf } from "../../../../engine/cast";
import type { Gen, GenId } from "../../../../engine/cast";
import type { CamKey } from "../../../../engine/camera";
import type { Shot } from "../../../../engine/Stage";
import { LookRig } from "../../../../engine/rig";
import { ERA_GRADE } from "../../eras";
import { V3, add3, lerp3 } from "./common";
import { BrickPhone, BrickPhoneProps, brickLcd, brickPoint } from "./BrickPhone";
import { PhonePose, SmartPhone, phoneScreenPoint } from "./SmartPhone";
import { HANDS } from "./hands";
import { SCREEN_FACE, SCREEN_LIGHT, screenGlowLight } from "./glow";
import { Carpet02, Lawn26, Party17, Sofa17 } from "./sets";

type Style = { headBox: (gen: Gen, o?: { pose?: string }) => { cx: number; cy: number; r: number }; seatY?: (gen: Gen, pose: string) => number | null };
const STYLE = STYLE_MOD as unknown as Style;
/** world centre of a card's face (head box centre of that pose), as seen from camPos (the card yaws to the camera) */
export function faceOf(gen: GenId, pos: V3, camPos: V3, pose?: string, height?: number): V3 {
  const hb = STYLE.headBox(genOf(gen), pose ? { pose } : undefined), mpu = mpuOf(gen, height);
  const yaw = Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]), dx = (hb.cx - 150) * mpu;
  return [pos[0] + Math.cos(yaw) * dx, pos[1] + (500 - hb.cy) * mpu, pos[2] - Math.sin(yaw) * dx];
}
/** the card position SeatedCard uses for a seat point (for faceOf) */
export function seatedPos(gen: GenId, seat: V3, pose = "sit"): V3 {
  const sy = STYLE.seatY?.(genOf(gen), pose) ?? 500;
  return [seat[0], seat[1] - (500 - sy) * mpuOf(gen), seat[2]];
}
const glideTo = (a: V3, b: V3, f0: number, dur: number) => (f: number): V3 => { const u = Math.max(0, Math.min(1, (f - f0) / dur)); const e = u * u * u * (u * (6 * u - 15) + 10); return lerp3(a, b, e); };

// ================================================================ cameras from a phone pose
export const SCREEN_CAMS = {
  /** s11: macro low on the carpet behind the keypad end, the LCD readable, the room (boy) soft behind.
   *  elev = camera height above the carpet (m), back = distance behind the LCD along the phone (m) */
  brickMacro(phone: BrickPhoneProps, f0: number, o: { back?: number; elev?: number; side?: number; fov?: number; push?: number; ahead?: number; up?: number; across?: number } = {}): CamKey[] {
    const { back = 0.27, elev = 0.115, side = 0.045, fov = 28, push = 0.2, ahead = 0.0235, up = 0.02, across = -0.014 } = o;
    const L = brickLcd(phone), pos = brickPoint(phone, [side, -back, 0]), look = brickPoint(phone, [across, ahead, 0]);
    return [{ f: f0, pos: [pos[0], phone.pos[1] + elev, pos[2]], look: [look[0], L[1] + up, look[2]], fov, push }];
  },
  /** s12: starts like brickMacro, then from f1 a slow tilt-up (the camera rises `rise` m) to the boy's face over dur
   *  frames; the face ends in the upper third (look aims `below` m under it) */
  brickPull(phone: BrickPhoneProps, face: V3, f0: number, f1: number, dur = 30, o: { back?: number; elev?: number; side?: number; fov?: number; fov1?: number; rise?: number; below?: number } = {}): CamKey[] {
    const { rise = 0.12, below = 0.16, fov1 = 38 } = o;
    const k = SCREEN_CAMS.brickMacro(phone, f0, { ...o, push: 0 })[0];
    const p0 = k.pos as V3, l0 = k.look as V3, fv0 = k.fov as number;
    const p1 = add3(p0, [0, rise, 0]), l1: V3 = [face[0], face[1] - below, face[2]];
    const fovAt = (f: number) => { const u = Math.max(0, Math.min(1, (f - f1) / dur)); return fv0 + (fov1 - fv0) * u * u * (3 - 2 * u); };
    return [{ f: f0, pos: glideTo(p0, p1, f1, dur), look: glideTo(l0, l1, f1, dur), fov: fovAt, push: 0.06 }];
  },
  /** focus for brickPull: the LCD, then the face (absolute frames) */
  brickFocus: (phone: BrickPhoneProps, face: V3, f1: number, dur = 30) => (f: number): V3 => { const L = brickLcd(phone); const u = Math.max(0, Math.min(1, (f - f1 - 4) / (dur - 4))); return lerp3(L, face, u * u * (3 - 2 * u)); },
  /** s13: over the right shoulder onto a phone held at the lap (phone pose = SmartPhone pos / rot) */
  overShoulder(model: "2017" | "2026", phone: PhonePose, f0: number, o: { up?: number; back?: number; right?: number; fov?: number; push?: number } = {}): CamKey[] {
    const { up = 0.1, back = 0.37, right = 0.05, fov = 28, push = 0.3 } = o;
    const c = phoneScreenPoint(model, phone, 180, 320 * (model === "2017" ? 1 : 844 / 640));
    const n = phoneScreenPoint(model, phone, 180, 320 * (model === "2017" ? 1 : 844 / 640), 1);
    const nz: V3 = [n[0] - c[0], n[1] - c[1], n[2] - c[2]];
    const pos: V3 = [c[0] + nz[0] * back + right, c[1] + nz[1] * back + up, c[2] + nz[2] * back];
    return [{ f: f0, pos, look: c, fov, push }];
  },
  /** s15 / s18: straight at the screen from `dist` m (slightly off-axis), screen centre at frame centre + lift */
  atScreen(model: "2017" | "2026", phone: PhonePose, f0: number, o: { dist?: number; dx?: number; dy?: number; fov?: number; push?: number; lift?: number } = {}): CamKey[] {
    const S = model === "2017" ? { w: 360, h: 640 } : { w: 390, h: 844 };
    const { dist = 0.36, dx = 0.01, dy = 0.03, fov = 30, push = 0.25, lift = 0 } = o;
    const c = phoneScreenPoint(model, phone, S.w / 2, S.h / 2), n = phoneScreenPoint(model, phone, S.w / 2, S.h / 2, 1);
    const nz: V3 = [n[0] - c[0], n[1] - c[1], n[2] - c[2]];
    return [{ f: f0, pos: [c[0] + nz[0] * dist + dx, c[1] + nz[1] * dist + dy, c[2] + nz[2] * dist], look: [c[0], c[1] + lift, c[2]], fov, push }];
  },
};

// ================================================================ the shots
const BRICK_POSE: BrickPhoneProps = { pos: [0, 0.004, 0], yaw: -0.32, tilt: 0.05 };
const BOY_POS: V3 = [0.3, 0, -1.9];
const RIG02 = { keyColor: "#ffd9a8", keyI: 0.7, az: 150, el: 35, sky: "#3b4060", ground: "#3a2c22", fillI: 0.45, bg: "#1b1a24", fog: undefined, envI: 0.2, shadowSize: 3 } as const;

export function brickShots({ from, phone = BRICK_POSE, boy = BOY_POS }: { from: number; phone?: BrickPhoneProps; boy?: V3 }): Shot[] {
  const F = (x: number) => from + x;
  const s11 = SCREEN_CAMS.brickMacro(phone, F(0));
  const camP = s11[0].pos as V3;
  const face = faceOf("alpha", boy, camP, "default");
  const s12f1 = F(45 + 24);
  const scene = (two: boolean) => () => (
    <>
      <LookRig look="interior" {...RIG02} />
      <Carpet02 />
      <BrickPhone {...phone}
        state={[[F(0), "ringing"], [F(22), "missed1"], [F(45), "missed3"]]}
        vibrate={[[F(0), F(22)], [F(45), F(58)]]} caller="Mom" clock="7:42" />
      {/* stand-in for the 2002 boy (the kid millennial comes from the character agent) */}
      <Card gen="alpha" pos={boy} pose="default" expr={two ? [[F(45), "neutral"], [F(76), "shock"]] : "neutral"} look={-0.3}
        colors={{ top: "#3e6fb3", pants: "#7a7a55" }} tint={SCREEN_FACE.lcd02.tint} />
    </>
  );
  return [
    { id: "scr-brick-1", from: F(0), to: F(45), look: "interior", grade: ERA_GRADE.e02, bloom: 0.55,
      cam: s11, dof: { blur: 14, focus: () => brickLcd(phone) }, scene: scene(false) },
    { id: "scr-brick-3", from: F(45), to: F(120), look: "interior", grade: ERA_GRADE.e02, bloom: 0.55,
      cam: SCREEN_CAMS.brickPull(phone, face, F(45), s12f1), dof: { blur: 14, focus: SCREEN_CAMS.brickFocus(phone, face, s12f1) }, scene: scene(true) },
  ];
}

const MOM_PHONE: PhonePose = { pos: [0.08, 0.86, 0.38], rot: [-0.95, 0.12, 0.06] };
const RIG17 = { keyColor: "#ffcf96", keyI: 0.9, az: 120, el: 40, sky: "#5a5a74", ground: "#3a2c24", fillI: 0.55, bg: "#2a2228", envI: 0.25, shadowSize: 4 } as const;
export function map17Shot({ from, to, phone = MOM_PHONE }: { from: number; to: number; phone?: PhonePose }): Shot {
  return {
    id: "scr-map17", from, to, look: "interior", grade: ERA_GRADE.e17, bloom: 0.55,
    cam: SCREEN_CAMS.overShoulder("2017", phone, from), dof: { blur: 12 },
    scene: ({ f }) => (
      <>
        <LookRig look="interior" {...RIG17} target={phone.pos} />
        <Sofa17 />
        <SmartPhone model="2017" screen="map17" t={f - from} {...phone} hand={HANDS.x} handTint="#e9d9cc" />
      </>
    ),
  };
}

const GIRL_PHONE: PhonePose = { pos: [0.0, 1.28, 0.2], rot: [-0.1, 0.06, 0.04] };
const RIG_NIGHT = { keyColor: "#ffc684", keyI: 0.8, az: 140, el: 45, sky: "#2a2a5a", ground: "#141820", fillI: 0.4, bg: "#13122a", fog: ["#1a1838", 6, 30] as [string, number, number], envI: 0.2, shadowSize: 4 };
export function story17Shot({ from, to, phone = GIRL_PHONE, screen = "story17" as "story17" | "storyPost", id }: { from: number; to: number; phone?: PhonePose; screen?: "story17" | "storyPost"; id?: string }): Shot {
  return {
    id: id ?? `scr-${screen}`, from, to, look: "night", grade: ERA_GRADE.e17, bloom: 0.6,
    cam: SCREEN_CAMS.atScreen("2017", phone, from, { dist: 0.4, fov: 28, push: screen === "storyPost" ? 0.18 : 0.25, dy: 0.02 }), dof: { blur: 13 },
    scene: ({ f }) => (
      <>
        <LookRig look="night" {...RIG_NIGHT} target={phone.pos} />
        <Party17 t={f - from} />
        <SmartPhone model="2017" screen={screen} t={f - from} {...phone} hand={HANDS.z} thumb={screen === "storyPost"} handTint="#f0d8cf" frameColor="#9fd6c6" backColor="#a6dccd" reflect={0.4} />
      </>
    ),
  };
}
export const postShot = (o: { from: number; to: number; phone?: PhonePose }) => story17Shot({ ...o, screen: "storyPost", id: "scr-post" });

const DAD_PHONE: PhonePose = { pos: [0.02, 1.2, 0.42], rot: [0.1, -0.08, -0.05] };
const DAD_POS: V3 = [0.06, 0, -0.2];     // ~0.6 m behind the phone: he holds it out to us
const RIG26 = { keyColor: "#ffb070", keyI: 2.2, az: 35, el: 9, sky: "#c49ab0", ground: "#5a4a3a", fillI: 0.75, bg: "#f2a27a", fog: ["#e9a488", 12, 60] as [string, number, number], envI: 0.6, shadowSize: 4 };
export function tracker26Shot({ from, to, phone = DAD_PHONE, dad = DAD_POS }: { from: number; to: number; phone?: PhonePose; dad?: V3 }): Shot {
  return {
    id: "scr-tracker26", from, to, look: "sunset", grade: ERA_GRADE.e26, bloom: 0.55,
    cam: SCREEN_CAMS.atScreen("2026", phone, from, { dist: 0.42, fov: 40, dy: -0.03, lift: 0.085, push: 0.2 }),
    dof: { blur: 18, focus: phoneScreenPoint("2026", phone, 195, 300) },
    scene: ({ f }) => (
      <>
        <LookRig look="sunset" {...RIG26} target={dad} />
        <Lawn26 />
        <Card gen="millennial" pos={dad} expr={[[from, "neutral"], [from + 24, "sad"]]} look={0.1} headDy={f - from > 24 ? 2 : 0} />
        <SmartPhone model="2026" screen="tracker26" t={f - from} {...phone} hand={HANDS.m} handTint="#f6dcc8" reflect={0.5} />
      </>
    ),
  };
}

/** shot-16 look: mom on the sofa, the phone back in the foreground, its light on her face (screenGlowLight) */
const MOM_SEAT: V3 = [0.15, 0.42, 0.78];
export function glowShot({ from, to }: { from: number; to: number }): Shot {
  const phone: PhonePose = { pos: [0.17, 1.02, 0.4], rot: [-0.38, 0, 0] };
  const cam: V3 = [0.36, 1.12, -1.55];
  return {
    id: "scr-glow", from, to, look: "interior", grade: ERA_GRADE.e17, bloom: 0.55,
    cam: [{ f: from, pos: cam, look: [0.16, 1.1, 0.6], fov: 34, push: 0.3 }], dof: { blur: 12, focus: [0.15, 1.25, 0.78] },
    scene: ({ f }) => {
      const face = faceOf("x", seatedPos("x", MOM_SEAT), cam, "sit");
      return (
        <>
          <LookRig look="interior" {...RIG17} keyI={0.55} fillI={0.4} target={[0.15, 1, 0.7]} />
          <Sofa17 />
          <SeatedCard gen="x" seat={MOM_SEAT} pose="sit" expr="judge" tint={SCREEN_FACE.story17.tint} gain={SCREEN_FACE.story17.gain} />
          <SmartPhone model="2017" screen="story17" t={f - from} {...phone} spill={0} hand={HANDS.x} handTint="#b9a6c8" />
          {screenGlowLight({ screen: phoneScreenPoint("2017", phone, 180, 320, 0.03), face, color: SCREEN_LIGHT.story17, intensity: 0.08, wash: 0.4, radius: 0.24 })}
        </>
      );
    },
  };
}
