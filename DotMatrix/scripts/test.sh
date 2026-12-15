#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/dotmatrix'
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
    assert abs(sum(a) / len(a)) < 0.01, "Excessive DC offset"
    assert max(map(abs, a[-960:])) < 0.01, "Tail not silent"
    return a

# Canonical 1989 Nintendo Game Boy DMG-01 4-shade olive LCD palette (packed BGRA LE uint32).
dmg_rgb = [0x9BBC0F, 0x8BAC0F, 0x306230, 0x0F380F]
dmg_bgra = {(0xFF << 24) | c for c in dmg_rgb}

assert score('audio') != score('music')

shots = [120, 600, 1440, 2400, 3420]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
assert render(shots[2]) == frames[2]

# Pure black fade endpoints (frames 0 and 3839).
for t in [0, 3839]:
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# Pixel Perfect must produce exact 160x144 integer scaling (5x in 720p, 15x in 4K)
# AND strictly <= 4 canonical DMG-01 olive shades per active frame.
def native(pixels, scale):
    w = 1280 * (scale // 5)
    left = (w - 160 * scale) // 2
    top = (w * 9 // 16 - 144 * scale) // 2
    assert top == 0
    pixels = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(144):
        start = (top + y * scale) * w
        row = pixels[start+left:start+w-left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

for t, f_bytes in zip(shots, frames):
    rows = native(f_bytes, 5)
    colors = set()
    for r in rows:
        colors.update(memoryview(r).cast('I'))
    assert colors.issubset(dmg_bgra), f"Frame {t}: out-of-palette pixels: {colors - dmg_bgra}"
    assert len(colors) == 4, f"Frame {t}: expected all 4 DMG olive shades, got {len(colors)}"

# Also verify Act III lightning BGP-inversion frame (f = 1953) stays strictly within 4 olive shades.
flash_rows = native(render(1953), 5)
flash_colors = set()
for r in flash_rows:
    flash_colors.update(memoryview(r).cast('I'))
assert flash_colors.issubset(dmg_bgra) and len(flash_colors) <= 4

# 720p (5x) and 4K (15x) Pixel Perfect must yield identical native 160x144 frames.
assert native(frames[1], 5) == native(render(600, True), 15)

# DMG Dot-Matrix LCD ('crt') mode check
crt = subprocess.check_output([exe, '600', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("Dot Matrix DMG-01 APU stereo, 4-shade olive palette, BGP inversion, fade, integer scaling and LCD passed.")
PYTHON
