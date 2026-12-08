// READY - agent A: <LivingRoom era tod tvScreen lite /> + LIVING_MARKS / tvScreen(era) / RIG_LIVING. Plan in layout.ts (fireplace back-centre, tree back-right, TV back-left corner angled, sofa on the right wall facing -x, coffee table in the middle, armchair front-left).
// Video 06 living room (owner: agent A). <LivingRoom era tod tvScreen lite /> = one room box, five Christmases
// (e62 e81 e98 e15 e26), Christmas Eve or morning. Plan, marks and rigs: layout.ts (LIVING_MARKS, tvScreen(era)).
export { LivingRoom } from "./room";
export type { LivingRoomProps } from "./room";
export { LIVING_MARKS, RIG_LIVING, ROOM, FIRE, TREE, COFFEE, SOFA, TVS, MANTEL_Y, MANTEL_FRONT, tvScreen } from "./layout";
export type { Tod, TvSpec } from "./layout";
export { EraTV } from "./tv";
export type { TvScreenArg } from "./tv";
export { ChristmasTree, Gift, giftsFor, TREE_ERA, treeR } from "./tree";
export type { GiftSpec } from "./tree";
export { Fireplace, PotatoFace, KitPart, MantelTreats, Wreath, FIRE_ERA } from "./fireplace";
export { CoffeeTable, EraSofa, EraArmchair, EraRug, Sofa } from "./furniture";
export { commercialFrame, COMMERCIAL_FRAMES, yuleFrame, YULE_FRAMES, wrapPaper, tex6, santaLetter, LETTER_LINES, potatoSkin } from "./draw";
export { Letter, LETTER_SIZE, OpenGiftBox, WrapScraps, KitBox, KitLid, KIT_TRAY_DY } from "./props";
export type { OpenBoxProps } from "./props";
export { MPU, kidAt, writerAt, kidFace, castAt, castFace, xPose, xExpr, aPose, aExpr, pts, INK_ANCHORS } from "./people";
