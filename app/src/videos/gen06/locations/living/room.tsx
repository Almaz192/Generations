// Video 06: <LivingRoom era tod tvScreen lite /> — ONE room box in five Christmases (agent A). See layout.ts for the
// plan and LIVING_MARKS. Animation (fire, TV picture) follows the stage frame. `lite`: no ceiling, no extra point
// lights / reflections, fewer props (for far / composite views).
import React from "react";
import { LookRig, RigProps } from "../../../../engine/rig";
import { useStage } from "../../../../engine/context";
import type { Era6 } from "../../eras";
import { LIVING_MARKS, RIG_LIVING, ROOM, SOFA, Tod } from "./layout";
import { LivingShell } from "./shell";
import { ChristmasTree } from "./tree";
import { Fireplace } from "./fireplace";
import { EraTV, TvScreenArg } from "./tv";
import { CoffeeTable, CornerLamp, Curtains, EndTable, EraArmchair, EraRug, EraSofa, WallDecor } from "./furniture";

export type LivingRoomProps = {
  era: Era6;
  tod: Tod;
  /** the TV picture: a THREE.Texture, or a React node drawn in the glass's local frame (see tv.tsx); null = off;
   *  omitted = era default (2015 / 2026 yule log, older sets off) */
  tvScreen?: TvScreenArg;
  tvGlow?: string;          // colour of the TV light (default from the picture)
  tvLight?: number;         // TV light strength (default 1)
  lite?: boolean;
  rig?: boolean;            // default true: the room's own LookRig for `tod`
  rigOverrides?: RigProps;
  front?: boolean;          // the front wall (+z): only for cameras looking toward +z
  potato?: boolean;         // the potato-face on the mantel (default true)
  cookies?: boolean;        // cookie plate + milk on the mantel (default true)
  gifts?: boolean | number[]; // gifts under the tree (true = all, or indices to keep)
  lamps?: number;           // lamps on (default: eve 1, morning 0)
  treeLights?: number;      // default 1
  fire?: number;            // fire light multiplier (default 1)
  coffee?: boolean;         // the coffee table (default true)
  coffeeItems?: boolean;    // the candy dish on it (default true)
  armchair?: boolean;       // default true
  mantelAbove?: boolean;    // the picture / wreath over the mantel (default true)
  children?: React.ReactNode;
};

export const LivingRoom: React.FC<LivingRoomProps> = ({ era, tod, tvScreen, tvGlow, tvLight = 1, lite = false, rig = true, rigOverrides, front = false, potato = true, cookies = true, gifts = true, lamps, treeLights = 1, fire = 1, coffee = true, coffeeItems = true, armchair = true, mantelAbove = true, children }) => {
  const { f } = useStage();
  const lampOn = lamps ?? (tod === "eve" ? 1 : 0);
  const tod2: Tod = lampOn > 0 ? "eve" : tod;
  return (
    <group>
      {rig ? <LookRig {...RIG_LIVING[tod]} {...rigOverrides} /> : null}
      <LivingShell era={era} tod={tod} front={front} lite={lite} env={tod === "eve" ? 0.4 : 0.55} />
      <Curtains era={era} />
      <EraRug era={era} />
      <Fireplace era={era} tod={tod} f={f} light={fire} potato={potato} cookies={cookies} lite={lite} above={mantelAbove} />
      <ChristmasTree era={era} tod={tod} f={f} gifts={gifts} lights={treeLights} lite={lite} />
      <EraTV era={era} f={f} screen={tvScreen} glow={tvGlow} light={lite ? 0 : tvLight} />
      <EraSofa era={era} pos={SOFA.pos} len={SOFA.len} />
      <EndTable pos={[2.42, 0, 1.92]} era={era} tod={lite ? "morning" : tod2} />
      {coffee ? <CoffeeTable era={era} items={coffeeItems} /> : null}
      {armchair ? <EraArmchair era={era} pos={LIVING_MARKS.armchair} rotY={2.45} /> : null}
      {!lite ? <CornerLamp era={era} tod={tod2} pos={[-2.45, 0, 1.75]} /> : null}
      <WallDecor era={era} />
      {/* the window: a cool night spill (eve) or daylight (morning) entering by it */}
      {!lite ? (tod === "eve"
        ? <pointLight position={[(ROOM.win.x0 + ROOM.win.x1) / 2, 1.5, ROOM.z0 + 0.4]} color="#4a64b0" intensity={0.35} distance={3} decay={2} />
        : <pointLight position={[(ROOM.win.x0 + ROOM.win.x1) / 2, 1.6, ROOM.z0 + 0.5]} color="#eef2ff" intensity={2.4} distance={6} decay={1.6} />) : null}
      {children}
    </group>
  );
};
