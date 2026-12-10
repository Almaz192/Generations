// Video 07 (agent B): cast helpers. Poses / ids / exprs of cast7 (videos/07-fake-sick/CAST.md) are used the moment they
// exist in characters/styles/extras.js; until then the stand-ins (existing poses) are used.
import { POSE_FRAMES, EXTRA_EXPRS, OUTFITS } from "../../../../engine/crowd";
import type { ExtraPose, ExtraExpr, ExtraId, Outfit } from "../../../../engine/crowd";

export const hasPose = (p: string) => p in POSE_FRAMES;
export const hasExpr = (e: string) => (EXTRA_EXPRS as string[]).includes(e);
export const hasOutfit = (o: string) => (OUTFITS as string[]).includes(o);
/** `want` if cast7 drew it, else the stand-in `fb` */
export const xPose = (want: string, fb: string) => (hasPose(want) ? want : fb) as ExtraPose;
export const xExpr = (want: string, fb: string) => (hasExpr(want) ? want : fb) as ExtraExpr;
export const xOutfit = (want: string, fb: string) => (hasOutfit(want) ? want : fb) as Outfit;
/** number of frames of a pose (1 when unknown) */
export const poseFrames = (p: string) => (POSE_FRAMES as Record<string, number>)[p] ?? 1;
export const eid = (i: string) => i as ExtraId;
export const outf = (o: string) => o as Outfit;
export const pose = (p: string) => p as ExtraPose;
export const expr = (e: string) => e as ExtraExpr;
