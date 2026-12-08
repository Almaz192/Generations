// Video 02 timeline: every beat is anchored to a word of the voiceover (videos/02-america/voice/words.json, voice v4,
// 71.92 s, 192 words), so a new take re-times the whole edit. Frames are absolute at 30 fps.
// Anchor grammar (engine/words.ts): "word", "word#n" (n-th occurrence), "word>" (its end), "+k" / "-k" offsets.
import WORDS from "../../../../videos/02-america/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

/** beats (absolute frames) */
export const B = {
  // ---------------- hook: "Every generation gets to run America for ONE day! And one of them... DESTROYS it before midnight!"
  every: at("every"), everyEnd: at("every>"),
  generation: at("generation"), generationEnd: at("generation>"),
  hTo: at("to"),                        // cut: the Oval Office, the outgoing president behind the desk
  run: at("run"), runEnd: at("run>"),   // the five burst in (kick)
  america: at("america"), americaEnd: at("america>"),   // the Boomer shoves him out (whip + kick)
  hFor: at("for"),                      // cut: musical chairs at the desk, the wall clock spins a day
  one: at("one"), oneEnd: at("one>"),   // kick
  day: at("day"), dayEnd: at("day>"),
  hAnd: at("and"),                      // cut: the police lineup
  one2End: at("one#2>"),
  of: at("of"), ofEnd: at("of>"),
  them: at("them"), themEnd: at("them>"),
  destroys: at("destroys"),             // smash cut: the White House at night, the windows blow out one by one
  destroysEnd: at("destroys>"),
  it: at("it"), itEnd: at("it>"),
  before: at("before"), beforeEnd: at("before>"),   // cut: the US map goes dark coast to coast
  midnight: at("midnight"),             // the clock lands on 12:00
  midnightEnd: at("midnight>"),
  // ---------------- boomers, 8 AM
  boomer: at("boomers"),                // world switch (hard cut under the static)
  declare: at("declare"),               // fist cocked
  war: at("war"),                       // fist lands on the desk
  germany: at("germany"),               // cut to the declaration being signed
  germanyEnd: at("germany>"),
  immediately: at("immediately"),
  immediatelyEnd: at("immediately>"),   // the arrow lands on Germany
  nobody: at("nobody"),                 // generals slot
  germanys: at("germanys"),
  ally: at("ally"),
  // ---------------- gen x, 11 AM
  genx: at("gen"),
  law: at("law"),                       // she signs
  its: at("its"),                       // the wall calendar spins back
  y1985: at("1985"),
  again: at("again"),                   // NEW LAW: IT'S 1985
  highway: at("every#2"),               // "Every car on the road..."
  now: at("now"),                       // gull-wing doors rise in sync
  stadium: at("and#2"),                 // "And the new national anthem..."
  anthem: at("national"),               // NEW LAW: NEW NATIONAL ANTHEM
  stands: at("stands"),
  moonwalk: at("and#3"),                // "...and moonwalks."
  // ---------------- millennials, 2 PM
  mill: at("millennials"),
  yoga: at("every#4"),                  // "Every morning starts with national yoga."
  yogaLaw: at("national#2"),
  friday: at("fridays"),                // "Fridays are mental health days."
  mental: at("mental"),
  january: at("the#5"),                 // "The national drink: iced coffee, even in January."
  even: at("even"),
  calm: at("americas"),                 // "America's never been this calm. Or this caffeinated."
  caffeinated: at("caffeinated"),
  // ---------------- gen z, 6 PM
  genz: at("gen#2"),
  vlog: at("a#3"),                      // "A day in the life of the president."
  bills: at("new#2"),                   // "New rule: a law only passes if it gets a million likes."
  only: at("only"),
  million: at("million"),
  likes: at("likes"),
  party: at("and#4"),                   // "And the White House throws the biggest party..."
  // ---------------- gen alpha, 9 PM
  alpha: at("gen#3"),
  robux: at("robux"),                   // bill -> coin
  currency: at("national#4"),
  homework: at("homework"),             // books -> shredder
  phones: at("every#5"),                // phones pour into the bin
  ipad: at("ipad"),
  address: at("at"),                    // "At nine p.m., the president addresses the nation."
  nine: at("nine"),
  podium: at("the#14"),                 // "The whole speech is two words:"
  six: at("six"),
  seven: at("seven"),
  wall: at("wall"),                     // "Wall Street crashes before he puts his hands down."
  crashes: at("crashes"),
  down: at("down"),
  voiceEnd: T.end,
  end: T.end + 12,
};
export const TOTAL = B.end;
