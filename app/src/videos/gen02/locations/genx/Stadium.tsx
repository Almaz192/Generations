// Gen X act, "the new national anthem is Billie Jean ... the whole stadium stands up ... and moonwalks": an 80s
// "cookie-cutter" round concrete stadium at 11 AM, packed (~3.5k fans in jerseys), a marked football field, light
// towers, a ribbon message board along the front wall of the main stand, Gen X's president at a microphone on the field.
// World (metres, y up): bowl centre at the origin; row 0 at radius STAD.r0, each row STAD.depth further out and
// STAD.rise higher (stadiumTiers convention: angle 0 = +z, 90 = +x); the MAIN STAND (people) is the -z side, angles
// STAD.a0..a1 around 180. Field 52 x 26 m along x, centre at the origin. Camera side = +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI, usePBR } from "../../../../engine/assets";
import { Card } from "../../../../engine/cast";
import { Crowd, CrowdPerson, ExtraPose, ExtraExpr, ExtraId, Outfit, StadiumSpot, alongArc, cycleFrame, hash01, populate, stadiumTiers } from "../../../../engine/crowd";
import { T } from "../../../gen01/locations/boomer/kit";
import { BR, paintTex, DISPLAY, std, glow, NOINK_L, V3, Pt } from "../wh/kit";
import { GX_HDRI, GxSky } from "./world";

export const STAD = {
  center: [0, 0, 0] as V3, r0: 30, rows: 26, depth: 0.85, rise: 0.6, y0: 1.6,
  a0: 112, a1: 248,                         // angles with people (the main stand + the sides the cameras see)
  seat: 0.6, bench: 0.44,
  field: { L: 52, W: 26 },
  sector: 12,                               // degrees per seat section (aisle stairs between)
  pres: [0, 0, -9.6] as V3,                 // Gen X's president (soles), facing the camera side
  mic: [-0.52, 0, -8.85] as V3,             // mic stand base
};
const TOP = STAD.y0 + (STAD.rows - 1) * STAD.rise;   // last tread height
const R_IN = STAD.r0 - STAD.depth / 2, R_OUT = STAD.r0 + (STAD.rows - 0.5) * STAD.depth;
export const STAD_TOP = { tread: TOP, wall: TOP + 3.4, rOut: R_OUT };

// ---------------------------------------------------------------- bowl (concrete) + benches (coloured sections)
const SEAT_COLS = ["#e3743a", "#2aa3a3", "#e3743a", "#f0bf45", "#2aa3a3"].map((c) => new THREE.Color(c));
function bowlGeometry(seg = 240) {
  const { r0, rows, depth, rise, y0, bench } = STAD, pos: number[] = [], bpos: number[] = [], bcol: number[] = [];
  const P = (r: number, y: number, a: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const quad = (out: number[], A: number[], B: number[], C: number[], D: number[]) => out.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let i = 0; i < seg; i++) {
    const d0 = (360 * i) / seg, d1 = (360 * (i + 1)) / seg, t0 = (d0 * Math.PI) / 180, t1 = (d1 * Math.PI) / 180;
    const dm = (d0 + d1) / 2, secF = (dm / STAD.sector) % 1, aisle = secF < 0.06 || secF > 0.94;
    const col = SEAT_COLS[Math.floor(dm / STAD.sector) % SEAT_COLS.length];
    quad(pos, P(R_IN, 0, t1), P(R_IN, 0, t0), P(R_IN, y0, t0), P(R_IN, y0, t1));      // front wall (faces the field)
    for (let r = 0; r < rows; r++) {
      const R = r0 + r * depth, ri = R - depth / 2, ro = R + depth / 2, y = y0 + r * rise, yn = r < rows - 1 ? y + rise : y + 3.4;
      quad(pos, P(ri, y, t0), P(ri, y, t1), P(ro, y, t1), P(ro, y, t0));          // tread
      quad(pos, P(ro, y, t1), P(ro, y, t0), P(ro, yn, t0), P(ro, yn, t1));        // riser (last = back wall)
      if (aisle) continue;
      const b0 = R + 0.04, b1 = ro - 0.04, yb = y + bench, before = bpos.length;
      quad(bpos, P(b0, yb, t0), P(b0, yb, t1), P(b1, yb, t1), P(b1, yb, t0));    // bench top
      quad(bpos, P(b0, y, t1), P(b0, y, t0), P(b0, yb, t0), P(b0, yb, t1));       // bench front
      for (let k = before; k < bpos.length; k += 3) bcol.push(col.r, col.g, col.b);
    }
    // parapet on top of the back wall
    const yt = TOP + 3.4;
    quad(pos, P(R_OUT, yt, t0), P(R_OUT, yt, t1), P(R_OUT + 0.5, yt, t1), P(R_OUT + 0.5, yt, t0));
    quad(pos, P(R_OUT + 0.5, yt, t1), P(R_OUT + 0.5, yt, t0), P(R_OUT + 0.5, 0, t0), P(R_OUT + 0.5, 0, t1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const b = new THREE.BufferGeometry();
  b.setAttribute("position", new THREE.Float32BufferAttribute(bpos, 3));
  b.setAttribute("color", new THREE.Float32BufferAttribute(bcol, 3));
  b.computeVertexNormals();
  return { bowl: g, benches: b };
}

/** 80s stripes painted on the back wall (above the top row): magenta / orange / yellow bands on cream */
const stripeTex = () => {
  const t = paintTex("gx-stad-stripes", 512, 256, (g) => {
    g.fillStyle = "#efe6d6"; g.fillRect(0, 0, 512, 256);
    const bands: [number, number, string][] = [[70, 34, "#e8478f"], [112, 26, "#f08a3c"], [146, 20, "#f2c94c"], [174, 14, "#2fb5b0"]];
    bands.forEach(([y, h, c], i) => BR.fill(g, BR.wobble([[-4, y], [516, y + 1], [516, y + h], [-4, y + h - 1]], 1.2, 30 + i, true), c));
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

// ---------------------------------------------------------------- field
const fieldTex = () => paintTex("gx-stad-field", 2048, 1024, (g) => {
  const { L, W } = STAD.field, sx = 2048 / L, sy = 1024 / W;
  const X = (x: number) => (x + L / 2) * sx, Y = (z: number) => (z + W / 2) * sy;
  const white = "#f6f3ea", ez = 4, gl = L / 2 - ez;          // end zones 4 m deep, goal lines at +-22
  // turf stripes every "5 yards" (2.2 m)
  g.fillStyle = "#4f9a3e"; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 20; i++) if (i % 2) { const x0 = -gl + i * 2.2; BR.fill(g, [[X(x0), -4], [X(x0 + 2.2), -4], [X(x0 + 2.2), 1028], [X(x0), 1028]], "#5aa647"); }
  // end zones
  BR.fill(g, BR.wobble([[X(-L / 2 + 0.6), Y(-W / 2 + 0.6)], [X(-gl), Y(-W / 2 + 0.6)], [X(-gl), Y(W / 2 - 0.6)], [X(-L / 2 + 0.6), Y(W / 2 - 0.6)]], 1, 3, true), "#d9438a");
  BR.fill(g, BR.wobble([[X(gl), Y(-W / 2 + 0.6)], [X(L / 2 - 0.6), Y(-W / 2 + 0.6)], [X(L / 2 - 0.6), Y(W / 2 - 0.6)], [X(gl), Y(W / 2 - 0.6)]], 1, 4, true), "#1f9fa0");
  g.save(); g.fillStyle = white; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `150px "${DISPLAY}"`;
  for (const [x, rot] of [[-L / 2 + ez / 2 + 0.3, -Math.PI / 2], [L / 2 - ez / 2 - 0.3, Math.PI / 2]] as [number, number][]) {
    g.save(); g.translate(X(x), Y(0)); g.rotate(rot); g.fillText("1985", 0, 8); g.restore();
  }
  g.restore();
  // lines: boundary, goal lines, yard lines every 2.2 m, hash marks
  const line = (pts: Pt[], w: number, seed: number) => BR.stroke(g, pts, { w, taper: [0, 0], jit: 0.12, seed, color: white });
  const x0 = -L / 2 + 0.6, x1 = L / 2 - 0.6, z0 = -W / 2 + 0.6, z1 = W / 2 - 0.6;
  line([[X(x0), Y(z0)], [X(0), Y(z0) + 1], [X(x1), Y(z0)]], 7, 1); line([[X(x0), Y(z1)], [X(0), Y(z1) - 1], [X(x1), Y(z1)]], 7, 2);
  line([[X(x0), Y(z0)], [X(x0), Y(z1)]], 7, 3); line([[X(x1), Y(z0)], [X(x1), Y(z1)]], 7, 4);
  for (let i = 0; i <= 20; i++) {
    const x = -gl + i * 2.2;
    line([[X(x), Y(z0)], [X(x) + 1, Y(0)], [X(x), Y(z1)]], i === 0 || i === 20 ? 9 : 5.5, 10 + i);
    for (let k = 1; k < 5; k++) { const xh = x + k * 0.44; if (xh < gl) for (const zz of [-W / 6, W / 6, z0 + 0.5, z1 - 0.5]) line([[X(xh), Y(zz) - 6], [X(xh), Y(zz) + 6]], 3, 40 + i * 5 + k); }
  }
  g.fillStyle = white; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `62px "${DISPLAY}"`;
  for (let i = 1; i < 10; i++) {
    const n = (i <= 5 ? i : 10 - i) * 10, x = -gl + i * 4.4;
    for (const [zz, rot] of [[z1 - 3.2, 0], [z0 + 3.2, Math.PI]] as [number, number][]) { g.save(); g.translate(X(x), Y(zz)); g.rotate(rot); g.fillText(String(n), 0, 4); g.restore(); }
  }
  // midfield star (generic)
  const star: Pt[] = [];
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 0.95 : 2.2; star.push([X(Math.cos(a) * rr), Y(Math.sin(a) * rr)]); }
  BR.fill(g, BR.wobble(star, 1.2, 9, true), "#f2c94c");
  BR.outline(g, star, { w: 5, seed: 8, color: white, k: 0.2 });
});

const Field: React.FC = () => {
  const turf = usePBR(T("grass004", "rough", 12, 12, { color: "#7fbf6a" }));
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: fieldTex(), roughness: 0.92 }), []);
  if (!turf) return null;
  return (
    <group>
      <mesh material={turf} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[R_IN + 0.05, 96]} /></mesh>
      <mesh material={m} rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow><planeGeometry args={[STAD.field.L, STAD.field.W]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- ribbon board (front wall of the main stand)
export type BoardMsg = "welcome" | "rise" | "stars";
const boardTex = (msg: BoardMsg) => {
  const t = paintTex(`gx-stad-board-${msg}`, 2048, 96, (g) => {
    g.fillStyle = "#0c0718"; g.fillRect(0, 0, 2048, 96);
    const txt = msg === "welcome" ? "WELCOME TO 1985" : msg === "rise" ? "PLEASE RISE" : "1985  1985";
    const cols = ["#ff4fb0", "#3ff0ff", "#ffd84a"];
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `70px "${DISPLAY}"`;
    for (let k = 0; k < 3; k++) {
      const cx = 341 + k * 683;
      g.fillStyle = cols[k % 3]; g.fillText(txt, cx, 52);
      const sx = cx + 341;   // star between messages
      const st: Pt[] = [];
      for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, rr = j % 2 ? 11 : 26; st.push([sx + Math.cos(a) * rr, 48 + Math.sin(a) * rr]); }
      BR.fill(g, st, cols[(k + 1) % 3]);
    }
    // LED dot grid: darken thin rows / columns
    g.fillStyle = "rgba(0,0,0,0.35)";
    for (let y = 0; y < 96; y += 6) g.fillRect(0, y, 2048, 1.6);
    for (let x = 0; x < 2048; x += 6) g.fillRect(x, 0, 1.6, 96);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
const RibbonBoard: React.FC<{ msg: BoardMsg; a0?: number; a1?: number }> = ({ msg, a0 = 146, a1 = 214 }) => {
  const mats = useMemo(() => {
    const mk = (m: BoardMsg) => { const t = boardTex(m).clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-2, 1); t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 2.6, roughness: 0.6, side: THREE.BackSide }); };
    return { welcome: mk("welcome"), rise: mk("rise"), stars: mk("stars") };
  }, []);
  const t0 = (a0 * Math.PI) / 180, tl = ((a1 - a0) * Math.PI) / 180;
  return <mesh material={mats[msg]} position-y={0.86} layers={NOINK_L}><cylinderGeometry args={[R_IN - 0.06, R_IN - 0.06, 1.12, 64, 1, true, t0, tl]} /></mesh>;
};

// ---------------------------------------------------------------- light towers
const bankTex = () => paintTex("gx-stad-bank", 256, 160, (g) => {
  g.fillStyle = "#2a2a30"; g.fillRect(0, 0, 256, 160);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) BR.fill(g, BR.blob(22 + c * 35, 22 + r * 38, 14, 14, { seed: r * 7 + c, wob: 0.05 }), "#fffbe8");
});
const LightTowers: React.FC<{ angles?: number[] }> = ({ angles = [128, 158, 202, 232] }) => {
  const m = useMemo(() => ({
    pole: std("#b8bcc2", 0.4, 0.8),
    bank: [std("#2a2a30", 0.6), std("#2a2a30", 0.6), std("#2a2a30", 0.6), std("#2a2a30", 0.6), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: bankTex(), emissiveIntensity: 2.2, map: bankTex() }), std("#2a2a30", 0.6)],
  }), []);
  return (
    <group>
      {angles.map((a) => {
        const t = (a * Math.PI) / 180, R = R_OUT + 3, x = Math.sin(t) * R, z = Math.cos(t) * R, H = TOP + 16;
        return (
          <group key={a} position={[x, 0, z]} rotation-y={t + Math.PI}>
            <mesh material={m.pole} position-y={H / 2} castShadow><cylinderGeometry args={[0.35, 0.6, H, 10]} /></mesh>
            <mesh material={m.bank} position={[0, H + 2.4, 0.4]} rotation-x={0.25} castShadow><boxGeometry args={[9, 5.6, 0.6]} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- mic stand (chrome)
export const MicStand: React.FC<{ pos?: V3; h?: number }> = ({ pos = STAD.mic, h = 1.52 }) => {
  const m = useMemo(() => ({ chrome: std("#dfe2e6", 0.18, 1), black: std("#18181b", 0.5), grille: std("#3a3b40", 0.4, 0.8) }), []);
  return (
    <group position={pos}>
      <mesh material={m.chrome} position-y={0.02} castShadow><cylinderGeometry args={[0.16, 0.18, 0.04, 20]} /></mesh>
      <mesh material={m.chrome} position-y={h / 2} castShadow><cylinderGeometry args={[0.014, 0.014, h, 8]} /></mesh>
      <mesh material={m.black} position={[0.04, h + 0.02, 0.03]} rotation={[0.5, 0, -0.6]} castShadow><cylinderGeometry args={[0.022, 0.016, 0.16, 10]} /></mesh>
      <mesh material={m.grille} position={[0.09, h + 0.08, 0.07]} castShadow><sphereGeometry args={[0.035, 12, 10]} /></mesh>
    </group>
  );
};

/** the stadium without people (add <StadiumCrowd/>, <LookRig/> and the president) */
export const Stadium: React.FC<{ board?: BoardMsg; hdri?: boolean; towers?: boolean }> = ({ board = "welcome", hdri = true, towers = true }) => {
  const o = useMemo(() => {
    const { bowl, benches } = bowlGeometry();
    return {
      bowl, benches,
      concrete: std("#c9c1b6", 0.92, 0, { side: THREE.DoubleSide }),
      bench: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }),
      stripes: (() => { const t = stripeTex().clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(24, 1); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.BackSide }); })(),
    };
  }, []);
  return (
    <group>
      {hdri ? <HDRI path={GX_HDRI.path} intensity={GX_HDRI.intensity} /> : null}
      <GxSky />
      <mesh geometry={o.bowl} material={o.concrete} receiveShadow castShadow />
      <mesh geometry={o.benches} material={o.bench} receiveShadow />
      <mesh material={o.stripes} position-y={TOP + 1.7} receiveShadow><cylinderGeometry args={[R_OUT - 0.03, R_OUT - 0.03, 3.4, 160, 1, true]} /></mesh>
      <Field />
      <RibbonBoard msg={board} />
      {towers ? <LightTowers /> : null}
    </group>
  );
};
void glow;

// ---------------------------------------------------------------- the crowd
const isAisle = (sp: StadiumSpot) => { const f = (sp.ang / STAD.sector) % 1, w = (0.42 / sp.r) * (180 / Math.PI) / STAD.sector; return f < w || f > 1 - w; };
/** every seat with a fan (aisles empty, ~3 % empty seats) */
export const STAD_SPOTS: StadiumSpot[] = stadiumTiers({ center: STAD.center, r0: STAD.r0, rows: STAD.rows, depth: STAD.depth, rise: STAD.rise, y0: STAD.y0, seat: STAD.seat, a0: STAD.a0, a1: STAD.a1, jitter: 0.05, seed: 7 })
  .filter((sp, i) => !isAisle(sp) && hash01(i, 77) > 0.03);
const SEATED_EXPR: ExtraExpr[] = ["neutral", "happy", "neutral", "happy", "bored"];
export const STAD_BASE: CrowdPerson[] = populate(STAD_SPOTS.map((s) => s.pos), { outfits: ["fan", "fan", "fan", "casual"] as Outfit[], poses: ["stand"] as ExtraPose[], exprs: SEATED_EXPR, seed: 85 });

/** local-frame beats of the stadium shot (see shots.tsx STADIUM_BEATS) */
export type AnthemBeats = { stand: number; stagger: number; rise: number; heart: number };
export const SIT = "sitSeat" as ExtraPose;
/** the crowd at local frame t: seated -> (staggered) getting up -> standing -> hand on heart */
export function anthemCrowd(t: number, b: AnthemBeats): CrowdPerson[] {
  return STAD_BASE.map((p, i) => {
    const ts = b.stand + Math.floor(hash01(i, 5) * (b.stagger + 1)), th = ts + b.rise + b.heart + Math.floor(hash01(i, 6) * 4);
    let pose: ExtraPose = SIT, frame = 0, dy = 0;
    if (t >= ts && t < ts + b.rise) { frame = 1; dy = 0.05 * Math.sin(Math.PI * ((t - ts + 0.5) / b.rise)); }
    else if (t >= ts + b.rise) pose = t >= th ? "handOnHeart" : "stand";
    const blink = p.expr === "neutral" && t < ts && (t + i * 13) % 83 < 3 ? 1 : 0;
    const expr: ExtraExpr = t >= th && p.expr === "bored" ? "neutral" : (p.expr as ExtraExpr);
    return { ...p, pose, frame, expr, blink, pos: [p.pos[0], p.pos[1] + dy, p.pos[2]] as V3 };
  });
}
/** moonwalk: everyone in sync (same pose frame), sliding `glide` m per frame backward along the row (toward smaller
 *  angles = screen-right for cameras on the +z side looking at the main stand; drawings face screen-left) */
export function moonwalkCrowd(t: number, { glide = 0.02, hold = 4, phase = 0 } = {}): CrowdPerson[] {
  const frame = cycleFrame(t, 4, hold, phase);
  return STAD_BASE.map((p, i) => ({ ...p, pose: "moonwalk" as ExtraPose, frame, expr: (p.expr === "bored" ? "happy" : p.expr) as ExtraExpr, pos: alongArc(STAD_SPOTS[i], -glide * t, STAD.center) }));
}
export const StadiumCrowd: React.FC<{ people: CrowdPerson[]; maxNear?: number }> = ({ people, maxNear }) => <Crowd people={people} maxNear={maxNear} shadow={0.6} />;

/** Gen X's president at the mic: confident (hands on hips) -> hand on heart, eyes closed, when the stadium stands */
export const AnthemPresident: React.FC<{ from: number; heartAt: number; pos?: V3 }> = ({ from, heartAt, pos = STAD.pres }) => (
  <>
    <Card gen="x" pos={pos} pose={[[from, "default"], [from + heartAt, "handOnHeart"]]} expr={[[from, "confident"], [from + heartAt, "serene"]]} castShadow />
    <MicStand />
  </>
);
export type { ExtraId };
