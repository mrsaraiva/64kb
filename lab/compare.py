"""Contact sheet for players with Sertão's raw BGRA frame interface."""
import argparse
import subprocess
from pathlib import Path

from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("before", type=Path)
parser.add_argument("after", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("frames", nargs="+", type=int)
parser.add_argument("--uhd", action="store_true")
parser.add_argument("--width", default=640, type=int)
args = parser.parse_args()
size = (3840, 2160) if args.uhd else (1280, 720)
w = args.width
h = w * 9 // 16
sheet = Image.new("RGB", (2 * w, len(args.frames) * h))
for column, player in enumerate((args.before, args.after)):
    print(player, player.stat().st_size, "bytes")
    for row, frame in enumerate(args.frames):
        cmd = [player.resolve(), str(frame)]
        if args.uhd:
            cmd.append("4k")
        pixels = subprocess.check_output(cmd)
        if len(pixels) != size[0] * size[1] * 4:
            raise ValueError(f"Unexpected frame size from {cmd}")
        image = Image.frombytes("RGBA", size, pixels, "raw", "BGRA")
        sheet.paste(image.resize((w, h), Image.Resampling.LANCZOS), (column * w, row * h))
sheet.save(args.output)
