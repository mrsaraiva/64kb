#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/afterhours'
for invalid in ['-1', '4800', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w*w*9//4
    return raw

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 80 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    assert max(map(abs, a[-960:])) < 0.01
    return a

# Isolate the paddle and table sounds. Each exchange contains two
# transients, with the bounce three quarters of the way to the other side.
mix, music = score('audio'), score('music')
def effect(row):
    start = row * 6000 * 2
    stop = start + 6000 * 2
    return mix[start:stop] != music[start:stop]

expected = {i + j for i in range(320, 384, 8) for j in (0, 6)}
expected.update(i + j for i in range(384, 432, 4) for j in (0, 3))
assert {i for i in range(320, 432) if effect(i)} == expected
del mix, music
shots = [120, 456, 1234, 1855, 2352, 2430, 2658, 2955, 3368, 3500, 4640]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
    assert len(set(memoryview(a).cast('I')[::37])) > 20
assert render(shots[2]) == frames[2]
# Pixel Perfect must produce exactly the same native image at both scales.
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
        expected = black + b''.join(v.to_bytes(4, 'little')*scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected*scale
        rows.append(row.tobytes())
    return rows

assert native(frames[0], 3) == native(render(120, True), 9)
for t in (0, 4799):
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)
crt = subprocess.check_output([exe, '265', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("AfterHours stereo, transitions, fade, integer scaling and CRT passed.")
PYTHON
