// Video 08 living room (agent A): who sits where (CAST.md names, cast8 READY 2026-12-10; the old stand-ins stay only as
// fallbacks — a wanted id / pose is used as soon as it exists in extras.js / inkcolor.js).
//   WANTED (CAST.md):  dad62 armchairPaper (requested: seated, newspaper lowered on the lap, stern glance over it — s1 open)
//                      dad62 armchairTalk (2, gesturing, delighted — s4)       teenBoomer sofaFlowers (fresh / wilted — s1, s4)
//                      teenX deskWrite (s1 1986 at the coffee table)         teenMill typeCRT (s1 2002 at the PC)
//                      teenZ bedPhone (s1 2017: on the sofa under a throw, the bed contract on the cushion)
//                      alpha tabletHold (s1 2026 on the sofa)               crush62 stairsWave (s4)
//                      millennial armchairTablet (s16, confused / squint, reading glasses)
import type { V3 } from "../../../../engine/camera";
import type { CrowdPerson, ExtraExpr } from "../../../../engine/crowd";
import { ARMCHAIR_SOLES, COFFEE, PC, SEAT_Y, sofaSoles, pcPt } from "./layout";
import { deskAt, seatedAt, kidAt, xExpr, xId, xOutfit, xPose, hasPose, pts } from "./people";
import type { ExtraPose } from "../../../../engine/crowd";

const LIGHT = { gain: 1.0, tint: "#fff4ea" };

/** HER DAD 1962 in the armchair (stand-in: dad62 sofaSit). `talk` = armchairTalk frame 0/1 */
export const DAD62_POSE = { paper: xPose("armchairPaper", "sofaSit"), talk: xPose("armchairTalk", "sofaSit") };
export function dad62(pose: "paper" | "talk", frame: number, expr: string, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const ps = DAD62_POSE[pose];
  return seatedAt("dad62", "dad1962", ps, frame, ARMCHAIR_SOLES, SEAT_Y, { expr: xExpr(expr, "stern"), ...LIGHT, ...o });
}
/** the Boomer teen on the sofa's left seat (stand-in: kidBoomer sofaSit, a little bigger) */
const TEEN_B = { id: xId("teenBoomer", "kidBoomer"), outfit: xOutfit("teen62", "kid62"), pose: xPose("sofaFlowers", "sofaSit") };
export const teenBoomerReady = hasPose("sofaFlowers");
/** `wilted` = the end-of-the-hour bouquet (cast8: opts.colors.wilted) */
export function teenBoomer(frame: number, expr: string, o: Partial<CrowdPerson> = {}, wilted = false): CrowdPerson {
  const colors = wilted && teenBoomerReady ? ({ wilted: true } as unknown as Record<string, string>) : undefined;
  return seatedAt(TEEN_B.id, TEEN_B.outfit, TEEN_B.pose, frame, sofaSoles(0), SEAT_Y, { expr: xExpr(expr, "worried"), scale: TEEN_B.id === "kidBoomer" ? 1.12 : 1, ...(colors ? { colors } : {}), ...LIGHT, ...o });
}
/** 1986: the Gen X girl writing / folding her note at the coffee table (stand-in: kidX writeHand) */
export function teenX(frame: number, expr: string, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const id = xId("teenX", "kidX"), pose = xPose("deskWrite", "writeHand");
  const at: V3 = [COFFEE.pos[0] + 0.12, COFFEE.top + 0.004, COFFEE.pos[2] - COFFEE.d / 2 - 0.005];
  return deskAt(id, xOutfit("teen86", "kid84"), pose, frame, at, { expr: xExpr(expr, "focus"), scale: id === "kidX" ? 1.1 : 1, ...LIGHT, ...o });
}
/** 2002: the Millennial teen behind the family PC desk (stand-in: kidMill crtSit) */
export function teenMill(frame: number, expr: string, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const id = xId("teenMill", "kidMill"), pose = xPose("typeCRT", "crtSit");
  const at = pcPt([0.04, PC.top + 0.002, -PC.d / 2 - 0.02]);
  return deskAt(id, xOutfit("teen02", "kid02"), pose, frame, at, { expr: xExpr(expr, "focus"), scale: 1, ...LIGHT, ...o });
}
/** 2017: the Gen Z teen BOY curled up on the sofa under a throw, phone up (cast8 bedPhone: bed contract, the soles line =
 *  the cushion top; stand-in: teenA sofaSit + a 3D phone) */
export function teenZ(frame: number, expr: string, o: Partial<CrowdPerson> = {}): CrowdPerson {
  const id = xId("teenZ", "teenA");
  if (hasPose("bedPhone")) {
    const s = sofaSoles(0);
    return kidAt(id, xOutfit("teen17z", "teen17party"), "bedPhone" as ExtraPose, frame, [150, 500], [s[0], SEAT_Y + 0.01, s[2] - 0.05], { expr: xExpr(expr, "hopeful"), colors: { blanket: "#7a8fb0" }, ...LIGHT, ...o });
  }
  return seatedAt(id, xOutfit("teen17z", "teen17party"), "sofaSit" as ExtraPose, frame, sofaSoles(0), SEAT_Y, { expr: xExpr(expr, "dreamy"), ...LIGHT, ...o });
}
/** 1962: HER (crush62) on the stairs, waving (stand-in: girlPony waveBig) */
export const CRUSH_POSE = { wave: xPose("stairsWave", "waveBig"), stand: "stand" as ReturnType<typeof xPose> };
export function crush62(at: V3, frame: number, expr: ExtraExpr | string, pose: "wave" | "stand", o: Partial<CrowdPerson> = {}): CrowdPerson {
  const id = xId("crush62", "girlPony");
  return { id, outfit: xOutfit("teen62g", "kid68"), pose: CRUSH_POSE[pose], frame, expr: xExpr(expr as string, "happy"), pos: at, variant: 0, seed: 4, shadow: 0.5, gain: 0.95, tint: "#fff0e0", ...o };
}
/** HER DAD 2026 = our main-cast Millennial adult (stand-in until `armchairTablet` is READY: the extra dad15 sofaSit) */
export function dad26(expr: string, o: Partial<CrowdPerson> = {}): CrowdPerson {
  return seatedAt(xId("dad26", "dad15"), xOutfit("dad2026", "dad2015"), xPose("armchairTablet", "sofaSit"), 0, ARMCHAIR_SOLES, SEAT_Y, { expr: xExpr(expr, "confused"), ...LIGHT, ...o });
}
/** where the Boomer teen's fist with the bouquet is (until sofaFlowers carries it): his hands, a little toward camera-left */
export function teenBoomerGrip(p: CrowdPerson): V3 {
  const a = pts(p.id, p.pose, p.frame ?? 0), s = p.scale ?? 1, d = a.desk ?? [150, 350], st = a.seat ?? [150, 402];
  return [p.pos[0] - 0.05, p.pos[1] + (st[1] - d[1]) * 0.0046 * s + 0.03, p.pos[2] + 0.13];
}
/** cast8 poses that carry the prop themselves (then the acts drop their stand-in props) */
export const PAPER_READY = hasPose("armchairPaper"), PHONE_READY = hasPose("bedPhone");
