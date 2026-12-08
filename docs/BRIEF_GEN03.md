# Brief for agents — video 03 "Home Before Dark"

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 49.3 s) for the channel "Generations":
hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion. Save working states often.

## The video in one paragraph
How parents got each generation home before dark. One American suburban street in five eras (1962, 1984, 2002, 2017,
2026), one streetlight whose fixture changes with the era and a grey pigeon sitting on it in every era. 1962: dad
whistles with two fingers, the boy hears it three streets away, the neighbour's beagle reaches the porch first. 1984: the
streetlights rule, kids on a garage roof, mom yells one name from the porch and five Jennifers run home. 2002: a boy at
a friend's house ignores "1 missed call" on a brick phone, "3 missed calls" = he bolts. 2017: mom (our adult Gen X)
watches her daughter's dot on a map app; the daughter hides her phone at a friend's house, goes to a backyard party and
posts it on her story from the friend's phone; mom watches it live. 2026: dad (our adult Millennial) on the lawn begs his
son to come outside; the tracker in the backpack hasn't moved since Christmas; the boy waves from the upstairs window.

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `<ROOT>\Generations\docs\DECISIONS.md` (taste and rules), `docs\SCENE_PLAN.md` §3 (camera).
- `<ROOT>\Generations\videos\03-home-before-dark\shotlist.md` — ALL shots with times, places, actions, cameras. Your task
  names the shots you serve.
- Engine API: `<ROOT>\Generations\app\src\engine\index.ts` (Stage/Shots, `<Card>`/`<SeatedCard>`, `<Crowd>`, labels,
  camera keys + helpers `dolly/crane/orbit/pushIn`, assets `useGLB/usePBR/HDRI`, rig `<LookRig look sunWorld keyColor …/>`
  — NOTE use `keyColor`, never `key`).
- Video 03 shared files (owned by the director, read-only for you): `app/src/videos/gen03/timeline.ts` (word beats `B`,
  eras), `app/src/videos/gen03/eras.ts` (`ERA_GRADE` per era, `eraGradeIn`, `ERA_NOTES`). Put `grade: ERA_GRADE[era]` on
  your test shots and a fitting `look` ("sunset" / "golden" / "night" / "interior") for the light rig and card light.
- Worked examples (the scene pack — reuse before building new): `app/src/videos/gen01/locations/` (HouseExterior.tsx +
  `house/kit.tsx` = American suburban house with porch, lawn, fence, mailbox; EmptyRoom.tsx, StreamRoom.tsx,
  PhoneScreens.tsx, Plaza.tsx), `app/src/videos/gen02/locations/` (genz/party = night party crowd with lights,
  genz/VlogUI.tsx + BillsPhone.tsx = generic social app screens, alpha/AddressScreens.tsx, millennial/City.tsx,
  genx/car.ts = cars built in code), `app/src/videos/gen02/tests/*.tsx` (test compositions), `gen02/locations/genz/shots.tsx`
  (shot-builder pattern). Asset catalog `<ROOT>\Generations\assets\catalog*.json` (CC0 models/textures already downloaded).
- Character styles: `<ROOT>\Generations\characters\styles\inkcolor.js` (main cast, cell 300×520, centre x 150, soles y 500),
  `characters\styles\extras.js` (background people on a small 2D rig), drawing kit `characters\brush.js`.

## Hard rules
- No logos or real brands on screen (no Nokia/Apple/Life360/Instagram/Snapchat/PlayStation/Ford marks; the voice says
  the brand names, the picture stays generic). Social / map / tracker apps are invented and plain.
- No copyrighted songs, no real people's likeness. No harm to animals; nothing attached to an animal.
- Anything DRAWN (characters, signs, UI, posters) goes through the brush kit (`brush.js`): no perfect circles, no
  constant-width lines, no gloss, no gradients on drawn things. Text in channel fonts (`DISPLAY` Luckiest Guy, `HAND`
  Patrick Hand from `engine/fonts.ts`).
- Every light has a visible source (sunset sun, streetlight, porch light, TV / phone screen, lamp, string lights).
- Characters always face the camera (cards); faces readable (front or 3/4), never only backs. Emotions on faces.
- Camera: one slow smooth move per shot; no whip pans, no flashes. (The director sets the final cameras; you deliver
  locations with good suggested cameras and marks.)
- No 3D bugs: no z-fighting (offset coplanar decals ≥ 3 mm or use polygonOffset), no pop-in, no floating or sunken feet,
  no odd shapes, nothing clipping through cards.

## Render-safety rule (learned the hard way)
Anything the picture depends on — instance matrices, visibility, layers (NOINK), materials, scene env/fog, textures —
must be set DURING RENDER or at object creation (`useMemo`), NEVER in `useEffect`/`useLayoutEffect`/ref callbacks:
Remotion can capture a frame before effects run (video 02 frame 36 was broken by this).

## Working rules
- Own only the files your task names. `<ROOT>\Generations\app\src\Root.tsx` is shared: add ONLY your import line and your
  one `<Composition …/>` line with the Edit tool (re-read it right before editing; other agents edit it too).
- `characters/styles/extras.js`, `inkcolor.js`: only the agent whose task names the file edits it; keep every existing
  person / pose / outfit drawing bit-identical (videos 01–02 must render exactly the same).
- Downloads: CC0/public-domain only (Poly Haven, ambientCG), 1K textures, weight budget (DECISIONS.md); record them in
  `<ROOT>\Generations\assets\catalog.gen03<yourtag>.json` and `LICENSES.gen03<yourtag>.md`. Prefer what is already in
  `app/public/assets/` (see catalogs) and building in code.
- Budget: ≤ 1.5 s per full-size frame (check one frame at full size at the end).
- Check: `npx tsc --noEmit` clean in `<ROOT>\Generations\app`; half-size stills with
  `cd <ROOT>/Generations/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/<tag>-bundle &&
   npx remotion still $STUDIO_TMP/<tag>-bundle <CompId> $STUDIO_ROOT/Generations/videos/03-home-before-dark/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}' --concurrency=1`
  (other agents render at the same time; rebundle after code changes). Read your stills and iterate until they look
  good, then make one contact sheet of your best stills (`<tag>_sheet.png`, e.g. ffmpeg tile).
- Final report ≤ 25 lines: exports (components, props, marks/coordinates, camera suggestions per shot), still paths,
  render time per frame, known gaps. Do not paste code.
