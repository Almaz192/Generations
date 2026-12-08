// Gen02PartyGenerals (test, not part of the video): the two crowd set pieces at their default beats.
//   0-125    generals in front of the Europe map (Boomers' America, era70s): wide 0-39, boomer 40-65, row 66-125
//   130-261  the Gen Z party on the White House lawn (neonZ): wide 130-185, stage 186-223, reveal 224-261
// Stills (tag pg): 20 / 52 / 84 / 110 generals; 140 / 175 / 200 / 220 / 228 / 245 / 258 party.
import React from "react";
import { Shots } from "../../../engine/Stage";
import { generalsShots, GENERALS_BEATS } from "../locations/boomer";
import { partyShots, PARTY_BEATS } from "../locations/genz/party";

export const PG_GEN_FROM = 0;
export const PG_PARTY_FROM = GENERALS_BEATS.end + 4;
export const PG_TEST_FRAMES = PG_PARTY_FROM + PARTY_BEATS.end;

const SHOTS = [...generalsShots({ from: PG_GEN_FROM, to: PG_PARTY_FROM }), ...partyShots({ from: PG_PARTY_FROM })];

export const PartyGeneralsTest: React.FC = () => <Shots shots={SHOTS} />;
