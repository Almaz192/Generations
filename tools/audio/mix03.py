# Video 03 "Home Before Dark" sound: voice (gain only) + key SFX (ElevenLabs recordings, videos/03-home-before-dark/
# audio/el/) + location beds (sunset birds, dusk crickets, party walla, room tones) + small synth details (UI blips,
# CRT game bleeps, era-change swells) + our own party beat at the backyard (2017) and the tinny story audio on mom's
# phone. Everything is placed on the word beats of app/src/videos/gen03/timeline.ts (beats03_dump.ts), so a new take
# moves the sound with it. Beds and SFX duck under the voice; a safety pass keeps every word >= PROTECT_LU above the
# background in the speech band. Master -14 LUFS integrated, true peak <= -1.2 dBTP, exactly the video length.
#   source tools/env.sh; python tools/audio/mix03.py   -> audio/{mix,sfx,music}.wav, audio/stems/*, audio/cues03.txt
import json
import os
import subprocess
import numpy as np
from scipy import signal
from dsp import SR, ns, dbg, lp, hp, bp, rng, place, read_wav, write_wav, integrated, true_peak, st, fades, widen, momentary
import instruments as I
from music02 import kick, clap, hat, synth, k808, pump

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")).replace("\\", "/")  # <ROOT>/Generations
VID = f"{ROOT}/videos/03-home-before-dark"
EL = f"{VID}/audio/el"
AUD = f"{VID}/audio"
FPS = 30
TARGET, CEIL = -14.0, -2.0          # -2 dBTP: AAC adds up to ~1 dB of peak in the mp4 / phone copies
PROTECT_LU = 6.0


def beats():
    out = subprocess.run(["npx", "tsx", f"{ROOT}/tools/audio/beats03_dump.ts"], cwd=f"{ROOT}/app", capture_output=True, text=True, shell=True)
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
    place(beds, bed("amb_suburb_sunset", 0, T("s6", 6), R(-17), fin=0.05), 0)
    place(beds, bed("amb_dusk_crickets", T("s6"), T("s10a", 6), R(-17)), T("s6"))
    place(beds, bed("amb_dusk_crickets", T("dark", -6), T("s3", 6), R(-22), fin=0.5, fout=0.3, off=4.0), T("dark", -6))   # hook: dusk falls on "dark"
    room02 = hp(lp(rng(2).standard_normal((2, ns(T("s13", 6) - T("s10a")))), 600, 2), 60, 2)
    place(beds, fades(at_lufs(room02, R(-26), "int"), 0.3, 0.3), T("s10a"))
    room17 = hp(lp(rng(3).standard_normal((2, ns(T("s14b") - T("s13")))), 500, 2), 60, 2)
    place(beds, fades(at_lufs(room17, R(-26), "int"), 0.3, 0.2), T("s13"))
    place(beds, bed("amb_party_walla", T("s14b", -4), T("s16", 2), R(-20), fin=0.15, fout=0.12), T("s14b", -4))
    place(beds, fades(at_lufs(room17[:, :ns(T("s17") - T("s16"))], R(-26), "int"), 0.1, 0.2), T("s16"))
    place(beds, bed("amb_suburb_sunset", T("s17"), DUR, R(-17), fin=0.4, fout=0.02, off=0.0), T("s17"))

    # ---------------- era-change swells (under the crossfades)
    for k in ("s3", "s6", "s10a", "s13", "s17"):
        x, t = swell(T(k, 4), R(-24))
        place(fx, x, t)

    # ---------------- hook
    sfx(fx, "pigeon_coo", T(8), R(-16), note="pigeon on the lamp")
    sfx(fx, "bulb_flicker_on", T("dark", -4), R(-12), note="the lamp comes on")
    sfx(fx, "bmx_skid", T("darkEnd", 4), R(-15), note="kid stops")
    sfx(fx, "whistle", T("one"), R(-19), lpf=3500, note="distant 1962 whistle")
    sfx(fx, "mom_yell_porch", T("one", 6), R(-22), lpf=3000, note="distant 1984 yell")
    # ---------------- 1962
    sfx(fx, "whistle", T("fingersEnd", -2), R(-3), note="THE whistle (key)")
    sfx(fx, "whistle", T("s4", 6), R(-16), lpf=2000, note="the whistle three streets away")
    sfx(fx, "ball_drop_bounce", T("away"), R(-10), note="ball dropped")
    sfx(fx, "kids_run_sidewalk", T("away", 8), R(-16), maxdur=1.6, note="he runs")
    sfx(fx, "dog_run_porch", T("s5", 2), R(-8), note="the beagle (key)")
    # ---------------- 1984
    sfx(fx, "bmx_skid", T("rule", 4), R(-10), note="BMX stops")
    sfx(fx, "sodium_lamp_on", T("streetlights", -4), R(-8), note="sodium hum on (key)")
    sfx(fx, "mom_yell_porch", T("porchEnd", -2), R(-6), note="JENNIFER! (key)")
    sfx(fx, "kids_run_sidewalk", T("ran"), R(-8), note="five Jennifers run")
    # ---------------- 2002
    game = crt_game(0, T("s13") - T("s10a"), rng(5))
    gm = at_lufs(st(game), R(-21), "int")
    gm[:, ns(T("s10b") - T("s10a")):ns(T("s11") - T("s10a"))] *= 0.0                 # not in the kitchen
    place(mus, fades(gm, 0.2, 0.3), T("s10a"))
    sfx(fx, "gamepad_mash", T("s10a", 4), R(-14), note="controllers")
    sfx(fx, "gamepad_mash", T("s11", 6), R(-18), note="controllers (soft)")
    sfx(fx, "cordless_dial", T("s10b", 2), R(-12), note="mom dials")
    sfx(fx, "phone_vibrate_carpet", T("s11"), R(-6), note="1 missed call buzz (key)")
    sfx(fx, "phone_vibrate_carpet", T("s12"), R(-5), note="3 missed calls buzz (key)")
    sfx(fx, "door_bolt_out", T("grounded", 4), R(-7), note="he bolts")
    # ---------------- 2017
    place(fx, at_lufs(blip(1500, 1900, 0.08), R(-16)), T("live", 2)); CUES.append((T("live", 2), "map ping"))
    rust = fades(bp(rng(9).standard_normal(ns(0.5)), 800, 6000) * np.hanning(ns(0.5)), 0.01, 0.05)
    place(fx, at_lufs(widen(rust, rng(9)), R(-16)), T("phone", -4)); CUES.append((T("phone", -4), "pillow rustle"))
    beat = party_beat(0, T("s16") - T("s14b", -6))
    beat = at_lufs(beat, R(-13), "int")
    place(mus, fades(beat, 0.25, 0.1), T("s14b", -6)); CUES.append((T("s14b", -6), "own party beat 118 BPM"))
    place(fx, at_lufs(blip(900, 1400, 0.07), R(-14)), T("story", -2)); CUES.append((T("story", -2), "story post tap"))
    place(fx, at_lufs(blip(1400, 2100, 0.16), R(-14)), T("story", 8)); CUES.append((T("story", 8), "posted whoosh-pop"))
    tiny = hp(lp(party_beat(0, T("s17") - T("s16")), 3500, 2), 900, 2)               # the party through her phone speaker
    place(mus, fades(at_lufs(tiny, R(-22), "int"), 0.05, 0.1), T("s16")); CUES.append((T("s16"), "story audio from mom's phone"))
    sfx(fx, "car_keys_grab", T("live2", 4), R(-6), note="car keys (key)")
    # ---------------- 2026
    place(fx, at_lufs(blip(2000, 2000, 0.12), R(-16)), T("s18", 6)); CUES.append((T("s18", 6), "tracker ping"))
    place(fx, at_lufs(blip(2000, 2000, 0.12), R(-19)), T("s18", 30))
    sfx(fx, "chips_chew", T("s19", 6), R(-10), note="chips crunch")
    sfx(fx, "pigeon_coo", T("s19", 26), R(-15), note="pigeon")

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
    with open(f"{AUD}/cues03.txt", "w", encoding="utf-8") as fh:
        for t, c in sorted(CUES):
            fh.write(f"{t:7.2f}s  f{int(round(t * FPS)):5d}  {c}\n")
    wm = word_margins(voice, fx_d + beds_d + mus_d)
    worst = min(wm, key=lambda q: q[3])
    worst = worst[3]
    print("tightest words:", ", ".join(f"{q[0]['w']}@{q[0]['start']:.2f}s {q[3]:.1f}" for q in sorted(wm, key=lambda q: q[3])[:5]))
    print(f"mix {lufs(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, worst word margin {worst:.1f} LU, {len(CUES)} cues")


if __name__ == "__main__":
    main()
