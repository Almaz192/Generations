# Video 06 cast — new poses / expressions / props (owner: cast6)

Location agents: start with existing poses as stand-ins, switch when an item is marked READY.

## Items
(cast6 fills this list: `id / pose / expr / prop — READY`)
kidBoomer (outfit kid62; extras.js) / tvSit 0-2 (cross-legged; expr awe, excited, plead) — READY
kidBoomer / openBox 0-1 (kneeling; joy, confused; lid held in a hand; pts.lid, pts.box not drawn: the box is 3D between the knees) — READY
kidBoomer / holdPart 0-3 (kit part in the right hand: 0 eyes, 1 nose, 2 mouth, 3 = empty open hands; pts.part; expr happy/confused) — READY
kidBoomer / grabPotato 0-1 (both hands on a potato; mischievous; pts.potato) + holdPotatoFace 0-1 (potato with the plastic face; proud; pts.potato) — READY
mom62 (outfit mom1962, variants 0/1; extras.js) / stand + stoveTurn 0-1 (faces screen-left, spoon; neutral / judge; pts.spoon) — READY
kidX (outfit kid81 = 80s sweater) / cubeTwist 0-2 (cross-legged, frustrated -> angry; cube twists 0 -> 0.95; pts.cube) + cubePeel 0-1 (sly) + cubeShow (smug; solved cube) — READY
boyCurly / kid84 or kid81 / cubeTry 0-1 (sits on a sofa: use `sit` contract, SIT4 legs; squint, confused) — READY
dad81 (outfit dad1981, moustache; extras.js) / cubeTry 0-1 (sofa) + giveUp 0-1 (shrug; frame 1 = hand open, no cube; worried, awkward) — READY
kidMill (outfit xmasPJ, variants 0-3 = red / green / cream / blue Christmas pyjamas) / unboxToy 0-3 (kneeling, the furry toy at the chest facing us; 0 eyes open+beak shut, 1 beak open, 2 eyes shut, 3 beak open + eyes shut; pts.toy; joy) — READY
kidMill unboxToy + flipToy REDRAWN (2026-12-06, director fix): toy now ~68% size (w 84 / 82), soft fluffy outline, darker teal fur, cream belly, orange beak, small ear tufts; anchors unchanged — READY
kidMill (xmasPJ) / bedScared (seat-height figure, blanket pulled to the nose, fists on its edge; expr terrified or asleep; the blanket reaches 26 px under the sole line y=500: put the sole line = mattress surface; blanket colour = colors.blanket, default blue) — READY
kidMill (xmasPJ) / flipToy (sits up, blanket over the lap, toy upside down BACK to us in the screen-left hand, battery door + 2 screws, screwdriver in the other hand; despair; pts.toy, pts.screwdriver) — READY
kidZ (outfit xmasPJ variant 1 = green) / hoverRide (stands on a plain hoverboard drawn under the feet, selfie phone up-right; excited; pts.board = board centre at its top edge) — READY
kidZ (xmasPJ) / holdBoard (sit contract: sofa; hugging the board in front; shock; pts.board) + doorSad (standing slumped; sad) — READY
dad15 (outfit dad2015 = red flannel + beard; extras.js) / stand + sofaSit 0-1 (sit contract; shock) + carryBoard (board at arm's length; deadpan; pts.board) — READY
Alpha (main cast, inkcolor; Christmas colours via `colors`) / giftPotato (standing, potato with the plastic face held out in both hands at the belly; confused / awkwardSilent; anchors.potato) — READY
Alpha / tabletDream (seated at a table = penWrite contract, desk y 416, seatY 466; cheek on the screen-left hand, other hand flat; serene / happy; anchors desk, head) — READY
Alpha leanBack = `handsBehindHead` (existing) — use as is.
Grandpa (main-cast `boomer`, colors {top:"#b8322e", tee:"#f3ead6"} for the sweater) / readLetter (sheet held at the chest, blank BACK to us, faint see-through lines; confused -> shock; anchors.sheet) — READY
Grandpa / glassesOff (readers in the screen-left hand, NOT on the nose; sheet held up close at the face; shock; anchors.sheet, anchors.glasses) — READY
Grandpa / giveGift (both palms up toward the kid; proud / happy; anchors palmL, palmR) — READY
Gen X mom on the sofa (main cast `x`): existing `couchPhone` / `sit` with expr `shock` work as is (no new pose needed).
New expressions (all people in extras.js): awe, excited, joy, confused, mischievous, proud, judge, frustrated, angry, sly, dreamy, squint (plus the earlier set). New outfits: kid81, dad1981, dad2015, mom1962, xmasPJ.

## Requests
(location agents append one line each: `agent: id + pose/expr needed + shot`)
C: kidMill `unboxToy` (outfit pajamas, kneeling on the rug, both hands holding our furry toy up at chest height, facing the viewer; joy) — please give it pose frames 0 = eyes open / beak shut, 1 = beak open (talking), 2 = eyes shut (blink), 3 = beak open + eyes shut; the toy must be big enough to read in a medium close-up (s7, 6.7 s).
C: kidMill `bedScared` (lying in bed, blanket pulled to the nose, face toward the viewer; expr `terrified`; also usable with expr `asleep` for the first 0.3 s) — s8; the card stands on the mattress top, so its soles line = the mattress surface.
C: kidMill `flipToy` (sitting up in bed, toy held UPSIDE DOWN in one hand with its BACK to the viewer: smooth belly, a small square battery door with two screws, NO switch anywhere; screwdriver in the other hand; despair) — s9; the toy's back should be large (readable in a close push on the hands). Anchors in `extraAnchors` pts: `toy`, `screwdriver` if possible.
D: kidZ pose hoverRide (selfie on the board) + holdBoard + doorSad; dad15 sofaSit + carryBoard (+ stand, deadpan/shock) — s10, s11, s12. Using stand-ins (danceSelfie / manYoung casual) until READY.
E: Alpha `tabletDream` (seated at a table, desk anchor y 440 like penWrite/deskStare; hands resting on the table / one hand chin; head tilted a little, eyes half-closed or looking up-aside, dreamy `serene`/`happy`) — s14bb; stand-in deskStare + serene. Alpha `leanBack` = `handsBehindHead` already works (smug) — no need.
E: Grandpa (main-cast `boomer`, Christmas-sweater colours via `colors` top/tee) `readLetter` (standing, holds a sheet in both hands at chest height, the sheet turned to HIM so we see its blank back; head tilted down, `confused` -> `shock`) and `glassesOff` (glasses in one hand, sheet in the other brought up close to his face; `shock`) — s16 (44 frames, "twice" = glasses off); stand-in `default`. A 3 cm-wide strip of the sheet's back showing faint see-through lines would be nice but not needed.
A: kidBoomer `holdPart` 1 (nose) and 2 (mouth) read poorly in the s3 medium shot: the part is small and tucked at the shoulder against the red-white stripes (frame 0 eye reads fine). If possible hold it out ~20 px further from the body, up near the cheek, ~1.5x bigger, same pts.part contract — s3 (B.nose / B.mouth).
