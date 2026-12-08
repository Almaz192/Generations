// Alpha's blocky game (L2) inside the edit: "the richest kid on the server" and, a year later, the empty server.
import React from "react";
import { useStage } from "../../engine/context";
import { Card, headTop } from "../../engine/cast";
import { MoneyCounter } from "../../engine/labels";
import type { V3 } from "../../engine/camera";
import type { Shot } from "../../engine/Stage";
import { Blockworld, BlockRig, BLOCK, BLOCK_CAMS, skinAt, alphaHop, DEFAULT_SKIN } from "./locations/Blockworld";
import { B, counterAt } from "./timeline";
import { cashEyes } from "./PlazaCast";

const A = BLOCK.pedestalTop as V3;

const RichAlpha: React.FC<{ size?: number }> = ({ size = 0.3 }) => {
  const { f, cam } = useStage();
  const c = counterAt("alpha", f);
  return (
    <>
      <Card gen="alpha" pos={A} expr={[[0, "logo"], [B.cheer, "laugh"], [B.spin0 + 30, "happy"]]} pose={[[0, "default"], [B.cheer, "cheer"]]}
        colors={skinAt(f, B.game + 4, 6, B.react)} extra={f < B.cheer ? cashEyes(f, B.coinEyes) : undefined} />
      <MoneyCounter size={size} pos={headTop("alpha", A, { camPos: cam.pos, gap: 0.55 })} value={c.value} spin={c.spin} state={c.state} stateAt={c.stateAt} seed={3} />
    </>
  );
};

const LonelyAlpha: React.FC = () => {
  const { f, cam } = useStage();
  const pos: V3 = [A[0], A[1] + alphaHop(f, B.yAlpha), A[2]];
  return (
    <>
      <Card gen="alpha" pos={pos} shadowY={A[1]} expr="happy" colors={DEFAULT_SKIN} />
      <MoneyCounter size={0.34} pos={headTop("alpha", [A[0], A[1], A[2]], { camPos: cam.pos, gap: 0.55 })} value={0} seed={3} />
    </>
  );
};

const mid = B.bow + 14;
export const GAME_SHOTS: Shot[] = [
  {
    id: "game-king", from: B.game, to: mid, look: "game", xfade: 10, cam: BLOCK_CAMS.king(B.game, mid), dof: { blur: 7, focus: [0, 1.8, 0] },
    scene: () => (<><BlockRig /><Blockworld petsAt={B.game + 8} coinsAt={B.cheer + 2} bowAt={B.bow} skinFx={{ from: B.game + 4, until: mid }} /><RichAlpha /></>),
  },
  {
    id: "game-wide", from: mid, to: B.react, look: "game", cam: BLOCK_CAMS.wide(mid, B.react), dof: { blur: 2.5, focus: [0, 1.5, 0] },
    scene: () => (<><BlockRig /><Blockworld petsAt={B.game + 8} petGap={1} coinsAt={B.cheer + 2} bowAt={B.bow} /><RichAlpha size={0.62} /></>),
  },
];

export const YEAR_GAME_SHOT: Shot = {
  id: "y-alpha", from: B.yAlpha, to: B.yZ, look: "game", cam: BLOCK_CAMS.empty(B.yAlpha, B.yZ), dof: { blur: 5, focus: [0, 1.8, 0] },
  scene: () => (<><BlockRig /><Blockworld mode="empty" /><LonelyAlpha /></>),
};
