# Generations: character style brief (shared by every style agent)

## The channel
**Generations** makes 55-70 s vertical animated shorts that compare **Gen Alpha, Gen Z, Millennials, Gen X and Boomers**
(how each generation reacts to the same thing, does the same task, etc.). Characters are 2D drawings placed as flat cards
inside a painted 3D world (three.js + Remotion). They are drawn **in code with Canvas2D**, so every pose and expression
is generated, not hand-painted frame by frame.

## What the owner said (verbatim meaning)
- The most memorable look on the market is the "bean on sticks" (white bean head, no nose, stick limbs, ink-dot hands,
  plum outline, deadpan lidded eyes). We must NOT be that, but it shows what works: **simple, expressive, memorable**.
- They really liked a **retro-modern** sketch (angular mid-century shapes, flat colours, fill printed slightly off the
  line, halftone dots instead of shading).
- They disliked two earlier sketches because they were **too perfect**: perfectly round circles, even lines, a ruler-
  straight triangular fringe, and **glossy highlights**. In the bean style the lines are **not even: a stroke starts
  thick and runs thin, eyes are not perfectly round, the mouth is a little crooked**. It must feel **drawn by hand**.
- Every character of every generation must be in **one consistent style** and must **read its age instantly**.
- Later each character gets an emotion set (surprised, crying, laughing...). For now: `neutral` and `shock`.

## Hard rules
1. **Hand-drawn feel.** Use `../brush.js` for every visible line and shape:
   - `outline()` for closed contours (one stroke that starts thin, overshoots its start, heavier on one side);
   - `stroke()` for open lines (tapered ends, width jitter);
   - `blob()` / `roundPoly()` + `wobble` for shapes (never a perfect circle/ellipse or ruler line);
   - `dab()` for small filled marks (pupils, nostrils, buttons).
   Two eyes are never identical (size/height differ a little). Mouths are a bit crooked.
   Avoid `ctx.arc`, `ctx.ellipse`, `ctx.stroke` with constant width for anything the viewer looks at.
2. **No glossy highlights, no gradients, no blurs** (no `ctx.filter`). Flat fills, plus at most one shading device
   (flat shadow tone, halftone dots, or hatching), as your style dictates.
3. **Not the bean.** Do not combine: white/blank bean head + no nose + single-line stick limbs + ink-dot hands +
   lidded deadpan eyes. Also avoid the "corporate Memphis" flat-vector look (tiny heads, giant purple limbs).
4. **Expressiveness test:** the `shock` close-up must read from across a room: brows and eyes do the acting; the face
   area is big and features are bold. Neutral must still have attitude (a smirk, a raised brow, a tired lid).
5. **Age reads instantly** from silhouette + head proportions + hair + wrinkles + posture + clothing + one prop. Use the
   cues in `../gens.js` (`GENS[i].cues`). Kid = big head on a small body; Boomer = stoop, big ears/nose, wrinkles.
   Keep it affectionate, not mean. No real brands, logos or real people.
6. **Consistent system:** the same line weight, ink colour, construction rules and palette logic across all five.
   Someone should be able to draw a sixth person in the same style from your code.
7. **Code contract** (file `styles/<id>.js`, ES module, browser + node compatible, Canvas2D only, no images/fonts):
   ```js
   export const meta = { id, name, bg };                 // bg = cell background colour
   export function headBox(gen) { return { cx, cy, r } } // head centre + radius, used for close-ups
   export function drawCharacter(g, gen, { expr, seed }) // expr: "neutral" | "shock"
   ```
   Design space per character: 300 x 520 cell, centre x = 150, **soles at y = 500**; adults' crown around y 90-130,
   the kid's crown around y 210-260. Everything deterministic from `seed` (use `rng(seed)`, never `Math.random`).
   Import only from `../brush.js` and `../gens.js` (you may add your own helpers inside your file).

## How to work
- Working folder (run commands from it):
  this folder (`characters/` of the Generations kit)
- Read `brush.js`, `gens.js`, `render.mjs` and the tiny example `styles/_probe.js` first.
- Render: `node render.mjs <id>` → `out/<id>.png` (row 1: five generations full body, neutral; row 2: head close-ups,
  shock). Look at it with the Read tool after every change. For detail, render `node render.mjs <id> 2`.
- Iterate at least 4 times. Each time, judge it like a harsh art director: Is it hand-drawn or does it look vector-
  perfect? Is the age obvious with the labels covered? Is the shock face strong? Does it look like the bean? Fix the
  worst thing first.
- Edit ONLY your own file `styles/<id>.js`. Do not touch `brush.js`, `gens.js`, `render.mjs` or other styles.
  Other agents work in the same folder at the same time.
