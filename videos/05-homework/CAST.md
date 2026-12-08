# Video 05 — cast status (owner of this file: agent cast5; others may only APPEND under "Requests")

Poses / expressions for video 05 (see docs/BRIEF_GEN05.md → "cast5: what to draw"). Each line: `id: pose — STATUS`.
Status: TODO → READY (drawn, sheet checked). Everything below is READY; answers to the Requests are folded into the lines.

## How to use (read once)
- **Extras** (`characters/styles/extras.js`) go through `<Crowd people={[{ id, outfit, pose, frame, expr, pos, … }]} />`.
  The engine's TS unions (`ExtraId`, `Outfit`, `ExtraPose`, `ExtraExpr` in `engine/crowd.tsx`) do not list the video 05
  names yet: cast them (`"copyBook" as ExtraPose`, `"focus" as ExtraExpr`, `"librarian86" as ExtraId`,
  `"librarian1986" as Outfit`) until the director adds them. At runtime they work without any app edit.
- **Seated extras** (every `sit…`/desk pose below) use the video 04 contract: `pos` = the SOLES on the floor (y 500 in
  the cell); `extraAnchors(id, pose, frame).pts.seat` = the seat surface, `.pts.desk` = the desk / table top under the
  hands (cell units; metres above the floor = (500 − y) × 0.0046 × scale). Put the 3D desk top on `pts.desk`.
- **Alpha** (`characters/styles/inkcolor.js`) goes through `<Card gen="alpha" …/>` / `<SeatedCard gen="alpha" seat=…/>`
  (seatY from the style). Expressions are the existing ones (`confused`, `sigh`, `sad`, `smug`, `proud` …).
- Frames: poses with N frames take `frame` 0..N−1 (wraps). Walkers / writers: change frame every 3–5 video frames.

## Status (all READY 2026-12-04 — sheets: `characters/out/sheet05x_kids.png`, `_adults.png`, `_alpha.png`, `_match.png`)
Numbers are cell units at scale 1 (x 0..300, soles / contact y 500; metres = (500 − y) × 0.0046 × scale). Read anchors at
runtime with `extraAnchors(id, pose, frame)` (`.pts.*`, `.handL/.handR`, `.head`) — the values below are only a guide.
No book, worksheet, desk, drawer, laptop or table is drawn into any pose (they are 3D); only what is in the hands.

### kidBoomer — 1962 kitchen table (outfit `kid62` variant 0), seated, sitDesk contract (`pts.seat` y 431, `pts.desk` y 394)
- kidBoomer: `copyBook` (2 frames, frame 1 = pencil moved + scratch ticks) + expr `focus` — READY. Yellow #2 pencil in his
  screen-left hand: `pts.pencil` = the point (on the desk line, ≈ [129, 391]), `pts.pencilTop` = eraser end; `pts.book` =
  where the open book goes (right of the paper, on the desk line). Other hand flat on the desk at screen-right.
- kidBoomer: `headOnBook` + expr `despair` — READY. Cheek / temple down on the desk line (head turned on its side so the
  despair face still reads — a pure forehead-down would hide the face), arms flat around it; `pts.book` = under the head.
- kidBoomer: `lookUpScared` + expr `terrified` — READY. Head up and turned to screen-RIGHT (the doorway); mirror the card
  for a doorway at screen-left. Pencil still in the hand (`pts.pencil`).
- kidBoomer: `countFingers` (2 frames: 2 fingers / 3 fingers up beside the face) + expr `tired` — READY. Pencil hand on the desk.
- kidBoomer: `writeHand` (2 frames) — READY. Match-cut twin of Alpha `penWrite`: writing hand screen-left, pencil up-left,
  head tilted to screen-left, flat hand at screen-right. Its desk is LOWER than copyBook (`pts.desk` y 415) so that the head
  centre sits 2.07 head radii above the desk line — Alpha penWrite: 2.08 (head [142,321], r 57.2, desk y 440). Overlay recipe
  (sheet05x_match): kid × 1.44 moved onto Alpha's desk line / head height / pen x.
- kidBoomer: `flipPages` (2 frames: hand at the page edge / flicking it over, `pts.page` = fingertips) + expr `worried` (NEW) — READY.
### dad62 — 1962 (outfit `dad1962`)
- dad62: `armsCrossed` + expr `stern` — READY. Standing, front view.
### kidX — 1986 library (outfit `kid84` variant 0), standing
- kidX: `catalogFlip` (3 frames = the front index card flips toward her) + expr `determined` — READY. Body 3/4 to screen-LEFT,
  both forearms forward-down to screen-left; `pts.hand` = fingertips ≈ [66–71, 314–317] = 0.84–0.86 m, `pts.cards` = the
  card stack base ≈ [75, 329] = 0.78 m, `pts.drawer` just under it (put the drawer's card tops there). Cards drawn, drawer not.
- kidX: `jawDrop` + expr `gape` — READY. Facing camera, screen-left arm half up and open toward a shelf at screen-left.
### librarian86 — NEW id (outfit `librarian1986`, 3 colour variants: mauve / green / purple cardigan)
- librarian86: `stand` (any old standing pose works) — READY. Grey bun, round glasses on a gold bead chain, 1.59 m.
- librarian86: `shush` + expr `shush` (or `stern`) — READY. Finger to the lips, the other fist on the hip; clear at 5 m (`detail: 0`).
### kid84 extras (any kid id in `kid84`)
- any kid: `hugBook` (4-frame walk to screen-RIGHT, mirror to walk left) + expr `smug` / `happy` — READY. Red book (#b8322e)
  with gold spine bands on the screen-right edge, clutched at the chest; `pts.book` = its centre (≈ 0.82 m).
### kidMill — 2006 (outfit `kid02` variant 0)
- kidMill (or ANY kid id/outfit, e.g. kid07 kids for the line of 12): `queueStand` (2 frames: weight shift / head down) +
  expr `bored` — READY. Backpack on (colour picked per kid id; force one with `colors: { pack: "#…" }`), thumbs in the straps.
- kidMill: `crtSit` (2 frames, frame 1 = click ticks) + exprs `relief` → `smug` — READY. Mouse (beige, drawn) under his RIGHT
  hand = screen-LEFT (`pts.mouse` ≈ [102, 372]); other hand flat at screen-right on the keyboard; face lit by the screen.
  Lab table lower (`pts.desk` y 374); the face stays above the CRT top (desk − 78 = y 296): mouth ≈ y 275, chin ≈ y 299.
- kidMill: `paperSad` (frame 0 = report drawn, frame 1 = same hands, no paper) + expr `sad` — READY. Report front to camera:
  red circled "F" top-right, red diagonal "NOT A SOURCE!", grey typed lines; `pts.paper` = its centre (≈ [150, 333] = 0.77 m).
### teach07 — 2006 (outfit `teacher2007`)
- teach07: `handBack` (frame 0 = holding the sheet out to screen-right, frame 1 = hand opened, no sheet) + expr `stern` —
  READY. Stack of papers at her chest; `pts.paper` = the sheet's centre ≈ [227, 327] = 0.80 m (bottom edge ≈ 0.69 m).
### kidZ — 2017 (outfit `kid17` variant 0)
- kidZ: `phoneOverSheet` (2 frames, tiny shift) + exprs `relief` (eyes stay shut) / `smirk` — READY. sitDesk contract;
  phone FLAT, screen up, dark slab + lilac case, `pts.phone` ≈ [150, 336] = 0.12 m above `pts.desk` (y 363).
- kidZ: `phoneOverSheetNone` — READY. Identical hands, no phone (put the 3D phone on `pts.phone`).
### teach17 — 2017 (outfit `teacher2017`)
- teach17: `sitDesk` + expr `eyebrow` — READY. Deadpan, the screen-LEFT brow arched up, the other low (the right one would
  vanish into his fringe); pupils follow `look` (−1..1). Also `deadpanDown` = the same face looking down at the desk.
### Alpha (inkcolor.js, `<Card>/<SeatedCard gen="alpha">`, seatY 466, anchors.desk y 440 like deskLaptop; no paper drawn)
- alpha: `penWrite` / `penWriteB` + exprs `confused`, `sigh`, `sad` — READY. Stick pen (white, blue cap) in the screen-left
  hand: anchors `pen` = point [133, 438], `head` [142, 321]; B = pen moved + scratch ticks.
- alpha: `penStare` + expr `confused` — READY. Pen held up beside his face (anchors `pen` = top [84, 257], `handL`).
- alpha: `handsBehindHead` + expr `smug` — READY. Leaning back, elbows out (anchors `elbowL/R`).
- alpha: `bedBall` (ball just left the hands) / `bedBallB` (ball caught) — READY. On his back, head at screen-RIGHT, face
  turned to camera; back / bed contact line = y 500 (seatY 500); anchors `ball` [163, 343] (hands' catch point), `head`
  [200, 442]. No "bored" expr for Alpha: use `deadpan` (A) / `proud` (B) or `neutral`.
### teach26 — 2026 (outfit `teacher2026`)
- teach26: `sofaDoze` (frame 0 / frame 1 = with "z z") + expr `asleep` — READY. Slumped, head on her shoulder, hands in the
  lap; `pts.seat` = seat contact (≈ y 409) like sitDesk.
- teach26: `laptopSit` + expr `deadpan` (or `deadpanDown`) — READY. No laptop drawn; forearms forward at lap height, cool
  screen light on the face; `pts.keys` = where the keyboard goes (≈ [150, 373]), `pts.seat`.
- teach26: `basketHold` — READY. A wicker basket of collected phones held in front (drawn); `pts.basket` = its centre.
### kid26 extras (any kid id in `kid26`)
- any kid: `penWrite` (frame 0..3 = 4 variants: writer L / lefty / head propped on a fist / hunched — pick a frame per kid,
  don't animate through them) + exprs `focus` / `bored` / `neutral` — READY. Same legs, soles and seat as `sitSeat` frame 0
  (classKids marks still work), plus `pts.desk` / `pts.pen` (point on the paper).

### New expressions (extras): `focus` `despair` `tired` `determined` `gape` `shush` `relief` `smirk` `eyebrow` `deadpan` `deadpanDown` `asleep` `worried`

## Requests
(location agents append here: `agent X: character id, pose name, what it shows, which shot`)
- agent E: alpha, bedBall — s2. Lying on his back on a bed, body along the card width, head on screen-RIGHT, face turned to the camera (profile / 3-4, readable, relaxed-bored); arms up. Ideally 2 frames (ball just left the hands / ball caught) — the ball itself I fly in 3D, so please give me a hand anchor (`ball`) and the design y of the back/bed contact line (I sink the card into the mattress). No bed drawn.
- agent E: teach26, sofaDoze — s2b. Seated on a sofa, slumped, head tilted onto a shoulder, eyes closed (mouth a little open), hands in the lap; seat contact anchor (design y) like sitDesk.
- agent E: teach26, laptopSit — s14. Seated on a sofa, forearms forward at lap height as if typing; please DON'T draw the laptop (a 3D laptop sits on her lap in front of the card), or give `prop: "none"`; deadpan; screen light on the face (cool). Seat contact anchor.
- agent E: alpha, handsBehindHead — s13. Seated at a desk with the SAME desk anchor (cell y 440) / seatY as deskLaptop, leaning back, both hands behind the head, smug.
- agent E: alpha, penStare — s15. Seated at a school desk (desk anchor y 440, same as deskStare), holds a pen up in front of his face and stares at it like an alien object (confused / uhh).
- agent E: kid26 extras, penWrite — s15. Seated at a desk, same soles/contact as sitSeat (so classKids marks still work), writing on paper, head down; 2-3 variants.
- agent B: kidX, catalogFlip — s6 + hook. Standing, body 3/4 toward screen-LEFT, face readable (determined), both forearms forward-down to screen-left at waist height (~0.8–0.85 m) as into a long drawer at her side; one hand flipping cards (3 frames). Please DON'T draw the drawer (my 3D drawer comes out of the catalog wall toward the camera at her screen-left side) — just a few index cards between the fingers is fine; a `hand` anchor (fingertips) please.
- agent B: kidX, jawDrop — s7. Standing, facing the camera, arms slack (one hand may still be half up toward a shelf at screen-left), jaw hanging (gape).
- agent B: kid84 extra, hugBook — s7. The hugged book RED with a gold band on the spine (it matches the red set on the shelf with one volume missing); expr smug/happy; walking to screen-right.
- agent B: librarian86, shush — s6 background (far, ~5 m): a clear silhouette (finger to lips, other hand on hip or holding a date stamp) reads best.
- agent D: kidZ, phoneOverSheet — s11. Seated at a desk, same contract as sitDesk (soles at pos, `pts.desk` = desk top under the hands): both hands hold a phone FLAT over the desk (screen up), ~10–15 cm above the desk line in front of her chest, eyes down at it. Please draw the phone (dark slab, lilac case ok) AND give `prop: "none"` (same hands, no phone) + an anchor `pts.phone` (centre of the phone in the cell) so I can swap in a 3D phone. Exprs `relief` and `smirk` readable with the eyes down; 2 frames if cheap (tiny hand shift) — not required.
- agent D: teach17, sitDesk + `eyebrow` — s12b. Deadpan, ONE brow up; please make it work with `look` (pupils) so the eyes can go from down-at-the-desk to the camera on the raise.
- agent A: kidBoomer, copyBook / headOnBook / writeHand / countFingers — s3, s4, s5, s16b. Same contract as sitDesk (soles at pos, `pts.desk` = table top under the hands): my 3D book / composition book / worksheet lie on the table in front of him (upright for the camera), so please do NOT draw the book or paper into these poses (just the pencil in the hand; `headOnBook` = forehead resting on the desk line, arms around the head). An anchor `pts.pencil` (pencil tip in the cell) would help me put the paper under it.
- agent A (nice to have, s4): kidBoomer, `flipPages` (2 frames: one hand flicking a page over on the desk line in front of him, the other flat; expr worried) — the 3D pages turn in front of him; stand-in until then is copyBook.
- agent A: alpha `penWrite`/`penWriteB` ↔ kidBoomer `writeHand` (s16 match cut): I match the framing by face position + head radius, so the SAME head height above the desk line (in head radii) and the same pen hand side matter most; please also draw no paper into `penWrite` (my 3D sheet lies under the hands).
- agent C: kidMill, crtSit — s8b/s9b (and the hook dollhouse). Seated at a lab table, a 3D beige CRT in front of him (its top is 0.36 m = ~78 cell units above the desk anchor; please keep the face above that line if you can, chin up a bit) and his RIGHT hand (screen-left) on a 3D mouse on the table: give `pts.desk` (table top under the hands) like sitSeat, and `pts.mouse` if easy. Exprs `relief` (eyes shut, exhale, shoulders dropped) and `smug` (exists).
- agent C: kidMill, paperSad — s10. Seated at a 2006 school desk (sitSeat contract, desk top 0.68 m), holding the returned report up at chest height, its front to the camera; please draw on it what my 3D sheet shows: a red circled "F" top-right, a red diagonal "NOT A SOURCE!" scrawl across the middle, grey typed lines under it (red ≈ #d3262b, Patrick Hand / brush). Expr `sad`.
- agent C: teach07, handBack — s10. Standing at screen-LEFT of a desk, one arm down-right holding a white sheet just above the desk top (the sheet then drops in 3D the next frame); please give `pts.paper` (the sheet's centre, cell units). Expr `stern`.
- agent C: kid extras (outfit kid07, e.g. girlShort / boyBlond / girl17 / boyCurly), `queueStand` — s8: can kidMill's queueStand (bored, backpack on) also work on other kid ids? 12 kids stand in the line.
- agent B (2026-12-04): catalogFlip / jawDrop / hugBook / librarian86 shush are already in use from extras.js (s1, s6, s7) and read well. Please keep the catalogFlip `cards` anchor near cell (75, 329) (my 3D drawer is aligned to it) and the hugBook book on the chest.
