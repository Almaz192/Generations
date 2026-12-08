// Piece 6: "Wall Street crashes". A blocky trading floor at night: a giant board (invented tickers only: LOOTZ, NOOBX ...,
// the "BLOK 500" index) with a live line chart; the line drops straight down off the panel, the cells split-flap from green
// to blood red in a cascade, the board flashes like an alarm and the red light floods the floor while the blocky traders
// grab their heads. A ticker band scrolls above the board.
// <StockCrash t/>: t = local frame; timing in STOCK. Board centre at (0, 4.6, -6), 12 x 7.5 m, facing +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../../../engine/context";
import { canvasTexture } from "../../../../engine/texcache";
import { LookRig } from "../../../../engine/rig";
import type { RigProps } from "../../../../engine/rig";
import type { CamKey, Kick } from "../../../../engine/camera";
import { DISPLAY, TX, mat, paintTex, ramp, screenMat, vox } from "./common";
import { drawBoard, TICKERS } from "./art";
import { Citizens, citizensAt, despairPose, idlePose } from "./citizens";
import type { Citizen, CitPose } from "./citizens";

/** local timeline: the line plunges over [plunge0, plunge1]; cell k flips at flip0 + order * flipStep (18 cells) */
export const STOCK = { plunge0: 12, plunge1: 22, flip0: 13, flipStep: 1.1, panic: 16, done: 80 };
export const stockKicks = (start: number): Kick[] => [[start + STOCK.plunge0, 1.4], [start + STOCK.plunge0 + 7, 0.8]];
export const stockCams = {
  /** behind the traders, looking up at the board; slow push */
  floor: (start: number): CamKey[] => [{ f: start, pos: [-0.7, 1.7, 8.6], look: [-1.4, 4.5, -6], fov: 46, push: 0.2 }],
  /** the chart panel close (the plunge fills the frame) */
  chart: (start: number): CamKey[] => [{ f: start, pos: [-1.4, 4.3, 0.2], look: [-1.25, 4.9, -6], fov: 40, push: 0.35 }],
};
export const STOCK_RIG: Partial<RigProps> = { keyColor: "#a9bfff", keyI: 0.7, az: 150, el: 45, sky: "#3a4070", ground: "#141822", fillI: 0.55, bg: "#0a0d1a", fog: ["#0d1020", 18, 60], envI: 0.2, shadowSize: 8, target: [0, 1, 0] };
export const StockRig: React.FC<Partial<RigProps>> = (p) => <LookRig look="game" {...STOCK_RIG} {...p} />;
const BW = 12, BH = 7.5, BY = 4.6, BZ = -6;

const tapeTex = () => {
  const t = paintTex("a-tape", 2048, 96, (g) => {
    g.fillStyle = "#05070c"; g.fillRect(0, 0, 2048, 96);
    g.textBaseline = "middle"; g.font = `64px "${DISPLAY}"`;
    let x = 10, i = 0;
    while (x < 2048) {
      const up = i % 3 !== 1, s = `${TICKERS[i % TICKERS.length]} ${up ? "+" : "-"}${(1 + ((i * 37) % 50) / 10).toFixed(1)}%   `;
      g.fillStyle = up ? "#38e070" : "#ff2a3a"; g.fillText(s, x, 52); x += g.measureText(s).width; i++;
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
};
const redTapeTex = () => {
  const t = paintTex("a-tape-red", 2048, 96, (g) => {
    g.fillStyle = "#1a0206"; g.fillRect(0, 0, 2048, 96);
    g.textBaseline = "middle"; g.font = `64px "${DISPLAY}"`;
    let x = 10, i = 0;
    while (x < 2048) { const s = `${TICKERS[i % TICKERS.length]} -${(60 + ((i * 37) % 39)).toFixed(1)}%   `; g.fillStyle = "#ff2a3a"; g.fillText(s, x, 52); x += g.measureText(s).width; i++; }
  });
  t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
};

export const StockCrash: React.FC<{ t: number; traders?: boolean }> = ({ t, traders = true }) => {
  const st = useStage();
  const o = useMemo(() => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), mat(TX.tileStone(), { roughness: 0.5, metalness: 0.1, color: "#3a3f52" })); floor.receiveShadow = true; g.add(floor);
    (floor.material as THREE.MeshStandardMaterial).map = (() => { const c = TX.tileStone().clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(30, 30); c.needsUpdate = true; return c; })();
    const wallM = mat(TX.stoneBlock(), { roughness: 0.9, color: "#2a2e3c" });
    add(vox(30, 12, 0.4, 0, null, 1), wallM, 0, 6, BZ - 0.4);
    for (const s of [-1, 1]) add(vox(0.4, 12, 22, 0, null, 1), wallM, s * 9, 6, 2);
    // board bezel + picture + tape
    const bez = mat(null, { roughness: 0.4, metalness: 0.4, color: "#15171d" });
    add(vox(BW + 0.6, BH + 0.6, 0.3, 0.06, null, 1), bez, 0, BY, BZ - 0.12);
    const pic = screenMat(null, 1.25);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), pic); board.position.set(0, BY, BZ + 0.05); g.add(board);
    add(vox(BW + 0.6, 0.9, 0.3, 0.04, null, 1), bez, 0, BY + BH / 2 + 0.85, BZ - 0.1);
    const tm = screenMat(tapeTex(), 1.8), tmr = screenMat(redTapeTex(), 2.0);
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(BW, 0.56), tm); tape.position.set(0, BY + BH / 2 + 0.85, BZ + 0.07); g.add(tape);
    // trading desks with small monitors (green -> red)
    const deskM = mat(TX.woodBlock(), { roughness: 0.6, color: "#5a4a40" });
    const monG = new THREE.MeshStandardMaterial({ color: "#0b1a10", emissive: "#38e070", emissiveIntensity: 1.6 }), monR = new THREE.MeshStandardMaterial({ color: "#1a0206", emissive: "#ff2a3a", emissiveIntensity: 2.2 });
    const mons: THREE.Mesh[] = [];
    for (const [x, z] of [[-4.5, -1.5], [-1.5, -2.2], [1.6, -1.8], [4.6, -1.2], [-3.2, 1.0], [3.4, 0.8]]) {
      add(vox(2.2, 0.08, 0.9, 0.02, null, 1), deskM, x, 0.78, z); add(vox(2.0, 0.7, 0.06, 0.02, null, 1), deskM, x, 0.4, z - 0.4);
      for (const dx of [-0.6, 0, 0.6]) { const m = add(vox(0.5, 0.34, 0.04, 0.01, null, 1), monG, x + dx, 1.08, z - 0.2); mons.push(m); add(vox(0.05, 0.2, 0.05, 0.01, null, 1), bez, x + dx, 0.88, z - 0.22); }
    }
    const glow = new THREE.PointLight("#38e070", 30, 26, 1.3); glow.position.set(0, 4.2, -3.2); g.add(glow);
    const glow2 = new THREE.PointLight("#9fb4ff", 6, 18, 1.4); glow2.position.set(0, 6, 4); g.add(glow2);
    return { g, pic, board, tape, tm, tmr, mons, monG, monR, glow };
  }, []);
  // board picture (one drawing per frame while it changes; cached afterwards)
  const tq = Math.floor(t);
  const tex = canvasTexture(`a-board|${tq}`, 1600, 1000, 1, st.f, (g) => drawBoard(g, { t: tq, flip0: STOCK.flip0, flipStep: STOCK.flipStep, plunge0: STOCK.plunge0, plunge1: STOCK.plunge1 }));
  o.pic.uniforms.map.value = tex;
  const crashed = t >= STOCK.plunge0, alarm = crashed && t < STOCK.plunge0 + 30 ? (Math.floor((t - STOCK.plunge0) / 3) % 2 ? 0.75 : 1.25) : 1;
  o.pic.uniforms.uGain.value = 1.25 * alarm;
  o.tape.material = crashed ? o.tmr : o.tm;
  const tt = o.tape.material as THREE.ShaderMaterial, tapeT = tt.uniforms.map.value as THREE.Texture;
  tapeT.offset.x = t * 0.006;
  o.mons.forEach((m, i) => { m.material = t >= STOCK.flip0 + (i % 9) * 1.3 ? o.monR : o.monG; });
  const red = ramp(t, STOCK.plunge0, STOCK.plunge0 + 6);
  o.glow.color.set(red > 0.5 ? "#ff1e2e" : "#38e070"); o.glow.intensity = (red > 0.5 ? 46 : 26) * alarm;

  const people = useMemo(() => citizensAt([[-2.6, 2.4, Math.PI + 0.15], [-1.2, 3.3, Math.PI + 0.05], [0.2, 2.6, Math.PI], [1.6, 3.4, Math.PI - 0.08], [2.9, 2.5, Math.PI - 0.18], [-3.6, 4.0, Math.PI + 0.2], [3.9, 3.9, Math.PI - 0.25], [-0.5, 4.6, Math.PI]], 97, 0), []);
  const pose = (a: Citizen, i: number): CitPose => (t >= STOCK.panic + (i % 4) * 2 ? despairPose(a, st.f) : { ...idlePose(a, st.f), lookDown: -0.4 });
  return <group><primitive object={o.g} dispose={null} />{traders ? <Citizens people={people} pose={pose} /> : null}</group>;
};
