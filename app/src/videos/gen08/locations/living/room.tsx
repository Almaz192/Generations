// Video 08: <LivingRoom8 era tod clockTime tvScreen … /> — ONE room box in five eras without Christmas (agent A). See
// layout.ts for the plan and LIVING_MARKS. Animation (fire, TV picture, modem lights) follows the stage frame. `lite`:
// no ceiling, no extra point lights (far / composite views).
import React from "react";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import type { Era8 } from "../../eras";
import { ARMCHAIR, RIG_LIVING, SOFA, Tod } from "./layout";
import { LivingShell } from "./shell";
import { Fireplace } from "./fireplace";
import { EraTV, TvScreenArg } from "./tv";
import { CoffeeTable, CornerLamp, EndTable, EraArmchair, EraRug, EraSofa, WallDecor } from "./furniture";
import { PcCorner } from "./pc";

export type LivingRoom8Props = {
  era: Era8;
  tod: Tod;
  /** the clock's time in hours (4.25 = 4:15); s4 spins it an hour */
  clockTime?: number;
  /** the TV picture: a THREE.Texture, or a React node in the glass's local frame (see tv.tsx); null = off; omitted =
   *  era default (2017 / 2026 a nature show, older sets off) */
  tvScreen?: TvScreenArg;
  tvGlow?: string;
  tvLight?: number;
  lite?: boolean;
  rig?: boolean;            // default true: the room's own LookRig for `tod`
  rigOverrides?: RigProps;
  front?: boolean;          // the front wall (+z): only for cameras looking toward +z
  lamps?: number;           // lamps on (default: eve 1, day 0)
  fire?: number;            // fire light multiplier (eve only; default 1)
  hallLight?: number;       // the hall ceiling light (default 1)
  coffee?: boolean;         // the coffee table (default true)
  coffeeItems?: boolean;    // the candy dish on it (default true)
  armchair?: boolean;       // default true
  sofa?: boolean;           // default: all eras but 2002 (the PC desk stands there)
  pc?: boolean;             // default: 2002 only
  mantelAbove?: boolean;    // the picture over the mantel (eras with a shelf clock; default true)
  decor?: boolean;          // mantel décor (default true)
  children?: React.ReactNode;
};

export const LivingRoom8: React.FC<LivingRoom8Props> = ({ era, tod, clockTime = 4.25, tvScreen, tvGlow, tvLight = 1, lite = false, rig = true, rigOverrides, front = false, lamps, fire = 1, hallLight = 1, coffee = true, coffeeItems = true, armchair = true, sofa, pc, mantelAbove = true, decor = true, children }) => {
  const { f } = useStage();
  const lampOn = lamps ?? (tod === "eve" ? 1 : 0);
  const tod2: Tod = lampOn > 0 ? "eve" : tod;
  const showPc = pc ?? era === "e02";
  const showSofa = sofa ?? !showPc;
  return (
    <group>
      {rig ? <LookRig {...RIG_LIVING[tod]} {...rigOverrides} /> : null}
      <LivingShell era={era} tod={tod} front={front} lite={lite} env={tod === "eve" ? 0.4 : 0.55} hallLight={hallLight} />
      <EraRug era={era} />
      <Fireplace era={era} tod={tod} f={f} light={fire} clockTime={clockTime} lite={lite} above={mantelAbove} decor={decor} />
      <EraTV era={era} f={f} screen={tvScreen} glow={tvGlow} light={lite ? 0 : tvLight} />
      {showSofa ? <EraSofa era={era} pos={SOFA.pos} rotY={SOFA.rotY} len={SOFA.len} /> : null}
      {showPc ? <PcCorner f={f} /> : null}
      {coffee ? <CoffeeTable era={era} items={coffeeItems} /> : null}
      {armchair ? <EraArmchair era={era} pos={ARMCHAIR.pos} rotY={ARMCHAIR.rotY} /> : null}
      <EndTable pos={[-1.5, 0, 0.12]} era={era} tod={lite ? "day" : tod2} />
      {!lite ? <CornerLamp era={era} tod={tod2} pos={[2.05, 0, -1.2]} /> : null}
      <WallDecor era={era} />
      {children}
    </group>
  );
};
