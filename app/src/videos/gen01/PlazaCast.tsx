// Everyone on the PLAZA for the whole video, driven by absolute frames (timeline.ts beats). Every plaza shot renders
// <PlazaCast/>, so the lineup is continuous across cuts: who stepped forward, faces, poses, counters, cases.
import React from "react";
import { useStage } from "../../engine/context";
import { Card, SeatedCard, GenId, headTop, stepForward, toward } from "../../engine/cast";
import { MoneyCounter, NameLabel } from "../../engine/labels";
import { tween } from "../../engine/camera";
import type { V3 } from "../../engine/camera";
import { B, counterAt } from "./timeline";
import { Briefcase, caseAnim } from "./props/Briefcase";
import { PLAZA } from "./locations/Plaza";
import { Shredder } from "./props/Shredder";

type K<T> = [number, T][];
export const ROW: { gen: GenId; x: number; label: string; years: string }[] = [
  { gen: "alpha", x: -1.17, label: "GEN ALPHA", years: "2013–2024" },
  { gen: "z", x: -0.39, label: "GEN Z", years: "1997–2012" },
  { gen: "millennial", x: 0.39, label: "MILLENNIALS", years: "1981–1996" },
  { gen: "boomer", x: 1.17, label: "BOOMERS", years: "1946–1964" },
];
export const CASE_Z = 0.72;
export const SHRED_AT = B.mStep + 4;   // the shredder pops up in front of the Millennial
export const GENX_SEAT: V3 = [PLAZA.bench[0] - 0.35, PLAZA.benchSeatY, PLAZA.bench[2] + 0.05];

// [start, end) of each person's turn in front of the row
const STEP: Record<string, [number, number][]> = {
  alpha: [[B.alphaStep, B.react + 8]],
  z: [[B.zStep, B.mStep]],
  millennial: [[B.mStep, B.bank]],
  boomer: [[B.rv, B.yearCard]],
};

const r = B.react;
const EXPR: Record<string, K<string>> = {
  alpha: [[0, "neutral"], [B.slam, "shock"], [B.open + 14, "happy"], [B.coinEyes, "logo"], [r + 20, "happy"],
    [B.forNow + 20, "shock"], [B.mStep, "neutral"], [B.spite, "laugh"], [B.bank, "neutral"], [B.who, "confused"]],
  z: [[0, "neutral"], [B.slam, "shock"], [B.open + 16, "happy"], [r, "laugh"], [B.zStep, "neutral"], [B.ten, "happy"],
    [B.forNow, "happy"], [B.forNow + 34, "smug"], [B.mStep, "neutral"], [B.spite, "laugh"], [B.rvBought, "shock"], [B.who, "confused"]],
  millennial: [[0, "neutral"], [B.slam, "shock"], [B.open + 15, "happy"], [r, "judge"], [B.forNow + 20, "shock"],
    [B.mStep, "neutral"], [B.loans, "happy"], [B.sigh, "cry"], [B.toast, "happy"], [B.toast + 12, "smug"], [B.bank, "neutral"],
    [B.rvBought, "shock"], [B.turn, "judge"], [B.who, "confused"]],
  boomer: [[0, "neutral"], [B.slam, "shock"], [B.open + 17, "happy"], [r, "judge"], [B.forNow + 20, "shock"],
    [B.mStep, "neutral"], [B.toast + 14, "confused"], [B.bank, "neutral"], [B.rv, "happy"], [B.who, "confused"]],
};
const POSE: Record<string, K<string>> = {
  alpha: [[0, "default"], [B.who, "shrug"]],
  z: [[0, "default"], [B.who, "shrug"]],
  millennial: [[0, "default"], [B.toast + 2, "holdUp"], [B.bank, "default"], [B.who, "shrug"]],
  boomer: [[0, "default"], [r, "facepalm"], [r + 44, "default"], [B.rv, "holdUp"], [B.yearCard, "default"], [B.who, "shrug"]],
};
const PROP: Record<string, (f: number) => string | null | undefined> = {
  millennial: (f) => (f >= B.toast + 2 && f < B.bank ? "toast" : undefined),
  boomer: (f) => (f >= B.rv && f < B.yearCard ? "keys" : undefined),
};
/** head turns: millennial shakes his head at alpha, glares at the boomer over the toast, slowly turns at the sticker */
function lookAt(gen: GenId, f: number): number | undefined {
  if (gen === "millennial") {
    if (f >= r + 4 && f < r + 34) return Math.sin(((f - r - 4) / 30) * Math.PI * 4) * 0.7 * Math.sin(((f - r - 4) / 30) * Math.PI);
    if (f >= B.toast + 10 && f < B.bank) return tween(f, [[B.toast + 10, 0], [B.toast + 18, 1]]);
    if (f >= B.turn && f < B.yearCard + 30) return tween(f, [[B.turn, 0], [B.turn + 18, 1]], (u) => u * u * (3 - 2 * u));
  }
  if (gen === "boomer" && f >= B.toast + 14 && f < B.bank) return -0.8;
  if (gen === "z" && f >= B.forNow && f < B.mStep) return 0;
  return undefined;
}

/** the green block-buck eyes: pop in with an overshoot, then a money glow that pulses (quantised: few textures) */
export function cashEyes(f: number, at: number) {
  if (f < at) return undefined;
  const u = (f - at) / 8, pop = u >= 1 ? 1 : 0.35 + 0.95 * Math.sin(Math.min(1, u) * Math.PI * 0.75) / Math.sin(Math.PI * 0.75);
  const glow = 0.55 + 0.45 * Math.abs(Math.sin((f - at) * 0.22));
  return { eyePop: Math.round(pop * 20) / 20, eyeGlow: Math.round(glow * 4) / 4 };
}

function stepAt(gen: string, f: number) {
  let fwd = 0, hop = 0;
  for (const [a, b] of STEP[gen] ?? []) {
    const s = stepForward(f, a, { dist: 0.32 }), e = stepForward(f, b, { dist: 0.32 });
    fwd += s.fwd - e.fwd; hop += s.hop + e.hop;
  }
  return { fwd, hop };
}

export const PlazaCast: React.FC<{ labels?: boolean; counters?: boolean; cases?: boolean; genx?: boolean }> = ({ labels = true, counters = true, cases = true, genx = true }) => {
  const { f, cam } = useStage();
  const xLit = f >= B.genX;
  return (
    <>
      {ROW.map(({ gen, x, label, years }, i) => {
        const st = stepAt(gen, f);
        const base: V3 = [x, 0, 0];
        const pos = toward(base, [x, 0, 10], st.fwd);
        pos[1] += st.hop;
        const top = headTop(gen, [pos[0], 0, pos[2]], { camPos: cam.pos });
        const c = counterAt(gen, f);
        const ca = caseAnim(f, B.slam + (i % 2), B.open + i, { fall: 9 });
        return (
          <group key={gen}>
            <Card gen={gen} pos={pos} expr={EXPR[gen]} pose={POSE[gen]} prop={PROP[gen]?.(f)} look={lookAt(gen, f)} extra={gen === "alpha" ? cashEyes(f, B.coinEyes) : undefined} />
            {counters ? <MoneyCounter size={0.12} pos={top} value={c.value} spin={c.spin} state={c.state} stateAt={c.stateAt} popAt={B.open + 8 + i * 3} seed={i + 3} /> : null}
            {labels ? <NameLabel pos={[x, 0.02, 1.15]} title={label} sub={years} size={0.25} seed={i + 5} /> : null}
            {cases && ca.visible ? <Briefcase pos={[x, ca.dy, CASE_Z]} open={ca.open} glow={c.value > 0 ? ca.glow : 0} squash={ca.squash} rotY={(i - 1.5) * 0.06} scale={0.85} empty={c.value === 0 && !c.spin} /> : null}
          </group>
        );
      })}
      {f >= SHRED_AT && f < B.toast ? <Shredder pos={[0.39, 0, 1.12]} t={f - SHRED_AT} /> : null}
      {genx ? <GenX /> : null}
    </>
  );
};

/** Gen X on the bench: in shade, cool, unnoticed — until the finale */
export const GenX: React.FC = () => {
  const { f, cam } = useStage();
  const gain: K<number> = [[0, 0.38], [B.genX, 0.38], [B.genX + 8, 1]];
  const nod = f >= B.nod && f < B.nod + 14 ? Math.sin(((f - B.nod) / 14) * Math.PI) * 7 : 0;
  const c = counterAt("x", f);
  const seatTop = headTop("x", [GENX_SEAT[0], GENX_SEAT[1] - 0.5, GENX_SEAT[2]], { camPos: cam.pos });
  return (
    <>
      <SeatedCard gen="x" seat={GENX_SEAT} floorY={0} expr={[[0, "cool"], [B.shades, "shadesDown"]]}
        pose={[[0, "sit"], [B.sip, "sip"], [B.sip + 34, "sit"]]} gain={gain} tint={f < B.genX + 8 ? "#9fb0d8" : undefined} headDy={nod} />
      <Briefcase pos={[PLAZA.bench[0] + 0.45, PLAZA.benchSeatY, PLAZA.bench[2] + 0.02]} rotY={Math.PI / 2} open={0} scale={0.8} />
      {f >= B.xLabel ? <MoneyCounter size={0.12} pos={seatTop} value={c.value} state={c.state} stateAt={c.stateAt} popAt={B.xLabel} seed={9} /> : null}
      {f >= B.xLabel ? <NameLabel pos={[GENX_SEAT[0] - 0.66, GENX_SEAT[1] + 0.03, GENX_SEAT[2] + 0.12]} title="GEN X" sub="1965–1980" size={0.22} popAt={B.xLabel + 3} seed={11} /> : null}
    </>
  );
};
