// Video 07 (agent B): the 1986 kitchen, a school MORNING in an empty house (latchkey kid). Re-dressed from video 03's
// Kitchen02 (same room box proportions, shell copied to shell86.tsx with a daylight window): honey-oak cabinets with brass
// pulls, an almond fridge with kid's drawing / coupon / lunch menu and THE NOTE ("AT WORK — BACK AT 6. — MOM"), a
// harvest-gold range, a beige wall phone with a long coiled cord, a coffee maker with the last half pot, an oak table with
// spindle-back chairs (Mom's and Dad's pushed out, two mugs left), her backpack on the kid's chair, apple wallpaper border,
// a wall clock at 7:42, a frosted dome light and the morning sun through café curtains.
// Local frame = the room shell: x -2.8 .. 2.8, z -2.4 (back wall) .. 3.6, floor y 0, ceiling 2.5; the camera stands on +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LookRig } from "../../../../engine/rig";
import type { RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, LightShaft } from "../../../gen01/locations/house/kit";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { Drapes, Mug, useCloth } from "../../../gen03/locations/rooms/furniture";
import { WallClock } from "../../../gen03/locations/rooms/kitchen02";
import { SHELL } from "../../../gen03/locations/rooms/layout";
import { cerealFront } from "../../../gen03/locations/rooms/draw";
import { RoomShell86 } from "./shell86";
import { fridgeClutter86, fridgeNote, FRIDGE_NOTE, tableTop86 } from "./draw86";

const { z0: Z0, h: H } = SHELL;
const CT = 0.92;   // counter top
export const TABLE86 = { pos: [0.75, 0, -0.05] as V3, w: 1.25, d: 1.0, top: 0.76 };
export const TOP86 = TABLE86.top + 0.025;      // the surface (top slab 5 cm)

/** marks (soles / surface points, world metres) */
export const K86 = {
  fridge: [-0.85, 0, -2.04] as V3,               // fridge centre line (front face z = -1.69)
  fridgeFrontZ: -1.69,
  note: [-0.9, 1.42, -1.69 + 0.006] as V3,      // centre of the note on the fridge door
  noteSize: FRIDGE_NOTE.m,
  kid: [-0.12, 0, -1.2] as V3,                   // kidX at the counter / fridge, pouring cereal (faces +z)
  table: TABLE86,
  /** seats (chair seat surface centre, y = 0.46) */
  seatDad: [0.5, 0.46, -0.92] as V3, seatMom: [1.08, 0.46, -0.9] as V3, seatKid: [-0.28, 0.46, -0.15] as V3, seatKidNear: [0.75, 0.46, 0.62] as V3,
  mugDad: [0.46, TOP86, -0.42] as V3, mugMom: [1.1, TOP86, -0.44] as V3,
  /** the note + the practice page lie on the table */
  clock: [-0.85, 2.13, Z0 + 0.025] as V3,
  light: { kid: { gain: 0.98, tint: "#fff1dc" } },
};
export const RIG86: RigProps = { look: "interior", keyColor: "#fff1d8", sunWorld: [0.25, 1, 0.5], keyI: 1.7, fillI: 1.55, sky: "#fff6e4", ground: "#9a8a72", target: [0.3, 0.8, -0.8], shadowSize: 4, background: false, envI: 0.75 };

// ---------------------------------------------------------------- cabinets (honey oak, raised panels, brass pulls)
function baseRun(b: Build, x0: number, x1: number, zBack: number, depth: number) {
  const zc = zBack + depth / 2, zf = zBack + depth;
  b.box("carc", x1 - x0, CT - 0.04 - 0.1, depth - 0.04, [(x0 + x1) / 2, 0.1 + (CT - 0.14) / 2, zc - 0.02]);
  b.box("kick", x1 - x0, 0.1, depth - 0.1, [(x0 + x1) / 2, 0.05, zc - 0.05]);
  const n = Math.max(1, Math.round((x1 - x0) / 0.5)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + w * (i + 0.5);
    b.box("door", w - 0.012, 0.14, 0.02, [cx, CT - 0.04 - 0.09, zf - 0.01]);
    b.box("door", w - 0.012, 0.56, 0.02, [cx, 0.1 + 0.3, zf - 0.01]);
    b.box("panel", w - 0.12, 0.42, 0.012, [cx, 0.1 + 0.3, zf + 0.004]);
    b.box("pull", 0.1, 0.012, 0.018, [cx, CT - 0.13, zf + 0.012]);
    b.box("pull", 0.012, 0.08, 0.018, [cx + (i % 2 ? -1 : 1) * (w / 2 - 0.06), 0.55, zf + 0.012]);
  }
}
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
  const oak = useCloth("dark_wood", "#e0a860", 1, 1);
  const oak2 = useCloth("dark_wood", "#d29a54", 1, 1);
  const top = useCloth("brushed_concrete", "#d9a46a", 3, 1, { roughnessValue: 0.5, normalScale: 0.25 });    // butcher-block look laminate
  const geo = useMemo(() => {
    const b = new Build();
    baseRun(b, -0.42, 2.0, Z0, 0.62);                                        // under the window, left of the range
    b.box("top", 2.42, 0.04, 0.65, [0.79, CT - 0.02, Z0 + 0.325]);
    b.box("splash", 2.42, 0.1, 0.015, [0.79, CT + 0.05, Z0 + 0.008]);
    wallRun(b, -0.42, 0.08, 1.42, 2.2);
    wallRun(b, 1.72, 2.0, 1.42, 2.2);
    return b.done();
  }, []);
  const m = useMemo(() => ({ carc: std("#b98a58", 0.7), kick: std("#3a2a1e", 0.8), pull: std("#c9a25a", 0.3, 0.9), splash: std("#efe2c4", 0.5) }), []);
  if (!oak || !oak2 || !top) return null;
  const mats: Record<string, THREE.Material> = { ...m, door: oak, panel: oak2, top };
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
      </group>
      {/* a dish towel over the faucet side + two cereal-dried bowls in the sink */}
      <mesh position={[x - 0.19, CT - 0.04, z + 0.02]} rotation-x={Math.PI} material={std("#f2efe6", 0.6, 0, { side: THREE.DoubleSide })} castShadow><sphereGeometry args={[0.1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the almond fridge with the note
const Fridge86: React.FC = () => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.82, 1.76, 0.7, 4, 0.035), door: new RoundedBoxGeometry(0.8, 1.04, 0.05, 3, 0.02), freezer: new RoundedBoxGeometry(0.8, 0.62, 0.05, 3, 0.02), handle: new RoundedBoxGeometry(0.03, 0.34, 0.04, 2, 0.01) }), []);
  const m = useMemo(() => ({
    enamel: std("#e9dcbc", 0.34), handle: std("#cbbf9f", 0.3),
    clutter: new THREE.MeshStandardMaterial({ map: fridgeClutter86(), transparent: true, alphaTest: 0.4, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    note: new THREE.MeshStandardMaterial({ map: fridgeNote(), transparent: true, alphaTest: 0.3, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  }), []);
  const [fx, , fz] = K86.fridge;
  return (
    <group position={[fx, 0, fz]}>
      <mesh geometry={g.body} material={m.enamel} position={[0, 0.89, 0]} castShadow receiveShadow />
      <mesh geometry={g.door} material={m.enamel} position={[0, 0.54, 0.345]} castShadow receiveShadow />
      <mesh geometry={g.freezer} material={m.enamel} position={[0, 1.42, 0.345]} castShadow receiveShadow />
      <mesh geometry={g.handle} material={m.handle} position={[0.33, 0.94, 0.385]} castShadow />
      <mesh geometry={g.handle} material={m.handle} position={[0.33, 1.34, 0.385]} scale={[1, 0.8, 1]} castShadow />
      <mesh material={m.clutter} position={[-0.02, 0.84, 0.372]}><planeGeometry args={[0.7, 1.4]} /></mesh>
      {/* THE NOTE, eye level on the door, left of the handle (pad sheet 0.25 m) */}
      <mesh material={m.note} position={[K86.note[0] - fx, K86.note[1], 0.376]} rotation-z={-0.015}><planeGeometry args={[K86.noteSize, K86.noteSize]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the harvest-gold range
const Range86: React.FC<{ x?: number }> = ({ x = 2.42 }) => {
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.74, 0.9, 0.64, 3, 0.02), knob: new THREE.CylinderGeometry(0.02, 0.02, 0.025, 14), burner: new THREE.TorusGeometry(0.07, 0.012, 8, 22), kettle: new THREE.SphereGeometry(0.1, 20, 12) }), []);
  const m = useMemo(() => ({ gold: std("#d9a93a", 0.35), dark: std("#262424", 0.5), chrome: std("#d7dade", 0.2, 1), glass: std("#1c1c1e", 0.12, 0.2), steel: std("#c4c8cc", 0.25, 0.9), hood: std("#cf9f34", 0.38) }), []);
  const z = Z0 + 0.33;
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={g.body} material={m.gold} position={[0, 0.45, 0]} castShadow receiveShadow />
      <mesh material={m.dark} position={[0, 0.91, 0]} receiveShadow><boxGeometry args={[0.7, 0.014, 0.6]} /></mesh>
      {[[-0.17, -0.14], [0.17, -0.14], [-0.17, 0.14], [0.17, 0.14]].map(([bx, bz], i) => <mesh key={i} geometry={g.burner} material={m.dark} position={[bx, 0.925, bz]} rotation-x={Math.PI / 2} />)}
      {/* oven door: dark window + chrome bar handle */}
      <mesh material={m.glass} position={[0, 0.42, 0.322]}><boxGeometry args={[0.5, 0.34, 0.006]} /></mesh>
      <mesh material={m.chrome} position={[0, 0.7, 0.34]}><boxGeometry args={[0.58, 0.02, 0.025]} /></mesh>
      <mesh material={m.chrome} position={[-0.3, 0.7, 0.325]}><boxGeometry args={[0.02, 0.02, 0.04]} /></mesh>
      <mesh material={m.chrome} position={[0.3, 0.7, 0.325]}><boxGeometry args={[0.02, 0.02, 0.04]} /></mesh>
      {/* backsplash control panel with knobs */}
      <mesh material={m.gold} position={[0, 1.0, -0.28]}><boxGeometry args={[0.74, 0.18, 0.06]} /></mesh>
      {[-0.27, -0.13, 0.13, 0.27].map((kx) => <mesh key={kx} geometry={g.knob} material={m.chrome} position={[kx, 1.0, -0.245]} rotation-x={Math.PI / 2} />)}
      {/* a steel kettle on the back left burner */}
      <mesh geometry={g.kettle} material={m.steel} position={[-0.17, 1.03, -0.14]} scale={[1, 0.85, 1]} castShadow />
      {/* the hood */}
      <mesh material={m.hood} position={[0, 1.78, -0.05]}><boxGeometry args={[0.8, 0.26, 0.5]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- wall phone (beige, long coiled cord hanging to the floor)
export const WallPhone86: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = Math.PI / 2 }) => {
  const g = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 140; i++) {                                       // a coil that droops in a long loop
      const t = i / 140, a = t * Math.PI * 2 * 18;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.011, -0.42 * Math.sin(t * Math.PI * 0.95) - 0.05 * t + Math.sin(a) * 0.011, 0.05 + 0.18 * Math.sin(t * Math.PI * 0.95) * 0.0 + 0.0 * t + 0.05 * t));
    }
    // build the droop on the path (x forward/back of the wall): path centre line then offset by the helix
    const centre = new THREE.CatmullRomCurve3([new THREE.Vector3(0.0, -0.1, 0.06), new THREE.Vector3(0.0, -0.45, 0.1), new THREE.Vector3(0.0, -0.8, 0.12), new THREE.Vector3(0.12, -1.0, 0.1), new THREE.Vector3(0.18, -0.72, 0.1), new THREE.Vector3(0.24, -0.34, 0.09), new THREE.Vector3(0.24, 0.0, 0.09)]);
    const spine = centre.getPoints(260);
    const coil = spine.map((p, i) => { const a = i * 0.9; return new THREE.Vector3(p.x + Math.cos(a) * 0.012, p.y + Math.sin(a) * 0.012, p.z); });
    void pts;
    return { cord: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 520, 0.0035, 5, false), body: new RoundedBoxGeometry(0.2, 0.3, 0.075, 3, 0.018), hand: new RoundedBoxGeometry(0.07, 0.24, 0.05, 3, 0.02), cradle: new THREE.BoxGeometry(0.03, 0.2, 0.02) };
  }, []);
  const m = useMemo(() => ({ body: std("#e6d9b9", 0.4), dark: std("#3a342e", 0.5), cord: std("#e0d4b4", 0.5) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.body} position-z={0.04} castShadow />
      <mesh geometry={g.hand} material={m.body} position={[0, 0.02, 0.09]} castShadow />
      {[-0.045, 0.045].map((x) => <mesh key={x} material={m.dark} position={[x, 0.145, 0.085]}><boxGeometry args={[0.03, 0.025, 0.03]} /></mesh>)}
      {[-0.06, 0, 0.06].map((x, i) => [0.02, 0.07].map((y) => <mesh key={`${i}${y}`} material={m.dark} position={[x, -0.04 - y, 0.0785]}><boxGeometry args={[0.03, 0.03, 0.006]} /></mesh>))}
      <mesh geometry={g.cord} material={m.cord} position={[0.0, -0.1, 0.05]} castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- table + chairs
const Table86: React.FC = () => {
  const { pos, w, d, top } = TABLE86;
  const oak = useMemo(() => { const t = tableTop86().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, d); t.anisotropy = 8; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); }, [w, d]);
  const leg = useMemo(() => new THREE.CylinderGeometry(0.03, 0.022, top - 0.05, 12), [top]);
  const m = useMemo(() => ({ apron: std("#c28a4c", 0.65) }), []);
  const lx = w / 2 - 0.08, lz = d / 2 - 0.08;
  return (
    <group position={pos}>
      <mesh material={oak} position-y={top - 0.025} castShadow receiveShadow><boxGeometry args={[w, 0.05, d]} /></mesh>
      <mesh material={m.apron} position-y={top - 0.09} castShadow><boxGeometry args={[w - 0.16, 0.08, d - 0.16]} /></mesh>
      {[[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].map(([x, z], i) => <mesh key={i} geometry={leg} material={m.apron} position={[x, (top - 0.05) / 2, z]} castShadow />)}
      {/* a placemat + a folded newspaper at Dad's place, a napkin holder in the middle */}
      <mesh material={std("#f1e6cc", 0.9)} position={[-0.29, top + 0.002, -0.33]} rotation-y={0.05}><boxGeometry args={[0.34, 0.004, 0.24]} /></mesh>
      <mesh material={std("#dcd6c8", 0.95)} position={[-0.29, top + 0.007, -0.34]} rotation-y={-0.12}><boxGeometry args={[0.28, 0.008, 0.2]} /></mesh>
      <mesh material={std("#f1e6cc", 0.9)} position={[0.35, top + 0.002, -0.33]} rotation-y={-0.04}><boxGeometry args={[0.34, 0.004, 0.24]} /></mesh>
      <mesh material={std("#d8b24e", 0.5)} position={[-0.52, top + 0.05, -0.36]} castShadow><boxGeometry args={[0.1, 0.1, 0.05]} /></mesh>
    </group>
  );
};
export const Chair86: React.FC<{ pos: V3; rotY?: number; pad?: string; cushion?: number }> = ({ pos, rotY = 0, pad = "#b4443c", cushion = 0 }) => {
  const wood = useMemo(() => std("#c58f54", 0.6), []);
  const padM = useMemo(() => std(pad, 0.8), [pad]);
  const g = useMemo(() => ({ seat: new RoundedBoxGeometry(0.44, 0.04, 0.42, 2, 0.012), pad: new RoundedBoxGeometry(0.4, 0.04, 0.38, 3, 0.018), leg: new THREE.CylinderGeometry(0.018, 0.014, 0.44, 8), post: new THREE.CylinderGeometry(0.016, 0.016, 0.5, 8), spindle: new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.seat} material={wood} position-y={0.44} castShadow receiveShadow />
      <mesh geometry={g.pad} material={padM} position-y={0.483} castShadow />
      {cushion > 0 ? <mesh material={std("#e9d9a8", 0.9)} position={[0, 0.503 + cushion / 2, 0.01]} castShadow><boxGeometry args={[0.38, cushion, 0.36]} /></mesh> : null}
      {[[-0.19, 0.17], [0.19, 0.17], [-0.19, -0.17], [0.19, -0.17]].map(([x, z], i) => <mesh key={i} geometry={g.leg} material={wood} position={[x, 0.22, z]} castShadow />)}
      {[-0.19, 0.19].map((x) => <mesh key={x} geometry={g.post} material={wood} position={[x, 0.7, -0.17]} castShadow />)}
      <mesh material={wood} position={[0, 0.93, -0.17]} castShadow><boxGeometry args={[0.42, 0.06, 0.03]} /></mesh>
      <mesh material={wood} position={[0, 0.5, -0.17]}><boxGeometry args={[0.4, 0.03, 0.025]} /></mesh>
      {[-0.12, -0.06, 0, 0.06, 0.12].map((x) => <mesh key={x} geometry={g.spindle} material={wood} position={[x, 0.7, -0.17]} />)}
    </group>
  );
};
/** her school backpack hanging on the kid's chair: navy, a red pocket, a patch */
const Backpack86: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => ({ pack: std("#2e4a7a", 0.85), red: std("#c8363c", 0.7), strap: std("#1d2c4a", 0.9) }), []);
  const g = useMemo(() => ({ body: new RoundedBoxGeometry(0.3, 0.38, 0.14, 3, 0.04), pocket: new RoundedBoxGeometry(0.22, 0.15, 0.05, 3, 0.02) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.body} material={m.pack} castShadow />
      <mesh geometry={g.pocket} material={m.red} position={[0, -0.08, 0.09]} castShadow />
      <mesh material={m.strap} position={[0.1, 0.16, -0.075]} rotation-x={0.2}><boxGeometry args={[0.04, 0.2, 0.02]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- counter things
const CounterThings: React.FC = () => {
  const g = useMemo(() => ({ cm: new RoundedBoxGeometry(0.22, 0.34, 0.24, 3, 0.025), pot: new THREE.CylinderGeometry(0.07, 0.065, 0.14, 20), mw: new RoundedBoxGeometry(0.5, 0.29, 0.36, 3, 0.015), can: new THREE.CylinderGeometry(0.07, 0.07, 0.2, 18), lid: new THREE.CylinderGeometry(0.075, 0.075, 0.022, 18), toaster: new RoundedBoxGeometry(0.3, 0.17, 0.17, 3, 0.04), bowl: new THREE.SphereGeometry(0.14, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) }), []);
  const m = useMemo(() => ({
    cm: std("#2a2a2e", 0.45), pot: new THREE.MeshStandardMaterial({ color: "#3a2012", roughness: 0.1, transparent: true, opacity: 0.88 }), mw: std("#dcd0b4", 0.4), glass: std("#1a1c1e", 0.15, 0.2), wood: std("#8a5a30", 0.6),
    can: std("#d9a93a", 0.4), lid: std("#6a4222", 0.5), toaster: std("#cdd0d4", 0.25, 0.9), bowl: std("#e8e0cc", 0.35, 0, { side: THREE.DoubleSide }), paper: std("#f7f4ec", 0.9),
  }), []);
  return (
    <group>
      {/* coffee maker with the last half pot, by the fridge */}
      <group position={[-0.16, CT, Z0 + 0.2]}>
        <mesh geometry={g.cm} material={m.cm} position-y={0.17} castShadow />
        <mesh geometry={g.pot} material={m.pot} position={[0, 0.075, 0.1]} />
      </group>
      {/* the sink side: a dish rack-ish plate stack + soap */}
      {/* canisters in a row */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[1.58 + i * 0.16, CT, Z0 + 0.12]}>
          <mesh geometry={g.can} material={m.can} position-y={0.1 - i * 0.012} scale={[1, 1 - i * 0.12, 1]} castShadow />
          <mesh geometry={g.lid} material={m.lid} position-y={0.205 - i * 0.025} />
        </group>
      ))}
      <mesh geometry={g.toaster} material={m.toaster} position={[1.3, CT + 0.085, Z0 + 0.2]} castShadow />
      <mesh material={m.cm} position={[1.3, CT + 0.172, Z0 + 0.2]}><boxGeometry args={[0.22, 0.004, 0.02]} /></mesh>
      {/* bread box on the counter's left end */}
      <mesh material={m.wood} position={[0.2, CT + 0.1, Z0 + 0.25]} castShadow><boxGeometry args={[0.34, 0.2, 0.26]} /></mesh>
      <mesh geometry={g.bowl} material={m.bowl} position={[-0.0, 0, 0]} visible={false} />
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type Kitchen86Props = { rig?: boolean; rigOverrides?: Partial<RigProps>; light?: number; cereal?: boolean; f?: number; nearChair?: boolean; farChairs?: boolean; hero?: { pos: V3; rotY?: number; cushion: number } };
export const Kitchen86: React.FC<Kitchen86Props> = ({ rig = true, rigOverrides, light = 1, cereal = true, f = 0, nearChair = true, farChairs = true, hero }) => {
  const dome = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fff6e4", emissive: "#ffe9c6", emissiveIntensity: 2.6, roughness: 0.5 }), []);
  const cerealM = useMemo(() => new THREE.MeshStandardMaterial({ map: cerealFront(), roughness: 0.6 }), []);
  const mats = useMemo(() => [std("#d6402f", 0.6), std("#d6402f", 0.6), std("#d6402f", 0.6), std("#d6402f", 0.6), cerealM, std("#d6402f", 0.6)], [cerealM]);
  const T = TABLE86;
  return (
    <group>
      {rig ? <LookRig {...RIG86} {...rigOverrides} /> : null}
      <RoomShell86 dress="kitchen86" doorOpen={1.1} env={0.55} />
      <Drapes kind="cafe" color="#f3e6c6" />
      <Cabinets />
      <Sink />
      <Fridge86 />
      <Range86 />
      <WallPhone86 pos={[-2.77, 1.48, -1.0]} />
      <WallClock pos={K86.clock} time={[7, 42]} r={0.15} />
      <CounterThings />
      <Table86 />
      {/* Dad's and Mom's chairs, pushed out and empty; the kid's chair at the table end with her backpack on it */}
      {farChairs ? <Chair86 pos={[0.5, 0, -0.98]} rotY={0.1} pad="#4f7a9a" /> : null}
      {farChairs ? <Chair86 pos={[1.1, 0, -0.9]} rotY={-0.28} pad="#4f7a9a" /> : null}
      {hero ? <Chair86 pos={hero.pos} rotY={hero.rotY ?? 0} pad="#b4443c" cushion={hero.cushion} /> : null}
      <Chair86 pos={[-0.32, 0, -0.05]} rotY={Math.PI / 2 - 0.25} pad="#b4443c" />
      {nearChair ? <Chair86 pos={[0.75, 0, 0.84]} rotY={Math.PI + 0.12} pad="#b4443c" /> : null}
      <Backpack86 pos={[-0.52, 0.72, -0.05]} rotY={Math.PI / 2} />
      {/* two coffee mugs left on the table (the coffee still a little warm) */}
      <Mug pos={K86.mugDad} color="#f2ede2" rotY={0.6} tea />
      <Mug pos={K86.mugMom} color="#c9553f" rotY={2.4} tea />
      {/* the cereal box stands on the table by her end (she poured from it) */}
      {cereal ? <mesh material={mats} position={[0.14, TOP86 + 0.145, 0.12]} rotation-y={0.5} castShadow><boxGeometry args={[0.19, 0.29, 0.07]} /></mesh> : null}
      {/* frosted dome light + its light, the sun through the window */}
      <NoInk><mesh material={dome} position={[0.75, H - 0.01, -0.6]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh></NoInk>
      <pointLight position={[0.75, H - 0.25, -0.6]} color="#ffe7c4" intensity={6.0 * light} distance={0} decay={1.6} />
      <pointLight position={[0.0, 1.5, 1.2]} color="#ffeccc" intensity={1.8 * light} distance={0} decay={1.8} />
      <pointLight position={[0.9, 1.5, Z0 + 0.45]} color="#ffd9a0" intensity={0.9} distance={3.2} decay={2} />
      <LightShaft corners={[[0.25, 0.95, Z0 + 0.02], [1.55, 0.95, Z0 + 0.02], [1.55, 2.05, Z0 + 0.02], [0.25, 2.05, Z0 + 0.02]]} dir={[0.15, -0.5, 1]} len={2.6} color="#ffe2b0" strength={0.07} f={f} />
    </group>
  );
};
void glow;
