// Video 08 / 1986: the classroom. Video 04's room box in its 1985 dress, its own 20 desks hidden and replaced by our
// tighter four rows (layout.ts SEATS86). Nothing of video 04 is edited: everything is imported.
import React from "react";
import { Classroom, DeskClutter } from "../../../gen04/locations/school/classroom";
import { Desks } from "../../../gen04/locations/school/desks";
import { Backpack, TrashCan } from "../../../gen04/locations/school/parts";
import { SEATS86, ERA86 } from "./layout";

const ALL20 = Array.from({ length: 20 }, (_, i) => i);
/** `clutterSkip` = seats whose desk top stays clean (the note row's desks: the shot puts its own props there); `hide` = seats without desk + chair */
export const Room86: React.FC<{ lf: number; clutterSkip?: number[]; shafts?: number; hide?: number[] }> = ({ lf, clutterSkip = [], shafts = 0.07, hide = [] }) => (
  <group>
    <Classroom era={ERA86} lf={lf} hideDesks={ALL20} hideChairs={ALL20} clutter={false} shafts={shafts} />
    <Desks era={ERA86} seats={SEATS86} hide={hide} hideChairs={hide} />
    <DeskClutter era={ERA86} seats={SEATS86} skip={[...clutterSkip, ...hide]} />
    {/* the aisle between the board and the front row: lived-in, not an empty floor */}
    <Backpack pos={[1.9, 0, -1.25]} rot={[0, 0.5, 0.04]} color="#3a5a9a" seed={3} />
    <Backpack pos={[-1.5, 0, -1.4]} rot={[0, -0.7, -0.05]} color="#c84a3a" scale={0.9} seed={5} />
    <TrashCan pos={[3.5, 0, -1.9]} />
  </group>
);
