# Brief for agents — video 08 "How did every generation ask their crush out?" (2026-12-10, script v2)

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 50.5 s = 1514 frames) for the channel
"Generations": hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion.
Videos 03–06 built most of what you need. **Reuse them** (owner's rule: old assets first; re-dress, don't rebuild).
Each location agent builds its locations AND the final shots of its acts in one go. Quality first.

## The video in one paragraph (script v2)
How each generation, as a teenager, asked their crush out — and how a parent got in the way every time, until the
dumbest way of all works. Hook: one family living room (video 06's room box with NO Christmas) opens close on HER DAD
1962 in his armchair, pulls back to the nervous Boomer teen with flowers on the sofa, then the room "waves" through
1986 / 2002 / 2017 / 2026, each with that era's teen and their device; the title sits at the top. 1962: the Boomer teen
walks to her house down a suburban street with flowers, knocks; her dad opens the door; they talk baseball for an hour in
her living room while she waves from the stairs, unseen. 1986: the Gen X teen girl dials his house on the kitchen wall
phone and stretches the coiled cord down the hall into the coat closet; HIS mom picks up; she hangs up in panic. 2002:
the Millennial teen types "do u wanna go out sometime?" in a chat app on the beige family PC; the internet runs on the
phone line; Mom picks up the kitchen phone and the connection dies. 2017: the Gen Z teen girl in bed at night sends
"hey" in a DM; "Seen"; three days and nights pass while she keeps checking; he replies "lol"; her stone face. 2026:
Gen Alpha (10) on a tablet gifts his crush's avatar a glowing rare pet in our own blocky game, then types "You're so
skibidi. Stop fanum taxing my heart. Will you be my sigma?" — and it WORKS ("YES" + hearts, he cheers). Final: HER DAD
2026 (our Millennial adult, reading glasses) in the same armchair of the same living room, searching "what does skibidi
mean", lost — the last frame matches the first frame (loop).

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
- 1962 street + porches: `gen03/locations/Street.tsx` + `street/*` (era e62, hero house porch, `frontDoor`), 1962 kitchen
  wall phone `gen05/locations/kitchen62/props.tsx` (`WallPhone62`).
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
| **cast8** (characters) | `characters/styles/extras.js`, `characters/styles/inkcolor.js` (lock both in `docs/LOCKS.md` for your run), `characters/sheet08x.mjs`, `characters/out/sheet08x_*.png`, `videos/08-crush-date/CAST.md`, the new names in `app/src/engine/crowd.tsx` types (lock it while editing) | — |
| **A** (living room × 5 eras without Christmas: hook, 1962 baseball, final loop) | `app/src/videos/gen08/locations/living/*` | `acts/hook.tsx` → s1 [0,76); `acts/a62l.tsx` → s4 [267,365); `acts/fin.tsx` → s16 [1412,1514) |
| **B** (1962 street + her porch) | `app/src/videos/gen08/locations/street62/*` | `acts/a62.tsx` → s2 [76,171) s3 [171,267) |
| **C** (Gen X 1986: her kitchen + hall + coat closet, his kitchen) | `app/src/videos/gen08/locations/x86/*` | `acts/a86.tsx` → s5 [365,406) s5b [406,515) s6 [515,549) s6b [549,598) |
| **D** (Millennials 2002 family room + Gen Z 2017 bedroom, their screens) | `app/src/videos/gen08/locations/d0217/*` | `acts/a02.tsx` → s7 [598,699) s8 [699,771) s9 [771,875); `acts/a17.tsx` → s10 [875,958) s11 [958,1027) s12 [1027,1095) |
| **E** (Gen Alpha 2026: his room, the tablet, our blocky game + chat) | `app/src/videos/gen08/locations/e26/*` | `acts/a26.tsx` → s13 [1095,1176) s14 [1176,1300) s14b [1300,1358) s15 [1358,1412) |

Your act file holds a placeholder: replace it, keeping the export name and EXACTLY the frames above (use the `B.sNN`
beats, never literal numbers). Test compositions only if really needed (`gen08/tests/<Tag>Test.tsx` + ONE
`<Composition id="Gen08<Tag>" …/>` line in `Root.tsx`: Root is shared — add a row to `docs/LOCKS.md` first, re-read
Root.tsx right before editing, run tsc, remove your LOCKS row). **Another video (07) is being built in this same folder
right now** by other agents: never touch `gen07` files or `videos/07-*`, and respect `docs/LOCKS.md` rows of others.
**Shared files** (`characters/*`, `app/src/engine/*`, `tools/*`, `Root.tsx`): lock before editing; every existing
drawing must stay bit-identical (hash-compare before/after).

## Cross-agent pieces (write these FIRST, then put `// READY` on line 1 of the file)
- **A → `gen08/locations/living/index.ts`:** `<LivingRoom8 era tod … />` — a copy of video 06's room with ALL Christmas
  removed (no tree, gifts, stockings, wreath, garland, cards, potato, cookies, milk; the mantel gets ordinary era décor:
  a clock that can show any time — s4 spins it an hour —, photos, a vase), `era` e62/e86/e02/e17/e26, `tod` "eve"/"day",
  a stair or hallway doorway in the back (the girl waves there in s4), the family PC corner for 2002, and the same
  armchair spot in every era (the loop: dad 1962 and dad 2026 sit in it). Only A uses it.
- **cast8 → `videos/08-crush-date/CAST.md`:** the list of new ids / poses / expressions / props, each marked `READY` when
  drawn. Location agents start with existing poses as stand-ins and switch when an item is READY. Missing something?
  Append a line under "Requests" in `CAST.md` (the only shared file you may append to).

## cast8: what to draw (brush kit only; every existing drawing stays bit-identical — hash-compare before/after)
The askers are **teenage** versions of our cast (same faces as the kid versions, older body: longer legs/neck, teen
proportions, era clothes). New ids: `teenBoomer` (~16, 1.72 m, 1962: short side-part, pressed shirt + slacks, Sunday
best), `teenX` (~15, 1.62 m, 1986: big permed/side-pony hair, oversized sweater, jeans), `teenMill` (~14, 1.62 m, 2002:
frosted spikes, baggy jeans, graphic tee — `kidMill` grown up), `teenZ` (~17, 1.66 m, 2017: middle part, oversized
hoodie / pyjama tee for bed). Plus `crush62` (1962 teen girl: ponytail, sweater + skirt) and the era adults below.
Hand-held props are drawn on the card: a small **bouquet** (fresh / wilted variant), a phone **receiver with a coiled
cord**, **smartphones** (screen side toward the holder), a **tablet** (kid case), a **newspaper**, **reading glasses**.
- **teenBoomer**: `walkFlowers` (4-frame walk cycle facing right + `flip`, flowers held in front; nervous), `knock`
  (2 frames: knuckles at the door; flowers in the other hand), `freeze` (startled, flowers raised; gulp), `sofaFlowers`
  (seated stiffly on a sofa/armchair edge, flowers on the knees; polite nod / glazed).
- **dad62** (her dad): `doorOpen` (standing in a doorway, one hand on the door, newspaper under the arm; stern, one
  brow), `armchairTalk` (2 frames: seated, gesturing animatedly about baseball; delighted).
- **crush62**: `stairsWave` (standing, waving shyly; hopeful → sad).
- **teenX**: `wallDial` (standing at a wall phone, receiver at the ear, finger dialing; nervous), `closetSit` (sitting on a
  closet floor among coats, knees up, receiver at the ear, cord coming in; whispering/hopeful → terror), `hangUp` (2
  frames: slamming the receiver onto a phone base on her knees; panic → relief).
- **mom84** (his mom): `wallPhoneHello` (standing at a kitchen wall phone, receiver at the ear; warm smile).
- **teenMill**: `typeCRT` (seated at a computer desk, hands on keyboard; hopeful), `despairCRT` (hands on head; despair).
- **mom02**: `phoneEarChat` (standing, cordless phone at the ear, chatting happily, oblivious).
- **teenZ**: `bedPhone` (sitting up in bed against pillows, phone in both hands near the face, thumbs typing; hopeful
  glow), `bedCheck` (3 variants: lying on her side checking the phone / phone on the chest / sitting cross-legged; tired →
  gloomy), expression `stone` (dead-eyed deadpan) for "lol".
- **Alpha** (main cast, inkcolor.js, his usual chibi scale): `tabletHold` (seated, tablet in both hands, screen toward his
  face; proud/smug), `tabletType` (2 frames: thumbs typing; smug), `sendSquint` (eyes squeezed shut, tapping SEND;
  hopeful), `cheer` exists — check it with a tablet in one hand or drop the tablet.
- **millennial** (main cast adult as HER DAD 2026): `armchairTablet` (seated in an armchair, holding a tablet close,
  reading glasses on the nose; `confused` / squint, 2 variants).
- **teens for the hook** use the poses above (seated variants on the same sofa/floor).
Order: teenBoomer (`walkFlowers`, `knock`, `freeze`, `sofaFlowers`), dad62 (`doorOpen`, `armchairTalk`), teenX
(`wallDial`, `closetSit`, `hangUp`), teenMill, mom02, teenZ, Alpha, millennial `armchairTablet`, crush62, mom84; mark
READY as each works.

## Shot contract (owner's rules, hard)
- **Era changes** — the first shots of s2 (the hook ends in 2026 → e62), s5 (e62 → e86), s7 (e86 → e02), s10
  (e02 → e17), s13 (e17 → e26) use `xfade: ERA_XFADE` and `grade: eraGradeIn(era, prevEra, from)`. All other shots use
  `ERA_GRADE[era]` of their act; s16 is e26. The hook waves through all five (the grade follows the visible era).
- **Shot length:** no shot (and no sub-shot inside a shot) shorter than 30 frames, except the hook's era wave (s1), where
  the composition stays and only the era changes.
- **Camera:** one slow, smooth move per shot (a glide of at least 40 frames, soft ease in/out, no "move-stop"). Background
  speed ≤ 8 px per frame on textured walls. Faces front-on or from the side, never from behind. No flash transitions,
  no whips, no fast orbits. Only the hook (first ~2 s) may move fast and close. Never attach the camera to a shaking
  object. Focus changes as slowly as the camera.
- **Show it at the word:** what the voice names is on screen when it is said (phone, dial, family, dad, hung up, mixtape,
  walked, house, knocked, dad, door, baseball, an hour (clock), never saw her, called, cord, closet, his mom, hung up,
  chat app, computer, phone line/modem, Mom, died, DMs, hey, Seen, three days, lol, gifted, rare pet, typed, each line of
  the chat, sigma, worked, her dad, what it means). Every person has a readable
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
- **No logos or real brands on screen:** our own chat app (a yellow buddy icon, NOT the real running man), our own DM app
  (no real Instagram/Snapchat look), **our own blocky game** (chunky avatars and a glowing pet of our design; NOT the
  Roblox logo, font or "R" tile, no Adopt Me! pets copied), our own tablet/phone shapes, no band names on posters.
  Brand names only in the voice. On-screen text exactly as spoken ("hey", "Seen", "lol", the chat lines, "YES").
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
  key sound events** in your shots (footsteps, knocks, door creak, baseball on TV + crowd, clock ticks/whirr, dial
  clicks, ring, cord rustle, closet door, "Hello?" pick-up, receiver slam, keyboard typing, modem screech, phone pick-up
  beep, "disconnected" sound, message send whoosh, "Seen", notification ping, crickets/morning birds of the day/night
  cycle, game sparkle + pet chime, typing taps, SEND, hearts/success jingle, cheer, tablet taps, whooshes on era
  waves), and any shared-file problems. Do not
  paste code. Do not commit (the director commits).
