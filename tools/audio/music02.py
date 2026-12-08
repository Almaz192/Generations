# Video 02 music ("Every Generation Runs America for a Day"): ALL ORIGINAL, synthesized here (own additive synth voices,
# drums, e-piano, chip voices + instruments.py brass / timpani / pads / bells). No real songs, melodies, basslines or
# anthems: every chord progression is a generic one, every line is written here. Parts are timed to the edit
# (beats02.py) and levelled against the voice; mix02.py ducks them under the voice.
#   hook      150-BPM E-minor chase punching on frame 0 (beat = 12 frames), stop-time hit on the body-check, a
#             musical-chairs oom-pah + tick-tock that tape-stops into the lineup drone, DESTROYS hit + dark 16ths under
#             the windows, the midnight hit, wind-down to silence before the black
#   70s       brass "ta-DAA" sting, a 100-BPM Rhodes lounge bed killed by the fist slam, timpani rolls + brass hits on the
#             stamp and the arrow, choked on "Nobody" (the generals' awkward silence has no music)
#   80s       gated-snare synth-brass sting, a 16th sequencer bed (grid 482 + 15k: the 1985 stamp and the doors land on
#             beats), stadium swell + tom fill, then the 80s synth-pop groove from "stands" (downbeat 780, 120 BPM)
#   wellness  singing bowl + pad sting, soft pad / kalimba / shaker at 75 BPM, mute on the empty office, the pad wobbles
#             on the eye twitch
#   gen z     hyperpop sting (bitcrushed 32nd arp + 808 + stutter), a light 128.6-BPM beat (grid 1553 + 14k) that drops
#             out on REJECTED and rises to PASSED, then the club beat: filtered build, drop on "party" (1553), downbeats
#             on the strobe flashes 1553 / 1567 / 1581 / 1595
#   alpha     chip "level start" sting, a 150-BPM chiptune bed, news-style ostinato under the 9 PM address, podium
#             tension, silence before "Six", a chip fanfare after "seven", a descending "game over" + tape stop on the
#             crash; nothing over the blackout (the black end is silent and loops into the hook)
#   python tools/audio/music02.py   -> videos/02-america/audio/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, peq, colored, smooth_noise, fades, shape, phase, pan, st, widen, place,
                 make_ir, convolve_st, integrated, momentary_max, write_wav)
import instruments as I
import sfx01_gen as X
import beats02

BT = beats02.Beats()
B, E = BT.B, BT.EV
FPS = beats02.FPS
N = ns(BT.DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(beats02.VID, "audio")
m2f = I.m2f


def S(f):
    return f / FPS


# ================================================================ synth voices
def Hlp(x, res=0.0, slope=4.0):
    """2-pole-ish low-pass magnitude at ratio x = f / fc, with an optional resonance bump"""
    x = np.maximum(x, 1e-4)
    return 1 / np.sqrt(1 + x ** slope) * (1 + res * np.exp(-0.5 * (np.log2(x) / 0.2) ** 2))


def adsr(n, att, dec, sus, gate, rel):
    t = np.arange(n) / SR
    e = np.where(t < att, t / max(att, 1e-4), sus + (1 - sus) * np.exp(-(t - att) / max(dec, 1e-4)))
    g = ns(gate)
    if g < n:
        e[g:] = e[min(g, n - 1)] * np.exp(-(t[g:] - gate) / max(rel, 1e-4))
    return e


def synth(f, dur, kind="saw", fc=2500.0, res=0.0, att=0.004, dec=0.25, sus=0.6, rel=0.08, vel=1.0, r=None, cents=0.0, fenv=None,
          fmax=12000.0, pw=0.5, vib=0.0, bend=None, kmax=90):
    """one subtractive-style voice made additively: the harmonics of `kind` (saw / square / pulse / tri) through a
    time-varying low-pass (fc * fenv(t)); bend(t) = pitch multiplier curve; vib = vibrato depth in cents"""
    r = r or rng(0)
    n = ns(dur + 5 * rel)
    t = np.arange(n) / SR
    fr = f * 2 ** (cents / 1200) * (np.ones(n) if bend is None else bend(t))
    if vib:
        fr = fr * 2 ** (vib / 1200 * np.sin(TAU * 5.5 * t + r.uniform(0, TAU)) * np.clip(t / 0.25, 0, 1))
    ph = phase(fr) + r.uniform(0, TAU)
    fcv = fc * (fenv(t) if fenv is not None else 1.0)
    K = int(max(1, min(kmax, fmax / max(f, 20))))
    y = np.zeros(n)
    for k in range(1, K + 1):
        if kind == "saw":
            a = 1.0 / k
        elif kind == "square":
            if k % 2 == 0:
                continue
            a = 1.0 / k
        elif kind == "pulse":
            a = abs(np.sin(np.pi * k * pw)) / k
        elif kind == "tri":
            if k % 2 == 0:
                continue
            a = (1.0 if (k // 2) % 2 == 0 else -1.0) / k ** 2
        else:
            a = 1.0 if k == 1 else 0.0
        if a == 0:
            continue
        y += a * Hlp(k * fr / fcv, res) * np.sin(k * ph)
    return y * adsr(n, att, dec, sus, dur, rel) * vel


def stack(f, dur, voices=3, spread=12.0, r=None, **kw):
    """detuned unison (supersaw-ish) -> stereo"""
    r = r or rng(0)
    out = None
    for i in range(voices):
        c = 0.0 if voices == 1 else spread * (2 * i / (voices - 1) - 1)
        y = synth(f, dur, r=r, cents=c, **kw)
        s = pan(y, 0.0 if voices == 1 else 0.8 * (2 * i / (voices - 1) - 1))
        out = s if out is None else out + s
    return out / np.sqrt(voices)


def chord(notes, dur, **kw):
    out = None
    for m in notes:
        s = stack(m2f(m), dur, **kw)
        out = s if out is None else out + s
    return out / np.sqrt(len(notes))


def epiano(f, dur, vel=0.6, r=None, rel=0.25):
    """Rhodes-like e-piano: 1:1 FM 'bark' that softens, tine partial, stereo tremolo"""
    r = r or rng(0)
    n = ns(dur + rel * 4)
    t = np.arange(n) / SR
    ph = TAU * f * t + r.uniform(0, TAU)
    idx = (0.6 + 1.6 * vel) * np.exp(-t / 0.09) + 0.25
    y = np.sin(ph + idx * np.sin(ph)) * np.exp(-t / (1.6 * (220 / f) ** 0.3))
    y += 0.12 * vel * np.sin(TAU * f * 7.1 * t) * np.exp(-t / 0.03)
    e = np.ones(n)
    g = ns(dur)
    e[g:] = np.exp(-(t[g:] - dur) / rel)
    y *= e * (1 - np.exp(-t / 0.002)) * vel
    trem = 0.5 + 0.5 * np.sin(TAU * 4.2 * t)
    return np.stack([y * (0.6 + 0.4 * trem), y * (1.0 - 0.4 * trem)])


# ================================================================ drums
def kick(vel=1.0, f0=48.0, f1=150.0, decay=0.32, click=0.35, r=None, tau=0.035):
    r = r or rng(0)
    d = decay * 3
    t = tt(d)
    f = f0 + (f1 - f0) * np.exp(-t / tau)
    y = np.sin(phase(f)) * np.exp(-t / decay)
    y += hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.0015) * click
    return fades(np.tanh(1.4 * y) * vel, 0.0005, 0.03)


def k808(f, dur=0.9, vel=1.0, glide=1.0):
    t = tt(dur)
    fr = f * (1 + 0.6 * np.exp(-t / 0.02)) * (1 + (glide - 1) * np.clip(t / dur, 0, 1))
    y = np.sin(phase(fr)) * np.exp(-t / (dur * 0.45))
    return fades(np.tanh(2.0 * y) * vel, 0.0005, 0.05)


_GATE_IR = None


def snare80(vel=1.0, r=None, gate=0.24, tune=1.0):
    """80s gated-reverb snare: snare + noise into a dense room, then a hard gate"""
    global _GATE_IR
    r = r or rng(0)
    if _GATE_IR is None:
        _GATE_IR = make_ir(1.4, 77, pre=0.002, hf=0.8)
    dry = I.snare(vel, r, 0.3, tune=tune, snappy=1.1)
    nz = bp(r.standard_normal(len(dry)), 400, 9000, 1) * np.exp(-tt(len(dry) / SR) / 0.05) * 0.5 * vel
    x = dry + nz
    wet = convolve_st(np.pad(x, (0, ns(gate + 0.1))), _GATE_IR)
    n = wet.shape[1]
    t = np.arange(n) / SR
    g = np.clip((gate - t) / 0.015, 0, 1)
    out = st(np.pad(x, (0, n - len(x)))) * 0.9 + wet * 0.9 * g[None, :]
    return out


def clap(vel=1.0, r=None):
    r = r or rng(0)
    d = 0.35
    n = ns(d)
    y = np.zeros(n)
    for k, dt in enumerate((0.0, 0.009, 0.019, 0.03)):
        L = ns(0.012 if k < 3 else 0.25)
        tl = np.arange(L) / SR
        b = bp(r.standard_normal(L), 900, 4500, 2) * np.exp(-tl / (0.004 if k < 3 else 0.06))
        X._pm(y, b * (0.7 if k < 3 else 1.0), dt)
    return widen(y * vel, r, 8, 0.8)


HAT_F = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]


def hat(vel=0.5, r=None, open_=False):
    r = r or rng(0)
    d = 0.32 if open_ else 0.06
    n = ns(d)
    t = np.arange(n) / SR
    m = sum(np.sign(np.sin(TAU * f * 1.0 * t + r.uniform(0, TAU))) for f in HAT_F)
    y = hp(m * 0.3 + r.standard_normal(n) * 0.6, 7000, 2) * np.exp(-t / (0.11 if open_ else 0.014))
    return fades(y * vel, 0.0003, 0.01)


def tom(f, vel=0.8, r=None, gate=None):
    r = r or rng(0)
    d = 0.5
    t = tt(d)
    y = np.sin(phase(f * (1 + 0.5 * np.exp(-t / 0.03)))) * np.exp(-t / 0.22)
    y += bp(r.standard_normal(len(t)), 300, 3000, 1) * np.exp(-t / 0.02) * 0.4
    if gate:
        y *= np.clip((gate - t) / 0.02, 0, 1)
    return fades(y * vel, 0.0005, 0.02)


def shaker(vel=0.3, r=None):
    r = r or rng(0)
    d = 0.09
    t = tt(d)
    return bp(r.standard_normal(len(t)), 3000, 11000, 1) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * vel


# ================================================================ chip voices (NES-like)
def chip(f, dur, duty=0.5, vel=0.5, rel=0.02, vib=0.0, slide=None):
    n = ns(dur + rel)
    t = np.arange(n) / SR
    fr = np.full(n, float(f)) if slide is None else f * slide(t)
    if vib:
        fr = fr * 2 ** (vib / 1200 * np.sin(TAU * 6 * t) * np.clip((t - 0.12) / 0.1, 0, 1))
    ph = phase(fr)
    K = int(min(60, 10000 / f))
    y = sum(abs(np.sin(np.pi * k * duty)) / k * np.sin(k * ph) * (k * fr < 11000) for k in range(1, K + 1)) if duty != "tri" else None
    if duty == "tri":
        y = sum((1.0 if (k // 2) % 2 == 0 else -1.0) / k ** 2 * np.sin(k * ph) for k in range(1, 30, 2))
    e = np.ones(n)
    g = ns(dur)
    e[g:] = np.clip(1 - (t[g:] - dur) / rel, 0, 1)
    y = np.round(y * e * 15) / 15                                # 4-bit volume steps
    return lp(y, 9000, 1) * vel


def chip_noise(vel=0.5, dur=0.08, rate=12000.0, r=None, tau=0.03):
    r = r or rng(0)
    n = ns(dur)
    step = max(1, int(SR / rate))
    v = np.repeat(np.sign(r.standard_normal(n // step + 1)), step)[:n]
    return v * np.exp(-tt(dur) / tau) * vel


def crush(x, bits=6, hold=4):
    y = np.round(x * 2 ** (bits - 1)) / 2 ** (bits - 1)
    if hold > 1:
        idx = (np.arange(y.shape[-1]) // hold) * hold
        y = y[..., idx]
    return y


# ================================================================ time effects
def tape_stop(x, t_start, t_dur):
    """everything after t_start slows to a stop over t_dur (pitch and speed fall together), silence after"""
    n = x.shape[1]
    t = np.arange(n) / SR
    u = np.clip((t - t_start) / t_dur, 0, 1)
    p = np.where(t < t_start, t, t_start + t_dur / 3 * (1 - (1 - u) ** 3))
    y = np.stack([np.interp(p * SR, np.arange(n), x[c]) for c in range(2)])
    y *= np.clip((1 - u) / 0.12, 0, 1) ** 0.5
    y[:, t >= t_start + t_dur] = 0.0
    return lp(y, 9000, 1) if t_dur > 0 else y


def wobble(x, t_start, dur, cents=35.0, rate=6.5):
    """pitch wobble (modulated delay) from t_start for dur s, decaying"""
    n = x.shape[1]
    t = np.arange(n) / SR
    u = np.clip((t - t_start) / dur, 0, 1)
    env = np.where(t < t_start, 0.0, np.exp(-3.0 * u) * (t < t_start + dur))
    D = (2 ** (cents / 1200) - 1) / (TAU * rate)
    d = D * np.sin(TAU * rate * (t - t_start)) * env
    p = (t - d) * SR
    return np.stack([np.interp(p, np.arange(n), x[c]) for c in range(2)])


def pump(n, t0, beat, depth=0.6, tau=0.12):
    """sidechain pump on a beat grid starting at t0"""
    t = np.arange(n) / SR
    ph = np.mod(t - t0, beat)
    return 1 - depth * np.exp(-ph / tau) * (t >= t0)


def riser(dur, r, f0=300.0, f1=6000.0, tone=None):
    n = ns(dur)
    t = np.arange(n) / SR
    fc = lambda T: f0 * (f1 / f0) ** np.clip(T / dur, 0, 1) ** 1.5
    y = shape(colored(n, r, 0.5), lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / fc(T)[None, :]) / 0.5) ** 2), 1024, 256)
    y *= np.clip(t / dur, 0, 1) ** 2
    if tone:
        y += np.sin(phase(tone[0] * (tone[1] / tone[0]) ** (t / dur))) * np.clip(t / dur, 0, 1) ** 2 * 0.15
    return widen(y, r, 9, 0.9)


# ================================================================ part container
class Part:
    """a stereo buffer for frames [f0, f1) (+ tail s); level = LU vs the voice; mode 'int' (integrated) or 'mom' (max momentary)"""

    def __init__(self, name, f0, f1, level, mode="int", tail=0.0, desc=""):
        self.name, self.f0, self.f1, self.level, self.mode, self.desc = name, f0, f1, level, mode, desc
        self.t0 = S(f0)
        self.x = np.zeros((2, ns(S(f1 - f0) + tail)))

    def put(self, sig, frame, gain=1.0, p=0.0, sec=False):
        sig = np.asarray(sig, float)
        sig = pan(sig, p) if sig.ndim == 1 else sig
        t = frame if sec else S(frame)
        place(self.x, sig, t - self.t0, gain)

    def end_at(self, frame, fade=0.02):
        """hard stop at `frame` (short fade before it)"""
        k = ns(S(frame) - self.t0)
        if 0 < k < self.x.shape[1]:
            f = ns(fade)
            self.x[:, max(0, k - f):k] *= np.linspace(1, 0, min(f, k))[None, :]
            self.x[:, k:] = 0.0

    def gain_curve(self, pts):
        """pts = [(frame, gain)] piecewise linear"""
        t = self.t0 + np.arange(self.x.shape[1]) / SR
        self.x *= np.interp(t, [S(p[0]) for p in pts], [p[1] for p in pts])[None, :]


# ================================================================ the parts
def brass_chord(P, notes, frame, dur, vel=0.9, gain=0.22, r=None, kind="stab", scoop=-12, rel=0.08, fall=0.0, spread=0.2):
    for j, m in enumerate(notes):
        P.put(I.brass(m2f(m), dur, vel, r, kind, scoop=scoop, rel=rel, fall=fall), frame, gain, (j - (len(notes) - 1) / 2) * spread)


def woodblock(r, f=1800.0, vel=0.6):
    y = X.modal(0.09, [(f, 1.0, 0.018), (f * 2.71, 0.35, 0.006), (f * 0.52, 0.25, 0.01)], r)
    y += hp(r.standard_normal(ns(0.09)), 3000) * np.exp(-tt(0.09) / 0.0006) * 0.4
    return fades(y * vel, 0.0, 0.01)


def sub_boom(f=41.2, dur=1.2, tau=0.55, drop=0.8):
    tl = tt(dur)
    return np.sin(phase(f * (1 + drop * np.exp(-tl / 0.03)))) * np.exp(-tl / tau)


def hook():
    """the new hook (acts/hook.tsx): an original 150-BPM E-minor chase that punches on frame 0 (beat = 12 frames, 16th =
    3), stop-time hit on the body-check, a musical-chairs oom-pah with tick-tock woodblock and a rising pop per swap that
    stops dead (tape stop) into the lineup, an ominous drone + riser, the DESTROYS hit and dark 16ths under the windows,
    the midnight hit, then the whole band winds down to silence before the black"""
    H = E["hk"]
    r = rng(1)
    beat, s16 = 12, 3
    # ------------------------------------------------ h-lawn + h-oval: the chase [0, chair)
    ch0 = H["chair"]
    A = Part("hook_chase", 0, ch0, -4, tail=0.6, desc="frame-0 punch, then an original 150-BPM E-minor chase (Em / C / D): 16th octave bass, kick, clap, hats, "
             "brass stabs in the voice gaps, fill into the Oval cut, stop-time brass hit + fall on the body-check")
    sv = E["hk_shove"]
    roots = lambda f: 40 if f < 24 else 36 if f < 36 else 38 if f < 48 else 40
    for i in range(int(ch0 / s16)):
        f = i * s16
        if sv - 1 <= f < sv + 2:                                   # stop-time on the hit
            continue
        m = roots(f) + (12 if i % 4 == 2 else 0)
        fc = 700 + 1900 * min(1.0, f / 36) if f < 36 else 1400 + 1200 * min(1.0, (f - 36) / 24)
        A.put(synth(m2f(m - 12), 0.09, "saw", fc, 0.5, 0.003, 0.07, 0.35, 0.03, 1.0 if i % 4 == 0 else 0.7, r), f, 0.45)
        A.put(synth(m2f(m - 24), 0.09, "sine", 300, 0, 0.003, 0.1, 0.6, 0.03, 0.6, r), f, 0.45)
    # the punch on frame 0
    A.put(kick(1.0, 44, 170, 0.4, 0.45, r), 0, 0.8)
    A.put(sub_boom(41.2, 1.0, 0.4), 0, 0.7)
    A.put(widen(I.cymbal(0.9, r, 1.8), r, 7, 1.0), 0, 0.35)
    brass_chord(A, (40, 52, 55, 59, 64), 0, 0.32, 1.0, 0.24, r, scoop=-8, rel=0.12)
    for f in range(beat, ch0, beat):
        A.put(kick(0.9, 48, 150, 0.26, 0.3, r), f, 0.6)
    for f in (12, 36, 60):
        A.put(clap(0.9, r), f, 0.45)
        A.put(I.snare(0.7, r, 0.25, tune=1.1), f, 0.35)
    for k, f in enumerate((27, 30, 33)):                        # fill into the Oval cut
        A.put(I.snare(0.4 + 0.15 * k, r, 0.2, tune=1.15), f, 0.35, 0.1)
    for i in range(int(ch0 / s16)):
        f = i * s16
        if sv - 1 <= f < sv + 2:
            continue
        if i % 4 == 2:
            A.put(hat(0.45, r, True), f, 0.3, 0.25)
        else:
            A.put(hat(0.35 if i % 2 else 0.22, r), f, 0.35, 0.25)
    A.put(widen(I.cymbal(0.7, r, 1.2), r, 7, 1.0), H["oval"], 0.25)
    # brass stabs in the voice gaps (Em / C / D) + the burst kick
    brass_chord(A, (52, 55, 59, 64), 9, 0.07, 0.8, 0.2, r)
    brass_chord(A, (48, 55, 60, 64), 27, 0.07, 0.8, 0.2, r)
    brass_chord(A, (50, 54, 57, 62), 34, 0.07, 0.85, 0.2, r)
    brass_chord(A, (50, 54, 57, 62), H["oval"], 0.12, 0.9, 0.2, r)
    A.put(kick(0.8, 50, 140, 0.2, 0.3, r), E["hk_burst"], 0.45)
    # stop-time hit on 'America' (the body-check) with a comic brass fall as he slides out
    A.put(kick(1.0, 44, 160, 0.35, 0.4, r), sv, 0.75)
    A.put(sub_boom(41.2, 0.8, 0.3), sv, 0.5)
    A.put(widen(I.cymbal(0.8, r, 1.4), r, 7, 1.0), sv, 0.3)
    brass_chord(A, (40, 52, 59, 64, 67), sv, 0.26, 1.0, 0.22, r, scoop=-10, rel=0.1, fall=-4.0)
    # pickup into the chairs (B7)
    brass_chord(A, (47, 51, 54, 57), 57, 0.06, 0.8, 0.18, r)
    brass_chord(A, (47, 51, 54, 57), 59, 0.06, 0.85, 0.18, r)
    A.put(tom(110, 0.7, r), 54, 0.35, -0.2)
    A.put(tom(82, 0.8, r), 57, 0.4, 0.2)
    A.end_at(ch0, 0.01)
    # ------------------------------------------------ h-chair: musical chairs [chair, lineup)
    l0 = H["lineup"]
    Bc = Part("hook_chairs", ch0, l0, -8, tail=0.2, desc="musical chairs: oom-pah (tuba + pizzicato Em / B7, grid restarts on the cut), tick-tock woodblock, "
              "a pop note climbing E5-G5-B5-D#6-E6 on each swap, brass + timpani hit on 'ONE', run-up in the pause, tape stop into the lineup")
    g0 = ch0
    for k in range(int((l0 - g0) / 6) + 1):
        f = g0 + 6 * k
        if f >= l0 - 3:
            break
        on = k % 2 == 0
        Bc.put(woodblock(r, 1850 if on else 1250, 0.6 if on else 0.5), f, 0.4, -0.25 if on else 0.25)
        bt = k // 2
        root, chd = ((40, (55, 59, 64)), (35, (54, 57, 59, 63)))[bt % 2]
        if on:
            Bc.put(I.brass(m2f(root), 0.16, 0.8, r, "tuba", scoop=-14, rel=0.05), f, 0.55)
            Bc.put(kick(0.6, 52, 120, 0.18, 0.1, r), f, 0.35)
        else:
            for m in chd:
                Bc.put(I.pluck(m2f(m), 0.6, r, 0.25, 0.55), f, 0.22, 0.15)
    for k, f in enumerate(E["hk_swaps"]):
        m = (76, 79, 83, 87, 88)[k]
        Bc.put(I.glock(m2f(m), 0.7, r, 0.8), f, 0.3, 0.1)
        Bc.put(I.pluck(m2f(m - 12), 0.7, r, 0.4, 0.7), f, 0.3, -0.1)
    one = B["one"]
    Bc.put(kick(1.0, 46, 160, 0.3, 0.4, r), one, 0.7)
    Bc.put(I.timpani(m2f(40), 0.9, r, 1.2), one, 0.55)
    Bc.put(widen(I.cymbal(0.7, r, 1.2), r, 7, 1.0), one, 0.25)
    brass_chord(Bc, (40, 52, 55, 59, 64), one, 0.14, 0.95, 0.2, r)
    for k in range(8):                                           # run-up in the pause after 'day!' (32nds)
        m = (76, 78, 79, 81, 83, 84, 87, 88)[k]
        Bc.put(I.glock(m2f(m), 0.55, r, 0.5), B["dayEnd"] + k * 1.5, 0.22, 0.25 - 0.06 * k)
    stop0 = l0 - 6
    brass_chord(Bc, (47, 51, 54, 57, 59), stop0, 0.2, 0.9, 0.2, r)
    Bc.x = tape_stop(Bc.x, S(stop0 + 1) - Bc.t0, S(l0 - stop0 - 1))
    Bc.end_at(l0, 0.005)
    # ------------------------------------------------ h-lineup: ominous drone + riser [lineup, night)
    n0 = H["night"]
    Lu = Part("hook_lineup", l0, n0, -11, desc="lineup: low E/F/Bb drone, high tremolo cluster, heartbeat, quiet ticking, riser + reverse cymbal into the hit")
    Lu.put(I.timpani(m2f(40), 0.8, r, 1.4), l0, 0.5)
    Lu.put(sub_boom(41.2, 1.0, 0.5, 0.4), l0, 0.4)
    d = S(n0 - l0)
    Lu.put(I.pad([m2f(m) for m in (40, 41, 46)], d, 0.6, r, att=0.15, rel=0.05, warm=480, detune=9), l0, 0.55)
    trem = lambda t: 0.55 + 0.45 * np.sin(TAU * 9 * t)
    Lu.put(I.pad([m2f(m) for m in (76, 77, 82)], d, 0.5, r, att=0.6, rel=0.05, warm=2600, detune=12, trem=trem), l0, 0.22)
    for f in (l0, l0 + 12):                                      # heartbeat lub-dub (none right before the hit)
        Lu.put(kick(0.75, 44, 105, 0.22, 0.05, r), f + 12, 0.45)
        Lu.put(kick(0.5, 44, 95, 0.18, 0.03, r), f + 17, 0.32)
    for i in range(int((n0 - l0) / s16)):
        Lu.put(hat(0.12 + 0.25 * i / ((n0 - l0) / s16), r), l0 + i * s16, 0.3, 0.3 if i % 2 else -0.3)
    rz = S(n0 - 1 - (l0 + 10))
    Lu.put(riser(rz, r, 250, 6000, (m2f(52), m2f(76))), l0 + 10, 0.35)
    rc = I.cymbal(0.7, r, 1.0)[::-1]
    Lu.put(widen(rc, r, 7, 1.0), n0 - 1 - len(rc) / SR * FPS, 0.25)
    Lu.gain_curve([(l0, 0.8), (n0 - 6, 1.0), (n0, 1.0)])
    Lu.end_at(n0, 0.004)
    # ------------------------------------------------ h-night + h-map: DESTROYS, dark 16ths, midnight, wind-down [night, black)
    blk = H["black"]
    D = Part("hook_destroys", n0, blk, -6, desc="DESTROYS hit (sub, low brass cluster, timpani, crash), dark E-phrygian 16ths + backbeat under the windows, "
             "hit on 'it', drums out on the map, midnight hit, tape stop to silence before the black")
    D.put(sub_boom(41.2, 1.6, 0.7), n0, 0.9)
    D.put(kick(1.0, 42, 170, 0.45, 0.45, r), n0, 0.75)
    D.put(I.timpani(m2f(40), 1.0, r, 1.6), n0, 0.55)
    D.put(widen(I.cymbal(0.9, r, 2.0), r, 7, 1.0), n0, 0.32)
    brass_chord(D, (28, 40, 46, 53), n0, 0.9, 1.0, 0.22, r, kind="stab", scoop=-10, rel=0.4, spread=0.25)
    mp = H["map"]
    it = E["hk_blow_fan"]
    for i in range(int((blk - n0) / s16)):
        f = n0 + i * s16
        if f >= blk - 9:
            break
        m = [40, 52, 40, 52, 40, 52, 41, 53][i % 8]
        fc = 1500 if f < mp else 1500 * (250 / 1500) ** min(1.0, (f - mp) / (E["hk_map_out"][1] - mp))
        D.put(synth(m2f(m), 0.1, "saw", fc, 0.6, 0.003, 0.07, 0.25, 0.03, 0.95 if i % 4 == 0 else 0.65, r), f, 0.34)
    for f in range(n0 + beat, mp, beat):
        D.put(kick(0.9, 44, 130, 0.24, 0.15, r), f, 0.55)
    for f in (n0 + 6, n0 + 18):
        D.put(clap(0.8, r), f, 0.35)
    D.put(kick(1.0, 44, 160, 0.3, 0.35, r), it, 0.65)
    D.put(widen(I.cymbal(0.6, r, 1.0), r, 7, 1.0), it, 0.2)
    brass_chord(D, (40, 46, 52, 53), it, 0.18, 0.95, 0.2, r)
    D.put(I.pad([m2f(m) for m in (76, 77, 83)], S(mp - n0), 0.5, r, att=0.25, rel=0.2, warm=2600, detune=12, trem=lambda t: 0.55 + 0.45 * np.sin(TAU * 10 * t)),
          n0 + 3, 0.2)
    mn = B["midnight"]
    D.put(I.pad([m2f(m) for m in (28, 40, 46)], S(blk - mp), 0.6, r, att=0.4, rel=0.1, warm=500, detune=8), mp, 0.45)
    D.put(sub_boom(41.2, 1.0, 0.5), mn, 0.8)
    D.put(I.timpani(m2f(40), 1.0, r, 1.4), mn, 0.6)
    D.put(widen(I.cymbal(0.6, r, 1.6, 0.6), r, 9, 1.0), mn, 0.22)
    brass_chord(D, (28, 40, 47, 52), mn, 0.5, 0.95, 0.24, r, kind="horn", scoop=-15, rel=0.3, fall=-3.0, spread=0.2)
    D.gain_curve([(n0, 1.0), (mp, 1.0), (mp + 2, 0.8), (mn - 1, 0.8), (mn, 1.0), (blk, 1.0)])
    ts0 = mn + 6
    D.x = tape_stop(D.x, S(ts0) - D.t0, S(B["midnightEnd"] - ts0))
    D.end_at(blk - 2, 0.03)
    return [A, Bc, Lu, D]


def boomer():
    r = rng(70)
    a = B["boomer"]
    P = Part("sting_70s", a - 4, a + 40, -6, "mom", desc="70s brass 'ta-DAA' sting (Bb), snare flam, timpani, cymbal")
    bb = (46, 53, 58, 62, 65)
    for j, m in enumerate(bb):
        P.put(I.brass(m2f(m), 0.1, 0.8, r, "stab", scoop=-18, rel=0.06), a, 0.3, (j - 2) * 0.2)
        P.put(I.brass(m2f(m), 0.55, 1.0, r, "horn", scoop=-25, rel=0.25, fall=-0.6 if j == 4 else 0.0), a + 4, 0.3, (j - 2) * 0.2)
    P.put(I.snare(0.5, r), a - 2, 0.5)
    P.put(I.snare(0.8, r), a - 1, 0.6)
    P.put(I.timpani(m2f(46), 0.9, r, 1.4), a + 4, 0.7)
    P.put(widen(I.cymbal(0.7, r, 1.6), r, 7, 1.0), a + 4, 0.35)
    P.put(I.pluck(m2f(34), 0.9, r, 0.8, 0.4), a + 4, 0.6)
    # lounge bed at 100 BPM (18 frames): Bbmaj7 / Gm7 / Cm7-F, killed by the fist slam on "war"
    b0, beat = a + 7, 18
    slam = B["war"]
    L = Part("bed_70s", b0, slam + 1, -9, desc="Rhodes lounge bed (Bbmaj7 / Gm7 / Cm7), stops dead on the fist slam")
    chords = [(46, (58, 62, 65, 69)), (43, (55, 58, 62, 65)), (48, (58, 60, 63, 67))]
    for k in range(3):
        f = b0 + k * beat
        root, ch = chords[k]
        for hit, dt, d in ((0, 0, 0.5), (1, 9, 0.25)):
            for m in ch:
                L.put(epiano(m2f(m), d, 0.5 if hit == 0 else 0.35, r), f + dt, 0.25)
        L.put(I.pluck(m2f(root), 0.8, r, 0.5, 0.3), f, 0.7)
        L.put(I.pluck(m2f(root + 7), 0.6, r, 0.35, 0.3), f + 9, 0.5)
        L.put(kick(0.6, 52, 120, 0.2, 0.1, r), f, 0.35)
        for s in range(4):
            L.put(hat(0.25 if s % 2 else 0.4, r), f + s * 4.5, 0.4, 0.2)
        if k % 2 == 1:
            L.put(I.brush(0.6, r), f, 0.5)
    L.end_at(slam, 0.008)
    # drama: timpani rolls + brass hits on APPROVED and on the arrow landing, choked on "Nobody"
    D = Part("drama_70s", E["sign0"], B["nobody"], -8, desc="timpani rolls under the signing, brass hit on APPROVED, big Bb chord on the arrow, choked on 'Nobody'")
    for (fa, fb, fz, v0, v1) in ((E["sign0"], E["approved"] - 1, 41, 0.12, 0.7), (E["approved"] + 2, E["arrow_land"] - 1, 46, 0.15, 0.85)):
        t = S(fa)
        i = 0
        while t < S(fb):
            u = (t - S(fa)) / (S(fb) - S(fa))
            D.put(I.timpani(m2f(fz), (v0 + (v1 - v0) * u ** 1.4) * (0.9 if i % 2 else 1.0), r, 0.5), t, 0.5, 0.0, sec=True)
            t += 1 / 16.0
            i += 1
    for j, m in enumerate((53, 57, 60, 65)):
        D.put(I.brass(m2f(m), 0.12, 0.85, r, "stab", scoop=-12, rel=0.08), E["approved"], 0.3, (j - 1.5) * 0.2)
    D.put(I.timpani(m2f(41), 0.9, r, 1.0), E["approved"], 0.6)
    for j, m in enumerate((34, 46, 53, 58, 62, 65, 70)):
        D.put(I.brass(m2f(m), S(B["nobody"] - E["arrow_land"]) + 0.1, 1.0, r, "horn" if m > 40 else "tuba", scoop=-20, rel=0.2), E["arrow_land"], 0.28, (j - 3) * 0.15)
    D.put(I.timpani(m2f(46), 1.0, r, 1.4), E["arrow_land"], 0.8)
    D.put(widen(I.cymbal(0.9, r, 2.0), r, 7, 1.0), E["arrow_land"], 0.4)
    D.put(I.glock(m2f(94), 0.6, r, 1.2), E["arrow_land"], 0.25)
    D.end_at(B["nobody"], 0.03)
    return [P, L, D]


def genx():
    r = rng(80)
    a = B["genx"]
    P = Part("sting_80s", a - 2, a + 28, -6, "mom", desc="80s sting: gated snare, synth-brass A(add9) stab, quick arp")
    P.put(snare80(1.0, r, 0.3), a, 0.8)
    P.put(widen(I.cymbal(0.6, r, 1.4), r, 7, 1.0), a, 0.3)
    fe = lambda t: 0.3 + 2.2 * np.exp(-t / 0.12)
    P.put(chord((57, 61, 64, 71), 0.35, voices=3, spread=14, kind="saw", fc=2000, fenv=fe, att=0.005, dec=0.3, sus=0.7, rel=0.15, r=r), a, 0.6)
    for k, m in enumerate((69, 73, 76, 81, 85)):
        P.put(synth(m2f(m), 0.07, "square", 4000, 0.3, 0.002, 0.08, 0.4, 0.04, 0.6, r), a + 3 + k * 1.9, 0.35, (k - 2) * 0.2)
    # sequencer bed on the grid 482 + 15k (the 1985 stamp and the doors are beats)
    g0, beat = E["x_stamp"] - 4 * 15, 15
    Bd = Part("bed_80s", g0, B["stadium"], -10, desc="80s 16th sequencer bed (A / F#m / D / E), muted under the calendar spin, drums on the highway")
    prog = [(57, (57, 61, 64)), (54, (54, 57, 61)), (50, (50, 54, 57)), (52, (52, 56, 59)), (57, (57, 61, 64)), (54, (54, 57, 61))]
    pat = [0, 1, 2, 3, 2, 1, 2, 3]
    i = 0
    f = g0
    while f < B["stadium"]:
        k = int((f - g0) // 30)
        root, ch = prog[min(k, len(prog) - 1)]
        if not (E["spin0"] - 1 <= f < E["x_stamp"]):
            idx = pat[i % 8]
            m = ch[idx] if idx < 3 else ch[0] + 12
            Bd.put(synth(m2f(m + 12), 0.09, "pulse", 2600, 0.4, 0.002, 0.07, 0.2, 0.03, 0.75 if i % 4 == 0 else 0.55, r, pw=0.3), f, 0.32, 0.25 if i % 2 else -0.25)
        i += 1
        f += 3.75
    for k, (root, ch) in enumerate(prog):
        fa = g0 + 30 * k
        if fa >= B["stadium"]:
            break
        if E["spin0"] - 1 <= fa < E["x_stamp"]:
            continue
        Bd.put(chord(ch, 0.95, voices=2, spread=10, kind="saw", fc=900, att=0.15, dec=0.6, sus=0.7, rel=0.3, r=r), fa, 0.25)
    Bd.put(snare80(0.9, r, 0.26), E["x_stamp"], 0.5)
    Bd.put(widen(I.cymbal(0.5, r, 1.4), r, 7, 1.0), E["x_stamp"], 0.22)
    hw0 = B["highway"]
    f = g0 + np.ceil((hw0 - g0) / beat) * beat
    while f < B["stadium"] - 1:
        bi = int(round((f - g0) / beat))
        Bd.put(kick(0.9, 50, 140, 0.25, 0.25, r), f, 0.55)
        if bi % 2 == 1:
            Bd.put(snare80(0.7, r, 0.2), f, 0.32)
        for h in range(2):
            Bd.put(hat(0.4 if h else 0.3, r), f + h * 7.5, 0.35, 0.3)
        root = prog[min(int((f - g0) // 30), len(prog) - 1)][0]
        for h in range(2):
            Bd.put(synth(m2f(root - 12), 0.2, "saw", 700, 0.3, 0.003, 0.12, 0.5, 0.04, 0.9, r), f + h * 7.5, 0.4)
        f += beat
    Bd.gain_curve([(g0, 1.0), (hw0 - 4, 1.0), (hw0, 1.25), (B["stadium"], 1.25)])
    Bd.end_at(B["stadium"], 0.03)
    # stadium: anticipation swell + gated tom fill into "stands"
    st0 = E["stand"]
    W = Part("stadium_swell", B["stadium"] + 50, st0 + 2, -12, desc="anticipation pad (A sus2) swelling, gated tom fill into 'stands'")
    W.put(I.pad([m2f(m) for m in (45, 57, 59, 64)], S(st0 - B["stadium"] - 60), 0.6, r, att=2.2, rel=0.05, warm=1200), B["stadium"] + 60, 0.6)
    W.put(riser(S(st0 - (B["stadium"] + 90)), r, 250, 4500), B["stadium"] + 90, 0.3)
    for k, fz in enumerate((196.0, 164.8, 130.8, 98.0)):
        W.put(tom(fz, 0.8 + 0.05 * k, r, 0.2), st0 - 15 + k * 3.75, 0.55, 0.4 - 0.25 * k)
    W.end_at(st0, 0.01)
    # the groove: 120 BPM from "stands" (downbeat 780), A / D / E, gated snare on 2 & 4, octave bass, poly synth, a lead
    G0 = st0
    Gp = Part("groove_80s", G0, B["mill"], -3, desc="original 80s synth-pop groove from 'stands' (120 BPM, A / D / E), cut by the switch")
    end = B["mill"]
    bars = [(G0, 45, (57, 61, 64, 69)), (G0 + 30, 50, (57, 62, 66, 69)), (G0 + 60, 52, (56, 59, 64, 68))]
    Gp.put(widen(I.cymbal(0.8, r, 2.0), r, 7, 1.0), G0, 0.35)
    for bi in range(int((end - G0) / 15) + 1):
        f = G0 + bi * 15
        if f >= end:
            break
        Gp.put(kick(1.0, 50, 150, 0.28, 0.3, r), f, 0.6)
        if bi % 2 == 1:
            Gp.put(snare80(1.0, r, 0.24), f, 0.45)
            Gp.put(clap(0.6, r), f, 0.25)
        for h in range(2):
            Gp.put(hat(0.45 if h else 0.3, r, open_=(h == 1 and bi % 2 == 1)), f + h * 7.5, 0.35, 0.25)
    for (fa, root, ch), nxt in zip(bars, [b[0] for b in bars[1:]] + [end + 8]):
        fz = fa
        k = 0
        while fz < min(nxt, end):
            Gp.put(synth(m2f(root - 12 + (12 if k % 2 else 0)), 0.2, "saw", 900, 0.5, 0.003, 0.12, 0.4, 0.04, 0.9, r), fz, 0.42)
            fz += 7.5
            k += 1
        d = S(min(nxt, end) - fa)
        pc = chord(ch, d, voices=3, spread=13, kind="saw", fc=2200, att=0.01, dec=0.4, sus=0.75, rel=0.12, r=r)
        pc *= pump(pc.shape[1], 0.0, 0.25, 0.55, 0.07)[None, :]
        Gp.put(pc, fa, 0.26)
    lead = [(0, 78, 0.24), (0.5, 81, 0.24), (1.0, 78, 0.24), (1.5, 76, 0.24), (2.0, 74, 0.5), (3.0, 76, 0.24), (3.5, 78, 0.5)]
    for bt, m, d in lead:
        fa = G0 + 30 + bt * 15
        if fa < end:
            Gp.put(stack(m2f(m), d, 2, 8, r, kind="square", fc=3500, res=0.3, att=0.006, dec=0.2, sus=0.6, rel=0.08, vib=12), fa, 0.22)
    Gp.end_at(end, 0.03)
    return [P, Bd, W, Gp]


def millennial():
    r = rng(90)
    a = B["mill"]
    P = Part("sting_wellness", a - 2, a + 60, -8, "mom", desc="singing bowl + Fmaj9 pad swell + chimes")
    from sfx02_gen import singing_bowl
    P.put(singing_bowl(r, m2f(53), 2.0), a, 0.8)
    P.put(I.pad([m2f(m) for m in (53, 57, 60, 64, 67)], 1.0, 0.6, r, att=0.35, rel=0.9, warm=1400), a, 0.6)
    for k, m in enumerate((89, 93, 96, 101)):
        P.put(X.bell_tone(m2f(m), r, 1.4, 0.4, 0.5), a + 4 + k * 5, 0.2, 0.5 - 0.3 * k)
    b0, beat = a + 8, 24
    Bd = Part("bed_wellness", b0, B["genz"], -11, desc="soft pad (Fmaj7 / Dm9 / Bbmaj7 / C6), kalimba, shaker; office mute, twitch wobble")
    prog = [(41, (53, 57, 60, 64)), (38, (50, 57, 60, 64, 65)), (34, (46, 53, 57, 62)), (36, (48, 55, 57, 62, 64)), (41, (53, 57, 60, 64))]
    for k, (root, ch) in enumerate(prog):
        fa = b0 + 4 * beat * k
        if fa >= B["genz"]:
            break
        d = S(min(4 * beat, B["genz"] - fa)) + 0.2
        Bd.put(I.pad([m2f(m) for m in ch], d, 0.55, r, att=0.8, rel=1.0, warm=800, detune=6), fa, 0.6)
        Bd.put(synth(m2f(root), d, "sine", 400, 0, 0.3, 1.0, 0.8, 0.6, 0.35, r), fa, 0.5)
    penta = [65, 67, 69, 72, 74, 77, 79, 81]
    q = rng(91)
    f = b0 + beat
    while f < B["genz"] - 10:
        if not (E["office"] - 2 <= f < E["street"]):
            if q.uniform() < 0.7:
                Bd.put(I.musicbox(m2f(penta[int(q.integers(len(penta)))]), q.uniform(0.35, 0.6), r, 1.4), f, 0.35, q.uniform(-0.5, 0.5))
            if q.uniform() < 0.3:
                Bd.put(I.musicbox(m2f(penta[int(q.integers(len(penta)))]), q.uniform(0.25, 0.45), r, 1.2), f + 12, 0.3, q.uniform(-0.5, 0.5))
        f += beat
    f = B["yoga"]
    while f < B["calm"]:
        if not (E["office"] - 1 <= f < E["street"]):
            Bd.put(shaker(0.35 if int((f - B["yoga"]) / 12) % 2 else 0.22, r), f, 0.5, 0.3)
        f += 12
    Bd.gain_curve([(b0, 1.0), (E["office"] - 2, 1.0), (E["office"], 0.08), (E["street"] - 1, 0.08), (E["street"] + 2, 1.0), (B["genz"], 1.0)])
    Bd.x = wobble(Bd.x, S(E["twitch"]) - Bd.t0, 0.7, 45.0, 7.0)
    Bd.end_at(B["genz"], 0.04)
    return [P, Bd]


def genz():
    r = rng(100)
    a = B["genz"]
    P = Part("sting_hyperpop", a - 2, a + 30, -6, "mom", desc="hyperpop sting: bitcrushed 32nd arp with a bend up, 808 boom, stutter")
    P.put(k808(m2f(28), 0.9, 1.0, 0.85), a, 0.7)
    arp = np.zeros((2, ns(0.8)))
    for k, m in enumerate((76, 80, 83, 88, 92, 95, 100, 104)):
        y = synth(m2f(m), 0.06, "square", 6000, 0.3, 0.001, 0.05, 0.5, 0.02, 0.6, r, bend=lambda t: 1 + 0.06 * np.clip(t / 0.06, 0, 1))
        place(arp, pan(y, 0.6 * np.sin(k)), k * 0.042)
    P.put(crush(arp, 5, 3), a, 0.5)
    stab = chord((64, 68, 71, 76), 0.05, voices=3, spread=18, kind="saw", fc=5000, att=0.001, dec=0.05, sus=0.8, rel=0.01, r=r)
    for k in range(4):
        P.put(stab, a + 11 + k * 1.2, 0.35 * (1 - 0.15 * k))
    P.put(I.pad([m2f(m) for m in (64, 68, 71, 76)], 0.5, 0.5, r, att=0.02, rel=0.4, warm=3000, detune=15), a + 16, 0.35)
    # light bedroom-hyperpop beat on the party grid (1553 - 14k)
    beat = E["party_beat"]
    g0 = E["flashes"][1] - beat * int((E["flashes"][1] - (a + 10)) / beat)
    Bd = Part("bed_genz", g0, B["party"] + 2, -10, desc="light 128.6-BPM beat (C#m / A / E / B): 808, claps, hats, bell line; drops out on REJECTED, riser to PASSED")
    prog = [(37, (61, 64, 68)), (33, (57, 61, 64)), (40, (64, 68, 71)), (35, (59, 63, 66))]
    q = rng(101)
    mel = [80, 83, 85, 88, 85, 83, 80, 78]
    drop0, drop1 = E["rejected"], E["concert_count"][0]
    for bi in range(int((B["party"] - g0) / beat) + 1):
        f = g0 + bi * beat
        if f >= B["party"]:
            break
        if drop0 - 1 <= f < drop1:
            continue
        bar, pos = divmod(bi, 4)
        root, ch = prog[bar % 4]
        if pos == 0:
            Bd.put(k808(m2f(root), 0.8, 0.9), f, 0.55)
        if pos == 2 and q.uniform() < 0.6:
            Bd.put(k808(m2f(root), 0.35, 0.6), f + beat / 2, 0.4)
        if pos in (1, 3):
            Bd.put(clap(0.6, r), f, 0.3)
        for h in range(2 if pos < 3 else 4):
            Bd.put(hat(0.3, r), f + h * beat / (2 if pos < 3 else 4), 0.3, 0.3)
        Bd.put(synth(m2f(ch[pos % 3] + 12), 0.08, "square", 2500, 0.3, 0.002, 0.06, 0.3, 0.03, 0.5, r), f + beat / 2, 0.22, -0.3)
        if q.uniform() < 0.55:
            Bd.put(crush(st(I.glock(m2f(mel[(bi * 3) % 8]), 0.5, r, 0.8)), 7, 2), f, 0.22, 0.2)
    rz = S(E["passed"] - drop1)
    Bd.put(riser(rz, r, 400, 7000, (m2f(64), m2f(88))), drop1, 0.4)
    for k in range(int(rz * 8)):
        m = 64 + int(24 * k / (rz * 8))
        Bd.put(synth(m2f(m), 0.06, "square", 4000, 0.2, 0.002, 0.05, 0.4, 0.02, 0.4, r), drop1 + k * 30 / 8, 0.18, 0.4 * np.sin(k))
    Bd.put(chord((64, 68, 71, 76, 80), 0.4, voices=3, spread=16, kind="saw", fc=4500, att=0.003, dec=0.3, sus=0.5, rel=0.25, r=r), E["passed"], 0.22)
    Bd.put(widen(I.cymbal(0.6, r, 1.5), r, 7, 1.0), E["passed"], 0.25)
    ts = tape_stop(Bd.x.copy(), S(drop0 - 6) - Bd.t0, S(6))                 # record-stop into REJECTED
    keep = (np.arange(Bd.x.shape[1]) / SR + Bd.t0) >= S(drop1 - 1)
    Bd.x = np.where(keep[None, :], Bd.x, ts)
    Bd.gain_curve([(g0, 1.0), (drop0 - 5, 1.0), (drop0, 0.0), (drop1 - 1, 0.0), (drop1, 1.0), (B["party"] + 2, 1.0)])
    Bd.end_at(B["party"] + 2, 0.06)
    # the club: filtered build from the cut, drop on "party", downbeats on the strobe flashes
    drop = E["flashes"][1]
    k0 = drop - beat * int((drop - B["party"]) / beat)
    C = Part("club", B["party"], B["alpha"], -3, desc="original club beat 128.6 BPM (grid 1553 + 14k): filtered build, drop on 'party', Am / F / C / G")
    chords = [(45, (57, 60, 64)), (41, (57, 60, 65)), (48, (55, 60, 64)), (43, (55, 59, 62))]
    f = k0
    bi = 0
    while f < B["alpha"]:
        pre = f < drop
        C.put(kick(1.0, 46, 160, 0.3, 0.3, r), f, 0.62)
        j = int(round((f - drop) / beat))
        if j >= 0 and j % 2 == 1:
            C.put(clap(0.8, r), f, 0.35)
        C.put(hat(0.5, r, open_=True), f + beat / 2, 0.22 if pre else 0.3, 0.2)
        if not pre:
            for h in range(4):
                C.put(hat(0.25, r), f + h * beat / 4, 0.2, -0.2)
            ci = int((f - drop) // (2 * beat)) % 4
            root, ch = chords[ci]
            C.put(synth(m2f(root - 12), 0.18, "saw", 600, 0.5, 0.003, 0.1, 0.6, 0.04, 1.0, r), f + beat / 2, 0.5)
            C.put(synth(m2f(root - 24), 0.18, "sine", 300, 0, 0.003, 0.1, 0.7, 0.04, 0.8, r), f + beat / 2, 0.45)
        f += beat
        bi += 1
    t_build = S(drop - B["party"])
    C.put(riser(t_build, r, 300, 8000, (m2f(57), m2f(81))), B["party"], 0.45)
    t = S(drop - 2 * beat)
    while t < S(drop):
        u = (t - S(drop - 2 * beat)) / S(2 * beat)
        C.put(I.snare(0.4 + 0.5 * u, r, 0.2), t, 0.35, 0.0, sec=True)
        t += S(beat) / (4 if u < 0.5 else 8)
    for ci in range(int((B["alpha"] - drop) / (2 * beat)) + 1):
        fa = drop + ci * 2 * beat
        if fa >= B["alpha"]:
            break
        root, ch = chords[ci % 4]
        d = S(min(2 * beat, B["alpha"] - fa))
        pc = chord(ch, d, voices=5, spread=18, kind="saw", fc=3200, att=0.005, dec=0.3, sus=0.8, rel=0.1, r=r)
        pc *= pump(pc.shape[1], 0.0, S(beat), 0.75, 0.09)[None, :]
        C.put(pc, fa, 0.3)
    C.put(widen(I.cymbal(1.0, r, 2.2), r, 7, 1.0), drop, 0.4)
    C.put(widen(I.cymbal(0.7, r, 1.8), r, 7, 1.0), drop + 4 * beat, 0.25)
    n0 = ns(S(drop) - C.t0)
    pre = C.x[:, :n0 + ns(0.05)].copy()
    tt_ = np.arange(pre.shape[1]) / SR
    fcv = lambda T: 300 * (9000 / 300) ** np.clip(T / (S(drop) - C.t0), 0, 1) ** 2.2
    pre = np.stack([shape(pre[c], lambda T, F: 1 / np.sqrt(1 + (F[:, None] / fcv(T)[None, :]) ** 4)) for c in range(2)])
    C.x[:, :pre.shape[1]] = pre
    C.end_at(B["alpha"], 0.03)
    return [P, Bd, C]


def alpha():
    r = rng(110)
    a = B["alpha"]
    P = Part("sting_chip", a - 1, a + 40, -7, "mom", desc="chiptune 'level start' sting (C major arp, held C6, triangle bass, noise snare)")
    for k, m in enumerate((72, 76, 79, 84, 88, 91)):
        P.put(chip(m2f(m), 0.05, 0.25, 0.6), a + k * 1.5, 0.5, 0.15)
    P.put(chip(m2f(96), 0.35, 0.25, 0.55, 0.05, vib=25), a + 9, 0.5, 0.15)
    for k, m in enumerate((48, 43, 48)):
        P.put(chip(m2f(m), 0.12, "tri", 0.9), a + k * 4, 0.8)
    for f in (a, a + 9):
        P.put(chip_noise(0.6, 0.12, 9000, r, 0.04), f, 0.4)
    beat = 12
    b0 = a + 12
    end = B["address"]
    Bd = Part("bed_chip", b0, end, -11, desc="150-BPM chiptune bed (C / Am / F / G): triangle bass, pulse arps, a square tune, noise drums")
    prog = [(48, (60, 64, 67)), (45, (57, 60, 64)), (41, (57, 60, 65)), (43, (55, 59, 62))]
    tune = [(0, 72, 1), (1, 76, 1), (2, 79, 2), (4, 77, 1), (5, 76, 1), (6, 74, 2), (8, 72, 1), (9, 74, 1), (10, 76, 1), (11, 72, 1), (12, 67, 2), (14, 72, 2)]
    for bi in range(int((end - b0) / beat) + 1):
        f = b0 + bi * beat
        if f >= end:
            break
        bar, pos = divmod(bi, 4)
        root, ch = prog[bar % 4]
        for h in range(2):
            Bd.put(chip(m2f(root - 12 + (7 if h else 0)), 0.17, "tri", 0.9), f + h * beat / 2, 0.55)
        if pos in (0, 2):
            Bd.put(chip(m2f(48), 0.05, "tri", 0.9, slide=lambda t: 2 ** (-24 * t / 0.05 / 12)), f, 0.6)
        if pos in (1, 3):
            Bd.put(chip_noise(0.6, 0.1, 7000, r, 0.035), f, 0.35)
        for h in range(2):
            Bd.put(chip_noise(0.3, 0.03, 16000, r, 0.008), f + h * beat / 2, 0.25, 0.3)
        k = 0
        while k * 1.0 < beat:
            Bd.put(chip(m2f(ch[k % 3]), 1 / 30.0, 0.125, 0.3), f + k, 0.22, -0.3)
            k += 1
    for rep in range(int((end - b0) / (16 * beat)) + 1):
        for bt, m, d in tune:
            f = b0 + 4 * beat + rep * 16 * beat + bt * beat / 2
            if f < end - 2:
                Bd.put(chip(m2f(m), d * S(beat) / 2 * 0.9, 0.5, 0.5, 0.02, vib=10 if d > 1 else 0), f, 0.3, 0.2)
    Bd.end_at(end, 0.05)
    # 9 PM: news ostinato under the address (the broadcast sting is in the SFX)
    nw0 = B["address"] + 6
    Nw = Part("news_bed", nw0, B["podium"], -11, desc="news-style D-minor ostinato (16ths), pad and timpani pulses under the address")
    for i in range(int((B["podium"] - nw0) / 3.75)):
        f = nw0 + i * 3.75
        m = [38, 38, 50, 38, 41, 38, 50, 45][i % 8]
        Nw.put(synth(m2f(m), 0.09, "saw", 1100, 0.4, 0.002, 0.06, 0.3, 0.03, 0.9 if i % 4 == 0 else 0.6, r), f, 0.35)
    Nw.put(I.pad([m2f(m) for m in (50, 53, 57, 62)], S(B["podium"] - nw0), 0.5, r, att=1.2, rel=0.6, warm=1500), nw0, 0.4)
    for f in range(nw0, B["podium"], 30):
        Nw.put(I.timpani(m2f(38), 0.7, r, 1.2), f, 0.5)
    Nw.gain_curve([(nw0, 0.0), (nw0 + 8, 1.0), (B["podium"] - 10, 1.0), (B["podium"], 0.6)])
    # podium: tension, then a breath of silence before "Six"
    hush = B["six"] - 8
    Pd = Part("podium_tension", B["podium"], hush, -13, desc="podium tension: high held A, low D drone, ticking 16ths crescendo; silent 8 frames before 'Six'")
    d = S(hush - B["podium"]) + 0.1
    Pd.put(I.pad([m2f(81), m2f(38)], d, 0.5, r, att=0.6, rel=0.05, warm=3000, detune=4), B["podium"], 0.5)
    t = 0.0
    k = 0
    while t < d - 0.1:
        Pd.put(hat(0.2 + 0.4 * t / d, r), S(B["podium"]) + t, 0.35, 0.3 if k % 2 else -0.3, sec=True)
        t += 0.125
        k += 1
    Pd.gain_curve([(B["podium"], 0.4), (hush - 3, 1.0), (hush, 1.0)])
    Pd.end_at(hush, 0.03)
    # after "seven!": chip fanfare (ours), cut by the crash
    fz0 = B["seven"] + 8
    F = Part("fanfare_chip", fz0, B["wall"], -8, desc="chip victory fanfare after 'seven!' (G-C-E-G, held C, 1-up sparkle), cut by the crash")
    for k, m in enumerate((67, 72, 76, 79)):
        F.put(chip(m2f(m), 0.08, 0.25, 0.6), fz0 + k * 2.4, 0.5, 0.15)
    F.put(chip(m2f(84), 0.55, 0.25, 0.55, 0.06, vib=30), fz0 + 10, 0.5, 0.15)
    F.put(chip(m2f(76), 0.55, 0.5, 0.35, 0.06, vib=30), fz0 + 10, 0.4, -0.15)
    for k, m in enumerate((48, 55, 48)):
        F.put(chip(m2f(m), 0.15, "tri", 0.9), fz0 + 10 + k * 5, 0.8)
    F.put(chip_noise(0.6, 0.3, 6000, r, 0.12), fz0 + 10, 0.35)
    for k in range(8):
        F.put(chip(m2f(84 + [0, 4, 7, 12][k % 4] + 12 * (k // 4)), 0.04, 0.125, 0.4), fz0 + 30 + k * 1.2, 0.3, 0.3)
    F.end_at(B["wall"], 0.02)
    # the crash: descending chip 'game over', slowing to a stop
    Go = Part("game_over", B["wall"], E["map0"], -9, desc="chip 'game over': descending chromatic line + falling triangle bass, tape stop to the blackout")
    for k, m in enumerate((79, 78, 77, 76, 75, 74, 73, 72, 71, 70)):
        Go.put(chip(m2f(m), 0.11, 0.5, 0.5), B["wall"] + 4 + k * 3.6, 0.45)
        Go.put(chip(m2f(m - 31), 0.11, "tri", 0.9), B["wall"] + 4 + k * 3.6, 0.6)
    Go.x = tape_stop(Go.x, S(E["plunge1"]) - Go.t0, S(E["map0"] - E["plunge1"]))
    Go.end_at(E["map0"], 0.02)
    return [P, Bd, Nw, Pd, F, Go]


PARTS = [hook, boomer, genx, millennial, genz, alpha]


def source_hash():
    h = hashlib.sha1()
    for f in ("music02.py", "dsp.py", "instruments.py", "sfx01_gen.py", "sfx02_gen.py", "beats02.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(repr(sorted(B.items())).encode())
    h.update(repr(sorted((k, repr(v)) for k, v in E.items())).encode())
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
    out[:, ns(S(E["map0"])):] = 0.0
    return fades(out, 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix02
    v = st(mix02.voice_for_mix())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
