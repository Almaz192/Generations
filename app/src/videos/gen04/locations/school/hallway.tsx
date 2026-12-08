// Video 04: the hallway with lockers, 2007 (shot 12: the Gen Z girl glides on wheeled sneakers toward the lens past a
// shocked teacher). layout.ts HALL: x -1.8 .. 1.8, z -34 (far end: glass exit doors, daylight) .. 6, ceiling 2.9.
// Royal-blue steel lockers on both sides (pressed doors, vents, lift handles; two hanging open), recessed classroom
// doors with lit vision slits, a cork board with flyers, the GO TIGERS banner, a trophy case, a water fountain, a
// maroon + gold stripe on cream block walls, glossy waxed VCT (cream field, maroon side bands) reflecting the
// fluorescent troffers, the EXIT sign over the end doors. No reflections by mirror: the floor gloss is the room env.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { HALL, SCHOOL_RIGS } from "./layout";
import { vctFloor, cmuWall, ceilingTile, lockerDoor, surfaceMat } from "./tex";
import { hallBanner, exitSign, PosterId } from "./draw";
import { std, glow, hash, instanced, mtx, SchoolEnv, EnvSpot, Troffer, Poster, CorkBoard, OutsideView, SchoolDoor, TrashCan, LightShaft } from "./parts";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, lockerD: LD } = HALL;
const W = X1 - X0, D = Z1 - Z0, WT = 0.2, LX = X1 - LD;   // locker fronts at x = +-LX
const LOCKER = { w: 0.305, h: 1.83, base: 0.1 };
const LOCKER_COL = "#2f5cae";

/** wall features along each side: [z from, z to] spans (z from > z to) */
type Span = { a: number; b: number; kind: "lockers" | "door" | "board" | "fountain" | "trophy" | "flyers" };
const SIDE: Record<"L" | "R", Span[]> = {
  L: [{ a: 5.5, b: -4.4, kind: "lockers" }, { a: -4.45, b: -5.95, kind: "door" }, { a: -6.0, b: -8.3, kind: "lockers" }, { a: -8.35, b: -10.4, kind: "board" }, { a: -10.45, b: -14.5, kind: "lockers" },
    { a: -14.55, b: -15.45, kind: "fountain" }, { a: -15.5, b: -20.6, kind: "lockers" }, { a: -20.65, b: -22.15, kind: "door" }, { a: -22.2, b: -33.8, kind: "lockers" }],
  R: [{ a: 5.5, b: -2.0, kind: "lockers" }, { a: -2.05, b: -3.95, kind: "flyers" }, { a: -4.0, b: -11.6, kind: "lockers" }, { a: -11.65, b: -13.15, kind: "door" }, { a: -13.2, b: -18.4, kind: "lockers" },
    { a: -18.45, b: -20.55, kind: "trophy" }, { a: -20.6, b: -26.4, kind: "lockers" }, { a: -26.45, b: -27.95, kind: "door" }, { a: -28.0, b: -33.8, kind: "lockers" }],
};
/** lockers hanging open (side, z of the locker) near the teens */
const OPEN: [number, number][] = [[1, -14.45], [-1, -24.4], [1, -22.1]];

// ---------------------------------------------------------------- shell
const HallShell: React.FC<{ env?: number }> = ({ env = 0.8 }) => {
  const surf = useMemo(() => ({
    field: vctFloor("hall07", ["#e8e0cc", "#ddd3bc"], (i, j) => (i + j) % 2, ["#a8987e", "#ffffff", "#c8b89a"], 0.1),
    band: vctFloor("hall07b", ["#70391f", "#66321c"], (i, j) => (i + j) % 2, ["#2e1410", "#b08a78"], 0.08),
    cmu: cmuWall(), ceil: ceilingTile(),
  }), []);
  const m = useMemo(() => ({
    field: surfaceMat(surf.field, { repeat: [2.24 / surf.field.size[0], D / surf.field.size[1]], rough: 0.1, normalScale: 0.35, env: 1.7 }),
    band: surfaceMat(surf.band, { repeat: [0.38 / surf.band.size[0], D / surf.band.size[1]], rough: 0.22, normalScale: 0.35, env: 0.55 }),
    wall: surfaceMat(surf.cmu, { color: "#efe6cc", rough: 0.85, normalScale: 0.7 }),
    stripe: std("#7a2a34", 0.5), gold: std("#e0b040", 0.45),
    ceil: (() => { const c = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); c.emissive.set("#ece8de"); c.emissiveIntensity = 0.3; return c; })(),
    end: surfaceMat(surf.cmu, { color: "#e6dcc0", rough: 0.85, normalScale: 0.7 }),
  }), [surf]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.cmu.size[0], zc = (Z0 + Z1) / 2;
    for (const s of [-1, 1]) {
      b.box("wall", WT, H, D, [s * (X1 + WT / 2), H / 2, zc], [0, 0, 0], t);
      b.box("stripe", 0.012, 0.15, D, [s * (X1 - 0.006), 2.2, zc]).box("gold", 0.012, 0.04, D, [s * (X1 - 0.006), 2.3, zc]);
    }
    // end wall with the double-door opening (x -0.95 .. 0.95, h 2.25) + transom glass up to 2.6
    b.box("end", 0.85 + WT, H, WT, [X0 - WT / 2 + (0.85 + WT) / 2, H / 2, Z0 - WT / 2], [0, 0, 0], t);
    b.box("end", 0.85 + WT, H, WT, [X1 + WT / 2 - (0.85 + WT) / 2, H / 2, Z0 - WT / 2], [0, 0, 0], t);
    b.box("end", 1.9, H - 2.62, WT, [0, (H + 2.62) / 2, Z0 - WT / 2], [0, 0, 0], t);
    b.box("wall", W + 2 * WT, H, WT, [0, H / 2, Z1 + WT / 2], [0, 0, 0], t);
    b.box("ceil", W + 0.4, 0.1, D + 0.4, [0, H + 0.05, zc], [0, 0, 0], surf.ceil.size[0]);
    return b.done();
  }, [surf]);
  const M: Record<string, THREE.Material> = { wall: m.wall, stripe: m.stripe, gold: m.gold, ceil: m.ceil, end: m.end };
  // reflections: the troffer strip down the ceiling, the bright end doors, blue locker walls
  const spots: EnvSpot[] = [
    ...Array.from({ length: 9 }, (_, k) => ({ c: "#fff8ec", k: 4, p: [0, H - 0.03, 3 - k * 4.8] as V3, s: [0.55, 0.03, 1.2] as V3 })),
    { c: "#f4f8ff", k: 5, p: [0, 1.3, Z0 + 0.05], s: [1.9, 2.4, 0.05] },
    { c: LOCKER_COL, k: 0.7, p: [X0 + 0.05, 1.0, (Z0 + Z1) / 2], s: [0.05, 1.8, D] }, { c: LOCKER_COL, k: 0.7, p: [X1 - 0.05, 1.0, (Z0 + Z1) / 2], s: [0.05, 1.8, D] },
  ];
  return (
    <group>
      <SchoolEnv id="hall07" min={[X0, 0, Z0]} max={[X1, H, Z1]} base="#d8ccb0" floor="#e0d6c0" spots={spots} intensity={env} />
      <mesh material={m.field} rotation-x={-Math.PI / 2} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow><planeGeometry args={[2.24, D]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.band} rotation-x={-Math.PI / 2} position={[s * (1.12 + 0.19 + 0.0), 0, (Z0 + Z1) / 2]} receiveShadow><planeGeometry args={[0.38, D]} /></mesh>)}
      {/* floor in the door recesses + under the fountain / trophy niches */}
      {(["L", "R"] as const).flatMap((sd) => SIDE[sd].filter((s) => s.kind !== "lockers").map((s, i) => <mesh key={`${sd}${i}`} material={m.band} rotation-x={-Math.PI / 2} position={[(sd === "L" ? -1 : 1) * (LX + LD / 2), 0, (s.a + s.b) / 2]} receiveShadow><planeGeometry args={[LD, s.a - s.b]} /></mesh>))}
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={k !== "stripe" && k !== "gold"} receiveShadow />)}
    </group>
  );
};

// ---------------------------------------------------------------- lockers
const Lockers: React.FC = () => {
  const surf = useMemo(() => lockerDoor(), []);
  const objs = useMemo(() => {
    const doors: THREE.Matrix4[] = [], cols: THREE.Color[] = [], bodies: THREE.Matrix4[] = [], bases: THREE.Matrix4[] = [], caps: THREE.Matrix4[] = [];
    const door = new THREE.BoxGeometry(0.02, LOCKER.h - 0.02, LOCKER.w - 0.006);
    // the textured face is +x (BoxGeometry group 0); for the left side (fronts face +x) as is, the right side turned by PI
    for (const sd of ["L", "R"] as const) {
      const s = sd === "L" ? -1 : 1;
      for (const sp of SIDE[sd]) {
        if (sp.kind !== "lockers") continue;
        const n = Math.floor((sp.a - sp.b) / LOCKER.w), z0 = sp.a - ((sp.a - sp.b) - n * LOCKER.w) / 2;
        for (let i = 0; i < n; i++) {
          const z = z0 - (i + 0.5) * LOCKER.w;
          const open = OPEN.find(([os, oz]) => os === s && Math.abs(oz - z) < LOCKER.w / 2);
          if (open) {
            // hinge on the z - w/2 edge, swung ~100 degrees into the hall
            const hz = z - LOCKER.w / 2, th = s < 0 ? 1.75 : -1.75, cx = s * (LX - 0.01);
            doors.push(new THREE.Matrix4().compose(new THREE.Vector3(cx + Math.sin(th) * LOCKER.w / 2, LOCKER.base + LOCKER.h / 2, hz + Math.cos(th) * LOCKER.w / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (s < 0 ? 0 : Math.PI) + th), new THREE.Vector3(1, 1, 1)));
          } else doors.push(mtx([s * (LX - 0.01), LOCKER.base + LOCKER.h / 2, z], s < 0 ? 0 : Math.PI));
          cols.push(new THREE.Color(LOCKER_COL).multiplyScalar(0.96 + hash(i, sp.a) * 0.08));
        }
        const zc = (sp.a + sp.b) / 2, len = sp.a - sp.b;
        bodies.push(mtx([s * (LX + LD / 2), LOCKER.base + LOCKER.h / 2, zc], 0, [LD - 0.02, LOCKER.h, len]));
        bases.push(mtx([s * (LX + LD / 2 - 0.02), LOCKER.base / 2, zc], 0, [LD - 0.04, LOCKER.base, len]));
        caps.push(mtx([s * (LX + LD / 2), LOCKER.base + LOCKER.h + 0.1, zc], [0, 0, s * 0.55], [LD * 1.1, 0.012, len]));
        // end panels
        for (const ze of [sp.a, sp.b]) bodies.push(mtx([s * (LX + LD / 2), LOCKER.base + LOCKER.h / 2, ze], 0, [LD, LOCKER.h + 0.02, 0.025]));
      }
    }
    const paint = surfaceMat(surf, { rough: 0.38, normalScale: 0.9, metal: 0.35 });
    const plain = std("#ffffff", 0.45, 0.3);
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z: the painted texture only on +x
    const doorMats = [paint, plain, plain, plain, plain, plain];
    const dm = new THREE.InstancedMesh(door, doorMats, doors.length);
    doors.forEach((mm, i) => { dm.setMatrixAt(i, mm); dm.setColorAt(i, cols[i]); });
    dm.instanceMatrix.needsUpdate = true; if (dm.instanceColor) dm.instanceColor.needsUpdate = true; dm.castShadow = true; dm.receiveShadow = true; dm.computeBoundingSphere(); dm.frustumCulled = false;
    const inside = std("#1a2236", 0.7, 0.2);
    return [dm, instanced(new THREE.BoxGeometry(1, 1, 1), inside, bodies), instanced(new THREE.BoxGeometry(1, 1, 1), std("#22262c", 0.6), bases), instanced(new THREE.BoxGeometry(1, 1, 1), std(LOCKER_COL, 0.45, 0.3), caps)];
  }, [surf]);
  return <group>{objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}</group>;
};

// ---------------------------------------------------------------- features
const Features: React.FC = () => {
  const m = useMemo(() => ({
    steel: std("#c8ccce", 0.22, 0.9), glass: new THREE.MeshStandardMaterial({ color: "#dfeaf0", roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false }),
    caseWood: std("#7a4a2a", 0.5), shelf: std("#f4f0e6", 0.3), gold: std("#d8a840", 0.25, 0.9), silver: std("#c8ccd0", 0.2, 0.9), velvet: std("#3a1418", 0.95),
    room: glow("#fff2dc", 1.4), banner: new THREE.MeshStandardMaterial({ map: hallBanner(), roughness: 0.8, side: THREE.DoubleSide }), exit: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: exitSign(), emissiveIntensity: 1.6, roughness: 0.4 }),
  }), []);
  const cup = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.05, 0.02], [0.015, 0.04], [0.015, 0.1], [0.06, 0.14], [0.07, 0.22], [0.0, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 20), []);
  const els: React.ReactNode[] = [];
  (["L", "R"] as const).forEach((sd) => {
    const s = sd === "L" ? -1 : 1, rotIn = s < 0 ? Math.PI / 2 : -Math.PI / 2, xw = s * (X1 - 0.004);
    SIDE[sd].forEach((sp, i) => {
      const zc = (sp.a + sp.b) / 2, len = sp.a - sp.b, k = `${sd}${i}`;
      if (sp.kind === "door") {
        els.push(<group key={k}>
          <SchoolDoor pos={[s * X1, 0, zc]} rotY={rotIn} w={0.92} h={2.13} leaf="#b8844e" frame="#7a2a34" style="slit" depth={WT} />
          {/* the lit classroom behind the vision slit */}
          <NoInk><mesh material={m.room} position={[s * (X1 + WT + 0.25), 1.4, zc]} rotation-y={rotIn}><planeGeometry args={[1.4, 2.2]} /></mesh></NoInk>
          <Poster id={(["spirit07", "talent07", "vote07"] as PosterId[])[i % 3]} pos={[xw, 1.35, zc + s * 0.62]} rotY={rotIn} w={0.34} tilt={0.03} />
        </group>);
      } else if (sp.kind === "board") {
        els.push(<CorkBoard key={k} era="e07" pos={[xw, 1.45, zc]} rotY={rotIn} w={len - 0.3} h={1.15} />);
      } else if (sp.kind === "flyers") {
        els.push(<group key={k}>
          <Poster id="spirit07" pos={[xw, 1.45, zc + 0.45]} rotY={rotIn} w={0.55} tilt={-0.02} />
          <Poster id="vote07" pos={[xw, 1.5, zc - 0.45]} rotY={rotIn} w={0.5} tilt={0.025} />
        </group>);
      } else if (sp.kind === "fountain") {
        els.push(<group key={k} position={[s * (X1 - 0.02), 0, zc]} rotation-y={rotIn}>
          <mesh material={m.steel} position={[0, 0.85, 0.2]} castShadow><boxGeometry args={[0.45, 0.12, 0.4]} /></mesh>
          <mesh material={m.steel} position={[0, 0.6, 0.06]}><boxGeometry args={[0.38, 0.4, 0.12]} /></mesh>
          <mesh material={m.steel} position={[0.12, 0.93, 0.26]}><cylinderGeometry args={[0.012, 0.015, 0.05, 8]} /></mesh>
        </group>);
      } else if (sp.kind === "trophy") {
        els.push(<group key={k} position={[s * (X1 - 0.01), 0, zc]} rotation-y={rotIn}>
          <mesh material={m.caseWood} position={[0, 0.45, 0.22]} castShadow receiveShadow><boxGeometry args={[len - 0.1, 0.9, 0.45]} /></mesh>
          <mesh material={m.velvet} position={[0, 1.55, 0.02]}><boxGeometry args={[len - 0.14, 1.3, 0.02]} /></mesh>
          {[0.92, 1.35, 1.78].map((y) => <mesh key={y} material={m.shelf} position={[0, y, 0.22]}><boxGeometry args={[len - 0.14, 0.015, 0.4]} /></mesh>)}
          {[0.92, 1.35, 1.78].flatMap((y, r) => Array.from({ length: 5 }, (_, c) => <mesh key={`${r}${c}`} geometry={cup} material={(r + c) % 3 ? m.gold : m.silver} position={[-len / 2 + 0.3 + c * ((len - 0.6) / 4), y + 0.008, 0.2]} scale={0.7 + ((r * 5 + c) % 4) * 0.2} castShadow />))}
          <mesh material={m.caseWood} position={[0, 2.24, 0.22]}><boxGeometry args={[len - 0.1, 0.08, 0.45]} /></mesh>
          <NoInk><mesh material={m.glass} position={[0, 1.57, 0.445]}><planeGeometry args={[len - 0.12, 1.34]} /></mesh></NoInk>
          <pointLight position={[0, 2.1, 0.25]} color="#fff0d0" intensity={0.8} distance={2} decay={2} />
        </group>);
      }
    });
  });
  // GO TIGERS banner over the right lockers, flyers taped on a few lockers, the EXIT sign over the end doors
  els.push(<mesh key="banner" material={m.banner} position={[X1 - 0.02, 2.55, -7.6]} rotation-y={-Math.PI / 2} castShadow><planeGeometry args={[2.8, 0.52]} /></mesh>);
  els.push(<Poster key="lp1" id="talent07" pos={[-(LX - 0.005), 1.45, -12.3]} rotY={Math.PI / 2} w={0.26} tilt={0.04} />);
  els.push(<Poster key="lp2" id="vote07" pos={[LX - 0.005, 1.5, -16.8]} rotY={-Math.PI / 2} w={0.26} tilt={-0.03} />);
  els.push(<Poster key="lp3" id="spirit07" pos={[LX - 0.005, 1.48, -0.6]} rotY={-Math.PI / 2} w={0.26} tilt={0.02} />);
  els.push(<group key="exit" position={[0, 2.72, Z0 + 0.06]}><mesh material={m.steel}><boxGeometry args={[0.34, 0.18, 0.06]} /></mesh><NoInk><mesh material={m.exit} position-z={0.031}><planeGeometry args={[0.3, 0.15]} /></mesh></NoInk></group>);
  els.push(<TrashCan key="trash" pos={[-1.2, 0, -16.0]} color="#3a5a8a" h={0.6} />);
  return <group>{els}</group>;
};

/** the glass double doors at the far end, daylight beyond */
const EndDoors: React.FC = () => {
  const m = useMemo(() => ({ frame: std("#b8bcc0", 0.3, 0.8), glass: new THREE.MeshStandardMaterial({ color: "#e0ecf2", roughness: 0.02, transparent: true, opacity: 0.18, depthWrite: false }), bar: std("#d8dadc", 0.25, 0.9) }), []);
  const z = Z0 - 0.06;
  return (
    <group>
      {[-0.95, -0.02, 0.02, 0.95].map((x, i) => <mesh key={i} material={m.frame} position={[x + (i % 2 ? -0.03 : 0.03) * (x < 0 ? 1 : -1), 1.12, z]} castShadow><boxGeometry args={[0.07, 2.25, 0.06]} /></mesh>)}
      {[-0.48, 0.48].map((x) => <group key={x}>
        <mesh material={m.frame} position={[x, 2.2, z]}><boxGeometry args={[0.9, 0.08, 0.06]} /></mesh>
        <mesh material={m.frame} position={[x, 0.15, z]}><boxGeometry args={[0.9, 0.3, 0.06]} /></mesh>
        <mesh material={m.bar} position={[x, 1.0, z + 0.06]}><boxGeometry args={[0.8, 0.06, 0.06]} /></mesh>
        <NoInk><mesh material={m.glass} position={[x, 1.2, z]}><planeGeometry args={[0.82, 1.9]} /></mesh></NoInk>
      </group>)}
      <mesh material={m.frame} position={[0, 2.29, z]}><boxGeometry args={[1.95, 0.06, 0.06]} /></mesh>
      <NoInk><mesh material={m.glass} position={[0, 2.45, z]}><planeGeometry args={[1.9, 0.3]} /></mesh></NoInk>
      <OutsideView pos={[0, 1.6, Z0 - 6]} rotY={0} w={14} h={7} kind="court" gain={1.5} />
    </group>
  );
};

// ---------------------------------------------------------------- the hall
export type Hallway07Props = { rig?: boolean; rigOverrides?: RigProps; lamps?: number; f?: number; shafts?: number };
export const Hallway07: React.FC<Hallway07Props> = ({ rig = true, rigOverrides, lamps = 1, f = 0, shafts = 0.05 }) => {
  const fixtures = useMemo(() => Array.from({ length: 17 }, (_, k) => 4.6 - k * 2.4), []);
  const sun = SCHOOL_RIGS.hall.sunWorld, dir: V3 = [-sun[0], -sun[1], -sun[2]];
  return (
    <group>
      {rig ? <LookRig {...SCHOOL_RIGS.hall} {...rigOverrides} /> : null}
      <HallShell />
      <Lockers />
      <Features />
      <EndDoors />
      {fixtures.map((z, k) => <Troffer key={k} pos={[0, H, z]} rotY={Math.PI / 2} on={lamps} light={k % 2 === 0 && z > -26 ? 1.6 : 0} color="#fff6e6" />)}
      {shafts > 0 ? <LightShaft corners={[[-0.9, 0.1, Z0 + 0.02], [0.9, 0.1, Z0 + 0.02], [0.9, 2.2, Z0 + 0.02], [-0.9, 2.2, Z0 + 0.02]]} dir={dir} len={7} color="#fff2d8" strength={shafts} f={f} /> : null}
    </group>
  );
};
