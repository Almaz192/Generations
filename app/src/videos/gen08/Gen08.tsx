// Video 08 "How did every generation ask their crush out?" — the edit. The acts (one owner each, acts/*.tsx) are merged
// in time order and must tile [0, TOTAL) exactly; every frame comes from timeline.ts beats (anchored to the voice words).
// Era changes crossfade (ERA_XFADE) with a grade wave (eras.ts eraGradeIn). Hook title + captions + generation label
// burned in (Captions.tsx); SFX / music added in the mix. Director's file: agents do not edit it.
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { TOTAL } from "./timeline";
import { actHook } from "./acts/hook";
import { act62 } from "./acts/a62";
import { act62k } from "./acts/a62k";
import { act86 } from "./acts/a86";
import { act02 } from "./acts/a02";
import { act17 } from "./acts/a17";
import { act26 } from "./acts/a26";
import { actFin } from "./acts/fin";
import { Gen08Text } from "./Captions";

export const GEN08_FRAMES = TOTAL;

export const SHOTS8: Shot[] = [...actHook(), ...act62(), ...act62k(), ...act86(), ...act02(), ...act17(), ...act26(), ...actFin()].sort((a, b) => a.from - b.from);

SHOTS8.forEach((s, i) => {
  const prev = i ? SHOTS8[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen08: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS8[i - 1].id : "frame 0"} (${prev})`);
});
if (SHOTS8[SHOTS8.length - 1].to !== TOTAL) throw new Error(`Gen08: last shot ends at ${SHOTS8[SHOTS8.length - 1].to}, not ${TOTAL}`);

/** the video; `text` burns in title + captions + generation label (off = clean picture for the stems); `voice` off = silent */
export const Gen08: React.FC<{ text?: boolean; voice?: boolean }> = ({ text = true, voice = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS8} />
    {text ? <Gen08Text /> : null}
    {voice ? <Audio src={staticFile("audio/gen08/voice.wav")} /> : null}
  </AbsoluteFill>
);
export const Gen08Captions: React.FC = () => <Gen08Text />;
