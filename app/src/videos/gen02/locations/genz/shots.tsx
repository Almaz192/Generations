// Video 02, Gen Z world: ready-made shots for the lead (Shot objects for <Shots>), every beat in LOCAL frames so it can be
// anchored to words: pass `from` = the absolute first frame and beats relative to it.
//   vlogShots({ from, beats })         3 jump-cut clips of the vlog (5AM through the ring light / matcha close-up /
//                                       signing over her shoulder) with the app frame <VlogUI> as the overlay
//   billsShot({ from, to, beats })     her phone in hand, the feed with both bill posts; camera rides from the top post
//                                       (crawl to 12, REJECTED) down to the bottom one (rockets past 1M, confetti, PASSED)
//   billsFloatShot({ from, to })       variant: the two posts as floating cards in the room
// Look: "neon" grade softened toward interior (VLOG_GRADE), the video-01 stream-room rig (VlogRig).
import React from "react";
import * as THREE from "three";
import * as STYLE_MOD from "../../../../../../characters/styles/inkcolor.js";
import { Card } from "../../../../engine/cast";
import type { CamKey, V3 } from "../../../../engine/camera";
import type { Shot } from "../../../../engine/Stage";
import { LawStamp, stampKick } from "../../../../engine/overlays";
import { BillPostSpec, POST_H } from "./bills";
import { BillPost, BillsPhone, feedToPhone } from "./BillsPhone";
import { VLOG, VLOG_GRADE, VlogBeats, VlogRig, VlogSet, vlogBeats } from "./VlogSet";
import { VlogUI, VlogUIOpts } from "./VlogUI";

/** Gen Z's vlog pose: "vlog" if the character style has it, else "default" (phone held at the chest) */
export const ZPOSE_VLOG: string = ((STYLE_MOD as unknown as { POSES: Record<string, string[]> }).POSES.z ?? []).includes("vlog") ? "vlog" : "default";

/** handheld phone-camera wobble around a point (metres), deterministic */
export const handheld = (base: V3, amp = 0.005, seed = 1) => (f: number): V3 => [
  base[0] + amp * (Math.sin(f * 0.29 + seed) + 0.45 * Math.sin(f * 0.83 + seed * 2.1)),
  base[1] + amp * 0.8 * (Math.sin(f * 0.23 + seed * 3.3) + 0.4 * Math.sin(f * 0.71 + seed)),
  base[2] + amp * 0.5 * Math.sin(f * 0.19 + seed * 1.7),
];

// ---------------------------------------------------------------- the vlog
export type VlogShotsOpts = { from: number; beats?: Partial<VlogBeats>; ui?: VlogUIOpts; id?: string; xfadeIn?: number };
/** three shots [from + 0 .. matcha), [matcha .. sign), [sign .. end): one VlogSet, three cameras, one continuous app frame */
export function vlogShots({ from, beats, ui, id = "gz-vlog", xfadeIn }: VlogShotsOpts): Shot[] {
  const b = vlogBeats(beats), c = VLOG.cams, F = (x: number) => from + x;
  const overlay = ({ f }: { f: number }) => <VlogUI t={f - from} beats={b} {...ui} />;
  const scene = (who: "her" | "back" | "none") => ({ f }: { f: number }) => {
    const t = f - from;
    return (
      <>
        <VlogRig />
        <VlogSet t={t} beats={b} />
        {who !== "none" ? <Card gen="z" pos={VLOG.mark} pose={ZPOSE_VLOG} expr={who === "her" ? [[F(0), "neutral"], [F(b.am5 + 5), "happy"]] : "happy"} /> : null}
      </>
    );
  };
  return [
    { id: `${id}-5am`, from: F(0), to: F(b.matcha), look: "neon", grade: VLOG_GRADE, xfade: xfadeIn, bloom: 0.7,
      cam: [{ f: F(0), pos: handheld(c.am5.pos, 0.006, 1), look: handheld(c.am5.look, 0.004, 4), fov: c.am5.fov, push: 0.2 }],
      dof: { blur: c.am5.blur, focus: c.am5.focus }, scene: scene("her"), overlay },
    { id: `${id}-matcha`, from: F(b.matcha), to: F(b.sign), look: "neon", grade: VLOG_GRADE, bloom: 0.7,
      cam: [{ f: F(b.matcha), pos: handheld(c.matcha.pos, 0.003, 2), look: handheld(c.matcha.look, 0.002, 5), fov: c.matcha.fov, push: 0.35 }],
      dof: { blur: c.matcha.blur, focus: c.matcha.focus }, scene: scene("back"), overlay },
    { id: `${id}-sign`, from: F(b.sign), to: F(b.end), look: "neon", grade: VLOG_GRADE, bloom: 0.7,
      cam: [{ f: F(b.sign), pos: handheld(c.sign.pos, 0.003, 3), look: handheld(c.sign.look, 0.002, 6), fov: c.sign.fov, push: 0.22 }],
      dof: { blur: c.sign.blur, focus: c.sign.focus }, scene: scene("back"), overlay },
  ];
}

// ---------------------------------------------------------------- the bills
export const BUDGET: BillPostSpec = { title: "NATIONAL BUDGET", likes: 12, state: "rejected", number: 1 };
export const CONCERT: BillPostSpec = { title: "FREE CONCERT TICKETS", likesFrom: 40, likesTo: 1_000_000, state: "passed", number: 2 };
/** local frames: each post's counter / stamp, and when the camera glides from the top post to the bottom one */
export type BillsBeats = { budget: { count: number; countDur: number; stamp: number }; concert: { count: number; countDur: number; stamp: number }; pan: number; panDur: number };
export const BILLS_BEATS: BillsBeats = { budget: { count: 4, countDur: 30, stamp: 38 }, concert: { count: 52, countDur: 28, stamp: 84 }, pan: 42, panDur: 14 };

/** the phone in her hand (world), and points on its screen */
export const BILLS = {
  phone: { pos: [0.14, 1.36, 0.5] as V3, rot: [-0.06, 0.08, 0.02] as V3 },
};
const phoneObj = new THREE.Object3D();
/** world point of a screen design point (390 x 844) of the bills phone */
export const billsScreenPoint = (x: number, y: number): V3 => {
  phoneObj.position.set(...BILLS.phone.pos); phoneObj.rotation.set(...BILLS.phone.rot); phoneObj.updateMatrixWorld();
  const v = new THREE.Vector3(...feedToPhone(x, y)).applyMatrix4(phoneObj.matrixWorld);
  return [v.x, v.y, v.z];
};
/** camera keys: on the top post, then a glide down to the bottom post at beats.pan (absolute frames from `from`) */
export function billsCams(from: number, beats: BillsBeats = BILLS_BEATS): CamKey[] {
  const top = billsScreenPoint(195, 148 + POST_H * 0.5), bot = billsScreenPoint(195, 476 + POST_H * 0.5);
  const off = (p: V3, d: number, dx = 0.012, dy = 0.01): V3 => [p[0] + dx, p[1] + dy, p[2] + d];
  return [
    // >= 0.3 m away: the post chain clamps the focus distance to 0.3 m (closer = soft); a 20 deg lens frames one post
    { f: from, pos: handheld(off(top, 0.33, 0.018, 0.014), 0.0015, 7), look: handheld(top, 0.0009, 8), fov: 20, push: 0.1 },
    { f: from + beats.pan, dur: beats.panDur, pos: handheld(off(bot, 0.34, 0.012, -0.006), 0.0015, 9), look: handheld(bot, 0.0009, 10), fov: 20, push: 0.12 },
  ];
}
/** stamp: "law" = the shared <LawStamp> overlay (engine/overlays.tsx, variants rejected / passed) over the phone
 *  (default, matches the other worlds' law stamps); "post" = our own stamp lands on the post inside the phone screen
 *  (moves with the phone); "none" = no stamp (add your own) */
export type BillsShotOpts = { from: number; to: number; beats?: BillsBeats; posts?: [BillPostSpec, BillPostSpec]; id?: string; xfadeIn?: number; stamp?: "post" | "law" | "none" };
export function billsShot({ from, to, beats = BILLS_BEATS, posts, id = "gz-bills", xfadeIn, stamp = "law" }: BillsShotOpts): Shot {
  const [p1, p2] = posts ?? [BUDGET, CONCERT];
  const spec1: BillPostSpec = { ...p1, stamp: stamp === "post", beats: { in: 0, ...beats.budget } };
  const spec2: BillPostSpec = { ...p2, stamp: stamp === "post", beats: { in: 0, ...beats.concert } };
  const kicks: [number, number][] = stamp === "law"
    ? [stampKick(from + beats.budget.stamp), stampKick(from + beats.concert.stamp)]
    : [[from + beats.budget.stamp, 1.6], [from + beats.concert.stamp, 1.8]];
  return {
    id, from, to, look: "neon", grade: VLOG_GRADE, xfade: xfadeIn, bloom: 0.6,
    cam: billsCams(from, beats), kicks,
    overlay: stamp === "law" ? () => (
      <>
        <LawStamp text="REJECTED" variant="rejected" at={from + beats.budget.stamp} until={from + beats.pan} y={900} scale={0.78} />
        <LawStamp text="PASSED" variant="passed" at={from + beats.concert.stamp} y={900} scale={0.85} />
      </>
    ) : undefined,
    dof: { blur: 14 },   // focus = the camera's look point (on the screen)
    scene: ({ f }) => (
      <>
        <VlogRig />
        <VlogSet t={f - from + 300} ring={false} />
        <BillsPhone t={f - from} posts={[spec1, spec2]} pos={BILLS.phone.pos} rot={BILLS.phone.rot} handTint="#f6e4ee" />
      </>
    ),
  };
}

/** variant: both posts as floating cards in the room (camera-facing), top = budget, bottom = concert */
export function billsFloatShot({ from, to, beats = BILLS_BEATS, posts, id = "gz-bills-float", xfadeIn }: BillsShotOpts): Shot {
  const [p1, p2] = posts ?? [BUDGET, CONCERT];
  return {
    id, from, to, look: "neon", grade: VLOG_GRADE, xfade: xfadeIn, bloom: 0.7,
    cam: [{ f: from, pos: [0.06, 1.42, 1.32], look: [0, 1.41, 0.3], fov: 40, push: 0.15 }],
    kicks: [[from + beats.budget.stamp, 1.4], [from + beats.concert.stamp, 1.6]],
    dof: { blur: 12, focus: [0, 1.41, 0.3] },
    scene: ({ f }) => (
      <>
        <VlogRig />
        <VlogSet t={f - from + 300} ring={false} />
        <Card gen="z" pos={[0.62, 0, -0.9]} pose={ZPOSE_VLOG} expr={[[from, "happy"], [from + beats.budget.stamp, "judge"], [from + beats.concert.count + beats.concert.countDur, "laugh"]]} />
        <BillPost {...p1} beats={{ in: 0, ...beats.budget }} t={f - from} pos={[-0.01, 1.585, 0.3]} size={0.3} tilt={0.03} />
        <BillPost {...p2} beats={{ in: 6, ...beats.concert }} t={f - from} pos={[0.02, 1.235, 0.33]} size={0.3} tilt={-0.025} seed={302} />
      </>
    ),
  };
}
