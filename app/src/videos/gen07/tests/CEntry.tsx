// Agent C's private entry (own bundle, does not touch Root.tsx): only the m1-m3 + z1-z3 shots of video 07.
//   npx remotion bundle src/videos/gen07/tests/CEntry.tsx --out-dir $STUDIO_TMP/gen07C-bundle
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots } from "../../../engine/Stage";
import { TOTAL } from "../timeline";
import { actM } from "../acts/am";
import { act17 } from "../acts/a17";

const SHOTS = [...actM(), ...act17()];
const Gen07C: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS} />
  </AbsoluteFill>
);
const Root: React.FC = () => <Composition id="Gen07C" component={Gen07C} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
registerRoot(Root);
