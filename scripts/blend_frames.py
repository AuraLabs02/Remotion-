"""Blend sub-frames into finished frames, like a camera shutter.

Reads packets from stdin: uint32 frame, uint32 samples, uint32 bytes, image bytes.
Samples of one frame are averaged in linear light, converted back to sRGB with a
touch of dither (so dark gradients do not band) and saved as <out>/f00000.png.

Used by scripts/render-endscreen.mjs.
"""
import struct
import sys
from pathlib import Path

import cv2
import numpy as np

cv2.setNumThreads(1)
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
stdin = sys.stdin.buffer

v = np.arange(256, dtype=np.float32) / 255
TO_LINEAR = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4).astype(np.float32)
# linear → sRGB through a table that is fine enough near black
N = 1 << 16
x = np.arange(N, dtype=np.float32) / (N - 1)
TO_SRGB = (np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055) * 255).astype(np.float32)

# one fixed blue-ish noise tile, shifted per frame: triangular noise of ±1 code value
rng = np.random.default_rng(7)
noise = rng.random((1200, 2100), np.float32) - rng.random((1200, 2100), np.float32)
noise = noise - cv2.GaussianBlur(noise, (0, 0), 1.1)
noise *= 0.5 / noise.std()

sums: dict[int, list] = {}


def finish(frame: int, acc: np.ndarray, n: int) -> None:
    lin = acc / n
    img = TO_SRGB[np.clip(lin * (N - 1) + 0.5, 0, N - 1).astype(np.uint16)]
    h, w = img.shape[:2]
    if h <= 1200 and w <= 2100:
        oy, ox = (frame * 37) % (1200 - h + 1), (frame * 61) % (2100 - w + 1)
        img = img + noise[oy : oy + h, ox : ox + w, None]
    img = np.clip(img + 0.5, 0, 255).astype(np.uint8)
    tmp = out / f".f{frame:05d}.png"
    cv2.imwrite(str(tmp), img, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    tmp.rename(out / f"f{frame:05d}.png")


while True:
    head = stdin.read(12)
    if len(head) < 12:
        break
    frame, samples, size = struct.unpack("<III", head)
    data = stdin.read(size)
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        sys.exit(f"could not decode a sample of frame {frame}")
    lin = cv2.LUT(img, TO_LINEAR)
    entry = sums.get(frame)
    if entry is None:
        entry = sums[frame] = [np.zeros(lin.shape, np.float32), 0]
    cv2.accumulate(lin, entry[0])
    entry[1] += 1
    if entry[1] == samples:
        finish(frame, entry[0], samples)
        del sums[frame]

if sums:
    sys.exit(f"incomplete frames: {sorted(sums)[:5]}")
