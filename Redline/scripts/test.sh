#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/redline'
for invalid in ['-1', '4320', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w*w*9//4
    return raw

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 72 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    assert max(map(abs, a[-960:])) < 0.01
    return a

assert score("audio") != score("music")
shots = [120, 704, 1134, 1455, 2030, 2750, 3990]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
    assert len(set(memoryview(a).cast('I')[::37])) > 20
assert render(shots[2]) == frames[2]

# Sample two lamps and the dark interval between them in the tunnel.
# The green channel should peak on the red wing and the asphalt together.
def green(raw, x, y):
    return raw[4*((24+3*y)*1280+160+3*x)+1]

for frame, wing_x, wing_y, horizon, lit in [
        (1002, 160, 158, 94, True),
        (1018, 160, 158, 94, False),
        (1038, 160, 159, 95, True)]:
    raw = render(frame)
    # The projected body should fit inside the 81-pixel centre lane.
    red = []
    for y in range(144, 190):
        for x in range(105, 215):
            pos = 4*((24+3*y)*1280+160+3*x)
            b, g, r = raw[pos:pos+3]
            if r > 155 and g < 100 and b < 140:
                red.append(x)
    assert 58 <= max(red) - min(red) + 1 <= 69
    assert (green(raw, wing_x, wing_y) > 160) == lit
    assert (green(raw, 254, horizon + 83) > 90) == lit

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
for t in (0, 4319):
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)
crt = subprocess.check_output([exe, '265', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("Redline stereo, transitions, fade, integer scaling and CRT passed.")
PYTHON
