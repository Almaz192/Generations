// Video 03, 2017 / 2026: generic smartphones modelled in code (no logo, no real model look-alike) with our invented
// screens (apps.ts) as an emissive canvas texture, plus an optional holding hand (palm + sleeve behind, fingertips over
// the left edge) and an animated thumb (storyPost: taps "Your story").
//   <SmartPhone model="2017" | "2026" screen t pos rot … />
//     2017: metal slab, rounded corners, black front with ~16 mm top / bottom bezels (earpiece slit, front camera, sensor),
//           single rear lens + flash; 16:9 screen (design 360 x 640)
//     2026: thinner, rounder, flat titanium frame, edge-to-edge screen (punch-hole drawn in the UI), rear camera pill with
//           two lenses; 19.5:9 screen (design 390 x 844)
//     screen  "map17" | "story17" | "storyPost" | "tracker26" | "off"; t = local frame of the screen animation
//     hand    HANDS.x / HANDS.m / HANDS.z (or any HandLook) to hold it; thumb = animated thumb (storyPost)
//   phoneScreenPoint(model, pose, x, y) -> world point of a design pixel of the screen (cameras, focus, labels)
// Sizes in metres; local frame: +z out of the screen, +y up.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { NOINK_L, V3, cardMat, localToWorld, makeScreenMaterial, roundRectPlane, roundRectShape, useDrawTexture, useScreenRes, worldCard } from "./common";
import { AppOpts, AppScreen, appKey, drawApp, postThumbAt } from "./apps";
import { HOLD, HandLook, THUMB, holdBackTex, holdFrontTex, thumbTex } from "./hands";

export type PhoneModel = "2017" | "2026";
type Spec = { w: number; h: number; d: number; r: number; bv: number; sw: number; sh: number; sr: number; dw: number; dh: number; frame: string; back: string; metal: number; rough: number };
export const PHONE_SPECS: Record<PhoneModel, Spec> = {
  "2017": { w: 0.0712, h: 0.1440, d: 0.0079, r: 0.0090, bv: 0.0014, sw: 0.0626, sh: 0.1113, sr: 0.0007, dw: 360, dh: 640, frame: "#34353b", back: "#2f3036", metal: 0.65, rough: 0.38 },
  "2026": { w: 0.0716, h: 0.1500, d: 0.0071, r: 0.0124, bv: 0.0010, sw: 0.0684, sh: 0.1480, sr: 0.0102, dw: 390, dh: 844, frame: "#8d8f95", back: "#b9bcc3", metal: 0.85, rough: 0.32 },
};
export type PhonePose = { pos: V3; rot?: V3; scale?: number };
/** world point of the screen design pixel (x, y) (y down) of a phone at pose; z = metres in front of the glass */
export function phoneScreenPoint(model: PhoneModel, p: PhonePose, x: number, y: number, z = 0): V3 {
  const S = PHONE_SPECS[model];
  return localToWorld(p.pos, p.rot ?? [0, 0, 0], p.scale ?? 1, [(x / S.dw - 0.5) * S.sw, (0.5 - y / S.dh) * S.sh, S.d / 2 + 0.0003 + z]);
}
/** world normal of the screen (out of the glass) */
export function phoneNormal(p: PhonePose): V3 {
  const o = new THREE.Object3D(); o.rotation.set(...(p.rot ?? [0, 0, 0])); o.updateMatrixWorld(true);
  const v = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
  return [v.x, v.y, v.z];
}

// ---------------------------------------------------------------- geometry per model (built once)
const GEOS: Partial<Record<PhoneModel, ReturnType<typeof makeGeo>>> = {};
function makeGeo(model: PhoneModel) {
  const S = PHONE_SPECS[model], bv = S.bv;
  const body = new THREE.ExtrudeGeometry(roundRectShape(S.w - bv * 2, S.h - bv * 2, S.r - bv), { depth: S.d - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: model === "2017" ? 4 : 2, curveSegments: 14 });
  body.translate(0, 0, -(S.d - bv * 2) / 2);
  const glass = roundRectPlane(S.w - bv * 2 + 0.0004, S.h - bv * 2 + 0.0004, Math.max(0.001, S.r - bv));
  const screen = roundRectPlane(S.sw, S.sh, S.sr);
  const card = (w: number, h: number, ax: number, ay: number) => { const g = new THREE.PlaneGeometry(w, h); g.translate(-ax, -ay, 0); return g; };
  const hm = S.w / HOLD.phone[2], tm = 0.08 / 330;
  const hold = card(HOLD.w * hm, HOLD.h * hm, ((HOLD.phone[0] + HOLD.phone[2] / 2) / HOLD.w - 0.5) * HOLD.w * hm, (0.5 - (HOLD.phone[1] + HOLD.phone[3] / 2) / HOLD.h) * HOLD.h * hm);
  const thumb = card(THUMB.w * tm, THUMB.h * tm, (THUMB.tipX / THUMB.w - 0.5) * THUMB.w * tm, (0.5 - THUMB.tipY / THUMB.h) * THUMB.h * tm);
  return {
    body, glass, screen, hold, thumb,
    slit: new THREE.ShapeGeometry(roundRectShape(0.0105, 0.0011, 0.00055), 4),
    dot: new THREE.CircleGeometry(0.0016, 16),
    dotS: new THREE.CircleGeometry(0.0009, 12),
    lens: new THREE.CylinderGeometry(0.0046, 0.0050, 0.0012, 24).rotateX(Math.PI / 2),
    lensGlass: new THREE.CircleGeometry(0.0034, 24),
    flash: new THREE.CircleGeometry(0.0019, 16),
    pill: new THREE.ExtrudeGeometry(roundRectShape(0.0148, 0.031, 0.0074), { depth: 0.0006, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 2, curveSegments: 10 }),
    button: new THREE.BoxGeometry(0.0010, 0.014, 0.0028),
  };
}
const geo = (m: PhoneModel) => (GEOS[m] ??= makeGeo(m));

// ---------------------------------------------------------------- <SmartPhone>
export type SmartPhoneProps = PhonePose & {
  model: PhoneModel;
  screen: AppScreen;
  t: number;                    // local frame of the screen animation
  opts?: AppOpts;
  gain?: number;                // screen brightness: 1 = drawn colours; default 1.25 (story, dark UI) / 1.12 (light UIs):
                                //   whites bloom faintly
  hand?: HandLook | null;       // holding hand (palm + sleeve behind, fingertips over the left edge)
  thumb?: boolean;              // the animated thumb (storyPost press); needs hand
  handTint?: string;            // multiply colour of the hand cards (room light)
  frameColor?: string; backColor?: string;
  reflect?: number;             // glass reflection strength (env + light highlights on the glass), default 1
  spill?: number;               // the screen's light on nearby things (point light in front of the glass); default 1
  spillColor?: string;
};
export const SmartPhone: React.FC<SmartPhoneProps> = (p) => {
  const S = PHONE_SPECS[p.model], G = geo(p.model);
  const s = p.scale ?? 1, rot = p.rot ?? [0, 0, 0];
  const handTint = p.handTint ?? "#f4ecf2";
  const mats = useMemo(() => {
    const tint = new THREE.Color(handTint);
    const hm = p.hand ?? null;
    return {
      body: new THREE.MeshStandardMaterial({ color: p.frameColor ?? S.frame, roughness: S.rough, metalness: S.metal }),
      back: new THREE.MeshStandardMaterial({ color: p.backColor ?? S.back, roughness: p.model === "2026" ? 0.55 : 0.4, metalness: p.model === "2026" ? 0.1 : 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      glass: new THREE.MeshStandardMaterial({ color: "#060709", roughness: 0.14, metalness: 0 }),
      sheen: new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.32, metalness: 0, specularIntensity: 0.3, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
      screen: makeScreenMaterial(),
      dark: new THREE.MeshStandardMaterial({ color: "#121316", roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      lensGlass: new THREE.MeshStandardMaterial({ color: "#050608", roughness: 0.06, metalness: 0.3 }),
      ring: new THREE.MeshStandardMaterial({ color: "#a9abb1", roughness: 0.3, metalness: 1 }),
      flash: new THREE.MeshStandardMaterial({ color: "#f1e6c8", roughness: 0.4, emissive: "#000000" }),
      back2: hm ? worldCard(holdBackTex(hm), handTint) : null,
      front2: hm ? worldCard(holdFrontTex(hm), handTint) : null,
      thumbs: hm ? ([0, 1] as const).map((k) => worldCard(thumbTex(hm, k), handTint)) : null,
      tint,
    };
  }, [p.model, p.hand, handTint, p.frameColor, p.backColor]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { [mats.body, mats.back, mats.glass, mats.sheen, mats.screen, mats.dark, mats.lensGlass, mats.ring, mats.flash, mats.back2, mats.front2, ...(mats.thumbs ?? [])].forEach((m) => m?.dispose()); }, [mats]);

  const root = useMemo(() => new THREE.Group(), []);
  root.position.set(...p.pos); root.rotation.set(rot[0], rot[1], rot[2]); root.scale.setScalar(s);
  root.updateMatrixWorld();
  const wp = useMemo(() => new THREE.Vector3(), []);
  root.getWorldPosition(wp);
  const k = Math.max(1, useScreenRes(wp, S.sh * s, S.dh, 3));
  const tex = useDrawTexture(S.dw, S.dh);
  const o = p.opts ?? {};
  mats.screen.uniforms.map.value = tex.update(`${p.model}|${appKey(p.screen, p.t, o)}`, k, (g) => drawApp(g, p.screen, p.t, S.dw, S.dh, o));
  mats.screen.uniforms.uGain.value = p.screen === "off" ? 1 : p.gain ?? (p.screen === "story17" || p.screen === "storyPost" ? 1.25 : 1.12);
  const refl = p.reflect ?? 1;
  mats.glass.envMapIntensity = refl; mats.sheen.envMapIntensity = refl; mats.sheen.specularIntensity = 0.3 * refl;

  const z0 = S.d / 2;
  const th = p.thumb && mats.thumbs && p.screen === "storyPost" ? postThumbAt(p.t, S.dw, S.dh, o) : null;
  const tx = th ? (th.x / S.dw - 0.5) * S.sw : 0, ty = th ? (0.5 - th.y / S.dh) * S.sh : 0, tz = th ? z0 + 0.0032 + (1 - th.press) * 0.008 : 0;
  const spill = (p.spill ?? 1) * (p.screen === "off" ? 0 : 1);
  const spillCol = p.spillColor ?? (p.screen === "story17" || p.screen === "storyPost" ? "#c9b4ff" : p.screen === "tracker26" ? "#dfe9ff" : "#e9f3ee");
  return (
    <primitive object={root} dispose={null}>
      <mesh geometry={G.body} material={mats.body} castShadow receiveShadow />
      <mesh geometry={G.glass} material={mats.glass} position-z={z0 + 0.00005} />
      <mesh geometry={G.screen} material={mats.screen} position-z={z0 + 0.0002} />
      <mesh geometry={G.glass} material={mats.sheen} position-z={z0 + 0.0004} renderOrder={4} layers={NOINK_L} />
      {/* front details */}
      {p.model === "2017" ? (
        <group position-z={z0 + 0.0003}>
          <mesh geometry={G.slit} material={mats.dark} position={[0, S.h / 2 - 0.0086, 0]} layers={NOINK_L} />
          <mesh geometry={G.dot} material={mats.lensGlass} position={[-0.0128, S.h / 2 - 0.0086, 0.00005]} layers={NOINK_L} />
          <mesh geometry={G.dotS} material={mats.dark} position={[0.0122, S.h / 2 - 0.0086, 0]} layers={NOINK_L} />
        </group>
      ) : null}
      {/* back: matte panel + camera */}
      <mesh geometry={G.glass} material={mats.back} position-z={-z0 - 0.00005} rotation-y={Math.PI} />
      {p.model === "2017" ? (
        <group position={[0, S.h / 2 - 0.0125, -z0 - 0.0003]} rotation-y={Math.PI}>
          <mesh geometry={G.lens} material={mats.ring} />
          <mesh geometry={G.lensGlass} material={mats.lensGlass} position-z={0.00062} />
          <mesh geometry={G.flash} material={mats.flash} position={[-0.0105, 0, 0.0001]} />
        </group>
      ) : (
        <group position={[S.w / 2 - 0.0135, S.h / 2 - 0.0225, -z0 - 0.0002]} rotation-y={Math.PI}>
          <mesh geometry={G.pill} material={mats.body} castShadow />
          {[0.0072, -0.0072].map((y, i) => (
            <group key={i} position={[0, y, 0.0012]}>
              <mesh geometry={G.lens} material={mats.ring} />
              <mesh geometry={G.lensGlass} material={mats.lensGlass} position-z={0.00062} />
            </group>
          ))}
        </group>
      )}
      <mesh geometry={G.button} material={mats.body} position={[S.w / 2 + 0.0003, 0.026, 0]} />
      <mesh geometry={G.button} material={mats.body} position={[-S.w / 2 - 0.0003, 0.034, 0]} />
      <mesh geometry={G.button} material={mats.body} position={[-S.w / 2 - 0.0003, 0.016, 0]} />
      {/* hand */}
      {mats.back2 ? <mesh geometry={G.hold} material={mats.back2} position-z={-z0 - 0.0035} renderOrder={1} /> : null}
      {mats.front2 ? <mesh geometry={G.hold} material={mats.front2} position-z={z0 + 0.0025} renderOrder={5} /> : null}
      {th && th.vis && mats.thumbs ? <mesh geometry={G.thumb} material={mats.thumbs[th.press > 0.5 ? 1 : 0]} position={[tx, ty, tz]} rotation-z={-0.05 + th.press * 0.04} scale={1 - th.press * 0.04} renderOrder={6} /> : null}
      {spill > 0 ? <pointLight color={spillCol} intensity={0.02 * spill} distance={1.2} decay={2} position={[0, 0, z0 + 0.06]} /> : null}
    </primitive>
  );
};
