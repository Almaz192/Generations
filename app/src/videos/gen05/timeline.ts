// Video 05 "How every generation did homework" timeline: every beat is anchored to a word of the voiceover
// (videos/05-homework/voice/words.json: Dan v2, 56.4 s, 170 words), so a new take re-times the whole edit. Frames are
// absolute at 30 fps. Anchor grammar: engine/words.ts ("word#n" = n-th occurrence, "word>" = its end, "+6"/"-4").
// Shot ids follow videos/05-homework/shotlist.md (v2). The B.sNN beats are the shot boundaries (director's, fixed).
import WORDS from "../../../../videos/05-homework/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const B = {
  // ---------------- hook: "How did every generation do its homework? For one generation, nobody does it, and nobody checks it."
  s1: 0,                         // the dollhouse: five era rooms in a row, Alpha's chair empty
  homework: at("homework"),
  s2: at("for") - 2,             // 2026 bedroom: the printer prints the essay by itself (no generation label: a riddle)
  nobody: at("nobody"),
  s2b: at("and") - 4,            // the teacher dozes on the sofa, her laptop ticks it by itself
  nobody2: at("nobody#2"),
  checks: at("checks"),
  // ---------------- boomers 1962, the kitchen
  s3: at("boomers") - 8,         // era change: the encyclopedia shelf, copying by hand
  copied: at("copied"),
  encyclopedia: at("encyclopedia"),
  s4: at("if") - 4,              // no answer: head on the book, Dad in the doorway on "toast"
  toast: at("toast"),
  s5: at("and#2") - 4,           // long division, pencil and paper, eraser crumbs
  multiply: at("multiply"),
  divide: at("divide"),
  pencil: at("pencil"),
  calculators: at("calculators"),
  // ---------------- gen x 1986, the library
  s6: at("gen") - 8,             // era change: the card-catalog wall
  searched: at("searched"),
  drawers: at("drawers"),
  cards: at("cards"),
  s7: at("and#4") - 4,           // the empty slot on the shelf, the other kid walks off with the book
  book: at("book"),
  already: at("already"),
  checked: at("checked"),
  // ---------------- millennials 2006, school
  s8: at("millennials") - 8,     // era change: the queue to the one computer lab
  internet: at("internet"),
  lab: at("lab"),
  school: at("school"),
  s9: at("they#3") - 4,          // the wiki page, select all, paste, print
  copied2: at("copied#2"),
  wikipedia: at("wikipedia"),
  s10: at("got") - 6,            // the report comes back: "NOT A SOURCE!" + F in red pen
  got: at("got"),
  wikipedia2: at("wikipedia#2"),
  source: at("source"),
  red: at("red"),
  // ---------------- gen z 2017
  s11: at("gen#2") - 8,          // era change: the bedroom, phone camera over the worksheet, the steps pop up
  photomath: at("photomath"),
  step: at("step"),
  popped: at("popped"),
  s12: at("or#2") - 4,           // the group chat: a photo of the answer sheet
  posted: at("posted"),
  chat: at("chat"),
  s12b: at("and#7") - 4,         // the teacher's desk: 30 identical sheets, the same red circle
  whole2: at("whole#2"),
  mistake: at("mistake"),
  // ---------------- gen alpha 2026
  s13: at("gen#3") - 8,          // era change: one line into the chat, the essay pours out, hands behind the head
  types: at("types"),
  chatgpt: at("chatgpt"),
  essay: at("essay"),
  seconds: at("seconds"),
  s14: at("then") - 4,           // the teacher pastes it into her laptop: the check bar (the hook's answer)
  teacher: at("teacher"),
  ai: at("ai"),
  s15: at("so") - 4,             // the classroom: gadgets in the basket, pens and paper
  pen2: at("pen#2"),
  paper2: at("paper#2"),
  s16: at("in#7") - 4,           // Alpha writes by hand -> match cut to the 1962 Boomer in the same pose -> back, a sigh
  like: at("like"),
  boomers2: at("boomers#2"),
  voiceEnd: T.end,
  end: T.end + 45,
};
export const TOTAL = B.end;
