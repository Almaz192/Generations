// Video 04 outside sets (shots 3, 4, 6, 8): the 1968 school entrance, the 1968 barbershop with falling hair tufts, the
// 1985 schoolyard at recess. Marks + placeholder people: marks.ts; suggested cameras: cams.ts.
export { Entrance68, GROUND68, BikeRack, Flagpole, SchoolSign, LunchBox, Decal } from "./entrance";
export { SchoolBuilding, SCHOOL, SPECS } from "./school";
export { Barbershop68, BarberChair, BarberPole, SHOP, CHAIR } from "./barbershop";
export { HairTufts, FloorHair, floorHairSpots } from "./tufts";
export type { HairTuftsProps, TuftCatch } from "./tufts";
export { Schoolyard85, YARD_LAYOUT, Backpack, PlayBall } from "./yard";
export { ENTRANCE, BARBER, YARD, entranceKids, barberPeople, seatToward, yardRing1, yardCrowd, yardBack, around } from "./marks";
export { OUT_CAMS, S4_MIRROR_POS } from "./cams";
export type { CamSuggestion } from "./cams";
export { OUT_TIMES } from "./common";
