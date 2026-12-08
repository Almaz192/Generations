// Blockworld (L2) test: three shots on the location, not part of the video.
//   0-84    king   low orbit on the pedestal: skins flip every 6 f, pets pop, coins thrown, crowd bows behind
//   84-150  wide   crane over the bowing crowd with the coin shower
//   150-210 empty  a year later: empty plaza, Alpha in the grey starter skin, bouncing
// Stills: frames 40 / 70 (king), 106 (wide), 180 (empty).
import React from "react";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { useStage } from "../../../engine/context";
import { Card } from "../../../engine/cast";
import type { V3 } from "../../../engine/camera";
import { Blockworld, BlockRig, BLOCK, BLOCK_CAMS, BLOCK_KEEPOUT, skinAt, alphaHop, DEFAULT_SKIN } from "../locations/Blockworld";

export const BLOCK_TEST_FRAMES = 210;
// inputProps { king: "king" | "kingLow" | "kingCrowd" } picks the camera of the first shot
const kingCam = ((getInputProps() as { king?: string }).king ?? "king") as "king" | "kingLow" | "kingCrowd";
const A = BLOCK.pedestalTop;

const Alpha: React.FC<{ skinFrom?: number; cheerAt?: number; empty?: boolean }> = ({ skinFrom = 0, cheerAt = 0, empty }) => {
  const { f } = useStage();
  if (empty) {
    const pos: V3 = [A[0], A[1] + alphaHop(f, 150), A[2]];
    return <Card gen="alpha" pos={pos} shadowY={A[1]} expr="happy" colors={DEFAULT_SKIN} />;
  }
  return <Card gen="alpha" pos={A} expr={[[0, "happy"], [cheerAt, "laugh"]]} pose={[[0, "default"], [cheerAt, "cheer"]]} colors={skinAt(f, skinFrom)} />;
};

const shots: Shot[] = [
  {
    id: "king", from: 0, to: 84, look: "game", cam: (BLOCK_CAMS[kingCam] ?? BLOCK_CAMS.king)(0, 84), dof: { blur: 7, focus: [0, 1.8, 0] },
    scene: () => (<>
      <BlockRig />
      <Blockworld petsAt={8} coinsAt={14} bowAt={26} skinFx={{ from: 4, until: 84 }} keepOut={kingCam === "kingCrowd" ? BLOCK_KEEPOUT.crowd : undefined} />
      <Alpha skinFrom={4} cheerAt={14} />
    </>),
  },
  {
    id: "wide", from: 84, to: 150, look: "game", cam: BLOCK_CAMS.wide(84, 150), dof: { blur: 2.5, focus: [0, 1.5, 0] },
    scene: () => (<>
      <BlockRig />
      <Blockworld petsAt={60} petGap={1} coinsAt={90} bowAt={96} />
      <Alpha skinFrom={60} cheerAt={60} />
    </>),
  },
  {
    id: "empty", from: 150, to: 210, look: "game", cam: BLOCK_CAMS.empty(150, 210), dof: { blur: 5, focus: [0, 1.8, 0] },
    scene: () => (<>
      <BlockRig />
      <Blockworld mode="empty" />
      <Alpha empty />
    </>),
  },
];

export const BlockworldTest: React.FC = () => <Shots shots={shots} />;
