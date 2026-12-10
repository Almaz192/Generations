# Video 08 — cast (owner: cast8). Format: `id / pose (frames) / expr — STATUS` (+ notes: anchors, scale, props)

STATUS: TODO = not drawn yet (use a stand-in); READY = drawn, use it. Sheets: `characters/out/sheet08x_{boomer,x86,mill,z17,a26,faces}.png`
(`cd characters && node sheet08x.mjs all`). All extras: `drawExtra(g, { id, outfit, colors: variantColors(outfit, v), pose, frame, expr, look })`,
cell 300×520, soles y 500, `extraAnchors(id, pose, frame).pts` (cell units), heights are real (0.0046 m per unit, `hgt` solved).
Held props are drawn ON the card (brush): bouquet, folded / open note, pencil, newspaper, phone. Paper/phone faces as noted.

## Ready — extras.js (2026-12-10)
New people (teen build, same faces as our kid versions via the same seed): `teenBoomer` (1.72 m, kidBoomer's face, side part),
`teenX` (GIRL, 1.60 m, kidX's face, permed side pony + scrunchie), `teenMill` (1.62 m, kidMill's face + round glasses, frosted spikes),
`teenZ` (BOY, 1.76 m, kidZ's face, fluffy middle-part curtains), `crush62` (1962 girl, 1.63 m, ponytail), `crushX` (1986 boy, 1.66 m, mullet).
New outfits: `teen62` (Sunday best: white shirt + tie, slacks), `teen62g` (crush62: cardigan + skirt + bobby socks), `teen86` (teenX: 80s
oversized sweater + high jeans), `teen86b` (crushX: denim jacket over a tee), `teen02` (teenMill: baggy graphic tee + baggy jeans),
`teen17z` (teenZ day: oversized hoodie), `pj17z` (teenZ in bed: plain tee; `colors.blanket` = the lap blanket). Each has 3 colour variants.
New expressions: `nervous hopeful mortified embarrassed shySmile glazed stone chatty delighted laugh gulp` (+ all old ones: `sad shock
stern judge eyebrow deadpan despair excited joy tired uhoh smug`…). `mortified`/`embarrassed` = red cheeks + heat ticks; `laugh` = ha ticks.

### 1962 (A, B)
- `teenBoomer` / `walkFlowers` (4, walk to screen-RIGHT, flip for left) / `nervous` — READY. pts.flowers = grip. Footprint 0.42.
- `teenBoomer` / `knock` (2: 0 knuckles on the door, 1 pulled back) / `nervous` — READY. Faces screen-right; pts.knock = knuckles
  (cell [259,214] ≈ 1.32 m up: put the door plane there), pts.flowers (other hand).
- `teenBoomer` / `freeze` (1, bouquet clutched up, shoulders up) / `gulp` (or `uhoh`) — READY.
- `teenBoomer` / `sofaFlowers` (2 = polite nod) / `shySmile` → `glazed` — READY. Sit contract: pts.seat (cell y 400) = the cushion top;
  bouquet across the lap (pts.flowers).
- WILTED bouquet on any of these: `colors: { wilted: true }` (drooping faded heads, fallen petals) — READY (use at "an hour" / the end).
- `dad62` (outfit `dad1962`) / `doorOpen` (1) / `judge` or `stern` — READY. pts.door = the flat hand on the door edge (screen-LEFT,
  cell [42,244]), pts.news = folded newspaper in the other hand.
- `dad62` / `armchairTalk` (2: pointing "and then!" / open hand up) / `delighted`, `excited` — READY. pts.seat (cell y 404).
- `crush62` (outfit `teen62g`) / `stairsWave` (2 = the little wave) / `hopeful` → `sad` — READY.

### 1986 classroom (C). Desk contract like writeNote/sitDesk: pts.seat = chair seat, pts.desk = desk top (the desk is 3D)
- `teenX` (outfit `teen86`) / `deskWrite` (2: 0 eyes on the paper, 1 sideways glance to screen-right) / `nervous` — READY. pts.pen = pencil
  point (yellow pencil drawn in her screen-left hand; put the 3D paper under it).
- `teenX` / `deskPass` (2: the folded paper triangle handed out to screen-RIGHT) / `hopeful` — READY. pts.note = the note.
- `teenX` / `deskHope` (1, fists under the chin, looking screen-right) / `hopeful` — READY.
- `teenX` / `sink` (2: sliding down under the desk; frame 1 lower; hands on the burning cheeks) / `mortified` — READY. The desk occludes.
- `crushX` (outfit `teen86b`) / `deskRead` (2) / `shock` → `shySmile` — READY. The OPEN note held up in front, TEXT TOWARD THE VIEWER
  ("DO YOU / LIKE ME?" + heart, "[] YES [] NO"), the pencil in his screen-left hand hovering over YES (pts.pencil = the point,
  pts.note = note centre). For a big readable close-up of the note, frame tight on pts.note.
- `crushX` / `deskBlush` (1, hands over the red face) / `embarrassed` — READY.
- `teach85` (outfit `teacher1985`) / `snatchNote` (2: 0 the screen-left hand swoops down to a desk at her screen-left and grabs the open
  note + speed lines; 1 the note pulled up by her shoulder) / `stern` — READY. pts.note. (The old video 04 `snatch` pose is a different one.)
- `teach85` / `readNote` (2 = mouth shapes, reading aloud) / `deadpan`, `judge` — READY. Readers low on the nose; the note held up at
  chin height to screen-right, its BACK to us (writing faintly mirrored through). pts.note.
- classmates: any video 04 kid id (boyCurly, girlPony, boyRed, girlBraids, boyBlond…, or teenA–F for older) in `kid84` (variants 0–4) /
  `laughPoint` (2 = laugh bounce; seated, pointing to screen-RIGHT, flip the card to point left) / `laugh` — READY. Sit contract.

### 2002 (D)
- `teenMill` (outfit `teen02`) / `typeCRT` (2 = typing) / `hopeful` — READY. Skin is one fixed tone in every pose (no screen-light tint on the video 08 people); pts.desk (desk top, deskK 0.36 like
  crtSit), pts.keys = between the hands (put the keyboard there; the beige CRT is D's).
- `teenMill` / `despairCRT` (2) / `despair`, `shock` — READY. Hands clutching the head.
- `mom02` (outfit `mom2002`) / `phoneEarChat` (2: 0 fist on hip, 1 the free hand gesturing) / `chatty` — READY. Our cordless handset at her ear.

### 2017 (D)
- `teenZ` (outfit `pj17z`, `colors.blanket`) / `bedPhone` (2 = thumbs) / `hopeful` — READY. Bed contract like bedScroll (soles line =
  mattress top, blanket over the lap); phone's BACK to us, screen lights his face; pts.phone.
- `teenZ` / `bedCheck` (3 variants: 0 slumped sideways into the pillow, phone up in one hand; 1 head back, phone face-down on the chest;
  2 hunched over the phone in the lap) / `tired` → `sad` → `stone` — READY. pts.phone.
- `teenZ` expression `stone` (dead-eyed deadpan, for "lol") — READY. Day outfit `teen17z` (hoodie) for the hook.

## Main cast (inkcolor.js) — READY
- `alpha` (2026, seated cross-legged on the bed/seat; seatY 498 = seat surface; the tablet's BACK to us, screen glow on his face):
  `tabletHold` (proud / smug) — READY; `tabletType` + `tabletTypeB` (alternate every 3-4 frames, thumbs typing; smug) — READY;
  `sendSquint` (expr `squeezeHope`: eyes squeezed shut, finger jabs SEND) — READY; `cheerTablet` (both arms up, tablet in the
  screen-right hand; happy / laugh) — READY. Old `cheer` (gold coins) is NOT for this video.
  anchors (cell px): tablet [149,432] (cheerTablet [241,338]), head [155,329], sendSquint tap [174,395]; headBox r 57.
- `millennial` = her dad 2026, seated in the armchair (seatY 404 = cushion top, feet on the floor), his glasses slid down the nose:
  `armchairTablet` (tablet up close under the nose; confused) — READY; `armchairTabletB` (held at arm's length, head back;
  expr `squint`) — READY. anchors: tablet [149,320] / [151,382], head [153,236] / [152,220].
- New inkcolor expressions (any person): `squeezeHope`, `squint`.

## Requests
(location agents append here: what they need, for which shot)
- (agent A, s1 open = the loop frame, optional) `dad62` / `armchairPaper`: seated in the armchair (pts.seat, cell y 404), a folded
  newspaper lowered onto the lap in both hands, a stern glance over it at the viewer; `stern`. Now: `sofaSit` + a 3D newspaper.
