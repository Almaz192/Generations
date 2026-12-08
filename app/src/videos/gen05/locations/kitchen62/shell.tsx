// Video 05, 1962 kitchen: the room box. A copy of video 03's RoomShell (gen03/locations/rooms/shell.tsx, unchanged
// there) re-dressed for 1962 and re-centred for the dollhouse: butter walls, checkered linoleum, the doorway to a
// warm-lit hall (open slab door), the double-hung window with a late-afternoon suburb outside (sky, lawn, a picket fence,
// pastel houses across, a maple), outlets, baseboards, crown. `front` = the front wall (+z); `lite` keeps the box and
// the window but drops the hall light, the street and the sky dome (a small sky card behind the window instead; the hall
// shrinks to stay inside the room's x footprint) - the dollhouse shows the room from outside.
// Reflections: a tiny procedural environment of the room's own light sources (PMREM, built once per renderer).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { usePBR, useSceneState } from "../../../../engine/assets";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, paint, prism } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { untone } from "../../../../engine/tone";
import { S62 } from "./layout";
import { checkerFloor } from "./draw";

const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wt: WT, door: DOOR, win: WIN } = S62;
const XC = (X0 + X1) / 2, ZC = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
export const WALL62 = "#f4e4b4", TRIM62 = "#f6f0e0";

// ---------------------------------------------------------------- room environment (reflections only)
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function roomEnv(gl: THREE.WebGLRenderer) {
  const hit = envCache.get(gl);
  if (hit) return hit;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: new THREE.Color("#6a5a40"), side: THREE.BackSide }));
  box.position.set(XC, H / 2, ZC); s.add(box);
  const spots: { c: string; k: number; p: V3; s: V3 }[] = [
    { c: "#fff2dc", k: 4, p: [-0.45, 2.45, -0.85], s: [0.4, 0.04, 0.4] },          // ceiling fixture
    { c: "#ffd9a0", k: 2.6, p: [0.95, 1.5, Z0 + 0.02], s: [1.2, 1.05, 0.02] },      // the window (afternoon)
    { c: "#ffcf8f", k: 1.2, p: [-1.78, 1.1, Z0 - 0.3], s: [0.8, 2, 0.02] },         // the hall
  ];
  for (const sp of spots) { const q = new THREE.Mesh(new THREE.BoxGeometry(...sp.s), new THREE.MeshBasicMaterial({ color: new THREE.Color(sp.c).multiplyScalar(sp.k) })); q.position.set(...sp.p); s.add(q); }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  envCache.set(gl, t);
  return t;
}
const RoomEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.5 }) => {
  const { gl, scene } = useThree();
  useSceneState(scene, `g05k62|${intensity}`, () => ({ environment: roomEnv(gl), environmentIntensity: intensity }));
  return null;
};

// ---------------------------------------------------------------- outside the window: a 1962 street, late afternoon
const AfternoonSky: React.FC = () => {
  const mat = useMemo(() => {
    const v = (s: string) => { const t = untone(s); return new THREE.Vector3(t.r, t.g, t.b); };
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: v("#6f9fd8") }, uMid: { value: v("#a9c6e6") }, uHor: { value: v("#f2dcb6") } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; varying vec3 vP;
        void main(){ float h = clamp(vP.y, 0.0, 1.0);
          vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.2, h)); c = mix(c, uTop, smoothstep(0.2, 0.75, h));
          gl_FragColor = vec4(c, 1.0); }`,
    });
  }, []);
  return <NoInk><mesh material={mat} renderOrder={-10}><sphereGeometry args={[90, 32, 16]} /></mesh></NoInk>;
};
/** lite (dollhouse): no sky dome round the whole scene, only a small sky + lawn card just behind the window */
const SkyCard: React.FC = () => {
  const mat = useMemo(() => {
    const v = (s: string) => { const t = untone(s); return new THREE.Vector3(t.r, t.g, t.b); };
    return new THREE.ShaderMaterial({
      fog: false,
      uniforms: { uTop: { value: v("#8fb4e0") }, uHor: { value: v("#f2dcb6") }, uLawn: { value: v("#8fae62") } },
      vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uLawn; varying vec2 vU;
        void main(){ vec3 c = mix(uHor, uTop, smoothstep(0.3, 0.95, vU.y)); c = mix(uLawn, c, step(0.22, vU.y));
          gl_FragColor = vec4(c, 1.0); }`,
    });
  }, []);
  return (
    <NoInk><mesh material={mat} position={[(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2 - 0.1, Z0 - WT - 0.35]}>
      <planeGeometry args={[WIN.x1 - WIN.x0 + 1.0, WIN.y1 - WIN.y0 + 0.9]} />
    </mesh></NoInk>
  );
};
const Street62: React.FC = () => {
  const g = useMemo(() => {
    const b = new Build();
    const houses = [{ x: -6, z: -20, w: 8, d: 7, h: 3.0, k: 0 }, { x: 5, z: -21, w: 9, d: 7, h: 3.1, k: 1 }, { x: 16, z: -19, w: 8, d: 7, h: 3.0, k: 0 }];
    const wins: V3[] = [];
    houses.forEach((hs, i) => {
      b.at([hs.x, 0, hs.z], 0, () => {
        b.box(`house${hs.k}`, hs.w, hs.h, hs.d, [0, hs.h / 2, 0], [0, 0, 0], 2);
        b.add("roof", prism([[-hs.w / 2 - 0.5, 0], [hs.w / 2 + 0.5, 0], [0, 1.6]], hs.d + 1, 2), [0, hs.h, hs.d / 2 + 0.5]);
        b.box("trim", 1.0, 2.0, 0.06, [hs.w * 0.15, 1.0, hs.d / 2 + 0.03]);
      });
      for (const x of [-hs.w * 0.32, hs.w * 0.4]) wins.push([hs.x + x, 1.55, hs.z + hs.d / 2 + 0.04]);
      void i;
    });
    // picket fence along the yard, 7 m out
    for (let x = -9; x <= 9; x += 0.16) b.box("picket", 0.08, 0.95, 0.025, [x, 0.48, -7.5]);
    b.box("picket", 18.4, 0.07, 0.03, [0, 0.72, -7.48]).box("picket", 18.4, 0.07, 0.03, [0, 0.3, -7.48]);
    return { geo: b.done(), wins };
  }, []);
  const m = useMemo(() => ({
    house0: paint("#a9d3c6", 0.9), house1: paint("#f1d79a", 0.9), roof: paint("#6a5a56", 0.95), trim: paint("#f4f0e6", 0.6),
    picket: paint("#f6f2ea", 0.7), lawn: paint("#7da45a", 1), street: paint("#8a8682", 1), win: paint("#4a5a6a", 0.3),
    leaves: paint("#5f8a3e", 1), trunk: paint("#5a4030", 1),
  }), []);
  return (
    <NoInk>
      {Object.entries(g.geo).map(([k, geo]) => <mesh key={k} geometry={geo} material={(m as unknown as Record<string, THREE.Material>)[k]} />)}
      {g.wins.map((p, i) => <mesh key={i} position={p} material={m.win}><planeGeometry args={[1.0, 1.1]} /></mesh>)}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, -14]} material={m.lawn}><planeGeometry args={[80, 26]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -13.5]} material={m.street}><planeGeometry args={[80, 5]} /></mesh>
      {/* a maple in the yard (left of the window view) */}
      <mesh position={[-2.6, 1.6, -9]} material={m.trunk}><cylinderGeometry args={[0.16, 0.24, 3.2, 8]} /></mesh>
      {[[-2.6, 4.0, -9, 2.0], [-1.4, 3.5, -9.4, 1.5], [-3.6, 3.4, -8.8, 1.4], [-2.4, 5.0, -9.3, 1.4]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} material={m.leaves}><icosahedronGeometry args={[r, 1]} /></mesh>)}
    </NoInk>
  );
};

// ---------------------------------------------------------------- the open door + hall
/** a flat slab door (1962), hinged on the doorway's left jamb, swung into the hall by `open` radians */
const DoorLeaf: React.FC<{ open?: number }> = ({ open = 1.45 }) => {
  const dw = DOOR.x1 - DOOR.x0 - 0.02, dh = DOOR.h - 0.02;
  const m = useMemo(() => ({ leaf: paint("#b98a5a", 0.55), knob: new THREE.MeshStandardMaterial({ color: "#d9d4c6", roughness: 0.25, metalness: 0.9 }) }), []);
  return (
    <group position={[DOOR.x0 + 0.01, 0, Z0 - WT / 2]} rotation-y={open}>
      <mesh material={m.leaf} position={[dw / 2, dh / 2, 0]} castShadow receiveShadow><boxGeometry args={[dw, dh, 0.035]} /></mesh>
      <mesh material={m.knob} position={[dw - 0.07, 0.95, 0.04]}><sphereGeometry args={[0.026, 14, 10]} /></mesh>
      <mesh material={m.knob} position={[dw - 0.07, 0.95, -0.04]}><sphereGeometry args={[0.026, 14, 10]} /></mesh>
    </group>
  );
};
/** the hall behind the doorway: a box (wallpaper-ish warm paint), wood floor, a framed picture, a ceiling light */
const Hall: React.FC<{ light: number; floor: THREE.Material; lite?: boolean }> = ({ light, floor, lite = false }) => {
  const m = useMemo(() => ({ wall: new THREE.MeshStandardMaterial({ color: "#e6cfa0", roughness: 0.95, side: THREE.BackSide }), trim: paint(TRIM62, 0.5), glow: new THREE.MeshStandardMaterial({ color: "#fff4e0", emissive: "#ffd9a0", emissiveIntensity: 2.2 * Math.max(0.3, light), roughness: 0.6 }) }), [light]);
  // lite: a compact hall that stays inside the room's x footprint and only 0.9 m deep (neighbours in the dollhouse row)
  const cx = (DOOR.x0 + DOOR.x1) / 2, hd = lite ? 0.9 : 2.0, hz = Z0 - WT - hd / 2;
  const hx = lite ? cx + 0.25 : cx + 0.6, hw = lite ? 1.7 : 3.4;
  return (
    <group>
      <mesh material={m.wall} position={[hx, H / 2, hz]} receiveShadow><boxGeometry args={[hw, H, hd]} /></mesh>
      <mesh material={floor} rotation-x={-Math.PI / 2} position={[hx, 0.002, hz]} receiveShadow><planeGeometry args={[hw, hd]} /></mesh>
      <mesh material={m.trim} position={[cx - 0.05, 1.45, hz - hd / 2 + 0.02]}><boxGeometry args={[0.46, 0.56, 0.03]} /></mesh>
      <mesh position={[cx - 0.05, 1.45, hz - hd / 2 + 0.04]}><planeGeometry args={[0.36, 0.46]} /><meshStandardMaterial color="#8a9a7a" roughness={0.9} /></mesh>
      <mesh material={m.glow} position={[cx + 0.2, H - 0.05, hz]}><sphereGeometry args={[0.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      {light > 0 ? <pointLight position={[cx + 0.2, H - 0.3, hz]} color="#ffcf8f" intensity={1.6 * light} distance={4.5} decay={2} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- the shell
export type Shell62Props = { doorOpen?: number; env?: number; front?: boolean; ceiling?: boolean; lite?: boolean; hallLight?: number };
export const Shell62: React.FC<Shell62Props> = ({ doorOpen = 1.45, env = 0.5, front = true, ceiling = true, lite = false, hallLight = 1 }) => {
  const wallM = usePBR(TX("painted_plaster_wall", "arm", { color: WALL62, normalScale: 0.45, repeat: [1, 1] }));
  const ceilM = usePBR(TX("plastered_wall_04", "arm", { color: "#f4efe2", repeat: [2, 2] }));
  const plain = useMemo(() => {
    const t = checkerFloor().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 1.2, D / 1.2); t.anisotropy = 8; t.needsUpdate = true;
    return {
      floor: new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0 }),
      hallFloor: paint("#9a6a42", 0.6),
      trim: paint(TRIM62, 0.45),
      glass: new THREE.MeshStandardMaterial({ color: "#c9d6e6", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false }),
      plate: paint("#f4f1ea", 0.35),
    };
  }, []);
  if (wallM && wallM.userData.k62 !== 1) { const c = new THREE.Color(WALL62); wallM.color.setRGB(c.r * 1.22, c.g * 1.22, c.b * 1.22); wallM.userData.k62 = 1; }
  const geo = useMemo(() => {
    const b = new Build();
    const zb = Z0 - WT / 2;
    const wb = (z: number, xa: number, xb: number, ya: number, yb: number) => b.box("wall", xb - xa, yb - ya, WT, [(xa + xb) / 2, (ya + yb) / 2, z], [0, 0, 0], 2);
    wb(zb, X0 - WT, DOOR.x0, 0, H); wb(zb, DOOR.x1, WIN.x0, 0, H); wb(zb, WIN.x1, X1 + WT, 0, H);
    wb(zb, DOOR.x0, DOOR.x1, DOOR.h, H); wb(zb, WIN.x0, WIN.x1, 0, WIN.y0); wb(zb, WIN.x0, WIN.x1, WIN.y1, H);
    if (front) wb(Z1 + WT / 2, X0 - WT, X1 + WT, 0, H);
    b.box("wall", WT, H, D + WT, [X0 - WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 2);
    b.box("wall", WT, H, D + WT, [X1 + WT / 2, H / 2, ZC - WT / 2], [0, 0, 0], 2);
    if (ceiling) b.box("ceil", W + 0.24, 0.1, D + WT, [XC, H + 0.05, ZC - WT / 2], [0, 0, 0], 2);
    b.at([(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0], 0, () => addWindow(b, { w: WIN.x1 - WIN.x0, h: WIN.y1 - WIN.y0, depth: WT, stool: true, casing: 0.1, panes: [2, 2] }));
    for (const x of [DOOR.x0 - 0.05, DOOR.x1 + 0.05]) b.box("trim", 0.1, DOOR.h + 0.05, 0.03, [x, (DOOR.h + 0.05) / 2, Z0 + 0.015]);
    b.box("trim", DOOR.x1 - DOOR.x0 + 0.2, 0.11, 0.035, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h + 0.08, Z0 + 0.017]);
    b.box("trim", 0.03, DOOR.h, WT, [DOOR.x0 + 0.015, DOOR.h / 2, zb]).box("trim", 0.03, DOOR.h, WT, [DOOR.x1 - 0.015, DOOR.h / 2, zb]);
    b.box("trim", DOOR.x1 - DOOR.x0, 0.03, WT, [(DOOR.x0 + DOOR.x1) / 2, DOOR.h - 0.015, zb]);
    const bb = 0.1, bt = 0.016, cr = 0.06;
    b.box("trim", bt, bb, D, [X0 + bt / 2, bb / 2, ZC]).box("trim", bt, bb, D, [X1 - bt / 2, bb / 2, ZC]);
    b.box("trim", DOOR.x0 - 0.1 - X0, bb, bt, [(X0 + DOOR.x0 - 0.1) / 2, bb / 2, Z0 + bt / 2]).box("trim", X1 - DOOR.x1 - 0.1, bb, bt, [(DOOR.x1 + 0.1 + X1) / 2, bb / 2, Z0 + bt / 2]);
    if (front) b.box("trim", W, bb, bt, [XC, bb / 2, Z1 - bt / 2]);
    for (const [w, d, p] of [[cr, D, [X0 + cr / 2, H - cr / 2, ZC]], [cr, D, [X1 - cr / 2, H - cr / 2, ZC]], [W, cr, [XC, H - cr / 2, Z0 + cr / 2]]] as [number, number, V3][]) b.box("trim", w, cr, d, p);
    if (front) b.box("trim", W, cr, cr, [XC, H - cr / 2, Z1 - cr / 2]);
    for (const p of [[X1 - 0.005, 0.32, -1.0], [X1 - 0.005, 0.32, 1.2], [X0 + 0.005, 0.32, 1.0], [X0 + 0.005, 0.32, -1.0]] as V3[]) b.box("plate", 0.01, 0.115, 0.072, p);
    b.box("plate", 0.075, 0.12, 0.01, [DOOR.x1 + 0.2, 1.22, Z0 + 0.005]);
    return b.done();
  }, [front, ceiling]);
  if (!wallM || !ceilM) return null;
  const mats: Record<string, THREE.Material> = { wall: wallM, ceil: ceilM, ...plain };
  return (
    <group>
      {!lite ? <RoomEnv intensity={env} /> : null}
      <mesh rotation-x={-Math.PI / 2} position={[XC, 0, ZC]} material={plain.floor} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={mats.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={mats[k]} castShadow={k !== "ceil" && k !== "wall" && k !== "trim"} receiveShadow />))}
      <DoorLeaf open={doorOpen} />
      <Hall light={lite ? 0 : hallLight} floor={plain.hallFloor} lite={lite} />
      {lite ? <SkyCard /> : <AfternoonSky />}
      {!lite ? <Street62 /> : null}
    </group>
  );
};
