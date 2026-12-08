# Video 01, v5 sound-detail pass (owner 2026-11-29: "small sound details make a big difference"): every visible action
# gets its sound, the backgrounds are alive, energetic moments get our own beats (music01.py).
#   * coins: counter pops ting, the coin rain over Alpha's crowd (metal coins landing, bouncing, spinning down + 8-bit
#     pickups), the meme coin popping up, the ALL IN coin burst, the $1M -> $10M roll + jackpot pour, stream tips, coin
#     drains under every counter that rolls down, Gen X's gold counter
#   * the RV: a louder approach (diesel with phone-audible mids, tyres on the cobbles), brake squeal, a big air-brake
#     PSSHT, the body settling on its springs, idle
#   * living beds per location: plaza (sparrows, blackbird, pigeons, wing flaps, distant traffic), game (crowd + other
#     players' blips), bank (lobby murmur, two wall clocks, stamps, heels), suburb (birds, far mower), stream rooms
#     (PC fan, ring light), empty house (muffled birds through the window, a far car), Florida (surf, gulls, palms)
# Own numpy/scipy synthesis only (no samples). sfx01.py calls patch() and uses BEDS5; levels/ducking as in sfx01/mix01.
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, reson, resbank, peq, shelf, colored, smooth_noise, fades, phase, modal, pan, st, widen, place
import sfx_gen as G
import sfx01_gen as X
import sfx02_gen as Y

_pm = X._pm
m2f = X.m2f


# ================================================================ coins
COIN_R = (1.0, 1.56, 2.17, 2.84, 3.62)
COIN_A = (1.0, 0.7, 0.5, 0.32, 0.2)
COIN_T = (0.16, 0.09, 0.06, 0.04, 0.025)


def coin_clink(r, f0=None, g=1.0, dur=0.35, damp=1.0):
    """one coin strike: thin-disc inharmonic modes + a hard click"""
    f0 = f0 or float(np.exp(r.uniform(np.log(2400), np.log(4600))))
    modes = [(f0 * k * r.uniform(0.996, 1.004), a, tau * damp) for k, a, tau in zip(COIN_R, COIN_A, COIN_T)]
    y = modal(dur, modes, r)
    t = tt(dur)
    y += hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.0006) * 0.5
    return y * g


def coin_land(r, f0=None, spin=0.3):
    """a coin lands: strike + 1-3 bounces, sometimes a wobbling spin-down"""
    f0 = f0 or float(np.exp(r.uniform(np.log(2600), np.log(4800))))
    y = np.zeros(ns(1.0))
    tm, a = 0.0, 1.0
    gap = r.uniform(0.05, 0.09)
    for k in range(int(r.integers(2, 4))):
        _pm(y, coin_clink(r, f0 * r.uniform(0.99, 1.01), a, 0.3, 0.6 if k else 1.0), tm)
        tm += gap
        gap *= 0.6
        a *= 0.45
    if r.uniform() < spin:
        d = r.uniform(0.25, 0.45)
        tk = tm
        while tk < tm + d:
            u = (tk - tm) / d
            _pm(y, coin_clink(r, f0, 0.2 * (1 - 0.7 * u), 0.08, 0.3), tk)
            tk += 1 / (12 + 55 * u ** 1.5)
    _pm(y, lp(r.standard_normal(ns(0.03)), 1200, 2) * np.exp(-tt(0.03) / 0.004) * 0.3, 0.0)
    return y


def coin_ting(r, f0=3520.0):
    """a counter pops in: one bright coin 'ting' + a soft bell sparkle"""
    y = coin_clink(r, f0, 1.0, 0.7, 1.8)
    _pm(y, X.bell_tone(f0 * 2.0, r, 0.45, 0.3, 0.12) * 0.25, 0.03)
    return fades(y, 0.0, 0.05)


def coin_cascade(r, dur, rate=18.0, env=None, chips=4.0, spread=0.75):
    """coins raining down and landing all around: coin landings (density follows env), 8-bit pickups, coin-pile hiss"""
    n = ns(dur)
    out = np.zeros((2, n + ns(1.0)))
    e = np.ones(n) if env is None else np.asarray(env, float)
    tm = 0.0
    while tm < dur:
        a = e[min(ns(tm), n - 1)]
        if a > 0.03:
            place(out, pan(coin_land(r) * r.uniform(0.3, 1.0) * a, r.uniform(-spread, spread)), tm)
        tm += r.exponential(1 / max(rate * max(a, 0.05), 0.5))
    if chips:
        pairs = [(79, 84), (81, 86), (76, 83), (83, 88), (78, 85), (80, 87)]
        tm = r.uniform(0.0, 0.1)
        while tm < dur:
            a = e[min(ns(tm), n - 1)]
            m1, m2 = pairs[int(r.integers(len(pairs)))]
            if a > 0.1:
                place(out, pan(X.chip_coin(r, m1, m2) * r.uniform(0.15, 0.35) * a, r.uniform(-0.6, 0.6)), tm)
            tm += r.exponential(1 / chips)
    t = np.arange(n) / SR
    pile = hp(colored(n, r, 0.3), 4500, 2) * e * (0.6 + 0.4 * smooth_noise(n, r, 9)) * 0.035
    out[:, :n] += widen(pile, r, 7, 1.0)
    return fades(out, 0.0, 0.15)


def coin_pour(r, dur=1.1):
    """jackpot: a flood of coins pouring into a metal tray (dense clinks + the tray ringing)"""
    n = ns(dur + 0.6)
    t = np.arange(n) / SR
    env = np.clip(t / 0.04, 0, 1) * np.clip((dur - t) / 0.4, 0, 1) ** 0.7
    imp = np.zeros(n)
    out = np.zeros((2, n))
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        a = env[k]
        imp[k] += a * r.uniform(0.3, 1.0)
        f0 = float(np.exp(r.uniform(np.log(3800), np.log(6200))))          # bright: sits above the words' band
        place(out, pan(coin_clink(r, f0, a * r.uniform(0.25, 0.8), 0.25, 0.5), r.uniform(-0.55, 0.55)), tm)
        tm += r.exponential(1 / 60)
    tray = resbank(imp, [(r.uniform(620, 680), 30, 1.0), (r.uniform(1450, 1550), 35, 0.6), (r.uniform(2350, 2500), 40, 0.4)]) * 0.12
    out += st(tray)
    return fades(out, 0.0, 0.12)


def coin_count(r, dur=0.4, rate0=16.0, rate1=42.0, f0=2500.0, f1=4300.0):
    """a counter rolling UP: coin ticks speeding up and rising (anchor = start)"""
    y = np.zeros(ns(dur + 0.3))
    tm = 0.0
    while tm < dur:
        u = tm / dur
        _pm(y, coin_clink(r, f0 * (f1 / f0) ** u, 0.45 + 0.55 * u, 0.12, 0.35), tm)
        tm += 1 / (rate0 + (rate1 - rate0) * u)
    return fades(y, 0.0, 0.05)


def coin_drain(r, dur=0.38, f0=4200.0, f1=1700.0):
    """a counter rolling DOWN: coins spilling away, falling in pitch and slowing, a soft clunk at the bottom"""
    y = np.zeros(ns(dur + 0.4))
    tm = 0.0
    while tm < dur:
        u = tm / dur
        _pm(y, coin_clink(r, f0 * (f1 / f0) ** u, 0.9 - 0.5 * u, 0.15, 0.4), tm)
        tm += 1 / (38 - 22 * u)
    _pm(y, modal(0.25, [(260, 1.0, 0.03), (610, 0.5, 0.02)], r) * 0.5 + coin_clink(r, f1 * 0.8, 0.3, 0.25, 0.5), dur)
    return fades(y, 0.0, 0.05)


def coin_burst(r, coins=9):
    """ALL IN: coins burst out of the button (pop + rising pickups + metal tings flying apart)"""
    out = np.zeros((2, ns(1.1)))
    tl = tt(0.15)
    place(out, st(np.sin(phase(140 * (1 + 0.8 * np.exp(-tl / 0.01)))) * np.exp(-tl / 0.03) * 0.6), 0.0)
    place(out, widen(G.whoosh(0.35, r, 0.05, 900, 5000, 0.7, 0.25, 0.35) * 0.35, r, 8, 0.9), 0.0)
    pairs = [(76, 83), (78, 85), (79, 84), (81, 86), (83, 88)]
    for k in range(coins):
        tm = 0.02 + k * 0.032 + r.uniform(0, 0.015)
        p = r.uniform(-0.7, 0.7)
        m1, m2 = pairs[k % len(pairs)]
        place(out, pan(X.chip_coin(r, m1, m2) * 0.22, p), tm)
        place(out, pan(coin_clink(r, None, r.uniform(0.35, 0.7), 0.4, 1.2), p), tm + 0.006)
    return fades(out, 0.0, 0.1)


def coin_bling(r):
    """the meme coin pops up: a flipped coin spinning in the air + a bright 'bling'"""
    out = np.zeros((2, ns(1.0)))
    y = np.zeros(ns(0.4))
    tm = 0.0
    while tm < 0.3:
        u = tm / 0.3
        _pm(y, coin_clink(r, 3900 * (1 + 0.1 * u), 0.25 + 0.3 * u, 0.05, 0.3), tm)
        tm += 1 / (30 - 14 * u)
    place(out, widen(y, r, 6, 0.6), 0.0)
    b = X.bell_tone(3136.0, r, 0.7, 0.6, 0.25) + X.bell_tone(4186.0, r, 0.7, 0.5, 0.2) * 0.6
    b = b * 0.5
    _pm(b, coin_clink(r, 4186.0, 0.6, 0.6, 1.5), 0.0)
    place(out, widen(b, r, 8, 0.8), 0.3)
    return fades(out, 0.0, 0.1), 0.3


def tip_ding(r, root=88):
    """a stream donation: coin drop + a two-note chime"""
    y = np.zeros(ns(0.8))
    _pm(y, coin_land(r, 3600.0, 0.0) * 0.5, 0.0)
    _pm(y, X.bell_tone(m2f(root), r, 0.5, 0.4, 0.15) * 0.5, 0.02)
    _pm(y, X.bell_tone(m2f(root + 5), r, 0.6, 0.4, 0.2) * 0.6, 0.11)
    return fades(y, 0.0, 0.05)


# ================================================================ the RV
def rv_engine5(r, dur, f_at, e0, rv_in, rv_stop, rv_bought, sticker, turn):
    """big RV diesel rolling in over the cobbles, braking to a stop, idling (anchor = e0).
    Fundamental 33-44 Hz plus mids (300-900 Hz growl) that phones can play, gear whine, tyre rumble + cobble thuds"""
    n = ns(dur)
    t = np.arange(n) / SR
    fr = e0 + t * 30.0                                              # frame of each sample
    u = np.clip((fr - rv_in) / max(rv_stop - rv_in, 1), 0, 1)
    speed = np.where(fr < rv_in, 1.0, np.where(fr < rv_stop, (1 - u) ** 1.2, 0.0))
    prox = np.interp(fr, [e0, rv_in, rv_in + 14, rv_in + 28, rv_stop, sticker - 1, sticker, turn, turn + 3, fr[-1]],
                     [0.22, 0.55, 0.95, 1.0, 0.8, 0.8, 1.0, 1.0, 0.55, 0.55])
    brake = np.clip((fr - (rv_stop - 16)) / 16, 0, 1) * (fr < rv_stop)
    rate = 33.0 + 11.0 * speed - 2.0 * brake
    lev = prox * (0.62 + 0.38 * speed) * (1 - 0.18 * brake)
    bright = 600 + 1500 * prox * (0.4 + 0.6 * speed)
    x = X.engine(r, dur, rate, lev, bright)
    ph = phase(rate * (1 + 0.01 * smooth_noise(n, r, 3)))
    growl = sum(np.sin(k * ph + r.uniform(0, TAU)) / k ** 0.6 for k in range(8, 26)) * (0.5 + 0.5 * np.sin(ph)) ** 2
    growl = peq(bp(growl, 250, 1400, 1), 520, 5, 0.9) * lev * (0.35 + 0.65 * speed) * 0.5
    whine = np.sin(phase(rate * 9.0)) * 0.05 * speed * prox
    rumble = lp(colored(n, r, 1.2), 260, 2) * speed * prox * 1.6
    thuds = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        sp = speed[min(k, n - 1)]
        if sp > 0.05:
            _pm(thuds, modal(0.06, [(r.uniform(140, 190), 1.0, 0.012), (r.uniform(330, 420), 0.5, 0.006)], r) * sp * prox[min(k, n - 1)] * r.uniform(0.5, 1.0), tm)
        tm += 1 / (4 + 18 * max(sp, 0.05))
    y = x + growl + whine + rumble + thuds * 0.8
    p = np.interp(fr, [e0, rv_in + 10, rv_stop, fr[-1]], [-0.75, -0.35, 0.15, 0.15])
    th = (p + 1) * np.pi / 4
    return fades(np.stack([y * np.cos(th), y * np.sin(th)]) * np.sqrt(2), 0.08, 0.05)


def brake_squeal(r, dur=0.5):
    """heavy-vehicle brake squeal: warbling high partials rising as the wheels stop + a low brake groan; ends sharply"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    f0 = r.uniform(1650, 1800) * (1 + 0.06 * u ** 2) * (1 + 0.004 * np.sin(TAU * 7.5 * t))
    env = np.clip(u / 0.35, 0, 1) ** 1.5 * np.clip((1 - u) / 0.06, 0, 1)
    y = (np.sin(phase(f0)) + 0.45 * np.sin(phase(f0 * 2.01)) + 0.2 * np.sin(phase(f0 * 2.98))) * env * (0.8 + 0.2 * smooth_noise(n, r, 12))
    y += bp(r.standard_normal(n), 1200, 4000, 1) * env * 0.12
    _pm(y, G.creak(dur, r, 60, 30, G.WOOD, [(0, 0), (0.5, 0.6), (0.9, 1.0), (1, 0)], rough=0.25, noise=0.04, scale=1.6) * 0.6, 0.0)
    return fades(y, 0.01, 0.02)


def air_brake5(r, dur=0.8):
    """RV parks: valve 'chk' + a big air-brake PSSHHT (bright: most of it above the speech band) that tails off"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.1), 4200, 13000, 2) * (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.22)
    y += bp(colored(n, r, 0.3), 1800, 4200, 1) * (1 - np.exp(-t / 0.003)) * np.exp(-t / 0.06) * 0.35
    chk = modal(0.05, [(1100, 1.0, 0.006), (2600, 0.6, 0.004)], r) * 0.5
    _pm(y, chk, 0.0)
    return widen(fades(y, 0.0, 0.08), r, 6, 0.6)


def suspension_settle(r):
    """the body rocks on its springs after the stop: two soft creaks + a low bounce"""
    d = 1.0
    t = tt(d)
    y = np.sin(TAU * 55 * t) * np.exp(-t / 0.35) * np.sin(TAU * 1.8 * t) ** 2 * 0.5
    c1 = G.creak(0.32, r, 48, 70, G.WOOD, [(0, 0), (0.4, 1.0), (1, 0)], rough=0.18, noise=0.02, scale=1.4)
    c2 = G.creak(0.28, r, 40, 60, G.WOOD, [(0, 0), (0.5, 0.8), (1, 0)], rough=0.18, noise=0.02, scale=1.4)
    _pm(y, c1 * 0.6, 0.05)
    _pm(y, c2 * 0.4, 0.33)
    return fades(y, 0.005, 0.1)


# ================================================================ ambience pieces
def pigeon_coo(r):
    """a pigeon's 'coo-rroo-coo': low throaty glides with a rolling flutter"""
    out = np.zeros(ns(1.3))
    tm = 0.0
    for d, f0, gl in [(0.16, 1.0, -0.05), (0.38, 1.08, -0.12), (0.22, 0.95, -0.08)]:
        n = ns(d)
        tl = np.arange(n) / SR
        f = r.uniform(330, 380) * f0 * (1 + gl * tl / d)
        ph = phase(f)
        y = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * (0.65 + 0.35 * np.sin(TAU * r.uniform(26, 34) * tl))
        y *= np.sin(np.pi * tl / d) ** 1.2
        _pm(out, y, tm)
        tm += d + r.uniform(0.03, 0.08)
    return lp(out, 1400, 2)


def wing_flaps(r, count=None):
    """pigeons taking off: a quick run of wing claps + air"""
    count = count or int(r.integers(5, 10))
    out = np.zeros(ns(count * 0.11 + 0.4))
    tm = 0.0
    for k in range(count):
        L = ns(0.05)
        tl = np.arange(L) / SR
        f = bp(r.standard_normal(L), 400, 3500, 1) * np.exp(-tl / 0.012) * (1 - np.exp(-tl / 0.002))
        _pm(out, f * (1 - 0.6 * k / count), tm)
        tm += r.uniform(0.085, 0.12)
    tn = np.arange(len(out)) / SR
    out += bp(r.standard_normal(len(out)), 300, 1500, 1) * np.exp(-tn / 0.4) * 0.15
    return out


def car_pass(dur, r, far=1.0):
    """a car passing on a street nearby (off screen): tyre hiss swell + engine hum, panned across"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    env = np.exp(-((u - 0.5) / 0.2) ** 2)
    tyre = bp(colored(n, r, 0.6), 300, 2400, 1) * env
    hum = sum(np.sin(TAU * r.uniform(95, 110) * k * t) / k for k in range(1, 6)) * env * 0.15
    y = lp(tyre + hum, 2200 / far, 2)
    p = -0.7 + 1.4 * u if r.uniform() < 0.5 else 0.7 - 1.4 * u
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.stack([y * np.cos(th), y * np.sin(th)]) * np.sqrt(2)


def wall_clock(dur, r, period=1.0, f=2600.0, off=0.0):
    """a wall clock: tick / tock once a second (two slightly different clicks)"""
    y = np.zeros(ns(dur))
    k = 0
    tm = off
    while tm < dur:
        ff = f * (1.0 if k % 2 == 0 else 0.82)
        c = modal(0.05, [(ff, 1.0, 0.006), (ff * 2.3, 0.4, 0.003), (ff * 0.4, 0.3, 0.01)], r) + hp(r.standard_normal(ns(0.05)), 3000) * np.exp(-tt(0.05) / 0.0005) * 0.3
        _pm(y, c, tm)
        tm += period
        k += 1
    return y


def lawnmower(dur, r):
    """a far-away lawnmower: a small two-stroke burr drifting in level"""
    n = ns(dur)
    t = np.arange(n) / SR
    ph = phase(np.full(n, 31.0) * (1 + 0.02 * smooth_noise(n, r, 1.5)))
    y = sum(np.sin(k * ph + r.uniform(0, TAU)) / k ** 0.7 for k in range(1, 30)) * (0.6 + 0.4 * np.sin(ph)) ** 2
    y = lp(bp(y, 120, 1600, 1), 1100, 2) * (0.6 + 0.4 * smooth_noise(n, r, 0.25))
    return y


def palm_rustle(dur, r):
    n = ns(dur)
    g = np.clip(0.5 + 0.5 * smooth_noise(n, r, 0.35), 0, 1) ** 2
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = bp(colored(n, r, 0.4), 1800, 7000, 1) * g * (0.7 + 0.3 * smooth_noise(n, r, 6))
    return out


def game_blips(dur, r, density=1.2):
    """other players in the block game: far 8-bit jumps, pickups and pops"""
    out = np.zeros((2, ns(dur)))
    tm = r.uniform(0.0, 0.4)
    while tm < dur - 0.3:
        k = int(r.integers(3))
        if k == 0:
            m = r.uniform(62, 72)
            d = 0.12
            y = X.tone(m2f(m) * (1 + 1.2 * tt(d) / d), d, "square", 5000) * np.exp(-tt(d) / 0.06)
        elif k == 1:
            y = X.chip_coin(r, 79 + int(r.integers(5)), 84 + int(r.integers(5)), 0.18)
        else:
            y = X.heart_pop(r, r.uniform(500, 900))
        place(out, pan(lp(fades(y, 0.001, 0.01), 3500, 1) * r.uniform(0.25, 0.6), r.uniform(-0.8, 0.8)), tm)
        tm += r.exponential(1 / density) + 0.1
    return out


# ================================================================ beds (v5)
def bed_plaza5(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.8, 0.12, 800)
    x += st(lp(colored(n, r, 1.8), 220, 2) * 0.45)                                 # far town hum
    tm = r.uniform(0.0, 2.0)
    while tm < dur:                                                               # distant traffic beyond the square
        d = r.uniform(2.2, 3.6)
        place(x, car_pass(d, r, 1.8) * r.uniform(0.08, 0.16), tm)
        tm += r.uniform(2.5, 5.5)
    x += pan(G.bird_chirps(dur, r, 0.9, "sparrow") * 0.13, 0.45)
    x += pan(G.bird_chirps(dur, r, 0.6, "sparrow") * 0.1, -0.5)
    x += pan(G.bird_chirps(dur, r, 0.25, "blackbird") * 0.07, 0.2)
    tm = r.uniform(0.5, 3.0)
    while tm < dur - 1.5:                                                         # pigeons on the cobbles / the bank ledge
        place(x, pan(pigeon_coo(r) * r.uniform(0.04, 0.07), r.uniform(-0.6, 0.6)), tm)
        tm += r.uniform(3.5, 7.0)
    tm = r.uniform(4.0, 9.0)
    while tm < dur - 1.5:
        place(x, pan(wing_flaps(r) * r.uniform(0.06, 0.1), r.uniform(-0.7, 0.7)), tm)
        tm += r.uniform(9.0, 16.0)
    return x


def bed_game5(dur, r):
    x = X.bed_game(dur, r)
    x += game_blips(dur, r, 1.6) * 0.6
    return x


def bed_game_empty5(dur, r):
    x = X.bed_game(dur, r, empty=True)
    x += pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.05, -0.5)
    return x


def bed_bank5(dur, r):
    """marble hall: air + HVAC, heels, a quiet lobby murmur, two wall clocks (they are on screen), a stamp now and then"""
    n = ns(dur)
    x = X.bed_bank(dur, r)
    mur = Y.crowd_roar(dur, r, None, 0.5, voices=3, base=(110, 200))
    x += lp(mur, 1600, 2) * 0.05
    x += pan(hp(wall_clock(dur, r, 1.0, 2500.0, r.uniform(0, 0.5)), 1500) * 0.05, -0.45)
    x += pan(hp(wall_clock(dur, r, 1.0, 2900.0, r.uniform(0.5, 1.0)), 1500) * 0.035, 0.4)
    tm = r.uniform(0.6, 1.5)
    while tm < dur - 0.5:
        place(x, pan(lp(Y.stamp_thud(r, 0.5, 1.0)[0], 2500, 1) * 0.08, r.uniform(-0.6, 0.6)), tm)
        tm += r.uniform(1.6, 3.0)
    return x


def bed_suburb5(dur, r):
    x = X.bed_suburb(dur, r)
    x += pan(G.bird_chirps(dur, r, 1.0, "sparrow") * 0.1, 0.3)
    x += pan(lawnmower(dur, r) * 0.03, -0.6)
    return x


def bed_stream5(dur, r, hum=0.6):
    n = ns(dur)
    t = np.arange(n) / SR
    x = X.bed_room(dur, r, hum)
    fan = bp(colored(n, r, 0.8), 200, 1200, 1) * (1 + 0.05 * np.sin(TAU * 38 * t)) * 0.08
    x += st(fan + np.sin(TAU * 76 * t) * 0.01)
    return x


def bed_empty_room5(dur, r):
    n = ns(dur)
    x = X.bed_room(dur, r, 0.9)
    out = pan(G.bird_chirps(dur, r, 0.7, "sparrow") * 0.1, -0.7) + pan(G.bird_chirps(dur, r, 0.3, "blackbird") * 0.06, -0.5)
    tm = r.uniform(0.5, 1.2)
    while tm < dur - 2.0:
        place(out, car_pass(r.uniform(2.5, 3.5), r, 1.0) * 0.12, tm)
        tm += r.uniform(3.5, 6.0)
    x += lp(out, 2600, 2)                                                         # outside, through the window
    return x


def bed_florida5(dur, r):
    n = ns(dur)
    x = X.surf(dur, r, 4.6) * 1.1
    x += G.breeze(dur, r, 0.7, 0.2, 1100)
    x += palm_rustle(dur, r) * 0.08
    tm = r.uniform(0.0, 0.3)
    while tm < dur - 0.8:
        place(x, pan(X.gull(r) * r.uniform(0.25, 0.45), r.uniform(-0.7, 0.7)), tm)
        tm += r.uniform(0.6, 1.2)
    return x


# bed: (generator, level LU vs voice (integrated, before ducking), room, send) -- v4 levels in comments
BEDS5 = {
    "plaza": (bed_plaza5, -15.0, None, 0.0),                # v4 -25
    "phone": (None, -22.0, None, 0.0),                      # v4 -33 (= plaza bed, low-passed)
    "game": (bed_game5, -20.0, "game", 0.1),                # v4 -27
    "game_empty": (bed_game_empty5, -20.0, "game", 0.2),    # v4 -31
    "stream": (bed_stream5, -19.0, "stream", 0.1),          # v4 -31
    "suburb": (bed_suburb5, -15.0, None, 0.0),              # v4 -25
    "bank": (bed_bank5, -16.0, "bank", 0.5),                # v4 -27
    "empty_room": (bed_empty_room5, -19.0, "room", 0.3),    # v4 -29
    "florida": (bed_florida5, -14.0, None, 0.0),            # v4 -23
}


# ================================================================ cue patch (called at the end of sfx01.cues())
def patch(C, K):
    """C = v4 cue list; K = dict of sfx01 helpers (Cue, at, fr, g0, B, BT, PX, rr). Replaces / raises / adds the v5 cues."""
    Cue, at, fr, g0, B, BT, PX, rr = K["Cue"], K["at"], K["fr"], K["g0"], K["B"], K["BT"], K["PX"], K["rr"]
    add = C.append
    drop = {"rv_engine", "air_brake"}
    C[:] = [c for c in C if c.name not in drop]
    for c in C:
        c.v5 = getattr(c, "v5", "")
        if c.name == "rv_horn":
            c.lvl, c.v5 = -7, "raised -9 -> -7"
        if c.name == "coin_shower":
            c.lvl, c.v5 = -10, "raised -12 -> -10"
        if c.name == "keys_jingle" and c.beat.startswith("rvBought"):
            c.lvl, c.v5 = -15, "raised -18 -> -15"

    def new(*a, **k):
        c = Cue(*a, **k)
        c.v5 = "new"
        add(c)

    # ---- hook: each $1,000,000 counter pops in with a coin ting
    for i, f0 in enumerate([3136.0, 3520.0, 3951.0, 4186.0]):
        new(at("open", 8 + 3 * i), "coin_ting", f"counter {i + 1} pops in: coin 'ting'", (lambda r=rr(), f0=f0: (coin_ting(r, f0), 0.0)), -17, p=PX[i], send=0.03)
    # ---- alpha: the crowd cheers as the coins fly, coins rain and land everywhere until the cut back to the plaza
    new(at("cheer"), "crowd_cheer", "block crowd cheers and jumps as the coins fly (synthetic kid voices + claps, no recordings)",
        g0(lambda: Y.cheer(1.6, rng(3481), people=10, claps=18, whistles=1, kid=True, base=(200, 320))), -17, lpf=4000, room="game", send=0.12)
    rain_d = (B["react"] + 6 - (B["cheer"] + 6)) / 30.0

    def _rain():
        r = rng(3521)
        n = ns(rain_d)
        t = np.arange(n) / SR
        env = np.clip(t / 0.35, 0, 1) * np.interp(t, [0, 0.6, 1.4, rain_d], [0.6, 1.0, 1.0, 0.75])
        return coin_cascade(r, rain_d, 20.0, env, chips=3.0)
    new(at("cheer", 6), "coin_rain", "the coins rain down on the crowd and the blocks: metal coins landing, bouncing, spinning down + 8-bit pickups",
        g0(_rain), -10, room="game", send=0.12, cut=fr(B["react"] + 6))
    # ---- gen z: the meme coin pops up, ALL IN bursts coins, the counter rolls to $10M + jackpot pour, stream tips
    new(at("coin", 3), "coin_bling", "the $HUSS meme coin pops up: coin flip spinning + 'bling'", lambda: coin_bling(rng(6341)), -15)
    new(at("allIn", 1), "coin_burst", "ALL IN: coins burst out of the button (pop + rising pickups + metal tings)", g0(lambda: coin_burst(rng(6731))), -11)
    roll0 = B["ten"] + 6
    new(at("ten", 6), "coin_count", "counter rolls $1M -> $10M: coin ticks speeding up", g0(lambda: coin_count(rng(7761), (B["ten"] + 18 - roll0) / 30.0)), -15, p=PX[1])
    new(at("ten", 16), "coin_pour", "jackpot: a flood of coins pours into the tray under the $10,000,000", g0(lambda: coin_pour(rng(7861), 1.1)), -10, p=PX[1], send=0.05)
    for k, off in enumerate((7, 13)):
        new(at("live", off), "tip_ding", f"stream tip {k + 1}/2: coin drop + chime", (lambda r=rr(), k=k: (tip_ding(r, 88 + 2 * k), 0.0)), -19 - k, p=(0.25, -0.2)[k],
            room="stream", send=0.05)
    # ---- counters rolling down: coins drain away
    for beat, off, desc, lvl in [("loans", 6, "$1M -> $912,600", -19), ("keys", 3, "$912,600 -> $20", -18), ("toastPaid", 0, "$20 -> $0", -21),
                                 ("rvBought", 1, "$1M -> $350,000", -19), ("crash", 1, "$10M -> $0", -18)]:
        new(at(beat, off), "coin_drain", f"counter rolls down {desc}: coins spill away", (lambda r=rr(): (coin_drain(r), 0.0)), lvl,
            p=PX[3] if beat == "rvBought" else (0.0 if beat == "crash" else PX[2]), room="stream" if beat == "crash" else "plaza", send=0.04)
    # ---- the RV, louder and complete
    rv_in, rv_stop = BT.c("rvIn", B["rv"] - 6), BT.c("rvStop", B["rvBought"] + 18)
    e0 = min(rv_in, B["rv"]) - 14
    e_dur = (B["yearCard"] - e0) / 30.0
    new((fr(e0), f"rvIn{e0 - rv_in:+d}"), "rv_engine", "huge RV rolls in from the left (approach swells in the gap after 'manager'), "
        "diesel growl + tyres on the cobbles, brakes to a stop, idles; closer on the sticker",
        g0(lambda: rv_engine5(rng(1262), e_dur, None, e0, rv_in, rv_stop, B["rvBought"], B["sticker"], B["turn"])), -7, bus="hits", send=0.06,
        cut=fr(B["yearCard"]) + 0.02)
    new((fr(rv_stop - 12), "rvStop-12"), "brake_squeal", "brakes squeal as the RV slows (ends on the stop)", g0(lambda: brake_squeal(rng(1334), 12 / 30.0 + 0.03)), -13,
        p=0.1, send=0.08)
    new((fr(rv_stop), "rvStop"), "air_brake", "RV parks: valve 'chk' + big air-brake PSSHHT", g0(lambda: air_brake5(rng(1346))), -9, p=0.15, send=0.1)
    new((fr(rv_stop + 2), "rvStop+2"), "rv_settle", "the RV body rocks on its springs: soft creaks + low bounce", g0(lambda: suspension_settle(rng(1348))), -16,
        p=0.15, send=0.05)
    # ---- gen x: her gold counter pops in with a coin
    new(at("xLabel"), "coin_ting", "her gold $1,000,000 counter pops in: coin 'ting'", g0(lambda: coin_ting(rng(1955), 3951.0)), -16, p=-0.15, send=0.04)
    return C
