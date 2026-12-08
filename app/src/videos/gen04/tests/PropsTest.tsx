// Gen04Props (test, not the edit): video 04's props on a plain stand-in floor / wall (the classroom comes from the
// locations agent), era grades on. One shot per insert; stills (tag props4) at the frames listed.
//     0 s1 hook: drawer slides open, stuffed, macro glide (stills 12, 40, 72)
//    80 s2 hand drops the phone, slam, crane up to Alpha (stand-in card) (100, 112, 127, 166)
//   170 e68 state (190) · 210 e85 stickers rain in (222, 255) · 260 e99 binder drops in (290) · 300 e07 sneakers (330)
//   340 e17 spinners rain in (352, 385) · 390 e26 watch from a hand (400, 425) · 440 glasses (rec light) + slam (446, 470, 488)
//   500 s16b laptop: AI writes -> BLOCKED (520, 545) · 560 laptop at 3/4 + Alpha (595)
//   610 glasses + watch close-up (630) · 650 spinners + HELPS YOU FOCUS box (680) · 710 pouch + caddy (735, 765)
//   770 ruler + shears + comb (790) · 810 sticker fan + monster fan + open binder (830) · 850 desk wide e26 / e68 (870, 910)
import React from "react";
import { Shots, Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { HDRI } from "../../../engine/assets";
import { Card } from "../../../engine/cast";
import type { V3 } from "../../../engine/camera";
import { dolly } from "../../../engine/camera";
import { ERA_GRADE, Era4 } from "../eras";
import {
  TeacherDesk, DeskPose, deskMotion, slamKicks, dropPhone, dropItem, contentsFor, drawerPoint, TEACHER_HANDS, PROPS_CAMS,
  SchoolLaptop, SmartGlasses, SmartWatch, Spinner, FocusBox, spinAngle, PhonePouch, PouchCaddy, Ruler, Shears, Comb, CardFan, Binder,
} from "../locations/props";

const DESKP: DeskPose = { pos: [0, 0, 0], rotY: 0 };
const ALPHA: V3 = [0.12, 0, -1.3];
const RIG = { keyColor: "#ffe6c4", keyI: 2.0, az: 140, el: 42, sky: "#fff2e0", ground: "#8c7660", fillI: 0.95, bg: "#e8dcc6", envI: 0.5, shadowSize: 3 } as const;

const Room: React.FC<{ wall?: boolean }> = ({ wall = true }) => (
  <>
    <LookRig look="interior" {...RIG} target={[0, 0.6, 0.4]} />
    <HDRI path="hdri/small_empty_room_1_1k.hdr" intensity={0.45} rotation={40} />
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[12, 12]} /><meshStandardMaterial color="#b8a88e" roughness={0.75} /></mesh>
    {wall ? <mesh position={[0, 1.5, -2.4]} receiveShadow><boxGeometry args={[8, 3, 0.1]} /><meshStandardMaterial color="#e6dcc4" roughness={0.9} /></mesh> : null}
    {wall ? <mesh position={[0, 1.5, 2.6]} rotation-y={Math.PI} receiveShadow><boxGeometry args={[8, 3, 0.1]} /><meshStandardMaterial color="#d9e2d4" roughness={0.9} /></mesh> : null}
  </>
);
/** a plain student desk top (stand-in): laminate top on a steel frame */
const StudentDesk: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation-y={rotY}>
    <mesh position-y={0.69} castShadow receiveShadow><boxGeometry args={[0.66, 0.025, 0.48]} /><meshStandardMaterial color="#d9c7a0" roughness={0.55} /></mesh>
    {[[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].map(([x, z], i) => <mesh key={i} position={[x, 0.34, z]} castShadow><cylinderGeometry args={[0.012, 0.012, 0.68, 8]} /><meshStandardMaterial color="#5a5e66" metalness={0.6} roughness={0.35} /></mesh>)}
  </group>
);
const sh = (id: string, from: number, to: number, era: Era4, cam: { cam: Shot["cam"]; dof: Shot["dof"] }, scene: Shot["scene"], extra: Partial<Shot> = {}): Shot =>
  ({ id, from, to, cam: cam.cam, dof: cam.dof, look: "interior", grade: ERA_GRADE[era], bloom: 0.55, scene, ...extra });

// ---------------------------------------------------------------- the drawer shots
const HOOK = deskMotion([{ f: 0, open: 16 }]);
const DROP = deskMotion([{ f: 80, to: 1, dur: 1 }, { f: 122, slam: 5 }], 1);
const FACE: V3 = [ALPHA[0], 1.22, ALPHA[2]];
const OPEN = (f0: number) => deskMotion([{ f: f0, to: 1, dur: 1 }], 1);
const GLASSES = deskMotion([{ f: 440, to: 1, dur: 1 }, { f: 480, slam: 5 }], 1);
const ALL26 = contentsFor("e26");

const SHOTS: Shot[] = [
  sh("hook", 0, 80, "e26", PROPS_CAMS.hookGlide(DESKP, 0, 80), ({ f }) => (<><Room /><TeacherDesk {...DESKP} era="e26" {...HOOK(f)} contents={contentsFor("e17")} laptop={{ screen: "off" }} /></>)),
  sh("drop", 80, 170, "e26", PROPS_CAMS.dropSlam(DESKP, 80, 122, FACE), ({ f }) => (<><Room />
    <TeacherDesk {...DESKP} era="e26" {...DROP(f)} contents={contentsFor("e17", true)} arrive={{ phone: dropPhone(96, { hand: TEACHER_HANDS.t26 }) }} laptop={{ screen: "off" }} />
    <StudentDesk pos={[ALPHA[0], 0, ALPHA[2] + 0.35]} />
    <Card gen="alpha" pos={ALPHA} expr={f < 128 ? "neutral" : "shock"} look={0} /></>), { kicks: slamKicks(127) }),
  sh("e68", 170, 210, "e68", PROPS_CAMS.drawerPush(DESKP, 170), () => (<><Room /><TeacherDesk {...DESKP} era="e68" drawer={1} /></>)),
  sh("e85", 210, 260, "e85", PROPS_CAMS.drawerPush(DESKP, 210, { side: -0.22 }), ({ f }) => (<><Room /><TeacherDesk {...DESKP} era="e85" drawer={1} arrive={{ stickers: dropItem(214, { stagger: 0.4 }) }} /></>)),
  sh("e99", 260, 300, "e99", PROPS_CAMS.drawerPush(DESKP, 260, { side: 0.05 }), () => (<><Room /><TeacherDesk {...DESKP} era="e99" drawer={1} binderOpen={0} arrive={{ binder: dropItem(264) }} /></>)),
  sh("e07", 300, 340, "e07", PROPS_CAMS.drawerPush(DESKP, 300, { side: 0.05 }), () => (<><Room /><TeacherDesk {...DESKP} era="e07" drawer={1} binderOpen={0} arrive={{ heelys: dropItem(304) }} /></>)),
  sh("e17", 340, 390, "e17", PROPS_CAMS.drawerPush(DESKP, 340, { side: 0.0 }), () => (<><Room /><TeacherDesk {...DESKP} era="e17" drawer={1} binderOpen={0} spin={0} arrive={{ spinners: dropItem(344, { stagger: 1.4 }) }} /></>)),
  sh("watch", 390, 440, "e26", PROPS_CAMS.dropInsert(DESKP, 390, "watch", { drop: 404 }), ({ f }) => (<><Room /><TeacherDesk {...DESKP} era="e26" {...OPEN(390)(f)} spin={0} contents={ALL26} arrive={{ watch: dropItem(404, { hand: TEACHER_HANDS.t26, height: 0.18 }), glasses: 1e9 }} /></>)),
  sh("glasses", 440, 500, "e26", PROPS_CAMS.dropInsert(DESKP, 440, "glasses", { drop: 452 }), ({ f }) => (<><Room /><TeacherDesk {...DESKP} era="e26" {...GLASSES(f)} spin={0} contents={ALL26} arrive={{ glasses: dropItem(452, { hand: TEACHER_HANDS.t26, height: 0.18 }) }} /></>), { kicks: slamKicks(485) }),
  // ---------------------------------------------------------------- laptop (s16b)
  sh("laptop", 500, 560, "e26", PROPS_CAMS.laptopScreen({ pos: [0, 0.7, 0], rotY: 0, open: 1.88 }, 500), ({ lf }) => (<><Room /><StudentDesk pos={[0, 0, 0.05]} /><SchoolLaptop pos={[0, 0.7025, 0]} open={1.88} screen="chat" t={lf} blockAt={36} /></>)),
  sh("laptopSide", 560, 610, "e26", PROPS_CAMS.laptopSide({ pos: [0, 0.7, 0], rotY: 0, open: 1.88 }, [0.02, 0.98, 0.55], 560), ({ lf }) => (<><Room /><StudentDesk pos={[0, 0, 0.05]} /><SchoolLaptop pos={[0, 0.7025, 0]} open={1.88} screen="chat" t={lf + 30} blockAt={36} />
    <Card gen="alpha" pos={[0.02, 0, 0.62]} expr="shock" height={1.12} /></>)),
  // ---------------------------------------------------------------- close-ups
  sh("gw", 610, 650, "e26", { cam: [{ f: 610, pos: [0.04, 1.03, 0.46], look: [0.01, 0.715, 0.02], fov: 34, push: 0.25 }], dof: { blur: 8, focus: [0, 0.72, 0.02] } }, ({ f }) => (<><Room /><StudentDesk pos={[0, 0, 0.0]} />
    <SmartGlasses pos={[-0.005, 0.7025 + 0.032, -0.045]} rot={[-0.2, 0.18, 0]} rec={1} f={f} />
    <SmartWatch pos={[0.025, 0.7025, 0.075]} rot={[0, -0.35, 0]} t={f} band={0} /></>)),
  sh("spin", 650, 710, "e17", PROPS_CAMS.spinnerCU([0.02, 0.7025, 0.06], 650, 710), ({ f }) => (<><Room /><StudentDesk pos={[0, 0, 0.0]} />
    <FocusBox pos={[-0.02, 0.7025, -0.14]} />
    <Spinner pos={[0.02, 0.7025, 0.06]} color="#2f7de0" angle={spinAngle(f, 0, 2.2)} blur={0.75} />
    <Spinner pos={[0.13, 0.7025, 0.1]} rot={[0, 0.7, 0]} color="#e8402e" /></>)),
  sh("pouch", 710, 770, "e26", { cam: [{ f: 710, pos: [0.25, 1.32, 0.62], look: [-0.05, 1.1, -0.1], fov: 40, push: 0.18 }], dof: { blur: 7, focus: [0.05, 1.15, 0.08] } }, ({ f }) => (<><Room />
    <mesh position={[0, 1.5, -0.25]} receiveShadow><boxGeometry args={[3, 3, 0.1]} /><meshStandardMaterial color="#dfe6dc" roughness={0.9} /></mesh>
    <PouchCaddy pos={[-0.35, 1.85, -0.2]} filled={17} />
    <PhonePouch pos={[0.1, 1.04, 0.1]} rot={[0.0, -0.35, 0.05]} phoneIn={Math.min(1, Math.max(0, (f - 720) / 30))} locked={f > 756 ? 1 : 0} phoneT={f - 710} /></>)),
  sh("tools", 770, 810, "e68", { cam: [{ f: 770, pos: [0.1, 1.05, 0.42], look: [0.0, 0.72, 0.0], fov: 36, push: 0.25 }], dof: { blur: 7, focus: [0, 0.72, 0] } }, ({ lf }) => (<><Room /><StudentDesk pos={[0, 0, 0.0]} />
    <Ruler pos={[-0.04, 0.7025, -0.08]} rot={[0, 0.18, 0]} />
    <Shears pos={[0.04, 0.7025 + 0.004, 0.06]} rot={[-Math.PI / 2, 0, -0.3]} open={0.5 + 0.5 * Math.sin(lf * 0.5)} />
    <Comb pos={[-0.1, 0.7025 + 0.0013, 0.1]} rot={[-Math.PI / 2, 0, 0.35]} /></>)),
  sh("fans", 810, 850, "e99", { cam: [{ f: 810, pos: [0.0, 1.12, 0.56], look: [-0.01, 0.705, 0.07], fov: 40, push: 0.2 }], dof: { blur: 5, focus: [0, 0.705, 0.12] } }, () => (<><Room /><StudentDesk pos={[0, 0, 0.0]} />
    <Binder pos={[0.1, 0.7025, -0.12]} open={1} scale={0.9} />
    <CardFan kind="sticker" n={5} pos={[-0.075, 0.7032, 0.17]} rot={[-Math.PI / 2, 0, 0.25]} />
    <CardFan kind="monster" n={5} first={2} pos={[0.06, 0.7032, 0.18]} rot={[-Math.PI / 2, 0, -0.25]} /></>)),
  sh("wide26", 850, 890, "e26", { cam: [{ f: 850, pos: dolly([0.9, 1.35, 2.0], [0.7, 1.3, 1.8], 850, 890), look: [0, 0.6, 0.2], fov: 40 }], dof: { blur: 3 } }, ({ f }) => (<><Room /><TeacherDesk {...DESKP} era="e26" drawer={0.6} contents={ALL26} spin={0} laptop={{ screen: "chat", t: f - 850 }} /></>)),
  sh("wide68", 890, 930, "e68", { cam: [{ f: 890, pos: [-0.8, 1.3, 1.9], look: [0, 0.6, 0.2], fov: 40, push: 0.1 }], dof: { blur: 3 } }, () => (<><Room /><TeacherDesk {...DESKP} era="e68" drawer={0.3} /></>)),
];
void drawerPoint;
export const PROPS_TEST_FRAMES = SHOTS[SHOTS.length - 1].to;
export const PropsTest: React.FC = () => <Shots shots={SHOTS} />;
