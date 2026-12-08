// Video 02, Millennial world: the big tear-off DAY CALENDAR on a beige office wall ("Fridays are mental health days").
// Brush-drawn pages (weekday in the display font, date, month band), flipping MON -> TUE -> WED -> THU -> FRI up and
// over the top binding, then holding on FRIDAY (room for the MENTAL HEALTH DAY stamp below the weekday).
// Set: plaster wall, the calendar on a wooden backing board, a shelf with a plant and a mug, window light from the left.
// World: the wall is the plane z = 0 facing +z; the calendar centre at CAL_WALL.cal (page top at y ~1.92).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { canvasTexture } from "../../../../engine/texcache";
import { usePBR, HDRI } from "../../../../engine/assets";
import { LookRig } from "../../../../engine/rig";
import { BR, DISPLAY, HAND, TX, Model, std, worldBox, clamp01, easeOut, MILL_INTERIOR_RIG } from "./common";
import type { V3, Pt } from "./common";

type G = CanvasRenderingContext2D;
const INK = "#2c1a12";
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---------------------------------------------------------------- pages
export type DayPage = { day: string; date: number; month: string; band: string; accent: string; friday?: boolean };
/** the week shown by default: Monday June 8 .. Friday June 12 (2026) */
export const WEEK: DayPage[] = [
  { day: "MONDAY", date: 8, month: "JUNE", band: "#9fb4c8", accent: "#7f97ad" },
  { day: "TUESDAY", date: 9, month: "JUNE", band: "#a9b9c4", accent: "#8a9cab" },
  { day: "WEDNESDAY", date: 10, month: "JUNE", band: "#b3bcc0", accent: "#939ea6" },
  { day: "THURSDAY", date: 11, month: "JUNE", band: "#bcc2bc", accent: "#9ea79f" },
  { day: "FRIDAY", date: 12, month: "JUNE", band: "#e99a86", accent: "#8fbf9a", friday: true },
];
export const PAGE = { w: 480, h: 600 };
/** one page (480 x 600 design units): month band, weekday (fitted), big date, a little doodle on Friday */
export function drawDayPage(g: G, p: DayPage, seed = 1) {
  const { w: W, h: H } = PAGE;
  g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, W, H);
  BR.fill(g, BR.wobble(rect(-6, -6, W + 12, 112), 1.4, seed, true), p.band);
  g.save(); g.fillStyle = "#fff8ec"; g.font = `50px "${HAND}"`; g.textAlign = "center"; g.fillText(p.month, W / 2, 76); g.restore();
  // weekday: fitted to the page width, slightly wobbly glyphs
  g.save();
  let size = 118;
  g.font = `${size}px "${DISPLAY}"`;
  const tw = g.measureText(p.day).width;
  if (tw > W - 56) size = Math.floor((size * (W - 56)) / tw);
  g.font = `${size}px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  const r = BR.rng(seed + 7), ws = [...p.day].map((ch) => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0);
  let x = W / 2 - tot / 2;
  [...p.day].forEach((ch, i) => {
    g.save(); g.translate(x + ws[i] / 2, 228 + (r() - 0.5) * size * 0.05); g.rotate((r() - 0.5) * 0.06);
    g.fillStyle = INK; g.fillText(ch, 0, 0); g.restore();
    x += ws[i];
  });
  g.restore();
  BR.stroke(g, [[56, 262], [W - 56, 264]], { w: 3, color: "#d9ccb2", seed: seed + 3, taper: [0.2, 0.2] });
  // the date
  g.save(); g.font = `250px "${DISPLAY}"`; g.textAlign = "center"; g.fillStyle = p.accent; g.fillText(String(p.date), W / 2, 500); g.restore();
  if (p.friday) { // a little sun + a heart doodle in the corners (brush)
    const cx = 74, cy = 470;
    BR.fill(g, BR.blob(cx, cy, 24, 23, { seed: seed + 11, wob: 0.06 }), "#f4c35a");
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; BR.stroke(g, [[cx + Math.cos(a) * 32, cy + Math.sin(a) * 32], [cx + Math.cos(a) * 44, cy + Math.sin(a) * 44]], { w: 4, color: "#e9a93a", seed: seed + 20 + i, taper: [0.3, 0.3] }); }
    BR.outline(g, BR.blob(cx, cy, 24, 23, { seed: seed + 11, wob: 0.06 }), { w: 3, color: INK, seed: seed + 12, k: 0.3 });
    const hx = W - 76, hy = 470, heart: Pt[] = [];
    for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; heart.push([hx + 16 * Math.sin(t) ** 3 * 1.4, hy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.4]); }
    BR.fill(g, BR.wobble(heart, 0.8, seed + 30, true), "#f08a8a");
    BR.outline(g, heart, { w: 3, color: INK, seed: seed + 31, k: 0.3 });
  } else {
    for (let i = 0; i < 3; i++) BR.dab(g, 60 + i * 16, 560, 3, 3, "#d9ccb2", seed + i);
  }
  BR.outline(g, rect(6, 6, W - 12, H - 12), { w: 4, color: "#d6c7a8", seed: seed + 50, k: 0.1 });
}
const pageTex = (p: DayPage, frame: number) => canvasTexture(`ml-day|${p.day}|${p.date}|${p.band}`, PAGE.w, PAGE.h, 1, frame, (g) => drawDayPage(g, p, p.date));

// ---------------------------------------------------------------- flipping
/** local frames: the first flip starts at flip0, the next ones every `every` frames, each takes `dur` frames */
export type FlipBeats = { flip0: number; every: number; dur: number };
export const FLIP_BEATS: FlipBeats = { flip0: 2, every: 3, dur: 6 };
/** frame where the last page (Friday) lies still */
export const flipLand = (b: FlipBeats = FLIP_BEATS, pages = WEEK.length) => b.flip0 + (pages - 2) * b.every + b.dur;
/** flip progress 0..1 of page i at local frame t (the last page never flips) */
export const flipAt = (i: number, t: number, b: FlipBeats = FLIP_BEATS, pages = WEEK.length) =>
  i >= pages - 1 ? 0 : clamp01((t - (b.flip0 + i * b.every)) / b.dur);

export type DayCalendarProps = { t: number; beats?: FlipBeats; pages?: DayPage[]; pos?: V3; scale?: number };
export const CAL_SIZE = { w: 0.46, h: 0.575 };
export const DayCalendar: React.FC<DayCalendarProps> = ({ t, beats = FLIP_BEATS, pages = WEEK, pos = CAL_WALL.cal, scale = 1 }) => {
  const { f } = useStage();
  const { w: W, h: H } = CAL_SIZE;
  const m = useMemo(() => ({
    geo: new THREE.PlaneGeometry(W, H).translate(0, -H / 2, 0),
    back: std("#f6f0e4", 0.9, 0, { side: THREE.BackSide, emissive: "#f6f0e4", emissiveIntensity: 0.35 }),
    board: std("#b78a5e", 0.65), clip: std("#c9ccd2", 0.3, 0.85), stack: std("#f3ecdc", 0.9),
    pages: pages.map(() => new THREE.MeshStandardMaterial({ roughness: 0.88 })),
  }), [pages.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const u = pages.map((_, i) => flipAt(i, t, beats, pages.length));
  // static page = the first one not flipping yet; moving pages = 0 < u < 1
  const still = Math.max(0, u.findIndex((v) => v === 0));
  pages.forEach((p, i) => { const mt = m.pages[i]; const tx = pageTex(p, f); if (mt.map !== tx) { mt.map = tx; mt.needsUpdate = true; } });
  return (
    <group position={pos} scale={scale}>
      <mesh material={m.board} position={[0, -H / 2 + 0.02, 0.008]} castShadow receiveShadow><boxGeometry args={[W + 0.07, H + 0.13, 0.016]} /></mesh>
      <mesh material={m.stack} position={[0, -H / 2 - 0.004, 0.022]} receiveShadow><boxGeometry args={[W - 0.004, H - 0.004, 0.012]} /></mesh>
      <group position={[0, 0.0, 0.0285]}>
        <mesh geometry={m.geo} material={m.pages[still]} receiveShadow />
        {u.map((v, i) => (v > 0 && v < 1 ? (
          <group key={i} position-z={0.002 + 0.001 * (pages.length - i)} rotation-x={-Math.PI * 0.96 * easeOut(v * 1.1)}>
            <mesh geometry={m.geo} material={m.pages[i]} castShadow />
            <mesh geometry={m.geo} material={m.back} />
          </group>
        ) : null))}
      </group>
      <mesh material={m.clip} position={[0, 0.012, 0.032]} castShadow><boxGeometry args={[W + 0.03, 0.05, 0.018]} /></mesh>
      <mesh material={m.clip} position={[0, 0.07, 0.012]}><cylinderGeometry args={[0.008, 0.008, 0.02, 10]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the wall set
export const CAL_WALL = {
  cal: [0, 1.95, 0] as V3,                  // top centre of the pad
  shelf: { pos: [0.0, 1.07, 0.14] as V3, w: 0.86 },
  window: { x0: -2.3, x1: -0.9, y0: 0.9, y1: 2.6 },
};
/** the calendar wall: plaster, skirting, a shelf (plant + mug), a window edge with light; own light rig */
export const CalendarWall: React.FC<{ t: number; beats?: FlipBeats; rig?: boolean }> = ({ t, beats, rig = true }) => {
  const wall = usePBR(TX("painted_plaster_wall", "arm", { repeat: [1, 1], color: "#fff2e2", metalness: 0 }));
  const o = useMemo(() => {
    const Wn = CAL_WALL.window, X0 = -4.4, X1 = 4.4, TOP = 4;
    // the wall with a window hole on the left: four boxes with world-scaled UVs
    const piece = (x0: number, x1: number, y0: number, y1: number) => ({ geo: worldBox(x1 - x0, y1 - y0, 0.2, 2.2), pos: [(x0 + x1) / 2, (y0 + y1) / 2, -0.1] as V3 });
    return {
      pieces: [piece(Wn.x1, X1, 0, TOP), piece(X0, Wn.x0, 0, TOP), piece(Wn.x0, Wn.x1, 0, Wn.y0), piece(Wn.x0, Wn.x1, Wn.y1, TOP)],
      trim: std("#fbf5ea", 0.6), shelf: std("#c9a27a", 0.6), mug: std("#bfe3e0", 0.5), sky: new THREE.MeshBasicMaterial({ color: "#fff7ec" }),
      win: Wn,
    };
  }, []);
  const S = CAL_WALL.shelf, Wn = o.win;
  return (
    <group>
      {rig ? <LookRig {...MILL_INTERIOR_RIG} sunWorld={[-0.75, 0.35, 0.56]} target={[0, 1.6, 0]} shadowSize={4} /> : null}
      <HDRI path="hdri/small_empty_room_1_1k.hdr" intensity={0.55} />
      {wall ? o.pieces.map((pc, i) => <mesh key={i} geometry={pc.geo} material={wall} position={pc.pos} receiveShadow />) : null}
      {/* window: frame + bright sky glass */}
      <mesh material={o.sky} position={[(Wn.x0 + Wn.x1) / 2, (Wn.y0 + Wn.y1) / 2, -0.25]}><planeGeometry args={[Wn.x1 - Wn.x0 + 0.4, Wn.y1 - Wn.y0 + 0.4]} /></mesh>
      {[[Wn.x0, 0.07, Wn.y1 - Wn.y0], [Wn.x1, 0.07, Wn.y1 - Wn.y0]].map(([x, w, h], i) => <mesh key={i} material={o.trim} position={[x, (Wn.y0 + Wn.y1) / 2, 0.0]}><boxGeometry args={[w, h, 0.12]} /></mesh>)}
      <mesh material={o.trim} position={[(Wn.x0 + Wn.x1) / 2, Wn.y0, 0.04]}><boxGeometry args={[Wn.x1 - Wn.x0 + 0.16, 0.06, 0.24]} /></mesh>
      <mesh material={o.trim} position={[(Wn.x0 + Wn.x1) / 2, (Wn.y0 + Wn.y1) / 2, -0.02]}><boxGeometry args={[0.05, Wn.y1 - Wn.y0, 0.06]} /></mesh>
      {/* skirting */}
      <mesh material={o.trim} position={[0, 0.06, 0.01]}><boxGeometry args={[8, 0.12, 0.03]} /></mesh>
      {/* shelf + plant + mug */}
      <mesh material={o.shelf} position={S.pos} castShadow receiveShadow><boxGeometry args={[S.w, 0.035, 0.26]} /></mesh>
      <Model path="models/potted_plant_04/potted_plant_04.glb" pos={[S.pos[0] - 0.27, S.pos[1] + 0.018, S.pos[2]]} scale={0.62} />
      <mesh material={o.mug} position={[S.pos[0] + 0.04, S.pos[1] + 0.065, S.pos[2] + 0.03]} castShadow><cylinderGeometry args={[0.042, 0.038, 0.095, 16]} /></mesh>
      {([["#e8b4b8", 0.05], ["#b5d3c5", 0.04], ["#f2d0a4", 0.045]] as [string, number][]).map(([c, h], i) => (
        <mesh key={i} position={[S.pos[0] + 0.28, S.pos[1] + 0.018 + h / 2 + [0, 0.05, 0.09][i], S.pos[2] - 0.01]} rotation-y={(i - 1) * 0.12} castShadow>
          <boxGeometry args={[0.2, h, 0.15]} /><meshStandardMaterial color={c} roughness={0.8} />
        </mesh>
      ))}
      <Model path="models/potted_tree/potted_tree.glb" pos={[0.78, 0, 0.55]} scale={1.25} rotY={0.7} />
      <DayCalendar t={t} beats={beats} />
    </group>
  );
};
