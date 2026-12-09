// Video 07 "Every generation faked being sick to skip school" timeline: every beat is anchored to a word of the voiceover
// (videos/07-fake-sick/voice/words.json: Dan v1, 47.8 s, 148 words). Frames are absolute at 30 fps. Anchor grammar:
// engine/words.ts ("word#n" = n-th occurrence, "word>" = its end, "+6"/"-4"). Shot ids follow videos/07-fake-sick/shotlist.md.
// The B.<shot> beats are the shot boundaries (director's, fixed). Director's file: agents do not edit it.
import WORDS from "../../../../videos/07-fake-sick/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "Every generation faked being sick to skip school. But for one generation, school showed up anyway."
  h1: 0,                          // one kid's bed, the room waves 1962 -> 1986 -> 2001 -> 2017, each kid fake-coughing
  generation: at("generation"),
  faked: at("faked"),
  sick: at("sick"),
  skip: at("skip"),
  h2: at("but") - 4,              // 2026: Alpha in the same bed coughs theatrically; the Chromebook on the blanket lights up with a class
  school2: at("school#2"),
  showed: at("showed"),
  anyway: at("anyway"),
  // ---------------- boomers 1962
  b1: at("boomers") - 6,          // kidBoomer in bed holds the glass thermometer up to the lamp's hot bulb, sly look at the door
  boomers: at("boomers"),
  thermometer: at("thermometer"),
  bulb: at("bulb"),
  b2: at("just") - 4,             // close: the thermometer by the bulb, the line climbs to the top: 108; the kid's eyes go wide
  long: at("long"),
  hundred: at("hundred"),
  degrees: at("degrees"),
  b3: at("mom") - 6,              // Mom (1962) at the bedside: reads 108, deadpan, bends to check he is breathing
  checked: at("checked"),
  breathing: at("breathing"),
  b4: at("and#2") - 4,            // the 1962 front porch: the kid in coat + lunchbox shown out the door, Mom points to the school bus
  sent: at("sent"),
  school3: at("school#3"),
  // ---------------- gen x 1986 + millennials 2001 (one block)
  x1: at("gen") - 6,              // from the front lawn: the kid's face peeks through the curtains (1986, wave -> 2001 at "millennials"); Mom's car backs out
  genx: at("gen"),
  millennials: at("millennials"),
  same: at("same"),
  waited: at("waited"),
  leave: at("leave"),
  work: at("work"),
  x2: at("then") - 4,             // 1986 kitchen: kidX on the curly-cord wall phone, chin tucked, "serious adult" face: the deep mom voice
  called: at("called"),
  school4: at("school#4"),
  deepest: at("deepest"),
  voice: at("voice"),
  x3: at("cereal") - 6,           // 2001 living room: kidMill in pajamas on the couch, a huge bowl of cereal, a TV game show glows
  cereal: at("cereal"),
  price: at("price"),
  day: at("day"),
  // ---------------- gen z 2017
  z1: at("gen#2") - 6,            // 2017 bedroom: kidZ buried in the blanket, only the face + the phone glow
  genz: at("gen#2"),
  bed: at("bed"),
  z2: at("they#3") - 4,           // over her shoulder: types "i don't feel good" + sad face, sends -> the camera sinks through the floor: Mom in the kitchen right below
  texted: at("texted"),
  good: at("good"),
  upstairs: at("upstairs"),
  z3: at("she") - 6,              // the kitchen: Mom (our Gen X) with coffee sends a thumbs-up without looking up; upstairs the kid is smug
  texted2: at("texted#2"),
  thumbs: at("thumbsup"),
  // ---------------- gen alpha 2026
  a1: at("and#5") - 6,            // 2026 bedroom: Alpha in bed with the Chromebook on his lap opens a made-up AI app, mischievous
  alpha: at("alpha"),
  ai: at("ai"),
  a2: at("it") - 4,               // over his shoulder: Mom's voice copied (waveform), then a generated video of "Mom" calling the school
  copied: at("copied"),
  video: at("video"),
  calling: at("calling"),
  sick2: at("sick#2"),
  a3: at("bought") - 12,          // the school front office: the secretary watches "Mom" on her monitor, nods, marks EXCUSED
  bought: at("bought"),
  a4: at("then#2") - 6,           // Alpha lies back, hands behind head, smug -> ding: the screen lights his face
  dinged: at("dinged"),
  a5: at("feel#2") - 6,           // the email "Feel better! Here's your link to join class from home" + a big JOIN button; his face falls
  feel: at("feel#2"),
  link: at("link"),
  join: at("join"),
  home: at("home"),
  a6: at("so") - 6,               // the class grid on the Chromebook, the teacher waves; Alpha in pajamas + bedhead; pull back to the hook's framing (loop)
  school6: at("school#6"),
  anyway2: at("anyway#2"),
  pajamas: at("pajamas"),
  voiceEnd: T.end,
  end: T.end + 45,
};
export const TOTAL = B.end;
