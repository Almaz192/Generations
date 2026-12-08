// 2002, the friend's living room on a weekday evening (shots 10a, 11, 12): the shell in "live02" (beige walls with a
// country wallpaper border, wall-to-wall beige carpet, oak 6-panel door to a lit hall), lit mostly by the CRT game:
// CRT on an oak stand (VCR blinking 12:00, logo-less console, two corded controllers), two vinyl beanbags, an old
// overstuffed couch with an afghan under a window of blue dusk (mini blinds half up, burgundy drapes), a VHS shelf,
// a small table lamp, a coffee table with soda cans and chips, a pizza box on the carpet, a ceiling fan (off).
// Marks / cameras: layout.ts R02 + cams.ts.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import { LookRig, RigProps } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Model } from "../../../gen01/locations/house/kit";
import { RoomShell } from "./shell";
import { R02, RIGS, SHELL } from "./layout";
import { CRT, TVStand, Controller, Cable, std } from "./crt";
import { Beanbag, Can, Drapes, Frame, MiniBlinds, TableLamp, cushionGeo, useCloth } from "./furniture";
import { spineStrip, pizzaLid } from "./draw";
import { paintTex } from "../../../gen01/paint";
import { B } from "../../../gen01/locations/genz/draw";

const { z0: Z0 } = SHELL;

// ---------------------------------------------------------------- the old couch (overstuffed, rolled arms, skirt)
export const OldCouch: React.FC<{ pos: V3; color?: string; afghan?: boolean }> = ({ pos, color = "#a8927a", afghan = true }) => {
  const velvet = useCloth("velour_velvet", color, 2.2, 1.2, { normalScale: 0.8 });
  const afg = useMemo(() => {
    // granny-square afghan (brush-drawn squares)
    const t = paintTex("g03-afghan", 512, 512, (g) => {
      const cols = ["#c0563f", "#e8b84a", "#5f8a5a", "#3d5a8a", "#efe3c6"];
      g.fillStyle = "#2a2420"; g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const x = c * 128 + 64, y = r * 128 + 64;
        for (let k = 0; k < 3; k++) B.fill(g, B.wobble(B.roundPoly([[x - 56 + k * 16, y - 56 + k * 16], [x + 56 - k * 16, y - 56 + k * 16], [x + 56 - k * 16, y + 56 - k * 16], [x - 56 + k * 16, y + 56 - k * 16]], 6), 1.5, r * 9 + c * 3 + k, true), cols[(r + c + k) % cols.length]);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide });
  }, []);
  const g = useMemo(() => {
    const drape = new THREE.PlaneGeometry(1.1, 0.9, 30, 24);
    const p = drape.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = (y + 0.45) / 0.9; // u: 0 front-bottom .. 1 behind the back
      // over the back cushion top: a bend, front part hangs down the back cushion face
      const ang = Math.min(1, Math.max(0, (u - 0.45) / 0.25)) * Math.PI * 0.55;
      const yy = u < 0.45 ? 0.38 + u * 0.75 : 0.72 + Math.sin(ang) * 0.08;
      const zz = u < 0.45 ? 0.12 + u * 0.05 : 0.14 - (1 - Math.cos(ang)) * 0.25 - Math.max(0, u - 0.7) * 0.5;
      p.setXYZ(i, x + 0.02 * Math.sin(y * 9), yy + 0.015 * Math.sin(x * 14), zz + 0.018 * Math.sin(x * 11 + y * 4));
    }
    drape.computeVertexNormals();
    return {
      frame: cushionGeo(2.15, 0.36, 0.92, 0.06), seat: cushionGeo(0.66, 0.17, 0.66, 0.07), back: cushionGeo(0.66, 0.5, 0.2, 0.08),
      arm: new THREE.CylinderGeometry(0.15, 0.15, 0.9, 24), armFace: new THREE.CylinderGeometry(0.16, 0.16, 0.05, 24),
      armBody: cushionGeo(0.22, 0.42, 0.9, 0.06), skirt: new THREE.BoxGeometry(2.14, 0.16, 0.9), drape,
    };
  }, []);
  if (!velvet) return null;
  const sy = 0.36;
  return (
    <group position={pos}>
      <mesh geometry={g.skirt} material={velvet} position={[0, 0.09, 0.01]} castShadow receiveShadow />
      <mesh geometry={g.frame} material={velvet} position={[0, 0.27, 0]} castShadow receiveShadow />
      {[-0.67, 0, 0.67].map((x, i) => <mesh key={i} geometry={g.seat} material={velvet} position={[x, sy + 0.12, 0.08]} rotation-x={-0.03} castShadow receiveShadow />)}
      {[-0.67, 0, 0.67].map((x, i) => <mesh key={i} geometry={g.back} material={velvet} position={[x, sy + 0.44, -0.3]} rotation-x={-0.16} castShadow receiveShadow />)}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.05, 0, 0]}>
          <mesh geometry={g.armBody} material={velvet} position={[0, 0.45, 0]} castShadow receiveShadow />
          <mesh geometry={g.arm} material={velvet} position={[s * 0.02, 0.66, 0]} rotation-x={Math.PI / 2} castShadow receiveShadow />
          <mesh geometry={g.armFace} material={velvet} position={[s * 0.02, 0.66, 0.46]} rotation-x={Math.PI / 2} />
        </group>
      ))}
      {afghan ? <mesh geometry={g.drape} material={afg} position={[0.45, 0.02, -0.38]} castShadow receiveShadow /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- VHS / DVD shelf
export const VHSShelf: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const oak = useCloth("dark_wood", "#c8925a", 0.8, 1.8);
  const rows = useMemo(() => [0, 1, 2, 3].map((k) => {
    const map = spineStrip(k * 7 + 3);
    return [std("#141416", 0.7), std("#141416", 0.7), std("#141416", 0.7), std("#141416", 0.7), new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.5, roughness: 0.6 }), std("#141416", 0.7)];
  }), []);
  const misc = useMemo(() => ({ dark: std("#202024", 0.5), mag: std("#b84a3a", 0.8), mag2: std("#3a6a9a", 0.8), photo: new THREE.MeshStandardMaterial({ color: "#a9c1d8", roughness: 0.8 }) }), []);
  if (!oak) return null;
  const W = 0.8, Hh = 1.8, D = 0.32, ys = [0.06, 0.42, 0.78, 1.14, 1.5];
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={oak} position={[-W / 2 + 0.015, Hh / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.03, Hh, D]} /></mesh>
      <mesh material={oak} position={[W / 2 - 0.015, Hh / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.03, Hh, D]} /></mesh>
      <mesh material={oak} position={[0, Hh - 0.015, 0]} castShadow receiveShadow><boxGeometry args={[W, 0.03, D]} /></mesh>
      <mesh material={oak} position={[0, Hh / 2, -D / 2 + 0.005]} receiveShadow><boxGeometry args={[W - 0.04, Hh, 0.01]} /></mesh>
      {ys.map((y, i) => <mesh key={i} material={oak} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[W - 0.04, 0.025, D - 0.01]} /></mesh>)}
      {/* tapes: a row box per shelf with the spine strip on its front face */}
      {[0.42, 0.78, 1.14].map((y, i) => <mesh key={i} material={rows[i]} position={[i === 1 ? -0.05 : 0, y + 0.0125 + 0.075, 0.02]} castShadow><boxGeometry args={[i === 1 ? 0.64 : W - 0.06, 0.15, 0.19]} /></mesh>)}
      {/* bottom shelf: magazines + a boom box-ish stereo; top: game cases leaning + a framed photo */}
      <mesh material={misc.dark} position={[0.12, 0.06 + 0.0125 + 0.12, 0.0]} castShadow><boxGeometry args={[0.46, 0.24, 0.24]} /></mesh>
      {[0, 1, 2, 3].map((k) => <mesh key={k} material={k % 2 ? misc.mag : misc.mag2} position={[-0.27, 0.075 + k * 0.012, 0.02]} rotation-y={k * 0.08}><boxGeometry args={[0.21, 0.01, 0.28]} /></mesh>)}
      <mesh material={rows[3]} position={[-0.08, 1.5 + 0.0125 + 0.07, 0.03]} rotation-z={-0.18} castShadow><boxGeometry args={[0.5, 0.14, 0.15]} /></mesh>
      <group position={[0.27, 1.5 + 0.0125, 0.05]} rotation-x={-0.12}>
        <mesh material={misc.dark} position-y={0.1}><boxGeometry args={[0.15, 0.2, 0.015]} /></mesh>
        <mesh material={misc.photo} position={[0, 0.1, 0.009]}><planeGeometry args={[0.12, 0.16]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- small stuff
const CoffeeTable02: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const oak = useCloth("dark_wood", "#c8925a", 1.1, 0.6);
  const chips = useMemo(() => ({ bowl: std("#e9e1d0", 0.4, 0, { side: THREE.DoubleSide }), chip: std("#e8b24a", 0.6), remote: std("#1c1c1f", 0.5) }), []);
  if (!oak) return null;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh material={oak} position-y={0.42} castShadow receiveShadow><boxGeometry args={[1.05, 0.04, 0.55]} /></mesh>
      <mesh material={oak} position-y={0.12} receiveShadow><boxGeometry args={[0.95, 0.025, 0.45]} /></mesh>
      {[[-0.47, -0.23], [0.47, -0.23], [-0.47, 0.23], [0.47, 0.23]].map(([x, z], i) => <mesh key={i} material={oak} position={[x, 0.2, z]} castShadow><boxGeometry args={[0.05, 0.4, 0.05]} /></mesh>)}
      <Can pos={[-0.3, 0.501, 0.08]} />
      <Can pos={[-0.18, 0.501, -0.1]} color="#2d5fb0" band="#e8e2d0" rotY={1.2} />
      <group position={[0.18, 0.44, 0.02]}>
        <mesh material={chips.bowl} position-y={0.05}><sphereGeometry args={[0.13, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
        {Array.from({ length: 14 }, (_, i) => <mesh key={i} material={chips.chip} position={[Math.sin(i * 2.3) * 0.07, 0.07 + (i % 3) * 0.012, Math.cos(i * 1.7) * 0.07]} rotation={[i, i * 0.7, 0]}><circleGeometry args={[0.025, 7]} /></mesh>)}
      </group>
      <mesh material={chips.remote} position={[0.4, 0.45, -0.12]} rotation-y={0.4} castShadow><boxGeometry args={[0.05, 0.02, 0.2]} /></mesh>
    </group>
  );
};

const PizzaBox: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(() => [std("#b89068", 0.9), std("#b89068", 0.9), new THREE.MeshStandardMaterial({ map: pizzaLid(), roughness: 0.9 }), std("#b89068", 0.9), std("#b89068", 0.9), std("#b89068", 0.9)], []);
  return <mesh material={m} position={[pos[0], pos[1] + 0.025, pos[2]]} rotation-y={rotY} castShadow receiveShadow><boxGeometry args={[0.4, 0.05, 0.4]} /></mesh>;
};

const EndTable: React.FC<{ pos: V3 }> = ({ pos }) => {
  const oak = useCloth("dark_wood", "#c8925a", 0.5, 0.5);
  if (!oak) return null;
  return (
    <group position={pos}>
      <mesh material={oak} position-y={0.56} castShadow receiveShadow><boxGeometry args={[0.5, 0.035, 0.5]} /></mesh>
      <mesh material={oak} position-y={0.29} castShadow receiveShadow><boxGeometry args={[0.44, 0.5, 0.44]} /></mesh>
    </group>
  );
};

/** ceiling fan with light kit (off): downrod, motor, five oak blades, frosted bowl */
export const CeilingFan: React.FC<{ pos: V3; rot?: number }> = ({ pos, rot = 0.3 }) => {
  const m = useMemo(() => ({ brass: std("#9c7a44", 0.35, 0.7), blade: std("#b07a46", 0.55), bowl: new THREE.MeshStandardMaterial({ color: "#f2ead8", roughness: 0.6, transparent: true, opacity: 0.92 }) }), []);
  return (
    <group position={pos}>
      <mesh material={m.brass} position-y={-0.15}><cylinderGeometry args={[0.012, 0.012, 0.3, 8]} /></mesh>
      <mesh material={m.brass} position-y={-0.34}><cylinderGeometry args={[0.1, 0.12, 0.12, 20]} /></mesh>
      {[0, 1, 2, 3, 4].map((k) => {
        const a = rot + (k / 5) * Math.PI * 2;
        return (
          <group key={k} rotation-y={a} position-y={-0.37}>
            <mesh material={m.brass} position={[0.16, 0, 0]}><boxGeometry args={[0.12, 0.01, 0.04]} /></mesh>
            <mesh material={m.blade} position={[0.47, -0.005, 0]} rotation-x={0.12} castShadow><boxGeometry args={[0.52, 0.008, 0.14]} /></mesh>
          </group>
        );
      })}
      <mesh material={m.bowl} position-y={-0.43} rotation-x={Math.PI}><sphereGeometry args={[0.11, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the room
export type LivingRoom02Props = {
  lf: number;                       // local frame (game picture, VCR blink, flicker)
  tvOn?: number;
  controllers?: "floor" | "none";   // the two controllers lying on the carpet ("none" when the poses hold them)
  doorOpen?: number;
  rig?: boolean;
  rigOverrides?: RigProps;
  lamp?: number;                    // table lamp 0..1 (default 0.8: the room is mostly TV-lit)
};
export const LivingRoom02: React.FC<LivingRoom02Props> = ({ lf, tvOn = 1, controllers = "floor", doorOpen = 1.25, rig = true, rigOverrides, lamp = 0.7 }) => {
  const consoleFront: V3 = [R02.tv[0] + 0.15 - 0.06, 0.1, R02.tv[2] - 0.2];
  const cableA: V3[] = [consoleFront, [consoleFront[0], 0.02, consoleFront[2] - 0.14], [-0.02, 0.004, 1.2], [-0.2, 0.004, 0.95], R02.ctrlA.map((v, i) => (i === 1 ? 0.012 : i === 2 ? v + 0.06 : v)) as V3];
  const cableB: V3[] = [[consoleFront[0] + 0.12, 0.1, consoleFront[2]], [consoleFront[0] + 0.12, 0.02, consoleFront[2] - 0.12], [0.55, 0.004, 1.05], [0.85, 0.004, 0.6], [R02.ctrlB[0] - 0.02, 0.012, R02.ctrlB[2] + 0.06]];
  return (
    <group>
      {rig ? <LookRig {...RIGS.live02} {...rigOverrides} /> : null}
      <RoomShell dress="live02" doorOpen={doorOpen} env={0.35} />
      <MiniBlinds open={0.42} />
      <Drapes kind="velvet" color="#8e3a3e" valance />
      <TVStand pos={[R02.tv[0], 0, R02.tv[2]]} lf={lf} />
      <CRT pos={R02.tv} lf={lf} on={tvOn} />
      <Beanbag pos={R02.bagA} rotY={Math.PI + 0.25} color="#3a4f8e" seed={2} />
      <Beanbag pos={R02.bagB} rotY={Math.PI - 0.3} color="#b23a3a" seed={5} />
      <OldCouch pos={R02.couch} />
      <VHSShelf pos={R02.shelf} />
      <EndTable pos={R02.lamp} />
      <TableLamp pos={[R02.lamp[0], 0.578, R02.lamp[2]]} on={lamp} light={0.7} />
      <CoffeeTable02 pos={[1.86, 0, -1.08]} rotY={0.08} />
      <PizzaBox pos={[1.05, 0, 0.72]} rotY={0.5} />
      <CeilingFan pos={[0.4, SHELL.h, 0.1]} />
      <Model path="models/potted_plant_04/potted_plant_04.glb" pos={[-0.8, 1.815, -2.27]} scale={0.9} />
      <Frame pos={[-0.12, 1.5, Z0 + 0.002]} w={0.3} h={0.4} map={familyPhoto()} frame="#6a4a2a" />
      {controllers === "floor" ? (
        <>
          <Controller pos={R02.ctrlA} rot={[0, 2.6, 0]} />
          <Controller pos={R02.ctrlB} rot={[0, 3.6, 0]} color="#3a3c44" />
        </>
      ) : null}
      <Cable pts={cableA} />
      <Cable pts={cableB} />
      {/* blue dusk through the window */}
      <pointLight position={[0.9, 1.5, Z0 + 0.35]} color="#5a78c8" intensity={0.5} distance={3.2} decay={2} />
    </group>
  );
};

/** a brush-drawn family snapshot (beach, two kids) for frames */
export const familyPhoto = () => paintTex("g03-family-photo", 300, 400, (g) => {
  g.fillStyle = "#9cc4e4"; g.fillRect(0, 0, 300, 400);
  B.fill(g, B.wobble([[0, 250], [300, 236], [300, 400], [0, 400]], 2, 3, true), "#e9d2a0");
  B.fill(g, B.wobble([[0, 210], [300, 200], [300, 246], [0, 256]], 2, 4, true), "#4a8ab8");
  B.dab(g, 110, 250, 26, 60, "#d6402f", 5); B.dab(g, 110, 176, 22, 24, "#c98e68", 6);
  B.dab(g, 190, 268, 22, 48, "#3a7bd5", 7); B.dab(g, 190, 206, 19, 21, "#8a5a3a", 8);
});
