// Video 02, Gen Z world: small three.js helpers shared by the vlog room and the bills phone.
//   DrawTexture / useDrawTexture  one canvas texture redrawn only when its key (state) or resolution changes
//   cardMat / worldCard            unlit brush-drawn cut-out cards (colours land on screen as painted: untoned)
//   NOINK_L                        `layers={NOINK_L}` puts a mesh on the no-outline layer at creation
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../../../engine/ink";
import { UNTONE_GLSL } from "../../../../engine/tone";

export const NOINK_L = new THREE.Layers(); NOINK_L.set(NOINK);

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const CARD_FRAG = /* glsl */ `
uniform sampler2D map; uniform vec3 uTint; uniform float uOpacity; varying vec2 vUv;
${UNTONE_GLSL}
void main() { vec4 tx = texture2D( map, vUv ); float a = tx.a * uOpacity; if ( a < 0.03 ) discard; gl_FragColor = vec4( untoneNeutral( tx.rgb ) * uTint, a ); }`;
/** unlit card: painted colours on screen, alpha from the texture */
export const cardMat = (map: THREE.Texture, tint = "#ffffff") => {
  const c = new THREE.Color(tint);
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: CARD_FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    uniforms: { map: { value: map }, uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uOpacity: { value: 1 } } });
};
/** a card in the world layer as a cut-out (the ink pass reads map + alphaTest): hands over phones / paper */
export const worldCard = (map: THREE.Texture, tint = "#ffffff") => { const m = cardMat(map, tint); m.alphaTest = 0.5; (m as unknown as { map: THREE.Texture }).map = map; return m; };

/** a canvas texture of design size dw x dh, redrawn only when `key` or the resolution k (texels / unit) changes */
export class DrawTexture {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; key = ""; k = 0;
  constructor(public dw: number, public dh: number) { this.tex = this.make(); }
  private make() { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  update(key: string, k: number, draw: (g: CanvasRenderingContext2D) => void) {
    if (key === this.key && k === this.k) return this.tex;
    if (k !== this.k) {
      this.cv.width = Math.round(this.dw * k); this.cv.height = Math.round(this.dh * k);
      if (this.k) { this.tex.dispose(); this.tex = this.make(); }
      this.k = k;
    }
    const g = this.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    draw(g);
    this.tex.needsUpdate = true; this.key = key;
    return this.tex;
  }
  dispose() { this.tex.dispose(); }
}
export const useDrawTexture = (dw: number, dh: number) => {
  const d = useMemo(() => new DrawTexture(dw, dh), [dw, dh]);
  useEffect(() => () => d.dispose(), [d]);
  return d;
};
