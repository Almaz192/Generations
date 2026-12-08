// 2002, mom's kitchen corner (shot 10b), the same room box in "kitchen02": butter-yellow walls, cream vinyl tiles,
// honey-oak cabinets with a laminate counter along the back wall (sink under the window with café curtains, blue dusk
// outside), an almond top-freezer fridge covered in magnets and kids' drawings, a peninsula counter in front of mom
// with the cordless phone's empty base station (antenna, green LED), mail, a fruit bowl, a cereal box; a microwave,
// a coffee maker, a wall clock at ~8:10 PM, and a frosted dome ceiling light (the key).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { RoomShell } from "./shell";
import { K02, RIGS, SHELL } from "./layout";
import { std, glow } from "./crt";
import { Drapes, Mug, useCloth } from "./furniture";
import { cerealFront, clockFace, fridgeClutter } from "./draw";

const { z0: Z0, h: H } = SHELL;
const CT = 0.92;  // counter top

/** run of base cabinets (raised-panel doors) from x0 to x1, back at zBack, fronts facing `dir` (+1 = +z) */
function baseRun(b: Build, x0: number, x1: number, zBack: number, depth: number, dir: 1 | -1) {
  const zc = zBack + dir * depth / 2, zf = zBack + dir * depth;
  b.box("carc", x1 - x0, CT - 0.04 - 0.1, depth - 0.04, [(x0 + x1) / 2, 0.1 + (CT - 0.14) / 2, zc - dir * 0.02]);
  b.box("kick", x1 - x0, 0.1, depth - 0.1, [(x0 + x1) / 2, 0.05, zc - dir * 0.05]);
  const n = Math.max(1, Math.round((x1 - x0) / 0.5)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + w * (i + 0.5);
    b.box("door", w - 0.012, 0.14, 0.02, [cx, CT - 0.04 - 0.09, zf - dir * 0.01]);                 // drawer
    b.box("door", w - 0.012, 0.56, 0.02, [cx, 0.1 + 0.3, zf - dir * 0.01]);                         // door
    b.box("panel", w - 0.12, 0.42, 0.012, [cx, 0.1 + 0.3, zf + dir * 0.004]);                       // raised panel
    b.box("pull", 0.1, 0.012, 0.018, [cx, CT - 0.13, zf + dir * 0.012]);
    b.box("pull", 0.012, 0.08, 0.018, [cx + (i % 2 ? -1 : 1) * (w / 2 - 0.06), 0.55, zf + dir * 0.012]);
  }
}
/** wall cabinets x0..x1 on the back wall between y0 and y1 */
function wallRun(b: Build, x0: number, x1: number, y0: number, y1: number) {
  const d = 0.33, zc = Z0 + d / 2, zf = Z0 + d;
  b.box("carc", x1 - x0, y1 - y0, d - 0.02, [(x0 + x1) / 2, (y0 + y1) / 2, zc - 0.01]);
  const n = Math.max(1, Math.round((x1 - x0) / 0.45)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + w * (i + 0.5);
    b.box("door", w - 0.012, y1 - y0 - 0.02, 0.02, [cx, (y0 + y1) / 2, zf - 0.01]);
    b.box("panel", w - 0.12, y1 - y0 - 0.16, 0.012, [cx, (y0 + y1) / 2, zf + 0.004]);
    b.box("pull", 0.012, 0.08, 0.018, [cx + (i % 2 ? -1 : 1) * (w / 2 - 0.06), y0 + 0.1, zf + 0.012]);
  }
}

const Cabinets: React.FC = () => {
  const oak = useCloth("dark_wood", "#e2ad6a", 1, 1);
  const oak2 = useCloth("dark_wood", "#d49e5c", 1, 1);
  const top = useCloth("brushed_concrete", "#f2ead6", 3, 1, { roughnessValue: 0.55, normalScale: 0.3 });
  const geo = useMemo(() => {
    const b = new Build();
    // back run along the back wall (fronts +z): x -0.42 .. 2.78; the sink under the window
    baseRun(b, -0.42, 2.78, Z0, 0.62, 1);
    b.box("top", 3.22, 0.04, 0.65, [1.18, CT - 0.02, Z0 + 0.325]);
    b.box("splash", 3.22, 0.1, 0.015, [1.18, CT + 0.05, Z0 + 0.008]);
    wallRun(b, -0.42, 0.08, 1.42, 2.2);
    wallRun(b, 2.3, 2.78, 1.42, 2.2);
    // peninsula from the right wall: x -0.02 .. 2.8, z -0.95 .. -0.33; cabinets face -z (her side), oak back panel +z
    baseRun(b, -0.02, 2.78, -0.33, 0.62, -1);
    b.box("panelBack", 2.8, CT - 0.06, 0.02, [1.38, (CT - 0.06) / 2 + 0.02, -0.32]);
    for (let x = 0.15; x < 2.7; x += 0.46) b.box("panel", 0.36, 0.6, 0.012, [x + 0.14, 0.45, -0.306]);
    b.box("top", 2.86, 0.04, 0.76, [1.37, CT - 0.02, -0.62]);
    return b.done();
  }, []);
  const m = useMemo(() => ({ carc: std("#b8895a", 0.7), kick: std("#3a2a1e", 0.8), pull: std("#c9a25a", 0.3, 0.9), splash: std("#e6dcc6", 0.5) }), []);
  if (!oak || !oak2 || !top) return null;
  const mats: Record<string, THREE.Material> = { ...m, door: oak, panel: oak2, panelBack: oak, top };
  return <group>{Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow receiveShadow />)}</group>;
};

const Sink: React.FC = () => {
  const m = useMemo(() => ({ steel: std("#b9bcc0", 0.28, 0.9), chrome: std("#dfe3e8", 0.12, 1) }), []);
  const x = 0.9, z = Z0 + 0.32;
  return (
    <group>
      <mesh material={m.steel} position={[x, CT + 0.004, z]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.78, 0.46]} /></mesh>
      <mesh material={m.steel} position={[x - 0.19, CT - 0.08, z]}><boxGeometry args={[0.34, 0.16, 0.4]} /></mesh>
      <mesh material={m.steel} position={[x + 0.19, CT - 0.08, z]}><boxGeometry args={[0.34, 0.16, 0.4]} /></mesh>
      <group position={[x, CT, Z0 + 0.08]}>
        <mesh material={m.chrome} position-y={0.12}><cylinderGeometry args={[0.014, 0.018, 0.24, 12]} /></mesh>
        <mesh material={m.chrome} position={[0, 0.24, 0.08]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, 0.17, 10]} /></mesh>
        <mesh material={m.chrome} position={[0.06, 0.03, 0]}><cylinderGeometry args={[0.016, 0.016, 0.05, 12]} /></mesh>
      </group>
    </group>
  );
};

const Fridge: React.FC<{ pos: V3 }> = ({ pos }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.8, 1.72, 0.74, 4, 0.03), door: new RoundedBoxGeometry(0.78, 1.0, 0.05, 3, 0.02), freezer: new RoundedBoxGeometry(0.78, 0.6, 0.05, 3, 0.02), handle: new RoundedBoxGeometry(0.03, 0.32, 0.04, 2, 0.01) }), []);
  const m = useMemo(() => ({ enamel: std("#ebe3cf", 0.32), handle: std("#d9d0bb", 0.3), clutter: new THREE.MeshStandardMaterial({ map: fridgeClutter(), transparent: true, alphaTest: 0.4, roughness: 0.8 }) }), []);
  return (
    <group position={pos}>
      <mesh geometry={g.body} material={m.enamel} position={[0, 0.86, -0.37]} castShadow receiveShadow />
      <mesh geometry={g.door} material={m.enamel} position={[0, 0.52, 0.02]} castShadow receiveShadow />
      <mesh geometry={g.freezer} material={m.enamel} position={[0, 1.37, 0.02]} castShadow receiveShadow />
      <mesh geometry={g.handle} material={m.handle} position={[0.32, 0.86, 0.06]} castShadow />
      <mesh geometry={g.handle} material={m.handle} position={[0.32, 1.32, 0.06]} scale={[1, 0.6, 1]} castShadow />
      <mesh material={m.clutter} position={[-0.03, 0.62, 0.049]}><planeGeometry args={[0.68, 1.36]} /></mesh>
    </group>
  );
};

/** cordless phone base station (handset away: mom has it at her ear): grey body, cradle, antenna, green LED */
export const PhoneDock: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.13, 0.05, 0.16, 3, 0.018), cradle: new RoundedBoxGeometry(0.07, 0.03, 0.1, 2, 0.01), ant: new THREE.CylinderGeometry(0.004, 0.005, 0.12, 8), led: new THREE.SphereGeometry(0.004, 8, 6), keys: new THREE.BoxGeometry(0.06, 0.004, 0.03) }), []);
  const m = useMemo(() => ({ body: std("#d6d4cc", 0.4), dark: std("#3a3a3e", 0.5), led: glow("#5dff7a", 5) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.body} position-y={0.025} rotation-x={-0.12} castShadow />
      <mesh geometry={g.cradle} material={m.dark} position={[0, 0.045, -0.01]} rotation-x={-0.12} />
      <mesh geometry={g.ant} material={m.dark} position={[0.05, 0.1, -0.06]} castShadow />
      <mesh geometry={g.keys} material={m.dark} position={[0, 0.04, 0.06]} rotation-x={-0.12} />
      <NoInk><mesh geometry={g.led} material={m.led} position={[-0.045, 0.04, 0.072]} /></NoInk>
    </group>
  );
};

/** kitchen wall clock: brush-drawn face, hands at `h:m` */
export const WallClock: React.FC<{ pos: V3; time?: [number, number]; r?: number }> = ({ pos, time = [8, 10], r = 0.16 }) => {
  const m = useMemo(() => ({ ring: std("#8a5a32", 0.45), face: new THREE.MeshStandardMaterial({ map: clockFace(), transparent: true, roughness: 0.7 }), hand: std("#1a1714", 0.5), red: std("#c0392b", 0.5) }), []);
  const ha = -((time[0] % 12) + time[1] / 60) / 12 * Math.PI * 2, ma = -(time[1] / 60) * Math.PI * 2;
  return (
    <group position={pos}>
      <mesh material={m.ring} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[r + 0.02, r + 0.02, 0.04, 40]} /></mesh>
      <mesh material={m.face} position-z={0.021}><circleGeometry args={[r, 40]} /></mesh>
      <group position-z={0.03} rotation-z={ha}><mesh material={m.hand} position-y={r * 0.25}><boxGeometry args={[0.012, r * 0.55, 0.004]} /></mesh></group>
      <group position-z={0.034} rotation-z={ma}><mesh material={m.hand} position-y={r * 0.38}><boxGeometry args={[0.008, r * 0.82, 0.004]} /></mesh></group>
      <mesh material={m.red} position-z={0.037}><circleGeometry args={[0.01, 12]} /></mesh>
    </group>
  );
};

const CounterStuff: React.FC = () => {
  const g = useMemo(() => ({ mw: new RoundedBoxGeometry(0.5, 0.29, 0.36, 3, 0.015), door: new THREE.PlaneGeometry(0.33, 0.21), cm: new RoundedBoxGeometry(0.2, 0.33, 0.24, 3, 0.02), pot: new THREE.CylinderGeometry(0.07, 0.065, 0.13, 20), apple: new THREE.SphereGeometry(0.038, 14, 10), bowl: new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paper: new THREE.BoxGeometry(0.22, 0.004, 0.11), cereal: new THREE.BoxGeometry(0.19, 0.29, 0.07), towel: new THREE.CylinderGeometry(0.055, 0.055, 0.27, 20) }), []);
  const m = useMemo(() => ({
    mw: std("#f1efe8", 0.35), glass: std("#1a1c1e", 0.15, 0.2), cm: std("#202024", 0.4), pot: new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.1, transparent: true, opacity: 0.85 }),
    red: std("#b8282a", 0.35), green: std("#7fb04a", 0.4), yellow: std("#e7c34a", 0.4), bowl: std("#2f5d8a", 0.35, 0, { side: THREE.DoubleSide }),
    paper: std("#f7f4ec", 0.9), paper2: std("#e8e0f0", 0.9), towel: std("#fbfbf6", 0.95),
    cereal: [std("#d6402f", 0.6), std("#d6402f", 0.6), std("#d6402f", 0.6), std("#d6402f", 0.6), new THREE.MeshStandardMaterial({ map: cerealFront(), roughness: 0.6 }), std("#d6402f", 0.6)],
  }), []);
  return (
    <group>
      {/* back counter */}
      <group position={[2.38, CT, Z0 + 0.26]}>
        <mesh geometry={g.mw} material={m.mw} position-y={0.145} castShadow receiveShadow />
        <mesh geometry={g.door} material={m.glass} position={[-0.06, 0.145, 0.181]} />
      </group>
      <group position={[-0.2, CT, Z0 + 0.2]}>
        <mesh geometry={g.cm} material={m.cm} position-y={0.165} castShadow />
        <mesh geometry={g.pot} material={m.pot} position={[0, 0.07, 0.08]} />
      </group>
      <mesh geometry={g.towel} material={m.towel} position={[1.85, CT + 0.135, Z0 + 0.14]} castShadow />
      {/* peninsula */}
      <group position={[1.42, CT, -0.52]}>
        <mesh geometry={g.bowl} material={m.bowl} position-y={0.12} rotation-x={Math.PI} castShadow />
        {[[0, 0], [0.06, 0.04], [-0.06, 0.03], [0.02, -0.06], [-0.03, -0.02]].map(([x, z], i) => <mesh key={i} geometry={g.apple} material={[m.red, m.green, m.red, m.yellow, m.red][i]} position={[x, 0.05 + (i === 4 ? 0.05 : 0), z]} castShadow />)}
      </group>
      <mesh geometry={g.cereal} material={m.cereal} position={[2.6, CT + 0.145, -0.82]} rotation-y={-0.35} castShadow />
      {[0, 1, 2, 3].map((k) => <mesh key={k} geometry={g.paper} material={k % 2 ? m.paper2 : m.paper} position={[0.12 + k * 0.01, CT + 0.003 + k * 0.004, -0.46 + k * 0.012]} rotation-y={k * 0.2 - 0.3} />)}
      <Mug pos={[1.08, CT, -0.8]} color="#f0ece2" rotY={2.2} tea />
    </group>
  );
};

export type Kitchen02Props = { rig?: boolean; rigOverrides?: RigProps; doorOpen?: number; light?: number };
export const Kitchen02: React.FC<Kitchen02Props> = ({ rig = true, rigOverrides, doorOpen = 1.0, light = 1 }) => {
  const dome = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fff6e4", emissive: "#ffe9c6", emissiveIntensity: 2.6, roughness: 0.5 }), []);
  return (
    <group>
      {rig ? <LookRig {...RIGS.kitchen02} {...rigOverrides} /> : null}
      <RoomShell dress="kitchen02" doorOpen={doorOpen} env={0.5} />
      <Drapes kind="cafe" color="#f4ecd8" />
      <Cabinets />
      <Sink />
      <Fridge pos={K02.fridge} />
      <PhoneDock pos={K02.dock} rotY={-0.25} />
      <WallClock pos={K02.clock} />
      <CounterStuff />
      {/* frosted dome ceiling light (the key) + its light */}
      <NoInk><mesh material={dome} position={[0.75, H - 0.01, -1.0]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh></NoInk>
      <pointLight position={[0.75, H - 0.25, -1.0]} color="#ffe7c4" intensity={4.2 * light} distance={0} decay={1.6} />
      <pointLight position={[0.9, 1.4, 0.9]} color="#ffeccc" intensity={1.0 * light} distance={0} decay={1.8} />
      <pointLight position={[0.9, 1.5, Z0 + 0.4]} color="#5a78c8" intensity={0.35} distance={2.5} decay={2} />
    </group>
  );
};
