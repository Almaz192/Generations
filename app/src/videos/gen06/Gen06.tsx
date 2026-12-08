// Video 06 "What did every generation ask Santa for?" — the edit. The acts (one owner each, acts/*.tsx) are merged in
// time order and must tile [0, TOTAL) exactly; every frame comes from timeline.ts beats (anchored to the voice words).
// Era changes crossfade (ERA_XFADE) with a grade wave (eras.ts eraGradeIn). Captions + generation label burned in
// (Captions.tsx); SFX / music added in the mix. Director's file: agents do not edit it.
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { TOTAL } from "./timeline";
import { actHook } from "./acts/hook";
import { act62 } from "./acts/a62";
import { act62k } from "./acts/a62k";
import { act81 } from "./acts/a81";
import { act98 } from "./acts/a98";
import { act15 } from "./acts/a15";
import { act26 } from "./acts/a26";
import { actFin } from "./acts/fin";
import { Gen06Text } from "./Captions";

export const GEN06_FRAMES = TOTAL;

export const SHOTS6: Shot[] = [...actHook(), ...act62(), ...act62k(), ...act81(), ...act98(), ...act15(), ...act26(), ...actFin()].sort((a, b) => a.from - b.from);

SHOTS6.forEach((s, i) => {
  const prev = i ? SHOTS6[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen06: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS6[i - 1].id : "frame 0"} (${prev})`);
});
if (SHOTS6[SHOTS6.length - 1].to !== TOTAL) throw new Error(`Gen06: last shot ends at ${SHOTS6[SHOTS6.length - 1].to}, not ${TOTAL}`);

/** the video; `text` burns in captions + generation label (off = clean picture for the stems); `voice` off = silent */
export const Gen06: React.FC<{ text?: boolean; voice?: boolean }> = ({ text = true, voice = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS6} />
    {text ? <Gen06Text /> : null}
    {voice ? <Audio src={staticFile("audio/gen06/voice.wav")} /> : null}
  </AbsoluteFill>
);
export const Gen06Captions: React.FC = () => <Gen06Text />;
