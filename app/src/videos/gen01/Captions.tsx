// Video 01 captions as their own transparent layer (the owner composites it in the edit; we also burn a preview).
// Timings and line breaks come from tools/captions/make_captions.py (captions.json): 2-3 words, one line, no periods,
// no gaps mid-speech, hidden when the narrator is silent. Style = the owner's editor preset:
//   Gotham Black 72 (stand-in: Montserrat Black, OFL; Gotham is commercial and not installed), centred,
//   white fill, 4 px black outer stroke, black shadow 100 % at 135 deg, distance 3, size 6, blur 12;
//   placed below the centre (text centre at y = 1490 of 1920, as in the owner's reference frame).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import CAPS from "../../../../videos/01-million/captions/captions.json";

const FAMILY = "Gen01Caption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });

export const CAPTION_STYLE = { size: 72, centerY: 1490, stroke: 4, shadow: { dist: 3, angle: 135, size: 6, blur: 12 } };

/** caption shadow looks (owner picks): soft = current; drop = hard offset straight down + soft halo (3D look);
 *  diag = hard offset down-right + soft halo; heavy = thick hard drop + wider dark halo */
export const SHADOWS: Record<string, string> = {
  soft: "", // filled in from CAPTION_STYLE below
  drop: "0px 7px 0px #000000, 0px 9px 14px rgba(0,0,0,0.85)",
  diag: "5px 6px 0px #000000, 6px 8px 14px rgba(0,0,0,0.85)",
  heavy: "0px 9px 0px #000000, 0px 4px 0px #000000, 0px 12px 22px rgba(0,0,0,0.95)",
  // owner's pick (2026-11-29): variant 3's down-right direction, but blurred; stacked so it stays dense and visible
  diagSoft: "6px 7px 9px rgba(0,0,0,1), 6px 7px 9px rgba(0,0,0,1), 7px 9px 16px rgba(0,0,0,0.85), 3px 4px 4px rgba(0,0,0,0.9)",
  // owner's pick (2026-11-29, 2): a soft dark halo on ALL sides (top, left, right, bottom), a little heavier down-right
  halo: "0px 0px 9px rgba(0,0,0,0.85), 0px 0px 9px rgba(0,0,0,0.6), 0px 0px 18px rgba(0,0,0,0.5), 3px 4px 10px rgba(0,0,0,0.75)",
};
export type CaptionGroups = { groups: { text: string; f0: number; f1: number }[] };
/** the caption layer for any video: pass that video's captions.json as `caps` (defaults to video 01's) */
export const CaptionsLayer: React.FC<{ look?: string; strokePx?: number; caps?: CaptionGroups }> = ({ look, strokePx, caps = CAPS as CaptionGroups }) => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready) return null;
  const g = caps.groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const { size, centerY, stroke, shadow } = CAPTION_STYLE;
  const a = (shadow.angle * Math.PI) / 180, dx = Math.round(-Math.cos(a) * shadow.dist * 10) / 10, dy = Math.round(Math.sin(a) * shadow.dist * 10) / 10;
  // pop on every new group: 4 frames, barely there (0.9 -> 1.04 -> 1.0) — readable, never a bounce
  const t = f - g.f0, pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: centerY - size * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap",
        transform: `scale(${pop})`, transformOrigin: "50% 50%",
        fontFamily: FAMILY, fontWeight: 900, fontSize: size, lineHeight: 1.2, color: "#ffffff",
        WebkitTextStroke: `${(strokePx ?? stroke) * 2}px #000000`, paintOrder: "stroke fill",   // centred stroke: half of it shows outside
        textShadow: look && SHADOWS[look] ? SHADOWS[look] : `${dx * 2}px ${dy * 2}px 0px rgba(0,0,0,0.85), ${dx * 2}px ${dy * 2.5}px ${shadow.blur}px rgba(0,0,0,0.95), 0px 0px ${shadow.size}px rgba(0,0,0,0.6)`,
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};

/** transparent composition: render as PNG frames -> an alpha .mov overlay */
export const Gen01Captions: React.FC<{ look?: string; strokePx?: number }> = ({ look = "diagSoft", strokePx = 5 }) => <CaptionsLayer look={look} strokePx={strokePx} />;
