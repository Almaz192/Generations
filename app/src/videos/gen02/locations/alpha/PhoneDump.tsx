// Piece 3: "Every phone is replaced with an iPad". A stream of generic smartphones (instanced, no logos, their own
// screens: app grids, lock screens, chats, black glass) pours from the sky into a giant blocky bin: ballistic falls with
// tumble, a bounce and a slide down the growing heap, a few spill over the rim. Then a line of blocky citizens next to
// the bin each gets a plain tablet in a game-style "loot drop" (light beam, falling tablet, sparkle burst), the screen
// lights up and they hold it out / up.
// <PhoneDump t pos/>: t = local frame; timing in PHONE. Bin centre at pos (footprint 3.8 x 2.6 m, rim 1.9 m); the line
// stands at pos + PHONE_LINE (8 citizens receding toward the bin along -z).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import type { CamKey, Kick } from "../../../../engine/camera";
import { Twinkles } from "../../../gen01/locations/blockworld/coins";
import { BR, DISPLAY, HIDDEN, TX, Xf, backOut, clamp01, easeOut, glowMat, hash, liveMesh, mat, paintTex, ramp, rng, screenMat, vox } from "./common";
import type { V3 } from "./common";
import { phoneScreenTex, tabletHelloTex, glowTex, INK } from "./art";
import type { PhoneScreen } from "./art";
import { Citizens, citizensAt, cheerPose, idlePose } from "./citizens";
import type { Citizen, CitPose } from "./citizens";

/** local-frame timeline: phones are spawned in [pour0, pour1] (already falling at t = 0), tablets drop from give0 */
export const PHONE = { pour0: -26, pour1: 66, give0: 80, gap: 6, line: 8, done: 150 };
export const PHONE_LINE = { x: 3.1, z0: 7.6, dz: 1.12 };
const BIN = { w: 3.8, h: 1.9, d: 2.6, wall: 0.18 };
const IX = BIN.w / 2 - BIN.wall - 0.12, IZ = BIN.d / 2 - BIN.wall - 0.12;
const G = 9.8, FPS = 30;
const PW = 0.24, PH = 0.48, PD = 0.04;
const CASES = ["#1d1f24", "#f2f2f2", "#c9ccd2", "#ff8fb8", "#5aa0ff", "#5ad18a", "#e9c46a", "#9b7cff", "#ff6a4d"];
const SCREENS: PhoneScreen[] = ["apps", "lock", "off", "chat"];

/** suggested cameras (absolute frames) */
export const phoneCams = {
  /** low, looking up at the stream pouring into the bin and the heap rising over the rim */
  pour: (start: number, pos: V3 = [0, 0, 0]): CamKey[] => [{ f: start, pos: [pos[0] - 2.6, pos[1] + 3.9, pos[2] + 7.6], look: [pos[0] + 0.1, pos[1] + 2.0, pos[2] - 0.2], fov: 44, push: 0.25 }],
  /** down the line of citizens (nearest first), the phone heap behind them */
  line: (start: number, pos: V3 = [0, 0, 0]): CamKey[] => [{ f: start, pos: [pos[0] + 5.6, pos[1] + 2.2, pos[2] + 13.6], look: [pos[0] + 2.3, pos[1] + 0.95, pos[2] + 3.0], fov: 40, track: [-0.008, 0, -0.03] }],
};
export const phoneKicks = (start: number): Kick[] => [[start + 6, 0.5], [start + 30, 0.45]];

type Phone = { ts: number; src: V3; vy: number; land: V3; slide: [number, number]; spin: V3; ph: V3; rest: V3; screen: number; spill: boolean; tl: number };
/** heap surface height (above the bin floor at pos y) after `share` (0..1) of the phones have landed */
const heap = (x: number, z: number, share: number) => {
  const fx = 1 - (x / (IX + 0.2)) ** 2, fz = 1 - (z / (IZ + 0.2)) ** 2;
  return 0.22 + 1.45 * share ** 0.85 + 1.05 * share ** 0.6 * Math.max(0, fx) * Math.max(0, fz);
};
function makePhones(n: number): Phone[] {
  const r = rng(303), out: Phone[] = [];
  for (let i = 0; i < n; i++) {
    const share = i / n, ts = PHONE.pour0 + (PHONE.pour1 - PHONE.pour0) * share + r() * 1.5;
    const src: V3 = [(r() - 0.5) * 0.9, 6.5 + r() * 2.5, (r() - 0.5) * 0.7];
    const vy = -3 - r() * 2;
    const a = r() * Math.PI * 2, rho = Math.sqrt(r()) * 0.85;
    let lx = Math.cos(a) * rho * IX, lz = Math.sin(a) * rho * IZ;
    const spill = share > 0.45 && i % 13 === 0;
    const ly = heap(lx, lz, share);
    // landing time: y(t) = src.y + vy t - g t^2 / 2 = ly
    const tl = (vy + Math.sqrt(vy * vy + 2 * G * (src[1] - ly))) / G;
    // slide outward and down the heap after the bounce (spillers go over the rim and drop to the ground)
    const sd = spill ? 1.0 : 0.08 + r() * 0.3, ox = lx / (Math.hypot(lx, lz) || 1), oz = lz / (Math.hypot(lx, lz) || 1);
    let ex = lx + ox * sd, ez = lz + oz * sd;
    if (spill) { const k = Math.abs(ox) / IX > Math.abs(oz) / IZ ? (IX + 0.75) / Math.abs(ex || 1) : (IZ + 0.75) / Math.abs(ez || 1); ex *= k; ez *= k; }
    else { ex = Math.max(-IX, Math.min(IX, ex)); ez = Math.max(-IZ, Math.min(IZ, ez)); }
    const up = r() < 0.6 ? 1 : -1;
    out.push({ ts, src, vy, land: [lx, ly, lz], slide: [ex, ez], spin: [6 + r() * 10, 4 + r() * 8, 3 + r() * 7], ph: [r() * 6, r() * 6, r() * 6],
      rest: [up * (-Math.PI / 2) + (r() - 0.5) * 0.6, r() * Math.PI * 2, (r() - 0.5) * 0.6], screen: Math.floor(r() * 4), spill, tl });
  }
  return out;
}

/** front sign of the bin */
const binSign = () => paintTex("a-bin-sign", 512, 160, (g) => {
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 512, 160);
  BR.outline(g, BR.roundPoly([[10, 10], [502, 10], [502, 150], [10, 150]], 12), { w: 8, seed: 3, color: INK, k: 0.3 });
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `96px "${DISPLAY}"`; g.fillText("PHONES", 256, 88);
});

export const PhoneDump: React.FC<{ t: number; pos?: V3; phones?: number; line?: boolean; light?: boolean }> = ({ t, pos = [0, 0, 0], phones = 520, line = true, light = true }) => {
  const st = useStage();
  const list = useMemo(() => makePhones(phones), [phones]);
  const o = useMemo(() => {
    // the bin: floor, four walls with a fat rim, a lid tipped open at the back, casters, a painted sign
    const g = new THREE.Group();
    const green = mat(TX.fleck(), { roughness: 0.6, color: "#2f8a52" }), rim = mat(TX.fleck(), { roughness: 0.5, color: "#3fa866" }), dark = mat(null, { roughness: 0.8, color: "#1d2420" });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.x = rx; me.castShadow = me.receiveShadow = true; g.add(me); return me; };
    const { w, h, d, wall } = BIN;
    add(vox(w, 0.2, d, 0.05), green, 0, 0.18, 0);
    add(vox(w, h, wall, 0.05), green, 0, h / 2 + 0.08, d / 2 - wall / 2); add(vox(w, h, wall, 0.05), green, 0, h / 2 + 0.08, -d / 2 + wall / 2);
    add(vox(wall, h, d, 0.05), green, w / 2 - wall / 2, h / 2 + 0.08, 0); add(vox(wall, h, d, 0.05), green, -w / 2 + wall / 2, h / 2 + 0.08, 0);
    add(vox(w + 0.16, 0.16, 0.32, 0.05), rim, 0, h + 0.1, d / 2 - 0.1); add(vox(w + 0.16, 0.16, 0.32, 0.05), rim, 0, h + 0.1, -d / 2 + 0.1);
    add(vox(0.32, 0.16, d, 0.05), rim, w / 2 - 0.1, h + 0.1, 0); add(vox(0.32, 0.16, d, 0.05), rim, -w / 2 + 0.1, h + 0.1, 0);
    const lid = add(vox(w, 0.12, d * 0.9, 0.04), mat(TX.fleck(), { roughness: 0.6, color: "#276f44" }), 0, h + 0.2 + d * 0.42, -d / 2 - 0.25, -1.75);
    lid.position.set(0, h + 0.55, -d / 2 - 0.42);
    for (const [x, z] of [[-1.5, 1.0], [1.5, 1.0], [-1.5, -1.0], [1.5, -1.0]]) add(vox(0.3, 0.16, 0.3, 0.05), dark, x, 0.08, z);
    for (const x of [-1.2, 0, 1.2]) add(vox(0.12, h * 0.8, 0.06, 0.02), rim, x, h * 0.5, d / 2 + 0.02);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.53), screenMat(binSign(), 0.9, { fog: true }));
    sign.position.set(0, h * 0.58, d / 2 + 0.06); g.add(sign);
    // phones: one case pool + one screen pool per screen kind
    const cases = liveMesh(vox(PW, PH, PD, 0.02, null, 1), mat(TX.fleck(), { roughness: 0.4, metalness: 0.15 }), list.length);
    const col = new THREE.Color();
    list.forEach((p, i) => cases.setColorAt(i, col.set(CASES[Math.floor(hash(i, 2) * CASES.length)])));
    if (cases.instanceColor) cases.instanceColor.needsUpdate = true;
    const scrG = new THREE.PlaneGeometry(PW * 0.86, PH * 0.88); scrG.translate(0, 0, PD / 2 + 0.002);
    const screens = SCREENS.map((k) => liveMesh(scrG, screenMat(phoneScreenTex(k), k === "off" ? 1 : 1.35), list.length, { cast: false, receive: false }));
    // tablets: falling ones (body + hello screen) and loot beams
    const tabs = liveMesh(vox(0.5, 0.36, 0.035, 0.015, null, 1), mat(null, { roughness: 0.4, metalness: 0.2, color: "#1d2026" }), PHONE.line);
    const tg = new THREE.PlaneGeometry(0.44, 0.3); tg.translate(0, 0, 0.02);
    const tscr = liveMesh(tg, screenMat(tabletHelloTex(), 1.5), PHONE.line, { cast: false, receive: false });
    const beam = liveMesh(new THREE.PlaneGeometry(1, 1), glowMat(glowTex(), 0.45, 0.9, 1.1), PHONE.line, { cast: false, receive: false, noink: true });
    beam.renderOrder = 5;
    const binLight = new THREE.PointLight("#cfe0ff", 0, 10, 1.3), lineLight = new THREE.PointLight("#7ff0ff", 0, 9, 1.4);
    return { g, cases, screens, tabs, tscr, beam, binLight, lineLight };
  }, [list]);
  const X = useMemo(() => new Xf(), []), qq = useMemo(() => new THREE.Quaternion(), []);
  const [bx, by, bz] = pos;
  o.g.position.set(bx, by, bz);

  // ---- phones
  const slots = SCREENS.map(() => 0);
  list.forEach((p, i) => {
    const tau = (t - p.ts) / FPS;
    o.cases.setMatrixAt(i, HIDDEN);
    if (tau < 0) return;
    let x: number, y: number, z: number, rx: number, ry: number, rz: number;
    if (tau < p.tl) {
      const u = tau / p.tl;
      x = p.src[0] + (p.land[0] - p.src[0]) * u; z = p.src[2] + (p.land[2] - p.src[2]) * u;
      y = p.src[1] + p.vy * tau - 0.5 * G * tau * tau;
      rx = p.ph[0] + p.spin[0] * tau; ry = p.ph[1] + p.spin[1] * tau; rz = p.ph[2] + p.spin[2] * tau;
    } else {
      const lt = tau - p.tl, su = easeOut(lt / (p.spill ? 0.55 : 0.3)), bu = lt / 0.2;
      x = p.land[0] + (p.slide[0] - p.land[0]) * su; z = p.land[2] + (p.slide[1] - p.land[2]) * su;
      const share = clamp01((p.ts - PHONE.pour0) / (PHONE.pour1 - PHONE.pour0));
      const inside = Math.abs(x) <= IX + 0.05 && Math.abs(z) <= IZ + 0.05;
      const surf = inside ? heap(x, z, share) : Math.max(0.03, BIN.h + 0.2 - (Math.max(Math.abs(x) - IX, Math.abs(z) - IZ)) * 2.6);
      y = surf + (bu < 1 ? 0.16 * Math.sin(Math.PI * bu) : 0);
      const settle = clamp01(lt / 0.35), s2 = 1 - settle;
      rx = p.rest[0] + (p.ph[0] + p.spin[0] * p.tl - p.rest[0]) * s2 * 0.15 + (s2 * 0.6) * Math.sin(lt * 30);
      ry = p.rest[1]; rz = p.rest[2] * settle;
    }
    X.ident().T(bx + x, by + y, bz + z).Ry(ry).Rx(rx).Rz(rz);
    o.cases.setMatrixAt(i, X.m);
    o.screens[p.screen].setMatrixAt(slots[p.screen]++, X.m);
  });
  o.screens.forEach((m, k) => { for (let i = slots[k]; i < list.length; i++) m.setMatrixAt(i, HIDDEN); m.count = Math.max(1, slots[k]); m.instanceMatrix.needsUpdate = true; });
  o.cases.instanceMatrix.needsUpdate = true;
  o.binLight.position.set(bx + 0.8, by + 4.2, bz + 2.6); o.binLight.intensity = light ? 9 : 0;

  // ---- the line of citizens and their loot drops
  const people = useMemo(() => citizensAt(Array.from({ length: PHONE.line }, (_, k) => [pos[0] + PHONE_LINE.x + 0.12 * Math.sin(k * 2.3), pos[2] + PHONE_LINE.z0 - PHONE_LINE.dz * k, 0.38 + 0.15 * Math.sin(k * 1.7)] as [number, number, number]), 17, pos[1]),
    [pos[0], pos[1], pos[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const got = (k: number) => PHONE.give0 + k * PHONE.gap;
  const pose = (a: Citizen, k: number): CitPose => {
    const g0 = got(k), dt = t - g0;
    if (dt < 0) return { ...idlePose(a, st.f), lookDown: -0.15 };
    if (dt < 12) return { tablet: "show", tabK: backOut(dt / 4), hop: dt < 5 ? 0.12 * Math.sin((dt / 5) * Math.PI) : 0 };
    const c = cheerPose(a, st.f, 1);
    return { tablet: "up", tabK: 1, hop: c.hop };
  };
  camQuatY(st.cam.pos, qq);
  const base = st.f - t, bursts: [number, number, number, number][] = [];
  people.forEach((a, k) => {
    const g0 = got(k), dt = t - g0;
    // falling tablet (before the catch)
    if (dt >= -6 && dt < 0) {
      const u = (dt + 6) / 6, yy = a.y + 0.84 * a.s + 3.2 * (1 - u) ** 2;
      X.ident().T(a.x, yy, a.z + 0.4).Ry(a.yaw + (1 - u) * 3).Rx(-0.12);
      o.tabs.setMatrixAt(k, X.m); o.tscr.setMatrixAt(k, X.m);
    } else { o.tabs.setMatrixAt(k, HIDDEN); o.tscr.setMatrixAt(k, HIDDEN); }
    // loot beam: grows 6 f before the catch, fades over 10 f after
    const bk = dt < -6 ? 0 : dt < 0 ? ramp(dt, -6, -3) : 1 - ramp(dt, 0, 10);
    if (bk > 0.01) { X.ident().T(a.x, a.y + 2.2, a.z).Q(qq).S(0.5 * (0.5 + 0.5 * bk), 4.4 * bk, 1); o.beam.setMatrixAt(k, X.m); } else o.beam.setMatrixAt(k, HIDDEN);
    bursts.push([base + g0, a.x, a.y + 0.95, a.z + 0.4]);
  });
  o.tabs.instanceMatrix.needsUpdate = true; o.tscr.instanceMatrix.needsUpdate = true; o.beam.instanceMatrix.needsUpdate = true;
  const near = people[0];
  o.lineLight.position.set(near.x + 0.8, near.y + 2.4, near.z + 1.6);
  o.lineLight.intensity = light && line ? 4 + 6 * ramp(t, PHONE.give0 - 4, PHONE.give0 + 6) : 0;
  return (
    <group>
      <primitive object={o.g} dispose={null} />
      <primitive object={o.cases} dispose={null} />
      {o.screens.map((m, i) => <primitive key={i} object={m} dispose={null} />)}
      <primitive object={o.binLight} dispose={null} />
      {line ? (<>
        <Citizens people={people} pose={pose} screen={tabletHelloTex()} screenGain={1.5} />
        <primitive object={o.tabs} dispose={null} />
        <primitive object={o.tscr} dispose={null} />
        <primitive object={o.beam} dispose={null} />
        <primitive object={o.lineLight} dispose={null} />
        <Twinkles at={bursts} spread={0.6} size={0.3} />
      </>) : null}
    </group>
  );
};

/** rotation that turns a +z plane toward the camera around the vertical axis only (beams stay upright) */
function camQuatY(camPos: V3, out: THREE.Quaternion) {
  return out.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(camPos[0], camPos[2]));
}
