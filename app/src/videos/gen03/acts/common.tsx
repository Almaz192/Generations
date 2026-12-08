// Video 03 edit: helpers shared by the acts.
import React from "react";
import { AbsoluteFill } from "remotion";
import type { Shot } from "../../../engine/Stage";
import { LookRig } from "../../../engine/rig";
import { Crowd, CrowdPerson } from "../../../engine/crowd";
import { HAND } from "../../../engine/fonts";
import type { V3 } from "../../../engine/camera";

export const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** smootherstep 0..1 between frames f0 and f1 */
export const ramp = (f: number, f0: number, f1: number) => { const x = clamp01((f - f0) / Math.max(1, f1 - f0)); return x * x * x * (x * (6 * x - 15) + 10); };
/** position along a polyline (equal time per segment length) for u 0..1 */
export function along(path: V3[], u: number): V3 {
  const segs = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[2] - path[i][2]));
  const tot = segs.reduce((a, b) => a + b, 0);
  let d = clamp01(u) * tot;
  for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) return lerp3(path[i], path[i + 1], segs[i] ? Math.min(1, d / segs[i]) : 1); d -= segs[i]; }
  return path[path.length - 1];
}
/** keyed value at frame f: [[frame, value], ...] sorted */
export function keyAt<T>(f: number, keys: [number, T][]): T {
  let v = keys[0][1];
  for (const [k, x] of keys) if (f >= k) v = x;
  return v;
}

/** a few extras (kids / era adults) as cards: the crowd engine with everyone near (own high-res textures) */
export const People: React.FC<{ people: CrowdPerson[]; shadow?: number }> = ({ people, shadow = 0.7 }) => (
  <Crowd people={people} maxNear={Math.max(4, people.length)} shadow={shadow} cull={false} />
);

/** a stand-in shot for a part of the edit that is not built yet (a flat colour + a label) */
export function placeholderShot(id: string, from: number, to: number, label: string, bg = "#3a3340"): Shot {
  return {
    id, from, to, look: "day", ink: false, bloom: 0,
    cam: [{ f: from, pos: [0, 1, 5], look: [0, 1, 0], fov: 40 }],
    scene: () => <LookRig look="day" bg={bg} />,
    overlay: () => (
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
        <div style={{ fontFamily: HAND, fontSize: 64, color: "#f3e5c8", textAlign: "center", lineHeight: 1.2 }}>{label}</div>
      </AbsoluteFill>
    ),
  };
}
