# Brief for agents — video 08 "How did every generation ask their crush out?" (2026-12-10)

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 51.5 s = 1544 frames) for the channel
"Generations": hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion.
Videos 03–06 built most of what you need. **Reuse them** (owner's rule: old assets first; re-dress, don't rebuild).
Each location agent builds its locations AND the final shots of its acts in one go. Quality first.

## The video in one paragraph
How each generation, as a teenager, asked their crush out — and how a parent ruined it every time. Hook: one family
living-room corner (the phone nook) "waves" through five eras, each with that era's teen holding their "ask" device
(1962 rotary phone, 1986 boombox + cassette, 2002 beige PC, 2017 a giant "PROM?" sign, 2026 a tablet); the video's title
sits at the top. 1962: the Boomer teen dials her house on the one family phone, his whole family right there; HER dad
picks up in her kitchen; he slams the receiver down. 1986: the Gen X teen girl records a mixtape off the radio all night;
the DJ talks over every intro; she is furious. 2002: the Millennial teen types "do u wanna go out sometime?" in a chat app
on the family PC; the internet runs on the phone line; Mom picks up the kitchen phone and the connection dies. 2017: the
Gen Z teen girl does a promposal in the school hallway — giant PROM? sign, balloons, the whole school filming; she posts
it and the first comment is from her mom ("So proud of you sweetie!!!"). 2026: Gen Alpha (10) has no phone, video-calls
his crush on Mom's tablet with an AI-written speech; a row of the five devices ("sixty years of new technology"); HER
DAD's face fills the screen; Alpha slams the tablet cover shut. Final: Grandpa (our Boomer, ~70) nods knowingly; the room
waves back to 1962 and the boy slams the phone — the last frame = the first frame (loop).

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `docs\OWNER_RULES.md`, `docs\QA_CHECKLIST.md`, `docs\DECISIONS.md` (every «Отзыв
  владельца» is a hard rule; the «Мерцание 3D» checklist applies to every location you touch), `docs\SCENE_PLAN.md` §3.
- `<ROOT>\Generations\videos\08-crush-date\shotlist.md` — ALL shots (Russian): place, who does what, emotion, camera.
  Voice: `videos/08-crush-date/voice/words.json`, text in `videos/08-crush-date/SCRIPT.md`.
- `docs/BRIEF_GEN06.md` and `docs/BRIEF_GEN05.md`: same hard rules, render-safety rule, stills command and shot contract
  (paths change → 08). `app/src/videos/gen06/acts/*.tsx` show the shot style (camera, seated cards, Alpha scale, era wave).
- Engine API: `<ROOT>\Generations\app\src\engine\index.ts` (`<Shots>`, `<Card>`/`<SeatedCard>`, `<Crowd>`, camera keys,
  assets, `<LookRig look sunWorld keyColor …/>` — NOTE `keyColor`, never `key`).

## Reuse map (read-only sources: import them, or COPY into your own folder and edit the copy — never edit other videos' files)
- Living room × 5 eras: `gen06/locations/living/` (`LivingRoom era tod`, `LIVING_MARKS`, era sofas/TVs/armchairs, people
  helpers) — it is a Christmas room: agent A makes a **non-Christmas copy** in `gen08/locations/living/`.
- 1962 kitchen: `gen05/locations/kitchen62/` (`Kitchen62`), `gen06/locations/b/` (kitchen dressing).
- Bedrooms: `gen06/locations/c98/` (1998 bedroom: shell, draw, props), `gen03/locations/rooms/bedroom17.tsx`.
- 2002 rooms: `gen03/locations/rooms/` (`living02`, `kitchen02`, `crt.tsx` beige CRT, furniture, `RoomShell`).
- School hallway: `gen04/locations/school/` (`Hallway07`, lockers, layout, people) — re-dress to 2017.
- Phones/screens: `gen03/locations/screens/` (`SmartPhone`, apps, LCD, glow), `gen05/locations/z17/` (2017 phone art),
  `gen05/locations/alpha26/` (2026 living room, gadgets, invented AI-chat screen art), `gen06/locations/e26/`.
- Crowds: `engine/crowd.tsx` (`<Crowd>`, `phoneUp`, `phoneUpBack`, `cycleFrame`), 2017 teens `teenA–F` (`teen17party`),
  school kids from video 04 (`kid07`, `kid26` outfits, `boyCurly`… `girlCurly`).
- Characters: `characters/styles/extras.js` (`kidBoomer kidBoomerMop kidX kidMill kidZ`, `dad62 mom84 mom02`, `mom1962`,
  `dad15`…), `characters/styles/inkcolor.js` (main cast: Alpha, boomer = Grandpa), sheets `characters/out/sheet0{3,4,5,6}x_*.png`.

## Director's files (read-only for everyone)
`app/src/videos/gen08/Gen08.tsx` (merges all acts, checks they tile `[0, TOTAL)`), `timeline.ts` (`B` beats: shot
boundaries `B.sNN` + word beats; more beats via `T.at("word#n")` in your own file), `eras.ts` (`Era8` = e62 e86 e02 e17
e26, `ERA_GRADE`, `eraGradeIn`, `ERA_XFADE`), `Captions.tsx` (hook title + captions + generation label burned in),
`acts/common.tsx`, `Root.tsx` (`Gen08` is registered).

## Who owns what (each file has ONE writer)
| agent | files | act file → shots (frames at 30 fps) |
|---|---|---|
| **cast8** (characters) | `characters/styles/extras.js`, `characters/styles/inkcolor.js` (lock both in `docs/LOCKS.md` for your run), `characters/sheet08x.mjs`, `characters/out/sheet08x_*.png`, `videos/08-crush-date/CAST.md`, the new names in `app/src/engine/crowd.tsx` types (lock it too) | — |
| **A** (living room × 5 eras without Christmas, hook, 1962 family, final loop) | `app/src/videos/gen08/locations/living/*` | `acts/hook.tsx` → s1 [0,76); `acts/a62.tsx` → s2 [76,231) s4 [265,322); `acts/fin.tsx` → s16 [1473,1544) |
| **B** (her 1962 kitchen + Gen X 1986 bedroom) | `app/src/videos/gen08/locations/b/*` | `acts/a62k.tsx` → s3 [231,265); `acts/a86.tsx` → s5 [322,505) s6 [505,598) |
| **C** (Millennials 2002) | `app/src/videos/gen08/locations/c02/*` | `acts/a02.tsx` → s7 [598,702) s8 [702,774) s9 [774,868) |
| **D** (Gen Z 2017 hallway + her phone) | `app/src/videos/gen08/locations/d17/*` | `acts/a17.tsx` → s10 [868,1051) s11 [1051,1137) |
| **E** (Gen Alpha 2026 + the devices row) | `app/src/videos/gen08/locations/e26/*` | `acts/a26.tsx` → s12 [1137,1200) s13 [1200,1320) s14 [1320,1388) s15 [1388,1473) |

Your act file holds a placeholder: replace it, keeping the export name and EXACTLY the frames above (use the `B.sNN`
beats, never literal numbers). Test compositions only if really needed (`gen08/tests/<Tag>Test.tsx` + ONE
`<Composition id="Gen08<Tag>" …/>` line in `Root.tsx`: Root is shared — add a row to `docs/LOCKS.md` first, re-read
Root.tsx right before editing, run tsc, remove your LOCKS row). **Another video (07) is being built in this same folder
right now** by other agents: never touch `gen07` files or `videos/07-*`, and respect `docs/LOCKS.md` rows of others.
**Shared files** (`characters/*`, `app/src/engine/*`, `tools/*`, `Root.tsx`): lock before editing; every existing
drawing must stay bit-identical (hash-compare before/after).

## Cross-agent pieces (write these FIRST, then put `// READY` on line 1 of the file)
- **A → `gen08/locations/living/index.ts`:** `<LivingRoom8 era tod … />` — a copy of video 06's room with ALL Christmas
  removed (no tree, gifts, stockings, wreath, garland, cards, potato, cookies; the fireplace mantel gets ordinary era
  décor: clock, photos, vase) and a **phone nook**: a small era phone table/bench by the wall where the 1962 rotary phone
  lives (it stays in every era as the "family phone" spot: 1986 push-button phone, 2002 cordless base, later a charging
  dock). `era: Era8`. `tod: "eve" | "day"`. Export marks (`LIVING8_MARKS`: phone nook, bench seat, sofa seats, armchair,
  coffee table, TV, window) and **`RotaryPhone8({ mount: "table" | "wall", receiver: "cradle" | "hand" | "none" })`** (the
  3D phone; the receiver in a hand is drawn by cast8 on the card) — B uses the wall version in her kitchen, E in the row.
  Until it says `// READY`, B and E use a stand-in box and switch the moment it is ready.
- **Devices for E's row (s14):** each owner exports one device component from its `index.ts` and marks it READY in a
  comment there: A `RotaryPhone8`, B `Boombox86` (with a cassette), C `BeigePC02` (CRT + tower + modem; reuse `crt.tsx`),
  D `Phone17` (2017 smartphone showing the posted video). E builds the tablet itself and lays the row out.
- **cast8 → `videos/08-crush-date/CAST.md`:** the list of new ids / poses / expressions / props, each marked `READY` when
  drawn. Location agents start with existing poses as stand-ins and switch when an item is READY. Missing something?
  Append a line under "Requests" in `CAST.md` (the only shared file you may append to).

## cast8: what to draw (brush kit only; every existing drawing stays bit-identical — hash-compare before/after)
The askers are **teenage** versions of our cast (same faces as the kid versions, older body: longer legs/neck, teen
proportions, era clothes). New ids: `teenBoomer` (~16, 1.72 m, 1962: short side-part, cardigan or letterman sweater,
slacks), `teenX` (~15, 1.62 m, 1986: big permed/side-pony hair, oversized sweater, leg warmers or jeans), `teenMill`
(~14, 1.62 m, 2002: frosted spikes or swoop bangs, baggy jeans, graphic tee — `kidMill` grown up), `teenZ` (~17,
1.66 m, 2017: middle part, cropped hoodie or flannel over a tee, high-waisted jeans). Also: `crush86` boy (1986, mullet,
denim jacket) for s6's optional tape hand-over, `crush17` boy (2017, hoodie; or re-dress `teenB`) for the promposal.
Hand-held props are drawn on the card: rotary **receiver with a coiled cord**, a **cassette** (handwritten label "FOR
TODD ♥"), a **giant poster "PROM?"** (hand-lettered, hearts; balloons tied to it), **phones** held up to film, a **tablet in a
flowery case**, a **kid smartwatch**.
- **teenBoomer**: `benchDial` (sitting on a phone bench, finger in the rotary dial, receiver at the ear; nervous/sweaty),
  `phoneEar8` (receiver at the ear, listening; hope → terror), `slamPhone` (2 frames: receiver up → slammed down; panic),
  expression `relief` after.
- **dad62** (her dad, 1962): `wallPhone` (standing, receiver at the ear; stern, one eyebrow). **mom1962 / dad62 / a little
  sister** (`kid62` girl) for the family in s2/s4: sofa-seated, all staring at him (`stare`, `smirk`).
- **teenX**: `floorBoombox` (kneeling/sitting cross-legged by a boombox, finger reaching to a button; focus), `slamStop`
  (hand hitting the STOP key; furious), `yawn` (tired, 2 AM); `holdCassette` (showing the tape; proud).
- **teenMill**: `typeCRT` (seated at a computer desk, hands on keyboard; hopeful smile), `despairCRT` (hands on head
  staring at the screen; despair). **mom02**: `phoneEarChat` (standing in the kitchen, cordless phone at the ear,
  chatting happily, oblivious).
- **teenZ**: `holdSign` (both hands holding the giant PROM? sign at chest height, balloons above; excited grin),
  `phonePost` (looking down at her phone, thumb on the screen; proud → `cringe` expression: wince, teeth, eyes shut).
- **crush17** `surprised` → `nodYes`; school crowd: `phoneUp` exists (filming) — check it reads with several teens.
- **Alpha** (main cast, inkcolor.js, sofa-seated, scale as in gen05/06): `sofaEmpty` (sitting, empty hands, kid watch on
  the wrist; shrug/bored), `holdTablet8` (holding a tablet up in both hands, screen toward his face — we see its flowery
  back from the front, or his face in profile from the side; confident → `terrified`), `slamTablet` (2 frames: closing the
  case cover hard; panic).
- **boomer** (main cast, ~70, Grandpa): `armchairNod` (seated in an armchair, a knowing nod: 2 frames, `smirk` /
  `knowing`).
Order: what the most shots need first (teenBoomer `benchDial`/`slamPhone`, teenX `floorBoombox`, teenMill `typeCRT`,
teenZ `holdSign`, Alpha `holdTablet8`/`slamTablet`, Grandpa `armchairNod`), mark READY as each works.

## Shot contract (owner's rules, hard)
- **Era changes** — the first shots of s2 (the hook ends in 2026 → e62), s5 (e62 → e86), s7 (e86 → e02), s10
  (e02 → e17), s12 (e17 → e26) use `xfade: ERA_XFADE` and `grade: eraGradeIn(era, prevEra, from)`. s3 (1962 her house)
  and s4 use `ERA_GRADE.e62`; s14 (devices row) uses `ERA_GRADE.e26`; s16 waves from e26 to e62 inside the shot (A).
  The hook waves through all five (the grade follows the visible era).
- **Shot length:** no shot (and no sub-shot inside a shot) shorter than 30 frames, except the hook's era wave (s1) and
  the final wave (s16), where the composition stays and only the era changes.
- **Camera:** one slow, smooth move per shot (a glide of at least 40 frames, soft ease in/out, no "move-stop"). Background
  speed ≤ 8 px per frame on textured walls. Faces front-on or from the side, never from behind. No flash transitions,
  no whips, no fast orbits. Only the hook (first ~2 s) may move fast and close. Never attach the camera to a shaking
  object. Focus changes as slowly as the camera.
- **Show it at the word:** what the voice names is on screen when it is said (phone, dial, family, dad, hung up, mixtape,
  radio, night/clock, DJ, intro, chat app, computer, phone line/modem, Mom, died, sign, prom, school filming, posted,
  comment, mom, phone, tablet, speech, AI, sixty years/devices, her dad, hung up, Grandpa). Every person has a readable
  emotion matching the moment (no smiling for no reason).
- **Paper and screens always face the one who writes/reads:** the screen faces the teen; close-ups of a screen are over
  the shoulder / from the reader's side.
- **Screen space:** the top ~560 px holds the title (hook) and the generation label — no key face there. Captions sit at
  y ≈ 1250–1500 px. Keep faces and key action in the band y ≈ 560–1200.
- **Lived-in frames:** era décor everywhere (owner complained about empty frames). No empty corners near the camera; the
  world does not end in a blue void.
- **No 3D bugs:** no pop-in on a shot's first frame, no z-fighting (gaps ≥ 2–5 mm, decals with polygonOffset), nobody
  inside anything (hands outside heads, crowd not crossing props), no floating/sunken feet, no faces cut by the frame
  edge. Check first, mid and key-word frames of every shot, and run `app/scripts/flicker.sh` on your camera moves.
- **No logos or real brands on screen:** our own chat app (a yellow buddy icon, NOT the real running man), our own social
  app (heart, comment bubble, POST), our own tablet/phone shapes, no band names on posters (invented ones are fine).
  Brand names only in the voice. Handwritten words ("PROM?", "FOR TODD ♥", "do u wanna go out sometime?") are fine.
- **Family-safe, American:** US homes and a US high school.
- **Drawn things** go through the brush kit (`characters/brush.js`). Fonts: `DISPLAY` Luckiest Guy, `HAND` Patrick Hand.
- **Light:** every light has a visible source (lamps, window, screen glow). One environment/HDRI per shot; reset scene state
  per shot (QA_CHECKLIST §8).
- **Render-safety:** everything the picture depends on is set during render or at creation (`useMemo`), never in
  effects or ref callbacks. Budget ≤ 1.5 s per full-size frame.
- **Assets:** no downloads. Use `app/public/assets/` and code. If a CC0 download is essential, name it in your report.

## Check and report
- `npx tsc --noEmit` clean in `<ROOT>\Generations\app` (others are editing too: only YOUR errors must be zero).
- Half-size stills of the **`Gen08`** composition (your acts) with your own bundle dir:
  `cd <ROOT>/Generations/app && source ../tools/env.sh && export PATH="/c/Program Files/nodejs:$PATH" && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/gen08<tag>-bundle &&
   npx remotion still $STUDIO_TMP/gen08<tag>-bundle Gen08 $STUDIO_ROOT/Generations/videos/08-crush-date/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}' --concurrency=1`
  (re-bundle after edits). First, mid and key-word frame of every shot; read them and iterate until they are good;
  then one contact sheet `<tag>_sheet.png` in the same folder. Run long commands in the background.
- Final report ≤ 15 lines: shots with frames and what each shows, weak spots, render time per frame, **frames of the
  key sound events** in your shots (dial clicks, ring, receiver slam, cassette in/REC click, radio song + DJ chatter,
  STOP key, keyboard typing, modem screech, phone pick-up beep, "disconnected" sound, crowd cheer/phones, post whoosh,
  comment ping, tablet ringing, call connect, cover slam, whooshes on era waves), and any shared-file problems. Do not
  paste code. Do not commit (the director commits).
