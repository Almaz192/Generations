// The five generations every style must draw, in this order and with these people (so styles compare 1:1).
// Ages are "today" (late 2026) for a typical member of the cohort.
export const GENS = [
  { id: "alpha", label: "Gen Alpha", years: "2010–2024", age: 10, sex: "m",
    cues: "kid: big head vs body (about 2.4 head-heights tall), round full cheeks, big eyes, tiny nose, gap tooth or tooth missing; hoodie in a loud colour, sneakers, tablet or game controller in hand, maybe big headphones round the neck" },
  { id: "z", label: "Gen Z", years: "1997–2012", age: 22, sex: "f",
    cues: "young woman: slim, about 3.1 head-heights, middle-part or curtain-bang hair (or claw clip), oversized clothes (cropped top + very wide trousers or giant hoodie), chunky sneakers, phone always in hand, tiny earbuds, unimpressed half-lidded eyes" },
  { id: "millennial", label: "Millennial", years: "1981–1996", age: 38, sex: "m",
    cues: "man: about 3.3 head-heights, trimmed beard, side-swept or slightly thinning hair, round or square glasses, tired eye bags (one short line under each eye), cardigan or flannel over a tee, slim chinos, coffee cup in hand, slightly hunched shoulders" },
  { id: "x", label: "Gen X", years: "1965–1980", age: 52, sex: "f",
    cues: "woman: about 3.3 head-heights, shoulder-length hair with grey streak or roots, sunglasses pushed up on the head, a forehead line and smile lines, denim or leather jacket, boots, arms crossed or hand on hip, dry smirk" },
  { id: "boomer", label: "Boomer", years: "1946–1964", age: 70, sex: "m",
    cues: "older man: about 3.1 head-heights (stoop shortens him), white/grey hair only on the sides (bald top) or neat white side part, BIG ears and nose (they keep growing with age), jowls, wrinkles (crow's feet, nasolabial folds, 2-3 forehead lines), glasses on the nose, cardigan or polo with a belly, trousers pulled high, slight forward lean, maybe a newspaper or a cane" },
];
// expressions every style must support now (more later: cry, laugh, angry, smug, sleepy ...)
export const EXPRS = ["neutral", "shock"];
