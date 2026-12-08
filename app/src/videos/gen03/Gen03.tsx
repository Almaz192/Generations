// Video 03 "Home Before Dark" — the edit. One table of shots, every frame from timeline.ts beats (anchored to the voice
// words); the acts live in acts/*.tsx. Era changes crossfade (ERA_XFADE) with a grade wave (eras.ts eraGradeIn).
// No captions, SFX or music here (added in the mix).
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { B, TOTAL } from "./timeline";
import { act02 } from "./acts/a02";
import { act17 } from "./acts/a17";
import { streetHook, street62, street84, street26 } from "./acts/street";
import { Gen03Text } from "./Captions";

export const GEN03_FRAMES = TOTAL;

export const SHOTS: Shot[] = [
  ...streetHook(),
  ...street62(),
  ...street84(),
  ...act02(),
  ...act17(),
  ...street26(),
];

// the table must tile [0, TOTAL) without gaps or overlaps
SHOTS.forEach((s, i) => {
  const prev = i ? SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen03: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS[i - 1].id : "frame 0"} (${prev})`);
});
if (SHOTS[SHOTS.length - 1].to !== TOTAL) throw new Error(`Gen03: last shot ends at ${SHOTS[SHOTS.length - 1].to}, not ${TOTAL}`);

/** the video; `text` burns in the captions + generation label (default on; off = clean picture for the stems) */
export const Gen03: React.FC<{ text?: boolean }> = ({ text = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS} />
    {text ? <Gen03Text /> : null}
    <Audio src={staticFile("audio/gen03/voice.wav")} />
  </AbsoluteFill>
);
/** transparent text layer (captions + generation label) for the owner's edit */
export const Gen03Captions: React.FC = () => <Gen03Text />;
