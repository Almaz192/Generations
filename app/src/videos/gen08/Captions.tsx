// Video 08 screen text: the HOOK TITLE (owner rule 2026-12-09: every video opens with its title at the top, only on the
// first line, in the channel's title style, and that line has no captions), the channel's captions (gen01 CaptionsLayer
// fed with captions.json from tools/captions/make_captions.py + captions/groups.txt), and the GENERATION LABEL at the top
// of each act (video 04/06 GenLabel style). The hook (s1) and the final loop shot (s16) have no label.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import CAPS from "../../../../videos/08-crush-date/captions/captions.json";
import { CaptionsLayer, CaptionGroups } from "../gen01/Captions";
import { DISPLAY, useFonts } from "../../engine/fonts";
import { B, T } from "./timeline";

export const GEN_LABELS8 = [
  { name: "BOOMERS", year: "1962", color: "#8fc0ec", from: B.s2, to: B.s5 },
  { name: "GEN X", year: "1986", color: "#6f9ee0", from: B.s5, to: B.s7 },
  { name: "MILLENNIALS", year: "2002", color: "#f0b24a", from: B.s7, to: B.s10 },
  { name: "GEN Z", year: "2017", color: "#c4a8f4", from: B.s10, to: B.s12 },
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.s12, to: B.s16 },
];

const STROKE = "#1a120e";
const SHADOW = "6px 7px 9px rgba(0,0,0,1), 6px 7px 9px rgba(0,0,0,0.9), 7px 9px 16px rgba(0,0,0,0.8)";

export const GenLabel8: React.FC<{ top?: number }> = ({ top = 230 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  const i = GEN_LABELS8.findIndex((g) => f >= g.from && f < g.to);
  if (!fonts || i < 0) return null;
  const L = GEN_LABELS8[i];
  const t = f - L.from, left = L.to - f;
  const pop = [0.82, 0.92, 1.02, 1.05, 1.02][t] ?? 1;
  const op = Math.min((t + 1) / 4, left / 5);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: op, transform: `scale(${pop})`, transformOrigin: "50% 40%" }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 96, lineHeight: 1.0, color: L.color, letterSpacing: 2, WebkitTextStroke: `12px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW }}>{L.name}</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 46, lineHeight: 1.1, color: "#fbf5e6", marginTop: 6, letterSpacing: 3, WebkitTextStroke: `8px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW }}>{L.year}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the hook title: each word pops in as it is spoken
const TITLE: { w: string; at: string; color?: string }[][] = [
  [{ w: "HOW", at: "how" }, { w: "DID", at: "did" }, { w: "EVERY", at: "every" }],
  [{ w: "GENERATION", at: "generation" }],
  [{ w: "ASK", at: "ask" }, { w: "THEIR", at: "their" }],
  [{ w: "CRUSH", at: "crush", color: "#ff6f91" }, { w: "OUT?", at: "out" }],
];
const TITLE_END = B.s2;   // gone when the Boomers act starts

export const HookTitle8: React.FC<{ top?: number }> = ({ top = 210 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  if (!fonts || f >= TITLE_END + 6) return null;
  const out = Math.max(0, Math.min(1, (TITLE_END + 6 - f) / 8));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 40, right: 40, top, textAlign: "center", opacity: out }}>
        {TITLE.map((line, li) => (
          <div key={li} style={{ lineHeight: 1.02 }}>
            {line.map((x, wi) => {
              const t = f - Math.max(0, T.at(x.at) - 2);
              if (t < 0) return <span key={wi} style={{ display: "inline-block", width: 0 }} />;
              const pop = [0.6, 0.9, 1.08, 1.12, 1.05, 1.0][t] ?? 1;
              const big = li === 1 || li === 3;
              return (
                <span key={wi} style={{ display: "inline-block", margin: "0 12px", transform: `scale(${pop}) rotate(${li % 2 ? -1.5 : 1.2}deg)`, fontFamily: DISPLAY, fontSize: big ? 124 : 100, color: x.color ?? "#fbf5e6", letterSpacing: 2, WebkitTextStroke: `14px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW }}>{x.w}</span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const CAPS8 = CAPS as CaptionGroups;
export const Gen08Text: React.FC<{ look?: string; strokePx?: number; label?: boolean }> = ({ look = "diagSoft", strokePx = 5, label = true }) => (
  <>
    <HookTitle8 />
    {label ? <GenLabel8 /> : null}
    <CaptionsLayer look={look} strokePx={strokePx} caps={CAPS8} />
  </>
);
