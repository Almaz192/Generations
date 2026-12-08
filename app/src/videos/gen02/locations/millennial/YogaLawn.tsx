// Video 02, Millennial world: NATIONAL YOGA on the White House lawn. Thousands of pastel yoga mats in a grid over the
// whole lawn (around the fountain, the drive, the planters and the side trees), an extra in yoga clothes on every mat,
// everyone switching pose on the same beat (tree -> warrior -> downward dog), and the president's teak deck in front
// (z = 157, facing the usual camera and the fence) where he holds tree pose with an iced coffee.
// World = the gen02 White House layout (wh/layout.ts): facade z = 0, lawn z 16..168, fountain z = 80, fence z = 172.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { Crowd, CrowdPerson, ExtraId, ExtraPose, ExtraExpr, hash01, EXTRA_IDS } from "../../../../engine/crowd";
import { WhiteHouse, WHL } from "../WhiteHouse";
import { plantSpots, Planters } from "../wh/dress";
import { defaultTreeSpots } from "../wh/grounds";
import { BR, paintTex, instanced, mtx, NOINK_L, PASTEL, TX, worldBox } from "./common";
import { usePBR } from "../../../../engine/assets";
import type { V3 } from "./common";

// ---------------------------------------------------------------- layout
export const YOGA = {
  /** the president's soles (on his mat on the deck) */
  pres: [0, 0.152, 157] as V3,
  deck: { center: [0, 0, 157.1] as V3, w: 4.2, d: 2.8, h: 0.14 },
  /** mat grid: rows z0..z1 (step dz), x within +-x1 (step dx); mats lie along x (warrior / dog stretch along screen x) */
  grid: { z0: 23.5, z1: 151.8, dz: 1.9, x1: 56, dx: 2.3 },
  mat: { l: 1.75, w: 0.62, y: 0.018 },
};
/** the pose sequence everyone follows; a beat moves everyone to the next one */
export const YOGA_POSES: ExtraPose[] = ["yogaTree", "yogaWarrior", "yogaDog"];

/** x of the drive's centre line at z (right half; the drive is symmetric) */
const DRIVE: [number, number][] = [[16.4, 0], [18.6, 12], [30, 22], [70, 32], [130, 41], [190, 44]];
const driveX = (z: number) => {
  for (let i = 1; i < DRIVE.length; i++) if (z <= DRIVE[i][0]) { const [z0, x0] = DRIVE[i - 1], [z1, x1] = DRIVE[i]; return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0); }
  return DRIVE[DRIVE.length - 1][1];
};

export type YogaSpot = { pos: V3; row: number; col: number; color: number; lag: number; id: ExtraId; variant: number; expr: ExtraExpr; scale: number };
let SPOTS: YogaSpot[] | null = null;
/** every mat on the lawn (deterministic, computed once) */
export function yogaSpots(): YogaSpot[] {
  if (SPOTS) return SPOTS;
  const G = YOGA.grid, out: YogaSpot[] = [];
  const blocks: [number, number, number][] = [];   // x, z, radius kept clear
  for (const p of plantSpots()) if (p.pos[1] === 0 && p.pos[2] > 22) blocks.push([p.pos[0], p.pos[2], 1.2 + 0.6 * p.s]);
  for (const t of defaultTreeSpots()) if (t.pos[2] > 10 && t.pos[2] < 175) blocks.push([t.pos[0], t.pos[2], 2.2]);
  const rows = Math.round((G.z1 - G.z0) / G.dz), cols = Math.round((2 * G.x1) / G.dx);
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const i = r * 1000 + c;
    const x = -G.x1 + c * G.dx + (hash01(i, 3) - 0.5) * 0.16, z = G.z1 - r * G.dz + (hash01(i, 4) - 0.5) * 0.12;
    if (Math.abs(Math.abs(x) - driveX(z)) < 4.6) continue;                       // the drive (6.4 m) + margin
    if (z < 24 && Math.abs(x) < 24) continue;                                   // apron in front of the steps
    if (Math.hypot(x - WHL.fountain[0], z - WHL.fountain[2]) < 10.6) continue; // fountain + its planter ring
    if (blocks.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br)) continue;
    const h = hash01(i, 7);
    out.push({
      pos: [x, YOGA.mat.y, z], row: r, col: c, color: Math.floor(hash01(i, 9) * PASTEL.length),
      lag: h < 0.05 ? 2 + Math.floor(hash01(i, 11) * 4) : 0,                    // ~5% are a beat late
      id: EXTRA_IDS[Math.floor(hash01(i, 12) * EXTRA_IDS.length)], variant: Math.floor(hash01(i, 13) * 97),
      expr: hash01(i, 14) < 0.6 ? "happy" : "neutral", scale: 0.95 + 0.1 * hash01(i, 15),
    });
  }
  SPOTS = out;
  return out;
}

// ---------------------------------------------------------------- mats
/** a rubber mat seen from above: pale fill (tinted per instance), a darker rolled edge, a faint centre line */
const matTex = () => paintTex("mill-yogamat", 256, 96, (g) => {
  g.fillStyle = "#e9e3da"; g.fillRect(0, 0, 256, 96);
  BR.fill(g, BR.wobble([[7, 7], [249, 7], [249, 89], [7, 89]], 1.2, 3, true), "#fbf8f3");
  BR.stroke(g, [[20, 48], [236, 48]], { w: 1.6, color: "#e6dfd5", seed: 5, taper: [0.2, 0.2] });
  for (let i = 0; i < 40; i++) BR.dab(g, 10 + (i * 61) % 236, 10 + (i * 37) % 76, 1.5, 1.5, "#efe9e0", i);
});

export const YogaMats: React.FC<{ spots?: YogaSpot[] }> = ({ spots }) => {
  const mesh = useMemo(() => {
    const S = spots ?? yogaSpots(), M = YOGA.mat;
    const geo = new THREE.PlaneGeometry(M.l, M.w).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ map: matTex(), roughness: 0.85 });
    const cols = PASTEL.map((c) => new THREE.Color(c));
    const m = instanced(geo, mat, S.map((s, i) => mtx([s.pos[0], M.y - 0.006, s.pos[2]], (hash01(i, 21) - 0.5) * 0.05)), S.map((s) => cols[s.color]), { cast: false, receive: true });
    m.layers.mask = NOINK_L.mask;   // no world ink on thousands of thin mats
    return m;
  }, [spots]);
  return <primitive object={mesh} dispose={null} />;
};

// ---------------------------------------------------------------- the crowd
/** pose index at local frame t for beats `swaps` (local frames) with a per-person lag */
export const yogaPoseAt = (t: number, swaps: number[], lag = 0) => swaps.filter((s) => t >= s + lag).length;

export type YogaCrowdProps = {
  t: number;                 // local frame of the shot
  swaps?: number[];          // local frames where everyone moves to the next pose of `poses`
  poses?: ExtraPose[];
  spots?: YogaSpot[];
  gain?: number;
};
export const YogaCrowd: React.FC<YogaCrowdProps> = ({ t, swaps = [], poses = YOGA_POSES, spots, gain }) => {
  const S = spots ?? yogaSpots();
  const people: CrowdPerson[] = S.map((s) => ({
    id: s.id, outfit: "yoga", pose: poses[Math.min(poses.length - 1, yogaPoseAt(t, swaps, s.lag))], expr: s.expr,
    pos: s.pos, seed: s.variant, scale: s.scale, shadow: 0.7,
  }));
  return <Crowd people={people} gain={gain} maxNear={20} />;
};

// ---------------------------------------------------------------- the president's deck
export const PresidentDeck: React.FC<{ matColor?: string }> = ({ matColor = "#c7b8e0" }) => {
  const D = YOGA.deck;
  const wood = usePBR(TX("wood_floor", "arm", { repeat: [1, 1], color: "#f2dcc0", metalness: 0 }));
  const o = useMemo(() => ({
    box: worldBox(D.w, D.h, D.d, 1.6),
    mat: new THREE.MeshStandardMaterial({ map: matTex(), color: matColor, roughness: 0.85 }),
    pots: [
      { pos: [D.center[0] - 1.55, D.h, D.center[2] - D.d / 2 + 0.3] as V3, s: 0.62, kind: 1 as const, pot: 1 },
      { pos: [D.center[0] + 1.6, D.h, D.center[2] - D.d / 2 + 0.3] as V3, s: 0.55, kind: 0 as const, pot: 3 },
    ],
  }), [matColor]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      {wood ? <mesh geometry={o.box} material={wood} position={[D.center[0], D.h / 2, D.center[2]]} castShadow receiveShadow /> : null}
      <mesh material={o.mat} position={[YOGA.pres[0], D.h + 0.006, YOGA.pres[2]]} rotation-x={-Math.PI / 2} receiveShadow layers={NOINK_L}><planeGeometry args={[1.85, 0.68]} /></mesh>
      <Planters spots={o.pots} boxes={false} hanging={false} trees={false} />
    </group>
  );
};

// ---------------------------------------------------------------- the whole set
export type YogaLawnProps = { t: number; swaps?: number[]; poses?: ExtraPose[]; crowd?: boolean; gain?: number };
/** White House (millennial dressing + its own light rig) + mats + the yoga crowd + the president's deck.
 *  The president card is NOT included: put <Card gen="millennial" pos={YOGA.pres} pose="yogaCoffee" .../> in the shot. */
export const YogaLawn: React.FC<YogaLawnProps> = ({ t, swaps, poses, crowd = true, gain }) => {
  const st = useStage();
  return (
    <>
      <WhiteHouse world="millennial" t={st.f} />
      <YogaMats />
      {crowd ? <YogaCrowd t={t} swaps={swaps} poses={poses} gain={gain} /> : null}
      <PresidentDeck />
    </>
  );
};
