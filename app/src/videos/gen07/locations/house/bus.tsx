// Video 07 (agent B): the yellow school bus at the curb (b4, 1962 conventional bus with a hood), built in code, no
// make / logo. Local frame like gen03 cars: x = length (front +x), y up, z = width; origin = ground under the middle.
// The passenger door is on the RIGHT side of the bus (z = +W/2 when the front points +x), the stop sign arm on the left (-z).
// Lettering "SCHOOL BUS" is drawn with the brush kit's display font (own text, no brand).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BR, DISPLAY, paintTex } from "../../../gen01/paint";
import { std, paint, glow, V3 } from "../../../gen03/locations/street/kit";

const L = 8.6, W = 2.4;             // overall length (without bumpers) / width
const BODY_X0 = -4.3, BODY_X1 = 2.0; // the box body (rear .. cab front)
const FLOOR = 0.62, SILL = 1.42, BELT = 2.26, ROOF = 2.7;
export const BUS = { L, W, doorX: 0.95, doorW: 0.9, step: 0.38, roof: ROOF };

const YELLOW = "#f3b60a", BLACK = "#17181a";
const lettering = () => paintTex("g07-bus-lettering", 1024, 160, (g) => {
  g.clearRect(0, 0, 1024, 160);
  g.fillStyle = YELLOW; g.fillRect(0, 0, 1024, 160);
  g.fillStyle = BLACK; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `110px "${DISPLAY}"`; g.fillText("SCHOOL BUS", 512, 84);
  BR.stroke(g, [[40, 148], [984, 150]], { w: 4, seed: 4, color: BLACK });
});
const numberTex = () => paintTex("g07-bus-number", 256, 256, (g) => {
  g.fillStyle = YELLOW; g.fillRect(0, 0, 256, 256);
  g.fillStyle = BLACK; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `150px "${DISPLAY}"`; g.fillText("12", 128, 138);
});
const stopTex = () => paintTex("g07-bus-stop", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const pts: [number, number][] = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120] as [number, number]; });
  BR.fill(g, pts, "#c8201a");
  BR.outline(g, BR.roundPoly(pts.map(([x, y]) => [128 + (x - 128) * 0.9, 128 + (y - 128) * 0.9] as [number, number]), 4), { w: 6, seed: 3, color: "#f6f0e2", k: 0.2 });
  g.fillStyle = "#f6f0e2"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `76px "${DISPLAY}"`; g.fillText("STOP", 128, 134);
});

export const SchoolBus: React.FC<{ pos: V3; rotY?: number; doorOpen?: number; stopArm?: number; flash?: number }> = ({ pos, rotY = 0, doorOpen = 0, stopArm = 0, flash = 0 }) => {
  const g = useMemo(() => ({
    body: new RoundedBoxGeometry(BODY_X1 - BODY_X0, ROOF - FLOOR, W, 4, 0.2),
    hood: new RoundedBoxGeometry(1.95, 0.95, W - 0.5, 4, 0.14),
    hoodTop: new RoundedBoxGeometry(1.7, 0.1, W - 0.62, 2, 0.04),
    bumper: new RoundedBoxGeometry(0.28, 0.22, W + 0.1, 3, 0.07),
    tire: new THREE.CylinderGeometry(0.5, 0.5, 0.34, 28),
    hub: new THREE.CylinderGeometry(0.27, 0.27, 0.36, 20),
    rim: new THREE.CylinderGeometry(0.34, 0.34, 0.345, 20),
    fender: new THREE.TorusGeometry(0.58, 0.07, 8, 24, Math.PI),
  }), []);
  const m = useMemo(() => ({
    yellow: paint(YELLOW, 0.34, { metalness: 0.05 }), black: paint(BLACK, 0.5), glass: std("#35454f", 0.08, 0.35, { envMapIntensity: 1.4 }),
    tire: paint("#151516", 0.9), hub: std("#cfd2d6", 0.3, 0.9), rim: paint("#f3b60a", 0.5), steel: std("#c7cbd0", 0.3, 0.9),
    lamp: glow("#fff2c0", 1.6), red: glow("#ff3a2a", 1.2 + flash * 3.5), amber: glow("#ffb020", 0.8 + (1 - flash) * 2.5),
    sign: new THREE.MeshStandardMaterial({ map: lettering(), roughness: 0.4 }),
    num: new THREE.MeshStandardMaterial({ map: numberTex(), roughness: 0.4 }),
    stop: new THREE.MeshStandardMaterial({ map: stopTex(), roughness: 0.5, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    mud: paint("#2a2b2e", 0.8), rib: paint("#d9a000", 0.4),
  }), [flash]);
  const yb = (FLOOR + ROOF) / 2, bx = (BODY_X0 + BODY_X1) / 2;
  const nWin = 7, wx0 = BODY_X0 + 0.45, wx1 = BODY_X1 - 1.75, ww = (wx1 - wx0) / nWin;
  const wheels: [number, number][] = [[-2.35, 1], [-2.35, -1], [2.55, 1], [2.55, -1]];
  return (
    <group position={pos} rotation-y={rotY}>
      {/* the box body + black belt stripes */}
      <mesh geometry={g.body} material={m.yellow} position={[bx, yb, 0]} castShadow receiveShadow />
      {[0.98, 1.34, 2.27].map((y) => <mesh key={y} material={m.black} position={[bx, y, 0]}><boxGeometry args={[BODY_X1 - BODY_X0 + 0.03, 0.05, W + 0.03]} /></mesh>)}
      <mesh material={m.black} position={[bx, FLOOR + 0.05, 0]}><boxGeometry args={[BODY_X1 - BODY_X0 - 0.1, 0.1, W - 0.1]} /></mesh>
      {/* window row, both sides: dark glass between yellow pillars (x of the door skipped on the right side) */}
      {[1, -1].map((s) => Array.from({ length: nWin }, (_, i) => {
        const x = wx0 + ww * (i + 0.5);
        if (s > 0 && Math.abs(x - BUS.doorX) < 0.2) return null;
        return <mesh key={`${s}${i}`} material={m.glass} position={[x, (SILL + BELT) / 2 + 0.06, s * (W / 2 + 0.008)]}><boxGeometry args={[ww - 0.12, BELT - SILL - 0.2, 0.012]} /></mesh>;
      }))}
      {/* cab side windows + the door (right side) */}
      {[1, -1].map((s) => <mesh key={`c${s}`} material={m.glass} position={[1.3, (SILL + BELT) / 2 + 0.06, s * (W / 2 + 0.008)]}><boxGeometry args={[0.8, BELT - SILL - 0.2, 0.012]} /></mesh>)}
      <group position={[BUS.doorX, 0, W / 2 + 0.012]}>
        <mesh material={m.black} position={[0, (FLOOR + BELT) / 2 + 0.1, 0]}><boxGeometry args={[BUS.doorW + 0.1, BELT - FLOOR - 0.02, 0.012]} /></mesh>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * BUS.doorW / 2, 0, 0.02]} rotation-y={-sd * doorOpen * 1.5}>
            <mesh material={m.yellow} position={[-sd * BUS.doorW / 4, 0.62 + 0.45, 0]}><boxGeometry args={[BUS.doorW / 2 - 0.02, 0.62 + 0.45 - 0.0 + 0.0, 0.03]} /></mesh>
            <mesh material={m.glass} position={[-sd * BUS.doorW / 4, 1.72, 0.017]}><boxGeometry args={[BUS.doorW / 2 - 0.12, 0.95, 0.012]} /></mesh>
            <mesh material={m.glass} position={[-sd * BUS.doorW / 4, 0.95, 0.017]}><boxGeometry args={[BUS.doorW / 2 - 0.12, 0.45, 0.012]} /></mesh>
          </group>
        ))}
        {/* steps */}
        {[0.3, 0.72].map((y, i) => <mesh key={y} material={m.steel} position={[0, y - 0.04, 0.12 + i * 0.04]}><boxGeometry args={[BUS.doorW, 0.04, 0.3]} /></mesh>)}
      </group>
      {/* windshield (front of the body, above the hood) + the two-piece glass */}
      <mesh material={m.glass} position={[BODY_X1 + 0.012, 1.95, 0]} rotation-y={Math.PI / 2}><boxGeometry args={[W - 0.5, 0.82, 0.014]} /></mesh>
      <mesh material={m.black} position={[BODY_X1 + 0.011, 1.95, 0]} rotation-y={Math.PI / 2}><boxGeometry args={[0.05, 0.84, 0.016]} /></mesh>
      {/* the hood (nose) + bonnet top, grille, headlights */}
      <mesh geometry={g.hood} material={m.yellow} position={[BODY_X1 + 0.9, 1.25, 0]} castShadow receiveShadow />
      <mesh geometry={g.hoodTop} material={m.black} position={[BODY_X1 + 0.82, 1.735, 0]} />
      <mesh material={m.black} position={[BODY_X1 + 1.88, 1.0, 0]}><boxGeometry args={[0.04, 0.5, 1.3]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} material={m.steel} position={[BODY_X1 + 1.906, 1.0, -0.56 + i * 0.16]}><boxGeometry args={[0.012, 0.44, 0.035]} /></mesh>)}
      {[1, -1].map((s) => <mesh key={`hl${s}`} material={m.lamp} position={[BODY_X1 + 1.84, 1.2, s * 0.86]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.15, 0.15, 0.06, 20]} /></mesh>)}
      {[1, -1].map((s) => <mesh key={`fa${s}`} material={m.amber} position={[BODY_X1 + 1.8, 1.55, s * 0.98]}><sphereGeometry args={[0.07, 12, 8]} /></mesh>)}
      <mesh geometry={g.bumper} material={m.black} position={[BODY_X1 + 2.04, 0.58, 0]} castShadow />
      <mesh geometry={g.bumper} material={m.black} position={[BODY_X0 - 0.12, 0.62, 0]} castShadow />
      {/* roof: transverse ribs, two escape hatches (seen from above in b4) */}
      {[-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.7].map((x) => <mesh key={`rb${x}`} material={m.rib} position={[x, ROOF + 0.012, 0]}><boxGeometry args={[0.07, 0.024, W - 0.5]} /></mesh>)}
      {[-2.25, 0.45].map((x) => (
        <group key={`ht${x}`} position={[x, ROOF + 0.02, 0]}>
          <mesh material={m.black} position-y={-0.004}><boxGeometry args={[0.78, 0.014, 0.78]} /></mesh>
          <mesh material={m.yellow} position-y={0.012}><boxGeometry args={[0.7, 0.03, 0.7]} /></mesh>
          <mesh material={m.rib} position-y={0.03}><boxGeometry args={[0.5, 0.012, 0.05]} /></mesh>
        </group>
      ))}
      {/* roof: warning lights, lettering signs front + rear */}
      {[[BODY_X1 - 0.12, 1], [BODY_X1 - 0.12, -1], [BODY_X0 + 0.12, 1], [BODY_X0 + 0.12, -1]].map(([x, s], i) => (
        <group key={i}>
          <mesh material={i % 2 ? m.red : m.amber} position={[x, ROOF - 0.34, s * 0.96]} rotation-z={0}><sphereGeometry args={[0.1, 12, 8]} /></mesh>
        </group>
      ))}
      <mesh material={m.sign} position={[BODY_X1 + 0.013, ROOF - 0.26, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[1.65, 0.26]} /></mesh>
      {/* side lettering above the windows + the bus number */}
      {[1, -1].map((s) => <mesh key={`sl${s}`} material={m.sign} position={[-1.4, BELT + 0.2, s * (W / 2 + 0.012)]} rotation-y={s > 0 ? 0 : Math.PI}><planeGeometry args={[2.6, 0.4]} /></mesh>)}
      {[1, -1].map((s) => <mesh key={`bn${s}`} material={m.num} position={[BODY_X0 + 1.0, 0.9, s * (W / 2 + 0.013)]} rotation-y={s > 0 ? 0 : Math.PI}><planeGeometry args={[0.5, 0.5]} /></mesh>)}
      {/* the stop sign on its arm (left side), folded away unless out */}
      {stopArm > 0 ? (
        <group position={[BODY_X1 - 0.5, 1.75, -W / 2 - 0.01]} rotation-y={(1 - stopArm) * 1.45}>
          <mesh material={m.black} position={[0, 0, -0.04]}><boxGeometry args={[0.04, 0.04, 0.1]} /></mesh>
          <mesh material={m.stop} position={[0, 0, -0.35]}><planeGeometry args={[0.55, 0.55]} /></mesh>
        </group>
      ) : null}
      {/* wheels with fenders */}
      {wheels.map(([x, s], i) => (
        <group key={i} position={[x, 0.5, s * (W / 2 - 0.02)]}>
          <mesh geometry={g.tire} material={m.tire} rotation-x={Math.PI / 2} castShadow receiveShadow />
          <mesh geometry={g.rim} material={m.rim} rotation-x={Math.PI / 2} position={[0, 0, s * 0.002]} />
          <mesh geometry={g.hub} material={m.hub} rotation-x={Math.PI / 2} position={[0, 0, s * 0.005]} scale={[0.5, 1, 0.5]} />
          <mesh material={m.black} position={[0, 0.5, 0]}><boxGeometry args={[1.2, 0.08, 0.5]} /></mesh>
        </group>
      ))}
      {/* mud under the body */}
      <mesh material={m.mud} position={[bx, 0.32, 0]}><boxGeometry args={[BODY_X1 - BODY_X0 + 0.6, 0.26, W - 0.7]} /></mesh>
    </group>
  );
};
