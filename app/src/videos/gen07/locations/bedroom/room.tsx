// Video 07 (agent A): <SickRoom era light lampOn lite front /> — the kid's bedroom on a school-day morning, ONE room box
// re-dressed for five eras. The bed, the nightstand and the bedside lamp never move (layout.ts SICKROOM_MARKS, HOOK_CAM).
// Animation (lava lamp, the 2001 CRT game) follows the stage frame.
import React from "react";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import type { Era7 } from "../../eras";
import { RIG_SICK } from "./layout";
import { SickShell } from "./shell";
import { EraBed, Nightstand, BedLamp } from "./bed";
import { EraProps } from "./props";

export type SickRoomProps = {
  era: Era7;
  /** daylight strength (window key + fill), default 1 */
  light?: number;
  /** the bedside lamp on (default 1) */
  lampOn?: number;
  /** 1962: the bare bulb glows hotter (0..1, b2) */
  heat?: number;
  /** no ceiling, no env / extra lights, fewer floor props (far / composite views) */
  lite?: boolean;
  /** the front wall (+z): only for cameras looking toward +z */
  front?: boolean;
  rig?: boolean;
  rigOverrides?: RigProps;
  doorOpen?: number;
  /** where the sitter's legs make the duvet ridge (world x; default the kid's sitting spot) */
  legX?: number;
  /** 2026 LED strip (default 1), 2017 ring light (default 0.6) */
  led?: number;
  ring?: number;
  children?: React.ReactNode;
};

export const SickRoom: React.FC<SickRoomProps> = ({ era, light = 1, lampOn = 1, heat = 0, lite = false, front = false, rig = true, rigOverrides, doorOpen = 1.2, legX, led = 1, ring = 0.6, children }) => {
  const { f } = useStage();
  return (
    <group>
      {rig ? <LookRig {...RIG_SICK} keyI={RIG_SICK.keyI * light} fillI={RIG_SICK.fillI * light} {...rigOverrides} /> : null}
      <SickShell era={era} front={front} lite={lite} doorOpen={doorOpen} env={0.5} />
      <EraBed era={era} legX={legX} />
      <Nightstand era={era} />
      <BedLamp era={era} on={lampOn} heat={heat} t={f} />
      <EraProps era={era} f={f} lite={lite} led={led} ring={ring} />
      {children}
    </group>
  );
};
