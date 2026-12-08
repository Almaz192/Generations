# Video 06 "What did every generation ask Santa for?" sound: voice (gain only) + key SFX (ElevenLabs recordings,
# videos/06-santa/audio/el/, LICENSES.md there; kitchen 1962 borrowed from video 05) + location beds + our own
# synthesized details (TV jingle, news sting, alarm, boings, chimes, era hits) + our own synthesized cosy Christmas
# music (sleigh bells, celesta / glockenspiel, era colour; public-domain carol fragments only, played by our synth).
# Everything sits on the word beats of app/src/videos/gen06/timeline.ts (beats06_dump.ts) and on the event frames EV
# (defaults on word beats until the picture agents report exact frames; see audio/events.md). Beds, SFX and music duck
# under the voice; a safety pass keeps every word >= PROTECT_LU above the background in the speech band.
# Master -14 LUFS integrated, true peak <= -2 dBTP, exactly the video length.
#   source tools/env.sh; python tools/audio/mix06.py   -> audio/{mix,sfx,music}.wav, audio/stems/*, audio/cues06.txt
import json
import os
import subprocess
import numpy as np
from scipy import signal
from dsp import kfilt, SR, TAU, ns, tt, dbg, lp, hp, bp, rng, place, read_wav, write_wav, integrated, true_peak, st, fades, widen, momentary, phase, pan
import instruments as I
from music02 import synth, chip, epiano, tape_stop, riser, kick

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")).replace("\\", "/")  # <ROOT>/Generations
VID = f"{ROOT}/videos/06-santa"
EL = f"{VID}/audio/el"
AUD = f"{VID}/audio"
FPS = 30
TARGET, CEIL = -14.0, -2.0          # -2 dBTP: AAC adds up to ~1 dB of peak in the mp4 / phone copies
PROTECT_LU = 6.0


def beats():
    out = subprocess.run(["npx", "tsx", f"{ROOT}/tools/audio/beats06_dump.ts"], cwd=f"{ROOT}/app", capture_output=True, text=True, shell=True)
    return json.loads(out.stdout.strip().splitlines()[-1])


B = beats()
DUR = B["TOTAL"] / FPS
N = ns(DUR)
T = lambda k, d=0: (B[k] + d) / FPS if isinstance(k, str) else (k + d) / FPS
CUES = []
VL = -20.0        # voice loudness (set in main)


def R(lu):
    return VL + lu


def el(name, trim=True):
    """an ElevenLabs recording as stereo float at SR (leading silence trimmed)"""
    wav = f"{AUD}/_el_{name}.wav"
    if not os.path.exists(wav):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{EL}/{name}.mp3", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", wav], check=True)
    x, _ = read_wav(wav)
    if trim:
        e = np.abs(x).max(0)
        i = int(np.argmax(e > e.max() * 0.04))
        x = x[:, max(0, i - ns(0.01)):]
    return x


def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -70.0


def at_lufs(x, target, mode="peakm"):
    """scale to a loudness: momentary max for events (short clips zero-padded to one window), integrated for beds"""
    if mode == "int":
        cur = lufs(x)
    elif mode == "bed":                      # ungated: a crackling fire has loud pops and a quiet floor; gating would over-trust the pops
        y = kfilt(st(x))
        cur = -0.691 + 10 * np.log10(np.sum(np.mean(y ** 2, axis=1)) + 1e-12)
    else:
        x2 = st(x)
        if x2.shape[1] < ns(0.5):
            x2 = np.pad(x2, ((0, 0), (0, ns(0.5) - x2.shape[1])))
        m = momentary(x2)
        cur = float(np.max(m)) if len(m) else -70
    return x * dbg(target - cur)


def loop_fill(x, n, off=0.0, xf=0.18):
    """tile a loop to n samples with equal-power crossfades between repeats"""
    x = st(x)
    L = x.shape[1]
    k = ns(xf)
    k = min(k, L // 3)
    start = ns(off) % L
    x = np.concatenate([x[:, start:], x[:, :start]], axis=1)
    y = np.zeros((2, n + L))
    pos = 0
    first = True
    w_in = np.sin(np.linspace(0, np.pi / 2, k)) if k else None
    while pos < n + 1:
        seg = x.copy()
        if not first and k:
            seg[:, :k] *= w_in
        if k:
            seg[:, -k:] *= w_in[::-1]
        y[:, pos:pos + L] += seg[:, : y.shape[1] - pos]
        pos += L - k
        first = False
    return y[:, :n]


def bed(name, f0, f1, lu, fin=0.4, fout=0.4, off=0.0, lpf=None):
    """loop a bed from frame f0 to f1 at an integrated level (LU vs voice) with fades; returns a full-length buffer"""
    x = el(name, trim=False)
    if lpf:
        x = lp(x, lpf, 2)
    x = at_lufs(x, R(lu), "bed")
    n = ns((f1 - f0) / FPS)
    y = fades(loop_fill(x, n, off), fin, fout)
    buf = np.zeros((2, N))
    place(buf, y, f0 / FPS)
    CUES.append((f0 / FPS, f"bed {name} {lu} LU -> f{f1}"))
    return buf


def hit(buf, name, frame, lu, a=0.0, b=None, anchor=None, fin=0.004, fout=0.05, lpf=None, hpf=None, rate=1.0, note=""):
    """a slice [a, b] s of an untrimmed recording; the moment `anchor` (s, in the file) lands on `frame`"""
    x = el(name, trim=False)
    b = b if b is not None else x.shape[1] / SR
    x = x[:, ns(a):ns(b)].copy()
    if rate != 1.0:
        from fractions import Fraction
        fr = Fraction(rate).limit_denominator(40)
        x = signal.resample_poly(x, fr.denominator, fr.numerator, axis=-1)
    x = fades(x, fin, fout)
    if lpf:
        x = lp(x, lpf, 2)
    if hpf:
        x = hp(x, hpf, 2)
    x = at_lufs(x, R(lu))
    t = frame / FPS - (((anchor - a) / rate) if anchor is not None else 0.0)
    place(buf, x, t)
    CUES.append((t, f"{name}[{a:.2f}-{b:.2f}] {lu:+.0f}LU {note}"))


def syn(buf, x, frame, lu, note="", mode="peakm", back=0.0):
    """a synthesized sound at a level vs the voice (landing `back` seconds into the sound on `frame`)"""
    place(buf, at_lufs(x, R(lu), mode), frame / FPS - back)
    CUES.append((frame / FPS - back, f"~{note} {lu:+.0f}LU"))


# ============================================================ own synthesized sound effects
def whoosh(dur=0.5, f0=600, f1=3000, seed=5):
    n = ns(dur)
    r = rng(seed)
    env = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    x = r.standard_normal(n) * env
    out = np.zeros(n)
    hop = ns(0.02)
    for i in range(0, n, hop):
        fc = f0 + (f1 - f0) * i / n
        out[i:i + hop] = bp(x[i:i + hop * 3], fc * 0.7, fc * 1.4)[:len(out[i:i + hop])]
    return widen(out, rng(seed + 1), 9, 0.7)


def sleigh(dur=0.35, seed=1, vel=1.0, shake=True):
    """a sleigh-bell shake: pulsed bright noise + a few inharmonic metal partials"""
    r = rng(seed)
    n = ns(dur)
    t = np.arange(n) / SR
    hits = np.arange(0, dur, 0.035 if shake else 1) + r.uniform(0, 0.01, size=len(np.arange(0, dur, 0.035 if shake else 1)))
    env = np.zeros(n)
    for h in hits:
        i = ns(h)
        k = n - i
        if k > 0:
            env[i:] += np.exp(-np.arange(k) / SR / 0.03) * r.uniform(0.5, 1.0)
    env *= np.exp(-t / (dur * 0.7)) * np.clip(t / 0.004, 0, 1)
    y = bp(r.standard_normal(n), 3800, 11000) * env * 0.6
    for f in (4980, 6310, 7640, 9190):
        y += np.sin(TAU * f * (1 + r.uniform(-0.01, 0.01)) * t) * env * 0.12
    return widen(fades(y, 0.002, 0.04), r, 8, 0.8) * vel


def glock_run(midis, gap=0.06, vel=0.7, seed=2, dur=1.4):
    """quick bell arpeggio"""
    r = rng(seed)
    n = ns(gap * len(midis) + dur)
    y = np.zeros(n)
    for k, m in enumerate(midis):
        s = I.glock(I.m2f(m), vel * (0.8 + 0.2 * k / max(1, len(midis) - 1)), r, dur)
        i = ns(k * gap)
        y[i:i + len(s)] += s[: n - i]
    return widen(y, r, 10, 0.6)


def era_hit(f, up=0, big=False, seed=0):
    """whoosh + bells landing on frame f: short and punchy, no flash"""
    notes = [72, 76, 79, 84] if not big else [72, 76, 79, 84, 88, 91]
    notes = [m + up for m in notes]
    place(FX, at_lufs(whoosh(0.42 if big else 0.34, 500, 3600, seed=30 + seed), R(-15)), f / FPS - 0.30)
    place(FX, at_lufs(glock_run(notes, 0.045, 0.8, seed=40 + seed), R(-13)), f / FPS - 0.02)
    place(FX, at_lufs(sleigh(0.45, seed=50 + seed), R(-18)), f / FPS - 0.01)
    CUES.append((f / FPS, f"era hit (whoosh + bells) {'big' if big else ''}"))


def shimmer(f, up=0, seed=0, lu=-20):
    """a soft era-change shimmer: three high bells + a breath of sleigh bells, no whoosh, no flash"""
    notes = [m + up for m in (84, 88, 91)]
    place(FX, at_lufs(glock_run(notes, 0.07, 0.5, seed=60 + seed, dur=1.2), R(lu)), f / FPS - 0.02)
    place(FX, at_lufs(sleigh(0.4, seed=70 + seed, vel=0.6), R(lu - 5)), f / FPS)
    CUES.append((f / FPS, f"soft era shimmer {lu:+.0f}LU"))


def flame_whoosh(dur=1.0, seed=3):
    """a gas-flame 'fwoosh': low-passed noise that blooms then dies, with a roar underneath"""
    r = rng(seed)
    n = ns(dur)
    u = np.arange(n) / n
    env = np.minimum(1, u / 0.12) ** 1.5 * np.exp(-u * 3.2)
    y = lp(r.standard_normal(n), 1800) * env + bp(r.standard_normal(n), 3000, 9000) * env * 0.25
    return widen(fades(y, 0.004, 0.1), r, 10, 0.7)


def hm_accent():
    """a warm cartoon 'hmm' (not a voice line): two soft triangle-ish notes, up then settling"""
    r = rng(5)
    out = np.zeros(ns(0.9))
    for t0, m, d in [(0.0, 55, 0.22), (0.26, 59, 0.45)]:
        s = synth(I.m2f(m), d, "tri", fc=1100, att=0.03, dec=0.2, sus=0.7, rel=0.18, vel=0.5, r=r, vib=25)
        i = ns(t0)
        out[i:i + len(s)] += s[: len(out) - i]
    return st(lp(fades(out, 0.01, 0.12), 1600, 2))


def power_down():
    """a toy winding down: a falling whirr + a last tiny chirp"""
    n = ns(1.0)
    t = np.arange(n) / SR
    f = 700 * np.exp(-t / 0.28) + 40
    y = (np.sin(phase(f)) + 0.4 * np.sign(np.sin(phase(f * 1.5)))) * np.exp(-t / 0.45)
    y = lp(y, 2500, 2) * 0.6
    return st(fades(y, 0.004, 0.2))


def exhale(seed=3):
    """a relieved breath out: soft shaped noise, no voice"""
    r = rng(seed)
    n = ns(0.9)
    u = np.arange(n) / n
    env = np.sin(np.pi * u) ** 2 * (1 - 0.4 * u)
    y = bp(r.standard_normal(n), 400, 2800) * env + lp(r.standard_normal(n), 300) * env * 0.4
    return widen(fades(y, 0.05, 0.2), r, 8, 0.4)


def gasp(seed=4):
    """a short collective breath-in (noise swell, no voices)"""
    r = rng(seed)
    n = ns(0.5)
    u = np.arange(n) / n
    env = u ** 1.6 * np.exp(-(u * 2.2) ** 4)
    y = bp(r.standard_normal(n), 800, 4500) * env
    return widen(fades(y, 0.02, 0.08), r, 8, 0.6)


def tv_jingle(seed=3):
    """a 1950s commercial jingle-ish chime (no real melody) through a small TV speaker"""
    r = rng(seed)
    seq = [(0.00, 72, 0.18), (0.18, 76, 0.18), (0.36, 79, 0.18), (0.54, 84, 0.45), (1.10, 79, 0.18), (1.28, 84, 0.18), (1.46, 88, 0.7)]
    n = ns(2.4)
    y = np.zeros(n)
    for t0, m, d in seq:
        s = I.vibes(I.m2f(m), 0.7, r, dur=d + 0.5, damp=d, trem=0.1, trem_depth=0.0)
        i = ns(t0)
        y[i:i + len(s)] += s[: n - i]
    y = bp(y, 380, 4200, 2) * 1.8
    y += hp(lp(r.standard_normal(n), 3000), 600) * 0.01 + np.sin(TAU * 120 * np.arange(n) / SR) * 0.004   # hiss + hum
    return st(fades(np.tanh(y * 1.6), 0.005, 0.15))


def tv_bed(dur, seed=4):
    """a small CRT TV: hiss + 15 kHz-ish whine below hearing + hum + faint crackle"""
    r = rng(seed)
    n = ns(dur)
    y = bp(r.standard_normal(n), 300, 5000) * 0.05 + np.sin(TAU * 120 * np.arange(n) / SR) * 0.03
    cr = (r.random(n) > 0.9995) * r.standard_normal(n) * 0.4
    return st(y + hp(cr, 2000))


def boing(dur=0.55, f0=260.0, seed=1):
    t = np.arange(ns(dur)) / SR
    f = f0 * (1 + 1.8 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8) * (1 + 0.06 * np.sin(TAU * 22 * t))
    y = np.sin(phase(f)) * np.exp(-t / 0.22) + 0.3 * np.sin(phase(f * 2)) * np.exp(-t / 0.1)
    return st(fades(y, 0.004, 0.08))


def sad_slide(seed=1, vel=0.8):
    """four falling 'wah' notes on a muted saw: a gentle comedic let-down (own, no trombone sample)"""
    r = rng(seed)
    out = np.zeros(ns(2.0))
    for t0, m, d, bend in [(0.0, 52, 0.3, 0), (0.34, 51, 0.3, 0), (0.68, 50, 0.3, 0), (1.02, 49, 0.8, -1.8)]:
        b = None if not bend else (lambda tt_, k=bend: 2 ** (k * np.clip(tt_ / 0.8, 0, 1) / 12))
        s = synth(I.m2f(m), d, "saw", fc=900, fenv=lambda tt_: 0.35 + 0.65 * np.exp(-tt_ / 0.14), att=0.03, dec=0.2, sus=0.7, rel=0.1,
                  vel=vel, r=r, bend=b, vib=18 if bend else 0)
        i = ns(t0)
        out[i:i + len(s)] += s[: len(out) - i]
    return st(lp(out, 1800, 2))


def alarm_beeps(groups=2):
    y = np.zeros(ns(0.45 * groups + 0.1))
    for g in range(groups):
        for k in range(4):
            n = ns(0.07)
            tt_ = np.arange(n) / SR
            s = np.sign(np.sin(TAU * 2000 * tt_)) * 0.35 + np.sin(TAU * 4000 * tt_) * 0.1
            i = ns(g * 0.45 + k * 0.095)
            y[i:i + n] += fades(s, 0.002, 0.004)
    return st(lp(y, 6500, 2))


def news_sting(seed=2):
    """TV-news fanfare sting (own: rising saw 'brass' + timpani), through a small speaker"""
    r = rng(seed)
    n = ns(1.8)
    y = np.zeros(n)
    for t0, m, d in [(0.0, 55, 0.14), (0.16, 55, 0.14), (0.32, 60, 0.14), (0.48, 64, 0.8)]:
        s = synth(I.m2f(m), d, "saw", fc=1900, att=0.01, dec=0.25, sus=0.7, rel=0.15, vel=0.5, r=r) + \
            synth(I.m2f(m + 7), d, "saw", fc=1900, att=0.01, dec=0.25, sus=0.7, rel=0.15, vel=0.3, r=r)
        i = ns(t0)
        y[i:i + len(s)] += s[: n - i]
    ti = I.timpani(98.0, 0.6, r, dur=1.2)
    y[:len(ti)] += ti * 0.5
    y = bp(y, 150, 5500, 2)
    return st(fades(y, 0.004, 0.2))


def smoke_hiss(dur=1.8, seed=6):
    n = ns(dur)
    r = rng(seed)
    env = np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) ** 1.3
    y = bp(r.standard_normal(n), 2500, 9500) * env
    y += lp(r.standard_normal(n), 400) * np.exp(-np.arange(n) / SR / 0.15) * 0.8
    return widen(y, r, 10, 0.8)


def cash_register(seed=3):
    r = rng(seed)
    n = ns(1.4)
    t = np.arange(n) / SR
    y = np.zeros(n)
    k0 = ns(0.12)                      # the drawer clunk first, then the bell
    cl = lp(r.standard_normal(ns(0.14)), 900) * np.exp(-np.arange(ns(0.14)) / SR / 0.03)
    cl += np.sin(TAU * 140 * np.arange(ns(0.14)) / SR) * np.exp(-np.arange(ns(0.14)) / SR / 0.04)
    y[:len(cl)] += cl * 0.8
    for f, a in [(3136, 1.0), (4186, 0.6), (5249, 0.4)]:
        s = np.sin(TAU * f * t[: n - k0]) * np.exp(-t[: n - k0] / 0.35) * a * 0.5
        y[k0:] += s
    return st(fades(y, 0.002, 0.2))


def heartbeat():
    n = ns(0.5)
    t = np.arange(n) / SR
    y = np.sin(TAU * 52 * t) * np.exp(-t / 0.07)
    i = ns(0.17)
    y[i:] += np.sin(TAU * 48 * t[: n - i]) * np.exp(-t[: n - i] / 0.06) * 0.7
    return st(fades(y, 0.004, 0.05))


def stab_low(seed=1):
    """two low brass-ish 'dun' hits + timpani"""
    r = rng(seed)
    y = np.zeros(ns(1.6))
    for t0, m, vel in [(0.0, 36, 1.0), (0.28, 31, 1.2)]:
        s = synth(I.m2f(m), 0.4, "saw", fc=700, att=0.01, dec=0.3, sus=0.5, rel=0.3, vel=vel * 0.6, r=r)
        i = ns(t0)
        y[i:i + len(s)] += s[: len(y) - i]
    ti = I.timpani(65.4, 0.8, r, dur=1.4)
    y[:len(ti)] += ti * 0.8
    return st(fades(y, 0.003, 0.3))


def pizz_run(midis, gap=0.12, vel=0.6, seed=1):
    r = rng(seed)
    n = ns(gap * len(midis) + 0.6)
    y = np.zeros(n)
    for k, m in enumerate(midis):
        s = I.pluck(I.m2f(m), vel, r, dur=0.5, bright=0.5)
        i = ns(k * gap)
        y[i:i + len(s)] += s[: n - i]
    return st(y)


def blip(f0=1300, f1=1700, dur=0.09, vel=1.0):
    t = np.arange(ns(dur)) / SR
    f = np.linspace(f0, f1, len(t))
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.35)) * vel
    return st(fades(y, 0.002, 0.01))


def selfie_beeps():
    return st(np.concatenate([blip(1500, 1500, 0.07)[0], np.zeros(ns(0.05)), blip(2100, 2100, 0.1)[0]]))


def chime(up=True):
    y = np.zeros(ns(0.7))
    for k, (f, t0) in enumerate(((1047, 0.0), (1568 if up else 784, 0.12))):
        n = ns(0.55)
        tt_ = np.arange(n) / SR
        s = (np.sin(TAU * f * tt_) + 0.25 * np.sin(TAU * 2 * f * tt_)) * np.exp(-tt_ / 0.18)
        y[ns(t0):ns(t0) + n] += s * (0.9 - 0.2 * k)
    return st(fades(y, 0.002, 0.05))


def tablet_chime():
    return glock_run([84, 88, 91], 0.08, 0.5, seed=7, dur=1.0)


def tick():
    return blip(2400, 2600, 0.035, 0.8)


def swell(dur=0.9, seed=3):
    r = rng(seed)
    n = ns(dur)
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    x = bp(r.standard_normal(n), 300, 3000) * env
    return widen(x * 0.6 + np.sin(TAU * 220 * np.arange(n) / SR) * env * 0.3, r, 11, 0.6)


def soft_thud(seed=3):
    n = ns(0.07)
    r = rng(seed)
    env = np.exp(-np.arange(n) / ns(0.015))
    return st(fades(lp(r.standard_normal(n) * env, 700, 2), 0.002, 0.01))


def pop():
    """a small plastic 'pop' (a part snapping onto the potato)"""
    r = rng(8)
    n = ns(0.06)
    t = np.arange(n) / SR
    y = np.sin(TAU * 700 * t) * np.exp(-t / 0.012) + hp(r.standard_normal(n), 2500) * np.exp(-t / 0.004) * 0.4
    return st(fades(y, 0.0005, 0.01))


def thump_soft(f=70.0):
    n = ns(0.3)
    t = np.arange(n) / SR
    return st(fades(np.sin(TAU * f * (1 + 0.8 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.09), 0.002, 0.03))


# ============================================================ our own music (synthesized)
CH = {"C": ((36, 48), (52, 55, 60)), "F": ((41, 53), (57, 60, 65)), "G": ((43, 55), (59, 62, 67)), "Am": ((45, 57), (60, 64, 69)),
      "Em": ((40, 52), (55, 59, 64)), "Dm": ((38, 50), (53, 57, 62)), "Cm": ((36, 48), (51, 55, 60)), "Fm": ((41, 53), (56, 60, 65)),
      "Gm": ((43, 55), (58, 62, 67))}
# public-domain carols (Jingle Bells 1857, Deck the Halls trad. Welsh), 16 beats, (beat, midi, length in beats)
JINGLE = [(0, 64, 1), (1, 64, 1), (2, 64, 2), (4, 64, 1), (5, 64, 1), (6, 64, 2), (8, 64, 1), (9, 67, 1), (10, 60, 1.5), (11.5, 62, 0.5), (12, 64, 4)]
DECK = [(0, 67, 1.5), (1.5, 65, 0.5), (2, 64, 1), (3, 62, 1), (4, 60, 1), (5, 62, 1), (6, 64, 1), (7, 60, 1), (8, 62, 1), (9, 64, 1), (10, 65, 1),
        (11, 62, 1), (12, 64, 1), (13, 65, 1), (14, 67, 2)]
JINGLE_MINOR = [(b, (63 if m == 64 else m), d) for b, m, d in JINGLE]      # the same tune, creepy: E -> Eb


def vox(kind, m, vel, dur, r):
    f = I.m2f(m)
    if kind == "glock":
        return st(I.glock(f, vel, r, dur=min(dur + 0.7, 1.6)))
    if kind == "celesta":
        return st(I.musicbox(f * 2, vel, r, dur=min(dur + 0.8, 1.5)))
    if kind == "pluck":
        return st(I.pluck(f, vel, r, dur=min(dur + 0.3, 0.9), bright=0.6))
    if kind == "saw":
        s = synth(f, dur, "saw", fc=1700, att=0.012, dec=0.25, sus=0.5, rel=0.1, vel=vel * 0.5, r=r)
        return pan(s, r.uniform(-0.4, 0.4))
    if kind == "chip50":
        return st(chip(f, dur, duty=0.5, vel=vel * 0.5, rel=0.03))
    if kind == "chip25":
        return st(chip(f, dur, duty=0.25, vel=vel * 0.4, rel=0.03))
    if kind == "tri":
        return st(chip(f, dur, duty="tri", vel=vel * 0.8, rel=0.03))
    if kind == "epiano":
        return epiano(f, dur, vel * 0.7, r)
    if kind == "box":
        return st(I.musicbox(f, vel, r, dur=min(dur + 0.9, 1.8)))
    raise ValueError(kind)


def cozy(buf, f0, f1, bpm, tune, chords, mel="glock", comp="pluck", bass="pluck", bells=0.5, mv=0.8, cv=0.4, bv=0.55, seed=1, mel_delay=0.0,
         comp_pat=(0, 1, 2, 1)):
    """a cosy bar-based bed from frame f0 to f1: bass on 1 + 3, 8th-note arps, melody (tune repeats every 16 beats), sleigh bells on the
    off-beats; all onto the same buffer"""
    r = rng(seed)
    beat = 60 / bpm
    t0, t1 = f0 / FPS, f1 / FPS
    nb = int((t1 - t0) / beat)
    for b in range(nb):
        t = t0 + b * beat
        bar = (b // 4) % len(chords)
        (b1, b2), tones = CH[chords[bar]]
        if b % 2 == 0:
            place(buf, vox(bass, b1 if b % 4 == 0 else b2, bv, beat * 1.6, r), t)
        for e in (0, 1):
            m = tones[comp_pat[(2 * (b % 4) + e) % len(comp_pat)] % 3]
            place(buf, vox(comp, m, cv * (0.9 if e else 1.0), beat * 0.45, r), t + e * beat / 2)
        if bells:
            place(buf, sleigh(0.14, seed=int(t * 100) % 997, vel=bells * (1.0 if b % 2 else 0.7)), t + beat / 2)
            if b % 2 == 0:
                place(buf, sleigh(0.1, seed=(int(t * 100) + 5) % 997, vel=bells * 0.6), t)
    k = 0
    while True:
        done = True
        for bt, m, d in tune:
            tb = t0 + mel_delay + (k * 16 + bt) * beat
            if tb < t1 - 0.05:
                done = False
                place(buf, vox(mel, m, mv * (1.0 if bt % 1 == 0 else 0.8), d * beat * 0.9, r), tb)
        if done:
            break
        k += 1


def musicbox_night(buf, f0, f1, bpm=62):
    """the same carol on a slow, slightly detuned music box in the minor: 3 a.m. horror-cosy"""
    r = rng(5)
    beat = 60 / bpm
    t0, t1 = f0 / FPS, f1 / FPS
    k = 0
    while t0 + k * 16 * beat < t1:
        for bt, m, d in JINGLE_MINOR:
            tb = t0 + (k * 16 + bt) * beat * (1.0 + 0.012 * (bt % 3))
            if tb < t1:
                s = I.musicbox(I.m2f(m + 12) * (1 + r.uniform(-0.012, 0.012)), 0.55, r, dur=1.6)
                place(buf, st(s), tb)
        k += 1


def pad_chord(buf, notes, f0, f1, vel=0.35, warm=700.0, att=0.8, rel=1.0, seed=1):
    r = rng(seed)
    p = I.pad([I.m2f(m) for m in notes], (f1 - f0) / FPS, vel=vel, r=r, att=att, rel=rel, warm=warm)
    place(buf, p, f0 / FPS)


def build_music():
    """returns (music buffer N, level hints applied inside)"""
    r = rng(11)
    M = np.zeros((2, N))
    # --- the hook: a quick bright "Jingle Bells" opening under the era wave
    buf = np.zeros((2, N))
    cozy(buf, 0, B["s2"], 150, JINGLE, ["C", "C", "F", "G"], mel="glock", comp="pluck", bass="pluck", bells=0.6, mv=0.8, cv=0.35)
    M += buf * 0.9
    # --- 1962 (s2-s3): swing-ish celesta + plucks on "Deck the Halls"
    buf = np.zeros((2, N))
    cozy(buf, B["s2"], B["s4"], 104, DECK, ["C", "C", "G", "C"], mel="celesta", comp="pluck", bass="pluck", bells=0.45, mv=0.8, cv=0.35)
    M += buf * 1.0
    # --- the kitchen: tiptoe pizzicato (the boy sneaks to the potato basket)
    buf = np.zeros((2, N))
    for k, m in enumerate([48, 52, 55, 59, 60, 64, 67, 64, 60, 55, 52, 55, 60]):
        place(buf, vox("pluck", m, 0.5, 0.2, r), T("s4", 6 + k * 5.0))
    for k, m in enumerate([60, 64, 67, 72]):                                 # the proud little tune once the face is on
        place(buf, vox("celesta", m, 0.6, 0.4, r), T("kitchen", 18 + k * 6))
    M += buf * 0.8
    # --- 1981: synth-pop-ish: saw arps + glock on "Jingle Bells"
    buf = np.zeros((2, N))
    cozy(buf, B["s5"], B["s7"], 120, JINGLE, ["C", "Am", "F", "G"], mel="glock", comp="saw", bass="saw", bells=0.5, mv=0.85, cv=0.28, bv=0.4)
    M += buf * 1.0
    # --- 1998: toy-keyboard (square waves) on "Deck the Halls"
    buf = np.zeros((2, N))
    cozy(buf, B["s7"], B["s8"], 126, DECK, ["C", "F", "G", "C"], mel="chip50", comp="chip25", bass="tri", bells=0.45, mv=0.75, cv=0.3, bv=0.5)
    M += buf * 0.9
    # --- 3 a.m.: slow music box in the minor, tape-stops when he finds there is no switch
    buf = np.zeros((2, N))
    musicbox_night(buf, B["s8"] + 2, EV["down9"] + 25)
    buf = tape_stop(buf, EV["down9"] / FPS, 0.9)
    M += buf * 0.9
    # --- 2015: bouncy pluck / bell pop on "Jingle Bells"
    buf = np.zeros((2, N))
    cozy(buf, B["s10"], B["s11"], 112, JINGLE, ["C", "G", "Am", "F"], mel="glock", comp="pluck", bass="saw", bells=0.55, mv=0.85, cv=0.4, bv=0.4)
    M += buf * 1.0
    # --- garage: a worried low pad, then a small sad glock figure on the extinguisher
    buf = np.zeros((2, N))
    pad_chord(buf, [45, 52, 57, 60], B["s12"], B["s13"] + 5, vel=0.3, warm=600, seed=3)
    for k, m in enumerate([76, 74, 72]):
        place(buf, vox("glock", m, 0.5, 0.5, r), T("extinguisher", 22 + k * 7))
    M += buf * 0.9
    # --- 2026: lo-fi e-piano chords (s13-s14), pad + sparkle on the dream (s14b), jaunty pizz on the total (s15)
    buf = np.zeros((2, N))
    cozy(buf, B["s13"], B["s14b"], 80, JINGLE, ["Am", "F", "C", "G"], mel="epiano", comp="epiano", bass="pluck", bells=0.0, mv=0.45, cv=0.2, bv=0.4,
         comp_pat=(0, 2, 1, 2), mel_delay=4 * 60 / 80 * 0)
    M += buf * 0.8
    buf = np.zeros((2, N))
    pad_chord(buf, [48, 55, 60, 64, 71], B["s14b"], B["s15"] + 6, vel=0.35, warm=1200, att=0.5, rel=0.8, seed=4)
    for k, m in enumerate([84, 88, 91, 96, 91, 88]):
        place(buf, vox("glock", m, 0.45, 0.4, r), T("s14b", 6 + k * 9))
    M += buf * 0.9
    buf = np.zeros((2, N))
    for k, m in enumerate([48, 55, 52, 55, 48, 55, 52, 55, 53, 57, 55, 59]):
        place(buf, vox("pluck", m, 0.55, 0.2, r), T("s15", 4 + k * 4.6))
    M += buf * 0.7
    # --- grandpa reads: nothing but a low tension pulse (own), then silence for the second read
    buf = np.zeros((2, N))
    for f in (B["s16"] + 14, B["s16"] + 24, B["s16"] + 34):
        place(buf, st(I.timpani(65.4, 0.5, r, dur=0.8)), f / FPS)
    M += buf * 0.6
    # --- the gift: cosy bed returns with "Jingle Bells" on bells, then the potato lands and the tune sags
    buf = np.zeros((2, N))
    cozy(buf, B["s17"], B["potato3"] - 4, 100, JINGLE, ["C", "C", "F", "C"], mel="glock", comp="pluck", bass="pluck", bells=0.6, mv=0.9, cv=0.4, bv=0.5)
    for k, m in enumerate([64, 64, 63]):                                     # E E Eb: the carol deflates
        place(buf, vox("celesta", m, 0.7, 0.4, r), T("potato3", 18 + k * 9))
    pad_chord(buf, [48, 55, 60, 64], B["potato3"] + 20, B["TOTAL"], vel=0.3, warm=900, att=0.5, rel=0.3, seed=6)   # a warm major tail to the end
    M += buf * 1.0
    return M


# ============================================================ ducking + protection (as in mix05)
def duck_env(voice, depth_db, att=0.02, rel=0.25):
    v = np.abs(st(voice)).max(0)
    hop = ns(0.01)
    m = np.array([v[i:i + hop].max() for i in range(0, len(v), hop)])
    on = (m > 10 ** (-38 / 20)).astype(float)
    a, rl = np.exp(-0.01 / att), np.exp(-0.01 / rel)
    g = np.zeros_like(on)
    for i in range(len(on)):
        prev = g[i - 1] if i else 0
        g[i] = on[i] + (prev - on[i]) * (a if on[i] > prev else rl)
    g = np.interp(np.arange(len(v)) / hop, np.arange(len(g)), g)
    return dbg(-depth_db * g)


WORDS = json.load(open(f"{VID}/voice/words.json", encoding="utf-8"))
WORDS = WORDS["words"] if isinstance(WORDS, dict) else WORDS


def word_margins(voice, bg):
    vb, bb = bp(st(voice), 250, 5000), bp(st(bg), 250, 5000)
    out = []
    for w in WORDS:
        a, b = ns(w["start"]), max(ns(w["start"]) + ns(0.05), ns(w["end"]))
        ve = np.mean(vb[:, a:b] ** 2) + 1e-12
        be = np.mean(bb[:, a:b] ** 2) + 1e-12
        out.append((w, a, b, 10 * np.log10(ve / be)))
    return out


def protect(voice, bg, lu=PROTECT_LU):
    g = np.ones(N)
    for _ in range(3):
        for w, a, b, d in word_margins(voice, bg * g):
            if d < lu + 0.3:
                k = dbg(d - lu - 0.6)
                pad = ns(0.06)
                g[max(0, a - pad):b + pad] *= k
        g = np.clip(signal.filtfilt(*signal.butter(1, 6 / (SR / 2)), g), 0.03, 1)
    return g


def limiter(x, ceil_db=CEIL, look=0.003, rel=0.08):
    from scipy import ndimage
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :]


# ============================================================ event frames
# Defaults sit on the word beats; the picture agents' exact frames replace them (videos/06-santa/audio/events.md).
# Keys marked (D) are defaults waiting for the picture.
EV = dict(
    # ---- s1 hook (phase 3: the 18 shimmer is gone)
    fire1=(2, 14, 26), pull1=(4, 27), shimmer1=(30, 42, 53, 65), pen1=(18, 77),
    # ---- 1962: TV (jingle bed 85-261 from the set), price card 196, the "please" beg 244
    tv2=(B["s2"], B["s3"]), price2=196, boing2=(B["potato"] + 2, B["potato"] + 14), plead2=244,
    # ---- s3 box: lid slide 263-275, hops 275 / 301 / 323, clicks 281 / 307 / 329, tip scrape 332, settle knock 336
    lid3=(263, 275), hops3=(275, 301, 323), parts3=(281, 307, 329), tip3=332, knock3=336,
    # ---- s4 kitchen
    grab4=352, mom4=375, proud4=393,
    # ---- 1981
    cube5=(421, 538), cube_loud=(489, 503), cube_burst=529, hand5=569, shrug5=596, peel6=(642, 662), smug6=654,
    # ---- 1998
    lid7=(748, 764), rise7=(758, 776), talk7=(811, 823), blink7=821, learned7=849,
    # ---- s8 night 883-969: chatter 883-943, rattle 899-921, turn-over 921-945, "no switch" 949
    chatter8=(883, 943), rattle8=(899, 921), turn8=(921, 945), noswitch8=949,
    # ---- s9 969-1046: screw 983 / 994 / 1005, door pops 1011, batteries drop 1015 land 1022 bounce 1025, power-down 1015, exhale 1023
    screw9=(983, 994, 1005), door9=1011, bat9=(1015, 1022, 1025), down9=1015, exhale9=1023,
    # ---- s10 2015 (1046-1210)
    ride10=(B["s10"], B["s11"]), accent10=(1112, 1159),
    # ---- s11 (1210-1275), one shot
    news11=1220, lower11=1222, smoke11=1224, flame11=1239, gasp11=1245, fire_word=1253,
    # ---- s12 garage (1275-1378)
    steps12=(1275, 1314), leave12=1318, clunk12=1332, ext12=1353,
    # ---- s13-s16 letter
    dear13=1373, ps5=(1453, 1482), gta=(1488, 1511), dashes=(1513, 1524), tablet14b=1525, total15=(1603, 1620), under15=((1620, 1625), (1625, 1629)),
    lift15=(1632, 1645), cash15=1634, rustle16=1663, glasses16=1684, dun16=1698,
    # ---- s17 (1705-1817)
    rip17=1705, hm17=1738, potato17=1760, tail17=(1786, 1817),
)


def main():
    global VL, FX
    vw = f"{AUD}/_voice16.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{VID}/voice/voice.wav", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", vw], check=True)
    voice, sr = read_wav(vw)
    assert sr == SR, sr
    voice = st(voice)[:, :N]
    voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    VL = lufs(voice)
    print(f"voice {VL:.1f} LUFS, {DUR:.2f} s, {N} samples")

    beds = np.zeros((2, N))
    fx = np.zeros((2, N))
    FX = fx

    # ---------------- beds (frames from the beats; loops with crossfades)
    s = B
    beds += bed("amb_fireplace_eve", 0, s["s3"] + 4, -17, fin=0.05, fout=0.3)                      # hook + 1962 evening
    beds += bed("amb_xmas_morning", s["s3"], s["s4"] + 2, -17, fin=0.3, fout=0.15, off=1.0)         # 1962 morning
    beds += bed("amb_kitchen62", s["s4"], s["s5"] + 3, -19, fin=0.15, fout=0.25, off=6.0)           # 1962 kitchen (video 05 bed)
    beds += bed("amb_fireplace_eve", s["s5"], s["s7"] + 3, -18, fin=0.3, fout=0.3, off=2.0)         # 1981
    beds += bed("amb_xmas_morning", s["s7"], s["s8"] + 3, -17, fin=0.3, fout=0.2, off=3.0)          # 1998 morning
    beds += bed("amb_bedroom98", s["s8"], EV["down9"], -14, fin=0.2, fout=0.1)                       # 3 a.m., the clock ticks
    beds += bed("amb_bedroom98", EV["down9"], s["s10"] + 2, -27, fin=0.1, fout=0.25, off=1.0)         # after the power-down: only the room
    beds += bed("amb_xmas_morning", s["s10"], s["s12"] + 3, -17, fin=0.3, fout=0.1, off=0.0)        # 2015 morning + news
    beds += bed("amb_garage15", s["s12"], s["s13"] + 3, -15, fin=0.1, fout=0.3)                      # garage
    beds += bed("amb_kitchen26", s["s13"], s["s17"] + 4, -17, fin=0.3, fout=0.2)                     # 2026 kitchen evening
    beds += bed("amb_xmas_morning", s["s17"], B["TOTAL"], -17, fin=0.3, fout=0.05, off=4.0)          # the gift
    # a TV in 1962 (s2) and 2015 (s11)
    place(beds, at_lufs(tv_bed(T("s3") - T("s2")), R(-23), "bed"), T("s2"))
    place(beds, at_lufs(tv_bed(T("s12") - T("s11")), R(-24), "bed"), T("s11"))
    # the 1981 TV is off; the 1998 toy hums
    CUES.append((T("s2"), "TV hum 1962 / 2015"))

    # ---------------- s1: the hook (fire crackle, fast pull-back, soft era shimmers, a light pen)
    for f, a in zip(EV["fire1"], (5.95, 8.4, 5.95)):
        hit(fx, "amb_fireplace_eve", f, -12, a=a - 0.25, b=a + 0.55, anchor=a, fin=0.01, fout=0.2, note="a fire pop on the mantel (key)")
    f0, f1 = EV["pull1"]
    syn(fx, whoosh((f1 - f0) / FPS, 350, 3200, seed=21), f0, -15, "fast pull-back from the fireplace")
    for k, f in enumerate(EV["shimmer1"]):
        shimmer(f, up=[2, 4, 7, 9][k], seed=k, lu=-20)
    f0, f1 = EV["pen1"]
    k = 0
    for f in range(f0, f1 - 6, 14):
        hit(fx, "pen_writing", f, -22, a=0.2 + 0.35 * (k % 4), b=0.7 + 0.35 * (k % 4), fin=0.02, fout=0.15, note="a pen scratches (light)")
        k += 1
    place(fx, at_lufs(sleigh(0.55, seed=3), R(-19)), 0.0)
    # era changes: soft bell shimmers (no whoosh, no flash)
    for k, key in enumerate(("s2", "s5", "s7", "s10", "s13")):
        shimmer(B[key] + 2, up=[0, 0, 0, 0, 0][k], seed=10 + k, lu=-17)
    for key in ("s3", "s4", "s6", "s8", "s9", "s11", "s12", "s14", "s14b", "s15", "s16", "s17"):
        place(fx, at_lufs(swell(0.5, seed=sum(map(ord, key)) % 97), R(-29)), T(key, 2) - 0.2)         # very soft swell under shot changes

    # ---------------- 1962: the TV set (small lo-fi jingle bed, repeats under the voice), price card, the beg
    f0, f1 = EV["tv2"]
    for k, f in enumerate(range(f0 + 8, f1 - 20, 80)):
        syn(fx, tv_jingle(seed=3 + k), f, -17, "TV commercial jingle (1950s chime, small speaker)")
    for f in EV["boing2"]:
        syn(fx, bp(boing(), 300, 5000), f, -18, "the TV potato dances (boing)")
    syn(fx, bp(glock_run([88, 91], 0.06, 0.5, seed=5, dur=0.8), 600, 5000), EV["price2"], -12, "TV switches to the price card (ding)")
    syn(fx, bp(cash_register(), 500, 5000), EV["price2"] + 5, -18, "price card: tiny register ring")
    syn(fx, pizz_run([72, 76, 79], 0.1, 0.45, 4), EV["plead2"], -17, "the kid begs: please? (soft cartoon plucks)")
    hit(fx, "paper_rustle", EV["plead2"] - 6, -24, a=0.15, b=0.6, fin=0.02, fout=0.12, note="he turns round")

    # ---------------- s3: the box (empty now: lid slides off, the parts hop out, the box tips and settles)
    f0, f1 = EV["lid3"]
    hit(fx, "gift_rip_lid", f0, -9, a=0.0, b=0.9, fout=0.1, note="the wrapping rips (key)")
    hit(fx, "gift_rip_lid", f0 + 5, -11, a=1.3, b=2.0, anchor=1.55, fout=0.1, note="lid slides off (key)")
    hit(fx, "paper_rustle", f0 + 3, -19, a=0.15, b=1.0, fout=0.1, note="paper rustle")
    for f in EV["hops3"]:
        place(fx, at_lufs(whoosh(0.2, 700, 2600, seed=f), R(-20)), f / FPS - 0.08)
        CUES.append((f / FPS, "a part hops out (small whoosh)"))
    for k, f in enumerate(EV["parts3"]):
        hit(fx, "plastic_parts", f, -11, a=0.15 + 0.4 * k, b=0.7 + 0.4 * k, anchor=0.2 + 0.4 * k, fin=0.002, fout=0.06, note="a plastic part (eyes / nose / mouth)")
    hit(fx, "gift_rip_lid", EV["tip3"], -14, a=1.3, b=1.9, anchor=1.55, rate=0.85, fout=0.1, note="the empty box tips (scrape)")
    syn(fx, soft_thud(7), EV["knock3"], -12, "the box settles (knock)")
    syn(fx, bp(pop(), 150, 2500), EV["knock3"], -14, "settle knock (wood)")
    syn(fx, sad_slide(), EV["knock3"] + 4, -18, "the box is empty: wah wah wah wahhh")

    # ---------------- s4: the kitchen
    hit(fx, "potato_sack", EV["grab4"], -10, a=0.0, b=1.2, fout=0.1, note="the potato grab (key)")
    syn(fx, stab_low(), EV["mom4"], -16, "Mom turns around (dun-dun)")
    hit(fx, "paper_rustle", EV["mom4"] - 2, -26, a=0.15, b=0.6, fin=0.02, fout=0.1, note="her apron turns")
    hit(fx, "potato_plop", EV["proud4"], -10, a=0.0, b=0.7, fout=0.1, note="the potato put on the table (proud beat)")
    syn(fx, glock_run([72, 76, 79, 84], 0.07, 0.6, 6), EV["proud4"] + 2, -17, "proud sparkle")
    syn(fx, pop(), EV["proud4"] + 8, -15, "a plastic part clicks on")

    # ---------------- 1981: the cube
    f0, f1 = EV["cube5"]
    ls, le = EV["cube_loud"]
    k = 0
    f = f0 + 3
    while f < f1 - 12:
        loud = ls <= f <= le
        hit(fx, "cube_twist", f, -9 if loud else -15 + min(5, (f - f0) / 20.0), a=0.15 + 0.15 * (k % 4), b=0.9 + 0.15 * (k % 4), fout=0.08,
            note="cube twisting" + (" (louder)" if loud else ""))
        f += 10 if loud else 15
        k += 1
    for k, f in enumerate((EV["cube_burst"], EV["cube_burst"] + 4, EV["cube_burst"] + 8)):
        hit(fx, "cube_twist", f, -8, a=0.5 + 0.1 * k, b=1.1 + 0.1 * k, fout=0.06, note="a frantic burst of clicks")
    hit(fx, "cube_twist", EV["hand5"], -14, a=0.4, b=0.9, fout=0.08, note="the cube is handed to Dad")
    syn(fx, soft_thud(5), EV["hand5"] + 4, -20, "the cube lands in his hand")
    hit(fx, "paper_rustle", EV["shrug5"], -22, a=0.15, b=0.7, fin=0.02, fout=0.1, note="Dad's sweater shrug")
    syn(fx, pizz_run([60, 55], 0.14, 0.5, 5), EV["shrug5"] + 2, -17, "Dad shrugs (meh)")
    for k, f in enumerate((EV["peel6"][0], (EV["peel6"][0] + EV["peel6"][1]) // 2, EV["peel6"][1] - 2)):
        hit(fx, "sticker_peel", f, -9, a=0.1 + 0.35 * k, b=0.75 + 0.35 * k, fout=0.08, note="a sticker peels off (key)")
    syn(fx, glock_run([79, 84, 88, 91], 0.07, 0.7, 8), EV["smug6"], -15, "solved: the smug ta-da")
    hit(fx, "sticker_peel", EV["smug6"] - 2, -15, a=0.9, b=1.15, fout=0.03, note="sticker pressed on")

    # ---------------- 1998: the toy
    hit(fx, "gift_rip_lid", EV["lid7"][0], -12, a=0.0, b=0.9, fout=0.08, note="the box flaps open")
    hit(fx, "gift_rip_lid", EV["lid7"][1] - 3, -11, a=1.3, b=2.0, anchor=1.55, fout=0.08, note="the box lid (key)")
    hit(fx, "toy_robot_chirps", EV["rise7"][0], -13, a=0.0, b=(EV["rise7"][1] - EV["rise7"][0]) / FPS, hpf=300, fin=0.08, fout=0.2, note="the toy rises (soft whirr)")
    f0, f1 = EV["talk7"]
    hit(fx, "toy_giggle_creepy", f0, -15, a=0.0, b=0.45, hpf=700, rate=1.2, fout=0.06, note="it talks (cute chirp)")
    hit(fx, "toy_giggle_creepy", f0 + 7, -15, a=0.5, b=(f1 - f0) / FPS + 0.2, hpf=800, rate=1.3, fout=0.08, note="it talks (second chirp)")
    hit(fx, "toy_robot_chirps", EV["blink7"], -9, a=1.4, b=1.9, anchor=1.57, fout=0.1, note="eyelid blink click (key)")
    syn(fx, glock_run([84, 88, 91, 96], 0.05, 0.7, 13), EV["learned7"], -14, "learned: a bright accent")
    hit(fx, "toy_giggle_creepy", EV["learned7"], -17, a=0.2, b=0.9, hpf=900, rate=1.35, fout=0.08, note="a new word")

    hit(fx, "toy_robot_chirps", 785, -19, a=0.4, b=1.1, hpf=400, fout=0.15, note="the toy hums while Millennial looks at it (filler, no frame from the picture)")
    # ---------------- s8: 3 a.m. (toy chatter non-stop 883-943, rattle 899-921, turn-over 921-945, no switch 949)
    f0, f1 = EV["chatter8"]
    syn(fx, riser(0.9 + (f1 - f0) / FPS, rng(9), 200, 3000), f0, -24, "tension riser")
    syn(fx, glock_run([91, 86], 0.09, 0.4, 14, 1.2), f0, -19, "the toy's eyes glow (cold ting)")
    f = f0
    k = 0
    while f < f1 - 6:
        hit(fx, "toy_giggle_creepy", f, -10 - 0.7 * (k % 3), a=0.05 + 0.1 * k, b=1.0 + 0.1 * k, rate=[1.0, 0.93, 1.07, 0.97][k % 4], fin=0.01, fout=0.08,
            note="the toy chatters non-stop (key)")
        f += 31
        k += 1
    f0, f1 = EV["rattle8"]
    k = 0
    f = f0
    while f < f1 - 2:
        hit(fx, "plastic_parts", f, -13, a=1.0, b=1.45, anchor=1.2, rate=[1.0, 0.9, 1.1][k % 3], fout=0.06, note="the toy rattles on the shelf")
        f += 7
        k += 1
    f0, f1 = EV["turn8"]
    hit(fx, "paper_rustle", f0, -16, a=0.15, b=1.1, hpf=300, fout=0.15, note="he turns it over (blanket)")
    hit(fx, "plastic_parts", f0 + 8, -17, a=0.15, b=0.7, anchor=0.2, rate=0.85, fout=0.1, note="toy handled")
    for f in (f0 + 4, f1 - 6):
        syn(fx, heartbeat(), f, -17, "heartbeat")
    syn(fx, thump_soft(60), EV["noswitch8"], -13, "no off switch: a low bwomp")
    syn(fx, glock_run([70, 66, 62], 0.1, 0.5, 5, 0.9), EV["noswitch8"] + 3, -19, "descending despair")

    # ---------------- s9: the screwdriver, the batteries, the toy dies
    for k, f in enumerate(EV["screw9"]):
        hit(fx, "screwdriver_squeak", f, -11, a=0.2 + 0.2 * k, b=0.9 + 0.2 * k, fout=0.1, note="screwdriver squeaks on the screw (key)")
    syn(fx, pop(), EV["door9"], -11, "the battery door pops off")
    hit(fx, "plastic_parts", EV["door9"], -15, a=0.15, b=0.5, anchor=0.2, rate=1.1, fout=0.06, note="door clicks")
    f0, f1, f2 = EV["bat9"]
    syn(fx, whoosh(0.2, 500, 1800, seed=61), f0, -24, "batteries fall")
    hit(fx, "plastic_parts", f1, -11, a=1.0, b=1.45, anchor=1.2, fout=0.1, note="batteries land (key)")
    hit(fx, "plastic_parts", f2, -16, a=1.0, b=1.4, anchor=1.2, rate=1.25, fout=0.08, note="a battery bounces")
    syn(fx, power_down(), EV["down9"], -11, "the toy powers down (key)")
    syn(fx, exhale(), EV["exhale9"], -16, "relief exhale")

    # ---------------- 2015: the hoverboard
    f0, f1 = EV["ride10"]
    x = el("hoverboard_pass", trim=False)[:, ns(0.75):ns(1.55)]
    x = lp(x, 3500, 2)
    x = at_lufs(fades(loop_fill(x, ns((f1 - f0) / FPS), 0.0, 0.2), 0.3, 0.4), R(-17), "bed")
    place(fx, x, f0 / FPS)
    CUES.append((f0 / FPS, "hoverboard ride whirr (looped) -17 LU"))
    for k, f in enumerate(EV["accent10"]):
        hit(fx, "hoverboard_pass", f, -10, a=0.0, b=2.0, anchor=1.1, rate=[1.0, 1.1][k], fout=0.2, note="hoverboard whirrs past (key accent)")
    # ---------------- s11: the news, one shot
    syn(fx, news_sting(), EV["news11"], -11, "TV news sting (key)")
    place(fx, at_lufs(whoosh(0.3, 900, 3800, seed=33), R(-20)), EV["lower11"] / FPS - 0.1)
    CUES.append((EV["lower11"] / FPS, "news lower-third whoosh"))
    syn(fx, smoke_hiss(), EV["smoke11"], -13, "the hoverboard smokes (hiss)")
    syn(fx, flame_whoosh(1.0, 3), EV["flame11"], -11, "a flame whooshes up (key)")
    syn(fx, gasp(), EV["gasp11"], -17, "the family gasps (no voices: a breath-in)")
    syn(fx, stab_low(2), EV["fire_word"], -15, "shock stab on 'fire'")

    # ---------------- s12: the garage
    f0, f1 = EV["steps12"]
    hit(fx, "footsteps_concrete", f0 + 2, -9, a=0.05, b=min(1.9, (f1 - f0) / FPS + 0.3), anchor=0.2, fout=0.12, note="Dad's footsteps on concrete (key)")
    syn(fx, whoosh(0.22, 600, 2500, seed=44), EV["leave12"], -22, "the board leaves his hands")
    hit(fx, "board_clunk", EV["clunk12"], -8, a=0.0, b=1.2, anchor=0.2, fout=0.2, note="the board clunks onto the concrete (key)")
    hit(fx, "extinguisher_down", EV["ext12"], -9, a=0.0, b=1.0, fout=0.15, note="extinguisher close-up accent (key)")
    syn(fx, thump_soft(55), EV["ext12"] + 6, -17, "extinguisher: low accent")
    syn(fx, st(I.glock(I.m2f(79), 0.5, rng(2), 1.2)), EV["ext12"] + 14, -23, "sad little bell")

    # ---------------- 2026: the letter
    f = EV["dear13"]
    hit(fx, "pen_writing", f, -13, a=0.15, b=0.85, fin=0.005, fout=0.08, note="Dear (pen)")
    for f in (B["s13"] + 20, B["s13"] + 40, B["s13"] + 60):
        hit(fx, "pen_writing", f, -17, a=0.3 + (f % 5) * 0.2, b=0.9 + (f % 5) * 0.2, fin=0.01, fout=0.12, note="writing the letter")
    for nm, (f0, f1), a0 in (("PS5", EV["ps5"], 0.15), ("GTA", EV["gta"], 0.6), ("dashes", EV["dashes"], 0.3)):
        hit(fx, "pen_writing", f0, -13, a=a0, b=a0 + (f1 - f0) / FPS + 0.05, fin=0.005, fout=0.08, note=nm + " (pen)")
        syn(fx, tick(), f1, -21, nm + " appears")
    syn(fx, tablet_chime(), EV["tablet14b"], -14, "the tablet lights up")
    for k, f in enumerate((B["s14b"] + 20, B["s14b"] + 45)):
        syn(fx, glock_run([88, 91, 96], 0.09, 0.4, 20 + k, 1.2), f, -22, "dreamy sparkle over the poster-city (filler)")
    f0, f1 = EV["total15"]
    hit(fx, "pen_writing", f0, -12, a=0.2, b=0.2 + (f1 - f0) / FPS + 0.05, fin=0.005, fout=0.06, note="TOTAL (pen)")
    for (u0, u1), a0 in zip(EV["under15"], (1.5, 1.5)):
        hit(fx, "pen_writing", u0, -11, a=a0, b=a0 + (u1 - u0) / FPS + 0.05, anchor=a0 + 0.08, fin=0.003, fout=0.04, note="underline stroke")
    f0, f1 = EV["lift15"]
    syn(fx, tick(), f0, -22, "the pen lifts")
    hit(fx, "chair_creak", f0 + 3, -12, a=0.1, b=1.0, fin=0.01, fout=0.15, note="the chair creaks as he leans back (key)")
    syn(fx, cash_register(), EV["cash15"], -21, "cha-ching (the total)")
    hit(fx, "paper_rustle", EV["rustle16"], -12, a=0.2, b=0.75, fout=0.08, note="Grandpa takes the paper")
    hit(fx, "glasses_fold", EV["glasses16"], -9, a=0.15, b=0.75, anchor=0.22, fout=0.06, note="glasses off (key)")
    syn(fx, stab_low(3), EV["dun16"], -14, "twice! (dun-dun)")

    # ---------------- s17: the gift
    hit(fx, "gift_rip_lid", EV["rip17"], -9, a=0.0, b=1.05, fout=0.08, note="gift-wrap rip (key)")
    hit(fx, "paper_rustle", EV["rip17"] + 8, -15, a=0.15, b=1.0, fout=0.12, note="tissue paper")
    syn(fx, hm_accent(), EV["hm17"], -15, "Grandpa's proud 'hm' (cartoon, warm)")
    hit(fx, "potato_plop", EV["potato17"], -9, a=0.0, b=0.9, lpf=4500, fout=0.15, note="close-up on the potato (soft, warm)")
    syn(fx, thump_soft(90), EV["potato17"] + 1, -16, "warm low bump under the reveal")
    syn(fx, sad_slide(2, 0.6), EV["potato17"] + 14, -19, "Alpha's confused let-down")
    f0, f1 = EV["tail17"]
    syn(fx, glock_run([72, 76, 79, 84, 88], 0.08, 0.6, 12, 1.8), f0, -16, "the gentle Christmas sting")
    place(fx, at_lufs(sleigh(1.2, seed=9), R(-19)), (f0 + 6) / FPS)
    CUES.append(((f0 + 6) / FPS, "sleigh-bell tail to the end (loop rhyme with the first frame)"))

    music = build_music()
    music = at_lufs(music, R(-13), "int")

    # ---------------- ducking + protection
    d_fx, d_bed, d_mus = duck_env(voice, 4.0), duck_env(voice, 3.0), duck_env(voice, 6.0)
    fx_d, beds_d, mus_d = fx * d_fx, beds * d_bed, music * d_mus
    # per-layer protection first (music 10 LU, SFX 9.5, beds 12.5 -> the sum stays ~6 LU under the voice in the speech band), so a
    # loud melody note dips only the music and not the room beds; then a final pass on the sum
    mus_d = mus_d * protect(voice, mus_d, 10.0)
    fx_d = fx_d * protect(voice, fx_d, 9.5)
    beds_d = beds_d * protect(voice, beds_d, 12.5)
    g = protect(voice, fx_d + beds_d + mus_d)
    fx_d, beds_d, mus_d = fx_d * g, beds_d * g, mus_d * g
    mix = voice + fx_d + beds_d + mus_d

    # ---------------- master
    gain = dbg(TARGET - lufs(mix))
    mix *= gain
    for _ in range(4):
        mix = limiter(mix * dbg(TARGET - lufs(mix)), CEIL - 0.1)
        if abs(lufs(mix) - TARGET) < 0.05:
            break
    mix[:, -ns(0.05):] *= np.linspace(1, 0, ns(0.05))
    os.makedirs(f"{AUD}/stems", exist_ok=True)
    write_wav(f"{AUD}/mix.wav", mix)
    write_wav(f"{AUD}/sfx.wav", (fx_d + beds_d) * gain)
    write_wav(f"{AUD}/music.wav", mus_d * gain)
    write_wav(f"{AUD}/stems/voice.wav", voice * gain)
    write_wav(f"{AUD}/stems/sfx.wav", fx_d * gain)
    write_wav(f"{AUD}/stems/beds.wav", beds_d * gain)
    write_wav(f"{AUD}/stems/music.wav", mus_d * gain)
    with open(f"{AUD}/cues06.txt", "w", encoding="utf-8") as fh:
        for t, c in sorted(CUES):
            fh.write(f"{t:7.2f}s  f{int(round(t * FPS)):5d}  {c}\n")
    wm = word_margins(voice, fx_d + beds_d + mus_d)
    worst = min(wm, key=lambda q: q[3])[3]
    print("tightest words:", ", ".join(f"{q[0]['w']}@{q[0]['start']:.2f}s {q[3]:.1f}" for q in sorted(wm, key=lambda q: q[3])[:5]))
    print(f"mix {lufs(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, worst word margin {worst:.1f} LU, {len(CUES)} cues")
    # per-stem loudness (after master gain) for the report
    for nm, x in (("voice", voice * gain), ("sfx", fx_d * gain), ("beds", beds_d * gain), ("music", mus_d * gain)):
        print(f"  {nm:6s} {lufs(x):6.1f} LUFS (vs voice {lufs(x) - lufs(voice * gain):+.1f} LU)")


if __name__ == "__main__":
    main()
