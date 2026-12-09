// Composition registry. Each video adds its composition here (see the generations-short skill, step 5).
// "SetupCheck" is a 1-frame placeholder that only proves the install works; delete it once a real video exists.
// "EngineTest" / "EngineXfade" exercise the render engine (src/engine): cards, counters, labels, camera, DOF, post, crossfades.
import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { EngineTest, ENGINE_TEST_FRAMES, EngineXfade, ENGINE_XFADE_FRAMES, EngineAssets } from "./engine/EngineTest";
import { LookTest } from "./videos/gen01/LookTest";
import { MillennialTest, MILL_TEST_FRAMES } from "./videos/gen01/tests/MillennialTest";
import { BlockworldTest, BLOCK_TEST_FRAMES } from "./videos/gen01/tests/BlockworldTest";
import { Gen01, GEN01_FRAMES } from "./videos/gen01/Gen01";
import { Gen01Captions } from "./videos/gen01/Captions";
import { GenZTest, GENZ_TEST_FRAMES } from "./videos/gen01/tests/GenZTest";
import { BoomerTest, BOOMER_TEST_FRAMES } from "./videos/gen01/tests/BoomerTest";
import { OverlaysTest, OVERLAYS_TEST_FRAMES } from "./videos/gen02/tests/OverlaysTest";
import { GenZScreensTest, GENZ_SCREENS_FRAMES } from "./videos/gen02/tests/GenZScreensTest";
import { WhiteHouseTest, WH_TEST_FRAMES } from "./videos/gen02/tests/WhiteHouseTest";
import { AlphaTest, ALPHA_TEST_FRAMES } from "./videos/gen02/tests/AlphaTest";
import { CrowdTest, CROWD_TEST_FRAMES } from "./videos/gen02/tests/CrowdTest";
import { GenXTest, GENX_TEST_FRAMES } from "./videos/gen02/tests/GenXTest";
import { PartyGeneralsTest, PG_TEST_FRAMES } from "./videos/gen02/tests/PartyGeneralsTest";
import { Gen02MillennialTest, GEN02_MILL_FRAMES } from "./videos/gen02/tests/MillennialTest";
import { Gen02, GEN02_FRAMES } from "./videos/gen02/Gen02";
import { Gen02Captions } from "./videos/gen02/Captions";
import { RoomsTest, ROOMS_TEST_FRAMES } from "./videos/gen03/tests/RoomsTest";
import { ScreensTest, GEN03_SCREENS_FRAMES } from "./videos/gen03/tests/ScreensTest";
import { StreetTest, STREET_TEST_FRAMES } from "./videos/gen03/tests/StreetTest";
import { KidsTest, KIDS_TEST_FRAMES } from "./videos/gen03/tests/KidsTest";
import { Gen03, Gen03Captions, GEN03_FRAMES } from "./videos/gen03/Gen03";
import { OutsideTest, GEN04_OUTSIDE_FRAMES } from "./videos/gen04/tests/OutsideTest";
import { SchoolTest, SCHOOL_TEST_FRAMES } from "./videos/gen04/tests/SchoolTest";
import { PropsTest, PROPS_TEST_FRAMES } from "./videos/gen04/tests/PropsTest";
import { Gen04, Gen04Captions, GEN04_FRAMES } from "./videos/gen04/Gen04";
import { Gen05, Gen05Captions, GEN05_FRAMES } from "./videos/gen05/Gen05";
import { Gen06, Gen06Captions, GEN06_FRAMES } from "./videos/gen06/Gen06";
import { Gen07, Gen07Captions, GEN07_FRAMES } from "./videos/gen07/Gen07";
import { Gen08, Gen08Captions, GEN08_FRAMES } from "./videos/gen08/Gen08";

const SetupCheck: React.FC = () => <AbsoluteFill style={{ backgroundColor: "#f5eddc" }} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="SetupCheck" component={SetupCheck} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EngineTest" component={EngineTest} durationInFrames={ENGINE_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EngineXfade" component={EngineXfade} durationInFrames={ENGINE_XFADE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen01" component={Gen01} durationInFrames={GEN01_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen01Captions" component={Gen01Captions} durationInFrames={GEN01_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen01LookTest" component={LookTest} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{}} />
    <Composition id="EngineAssets" component={EngineAssets} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="Gen01LocMill" component={MillennialTest} durationInFrames={MILL_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen01LocBlock" component={BlockworldTest} durationInFrames={BLOCK_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen01LocGenZ" component={GenZTest} durationInFrames={GENZ_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen01LocBoomer" component={BoomerTest} durationInFrames={BOOMER_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02Overlays" component={OverlaysTest} durationInFrames={OVERLAYS_TEST_FRAMES} fps={30} width={1080} height={1920} defaultProps={{}} />
    <Composition id="Gen02GenZScreens" component={GenZScreensTest} durationInFrames={GENZ_SCREENS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02WhiteHouse" component={WhiteHouseTest} durationInFrames={WH_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02Alpha" component={AlphaTest} durationInFrames={ALPHA_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02Crowd" component={CrowdTest} durationInFrames={CROWD_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02GenX" component={GenXTest} durationInFrames={GENX_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02PartyGenerals" component={PartyGeneralsTest} durationInFrames={PG_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02Millennial" component={Gen02MillennialTest} durationInFrames={GEN02_MILL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02" component={Gen02} durationInFrames={GEN02_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen02Captions" component={Gen02Captions} durationInFrames={GEN02_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen03Rooms" component={RoomsTest} durationInFrames={ROOMS_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen03Screens" component={ScreensTest} durationInFrames={GEN03_SCREENS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen03Street" component={StreetTest} durationInFrames={STREET_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen03Kids" component={KidsTest} durationInFrames={KIDS_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen03" component={Gen03} durationInFrames={GEN03_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true }} />
    <Composition id="Gen03Captions" component={Gen03Captions} durationInFrames={GEN03_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen04Outside" component={OutsideTest} durationInFrames={GEN04_OUTSIDE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen04School" component={SchoolTest} durationInFrames={SCHOOL_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen04Props" component={PropsTest} durationInFrames={PROPS_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen04" component={Gen04} durationInFrames={GEN04_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true }} />
    <Composition id="Gen04Captions" component={Gen04Captions} durationInFrames={GEN04_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen05" component={Gen05} durationInFrames={GEN05_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true, voice: true }} />
    <Composition id="Gen05Captions" component={Gen05Captions} durationInFrames={GEN05_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen06" component={Gen06} durationInFrames={GEN06_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true, voice: true }} />
    <Composition id="Gen06Captions" component={Gen06Captions} durationInFrames={GEN06_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen07" component={Gen07} durationInFrames={GEN07_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true, voice: true }} />
    <Composition id="Gen07Captions" component={Gen07Captions} durationInFrames={GEN07_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Gen08" component={Gen08} durationInFrames={GEN08_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ text: true, voice: true }} />
    <Composition id="Gen08Captions" component={Gen08Captions} durationInFrames={GEN08_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
