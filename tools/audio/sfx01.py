# Video 01 SFX: every sound effect + location ambience as a cue list timed to the edit's beats (beats01.py = the word
# anchors of timeline.ts), rendered into two stereo buses (main + hits; hits are ducked less under the voice).
# Levels: each EVENT has a level in LU relative to the voice (its max momentary loudness vs the voice's integrated
# loudness); BEDS use integrated loudness. Ducking under speech, music and the master happen in mix01.py.
import hashlib
import os
import zlib
import numpy as np
from dsp import SR, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated, ramp
import sfx_gen as G
import sfx01_gen as X
import beats01
import sfx01b                                   # v5 detail pass (2026-11-29): extra coin / RV cues, living beds

BT = beats01.Beats()
B = BT.B
FPS = beats01.FPS
DUR = BT.DUR
N = ns(DUR)
LX = [-1.17, -0.39, 0.39, 1.17]                 # lineup x (alpha, z, millennial, boomer)
PX = [x * 0.35 for x in LX]                     # their pan (kept narrow: mono-safe)
HERE = os.path.dirname(os.path.abspath(__file__))


def fr(f):
    return f / FPS


def at(name, off=0, dt=0.0):
    """(seconds, label) of a beat + frame offset + extra seconds"""
    t = (B[name] + off) / FPS + dt
    lab = name + (f"{off:+d}" if off else "") + (f" {dt:+.2f}s" if dt else "")
    return t, lab


class Cue:
    def __init__(self, when, name, desc, gen, lvl, kind="event", p=0.0, lpf=None, room="plaza", send=0.06, bus="main", cut=None):
        self.t, self.beat = when
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.kind, self.p, self.lpf, self.room, self.send, self.bus, self.cut = kind, p, lpf, room, send, bus, cut
        self.measured = None


def g0(fn):
    """wrap a generator that returns x into one that returns (x, anchor 0)"""
    return lambda: (fn(), 0.0)


# ---------------------------------------------------------------- locations (shot id -> ambience bed)
LOC = {"hook": "plaza", "lineup-dolly": "plaza", "alpha-mcu": "plaza", "game": "game", "game-king": "game", "game-wide": "game", "reactions": "plaza",
       "z-phone-in": "plaza", "phone-chat": "phone", "phone-coin": "phone", "phone-chart": "phone", "z-win": "plaza",
       "stream": "stream", "for-now": "plaza", "mill-loans": "plaza", "house": "suburb", "toast": "plaza", "bank": "bank",
       "rv-arrives": "plaza", "sticker": "plaza", "turn": "plaza", "year-card": "plaza", "y-alpha": "game_empty",
       "y-z": "stream", "y-mill": "empty_room", "y-boomer": "florida", "who": "plaza", "twist": "plaza"}
# bed: (generator, level LU vs voice (integrated), room, send). v4 table kept below for reference; v5 uses sfx01b.BEDS5
BEDS_V4 = {
    "plaza": (lambda d, r: X.bed_plaza(d, r), -25.0, None, 0.0),
    "phone": (None, -33.0, None, 0.0),                                 # = plaza bed, low-passed (we're looking at a screen)
    "game": (lambda d, r: X.bed_game(d, r), -27.0, "game", 0.1),
    "game_empty": (lambda d, r: X.bed_game(d, r, empty=True), -31.0, "game", 0.2),
    "stream": (lambda d, r: X.bed_room(d, r, hum=0.6), -31.0, "stream", 0.1),
    "suburb": (lambda d, r: X.bed_suburb(d, r), -25.0, None, 0.0),
    "bank": (lambda d, r: X.bed_bank(d, r), -27.0, "bank", 0.55),
    "empty_room": (lambda d, r: X.bed_room(d, r, hum=0.9), -29.0, "room", 0.3),
    "florida": (lambda d, r: X.bed_florida(d, r), -23.0, None, 0.0),
}
BEDS = sfx01b.BEDS5


XFADE_IN = BT.xfade                               # shots with xfade (parsed): crossfade INTO them over n frames
LOOK_LOC = {"game": "game", "bank": "bank", "interior": "empty_room", "sunset": "florida", "day": "plaza"}


def loc_of(sid, kind):
    if sid in LOC:
        return LOC[sid]
    look = kind.split(" ", 1)[1] if kind.startswith("look ") else ""
    return LOOK_LOC.get(look, "plaza")


def loc_segments():
    """merge consecutive shots with the same ambience: [(loc, from, to, ramp_in_frames(a, b))]"""
    shots = BT.shots
    segs = []
    for i, (sid, a, b, kind) in enumerate(shots):
        loc = loc_of(sid, kind)
        end = shots[i + 1][1] if i + 1 < len(shots) else BT.TOTAL
        if segs and segs[-1][0] == loc:
            segs[-1][2] = end
            continue
        if i == 0:
            rin = (0, 0)
        elif sid in XFADE_IN:
            rin = (a, a + XFADE_IN[sid])
        elif shots[i - 1][2] > a:                      # previous shot runs on: treat the overlap as a crossfade
            rin = (a, shots[i - 1][2])
        else:
            rin = (a - 1, a + 1)                       # hard cut: 2-frame equal-power swap
        segs.append([loc, a, end, rin])
    return segs


def loc_gates():
    """per-location equal-power gain curves over the whole video"""
    gates = {k: np.zeros(N) for k in BEDS}
    t = np.arange(N) / SR * FPS                        # in frames
    segs = loc_segments()
    for j, (loc, a, b, rin) in enumerate(segs):
        up = np.ones(N) if j == 0 else np.clip((t - rin[0]) / max(rin[1] - rin[0], 1e-6), 0, 1)
        if j + 1 < len(segs):
            r2 = segs[j + 1][3]
            down = 1 - np.clip((t - r2[0]) / max(r2[1] - r2[0], 1e-6), 0, 1)
        else:
            down = np.ones(N)
        w = np.sqrt(np.minimum(up, down))
        gates[loc] = np.maximum(gates[loc], w)
    return gates


def seamless(gen, dur, r, xfade=1.0):
    """render a bed whose end runs straight into its start (the video loops: last frame -> frame 1)"""
    L = ns(xfade)
    x = st(gen(dur + xfade, r))
    y = x[:, :N].copy()
    a = ramp(L)
    y[:, :L] = x[:, :L] * np.sqrt(a)[None, :] + x[:, N:N + L] * np.sqrt(1 - a)[None, :]
    return y


# ---------------------------------------------------------------- the cue list
def cues():
    C = []
    R = rng(101)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ===== scene 1: hook — four cases drop and slam (cases 0/2 land on 'slam', 1/3 one frame later), open, counters
    for i in range(4):
        land = fr(B["slam"] + (i % 2)) + [0.0, 0.0, 0.012, 0.014][i]
        add(Cue((land, f"slam+{i % 2}"), "case_fall", f"case {i + 1} drops from above (air, peaks on landing)",
                (lambda r=rr(): (X.case_fall(r), 0.34)), -14, p=PX[i], send=0.03))
        add(Cue((land, f"slam+{i % 2}"), "case_slam", f"case {i + 1} SLAMS on the cobbles (thump, hollow case, stone crack, latch jiggle)",
                (lambda r=rr(), w=1.0 - 0.06 * i: (X.case_slam(r, w), 0.0)), -6, p=PX[i], send=0.1, bus="hits"))
    add(Cue(at("slam"), "group_boom", "one sub boom under the four slams (camera kick x3.2)", g0(lambda: X.group_boom(rng(43))), -7, bus="hits", send=0.05))
    add(Cue(at("slam", 1, 0.02), "dust", "dust puffs off the cobbles + settling grit", g0(lambda: X.dust(rng(44))), -20, send=0.1))
    for i in range(4):
        o = B["open"] + i
        for k, dt in enumerate((-0.11, -0.065)):
            add(Cue(at("open", i, dt), "latch", f"case {i + 1} latch {k + 1}/2 clicks open", (lambda r=rr(): (X.latch(r), 0.0)), -17, p=PX[i] + (0.04 if k else -0.04), send=0.04))
        add(Cue(at("open", i, 0.01), "lid_pop", f"case {i + 1} lid springs open (pitched pop + hinge)", (lambda r=rr(): (X.lid_pop(r), 0.0)), -15, p=PX[i], send=0.05))
    add(Cue(at("open"), "cash_shimmer", "cash glows: rising sparkle + air + money rustle", g0(lambda: X.cash_shimmer(rng(68))), -15, send=0.1))
    for i, f0 in enumerate([1047.0, 1175.0, 1319.0, 1568.0]):
        add(Cue(at("open", 8 + 3 * i), "counter_pop", f"$1,000,000 counter {i + 1} pops in (blip)", (lambda r=rr(), f0=f0: (X.counter_pop(r, f0), 0.0)), -14, p=PX[i], send=0.03))
        add(Cue(at("open", 18 + 3 * i), "label_tick", f"years plate {i + 1} flicks up", (lambda r=rr(): (X.label_tick(r), 0.0)), -23, p=PX[i], send=0.02))
    add(Cue(at("caption", 0, 2.5 / FPS), "caption_slam", "ONLY ONE KEEPS IT slams in (suck-in + boom + punch)", lambda: X.slam_hit(rng(125), 1.0, 0.12),
            -5, bus="hits", send=0.08))

    # ===== scene 2: gen alpha
    add(Cue(at("alphaStep", 8), "step", "Alpha steps forward", (lambda r=rr(): (X.step(r), 0.0)), -21, p=PX[0], send=0.05))
    add(Cue(at("coinEyes", 0, 0.01), "coin_ching", "eyes turn into game coins: 'ch-CHING' + sparkle (kick)", g0(lambda: X.coin_ching(rng(233))), -10, p=-0.1, send=0.06))
    add(Cue(at("robux", 16), "zoom_whoosh", "camera zooms into the coin eye (peaks as the dissolve starts)", lambda: (X.zoom_whoosh(rng(303), 0.75), 0.66), -12, send=0.04))
    add(Cue(at("game"), "game_warp", "dissolve into the block game: 8-bit up-arpeggio", g0(lambda: X.game_warp(rng(326))), -15, room="game", send=0.08))
    for k in range(3):
        add(Cue(at("game", 8 + 3 * k), "pet_pop", f"block pet {k + 1}/3 pops out next to Alpha", (lambda r=rr(), k=k: (X.heart_pop(r, 520 * 1.26 ** k), 0.0)), -18 - k,
                p=(-0.3, 0.3, 0.0)[k], room="game", send=0.1))
    add(Cue(at("cheer", 2), "coin_shower", "Alpha showers the crowd with coins: 8-bit pickups + coin clinks + coins on blocks",
            g0(lambda: X.coin_shower(rng(351))), -12, room="game", send=0.1))
    add(Cue(at("bow"), "crowd_ooh", "block crowd bows in waves: synthetic cartoon 'ooooh' (formant synth, no recordings)",
            g0(lambda: X.crowd_ooh(rng(372), 2.0)), -13, lpf=3200, room="game", send=0.15))
    spin_dur = B["spinDur"] / FPS
    add(Cue(at("spin0"), "reel_spin", f"counter spins like a slot reel ({spin_dur:.2f} s), clunks to $0", g0(lambda: X.reel_spin(rng(389), spin_dur)), -13, p=PX[0], send=0.04))
    add(Cue(at("spin0", B["spinDur"], 0.03), "wah_wah", "sad muted-brass 'wah-waaah' on $0", g0(lambda: X.wah_wah(rng(448))), -10, p=-0.05, send=0.08))
    add(Cue(at("react", 6), "facepalm", "Boomer facepalms", g0(lambda: X.facepalm(rng(433))), -18, p=PX[3], send=0.05))
    add(Cue(at("react", 8 + 8), "step", "Alpha steps back into the row", (lambda r=rr(): (X.step(r, 0.8), 0.0)), -23, p=PX[0], send=0.05))

    # ===== scene 3: gen z
    add(Cue(at("zStep", 8), "step", "Gen Z steps forward", (lambda r=rr(): (X.step(r), 0.0)), -21, p=PX[1], send=0.05))
    add(Cue(at("phone"), "phone_dive", "camera dives over her shoulder into the phone", lambda: (G.whoosh(0.5, rng(480), 0.3, 300, 2600, 0.8, 0.08, 0.25), 0.3), -12, send=0.03))
    add(Cue(at("phone", 4), "typing", "she thumb-types 'what do i do with $1M'", g0(lambda: X.typing(rng(494), 1.45, 9.5)), -18))
    add(Cue(at("phone", 50), "msg_send", "message sent", g0(lambda: X.msg_send(rng(540))), -18))
    add(Cue(at("phone", 62), "bot_typing", "bot 'typing' dots", g0(lambda: X.bot_typing(rng(552), max(0.3, (B["index"] - B["phone"] - 64) / FPS))), -21))
    add(Cue(at("index"), "msg_recv", "bot answers: 'Index funds.' (soft two-tone)", g0(lambda: X.msg_recv(rng(583))), -16))
    add(Cue(at("index", 2), "text_ticks", "answer text types itself out", g0(lambda: X.text_ticks(rng(585), 12, 0.3)), -23))
    add(Cue(at("swipe"), "swipe", "finger swipes the answer away (swish)", g0(lambda: X.swipe(rng(606))), -12, p=0.1))
    add(Cue(at("coin"), "app_open", "social app with the $NUGGET mascot pops up", g0(lambda: X.ui_blip(rng(614), 500, 1200, 0.16, "tri")), -18))
    add(Cue(at("allIn"), "button_tap", "finger hits ALL IN (tap + confirm blip)", g0(lambda: X.button_tap(rng(657))), -12))
    rk = (B["ten"] - B["chart"] + 2) / FPS
    add(Cue(at("chart"), "rocket", "chart rockets up and off the top of the screen", g0(lambda: X.rocket(rng(727), rk)), -10, send=0.03))
    add(Cue(at("ten", 2), "confetti", "confetti poppers + paper flutter", g0(lambda: X.confetti(rng(750))), -13, send=0.05))
    add(Cue(at("ten", 15), "cash_register", "counter hits $10,000,000 gold: 'ka-CHING' (kick x2)", lambda: X.cash_register(rng(763)), -9, p=PX[1], send=0.06))
    add(Cue(at("toss", -5), "badge_rip", "rips the STAFF badge off", g0(lambda: X.badge_rip(rng(797))), -17, room="stream", send=0.05))
    add(Cue(at("toss", 4), "badge_toss", "badge flies past the lens (pass-by whoosh, pans right)", lambda: (X.pass_by(rng(802), 0.5, -0.15, 0.6, 0.22), 0.22),
            -11, room="stream", send=0.04))
    add(Cue(at("live", 3), "hearts", "LIVE: hearts float up (bubbly pops rising)", g0(lambda: X.hearts(rng(826), 7, 0.8)), -17, room="stream", send=0.05))
    sting = (B["winning"] - B["forNow"] + 2) / FPS
    add(Cue(at("forNow", -2), "drone_sting", "'For now...' low ominous drone, lands a low 'dun' on 'winning' (kick)",
            g0(lambda: X.drone_sting(rng(848), sting, hit_at=sting)), -8, send=0.08))

    # ===== scene 4: millennials
    add(Cue(at("mStep", 8), "step", "Gen Z steps back, Millennial steps forward", (lambda r=rr(): (X.step(r), 0.0)), -20, p=0.05, send=0.05))
    sh = BT.c("SHRED_AT", B["mStep"] + 4)               # PlazaCast.SHRED_AT; props/Shredder SHRED: pop 0, doc lands ~14, bite 18, last bite 50
    sht = lambda off, dt=0.0: ((sh + off) / FPS + dt, f"SHRED_AT{off:+d}")
    add(Cue(sht(0), "shredder_pop", "a shredder pops up out of the cobbles in front of him", g0(lambda: X.lid_pop(rng(944))), -16, p=PX[2], send=0.05))
    add(Cue(sht(14), "doc_drop", "the long loan document flops onto the slot", g0(lambda: X.cloth(rng(948), 0.12)), -21, p=PX[2], send=0.04))
    sd = (50 + 14 - 16) / FPS
    add(Cue(sht(16), "shredder", "motor spins up, BITES (kick) and chews the loan document, spins down after the last bite",
            g0(lambda: X.shredder(rng(950), sd, [0.0, 0.2, 0.9, 1.0, 1.0, 1.0, 0.95, 0.9, 0.85, 0.2, 0.0])), -12, p=PX[2], send=0.06))
    add(Cue(sht(50), "shredder_burp", "last squash when the paper is gone (rubbery 'blup')", g0(lambda: X.heart_pop(rng(984), 260.0)), -17, p=PX[2], send=0.05))
    add(Cue(sht(19), "paper_strips", "paper strips burst out and flutter down", g0(lambda: X.paper_flutter(rng(964), (85 - 19) / FPS)), -21, p=PX[2], send=0.04))
    add(Cue(at("loans", 6), "counter_loss", "counter drops to $912,600 (red flash, kick)", g0(lambda: X.counter_loss(rng(982))), -16, p=PX[2], send=0.03))
    add(Cue(at("keys", 0, 0.03), "keys_jingle", "he raises the new house keys", g0(lambda: X.keys_jingle(rng(1046))), -12, send=0.0, room=None))
    add(Cue(at("keys", 3), "counter_loss", "counter drops to $20", g0(lambda: X.counter_loss(rng(1049), 1047.0)), -18))
    add(Cue(at("toast", 2), "plate_clink", "giant avocado toast appears on its plate (clink)", g0(lambda: X.plate_clink(rng(1066))), -14, p=PX[2], send=0.05))
    add(Cue(at("toastPaid"), "counter_loss", "counter drops to $0", g0(lambda: X.counter_loss(rng(1101), 988.0)), -16, p=PX[2], send=0.03))
    add(Cue(at("spite", 1), "spite_thump", "impact 'DUM' on 'spite' (kick x2.4)", g0(lambda: X.thump(rng(1132))), -4, bus="hits", send=0.08))

    # ===== scene 5: boomers
    add(Cue(at("manager"), "desk_bell", "Boomer taps the brass service bell on 'manager': 'ding'", g0(lambda: X.desk_bell(rng(1241), 1.0)), -13, room="bank", send=0.25,
            cut=fr(B["rv"]) + 0.1))
    mg = (BT.tl.at("manager>") - B["manager"]) + 1
    add(Cue(at("manager", mg), "desk_bell", "...and again, harder, in the gap after the word: 'DING!' (rings into the RV cut)", g0(lambda: X.desk_bell(rng(1249), 1.0)), -9,
            room="bank", send=0.25, cut=fr(B["rv"]) + 0.1))
    rv_in, rv_stop = BT.c("rvIn", B["rv"] - 6), BT.c("rvStop", B["rvBought"] + 18)   # BoomerShots: drives in at rvIn, ease-out stop at rvStop
    e0 = min(rv_in, B["rv"]) - 8
    e_dur = (B["yearCard"] - e0) / FPS

    def _engine():
        r = rng(1262)
        n = ns(e_dur)
        t = np.arange(n) / SR
        tf = lambda f: (f - e0) / FPS
        rate = np.interp(t, [0, tf(rv_stop) - 0.6, tf(rv_stop), e_dur], [44, 40, 33, 33])
        lev = np.interp(t, [0, tf(B["rv"]), tf(rv_stop) - 0.5, tf(rv_stop) + 0.3, tf(B["sticker"]) - 0.01, tf(B["sticker"]), tf(B["turn"]), tf(B["turn"]) + 0.1, e_dur],
                        [0.25, 0.6, 1.0, 0.75, 0.75, 0.95, 0.95, 0.5, 0.5])
        bri = np.interp(t, [0, tf(rv_stop), tf(B["sticker"]), tf(B["turn"]), e_dur], [700, 1700, 1100, 700, 700])
        x = X.engine(r, e_dur, rate, lev, bri)
        pp = np.interp(t, [0, tf(rv_stop), e_dur], [-0.45, 0.15, 0.15])
        th = (pp + 1) * np.pi / 4
        return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2)
    add(Cue((fr(e0), f"rvIn{e0 - rv_in:+d}"), "rv_engine", "huge RV rolls in behind the row from the left (engine pre-laps the cut), stops, idles; closer on the sticker",
            g0(_engine), -14, send=0.07, cut=fr(B["yearCard"]) + 0.02))
    add(Cue(at("rvBought"), "rv_horn", "two-tone RV horn 'beep-BEEP' (rvHonk: beeps at rvBought and +7, kick)", g0(lambda: X.rv_horn(rng(1272))), -9, p=0.1, send=0.15))
    add(Cue((fr(rv_stop), "rvStop"), "air_brake", "RV stops: air-brake 'pssht'", g0(lambda: X.air_brake(rng(1312))), -19, p=0.15, send=0.1))
    add(Cue(at("rvBought", 2), "keys_jingle", "Boomer holds up the RV keys", g0(lambda: X.keys_jingle(rng(1296), 0.45, (0.0,))), -18, p=PX[3], send=0.03))
    add(Cue(at("rvBought"), "counter_loss", "counter drops to $350,000 (kick)", g0(lambda: X.counter_loss(rng(1294))), -16, p=PX[3], send=0.03))
    add(Cue(at("sticker"), "cut_whoosh", "macro push onto the bumper sticker", lambda: (G.whoosh(0.45, rng(1337), 0.12, 300, 1800, 0.8, 0.15, 0.1), 0.12), -17, send=0.03))
    add(Cue(at("turn", 1), "creak", "Millennial slowly turns his head to the Boomer: tension creak",
            g0(lambda: X.creak_turn(rng(1398), (B["yearCard"] - B["turn"] - 2) / FPS)), -12, p=PX[2], send=0.05))

    # ===== scene 6: one year later
    add(Cue(at("yearCard"), "time_warp", "reverse swell into the title card", lambda: (G.whoosh(0.3, rng(1418), 0.27, 300, 3000, 0.9, 0.02, 0.3), 0.0), -13, send=0.05))
    add(Cue(at("yearCard", 6 + 2), "title_slam", "1 YEAR LATER slams in", lambda: X.slam_hit(rng(1424), 1.3, 0.1), -4, bus="hits", send=0.12))
    tk = (B["yAlpha"] - B["yearCard"] - 9) / FPS
    add(Cue(at("yearCard", 9), "clock_ticks", "time-lapse: clock ticks accelerating", g0(lambda: X.clock_ticks(rng(1427), tk)), -15, send=0.05))
    add(Cue(at("yearCard", 2), "timelapse_air", "sun races, shadows spin, leaves fly: swirling wind + leaves", g0(lambda: X.timelapse_air(rng(1420), tk + 0.25)), -19, send=0.0))
    for k in range(5):
        add(Cue(at("yAlpha", 14 + 15 * k), "dance_tap", f"Alpha dances alone in the empty block world: tap {k + 1}/5, lonely echo",
                (lambda r=rr(): (X.block_tap(r), 0.0)), -21 - (k % 2), p=0.2 if k % 2 else -0.2, room="game", send=0.45))
    add(Cue(at("crash"), "sad_blip", "$NUGGET crashes -99.9 %: sad descending 8-bit 'bwoooop' + bonk (counter to $0)",
            g0(lambda: X.sad_blip(rng(1602))), -10, room="stream", send=0.06))
    add(Cue(at("course"), "light_switch", "ring light clicks on, faint hum", g0(lambda: X.light_switch(rng(1646))), -16, room="stream", send=0.05))
    add(Cue(at("yMill", 18), "floor_creak", "empty house: a floorboard creaks, echoing", g0(lambda: G.creak(0.45, rng(1700), 40, 85, G.WOOD, rough=0.2, noise=0.03)),
            -21, p=-0.2, room="room", send=0.4))
    for k, off in enumerate((62, 84)):
        add(Cue(at("yMill", off), "drip", "lonely drip in the empty room (long echo)", (lambda r=rr(): (X.drip(r), 0.0)), -23 - 3 * k, p=0.3, room="room", send=0.6))
    b_dur = (B["who"] - B["yBoomer"]) / FPS

    def _away():
        r = rng(1778)
        n = ns(b_dur)
        t = np.arange(n) / SR
        return X.engine(r, b_dur, np.interp(t, [0, b_dur], [41, 37]), np.interp(t, [0, b_dur], [1.0, 0.15]) ** 1.5, np.interp(t, [0, b_dur], [1500, 450]))
    add(Cue(at("yBoomer"), "rv_away", "RV drives off toward the palms (engine receding)", g0(_away), -16, p=0.1, room=None, send=0.0, cut=fr(B["who"]) + 0.02))

    # ===== scene 7: twist
    for i in range(4):
        add(Cue(at("who", 8 + 2 * i), "shrug", f"shrug {i + 1}/4 (cloth)", (lambda r=rr(): (X.cloth(r, 0.2), 0.0)), -24, p=PX[i], send=0.03))
    add(Cue(at("push"), "push_whoosh", "long push between Millennial and Boomer into the back of the plaza",
            lambda: (X.widen(G.whoosh(1.35, rng(1880), 0.78, 200, 1500, 1.0, 0.35, 0.1), rng(1881), 12, 0.7), 0.0), -12, send=0.05))
    add(Cue(at("genX"), "focus_snap", "focus snaps onto Gen X", lambda: X.focus_snap(rng(1910)), -12, send=0.03))
    add(Cue(at("genX", 1), "warm_shimmer", "sun breaks onto Gen X: warm bell chord + air", g0(lambda: X.warm_shimmer(rng(1911))), -14, send=0.12))
    add(Cue(at("xLabel"), "counter_pop", "her $1,000,000 counter pops in", g0(lambda: X.counter_pop(rng(1921), 1568.0)), -15, p=-0.15, send=0.04))
    add(Cue(at("xLabel", 3), "label_tick", "GEN X (1965-1980) plate flicks up", g0(lambda: X.label_tick(rng(1924))), -22, p=-0.15, send=0.02))
    add(Cue(at("shades"), "shade_slide", "she slides her sunglasses down her nose", g0(lambda: X.shade_slide(rng(1938))), -22, send=0.02))
    add(Cue(at("sip", 3), "coffee_sip", "slow coffee sip (in the gap after 'So')", g0(lambda: X.coffee_sip(rng(1979))), -14, send=0.03))
    add(Cue(at("nod", 7), "nod_tick", "tiny tick on the nod", g0(lambda: X.nod_tick(rng(2007))), -19, send=0.02))
    # ===== v5 detail pass: replace / raise / add (sfx01b.py)
    return sfx01b.patch(C, dict(Cue=Cue, at=at, fr=fr, g0=g0, B=B, BT=BT, PX=PX, rr=rr))


# ---------------------------------------------------------------- render
ROOMS = {
    "plaza": dict(rt60=0.9, seed=11, pre=0.014, hf=1.4, early=[(0.034, 0.5, -0.4), (0.058, 0.35, 0.45), (0.11, 0.25, 0.0)]),
    "game": dict(rt60=0.9, seed=12, pre=0.01, hf=1.2, early=[(0.09, 0.5, -0.5), (0.18, 0.32, 0.5), (0.27, 0.18, -0.2)]),
    "stream": dict(rt60=0.4, seed=13, pre=0.004, hf=1.6, early=[(0.009, 0.5, -0.5), (0.015, 0.4, 0.5)]),
    "bank": dict(rt60=2.3, seed=14, pre=0.02, hf=1.0, early=[(0.05, 0.4, -0.5), (0.083, 0.35, 0.6), (0.13, 0.3, -0.1)]),
    "room": dict(rt60=1.3, seed=15, pre=0.006, hf=0.9, early=[(0.018, 0.6, -0.6), (0.027, 0.5, 0.6), (0.045, 0.4, 0.0), (0.07, 0.3, 0.3), (0.1, 0.2, -0.3)]),
}


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx01.py", "sfx01b.py", "sfx01_gen.py", "sfx02_gen.py", "sfx_gen.py", "dsp.py", "instruments.py", "beats01.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(repr(sorted(B.items())).encode())
    h.update(repr(BT.shots).encode())
    return h.hexdigest()[:12]


TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice must stay above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)            # masking is judged in this band (a sub thump does not hide words)
TRIM_MAX = 12.0


def render(v_ref, log=print, vmom=None, vmask=None):
    """v_ref = integrated loudness of the voice (as stereo). vmom / vmask = the voice's momentary loudness (10 ms hop,
    window centres at 0.2 + i * 0.01 s) and a mask of windows inside spoken words: every event is trimmed so the voice
    stays >= TRIM_REQ LU above it there (auto, reported as c.trim). Returns ({'main', 'hits'} stereo buses, cue list)."""
    C = cues()
    bus = {"main": np.zeros((2, N)), "hits": np.zeros((2, N))}
    sends = {k: np.zeros((2, N)) for k in ROOMS}
    # ---- beds: plaza renders full length (seamless loop), the others only over their own segments
    gates = loc_gates()
    segs = loc_segments()
    plaza_raw = seamless(BEDS["plaza"][0], DUR, rng(1))
    for k, (gen, lvl, room, snd) in BEDS.items():
        if not gates[k].any():
            continue
        if k in ("plaza", "phone"):
            x = plaza_raw if k == "plaza" else lp(plaza_raw, 1400, 2)
            x = x * dbg(v_ref + lvl - integrated(x))
        else:
            x = np.zeros((2, N))
            for j, (loc, a, b, rin) in enumerate(segs):
                if loc != k:
                    continue
                pad = 0.4
                y = st(gen((b - a) / FPS + 2 * pad, rng(zlib.crc32(f"{k}{j}".encode()))))
                y = y * dbg(v_ref + lvl - integrated(y))
                place(x, y, a / FPS - pad)
        x = x * gates[k][None, :]
        bus["main"] += x
        if room and snd:
            sends[room] += snd * x
        c = Cue((0.0, "shots"), f"bed_{k}", f"ambience bed '{k}' on its shots", None, lvl, kind="bed", room=room, send=snd)
        c.measured, c.trim = lvl, 0.0
        C.insert(0, c)
    log(f"beds done ({sum(1 for c in C if c.kind == 'bed')})")
    # ---- events
    for c in C:
        if c.kind == "bed":
            continue
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        t0 = c.t - anchor
        if c.cut is not None:
            k = ns(c.cut - t0)
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.03)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        cur = momentary_max(x)
        if np.isfinite(cur):
            x = x * dbg(v_ref + c.lvl - cur)
        c.trim = 0.0
        if vmom is not None:
            me = momentary(bp(x, *SPEECH_BAND, 2))              # speech-band loudness; window j centred at t0 + 0.2 + j * 0.01
            i = np.round((t0 + np.arange(len(me)) * 0.01) / 0.01).astype(int)
            ok = (i >= 0) & (i < len(vmom))
            if ok.any():
                sel = ok.copy()
                sel[ok] = vmask[i[ok]] & (me[ok] > -70)
                if sel.any():
                    marg = vmom[i[sel]] - me[sel]
                    worst = float(np.min(marg)) if x.shape[1] < ns(1.2) else float(np.percentile(marg, 3))
                    need = TRIM_REQ[c.bus] - worst
                    if need > 0:
                        c.trim = -min(need, TRIM_MAX)
                        x = x * dbg(c.trim)
        c.measured = momentary_max(x) - v_ref
        place(bus[c.bus], x, t0)
        if c.room and c.send > 0:
            place(sends[c.room], c.send * x, t0)
    log(f"events done ({sum(1 for c in C if c.kind == 'event')}, {sum(1 for c in C if getattr(c, 'trim', 0) < 0)} auto-trimmed)")
    for k, s in sends.items():
        if np.abs(s).max() > 0:
            ir = make_ir(**ROOMS[k])
            wet = convolve_st(s, ir)
            bus["main"] += 0.6 * wet
    for k in bus:
        bus[k] = hp(bus[k], 28, 2)
    return bus, C
