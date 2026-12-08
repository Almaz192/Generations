// Video 01 timeline: every beat is anchored to a word of the voiceover (voice/words.json), so a new take re-times the
// whole edit. Frames are absolute at 30 fps. Names follow the shotlist (videos/01-million/shotlist.md).
import WORDS from "../../../../videos/01-million/voice/words.json";
import { makeTimeline } from "../../engine/words";
import { tween } from "../../engine/camera";
import type { CounterState } from "../../engine/labels";
import type { GenId } from "../../engine/cast";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

/** beats (absolute frames) */
export const B = {
  // scene 1 — hook
  slam: at("got"),                   // four briefcases hit the ground
  open: at("million#1"),             // lids pop: the cash
  caption: at("one"),                // ONLY ONE KEEPS IT
  // scene 2 — alpha
  alphaStep: at("gen#1") - 2,
  coinEyes: at("robux#1") - 4,         // Alpha blinks, then the game logo pops into his eyes on "Robux"
  robux: at("robux#1"),
  game: at("robux#1>") - 4,          // crossfade into the game
  cheer: at("glorious"),
  bow: at("afternoon"),
  spin0: at("theyre"), spinDur: at("server>") - at("theyre"),
  react: at("server") - 6,           // back to the plaza: reactions
  // scene 3 — gen z
  zStep: at("gen#2") + 4,
  phone: at("chatgpt#1") + 10,
  index: at("invest"),
  swipe: at("coins>") - 4,
  coin: at("so#1"),
  allIn: at("everything") + 6,
  chart: at("and#1"),
  ten: at("ten"),
  stream: at("they#2"),              // "They quit their job."
  toss: at("job"),
  live: at("livestream"),
  forNow: at("for#2"),
  winning: at("winning"),
  // scene 4 — millennial
  mStep: at("millennials#1"),
  loans: at("loans"),
  sigh: at("loans>") + 2,
  house: at("finally") - 6,
  keys: at("house#1"),
  toast: at("then#1"),
  toastPaid: at("toast"),
  spite: at("spite"),
  // scene 5 — boomer
  bank: at("boomers#1") - 2,
  manager: at("manager"),
  rv: at("then#2") - 4,
  rvBought: at("rv"),
  sticker: at("we're") - 8,
  turn: at("inheritance>") - 6,
  // scene 6 — one year later
  yearCard: at("one#3") - 8,         // "One year later." (spoken plainly); the plaza time-lapse marks the jump, no title card
  yAlpha: at("alpha#2") - 3,
  yZ: at("gen#5") - 3,
  crash: at("gone"),
  course: at("course"),
  yMill: at("millennials#2") - 3,
  yBoomer: at("boomers#2") - 3,
  // scene 7 — twist
  who: at("so#2") - 4,
  push: at("million#3") + 4,
  genX: at("gen#6"),
  xLabel: at("x"),
  shades: at("secretly"),
  sip: at("they#4"),                 // "They don't flex..."
  nod: at("win"),
  end: at("win>") + 26,
};
export const TOTAL = B.end;

// ------------------------------------------------------------------ money counters
export type CounterAt = { value: number; state: CounterState; stateAt: number; spin?: { from: number; dur: number; to: number; start?: number } };
const loss = (f: number, at0: number, from: number, to: number, dur = 10): CounterAt =>
  ({ value: Math.round(tween(f, [[at0, from], [at0 + dur, to]])), state: f >= at0 && f < at0 + 40 ? "loss" : "normal", stateAt: at0 });

/** each counter's value and look at frame f (the whole video) */
export function counterAt(gen: GenId, f: number): CounterAt {
  const M = 1_000_000;
  switch (gen) {
    case "alpha":
      if (f < B.spin0) return { value: M, state: "normal", stateAt: 0 };
      if (f < B.spin0 + B.spinDur + 30) return { value: 0, state: "normal", stateAt: B.spin0, spin: { from: B.spin0, dur: B.spinDur, to: 0, start: M } };
      return { value: 0, state: "normal", stateAt: 0 };
    case "z":
      if (f < B.ten) return { value: M, state: "normal", stateAt: 0 };
      if (f < B.yearCard) return { value: Math.round(tween(f, [[B.ten, M], [B.ten + 18, 10 * M]], (u) => u * u)), state: "gold", stateAt: B.ten };
      return loss(f, B.crash, 10 * M, 0, 8);
    case "millennial":
      if (f < B.loans + 6) return { value: M, state: "normal", stateAt: 0 };
      if (f < B.keys) return loss(f, B.loans + 6, M, 912_600);
      if (f < B.toastPaid) return loss(f, B.keys, 912_600, 20);
      return loss(f, B.toastPaid, 20, 0, 4);
    case "boomer":
      if (f < B.rvBought) return { value: M, state: f >= B.bank ? "gold" : "normal", stateAt: B.bank };
      if (f < B.yearCard) return loss(f, B.rvBought, M, 350_000, 12);
      return { value: 0, state: "normal", stateAt: 0 };
    case "x":
      return { value: M, state: "gold", stateAt: B.xLabel };
  }
}
