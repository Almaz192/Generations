// Video 06 "What did every generation ask Santa for?" timeline: every beat is anchored to a word of the voiceover
// (videos/06-santa/voice/words.json: Dan v1 + Millennials line v2 (2026-12-07), 59.6 s, 170 words), so a new take re-times the whole edit. Frames are
// absolute at 30 fps. Anchor grammar: engine/words.ts ("word#n" = n-th occurrence, "word>" = its end, "+6"/"-4").
// Shot ids follow videos/06-santa/shotlist.md. The B.sNN beats are the shot boundaries (director's, fixed).
import WORDS from "../../../../videos/06-santa/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "What did every generation ask Santa for?"
  s1: 0,                          // Christmas Eve, the fireplace: potato-face on the mantel -> pull back, era wave, five kids write letters
  generation: at("generation"),
  santa: at("santa"),
  // ---------------- boomers 1962
  s2: at("in") - 6,               // era 1962: the Boomer kid on the rug, the console TV plays the toy commercial
  boomers: at("boomers"),
  potato: at("potato"),
  first: at("first"),
  tv: at("tv"),
  s3: at("you") - 6,              // Christmas morning 1962: the box opens: eyes, nose, mouth (no potato inside)
  eyes: at("eyes"),
  nose: at("nose"),
  mouth: at("mouth"),
  s4: at("the#2") - 4,            // the 1962 kitchen: he takes a potato from the bin, Mom turns; the potato gets a face
  potato2: at("potato#2"),
  took: at("took"),
  kitchen: at("kitchen"),
  // ---------------- gen x 1981
  s5: at("in#2") - 6,             // era 1981: the Gen X girl by the tree twists the cube, getting angry
  genx: at("gen"),
  rubiks: at("rubiks"),
  cube: at("cube"),
  puzzle: at("puzzle"),
  s5b: at("every#2") - 4,         // the family passes the cube around: brother, Dad: nobody can
  kid: at("kid"),
  nobody: at("nobody"),
  solve: at("solve"),
  s6: at("so") - 4,               // close: she peels the stickers off and sticks them back; smug, "solved"
  peeled: at("peeled"),
  stickers: at("stickers"),
  // ---------------- millennials 1998
  s7: at("in#3") - 6,             // era 1998: Christmas morning, he unboxes the furry robot; it blinks and "talks"
  millennials: at("millennials"),
  furby: at("furby"),
  robot: at("robot"),
  talked: at("talked"),
  blinked: at("blinked"),
  words: at("words"),
  // v2 (owner 2026-12-07): "And for some reason, it had no off switch. To shut it up, you needed a screwdriver."
  s8: at("and#4") - 4,            // the toy chatters non-stop; he is fed up, flips it looking for a switch: there is none
  reason: at("reason"),
  switch: at("switch"),
  s9: at("to") - 4,               // a screwdriver: the screwed battery door comes off, batteries out, the toy goes quiet
  shut: at("shut"),
  screwdriver: at("screwdriver"),
  // ---------------- gen z 2015
  s10: at("in#4") - 6,            // era 2015: she rides the hoverboard past the tree, filming herself
  genz: at("gen#2"),
  hoverboard: at("hoverboard"),
  wheels: at("wheels"),
  itself: at("itself"),
  s11: at("then") - 4,            // the TV news: a smoking hoverboard; the family on the couch in shock
  news: at("news"),
  fire: at("fire"),
  s12: at("so#2") - 4,            // the garage: Dad sets it down next to the fire extinguisher; she is sad
  dad: at("dad"),
  garage: at("garage"),
  extinguisher: at("extinguisher"),
  // ---------------- gen alpha 2026
  s13: at("and#5") - 6,           // era 2026: Alpha at the kitchen table writes the letter by hand
  alpha: at("alpha"),
  wrote: at("wrote"),
  letter: at("letter"),
  s14: at("playstation") - 4,     // over his shoulder: the letter, "PS5 ..." then "GTA 6 ..."
  playstation: at("playstation"),
  gta: at("gta"),
  s14b: at("game") - 6,           // his tablet: the game's poster-city at sunset (our art), he dreams
  waited: at("waited"),
  thirteen: at("thirteen"),
  s15: at("total") - 4,           // the bottom of the letter: TOTAL $679.98 underlined twice; Alpha smug
  total: at("total"),
  dollars: at("dollars"),
  s16: at("grandpa") - 18,        // Grandpa (our Boomer, ~70) reads it, glasses off, reads again: shock
  grandpa: at("grandpa"),
  twice: at("twice"),
  s17: at("so#3") - 4,            // Christmas morning 2026: Grandpa's gift = a potato with plastic eyes, nose, mouth (loop to s1)
  grandpa2: at("grandpa#2"),
  gave: at("gave"),
  potato3: at("potato#3"),
  voiceEnd: T.end,
  end: T.end + 45,
};
export const TOTAL = B.end;
