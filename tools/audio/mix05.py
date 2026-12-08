# Video 05 "How every generation did homework" sound: voice (gain only) + key SFX (ElevenLabs recordings,
# videos/05-homework/audio/el/, LICENSES.md there; two beds borrowed from video 04) + location beds + small synth details
# (UI blips, chat pings, the "done" chime, era-change swells). Everything sits on the word beats of
# app/src/videos/gen05/timeline.ts (beats05_dump.ts) and on the event frames EV from the act agents' reports, so a new
# take moves the sound with it. Beds and SFX duck under the voice; a safety pass keeps every word >= PROTECT_LU above the
# background in the speech band. Master -14 LUFS integrated, true peak <= -2 dBTP, exactly the video length.
#   source tools/env.sh; python tools/audio/mix05.py   -> audio/{mix,sfx,music}.wav, audio/stems/*, audio/cues05.txt
import json
import os
import subprocess
import numpy as np
from scipy import signal
from dsp import SR, ns, dbg, lp, hp, bp, rng, place, read_wav, write_wav, integrated, true_peak, st, fades, widen, momentary
import instruments as I
from music02 import kick, clap, hat, synth, k808, pump

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")).replace("\\", "/")  # <ROOT>/Generations
VID = f"{ROOT}/videos/05-homework"
EL = f"{VID}/audio/el"
AUD = f"{VID}/audio"
FPS = 30
TARGET, CEIL = -14.0, -2.0          # -2 dBTP: AAC adds up to ~1 dB of peak in the mp4 / phone copies
PROTECT_LU = 6.0


def beats():
    out = subprocess.run(["npx", "tsx", f"{ROOT}/tools/audio/beats05_dump.ts"], cwd=f"{ROOT}/app", capture_output=True, text=True, shell=True)
    return json.loads(out.stdout.strip().splitlines()[-1])


B = beats()
DUR = B["TOTAL"] / FPS
N = ns(DUR)
T = lambda k, d=0: (B[k] + d) / FPS if isinstance(k, str) else (k + d) / FPS
CUES = []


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
    """scale to a loudness: momentary max for events, integrated for beds"""
    if mode == "int":
        cur = lufs(x)
    else:
        m = momentary(x)
        cur = float(np.max(m)) if len(m) else -70
    return x * dbg(target - cur)


def bed(name, t0, t1, level, fin=0.6, fout=0.6, off=0.0):
    """loop a bed from t0 to t1 (s) at an integrated level (LUFS) with fades"""
    x = el(name, trim=False)
    x = at_lufs(x, level, "int")
    n = ns(t1 - t0)
    k = ns(off) % x.shape[1]
    reps = int(np.ceil((n + k) / x.shape[1])) + 1
    y = np.concatenate([x] * reps, axis=1)[:, k:k + n].copy()
    y = fades(y, fin, fout)
    CUES.append((t0, f"bed {name} {level} LUFS -> {t1:.2f}s"))
    return y


def sfx(buf, name, t, level, lpf=None, hpf=None, maxdur=None, fout=0.05, note=""):
    x = el(name)
    if maxdur:
        x = fades(x[:, :ns(maxdur)], 0.002, fout)
    if lpf:
        x = lp(x, lpf, 2)
    if hpf:
        x = hp(x, hpf, 2)
    x = at_lufs(x, level)
    place(buf, x, t)
    CUES.append((t, f"{name} {level} {note}"))


def swell(t, level=-26.0, dur=0.9):
    """soft era-change swell (filtered noise + a low tone), no flash"""
    r = rng(int(t * 100))
    n = ns(dur)
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    x = bp(r.standard_normal(n), 300, 3000) * env
    tone = np.sin(2 * np.pi * 220 * np.arange(n) / SR) * env * 0.3
    y = widen(x * 0.6 + tone, r, amount=0.6)
    return at_lufs(y, level), t - dur * 0.45


def blip(f0=1300, f1=1700, dur=0.09, vel=1.0):
    t = np.arange(ns(dur)) / SR
    f = np.linspace(f0, f1, len(t))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.35)) * vel
    return st(fades(y, 0.002, 0.01))


def crt_game(t0, t1, r):
    """tinny invented fighting-game bleeps from the CRT (8-bit hits + a small loop), our own"""
    n = ns(t1 - t0)
    y = np.zeros(n)
    bpm = 140
    beat = 60 / bpm
    notes = [57, 60, 64, 62, 57, 60, 65, 64]
    k = 0
    for i in range(int((t1 - t0) / (beat / 2))):
        f = 440 * 2 ** ((notes[i % len(notes)] - 69) / 12)
        s = I_chip(f, beat / 2 * 0.8, 0.35)
        a = ns(i * beat / 2)
        y[a:a + len(s)] += s[: max(0, n - a)]
    for j in range(int((t1 - t0) / 0.45)):
        if r.random() < 0.55:
            h = chip_hit(r)
            a = ns(j * 0.45 + r.random() * 0.2)
            y[a:a + len(h)] += h[: max(0, n - a)]
    return hp(lp(y, 5000, 2), 300, 2)


def I_chip(f, dur, vel):
    from music02 import chip
    return chip(f, dur, duty=0.25, vel=vel)


def chip_hit(r):
    from music02 import chip_noise
    return chip_noise(vel=0.6, dur=0.09, r=r, tau=0.025)


def party_beat(t0, t1, bpm=118):
    """our own backyard party groove (kick / clap / hats / bass / stab), no borrowed melodies"""
    n = ns(t1 - t0)
    y = np.zeros((2, n))
    beat = 60 / bpm
    r = rng(17)
    bass = [40, 40, 43, 45]
    for i in range(int((t1 - t0) / beat) + 1):
        tb = i * beat
        place(y, st(kick(vel=0.9, r=r)), tb)
        if i % 2 == 1:
            place(y, st(clap(vel=0.6, r=r)), tb)
        place(y, st(hat(vel=0.25, r=r)), tb + beat / 2)
        f = 440 * 2 ** ((bass[(i // 4) % 4] - 69) / 12)
        place(y, st(synth(f, beat * 0.45, kind="saw", fc=500, vel=0.35, r=r)), tb + beat / 2)
        if i % 4 == 0:
            ch = sum(synth(440 * 2 ** ((m - 69) / 12), beat * 0.3, kind="saw", fc=2200, vel=0.12, r=r) for m in (64, 67, 71))
            place(y, st(ch), tb + beat * 0.75)
    return y


def duck_env(voice, depth_db, att=0.02, rel=0.25):
    """gain curve (N,) that dips depth_db while the voice speaks"""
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
    """per word: voice over background in the speech band (LU)"""
    vb, bb = bp(st(voice), 250, 5000), bp(st(bg), 250, 5000)
    out = []
    for w in WORDS:
        a, b = ns(w["start"]), max(ns(w["start"]) + ns(0.05), ns(w["end"]))
        ve = np.mean(vb[:, a:b] ** 2) + 1e-12
        be = np.mean(bb[:, a:b] ** 2) + 1e-12
        out.append((w, a, b, 10 * np.log10(ve / be)))
    return out


def protect(voice, bg):
    """dip the background under every word that would be < PROTECT_LU above it in the speech band"""
    g = np.ones(N)
    for _ in range(3):
        for w, a, b, d in word_margins(voice, bg * g):
            if d < PROTECT_LU + 0.3:
                k = dbg(d - PROTECT_LU - 0.6)
                pad = ns(0.06)
                g[max(0, a - pad):b + pad] *= k
        g = np.clip(signal.filtfilt(*signal.butter(1, 6 / (SR / 2)), np.minimum.accumulate(np.ones(1)) * g), 0.03, 1)
    return g


def limiter(x, ceil_db=CEIL, look=0.003, rel=0.08):
    """look-ahead true-peak limiter (4x oversampled peaks; same as mix02.py)"""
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


def woodtap():
    """two small dry taps of a wooden ruler"""
    y = np.zeros(ns(0.35))
    for k, t0 in enumerate((0.0, 0.16)):
        n = ns(0.06)
        tt = np.arange(n) / SR
        s = (np.sin(2 * np.pi * 820 * tt) + 0.5 * np.sin(2 * np.pi * 1650 * tt)) * np.exp(-tt / 0.012)
        s += bp(rng(30 + k).standard_normal(n), 1500, 5000) * np.exp(-tt / 0.006) * 0.4
        y[ns(t0):ns(t0) + n] += s * (1 - 0.3 * k)
    return st(y)


def clink(f=2400):
    """a small metal/glass clink (watch on wood)"""
    n = ns(0.4)
    tt = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * m * tt) * np.exp(-tt / (0.08 / m)) for m in (1, 2.76, 5.4)) / 3
    y += bp(rng(41).standard_normal(n), 2000, 8000) * np.exp(-tt / 0.004) * 0.5
    return st(fades(y, 0.001, 0.05))


def buzz():
    """laptop 'blocked' error buzz: two short low square pulses"""
    y = np.zeros(ns(0.5))
    for t0 in (0.0, 0.2):
        n = ns(0.16)
        tt = np.arange(n) / SR
        s = np.sign(np.sin(2 * np.pi * 140 * tt)) * 0.5 + np.sin(2 * np.pi * 280 * tt) * 0.3
        y[ns(t0):ns(t0) + n] += lp(fades(s, 0.004, 0.02), 2500, 2)
    return st(y)




EL4 = f"{ROOT}/videos/04-school-bans/audio/el"


def el4(name):
    """a video 04 bed (amb_classroom, amb_hallway)"""
    wav = f"{AUD}/_el4_{name}.wav"
    if not os.path.exists(wav):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{EL4}/{name}.mp3", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", wav], check=True)
    x, _ = read_wav(wav)
    return x


def bed4(name, t0, t1, level, fin=0.4, fout=0.4, off=0.0):
    x = at_lufs(el4(name), level, "int")
    n = ns(t1 - t0)
    k = ns(off) % x.shape[1]
    reps = int(np.ceil((n + k) / x.shape[1])) + 1
    y = np.concatenate([x] * reps, axis=1)[:, k:k + n].copy()
    CUES.append((t0, f"bed4 {name} {level:.1f} LUFS -> {t1:.2f}s"))
    return fades(y, fin, fout)


def chime(up=True):
    """soft two-note 'done' chime (laptop), our own"""
    y = np.zeros(ns(0.7))
    for k, (f, t0) in enumerate(((1047, 0.0), (1568 if up else 784, 0.12))):
        n = ns(0.55)
        tt = np.arange(n) / SR
        s = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / 0.18)
        y[ns(t0):ns(t0) + n] += s * (0.9 - 0.2 * k)
    return st(fades(y, 0.002, 0.05))


def ping():
    """chat message ping (two quick rising tones)"""
    y = np.concatenate([blip(1500, 1900, 0.06)[0], np.zeros(ns(0.03)), blip(2000, 2300, 0.07)[0]])
    return st(y)


def tick():
    """tiny UI tick (a step popping up, a check mark)"""
    return blip(2400, 2600, 0.035, 0.8)


def soft_thud(seed=3):
    """a foam ball landing in hands: short low-passed noise puff"""
    n = ns(0.07)
    r = rng(seed)
    env = np.exp(-np.arange(n) / ns(0.015))
    return st(fades(lp(r.standard_normal(n) * env, 700, 2), 0.002, 0.01))


def shimmer(up=True, dur=0.9):
    """soft magical highlight: a quick bell arpeggio + airy sparkle (our own)"""
    n = ns(dur)
    y = np.zeros(n)
    notes = [72, 76, 79, 84] if up else [84, 79, 76, 72]
    for k, m in enumerate(notes):
        f = 440 * 2 ** ((m - 69) / 12)
        a = ns(0.06 * k)
        tt = np.arange(n - a) / SR
        y[a:] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2.01 * f * tt)) * np.exp(-tt / 0.28) * (0.8 - 0.1 * k)
    r = rng(17)
    air = bp(r.standard_normal(n), 5000, 11000) * np.exp(-np.arange(n) / ns(0.25)) * 0.25
    return widen(fades(y + air, 0.003, 0.2), r, amount=0.5)


def click(seed=2):
    """a plastic mouse click"""
    n = ns(0.012)
    r = rng(seed)
    y = hp(r.standard_normal(n) * np.exp(-np.arange(n) / ns(0.002)), 1800, 2)
    return st(fades(y, 0.0005, 0.003))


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
    return st(out)


def seg(buf, name, frame, level, a, b, anchor=None, fin=0.01, fout=0.05, lpf=None, hpf=None, note=""):
    """a slice [a, b] s of an untrimmed recording; the moment `anchor` (s, in the file) lands on `frame`"""
    x = el(name, trim=False)
    x = fades(x[:, ns(a):ns(b)].copy(), fin, fout)
    if lpf:
        x = lp(x, lpf, 2)
    if hpf:
        x = hp(x, hpf, 2)
    x = at_lufs(x, level)
    t = frame / FPS - ((anchor - a) if anchor is not None else 0.0)
    place(buf, x, t)
    CUES.append((t, f"{name}[{a}-{b}] {level:.1f} {note}"))


# event frames from the act agents' reports (videos/05-homework/audio/events.md). The frames are absolute because the
# agents animated them on these frames; a new voice take means new reports. Defaults on word beats where nobody reported.
EV = dict(
    # E — hook 2026: printer from the cut, foam ball caught, the teacher's gradebook ticks itself
    printer=72, catch2=(87, 111, 135), ticks2b=(141, 150), check2b=160,
    # A — kitchen 1962
    pencil3=184, flips4=289, thud4=318, dad_steps=(329, 339),
    # s5a over the shoulder (owner fix, draft 2): one pencil burst per digit, the digit appears at the burst's end
    div5=((372, 376), (382, 386), (390, 394), (397, 401), (406, 410), (428, 432), (435, 439), (442, 446), (448, 452),
          (455, 459), (462, 466)), erase5=((413, 0.37),),
    # B — library 1986
    drawer6=572, cards6=588, shush=596, walker7=(716, 724, 733, 741),
    xray7=680, bookglow7=723,                             # owner fix (draft 1): highlight the missing volume 3
    rise1=(12, 26, 40, 54),                               # owner fix: fast close hook rise, a floor slab crosses centre
    # C — 2006
    shuffle8=(798, 804, 810, 815), lab8=838, sit8=847, clicks9=(861, 895, 903, 908), printer9=911,
    whoosh10=946, slap10=952, sting10=1027,
    # D — 2017
    lock11=1105, shutter=1106, steps=(1119, 1127, 1135), answer11=1141,
    pings12=(1193, 1210, 1220, 1230, 1240), react12=(1218, 1231), spread=1247, circle=B["mistake"] - 6,
    # E — 2026
    type13=(1342, 1385), send13=1385, essay=(1405, 1430), print13=1439,
    paste14=1513, scan14=(1518, 1531), ai14=1531, basket=1556,
    # A — s16 match cut: pen 1630–1660, era wave to 1962 at 1660 (pencil), back to 2026 at 1684 (pen)
    match=1660, back=1684,
)


def main():
    vw = f"{AUD}/_voice16.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{VID}/voice/voice.wav", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", vw], check=True)
    voice, sr = read_wav(vw)
    assert sr == SR, sr
    voice = st(voice)[:, :N]
    voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    vl = lufs(voice)
    print(f"voice {vl:.1f} LUFS")
    R = lambda lu: vl + lu                       # level relative to the voice

    beds = np.zeros((2, N))
    fx = np.zeros((2, N))
    mus = np.zeros((2, N))

    # ---------------- beds
    place(beds, bed("amb_bedroom26", 0, T("s2b", 6), R(-21), fin=0.05, fout=0.25), 0)                 # hook + 2026 bedroom
    place(beds, bed("sofa_snore", T("s2b"), T("s3", 6), R(-17), fin=0.2, fout=0.25), T("s2b"))       # the teacher dozes
    place(beds, bed("amb_kitchen62", T("s3"), T("s6", 6), R(-19), fin=0.3, fout=0.25), T("s3"))       # 1962 kitchen
    place(beds, bed("amb_library", T("s6"), T("s8", 6), R(-19), fin=0.3, fout=0.25), T("s6"))         # 1986 library
    place(beds, bed4("amb_hallway", T("s8"), T(EV["lab8"], 3), R(-20), fin=0.3, fout=0.1), T("s8"))    # 2006 queue
    place(beds, bed("amb_computer_lab", T(EV["lab8"]), T("s10", 6), R(-19), fin=0.08, fout=0.25), T(EV["lab8"]))  # hard cut to the lab
    place(beds, bed4("amb_classroom", T("s10"), T("s11", 6), R(-20), fin=0.2, fout=0.25), T("s10"))   # 2006 class
    place(beds, bed("amb_bedroom26", T("s11"), T("s12b", 6), R(-22), fin=0.3, fout=0.25, off=11.0), T("s11"))  # 2017 room
    place(beds, bed4("amb_classroom", T("s12b"), T("s13", 6), R(-20), fin=0.2, fout=0.25, off=7.0), T("s12b"))
    place(beds, bed("amb_bedroom26", T("s13"), T("s14", 6), R(-21), fin=0.3, fout=0.25, off=4.0), T("s13"))   # 2026 room
    place(beds, bed("sofa_snore", T("s14"), T("s15", 6), R(-30), fin=0.2, fout=0.25, off=9.0), T("s14"))       # her room (quiet)
    place(beds, bed("amb_class_pens", T("s15"), T(EV["match"], 4), R(-18), fin=0.3, fout=0.2), T("s15"))   # back to pen and paper
    place(beds, bed("amb_kitchen62", T(EV["match"]), T(EV["back"], 4), R(-20), fin=0.15, fout=0.15, off=12.0), T(EV["match"]))
    place(beds, bed("amb_class_pens", T(EV["back"]), DUR, R(-19), fin=0.15, fout=0.02, off=9.0), T(EV["back"]))

    # ---------------- era-change swells (under the crossfades) + the match cut
    for k in ("s3", "s6", "s8", "s11", "s13"):
        x, t = swell(T(k, 4), R(-25))
        place(fx, x, t)
    for f in (EV["match"], EV["back"]):
        x, t = swell(T(f, 4), R(-27), dur=0.7)
        place(fx, x, t)

    # ---------------- hook
    for k, f in enumerate(EV["rise1"]):
        place(fx, at_lufs(whoosh(0.32, 700, 2600, seed=20 + k), R(-21)), T(f) - 0.16)
    CUES.append((T(EV["rise1"][0]), "hook rise: a whoosh per floor"))
    sfx(fx, "printer_inkjet", T(EV["printer"]), R(-10), maxdur=(T("s2b") - T(EV["printer"])) + 0.4, fout=0.4, note="the printer prints by itself (key)")
    for f in EV["catch2"]:
        place(fx, at_lufs(soft_thud(), R(-22)), T(f))
    CUES.append((T(EV["catch2"][0]), "foam ball caught (3)"))
    for f in EV["ticks2b"]:
        place(fx, at_lufs(tick(), R(-20)), T(f))
    place(fx, at_lufs(chime(), R(-15)), T(EV["check2b"])); CUES.append((T(EV["check2b"]), "her laptop checks it by itself (ding)"))
    # ---------------- 1962
    sfx(fx, "pencil_writing", T(EV["pencil3"]), R(-14), maxdur=(283 - EV["pencil3"]) / FPS, fout=0.3, note="copying by hand")
    seg(fx, "pages_flip_thud", EV["flips4"], R(-11), 1.55, 2.45, fout=0.08, note="flips faster, no answer")
    seg(fx, "pages_flip_thud", EV["thud4"], R(-9), 4.25, 4.95, anchor=4.30, note="head on the book (key)")
    for f, a in zip(EV["dad_steps"], (4.10, 4.68)):        # the door doesn't move: steps only, no creak
        seg(fx, "door_creak_steps", f, R(-13), a - 0.06, a + 0.45, anchor=a, fout=0.15, note="Dad's step into the doorway")
    for k, (f0, f1) in enumerate(EV["div5"]):
        a = 1.95 + (k * 0.31) % 2.0
        seg(fx, "pencil_writing", f0, R(-14), a, a + (f1 - f0 + 2) / FPS, fin=0.005, fout=0.04, note="a digit (pencil burst)")
    for f, d in EV["erase5"]:
        seg(fx, "eraser_rub", f, R(-13), 0.38, 0.38 + d, fout=0.05, note="eraser rub")
    # ---------------- 1986
    seg(fx, "catalog_drawer", EV["drawer6"], R(-10), 2.0, 2.75, anchor=2.0, fout=0.1, note="the long catalog drawer slides out (key)")
    seg(fx, "catalog_drawer", EV["cards6"], R(-15), 3.30, 5.30, fout=0.15, note="flicking through index cards")
    sfx(fx, "shush", T(EV["shush"]), R(-15), note="the librarian shushes")
    place(fx, at_lufs(shimmer(), R(-15)), T(EV["xray7"])); CUES.append((T(EV["xray7"]), "x-ray glow: volume 3 is missing"))
    place(fx, at_lufs(shimmer(up=False), R(-14)), T(EV["bookglow7"])); CUES.append((T(EV["bookglow7"]), "glow: there's the book"))
    for k, f in enumerate(EV["walker7"]):                  # the kid with the book walks away behind her
        a = (5.30, 5.90, 6.50, 4.68)[k]
        seg(fx, "door_creak_steps", f, R(-21 - k), a - 0.05, a + 0.35, anchor=a, fout=0.12, lpf=3500, note="walker step")
    # ---------------- 2006
    for k, f in enumerate(EV["shuffle8"]):                 # the line shuffles forward
        a = (4.10, 4.68, 5.30, 5.90)[k]
        seg(fx, "door_creak_steps", f, R(-23), a - 0.05, a + 0.3, anchor=a, fout=0.1, lpf=3000, note="queue shuffle")
    place(fx, at_lufs(soft_thud(11), R(-19)), T(EV["sit8"])); CUES.append((T(EV["sit8"]), "chair plop"))
    for f in EV["clicks9"]:
        place(fx, at_lufs(click(), R(-19)), T(f))
    CUES.append((T(EV["clicks9"][0]), "mouse clicks: select all, paste, print"))
    sfx(fx, "printer_laser", T(EV["printer9"]), R(-12), maxdur=(T("s10") - T(EV["printer9"])) + 0.3, fout=0.3, note="the report prints")
    place(fx, at_lufs(whoosh(0.25, 1200, 3000, seed=4), R(-21)), T(EV["whoosh10"])); CUES.append((T(EV["whoosh10"]), "paper whoosh"))
    seg(fx, "paper_slap", EV["slap10"], R(-8), 0.5, 1.6, anchor=0.6, fout=0.2, note="the report lands on his desk (key)")
    place(fx, at_lufs(chime(False), R(-17)), T(EV["sting10"])); CUES.append((T(EV["sting10"]), "sad sting on 'red'"))
    # ---------------- 2017
    place(fx, at_lufs(tick(), R(-21)), T(EV["lock11"])); CUES.append((T(EV["lock11"]), "viewfinder locks"))
    sfx(fx, "phone_shutter", T(EV["shutter"]), R(-11), note="phone camera over the worksheet (key)")
    for f in EV["steps"]:
        place(fx, at_lufs(tick(), R(-19)), T(f))
    CUES.append((T(EV["steps"][0]), "the steps pop up (3 ticks)"))
    place(fx, at_lufs(chime(), R(-16)), T(EV["answer11"])); CUES.append((T(EV["answer11"]), "answer chime"))
    for k, f in enumerate(EV["pings12"]):
        place(fx, at_lufs(ping(), R(-15 - 1.2 * k)), T(f))
    for f in EV["react12"]:
        place(fx, at_lufs(blip(1800, 2200, 0.05, 0.8), R(-21)), T(f))
    CUES.append((T(EV["pings12"][0]), "group chat: photo, text, replies, reactions"))
    seg(fx, "papers_spread", EV["spread"], R(-11), 2.30, 4.0, anchor=2.48, fout=0.3, note="30 identical sheets fanned out (key)")
    sfx(fx, "red_pen", T(EV["circle"]), R(-17), maxdur=0.8, fout=0.2, note="the same red circle")
    # ---------------- 2026
    f0, f1 = EV["type13"]
    seg(fx, "laptop_typing", f0, R(-11), 0.15, 0.15 + (f1 - f0) / FPS, fout=0.06, note="one sentence (key)")
    seg(fx, "laptop_typing", EV["send13"], R(-12), 2.72, 3.0, anchor=2.79, note="enter")
    place(fx, at_lufs(whoosh(0.35, 900, 3200, seed=7), R(-20)), T(EV["send13"])); CUES.append((T(EV["send13"]), "send whoosh"))
    f0, f1 = EV["essay"]
    place(fx, at_lufs(whoosh((f1 - f0) / FPS, 500, 3500), R(-19)), T(f0)); CUES.append((T(f0), "the essay pours out"))
    place(fx, at_lufs(tick(), R(-19)), T(f1))
    sfx(fx, "printer_inkjet", T(EV["print13"]), R(-13), maxdur=(B["s14"] - EV["print13"]) / FPS + 0.3, fout=0.3, note="the printer starts again")
    place(fx, at_lufs(tick(), R(-17)), T(EV["paste14"])); CUES.append((T(EV["paste14"]), "paste pop"))
    f0, f1 = EV["scan14"]
    place(fx, at_lufs(whoosh((f1 - f0) / FPS, 700, 2600, seed=9), R(-22)), T(f0)); CUES.append((T(f0), "scan whir"))
    place(fx, at_lufs(chime(), R(-12)), T(EV["ai14"])); CUES.append((T(EV["ai14"]), "the AI check: Grade A (key)"))
    seg(fx, "basket_gadgets", EV["basket"], R(-20), 4.55, 5.0, fin=0.05, fout=0.2, lpf=5000, note="phones rattle in the held basket (no drop)")
    seg(fx, "pencil_writing", B["s16"], R(-17), 3.0, 3.0 + (EV["match"] - B["s16"]) / FPS, fout=0.1, hpf=1200, note="Alpha's pen")
    seg(fx, "pencil_writing", EV["match"], R(-15), 1.9, 1.9 + (EV["back"] - EV["match"]) / FPS, fout=0.1, note="1962 pencil in the match cut")
    seg(fx, "pencil_writing", EV["back"], R(-18), 4.0, 4.0 + (B["TOTAL"] - EV["back"]) / FPS, fout=0.3, hpf=1200, note="Alpha's pen again")

    # ---------------- ducking + protection
    d_fx, d_bed, d_mus = duck_env(voice, 4.0), duck_env(voice, 3.0), duck_env(voice, 6.0)
    fx_d, beds_d, mus_d = fx * d_fx, beds * d_bed, mus * d_mus
    bg = fx_d + beds_d + mus_d
    g = protect(voice, bg)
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
    write_wav(f"{AUD}/stems/voice.wav", voice * gain)
    write_wav(f"{AUD}/stems/sfx.wav", (fx_d + beds_d) * gain)
    write_wav(f"{AUD}/stems/music.wav", mus_d * gain)
    with open(f"{AUD}/cues05.txt", "w", encoding="utf-8") as fh:
        for t, c in sorted(CUES):
            fh.write(f"{t:7.2f}s  f{int(round(t * FPS)):5d}  {c}\n")
    wm = word_margins(voice, fx_d + beds_d + mus_d)
    worst = min(wm, key=lambda q: q[3])[3]
    print("tightest words:", ", ".join(f"{q[0]['w']}@{q[0]['start']:.2f}s {q[3]:.1f}" for q in sorted(wm, key=lambda q: q[3])[:5]))
    print(f"mix {lufs(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, worst word margin {worst:.1f} LU, {len(CUES)} cues")


if __name__ == "__main__":
    main()
