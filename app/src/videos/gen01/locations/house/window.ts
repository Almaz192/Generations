// A classic American double-hung window (6-over-6), built into a Build in LOCAL coordinates: centred on (0, 0), wall
// plane at z = 0, facing +z. Wrap in b.at(pos, rotY, ...) to place it. Material keys used: "trim", "glass",
// optional "shutter" (outside only). `open` = true leaves the glass out (a real opening for sunlight to pass through).
import { Build } from "./kit";

export type WindowOpts = {
  w: number; h: number;            // glass opening (m)
  casing?: number;                 // casing board width (default 0.11)
  shutters?: boolean;              // louvred-look shutters left and right (exterior)
  sill?: boolean;                  // protruding sill (default true)
  panes?: [number, number];        // panes per sash: columns, rows (default 3 x 2)
  glass?: boolean;                 // add the glass pane (default true)
  depth?: number;                  // jamb depth into the wall (interior reveal), 0 = none
  stool?: boolean;                 // interior: deeper stool + apron below
};

export function addWindow(b: Build, o: WindowOpts) {
  const { w, h, casing: cw = 0.11, shutters = false, sill = true, panes = [3, 2], glass = true, depth = 0, stool = false } = o;
  const T = "trim";
  // casing
  b.box(T, cw, h + cw * 2, 0.045, [-(w / 2 + cw / 2), 0, 0.0225]);
  b.box(T, cw, h + cw * 2, 0.045, [w / 2 + cw / 2, 0, 0.0225]);
  b.box(T, w + cw * 2 + 0.06, cw + 0.03, 0.06, [0, h / 2 + cw / 2 + 0.015, 0.03]);       // head
  b.box(T, w + cw * 2 + 0.1, 0.025, 0.075, [0, h / 2 + cw + 0.04, 0.04]);                 // head cap
  if (sill) b.box(T, w + cw * 2 + 0.1, 0.045, stool ? 0.16 : 0.1, [0, -h / 2 - 0.0225, stool ? 0.06 : 0.05]);
  if (stool) b.box(T, w + cw * 2, 0.09, 0.025, [0, -h / 2 - 0.1, 0.0125]);                // apron
  if (!sill) b.box(T, w + cw * 2, cw, 0.045, [0, -h / 2 - cw / 2, 0.0225]);
  // jamb reveal (the window sits back in a thick wall)
  if (depth > 0) {
    b.box(T, 0.03, h, depth, [-w / 2 + 0.015, 0, -depth / 2]).box(T, 0.03, h, depth, [w / 2 - 0.015, 0, -depth / 2]);
    b.box(T, w, 0.03, depth, [0, h / 2 - 0.015, -depth / 2]).box(T, w, 0.03, depth, [0, -h / 2 + 0.015, -depth / 2]);
  }
  const z = -depth;   // sash plane
  // sashes: frame bars + meeting rail + muntins
  const fw = 0.055, mr = 0.07, mu = 0.022;
  b.box(T, w, fw, 0.04, [0, h / 2 - fw / 2, z + 0.02]);
  b.box(T, w, fw + 0.02, 0.04, [0, -h / 2 + (fw + 0.02) / 2, z + 0.02]);
  b.box(T, fw, h, 0.04, [-w / 2 + fw / 2, 0, z + 0.02]).box(T, fw, h, 0.04, [w / 2 - fw / 2, 0, z + 0.02]);
  b.box(T, w, mr, 0.05, [0, 0, z + 0.03]);
  const [pc, pr] = panes;
  for (const sy of [-1, 1]) {
    const y0 = sy > 0 ? mr / 2 : -h / 2 + fw + 0.02, y1 = sy > 0 ? h / 2 - fw : -mr / 2, sh = y1 - y0;
    for (let c = 1; c < pc; c++) b.box(T, mu, sh, 0.025, [-w / 2 + fw + ((w - 2 * fw) * c) / pc, (y0 + y1) / 2, z + (sy > 0 ? 0.018 : 0.03)]);
    for (let r = 1; r < pr; r++) b.box(T, w - 2 * fw, mu, 0.025, [0, y0 + (sh * r) / pr, z + (sy > 0 ? 0.018 : 0.03)]);
  }
  if (glass) b.box("glass", w - 0.02, h - 0.02, 0.006, [0, 0, z + 0.008]);
  if (shutters) {
    const sw = w * 0.46, sh = h + 0.04;
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 + cw + sw / 2 + 0.03);
      b.box("shutter", sw, sh, 0.03, [x, 0, 0.015]);
      // louvres: thin slats in two panels
      for (const py of [-1, 1]) {
        const pcY = py * sh * 0.24, n = 9;
        for (let i = 0; i < n; i++) b.box("shutter", sw - 0.1, 0.022, 0.018, [x, pcY + ((i - (n - 1) / 2) * sh * 0.4) / n, 0.036], [-0.5, 0, 0]);
      }
      b.box("shutter", sw - 0.06, 0.04, 0.02, [x, 0, 0.04]);
    }
  }
}
