#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/65816'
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

assert score('audio') != score('music')

shots = [420, 900, 1620, 2880, 3840]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b and len(set(a[1::148])) > 14
assert render(shots[2]) == frames[2]

for t in [0, 4319]:
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# Strict SNES 15-bit BGR (5 bits per channel -> 32 exact hardware bit-replicated levels).
valid_5bit = {(k << 3) | (k >> 2) for k in range(32)}

# Pixel Perfect must produce the exact same 256x224 native image at 3x (720p) and 9x (4K).
def native(pixels, scale):
    w = 1280 * (scale // 3)
    left = (w - 256 * scale) // 2
    top = (w * 9 // 16 - 224 * scale) // 2
    assert not any(pixels[:w * top * 4:4])
    assert not any(pixels[-w * top * 4::4])
    mv = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(224):
        start = (top + y * scale) * w
        row = mv[start + left:start + w - left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert mv[start:start + w * scale].tobytes() == expected * scale
        rb = row.tobytes()
        assert set(rb[0::4]).issubset(valid_5bit)
        assert set(rb[1::4]).issubset(valid_5bit)
        assert set(rb[2::4]).issubset(valid_5bit)
        rows.append(rb)
    return rows

assert native(frames[0], 3) == native(render(420, True), 9)
crt = subprocess.check_output([exe, '420', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 128
print("65816 stereo, 15-bit BGR palette, transitions, fade, integer scaling and CRT passed.")
PYTHON
