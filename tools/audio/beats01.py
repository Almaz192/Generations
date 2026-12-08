# Video 01 beats for the sound: the SAME word anchors as app/src/videos/gen01/timeline.ts, recomputed from
# videos/01-million/voice/words.json. The B object is parsed straight out of timeline.ts (so an edited anchor or a new
# voice take re-times the sound too); shots and camera kicks are parsed out of Gen01.tsx.
#   python tools/audio/beats01.py            -> prints the beat table (frame, seconds, anchor)
#   python tools/audio/beats01.py --shots    -> also the shot list and camera kicks
# Anchor grammar = engine/words.ts: lower case, letters+digits only ("We're" -> "were"), "#n" = n-th occurrence,
# ">" = end of the word, "+6"/"-4" = frame offset, "@12.5" = seconds. Frames = JS Math.round(seconds * 30).
import json
import math
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WORDS = os.path.join(ROOT, "videos", "01-million", "voice", "words.json")
TIMELINE_TS = os.path.join(ROOT, "app", "src", "videos", "gen01", "timeline.ts")
GEN01_TSX = os.path.join(ROOT, "app", "src", "videos", "gen01", "Gen01.tsx")
FPS = 30


def jsround(x):
    return int(math.floor(x + 0.5))


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    return "".join(c for c in s if unicodedata.category(c)[0] in "LN")


ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")


class Timeline:
    def __init__(self, words_path=WORDS, fps=FPS):
        d = json.load(open(words_path, encoding="utf-8"))
        self.words = d["words"] if isinstance(d, dict) else d
        self.fps = fps
        self.index = {}
        for i, w in enumerate(self.words):
            w["i"], w["key"] = i, norm(w["w"])
            w["f0"], w["f1"] = jsround(w["start"] * fps), jsround(w["end"] * fps)
            self.index.setdefault(w["key"], []).append(w)
        self.end = self.words[-1]["f1"] if self.words else 0

    def at(self, a):
        if isinstance(a, (int, float)):
            return a
        m = ANCHOR.match(a.strip())
        if not m:
            raise ValueError(f'words: bad anchor "{a}"')
        off = int(m.group(5).replace(" ", "")) if m.group(5) else 0
        if m.group(1) is not None:
            return jsround(float(m.group(1)) * self.fps) + off
        key, n = norm(m.group(2)), int(m.group(3) or 1)
        lst = self.index.get(key)
        if not lst or n < 1 or n > len(lst):
            raise KeyError(f'words: "{a}" not found ({len(lst) if lst else 0} occurrence(s) of "{key}")')
        w = lst[n - 1]
        return (w["f1"] if m.group(4) else w["f0"]) + off


def _strip_comments(src):
    return re.sub(r"//[^\n]*", "", src)


def _eval(expr, env):
    """evaluate a tiny TS expression: at("x"), B.name, TOTAL, numbers, + - * / and parentheses"""
    e = expr.strip().rstrip(",")
    e = re.sub(r'\bat\(\s*"([^"]*)"\s*\)', lambda m: f"__at({m.group(1)!r})", e)
    e = re.sub(r"\bB\.(\w+)", lambda m: f"__B[{m.group(1)!r}]", e)
    if re.search(r"[^\w\s\.\+\-\*/\(\)\[\]'\"#>@]", e):
        raise ValueError(f"unsupported expression: {expr}")
    return eval(e, {"__builtins__": {}}, env)  # noqa: S307  (own repo file, restricted namespace)


def parse_beats(tl, path=TIMELINE_TS):
    src = _strip_comments(open(path, encoding="utf-8").read())
    m = re.search(r"export const B\s*=\s*\{(.*?)\n\};", src, re.S)
    if not m:
        raise ValueError("timeline.ts: B object not found")
    B, anchors = {}, {}
    env = {"__at": tl.at, "__B": B}
    # split "name: expr," pairs (several may share a line, e.g. "spin0: at(..), spinDur: at(..) - at(..),")
    body = m.group(1)
    for k, ex in re.findall(r"(\w+)\s*:\s*((?:[^,\"]|\"[^\"]*\")+)", body):
        B[k] = int(_eval(ex, env))
        anchors[k] = ex.strip()
    return B, anchors


GEN01_DIR = os.path.dirname(GEN01_TSX)


def _consts(B, srcs):
    """simple numeric consts of the gen01 files (e.g. `const mid = B.bow + 14;`, `rvIn = B.rv - 6, rvStop = ...`)"""
    env = {"__at": None, "__B": B, "TOTAL": B["end"]}
    found = []
    for src in srcs:
        for m in re.finditer(r"(?:\bconst|,)\s*(\w+)\s*=\s*([^;,\n{}]+?)\s*(?=[;,\n])", src):
            found.append((m.group(1), m.group(2)))
    for _ in range(3):                                   # a few passes for consts that use other consts
        for k, ex in found:
            if k in env:
                continue
            try:
                v = _eval(ex, env)
                if isinstance(v, (int, float)) and not isinstance(v, bool):
                    env[k] = v
            except Exception:  # noqa
                pass
    return env


def parse_shots(B, folder=None):
    """every shot of the edit: Gen01.tsx + the *Shots.tsx files next to it -> [(id, from, to, kind)], kicks, xfades"""
    folder = folder or GEN01_DIR
    files = [os.path.join(folder, f) for f in sorted(os.listdir(folder)) if f.endswith(".tsx") and (f == "Gen01.tsx" or f.endswith("Shots.tsx"))]
    srcs = [_strip_comments(open(f, encoding="utf-8").read()) for f in files]
    srcs += [_strip_comments(open(os.path.join(folder, f), encoding="utf-8").read()) for f in ("PlazaCast.tsx",) if os.path.exists(os.path.join(folder, f))]
    env = _consts(B, srcs)
    shots, seen, xf = [], set(), {}
    for src in srcs:
        for m in re.finditer(r'id:\s*"([\w-]+)",\s*from:\s*([^,]+),\s*to:\s*([^,]+),([^\n]*)', src):
            try:
                a, b = int(_eval(m.group(2), env)), int(_eval(m.group(3), env))
            except Exception:  # noqa
                continue
            if m.group(1) in seen:
                continue
            seen.add(m.group(1))
            lk = re.search(r'look:\s*"(\w+)"', m.group(4))
            x = re.search(r"xfade:\s*(\d+)", m.group(4))
            if x:
                xf[m.group(1)] = int(x.group(1))
            shots.append((m.group(1), a, b, "look " + (lk.group(1) if lk else "?")))
        for m in re.finditer(r'slate\("([\w-]+)",\s*([^,]+),\s*([^,]+),\s*"([^"]*)"', src):
            if m.group(1) in seen:
                continue
            seen.add(m.group(1))
            shots.append((m.group(1), int(_eval(m.group(2), env)), int(_eval(m.group(3), env)), "slate: " + m.group(4)))
    shots.sort(key=lambda s: (s[1], s[0]))
    kicks = []
    for src in srcs:
        for m in re.finditer(r"kicks:\s*\[(.*?)\]\s*,\s*\n", src, re.S):
            for a, g in re.findall(r"\[\s*([^,\[\]]+?)\s*,\s*([\d.]+)\s*\]", m.group(1)):
                try:
                    kicks.append((int(_eval(a, env)), float(g)))
                except Exception:  # noqa
                    pass
    kicks.sort()
    return shots, kicks, xf, env


class Beats:
    """B[name] -> frame, s(name, off_frames) -> seconds, DUR = video length in seconds"""

    def __init__(self, words_path=WORDS):
        self.tl = Timeline(words_path)
        self.B, self.anchors = parse_beats(self.tl)
        self.TOTAL = self.B["end"]
        self.DUR = self.TOTAL / FPS
        try:
            self.shots, self.kicks, self.xfade, self.consts = parse_shots(self.B)
        except (OSError, ValueError) as e:  # Gen01.tsx is optional for the sound
            print("beats01: shots not parsed:", e, file=sys.stderr)
            self.shots, self.kicks, self.xfade, self.consts = [], [], {}, {}

    def c(self, name, default):
        """a numeric const of the edit (e.g. SHRED_AT, rvIn, rvStop) or the default if it is not found"""
        v = self.consts.get(name)
        return int(v) if isinstance(v, (int, float)) else default

    def f(self, name, off=0):
        return self.B[name] + off

    def s(self, name, off=0):
        return (self.B[name] + off) / FPS

    def w(self, anchor):
        """any word anchor -> seconds (for cues not in B, e.g. "manager>")"""
        return self.tl.at(anchor) / FPS

    def speech(self):
        """[(start_s, end_s)] of every spoken word (for ducking)"""
        return [(float(w["start"]), float(w["end"])) for w in self.tl.words]

    def shot_at(self, frame):
        for sid, a, b, kind in self.shots:
            if a <= frame < b:
                return sid
        return None


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    bt = Beats()
    print(f"words: {len(bt.tl.words)} (last word ends {bt.tl.words[-1]['end']:.3f} s), video {bt.TOTAL} frames = {bt.DUR:.3f} s @ {FPS} fps")
    print(f"{'beat':<11}{'frame':>6}{'sec':>9}   anchor")
    for k, v in bt.B.items():
        sec = "" if k == "spinDur" else f"{v / FPS:9.3f}"
        print(f"{k:<11}{v:>6}{sec:>9}   {bt.anchors[k]}" + ("   (duration, frames)" if k == "spinDur" else ""))
    if "--shots" in sys.argv:
        print("\nshots:")
        for sid, a, b, kind in bt.shots:
            print(f"  {sid:<13}{a:>5}-{b:<5} {a / FPS:7.2f}-{b / FPS:<7.2f} {kind}")
        print("kicks:", ", ".join(f"{f} ({f / FPS:.2f} s) x{g}" for f, g in bt.kicks))
        print("xfades:", bt.xfade)
        print("consts:", {k: v for k, v in bt.consts.items() if k not in ("__at", "__B")})


if __name__ == "__main__":
    main()
