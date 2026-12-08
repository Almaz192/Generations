"""Captions for a Generations video, from the voice's word timings.

Usage:
  python tools/captions/make_captions.py videos/<slug>/voice/words.json videos/<slug>/captions [--fps 30]

Owner's rules (2026-11-29):
  - 2-3 words per caption, always ONE line (width measured with the real caption font, Montserrat Black 72 px,
    max 900 px of the 1080 px frame);
  - no periods (also no "..." and no double quotes); commas, "!" and "?" stay; capital letters stay as spoken;
  - no overlap and no flicker: the next caption starts on the very next frame after the previous one ends; short gaps
    between words/sentences (< --hide seconds) are bridged, so there is never an empty frame mid-speech;
  - when the narrator is silent (gap >= --hide), the caption goes away;
  - appears on the frame the first word starts (1 frame early, never late).
Writes captions.json ({fps, groups:[{text, f0, f1}]}, f1 exclusive) for the renderer, and captions.srt for editors.
"""
import argparse, json, os, re
from PIL import ImageFont

FONT = os.path.join(os.path.dirname(__file__), "..", "..", "app", "public", "fonts", "Montserrat-Variable.ttf")

def clean(w):
    w = w.replace("…", "").replace('"', "").replace("“", "").replace("”", "")
    w = re.sub(r"\.+", "", w)
    return w.strip()

def ends_phrase(raw):
    r = raw.rstrip('"”')
    return r.endswith((".", "!", "?", ",", ":", "…"))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("words"); ap.add_argument("outdir")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--max-words", type=int, default=3)
    ap.add_argument("--max-px", type=int, default=900)
    ap.add_argument("--size", type=int, default=72)
    ap.add_argument("--hide", type=float, default=0.4, help="a silence this long hides the caption")
    ap.add_argument("--min-frames", type=int, default=6)
    ap.add_argument("--drop", action="append", default=[], help="caption text to leave out (e.g. when a title card already shows it)")
    ap.add_argument("--manual", help="text file, one caption group per line (words as spoken); overrides the automatic grouping where the DP reads badly")
    a = ap.parse_args()
    font = ImageFont.truetype(FONT, a.size)
    try: font.set_variation_by_name("Black")
    except Exception: font.set_variation_by_axes([900])
    width = lambda s: font.getlength(s) + 8          # + the 4 px outer stroke on both sides

    words = [w for w in json.load(open(a.words, encoding="utf-8"))["words"] if clean(w["w"])]
    # 1) phrases: break on a sentence end (. ! ?), a comma or colon, or a real silence; "..." inside a line is no break
    phrases, cur = [], []
    for w in words:
        if cur:
            prev = cur[-1]["w"].rstrip('"”')
            hard = (prev.endswith((".", "!", "?")) and not prev.endswith("...")) or prev.endswith((",", ":"))
            if hard or w["start"] - cur[-1]["end"] >= a.hide:
                phrases.append(cur); cur = []
        cur.append(w)
    if cur: phrases.append(cur)
    # 2) each phrase -> chunks of 2-3 words on one line (DP): avoid 1-word chunks and chunks ending on a little word
    # a chunk should not end on a word that leans on the next one ("Gen | Z", "meme | coins", "the | server")
    LEAN = {"gen": 6.0, "a": 4.0, "an": 4.0, "the": 4.0, "our": 2.0, "their": 2.0, "meme": 2.0,
            "to": 2.0, "of": 1.0, "in": 1.0, "on": 1.0, "and": 1.0, "for": 1.0, "with": 1.0, "into": 1.0,
            "from": 1.0, "is": 1.0, "what": 1.0, "they're": 1.0, "if": 1.0,
            "his": 2.0, "her": 2.0, "my": 2.0, "your": 2.0, "had": 1.5, "could": 1.5, "would": 1.5, "who": 1.5, "that": 1.0,
            "simply": 1.5, "one": 1.0}
    # word pairs that read as one name/term: never split between them ("White | House", "mental | health")
    GLUE = {("white", "house"), ("mental", "health"), ("wall", "street"), ("billie", "jean"), ("iced", "coffee"),
            ("national", "anthem"), ("national", "yoga"), ("national", "currency"), ("meme", "coin"), ("meme", "coins")}
    key = lambda w: clean(w["w"]).lower().strip(",:!?'")
    def cost(ch):
        t = " ".join(clean(x["w"]) for x in ch)
        if width(t) > a.max_px: return 1e9
        c = {1: 3.0, 2: 0.5, 3: 0.0}.get(len(ch), 1e9) + 0.2
        c += LEAN.get(clean(ch[-1]["w"]).lower().strip(",:!?"), 0.0)
        c += 2.0 * sum(1 for x in ch[:-1] if x["w"].rstrip('"”').endswith(("...", "…")))   # "..." is a soft break
        return c
    groups = []
    if a.manual:
        lines = [l.split() for l in open(a.manual, encoding="utf-8").read().splitlines() if l.strip()]
        i = 0
        for ln in lines:
            g = words[i:i + len(ln)]
            got = [re.sub(r"[^a-z0-9]", "", clean(x["w"]).lower()) for x in g]
            want = [re.sub(r"[^a-z0-9]", "", w.lower()) for w in ln]
            if got != want: raise SystemExit(f"--manual mismatch at word {i}: file {ln} vs voice {[x['w'] for x in g]}")
            groups.append(g); i += len(ln)
        if i != len(words): raise SystemExit(f"--manual covers {i} of {len(words)} words")
        phrases = []
    for ph in phrases:
        n = len(ph); best = [0.0] + [1e18] * n; cut = [0] * (n + 1)
        for j in range(1, n + 1):
            for k in range(1, min(a.max_words, j) + 1):
                c = best[j - k] + cost(ph[j - k:j]) + (6.0 if j < n and (key(ph[j - 1]), key(ph[j])) in GLUE else 0.0)
                if c < best[j]: best[j], cut[j] = c, j - k
        parts, j = [], n
        while j > 0: parts.append(ph[cut[j]:j]); j = cut[j]
        groups.extend(reversed(parts))

    fps = a.fps
    out = []
    for g in groups:
        f0 = max(0, round(g[0]["start"] * fps) - 1)
        f1 = round(g[-1]["end"] * fps) + 1
        out.append({"text": " ".join(clean(x["w"]) for x in g), "f0": f0, "f1": f1, "s0": g[0]["start"], "s1": g[-1]["end"]})
    # no overlap, no flicker: bridge short gaps, keep silences empty
    hide = round(a.hide * fps)
    for i in range(len(out) - 1):
        g, h = out[i], out[i + 1]
        if h["f0"] - g["f1"] < hide: g["f1"] = h["f0"]          # contiguous: next caption on the very next frame
        g["f1"] = min(g["f1"], h["f0"])                           # never overlap
    for i, g in enumerate(out):                                   # readable minimum where there is room
        if g["f1"] - g["f0"] < a.min_frames:
            nxt = out[i + 1]["f0"] if i + 1 < len(out) else g["f0"] + a.min_frames
            g["f1"] = min(g["f0"] + a.min_frames, nxt)

    drops = {d.lower() for d in a.drop}
    out = [g for g in out if g["text"].lower() not in drops]
    os.makedirs(a.outdir, exist_ok=True)
    json.dump({"fps": fps, "font": "Montserrat Black", "size": a.size, "groups": [{"text": g["text"], "f0": g["f0"], "f1": g["f1"]} for g in out]},
              open(os.path.join(a.outdir, "captions.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    def ts(f):
        ms = round(f / fps * 1000); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return f"{h:02}:{m:02}:{s:02},{ms:03}"
    with open(os.path.join(a.outdir, "captions.srt"), "w", encoding="utf-8") as f:
        for i, g in enumerate(out, 1):
            f.write(f"{i}\n{ts(g['f0'])} --> {ts(g['f1'])}\n{g['text']}\n\n")
    widest = max(out, key=lambda g: width(g["text"]))
    print(f"{len(out)} captions; widest '{widest['text']}' {width(widest['text']):.0f}px; "
          f"hidden gaps: {sum(1 for i in range(len(out)-1) if out[i+1]['f0'] > out[i]['f1'])}")

if __name__ == "__main__":
    main()
