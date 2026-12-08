// READY - Kitchen62 (agent A): import from gen05/locations/kitchen62; props lite / ceiling; local frame in layout.ts.
// Video 05, the 1962 kitchen (agent A) — the Boomer boy's homework table. ONE component in its own local frame (the room
// centred on the origin, floor y = 0, open / camera side toward +z; see layout.ts): Kitchen62.
//   lite  = the dollhouse version (agent B): no front wall, no rig, no point lights, no street outside, fewer props.
//   table = what lies on the formica table: the open "M" volume (pages flip), the composition book he copies into,
//           the ditto worksheet (long division), pencils, the eraser + its crumbs, milk and cookies.
// The props are in props.tsx, the drawn surfaces in draw.ts, the marks in layout.ts.
import React from "react";
import type { V3 } from "../../../../engine/camera";
import { LookRig, RigProps } from "../../../../engine/rig";
import { LightShaft } from "../../../gen01/locations/house/kit";
import { Shell62 } from "./shell";
import { S62, K62, TABLE, TOP_Y, RIG62 } from "./layout";
import {
  Table62, Chair62, Fridge62, Counters62, Cafe62, Toaster62, Canisters62, Range62, WallPhone62, Radiator62, Sunburst62, Calendar62,
  EncyclopediaShelf, OpenBook, CompositionBook, Worksheet62, Pencil, Eraser62, Crumbs, MilkCookies, CeilingDome, CT62,
} from "./props";

const { z0: Z0, x0: X0, win: WIN } = S62;
const T = TABLE.pos;

export type TableDress = {
  book?: false | { flip?: number; pos?: V3; rotY?: number };
  notebook?: false | { p?: number; pos?: V3; rotY?: number };
  worksheet?: false | { step?: number; pos?: V3; rotY?: number };
  /** pencils on the table: "fresh" (two long ones) or "stub" (one worn to a stub + a shorter one), false = none */
  pencils?: false | "fresh" | "stub";
  eraser?: boolean;
  crumbs?: number;      // 0..1
  /** where the crumbs lie (default K62.crumbs) and how far they spread */
  crumbsAt?: V3; crumbSpread?: number;
  milk?: boolean;
};
const DEFAULT_TABLE: TableDress = { book: {}, notebook: { p: 0.6 }, worksheet: false, pencils: "fresh", eraser: true, crumbs: 0, milk: true };

/** what lies on the table. Papers and books are turned TO HIM (he sits on the -z side facing +z: their top edge points
 *  +z, away from him), so from a camera facing him the text reads upside-down - that is correct (owner, draft 1). */
export const TableTop62: React.FC<{ dress?: TableDress; lite?: boolean }> = ({ dress = DEFAULT_TABLE, lite = false }) => {
  const d = { ...DEFAULT_TABLE, ...dress };
  return (
    <group>
      {d.book ? <OpenBook pos={d.book.pos ?? K62.book} rotY={d.book.rotY ?? Math.PI + 0.12} flip={d.book.flip ?? 0} /> : null}
      {d.notebook ? <CompositionBook pos={d.notebook.pos ?? K62.notebook} rotY={d.notebook.rotY ?? Math.PI - 0.06} p={d.notebook.p ?? 0.6} /> : null}
      {d.worksheet ? <Worksheet62 pos={d.worksheet.pos ?? K62.worksheet} rotY={d.worksheet.rotY ?? Math.PI + 0.3} step={d.worksheet.step ?? 0} /> : null}
      {d.pencils === "fresh" ? (<>
        <Pencil pos={[T[0] + 0.32, TOP_Y, T[2] - 0.02]} rotY={2.6} len={0.17} />
        {!lite ? <Pencil pos={[T[0] + 0.36, TOP_Y, T[2] + 0.06]} rotY={2.9} len={0.15} /> : null}
      </>) : null}
      {d.pencils === "stub" ? (<>
        <Pencil pos={[T[0] + 0.3, TOP_Y, T[2] - 0.05]} rotY={2.4} len={0.045} />
        {!lite ? <Pencil pos={[T[0] + 0.38, TOP_Y, T[2] + 0.07]} rotY={3.0} len={0.09} /> : null}
      </>) : null}
      {d.eraser ? <Eraser62 pos={[T[0] + 0.25, TOP_Y, T[2] + 0.07]} rotY={0.5} worn={d.crumbs ? 0.2 + d.crumbs * 0.6 : 0.2} /> : null}
      {!lite && d.crumbs ? <Crumbs amount={d.crumbs} pos={d.crumbsAt} spread={d.crumbSpread} /> : null}
      {!lite && d.milk ? <MilkCookies pos={[T[0] + 0.43, TOP_Y, T[2] + 0.2]} /> : null}
    </group>
  );
};

export type Kitchen62Props = {
  lite?: boolean;          // dollhouse version
  /** the ceiling slab (default on; the dollhouse may drop it to look in from above) */
  ceiling?: boolean;
  rig?: boolean;           // the room's own LookRig (default: on unless lite)
  rigOverrides?: RigProps;
  light?: number;          // ceiling fixture strength
  doorOpen?: number;
  hallLight?: number;
  table?: TableDress;
  /** the toaster's slices 0..1 (they pop on "toast") */
  toast?: number;
  /** the dining chair at the near end of the table (lived-in foreground in close shots) */
  nearChair?: boolean;
  /** the M volume back on the shelf (no gap) */
  shelfFull?: boolean;
  shafts?: number;
};

export const Kitchen62: React.FC<Kitchen62Props> = ({ lite = false, ceiling = true, rig, rigOverrides, light = 1, doorOpen = 1.45, hallLight = 1, table, toast = 0, nearChair = true, shelfFull = false, shafts = 0.05 }) => {
  const sunDir: V3 = [-0.15, -0.42, 1];
  return (
    <group>
      {(rig ?? !lite) ? <LookRig {...RIG62} {...rigOverrides} /> : null}
      <Shell62 lite={lite} front={!lite} ceiling={ceiling} doorOpen={doorOpen} hallLight={hallLight} />
      <Cafe62 />
      <Counters62 />
      <Fridge62 />
      <EncyclopediaShelf full={shelfFull} lite={lite} />
      <Sunburst62 />
      <Table62 />
      <Chair62 pos={K62.chair} cushion={K62.cushion} />
      <Chair62 pos={[T[0] - TABLE.w / 2 - 0.2, 0, T[2] + 0.02]} rotY={Math.PI / 2} />
      <Chair62 pos={[T[0] + TABLE.w / 2 + 0.2, 0, T[2] - 0.04]} rotY={-Math.PI / 2} />
      {nearChair && !lite ? <Chair62 pos={[T[0] + 0.42, 0, T[2] + TABLE.d / 2 + 0.3]} rotY={Math.PI + 0.45} /> : null}
      <TableTop62 dress={table} lite={lite} />
      <Toaster62 pop={toast} />
      <Range62 />
      {!lite ? (<>
        <Canisters62 />
        <Radiator62 />
        <WallPhone62 pos={[X0 + 0.005, 1.42, -1.62]} rotY={Math.PI / 2} />
        <Calendar62 pos={[X0 + 0.006, 1.6, -0.36]} rotY={Math.PI / 2} />
        {/* two apples on the counter */}
        <mesh position={[0.62, CT62 + 0.04, Z0 + 0.42]} castShadow><sphereGeometry args={[0.035, 14, 10]} /><meshStandardMaterial color="#c0392b" roughness={0.4} /></mesh>
        <mesh position={[0.56, CT62 + 0.035, Z0 + 0.46]} castShadow><sphereGeometry args={[0.032, 14, 10]} /><meshStandardMaterial color="#d6a63a" roughness={0.45} /></mesh>
      </>) : null}
      <CeilingDome on={light} />
      {!lite ? (<>
        <pointLight position={[T[0], S62.h - 0.3, T[2] + 0.15]} color="#ffe6c2" intensity={3.2 * light} distance={0} decay={1.6} />
        <pointLight position={[(WIN.x0 + WIN.x1) / 2, 1.45, Z0 + 0.35]} color="#ffcf96" intensity={1.1} distance={3.6} decay={2} />
        <pointLight position={[0.3, 1.5, 1.6]} color="#fff0dc" intensity={0.7} distance={0} decay={2} />
        {shafts > 0 ? <LightShaft corners={[[WIN.x0 + 0.05, WIN.y0 + 0.05, Z0 + 0.02], [WIN.x1 - 0.05, WIN.y0 + 0.05, Z0 + 0.02], [WIN.x1 - 0.05, WIN.y1 - 0.05, Z0 + 0.02], [WIN.x0 + 0.05, WIN.y1 - 0.05, Z0 + 0.02]]} dir={sunDir} len={2.6} color="#ffdca8" strength={shafts} /> : null}
      </>) : null}
    </group>
  );
};
