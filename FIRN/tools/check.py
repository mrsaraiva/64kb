#!/usr/bin/env python3
"""Release checks for #39 · FIRN. --full adds the sequential seek equivalence test."""

import math
import os
import re
import struct
import subprocess
import sys
from pathlib import Path

BIN = sys.argv[1] if len(sys.argv) > 1 else "build/firn"
ROOT = Path(__file__).resolve().parent.parent
FRAME = 1280 * 720 * 4
LAST, MONEY = 4199, 3600


def out(*args):
    return subprocess.check_output([BIN, *args])


size = os.path.getsize(BIN)
assert size <= 46080, f"Binary is {size} bytes, over the 45 KiB target (limit 65536)"
print(f"[PASS] size = {size} bytes ({65536 - size} below the 64 KiB limit)")

assert not [p for p in (ROOT / "src").rglob("*") if p.suffix in (".c", ".h")], "C source in src/"
needed = re.findall(r"\(NEEDED\).*\[(.+)\]", subprocess.check_output(["readelf", "-d", BIN], text=True))
allowed = {"libSDL2-2.0.so.0", "libEGL.so.1", "libGL.so.1", "libc.so.6"}
assert set(needed) == allowed, f"Unexpected libraries: {needed}"
print("[PASS] pure assembly, " + ", ".join(needed))

for args in (["-1"], ["4200"], ["abc"], ["10foo"], ["0", "8k"], ["video", "bad"], ["0", "4k", "x"], ["+5"]):
    code = subprocess.run([BIN, *args], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode
    assert code != 0, f"Accepted {args}"
print("[PASS] invalid arguments rejected")

black = b"\x00\x00\x00\xff" * (1280 * 720)
for frame in (0, LAST):
    assert out(str(frame)) == black, f"Frame {frame} is not pure black"
print(f"[PASS] frames 0 and {LAST} are pure black")

money = out(str(MONEY))
assert len(money) == FRAME and money != black, "Blank frame"
assert money == out(str(MONEY)), "The same frame rendered twice differs"
print(f"[PASS] frame {MONEY} is identical twice")

audio = out("audio")
music = out("music")
samples = 70 * 48000
assert len(audio) == samples * 8 and len(music) == samples * 8, "Wrong PCM byte length"
assert audio != music, "audio and music streams are identical"
assert audio == out("audio"), "audio stream is not deterministic"

floats = struct.unpack(f"<{samples * 2}f", audio)
m_floats = struct.unpack(f"<{samples * 2}f", music)
assert all(math.isfinite(x) for x in floats), "Non-finite audio sample"
peak = max(abs(x) for x in floats)
assert 0.25 <= peak <= 0.8913, f"Peak {peak:.4f} outside [-12, -1] dBFS"
dc_l = abs(sum(floats[0::2]) / samples)
dc_r = abs(sum(floats[1::2]) / samples)
assert max(dc_l, dc_r) < 0.005, f"DC offset too high: L={dc_l:.5f}, R={dc_r:.5f}"
tail = max(abs(x) for x in floats[-4800 * 2 :])
assert tail <= 1e-6, f"Last 100 ms not silent (max={tail})"
print(f"[PASS] audio & music valid (peak={20 * math.log10(peak):.2f} dBFS, DC={max(dc_l, dc_r):.5f}, tail=0)")

events = [
    float(t)
    for t in re.findall(r"^\s*event\s+([\d.]+),", (ROOT / "src/events.inc").read_text(), re.M)
]
assert len(events) == 16, f"Expected 16 events, got {len(events)}"
for ev in events:
    idx = round(ev * 48000)
    best_step, best_off = -1.0, 0
    for off in range(-1600, 1601, 100):
        e0 = sum(
            (floats[2 * i] - m_floats[2 * i]) ** 2 + (floats[2 * i + 1] - m_floats[2 * i + 1]) ** 2
            for i in range(idx + off - 800, idx + off)
        )
        e1 = sum(
            (floats[2 * i] - m_floats[2 * i]) ** 2 + (floats[2 * i + 1] - m_floats[2 * i + 1]) ** 2
            for i in range(idx + off, idx + off + 800)
        )
        step = math.sqrt(e1 / 800) - math.sqrt(e0 / 800)
        if step > best_step:
            best_step, best_off = step, off
    assert abs(best_off) <= 800 and best_step > 0.03, (
        f"Event at {ev}s missed 1-frame sync: offset={best_off} samples, step={best_step:.4f}"
    )
print(f"[PASS] all {len(events)} audio onsets land within 1 video frame of events.inc")

if "--full" in sys.argv:
    process = subprocess.Popen([BIN, "video"], stdout=subprocess.PIPE)
    for _ in range(MONEY + 1):
        frame = process.stdout.read(FRAME)
    process.kill()
    assert frame == money, "A frame in sequence differs from the same frame alone"
    print(f"[PASS] frame {MONEY} is identical in sequence")
