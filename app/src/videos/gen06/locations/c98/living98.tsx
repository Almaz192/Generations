// Video 06, agent C: the living room of s7 (Christmas morning 1998). Agent A's <LivingRoom era="e98" tod="morning" />
// (gen06/locations/living) replaces the stand-in below the moment living/index.ts says `// READY`.
import React from "react";
import { LivingRoom } from "../living";

export const LIVING_READY = true;

/** Christmas morning 1998: agent A's room (e98 grey CRT, mini-light tree, mantel with stockings, daylight window) */
export const Living98: React.FC<{ rig?: boolean }> = ({ rig = true }) => <LivingRoom era="e98" tod="morning" rig={rig} />;
