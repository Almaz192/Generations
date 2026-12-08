// Video 06 (agent B): cast helpers. Poses / ids of the cast agent (videos/06-santa/CAST.md) are used the moment they
// exist in characters/styles/extras.js; until then the stand-ins (existing poses) are used.
import { POSE_FRAMES, EXTRA_EXPRS, EXTRA_IDS } from "../../../../engine/crowd";
import type { ExtraPose, ExtraExpr, ExtraId, Outfit } from "../../../../engine/crowd";

export const hasPose = (p: string) => p in POSE_FRAMES;
export const hasId = (id: string) => (EXTRA_IDS as string[]).includes(id);
export const xPose = (want: string, fb: ExtraPose) => (hasPose(want) ? want : fb) as ExtraPose;
export const xExpr = (want: string, fb: ExtraExpr) => ((EXTRA_EXPRS as string[]).includes(want) ? want : fb) as ExtraExpr;
export const xId = (want: string, fb: ExtraId) => (hasId(want) ? want : fb) as ExtraId;
export type { Outfit };
import { OUTFITS } from "../../../../engine/crowd";
export const xOutfit = (want: string, fb: Outfit) => ((OUTFITS as string[]).includes(want) ? want : fb) as Outfit;
/** cast6 names that may not be in engine/crowd.tsx's unions yet (the runtime tables already have them) */
export const pose = (p: string) => p as ExtraPose;
export const expr = (e: string) => e as ExtraExpr;
export const eid = (i: string) => i as ExtraId;
export const outf = (o: string) => o as Outfit;
