// Video 07 "How did every generation fake being sick to skip school?" — the edit. The acts (one owner each, acts/*.tsx) are merged
// in time order and must tile [0, TOTAL) exactly; every frame comes from timeline.ts beats (anchored to the voice words).
// Era changes crossfade (ERA_XFADE) with a grade wave (eras.ts eraGradeIn). Title + captions + generation label burned in
// (Captions.tsx); SFX / music added in the mix. Director's file: agents do not edit it.
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { TOTAL } from "./timeline";
import { actHook } from "./acts/hook";
import { act62 } from "./acts/a62";
import { actX } from "./acts/ax";
import { actM } from "./acts/am";
import { act17 } from "./acts/a17";
import { act26 } from "./acts/a26";
import { Gen07Text } from "./Captions";

export const GEN07_FRAMES = TOTAL;

export const SHOTS7: Shot[] = [...actHook(), ...act62(), ...actX(), ...actM(), ...act17(), ...act26()].sort((a, b) => a.from - b.from);

SHOTS7.forEach((s, i) => {
  const prev = i ? SHOTS7[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen07: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS7[i - 1].id : "frame 0"} (${prev})`);
});
if (SHOTS7[SHOTS7.length - 1].to !== TOTAL) throw new Error(`Gen07: last shot ends at ${SHOTS7[SHOTS7.length - 1].to}, not ${TOTAL}`);

/** the video; `text` burns in title + captions + generation label (off = clean picture for the stems); `voice` off = silent */
export const Gen07: React.FC<{ text?: boolean; voice?: boolean }> = ({ text = true, voice = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS7} />
    {text ? <Gen07Text /> : null}
    {voice ? <Audio src={staticFile("audio/gen07/voice.wav")} /> : null}
  </AbsoluteFill>
);
export const Gen07Captions: React.FC = () => <Gen07Text />;
