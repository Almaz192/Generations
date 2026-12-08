// Test composition for the video-03 phone props and screen inserts (not part of the video), composition "Gen03Screens".
// Frames: 0-45 brick phone on the carpet, "Mom calling" buzzing -> "1 missed call" (s11)
//         45-120 "3 missed calls" + a last buzz, then tilt-up / focus pull to the boy (s12; boy = stand-in card)
//         120-210 over the shoulder: the 2017 locator map in mom's hand (s13)
//         210-270 the story playing in the girl's hand at the party (s15 / s16 screen)
//         270-330 the posting moment: thumb on "Your story", "Posted!" (s15)
//         330-400 dad holds the 2026 tracker out to us, blurred behind (s18)
//         400-460 mom lit by the phone (screenGlowLight demo, s16 look)
import React from "react";
import { Shots, Shot } from "../../../engine/Stage";
import { brickShots, glowShot, map17Shot, postShot, story17Shot, tracker26Shot } from "../locations/screens";

export const GEN03_SCREENS_FRAMES = 460;
const SHOTS: Shot[] = [
  ...brickShots({ from: 0 }),
  map17Shot({ from: 120, to: 210 }),
  story17Shot({ from: 210, to: 270 }),
  postShot({ from: 270, to: 330 }),
  tracker26Shot({ from: 330, to: 400 }),
  glowShot({ from: 400, to: 460 }),
];
export const ScreensTest: React.FC = () => <Shots shots={SHOTS} />;
