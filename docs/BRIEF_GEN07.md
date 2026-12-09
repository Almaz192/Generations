# Brief for agents — video 07 "Every generation faked being sick to skip school" (2026-12-10)

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 48.8 s = 1463 frames) for the channel
"Generations": hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion.
Videos 03–06 built most of what you need. **Reuse them** (owner's rule: old assets first, re-dress them so it is not
obvious). Each location agent builds its locations AND the final shots of its act in one go. Quality comes first.

## The video in one paragraph
How each generation faked being sick to skip school. Hook: ONE kid's bed by a bedside lamp; the room waves through
1962 → 1986 → 2001 → 2017, each era's kid fake-coughing; then 2026: Alpha coughs in the same bed and his Chromebook
lights up with a video class ("school showed up anyway"). 1962: the Boomer boy holds a glass thermometer to the hot lamp
bulb, too long — 108 °F; Mom reads it, checks he's breathing, sends him to school (porch, lunchbox, school bus).
1986 + 2001 ("pulled the same move"): the kid peeks through the curtains while Mom's car backs out, then calls the
school on the kitchen wall phone in a deep "mom voice" (Gen X girl), then cereal + a TV game show on the couch
(Millennial boy). 2017: the Gen Z girl, buried in bed, texts Mom "i don't feel good" — Mom is in the kitchen right
below (dollhouse cut of the house) and texts back a thumbs-up. 2026: Alpha uses a made-up AI app to copy Mom's voice
and make a video of her calling him in sick; the school secretary buys it (EXCUSED); then a ding — an email "Feel
better! Here's your link to join class from home"; he ends up in a video class in pajamas; the camera pulls back to the
hook's framing of the bed (loop).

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
| **A** (the bedroom × 5 eras, hook, 1962) | `app/src/videos/gen07/locations/bedroom/*` | `acts/hook.tsx` → h1 [0,88) h2 [88,179); `acts/a62.tsx` → b1 [179,267) b2 [267,388) b3 [388,444) |
| **B** (house exterior 1962/1986/2001, 1986 kitchen, 2001 living room) | `app/src/videos/gen07/locations/house/*` | `acts/ax.tsx` → b4 [444,491) x1 [491,613) x2 [613,703) x3 [703,779) |
| **C** (Gen Z 2017: bedroom upstairs + kitchen downstairs "dollhouse", phone texting) | `app/src/videos/gen07/locations/z17/*` | `acts/a17.tsx` → z1 [779,826) z2 [826,940) z3 [940,989) |
| **D** (Gen Alpha 2026: Chromebook + all its screens, school front office, finale) | `app/src/videos/gen07/locations/a26/*` | `acts/a26.tsx` → a1 [989,1059) a2 [1059,1163) a3 [1163,1208) a4 [1208,1265) a5 [1265,1348) a6 [1348,1463) |

Your act file holds a placeholder: replace it, keeping the export name and EXACTLY its frames (use the `B.*` beats,
never literal numbers). Test compositions only if really needed (`gen07/tests/<Tag>Test.tsx` + ONE `<Composition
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
Hand-held props drawn in the card: a glass clinical thermometer, a curly-cord wall-phone receiver, a giant cereal bowl
+ spoon, a smartphone (2017), a coffee mug, a lunchbox (plain metal, own design), a Chromebook-style laptop on the lap
(plain, no logo — or leave the laptop to the 3D world and draw only the hands on its keyboard; decide with D via CAST.md).
- **New expression for all kids + Alpha:** `fakeCough` (eyes squeezed, cheeks puffed, fist to mouth — or the fist is
  part of the pose) and `sneaky` (side-eye peek, half smile). Reuse existing ones where they read (`sly`, `mischievous`,
  `despair`, `uhoh`, `smug`, `deadpan`, `eyebrow`).
- **Sitting up in bed, blanket over the lap (shared base pose for the kids, like `flipToy`):** `bedCough` (fist to mouth,
  shoulders up) for **kidBoomer, kidX, kidMill, kidZ** (each in pajamas of the era — use `pajamas` with era colours or
  new `pj62/pj86/pj01/pj17`).
- **kidBoomer (1962):** `bedThermo` (sitting up in bed, one arm stretched sideways holding the glass thermometer up to a
  lamp at bed height; sly → uhoh), `coatLunch` (2 frames trudge: winter coat + cap, lunchbox in hand; sad) — outfit `coat62`.
- **mom62 (1962 mom):** `readThermo` (holds the thermometer up at eye level; deadpan / eyebrow), `checkBreath` (bends
  forward, one hand held flat under an imagined nose at bed height; deadpan), `pointOut` (stands in a doorway pointing
  away; stern).
- **kidX (1986):** `bedCough`, `windowPeek` (both hands parting curtains, face between; sneaky), `wallPhone` (receiver at
  her ear, cord hanging down to the wall, other hand on hip; new expr `deepVoice`: chin tucked, eyebrows lowered, lips
  pushed — the "serious adult" voice face).
- **kidMill (2001):** `bedCough`, `windowPeek`, `couchCereal` (seated, a HUGE bowl in the lap, spoon up; happy / chew).
- **kidZ (2017, ~13):** `bedCough`, `bedPhone` (lying in bed, blanket to the chin, both hands holding a phone above the
  face, face lit; options for `fakeSad` and `smug`).
- **mom84 (1986) / mom02 (2001):** `carWave` (waving from beside an open car door / or just `waveBig` with keys) — reuse if fine.
- **Gen X main cast `x` as the 2017 mom:** `counterPhone` (standing at a kitchen counter, mug in one hand, phone in the
  other at chest height, thumb on it, looking at the phone; deadpan), a variant with the thumb-up sending.
- **Alpha (main cast, pajamas + `bedhead` option):** `bedCough`, `bedLaptop` (sitting up against pillows, laptop on lap,
  hands on keys; mischievous → shock → despair), `bedLaptopBack` (leaning back, hands behind head, laptop on lap; smug),
  `bedWave` (weak wave at the laptop; despair / deadpan).
- **mom26 (NEW: Alpha's mom, ~36, modern casual):** a head-and-shoulders `callTalk` (talking to camera, polite smile; a
  version with a "too smooth" perfect face for the AI video) — D draws it on the laptop screen.
- **secretary26 (NEW: school office lady, ~55, cardigan, glasses on a chain):** `deskMonitor` (seated at a desk looking
  at a monitor, 2-frame nod), `deskClick`.
- **Classmates for the video grid:** head-and-shoulders crops of existing kid ids (`kid26` outfits) work — say how in CAST.md.
Order: what most shots need first (`bedCough` all kids + Alpha, kidBoomer `bedThermo`, mom62, Alpha `bedLaptop`),
mark READY as each works. Sheets: `characters/out/sheet07x_*.png`.

## Shot contract (owner's rules, hard)
- **Era changes** — the first shot of b1 (e26→e62: the hook ends in 2026), x1 (e62→e86), the 2001 wave inside x1 at
  "millennials", x2 (e01→e86, back to the Gen X kitchen), x3 (e86→e01), z1 (e01→e17), a1 (e17→e26) use `xfade:
  ERA_XFADE` and `grade: eraGradeIn(era, prevEra, from)`. Everything else `ERA_GRADE[era]`. The hook waves through all five.
- **Shots ≥ 1 s, average 2–3 s; one slow, smooth move per shot** (glide ≥ 40 frames; background ≤ 8 px/frame). Only the
  hook (h1, h2) may move faster. No flash transitions, no whips, no camera attached to a shaking object. Faces front-on or
  from the side, never from behind. Every person has a readable emotion. No crossfades inside a 3D shot other than the era wave.
- **Show it at the word:** what the voice names is on screen when it says it (thermometer, light bulb, 108, Mom,
  breathing, school bus, Mom's car leaving, phone, deep mom voice face, cereal, TV game show, bed, texted, upstairs,
  thumbs-up, AI, Mom's voice, video, school office, Chromebook ding, link, class, pajamas).
- **Paper and screens always face the one who reads them**; screen close-ups are over the reader's shoulder / from their side.
- **Screen space:** top ~420 px = title/generation label (no key face there). Captions at y ≈ 1250–1500 px. Keep faces
  and key action in y ≈ 450–1200.
- **Lived-in frames** (owner: no empty corners near the camera): era props, clutter, a real window view.
- **No 3D bugs** (QA_CHECKLIST §1–3): no pop-in on a shot's first frame, no z-fighting (gaps ≥ 2–5 mm, decals with
  polygonOffset), no sub-pixel gaps that make the ink outline flicker, no NaN in shaders, foliage cards opaque alphaTest,
  nobody inside anything, no floating/sunken feet, no faces cut by the frame edge. Check first, mid and key-word frames.
- **No logos or real brands on screen:** made-up AI app (e.g. "MIMIC"), made-up video-class app, plain laptop, our own
  game show ("SPIN & WIN"), own cereal box ("CRUNCH O's" or similar). Brand names only in the voice. No real flags needed.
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
