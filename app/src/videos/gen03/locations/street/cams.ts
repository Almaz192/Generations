// Suggested cameras for the street shots (video 03 shotlist: 1, 2, 3, 4, 5, 6, 7, 8, 9, 17, 18, 19). One slow smooth
// move per shot, 9:16 framings, card faces toward the lens. Each builder takes the shot's first frame f0 and length;
// the director re-times / tweaks them. Positions in world metres (street/layout.ts).
import { crane, dolly, CamKey, V3 } from "../../../../engine/camera";
import type { Dof } from "../../../../engine/Stage";
import { STREET } from "./marks";

const key2 = (f0: number, dur: number, A: V3, B: V3, LA: V3, LB: V3, fov = 40, fov1 = fov, C?: V3, push = 0.12): CamKey[] => [
  { f: f0, pos: C ? crane(A, C, B, f0, f0 + dur) : dolly(A, B, f0, f0 + dur), look: dolly(LA, LB, f0, f0 + dur), fov: (f) => fov + (fov1 - fov) * Math.min(1, Math.max(0, (f - f0) / dur)) },
  { f: f0 + dur, dur: 1, pos: B, look: LB, fov: fov1, push },
];
/** the loop frame (shot 1 start = shot 19 end): the lamp head + pigeon at the top, the boy's lit window behind/below */
export const LOOP_FRAME = { pos: [-3.6, 9.3, 17.2] as V3, look: [-2.7, 5.8, 5.5] as V3, fov: 40 };

/** rig overrides for the aerial (shot 4): long shadow box over the far streets, thinner haze */
export const AERIAL_RIG = { shadowSize: 120, target: [12, 0, -120] as V3, fog: ["#e6ae8c", 160, 900] as [string, number, number] };

export const STREET_CAMS = {
  /** 1 (hook, MIXED, sunset): crane down from the lamp + pigeon (2026 window behind) to the kids in the street,
   *  ending on a view down the street (porches 2017 .. 1962 on the right, the lamp in the foreground) */
  s1Crane(f0: number, dur = 78): CamKey[] {
    return key2(f0, dur, LOOP_FRAME.pos, [5.6, 2.0, 16.8], LOOP_FRAME.look, [-12, 1.0, 14.0], 40, 42, [5.0, 7.5, 20.5]);
  },
  /** 2 (hook, MIXED): the porch lineup seen from beyond the hero house: the 2026 dad nearest (shrug readable), the
   *  2017 / 2002 / 1984 / 1962 porches receding; slow truck + pan. (A lateral truck alternative: s2Truck) */
  s2Lineup(f0: number, dur = 70): CamKey[] {
    return key2(f0, dur, [42, 1.9, 11.2], [38.5, 1.8, 11.0], [-30, 1.4, 0.0], [-30, 1.4, 0.6], 26, 25);
  },
  s2Truck(f0: number, dur = 70): CamKey[] {
    return key2(f0, dur, [-60, 2.0, 15.5], [-44, 2.0, 15.5], [-52, 1.8, 1.0], [-36, 1.8, 1.0], 34, 34);
  },
  /** 3 (1962 porch, sunset): low slow push up at dad whistling, the porch ceiling + porch light above him */
  s3Porch(f0: number, dur = 60): CamKey[] {
    const d = STREET.hero.dad62;
    return key2(f0, dur, [d[0] + 1.0, 0.8, 6.7], [d[0] + 0.8, 0.9, 5.7], [d[0] - 0.2, 2.0, d[2]], [d[0] - 0.1, 1.95, d[2]], 40, 38);
  },
  /** 4 (1962 aerial): high over the roofs behind the hero house looking across the parallel streets, descending
   *  toward the far boy on street #3 (fast-ish but smooth; alternative: hold the start and zoom fov 44 -> 14).
   *  Pass rigOverrides AERIAL_RIG to the Street (long fog, big shadow box). */
  s4Aerial(f0: number, dur = 45): CamKey[] {
    const b = STREET.farBoy;
    return key2(f0, dur, [b[0] - 6, 80, b[2] + 150], [b[0] - 1.2, 6.2, b[2] + 11.5], [b[0] + 2, 0, b[2] + 5], [b[0], 0.8, b[2]], 44, 36);
  },
  /** 5 (1962 porch): nearly static, slow push: dad on the porch, the beagle sits at his feet, the boy arrives below */
  s5Porch(f0: number, dur = 33): CamKey[] {
    return [{ f: f0, pos: [1.9, 1.25, 6.2], look: [0.35, 1.15, 2.2], fov: 38, push: 0.25 }];
  },
  /** 6 (1984 dusk): from the girl on her BMX (side) rising to the orange lamp humming on (pigeon on top) */
  s6Rise(f0: number, dur = 90): CamKey[] {
    const g = STREET.jennifers.bmx, top = STREET.lamp.top.e84;
    return key2(f0, dur, [g[0] + 2.6, 1.05, g[2] + 4.2], [g[0] + 2.0, 4.8, g[2] + 4.6], [g[0], 0.95, g[2]], [top[0], top[1] - 0.2, top[2]], 40, 40, [g[0] + 2.6, 2.2, g[2] + 4.6]);
  },
  /** 7 (1984 dusk): kids on the garage roof edge, slow lateral move at roof height from the driveway side */
  s7Roof(f0: number, dur = 50): CamKey[] {
    const s = STREET.hero.garageRoof;
    return key2(f0, dur, [s[0][0] - 1.2, 3.55, 6.6], [s[3][0] + 0.8, 3.55, 6.6], [s[1][0], s[1][1] + 0.4, s[1][2]], [s[2][0], s[2][1] + 0.4, s[2][2]], 36, 36);
  },
  /** 8 (1984 porch, porch light on): slow push-in on mom yelling */
  s8Mom(f0: number, dur = 75): CamKey[] {
    const m = STREET.hero.mom84;
    return [{ f: f0, pos: [m[0] + 0.7, 1.45, 5.6], look: [m[0], 1.95, m[2]], fov: 36, push: 0.3 }];
  },
  /** 9 (1984 dusk): from the girls in the street, a slow crane back + up between the houses across the street to a
   *  wide on all five spots (BMX by the lamp, skates, rope on the sidewalk, garage roof, the tree next door); the girls
   *  run toward the lens (doors across the street) and to the hero / n3 / n5 doors */
  s9Wide(f0: number, dur = 45): CamKey[] {
    return key2(f0, dur, [1.0, 2.4, 21.0], [0.8, 9.5, 36.0], [-0.5, 1.5, 11.0], [-1.0, 2.2, 6.5], 46, 50, [1.0, 6.0, 30]);
  },
  /** 17 (2026 sunset): dad on the lawn, slow pull back revealing the house with the one lit upstairs window */
  s17Pull(f0: number, dur = 90): CamKey[] {
    const d = STREET.hero.dad26;
    return key2(f0, dur, [d[0] + 0.4, 1.6, d[2] + 3.6], [d[0] + 1.2, 2.5, d[2] + 12.5], [d[0], 1.45, d[2]], [d[0] - 2.0, 3.7, d[2] - 4.5], 38, 40);
  },
  /** 18 (2026 lawn): insert framing (phone in the foreground, dad soft behind) */
  s18Insert(f0: number, dur = 48): CamKey[] {
    const d = STREET.hero.dad26;
    return [{ f: f0, pos: [d[0] + 0.35, 1.42, d[2] + 1.6], look: [d[0], 1.35, d[2]], fov: 30, push: 0.15 }];
  },
  /** depth of field for s18Insert: focus on a phone held ~0.45 m from the lens, dad soft behind */
  s18Dof(): Dof { return { blur: 10, focus: 0.45 }; },
  /** 19 (2026): from the lawn up to the boy's window, ending on the loop frame (= shot 1's first frame) */
  s19Rise(f0: number, dur = 36): CamKey[] {
    return key2(f0, dur, [-1.5, 1.4, 12.6], LOOP_FRAME.pos, [-2.3, 4.3, 0], LOOP_FRAME.look, 40, 40, [-1.2, 5.0, 14.0], 0);
  },
  /** lamp close-up (pigeon spot) for any era */
  lampClose(f0: number, top: V3, dur = 40): CamKey[] {
    void dur;
    return [{ f: f0, pos: [top[0] + 3.3, top[1] - 0.35, top[2] + 1.6], look: [top[0], top[1] - 0.3, top[2] - 0.15], fov: 32, push: 0.15 }];
  },
  /** 2017: the hero sodium head in the foreground, the next lamp down the street already white LED */
  lamps17(f0: number): CamKey[] {
    return [{ f: f0, pos: [2.0, 8.75, 12.9], look: [-30, 7.7, 12.4], fov: 34, push: 0.1 }];
  },
};
