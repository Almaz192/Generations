// Video 03 screens: the screen lights the face. Character cards are unlit (they only read the key light), so the hint
// is two-part:
//   1. a real point light at the screen (lights the 3D world around: sofa, hands' surroundings, carpet, walls);
//   2. a soft additive wash on the face: a camera-facing sprite placed a few cm BEHIND the card's face with an inverted
//      depth test (GreaterDepth), so it only adds light where something nearer was drawn: the character's own pixels
//      (cards write depth only where they are painted), never the background around the head. Slightly below the eyes
//      (the light comes from below / the screen side).
//   screenGlowLight({ screen, face, color, ... }) -> a React element; put it in the shot's scene next to the <Card>.
//   SCREEN_FACE[kind] -> { tint, gain } suggestions for the <Card> itself (a cool / green wash on the whole card).
// Flicker: pass `flicker` (0..1) to modulate both, e.g. story17 scene cuts or the LCD backlight switching on.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { camQuat } from "../../../../engine/camera";
import { NOINK_L, V3, softDisc } from "./common";

export const SCREEN_LIGHT = { lcd02: "#b6ff7a", map17: "#e6f2ef", story17: "#cdb8ff", tracker26: "#dfe9ff", tv02: "#9fb8ff" } as const;
/** card tint / gain while lit by a screen (pass to <Card tint gain>) */
export const SCREEN_FACE = {
  lcd02: { tint: "#e4f3cf", gain: 1.02 },
  cool17: { tint: "#dde6ff", gain: 1.04 },
  story17: { tint: "#e6dcff", gain: 1.04 },
  cool26: { tint: "#e2e9ff", gain: 1.03 },
} as const;

export type ScreenGlowProps = {
  screen: V3;                 // world point of the screen (light source)
  face?: V3;                  // world point of the face centre (the card's head); omit for the light only
  color?: string;
  intensity?: number;         // point light candela-ish (0.06 = a phone at ~30 cm); default 0.06
  distance?: number;          // light cut-off (m), default 2
  wash?: number;              // face wash strength 0..1 (default 0.22)
  radius?: number;            // face wash radius (m), default 0.16
  flicker?: number;           // 0..1 multiplier
};
export const ScreenGlow: React.FC<ScreenGlowProps> = ({ screen, face, color = SCREEN_LIGHT.map17, intensity = 0.06, distance = 2, wash = 0.22, radius = 0.16, flicker = 1 }) => {
  const st = useStage();
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: softDisc(), color: new THREE.Color(color), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, depthFunc: THREE.GreaterDepth, toneMapped: true }), [color]);
  useEffect(() => () => mat.dispose(), [mat]);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const q = useMemo(() => new THREE.Quaternion(), []);
  camQuat(st.cam, q);
  let at: V3 | null = null;
  if (face) {
    // 4 cm behind the face (away from the camera), nudged toward the screen (light from below / the front)
    const c = st.cam.pos, d = Math.hypot(c[0] - face[0], c[1] - face[1], c[2] - face[2]) || 1;
    const sx = screen[0] - face[0], sy = screen[1] - face[1], sz = screen[2] - face[2], sl = Math.hypot(sx, sy, sz) || 1;
    const bk = 0.05, nudge = (sy / sl) * radius * 0.3;   // only vertical: it must stay behind the card plane
    at = [face[0] - ((c[0] - face[0]) / d) * bk + (sx / sl) * radius * 0.08, face[1] - ((c[1] - face[1]) / d) * bk + nudge, face[2] - ((c[2] - face[2]) / d) * bk];
  }
  mat.opacity = Math.max(0, Math.min(1, wash * flicker));
  return (
    <>
      <pointLight color={color} intensity={intensity * flicker} distance={distance} decay={2} position={screen} />
      {at && wash > 0 ? <mesh geometry={geo} material={mat} position={at} quaternion={q} scale={[radius * 2, radius * 2.2, 1]} renderOrder={9} layers={NOINK_L} /> : null}
    </>
  );
};
/** the helper the edit puts near a face: screenGlowLight({ screen: phoneScreenPoint(...), face: headPoint, color }) */
export const screenGlowLight = (p: ScreenGlowProps) => <ScreenGlow {...p} />;
