// Act 3, MILLENNIALS' AMERICA, 2 PM (28.40 .. 42.05 s, look wellness): "Millennials' America runs on wellness. Every
// morning starts with national yoga. Fridays are mental health days. The national drink: iced coffee, even in January.
// America's never been this calm. Or this caffeinated."
//   m-wh          the millennial White House (planters everywhere), the president with his iced coffee; crane in
//   ml-yoga       the lawn of yoga mats, swaps on "national" / "yoga" (NEW LAW: NATIONAL YOGA in the sky band)
//   ml-friday-*   the day calendar flips MON..FRI (MENTAL HEALTH DAY), the empty office, the pajama street
//   ml-january    snowy street, puffer jackets, HUGE iced coffees; on "even in January" a closer, shivering hero
//   ml-calm       the president's perfect tree pose, push in; the eye twitches on "caffeinated"
import React from "react";
import { Card } from "../../../engine/cast";
import { crane, dolly, glide } from "../../../engine/camera";
import type { V3 } from "../../../engine/camera";
import type { Shot } from "../../../engine/Stage";
import { WhiteHouse, WH_CAMS, WH_LOOK, WH_MARKS } from "../locations/WhiteHouse";
import { yogaLawnShots, fridayShots, januaryShots, calmShots, flipLand, FRIDAY_BEATS } from "../locations/millennial";
import { B } from "../timeline";

const L = WH_LOOK.millennial;
const F = WH_CAMS.full;
export const M_FRIDAY_LAND = B.friday + flipLand(FRIDAY_BEATS.flip);
const FRI = { office: 34, street: 44 };
export const M_OFFICE = B.friday + FRI.office;
const HERO: V3 = [-0.95, 0, 7.2];   // the shivering woman nearest the lens (millennial/shots.tsx winterPeople hero 0)

const [jan2] = januaryShots({ from: B.even, to: B.calm, id: "ml-january-close" });

export const MILL_SHOTS: Shot[] = [
  {
    id: "m-wh", from: B.mill, to: B.yoga, look: L.look, grade: L.grade, bloom: L.bloom,
    // a descending crane in front of the fountain (z 80) down to the hero framing; keeps moving through the title
    cam: [{ f: B.mill, pos: crane([0, 7.5, 76], [0, 3.2, 66], F.pos, B.mill, B.yoga + 6, glide), look: dolly([0, 5.0, 0], F.look, B.mill, B.yoga + 6), fov: (f) => 47 + (F.fov - 47) * glide((f - B.mill) / (B.yoga + 6 - B.mill)) }],
    dof: { blur: 3, focus: [0, 1.2, WH_MARKS.full[2]] },
    scene: () => (<>
      <WhiteHouse world="millennial" />
      <Card gen="millennial" pos={WH_MARKS.full} pose="yogaCoffee" expr="serene" />
    </>),
  },
  ...yogaLawnShots({ from: B.yoga, to: B.friday, beats: { swaps: [B.yogaLaw - B.yoga, B.yogaLaw - B.yoga + 13], descend: 30, land: B.friday - B.yoga } }),
  ...fridayShots({ from: B.friday, to: B.january, beats: { ...FRI } }),
  ...januaryShots({ from: B.january, to: B.even }),
  {
    ...jan2,
    cam: [{ f: B.even, pos: [HERO[0] + 0.32, 1.58, HERO[2] + 2.9], look: [HERO[0] - 0.02, 1.48, HERO[2]], fov: 34, push: 0.35 }],
    dof: { blur: 11, focus: [HERO[0], 1.45, HERO[2]] },
  },
  ...calmShots({ from: B.calm, to: B.genz, beats: { push: 4, close: 80, twitch: B.caffeinated - B.calm } }),
];
