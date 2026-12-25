"""Paint the orange studio backdrop for the end screen.

Light is computed in floating point and dithered on the way to 8 bits, so the
long gradients stay perfectly smooth (CSS gradients band).

    python3 scripts/make_stage.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1920, 1080
OUT = Path(__file__).resolve().parent.parent / "public/endscreen"
OUT.mkdir(parents=True, exist_ok=True)

# brand ramp, shadow → light (the logo's own orange sits in the middle)
RAMP = ["#8f1a00", "#bb2800", "#e23a02", "#f64d05", "#ff6a1e", "#ff8a45", "#ffa869"]


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    return np.where(c <= 0.0031308, 12.92 * c, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)


M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])


def to_oklab(rgb):
    return np.cbrt(srgb_to_lin(rgb) @ M1.T) @ M2.T


def from_oklab(lab):
    return lin_to_srgb((lab @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)


stops = to_oklab(np.array([[int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)] for h in RAMP]))


def colour(level):
    """Smooth (monotone cubic) walk along the ramp in a perceptual colour space."""
    from scipy.interpolate import PchipInterpolator

    x = np.linspace(0, 1, len(stops))
    return np.stack([PchipInterpolator(x, stops[:, i])(np.clip(level, 0, 1)) for i in range(3)], -1)


yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
u, v = (xx + 0.5) / W, (yy + 0.5) / H
a = W / H


def light(cx, cy, size, soft=2.0):
    """Large soft source: inverse-square-ish falloff with no visible edge."""
    d2 = ((u - cx) * a) ** 2 + (v - cy) ** 2
    return 1 / (1 + d2 / size**2) ** soft


def save(name, level):
    rng = np.random.default_rng(3)
    noise = rng.random((H, W, 1)) - rng.random((H, W, 1))
    img = np.clip(from_oklab(colour(level)), 0, 1) * 255
    Image.fromarray(np.clip(img + noise * 0.9 + 0.5, 0, 255).astype(np.uint8)).save(OUT / name, optimize=True)
    print(name, img.reshape(-1, 3).min(0).round(), img.reshape(-1, 3).max(0).round())


key = light(0.20, -0.12, 0.78, 1.5)
fill = light(0.95, 0.30, 0.9, 1.6)
shade = light(1.02, 1.18, 0.72, 1.4)
base = 0.215 + 0.50 * key + 0.12 * fill - 0.235 * shade
save("stage.png", base)
# the same set with the lamp turned up, for the little swell after a click
save("stage-lit.png", base + 0.20 * light(0.5, 0.46, 0.75, 1.2) + 0.03)
