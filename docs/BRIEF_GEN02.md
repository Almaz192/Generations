# Brief for agents — video 02 "Every Generation Runs America for a Day"

You are building one part of a vertical YouTube Short (1080×1920, 30 fps) for the channel "Generations":
hand-drawn 2D character cards in a 3D three.js world rendered with Remotion. Save working states often.

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `<ROOT>\Generations\docs\DECISIONS.md` (taste and rules: brush-only drawing with
  `characters/brush.js`, no gloss/gradients on drawn things, realistic-but-light worlds, weight budget, no real logos).
- `<ROOT>\Generations\videos\02-america\SCRIPT.md` (constraints!) and `shotlist.md` (all shots, worlds, looks).
- Engine API: `<ROOT>\Generations\app\src\engine\index.ts` (Stage/Shots, cast `<Card>`/`<SeatedCard>`, labels, camera keys,
  assets `useGLB/usePBR/HDRI`, rig `<LookRig look sunWorld keyColor …/>` — NOTE use `keyColor`, never `key`).
- Video 01 code for worked examples: `<ROOT>\Generations\app\src\videos\gen01\` (locations/Plaza.tsx, Blockworld,
  PhoneScreens, StreamRoom, BankInterior, props/Shredder.tsx, paint.ts with `paintTex` brush textures).
- Character style: `<ROOT>\Generations\characters\styles\inkcolor.js` (cell 300×520, centre x 150, soles y 500).

## Hard rules (from the owner's script)
- No real politicians, no official Presidential Seal (draw an original eagle emblem), no Roblox/Apple logos (original
  game coin, plain tablet), no movie logos or time-machine gadgets on cars, generic social-app UI, no Michael Jackson
  likeness (no white glove / fedora / sequin iconography), no real athletes or meme kids, no WWII/Nazi imagery.
- Real places may be shown generically (White House, a map of Europe / the USA from public-domain geography).
- Anything DRAWN (signs, UI, posters, stamps, maps' lettering) goes through the brush kit; text in channel fonts
  (`DISPLAY` Luckiest Guy, `HAND` Patrick Hand from `engine/fonts.ts`).

## Render-safety rule (learned the hard way in video 01)
Anything the picture depends on — instance matrices, visibility, layers (NOINK), materials, scene env/fog — must be set
DURING RENDER or at object creation (`useMemo`), NEVER in `useEffect`/`useLayoutEffect`/ref callbacks: Remotion can
capture a frame before effects run (we got a flickering black slab from this).

## Working rules
- Own only the files your task names. `<ROOT>\Generations\app\src\Root.tsx` is shared: add ONLY your import line and your
  one `<Composition …/>` line with the Edit tool, never rewrite it.
- Downloads: CC0/public-domain only (Poly Haven, ambientCG, Natural Earth), 1K textures, weight budget; record them in
  `<ROOT>\Generations\assets\catalog.<yourtag>.json` and `LICENSES.<yourtag>.md`.
- Check: `npx tsc --noEmit` clean in `<ROOT>\Generations\app`; half-size stills with
  `source <ROOT>/Generations/tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/<tag>-bundle &&
   npx remotion still $STUDIO_TMP/<tag>-bundle <CompId> $STUDIO_ROOT/Generations/videos/02-america/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}'`
  (use `--concurrency=1`; other agents render at the same time). Read your stills and iterate until good.
- Final report ≤ 20 lines: exports (props, timing helpers, coordinates, camera suggestions), still paths, render time per
  frame, gaps. Do not paste code.

## Wave 2 (crowd scenes) — what already exists, use it
- **Shot-builder contract** (copy the pattern of `app/src/videos/gen02/locations/genz/shots.tsx`): export functions like
  `fooShots({ from, to?, beats? }) => Shot[]`; every beat in LOCAL frames from `from`, with defaults in an exported
  `FOO_BEATS` object, so the assembler anchors them to words. Each Shot carries its own cam keys, look/grade, dof, scene.
- **Voice timings** (final): `videos/02-america/voice/words.json` (final, voice v4). Sentence times
  are given in your task; shot lengths must fit them.
- **White House** `locations/WhiteHouse.tsx`: `<WhiteHouse world="boomer|genx|millennial|genz|alpha" framing="full"/>`
  brings its own LookRig; put `WH_LOOK[world]` (look, grade, bloom) on the shot. Layout `WHL`: facade z=0 (x ±21),
  portico to z=11, fountain z=80, fence z=172 (the lawn is z 11..172). Cameras `WH_CAMS.full/fullWide`, `fullPush()`,
  card marks `WH_MARKS`. Props `trees fence monument dressing treeSpots` can switch parts off.
- **Oval Office** `locations/OvalOffice.tsx`: `<OvalOffice world="boomer|genx" …/>`, marks `OVAL` (desk, president,
  document, flags, calendar, mapWall, mapEasel, generals), cameras `OVAL_CAMS`; `<EuropeMap highlight="germany" arrow>`;
  props `<Document>`, `<WallCalendar>`, `<Boombox>`.
- **Crowds** `engine/crowd.tsx`: `<Crowd people=…/>` + `stadiumTiers`, `crowdGrid`, `crowdRows`, `cycleFrame`; extras
  (`characters/styles/extras.js`): outfits general/suit/fan/yoga/pajamas/winter/party/dj/casual, poses stand/raiseHand/
  glanceL/glanceR/handOnHeart/holdIcedCoffee/phoneUp/holdTablet/djDecks/moonwalk/yogaTree/yogaWarrior/yogaDog/sitRelax,
  exprs neutral/awkward/happy/bored/blank/shock. Test usage: `gen02/tests/CrowdTest.tsx`. If a pose/outfit you need is
  missing, add it to `extras.js` (brush only), keeping existing ones unchanged.
- **Leads**: `<Card gen="boomer|x|millennial|z|alpha" pose expr …/>`; video-02 poses in `inkcolor.js` (proud, confident,
  serene, twitch; sign, handOnHeart, fistSlam/fistDown, vlog, yoga/yogaCoffee/yogaWarrior, podium67a/b, armsCrossed).
- **Overlays are NOT yours** (world titles, clock, law stamps, stripes): the assembler adds them. Leave clear space
  where the task says a stamp/title goes.
- **Budget**: ≤ 1.5 s per full-size frame. Crowds ≈ 0.5–0.8 s per frame at a few thousand people; cull what the camera
  can't see.
