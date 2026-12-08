# Brief for agents — video 04 "What Schools Banned"

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, ~50 s) for the channel "Generations":
hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion. Save working states often.
This is the channel's 4th video: video 03 ("Home Before Dark") built most of what you need — REUSE it.

## The video in one paragraph
What schools banned for every generation. Hook: a teacher's desk drawer slides open, stuffed with confiscated things of
all eras (gross stickers, a binder of shiny monster cards, wheeled sneakers, fidget spinners); a phone drops on top, the
drawer slams, our Gen Alpha boy stares at it in horror. 1968: the Boomer boy with a shaggy mop-top is sent home by the
principal, his hair falls in a barber chair, a teacher checks it against his collar with a ruler. 1985: the Gen X girl
fans out gross stickers at recess, the teacher sweeps a handful into THE drawer, the crowd around her only grows. 1999: the
Millennial boy's card binder is snapped shut and taken; the trading moves to the boys' bathroom, a "tiny Wall Street" at
the sinks. 2007: the Gen Z girl glides down the hallway on wheeled sneakers; 2017: a whole class spinning fidget spinners
("HELPS YOU FOCUS" box) that get swept into the drawer. 2026: phones locked into pouches at the classroom door, the
smartwatch goes into the (now full) drawer; at lunch the kids sit in total silence and have to talk — out loud.

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `<ROOT>\Generations\docs\DECISIONS.md` (taste and rules), `docs\SCENE_PLAN.md` §3 (camera).
- `<ROOT>\Generations\videos\04-school-bans\shotlist.md` — ALL shots, places, actions, cameras; `SCRIPT.md` — the text.
- Engine API: `<ROOT>\Generations\app\src\engine\index.ts` (`<Shots>`, `<Card>`/`<SeatedCard>`, `<Crowd>`, `<Animal>`,
  camera keys + helpers, assets, `<LookRig look sunWorld keyColor …/>` — NOTE `keyColor`, never `key`).
- Video 04 shared files (director's, read-only for you): `app/src/videos/gen04/eras.ts` (`ERA_GRADE` per era e68 e85 e99
  e07 e17 e26, `eraGradeIn`), `app/src/videos/gen04/timeline.ts` (word beats once the voice exists).
- **Reuse video 03 first** (`app/src/videos/gen03/`): `locations/rooms/` (one room shell `RoomShell` + dressings, furniture,
  cloth tints, CRT, lamps — build the classroom / bathroom / hallway / cafeteria the same way, as new dressings),
  `locations/street/` (suburban houses, kit, trees, cars by era), `locations/party/` (crowd placement pattern),
  `locations/screens/` (phones, hands, screen glow), `acts/*.tsx` (how shots use them), `tests/*.tsx` (test compositions).
  Characters from video 03: kids of the cast `kidBoomer kidX kidMill kidZ`, generic kids/teens, era adults, poses
  (`characters/out/sheet03x_*.png`, `sheet03_*.png`).
- Character styles: `characters/styles/inkcolor.js` (main cast), `characters/styles/extras.js` (rig people), drawing kit
  `characters/brush.js`.

## Hard rules
- No logos or real brands on screen (no Pokémon / Garbage Pail Kids / Heelys / Apple / Beatles imagery): the voice says
  the names, the picture shows OUR OWN invented gross stickers, OUR OWN monster cards, plain wheeled sneakers, plain
  spinners, plain phones/watches/pouches. No real people's likeness (no Beatles members).
- Anything DRAWN goes through the brush kit (`brush.js`): no perfect circles, no constant-width lines, no gloss, no
  gradients on drawn things. Text in channel fonts (`DISPLAY` Luckiest Guy, `HAND` Patrick Hand, `engine/fonts.ts`).
- Every light has a visible source (windows, fluorescent tubes, lamps, sun). Characters face the camera (cards), faces
  readable, emotions on faces. Camera: one slow smooth move per shot (the director sets final cameras; you suggest).
- No 3D bugs: no z-fighting, no pop-in, no floating/sunken feet, nothing clipping through cards. Frames near the
  camera must be lived-in (owner, video 03: "empty streets" was a complaint) — props, posters, clutter of the era.

## Render-safety rule
Everything the picture depends on (instance matrices, visibility, layers, materials, env, textures) is set DURING RENDER
or at creation (`useMemo`), never in `useEffect`/`useLayoutEffect`/ref callbacks.

## Working rules
- Own only the files your task names. `app\src\Root.tsx` is shared: add ONLY your import line and one `<Composition …/>`
  line with the Edit tool (re-read right before editing; others edit it too). Never edit video 03 files — copy what you
  need into your gen04 folder (or import it unchanged).
- `characters/styles/extras.js`, `inkcolor.js`: only the agent whose task names the file edits it; every existing drawing
  must stay bit-identical (hash-compare before/after, as in video 03).
- Downloads: none expected (use what is in `app/public/assets/` + code). If one is truly needed: CC0 only, 1K, record it
  in `assets/catalog.gen04<tag>.json` + `LICENSES.gen04<tag>.md`.
- Budget ≤ 1.5 s per full-size frame.
- Check: `npx tsc --noEmit` clean in `<ROOT>\Generations\app`; half-size stills:
  `cd <ROOT>/Generations/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/<tag>-bundle &&
   npx remotion still $STUDIO_TMP/<tag>-bundle <CompId> $STUDIO_ROOT/Generations/videos/04-school-bans/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}' --concurrency=1`
  Read your stills, iterate until good, then one contact sheet `<tag>_sheet.png`.
- Final report ≤ 25 lines: exports (components, props, marks, camera suggestions per shot), still paths, render time,
  gaps. Do not paste code.
