// _probe: minimal example of the style-module contract and of the brush kit. NOT a proposed style.
import { blob, outline, stroke, fill, flatShadow, dab, mix, CELL } from "../brush.js";

export const meta = { id: "_probe", name: "probe", bg: "#f5eddc" };
const INK = "#1d1b2e";

const layout = (gen) => {
  const kid = gen.id === "alpha";
  const a = kid ? 62 : 52, b = a * 0.98;
  const sole = CELL.sole, legs = kid ? 120 : 175, torso = kid ? 110 : 140;
  const hip = sole - legs, chin = hip - torso, hc = chin - b * 0.85;
  return { a, b, hip, chin, hc, cx: CELL.cx };
};
export const headBox = (gen) => { const L = layout(gen); return { cx: L.cx, cy: L.hc, r: L.a }; };

export function drawCharacter(g, gen, { expr = "neutral", seed = 1 } = {}) {
  const L = layout(gen), { cx, hc, a, b, hip, chin } = L;
  // legs: tapered strokes
  stroke(g, [[cx - 14, hip], [cx - 18, (hip + CELL.sole) / 2], [cx - 20, CELL.sole]], { w: 7, taper: [0.05, 0.12], seed: seed + 1, color: INK });
  stroke(g, [[cx + 14, hip], [cx + 17, (hip + CELL.sole) / 2], [cx + 22, CELL.sole]], { w: 7, taper: [0.05, 0.12], seed: seed + 2, color: INK });
  // torso
  const tp = blob(cx, (hip + chin) / 2, 42, (hip - chin) / 2 + 6, { nBot: 2.6, egg: 0.15, seed: seed + 3, wob: 0.015 });
  fill(g, tp, "#5b8fd6"); flatShadow(g, tp, mix("#5b8fd6", INK, 0.3), -10, -8);
  outline(g, tp, { w: 5.5, seed: seed + 4, color: INK });
  // head
  const hp = blob(cx, hc, a, b, { nTop: 1.8, nBot: 2.3, egg: -0.1, asym: 0.06, rot: 0.04, seed: seed + 5 });
  fill(g, hp, "#f3d2b3");
  outline(g, hp, { w: 6, seed: seed + 6, color: INK });
  // face
  if (expr === "shock") {
    for (const s of [-1, 1]) { const ep = blob(cx + s * 15, hc - 2, 12 + s, 13, { seed: seed + 7 + s, wob: 0.05 }); fill(g, ep, "#ffffff"); outline(g, ep, { w: 3, seed: seed + 9 + s, color: INK, k: 0.4 }); dab(g, cx + s * 15 + 1, hc, 3.5, 4, INK, seed + 11 + s); }
    const mp = blob(cx + 3, hc + 30, 9, 12, { seed: seed + 13, wob: 0.06 }); fill(g, mp, "#5a1e28"); outline(g, mp, { w: 3, seed: seed + 14, color: INK });
  } else {
    dab(g, cx - 13, hc, 4.5, 6, INK, seed + 7); dab(g, cx + 15, hc - 1, 4.2, 5.6, INK, seed + 8);
    stroke(g, [[cx - 6, hc + 26], [cx + 4, hc + 29], [cx + 14, hc + 25]], { w: 3.6, taper: [0.3, 0.4], seed: seed + 9, color: INK });
  }
  stroke(g, [[cx - 24, hc - 22], [cx - 6, hc - 25]], { w: 4.5, taper: [0.2, 0.5], seed: seed + 15, color: INK });
  stroke(g, [[cx + 7, hc - 26], [cx + 25, hc - 21]], { w: 4.5, taper: [0.5, 0.2], seed: seed + 16, color: INK });
}
