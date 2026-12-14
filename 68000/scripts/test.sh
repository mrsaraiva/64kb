#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/68000'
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
    assert max(map(abs, a[-960:])) < 0.01
    return a

assert score("audio") != score("music")

# Sample all four acts and verify scene diversity and determinism.
shots = [222, 660, 1440, 1920, 2580, 3000, 3660, 4050]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
    assert len(set(memoryview(a).cast('I')[::37])) > 16
assert render(shots[2]) == frames[2]

# Strict Mega Drive YM7101 VDP hardware check:
# Every pixel in Pixel Perfect mode must use strictly 9-bit RGB (8 levels/channel)
# and at most 61 simultaneous colors per frame (4x16 CRAM), including act boundaries & transitions.
valid_9bit = {0, 36, 73, 109, 146, 182, 219, 255}
palette_check = list(zip(shots, frames)) + [
    (f, render(f)) for f in (1085, 2160, 2165, 3245)
]
for idx, raw in palette_check:
    colors = set()
    for y in range(224):
        row_off = (24 + 3 * y) * 1280
        for x in range(320):
            pos = 4 * (row_off + 160 + 3 * x)
            b, g, r = raw[pos:pos+3]
            assert r in valid_9bit and g in valid_9bit and b in valid_9bit, (
                f"frame {idx}: non-9-bit RGB {(r, g, b)}"
            )
            colors.add((r, g, b))
    assert len(colors) <= 61, f"frame {idx}: exceeded 61 colors, got {len(colors)}"
    if idx in shots:
        assert len(colors) >= 12, f"frame {idx}: too few colors ({len(colors)})"

# Pixel Perfect must produce exactly the same native 320x224 image at 720p (3x) and 4K (9x).
def native(pixels, scale):
    w = 1280 if scale == 3 else 3840
    left = (w - 320 * scale) // 2
    top = (w * 9 // 16 - 224 * scale) // 2
    border = bytes([0, 0, 0, 255]) * w * top
    assert pixels[:len(border)] == pixels[-len(border):] == border
    pixels = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(224):
        start = (top + y * scale) * w
        row = pixels[start+left:start+w-left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

assert native(frames[0], 3) == native(render(222, True), 9)

# Clean fade-in / fade-out: frames 0 and 4319 must be pure black.
for t in (0, 4319):
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# CRT mode at 4K.
crt = subprocess.check_output([exe, '1440', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80

print("68000 stereo, 9-bit VDP palette, <=61 colors, transitions, fades, integer scaling and CRT passed.")
PYTHON
