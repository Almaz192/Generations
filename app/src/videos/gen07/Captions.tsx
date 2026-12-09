// Video 07 screen text: the TITLE at the top on the first phrase (channel title style: Luckiest Guy, thick dark outline,
// heavy shadow, pop-in), then the GENERATION LABEL at the top per block (video 06 style) + the channel's captions
// (gen01 CaptionsLayer fed with captions.json; the first phrase has no captions — the title shows it).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import CAPS from "../../../../videos/07-fake-sick/captions/captions.json";
import { CaptionsLayer, CaptionGroups } from "../gen01/Captions";
import { DISPLAY, useFonts } from "../../engine/fonts";
import { B, TOTAL } from "./timeline";

export const GEN_LABELS7 = [
  { name: "BOOMERS", year: "1962", color: "#8fc0ec", from: B.b1, to: B.x1 },
  { name: "GEN X", year: "1986", color: "#6f9ee0", from: B.x1, to: B.millennials - 2 },
  { name: "MILLENNIALS", year: "2001", color: "#f0b24a", from: B.millennials - 2, to: B.x2 },
  { name: "GEN X", year: "1986", color: "#6f9ee0", from: B.x2, to: B.x3 },
  { name: "MILLENNIALS", year: "2001", color: "#f0b24a", from: B.x3, to: B.z1 },
  { name: "GEN Z", year: "2017", color: "#c4a8f4", from: B.z1, to: B.a1 },
  { name: "GEN ALPHA", year: "2026", color: "#ff9440", from: B.a1, to: TOTAL },
];
/** the title: first phrase only ("Every generation faked being sick to skip school.") */
export const TITLE7 = { lines: ["EVERY GENERATION", "FAKED BEING SICK"], from: 0, to: B.h2 };

const STROKE = "#1a120e";
const SHADOW = "6px 7px 9px rgba(0,0,0,1), 6px 7px 9px rgba(0,0,0,0.9), 7px 9px 16px rgba(0,0,0,0.8)";
const POP = [0.82, 0.92, 1.02, 1.05, 1.02];

export const Title7: React.FC<{ top?: number }> = ({ top = 230 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  if (!fonts || f < TITLE7.from || f >= TITLE7.to) return null;
  const left = TITLE7.to - f;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: Math.min(1, left / 5) }}>
        {TITLE7.lines.map((l, i) => {
          const t = f - (i ? B.faked - 2 : 0);
          if (t < 0) return <div key={i} style={{ height: 100 }} />;
          return (
            <div key={i} style={{ fontFamily: DISPLAY, fontSize: i ? 92 : 80, lineHeight: 1.08, color: i ? "#ffd84a" : "#fbf5e6", letterSpacing: 2,
              WebkitTextStroke: `12px ${STROKE}`, paintOrder: "stroke fill", textShadow: SHADOW, transform: `scale(${POP[t] ?? 1})`, transformOrigin: "50% 50%" }}>{l}</div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const GenLabel7: React.FC<{ top?: number }> = ({ top = 230 }) => {
  const f = useCurrentFrame();
  const fonts = useFonts();
  const i = GEN_LABELS7.findIndex((g) => f >= g.from && f < g.to);
  if (!fonts || i < 0) return null;
  const L = GEN_LABELS7[i];
  const t = f - L.from, left = L.to - f;
  const pop = POP[t] ?? 1;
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

const CAPS7 = CAPS as CaptionGroups;
export const Gen07Text: React.FC<{ look?: string; strokePx?: number; label?: boolean }> = ({ look = "diagSoft", strokePx = 5, label = true }) => (
  <>
    {label ? <><Title7 /><GenLabel7 /></> : null}
    <CaptionsLayer look={look} strokePx={strokePx} caps={CAPS7} />
  </>
);
