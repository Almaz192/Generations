// Video 05 "How every generation did homework" — the edit. The acts (one owner each, acts/*.tsx) are merged in time
// order and must tile [0, TOTAL) exactly; every frame comes from timeline.ts beats (anchored to the voice words). Era
// changes crossfade (ERA_XFADE) with a grade wave (eras.ts eraGradeIn). Captions + generation label burned in
// (Captions.tsx); SFX / music added in the mix. Director's file: agents do not edit it.
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { TOTAL } from "./timeline";
import { actHook } from "./acts/hook";
import { act62 } from "./acts/a62";
import { act86 } from "./acts/a86";
import { act06 } from "./acts/a06";
import { act17 } from "./acts/a17";
import { act26 } from "./acts/a26";
import { Gen05Text } from "./Captions";

export const GEN05_FRAMES = TOTAL;

export const SHOTS5: Shot[] = [...actHook(), ...act62(), ...act86(), ...act06(), ...act17(), ...act26()].sort((a, b) => a.from - b.from);

SHOTS5.forEach((s, i) => {
  const prev = i ? SHOTS5[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen05: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS5[i - 1].id : "frame 0"} (${prev})`);
});
if (SHOTS5[SHOTS5.length - 1].to !== TOTAL) throw new Error(`Gen05: last shot ends at ${SHOTS5[SHOTS5.length - 1].to}, not ${TOTAL}`);

/** the video; `text` burns in captions + generation label (off = clean picture for the stems); `voice` off = silent */
export const Gen05: React.FC<{ text?: boolean; voice?: boolean }> = ({ text = true, voice = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS5} />
    {text ? <Gen05Text /> : null}
    {voice ? <Audio src={staticFile("audio/gen05/voice.wav")} /> : null}
  </AbsoluteFill>
);
export const Gen05Captions: React.FC = () => <Gen05Text />;
