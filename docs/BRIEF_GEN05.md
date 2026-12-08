# Brief for agents — video 05 "How every generation did homework" (2026-12-04)

You are building one part of a vertical YouTube Short (1080×1920, 30 fps, 57.5 s) for the channel "Generations":
hand-drawn 2D character cards in a realistic-but-light 3D three.js world rendered with Remotion. Save working states
often. This is the channel's 5th video: videos 03 and 04 built most of what you need. **Reuse them.**
This time each location agent builds its locations AND the final shots of its acts in one go (no separate edit phase).

## The video in one paragraph
How every generation did its homework. Hook: a dollhouse cut-away of five era rooms, the 2026 chair empty; then a 2026
bedroom where the printer prints an essay by itself while the kid lies on the bed tossing a ball, and a teacher dozing on
her sofa while her laptop ticks the essay by itself (a riddle: no AI shown, no generation label). 1962: the Boomer boy
copies from the family encyclopedia at the kitchen table, finds no answer, drops his head on the book, Dad appears in the
doorway on "toast"; long division by pencil, eraser crumbs. 1986: the Gen X girl searches the library's card-catalog wall;
the one book she needs is gone, another kid walks off hugging it. 2006: a queue to the school's one computer lab; the
Millennial copies a wiki page, prints it, gets the report back with "NOT A SOURCE!" and an F in red pen. 2017: the Gen Z
girl points her phone at a worksheet and the solution steps pop up; one kid posts his answers in the group chat; the
teacher's desk holds 30 identical sheets with the same red circle. 2026: Alpha types one line into a chat, an essay pours
out, he leans back; the teacher pastes it into her own laptop, a check bar runs (the hook's answer); the class is back to
pens and paper, gadgets in a basket; Alpha writes by hand and the shot matches to the 1962 Boomer in the same pose.

## Read first
- `<ROOT>\Generations\CLAUDE.md`, `<ROOT>\Generations\docs\DECISIONS.md` (taste and rules; every «Отзыв владельца» is a hard
  rule), `docs\SCENE_PLAN.md` §3 (camera).
- `<ROOT>\Generations\videos\05-homework\shotlist.md` — ALL shots (Russian): place, who does what with which emotion, camera.
  The voice: `videos/05-homework/voice/words.json` (`SCRIPT.md` has the text).
- `docs/BRIEF_GEN04.md` + `docs/BRIEF_GEN04_EDIT.md`: the hard rules, render-safety rule, stills command and the shot
  contract are the same here (read them; paths change from 04 to 05).
- Engine API: `<ROOT>\Generations\app\src\engine\index.ts` (`<Shots>`, `<Card>`/`<SeatedCard>`, `<Crowd>`, camera keys and
  helpers, assets, `<LookRig look sunWorld keyColor …/>` — NOTE `keyColor`, never `key`).
- **Reuse first:**
  - `app/src/videos/gen03/locations/rooms/` — `RoomShell` + dressings (`Kitchen02`, `LivingRoom17`, `Bedroom17`,
    furniture, lamps, CRT), `screens/` (phones, hands, screen glow), `acts/*.tsx` (how shots use them).
  - `app/src/videos/gen04/locations/school/` — `Classroom era="e07"|"e17"|"e26"` (+ `heroSeat`, `classKids`, marks,
    `SCHOOL_CAMS`), `Hallway07`; `gen04/locations/props/` — `TeacherDesk`, `SchoolLaptop` + `LAPTOP` screens (video 04
    built an invented AI-chat screen), `AlphaPhone`, `PouchCaddy`, `Ruler`; `gen04/acts/*.tsx` — the shot style
    (camera keys, DOF, Alpha's seated card maths `alphaSeat`/`alphaFace`, `ALPHA_S = 0.78`).
  - Characters: `characters/styles/extras.js` (kids of the cast `kidBoomer kidX kidMill kidZ`, era kids `kid62 kid84
    kid07 kid17 kid26`, `dad62`, teachers `teach07 teach17 teach26`, poses on `characters/out/sheet04x_*.png`,
    `sheet03x_*.png`), `characters/styles/inkcolor.js` (Alpha: `deskStare(B)`, `deskLaptop(Up)`, `lunchSit`, `turnSpeak`).

## Director's files (read-only for everyone)
`app/src/videos/gen05/Gen05.tsx` (merges all acts in time order and checks they tile `[0, TOTAL)`), `timeline.ts`
(`B` beats: shot boundaries `B.sNN` + word beats), `eras.ts` (`Era5` = e62 e86 e06 e17 e26, `ERA_GRADE`, `eraGradeIn`,
`ERA_XFADE`), `Captions.tsx` (captions + generation label are already burned in), `acts/common.tsx`, `Root.tsx`.
Need another word beat? `T.at("word#n")` inside your own file (see `timeline.ts` header).

## Who owns what (each file has ONE writer)
| agent | files | act file → shots (frames at 30 fps) |
|---|---|---|
| **cast5** (characters) | `characters/styles/extras.js`, `characters/styles/inkcolor.js`, `characters/sheet05x.mjs`, `characters/out/sheet05x_*.png`, `videos/05-homework/CAST.md` | — |
| **A** (1962 kitchen + the final match cut) | `app/src/videos/gen05/locations/kitchen62/*` | `acts/a62.tsx` → s3 [178,283) s4 [283,364) s5 [364,510) s16 [1630,1726) |
| **B** (1986 library + the hook dollhouse) | `app/src/videos/gen05/locations/library86/*`, `…/locations/dollhouse/*` | `acts/a86.tsx` → s6 [510,649) s7 [649,744); `acts/hook.tsx` → s1 [0,72) |
| **C** (2006 school) | `app/src/videos/gen05/locations/school06/*` | `acts/a06.tsx` → s8 [744,879) s9 [879,938) s10 [938,1051) |
| **D** (2017 Gen Z) | `app/src/videos/gen05/locations/z17/*` | `acts/a17.tsx` → s11 [1051,1170) s12 [1170,1245) s12b [1245,1321) |
| **E** (2026 Gen Alpha) | `app/src/videos/gen05/locations/alpha26/*` | `acts/a26.tsx` → s2 [72,137) s2b [137,178) s13 [1321,1476) s14 [1476,1548) s15 [1548,1630) |

Your act file holds a placeholder: replace it, keeping the export name and EXACTLY the frames above (use the `B.sNN`
beats, never literal numbers). Add a test composition for your locations only if you need one (`gen05/tests/<Tag>Test.tsx`
+ ONE `<Composition id="Gen05<Tag>" …/>` line in `Root.tsx` via the Edit tool; re-read Root.tsx right before editing).

## Cross-agent pieces (write these FIRST, then put `// READY` on line 1 of the file)
- **Every location agent (A, C, E):** export one room component that renders in its own local frame (room centred on
  the origin, floor at y = 0, open front toward +z) and takes a `lite` prop (fewer props, no extra lights) — B places
  them side by side in the hook dollhouse: A → `Kitchen62`, C → `Lab06` (the computer lab), E → `Bedroom26`.
  D's room is video 03's `Bedroom17` (B imports it directly). Until a piece says `// READY`, B builds a stand-in.
- **cast5 → `videos/05-homework/CAST.md`:** the list of new pose / expression names per character, each marked
  `READY` when drawn. Location agents start with existing poses as stand-ins and switch when an item is READY. If a pose
  you need is missing from the list, append a request line under "Requests" in `CAST.md` (that file is the only shared
  one you may append to).

## cast5: what to draw (brush kit only; every existing drawing stays bit-identical — hash-compare before/after)
- **kidBoomer** (1962, seated at a kitchen table, scale for a table top): `copyBook` (writing with a pencil, book open
  beside; expression focus with tongue out), `headOnBook` (despair, forehead on the book), `lookUpScared` (still seated,
  head up, eyes to the doorway), `countFingers` (pencil in one hand, counting on the fingers of the other; tired),
  `writeHand` (writing, head tilted — the SAME silhouette and framing as Alpha's `penWrite`, for the match cut).
- **dad62**: `armsCrossed` (standing in a doorway, stern / judge).
- **kidX** (1986, standing): `catalogFlip` (pulls a long drawer, flips index cards with one hand; determined),
  `jawDrop` (shock).
- **librarian86** (NEW id, 1980s school librarian: cardigan, glasses on a chain, bun): default standing + `shush`
  (finger to lips).
- **kid84** extras: `hugBook` (walking away hugging a book; a walk cycle like other walkers).
- **kidMill** (2006): `queueStand` (bored, backpack), `crtSit` (seated at a computer, hand on the mouse; relief → smug
  expressions), `paperSad` (seated at a desk, holding the returned report; sad).
- **teach07**: `handBack` (standing, hands a paper down to a desk; stern).
- **kidZ** (2017): `phoneOverSheet` (seated at a desk, phone held flat over a worksheet; relief / smirk).
- **teach17**: seated at a desk, expression `eyebrow` (deadpan, one brow raised).
- **Alpha** (inkcolor.js): `bedBall` (lying on a bed on his back, tossing a ball; face readable from the side),
  `handsBehindHead` (seated, leaning back, smug), `penWrite` (seated at a school desk writing with a pen; confused →
  sigh/sad variants), `penStare` (holds the pen up, stares at it like an alien object).
- **teach26**: `sofaDoze` (asleep on a sofa, head tilted), `laptopSit` (seated with a laptop on her lap; deadpan; screen
  light on the face), `basketHold` (standing, holding a basket).
- **kid26** extras: `penWrite` seated (several variants so a class doesn't look cloned).
Order: the poses the most shots need first (Alpha `penWrite`, kidBoomer `copyBook`/`writeHand`, kidMill `crtSit`,
kidZ `phoneOverSheet`), mark each READY as soon as it works. Sheets: `characters/out/sheet05x_*.png`.

## Shot contract (owner's rules, hard)
- **Era changes** — the first shots of s3 (e26→e62), s6 (e62→e86), s8 (e86→e06), s11 (e06→e17), s13 (e17→e26) use
  `xfade: ERA_XFADE` and `grade: eraGradeIn(era, prevEra, from)`. Everything else `ERA_GRADE[era]`. The hook is e26.
  s16 crosses to e62 and back inside the shot (A builds the match cut: Alpha writing in class 2026 → dissolve on
  "like" (`B.like`) to the 1962 Boomer in the same pose and framing → back to Alpha sighing before the end).
- **Camera:** one slow, smooth move per shot (a glide of at least 40 frames). Something new every ~3 s (an action, a
  reaction, a focus pull, a cut on action inside your own frames). Faces front-on or from the side, never from behind.
  No flash transitions, no whips, no fast orbits.
- **Show it at the word:** what the voice names is on screen when it says it (encyclopedia, toast → Dad, divide, index
  cards, checked out, computer lab, Wikipedia, red pen, Photomath steps, group chat, same mistake, ChatGPT, essay, AI,
  pen and paper). Every person has a readable emotion.
- **Screen space:** the top ~400 px holds the generation label (no key face there). Captions sit at y ≈ 1250–1500 px.
  Keep faces and key action in the band y ≈ 450–1200.
- **Lived-in frames:** anything near the camera is dressed with props of the era (owner complained about empty frames).
- **No 3D bugs:** no pop-in on a shot's first frame, no z-fighting, nobody inside anything, no floating/sunken feet, no
  faces cut oddly by the frame edge. Check first, mid and key-word frames of every shot.
- **No logos or real brands on screen:** our own grey-white encyclopedia-wiki page (no puzzle globe, no name in the
  header), our own solver app (camera frame + steps, no logo), our own chat app (no logo), plain printer, plain laptops
  and phones, a plain "family encyclopedia" set (no title on the spines, or invented). Text that is part of the world is
  fine: the red-pen "NOT A SOURCE!" and "F", worksheet numbers, a "QUIET PLEASE" sign. Brand names only in the voice.
- **Family-safe, American:** US school details (lockers, beige PC lab, blue-lined paper, #2 pencils).
- **Drawn things** go through the brush kit (`characters/brush.js`): no perfect circles, no constant-width lines, no
  gloss, no gradients on drawn things. Channel fonts: `DISPLAY` Luckiest Guy, `HAND` Patrick Hand (`engine/fonts.ts`).
- **Light:** every light has a visible source (windows, fluorescent tubes, lamps, screens). One environment/HDRI per
  shot (two in one shot flicker on the first frames).
- **Render-safety:** everything the picture depends on is set during render or at creation (`useMemo`), never in
  effects or ref callbacks. Budget ≤ 1.5 s per full-size frame.
- **Assets:** no downloads. Use `app/public/assets/` and code. If a CC0 download is essential, name it in your report.

## Check and report
- `npx tsc --noEmit` clean in `<ROOT>\Generations\app` (others are editing too: only YOUR errors must be zero).
- Half-size stills of the **`Gen05`** composition (your acts) with your own bundle dir:
  `cd <ROOT>/Generations/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/g05<tag>-bundle &&
   npx remotion still $STUDIO_TMP/g05<tag>-bundle Gen05 $STUDIO_ROOT/Generations/videos/05-homework/stills/<tag>_N.png --frame=N --scale=0.5 --props='{"post":{"dpr":0.5}}' --concurrency=1`
  (re-bundle after edits). First, mid and key-word frame of every shot; read them and iterate until they are good;
  then one contact sheet `<tag>_sheet.png` in the same folder.
- Final report ≤ 15 lines: shots with frames and what each shows, weak spots, render time per frame, **frames of the
  key sound events** in your shots (e.g. book slam, pencil scratch, eraser, door creak, drawer slide, card flips, shush,
  CRT hum + mouse clicks, printer, red-pen scratch, phone camera click, chat pings, keyboard, laptop "done" chime, basket
  drop, pen on paper), and any shared-file problems. Do not paste code.
