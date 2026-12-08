# Video 01 music, v5 (owner 2026-11-29: energetic scenes get fitting beats). ALL ORIGINAL, synthesized here with the
# synth / drum / chip voices of music02.py and instruments.py: no real songs, melodies, basslines or samples. Every part
# is diegetic or scene-bound and short; mix01.py ducks it under the voice (and dips it further wherever a word needs room).
#   game_theme    320-436  the block game is playing its "king of the server" chip tune (150 BPM, beat = 12 frames,
#                          fanfare hit on "glorious"), tape-stops as we leave the game and the counter winds to $0
#   meme_phone    631-750  the $HUSS meme video: a bouncy 112.5-BPM beat (beat = 16 frames, kick on the mascot's
#                          landings) out of a phone speaker (band-limited, a bit driven)
#   win_stream    750-869  the meme beat breaks out of the phone: riser + snare roll under the rocket, drop on "TEN",
#                          a half-time trap groove through the $10M win and her livestream; tape-stops into "For now..."
#   lonely_chip  1504-1590 a year later: the game tune, thin and echoing in the empty server, on Alpha's dance taps (beat = 15)
#   course_jingle 1676-1709 the ring light clicks on: her cheesy "course" intro (claps + major stabs + ta-da)
#   rv_radio     1805-1865 Florida: an original surf-pop lick on the RV's radio, receding with the RV
#   python tools/audio/music01.py   -> videos/01-million/audio/music.wav (before ducking) + the part table
import hashlib
import os
import sys
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, peq, colored, smooth_noise, fades, phase, modal, pan, st, widen, place,
                 make_ir, convolve_st, integrated, momentary_max, write_wav)
import instruments as I
import beats01
import music02 as M
from music02 import Part, synth, chord, kick, k808, clap, hat, shaker, chip, chip_noise, crush, tape_stop, pump, riser

BT = beats01.Beats()
B = BT.B
FPS = beats01.FPS
N = ns(BT.DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(beats01.ROOT, "videos", "01-million", "audio")
m2f = I.m2f

# the game's own tune (8th-note steps: (step, midi, length in 8ths)), C major; reused, thinned, a year later
TUNE = [(0, 79, 1), (1, 84, 1), (2, 88, 2), (4, 86, 1), (5, 84, 1), (6, 83, 1), (7, 84, 1), (8, 86, 2), (10, 83, 1), (11, 79, 1),
        (12, 81, 1), (13, 83, 1), (14, 84, 2), (16, 88, 1), (17, 91, 1), (18, 89, 1), (19, 88, 1), (20, 86, 2), (22, 84, 2)]


def marimba(f, vel=0.7, r=None, dur=0.5):
    r = r or rng(0)
    y = modal(dur, [(f, 1.0, 0.22 * (440 / f) ** 0.3), (f * 3.93, 0.25 * vel, 0.04), (f * 9.5, 0.08 * vel, 0.012)], r)
    y += hp(r.standard_normal(ns(dur)), 2500) * np.exp(-tt(dur) / 0.0008) * 0.15
    return fades(y * vel, 0.0005, 0.03)


def echo(x, d, fb=0.4, taps=4, lpf=3000.0):
    y = x.copy()
    k = ns(d)
    z = x
    for i in range(1, taps + 1):
        z = lp(z, lpf, 1) * fb
        y[:, k * i:] += z[:, : y.shape[1] - k * i]
    return y


def phone_speaker(x, r):
    """a phone held at arm's length: mono, 450 Hz - 6.5 kHz, a little driven, a presence bump"""
    m = x.mean(0) if x.ndim == 2 else x
    m = lp(hp(m, 450, 2), 6500, 2)
    m = peq(m, 2200, 4, 0.9)
    pk = np.abs(m).max() + 1e-9
    m = np.tanh(1.6 * m / pk) * pk / 1.6
    return st(m)


def am_radio(x, r):
    m = x.mean(0) if x.ndim == 2 else x
    m = lp(hp(m, 380, 2), 3300, 2)
    pk = np.abs(m).max() + 1e-9
    m = np.tanh(1.3 * m / pk) * pk / 1.3
    n = len(m)
    m += bp(r.standard_normal(n), 1500, 3000, 1) * 0.004 * pk + hp(colored(n, r, 0.0), 2500) * (r.uniform(size=n) < 0.0008) * 0.05 * pk
    return m


# ================================================================ the parts
def game_theme():
    r = rng(201)
    beat = 12
    g0 = B["cheer"] - 2 * beat                       # downbeat of the fanfare = "glorious"
    end = B["react"] + 12
    P = Part("game_theme", g0, end, -7, desc="block-game chip tune, 150 BPM (C / F / G / C), fanfare on 'glorious', tape-stops on the cut back "
             "to the plaza while the counter winds to $0")
    prog = [(48, (60, 64, 67)), (53, (60, 65, 69)), (55, (59, 62, 67)), (48, (60, 64, 67)), (53, (60, 65, 69)), (55, (59, 62, 67))]
    nb = int((end - g0) / beat) + 1
    for bi in range(nb):
        f = g0 + bi * beat
        root, ch = prog[(bi // 2) % len(prog)]
        for h in range(2):
            P.put(chip(m2f(root - 12 + (12 if h else 0)), 0.17, "tri", 0.9), f + h * beat / 2, 0.55)
        if bi % 2 == 0:
            P.put(chip(m2f(48), 0.05, "tri", 0.9, slide=lambda t: 2 ** (-24 * t / 0.05 / 12)), f, 0.6)
        else:
            P.put(chip_noise(0.6, 0.1, 7000, r, 0.035), f, 0.35)
        for h in range(2):
            P.put(chip_noise(0.3, 0.03, 16000, r, 0.008), f + h * beat / 2, 0.22, 0.3)
        for k in range(4):
            P.put(chip(m2f(ch[k % 3] + 12), 3 / 30.0 * 0.8, 0.125, 0.3), f + k * 3, 0.16, -0.3)
    # fanfare hit on "glorious": chord + noise crash
    for j, m in enumerate((72, 76, 79, 84)):
        P.put(chip(m2f(m), 0.3, 0.25, 0.5, 0.06, vib=20), B["cheer"], 0.22, (j - 1.5) * 0.25)
    P.put(chip_noise(0.7, 0.5, 6000, r, 0.2), B["cheer"], 0.35)
    for st_, m, d in TUNE:
        f = B["cheer"] + 6 + st_ * beat / 2
        if f < end - 2:
            P.put(chip(m2f(m), d * (beat / 2) / FPS * 0.85, 0.5, 0.5, 0.02, vib=12 if d > 1 else 0), f, 0.3, 0.15)
    P.x = tape_stop(P.x, M.S(B["react"]) - P.t0, M.S(end - B["react"]))
    P.end_at(end, 0.02)
    return [P]


def meme_phone():
    r = rng(211)
    beat = 16
    a, end = B["coin"], B["chart"]
    g0 = a + 8                                        # kicks on the mascot's landings
    P = Part("meme_phone", a, end, -7, desc="the meme video's own bouncy beat (112.5 BPM, F / Dm / Bb / C), kick on the mascot's landings, "
             "marimba hook, out of the phone speaker; cut with the screen")
    x = Part("tmp", a, end + 16, 0)
    prog = [(41, (65, 69, 72)), (38, (62, 65, 69)), (46, (62, 65, 70)), (48, (64, 67, 72))]
    hook = [72, None, 77, 79, 81, 79, 77, 74, 72, 74, 77, None, 81, 84, 81, 79]
    for bi in range(-1, int((end - g0) / beat) + 2):
        f = g0 + bi * beat
        bar, pos = divmod(bi, 4)
        root, ch = prog[bar % 4]
        x.put(kick(0.9, 50, 150, 0.22, 0.4, r), f, 0.5)
        if pos == 0:
            x.put(k808(m2f(root), 0.45, 0.9), f, 0.45)
        if pos == 2:
            x.put(k808(m2f(root), 0.2, 0.7), f + beat * 0.75, 0.35)
        if pos in (1, 3):
            x.put(clap(0.8, r), f, 0.35)
        for h in range(4):
            x.put(hat(0.35 if h % 2 == 0 else 0.22, r), f + h * beat / 4, 0.3)
        for h in range(2):
            m = hook[(bi * 2 + h) % len(hook)]
            if m is not None:
                x.put(marimba(m2f(m), 0.8, r), f + h * beat / 2, 0.4)
        x.put(chord(ch, beat / FPS * 0.4, voices=2, spread=10, kind="square", fc=1800, att=0.003, dec=0.12, sus=0.3, rel=0.05, r=r), f + beat / 2, 0.12)
    P.x = phone_speaker(x.x[:, : P.x.shape[1]], r)
    P.end_at(end, 0.01)
    return [P]


def win_stream():
    r = rng(221)
    beat = 16
    a, drop, end = B["chart"], B["ten"], B["forNow"]
    P = Part("win_stream", a, end, -4, desc="the beat breaks out of the phone: riser + snare roll under the rocket, drop on 'TEN', half-time "
             "trap groove (Am / F / C / G) through the $10M and the livestream, tape-stop into 'For now...'")
    t_b = M.S(drop - a)
    P.put(riser(t_b, r, 400, 7000, (m2f(57), m2f(81))), a, 0.35)
    t = 0.0
    while t < t_b:
        u = t / t_b
        P.put(I.snare(0.35 + 0.5 * u, r, 0.2), M.S(a) + t, 0.3, 0.0, sec=True)
        t += M.S(beat) / (4 if u < 0.5 else 8)
    for k in range(int((drop - a) / (beat / 2))):
        P.put(lp(kick(0.8, 50, 140, 0.2, 0.2, r), 500, 2), a + k * beat / 2, 0.35)
    P.put(k808(m2f(33), 1.1, 1.0, 0.9), drop, 0.6)
    P.put(widen(I.cymbal(0.9, r, 2.0), r, 7, 1.0), drop, 0.3)
    chords = [(45, (69, 72, 76)), (41, (69, 72, 77)), (48, (67, 72, 76)), (43, (67, 71, 74))]
    arp = [0, 1, 2, 1]
    nb = int((end - drop) / beat) + 1
    for bi in range(nb):
        f = drop + bi * beat
        if f >= end:
            break
        root, ch = chords[(bi // 2) % 4]
        if bi % 2 == 0:
            P.put(k808(m2f(root - 12), 0.5, 0.9), f, 0.5)
            P.put(kick(1.0, 46, 160, 0.25, 0.3, r), f, 0.45)
        else:
            P.put(clap(0.9, r), f, 0.4)
            P.put(I.snare(0.5, r, 0.18), f, 0.15)
            P.put(kick(0.7, 46, 160, 0.2, 0.3, r), f + beat * 0.75, 0.3)
        for h in range(4 if bi % 4 != 3 else 8):
            P.put(hat(0.32 if h % 2 == 0 else 0.2, r), f + h * beat / (4 if bi % 4 != 3 else 8), 0.3, 0.25)
        st_ = chord(ch, beat / FPS * 0.35, voices=4, spread=16, kind="saw", fc=3600, att=0.002, dec=0.12, sus=0.4, rel=0.06, r=r)
        P.put(st_, f + beat / 2, 0.2)
        for h in range(4):
            P.put(synth(m2f(ch[arp[h]] + 12), 0.08, "square", 4200, 0.25, 0.002, 0.06, 0.3, 0.03, 0.5, r), f + h * beat / 4, 0.12, 0.35 * (1 if h % 2 else -1))
    stop0 = end - 8
    P.x = tape_stop(P.x, M.S(stop0) - P.t0, M.S(end - stop0))
    P.end_at(end, 0.02)
    return [P]


def lonely_chip():
    r = rng(231)
    beat = 15
    a, end = B["yAlpha"], B["yZ"]
    g0 = a + 14                                        # Alpha's dance taps
    P = Part("lonely_chip", a, end, -12, desc="a year later: the game tune thin and echoing in the empty server (triangle + soft pulse), on Alpha's dance taps")
    nb = int((end - g0) / beat) + 2
    for bi in range(-1, nb):
        f = g0 + bi * beat
        root = (48, 53, 55, 48)[(bi // 2) % 4]
        P.put(chip(m2f(root - 12), 0.2, "tri", 0.8), f, 0.5)
    for st_, m, d in TUNE[:14]:
        f = g0 + st_ * beat / 2
        if f < end - 2:
            P.put(chip(m2f(m), d * (beat / 2) / FPS * 0.7, 0.25, 0.35, 0.05), f, 0.3, 0.2)
    P.x = echo(P.x, 0.28, 0.45, 4, 2500)
    P.gain_curve([(a, 0.0), (a + 10, 1.0), (end - 3, 1.0), (end, 0.0)])
    return [P]


def course_jingle():
    r = rng(241)
    a, end = B["course"] + 1, B["yMill"]
    P = Part("course_jingle", a, end, -8, "mom", desc="ring light on: her cheesy 'course' intro (two claps, C major 7 stabs, a ta-da)")
    for k, f in enumerate((a, a + 6)):
        P.put(clap(0.9, r), f, 0.4)
    for k, f in enumerate((a + 2, a + 8, a + 14)):
        P.put(chord((72, 76, 79, 83), 0.12, voices=3, spread=14, kind="saw", fc=4000, att=0.002, dec=0.1, sus=0.5, rel=0.06, r=r), f, 0.25)
    P.put(chord((72, 76, 79, 84), 0.45, voices=3, spread=14, kind="square", fc=3000, att=0.004, dec=0.3, sus=0.6, rel=0.2, r=r), a + 20, 0.25)
    P.put(I.glock(m2f(96), 0.6, r, 0.8), a + 20, 0.2, 0.3)
    room = make_ir(0.4, 13, pre=0.004, hf=1.6)
    P.x = P.x + 0.25 * convolve_st(P.x, room)[:, : P.x.shape[1]]
    P.end_at(end, 0.03)
    return [P]


def rv_radio():
    r = rng(251)
    beat = 12
    a, end = B["yBoomer"], B["who"]
    P = Part("rv_radio", a, end, -10, desc="Florida: an original surf-pop lick on the RV's AM radio (E minor, 150 BPM), receding with the RV")
    x = Part("tmp", a, end, 0)
    riff = [64, 67, 69, 71, 74, 71, 69, 67, 64, None, 62, 64, 67, None, 64, None]
    for bi in range(int((end - a) / beat) + 1):
        f = a + bi * beat
        if bi % 2:
            x.put(I.brush(0.5, r, 0.2), f, 0.4)
        else:
            x.put(kick(0.7, 55, 120, 0.18, 0.1, r), f, 0.5)
        x.put(I.brush(0.25, r, 0.1), f + beat / 2, 0.3)
        x.put(I.pluck(m2f((40, 40, 43, 45)[(bi // 2) % 4]), 0.8, r, 0.35, 0.3), f, 0.5)
        for h in range(2):
            m = riff[(bi * 2 + h) % len(riff)]
            if m is not None:
                g = I.pluck(m2f(m), 0.8, r, 0.4, 0.8)
                tl = np.arange(len(g)) / SR
                x.put(g * (0.75 + 0.25 * np.sin(TAU * 7 * tl)), f + h * beat / 2, 0.45)
    y = am_radio(x.x, r)
    P.x = st(y[: P.x.shape[1]])
    tq = P.t0 + np.arange(P.x.shape[1]) / SR
    P.x *= (np.interp(tq, [M.S(a), M.S(end)], [1.0, 0.15]) ** 1.5)[None, :]
    P.end_at(end, 0.02)
    return [P]


PARTS = [game_theme, meme_phone, win_stream, lonely_chip, course_jingle, rv_radio]


def source_hash():
    h = hashlib.sha1()
    for f in ("music01.py", "music02.py", "dsp.py", "instruments.py", "sfx01_gen.py", "beats01.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(repr(sorted(B.items())).encode())
    return h.hexdigest()[:12]


def render(v_ref, log=print):
    """all parts, each levelled to its LU vs the voice (integrated, or max momentary for stings) -> (stereo, parts)"""
    out = np.zeros((2, N))
    parts = []
    for fn in PARTS:
        for p in fn():
            cur = integrated(p.x) if p.mode == "int" else momentary_max(p.x)
            g = v_ref + p.level - cur if np.isfinite(cur) else 0.0
            p.gain = g
            place(out, p.x * dbg(g), p.t0)
            parts.append(p)
        log(f"music: {fn.__name__} done")
    out = hp(out, 30, 2)
    return fades(out, 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix01
    v = st(mix01.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<14} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
