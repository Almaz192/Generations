# Video 02 SFX ("Every Generation Runs America for a Day"): every sound effect + location ambience as a cue list
# timed to the edit (beats02.py = the word anchors of gen02/timeline.ts + the derived frames of the acts / location
# builders), rendered into two stereo buses (main + hits; hits are ducked less under the voice).
# Levels: an EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness; a BED's level is its
# integrated loudness vs the voice. Every event is auto-trimmed so the voice stays on top on every word it overlaps.
#   python tools/audio/sfx02.py      -> videos/02-america/audio/sfx.wav (dry SFX, before ducking) + cue list printout
# Ducking, music and the master happen in mix02.py.
import hashlib
import os
import sys
import zlib
import numpy as np
from dsp import SR, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated, ramp, write_wav
import sfx_gen as G
import sfx01_gen as X
import sfx02_gen as Z
import beats02

BT = beats02.Beats()
B, E = BT.B, BT.EV
FPS = beats02.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(beats02.VID, "audio")


def fr(f):
    return f / FPS


class Cue:
    def __init__(self, frame, name, desc, gen, lvl, p=0.0, room=None, send=0.0, bus="main", cut=None, lpf=None, dt=0.0, kind="event"):
        self.frame, self.t = frame, frame / FPS + dt
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.p, self.room, self.send, self.bus, self.cut, self.lpf, self.kind = p, room, send, bus, cut, lpf, kind
        self.trim, self.measured = 0.0, None


def g0(fn):
    return lambda: (fn(), 0.0)


# ---------------------------------------------------------------- beds: (from, to, generator(dur, r), level LU vs voice, room, send)
def beds():
    A = E["addr"]
    H = E["hk"]
    return [
        ("hk_lawn", 0, H["oval"], lambda d, r: Z.lawn_bed(d, r, 0.8), -31, None, 0.0),
        ("hk_oval", H["oval"], H["lineup"], lambda d, r: X.bed_room(d, r, 0.25), -37, "office", 0.15),
        ("hk_lineup", H["lineup"], H["night"], Z.lineup_bed, -29, "lineup", 0.15),
        ("hk_night", H["night"], H["map"], Z.night_bed, -33, None, 0.0),
        ("oval70", B["boomer"], B["nobody"], lambda d, r: X.bed_room(d, r, 0.25), -34, "office", 0.2),
        ("generals", B["nobody"], B["genx"], lambda d, r: X.bed_room(d, r, 0.25), -32, "office", 0.2),
        ("oval80", B["genx"], B["highway"], lambda d, r: X.bed_room(d, r, 0.4) + st(bp(np.random.default_rng(5).standard_normal(ns(d)), 3000, 10000, 1) * 0.02), -33, "office", 0.2),
        ("highway", B["highway"], B["stadium"], Z.highway_bed, -25, None, 0.0),
        ("stadium", B["stadium"], B["mill"], lambda d, r: Z.crowd_roar(d, r, np.interp(np.arange(ns(d)) / SR, [0, 0.4, fr(E["stand"] - B["stadium"]) + 0.4,
                                                                                                      fr(E["stand"] - B["stadium"]) + 1.0, d],
                                                                                              [0.45, 0.45, 0.42, 0.9, 0.9]), 1.0, 4), -22, "stadium", 0.15),
        ("wh_lawn", B["mill"], B["yoga"], lambda d, r: Z.lawn_bed(d, r, 1.0, 0.6), -27, None, 0.0),
        ("yoga", B["yoga"], B["friday"], lambda d, r: Z.lawn_bed(d, r, 1.2), -27, None, 0.0),
        ("cal_room", B["friday"], E["office"], lambda d, r: X.bed_room(d, r, 0.0), -35, None, 0.0),
        ("office", E["office"], E["street"], Z.office_bed, -29, "office", 0.3),
        ("pajama_st", E["street"], B["january"], lambda d, r: Z.lawn_bed(d, r, 1.4), -28, None, 0.0),
        ("snow", B["january"], B["calm"], Z.snow_wind, -23, None, 0.0),
        ("calm_lawn", B["calm"], B["genz"], lambda d, r: Z.lawn_bed(d, r, 0.9), -29, None, 0.0),
        ("neon_6pm", B["genz"], B["vlog"], Z.city_evening, -29, None, 0.0),
        ("vlog_room", B["vlog"], B["bills"], lambda d, r: X.bed_room(d, r, 0.5), -34, "studio", 0.1),
        ("bills_room", B["bills"], B["party"], lambda d, r: X.bed_room(d, r, 0.4), -35, "studio", 0.1),
        ("party", B["party"], B["alpha"], lambda d, r: Z.crowd_roar(d, r, np.interp(np.arange(ns(d)) / SR, [0, fr(E["flashes"][1] - B["party"]), d], [0.7, 1.0, 1.0]),
                                                                    1.3, 4, (150, 260)), -21, "party", 0.12),
        ("night9", B["alpha"], B["address"], Z.night_bed, -30, None, 0.0),
        ("addr_living", A[0], A[1], lambda d, r: X.bed_room(d, r, 0.6), -32, "studio", 0.15),
        ("addr_office", A[1], A[2], Z.office_bed, -31, "office", 0.2),
        ("addr_car", A[2], A[3], lambda d, r: st(X.engine(r, d, None, None, 500) * 0.4) + X.bed_room(d, r, 0.0), -29, None, 0.0),
        ("addr_plaza", A[3], B["podium"], lambda d, r: Z.crowd_roar(d, r, None, 0.8, 3), -26, "plaza", 0.2),
        ("press", B["podium"], B["wall"], lambda d, r: Z.press_room(d, r) * np.interp(np.arange(ns(d)) / SR, [0, fr(B["six"] - B["podium"]) - 0.5,
                                                                                                                 fr(B["six"] - B["podium"]) - 0.15, d], [1, 1, 0.2, 0.2])[None, :],
         -28, "press", 0.2),
        ("trading", B["wall"], E["map0"], Z.panic_floor, -22, "hall", 0.15),
    ]


# ---------------------------------------------------------------- the hook (acts/hook.tsx, hookSets.tsx, hookTitle.tsx)
HOOK_POPS = {"boomer": 523.0, "x": 659.0, "millennial": 784.0, "z": 988.0, "alpha": 1175.0}   # same pitch per world as the world titles
HOOK_STEP_W = {"boomer": 1.25, "x": 1.0, "millennial": 0.95, "z": 0.9, "alpha": 0.7}


def hook_cues():
    """race across the lawn, the body-check, musical chairs, the lineup, the windows blowing out, the map going dark to
    midnight. Seeds 7000 + frame. Nothing rings past the black (HK black): the 10 frames before the Boomers' switch are silent."""
    H = E["hk"]
    C = []
    add = C.append
    blk = fr(H["black"])
    # ---- h-lawn: the camera rushes in from the fountain, the five sprint for the door
    add(Cue(0, "fly_rush", "frame 0: the camera is already rushing low over the lawn (air rush easing out to the cut)",
            g0(lambda: Z.fly_rush(rng(7000), fr(H["oval"]) + 0.3)), -17, cut=fr(H["oval"]) + 0.02))
    fp, lat, spd = E["hk_fountain"]
    add(Cue(int(fp), "fountain_pass", "the fountain jet flashes past on the right (spray swell, then dull behind the camera)",
            lambda: (Z.fountain_pass(rng(7011), 0.35, lat, spd), 0.35), -19, dt=(fp - int(fp)) / FPS, cut=fr(H["oval"]) + 0.02))
    st_ = [(fr(f), p, g, HOOK_STEP_W[gen]) for f, gen, p, g in E["hk_steps"]]
    add(Cue(0, "lawn_scramble", f"the five sprint across the lawn: {len(st_)} grass footfalls + dust puffs on their landings, louder as the camera closes in",
            g0(lambda: Z.lawn_scramble(rng(7001), st_, fr(H["oval"]))), -15, room="lawn", send=0.08, cut=fr(H["oval"]) + 0.03))
    # ---- h-oval: they burst in, the Boomer body-checks the outgoing president out of frame on "America"
    o0 = fr(H["oval"])
    add(Cue(H["oval"], "oval_scramble", "they burst into the Oval Office: carpet steps, skids + suit cloth as each one stops, a group rush on the kick",
            g0(lambda: Z.oval_scramble(rng(7036), [(fr(f) - o0, p) for f, g, p in E["hk_oval_steps"]], [(fr(f) - o0, p) for f, g, p in E["hk_oval_stop"]],
                                       fr(E["hk_burst"]) - o0, fr(H["chair"]) - o0)), -17, room="office", send=0.12, cut=fr(H["chair"]) + 0.05))
    sv = E["hk_shove"]
    add(Cue(sv, "body_check", "'America': the Boomer body-checks the outgoing president - whip whoosh in, shoulder THUD, cartoon bonk (kick)",
            lambda: Z.body_check(rng(7046)), -5, bus="hits", room="office", send=0.2, dt=0.02))
    p0, p1 = E["hk_pres_out"]
    add(Cue(sv + 1, "slide_squeak", "...he skids out of frame to the right: comic rubber-shoe squeak, a zip as he leaves the picture",
            g0(lambda: Z.slide_squeak(rng(7047), fr(p1 - p0 - 1), 0.1, 0.95)), -13, room="office", send=0.1))
    # ---- h-chair: musical chairs, the wall clock spins a whole day
    gens = ["boomer", "x", "millennial", "z", "alpha"]
    for k, f in enumerate(E["hk_swaps"]):
        big = f == B["one"]
        add(Cue(f, "chair_pop", f"musical chairs {k + 1}/5: {gens[k]} POPS into the chair (bloop, cushion fwump, world-colour flash 'shing')"
                + (" - on 'ONE' (kick)" if big else ""), g0(lambda f=f, k=k, big=big: Z.chair_pop(rng(7000 + f), HOOK_POPS[gens[k]], big)),
                -10 if big else -13, room="office", send=0.1))
    d0, d1 = E["hk_day"]
    dd = fr(d1 - d0)
    rate = lambda tm: 6.0 + 54.0 * (6 * min(max(tm / dd, 0), 1) * (1 - min(max(tm / dd, 0), 1)) / 1.5) ** 0.8
    add(Cue(d0, "clock_whirl", "the wall clock spins a whole day: tick-tock -> whirring ratchet -> tick-tock, clack as it lands",
            g0(lambda: Z.clock_whirl(rng(7062), dd, rate)), -21, p=-0.2, room="office", send=0.1))
    add(Cue(d1, "clock_ding", "...the day is done: tick + small ding (in the pause after 'day!')", g0(lambda: Z.clock_ding(rng(7102), 2093.0)), -22, p=-0.2,
            room="office", send=0.1, cut=fr(H["lineup"]) + 0.15))
    # ---- h-lineup
    add(Cue(H["lineup"], "lineup_lights", "police lineup: the harsh top lights slam on (breaker KA-CHUNK, lamps fizzing alight, buzz)",
            g0(lambda: Z.lineup_lights(rng(7108))), -12, room="lineup", send=0.15, cut=fr(H["night"])))
    # ---- h-night: smash cut, the windows blow out one by one, then the fanlight + porch lantern on "it"
    n0 = fr(H["night"])
    add(Cue(H["night"], "smash_hit", "smash cut on 'DESTROYS': suck-in, sub boom, punch, crack (kick)", lambda: X.slam_hit(rng(7135), 1.4, 0.06), -4, bus="hits",
            room="plaza", send=0.12))
    pops = [(fr(f) - n0, x / 18.0 * 0.75) for f, x in E["hk_blow"]]
    add(Cue(H["night"], "window_blowout", f"the White House windows blow out one by one ({len(pops)}: lamp fizz, glass POP, zap, sparks; panned across the facade)",
            g0(lambda: Z.window_blowout(rng(7137), pops, fr(H["map"]) - n0)), -13, room="plaza", send=0.1, cut=fr(H["map"]) + 0.2))
    add(Cue(E["hk_blow_fan"], "lantern_pop", "on 'it': the fanlight and the porch lantern blow together (deep POP, glass burst, falling spark shower; kick)",
            g0(lambda: Z.lantern_pop(rng(7155))), -7, bus="hits", room="plaza", send=0.12, cut=fr(H["map"]) + 0.25))
    ca, cs, cl = E["hk_clock"]
    add(Cue(ca, "clock_pop", "the 9 PM clock pops in under the night house", g0(lambda: X.counter_pop(rng(7143), 2350.0)), -24))
    add(Cue(ca + 3, "clock_spin", "its hands spin 9 PM -> midnight", g0(lambda: Z.clock_spin(rng(7146), cs / FPS)), -27))
    # ---- h-map: the US map goes dark coast to coast, the clock lands on 12:00 AM on "midnight"
    add(Cue(cl, "midnight_bell", "'midnight': 12:00 AM - one deep tower-bell strike + hammer clank + low dun, rung out before the black",
            g0(lambda: Z.midnight_bell(rng(7171), 164.81, blk - fr(cl))), -9))
    m0 = fr(H["map"])
    o0_, o1_ = fr(E["hk_map_out"][0]) - m0, fr(E["hk_map_out"][1]) - m0
    ct = [o0_ + (o1_ - o0_) * (k / 8) ** 0.85 for k in range(8)]
    add(Cue(H["map"], "power_down", "the US map goes dark coast to coast: mains hum dies, breaker clunks along the wave, last THUNK, silence before the black",
            g0(lambda: Z.power_down(rng(7162), o1_, ct[:-1], o1_)), -11, cut=blk))
    # ---- the typed title on top: one very soft tick per letter (voice first)
    for k, (txt, frames) in enumerate(E["hk_title"]):
        a = frames[0]
        add(Cue(a, "title_ticks", f"typed title '{txt}': a very soft tick per letter ({len(frames)})",
                g0(lambda a=a, frames=frames, k=k: Z.title_ticks(rng(7300 + k), [fr(f - a) for f in frames])), -31))
    return C


# ---------------------------------------------------------------- the cue list
def cues():
    C = []
    R = rng(202)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ===== hook (frames 0 .. black): its own seeds; the 10 draws of the old stripe hook are burnt so every cue from the
    # world switch on keeps exactly its old random seed (and sound)
    for _ in range(10):
        rr()
    C.extend(hook_cues())

    # ===== world switches, titles, clocks (acts/overlays.tsx)
    pops = {"boomer": 523.0, "x": 659.0, "millennial": 784.0, "z": 988.0, "alpha": 1175.0}
    dings = {"boomer": 2093.0, "x": 2349.0, "millennial": 2637.0, "z": 2794.0, "alpha": 3136.0}
    for w, a, u in E["worlds"]:
        add(Cue(a, "world_switch", f"channel switch into {w}: whoosh, static over the 8 switch frames, knob clunk on the cut", lambda r=rr(): Z.world_switch(r), -11))
        add(Cue(E["title_in"][w] + 2, "title_pop", f"world title slams in ({w})", lambda r=rr(), f0=pops[w]: Z.title_pop(r, f0), -14))
        add(Cue(E["clock_in"][w], "clock_pop", f"clock tag pops in ({w})", (lambda r=rr(), f0=pops[w] * 2: (X.counter_pop(r, f0), 0.0)), -23, p=0.5))
        add(Cue(E["clock_in"][w] + 3, "clock_spin", "clock hands spin from the last world's time", (lambda r=rr(): (Z.clock_spin(r, 18 / FPS), 0.0)), -27, p=0.5))
        add(Cue(E["clock_land"][w], "clock_ding", f"hands land: tick + ding ({w})", (lambda r=rr(), f=dings[w]: (Z.clock_ding(r, f), 0.0)), -19, p=0.5))

    # ===== boomers, 8 AM
    add(Cue(E["fist_up"], "fist_whoosh", "he rises, fist cocked (sleeve swish)", g0(lambda: G.whoosh(0.3, rng(250), 0.2, 300, 1800, 0.8, 0.08, 0.1)), -21, room="office", send=0.1))
    add(Cue(B["war"], "fist_slam", "fist SLAMS the desk on 'war' (desk boom, pens jump; camera kick)", g0(lambda: Z.fist_slam(rng(259))), -4, bus="hits",
            room="office", send=0.25, dt=0.008))
    add(Cue(E["sign0"], "pen_scribble", "DECLARATION OF WAR: GERMANY is signed (ballpoint scribble)",
            g0(lambda: Z.pen_scribble(rng(277), (E["sign1"] - E["sign0"]) / FPS)), -17, room="office", send=0.1))
    add(Cue(E["approved"], "stamp_thud", "APPROVED stamp: hard THUD (camera kick)", lambda: Z.stamp_thud(rng(294), 1.0), -5, bus="hits", room="office", send=0.2))
    add(Cue(E["arrow0"], "marker_arrow", "the giant red arrow draws itself across Europe, lands on Germany on 'Immediately>' (THUNK, kick)",
            g0(lambda: Z.marker_arrow(rng(305), (E["arrow_land"] - E["arrow0"]) / FPS)), -9, room="office", send=0.15))
    gl = (B["genx"] - B["nobody"]) / FPS
    add(Cue(B["nobody"], "wall_clock", "awkward silence: the wall clock ticks", g0(lambda: X.clock_ticks(rng(331), gl - 0.3, 1.6, 1.6)), -25, p=-0.4,
            room="office", send=0.3, cut=fr(B["genx"]) - 0.05))
    add(Cue(E["gen_raise"], "hand_raise", "a general half-raises his hand (cloth)", g0(lambda: X.cloth(rng(405), 0.25)), -24, p=0.3, room="office", send=0.1))
    add(Cue(E["gen_lower"], "hand_lower", "...and lowers it again (cloth)", g0(lambda: X.cloth(rng(435), 0.3)), -25, p=0.3, room="office", send=0.1))
    vend = BT.w("1955>")
    add(Cue(vend + 1, "cricket", "a lone cricket in the silence after '1955'", g0(lambda: fades(G.crickets(0.5, rng(458), 1), 0.01, 0.08)), -21, p=0.45,
            room="office", send=0.2, cut=fr(B["genx"]) - 0.1))

    # ===== gen x, 11 AM
    add(Cue(E["x_sign"], "pen_scribble", "she signs NEW LAW: IT'S 1985", g0(lambda: Z.pen_scribble(rng(501), (E["x_cal"] - E["x_sign"]) / FPS + 0.05)), -18,
            room="office", send=0.1, cut=fr(E["x_cal"]) + 0.03))
    sp = (E["spin1"] - E["spin0"]) / FPS
    add(Cue(E["spin0"], "calendar_burr", "wall calendar spins back 2026 -> 1985 (page burr, final slap on 1985)", g0(lambda: Z.calendar_burr(rng(514), sp)), -12,
            room="office", send=0.12))
    add(Cue(E["spin0"], "tape_rewind", "...over a VHS rewind squeal (back in time)", g0(lambda: Z.tape_rewind(rng(515), sp)), -17))
    add(Cue(E["x_stamp"], "stamp_thud", "NEW LAW: IT'S 1985 stamp: THUD (kick)", lambda: Z.stamp_thud(rng(542), 1.05), -5, bus="hits", room="office", send=0.2))
    dd = (E["doors1"] - E["doors0"]) / FPS
    add(Cue(E["doors0"], "door_hiss", "every gull-wing door rises in sync: latch clicks, strut hiss, top clunk", g0(lambda: Z.door_hiss(rng(602), dd)), -9))
    add(Cue(E["anthem_stamp"], "stamp_thud", "NEW LAW: NEW NATIONAL ANTHEM stamp over the stadium: THUD (kick)", lambda: Z.stamp_thud(rng(654), 1.15), -5, bus="hits",
            room="stadium", send=0.25))
    add(Cue(E["stand"], "seats_rise", "the whole stadium stands up on 'stands': rumble swell + seats flipping up (kick)", g0(lambda: Z.seats_rise(rng(780), 1.1)), -9,
            room="stadium", send=0.2))
    add(Cue(E["stand"] + 6, "cheer", "the crowd roars as it rises", g0(lambda: Z.cheer(fr(B["mill"] - E["stand"] - 6), rng(786), 12, None, 30, 3)), -14,
            room="stadium", send=0.2, cut=fr(B["mill"])))
    add(Cue(B["moonwalk"], "zoom_whoosh", "worm's-eye crash zoom (kick on the zoom)", lambda: (X.zoom_whoosh(rng(803), 0.3), 0.27), -15, dt=fr(E["moon_zoom"] - B["moonwalk"])))
    add(Cue(B["moonwalk"] + 7, "moon_slide", "the whole wall of fans glides backward: sneaker slides on each beat",
            g0(lambda: Z.moon_slide(rng(810), fr(B["mill"] - B["moonwalk"] - 7), 0.5, 8)), -15, room="stadium", send=0.2, cut=fr(B["mill"])))

    # ===== millennials, 2 PM
    add(Cue(B["yoga"], "chime", "yoga lawn: a soft wind chime + birds", g0(lambda: Z.wind_chimes(fr(B["friday"] - B["yoga"]), rng(927), 1.3)), -22, cut=fr(B["friday"]) + 0.3))
    for k, f in enumerate(E["yoga_swaps"]):
        add(Cue(f, "mass_cloth", f"thousands change pose together (swap {k + 1}/2)", g0(lambda r=rr(): Z.mass_cloth(r, 0.5)), -19))
    add(Cue(E["yoga_stamp"], "stamp_thud", "NEW LAW: NATIONAL YOGA stamp: THUD (kick)", lambda: Z.stamp_thud(rng(964), 1.0), -6, bus="hits"))
    for k, f in enumerate(E["flips"]):
        add(Cue(f, "page_flip", f"day calendar flips ({['MON', 'TUE', 'WED', 'THU'][k % 4]} away)", (lambda r=rr(): (Z.page_flap(r, 1.0), 0.0)), -15, room="office", send=0.1))
    add(Cue(E["friday_land"], "page_slap", "FRIDAY lands", (lambda r=rr(): (Z.page_flap(r, 1.4), 0.0)), -14, room="office", send=0.1))
    add(Cue(E["mental_stamp"], "stamp_thud", "MENTAL HEALTH DAY stamp: THUD (kick)", lambda: Z.stamp_thud(rng(1015), 1.0), -5, bus="hits", room="office", send=0.15))
    add(Cue(B["january"], "snow_gust", "cut to January: a gust of snowy wind", g0(lambda: G.whoosh(0.7, rng(1049), 0.12, 250, 2000, 0.9, 0.35, 0.3)), -15))
    add(Cue(BT.w("iced") + 2, "ice_rattle", "huge iced coffees: ice cubes rattle in the cups", g0(lambda: Z.ice_rattle(rng(1086))), -16, p=0.2))
    add(Cue(B["even"] + 2, "teeth_chatter", "the shivering hero in close-up: teeth chatter", g0(lambda: Z.teeth_chatter(rng(1113), fr(B["calm"] - B["even"] - 4))), -18,
            p=-0.1, cut=fr(B["calm"])))
    add(Cue(E["twitch"], "eye_tick", "the eye twitches (tiny tick)", g0(lambda: X.nod_tick(rng(1237))), -16))
    add(Cue(E["twitch"], "boing", "...cartoon spring BOING (kick)", g0(lambda: Z.boing(rng(1238), 190.0, 0.7, 0.35)), -9, room="lawn", send=0.1, dt=0.01))
    add(Cue(E["twitch"] + 9, "boing", "...and a smaller second twitch (kick)", g0(lambda: Z.boing(rng(1246), 240.0, 0.45, 0.25)), -15, room="lawn", send=0.1))

    # ===== gen z, 6 PM
    add(Cue(E["ring_on"], "ring_light", "5AM: the ring light flicks on", g0(lambda: X.light_switch(rng(1346), 1.0)), -17, room="studio", send=0.1))
    add(Cue(E["ring_on"] + 2, "rec_beep", "vlog: record beep", g0(lambda: X.ui_blip(rng(1348), 1760, 1760, 0.09, "sine", 0.8)), -21))
    for k, f in enumerate(E["vlog_cuts"][1:]):
        add(Cue(f, "jump_cut", f"vlog jump cut {k + 2}/3 (swish + shutter)", g0(lambda r=rr(): X.swipe(r) + np.pad(Z.shutter(r, 0.6), (0, ns(0.3) - ns(0.12)))), -18))
    add(Cue(E["vlog_cuts"][1] + 3, "whisk", "matcha: bamboo whisk froth", g0(lambda: Z.whisk(rng(1367), fr(E["vlog_cuts"][2] - E["vlog_cuts"][1] - 5))), -19, room="studio", send=0.1))
    add(Cue(E["vlog_cuts"][2] + 3, "pen_scribble", "'signing stuff': a quick flourish", g0(lambda: Z.pen_scribble(rng(1386), 0.5, 9.0)), -19, room="studio", send=0.1))
    add(Cue(B["bills"], "app_pop", "her phone: the feed pops up", g0(lambda: X.ui_blip(rng(1402), 500, 1200, 0.16, "tri")), -19))
    add(Cue(B["bills"] + 3, "ping", "notification ping: the NATIONAL BUDGET post", g0(lambda: Z.ping(rng(1405), 1568.0)), -19, p=-0.1))
    add(Cue(E["bills_pan"] + 8, "ping", "notification ping: the FREE CONCERT TICKETS post", g0(lambda: Z.ping(rng(1452), 1760.0)), -18, p=0.1))
    bc0, bc1 = E["budget_count"]
    tl = [fr(bc0) + fr(bc1 - bc0) * (k / 11) ** 0.6 for k in range(12)]
    add(Cue(bc0, "likes_slow", "NATIONAL BUDGET: likes trickle to 12 (slowing pops)", g0(lambda: Z.like_trickle(rng(1406), [t - tl[0] for t in tl])), -20))
    add(Cue(E["rejected"], "stamp_thud", "REJECTED stamp: THUD (kick)", lambda: Z.stamp_thud(rng(1442), 1.0), -5, bus="hits", room="studio", send=0.15))
    add(Cue(E["rejected"] + 1, "error_buzz", "...with a flat error buzz", g0(lambda: Z.error_buzz(rng(1443))), -13))
    add(Cue(E["bills_pan"], "swipe", "the feed scrolls to the next post", g0(lambda: X.swipe(rng(1444))), -17))
    cc0, cc1 = E["concert_count"]
    add(Cue(cc0, "likes_rush", "FREE CONCERT TICKETS rockets to 1,000,000 likes (accelerating rising pops)",
            g0(lambda: Z.like_counter(rng(1454), fr(cc1 - cc0), 8.0, 48.0, 1000.0, 2800.0)), -13))
    add(Cue(E["passed"], "stamp_thud", "PASSED stamp: THUD (kick)", lambda: Z.stamp_thud(rng(1494), 1.05), -5, bus="hits", room="studio", send=0.15))
    add(Cue(E["passed"] + 1, "success_chime", "...and a bright success chime", g0(lambda: Z.success_chime(rng(1495))), -15))
    for k, f in enumerate(E["flashes"]):
        add(Cue(f, "strobe", f"party strobe flash {k + 1}/6 (zap + hiss)", g0(lambda r=rr(), big=(1.3 if f == E["flashes"][1] else 1.0): Z.strobe_zap(r, big)),
                -11 if f != E["flashes"][1] else -9, room="party", send=0.15))
    add(Cue(E["flashes"][1], "party_cheer", "the drop on 'party': the lawn roars", g0(lambda: Z.cheer(1.6, rng(1553), 10, None, 20, 3, False, (150, 270))), -15,
            room="party", send=0.15))
    add(Cue(E["party_reveal"] + 2, "phones_up", "everyone's filming: phones go up, a spray of shutters", g0(lambda: Z.phones_up(rng(1603), 0.9, 30)), -15, room="party", send=0.1,
            cut=fr(B["alpha"])))

    # ===== gen alpha, 9 PM
    add(Cue(E["bill_spin"], "bill_flutter", "the dollar bill spins (paper flutter + whoosh)",
            g0(lambda: X.paper_flutter(rng(1712), fr(E["coin_pop"] - E["bill_spin"])).mean(0) * 0.6 + G.whoosh(fr(E["coin_pop"] - E["bill_spin"]), rng(1713), 0.3, 400, 2500, 0.8, 0.05, 0.2)),
            -17, room="game", send=0.1))
    add(Cue(E["coin_pop"], "coin_ching", "...and POPS into our game coin: 'ch-CHING' (kick)", g0(lambda: X.coin_ching(rng(1724))), -9, room="game", send=0.12))
    add(Cue(E["coin_pop"] + 1, "chip_coin", "8-bit coin pickup on top", g0(lambda: X.chip_coin(rng(1725), 83, 88, 0.3)), -15, room="game", send=0.1))
    add(Cue(E["coin_pop"] + 4, "coin_spin", "the coin spins and settles", g0(lambda: Z.coin_spin(rng(1728), fr(E["coin_settle"] - E["coin_pop"] - 4))), -20, room="game", send=0.08))
    add(Cue(E["shred_pop"], "shredder_pop", "a giant shredder pops up", g0(lambda: X.lid_pop(rng(1750))), -16, room="game", send=0.1))
    for k, f in enumerate(E["books"]):
        add(Cue(f - 10, "book_fly", f"schoolbook {k + 1}/5 flies in", (lambda r=rr(): (G.whoosh(0.4, r, 0.33, 300, 2200, 0.8, 0.05, 0.15), 0.0)), -23 - (k % 2), p=0.15 * (k - 2)))
        add(Cue(f, "book_thump", f"book {k + 1}/5 lands in the slot", (lambda r=rr(): (Z.book_thump(r), 0.0)), -15, room="game", send=0.1, p=0.1 * (k - 2)))
    sd = fr(E["shred_feed1"] - E["shred_feed0"]) + 0.35
    add(Cue(E["shred_feed0"], "shredder", "the shredder BITES (kick) and chews the homework, spins down",
            g0(lambda: X.shredder(rng(1768), sd, [0.0, 0.3, 1.0, 1.0, 1.0, 1.0, 1.0, 0.95, 0.9, 0.3, 0.0])), -12, room="game", send=0.1, cut=fr(B["phones"]) + 0.15))
    pd = fr(E["phones_pour"][1] - B["phones"]) + 0.3
    add(Cue(B["phones"], "phone_clatter", "every phone pours into a giant metal bin (clatter, bin rings on the kicks)",
            g0(lambda: Z.phone_clatter(pd, rng(1797), np.interp(np.arange(ns(pd)) / SR, [0, 0.3, pd - 0.6, pd], [60, 90, 70, 5]),
                                       [(fr(k - B["phones"]), g) for k, g in zip(E["phone_kicks"], (1.0, 0.9))])), -11, room="game", send=0.12, cut=fr(B["address"])))
    tabs = [f for f in E["tablets"] if f < B["address"] - 1]                # the ones that land before the cut to the address
    for k, f in enumerate(tabs):
        add(Cue(f, "loot_drop", f"tablet {k + 1}/{len(tabs)} drops into a citizen's hands (loot chime)", (lambda r=rr(), k=k: (Z.loot_drop(r, k), 0.0)), -18 - (k % 2),
                p=0.45 - 0.15 * k, room="game", send=0.1, cut=fr(B["address"]) + 0.25))
    add(Cue(B["address"], "tv_sting", "PRESIDENTIAL ADDRESS: LIVE - broadcast sting (brass + timpani + glock, own motif)", lambda: Z.tv_sting(rng(1879)), -9, bus="hits", send=0.0))
    add(Cue(E["clock9_in"], "clock_pop", "9:00 PM clock pops in", g0(lambda: X.counter_pop(rng(1881), 2350.0)), -21, p=0.5))
    add(Cue(E["clock9_in"] + 3, "clock_spin", "9 PM: the hands spin", g0(lambda: Z.clock_spin(rng(1884), 12 / FPS)), -25, p=0.5))
    add(Cue(E["clock9_land"], "clock_ding", "9:00 sharp: tick + ding-ding", g0(lambda: Z.clock_ding(rng(1896), 2637.0) + np.pad(Z.clock_ding(rng(1897), 3520.0), (ns(0.12), 0))[: ns(1.0)]), -15, p=0.5))
    for k, f in enumerate(E["addr"][1:]):
        add(Cue(f, "addr_cut", f"address on every screen: cut {k + 2}/4 (soft TV swish)", (lambda r=rr(): (G.whoosh(0.25, r, 0.06, 900, 4500, 0.7, 0.08, 0.3), 0.06)), -23))
    add(Cue(B["six"] + 2, "slam_six", "'Six,': the giant 6 slams (kick)", lambda: X.slam_hit(rng(2018), 1.0, 0.1), -6, bus="hits", room="press", send=0.15))
    add(Cue(B["six"] + 3, "gasp", "the press room gasps", g0(lambda: Z.crowd_gasp(rng(2021), 14)), -15, room="press", send=0.2))
    add(Cue(B["seven"] + 2, "slam_seven", "'seven!': the giant 7 slams (kick)", lambda: X.slam_hit(rng(2030), 1.25, 0.1), -5, bus="hits", room="press", send=0.15))
    ch_at = B["seven"] + 10
    add(Cue(ch_at, "cheer", "...and the room erupts (cheer, whistles, applause; cut by the crash)", g0(lambda: Z.cheer(fr(B["wall"] - ch_at) + 0.1, rng(2040), 12, None, 30, 3, False, (140, 260))),
            -13, room="press", send=0.2, cut=fr(B["wall"])))
    add(Cue(E["plunge0"], "market_crash", "Wall Street crashes: falling zap into a big boom + debris (kick)", lambda: Z.market_crash(rng(2094), 0.22), -4, bus="hits", room="hall", send=0.2))
    add(Cue(E["plunge0"] + 7, "crash_2", "second hit as the board bottoms out (kick)", lambda: Z.stamp_thud(rng(2101), 1.3, 0.5), -10, bus="hits", room="hall", send=0.2))
    add(Cue(E["plunge0"], "alarm", "the trading-floor klaxon (two tones, flips every 3 frames like the board)", g0(lambda: Z.alarm(rng(2095), 1.0, 0.1)), -13, room="hall", send=0.2,
            cut=fr(E["map0"])))
    add(Cue(E["plunge0"] + 1, "split_flaps", "the board flips red (split-flap clatter)", g0(lambda: Z.split_flaps(rng(2096), 0.45)), -16, room="hall", send=0.1))
    T0 = fr(E["map0"])
    o0, o1, last = fr(E["map_out0"]) - T0, fr(E["map_out1"]) - T0, fr(E["map_out1"]) - T0
    ct = [o0 + (o1 - o0) * (k / 8) ** 0.85 for k in range(8)]
    add(Cue(E["map0"], "power_down", "the US map blacks out coast to coast: mains hum dies, breaker clunks along the wave, last THUNK, then silence",
            g0(lambda: Z.power_down(rng(2122), last, ct[:-1], last)), -10, cut=fr(E["map_black"]) + 0.12))
    return C


# ---------------------------------------------------------------- render
ROOMS = {
    "office": dict(rt60=0.6, seed=21, pre=0.006, hf=1.3, early=[(0.011, 0.5, -0.5), (0.019, 0.4, 0.5), (0.031, 0.3, 0.1)]),
    "stadium": dict(rt60=2.0, seed=22, pre=0.03, hf=1.2, early=[(0.12, 0.45, -0.6), (0.21, 0.35, 0.6), (0.33, 0.25, -0.2)]),
    "lawn": dict(rt60=0.5, seed=23, pre=0.012, hf=1.5, early=[(0.04, 0.4, -0.4), (0.07, 0.3, 0.4)]),
    "studio": dict(rt60=0.35, seed=24, pre=0.003, hf=1.6, early=[(0.007, 0.5, -0.5), (0.012, 0.4, 0.5)]),
    "party": dict(rt60=1.1, seed=25, pre=0.02, hf=1.3, early=[(0.06, 0.4, -0.5), (0.11, 0.3, 0.5)]),
    "game": dict(rt60=0.9, seed=26, pre=0.01, hf=1.2, early=[(0.09, 0.5, -0.5), (0.18, 0.32, 0.5), (0.27, 0.18, -0.2)]),
    "press": dict(rt60=0.8, seed=27, pre=0.008, hf=1.2, early=[(0.014, 0.5, -0.5), (0.025, 0.4, 0.5), (0.04, 0.3, 0.0)]),
    "plaza": dict(rt60=1.2, seed=28, pre=0.015, hf=1.4, early=[(0.05, 0.4, -0.4), (0.09, 0.3, 0.45)]),
    "hall": dict(rt60=1.6, seed=29, pre=0.015, hf=1.1, early=[(0.03, 0.45, -0.5), (0.055, 0.35, 0.6), (0.09, 0.3, -0.1)]),
    "lineup": dict(rt60=0.6, seed=30, pre=0.004, hf=1.5, early=[(0.008, 0.5, -0.4), (0.015, 0.4, 0.45), (0.024, 0.3, 0.0)]),
}
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx02.py", "sfx02_gen.py", "sfx01_gen.py", "sfx_gen.py", "dsp.py", "instruments.py", "beats02.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(repr(sorted(B.items())).encode())
    h.update(repr(sorted((k, repr(v)) for k, v in E.items())).encode())
    return h.hexdigest()[:12]


def bed_gate(a, b, xa=2, xb=2):
    """equal-power gain over the video for a bed on frames [a, b): `xa` / `xb` frame swaps centred on the cuts"""
    t = np.arange(N) / SR * FPS
    up = np.clip((t - (a - xa / 2)) / max(xa, 1e-6), 0, 1) if a > 0 else np.ones(N)
    dn = 1 - np.clip((t - (b - xb / 2)) / max(xb, 1e-6), 0, 1) if b < BT.TOTAL else np.ones(N)
    return np.sqrt(np.minimum(up, dn))


def render(v_ref, log=print, vmom=None, vmask=None):
    """v_ref = integrated loudness of the voice (as stereo); vmom / vmask = the voice's speech-band momentary loudness
    (10 ms hop, window centres at 0.2 + i * 0.01 s) and the spoken-word mask, for the auto trim.
    Returns ({'main', 'hits'} stereo buses, cue list)."""
    C = cues()
    bus = {"main": np.zeros((2, N)), "hits": np.zeros((2, N))}
    sends = {k: np.zeros((2, N)) for k in ROOMS}
    switch = {a for w, a, u in E["worlds"]}
    BL = []
    for j, (name, a, b, gen, lvl, room, snd) in enumerate(beds()):
        pad = 0.4
        y = st(gen((b - a) / FPS + 2 * pad, rng(zlib.crc32(name.encode()))))
        y = y * dbg(v_ref + lvl - integrated(y))
        x = np.zeros((2, N))
        place(x, y, a / FPS - pad)
        x *= bed_gate(a, b, 6 if a in switch else 2, 6 if b in switch else 2)[None, :]
        bus["main"] += x
        if room and snd:
            sends[room] += snd * x
        c = Cue(a, f"bed_{name}", f"ambience bed '{name}' frames {a}-{b}", None, lvl, room=room, send=snd, kind="bed")
        c.measured = lvl
        BL.append(c)
    log(f"beds done ({len(BL)})")
    for c in C:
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
            me = momentary(bp(x, *SPEECH_BAND, 2))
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
    log(f"events done ({len(C)}, {sum(1 for c in C if c.trim < 0)} auto-trimmed)")
    for k, s in sends.items():
        if np.abs(s).max() > 0:
            bus["main"] += 0.6 * convolve_st(s, make_ir(**ROOMS[k]))
    for k in bus:
        bus[k] = hp(bus[k], 28, 2)
        kb = ns(fr(E["map_black"]))                                         # the black end is silent (loops into the hook)
        bus[k][:, kb - ns(0.06):kb] *= np.linspace(1, 0, ns(0.06))[None, :]
        bus[k][:, kb:] = 0.0
        bus[k] = fades(bus[k], 0.003, 0.003)
    return bus, BL + C


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix02
    v = st(mix02.voice_for_mix())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix02.py for the mix)")


if __name__ == "__main__":
    main()
