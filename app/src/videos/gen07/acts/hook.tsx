// Video 07 act file — placeholder (owner: see docs/BRIEF_GEN07.md). Replace, keeping the export name and the exact frames.
import type { Shot } from "../../../engine/Stage";
import { B } from "../timeline";
import { placeholderShot } from "./common";
export const actHook = (): Shot[] => [
  placeholderShot("h1", B.h1, B.h2, "h1"),
  placeholderShot("h2", B.h2, B.b1, "h2"),
];
