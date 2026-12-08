# Video 01 final mix: voice (gain only) + synthesized SFX stem (sfx01.py + the v5 detail pass sfx01b.py, ducked under
# speech) + our own short scene music (music01.py, v5) + optional outside music (--music); all music sidechain-ducked
# under the voice. Master to -14 LUFS integrated, own 4x-oversampled look-ahead limiter
# (<= -1 dBTP), exactly the video length (beats01 B.end), 48 kHz / stereo / 24-bit.
#
#   source tools/env.sh
#   python tools/audio/mix01.py                                   # voice + SFX + own music -> audio/mix.wav, sfx.wav, music.wav, cues01_v5.md
#        [--no-own-music] [--own-music-db 0] [--own-music-duck 7]
#   python tools/audio/mix01.py --music path/to/music.wav         # + music ducked under the voice (any format ffmpeg reads)
#        [--music-lu -13] [--music-duck 8] [--music-offset 0] [--music-fade 0.6] [--sfx-db 0] [--stems] [--fresh]
#
# The SFX render is cached in audio/_cache (key = source code + beats + voice level), so re-mixing with music is fast.
import argparse
import json
import os
import subprocess
import sys
import time
import zlib
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, st, dbg, bp, read_wav, write_wav, integrated, momentary, short_term, lra, true_peak, fades
import beats01
import sfx01
import music01

ROOT = beats01.ROOT
VID = os.path.join(ROOT, "videos", "01-million")
AUD = os.path.join(VID, "audio")
CACHE = os.path.join(AUD, "_cache")
VOICE = os.path.join(VID, "voice", "voice.wav")
BT, B, N, DUR, FPS = sfx01.BT, sfx01.B, sfx01.N, sfx01.DUR, sfx01.FPS

TARGET_LUFS = -14.0
CEIL_DBTP = -1.6                       # limiter ceiling (spec: true peak <= -1 dBTP; -1.6 leaves room for the AAC 160k overshoot of the phone copy)
SFX_DUCK = {"main": (3.5, 5.0), "hits": (1.5, 3.0)}   # (broadband dB, extra dB in the 0.9-5 kHz speech band) while the voice speaks
MUSIC_PRES_DB = 3.0                    # music: extra dip in the speech band while the voice speaks
OWN_MUSIC_DUCK = 6.0                   # own scene music (music01.py): broadband dip while the voice speaks (as in video 02)
PROTECT_LU = 6.5                       # safety net: voice >= this many LU above SFX + music (speech band, 400 ms) on every spoken word
PROTECT_MAX = 10.0                     # ...by dipping SFX + music up to this many dB around the word
SCENES = [("1 hook", 0, "alphaStep"), ("2 alpha", "alphaStep", "zStep"), ("3 gen z", "zStep", "mStep"), ("4 millennial", "mStep", "bank"),
          ("5 boomer", "bank", "yearCard"), ("6 year later", "yearCard", "who"), ("7 twist", "who", "end")]


def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


# ================================================================ voice + sidechain key
def read_any(path):
    """PCM / extensible / float wav -> (channels, n) float64 in [-1, 1], sr (scipy reads WAVE_FORMAT_EXTENSIBLE)"""
    try:
        return read_wav(path)
    except Exception:  # noqa
        from scipy.io import wavfile
        sr, x = wavfile.read(path)
        if x.dtype.kind == "i":
            x = x.astype(np.float64) / float(np.iinfo(x.dtype).max + 1)
        elif x.dtype.kind == "u":
            x = (x.astype(np.float64) - 128) / 128.0
        else:
            x = x.astype(np.float64)
        return (x[None, :] if x.ndim == 1 else x.T), sr


def load_voice():
    x, sr = read_any(VOICE)
    assert sr == SR, sr
    v = x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return out


def voice_activity(v, att=0.012, rel=0.32, hold=0.09, look=0.025, knee=12.0, below=30.0):
    """0..1 sidechain key from the voice audio: soft-knee gate on a 20 ms RMS, hold, attack/release, slight look-ahead"""
    hop = ns(0.005)
    pw = ndimage.uniform_filter1d(v ** 2, ns(0.02))[::hop]
    db = 10 * np.log10(pw + 1e-12)
    ref = np.percentile(db[db > -80], 95)
    a = np.clip((db - (ref - below)) / knee, 0, 1)
    a = ndimage.maximum_filter1d(a, int(hold / 0.005) * 2 + 1)
    ka, kr = 1 - np.exp(-0.005 / att), 1 - np.exp(-0.005 / rel)
    e, out = 0.0, np.empty_like(a)
    for i, x in enumerate(a):
        e += (x - e) * (ka if x > e else kr)
        out[i] = e
    sh = int(look / 0.005)
    out = np.concatenate([out[sh:], np.full(sh, out[-1])])
    return np.interp(np.arange(N), np.arange(len(out)) * hop, out)


def duck(x, act, broad_db, pres_db, f0=2200.0, oct_w=0.95, nper=2048):
    """time-varying gain: -broad_db * act everywhere, plus -pres_db * act in a bell around f0 (speech presence)"""
    x = st(x)
    if pres_db <= 0:
        return x * dbg(-broad_db * act)[None, :]
    hop = nper // 4
    f, t, Z = signal.stft(x.astype(np.float32), fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary="zeros", padded=True)
    a = np.interp(t, np.arange(N) / SR, act).astype(np.float32)
    band = np.exp(-0.5 * (np.log2(np.maximum(f, 20) / f0) / oct_w) ** 2).astype(np.float32)
    g = 10 ** (-(broad_db + pres_db * band[:, None]) * a[None, :] / 20)
    _, y = signal.istft(Z * g[None, :, :], fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary=True)
    y = y[:, :N].astype(np.float64)
    if y.shape[1] < N:
        y = np.pad(y, ((0, 0), (0, N - y.shape[1])))
    return y


def sband(x):
    return bp(x, *sfx01.SPEECH_BAND, 2)


def protect(bed, Mvb, vmask, fixed=None, req=PROTECT_LU, mx=PROTECT_MAX, passes=3):
    """dip `bed` wherever the voice is < req LU above (bed + fixed) in the speech band on a spoken word"""
    total = np.zeros(len(Mvb))
    fx = 0.0 if fixed is None else fixed
    for _ in range(passes):
        Mb = momentary(sband(fx + bed * dbg(np.interp(np.arange(N), np.arange(len(total)) * ns(0.01) + ns(0.2), total))[None, :]))
        need = np.where(vmask & (Mb > -70), req - (Mvb - Mb[: len(Mvb)]), 0.0)
        if need.max() <= 0.05:
            break
        total = np.maximum(total - np.clip(need, 0, None), -mx)
    d = ndimage.minimum_filter1d(total, 41)                     # a window's dip covers its whole 400 ms
    d = ndimage.uniform_filter1d(d, 7)                          # ~70 ms ramps
    g = np.interp(np.arange(N), np.arange(len(d)) * ns(0.01) + ns(0.2), d)
    return bed * dbg(g)[None, :], g


def word_margins(v, bed, words, vI):
    Mv, Mb = momentary(sband(v)), momentary(sband(bed))
    Mf = momentary(v)
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    out = []
    for w in words:
        k = (tc >= float(w["start"])) & (tc <= float(w["end"])) & (Mf > vI - 12) & (Mb > -70)
        if k.any():
            out.append((float(np.min(Mv[k] - Mb[k])), w["w"], float(w["start"])))
    return sorted(out)


# ================================================================ music (optional, later)
def load_music(path, offset=0.0, fade_in=0.0, fade_out=0.6):
    """any audio file -> 48 kHz stereo (via ffmpeg), placed at `offset` s (negative = skip into the track), cut to the video"""
    os.makedirs(CACHE, exist_ok=True)
    st_ = os.stat(path)
    tmp = os.path.join(CACHE, f"music_{zlib.crc32(f'{os.path.abspath(path)}|{st_.st_size}|{int(st_.st_mtime)}'.encode()):08x}.wav")
    if not os.path.exists(tmp):
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", path, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le", tmp], check=True)
    x, sr = read_any(tmp)
    x = st(x)
    out = np.zeros((2, N))
    k = ns(offset)
    if k >= 0:
        m = min(N - k, x.shape[1])
        out[:, k:k + m] = x[:, :m]
    else:
        m = min(N, x.shape[1] + k)
        out[:, :m] = x[:, -k:-k + m]
    return fades(out, fade_in, fade_out)


# ================================================================ limiter (from the template kit)
def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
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
    return x * g3[None, :], g3


# ================================================================ measuring
def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


def scene_table(v, bed, words):
    Mv, Mb = momentary(v), momentary(bed)
    Mvs, Mbs = momentary(sband(v)), momentary(sband(bed))
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    speak = np.zeros(len(tc), bool)
    for w in words:
        speak |= (tc >= float(w["start"]) + 0.03) & (tc <= float(w["end"]) - 0.03)
    speak &= Mv > lufs(v) - 10
    rows = []
    for name, a, b in SCENES:
        ta = 0.0 if a == 0 else B[a] / FPS
        tb = B[b] / FPS
        seg = slice(ns(ta), ns(tb))
        Lv, Lb = lufs(v[:, seg]), lufs(bed[:, seg])
        k = speak & (tc >= ta) & (tc < tb) & np.isfinite(Mb) & (Mb > -70)
        med = float(np.median(Mv[k] - Mb[k])) if k.sum() > 5 else float("nan")
        p10 = float(np.percentile(Mv[k] - Mb[k], 10)) if k.sum() > 5 else float("nan")
        ks = k & (Mbs > -70)
        p10s = float(np.percentile(Mvs[ks] - Mbs[ks], 10)) if ks.sum() > 5 else float("nan")
        mins = float(np.min(Mvs[ks] - Mbs[ks])) if ks.sum() > 5 else float("nan")
        rows.append((name, ta, tb, Lv, Lb, Lv - Lb, med, p10, p10s, mins))
    return rows


def ffmpeg_report(path):
    out = {}
    try:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True, timeout=300)
        txt = r.stderr
        i = txt.rfind("Summary:")
        lines = []
        for line in txt[i:].splitlines():
            if line.strip():
                lines.append(line.rstrip())
            if line.strip().startswith("Peak:"):
                break
        out["ebur128"] = "\n".join(lines)
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=summary", "-f", "null", "-"],
                           capture_output=True, text=True, timeout=300)
        txt = r.stderr
        i = txt.find("Input Integrated")
        out["loudnorm"] = "\n".join(l.rstrip() for l in txt[i:].splitlines()[:5]) if i >= 0 else txt[-600:]
    except Exception as e:  # noqa
        out["error"] = f"ffmpeg check failed: {e}"
    return out


# ================================================================ main
def main():
    ap = argparse.ArgumentParser(description="Video 01 mix: voice + SFX (+ music)")
    ap.add_argument("--music", help="music file (wav/mp3/...) to add, ducked under the voice")
    ap.add_argument("--music-lu", type=float, default=-13.0, help="music integrated loudness vs the voice, after ducking (LU)")
    ap.add_argument("--music-duck", type=float, default=8.0, help="music dip while the voice speaks (dB)")
    ap.add_argument("--music-offset", type=float, default=0.0, help="music start in the video (s); negative skips into the track")
    ap.add_argument("--music-fade", type=float, default=0.6, help="music fade-out at the end (s)")
    ap.add_argument("--sfx-db", type=float, default=0.0, help="global SFX trim (dB)")
    ap.add_argument("--target", type=float, default=TARGET_LUFS)
    ap.add_argument("--stems", action="store_true", help="also write stem_voice.wav (and stem_music.wav) at mix gain")
    ap.add_argument("--fresh", action="store_true", help="ignore the SFX cache")
    ap.add_argument("--out", default=AUD, help="output folder (default videos/01-million/audio)")
    ap.add_argument("--no-own-music", action="store_true", help="leave out our own scene music (music01.py)")
    ap.add_argument("--own-music-db", type=float, default=0.0, help="global trim of our own music (dB)")
    ap.add_argument("--own-music-duck", type=float, default=OWN_MUSIC_DUCK, help="own music dip while the voice speaks (dB)")
    ap.add_argument("--cues", default="cues01_v5.md", help="cue sheet file name in --out")
    a = ap.parse_args()
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    t0 = time.time()
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(a.out, exist_ok=True)
    log(f"video {BT.TOTAL} frames = {DUR:.3f} s, {len(BT.tl.words)} words; voice {VOICE}")

    v1 = load_voice()
    v = st(v1)
    v_ref = integrated(v)
    log(f"voice {v_ref:.2f} LUFS (as stereo), TP {true_peak(v):.2f} dBTP")
    act = voice_activity(v1)

    # ---------------- sfx (cached)
    Mv = momentary(v)
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    vmask = np.zeros(len(Mv), bool)
    for w in BT.tl.words:
        vmask |= (tc >= float(w["start"])) & (tc <= float(w["end"]))
    vmask &= Mv > v_ref - 12
    vs = os.stat(VOICE)
    key = f"sfx_{sfx01.source_hash()}_{zlib.crc32(f'{vs.st_size}|{int(vs.st_mtime)}|{v_ref:.3f}'.encode()):08x}"
    cp = os.path.join(CACHE, key + ".npz")
    if os.path.exists(cp) and not a.fresh:
        z = np.load(cp)
        buses = {"main": z["main"].astype(np.float64), "hits": z["hits"].astype(np.float64)}
        meta = json.load(open(os.path.join(CACHE, key + ".json"), encoding="utf-8"))
        C = sfx01.cues()
        C = [sfx01.Cue((0.0, "shots"), f"bed_{k}", f"ambience bed '{k}' on its shots", None, lvl, kind="bed", room=room, send=snd)
             for k, (g_, lvl, room, snd) in sfx01.BEDS.items() if f"bed_{k}" in meta["beds"]] + C
        ev = [c for c in C if c.kind == "event"]
        for c, (tr, ms) in zip(ev, meta["events"]):
            c.trim, c.measured = tr, ms
        for c in C:
            if c.kind == "bed":
                c.trim, c.measured = 0.0, c.lvl
        log("sfx cache hit", key)
    else:
        buses, C = sfx01.render(v_ref, log, momentary(sband(v)), vmask)
        for f in os.listdir(CACHE):
            if f.startswith("sfx_"):
                os.remove(os.path.join(CACHE, f))
        np.savez(cp, main=buses["main"].astype(np.float32), hits=buses["hits"].astype(np.float32))
        meta = {"beds": [c.name for c in C if c.kind == "bed"], "events": [(c.trim, c.measured) for c in C if c.kind == "event"]}
        json.dump(meta, open(os.path.join(CACHE, key + ".json"), "w", encoding="utf-8"))
        log("sfx rendered + cached")
    s_dry = (buses["main"] + buses["hits"]) * dbg(a.sfx_db)
    s = sum(duck(buses[k], act, *SFX_DUCK[k]) for k in buses) * dbg(a.sfx_db)
    log(f"sfx {lufs(s_dry):.2f} LUFS dry -> {lufs(s):.2f} LUFS ducked")

    # ---------------- own scene music (music01.py, cached)
    m = np.zeros((2, N))
    parts = []
    m_own_dry = np.zeros((2, N))
    if not a.no_own_music:
        mkey = f"music01_{music01.source_hash()}_{zlib.crc32(f'{vs.st_size}|{int(vs.st_mtime)}|{v_ref:.3f}'.encode()):08x}"
        mp = os.path.join(CACHE, mkey + ".npz")
        if os.path.exists(mp) and not a.fresh:
            m_own_dry = np.load(mp)["music"].astype(np.float64)
            parts = json.load(open(os.path.join(CACHE, mkey + ".json"), encoding="utf-8"))
            log("music cache hit", mkey)
        else:
            m_own_dry, P = music01.render(v_ref, log)
            parts = [dict(name=p.name, f0=p.f0, f1=p.f1, level=p.level, mode=p.mode, desc=p.desc) for p in P]
            for f in os.listdir(CACHE):
                if f.startswith("music01_"):
                    os.remove(os.path.join(CACHE, f))
            np.savez(mp, music=m_own_dry.astype(np.float32))
            json.dump(parts, open(os.path.join(CACHE, mkey + ".json"), "w", encoding="utf-8"))
        m_own_dry = m_own_dry * dbg(a.own_music_db)
        m = duck(m_own_dry, act, a.own_music_duck, MUSIC_PRES_DB)
        log(f"own music: {lufs(m_own_dry):.2f} LUFS dry -> {lufs(m):.2f} ducked ({len(parts)} parts)")
    if a.music:
        m_raw = load_music(a.music, a.music_offset, 0.0, a.music_fade)
        m_d = duck(m_raw, act, a.music_duck, MUSIC_PRES_DB)
        Lm = lufs(m_d)
        m = m + (m_d * dbg(v_ref + a.music_lu - Lm) if Lm > -98 else m_d)
        log(f"music {a.music}: {lufs(m_raw):.2f} LUFS raw -> {lufs(m):.2f} LUFS ducked + levelled ({a.music_lu:+.1f} LU vs voice)")

    # ---------------- safety net: voice on top of SFX + music on every word (speech band)
    Mvb = momentary(sband(v))
    s, gp = protect(s, Mvb, vmask)                             # SFX first (same with or without music)
    log(f"protect sfx: dips on {(gp < -0.5).mean() * 100:.1f} % of the time, max {-gp.min():.1f} dB")
    gpm = np.zeros(1)
    if a.music or parts:
        m, gpm = protect(m, Mvb, vmask, fixed=s, mx=PROTECT_MAX + 4)   # then only the music gives way
        log(f"protect music: dips on {(gpm < -0.5).mean() * 100:.1f} % of the time, max {-gpm.min():.1f} dB")

    # ---------------- master
    mix0 = v + s + m
    G = a.target - lufs(mix0)
    for it in range(6):
        y, g3 = limiter(mix0 * dbg(G))
        L = lufs(y)
        log(f"master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, TP {true_peak(y):.2f} dBTP, max GR {-20 * np.log10(g3.min()):.2f} dB")
        if abs(L - a.target) < 0.02:
            break
        G += a.target - L
    y = fades(y, 0.002, 0.004)
    assert y.shape == (2, N)
    gv, gs, gm = v * dbg(G), s * dbg(G), m * dbg(G)
    write_wav(os.path.join(a.out, "mix.wav"), y)
    write_wav(os.path.join(a.out, "sfx.wav"), gs)
    if a.stems:
        write_wav(os.path.join(a.out, "stem_voice.wav"), gv)
    has_m = bool(a.music or parts)
    if has_m:
        write_wav(os.path.join(a.out, "stem_music.wav"), gm)
    if parts:
        write_wav(os.path.join(a.out, "music.wav"), m_own_dry)
    log("wrote mix.wav + sfx.wav" + (" + stem_music.wav" if has_m else "") + (" + music.wav (own, dry)" if parts else ""))

    # ---------------- measure
    I, TP, LRA = lufs(y), true_peak(y), lra(y)
    Mmax, Smax = float(np.max(momentary(y))), float(np.max(short_term(y)))
    grdb = -20 * np.log10(g3)
    mono = st(y.mean(0))
    mono_s = st(gs.mean(0))
    corr = float(np.corrcoef(gs[0], gs[1])[0, 1])
    stats = dict(I=I, TP=TP, LRA=LRA, Mmax=Mmax, Smax=Smax, G=G, gr_max=float(grdb.max()), gr_pct=float((grdb > 0.1).mean() * 100),
                 voice=lufs(gv), sfx=lufs(gs), sfx_dry=lufs(s_dry * dbg(G)), music=lufs(gm) if has_m else None,
                 mono_delta=lufs(mono) - I, sfx_mono_delta=lufs(mono_s) - lufs(gs), sfx_corr=corr, tail=float(np.abs(y[:, -ns(0.05):]).max()))
    rows = scene_table(gv, gs + gm, BT.tl.words)
    wm = word_margins(gv, gs + gm, BT.tl.words, stats["voice"])
    stats["words_min"], stats["words_under"], stats["words_n"] = wm[0][0], sum(1 for x in wm if x[0] < PROTECT_LU - 0.5), len(wm)
    stats["protect_pct"], stats["protect_max"] = float((gp < -0.5).mean() * 100), float(-gp.min())
    stats["protect_m_pct"], stats["protect_m_max"] = float((gpm < -0.5).mean() * 100), float(-gpm.min())
    stats["words"] = wm
    log("tightest words (speech-band margin LU): " + ", ".join(f"{w} {t:.2f}s {d:.1f}" for d, w, t in wm[:6]))
    ff = ffmpeg_report(os.path.join(a.out, "mix.wav"))
    log(f"MIX: I {I:.2f} LUFS, TP {TP:.2f} dBTP, LRA {LRA:.1f} LU, Mmax {Mmax:.1f}, Smax {Smax:.1f}; voice {stats['voice']:.1f}, "
        f"sfx {stats['sfx']:.1f} (dry {stats['sfx_dry']:.1f})" + (f", music {stats['music']:.1f}" if has_m else ""))
    log(f"mono fold: mix {stats['mono_delta']:+.2f} dB, sfx {stats['sfx_mono_delta']:+.2f} dB (L/R corr {corr:.2f}); limiter max GR {stats['gr_max']:.2f} dB")
    for r in rows:
        log(f"{r[0]:<14} {r[1]:6.2f}-{r[2]:6.2f}  voice {r[3]:6.1f}  bed {r[4]:6.1f}  margin {r[5]:5.1f}  speech median {r[6]:5.1f}  p10 {r[7]:5.1f}  speech-band p10 {r[8]:5.1f} min {r[9]:5.1f}")
    print(ff.get("ebur128", ""))
    print(ff.get("loudnorm", ""))
    write_cues(C, stats, rows, ff, v_ref + G, a, parts)
    log(f"done in {time.time() - t0:.0f} s")


def write_cues(C, S, rows, ff, vI, a, parts=()):
    L = []
    w = L.append
    has_m = S["music"] is not None
    w("# Video 01 \"Every Generation Gets $1,000,000\": sound cue sheet (v5, detail pass)")
    w("")
    w("Generated by `tools/audio/mix01.py` (do not edit by hand: change `tools/audio/sfx01.py` / `sfx01b.py` / `music01.py` and re-run). "
      "All SFX and music are synthesized in numpy/scipy (`sfx01_gen.py`, `sfx01b.py`, `sfx02_gen.py`, `sfx_gen.py`, `music01.py`, `music02.py`, "
      "`instruments.py`, `dsp.py`), no samples, no real songs. Voice = `voice/voice.wav`, gain only (untouched).")
    w("")
    w("v5 (2026-11-29, owner: small sound details make a big difference): every visible action has its sound (coins appearing, raining, "
      "bursting, rolling up and draining away; the RV approach, brake squeal, air brake and settle), every location has a living bed "
      "(raised 4-6 LU and given foreground detail: birds, pigeons, traffic, lobby murmur and clocks, mower, surf and gulls), and the "
      "energetic moments have short original beats (game tune, meme video, win + livestream, course jingle, RV radio). "
      "Column v5 in the event table: new / raised; the v4 sheet is in `audio/v4/cues01.md`.")
    w("")
    w("## How to re-run")
    w("```bash")
    w("source tools/env.sh")
    w("python tools/audio/beats01.py --shots          # beat table from words.json + timeline.ts (check the anchors)")
    w("python tools/audio/mix01.py                    # SFX + own music + mix -> videos/01-million/audio/{mix,sfx,music,stem_music}.wav + this file")
    w("python tools/audio/mix01.py --no-own-music     # v4-style: voice + SFX only")
    w("python tools/audio/mix01.py --music music.wav  # + outside music on top, ducked under the voice (--music-lu -13 --music-duck 8 --music-offset 0)")
    w("```")
    w("New voice take: replace `voice/voice.wav` + `voice/words.json` and re-run `mix01.py`; every cue and music part follows its word anchor. "
      "New anchors in `app/src/videos/gen01/timeline.ts` (object `B`), shots in `Gen01.tsx` + `*Shots.tsx` and simple timing consts "
      "(SHRED_AT, rvIn, rvStop...) are parsed automatically.")
    w("")
    w("## Files (`videos/01-million/audio/`)")
    w("| file | content |")
    w("|---|---|")
    w(f"| `mix.wav` | final mix: voice + SFX{' + music' if has_m else ''}, 48 kHz, stereo, 24-bit, {N:,} samples = {DUR:.3f} s ({BT.TOTAL} frames) |")
    w("| `sfx.wav` | SFX stem, ducked, at mix gain |")
    if has_m:
        w("| `stem_music.wav` | music stem, ducked, at mix gain (voice.wav x mix gain + sfx.wav + stem_music.wav = mix before the limiter) |")
    if parts:
        w("| `music.wav` | our own music, dry (before ducking, before mix gain) |")
    w("| `v4/` | the v4 mix, SFX stem and cue sheet |")
    w("| `_cache/` | cached SFX / music renders (safe to delete) |")
    w("")
    w("## Loudness")
    w(f"- Own BS.1770-4 meter: integrated **{S['I']:.1f} LUFS**, true peak **{S['TP']:.1f} dBTP**, LRA {S['LRA']:.1f} LU, "
      f"max momentary {S['Mmax']:.1f} LUFS, max short-term {S['Smax']:.1f} LUFS")
    w(f"- Stems at mix gain: voice {S['voice']:.1f} LUFS, SFX {S['sfx']:.1f} LUFS (before ducking {S['sfx_dry']:.1f})"
      + (f", music {S['music']:.1f} LUFS" if has_m else "") + f"; mix gain {S['G']:+.2f} dB on every stem")
    w(f"- Limiter (4x oversampled look-ahead, ceiling {CEIL_DBTP} dBTP): max gain reduction {S['gr_max']:.2f} dB, active on {S['gr_pct']:.2f} % of samples")
    w(f"- **Voice on top**, speech band ({sfx01.SPEECH_BAND[0]:.0f}-{sfx01.SPEECH_BAND[1]:.0f} Hz, 400 ms windows on each spoken word): tightest word "
      f"**{S['words_min']:.1f} LU** above SFX{' + music' if has_m else ''}; {S['words_under']} of {S['words_n']} words under {PROTECT_LU - 0.5:.1f} LU. "
      f"Safety-net dip (target {PROTECT_LU:.1f} LU): SFX {S['protect_pct']:.1f} % of the time (deepest {S['protect_max']:.1f} dB)"
      + (f", music {S['protect_m_pct']:.1f} % (deepest {S['protect_m_max']:.1f} dB)" if has_m else ""))
    w("- Tightest words (speech-band margin LU): " + ", ".join(f"{wd} {t:.2f} s {d:.1f}" for d, wd, t in S["words"][:8]))
    w(f"- Mono fold-down: mix {S['mono_delta']:+.2f} dB, SFX stem {S['sfx_mono_delta']:+.2f} dB (L/R correlation {S['sfx_corr']:.2f})")
    w("- Ducking under the voice (key = the voice audio, 12 ms attack / 320 ms release): SFX main bus "
      f"-{SFX_DUCK['main'][0]} dB + -{SFX_DUCK['main'][1]} dB in the 0.9-5 kHz speech band, hits bus -{SFX_DUCK['hits'][0]} / -{SFX_DUCK['hits'][1]} dB"
      + (f"; own music -{a.own_music_duck} dB + -{MUSIC_PRES_DB} dB speech band" if parts else "")
      + (f"; outside music -{a.music_duck} dB, level {a.music_lu:+.1f} LU vs voice" if a.music else ""))
    w("")
    w("ffmpeg cross-check (`ebur128=peak=true`, `loudnorm` analysis):")
    w("```")
    w(ff.get("ebur128", ff.get("error", "")))
    w(ff.get("loudnorm", ""))
    w("```")
    w("")
    w("## Voice on top, per scene (LUFS at mix gain)")
    w("bed = SFX + music. margin = voice - bed (integrated). speech median / p10 = median and 10th percentile of the 400 ms momentary "
      "margin over windows centred on spoken words (full band, so sub-heavy impacts count); speech-band p10 / min = the same margin "
      f"measured in {sfx01.SPEECH_BAND[0]:.0f}-{sfx01.SPEECH_BAND[1]:.0f} Hz, where words get masked.")
    w("")
    w("| scene | time s | voice | bed | margin LU | speech median LU | speech p10 LU | speech-band p10 LU | speech-band min LU |")
    w("|---|---|---|---|---|---|---|---|---|")
    for r in rows:
        w(f"| {r[0]} | {r[1]:.2f}-{r[2]:.2f} | {r[3]:.1f} | {r[4]:.1f} | {r[5]:.1f} | {r[6]:.1f} | {r[7]:.1f} | {r[8]:.1f} | {r[9]:.1f} |")
    w("")
    if parts:
        w("## Music (ours, `music01.py`; level = LU vs the voice before ducking: integrated, or max momentary for 'mom')")
        w("| part | frames | s | level LU | what |")
        w("|---|---|---|---|---|")
        for p in parts:
            w(f"| {p['name']} | {p['f0']}-{p['f1']} | {p['f0'] / FPS:.2f}-{p['f1'] / FPS:.2f} | {p['level']:+.0f} ({p['mode']}) | {p['desc']} |")
        w("")
    w("## Beats (from `timeline.ts`, 30 fps)")
    w("| beat | frame | s | anchor |")
    w("|---|---|---|---|")
    for k, f in B.items():
        w(f"| {k} | {f} | {'' if k == 'spinDur' else f'{f / FPS:.3f}'} | `{BT.anchors[k]}` |")
    w("")
    w("## Ambience beds (one per location, equal-power swaps on the cuts; the plaza bed loops seamlessly end -> start)")
    w("| bed | shots | level LU vs voice (integrated, before ducking) | v4 level | what you hear | room |")
    w("|---|---|---|---|---|---|")
    segs = sfx01.loc_segments()
    what = {"plaza": "breeze, far town hum, distant traffic passing, sparrows (two flocks), a blackbird, pigeons cooing, wing flaps",
            "phone": "the plaza bed low-passed (we look at the screen)", "game": "breeze, the block crowd's 'ooh' hum, other players' 8-bit blips",
            "game_empty": "wind, a few far birds", "stream": "room tone, ring-light / mains hum, PC fan", "suburb": "breeze, lots of birds, a far lawnmower",
            "bank": "marble hall air, heels, quiet lobby murmur, two wall clocks ticking, a stamp now and then",
            "empty_room": "room tone, birds and a passing car outside (through the window)", "florida": "surf, breeze, palm rustle, gulls"}
    for k, (g_, lvl, room, snd) in sfx01.BEDS.items():
        spans = ", ".join(f"{sa}-{sb}" for loc, sa, sb, _ in segs if loc == k)
        v4 = sfx01.BEDS_V4.get(k, (None, float("nan")))[1]
        if spans:
            w(f"| {k} | {spans} | {lvl:+.0f} | {v4:+.0f} | {what.get(k, '')} | {room or '-'}{f' (send {snd})' if room else ''} |")
    w("")
    w("## SFX events")
    w(f"Level = the event's max momentary loudness in LU vs the voice's integrated loudness, before ducking (voice in the mix = {vI:.1f} LUFS). "
      "auto trim = extra cut so the voice stays >= "
      f"{sfx01.TRIM_REQ['main']:+.0f} LU (main) / {sfx01.TRIM_REQ['hits']:+.1f} LU (hits) above the event on every spoken word it overlaps, before ducking. "
      "bus hits = ducked less (the big impacts). v5 = new in the detail pass / raised.")
    w("")
    w("| # | time s | frame | beat | cue | what | level LU | auto trim dB | bus | room | pan | v5 |")
    w("|---|---|---|---|---|---|---|---|---|---|---|---|")
    ev = sorted([c for c in C if c.kind == "event"], key=lambda c: (c.t, c.name))
    for i, c in enumerate(ev):
        tr = getattr(c, "trim", 0.0) or 0.0
        v5 = getattr(c, "v5", "")
        w(f"| {i + 1} | {c.t:.3f} | {c.t * FPS:.1f} | {c.beat} | {c.name} | {c.desc} | {c.lvl:+.0f} | {'' if tr > -0.05 else f'{tr:.1f}'} | {c.bus} | "
          f"{c.room or '-'} | {c.p:+.2f} | {f'**{v5}**' if v5 == 'new' else v5} |")
    w("")
    w("## Sync notes")
    w("- Cues follow the beats of `timeline.ts` plus the edit's own constants where they exist (parsed: "
      + ", ".join(f"{k} = {int(v)}" for k, v in BT.consts.items() if k in ("SHRED_AT", "rvIn", "rvStop", "mid")) + ").")
    w("- Music grids: game tune beat 12 frames with the downbeat on 'glorious'; meme beat 16 frames with kicks on the mascot's landings "
      "(coin + 8 + 16k, its 16-frame dance cycle); win/stream beat 16 frames from 'TEN'; lonely chip 15 frames on Alpha's dance taps; RV radio 12 frames.")
    w("- Re-render after any change to the voice, `timeline.ts` or the shot files: `python tools/audio/mix01.py` (about a minute).")
    w("")
    w("## Outside music later")
    w("Put the file anywhere (wav/mp3/flac) and run `python tools/audio/mix01.py --music <file>` (add `--no-own-music` to replace ours). It is "
      "converted to 48 kHz stereo, placed at `--music-offset` s, faded out over `--music-fade` s at the end, sidechain-ducked by the voice and "
      "levelled to `--music-lu` LU under the voice; the master is re-normalized to -14 LUFS / -1 dBTP.")
    open(os.path.join(a.out, a.cues), "w", encoding="utf-8").write("\n".join(L) + "\n")


if __name__ == "__main__":
    main()
