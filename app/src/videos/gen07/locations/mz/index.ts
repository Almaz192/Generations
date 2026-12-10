// Video 07 (agent C): shared bits of the 2001 + 2017 bedroom shots (acts/am.tsx, acts/a17.tsx): the era kids, where
// the parent stands (doorway / bedside), the "corner" camera that sees the bed AND the door in one 9:16 frame.
import type { V3 } from "../../../../engine/camera";
import type { CrowdPerson, ExtraId, Outfit } from "../../../../engine/crowd";
import { OUTFITS } from "../../../../engine/crowd";
import { extraInfo } from "../../../../engine/crowd";
import { SICKROOM_MARKS as M, DOOR, BEDSIDE } from "../bedroom";

const outfit = (want: string, fb: Outfit) => ((OUTFITS as string[]).includes(want) ? want : fb) as Outfit;
/** the same pajamas as A's hook (acts/hook.tsx KIDS): a kid keeps his clothes from the hook to his own shots */
export const MILL = { id: "kidMill" as ExtraId, outfit: outfit("pj01", "pajamas"), colors: { top: "#e8743a", pants: "#3a5a8a", trim: "#2a3a5a" }, seed: 3 };
export const ZEE = { id: "kidZ" as ExtraId, outfit: outfit("pj17", "pajamas"), colors: { top: "#c8c4d8", pants: "#5a5a6a", trim: "#8a86a0" }, seed: 4 };

/** a parent standing in the doorway (soles, world): the card plane just inside the open door */
export const DOOR_STAND: V3 = [DOOR.pos[0] - 0.04, 0, DOOR.pos[2]];
/** a parent at the bedside (screen-right of the kid, the door side) */
export const BED_STAND: V3 = BEDSIDE.pos;

export const MPU = 0.0046;
/** world point of an extra's head centre / of a pose anchor (cell point) for a card whose soles are at `pos` */
export const headOf = (id: ExtraId, pose: string, frame: number, pos: V3, scale = 1, flip = false): V3 => {
  const h = extraInfo(id, pose, frame).head;
  return [pos[0] + (h.cx - 150) * MPU * scale * (flip ? -1 : 1), pos[1] + (500 - h.cy) * MPU * scale, pos[2]];
};
export type { CrowdPerson };
export { M };

/** the sitter's spot for the corner shots (m1, z2, z3): 0.3 m nearer the foot of the bed so the nightstand lamp (which
 *  stands between the back-left corner camera and the kid) is not in front of him; invisible in the other angles */
export const KID_CORNER: V3 = [M.kidSit[0] + 0.12, M.kidSit[1], M.kidSit[2] + 0.3];
/** Gen Z's spot in the corner shots: a touch further right so the 2017 ring-light pole is not behind her head */
export const ZEE_CORNER: V3 = [KID_CORNER[0] - 0.04, KID_CORNER[1], KID_CORNER[2] + 0.17];
/** a parent standing just inside the room, a few steps from the door (the corner shots frame her big: m1, z2/z3) */
export const MOM_IN: V3 = [1.05, 0, 0.45];
