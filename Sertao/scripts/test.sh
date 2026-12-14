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
for frame in 120 321 915 1310 1510 2270 2910 3632 4260 4670 4799; do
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
# Guitar alone after the brass cut. The percussion bridge keeps moving.
assert min(energy(24, 28), energy(32, 40)) > 3 * energy(29, 31)
assert energy(58, 63) > 2 * energy(29, 31)
assert energy(70, 75) > 5 * energy(78, 80)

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
# Flock silhouettes above the sun. The clear sky here was uniformly bright.
flock = red(321)
dark = sum(value < 148 for row in range(180, 310)
           for value in flock[row*1280+420:row*1280+680])
assert 25 < dark < 1000, dark

# Inspect the window itself. A moving camera also changes the full image.
def patch(channel, x, y, w, h):
    return mean(b"".join(channel[r*1280+x:r*1280+x+w] for r in range(y, y+h)))

assert patch(lamp, 555, 383, 44, 46) > patch(dusk, 555, 383, 44, 46) + 80

# The west-facing pond catches a warm glint only at sunset.
def warmth(frame, red_channel):
    blue = (root / str(frame)).read_bytes()[::4]
    area = (550, 510, 75, 25)
    return patch(red_channel, *area) - patch(blue, *area)

assert warmth(120, sunset) > warmth(4670, dawn) + 35
print("Stereo score, sunset, bud, farmhouse, night, bloom, dawn and UHD title passed.")
PY
