// Video 03, 2002: a generic candybar "brick" phone modelled in code (no brand, no real model look-alike): chunky dark
// grey bevelled body, darker faceplate with a recessed LCD window (black surround + mono LCD, yellow-green backlight),
// stubby rubber antenna, earpiece slits, rubber keypad (soft keys, rocker, green call / red end key, 12 number keys
// with printed labels that glow green with the backlight), mic hole.
//   <BrickPhone pos yaw state vibrate … />   lying face-up on the carpet at pos (the surface point under its centre)
//      state    "idle" | "ringing" | "missed1" | "missed2" | "missed3", or keys [[absFrame, state], ...]
//      vibrate  buzz windows [[from, to], ...] (absolute frames): it buzzes and creeps a few mm (see vibrate())
//      lit      backlight (default: on for every state but idle); keys like state; light = the soft green spill
//               around the window (additive, NOINK) while lit
//      rot      full Euler (XYZ) instead of lying flat; pos is then the phone's centre
//   vibrate(f, from, to, o) -> { x, y, rz, buzz }: deterministic buzz + creep offset in the phone's own plane
//   brickPoint(props, local) -> world point of a phone-local point (e.g. BRICK.lcd centre) for cameras / focus
// Sizes in metres; local frame: +z out of the screen, +y toward the antenna.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useStage } from "../../../../engine/context";
import { B, DISPLAY, HAND, NOINK_L, V3, hash, keyed, keyedSince, localToWorld, makeScreenMaterial, multiplyMat, roundRectShape, softDisc, softRectShadow, useDrawTexture, useScreenRes } from "./common";
import { BrickState, LCD_DH, LCD_DW, drawLcd, lcdKey } from "./lcd";
import { paintTex } from "../../../gen01/paint";

export const BRICK = {
  w: 0.049, h: 0.116, d: 0.021, r: 0.0115, bv: 0.0026,
  lcd: { x: 0, y: 0.0235, w: 0.0320, h: 0.0240 },          // the backlit LCD (texture LCD_DW x LCD_DH, 4:3)
  win: { w: 0.0366, h: 0.0298, r: 0.0036 },                // faceplate window (black surround shows between); must fit
                                                            // inside the faceplate (w - 2 bv - 1.4 mm = 42.4 mm)
  ant: { x: 0.0128, r: 0.0042, len: 0.011 },
};
const FACE_T = 0.0009, FACE_B = 0.0004;                     // faceplate extrude depth / bevel
const Z_FRONT = BRICK.d / 2, Z_FACE = Z_FRONT - 0.0003 + FACE_B * 2 + FACE_T;   // body front / faceplate top

// ---------------------------------------------------------------- vibration
export type Buzz = { on?: number; off?: number; amp?: number; creep?: number; turn?: number; dir?: number; seed?: number };
export type BuzzOffset = { x: number; y: number; rz: number; buzz: number };
/** a buzzing phone at frame f for one buzz window [from, to): pulses of `on` frames with `off` pauses; while it buzzes it
 *  jitters (+-amp m) and creeps `creep` m per pulse along `dir` (radians in its own plane) turning `turn` rad per pulse.
 *  Pure function of f (render-safe); the creep stays after the window ends. */
export function vibrate(f: number, from: number, to: number, o: Buzz = {}): BuzzOffset {
  const { on = 18, off = 9, amp = 0.00055, creep = 0.0024, turn = 0.035, dir = 2.2, seed = 1 } = o;
  if (f < from) return { x: 0, y: 0, rz: 0, buzz: 0 };
  const T = Math.min(f, to) - from, per = on + off, n = Math.floor(T / per), ph = T - n * per;
  const pOn = (n * on + Math.min(ph, on)) / on;                        // pulses done (fractional)
  const buzzing = f < to && ph < on;
  const wob = Math.sin(pOn * 2.1 + seed) * 0.35;                       // the walk wanders a little
  let x = Math.cos(dir + wob) * creep * pOn, y = Math.sin(dir + wob) * creep * pOn, rz = turn * pOn;
  if (buzzing) {
    const fi = Math.floor(f);
    x += (hash(fi, seed) - 0.5) * 2 * amp; y += (hash(fi, seed + 1) - 0.5) * 2 * amp * 0.7; rz += (hash(fi, seed + 2) - 0.5) * 0.032;
  }
  return { x, y, rz, buzz: buzzing ? 1 : 0 };
}
/** sum of several buzz windows */
export function vibrateAll(f: number, wins: [number, number][] = [], o: Buzz = {}): BuzzOffset {
  const s = { x: 0, y: 0, rz: 0, buzz: 0 };
  wins.forEach(([a, b], i) => { const v = vibrate(f, a, b, { seed: (o.seed ?? 1) + i * 3, ...o }); s.x += v.x; s.y += v.y; s.rz += v.rz; s.buzz = Math.max(s.buzz, v.buzz); });
  return s;
}

// ---------------------------------------------------------------- geometry (shared, built once)
let GEO: ReturnType<typeof makeGeo> | null = null;
const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
function rrShape(w: number, h: number, r: number, x = 0, y = 0) { const s = roundRectShape(w, h, r); if (x || y) { const p = new THREE.Path(); s.getPoints(8).forEach((v, i) => (i ? p.lineTo(v.x + x, v.y + y) : p.moveTo(v.x + x, v.y + y))); return p; } return s; }
function makeGeo() {
  const { w, h, d, r, bv, lcd, win, ant } = BRICK;
  const body = new THREE.ExtrudeGeometry(roundRectShape(w - bv * 2, h - bv * 2, r - bv), { depth: d - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 5, curveSegments: 12 });
  body.translate(0, 0, -(d - bv * 2) / 2);
  // faceplate with the window hole
  const fs = roundRectShape(w - bv * 2 - 0.0014, h - bv * 2 - 0.0014, r - bv - 0.0007);
  fs.holes.push(rrShape(win.w, win.h, win.r, lcd.x, lcd.y) as THREE.Path);
  const face = new THREE.ExtrudeGeometry(fs, { depth: FACE_T, bevelEnabled: true, bevelThickness: FACE_B, bevelSize: FACE_B, bevelSegments: 2, curveSegments: 10 });
  face.translate(0, 0, Z_FRONT - 0.0003 + FACE_B);
  // black surround under the LCD (window size), the LCD plane lies on top of it
  const surround = new THREE.ShapeGeometry(roundRectShape(win.w + 0.0016, win.h + 0.0016, win.r + 0.0006), 8); surround.translate(lcd.x, lcd.y, Z_FRONT + 0.0001);
  const screen = plane(lcd.w, lcd.h); screen.translate(lcd.x, lcd.y, Z_FRONT + 0.00035);
  const glass = new THREE.ShapeGeometry(roundRectShape(win.w, win.h, win.r), 8); glass.translate(lcd.x, lcd.y, Z_FACE - 0.00025);
  // keys
  const numKey = new RoundedBoxGeometry(0.0118, 0.0068, 0.0026, 2, 0.0012);
  const softKey = new RoundedBoxGeometry(0.0104, 0.0044, 0.0024, 2, 0.0011);
  const callKey = new RoundedBoxGeometry(0.0106, 0.0048, 0.0025, 2, 0.0011);
  const rocker = new RoundedBoxGeometry(0.0122, 0.0088, 0.0028, 3, 0.0022);
  const antenna = new THREE.CapsuleGeometry(ant.r, ant.len, 6, 18);
  const slit = new THREE.ShapeGeometry(roundRectShape(0.0068, 0.0011, 0.00054), 4);
  const mic = new THREE.CircleGeometry(0.0007, 12);
  const halo = plane(win.w * 1.9, win.h * 2.1);
  return { body, face, surround, screen, glass, numKey, softKey, callKey, rocker, antenna, slit, mic, halo };
}
const geo = () => (GEO ??= makeGeo());

/** key layout (phone-local centres): [x, y, kind, atlas cell] */
type KeyKind = "num" | "soft" | "call" | "end" | "rocker";
const KEYS: [number, number, KeyKind, number][] = (() => {
  const out: [number, number, KeyKind, number][] = [];
  const rows = [-0.0188, -0.0277, -0.0366, -0.0455], cols = [-0.0137, 0, 0.0137];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) out.push([cols[c], rows[r], "num", r * 3 + c]);
  out.push([-0.0136, -0.0022, "soft", 12], [0.0136, -0.0022, "soft", 12], [0, -0.0048, "rocker", 13], [-0.0136, -0.0094, "call", 14], [0.0136, -0.0094, "end", 15]);
  return out;
})();
const KEY_H: Record<KeyKind, number> = { num: 0.0026, soft: 0.0024, call: 0.0025, end: 0.0025, rocker: 0.0028 };
// label planes stay inside each key's flat top (2:1 like the atlas cells)
const KEY_LABEL: Record<KeyKind, [number, number]> = { num: [0.0088, 0.0044], soft: [0.0044, 0.0022], call: [0.0052, 0.0026], end: [0.0052, 0.0026], rocker: [0.0078, 0.0039] };

// labels atlas: 4 cols x 4 rows of 128 x 64 cells (2:1), white print on transparent
const NUM_LABELS: [string, string][] = [["1", ""], ["2", "abc"], ["3", "def"], ["4", "ghi"], ["5", "jkl"], ["6", "mno"], ["7", "pqrs"], ["8", "tuv"], ["9", "wxyz"], ["*", "+"], ["0", ""], ["#", ""]];
const labelAtlas = () => paintTex("g3-brick-keys", 1024, 512, (g) => {
  g.scale(2, 2);
  const cell = (i: number) => [(i % 4) * 128, Math.floor(i / 4) * 64] as const;
  g.fillStyle = "#ffffff"; g.textBaseline = "middle";
  NUM_LABELS.forEach(([d, l], i) => {
    const [x, y] = cell(i);
    g.font = `46px "${DISPLAY}"`; g.textAlign = l ? "right" : "center";
    g.fillText(d, l ? x + 56 : x + 64, y + 36);
    if (l) { g.font = `30px "${HAND}"`; g.textAlign = "left"; g.fillText(l, x + 62, y + 36); }
  });
  { // soft key: a short printed dash
    const [x, y] = cell(12);
    B.stroke(g, [[x + 40, y + 32], [x + 88, y + 32]], { w: 7, seed: 3, color: "#ffffff", taper: [0.1, 0.1] });
  }
  { // rocker: up / down chevrons
    const [x, y] = cell(13);
    B.stroke(g, [[x + 50, y + 18], [x + 64, y + 8], [x + 78, y + 18]], { w: 5, seed: 4, color: "#ffffff", taper: [0.1, 0.1] });
    B.stroke(g, [[x + 50, y + 46], [x + 64, y + 56], [x + 78, y + 46]], { w: 5, seed: 5, color: "#ffffff", taper: [0.1, 0.1] });
  }
  const handset = (x: number, y: number, down: boolean, seed: number) => {
    g.save(); g.translate(x + 64, y + 32); if (down) g.rotate(Math.PI * 0.75); else g.rotate(-Math.PI * 0.25);
    B.stroke(g, B.arcPts(0, 6, 26, 18, Math.PI * 1.08, Math.PI * 1.92, 14), { w: 9, seed, color: "#ffffff", taper: [0.05, 0.05] });
    B.dab(g, -24, 4, 7, 9, "#ffffff", seed + 1, 0.3); B.dab(g, 24, 4, 7, 9, "#ffffff", seed + 2, -0.3);
    g.restore();
  };
  { const [x, y] = cell(14); handset(x, y, false, 6); }
  { const [x, y] = cell(15); handset(x, y, true, 9); }
});
/** a label plane with UVs on one atlas cell */
function labelGeo(cell: number, w: number, h: number) {
  const g = plane(w, h), uv = g.attributes.uv as THREE.BufferAttribute;
  const cx = (cell % 4) / 4, cy = Math.floor(cell / 4) / 4;   // canvas y down -> uv v up
  for (let i = 0; i < uv.count; i++) uv.setXY(i, cx + uv.getX(i) / 4, 1 - cy - (1 - uv.getY(i)) / 4);
  return g;
}

// ---------------------------------------------------------------- <BrickPhone>
export type BrickPhoneProps = {
  pos: V3;                                  // lying: the surface point under the centre; with rot: the phone's centre
  yaw?: number;                             // lying: turn about world up (0 = antenna toward -z)
  tilt?: number;                            // lying: small lean about its long axis (radians), e.g. on thick pile
  rot?: V3;                                 // full Euler XYZ instead of lying flat
  scale?: number;
  state?: BrickState | [number, BrickState][];
  lit?: boolean | [number, boolean][];
  vibrate?: [number, number][];
  buzz?: Buzz;
  caller?: string;                          // ringing: "Mom"
  clock?: string;                           // "7:42"
  gain?: number;                            // LCD backlight brightness (1.25 = a faint bloom on the lit panel)
  keyGlow?: number;                         // keypad backlight emissive strength when lit (default 1.4)
  bodyColor?: string; faceColor?: string; keyColor?: string;
  shadow?: number;                          // contact shadow strength when lying (default 0.85)
  light?: number;                           // the green spill light strength when lit (default 1)
};

/** world point of a phone-local point for these props (no vibration) */
export function brickPoint(p: Pick<BrickPhoneProps, "pos" | "yaw" | "tilt" | "rot" | "scale">, local: V3): V3 {
  const s = p.scale ?? 1;
  if (p.rot) return localToWorld(p.pos, p.rot, s, local);
  const lift: V3 = [p.pos[0], p.pos[1] + (BRICK.d / 2) * s, p.pos[2]];
  return localToWorld(lift, [-Math.PI / 2, p.tilt ?? 0, p.yaw ?? 0], s, local);
}
/** the LCD centre / the antenna tip in the world (for cameras and focus) */
export const brickLcd = (p: Pick<BrickPhoneProps, "pos" | "yaw" | "tilt" | "rot" | "scale">) => brickPoint(p, [BRICK.lcd.x, BRICK.lcd.y, Z_FRONT]);

export const BrickPhone: React.FC<BrickPhoneProps> = (p) => {
  const st = useStage(), f = st.f, G = geo();
  const s = p.scale ?? 1, lying = !p.rot;
  const state: BrickState = keyed(p.state ?? "idle", f);
  const t = f - Math.max(keyedSince(p.state ?? "idle", f), -1e6);
  const lit = p.lit === undefined ? state !== "idle" : keyed(p.lit, f);
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: p.bodyColor ?? "#5d626a", roughness: 0.48, metalness: 0.2 }),
    face: new THREE.MeshStandardMaterial({ color: p.faceColor ?? "#3b3f46", roughness: 0.42, metalness: 0.15 }),
    surround: new THREE.MeshStandardMaterial({ color: "#0b0c0e", roughness: 0.22, metalness: 0 }),
    key: new THREE.MeshStandardMaterial({ color: p.keyColor ?? "#5a5f66", roughness: 0.78, metalness: 0 }),
    soft: new THREE.MeshStandardMaterial({ color: "#3d4046", roughness: 0.7, metalness: 0.05 }),
    call: new THREE.MeshStandardMaterial({ color: "#3e8a48", roughness: 0.72, metalness: 0 }),
    end: new THREE.MeshStandardMaterial({ color: "#b0413a", roughness: 0.72, metalness: 0 }),
    antenna: new THREE.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.82, metalness: 0 }),
    slit: new THREE.MeshStandardMaterial({ color: "#09090a", roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    label: new THREE.MeshStandardMaterial({ map: labelAtlas(), transparent: true, alphaTest: 0.25, color: "#e2e6d8", roughness: 0.8, emissive: new THREE.Color("#8cff52"), emissiveMap: labelAtlas(), emissiveIntensity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    screen: Object.assign(makeScreenMaterial(), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.12, metalness: 0, specularIntensity: 0.6, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    shadow: multiplyMat(softRectShadow(BRICK.w / BRICK.h, 0.22), 0.85),
    halo: new THREE.MeshBasicMaterial({ map: softDisc(), color: new THREE.Color("#9cff5a"), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }),
  }), [p.bodyColor, p.faceColor, p.keyColor]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const labelGeos = useMemo(() => KEYS.map(([, , kind, cell]) => labelGeo(cell, KEY_LABEL[kind][0], KEY_LABEL[kind][1])), []);
  const shadowGeo = useMemo(() => { const g = new THREE.PlaneGeometry(BRICK.w * 1.5, BRICK.h * 1.22); g.rotateX(-Math.PI / 2); return g; }, []);
  useEffect(() => () => { labelGeos.forEach((g) => g.dispose()); shadowGeo.dispose(); }, [labelGeos, shadowGeo]);

  // vibration (phone-local plane): applied to the inner group, the shadow follows
  const v = vibrateAll(f, p.vibrate, p.buzz);
  // LCD texture for this frame
  const lcdW = brickLcd(p);
  const k = Math.max(1, useScreenRes(new THREE.Vector3(...lcdW), BRICK.lcd.h * s, LCD_DH, 2));
  const tex = useDrawTexture(LCD_DW, LCD_DH);
  const lo = { caller: p.caller, clock: p.clock, lit };
  mats.screen.uniforms.map.value = tex.update(lcdKey(state, t, lo), k, (g) => drawLcd(g, state, t, lo));
  mats.screen.uniforms.uGain.value = lit ? p.gain ?? 1.25 : 0.62;
  mats.label.emissiveIntensity = lit ? p.keyGlow ?? 1.4 : 0;

  const root = useMemo(() => new THREE.Group(), []);
  if (lying) {
    root.position.set(p.pos[0], p.pos[1] + (BRICK.d / 2) * s, p.pos[2]);
    root.rotation.set(-Math.PI / 2, p.tilt ?? 0, p.yaw ?? 0);
  } else {
    root.position.set(...p.pos); root.rotation.set(p.rot![0], p.rot![1], p.rot![2]);
  }
  root.scale.setScalar(s);
  const lightI = (p.light ?? 1) * (lit ? 1 : 0);
  mats.halo.opacity = 0.16 * lightI;
  return (
    <>
      <primitive object={root} dispose={null}>
        <group position={[v.x, v.y, 0]} rotation-z={v.rz}>
          <mesh geometry={G.body} material={mats.body} castShadow receiveShadow />
          <mesh geometry={G.face} material={mats.face} castShadow receiveShadow />
          <mesh geometry={G.surround} material={mats.surround} />
          <mesh geometry={G.screen} material={mats.screen} />
          <mesh geometry={G.glass} material={mats.glass} renderOrder={4} layers={NOINK_L} />
          {[-0.0078, 0, 0.0078].map((x, i) => <mesh key={i} geometry={G.slit} material={mats.slit} position={[x * 0.9, 0.0478 + (i === 1 ? 0.0004 : 0), Z_FACE + 0.00012]} layers={NOINK_L} />)}
          <mesh geometry={G.mic} material={mats.slit} position={[0, -0.0528, Z_FACE + 0.00012]} layers={NOINK_L} />
          <mesh geometry={G.antenna} material={mats.antenna} position={[BRICK.ant.x, BRICK.h / 2 - 0.0005, -0.0028]} castShadow />
          {KEYS.map(([x, y, kind], i) => {
            const kh = KEY_H[kind], z = Z_FACE + kh / 2 - 0.0008;
            const geom = kind === "num" ? G.numKey : kind === "rocker" ? G.rocker : kind === "soft" ? G.softKey : G.callKey;
            const m = kind === "num" ? mats.key : kind === "call" ? mats.call : kind === "end" ? mats.end : mats.soft;
            return (
              <group key={i} position={[x, y, z]}>
                <mesh geometry={geom} material={m} castShadow receiveShadow />
                <mesh geometry={labelGeos[i]} material={mats.label} position-z={kh / 2 + 0.00006} renderOrder={3} layers={NOINK_L} />
              </group>
            );
          })}
          {lightI > 0 ? <mesh geometry={G.halo} material={mats.halo} position={[BRICK.lcd.x, BRICK.lcd.y, Z_FACE + 0.0004]} renderOrder={5} layers={NOINK_L} /> : null}
        </group>
      </primitive>
      {lying && (p.shadow ?? 0.85) > 0 ? (
        <mesh geometry={shadowGeo} material={mats.shadow} layers={NOINK_L} renderOrder={1}
          position={brickPoint(p, [v.x * 0.9, v.y * 0.9, -BRICK.d / 2 + 0.0006])}
          rotation-y={(p.yaw ?? 0) + v.rz} scale={s} />
      ) : null}
    </>
  );
};
