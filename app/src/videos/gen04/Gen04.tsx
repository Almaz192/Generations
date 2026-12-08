// Video 04 "What Schools Banned" — the edit. One table of shots, every frame from timeline.ts beats (anchored to the
// voice words); the acts live in acts/*.tsx (one owner each). Era changes crossfade (ERA_XFADE) with a grade wave
// (eras.ts eraGradeIn). Captions + generation label burned in (Captions.tsx); SFX / music added in the mix.
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { TOTAL } from "./timeline";
import { actHook } from "./acts/hook";
import { act68 } from "./acts/a68";
import { act99 } from "./acts/a99";
import { act26 } from "./acts/a26";
import { Gen04Text } from "./Captions";

export const GEN04_FRAMES = TOTAL;

export const SHOTS4: Shot[] = [...actHook(), ...act68(), ...act99(), ...act26()];

SHOTS4.forEach((s, i) => {
  const prev = i ? SHOTS4[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen04: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS4[i - 1].id : "frame 0"} (${prev})`);
});
if (SHOTS4[SHOTS4.length - 1].to !== TOTAL) throw new Error(`Gen04: last shot ends at ${SHOTS4[SHOTS4.length - 1].to}, not ${TOTAL}`);

/** the video; `text` burns in captions + generation label (off = clean picture for the stems) */
export const Gen04: React.FC<{ text?: boolean }> = ({ text = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS4} />
    {text ? <Gen04Text /> : null}
    <Audio src={staticFile("audio/gen04/voice.wav")} />
  </AbsoluteFill>
);
export const Gen04Captions: React.FC = () => <Gen04Text />;
