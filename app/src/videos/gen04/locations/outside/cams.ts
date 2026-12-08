// Video 04 outside sets: suggested cameras (one slow smooth move per shot, 9:16, faces toward the lens), each builder
// takes the shot's first frame f0 (and its length); the director re-times them. World metres (marks.ts).
import { dolly, orbit, glide, CamKey, V3 } from "../../../../engine/camera";
import type { Dof } from "../../../../engine/Stage";
import { ENTRANCE, BARBER, YARD } from "./marks";

export type CamSuggestion = { cam: CamKey[]; dof?: Dof };
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const ramp = (a: number, b: number, f0: number, dur: number) => (f: number) => a + (b - a) * glide((f - f0) / dur);

export const S4_MIRROR_POS: V3 = [0.7, 1.32, 2.5];
export const OUT_CAMS = {
  /** 3: low on the walk, looking up the steps: the boy big on the steps (lower frame), the principal in the lit doorway
   *  above him, the name panel at the top; slow push-in that also rises a little. */
  s3Push(f0: number, dur = 66): CamSuggestion {
    const A: V3 = [1.6, 0.5, 8.4], B: V3 = [1.2, 0.6, 6.8], LA: V3 = [0.0, 2.3, 1.4], LB: V3 = [0.0, 2.2, 1.6];
    return { cam: [{ f: f0, pos: dolly(A, B, f0, f0 + dur), look: dolly(LA, LB, f0, f0 + dur), fov: 42 }, { f: f0 + dur, dur: 1, pos: B, look: LB, fov: 42, push: 0.12 }], dof: { blur: 3, focus: up(ENTRANCE.boy, 1.0) } };
  },
  /** 3 alternative: closer, from the boy's side on the lawn: the principal pointing down past the boy, a slow drift */
  s3Side(f0: number, dur = 66): CamSuggestion {
    const A: V3 = [3.4, 0.9, 6.0], B: V3 = [2.9, 0.95, 5.0], L: V3 = [0.0, 1.9, 1.6];
    return { cam: [{ f: f0, pos: dolly(A, B, f0, f0 + dur), look: L, fov: 38 }], dof: { blur: 5, focus: up(ENTRANCE.boy, 1.0) } };
  },
  /** 3 wide establishing (if the edit wants a beat on the building first): the whole front, flag, bikes, the car */
  s3Wide(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [4.5, 1.6, 17.5], look: [-0.5, 3.6, 0], fov: 46, push: 0.15 }] };
  },
  /** 4: from the counter (jars soft in the lower frame) looking back into the shop: the boy in the chair, the barber at
   *  his side, the window with the turning pole behind; slow push. Tufts fall between the boy and the lens. */
  s4Counter(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [-0.8, 1.32, 2.52], look: [-0.84, 1.0, 0.45], fov: 48, push: 0.2 }], dof: { blur: 8, focus: up(BARBER.seat, 0.5) } };
  },
  /** 4 alternative: from the counter right of the chair, three-quarter view toward the waiting chairs, the calendar and
   *  the window; seat the boy with seatToward(S4_MIRROR_POS) so his card clears the chair back */
  s4Mirror(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: S4_MIRROR_POS, look: [-1.0, 0.98, 0.45], fov: 46, push: 0.2 }], dof: { blur: 8, focus: up(BARBER.seat, 0.5) } };
  },
  /** 4 insert: low on the floor by the chair, tufts landing on the checker tiles, the chair base soft behind */
  s4Floor(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.1, 0.62, 2.2], look: [-0.75, 0.1, 0.95], fov: 42, push: 0.18 }], dof: { blur: 10, focus: [-0.78, 0.05, 1.0] } };
  },
  /** 6: slow circle around the girl at kid eye level (the school wall with the windows, hoop and monkey bars behind),
   *  ring 1 around her; -18 -> +14 degrees over `dur`. */
  s6Circle(f0: number, dur = 90): CamSuggestion {
    const c = up(YARD.girl, 0), r = 5.4;
    return { cam: [{ f: f0, pos: orbit(c, r, 2.05, -18, 14, f0, f0 + dur, glide), look: up(YARD.girl, 0.92), fov: 40 }], dof: { blur: 5, focus: up(YARD.girl, 1.05) } };
  },
  /** 8: slow pull back and up from her face: the crowd (ring 1 + ring 2 + runners) grows into the frame */
  s8Pull(f0: number, dur = 60): CamSuggestion {
    const A: V3 = [0.5, 1.6, YARD.girl[2] + 3.6], B: V3 = [1.4, 3.4, YARD.girl[2] + 9.4];
    return { cam: [{ f: f0, pos: dolly(A, B, f0, f0 + dur), look: dolly(up(YARD.girl, 1.05), up(YARD.girl, 0.7), f0, f0 + dur), fov: ramp(38, 40, f0, dur) }, { f: f0 + dur, dur: 1, pos: B, look: up(YARD.girl, 0.7), fov: 40, push: -0.08 }], dof: { blur: ramp(5, 0, f0, dur), focus: up(YARD.girl, 1.0) } };
  },
};
