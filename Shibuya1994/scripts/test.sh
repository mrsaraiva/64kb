#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/shibuya1994'
for invalid in ['-1', '4320', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w * w * 9 // 4
    return raw

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 72 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    assert abs(sum(a) / len(a)) < 0.01, f"{mode}: excessive DC offset"
    assert max(map(abs, a[-960:])) < 0.01, f"{mode}: tail not silent ({max(map(abs, a[-960:]))})"
    return a

assert score("audio") != score("music")

# Sample all four acts and verify scene diversity and determinism.
shots = [240, 720, 1440, 1980, 2640, 3060, 3660, 4020]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
assert render(shots[2]) == frames[2]

# Strict NEC PC-9801 hardware check:
# Every pixel in Pixel Perfect mode must use strictly 12-bit RGB (16 levels/channel: 0,17,...,255)
# and at most 16 simultaneous colors per frame, including act boundaries & 12-bit stepped fades.
valid_12bit = {i * 17 for i in range(16)}
palette_check = list(zip(shots, frames)) + [
    (f, render(f)) for f in (12, 1072, 1088, 2272, 2288, 3352, 3368, 4270)
]
for idx, raw in palette_check:
    colors = set()
    for y in range(400):
        row_off = (160 + y) * 1280
        for x in range(640):
            pos = 4 * (row_off + 320 + x)
            b, g, r = raw[pos:pos+3]
            assert r in valid_12bit and g in valid_12bit and b in valid_12bit, (
                f"frame {idx}: non-12-bit RGB {(r, g, b)}"
            )
            colors.add((r, g, b))
    assert len(colors) <= 16, f"frame {idx}: exceeded 16 colors, got {len(colors)}"
    if idx in shots:
        assert len(colors) >= 10, f"frame {idx}: too few colors ({len(colors)})"

# Pixel Perfect must produce exactly the same native 640x400 image at 720p (1x) and 4K (5x).
def native(pixels, scale):
    w = 1280 if scale == 1 else 3840
    h = 720 if scale == 1 else 2160
    left = (w - 640 * scale) // 2
    top = (h - 400 * scale) // 2
    border = bytes([0, 0, 0, 255]) * w * top
    assert pixels[:len(border)] == pixels[-len(border):] == border
    pixels = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(400):
        start = (top + y * scale) * w
        row = pixels[start+left:start+w-left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

assert native(frames[0], 1) == native(render(240, True), 5)

# Clean fade-in / fade-out: frames 0 and 4319 must be pure black.
for t in (0, 4319):
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# CRT mode at 4K.
crt = subprocess.check_output([exe, '1440', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80

print("Shibuya 1994 stereo OPNA, 12-bit RGB, <=16 colors/frame, fades, integer scaling and CRT passed.")
PYTHON
