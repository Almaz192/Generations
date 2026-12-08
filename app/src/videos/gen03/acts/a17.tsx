// Video 03, act 2017 (gen z): mom (our adult Gen X) on her couch with the map app, the daughter hides her phone at a
// friend's house, the backyard party, the story posted from the friend's phone, mom watching it live.
// Shots s13 (wide + over-the-shoulder map), s14a, s14b, s15 (dance + post insert), s16.
import React from "react";
import type { Shot } from "../../../engine/Stage";
import type { V3 } from "../../../engine/camera";
import { SeatedCard, Card } from "../../../engine/cast";
import { cycleFrame } from "../../../engine/crowd";
import type { CrowdPerson, ExtraId, Outfit } from "../../../engine/crowd";
import { B } from "../timeline";
import { ERA_XFADE, eraGradeIn, ERA_GRADE } from "../eras";
import { LivingRoom17, Bedroom17, ROOM_CAMS, R17, B17 } from "../locations/rooms";
import { BackyardParty, PARTY17, PARTY_CAMS17, YARD_RIG, backyardPeople } from "../locations/party";
import { SmartPhone, SCREEN_CAMS, HANDS, phoneScreenPoint, SCREEN_FACE } from "../locations/screens";
import type { PhonePose } from "../locations/screens";
import { LookRig } from "../../../engine/rig";
import { People, keyAt, lerp3, ramp } from "./common";

const S = B;
const T13B = S.live - 8;                         // cut to the map over her shoulder
const T15B = S.story - 10;                       // cut to the posting insert
const T16UP = S.live2 + 4;                       // she gets up with the car keys
const MAP_PH: PhonePose = { pos: R17.phoneHold, rot: [0.95, Math.PI, 0.06] };
const STORY_PH: PhonePose = { pos: [-0.25, 1.3, 6.45], rot: [-0.1, 0.06, 0.04] };
const TEENS: ExtraId[] = ["teenA", "teenB", "teenC", "teenD", "teenE", "teenF"];
const TEEN_OUTFITS: Outfit[] = ["teen17party"];
const APP = { kid: "Maddie", place: "Ava's house", user: "ava.k", dancerId: "kidZ", dancerOutfit: "kid17" };
const MOM = R17.light.mom, GIRLS = B17.light.girls, YG = PARTY17.light.girls;
const momStand: V3 = [R17.mom[0] + 0.05, 0, R17.mom[2] + 0.34];

const zGirl = (p: Partial<CrowdPerson> & Pick<CrowdPerson, "pose" | "pos">): CrowdPerson => ({ id: "kidZ", outfit: "kid17", expr: "happy", ...p });
const friend17 = (p: Partial<CrowdPerson> & Pick<CrowdPerson, "pose" | "pos">): CrowdPerson => ({ id: "girl17", outfit: "kid17", variant: 1, expr: "happy", ...p });

export function act17(): Shot[] {
  return [
    {
      id: "s13a", from: S.s13, to: T13B, xfade: ERA_XFADE, look: "interior", grade: eraGradeIn("e17", "e02", S.s13), bloom: 0.6,
      ...ROOM_CAMS.s13wide(S.s13),
      scene: ({ f }) => (<>
        <LivingRoom17 mug={false} />
        <SeatedCard gen="x" seat={R17.mom} floorY={0} pose={[[S.s13, "couchSip"], [S.s13 + 18, "couchPhone"]]} expr="neutral"
          headDy={f >= T13B - 14 && f < T13B - 4 ? 4 : 0} gain={MOM.gain} tint={MOM.tint} />
      </>),
    },
    {
      id: "s13b", from: T13B, to: S.s14a, look: "interior", grade: ERA_GRADE.e17, bloom: 0.55,
      cam: SCREEN_CAMS.overShoulder("2017", MAP_PH, T13B, { push: 0.3 }), dof: { blur: 12, focus: phoneScreenPoint("2017", MAP_PH, 180, 320) },
      scene: ({ f }) => (<>
        <LivingRoom17 mug={false} />
        <SmartPhone model="2017" screen="map17" t={f - T13B + 24} {...MAP_PH} hand={HANDS.x} handTint="#e9d9cc" opts={APP} />
      </>),
    },
    {
      id: "s14a", from: S.s14a, to: S.s14b, look: "interior", grade: ERA_GRADE.e17, bloom: 0.6,
      ...ROOM_CAMS.s14a(S.s14a),
      scene: ({ f }) => (<>
        <Bedroom17 />
        <People people={[
          zGirl({ pose: "hidePhone", frame: f < S.phone ? 0 : 1, expr: keyAt(f, [[0, "grin"], [S.friends, "wink"], [S.friends + 14, "grin"]] as [number, CrowdPerson["expr"]][]), pos: B17.hider, gain: GIRLS.gain, tint: GIRLS.tint }),
          friend17({ pose: "stand", expr: f < S.friends + 4 ? "happy" : "grin", pos: B17.friend, gain: GIRLS.gain, tint: GIRLS.tint }),
        ]} />
      </>),
    },
    {
      id: "s14b", from: S.s14b, to: S.s15, look: "night", grade: ERA_GRADE.e17, bloom: 0.75,
      ...PARTY_CAMS17.s14b(S.s14b, S.s15 - S.s14b),
      scene: ({ f, lf }) => {
        const u = 0.5 + 0.4 * ramp(f, S.s14b, S.s15);
        return (<>
          <BackyardParty lf={lf} people={backyardPeople({ lf, ids: TEENS, outfits: TEEN_OUTFITS, scale: 1 })} />
          <People people={[
            zGirl({ pose: "waveBig", frame: cycleFrame(f, 2, 6), expr: "grin", pos: lerp3(PARTY17.arriveA[0], PARTY17.arriveA[1], u), gain: YG.gain, tint: YG.tint }),
            friend17({ pose: "waveBig", frame: cycleFrame(f, 2, 7, 3), expr: "happy", pos: lerp3(PARTY17.arriveB[0], PARTY17.arriveB[1], u), gain: YG.gain, tint: YG.tint }),
          ]} />
        </>);
      },
    },
    {
      id: "s15a", from: S.s15, to: T15B, look: "night", grade: ERA_GRADE.e17, bloom: 0.75,
      ...PARTY_CAMS17.s15(S.s15),
      scene: ({ f, lf }) => (<>
        <BackyardParty lf={lf + 40} people={backyardPeople({ lf: lf + 40, ids: TEENS, outfits: TEEN_OUTFITS, scale: 1 })} />
        <People people={[
          zGirl({ pose: "danceSelfie", frame: cycleFrame(f, 2, 7), expr: "grin", pos: PARTY17.dancer, gain: YG.gain, tint: YG.tint }),
          friend17({ pose: "waveBig", frame: cycleFrame(f, 2, 7, 3), expr: "happy", pos: PARTY17.dancerFriend, gain: YG.gain, tint: YG.tint }),
        ]} />
      </>),
    },
    {
      id: "s15b", from: T15B, to: S.s16, look: "night", grade: ERA_GRADE.e17, bloom: 0.6,
      cam: SCREEN_CAMS.atScreen("2017", STORY_PH, T15B, { dist: 0.4, fov: 30, push: 0.18, dy: 0.02 }), dof: { blur: 13 },
      scene: ({ f, lf }) => (<>
        <LookRig {...YARD_RIG} target={STORY_PH.pos} />
        <BackyardParty lf={lf + 72} rig={false} people={backyardPeople({ lf: lf + 72, ids: TEENS, outfits: TEEN_OUTFITS, scale: 1 })} />
        <SmartPhone model="2017" screen="storyPost" t={f - T15B} {...STORY_PH} hand={HANDS.z} thumb handTint="#f0d8cf" frameColor="#e9a0b8" backColor="#f2a9c0" reflect={0.4} opts={APP} />
      </>),
    },
    {
      id: "s16", from: S.s16, to: S.s17, look: "interior", grade: ERA_GRADE.e17, bloom: 0.6,
      // ROOM_CAMS.s16 push on her face, then the camera rises with her when she gets up with the keys
      cam: [...ROOM_CAMS.s16(S.s16).cam, { f: T16UP - 2, dur: 18, pos: [0.7, 1.4, 1.85], look: [-0.02, 1.36, -0.5], fov: 42, push: 0.2 }],
      dof: { blur: 9, focus: (f: number) => (f < T16UP ? [R17.mom[0], 1.12, R17.mom[2]] : [momStand[0], 1.5, momStand[2]]) as V3 },
      scene: ({ f }) => (<>
        <LivingRoom17 mug={false} keys={f < T16UP} />
        {f < T16UP
          ? <SeatedCard gen="x" seat={R17.mom} floorY={0} pose="couchPhone" expr="deadpan" extra={{ screenGlow: 0.35 }} gain={SCREEN_FACE.story17.gain * 0.96} tint={SCREEN_FACE.story17.tint} />
          : <Card gen="x" pos={momStand} pose="standKeys" expr="deadpan" blink={f < T16UP + 3 ? 1 : undefined} gain={MOM.gain} tint={MOM.tint} />}
      </>),
    },
  ];
}
