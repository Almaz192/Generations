// L2 OVAL OFFICE (video 02), boomer (1970s warm wood, gold carpet, orange drapes) and Gen X (1980s: blue carpet,
// pink neon cove, a boombox on the desk, a wall calendar that spins back to 1985). An oval room with a generic carved
// partners' desk (no seal), two flags (US + a generic navy one), a rug with an ORIGINAL eagle (no Presidential Seal),
// sofas, armchairs, windows with drapes, a fireplace with a painting, bookcases, and the east wall kept free for the
// Europe map (OVAL.mapWall). Also exported: <Document> (the big declaration: brush lettering, a signature that writes
// itself, a stamp) and <WallCalendar> (pages flip from spinFrom to spinTo).
// World (metres, y up): room centre at the origin, ellipse 10.9 x 8.8 m, ceiling 5.4 m; the desk faces +z at
// OVAL.desk, the president stands behind it at OVAL.president, the windows are behind him (-z).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useStage } from "../../../engine/context";
import { LookRig, RigProps } from "../../../engine/rig";
import { HDRI } from "../../../engine/assets";
import { canvasTexture } from "../../../engine/texcache";
import type { CamKey, V3 } from "../../../engine/camera";
import { OvalShell, OvalStyle, ovalAt, OV } from "./wh/oval";
import { FlagPole } from "./wh/flag";
import { RUG_70S, RUG_80S, DOC, CAL, drawDocument, drawCalendarPage, stampTex, cassetteTex, signatureTip } from "./wh/paper";
import { std, glow, lathe, NOINK_L, easeOut, clamp01 } from "./wh/kit";

export type OvalWorld = "boomer" | "genx";

// ---------------------------------------------------------------- layout + styles
const DESK_Z = -2.55;
const calAt = (() => { const phi = Math.PI - Math.asin(0.98 / (OV.A - 0.05)); const { p, yaw } = ovalAt(phi, 0.05); return { pos: [p[0], 2.05, p[2]] as V3, rotY: yaw }; })();
const mapAt = (() => { const { p, yaw } = ovalAt(1.77, 0.12); return { pos: [p[0], 2.05, p[2]] as V3, rotY: yaw }; })();
export const OVAL = {
  desk: [0, 0, DESK_Z] as V3,                 // desk centre on the floor (1.95 x 1.15 m, top at y 0.79)
  deskTopY: 0.792,
  president: [0, 0, DESK_Z - 0.72] as V3,     // soles right behind the desk (the desk hides the legs)
  document: [-0.08, 0.796, DESK_Z + 0.12] as V3, // centre of the declaration lying on the desk
  boombox: [0.62, 0.792, DESK_Z - 0.12] as V3,
  flags: [[-1.42, 0, -3.78], [1.42, 0, -3.78]] as V3[],
  calendar: calAt,                            // wall calendar (Gen X): pos = centre, rotY = facing the room
  mapWall: mapAt,                             // east wall spot for <EuropeMap mount="wall"> (centre, facing west)
  mapEasel: { pos: [2.7, 1.5, -0.6] as V3, rotY: -Math.PI / 2 + 0.3 },  // <EuropeMap mount="easel"> paper centre (legs reach the floor), facing the room
  generals: [[3.3, 0, 0.4], [3.0, 0, -1.4], [3.9, 0, 1.3]] as V3[],     // where generals can stand by the map
  room: OV,
};
export const OVAL_STYLES: Record<OvalWorld, OvalStyle> = {
  boomer: {
    wall: "#f0e2bc", trim: "#f3ead6", wainscot: ["#efe0bc", "#c9b48a"], drape: "#e08a30", sofa: "#e2c07a", chair: "#a0602e", pillow: "#c86a2a",
    wood: [1.25, 1.0, 0.8], leather: "#4a5a34", rug: RUG_70S, rugKey: "70s", view: ["#fff1cc", "#f6e2b0"], viewGround: "#b8c890", viewGlow: 1.25, floor: [1.15, 0.95, 0.75],
  },
  genx: {
    wall: "#e4e8ec", trim: "#f2f2f0", wainscot: ["#e6e8ec", "#b0b8c8"], drape: "#3a5a9a", sofa: "#e8d8d0", chair: "#3a2c2a", pillow: "#ff7ab8",
    wood: [0.95, 0.82, 0.75], leather: "#2a3a5a", rug: RUG_80S, rugKey: "80s", view: ["#ff9ad0", "#7ad8e8"], viewGround: "#5a4a9a", viewGlow: 1.15, floor: [0.95, 0.88, 0.82],
  },
};
export const OVAL_RIG: Record<OvalWorld, Partial<RigProps>> = {
  boomer: { look: "interior", sunWorld: [0.35, 0.8, 0.5], target: [0, 1, -1.5], shadowSize: 6.5, keyColor: "#ffe2b8", keyI: 2.4, sky: "#fff0d8", ground: "#9a7a50", fillI: 1.15, bg: "#e8d6b8", envI: 0.7 },
  genx: { look: "interior", sunWorld: [-0.35, 0.8, 0.5], target: [0, 1, -1.5], shadowSize: 6.5, keyColor: "#f4e8ff", keyI: 2.1, sky: "#f0e4ff", ground: "#5a4a70", fillI: 1.05, bg: "#d8d0e8", envI: 0.6 },
};
/** cameras: desk = front-on over the sofas to the president behind the desk (9:16), deskLow = low hero angle,
 *  doc = top-down insert of the document, calendar = insert of the calendar, map = the east wall map */
export const OVAL_CAMS = {
  desk: { pos: [0, 1.62, 3.95] as V3, look: [0, 1.08, DESK_Z - 0.35] as V3, fov: 54 },
  deskLow: { pos: [0.3, 0.95, 0.7] as V3, look: [0, 1.4, DESK_Z - 0.9] as V3, fov: 46 },
  doc: { pos: [-0.08, 2.08, DESK_Z + 0.5] as V3, look: [-0.08, 0.79, DESK_Z + 0.1] as V3, fov: 40 },
  calendar: { pos: [calAt.pos[0] - 0.35, 2.0, calAt.pos[2] + 1.6] as V3, look: calAt.pos, fov: 34 },
  map: { pos: [mapAt.pos[0] + Math.sin(mapAt.rotY) * 4.3, 1.8, mapAt.pos[2] + Math.cos(mapAt.rotY) * 4.3] as V3, look: [mapAt.pos[0], 1.95, mapAt.pos[2]] as V3, fov: 44 },
  /** the easel map with room for generals in front of it */
  mapEasel: { pos: [-1.6, 1.6, 1.4] as V3, look: [2.7, 1.25, -0.6] as V3, fov: 46 },
  /** slow push on the desk */
  deskPush(f0: number, push = 0.2): CamKey[] { const c = OVAL_CAMS.desk; return [{ f: f0, pos: c.pos, look: c.look, fov: c.fov, push }]; },
};

/** swap a material's map during render (recompile only when it goes from none to some) */
const setMap = (m: THREE.MeshStandardMaterial, t: THREE.Texture) => { if (m.map !== t) { if (!m.map) m.needsUpdate = true; m.map = t; } };

// ---------------------------------------------------------------- the document
export type DocumentProps = {
  title?: string;
  signed?: number;           // 0..1: the signature writes itself
  stamp?: number;            // 0..1: the rubber stamp lands (scale pop 1.6 -> 1 over the first 0.35), then stays
  stampText?: string;
  pos?: V3; rotY?: number; size?: number;   // size = page width in m (default 0.5)
  lift?: number;             // page lift off the desk (m), e.g. when slammed
};
export const Document: React.FC<DocumentProps> = ({ title = "DECLARATION OF WAR: GERMANY", signed = 0, stamp = 0, stampText = "APPROVED", pos = OVAL.document, rotY = 0.06, size = 0.5, lift = 0 }) => {
  const { f } = useStage();
  const s = Math.round(clamp01(signed) * 60) / 60;
  const tex = canvasTexture(`doc|${title}|${s}`, DOC.w, DOC.h, 1, f, (g) => drawDocument(g, title, s));
  const m = useMemo(() => ({ paper: new THREE.MeshStandardMaterial({ roughness: 0.8 }), stamp: new THREE.MeshStandardMaterial({ map: stampTex(stampText), transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }) }), [stampText]);
  setMap(m.paper, tex);
  const W = size, H = (size * DOC.h) / DOC.w;
  const st = clamp01(stamp), pop = st <= 0 ? 0 : st < 0.35 ? 1.6 - 0.6 * easeOut(st / 0.35) : 1;
  return (
    <group position={[pos[0], pos[1] + lift, pos[2]]} rotation-y={rotY}>
      <mesh material={m.paper} rotation-x={-Math.PI / 2} receiveShadow castShadow><planeGeometry args={[W, H]} /></mesh>
      {st > 0 ? <mesh material={m.stamp} rotation-x={-Math.PI / 2} position={[W * 0.12, 0.002, H * 0.1]} scale={pop} renderOrder={2}><planeGeometry args={[W * 0.62, W * 0.26]} /></mesh> : null}
    </group>
  );
};
/** world position of the pen tip on the signature (for a hand / pen prop) */
export function documentPenTip(signed: number, { pos = OVAL.document, rotY = 0.06, size = 0.5 }: { pos?: V3; rotY?: number; size?: number } = {}): V3 {
  const [u, v] = signatureTip(signed), W = size, H = (size * DOC.h) / DOC.w;
  const lx = (u - 0.5) * W, lz = (v - 0.5) * H;
  return [pos[0] + lx * Math.cos(rotY) + lz * Math.sin(rotY), pos[1] + 0.003, pos[2] - lx * Math.sin(rotY) + lz * Math.cos(rotY)];
}

// ---------------------------------------------------------------- the wall calendar
export type WallCalendarProps = {
  year?: number;              // shown when not spinning (default 2026)
  t?: number;                 // 0..1 progress of the spin
  spinFrom?: number; spinTo?: number;   // e.g. 2026 -> 1985: pages flip up and over, fast in the middle, settling
  pos?: V3; rotY?: number; scale?: number;
  accent?: string;
};
/** year shown at spin progress t: accelerates, rushes, then lands softly (with a 2-page settle) */
export const calendarYearAt = (t: number, from: number, to: number) => {
  const u = clamp01(t), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
  return from + (to - from) * e;
};
export const WallCalendar: React.FC<WallCalendarProps> = ({ year = 2026, t = 0, spinFrom, spinTo, pos = OVAL.calendar.pos, rotY = OVAL.calendar.rotY, scale = 1, accent = "#c8302c" }) => {
  const { f } = useStage();
  const spinning = spinFrom !== undefined && spinTo !== undefined;
  const yf = spinning ? calendarYearAt(t, spinFrom!, spinTo!) : year;
  const dir = spinning ? Math.sign(spinTo! - spinFrom!) || 1 : 1;
  // the page on top shows `cur`; it flips away revealing `next` (the next year in the spin direction)
  const done = !spinning || t >= 1;
  const cur = done ? Math.round(yf) : dir < 0 ? Math.ceil(yf) : Math.floor(yf);
  const frac = done ? 0 : Math.abs(yf - cur);
  const next = cur + dir;
  const W = 0.46, H = (W * CAL.h) / CAL.w;
  const page = (y: number) => canvasTexture(`cal|${y}|${accent}`, CAL.w, CAL.h, 1, f, (g) => drawCalendarPage(g, y, accent));
  const m = useMemo(() => ({
    under: new THREE.MeshStandardMaterial({ roughness: 0.85 }), top: new THREE.MeshStandardMaterial({ roughness: 0.85 }), back: std("#efe6d0", 0.9, 0, { side: THREE.BackSide }),
    board: std("#7a5a3a", 0.7), coil: std("#c9ccd2", 0.3, 0.9), nail: std("#5a5a5a", 0.4, 0.8),
  }), []);
  setMap(m.under, page(frac > 0 ? next : cur));
  setMap(m.top, page(cur));
  const g = useMemo(() => ({ page: new THREE.PlaneGeometry(W, H).translate(0, -H / 2, 0), coil: new THREE.TorusGeometry(0.012, 0.003, 4, 10) }), [H]);
  const ang = frac > 0 ? -Math.PI * 0.92 * easeOut(frac * 1.15) : 0;   // the top page lifts toward the viewer and up over the binding
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      <mesh material={m.board} position={[0, 0, 0.004]} castShadow><boxGeometry args={[W + 0.05, H + 0.08, 0.008]} /></mesh>
      <group position={[0, H / 2 + 0.01, 0.012]}>
        <mesh geometry={g.page} material={m.under} position-z={0.0} />
        {frac > 0 ? <group position-z={0.003} rotation-x={ang}><mesh geometry={g.page} material={m.top} castShadow /><mesh geometry={g.page} material={m.back} /></group> : null}
        {Array.from({ length: 14 }, (_, i) => <mesh key={i} geometry={g.coil} material={m.coil} position={[-W / 2 + 0.03 + (i * (W - 0.06)) / 13, 0.004, 0.006]} rotation-y={Math.PI / 2} />)}
      </group>
      <mesh material={m.nail} position={[0, H / 2 + 0.06, 0.01]}><sphereGeometry args={[0.008, 8, 6]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- props on the desk
/** a chunky 1980s boombox (generic, no brand): silver body, two speakers, cassette deck, handle, antenna */
export const Boombox: React.FC<{ pos?: V3; rotY?: number; scale?: number; pump?: number }> = ({ pos = OVAL.boombox, rotY = -0.25, scale = 1, pump = 0 }) => {
  const g = useMemo(() => ({
    body: new RoundedBoxGeometry(0.62, 0.3, 0.16, 3, 0.03),
    cone: lathe([[0, 0.02], [0.03, 0.018], [0.075, 0.004], [0.088, 0], [0.095, 0.0]], 24).rotateX(Math.PI / 2),
    ring: new THREE.TorusGeometry(0.095, 0.009, 6, 32),
    handle: new THREE.TorusGeometry(0.22, 0.012, 6, 24, Math.PI),
    ant: new THREE.CylinderGeometry(0.004, 0.006, 0.42, 6),
    btn: new THREE.BoxGeometry(0.03, 0.015, 0.04),
  }), []);
  const m = useMemo(() => ({ body: std("#b9bcc4", 0.28, 0.85), dark: std("#1e1e22", 0.6), chrome: std("#e6e8ee", 0.12, 1), deck: new THREE.MeshStandardMaterial({ map: cassetteTex(), roughness: 0.3 }), led: glow("#ff3a6a", 3.5) }), []);
  const k = 1 + 0.08 * pump;
  return (
    <group position={pos} rotation-y={rotY} scale={scale}>
      <mesh geometry={g.body} material={m.body} position-y={0.15} castShadow receiveShadow />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.19, 0.145, 0.081]}>
        <mesh geometry={g.cone} material={m.dark} scale={[k, k, 1]} />
        <mesh geometry={g.ring} material={m.chrome} />
      </group>)}
      <mesh material={m.deck} position={[0, 0.15, 0.0815]}><planeGeometry args={[0.15, 0.094]} /></mesh>
      <mesh geometry={g.handle} material={m.chrome} position={[0, 0.3, 0]} />
      {[-0.08, -0.04, 0, 0.04, 0.08].map((x) => <mesh key={x} geometry={g.btn} material={m.dark} position={[x, 0.305, 0.03]} />)}
      <mesh material={m.led} position={[0.1, 0.24, 0.081]} layers={NOINK_L}><circleGeometry args={[0.006, 8]} /></mesh>
      <mesh geometry={g.ant} material={m.chrome} position={[-0.26, 0.48, -0.04]} rotation-z={0.5} />
    </group>
  );
};
/** a beige 1970s desk phone (generic) */
export const DeskPhone70s: React.FC<{ pos?: V3; rotY?: number; color?: string }> = ({ pos = [0.68, OVAL.deskTopY, DESK_Z - 0.18], rotY = -0.4, color = "#e8dcc0" }) => {
  const g = useMemo(() => ({ base: new RoundedBoxGeometry(0.22, 0.09, 0.24, 3, 0.03), hand: new RoundedBoxGeometry(0.24, 0.05, 0.06, 3, 0.022), dial: new THREE.CylinderGeometry(0.06, 0.06, 0.01, 20) }), []);
  const m = useMemo(() => ({ p: std(color, 0.35), d: std("#f6f2e8", 0.3) }), [color]);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={m.p} position-y={0.045} castShadow />
      <mesh geometry={g.hand} material={m.p} position-y={0.105} castShadow />
      <mesh geometry={g.dial} material={m.d} position={[0, 0.07, 0.07]} rotation-x={0.6} />
    </group>
  );
};

// ---------------------------------------------------------------- the location
export type OvalOfficeProps = {
  world: OvalWorld;
  rig?: boolean; rigOverrides?: Partial<RigProps>; hdri?: boolean;
  chair?: boolean;            // desk chair pushed aside behind the desk (default true)
  props?: boolean;            // era props on the desk: phone (boomer) / boombox (genx) (default true)
  calendar?: Omit<WallCalendarProps, "pos" | "rotY"> | null;   // Gen X wall calendar (default: shows 2026); null = none
  document?: DocumentProps | null;                              // the declaration on the desk; null = none
  t?: number;                 // frames, for the cloth sway
};
export const OvalOffice: React.FC<OvalOfficeProps> = ({ world, rig = true, rigOverrides, hdri = true, chair = true, props = true, calendar, document = null, t }) => {
  const st = useStage();
  const f = t ?? st.f;
  const S = OVAL_STYLES[world];
  const winLight = useMemo(() => new THREE.Color(S.view[0]), [S]);
  return (
    <group>
      {rig ? <LookRig {...OVAL_RIG[world]} {...rigOverrides} /> : null}
      {hdri ? <HDRI path="hdri/country_club_1k.hdr" intensity={world === "genx" ? 0.45 : 0.6} /> : null}
      <OvalShell st={S} deskPos={OVAL.desk} chair={chair ? [1.0, 0, DESK_Z - 1.2] : null} neon={world === "genx" ? "#ff4fc8" : null} />
      {OVAL.flags.map((p, i) => <FlagPole key={i} pos={p} height={2.55} size={1.25} mode="hang" flag={i === 0 ? "navy" : "us"} rotY={i === 0 ? Math.PI : 0} t={f} seed={i * 3 + 1} poleColor="#3a2a1a" finial="eagle" />)}
      {[-1.6, 0, 1.6].map((x) => <pointLight key={x} color={winLight} intensity={world === "genx" ? 5 : 7} distance={6} decay={2} position={[x, 2.6, -3.6]} />)}
      {world === "genx" ? <pointLight color="#ff5ad0" intensity={2.2} distance={8} decay={2} position={[0, 4.8, 0.5]} /> : null}
      {props && world === "boomer" ? <DeskPhone70s /> : null}
      {props && world === "genx" ? <Boombox /> : null}
      {world === "genx" && calendar !== null ? <WallCalendar {...(calendar ?? {})} /> : null}
      {document ? <Document {...document} /> : null}
    </group>
  );
};
