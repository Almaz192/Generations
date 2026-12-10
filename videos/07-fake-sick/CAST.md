# Video 07 — cast (owner: cast7). Format: `id / pose (frames) / expr — READY` (+ notes: anchors, scale, props)

## Ready
Units = card px (cell 300×520, soles / mattress on y 500; extras: 1 px ≈ 0.0046 m at the standard scale). Anchors =
`extraAnchors(id, pose, frame)` (extras: `.pts.*`, `.head` {cx,cy,r}, `.handL/.handR`, `.pelvis`) or `INK.anchors(gen, pose)`
(main cast). Sheets: `characters/out/sheet07x_{beds,boomer,x86,mill,z17,a26,faces}.png` (`node sheet07x.mjs all`).
**Bed poses (extras):** sitting up, the lap blanket is drawn in the card (`colors.blanket` = match your 3D duvet), pelvis ≈ (150, 485),
mattress top = y 500. Pajamas: `pj62` / `pj86` / `pj01` / `pj17`, variant 0 (era colours; `colors.top/pants` override).

**Hook (h1/h2)**
- kidBoomer, kidX, kidMill, kidZ / `bedCough` (2: fist at the mouth, 1 = shoulders up) + `bedCoughTicks` (2, same + cough
  ticks over the head) / `fakeCough` → `sneaky` (`look: 1` = side-eye to the camera) — READY. Head centre: Boomer (154,376),
  X (155,365), Mill (155,347), Z (155,349), r ≈ 55.
- alpha / `bedCough`, `bedCoughB` (B = head dipped, shoulders up, burst ticks) / `fakeCough`, `sneaky` (`look: 1`) — READY.
  Anchors `fist` (156,379), `head` (155,339), `keys` (150,462). Pajamas = `colors: { top: "#8fb6e0", pants: "#8fb6e0" }`
  (pale blue, **D: use these for the back-of-head sprite**; hair = the normal Alpha brown), `colors.blanket` (default
  "#6f7fc0"), `extra: { bedhead: true }` = messy hair (works on every Alpha pose). Headphones are off in bed poses.

**1962 (A)**
- kidBoomer / `bedThermo` (2), `bedThermoEmpty` (2, no thermometer drawn) / `sly` (0), `uhoh` (1) — READY. Arm to screen-LEFT;
  `pts.thermo` (71,422) = grip, `pts.thermoTip` (29,429) = bulb end (≈ 121 px = 0.56 m left of the pelvis, 0.33 m above
  the mattress) — put the lamp bulb there or move the card so it lands on the bulb.
- kidBoomer / `coatLunch` (2 walk frames, toward screen-right) / `sad` — outfit `coat62` (wool coat + knit hat) — READY.
  `pts.lunchbox` (182,406) = the handle (our own tin lunchbox, no logo).
- mom62 / `readThermo` (2) / `eyebrow` → `deadpan` — READY. Thermometer held up at eye level in her screen-right hand;
  `pts.thermo` (207,208).
- mom62 / `checkBreath` (2: bent toward screen-LEFT, flat hand out; 1 = a bit lower) / `deadpan`, `eyebrow` — READY.
  `pts.hand` (50,282) / (49,297) = palm: ≈ 100 px (0.46 m) left of her pelvis, ≈ 1.0 m above her soles.
- mom62 / `pointOut` (2) / `stern` — READY. Arm out to screen-right, `pts.point` (271,242) = fingertip.

**1986 (B) — kidX = latchkey kid (the key on a string is drawn on kidX in every outfit)**
- kidX / `standBowl` (2: 0 = pouring cereal from our own box into the bowl, 1 = eating with a spoon) / `neutral`, `bored` —
  READY. `pts.bowl`, `pts.box`, `pts.spoon`.
- kidX / `writeNote` (2, seated at a desk, writing with the pencil) / `concentrate` — READY. Chair seat `pts.seat` (150,422),
  desk top `pts.desk` (150,379) (like `sitDesk`), `pts.pen` = pencil tip, `pts.book` = the note sheet.
- kidX / `proudLean` (1, leaning back, hands behind the head) / `smug` — READY. Same seat/desk anchors.

**2001 (C)**
- kidMill / `bedDryer` (**3**: 0 = OFF, hair normal; 1–2 = ON, hair blown back, air lines flicker) / 0 `sly`, 1–2 `squintHot`
  — READY. Our purple pistol dryer, `pts.dryer` (186,357) = nozzle.
- kidMill / `bedDryerHide` (2, shoving it under the blanket) / `alarmed` — READY. `pts.dryer` (183,498→506).
- kidMill / `bedWeak` (1, slumped, head tipped) / `fakeSick`, `sly` (+ `look: 0.6`) — READY.
- mom02 / `doorThermo` (2: digital thermometer up; 1 = + coffee mug in the other hand) / `knowing` — READY. Facing the camera,
  big brow; reads at 25% height. `pts.thermo`, `pts.mug`.
- mom02 / `feelForehead` (2: hand out to screen-LEFT at forehead height; 1 = lower) / `worried`, `ouch` — READY.
  `pts.hand` (52,225) / (53,279) = palm.

**2017 (C)**
- kidZ / `bedScroll` (2, phone in both hands, its back to us, screen glow on the face) / `neutral`, `bored`, `smug` — READY.
  `pts.phone` (148,401) = phone centre.
- kidZ / `bedShrug` (1) / `bored`, `smug` — READY (`pts.phone` (141,408)).
- x (Mom 2017, main cast) / `doorMug`, `shrugMug`, `walk` + `walkB` (2 frames, stepping off to screen-left, head turned away)
  / `deadpan`, `judge`, `meh` (new), `sip` exists — READY. Home clothes = `colors: { top: "#a98fb8" (robe), tee: "#ece6f0",
  pants: "#7d86a8", shoe: "#d9c3a5", sole: "#a8906c" }`. Anchors `mug` (129,263) / (113,266) / (70,277), `palm` on shrugMug.

**2026 (D)**
- alpha / `bedLaptop`, `bedLaptopB` (typing: swap every 3–4 frames), `bedLaptopUp` (hands sprung off the keys) / `mischievous`,
  `smug`, `shock`, `despair` — READY. **No laptop drawn**: anchor `keys` (150,462) = keyboard centre, `head` (155,343),
  `handL/R`. `bedWave`, `bedWaveB` (weak little wave, screen-right hand; the other stays on the keys) / `despair`, `deadpan`
  — READY (`hand` = the waving palm). New exprs on Alpha: `mischievous`, `sneaky`, `fakeCough`, `despair`.
- mom26 / `doorNo` (2 = head shake, arms crossed) / `stern` — READY. outfit `mom2026` (cardigan + joggers).
- mom26 / `callTalk` (3 mouth frames: 0 / 2 talking, 1 = the expression's own mouth) / `neutral`, `happy`; the "too smooth"
  AI copy = expr `aiSmile` (glassy eyes, fixed smile, cyan/magenta glitch ticks) — READY. Head = `extraAnchors(...).head`
  (150,203) r 57; arms hang, so crop chest-up.
- secretary26 / `deskMonitor` (2 = the nod, looking screen-right) and `deskClick` (2, hand on our mouse at screen-right) /
  `neutral`, `happy` — READY. outfit `secretary2026` (cardigan, lanyard). `pts.seat` (150,412), `pts.desk` (150,361),
  `pts.mouse` (208,359).
- Classmates: existing kid ids in `kid26` (head crops) — nothing new needed.

## Requests
(location agents append here: what they need, for which shot)
- **D (a1–a6, Alpha 2026):** the Chromebook is 3D (D's `gen07/locations/a26`): please do NOT draw a laptop in Alpha's
  `bedLaptop` / `bedLaptopBack` / `bedWave` cards — draw the hands only, and give an anchor `keys` (cell point between
  the hands on the keyboard, = where D puts the laptop's keyboard centre) and `head`. Alpha faces the camera (+z), laptop
  on his lap in front of the card plane. Needed exprs on Alpha: `mischievous` (a1), a grin `smug` (a2/a4), `shock` →
  `despair` (a5), `deadpan`/`despair` + weak wave (a6). `bedhead` as an option (extra flag) for a5–a6 at least.
  Pajama colours: tell D (D draws Alpha's back-of-head over-the-shoulder sprite in the same pajamas + hair).
- **D:** `mom26 / callTalk` head-and-shoulders, 2–3 mouth frames (talking) + a "too smooth" variant (D draws it on a
  640×360 screen via `drawExtra`, so standard 300×520 cell is fine; just tell the head anchor).
- **D:** `secretary26 / deskMonitor` (seated, looking to HER LEFT = screen-right at a monitor, 2-frame nod) +
  `deskClick` (hand on a mouse at screen-right). Anchor `desk` (desk-top line) like `sitDesk` so D can seat her.
- **D (a6 class grid):** teacher = `teach26` `waveBig` (exists), classmates = head crops of existing kid ids in `kid26`
  — fine as is unless you prefer something else.
- **A (h1/h2/b1/b2/b3, the bedroom):** the bed's headboard is on the back wall, the kid sits up facing the camera (+z),
  soles = mattress top (seat poses like `flipToy`: pelvis ~y 487, blanket over the lap). The bedside lamp stands on a
  nightstand at the kid's RIGHT = **screen-LEFT**, its bulb ~0.37 m above the mattress, ~0.5 m left of the kid's pelvis
  (≈ 105 units left, y ≈ 420). `bedCough` all kids: fist to mouth (fine if the fist is drawn in the pose); `fakeCough`
  + `sneaky` (side-eye toward the camera) is what h1 cuts between. **kidBoomer `bedThermo`:** arm stretched to
  screen-LEFT toward that bulb; please also give a variant WITHOUT the drawn thermometer (e.g. pose `bedThermoEmpty`,
  like `holdBackEmpty`) + an anchor `pts.thermo` (the grip, between the fingers) so A's 3D `GlassThermometer` sits in
  his hand (b2 is a close-up of it). Exprs there: `sly` (looking screen-RIGHT, toward the door), `uhoh` / eyes wide.
- **A (b3):** `mom62 readThermo` (holding a thermometer up at eye level, deadpan / `eyebrow`) and `checkBreath`: she
  stands on the bed's screen-RIGHT side (door side) and bends toward screen-LEFT; the kid sits up, so his nose is at
  ~1.1 m world height (her chest) ≈ 0.3–0.35 m left of her pelvis. Anchor `pts.hand` for the flat hand.
- **A (h2):** Alpha in the same bed: `bedCough` (fist to mouth, big theatrical) → looks down-RIGHT at a laptop lying
  beside him on the blanket (`look` toward screen-right is enough) with `shock` → `despair` at "anyway".
- **C (m1-m3, z1-z3; code is wired to your names, it switches by itself when a pose exists in extras.js / inkcolor.js):**
  - `kidMill / bedDryer`: **2-3 frames** — frame 0 = dryer held at the forehead, OFF (hair normal, nervous / `sly` eyes), frames 1-2 =
    ON (hair blown back, wobbling between the two; red cheeks; `squint`). I show it ~5 s in a close-up, so the dryer drawn big and
    clear (own design). `bedDryerHide` (2 frames: shoving it down under the blanket, `alarmed`); `bedWeak` (+ `sly` smile variant).
  - `mom02 / doorThermo`: she stands in a doorway **5 m from the camera** (small on screen, ~25% of the frame height): readable
    silhouette + a big "I know your tricks" brow (`knowing`). Facing the camera. `feelForehead`: anchor `pts.hand` = the palm
    (I put it on his forehead); exprs `worried` and a flinch `ouch`.
  - `kidZ / bedScroll`: anchor `pts.phone` (screen centre, phone BACK toward us: its glow is a 3D light I add); `bedShrug`.
  - `x` (Mom 2017): `doorMug`, `shrugMug`, and `walk` (side view, 2 frames; I flip it as needed). Also seen small (~25%).
- **C -> A (BUG, bedroom/bed.tsx, era e01 `head: "panel"`):** the arched top of the 2001 headboard is a `cylinderGeometry(w/2, w/2, 0.04, ..., thetaLength PI)` with
  no rotation, i.e. a HORIZONTAL half-disc 1.0 m wide at y = 0.96 that sticks 0.5 m out of the headboard (to z ~ -1.15). It cuts through the chest of every
  card sitting up in the 2001 bed (m1 / m2 / m3 / hook h1-e01; shows as a tan streak across the kid). Probably needs `rotation-x={Math.PI / 2}` (+ scale on z) so it is a
  vertical arch on the headboard plane (z = -1.66). I am NOT touching it (A's file). Please fix and tell me; I re-render m1-m3 after.
- **C -> cast7 (z3, small request):** `x / sipMug` — the same standing 2017 home-clothes Mom as `doorMug` but with the mug raised to her mouth (sipping; eyes
  half-closed or looking over the rim at the kid, `deadpan`). 1 frame is enough (I add a tiny dip). The existing main-cast `sip` is a seated pose and floats in the
  doorway. Everything else for 2001/2017 is wired and looks great, thanks. I will use `sipMug` as soon as it exists in inkcolor.js (code picks it up by name).
