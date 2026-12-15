#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/oscilloscope'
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
    assert abs(sum(a) / len(a)) < 0.01, f"{mode}: DC offset too high"
    assert max(map(abs, a[-960:])) < 0.01, f"{mode}: tail not clean"
    return a

assert score("audio") != score("music")

# Sample all four acts and verify scene diversity and determinism.
shots = [240, 660, 1200, 1680, 2160, 2640, 3120, 3540]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b
    assert len(set(memoryview(a).cast('I')[::37])) > 16
assert render(shots[2]) == frames[2]

# Verify monochrome phosphor fidelity & sparse pure-vector aesthetic across acts.
def analyze_phosphor(raw):
    dark = 0
    green_lit = 0
    amber_lit = 0
    for y in range(240):
        row_off = (3 * y) * 1280
        for x in range(320):
            pos = 4 * (row_off + 160 + 3 * x)
            b, g, r = raw[pos:pos+3]
            if max(r, g, b) < 32:
                dark += 1
            elif g > r + 25 and g > b + 20:
                green_lit += 1
            elif r > g + 15 and r > b + 40:
                amber_lit += 1
    return dark / (320 * 240), green_lit, amber_lit

# Act I & II: P31 Green monochrome phosphor on black background
for idx in (0, 1, 2, 3):
    dark_frac, g_cnt, a_cnt = analyze_phosphor(frames[idx])
    assert dark_frac > 0.45, f"shot {shots[idx]}: too little black space ({dark_frac:.2f})"
    assert g_cnt > 1200 and a_cnt == 0, f"shot {shots[idx]}: expected P31 green only (g={g_cnt}, a={a_cnt})"

# Act III: Tektronix P3 Amber monochrome phosphor
for idx in (4, 5):
    dark_frac, g_cnt, a_cnt = analyze_phosphor(frames[idx])
    assert dark_frac > 0.45, f"shot {shots[idx]}: too little black space ({dark_frac:.2f})"
    assert a_cnt > 1200 and g_cnt == 0, f"shot {shots[idx]}: expected P3 amber only (g={g_cnt}, a={a_cnt})"

# Act IV: Dual-trace P31 Green + P3 Amber symphony
for idx in (6, 7):
    dark_frac, g_cnt, a_cnt = analyze_phosphor(frames[idx])
    assert dark_frac > 0.45, f"shot {shots[idx]}: too little black space ({dark_frac:.2f})"
    assert g_cnt > 800 and a_cnt > 800, f"shot {shots[idx]}: expected dual-trace green+amber (g={g_cnt}, a={a_cnt})"

# Pixel Perfect must produce exactly the same native 320x240 image at 720p (3x) and 4K (9x).
def native(pixels, scale):
    w = 1280 if scale == 3 else 3840
    left = (w - 320 * scale) // 2
    pixels = memoryview(pixels).cast('I')
    black = bytes([0, 0, 0, 255]) * left
    rows = []
    for y in range(240):
        start = (y * scale) * w
        row = pixels[start+left:start+w-left:scale]
        expected = black + b''.join(v.to_bytes(4, 'little') * scale for v in row) + black
        assert pixels[start:start+w*scale].tobytes() == expected * scale
        rows.append(row.tobytes())
    return rows

assert native(frames[1], 3) == native(render(660, True), 9)

# Clean fade-in / fade-out: frames 0 and 3839 must be pure black.
for t in (0, 3839):
    assert render(t) == bytes([0, 0, 0, 255]) * (1280 * 720)

# CRT mode at 4K.
crt = subprocess.check_output([exe, '660', 'crt'])
assert len(crt) == 3840 * 2160 * 4 and len(set(crt[1::68])) > 60

print("Oscilloscope stereo, P31/P3 phosphor fidelity, pure-vector geometry, fades, integer scaling and CRT passed.")
PYTHON
