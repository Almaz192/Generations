// Piece 1: "Robux is the national currency". A green dollar bill (generic, brush-drawn, no portrait) floats and flutters
// in the night plaza, then spins up, squashes thin inside a swirl of sparkles, flashes and pops out as a big gold game
// coin (our own: a green block-buck cube with $, stars round the rim) that spins down to a slow showcase turn.
// <BillToCoin t pos/>: t = local frame (0 = bill visible), timing in BILL. Coin radius 0.8 m, centre at pos.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { camQuat } from "../../../../engine/camera";
import type { CamKey, Kick } from "../../../../engine/camera";
import { Twinkles } from "../../../gen01/locations/blockworld/coins";
import { HIDDEN, TX, Xf, backOut, glowMat, liveMesh, ramp, smooth } from "./common";
import type { V3 } from "./common";
import { billTex, coinEdgeTex, coinFaceTex, glowTex } from "./art";

/** local-frame timeline */
export const BILL = { spin0: 18, pop: 30, settle: 52, done: 80 };
export const billKicks = (start: number): Kick[] => [[start + BILL.pop, 1.0]];
/** suggested camera (absolute frames): slow push on the bill, a small lift as the coin pops */
export const billCam = (start: number, pos: V3 = [0, 1.7, 0]): CamKey[] => [
  { f: start, pos: [pos[0] + 0.7, pos[1] - 0.35, pos[2] + 4.8], look: [pos[0], pos[1] + 0.1, pos[2]], fov: 38, push: 0.22 },
  { f: start + BILL.pop - 2, dur: 20, pos: [pos[0] + 0.35, pos[1] - 0.2, pos[2] + 4.1], look: [pos[0], pos[1] + 0.15, pos[2]], fov: 40, push: 0.15 },
];

const BW = 1.4, BH = BW * (220 / 512), R = 0.66, TH = 0.15;

export const BillToCoin: React.FC<{ t: number; pos?: V3; scale?: number; light?: boolean }> = ({ t, pos = [0, 1.7, 0], scale = 1, light = true }) => {
  const st = useStage();
  const o = useMemo(() => {
    const bill = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH, 18, 4), new THREE.MeshStandardMaterial({ map: billTex(), side: THREE.DoubleSide, roughness: 0.8, emissive: "#ffffff", emissiveMap: billTex(), emissiveIntensity: 0.45 }));
    bill.castShadow = true;
    const face = new THREE.MeshStandardMaterial({ map: coinFaceTex(), metalness: 0.45, roughness: 0.34, emissive: "#ffb31a", emissiveMap: coinFaceTex(), emissiveIntensity: 0.55 });
    const edge = new THREE.MeshStandardMaterial({ map: coinEdgeTex(), metalness: 0.45, roughness: 0.36, emissive: "#ffb31a", emissiveIntensity: 0.5 });
    const cg = new THREE.CylinderGeometry(R, R, TH, 64, 1); cg.rotateX(Math.PI / 2);
    const coin = new THREE.Mesh(cg, [edge, face, face]); coin.castShadow = true;
    const sp = liveMesh(new THREE.PlaneGeometry(1, 1), glowMat(TX.sparkleTex(), 3.6, 3.1, 1.9), 24, { cast: false, receive: false, noink: true });
    sp.renderOrder = 5;
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat(glowTex(), 3.0, 2.7, 1.8)); flash.renderOrder = 6;
    flash.layers.set(3);
    const lamp = new THREE.PointLight("#ffc45a", 0, 7, 1.5);
    return { bill, coin, sp, flash, lamp };
  }, []);
  const X = useMemo(() => new Xf(), []), q = useMemo(() => new THREE.Quaternion(), []);
  camQuat(st.cam, q);
  const [px, py, pz] = pos;

  // ---- the bill: float + flutter, then spin-up and squash
  const showBill = t < BILL.pop;
  o.bill.visible = showBill;
  if (showBill) {
    const u = ramp(t, BILL.spin0, BILL.pop), spin = 2 * Math.PI * 2.2 * u * u;
    const P = o.bill.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i);
      P.setZ(i, (0.06 * Math.sin(x * 3.2 + t * 0.28) + 0.03 * Math.sin(y * 5 + x * 2 - t * 0.21) + 0.12 * (x / BW) ** 2) * (1 - u));
    }
    P.needsUpdate = true; o.bill.geometry.computeVertexNormals();
    o.bill.position.set(px, py + 0.08 * Math.sin(t * 0.12) + 0.15 * u, pz);
    o.bill.rotation.set(0.12 * Math.sin(t * 0.07), 0.35 * Math.sin(t * 0.05) + spin, 0.06 * Math.sin(t * 0.09));
    o.bill.scale.set(scale * (1 - 0.55 * u), scale * (1 + 0.35 * u), scale);
  }
  // ---- the coin: pops with overshoot, spins down from fast to a slow turn, bobs
  const showCoin = t >= BILL.pop;
  o.coin.visible = showCoin;
  if (showCoin) {
    const c = t - BILL.pop, k = backOut(c / 8, 2.6) * scale;
    const turn = 2 * Math.PI * 1.6 * (1 - Math.exp(-c / 9)) + 0.035 * c;
    o.coin.position.set(px, py + 0.15 + 0.07 * Math.sin(c * 0.1), pz);
    o.coin.rotation.set(0.08 * Math.sin(c * 0.06), turn, 0.05 * Math.sin(c * 0.08));
    o.coin.scale.setScalar(Math.max(0.001, k));
  }
  // ---- sparkles: swirling ring during the morph, a burst at the pop, glints on the coin after
  let n = 0;
  const swirl = ramp(t, BILL.spin0 - 4, BILL.spin0 + 2) * (1 - ramp(t, BILL.pop + 4, BILL.pop + 10));
  if (swirl > 0.01) for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + t * 0.32, rr = (1.05 - 0.4 * ramp(t, BILL.spin0, BILL.pop)) * scale, s = swirl * (0.14 + 0.12 * Math.abs(Math.sin(t * 0.7 + k)));
    X.ident().T(px + Math.cos(a) * rr, py + 0.15 + Math.sin(a * 2 + t * 0.2) * 0.3, pz + Math.sin(a) * rr * 0.6).Q(q).Rz(t * 0.1 + k).S(s);
    o.sp.setMatrixAt(n++, X.m);
  }
  if (showCoin) for (let k = 0; k < 3; k++) {
    const ph = (t + k * 9) % 27;
    if (ph > 6) continue;
    const a = k * 2.1 + Math.floor((t + k * 9) / 27);
    X.ident().T(px + Math.cos(a) * R * 0.75 * scale, py + 0.15 + Math.sin(a) * R * 0.75 * scale, pz + 0.12).Q(q).Rz(ph * 0.2).S(0.32 * Math.sin((ph / 6) * Math.PI) * scale);
    o.sp.setMatrixAt(n++, X.m);
  }
  for (let i = n; i < 24; i++) o.sp.setMatrixAt(i, HIDDEN);
  o.sp.instanceMatrix.needsUpdate = true; o.sp.visible = n > 0;
  const fu = (t - BILL.pop + 2) / 9;
  o.flash.visible = fu > 0 && fu < 1;
  if (o.flash.visible) { o.flash.position.set(px, py + 0.15, pz + 0.2); o.flash.quaternion.copy(q); o.flash.scale.setScalar((0.8 + 3.2 * smooth(fu)) * scale); (o.flash.material as THREE.MeshBasicMaterial).opacity = 1 - fu; }
  o.lamp.position.set(px, py + 0.2, pz + 1.0);
  o.lamp.intensity = light ? (showCoin ? 7 * Math.min(1, (t - BILL.pop) / 6) + (fu > 0 && fu < 1 ? 14 * (1 - fu) : 0) : 0) : 0;
  const base = st.f - t;
  const bursts: [number, number, number, number][] = [[base + BILL.pop, px, py + 0.15, pz], [base + BILL.pop + 4, px, py + 0.2, pz]];
  return (
    <group>
      <primitive object={o.bill} dispose={null} />
      <primitive object={o.coin} dispose={null} />
      <primitive object={o.sp} dispose={null} />
      <primitive object={o.flash} dispose={null} />
      <primitive object={o.lamp} dispose={null} />
      <Twinkles at={bursts} spread={1.3 * scale} size={0.45 * scale} />
    </group>
  );
};
