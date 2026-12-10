// Video 07 (agent A): the 3D glass clinical thermometer (1962) — a flattened glass prism with a white enamel back
// carrying the printed scale 94..108 °F (big numbers, a red arrow at 98.6), the silver mercury bulb at one end and the
// silver column climbing along the scale to `reading`. Local frame: the bulb at x = 0, the scale runs toward +x
// (LENGTH m), readable from +z, y up. `scale` multiplies everything (b2 uses a "hero" size for the close-up).
//   <GlassThermometer reading={101.5} pos rot scale glow />
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { std } from "../../../gen03/locations/rooms/crt";
import { rbox } from "../../../gen04/locations/props/kit";
import { THERMO_BORE_Y, THERMO_SCALE, thermoScale } from "./draw";

export const THERMO = { length: 0.13, h: 0.013, d: 0.0075, stripX0: 0.014, stripX1: 0.122, stripH: 0.0105 };
const clampR = (r: number) => Math.max(94, Math.min(108, r));
/** local x of a reading on the scale */
export const thermoX = (reading: number) => {
  const u = THERMO_SCALE.u0 + (THERMO_SCALE.u1 - THERMO_SCALE.u0) * ((clampR(reading) - 94) / 14);
  return THERMO.stripX0 + (THERMO.stripX1 - THERMO.stripX0) * u;
};
/** world point of a local thermometer point (pos, rot = Euler XYZ, scale) */
export function thermoPoint(pos: V3, rot: V3, scale: number, local: V3): V3 {
  const v = new THREE.Vector3(...local).multiplyScalar(scale).applyEuler(new THREE.Euler(...rot)).add(new THREE.Vector3(...pos));
  return [v.x, v.y, v.z];
}

export type GlassThermometerProps = { reading: number; pos: V3; rot?: V3; scale?: number; glow?: number; /** cross-section scale vs. the length (a long "held" one stays slim) */ thick?: number };
export const GlassThermometer: React.FC<GlassThermometerProps> = ({ reading, pos, rot = [0, 0, 0], scale = 1, glow = 0, thick = 1 }) => {
  const { length: L, h, d, stripX0, stripX1, stripH } = THERMO;
  const g = useMemo(() => ({
    sleeve: rbox(L - 0.004, h, d, 0.003, 3),
    back: rbox(stripX1 - stripX0 + 0.004, stripH + 0.0015, 0.0012, 0.0005, 1),
    strip: new THREE.PlaneGeometry(stripX1 - stripX0, stripH),
    bulb: new THREE.CapsuleGeometry(0.0032, 0.011, 6, 14),
    col: new THREE.CylinderGeometry(0.0012, 0.0012, 1, 10),
  }), [L, h, d, stripX0, stripX1, stripH]);
  const m = useMemo(() => ({
    glass: new THREE.MeshStandardMaterial({ color: "#eef6fa", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.14, depthWrite: false, emissive: "#ffb070", emissiveIntensity: 0.12 * glow }),
    back: std("#fbf8ee", 0.6),
    strip: new THREE.MeshStandardMaterial({ map: thermoScale(), roughness: 0.6, emissiveMap: thermoScale(), emissive: "#ffffff", emissiveIntensity: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    silver: new THREE.MeshStandardMaterial({ color: "#6e7682", roughness: 0.25, metalness: 0.55, emissive: "#8a929e", emissiveIntensity: 0.35 }),
  }), [glow]);
  const xs = stripX0 - 0.004, xe = thermoX(reading), colY = stripH * (0.5 - THERMO_BORE_Y);
  return (
    <group position={pos} rotation={rot} scale={[scale, scale * thick, scale * thick]}>
      {/* the white enamel back + its printed scale (inked: it carries the outline of the instrument) */}
      <mesh geometry={g.back} material={m.back} position={[(stripX0 + stripX1) / 2, 0, -0.0016]} castShadow />
      <mesh geometry={g.strip} material={m.strip} position={[(stripX0 + stripX1) / 2, 0, -0.0009]} />
      <NoInk>
        {/* mercury bulb + the column */}
        <mesh geometry={g.bulb} material={m.silver} position={[0.0085, 0, 0.0004]} rotation-z={Math.PI / 2} />
        <mesh geometry={g.col} material={m.silver} position={[(xs + xe) / 2, colY, 0.0004]} rotation-z={Math.PI / 2} scale={[1, Math.max(0.001, xe - xs), 1]} />
        {/* the glass prism over it all */}
        <mesh geometry={g.sleeve} material={m.glass} position={[L / 2, 0, 0]} renderOrder={2} />
      </NoInk>
    </group>
  );
};
