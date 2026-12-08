"""Video 02: put a new hook take in front of the body of take v2, then the usual processing.

  python splice_hook.py HOOK.mp3 HOOK_SCRIBE.json OUT_PREFIX
Body = raw_dan_v2.mp3 from CUT seconds on (the gap after "midnight"); both parts are tightened by the channel recipe
(tools/voice/tighten.py), joined with GAP s of silence (room for the first world title), sped up by TEMPO.
Writes OUT_PREFIX.wav (48 kHz mono 24-bit), OUT_PREFIX_words.json (engine format) and OUT_PREFIX.mp3 (preview).
"""
import json, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
TIGHTEN = os.path.join(ROOT, "tools", "voice", "tighten.py")
SR, CUT, GAP, TEMPO = 48000, 7.58, 0.45, 1.05
BODY_INSERTS = [16.84, 29.72, 44.44, 57.24]      # world gaps in raw_dan_v2 time (as in voice v2)
RECIPE = ["--db", "-45", "--keep", "0.28", "--long", "0.9:0.6", "--long", "1.5:1.0"]

def run(*a): subprocess.run(a, check=True)
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)
def remap(t, segs):
    for s, e, n in segs:
        if t < s: return n
        if t <= e: return n + (t - s)
    s, e, n = segs[-1]; return n + (e - s)
def words_of(scribe, lo=0.0, hi=1e9, shift=0.0):
    d = json.load(open(scribe, encoding="utf-8")); items = d.get("words", d) if isinstance(d, dict) else d
    out = []
    for it in items:
        w = (it.get("text") or "").strip()
        if it.get("type", "word") != "word" or not w or w.startswith("[") or w.endswith("]"): continue
        if lo <= it["start"] < hi: out.append((w, it["start"] - shift, it["end"] - shift))
    return out

def main(hook_mp3, hook_scribe, out):
    tmp = os.path.join(HERE, "_splice"); os.makedirs(tmp, exist_ok=True)
    body_raw = os.path.join(tmp, "body_raw.wav")
    run("ffmpeg", "-v", "error", "-y", "-ss", str(CUT), "-i", os.path.join(HERE, "raw_dan_v2.mp3"), "-ac", "1", "-ar", str(SR), body_raw)
    run(sys.executable, TIGHTEN, hook_mp3, os.path.join(tmp, "hook_t.wav"), *RECIPE)
    ins = sum([["--insert", f"{t - CUT:.2f}:0.45"] for t in BODY_INSERTS], [])
    run(sys.executable, TIGHTEN, body_raw, os.path.join(tmp, "body_t.wav"), *RECIPE, *ins)
    hook, body = load(os.path.join(tmp, "hook_t.wav")), load(os.path.join(tmp, "body_t.wav"))
    joined = np.concatenate([hook, np.zeros(int(GAP * SR), np.float32), body])
    raw_join = os.path.join(tmp, "joined.f32")
    joined.astype(np.float32).tofile(raw_join)
    run("ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", raw_join, "-af", f"atempo={TEMPO}", "-c:a", "pcm_s24le", out + ".wav")
    run("ffmpeg", "-v", "error", "-y", "-i", out + ".wav", "-c:a", "libmp3lame", "-b:a", "192k", out + ".mp3")
    hseg = json.load(open(os.path.join(tmp, "hook_t.cutmap.json")))["segments"]
    bseg = json.load(open(os.path.join(tmp, "body_t.cutmap.json")))["segments"]
    off = len(hook) / SR + GAP
    W = [(w, remap(s, hseg), remap(e, hseg)) for w, s, e in words_of(hook_scribe)]
    W += [(w, off + remap(s, bseg), off + remap(e, bseg)) for w, s, e in words_of(os.path.join(HERE, "scribe_dan_v2.json"), lo=CUT, shift=CUT)]
    words = [{"w": w, "start": round(s / TEMPO, 3), "end": round(max(e, s + 0.04) / TEMPO, 3)} for w, s, e in W]
    json.dump({"words": words}, open(out + "_words.json", "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    print(f"{out}: {len(joined) / SR / TEMPO:.2f} s, {len(words)} words")

if __name__ == "__main__":
    main(*sys.argv[1:4])
