#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/lighthouse'
for invalid in ['-1', '3840', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w*w*9//4
    return raw

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 64 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    assert max(map(abs, a[-960:])) < 0.01
    return a

digits=[31599,11415,29671,29647,23497,31183,31215,29257,31727,31695]
def count(img):
    number=''
    for n in range(3):
        v=0
        for i in range(15):
            y=(15+3*(i//3))*3+4
            x=256+(188+n*15+3*(i%3))*3+4
            v=v*2+int(img[(1280*y+x)*4+2]>200)
        number+=str(digits.index(v))
    return int(number)

for k in (0, 1, 49, 99, 100, 127):
    assert count(render(1050+(k*15+1)//2)) == k
assert score('audio') != score('music')
shots = [265, 800, 1390, 1920, 2175, 2630, 3250]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b and len(set(a[1::148])) > 8
assert render(shots[2]) == frames[2]
for t in [0, 3839]:
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# Pixel Perfect must produce exactly the same native image at both scales.
def native(pixels, scale):
    w = 1280 * (scale // 3)
    left = (w - 256 * scale) // 2
    top = (w * 9 // 16 - 240 * scale) // 2
    assert top == 0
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

assert native(frames[0], 3) == native(render(265, True), 9)
crt = subprocess.check_output([exe, '265', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("LastLighthouse stereo, transitions, fade, integer scaling and CRT passed.")
PYTHON
