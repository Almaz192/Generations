// Video 04 screen text: the channel's captions (gen01 CaptionsLayer) fed with this video's captions.json
// (tools/captions/make_captions.py + captions/groups.txt) + the GENERATION LABEL at the top (gen03 GenLabel style:
// name in the generation's cast colour, year under it; soft pop-in when the generation changes, a quiet year change
// inside Gen Z 2007 -> 2017, short fade out).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import CAPS from "../../../../videos/04-school-bans/captions/captions.json";
import { CaptionsLayer, CaptionGroups } from "../gen01/Captions";
import { DISPLAY, useFonts } from "../../engine/fonts";
import { B, TOTAL } from "./timeline";

export const GEN_LABELS4 = [
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.alpha - 4, to: B.s3 },
  { name: "BOOMERS", year: "1968", color: "#8fc0ec", from: B.s3, to: B.s6 },
  { name: "GEN X", year: "1985", color: "#6f9ee0", from: B.s6, to: B.s9 },
  { name: "MILLENNIALS", year: "1999", color: "#f0b24a", from: B.s9, to: B.s12 },
  { name: "GEN Z", year: "2007", color: "#c4a8f4", from: B.s12, to: B.s13 },
  { name: "GEN Z", year: "2017", color: "#c4a8f4", from: B.s13, to: B.s15 },
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.s15, to: TOTAL },
];

const STROKE = "#1a120e";
const SHADOW = "6px 7px 9px rgba(0,0,0,1), 6px 7px 9px rgba(0,0,0,0.9), 7px 9px 16px rgba(0,0,0,0.8)";

export const GenLabel4: React.FC<{ top?: number }> = ({ top = 230 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  const i = GEN_LABELS4.findIndex((g) => f >= g.from && f < g.to);
  if (!fonts || i < 0) return null;
  const L = GEN_LABELS4[i], prev = GEN_LABELS4[i - 1], next = GEN_LABELS4[i + 1];
  const sameAsPrev = !!prev && prev.name === L.name && prev.to === L.from;
  const sameAsNext = !!next && next.name === L.name && next.from === L.to;
  const t = f - L.from, left = L.to - f;
  const pop = sameAsPrev ? 1 : [0.82, 0.92, 1.02, 1.05, 1.02][t] ?? 1;
  const op = Math.min(sameAsPrev ? 1 : (t + 1) / 4, sameAsNext ? 1 : left / 5);
  const yearOp = sameAsPrev ? Math.min(1, (t + 1) / 8) : 1;          // the year alone fades in (2007 -> 2017)
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: op, transform: `scale(${pop})`, transformOrigin: "50% 40%" }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 96, lineHeight: 1.0, color: L.color, letterSpacing: 2, WebkitTextStroke: `12px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW }}>{L.name}</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 46, lineHeight: 1.1, color: "#fbf5e6", marginTop: 6, letterSpacing: 3, WebkitTextStroke: `8px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW, opacity: yearOp }}>{L.year}</div>
      </div>
    </AbsoluteFill>
  );
};

const CAPS4 = CAPS as CaptionGroups;
export const Gen04Text: React.FC<{ look?: string; strokePx?: number; label?: boolean }> = ({ look = "diagSoft", strokePx = 5, label = true }) => (
  <>
    {label ? <GenLabel4 /> : null}
    <CaptionsLayer look={look} strokePx={strokePx} caps={CAPS4} />
  </>
);
