# Procedural SFX for Generations video 02 ("Every Generation Runs America for a Day"). Own numpy/scipy synthesis only
# (no samples, no recordings): the hook (camera rush, fountain pass, lawn footsteps, carpet scramble, body check + whip,
# comic slide-out squeak, musical-chairs pops, a wall clock spinning a day, lineup lights, windows blowing out with
# sparks, the porch lantern, a midnight bell strike, soft title ticks), TV static / channel switch, title-card pops, clock ratchet +
# ding, rubber-stamp THUDs, fist on a desk, pen scribble, marker arrow, calendar page burr, tape rewind, gull-wing door
# struts, highway, crowd roar / cheer / gasp / panic (noise formants + the formant voices of sfx_gen), seats rising,
# sneaker slides, wind chimes, page flips, office hum, snow wind, teeth chatter, ice in a cup, cartoon boing, vlog bits,
# phone pings + like counters, error buzz, success chime, strobe zaps, phone shutters, spinning coin, books into a
# shredder, phones into a metal bin, loot-drop chimes, TV broadcast sting, alarm klaxon, market crash, split flaps,
# mains power-down. Every function returns mono (n,) or stereo (2, n) at dsp.SR (some return (x, anchor_s)).
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, reson, resbank, peq, colored, smooth_noise, fades, shape, phase, modal, pan, st, widen, place
import sfx_gen as G
import sfx01_gen as X
import instruments as I

FR = 1 / 30.0
_pm = X._pm
m2f = X.m2f


def per_frame(n, vals, t0=0.0):
    """step envelope: vals[k] over video frame k (from t0), smoothed by ~4 ms"""
    t = np.arange(n) / SR - t0
    k = np.clip(np.floor(t / FR).astype(int), 0, len(vals) - 1)
    e = np.asarray(vals, float)[k] * ((t >= 0) & (t < len(vals) * FR))
    return lp(e, 120, 1)


def crackle(n, r, rate=400.0, lo=2500):
    y = np.zeros(n)
    k = np.sort(r.integers(0, n, int(rate * n / SR) + 1))
    y[k] = r.uniform(-1, 1, len(k))
    return hp(y, lo)


# ================================================================ TV / screen
def tv_static(dur, r, env=None, buzz=0.25):
    """analog TV static: bright hiss + crackle + line buzz (60 Hz harmonics), random 'rows' gating"""
    n = ns(dur)
    t = np.arange(n) / SR
    hiss = bp(colored(n, r, 0.15), 250, 13000, 1)
    rows = 0.55 + 0.45 * np.sign(smooth_noise(n, r, 40.0, 2000)) * np.abs(smooth_noise(n, r, 25.0, 2000)) ** 0.5
    y = hiss * rows * 0.7 + crackle(n, r, 600) * 0.9
    y += buzz * bp(sum(np.sin(TAU * 60 * k * t) / k for k in range(1, 24)), 300, 6000, 1) * rows
    if env is not None:
        y *= env
    return widen(y, r, 6, 0.9)


COV8 = [0.22, 0.55, 0.92, 1, 1, 0.72, 0.36, 0.12]      # engine/overlays WorldSwitch coverage per frame


def world_switch(r, pre_whoosh=0.28):
    """channel switch on a world cut: whoosh in, static over the 8 switch frames (cut in the middle), knob clunk on the
    cut. Returns (stereo, anchor = the cut)"""
    pre = pre_whoosh
    dur = pre + 0.35
    n = ns(dur)
    out = np.zeros((2, n))
    w = G.whoosh(pre + 0.06, r, peak=pre, f_lo=600, f_hi=5000, width=0.8, tail=0.04, air=0.4) * 0.5
    place(out, widen(w, r, 8, 0.7), 0.0)
    s0 = pre - 4 * FR
    env = per_frame(n, COV8, s0)
    out += tv_static(dur, r, env)
    k = ns(pre - FR)
    clk = modal(0.12, [(r.uniform(1400, 1700), 1.0, 0.006), (r.uniform(3100, 3500), 0.6, 0.004), (520, 0.7, 0.012)], r)
    clk += hp(r.standard_normal(ns(0.12)), 2500) * np.exp(-tt(0.12) / 0.0007) * 0.8
    th = np.sin(phase(95 * (1 + 0.6 * np.exp(-tt(0.15) / 0.01)))) * np.exp(-tt(0.15) / 0.035) * 0.9
    place(out, st(clk * 0.8), (k / SR))
    place(out, st(th), pre)
    return fades(out, 0.004, 0.03), pre


# ================================================================ hook
def pan_curve(x, p):
    """constant-power pan of a mono signal with a per-sample pan curve p (-1..1)"""
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2)


def fly_rush(r, dur, tail=0.45):
    """the camera is already rushing low over the lawn at frame 0: a broad air rush at full speed that eases out"""
    w = G.whoosh(dur, r, peak=0.02, f_lo=260, f_hi=2600, width=1.0, tail=tail, air=0.35)
    lo = lp(colored(ns(dur), r, 1.2), 220, 2) * np.exp(-tt(dur) / (tail * 1.4)) * 0.5
    return widen(fades(w + lo, 0.002, 0.08), r, 9, 0.9)


def fountain_pass(r, t_pass, lat, speed, dur=0.9):
    """the fountain jet flashing past the lens: spray hiss + droplets swelling to the closest point at t_pass (s),
    panned from ahead (slightly to its side) to hard on its side, duller once it is behind the camera"""
    n = ns(dur)
    t = np.arange(n) / SR
    w = max(abs(lat) / speed, 0.03) * 1.6
    e = 1 / (1 + ((t - t_pass) / w) ** 2)
    spray = bp(colored(n, r, 0.2), 600, 10000, 1) * (0.7 + 0.3 * np.abs(smooth_noise(n, r, 14)))
    drops = bp(crackle(n, r, 900, 1500), 1500, 9000, 1) * 0.6
    body = bp(colored(n, r, 1.0), 150, 900, 1) * 0.35
    y = (spray + drops + body) * e
    behind = lp(y, 1800, 1)
    k = np.clip((t - t_pass) / 0.05, 0, 1)
    y = y * (1 - k) + behind * k * 0.8
    side = np.sign(lat) if lat else 1.0
    p = side * (0.25 + 0.6 * (0.5 + np.arctan((t - t_pass) * speed / max(abs(lat), 0.5)) / np.pi))
    return fades(pan_curve(y, p), 0.01, 0.06)


def grass_step(r, weight=1.0):
    """a running foot landing on the lawn: soft heel thump, grass swish, a little dust 'pff'"""
    d = 0.2
    t = tt(d)
    nz = r.standard_normal(len(t))
    heel = np.sin(phase(r.uniform(72, 96) * weight ** -0.25 * (1 + 0.3 * np.exp(-t / 0.01)))) * np.exp(-t / (0.024 * weight ** 0.5)) * 0.9 * weight
    grass = bp(nz, 1600, 7500, 1) * np.exp(-t / 0.028) * (1 - np.exp(-t / 0.004)) * 0.45
    crunch = bp(nz, 400, 1800, 1) * np.exp(-t / 0.012) * 0.35 * weight
    puff = lp(r.standard_normal(len(t)), 900, 2) * np.clip(t / 0.012, 0, 1) * np.exp(-t / 0.05) * 0.3
    return fades(heel + grass + crunch + puff, 0.0005, 0.03)


def lawn_scramble(r, steps, dur):
    """the five sprinting for the door: steps = [(t s, pan, gain dB, weight)]"""
    out = np.zeros((2, ns(dur + 0.3)))
    for tm, p, g, w in steps:
        place(out, pan(grass_step(r, w), p), tm + r.uniform(-0.004, 0.004), 10 ** (g / 20) * r.uniform(0.8, 1.0))
    return out


def carpet_step(r, weight=1.0):
    """a quick step on the Oval Office carpet: muffled thump + fibre brush"""
    d = 0.18
    t = tt(d)
    nz = r.standard_normal(len(t))
    thump = np.sin(phase(r.uniform(85, 115) * (1 + 0.2 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03) * weight
    padd = lp(nz, 1200, 2) * np.exp(-t / 0.015) * 0.5
    fib = bp(nz, 2000, 6000, 1) * np.exp(-t / 0.01) * 0.12
    return fades(thump + padd + fib, 0.0005, 0.02)


def scuff(r, dur=0.14, g=1.0):
    """a shoe skidding to a stop on carpet"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5 * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 40)))
    return bp(r.standard_normal(n), 500, 4500, 1) * e * 0.5 * g


def oval_scramble(r, steps, stops, burst_t, dur):
    """the five bursting into the Oval Office: steps = [(t, pan)], stops = [(t, pan)] (skids + suit cloth), and a group
    air rush peaking on the burst kick at burst_t"""
    out = np.zeros((2, ns(dur + 0.4)))
    for tm, p in steps:
        place(out, pan(carpet_step(r, r.uniform(0.7, 1.0)), p), tm)
    for tm, p in stops:
        d = r.uniform(0.1, 0.16)
        place(out, pan(scuff(r, d, 0.8) + 0.5 * X.cloth(r, d), p), tm - 0.03)
    pk = 0.16
    place(out, widen(G.whoosh(pk + 0.2, r, pk, 350, 2600, 0.9, 0.12, 0.25) * 0.7, r, 8, 0.8), burst_t - pk)
    return out


def body_check(r, pre=0.11):
    """the Boomer body-checks the outgoing president: whip whoosh in (the camera whips with it), a meaty shoulder THUD,
    suit cloth slap, a cartoon 'bonk' on top; anchor = impact"""
    n = ns(pre + 0.8)
    y = np.zeros(n)
    _pm(y, G.whoosh(pre + 0.03, r, pre, 500, 4200, 0.8, 0.03, 0.45) * 0.8, 0.0)
    m = ns(0.8)
    t = np.arange(m) / SR
    nz = r.standard_normal(m)
    thud = np.sin(phase(62 * (1 + 0.9 * np.exp(-t / 0.012)))) * np.exp(-t / 0.11) * 1.5
    meat = lp(nz, 600, 2) * np.exp(-t / 0.03) * 1.1
    slap = bp(nz, 900, 5000, 1) * np.exp(-t / 0.008) * 0.7
    bonk = np.sin(phase(330 * (1 + 0.6 * np.exp(-t / 0.015)) * (1 - 0.25 * np.clip(t / 0.12, 0, 1)))) * np.exp(-t / 0.07) * 0.35
    cl = np.pad(X.cloth(r, 0.2), (0, m - ns(0.2))) * 0.5
    _pm(y, thud + meat + slap + bonk + np.roll(cl, ns(0.01)), pre)
    return fades(y, 0.002, 0.1), pre


def slide_squeak(r, dur, p0=0.05, p1=0.9):
    """comic slide-out: a rubber shoe-squeak glissando (up, then sagging) as he skids out of frame, panned with him,
    and a quick zip as he leaves the picture"""
    n = ns(dur + 0.25)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f0 = np.interp(u, [0, 0.3, 1], [640, 1180, 560]) * (1 + 0.02 * smooth_noise(n, r, 30))
    ph = phase(f0)
    rough = 0.55 + 0.45 * np.abs(smooth_noise(n, r, 70))
    sq = (np.sin(ph) + 0.5 * np.sin(2 * ph + 0.4) + 0.25 * np.sin(3 * ph + 1.0) + 0.12 * np.sin(4 * ph)) * rough
    env = np.clip(t / 0.015, 0, 1) * np.clip((dur - t) / 0.04, 0, 1)
    fr = bp(r.standard_normal(n), 1200, 6000, 1) * env * 0.18
    y = bp(sq * env * 0.6, 450, 7000, 1) + fr
    out = pan_curve(y, p0 + (p1 - p0) * u)
    z = X.pass_by(r, 0.3, 0.6, 1.0, 0.12, 900, 4500) * 0.5
    place(out, z, max(0.0, dur - 0.1))
    return fades(out, 0.002, 0.04)


def chair_pop(r, f0=880.0, big=False):
    """musical chairs: the next generation POPS into the chair - a cartoon cork 'bloop', a cushion fwump and the
    world-colour flash as a bright 'shing'; anchor = pop"""
    d = 0.5
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    f = f0 * (0.45 + 0.55 * (1 - np.exp(-t / 0.012)))
    bloop = np.sin(phase(f)) * np.exp(-t / 0.045) * (1 - np.exp(-t / 0.0008)) * 0.9
    click = hp(nz, 3000) * np.exp(-t / 0.0009) * 0.4
    fwump = lp(nz, 450, 2) * np.exp(-t / 0.035) * 0.9 + np.sin(phase(92 * (1 + 0.4 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) * 0.6
    shing = bp(colored(n, r, 0.0), 4500, 12000, 1) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.07) * 0.35
    shing += modal(d, [(f0 * 2.0, 0.12, 0.18), (f0 * 2.76, 0.07, 0.12), (f0 * 4.1, 0.04, 0.08)], r)
    y = bloop + click + fwump * (1.4 if big else 1.0) + shing * (1.3 if big else 1.0)
    if big:
        y += np.sin(phase(50 * (1 + 0.8 * np.exp(-t / 0.015)))) * np.exp(-t / 0.12) * 1.0
    return widen(fades(y, 0.0005, 0.06), r, 7, 0.7)


def clock_whirl(r, dur, rate, land=True):
    """a wall clock spinning a whole day: tick / tock alternating at `rate(t)` ticks/s (slow tick-tock -> a whirring
    ratchet -> tick-tock), a spring whirr that follows the speed, a clack when the hands land at dur"""
    n = ns(dur + 0.3)
    y = np.zeros(n)
    tm, k = 0.0, 0
    while tm < dur:
        hi = k % 2 == 0
        f = r.uniform(3100, 3400) if hi else r.uniform(2200, 2450)
        c = modal(0.04, [(f, 1.0, 0.004), (f * 1.62, 0.35, 0.002), (r.uniform(900, 1100), 0.4, 0.006)], r)
        c += hp(r.standard_normal(ns(0.04)), 4000) * np.exp(-tt(0.04) / 0.0005) * 0.4
        sp = rate(tm)
        _pm(y, c * (0.9 if hi else 0.7) * (1 - 0.35 * np.clip((sp - 20) / 40, 0, 1)), tm)
        tm += 1 / max(sp, 2.0)
        k += 1
    t = np.arange(n) / SR
    sp = np.array([rate(x) for x in np.minimum(t, dur)])
    wh = np.clip((sp - 12) / 45, 0, 1) * (t < dur)
    whirr = bp(colored(n, r, 0.4), 1200, 6000, 1) * lp(wh, 30, 1) * 0.12
    y = y + whirr
    if land:
        c = modal(0.12, [(r.uniform(1700, 1900), 1.0, 0.012), (3900, 0.5, 0.006), (620, 0.6, 0.02)], r)
        _pm(y, c * 0.9, dur)
    return fades(y, 0.002, 0.05)


def lineup_lights(r):
    """police lineup: the harsh top lights slam on - a heavy breaker KA-CHUNK, the lamps fizzing alight, then their buzz"""
    d = 1.2
    n = ns(d)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for dt, g in [(0.0, 0.8), (0.035, 1.0)]:
        m = ns(0.3)
        tl = np.arange(m) / SR
        c = np.sin(phase(78 * (1 + 0.6 * np.exp(-tl / 0.01)))) * np.exp(-tl / 0.05) * 1.1
        c += modal(0.3, [(r.uniform(420, 480), 0.7, 0.03), (r.uniform(1150, 1300), 0.5, 0.015), (r.uniform(2600, 2900), 0.3, 0.006)], r)
        c += hp(r.standard_normal(m), 2500) * np.exp(-tl / 0.0012) * 0.5
        _pm(y, c * g, dt)
    on = per_frame(n, [0, 0, 1, 0.2, 1, 0.6, 1, 1], 0.03)
    hum = sum(np.sin(TAU * 120 * k * t + k) / k ** 0.9 for k in range(1, 30))
    buzz = bp(hum, 150, 6000, 1) * on * np.clip((d - t) / 0.6, 0, 1) * 0.18
    fizz = bp(crackle(n, r, 500, 2000), 2000, 9000, 1) * per_frame(n, [0, 0, 1, 0.8, 0.6, 0.3, 0.1], 0.03) * 0.5
    return fades(st(y) + widen(buzz + fizz, r, 6, 0.6), 0.001, 0.08)


def bulb_pop(r, g=1.0, big=False):
    """one window blowing out: a lamp fizz, the sharp glass POP, an electric zap, a few shards tinkling after"""
    d = 0.6 if not big else 1.1
    n = ns(d)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    crack = hp(nz, 1500) * np.exp(-t / (0.0018 if not big else 0.003)) * 1.2
    thump = np.sin(phase((150 if not big else 75) * (1 + 0.6 * np.exp(-t / 0.008)))) * np.exp(-t / (0.02 if not big else 0.09)) * (0.6 if not big else 1.4)
    glass = modal(d, [(r.uniform(3200, 4200), 0.35, 0.05), (r.uniform(5200, 6400), 0.25, 0.03), (r.uniform(7400, 8800), 0.15, 0.02)], r)
    zf = r.uniform(1800, 2800)
    zap = X.bl_square(zf * (1 - 0.5 * np.clip(t / 0.05, 0, 1)), 9000) * np.exp(-t / (0.018 if not big else 0.05)) * 0.18
    sizzle = bp(crackle(n, r, 700 if not big else 1400, 2500), 2500, 10000, 1) * np.exp(-t / (0.12 if not big else 0.35)) * 0.45
    y = crack + thump + glass + zap + sizzle
    for _ in range(3 if not big else 9):
        c = modal(0.12, [(r.uniform(2800, 6500), 1.0, r.uniform(0.02, 0.05)), (r.uniform(7000, 9500), 0.4, 0.015)], r)
        _pm(y, c * r.uniform(0.08, 0.2), r.uniform(0.06, 0.4 if not big else 0.8))
    return fades(y * g, 0.0003, 0.08)


def window_blowout(r, pops, dur):
    """the White House windows blow out one by one: pops = [(t s, pan)]; each lamp fizzes for the 5 frames it flickers,
    then pops (glass + zap + sparks); a dark electric crackle under the whole cascade"""
    out = np.zeros((2, ns(dur + 0.7)))
    for tm, p in pops:
        m = ns(5 * FR)
        fl = bp(crackle(m, r, 300, 2500), 2000, 8000, 1) * per_frame(m, [r.uniform(0.1, 0.5) for _ in range(5)]) * 0.15
        place(out, pan(fl, p), tm - 5 * FR)
        place(out, pan(bulb_pop(r, r.uniform(0.6, 1.0)), p), tm)
    n = out.shape[1]
    t = np.arange(n) / SR
    under = bp(crackle(n, r, 250, 1500), 1500, 7000, 1) * np.clip(t / 0.1, 0, 1) * np.clip((dur + 0.2 - t) / 0.3, 0, 1) * 0.2
    return out + widen(under, r, 9, 0.9)


def lantern_pop(r):
    """on 'it': the fanlight and the porch lantern blow together - a deep POP, a burst of glass and a falling spark shower"""
    y = bulb_pop(r, 1.0, True)
    out = widen(y, r, 7, 0.8)
    place(out, st(bulb_pop(r, 0.8, True) * 0.7), FR)
    n = ns(1.0)
    t = np.arange(n) / SR
    shower = bp(crackle(n, r, 1800, 2500), 2500, 11000, 1) * np.exp(-t / 0.3) * np.clip(t / 0.03, 0, 1) * 0.35
    for _ in range(10):
        m = ns(0.08)
        tl = np.arange(m) / SR
        z = X.bl_square(np.full(m, r.uniform(1500, 3000)) * (1 - 0.6 * tl / 0.08), 8000) * np.exp(-tl / 0.02) * 0.06
        _pm(shower, z, r.uniform(0.05, 0.6))
    place(out, widen(shower, r, 10, 1.0), 0.02)
    return fades(out, 0.0003, 0.1)


BELL = [(0.5, 0.6, 2.6), (1.0, 1.0, 2.0), (1.19, 0.55, 1.4), (1.5, 0.35, 1.0), (2.0, 0.5, 0.9), (2.51, 0.22, 0.55), (2.66, 0.18, 0.45),
        (3.01, 0.14, 0.35), (4.07, 0.08, 0.2)]


def midnight_bell(r, f=164.81, until=2.2, fade=0.3):
    """the clock strikes midnight: one deep tower-bell strike (hum, prime, minor-third tierce, quint, nominal...), the
    hammer clank, a low 'dun' under it; rung out to silence at `until` (s)"""
    d = until
    n = ns(d)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, a, tau in BELL:
        fk = f * k * (1 + r.uniform(-0.002, 0.002))
        beat = 1 + 0.12 * np.sin(TAU * r.uniform(0.6, 1.4) * t + r.uniform(0, TAU))
        y += a * np.exp(-t / tau) * np.sin(TAU * fk * t + r.uniform(0, TAU)) * beat
    y *= 1 - np.exp(-t / 0.002)
    clank = hp(r.standard_normal(n), 1800) * np.exp(-t / 0.004) * 0.6
    clank += modal(d, [(r.uniform(2300, 2600), 0.25, 0.08), (r.uniform(3600, 4000), 0.15, 0.05)], r)
    dun = np.sin(phase(41.2 * (1 + 0.6 * np.exp(-t / 0.02)))) * np.exp(-t / 0.45) * 0.9
    out = (y * 0.5 + clank + dun) * np.clip((d - t) / fade, 0, 1) ** 1.5
    return widen(fades(out, 0.0005, 0.005), r, 12, 0.6)


def lineup_bed(dur, r):
    """the lineup room: dead concrete air + the harsh top lights' buzz (120 Hz harmonics, a faint flicker crackle)"""
    n = ns(dur)
    t = np.arange(n) / SR
    x = X.bed_room(dur, r, 0.0) * 0.8
    hum = sum(np.sin(TAU * 120 * k * t + k) / k ** 0.9 for k in range(1, 30)) * (1 + 0.15 * smooth_noise(n, r, 6))
    x += widen(bp(hum, 150, 6000, 1) * 0.05 + bp(crackle(n, r, 40, 2500), 2500, 8000, 1) * 0.05, r, 5, 0.5)
    return x


def title_ticks(r, times, f0=6200.0):
    """the typed title: one very soft high 'tk' per letter (times s); two letters on one frame land 6 ms apart"""
    y = np.zeros(ns(max(times) + 0.1))
    last, k = None, 0
    for tm in times:
        k = k + 1 if tm == last else 0
        last = tm
        d = 0.025
        tl = tt(d)
        c = hp(r.standard_normal(len(tl)), 5000) * np.exp(-tl / 0.0006) * 0.7
        c += np.sin(TAU * f0 * r.uniform(0.92, 1.08) * tl) * np.exp(-tl / 0.006) * 0.5
        _pm(y, c * r.uniform(0.6, 1.0), tm + 0.006 * k)
    return fades(y, 0.0, 0.01)


def title_pop(r, f0=660.0):
    """world title slams in: air suck, card slap, low thump, a small tonal pop; anchor = impact"""
    pre = 0.07
    n = ns(pre + 0.5)
    y = np.zeros(n)
    _pm(y, G.whoosh(pre + 0.01, r, pre, 700, 4500, 0.7, 0.01, 0.3) * 0.45, 0.0)
    m = ns(0.5)
    t = np.arange(m) / SR
    slap = bp(r.standard_normal(m), 700, 7000, 1) * np.exp(-t / 0.006) * 1.1
    thump = np.sin(phase(105 * (1 + 0.7 * np.exp(-t / 0.012)))) * np.exp(-t / 0.05) * 0.9
    pop = np.sin(phase(f0 * (1 + 0.5 * (1 - np.exp(-t / 0.02))))) * np.exp(-t / 0.06) * 0.35
    _pm(y, slap + thump + pop, pre)
    return fades(y, 0.002, 0.05), pre


def clock_spin(r, dur):
    """clock hands spin: fast ratchet ticks easing in and out (the hands ease)"""
    y = np.zeros(ns(dur + 0.05))
    tm = 0.0
    while tm < dur:
        u = tm / dur
        rate = 10 + 30 * np.sin(np.pi * np.clip(u, 0, 1))
        c = modal(0.03, [(r.uniform(3000, 3400), 1.0, 0.003), (r.uniform(5200, 5800), 0.4, 0.002)], r)
        c += hp(r.standard_normal(ns(0.03)), 4000) * np.exp(-tt(0.03) / 0.0004) * 0.4
        _pm(y, c * r.uniform(0.6, 1.0), tm)
        tm += 1 / rate
    return y


def clock_ding(r, f=2349.0):
    """the hands land: tick + small bright bell"""
    d = 1.0
    y = X.bell_tone(f, r, d, 0.7, 0.35) * 0.8
    y += modal(d, [(f * 1.5, 0.3, 0.2)], r)
    c = modal(0.04, [(3600, 1.0, 0.003)], r) + hp(r.standard_normal(ns(0.04)), 4000) * np.exp(-tt(0.04) / 0.0005)
    _pm(y, c * 0.6, 0.0)
    return fades(y, 0.0, 0.1)


# ================================================================ desk / paper
def stamp_thud(r, size=1.0, wood=1.0):
    """rubber stamp slammed down: tiny air drop, sub THUD, desk body, rubber/paper slap, ink squelch; anchor = impact"""
    pre = 0.06
    dur = pre + 0.9
    n = ns(dur)
    y = np.zeros(n)
    _pm(y, G.whoosh(pre + 0.01, r, pre, 400, 2400, 0.8, 0.01, 0.2) * 0.35, 0.0)
    m = ns(0.9)
    t = np.arange(m) / SR
    sub = np.sin(phase(52 * size ** -0.2 * (1 + 0.9 * np.exp(-t / 0.014)))) * np.exp(-t / (0.17 * size)) * 1.6
    body = modal(0.9, [(r.uniform(115, 130), 1.0, 0.07), (r.uniform(205, 230), 0.8, 0.05), (r.uniform(330, 370), 0.55, 0.035),
                       (r.uniform(560, 640), 0.35, 0.02), (r.uniform(1000, 1150), 0.2, 0.01)], r) * 0.9 * wood
    nz = r.standard_normal(m)
    slap = bp(nz, 500, 5000, 1) * np.exp(-t / 0.009) * 1.0
    crack = hp(nz, 2500) * np.exp(-t / 0.0012) * 0.6
    sq = bp(nz, 1500, 4000, 1) * np.clip((t - 0.02) / 0.02, 0, 1) * np.exp(-t / 0.05) * 0.08
    _pm(y, sub + body + slap + crack + sq, pre)
    return fades(y, 0.002, 0.1), pre


def fist_slam(r):
    """a fist slams the wooden desk: heavy thump, desk boom, everything on it jumps and rattles"""
    dur = 1.1
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(phase(58 * (1 + 0.8 * np.exp(-t / 0.012)))) * np.exp(-t / 0.15) * 1.6
    y += modal(dur, [(98, 1.0, 0.09), (176, 0.9, 0.06), (288, 0.7, 0.045), (455, 0.45, 0.03), (790, 0.25, 0.015)], r) * 1.0
    nz = r.standard_normal(n)
    y += bp(nz, 200, 2500, 1) * np.exp(-t / 0.02) * 0.9 + hp(nz, 2500) * np.exp(-t / 0.002) * 0.4
    ratt = G.rattle(0.45, r, 60, np.exp(-np.linspace(0, 1, ns(0.45)) * 3), heavy=False) * 0.25
    _pm(y, ratt, 0.03)
    for k in range(3):        # pens / cup jump and land
        c = modal(0.15, [(r.uniform(900, 1400), 1.0, 0.015), (r.uniform(2500, 3300), 0.5, 0.008)], r) * r.uniform(0.15, 0.3)
        _pm(y, c, r.uniform(0.12, 0.3))
    return fades(y, 0.0, 0.1)


def pen_scribble(r, dur, rate=7.0, bright=1.0):
    """ballpoint signature: friction strokes on paper with lifts, a final dot"""
    n = ns(dur + 0.1)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur - 0.05:
        L = min(r.uniform(0.07, 0.17), dur - tm)
        m = ns(L)
        tl = np.arange(m) / SR
        e = np.sin(np.pi * tl / L) ** 1.2
        sp = 0.6 + 0.4 * np.sin(np.pi * tl / L)
        imp = G.stick_slip(L, 600 + 1400 * sp * r.uniform(0.8, 1.2), r, 0.5, e)
        s = resbank(imp, [(r.uniform(1800, 2300), 4, 1.0), (r.uniform(3300, 3900), 5, 0.7), (r.uniform(5200, 6000), 6, 0.4 * bright)])
        s += bp(r.standard_normal(m), 2000, 8000, 1) * e * 0.12
        _pm(y, s, tm)
        tm += L + (r.uniform(0.02, 0.07) if r.uniform() < 0.4 else 0.005)
    dot = hp(r.standard_normal(ns(0.02)), 2000) * np.exp(-tt(0.02) / 0.002)
    _pm(y, dot * 0.8, dur)
    return fades(y, 0.003, 0.02)


def marker_arrow(r, dur):
    """big marker draws the arrow across the map: felt squeal + rising swoosh, then the arrowhead THUNK at `dur`"""
    n = ns(dur + 0.6)
    t = np.arange(n) / SR
    y = np.zeros(n)
    w = G.whoosh(dur + 0.08, r, dur, 300, 3800, 0.85, 0.05, 0.25) * 0.8
    _pm(y, w, 0.0)
    m = ns(dur)
    tl = np.arange(m) / SR
    e = np.clip(tl / 0.08, 0, 1) * (0.6 + 0.4 * tl / dur)
    sq = G.stick_slip(dur, 900 + 600 * tl / dur, r, 0.25, e)
    sq = resbank(sq, [(2600, 14, 1.0), (4100, 16, 0.5)]) * 0.35
    _pm(y, sq, 0.0)
    hit, pre = stamp_thud(r, 0.8, 0.6)
    _pm(y, hit * 0.8, dur - pre)
    return fades(y, 0.003, 0.08)


def page_flap(r, g=1.0):
    d = 0.06
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 600, 6000, 1) * np.exp(-t / 0.01) * (1 - np.exp(-t / 0.002))
    y += np.sin(TAU * r.uniform(180, 260) * t) * np.exp(-t / 0.012) * 0.3
    return y * g


def calendar_burr(r, dur):
    """wall calendar spinning back: page flaps accelerating to a burr, easing out, a final page slap at `dur`"""
    n = ns(dur + 0.3)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        u = tm / dur
        rate = 9 + 32 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.8
        _pm(y, page_flap(r, r.uniform(0.5, 1.0)), tm)
        tm += 1 / rate
    _pm(y, page_flap(r, 1.6), dur)
    _pm(y, X.label_tick(r) * 0.6, dur + 0.01)
    return widen(fades(y, 0.002, 0.05), r, 5, 0.6)


def tape_rewind(r, dur):
    """cassette / VHS rewind: chipmunk warble rising, motor whirr, stops with a clunk"""
    n = ns(dur + 0.15)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    sp = np.sin(np.pi * u) ** 0.6
    y = np.zeros(n)
    for k in range(5):
        f = r.uniform(700, 1600) * (1 + 2.5 * sp) * (1 + 0.15 * smooth_noise(n, r, 14))
        y += np.sin(phase(f)) * (0.5 + 0.5 * smooth_noise(n, r, 22)) * r.uniform(0.3, 0.8)
    y = bp(y, 500, 7000, 1) * sp * (t < dur) * 0.4
    y += bp(colored(n, r, 0.8), 300, 2500, 1) * sp * (t < dur) * 0.25
    clunk = modal(0.15, [(420, 1.0, 0.02), (1300, 0.5, 0.008)], r)
    _pm(y, clunk * 0.8, dur)
    return fades(y, 0.01, 0.03)


# ================================================================ gen x outdoors
def door_hiss(r, dur, cars=7):
    """identical gull-wing doors rising in sync: latch clicks, gas-strut hiss, servo whirr, the top clunk at `dur`"""
    n = ns(dur + 0.5)
    out = np.zeros((2, n))
    for c in range(cars):
        dt = r.normal(0, 0.008)
        y = np.zeros(n)
        t = np.arange(n) / SR
        _pm(y, X.latch(r) * 0.5, max(0.0, dt))
        m = ns(dur)
        tl = np.arange(m) / SR
        e = np.clip(tl / 0.1, 0, 1) * np.clip((dur - tl) / 0.12, 0, 1)
        hs = bp(colored(m, r, 0.3), 2500, 9000, 2) * e * 0.5
        wh = bp(X.bl_square(260 + 60 * tl / dur, 5000), 300, 3000, 1) * e * 0.06
        _pm(y, hs + wh, max(0.0, dt) + 0.03)
        cl = modal(0.25, [(r.uniform(300, 380), 1.0, 0.03), (r.uniform(900, 1100), 0.5, 0.012)], r) + hp(r.standard_normal(ns(0.25)), 3000) * np.exp(-tt(0.25) / 0.001) * 0.4
        _pm(y, cl * 0.7, dur + dt)
        out += pan(y, (c - (cars - 1) / 2) / cars * 1.2) * (1.0 - 0.08 * abs(c - cars // 2))
    return fades(out / np.sqrt(cars), 0.002, 0.08)


def highway_bed(dur, r):
    """a road full of the same 80s coupe: road roar, a chorus of engine hums, tyre hiss, cars passing"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = lp(colored(n, r, 1.2), 650, 2) * 0.8 + bp(colored(n, r, 0.6), 700, 3200, 1) * 0.18
    for k in range(5):
        f = 31 * r.uniform(0.95, 1.06)
        ph = phase(f * (1 + 0.02 * smooth_noise(n, r, 0.6)))
        e = sum(np.sin(j * ph + r.uniform(0, TAU)) / j ** 0.9 for j in range(1, 14))
        out += pan(lp(e, 700, 2) * 0.12, r.uniform(-0.6, 0.6))
    tm = r.uniform(0.2, 0.8)
    while tm < dur - 0.5:
        pb = X.pass_by(r, 0.9, r.choice([-0.7, 0.7]), 0.0, 0.4, 250, 1600) * 0.5
        place(out, pb, tm)
        tm += r.uniform(0.7, 1.3)
    return out


def crowd_roar(dur, r, env=None, bright=1.0, voices=0, base=(110, 220)):
    """big crowd: formant-shaped noise layers with their own swells (cheap, dense), + a few babble voices on top"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        nz = colored(n, r, 0.8)
        y = np.zeros(n)
        for f, q, g in [(480, 2.5, 1.0), (950, 3.0, 0.75), (1700, 3.5, 0.45 * bright), (2600, 4.0, 0.25 * bright)]:
            y += reson(nz, f * r.uniform(0.95, 1.05), q) * g * (0.7 + 0.3 * smooth_noise(n, r, 1.5))
        y += lp(nz, 300, 2) * 0.35
        out[ch] = y * (0.75 + 0.25 * smooth_noise(n, r, 0.7))
    for v in range(voices):
        b = G.babble(dur, r, r.uniform(*base), r.uniform(0.95, 1.2), 4.5, 0.8, 3000)
        out += pan(b * r.uniform(0.04, 0.08), r.uniform(-0.7, 0.7))
    if env is not None:
        out *= env[None, :]
    return out


def two_finger_whistle(r):
    d = r.uniform(0.35, 0.6)
    n = ns(d)
    t = np.arange(n) / SR
    f = r.uniform(2300, 2900) * (1 + 0.25 * np.sin(np.pi * np.clip(t / d, 0, 1)) - 0.1 * (t / d))
    y = np.sin(phase(f)) * np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.06, 0, 1)
    return y + bp(r.standard_normal(n), 2000, 5000, 1) * 0.05


def cheer(dur, r, people=10, env=None, claps=24, whistles=3, kid=False, base=(120, 240)):
    """crowd cheering: noise roar swell + individual hurrahs + applause + two-finger whistles"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.4, 0, 1) if env is None else env
    out = crowd_roar(dur, r, e, 1.2) * 0.9
    for p in range(people):
        h = G.hurrah(r, r.uniform(*base), r.uniform(1.0, 1.25), kid)
        place(out, pan(h * r.uniform(0.15, 0.3), r.uniform(-0.8, 0.8)), r.uniform(0.0, max(0.05, dur - 0.8)))
    if claps:
        out += G.applause(dur, r, claps, e) * 0.5
    for w in range(whistles):
        place(out, pan(two_finger_whistle(r) * 0.18, r.uniform(-0.7, 0.7)), r.uniform(0.1, max(0.15, dur - 0.7)))
    return out


def crowd_gasp(r, people=14):
    """a crowd gasps 'oh!' together (formant voices, short, tight in time)"""
    out = np.zeros((2, ns(0.8)))
    for p in range(people):
        y = G.oof(r, "oh", r.uniform(140, 260), r.uniform(1.0, 1.25))
        place(out, pan(y * r.uniform(0.4, 0.9), r.uniform(-0.8, 0.8)), abs(r.normal(0, 0.03)))
    air = bp(r.standard_normal(ns(0.5)), 800, 5000, 1) * np.exp(-tt(0.5) / 0.12) * 0.15
    place(out, widen(air, r, 8, 1.0), 0.0)
    return fades(out, 0.005, 0.1)


def seats_rise(r, dur=1.0):
    """a stadium stands up: low body rumble swell, hundreds of seats flipping up, clothes"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    sw = np.clip(t / 0.25, 0, 1) * np.exp(-np.maximum(t - 0.35, 0) / 0.35)
    for ch in range(2):
        out[ch] = lp(colored(n, r, 2.0), 160, 2) * sw * 1.2
    cl = np.zeros(n)
    tm = 0.0
    while tm < dur * 0.85:
        dens = 260 * np.exp(-((tm - 0.3) / 0.22) ** 2) + 20
        c = modal(0.05, [(r.uniform(600, 1100), 1.0, 0.008), (r.uniform(1800, 2600), 0.5, 0.004)], r)
        _pm(cl, c * r.uniform(0.2, 0.6), tm)
        tm += r.exponential(1 / dens)
    out += widen(cl * 0.5, r, 9, 1.0)
    out += widen(bp(colored(n, r, 0.5), 600, 5000, 1) * sw * 0.15, r, 7, 1.0)
    return fades(out, 0.01, 0.1)


def moon_slide(r, dur, step=0.5, people=8):
    """the whole stand moonwalks: sneaker slides on concrete, one per step, a few squeaks"""
    n = ns(dur)
    out = np.zeros((2, n))
    tm = 0.0
    while tm < dur - 0.1:
        L = step * 0.8
        for p in range(people):
            m = ns(L)
            tl = np.arange(m) / SR
            e = np.clip(tl / 0.05, 0, 1) * np.clip((L - tl) / 0.15, 0, 1)
            s = bp(colored(m, r, 0.4), 1400, 7000, 1) * e * 0.3
            if r.uniform() < 0.25:
                sq = G.stick_slip(0.09, 1500 + r.uniform(-200, 400), r, 0.05, None)
                s[: ns(0.09)] += resbank(sq, [(r.uniform(1800, 2600), 25, 1.0)])[: min(ns(0.09), m)] * 0.25
            place(out, pan(s, r.uniform(-0.8, 0.8)), tm + abs(r.normal(0, 0.012)))
        tm += step
    return out / np.sqrt(people)


# ================================================================ millennial
def wind_chimes(dur, r, density=1.6, root=84):
    """soft bamboo-free metal chimes: sparse pentatonic bell notes, long decay, slow pans"""
    n = ns(dur + 2.0)
    out = np.zeros((2, n))
    scale = [0, 2, 4, 7, 9, 12, 14]
    tm = r.uniform(0.0, 0.4)
    while tm < dur:
        m = root + scale[int(r.integers(len(scale)))]
        b = X.bell_tone(m2f(m), r, 2.0, 0.35, r.uniform(0.6, 1.1)) * r.uniform(0.3, 0.8)
        place(out, pan(b, r.uniform(-0.7, 0.7)), tm)
        tm += r.exponential(1 / density) + 0.08
    return out[:, : ns(dur)]


def singing_bowl(r, f=262.0, dur=3.0):
    """struck singing bowl: beating pairs of partials, long ring, soft mallet"""
    t = tt(dur)
    y = np.zeros(len(t))
    for k, (m, a, tau) in enumerate([(1.0, 1.0, 2.4), (2.71, 0.5, 1.6), (5.15, 0.25, 0.9), (8.2, 0.1, 0.5)]):
        for d in (-1, 1):
            y += a * 0.5 * np.exp(-t / tau) * np.sin(TAU * f * m * (1 + d * 0.0016 * (k + 1)) * t + r.uniform(0, TAU))
    y += lp(r.standard_normal(len(t)), 900, 1) * np.exp(-t / 0.006) * 0.3
    return fades(y * (1 - np.exp(-t / 0.004)), 0.0, 0.3)


def mass_cloth(r, dur=0.55):
    """a lawn of people change pose: a soft wide cloth whoosh"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    y = bp(colored(n, r, 0.5), 700, 6000, 1) * e * (0.7 + 0.3 * smooth_noise(n, r, 18))
    return widen(y + G.whoosh(dur, r, dur * 0.45, 300, 1500, 0.9, 0.15, 0.1) * 0.5, r, 10, 1.0)


def office_bed(dur, r):
    """empty office: room tone, fluorescent tube hum + buzz, faint HVAC"""
    n = ns(dur)
    t = np.arange(n) / SR
    x = X.bed_room(dur, r, 0.0) * 0.8
    h = sum(np.sin(TAU * 120 * k * t + k) / k ** 1.1 for k in range(1, 30)) * (1 + 0.05 * smooth_noise(n, r, 3))
    x += st(bp(h, 110, 6000, 1) * 0.03)
    x += st(bp(colored(n, r, 0.4), 4000, 9000, 1) * 0.02)
    return x


def snow_wind(dur, r):
    """January wind: gusty low roar, a whistling howl, fine snow hiss"""
    n = ns(dur)
    t = np.arange(n) / SR
    g = np.clip(0.55 + 0.45 * smooth_noise(n, r, 0.5), 0.1, 1.0)
    x = G.breeze(dur, r, 1.0, 0.5, 700) * g[None, :]
    fc = 650 + 250 * smooth_noise(n, r, 0.3)
    howl = shape(colored(n, r, 0.6), lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.06) ** 2), 2048, 512)
    x += widen(howl * g ** 2 * 0.6, r, 13, 0.8)
    x += widen(hp(colored(n, r, 0.3), 5000, 2) * g * 0.05, r, 7, 1.0)
    return x


def teeth_chatter(r, dur=1.0, rate=16.0):
    """shivering: fast teeth clicks + a little 'brrr' lip trill"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        c = modal(0.02, [(r.uniform(2600, 3200), 1.0, 0.0015), (r.uniform(4500, 5200), 0.5, 0.001)], r)
        _pm(y, c * r.uniform(0.5, 1.0), tm)
        tm += 1 / rate * r.uniform(0.8, 1.2)
    br = bp(r.standard_normal(n), 300, 2000, 1) * (0.5 + 0.5 * np.sin(TAU * 28 * t)) ** 2 * 0.15
    return fades((y + br) * np.clip((dur - t) / 0.2, 0, 1), 0.01, 0.05)


def ice_rattle(r, shakes=(0.0, 0.22)):
    """ice cubes in a big plastic cup, shaken twice"""
    y = np.zeros(ns(0.8))
    for s0 in shakes:
        for k in range(7):
            f0 = r.uniform(1400, 3800)
            c = modal(0.12, [(f0, 1.0, r.uniform(0.01, 0.025)), (f0 * r.uniform(1.6, 2.4), 0.4, 0.008)], r)
            c += hp(r.standard_normal(ns(0.12)), 3000) * np.exp(-tt(0.12) / 0.0006) * 0.4
            _pm(y, c * r.uniform(0.3, 1.0), s0 + abs(r.normal(0, 0.025)))
        cup = bp(r.standard_normal(ns(0.1)), 300, 1500, 1) * np.exp(-tt(0.1) / 0.02) * 0.3
        _pm(y, cup, s0)
    return fades(y, 0.0, 0.05)


def boing(r, f=190.0, dur=0.7, depth=0.35):
    """cartoon spring 'boi-oi-oing': plucked twang with a fast, decaying vibrato + spring buzz"""
    n = ns(dur)
    t = np.arange(n) / SR
    vib = 1 + depth * np.exp(-t / 0.22) * np.sin(TAU * 13 * t)
    ph = phase(f * vib * (1 + 0.15 * np.exp(-t / 0.02)))
    y = (np.sin(ph) + 0.45 * np.sin(2 * ph + 0.3) + 0.2 * np.sin(3 * ph + 1.1)) * np.exp(-t / 0.25) * (1 - np.exp(-t / 0.002))
    y += np.sin(TAU * 2900 * t + 3 * np.sin(TAU * 13 * t)) * np.exp(-t / 0.05) * 0.08
    return fades(y, 0.0, 0.05)


# ================================================================ gen z
def shutter(r, g=1.0):
    """phone camera shutter: 'ch-chk'"""
    y = np.zeros(ns(0.12))
    for dt, a in [(0.0, 1.0), (0.045, 0.7)]:
        c = bp(r.standard_normal(ns(0.03)), 1800, 9000, 1) * np.exp(-tt(0.03) / 0.003)
        c += modal(0.03, [(r.uniform(2500, 3200), 0.6, 0.003)], r)
        _pm(y, c * a, dt)
    return y * g


def whisk(r, dur=0.5):
    """bamboo matcha whisk: fast frothy strokes"""
    n = ns(dur)
    t = np.arange(n) / SR
    m = (0.5 + 0.5 * np.sin(TAU * 11 * t)) ** 2
    y = bp(colored(n, r, 0.3), 2000, 9000, 1) * m * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    y += G.bubbles(dur, r, 60, 1500, 4000, (0.002, 0.006), m) * 0.3
    return y * 0.6


def ping(r, f0=1568.0, g=1.0):
    """notification ping: soft two-note marimba-ish blip"""
    y = np.zeros(ns(0.4))
    for dt, f in [(0.0, f0), (0.07, f0 * 1.335)]:
        b = modal(0.3, [(f, 1.0, 0.09), (f * 3.9, 0.15, 0.02), (f * 2.0, 0.08, 0.05)], r)
        _pm(y, b, dt)
    return fades(y * g, 0.001, 0.05)


def like_counter(r, dur, rate0=8.0, rate1=45.0, f0=1100.0, f1=2600.0):
    """likes counting up: tiny pops accelerating and rising in pitch (anchor = start)"""
    y = np.zeros(ns(dur + 0.15))
    tm = 0.0
    while tm < dur:
        u = tm / dur
        f = f0 * (f1 / f0) ** u
        _pm(y, X.heart_pop(r, f) * (0.5 + 0.4 * u), tm)
        tm += 1 / (rate0 + (rate1 - rate0) * u ** 1.6)
    return y


def like_trickle(r, times, f0=900.0, step=40.0):
    """a few likes arrive one by one at `times` (s): small pops slowly rising"""
    y = np.zeros(ns(max(times) + 0.2))
    for k, tm in enumerate(times):
        _pm(y, X.heart_pop(r, f0 + step * k) * r.uniform(0.7, 1.0), tm)
    return y


def error_buzz(r, dur=0.32):
    """REJECTED: a low flat 'bzzzt' (two square tones a semitone apart)"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = X.bl_square(np.full(n, 98.0), 5000) + X.bl_square(np.full(n, 103.8), 5000)
    y = bp(y, 120, 3000, 1) * np.clip(t / 0.01, 0, 1) * np.clip((dur - t) / 0.04, 0, 1) * 0.4
    return y


def success_chime(r, root=84):
    """PASSED: a bright rising major chime + sparkle"""
    y = np.zeros(ns(1.2))
    for k, m in enumerate([root, root + 4, root + 7, root + 12]):
        _pm(y, X.bell_tone(m2f(m), r, 1.0, 0.5, 0.35) * (0.6 + 0.1 * k), k * 0.055)
    return widen(fades(y, 0.0, 0.1), r, 6, 0.7)


def strobe_zap(r, big=1.0):
    """strobe flash: electric zap + bright hiss + a small low punch"""
    d = 0.45
    n = ns(d)
    t = np.arange(n) / SR
    z = X.bl_square(np.full(n, 3100.0) * (1 - 0.4 * np.clip(t / 0.04, 0, 1)), 12000) * np.exp(-t / 0.012) * 0.25
    hs = hp(colored(n, r, 0.1), 5000, 2) * np.exp(-t / 0.09) * 0.6
    lo = np.sin(phase(80 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.04) * 0.5 * big
    return widen(fades(z + hs + lo, 0.0005, 0.05), r, 8, 0.9)


def phones_up(r, dur=0.8, clicks=26):
    """everyone raises their phone: a cloth/air wave + a spray of shutter clicks"""
    n = ns(dur + 0.2)
    out = widen(np.pad(mass_cloth(r, 0.45).mean(0), (0, n - ns(0.45))), r, 9, 1.0) * 0.6
    for k in range(clicks):
        place(out, pan(shutter(r, r.uniform(0.2, 0.6)), r.uniform(-0.85, 0.85)), 0.15 + r.uniform(0, dur))
    return out


# ================================================================ gen alpha
def coin_spin(r, dur=0.9):
    """a coin settles after the pop: spinning ring with an accelerating wobble, last clatter"""
    n = ns(dur + 0.4)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        u = tm / dur
        c = modal(0.12, [(r.uniform(3900, 4200), 1.0, 0.04), (r.uniform(6100, 6500), 0.5, 0.02), (2600, 0.3, 0.03)], r)
        _pm(y, c * (1 - 0.6 * u), tm)
        tm += 1 / (7 + 45 * u ** 1.5)
    t = np.arange(n) / SR
    ring = np.sin(TAU * 4050 * t) * np.exp(-np.maximum(t - dur, 0) / 0.15) * (t < dur + 0.4) * 0.15
    return fades(y + ring, 0.0, 0.08)


def book_thump(r, g=1.0):
    """a schoolbook lands in the shredder mouth: heavy paper thud + crunch burst"""
    d = 0.35
    t = tt(d)
    y = np.sin(phase(120 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) * 0.8
    y += bp(r.standard_normal(len(t)), 300, 3000, 1) * np.exp(-t / 0.02) * 0.6
    cr = G.stick_slip(0.25, 900, r, 0.6, np.exp(-np.linspace(0, 4, ns(0.25))))
    y[: ns(0.25)] += resbank(cr, [(1200, 5, 1.0), (2600, 6, 0.7), (4300, 7, 0.4)])[: ns(0.25)] * 0.4
    return fades(y * g, 0.0, 0.03)


def phone_clatter(dur, r, density=None, kicks=()):
    """a river of phones pours into a giant metal bin: glass/plastic clicks + the bin's metal body ringing"""
    n = ns(dur)
    t = np.arange(n) / SR
    dens = np.full(n, 40.0) if density is None else density
    imp = np.zeros(n)
    clicks = np.zeros((2, n))
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        a = r.uniform(0.3, 1.0)
        imp[k] += a
        c = modal(0.05, [(r.uniform(1100, 1900), 1.0, 0.006), (r.uniform(2800, 4200), 0.6, 0.004)], r)
        c += hp(r.standard_normal(ns(0.05)), 3000) * np.exp(-tt(0.05) / 0.0006) * 0.5
        place(clicks, pan(c * a, r.uniform(-0.6, 0.6)), tm)
        tm += r.exponential(1 / max(dens[min(k, n - 1)], 1.0))
    for kt, kg in kicks:
        if 0 <= kt < dur:
            imp[ns(kt)] += 6.0 * kg
    binr = resbank(imp, [(r.uniform(180, 200), 40, 1.0), (r.uniform(310, 340), 45, 0.8), (r.uniform(520, 560), 50, 0.6),
                         (r.uniform(860, 920), 55, 0.4), (r.uniform(1350, 1450), 60, 0.25)]) * 0.5
    thud = lp(imp, 200, 2) * 3.0
    return clicks * 0.6 + widen(binr + thud, r, 9, 0.7)


def loot_drop(r, k=0):
    """a tablet drops into a citizen's hands like game loot: rising sparkle note + soft landing"""
    f = m2f(79 + [0, 2, 4, 7, 9, 12, 14, 16][k % 8])
    y = np.zeros(ns(0.6))
    _pm(y, X.chip_coin(r, 79 + (k % 5), 84 + (k % 5), 0.18) * 0.4, 0.0)
    _pm(y, X.bell_tone(f, r, 0.5, 0.5, 0.18) * 0.6, 0.02)
    th = np.sin(phase(150 * (1 + 0.4 * np.exp(-tt(0.12) / 0.01)))) * np.exp(-tt(0.12) / 0.03) * 0.4
    _pm(y, th, 0.05)
    return fades(y, 0.0, 0.05)


def tv_sting(r):
    """broadcast sting 'PRESIDENTIAL ADDRESS': whoosh into two brass + timpani hits, a cymbal, a glock motif;
    anchor = first hit (our own 4-note motif)"""
    pre = 0.32
    dur = pre + 2.2
    out = np.zeros((2, ns(dur)))
    place(out, widen(G.whoosh(pre + 0.05, r, pre, 300, 4000, 0.9, 0.05, 0.3), r, 10, 0.8) * 0.6, 0.0)
    chord = [50, 57, 62, 66, 69]                       # D major spread
    for hit, (dt, d, v) in enumerate([(0.0, 0.14, 0.8), (0.2, 0.9, 1.0)]):
        for j, m in enumerate(chord):
            b = I.brass(m2f(m), d, v * (0.9 if j else 1.0), r, "stab" if hit == 0 else "horn", scoop=-15, rel=0.2)
            place(out, pan(b * 0.35, (j - 2) * 0.2), pre + dt)
        place(out, st(I.timpani(m2f(38), 0.9 * v, r, 1.4) * 0.9), pre + dt)
    place(out, widen(I.cymbal(0.6, r, 2.0), r, 7, 1.0) * 0.35, pre + 0.2)
    for k, (dt, m) in enumerate([(0.55, 81), (0.72, 86), (0.89, 90), (1.06, 88)]):
        place(out, pan(I.glock(m2f(m), 0.6, r, 1.2) * 0.5, 0.2 * (k - 1.5)), pre + dt)
    return fades(out, 0.004, 0.2), pre


def alarm(r, dur, half=0.1):
    """trading-floor klaxon: two horn tones alternating every `half` s (the board flashes every 3 frames)"""
    n = ns(dur)
    t = np.arange(n) / SR
    sel = (np.floor(t / half) % 2).astype(float)
    sel = lp(sel, 60, 1)
    f = 620 * (1 - sel) + 830 * sel
    y = X.bl_square(f * (1 + 0.004 * smooth_noise(n, r, 6)), 6000) * 0.5 + np.sin(phase(f)) * 0.5
    y = peq(bp(y, 300, 5000, 1), 1500, 6, 1.0)
    return fades(y * np.clip((dur - t) / 0.1, 0, 1), 0.005, 0.05)


def market_crash(r, fall=0.2):
    """the market plunges: a falling synth zap into a big low boom + glassy debris; anchor = boom"""
    pre = fall
    dur = pre + 1.8
    n = ns(dur)
    out = np.zeros((2, n))
    m = ns(pre)
    tl = np.arange(m) / SR
    f = 1800 * (90 / 1800) ** (tl / pre) ** 1.3
    z = (X.bl_square(f, 8000) * 0.3 + np.sin(phase(f)) * 0.5) * np.clip(tl / 0.02, 0, 1)
    place(out, st(lp(z, 5000, 1) * 0.5), 0.0)
    q = ns(1.8)
    t = np.arange(q) / SR
    boom = np.sin(phase(40 * (1 + 1.0 * np.exp(-t / 0.02)))) * np.exp(-t / 0.4) * 1.6
    boom += lp(r.standard_normal(q), 300, 2) * np.exp(-t / 0.15) * 0.7
    boom += bp(r.standard_normal(q), 1000, 8000, 1) * np.exp(-t / 0.01) * 0.6
    place(out, st(boom), pre)
    deb = G.rattle(1.0, r, 70, np.exp(-np.linspace(0, 1, ns(1.0)) * 3), heavy=False) * 0.35
    place(out, widen(deb, r, 9, 1.0), pre + 0.02)
    return fades(out, 0.002, 0.2), pre


def split_flaps(r, dur, rate=60.0):
    """the trading board flips: dense split-flap clatter"""
    n = ns(dur + 0.05)
    out = np.zeros((2, n))
    tm = 0.0
    while tm < dur:
        c = modal(0.03, [(r.uniform(1800, 2600), 1.0, 0.004), (r.uniform(4000, 5200), 0.5, 0.002)], r)
        c += hp(r.standard_normal(ns(0.03)), 3000) * np.exp(-tt(0.03) / 0.0005) * 0.5
        place(out, pan(c * r.uniform(0.4, 1.0), r.uniform(-0.8, 0.8)), tm)
        tm += r.exponential(1 / rate)
    return out


def desk_phone_ring(r, dur=1.2):
    """old trading-desk phone: 440 + 480 Hz bell-ish ring, 20 Hz warble, two bursts"""
    n = ns(dur)
    t = np.arange(n) / SR
    g = ((t % 0.6) < 0.4).astype(float) * (0.6 + 0.4 * np.sin(TAU * 20 * t) ** 2)
    y = (np.sin(TAU * 440 * t) + np.sin(TAU * 480 * t)) * lp(g, 80, 1)
    return bp(y, 300, 3400, 1) * 0.4


def panic_floor(dur, r):
    """trading floor in panic: crowd roar rising, shouts, ringing phones"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.4, 0, 1)
    out = crowd_roar(dur, r, e * 0.9, 1.3)
    for k in range(9):
        h = G.hurrah(r, r.uniform(140, 230), r.uniform(1.0, 1.2))
        place(out, pan(h * r.uniform(0.1, 0.25), r.uniform(-0.8, 0.8)), r.uniform(0.2, max(0.3, dur - 0.6)))
    for k in range(3):
        place(out, pan(desk_phone_ring(r, 1.0) * 0.15, r.uniform(-0.8, 0.8)), r.uniform(0.0, max(0.1, dur - 1.0)))
    return out


def power_down(r, dur, clunk_times=(), final=None):
    """the country's lights go out: mains hum + buzz falling in pitch and dying, breaker clunks with zaps along the
    wave (clunk_times, s from start), the last big THUNK at `final`; dead silence after"""
    end = final if final is not None else dur
    n = ns(dur + 0.6)
    t = np.arange(n) / SR
    u = np.clip(t / end, 0, 1)
    f = 60 * (1 - 0.55 * u ** 2)
    ph = phase(f)
    hum = sum(np.sin(k * ph + k) / k ** 0.8 for k in range(1, 16)) * (1 - u) ** 0.7 * (t < end) * np.clip(t / 0.15, 0, 1)
    hum = bp(hum, 50, 3000, 1) * 0.35
    buzz = bp(X.bl_square(f * 2, 4000), 200, 3000, 1) * (1 - u) ** 1.5 * (t < end) * 0.06
    out = widen(hum + buzz, r, 11, 0.6)
    for k, ct in enumerate(clunk_times):
        c = modal(0.2, [(r.uniform(90, 120), 1.0, 0.03), (r.uniform(400, 520), 0.6, 0.015), (r.uniform(1500, 1900), 0.3, 0.006)], r)
        c += hp(r.standard_normal(ns(0.2)), 3000) * np.exp(-tt(0.2) / 0.002) * 0.3
        zp = X.bl_square(np.full(ns(0.04), r.uniform(1500, 2500)), 8000) * np.exp(-tt(0.04) / 0.01) * 0.1
        c[: len(zp)] += zp
        place(out, pan(c * r.uniform(0.4, 0.8), r.uniform(-0.7, 0.7)), ct)
    q = ns(0.6)
    tl = np.arange(q) / SR
    big = np.sin(phase(48 * (1 + 0.8 * np.exp(-tl / 0.015)))) * np.exp(-tl / 0.12) * 1.4
    big += modal(0.6, [(110, 0.8, 0.06), (260, 0.5, 0.03)], r)
    place(out, st(big), end)
    out[:, ns(end + 0.5):] = 0.0
    return fades(out, 0.01, 0.0)


def night_bed(dur, r):
    """game world at 9 PM: crickets, a soft night breeze"""
    x = G.breeze(dur, r, 0.6, 0.12, 600)
    x += pan(G.crickets(dur, r, 3) * 0.05, -0.4) + pan(G.crickets(dur, r, 2) * 0.04, 0.5)
    return x


def press_room(dur, r):
    """press room before the speech: low murmur + photographers' shutters"""
    n = ns(dur)
    x = X.bed_room(dur, r, 0.3) * 0.7
    x += crowd_roar(dur, r, None, 0.6) * 0.12
    tm = r.uniform(0.1, 0.4)
    while tm < dur - 0.2:
        place(x, pan(shutter(r, r.uniform(0.15, 0.4)), r.uniform(-0.7, 0.7)), tm)
        tm += r.exponential(0.35)
    return x


def city_evening(dur, r):
    """Gen Z's 6 PM: neon buzz, distant traffic, a far bass thump from somewhere"""
    n = ns(dur)
    t = np.arange(n) / SR
    x = G.breeze(dur, r, 0.5, 0.1, 700)
    x += st(lp(colored(n, r, 1.6), 300, 2) * 0.4)
    h = sum(np.sin(TAU * 120 * k * t) / k for k in range(1, 20)) * (1 + 0.2 * smooth_noise(n, r, 4))
    x += pan(bp(h, 200, 5000, 1) * 0.02, 0.3)
    return x


def lawn_bed(dur, r, birds=1.0, fountain=0.0):
    """a sunny lawn: breeze, birds (sparrows + a blackbird), optional fountain"""
    x = G.breeze(dur, r, 0.8, 0.12, 900)
    x += pan(G.bird_chirps(dur, r, 0.8 * birds, "sparrow") * 0.08, -0.45)
    x += pan(G.bird_chirps(dur, r, 0.35 * birds, "blackbird") * 0.07, 0.5)
    if fountain:
        x += G.water_bed(dur, r, 0.4, 0.5) * fountain
    return x
