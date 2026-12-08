// Gen04School (test, not the edit): the school interiors of video 04 with placeholder cards (existing kids / extras,
// the main-cast Alpha), one shot per served shot, L frames each, era grades (gen04/eras.ts), look "interior".
// Stills (tag rooms4): frame at + 15 of each shot. The teacher's desk is a STAND-IN box at its mark (the real desk with
// THE drawer is its own component); the drawer agent's props / phones / spinners are not here.
//   0 s01 · 1 s02 · 2 s05 (1968) · 3 s07 (1985) · 4 s09 (1999) · 5 s10 · 6 s11 (bathroom) · 7 s12 (hall 2007) ·
//   8 s13 · 9 s14 (2017) · 10 s15 · 11 s16 · 12 s16b · 13 s16c (2026) · 14 s17 · 15 s18 (cafeteria) · 16 e07 class wide
// inputProps { noExtras: true } skips the extras (while characters/styles/extras.js is being edited elsewhere).
import React, { useMemo } from "react";
import * as THREE from "three";
import { getInputProps } from "remotion";
import { Shots, Shot } from "../../../engine/Stage";
import { Card } from "../../../engine/cast";
import { Crowd, CrowdPerson } from "../../../engine/crowd";
import { useStage } from "../../../engine/context";
import { ERA_GRADE } from "../eras";
import { Classroom, TeacherDeskStandIn } from "../locations/school/classroom";
import { Bathroom99 } from "../locations/school/bathroom";
import { Hallway07 } from "../locations/school/hallway";
import { Cafeteria26 } from "../locations/school/cafeteria";
import { SCHOOL_CAMS, CamSuggestion, S16B_SCREEN, CAFE_S18_HIDE } from "../locations/school/cams";
import { laptop26 } from "../locations/school/draw";
import { NoInk } from "../../gen01/locations/house/kit";
import { CLASS, BATH, HALL, CAFE, heroSeat, glideAt, cafeSeats, CAFE_HERO, ClassEra } from "../locations/school/layout";
import { classKids, cafeKids, bathBoys, hallTeens, TEACHER } from "../locations/school/people";

const L = 30;
const NOX = !!(getInputProps() as { noExtras?: boolean }).noExtras;
const at = (i: number) => i * L;
const sh = (id: string, i: number, c: CamSuggestion, grade: Shot["grade"], scene: Shot["scene"]): Shot => ({ id, from: at(i), to: at(i + 1), cam: c.cam, dof: c.dof, look: "interior", grade, scene, bloom: 0.6 });
const Extras: React.FC<{ people: CrowdPerson[]; maxNear?: number }> = ({ people, maxNear = 8 }) => (NOX ? null : <Crowd people={people} maxNear={maxNear} shadow={0.6} />);
const KID_L = { gain: 1, tint: "#fff4e6" };

/** the class of an era: room + stand-in desk + seated kids + (optional) the teacher at a mark + a hero card */
const ClassSet: React.FC<{ era: ClassEra; teacherAt?: [number, number, number]; teacherPose?: CrowdPerson["pose"]; teacherExpr?: CrowdPerson["expr"]; hero?: React.ReactNode; heroKid?: Partial<CrowdPerson>; extra?: CrowdPerson[]; skip?: number[]; kidPose?: CrowdPerson["pose"] }> = ({ era, teacherAt, teacherPose = "stand", teacherExpr = "neutral", hero, heroKid, extra = [], skip = [], kidPose }) => {
  const { lf } = useStage();
  const hs = heroSeat(era), T = TEACHER[era], tl = CLASS.light.teacher;
  const people: CrowdPerson[] = [
    ...classKids(era, { skip, pose: kidPose }),
    ...(heroKid ? [{ id: "kidBoomer", outfit: classKids(era)[0].outfit, pose: "sitSeat", expr: "neutral", pos: hs.card, seed: 1, ...KID_L, ...heroKid } as CrowdPerson] : []),
    ...(teacherAt ? [{ ...T, pose: teacherPose, expr: teacherExpr, pos: teacherAt, seed: 77, gain: tl.gain, tint: tl.tint } as CrowdPerson] : []),
    ...extra,
  ];
  return (<>
    <Classroom era={era} lf={lf} />
    <TeacherDeskStandIn />
    <Extras people={people} />
    {hero}
  </>);
};

// the main-cast Alpha at his desk: no seated pose for him yet, so a standing card sunk behind the desk (placeholder)
const H26 = heroSeat("e26");
const alphaAtDesk = (expr: string) => <Card gen="alpha" pos={[H26.card[0], -0.05, H26.card[2]]} shadow={0} expr={expr} {...KID_L} />;
/** s16b placeholder (the props agent owns the real one): a school laptop on Alpha's desk turned to the lens, its screen
 *  centre at S16B_SCREEN */
const LaptopToLens: React.FC = () => {
  const m = useMemo(() => ({ base: new THREE.MeshStandardMaterial({ color: "#c8ccd2", roughness: 0.35, metalness: 0.6 }), scr: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: laptop26(1), emissiveIntensity: 0.9 }) }), []);
  return (
    <group position={[S16B_SCREEN[0], H26.top[1], S16B_SCREEN[2] - 0.131]} rotation-y={Math.PI}>
      <mesh material={m.base} position-y={0.008} castShadow><boxGeometry args={[0.3, 0.016, 0.21]} /></mesh>
      <group position={[0, 0.016, -0.105]} rotation-x={-0.32}>
        <mesh material={m.base} position-y={0.1} castShadow><boxGeometry args={[0.3, 0.2, 0.01]} /></mesh>
        <NoInk><mesh material={m.scr} position={[0, 0.1, 0.0055]}><planeGeometry args={[0.28, 0.18]} /></mesh></NoInk>
      </group>
    </group>
  );
};

const SHOTS: Shot[] = [
  sh("s01", 0, SCHOOL_CAMS.s01(at(0), L), ERA_GRADE.e26, () => <ClassSet era="e26" hero={alphaAtDesk("neutral")} />),
  sh("s02", 1, SCHOOL_CAMS.s02(at(1), L), ERA_GRADE.e26, () => <ClassSet era="e26" hero={alphaAtDesk("shock")} />),
  sh("s05", 2, SCHOOL_CAMS.s05(at(2), L), ERA_GRADE.e68, () => <ClassSet era="e68" heroKid={{ id: "kidBoomerMop", expr: "uhoh" }} teacherAt={CLASS.teacherBehindHero("e68")} teacherPose="rulerCheck" teacherExpr="stern" />),
  sh("s07", 3, SCHOOL_CAMS.s07wide(at(3)), ERA_GRADE.e85, () => <ClassSet era="e85" heroKid={{ id: "kidX", expr: "shock" }} teacherAt={CLASS.teacherAtHero("e85")} teacherPose="sweepIn" teacherExpr="stern" />),
  sh("s09", 4, SCHOOL_CAMS.s09(at(4)), ERA_GRADE.e99, () => <ClassSet era="e99" heroKid={{ id: "kidMill", pose: "binderOpen", expr: "shock" }} teacherAt={CLASS.teacherAtHero("e99")} teacherPose="snatch" teacherExpr="stern" />),
  sh("s10", 5, SCHOOL_CAMS.s10(at(5), L), ERA_GRADE.e99, () => <><Bathroom99 /><Extras people={bathBoys()} /></>),
  sh("s11", 6, SCHOOL_CAMS.s11(at(6), L), ERA_GRADE.e99, () => <><Bathroom99 /><Extras people={[...bathBoys({ expr: "plead", pose: (i) => (i % 2 ? "offerCard" : "raiseHalf") }), { id: "kidMill", outfit: "kid99", pose: "traderShout", frame: 0, expr: "yell", pos: BATH.trader, seed: 5, ...KID_L }]} /></>),
  sh("s12", 7, SCHOOL_CAMS.s12(at(7), L), ERA_GRADE.e07, ({ f, lf }) => <>
    <Hallway07 f={f} />
    <Extras people={[...hallTeens(), { ...TEACHER.e07, pose: "stand", expr: "shock", pos: HALL.teacher, seed: 7, ...KID_L }, { id: "kidZ", outfit: "kid07", pose: "heelysGlide", frame: Math.floor(lf / 8) % 2, expr: "happy", pos: glideAt(lf / L), seed: 9, ...KID_L }]} />
  </>),
  sh("s13", 8, SCHOOL_CAMS.s13(at(8), L), ERA_GRADE.e17, ({ lf }) => <ClassSet era="e17" kidPose="sitSpinner" heroKid={{ id: "kidZ", pose: "sitSpinner", frame: Math.floor(lf / 4) % 2, expr: "happy" }} teacherAt={CLASS.teacherBoard} />),
  sh("s14", 9, SCHOOL_CAMS.s14(at(9)), ERA_GRADE.e17, () => <ClassSet era="e17" kidPose="sitSpinner" heroKid={{ id: "kidZ", pose: "sitSpinner", expr: "happy" }} teacherAt={CLASS.teacherBoard} teacherExpr="shock" />),
  sh("s15", 10, SCHOOL_CAMS.s15(at(10)), ERA_GRADE.e26, () => <ClassSet era="e26" skip={[0, 5, 10, 15, 6]} teacherAt={CLASS.teacherCaddy}
    extra={CLASS.line.slice(1).map((p, i) => ({ id: (["girlBraids", "boyRed", "girlCurly", "boyBuzz", "girlShort"] as const)[i], outfit: "kid26", pose: i % 2 ? "phoneUp" : "stand", expr: (["sad", "uhoh", "plead", "sad", "uhoh"] as const)[i], pos: p, seed: 90 + i, variant: 1 + (i % 3), ...KID_L }))}
    hero={<Card gen="alpha" pos={CLASS.line[0]} expr="sad" {...KID_L} />} />),
  sh("s16", 11, SCHOOL_CAMS.s16(at(11)), ERA_GRADE.e26, () => <ClassSet era="e26" hero={alphaAtDesk("sad")} />),
  sh("s16b", 12, SCHOOL_CAMS.s16b(at(12)), ERA_GRADE.e26, () => <ClassSet era="e26" hero={<>{alphaAtDesk("shock")}<LaptopToLens /></>} />),
  sh("s16c", 13, SCHOOL_CAMS.s16c(at(13)), ERA_GRADE.e26, () => <ClassSet era="e26" teacherAt={CLASS.teacherAtHero("e26")} teacherPose="snatch" teacherExpr="stern" hero={alphaAtDesk("smug")} />),
  sh("s17", 14, SCHOOL_CAMS.s17(at(14), L), ERA_GRADE.e26, () => <CafeSet expr="blank" />),
  sh("s18", 15, SCHOOL_CAMS.s18(at(15)), ERA_GRADE.e26, () => <CafeSet expr="shock" hide={CAFE_S18_HIDE} />),
  sh("e07", 16, { cam: [{ f: at(16), pos: [3.2, 1.65, -3.6], look: [-0.6, 0.9, 1.2], fov: 44, push: 0.15 }], dof: { blur: 3 } }, ERA_GRADE.e07, () => <ClassSet era="e07" heroKid={{ id: "kidZ", expr: "happy" }} />),
];

/** the cafeteria: the hero table full (Alpha = the main-cast card on seat 1), kids at two more tables */
const CafeSet: React.FC<{ expr: string; hide?: number[] }> = ({ expr, hide = [] }) => {
  const { f } = useStage();
  const a = cafeSeats()[CAFE_HERO.alpha].card;
  return (<>
    <Cafeteria26 f={f} />
    <Extras maxNear={10} people={[...cafeKids(CAFE.hero.x, CAFE.hero.z, { skip: [CAFE_HERO.alpha, ...hide] }), ...cafeKids(-4.1, 0.6, { skip: [0, 3, 5] }), ...cafeKids(0, -2.5, { skip: [1, 6] }), ...cafeKids(4.1, 3.7, { skip: [0, 1, 2, 4, 7] })]} />
    <Card gen="alpha" pos={[a[0], -0.05, a[2]]} shadow={0} expr={expr} {...KID_L} />
  </>);
};

export const SCHOOL_TEST_FRAMES = SHOTS[SHOTS.length - 1].to;
export const SchoolTest: React.FC = () => <Shots shots={SHOTS} />;
