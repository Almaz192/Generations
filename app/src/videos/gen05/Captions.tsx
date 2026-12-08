// Video 05 screen text: the channel's captions (gen01 CaptionsLayer) fed with this video's captions.json
// (tools/captions/make_captions.py + captions/groups.txt) + the GENERATION LABEL at the top (video 04 GenLabel style).
// The hook (s1-s2b) has no label: "for one generation" is a riddle until Gen Alpha.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import CAPS from "../../../../videos/05-homework/captions/captions.json";
import { CaptionsLayer, CaptionGroups } from "../gen01/Captions";
import { DISPLAY, useFonts } from "../../engine/fonts";
import { B, TOTAL } from "./timeline";

export const GEN_LABELS5 = [
  { name: "BOOMERS", year: "1962", color: "#8fc0ec", from: B.s3, to: B.s6 },
  { name: "GEN X", year: "1986", color: "#6f9ee0", from: B.s6, to: B.s8 },
  { name: "MILLENNIALS", year: "2006", color: "#f0b24a", from: B.s8, to: B.s11 },
  { name: "GEN Z", year: "2017", color: "#c4a8f4", from: B.s11, to: B.s13 },
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.s13, to: B.like - 4 },
  // s16 match cut (agent A: dissolve to the 1962 Boomer at like-4, back to Alpha at like+20)
  { name: "BOOMERS", year: "1962", color: "#8fc0ec", from: B.like - 4, to: B.like + 20 },
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.like + 20, to: TOTAL },
];

const STROKE = "#1a120e";
const SHADOW = "6px 7px 9px rgba(0,0,0,1), 6px 7px 9px rgba(0,0,0,0.9), 7px 9px 16px rgba(0,0,0,0.8)";

export const GenLabel5: React.FC<{ top?: number }> = ({ top = 230 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  const i = GEN_LABELS5.findIndex((g) => f >= g.from && f < g.to);
  if (!fonts || i < 0) return null;
  const L = GEN_LABELS5[i];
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

const CAPS5 = CAPS as CaptionGroups;
export const Gen05Text: React.FC<{ look?: string; strokePx?: number; label?: boolean }> = ({ look = "diagSoft", strokePx = 5, label = true }) => (
  <>
    {label ? <GenLabel5 /> : null}
    <CaptionsLayer look={look} strokePx={strokePx} caps={CAPS5} />
  </>
);
