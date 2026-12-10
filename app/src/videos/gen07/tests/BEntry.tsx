// Agent B's private entry (own bundle, does not touch Root.tsx): only the b4 / x1 / x2 / x3 shots of video 07.
//   npx remotion bundle src/videos/gen07/tests/BEntry.tsx --out-dir $STUDIO_TMP/gen07B-bundle
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots } from "../../../engine/Stage";
import { TOTAL } from "../timeline";
import { actX } from "../acts/ax";

const SHOTS = actX();
const Gen07B: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS} />
  </AbsoluteFill>
);
const Root: React.FC = () => <Composition id="Gen07B" component={Gen07B} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
registerRoot(Root);
