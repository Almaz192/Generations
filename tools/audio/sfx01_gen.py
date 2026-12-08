# Procedural SFX for Generations video 01 ("Every Generation Gets $1,000,000"). Own numpy/scipy synthesis only (no
# samples): briefcase slams + dust, latches, lid pops, cash shimmer, counter blips, caption/title slams, coin "ching",
# game sounds (warp, coin shower, synthetic crowd "ooh", slot reel, sad wah-wah), phone UI (taps, bot ticks, swipe,
# button, rocket, cash register, confetti, hearts), shredder, keys, plate clink, thump, service bell, RV horn + engine,
# creak, clock ticks, crash blip, ring light, gulls + surf, focus snap, warm shimmer, coffee sip, room beds.
# Every function returns mono (n,) or stereo (2, n) float arrays at dsp.SR; levels are set later by sfx01.py.
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, resbank, peq, shelf, colored, smooth_noise, fades, shape,
                 phase, modal, pan, st, widen, place)
import sfx_gen as G
import instruments as I


def _pm(buf, x, t):
    G._place_mono(buf, x, t)


def m2f(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def env_exp(n, tau, att=0.0005):
    t = np.arange(n) / SR
    return np.exp(-t / tau) * (1 - np.exp(-t / max(att, 1e-5)))


def bl_square(f, fmax=7000.0, r=None, ph0=0.0):
    """band-limited square from a frequency track (Hz per sample): odd harmonics below fmax"""
    ph = phase(f) + ph0
    y = np.zeros(len(f))
    K = int(fmax / max(float(np.min(f)), 40.0))
    for k in range(1, K + 1, 2):
        y += np.sin(k * ph) / k * (k * f < fmax)
    return y


def tone(f, dur, kind="sine", fmax=7000.0):
    n = ns(dur)
    fr = np.full(n, float(f)) if np.isscalar(f) else np.asarray(f, float)
    if kind == "sine":
        return np.sin(phase(fr))
    if kind == "square":
        return bl_square(fr, fmax)
    if kind == "tri":
        ph = phase(fr)
        y = np.zeros(n)
        for j, k in enumerate(range(1, 16, 2)):
            y += (-1) ** j * np.sin(k * ph) / k ** 2 * (k * fr < fmax)
        return y
    raise ValueError(kind)


# ================================================================ hook: briefcases
def case_fall(r, dur=0.34):
    """air of a heavy case dropping from above (accelerating, peaks on the landing)"""
    return G.whoosh(dur + 0.05, r, peak=dur, f_lo=260, f_hi=1500, width=0.9, tail=0.03, air=0.12)


def case_slam(r, weight=1.0):
    """hard-shell briefcase hitting cobblestones: sub thump, hollow case body, stone crack, latch jiggle, settle"""
    dur = 0.9
    n = ns(dur)
    t = np.arange(n) / SR
    f = r.uniform(54, 64)
    sub = np.exp(-t / 0.11) * np.sin(phase(f * (1 + 0.7 * np.exp(-t / 0.018)))) * 1.5 * weight
    body = modal(dur, [(r.uniform(130, 150), 1.0, 0.05), (r.uniform(245, 275), 0.8, 0.04), (r.uniform(390, 430), 0.6, 0.03),
                       (r.uniform(690, 760), 0.35, 0.02), (r.uniform(1100, 1250), 0.2, 0.012)], r) * 0.9
    nz = r.standard_normal(n)
    crack = bp(nz, 700, 6000, 1) * np.exp(-t / 0.007) * 0.7
    click = hp(nz, 3000) * np.exp(-t / 0.0008) * 0.35
    y = sub + body + crack + click
    ratt = G.rattle(0.2, r, 45, np.exp(-np.linspace(0, 1, ns(0.2)) * 4), heavy=False) * 0.1
    _pm(y, ratt, 0.004)
    settle = modal(0.3, [(r.uniform(180, 220), 0.6, 0.03), (r.uniform(480, 560), 0.4, 0.015)], r) * 0.22
    _pm(y, settle, r.uniform(0.065, 0.085))
    return fades(y, 0.0, 0.05)


def group_boom(r):
    dur = 1.1
    t = tt(dur)
    y = np.exp(-t / 0.22) * np.sin(phase(42 * (1 + 0.5 * np.exp(-t / 0.03))))
    y += lp(r.standard_normal(len(t)), 220, 2) * np.exp(-t / 0.08) * 0.6
    return fades(y, 0.0, 0.1)


def dust(r, dur=1.3):
    """dust puff from the cobbles + settling grit"""
    n = ns(dur)
    t = np.arange(n) / SR
    puff = lp(colored(n, r, 1.0), 1800, 2) * (1 - np.exp(-t / 0.025)) * np.exp(-t / 0.33)
    grit = np.zeros(n)
    tm = 0.02
    while tm < dur:
        k = ns(tm)
        L = ns(0.004)
        if k + L < n:
            grit[k:k + L] += hp(r.standard_normal(L), 3500) * np.exp(-np.arange(L) / SR / 0.0008) * r.uniform(0.2, 1.0) * np.exp(-tm / 0.4)
        tm += r.exponential(1 / 90.0)
    return widen(puff * 0.8 + grit * 0.5, r, 9, 0.9)


def latch(r):
    """briefcase latch snapping open: spring click + small metal ring, a softer bounce click"""
    dur = 0.12
    n = ns(dur)
    t = np.arange(n) / SR
    y = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.0006) * 1.0
    y += modal(dur, [(r.uniform(2300, 2600), 1.0, 0.012), (r.uniform(3800, 4200), 0.6, 0.007), (r.uniform(6000, 6600), 0.3, 0.004)], r) * 0.6
    y += np.exp(-t / 0.01) * np.sin(TAU * 900 * t) * 0.3
    b = hp(r.standard_normal(n), 3000) * np.exp(-t / 0.0005) * 0.35
    _pm(y, b[: ns(0.01)], 0.011)
    return fades(y, 0.0, 0.01)


def lid_pop(r):
    """lid springs open: cartoon 'thwop' (pitched pop gliding up) + air + short hinge squeak"""
    dur = 0.35
    n = ns(dur)
    t = np.arange(n) / SR
    f = 210 * (1 + 1.0 * (1 - np.exp(-t / 0.03)))
    pop = np.sin(phase(f)) * np.exp(-t / 0.045) * (1 - np.exp(-t / 0.002))
    air = bp(r.standard_normal(n), 400, 2200, 1) * np.exp(-t / 0.05) * 0.4
    sq = G.creak(0.11, r, 380, 640, G.SMALLMETAL, [(0, 0), (0.3, 1), (1, 0)], rough=0.08, noise=0.01) * 0.25
    y = pop + air
    _pm(y, sq, 0.01)
    return fades(y, 0.0, 0.05)


PENTA = [0, 2, 4, 7, 9]


def sparkle_notes(r, t0, dur, count, lo_midi, hi_midi, rising=True, scale=PENTA, root=72):
    notes = [root + 12 * o + s for o in range(-3, 4) for s in scale]
    notes = [m for m in notes if lo_midi <= m <= hi_midi]
    times = np.sort(r.uniform(t0, t0 + dur, count))
    out = []
    for i, tm in enumerate(times):
        u = i / max(count - 1, 1)
        if rising:
            idx = int(np.clip(u * (len(notes) - 1) + r.normal(0, 1.2), 0, len(notes) - 1))
        else:
            idx = int(r.integers(len(notes)))
        out.append((tm, notes[idx]))
    return out


def bell_tone(f, r, dur=1.2, bright=0.6, tau=0.5):
    y = modal(dur, [(f, 1.0, tau), (f * 2.0 * r.uniform(0.998, 1.002), 0.35 * bright, tau * 0.4), (f * 3.01, 0.18 * bright, tau * 0.2),
                    (f * 4.17, 0.1 * bright, tau * 0.1)], r)
    t = tt(dur)
    return y * (1 - np.exp(-t / 0.0015))


def cash_shimmer(r, dur=1.7):
    """lids open on glowing cash: rising sparkle of soft bells + airy shimmer + paper rustle"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for tm, m in sparkle_notes(r, 0.0, 0.9, 22, 79, 103, rising=True):
        b = bell_tone(m2f(m), r, 0.9, 0.5, r.uniform(0.18, 0.35)) * r.uniform(0.35, 0.8)
        place(out, pan(b, r.uniform(-0.55, 0.55)), tm)
    air = hp(colored(n, r, 0.3), 5500, 2) * (0.6 + 0.4 * np.sin(TAU * 17 * t)) * np.clip(t / 0.5, 0, 1) * np.exp(-np.maximum(t - 0.6, 0) / 0.45)
    out += widen(air * 0.22, r, 7, 1.0)
    rust = G.stick_slip(dur, 60, r, 0.5, np.exp(-t / 0.35))
    rust = bp(rust, 1500, 7000, 1) * 0.5 + bp(r.standard_normal(n), 2000, 6000, 1) * np.exp(-t / 0.2) * 0.06
    out += widen(rust, r, 5, 0.8)
    return fades(out, 0.0, 0.15)


def counter_pop(r, f0=1320.0):
    """money counter pops in: bubbly blip gliding up + tiny click"""
    dur = 0.2
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (0.62 + 0.38 * (1 - np.exp(-t / 0.018)))
    y = np.sin(phase(f)) * np.exp(-t / 0.055) * (1 - np.exp(-t / 0.001))
    y += 0.18 * np.sin(2 * phase(f)) * np.exp(-t / 0.03)
    y += hp(r.standard_normal(n), 4000) * np.exp(-t / 0.0006) * 0.2
    return fades(y, 0.0, 0.03)


def label_tick(r):
    """name plate flicks up: soft card flap"""
    dur = 0.09
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 900, 5000, 1) * np.exp(-t / 0.008)
    y += np.sin(TAU * r.uniform(500, 650) * t) * np.exp(-t / 0.012) * 0.4
    return fades(y, 0.0, 0.01)


def counter_loss(r, f0=1175.0):
    """counter drops (red flash): soft two-step descending blip"""
    dur = 0.32
    out = np.zeros(ns(dur))
    for k, (dt, m) in enumerate([(0.0, 1.0), (0.085, 0.8)]):
        L = ns(0.16)
        tl = np.arange(L) / SR
        f = f0 * m * (1 - 0.06 * tl / 0.16)
        b = tone(f, 0.16, "tri") * np.exp(-tl / 0.05) * (1 - np.exp(-tl / 0.002))
        _pm(out, b * (1.0 if k == 0 else 0.85), dt)
    return fades(out, 0.0, 0.02)


def slam_hit(r, size=1.0, pre=0.12):
    """graphic slam (caption / title card): short suck-in air, sub boom, mid punch, crack; anchor = impact"""
    dur = pre + 1.1
    n = ns(dur)
    y = np.zeros(n)
    suck = G.whoosh(pre + 0.01, r, peak=pre, f_lo=500, f_hi=2600, width=0.9, tail=0.01, air=0.25) * 0.5
    _pm(y, suck, 0.0)
    m = ns(1.1)
    t = np.arange(m) / SR
    boom = np.exp(-t / (0.16 * size)) * np.sin(phase(48 * (1 + 0.8 * np.exp(-t / 0.02)))) * 1.4
    nz = r.standard_normal(m)
    punch = bp(nz, 150, 900, 1) * np.exp(-t / 0.035) * 0.9
    crack = bp(nz, 1800, 9000, 1) * np.exp(-t / 0.006) * 0.5
    snap = I.snare(0.7, r, 0.3, tune=0.8, snappy=0.6)
    hit = boom + punch + crack
    hit[: len(snap)] += snap * 0.35
    _pm(y, hit, pre)
    return fades(y, 0.002, 0.1), pre


# ================================================================ alpha
def coin_ching(r):
    """coin eyes: bright 'ch-CHING' (two inharmonic bell strikes) + sparkle tail"""
    dur = 1.0
    n = ns(dur)
    out = np.zeros(n)
    for dt, f, g in [(0.0, 2637.0, 0.55), (0.045, 3520.0, 1.0)]:
        b = modal(dur - dt, [(f, 1.0, 0.32), (f * 2.76, 0.4, 0.1), (f * 5.40, 0.18, 0.04), (f * 1.5, 0.15, 0.12)], r)
        b += hp(r.standard_normal(ns(dur - dt)), 5000) * np.exp(-tt(dur - dt) / 0.0012) * 0.4
        _pm(out, b * g, dt)
    t = np.arange(n) / SR
    out += hp(r.standard_normal(n), 7000) * np.exp(-t / 0.25) * (0.5 + 0.5 * np.sin(TAU * 23 * t)) * 0.12
    return fades(out, 0.0, 0.1)


def zoom_whoosh(r, dur=0.75):
    """fast push into the eye: rising whoosh that accelerates to the end"""
    y = G.whoosh(dur, r, peak=dur * 0.88, f_lo=220, f_hi=3600, width=0.85, tail=0.06, air=0.3)
    return widen(y, r, 10, 0.7)


def game_warp(r):
    """dissolve into the block game: quick 8-bit up-arpeggio + glittery tail"""
    seq = [60, 64, 67, 72, 76, 79, 84]
    step = 0.034
    dur = len(seq) * step + 0.6
    out = np.zeros(ns(dur))
    for k, m in enumerate(seq):
        d = step * 1.6
        x = tone(m2f(m), d, "square", 6000) * np.exp(-tt(d) / 0.05)
        _pm(out, fades(x, 0.001, 0.008) * (0.6 + 0.4 * k / len(seq)), k * step)
    out = lp(out, 5000, 2)
    echo = np.zeros_like(out)
    for k, g in [(0.09, 0.4), (0.18, 0.2), (0.27, 0.1)]:
        echo[ns(k):] += out[: len(out) - ns(k)] * g
    return widen(out + echo, r, 8, 0.8)


def chip_coin(r, m1, m2, dur=0.22):
    """8-bit coin pickup: two quick square notes (own intervals)"""
    out = np.zeros(ns(dur))
    a = tone(m2f(m1), 0.05, "square", 7000)
    b = tone(m2f(m2), dur - 0.05, "square", 7000) * np.exp(-tt(dur - 0.05) / 0.06)
    _pm(out, fades(a, 0.001, 0.004), 0.0)
    _pm(out, fades(b, 0.001, 0.02), 0.05)
    return lp(out, 6500, 1)


def coin_shower(r, dur=1.6):
    """Alpha showers the crowd with coins: 8-bit pickups + real metal coin clinks + coins landing on blocks"""
    n = ns(dur)
    out = np.zeros((2, n))
    pairs = [(79, 84), (81, 86), (76, 83), (83, 88), (78, 85)]
    tm = 0.0
    while tm < dur - 0.25:
        m1, m2 = pairs[int(r.integers(len(pairs)))]
        c = chip_coin(r, m1, m2) * r.uniform(0.3, 0.7)
        place(out, pan(c, r.uniform(-0.5, 0.5)), tm)
        tm += r.uniform(0.07, 0.16) * (1 + tm)
    cl = G.rattle(dur * 0.8, r, 55, np.exp(-np.linspace(0, 1, ns(dur * 0.8)) * 1.5), heavy=False) * 0.45
    out += widen(np.pad(cl, (ns(0.05), n - ns(0.05) - len(cl))), r, 9, 1.0)
    for k in range(14):
        tk = modal(0.12, [(r.uniform(500, 800), 1.0, 0.012), (r.uniform(1400, 2200), 0.5, 0.006)], r) * r.uniform(0.1, 0.3)
        place(out, pan(tk, r.uniform(-0.6, 0.6)), r.uniform(0.25, dur - 0.15))
    return fades(out, 0.0, 0.2)


def crowd_ooh(r, dur=2.0, voices=14, swells=((0.0, 1.0), (0.75, 0.8)), base=(150, 260), lpf=2600):
    """cartoon crowd 'ooooh' texture: formant-synth voices (no recordings), pitch rising then falling, in swells"""
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        on = r.uniform(0.0, 0.12)
        d = dur - on
        m = ns(d)
        tl = np.arange(m) / SR
        b0 = r.uniform(*base)
        f0 = b0 * (1 + 0.28 * np.sin(np.pi * np.clip(tl / (d * 0.7), 0, 1)) - 0.12 * np.clip((tl - d * 0.6) / (d * 0.4), 0, 1))
        forms = G.vowel_track(m, [(0, "u"), (d * 0.25, "o"), (d * 0.7, "U"), (d, "u")])
        amp = np.zeros(m)
        for s0, g in swells:
            u = tl - s0
            amp += g * np.where(u > 0, (1 - np.exp(-u / 0.12)) * np.exp(-np.maximum(u - 0.35, 0) / 0.35), 0)
        amp *= np.clip((d - tl) / 0.15, 0, 1)
        y = G.vox(f0, forms, amp, r, r.uniform(1.05, 1.25), tilt=1.2, breath=0.08, fmax=3500, jitter=0.02)
        place(out, pan(lp(y, lpf, 2) * r.uniform(0.5, 1.0), r.uniform(-0.6, 0.6)), on)
    return fades(out, 0.03, 0.2)


def reel_spin(r, dur):
    """slot-machine reel: ratchet ticks decelerating + whirr; ends on a clunk (anchor = start)"""
    n = ns(dur + 0.4)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur - 0.02:
        u = tm / dur
        rate = 32 * (1 - u) ** 1.6 + 5.5
        k = modal(0.03, [(r.uniform(1650, 1800), 1.0, 0.005), (r.uniform(2800, 3100), 0.6, 0.003), (4400, 0.3, 0.002)], r)
        k += hp(r.standard_normal(len(k)), 3000) * np.exp(-tt(0.03) / 0.0006) * 0.5
        _pm(y, k * (0.55 + 0.45 * (1 - u)), tm)
        tm += 1 / rate
    t = np.arange(n) / SR
    whirr = bp(colored(n, r, 0.5), 500, 2600, 1) * np.clip(1 - t / dur, 0, 1) ** 1.5 * 0.12
    y += whirr
    clunk = modal(0.3, [(300, 1.0, 0.03), (660, 0.6, 0.02), (1500, 0.3, 0.008)], r)
    clunk[: ns(0.12)] += G.clink(r, 3200, 0.12)[: ns(0.12)] * 0.3
    _pm(y, clunk * 1.3, dur)
    return fades(y, 0.005, 0.05)


def wah_wah(r, notes=((58, 0.32), (57, 0.75))):
    """sad muted-brass 'wah-waaah': brass notes through a plunger-style wah (filter opens and closes per note)"""
    total = sum(d for _, d in notes) + 0.3
    out = np.zeros(ns(total))
    tm = 0.0
    for i, (m, d) in enumerate(notes):
        last = i == len(notes) - 1
        x = I.brass(m2f(m), d, 0.75, r, "horn", scoop=-35, rel=0.12, fall=-1.2 if last else 0.0)
        L = len(x)
        tl = np.arange(L) / SR
        if last:
            vib = 1 + 0.5 * np.clip((tl - 0.25) / 0.2, 0, 1) * np.sin(TAU * 5.5 * tl)
            x *= np.clip(vib, 0, None) ** 0.3
        fc = lambda T, d=d: 450 + 1500 * np.sin(np.pi * np.clip(T / (d * (0.9 if not last else 0.55)), 0, 1)) ** 1.5
        x = shape(x, lambda T, F, fc=fc: 1 / np.sqrt(1 + (F[:, None] / fc(T)[None, :]) ** 6) * (1 + 1.8 * np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / fc(T)[None, :]) / 0.35) ** 2)), 1024, 256)
        _pm(out, x, tm)
        tm += d
    return fades(out, 0.002, 0.08)


# ================================================================ small foley
def step(r, soft=1.0):
    """shoe step on cobblestone (character steps forward)"""
    d = 0.22
    t = tt(d)
    nz = r.standard_normal(len(t))
    heel = np.exp(-t / 0.02) * np.sin(phase(r.uniform(110, 150) * (1 + 0.2 * np.exp(-t / 0.008))))
    stone = modal(d, [(r.uniform(700, 900), 0.4, 0.01), (r.uniform(1600, 2100), 0.3, 0.006)], r)
    tap = bp(nz, 1000, 6000, 1) * np.exp(-t / 0.004) * 0.6
    sc = bp(nz, 500, 4000, 1) * np.clip(t / 0.015, 0, 1) * np.exp(-t / 0.05) * 0.2
    return (heel * 0.6 + stone + tap + sc) * soft


def facepalm(r):
    d = 0.25
    t = tt(d)
    nz = r.standard_normal(len(t))
    slap = bp(nz, 500, 4500, 1) * np.exp(-t / 0.009) * (1 - np.exp(-t / 0.0005))
    thud = np.sin(TAU * 140 * t) * np.exp(-t / 0.02) * 0.5
    return slap + thud


def cloth(r, dur=0.22):
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return bp(r.standard_normal(n), 1200, 6000, 1) * e * (0.7 + 0.3 * smooth_noise(n, r, 30))


# ================================================================ phone
def phone_tap(r, soft=1.0):
    d = 0.05
    t = tt(d)
    y = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.0012)
    y += modal(d, [(r.uniform(1500, 2400), 0.5, 0.004)], r)
    y += np.sin(TAU * 160 * t) * np.exp(-t / 0.008) * 0.6
    return fades(y * soft, 0.0, 0.005)


def typing(r, dur, rate=9.0):
    """human thumb-typing on a glass keyboard: taps in little bursts"""
    y = np.zeros(ns(dur + 0.1))
    tm = 0.02
    while tm < dur:
        _pm(y, phone_tap(r, r.uniform(0.5, 1.0)), tm)
        tm += (1 / rate) * r.uniform(0.6, 1.5) + (r.uniform(0.12, 0.25) if r.uniform() < 0.12 else 0.0)
    return y


def ui_blip(r, f0, f1, dur=0.12, kind="sine", g=1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** np.clip(t / (dur * 0.6), 0, 1)
    return fades(tone(f, dur, kind) * np.exp(-t / (dur * 0.35)) * g, 0.002, 0.02)


def msg_send(r):
    y = ui_blip(r, 620, 1500, 0.14)
    y += G.whoosh(0.14, r, 0.04, 1200, 5000, 0.6, 0.05, 0.3) * 0.25
    return y


def bot_typing(r, dur):
    """chat bot 'typing' dots: soft three-step ticks looping"""
    y = np.zeros(ns(dur + 0.1))
    tm, k = 0.0, 0
    while tm < dur:
        _pm(y, ui_blip(r, 2000 + 160 * (k % 3), 2000 + 160 * (k % 3), 0.035, "sine", 0.6), tm)
        tm += 0.14 if k % 3 < 2 else 0.3
        k += 1
    return y


def text_ticks(r, chars, dur):
    y = np.zeros(ns(dur + 0.08))
    for i in range(chars):
        _pm(y, ui_blip(r, 2600, 2600, 0.02, "sine", r.uniform(0.4, 0.7)), i * dur / chars)
    return y


def msg_recv(r):
    y = np.zeros(ns(0.35))
    _pm(y, ui_blip(r, 880, 880, 0.12, "tri"), 0.0)
    _pm(y, ui_blip(r, 1320, 1320, 0.2, "tri"), 0.08)
    return y


def swipe(r):
    y = G.whoosh(0.3, r, peak=0.07, f_lo=900, f_hi=4200, width=0.7, tail=0.07, air=0.35)
    n = len(y)
    t = np.arange(n) / SR
    y += bp(r.standard_normal(n), 1800, 7000, 1) * np.sin(np.pi * np.clip(t / 0.12, 0, 1)) ** 2 * 0.12
    return y


def button_tap(r):
    y = np.zeros(ns(0.4))
    _pm(y, phone_tap(r, 1.4), 0.0)
    _pm(y, ui_blip(r, 330, 520, 0.12, "sine", 0.9), 0.005)
    _pm(y, ui_blip(r, 1047, 1568, 0.18, "tri", 0.55), 0.06)
    return y


def rocket(r, dur=0.9):
    """chart rockets up: rising whoosh + rising tone + crackle; anchor = start"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    nz = colored(n, r, 0.5)
    fc = lambda T: 300 * (3800 / 300) ** np.clip(T / dur, 0, 1) ** 1.3
    w = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / fc(T)[None, :]) / 0.8) ** 2), 1024, 256)
    env = np.clip(u / 0.15, 0, 1) * (0.5 + 0.5 * u) * np.clip((1 - u) / 0.12, 0, 1) ** 0.5
    f = 180 * (1600 / 180) ** u ** 1.4
    tn = (np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f))) * 0.18 * env
    cr = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        L = ns(0.006)
        if k + L < n:
            cr[k:k + L] += bp(r.standard_normal(L), 1500, 8000, 1) * r.uniform(0.2, 1.0)
        tm += r.exponential(1 / 120)
    rum = lp(colored(n, r, 1.5), 180, 2) * env * 0.5
    y = w * env + tn + cr * env * 0.25 + rum
    return widen(fades(y, 0.01, 0.06), r, 9, 0.6)


def cash_register(r):
    """'ka-CHING': lever clack, drawer slide, register bell, coin jingle; anchor = bell"""
    pre = 0.09
    dur = pre + 1.3
    y = np.zeros(ns(dur))
    clack = modal(0.08, [(620, 1.0, 0.012), (1350, 0.7, 0.008), (2600, 0.4, 0.004)], r) + bp(r.standard_normal(ns(0.08)), 800, 5000, 1) * np.exp(-tt(0.08) / 0.005) * 0.6
    _pm(y, clack, 0.0)
    m = ns(1.3)
    t = np.arange(m) / SR
    f = 2093.0
    bell = modal(1.3, [(f, 1.0, 0.5), (f * 1.003, 0.6, 0.45), (f * 2.41, 0.45, 0.2), (f * 3.88, 0.25, 0.09), (f * 5.6, 0.12, 0.04)], r)
    bell += hp(r.standard_normal(m), 4000) * np.exp(-t / 0.001) * 0.5
    _pm(y, bell, pre)
    slide = bp(r.standard_normal(ns(0.2)), 500, 2500, 1) * np.sin(np.pi * np.clip(tt(0.2) / 0.2, 0, 1)) * 0.35
    slide += modal(0.2, [(180, 0.8, 0.03)], r) * np.clip((tt(0.2) - 0.15) / 0.01, 0, 1)
    _pm(y, slide, pre + 0.02)
    _pm(y, G.rattle(0.3, r, 40, np.exp(-np.linspace(0, 1, ns(0.3)) * 3), heavy=False) * 0.3, pre + 0.12)
    return fades(y, 0.0, 0.1), pre


def confetti(r, dur=1.4, pops=4):
    """party-popper pops + paper confetti fluttering down"""
    n = ns(dur)
    out = np.zeros((2, n))
    for k in range(pops):
        L = ns(0.12)
        tl = np.arange(L) / SR
        p = bp(r.standard_normal(L), 700, 6000, 1) * np.exp(-tl / 0.004) * 1.2
        p += np.sin(phase(r.uniform(160, 230) * (1 + 0.5 * np.exp(-tl / 0.005)))) * np.exp(-tl / 0.012) * 0.8
        place(out, pan(p, r.uniform(-0.55, 0.55)), k * r.uniform(0.05, 0.09))
    t = np.arange(n) / SR
    flut = np.zeros(n)
    tm = 0.05
    while tm < dur:
        k = ns(tm)
        L = ns(0.01)
        if k + L < n:
            flut[k:k + L] += bp(r.standard_normal(L), 2500, 9000, 1) * np.exp(-np.arange(L) / SR / 0.002) * r.uniform(0.1, 0.5)
        tm += r.exponential(1 / 140)
    flut *= np.clip(t / 0.1, 0, 1) * np.exp(-t / 0.6)
    out += widen(flut + bp(r.standard_normal(n), 1500, 6000, 1) * np.exp(-t / 0.3) * 0.05, r, 6, 1.0)
    return fades(out, 0.0, 0.2)


def badge_rip(r):
    """badge clip snaps off the lanyard: clip snap + short fabric rip"""
    dur = 0.25
    n = ns(dur)
    t = np.arange(n) / SR
    y = latch(r) * 0.8
    y = np.pad(y, (0, n - len(y)))
    rip = G.stick_slip(0.12, 400, r, 0.4, None)
    rip = bp(rip, 1200, 6000, 1)
    _pm(y, rip * 0.6, 0.02)
    return y


def pass_by(r, dur=0.5, p0=-0.2, p1=0.7, peak=0.22, f_lo=400, f_hi=3000):
    """object flying past the lens: whoosh with a pan sweep and a dip in brightness after it passes (Doppler feel)"""
    y = G.whoosh(dur, r, peak=peak, f_lo=f_lo, f_hi=f_hi, width=0.75, tail=0.09, air=0.35)
    n = len(y)
    t = np.arange(n) / SR
    pp = p0 + (p1 - p0) * np.clip((t - peak * 0.6) / (peak * 0.8), 0, 1)
    th = (pp + 1) * np.pi / 4
    return np.stack([y * np.cos(th), y * np.sin(th)]) * np.sqrt(2)


def heart_pop(r, f0):
    d = 0.14
    t = tt(d)
    f = f0 * (1 + 0.9 * (1 - np.exp(-t / 0.02)))
    return fades(np.sin(phase(f)) * np.exp(-t / 0.035) * (1 - np.exp(-t / 0.001)), 0.0, 0.02)


def hearts(r, count=7, dur=0.9):
    out = np.zeros((2, ns(dur + 0.2)))
    for k in range(count):
        tm = k * dur / count + r.uniform(-0.02, 0.02)
        place(out, pan(heart_pop(r, 700 * 2 ** (k / count) * r.uniform(0.97, 1.03)) * r.uniform(0.6, 1.0), r.uniform(-0.45, 0.45)), max(tm, 0))
    return out


# ================================================================ "For now..." sting
def drone_sting(r, dur=2.0, hit_at=None):
    """low ominous drone: detuned low cluster swelling in, dark air, optional low 'dun' at hit_at (s)"""
    n = ns(dur + 1.0)
    t = np.arange(n) / SR
    env = np.clip(t / 0.5, 0, 1) ** 1.5 * np.clip((dur + 0.6 - t) / 0.7, 0, 1)
    y = np.zeros(n)
    for f, g in [(55.0, 1.0), (58.27, 0.7), (82.41, 0.45), (110.0, 0.3), (116.54, 0.22)]:
        ph = phase(f * (1 + 0.002 * smooth_noise(n, r, 0.5)))
        y += g * sum(np.sin(k * ph + r.uniform(0, TAU)) / k ** 1.3 for k in range(1, 9))
    y = lp(y, 520, 2) * env
    dark = lp(colored(n, r, 1.2), 700, 2) * np.clip(t / 1.2, 0, 1) * env * 0.35
    out = widen(y * 0.8 + dark, r, 13, 0.6)
    if hit_at is not None:
        m = ns(1.0)
        tl = np.arange(m) / SR
        dun = np.exp(-tl / 0.35) * np.sin(phase(41.2 * (1 + 0.5 * np.exp(-tl / 0.02)))) * 1.6
        dun += I.timpani(55.0, 0.7, r, 1.0) * 0.6
        place(out, st(dun), hit_at)
    return fades(out, 0.0, 0.2)


# ================================================================ millennial
def shredder(r, dur=2.0, load=None):
    """shredder: motor whir with gear buzz + paper chewing crackle (load curve 0..1), spin-up and spin-down"""
    n = ns(dur)
    t = np.arange(n) / SR
    L = np.ones(n) if load is None else np.interp(t, np.linspace(0, dur, len(load)), load)
    spin = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.25, 0, 1) ** 0.7
    f = 118 * (0.55 + 0.45 * spin) * (1 - 0.06 * L)
    ph = phase(f)
    motor = sum(np.sin(k * ph + r.uniform(0, TAU)) / k ** 0.9 for k in range(1, 22))
    motor = bp(motor, 150, 4000, 1) * (0.8 + 0.2 * np.sin(TAU * 41 * t)) * spin
    imp = G.stick_slip(dur, 180 + 700 * L, r, 0.6, L)
    chew = resbank(imp, [(1100, 6, 1.0), (2300, 7, 0.8), (3900, 8, 0.6), (6200, 9, 0.35)])
    chew += bp(r.standard_normal(n), 1500, 7000, 1) * L * 0.15
    y = motor * 0.35 + chew * 0.6 * spin
    clunk = modal(0.15, [(240, 1.0, 0.02), (520, 0.5, 0.012)], r)
    _pm(y, clunk * 0.6, 0.0)
    return fades(y, 0.005, 0.05)


def paper_flutter(r, dur=1.2):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        Lr = ns(r.uniform(0.02, 0.06))
        if k + Lr < n:
            tl = np.arange(Lr) / SR
            y[k:k + Lr] += bp(r.standard_normal(Lr), 1500, 6000, 1) * np.sin(np.pi * tl / tl[-1]) ** 2 * r.uniform(0.2, 1.0)
        tm += r.exponential(1 / 30)
    return widen(y * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.3, 0, 1), r, 7, 1.0)


def keys_jingle(r, dur=0.7, shakes=(0.0, 0.22)):
    """a bunch of keys raised and shaken: bright long-ringing clinks in two shakes"""
    n = ns(dur)
    y = np.zeros(n)
    for s0 in shakes:
        for k in range(9):
            f0 = np.exp(r.uniform(np.log(2600), np.log(7200)))
            c = modal(0.35, [(f0, 1.0, r.uniform(0.04, 0.12)), (f0 * r.uniform(2.2, 2.8), 0.45, 0.03), (f0 * r.uniform(1.4, 1.6), 0.3, 0.05)], r)
            c += hp(r.standard_normal(ns(0.35)), 5000) * np.exp(-tt(0.35) / 0.0007) * 0.3
            _pm(y, c * r.uniform(0.3, 1.0), s0 + abs(r.normal(0, 0.03)))
    return widen(fades(y, 0.0, 0.1), r, 6, 0.8)


def plate_clink(r):
    """toast set on a ceramic plate: clink + tiny second touch"""
    dur = 0.6
    y = np.zeros(ns(dur))
    for dt, g in [(0.0, 1.0), (0.055, 0.35)]:
        c = modal(0.5, [(r.uniform(1800, 1950), 1.0, 0.09), (r.uniform(3500, 3800), 0.6, 0.05), (r.uniform(5800, 6200), 0.35, 0.025),
                        (8300, 0.15, 0.012)], r)
        c += hp(r.standard_normal(ns(0.5)), 3500) * np.exp(-tt(0.5) / 0.0008) * 0.4
        _pm(y, c * g, dt)
    return fades(y, 0.0, 0.05)


def thump(r, f=68.0):
    """punchy cartoon impact 'DUM' (on 'spite')"""
    dur = 0.9
    t = tt(dur)
    y = np.exp(-t / 0.16) * np.sin(phase(f * (1 + 1.0 * np.exp(-t / 0.015)))) * 1.5
    y += lp(r.standard_normal(len(t)), 500, 2) * np.exp(-t / 0.03) * 0.7
    y += I.timpani(f * 1.0, 0.6, r, dur) * 0.5
    y += bp(r.standard_normal(len(t)), 1500, 6000, 1) * np.exp(-t / 0.003) * 0.25
    return fades(y, 0.0, 0.1)


# ================================================================ boomer
def desk_bell(r, vel=1.0):
    """brass service bell on the bank counter: plunger tock + long bright ring with slow beating"""
    dur = 2.2
    n = ns(dur)
    t = np.arange(n) / SR
    f = 1580.0
    ring = modal(dur, [(f, 1.0, 1.1), (f * 1.0025, 0.7, 1.0), (f * 2.27, 0.55, 0.5), (f * 3.96, 0.3, 0.25), (f * 5.9, 0.15, 0.1)], r)
    tock = modal(0.05, [(900, 1.0, 0.005), (2100, 0.5, 0.003)], r) * 0.6
    tock = np.pad(tock, (0, n - len(tock)))
    clk = hp(r.standard_normal(n), 3500) * np.exp(-t / 0.0008) * 0.4
    return fades((ring * (1 - np.exp(-t / 0.001)) + tock + clk) * vel, 0.0, 0.2)


def horn_note(r, freqs, dur, vel=1.0):
    """vehicle horn: two-tone square-ish chord through a horn resonance, quick attack, slight sag"""
    n = ns(dur + 0.06)
    t = np.arange(n) / SR
    env = np.clip(t / 0.012, 0, 1) * np.clip((dur + 0.06 - t) / 0.06, 0, 1)
    y = np.zeros(n)
    for f in freqs:
        fr = f * (1 - 0.01 * (1 - np.exp(-t / 0.08))) * (1 + 0.003 * smooth_noise(n, r, 8))
        y += bl_square(fr, 6000) * 0.6 + np.sin(phase(fr)) * 0.4
    y = peq(bp(y, 250, 4500, 1), 1100, 6, 1.0)
    return fades(y * env * vel, 0.002, 0.03)


def rv_horn(r, gap=7 / 30, first=5 / 30, second=0.3):
    """'beep-BEEP' two-tone RV horn (second beep starts `gap` s after the first, like props/RV rvHonk)"""
    y = np.zeros(ns(gap + second + 0.2))
    _pm(y, horn_note(r, (277.2, 349.2), first, 0.85), 0.0)
    _pm(y, horn_note(r, (277.2, 349.2), second, 1.0), gap)
    return y


def air_brake(r, dur=0.55):
    """air brakes releasing: sharp 'pssht' hiss that tails off"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.2), 2500, 11000, 2) * (1 - np.exp(-t / 0.006)) * np.exp(-t / 0.16)
    y += bp(r.standard_normal(n), 900, 3000, 1) * np.exp(-t / 0.03) * 0.3
    return fades(y, 0.0, 0.05)


def engine(r, dur, rate=None, level=None, bright=None):
    """big RV diesel: firing harmonics + rough exhaust noise; rate/level/bright = (n,) curves or None"""
    n = ns(dur)
    t = np.arange(n) / SR
    fr = np.full(n, 36.0) if rate is None else rate
    ph = phase(fr * (1 + 0.01 * smooth_noise(n, r, 3)))
    y = sum((1.0 / k ** 0.8) * (1 + 0.3 * r.uniform(-1, 1)) * np.sin(k * ph + r.uniform(0, TAU)) for k in range(1, 16))
    rough = lp(colored(n, r, 1.0), 600, 2) * (0.55 + 0.45 * np.sin(ph)) ** 2
    y = y * 0.55 + rough * 0.8
    y = peq(y, 90, 4, 0.8)
    b = np.full(n, 1400.0) if bright is None else bright
    # time-varying brightness: crossfade between a dark and an open version
    dark, opn = lp(y, 350, 2), lp(y, 2600, 2)
    w = np.clip((b - 350) / (2600 - 350), 0, 1)
    y = dark * (1 - w) + opn * w
    if level is not None:
        y *= level
    return fades(y, 0.05, 0.1)


def creak_turn(r, dur=0.7):
    """slow tension creak under the head turn (old door hinge feel)"""
    y = G.creak(dur, r, 34, 70, G.WOOD, [(0, 0), (0.25, 0.8), (0.7, 1.0), (1, 0)], rough=0.22, noise=0.03, scale=1.25)
    y += G.creak(dur, r, 300, 420, G.SMALLMETAL, [(0, 0), (0.4, 0.5), (0.8, 0.4), (1, 0)], rough=0.08, noise=0.0) * 0.15
    return y


# ================================================================ one year later
def clock_ticks(r, dur, rate0=7.0, rate1=22.0):
    """time-lapse clock: tick-tock accelerating (anchor = start)"""
    y = np.zeros(ns(dur + 0.1))
    tm, k = 0.0, 0
    while tm < dur:
        u = tm / dur
        f = 3200 if k % 2 == 0 else 2500
        c = modal(0.04, [(f, 1.0, 0.004), (f * 1.7, 0.5, 0.0025), (f * 0.42, 0.4, 0.006)], r)
        c += hp(r.standard_normal(ns(0.04)), 3000) * np.exp(-tt(0.04) / 0.0005) * 0.5
        _pm(y, c * (0.7 + 0.3 * (k % 2 == 0)), tm)
        tm += 1 / (rate0 + (rate1 - rate0) * u ** 1.3)
        k += 1
    return y


def timelapse_air(r, dur):
    """swirling wind + leaves under the time-lapse"""
    n = ns(dur)
    t = np.arange(n) / SR
    w = G.breeze(dur, r, 1.0, 2.5, 1600)
    leaves = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        L = ns(0.03)
        if k + L < n:
            leaves[k:k + L] += bp(r.standard_normal(L), 2000, 7000, 1) * np.sin(np.pi * np.arange(L) / L) * r.uniform(0.2, 1.0)
        tm += r.exponential(1 / 50)
    env = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    return (w + widen(leaves * 0.3, r, 7, 1.0)) * env[None, :]


def block_tap(r):
    d = 0.2
    t = tt(d)
    y = modal(d, [(r.uniform(380, 440), 1.0, 0.025), (r.uniform(900, 1000), 0.5, 0.012), (2100, 0.2, 0.005)], r)
    return y + bp(r.standard_normal(len(t)), 800, 4000, 1) * np.exp(-t / 0.004) * 0.3


def sad_blip(r):
    """chart crash: descending 8-bit 'bwoooop' + low bonk"""
    dur = 0.9
    n = ns(dur)
    t = np.arange(n) / SR
    f = 880 * (110 / 880) ** np.clip(t / 0.75, 0, 1) ** 0.8 * (1 + 0.025 * np.sin(TAU * 9 * t))
    y = tone(f, dur, "square", 5000) * np.clip(t / 0.01, 0, 1) * np.clip((dur - t) / 0.15, 0, 1) * 0.5
    y = lp(y, 3500, 2)
    bonk = np.sin(phase(90 * (1 + 0.6 * np.exp(-t / 0.01)))) * np.exp(-t / 0.08)
    out = y.copy()
    _pm(out, bonk[: ns(0.3)] * 0.8, 0.72)
    return fades(out, 0.002, 0.05)


def light_switch(r, hum=1.4):
    """ring light clicks on + a faint electric hum swelling in"""
    n = ns(hum)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for dt, g in [(0.0, 1.0), (0.012, 0.5)]:
        c = modal(0.05, [(2100, 1.0, 0.005), (4600, 0.5, 0.003), (900, 0.5, 0.006)], r) + hp(r.standard_normal(ns(0.05)), 3000) * np.exp(-tt(0.05) / 0.0006)
        _pm(y, c * g, dt)
    h = sum(np.sin(TAU * 100 * k * t) / k for k in range(1, 8)) * 0.04
    h = bp(h, 90, 1500, 1) * np.clip(t / 0.15, 0, 1) * np.clip((hum - t) / 0.5, 0, 1)
    return y + h


def drip(r):
    d = 0.3
    t = tt(d)
    f0 = r.uniform(900, 1300)
    return np.exp(-t / 0.03) * np.sin(phase(f0 * (1 + 2.5 * t))) * (1 - np.exp(-t / 0.002))


def gull(r):
    """distant gull: 'kyow' calls (noisy harmonic glide), 2-3 in a row"""
    out = np.zeros(ns(1.4))
    tm = 0.0
    for k in range(int(r.integers(2, 4))):
        d = r.uniform(0.22, 0.34)
        n = ns(d)
        t = np.arange(n) / SR
        u = t / d
        f = r.uniform(1250, 1450) * (1 + 0.45 * np.sin(np.pi * np.clip(u / 0.4, 0, 1)) - 0.25 * np.clip((u - 0.4) / 0.6, 0, 1))
        ph = phase(f)
        y = sum(np.sin(j * ph) * (0.6 ** j) for j in range(1, 6))
        y *= 0.75 + 0.25 * np.sin(TAU * 38 * t)
        y += bp(r.standard_normal(n), 1500, 4000, 1) * 0.15
        y *= np.sin(np.pi * u) ** 1.5
        _pm(out, y, tm)
        tm += d + r.uniform(0.06, 0.14)
    return lp(out, 3800, 1)


def surf(dur, r, period=5.5):
    """distant surf: slow wave swells + receding hiss"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.zeros(n)
    tm = r.uniform(-2.0, 0.0)
    while tm < dur:
        u = t - tm
        env += np.where(u > 0, (1 - np.exp(-u / 0.9)) * np.exp(-np.maximum(u - 1.2, 0) / 1.8), 0)
        tm += period * r.uniform(0.8, 1.2)
    out = np.zeros((2, n))
    for ch in range(2):
        body = lp(colored(n, r, 1.3), 900, 2) * (0.35 + env)
        hiss = bp(colored(n, r, 0.5), 1500, 5000, 1) * np.maximum(env - 0.3, 0) * 0.25
        out[ch] = body + hiss
    return out


def focus_snap(r):
    """focus snaps onto Gen X: tiny air pull + crisp double click + soft low 'thup'; anchor = click"""
    pre = 0.08
    y = np.zeros(ns(pre + 0.4))
    _pm(y, G.whoosh(pre + 0.01, r, pre, 1500, 6000, 0.6, 0.01, 0.4) * 0.3, 0.0)
    for dt, g in [(0.0, 1.0), (0.014, 0.6)]:
        c = modal(0.05, [(r.uniform(2400, 2700), 1.0, 0.004), (5200, 0.5, 0.002)], r) + hp(r.standard_normal(ns(0.05)), 3500) * np.exp(-tt(0.05) / 0.0005)
        _pm(y, c * g, pre + dt)
    t = tt(0.3)
    _pm(y, np.sin(phase(120 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.04) * 0.5, pre)
    return y, pre


def warm_shimmer(r, dur=2.2):
    """sun hits Gen X: rolled warm bell chord (D major 9, high) + airy swell + low warmth"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for k, m in enumerate([74, 78, 81, 85, 88, 90, 93]):
        b = I.vibes(m2f(m), 0.5, r, dur - k * 0.06, trem=4.5, trem_depth=0.2)
        place(out, pan(b * (0.8 - 0.06 * k), (k - 3) / 7.0), k * 0.06)
    air = hp(colored(n, r, 0.4), 6000, 2) * np.clip(t / 0.6, 0, 1) * np.exp(-np.maximum(t - 0.7, 0) / 0.6) * 0.12
    low = np.sin(TAU * 73.4 * t) * np.clip(t / 0.4, 0, 1) * np.exp(-np.maximum(t - 0.5, 0) / 0.6) * 0.25
    out += widen(air, r, 9, 1.0) + st(low)
    return fades(out, 0.005, 0.3)


def coffee_sip(r, dur=0.42):
    """a slow coffee sip: air drawn through liquid (moving narrow resonance) + tiny bubbles + swallow"""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    fc = 1100 + 1500 * np.clip(t / dur, 0, 1)
    sl = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.25) ** 2), 512, 128)
    env = np.clip(t / 0.05, 0, 1) * np.clip((dur * 0.75 - t) / 0.06, 0, 1)
    y = sl * env * 0.6
    y += G.bubbles(dur, r, 45, 500, 1800, (0.004, 0.012), env) * 0.5
    sw = np.exp(-np.maximum(t - dur * 0.8, 0) / 0.04) * np.sin(TAU * 180 * t) * (t > dur * 0.8) * 0.3
    return fades(y + sw, 0.005, 0.03)


def nod_tick(r):
    d = 0.06
    t = tt(d)
    return modal(d, [(1900, 1.0, 0.008), (4100, 0.4, 0.003)], r) + hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.0005) * 0.3


def shade_slide(r):
    """sunglasses slid down the nose: tiny plastic slide"""
    d = 0.18
    n = ns(d)
    t = np.arange(n) / SR
    y = bp(G.stick_slip(d, 900, r, 0.3, None), 2500, 8000, 1) * np.sin(np.pi * t / d) ** 2 * 0.6
    return y


# ================================================================ beds (location ambiences, full length then gated)
def bed_plaza(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 1.0, 0.12, 800)
    x += st(lp(colored(n, r, 1.8), 220, 2) * 0.45)                      # far town hum
    x += pan(G.bird_chirps(dur, r, 0.5, "sparrow") * 0.07, 0.45)
    x += pan(G.bird_chirps(dur, r, 0.35, "sparrow") * 0.05, -0.5)
    x += pan(G.bird_chirps(dur, r, 0.12, "blackbird") * 0.04, 0.2)
    return x


def bed_game(dur, r, empty=False):
    n = ns(dur)
    x = G.breeze(dur, r, 0.8 if not empty else 1.0, 0.1, 700)
    if not empty:
        hum = crowd_ooh(r, min(dur, 6.0), voices=8, swells=((0.0, 0.6), (1.5, 0.5), (3.0, 0.6), (4.5, 0.5)), base=(140, 230), lpf=1500)
        reps = int(np.ceil(dur / 6.0))
        hum = np.concatenate([hum] * reps, axis=1)[:, :n]
        x += hum * 0.25
    else:
        x += pan(G.bird_chirps(dur, r, 0.15, "sparrow") * 0.03, 0.6)
    return x


def bed_room(dur, r, hum=0.0):
    n = ns(dur)
    t = np.arange(n) / SR
    x = np.zeros((2, n))
    for ch in range(2):
        x[ch] = lp(colored(n, r, 1.4), 500, 2) * 0.6 + bp(colored(n, r, 0.6), 300, 3000, 1) * 0.05
    if hum:
        h = sum(np.sin(TAU * 100 * k * t + k) / k ** 1.2 for k in range(1, 10)) * (1 + 0.1 * smooth_noise(n, r, 2))
        x += st(bp(h, 90, 2000, 1) * 0.05 * hum)
    return x


def bed_bank(dur, r):
    """marble hall: low air, HVAC, sparse distant heels and paper (reverb added by the hall send)"""
    n = ns(dur)
    x = bed_room(dur, r) * 0.8
    tm = r.uniform(0.2, 0.6)
    while tm < dur - 0.3:
        s = step(r, r.uniform(0.25, 0.5))
        s = hp(s, 400)
        place(x, pan(s, r.uniform(-0.6, 0.6)), tm)
        tm += r.uniform(0.45, 0.6) if r.uniform() < 0.7 else r.uniform(1.0, 1.8)
    return x


def bed_suburb(dur, r):
    x = G.breeze(dur, r, 0.9, 0.15, 900)
    x += pan(G.bird_chirps(dur, r, 0.8, "sparrow") * 0.09, -0.4)
    x += pan(G.bird_chirps(dur, r, 0.4, "blackbird") * 0.07, 0.5)
    return x


def bed_florida(dur, r):
    n = ns(dur)
    x = surf(dur, r, 4.8) * 0.9
    x += G.breeze(dur, r, 0.7, 0.2, 1100)
    tm = r.uniform(0.2, 0.6)
    while tm < dur - 1.0:
        place(x, pan(gull(r) * r.uniform(0.15, 0.3), r.uniform(-0.6, 0.6)), tm)
        tm += r.uniform(0.9, 1.8)
    return x
