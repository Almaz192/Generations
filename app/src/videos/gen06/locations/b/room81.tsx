// Video 06 (agent B): the 1981 Christmas living room for s5 / s5b / s6 = agent A's <LivingRoom era="e81" tod="morning"/>
// (gen06/locations/living) + my marks + the pile of peeled stickers.
import React, { useMemo } from "react";
import type { V3 } from "../../../../engine/camera";
import { BR } from "../../../gen01/paint";
import { LivingRoom, LIVING_MARKS, SOFA } from "../living";

/** marks (soles), world metres; the camera side is +z, the sofa stands on the right wall facing -x */
export const M81 = {
  girl: [LIVING_MARKS.rugTree[0], 0.012, LIVING_MARKS.rugTree[2]] as V3,   // cross-legged on the shag rug by the tree
  /** sofa sitters stand IN FRONT of the sofa (soles on the floor, the seat anchor of cubeTry/giveUp = the cushion top) */
  sitX: SOFA.frontX - 0.1,
  bro: [SOFA.frontX - 0.1, 0, 0.2] as V3,
  dad: [SOFA.frontX - 0.1, 0, 0.8] as V3,
  light: LIVING_MARKS.light.morning,
};

export const Room81: React.FC<{ coffee?: boolean }> = ({ coffee = true }) => <LivingRoom era="e81" tod="morning" coffee={coffee} />;

/** the stickers peeled off the cube: little coloured squares on the rug in front of her (5 mm above the rug, never coplanar) */
export const StickerPile: React.FC<{ amount: number }> = ({ amount }) => {
  const items = useMemo(() => {
    const r = BR.rng(21), cols = ["#d6402f", "#2f6fd5", "#f2c230", "#2fa35a", "#f08a2a", "#f4f0e6"];
    return Array.from({ length: 22 }, (_, i) => ({ p: [M81.girl[0] + (r() - 0.5) * 0.7, M81.girl[2] + 0.2 + r() * 0.35] as [number, number], rot: r() * 6.28, c: cols[i % 6], u: i / 22 }));
  }, []);
  return (
    <group>
      {items.filter((it) => it.u < amount).map((it, i) => (
        <mesh key={i} position={[it.p[0], 0.02 + (i % 3) * 0.0008, it.p[1]]} rotation={[-Math.PI / 2, 0, it.rot]}>
          <planeGeometry args={[0.05, 0.05]} />
          <meshStandardMaterial color={it.c} roughness={0.5} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
        </mesh>
      ))}
    </group>
  );
};
