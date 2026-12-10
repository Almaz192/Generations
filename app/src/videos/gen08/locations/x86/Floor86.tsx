// Video 08 / 1986: the classroom floor, redrawn for the flicker budget. Video 04's vinyl tile has 2 px dark seams, a
// normal map and 260 specks per tile: at a grazing angle they crawl when the camera glides. This one is a soft two-tone
// checker with large faint streaks only, no seams, no normal map, trilinear mips + 16x anisotropy, a matte material.
// It lies 2.5 mm above the old floor (polygonOffset) and covers it; the contact shadows sit at +4 mm.
import React, { useMemo } from "react";
import * as THREE from "three";
import { stableTexture } from "../../../../engine/texcache";
import { paintTex } from "../../../gen01/paint";
import { B } from "../../../gen01/locations/genz/draw";
import { CLS } from "../../../gen04/locations/school/layout";

const TILE = 1.2192;                // 4 x 4 tiles of 12" per texture
const floorTex = () => paintTex("g08-floor86", 1024, 1024, (g) => {
  const T = 256, r = B.rng(86), cols = ["#d9c59b", "#cdb68b"];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    g.fillStyle = cols[(i + j) % 2]; g.fillRect(i * T, j * T, T, T);
    // large soft marbling (no fine detail: it would shimmer in the distance)
    for (let s = 0; s < 4; s++) B.dab(g, i * T + r() * T, j * T + r() * T, 60 + r() * 70, 14 + r() * 26, r() < 0.5 ? "rgba(255,248,230,0.10)" : "rgba(120,96,60,0.07)", s + i * 7 + j * 13, r() * 3, 0.2);
    // a very soft darkening toward the tile edges stands in for the seam
    const gr = g.createLinearGradient(i * T, 0, i * T + 12, 0); gr.addColorStop(0, "rgba(70,55,35,0.10)"); gr.addColorStop(1, "rgba(70,55,35,0)");
    g.fillStyle = gr; g.fillRect(i * T, j * T, 12, T);
    const gr2 = g.createLinearGradient(0, j * T, 0, j * T + 12); gr2.addColorStop(0, "rgba(70,55,35,0.10)"); gr2.addColorStop(1, "rgba(70,55,35,0)");
    g.fillStyle = gr2; g.fillRect(i * T, j * T, T, 12);
  }
});
export const Floor86: React.FC = () => {
  const W = CLS.x1 - CLS.x0, D = CLS.z1 - CLS.z0;
  const mat = useMemo(() => {
    const t = floorTex().clone();   // a clone, so the repeat does not touch the cached original
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / TILE, D / TILE); t.needsUpdate = true;
    stableTexture(t);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  }, [W, D]);
  return <mesh material={mat} rotation-x={-Math.PI / 2} position={[0, 0.0025, 0]} receiveShadow><planeGeometry args={[W, D]} /></mesh>;
};
