// Video 08 "How did every generation ask their crush out?" timeline (script v2, 2026-12-10): every beat is anchored to a
// word of the voiceover (videos/08-crush-date/voice/words.json: Dan v2, 49.7 s, 151 words; +0.4 s pause inserted after
// "the internet died"), so a new take re-times the whole edit. Frames are absolute at 30 fps. Anchor grammar:
// engine/words.ts ("word#n" = n-th occurrence, "word>" = its end, "+6"/"-4"). Shot ids follow
// videos/08-crush-date/shotlist.md. The B.sNN beats are the shot boundaries (director's, fixed). Need another word beat?
// use T.at("word#n") in your own act file.
import WORDS from "../../../../videos/08-crush-date/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "How did every generation ask their crush out?"  (title header at the top, no captions)
  s1: 0,                          // the family living room (no Christmas): opens close on HER DAD 1962 in the armchair; era wave, each era's teen + "ask" device
  generation: at("generation"),
  crush: at("crush"),
  // ---------------- boomers 1962
  s2: at("in") - 6,               // 1962 suburban street: the Boomer teen walks up to her house with flowers
  boomers: at("boomers"),
  person: at("person"),
  s3: at("he") - 6,               // her porch: he knocks; the door opens: HER DAD (stern, newspaper); he freezes
  walked: at("walked"),
  knocked: at("knocked"),
  dad: at("dad"),
  door: at("door"),
  s4: at("they") - 4,             // her living room 1962: dad + boy in armchairs, baseball on the TV, the clock spins an hour; she waves from the stairs, unseen
  baseball: at("baseball"),
  hour: at("hour"),
  never: at("never"),
  saw: at("saw"),
  // ---------------- gen x 1986
  s5: at("gen") - 6,              // 1986 kitchen: the Gen X teen dials the wall phone
  genx: at("gen"),
  called: at("called"),
  s5b: at("and#2") - 4,           // she follows the long coiled cord down the hall into the coat closet, sits in the dark
  stretched: at("stretched"),
  cord: at("cord"),
  closet: at("closet"),
  hear: at("hear"),
  s6: at("his#2") - 6,            // HIS kitchen: his mom picks up ("Hello?")
  mom: at("mom"),
  s6b: at("so#2") - 4,            // the closet: panic, she hangs up
  hung: at("hung"),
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
  mom2: at("mom#2"),
  died: at("died"),
  // ---------------- gen z 2017
  s10: at("gen#2") - 6,           // 2017 bedroom, night: the Gen Z teen in bed sends "hey" (our DM app)
  genz: at("gen#2"),
  dms: at("dms"),
  hey: at("hey"),
  s11: at("he#3") - 4,            // "Seen" — three days pass (window day/night x3), she keeps checking
  read: at("read"),
  three: at("three"),
  days: at("days"),
  s12: at("then#3") - 4,          // ping: "lol"; her stone face
  replied: at("replied"),
  lol: at("lol"),
  // ---------------- gen alpha 2026
  s13: at("gen#3") - 6,           // 2026: Alpha with a tablet; our blocky game: his avatar gives her avatar a glowing rare pet
  alpha: at("alpha"),
  gifted: at("gifted"),
  pet: at("pet"),
  roblox: at("roblox"),
  s14: at("and#4") - 4,           // the game chat: the lines type out word by word; Alpha smug
  typed: at("typed#2"),
  skibidi: at("skibidi"),
  stop: at("stop"),
  fanum: at("fanum"),
  heart: at("heart"),
  s14b: at("will") - 4,           // "Will you be my sigma?" — his face as he hits SEND
  sigma: at("sigma"),
  s15: at("and#5") - 4,           // her reply "YES" + hearts; Alpha cheers
  somehow: at("somehow"),
  worked: at("worked"),
  s16: at("her#6") - 6,           // the same living room 2026: HER DAD (our Millennial, reading glasses) in the armchair, searching "what does skibidi mean"; = the hook's opening framing (loop)
  dad2: at("dad#2"),
  figure: at("figure"),
  means: at("means"),
  voiceEnd: T.end,
  end: T.end + 36,
};
export const TOTAL = B.end;
