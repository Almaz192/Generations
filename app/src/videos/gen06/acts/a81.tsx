// Video 06 act file — agent B. 1981 Christmas, the living room by the tree. Era change e62 -> e81 on s5.
//   s5  [B.s5, B.s5b)  "In 1981, Gen X wanted a Rubik's Cube, a colorful puzzle": the Gen X girl on the rug twists the cube,
//                      getting angrier; a slow push from the room (tree, gifts, TV) onto her hands + face.
//   s5b [B.s5b, B.s6)  "every kid had, and nobody could solve.": the cube goes round: her brother squints at it, Dad
//                      twists it and gives up with a shrug; the camera glides along the sofa.
//   s6  [B.s6, B.s7)   "So they peeled off the stickers.": close on her: she peels stickers (a pile grows on the rug) and
//                      sticks them back, then holds up the "solved" cube, smug.
// Poses of cast6 (CAST.md) switch on by themselves when they exist; until then the stand-ins below are used.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, glide } from "../../../engine/camera";
import type { CrowdPerson } from "../../../engine/crowd";
import { cycleFrame } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { People, lerp3, ramp } from "./common";
import { pose, expr, eid, outf } from "../locations/b/castB";
import { Room81, M81, StickerPile } from "../locations/b/room81";

const LIGHT = { girl: M81.light, bro: M81.light, dad: M81.light };
const GIRL = { id: eid("kidX"), outfit: outf("kid81") };
const BRO = { id: eid("boyCurly"), outfit: outf("kid81") };
const DAD = { id: eid("dad81"), outfit: outf("dad1981") };
const girlAt = (ps: string, frame: number, ex: string, o: Partial<CrowdPerson> = {}): CrowdPerson =>
  ({ ...GIRL, variant: 0, pose: pose(ps), frame, expr: expr(ex), pos: M81.girl, seed: 1, shadow: 0.7, ...LIGHT.girl, ...o });
/** a sofa sitter (the seat anchor of cubeTry / giveUp is 95 design units above the soles: 0.437 m) */


// ================================================================ s5: the girl on the rug twists, angrier and angrier
const S5 = B.s5, S5B = B.s5b, S6 = B.s6, S7 = B.s7;
function people5(f: number): CrowdPerson[] {
  const angry = f >= B.cube - 8;
  return [girlAt("cubeTwist", angry ? 2 : cycleFrame(f, 2, 7), angry ? "angry" : "frustrated")];
}
function cam5() {
  const m0 = S5 + 2, m1 = S5B - 2;
  const P0: V3 = [0.5, 1.1, 2.35], L0: V3 = [1.0, 0.8, -1.0];
  const P1: V3 = [M81.girl[0] + 0.1, 0.62, M81.girl[2] + 1.35], L1: V3 = [M81.girl[0], 0.3, M81.girl[2]];
  const face: V3 = [M81.girl[0], 0.63, M81.girl[2]];
  return { cam: [{ f: S5, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 38 }], dof: { blur: 9, focus: face } };
}

// ================================================================ s5b: brother, then Dad
const BRO_AT = B.kid - 6, PASS = B.nobody - 16, DAD_AT = B.nobody - 6, GIVE = B.solve - 8;
function people5b(f: number): CrowdPerson[] {
  // brother: squints, then holds the cube out to Dad (giveUp 0) and lets go (giveUp 1: hand open, no cube)
  const bro: CrowdPerson = { ...BRO, variant: 0, seed: 3, shadow: 0.7, ...LIGHT.bro, pos: M81.bro,
    ...(f < PASS ? { pose: pose("cubeTry"), frame: cycleFrame(f, 2, 8), expr: expr(f < BRO_AT ? "squint" : "confused") }
      : { pose: pose("giveUp"), frame: f < PASS + 7 ? 0 : 1, expr: expr("worried") }) };
  // Dad: waits with an open hand, takes the cube and twists it, gives up with a shrug (hands it on to screen-right)
  const dad: CrowdPerson = { ...DAD, variant: 0, seed: 4, shadow: 0.7, ...LIGHT.dad, pos: M81.dad,
    ...(f < DAD_AT ? { pose: pose("giveUp"), frame: 1, expr: expr("neutral") }
      : f < GIVE ? { pose: pose("cubeTry"), frame: cycleFrame(f, 2, 6), expr: expr(f < DAD_AT + 10 ? "confused" : "worried") }
        : { pose: pose("giveUp"), frame: f < GIVE + 20 ? 0 : 1, expr: expr("awkward") }) };
  return [bro, dad];
}
function cam5b() {
  const m0 = S5B + 2, m1 = S6 - 2;
  // looking +x across the room at the sofa (screen-right = +z): brother on the left, Dad on the right
  const P0: V3 = [-1.9, 0.85, 0.1], L0: V3 = [1.7, 0.66, 0.35];
  const P1: V3 = [-1.9, 0.85, 0.4], L1: V3 = [1.7, 0.66, 0.65];
  return { cam: [{ f: S5B, pos: dolly(P0, P1, m0, m1), look: dolly(L0, L1, m0, m1), fov: 46 }], dof: { blur: 4, focus: (f: number) => lerp3([M81.bro[0], 0.85, M81.bro[2]], [M81.dad[0], 0.85, M81.dad[2]], glide((f - S5B - 25) / 40)) } };
}

// ================================================================ s6: peel, re-stick, "solved"
const SHOW = B.stickers - 8;
/** peeled stickers on the rug: 0..1 */
const pile = (f: number) => ramp(f, B.peeled - 4, B.stickers + 2) * (f >= SHOW ? 1 : 1);
function people6(f: number): CrowdPerson[] {
  if (f >= SHOW) return [girlAt("cubeShow", 0, "smug")];
  return [girlAt("cubePeel", cycleFrame(f, 2, 12), "sly")];
}
function cam6() {
  const g = M81.girl;
  // low on her and the rug while she peels (the sticker pile at the bottom), then up with her when she stands to show it
  const up = (f: number) => glide((f - (SHOW - 6)) / 24);
  const pos = (f: number): V3 => [g[0] + 0.35 - 0.2 * glide((f - S6) / 55), 0.55 + 0.5 * up(f), g[2] + 2.3 + 0.6 * up(f)];
  const look = (f: number): V3 => [g[0], 0.36 + 0.6 * up(f), g[2]];
  return { cam: [{ f: S6, pos, look, fov: 38 }], dof: { blur: 5, focus: (f: number) => lerp3([g[0], 0.63, g[2]], [g[0], 1.1, g[2]], up(f)) } };
}

export const act81 = (): Shot[] => {
  const c5 = cam5(), c5b = cam5b(), c6 = cam6();
  const g = ERA_GRADE.e81;
  return [
    { id: "s5", from: S5, to: S5B, look: "interior", grade: eraGradeIn("e81", "e62", S5), bloom: 0.6, xfade: ERA_XFADE, cam: c5.cam, dof: c5.dof,
      scene: ({ f }) => (<><Room81 coffee={false} /><People people={people5(f)} shadow={0.6} /></>) },
    { id: "s5b", from: S5B, to: S6, look: "interior", grade: g, bloom: 0.6, cam: c5b.cam, dof: c5b.dof,
      scene: ({ f }) => (<><Room81 coffee={false} /><People people={people5b(f)} shadow={0.6} /></>) },
    { id: "s6", from: S6, to: S7, look: "interior", grade: g, bloom: 0.6, cam: c6.cam, dof: c6.dof,
      scene: ({ f }) => (<><Room81 /><StickerPile amount={pile(f)} /><People people={people6(f)} shadow={0.6} /></>) },
  ];
};
