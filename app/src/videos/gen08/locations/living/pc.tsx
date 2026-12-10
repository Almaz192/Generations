// Video 08 living room (agent A): the 2002 FAMILY PC CORNER — a honey-oak computer desk standing in the sofa's place,
// a beige CRT monitor (screen toward -z = the teen who sits behind the desk facing the room, video 05's lab convention:
// the camera sees the monitor's back), a beige tower, keyboard + mouse pad, two little speakers, an external modem
// with blinking lights + the grey phone cord to the wall, a CD spindle. Built in code (video 05 lab monitor maths).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NoInk } from "../../../gen01/locations/house/kit";
import { useSoft } from "./soft";
import { PC } from "./layout";

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** local x of the monitor (screen-left of the teen so his face stays clear), and the screen glow colour */
export const PC_MON_X = -0.24;
export const PcCorner: React.FC<{ f?: number; on?: number }> = ({ f = 0, on = 1 }) => {
  const wood = useSoft("wood", "#c08a52", 1.2, 0.6, 0.55);
  const g = useMemo(() => {
    const back = new THREE.CylinderGeometry(0.12, 0.22, 0.32, 4, 1, false, Math.PI / 4); back.rotateX(Math.PI / 2); back.scale(1, 0.92, 1);
    return { back, bezel: new RoundedBoxGeometry(0.38, 0.35, 0.05, 3, 0.018), foot: new RoundedBoxGeometry(0.22, 0.02, 0.18, 2, 0.008), tower: new RoundedBoxGeometry(0.19, 0.42, 0.44, 2, 0.01), spk: new RoundedBoxGeometry(0.08, 0.16, 0.09, 2, 0.01), modem: new RoundedBoxGeometry(0.17, 0.035, 0.13, 2, 0.008) };
  }, []);
  const m = useMemo(() => ({
    beige: std("#d9d0b9", 0.55), beige2: std("#d3c7a8", 0.58), dark: std("#141416", 0.35), keys: std("#e6dfcc", 0.6), pad: std("#25355a", 0.85), cord: std("#9a9a96", 0.6), cd: std("#d8dce4", 0.2, 0.6),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color("#a8c8ff").multiplyScalar(1.3 * on), toneMapped: false }),
    led: [new THREE.MeshBasicMaterial({ color: new THREE.Color("#5aff7a").multiplyScalar(2), toneMapped: false }), new THREE.MeshBasicMaterial({ color: new THREE.Color("#1a2a1a"), toneMapped: false })],
  }), [on]);
  if (!wood) return null;
  const T = PC.top, w = PC.w, d = PC.d;
  const blink = (k: number) => ((Math.floor(f / 3) * 7 + k * 5) % 11) < 6 ? 0 : 1;
  return (
    <group position={PC.pos} rotation-y={PC.rotY}>
      {/* the desk: top, two panel ends, a modesty panel on the camera side (+z), a keyboard tray look */}
      <mesh material={wood} position-y={T - 0.015} castShadow receiveShadow><boxGeometry args={[w, 0.03, d]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={wood} position={[s * (w / 2 - 0.015), (T - 0.03) / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.03, T - 0.03, d - 0.02]} /></mesh>)}
      <mesh material={wood} position={[0, T - 0.03 - 0.22, d / 2 - 0.03]} castShadow receiveShadow><boxGeometry args={[w - 0.06, 0.44, 0.018]} /></mesh>
      {/* monitor: screen toward -z (the teen) */}
      <group position={[PC_MON_X, T, 0.04]}>
        <mesh geometry={g.foot} material={m.beige} position-y={0.01} castShadow />
        <mesh material={m.beige} position-y={0.035}><boxGeometry args={[0.09, 0.03, 0.09]} /></mesh>
        <mesh geometry={g.bezel} material={m.beige} position={[0, 0.23, -0.1]} castShadow receiveShadow />
        <mesh geometry={g.back} material={m.beige2} position={[0, 0.235, 0.07]} castShadow receiveShadow />
        <NoInk><mesh material={m.glow} position={[0, 0.235, -0.127]} rotation-y={Math.PI}><planeGeometry args={[0.31, 0.25]} /></mesh></NoInk>
      </group>
      {/* keyboard (toward the teen), mouse pad + mouse */}
      <mesh material={m.keys} position={[-0.06, T + 0.013, -0.17]} rotation-y={0.05} castShadow><boxGeometry args={[0.44, 0.025, 0.16]} /></mesh>
      <mesh material={m.pad} position={[0.27, T + 0.002, -0.16]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.2, 0.17]} /></mesh>
      {/* speakers, the modem (blinking), a CD spindle */}
      {[-0.46, 0.0].map((x, i) => <mesh key={i} geometry={g.spk} material={m.beige} position={[x, T + 0.08, 0.06]} castShadow />)}
      <group position={[0.3, T, 0.1]}>
        <mesh geometry={g.modem} material={m.dark} position-y={0.018} castShadow />
        {[0, 1, 2, 3].map((k) => <mesh key={k} material={m.led[blink(k)]} position={[-0.05 + k * 0.03, 0.03, -0.066]}><boxGeometry args={[0.012, 0.008, 0.004]} /></mesh>)}
      </group>
      <group position={[0.42, T, -0.05]}>
        <mesh material={m.dark} position-y={0.004}><cylinderGeometry args={[0.065, 0.065, 0.008, 20]} /></mesh>
        <mesh material={m.cd} position-y={0.03}><cylinderGeometry args={[0.06, 0.06, 0.045, 24]} /></mesh>
      </group>
      {/* the tower under the desk (right) + the phone cord from the modem down to the floor */}
      <mesh geometry={g.tower} material={m.beige} position={[0.3, 0.215, -0.02]} castShadow receiveShadow />
      <mesh material={m.cord} position={[0.42, T / 2, 0.14]}><boxGeometry args={[0.012, T, 0.012]} /></mesh>
    </group>
  );
};
