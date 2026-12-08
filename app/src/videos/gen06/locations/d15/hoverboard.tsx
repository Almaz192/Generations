// Video 06, 2015 (agent D): our own plain hoverboard (self-balancing board: two wheels with covers, two foot pads, a
// narrow neck, a soft LED glow). Local frame: the board lies along x (wheels at x = +-0.265, axle along x), z across,
// resting on the floor at y = 0; the foot pads' top surface is at HB.top. No logos. `spin` = wheel angle (rad).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../../../engine/camera";
import { NOINK } from "../../../../engine/ink";
import { paintTex, BR, DISPLAY } from "../../../gen01/paint";

const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);
export const HB = {
  len: 0.64, wheelR: 0.085, wheelX: 0.262, top: 0.158,
  /** the pads (where the feet go), centres along x */
  padX: 0.15,
};

const hubTex = (col: string, key: string) => paintTex(`g06-hub-${key}`, 256, 256, (g) => {
  g.fillStyle = "#1c1b20"; g.fillRect(0, 0, 256, 256);
  g.save(); g.translate(128, 128);
  // tread notches around the rim, a coloured hub with five slots, a dab bolt in the middle
  for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * Math.PI * 2); g.fillStyle = "#2c2b32"; g.fillRect(-9, -128, 18, 22); g.restore(); }
  g.fillStyle = col; g.beginPath(); g.arc(0, 0, 84, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#1c1b20";
  for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * Math.PI * 2 + 0.3); g.beginPath(); g.ellipse(0, -48, 15, 27, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  g.fillStyle = "#e9e6ee"; g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill();
  g.restore();
  BR.stroke(g, [[40, 128], [60, 92], [92, 62]], { w: 7, seed: 4, color: "#ffffff", taper: [0.1, 0.5] }); // a streak of shine
  void DISPLAY;
});

export type HoverboardProps = {
  pos?: V3; rotY?: number; rot?: V3;
  spin?: number;              // wheel rotation (rad)
  glow?: number;              // LED ring brightness 0..1 (default 0.55)
  glowColor?: string;
  body?: string; hub?: string;
  /** the board under a rider (kept tilted: pitch about x (nose up/down) and roll about z) */
  tilt?: [number, number];
  light?: boolean;            // add its own small point light
};

export const Hoverboard: React.FC<HoverboardProps> = ({ pos = [0, 0, 0], rotY = 0, rot, spin = 0, glow = 0.55, glowColor = "#53e2ff", body = "#e8ebf2", hub = "#f06ab0", tilt = [0, 0], light = false }) => {
  const g = useMemo(() => ({
    tire: new THREE.CylinderGeometry(HB.wheelR, HB.wheelR, 0.06, 40),
    cap: new THREE.CircleGeometry(HB.wheelR * 0.985, 40),
    pad: new RoundedBoxGeometry(0.235, 0.034, 0.215, 3, 0.012),
    deck: new RoundedBoxGeometry(0.25, 0.07, 0.19, 3, 0.03),
    neck: new RoundedBoxGeometry(0.2, 0.05, 0.1, 3, 0.02),
    fender: new THREE.CylinderGeometry(HB.wheelR + 0.018, HB.wheelR + 0.018, 0.052, 36, 1, true, -Math.PI * 0.56, Math.PI * 1.12),
    ring: new THREE.TorusGeometry(HB.wheelR + 0.024, 0.0045, 6, 40, Math.PI * 1.12),
    treadGrip: new THREE.BoxGeometry(0.17, 0.0016, 0.012),
  }), []);
  const m = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: body, roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide }),
    pad: new THREE.MeshStandardMaterial({ color: "#17171b", roughness: 0.9 }),
    tire: new THREE.MeshStandardMaterial({ color: "#1c1b20", roughness: 0.85 }),
    cap: new THREE.MeshStandardMaterial({ map: hubTex(hub, hub), roughness: 0.6 }),
    led: new THREE.MeshStandardMaterial({ color: "#000", emissive: glowColor, emissiveIntensity: 3.2 * glow, roughness: 1 }),
    grip: new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 1 }),
  }), [body, hub, glowColor, glow]);
  return (
    <group position={pos} rotation={rot ?? [0, rotY, 0]}>
      <group rotation={[tilt[0], 0, tilt[1]]}>
        {/* neck + two decks */}
        <mesh geometry={g.neck} material={m.body} position={[0, 0.1, 0]} castShadow receiveShadow />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * HB.padX, 0, 0]}>
            <mesh geometry={g.deck} material={m.body} position={[0, 0.115, 0]} castShadow receiveShadow />
            <mesh geometry={g.pad} material={m.pad} position={[0, HB.top - 0.017, 0]} castShadow receiveShadow />
            {[-0.06, 0, 0.06].map((z) => <mesh key={z} geometry={g.treadGrip} material={m.grip} position={[0, HB.top + 0.0008, z]} />)}
          </group>
        ))}
        {/* wheels: tire + painted hub caps on both sides, a fender over each, an LED arc on it */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * HB.wheelX, HB.wheelR, 0]}>
            <group rotation={[0, 0, Math.PI / 2]}>
              <group rotation={[0, spin * s, 0]}>
                <mesh geometry={g.tire} material={m.tire} castShadow receiveShadow />
                {[-1, 1].map((e) => <mesh key={e} geometry={g.cap} material={m.cap} position={[0, e * 0.0305, 0]} rotation={[e * Math.PI / 2 * -1, 0, 0]} />)}
              </group>
            </group>
            <group rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]}>
              <mesh geometry={g.fender} material={m.body} rotation={[0, 0, 0]} scale={[1, 1.0, 1]} castShadow />
            </group>
            <group rotation={[0, Math.PI / 2, 0]}>
              <mesh layers={NOINK_L} geometry={g.ring} material={m.led} position={[0, 0, s * 0.036]} />
              <mesh layers={NOINK_L} geometry={g.ring} material={m.led} position={[0, 0, -s * 0.036]} />
            </group>
          </group>
        ))}
        {light ? <pointLight position={[0, 0.12, 0]} color={glowColor} intensity={0.25 * glow} distance={1.6} decay={2} /> : null}
      </group>
    </group>
  );
};
