#!/usr/bin/env python3
import os
import struct
import subprocess
import sys

BIN = sys.argv[1] if len(sys.argv) > 1 else "build/thermocline"
sz = os.path.getsize(BIN)
assert sz <= 65536, f"Binary size {sz} > 65536"
print(f"[PASS] size = {sz} bytes (<= 65536, {65536 - sz} bytes headroom)")

bad_cases = [
    ["-1"], ["4320"], ["abc"], ["10foo"],
    ["0", "8k"], ["video", "bad"], ["0", "4k", "extra"], ["+5"]
]
for args in bad_cases:
    r = subprocess.run([BIN] + args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    assert r.returncode != 0, f"Expected non-zero exit for {args}"
print("[PASS] invalid CLI args rejected")

black = b"\x00\x00\x00\xff" * (1280 * 720)
for f in [0, 4319]:
    raw = subprocess.check_output([BIN, str(f)])
    assert len(raw) == 1280 * 720 * 4, f"Frame {f} bad byte len {len(raw)}"
    assert raw == black, f"Frame {f} is not pure black (0,0,0,255)"
print("[PASS] frames 0 and 4319 pure black (0,0,0,255)")

f_mid1 = subprocess.check_output([BIN, "2652"])
assert len(f_mid1) == 1280 * 720 * 4 and f_mid1 != black, "Mid frame blank or bad len"
f_mid2 = subprocess.check_output([BIN, "2652"])
assert f_mid1 == f_mid2, "Non-deterministic frame output"
print("[PASS] deterministic 1280x720 RGBA8 frame")

aud = subprocess.check_output([BIN, "audio"])
mus = subprocess.check_output([BIN, "music"])
exp_len = 72 * 48000 * 2 * 4
assert len(aud) == exp_len and len(mus) == exp_len, f"Bad PCM length {len(aud)}, {len(mus)}"
assert aud != mus, "audio and music outputs must differ"

for name, buf in [("audio", aud), ("music", mus)]:
    vals = struct.unpack("<" + "f" * (len(buf) // 4), buf)
    mn, mx = min(vals), max(vals)
    dc = sum(vals) / len(vals)
    tail = max(abs(x) for x in vals[-4800 * 2:])
    assert mn >= -1.0 and mx <= 1.0, f"{name} out of range [{mn}, {mx}]"
    assert abs(dc) < 0.005, f"{name} DC offset too high: {dc}"
    assert tail < 0.01, f"{name} tail not clean: {tail}"
    print(f"[PASS] {name}: range=[{mn:.4f}, {mx:.4f}], dc={dc:.2e}, tail={tail:.2e}")

# At each 1.5 s retrigger, compare successive samples of the same channel.
samples = memoryview(mus).cast("f")
jump = max(abs(samples[i+c] - samples[i+c-2])
           for i in range(72000*2, len(samples), 72000*2) for c in (0, 1))
assert jump < 0.04, f"Sub-bass retrigger click: {jump:.5f}"
print(f"[PASS] peak music step at retriggers = {jump:.5f}")
