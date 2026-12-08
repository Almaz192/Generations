// Video 04 props: motion helpers for the teacher's desk drawer (the through-line prop).
//   deskMotion(events)(f) -> { drawer, shake }   drawer 0..1 (open), shake 0..1 (the slam's rattle); events in absolute
//                                                frames, sorted: { f, open: dur } slides open (heavy, ease-out),
//                                                { f, to, dur } glides to a value, { f, slam: dur } a fast close with a
//                                                small bounce back out + desk shake
//   slamContact(events) -> frame the drawer hits shut (for SFX / camera kicks); slamKicks(f) -> Kick[] for the shot
//   dropPhone(f0, o) / dropItem(f0, o)          an `arrive` entry for <TeacherDesk arrive={{ phone: dropPhone(40) }}/>
import type { Kick } from "../../../../engine/camera";
import type { HandLook } from "./art";
import { clamp01 } from "./kit";

export type DeskEvent = { f: number; open?: number; slam?: number; to?: number; dur?: number };
const easeOutC = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const smooth = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };

type Seg = { f0: number; v0: number; kind: "open" | "slam" | "to"; to: number; dur: number };
function segs(events: DeskEvent[], start: number) {
  const S: Seg[] = [];
  let v = start;
  const sorted = [...events].sort((a, b) => a.f - b.f);
  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    const kind: Seg["kind"] = e.slam !== undefined ? "slam" : e.open !== undefined ? "open" : "to";
    const to = kind === "slam" ? 0 : kind === "open" ? e.to ?? 1 : e.to ?? 0;
    const dur = kind === "slam" ? e.slam! : kind === "open" ? e.open! : e.dur ?? 18;
    if (S.length) v = valueOf(S[S.length - 1], e.f);
    S.push({ f0: e.f, v0: v, kind, to, dur });
  }
  return S;
}
function valueOf(s: Seg, f: number) {
  const t = f - s.f0;
  if (s.kind === "slam") {
    if (t <= s.dur) { const u = clamp01(t / s.dur); return s.v0 + (s.to - s.v0) * u * u * u; }
    const tb = t - s.dur;  // bounce: pops back out ~3.5 % and settles
    return tb < 8 ? 0.035 * Math.sin((Math.PI * tb) / 4) * Math.max(0, 1 - tb / 8) * (tb < 4 ? 1 : 0.35) : s.to;
  }
  const u = clamp01(t / s.dur);
  return s.v0 + (s.to - s.v0) * (s.kind === "open" ? easeOutC(u) : smooth(u));
}
/** drawer + shake at frame f from a list of events (drawer value before the first event = `start`, default 0) */
export function deskMotion(events: DeskEvent[], start = 0) {
  const S = segs(events, start);
  return (f: number) => {
    let cur: Seg | null = null;
    for (const s of S) if (f >= s.f0) cur = s;
    const drawer = cur ? Math.max(0, valueOf(cur, f)) : start;
    let shake = 0;
    for (const s of S) if (s.kind === "slam") { const tb = f - (s.f0 + s.dur); if (tb >= 0 && tb < 12) shake = Math.max(shake, (1 - tb / 12) ** 1.5); }
    return { drawer, shake };
  };
}
/** frames where slams hit shut */
export const slamContact = (events: DeskEvent[]) => events.filter((e) => e.slam !== undefined).map((e) => e.f + e.slam!);
/** camera kicks for a slam that hits at frame f (engine Shot.kicks) */
export const slamKicks = (f: number, k = 1.6): Kick[] => [[f, k], [f + 3, k * 0.4]];

export type Arrive = { f: number; speed?: number; height?: number; hand?: HandLook | null; stagger?: number };
/** the phone dropped from a teacher's hand (hand enters ~14 f before f0, opens at f0) */
export const dropPhone = (f0: number, o: { hand?: HandLook | null; speed?: number; height?: number } = {}): Arrive => ({ f: f0, speed: o.speed ?? 0.75, height: o.height ?? 0.16, hand: o.hand });
/** any item falling in at f0 (stickers / spinners rain in staggered by `stagger` frames per piece) */
export const dropItem = (f0: number, o: { hand?: HandLook | null; speed?: number; height?: number; stagger?: number } = {}): Arrive => ({ f: f0, speed: o.speed ?? 1, height: o.height ?? 0.3, hand: o.hand, stagger: o.stagger });
