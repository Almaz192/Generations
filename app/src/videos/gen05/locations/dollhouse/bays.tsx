// Video 05, the hook dollhouse (agent B): the two rooms built here, each in its own local frame (centred on x = 0, floor
// y = 0, open front toward +z, no rig / env / front wall), like the other agents' `lite` rooms.
//   LibraryBay86 = a corner of the 1986 school library: the card catalog wall (library86 CardCatalog, turned to face the
//                  front) with THE pulled drawer, a reading-table end with a green banker's lamp, QUIET PLEASE, troffers.
//   Bay17        = a corner of video 03's 2017 bedroom (Bedroom17 has a closed front wall + a sky dome, so it cannot be
//                  cut open): the same blush walls, laminate, taped-up posters, fairy lights, night window, a bed, a
//                  beanbag, and agent D's HomeworkNook (desk, worksheet, lamp, chair) at its own Z17 marks.
// Built in useMemo / during render only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Build, NoInk } from "../../../gen01/locations/house/kit";
import { paintTex } from "../../../gen01/paint";
import { B, rect } from "../../../gen01/locations/genz/draw";
import { std, glow } from "../../../gen03/locations/rooms/crt";
import { useCloth } from "../../../gen03/locations/rooms/cloth";
import { Beanbag, FairySwag, cushionGeo } from "../../../gen03/locations/rooms/furniture";
import { posterDream, posterPalm } from "../../../gen03/locations/rooms/draw";
import { Troffer } from "../../../gen04/locations/school/parts";
import { cmuWall, ceilingTile, surfaceMat } from "../../../gen04/locations/school/tex";
import { CardCatalog, PulledDrawer, ReadingTable, carpetSurf } from "../library86";
import { quietSign } from "../library86/draw";
import { HomeworkNook } from "../z17";
import { L86B, B17B, floorOf } from "./layout";

// ================================================================ 1986: the library corner
export const LibraryBay86: React.FC<{ pull?: number; flip?: number }> = ({ pull = 0.34, flip = 0 }) => {
  const F = floorOf("l86"), W = F.w, WT = F.wall, H = L86B.h, Z0 = L86B.back, Z1 = L86B.front, D = Z1 - Z0, ZC = (Z0 + Z1) / 2;
  const surf = useMemo(() => ({ cmu: cmuWall(), ceil: ceilingTile(), carpet: carpetSurf() }), []);
  const m = useMemo(() => {
    const cp = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.repeat.set(rx, ry); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
    const carpet = new THREE.MeshStandardMaterial({ map: cp(surf.carpet.map, W / 0.9, D / 0.9), normalMap: cp(surf.carpet.normal, W / 0.45, D / 0.45), roughness: 0.96 });
    carpet.normalScale.set(0.6, 0.6); carpet.envMapIntensity = 0.3;
    const ceil = surfaceMat(surf.ceil, { rough: 0.95, normalScale: 0.6 }); ceil.emissive.set("#e8e2d6"); ceil.emissiveIntensity = 0.25;
    return { carpet, ceil, wall: surfaceMat(surf.cmu, { color: "#f0e0c2", rough: 0.85, normalScale: 0.7 }), base: std("#4a3020", 0.6), sign: new THREE.MeshStandardMaterial({ map: quietSign(), roughness: 0.6 }) };
  }, [surf, W, D]);
  const geo = useMemo(() => {
    const b = new Build(), t = surf.cmu.size[0];
    b.box("wall", W + 2 * WT, H, WT, [0, H / 2, Z0 - WT / 2], [0, 0, 0], t);
    for (const s of [-1, 1]) b.box("wall", WT, H, D, [s * (W / 2 + WT / 2), H / 2, ZC], [0, 0, 0], t);
    b.box("ceil", W + 2 * WT, 0.08, D, [0, H + 0.04, ZC], [0, 0, 0], surf.ceil.size[0]);
    b.box("base", W, 0.1, 0.012, [0, 0.05, Z0 + 0.006]);
    return b.done();
  }, [surf, W, WT, H, Z0, D, ZC]);
  const M: Record<string, THREE.Material> = { wall: m.wall, ceil: m.ceil, base: m.base };
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, ZC]} material={m.carpet} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} receiveShadow />)}
      {[-1.4, 1.2].map((x) => <Troffer key={x} pos={[x, H, ZC - 0.2]} rotY={Math.PI / 2} color="#fff3e0" light={0} />)}
      <group position={L86B.catPos} rotation-y={L86B.catRotY}>
        <CardCatalog lite />
        <PulledDrawer out={pull} flip={flip} lite />
      </group>
      <ReadingTable pos={L86B.table.pos} rotY={Math.PI / 2} len={L86B.table.len} w={L86B.table.w} chairs={false} lamps={1} light={0} seed={9} />
      <mesh material={m.sign} position={L86B.sign} castShadow><boxGeometry args={[1.15, 0.3, 0.03]} /></mesh>
    </group>
  );
};

// ================================================================ 2017: the bedroom corner
/** blue-hour night outside the window: a navy gradient, a few stars, a thin moon (brush kit) */
const nightTex = () => paintTex("g05-doll-night17", 360, 400, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, "#141c3c"); gr.addColorStop(0.7, "#2b3566"); gr.addColorStop(1, "#4a4a78");
  g.fillStyle = gr; g.fillRect(0, 0, 360, 400);
  const r = B.rng(17);
  for (let i = 0; i < 18; i++) B.dab(g, r() * 360, r() * 260, 2 + r() * 2, 2 + r() * 2, "rgba(255,244,214,0.85)", i);
  B.fill(g, [[250, 70], [282, 92], [290, 124], [276, 156], [252, 170], [268, 140], [270, 108], [262, 86]], "#f6ecc8");
  B.fill(g, rect(0, 330, 360, 70), "#1c2040");
  for (let i = 0; i < 6; i++) B.fill(g, rect(20 + i * 58, 300 - (i % 3) * 18, 40, 100), "#232848");
});

export const Bay17: React.FC<{ lamp?: number }> = ({ lamp = 0.8 }) => {
  const F = floorOf("b17"), WT = F.wall, { x0: X0, x1: X1, back: Z0, front: Z1, h: H, win: WIN, bed: BED } = B17B;
  const W = X1 - X0, D = Z1 - Z0, ZC = (Z0 + Z1) / 2;
  const floor = useCloth("laminate_floor_02", "#e9dccb", W / 1.2, D / 1.2, { roughnessValue: 0.5 });
  const duvet = useCloth("waffle_pique_cotton", "#f6f3ee", 2, 2, { roughnessValue: 0.9 });
  const m = useMemo(() => ({
    wall: std("#edc9c4", 0.88), trim: std("#fbf7f2", 0.5), ceil: std("#f6efe9", 0.95), glass: new THREE.MeshStandardMaterial({ color: "#dde8f4", roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false }),
    night: new THREE.MeshBasicMaterial({ map: nightTex(), toneMapped: false }), dream: new THREE.MeshStandardMaterial({ map: posterDream(), roughness: 0.85 }), palm: new THREE.MeshStandardMaterial({ map: posterPalm(), roughness: 0.85 }),
    head: std("#c9a3b6", 0.9), frame: std("#f2ede6", 0.5), pillow: std("#fbf9f6", 0.85), plush: std("#9fd3c7", 0.9), rug: std("#f1ece4", 0.98), dome: glow("#fff1da", 1.6),
  }), []);
  const geo = useMemo(() => {
    const b = new Build();
    // back wall with the window opening
    const wl = WIN.x0 - X0, wr = X1 - WIN.x1, zb = Z0 - WT / 2;
    b.box("wall", wl + WT, H, WT, [X0 - WT + (wl + WT) / 2, H / 2, zb]).box("wall", wr + WT, H, WT, [X1 + WT - (wr + WT) / 2, H / 2, zb]);
    b.box("wall", WIN.x1 - WIN.x0, WIN.y0, WT, [(WIN.x0 + WIN.x1) / 2, WIN.y0 / 2, zb]).box("wall", WIN.x1 - WIN.x0, H - WIN.y1, WT, [(WIN.x0 + WIN.x1) / 2, (H + WIN.y1) / 2, zb]);
    for (const s of [-1, 1]) b.box("wall", WT, H, D, [s > 0 ? X1 + WT / 2 : X0 - WT / 2, H / 2, ZC]);
    b.box("ceil", W + 2 * WT, 0.08, D, [0, H + 0.04, ZC]);
    // window casing + sill, baseboards
    const cx = (WIN.x0 + WIN.x1) / 2, cy = (WIN.y0 + WIN.y1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0;
    b.box("trim", ww + 0.16, 0.07, 0.03, [cx, WIN.y1 + 0.035, Z0 + 0.015]).box("trim", ww + 0.16, 0.07, 0.03, [cx, WIN.y0 - 0.035, Z0 + 0.015]);
    for (const s of [-1, 1]) b.box("trim", 0.07, wh, 0.03, [cx + s * (ww / 2 + 0.035), cy, Z0 + 0.015]);
    b.box("trim", ww + 0.2, 0.025, 0.12, [cx, WIN.y0 - 0.01, Z0 + 0.06]);
    b.box("trim", 0.03, wh, 0.03, [cx, cy, Z0 - WT / 2]).box("trim", ww, 0.03, 0.03, [cx, cy, Z0 - WT / 2]);
    b.box("trim", W, 0.08, 0.012, [0, 0.04, Z0 + 0.006]);
    for (const s of [-1, 1]) b.box("trim", 0.012, 0.08, D, [s * (W / 2 - 0.006), 0.04, ZC]);
    // the bed: headboard on the back wall, frame, mattress (the duvet + pillows are separate meshes)
    const bw = BED.x1 - BED.x0, bl = BED.z1 - BED.z0, bx = (BED.x0 + BED.x1) / 2;
    b.box("frame", bw + 0.04, 0.24, bl, [bx, 0.17, (BED.z0 + BED.z1) / 2]);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box("frame", 0.05, 0.06, 0.05, [bx + dx * (bw / 2 - 0.03), 0.03, (BED.z0 + BED.z1) / 2 + dz * (bl / 2 - 0.03)]);
    const d = b.done();
    return { wall: d.wall, ceil: d.ceil, trim: d.trim, frame: d.frame, headboard: cushionGeo(bw + 0.08, 0.95, 0.09, 0.04), duvet: cushionGeo(bw + 0.06, 0.12, bl - 0.18, 0.05), pillow: cushionGeo(0.6, 0.12, 0.32, 0.05) };
  }, [WT, H, D, ZC, W, X0, X1, Z0, WIN, BED]);
  if (!floor || !duvet) return null;
  const bx = (BED.x0 + BED.x1) / 2;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, ZC]} material={floor} receiveShadow><planeGeometry args={[W, D]} /></mesh>
      <mesh geometry={geo.wall} material={m.wall} receiveShadow />
      <mesh geometry={geo.ceil} material={m.ceil} />
      <mesh geometry={geo.trim} material={m.trim} castShadow receiveShadow />
      <mesh geometry={geo.frame} material={m.frame} castShadow receiveShadow />
      <NoInk><mesh material={m.night} position={[(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0 - WT - 0.3]}><planeGeometry args={[WIN.x1 - WIN.x0 + 0.6, WIN.y1 - WIN.y0 + 0.6]} /></mesh></NoInk>
      <NoInk><mesh material={m.glass} position={[(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, Z0 - WT / 2]}><planeGeometry args={[WIN.x1 - WIN.x0, WIN.y1 - WIN.y0]} /></mesh></NoInk>
      <mesh material={m.dream} position={[-1.05, 1.62, Z0 + 0.005]} rotation-z={0.025} receiveShadow><planeGeometry args={[0.42, 0.59]} /></mesh>
      <mesh material={m.palm} position={[-0.42, 1.5, Z0 + 0.005]} rotation-z={-0.03} receiveShadow><planeGeometry args={[0.38, 0.53]} /></mesh>
      <FairySwag a={[X0 + 0.12, H - 0.12, Z0 + 0.04]} b={[X1 - 0.12, H - 0.12, Z0 + 0.04]} n={5} sag={0.16} light={0} lights={0} />
      <mesh geometry={geo.headboard} material={m.head} position={[bx, 0.62, BED.z0 + 0.045]} castShadow receiveShadow />
      <mesh geometry={geo.duvet} material={duvet} position={[bx, BED.top - 0.02, (BED.z0 + BED.z1) / 2 + 0.09]} castShadow receiveShadow />
      <mesh geometry={geo.pillow} material={m.pillow} position={[bx, BED.top + 0.08, BED.z0 + 0.26]} rotation-x={-0.35} castShadow />
      <mesh material={m.plush} position={[bx + 0.18, BED.top + 0.12, BED.z0 + 0.5]} castShadow><sphereGeometry args={[0.1, 16, 12]} /></mesh>
      <mesh material={m.rug} rotation-x={-Math.PI / 2} position={[0.3, 0.004, -0.55]} scale={[1.15, 0.85, 1]} receiveShadow><circleGeometry args={[0.7, 48]} /></mesh>
      <Beanbag pos={[-1.6, 0, -0.15]} rotY={0.5} color="#6fb2cf" />
      <NoInk><mesh material={m.dome} position={[0.2, H - 0.012, ZC]} rotation-x={Math.PI / 2}><circleGeometry args={[0.17, 32]} /></mesh></NoInk>
      <HomeworkNook lamp={lamp} />
    </group>
  );
};
