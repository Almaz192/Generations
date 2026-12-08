// Video 05, 2026 (agent E): gadgets built in code, plain, no logos.
//   <Laptop26 pos rotY open screen t opts color tag gain spill/>  video 04's SchoolLaptop body (same LAPTOP_M sizes, so
//        gen04 laptopScreenPoint() works for cameras) with OUR screens (art.ts drawScreen26: doc / chat / auto / check)
//   <Printer26 pos rotY f start per pages stack/>  a plain home inkjet: blank sheets in the rear tray, pages slide out of
//        the front slot onto the pull-out tray one after another (page k prints over [start + k per, start + (k+0.8) per)),
//        the status light blinks green while printing; printerPage(...) = where the newest page is (cameras / sound)
//   <FoamBall pos r/>  a small striped foam ball (Alpha tosses it on the bed)
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { glow, localToWorld, makeScreenMaterial, mapMat, metal, plastic, rbox, roundRectPlane, roundRectShape, useDrawTexture, NOINK_L, HAND, INK, B, paintTex, text } from "../../../gen04/locations/props/kit";
import { LAPTOP_M, laptopScreenPoint } from "../../../gen04/locations/props/gadgets";
import { keyboardTex } from "../../../gen04/locations/props/art";
import type { V3 } from "../../../../engine/camera";
import { SCR, Screen26, ScreenOpts, drawScreen26, screenKey26, essayPage } from "./art";

export { LAPTOP_M, laptopScreenPoint };

// ================================================================ laptop
const homeTag = () => paintTex("g05e-laptop-sticker", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  const p = B.blob(64, 64, 52, 50, { seed: 3, wob: 0.06 });
  B.fill(g, p, "#ff8a3d"); B.outline(g, p, { w: 5, seed: 4, color: INK, k: 0.3 });
  text(g, "GG", 64, 66, { size: 46, font: HAND, color: "#ffffff", ink: INK, lw: 4, align: "center" });
});
export type Laptop26Props = { pos?: V3; rotY?: number; open?: number; screen?: Screen26; t?: number; opts?: ScreenOpts; color?: string; sticker?: boolean; gain?: number; spill?: number; spillColor?: string };
/** a plain laptop (local: origin on the surface under the base centre, the user sits at +z, the lid hinge at -z) */
export const Laptop26: React.FC<Laptop26Props> = ({ pos = [0, 0, 0], rotY = 0, open = 1.88, screen = "desktop", t = 0, opts, color = "#3a3e46", sticker = false, gain = 1.1, spill = 1, spillColor = "#e6eeff" }) => {
  const { w, d, base, lid, sw, sh } = LAPTOP_M;
  const g = useMemo(() => {
    const top = (gw: number, gd: number, r = 0.002) => { const p = new THREE.ShapeGeometry(roundRectShape(gw, gd, r), 4); p.rotateX(-Math.PI / 2); const uv = p.attributes.uv as THREE.BufferAttribute, ps = p.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / gw + 0.5, -ps.getZ(i) / gd + 0.5); return p; };
    const scr = roundRectPlane(sw, sh, 0.002); scr.rotateX(Math.PI / 2);
    const bez = roundRectPlane(w - 0.012, d - 0.012, 0.008); bez.rotateX(Math.PI / 2);
    const tag = new THREE.PlaneGeometry(0.05, 0.05); tag.rotateX(-Math.PI / 2);
    return { base: rbox(w, base, d, 0.008, 3), lidG: rbox(w, lid, d, 0.006, 3), keys: top(0.262, 0.1, 0.003), pad: top(0.095, 0.055, 0.006), scr, bez, tag };
  }, [w, d, base, lid, sw, sh]);
  const m = useMemo(() => ({ shell: plastic(color, 0.4, { metalness: 0.35 }), keys: mapMat(keyboardTex(), 0.7), pad: plastic("#5a5e68", 0.4), bez: plastic("#0b0c0e", 0.35), tag: new THREE.MeshStandardMaterial({ map: homeTag(), transparent: true, alphaTest: 0.3, roughness: 0.6 }) }), [color]);
  const tex = useDrawTexture(SCR.dw, SCR.dh);
  const scr = useMemo(() => { const s = makeScreenMaterial(); s.polygonOffset = true; s.polygonOffsetFactor = -2; s.polygonOffsetUnits = -2; return s; }, []);
  useEffect(() => () => scr.dispose(), [scr]);
  scr.uniforms.map.value = tex.update(screenKey26(screen, t, opts), 2, (gg) => drawScreen26(gg, screen, t, opts));
  scr.uniforms.uGain.value = screen === "off" ? 1 : gain;
  const sp = screen === "off" ? 0 : spill;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={m.shell} position-y={base / 2} castShadow receiveShadow />
      <mesh geometry={g.keys} material={m.keys} position={[0, base + 0.0003, -0.03]} />
      <mesh geometry={g.pad} material={m.pad} position={[0, base + 0.0003, 0.058]} />
      <group position={[0, base, -d / 2]} rotation-x={-open}>
        <mesh geometry={g.lidG} material={m.shell} position={[0, lid / 2, d / 2]} castShadow receiveShadow />
        <mesh geometry={g.bez} material={m.bez} position={[0, -0.0003, d / 2]} />
        <mesh geometry={g.scr} material={scr} position={[0, -0.0006, d / 2 + 0.008]} renderOrder={3} />
        {sticker ? <mesh geometry={g.tag} material={m.tag} position={[0.07, lid + 0.0004, d / 2 + 0.03]} /> : null}
        {sp > 0 ? <pointLight color={spillColor} intensity={0.05 * sp} distance={1.4} decay={2} position={[0, -0.12, d / 2 + 0.02]} /> : null}
      </group>
    </group>
  );
};
/** world point of the laptop screen centre (+ z metres in front of the glass) */
export const laptopCentre = (pos: V3, rotY: number, open: number, z = 0): V3 => laptopScreenPoint(pos, rotY, open, SCR.dw / 2, SCR.dh / 2, z);

// ================================================================ printer
export const PRINTER = { w: 0.43, d: 0.31, h: 0.15, slotY: 0.085, page: [0.216, 0.279] as [number, number] };
type PrintJob = { start: number; per: number; pages: number };
/** page k's state at frame f: u 0..1 out of the slot (1 = lying on the tray), or -1 before it starts */
export const pageState = (f: number, j: PrintJob, k: number) => {
  const s = j.start + k * j.per, dur = j.per * 0.8;
  if (k >= j.pages || f < s) return -1;
  return Math.min(1, (f - s) / dur);
};
/** frames at which each page starts feeding (sound: pick-up clunk + print head whirr) */
export const printStarts = (j: PrintJob) => Array.from({ length: j.pages }, (_, k) => j.start + k * j.per);
/** world point of the newest page coming out (for focus / cameras) */
export function printerPage(pos: V3, rotY: number, f: number, j: PrintJob): V3 {
  let k = 0;
  for (let i = 0; i < j.pages; i++) if (pageState(f, j, i) >= 0) k = i;
  const u = Math.max(0, pageState(f, j, k));
  return localToWorld(pos, [0, rotY, 0], 1, [0, PRINTER.slotY - 0.02, PRINTER.d / 2 + u * PRINTER.page[1] * 0.5]);
}

export type Printer26Props = { pos?: V3; rotY?: number; f?: number; job?: PrintJob | null; stack?: number; color?: string };
/** plain home inkjet (local: origin on the surface under the body centre, the front with the paper slot faces +z) */
export const Printer26: React.FC<Printer26Props> = ({ pos = [0, 0, 0], rotY = 0, f = 0, job = null, stack = 0, color = "#ecedf0" }) => {
  const { w, d, h, slotY, page } = PRINTER;
  const g = useMemo(() => ({
    body: rbox(w, h, d, 0.018, 3), lidTop: rbox(w - 0.02, 0.012, d - 0.05, 0.005, 2), slot: rbox(w * 0.6, 0.008, 0.006, 0.002, 1),
    panel: rbox(0.09, 0.006, 0.05, 0.004, 1), tray: rbox(page[0] + 0.03, 0.006, 0.2, 0.003, 1), trayLip: rbox(page[0] + 0.03, 0.02, 0.006, 0.002, 1),
    support: rbox(page[0] + 0.02, 0.2, 0.008, 0.004, 1), sheet: (() => { const p = new THREE.PlaneGeometry(page[0], page[1]); p.rotateX(-Math.PI / 2); return p; })(),
    blank: rbox(page[0], 0.012, page[1] * 0.75, 0.001, 1), led: new THREE.CircleGeometry(0.0045, 14), btn: new THREE.CylinderGeometry(0.008, 0.008, 0.004, 16),
  }), [w, d, h, page]);
  const m = useMemo(() => ({
    body: plastic(color, 0.38), top: plastic("#2c2f36", 0.3), slot: plastic("#0b0c0e", 0.9), panel: plastic("#1e2026", 0.25), tray: plastic("#d6d8de", 0.4),
    paper: new THREE.MeshStandardMaterial({ color: "#fbfaf6", roughness: 0.9 }), btn: metal("#c9ccd2", 0.3),
    ledOn: glow("#3aff7a", 5), ledOff: plastic("#1f3a28", 0.4),
    pages: [0, 1, 2, 3, 4].map((k) => new THREE.MeshStandardMaterial({ map: essayPage(k), roughness: 0.9, side: THREE.DoubleSide })),
  }), [color]);
  const printing = job ? job.pages > 0 && f >= job.start && f < job.start + job.pages * job.per : false;
  const jx = printing ? 0.0006 * Math.sin(f * 3.1) : 0;
  const blink = printing ? (Math.floor(f / 6) % 2 === 0) : true;
  // pages: the ones already out (stack + finished job pages) lie on the tray; the current one slides out of the slot
  const out: { k: number; u: number }[] = [];
  for (let i = 0; i < stack; i++) out.push({ k: i, u: 1 });
  if (job) for (let i = 0; i < job.pages; i++) { const u = pageState(f, job, i); if (u >= 0) out.push({ k: stack + i, u }); }
  const frontZ = d / 2;
  return (
    <group position={pos} rotation-y={rotY}>
      <group position-x={jx}>
        <mesh geometry={g.body} material={m.body} position-y={h / 2} castShadow receiveShadow />
        <mesh geometry={g.lidTop} material={m.top} position={[0, h + 0.002, -0.01]} castShadow receiveShadow />
        <mesh geometry={g.slot} material={m.slot} position={[0, slotY, frontZ + 0.0005]} />
        <mesh geometry={g.panel} material={m.panel} position={[w / 2 - 0.07, h + 0.004, frontZ - 0.04]} />
        <mesh geometry={g.led} material={blink ? m.ledOn : m.ledOff} position={[w / 2 - 0.05, h + 0.0072, frontZ - 0.035]} rotation-x={-Math.PI / 2} layers={NOINK_L} />
        <mesh geometry={g.btn} material={m.btn} position={[w / 2 - 0.085, h + 0.008, frontZ - 0.035]} />
        {/* rear input tray: a leaning support with a stack of blank sheets */}
        <group position={[0, h - 0.01, -d / 2 + 0.02]} rotation-x={-0.38}>
          <mesh geometry={g.support} material={m.tray} position={[0, 0.1, -0.006]} castShadow />
          <mesh geometry={g.blank} material={m.paper} position={[0, 0.105, 0.004]} rotation-x={Math.PI / 2} castShadow />
        </group>
      </group>
      {/* pull-out output tray (front, just under the slot) */}
      <mesh geometry={g.tray} material={m.tray} position={[0, 0.035, frontZ + 0.1]} rotation-x={-0.05} castShadow receiveShadow />
      <mesh geometry={g.trayLip} material={m.tray} position={[0, 0.045, frontZ + 0.2]} castShadow />
      {out.map(({ k, u }, i) => {
        // a printing page: its leading edge at frontZ + u * len, the rest still inside the body; then it settles flat
        const len = page[1], lead = frontZ + u * len * 0.92;
        const y = u < 1 ? slotY - 0.004 - u * 0.03 : 0.043 + i * 0.0009;
        return <mesh key={k} geometry={g.sheet} material={m.pages[k % m.pages.length]} position={[0, y, lead - len / 2]} rotation-x={u < 1 ? -0.1 * u : -0.05} castShadow receiveShadow />;
      })}
    </group>
  );
};

// ================================================================ the foam ball
export const FoamBall: React.FC<{ pos: V3; r?: number; spin?: number }> = ({ pos, r = 0.05, spin = 0 }) => {
  const g = useMemo(() => new THREE.SphereGeometry(r, 24, 16), [r]);
  const tex = useMemo(() => paintTex("g05e-ball", 256, 128, (gg) => {
    gg.fillStyle = "#ff8a3d"; gg.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 4; k++) B.stroke(gg, [[k * 64 + 10, 0], [k * 64 + 40, 128]], { w: 16, seed: k + 1, color: k % 2 ? "#3ad6c2" : "#ffd23a", taper: [0, 0] });
  }), []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), [tex]);
  return <mesh geometry={g} material={m} position={pos} rotation={[spin, spin * 0.6, 0]} castShadow />;
};
