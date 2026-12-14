#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/z80'
for invalid in ['-1', '3840', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w * w * 9 // 4
    return raw

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 64 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    # Clean start and end without harsh DC clicks, and near-zero DC bias.
    assert max(abs(x) for x in a[:128]) < 0.05
    assert max(abs(x) for x in a[-128:]) < 0.05
    assert abs(sum(a) / len(a)) < 0.005, f"{mode} DC bias too high: {sum(a)/len(a)}"
    return a

assert score('audio') != score('music')

# Clean fade-in / fade-out: frames 0 and 3839 must be pure black.
pure_black = bytes([0, 0, 0, 255]) * (1280 * 720)
assert render(0) == pure_black, "Frame 0 must be pure black"
assert render(3839) == pure_black, "Frame 3839 must be pure black"

shots = [240, 480, 1200, 1440, 2160, 2400, 3120, 3301, 3650]
frames = [render(t) for t in shots]
levels = {0, 85, 170, 255}
for idx, f in enumerate(frames):
    # Strictly 6-bit Master System RGB levels on B, G, R channels.
    assert set(f[0::4]).issubset(levels), f"Frame {shots[idx]} B out of 6-bit SMS levels"
    assert set(f[1::4]).issubset(levels), f"Frame {shots[idx]} G out of 6-bit SMS levels"
    assert set(f[2::4]).issubset(levels), f"Frame {shots[idx]} R out of 6-bit SMS levels"
for a, b in zip(frames, frames[1:]):
    assert a != b
assert render(shots[2]) == frames[2]

# Pixel Perfect must produce exactly the same native 256x192 image at both scales,
# and stay within the 32-color (16 BG + 16 Sprite) Master System CRAM budget per frame.
def native(pixels, scale):
    w = 1280 if scale == 3 else 3840
    left = (w - 256 * scale) // 2
    top = (w * 9 // 16 - 192 * scale) // 2
    border = bytes([0, 0, 0, 255]) * w * top
    assert pixels[:len(border)] == pixels[-len(border):] == border
    pixels = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(192):
        start = (top + y * scale) * w
        row = pixels[start+left:start+w-left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

for idx, f in enumerate(frames):
    rows = native(f, 3)
    nat = memoryview(b''.join(rows)).cast('I')
    uniq = len(set(nat))
    assert 6 <= uniq <= 32, f"Frame {shots[idx]} has {uniq} colors (expected 6..32)"
    # Act II upper BG (y=0..135) must strictly respect 16-color BG CRAM discipline.
    if shots[idx] in (1200, 1440):
        upper = memoryview(b''.join(rows[:136])).cast('I')
        assert len(set(upper)) <= 16, f"Act II frame {shots[idx]} upper BG has {len(set(upper))} colors (>16)"

assert native(frames[1], 3) == native(render(480, True), 11)

crt = subprocess.check_output([exe, '1440', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("Z80 stereo PSG, 6-bit palette, 32-color CRAM budget, fade bounds, integer scaling and CRT passed.")
PYTHON
