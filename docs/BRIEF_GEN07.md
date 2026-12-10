# Brief for agents — video 07 "How did every generation fake being sick to skip school?" — v2 (2026-12-10, script v2)

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 49.3 s = 1478 frames) for the channel
"Generations": hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion.
Videos 03–06 built most of what you need. **Reuse them** (owner's rule: old assets first, re-dress them so it is not
obvious). Each location agent builds its locations AND the final shots of its act in one go. Quality comes first.

## The video in one paragraph (v2 — the script changed; anything in your old notes about "cereal + TV game show",
"wall phone mom voice", "texting Mom from upstairs", "Chromebook dinged" or the hook's "school showed up anyway" is DEAD)
Every generation has its OWN era-typical trick. Hook (one question): ONE bed by a bedside lamp; the room waves 1962 →
1986 → 2001 → 2017 → 2026, each era's kid fake-coughing. 1962 (strict parents, glass thermometer): the Boomer boy holds
the thermometer to the hot lamp bulb too long — 108 °F; Mom checks he's breathing and sends him to school (porch, lunchbox,
bus). 1986 (latchkey kid): nobody home, Mom and Dad already at work; the Gen X girl writes her own sick note at the
kitchen table and signs Mom's signature — she's been practicing it for weeks (a notebook page full of signatures).
2001 (Mom at home, checks): the Millennial boy blasts a hair dryer on his forehead right before Mom walks in; Mom feels
it and lets him stay home. 2017 (soft parents): the Gen Z girl doesn't fake anything — tells Mom (main-cast Gen X adult)
she doesn't feel like going, Mom shrugs "okay". 2026 (AI): Mom says no; Alpha has AI copy her voice and call the school;
the school buys it… then sends a link to join class from home; he ends up in a video class in pajamas; the camera pulls
back to the hook's framing of the bed (loop).

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `docs\OWNER_RULES.md`, `docs\QA_CHECKLIST.md`, `docs\DECISIONS.md` (every «Отзыв
  владельца» and «Мерцание 3D» is a hard rule), `docs\SCENE_PLAN.md` §3 (camera).
- `videos\07-fake-sick\shotlist.md` — ALL shots: frames, what we see, camera. Voice `videos/07-fake-sick/voice/words.json`.
- `docs\BRIEF_GEN06.md` — same hard rules, render-safety, stills command, shot contract (paths change 06 → 07). Read it.
- Engine: `app\src\engine\index.ts` (`<Shots>`, `<Card>`/`<SeatedCard>`, `<Crowd>`, camera keys `engine/camera.ts`,
  assets, `<LookRig look sunWorld keyColor …/>` — NOTE `keyColor`, never `key`).
- **Reuse map (verified):**
  - room box `RoomShell` + rigs: `app/src/videos/gen03/locations/rooms/` (`layout.ts` RIGS/marks, `furniture.tsx`:
    TableLamp, FloorLamp, Drapes, MiniBlinds, FairySwag, Frame…; `bedroom17.tsx` Bedroom17, `kitchen02.tsx` Kitchen02
    + PhoneDock + WallClock, `living02.tsx`, `living17.tsx`, `crt.tsx`);
  - `gen06/locations/c98/bedroom98.tsx` Bedroom98 (+ shell98/props98), `gen05/locations/alpha26/bedroom26.tsx`
    Bedroom26 (+ `gadgets.tsx` Laptop26, `art.ts` drawScreen26, `laptopScreenPoint`), `gen05/locations/z17/nook.tsx`;
  - `gen05/locations/kitchen62/` Kitchen62 + `WallPhone62` (props.tsx), `gen06/locations/e26/kitchen26.tsx`;
  - `gen06/locations/living/room.tsx` `<LivingRoom era tod tvScreen …/>` (strip Christmas: `gifts={false}` etc.), `tv.tsx`
    EraTV, `layout.ts` LIVING_MARKS/SOFA/TVS, `people.ts`, `d15/tv15.tsx` (how TV content is drawn);
  - exteriors: `gen03/locations/street/` (Street.tsx, house.tsx per-era houses with porch, marks.ts, era cars), `gen01/locations/HouseExterior.tsx`;
  - school: `gen04/locations/school/` (Classroom × eras, hallway.tsx), `gen05/locations/school06/`;
  - screens: `gen03/locations/screens/` (SmartPhone 2017/2026, apps.ts drawApp, glow.tsx ScreenGlow, hands.ts, common.ts
    useDrawTexture + makeScreenMaterial), `gen04/locations/props/gadgets.tsx` (SchoolLaptop), `gen05/z17/phone.tsx`.
  - characters: `characters/styles/extras.js` (`kidBoomer kidX kidMill kidZ`, `mom62 mom84 mom02 dad*`, `teach26`,
    `principal68`, outfits `pajamas xmasPJ kid62 kid84 kid02 kid17 kid26 mom1962 mom1984 mom2002`, poses
    `bedScared flipToy hidePhone phoneEar tvSit sofaDoze laptopSit holdMug doorSad waveBig …`), main cast
    `characters/styles/inkcolor.js` (Alpha `bedBall handsBehindHead deskLaptop tabletDream`, Gen X `couchPhone couchSip sip
    standKeys`), sheets `characters/out/sheet0{3,4,5,6}x_*.png`, `videos/05-homework/CAST.md`, `videos/06-santa/CAST.md`.

## Director's files (read-only for everyone)
`app/src/videos/gen07/Gen07.tsx` (merges acts, checks they tile `[0, TOTAL)`), `timeline.ts` (`B` beats: shot boundaries
`B.h1 B.h2 B.b1 … B.a6 B.end` + word beats), `eras.ts` (`Era7` = e62 e86 e01 e17 e26, `ERA_GRADE`, `eraGradeIn`,
`ERA_XFADE`), `Captions.tsx` (title + generation label + captions burned in — do NOT draw text at the top yourself),
`acts/common.tsx`, `Root.tsx` (Gen07 is registered). Need another word beat? `T.at("word#n")` in your own file.

## Who owns what (each file has ONE writer)
| agent | files | act file → shots [frames) |
|---|---|---|
| **cast7** (characters) | `characters/styles/extras.js`, `characters/styles/inkcolor.js`, `characters/sheet07x.mjs`, `characters/out/sheet07x_*.png`, `videos/07-fake-sick/CAST.md`, the ExtraPose/ExtraId/Outfit/expr type unions in `app/src/engine/crowd.tsx` (lock it) | — |
| **A** (the bedroom × 5 eras, hook, 1962 in the room) | `app/src/videos/gen07/locations/bedroom/*` | `acts/hook.tsx` → h1 [B.h1,B.b1); `acts/a62.tsx` → b1 b2 b3 [B.b1,B.b4) |
| **B** (house exterior 1962 + bus, the 1986 kitchen, the sick-note inserts) | `app/src/videos/gen07/locations/house/*` | `acts/ax.tsx` → b4 x1 x2 x3 [B.b4,B.m1) |
| **C** (2001 + 2017 in A's bedroom: hair dryer, Mom checks; Gen Z + Mom at the door) | `app/src/videos/gen07/locations/mz/*` (props: hair dryer, mugs, anything extra) | `acts/am.tsx` → m1 m2 m3 [B.m1,B.z1); `acts/a17.tsx` → z1 z2 z3 [B.z1,B.a1) |
| **D** (Gen Alpha 2026: Chromebook + its screens, school front office, finale) | `app/src/videos/gen07/locations/a26/*` | `acts/a26.tsx` → a1 a2 a3 a4 a5 [B.a1,B.end) |

Old `locations/z17/*` (a 2017 kitchen) is not used any more (C may reuse pieces, then delete it).
Your act file holds a placeholder or old v1 code: replace it, keeping the export name and EXACTLY its frames (use the
`B.*` beats, never literal numbers). The `SickRoom` door must be usable: C and D need a person standing IN the doorway.
Test compositions only if really needed (`gen07/tests/<Tag>Test.tsx` + ONE `<Composition
id="Gen07<Tag>" …/>` in `Root.tsx`: Root is shared — add a row to `docs/LOCKS.md` first, re-read Root right before
editing with the Edit tool, tsc, remove your LOCKS row). **Shared files** (`characters/*`, `app/src/engine/*`, `tools/*`,
`Root.tsx`) are used by other chats running right now (video 08 is being built in parallel in this same folder): lock
them in `docs/LOCKS.md` before editing and every existing drawing must stay bit-identical. Never touch `gen08` files.

## Cross-agent pieces (write these FIRST, then put `// READY` on line 1 of the file)
- **A → `gen07/locations/bedroom/index.ts`: `<SickRoom era light? lampOn? lite? front? />`** — ONE bedroom box (reuse
  `RoomShell` + video 03/05/06 bedroom pieces), centred on the origin, floor y = 0, open front toward +z. **The bed, the
  nightstand and the bedside lamp stay in the SAME place in every era** (the hook waves through eras in one composition;
  the last shot of the video pulls back to that composition). `era: Era7` swaps wallpaper/paint, floor/rug, bedspread +
  pillows, the lamp (1962: a lamp whose shade is off/tilted so the BARE BULB glows — the "hot light bulb"; 1986 brass
  lamp; 2001 lava-ish lamp or plain; 2017 fairy lights + small lamp; 2026 LED strip + a slim lamp), posters/toys/era
  props (1962 pennant + model plane + radio; 1986 posters (no real bands), boombox, cassette; 2001 CRT TV/console-ish, inflatable
  chair; 2017 string lights, ring light, posters; 2026 gaming desk, LED strip, plush). Daylight from a window (school
  morning). Export `SICKROOM_MARKS`: bed top height, the sitting-up-in-bed spot for kids AND for Alpha (Alpha is "chibi",
  scale ≈ 0.78 — see gen05 a26), the lap point (where a laptop/phone sits), the lamp bulb position, the door side, the hook
  camera (`HOOK_CAM` pos/look/fov — D's a6 ends on it), card light (`gain`, `tint`) per era. Until READY, C/D build their
  other pieces (screens, kitchen, office) and use a stand-in (gen03 Bedroom17 / gen05 Bedroom26), then switch.
  Also export the 3D **`GlassThermometer`** prop `{ reading: 94..108, pos, rot, scale }` (glass tube, silver line, printed
  scale with numbers 94–108 drawn with the brush kit / channel font) — A uses it in b2; cast7 draws the small hand-held
  version in the cards.
- **cast7 → `videos/07-fake-sick/CAST.md`:** the list of new pose / expression / outfit / prop names per character, each
  marked `READY` when drawn. Location agents start with existing poses as stand-ins and switch when READY. Missing
  something? Append a line under "Requests" in `CAST.md` (the only shared file you may append to).

## cast7: what to draw (brush kit only; every existing drawing stays bit-identical — hash-compare before/after)
Resume from `videos/07-fake-sick/cast7_wip/` (your earlier unfinished work, moved out of the shared files: `extras.js.wip`,
`extras.diff`, `sheet07x.mjs`) — re-apply what is still needed under a LOCK, drop what v2 no longer needs.
- **All kids + Alpha, sitting up in bed, blanket over the lap (shared base like `flipToy`):** `bedCough` (fist to mouth,
  shoulders up) for **kidBoomer, kidX, kidMill, kidZ, Alpha**; exprs `fakeCough` (eyes squeezed, cheeks puffed) and
  `sneaky` (side-eye at the camera, half smile). Era pajamas (`pj62/pj86/pj01/pj17` or `pajamas` + colours).
- **kidBoomer (1962):** `bedThermo` (+ `bedThermoEmpty` without the drawn thermometer, anchor `pts.thermo`; arm stretched
  to screen-LEFT toward the bulb; `sly` → `uhoh`), `coatLunch` (2-frame trudge, winter coat + cap, lunchbox; sad).
- **mom62:** `readThermo` (thermometer at eye level; deadpan/eyebrow), `checkBreath` (bends, flat hand at bed height,
  anchor `pts.hand`), `pointOut` (in a doorway pointing away; stern).
- **kidX (1986, ~11, latchkey: a house key on a shoelace round her neck — an outfit flag `latchkey`):** `standBowl`
  (standing, pouring/holding a cereal bowl; neutral, alone), `writeNote` (seated at a table, writing with a pencil, the
  other hand holding the paper; expr `concentrate` — tongue out at a corner, eyes down; anchor `desk` like `sitDesk`,
  `pts.pen`), `proudLean` (seated, leaning back, arms crossed or hands behind the head; `smug`).
- **kidMill (2001, ~10):** `bedDryer` (sitting up, both hands holding a hair dryer pointed at his own forehead — draw the
  dryer IN the card, own design, no brand; hair blown back; expr `squint` + red cheeks), `bedDryerHide` (shoving it under
  the blanket, `alarmed`), `bedWeak` (lying back, weak, eyes half closed — `fakeSick`) + a `sly` variant.
- **mom02 (2001):** `doorThermo` (standing, thermometer up in one hand, the other on the hip; expr `knowing` — "I know
  your tricks"), `feelForehead` (bends forward, palm out at bed height, anchor `pts.hand`; exprs `worried`, a flinch
  `ouch`/surprised).
- **kidZ (2017, ~13):** `bedScroll` (lying back against the pillows, phone held above/in front of the face, thumb on it,
  totally relaxed; `neutral`, `bored`, `smug`), `bedShrug` (same, one shoulder shrug, eyes on the phone).
- **Gen X main cast `x` as the 2017 mom (pajama-ish home clothes, robe or hoodie):** `doorMug` (standing in a doorway,
  coffee mug at chest; `deadpan`), `shrugMug` (shrug with the mug, "okay"; `meh`), and walking off (2 frames, side view).
- **Alpha (main cast, pajamas + `bedhead` option):** `bedCough`, `bedLaptop` (hands only on the keys — the Chromebook is D's
  3D prop; anchors `keys`, `head`; `mischievous` → `smug` → `shock` → `despair`), `bedWave` (weak wave; `deadpan/despair`).
- **mom26 (NEW: Alpha's mom, ~36, modern casual):** `doorNo` (standing in a doorway, arms crossed, 2-frame head shake;
  `stern`), `callTalk` head-and-shoulders (2–3 mouth frames + a "too smooth" AI variant; D draws it into a screen).
- **secretary26 (NEW: school office lady, ~55, cardigan, glasses on a chain):** `deskMonitor` (2-frame nod), `deskClick`.
- **Classmates for the video grid:** head crops of existing kid ids in `kid26` outfits.
Read the **Requests** in `CAST.md` from A and D (still valid for the bedroom geometry: lamp at screen-LEFT, door side
screen-RIGHT). Order: `bedCough` ×5, kidBoomer, mom62, kidMill + mom02, kidX, kidZ + x, Alpha + mom26, secretary26.
Mark READY as each works. Sheets: `characters/out/sheet07x_*.png`.

## Shot contract (owner's rules, hard)
- **Era changes** — the first shot of b1 (e26→e62: the hook ends in 2026), x1 (e62→e86), m1 (e86→e01), z1 (e01→e17),
  a1 (e17→e26) use `xfade:
  ERA_XFADE` and `grade: eraGradeIn(era, prevEra, from)`. Everything else `ERA_GRADE[era]`. The hook waves through all five.
- **Shots ≥ 1 s, average 2–3 s; one slow, smooth move per shot** (glide ≥ 40 frames; background ≤ 8 px/frame). Only the
  hook (h1, h2) may move faster. No flash transitions, no whips, no camera attached to a shaking object. Faces front-on or
  from the side, never from behind. Every person has a readable emotion. No crossfades inside a 3D shot other than the era wave.
- **Show it at the word:** what the voice names is on screen when it says it (thermometer, light bulb, 108, Mom,
  breathing, school bus, the empty kitchen + "AT WORK" note, the sick note, the signature, the page of practiced
  signatures, Mom with the thermometer, hair dryer, forehead, Mom's palm, phone, Mom at the door, "okay" shrug, Mom's
  "no", AI, Mom's voice, the call, school office, EXCUSED, link, JOIN, class, pajamas).
- **Paper and screens always face the one who reads them**; screen close-ups are over the reader's shoulder / from their side.
- **Screen space:** top ~420 px = title/generation label (no key face there). Captions at y ≈ 1250–1500 px. Keep faces
  and key action in y ≈ 450–1200.
- **Lived-in frames** (owner: no empty corners near the camera): era props, clutter, a real window view.
- **No 3D bugs** (QA_CHECKLIST §1–3): no pop-in on a shot's first frame, no z-fighting (gaps ≥ 2–5 mm, decals with
  polygonOffset), no sub-pixel gaps that make the ink outline flicker, no NaN in shaders, foliage cards opaque alphaTest,
  nobody inside anything, no floating/sunken feet, no faces cut by the frame edge. Check first, mid and key-word frames.
- **No logos or real brands on screen:** made-up AI app (e.g. "MIMIC"), made-up video-class app, plain laptop, own cereal box ("CRUNCH O's" or
  similar), own hair dryer. Brand names only in the voice. No real flags needed.
- **American homes and school:** suburban houses, yellow school bus, front office with an attendance counter.
- **Drawn things** go through the brush kit (`characters/brush.js`). Fonts: `DISPLAY` Luckiest Guy, `HAND` Patrick Hand.
- **Light:** every light has a visible source (window, lamp, screen glow). One environment/HDRI per shot, reset per shot.
- **Render-safety:** everything the picture depends on is set during render or at creation (`useMemo`), never in effects
  or ref callbacks. Budget ≤ 1.5 s per full-size frame.
- **Assets:** no downloads. Use `app/public/assets/` and code. If a CC0 download is essential, name it in your report.

## Check and report
- `export PATH="/c/Program Files/nodejs:$PATH"` (Git Bash). `npx tsc --noEmit` clean in `<ROOT>\Generations\app` (others
  are editing too: only YOUR errors must be zero).
- Half-size stills of the **`Gen07`** composition with your own bundle dir:
  `cd <ROOT>/Generations/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/gen07<tag>-bundle &&
   npx remotion still $STUDIO_TMP/gen07<tag>-bundle Gen07 $STUDIO_ROOT/Generations/videos/07-fake-sick/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}' --concurrency=1`
  (re-bundle after edits). First, mid and key-word frame of every shot; read them and iterate until they are good; also
  2–3 neighbouring frames on camera moves for flicker; then one contact sheet `<tag>_sheet.png` in the same folder.
- Final report ≤ 15 lines: shots with frames and what each shows, weak spots, render time per frame, **frames of the key
  sound events** in your shots (see the Sound line in shotlist.md), and any shared-file problems. Do not paste code.
