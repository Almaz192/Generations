// READY - agent A: <SickRoom era light lampOn heat lite front /> + SICKROOM_MARKS / HOOK_CAM / RIG_SICK + <GlassThermometer reading pos rot scale />
// NEW (v2, 2026-12-10): DOOR (a grown-up standing IN the open doorway: pos = soles, head, facing, card light) + DOOR_CAM (bed-side
// two-shot: kid screen-left, doorway screen-right; pass front to SickRoom if your camera sees the front wall), BEDSIDE (Mom at
// the bedside on the door side, leaning over the kid) + BEDSIDE_CAM; the door is open and the lit, lived-in hall is hall.tsx.
// Video 07 bedroom (owner: agent A). ONE room box, five eras (e62 e86 e01 e17 e26), school-day morning. Plan + marks in
// layout.ts (bed headboard on the back wall, nightstand + bedside lamp screen-left, window screen-right, door on the
// right wall near the front). A kid sitting up in bed: card soles = SICKROOM_MARKS.kidSit (extras) / alphaSit (Alpha,
// scale SICKROOM_MARKS.alphaScale, a seat point). The loop: D's a6 ends on HOOK_CAM.
export { SickRoom } from "./room";
export type { SickRoomProps } from "./room";
export { SICKROOM_MARKS, HOOK_CAM, RIG_SICK, ROOM as SICKROOM, BED as SICK_BED, BULB, NIGHT, ALPHA_S, DOOR, BEDSIDE, DOOR_CAM, BEDSIDE_CAM } from "./layout";
export { Hall, HALL } from "./hall";
export { GlassThermometer, THERMO, thermoX, thermoPoint } from "./thermo";
export type { GlassThermometerProps } from "./thermo";
export { ClassLaptop, classScreenCentre } from "./laptop";
export type { ClassLaptopProps } from "./laptop";
export { EraBed, Nightstand, BedLamp, BED_ERA, DUVET } from "./bed";
export { EraProps, EraCurtains, Poster } from "./props";
export { SickShell, FIN7 } from "./shell";
export { drawClass, CLASS_DW, CLASS_DH, tex7, wallTex, morningView } from "./draw";
