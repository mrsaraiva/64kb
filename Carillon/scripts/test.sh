#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d build/test.XXXXXX)
trap 'rm -r -- "$tmp"' EXIT
for invalid in -1 2880 12abc; do
    if build/carillon "$invalid" > /dev/null; then
        echo "Accepted invalid frame $invalid" >&2
        exit 1
    fi
done
build/carillon audio > "$tmp/score"
build/carillon 239 > "$tmp/before"
build/carillon 240 > "$tmp/strike"
build/carillon 2730 4k > "$tmp/title"
python3 - "$tmp" <<'PY'
import array
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
track = array.array('f')
with (root/'score').open('rb') as f:
    track.frombytes(f.read())
assert len(track) == 48000 * 48 * 2
assert all(-1.0 <= x <= 1.0 for x in track)
# The lead's first strike is four seconds in, after the entrance roll.
i = 240 * 800 * 2
assert abs(track[i]) > 0.01 and abs(track[i]) > abs(track[i-2]) * 2
assert max(track[44*48000*2:]) > 0.25
before, hit, title = [(root/name).read_bytes() for name in ('before','strike','title')]
assert len(before) == len(hit) == 1280*720*4
assert len(title) == 3840*2160*4
assert len(set(title[1::148])) > 100
# The bell at center lights up at the same frame as the hammer onset.
def luminance(buf):
    return sum(sum(buf[4*(1280*y+480)+2:4*(1280*y+800):4]) for y in range(310,570))
assert luminance(hit) > 1.05*luminance(before)
print('Stereo, frame bounds, first audiovisual strike and UHD title passed.')
PY
