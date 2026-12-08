// Suggested cameras for the school shots of video 04 (absolute-frame CamKey lists + depth of field). One slow smooth
// move per shot, 9:16, faces readable, foreground clutter for depth. The director sets the final timing: every builder
// takes the shot's first frame f0 and its length `len` (moves are spread over it).
import type { CamKey, V3 } from "../../../../engine/camera";
import { dolly, ease } from "../../../../engine/camera";
import type { Dof } from "../../../../engine/Stage";
import { CLASS, TEACHER_DESK, heroSeat, BATH, HALL, glideAt, cafeSeats, CAFE_HERO, CAFE } from "./layout";

export type CamSuggestion = { cam: CamKey[]; dof: Dof };
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const glide = (a: V3, b: V3, f0: number, len: number) => dolly(a, b, f0, f0 + len, ease.inOut);
/** the drawer mark: centre of THE drawer's FRONT when pulled out ~0.3 m (desk -z side, right of centre, under the top);
 *  its interior centre is ~0.22 m behind it (toward +z) */
export const DRAWER: V3 = [TEACHER_DESK.pos[0] + 0.25, 0.64, TEACHER_DESK.pos[2] - TEACHER_DESK.size[2] / 2 - 0.3];

const H26 = heroSeat("e26"), H68 = heroSeat("e68"), H85 = heroSeat("e85"), H99 = heroSeat("e99"), H17 = heroSeat("e17");
/** face height of a seated kid card above its soles (kids ~1.3-1.5 m sitting at a school desk) */
const SEATED_FACE = 0.98;

export const SCHOOL_CAMS = {
  /** 1 (2026): macro pass over the open drawer from the teacher's side, item by item along x; the class soft behind */
  s01(f0: number, len = 78): CamSuggestion {
    const a: V3 = [DRAWER[0] - 0.2, 1.3, DRAWER[2] - 0.4], b: V3 = [DRAWER[0] + 0.14, 1.28, DRAWER[2] - 0.38];
    return { cam: [{ f: f0, pos: glide(a, b, f0, len), look: glide([a[0] + 0.02, 0.58, DRAWER[2] + 0.24], [b[0] - 0.02, 0.58, DRAWER[2] + 0.24], f0, len), fov: 38 }], dof: { blur: 10, focus: [DRAWER[0], 0.6, DRAWER[2] + 0.22] } };
  },
  /** 2 (2026): from the drawer up and back to Alpha's face at the hero desk (front row, in front of the desk) */
  s02(f0: number, len = 84): CamSuggestion {
    const face = up(H26.card, SEATED_FACE);
    return {
      cam: [{ f: f0, pos: glide([DRAWER[0] - 0.05, 0.98, DRAWER[2] - 0.35], [1.35, 1.42, -3.95], f0, len), look: glide([DRAWER[0], 0.6, DRAWER[2] + 0.15], [face[0], face[1] - 0.05, face[2]], f0, len), fov: 34 }],
      dof: { blur: 12, focus: (f: number) => dolly([DRAWER[0], 0.6, DRAWER[2] + 0.15], face, f0 + len * 0.3, f0 + len * 0.8, ease.inOut)(f) },
    };
  },
  /** 5 (1968): the teacher's ruler at the boy's collar; low in front of the boy, both faces, the coat hooks behind;
   *  focus pulls from the ruler (teacher's hand) to the boy's face */
  s05(f0: number, len = 72): CamSuggestion {
    const face = up(H68.card, SEATED_FACE), ruler: V3 = [H68.card[0] + 0.12, 0.92, H68.card[2] + 0.1];
    return { cam: [{ f: f0, pos: [0.98, 1.18, -2.3], look: [1.68, 1.02, -0.8], fov: 34, push: 0.22 }], dof: { blur: 11, focus: (f: number) => dolly(ruler, face, f0 + len * 0.35, f0 + len * 0.7, ease.inOut)(f) } };
  },
  /** 7 (1985): from behind the teacher's desk (board side) a slow push down onto the open drawer as the stickers go in;
   *  the hero desk + the class beyond */
  s07(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [DRAWER[0] + 0.55, 1.42, -4.0], look: [DRAWER[0] - 0.25, 0.58, DRAWER[2] + 0.35], fov: 40, push: 0.35 }], dof: { blur: 9, focus: [DRAWER[0], 0.62, DRAWER[2] + 0.1] } };
  },
  /** 7 alternative: the hero desk (girl right) + the teacher sweeping it (CLASS.teacherAtHero, left), from the
   *  front-left past the teacher's desk, push */
  s07wide(f0: number): CamSuggestion {
    const face = up(H85.card, SEATED_FACE);
    return { cam: [{ f: f0, pos: [0.98, 1.36, -3.4], look: [1.78, 1.08, -1.1], fov: 40, push: 0.25 }], dof: { blur: 8, focus: face } };
  },
  /** 9 (1999): the boy at the hero desk (right in frame) opening the binder, the teacher (CLASS.teacherAtHero, left)
   *  snapping it shut - from the front-left past the teacher's desk (foreground), push. A card has no "shoulder",
   *  so the two stand side by side */
  s09(f0: number): CamSuggestion {
    const face = up(H99.card, SEATED_FACE);
    return { cam: [{ f: f0, pos: [0.74, 1.42, -3.15], look: [1.74, 1.18, -1.05], fov: 42, push: 0.3 }], dof: { blur: 8, focus: face } };
  },
  /** 13 (2017): a slow high pass over the hero pod (front-right, the HELPS YOU FOCUS box) from the front, the class
   *  spinning behind (track along x, looking down at the desks) */
  s13(f0: number, len = 84): CamSuggestion {
    const h = H17.top;
    return { cam: [{ f: f0, pos: glide([h[0] - 0.5, 1.62, -2.55], [h[0] + 0.6, 1.6, -2.45], f0, len), look: glide([h[0] - 0.25, 0.92, 0.4], [h[0] + 0.5, 0.92, 0.45], f0, len), fov: 44 }], dof: { blur: 6, focus: [h[0] + 0.2, 0.95, h[2] + 0.3] } };
  },
  /** 14 (2017): from among the pods, a push on the teacher at the front (the interactive board behind her); then the
   *  director cuts to s07-style drawer framing */
  s14(f0: number): CamSuggestion {
    const t = CLASS.teacherBoard;
    return { cam: [{ f: f0, pos: [0.4, 1.3, 0.6], look: [t[0] + 0.15, 1.35, t[2]], fov: 34, push: 0.35 }], dof: { blur: 8, focus: up(t, 1.5) } };
  },
  /** 15 (2026): Alpha first at the phone caddy (left wall, by the door), the line behind him, the teacher at the
   *  caddy; from inside the room, slow push. Leave the line kids' desks (left column, seats 0 5 10 15) empty */
  s15(f0: number): CamSuggestion {
    const a = CLASS.line[0];
    return { cam: [{ f: f0, pos: [-1.3, 1.45, 0.55], look: [-4.1, 1.05, -1.6], fov: 42, push: 0.3 }], dof: { blur: 8, focus: up(a, 1.15) } };
  },
  /** 16 (2026): macro, the watch drops into the drawer (same side as s01, closer, looking straight down-ish) */
  s16(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [DRAWER[0] + 0.05, 1.15, DRAWER[2] - 0.32], look: [DRAWER[0], 0.55, DRAWER[2] + 0.1], fov: 34, push: 0.2 }], dof: { blur: 15, focus: [DRAWER[0], 0.6, DRAWER[2] + 0.08] } };
  },
  /** 16b (2026): insert on the laptop screen on Alpha's desk (screen turned to the lens: screen point = `S16B_SCREEN`),
   *  Alpha soft behind it */
  s16b(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [1.42, 1.06, -2.3], look: [1.45, 0.92, -1.0], fov: 32, push: 0.18 }], dof: { blur: 13, focus: S16B_SCREEN } };
  },
  /** 16c (2026): Alpha (glasses) + the teacher at his desk (CLASS.teacherAtHero), from the front-left like s09,
   *  push in; the director then cuts to s16 for the drawer slam */
  s16c(f0: number): CamSuggestion {
    const face = up(H26.card, SEATED_FACE);
    return { cam: [{ f: f0, pos: [0.74, 1.5, -3.6], look: [1.68, 1.1, -1.05], fov: 44, push: 0.35 }], dof: { blur: 8, focus: face } };
  },
  /** 10 (1999 bathroom): slow side pass along the sinks, looking down the row from the stall end (the boys stack in
   *  depth along the mirror strip on the right, the urinals far left) */
  s10(f0: number, len = 66): CamSuggestion {
    return { cam: [{ f: f0, pos: glide([1.45, 1.58, 0.35], [1.1, 1.55, 0.1], f0, len), look: glide([-1.6, 0.98, -1.55], [-1.95, 0.98, -1.4], f0, len), fov: 46 }], dof: { blur: 5, focus: (f: number) => dolly([-0.6, 1.2, -1.0], [-1.3, 1.2, -1.1], f0, f0 + len, ease.inOut)(f) } };
  },
  /** 11 (1999 bathroom): low in front of the trader, slow pull back and down so the crowd grows around him */
  s11(f0: number, len = 72): CamSuggestion {
    const t = BATH.trader;
    return { cam: [{ f: f0, pos: glide([t[0] + 0.15, 0.62, t[2] + 1.0], [t[0] + 0.25, 0.55, t[2] + 1.9], f0, len), look: [t[0], 1.3, t[2] - 0.3], fov: 44 }], dof: { blur: 8, focus: up(t, 1.3) } };
  },
  /** 12 (2007 hall): the camera rides with the gliding girl (just ahead of her, a little low), the shocked teacher
   *  passes on the left; girl at glideAt((f - f0) / len) */
  s12(f0: number, len = 102): CamSuggestion {
    const at = (f: number) => glideAt((f - f0) / len);
    return {
      cam: [{ f: f0, pos: (f: number) => { const p = at(f); return [p[0] - 0.42, 1.12, p[2] + 2.55]; }, look: (f: number) => { const p = at(f); return [p[0] + 0.1, 0.92, p[2] - 2.0]; }, fov: 44 }],
      dof: { blur: 7, focus: (f: number) => up(at(f), 1.2) },
    };
  },
  /** 12 alternative: a fixed low wide down the hall as she comes toward the lens (lockers both sides, the teacher left) */
  s12wide(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.35, 0.95, 0.5], look: [0.0, 1.15, -10], fov: 38, push: 0.12 }], dof: { blur: 4, focus: (f: number) => up(glideAt((f - f0) / 102), 1.2) } };
  },
  /** 17 (2026 cafeteria): slow pass down the hero table from its end (both rows line the frame edges and recede),
   *  then cut to s18. The camera stands past the table end (over the next table's end: keep that table end clear) */
  s17(f0: number, len = 108): CamSuggestion {
    const { x, z } = CAFE.hero;
    return { cam: [{ f: f0, pos: glide([x + 3.05, 1.5, z + 0.16], [x + 2.6, 1.46, z - 0.06], f0, len), look: glide([x - 0.7, 0.84, z - 0.05], [x - 0.9, 0.84, z + 0.02], f0, len), fov: 40 }], dof: { blur: 5, focus: up(cafeSeats()[CAFE_HERO.alpha].card, 1.0) } };
  },
  /** 18 (2026 cafeteria): slow push on Alpha + his neighbour (far side, facing the lens). Cheat: hide the two near-row
   *  kids in front of them (seats 5 6, `CAFE_S18_HIDE`), their stools / trays stay */
  s18(f0: number): CamSuggestion {
    const S = cafeSeats(), a = S[CAFE_HERO.alpha].card, n = S[CAFE_HERO.neighbour].card;
    const mid: V3 = [(a[0] + n[0]) / 2, 1.0, (a[2] + n[2]) / 2];
    return { cam: [{ f: f0, pos: [mid[0] - 0.07, 1.42, mid[2] + 2.55], look: [mid[0] - 0.07, mid[1], mid[2]], fov: 40, push: 0.35 }], dof: { blur: 10, focus: mid } };
  },
};
/** 16b: where the laptop screen's centre sits when the laptop on Alpha's desk is turned toward the lens (board side) */
export const S16B_SCREEN: V3 = [H26.top[0], H26.top[1] + 0.113, H26.top[2] + 0.05];
export { H17 as HERO17_SEAT };
/** s18: the near-row seats hidden for the push on Alpha + neighbour */
export const CAFE_S18_HIDE = [5, 6];
void HALL;
