// The classroom wall map of Europe, painted with the brush: aged paper, sea with ripple strokes, faint graticule,
// countries from Natural Earth 1:110m (public domain, wh/europe110.ts) in muted vintage colours with wobbly brush
// borders, hand-lettered names, a title, a compass rose and a scale bar. Plus the red arrow overlay that draws itself.
import { BR, DISPLAY, HAND, paintTex, rng, Pt } from "./kit";
import { EUROPE, EUROPE_W, EUROPE_H, projectLonLat } from "./europe110";
import { letter, INK } from "./paper";

type G = CanvasRenderingContext2D;
/** paper layout in design px: the map rect sits inside margins (title band on top) */
export const MAP_PAPER = { w: 1280, h: 1290, mx: 90, my: 170, mw: EUROPE_W, mh: EUROPE_H };
const PALETTE = ["#e6d2a0", "#d9ab8c", "#c4cf9c", "#e6c0aa", "#d6c48c", "#b9c9a8", "#e3bd8f"];
const OUTSIDE = "#ddd3bf", SEA = "#b2c9c3";
/** id -> display name and font size (design px); countries not listed are drawn but not named */
const NAMES: Record<string, [string, number]> = {
  DEU: ["GERMANY", 30], FRA: ["FRANCE", 34], ESP: ["SPAIN", 34], PRT: ["PORT.", 20], ITA: ["ITALY", 26], GBR: ["U.K.", 24], IRL: ["IRELAND", 18],
  POL: ["POLAND", 28], NOR: ["NORWAY", 26], SWE: ["SWEDEN", 26], FIN: ["FINLAND", 26], ISL: ["ICELAND", 20], DNK: ["DENMARK", 16],
  NLD: ["NETH.", 14], BEL: ["BELG.", 14], CHE: ["SWITZ.", 14], AUT: ["AUSTRIA", 16], CZE: ["CZECHIA", 16], HUN: ["HUNGARY", 16],
  ROU: ["ROMANIA", 22], BGR: ["BULGARIA", 18], GRC: ["GREECE", 20], UKR: ["UKRAINE", 32], BLR: ["BELARUS", 22], RUS: ["RUSSIA", 40],
  TUR: ["TURKEY", 30], SRB: ["SERBIA", 15], HRV: ["CROATIA", 14], SVK: ["SLOVAKIA", 13], LTU: ["LITH.", 13], LVA: ["LATVIA", 14], EST: ["ESTONIA", 14],
  MAR: ["MOROCCO", 22], DZA: ["ALGERIA", 26], TUN: ["TUNISIA", 16], LBY: ["LIBYA", 24], KAZ: ["KAZAKHSTAN", 24], SYR: ["SYRIA", 16],
};
const LABEL_NUDGE: Record<string, [number, number]> = { NOR: [-40, 40], SWE: [6, 10], FIN: [6, 0], RUS: [-20, 40], GBR: [6, 18], DEU: [0, 4], FRA: [0, 10], ITA: [-14, -18], GRC: [-8, 0], TUR: [-40, 8], KAZ: [-60, 120], DZA: [0, -150], LBY: [-30, -120], MAR: [30, -40], CHE: [0, 2], DNK: [-2, 6], HRV: [-10, -8], ISL: [0, 2] };

const pts = (flat: number[]): Pt[] => { const o: Pt[] = []; for (let i = 0; i < flat.length; i += 2) o.push([flat[i], flat[i + 1]]); return o; };

/** the base map (no arrow). `highlight` = an ADM0_A3 id or a lower-case English name ("germany"); its fill is warmer */
export const mapPaperTex = (highlight: string | null, k = 1.6) => paintTex(`europe-map-${highlight}-${k}`, Math.round(MAP_PAPER.w * k), Math.round(MAP_PAPER.h * k), (g) => {
  g.setTransform(k, 0, 0, k, 0, 0);
  const { w: W, h: H, mx, my, mw, mh } = MAP_PAPER, r = rng(13);
  const hl = highlight ? (highlight.length === 3 ? highlight.toUpperCase() : EUROPE.find((c) => c.name.toLowerCase() === highlight.toLowerCase())?.id ?? "") : "";
  // paper
  g.fillStyle = "#efe4c8"; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.12;
  for (let i = 0; i < 70; i++) BR.dab(g, r() * W, r() * H, 30 + r() * 60, 14 + r() * 30, "#b89a62", i);
  g.restore();
  // title band
  letter(g, "EUROPE", W / 2, 112, 92, INK, 5);
  g.save(); g.fillStyle = "#5a4636"; g.font = `30px "${HAND}"`; g.textAlign = "center"; g.fillText("POLITICAL  MAP", W / 2, 152); g.restore();
  // the map window
  g.save();
  g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
  g.translate(mx, my);
  g.fillStyle = SEA; g.fillRect(0, 0, mw, mh);
  g.save(); g.globalAlpha = 0.35;
  for (let i = 0; i < 140; i++) { const x = r() * mw, y = r() * mh; BR.stroke(g, [[x, y], [x + 14, y - 2], [x + 28, y]], { w: 2, color: "#8fb0aa", seed: 100 + i, taper: [0.3, 0.3] }); }
  g.restore();
  // graticule (every 10 degrees)
  g.save(); g.globalAlpha = 0.3;
  for (let lon = -30; lon <= 60; lon += 10) { const p: Pt[] = []; for (let lat = 25; lat <= 75; lat += 2.5) p.push(projectLonLat(lon, lat)); BR.stroke(g, p, { w: 1.6, color: "#5d7f86", seed: 200 + lon, taper: [0, 0] }); }
  for (let lat = 30; lat <= 75; lat += 10) { const p: Pt[] = []; for (let lon = -40; lon <= 70; lon += 2.5) p.push(projectLonLat(lon, lat)); BR.stroke(g, p, { w: 1.6, color: "#5d7f86", seed: 300 + lat, taper: [0, 0] }); }
  g.restore();
  // countries: fills, then brush borders
  for (const c of EUROPE) {
    const fill = c.id === hl ? "#e9b65a" : c.cont === "Europe" || c.id === "TUR" || c.id === "CYP" ? PALETTE[(c.c7 - 1 + 7) % 7] : OUTSIDE;
    for (const ring of c.rings) BR.fill(g, pts(ring), fill);
  }
  for (const c of EUROPE) for (const [i, ring] of c.rings.entries()) BR.outline(g, pts(ring), { w: c.id === hl ? 3.2 : 2.1, color: "#4a3426", seed: c.id.charCodeAt(0) * 7 + c.id.charCodeAt(1) + i, k: 0.25, over: 0.02 });
  // names
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const c of EUROPE) {
    const n = NAMES[c.id];
    if (!n) continue;
    const [dx, dy] = LABEL_NUDGE[c.id] ?? [0, 0];
    const europe = c.cont === "Europe" || c.id === "TUR";
    g.save(); g.globalAlpha = europe ? 0.92 : 0.55;
    letter(g, n[0], c.label[0] + dx, c.label[1] + dy + n[1] * 0.35, n[1], c.id === hl ? "#5a1e14" : "#3a2a20", c.id.charCodeAt(2), HAND, 0.12);
    g.restore();
  }
  // sea names
  g.save(); g.globalAlpha = 0.6; g.fillStyle = "#3d5f66"; g.font = `italic 26px "${HAND}"`;
  for (const [s, lon, lat] of [["ATLANTIC OCEAN", -18, 46], ["NORTH SEA", 3.5, 56.2], ["MEDITERRANEAN SEA", 17, 34.6], ["BLACK SEA", 34, 43.2], ["BALTIC SEA", 19.2, 57.4]] as [string, number, number][]) {
    const [x, y] = projectLonLat(lon, lat); g.fillText(s, x, y);
  }
  g.restore();
  // compass rose (Atlantic) and scale bar
  const [cx, cy] = projectLonLat(-21, 57);
  BR.outline(g, Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return [cx + Math.cos(a) * 42, cy + Math.sin(a) * 42] as Pt; }), { w: 2.5, color: "#4a3426", seed: 5, k: 0.2 });
  BR.fill(g, [[cx, cy - 70], [cx + 12, cy], [cx, cy + 70], [cx - 12, cy]], "#4a3426");
  BR.fill(g, [[cx - 70, cy], [cx, cy - 12], [cx + 70, cy], [cx, cy + 12]], "#7a5a42");
  g.save(); g.fillStyle = "#4a3426"; g.font = `28px "${DISPLAY}"`; g.fillText("N", cx, cy - 92); g.restore();
  const sx = 70, sy = mh - 46;
  for (let i = 0; i < 4; i++) BR.fill(g, [[sx + i * 50, sy], [sx + (i + 1) * 50, sy], [sx + (i + 1) * 50, sy + 10], [sx + i * 50, sy + 10]], i % 2 ? "#efe4c8" : "#4a3426");
  BR.outline(g, [[sx, sy], [sx + 200, sy], [sx + 200, sy + 10], [sx, sy + 10]], { w: 2, color: "#4a3426", seed: 9, k: 0.1 });
  g.save(); g.fillStyle = "#4a3426"; g.font = `20px "${HAND}"`; g.fillText("0", sx, sy - 14); g.fillText("800 km", sx + 200, sy - 14); g.restore();
  g.restore();
  // map border: double brush frame
  BR.outline(g, [[mx, my], [mx + mw, my], [mx + mw, my + mh], [mx, my + mh]], { w: 6, color: "#3a2a20", seed: 21, k: 0.15 });
  BR.outline(g, [[mx - 14, my - 14], [mx + mw + 14, my - 14], [mx + mw + 14, my + mh + 14], [mx - 14, my + mh + 14]], { w: 2.5, color: "#3a2a20", seed: 22, k: 0.15 });
});

// ---------------------------------------------------------------- the arrow
/** the arrow's path in paper design px: from the Atlantic, arcing over the Bay of Biscay and France into Germany */
export function arrowPath(target: [number, number] = [10.2, 51.0], from: [number, number] = [-19, 41.5], bend = 0.34): Pt[] {
  const [ax, ay] = projectLonLat(...from), [bx, by] = projectLonLat(...target);
  const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay;
  const cx = mx + dy * bend, cy = my - dx * bend;   // control point to the upper side
  const out: Pt[] = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t; out.push([MAP_PAPER.mx + u * u * ax + 2 * u * t * cx + t * t * bx, MAP_PAPER.my + u * u * ay + 2 * u * t * cy + t * t * by]); }
  return out;
}
/** draw the arrow at progress a (0..1): the shaft grows (0 -> 0.78), then the head strokes land (0.78 -> 1) */
export function drawArrow(g: G, a: number, path: Pt[], color = "#d3262b") {
  if (a <= 0) return;
  const shaft = Math.min(1, a / 0.78), n = Math.max(2, Math.round((path.length - 1) * shaft) + 1);
  const sp = path.slice(0, n);
  g.save();
  g.globalAlpha = 0.25; BR.stroke(g, sp.map(([x, y]) => [x + 9, y + 10] as Pt), { w: 64, color: "#3a0a0a", seed: 3, taper: [0.25, 0.04], tip: 0.3 });
  g.globalAlpha = 1; BR.stroke(g, sp, { w: 64, color, seed: 4, taper: [0.25, shaft >= 1 ? 0.0 : 0.04], tip: 0.35 });
  g.globalAlpha = 0.35; BR.stroke(g, sp.map(([x, y]) => [x - 6, y - 9] as Pt), { w: 14, color: "#ff8a7a", seed: 5, taper: [0.3, 0.2] });
  g.restore();
  if (a > 0.78) {
    const h = Math.min(1, (a - 0.78) / 0.18);
    const tip = path[path.length - 1], back = path[path.length - 6];
    const ang = Math.atan2(tip[1] - back[1], tip[0] - back[0]), L = 170 * h;
    const tipX = tip[0] + Math.cos(ang) * 44, tipY = tip[1] + Math.sin(ang) * 44;
    const wing = (s: number): Pt => [tipX - Math.cos(ang + s * 0.5) * L, tipY - Math.sin(ang + s * 0.5) * L];
    const head: Pt[] = [[tipX, tipY], wing(1), [tipX - Math.cos(ang) * L * 0.62, tipY - Math.sin(ang) * L * 0.62], wing(-1)];
    g.save(); g.globalAlpha = 0.25; BR.fill(g, head.map(([x, y]) => [x + 9, y + 10] as Pt), "#3a0a0a"); g.restore();
    BR.fill(g, BR.wobble(head, 1.5, 7, true), color);
    BR.outline(g, head, { w: 6, color: "#8a1014", seed: 8, k: 0.3 });
  }
}
