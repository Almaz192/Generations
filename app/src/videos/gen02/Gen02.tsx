// Video 02 "Every Generation Runs America for a Day" — the edit. One table of shots, every frame from timeline.ts beats
// (anchored to the voice words); the acts live in acts/*.tsx, the screen layer (switches, titles, clocks, stamps) in
// acts/overlays.tsx. Frames 0 .. "Boomers'" are the hook (acts/hook.tsx: cut-on-the-word shots through the same table,
// plus the typed title on top, acts/hookTitle.tsx); the last frame is black and loops into it.
// No captions, SFX or music here (added in the mix).
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { useFonts } from "../../engine/fonts";
import { stampKick } from "../../engine/overlays";
import type { Kick } from "../../engine/camera";
import { B, TOTAL } from "./timeline";
import { HOOK_SHOTS, HOOK_END } from "./acts/hook";
import { HookTitle } from "./acts/hookTitle";
import { BOOMER_SHOTS } from "./acts/boomer";
import { GENX_SHOTS } from "./acts/genx";
import { MILL_SHOTS, M_FRIDAY_LAND } from "./acts/millennial";
import { GENZ_SHOTS } from "./acts/genz";
import { ALPHA_SHOTS } from "./acts/alpha";
import { Gen02Overlays } from "./acts/overlays";
import { WH_INK } from "./locations/WhiteHouse";
import type { InkOptions } from "../../engine/ink";

/** shots where the White House is in frame from afar get the softer house ink (WH_INK) unless they set their own */
const WH_SHOT_IDS = ["h-lawn", "h-night", "m-wh", "z-wh", "a-wh", "ml-yoga", "pg-party-wide", "pg-party-reveal"];
const withHouseInk = (shots: Shot[], ink: InkOptions | false) => shots.map((s) =>
  s.ink === undefined && WH_SHOT_IDS.some((id) => s.id.startsWith(id)) ? { ...s, ink: ink === false ? true : ink } : s);

export const GEN02_FRAMES = TOTAL;

/** add camera kicks to whichever shot holds each kick's frame (stamps from the screen layer) */
const withKicks = (shots: Shot[], kicks: Kick[]) => shots.map((s) => {
  const mine = kicks.filter(([f]) => f >= s.from && f < s.to);
  return mine.length ? { ...s, kicks: [...(s.kicks ?? []), ...mine] } : s;
});

export const SHOTS: Shot[] = withKicks(
  [...HOOK_SHOTS, ...BOOMER_SHOTS, ...GENX_SHOTS, ...MILL_SHOTS, ...GENZ_SHOTS, ...ALPHA_SHOTS],
  [stampKick(B.anthem + 2, 2.2), stampKick(B.yogaLaw, 2.2), stampKick(M_FRIDAY_LAND + 1, 2.4)],
);

// the table must tile [0, TOTAL) without gaps or overlaps (a typo in a beat shows up here, not as a black frame)
SHOTS.forEach((s, i) => {
  const prev = i ? SHOTS[i - 1].to : 0;
  if (s.from !== prev || s.to <= s.from) throw new Error(`Gen02: shot ${s.id} [${s.from}, ${s.to}) does not follow ${i ? SHOTS[i - 1].id : "frame 0"} (${prev})`);
});
if (!SHOTS.some((s) => s.to === HOOK_END)) throw new Error(`Gen02: no shot ends at the hook end (${HOOK_END})`);
if (SHOTS[SHOTS.length - 1].to !== TOTAL) throw new Error(`Gen02: last shot ends at ${SHOTS[SHOTS.length - 1].to}, not ${TOTAL}`);

export const Gen02: React.FC<{ whInk?: InkOptions | false }> = ({ whInk = WH_INK }) => {
  const f = useCurrentFrame();
  const shots = useMemo(() => withHouseInk(SHOTS, whInk), [whInk]);
  const fonts = useFonts();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Shots shots={shots} />
      {fonts ? <Gen02Overlays /> : null}
      {fonts && f < HOOK_END ? <HookTitle /> : null}
      <Audio src={staticFile("audio/gen02/voice.wav")} />
    </AbsoluteFill>
  );
};
