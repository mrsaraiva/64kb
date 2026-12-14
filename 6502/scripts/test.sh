#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/6502'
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
    assert max(map(abs, a[-960:])) < 0.01
    return a

# Canonical 2C02 54-color NES master palette (as packed BGRA little-endian uint32).
nes_rgb = [
    0x545454,0x001E74,0x081090,0x300088,0x440064,0x5C0030,0x540400,0x3C1800,
    0x202A00,0x083A00,0x004000,0x003C00,0x00323C,0x000000,0x989698,0x084CC4,
    0x3032EC,0x5C1EE4,0x8814B0,0xA01464,0x982220,0x783C00,0x545A00,0x287200,
    0x087C00,0x007628,0x006678,0xECEEEC,0x4C9AEC,0x787CEC,0xB062EC,0xE454EC,
    0xEC58B4,0xEC6A64,0xD48820,0xA0AA00,0x74C400,0x4CD020,0x38CC6C,0x38B4CC,
    0x3C3C3C,0xA8CCEC,0xBCBCEC,0xD4B2EC,0xECAEEC,0xECAED4,0xECB4B0,0xE4C490,
    0xCCD278,0xB4DE78,0xA8E290,0x98E2B4,0xA0D6E4,0xA0A2A0,
]
nes_bgra = {(0xFF << 24) | c for c in nes_rgb}

assert score('audio') != score('music')

shots = [120, 420, 1440, 2400, 3360]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b and len(set(a[1::148])) > 6
assert render(shots[2]) == frames[2]

# Pure black fade endpoints (frames 0 and 3839).
for t in [0, 3839]:
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# Pixel Perfect must produce exact integer scaling AND strictly 2C02 palette pixels.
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
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

for f_bytes in frames:
    rows = native(f_bytes, 3)
    colors = set()
    for r in rows:
        colors.update(memoryview(r).cast('I'))
    assert colors.issubset(nes_bgra), f"Out-of-palette pixels found: {colors - nes_bgra}"
    assert len(colors) >= 8, f"Expected rich NES palette usage, got {len(colors)}"

assert native(frames[1], 3) == native(render(420, True), 9)

crt = subprocess.check_output([exe, '420', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 80
print("6502 2A03 stereo, 2C02 palette fidelity, transitions, fade, integer scaling and CRT passed.")
PYTHON
