# Brief for the EDIT agents: video 04 "What Schools Banned" (assembly, 2026-12-03)

The locations, props, extras and cast for video 04 are built (agents out4, rooms4, props4, kids4, cast4). Your job now is
to turn their **test compositions** into the **real shots** of the edit. Each shot gets exact frames from the
voice-anchored timeline. Read `docs/BRIEF_GEN04.md` first: the hard rules, the render-safety rule and the stills
command all still apply.

## Files
- **The edit:** `app/src/videos/gen04/Gen04.tsx`, composition `Gen04`, 1080×1920 at 30 fps.
  - It concatenates `actHook()`, `act68()`, `act99()` and `act26()` and checks that the shots tile the timeline.
  - Captions and the generation label are already burned in by `Captions.tsx`.
  - **Do not edit** `Gen04.tsx`, `Captions.tsx`, `timeline.ts`, `eras.ts`, `acts/common.tsx` or `Root.tsx`.
- **Your act file:** you are its only writer. Replace its placeholder. Keep your own helpers inside your act file.
  Do not edit location, prop or extras files (they have owners). If something there is broken, describe it in your
  report.
  | file | export | frames | shots |
  |---|---|---|---|
  | `acts/hook.tsx` | `actHook()` | `[0, B.s3)` | s1, s2 |
  | `acts/a68.tsx` | `act68()` | `[B.s3, B.s9)` | s3, s4, s5, s6, s7, s8 |
  | `acts/a99.tsx` | `act99()` | `[B.s9, B.s15)` | s9, s10, s11, s12, s13, s14 |
  | `acts/a26.tsx` | `act26()` | `[B.s15, TOTAL)` | s15, s16, s16b, s16c, s17 |
- **Beats:** `gen04/timeline.ts` (`B`). Shot boundaries are the `B.sNN` beats. Time events inside a shot to the word
  beats (`B.hair`, `B.cut`, `B.handful`, `B.wall`, `B.focus`, `B.film`, `B.each`, …). If you need another word,
  use `T.at("word#n")` from `timeline.ts`.
- **What each shot shows:** `videos/04-school-bans/shotlist.md` (the "Кто и что делает" column). The voice is
  `videos/04-school-bans/voice/words.json`.
- **Starting points** (copy, then improve):
  - `tests/SchoolTest.tsx` → `locations/school` (`SCHOOL_CAMS`, marks, people helpers).
  - `tests/OutsideTest.tsx` → `locations/outside` (cams `s3Push`, `s4Counter`/`s4Mirror`/`s4Floor`, `s6Circle`, `s8Pull`).
  - `tests/PropsTest.tsx` → `locations/props` (`TeacherDesk`, `deskMotion`, `contentsFor`, `PROPS_CAMS`, props).
  - Read the agents' own reports in the headers of those files and the `index.ts` exports.
- **Reference edit:** `gen03/acts/*.tsx` and `gen03/Gen03.tsx` for the Shot table style, `eraGradeIn`, `ERA_XFADE`,
  `People` and `extraFace`.

## Contract for the shots
- **Era changes** (the first shot of s3, s6, s9, s12, s13, s15) use `xfade: ERA_XFADE` and
  `grade: eraGradeIn(era, prevEra, from)`. Use `ERA_GRADE[era]` otherwise. The eras are e68, e85, e99, e07, e17, e26.
  The hook is e26.
- **The drawer is the throughline.** It is the same oak `TeacherDesk` in the class of every era. Its contents grow with
  `contentsFor(era)`, so in 2026 the drawer is full, like the hook. Things swept in by a teacher land *in* the drawer
  (`dropItem` / `arrive` frames matched to the camera).
- **Cast:**
  - Main cast: Alpha via `Card gen="alpha"`. He has no seated pose, so sink a standing card behind the desk or table to
    y −0.05, and match his head to the extras (he reads about 1.3× bigger, so set `height`/scale).
  - Extras ids are in the kids4 report (`docs/DECISIONS.md` → «Ролик 04 — массовка и учителя»).
  - The 1968 boy is `kidBoomerMop` before the haircut and `kidBoomerCut` after it. In s4 the hair falls at `B.cut`; in s5
    he is back in class with the short cut.
  - The Gen X kid is `kidX`, the Millennial `kidMill`, the Gen Z girl `kidZ`.
- **Camera and timing** (owner's rules):
  - One slow, smooth move per shot. No whips or fast orbits.
  - Something new happens every ~3 s (an action, a reaction, a focus pull).
  - Faces front-on or from the side, with readable emotions.
  - Show what the voice names, at that word.
  - The frames near the camera are lived-in, never empty.
  - No flash transitions. Inside an era, hard cuts are fine.
- **Screen space:**
  - The top ~400 px holds the generation label, so no key face up there.
  - The captions sit around y ≈ 1250–1500 px, so keep the key action and faces in the band y ≈ 450–1200.
- **No 3D bugs** (the owner checks for them):
  - Every person and prop is in place on the first frame of a shot (no pop-in).
  - No z-fighting, no people or props inside each other.
  - Nobody is cut off oddly at the frame edge in close-ups.
  - Check the first frame and a mid frame of every shot.
- **No logos or brands on screen.** Names like Pokémon and GPK are only spoken in the voice.

## Check and report
- Run `npx tsc --noEmit` clean in `<ROOT>\Generations\app`.
- Render half-size stills of the `Gen04` composition (the command is in `BRIEF_GEN04.md`):
  - every shot's first frame, a mid frame and a frame at its key word;
  - tag them `edit_<act>_N.png` in `videos/04-school-bans/stills/`.
- Read the stills and iterate until they are good. Then make one contact sheet, `edit_<act>_sheet.png`.
- Final report, ≤ 15 lines: shots with their frames, what each shows, known weak spots, and any owner-file problems.
