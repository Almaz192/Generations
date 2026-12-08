// 2017, the friend's bedroom (shot 14a): the same room box in "bed17": blush walls, light laminate, white door; a full
// bed with an upholstered headboard on the right wall (white waffle duvet, pillows, a plush, a throw at the foot), warm
// fairy lights swagged across the back wall above the window and along the headboard wall, invented brush posters taped
// up, a string of photos with clips, a nightstand with a little mushroom lamp, a white desk (closed laptop, desk lamp,
// round mirror), a round shag rug, a backpack, sheer curtains, night outside. `pillowLift` raises the near pillow
// (the phone goes under it at B17.phoneUnder).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { NoInk } from "../../../gen01/locations/house/kit";
import { RoomShell } from "./shell";
import { B17, RIGS, SHELL } from "./layout";
import { std, glow } from "./crt";
import { Drapes, FairySwag, TableLamp, cushionGeo, tex, useCloth } from "./furniture";
import { photoString, posterDream, posterPalm } from "./draw";

const { x0: X0, x1: X1, z0: Z0, h: H } = SHELL;
const BED = { x0: 0.72, x1: 2.76, z0: -2.05, z1: -0.65, top: 0.56 };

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

const Bed17: React.FC<{ pillowLift?: number }> = ({ pillowLift = 0 }) => {
  const head = useCloth("velour_velvet", "#dcc0bc", 1.5, 1, { normalScale: 0.6 });
  const duvet = usePBR(tex("waffle_pique_cotton", 10, 8, { color: "#f6f3ee", normalScale: 0.4 }));
  const throwM = usePBR(tex("curly_teddy_natural", 2, 3, { color: "#cdb6dc", normalScale: 1.1 }));
  const g = useMemo(() => ({
    base: cushionGeo(BED.x1 - BED.x0, 0.3, BED.z1 - BED.z0 + 0.06, 0.03), mattress: cushionGeo(BED.x1 - BED.x0 - 0.06, 0.22, BED.z1 - BED.z0 - 0.04, 0.05),
    head: cushionGeo(0.1, 1.05, BED.z1 - BED.z0 + 0.12, 0.04), duvet: duvetGeo(1.7, BED.z1 - BED.z0, 0.3), pillow: pillowGeo(),
    deco: cushionGeo(0.12, 0.38, 0.38, 0.06), plush: new THREE.SphereGeometry(0.09, 18, 12), throwG: duvetGeo(0.5, BED.z1 - BED.z0 + 0.04, 0.26, 7),
  }), []);
  const m = useMemo(() => ({ sheet: std("#f7f4f0", 0.85), pillow: std("#fbf9f6", 0.8), deco: std("#e9b8c0", 0.85), deco2: std("#bfd6d0", 0.85), plush: std("#c9a27a", 0.95), ear: std("#8a6a4a", 0.9) }), []);
  if (!head || !duvet || !throwM) return null;
  duvet.side = THREE.DoubleSide; throwM.side = THREE.DoubleSide;
  const zc = (BED.z0 + BED.z1) / 2, xc = (BED.x0 + BED.x1) / 2;
  const lift = pillowLift * 0.35;
  return (
    <group>
      <mesh geometry={g.base} material={head} position={[xc, 0.17, zc]} castShadow receiveShadow />
      <mesh geometry={g.mattress} material={m.sheet} position={[xc, 0.43, zc]} castShadow receiveShadow />
      <mesh geometry={g.head} material={head} position={[X1 - 0.05, 0.72, zc]} castShadow receiveShadow />
      <mesh geometry={g.duvet} material={duvet} position={[xc - 0.15, BED.top, zc]} castShadow receiveShadow />
      <mesh geometry={g.throwG} material={throwM} position={[BED.x0 + 0.27, BED.top + 0.05, zc]} castShadow receiveShadow />
      {/* sleeping pillows against the headboard (the near one lifts), decor pillows in front */}
      <mesh geometry={g.pillow} material={m.pillow} position={[2.48, BED.top + 0.1, -1.72]} rotation-z={0.35} castShadow receiveShadow />
      <group position={[2.62, BED.top + 0.04, -1.0]} rotation-x={lift}>
        <mesh geometry={g.pillow} material={m.pillow} position={[-0.14, 0.06, -0.04 * 0]} rotation-z={0.35} castShadow receiveShadow />
      </group>
      <mesh geometry={g.deco} material={m.deco} position={[2.24, BED.top + 0.2, -1.6]} rotation-z={0.3} castShadow />
      <mesh geometry={g.deco} material={m.deco2} position={[2.25, BED.top + 0.2, -1.14]} rotation={[0, 0.2, 0.3]} castShadow />
      <group position={[2.02, BED.top + 0.12, -1.38]}>
        <mesh geometry={g.plush} material={m.plush} castShadow />
        <mesh geometry={g.plush} material={m.plush} position-y={0.13} scale={0.7} castShadow />
        {[-1, 1].map((s) => <mesh key={s} geometry={g.plush} material={m.ear} position={[0, 0.2, s * 0.05]} scale={0.22} />)}
      </group>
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
      <group position={[X0 + 0.012, 1.35, z - 0.05]} rotation-y={Math.PI / 2}>
        <mesh material={m.rim}><torusGeometry args={[0.25, 0.012, 8, 48]} /></mesh>
        <mesh material={m.mirror} position-z={-0.002}><circleGeometry args={[0.25, 40]} /></mesh>
      </group>
      <TableLamp pos={[x - 0.05, 0.755, z - 0.4]} base="#f2efea" shade="#fbf6ee" h={0.5} on={0.7} light={0.45} />
      <group position={[x + 0.62, 0, z + 0.2]} rotation-y={-1.2}>
        <mesh material={m.chair} position-y={0.45} castShadow receiveShadow><boxGeometry args={[0.44, 0.04, 0.42]} /></mesh>
        <mesh material={m.chair} position={[0, 0.72, -0.2]} castShadow><boxGeometry args={[0.44, 0.5, 0.03]} /></mesh>
        {[[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].map(([dx, dz], i) => <mesh key={i} material={m.leg} position={[dx, 0.22, dz]}><cylinderGeometry args={[0.014, 0.012, 0.44, 8]} /></mesh>)}
      </group>
      {/* backpack slumped by the bed */}
      <group position={[0.55, 0, -0.5]} rotation-y={0.6}>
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

export type Bedroom17Props = { rig?: boolean; rigOverrides?: RigProps; pillowLift?: number; lights?: number; doorOpen?: number };
export const Bedroom17: React.FC<Bedroom17Props> = ({ rig = true, rigOverrides, pillowLift = 0, lights = 1, doorOpen = 1.1 }) => (
  <group>
    {rig ? <LookRig {...RIGS.bed17} {...rigOverrides} /> : null}
    <RoomShell dress="bed17" doorOpen={doorOpen} env={0.35} />
    <Drapes kind="sheer" color="#fbf4f2" open={0.9} />
    <ShagRug />
    <Bed17 pillowLift={pillowLift} />
    <Nightstand />
    <MushroomLamp pos={[2.56, 0.54, -0.4]} on={lights} />
    <Desk17 />
    <Decor17 />
    <FairySwag a={[-0.2, H - 0.12, Z0 + 0.04]} b={[2.72, H - 0.12, Z0 + 0.04]} n={5} sag={0.16} light={0.55 * lights} lights={3} />
    <FairySwag a={[X1 - 0.04, 1.56, -2.2]} b={[X1 - 0.04, 1.56, -0.5]} n={3} sag={0.12} light={0.45 * lights} lights={2} seed={5} />
    <pointLight position={[0.9, 1.5, Z0 + 0.4]} color="#3e5490" intensity={0.25} distance={2.4} decay={2} />
  </group>
);
export { BED };
void glow; void B17;
