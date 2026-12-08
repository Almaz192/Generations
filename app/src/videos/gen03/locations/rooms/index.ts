// Video 03 interiors, "one room box, five eras": one shell (shell.tsx) dressed as the 2002 living room, 2002 kitchen,
// 2017 living room and 2017 bedroom. Marks + rigs: layout.ts; suggested cameras: cams.ts.
export { RoomShell, FINISH } from "./shell";
export { LivingRoom02, OldCouch, VHSShelf, CeilingFan } from "./living02";
export { Kitchen02, PhoneDock, WallClock } from "./kitchen02";
export { LivingRoom17, Sectional, CarKeys } from "./living17";
export { Bedroom17 } from "./bedroom17";
export { CRT, TVStand, Controller, Cable, gameIndex } from "./crt";
export { Beanbag, FloorLamp, TableLamp, Drapes, MiniBlinds, FairySwag, Frame, Can, Mug } from "./furniture";
export { SHELL, R02, K02, R17, B17, RIGS } from "./layout";
export type { Dress } from "./layout";
export { ROOM_CAMS } from "./cams";
export type { CamSuggestion } from "./cams";
