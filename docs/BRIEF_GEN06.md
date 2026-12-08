# Brief for agents — video 06 "What did every generation ask Santa for?" (2026-12-06)

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 59.4 s = 1783 frames) for the channel
"Generations": hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion. It is a
**Christmas** video and must ship before the holidays: work fast, but quality comes first. Save working states often.
Videos 03–05 built most of what you need. **Reuse them.** Each location agent builds its locations AND the final shots
of its acts in one go.

## The video in one paragraph
The hit Christmas toy of each generation's childhood, explained in one line, and what went wrong with it. Hook: one
living room by the fireplace on Christmas Eve, a cookie plate + milk on the mantel next to a potato with plastic eyes,
nose and mouth; the room "waves" through five eras while each era's kid writes a letter to Santa. 1962: the Boomer boy
watches a black-and-white TV commercial for a potato-face kit, on Christmas morning gets eyes/nose/mouth but no potato,
takes one from Mom's kitchen. 1981: the Gen X girl can't solve the colour cube, nor can her brother or Dad, so she peels
off the stickers. 1998: the Millennial boy unboxes a furry talking robot toy; at 3 a.m. its eyes open in the dark; it has
no off switch. 2015: the Gen Z girl rides a hoverboard past the tree; the TV news says they catch fire; Dad parks it in
the garage next to the fire extinguisher. 2026: Gen Alpha writes Santa a letter by hand: PS5 + GTA 6, TOTAL $679.98;
Grandpa (our Boomer, ~70) reads the total twice; Christmas morning Grandpa's gift is… a potato with a plastic face
(the hook's first object: the loop).

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `<ROOT>\Generations\docs\DECISIONS.md` (taste and rules; every «Отзыв владельца» is a hard
  rule), `docs\SCENE_PLAN.md` §3 (camera).
- `<ROOT>\Generations\videos\06-santa\shotlist.md` — ALL shots (Russian): place, who does what with which emotion, camera.
  Voice: `videos/06-santa/voice/words.json`, text in `videos/06-santa/SCRIPT.md`.
- `docs/BRIEF_GEN05.md`: same hard rules, render-safety rule, stills command and shot contract (paths change 05 → 06).
- Engine API: `<ROOT>\Generations\app\src\engine\index.ts` (`<Shots>`, `<Card>`/`<SeatedCard>`, `<Crowd>`, camera keys,
  assets, `<LookRig look sunWorld keyColor …/>` — NOTE `keyColor`, never `key`).
- **Reuse first:** `app/src/videos/gen03/locations/rooms/` (`RoomShell`, `living02`, `living17`, `kitchen02`,
  `bedroom17`, furniture, lamps, `crt.tsx`), `gen03/locations/screens/`; `app/src/videos/gen05/locations/kitchen62/`
  (1962 kitchen), `gen05/locations/alpha26/` (2026 living room, bedroom, gadgets), `gen05/locations/z17/` (2017 phone
  art); `gen04/locations/props/`; `gen05/acts/*.tsx` for shot style (camera keys, DOF, seated cards, Alpha scale).
  Characters: `characters/styles/extras.js` (`kidBoomer kidX kidMill kidZ`, era kids, `dad62 mom84 mom02`, poses on
  `characters/out/sheet0{3,4,5}x_*.png`), `characters/styles/inkcolor.js` (main cast; Alpha `penWrite`, `handsBehindHead`…).

## Director's files (read-only for everyone)
`app/src/videos/gen06/Gen06.tsx` (merges all acts, checks they tile `[0, TOTAL)`), `timeline.ts` (`B` beats: shot
boundaries `B.sNN` + word beats), `eras.ts` (`Era6` = e62 e81 e98 e15 e26, `ERA_GRADE`, `eraGradeIn`, `ERA_XFADE`),
`Captions.tsx` (captions + generation label burned in), `acts/common.tsx`, `Root.tsx`.
Need another word beat? `T.at("word#n")` inside your own file (see `timeline.ts` header).

## Who owns what (each file has ONE writer)
| agent | files | act file → shots (frames at 30 fps) |
|---|---|---|
| **cast6** (characters) | `characters/styles/extras.js`, `characters/styles/inkcolor.js`, `characters/sheet06x.mjs`, `characters/out/sheet06x_*.png`, `videos/06-santa/CAST.md` | — |
| **A** (the living room × 5 eras, hook, 1962 living room, finale) | `app/src/videos/gen06/locations/living/*` | `acts/hook.tsx` → s1 [0,77); `acts/a62.tsx` → s2 [77,261) s3 [261,343); `acts/fin.tsx` → s17 [1671,1783) |
| **B** (1962 kitchen + Gen X 1981) | `app/src/videos/gen06/locations/b/*` | `acts/a62k.tsx` → s4 [343,421); `acts/a81.tsx` → s5 [421,538) s5b [538,625) s6 [625,682) |
| **C** (Millennials 1998) | `app/src/videos/gen06/locations/c98/*` | `acts/a98.tsx` → s7 [682,883) s8 [883,956) s9 [956,1012) |
| **D** (Gen Z 2015 + garage) | `app/src/videos/gen06/locations/d15/*` | `acts/a15.tsx` → s10 [1012,1176) s11 [1176,1240) s12 [1240,1343) |
| **E** (Gen Alpha 2026: kitchen table, letter, tablet, Grandpa) | `app/src/videos/gen06/locations/e26/*` | `acts/a26.tsx` → s13 [1343,1418) s14 [1418,1490) s14b [1490,1567) s15 [1567,1627) s16 [1627,1671) |

Your act file holds a placeholder: replace it, keeping the export name and EXACTLY the frames above (use the `B.sNN`
beats, never literal numbers). Test compositions only if needed (`gen06/tests/<Tag>Test.tsx` + ONE `<Composition
id="Gen06<Tag>" …/>` line in `Root.tsx`: Root is shared — add a row to `docs/LOCKS.md` first, re-read Root.tsx right
before editing with the Edit tool, run tsc, remove your LOCKS row).
**Shared files** (`characters/*`, `app/src/engine/*`, `tools/*`, `Root.tsx`) are used by other channels' chats running
right now: lock them in `docs/LOCKS.md` before editing (cast6 locks `characters/styles/extras.js` + `inkcolor.js` for its
whole run), and every existing drawing must stay bit-identical.

## Cross-agent pieces (write these FIRST, then put `// READY` on line 1 of the file)
- **A → `gen06/locations/living/index.ts`: `<LivingRoom era tod tvScreen? lite? />`** — ONE room box (reuse video 03's
  `RoomShell`), centred on the origin, floor y = 0, open front toward +z; `era: Era6` swaps wallpaper/floor, sofa, the
  era TV (1962 wooden console B&W; 1981 wood-grain CRT; 1998 grey CRT; 2015 flat LED on a stand; 2026 big thin flat),
  the tree and its lights (1962 big C9 bulbs + tinsel; 1981 coloured bulbs; 1998 mini-lights; 2015 warm LED; 2026 warm
  LED + smart-ish décor), stockings + the cookie plate and milk on the mantel; `tod: "eve" | "morning"` sets window light
  (eve = dark-blue window, lamps + tree light; morning = daylight from the window + tree lights on); `tvScreen` = a
  React node / texture rendered on the TV's screen (D puts the news there, A the 1962 commercial). Export named marks
  (`LIVING_MARKS`: rug spot by the tree, sofa seats, coffee table, mantel, TV, window) so others place cards and cameras
  without guessing. Until it says `// READY`, B/C/D build with a stand-in box and switch the moment it is ready.
- **cast6 → `videos/06-santa/CAST.md`:** the list of new pose / expression / prop names per character, each marked
  `READY` when drawn. Location agents start with existing poses as stand-ins and switch when an item is READY. Missing
  something? Append a request line under "Requests" in `CAST.md` (the only shared file you may append to).

## cast6: what to draw (brush kit only; every existing drawing stays bit-identical — hash-compare before/after)
Hand-held toys are drawn in the card (brush), not 3D: **potato-face kit parts** (white plastic eyes on pins, a red nose,
a mouth with lips — our own generic shapes), a **real potato**, the **potato with the plastic face**, a **3×3 colour
cube** (plain colours, no logo), a **furry robot toy** (our own design: round fluffy body, big lidded eyes, small beak,
ears — NOT a copy of any brand's toy), a **screwdriver**, a **hoverboard** under the feet (two wheels + a footboard, plain).
- **kidBoomer** (1962): `tvSit` (cross-legged on the rug, looking up at a TV; awe / excited), `openBox` (kneeling,
  lifting a gift box lid; joy → confused), `holdPart` with prop `eyes`/`nose`/`mouth` (holds one part up), `grabPotato`
  (tiptoe, both hands on a potato; mischievous), `holdPotatoFace` (proud grin).
- **mom62** (NEW id: 1962 mom, apron, set curls): `stoveTurn` (at the stove, turns her head; eyebrow / judge).
- **kidX** (1981, 80s sweater): `cubeTwist` (sitting on the rug twisting the cube; frustrated → angry), `cubePeel`
  (peeling a sticker; sly), `cubeShow` (holds up the "solved" cube; smug).
- **kid84** brother (1981 outfit): `cubeTry` (squinting at the cube; confused). **dad81** (NEW outfit for an adult man:
  moustache, 80s sweater; reuse `dad62` face or a new one): `cubeTry`, `giveUp` (shrug, hands the cube back).
- **kidMill** (1998, pyjamas on Christmas morning): `unboxToy` (kneeling, holding the furry toy up; joy), `bedScared`
  (lying in bed, blanket to the nose, eyes wide; terrified — face visible), `flipToy` (sitting in bed, toy upside down
  in one hand, screwdriver in the other; despair).
- **kidZ** (2015, Christmas pyjamas/hoodie): `hoverRide` (standing on the hoverboard, one arm out, phone selfie in the
  other; excited), `holdBoard` (seated on the sofa hugging the hoverboard; shock), `doorSad` (standing in a doorway; sad).
- **dad15** (NEW outfit/adult man 2015: quarter-zip or flannel, beard optional): `sofaSit` (shock), `carryBoard`
  (carrying the hoverboard at arm's length; deadpan).
- **Gen X adult (main cast `genx`)** as the 2015 mom: seated on a sofa, `shock` — use existing if it works, else `sofaShock`.
- **Alpha** (2026, Christmas sweater option): `penWrite` exists (writing seated) — check it reads at a kitchen table;
  `leanBack` (seated, leaning back; smug — `handsBehindHead` may do), `tabletDream` (seated, looking at a tablet on a
  stand; dreamy expression), `giftPotato` (holding the potato-face out with both hands; confused / awkward).
- **Boomer (main cast `boomer`, ~70) as Grandpa** (Christmas sweater colours): `readLetter` (holds a sheet, reading
  glasses on the nose; squint → shock), `glassesOff` (glasses in one hand, sheet in the other, sheet brought close;
  shock), `giveGift` (proud warm smile, hands open toward the kid).
Order: what the most shots need first (kidBoomer, kidX `cubeTwist`, kidMill `unboxToy`, kidZ `hoverRide`, Alpha
`giftPotato`, Grandpa `readLetter`), mark READY as each works. Sheets: `characters/out/sheet06x_*.png`.

## Shot contract (owner's rules, hard)
- **Era changes** — the first shots of s2 (e26→e62: the hook ends in 2026), s5 (e62→e81), s7 (e81→e98), s10 (e98→e15),
  s13 (e15→e26) use `xfade: ERA_XFADE` and `grade: eraGradeIn(era, prevEra, from)`. Everything else `ERA_GRADE[era]`.
  The hook waves through all five (A: the grade can follow the visible era).
- **Camera:** one slow, smooth move per shot (a glide of at least 40 frames). Something new every ~3 s. Faces front-on or
  from the side, never from behind. No flash transitions, no whips, no fast orbits. Only the hook (s1) may move fast.
- **Show it at the word:** what the voice names is on screen when it says it (TV, eyes, nose, mouth, potato, kitchen,
  cube, stickers, furry robot, talked, blinked, three a.m. clock, switch, hoverboard, wheels, news, fire, garage,
  extinguisher, letter, PlayStation/GTA lines on the letter, the game, total, Grandpa, potato). Every person has a
  readable emotion.
- **Paper and screens always face the one who writes/reads** (owner's rule from video 05): the letter lies in front of
  Alpha turned to him; close-ups of it are over his shoulder / from his side.
- **Screen space:** the top ~400 px holds the generation label (no key face there). Captions sit at y ≈ 1250–1500 px.
  Keep faces and key action in the band y ≈ 450–1200.
- **Lived-in frames:** Christmas is dense: tree, gifts, stockings, garland, cards, cookies, era props. No empty corners
  near the camera (owner complained about empty frames).
- **No 3D bugs:** no pop-in on a shot's first frame, no z-fighting, nobody inside anything, no floating/sunken feet, no
  faces cut by the frame edge. Check first, mid and key-word frames of every shot.
- **No logos or real brands on screen:** our own potato-face kit box ("FUNNY FACE KIT 98¢" is fine), plain colour cube,
  our own furry robot, plain hoverboard, our own TV news ("NEWS 7", "HOVERBOARD FIRES" lower third), our own game poster
  (a sunny palm-tree city at sunset, NO title lettering that imitates the real game, nothing violent). Handwritten words
  on the letter ("PS5", "GTA 6", prices) are fine. No real console shapes copied 1:1. Brand names only in the voice.
- **Family-safe, American:** US homes (stockings on the mantel, cookies and milk for Santa, a suburban garage).
- **Drawn things** go through the brush kit (`characters/brush.js`). Fonts: `DISPLAY` Luckiest Guy, `HAND` Patrick Hand.
- **Light:** every light has a visible source (tree lights, lamps, window, TV glow). One environment/HDRI per shot.
- **Render-safety:** everything the picture depends on is set during render or at creation (`useMemo`), never in
  effects or ref callbacks. Budget ≤ 1.5 s per full-size frame.
- **Assets:** no downloads. Use `app/public/assets/` and code. If a CC0 download is essential, name it in your report.

## Check and report
- `npx tsc --noEmit` clean in `<ROOT>\Generations\app` (others are editing too: only YOUR errors must be zero).
- Half-size stills of the **`Gen06`** composition (your acts) with your own bundle dir:
  `cd <ROOT>/Generations/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/gen06<tag>-bundle &&
   npx remotion still $STUDIO_TMP/gen06<tag>-bundle Gen06 $STUDIO_ROOT/Generations/videos/06-santa/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}' --concurrency=1`
  (re-bundle after edits). First, mid and key-word frame of every shot; read them and iterate until they are good;
  then one contact sheet `<tag>_sheet.png` in the same folder.
- Final report ≤ 15 lines: shots with frames and what each shows, weak spots, render time per frame, **frames of the
  key sound events** in your shots (TV jingle, box rip, plastic clicks, potato thud, cube clicks, sticker peel, toy
  chirps/whirr, alarm-clock glow, screwdriver, hoverboard whirr, TV news sting, garage door, extinguisher clank, pen on
  paper, tablet chime, paper rustle, glasses, gift-wrap rip), and any shared-file problems. Do not paste code.
