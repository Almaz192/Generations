// Video 01 "Every Generation Gets $1,000,000" — the edit. One table of shots, every frame from timeline.ts beats
// (anchored to the voice words). Plaza shots share <PlazaCast/>; other locations come from their own files.
// Shots without their location yet render a slate (name on screen) so the edit can be timed end to end.
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { TopCaption, TitleCard } from "../../engine/labels";
import { tween } from "../../engine/camera";
import type { V3 } from "../../engine/camera";
import { DISPLAY } from "../../engine/fonts";
import { B, TOTAL } from "./timeline";
import { Plaza, PLAZA } from "./locations/Plaza";
import { PlazaCast, GENX_SEAT } from "./PlazaCast";
import { GAME_SHOTS, YEAR_GAME_SHOT } from "./GameShots";
import { HOUSE_SHOT, YEAR_ROOM_SHOT } from "./MillShots";
import { shredKicks } from "./props/Shredder";
import { SHRED_AT } from "./PlazaCast";
import { BANK_SHOT, FLORIDA_SHOT, PlazaRV, stickerShot } from "./BoomerShots";
import { PHONE_SHOTS, STREAM_SHOT, YEAR_STREAM_SHOT } from "./GenZShots";

export const GEN01_FRAMES = TOTAL;
const SUN: V3 = [0.6, 0.55, 0.58];
const SHADE: V3 = [PLAZA.bench[0] + 0.6, 3.4, PLAZA.bench[2] + 2.2];

/** the plaza with everyone on it; `sun` may move (time-lapse) */
const plaza = (o: { sun?: (f: number) => V3; cast?: Partial<React.ComponentProps<typeof PlazaCast>> } = {}): Shot["scene"] => ({ f }) => (
  <>
    <LookRig sunWorld={o.sun ? o.sun(f) : SUN} shadowSize={16} target={[0, 0, -3]} keyI={3.4} keyColor="#fff1d6" fillI={0.55} />
    <Plaza shade={f < B.genX ? SHADE : null} />
    <PlazaCast {...o.cast} />
    <PlazaRV />
  </>
);

const Slate: React.FC<{ name: string }> = ({ name }) => (
  <AbsoluteFill style={{ background: "#2a2230", color: "#f3e5c8", fontFamily: DISPLAY, fontSize: 64, justifyContent: "center", alignItems: "center", textAlign: "center", padding: 80 }}>{name}</AbsoluteFill>
);
const slate = (id: string, from: number, to: number, name: string): Shot => ({
  id, from, to, cam: [{ f: from, pos: [0, 1.6, 6], look: [0, 1.2, 0] }], scene: () => <LookRig look="day" />, overlay: () => <Slate name={name} />,
});

const lx = (i: number) => [-1.17, -0.39, 0.39, 1.17][i];

export const SHOTS: Shot[] = [
  // ---------------- scene 1: hook ----------------
  {
    id: "hook", from: 0, to: B.caption + 4, look: "day", ink: true,
    cam: [
      { f: 0, pos: [0.05, 1.45, 9.6], look: [0.05, 1.4, -1], fov: 40, push: 0.12 },
      { f: B.open - 4, dur: 18, pos: [0.0, 3.0, 6.9], look: [0.0, 0.85, 0.2], fov: 40, push: 0.18 },
    ],
    kicks: [[B.slam + 1, 3.2], [B.open, 1.2]],
    dof: { blur: (f: number) => (f < B.open - 4 ? 4 : 9), focus: [0, 1.0, 0.3] },
    scene: plaza(),
  },
  {
    id: "lineup-dolly", from: B.caption + 4, to: B.alphaStep, look: "day",
    cam: [{ f: B.caption + 4, dur: 1, pos: (f) => [tween(f, [[B.caption + 4, -1.3], [B.alphaStep, 1.3]]), 1.7, 3.6], look: (f) => [tween(f, [[B.caption + 4, -1.1], [B.alphaStep, 1.1]]), 1.05, 0.3], fov: 38 }],
    dof: { blur: 10, focus: (f: number) => [tween(f, [[B.caption + 4, -1.2], [B.alphaStep, 1.2]]), 1.0, 0.4] as V3 },
    scene: plaza(),
  },
  // ---------------- scene 2: alpha ----------------
  {
    id: "alpha-mcu", from: B.alphaStep, to: B.game + 10, look: "day",
    cam: [
      { f: B.alphaStep, pos: [-0.85, 1.2, 3.1], look: [-1.17, 1.0, 0.3], fov: 36, push: 0.35 },
      { f: B.robux - 4, dur: 18, pos: [-1.14, 0.98, 1.35], look: [-1.17, 0.96, 0.3], fov: 30, zoom: 1.2 },   // keeps zooming into the coin eye through the crossfade
    ],
    kicks: [[B.coinEyes, 1.4]],
    dof: { blur: 12, focus: [-1.17, 1.0, 0.3] },
    scene: plaza(),
  },
  ...GAME_SHOTS,
  {
    id: "reactions", from: B.react, to: B.zStep, look: "day", xfade: 6,
    cam: [{ f: B.react, pos: [0.35, 1.5, 6.0], look: [0.4, 1.2, 0], fov: 38, push: 0.35, track: [0.003, 0, 0] }],
    dof: { blur: 7, focus: [0.4, 1.1, 0] },
    scene: plaza(),
  },
  // ---------------- scene 3: gen z ----------------
  {
    id: "z-phone-in", from: B.zStep, to: B.phone, look: "day",
    cam: [
      { f: B.zStep, pos: [-0.39, 1.45, 3.4], look: [-0.39, 1.3, 0.2], fov: 36, push: 0.5 },
      { f: B.zStep + 14, dur: 20, pos: [-0.25, 1.15, 1.6], look: [-0.27, 1.0, 0.32], fov: 34, push: 1.2 },
    ],
    dof: { blur: 12, focus: [-0.4, 1.2, 0.3] },
    scene: plaza(),
  },
  ...PHONE_SHOTS,
  {
    id: "z-win", from: B.ten + 14, to: B.stream, look: "day",
    cam: [{ f: B.ten + 14, pos: [-0.3, 1.5, 2.8], look: [-0.39, 1.55, 0.3], fov: 36, push: 0.6 }],
    kicks: [[B.ten + 15, 2]],
    dof: { blur: 12, focus: [-0.39, 1.3, 0.3] },
    scene: plaza(),
  },
  STREAM_SHOT,
  {
    id: "for-now", from: B.forNow, to: B.mStep, look: "day",
    cam: [
      { f: B.forNow, pos: [-0.3, 1.45, 2.7], look: [-0.39, 1.5, 0.3], fov: 36, push: 0.3 },
      { f: B.winning - 22, dur: 26, pos: [0.78, 1.5, 4.5], look: [0.78, 1.3, 0], fov: 38, push: 0.3 },
    ],
    kicks: [[B.winning, 1.6]],
    dof: { blur: 10, focus: (f: number) => (f < B.winning - 10 ? [-0.39, 1.3, 0.3] : [0.78, 1.2, 0]) as V3 },
    scene: plaza(),
  },
  // ---------------- scene 4: millennial ----------------
  {
    id: "mill-loans", from: B.mStep, to: B.house, look: "day",
    cam: [{ f: B.mStep, pos: [0.58, 1.05, 3.5], look: [0.42, 1.12, 0.6], fov: 44, push: 0.35 }],
    kicks: shredKicks(SHRED_AT),
    dof: { blur: 12, focus: [0.39, 1.1, 0.3] },
    scene: plaza(),
  },
  HOUSE_SHOT,
  {
    id: "toast", from: B.toast, to: B.bank, look: "day",
    cam: [{ f: B.toast, pos: [0.72, 1.5, 3.5], look: [0.7, 1.5, 0.1], fov: 38, push: 0.35 }],
    kicks: [[B.spite + 1, 2.4]],
    dof: { blur: 10, focus: [0.78, 1.3, 0.1] },
    scene: plaza(),
  },
  // ---------------- scene 5: boomer ----------------
  BANK_SHOT,
  {
    id: "rv-arrives", from: B.rv, to: B.sticker, look: "day",
    cam: [{ f: B.rv, pos: [-1.4, 0.85, 8.6], look: [1.6, 1.95, -8], fov: 44, push: 0.12 }],
    kicks: [[B.rvBought, 1.4]],
    dof: { blur: 4, focus: [1.17, 1.2, 0] },
    scene: plaza(),
  },
  stickerShot(plaza()),
  {
    id: "turn", from: B.turn, to: B.yearCard, look: "day",
    cam: [{ f: B.turn, pos: [0.62, 1.4, 2.0], look: [0.6, 1.35, 0.2], fov: 34, push: 0.5 }],
    dof: { blur: 12, focus: [0.39, 1.35, 0.2] },
    scene: plaza(),
  },
  // ---------------- scene 6: one year later ----------------
  {
    id: "year-card", from: B.yearCard, to: B.yAlpha, look: "day",
    cam: [{ f: B.yearCard, pos: [0.05, 2.2, 9.5], look: [0.05, 2.0, -6], fov: 40, push: 0.15 }],
    dof: { blur: 3, focus: [0, 1.0, 0] },
    scene: plaza({ sun: (f) => { const a = ((f - B.yearCard) / 40) * Math.PI * 1.6; return [Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8]; } }),
    overlay: () => <TitleCard text="1 YEAR LATER" at={B.yearCard + 6} until={B.yAlpha + 2} bg="rgba(24,16,10,0.28)" />,   // owner: keep it
  },
  YEAR_GAME_SHOT,
  YEAR_STREAM_SHOT,
  YEAR_ROOM_SHOT,
  FLORIDA_SHOT,
  // ---------------- scene 7: twist ----------------
  {
    id: "who", from: B.who, to: B.push, look: "day",
    cam: [{ f: B.who, pos: [0.0, 1.45, 7.6], look: [0.0, 1.3, -1], fov: 40, push: 0.25 }],
    dof: { blur: 5, focus: [0.2, 1.1, 0] },
    scene: plaza(),
  },
  {
    id: "twist", from: B.push, to: TOTAL, look: "day",
    cam: [
      { f: B.push, pos: [0.45, 1.5, 4.8], look: [GENX_SEAT[0], 1.1, GENX_SEAT[2]], fov: 38 },
      { f: B.push, dur: 34, pos: [GENX_SEAT[0] - 0.1, 1.4, GENX_SEAT[2] + 4.3], look: [GENX_SEAT[0] - 0.12, 1.12, GENX_SEAT[2]], fov: 38, push: 0.22 },
    ],
    dof: { blur: 12, focus: (f: number) => (f < B.genX ? [0.78, 1.2, 0] : [GENX_SEAT[0], 1.1, GENX_SEAT[2]]) as V3 },
    scene: plaza(),
  },
];

export const Gen01: React.FC = () => (
  <>
    <Shots shots={SHOTS} />   {/* no on-screen captions: the owner adds text in the edit */}
    <Audio src={staticFile("audio/gen01/voice.wav")} />
  </>
);
