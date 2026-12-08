# Video 02 beats for the sound ("Every Generation Runs America for a Day"): the SAME word anchors as
# app/src/videos/gen02/timeline.ts (object B, parsed from the file and recomputed from videos/02-america/voice/words.json),
# plus every derived frame of the edit the sound syncs to (acts/*.tsx constants and the location builders' default beat
# tables, parsed from their files where they are plain object literals), so a new voice take or a re-timed shot moves the
# sound with it.
#   python tools/audio/beats02.py           -> beat table (frame, seconds, anchor)
#   python tools/audio/beats02.py --shots   -> also the derived event frames (EV) used by sfx02.py / music02.py
import math
import os
import re
import sys
import beats01
from beats01 import Timeline, _eval, _strip_comments

ROOT = beats01.ROOT
FPS = 30
VID = os.path.join(ROOT, "videos", "02-america")
WORDS = os.path.join(VID, "voice", "words.json")
GEN02 = os.path.join(ROOT, "app", "src", "videos", "gen02")
TIMELINE_TS = os.path.join(GEN02, "timeline.ts")
LOC = os.path.join(GEN02, "locations")


def parse_beats(tl, path=TIMELINE_TS):
    src = _strip_comments(open(path, encoding="utf-8").read())
    m = re.search(r"export const B\s*=\s*\{(.*?)\n\};", src, re.S)
    if not m:
        raise ValueError("timeline.ts: B object not found")
    B, anchors = {}, {}
    env = {"__at": tl.at, "__B": B}
    for k, ex in re.findall(r"(\w+)\s*:\s*((?:[^,\"]|\"[^\"]*\")+)", m.group(1)):
        e = ex.replace("T.end", str(tl.end))
        B[k] = int(_eval(e, env))
        anchors[k] = ex.strip()
    return B, anchors


def obj(rel, name, default):
    """a plain `export const NAME(: Type)? = { a: 1, b: [2, 3], c: { d: 4 } };` literal of a location file -> dict
    (falls back to `default`, the value at the time of writing, if the file or the literal is not found)"""
    try:
        src = _strip_comments(open(os.path.join(LOC, rel), encoding="utf-8").read())
        m = re.search(r"export const " + name + r"(?:\s*:\s*\w+)?\s*=\s*(\{[^;]*?\})\s*;", src, re.S)
        if not m:
            return dict(default)
        lit = re.sub(r"([{,]\s*)(\w+)\s*:", r'\1"\2":', m.group(1))
        if re.search(r"[^\w\s\{\}\[\]\",:\.\-]", lit):
            return dict(default)
        v = eval(lit, {"__builtins__": {}}, {})  # noqa: S307  (own repo file, numbers only)
        return {**default, **v}
    except (OSError, SyntaxError, ValueError):
        return dict(default)


def count_pages(rel="millennial/DayCalendar.tsx", default=5):
    try:
        src = open(os.path.join(LOC, rel), encoding="utf-8").read()
        m = re.search(r"export const WEEK[^=]*=\s*\[(.*?)\];", src, re.S)
        return len(re.findall(r"\bday:", m.group(1))) if m else default
    except OSError:
        return default


class Beats:
    """B[name] -> frame; EV[name] -> frame (derived edit events); s(frame) -> seconds; DUR = video length (s)"""

    def __init__(self, words_path=WORDS):
        self.tl = Timeline(words_path)
        self.B, self.anchors = parse_beats(self.tl)
        self.TOTAL = self.B["end"]
        self.DUR = self.TOTAL / FPS
        self.EV, self.shots = derive(self.B, self.tl)

    def w(self, anchor):
        return self.tl.at(anchor)

    def speech(self):
        return [(float(w["start"]), float(w["end"])) for w in self.tl.words]


def _js_hash(i, s=0):
    """locations/wh/kit.ts hash"""
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


def _jsround(x):
    return int(math.floor(x + 0.5))


def title_words(B, rel=os.path.join("acts", "hookTitle.tsx")):
    """acts/hookTitle.tsx HOOK_PHRASES -> [[(text, a, b), ...] per phrase] (falls back to the table at the time of writing)"""
    default = [[("EVERY", "every", "everyEnd"), ("GENERATION", "generation", "generationEnd")],
               [("RUNS", "hTo", "runEnd + 1"), ("AMERICA", "america", "americaEnd")],
               [("FOR", "hFor", "one - 2"), ("ONE", "one", "oneEnd"), ("DAY!", "day", "dayEnd")],
               [("ONE", "hAnd", "one2End"), ("OF", "of", "ofEnd"), ("THEM...", "them", "themEnd")],
               [("DESTROYS", "destroys", "destroysEnd"), ("IT", "it", "itEnd")],
               [("BEFORE", "before", "beforeEnd"), ("MIDNIGHT!", "midnight", "midnightEnd")]]
    ev = lambda ex: int(eval(re.sub(r"\bB\.(\w+)", r'B["\1"]', ex) if "B." in ex else re.sub(r"^(\w+)", r'B["\1"]', ex.strip()),
                             {"__builtins__": {}}, {"B": B}))  # noqa: S307  (own repo file, frame maths only)
    try:
        src = _strip_comments(open(os.path.join(GEN02, rel), encoding="utf-8").read())
        m = re.search(r"export const HOOK_PHRASES[^=]*=\s*\[(.*?)\n\];", src, re.S)
        out = []
        for line in m.group(1).splitlines():
            ws = re.findall(r'text:\s*"([^"]+)",\s*a:\s*([^,]+),\s*b:\s*([^,}]+)', line)
            if ws:
                out.append([(t, ev(a), ev(b)) for t, a, b in ws])
        if out:
            return out
    except (OSError, AttributeError, KeyError, SyntaxError, NameError):
        pass
    return [[(t, ev(a), ev(b)) for t, a, b in ph] for ph in default]


def hook_events(B, MP):
    """the new hook (acts/hook.tsx HK / RUNNERS / OVAL_IN / SWAPS, acts/hookSets.tsx blowoutSchedule + WH_WINDOWS,
    acts/hookTitle.tsx phrases + midnight clock); constants mirror those files (comments name the source)"""
    E = {}
    HK = {"oval": B["hTo"], "chair": B["hFor"], "lineup": B["hAnd"], "night": B["destroys"], "map": B["before"], "black": B["boomer"] - 10}
    E["hk"] = HK
    # h-lawn: camera LAWN_CAM p0 -> p1 on lawnU (already flying at frame 0); the five run on their own cycles, a dust puff
    # on every landing ((f + ph) % period == 0); fountain at (0, 0, 80) (wh/layout)
    L = HK["oval"]
    seg = lambda f, a, b: min(1.0, max(0.0, (f - a) / max(1, b - a)))
    lawnU = lambda f: 1 - (1 - seg(f, 0, L)) ** 1.2
    p0, p1 = (-3.4, 2.8, 96.0), (-0.8, 1.55, 52.0)
    cam = lambda f: tuple(a + (b - a) * lawnU(f) for a, b in zip(p0, p1))
    runners = [("alpha", (-5.6, 70), (-0.5, 39.4), 5, 1), ("z", (-3.0, 71.5), (1.4, 40.9), 6, 3), ("millennial", (-7.8, 73), (-2.4, 42.4), 6, 0),
               ("x", (-4.2, 74.5), (0.55, 43.9), 6, 4), ("boomer", (-6.4, 76), (-1.45, 45.4), 8, 2)]
    steps = []
    for gen, s, e, per, ph in runners:
        for f in range(0, L):
            if (f + ph) % per:
                continue
            u = seg(f, 0, L)
            x, z = s[0] + (e[0] - s[0]) * u, s[1] + (e[1] - s[1]) * u
            cx, cy, cz = cam(f)
            dz = max(cz - z, 1.0)
            d = math.sqrt((x - cx) ** 2 + dz ** 2 + cy ** 2)
            steps.append((f, gen, round(max(-0.8, min(0.8, (x - cx) / dz / 0.227 * 0.55)), 2), round(-20 * math.log10(d / 8.0), 1)))
    E["hk_steps"] = sorted(steps)
    fz = [f / 10 for f in range(0, L * 10)]
    fp = min(fz, key=lambda f: abs(cam(f)[2] - 80.0))
    E["hk_fountain"] = (round(fp, 1), round(0.0 - cam(fp)[0], 2), round((cam(fp - 0.5)[2] - cam(fp + 0.5)[2]) * FPS, 1))   # frame it passes, side (m, + = right), m/s
    # h-oval: OVAL_IN x keys (enter, stop) + runCycle(period 5, phase 2 i) landings while moving; the president is knocked
    # on "America" (SHOVE) and slides out of frame by SHOVE + 7 (presX); kicks run + 1, SHOVE + 1, SHOVE + 3
    S_ = B["america"]
    oin = [("boomer", HK["oval"] + 1, S_ + 3, -3.4, 0.0), ("x", HK["oval"] + 3, S_ - 1, -3.6, -1.42), ("z", S_ - 1, S_ + 6, -3.7, -0.84),
           ("millennial", S_ + 6, S_ + 11, 3.6, 0.84), ("alpha", S_ + 7, S_ + 12, 3.8, 1.38)]
    E["hk_oval_steps"] = sorted((f, g, round(max(-0.8, min(0.8, (x0 + (x1 - x0) * seg(f, a, b)) / 3.0)), 2))
                                for i, (g, a, b, x0, x1) in enumerate(oin) for f in range(a, b) if (f + 2 * i) % 5 == 0)
    E["hk_oval_stop"] = [(b if g != "boomer" else S_ - 2, g, round(x1 / 3.0 if g != "boomer" else -0.26, 2)) for g, a, b, x0, x1 in oin]
    E["hk_burst"], E["hk_shove"], E["hk_pres_out"] = B["run"] + 1, S_, (S_, S_ + 7)
    # h-chair: SWAPS (pop + world flash each), the wall clock spins a whole day DAY0 -> DAY1 (ease in-out), kick on "ONE" + 1
    E["hk_swaps"] = [HK["chair"], HK["chair"] + 6, B["one"], B["day"] - 1, B["day"] + 6]
    E["hk_day"] = (HK["chair"], B["dayEnd"] + 4)
    # h-night: blowoutSchedule(2, it - night - 1): 21 windows (WH_WINDOWS: 11 bays, upper + state floor, no lower window in
    # bay 5) pop in a shuffled cascade, then the fanlight (t1 + 1) and the porch lantern (t1 + 2); kicks night + 1, it + 1
    wins = []
    for i in range(11):
        wins.append((i - 5) * 3.6)
        if i != 5:
            wins.append((i - 5) * 3.6)
    t0, t1 = 2, B["it"] - HK["night"] - 1
    idx = sorted(range(len(wins)), key=lambda a: _js_hash(a, 3))
    pops = [0] * len(wins)
    for k, w in enumerate(idx):
        pops[w] = _jsround(t0 + (t1 - t0) * k / (len(wins) - 1))
    E["hk_blow"] = sorted((HK["night"] + p, round(wins[w], 1)) for w, p in enumerate(pops))
    E["hk_blow_fan"], E["hk_blow_lantern"] = HK["night"] + t1 + 1, HK["night"] + t1 + 2
    E["hk_night_kicks"] = [HK["night"] + 1, B["it"] + 1]
    # hookTitle ClockTag: pops at destroys + 8, hands spin (midnight - at - 3) frames from 9 PM, land on "midnight"
    c_at = B["destroys"] + 8
    E["hk_clock"] = (c_at, B["midnight"] - c_at - 3, c_at + 3 + (B["midnight"] - c_at - 3))
    # h-map: alpha's USMapBlackout squeezed into [map, black): local t = out0 - 3 + (f - map) * speed
    spd = (MP["black1"] - (MP["out0"] - 3)) / (HK["black"] - HK["map"])
    at_t = lambda tl_: HK["map"] + (tl_ - (MP["out0"] - 3)) / spd
    E["hk_map_out"] = (round(at_t(MP["out0"]), 1), round(at_t(MP["out0"] + MP["outDur"]), 1))
    E["hk_map_fade"], E["hk_map_black"] = round(at_t(MP["fade0"]), 1), round(at_t(MP["black0"]), 1)
    # the typed title: a word's letters spread over its own voice span (glyph at = a + floor(i * span / n))
    E["hk_title"] = [(" ".join(t for t, a, b in ph), sorted(a + (i * max(1, b - a)) // len(t) for t, a, b in ph for i in range(len(t))))
                     for ph in title_words(B)]
    return E


def derive(B, tl):
    """every frame of the edit the sound follows (mirrors acts/*.tsx + locations/*; comments name the source)"""
    E = {}
    GB = obj("boomer/generals.tsx", "GENERALS_BEATS", {"boomer": 40, "back": 66, "raise": 72, "lower": 99, "end": 126})
    HW = obj("genx/shots.tsx", "HIGHWAY_BEATS", {"doors": 27, "doorDur": 14, "len": 66})
    SB = obj("genx/shots.tsx", "STADIUM_BEATS", {"stand": 140, "stagger": 8, "rise": 4, "heart": 5, "board": 106, "presHeart": 138, "calm": 45, "len": 160})
    MW = obj("genx/shots.tsx", "MOONWALK_BEATS", {"zoom": 8, "glide": 0.02, "hold": 4, "len": 64})
    FL = obj("millennial/DayCalendar.tsx", "FLIP_BEATS", {"flip0": 2, "every": 3, "dur": 6})
    CB = obj("millennial/shots.tsx", "CALM_BEATS", {"push": 6, "close": 70, "twitch": 87, "end": 113})
    PB = obj("genz/party/shots.tsx", "PARTY_BEATS", {"beat": 14, "stage": 56, "reveal": 94, "rise": 103, "riseDur": 26, "end": 132,
                                                     "flashes": [37, 46, 60, 74, 88, 109]})
    BILL = obj("alpha/BillToCoin.tsx", "BILL", {"spin0": 18, "pop": 30, "settle": 52, "done": 80})
    BS = obj("alpha/BookShred.tsx", "BOOK_SHRED", {"arrive": [17, 24, 31, 38, 45], "fly": 12, "sink": 7, "done": 95})
    try:
        src = _strip_comments(open(os.path.join(ROOT, "app", "src", "videos", "gen01", "props", "Shredder.tsx"), encoding="utf-8").read())
        SH = {k: int(v) for k, v in re.findall(r"(\w+)\s*:\s*(\d+)", re.search(r"export const SHRED\s*=\s*\{(.*?)\};", src, re.S).group(1))}
    except (OSError, AttributeError):
        SH = {"pop": 0, "popDur": 9, "docIn": 7, "docDur": 9, "feed0": 18, "feed1": 50, "strips0": 19, "strips1": 52, "burp": 50, "done": 86}
    PH = obj("alpha/PhoneDump.tsx", "PHONE", {"pour0": -26, "pour1": 66, "give0": 80, "gap": 6, "line": 8, "done": 150})
    POD = obj("alpha/Podium67.tsx", "PODIUM", {"sixAt": 10, "six": 12, "seven": 20, "done": 90})
    ST = obj("alpha/StockCrash.tsx", "STOCK", {"plunge0": 12, "plunge1": 22, "flip0": 13, "flipStep": 1.1, "panic": 16, "done": 80})
    MP = obj("alpha/USMapBlackout.tsx", "MAP", {"out0": 12, "outDur": 42, "fade0": 50, "black0": 60, "black1": 70, "done": 80})
    lw = lambda a: tl.at(a)

    # ---- hook (acts/hook.tsx, acts/hookSets.tsx, acts/hookTitle.tsx)
    E.update(hook_events(B, MP))
    # ---- world switches / titles / clocks (acts/overlays.tsx OPEN, engine/overlays WorldTitle, Clock: hands land at +3+spin)
    worlds = [("boomer", B["boomer"], B["declare"] - 6), ("x", B["genx"], B["law"] - 4), ("millennial", B["mill"], B["yoga"] - 4),
              ("z", B["genz"], B["vlog"] - 4), ("alpha", B["alpha"], B["robux"] - 4)]
    E["worlds"] = [(w, a, u) for w, a, u in worlds]
    E["title_in"] = {w: a + 2 for w, a, u in worlds}
    E["title_out"] = {w: u for w, a, u in worlds}
    E["clock_in"] = {w: a + 4 for w, a, u in worlds}
    E["clock_land"] = {w: a + 4 + 3 + 18 for w, a, u in worlds}
    E["clock9_in"] = B["nine"] - 2
    E["clock9_land"] = B["nine"] - 2 + 3 + 12
    # ---- boomers (acts/boomer.tsx)
    E["fist_up"] = B["declare"]
    E["fist_slam"] = B["war"] + 1                       # kick x3.4
    E["sign0"], E["sign1"] = B["germany"] + 2, B["germanyEnd"] - 3
    E["approved"] = B["germanyEnd"] - 1 + 1             # Document stamp tween STAMP..+5, kick at STAMP+1
    E["doc_end"] = B["immediately"] + 5
    E["arrow0"], E["arrow_land"] = E["doc_end"] + 2, B["immediatelyEnd"]
    E["gen_boomer"], E["gen_back"] = B["germanys"], B["ally"]
    E["gen_raise"], E["gen_lower"] = B["ally"] + 8, B["ally"] + 38
    # ---- gen x (acts/genx.tsx, locations/genx/shots.tsx)
    E["x_sign"] = B["law"] + 2
    E["x_cal"] = B["its"] - 2
    E["spin0"], E["spin1"] = B["its"], B["again"] + 6
    E["x_stamp"] = E["spin1"] + 2 + 2                   # LawStamp at X_STAMP, impact 2 f later (stampKick)
    E["doors0"] = B["now"] - 2
    E["doors1"] = E["doors0"] + HW["doorDur"]
    E["stand"] = B["stands"]
    E["stand_kick"] = B["stands"] + SB["stagger"]
    E["anthem_stamp"] = B["anthem"] + 2 + 2
    E["moon_zoom"] = B["moonwalk"] + MW["zoom"]
    # ---- millennials (acts/millennial.tsx, locations/millennial)
    E["yoga_stamp"] = B["yogaLaw"] + 2
    E["yoga_swaps"] = [B["yogaLaw"], B["yogaLaw"] + 13]
    pages = count_pages()
    E["flips"] = [B["friday"] + FL["flip0"] + k * FL["every"] for k in range(pages - 1)]
    E["friday_land"] = B["friday"] + FL["flip0"] + (pages - 2) * FL["every"] + FL["dur"]
    E["mental_stamp"] = E["friday_land"] + 1 + 2
    E["office"], E["street"] = B["friday"] + 34, B["friday"] + 44
    E["twitch"] = B["caffeinated"]
    # ---- gen z (acts/genz.tsx, locations/genz)
    E["ring_on"] = B["vlog"] + 2
    E["vlog_cuts"] = [B["vlog"] + 2, B["vlog"] + 20, B["vlog"] + 39]
    E["budget_count"] = (B["bills"] + 4, B["bills"] + 4 + 30)
    E["rejected"] = B["only"] + 2 + 2
    E["concert_count"] = (B["bills"] + 52, B["million"] + 6)
    E["passed"] = B["likes"] + 2
    E["bills_pan"] = B["bills"] + 42
    lf = lambda a: lw(a) - B["party"]
    E["party_beat"] = PB["beat"]
    E["flashes"] = [B["party"] + x for x in [lf("biggest") + 1, lf("party"), PB["flashes"][2], PB["flashes"][3], PB["flashes"][4], lf("filming")]]
    E["party_stage"], E["party_reveal"] = B["party"] + lf("history") - 12, B["party"] + lf("everyones")
    E["party_rise"] = B["party"] + lf("filming") - 6
    # ---- gen alpha (acts/alpha.tsx, locations/alpha)
    E["bill_spin"], E["coin_pop"], E["coin_settle"] = B["robux"] + BILL["spin0"], B["robux"] + BILL["pop"], B["robux"] + BILL["settle"]
    bt0 = B["homework"] - 4
    E["shred_pop"], E["shred_feed0"], E["shred_feed1"] = bt0 + SH["pop"], bt0 + SH["feed0"], bt0 + SH["feed1"]
    E["books"] = [bt0 + a for a in BS["arrive"]]
    E["phones_pour"] = (B["phones"] + PH["pour0"], B["phones"] + PH["pour1"])
    E["phone_kicks"] = [B["phones"] + 6, B["phones"] + 30]
    E["tablets0"] = B["ipad"] - 10
    E["tablets"] = [E["tablets0"] + 6 + k * PH["gap"] for k in range(PH["line"])]
    addr_len = round((B["podium"] - B["address"]) / 4)
    E["addr"] = [B["address"] + i * addr_len for i in range(4)]
    E["a67"] = B["six"] - 2
    E["six_hit"], E["seven_hit"] = B["six"], B["seven"]          # podiumKicks(B.podium, SIX_AT, SEVEN_AT)
    E["sixseven_off"] = B["seven"] + 26
    E["stock0"] = B["wall"]
    E["plunge0"], E["plunge1"] = B["wall"] + ST["plunge0"], B["wall"] + ST["plunge1"]
    E["panic"] = B["wall"] + ST["panic"]
    E["map0"] = B["wall"] + 40
    sp = 1.5                                            # MAP_SPEED: local map t = 1.5 * (f - A_MAP)
    E["map_out0"] = E["map0"] + round(MP["out0"] / sp)
    E["map_out1"] = E["map0"] + round((MP["out0"] + MP["outDur"]) / sp)
    E["map_fade0"] = E["map0"] + round(MP["fade0"] / sp)
    E["map_black"] = E["map0"] + round(MP["black0"] / sp)
    E["end"] = B["end"]

    H = E["hk"]
    shots = [("h-lawn", 0, H["oval"]), ("h-oval", H["oval"], H["chair"]), ("h-chair", H["chair"], H["lineup"]), ("h-lineup", H["lineup"], H["night"]),
             ("h-night", H["night"], H["map"]), ("h-map", H["map"], H["black"]), ("h-black", H["black"], B["boomer"]), ("b-desk", B["boomer"], B["germany"]), ("b-doc", B["germany"], E["doc_end"]), ("b-map", E["doc_end"], B["nobody"]),
             ("pg-gen", B["nobody"], B["genx"]), ("x-desk", B["genx"], E["x_cal"]), ("x-cal", E["x_cal"], B["highway"]),
             ("gx-highway", B["highway"], B["stadium"]), ("gx-stadium", B["stadium"], B["moonwalk"]), ("gx-moonwalk", B["moonwalk"], B["mill"]),
             ("m-wh", B["mill"], B["yoga"]), ("ml-yoga", B["yoga"], B["friday"]), ("ml-friday-cal", B["friday"], E["office"]),
             ("ml-friday-office", E["office"], E["street"]), ("ml-friday-street", E["street"], B["january"]), ("ml-january", B["january"], B["calm"]),
             ("ml-calm", B["calm"], B["genz"]), ("z-wh", B["genz"], B["vlog"]), ("gz-vlog", B["vlog"], B["bills"]), ("gz-bills", B["bills"], B["party"]),
             ("pg-party", B["party"], B["alpha"]), ("a-wh", B["alpha"], B["robux"]), ("a-bill", B["robux"], B["homework"]),
             ("a-books", B["homework"], B["phones"]), ("a-phones", B["phones"], E["tablets0"]), ("a-tablets", E["tablets0"], B["address"]),
             ("a-addr", B["address"], B["podium"]), ("a-podium", B["podium"], E["a67"]), ("a-67", E["a67"], B["wall"]),
             ("a-stock", B["wall"], E["map0"]), ("a-map", E["map0"], B["end"])]
    return E, shots


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    bt = Beats()
    print(f"words: {len(bt.tl.words)} (last word ends {bt.tl.words[-1]['end']:.3f} s), video {bt.TOTAL} frames = {bt.DUR:.3f} s @ {FPS} fps")
    print(f"{'beat':<15}{'frame':>6}{'sec':>9}   anchor")
    for k, v in bt.B.items():
        print(f"{k:<15}{v:>6}{v / FPS:9.3f}   {bt.anchors[k]}")
    if "--shots" in sys.argv:
        print("\nshots:")
        for sid, a, b in bt.shots:
            print(f"  {sid:<17}{a:>5}-{b:<5} {a / FPS:7.2f}-{b / FPS:<7.2f}")
        print("\nevents:")
        for k, v in bt.EV.items():
            print(f"  {k:<15} {v}")


if __name__ == "__main__":
    main()
