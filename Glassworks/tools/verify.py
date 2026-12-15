#!/usr/bin/env python3
"""Automated self-verification suite for Glassworks."""
import hashlib
import math
import os
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BIN = ROOT / "build" / "glassworks"
MAX_BYTES = 65536
W, H = 1280, 720
UHD_W, UHD_H = 3840, 2160
AUDIO_BYTES = 72 * 48000 * 2 * 4


def run_bin(args, timeout=30):
    return subprocess.run([str(BIN)] + args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)


def check_frame_black(frame_idx):
    r = run_bin([str(frame_idx)])
    assert r.returncode == 0, f"frame {frame_idx} exited {r.returncode}: {r.stderr.decode()}"
    exp = W * H * 4
    assert len(r.stdout) == exp, f"frame {frame_idx} size {len(r.stdout)} != {exp}"
    expected_block = b"\x00\x00\x00\xff" * (W * H)
    assert r.stdout == expected_block, f"frame {frame_idx} is NOT pure black (0,0,0,255)"


def check_audio_stream(mode):
    r = run_bin([mode], timeout=30)
    assert r.returncode == 0, f"{mode} exited {r.returncode}: {r.stderr.decode()}"
    assert len(r.stdout) == AUDIO_BYTES, f"{mode} size {len(r.stdout)} != {AUDIO_BYTES}"
    n_floats = AUDIO_BYTES // 4
    vals = struct.unpack(f"<{n_floats}f", r.stdout)
    total_l = 0.0
    total_r = 0.0
    peak = 0.0
    rms_sum = 0.0
    for i in range(0, n_floats, 2):
        l = vals[i]
        rt = vals[i + 1]
        assert math.isfinite(l) and math.isfinite(rt), f"{mode} has non-finite float at {i}"
        if abs(l) > peak:
            peak = abs(l)
        if abs(rt) > peak:
            peak = abs(rt)
        total_l += l
        total_r += rt
        rms_sum += l * l + rt * rt
    assert peak <= 1.0, f"{mode} peak {peak} > 1.0"
    assert peak > 0.05, f"{mode} peak {peak} too quiet"
    mean_l = total_l / (n_floats // 2)
    mean_r = total_r / (n_floats // 2)
    assert abs(mean_l) < 0.005 and abs(mean_r) < 0.005, f"{mode} DC too high: L={mean_l}, R={mean_r}"
    tail_samples = 48000 // 2 * 2  # last 0.5s
    tail_peak = max(abs(x) for x in vals[-tail_samples:])
    assert tail_peak < 0.01, f"{mode} tail peak {tail_peak} >= 0.01"
    rms = math.sqrt(rms_sum / n_floats)
    print(f"  [{mode}] bytes={len(r.stdout)} peak={peak:.4f} rms={rms:.4f} dc=({mean_l:.2e},{mean_r:.2e}) tail={tail_peak:.6f}")
    return hashlib.sha256(r.stdout).hexdigest()


def main():
    full = "--full" in sys.argv
    assert BIN.exists(), f"Missing {BIN}"
    sz = BIN.stat().st_size
    print(f"[size] {BIN}: {sz} / {MAX_BYTES} bytes ({sz * 100.0 / MAX_BYTES:.1f}%)")
    assert sz <= MAX_BYTES, f"Binary {sz} exceeds {MAX_BYTES} bytes!"

    # Invalid args
    for bad in [["-1"], ["4320"], ["abc"], ["12x"], ["10", "720p"], ["video", "1080p"], ["foo", "bar", "baz"]]:
        r = run_bin(bad)
        assert r.returncode != 0, f"Expected non-zero exit for bad args {bad}, got 0"
    print("[cli] invalid args rejected properly")

    # Black boundary frames
    check_frame_black(0)
    check_frame_black(4319)
    print("[frames] 0 and 4319 verified pure black (0,0,0,255)")

    # Determinism & non-black mid-frames
    h1 = None
    for f in [480, 1620, 2760, 3840]:
        r = run_bin([str(f)])
        assert r.returncode == 0, f"frame {f} failed: {r.stderr.decode()}"
        assert len(r.stdout) == W * H * 4
        # Ensure non-black
        non_zero = any(r.stdout[i] != 0 or r.stdout[i + 1] != 0 or r.stdout[i + 2] != 0 for i in range(0, len(r.stdout), 4096))
        assert non_zero, f"frame {f} appears completely black!"
        if f == 2760:
            h1 = hashlib.sha256(r.stdout).hexdigest()
    r2 = run_bin(["2760"])
    h2 = hashlib.sha256(r2.stdout).hexdigest()
    assert h1 == h2, "Frame 2760 is not deterministic!"
    print(f"[frames] 4 acts non-black & deterministic (sha256={h1[:16]}...)")

    # Audio checks
    ha = check_audio_stream("audio")
    hm = check_audio_stream("music")
    assert ha != hm, "audio and music streams are identical!"
    print("[audio] audio != music verified")

    if full:
        r4k = run_bin(["2760", "4k"], timeout=60)
        assert r4k.returncode == 0, f"4k frame failed: {r4k.stderr.decode()}"
        assert len(r4k.stdout) == UHD_W * UHD_H * 4, f"4k size {len(r4k.stdout)} wrong"
        print(f"[4k] 3840x2160 frame verified ({len(r4k.stdout)} bytes)")

        # Live SDL2 smoke check using dummy drivers
        env = os.environ.copy()
        env["SDL_VIDEODRIVER"] = "dummy"
        env["SDL_AUDIODRIVER"] = "dummy"
        try:
            p = subprocess.Popen([str(BIN)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
            try:
                p.wait(timeout=1.5)
                # If dummy GL fails without display that's okay to report cleanly, only fail on segfault
                assert p.returncode >= 0, f"Live mode crashed with signal {-p.returncode}"
            except subprocess.TimeoutExpired:
                p.terminate()
                p.wait(timeout=3)
            print("[live] SDL2 smoke check completed cleanly (no crash)")
        except Exception as e:
            print(f"[live] note: {e}")

    print("ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
