#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/sidraster'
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
    dc = abs(sum(a) / len(a))
    assert dc < 0.01, f"DC offset too high in {mode}: {dc}"
    assert max(map(abs, a[-960:])) < 0.01
    return a

# Canonical 16-color Commodore 64 VIC-II Colodore/Pepto palette (packed BGRA little-endian uint32).
c64_rgb = [
    0x000000, 0xFFFFFF, 0x813338, 0x75CEC8,
    0x8E3C97, 0x56AC4D, 0x2E2C9B, 0xEDF171,
    0x8E5029, 0x553800, 0xC46C71, 0x4A4A4A,
    0x7B7B7B, 0xA9FF9F, 0x706DEB, 0xB2B2B2,
]
c64_bgra = {(0xFF << 24) | c for c in c64_rgb}

assert score('audio') != score('music')

shots = [120, 480, 1440, 2400, 3360]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
assert render(shots[2]) == frames[2]

# Pure black fade endpoints (frames 0 and 3839).
for t in [0, 3839]:
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# Pixel Perfect must produce exact integer scaling (3x=960x600 in 720p, 9x=2880x1800 in 4K)
# AND strictly canonical 16-color VIC-II palette pixels.
def native(pixels, scale):
    w = 1280 * (scale // 3)
    h = w * 9 // 16
    left = (w - 320 * scale) // 2
    top = (h - 200 * scale) // 2
    pixels = memoryview(pixels).cast('I')
    black_row = bytes([0, 0, 0, 255]) * w
    black_side = bytes([0, 0, 0, 255]) * left
    # Verify pure black top and bottom letterbox bands
    assert pixels[:top * w].tobytes() == black_row * top
    assert pixels[(top + 200 * scale) * w:].tobytes() == black_row * top
    rows = []
    for y in range(200):
        start = (top + y * scale) * w
        row = pixels[start + left : start + w - left : scale]
        expected = black_side + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black_side
        assert pixels[start : start + w * scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

for i, f_bytes in enumerate(frames):
    rows = native(f_bytes, 3)
    colors = set()
    for r in rows:
        colors.update(memoryview(r).cast('I'))
    assert colors.issubset(c64_bgra), f"Out-of-palette pixels found in shot {shots[i]}: {colors - c64_bgra}"
    if i >= 1:
        assert len(colors) >= 8, f"Expected rich VIC-II palette usage in shot {shots[i]}, got {len(colors)}"

assert native(frames[1], 3) == native(render(480, True), 9)

crt = subprocess.check_output([exe, '480', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("SID & Raster 6581 stereo, VIC-II 16-color palette fidelity, transitions, fade, integer scaling and CRT passed.")
PYTHON
