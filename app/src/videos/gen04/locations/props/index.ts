// Video 04 props (owner: props4): the through-line teacher's desk with its confiscation drawer + the hero props of
// shots 1, 2, 7, 9, 13, 14, 15, 16, 16b, 16c. See each file's header. Test composition: tests/PropsTest.tsx (Gen04Props).
export { TeacherDesk, DESK, REST, contentsFor, drawerOrigin, drawerPoint, deskPoint, heapTop } from "./desk";
export type { TeacherDeskProps, Item, DeskPose } from "./desk";
export { deskMotion, slamContact, slamKicks, dropPhone, dropItem } from "./motion";
export type { DeskEvent, Arrive } from "./motion";
export { StickerCard, TradingCard, CardFan, StickerPile, StickerBrick, Binder, BINDER, CARD_M, heapLayout } from "./cards";
export { Spinner, SPINNER_COLORS, SPIN, spinAngle, WheelSneaker, SHOE, FocusBox } from "./toys";
export { AlphaPhone, PHONE26, SmartWatch, WATCH_M, SmartGlasses, SchoolLaptop, LAPTOP_M, laptopScreenPoint, PhonePouch, POUCH, PouchCaddy } from "./gadgets";
export { Ruler, RULER_M, Shears, Comb } from "./tools";
export { TEACHER_HANDS, HAND_CARD, STICKERS, MONSTERS, LAPTOP, stickerFront, monsterCard, cardBack, stickerBack } from "./art";
export type { HandLook, LaptopScreen } from "./art";
export { PROPS_CAMS } from "./cams";
export type { CamSuggestion, LaptopPose } from "./cams";
export { fallPose, fallFrames } from "./kit";
