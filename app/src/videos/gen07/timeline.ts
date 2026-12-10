// Video 07 "How did every generation fake being sick to skip school?" timeline v2: every beat is anchored to a word of
// the voiceover (videos/07-fake-sick/voice/words.json: Dan v2, 48.3 s, 157 words). Frames are absolute at 30 fps.
// Anchor grammar: engine/words.ts ("word#n" = n-th occurrence, "word>" = its end, "+6"/"-4"; apostrophes are dropped:
// "Mom's" = "moms", "They'd" = "theyd"). Shot ids follow videos/07-fake-sick/shotlist.md (v2).
// The B.<shot> beats are the shot boundaries (director's, fixed). Director's file: agents do not edit it.
import WORDS from "../../../../videos/07-fake-sick/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "How did every generation fake being sick to skip school?"
  h1: 0,                          // ONE bed + bedside lamp, same framing; the room waves 1962 -> 1986 -> 2001 -> 2017 -> 2026, each era's kid fake-coughs
  generation: at("generation"),   // wave -> 1986
  fake: at("fake"),               // wave -> 2001
  sick: at("sick"),               // wave -> 2017
  skip: at("skip"),               // wave -> 2026 (Alpha)
  school: at("school"),
  // ---------------- boomers 1962
  b1: at("boomers") - 6,          // kidBoomer in bed holds the glass thermometer up to the lamp's bare hot bulb, sly look at the door
  boomers: at("boomers"),
  thermometer: at("thermometer"),
  bulb: at("bulb"),
  b2: at("just") - 4,             // close: thermometer by the bulb, the line climbs to the very top: 108; his eyes go wide
  long: at("long"),
  hundred: at("hundred"),
  degrees: at("degrees"),
  b3: at("mom") - 6,              // mom62 at the bedside reads 108 (deadpan), bends to check he is breathing
  checked: at("checked"),
  breathing: at("breathing"),
  b4: at("and#2") - 4,            // 1962 front porch: kid in coat + lunchbox shown out, Mom points at the school bus
  sent: at("sent"),
  school2: at("school#2"),
  // ---------------- gen x 1986: latchkey kid, nobody home
  x1: at("gen") - 6,              // 1986 kitchen, empty house: kidX (key on a string) alone; note on the fridge "AT WORK"; Mom & Dad's empty chairs
  genx: at("gen"),
  fool: at("fool"),
  dad: at("dad"),
  work: at("work"),
  x2: at("so") - 4,               // kitchen table, top-down insert: she writes "Please excuse ... from school, she is sick", then signs Mom's signature
  wrote: at("wrote"),
  note: at("note"),
  signed: at("signed"),
  signature: at("moms") + 4,      // "Mom's signature"
  x3: at("theyd") - 6,            // pull back: beside the note a notebook page FULL of practiced signatures; kidX proud
  practicing: at("practicing"),
  weeks: at("weeks"),
  // ---------------- millennials 2001: Mom is home and checks
  m1: at("millennials") - 6,      // 2001 bedroom: kidMill in bed; through the open door mom02 in the hallway, thermometer in hand, coming to check
  checked2: at("checked#2"),
  m2: at("so#2") - 4,             // kidMill blasts a hair dryer at his forehead (hair flying, cheeks red); at "walked in" he shoves it under the blanket
  walked: at("walked"),
  blasted: at("blasted"),
  dryer: at("dryer"),
  forehead: at("forehead"),
  m3: at("felt") - 8,             // mom02 at the bedside lays a hand on his forehead, flinches (hot!); he plays weak; at "home" a sly smile
  felt: at("felt"),
  stay: at("stay"),
  home: at("home"),
  // ---------------- gen z 2017: soft parents
  z1: at("gen#2") - 6,            // 2017 bedroom: kidZ in bed, totally healthy, scrolling the phone, relaxed
  genz: at("gen#2"),
  anything: at("anything"),
  z2: at("they#4") - 4,           // Mom (main-cast Gen X adult) at the door with a coffee mug; kidZ, not even looking up: "don't feel like going"
  told: at("told"),
  going: at("going"),
  z3: at("and#6") - 6,            // a beat... Mom shrugs "okay" and leaves; kidZ smug, back to the phone
  okay: at("okay"),
  // ---------------- gen alpha 2026
  a1: at("and#7") - 6,            // 2026 bedroom: Alpha coughs theatrically; mom26 in the doorway, arms crossed, shakes her head: NO
  alpha: at("alpha"),
  no: at("no"),
  a2: at("so#3") - 4,             // over his shoulder: AI app copies Mom's voice (waveform), then "Mom" calls the school office
  ai: at("ai"),
  copy: at("copy"),
  voice: at("voice"),
  call: at("call"),
  a3: at("bought") - 12,          // the school front office: the secretary listens to "Mom", nods, EXCUSED
  bought: at("bought"),
  then: at("then"),
  a4: at("sent#2") - 6,            // ding: email "Feel better! Here's your link to join class from home" + JOIN CLASS; his face falls
  link: at("link"),
  join: at("join"),
  home2: at("home#2"),
  a5: at("so#4") - 6,             // the class grid on the Chromebook, teacher waves; Alpha in pajamas waves back weakly; pull back to the hook framing (loop)
  school5: at("school#5"),
  anyway: at("anyway"),
  pajamas: at("pajamas"),
  voiceEnd: T.end,
  end: T.end + 45,
};
export const TOTAL = B.end;
