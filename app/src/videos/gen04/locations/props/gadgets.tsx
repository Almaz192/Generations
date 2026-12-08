// Video 04 props: 2026 gadgets, built in code, no logos, no real look-alikes.
//   <AlphaPhone pos rot lock t case/>   Alpha's phone = video 03's SmartPhone "2026" (imported unchanged) in an orange
//                                       case + our own lock screen (time + notifications popping in with t) on top
//   <SmartWatch pos rot t band/>        plain rounded-square watch, drawn face (time, activity arcs, heart rate),
//                                       silicone band: band 0 = lying flat open, 1 = closed loop (worn / held)
//   <SmartGlasses pos rot fold rec f/>  thick black frames, chunky "smart" temples, a tiny camera lens on the right end
//                                       piece and a recording light on the left one (rec 0..1, blinks with f)
//   <SchoolLaptop pos rotY open screen t blockAt/>  plain grey school laptop; screen = invented AI chat writing an essay,
//                                       then the BLOCKED card (art.ts drawLaptop); laptopScreenPoint() for cameras
//   <PhonePouch pos rot color locked phoneIn/>     lockable fabric phone pouch (rigid collar, round lock stud); the
//                                       phone slides in from the top (phoneIn 0..1)
//   <PouchCaddy pos rotY filled/>       wall-hung organiser: 5 x 6 clear numbered pockets with locked pouches
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SmartPhone, PHONE_SPECS } from "../../../gen03/locations/screens/SmartPhone";
import type { V3 } from "./kit";
import { NOINK_L, glow, localToWorld, makeScreenMaterial, mapMat, metal, paintTex, plastic, rbox, ribbonGeo, roundRectPlane, roundRectShape, slabXZ, softDisc, useCloth, useDrawTexture, B, HAND, INK, text } from "./kit";
import { LAPTOP, LOCK, LaptopScreen, WATCH, drawLaptop, drawLock, drawWatch, keyboardTex, laptopKey, lockKey, pocketTag, watchKey } from "./art";

// ================================================================ Alpha's phone
export type AlphaPhoneProps = { pos?: V3; rot?: V3; scale?: number; t?: number; lock?: boolean; time?: string; notes?: number; caseColor?: string; spill?: number };
/** a 2026 phone in an orange case with our lock screen (lock false = dark screen) */
export const AlphaPhone: React.FC<AlphaPhoneProps> = ({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, t = 0, lock = true, time, notes = 3, caseColor = "#ff8a3d", spill = 1 }) => {
  const S = PHONE_SPECS["2026"];
  const tex = useDrawTexture(LOCK.dw, LOCK.dh);
  const mat = useMemo(() => { const m = makeScreenMaterial(); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; }, []);
  useEffect(() => () => mat.dispose(), [mat]);
  const geo = useMemo(() => roundRectPlane(S.sw, S.sh, S.sr), [S]);
  const o = { time, n: notes };
  mat.uniforms.map.value = tex.update(lockKey(t, o), 1.5, (g) => drawLock(g, t, o));
  mat.uniforms.uGain.value = 1.12;
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <SmartPhone model="2026" screen="off" t={0} pos={[0, 0, 0]} frameColor={caseColor} backColor={caseColor} reflect={0.8} spill={0} />
      {lock ? <mesh geometry={geo} material={mat} position-z={S.d / 2 + 0.00028} renderOrder={3} /> : null}
      {lock && spill > 0 ? <pointLight color="#ffd2a8" intensity={0.015 * spill} distance={0.6} decay={2} position={[0, 0, S.d / 2 + 0.05]} /> : null}
    </group>
  );
};
export const PHONE26 = PHONE_SPECS["2026"];

// ================================================================ smartwatch
export const WATCH_M = { w: 0.040, d: 0.047, t: 0.0108 };
const watchCurve = (sign: 1 | -1, loop: number) => {
  // lying flat: from the lug down to the ground and out along it; loop: around a wrist circle under the case, the two
  // straps meeting (overlapping) at the bottom
  const { d, t } = WATCH_M, z0 = sign * d / 2, R = 0.033, yc = 0.002 - Math.sqrt(R * R - (d / 2) ** 2), p0 = Math.asin(d / 2 / R);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const flat = new THREE.Vector3(0, Math.max(0.0015, t * 0.5 * (1 - u * 3)), z0 + sign * u * 0.092);
    const ph = p0 + (Math.PI + (sign > 0 ? 0.12 : -0.02) - p0) * u;
    const curl = new THREE.Vector3(0, yc + Math.cos(ph) * R, sign * Math.sin(ph) * R + (sign > 0 ? 0 : -0.0035 * u));
    pts.push(flat.lerp(curl, loop));
  }
  return pts;
};
export const SmartWatch: React.FC<{ pos?: V3; rot?: V3; scale?: number; t?: number; time?: string; on?: number; band?: number; color?: string; caseColor?: string }> =
  ({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, t = 0, time, on = 1, band = 0, color = "#ff7a2a", caseColor = "#3a3d44" }) => {
    const { w, d, t: T } = WATCH_M;
    const g = useMemo(() => {
      const bq = Math.round(band * 8) / 8;
      return {
        caseG: slabXZ(w, d, T, 0.0105, 0.002), glass: (() => { const p = roundRectPlane(w - 0.003, d - 0.003, 0.009); p.rotateX(-Math.PI / 2); return p; })(),
        screen: (() => { const p = roundRectPlane(0.033, 0.0396, 0.0075); p.rotateX(-Math.PI / 2); return p; })(),
        crown: new THREE.CylinderGeometry(0.0034, 0.0034, 0.0032, 18).rotateZ(Math.PI / 2),
        s1: ribbonGeo(watchCurve(-1, bq), 0.021, 0.0028, undefined, new THREE.Vector3(1, 0, 0)), s2: ribbonGeo(watchCurve(1, bq), 0.021, 0.0028, undefined, new THREE.Vector3(1, 0, 0)),
        buckle: rbox(0.024, 0.004, 0.008, 0.0015, 1), lug: rbox(0.024, 0.006, 0.006, 0.002, 1),
      };
    }, [w, d, T, band]);
    const m = useMemo(() => ({ c: metal(caseColor, 0.35), glass: plastic("#050507", 0.12), band: plastic(color, 0.55), buckle: metal("#c9cdd3", 0.3) }), [caseColor, color]);
    const tex = useDrawTexture(WATCH.dw, WATCH.dh);
    const scr = useMemo(() => { const s = makeScreenMaterial(); s.polygonOffset = true; s.polygonOffsetFactor = -2; s.polygonOffsetUnits = -2; return s; }, []);
    useEffect(() => () => scr.dispose(), [scr]);
    const o = { time, on };
    scr.uniforms.map.value = tex.update(watchKey(t, o), 2, (gg) => drawWatch(gg, t, o));
    scr.uniforms.uGain.value = 1.15;
    const end2 = watchCurve(1, Math.round(band * 8) / 8)[12];
    return (
      <group position={pos} rotation={rot} scale={scale}>
        <mesh geometry={g.caseG} material={m.c} position-y={T / 2} castShadow receiveShadow />
        <mesh geometry={g.glass} material={m.glass} position-y={T + 0.00005} />
        <mesh geometry={g.screen} material={scr} position-y={T + 0.0002} renderOrder={3} />
        <mesh geometry={g.crown} material={m.c} position={[w / 2 + 0.0012, T * 0.55, -0.006]} />
        <mesh geometry={g.lug} material={m.c} position={[0, T * 0.5, -d / 2]} />
        <mesh geometry={g.lug} material={m.c} position={[0, T * 0.5, d / 2]} />
        <mesh geometry={g.s1} material={m.band} castShadow receiveShadow />
        <mesh geometry={g.s2} material={m.band} castShadow receiveShadow />
        <mesh geometry={g.buckle} material={m.buckle} position={[end2.x, end2.y + 0.0012, end2.z]} />
      </group>
    );
  };

// ================================================================ smart glasses
function rimShape(cx: number, a: number, b: number, n: number, ia: number, ib: number) {
  const pts = (A: number, Bb: number) => Array.from({ length: 64 }, (_, i) => { const th = (i / 64) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); return new THREE.Vector2(cx + A * Math.sign(c) * Math.abs(c) ** (2 / n), Bb * Math.sign(s) * Math.abs(s) ** (2 / n) - (s < 0 ? Bb * 0.08 * Math.abs(c) : 0)); });
  const sh = new THREE.Shape(pts(a, b));
  sh.holes.push(new THREE.Path(pts(ia, ib).reverse()));
  return sh;
}
function lensShape(cx: number, a: number, b: number, n: number) {
  return new THREE.Shape(Array.from({ length: 48 }, (_, i) => { const th = (i / 48) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); return new THREE.Vector2(cx + a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)); }));
}
let GLG: ReturnType<typeof makeGlassesGeo> | null = null;
function makeGlassesGeo() {
  const ext = (s: THREE.Shape, dpt: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: dpt, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0007, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -dpt / 2); return g; };
  const rims = [1, -1].map((s) => ext(rimShape(s * 0.0345, 0.0315, 0.0225, 3.2, 0.025, 0.016), 0.0055));
  const lenses = [1, -1].map((s) => new THREE.ShapeGeometry(lensShape(s * 0.0345, 0.0262, 0.0172, 3.2), 6));
  const bridge = rbox(0.016, 0.006, 0.005, 0.002, 2);
  const endPiece = rbox(0.008, 0.016, 0.012, 0.003, 2);
  const temple = rbox(0.0055, 0.011, 0.140, 0.0025, 2);
  const tip = rbox(0.0045, 0.008, 0.035, 0.002, 2);
  const cam = new THREE.CylinderGeometry(0.0026, 0.0028, 0.0016, 20).rotateX(Math.PI / 2);
  const camGlass = new THREE.CircleGeometry(0.0018, 18);
  const led = new THREE.CircleGeometry(0.0011, 14);
  const halo = new THREE.PlaneGeometry(1, 1);
  return { rims, lenses, bridge, endPiece, temple, tip, cam, camGlass, led, halo };
}
const glg = () => (GLG ??= makeGlassesGeo());
/** smart glasses, front facing +z, temples toward -z (open). fold 1 = both temples folded flat behind the front.
 *  rec 0..1 lights the recording LED (it blinks with f). */
export const SmartGlasses: React.FC<{ pos?: V3; rot?: V3; scale?: number; fold?: number; rec?: number; f?: number; frame?: string; tint?: string }> =
  ({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, fold = 0, rec = 0, f = 0, frame = "#17171b", tint = "#3a4048" }) => {
    const G = glg();
    const m = useMemo(() => ({
      frame: new THREE.MeshStandardMaterial({ color: frame, roughness: 0.32, metalness: 0.05 }),
      lens: new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }),
      ring: metal("#b9bdc4", 0.25), glass: plastic("#050608", 0.08),
      led: glow("#ff3b30", 0), halo: new THREE.MeshBasicMaterial({ map: softDisc(), color: "#ff4a3a", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }),
    }), [frame, tint]);
    const blink = rec > 0 ? (Math.floor(f / 12) % 2 === 0 ? 1 : 0.35) : 0;
    m.led.emissiveIntensity = 6 * rec * blink; m.led.color.set(rec > 0 ? "#ff6a5a" : "#3a1a1a");
    m.halo.opacity = 0.85 * rec * blink;
    const fa = Math.max(0, Math.min(1, fold)) * (Math.PI / 2 - 0.06);
    return (
      <group position={pos} rotation={rot} scale={scale}>
        {G.rims.map((g, i) => <mesh key={i} geometry={g} material={m.frame} castShadow receiveShadow />)}
        {G.lenses.map((g, i) => <mesh key={i} geometry={g} material={m.lens} renderOrder={2} />)}
        <mesh geometry={G.bridge} material={m.frame} position={[0, 0.0105, 0]} />
        {[1, -1].map((s) => (
          <group key={s} position={[s * 0.067, 0.008, -0.002]}>
            <mesh geometry={G.endPiece} material={m.frame} position={[0, 0, -0.003]} castShadow />
            {/* temple, hinged at the back of the end piece */}
            <group position={[0, 0, -0.009]} rotation-y={s * fa * (s > 0 ? 1 : 0.93)}>
              <group position-y={s > 0 ? 0 : 0.0006}>
                <mesh geometry={G.temple} material={m.frame} position={[0, 0, -0.07]} castShadow />
                <mesh geometry={G.tip} material={m.frame} position={[0, -0.007, -0.146]} rotation-x={0.45} castShadow />
              </group>
            </group>
          </group>
        ))}
        {/* camera (right end piece) + recording light (left end piece) */}
        <group position={[0.067, 0.011, 0.0042]}>
          <mesh geometry={G.cam} material={m.ring} />
          <mesh geometry={G.camGlass} material={m.glass} position-z={0.00085} />
        </group>
        <mesh geometry={G.led} material={m.led} position={[-0.067, 0.011, 0.0036]} layers={NOINK_L} />
        {rec > 0 ? <mesh geometry={G.halo} material={m.halo} position={[-0.067, 0.011, 0.0046]} scale={0.018} renderOrder={6} layers={NOINK_L} /> : null}
        {rec > 0 ? <pointLight color="#ff4a3a" intensity={0.004 * rec * blink} distance={0.25} decay={2} position={[-0.067, 0.011, 0.01]} /> : null}
      </group>
    );
  };

// ================================================================ school laptop
export const LAPTOP_M = { w: 0.292, d: 0.204, base: 0.019, lid: 0.0085, sw: 0.256, sh: 0.144 };
const assetTag = () => paintTex("g04-asset-tag", 256, 96, (g) => {
  g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 256, 96);
  text(g, "PROPERTY OF", 128, 22, { size: 18, font: HAND, color: INK, align: "center" });
  text(g, "MAPLE CREEK SCHOOLS", 128, 46, { size: 20, font: HAND, color: INK, align: "center" });
  for (let k = 0; k < 40; k++) B.stroke(g, [[24 + k * 5.2, 62], [24 + k * 5.2, 88]], { w: k % 3 ? 1.6 : 3, seed: k, color: INK, taper: [0, 0] });
});
/** world point of a screen design pixel (x, y) of a laptop at pos / rotY / open (z = metres in front of the glass) */
export function laptopScreenPoint(pos: V3, rotY: number, open: number, x: number, y: number, z = 0): V3 {
  const { d, base, sw, sh } = LAPTOP_M;
  // in lid space: hinge at (0, base, -d/2); lid direction (0, sin a, cos a) with a = open; screen normal (0, -cos a, sin a)
  const a = open, ly = (0.5 - y / LAPTOP.dh) * sh, lx = (x / LAPTOP.dw - 0.5) * sw;
  const along = d / 2 + 0.008 + ly, nrm = 0.0045 + z;
  const p: V3 = [lx, base + Math.sin(a) * along - Math.cos(a) * nrm, -d / 2 + Math.cos(a) * along + Math.sin(a) * nrm];
  return localToWorld(pos, [0, rotY, 0], 1, p);
}
export type SchoolLaptopProps = { pos?: V3; rotY?: number; open?: number; screen?: LaptopScreen; t?: number; blockAt?: number; gain?: number; spill?: number; color?: string };
export const SchoolLaptop: React.FC<SchoolLaptopProps> = ({ pos = [0, 0, 0], rotY = 0, open = 1.88, screen = "chat", t = 0, blockAt, gain = 1.12, spill = 1, color = "#4a4e57" }) => {
  const { w, d, base, lid, sw, sh } = LAPTOP_M;
  const g = useMemo(() => {
    const top = (gw: number, gd: number, r = 0.002) => { const p = new THREE.ShapeGeometry(roundRectShape(gw, gd, r), 4); p.rotateX(-Math.PI / 2); const uv = p.attributes.uv as THREE.BufferAttribute, ps = p.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / gw + 0.5, -ps.getZ(i) / gd + 0.5); return p; };
    const scr = roundRectPlane(sw, sh, 0.002); scr.rotateX(Math.PI / 2);
    const bez = roundRectPlane(w - 0.012, d - 0.012, 0.008); bez.rotateX(Math.PI / 2);
    const tag = new THREE.PlaneGeometry(0.06, 0.0225); tag.rotateX(-Math.PI / 2);
    return { base: rbox(w, base, d, 0.008, 3), bumper: rbox(w + 0.003, base * 0.42, d + 0.003, 0.004, 2), lidG: rbox(w, lid, d, 0.006, 3), keys: top(0.262, 0.1, 0.003), pad: top(0.095, 0.055, 0.006), scr, bez, tag };
  }, [w, d, base, lid, sw, sh]);
  const m = useMemo(() => ({ shell: plastic(color, 0.55), bumper: plastic("#1d1e22", 0.7), keys: mapMat(keyboardTex(), 0.7), pad: plastic("#5a5e68", 0.4), bez: plastic("#0b0c0e", 0.35), tag: mapMat(assetTag(), 0.8) }), [color]);
  const tex = useDrawTexture(LAPTOP.dw, LAPTOP.dh);
  const scr = useMemo(() => { const s = makeScreenMaterial(); s.polygonOffset = true; s.polygonOffsetFactor = -2; s.polygonOffsetUnits = -2; return s; }, []);
  useEffect(() => () => scr.dispose(), [scr]);
  const o = { blockAt };
  scr.uniforms.map.value = tex.update(laptopKey(screen, t, o), 2, (gg) => drawLaptop(gg, screen, t, o));
  scr.uniforms.uGain.value = screen === "off" ? 1 : gain;
  const blocked = blockAt !== undefined && t >= blockAt;
  const sp = screen === "off" ? 0 : spill;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={m.shell} position-y={base / 2} castShadow receiveShadow />
      <mesh geometry={g.bumper} material={m.bumper} position-y={base * 0.3} />
      <mesh geometry={g.keys} material={m.keys} position={[0, base + 0.0003, -0.03]} />
      <mesh geometry={g.pad} material={m.pad} position={[0, base + 0.0003, 0.058]} />
      <group position={[0, base, -d / 2]} rotation-x={-open}>
        <mesh geometry={g.lidG} material={m.shell} position={[0, lid / 2, d / 2]} castShadow receiveShadow />
        <mesh geometry={g.bez} material={m.bez} position={[0, -0.0003, d / 2]} />
        <mesh geometry={g.scr} material={scr} position={[0, -0.0006, d / 2 + 0.008]} renderOrder={3} />
        <mesh geometry={g.tag} material={m.tag} position={[0.08, lid + 0.0003, d / 2 + 0.05]} />
        {sp > 0 ? <pointLight color={blocked ? "#ff8a7a" : "#e6eeff"} intensity={0.05 * sp} distance={1.4} decay={2} position={[0, -0.12, d / 2 + 0.02]} /> : null}
      </group>
    </group>
  );
};

// ================================================================ phone pouch + caddy
export const POUCH = { w: 0.098, h: 0.205, d: 0.018 };
/** a lockable fabric phone pouch standing upright (long axis y, face +z, bottom at y = 0): rigid dark collar at the
 *  top with the slot, a round lock stud on the face. phoneIn 0..1 slides Alpha's phone in from above. */
export const PhonePouch: React.FC<{ pos?: V3; rot?: V3; scale?: number; color?: string; stud?: string; locked?: number; phoneIn?: number | null; phoneT?: number }> =
  ({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, color = "#2b3a5c", stud = "#ffc93a", locked = 0, phoneIn = null, phoneT = 0 }) => {
    const { w, h, d } = POUCH;
    const cloth = useCloth("waffle_pique_cotton", color, 0.6, 1.2, { normalScale: 0.8 });
    const g = useMemo(() => ({
      body: rbox(w, h - 0.03, d, 0.007, 3), collar: rbox(w + 0.004, 0.034, d + 0.006, 0.005, 3),
      slot: (() => { const p = roundRectPlane(w - 0.014, d - 0.008, 0.003); p.rotateX(-Math.PI / 2); return p; })(),
      stud: new THREE.CylinderGeometry(0.0115, 0.0122, 0.006, 28).rotateX(Math.PI / 2), studTop: new THREE.CylinderGeometry(0.0088, 0.0112, 0.0016, 28).rotateX(Math.PI / 2),
      seam: rbox(w - 0.006, 0.0025, 0.0015, 0.0008, 1),
    }), [w, h, d]);
    const m = useMemo(() => ({ collar: plastic("#24262c", 0.5), slot: plastic("#050506", 0.9), stud: plastic(stud, 0.35), studTop: plastic(new THREE.Color(stud).lerp(new THREE.Color("#ffffff"), 0.2).getStyle(), 0.3), seam: plastic("#14161a", 0.8) }), [stud]);
    if (!cloth) return null;
    const press = Math.max(0, Math.min(1, locked)) * 0.0028;
    return (
      <group position={pos} rotation={rot} scale={scale}>
        <mesh geometry={g.body} material={cloth} position-y={(h - 0.03) / 2} castShadow receiveShadow />
        <mesh geometry={g.seam} material={m.seam} position={[0, 0.012, d / 2 + 0.0004]} />
        <mesh geometry={g.collar} material={m.collar} position-y={h - 0.017} castShadow receiveShadow />
        <mesh geometry={g.slot} material={m.slot} position-y={h + 0.0001} />
        <group position={[0, h - 0.052, d / 2 + 0.0026 - press]}>
          <mesh geometry={g.stud} material={m.stud} castShadow />
          <mesh geometry={g.studTop} material={m.studTop} position-z={0.0036} />
        </group>
        {phoneIn !== null && phoneIn < 1 ? <AlphaPhone pos={[0, h - PHONE26.h / 2 + (1 - phoneIn) * (PHONE26.h + 0.012) - 0.004, 0]} rot={[0, 0, 0]} t={phoneT} lock={phoneIn < 0.6} notes={2} spill={0} /> : null}
      </group>
    );
  };

/** wall-hung pouch organiser: navy panel, cols x rows clear pockets with number tags; `filled` pockets hold a locked
 *  pouch. Origin = top centre of the panel on the wall, panel faces +z. */
export const PouchCaddy: React.FC<{ pos?: V3; rotY?: number; filled?: number; cols?: number; rows?: number; color?: string; pouch?: string }> =
  ({ pos = [0, 0, 0], rotY = 0, filled = 18, cols = 5, rows = 6, color = "#22305a", pouch = "#2b3a5c" }) => {
    const pw = 0.122, ph = 0.215, pocketH = 0.12, W = cols * pw + 0.04, H = rows * ph + 0.06;
    const cloth = useCloth("waffle_pique_cotton", color, 2, 3, { normalScale: 0.7 });
    const g = useMemo(() => ({
      panel: rbox(W, H, 0.006, 0.003, 2), pocket: rbox(pw - 0.01, pocketH, 0.004, 0.002, 1), vinyl: new THREE.PlaneGeometry(pw - 0.012, pocketH - 0.012),
      pouch: rbox(POUCH.w * 0.95, POUCH.h * 0.82, POUCH.d * 0.8, 0.006, 2), collar: rbox(POUCH.w * 0.97, 0.026, POUCH.d * 0.9, 0.004, 2),
      stud: new THREE.CylinderGeometry(0.0105, 0.011, 0.005, 20).rotateX(Math.PI / 2), tag: new THREE.PlaneGeometry(0.04, 0.025),
      bar: new THREE.CylinderGeometry(0.008, 0.008, W + 0.08, 12).rotateZ(Math.PI / 2), hook: new THREE.TorusGeometry(0.016, 0.003, 6, 16, Math.PI * 1.3),
    }), [W, H, pw, pocketH]);
    const m = useMemo(() => ({
      binding: plastic("#e9e6de", 0.7), vinyl: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.15, transparent: true, opacity: 0.16, depthWrite: false }),
      pouch: plastic(pouch, 0.85), collar: plastic("#24262c", 0.5), stud: plastic("#ffc93a", 0.35), bar: metal("#b9bdc4", 0.3),
    }), [pouch]);
    const tags = useMemo(() => Array.from({ length: cols * rows }, (_, i) => mapMat(pocketTag(i + 1), 0.8)), [cols, rows]);
    if (!cloth) return null;
    return (
      <group position={pos} rotation-y={rotY}>
        <mesh geometry={g.bar} material={m.bar} position={[0, 0.03, 0.02]} />
        {[-1, 1].map((s) => <mesh key={s} geometry={g.hook} material={m.bar} position={[s * (W / 2 - 0.05), 0.012, 0.02]} rotation-y={Math.PI / 2} />)}
        <mesh geometry={g.panel} material={cloth} position={[0, -H / 2, 0.012]} castShadow receiveShadow />
        {Array.from({ length: cols * rows }, (_, i) => {
          const c = i % cols, r = Math.floor(i / cols);
          const x = -W / 2 + 0.02 + pw * (c + 0.5), yb = -0.04 - ph * (r + 1) + 0.012;
          const has = i < filled;
          return (
            <group key={i} position={[x, yb, 0.016]}>
              {has ? (
                <group position={[0, 0.006, 0.006]}>
                  <mesh geometry={g.pouch} material={m.pouch} position-y={(POUCH.h * 0.82) / 2} />
                  <mesh geometry={g.collar} material={m.collar} position-y={POUCH.h * 0.82 + 0.006} />
                  <mesh geometry={g.stud} material={m.stud} position={[0, POUCH.h * 0.82 - 0.03, POUCH.d * 0.4 + 0.002]} />
                </group>
              ) : null}
              <mesh geometry={g.vinyl} material={m.vinyl} position={[0, pocketH / 2, 0.0175]} renderOrder={2} />
              <mesh material={m.binding} position={[0, pocketH - 0.004, 0.0175]}><boxGeometry args={[pw - 0.008, 0.008, 0.003]} /></mesh>
              <mesh material={m.binding} position={[0, 0.004, 0.0175]}><boxGeometry args={[pw - 0.008, 0.008, 0.003]} /></mesh>
              <mesh geometry={g.tag} material={tags[i]} position={[0, 0.03, 0.0192]} />
            </group>
          );
        })}
      </group>
    );
  };
