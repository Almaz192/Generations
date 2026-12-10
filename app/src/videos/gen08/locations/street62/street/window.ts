// A classic American double-hung window (copy of gen01/locations/house/window.ts, parametrised for the street):
// built into a Build in LOCAL coordinates, centred on (0, 0), wall plane at z = 0, facing +z. Wrap it in
// b.at(pos, rotY, ...). Material keys: `frame` (casing + sashes, default "frame"), `glass` (default "glass"),
// "shutter" (outside only). The sashes sit `depth` back in the wall opening (the reveal is part of the facade slab).
import { Build } from "./kit";

export type WindowOpts = {
  w: number; h: number;            // glass opening (m)
  casing?: number;                 // casing board width (default 0.11)
  shutters?: boolean;              // louvred shutters left and right (exterior)
  sill?: boolean;                  // protruding sill (default true)
  panes?: [number, number];        // panes per sash: columns, rows (default 3 x 2); [1, 1] = modern single lite
  glass?: string | false;          // glass material key (default "glass"), false = no glass
  depth?: number;                  // sash plane depth into the wall opening (default 0.1)
  frame?: string;                  // material key of casing + sashes (default "frame")
  mullion?: boolean;               // a double window: two units side by side with a mullion (w = total width)
};

export function addWindow(b: Build, o: WindowOpts) {
  const { w, h, casing: cw = 0.11, shutters = false, sill = true, panes = [3, 2], glass = "glass", depth = 0.1, frame: T = "frame", mullion = false } = o;
  // casing
  b.box(T, cw, h + cw * 2, 0.045, [-(w / 2 + cw / 2), 0, 0.0225]);
  b.box(T, cw, h + cw * 2, 0.045, [w / 2 + cw / 2, 0, 0.0225]);
  b.box(T, w + cw * 2 + 0.06, cw + 0.03, 0.06, [0, h / 2 + cw / 2 + 0.015, 0.03]);       // head
  b.box(T, w + cw * 2 + 0.1, 0.025, 0.075, [0, h / 2 + cw + 0.04, 0.04]);                 // head cap
  if (sill) b.box(T, w + cw * 2 + 0.1, 0.045, 0.1, [0, -h / 2 - 0.0225, 0.05]);
  else b.box(T, w + cw * 2, cw, 0.045, [0, -h / 2 - cw / 2, 0.0225]);
  const units = mullion ? [-w / 4, w / 4] : [0];
  const uw = mullion ? w / 2 : w;
  if (mullion) b.box(T, 0.1, h, 0.06, [0, 0, -depth + 0.03]);
  const z = -depth;
  for (const cx of units) {
    const fw = 0.055, mr = 0.07, mu = 0.022;
    b.box(T, uw, fw, 0.04, [cx, h / 2 - fw / 2, z + 0.02]);
    b.box(T, uw, fw + 0.02, 0.04, [cx, -h / 2 + (fw + 0.02) / 2, z + 0.02]);
    b.box(T, fw, h, 0.04, [cx - uw / 2 + fw / 2, 0, z + 0.02]).box(T, fw, h, 0.04, [cx + uw / 2 - fw / 2, 0, z + 0.02]);
    b.box(T, uw, mr, 0.05, [cx, 0, z + 0.03]);
    const [pc, pr] = panes;
    for (const sy of [-1, 1]) {
      const y0 = sy > 0 ? mr / 2 : -h / 2 + fw + 0.02, y1 = sy > 0 ? h / 2 - fw : -mr / 2, sh = y1 - y0;
      for (let c = 1; c < pc; c++) b.box(T, mu, sh, 0.025, [cx - uw / 2 + fw + ((uw - 2 * fw) * c) / pc, (y0 + y1) / 2, z + (sy > 0 ? 0.018 : 0.03)]);
      for (let r = 1; r < pr; r++) b.box(T, uw - 2 * fw, mu, 0.025, [cx, y0 + (sh * r) / pr, z + (sy > 0 ? 0.018 : 0.03)]);
    }
    if (glass) b.box(glass, uw - 0.02, h - 0.02, 0.006, [cx, 0, z + 0.008]);
  }
  if (shutters) {
    const sw = Math.min(0.6, w * 0.46), sh = h + 0.04;
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 + cw + sw / 2 + 0.03);
      b.box("shutter", sw, sh, 0.03, [x, 0, 0.015]);
      for (const py of [-1, 1]) {
        const pcY = py * sh * 0.24, n = 9;
        for (let i = 0; i < n; i++) b.box("shutter", sw - 0.1, 0.022, 0.018, [x, pcY + ((i - (n - 1) / 2) * sh * 0.4) / n, 0.036], [-0.5, 0, 0]);
      }
      b.box("shutter", sw - 0.06, 0.04, 0.02, [x, 0, 0.04]);
    }
  }
}
