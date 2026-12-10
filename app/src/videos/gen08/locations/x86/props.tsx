// Video 08 / 1986: small 3D props for the class shots: reading glasses for the teacher, a blush for the boy's cheeks,
// and the world position of a point drawn on a card (head, hands) so 3D props can sit exactly on the 2D characters.
import React, { useMemo } from "react";
import * as THREE from "three";
import * as EX_MOD from "../../../../../../characters/styles/extras.js";
import type { V3 } from "../../../../engine/camera";
import { MPU } from "../../../../engine/cast";
import { NoInk } from "../../../gen01/locations/house/kit";

type Anch = { handL: [number, number] | null; handR: [number, number] | null; head: { cx: number; cy: number; r: number }; pts: Record<string, [number, number] | null> };
const EXA = EX_MOD as unknown as { extraAnchors: (id: string, pose?: string, frame?: number) => Anch };

/** world point of a cell point (x, y in the 300 x 520 design cell) of a card at `pos` (soles) seen from `cam` */
export function cellWorld(cx: number, cy: number, pos: V3, cam: V3, o: { scale?: number; flip?: boolean } = {}): V3 {
  const k = MPU * (o.scale ?? 1), yaw = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]), dx = (cx - 150) * k * (o.flip ? -1 : 1);
  return [pos[0] + Math.cos(yaw) * dx, pos[1] + (500 - cy) * k, pos[2] - Math.sin(yaw) * dx];
}
export const anchorsOf = (id: string, pose: string, frame = 0) => EXA.extraAnchors(id, pose, frame);
/** the card's head: centre (world) and radius (m) */
export function headWorld(id: string, pose: string, frame: number, pos: V3, cam: V3, o: { scale?: number; flip?: boolean } = {}): { c: V3; r: number } {
  const a = anchorsOf(id, pose, frame).head;
  return { c: cellWorld(a.cx, a.cy, pos, cam, o), r: a.r * MPU * (o.scale ?? 1) };
}
/** the card's hands' midpoint (world) */
export function handsWorld(id: string, pose: string, frame: number, pos: V3, cam: V3, o: { scale?: number; flip?: boolean } = {}): V3 {
  const a = anchorsOf(id, pose, frame), l = a.handL ?? [120, 360], r = a.handR ?? [180, 360];
  return cellWorld((l[0] + r[0]) / 2, (l[1] + r[1]) / 2, pos, cam, o);
}

const yawTo = (pos: V3, cam: V3) => Math.atan2(cam[0] - pos[0], cam[2] - pos[2]);

/** two reading glasses on the card's nose: thin rings + a bridge + temples, in front of the card plane */
export const Glasses: React.FC<{ head: { c: V3; r: number }; cam: V3; tilt?: number }> = ({ head, cam, tilt = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b2b32", roughness: 0.4, metalness: 0.2 }), []);
  const lens = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }), []);
  const yaw = yawTo(head.c, cam), r = head.r;
  return (
    <group position={[head.c[0], head.c[1] - r * 0.02, head.c[2] - 0.02]} rotation={[0, yaw, tilt]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * r * 0.44, 0, 0]}>
          <mesh material={m}><torusGeometry args={[r * 0.3, r * 0.028, 8, 28]} /></mesh>
          <NoInk><mesh material={lens}><circleGeometry args={[r * 0.3, 24]} /></mesh></NoInk>
        </group>
      ))}
      <mesh material={m} position={[0, r * 0.06, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[r * 0.026, r * 0.026, r * 0.2, 6]} /></mesh>
    </group>
  );
};

/** a soft red flush on both cheeks (a radial-gradient disc, no outline) that grows with `amount` 0..1 */
export const Blush: React.FC<{ head: { c: V3; r: number }; cam: V3; amount: number; tint?: string }> = ({ head, cam, amount, tint = "255,70,70" }) => {
  const mat = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, `rgba(${tint},0.85)`); gr.addColorStop(0.55, `rgba(${tint},0.5)`); gr.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  }, [tint]);
  if (amount <= 0.01) return null;
  const yaw = yawTo(head.c, cam), r = head.r;
  return (
    <NoInk>
      <group position={[head.c[0], head.c[1], head.c[2] - 0.015]} rotation={[0, yaw, 0]}>
        {[-1, 1].map((s) => (
          <mesh key={s} material={mat} position={[s * r * 0.58, -r * 0.3, 0]} scale={amount}><planeGeometry args={[r * 0.78, r * 0.62]} /></mesh>
        ))}
        <mesh material={mat} position={[0, -r * 0.12, 0]} scale={amount * 0.85}><planeGeometry args={[r * 0.7, r * 0.4]} /></mesh>
      </group>
    </NoInk>
  );
};
