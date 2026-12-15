#!/usr/bin/env bash
set -euo pipefail

BIN="./build/mangue"
QUICK=0
if [[ "${1:-}" == "--quick" ]]; then
    QUICK=1
fi

echo "==> Checking size <= 65536 bytes"
SZ=$(stat -c%s "$BIN")
if (( SZ > 65536 )); then
    echo "FAIL: binary size $SZ > 65536"
    exit 1
fi
echo "PASS: size = $SZ bytes"

echo "==> Checking invalid CLI arguments fail non-zero"
for bad in "-1" "4320" "abc" "10 8k" "video 720" "audio extra" "music extra" ""; do
    if "$BIN" $bad >/dev/null 2>&1; then
        if [[ -n "$bad" ]]; then
            echo "FAIL: accepted invalid arg '$bad'"
            exit 1
        fi
    fi
done
if "$BIN" "" >/dev/null 2>&1; then
    echo "FAIL: accepted empty string arg"
    exit 1
fi
echo "PASS: invalid args rejected"

echo "==> Checking frame 0 & 4319 pure black (0,0,0,255) and deterministic frame"
python3 - << 'PY'
import subprocess, hashlib, sys

def run_frame(args):
    p = subprocess.run(["./build/mangue"] + args, capture_output=True, check=True)
    return p.stdout

f0 = run_frame(["0"])
f4319 = run_frame(["4319"])
expected_len = 1280 * 720 * 4
assert len(f0) == expected_len, f"f0 len {len(f0)}"
assert len(f4319) == expected_len, f"f4319 len {len(f4319)}"
black_frame = b"\x00\x00\x00\xff" * (1280 * 720)
assert f0 == black_frame, "frame 0 is not pure black (0,0,0,255)"
assert f4319 == black_frame, "frame 4319 is not pure black (0,0,0,255)"

a = run_frame(["1620"])
b = run_frame(["1620"])
assert len(a) == expected_len
assert a == b, "frame 1620 is not deterministic"
assert a != black_frame, "frame 1620 rendered all black"
print("PASS: frame 0 & 4319 black; frame 1620 deterministic & non-black")
PY

if [[ "$QUICK" -eq 1 ]]; then
    exit 0
fi

echo "==> Checking 4K frame (3840x2160)"
python3 - << 'PY'
import subprocess
p = subprocess.run(["./build/mangue", "2760", "4k"], capture_output=True, check=True)
expected_4k = 3840 * 2160 * 4
assert len(p.stdout) == expected_4k, f"4k len {len(p.stdout)}"
print("PASS: 4K frame byte count =", len(p.stdout))
PY

echo "==> Checking audio & music PCM streams"
python3 - << 'PY'
import subprocess, struct, math

def check_pcm(mode):
    p = subprocess.run(["./build/mangue", mode], capture_output=True, check=True)
    raw = p.stdout
    expected = 72 * 48000 * 2 * 4
    assert len(raw) == expected, f"{mode} len {len(raw)} != {expected}"
    n = 72 * 48000 * 2
    samples = struct.unpack(f"<{n}f", raw)
    mx = 0.0
    s_l = 0.0
    s_r = 0.0
    for i in range(0, n, 2):
        l = samples[i]
        r = samples[i + 1]
        assert math.isfinite(l) and math.isfinite(r), f"non-finite in {mode}"
        if abs(l) > mx: mx = abs(l)
        if abs(r) > mx: mx = abs(r)
        s_l += l
        s_r += r
    assert mx <= 1.0, f"{mode} peak {mx} > 1.0"
    assert mx > 0.05, f"{mode} too quiet {mx}"
    dc_l = abs(s_l / (n // 2))
    dc_r = abs(s_r / (n // 2))
    assert dc_l < 1e-3 and dc_r < 1e-3, f"{mode} DC too high: {dc_l}, {dc_r}"
    tail = max(abs(x) for x in samples[-48000 * 2 // 5:])  # last 0.2s
    assert tail < 0.01, f"{mode} tail {tail} >= 0.01"
    print(f"PASS: {mode} len={len(raw)} peak={mx:.4f} dc=({dc_l:.2e},{dc_r:.2e}) tail={tail:.6f}")
    return raw

aud = check_pcm("audio")
mus = check_pcm("music")
assert aud != mus, "audio and music streams must differ"
print("PASS: audio != music")
PY

echo "ALL TESTS PASSED"
