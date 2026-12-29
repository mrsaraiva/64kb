#!/usr/bin/env python3
"""Time FIRN across representative scenes and the Act IV money shot (720p & 4K, read-back included)."""

import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIRST, FRAMES = 3420, 480


def build(folder, start):
    make = (ROOT / "Makefile").read_text()
    pick = lambda name: next(
        line.split(":=", 1)[1].split() for line in make.splitlines() if line.startswith(name + " :=")
    )
    obj, out = f"{folder}/bench_{start}.o", f"{folder}/bench_{start}"
    subprocess.run(
        ["nasm", *pick("ASMFLAGS"), f"-DSTART_FRAME={start}", "src/main.asm", "-o", obj],
        cwd=ROOT, check=True,
    )
    subprocess.run(["ld", *pick("LDFLAGS"), "-o", out, obj, *pick("LIBS")], cwd=ROOT, check=True)
    return out


def measure(binary, mode, size, limit):
    process = subprocess.Popen([binary, "video", *mode], stdout=subprocess.PIPE)
    view, marks = memoryview(bytearray(size)), []
    while len(marks) < FRAMES and (len(marks) < 2 or marks[-1] - marks[0] < limit):
        got = 0
        while got < size:
            n = process.stdout.readinto(view[got:])
            if not n:
                sys.exit("The stream ended early")
            got += n
        marks.append(time.perf_counter())
    process.kill()
    steps = sorted(1000 * (b - a) for a, b in zip(marks, marks[1:]))
    return len(steps), sum(steps) / len(steps), steps[int(0.99 * len(steps))]


with tempfile.TemporaryDirectory() as folder:
    for label, start in (("Surface Stream (Act I)", 240), ("Moulin (Act II)", 1170), ("Cave (Act III)", 2160), ("Money Shot (Act IV)", FIRST)):
        binary = build(folder, start)
        print(f"=== {label} ===")
        for name, mode, size in (("720p", [], 1280 * 720 * 4), ("4K", ["4k"], 3840 * 2160 * 4)):
            count, mean, high = measure(binary, mode, size, 12)
            print(f"  {name}: {mean:.2f} ms mean, {high:.2f} ms p99, {1000 / mean:.1f} fps ({count} frames)")
