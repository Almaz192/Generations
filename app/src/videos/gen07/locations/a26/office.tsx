// Video 07, 2026 (agent D): the school FRONT OFFICE (shot a3), built from video 04's school pieces (LED panels, school
// door, wall clock, cork board, book stacks, potted plants, the outside view of the bus loop, the teacher's desk) plus
// a front counter, the secretary's monitor, an attendance whiteboard and a welcome banner (drawn, brush kit + fonts).
// Local frame = world: floor y = 0, back wall at z = OFFICE.z0 (behind the secretary), the visitors' side open toward +z.
//   the secretary sits behind the desk (her card plane OFFICE.sec), the monitor on the desk's right end angled toward
//   her and the counter (OFFICE.monitor), the front counter between the camera and the desk.
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR } from "../../../../engine/assets";
import { LookRig } from "../../../../engine/rig";
import type { V3 } from "../../../../engine/camera";
import { Build, NoInk, TX, Model } from "../../../gen01/locations/house/kit";
import { addWindow } from "../../../gen01/locations/house/window";
import { std, glow, useCloth, SchoolEnv, LedPanel, CorkBoard, SchoolClock, BookStack, OutsideView, SchoolDoor, TrashCan } from "../../../gen04/locations/school/parts";
import { TeacherDesk, DESK } from "../../../gen04/locations/props";
import { rbox, plastic, metal, mapMat, paintTex, B, HAND, DISPLAY, INK, text, rrect, rect, lathe } from "../../../gen04/locations/props/kit";
import { OfficeMonitor } from "./chromebook";
import type { A26Opts } from "./screens";
import { STUDENT } from "./screens";

const X0 = -2.3, X1 = 2.3, Z0 = -2.5, Z1 = 2.2, H = 2.75, WT = 0.12;
const DESK_POS: V3 = [0.15, 0, -1.25];
const WIN = { x0: 0.95, x1: 2.05, y0: 0.95, y1: 2.15 };
export const OFFICE = {
  x0: X0, x1: X1, z0: Z0, h: H,
  desk: { pos: DESK_POS, top: DESK.H },
  /** the secretary's card plane: just behind the desk's back edge (her side), centred a bit left of the desk centre */
  sec: [DESK_POS[0] - 0.12, 0, DESK_POS[2] - DESK.D / 2 - 0.05] as V3,
  /** the monitor on the desk's right end, pushed toward her side, turned to face her + the counter */
  monitor: { pos: [DESK_POS[0] + 0.56, DESK.H, DESK_POS[2] - 0.14] as V3, rotY: -0.95 },
  /** front counter (visitors' side): centre x, z of its front face, top height, length */
  counter: { x: 0, z: 0.12, top: 1.07, len: 3.2, d: 0.5 },
  light: { sec: { gain: 1.0, tint: "#fff4e8" } },
};
export const OFFICE_RIG = { look: "interior" as const, keyColor: "#fff2dc", sunWorld: [0.55, 0.6, 0.55] as V3, keyI: 1.9, fillI: 1.1, sky: "#f4efe8", ground: "#9a8a74", target: [0.2, 0.9, -1.2] as V3, shadowSize: 4.5, background: false, envI: 0.6 };

// ---------------------------------------------------------------- drawn things
const attendanceBoard = () => paintTex("g07d-attboard", 1024, 640, (g) => {
  g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, 1024, 640);
  text(g, "ATTENDANCE", 512, 70, { size: 76, font: DISPLAY, color: "#2f6fd6", align: "center" });
  text(g, "Tuesday, Dec 9", 512, 140, { size: 44, font: HAND, color: "#3a3c48", align: "center" });
  B.stroke(g, [[120, 172], [904, 176]], { w: 4, seed: 3, color: "#2f6fd6" });
  const rows = [["Gr 4", "2 absent"], ["Gr 5", "1 absent"], ["Gr 6", "3 absent"], ["Gr 7", "0 absent"]];
  rows.forEach(([a, b], i) => {
    text(g, a, 150, 240 + i * 92, { size: 48, font: HAND, color: "#2a2c34", align: "left" });
    text(g, b, 420, 240 + i * 92, { size: 48, font: HAND, color: i === 2 ? "#d0392b" : "#2a2c34", align: "left" });
  });
  B.fill(g, B.blob(860, 400, 56, 56, { seed: 9, wob: 0.05 }), "#ffd23a");
  text(g, "PE in gym!", 860, 520, { size: 36, font: HAND, color: "#1d7a3e", align: "center", rot: -0.06 });
});
const banner = () => paintTex("g07d-banner", 1024, 200, (g) => {
  g.fillStyle = "#1f3f7a"; g.fillRect(0, 0, 1024, 200);
  for (let k = 0; k < 16; k++) B.dab(g, 32 + k * 64, 18, 10, 10, k % 2 ? "#ffd23a" : "#ffffff", k);
  text(g, "WELCOME TO OAK HILL", 512, 110, { size: 84, font: DISPLAY, color: "#ffd23a", ink: INK, lw: 6, align: "center" });
});
const signInSheet = () => paintTex("g07d-signin", 256, 340, (g) => {
  g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, 256, 340);
  text(g, "VISITORS", 128, 30, { size: 30, font: DISPLAY, color: "#2a2c34", align: "center" });
  text(g, "please sign in", 128, 62, { size: 22, font: HAND, color: "#3a3c48", align: "center" });
  for (let i = 0; i < 9; i++) B.stroke(g, [[16, 92 + i * 27], [240, 92 + i * 27]], { w: 1.4, seed: i, color: "#8fb4e0", taper: [0, 0] });
  for (let i = 0; i < 3; i++) B.stroke(g, [[24, 84 + i * 27], [90 + i * 30, 80 + i * 27], [150 + i * 14, 86 + i * 27]], { w: 2, seed: 20 + i, color: "#2a3a8a" });
});
const tentSign = () => paintTex("g07d-tent", 512, 192, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 192);
  B.outline(g, rrect(10, 10, 492, 172, 8, 2, 0.5), { w: 5, seed: 3, color: "#2f6fd6", k: 0.2 });
  text(g, "FRONT OFFICE", 256, 72, { size: 58, font: DISPLAY, color: "#2f6fd6", align: "center" });
  text(g, "Mrs. Diaz", 256, 136, { size: 46, font: HAND, color: "#2a2c34", align: "center" });
});
const flyer = (k: number) => paintTex(`g07d-flyer${k}`, 256, 330, (g) => {
  const bg = ["#fff3c8", "#d8f0ff", "#ffe0ea", "#e2f6d8"][k % 4];
  g.fillStyle = bg; g.fillRect(0, 0, 256, 330);
  const t = [["BAKE", "SALE"], ["BOOK", "FAIR"], ["PICTURE", "DAY"], ["FIELD", "TRIP"]][k % 4];
  text(g, t[0], 128, 70, { size: 50, font: DISPLAY, color: "#2a2c34", align: "center" });
  text(g, t[1], 128, 130, { size: 50, font: DISPLAY, color: ["#d0392b", "#2f6fd6", "#c0399b", "#1d7a3e"][k % 4], align: "center" });
  B.fill(g, B.blob(128, 230, 60, 52, { seed: k + 5, wob: 0.08 }), ["#e8a04a", "#5a8ae8", "#ff8ab0", "#6ab04a"][k % 4]);
});

// ---------------------------------------------------------------- the room box + set dressing
const Shell: React.FC = () => {
  const plaster = usePBR(TX("plastered_wall_04", "arm", { color: "#efe9dc", repeat: [3, 2] }));
  const lvt = useCloth("laminate_floor_02", "#cdb89a", (X1 - X0) / 1.7, (Z1 - Z0) / 1.7, { roughnessValue: 0.6 });
  const m = useMemo(() => ({
    wall: std("#e9e3d4", 0.85), accent: std("#bccab2", 0.85), base: std("#5e6a74", 0.5), ceil: (() => { const c = std("#f2f0ea", 0.95); c.emissive.set("#e6e2da"); c.emissiveIntensity = 0.3; return c; })(),
    trim: std("#2a2c2e", 0.4, 0.4), glass: new THREE.MeshStandardMaterial({ color: "#dde8ee", roughness: 0.03, transparent: true, opacity: 0.12, depthWrite: false }),
    sill: std("#d8d2c4", 0.5), blind: std("#e8e6e0", 0.45, 0.2),
  }), []);
  const geo = useMemo(() => {
    const b = new Build();
    // back wall (accent) with the window opening on the right
    const bz = Z0 - WT / 2;
    b.box("accent", WIN.x0 - X0, H, WT, [(X0 + WIN.x0) / 2, H / 2, bz]);
    b.box("accent", X1 - WIN.x1, H, WT, [(WIN.x1 + X1) / 2, H / 2, bz]);
    b.box("accent", WIN.x1 - WIN.x0, WIN.y0, WT, [(WIN.x0 + WIN.x1) / 2, WIN.y0 / 2, bz]);
    b.box("accent", WIN.x1 - WIN.x0, H - WIN.y1, WT, [(WIN.x0 + WIN.x1) / 2, (H + WIN.y1) / 2, bz]);
    b.at([(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0], 0, () => addWindow(b, { w: WIN.x1 - WIN.x0, h: WIN.y1 - WIN.y0, depth: WT, casing: 0.06, stool: false, sill: false, panes: [2, 1] }));
    b.box("sill", WIN.x1 - WIN.x0 + 0.12, 0.035, 0.2, [(WIN.x0 + WIN.x1) / 2, WIN.y0 - 0.017, Z0 + 0.08]);
    // side walls (left has the hall door opening)
    b.box("wall", WT, H, Z1 - Z0, [X1 + WT / 2, H / 2, (Z0 + Z1) / 2]);
    const d0 = -1.75, d1 = -0.85;
    b.box("wall", WT, H, d0 - Z0, [X0 - WT / 2, H / 2, (Z0 + d0) / 2]);
    b.box("wall", WT, H, Z1 - d1, [X0 - WT / 2, H / 2, (d1 + Z1) / 2]);
    b.box("wall", WT, H - 2.13, d1 - d0, [X0 - WT / 2, (H + 2.13) / 2, (d0 + d1) / 2]);
    b.box("ceil", X1 - X0 + 0.4, 0.1, Z1 - Z0 + 0.4, [0, H + 0.05, (Z0 + Z1) / 2]);
    const bb = 0.1, bt = 0.012;
    b.box("base", X1 - X0, bb, bt, [0, bb / 2, Z0 + bt / 2 + 0.001]).box("base", bt, bb, Z1 - Z0, [X1 - bt / 2 - 0.001, bb / 2, (Z0 + Z1) / 2]);
    // horizontal blinds pulled half down in the window
    for (let i = 0; i < 16; i++) b.box("blind", WIN.x1 - WIN.x0 - 0.04, 0.003, 0.025, [(WIN.x0 + WIN.x1) / 2, WIN.y1 - 0.03 - i * 0.034, Z0 + 0.05], [0.5, 0, 0]);
    return b.done();
  }, []);
  const M: Record<string, THREE.Material> = { wall: m.wall, accent: m.accent, base: m.base, ceil: m.ceil, trim: m.trim, glass: m.glass, sill: m.sill, blind: m.blind };
  if (!lvt || !plaster) return null;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, (Z0 + Z1) / 2]} material={lvt} receiveShadow><planeGeometry args={[X1 - X0, Z1 - Z0]} /></mesh>
      {Object.entries(geo).map(([k, g]) => (k === "glass"
        ? <NoInk key={k}><mesh geometry={g} material={M.glass} /></NoInk>
        : <mesh key={k} geometry={g} material={M[k] ?? m.wall} castShadow={k !== "ceil"} receiveShadow />))}
      <OutsideView pos={[(WIN.x0 + WIN.x1) / 2 + 0.4, 1.5, Z0 - 3.2]} rotY={0} w={9} h={5.4} kind="day" gain={1.35} />
      <SchoolDoor pos={[X0, 0, -1.3]} rotY={Math.PI / 2} w={0.84} h={2.09} open={0} leaf="#d2a878" frame="#2a2c2e" style="slit" depth={WT} />
    </group>
  );
};

const Counter: React.FC = () => {
  const c = OFFICE.counter;
  const oak = useCloth("dark_wood", "#d8b07c", 2, 0.6, { roughnessValue: 0.5 });
  const m = useMemo(() => ({
    body: std("#e4dfd2", 0.6), kick: std("#4a4e56", 0.6), top: std("#f2efe6", 0.35, 0.05),
    sheet: mapMat(signInSheet(), 0.85, { polygonOffset: true, polygonOffsetFactor: -1 }), board: plastic("#8a5a34", 0.5), clip: metal("#c0c4ca", 0.3),
    bell: metal("#d8b860", 0.25), bellBase: plastic("#2a2c30", 0.5), cup: plastic("#2f6fd6", 0.45), pen: plastic("#1d1d22", 0.4), penB: plastic("#d0392b", 0.4),
    tent: mapMat(tentSign(), 0.7), jar: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transmission: 0.8, transparent: true, opacity: 0.35 }),
    candy: ["#ff5a5a", "#ffd23a", "#3ac0a0", "#7a5ae0", "#ff8a3d"].map((cc) => plastic(cc, 0.3)),
  }), []);
  const bellG = useMemo(() => lathe([[0.0, 0.03], [0.02, 0.03], [0.034, 0.018], [0.04, 0.005], [0.04, 0.0]]), []);
  if (!oak) return null;
  const y = c.top, zc = c.z - c.d / 2;
  return (
    <group>
      {/* body (visitors see the panelled front), a kick plate, a wood top with a raised transaction ledge */}
      <mesh material={m.body} position={[c.x, (y - 0.04) / 2, zc]} castShadow receiveShadow><boxGeometry args={[c.len, y - 0.04, c.d]} /></mesh>
      <mesh material={m.kick} position={[c.x, 0.05, c.z + 0.005]}><boxGeometry args={[c.len, 0.1, 0.02]} /></mesh>
      {[-1.2, -0.4, 0.4, 1.2].map((x) => <mesh key={x} material={oak} position={[c.x + x, 0.55, c.z + 0.008]} castShadow><boxGeometry args={[0.7, 0.7, 0.012]} /></mesh>)}
      <mesh material={oak} position={[c.x, y - 0.02, zc + 0.03]} castShadow receiveShadow><boxGeometry args={[c.len + 0.08, 0.04, c.d + 0.12]} /></mesh>
      {/* on the top: the sign-in clipboard, a pen on a chain, the bell, a cup of pens, the name sign, a candy jar */}
      <group position={[c.x - 0.55, y, zc + 0.1]} rotation-y={0.15}>
        <mesh material={m.board} position-y={0.004} castShadow><boxGeometry args={[0.24, 0.006, 0.32]} /></mesh>
        <mesh material={m.sheet} position-y={0.0075} rotation-x={-Math.PI / 2}><planeGeometry args={[0.215, 0.285]} /></mesh>
        <mesh material={m.clip} position={[0, 0.014, -0.15]}><boxGeometry args={[0.09, 0.012, 0.03]} /></mesh>
        <mesh material={m.pen} position={[0.15, 0.008, 0.04]} rotation={[0, 0.6, Math.PI / 2]}><cylinderGeometry args={[0.005, 0.005, 0.14, 8]} /></mesh>
      </group>
      <group position={[c.x + 0.25, y, zc + 0.12]}>
        <mesh material={m.bellBase} position-y={0.006}><cylinderGeometry args={[0.045, 0.048, 0.012, 24]} /></mesh>
        <mesh geometry={bellG} material={m.bell} position-y={0.012} castShadow />
        <mesh material={m.bell} position-y={0.05}><cylinderGeometry args={[0.005, 0.005, 0.012, 10]} /></mesh>
      </group>
      <group position={[c.x - 0.15, y, zc - 0.02]}>
        <mesh material={m.cup} position-y={0.05} castShadow><cylinderGeometry args={[0.035, 0.032, 0.1, 18]} /></mesh>
        {[[-0.012, 0.1, m.pen], [0.01, -0.1, m.penB], [0.0, 0.25, m.pen]].map(([x, r, mm], i) => <mesh key={i} material={mm as THREE.Material} position={[x as number, 0.12, 0]} rotation-z={r as number}><cylinderGeometry args={[0.0045, 0.0045, 0.14, 8]} /></mesh>)}
      </group>
      <group position={[c.x + 0.75, y, zc + 0.05]} rotation-y={-0.12}>
        {[-1, 1].map((s) => <mesh key={s} material={m.tent} position={[0, 0.045, s * 0.022]} rotation-x={s * 0.45} castShadow><planeGeometry args={[0.24, 0.09]} /></mesh>)}
      </group>
      <group position={[c.x + 1.25, y, zc - 0.02]}>
        <NoInk><mesh material={m.jar} position-y={0.08}><cylinderGeometry args={[0.07, 0.07, 0.16, 24]} /></mesh></NoInk>
        {Array.from({ length: 14 }, (_, i) => <mesh key={i} material={m.candy[i % 5]} position={[Math.cos(i * 2.3) * 0.04, 0.015 + Math.floor(i / 5) * 0.022, Math.sin(i * 2.3) * 0.04]}><sphereGeometry args={[0.013, 10, 8]} /></mesh>)}
      </group>
    </group>
  );
};

const DeskTop: React.FC = () => {
  const y = DESK.H, p = DESK_POS;
  const m = useMemo(() => ({
    kb: plastic("#e8e8ea", 0.5), keys: plastic("#c8cad0", 0.6), mouse: plastic("#2a2c30", 0.4), pad: plastic("#3a4a6a", 0.8),
    phone: plastic("#2a2c30", 0.45), mug: plastic("#d0392b", 0.4), paper: std("#fbfaf4", 0.9), tray: plastic("#2a2c30", 0.5),
    frame: plastic("#c8a070", 0.5), photo: std("#8ab0d0", 0.6), file: ["#f0b83a", "#3a8ee8", "#e8604a"].map((c) => std(c, 0.8)),
  }), []);
  return (
    <group position={[p[0], y, p[2]]}>
      {/* keyboard + mouse on a pad, toward her side (-z) */}
      <mesh material={m.kb} position={[0.0, 0.01, -0.2]} rotation-y={-0.15} castShadow><boxGeometry args={[0.42, 0.02, 0.14]} /></mesh>
      <mesh material={m.pad} position={[0.32, 0.002, -0.2]}><boxGeometry args={[0.22, 0.004, 0.19]} /></mesh>
      <mesh material={m.mouse} position={[0.32, 0.016, -0.2]} castShadow><sphereGeometry args={[0.03, 16, 10]} /></mesh>
      {/* desk phone, mug, an in-tray with papers, a photo frame, folders */}
      <group position={[-0.58, 0, -0.05]} rotation-y={0.4}>
        <mesh material={m.phone} position-y={0.03} castShadow><boxGeometry args={[0.2, 0.06, 0.18]} /></mesh>
        <mesh material={m.phone} position={[-0.06, 0.07, 0]} rotation-z={0.1} castShadow><boxGeometry args={[0.05, 0.03, 0.2]} /></mesh>
      </group>
      <mesh material={m.mug} position={[-0.3, 0.05, 0.1]} castShadow><cylinderGeometry args={[0.04, 0.036, 0.1, 18]} /></mesh>
      <mesh material={m.tray} position={[-0.6, 0.03, 0.22]} castShadow><boxGeometry args={[0.3, 0.06, 0.24]} /></mesh>
      <mesh material={m.paper} position={[-0.6, 0.065, 0.22]}><boxGeometry args={[0.215, 0.012, 0.28]} /></mesh>
      {m.file.map((fm, i) => <mesh key={i} material={fm} position={[-0.25 + i * 0.012, 0.01 + i * 0.008, 0.25]} rotation-y={0.08 * i} castShadow><boxGeometry args={[0.24, 0.006, 0.31]} /></mesh>)}
      <group position={[0.0, 0, 0.3]} rotation-y={Math.PI + 0.3}>
        <mesh material={m.frame} position-y={0.08} rotation-x={-0.2} castShadow><boxGeometry args={[0.14, 0.18, 0.015]} /></mesh>
      </group>
    </group>
  );
};

/** a3 only: a soft wall-coloured veil over the cork board's top half so the burned-in label reads on a calm wall
 *  (alpha fades out downward; no ink) */
const BoardVeil: React.FC = () => {
  const mat = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 4; cv.height = 128;
    const g = cv.getContext("2d")!, gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "#f4f4f4"); gr.addColorStop(0.6, "#d0d0d0"); gr.addColorStop(1, "#000000");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    const t = new THREE.CanvasTexture(cv);
    return new THREE.MeshStandardMaterial({ color: "#e9e3d4", roughness: 0.85, alphaMap: t, transparent: true, depthWrite: false });
  }, []);
  return <NoInk><mesh material={mat} position={[0.28, 1.74, Z0 + 0.05]} renderOrder={2}><planeGeometry args={[1.12, 0.58]} /></mesh></NoInk>;
};

const BackWall: React.FC = () => {
  const m = useMemo(() => ({
    board: new THREE.MeshStandardMaterial({ map: attendanceBoard(), roughness: 0.2, polygonOffset: true, polygonOffsetFactor: -1 }), frame: std("#b8bcc0", 0.3, 0.8),
    banner: mapMat(banner(), 0.7, { polygonOffset: true, polygonOffsetFactor: -1 }),
    flyers: [0, 1, 2, 3].map((k) => mapMat(flyer(k), 0.8, { polygonOffset: true, polygonOffsetFactor: -2 })),
    cab: std("#8a9098", 0.45, 0.5), handle: metal("#d0d4d8", 0.3), printer: plastic("#ecedf0", 0.4), shelf: std("#c8a070", 0.55),
  }), []);
  const z = Z0 + 0.004;
  return (
    <group>
      {/* attendance whiteboard behind her, left */}
      <mesh material={m.frame} position={[-1.0, 1.62, z + 0.008]} castShadow><boxGeometry args={[1.28, 0.82, 0.016]} /></mesh>
      <mesh material={m.board} position={[-1.0, 1.62, z + 0.0175]}><planeGeometry args={[1.2, 0.75]} /></mesh>
      {/* the banner high across the wall */}
      <mesh material={m.banner} position={[-0.35, 2.42, z + 0.003]}><planeGeometry args={[1.9, 0.37]} /></mesh>
      {/* cork board with flyers between the board and the window */}
      <CorkBoard era="e26" pos={[0.28, 1.6, z]} w={0.95} h={0.75} frame="#d8d4cc" />
      {m.flyers.map((fm, k) => <mesh key={k} material={fm} position={[0.0 + (k % 2) * 0.48 + (k > 1 ? 0.06 : 0), 1.78 - Math.floor(k / 2) * 0.36, z + 0.03]} rotation-z={(k % 2 ? 1 : -1) * 0.05}><planeGeometry args={[0.2, 0.26]} /></mesh>)}
      <SchoolClock pos={[1.5, 2.38, Z0]} scale={0.9} />
      {/* file cabinet (left corner) with the printer on top, a shelf of binders over it */}
      <mesh material={m.cab} position={[-1.95, 0.66, Z0 + 0.32]} castShadow receiveShadow><boxGeometry args={[0.46, 1.32, 0.62]} /></mesh>
      {[0.3, 0.62, 0.94, 1.22].map((y) => <mesh key={y} material={m.handle} position={[-1.95, y, Z0 + 0.635]}><boxGeometry args={[0.14, 0.02, 0.02]} /></mesh>)}
      <mesh material={m.printer} position={[-1.95, 1.43, Z0 + 0.3]} castShadow><boxGeometry args={[0.42, 0.22, 0.4]} /></mesh>
      <mesh material={m.shelf} position={[-1.9, 2.0, Z0 + 0.13]} castShadow receiveShadow><boxGeometry args={[0.7, 0.025, 0.24]} /></mesh>
      <BookStack pos={[-1.95, 2.013, Z0 + 0.13]} n={3} seed={11} />
      <Model path="models/potted_plant_04/potted_plant_04.glb" pos={[WIN.x0 + 0.25, WIN.y0, Z0 + 0.1]} scale={1.1} rotY={0.6} />
      <Model path="models/potted_plant_04/potted_plant_04.glb" pos={[2.0, 0, -1.6]} scale={2.6} rotY={2} />
      <TrashCan pos={[0.95, 0, DESK_POS[2] - 0.2]} h={0.38} color="#3a4a5a" />
    </group>
  );
};

export type FrontOfficeProps = { t?: number; opts?: A26Opts; rig?: boolean; counter?: boolean; calmBoard?: boolean };
/** the whole office; the monitor shows "office" at local frame t */
export const FrontOffice: React.FC<FrontOfficeProps> = ({ t = 0, opts, rig = true, counter = true, calmBoard = false }) => {
  const spots = useMemo(() => [
    { c: "#f4f8ff", k: 3.2, p: [(WIN.x0 + WIN.x1) / 2, 1.55, Z0 - 0.02] as V3, s: [WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, 0.05] as V3 },
    { c: "#f8f8ff", k: 3.5, p: [0, H - 0.05, -0.8] as V3, s: [3, 0.04, 0.6] as V3 },
  ], []);
  return (
    <group>
      {rig ? <LookRig {...OFFICE_RIG} /> : null}
      <SchoolEnv id="g07d-office" min={[X0, 0, Z0]} max={[X1, H, Z1]} base="#e9e3d4" floor="#c8b89a" spots={spots} intensity={0.55} />
      <Shell />
      {[[-0.9, -1.4], [0.9, -1.4], [0, 0.9]].map(([x, z]) => <LedPanel key={`${x}${z}`} pos={[x, H, z]} />)}
      <BackWall />
      {calmBoard ? <BoardVeil /> : null}
      <TeacherDesk pos={DESK_POS} rotY={0} era="e26" dress={false} drawer={0} contents={[]} laptop={null} />
      <DeskTop />
      <OfficeMonitor pos={OFFICE.monitor.pos} rotY={OFFICE.monitor.rotY} t={t} opts={opts} />
      {counter ? <Counter /> : null}
      <pointLight position={[(WIN.x0 + WIN.x1) / 2, 1.6, Z0 + 0.6]} color="#fff4e2" intensity={1.2} distance={4} decay={2} />
    </group>
  );
};
export { STUDENT };
void glow; void rect; void rbox; void HAND;
