"""Video 02: replace "Six... sevennnn." in voice_v3B with the owner's "Six seven, whoa!" (Voice Changer -> Dan).

  python splice67.py TAKE.mp3 OUT_PREFIX
Cuts voice_v3B.wav in the silences around the old words (A after "words:", B before "Wall"), puts in the take
(speech trimmed, loudness matched to the body, same atempo as the body), and shifts the following word timings.
Writes OUT_PREFIX.wav (48 kHz mono 24-bit), OUT_PREFIX_words.json, OUT_PREFIX.mp3 and OUT_PREFIX_clip.mp3
(the 'At nine p.m.' ... 'hands down' excerpt for the owner).
"""
import json, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR, HOP = 48000, 480
A, B = 67.14, 69.37           # cut points in voice_v3B time (middle of the silences)
PRE, POST = 0.12, 0.16        # silence added before / after the new words (A..Six was 0.12 s, seven..B adds 0.11 s)
TEMPO, BOOST = 1.05, 1.0      # same speed-up as the body; +1 dB over the body level (it's the punchline)
# word spans inside the take (s, Scribe on the owner's recording through Voice Changer, 2026-11-29); clicks after them are cut
TAKE_WORDS = [("\"Six,", 0.90, 1.10), ("seven!\"", 1.26, 2.16)]
# the owner's own ready file (owner_67.wav, already Dan): word spans from its envelope; inserted as is (no atempo)
OWNER_67 = [("\"Six,", 0.40, 0.73), ("seven!\"", 0.80, 2.22)]

def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()
def frames_db(x):
    n = len(x) // HOP; return 20 * np.log10(np.sqrt((x[: n * HOP].reshape(n, HOP) ** 2).mean(1)) + 1e-12)
def active_rms(x, gate=-40):
    n = len(x) // HOP; m = x[: n * HOP].reshape(n, HOP); act = frames_db(x) > gate
    return 20 * np.log10(np.sqrt((m[act] ** 2).mean()))
def ff(inp, args, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inp, *args, out], check=True)

def main(take, out, tempo=None, words=None):
    global TEMPO, TAKE_WORDS
    if tempo is not None: TEMPO = float(tempo)
    if words == "owner67": TAKE_WORDS = OWNER_67
    v = load(os.path.join(HERE, "voice_v3B.wav"))
    t = load(take)
    db = frames_db(t); lo, hi = int((TAKE_WORDS[0][1] - 0.15) / 0.01), int((TAKE_WORDS[-1][2] + 0.15) / 0.01)
    loud = lo + np.where(db[lo:hi] > -45)[0]          # only around the words: mouth clicks later in the file stay out
    s0, s1 = max(0, loud[0] * HOP - 960), min(len(t), (loud[-1] + 1) * HOP + 960)   # 20 ms margins
    seg = t[s0:s1].copy()
    # speed up like the body (atempo keeps pitch)
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={TEMPO}" if TEMPO != 1.0 else "anull",
                        "-f", "f32le", "-"], input=seg.tobytes(), capture_output=True, check=True)
    seg = np.frombuffer(p.stdout, dtype=np.float32).copy()
    gain = active_rms(v[int(58 * SR): int(67 * SR)]) + BOOST - active_rms(seg)
    seg *= 10 ** (gain / 20)
    f = int(0.008 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    peak = 20 * np.log10(np.abs(seg).max())
    if peak > -1.0: seg *= 10 ** ((-1.0 - peak) / 20)
    ia, ib = int(A * SR), int(B * SR)
    y = np.concatenate([v[:ia], np.zeros(int(PRE * SR), np.float32), seg, np.zeros(int(POST * SR), np.float32), v[ib:]])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s24le", out + ".wav"],
                   input=y.astype(np.float32).tobytes(), check=True)
    ff(["-i", out + ".wav"], ["-c:a", "libmp3lame", "-b:a", "192k"], out + ".mp3")
    ff(["-ss", "62.55", "-t", "12.0", "-i", out + ".wav"], ["-af", "afade=t=in:d=0.05,afade=t=out:st=11.7:d=0.3", "-c:a", "libmp3lame", "-b:a", "192k"], out + "_clip.mp3")

    ins_start = A + PRE                       # where the take's first kept sample lands
    shift = (len(y) - len(v)) / SR            # everything after B moves by this much
    words = json.load(open(os.path.join(HERE, "voice_v3B_words.json"), encoding="utf-8"))["words"]
    before = [dict(w, end=min(w["end"], A)) for w in words if w["start"] < A]
    after = [dict(w, start=round(w["start"] + shift, 3), end=round(w["end"] + shift, 3)) for w in words if w["start"] >= B]
    new = [{"w": w, "start": float(round(ins_start + (s - s0 / SR) / TEMPO, 3)), "end": float(round(ins_start + (e - s0 / SR) / TEMPO, 3))} for w, s, e in TAKE_WORDS]
    W = before + new + after
    json.dump({"words": W}, open(out + "_words.json", "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    print(f"{out}: {len(y)/SR:.2f} s (was {len(v)/SR:.2f}), take {s0/SR:.2f}-{s1/SR:.2f} -> {len(seg)/SR:.2f} s, gain {gain:+.1f} dB, "
          f"peak {20*np.log10(np.abs(seg).max()):.1f} dB, {len(W)} words; new: {new}")

if __name__ == "__main__":
    main(*sys.argv[1:5])   # TAKE OUT [TEMPO] [owner67]
