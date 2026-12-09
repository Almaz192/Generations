// Video 08 "How did every generation ask their crush out?" timeline: every beat is anchored to a word of the voiceover
// (videos/08-crush-date/voice/words.json: Dan v1, 50.7 s, 157 words; +0.4 s pause inserted before "So he hung up"), so a
// new take re-times the whole edit. Frames are absolute at 30 fps. Anchor grammar: engine/words.ts ("word#n" = n-th
// occurrence, "word>" = its end, "+6"/"-4"). Shot ids follow videos/08-crush-date/shotlist.md. The B.sNN beats are the
// shot boundaries (director's, fixed). Need another word beat? use T.at("word#n") in your own act file.
import WORDS from "../../../../videos/08-crush-date/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "How did every generation ask their crush out?"  (title header at the top, no captions)
  s1: 0,                          // the 1962 living room phone nook; era wave: each generation's teen with their "ask" device
  generation: at("generation"),
  crush: at("crush"),
  // ---------------- boomers 1962
  s2: at("in") - 6,               // 1962 living room: the Boomer teen dials the wall phone, the whole family right there
  boomers: at("boomers"),
  called: at("called"),
  house: at("house"),
  phone: at("phone"),
  family: at("family"),
  shared: at("shared"),
  s3: at("her#2") - 8,            // HER house, 1962 kitchen: her dad (stern) picks up the wall phone
  dad: at("dad"),
  pickedDad: at("picked"),
  s4: at("so") - 4,               // back to him: panic, he slams the receiver down
  hung: at("hung"),
  // ---------------- gen x 1986
  s5: at("gen") - 6,              // 1986 bedroom, night: the Gen X teen at the boombox, finger on REC, clock 11 PM -> 2 AM
  genx: at("gen"),
  mixtape: at("mixtape"),
  love: at("love"),
  radio: at("radio"),
  night: at("night"),
  s6: at("and") - 4,              // close: the radio DJ talks over the song intro; she is furious
  dj: at("dj"),
  intro: at("intro"),
  // ---------------- millennials 2002
  s7: at("millennials") - 6,      // 2002 family room: the Millennial teen types on the beige family computer (our chat app)
  millennials: at("millennials"),
  aim: at("aim"),
  chat: at("chat"),
  computer: at("computer"),
  s8: at("back") - 4,             // the phone cord: computer -> modem -> wall jack; the modem lights blink
  internet: at("internet"),
  line: at("line"),
  s9: at("then#2") - 4,           // one frame: Mom picks up the kitchen phone in the back; the screen dies; his despair
  mom: at("mom"),
  died: at("died"),
  // ---------------- gen z 2017
  s10: at("gen#2") - 6,           // 2017 school hallway: the Gen Z teen holds a giant PROM? sign + balloons; pull back: the crowd films
  genz: at("gen#2"),
  promposal: at("promposal"),
  prom: at("prom"),
  sign: at("sign"),
  school: at("school"),
  filmed: at("filmed"),
  s11: at("she#2") - 4,           // her phone (our social app): POST -> first comment from Mom; glide up to her cringe face
  posted: at("posted"),
  comment: at("comment"),
  mom2: at("mom#2"),
  // ---------------- gen alpha 2026
  s12: at("gen#3") - 6,           // 2026 living room: Alpha, no phone (kid watch only); Mom's tablet on the table
  alpha: at("alpha"),
  phone4: at("phone#4"),
  s13: at("so#2") - 4,            // he video-calls her on Mom's tablet; AI-written speech on screen; ringing
  video: at("videocalled"),
  ipad: at("moms") + 6,
  speech: at("speech"),
  ai: at("ai"),
  s14: at("sixty") - 4,           // shot-scheme: the five "ask" devices in a row, phone 1962 -> tablet 2026
  sixty: at("sixty"),
  technology: at("technology"),
  s15: at("and#4") - 4,           // over his shoulder: HER DAD fills the screen; Alpha's horror; he slams the cover shut
  dad2: at("dad#2"),
  picked3: at("picked#3"),
  so3: at("so#3"),
  hung2: at("hung#2"),
  s16: at("just#2") - 4,          // Grandpa (our Boomer, ~70) nods; era wave back to 1962: the boy slams the phone = first frame
  grandpa: at("grandpa"),
  voiceEnd: T.end,
  end: T.end + 36,
};
export const TOTAL = B.end;
