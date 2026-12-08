"""Make videos/<slug>/voice/words.json from ElevenLabs Scribe output, moved onto a tightened voice.

Usage:
  python tools/voice/words.py SCRIBE.json OUT_words.json [--cutmap voice.cutmap.json] [--tempo 1.04]

SCRIBE.json: the transcript's word list as ElevenLabs returns it: a list (or {"words": [...]}) of items with
"text" (or "word"/"w"), "start", "end" and optionally "type" ("word" | "spacing" | "audio_event").
Only real words are kept. With --cutmap, every time is moved from the original audio onto the tightened one.
Output: {"words": [{"w": "Every", "start": 0.05, "end": 0.31}, ...]} in seconds (what app/src/engine/words.ts reads).
"""
import argparse, json

def remap(t, segs):
    for s, e, n in segs:
        if t < s: return n                      # inside a removed pause: snap to the next kept segment
        if t <= e: return n + (t - s)
    s, e, n = segs[-1]
    return n + (e - s)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst"); ap.add_argument("--cutmap")
    ap.add_argument("--tempo", type=float, default=1.0, help="audio was sped up by this factor after tightening")
    a = ap.parse_args()
    data = json.load(open(a.src, encoding="utf-8"))
    items = data.get("words", data) if isinstance(data, dict) else data
    segs = json.load(open(a.cutmap))["segments"] if a.cutmap else None
    out = []
    for it in items:
        if it.get("type", "word") != "word": continue
        w = (it.get("text") or it.get("word") or it.get("w") or "").strip()
        if not w or w.startswith("[") or w.endswith("]"): continue   # v4 audio tags like [warmly], [short pause]
        s, e = float(it["start"]), float(it["end"])
        if segs: s, e = remap(s, segs), remap(e, segs)
        s, e = s / a.tempo, e / a.tempo
        out.append({"w": w, "start": round(s, 3), "end": round(max(e, s + 0.04), 3)})
    json.dump({"words": out}, open(a.dst, "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    print(f"{len(out)} words, last ends at {out[-1]['end']:.2f}s")

if __name__ == "__main__":
    main()
