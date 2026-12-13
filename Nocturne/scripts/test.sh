#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/nocturne'
for invalid in ['-1', '5040', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w*w*9//4
    return raw

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 84 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    assert max(map(abs, a[-960:])) < 0.01
    return a

assert score("audio") != score("music")
shots = [120, 148, 177, 1020, 1920, 3149, 3710, 4460, 4780]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
    assert len(set(memoryview(a).cast('I')[::37])) > 20
assert render(shots[2]) == frames[2]

# Track the red collar across the jump and the final settling pose.
def collar(raw, left, right):
    rows = []
    for y in range(125, 191):
        for x in range(left, right):
            i = 4 * (3*y*1280 + 160 + 3*x)
            b, g, r = raw[i:i+3]
            if r > 180 and g < 50 and b < 80:
                rows.append(y)
    assert rows
    return sum(rows) / len(rows)

takeoff, apex, landing = [collar(raw, 110, 126) for raw in frames[:3]]
assert abs(takeoff - landing) < 4 and 27 < takeoff - apex < 36
assert collar(frames[-1], 150, 185) > collar(frames[-2], 145, 185) + 8

# Pixel Perfect must produce exactly the same native image at both scales.
def native(pixels, scale):
    w = 1280 if scale == 3 else 3840
    left = (w - 320 * scale) // 2
    top = (w * 9 // 16 - 240 * scale) // 2
    border = bytes([0, 0, 0, 255]) * w * top
    assert not top or pixels[:len(border)] == pixels[-len(border):] == border
    pixels = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(240):
        start = (top + y * scale) * w
        row = pixels[start+left:start+w-left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little')*scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected*scale
        rows.append(row.tobytes())
    return rows

assert native(frames[0], 3) == native(render(120, True), 9)
for t in (0, 5039):
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)
crt = subprocess.check_output([exe, '265', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("Nocturne stereo, transitions, fade, integer scaling and CRT passed.")
PYTHON
