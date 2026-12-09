// Crowds of extras (characters/styles/extras.js): hundreds to thousands of camera-facing cards, fast.
//  - every distinct look (person, outfit, pose, frame, expression, colour variant, look / blink) is drawn ONCE into a
//    shared texture-atlas page of its size tier: far (1/4 design size, simplified drawing), mid (1/2), big (1/1).
//    People who need more texels than that (front rows, close-ups) get their own texture from texcache like <Card>;
//  - one InstancedMesh per texture (atlas page), instances sorted back to front, billboards turned to the camera about
//    the vertical axis, lit like <Card> (key-light tint + far-side gradient + inverse tone map); soft multiply contact
//    blobs in one more InstancedMesh; everything on the NOINK layer (the world ink never outlines them);
//  - pose / frame / expression may change every frame: the person just points at another atlas cell (drawn the first
//    time it is needed, then cached for the whole render);
//  - render-safety: instance matrices, attributes, counts, visibility, textures and uniforms are written DURING RENDER
//    (never in effects), so the very first captured frame is complete.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import * as EX_MOD from "../../../characters/styles/extras.js";
import { useStage } from "./context";
import { NOINK } from "./ink";
import { CARD_LOOK } from "./looks";
import { canvasTexture, screenPx, tierFor } from "./texcache";
import { UNTONE_GLSL } from "./tone";
import { MPU } from "./cast";
import type { V3 } from "./camera";

// ---------------- style contract ----------------
export type ExtraId = "manYoung" | "manDark" | "manGlasses" | "manGrey" | "manOld" | "womanBlonde" | "womanCurly" | "womanLong" | "womanBun" | "womanSilver"
  // video 03: young versions of the cast, the other "Jennifers", 1962 / 2002 / 2017 kids, 2017 party teens, era adults
  | "kidBoomer" | "kidX" | "kidMill" | "kidZ" | "jenPerm" | "jenPigtails" | "jenPuffs" | "jenBangs" | "boy62a" | "boy62b" | "boy02" | "girl17"
  | "teenA" | "teenB" | "teenC" | "teenD" | "teenE" | "teenF" | "dad62" | "mom84" | "mom02"
  // video 04: our boomer boy in 1968 (mop-top / fresh buzz cut), school kids, school adults
  | "kidBoomerMop" | "kidBoomerCut" | "boyCurly" | "boyBuzz" | "boyRed" | "boyBlond" | "girlBraids" | "girlPony" | "girlShort" | "girlCurly"
  | "principal68" | "barber68" | "teach68" | "teach85" | "teach99" | "teach07" | "teach17" | "teach26"
  | "librarian86" // video 05
  | "mom62" | "dad81" | "dad15" // video 06
  | "mom26" | "secretary26" // video 07
  | "teenBoomer" | "teenX" | "teenMill" | "teenZ" | "crush62" | "crushX"; // video 08
export type Outfit = "general" | "suit" | "fan" | "yoga" | "pajamas" | "winter" | "party" | "dj" | "casual"
  | "kid62" | "kid84" | "kid02" | "kid17" | "teen17party" | "dad1962" | "mom1984" | "mom2002" // video 03 eras
  | "kid68" | "kid99" | "kid07" | "kid26" | "teacher1968" | "barber1968" | "teacher1985" | "teacher1999" | "teacher2007" | "teacher2017" | "teacher2026"
  | "librarian1986" // video 05 (the line above: video 04 school)
  | "kid81" | "dad1981" | "dad2015" | "mom1962" | "xmasPJ" // video 06
  | "pj62" | "pj86" | "pj01" | "pj17" | "coat62" | "mom2026" | "secretary2026" // video 07
  | "teen62" | "teen62g" | "teen86" | "teen86b" | "teen02" | "teen17z" | "pj17z"; // video 08
export type ExtraPose = "stand" | "raiseHand" | "glanceL" | "glanceR" | "handOnHeart" | "holdIcedCoffee" | "phoneUp" | "holdTablet" | "djDecks" | "moonwalk" | "yogaTree" | "yogaWarrior" | "yogaDog" | "sitRelax"
  | "phoneUpBack" | "raiseHalf" | "sitSeat" | "sipIcedCoffee"
  // video 03 (frames: run 4; whistle, yellCupped, sitGamepad(Bag), hidePhone, danceSelfie, jumpRope, skate, tapFingers, waveBig, bmx 2)
  | "run" | "whistle" | "yellCupped" | "holdBall" | "dropBall" | "sitRoof" | "sitGamepad" | "sitGamepadBag" | "hidePhone" | "danceSelfie"
  | "jumpRope" | "skate" | "phoneEar" | "tapFingers" | "waveBig" | "bmx" | "bmxStop"
  // video 04 (frames: snipScissors, barberChair, fanCards, snatch, sweepIn, traderShout, heelysGlide, spinner, sitSpinner, handOver, sitTable 2)
  | "pointAway" | "snipScissors" | "barberChair" | "rulerCheck" | "fanCards" | "ewRecoil" | "beg" | "binderOpen" | "snatch" | "sweepIn"
  | "traderShout" | "offerCard" | "heelysGlide" | "spinner" | "sitSpinner" | "handOver" | "sitTable" | "sitTableTurn" | "sitDesk" | "holdMug"
  | "copyBook" | "headOnBook" | "lookUpScared" | "countFingers" | "writeHand" | "flipPages" | "armsCrossed" | "catalogFlip" | "jawDrop" | "shush" | "hugBook" | "queueStand" | "crtSit" | "paperSad" | "handBack" | "phoneOverSheet" | "phoneOverSheetNone" | "sofaDoze" | "laptopSit" | "basketHold" | "penWrite" // video 05
  // video 06 (frames: tvSit 3, openBox 2, holdPart 4, grabPotato 2, holdPotatoFace 2, stoveTurn 2, cubeTwist 3, cubePeel 2, cubeTry 2, giveUp 2, unboxToy 4, sofaSit 2)
  | "tvSit" | "openBox" | "holdPart" | "grabPotato" | "holdPotatoFace" | "stoveTurn" | "cubeTwist" | "cubePeel" | "cubeShow" | "cubeTry" | "giveUp"
  | "unboxToy" | "bedScared" | "flipToy" | "hoverRide" | "holdBoard" | "doorSad" | "sofaSit" | "carryBoard" | "holdChest" | "holdBackEmpty"
  // video 07 (frames: 2 each except standBowl 2, callTalk 3, bedWeak / bedShrug / proudLean 1)
  | "bedCough" | "bedCoughTicks" | "bedThermo" | "bedThermoEmpty" | "coatLunch" | "readThermo" | "checkBreath" | "pointOut" | "standBowl" | "writeNote" | "proudLean"
  | "bedDryer" | "bedDryerHide" | "bedWeak" | "doorThermo" | "feelForehead" | "bedScroll" | "bedShrug" | "doorNo" | "callTalk" | "deskMonitor" | "deskClick"
  // video 08 (frames: walkFlowers 4, bedCheck 3; doorOpen / freeze / deskHope / deskBlush 1; the rest 2)
  | "walkFlowers" | "knock" | "freeze" | "sofaFlowers" | "doorOpen" | "armchairTalk" | "stairsWave" | "deskWrite" | "deskPass" | "deskHope" | "sink"
  | "deskRead" | "deskBlush" | "snatchNote" | "readNote" | "laughPoint" | "typeCRT" | "despairCRT" | "phoneEarChat" | "bedPhone" | "bedCheck";
export type ExtraExpr = "neutral" | "awkward" | "happy" | "bored" | "blank" | "shock" | "cold"
  | "wink" | "yell" | "puff" | "grin" | "uhoh" | "chew" // video 03
  | "ew" | "squeeze" | "smug" | "terrified" | "stern" | "sad" | "plead"
  | "focus" | "despair" | "tired" | "determined" | "gape" | "shush" | "relief" | "smirk" | "eyebrow" | "deadpan" | "deadpanDown" | "asleep" | "worried" // video 05; // video 04
  | "awe" | "excited" | "joy" | "confused" | "mischievous" | "proud" | "judge" | "frustrated" | "angry" | "sly" | "dreamy" | "squint" // video 06
  | "fakeCough" | "sneaky" | "knowing" | "ouch" | "alarmed" | "fakeSick" | "meh" | "concentrate" | "squintHot" | "aiSmile" // video 07
  | "nervous" | "hopeful" | "mortified" | "embarrassed" | "shySmile" | "glazed" | "stone" | "chatty" | "delighted" | "laugh" | "gulp"; // video 08
type ExtrasStyle = {
  drawExtra: (g: CanvasRenderingContext2D, o: Record<string, unknown>) => void;
  extraInfo: (id: string, pose?: string, frame?: number) => { crownY: number; head: { cx: number; cy: number; r: number }; contactY: number; footprint: number };
  variantColors: (outfit: string, v: number) => Record<string, string>;
  EXTRA_IDS: ExtraId[]; OUTFITS: Outfit[]; EXTRA_POSES: ExtraPose[]; EXTRA_EXPRS: ExtraExpr[];
  POSE_FRAMES: Record<string, number>; OUTFIT_VARIANTS: Record<string, number>; POSE_FOOTPRINT: Record<string, number>;
  EXTRA_PEOPLE: Record<string, { sex: "m" | "f"; age: number }>;
};
const EX = EX_MOD as unknown as ExtrasStyle;
export const EXTRA_IDS = EX.EXTRA_IDS, OUTFITS = EX.OUTFITS, EXTRA_POSES = EX.EXTRA_POSES, EXTRA_EXPRS = EX.EXTRA_EXPRS;
export const POSE_FRAMES = EX.POSE_FRAMES as Record<ExtraPose, number>, OUTFIT_VARIANTS = EX.OUTFIT_VARIANTS as Record<Outfit, number>;
export const EXTRA_PEOPLE = EX.EXTRA_PEOPLE as Record<ExtraId, { sex: "m" | "f"; age: number }>;
export const drawExtra = EX.drawExtra, extraInfo = EX.extraInfo, variantColors = EX.variantColors;

const CW = 300, CH = 520, SOLE = 500;
const crowns = new Map<string, number>();
const crownOf = (id: string) => { let c = crowns.get(id); if (c === undefined) { c = EX.extraInfo(id).crownY; crowns.set(id, c); } return c; };
/** metres per design unit of an extra: natural size (same scale as the cast) or `height` = sole-to-crown in m */
export const extraMpu = (id: ExtraId, height?: number, scale = 1) => (height ? height / (SOLE - crownOf(id)) : MPU) * scale;
/** natural sole-to-crown height of an extra in m (standing) */
export const extraHeight = (id: ExtraId, scale = 1) => (SOLE - crownOf(id)) * MPU * scale;

// ---------------- people ----------------
export type CrowdPerson = {
  id: ExtraId;
  outfit: Outfit;
  pose: ExtraPose;
  frame?: number;          // pose frame (moonwalk 0-3, raiseHand 0-1, djDecks 0-1); wraps
  expr?: ExtraExpr;        // default "neutral"
  pos: V3;                 // ground contact (soles; the seat for sitRelax) in m
  height?: number;         // sole-to-crown in m (default: drawn size, ~1.6-1.75 m)
  scale?: number;
  flip?: boolean;          // mirror (e.g. moonwalkers facing the other way)
  seed?: number;           // picks the colour variant (seed % variants) unless `variant` is given
  variant?: number;
  colors?: Record<string, string>; // explicit colour overrides (each distinct set is one more look)
  look?: number;           // pupils -1..1 (quantised to 0.5)
  blink?: number;          // 0..1 (quantised to 0.5)
  gain?: number;           // brightness multiplier (0.5 = deep shade)
  tint?: string;           // multiply colour, sRGB hex
  shadow?: number;         // contact-shadow strength x the crowd's (default 1)
  yaw?: number;            // extra yaw (rad) on top of facing the camera
  hide?: boolean;
};
export type CrowdProps = {
  people: CrowdPerson[];
  shadow?: number;         // contact-shadow strength (default 0.85, 0 = none)
  maxNear?: number;        // at most this many people get their own high-res texture (nearest first; default 24)
  gain?: number;           // brightness multiplier for everyone
  tint?: string;           // multiply colour for everyone
  cull?: boolean;          // skip people outside the view (default true; they are not drawn into the atlas either)
};

// ---------------- atlas (module level: shared by every crowd, shot and canvas of the page) ----------------
type Tier = { k: number; detail: 0 | 1; maxPages: number; order: number };
const TIERS: Tier[] = [
  { k: 0.25, detail: 0, maxPages: 4, order: 1.6 },   // far: <= ~100 px cell height on screen (1080x1920)
  { k: 0.5, detail: 1, maxPages: 4, order: 1.7 },    // mid: <= ~200 px
  { k: 1, detail: 1, maxPages: 6, order: 1.8 },      // big: <= ~400 px (and near people beyond maxNear)
];
const PAGE = 2048, GUT = 4;
type Page = { tier: number; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; cols: number; keys: (string | null)[]; free: number; used: number; dirty: boolean };
type Cell = { page: Page; uv: [number, number, number, number] };
const PAGES: Page[] = [];
const CELLS = new Map<string, Cell>();
const cellSize = (t: number) => [Math.round(CW * TIERS[t].k), Math.round(CH * TIERS[t].k)];

function newPage(tier: number): Page {
  const [w, h] = cellSize(tier), cols = Math.floor(PAGE / (w + GUT)), rows = Math.floor(PAGE / (h + GUT));
  const cv = document.createElement("canvas");
  cv.width = PAGE; cv.height = PAGE;
  const g = cv.getContext("2d")!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const p: Page = { tier, cv, g, tex, cols, keys: new Array(cols * rows).fill(null), free: cols * rows, used: -1, dirty: false };
  PAGES.push(p);
  return p;
}
/** the atlas cell of a look in a tier, drawing it the first time (evicts the least recently used page when full) */
function cellFor(key: string, tier: number, frame: number, opts: Record<string, unknown>): Cell {
  const ck = `${tier}|${key}`;
  const c0 = CELLS.get(ck);
  if (c0) { c0.page.used = frame; return c0; }
  const mine = PAGES.filter((p) => p.tier === tier);
  let page = mine.find((p) => p.free > 0);
  if (!page) {
    const old = mine.length >= TIERS[tier].maxPages ? mine.filter((p) => p.used !== frame).sort((a, b) => a.used - b.used)[0] : undefined;
    if (old) {
      for (const k of old.keys) if (k) CELLS.delete(k);
      old.keys.fill(null); old.free = old.keys.length;
      old.g.setTransform(1, 0, 0, 1, 0, 0); old.g.clearRect(0, 0, PAGE, PAGE);
      page = old;
    } else page = newPage(tier);
  }
  const slot = page.keys.indexOf(null), [w, h] = cellSize(tier);
  const x = (slot % page.cols) * (w + GUT) + GUT / 2, y = Math.floor(slot / page.cols) * (h + GUT) + GUT / 2, g = page.g;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(x - GUT / 2, y - GUT / 2, w + GUT, h + GUT);
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.setTransform(TIERS[tier].k, 0, 0, TIERS[tier].k, x, y);
  EX.drawExtra(g, { ...opts, detail: TIERS[tier].detail });
  g.restore();
  page.keys[slot] = ck; page.free--; page.dirty = true; page.used = frame;
  const c: Cell = { page, uv: [x / PAGE, 1 - (y + h) / PAGE, (x + w) / PAGE, 1 - y / PAGE] };
  CELLS.set(ck, c);
  return c;
}
/** atlas statistics (pages per tier, cells) for tests / logs */
export const crowdAtlasStats = () => ({ pages: TIERS.map((_, t) => PAGES.filter((p) => p.tier === t).length), cells: CELLS.size });

// ---------------- materials ----------------
const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec4 aCell;   // u0, v0 (bottom), u1, v1 (top); u0 > u1 = mirrored
attribute vec3 aMul;    // per-person multiply (gain x tint)
uniform vec3 uKeyDir;   // world direction toward the key light
varying vec2 vUv;
varying float vU;
varying float vSide;
varying float vFront;
varying vec3 vMul;
void main() {
  vUv = vec2( mix( aCell.x, aCell.z, uv.x ), mix( aCell.y, aCell.w, uv.y ) );
  vU = uv.x;
  vMul = aMul;
  vec3 rt = normalize( instanceMatrix[ 0 ].xyz ), nm = normalize( instanceMatrix[ 2 ].xyz );
  vSide = clamp( dot( uKeyDir, rt ) / 0.35, -1.0, 1.0 );
  vFront = dot( uKeyDir, nm );
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map;
uniform vec3 uTint;
uniform float uGrad;
uniform vec3 uSideTint;
uniform float uGain;
varying vec2 vUv;
varying float vU;
varying float vSide;
varying float vFront;
varying vec3 vMul;
${UNTONE_GLSL}
void main() {
  vec4 tx = texture2D( map, vUv );
  if ( tx.a < 0.03 ) discard;
  vec3 c = tx.rgb * uTint;
  float t = clamp( ( vU - 0.5 ) / 0.2, -1.0, 1.0 ) * vSide;      // +1 = edge facing the key light
  float dark = smoothstep( -0.15, 0.9, -t ) * abs( vSide );
  c *= ( 1.0 - uGrad * 0.15 * dark ) * mix( vec3( 1.0 ), uSideTint, dark * min( uGrad, 1.5 ) * 0.5 );
  c *= 1.0 + 0.04 * smoothstep( 0.0, 0.9, t ) * abs( vSide );
  c *= mix( 0.9, 1.0, smoothstep( -0.4, 0.2, vFront ) ) * uGain * vMul;
  gl_FragColor = vec4( untoneNeutral( c ), tx.a );
  #include <fog_fragment>
}`;
const BLOB_VERT = /* glsl */ `
attribute float aK;
varying vec2 vUv;
varying float vK;
void main() { vUv = uv; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }`;
const BLOB_FRAG = /* glsl */ `
uniform sampler2D map; varying vec2 vUv; varying float vK;
void main() { gl_FragColor = vec4( mix( vec3( 1.0 ), texture2D( map, vUv ).rgb, vK ), 1.0 ); }`;

const BODY = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5 - (CH - SOLE) / CH, 0); return g; })();
const FLAT = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })();
let blobTex: THREE.CanvasTexture | null = null;
const blobTexture = () => { // soft contact pool (same as <Card>): white outside, violet-grey core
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
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere();

type Item = { i: number; d: number; uv: [number, number, number, number]; flip: boolean; x: number; y: number; z: number; w: number; h: number; yaw: number; mul: [number, number, number] };
class Batch {
  mesh: THREE.InstancedMesh; mat: THREE.ShaderMaterial; geo: THREE.BufferGeometry;
  cell: THREE.InstancedBufferAttribute; mul: THREE.InstancedBufferAttribute;
  items: Item[] = []; last = -1; pass = -1; tintK = 0.25;
  constructor(public tex: THREE.Texture, public cap: number, order: number) {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        map: { value: null }, uKeyDir: { value: new THREE.Vector3(0, 1, 0) }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uGrad: { value: 1 }, uSideTint: { value: new THREE.Vector3(0.92, 0.9, 0.98) }, uGain: { value: 1 },
      }]),
    });
    this.mat.uniforms.map.value = tex;
    this.geo = BODY.clone(); // own copy (4 vertices): disposing a batch must not delete buffers other batches use
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.mul = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute("aCell", this.cell);
    this.geo.setAttribute("aMul", this.mul);
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = order;
    this.mesh.count = 0;
    this.mesh.onBeforeRender = (_r, scene) => this.light(scene);
  }
  /** key light of the scene (named "key", else the first directional light) -> direction + colour share */
  private light(scene: THREE.Scene) {
    const u = this.mat.uniforms;
    let key = scene.getObjectByName("key") as THREE.DirectionalLight | undefined;
    if (!key || !key.isDirectionalLight) {
      key = undefined;
      scene.traverse((o) => { if (!key && (o as THREE.DirectionalLight).isDirectionalLight) key = o as THREE.DirectionalLight; });
    }
    if (!key) { (u.uKeyDir.value as THREE.Vector3).set(0, 1, 0); (u.uTint.value as THREE.Vector3).set(1, 1, 1); return; }
    (u.uKeyDir.value as THREE.Vector3).copy(_a.setFromMatrixPosition(key.matrixWorld).sub(_b.setFromMatrixPosition(key.target.matrixWorld)).normalize());
    const c = key.color, l = Math.max(0.05, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b), k = this.tintK;
    const t = _c.set(1 + (c.r / l - 1) * k, 1 + (c.g / l - 1) * k, 1 + (c.b / l - 1) * k);
    const tl = 0.2126 * t.x + 0.7152 * t.y + 0.0722 * t.z;
    (u.uTint.value as THREE.Vector3).copy(t.multiplyScalar(1 / Math.pow(Math.max(tl, 0.2), 0.8)));
  }
  dispose() { this.mat.dispose(); this.geo.dispose(); }
}

class CrowdObj {
  root = new THREE.Group();
  batches = new Map<THREE.Texture, Batch>();
  cap = 0;
  pass = 0; // render passes (React may render one frame twice: items are rebuilt per pass, never appended)
  blob: THREE.InstancedMesh | null = null; blobK: THREE.InstancedBufferAttribute | null = null; blobMat: THREE.ShaderMaterial;
  constructor() {
    this.blobMat = new THREE.ShaderMaterial({
      vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG, uniforms: { map: { value: blobTexture() } },
      transparent: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
  }
  /** (re)allocate for n people: batches keep their textures, capacities grow */
  ensure(n: number) {
    if (n <= this.cap) return;
    this.cap = Math.max(16, Math.ceil(n * 1.25));
    for (const b of this.batches.values()) { this.root.remove(b.mesh); b.dispose(); }
    this.batches.clear();
    if (this.blob) { this.root.remove(this.blob); this.blob.geometry.dispose(); }
    const geo = FLAT.clone();
    this.blobK = new THREE.InstancedBufferAttribute(new Float32Array(this.cap), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aK", this.blobK);
    this.blob = new THREE.InstancedMesh(geo, this.blobMat, this.cap);
    this.blob.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.blob.frustumCulled = false; this.blob.layers.set(NOINK); this.blob.renderOrder = 1; this.blob.count = 0;
    this.root.add(this.blob);
  }
  batch(tex: THREE.Texture, order: number, f: number) {
    let b = this.batches.get(tex);
    if (!b) { b = new Batch(tex, this.cap, order); this.batches.set(tex, b); this.root.add(b.mesh); }
    if (b.pass !== this.pass) { b.pass = this.pass; b.items.length = 0; }
    b.last = f;
    return b;
  }
  dispose() {
    for (const b of this.batches.values()) b.dispose();
    this.batches.clear();
    this.blobMat.dispose(); this.blob?.geometry.dispose();
  }
}

const q2 = (v: number) => Math.round(v * 2) / 2;
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------------- <Crowd> ----------------
export const Crowd: React.FC<CrowdProps> = ({ people, shadow = 0.85, maxNear = 24, gain = 1, tint, cull = true }) => {
  const st = useStage();
  const { camera } = useThree();
  const obj = useMemo(() => new CrowdObj(), []);
  useEffect(() => () => obj.dispose(), [obj]);
  const f = st.f, cam = st.cam, cl = CARD_LOOK[st.look];
  obj.ensure(people.length);
  obj.pass++;
  // view frustum of this frame (the shot applied the camera during render, before its children)
  const pc = camera as THREE.PerspectiveCamera;
  pc.updateMatrixWorld();
  _fr.setFromProjectionMatrix(_pm.multiplyMatrices(pc.projectionMatrix, pc.matrixWorldInverse));
  const gt = tint ? _col.set(tint) : _col.setRGB(1, 1, 1), G: [number, number, number] = [gt.r * gain, gt.g * gain, gt.b * gain];

  // 1. size on screen -> tier; nearest people that want more than the big tier get their own texture
  type Want = { i: number; p: CrowdPerson; k: number; sp: number; d: number; W: number; H: number };
  const wants: Want[] = [];
  people.forEach((p, i) => {
    if (p.hide) return;
    const mpu = extraMpu(p.id, p.height, p.scale ?? 1), W = CW * mpu, H = CH * mpu, [x, y, z] = p.pos;
    if (cull && !_fr.intersectsSphere(_sph.set(_p.set(x, y + H * 0.35, z), H * 0.6))) return;
    const d = Math.hypot(cam.pos[0] - x, cam.pos[1] - (y + H * 0.45), cam.pos[2] - z);
    const sp = screenPx(H, d, cam.fov, st.pxH);
    wants.push({ i, p, k: tierFor(CH, sp), sp, d, W, H });
  });
  const near = new Set(wants.filter((w) => w.k > 1).sort((a, b) => b.sp - a.sp).slice(0, maxNear).map((w) => w.i));

  // 2. look -> texture + uv, grouped into batches
  const used = new Set<Batch>();
  for (const w of wants) {
    const p = w.p, nv = OUTFIT_VARIANTS[p.outfit] ?? 1, v = mod(p.variant ?? p.seed ?? w.i, nv);
    const frame = mod(p.frame ?? 0, POSE_FRAMES[p.pose] ?? 1), expr = p.expr ?? "neutral";
    const look = p.look ? q2(p.look) : 0, blink = p.blink ? q2(p.blink) : 0;
    const colors = { ...EX.variantColors(p.outfit, v), ...(p.colors || {}) };
    const key = `${p.id}|${p.outfit}|${p.pose}|${frame}|${expr}|${v}|${look}|${blink}${p.colors ? "|" + JSON.stringify(p.colors) : ""}`;
    const opts: Record<string, unknown> = { id: p.id, outfit: p.outfit, pose: p.pose, frame, expr, colors };
    if (look) opts.look = look;
    if (blink) opts.blink = blink;
    let tex: THREE.Texture, uv: [number, number, number, number], order: number;
    if (near.has(w.i)) {
      const k = w.k;
      tex = canvasTexture(`extra|${key}`, Math.round(CW * k), Math.round(CH * k), k, f, (g) => EX.drawExtra(g, { ...opts, detail: 1 }));
      uv = [0, 0, 1, 1]; order = 2;
    } else {
      const t = w.k <= 0.25 ? 0 : w.k <= 0.5 ? 1 : 2, c = cellFor(key, t, f, opts);
      tex = c.page.tex; uv = c.uv; order = TIERS[t].order;
    }
    const b = obj.batch(tex, order, f);
    used.add(b);
    const tc = p.tint ? _col.set(p.tint) : _col.setRGB(1, 1, 1), pg = p.gain ?? 1;
    const [x, y, z] = p.pos;
    b.items.push({ i: w.i, d: w.d, uv, flip: !!p.flip, x, y, z, w: w.W, h: w.H, yaw: Math.atan2(cam.pos[0] - x, cam.pos[2] - z) + (p.yaw ?? 0), mul: [tc.r * pg * G[0], tc.g * pg * G[1], tc.b * pg * G[2]] });
  }

  // 3. instances, back to front inside each batch
  for (const b of obj.batches.values()) {
    if (!used.has(b)) { b.mesh.visible = false; b.mesh.count = 0; continue; }
    const it = b.items.sort((a, c) => c.d - a.d), n = Math.min(it.length, b.cap);
    let ox = 0, oy = 0, oz = 0;
    for (const t of it) { ox += t.x; oy += t.y; oz += t.z; }
    ox /= n; oy /= n; oz /= n;
    b.mesh.position.set(ox, oy, oz); // origin at the batch centre: three sorts near batches with <Card>s by it
    const ca = b.cell.array as Float32Array, ma = b.mul.array as Float32Array;
    it.slice(0, n).forEach((t, j) => {
      _q.setFromAxisAngle(_up, t.yaw);
      _m.compose(_p.set(t.x - ox, t.y - oy, t.z - oz), _q, _s.set(t.w, t.h, 1));
      b.mesh.setMatrixAt(j, _m);
      const [u0, v0, u1, v1] = t.uv;
      ca[j * 4] = t.flip ? u1 : u0; ca[j * 4 + 1] = v0; ca[j * 4 + 2] = t.flip ? u0 : u1; ca[j * 4 + 3] = v1;
      ma[j * 3] = t.mul[0]; ma[j * 3 + 1] = t.mul[1]; ma[j * 3 + 2] = t.mul[2];
    });
    b.mesh.count = n; b.mesh.visible = true;
    b.mesh.instanceMatrix.needsUpdate = true; b.cell.needsUpdate = true; b.mul.needsUpdate = true;
    b.mat.uniforms.uGrad.value = cl.grad; b.mat.uniforms.uGain.value = cl.gain; b.tintK = cl.tint;
  }
  // drop batches of textures not used for a while (near textures come and go)
  for (const [tex, b] of obj.batches) if (!used.has(b) && (f - b.last > 45 || b.last > f + 45)) { obj.root.remove(b.mesh); b.dispose(); obj.batches.delete(tex); }
  // atlas pages drawn this frame go up to the GPU
  for (const pg of PAGES) if (pg.dirty) { pg.tex.needsUpdate = true; pg.dirty = false; }

  // 4. contact shadows
  const blob = obj.blob!, bk = obj.blobK!.array as Float32Array;
  let nb = 0;
  if (shadow > 0) for (const w of wants) {
    if (nb >= obj.cap) break;
    const p = w.p, s = shadow * (p.shadow ?? 1);
    if (s <= 0.01) continue;
    const fp = EX.POSE_FOOTPRINT[p.pose] ?? 0.34, bw = Math.max(w.W * fp * 1.15, w.W * 0.3), [x, y, z] = p.pos;
    _q.setFromAxisAngle(_up, Math.atan2(cam.pos[0] - x, cam.pos[2] - z));
    _m.compose(_p.set(x, y + 0.004, z), _q, _s.set(bw, 1, bw * 0.5));
    blob.setMatrixAt(nb, _m); bk[nb] = Math.min(1, s); nb++;
  }
  blob.count = nb; blob.visible = nb > 0;
  blob.instanceMatrix.needsUpdate = true; obj.blobK!.needsUpdate = true;
  return <primitive object={obj.root} dispose={null} />;
};

// ---------------- layout helpers (all deterministic) ----------------
/** 0..1 hash */
export const hash01 = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const jit = (i: number, s: number, a: number) => (hash01(i, s) - 0.5) * 2 * a;

/** a rectangular block of spots: `rows` x `cols` around `center` (rows go away along -z), spacing [dx, dz] m,
 *  random jitter (m) and optional skipped share (0..1) for a less regular look */
export function crowdGrid(o: { center?: V3; rows: number; cols: number; spacing?: [number, number]; jitter?: number; skip?: number; seed?: number }): V3[] {
  const { center = [0, 0, 0], rows, cols, spacing = [0.8, 0.9], jitter = 0.12, skip = 0, seed = 1 } = o, out: V3[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (skip && hash01(i, seed + 9) < skip) continue;
    out.push([center[0] + (c - (cols - 1) / 2) * spacing[0] + jit(i, seed, jitter), center[1], center[2] - (r - (rows - 1) / 2) * spacing[1] + jit(i, seed + 3, jitter)]);
  }
  return out;
}
/** rows of people from `from` to `to` (one row), repeated `rows` times stepping by `step` (e.g. [0, 0.4, -0.9] for
 *  bleachers: up 0.4 m and back 0.9 m per row) */
export function crowdRows(o: { from: V3; to: V3; perRow: number; rows?: number; step?: V3; jitter?: number; seed?: number }): V3[] {
  const { from, to, perRow, rows = 1, step = [0, 0, -0.9], jitter = 0.08, seed = 1 } = o, out: V3[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < perRow; c++) {
    const t = perRow > 1 ? c / (perRow - 1) : 0.5, i = r * perRow + c;
    out.push([from[0] + (to[0] - from[0]) * t + step[0] * r + jit(i, seed, jitter), from[1] + (to[1] - from[1]) * t + step[1] * r, from[2] + (to[2] - from[2]) * t + step[2] * r + jit(i, seed + 5, jitter)]);
  }
  return out;
}
export type StadiumSpot = { pos: V3; row: number; ang: number; r: number };
/** stadium / arena tiers: concentric arcs around `center` (y = field level). Row 0 at radius r0 and height y0, each row
 *  `depth` m further out and `rise` m higher; people every `seat` m along the arc between angles a0..a1 (degrees,
 *  0 = +z side, 90 = +x side); every `aisle`-th seat left empty. ang = the spot's angle in degrees (to move along a row). */
export function stadiumTiers(o: { center?: V3; r0: number; rows: number; depth?: number; rise?: number; y0?: number; seat?: number; a0: number; a1: number; aisle?: number; jitter?: number; seed?: number }): StadiumSpot[] {
  const { center = [0, 0, 0], r0, rows, depth = 0.9, rise = 0.45, y0 = 0.6, seat = 0.7, a0, a1, aisle = 0, jitter = 0.06, seed = 1 } = o, out: StadiumSpot[] = [];
  for (let r = 0; r < rows; r++) {
    const R = r0 + r * depth, n = Math.max(1, Math.floor((Math.abs(a1 - a0) * Math.PI / 180 * R) / seat));
    for (let s = 0; s < n; s++) {
      if (aisle && s % aisle === aisle - 1) continue;
      const i = r * 1000 + s, ang = a0 + (a1 - a0) * ((s + 0.5) / n) + jit(i, seed, jitter * 30 / R), rr = R + jit(i, seed + 2, jitter);
      const a = ang * Math.PI / 180;
      out.push({ pos: [center[0] + Math.sin(a) * rr, center[1] + y0 + r * rise, center[2] + Math.cos(a) * rr], row: r, ang, r: rr });
    }
  }
  return out;
}
/** spot on a stadium arc moved by `dist` m along the row (+ = toward larger angles) */
export const alongArc = (sp: StadiumSpot, dist: number, center: V3 = [0, 0, 0]): V3 => {
  const a = (sp.ang * Math.PI) / 180 + dist / sp.r;
  return [center[0] + Math.sin(a) * sp.r, sp.pos[1], center[2] + Math.cos(a) * sp.r];
};
/** people for spots: ids / outfits / poses / exprs are picked per spot (deterministic by seed); `base` is copied in */
export function populate(spots: V3[], o: { ids?: ExtraId[]; outfits?: Outfit[]; poses?: ExtraPose[]; exprs?: ExtraExpr[]; seed?: number; base?: Partial<CrowdPerson> } = {}): CrowdPerson[] {
  const { ids = EXTRA_IDS, outfits = ["casual"], poses = ["stand"], exprs = ["neutral"], seed = 1, base = {} } = o;
  const pick = <T,>(L: T[], i: number, s: number) => L[Math.floor(hash01(i, seed + s) * L.length) % L.length];
  return spots.map((pos, i) => ({ id: pick(ids, i, 1), outfit: pick(outfits, i, 2), pose: pick(poses, i, 3), expr: pick(exprs, i, 4), seed: Math.floor(hash01(i, seed + 5) * 97), ...base, pos }));
}
/** looping pose frame at video frame f: each frame held `hold` video frames, `phase` offsets it (in video frames) */
export const cycleFrame = (f: number, frames: number, hold = 4, phase = 0) => mod(Math.floor((f + phase) / hold), frames);
