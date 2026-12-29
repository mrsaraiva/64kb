"""Audit decoded DOSSEL luma, including the six edit boundaries.

Usage: python3 tools/motion.py dist/dossel-720p.mp4 build/motion [extra centres ...]
Requires FFmpeg, NumPy and Pillow.
"""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

CUTS = (540, 960, 1500, 2040, 2460, 3120)
# Include the continuous move at 58 s and the old background and keyframe jumps.
CENTRES = (
    262, 540, 762, 960, 990, 1228, 1500, 1760, 2040, 2205, 2250, 2460,
    2575, 2607, 2662, 2870, 3090, 3120, 3280, 3480, 3597, 3760, 3847,
)


def decode(movie):
    args = [
        "ffmpeg", "-v", "error", "-xerror", "-i", movie, "-an", "-vf", "extractplanes=y",
        "-pix_fmt", "gray", "-f", "rawvideo", "-",
    ]
    with subprocess.Popen(args, stdout=subprocess.PIPE) as proc:
        for _ in range(4080):
            yield np.frombuffer(proc.stdout.read(720 * 1280), np.uint8).reshape(720, 1280)
        if proc.stdout.read(1) or proc.wait():
            raise RuntimeError("Expected 4080 frames and a clean decoder exit")


def detect(rows, column, floor, factor):
    x = rows[:, column]
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(x, 12, mode="edge"), 25)
    reference = np.median(windows, axis=1)
    hits = (x - reference > floor) & (x > reference * factor)
    return dict(
        peak=float(x.max()), peakFrame=int(rows[x.argmax(), 0]),
        maxExcess=float((x - reference).max()), p99=float(np.percentile(x, 99)),
        mean=float(x.mean()), flags=list(map(int, rows[hits, 0])),
    )


def audit(movie, out, centres):
    out.mkdir(exist_ok=True, parents=True)
    lookup = {}
    for centre in centres:
        if not 5 <= centre <= 4076:
            raise ValueError("Strip centres must be between frames 5 and 4076")
        for frame in range(centre - 4, centre + 4):
            lookup.setdefault(frame, []).append(centre)

    sheets = {}
    data = []
    stream = decode(movie)
    prev = next(stream)
    for frame, img in enumerate(stream, 1):
        delta = np.subtract(img, prev, dtype=np.int16)
        # Signed area changes in 32x24 blocks suppress balanced edge motion.
        tile = delta.reshape(30, 24, 40, 32).sum(axis=(1, 3), dtype=np.int32)
        pos = np.argmax(np.abs(tile))
        data.append([
            frame, np.abs(delta).mean(), abs(delta.mean()), abs(tile.flat[pos]) / 768,
            pos % 40 * 32, pos // 40 * 24,
        ])
        for centre in lookup.get(frame, ()):
            i = frame - centre + 4
            if i == 0:
                sheets[centre] = Image.new("L", (1280, 720))
            sheet = sheets[centre]
            x, y = i % 4 * 320, i // 4 * 360
            diff = np.minimum(abs(delta) * 5, 255).astype("uint8")
            sheet.paste(Image.fromarray(img).resize((320, 180)), (x, y))
            sheet.paste(Image.fromarray(diff).resize((320, 180)), (x, y + 180))
            ImageDraw.Draw(sheet).text(
                (x + 3, y + 2), str(frame), fill=255, stroke_width=1, stroke_fill=0
            )
            if i == 7:
                sheets.pop(centre).save(out / f"{centre}.jpg", quality=93)
        prev = img

    rows = np.array(data)
    np.savetxt(
        out / "frames.csv", rows, fmt="%d,%.5f,%.5f,%.5f,%d,%d",
        header="frame,mean_abs,mean_shift,peak_tile_shift,x,y", comments="",
    )
    shots = []
    for left, right in zip((0, *CUTS), (*CUTS, 4080)):
        shot = rows[left:right - 1]
        shots.append(dict(
            start=left, end=right - 1, maxShift=float(shot[:, 2].max()),
            **detect(shot, 1, 1., 1.5),
        ))

    # The full-timeline detectors have no exclusions, including at cuts.
    stats = dict(
        timeline=detect(rows, 1, 1., 1.5), blocks=detect(rows, 3, 25., 2.), shots=shots,
        cuts=[dict(frame=f, mad=float(rows[f - 1, 1])) for f in CUTS], pairs=len(rows),
    )
    (out / "report.json").write_text(json.dumps(stats, indent=2) + "\n")
    print(stats["timeline"], stats["blocks"])


if __name__ == "__main__":
    audit(sys.argv[1], Path(sys.argv[2]), set(CENTRES).union(map(int, sys.argv[3:])))
