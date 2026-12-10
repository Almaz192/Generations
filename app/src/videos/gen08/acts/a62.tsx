// Video 08, agent B — 1962: s2 (the Boomer teen walks down the sidewalk to her house with flowers) and s3 (her porch: he
// climbs the steps, knocks, her dad opens the door). Location: locations/street62 (a copy of video 03's street + a hinged
// front door and a lit hall). Sounds (frames): knuckles 219 / 225 / 231 (B.knocked + 8 ...), door creak B.dad + 1,
// footsteps on the sidewalk through s2, then on the three porch steps and the deck up to ~214.
//
// CAST (all READY, CAST.md): teenBoomer (outfit teen62) walkFlowers / knock / freeze, dad62 doorOpen.
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { dolly } from "../../../engine/camera";
import { cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { Street } from "../locations/street62/Street";
import { HeroDoor62, Hall62, PORCH } from "../locations/street62/door";
import { People } from "./common";

const SUN = { gain: 1, tint: "#fff0e0" };
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const smooth = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
/** a gentle ease: half linear, half smoothstep (peak speed 1.25 x the average, soft start and stop) */
const soft = (u: number) => 0.5 * clamp01(u) + 0.5 * smooth(u);

// ---------------------------------------------------------------- s2: the sidewalk
/** the street is far and full of thin vertical parts (pickets, corner boards, casings): thin silhouettes fade out instead of crawling */
const S2_INK = { thinLo: 1.4, thinHi: 4.5, gapLo: 1.2, gapHi: 4.5, creaseScale: 0.65, widthNear: 3.4, widthFar: 2.4, strength: 0.8 };
const S2_Z = 8.15;                                   // sidewalk centre line (z 7.4 .. 8.9)
const OFF0 = -0.65, OFF1 = 0.65;                     // the boy's offset from the frame centre (m): left -> right
const camX = (f: number) => -1.85 + 1.1 * soft((f - B.s2) / (B.s3 - B.s2));     // the camera drifts 1.1 m east, the boy walks past it
const boyX = (f: number) => camX(f) + OFF0 + (OFF1 - OFF0) * clamp01((f - B.s2) / (B.s3 - B.s2));

const boyWalk = (f: number): CrowdPerson => ({
  id: "teenBoomer", outfit: "teen62", pose: "walkFlowers", frame: cycleFrame(f, 4, 9), expr: "nervous",
  pos: [boyX(f), 0.03, S2_Z], ...SUN,
});

// ---------------------------------------------------------------- s3: the porch
const KNOCK = [B.knocked + 8, B.knocked + 14, B.knocked + 20];     // knuckles on the door (frames 219 / 225 / 231)
const OPEN0 = B.dad + 2;                                            // the leaf starts to swing (237), the creak is at B.dad + 1
const OPEN1 = OPEN0 + 22;
/** the front walk, three brick steps (tops 0.2 / 0.4 / 0.6) and the deck: ground height under his soles at depth z */
const stepY = (z: number) => {
  const edge = (zz: number, h: number) => h * smooth((zz - z) / 0.1 + 0.5);   // a 10 cm ramp at each riser
  return 0.03 + (0.17 * edge(3.35, 1)) + 0.2 * edge(3.05, 1) + 0.2 * edge(2.75, 1);
};
const BOY_X = 0.42, BOY_Z_DOOR = 0.42, BOY_X0 = -0.15;
const boyZ = (f: number) => {
  const u = clamp01((f - B.s3) / (KNOCK[0] - 4 - B.s3));
  return 3.2 + (BOY_Z_DOOR - 3.2) * (0.78 * u + 0.22 * (1 - (1 - u) * (1 - u)));
};
const boyAtDoor = (f: number): CrowdPerson => {
  const z = f < KNOCK[0] - 4 ? boyZ(f) : BOY_Z_DOOR + (f > B.dad + 8 ? 0.16 * smooth((f - B.dad - 8) / (B.door - B.dad - 8)) : 0);
  const base: CrowdPerson = { id: "teenBoomer", outfit: "teen62", pose: "knock", frame: 1, expr: "nervous", flip: true, pos: [BOY_X0 + (BOY_X - BOY_X0) * clamp01((3.2 - z) / (3.2 - BOY_Z_DOOR)), stepY(z), z], ...SUN };
  if (f < KNOCK[0] - 4) return { ...base, pose: "walkFlowers", frame: cycleFrame(f, 4, 5) };
  if (f < OPEN0 + 6) return { ...base, pose: "knock", frame: KNOCK.some((t) => f >= t && f < t + 3) ? 0 : 1 };   // 3 frames of contact on each knock
  if (f < B.door) return { ...base, pose: "freeze", expr: "uhoh" };
  return { ...base, pose: "freeze", expr: "gulp" };              // frozen, bouquet clutched up
};
/** her dad waits in the hall behind the closed leaf (hidden by it from the first frame: no pop-in) and steps into the doorway as it opens */
const dadInDoor = (f: number): CrowdPerson => {
  const z = PORCH.hall[2] + (PORCH.doorway[2] - PORCH.hall[2]) * smooth((f - (OPEN0 + 2)) / (B.door + 2 - OPEN0 - 2));
  return { id: "dad62", outfit: "dad1962", pose: "doorOpen", expr: "stern", pos: [PORCH.doorway[0] - 0.05, PORCH.doorway[1], z], gain: 0.95, tint: "#ffe6c4" };
};
const openAt = (f: number) => smooth((f - OPEN0) / (OPEN1 - OPEN0));

const SIDE_CAM = (f: number): V3 => dolly([-4.1, 1.5, 6.3], [-3.5, 1.52, 5.8], B.s3, B.s4, soft)(f);
/** the look point pans slowly from the steps (the boy comes up them) to the middle of the door + the knocking boy */
const SIDE_LOOK = (f: number): V3 => {
  const u = smooth((f - B.s3) / (B.door + 5 - B.s3));
  return [0.7 - 0.5 * u, 1.3 + 0.04 * soft((f - B.s3) / (B.s4 - B.s3)), 1.4 - 1.0 * u];
};

export const act62 = (): Shot[] => [
  {
    id: "s2", from: B.s2, to: B.s3, xfade: ERA_XFADE, look: "sunset", grade: eraGradeIn("e62", "e26", B.s2), bloom: 0.55, ink: S2_INK,
    cam: [{
      f: B.s2,
      pos: (f): V3 => [camX(f), 1.0, 14.8],
      look: (f): V3 => [camX(f) + 0.05, 1.1, S2_Z],
      fov: 36,
    }],
    dof: { blur: 9, focus: (f) => [boyX(f), 1.1, S2_Z] },
    scene: ({ f }) => (<>
      <Street era="e62" rigOverrides={{ shadowSize: 22, target: [-5.5, 0, 8] }} />
      <People people={[boyWalk(f)]} />
    </>),
  },
  {
    id: "s3", from: B.s3, to: B.s4, look: "sunset", grade: ERA_GRADE.e62, bloom: 0.55,
    cam: [{ f: B.s3, pos: SIDE_CAM, look: SIDE_LOOK, fov: 40 }],
    dof: { blur: 6, focus: [0.1, 1.3, 0.3] },
    scene: ({ f }) => (<>
      <Street era="e62" doorHole rigOverrides={{ shadowSize: 14, target: [0, 0, 2] }} />
      <HeroDoor62 open={openAt(f)} />
      <Hall62 />
      <People people={[boyAtDoor(f), dadInDoor(f)]} />
    </>),
  },
];
