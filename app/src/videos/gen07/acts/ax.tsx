// Video 07 act file — placeholder (owner: see docs/BRIEF_GEN07.md). Replace, keeping the export name and the exact frames.
import type { Shot } from "../../../engine/Stage";
import { B } from "../timeline";
import { placeholderShot } from "./common";
export const actX = (): Shot[] => [
  placeholderShot("b4", B.b4, B.x1, "b4"),
  placeholderShot("x1", B.x1, B.x2, "x1"),
  placeholderShot("x2", B.x2, B.x3, "x2"),
  placeholderShot("x3", B.x3, B.z1, "x3"),
];
