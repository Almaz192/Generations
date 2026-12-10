# Video 07 "How did every generation fake being sick to skip school?" sound: voice (gain only) + key SFX (ElevenLabs
# recordings: 13 in videos/07-fake-sick/audio/el/ + reused ones from videos 03-06 and 08, see LICENSES.md there) + location
# beds + our own synthesized details (bulb hum, thermometer rise, uh-oh, cloth, sip, UI clicks/dings, AI processing, ring,
# join tone, swishes) + our own synthesized music: an original sneaky tip-toe tune (SICK below) re-dressed per era
# (hook bright pluck/glock, 1962 celesta swing, 1986 lonely music box -> synth-pop, 2001 toy keyboard, 2017 lo-fi e-piano,
# 2026 chiptune game), cut by a tape-stop at every "caught / backfired" moment, a "button" at the end that loops into the hook.
# Helpers are copied from mix08.py / mix06.py (same levels and safety pass). Every event frame comes from the dump
# `tools/audio/beats07_dump.ts` (timeline.ts beats + the act files' exported sound-event constants); where an act file does
# not export a constant yet (ax.tsx), the default below is derived from the same beats the picture uses (see EVX).
# Master -14 LUFS integrated, true peak <= -2 dBTP, exactly the video length.
#   source tools/env.sh; python tools/audio/mix07.py   -> videos/07-fake-sick/audio/{mix,sfx,music}.wav, stems/*, cues07.txt,
#                                                         stems/timeline07.csv (per-frame RMS/peak), onset check printed
import json
import os
import subprocess
import numpy as np
from scipy import signal
from dsp import kfilt, SR, TAU, ns, tt, dbg, lp, hp, bp, rng, place, read_wav, write_wav, integrated, true_peak, st, fades, widen, momentary, phase, pan
import instruments as I
from music02 import synth, chip, epiano, tape_stop, kick, hat

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")).replace("\\", "/")  # <ROOT>/Generations
VID = f"{ROOT}/videos/07-fake-sick"
AUD = f"{VID}/audio"
EL_DIRS = [f"{AUD}/el"] + [f"{ROOT}/videos/{v}/audio/el" for v in ("08-crush-date", "06-santa", "05-homework", "04-school-bans", "03-home-before-dark")]
FPS = 30
TARGET, CEIL = -14.0, -2.0
PROTECT_LU = 6.0


def beats():
    out = subprocess.run(["npx", "tsx", f"{ROOT}/tools/audio/beats07_dump.ts"], cwd=f"{ROOT}/app", capture_output=True, text=True, shell=True)
    return json.loads(out.stdout.strip().splitlines()[-1])


B = beats()
DUR = B["TOTAL"] / FPS
N = ns(DUR)
CUES = []        # (time s, text)
CHECK = []       # (name, target frame, actual landing frame (clip onset), key)
VL = -20.0       # voice loudness (set in main)
EVD = B.get("EV", {})
DEFAULTED = []


def ev(mod, key, default):
    """an event frame (or list of frames) exported by an act file; the default is derived from the beats"""
    v = EVD.get(mod, {}).get(key)
    if v is None:
        DEFAULTED.append(f"{mod}.{key}")
        return default
    return v


def R(lu):
    return VL + lu


def el(name, trim=True):
    """an ElevenLabs recording as stereo float at SR (leading silence trimmed)"""
    wav = f"{AUD}/_el_{name}.wav"
    if not os.path.exists(wav):
        mp3 = next(f"{d}/{name}.mp3" for d in EL_DIRS if os.path.exists(f"{d}/{name}.mp3"))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", wav], check=True)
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
    elif mode == "bed":                      # ungated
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


def bed(name, f0, f1, lu, fin=0.4, fout=0.4, off=0.0, lpf=None, hpf=None):
    """loop a bed from frame f0 to f1 at an integrated level (LU vs voice) with fades; returns a full-length buffer"""
    x = el(name, trim=False)
    if lpf:
        x = lp(x, lpf, 2)
    if hpf:
        x = hp(x, hpf, 2)
    x = at_lufs(x, R(lu), "bed")
    n = ns((f1 - f0) / FPS)
    y = fades(loop_fill(x, n, off), fin, fout)
    buf = np.zeros((2, N))
    place(buf, y, f0 / FPS)
    CUES.append((f0 / FPS, f"bed {name} {lu} LU -> f{f1}"))
    return buf


def onset_of(x, lo=0.0, hi=None, rel=-14.0):
    """seconds into the clip where its 5 ms RMS first rises within `rel` dB of the clip's loudest 5 ms (search window lo..hi s)"""
    m = np.abs(st(x)).max(0)
    h = ns(0.005)
    e = np.sqrt(np.convolve(m ** 2, np.ones(h) / h, "same")) + 1e-9
    a, b = ns(lo), (ns(hi) if hi is not None else len(e))
    seg = e[a:b]
    if len(seg) == 0:
        return lo
    return (a + int(np.argmax(seg > seg.max() * dbg(rel)))) / SR


def hit(buf, name, frame, lu, a=0.0, b=None, anchor=None, fin=0.004, fout=0.05, lpf=None, hpf=None, rate=1.0, note="", key=True, gain_db=0.0):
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
    x = at_lufs(x, R(lu) + gain_db)
    t = frame / FPS - (((anchor - a) / rate) if anchor is not None else 0.0)
    place(buf, x, t)
    CUES.append((t, f"{name}[{a:.2f}-{b:.2f}] {lu:+.0f}LU {note}"))
    if anchor is not None and key:
        ra = (anchor - a) / rate
        land = t + onset_of(x, max(0.0, ra - 0.12), ra + 0.12)
        CHECK.append((f"{name} {note}", frame, land * FPS, True))


def syn(buf, x, frame, lu, note="", mode="peakm", back=0.0, key=True):
    """a synthesized sound at a level vs the voice (landing `back` seconds into the sound on `frame`)"""
    x = at_lufs(x, R(lu), mode)
    t = frame / FPS - back
    place(buf, x, t)
    CUES.append((t, f"~{note} {lu:+.0f}LU"))
    if key:
        CHECK.append((f"~{note}", frame, (t + onset_of(x, max(0.0, back - 0.1), back + 0.12)) * FPS, True))


# ============================================================ own synthesized sound effects (copied / adapted from mix08)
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


def glock_run(midis, gap=0.06, vel=0.7, seed=2, dur=1.4):
    r = rng(seed)
    n = ns(gap * len(midis) + dur)
    y = np.zeros(n)
    for k, m in enumerate(midis):
        s = I.glock(I.m2f(m), vel * (0.8 + 0.2 * k / max(1, len(midis) - 1)), r, dur)
        i = ns(k * gap)
        y[i:i + len(s)] += s[: n - i]
    return widen(y, r, 10, 0.6)


def shimmer(f, up=0, seed=0, lu=-20):
    """a soft era-change shimmer: three high bells + a soft air swell"""
    notes = [m + up for m in (84, 88, 91)]
    place(FX, at_lufs(glock_run(notes, 0.07, 0.5, seed=60 + seed, dur=1.2), R(lu)), f / FPS - 0.02)
    place(FX, at_lufs(swell(0.45, seed=70 + seed), R(lu - 6)), f / FPS - 0.2)
    CUES.append((f / FPS, f"soft era shimmer {lu:+.0f}LU"))


def swell(dur=0.9, seed=3):
    r = rng(seed)
    n = ns(dur)
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    x = bp(r.standard_normal(n), 300, 3000) * env
    return widen(x * 0.6 + np.sin(TAU * 220 * np.arange(n) / SR) * env * 0.3, r, 11, 0.6)


def blip(f0=1300, f1=1700, dur=0.09, vel=1.0):
    t = np.arange(ns(dur)) / SR
    f = np.linspace(f0, f1, len(t))
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.35)) * vel
    return st(fades(y, 0.002, 0.01))


def chime(up=True):
    y = np.zeros(ns(0.7))
    for k, (f, t0) in enumerate(((1047, 0.0), (1568 if up else 784, 0.12))):
        n = ns(0.55)
        tt_ = np.arange(n) / SR
        s = (np.sin(TAU * f * tt_) + 0.25 * np.sin(TAU * 2 * f * tt_)) * np.exp(-tt_ / 0.18)
        y[ns(t0):ns(t0) + n] += s * (0.9 - 0.2 * k)
    return st(fades(y, 0.002, 0.05))


def tick():
    return blip(2400, 2600, 0.035, 0.8)


def thump_soft(f=70.0):
    n = ns(0.3)
    t = np.arange(n) / SR
    return st(fades(np.sin(TAU * f * (1 + 0.8 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.09), 0.002, 0.03))


def gasp(seed=4):
    """a short breath-in (noise swell, no voice)"""
    r = rng(seed)
    n = ns(0.5)
    u = np.arange(n) / n
    env = u ** 1.6 * np.exp(-(u * 2.2) ** 4)
    y = bp(r.standard_normal(n), 800, 4500) * env
    return widen(fades(y, 0.02, 0.08), r, 8, 0.6)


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


def power_down():
    n = ns(1.0)
    t = np.arange(n) / SR
    f = 700 * np.exp(-t / 0.28) + 40
    y = (np.sin(phase(f)) + 0.4 * np.sign(np.sin(phase(f * 1.5)))) * np.exp(-t / 0.45)
    return st(fades(lp(y, 2500, 2) * 0.6, 0.004, 0.2))


# ============================================================ video 07: own small sounds
def bulb_hum(dur, seed=7):
    """a warm bare-bulb hum (120 Hz + harmonics) with a faint buzzy shimmer; rises with its own gain curve (applied outside)"""
    r = rng(seed)
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, a in ((1, 1.0), (2, 0.55), (3, 0.35), (4, 0.18), (6, 0.08)):
        y += a * np.sin(TAU * 120 * k * t + r.uniform(0, TAU))
    buzz = bp(r.standard_normal(n), 1800, 5200) * (0.5 + 0.5 * np.sin(TAU * 120 * t)) ** 2 * 0.35
    flutter = 1 + 0.06 * np.sin(TAU * 0.7 * t) + 0.03 * np.sin(TAU * 3.1 * t)
    y = (y * 0.4 + buzz) * flutter
    return st(fades(y, 0.15, 0.2))


def thermo_rise(dur):
    """the silver line climbing: an accelerating run of tiny glass ticks that rise in pitch + a thin whistle sweep; ends with a bright ping on its last sample"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    f = 500 * (6.0 ** u)                                            # 500 -> 3000 Hz
    y = np.sin(phase(f)) * (u ** 1.3) * 0.5 * (1 + 0.15 * np.sin(TAU * 11 * t))
    r = rng(3)
    k, tk = 0, 0.0
    while tk < dur - 0.05:
        s = I.glock(I.m2f(84 + int(u[min(n - 1, ns(tk))] * 12)), 0.35, r, 0.25)
        i = ns(tk)
        y[i:i + len(s)] += s[: n - i] * 0.8
        tk += max(0.04, 0.16 * (1 - u[min(n - 1, ns(tk))]) ** 1.2 + 0.04)
        k += 1
    return widen(fades(y, 0.02, 0.12), rng(4), 8, 0.5)


def uhoh(seed=2):
    """a cartoon 'uh-oh': two quick falling plucks + a tiny gulp (no voice)"""
    r = rng(seed)
    y = np.zeros(ns(1.0))
    for t0, m in ((0.0, 67), (0.22, 62)):
        s = I.pluck(I.m2f(m), 0.8, r, dur=0.5, bright=0.4)
        i = ns(t0)
        y[i:i + len(s)] += s[: len(y) - i]
    g = gulp()[0]
    y[ns(0.52):ns(0.52) + len(g)] += g[: len(y) - ns(0.52)] * 0.8
    return st(y)


def gulp():
    n = ns(0.16)
    t = np.arange(n) / SR
    f = 320 * np.exp(-t / 0.06) + 110
    y = np.sin(phase(f)) * np.exp(-t / 0.07)
    y += hp(rng(5).standard_normal(n), 2500) * np.exp(-t / 0.004) * 0.25
    return st(fades(lp(y, 1800, 2), 0.003, 0.03))


def cloth(dur=0.5, seed=3, bright=1.0):
    """a rustle of fabric / blanket: low-passed noise in a few bursts"""
    r = rng(seed)
    n = ns(dur)
    env = np.zeros(n)
    for c in r.uniform(0.0, dur * 0.8, size=max(2, int(dur * 9))):
        i = ns(c)
        k = min(n - i, ns(r.uniform(0.04, 0.12)))
        env[i:i + k] += np.hanning(2 * k)[:k] * r.uniform(0.4, 1.0) if k > 0 else 0
    y = bp(r.standard_normal(n), 200, 2200 * bright) * env
    return widen(fades(y, 0.01, 0.1), r, 7, 0.5)


def breath_out(dur=0.55, seed=6):
    """a sigh: soft shaped noise"""
    r = rng(seed)
    n = ns(dur)
    u = np.arange(n) / n
    env = np.sin(np.pi * np.clip(u * 1.3, 0, 1)) ** 2 * (1 - 0.4 * u)
    y = bp(r.standard_normal(n), 350, 2600) * env + lp(r.standard_normal(n), 280) * env * 0.35
    return widen(fades(y, 0.04, 0.15), r, 8, 0.4)


def mug_sip(seed=2):
    """a coffee sip: a ceramic tick, then a soft slurp (swept noise with bubbles) and an 'ahh' of air"""
    r = rng(seed)
    n = ns(0.9)
    t = np.arange(n) / SR
    y = np.zeros(n)
    tk = bp(r.standard_normal(ns(0.05)), 2500, 6500) * np.exp(-np.arange(ns(0.05)) / SR / 0.01) * 0.5
    y[:len(tk)] += tk
    i0, L = ns(0.07), ns(0.4)
    u = np.arange(L) / L
    sl = np.zeros(L)
    for k in range(L // ns(0.02) + 1):
        a, b_ = k * ns(0.02), min(L, (k + 1) * ns(0.02) + ns(0.02))
        fc = 700 + 1800 * u[min(L - 1, a)]
        sl[a:b_] += bp(r.standard_normal(b_ - a), fc * 0.7, fc * 1.4) * 0.9 if b_ > a else 0
    sl *= np.sin(np.pi * u) ** 1.2 * (0.7 + 0.3 * np.sin(TAU * 17 * np.arange(L) / SR))
    y[i0:i0 + L] += sl
    ah = breath_out(0.3, seed + 1)[0] * 0.4
    y[ns(0.5):ns(0.5) + len(ah)] += ah
    return st(fades(y, 0.003, 0.12))


def spoon_tink(seed=2):
    n = ns(0.5)
    t = np.arange(n) / SR
    y = (np.sin(TAU * 3480 * t) * np.exp(-t / 0.08) + 0.5 * np.sin(TAU * 5220 * t) * np.exp(-t / 0.05) + 0.3 * np.sin(TAU * 2650 * t) * np.exp(-t / 0.1))
    return widen(fades(y, 0.0008, 0.05), rng(seed), 6, 0.4)


def clock_tick(parity=0):
    """one wall-clock tick (alternating high / low)"""
    return blip(2500 if parity == 0 else 1900, 2650 if parity == 0 else 2000, 0.03, 0.9)


def pen_click():
    """a ballpoint 'click-click' (plunger down, then lock)"""
    r = rng(9)
    y = np.zeros(ns(0.2))
    for t0, f in ((0.0, 3200), (0.075, 2400)):
        n = ns(0.03)
        tt_ = np.arange(n) / SR
        s = (np.sin(TAU * f * tt_) * 0.5 + hp(r.standard_normal(n), 3000) * 0.5) * np.exp(-tt_ / 0.006)
        y[ns(t0):ns(t0) + n] += s
    return st(fades(y, 0.0005, 0.02))


def swish(dur=0.3, seed=9, f0=900, f1=4500):
    """a fast pen-stroke / arm swish"""
    return whoosh(dur, f0, f1, seed)


def mouse_click(seed=3):
    r = rng(seed)
    y = np.zeros(ns(0.16))
    for t0, f, a in ((0.0, 2800, 1.0), (0.085, 2100, 0.6)):
        n = ns(0.02)
        tt_ = np.arange(n) / SR
        s = (np.sin(TAU * f * tt_) * 0.4 + hp(r.standard_normal(n), 2500) * 0.6) * np.exp(-tt_ / 0.004) * a
        y[ns(t0):ns(t0) + n] += s
    return st(fades(y, 0.0005, 0.02))


def thumb_swipe(seed=1):
    """a soft thumb swipe on glass: a short brushy swish + a faint tap"""
    r = rng(seed)
    n = ns(0.12)
    env = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    y = bp(r.standard_normal(n), 1500, 6500) * env * 0.7
    y[:ns(0.01)] += hp(r.standard_normal(ns(0.01)), 2000) * 0.5
    return widen(fades(y, 0.002, 0.03), r, 5, 0.4)


def ai_processing(dur=1.3, seed=5):
    """an AI 'thinking' sound: a quickening run of tiny digital blips up a pentatonic + a data-crunch noise sweep"""
    r = rng(seed)
    n = ns(dur)
    y = np.zeros(n)
    pent = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
    t0, gap, k = 0.0, 0.085, 0
    while t0 < dur - 0.06:
        m = 72 + pent[(k * 3 + int(r.integers(0, 3))) % len(pent)]
        s = blip(I.m2f(m), I.m2f(m) * 1.01, 0.05, 0.6)[0]
        i = ns(t0)
        y[i:i + len(s)] += s[: n - i]
        t0 += gap
        gap = max(0.03, gap * 0.93)
        k += 1
    u = np.arange(n) / n
    y += bp(r.standard_normal(n), 3000, 8000) * (u ** 2) * (0.5 + 0.5 * np.sign(np.sin(TAU * 40 * np.arange(n) / SR))) * 0.12
    return widen(fades(y, 0.004, 0.08), r, 7, 0.6)


def success_chime(seed=2):
    return glock_run([84, 88, 91, 96], 0.075, 0.7, seed, 1.2)


def excused_chime():
    """a bright green 'approved' ding-ding"""
    y = np.zeros(ns(1.1))
    for t0, f in ((0.0, 1319), (0.11, 1760), (0.22, 2349)):
        n = ns(0.8)
        t = np.arange(n) / SR
        s = (np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 2 * f * t)) * np.exp(-t / 0.22)
        y[ns(t0):ns(t0) + n] += s[: len(y) - ns(t0)] * 0.7
    return st(fades(y, 0.002, 0.08))


def notify_ding():
    """a clean notification ding (our own two partials)"""
    n = ns(0.9)
    t = np.arange(n) / SR
    y = (np.sin(TAU * 1568 * t) + 0.4 * np.sin(TAU * 2349 * t) + 0.15 * np.sin(TAU * 3136 * t)) * np.exp(-t / 0.28)
    return st(fades(y, 0.001, 0.1))


def phone_ring(dur=0.9):
    """a ringing 'brrr-brrr': two tones at 20 Hz amplitude modulation, two bursts, band-limited like a speaker"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = (np.sin(TAU * 440 * t) + np.sin(TAU * 480 * t)) * (0.5 + 0.5 * np.sign(np.sin(TAU * 20 * t)) * 0.8)
    gate = ((t % 0.5) < 0.38).astype(float)
    gate = np.convolve(gate, np.ones(ns(0.004)) / ns(0.004), "same")
    return st(fades(bp(y * gate, 380, 3200), 0.003, 0.03))


def join_tone():
    """a video-call 'you joined' tone: two soft rising bloops + a gentle air whoosh"""
    y = np.zeros(ns(0.7))
    for t0, f0, f1 in ((0.0, 520, 640), (0.14, 780, 960)):
        s = blip(f0, f1, 0.22, 0.8)[0]
        s = s * np.exp(-np.arange(len(s)) / SR / 0.16)
        y[ns(t0):ns(t0) + len(s)] += s
    return st(fades(y, 0.002, 0.08))


def hum_fridge(dur, seed=4):
    """a kitchen fridge: low motor hum with a slow throb"""
    r = rng(seed)
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(TAU * 58 * t) * 0.6 + np.sin(TAU * 116 * t) * 0.35 + np.sin(TAU * 174 * t) * 0.12
    y += lp(r.standard_normal(n), 400) * 0.25
    y *= 1 + 0.12 * np.sin(TAU * 0.35 * t)
    return st(fades(y, 0.3, 0.3))


def pull_air(dur, seed=8):
    """the room dropping away on a slow pull back: a soft air swell, low to mid"""
    r = rng(seed)
    n = ns(dur)
    u = np.arange(n) / n
    env = np.sin(np.pi * u ** 0.8) ** 1.5
    return widen(bp(r.standard_normal(n), 250, 2400) * env * 0.8, r, 11, 0.7)


# ============================================================ our own music (synthesized)
CH = {"C": ((36, 48), (52, 55, 60)), "F": ((41, 53), (57, 60, 65)), "G": ((43, 55), (59, 62, 67)), "Am": ((45, 57), (60, 64, 69)),
      "Em": ((40, 52), (55, 59, 64)), "Dm": ((38, 50), (53, 57, 62)), "Cm": ((36, 48), (51, 55, 60)), "Fm": ((41, 53), (56, 60, 65)),
      "Gm": ((43, 55), (58, 62, 67)), "Bb": ((34, 46), (53, 58, 62)), "Ab": ((32, 44), (51, 56, 60))}
# our own tip-toe tune "SICK DAY": a rising chromatic tiptoe, a wink, a creep back down; 16 beats (beat, midi, length in beats)
SICK = [(0, 60, 0.5), (0.5, 63, 0.5), (1, 67, 0.5), (1.5, 66, 0.5), (2, 65, 1), (3, 63, 1),
        (4, 62, 0.5), (4.5, 65, 0.5), (5, 68, 0.5), (5.5, 67, 0.5), (6, 65, 1), (7, 62, 1),
        (8, 60, 0.5), (8.5, 63, 0.5), (9, 67, 0.5), (9.5, 70, 0.5), (10, 69, 1), (11, 67, 1),
        (12, 65, 0.5), (12.5, 63, 0.5), (13, 62, 1), (14, 60, 2)]
SNEAK = ["Cm", "Fm", "G", "Cm"]
COZY = ["Cm", "Ab", "Fm", "G"]


def vox(kind, m, vel, dur, r):
    f = I.m2f(m)
    if kind == "glock":
        return st(I.glock(f, vel, r, dur=min(dur + 0.7, 1.6)))
    if kind == "celesta":
        return st(I.musicbox(f * 2, vel, r, dur=min(dur + 0.8, 1.5)))
    if kind == "vibes":
        return st(I.vibes(f, vel * 0.9, r, dur=min(dur + 0.5, 1.2), damp=dur))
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


def cozy(buf, f0, f1, bpm, tune, chords, mel="glock", comp="pluck", bass="pluck", mv=0.8, cv=0.4, bv=0.55, seed=1, mel_delay=0.0,
         comp_pat=(0, 1, 2, 1), t_off=0.0):
    """a bar-based bed from frame f0 to f1: bass on 1 + 3, 8th-note arps, melody (tune repeats every 16 beats)"""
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


def box_tune(buf, f0, f1, bpm=84, up=12, vel=0.5, tune=SICK, seed=6, slow=1.0):
    """the tune on a music box (once, or looping to f1)"""
    r = rng(seed)
    beat = 60 / bpm
    t0, t1 = f0 / FPS, f1 / FPS
    k = 0
    while t0 + k * 16 * beat < t1:
        for bt, m, d in tune:
            tb = t0 + (k * 16 + bt) * beat * slow
            if tb < t1 - 0.05:
                place(buf, st(I.musicbox(I.m2f(m + up), vel, r, dur=1.6)), tb)
        k += 1


def pad_chord(buf, notes, f0, f1, vel=0.35, warm=700.0, att=0.8, rel=1.0, seed=1):
    r = rng(seed)
    p = I.pad([I.m2f(m) for m in notes], (f1 - f0) / FPS, vel=vel, r=r, att=att, rel=rel, warm=warm)
    place(buf, p, f0 / FPS)


def drums(buf, f0, f1, bpm, vel=0.5, seed=4, kick_on=(0, 2), hats=True):
    r = rng(seed)
    beat = 60 / bpm
    t0, t1 = f0 / FPS, f1 / FPS
    b = 0
    while t0 + b * beat < t1 - 0.05:
        t = t0 + b * beat
        if b % 4 in kick_on:
            place(buf, st(kick(vel * 0.9, r=r)), t)
        if hats:
            place(buf, st(hat(vel * 0.35, r=r)), t + beat / 2)
        b += 1


# ============================================================ ducking + protection (as in mix05/08)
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


# ============================================================ event frames: from the dump (act-file exports), defaults from the beats
s_ = B
W0, W1, S0, S1 = s_["wrote"] - 8, s_["note"] - 2, s_["signed"] - 3, s_["signature"] + 2     # ax.tsx windows (pencil / pen)
EVX = dict(   # ax.tsx exports nothing yet: derived from the beats exactly as ax.tsx derives its animation
    pencil=(W0, W1), swap=(W1 + S0) >> 1, sign=(S0, S1),
    door_b4=s_["b4"] + 8, steps_b4=(s_["b4"] + 10, s_["b4"] + 21, s_["b4"] + 32), bus_brake=s_["b4"], bus_door=s_["b4"] + 6,   # ax.tsx: the bus door ramps open b4+6..b4+24, the kid walks b4+3..x1-4
    pour=(s_["x1"] + 4, s_["x1"] + 50), spoon=s_["x1"] + 54, magnet=s_["work"], page=s_["x3"] + 3, lean=s_["x3"] + 10,
)


def exv(key):
    return ev("ax", key.upper(), EVX[key])


def build_events():
    E = {}
    E["coughs"] = ev("hook", "COUGHS", [1, 17, 27, 41, 59, 77, 84])
    E["hook_cuts"] = ev("hook", "HOOK_CUTS", [s_["generation"] - 1, s_["fake"] - 1, s_["sick"] - 1, s_["skip"] - 1])
    E["bulb"] = ev("a62", "BULB_HUM_AT", s_["b1"])
    E["rise"] = ev("a62", "RISE", [s_["b2"] + 6, s_["hundred"]])
    E["uhoh"] = ev("a62", "UHOH", s_["degrees"] - 2)
    E["momcheck"] = ev("a62", "MOM_CHECK", s_["breathing"] - 2)
    E["dryer_on"] = ev("am", "DRYER_ON", s_["blasted"] - 4)
    E["dryer_off"] = ev("am", "DRYER_OFF", s_["forehead"] + 6)
    E["steps_m"] = ev("am", "STEPS", [s_["forehead"] + 4, s_["forehead"] + 9, s_["forehead"] + 14, s_["forehead"] + 18])
    E["hide"] = ev("am", "HIDE", s_["forehead"] + 8)
    E["door_m"] = ev("am", "DOOR", s_["m3"] - 4)
    E["palm"] = ev("am", "PALM", s_["felt"] - 1)
    E["flinch"] = ev("am", "FLINCH", s_["felt"] + 9)
    E["release"] = ev("am", "RELEASE", s_["stay"] + 2)
    E["sly"] = ev("am", "SLY", s_["home"] - 3)
    E["taps"] = ev("a17", "TAPS", [s_["z1"] + d for d in (8, 19, 29, 42, 51)] + [s_["z2"] + d for d in (6, 17, 30)])
    E["shrug"] = ev("a17", "SHRUG", s_["going"] - 4)
    E["okay"] = ev("a17", "OKAY", s_["okay"] - 4)
    E["sip"] = ev("a17", "SIP", s_["okay"] + 4)
    E["smug"] = ev("a17", "SMUG", s_["okay"] + 2)
    E["walk0"] = ev("a17", "WALK0", s_["okay"] + 10)
    E["steps_z"] = ev("a17", "STEPS_Z", [E["walk0"], E["walk0"] + 8])
    E["door17"] = ev("a17", "DOOR17", E["walk0"] + 13)
    g = lambda k, d: ev("a26", "SFX7D." + k, d)
    E["a_cough"] = g("cough", [s_["a1"] + 4, s_["a1"] + 16])
    E["no"] = g("momNo", s_["no"])
    E["ai_click"] = g("aiClick", s_["ai"] - 11)
    E["ai_proc"] = g("aiProcessing", [s_["voice"] - 4, s_["voice"] + 10])
    E["copied"] = g("copied", E["ai_proc"][1])
    E["ring"] = g("callRing", s_["call"])
    E["office_click"] = g("officeClick", [s_["bought"] - 3, s_["then"] - 3])
    E["excused"] = g("excusedChime", s_["bought"] + 2)
    E["ding"] = g("emailDing", s_["a4"] + 2)
    E["join_click"] = g("joinClick", s_["join"] + 8)
    E["join_tone"] = g("joinTone", s_["join"] + 11)
    E["chatter"] = g("classChatter", [E["join_tone"], B["TOTAL"]])
    E["pencil"] = exv("pencil")
    E["swap"] = exv("swap")
    E["sign"] = exv("sign")
    for k in ("door_b4", "steps_b4", "bus_brake", "bus_door", "pour", "spoon", "magnet", "page", "lean"):
        E[k] = exv(k)
    return E


E = build_events()


# ============================================================ music
def build_music():
    M = np.zeros((2, N))
    s = B
    # --- hook: bright "tip-toe" tune on glock + plucks, fast; shimmer on every era wave is in FX
    buf = np.zeros((2, N))
    cozy(buf, 0, s["b1"] + 4, 150, SICK, SNEAK, mel="glock", comp="pluck", bass="pluck", mv=0.75, cv=0.35)
    M += fades(buf, 0.005, 0.06) * 0.9
    # --- 1962: celesta swing; pace picks up as the thermometer climbs; tape-stop at the "uh-oh" (108 degrees)
    buf = np.zeros((2, N))
    cozy(buf, s["b1"], E["uhoh"] + 8, 100, SICK, SNEAK, mel="celesta", comp="pluck", bass="pluck", mv=0.85, cv=0.35)
    buf = tape_stop(buf, E["uhoh"] / FPS - 0.05, 0.5)
    M += buf
    # b3: deadpan Mom: a slow vibes walk, a low "dun" when she checks the breathing (FX)
    buf = np.zeros((2, N))
    cozy(buf, s["b3"], s["b4"] + 2, 76, SICK, ["Cm", "Cm", "Fm", "G"], mel="vibes", comp="tri", bass="pluck", mv=0.55, cv=0.22, bv=0.5, comp_pat=(0, 2, 1, 2))
    M += fades(buf, 0.01, 0.12) * 0.9
    # porch: a slow sad music box (kid trudging to the bus); the sad slide is in FX
    buf = np.zeros((2, N))
    box_tune(buf, s["b4"] + 4, s["x1"], bpm=76, up=12, vel=0.5, slow=1.0)
    M += fades(buf, 0.01, 0.2) * 0.8
    # --- 1986: an empty house: pad + lonely music box; the synth-pop tip-toe wakes up at the note; drum machine; flourish on the signature
    buf = np.zeros((2, N))
    pad_chord(buf, [48, 55, 60, 63], s["x1"] + 4, s["x2"] + 6, vel=0.22, warm=600, att=0.8, rel=0.8, seed=11)
    box_tune(buf, s["x1"] + 14, s["x2"], bpm=78, up=12, vel=0.42, seed=12)
    M += buf * 0.85
    buf = np.zeros((2, N))
    cozy(buf, s["x2"], s["m1"] + 6, 118, SICK, SNEAK, mel="glock", comp="saw", bass="saw", mv=0.8, cv=0.28, bv=0.4)
    drums(buf, s["x2"] + 8, s["m1"], 118, vel=0.42)
    place(buf, st(glock_run([72, 76, 79, 84, 88], 0.06, 0.8, 21, 1.5)), E["sign"][1] / FPS)       # the flourish lands
    M += fades(buf, 0.01, 0.12) * 0.9
    # --- 2001: toy keyboard; tension at the dryer; stops hot at the palm / flinch; worried pad; cheeky restart on "stay home"
    buf = np.zeros((2, N))
    cozy(buf, s["m1"], E["flinch"] + 5, 126, SICK, ["Cm", "Fm", "G", "Cm"], mel="chip50", comp="chip25", bass="tri", mv=0.7, cv=0.28, bv=0.5)
    buf = tape_stop(buf, E["flinch"] / FPS - 0.06, 0.4)
    M += buf * 0.9
    buf = np.zeros((2, N))
    pad_chord(buf, [51, 55, 60, 63], E["flinch"] + 8, E["sly"] + 2, vel=0.22, warm=700, att=0.3, rel=0.3, seed=13)
    cozy(buf, E["sly"], s["z1"] + 6, 132, SICK[8:], ["Cm", "G"], mel="chip50", comp="chip25", bass="tri", mv=0.7, cv=0.26, bv=0.45, seed=3)
    M += fades(buf, 0.01, 0.12) * 0.9
    # --- 2017: lo-fi e-piano, chill; a held chord when Mom says okay
    buf = np.zeros((2, N))
    cozy(buf, s["z1"], E["okay"] + 8, 82, SICK, ["Am", "F", "C", "G"], mel="epiano", comp="epiano", bass="pluck", mv=0.5, cv=0.22, bv=0.4, comp_pat=(0, 2, 1, 2),
         seed=5)
    M += fades(buf, 0.01, 0.15) * 0.85
    buf = np.zeros((2, N))
    pad_chord(buf, [45, 52, 57, 60], E["okay"] + 4, s["a1"] + 3, vel=0.26, warm=600, att=0.15, rel=0.5, seed=14)
    M += buf
    # --- 2026: sneaky chip tune; stops dead at Mom's "no"; game-ish groove while the AI works; light in the office; dread at JOIN
    buf = np.zeros((2, N))
    cozy(buf, s["a1"], E["no"] + 4, 140, SICK, ["Cm", "Fm", "G", "Cm"], mel="chip50", comp="chip25", bass="tri", mv=0.62, cv=0.24, bv=0.5, seed=7)
    buf = tape_stop(buf, E["no"] / FPS - 0.05, 0.4)
    M += buf * 0.9
    buf = np.zeros((2, N))
    cozy(buf, s["a2"], E["excused"] + 4, 140, SICK[8:], ["Cm", "Ab", "Fm", "G"], mel="chip50", comp="chip25", bass="tri", mv=0.62, cv=0.26, bv=0.5, seed=8)
    drums(buf, s["a2"] + 6, E["excused"], 140, vel=0.38)
    M += fades(buf, 0.01, 0.1) * 0.9
    buf = np.zeros((2, N))
    place(buf, st(glock_run([84, 88, 91, 96, 100], 0.05, 0.75, 31, 1.5)), E["excused"] / FPS)  # approved! (the picture's green ✓)
    pad_chord(buf, [48, 55, 60, 64, 71], E["excused"] + 2, s["a4"] + 4, vel=0.3, warm=1400, att=0.05, rel=0.3, seed=4)
    M += buf
    # a4/a5: the dread: low pad, a slow music-box tune (the loop: the same tune opens the hook); a final "button"
    buf = np.zeros((2, N))
    pad_chord(buf, [43, 50, 55, 58], E["join_tone"] + 4, B["TOTAL"], vel=0.24, warm=700, att=0.5, rel=0.3, seed=15)
    box_tune(buf, s["a5"] - 4, B["TOTAL"] - 8, bpm=84, up=12, vel=0.46, seed=16)
    M += buf * 0.85
    return M


def main():
    global VL, FX
    vw = f"{AUD}/_voice16.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{VID}/voice/voice.wav", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", vw], check=True)
    voice, sr = read_wav(vw)
    assert sr == SR, sr
    voice = st(voice)[:, :N]
    voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    VL = lufs(voice)
    print(f"voice {VL:.1f} LUFS, {DUR:.2f} s, {N} samples; events defaulted (not exported by the acts): {sorted(set(DEFAULTED))}")
    beds = np.zeros((2, N))
    fx = np.zeros((2, N))
    FX = fx
    s = B
    TOT = B["TOTAL"]

    # ---------------- beds
    beds += bed("amb_suburb_morning", 0, s["b1"] + 8, -21, fin=0.05, fout=0.3, lpf=2500, off=2.0)         # hook: a window open, birds
    beds += bed("amb_bedroom98", 0, s["b4"] + 4, -18, fin=0.05, fout=0.3, lpf=3500, off=3.0)                 # 1962/hook room tone (muffled)
    beds += bed("amb_suburb_morning", s["b4"] - 4, s["x1"] + 8, -13, fin=0.3, fout=0.3, off=8.0)             # 1962 porch: street + birds
    beds += bed("amb_kitchen62", s["x1"] - 4, s["m1"] + 6, -15, fin=0.3, fout=0.3, off=3.0)                  # 1986 kitchen
    beds += bed("amb_bedroom98", s["m1"] - 4, s["z1"] + 4, -14, fin=0.3, fout=0.3, off=1.0)                  # 2001 room
    beds += bed("amb_bedroom98", s["z1"] - 4, s["a1"] + 6, -17, fin=0.3, fout=0.3, off=9.0, lpf=3000)        # 2017 room (a phone-lit night)
    beds += bed("amb_bedroom26", s["a1"] - 2, s["a3"] + 4, -16, fin=0.3, fout=0.3, off=2.0)                  # 2026 room
    beds += bed("amb_office", s["a3"] - 3, s["a4"] + 6, -12, fin=0.12, fout=0.2, off=6.0)                    # the school office
    beds += bed("amb_bedroom26", s["a4"], TOT, -17, fin=0.2, fout=0.05, off=11.0)                            # back at his room
    # synthesized beds: the bare-bulb hum (swells to the 108 degrees, dims in the 1962 b3 shot) and the fridge hum + wall clock of the empty 1986 kitchen
    f0, f1 = E["bulb"], s["b4"] - 2
    hum = bulb_hum((f1 - f0) / FPS)
    u = np.arange(hum.shape[1]) / hum.shape[1]
    peak = (E["rise"][1] - f0) / (f1 - f0)
    curve = np.interp(u, [0, 0.05, peak, min(0.99, peak + 0.12), 1.0], [0.35, 0.5, 1.0, 0.55, 0.45])
    place(beds, at_lufs(hum, R(-21), "bed") * curve, f0 / FPS)
    CUES.append((f0 / FPS, f"bulb hum (swells to f{E['rise'][1]}) -> f{f1}"))
    f0, f1 = s["x1"] - 2, s["m1"] + 2
    place(beds, at_lufs(fades(hum_fridge((f1 - f0) / FPS), 0.3, 0.3), R(-26), "bed"), f0 / FPS)
    CUES.append((f0 / FPS, f"fridge hum 1986 -> f{f1}"))
    # the wall clock ticks in the empty house (tick / tock every second) until the signature
    k = 0
    ft = s["x1"] + 6
    while ft < s["m1"] - 6:
        place(beds, at_lufs(clock_tick(k % 2), R(-30)), ft / FPS)
        ft += 15
        k += 1
    CUES.append((s["x1"] / FPS, "wall clock tick-tock every second (1986)"))

    # ---------------- hook: seven fake coughs (ElevenLabs child coughs, one slice per beat), an air shimmer on every era wave
    # slices (file, onset, end): cough_kid onsets 2.02 / 2.59 / 3.16; cough_boy 0.0 / 1.16 / 2.32 / 2.73 / 3.38
    SL = [("cough_boy", 0.0, 0.40), ("cough_kid", 2.02, 2.50), ("cough_kid", 2.59, 3.05), ("cough_boy", 1.16, 1.60), ("cough_kid", 3.16, 3.60),
          ("cough_boy", 2.32, 2.70), ("cough_boy", 2.73, 3.30)]
    LUC = [-4, -4, -4, -4, -4, -2, -1]          # Alpha's cough is the biggest
    for k, f in enumerate(E["coughs"]):
        nm, a, b = SL[k % len(SL)]
        hit(fx, nm, f, LUC[k % len(LUC)], a=max(0.0, a - 0.03), b=b, anchor=a, fin=0.003, fout=0.08, note=f"fake cough {k + 1} (hook)")
    for k, f in enumerate(E["hook_cuts"]):
        place(fx, at_lufs(whoosh(0.3, 500, 3400, seed=30 + k), R(-17)), f / FPS - 0.2)
        shimmer(f + 1, up=[0, 2, 5, 7][k % 4], seed=k, lu=-15)
    # era changes into the acts: a soft shimmer
    for k, key in enumerate(("x1", "m1", "z1", "a1")):
        shimmer(B[key] + 1, seed=10 + k, lu=-13)
    shimmer(s["b1"] + 1, up=-2, seed=9, lu=-14)

    # ---------------- 1962: the bulb, the thermometer, the breath check, the porch, the bus
    for k, d in enumerate((14, 40, 70, 112)):         # heat-ticks of the glass against the warm bulb
        syn(fx, spoon_tink(3 + k), s["b1"] + d, -22 + 2 * min(k, 2), "glass tick against the bulb", key=False)
    f0, f1 = E["rise"]
    syn(fx, thermo_rise((f1 - f0) / FPS - 0.06), f0, -10, "the silver line climbs (rise)", key=False)
    syn(fx, glock_run([96, 100], 0.07, 0.8, 41, 0.45), f1, -7, "top of the thermometer: ping at 108")
    syn(fx, uhoh(), E["uhoh"], -7, "uh-oh (falling plucks + gulp)")
    syn(fx, whoosh(0.35, 400, 1800, seed=44), s["b3"] + 3, -22, "Mom bends in (air)", back=0.2, key=False)
    syn(fx, cloth(0.35, 12, 0.8), s["b3"] + 4, -20, "Mom's cardigan at the bedside", key=False)
    syn(fx, gasp(6), E["momcheck"] - 3, -14, "Mom's hand under his nose: a held breath", key=False)
    syn(fx, stab_low(), E["momcheck"] + 2, -11, "the dread: he freezes (dun-dun)")
    syn(fx, gulp(), E["momcheck"] + 10, -16, "he gulps")
    hit(fx, "bus_stop", E["bus_brake"], -12, a=1.2, b=3.0, anchor=1.5, fin=0.05, fout=0.5, note="the school bus brakes at the curb (key)", key=False)
    hit(fx, "bus_stop", E["bus_door"], -12, a=8.3, b=9.5, anchor=8.5, fin=0.02, fout=0.2, note="the bus door hisses open", key=False)
    hit(fx, "screen_door", E["door_b4"], -8, a=5.3, b=6.6, anchor=5.67, fin=0.01, fout=0.25, note="the porch screen door slaps shut (key)")
    for k, f in enumerate(E["steps_b4"]):
        a = (0.2, 0.98, 1.7)[k % 3]
        hit(fx, "footsteps_concrete", f, -14, a=a - 0.04, b=a + 0.3, anchor=a, rate=0.92, fout=0.08, hpf=120, note="a porch step, trudging")
    syn(fx, sad_slide(1, 0.7), s["school2"] + 6, -10, "sent to school: a gentle sad let-down")
    CUES.append((0, "(music: 1962 celesta swing, tape-stop on the uh-oh, deadpan vibes for Mom, sad music box on the porch)"))

    # ---------------- 1986: the empty kitchen, the note, the forged signature, the practice page
    hit(fx, "car_backout", s["x1"] + 1, -24, a=5.8, b=11.0, fin=0.4, fout=1.2, lpf=1600, note="parents' car, far away, gone (before 'work')", key=False)
    f0, f1 = E["pour"]
    hit(fx, "cereal_crunch", f0, -9, a=0.5, b=1.45, rate=max(0.6, 0.95 / ((f1 - f0) / FPS)), fout=0.1, note="cereal pours into the bowl", key=False)
    syn(fx, spoon_tink(2), E["spoon"], -15, "spoon in the bowl")
    syn(fx, st(tick()[0] * 0.8), E["magnet"] - 2, -20, "note magnet", key=False)
    hit(fx, "paper_rustle", E["magnet"], -22, a=0.2, b=0.7, fout=0.1, note="the note on the fridge", key=False)
    f0, f1 = E["pencil"]
    hit(fx, "pencil_writing", f0, -11, a=0.5, b=0.5 + (f1 - f0) / FPS, fin=0.02, fout=0.1, note="she writes the sick note (pencil)", key=False)
    syn(fx, pen_click(), E["swap"], -12, "she swaps to the pen: click-click")
    f0, f1 = E["sign"]
    hit(fx, "pen_writing", f0, -9, a=0.12, b=0.12 + (f1 - f0) / FPS, fin=0.02, fout=0.1, note="she signs 'Mom'", key=False)
    syn(fx, swish(0.28, 12), f1, -8, "the grown-up signature flourish: swish", back=0.14, key=False)
    hit(fx, "pages_flip_thud", E["page"], -14, a=0.8, b=1.7, anchor=0.86, fout=0.12, note="the practice page is turned toward us (page flip)", key=False)
    hit(fx, "paper_rustle", E["page"] + 12, -19, a=0.15, b=0.9, fout=0.1, note="the page settles", key=False)
    hit(fx, "chair_creak", E["lean"], -10, a=0.1, b=1.0, anchor=0.25, fout=0.15, note="she leans back in the chair (proud)")

    # ---------------- 2001: Mom in the hall, the dryer, footsteps, hiding, the creak, the palm, the hot flinch, the sly smile
    # m1: Mom is out in the hall, coming: a slow pair of footsteps + the mug and thermometer clinking in her hand
    for k, d in enumerate((16, 34)):
        a = (4.09, 4.49)[k]
        hit(fx, "door_creak_steps", s["m1"] + d, -19, a=a - 0.03, b=a + 0.25, anchor=a, fout=0.08, hpf=100, lpf=3000, note="Mom's slow steps in the hall (far)", key=False)
    syn(fx, spoon_tink(5), s["m1"] + 26, -21, "the thermometer taps the mug in Mom's hand", key=False)
    D0, D1 = E["dryer_on"], E["dryer_off"]
    x = el("hair_dryer", trim=False)
    CLICK = 4.14 - 3.80                                             # the switch-off click sits 0.34 s into x[3.80:]
    seg_on = x[:, ns(0.0):ns(0.0) + ns((D1 - D0) / FPS - CLICK + 0.08)]
    if seg_on.shape[1] < ns((D1 - D0) / FPS - CLICK + 0.08):       # a longer run than the recording's first seconds: loop the steady part
        need = ns((D1 - D0) / FPS - CLICK + 0.08) - seg_on.shape[1]
        seg_on = np.concatenate([seg_on, loop_fill(x[:, ns(1.2):ns(3.7)], need + ns(0.1), 0.0, 0.1)[:, :need]], axis=1)
    seg_on = fades(seg_on, 0.01, 0.08)
    seg_off = fades(x[:, ns(3.80):ns(5.2)], 0.08, 0.3)
    sc = dbg(R(-9) - lufs(np.pad(st(np.concatenate([seg_on[:, :ns(1.0)], seg_off], axis=1)), ((0, 0), (0, ns(0.5))))))
    place(fx, seg_on * sc, D0 / FPS)
    place(fx, seg_off * sc, D1 / FPS - CLICK)
    CHECK.append(("hair dryer switches off (click)", D1, D1, True))
    CUES.append((D0 / FPS, f"hair_dryer on f{D0} -> off f{D1} (key)"))
    for k, f in enumerate(E["steps_m"]):
        a = (4.09, 4.49, 4.71, 5.17)[k % 4]
        hit(fx, "door_creak_steps", f, -11, a=a - 0.03, b=a + 0.22, anchor=a, fout=0.07, hpf=100, note="Mom's hurried footsteps in the hall")
    syn(fx, cloth(0.35, 5), E["hide"], -12, "he shoves the dryer under the blanket", key=False)
    syn(fx, thump_soft(90), E["hide"] + 3, -11, "the dryer thuds into the bed")
    hit(fx, "door_creak_steps", E["door_m"], -11, a=0.1, b=1.7, anchor=0.26, fin=0.02, fout=0.25, note="the door creaks open (key)")
    syn(fx, st(lp(thump_soft(160)[0], 500, 2)), E["palm"], -10, "her palm lands on his forehead")
    syn(fx, gasp(8), E["flinch"] - 3, -12, "Mom flinches: hot!", key=False)
    syn(fx, blip(1000, 1700, 0.13, 0.8), E["flinch"], -11, "'eep': a tiny cartoon yelp (not a voice)")
    syn(fx, cloth(0.3, 8, 0.7), E["release"], -18, "her hand lifts", key=False)
    syn(fx, glock_run([88, 93], 0.1, 0.6, 51, 1.2), E["sly"], -12, "his tiny sly smile: a wink ting")

    # ---------------- 2017: phone swipes, shrug, mug, steps
    for k, d in enumerate((7, 22)):          # z3: the awkward beat: the wall clock ticks while Mom looks at her
        syn(fx, clock_tick(k % 2), s["z3"] + d, -20, "an awkward tick-tock", key=False)
    for k, f in enumerate(E["taps"]):
        syn(fx, thumb_swipe(k + 1), f, -13, "phone swipe", key=False)
        if k % 3 == 2:
            syn(fx, st(tick()[0] * 0.5), f + 4, -22, "a tap on the screen", key=False)
    syn(fx, breath_out(0.5, 3), E["shrug"] - 2, -13, "'don't feel like it' shrug: a sigh", key=False)
    syn(fx, cloth(0.35, 14, 0.8), E["shrug"], -16, "she shrugs (duvet)", key=False)
    syn(fx, cloth(0.3, 17, 0.7), E["okay"], -15, "Mom's shrug (cardigan)", key=False)
    syn(fx, mug_sip(), E["sip"], -9, "Mom sips her coffee")
    for k, f in enumerate(E["steps_z"]):
        a = (0.2, 0.98, 1.7)[k % 3]
        hit(fx, "footsteps_concrete", f, -17, a=a - 0.04, b=a + 0.3, anchor=a, rate=0.9, fout=0.08, hpf=120, lpf=2400, note="Mom walks off (wood floor)")
    syn(fx, thump_soft(110), E["door17"], -19, "the door settles", key=False)

    # ---------------- 2026: coughs, Mom says no, the AI, the call, the office, the email, JOIN, class
    for k, f in enumerate(E["a_cough"]):
        nm, a, b = [("cough_boy", 2.32, 2.70), ("cough_kid", 3.16, 3.60)][k % 2]
        hit(fx, nm, f, -3, a=max(0.0, a - 0.03), b=b, anchor=a, fin=0.003, fout=0.08, note=f"Alpha's theatrical cough {k + 1}")
    syn(fx, cloth(0.3, 21, 1.0), E["no"] - 2, -17, "Mom shakes her head (hair + arms)", key=False)
    syn(fx, sad_slide(2, 0.6), E["no"] + 3, -9, "his face drops: a small let-down")
    syn(fx, mouse_click(5), E["ai_click"], -9, "he clicks the MIMIC app")
    syn(fx, glock_run([79, 84, 88], 0.06, 0.5, 45, 1.0), E["ai_click"] + 4, -16, "the app opens: little sparkle")
    f0, f1 = E["ai_proc"]
    syn(fx, ai_processing(max(0.5, (f1 - f0) / FPS - 0.12), 6), f0, -9, "AI processing (copying her voice)", key=False)
    syn(fx, success_chime(), E["copied"], -6, "VOICE COPIED: success chime")
    syn(fx, phone_ring(0.95), E["ring"], -8, "the call rings (school office)")
    c0, c1 = E["office_click"]
    syn(fx, mouse_click(7), c0, -8, "the secretary clicks")
    syn(fx, excused_chime(), E["excused"], -6, "EXCUSED: approved ding-ding")
    syn(fx, mouse_click(9), c1, -8, "she clicks again: CLASS LINK SENT")
    syn(fx, notify_ding(), E["ding"], -5, "NEW EMAIL: notification ding")
    syn(fx, mouse_click(11), E["join_click"], -7, "he clicks JOIN CLASS")
    syn(fx, join_tone(), E["join_tone"], -6, "video-call join tone")
    f0, f1 = E["chatter"]
    hit(fx, "class_call", f0, -10, a=1.3, b=1.3 + (f1 - f0) / FPS + 0.3, fin=0.08, fout=0.35, note="the class on his Chromebook speaker: chatter + the teacher", key=False)
    syn(fx, sad_slide(3, 0.8), E["join_tone"] + 12, -5, "his face falls: dead inside (wah-wah)")
    pl = s["pajamas"] - 30
    syn(fx, pull_air((TOT - 2 - pl) / FPS), pl, -19, "the slow pull back into the hook framing", key=False)
    syn(fx, st(breath_out(0.6, 9)[0] * 0.7), s["pajamas"] + 2, -14, "a weak sigh in pajamas", key=False)
    syn(fx, glock_run([72, 76, 79, 84], 0.09, 0.55, 61, 1.4), TOT - 14, -10, "the button: the tune's last notes (loops into the hook)")

    music = build_music()
    music = at_lufs(music, R(-9), "int")

    d_fx, d_bed, d_mus = duck_env(voice, 4.0), duck_env(voice, 3.0), duck_env(voice, 6.0)
    fx_d, beds_d, mus_d = fx * d_fx, beds * d_bed, music * d_mus
    mus_d = mus_d * protect(voice, mus_d, 8.5)
    fx_d = fx_d * protect(voice, fx_d, 8.0)
    beds_d = beds_d * protect(voice, beds_d, 11.0)
    g = protect(voice, fx_d + beds_d + mus_d)
    fx_d, beds_d, mus_d = fx_d * g, beds_d * g, mus_d * g
    mix = voice + fx_d + beds_d + mus_d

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
    stems = {"voice": voice * gain, "sfx": fx_d * gain, "beds": beds_d * gain, "music": mus_d * gain}
    for nm, x in stems.items():
        write_wav(f"{AUD}/stems/{nm}.wav", x)
    with open(f"{AUD}/cues07.txt", "w", encoding="utf-8") as fh:
        for t, c in sorted(CUES):
            fh.write(f"{t:7.2f}s  f{int(round(t * FPS)):5d}  {c}\n")

    # ---------------- checks: loudness, margins, per-frame RMS / peak timeline, key-event onsets within 2 frames of the picture
    wm = word_margins(voice, fx_d + beds_d + mus_d)
    worst = min(wm, key=lambda q: q[3])[3]
    print("tightest words:", ", ".join(f"{q[0]['w']}@{q[0]['start']:.2f}s {q[3]:.1f}" for q in sorted(wm, key=lambda q: q[3])[:5]))
    print(f"mix {lufs(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, sample peak {20 * np.log10(np.abs(mix).max()):.2f} dBFS, worst word margin {worst:.1f} LU, {len(CUES)} cues")
    for nm, x in stems.items():
        print(f"  {nm:6s} {lufs(x):6.1f} LUFS (vs voice {lufs(x) - lufs(stems['voice']):+.1f} LU)")
    nf = B["TOTAL"]
    h = SR // FPS
    rows = []
    for f in range(nf):
        a, b = f * h, min(N, (f + 1) * h)
        r = [f]
        for x in [mix] + list(stems.values()):
            seg = x[:, a:b]
            r += [20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9), 20 * np.log10(np.abs(seg).max() + 1e-9)]
        rows.append(r)
    with open(f"{AUD}/stems/timeline07.csv", "w", encoding="utf-8") as fh:
        fh.write("frame,mix_rms,mix_peak,voice_rms,voice_peak,sfx_rms,sfx_peak,beds_rms,beds_peak,music_rms,music_peak\n")
        for r in rows:
            fh.write(",".join(str(r[0]) if i == 0 else f"{v:.1f}" for i, v in enumerate(r)) + "\n")
    # silence check: a frame where the whole mix is under -50 dBFS RMS
    quiet = [r[0] for r in rows if r[1] < -50 and r[0] < nf - 3]
    print(f"frames with the mix under -50 dBFS RMS: {len(quiet)} {quiet[:10]}")
    # key events: the clip-level onset lands within 2 frames of its picture frame
    bad = [(n_, tf, lf) for n_, tf, lf, k in CHECK if k and abs(lf - tf) > 2.0]
    print(f"key-event onset check: {len(CHECK)} events, {len(bad)} off by > 2 frames")
    for n_, tf, lf in bad:
        print(f"   OFF {n_}: picture f{tf}, sound lands f{lf:.1f} ({lf - tf:+.1f})")
    # and in the placed (pre-duck) SFX track: an attack (>= +6 dB over the 4 frames before) must be inside f-2..f+2 of each key event
    fxm = np.abs(fx).max(0)
    hh = ns(0.005)
    env = 20 * np.log10(np.sqrt(np.convolve(fxm ** 2, np.ones(hh) / hh, "same")) + 1e-9)
    fr = lambda f: int(round(f / FPS * SR))
    miss = []
    for n_, tf, lf, k in CHECK:
        pre = np.median(env[fr(tf - 8):fr(tf - 3)]) if fr(tf - 3) > fr(tf - 8) else -90
        win = env[fr(tf - 2):fr(tf + 2.5)]
        if len(win) and win.max() < pre + 6.0:
            miss.append((n_, tf, win.max() - pre))
    print(f"attack-in-window check on the SFX track: {len(CHECK) - len(miss)}/{len(CHECK)} key events have a clear attack within f-2..f+2")
    for n_, tf, d in miss:
        print(f"   (no clear attack: masked by a neighbouring sound?) {n_} f{tf}: +{d:.1f} dB over the pre-roll")

if __name__ == "__main__":
    main()
