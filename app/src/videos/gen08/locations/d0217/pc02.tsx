// Video 08 (agent D): the 2002 family computer corner, built in code (no logos): a honey-oak computer desk with a front
// modesty panel (it hides the seated card's legs), a beige 17" CRT monitor turned toward the camera with OUR chat app on
// its glass (chat02.ts), a beige keyboard + mouse pad, little speakers, a beige tower on the floor (green power LED,
// blinking amber disk LED), a dark external modem (blinking LED row), the grey phone cord to the wall jack, an office
// chair. All marks live in D02 (world metres; the room box is x -2.8..2.8, z -2.4..3.6).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NoInk } from "../../../gen01/locations/house/kit";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { Cable } from "../../../gen03/locations/rooms/crt";
import { Mug } from "../../../gen03/locations/rooms/furniture";
import { makeScreenMaterial, useDrawTexture, useScreenRes } from "../../../gen03/locations/screens/common";
import { ScreenGlow } from "../../../gen03/locations/screens/glow";
import type { V3 } from "../../../../engine/camera";
import { CW, CH, chatKey, drawChat } from "./chat02";
import type { ChatBeats } from "./chat02";
import { PhoneTable02, Splitter02, TABLE02 } from "./phone02";

export const DESK_Y = 0.5964;                       // = the card's pts.desk (typeCRT) above its soles
export const D02 = {
  boy: [1.3, 0, 1.0] as V3,                         // the teen's soles (card plane z = 1.0)
  desk: { x0: 0.2, x1: 1.6, z0: 0.85, z1: 1.55 },
  mon: { pos: [0.92, DESK_Y, 1.3] as V3, yaw: 0.3, sw: 0.38, sh: 0.285, cy: 0.27, k: 1.15 },   // monitor foot, yaw toward the boy
  kb: [1.3, DESK_Y, 1.07] as V3,
  tower: [1.86, 0, 1.02] as V3,                     // front faces +z (the camera)
  modem: { pos: [2.4, 0, 1.4] as V3, yaw: -0.75 },
  jack: [2.79, 0.28, 1.2] as V3,
};
/** world centre of the monitor glass */
export const monScreen = (): V3 => {
  const { pos, yaw, cy, k } = D02.mon, z = 0.04 * k;
  return [pos[0] + Math.sin(yaw) * z, pos[1] + cy * k + 0.012 * k, pos[2] + Math.cos(yaw) * z];
};
const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const rb = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 3, r);
const BEIGE = "#d9d0b9", BEIGE2 = "#cfc4a6";

export type Pc02Props = { f: number; beats: ChatBeats; face?: V3; on?: number; modemBlink?: "idle" | "busy" | "dead"; gain?: number };
/** the whole corner */
export const Pc02: React.FC<Pc02Props> = ({ f, beats, face, on = 1, modemBlink = "idle", gain = 1.08 }) => {
  const wood = useCloth("dark_wood", "#c08a52", 1.2, 0.6);
  const g = useMemo(() => {
    const back = new THREE.CylinderGeometry(0.17, 0.3, 0.34, 4, 1, false, Math.PI / 4); back.rotateX(-Math.PI / 2); back.scale(1.12, 0.9, 1);
    return {
      bezel: rb(0.5, 0.44, 0.07, 0.03), back, recess: rb(0.42, 0.33, 0.02, 0.015), foot: rb(0.26, 0.02, 0.22, 0.008), neck: rb(0.1, 0.04, 0.1, 0.01),
      screen: new THREE.PlaneGeometry(0.38, 0.285),
      kb: rb(0.46, 0.025, 0.17, 0.008), key: new THREE.BoxGeometry(0.4, 0.004, 0.1), pad: new THREE.PlaneGeometry(0.22, 0.18), mouse: rb(0.05, 0.026, 0.085, 0.012),
      spk: rb(0.09, 0.17, 0.1, 0.012), tower: rb(0.19, 0.42, 0.44, 0.012), bay: new THREE.BoxGeometry(0.15, 0.03, 0.004), modem: rb(0.22, 0.04, 0.14, 0.008),
      led: new THREE.BoxGeometry(0.018, 0.012, 0.004), plate: new THREE.BoxGeometry(0.012, 0.11, 0.07), sock: new THREE.BoxGeometry(0.006, 0.026, 0.03),
      seat: rb(0.46, 0.07, 0.44, 0.03), chairBack: rb(0.44, 0.5, 0.07, 0.03), post: new THREE.CylinderGeometry(0.025, 0.025, 0.4, 10), star: new THREE.CylinderGeometry(0.26, 0.26, 0.03, 5),
      cd: new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20), note: new THREE.BoxGeometry(0.05, 0.002, 0.05),
    };
  }, []);
  const m = useMemo(() => ({
    beige: std(BEIGE, 0.5), beige2: std(BEIGE2, 0.55), dark: std("#18181b", 0.4), glassDark: std("#0a0c10", 0.2), keys: std("#e8e1cd", 0.6), pad: std("#25355a", 0.85), mouse: std(BEIGE, 0.45), cord: std("#a8a8a2", 0.6),
    chair: std("#33466a", 0.85), chrome: std("#8a8c92", 0.35, 0.8), cd: std("#d8dce4", 0.2, 0.6), plate: std("#e9e1cc", 0.5), sock: std("#2a2822", 0.7),
    notes: [std("#ffe66a", 0.9), std("#ff9ec0", 0.9), std("#9fe0a8", 0.9)], hdd: std("#000", 1, 0, { emissive: "#ffb030", emissiveIntensity: 0 }),
    pw: std("#000", 1, 0, { emissive: "#6dff7c", emissiveIntensity: 4 }),
    leds: [0, 1, 2, 3, 4, 5].map(() => std("#000", 1, 0, { emissive: "#70ff80", emissiveIntensity: 0 })),
    screen: makeScreenMaterial(),
  }), []);
  const scr = useDrawTexture(CW, CH);
  const sp = useMemo(() => new THREE.Vector3(), []);
  const [mx, my, mz] = monScreen(); sp.set(mx, my, mz);
  const k = Math.max(1, useScreenRes(sp, D02.mon.sh * D02.mon.k, CH, 3));
  m.screen.uniforms.map.value = scr.update(`c02|${chatKey(f, beats)}`, k, (c) => drawChat(c, f, beats));
  const dead = f >= beats.dead && f < beats.dead + 4;                       // the picture drops for a moment
  m.screen.uniforms.uGain.value = on * gain * (dead ? 0.55 : 1);
  // LEDs
  const hdd = Math.floor(f / 2 + Math.sin(f * 0.7) * 3) % 3 === 0 ? 1 : 0;
  m.hdd.emissiveIntensity = (modemBlink === "busy" ? hdd : Math.floor(f / 9) % 5 === 0 ? 1 : 0) * 5;
  m.leds.forEach((l, i) => {
    let v = 0;
    if (modemBlink === "idle") v = i === 0 || i === 1 ? 1 : (Math.floor(f / 11 + i * 3) % 4 === 0 ? 1 : 0);
    else if (modemBlink === "busy") v = i === 0 ? 1 : ((Math.floor(f / 3 + i * 5 + (i * i * 7)) % 3) !== 0 ? 1 : 0);
    else v = 0;
    l.emissiveIntensity = v * 5;
    l.emissive.set(i === 5 ? "#ffb030" : "#70ff80");
  });
  if (!wood) return null;
  const { desk, mon } = D02, dw = desk.x1 - desk.x0, dd = desk.z1 - desk.z0, dc: V3 = [(desk.x0 + desk.x1) / 2, 0, (desk.z0 + desk.z1) / 2];
  const T = DESK_Y;
  return (
    <group>
      {/* ---- desk: top, two panel ends, a front modesty panel facing the camera (+z) */}
      <mesh material={wood} position={[dc[0], T - 0.015, dc[2]]} castShadow receiveShadow><boxGeometry args={[dw, 0.03, dd]} /></mesh>
      {[desk.x0 + 0.015, desk.x1 - 0.015].map((x) => <mesh key={x} material={wood} position={[x, (T - 0.03) / 2, dc[2]]} castShadow receiveShadow><boxGeometry args={[0.03, T - 0.03, dd - 0.02]} /></mesh>)}
      <mesh material={wood} position={[dc[0], 0.02 + (T - 0.05) / 2, desk.z1 - 0.012]} castShadow receiveShadow><boxGeometry args={[dw - 0.06, T - 0.05, 0.02]} /></mesh>
      <mesh material={m.beige2} position={[dc[0], T - 0.045, desk.z1 - 0.026]}><boxGeometry args={[dw - 0.06, 0.02, 0.012]} /></mesh>
      {/* ---- monitor (screen turned toward the camera) */}
      <group position={mon.pos} rotation-y={mon.yaw} scale={mon.k}>
        <mesh geometry={g.foot} material={m.beige} position-y={0.01} castShadow />
        <mesh geometry={g.neck} material={m.beige} position-y={0.04} castShadow />
        <group position-y={mon.cy}>
          <mesh geometry={g.bezel} material={m.beige} castShadow receiveShadow />
          <mesh geometry={g.back} material={m.beige2} position={[0, 0.01, -0.2]} castShadow receiveShadow />
          <mesh geometry={g.recess} material={m.glassDark} position={[0, 0.012, 0.03]} />
          <NoInk><mesh geometry={g.screen} material={m.screen} position={[0, 0.012, 0.0406]} /></NoInk>
          {/* two little buttons + the power LED under the glass */}
          {[0, 1].map((i) => <mesh key={i} material={m.beige2} position={[0.12 + i * 0.03, -0.2, 0.036]}><boxGeometry args={[0.02, 0.012, 0.006]} /></mesh>)}
          <NoInk><mesh material={m.pw} position={[0.2, -0.2, 0.037]}><boxGeometry args={[0.008, 0.008, 0.004]} /></mesh></NoInk>
          {/* sticky notes on the bezel */}
          {[[-0.19, 0.185, 0], [-0.15, 0.19, 1]].map(([x, y, c], i) => <mesh key={i} geometry={g.note} material={m.notes[c]} position={[x, y, 0.0365]} rotation={[Math.PI / 2, 0, 0.1 * i - 0.05]} />)}
        </group>
      </group>
      {/* ---- keyboard, mouse pad + mouse, speakers, CD spindle, mug */}
      <group position={D02.kb} rotation-y={0.04}>
        <mesh geometry={g.kb} material={m.keys} position-y={0.0125} castShadow />
        <mesh geometry={g.key} material={m.beige2} position={[0, 0.027, 0.0]} />
      </group>
      <mesh geometry={g.pad} material={m.pad} position={[1.52, T + 0.002, 1.1]} rotation-x={-Math.PI / 2} />
      <mesh geometry={g.mouse} material={m.mouse} position={[1.52, T + 0.015, 1.1]} rotation-y={0.2} castShadow />
      {[0.3, 0.98].map((x, i) => <mesh key={i} geometry={g.spk} material={m.beige} position={[x, T + 0.085, 0.98]} rotation-y={i ? -0.3 : 0.3} castShadow />)}
      <mesh geometry={g.cd} material={m.cd} position={[1.5, T + 0.02, 0.95]} castShadow />
      <Mug pos={[0.35, T, 1.32]} color="#c43a3a" rotY={1.2} tea={false} />
      {/* ---- chair behind the boy */}
      <group position={[D02.boy[0], 0, 0.74]}>
        <mesh geometry={g.chairBack} material={m.chair} position={[0, 0.78, 0]} rotation-x={-0.08} castShadow />
        <mesh geometry={g.seat} material={m.chair} position={[0, 0.4, 0.2]} castShadow />
        <mesh geometry={g.post} material={m.chrome} position={[0, 0.2, 0.2]} />
        <mesh geometry={g.star} material={m.dark} position={[0, 0.03, 0.2]} />
      </group>
      {/* ---- tower (front toward -x) */}
      <group position={[D02.tower[0], 0, D02.tower[2]]}>
        <mesh geometry={g.tower} material={m.beige} position-y={0.21} castShadow receiveShadow />
        {[0.3, 0.255].map((y) => <mesh key={y} geometry={g.bay} material={m.glassDark} position={[0, y, 0.222]} />)}
        <mesh geometry={g.bay} material={m.dark} position={[0, 0.2, 0.222]} scale={[0.5, 0.5, 1]} />
        <mesh material={m.beige2} position={[0.05, 0.12, 0.222]}><boxGeometry args={[0.03, 0.03, 0.006]} /></mesh>
        <NoInk><mesh material={m.pw} position={[-0.05, 0.12, 0.224]}><boxGeometry args={[0.012, 0.008, 0.004]} /></mesh></NoInk>
        <NoInk><mesh material={m.hdd} position={[-0.025, 0.12, 0.224]}><boxGeometry args={[0.012, 0.008, 0.004]} /></mesh></NoInk>
      </group>
      {/* ---- modem + cords + wall jack */}
      <group position={D02.modem.pos} rotation-y={D02.modem.yaw}>
        <mesh geometry={g.modem} material={m.dark} position-y={0.02} castShadow receiveShadow />
        {m.leds.map((l, i) => <NoInk key={i}><mesh geometry={g.led} material={l} position={[-0.08 + i * 0.032, 0.026, 0.0705]} /></NoInk>)}
      </group>
      <mesh geometry={g.plate} material={m.plate} position={[2.794, D02.jack[1], D02.jack[2]]} />
      <mesh geometry={g.sock} material={m.sock} position={[2.786, D02.jack[1], D02.jack[2]]} />
      <Cable pts={cordA()} r={0.012} color="#d8d0b8" />
      <Cable pts={cordB()} r={0.009} color="#f4f1e8" />
      <Cable pts={cordC()} r={0.009} color="#f4f1e8" />
      <Splitter02 pos={[D02.jack[0] - 0.02, D02.jack[1], D02.jack[2]]} />
      <PhoneTable02 />
      {face ? <ScreenGlow screen={[mx + Math.sin(mon.yaw) * 0.14, my - 0.02, mz + Math.cos(mon.yaw) * 0.14]} face={face} color="#c4d6ff" intensity={0.9 * on} distance={3.2} wash={0.2 * on} radius={0.2} /> : null}
    </group>
  );
};
/** tower back -> modem back (a thick cream data cable along the carpet) */
const modemRear = (): V3 => { const { pos, yaw } = D02.modem; return [pos[0] - Math.sin(yaw) * 0.075, 0.03, pos[2] - Math.cos(yaw) * 0.075]; };
function cordA(): V3[] {
  const t = D02.tower, r = modemRear();
  return [[t[0] + 0.03, 0.14, t[2] - 0.22], [t[0] + 0.14, 0.012, t[2] - 0.26], [t[0] + 0.36, 0.012, t[2] + 0.05], [r[0] - 0.1, 0.012, r[2] - 0.08], r];
}
/** modem back -> the splitter at the wall jack (white phone cord up the baseboard) */
function cordB(): V3[] {
  const r = modemRear(), j = D02.jack;
  return [r, [r[0] + 0.1, 0.012, r[2] - 0.02], [j[0] - 0.07, 0.012, j[2] + 0.1], [j[0] - 0.03, 0.1, j[2] + 0.03], [j[0] - 0.018, j[1] - 0.04, j[2] + 0.014]];
}
/** splitter -> the phone on the side table */
function cordC(): V3[] {
  const j = D02.jack, t = TABLE02.pos, T = TABLE02.top;
  return [[j[0] - 0.018, j[1] + 0.005, j[2] - 0.014], [j[0] - 0.05, 0.12, j[2] - 0.12], [t[0] + 0.2, 0.014, t[2] + 0.34], [t[0] + 0.15, 0.2, t[2] + 0.24], [t[0] + 0.12, T + 0.02, t[2] + 0.2], [t[0] + 0.06, T + 0.06, t[2] + 0.12]];
}

