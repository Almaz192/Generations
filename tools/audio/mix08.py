# Video 08 "How did every generation ask their crush out?" sound: voice (gain only) + key SFX (ElevenLabs recordings:
# 5 new in videos/08-crush-date/audio/el/ + reused ones from videos 03-07, see LICENSES.md there) + location beds + our own
# synthesized details (whooshes, blips, pings, dial tone, power-down, sparkles) + our own synthesized music: an original
# "crush" tune (CRUSH below) re-dressed per era (1962 celesta doo-wop, 1986 synth-pop, 2002 toy keyboard, 2017 lo-fi
# e-piano, 2026 chiptune game, final music box), cut by a tape-stop at every "parent ruins it" moment.
# Helpers are copied from mix06.py (same levels and safety pass). Events sit on the word beats of
# app/src/videos/gen08/timeline.ts until the picture agents report exact frames (EV below).
# Master -14 LUFS integrated, true peak <= -2 dBTP, exactly the video length.
#   source tools/env.sh; python tools/audio/mix08.py   -> videos/08-crush-date/audio/{mix,sfx,music}.wav, stems/*, cues08.txt
import json
import os
import subprocess
import numpy as np
from scipy import signal
from dsp import kfilt, SR, TAU, ns, tt, dbg, lp, hp, bp, rng, place, read_wav, write_wav, integrated, true_peak, st, fades, widen, momentary, phase, pan
import instruments as I
from music02 import synth, chip, epiano, tape_stop, riser, kick, hat, shaker, clap

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")).replace("\\", "/")  # <ROOT>/Generations
VID = f"{ROOT}/videos/08-crush-date"
AUD = f"{VID}/audio"
EL_DIRS = [f"{AUD}/el"] + [f"{ROOT}/videos/{v}/audio/el" for v in ("07-fake-sick", "06-santa", "05-homework", "04-school-bans", "03-home-before-dark")]
FPS = 30
TARGET, CEIL = -14.0, -2.0
PROTECT_LU = 6.0


def beats():
    out = subprocess.run(["npx", "tsx", f"{ROOT}/tools/audio/beats08_dump.ts"], cwd=f"{ROOT}/app", capture_output=True, text=True, shell=True)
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
    """a soft era-change shimmer: three high bells + a soft air swell (no sleigh bells in video 08), no flash"""
    notes = [m + up for m in (84, 88, 91)]
    place(FX, at_lufs(glock_run(notes, 0.07, 0.5, seed=60 + seed, dur=1.2), R(lu)), f / FPS - 0.02)
    place(FX, at_lufs(swell(0.45, seed=70 + seed), R(lu - 6)), f / FPS - 0.2)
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




# ============================================================ video 08: own small sounds
def dial_tone(dur=0.8):
    """US dial tone (350 + 440 Hz) through a handset, after a pick-up click"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = (np.sin(TAU * 350 * t) + np.sin(TAU * 440 * t)) * 0.25
    y = bp(y, 300, 3400)
    r = rng(4)
    c = hp(r.standard_normal(ns(0.03)), 1500) * np.exp(-np.arange(ns(0.03)) / SR / 0.006)
    y[:len(c)] += c * 0.9
    return st(fades(y, 0.001, 0.08))


def disconnect():
    """the line dies: a falling bleep pair + crackle"""
    y = np.concatenate([blip(950, 700, 0.18, 0.9)[0], np.zeros(ns(0.05)), blip(700, 420, 0.3, 0.9)[0]])
    r = rng(12)
    y = y + hp(r.standard_normal(len(y)), 3000) * np.exp(-np.arange(len(y)) / SR / 0.1) * 0.15
    return st(y)


def send_swoosh(seed=7):
    return whoosh(0.28, 900, 4200, seed=seed)


def ping(up=True):
    """our own message ping (not any real app's)"""
    return chime(up)


def seen_tick():
    return st(blip(1800, 1800, 0.05, 0.5)[0])


def clock_whirr(dur=1.1):
    """a clock's hands spinning: fast ticks accelerating into a whirr"""
    y = np.zeros(ns(dur))
    t = 0.0
    gap = 0.09
    while t < dur - 0.03:
        s = blip(2600, 2800, 0.02, 0.6)[0]
        i = ns(t)
        y[i:i + len(s)] += s[: len(y) - i]
        t += gap
        gap = max(0.025, gap * 0.9)
    return st(fades(y, 0.002, 0.1))


def heart_pops(n=5, seed=3):
    r = rng(seed)
    y = np.zeros((2, ns(0.12 * n + 0.6)))
    for k in range(n):
        s = pan(blip(900 + 120 * k, 1500 + 150 * k, 0.08, 0.7)[0], r.uniform(-0.6, 0.6))
        place(y, s, k * 0.12)
    return y


def fanfare_win(seed=2):
    """a short game-win fanfare (chip + glock), own"""
    r = rng(seed)
    y = np.zeros((2, ns(1.6)))
    for k, m in enumerate([72, 76, 79, 84]):
        place(y, st(chip(I.m2f(m), 0.1 if k < 3 else 0.5, duty=0.25, vel=0.45, rel=0.15)), k * 0.09)
    place(y, glock_run([84, 88, 91, 96], 0.06, 0.7, seed=seed, dur=1.2), 0.27)
    return y


# ============================================================ our own music: the "crush" tune (original), 16 beats
CRUSH = [(0, 64, 1), (1, 67, 1), (2, 69, 1), (3, 67, 1), (4, 64, 1.5), (5.5, 62, 0.5), (6, 60, 2),
         (8, 62, 1), (9, 64, 1), (10, 67, 1), (11, 64, 1), (12, 62, 1), (13, 60, 1), (14, 62, 2)]
DOOWOP = ["C", "Am", "F", "G"]


def music_box_tune(buf, f0, f1, bpm=84, up=12, vel=0.5):
    r = rng(6)
    beat = 60 / bpm
    t0, t1 = f0 / FPS, f1 / FPS
    for bt, m, d in CRUSH:
        tb = t0 + bt * beat
        if tb < t1:
            place(buf, st(I.musicbox(I.m2f(m + up), vel, r, dur=1.6)), tb)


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


def build_music():
    r = rng(11)
    M = np.zeros((2, N))
    s = B
    # --- hook: bright pluck + glock "crush" tune, fast
    buf = np.zeros((2, N))
    cozy(buf, 0, s["s2"], 150, CRUSH, ["C", "C", "F", "G"], mel="glock", comp="pluck", bass="pluck", bells=0.0, mv=0.75, cv=0.35)
    M += fades(buf, 0.005, 0.05) * 0.9
    # --- 1962: doo-wop I-vi-IV-V on celesta + plucks; tape-stops when her dad opens the door
    buf = np.zeros((2, N))
    cozy(buf, s["s2"], EV["door3"] + 6, 104, CRUSH, DOOWOP, mel="celesta", comp="pluck", bass="pluck", bells=0.0, mv=0.85, cv=0.35)
    buf = tape_stop(buf, EV["door3"] / FPS - 0.1, 0.5)
    M += buf
    # s4: no tune, only the TV game; a sad slide when she waves unseen (below in FX)
    # --- 1986: synth-pop saw arps + drum machine; tape-stop on the snatch
    buf = np.zeros((2, N))
    cozy(buf, s["s5"], EV["snatch6"] + 6, 120, CRUSH, DOOWOP, mel="glock", comp="saw", bass="saw", bells=0.0, mv=0.8, cv=0.28, bv=0.4)
    drums(buf, s["s5"], EV["snatch6"], 120, vel=0.45)
    buf = tape_stop(buf, EV["snatch6"] / FPS - 0.12, 0.45)
    M += buf
    # --- 2002: toy keyboard (square waves); dies with the internet
    buf = np.zeros((2, N))
    cozy(buf, s["s7"], EV["died9"] + 6, 126, CRUSH, ["C", "F", "G", "C"], mel="chip50", comp="chip25", bass="tri", bells=0.0, mv=0.7, cv=0.28, bv=0.5)
    buf = tape_stop(buf, EV["died9"] / FPS - 0.05, 0.6)
    M += buf * 0.9
    # --- 2017: lo-fi e-piano at night, thinning out while she waits; cut on "lol"
    buf = np.zeros((2, N))
    cozy(buf, s["s10"], s["s11"] + 10, 80, CRUSH, ["Am", "F", "C", "G"], mel="epiano", comp="epiano", bass="pluck", bells=0.0, mv=0.5, cv=0.22, bv=0.4,
         comp_pat=(0, 2, 1, 2))
    pad_chord(buf, [45, 52, 57, 60], s["s11"], EV["lol12"] - 4, vel=0.28, warm=600, seed=3)
    M += fades(buf, 0.01, 0.1) * 0.85
    # --- 2026: chiptune game loop; drops out after SEND (the wait), returns big on "it worked"
    buf = np.zeros((2, N))
    cozy(buf, s["s13"], EV["send14b"] + 4, 140, CRUSH, ["C", "Am", "F", "G"], mel="chip50", comp="chip25", bass="tri", bells=0.0, mv=0.65, cv=0.25, bv=0.5)
    drums(buf, s["s13"], EV["send14b"], 140, vel=0.4)
    M += fades(buf, 0.01, 0.15) * 0.9
    buf = np.zeros((2, N))
    pad_chord(buf, [48, 55, 60, 64, 71], EV["worked15"], s["s16"] + 8, vel=0.4, warm=1400, att=0.05, rel=0.6, seed=4)
    cozy(buf, EV["worked15"] + 6, s["s16"] + 4, 140, CRUSH[6:], ["C", "F"], mel="chip50", comp="chip25", bass="tri", bells=0.0, mv=0.7, cv=0.28, bv=0.5)
    M += buf
    # --- final: the tune on a slow music box (rhymes with the hook -> loop) + a soft pad
    buf = np.zeros((2, N))
    music_box_tune(buf, s["s16"] + 6, B["TOTAL"], bpm=96)
    pad_chord(buf, [48, 55, 60, 64], s["s16"], B["TOTAL"], vel=0.22, warm=800, att=0.6, rel=0.3, seed=7)
    M += buf * 0.8
    return M


# ============================================================ event frames (defaults on word beats; the picture replaces them)
s_ = B
EV = dict(
    pull1=(2, 26), wave1=(24, 38, 52, 66),
    steps2=tuple(range(s_["s2"] + 8, s_["s3"] - 4, 13)),
    climb3=(s_["s3"] + 4, s_["s3"] + 18), knock3=s_["knocked"] + 8, door3=s_["dad"] + 5,
    tv4=(s_["s4"], s_["s5"]), clock4=(s_["hour"] - 18, s_["hour"] + 8), wave4=s_["saw"] + 16,
    write5=(s_["s5"] + 6, s_["passed"] + 2), fold5=s_["passed"] + 4, pass5=(s_["note"] - 2, s_["note"] + 9, s_["klass"] + 8),
    unfold5b=s_["s5b"] + 3, check5b=s_["check"] + 4,
    snatch6=s_["caught"] - 2, read6=s_["read1"] + 2, laugh6=s_["whole"] + 2,
    type7=(s_["aim"] - 20, s_["computer"] - 2), modem8=(s_["s8"] + 2, s_["s9"] + 4),
    pickup9=s_["mom2"] + 6, died9=s_["died"] + 10,
    type10=(s_["dms"] - 4, s_["hey"] - 4), send10=s_["hey"] + 3, seen11=s_["s11"] + 8,
    days11=(s_["read"] + 6, s_["three"] + 4, s_["days"] + 6, s_["days"] + 14), ping12=s_["replied"] + 10, lol12=s_["lol"],
    gift13=s_["gifted"] + 4, pet13=s_["pet"] + 2,
    type14=((s_["typed"] + 14, s_["skibidi"] + 18), (s_["stop"], s_["heart"] + 8)), line14=(s_["skibidi"] + 20, s_["heart"] + 10),
    type14b=(s_["s14b"] + 2, s_["sigma"]), send14b=s_["sigma"] + 6, beat15=(s_["somehow"] + 2, s_["somehow"] + 16),
    worked15=s_["worked"] + 5, yes15=s_["worked"] + 13,
    taps16=(s_["s16"] + 16, s_["s16"] + 30, s_["figure"] - 6), hm16=s_["figure"] + 2, end16=s_["means"] + 12,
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
    s = B

    # ---------------- beds
    beds += bed("amb_suburb_morning", 0, s["s2"] + 3, -21, fin=0.05, fout=0.2, lpf=2500, off=4.0)   # hook: the living room, a window open
    beds += bed("amb_suburb_sunset", s["s2"], s["s3"] + 2, -13, fin=0.2, fout=0.15)                  # 1962 street
    beds += bed("amb_suburb_morning", s["s3"], s["s4"] + 2, -15, fin=0.1, fout=0.15, off=10.0)       # her porch
    beds += bed("amb_classroom", s["s5"], s["s7"] + 4, -14, fin=0.2, fout=0.3)                        # 1986 class
    beds += bed("amb_bedroom98", s["s7"], s["s10"] + 2, -19, fin=0.2, fout=0.1)                       # 2002 family room (quiet + clock)
    beds += bed("amb_bedroom98", s["s10"], s["s13"] + 3, -14, fin=0.2, fout=0.2, off=1.0)             # 2017 night bedroom
    beds += bed("amb_bedroom26", s["s13"], s["s16"] + 3, -16, fin=0.2, fout=0.2)                      # 2026 his room
    beds += bed("amb_bedroom26", s["s16"], B["TOTAL"], -19, fin=0.2, fout=0.05, off=12.0)             # 2026 living room
    # the 1962 TV baseball game (small speaker)
    f0, f1 = EV["tv4"]
    x = el("tv_baseball62", trim=False)
    x = bp(x, 250, 4200, 2)
    x = at_lufs(fades(loop_fill(x, ns((f1 - f0) / FPS), 0.0, 0.3), 0.15, 0.25), R(-12), "bed")
    place(beds, x, f0 / FPS)
    CUES.append((f0 / FPS, "TV baseball game 1962 (small speaker)"))
    # three days: crickets at night / birds by day, alternating under "left her on read for three days"
    d = EV["days11"]
    for k, (a, b_) in enumerate(zip((s["s11"],) + d[:-1], d + (s["s12"],))):
        nm = "amb_dusk_crickets" if k % 2 == 0 else "amb_suburb_morning"
        beds += bed(nm, a, b_ + 3, -18, fin=0.08, fout=0.08, off=3.0 * k)

    # ---------------- s1 hook: a fast pull-back off her dad, then soft shimmers as the room changes era
    f0, f1 = EV["pull1"]
    syn(fx, whoosh((f1 - f0) / FPS, 350, 3200, seed=21), f0, -8, "fast pull-back off her dad (key)")
    hit(fx, "paper_rustle", 4, -22, a=0.15, b=0.7, fin=0.02, fout=0.12, note="dad's newspaper")
    for k, f in enumerate(EV["wave1"]):
        shimmer(f, up=[2, 4, 7, 9][k], seed=k, lu=-12)
    # era changes: soft shimmers; very soft swells under other cuts
    for k, key in enumerate(("s2", "s5", "s7", "s10", "s13")):
        shimmer(B[key] + 2, seed=10 + k, lu=-10)
    for key in ("s3", "s4", "s5b", "s6", "s6b", "s8", "s9", "s11", "s12", "s14", "s14b", "s15", "s16"):
        place(fx, at_lufs(swell(0.5, seed=sum(map(ord, key)) % 97), R(-29)), T(key, 2) - 0.2)

    # ---------------- 1962: walk, knock, door, baseball
    for k, f in enumerate(EV["steps2"]):
        a = (0.2, 0.95, 1.77, 2.45)[k % 4]
        hit(fx, "footsteps_concrete", f, -12, a=a - 0.04, b=a + 0.3, anchor=a, fout=0.08, hpf=120, note="his footsteps on the sidewalk")
    for k, f in enumerate(EV["climb3"]):
        hit(fx, "footsteps_concrete", f, -11, a=0.95 - 0.04, b=0.95 + 0.3, anchor=0.95, rate=0.92, fout=0.08, note="a porch step (wood)")
    hit(fx, "door_knock", EV["knock3"], -1, a=0.35, b=0.95, anchor=0.43, fout=0.06, note="three knocks (key)")
    hit(fx, "door_creak_steps", EV["door3"] - 4, -7, a=0.1, b=1.6, fin=0.02, fout=0.2, note="the front door creaks open (key)")
    syn(fx, stab_low(), EV["door3"], -9, "her dad! (dun-dun)")
    c0, c1 = EV["clock4"]
    syn(fx, clock_whirr((c1 - c0) / FPS), c0, -11, "the mantel clock spins an hour")
    syn(fx, st(I.glock(I.m2f(84), 0.4, rng(3), 1.0)), c1, -14, "the clock chimes once")
    syn(fx, sad_slide(1, 0.7), EV["wave4"], -9, "she waves; he never sees her (wah-wah)")

    # ---------------- 1986: the note
    f0, f1 = EV["write5"]
    hit(fx, "pencil_writing", f0, -11, a=0.5, b=0.5 + (f1 - f0) / FPS, fin=0.02, fout=0.1, note="she writes the note")
    hit(fx, "paper_rustle", EV["fold5"], -10, a=0.1, b=0.9, fout=0.1, note="the note is folded")
    for k, f in enumerate(EV["pass5"]):
        syn(fx, whoosh(0.18, 900, 2600, seed=70 + k), f, -15, "the note passes a desk", back=0.08)
        hit(fx, "paper_rustle", f, -14, a=0.15 + 0.15 * k, b=0.5 + 0.15 * k, fout=0.06, note="hand to hand")
    hit(fx, "paper_rustle", EV["unfold5b"], -8, a=0.2, b=1.1, fout=0.12, note="he unfolds it")
    hit(fx, "pencil_writing", EV["check5b"], -10, a=2.0, b=2.35, fout=0.05, note="the pencil touches the YES box")
    syn(fx, whoosh(0.22, 700, 3400, seed=77), EV["snatch6"], -7, "the teacher's hand (key)", back=0.12)
    hit(fx, "paper_slap", EV["snatch6"], -5, a=0.5, b=1.0, anchor=0.6, fout=0.08, note="the note is snatched (key)")
    syn(fx, gasp(5), EV["snatch6"] + 4, -13, "the class inhales")
    hit(fx, "paper_rustle", EV["read6"], -12, a=0.2, b=1.0, fout=0.1, note="the teacher unfolds it")
    hit(fx, "class_laugh", EV["laugh6"], 0, a=0.15, b=2.0, fin=0.02, fout=0.5, note="the whole class laughs (key)")

    # ---------------- 2002: typing, the modem, Mom picks up, the internet dies
    f0, f1 = EV["type7"]
    hit(fx, "laptop_typing", f0, -9, a=0.2, b=0.2 + (f1 - f0) / FPS, fin=0.02, fout=0.1, note="typing on the family computer")
    f0, f1 = EV["modem8"]
    x = el("modem_dialup", trim=False)
    x = bp(x, 300, 5000, 2)[:, ns(0.0):ns(0.0) + ns((f1 - f0) / FPS)]
    place(fx, at_lufs(fades(x, 0.02, 0.15), R(-7)), f0 / FPS)
    CUES.append((f0 / FPS, "dial-up modem screech (key)"))
    syn(fx, dial_tone(0.5), EV["pickup9"], -9, "Mom picks up the kitchen phone (click)")
    hit(fx, "modem_dialup", EV["pickup9"] + 6, -11, a=4.4, b=6.0, hpf=500, fin=0.05, fout=0.2, note="modem noise in her ear")
    syn(fx, disconnect(), EV["died9"], -1, "the internet dies (key)")
    syn(fx, power_down(), EV["died9"] + 3, -9, "screen powers down")

    # ---------------- 2017: hey / seen / three days / lol
    f0, f1 = EV["type10"]
    hit(fx, "phone_typing", f0, -9, a=0.0, b=(f1 - f0) / FPS, fout=0.05, note="she types 'hey'")
    syn(fx, send_swoosh(), EV["send10"], -3, "sent (key)", back=0.1)
    syn(fx, seen_tick(), EV["seen11"], -10, "'Seen'")
    for k, f in enumerate(EV["days11"]):
        hit(fx, "phone_typing", f, -12, a=0.0, b=0.25, fout=0.04, note="she checks the phone again")
    syn(fx, ping(), EV["ping12"], -1, "a reply! (ping, key)")
    syn(fx, thump_soft(55), EV["lol12"] + 4, -8, "lol. (dead thump)")

    # ---------------- 2026: the game, the pet, the chat, the wait, YES
    syn(fx, glock_run([79, 84, 88, 91, 96], 0.05, 0.7, 14), EV["gift13"], -7, "gift sparkle (key)")
    syn(fx, fanfare_win(3), EV["pet13"], -8, "a RARE pet (game fanfare)")
    for k, (f0, f1) in enumerate(EV["type14"]):
        hit(fx, "phone_typing", f0, -10, a=0.3 + k, b=0.3 + k + (f1 - f0) / FPS, fout=0.05, note="tablet typing")
    for f in EV["line14"]:
        syn(fx, blip(1500, 1900, 0.06, 0.6), f, -11, "chat line appears")
    f0, f1 = EV["type14b"]
    hit(fx, "phone_typing", f0, -10, a=2.2, b=2.2 + (f1 - f0) / FPS, fout=0.05, note="tablet typing")
    syn(fx, send_swoosh(9), EV["send14b"], -2, "SEND (key)", back=0.1)
    for f in EV["beat15"]:
        syn(fx, heartbeat(), f, -9, "the wait: heartbeat")
    syn(fx, ping(), EV["worked15"] - 3, -6, "her reply (ping)")
    syn(fx, fanfare_win(5), EV["worked15"], -1, "YES! (win fanfare, key)")
    syn(fx, heart_pops(), EV["worked15"] + 4, -10, "hearts pop up")
    hit(fx, "kid_yes", EV["yes15"], 0, a=0.6, b=1.6, anchor=0.73, fout=0.15, note="Alpha: 'Yesss!' (key)")

    # ---------------- final: her dad and the tablet
    for f in EV["taps16"]:
        syn(fx, st(blip(1200, 1200, 0.03, 0.5)[0]), f, -12, "tablet tap")
    syn(fx, hm_accent(), EV["hm16"], -5, "dad's confused 'hmm' (cartoon accent, not a voice)")
    syn(fx, glock_run([72, 76, 79], 0.1, 0.5, 15, 1.4), EV["end16"], -11, "the tune's first notes: loops into the hook")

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
    for nm, x in (("voice", voice), ("sfx", fx_d), ("beds", beds_d), ("music", mus_d)):
        write_wav(f"{AUD}/stems/{nm}.wav", x * gain)
    with open(f"{AUD}/cues08.txt", "w", encoding="utf-8") as fh:
        for t, c in sorted(CUES):
            fh.write(f"{t:7.2f}s  f{int(round(t * FPS)):5d}  {c}\n")
    wm = word_margins(voice, fx_d + beds_d + mus_d)
    worst = min(wm, key=lambda q: q[3])[3]
    print("tightest words:", ", ".join(f"{q[0]['w']}@{q[0]['start']:.2f}s {q[3]:.1f}" for q in sorted(wm, key=lambda q: q[3])[:5]))
    print(f"mix {lufs(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, worst word margin {worst:.1f} LU, {len(CUES)} cues")
    for nm, x in (("voice", voice * gain), ("sfx", fx_d * gain), ("beds", beds_d * gain), ("music", mus_d * gain)):
        print(f"  {nm:6s} {lufs(x):6.1f} LUFS (vs voice {lufs(x) - lufs(voice * gain):+.1f} LU)")


if __name__ == "__main__":
    main()
