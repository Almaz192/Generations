// Video 07 render entry that registers only Gen07 (does not import Root.tsx, so another video's broken WIP files cannot
// break this bundle). Same component and props as the Root composition.
//   npx remotion bundle src/videos/gen07/tests/Draft07Entry.tsx --out-dir $STUDIO_TMP/gen07-bundle
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Gen07, GEN07_FRAMES } from "../Gen07";

const Root: React.FC = () => (
  <Composition id="Gen07" component={Gen07} durationInFrames={GEN07_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true, voice: true }} />
);
registerRoot(Root);
