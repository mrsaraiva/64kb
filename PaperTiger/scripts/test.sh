#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PYTHON'
import array
import subprocess

exe = 'build/papertiger'
for invalid in ['-1', '2400', '19x']:
    assert subprocess.run([exe, invalid], stdout=subprocess.DEVNULL).returncode != 0

def render(frame, uhd=False):
    w = 3840 if uhd else 1280
    raw = subprocess.check_output([exe, str(frame)] + (['4k'] if uhd else []))
    assert len(raw) == w*w*9//4
    return raw[1::4]

def score(mode):
    a = array.array('f', subprocess.check_output([exe, mode]))
    assert len(a) == 40 * 48000 * 2
    assert all(-1 <= x <= 1 for x in a)
    assert min(a) < -0.1 and max(a) > 0.1 and a[::2] != a[1::2]
    assert max(map(abs, a[-960:])) < 0.01
    return a

assert score('audio') != score('music')
shots = [123, 460, 958, 1630, 2250]
frames = [render(t) for t in shots]
for a, b in zip(frames, frames[1:]):
    assert a != b and len(set(a[::37])) > 45
assert render(shots[2]) == frames[2]
assert len(set(render(shots[2], True)[::47])) > 65
assert max(render(2399)) < 4
print("PaperTiger stereo, frame bounds, shot changes, UHD and fade passed.")
PYTHON
