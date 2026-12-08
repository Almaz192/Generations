// L3 EUROPE WALL MAP (video 02): a classroom roll-down map of Europe on wooden rails, hung on a wall from a cord or
// standing on a wooden easel. Outlines from Natural Earth 1:110m (public domain), painted with the brush kit in muted
// vintage colours, names in HAND; one country can be highlighted; a giant hand-drawn red arrow draws itself onto the
// target (`arrow` 0..1: shaft 0 -> 0.78, head 0.78 -> 1). Neutral and comedic: no symbols of any army.
// `pos` = centre of the paper; the map faces +z (local); `width` = paper width in m (height = width x 1.008).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../engine/context";
import { usePBR } from "../../../engine/assets";
import { canvasTexture } from "../../../engine/texcache";
import type { V3 } from "../../../engine/camera";
import { mapPaperTex, arrowPath, drawArrow, MAP_PAPER } from "./wh/mapdraw";
import { projectLonLat } from "./wh/europe110";
import { std } from "./wh/kit";

export { MAP_PAPER } from "./wh/mapdraw";
const TARGETS: Record<string, [number, number]> = { germany: [10.2, 51.0], france: [2.4, 46.6], poland: [19.3, 52.1], italy: [12.4, 43.0], spain: [-3.6, 40.2], uk: [-1.8, 53.0] };

export type EuropeMapProps = {
  highlight?: string | null;      // "germany" (default) / an ADM0_A3 id / null
  arrow?: number;                 // 0..1 the arrow draws itself
  arrowTo?: [number, number];     // target lon / lat (default: the highlighted country's centre)
  arrowFrom?: [number, number];   // start lon / lat (default: the Atlantic off Spain)
  pos?: V3; rotY?: number; width?: number;
  mount?: "wall" | "easel";
  sway?: number;                  // small swing of the hanging map (radians), e.g. after a slam
};

/** paper-local point (m, x right, y up from the centre) of lon / lat on a map of `width` */
export function mapLocal(lon: number, lat: number, width = 1.6): [number, number] {
  const [x, y] = projectLonLat(lon, lat), s = width / MAP_PAPER.w;
  return [(MAP_PAPER.mx + x - MAP_PAPER.w / 2) * s, (MAP_PAPER.h / 2 - MAP_PAPER.my - y) * s];
}
/** world point of lon / lat on a map placed at pos / rotY (for a camera look or a pointer) */
export function mapWorld(lon: number, lat: number, { pos = [0, 1.6, 0] as V3, rotY = 0, width = 1.6 } = {}): V3 {
  const [lx, ly] = mapLocal(lon, lat, width);
  return [pos[0] + lx * Math.cos(rotY) + 0.02 * Math.sin(rotY), pos[1] + ly, pos[2] - lx * Math.sin(rotY) + 0.02 * Math.cos(rotY)];
}

export const EuropeMap: React.FC<EuropeMapProps> = ({ highlight = "germany", arrow = 0, arrowTo, arrowFrom, pos = [0, 1.6, 0], rotY = 0, width = 1.6, mount = "wall", sway = 0 }) => {
  const { f } = useStage();
  const W = width, H = (width * MAP_PAPER.h) / MAP_PAPER.w;
  const target = arrowTo ?? TARGETS[(highlight ?? "germany").toLowerCase()] ?? TARGETS.germany;
  const a = Math.round(Math.min(1, Math.max(0, arrow)) * 72) / 72;
  const path = useMemo(() => arrowPath(target, arrowFrom), [target[0], target[1], arrowFrom?.[0], arrowFrom?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const k = 1.2;
  const arrowTex = a > 0 ? canvasTexture(`map-arrow|${target}|${arrowFrom}|${a}`, Math.round(MAP_PAPER.w * k), Math.round(MAP_PAPER.h * k), k, f, (g) => { g.clearRect(0, 0, MAP_PAPER.w, MAP_PAPER.h); drawArrow(g, a, path); }) : null;
  const wood = usePBR({ albedo: "textures/dark_wood/color.jpg", normal: "textures/dark_wood/normal_gl.jpg", arm: "textures/dark_wood/arm.jpg", repeat: [2, 0.3], metalness: 0 });
  useMemo(() => { wood?.color.setRGB(1.3, 1.05, 0.85); }, [wood]);
  const m = useMemo(() => ({
    paper: new THREE.MeshStandardMaterial({ map: mapPaperTex(highlight), roughness: 0.75, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: mapPaperTex(highlight), emissiveIntensity: 0.12 }),
    arrow: new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: "#ffffff", emissiveIntensity: 0.12 }),
    cord: std("#3a2a1a", 0.9), brass: std("#c9a24c", 0.3, 1),
  }), [highlight]);
  if (arrowTex && m.arrow.map !== arrowTex) { if (!m.arrow.map) m.arrow.needsUpdate = true; m.arrow.map = arrowTex; m.arrow.emissiveMap = arrowTex; }
  // paper with a slight curl (bulges toward the viewer near the rails)
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, 4, 24), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const v = P.getY(i) / H + 0.5; P.setZ(i, 0.012 * Math.sin(v * Math.PI * 3) * (1 - Math.abs(v - 0.5)) + 0.02 * Math.exp(-(((v - 0.03) / 0.05) ** 2))); }
    g.computeVertexNormals();
    return g;
  }, [W, H]);
  const railR = 0.022 * (W / 1.6);
  const rail = useMemo(() => new THREE.CylinderGeometry(railR, railR, W + 0.12, 16).rotateZ(Math.PI / 2), [railR, W]);
  const cap = useMemo(() => new THREE.SphereGeometry(railR * 1.5, 12, 8), [railR]);
  if (!wood) return null;
  const hookY = H / 2 + 0.32 * (W / 1.6);
  return (
    <group position={pos} rotation-y={rotY}>
      <group rotation-z={sway} position-y={mount === "wall" ? hookY : 0}>
        <group position-y={mount === "wall" ? -hookY : 0}>
          <mesh geometry={geo} material={m.paper} castShadow receiveShadow />
          {arrowTex ? <mesh geometry={geo} material={m.arrow} position-z={0.002} renderOrder={2} /> : null}
          {[H / 2 + railR * 0.6, -H / 2 - railR * 0.6].map((y) => <mesh key={y} geometry={rail} material={wood} position={[0, y, 0.02]} castShadow />)}
          {[H / 2 + railR * 0.6, -H / 2 - railR * 0.6].flatMap((y) => [-1, 1].map((s) => <mesh key={`${y}${s}`} geometry={cap} material={m.brass} position={[s * (W / 2 + 0.07), y, 0.02]} />))}
          {mount === "wall" ? <>
            {[-1, 1].map((s) => {
              const x0 = s * W * 0.38, y0 = H / 2 + railR, L = Math.hypot(x0, hookY - y0), ang = Math.atan2(-x0, hookY - y0);
              return <mesh key={s} material={m.cord} position={[x0 / 2, (y0 + hookY) / 2, 0.02]} rotation-z={ang}><cylinderGeometry args={[0.004, 0.004, L, 5]} /></mesh>;
            })}
            <mesh material={m.brass} position={[0, hookY, 0.0]}><sphereGeometry args={[0.018, 10, 8]} /></mesh>
          </> : null}
        </group>
      </group>
      {mount === "easel" ? <Easel W={W} H={H} y={pos[1]} wood={wood} /> : null}
    </group>
  );
};

/** a wooden easel under the map: two front legs, one back leg, a ledge under the bottom rail */
const Easel: React.FC<{ W: number; H: number; y: number; wood: THREE.Material }> = ({ W, H, y, wood }) => {
  const top = H / 2 + 0.25, foot = -y, len = top - foot + 0.05;
  const legs: { x: number; z: number; tilt: number; lean: number }[] = [{ x: -W * 0.36, z: -0.02, tilt: 0.06, lean: 0 }, { x: W * 0.36, z: -0.02, tilt: -0.06, lean: 0 }];
  return (
    <group>
      {legs.map((l, i) => <mesh key={i} material={wood} position={[l.x, (top + foot) / 2, l.z - 0.04]} rotation={[0.08, 0, l.tilt]} castShadow><boxGeometry args={[0.05, len, 0.04]} /></mesh>)}
      <mesh material={wood} position={[0, (top + foot) / 2 - 0.1, -0.42]} rotation-x={-0.38} castShadow><boxGeometry args={[0.05, len, 0.04]} /></mesh>
      <mesh material={wood} position={[0, -H / 2 - 0.07, 0.05]} castShadow><boxGeometry args={[W * 0.95, 0.04, 0.12]} /></mesh>
    </group>
  );
};
