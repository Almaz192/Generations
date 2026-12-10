// READY - agent A: <LivingRoom8 era tod clockTime tvScreen … /> + LIVING_MARKS / ARMCHAIR_SOLES / sofaSoles(i) / tvScreen(era) / CLOCK_FACE / stepPoint(k) / RIG_LIVING. Plan in layout.ts (TV back-left, fireplace + clock back-centre, hall doorway + stairs back-right, armchair left of centre = the loop spot, sofa right of centre, coffee table front, 2002 PC desk in the sofa's place).
// Video 08 living room (owner: agent A). A non-Christmas copy of video 06's room box in five eras (e62 e86 e02 e17
// e26), day or evening. Only agent A uses it.
export { LivingRoom8 } from "./room";
export type { LivingRoom8Props } from "./room";
export { LIVING_MARKS, RIG_LIVING, ROOM, FIRE, COFFEE, SOFA, ARMCHAIR, ARMCHAIR_SOLES, PC, DOOR, HALL, STAIRS, TVS, MANTEL_Y, CLOCK_POS, sofaSoles, armchairPt, sofaPt, pcPt, stepPoint, tvScreen, LOOP_CAM, WIDE_CAM, SEAT_Y } from "./layout";
export type { Tod, TvSpec } from "./layout";
export { EraTV } from "./tv";
export type { TvScreenArg } from "./tv";
export { Fireplace, FIRE_ERA } from "./fireplace";
export { EraClock, MantelDecor, CLOCK_FACE } from "./clock";
export { CoffeeTable, EraSofa, EraArmchair, EraRug, Sofa } from "./furniture";
export { PcCorner, PC_MON_X } from "./pc";
export { Tablet8, TAB8 } from "./tablet";
export { baseballFrame, BALL_FRAMES, tvShow, searchScreen, SEARCH_Q, familySnap, tex8 } from "./draw";
export { MPU, kidAt, writerAt, seatedAt, deskAt, kidFace, castAt, castFace, xId, xOutfit, xPose, xExpr, aPose, aExpr, pts, hasId, INK_ANCHORS } from "./people";
export type { Gen8 } from "./people";
export { Newspaper8, Phone8, Bouquet8, heldFrame } from "./props";
export { newsPage } from "./draw";
