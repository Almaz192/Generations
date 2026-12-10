// Video 07 (agent A): the hook's Chromebook-style laptop (plain, no logo) on Alpha's blanket — video 05's Laptop26 body
// (video 04 LAPTOP_M sizes, so laptopScreenPoint() works) with OUR screen: off (dark glass) -> wakes up into the
// made-up video-class app "ClassLoop" (draw.ts drawClass: the teacher waving + classmates' tiles popping in).
//   <ClassLaptop pos rotY open u wave gain spill />   u = 0 off, 0..1 the join animation; wave = the teacher's swing
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { makeScreenMaterial, mapMat, plastic, rbox, roundRectPlane, roundRectShape, useDrawTexture } from "../../../gen04/locations/props/kit";
import { LAPTOP_M, laptopScreenPoint } from "../../../gen04/locations/props/gadgets";
import { keyboardTex } from "../../../gen04/locations/props/art";
import type { V3 } from "../../../../engine/camera";
import { CLASS_DH, CLASS_DW, drawClass } from "./draw";

export type ClassLaptopProps = { pos: V3; rotY?: number; open?: number; u?: number; wave?: number; color?: string; gain?: number; spill?: number };
export const ClassLaptop: React.FC<ClassLaptopProps> = ({ pos, rotY = 0, open = 1.9, u = 0, wave = 0, color = "#8a909c", gain = 1.15, spill = 1 }) => {
  const { w, d, base, lid, sw, sh } = LAPTOP_M;
  const g = useMemo(() => {
    const top = (gw: number, gd: number, r = 0.002) => { const p = new THREE.ShapeGeometry(roundRectShape(gw, gd, r), 4); p.rotateX(-Math.PI / 2); const uv = p.attributes.uv as THREE.BufferAttribute, ps = p.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / gw + 0.5, -ps.getZ(i) / gd + 0.5); return p; };
    const scr = roundRectPlane(sw, sh, 0.002); scr.rotateX(Math.PI / 2);
    const bez = roundRectPlane(w - 0.012, d - 0.012, 0.008); bez.rotateX(Math.PI / 2);
    return { base: rbox(w, base, d, 0.008, 3), lidG: rbox(w, lid, d, 0.006, 3), keys: top(0.262, 0.1, 0.003), pad: top(0.095, 0.055, 0.006), scr, bez };
  }, [w, d, base, lid, sw, sh]);
  const m = useMemo(() => ({ shell: plastic(color, 0.4, { metalness: 0.3 }), keys: mapMat(keyboardTex(), 0.7), pad: plastic("#6a6e78", 0.4), bez: plastic("#0b0c0e", 0.35) }), [color]);
  const tex = useDrawTexture(CLASS_DW, CLASS_DH);
  const scr = useMemo(() => { const s = makeScreenMaterial(); s.polygonOffset = true; s.polygonOffsetFactor = -2; s.polygonOffsetUnits = -2; return s; }, []);
  useEffect(() => () => scr.dispose(), [scr]);
  const uq = Math.round(Math.max(0, Math.min(1, u)) * 20) / 20, wq = Math.round(wave * 4) / 4;
  scr.uniforms.map.value = tex.update(`class|${uq}|${wq}`, 2, (gg) => drawClass(gg, uq, wq));
  scr.uniforms.uGain.value = uq > 0 ? gain : 1;
  const sp = uq > 0 ? spill * Math.min(1, uq * 3) : 0;
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh geometry={g.base} material={m.shell} position-y={base / 2} castShadow receiveShadow />
      <mesh geometry={g.keys} material={m.keys} position={[0, base + 0.0003, -0.03]} />
      <mesh geometry={g.pad} material={m.pad} position={[0, base + 0.0003, 0.058]} />
      <group position={[0, base, -d / 2]} rotation-x={-open}>
        <mesh geometry={g.lidG} material={m.shell} position={[0, lid / 2, d / 2]} castShadow receiveShadow />
        <mesh geometry={g.bez} material={m.bez} position={[0, -0.0003, d / 2]} />
        <mesh geometry={g.scr} material={scr} position={[0, -0.0006, d / 2 + 0.008]} renderOrder={3} />
        {sp > 0 ? <pointLight color="#cfe0ff" intensity={0.09 * sp} distance={1.6} decay={2} position={[0, -0.14, d / 2 + 0.02]} /> : null}
      </group>
    </group>
  );
};
/** world point of the class laptop's screen centre (+ z metres in front of the glass) */
export const classScreenCentre = (pos: V3, rotY: number, open: number, z = 0): V3 => laptopScreenPoint(pos, rotY, open, CLASS_DW / 2, CLASS_DH / 2, z);
