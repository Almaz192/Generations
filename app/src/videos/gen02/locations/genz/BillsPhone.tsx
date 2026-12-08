// Video 02, Gen Z world: the bills as social posts, in 3D.
//   <BillsPhone t posts={[budget, concert]} pos rot />  her phone in her hand (the video-01 phone: pink case, glass,
//        camera bump, holding-hand cards) with our feed on the screen: both posts stacked, each on its own beats.
//   <BillPost {...spec} t pos rot? size />               one post as a floating card in the world (camera-facing by
//        default): the brief's API for a "floating UI" variant; the stamp may overhang the card.
//   <Confetti3D origin t from />                          brush-paper confetti bursting out of a point (NOINK).
// Phone geometry, hand textures and the screen shader come from gen01/locations/PhoneScreens (imported, not edited).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { NOINK } from "../../../../engine/ink";
import { NOINK_L, cardMat, useDrawTexture, worldCard } from "./tex";
import { camQuat } from "../../../../engine/camera";
import type { V3 } from "../../../../engine/camera";
import { untone } from "../../../../engine/tone";
import { PHONE, PHONE_DH, PHONE_DW, LiveHearts, makeScreenMaterial, roundRectPlane, roundRectShape, useScreenRes } from "../../../gen01/locations/PhoneScreens";
import { CASE_PINK, HOLD, drawHoldBack, drawHoldFront, hash, pop } from "../../../gen01/locations/genz/draw";
import { paintTex } from "../../../gen01/paint";
import { BillPostSpec, POST_H, POST_W, billBeats, billLikes, drawBillPost, drawFeed, feedSettle, FeedOpts } from "./bills";
import { B, GZ } from "./draw2";

// ---------------------------------------------------------------- phone geometry (video-01 sizes)
let GEO: ReturnType<typeof makeGeo> | null = null;
function makeGeo() {
  const bv = 0.0016, body = new THREE.ExtrudeGeometry(roundRectShape(PHONE.w - bv * 2, PHONE.h - bv * 2, PHONE.r - bv), { depth: PHONE.d - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 10 });
  body.translate(0, 0, -(PHONE.d - bv * 2) / 2);
  const hm = PHONE.w / HOLD.phone[2];
  const hold = new THREE.PlaneGeometry(HOLD.w * hm, HOLD.h * hm);
  hold.translate(-((HOLD.phone[0] + HOLD.phone[2] / 2) / HOLD.w - 0.5) * HOLD.w * hm, -(0.5 - (HOLD.phone[1] + HOLD.phone[3] / 2) / HOLD.h) * HOLD.h * hm, 0);
  return {
    body,
    glass: roundRectPlane(PHONE.w - 0.0011, PHONE.h - 0.0011, PHONE.r - 0.0006),
    screen: roundRectPlane(PHONE.sw, PHONE.sh, PHONE.sr),
    bump: new THREE.BoxGeometry(0.031, 0.031, 0.0016),
    lens: new THREE.CylinderGeometry(0.0058, 0.0062, 0.0024, 24).rotateX(Math.PI / 2),
    button: new THREE.BoxGeometry(0.0012, 0.016, 0.0035),
    hold,
  };
}
const geo = () => (GEO ??= makeGeo());
const holdBackTex = () => paintTex("genz-hold-back", HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawHoldBack(g); });
const holdFrontTex = () => paintTex("genz-hold-front", HOLD.w * 2, HOLD.h * 2, (g) => { g.scale(2, 2); drawHoldFront(g); });

/** screen-local design point (390 x 844, y down) -> phone-local metres (screen plane) */
export const feedToPhone = (x: number, y: number, z = PHONE.d / 2 + 0.001): V3 => [(x / PHONE_DW - 0.5) * PHONE.sw, (0.5 - y / PHONE_DH) * PHONE.sh, z];

// ---------------------------------------------------------------- <BillsPhone>
export type BillsPhoneProps = {
  t: number;                    // local frame (each post's beats are in this clock)
  posts: BillPostSpec[];        // [top, bottom]
  pos?: V3; rot?: V3; scale?: number;
  hand?: boolean;               // her holding hand (default true)
  handTint?: string;
  gain?: number;                // screen brightness
  feed?: FeedOpts;
  confetti3d?: boolean;         // paper confetti bursting out of the phone when a post passes (default true)
  hearts3d?: boolean;           // hearts rising out of the phone while a passed post rockets (default true)
};
export const BillsPhone: React.FC<BillsPhoneProps> = ({ t, posts, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, hand = true, handTint = "#f4ecf2", gain = 1, feed, confetti3d = true, hearts3d = true }) => {
  const G = geo();
  const mats = useMemo(() => ({
    case: new THREE.MeshStandardMaterial({ color: CASE_PINK, roughness: 0.42, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ color: "#07070b", roughness: 0.16, metalness: 0 }),
    sheen: new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.22, metalness: 0, specularIntensity: 0.45, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    screen: makeScreenMaterial(),
    bump: new THREE.MeshStandardMaterial({ color: "#e57ea2", roughness: 0.25, metalness: 0 }),
    lens: new THREE.MeshStandardMaterial({ color: "#050507", roughness: 0.1, metalness: 0.2 }),
    back: worldCard(holdBackTex(), handTint),
    front: worldCard(holdFrontTex(), handTint),
  }), [handTint]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const root = useMemo(() => new THREE.Group(), []);
  root.position.set(...pos); root.rotation.set(rot[0], rot[1], rot[2]); root.scale.setScalar(scale);
  root.updateMatrixWorld();
  const wp = useMemo(() => new THREE.Vector3(), []);
  root.getWorldPosition(wp);
  const k = useScreenRes(wp, PHONE.sh * scale, PHONE_DH);
  const tex = useDrawTexture(PHONE_DW, PHONE_DH);
  const tq = Math.min(Math.max(0, Math.floor(t)), feedSettle(posts));
  mats.screen.uniforms.map.value = tex.update(`${tq}|${JSON.stringify(posts)}|${JSON.stringify(feed ?? {})}`, k, (g) => drawFeed(g, tq, PHONE_DW, PHONE_DH, posts, feed));
  mats.screen.uniforms.uGain.value = gain;
  const z0 = PHONE.d / 2;
  // world points for the 3D extras: the heart of each passed post
  const extras = posts.slice(0, 2).map((p, i) => {
    if (p.state !== "passed") return null;
    const L = billLikes(p, t), b = billBeats(p);
    const y = (i ? 476 : 148) + 240 * ((PHONE_DW - 28) / POST_W);
    const local = new THREE.Vector3(...feedToPhone(14 + 30 * ((PHONE_DW - 28) / POST_W), y, z0 + 0.004));
    const w = local.applyMatrix4(root.matrixWorld);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(root.matrixWorld);
    return { key: i, origin: [w.x, w.y, w.z] as V3, dir: [n.x, n.y, n.z] as V3, from: L.passAt, rise: b.count };
  }).filter(Boolean) as { key: number; origin: V3; dir: V3; from: number; rise: number }[];
  return (
    <>
      <primitive object={root} dispose={null}>
        <mesh geometry={G.body} material={mats.case} castShadow receiveShadow />
        <mesh geometry={G.glass} material={mats.glass} position-z={z0 + 0.00005} />
        <mesh geometry={G.screen} material={mats.screen} position-z={z0 + 0.0002} />
        <mesh geometry={G.glass} material={mats.sheen} position-z={z0 + 0.0004} renderOrder={4} layers={NOINK_L} />
        <group position={[-0.0165, 0.0565, -z0 - 0.0008]}>
          <mesh geometry={G.bump} material={mats.bump} castShadow />
          {[[0.0068, 0.0068], [-0.0068, -0.0068], [0.0068, -0.0068]].map(([x, y], i) => <mesh key={i} geometry={G.lens} material={mats.lens} position={[x, y, -0.0012]} />)}
        </group>
        <mesh geometry={G.button} material={mats.case} position={[PHONE.w / 2 + 0.0004, 0.03, 0]} />
        <mesh geometry={G.button} material={mats.case} position={[-PHONE.w / 2 - 0.0004, 0.036, 0]} />
        {hand ? <mesh geometry={G.hold} material={mats.back} position-z={-z0 - 0.0035} renderOrder={1} /> : null}
        {hand ? <mesh geometry={G.hold} material={mats.front} position-z={z0 + 0.0025} renderOrder={5} /> : null}
      </primitive>
      {extras.map((e) => (
        <group key={e.key}>
          {confetti3d ? <Confetti3D origin={e.origin} dir={e.dir} t={t} from={e.from - 1} n={70} size={0.0042 * scale} speed={0.0034 * scale} gravity={0.00012 * scale} seed={11 + e.key} /> : null}
          {hearts3d && t >= e.rise + 8 ? <LiveHearts origin={e.origin} t={t} from={e.rise + 8} every={3} life={26} size={0.0065 * scale} rise={0.0013 * scale} spread={0.012 * scale} dir={[e.dir[0] * 0.3 - 0.3, 0, e.dir[2] * 0.3]} seed={5 + e.key} /> : null}
        </group>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- confetti (3D, paper pieces)
const CONF_COLS = [GZ.pink, GZ.gold, GZ.mint, GZ.lav, "#4fc3ff", "#ff8a3d", "#ffffff"];
const confettiTex = () => paintTex("gz02-confetti-piece", 64, 40, (g) => {
  B.fill(g, B.wobble([[4, 5], [60, 3], [61, 35], [3, 37]], 1.2, 3), "#ffffff");
});
export type Confetti3DProps = { origin: V3; dir?: V3; t: number; from: number; n?: number; size?: number; speed?: number; gravity?: number; spread?: number; life?: number; seed?: number };
/** a burst of `n` paper pieces from `origin` at local frame `from`, flung around `dir` (world), falling and flipping */
export const Confetti3D: React.FC<Confetti3DProps> = ({ origin, dir = [0, 0, 1], t, from, n = 90, size = 0.04, speed = 0.024, gravity = 0.0009, spread = 1, life = 60, seed = 3 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.62), new THREE.MeshBasicMaterial({ map: confettiTex(), alphaTest: 0.5, side: THREE.DoubleSide }), n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) m.setColorAt(i, untone(CONF_COLS[i % CONF_COLS.length], c));
    m.frustumCulled = false;
    m.layers.set(NOINK);
    return m;
  }, [n]);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }, [mesh]);
  // matrices for this frame, written while rendering
  const age = t - from, D = new THREE.Vector3(...dir).normalize(), up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(D, up); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
  const up2 = new THREE.Vector3().crossVectors(side, D).normalize();
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (age < 0 || age > life) { mx.makeScale(0, 0, 0); mesh.setMatrixAt(i, mx); continue; }
    const a = (hash(i, seed) - 0.5) * Math.PI * 1.6 * spread, b = (hash(i, seed + 1) - 0.35) * Math.PI * 0.9 * spread;
    const v = speed * (0.55 + 0.9 * hash(i, seed + 2)), drag = (1 - Math.exp(-age * 0.09)) / 0.09;
    const vel = D.clone().multiplyScalar(Math.cos(a) * Math.cos(b)).addScaledVector(side, Math.sin(a) * Math.cos(b)).addScaledVector(up2, Math.sin(b) + 0.35);
    p.set(...origin).addScaledVector(vel, v * drag);
    p.y -= gravity * age * age * 0.5 * 0.7;
    p.x += Math.sin(age * 0.2 + i) * size * 0.4;
    e.set(age * (0.15 + 0.25 * hash(i, seed + 3)) + i, age * (0.2 + 0.3 * hash(i, seed + 4)) + i * 2, i);
    q.setFromEuler(e);
    const k = size * (0.6 + 0.7 * hash(i, seed + 5)) * Math.min(1, (age + 1) / 3) * (age > life - 10 ? (life - age) / 10 : 1);
    s.set(k, k, k);
    mx.compose(p, q, s);
    mesh.setMatrixAt(i, mx);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} dispose={null} />;
};

// ---------------------------------------------------------------- <BillPost>: one post as a floating card
const PAD = 70; // room around the post for the stamp overhang and the pop
export type BillPostProps = BillPostSpec & {
  t: number;
  pos: V3;                  // card centre (world)
  size?: number;            // card height in metres (the post itself, without the margin); default 0.6
  rot?: V3;                 // fixed orientation (Euler XYZ); default: faces the camera
  tilt?: number;            // in-plane tilt in radians when facing the camera
  bob?: number;             // gentle float amplitude in metres (default 0.01)
  confetti3d?: boolean;     // paper confetti out of the card when it passes (default true)
};
/** the brief's <BillPost title likes state t/>: a floating post card in the world; pops in at beats.in */
export const BillPost: React.FC<BillPostProps> = ({ t, pos, size = 0.6, rot, tilt = 0, bob = 0.01, confetti3d = true, ...spec }) => {
  const st = useStage();
  const DW = POST_W + PAD * 2, DH = POST_H + PAD * 2;
  const mat = useMemo(() => cardMat(new THREE.Texture()), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const geoP = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const tex = useDrawTexture(DW, DH);
  const mpu = size / POST_H, b = billBeats(spec), L = billLikes(spec, t);
  const p = new THREE.Vector3(pos[0], pos[1] + Math.sin(t * 0.07 + (spec.seed ?? 0)) * bob, pos[2]);
  const k = useScreenRes(p, DH * mpu, DH, 2.5);
  const tq = Math.max(0, Math.min(Math.floor(t), Math.max(b.stamp + 8, L.passAt + (spec.state === "passed" ? 60 : 0))));
  mat.uniforms.map.value = tex.update(`${tq}|${JSON.stringify(spec)}`, k, (g) => drawBillPost(g, PAD, PAD, POST_W, spec, tq, { confetti: true }));
  const sc = Math.max(0.001, pop((t - b.in) / 8));
  const q = useMemo(() => new THREE.Quaternion(), []);
  if (rot) q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])); else { camQuat(st.cam, q); if (tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt)); }
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const heart = new THREE.Vector3((PAD + 30 - DW / 2) * mpu, (DH / 2 - (PAD + 240)) * mpu, 0.01).applyQuaternion(q).add(p);
  return (
    <>
      <mesh geometry={geoP} material={mat} position={p} quaternion={q} scale={[DW * mpu * sc, DH * mpu * sc, 1]} renderOrder={3} layers={NOINK_L} visible={t >= b.in} />
      {confetti3d && spec.state === "passed" ? <Confetti3D origin={[heart.x, heart.y, heart.z]} dir={[n.x, n.y, n.z]} t={t} from={L.passAt - 1} size={size * 0.05} speed={size * 0.03} gravity={size * 0.0012} seed={7} /> : null}
    </>
  );
};
