// Video 04 props: paper things. Gross sticker cards (1985), shiny monster trading cards (1999) and the 3-ring binder
// with 9-pocket sleeve pages. All art is brush-drawn (art.ts); the objects are thin two-sided cards in 3D.
//   <StickerCard design pos rot faceDown/>   one 2.5 x 3.5 in sticker card (lies in the xz plane, art up, top to -z)
//   <TradingCard design pos rot faceDown/>   one monster card (same size)
//   <CardFan kind n pos rot scale spread/>   a hand-held fan of cards in the xy plane facing +z (pivot = bottom centre)
//   <StickerPile pos rot n seed/>            a loose heap + a rubber-banded brick of stickers (lies on y = 0)
//   <Binder open pos rot scale/>             open 1 = lying open flat (two sleeve pages, 18 cards), 0 = shut
//   BINDER                                   its sizes (footprint: x -BINDER.openW .. BINDER.cw, z +-BINDER.d / 2)
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "./kit";
import { cardPlane, hash, mapMat, metal, paintTex, plastic, rbox, B, HAND, INK, text } from "./kit";
import { CARD, MONSTERS, PAGE, STICKERS, binderPage, cardBack, monsterCard, stickerBack, stickerFront } from "./art";

export const CARD_M = { w: 0.0635, d: 0.0889, t: 0.0005 };
const G = { card: null as THREE.BufferGeometry | null };
const cardGeo = () => (G.card ??= cardPlane(CARD_M.w, CARD_M.d, 0.0032));
const matCache = new Map<string, THREE.Material>();
const cmat = (key: string, make: () => THREE.Material) => { let m = matCache.get(key); if (!m) { m = make(); matCache.set(key, m); } return m; };
const stickerMat = (i: number) => cmat(`st${i % STICKERS}`, () => mapMat(stickerFront(i), 0.42));
const monMat = (i: number, ph = 0) => cmat(`mon${i % MONSTERS}-${ph}`, () => mapMat(monsterCard(i, ph), 0.3, { metalness: 0.15 }));
const backMat = (kind: "sticker" | "monster") => cmat(`back-${kind}`, () => mapMat(kind === "sticker" ? stickerBack() : cardBack(), 0.6));
void CARD;

type CardProps = { design?: number; pos?: V3; rot?: V3; faceDown?: boolean; scale?: number; ph?: number };
const TwoSided: React.FC<CardProps & { front: THREE.Material; back: THREE.Material }> = ({ pos = [0, 0, 0], rot = [0, 0, 0], faceDown = false, scale = 1, front, back }) => {
  const g = cardGeo(), h = CARD_M.t / 2;
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <group rotation-z={faceDown ? Math.PI : 0} position-y={h}>
        <mesh geometry={g} material={front} position-y={h} castShadow receiveShadow />
        <mesh geometry={g} material={back} position-y={-h} rotation-z={Math.PI} receiveShadow />
      </group>
    </group>
  );
};
/** one sticker card lying in the xz plane (art up, its top toward -z), bottom face at y = 0 of its pose */
export const StickerCard: React.FC<CardProps> = (p) => <TwoSided {...p} front={stickerMat(p.design ?? 0)} back={backMat("sticker")} />;
/** one monster card lying in the xz plane */
export const TradingCard: React.FC<CardProps> = (p) => <TwoSided {...p} front={monMat(p.design ?? 0, p.ph ?? 0)} back={backMat("monster")} />;

/** a fan of cards held in a hand: cards in the xy plane facing +z, pivot at the bottom centre (local origin) */
export const CardFan: React.FC<{ kind: "sticker" | "monster"; n?: number; spread?: number; pos?: V3; rot?: V3; scale?: number; first?: number; open?: number }> =
  ({ kind, n = 5, spread = 0.9, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, first = 0, open = 1 }) => (
    <group position={pos} rotation={rot} scale={scale}>
      {Array.from({ length: n }, (_, i) => {
        const a = (n > 1 ? (i / (n - 1) - 0.5) : 0) * spread * open;
        // each card: rotate about z around the pivot, step toward the camera by a hair so none z-fight
        return (
          <group key={i} rotation-z={-a} position-z={i * 0.0012}>
            <group position-y={CARD_M.d * 0.42} rotation-x={Math.PI / 2}>
              {kind === "sticker" ? <StickerCard design={first + i} /> : <TradingCard design={first + i} ph={i % 3} />}
            </group>
          </group>
        );
      })}
    </group>
  );

// ---------------------------------------------------------------- the sticker heap
export type CardPose = { x: number; z: number; y: number; a: number; tilt: number; design: number; faceDown: boolean };
/** a loose heap inside a w x d rectangle: n cards scattered, each layer a hair higher (no z-fighting); deterministic */
export function heapLayout(n: number, w: number, d: number, seed = 1, designs = STICKERS): CardPose[] {
  const out: CardPose[] = [];
  for (let i = 0; i < n; i++) {
    const u = hash(i, seed), v = hash(i, seed + 1), layer = Math.floor(i / 6);
    out.push({
      x: (u - 0.5) * (w - CARD_M.w * 0.8), z: (v - 0.5) * (d - CARD_M.d * 0.8), y: 0.0006 + i * 0.00062 + layer * 0.0007,
      a: (hash(i, seed + 2) - 0.5) * 2.2, tilt: (hash(i, seed + 3) - 0.5) * 0.08, design: (i * 5 + seed) % designs, faceDown: hash(i, seed + 4) < 0.12,
    });
  }
  return out;
}
/** a loose heap of stickers on y = 0 (n cards in w x d) + a rubber-banded brick at `brick` (local x, z) */
export const StickerPile: React.FC<{ pos?: V3; rot?: V3; n?: number; w?: number; d?: number; seed?: number; brick?: [number, number] | null; layout?: CardPose[] }> =
  ({ pos = [0, 0, 0], rot = [0, 0, 0], n = 26, w = 0.3, d = 0.22, seed = 3, brick = null, layout }) => {
    const L = layout ?? heapLayout(n, w, d, seed);
    return (
      <group position={pos} rotation={rot}>
        {L.map((c, i) => <StickerCard key={i} design={c.design} faceDown={c.faceDown} pos={[c.x, c.y, c.z]} rot={[c.tilt, c.a, c.tilt * 0.5]} />)}
        {brick ? <StickerBrick pos={[brick[0], 0, brick[1]]} rotY={0.4} /> : null}
      </group>
    );
  };
/** a rubber-banded stack of stickers (a trader's brick): top card art, paper edges, a red rubber band */
export const StickerBrick: React.FC<{ pos?: V3; rotY?: number; design?: number; h?: number }> = ({ pos = [0, 0, 0], rotY = 0, design = 4, h = 0.022 }) => {
  const g = useMemo(() => ({ block: rbox(CARD_M.w, h, CARD_M.d, 0.002), band: rbox(CARD_M.w + 0.002, h + 0.002, 0.006, 0.0025) }), [h]);
  const m = useMemo(() => ({ edge: plastic("#ece6da", 0.85), band: plastic("#c0392b", 0.6) }), []);
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.block} material={m.edge} position-y={h / 2} castShadow receiveShadow />
      <StickerCard design={design} pos={[0, h + 0.0002, 0]} />
      <mesh geometry={g.band} material={m.band} position={[0, h / 2, 0.012]} castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- the 3-ring binder
export const BINDER = { cw: 0.265, d: 0.30, t: 0.0032, spine: 0.04, openW: 0.265 + 0.04, pageX0: 0.02 };
const labelTex = () => paintTex("g04-binder-label", 512, 160, (g) => {
  g.fillStyle = "#efe6c8"; g.fillRect(0, 0, 512, 160);
  for (let k = 0; k < 30; k++) B.stroke(g, [[k * 18, 0], [k * 18 + 6, 160]], { w: 1, seed: k, color: "rgba(150,130,90,0.12)" });
  text(g, "MIKEY'S CARDS", 256, 58, { size: 56, font: HAND, color: INK, align: "center", rot: -0.02 });
  text(g, "DO NOT TOUCH!!", 256, 118, { size: 46, font: HAND, color: "#c0392b", align: "center", rot: -0.02 });
});
/** a blue vinyl 3-ring binder full of sleeve pages. Origin = the back-cover / spine hinge on the floor; the back cover
 *  lies on +x, the opened front cover on -x (beyond the spine). open 1 = flat open, 0 = shut (front cover on top). */
export const Binder: React.FC<{ open?: number; pos?: V3; rot?: V3; scale?: number; color?: string; seed?: number; pages?: number }> =
  ({ open = 1, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, color = "#2f5fb3", seed = 2, pages = 7 }) => {
    const { cw, d, t, spine } = BINDER;
    const stackH = pages * 0.0014;
    const g = useMemo(() => {
      const cover = rbox(cw, t, d, 0.0014, 2);
      const spineG = rbox(spine, t, d, 0.0014, 2);
      const page = new THREE.PlaneGeometry(PAGE.w / 1000, PAGE.h / 1000); page.rotateX(-Math.PI / 2);
      const stack = rbox(PAGE.w / 1000, stackH, PAGE.h / 1000, 0.0006, 1);
      const ring = new THREE.TorusGeometry(0.0165, 0.0017, 6, 24);
      const plate = rbox(0.012, 0.004, d * 0.86, 0.0015, 1);
      const label = new THREE.PlaneGeometry(0.12, 0.0375); label.rotateX(-Math.PI / 2);
      return { cover, spineG, page, stack, ring, plate, label };
    }, [cw, d, t, spine, stackH]);
    const m = useMemo(() => ({
      vinyl: plastic(color, 0.5), inner: plastic(new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.12).getStyle(), 0.55),
      edge: plastic("#f2f2ee", 0.8), chrome: metal("#d8dce2", 0.22),
      pageR: mapMat(binderPage(seed, "R", color), 0.5), pageL: mapMat(binderPage(seed + 1, "L", color), 0.5),
      sheen: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.12, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }),
      label: mapMat(labelTex(), 0.8),
    }), [color, seed]);
    const s = Math.max(0, Math.min(1, open));
    const aS = (1 - s) * (Math.PI / 2), aC = (1 - s) * (Math.PI / 2);
    const px = BINDER.pageX0 + PAGE.w / 2000;
    return (
      <group position={pos} rotation={rot} scale={scale}>
        {/* back cover + page stack + rings */}
        <mesh geometry={g.cover} material={m.vinyl} position={[cw / 2, t / 2, 0]} castShadow receiveShadow />
        <mesh geometry={g.stack} material={m.edge} position={[px, t + stackH / 2, 0]} castShadow receiveShadow />
        <mesh geometry={g.page} material={m.pageR} position={[px, t + stackH + 0.0002, 0]} receiveShadow />
        <mesh geometry={g.page} material={m.sheen} position={[px, t + stackH + 0.0007, 0]} renderOrder={2} />
        <mesh geometry={g.plate} material={m.chrome} position={[0.026, t + 0.002, 0]} castShadow />
        {[-0.1, 0, 0.1].map((z) => <mesh key={z} geometry={g.ring} material={m.chrome} position={[0.026, t + 0.004 + 0.0165 * (0.35 + 0.65 * s), z * (d / 0.3)]} scale={[1, 0.35 + 0.65 * s, 1]} castShadow />)}
        {/* spine (hinged at x = 0), then the front cover hinged at the spine's far edge */}
        <group rotation-z={-aS}>
          <mesh geometry={g.spineG} material={m.vinyl} position={[-spine / 2, t / 2, 0]} castShadow receiveShadow />
          <group position-x={-spine} rotation-z={-aC}>
            <mesh geometry={g.cover} material={m.vinyl} position={[-cw / 2, t / 2, 0]} castShadow receiveShadow />
            {/* outside of the front cover: the masking-tape label (faces down when open) */}
            <mesh geometry={g.label} material={m.label} position={[-cw / 2, -0.0003, 0.07]} rotation-z={Math.PI} />
            {/* the flipped page lies on the inner face of the front cover */}
            <mesh geometry={g.page} material={m.pageL} position={[-px, t + 0.0016, 0]} receiveShadow />
            <mesh geometry={g.page} material={m.sheen} position={[-px, t + 0.0021, 0]} renderOrder={2} />
          </group>
        </group>
      </group>
    );
  };
