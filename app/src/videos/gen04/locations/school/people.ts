// Video 04 school: the people for the sets (extras of characters/styles/extras.js, video 04 school kids / teachers /
// era outfits): seated kids of each era on the classroom seats (pose sitSeat: soles at seat.card), the cafeteria table
// (sitTable), the bathroom boys (offerCard), hall teens, the era teachers (teach68 .. teach26). Marks stay the same.
import type { CrowdPerson, ExtraId, Outfit, ExtraExpr, ExtraPose } from "../../../../engine/crowd";
import { ClassEra, classSeats, cafeSeats, CAFE, BATH, HALL, CLASS } from "./layout";
import { hash } from "./parts";

const KIDS: Record<ClassEra, { ids: ExtraId[]; outfit: Outfit }> = {
  e68: { ids: ["boyBuzz", "girlPony", "boy62a", "girlBraids", "boyBlond", "jenPigtails", "boyRed", "girlShort", "boy62b", "girlCurly"], outfit: "kid68" },
  e85: { ids: ["girlCurly", "boyRed", "jenPerm", "boyBuzz", "girlShort", "boy62a", "girlPony", "boyBlond", "jenBangs", "boyCurly"], outfit: "kid84" },
  e99: { ids: ["boyCurly", "girlBraids", "boy02", "girlPony", "boyBlond", "jenBangs", "boyRed", "girlShort", "boy62b", "girlCurly"], outfit: "kid99" },
  e07: { ids: ["girlShort", "boyBlond", "girl17", "boyCurly", "girlBraids", "boy02", "girlPony", "boyRed", "jenPuffs", "boyBuzz"], outfit: "kid07" },
  e17: { ids: ["girl17", "boyCurly", "girlPony", "boyRed", "girlCurly", "boy02", "girlBraids", "boyBlond", "jenPuffs", "boyBuzz"], outfit: "kid17" },
  e26: { ids: ["girlBraids", "boyBlond", "girlCurly", "boyBuzz", "girlShort", "boyRed", "girl17", "boyCurly", "girlPony", "boy02"], outfit: "kid26" },
};
const EXPRS: ExtraExpr[] = ["neutral", "happy", "bored", "neutral", "grin", "blank"];

/** seated kids on every classroom seat of the era except `skip` (the hero seat is skipped by default) */
export function classKids(era: ClassEra, o: { skip?: number[]; expr?: (i: number) => ExtraExpr; gain?: number; tint?: string; pose?: ExtraPose; keepHero?: boolean } = {}): CrowdPerson[] {
  const K = KIDS[era], L = CLASS.light.kids;
  return classSeats(era).filter((s) => !(o.skip ?? []).includes(s.i) && (o.keepHero || !s.hero)).map((s) => ({
    id: K.ids[(s.i * 5 + 3) % K.ids.length], outfit: K.outfit, pose: o.pose ?? "sitSeat", expr: o.expr ? o.expr(s.i) : EXPRS[s.i % EXPRS.length],
    pos: s.card, seed: s.i + 3, variant: 1 + (s.i % 3), look: hash(s.i, 2) < 0.5 ? -0.5 : 0.5, gain: o.gain ?? L.gain, tint: o.tint ?? L.tint,
  }));
}
/** era teacher placeholders (adult extras) */
export const TEACHER: Record<ClassEra, Pick<CrowdPerson, "id" | "outfit" | "variant">> = {
  e68: { id: "teach68", outfit: "teacher1968", variant: 0 },
  e85: { id: "teach85", outfit: "teacher1985", variant: 0 },
  e99: { id: "teach99", outfit: "teacher1999", variant: 0 },
  e07: { id: "teach07", outfit: "teacher2007", variant: 0 },
  e17: { id: "teach17", outfit: "teacher2017", variant: 0 },
  e26: { id: "teach26", outfit: "teacher2026", variant: 0 },
};

/** a full cafeteria table of kids (seats 0..7), Alpha's seat left out for the main-cast card */
export function cafeKids(tx = CAFE.hero.x, tz = CAFE.hero.z, o: { skip?: number[]; expr?: ExtraExpr; pose?: ExtraPose } = {}): CrowdPerson[] {
  const K = KIDS.e26, L = CAFE.light.kids;
  return cafeSeats(tx, tz).filter((s) => !(o.skip ?? []).includes(s.i)).map((s, k) => ({
    id: K.ids[(s.i * 3 + Math.round(tx + tz * 3) + 8) % K.ids.length], outfit: K.outfit, pose: (o.pose ?? "sitTable") as ExtraPose, expr: o.expr ?? (["blank", "awkward", "blank", "bored"] as ExtraExpr[])[k % 4],
    pos: s.card, seed: s.i + 11 + Math.round(tx * 7 + tz), variant: 1 + ((s.i + k) % 4), look: s.side < 0 ? 0 : 0.5, gain: L.gain, tint: L.tint,
  }));
}
/** the bathroom boys (1999), crowded at the sinks, trading cards (offerCard = arm out with a card, stern faces) */
export function bathBoys(o: { expr?: ExtraExpr; pose?: (i: number) => ExtraPose } = {}): CrowdPerson[] {
  const ids: ExtraId[] = ["boyCurly", "boyBlond", "boy02", "boyRed", "boyBuzz", "boy62a", "boy62b", "boyBlond"];
  return BATH.boys.map((p, i) => ({ id: ids[i % ids.length], outfit: "kid99" as Outfit, pose: o.pose ? o.pose(i) : ((["offerCard", "stand", "offerCard", "glanceL", "stand", "offerCard", "glanceR", "stand"] as ExtraPose[])[i % 8]), expr: o.expr ?? (["blank", "stern", "blank", "bored", "stern", "blank", "neutral", "stern"] as ExtraExpr[])[i % 8], pos: p, seed: i + 30, variant: 1 + (i % 3), flip: i % 2 === 1, gain: BATH.light.boys.gain, tint: BATH.light.boys.tint }));
}
/** teens at the lockers in the 2007 hall */
export function hallTeens(): CrowdPerson[] {
  const ids: ExtraId[] = ["teenA", "teenB", "teenC", "teenD", "teenE", "teenF", "teenA", "teenC"];
  return HALL.extras.map((p, i) => ({ id: ids[i], outfit: "kid07" as Outfit, pose: (["stand", "glanceL", "phoneUp", "stand", "glanceR", "stand", "stand", "glanceL"] as ExtraPose[])[i], expr: (["neutral", "happy", "neutral", "bored", "happy", "neutral", "neutral", "shock"] as ExtraExpr[])[i], pos: p, seed: i + 50, variant: i % 4, flip: p[0] > 0, gain: HALL.light.girl.gain, tint: HALL.light.girl.tint }));
}
