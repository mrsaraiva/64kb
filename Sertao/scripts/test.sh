#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d build/test.XXXXXX)
trap 'rm -r -- "$tmp"' EXIT

for invalid in -1 4800 12x; do
    if build/sertao "$invalid" > /dev/null; then
        echo "Accepted invalid frame $invalid" >&2
        exit 1
    fi
done
build/sertao audio > "$tmp/score"
build/sertao music > "$tmp/instrumental"
for frame in 120 915 1310 1510 2270 2910 3632 4260 4670 4799; do
    build/sertao "$frame" > "$tmp/$frame"
done
build/sertao 4670 4k > "$tmp/title"
python3 - "$tmp" <<'PY'
import array
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
a = array.array("f")
a.frombytes((root / "score").read_bytes())
assert len(a) == 80 * 48000 * 2
assert all(-1 <= x <= 1 for x in a)
assert max(a) > 0.4 and min(a) < -0.4
assert a[::2] != a[1::2]
assert max(map(abs, a[-960:])) < 0.01

instrumental = array.array("f")
instrumental.frombytes((root / "instrumental").read_bytes())
assert len(instrumental) == len(a) and instrumental != a
assert all(-1 <= x <= 1 for x in instrumental)
assert max(map(abs, instrumental[-960:])) < 0.01

def energy(start, end):
    window = instrumental[start*96000:end*96000:20]
    return sum(x*x for x in window)/len(window)

assert energy(0, 4) > 0.0001
assert min(energy(32, 44), energy(65, 74)) > 2 * energy(58, 63)

def red(frame, w=1280):
    pixels = (root / str(frame)).read_bytes()
    assert len(pixels) == w*w*9//4
    return pixels[2::4]

sunset, bud, dusk, lamp, sky, closed, moth, sunrise, dawn, end = map(
    red, [120,915,1310,1510,2270,2910,3632,4260,4670,4799])
title = red("title",3840)
assert max(end) < 5 and max(title) > 175

def mean(image):
    return sum(image)/len(image)

assert mean(sunset) > mean(sky)*2
assert mean(sunrise) > mean(sky)*2
assert mean(dawn) > mean(sky)*2
assert max(lamp) > 205
assert mean(moth) > mean(closed)
assert len(set(title[::53])) > 100
assert len(set(bud[::53])) > 80
assert dusk != lamp
print("Stereo score, sunset, bud, farmhouse, night, bloom, dawn and UHD title passed.")
PY
