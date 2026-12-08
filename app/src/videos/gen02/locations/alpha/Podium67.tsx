// Piece 5: "'Six seven.'" The blocky press room: navy curtain, our eagle emblem on the wall, two draped stars-and-stripes
// flags, a wooden podium with the emblem plaque and two mics; Gen Alpha (the <Card>) behind it doing the 6-7 gesture
// (poses podium67a / podium67b alternating every 4 f when the style has them, else "cheer"); blocky reporters in the
// foreground with camera flashes. <SixSeven> slams a giant hand-brushed "6" then "7" over the whole frame
// (camera-attached, NOINK), <SixSevenOverlay> is the same as a DOM overlay (outside the grade / DOF).
// <Podium67 t/>: t = local frame; PODIUM.sixAt = gesture start. Podium front centre at the origin (+z = toward the press).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img } from "remotion";
import { useStage } from "../../../../engine/context";
import { Card } from "../../../../engine/cast";
import { LookRig } from "../../../../engine/rig";
import type { RigProps } from "../../../../engine/rig";
import { camQuat } from "../../../../engine/camera";
import type { CamKey, Kick } from "../../../../engine/camera";
import { BR, HIDDEN, TX, Xf, glowMat, hash, liveMesh, mat, paintTex, pose67, screenMat, vox, wob } from "./common";
import type { V3 } from "./common";
import { drawEagle, eagleTex, flagTex, glowTex, sixSevenTex } from "./art";
import { Citizens, citizensAt, idlePose } from "./citizens";
import type { Citizen, CitPose } from "./citizens";

/** local timeline: the gesture starts at sixAt; the "6" slams at six, the "7" at seven */
export const PODIUM = { sixAt: 10, six: 12, seven: 20, done: 90 };
export const PODIUM_ALPHA: V3 = [0, 0, -0.5];
export const PODIUM_STEP = 0.3;   // the kid stands on a hidden step behind the podium
export const podiumKicks = (start: number, six = PODIUM.six, seven = PODIUM.seven): Kick[] => [[start + six, 1.6], [start + seven, 1.8]];
export const podiumCams = {
  /** medium on the kid at the podium, from the press row height, slow push (the reporters' heads blurred in front) */
  medium: (start: number): CamKey[] => [{ f: start, pos: [0.35, 1.5, 4.2], look: [0, 1.45, -0.4], fov: 36, push: 0.25 }],
  /** close: head, hands and the emblem plaque */
  close: (start: number): CamKey[] => [{ f: start, pos: [0.15, 1.5, 2.2], look: [0, 1.42, -0.4], fov: 38, push: 0.35 }],
};
export const PODIUM_RIG: Partial<RigProps> = { keyColor: "#fff1dc", keyI: 2.4, az: 150, el: 38, sky: "#dfe6ff", ground: "#2a3050", fillI: 0.9, bg: "#16224f", fog: undefined, envI: 0.3, shadowSize: 5, target: [0, 1, -0.5] };
export const PodiumRig: React.FC<Partial<RigProps>> = (p) => <LookRig look="game" {...PODIUM_RIG} {...p} />;

/** curtain: navy cloth with brush folds */
const curtainTex = () => {
  const t = paintTex("a-curtain", 512, 512, (g) => {
    g.fillStyle = "#1f3270"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9; i++) {
      BR.stroke(g, [[i * 60 + 10, -10], [i * 60 + 18, 256], [i * 60 + 8, 522]], { w: 30, seed: 20 + i, color: "#2a428c", taper: [0, 0] });
      BR.stroke(g, [[i * 60 + 44, -10], [i * 60 + 50, 256], [i * 60 + 42, 522]], { w: 12, seed: 40 + i, color: "#16245a", taper: [0, 0] });
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); t.needsUpdate = true;
  return t;
};
const plaqueTex = () => paintTex("a-plaque", 512, 512, (g) => { g.clearRect(0, 0, 512, 512); drawEagle(g, 256, 256, 244, 15); });

export const PressRoom: React.FC<{ t: number }> = ({ t }) => {
  const o = useMemo(() => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, r: [number, number, number] = [0, 0, 0]) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(...r); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
    // floor, curtain wall, side walls
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), mat(TX.fleck(), { roughness: 0.95, color: "#2b3a78" })); carpet.position.set(0, 0, 2); carpet.receiveShadow = true; g.add(carpet);
    const stage = add(vox(4.4, 0.18, 2.4, 0.04, null, 1), mat(TX.woodBlock(), { roughness: 0.7, color: "#a87446" }), 0, 0.09, -0.9);
    const curt = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.2), new THREE.MeshStandardMaterial({ map: curtainTex(), roughness: 0.95 })); curt.position.set(0, 2.6, -2.2); curt.receiveShadow = true; g.add(curt);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.2), new THREE.MeshStandardMaterial({ map: curtainTex(), roughness: 0.95, color: "#b8c2e8" })); w.position.set(s * 4.6, 2.6, 2.2); w.rotation.y = -s * Math.PI / 2; g.add(w); }
    // the eagle emblem on the wall
    const em = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), screenMat(eagleTex(), 1.0, { transparent: true })); em.position.set(0, 2.75, -2.17); g.add(em);
    // podium: body, inset front, slanted top, plaque, mics
    const wood = mat(TX.woodBlock(), { roughness: 0.6, color: "#b0784a" }), woodD = mat(TX.woodBlock(), { roughness: 0.65, color: "#7a4e2c" });
    add(vox(1.05, 0.8, 0.62, 0.05, null, 2), wood, 0, 0.18 + 0.4, 0);
    add(vox(0.85, 0.62, 0.04, 0.02, null, 1), woodD, 0, 0.18 + 0.41, 0.31);
    add(vox(1.18, 0.07, 0.74, 0.03, null, 1), wood, 0, 0.18 + 0.83, -0.02, [-0.12, 0, 0]);
    add(vox(0.7, PODIUM_STEP, 0.5, 0.03, null, 1), woodD, 0, 0.18 + PODIUM_STEP / 2, PODIUM_ALPHA[2]);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54), screenMat(plaqueTex(), 1.0, { transparent: true })); pl.position.set(0, 0.18 + 0.43, 0.335); g.add(pl);
    const metal = mat(null, { roughness: 0.35, metalness: 0.6, color: "#2b2d33" });
    for (const s of [-1, 1]) {
      add(vox(0.03, 0.3, 0.03, 0.01, null, 1), metal, s * 0.3, 0.18 + 0.98, -0.1, [-0.5, 0, -s * 0.35]);
      add(vox(0.08, 0.11, 0.08, 0.03, null, 1), mat(TX.fleck(), { roughness: 0.9, color: "#222226" }), s * 0.36, 0.18 + 1.11, -0.2);
    }
    // flag poles with gold caps
    const poleM = mat(null, { roughness: 0.4, metalness: 0.5, color: "#d9b25a" });
    for (const s of [-1, 1]) { add(vox(1.05, 0.05, 0.05, 0.02, null, 1), poleM, s * 1.25, 2.9, -1.5); add(vox(0.07, 2.9, 0.07, 0.02, null, 1), poleM, s * 1.75, 1.45, -1.55); add(vox(0.14, 0.2, 0.14, 0.04, null, 1), poleM, s * 1.75, 3.0, -1.55); add(vox(0.4, 0.06, 0.4, 0.02, null, 1), poleM, s * 1.75, 0.21, -1.55); }
    // spot lights over the stage
    const L1 = new THREE.PointLight("#fff1dc", 18, 9, 1.4); L1.position.set(1.6, 3.6, 2.4); g.add(L1);
    const L2 = new THREE.PointLight("#cfe0ff", 8, 8, 1.4); L2.position.set(-2.2, 3.0, 1.2); g.add(L2);
    void stage;
    return g;
  }, []);
  void t;
  return <primitive object={o} dispose={null} />;
};

/** the two flags beside the podium, hung vertically from a crossbar on the pole (union at the top left), cloth folds */
const PressFlags: React.FC<{ t: number }> = ({ t }) => {
  const o = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.85 });
    return [-1, 1].map(() => {
      const geo = new THREE.PlaneGeometry(1, 1, 16, 10), uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) { const px = uv.getX(i), py = uv.getY(i); uv.setXY(i, 1 - py, 1 - px); }   // texture turned: hoist at the top
      const me = new THREE.Mesh(geo, m); me.castShadow = true; return me;
    });
  }, []);
  o.forEach((me, k) => {
    const s = k ? 1 : -1, P = me.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) {
      const col = i % 17, row = Math.floor(i / 17), u = col / 16, v = 1 - row / 10;      // u: left -> right, v: bottom -> top
      const W = 0.95, Hh = 1.5, x0 = s < 0 ? -1.7 : 0.75;                                   // spans x0 .. x0 + W (inner side of the pole)
      const fold = 0.07 * Math.sin(u * 15 + k * 2) * (0.4 + 0.6 * (1 - v)) + 0.012 * Math.sin(t * 0.08 + u * 5 + k);
      P.setXYZ(i, x0 + u * W - fold * 0.25, 2.88 - (1 - v) * Hh, -1.5 + fold);
    }
    P.needsUpdate = true; me.geometry.computeVertexNormals(); me.geometry.computeBoundingSphere();
  });
  return <group>{o.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</group>;
};

/** foreground press row: backs of blocky reporters, some with cameras up, flashes popping */
const Reporters: React.FC<{ t: number; f: number; z?: number }> = ({ t, f, z = 2.8 }) => {
  const people = useMemo(() => citizensAt([[-1.25, z, Math.PI + 0.1], [-0.45, z + 0.35, Math.PI], [0.95, z + 0.1, Math.PI - 0.12], [1.75, z + 0.6, Math.PI - 0.2], [-2.1, z + 0.5, Math.PI + 0.2]], 83, 0), [z]);
  const o = useMemo(() => {
    const cams = liveMesh(vox(0.26, 0.2, 0.18, 0.03, null, 1), mat(null, { roughness: 0.5, metalness: 0.3, color: "#1d1f24" }), people.length);
    const lens = liveMesh(vox(0.12, 0.12, 0.14, 0.04, null, 1), mat(null, { roughness: 0.2, metalness: 0.5, color: "#30343c" }), people.length);
    const fl = liveMesh(new THREE.PlaneGeometry(1, 1), glowMat(glowTex(), 4, 4, 4.4), people.length, { cast: false, receive: false, noink: true });
    fl.renderOrder = 6;
    const L = new THREE.PointLight("#ffffff", 0, 8, 1.2);
    return { cams, lens, fl, L };
  }, [people]);
  const X = useMemo(() => new Xf(), []), q = useMemo(() => new THREE.Quaternion(), []);
  const st = useStage(); camQuat(st.cam, q);
  const shooter = (i: number) => i % 2 === 0;
  const flashAt = (i: number) => { const per = 9 + Math.floor(hash(i, 4) * 8), ph = Math.floor(hash(i, 5) * per); return (t + ph) % per; };
  let flash = 0;
  people.forEach((a, i) => {
    if (!shooter(i)) { o.cams.setMatrixAt(i, HIDDEN); o.lens.setMatrixAt(i, HIDDEN); o.fl.setMatrixAt(i, HIDDEN); return; }
    X.ident().T(a.x, a.y, a.z).Ry(a.yaw).S(a.s).T(0, 1.18, 0.5);
    o.cams.setMatrixAt(i, X.m); X.T(0, 0, 0.14); o.lens.setMatrixAt(i, X.m);
    const fa = flashAt(i);
    if (fa < 2) { const p = new THREE.Vector3().setFromMatrixPosition(X.m); X.ident().T(p.x, p.y, p.z).Q(q).S(fa ? 0.5 : 1.1); o.fl.setMatrixAt(i, X.m); flash = Math.max(flash, fa ? 0.4 : 1); o.L.position.copy(p); }
    else o.fl.setMatrixAt(i, HIDDEN);
  });
  o.cams.instanceMatrix.needsUpdate = true; o.lens.instanceMatrix.needsUpdate = true; o.fl.instanceMatrix.needsUpdate = true;
  o.L.intensity = 16 * flash;
  const pose = (a: Citizen, i: number): CitPose => shooter(i) ? { aL: [-1.85, -0.3], aR: [-1.85, -0.3] } : idlePose(a, f);
  return <group><Citizens people={people} pose={pose} /><primitive object={o.cams} dispose={null} /><primitive object={o.lens} dispose={null} /><primitive object={o.fl} dispose={null} /><primitive object={o.L} dispose={null} /></group>;
};

export type Podium67Props = { t: number; sixAt?: number; expr?: string; press?: boolean; every?: number };
export const Podium67: React.FC<Podium67Props> = ({ t, sixAt = PODIUM.sixAt, expr, press = true, every = 4 }) => {
  const st = useStage();
  const pose = pose67(t, sixAt, every, "default");
  const ex = expr ?? (t >= sixAt ? "laugh" : "smug");
  return (
    <group>
      <PressRoom t={t} />
      <PressFlags t={t} />
      <Card gen="alpha" pos={[PODIUM_ALPHA[0], 0.18 + PODIUM_STEP, PODIUM_ALPHA[2]]} pose={pose} expr={ex} shadow={0.6} />
      {press ? <Reporters t={t} f={st.f} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- the "6 7"
/** scale / turn / opacity of a slammed digit at local frame t (slam at `at`) */
export function slamAt(t: number, at: number) {
  if (t < at) return { k: 0, rot: 0, a: 0 };
  const u = (t - at) / 4;
  const k = u < 1 ? 1 + 2.4 * (1 - u) ** 2 : 1 + 0.07 * wob((t - at - 4) / 7, 1.4, 1.1);
  return { k, rot: u < 1 ? 0.22 * (1 - u) * (hash(at, 3) < 0.5 ? -1 : 1) : 0, a: Math.min(1, (t - at + 1) / 2) };
}
/** where each digit sits in the 9:16 frame: centre (fractions of the frame width / height from the centre, + = right /
 *  up) and height (fraction of the frame height) of its 900 x 1000 card */
export const SIX_LAYOUT = { "6": { x: -0.13, y: 0.22, h: 0.58 }, "7": { x: 0.13, y: -0.24, h: 0.58 } };
/** in-world (camera-attached) "6" over "7", stacked to fill the vertical frame; draws over everything (depthTest off,
 *  NOINK). Use with dof blur 0 on these frames (the lens blur reads the scene depth behind it). */
export const SixSeven: React.FC<{ t: number; six?: number; seven?: number; scale?: number; dist?: number; pulse?: number }> = ({ t, six = PODIUM.six, seven = PODIUM.seven, scale = 1, dist = 0.6, pulse = 4 }) => {
  const st = useStage();
  const o = useMemo(() => (["6", "7"] as const).map((d) => {
    const m = screenMat(sixSevenTex(d), 1.0, { transparent: true, depthWrite: false });
    m.depthTest = false;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); me.renderOrder = 50; me.frustumCulled = false;
    me.layers.set(3);
    return me;
  }), []);
  const q = camQuat(st.cam, new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const Hf = 2 * dist * Math.tan((st.cam.fov * Math.PI) / 360), Wf = (Hf * 1080) / 1920;
  const beat = t >= seven + 4 ? 1 + 0.03 * (Math.floor((t - seven) / pulse) % 2) : 1;
  o.forEach((me, i) => {
    const L = SIX_LAYOUT[i ? "7" : "6"], s = slamAt(t, i ? seven : six), h = L.h * Hf * scale * s.k * beat;
    me.visible = s.a > 0;
    me.position.set(st.cam.pos[0], st.cam.pos[1], st.cam.pos[2]).addScaledVector(fwd, dist).addScaledVector(rt, L.x * Wf).addScaledVector(up, L.y * Hf);
    me.quaternion.copy(q); me.rotateZ(s.rot);
    me.scale.set(h * 0.9, h, 1);
    (me.material as THREE.ShaderMaterial).uniforms.uOpacity.value = s.a;
  });
  return <group>{o.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</group>;
};
/** the same "6 7" as a DOM overlay (shot.overlay): pass the shot's local frame */
export const SixSevenOverlay: React.FC<{ t: number; six?: number; seven?: number; scale?: number }> = ({ t, six = PODIUM.six, seven = PODIUM.seven, scale = 1 }) => {
  const src = useMemo(() => ({ "6": (sixSevenTex("6").image as HTMLCanvasElement).toDataURL(), "7": (sixSevenTex("7").image as HTMLCanvasElement).toDataURL() }), []);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {(["6", "7"] as const).map((d, i) => {
        const s = slamAt(t, i ? seven : six), L = SIX_LAYOUT[d];
        if (s.a <= 0) return null;
        const h = 1920 * L.h * scale, w = h * 0.9;
        return <Img key={d} src={src[d]} style={{ position: "absolute", width: w, height: h, left: 540 + L.x * 1080 - w / 2, top: 960 - L.y * 1920 - h / 2, opacity: s.a, transform: `scale(${s.k}) rotate(${s.rot}rad)` }} />;
      })}
    </AbsoluteFill>
  );
};
