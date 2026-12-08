// Video 06, agent C: where a drawn point of a card (hand, head) is in the world, so a 3D prop (the toy) can sit in the hands
// of a billboard card from any camera. Card cell: 300 x 520, soles at y 500, centre x 150; metres per unit = extraMpu.
import * as EXTRAS_MOD from "../../../../../../characters/styles/extras.js";
import type { V3 } from "../../../../engine/camera";
import { extraMpu } from "../../../../engine/crowd";
import type { ExtraId } from "../../../../engine/crowd";

type Anch = { handL: [number, number] | null; handR: [number, number] | null; head: { cx: number; cy: number; r: number }; pelvis: [number, number] | null; pts: Record<string, [number, number] | null> };
const EX = EXTRAS_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => Anch };
const cache = new Map<string, Anch>();
export function anchorsOf(id: string, pose: string, frame = 0): Anch {
  const k = `${id}|${pose}|${frame}`;
  let a = cache.get(k);
  if (!a) { a = EX.extraAnchors(id, pose, frame); cache.set(k, a); }
  return a;
}
/** world point of a cell point p (design units) of a card standing at `card` (soles), seen from camera position `cam` */
export function cardPt(card: V3, cam: V3, p: [number, number], mpu: number, flip = false): V3 {
  const yaw = Math.atan2(cam[0] - card[0], cam[2] - card[2]), dx = (p[0] - 150) * mpu * (flip ? -1 : 1);
  return [card[0] + Math.cos(yaw) * dx, card[1] + (500 - p[1]) * mpu, card[2] - Math.sin(yaw) * dx];
}
/** the same, pulled `toward` metres toward the camera (so a 3D prop is drawn in front of the card) */
export function cardPtFront(card: V3, cam: V3, p: [number, number], mpu: number, toward: number, flip = false): V3 {
  const q = cardPt(card, cam, p, mpu, flip), dx = cam[0] - card[0], dz = cam[2] - card[2], l = Math.hypot(dx, dz) || 1;
  return [q[0] + (dx / l) * toward, q[1], q[2] + (dz / l) * toward];
}
export const mpuOfId = (id: ExtraId) => extraMpu(id);
