// Video 05 act file — owner: agent C (only writer). Act 2006, Millennials (tiles [B.s8, B.s11)):
//   s8   "Millennials had the internet, but only in one computer lab"  era wave; the locker hall: a long line of bored
//        kids along the lockers to the one door with the COMPUTER LAB flag sign, kidMill first in line; the camera glides
//        down the hall along the line to the door (the line shuffles forward on "only", the sign in frame on "lab")
//   s8b  "...for the whole school."  the packed lab: every beige CRT taken, kids waiting along the walls; kidMill finally
//        drops into the last free chair at his CRT (relief); slow pan + push to him
//   s9   "They copied everything"  insert, his CRT: our own grey-white encyclopedia page; select all turns it blue on
//        "everything", paste into his report, the print dialog "Page 1 of 14"
//   s9b  "...from Wikipedia,"  his smug face; the laser printer at his elbow pushes the printed pages out
//   s10  "and got it back with "Wikipedia is not a source""  2006 classroom: the teacher (handBack) lets the report
//        drop on his desk (he grins, then shock); the camera glides down onto it and creeps while the quote is read
//        (NOT A SOURCE! across it, a circled F, "See me.")
//   s10b "in red pen."  cut to him holding the report up (paperSad: F + NOT A SOURCE! in red), sad; slow push-in
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly, ease } from "../../../engine/camera";
import { Crowd, CrowdPerson, ExtraId, ExtraPose, ExtraExpr, cycleFrame } from "../../../engine/crowd";
import { B, T } from "../timeline";
import { ERA_GRADE, ERA_XFADE, eraGradeIn } from "../eras";
import { Classroom, CLASS, heroSeat, classKids, TEACHER } from "../../gen04/locations/school";
import { Lab06, Hall06, QUEUE, STATIONS, HERO_ST, WAITING, LAB_LIGHT, stationSoles, wikiScreen, docScreen, reportTex } from "../locations/school06";
import { clamp01, lerp3, ramp, keyAt, extraFace } from "./common";
import * as EX_MOD from "../../../../../characters/styles/extras.js";

// ---------------------------------------------------------------- cast (CAST.md, all READY 2026-12-04)
/** each flag false = fall back to a stock stand-in pose */
const READY = { queue: true, crt: true, paper: true, handBack: true };
const POSE = {
  queue: (READY.queue ? "queueStand" : "stand") as ExtraPose,     // kidMill queueStand
  crt: (READY.crt ? "crtSit" : "sitSeat") as ExtraPose,          // kidMill crtSit (2 frames, 1 = click)
  paper: (READY.paper ? "paperSad" : "sitSeat") as ExtraPose,    // kidMill paperSad
  handBack: (READY.handBack ? "handBack" : "stand") as ExtraPose, // teach07 handBack
};
const EXPR = { relief: (READY.crt ? "relief" : "happy") as ExtraExpr, smug: "smug" as ExtraExpr, sad: "sad" as ExtraExpr };
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => { pts: Record<string, [number, number] | null> } };
const MPU = 0.0046;
/** world point of a pose anchor (cell units) for a card at `pos` facing `cam` (gen04 a68 recipe) */
function anchorWorld(id: string, pose: string, frame: number, key: string, pos: V3, cam: V3, flip = false): V3 | null {
  const p = EXA.extraAnchors(id, pose, frame).pts[key];
  if (!p) return null;
  const yaw = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]), dx = (p[0] - 150) * MPU * (flip ? -1 : 1);
  return [pos[0] + Math.cos(yaw) * dx, pos[1] + (500 - p[1]) * MPU, pos[2] - Math.sin(yaw) * dx];
}
/** crtSit's desk line (cell y): the lab table top sits there (CAST.md: y 374) */
const CRT_DESK_Y = READY.crt ? EXA.extraAnchors("kidMill", "crtSit", 0).pts.desk?.[1] ?? 374 : undefined;
/** kidMill's own look (CAST.md: outfit kid02 variant 0) */
const MILL = { id: "kidMill" as ExtraId, outfit: "kid02" as CrowdPerson["outfit"], variant: 0, seed: 5 };
const KIDS07: ExtraId[] = ["girlShort", "boyBlond", "girl17", "boyCurly", "girlBraids", "boy02", "girlPony", "boyRed", "jenPuffs", "boyBuzz"];
const sh = (id: string, from: number, to: number, rest: Omit<Shot, "id" | "from" | "to">): Shot =>
  ({ id, from, to, look: "interior", grade: ERA_GRADE.e06, bloom: 0.55, ...rest });
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const Extras: React.FC<{ people: CrowdPerson[]; maxNear?: number; shadow?: number }> = ({ people, maxNear = 14, shadow = 0.6 }) => <Crowd people={people} maxNear={maxNear} shadow={shadow} />;

// ================================================================ s8 the hall: the line to the lab
const HALL_L = { gain: 1.0, tint: "#fffaf0" };
function queue(f: number, step: number, puff: number): CrowdPerson[] {
  return QUEUE.map((p, i) => {
    // everybody behind him shuffles forward a little on "only" (staggered from the front), with a tiny hop
    const u = i === 0 ? 0 : clamp01((f - step - i * 1.5) / 9), fwd = 0.28 * ease.inOut(u), hop = u > 0 && u < 1 ? 0.035 * Math.sin(Math.PI * u) : 0;
    const pos: V3 = [p[0], hop, p[2] - fwd];
    const shift = READY.queue ? cycleFrame(f, 2, 22 + (i % 4) * 5, i * 9) : 0;   // weight shift / head down, slow + staggered
    if (i === 0) return { ...MILL, pose: POSE.queue, frame: shift, expr: (f < puff ? "bored" : "puff") as ExtraExpr, look: 0.5, pos, ...HALL_L };
    const id = KIDS07[(i * 3 + 1) % KIDS07.length];
    const pose: ExtraPose = READY.queue && i % 4 !== 3 ? POSE.queue : i % 4 === 1 ? "glanceL" : "glanceR";
    return { id, outfit: "kid07", variant: 1 + (i % 3), seed: i + 40, pose, frame: pose === POSE.queue ? shift : 0, expr: (["bored", "blank", "puff", "bored", "neutral", "bored"] as ExtraExpr[])[i % 6], look: i % 3 === 0 ? 0.5 : 0, pos, flip: i % 2 === 0, ...HALL_L };
  });
}

// ================================================================ s8b / s9 / s9b the lab
const HERO_SOLES = stationSoles(HERO_ST, CRT_DESK_Y);
function labKids(f: number, o: { hero?: "stand" | "sit" | "smug" | "none"; click?: number } = {}): CrowdPerson[] {
  const kids: CrowdPerson[] = STATIONS.filter((s) => !s.hero).map((s, k) => ({
    id: KIDS07[(s.i * 7 + 2) % KIDS07.length], outfit: "kid07", variant: 1 + (s.i % 3), seed: s.i + 60, pose: POSE.crt, frame: READY.crt && cycleFrame(f, 9, 4 + (k % 3), k * 5) === 0 ? 1 : 0,
    expr: (["blank", "neutral", "happy", "blank", "bored", "grin"] as ExtraExpr[])[k % 6], look: 0, pos: stationSoles(s, CRT_DESK_Y), ...LAB_LIGHT,
  }));
  // the waiting kids (layout WAITING: one by the printer, a rank right behind the back table's chairs, a second rank,
  // one by the shelf): bored / huffy, a few with their backpacks on (queueStand), glancing at the screens
  const WAIT_POSE: ExtraPose[] = ["glanceL", READY.queue ? POSE.queue : "stand", "glanceR", "glanceL", READY.queue ? POSE.queue : "stand", "glanceR", "stand"];
  const WAIT_EXPR: ExtraExpr[] = ["bored", "puff", "bored", "blank", "puff", "bored", "blank"];
  const wait: CrowdPerson[] = WAITING.map((p, i) => {
    const pose = WAIT_POSE[i % WAIT_POSE.length];
    return { id: KIDS07[(i * 3 + 4) % KIDS07.length], outfit: "kid07", variant: (i % 3) + 1, seed: i + 80, pose, frame: pose === POSE.queue ? cycleFrame(f, 2, 26 + (i % 3) * 6, i * 7) : 0, expr: WAIT_EXPR[i % WAIT_EXPR.length], look: i === 0 ? -0.5 : 0, pos: p, flip: i % 2 === 1, ...LAB_LIGHT };
  });
  const h = o.hero ?? "sit";
  const hero: CrowdPerson[] = h === "none" ? [] : h === "stand"
    ? [{ ...MILL, pose: POSE.queue, expr: "puff", look: -0.5, pos: [HERO_SOLES[0] + 0.12, 0, HERO_SOLES[2] - 0.08], ...LAB_LIGHT }]
    : [{ ...MILL, pose: POSE.crt, frame: READY.crt && o.click !== undefined && f >= o.click && f < o.click + 3 ? 1 : 0, expr: h === "smug" ? EXPR.smug : EXPR.relief, look: h === "smug" ? 0.5 : 0, pos: HERO_SOLES, ...LAB_LIGHT }];
  return [...kids, ...wait, ...hero];
}

// ================================================================ s10 class 2006: the report comes back
const H06 = heroSeat("e07");
const T06: V3 = CLASS.teacherAtHero("e07");
/** where the report lies on his desk (desk-top centre, a little toward the board side), its spin: its top edge points
 *  away from the board-side camera, so it reads upright in the shot */
const REPORT_AT: V3 = [H06.top[0] - 0.02, H06.top[1] + 0.0025, H06.top[2] - 0.05];
const REPORT_YAW = Math.PI + 0.12;
/** the stapled report: 3 sheets fanned a hair, the top one marked in red. With teach07 handBack READY her drawn sheet
 *  hangs over his desk until `drop`, then this 3D one takes over at her pts.paper and drops onto the desk (6 frames)
 *  with a small slide; the stand-in fallback holds it at her side and tosses it. */
const Report: React.FC<{ f: number; drop: number; from: V3 | null }> = ({ f, drop, from }) => {
  const m = useMemo(() => ({ top: new THREE.MeshStandardMaterial({ map: reportTex(true), roughness: 0.85, side: THREE.DoubleSide }), under: new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.85 }), staple: new THREE.MeshStandardMaterial({ color: "#c8c8cc", roughness: 0.3, metalness: 0.9 }) }), []);
  const W = 0.216, Hh = 0.279;
  // fall: from the hand (above the desk, toward the teacher) to the top in 6 frames, a little flutter + slide
  const u = clamp01((f - drop) / 6), land = clamp01((f - drop - 6) / 6);
  // until `drop` she holds it (drawn in her card when `from` is known, else this one at her side, marked face to the lens)
  const hand: V3 = from ?? [REPORT_AT[0] + 0.36, 0.8, REPORT_AT[2] + 0.06];
  if (from && f < drop) return null;
  const p = lerp3(hand, REPORT_AT, u * u);
  const slide = 0.02 * Math.sin(Math.PI * 0.5 * land) * (1 - land * 0.3);
  const tiltX = (1 - u) * (from ? -0.7 : -1.1) + 0.05 * Math.sin(u * 9) * (1 - u), tiltZ = (1 - u) * -0.2;
  const pos: V3 = [p[0] - slide, p[1], p[2]];
  return (
    <group position={pos} rotation={[tiltX, REPORT_YAW + (1 - u) * 0.25, tiltZ]}>
      {[0.0, 0.0009].map((y, i) => <mesh key={i} material={m.under} position={[0.002 * (i + 1), y, -0.002 * (i + 1)]} rotation={[-Math.PI / 2, 0, 0.012 * (i + 1)]} receiveShadow><planeGeometry args={[W, Hh]} /></mesh>)}
      <mesh material={m.top} position-y={0.0019} rotation-x={-Math.PI / 2} receiveShadow castShadow><planeGeometry args={[W, Hh]} /></mesh>
      <mesh material={m.staple} position={[-W / 2 + 0.018, 0.0024, -Hh / 2 + 0.014]} rotation-y={0.7}><boxGeometry args={[0.012, 0.0008, 0.0012]} /></mesh>
    </group>
  );
};
function class06(f: number, drop: number, sadAt: number, pickAt: number, teacherAt: V3 = T06): CrowdPerson[] {
  const kids = classKids("e07", { expr: (i) => (f >= drop + 8 && i % 5 === 1 ? "uhoh" : (["neutral", "bored", "blank", "neutral", "grin"] as ExtraExpr[])[i % 5]) });
  const boyExpr = keyAt(f, [[0, "grin"], [drop + 4, "neutral"], [drop + 14, "shock"], [sadAt, EXPR.sad]] as [number, ExtraExpr][]);
  // paperSad: the report's lower edge would dip under the desk top (the "SOURCE!" line hidden), so the card sits 7 cm
  // higher (his feet are below the frame by then)
  const paper = f >= pickAt && READY.paper;
  const boy: CrowdPerson = { ...MILL, pose: paper ? POSE.paper : "sitSeat", expr: boyExpr, look: f < drop + 14 ? 0.5 : 0, pos: paper ? up(H06.card, 0.07) : H06.card, ...CLASS.light.kids };
  // handBack frame 0 = the sheet in her hand, frame 1 = hand opened (the 3D sheet falls); then she lowers the arm
  const teacher: CrowdPerson = READY.handBack && f < drop + 10
    ? { ...TEACHER.e07, pose: POSE.handBack, frame: f < drop ? 0 : 1, expr: "stern", pos: teacherAt, seed: 77, ...CLASS.light.teacher }
    : { ...TEACHER.e07, pose: f < drop ? POSE.handBack : "stand", expr: "stern", look: -0.5, pos: teacherAt, seed: 77, ...CLASS.light.teacher };
  return [...kids, boy, teacher];
}

export function act06(): Shot[] {
  const S8B = B.lab + 3;                    // cut to the lab on "lab"
  const STEP = T.at("only") - 2;            // the line shuffles forward
  const PUFF = T.at("computer") - 6;        // he puffs his cheeks (still waiting)
  const SIT = S8B + 9;                      // he drops into the chair
  const CLICK = SIT + 14;                   // ...grabs the mouse: first click
  const SELECT = T.at("everything");        // select all
  const PASTE = SELECT + 8, PRINT = PASTE + 5;
  const S9B = B.wikipedia - 6;              // his smug face + the printer
  const PAGES = [S9B + 1, S9B + 9, S9B + 17];
  const DROP = B.got + 2;                   // the report leaves the teacher's hand
  const S10B = T.at("source>");            // cut to his face + the report held up, right after "...not a source"
  const SAD = B.source - 4, PICK = S10B;     // he picks the report up on the cut (paperSad)
  const L8 = S8B - B.s8;

  // s8: from the left side of the hall, the line on the right receding to the lab door; ends on him + the sign
  const c8 = { a: [-0.75, 1.3, -2.9] as V3, b: [-0.62, 1.3, -6.9] as V3, la: [0.95, 1.18, -8.4] as V3, lb: [0.8, 1.5, -11.3] as V3 };
  const k8 = (f: number) => ease.glide((f - B.s8) / L8);
  // s8b / s9b: the lab from the front-left, his face + the printer at his elbow
  const face8 = extraFace("kidMill", HERO_SOLES, POSE.crt);
  // s9: his CRT (POV, no card): push in toward the title / select-all
  const S = HERO_ST.screen;
  // s10: A both faces + the desk (the drop) -> one glide down over the report, then a slow creep on it while the quote
  // is read; s10b: cut to his face (sad) holding the report up, slow push-in
  const face10 = up(extraFace("kidMill", H06.card, "sitSeat"), 0.07);   // paperSad card sits 7 cm higher (class06)
  const A10: V3 = [0.95, 1.5, -3.55], LA10: V3 = [1.68, 0.98, -1.1];
  const B10: V3 = [1.38, 1.36, -1.96], LB10: V3 = [1.43, 0.6, -1.22], B10b: V3 = [1.39, 1.3, -1.88], LB10b: V3 = [1.43, 0.6, -1.2];
  const fA = B.s10 + 4, fB = B.wikipedia2 + 12;
  const seg10 = (f: number, a: V3, b: V3, b2: V3): V3 => (f < fB ? lerp3(a, b, ease.glide((f - fA) / (fB - fA))) : lerp3(b, b2, clamp01((f - fB) / (S10B - fB))));
  const cam10 = (f: number) => seg10(f, A10, B10, B10b);
  const look10 = (f: number) => seg10(f, LA10, LB10, LB10b);
  /** her drawn sheet's centre (handBack pts.paper) as the card faces the camera at the drop */
  const HAND10 = READY.handBack ? anchorWorld("teach07", POSE.handBack, 0, "paper", T06, cam10(DROP)) : null;
  const focus10 = (f: number): V3 => lerp3([REPORT_AT[0] + 0.1, 1.0, REPORT_AT[2]], REPORT_AT, ramp(f, fA, fB));

  return [
    // ---------------------------------------------------------------- s8: the line to the one lab
    sh("s8", B.s8, S8B, {
      xfade: ERA_XFADE, grade: eraGradeIn("e06", "e86", B.s8),
      cam: [{ f: B.s8, pos: (f: number) => lerp3(c8.a, c8.b, k8(f)), look: (f: number) => lerp3(c8.la, c8.lb, k8(f)), fov: (f: number) => 46 - 6 * k8(f) }],
      dof: { blur: 5, focus: up(QUEUE[0], 1.3) },
      scene: ({ f }) => (<>
        <Hall06 f={f} />
        <Extras people={queue(f, STEP, PUFF)} maxNear={12} />
      </>),
    }),
    // ---------------------------------------------------------------- s8b: the small lab (5 computers), he finally sits
    sh("s8b", S8B, B.s9, {
      cam: [{ f: S8B, pos: dolly([0.9, 2.0, 4.0], [1.3, 1.78, 3.4], S8B, B.s9, ease.inOut), look: dolly([2.22, 1.02, -0.2], [2.24, 0.98, 0.85], S8B, B.s9, ease.inOut), fov: (f: number) => 46 - 6 * ramp(f, S8B, B.s9) }],
      dof: { blur: 5, focus: face8 },
      scene: ({ f, lf }) => (<>
        <Lab06 lf={lf} mice={!READY.crt} />
        <Extras people={labKids(f, { hero: f < SIT ? "stand" : "sit", click: CLICK })} maxNear={18} />
      </>),
    }),
    // ---------------------------------------------------------------- s9: his screen: select all, paste, print
    sh("s9", B.s9, S9B, {
      cam: [{ f: B.s9, pos: dolly([S[0] - 0.04, S[1] + 0.12, S[2] - 0.78], [S[0] + 0.04, S[1] + 0.05, S[2] - 0.48], B.s9, S9B, ease.inOut), look: dolly([S[0], S[1] - 0.02, S[2]], [S[0] + 0.03, S[1] + 0.01, S[2]], B.s9, S9B, ease.inOut), fov: 40 }],
      dof: { blur: 3, focus: S },
      scene: ({ f, lf }) => {
        const tex = f < SELECT ? wikiScreen("page", 1) : f < PASTE ? wikiScreen("select", 2) : f < PRINT ? docScreen("paste") : docScreen("print", f < PRINT + 3 ? 0 : 1);
        return (<>
          <Lab06 lf={lf} front heroScreen={tex} mice={!READY.crt} />
          <Extras people={labKids(f, { hero: "none" })} maxNear={14} />
        </>);
      },
    }),
    // ---------------------------------------------------------------- s9b: smug; the printer spits the pages
    sh("s9b", S9B, B.s10, {
      cam: [{ f: S9B, pos: dolly([1.0, 1.85, 2.75], [1.06, 1.8, 2.58], S9B, B.s10, ease.inOut), look: [2.26, 0.98, 0.8], fov: (f: number) => 44 - 2 * ramp(f, S9B, B.s10) }],
      dof: { blur: 6, focus: face8 },
      scene: ({ f, lf }) => (<>
        <Lab06 lf={lf} heroScreen={docScreen("print", 1)} printer={{ f, pages: PAGES, rest: 0 }} mice={!READY.crt} />
        <Extras people={labKids(f, { hero: "smug" })} maxNear={18} />
      </>),
    }),
    // ---------------------------------------------------------------- s10: the report comes back: NOT A SOURCE!
    sh("s10", B.s10, S10B, {
      cam: [{ f: B.s10, pos: cam10, look: look10, fov: 40 }],
      dof: { blur: (f: number) => 4 + 3 * ramp(f, B.s10, B.wikipedia2), focus: focus10 },
      scene: ({ f, lf }) => (<>
        <Classroom era="e07" lf={lf} />
        <Report f={f} drop={DROP} from={HAND10} />
        <Extras people={class06(f, DROP, SAD, PICK)} maxNear={14} />
      </>),
    }),
    // ---------------------------------------------------------------- s10b: "in red pen": he holds it up, sad
    sh("s10b", S10B, B.s11, {
      cam: [{ f: S10B, pos: dolly([0.99, 1.36, -3.0], [1.03, 1.34, -2.78], S10B, B.s11, ease.inOut), look: dolly([1.46, 0.94, -0.94], [1.46, 0.95, -0.94], S10B, B.s11, ease.inOut), fov: 40 }],
      dof: { blur: 5, focus: face10 },
      scene: ({ f, lf }) => (<>
        <Classroom era="e07" lf={lf} />
        {!READY.paper ? <Report f={f} drop={DROP} from={HAND10} /> : null}
        {/* after the cut she is back at the board (behind this camera): no half teacher at the frame edge */}
        <Extras people={class06(f, DROP, SAD, PICK, CLASS.teacherBoard)} maxNear={14} />
      </>),
    }),
  ];
}
