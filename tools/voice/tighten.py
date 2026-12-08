"""Shorten the pauses in a voiceover so the video keeps its pace.

Usage:
  python tools/voice/tighten.py IN.mp3 OUT.wav [--keep 0.26] [--min 0.30] [--db -35]
         [--hold 63.0:1.0 --hold 25.4:0.45 ...] [--long 0.9:0.6 --long 1.5:1.0]

Every silence longer than --min seconds is cut down to --keep seconds (half of it stays on each side, joined with a
10 ms crossfade). --hold T:K keeps K seconds for the silence that contains original time T (dramatic pauses); if K is longer than
that silence, silence is inserted in its middle.
Writes OUT.wav (48 kHz mono, 24-bit) and OUT.cutmap.json: segments [orig_start, orig_end, new_start] that
tools/voice/words.py uses to move word timings onto the tightened audio.
Needs ffmpeg on PATH (source tools/env.sh) and numpy.
"""
import argparse, json, subprocess, sys
import numpy as np

SR = 48000

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def save(path, x):
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-c:a", "pcm_s24le", path], input=x.astype(np.float32).tobytes())
    if p.returncode: sys.exit("ffmpeg write failed")

def silences(x, db, min_len):
    hop = int(0.01 * SR)
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    quiet = 20 * np.log10(rms) < db
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if (j - i) * hop / SR >= min_len and i > 0 and j < n:  # leading/trailing silence handled separately
                out.append((i * hop / SR, j * hop / SR))
            i = j
        else:
            i += 1
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    ap.add_argument("--keep", type=float, default=0.26)
    ap.add_argument("--min", type=float, default=0.30)
    ap.add_argument("--db", type=float, default=-35)
    ap.add_argument("--lead", type=float, default=0.05, help="silence kept before the first word")
    ap.add_argument("--tail", type=float, default=0.25, help="silence kept after the last word")
    ap.add_argument("--hold", action="append", default=[], help="T:K keep K s for the pause containing time T")
    ap.add_argument("--long", action="append", default=[], help="L:K pauses at least L s long keep K s (dramatic pauses, automatic)")
    ap.add_argument("--insert", action="append", default=[], help="T:K insert K s of silence at time T (a beat where the read had none)")
    a = ap.parse_args()
    holds = [tuple(map(float, h.split(":"))) for h in a.hold]
    longs = sorted(tuple(map(float, h.split(":"))) for h in a.long)

    x = load(a.src)
    sil = silences(x, a.db, a.min)
    for it in a.insert:                       # zero-length "silences" that get a hold: pure insertions
        T, K = map(float, it.split(":")); sil.append((T, T)); holds.append((T, K))
    sil.sort()
    # speech bounds for lead/tail trimming
    env = np.abs(x) > 10 ** (a.db / 20)
    first = max(0, np.argmax(env) / SR - a.lead)
    last = min(len(x) / SR, (len(x) - np.argmax(env[::-1])) / SR + a.tail)

    keep_spans, t = [], first
    for s, e in sil:
        k = a.keep
        for L, K in longs:
            if e - s >= L: k = K
        for T, K in holds:
            if s <= T <= e: k = K
        if e - s < k:                       # a hold longer than the pause: insert silence in its middle
            mid = (s + e) / 2
            keep_spans.append((t, mid, k - (e - s))); t = mid
            continue
        if e - s == k: continue
        mid_cut_a, mid_cut_b = s + k / 2, e - k / 2
        keep_spans.append((t, mid_cut_a, 0.0)); t = mid_cut_b
    keep_spans.append((t, last, 0.0))

    fade = int(0.01 * SR)
    parts, cutmap, new_t = [], [], 0.0
    for s, e, pad in keep_spans:
        seg = x[int(s * SR): int(e * SR)].copy()
        if len(seg) > 2 * fade:
            seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        parts.append(seg)
        cutmap.append([round(s, 4), round(e, 4), round(new_t, 4)])
        new_t += len(seg) / SR
        if pad > 0:
            parts.append(np.zeros(int(pad * SR), dtype=np.float32)); new_t += int(pad * SR) / SR
    y = np.concatenate(parts)
    save(a.dst, y)
    with open(a.dst.rsplit(".", 1)[0] + ".cutmap.json", "w") as f:
        json.dump({"src": a.src, "segments": cutmap}, f, indent=0)
    print(f"{len(x)/SR:.2f}s -> {len(y)/SR:.2f}s, {len(sil)} pauses, {len(keep_spans)} segments")

if __name__ == "__main__":
    main()
