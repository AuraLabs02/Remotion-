"""Sound design for the end screen. Effects only, no music.

Two sources, one room:
  * air that is generated from the film's own movement curves, so every swell
    follows the picture exactly (out/.cache/endscreen-cues.json);
  * recorded and designed effects from the SFX Kit by Wyzowl (CC0) in public/sfx.
All pitched sounds sit in C major.

    npm run audio:endscreen      →  public/audio/endscreen-mix.wav
"""
import json
import wave
from pathlib import Path

import numpy as np
from scipy.signal import fftconvolve, istft, lfilter, resample_poly, stft

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
CUE = json.loads((ROOT / "out/.cache/endscreen-cues.json").read_text())
TL, RATE, SECONDS = CUE["TL"], CUE["rate"], CUE["seconds"]
N = int(SECONDS * SR)
rng = np.random.default_rng(11)


def db(x: float) -> float:
    return 10 ** (x / 20)


# ── files ────────────────────────────────────────────────────────────
def read(name: str) -> np.ndarray:
    """Kit sound as float stereo at 48 kHz."""
    with wave.open(str(ROOT / f"public/sfx/{name}.wav")) as w:
        ch, width, sr, raw = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.readframes(w.getnframes())
    if width == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        a = np.where(v >= 1 << 23, v - (1 << 24), v) / (1 << 23)
    else:
        a = np.frombuffer(raw, "<i2") / 32768
    a = a.reshape(-1, ch).astype(np.float64)
    assert sr == SR, name
    return np.repeat(a, 2, 1) if ch == 1 else a


def write(path: Path, a: np.ndarray) -> None:
    dither = (rng.random(a.shape) - rng.random(a.shape)) / 32768
    v = np.clip((a + dither) * 32767, -32768, 32767).astype("<i2")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(v.tobytes())


# ── tools ────────────────────────────────────────────────────────────
def biquad(x, kind, f, q=0.707, gain=0.0):
    w = 2 * np.pi * f / SR
    c, s = np.cos(w), np.sin(w)
    al, A = s / (2 * q), 10 ** (gain / 40)
    if kind == "hp":
        b, a = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == "lp":
        b, a = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    else:  # high shelf
        r = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]
        a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def pan(a, p):
    """Equal-power balance, -1 left … 1 right."""
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    g = np.stack([np.cos(th), np.sin(th)], -1) * np.sqrt(2)
    return a * g


def room(seconds, size, dark):
    """Impulse response of a soft, warm room (no metallic ring)."""
    n = int(seconds * 1.4 * SR)
    t = np.arange(n) / SR
    f, tt, Z = stft(rng.standard_normal((2, n)), SR, nperseg=1024)
    rt = seconds / (1 + (f / dark) ** 1.1)
    Z *= 10 ** (-3 * tt[None, None, :] / rt[None, :, None])
    _, ir = istft(Z, SR, nperseg=1024)
    ir = ir[:, :n].T
    ir *= np.minimum(1, t / size)[:, None]  # soft build-up instead of a slap
    ir = biquad(ir, "hp", 180)
    mid = ir.mean(1, keepdims=True)
    ir = mid + 0.25 * (ir - mid)  # pitched tails stay in the middle and survive mono
    H = np.abs(np.fft.rfft(ir, 1 << 19, axis=0)) ** 2
    f = np.fft.rfftfreq(1 << 19, 1 / SR)
    return ir / np.sqrt(H[(f > 250) & (f < 1500)].mean())  # unity gain where the notes live


ROOM, HALL = room(0.55, 0.012, 3800), room(1.9, 0.045, 2600)
dry, to_room, to_hall = (np.zeros((N + 4 * SR, 2)) for _ in range(3))


def put(a, t, gain=0.0, room_db=-14.0, hall_db=None):
    i = int(round(t * SR))
    if i < 0:
        a, i = a[-i:], 0
    a = a * db(gain)
    dry[i : i + len(a)] += a
    to_room[i : i + len(a)] += a * db(room_db)
    if hall_db is not None:
        to_hall[i : i + len(a)] += a * db(hall_db)


def kit(name, t, gain=0.0, sync=0.0, p=0.0, rate=1.0, hp=None, lp=None, fade=None, skip=0.0, cut=None, width=1.0, shelf=None, **send):
    """Place a kit sound so that its sync point lands exactly on t."""
    a = read(name)[int(skip * SR) : int(cut * SR) if cut else None]
    if skip:
        a[:240] *= np.linspace(0, 1, 240)[:, None]
        sync -= skip
    mid = a.mean(1, keepdims=True)
    a = mid + width * (a - mid)
    if shelf:
        a = biquad(a, "hs", shelf[0], gain=shelf[1])
    if rate != 1.0:
        up = int(round(1000 / rate))
        a = resample_poly(a, up, 1000, axis=0)
        sync /= rate
    if hp:
        a = biquad(a, "hp", hp)
    if lp:
        a = biquad(a, "lp", lp)
    k = min(len(a), int((fade or 0.012) * SR))
    a[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
    put(pan(a, p), t - sync, gain, **send)


def ring(t, gain, partials, rt, **send):
    """Lets a chime ring on: the same note and its octaves, decaying smoothly in the centre."""
    x = np.arange(int(rt * SR)) / SR
    a = sum(db(g) * np.sin(2 * np.pi * f * x) * 10 ** (-3 * x / (rt * k)) for f, g, k in partials)
    a *= np.minimum(1, x / 0.04)  # soft start, hidden under the chime
    put(np.repeat(a[:, None], 2, 1), t, gain, **send)


def curve(name, t0, t1):
    """Movement curve between two moments, normalised and smoothed, at audio rate."""
    v = np.abs(np.array(CUE[name], float))
    tt = np.arange(len(v)) / RATE
    v = np.where((tt >= t0) & (tt <= t1), v, 0)
    k = np.hanning(int(0.10 * RATE) | 1)
    v = np.convolve(v, k / k.sum(), "same")
    return np.interp(np.arange(N) / SR, tt, v / max(v.max(), 1e-9))


def air(env, gain, low=170, high=5200, tilt=0.75, p=None, width=1.0, room_db=-12.0, power=1.35):
    """Moving air. Loudness and brightness both follow the speed of the picture."""
    n = rng.standard_normal((2, N))
    mid = n.mean(0) * np.sqrt(2)
    n = mid[None] * (1 - width) + n * width
    f, tt, Z = stft(n, SR, nperseg=2048, noverlap=1536)
    e = np.interp(tt, np.arange(N) / SR, env)
    cut = low * (high / low) ** (e**0.9)
    ff = np.maximum(f, 20)[:, None]
    shape = (ff / 200) ** -tilt / (1 + (ff / cut[None]) ** 4) ** 0.5 * (ff**2 / (ff**2 + 110**2))
    Z *= shape[None] * (e**power)[None, None]
    _, a = istft(Z, SR, nperseg=2048, noverlap=1536)
    a = a[:, :N].T
    a /= np.abs(a).max() + 1e-9
    if p is not None:
        a = pan(a, np.interp(np.arange(N) / SR, *p))
    put(a, 0, gain, room_db=room_db)


# ── the score ────────────────────────────────────────────────────────
peak = lambda name, a, b: a + np.argmax(np.abs(np.array(CUE[name][int(a * RATE) : int(b * RATE)], float))) / RATE
side = lambda x: (x / 1920 * 2 - 1) * 0.45

# 1. a line sweeps in from the left and draws the logo; the sound travels with the pen
pen_t = np.arange(len(CUE["penX"])) / RATE
pen_pan = np.convolve(np.pad((np.array(CUE["penX"], float) / 1920 * 2 - 1) * 0.75, 12, "edge"), np.ones(25) / 25, "valid")
air(curve("pen", 0, TL["pen"] + TL["penDur"]), -29, low=500, high=6200, tilt=0.45, width=0.3, p=(pen_t, np.clip(pen_pan, -0.85, 0.85)), power=1.0)
for i, t in enumerate(TL["glyph"]):
    kit("click-hover-soft", t + 0.16, -15 + i, sync=0.007, p=(-0.18, 0.0, 0.18)[i], rate=(0.94, 1.0, 1.06)[i], room_db=-10)
logo_done = TL["glyph"][2] + TL["glyphDur"] * 0.8
kit("sting-minimal-short", logo_done, -7, sync=0.1, room_db=-14, hall_db=-13, fade=0.4)

# 2. the camera pulls back: the logo was the avatar of a whole channel
#    measured on the picture, visible movement peaks 0.12 s after the zoom speed and then
#    trails off while the orange set opens up; the swell has the same shape
LAG = 0.12
z = np.roll(curve("zoom", TL["pull"], TL["push"] - 0.02), int(LAG * SR))
air(np.maximum(z, 0.5 * curve("open", TL["pull"], TL["push"] - 0.02)), -23.5, low=120, high=4200, tilt=0.95)
kit("whoosh-slow-medium", peak("zoom", TL["pull"], TL["push"]) + LAG, -14.5, sync=0.438, rate=0.9, room_db=-16)
kit("impact-deep-soft", TL["pull"] + TL["pullDur"] * 0.72, -17, sync=0.010, lp=900, room_db=-18)

# 3. in to the header
t = peak("zoom", TL["push"], TL["subClick"])
air(curve("zoom", TL["push"], TL["subClick"] - 0.1), -23, low=150, high=4800, tilt=0.8)
kit("whoosh-medium-soft", t, -12, sync=0.229, rate=0.86, room_db=-15)
kit("click-hover-soft", TL["subHover"] + 0.05, -19, sync=0.007, p=side(CUE["x"]["sub"]))

# 4. Subscribe: press, colour, bell
t, p = TL["subClick"], side(CUE["x"]["sub"])
kit("click-mouse-medium", t, -7, sync=0.009, p=p * 0.6, room_db=-15)
kit("pop-medium-in", t + 0.07, -21, sync=0.011, p=p * 0.6, rate=0.9, room_db=-11)
kit("impact-light-soft", t + 0.03, -14, sync=0.012, p=p * 0.6, room_db=-16)
kit("tone-ding-mid", t + 0.34, -9.5, p=p - 0.05, room_db=-13, hall_db=-12, fade=0.35)
kit("tone-ding-high", t + 0.47, -13.5, p=p + 0.08, room_db=-13, hall_db=-11, fade=0.3)
kit("shimmer-short-soft", t + 0.40, -19, sync=0.012, room_db=-12, hall_db=-12)

# 5. Join: press, and the card reshapes around the button
t, p = TL["joinClick"], side(CUE["x"]["join"])
kit("click-hover-soft", TL["joinHover"] + 0.04, -19, sync=0.007, p=p)
kit("click-mouse-medium", t, -7, sync=0.009, p=p * 0.6, rate=0.97, room_db=-15)
t = peak("card", TL["sheet"], TL["confirm"])
air(curve("card", TL["sheet"], TL["sheet"] + 1.3), -24, low=140, high=4600, tilt=0.85, p=([TL["sheet"], TL["sheet"] + 1.1], [0.18, 0.0]))
kit("whoosh-slow-soft", t, -10, sync=0.452, rate=1.06, room_db=-15)
kit("foley-fabric-slide", t - 0.16, -17, sync=0.006, room_db=-12)
kit("impact-medium-soft", TL["sheet"] + 0.86, -17, sync=0.013, lp=1400, room_db=-14)

# 6. three perks, three rising notes
for i, t in enumerate(TL["perks"]):
    kit(f"tone-step-{i + 1}", t + 0.06, -9 + 0.5 * i, room_db=-12, hall_db=-15, fade=0.15)

# 7. Join confirmed: a warm, quiet “done”
t, p = TL["confirm"], side(CUE["x"]["confirm"])
kit("click-mouse-medium", t, -7, sync=0.009, p=p * 0.6, room_db=-15)
kit("impact-light-soft", t + 0.03, -13, sync=0.012, room_db=-16)
kit("notification-success-warm", t + 0.10, -9.5, room_db=-12, hall_db=-13, fade=0.3)
kit("notification-success-warm", t + 0.10, -11, rate=2.0, room_db=-12, hall_db=-13, fade=0.12)  # an octave up, so phones carry it too

# 8. one card becomes three, and the channel signs off
t = peak("card", TL["end"], TL["end"] + 2)
air(curve("card", TL["end"], TL["end"] + 1.4), -24, low=140, high=4400, tilt=0.85, p=([TL["end"], TL["end"] + 1.2], [0.0, -0.12]))
kit("whoosh-slow-medium", t, -14, sync=0.438, rate=0.97, room_db=-15)
for name, i in (("slotA", 0), ("slotB", 1)):
    ts = peak(name, TL["end"], TL["end"] + 2)
    kit("foley-card-slide", ts - 0.12, -18 + i, p=0.42, rate=(1.0, 0.95)[i], lp=7000, room_db=-12)
    kit("impact-light-soft", ts + 0.42, (-20, -14)[i], sync=0.012, p=0.4, rate=(1.0, 0.94)[i], room_db=-13)
kit("impact-deep-soft", TL["end"] + 1.0, -16, sync=0.010, lp=700, room_db=-18)
kit("sting-minimal-long", TL["end"] + 1.22, -7, sync=0.797, skip=0.775, cut=1.55, fade=0.25, width=0.3, shelf=(700, 9), room_db=-15, hall_db=-12)
ring(TL["end"] + 1.22, -35, ((261.63, 0, 1.0), (523.25, -5, 0.8), (1046.5, -13, 0.6)), rt=5.0, room_db=-14, hall_db=-14)

# 9. a light double tap while the end screen holds
kit("pop-small-in", TL["nudge"] + 0.22, -27, sync=0.01, p=-0.2, rate=0.9, room_db=-9)
kit("pop-small-in", TL["nudge"] + 0.54, -25, sync=0.01, p=-0.05, rate=1.0, room_db=-9)

# ── room, level, master ──────────────────────────────────────────────
wet = sum(np.stack([fftconvolve(bus[:, c], ir[:, c])[: len(dry)] for c in (0, 1)], -1) for bus, ir in ((to_room, ROOM), (to_hall, HALL)))
mix = biquad(dry + wet, "hp", 32)[:N]
tone = rng.standard_normal((2, N))
f, tt, Z = stft(tone, SR, nperseg=2048)
Z *= (np.maximum(f, 40) / 100)[None, :, None] ** -0.9
hush = istft(Z, SR, nperseg=2048)[1][:, :N].T
mix += hush / hush.std() * db(-76)  # room tone, so quiet moments are not digital silence


def lufs(a):
    """Integrated loudness, ITU-R BS.1770-4."""
    k = biquad(biquad(a, "hs", 1681.97, 0.7072, 4.0), "hp", 38.135, 0.5003)
    b, h = int(0.4 * SR), int(0.1 * SR)
    p = np.array([(k[i : i + b] ** 2).mean(0).sum() for i in range(0, len(k) - b, h)])
    L = -0.691 + 10 * np.log10(p + 1e-12)
    p = p[L > -70]
    g = -0.691 + 10 * np.log10(p.mean()) - 10
    return -0.691 + 10 * np.log10(p[-0.691 + 10 * np.log10(p) > g].mean())


def true_peak(a):
    return 20 * np.log10(np.abs(resample_poly(a, 4, 1, axis=0)).max())


def limit(a, ceiling):
    """Look-ahead limiter; only catches stray peaks."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d

    pk = maximum_filter1d(np.abs(a).max(1), int(0.006 * SR))
    g = np.minimum(1, ceiling / np.maximum(pk, 1e-9))
    return a * uniform_filter1d(g, int(0.006 * SR))[:, None]


TARGET = -20.5
mix *= db(TARGET - lufs(mix))
before = true_peak(mix)
mix = limit(mix, db(-2.6))
fade = np.ones(N)
k = int(1.2 * SR)
fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2
fade[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
mix *= fade[:, None]
write(ROOT / "public/audio/endscreen-mix.wav", mix)
print(f"loudness {lufs(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP (before limiter {before:.1f})")
