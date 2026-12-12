#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d build/test.XXXXXX)
trap 'rm -r -- "$tmp"' EXIT

for invalid in -1 3840 12x; do
    if build/palimpsest "$invalid" > /dev/null; then
        echo "Accepted invalid frame $invalid" >&2
        exit 1
    fi
done
build/palimpsest audio > "$tmp/score"
for frame in 120 660 2160 2730 3290 3839; do
    build/palimpsest "$frame" > "$tmp/$frame"
done
build/palimpsest 3710 4k > "$tmp/title"
python3 - "$tmp" <<'PY'
import array
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
a = array.array("f")
a.frombytes((root / "score").read_bytes())
assert len(a) == 64 * 48000 * 2
assert all(-1 <= x <= 1 for x in a)
assert max(a) > 0.4 and min(a) < -0.4
assert a[::2] != a[1::2]
assert max(map(abs, a[-960:])) < 0.01

def red(frame, w=1280):
    pixels = (root / str(frame)).read_bytes()
    assert len(pixels) == w*w*9//4
    return pixels[2::4]

wood, village, rail, flood, rebuilt, end = map(red, [120,660,2160,2730,3290,3839])
title = red("title",3840)
assert max(end) < 5 and max(title) > 175
def mean(image):
    return sum(image)/len(image)

assert mean(wood) < mean(village)*0.6
assert mean(flood) < mean(rebuilt)*0.9
assert mean(title) > mean(rail)
assert len(set(title[::53])) > 100
print("Stereo score, wood, village, railway, flood, rebuilding and UHD title passed.")
PY
