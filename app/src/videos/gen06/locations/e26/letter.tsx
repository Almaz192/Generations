// Video 06, 2026 (agent E): the letter on the table. <Letter> = a US-letter sheet lying flat; the lined paper is a normal lit
// material and the handwriting is revealed inside its fragment shader (left to right per row / underline stroke, driven by
// per-row progress values set while rendering): no decal geometry, no coplanar layers. <HandPen> = Alpha's writing hand
// (drawn sprite, the pen tip exactly on a world point of the sheet), <OtsAlpha> = his head + shoulder seen from behind-right
// (drawn sprite facing the camera). Paper rule (owner): the sheet is turned TO the writer (rotY = PI + a little tilt for
// Alpha, who sits on the far side of the table facing +z), close-ups are over his shoulder.
import React, { useMemo, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import type { V3 } from "../../../../engine/camera";
import { UNTONE_GLSL } from "../../../../engine/tone";
import { NoInk } from "../../../gen01/locations/house/kit";
import { SHEET, ROWS, paperTex, inkTex, SEGS, HAND_TEX, HAND_TIP, handTex, OTS_TEX, otsTex } from "./art";

/** a point of the sheet (design px: u right, v down in the reading orientation) in the world */
export function sheetPoint(u: number, v: number, pos: V3, rotY: number, lift = 0.003): V3 {
  const lx = (u / SHEET.w - 0.5) * SHEET.mw, lz = (v / SHEET.h - 0.5) * SHEET.mh;
  return [pos[0] + lx * Math.cos(rotY) + lz * Math.sin(rotY), pos[1] + lift, pos[2] - lx * Math.sin(rotY) + lz * Math.cos(rotY)];
}

export type LetterProps = { pos: V3; rotY: number; /** progress 0..1 per segment (SEGS order: the 5 text rows, then the 2 underline strokes) */ reveal: number[] };
export const Letter: React.FC<LetterProps> = ({ pos, rotY, reveal }) => {
  paperTex(); inkTex();                                 // draws + measures the segments
  const mat = useMemo(() => {
    const row = SEGS.map((s) => new THREE.Vector4(s.v0 / SHEET.h, s.v1 / SHEET.h, s.x0 / SHEET.w, s.x1 / SHEET.w));
    while (row.length < 8) row.push(new THREE.Vector4(2, 3, 0, 0));
    const uni = { uInk: { value: inkTex() }, uRow: { value: row }, uRev: { value: new Array(8).fill(0) as number[] } };
    const m = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    m.userData.uni = uni;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uInk = uni.uInk; sh.uniforms.uRow = uni.uRow; sh.uniforms.uRev = uni.uRev;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uInk; uniform vec4 uRow[8]; uniform float uRev[8];")
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec4 inkc = texture2D(uInk, vMapUv);
          float vis = 0.0; float pvy = 1.0 - vMapUv.y;
          for (int k = 0; k < 8; k++) { vec4 rw = uRow[k]; if (pvy >= rw.x && pvy < rw.y) { float edge = rw.z + (rw.w - rw.z) * uRev[k]; vis = 1.0 - smoothstep(edge - 0.003, edge + 0.003, vMapUv.x); } }
          diffuseColor.rgb = mix(diffuseColor.rgb, inkc.rgb, inkc.a * vis);`);
    };
    m.customProgramCacheKey = () => "g06e-letter";
    return m;
  }, []);
  const uni = mat.userData.uni as { uRev: { value: number[] } };
  for (let k = 0; k < 8; k++) uni.uRev.value[k] = reveal[k] ?? 0;
  const g = useMemo(() => { const p = new THREE.PlaneGeometry(SHEET.mw, SHEET.mh); p.rotateX(-Math.PI / 2); const b = new THREE.BoxGeometry(SHEET.mw - 0.002, 0.0024, SHEET.mh - 0.002); return { p, b }; }, []);
  const edge = useMemo(() => new THREE.MeshStandardMaterial({ color: "#efe9da", roughness: 0.95 }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.b} material={edge} position-y={0.0012} castShadow receiveShadow />
      <mesh geometry={g.p} material={mat} position-y={0.0031} castShadow receiveShadow />
    </group>
  );
};
void ROWS;

// ---------------------------------------------------------------- drawn sprites
function spriteMat(tex: THREE.Texture, gain: number, tint: string) {
  const t = new THREE.Color(tint);
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
    uniforms: { map: { value: tex }, uA: { value: 1 }, uMul: { value: new THREE.Vector3(t.r * gain, t.g * gain, t.b * gain) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec3 uMul; uniform float uA; varying vec2 vUv;
      ${UNTONE_GLSL}
      void main(){ vec4 tx = texture2D(map, vUv); if (tx.a < 0.03) discard; gl_FragColor = vec4(untoneNeutral(tx.rgb * uMul), tx.a * uA); }`,
  });
}
/** his writing hand lying on the paper, the pen tip exactly at `tip` (world, on the sheet). Texture up = away from him:
 *  `facing` = world yaw of "away from him" (PI for Alpha who faces +z, plus the paper's tilt); `turn` extra turn */
export const HandPen: React.FC<{ tip: V3; facing: number; turn?: number; gain?: number; tint?: string; scale?: number; alpha?: number }> = ({ tip, facing, turn = 0, gain = 0.97, tint = "#fff2e0", scale = 1, alpha = 1 }) => {
  const mat = useMemo(() => spriteMat(handTex(), gain, tint), [gain, tint]);
  mat.uniforms.uA.value = alpha; mat.depthWrite = alpha > 0.99;
  const W = HAND_TEX.m * scale, H = W * HAND_TEX.h / HAND_TEX.w, th = facing + turn;
  const lx = (HAND_TIP[0] / HAND_TEX.w - 0.5) * W, ly = (0.5 - HAND_TIP[1] / HAND_TEX.h) * H;
  const ox = lx * Math.cos(th) - ly * Math.sin(th), oz = -(lx * Math.sin(th) + ly * Math.cos(th));
  return (
    <NoInk><mesh material={mat} position={[tip[0] - ox, tip[1] + 0.004, tip[2] - oz]} rotation={[-Math.PI / 2, 0, th]} renderOrder={3}>
      <planeGeometry args={[W, H]} />
    </mesh></NoInk>
  );
};
const _ots = new THREE.Object3D();
/** his head + right shoulder from behind-right: a card facing the camera position `cam`, centred at `pos`, `h` m tall */
export const OtsAlpha: React.FC<{ pos: V3; cam: V3; h: number; gain?: number; tint?: string; alpha?: number }> = ({ pos, cam, h, gain = 0.95, tint = "#fff2e0", alpha = 1 }) => {
  const mat = useMemo(() => spriteMat(otsTex(), gain, tint), [gain, tint]);
  mat.uniforms.uA.value = alpha; mat.depthWrite = alpha > 0.99;
  _ots.position.set(...pos); _ots.up.set(0, 1, 0); _ots.lookAt(cam[0], cam[1], cam[2]);
  const q = _ots.quaternion.clone();
  return (
    <NoInk><mesh material={mat} position={pos} quaternion={q} renderOrder={4}>
      <planeGeometry args={[h * OTS_TEX.w / OTS_TEX.h, h]} />
    </mesh></NoInk>
  );
};

/** fades the engine <Card> inside it (alpha 0..1): patches that card's own shader material with an alpha uniform (every Card owns its material) */
export const FadeCard: React.FC<{ alpha: number; children: React.ReactNode }> = ({ alpha, children }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (!m || !m.uniforms || !m.uniforms.uMul || !m.uniforms.uHead) return;
      if (!m.uniforms.uFade) {
        m.uniforms.uFade = { value: 1 };
        m.fragmentShader = m.fragmentShader.replace("uniform float uGain;", "uniform float uGain; uniform float uFade;")
          .replace("gl_FragColor = vec4( untoneNeutral( c ), tx.a );", "gl_FragColor = vec4( untoneNeutral( c ), tx.a * uFade );");
        m.needsUpdate = true;
      }
      m.uniforms.uFade.value = alpha; m.depthWrite = alpha > 0.99;
    });
  });
  return <group ref={ref}>{children}</group>;
};
