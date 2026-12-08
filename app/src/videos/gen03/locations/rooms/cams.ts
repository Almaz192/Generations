// Suggested cameras for the interiors of video 03 (absolute-frame CamKey lists + depth of field), one slow smooth move
// per shot, 9:16, faces readable, a foreground object for depth where the room allows. The director sets the final
// timing; every builder takes the shot's first frame f0 (and its length where the move needs an end).
import type { CamKey, V3 } from "../../../../engine/camera";
import { dolly, ease } from "../../../../engine/camera";
import type { Dof } from "../../../../engine/Stage";
import { B17, K02, R02, R17 } from "./layout";

const face = (p: V3, up: number): V3 => [p[0], p[1] + up, p[2]];
export type CamSuggestion = { cam: CamKey[]; dof: Dof };

export const ROOM_CAMS = {
  /** 10a: low beside the CRT (its light comes from the lens side), the boys on the carpet lit by the game, couch +
   *  dusk window behind, the brick phone at the bottom; slow push */
  s10a(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [-0.62, 1.02, 1.9], look: [0.2, 0.5, -0.3], fov: 50, push: 0.25 }], dof: { blur: 7, focus: face(R02.boy, 0.62) } };
  },
  /** 10a alternative: over the top of the TV (its dark back in the lower frame), the boys' faces in the screen glow */
  s10aOverTV(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.2, 1.52, 2.62], look: [0.12, 0.55, 0.05], fov: 42, push: 0.22 }], dof: { blur: 8, focus: face(R02.boy, 0.6) } };
  },
  /** 10a cutaway: low between the boys' spots, the CRT with the game filling the frame (cards hidden in this one) */
  s10aScreen(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.3, 0.72, 0.62], look: [0.15, 0.86, 1.86], fov: 40, push: 0.3 }], dof: { blur: 6, focus: R02.screen } };
  },
  /** 11: macro on the carpet, the phone close in the lower frame, the boy soft behind (insert placeholder framing) */
  s11(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.75, 0.24, 0.62], look: [0.02, 0.25, 0.3], fov: 50, push: 0.15 }], dof: { blur: 14, focus: [R02.phoneSpot[0], 0.03, R02.phoneSpot[2]] } };
  },
  /** 12: same low angle; focus pulls from the phone to the boy's face over `pull` frames from f0 + 4, the doorway he
   *  bolts through is back-left in frame */
  s12(f0: number, pull = 10): CamSuggestion {
    const P: V3 = [R02.phoneSpot[0], 0.03, R02.phoneSpot[2]], F = face(R02.boy, 0.62);
    return {
      cam: [{ f: f0, pos: [0.75, 0.26, 0.62], look: [-0.04, 0.34, 0.26], fov: 50, push: 0.12 }],
      dof: { blur: 13, focus: (f: number) => dolly(P, F, f0 + 4, f0 + 4 + pull, ease.inOut)(f) },
    };
  },
  /** 10b: mom behind the peninsula, the dock + mail in the soft foreground, fridge left, dusk window behind; push */
  s10b(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.4, 1.45, 1.25], look: [0.85, 1.22, -1.3], fov: 42, push: 0.3 }], dof: { blur: 9, focus: face(K02.mom, 1.45) } };
  },
  /** 13: over her shoulder from behind the sofa onto the phone in her hands (the room soft beyond); mom's card is NOT
   *  drawn from the back: the phone agent's hand + phone sit at R17.phoneHold */
  s13ots(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: R17.ots, look: [0.12, 0.98, 0.6], fov: 36, push: 0.3 }], dof: { blur: 13, focus: R17.phoneHold } };
  },
  /** 13 alternative / 16: front 3/4 on mom on the sofa, the floor lamp beside her (key), coffee table + mug in the
   *  soft foreground; slow push toward her face */
  s16(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.62, 1.05, 1.55], look: [-0.06, 1.0, -0.78], fov: 36, push: 0.35 }], dof: { blur: 10, focus: face(R17.mom, 0.62) } };
  },
  /** 13 wide: the room with her on the sofa (lamp, window, TV off on the front wall behind the lens) */
  s13wide(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [1.15, 1.35, 2.3], look: [-0.15, 0.85, -0.85], fov: 44, push: 0.2 }], dof: { blur: 5, focus: face(R17.mom, 0.6) } };
  },
  /** 14a: the friend's bedroom, the two girls by the bed, fairy lights + posters behind; push */
  s14a(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.15, 1.35, 2.9], look: [1.55, 0.85, -0.6], fov: 44, push: 0.3 }], dof: { blur: 7, focus: face(B17.hider, 1.35) } };
  },
};
