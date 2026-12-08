// Video 02 captions: the channel's caption layer (video 01 style, diagSoft shadow, 5 px stroke) fed with this video's
// captions.json (tools/captions/make_captions.py). Transparent composition -> PNG sequence -> alpha .mov overlay.
// The hook has its own big typed title (acts/hookTitle.tsx), so caption groups whose words start before the hook end
// ("Boomers'") are hidden (a group appears one frame before its first word, hence the +1).
import React from "react";
import CAPS from "../../../../videos/02-america/captions/captions.json";
import { CaptionsLayer, CaptionGroups } from "../gen01/Captions";
import { B } from "./timeline";

const HOOK_END = B.boomer;   // = acts/hook.tsx HOOK_END (not imported: keeps three.js out of this composition)
const ALL = CAPS as CaptionGroups;
const AFTER_HOOK: CaptionGroups = { ...ALL, groups: ALL.groups.filter((g) => g.f0 + 1 >= HOOK_END) };

export const Gen02Captions: React.FC<{ look?: string; strokePx?: number }> = ({ look = "diagSoft", strokePx = 5 }) => (
  <CaptionsLayer look={look} strokePx={strokePx} caps={AFTER_HOOK} />
);
