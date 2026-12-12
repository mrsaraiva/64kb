#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

check_bytes() {
    local expected=$1 actual
    shift
    actual=$("$@" | wc -c)
    if [[ $actual != "$expected" ]]; then
        echo "$*: expected $expected bytes, got $actual" >&2
        exit 1
    fi
}

# One sample per shot, then the last frame and both index boundaries.
for frame in {120..1800..240} 1919; do
    check_bytes $((1280 * 720 * 4)) build/perihelion "$frame"
done
for invalid in -1 1920; do
    if build/perihelion "$invalid" >/dev/null; then
        echo "Unexpected success for frame $invalid" >&2
        exit 1
    fi
done
check_bytes $((3840 * 2160 * 4)) build/perihelion-4k 360
check_bytes $((48000 * 32 * 2 * 4)) build/perihelion audio
cmp <(build/perihelion audio) <(build/perihelion-4k audio)
echo 'Frame sizes, index bounds and stereo score passed.'
