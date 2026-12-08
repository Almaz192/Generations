// Video 04 "What Schools Banned" timeline: every beat is anchored to a word of the voiceover
// (videos/04-school-bans/voice/words.json: Dan take B + the re-voiced Gen Alpha block, "Out loud" cut, 54.3 s, 166 words), so a new
// take re-times the whole edit. Frames are absolute at 30 fps. Anchor grammar (engine/words.ts).
// Shot ids follow videos/04-school-bans/shotlist.md.
import WORDS from "../../../../videos/04-school-bans/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "What did schools ban for every generation? For Gen Alpha, it's the one thing they never put down."
  ban: at("ban"),
  generation: at("generation"),
  s2: at("for#2") - 2,          // the phone drops in, the drawer slams, Alpha's horror
  alpha: at("alpha"),
  never: at("never"),
  down: at("down"),
  // ---------------- boomers 1968
  s3: at("boomers") - 8,        // era change: the school door, sent home
  hair: at("hair"),
  s4: at("grow") - 4,           // the barber chair
  beatles: at("beatles"),
  cut: at("cut"),
  s5: at("some") - 4,           // the ruler
  ruler: at("ruler"),
  // ---------------- gen x 1985
  s6: at("gen#2") - 8,          // era change: recess, the stickers
  grossest: at("grossest"),
  s7: at("teachers#2") - 4,     // swept into the drawer
  handful: at("handful"),
  s8: at("which") - 4,          // the crowd grows
  cooler: at("cooler"),
  // ---------------- millennials 1999
  s9: at("millennials") - 8,    // era change: the binder snapped shut
  banned: at("banned"),
  s10: at("so") - 4,            // the bathroom
  bathroom: at("bathroom"),
  s11: at("tiny") - 8,          // "A tiny Wall Street" (the aligner puts "A" too early)
  wall: at("wall"),
  // ---------------- gen z 2007 / 2017
  s12: at("gen#3") - 8,         // era change: the hallway glide
  wheels: at("wheels"),
  banned2: at("banned#2"),
  s13: at("then") - 4,          // 2017: the spinners class
  focus: at("focus"),
  s14: at("they#2") - 4,        // swept into the drawer
  distracting: at("distracting"),
  // ---------------- gen alpha 2026
  s15: at("gen#4") - 8,         // era change: phones into pouches
  phones: at("phones"),
  s16: at("then#2") - 4,        // the smartwatch
  s16b: at("then#3") - 4,       // the AI: BLOCKED
  homework: at("homework"),
  s16c: at("even#2") - 4,       // the smart glasses -> the full drawer
  film: at("film"),
  s17: at("so#2") - 4,          // the silent lunch table
  lunch: at("lunch"),
  each: at("each"),             // Alpha turns to his neighbour to speak (owner cut "Out loud", 2026-12-02)
  voiceEnd: T.end,
  end: T.end + 18,
};
export const TOTAL = B.end;
