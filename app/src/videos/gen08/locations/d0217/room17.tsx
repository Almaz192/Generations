// Video 08 (agent D): the Gen Z boy's bedroom 2017 = a copy of video 03's bedroom (gen03 rooms/bedroom17.tsx) re-dressed:
// cool blue-grey walls, the bed turned so its HEAD stands under the window (the window frames the boy's head, day /
// night shows behind him), navy duvet, a grey-blue pillow, no plush / round mirror, sneakers + a ball on the floor,
// the nightstand lamp to the right of the window. `tod` 0 = night .. 1 = day drives the window light, the lamp and the
// fairy lights; the window itself is <Outside tod/> (outside.tsx).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { RoomShell } from "./shell8";
import { Outside } from "./outside";
import { SHELL } from "../../../gen03/locations/rooms/layout";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { Drapes, FairySwag, TableLamp, cushionGeo, tex, useCloth } from "../../../gen03/locations/rooms/furniture";
import { photoString, posterDream, posterPalm } from "../../../gen03/locations/rooms/draw";

const { x0: X0, x1: X1, z0: Z0, h: H } = SHELL;
const BED = { x0: 0.72, x1: 2.76, z0: -2.05, z1: -0.65, top: 0.56 };
/** the old bed (head on the +x wall) is turned a quarter: its head ends on the back wall, centred on the window */
export const BED8 = { pos: [2.25, 0, 0.34] as V3, rotY: Math.PI / 2, top: 0.56, headZ: -2.4, cx: 0.9 };

/** duvet over a mattress footprint (length along x, head at +x): flat top with soft folds, drops on the near side (+z)
 *  and the foot (-x) */
function duvetGeo(L: number, Wd: number, drop: number, seed = 2) {
  const g = new THREE.PlaneGeometry(L + drop * 1.1, Wd + drop * 1.1, 64, 48);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const hl = L / 2, hw = Wd / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) - drop * 0.55 + 0.0, z = p.getZ(i) + drop * 0.55;
    let y = 0.03 * Math.sin(x * 7 + seed) * Math.sin(z * 6 + seed * 2) + 0.02 * Math.sin(x * 15 + z * 3) + 0.05 * Math.exp(-((x - 0.1) ** 2 + (z + 0.1) ** 2) * 5);
    if (x < -hl) { const d = -hl - x; x = -hl - 0.07 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) - 0.012 * Math.sin(z * 21 + seed); y = Math.min(y, 0) - d; }
    if (z > hw) { const d = z - hw; z = hw + 0.07 * Math.sin(Math.min(1, d / 0.1) * Math.PI / 2) + 0.012 * Math.sin(x * 19); y = Math.min(y, 0) - d; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
const pillowGeo = () => {
  const b = new RoundedBoxGeometry(0.42, 0.14, 0.62, 5, 0.07);
  const p = b.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * (1 - 0.3 * (x / 0.21) ** 2 - 0.25 * (z / 0.31) ** 2)); }
  b.computeVertexNormals();
  return b;
};

const Bed17: React.FC = () => {
  const head = useCloth("velour_velvet", "#4a5568", 1.5, 1, { normalScale: 0.6 });
  const duvet = usePBR(tex("waffle_pique_cotton", 10, 8, { color: "#5f7396", normalScale: 0.4 }));
  const throwM = usePBR(tex("curly_teddy_natural", 2, 3, { color: "#7d8fa8", normalScale: 1.1 }));
  const g = useMemo(() => ({
    base: cushionGeo(BED.x1 - BED.x0, 0.3, BED.z1 - BED.z0 + 0.06, 0.03), mattress: cushionGeo(BED.x1 - BED.x0 - 0.06, 0.22, BED.z1 - BED.z0 - 0.04, 0.05),
    head: cushionGeo(0.1, 0.78, BED.z1 - BED.z0 + 0.12, 0.04), duvet: duvetGeo(1.7, BED.z1 - BED.z0, 0.3), pillow: pillowGeo(),
    deco: cushionGeo(0.12, 0.38, 0.38, 0.06), plush: new THREE.SphereGeometry(0.09, 18, 12), throwG: duvetGeo(0.5, BED.z1 - BED.z0 + 0.04, 0.26, 7),
  }), []);
  const m = useMemo(() => ({ sheet: std("#e9edf2", 0.85), pillow: std("#dfe5ee", 0.8), deco: std("#3b4660", 0.85), deco2: std("#8aa0b8", 0.85), plush: std("#c9a27a", 0.95), ear: std("#8a6a4a", 0.9) }), []);
  if (!head || !duvet || !throwM) return null;
  duvet.side = THREE.DoubleSide; throwM.side = THREE.DoubleSide;
  const zc = (BED.z0 + BED.z1) / 2, xc = (BED.x0 + BED.x1) / 2;
  return (
    <group>
      <mesh geometry={g.base} material={head} position={[xc, 0.17, zc]} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position={[xc, 0.43, zc]} castShadow receiveShadow />
      <mesh geometry={g.head} material={head} position={[X1 - 0.05, 0.6, zc]} castShadow receiveShadow />
      <mesh geometry={g.duvet} material={duvet} position={[xc - 0.15, BED.top, zc]} castShadow receiveShadow />
      <mesh geometry={g.throwG} material={throwM} position={[BED.x0 + 0.27, BED.top + 0.05, zc]} castShadow receiveShadow />
      {/* one big pillow against the headboard, centred (the boy leans on it) */}
      <mesh geometry={g.pillow} material={m.pillow} position={[2.5, BED.top + 0.1, -1.35]} rotation-z={0.35} scale={[1, 1, 1.15]} castShadow receiveShadow />
    </group>
  );
};

const Nightstand: React.FC = () => {
  const m = useMemo(() => ({ wood: std("#f2efea", 0.5), knob: std("#c9a25a", 0.3, 0.9) }), []);
  return (
    <group position={[2.56, 0, -0.4]}>
      <mesh material={m.wood} position-y={0.27} castShadow receiveShadow><boxGeometry args={[0.4, 0.54, 0.38]} /></mesh>
      <mesh material={m.knob} position={[-0.205, 0.4, 0]}><sphereGeometry args={[0.012, 10, 8]} /></mesh>
    </group>
  );
};

const Desk17: React.FC = () => {
  const m = useMemo(() => ({ top: std("#f4f2ee", 0.45), leg: std("#d8c3a6", 0.5), lap: std("#c7c9cd", 0.3, 0.8), mirror: std("#cfd8e0", 0.05, 1), rim: std("#c9a25a", 0.3, 0.9), chair: std("#f0ece6", 0.55), bag: std("#3e5a7a", 0.8), strap: std("#2a3a50", 0.8) }), []);
  const g = useMemo(() => ({ bag: new RoundedBoxGeometry(0.3, 0.42, 0.18, 3, 0.06), pocket: new RoundedBoxGeometry(0.22, 0.16, 0.06, 2, 0.02) }), []);
  const x = X0 + 0.3, z = 0.65;
  return (
    <group>
      <mesh material={m.top} position={[x, 0.74, z]} castShadow receiveShadow><boxGeometry args={[0.55, 0.03, 1.1]} /></mesh>
      {[[-0.24, -0.5], [0.24, -0.5], [-0.24, 0.5], [0.24, 0.5]].map(([dx, dz], i) => <mesh key={i} material={m.leg} position={[x + dx, 0.37, z + dz]} castShadow><cylinderGeometry args={[0.015, 0.012, 0.74, 8]} /></mesh>)}
      <mesh material={m.lap} position={[x + 0.04, 0.765, z + 0.1]} rotation-y={0.12} castShadow><boxGeometry args={[0.24, 0.016, 0.34]} /></mesh>
      <TableLamp pos={[x - 0.05, 0.755, z - 0.4]} base="#f2efea" shade="#fbf6ee" h={0.5} on={0.7} light={0.45} />
      <group position={[x + 0.62, 0, z + 0.2]} rotation-y={-1.2}>
        <mesh material={m.chair} position-y={0.45} castShadow receiveShadow><boxGeometry args={[0.44, 0.04, 0.42]} /></mesh>
        <mesh material={m.chair} position={[0, 0.72, -0.2]} castShadow><boxGeometry args={[0.44, 0.5, 0.03]} /></mesh>
        {[[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].map(([dx, dz], i) => <mesh key={i} material={m.leg} position={[dx, 0.22, dz]}><cylinderGeometry args={[0.014, 0.012, 0.44, 8]} /></mesh>)}
      </group>
      {/* backpack slumped by the bed */}
      <group position={[-1.5, 0, 1.95]} rotation-y={0.9}>
        <mesh geometry={g.bag} material={m.bag} position-y={0.2} rotation-x={-0.25} castShadow />
        <mesh geometry={g.pocket} material={m.strap} position={[0, 0.16, 0.1]} rotation-x={-0.25} castShadow />
      </group>
    </group>
  );
};

const Decor17: React.FC = () => {
  const m = useMemo(() => ({
    dream: new THREE.MeshStandardMaterial({ map: posterDream(), roughness: 0.85 }), palm: new THREE.MeshStandardMaterial({ map: posterPalm(), roughness: 0.85 }),
    photos: new THREE.MeshStandardMaterial({ map: photoString(), transparent: true, alphaTest: 0.4, roughness: 0.8 }), wire: std("#3a3430", 0.6),
    tape: new THREE.MeshStandardMaterial({ color: "#fff3c8", roughness: 0.9, transparent: true, opacity: 0.8 }),
  }), []);
  const z = Z0 + 0.005;
  return (
    <group>
      <mesh material={m.dream} position={[-0.95, 1.55, z]} rotation-z={0.025} receiveShadow><planeGeometry args={[0.42, 0.59]} /></mesh>
      <mesh material={m.palm} position={[-0.38, 1.42, z]} rotation-z={-0.03} receiveShadow><planeGeometry args={[0.38, 0.53]} /></mesh>
      {[[-1.12, 1.83], [-0.78, 1.84], [-0.53, 1.67], [-0.22, 1.67]].map(([x, y], i) => <mesh key={i} material={m.tape} position={[x, y, z + 0.004]} rotation-z={0.5 - (i % 2)}><planeGeometry args={[0.07, 0.022]} /></mesh>)}
      <mesh material={m.photos} position={[2.22, 1.28, z + 0.004]}><planeGeometry args={[0.52, 0.26]} /></mesh>
      <mesh material={m.wire} position={[2.22, 1.39, z + 0.006]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.0015, 0.0015, 0.56, 4]} /></mesh>
    </group>
  );
};

const ShagRug: React.FC = () => {
  const teddy = usePBR(tex("curly_teddy_natural", 3, 3, { color: "#f2ede6", normalScale: 1.4 }));
  const geo = useMemo(() => new THREE.CircleGeometry(0.85, 64), []);
  if (!teddy) return null;
  return <mesh geometry={geo} material={teddy} rotation-x={-Math.PI / 2} position={[1.05, 0.004, 0.25]} scale={[1.15, 0.9, 1]} receiveShadow />;
};

/** small mushroom lamp on the nightstand (warm, a visible source) */
const MushroomLamp: React.FC<{ pos: V3; on?: number }> = ({ pos, on = 1 }) => {
  const m = useMemo(() => ({ base: std("#f4efe8", 0.4), shade: new THREE.MeshStandardMaterial({ color: "#fff6e6", emissive: "#ffc98a", emissiveIntensity: 2.8 * on, roughness: 0.6 }) }), [on]);
  return (
    <group position={pos}>
      <mesh material={m.base} position-y={0.08} castShadow><cylinderGeometry args={[0.03, 0.05, 0.16, 18]} /></mesh>
      <NoInk><mesh material={m.shade} position-y={0.16}><sphereGeometry args={[0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></NoInk>
      {on > 0 ? <pointLight position={[0, 0.22, 0]} color="#ffbf7a" intensity={0.9 * on} distance={0} decay={1.8} /> : null}
    </group>
  );
};

const mixHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/** a pair of sneakers + a basketball on the floor (a teen boy's room) */
const FloorStuff: React.FC = () => {
  const g = useMemo(() => ({ shoe: new RoundedBoxGeometry(0.1, 0.09, 0.28, 3, 0.04), sole: new RoundedBoxGeometry(0.105, 0.03, 0.3, 2, 0.012) }), []);
  const m = useMemo(() => ({ shoe: std("#e9e9ee", 0.7), sole: std("#2a2a30", 0.8), red: std("#c4402f", 0.7), ball: std("#d8742c", 0.85), line: std("#2a1a10", 0.9) }), []);
  return (
    <group>
      {[[-1.12, 0.55, 0.4], [-0.92, 0.5, 0.55]].map(([x, z, r], i) => (
        <group key={i} position={[x + 2.2, 0, z + 1.1]} rotation-y={r}>
          <mesh geometry={g.sole} material={m.sole} position-y={0.015} castShadow />
          <mesh geometry={g.shoe} material={m.shoe} position-y={0.075} castShadow />
          <mesh material={m.red} position={[0, 0.12, -0.03]}><boxGeometry args={[0.09, 0.012, 0.1]} /></mesh>
        </group>
      ))}
      <group position={[2.2, 0.12, 1.2]}>
        <mesh material={m.ball} castShadow><sphereGeometry args={[0.12, 20, 14]} /></mesh>
        <mesh material={m.line} rotation-x={Math.PI / 2}><torusGeometry args={[0.1205, 0.0025, 6, 40]} /></mesh>
        <mesh material={m.line}><torusGeometry args={[0.1205, 0.0025, 6, 40]} /></mesh>
      </group>
    </group>
  );
};

export type Bedroom8Props = { tod?: number; lights?: number; doorOpen?: number; rig?: boolean };
/** `tod` 0 = night .. 1 = day */
export const Bedroom8: React.FC<Bedroom8Props> = ({ tod = 0, lights = 1, doorOpen = 1.0, rig = true }) => {
  const lamp = lights * (1 - 0.75 * tod), fairy = lights * (1 - 0.55 * tod);
  return (
    <group>
      {rig ? (
        <LookRig look="interior" keyColor={mixHex("#8fa8e8", "#ffe6bd", tod)} sunWorld={[0.15, 0.55, -1]} keyI={0.16 + 1.2 * tod} fillI={0.3 + 0.5 * tod}
          sky={mixHex("#3a4668", "#e8f0ff", tod)} ground={mixHex("#2a2430", "#9a8a78", tod)} target={[0.9, 0.9, -1.0]} shadowSize={4.5} background={false} envI={0.22 + 0.2 * tod} />
      ) : null}
      <RoomShell dress="boy17" doorOpen={doorOpen} env={0.3 + 0.15 * tod} />
      <Outside tod={tod} />
      <Drapes kind="sheer" color="#f1efe8" open={1} />
      <ShagRug />
      <group position={BED8.pos} rotation-y={BED8.rotY}><Bed17 /></group>
      <group position={[1.85 - 2.56, 0, -2.15 + 0.4]}>
        <Nightstand />
        <MushroomLamp pos={[2.56, 0.54, -0.4]} on={lamp} />
      </group>
      <Desk17 />
      <Decor17 />
      <FloorStuff />
      <FairySwag a={[-0.2, H - 0.12, Z0 + 0.04]} b={[2.72, H - 0.12, Z0 + 0.04]} n={5} sag={0.16} light={0.55 * fairy} lights={3} />
      <FairySwag a={[X1 - 0.04, 1.56, -2.2]} b={[X1 - 0.04, 1.56, -0.5]} n={3} sag={0.12} light={0.45 * fairy} lights={2} seed={5} />
      {/* the window's light: cold moon glow by night, warm daylight by day (a visible source: the window) */}
      <pointLight position={[0.9, 1.5, Z0 + 0.35]} color={mixHex("#4a6ac8", "#fff0d4", tod)} intensity={0.35 + 3.2 * tod} distance={4.5} decay={2} />
    </group>
  );
};
void glow;
