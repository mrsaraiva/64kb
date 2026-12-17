#!/usr/bin/env python3
import hashlib
import math
import os
import struct
import subprocess
import sys

def run_bin(bin_path, args, check_rc=True):
    p = subprocess.run([bin_path] + args, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if check_rc and p.returncode != 0:
        raise AssertionError(f"{args} failed with rc={p.returncode}: {p.stderr.decode(errors='replace')}")
    return p

def main():
    bin_path = sys.argv[1]
    assert os.path.isfile(bin_path), f"Missing binary: {bin_path}"
    size = os.path.getsize(bin_path)
    print(f"[verify] binary size: {size} / 65536 bytes ({size * 100.0 / 65536:.1f}%)")
    assert size <= 65536, f"Binary exceeds 64 KiB: {size}"

    # Check stripped & no executable stack via readelf
    sec = subprocess.check_output(["readelf", "-S", bin_path], text=True)
    assert ".symtab" not in sec, "Binary is not stripped (.symtab found)"
    prog = subprocess.check_output(["readelf", "-l", bin_path], text=True)
    for line in prog.splitlines():
        if "GNU_STACK" in line:
            assert "RWE" not in line, f"Executable stack found: {line}"

    # 1. Invalid argument checks
    for bad in [["-1"], ["3840"], ["99999"], ["abc"], ["12abc"], [""], ["100", "foo"], ["video", "1080p"], ["audio", "4k"]]:
        p = run_bin(bin_path, bad, check_rc=False)
        assert p.returncode != 0, f"Invalid args {bad} unexpectedly returned 0"
    print("[verify] invalid CLI args rejected cleanly")

    # 2. Pure black frame 0 and 3839
    hd_bytes = 1280 * 720 * 4
    black_px = b"\x00\x00\x00\xff" * (1280 * 720)
    for f in ["0", "3839"]:
        out = run_bin(bin_path, [f]).stdout
        assert len(out) == hd_bytes, f"Frame {f} bad byte length {len(out)}"
        assert out == black_px, f"Frame {f} is not pure black (0,0,0,255)"
    print("[verify] frames 0 and 3839 are exact pure black (0,0,0,255)")

    # 3. Determinism & non-black mid frames across all 4 acts
    for f in ["310", "465", "720", "1095", "1275", "1440", "2430", "3480", "3610", "3775"]:
        a = run_bin(bin_path, [f]).stdout
        b = run_bin(bin_path, [f]).stdout
        assert len(a) == hd_bytes
        assert a == b, f"Frame {f} is non-deterministic"
        assert a != black_px, f"Frame {f} is unexpectedly black"
    print("[verify] 4-act keyframes deterministic & populated")

    # 4. 4K render check
    uhd_bytes = 3840 * 2160 * 4
    out4k = run_bin(bin_path, ["3480", "4k"]).stdout
    assert len(out4k) == uhd_bytes, f"4K frame bad byte length {len(out4k)}"
    print(f"[verify] 4K offscreen frame verified ({uhd_bytes} bytes)")

    # 5. Audio & Music checks
    exp_pcm_bytes = 64 * 48000 * 2 * 4
    aud = run_bin(bin_path, ["audio"]).stdout
    mus = run_bin(bin_path, ["music"]).stdout
    assert len(aud) == exp_pcm_bytes, f"audio length {len(aud)} != {exp_pcm_bytes}"
    assert len(mus) == exp_pcm_bytes, f"music length {len(mus)} != {exp_pcm_bytes}"
    assert aud != mus, "audio and music outputs must differ"

    for label, raw in [("audio", aud), ("music", mus)]:
        n_floats = len(raw) // 4
        # Unpack samples cleanly via memoryview / struct
        vals = struct.unpack(f"<{n_floats}f", raw)
        mn = min(vals)
        mx = max(vals)
        assert -1.0 <= mn and mx <= 1.0, f"{label} out of [-1,1]: [{mn}, {mx}]"
        assert all(math.isfinite(v) for v in vals[::97]), f"{label} has NaN/Inf"
        mean_l = sum(vals[0::2]) / (n_floats // 2)
        mean_r = sum(vals[1::2]) / (n_floats // 2)
        assert abs(mean_l) < 0.002 and abs(mean_r) < 0.002, f"{label} DC offset too high: ({mean_l}, {mean_r})"
        tail_max = max(abs(v) for v in vals[-48000 * 2 // 5:]) # last 0.2s
        assert tail_max < 0.01, f"{label} tail not clean: {tail_max}"
        rms = math.sqrt(sum(v * v for v in vals[::16]) / (n_floats // 16))
        assert rms > 0.03, f"{label} too quiet: rms={rms}"
        print(f"[verify] {label}: peak=[{mn:.3f}, {mx:.3f}] rms={rms:.3f} dc=({mean_l:.6f},{mean_r:.6f}) tail={tail_max:.6f}")

    print("[verify] ALL CHECKS PASSED")

if __name__ == "__main__":
    main()
