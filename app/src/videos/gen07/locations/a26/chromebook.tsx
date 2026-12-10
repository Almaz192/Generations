// READY — video 07, 2026 (agent D): Alpha's school Chromebook and the office monitor, built in code, plain, no logos.
//   <Chromebook pos rotY open screen t opts color gain spill/>  video 04's SchoolLaptop body (same LAPTOP_M sizes, so
//        laptopScreenPoint() works for cameras; rubber bumper, a school asset tag on the lid) with the 2026 screens of
//        screens.ts (mimic / ended / email / class / off). Local frame: origin on the surface under the base centre, the
//        user sits at +z, the hinge at -z (rotY = PI when the user faces +z).
//   <OfficeMonitor pos rotY t opts/>  a 24" desktop monitor on a foot (the secretary's), screen "office".
//   SCREEN_TINT[kind]  the colour each screen throws on a face (for card tints / spill lights)
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mapMat, plastic, metal, rbox, roundRectPlane, roundRectShape, useDrawTexture, makeScreenMaterial, paintTex, text, B, HAND, INK, NOINK_L } from "../../../gen04/locations/props/kit";
import { LAPTOP_M, laptopScreenPoint } from "../../../gen04/locations/props/gadgets";
import { keyboardTex } from "../../../gen04/locations/props/art";
import type { V3 } from "../../../../engine/camera";
import { SCR7, drawA26, keyA26 } from "./screens";
import type { A26Screen, A26Opts } from "./screens";

export { LAPTOP_M, laptopScreenPoint };
export const SCREEN_TINT: Record<A26Screen, string> = { off: "#ffffff", mimic: "#e6dcff", ended: "#ece4ff", email: "#eef2ff", class: "#e8eef8", office: "#eef2ff" };

const assetTag = () => paintTex("g07d-asset-tag", 256, 96, (g) => {
  g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 256, 96);
  text(g, "PROPERTY OF", 128, 22, { size: 18, font: HAND, color: INK, align: "center" });
  text(g, "OAK HILL SCHOOLS", 128, 46, { size: 21, font: HAND, color: INK, align: "center" });
  for (let k = 0; k < 40; k++) B.stroke(g, [[24 + k * 5.2, 62], [24 + k * 5.2, 88]], { w: k % 3 ? 1.6 : 3, seed: k + 7, color: INK, taper: [0, 0] });
});
const starSticker = () => paintTex("g07d-star-sticker", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  const P: [number, number][] = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 56; return [64 + Math.cos(a) * r, 66 + Math.sin(a) * r]; });
  B.fill(g, B.wobble(P, 1.2, 3, true), "#ffd23a"); B.outline(g, B.wobble(P, 1.2, 3, true), { w: 5, seed: 4, color: INK, k: 0.3 });
});

export type ChromebookProps = { pos?: V3; rotY?: number; open?: number; screen?: A26Screen; t?: number; opts?: A26Opts; color?: string; gain?: number; spill?: number; spillColor?: string; res?: number };
export const Chromebook: React.FC<ChromebookProps> = ({ pos = [0, 0, 0], rotY = 0, open = 1.86, screen = "off", t = 0, opts, color = "#6a707c", gain = 1.08, spill = 1, spillColor, res = 2 }) => {
  const { w, d, base, lid, sw, sh } = LAPTOP_M;
  const g = useMemo(() => {
    const top = (gw: number, gd: number, r = 0.002) => { const p = new THREE.ShapeGeometry(roundRectShape(gw, gd, r), 4); p.rotateX(-Math.PI / 2); const uv = p.attributes.uv as THREE.BufferAttribute, ps = p.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / gw + 0.5, -ps.getZ(i) / gd + 0.5); return p; };
    const scr = roundRectPlane(sw, sh, 0.002); scr.rotateX(Math.PI / 2);
    const bez = roundRectPlane(w - 0.012, d - 0.012, 0.008); bez.rotateX(Math.PI / 2);
    const tag = new THREE.PlaneGeometry(0.06, 0.0225); tag.rotateX(-Math.PI / 2);
    const star = new THREE.PlaneGeometry(0.045, 0.045); star.rotateX(-Math.PI / 2);
    return { base: rbox(w, base, d, 0.008, 3), bumper: rbox(w + 0.003, base * 0.42, d + 0.003, 0.004, 2), lidG: rbox(w, lid, d, 0.006, 3), keys: top(0.262, 0.1, 0.003), pad: top(0.095, 0.055, 0.006), scr, bez, tag, star };
  }, [w, d, base, lid, sw, sh]);
  const m = useMemo(() => ({
    shell: plastic(color, 0.5, { metalness: 0.2 }), bumper: plastic("#1d1e22", 0.7), keys: mapMat(keyboardTex(), 0.7), pad: plastic("#5a5e68", 0.4), bez: plastic("#0b0c0e", 0.35),
    tag: mapMat(assetTag(), 0.8, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    star: new THREE.MeshStandardMaterial({ map: starSticker(), transparent: true, alphaTest: 0.4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  }), [color]);
  const tex = useDrawTexture(SCR7.dw, SCR7.dh);
  const scr = useMemo(() => { const s = makeScreenMaterial(); s.polygonOffset = true; s.polygonOffsetFactor = -2; s.polygonOffsetUnits = -2; return s; }, []);
  useEffect(() => () => scr.dispose(), [scr]);
  scr.uniforms.map.value = tex.update(keyA26(screen, t, opts), res, (gg) => drawA26(gg, screen, t, opts));
  scr.uniforms.uGain.value = screen === "off" ? 1 : gain;
  const sp = screen === "off" ? 0 : spill;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={m.shell} position-y={base / 2} castShadow receiveShadow />
      <mesh geometry={g.bumper} material={m.bumper} position-y={base * 0.3} />
      <mesh geometry={g.keys} material={m.keys} position={[0, base + 0.0004, -0.03]} />
      <mesh geometry={g.pad} material={m.pad} position={[0, base + 0.0004, 0.058]} />
      <group position={[0, base, -d / 2]} rotation-x={-open}>
        <mesh geometry={g.lidG} material={m.shell} position={[0, lid / 2, d / 2]} castShadow receiveShadow />
        <mesh geometry={g.bez} material={m.bez} position={[0, -0.0004, d / 2]} />
        <mesh geometry={g.scr} material={scr} position={[0, -0.0008, d / 2 + 0.008]} renderOrder={3} />
        <mesh geometry={g.tag} material={m.tag} position={[0.08, lid + 0.0006, d / 2 + 0.05]} />
        <mesh geometry={g.star} material={m.star} position={[-0.085, lid + 0.0006, d / 2 + 0.035]} rotation-y={0.3} />
        {sp > 0 ? <pointLight color={spillColor ?? "#e6eeff"} intensity={0.05 * sp} distance={1.4} decay={2} position={[0, -0.12, d / 2 + 0.02]} /> : null}
      </group>
    </group>
  );
};
/** world point of the Chromebook screen centre (+ z metres in front of the glass) */
export const chromebookCentre = (pos: V3, rotY: number, open: number, z = 0): V3 => laptopScreenPoint(pos, rotY, open, SCR7.dw / 2, SCR7.dh / 2, z);

// ================================================================ office monitor (24", 16:9)
export const MONITOR = { sw: 0.53, sh: 0.298, bez: 0.012, depth: 0.03, standH: 0.12, screenY: 0.12 + 0.298 / 2 + 0.02 };
export type OfficeMonitorProps = { pos?: V3; rotY?: number; t?: number; opts?: A26Opts; gain?: number; spill?: number };
/** local frame: origin on the desk under the foot, the screen faces +z */
export const OfficeMonitor: React.FC<OfficeMonitorProps> = ({ pos = [0, 0, 0], rotY = 0, t = 0, opts, gain = 1.05, spill = 1 }) => {
  const { sw, sh, bez, depth, standH } = MONITOR;
  const cy = MONITOR.screenY;
  const g = useMemo(() => {
    const scr = roundRectPlane(sw, sh, 0.003);
    return { body: rbox(sw + bez * 2, sh + bez * 2 + 0.012, depth, 0.006, 3), back: rbox(sw * 0.5, sh * 0.5, 0.03, 0.01, 2), neck: rbox(0.05, standH + 0.06, 0.02, 0.006, 2), foot: rbox(0.22, 0.012, 0.17, 0.006, 2), scr };
  }, [sw, sh, bez, depth, standH]);
  const m = useMemo(() => ({ body: plastic("#2a2c31", 0.45), foot: metal("#8d9096", 0.35) }), []);
  const tex = useDrawTexture(SCR7.dw, SCR7.dh);
  const scr = useMemo(() => { const s = makeScreenMaterial(); s.polygonOffset = true; s.polygonOffsetFactor = -2; s.polygonOffsetUnits = -2; return s; }, []);
  useEffect(() => () => scr.dispose(), [scr]);
  scr.uniforms.map.value = tex.update(keyA26("office", t, opts), 2, (gg) => drawA26(gg, "office", t, opts));
  scr.uniforms.uGain.value = gain;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.foot} material={m.foot} position={[0, 0.006, 0.02]} castShadow receiveShadow />
      <mesh geometry={g.neck} material={m.body} position={[0, (standH + 0.06) / 2, -0.03]} castShadow />
      <mesh geometry={g.body} material={m.body} position={[0, cy, 0]} castShadow receiveShadow />
      <mesh geometry={g.back} material={m.body} position={[0, cy, -depth / 2 - 0.012]} castShadow />
      <mesh geometry={g.scr} material={scr} position={[0, cy + 0.004, depth / 2 + 0.0015]} renderOrder={3} layers={NOINK_L} />
      {spill > 0 ? <pointLight color="#eaf0ff" intensity={0.06 * spill} distance={1.6} decay={2} position={[0, cy, 0.25]} /> : null}
    </group>
  );
};
/** world point of a monitor screen design pixel (x, y), + z metres in front of the glass */
export function monitorPoint(pos: V3, rotY: number, x: number, y: number, z = 0): V3 {
  const { sw, sh, depth } = MONITOR;
  const lx = (x / SCR7.dw - 0.5) * sw, ly = MONITOR.screenY + 0.004 + (0.5 - y / SCR7.dh) * sh, lz = depth / 2 + 0.0015 + z;
  return [pos[0] + lx * Math.cos(rotY) + lz * Math.sin(rotY), pos[1] + ly, pos[2] - lx * Math.sin(rotY) + lz * Math.cos(rotY)];
}
