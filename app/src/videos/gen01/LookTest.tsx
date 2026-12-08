// Look test for the owner: the PLAZA in three realism levels, 3 camera setups, 1 frame each.
// inputProps: { variant: "A" | "B" | "C", shot: 0 | 1 | 2 }
//   A real     — PBR + HDRI, no world outlines
//   B hybrid   — the same + ink outlines on the world (characters' ink matches the set)
//   C painted  — ink + toon-banded materials (PBR textures kept, light in 3 flat steps)
import React, { useMemo } from "react";
import * as THREE from "three";
import { getInputProps } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useStage } from "../../engine/context";
import { LookRig } from "../../engine/rig";
import { Card, SeatedCard, GenId, headTop } from "../../engine/cast";
import { MoneyCounter, NameLabel, TopCaption } from "../../engine/labels";
import type { V3 } from "../../engine/camera";
import { Plaza, PLAZA } from "./locations/Plaza";
import { Briefcase } from "./props/Briefcase";

type Variant = "A" | "B" | "C";
const ip = () => getInputProps() as { variant?: Variant; shot?: number };

export const ROW: { gen: GenId; x: number; label: string; years: string }[] = [
  { gen: "alpha", x: -1.17, label: "GEN ALPHA", years: "2013–2024" },
  { gen: "z", x: -0.39, label: "GEN Z", years: "1997–2012" },
  { gen: "millennial", x: 0.39, label: "MILLENNIALS", years: "1981–1996" },
  { gen: "boomer", x: 1.17, label: "BOOMERS", years: "1946–1964" },
];

/** swaps every standard material for a 3-step toon material with the same maps (variant C) */
const Toonify: React.FC = () => {
  const { scene } = useThree();
  const grad = useMemo(() => {
    const d = new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    return t;
  }, []);
  const swapped = useMemo(() => new Map<string, THREE.Material>(), []);
  useFrame(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.material || Array.isArray(m.material)) return;
      const s = m.material as THREE.MeshStandardMaterial;
      if (!s.isMeshStandardMaterial) return;
      let t = swapped.get(s.uuid);
      if (!t) {
        t = new THREE.MeshToonMaterial({ color: s.color, map: s.map, normalMap: null, gradientMap: grad, transparent: s.transparent, alphaTest: s.alphaTest, side: s.side, emissive: s.emissive, emissiveMap: s.emissiveMap, emissiveIntensity: s.emissiveIntensity });
        swapped.set(s.uuid, t);
      }
      m.material = t;
    });
  });
  return null;
};

const Cast: React.FC<{ genxLit?: boolean }> = ({ genxLit }) => {
  const { cam } = useStage();
  const B = PLAZA.bench;
  return (
    <>
      {ROW.map(({ gen, x, label, years }, i) => {
        const pos: V3 = [x, 0, 0];
        const top = headTop(gen, pos, { camPos: cam.pos });
        return (
          <group key={gen}>
            <Card gen={gen} pos={pos} expr={gen === "z" ? "happy" : gen === "boomer" ? "judge" : "neutral"} />
            <MoneyCounter size={0.13} pos={top} value={1_000_000} />
            <NameLabel pos={[x, 0.02, 1.12]} title={label} sub={years} size={0.27} seed={i + 5} />
            <Briefcase pos={[x, 0, 0.62]} open={1} glow={0.6} rotY={(i - 1.5) * 0.06} scale={0.85} />
          </group>
        );
      })}
      <SeatedCard gen="x" seat={[B[0] - 0.35, PLAZA.benchSeatY, B[2] + 0.05]} floorY={0} expr="cool" pose="sit" gain={genxLit ? 1 : 0.5} tint={genxLit ? undefined : "#9fb0d8"} />
      <Briefcase pos={[B[0] + 0.45, PLAZA.benchSeatY, B[2] + 0.02]} rotY={Math.PI / 2} open={0} scale={0.8} />
      {genxLit ? <MoneyCounter size={0.13} pos={headTop("x", [B[0] - 0.35, 0.2, B[2]], { camPos: cam.pos })} value={1_000_000} /> : null}
    </>
  );
};

const cams: { cam: Shot["cam"]; dof: Shot["dof"]; genxLit?: boolean }[] = [
  { cam: [{ f: 0, pos: [0.1, 1.25, 8.6], look: [0.05, 2.05, -6], fov: 40 }], dof: { blur: 5, focus: [0, 1.2, 0] } },
  { cam: [{ f: 0, pos: [1.35, 1.3, 3.7], look: [0.75, 1.42, 0], fov: 34 }], dof: { blur: 12, focus: [0.39, 1.2, 0] } },
  { cam: [{ f: 0, pos: [1.45, 1.35, -2.4], look: [1.3, 1.25, -6.6], fov: 36 }], dof: { blur: 12, focus: [1.3, 1.2, -6.55] }, genxLit: true },
];

export const LookTest: React.FC = () => {
  const { variant = "B", shot = 0 } = ip();
  const c = cams[shot] ?? cams[0];
  const shots: Shot[] = [{
    id: `look-${variant}-${shot}`, from: 0, to: 1, look: "day", cam: c.cam, dof: c.dof, ink: variant !== "A",
    scene: () => (
      <>
        <LookRig sunWorld={[0.6, 0.55, 0.58]} shadowSize={16} target={[0, 0, -3]} keyI={3.4} keyColor="#fff1d6" fillI={0.55} />
        <Plaza shade={c.genxLit ? null : [PLAZA.bench[0] + 0.6, 3.4, PLAZA.bench[2] + 2.2]} />
        <Cast genxLit={c.genxLit} />
        {variant === "C" ? <Toonify /> : null}
      </>
    ),
    overlay: () => (shot === 0 ? <TopCaption text="ONLY ONE KEEPS IT" at={-10} /> : null),
  }];
  return <Shots shots={shots} />;
};
