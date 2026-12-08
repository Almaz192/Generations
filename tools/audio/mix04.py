# Video 04 "What Schools Banned" sound: voice (gain only) + key SFX (ElevenLabs recordings, videos/04-school-bans/
# audio/el/) + location beds (sunset birds, dusk crickets, party walla, room tones) + small synth details (UI blips,
# CRT game bleeps, era-change swells) + our own party beat at the backyard (2017) and the tinny story audio on mom's
# phone. Everything is placed on the word beats of app/src/videos/gen04/timeline.ts (beats04_dump.ts), so a new take
# moves the sound with it. Beds and SFX duck under the voice; a safety pass keeps every word >= PROTECT_LU above the
# background in the speech band. Master -14 LUFS integrated, true peak <= -1.2 dBTP, exactly the video length.
#   source tools/env.sh; python tools/audio/mix04.py   -> audio/{mix,sfx,music}.wav, audio/stems/*, audio/cues04.txt
import json
import os
import subprocess
import numpy as np
from scipy import signal
from dsp import SR, ns, dbg, lp, hp, bp, rng, place, read_wav, write_wav, integrated, true_peak, st, fades, widen, momentary
import instruments as I
from music02 import kick, clap, hat, synth, k808, pump

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")).replace("\\", "/")  # <ROOT>/Generations
VID = f"{ROOT}/videos/04-school-bans"
EL = f"{VID}/audio/el"
AUD = f"{VID}/audio"
FPS = 30
TARGET, CEIL = -14.0, -2.0          # -2 dBTP: AAC adds up to ~1 dB of peak in the mp4 / phone copies
PROTECT_LU = 6.0


def beats():
    out = subprocess.run(["npx", "tsx", f"{ROOT}/tools/audio/beats04_dump.ts"], cwd=f"{ROOT}/app", capture_output=True, text=True, shell=True)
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


# event frames set by the edit (the act agents' reports); defaults hang on the word beats
EV = dict(open=0, phone=109, slam=123, ruler=B["ruler"], snip68=262, sweep85=568, open85=583, drop85=585, snap99=B["banned"],
          drop99=754, heelydrop=1022, sweep17=1170, rain17=1192, pouch=1294, watch=1344, blocked=1410, rec=1437, glasses=1515,
          slam26=1524)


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

    # ---------------- beds (relative to the voice)
    def room(t0, t1, lvl=-19, fin=0.25, fout=0.25, off=0.0):
        place(beds, bed("amb_classroom", t0, t1, R(lvl), fin=fin, fout=fout, off=off), t0)
    room(0, T("s3", 6), fin=0.05)                                   # hook: the 2026 class
    # 1968 entrance: distant schoolyard through a low-pass + the old bell
    yard68 = lp(bed("amb_recess", T("s3"), T("s4", 4), R(-24), fin=0.3, fout=0.2, off=3.0), 1800, 2)
    place(beds, yard68, T("s3"))
    barber = hp(lp(rng(4).standard_normal((2, ns(T("s5", 4) - T("s4")))), 700, 2), 80, 2)   # small shop room tone
    place(beds, fades(at_lufs(barber, R(-27), "int"), 0.15, 0.15), T("s4"))
    room(T("s5"), T("s6", 6), off=5.0)
    place(beds, bed("amb_recess", T("s6"), T("s7", 4), R(-17), fin=0.3, fout=0.15), T("s6"))
    room(T("s7"), T("s8", 4), off=9.0)
    place(beds, bed("amb_recess", T("s8"), T("s9", 6), R(-15), fin=0.1, fout=0.2, off=6.0), T("s8"))
    room(T("s9"), T("s10", 4), off=2.0)
    place(beds, bed("amb_bathroom", T("s10"), T("s12", 6), R(-17), fin=0.15, fout=0.25), T("s10"))
    place(beds, bed("amb_hallway", T("s12"), T("s13", 6), R(-17), fin=0.2, fout=0.2), T("s12"))
    room(T("s13"), T("s15", 6), off=12.0)
    room(T("s15"), T("s17", 4), off=4.0)
    place(beds, bed("amb_cafeteria_silent", T("s17"), DUR, R(-21), fin=0.25, fout=0.02), T("s17"))

    # ---------------- era-change swells (under the crossfades)
    for k in ("s3", "s6", "s9", "s12", "s13", "s15"):
        x, t = swell(T(k, 4), R(-25))
        place(fx, x, t)

    # ---------------- hook: the full drawer, the phone dropped in, the slam
    sfx(fx, "drawer_open_full", T(EV["open"]), R(-10), note="drawer slides out, full (key)")
    sfx(fx, "spinners_whir", T(EV["open"], 10), R(-22), maxdur=2.0, fout=0.6, note="the one spinner still spinning")
    place(fx, at_lufs(woodtap(), R(-18)), T(EV["phone"])); CUES.append((T(EV["phone"]), "the phone lands on the pile"))
    sfx(fx, "drawer_slam", T(EV["slam"]), R(-5), note="phone in, drawer SLAM (key)")
    # ---------------- 1968
    sfx(fx, "school_bell_old", T("s3", 2), R(-12), maxdur=2.2, fout=0.5, note="1968 school bell")
    sfx(fx, "barber_scissors", T(EV["snip68"], -2), R(-12), note="scissors snip (a68 SNIPS 262-327)")
    sfx(fx, "barber_scissors", T("cut", -4), R(-8), note="the cut (key)")
    place(fx, at_lufs(woodtap(), R(-12)), T(EV["ruler"])); CUES.append((T(EV["ruler"]), "ruler taps the collar"))
    # ---------------- 1985
    sfx(fx, "kids_ew", T("grossest", -2), R(-8), note="EW! + laughs (key)")
    sfx(fx, "cards_sweep", T(EV["sweep85"]), R(-8), note="forearm sweeps the stickers off her desk (key)")
    sfx(fx, "drawer_open_full", T(EV["open85"]), R(-16), maxdur=0.5, fout=0.15, note="the drawer slides open (s7b)")
    sfx(fx, "cards_sweep", T(EV["drop85"]), R(-12), maxdur=0.9, fout=0.3, note="the handful rains into the drawer")
    sfx(fx, "kids_ew", T("s8", 6), R(-17), lpf=4000, note="the crowd begs")
    # ---------------- 1999
    sfx(fx, "binder_snap", T(EV["snap99"]), R(-7), note="binder snapped shut (key)")
    sfx(fx, "binder_snap", T(EV["drop99"]), R(-15), lpf=2500, maxdur=0.5, note="the binder drops into the drawer (s9b)")
    sfx(fx, "cards_sweep", T("s10", 8), R(-18), maxdur=1.2, note="cards trade hands")
    sfx(fx, "trader_shout", T("wall", -6), R(-14), note="broker shouts (under the voice)")
    # ---------------- 2007 / 2017
    sfx(fx, "heelys_roll", T("s12", 4), R(-9), note="wheels on the hall floor (key)")
    sfx(fx, "spinners_whir", T("s13", 2), R(-14), maxdur=(T("s15") - T("s13")) - 0.2, fout=0.4, note="thirty spinners (key)")
    sfx(fx, "binder_snap", T(EV["heelydrop"]), R(-15), lpf=1800, maxdur=0.5, note="the heelys drop into the drawer (s12b)")
    sfx(fx, "cards_sweep", T(EV["sweep17"]), R(-9), note="the teacher sweeps the spinners off the desk")
    sfx(fx, "cards_sweep", T(EV["rain17"]), R(-11), maxdur=0.9, fout=0.3, note="spinners rain into the drawer (s14b)")
    # ---------------- 2026
    sfx(fx, "pouch_lock", T(EV["pouch"]), R(-8), note="phone pouch click (key)")
    place(fx, at_lufs(clink(), R(-11)), T(EV["watch"])); CUES.append((T(EV["watch"]), "watch clinks in the drawer"))
    place(fx, at_lufs(buzz(), R(-10)), T(EV["blocked"])); CUES.append((T(EV["blocked"]), "BLOCKED buzz (key)"))
    for k in range(3):                                            # the glasses' record beeps
        place(fx, at_lufs(blip(1800, 1800, 0.05), R(-20)), T(EV["rec"] + 9 * k))
    CUES.append((T(EV["rec"]), "rec beeps"))
    place(fx, at_lufs(clink(f=1600), R(-16)), T(EV["glasses"])); CUES.append((T(EV["glasses"]), "the glasses land in the drawer"))
    sfx(fx, "drawer_slam", T(EV["slam26"]), R(-6), note="the full drawer slams (key)")
    place(fx, at_lufs(clink(f=900), R(-24)), T("s17", 20)); CUES.append((T("s17", 20), "a fork taps a tray"))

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
    with open(f"{AUD}/cues04.txt", "w", encoding="utf-8") as fh:
        for t, c in sorted(CUES):
            fh.write(f"{t:7.2f}s  f{int(round(t * FPS)):5d}  {c}\n")
    wm = word_margins(voice, fx_d + beds_d + mus_d)
    worst = min(wm, key=lambda q: q[3])
    worst = worst[3]
    print("tightest words:", ", ".join(f"{q[0]['w']}@{q[0]['start']:.2f}s {q[3]:.1f}" for q in sorted(wm, key=lambda q: q[3])[:5]))
    print(f"mix {lufs(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, worst word margin {worst:.1f} LU, {len(CUES)} cues")


if __name__ == "__main__":
    main()
