// Animals (characters/styles/animals.js: the beagle and the grey city pigeon of video 03) as camera-facing lit cards,
// exactly like <Card> (cast.tsx): one cached canvas texture per distinct drawing at a tier that follows the on-screen
// size (texcache), billboard turned to the camera about the vertical axis on the NOINK layer, the key-light tint +
// far-side gradient + inverse tone map, a soft multiply contact shadow, deterministic auto-blink.
// Render-safety: transform, texture, uniforms and visibility are all set DURING RENDER (no effects).
//   <Animal kind="beagle" pose="run" frame={cycleFrame(f, 4, 3)} pos={[x, 0, z]} />   (faces screen-right; flip = left)
//   <Animal kind="pigeon" pose="headL" pos={lampTop} flip />
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import * as AN_MOD from "../../../characters/styles/animals.js";
import { useStage } from "./context";
import { NOINK } from "./ink";
import { CARD_LOOK } from "./looks";
import { canvasTexture, screenPx, tierFor } from "./texcache";
import { UNTONE_GLSL } from "./tone";
import { numAt } from "./camera";
import type { NumAnim, V3 } from "./camera";
import { blinkAt } from "./cast";

// ---------------- style contract ----------------
export type AnimalKind = "beagle" | "pigeon";
export type BeaglePose = "stand" | "sit" | "run" | "lookUp";   // frames: sit 2 (tail wag), run 4 (gallop), lookUp 2
export type PigeonPose = "idle" | "headL" | "headR" | "fluff";  // 1 frame each
export type AnimalPose = BeaglePose | PigeonPose;
type AnimalBox = { cell: { w: number; h: number; cx: number; sole: number }; mpu: number; topY: number; head: { cx: number; cy: number; r: number }; contactY: number; footprint: number };
type AnimalStyle = {
  drawAnimal: (g: CanvasRenderingContext2D, o: Record<string, unknown>) => void;
  animalInfo: (kind: string, pose?: string, frame?: number) => AnimalBox;
  ANIMALS: AnimalKind[]; ANIMAL_POSES: Record<AnimalKind, string[]>; ANIMAL_FRAMES: Record<AnimalKind, Record<string, number>>;
  ANIMAL_CELL: { w: number; h: number; cx: number; sole: number };
};
const AN = AN_MOD as unknown as AnimalStyle;
export const ANIMALS = AN.ANIMALS, ANIMAL_POSES = AN.ANIMAL_POSES, ANIMAL_FRAMES = AN.ANIMAL_FRAMES;
export const drawAnimal = AN.drawAnimal, animalInfo = AN.animalInfo;
const ACELL = AN.ANIMAL_CELL;
/** metres per design unit of an animal: natural size (beagle 0.38 m at the shoulder, pigeon 0.32 m long) or `height`
 *  = ground-to-top of its standing / idle drawing in m */
export const animalMpu = (kind: AnimalKind, height?: number, scale = 1) => {
  const I = AN.animalInfo(kind, kind === "pigeon" ? "idle" : "stand", 0);
  return (height ? height / (ACELL.sole - I.topY) : I.mpu) * scale;
};
/** natural ground-to-top height of the standing / idle animal in m */
export const animalHeight = (kind: AnimalKind, scale = 1) => {
  const I = AN.animalInfo(kind, kind === "pigeon" ? "idle" : "stand", 0);
  return (ACELL.sole - I.topY) * I.mpu * scale;
};
/** frames of an animal pose (wrap your frame index with it, or use cycleFrame from crowd.tsx) */
export const animalFrames = (kind: AnimalKind, pose: AnimalPose) => AN.ANIMAL_FRAMES[kind]?.[pose] ?? 1;

// ---------------- material (same shading as <Card>) ----------------
const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map;
uniform vec3 uTint;
uniform float uSide;
uniform float uFront;
uniform float uGrad;
uniform vec3 uSideTint;
uniform float uGain;
uniform vec3 uMul;
uniform vec4 uHead;
uniform float uFlip;
varying vec2 vUv;
${UNTONE_GLSL}
void main() {
  vec2 tuv = vec2( mix( vUv.x, 1.0 - vUv.x, uFlip ), vUv.y );
  vec4 tx = texture2D( map, tuv );
  if ( tx.a < 0.03 ) discard;
  vec3 c = tx.rgb * uTint;
  vec2 hc = vec2( mix( uHead.x, 1.0 - uHead.x, uFlip ), uHead.y );
  float head = 1.0 - smoothstep( 0.9, 1.25, length( ( vUv - hc ) / uHead.zw ) );
  float cx = mix( 0.5, hc.x, head ), hw = mix( 0.3, uHead.z, head );
  float t = clamp( ( vUv.x - cx ) / hw, -1.0, 1.0 ) * uSide;
  float dark = smoothstep( -0.15, 0.9, -t ) * abs( uSide );
  float g = uGrad * mix( 0.16, 0.12, head );
  c *= ( 1.0 - g * dark ) * mix( vec3( 1.0 ), uSideTint, dark * min( uGrad, 1.5 ) * 0.5 );
  c *= 1.0 + 0.04 * smoothstep( 0.0, 0.9, t ) * abs( uSide );
  c *= mix( 0.9, 1.0, smoothstep( -0.4, 0.2, uFront ) ) * uGain * uMul;
  gl_FragColor = vec4( untoneNeutral( c ), tx.a );
  #include <fog_fragment>
}`;
const BLOB_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const BLOB_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uK; varying vec2 vUv;
void main() { gl_FragColor = vec4( mix( vec3( 1.0 ), texture2D( map, vUv ).rgb, uK ), 1.0 ); }`;

const BODY = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5 - (ACELL.h - ACELL.sole) / ACELL.h, 0); return g; })();
const FLAT = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })();
const blank = new THREE.Texture();
let blobTex: THREE.CanvasTexture | null = null;
const blobTexture = () => { // soft contact pool (as <Card>): white outside, violet-grey core
  if (blobTex) return blobTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgb(118,116,138)"); r.addColorStop(0.45, "rgb(170,168,186)"); r.addColorStop(1, "rgb(255,255,255)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(cv);
  blobTex.colorSpace = THREE.SRGBColorSpace; blobTex.generateMipmaps = false; blobTex.minFilter = THREE.LinearFilter;
  return blobTex;
};
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _col = new THREE.Color();

class AnimalObj {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; dmat: THREE.MeshDepthMaterial;
  blob: THREE.Mesh; bmat: THREE.ShaderMaterial; root = new THREE.Group();
  right = new THREE.Vector3(); normal = new THREE.Vector3(); tintK = 0.25;
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        map: { value: blank }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSide: { value: 0 }, uFront: { value: 1 }, uGrad: { value: 1 },
        uSideTint: { value: new THREE.Vector3(0.92, 0.9, 0.98) }, uGain: { value: 1 }, uMul: { value: new THREE.Vector3(1, 1, 1) }, uHead: { value: new THREE.Vector4(0.7, 0.6, 0.15, 0.15) }, uFlip: { value: 0 },
      }]),
    });
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = 2;
    this.mesh.onBeforeRender = (_r, scene) => this.light(scene);
    this.bmat = new THREE.ShaderMaterial({
      vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG, uniforms: { map: { value: blobTexture() }, uK: { value: 1 } },
      transparent: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.blob = new THREE.Mesh(FLAT, this.bmat);
    this.blob.layers.set(NOINK);
    this.blob.renderOrder = 1;
    this.root.add(this.mesh, this.blob);
  }
  /** key light (the scene's light named "key", else the first directional light) -> side / front / tint uniforms */
  private light(scene: THREE.Scene) {
    const u = this.mat.uniforms;
    let key = scene.getObjectByName("key") as THREE.DirectionalLight | undefined;
    if (!key || !(key as THREE.DirectionalLight).isDirectionalLight) {
      key = undefined;
      scene.traverse((o) => { if (!key && (o as THREE.DirectionalLight).isDirectionalLight) key = o as THREE.DirectionalLight; });
    }
    if (!key) { u.uSide.value = 0; u.uFront.value = 1; (u.uTint.value as THREE.Vector3).set(1, 1, 1); return; }
    const d = _a.setFromMatrixPosition(key.matrixWorld).sub(_b.setFromMatrixPosition(key.target.matrixWorld)).normalize();
    const s = d.dot(this.right);
    u.uSide.value = Math.sign(s) * Math.min(1, Math.abs(s) / 0.35);
    u.uFront.value = d.dot(this.normal);
    const c = key.color, l = Math.max(0.05, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b), k = this.tintK;
    const t = _c.set(1 + (c.r / l - 1) * k, 1 + (c.g / l - 1) * k, 1 + (c.b / l - 1) * k);
    const tl = 0.2126 * t.x + 0.7152 * t.y + 0.0722 * t.z;
    (u.uTint.value as THREE.Vector3).copy(t.multiplyScalar(1 / Math.pow(Math.max(tl, 0.2), 0.8)));
  }
  dispose() { this.mat.dispose(); this.dmat.dispose(); this.bmat.dispose(); }
}

// ---------------- <Animal> ----------------
export type AnimalProps = {
  kind: AnimalKind;
  pose?: AnimalPose;            // default: beagle "stand", pigeon "idle"
  frame?: number;               // pose frame (wraps: run 0-3, sit / lookUp 0-1)
  pos: V3;                      // paws / feet (ground contact) in m
  height?: number;              // ground-to-top of the standing / idle drawing in m (default: natural size)
  scale?: number;
  flip?: boolean;               // mirror: face screen-left
  look?: number;                // pupils -1..1
  blink?: number | false;       // 0..1 override; false = never; omitted = auto
  seed?: number;
  yaw?: number;                 // extra yaw on top of facing the camera
  shadow?: number;              // contact shadow 0..1 (default 1)
  shadowY?: number;             // ground height for the contact shadow (default pos y)
  castShadow?: boolean;
  gain?: NumAnim;               // brightness multiplier (number, f => number or tweened keys)
  tint?: string;                // multiply colour (sRGB hex)
};
const q = (v: number, n = 20) => Math.round(v * n) / n;

export const Animal: React.FC<AnimalProps> = (p) => {
  const st = useStage();
  const obj = useMemo(() => new AnimalObj(), []);
  useEffect(() => () => obj.dispose(), [obj]);
  const f = st.f, cam = st.cam, kind: AnimalKind = p.kind === "pigeon" ? "pigeon" : "beagle";
  const pose = (p.pose && AN.ANIMAL_POSES[kind].includes(p.pose) ? p.pose : AN.ANIMAL_POSES[kind][0]) as AnimalPose;
  const nf = animalFrames(kind, pose), frame = (((p.frame ?? 0) % nf) + nf) % nf;
  const seed = p.seed ?? (kind === "pigeon" ? 7 : 3);
  const lid = p.blink === false ? 0 : typeof p.blink === "number" ? p.blink : blinkAt(f, seed * 17 + 5);
  const opts: Record<string, unknown> = { kind, pose, frame, seed };
  if (lid) opts.blink = lid;
  if (p.look) opts.look = q(p.look);

  // size + texture tier from the on-screen height
  const mpu = animalMpu(kind, p.height, p.scale ?? 1), W = ACELL.w * mpu, H = ACELL.h * mpu;
  const [x, y, z] = p.pos;
  const d = Math.hypot(cam.pos[0] - x, cam.pos[1] - (y + H * 0.4), cam.pos[2] - z);
  const k = tierFor(ACELL.h, screenPx(H, d, cam.fov, st.pxH));
  const tex = canvasTexture(`animal|${JSON.stringify(opts)}`, Math.round(ACELL.w * k), Math.round(ACELL.h * k), k, f, (g) => AN.drawAnimal(g, opts));

  // billboard toward the camera position
  const yaw = Math.atan2(cam.pos[0] - x, cam.pos[2] - z) + (p.yaw ?? 0);
  obj.mesh.position.set(x, y, z);
  obj.mesh.rotation.set(0, yaw, 0);
  obj.mesh.scale.set(W, H, 1);
  obj.right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  obj.normal.set(Math.sin(yaw), 0, Math.cos(yaw));
  obj.mesh.castShadow = !!p.castShadow;
  const u = obj.mat.uniforms, info = AN.animalInfo(kind, pose, frame), hb = info.head, cl = CARD_LOOK[st.look];
  u.map.value = tex; obj.dmat.map = tex;
  (u.uHead.value as THREE.Vector4).set(hb.cx / ACELL.w, 1 - hb.cy / ACELL.h, (hb.r * 1.1) / ACELL.w, (hb.r * 1.1) / ACELL.h);
  u.uFlip.value = p.flip ? 1 : 0;
  u.uGrad.value = cl.grad; u.uGain.value = cl.gain; obj.tintK = cl.tint;
  const ug = numAt(p.gain, f, 1), tc = p.tint ? _col.set(p.tint) : _col.setRGB(1, 1, 1);
  (u.uMul.value as THREE.Vector3).set(tc.r * ug, tc.g * ug, tc.b * ug);

  // contact shadow (off the ground it shrinks and fades)
  const gy = p.shadowY ?? y, air = Math.max(0, y - gy), sk = (p.shadow ?? 1) * Math.max(0, 1 - air / 0.3);
  obj.blob.visible = sk > 0.01;
  const bw = W * info.footprint * (1 - Math.min(0.4, air)), bd = bw * 0.42;
  obj.blob.position.set(x, gy + 0.004, z);
  obj.blob.rotation.set(0, yaw, 0);
  obj.blob.scale.set(bw, 1, bd);
  obj.bmat.uniforms.uK.value = sk;
  return <primitive object={obj.root} dispose={null} />;
};
