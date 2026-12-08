// Suggested cameras for the backyard party (absolute-frame keys + depth of field); one slow move per shot, 9:16.
import type { V3 } from "../../../../engine/camera";
import { dolly, ease } from "../../../../engine/camera";
import type { CamSuggestion } from "../rooms/cams";
import { PARTY17 } from "./layout";

const face = (p: V3, up: number): V3 => [p[0], p[1] + up, p[2]];

export const PARTY_CAMS17 = {
  /** 14b: inside the yard, looking back at the side gate by the house corner as the two girls walk in toward the lens;
   *  a slow lateral track; string lights overhead, the lit back of the house on the right, guests on the patio */
  s14b(f0: number, len = 36): CamSuggestion {
    const end = PARTY17.arriveA[1];
    return {
      cam: [{ f: f0, pos: dolly([-6.2, 1.45, -0.3], [-5.7, 1.45, -0.1], f0, f0 + len, ease.inOut), look: dolly([-7.45, 1.3, -6.2], [-7.1, 1.3, -6.2], f0, f0 + len, ease.inOut), fov: 46 }],
      dof: { blur: 5, focus: face(end, 1.3) },
    };
  },
  /** 14b alternative: wide over the party from the back corner (fence side), slow track along the lights */
  s14bWide(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [6.4, 2.4, 10.6], look: [-2.0, 1.2, 0.5], fov: 44, track: [-0.012, 0, 0] }], dof: { blur: 3, focus: [-1, 1.2, 2] } };
  },
  /** 15: low in front of the dancing girl filming herself, crowd + string lights + the lit house behind; slow push */
  s15(f0: number): CamSuggestion {
    return { cam: [{ f: f0, pos: [0.05, 1.3, 8.1], look: [-0.42, 1.42, 4.4], fov: 42, push: 0.3 }], dof: { blur: 9, focus: face(PARTY17.dancer, 1.35) } };
  },
};
