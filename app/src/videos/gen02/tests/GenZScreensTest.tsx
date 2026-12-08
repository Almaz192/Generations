// Test composition for the video-02 Gen Z screens (not part of the video): the vlog "A DAY IN THE LIFE OF THE
// PRESIDENT" (3 clips + app frame), the bills phone (NATIONAL BUDGET rejected at 12 likes, FREE CONCERT TICKETS passed
// past 1,000,000), and the floating-card variant.
// Frames: vlog 0-124 (5AM 3 · matcha 40 · signing 78) · bills phone 124-244 · floating posts 244-344
//         · bills phone with our in-post stamp instead of the shared <LawStamp> 344-464
import React from "react";
import { Shots, Shot } from "../../../engine/Stage";
import { billsFloatShot, billsShot, vlogShots } from "../locations/genz";

export const GENZ_SCREENS_FRAMES = 464;
const SHOTS: Shot[] = [
  ...vlogShots({ from: 0 }),
  billsShot({ from: 124, to: 244 }),
  billsFloatShot({ from: 244, to: 344 }),
  billsShot({ from: 344, to: 464, stamp: "post", id: "gz-bills-post" }),
];
export const GenZScreensTest: React.FC = () => <Shots shots={SHOTS} />;
