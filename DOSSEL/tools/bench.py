#!/usr/bin/env python3
"""Benchmark Act III, or measure the complete 720p sequence using --film."""

import json

import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIRST, FRAMES = 2520, 300


def build(folder, name, extra_defs, first=FIRST):
    make = (ROOT / "Makefile").read_text()
    pick = lambda key: next(
        line.split(":=", 1)[1].split() for line in make.splitlines() if line.startswith(key + " :=")
    )
    obj, out = f"{folder}/{name}.o", f"{folder}/{name}"
    subprocess.run(
        ["nasm", *pick("ASMFLAGS"), f"-DSTART_FRAME={first}", *extra_defs, "src/main.asm", "-o", obj],
        cwd=ROOT, check=True,
    )
    subprocess.run(["ld", *pick("LDFLAGS"), "-o", out, obj, *pick("LIBS")], cwd=ROOT, check=True)
    return out


def measure(binary, mode, chunk_bytes, limit):
    process = subprocess.Popen([binary, "video", *mode], stdout=subprocess.PIPE)
    view, marks = memoryview(bytearray(chunk_bytes)), []
    while len(marks) < FRAMES and (len(marks) < 2 or marks[-1] - marks[0] < limit):
        got = 0
        while got < chunk_bytes:
            n = process.stdout.readinto(view[got:])
            if not n:
                sys.exit("The stream ended early")
            got += n
        marks.append(time.perf_counter())
    process.kill()
    # Drop warmup frame 0->1
    steps = sorted(1000 * (b - a) for a, b in zip(marks[1:], marks[2:]))
    return len(steps), sum(steps) / len(steps), steps[int(0.99 * len(steps))]


def measure_film(folder):
    """Include every transition. Use unbuffered completion markers from glFinish."""
    binary = build(folder, "bench_film", ["-DBENCH_GPU=1"], first=0)
    marks = []
    with subprocess.Popen([binary, "video"], stdout=subprocess.PIPE, bufsize=0) as process:
        for _ in range(4080):
            if len(process.stdout.read(4)) != 4:
                raise RuntimeError("Missing GPU completion marker")
            marks.append(time.perf_counter())
        if process.wait():
            raise RuntimeError("GPU timing failed")
    steps = [(f, 1000 * (marks[f] - marks[f-1])) for f in range(2, len(marks))]
    out = ROOT / "build"
    (out / "frame-times.csv").write_text("frame,ms\n" + "".join(f"{f},{dt:.5f}\n" for f, dt in steps))
    def stats(name, values):
        values = sorted(values)
        mean = sum(values) / len(values)
        return dict(name=name, metrics={
            "mean ms":round(mean,2), "p99 ms":round(values[int(.99*len(values))],2),
            "FPS":round(1000/mean,2),
        })
    groups = [("Floor",0,960),("Trunk",960,2040),("Morpho",2040,3120),
              ("Coast",3120,4080),("Whole film",0,4080)]
    report = [stats(name, [dt for f,dt in steps if start<=f<end]) for name,start,end in groups]
    edits = (540,960,1500,2040,2460,3120)
    report.append(stats("Dissolves only",[dt for f,dt in steps if min(abs(f-c) for c in edits)<22.5]))
    print(json.dumps(report, indent=2))


with tempfile.TemporaryDirectory(dir=ROOT / "build") as folder:
    if "--film" in sys.argv:
        measure_film(folder)
        sys.exit(0)
    gpu_bin = build(folder, "bench_gpu", ["-DBENCH_GPU=1"])
    pipe_bin = build(folder, "bench_pipe", [])
    print("=== Pure GPU Render (glFinish, zero CPU readback) ===")
    for name, mode in (("720p", []), ("4K", ["4k"])):
        count, mean, high = measure(gpu_bin, mode, 4, 12)
        print(f"  {name}: {mean:.2f} ms mean, {high:.2f} ms p99, {1000 / mean:.1f} fps ({count} frames)")
    print("=== Headless Video Capture (glReadPixels + stdout pipe) ===")
    for name, mode, size in (("720p", [], 1280 * 720 * 4), ("4K", ["4k"], 3840 * 2160 * 4)):
        count, mean, high = measure(pipe_bin, mode, size, 12)
        print(f"  {name}: {mean:.2f} ms mean, {high:.2f} ms p99, {1000 / mean:.1f} fps ({count} frames)")
