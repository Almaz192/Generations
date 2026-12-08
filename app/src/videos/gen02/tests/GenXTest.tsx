// Gen X act (video 02, 11 AM) set pieces test, not part of the video. Shots at their real lengths (voice/words.json):
//   0-66 highway ("Every car on the road is now a DeLorean.", doors up in sync at 27)
//   66-226 stadium ("And the new national anthem is Billie Jean ... stands up...", crowd stands at 66+140)
//   226-290 moonwalk ("...and moonwalks." + tail)
// Stills (tag gx): 4 30 45 | 70 130 210 222 | 230 260
import React from "react";
import { Shots } from "../../../engine/Stage";
import { highwayShots, stadiumShots, moonwalkShots } from "../locations/genx";

export const GENX_TEST_FRAMES = 290;
const SHOTS = [...highwayShots({ from: 0 }), ...stadiumShots({ from: 66 }), ...moonwalkShots({ from: 226 })];
export const GenXTest: React.FC = () => <Shots shots={SHOTS} />;
