// Gen04Outside (test, not the edit): video 04's exterior sets + the 1968 barbershop with placeholder people (existing
// extras: kidBoomer / kidX / generic kids, era adults), era grades e68 / e85, one shot per framing, 40 frames each.
//   0 entrance 1968 (s3Push: principal in the doorway, the boy on the steps, kids arriving)   40 entrance wide (s3Wide)
//   80 barbershop from the counter (s4Counter; snips at 84 92 100 108 -> tufts falling)        120 barbershop mirror side
//   160 schoolyard ring (s6Circle)   200 schoolyard bigger crowd (s8Pull)   240 barbershop floor insert (tufts landing)
// Stills (tag out4): 20 · 60 · 112 · 150 · 180 · 236 · 275. inputProps { noExtras: true } = sets only.
import React from "react";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { Crowd as CrowdRaw, CrowdPerson } from "../../../engine/crowd";
import { ERA_GRADE } from "../eras";
import { Entrance68, Barbershop68, Schoolyard85, HairTufts, OUT_CAMS, S4_MIRROR_POS, seatToward, ENTRANCE, BARBER, YARD, entranceKids, barberPeople, yardRing1, yardCrowd, yardBack, CamSuggestion } from "../locations/outside";

const L = 40;
// inputProps { noExtras: true } skips the extras (while characters/styles/extras.js is being edited elsewhere)
const NOX = !!(getInputProps() as { noExtras?: boolean }).noExtras;
const Crowd: typeof CrowdRaw = (p) => (NOX ? null : <CrowdRaw {...p} />);
const at = (i: number) => i * L;
const sh = (id: string, i: number, c: CamSuggestion, look: Shot["look"], grade: Shot["grade"], scene: Shot["scene"]): Shot => ({ id, from: at(i), to: at(i + 1), cam: c.cam, dof: c.dof, look, grade, scene, bloom: 0.6 });

const principal = (f: number): CrowdPerson => ({ id: "manGrey", outfit: "suit", pose: "raiseHand", frame: f > 14 ? 1 : 0, expr: "yell", pos: ENTRANCE.principal, ...ENTRANCE.light });
const boy = (f: number): CrowdPerson => ({ id: "kidBoomer", outfit: "kid62", pose: "stand", expr: f > 14 ? "uhoh" : "shock", pos: ENTRANCE.boy, ...ENTRANCE.light });
const girl: CrowdPerson = { id: "kidX", outfit: "kid84", pose: "raiseHand", expr: "grin", pos: YARD.girl, ...YARD.light };
const SNIPS = [84, 92, 100, 108, 244, 250];

const SHOTS: Shot[] = [
  sh("s3-push", 0, OUT_CAMS.s3Push(at(0), L), "golden", ERA_GRADE.e68, ({ f }) => (<>
    <Entrance68 />
    <Crowd people={[principal(f), boy(f), ...entranceKids(f)]} maxNear={8} shadow={0.7} />
  </>)),
  sh("s3-wide", 1, OUT_CAMS.s3Wide(at(1)), "golden", ERA_GRADE.e68, ({ f }) => (<>
    <Entrance68 rigOverrides={{ shadowSize: 30 }} />
    <Crowd people={[principal(f), boy(f), ...entranceKids(f)]} maxNear={8} shadow={0.7} />
  </>)),
  sh("s4-counter", 2, OUT_CAMS.s4Counter(at(2)), "interior", ERA_GRADE.e68, () => (<>
    <Barbershop68 />
    <Crowd people={barberPeople()} maxNear={4} shadow={0.6} />
    <HairTufts snips={SNIPS} origin={BARBER.tuftOrigin} per={3} catch={BARBER.lap} />
  </>)),
  sh("s4-mirror", 3, OUT_CAMS.s4Mirror(at(3)), "interior", ERA_GRADE.e68, () => (<>
    <Barbershop68 />
    <Crowd people={barberPeople({ seat: seatToward(S4_MIRROR_POS) })} maxNear={4} shadow={0.6} />
    <HairTufts snips={[124, 130, 136, 142]} origin={BARBER.tuftOrigin} per={3} catch={BARBER.lap} />
  </>)),
  sh("s6-ring", 4, OUT_CAMS.s6Circle(at(4), L), "day", ERA_GRADE.e85, ({ f }) => (<>
    <Schoolyard85 />
    <Crowd people={[girl, ...yardRing1([0, 2.0, YARD.girl[2] + 5.4], f - at(4)), ...yardBack(f)]} maxNear={14} shadow={0.75} />
  </>)),
  sh("s8-crowd", 5, OUT_CAMS.s8Pull(at(5), L), "day", ERA_GRADE.e85, ({ f }) => (<>
    <Schoolyard85 />
    <Crowd people={[{ ...girl, expr: "wink" }, ...yardCrowd([1.0, 2.4, YARD.girl[2] + 6], f - at(5), 30), ...yardBack(f)]} maxNear={20} shadow={0.75} />
  </>)),
  sh("s4-floor", 6, OUT_CAMS.s4Floor(at(6)), "interior", ERA_GRADE.e68, () => (<>
    <Barbershop68 />
    <Crowd people={barberPeople()} maxNear={4} shadow={0.6} />
    <HairTufts snips={SNIPS} origin={BARBER.tuftOrigin} per={3} catch={BARBER.lap} />
  </>)),
];
export const GEN04_OUTSIDE_FRAMES = SHOTS[SHOTS.length - 1].to;
export const OutsideTest: React.FC = () => <Shots shots={SHOTS} />;
