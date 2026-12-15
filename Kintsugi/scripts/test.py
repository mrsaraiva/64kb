#!/usr/bin/env python3
"""Automated test suite for Kintsugi 64KiB demo."""
import math
import os
import struct
import subprocess
import sys

BIN = sys.argv[1] if len(sys.argv) > 1 else "build/kintsugi"


def run(args, expect_ok=True):
    p = subprocess.run([BIN] + args, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if expect_ok:
        assert p.returncode == 0, f"{args} failed ({p.returncode}): {p.stderr.decode()}"
    else:
        assert p.returncode != 0, f"{args} unexpectedly succeeded"
    return p.stdout


def main():
    size = os.path.getsize(BIN)
    assert size <= 65536, f"Binary too large: {size}"
    print(f"Binary size OK: {size} / 65536 bytes")

    for bad in [["-1"], ["4320"], ["abc"], ["10", "8k"], ["audio", "4k"], [""]]:
        run(bad, expect_ok=False)

    f0 = run(["0"])
    assert len(f0) == 1280 * 720 * 4, f"f0 bytes {len(f0)}"
    assert f0 == b"\x00\x00\x00\xff" * (1280 * 720), "Frame 0 is not pure black"

    f4319 = run(["4319"])
    assert len(f4319) == 1280 * 720 * 4, f"f4319 bytes {len(f4319)}"
    assert f4319 == b"\x00\x00\x00\xff" * (1280 * 720), "Frame 4319 is not pure black"

    f_mid1 = run(["1800"])
    f_mid2 = run(["1800"])
    assert len(f_mid1) == 1280 * 720 * 4
    assert f_mid1 == f_mid2, "Frame 1800 is not deterministic"
    # Verify frame 1800 is non-black
    assert any(b != 0 and b != 255 for b in f_mid1[::1024]), "Frame 1800 looks empty"

    f_4k = run(["1800", "4k"])
    assert len(f_4k) == 3840 * 2160 * 4, f"4K bytes {len(f_4k)}"

    aud = run(["audio"])
    mus = run(["music"])
    exp_bytes = 72 * 48000 * 2 * 4
    assert len(aud) == exp_bytes and len(mus) == exp_bytes
    assert aud != mus, "audio and music must differ"

    for label, buf in [("audio", aud), ("music", mus)]:
        vals = struct.unpack(f"<{len(buf)//4}f", buf)
        mx = max(abs(v) for v in vals)
        assert all(math.isfinite(v) for v in vals), f"{label} has NaN/Inf"
        assert mx <= 1.0, f"{label} peak {mx} > 1.0"
        dc = abs(sum(vals) / len(vals))
        assert dc < 1e-3, f"{label} DC offset {dc}"
        tail = max(abs(v) for v in vals[-4800:])
        assert tail < 0.01, f"{label} tail {tail} >= 0.01"
        print(f"{label}: peak={mx:.4f} dc={dc:.2e} tail={tail:.2e}")

    print("PASS: all automated video/audio/determinism/4k tests passed!")


if __name__ == "__main__":
    main()
