// Video 03 screen text: the channel's captions (gen01 CaptionsLayer, owner's style) fed with this video's captions.json
// (tools/captions/make_captions.py + captions/groups.txt), plus the GENERATION LABEL at the top (owner, 2026-12-02:
// "сверху акцент Gen X, Gen Z — чтобы люди понимали, про какое поколение речь"): the generation's name in the channel
// display font, in that generation's cast colour, and the era year under it, for the whole act; a soft pop-in when the
// act starts (no flash), a short fade before the next one. No label in the hook (all five eras on one street).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import CAPS from "../../../../videos/03-home-before-dark/captions/captions.json";
import { CaptionsLayer, CaptionGroups } from "../gen01/Captions";
import { DISPLAY, HAND, useFonts } from "../../engine/fonts";
import { B, TOTAL } from "./timeline";

/** the acts: label text, year, colour (the cast's key colour), frames */
export const GEN_LABELS = [
  { name: "BOOMERS", year: "1962", color: "#8fc0ec", from: B.s3, to: B.s6 },
  { name: "GEN X", year: "1984", color: "#6f9ee0", from: B.s6, to: B.s10a },
  { name: "MILLENNIALS", year: "2002", color: "#f0b24a", from: B.s10a, to: B.s13 },
  { name: "GEN Z", year: "2017", color: "#c4a8f4", from: B.s13, to: B.s17 },
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.s17, to: TOTAL },
];

const STROKE = "#1a120e";
const SHADOW = "6px 7px 9px rgba(0,0,0,1), 6px 7px 9px rgba(0,0,0,0.9), 7px 9px 16px rgba(0,0,0,0.8)";

export const GenLabel: React.FC<{ top?: number }> = ({ top = 230 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  const L = GEN_LABELS.find((g) => f >= g.from && f < g.to);
  if (!fonts || !L) return null;
  const t = f - L.from, left = L.to - f;
  const pop = [0.82, 0.92, 1.02, 1.05, 1.02][t] ?? 1;
  const op = Math.min(1, (t + 1) / 4, left / 5);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: op, transform: `scale(${pop})`, transformOrigin: "50% 40%" }}>
        <div style={{
          fontFamily: DISPLAY, fontSize: 96, lineHeight: 1.0, color: L.color, letterSpacing: 2,
          WebkitTextStroke: `12px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW,
        }}>{L.name}</div>
        <div style={{
          fontFamily: DISPLAY, fontSize: 46, lineHeight: 1.1, color: "#fbf5e6", marginTop: 6, letterSpacing: 3,
          WebkitTextStroke: `8px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW,
        }}>{L.year}</div>
      </div>
    </AbsoluteFill>
  );
};

const CAPS3 = CAPS as CaptionGroups;
/** captions + generation label (burned into the preview; also its own transparent composition for the edit) */
export const Gen03Text: React.FC<{ look?: string; strokePx?: number; label?: boolean }> = ({ look = "diagSoft", strokePx = 5, label = true }) => (
  <>
    {label ? <GenLabel /> : null}
    <CaptionsLayer look={look} strokePx={strokePx} caps={CAPS3} />
  </>
);
void HAND;
