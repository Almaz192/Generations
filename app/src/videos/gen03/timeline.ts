// Video 03 "Home Before Dark" timeline: every beat is anchored to a word of the voiceover
// (videos/03-home-before-dark/voice/words.json, Dan take A, 49.3 s, 156 words), so a new take re-times the whole edit.
// Frames are absolute at 30 fps. Anchor grammar (engine/words.ts): "word", "word#n", "word>" (its end), "+k" / "-k".
// Shot ids follow videos/03-home-before-dark/shotlist.md (s1 .. s19, s10a/b, s14a/b).
import WORDS from "../../../../videos/03-home-before-dark/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

/** beats (absolute frames) */
export const B = {
  // ---------------- hook: "How did parents get every generation home before dark? For one generation, they never had to."
  how: at("how"),
  every: at("every"),
  home: at("home"),
  dark: at("dark"), darkEnd: at("dark>"),          // the streetlight blinks on
  s2: at("for") - 2,                                // cut: the porches
  for: at("for"),
  one: at("one"),
  they: at("they"),                                 // the 2026 dad shrugs
  never: at("never"),
  to: at("to"), toEnd: at("to>"),
  // ---------------- boomers, 1962 (sunset)
  s3: at("boomers") - 8,                            // era change: dissolve + grade wave
  boomers: at("boomers"),
  whistled: at("whistled"),                         // the whistle
  fingers: at("fingers"), fingersEnd: at("fingers>"),
  s4: at("they#2") - 4,                             // overhead: three streets
  heard: at("heard"),
  three: at("three"),
  away: at("away"),                                 // the boy drops the ball and runs
  s5: at("so") - 6,                                 // the porch
  dog: at("dog"),                                   // the beagle arrives first
  dogEnd: at("dog>"),
  // ---------------- gen x, 1984 (dusk)
  s6: at("gen") - 6,                                // era change
  genx: at("x"),
  rule: at("rule"),
  streetlights: at("streetlights"),                 // the orange lamp hums on
  on: at("on"),
  s7: at("until") - 4,                              // the garage roof
  nobody: at("nobody"),
  s8: at("if") - 4,                                 // mom on the porch
  yelled: at("yelled"),
  name: at("name"),
  porch: at("porch"), porchEnd: at("porch>"),
  s9: at("and") - 4,                                // five Jennifers
  jennifers: at("jennifers"),
  ran: at("ran"),
  // ---------------- millennials, 2002 (evening, inside)
  s10a: at("millennials") - 6,                      // era change
  nokia: at("nokia"),
  text: at("text"),
  money: at("money"),
  s10b: at("so#2") - 6,                             // mom in the kitchen
  called: at("called"),
  s11: at("one#4") - 6,                             // the phone on the carpet: 1 missed call
  missed: at("missed"),
  comeHome: at("come#2"),
  s12: at("three#2") - 3,                           // 3 missed calls
  three2: at("three#2"),
  grounded: at("grounded"),                         // his face drains, out the door
  // ---------------- gen z, 2017 (evening)
  s13: at("gen#2") - 6,                             // era change: mom on the couch with the map
  live: at("live"),
  map: at("map"),
  s14a: at("so#3") - 5,                             // the friend's room: phone under the pillow
  phone: at("phone"),
  friends: at("friends"),
  s14b: at("and#2") + 2,                            // the backyard party
  party: at("party"),
  s15: at("then#2") - 5,                              // she posts the story
  posted: at("posted"),
  story: at("story"),
  s16: at("mom#4") - 5,                             // mom watches it live
  watched: at("watched"),
  live2: at("live#2"),
  // ---------------- gen alpha, 2026 (sunset)
  s17: at("gen#3") - 5,                             // era change: dad on the lawn
  opposite: at("opposite"),
  outside: at("outside"),
  s18: at("dad#2") - 6,                             // the tracker app
  airtag: at("airtag"),
  backpack: at("backpack"),
  s19: at("it#3") - 5,                              // the upstairs window (loops to shot 1)
  moved: at("moved"),
  christmas: at("christmas"),
  voiceEnd: T.end,
  end: T.end + 16,
};
export const TOTAL = B.end;

/** eras of the video (one street, five eras) */
export type Era = "e62" | "e84" | "e02" | "e17" | "e26";
export const ERAS: Era[] = ["e62", "e84", "e02", "e17", "e26"];
export const ERA_YEAR: Record<Era, number> = { e62: 1962, e84: 1984, e02: 2002, e17: 2017, e26: 2026 };
