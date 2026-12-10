// Video 07 (agent B): the open front door of the 1962 hero house (the closed door slab of gen03's house stays; a warm
// painted hall is laid over the opening, 3 cm proud of the door's trim, so Mom can stand "in the doorway") + the b4 marks.
import React, { useMemo } from "react";
import * as THREE from "three";
import { BR, paintTex } from "../../../gen01/paint";
import { NoInk } from "../../../gen01/locations/house/kit";
import type { V3 } from "../../../gen03/locations/street/kit";
import { HERO_SPEC } from "../../../gen03/locations/street/layout";

const F = HERO_SPEC.floor;
/** marks of the 1962 hero porch (soles on the deck, world metres; the front wall is the plane z = 0, the street is +z) */
export const PORCH7 = {
  doorway: [-0.2, F, 0.34] as V3,       // Mom's soles in the open doorway
  kid0: [0.66, F, 0.8] as V3,        // the kid steps out onto the porch ...
  kid1: [0.98, F, 2.0] as V3,        // ... and trudges toward the top of the steps
  steps: [0, F, 2.45] as V3,
  deckY: F,
  /** the bus at the north curb: pos (centre), rotY, heading -x with the door side (+z of the bus) facing the house */
  bus: [-0.6, 0, 11.45] as V3, busRotY: Math.PI,
};

/** the hall seen through the open door: a warm lit passage with a stair, a coat hook and a floor runner (painted) */
const hallTex = () => paintTex("g07-hall62", 380, 840, (g) => {
  const W = 380, H = 840;
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#f0d9a4"); grd.addColorStop(0.6, "#e0c088"); grd.addColorStop(1, "#7a5638");
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // back wall of the hall (smaller, darker) in perspective
  BR.fill(g, BR.wobble([[90, 120], [290, 120], [290, 640], [90, 640]], 1.5, 3, true), "#d8b97c");
  BR.fill(g, BR.wobble([[0, 0], [90, 120], [90, 640], [0, 840]], 1.5, 4, true), "#c9a468");
  BR.fill(g, BR.wobble([[380, 0], [290, 120], [290, 640], [380, 840]], 1.5, 5, true), "#bd9a62");
  BR.fill(g, BR.wobble([[0, 840], [90, 640], [290, 640], [380, 840]], 1.5, 6, true), "#6b4a30");           // floor
  BR.fill(g, BR.wobble([[150, 840], [185, 640], [235, 640], [270, 840]], 1.5, 7, true), "#a8433a");         // runner
  // a glowing doorway at the back + stair rail at the right wall
  BR.fill(g, BR.wobble([[150, 300], [235, 300], [235, 640], [150, 640]], 1.5, 8, true), "#fff0c8");
  for (let i = 0; i < 7; i++) BR.stroke(g, [[296 + i * 12, 640 - i * 90], [372, 640 - i * 90 - 6]], { w: 5, seed: 20 + i, color: "#6b4a30" });
  BR.stroke(g, [[300, 650], [376, 260]], { w: 9, seed: 31, color: "#5a3a24" });
  // coat hook + coat on the left wall
  BR.fill(g, BR.wobble([[18, 330], [74, 346], [70, 520], [24, 520]], 2, 9, true), "#4a5a7a");
  BR.stroke(g, [[22, 330], [70, 342]], { w: 6, seed: 33, color: "#2a2a30" });
  BR.outline(g, BR.wobble([[18, 330], [74, 346], [70, 520], [24, 520]], 2, 9, true), { w: 3, seed: 34, color: "#3a2a24", k: 0.2 });
});

export const HallDoor7: React.FC<{ x?: number }> = ({ x = 0 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: hallTex(), roughness: 0.9, emissive: "#ffd9a0", emissiveMap: hallTex(), emissiveIntensity: 0.75 }), []);
  const dh = 2.1, dw = 0.95;
  return (
    <NoInk>
      <mesh material={mat} position={[x, F + dh / 2, 0.085]}><planeGeometry args={[dw, dh]} /></mesh>
    </NoInk>
  );
};
