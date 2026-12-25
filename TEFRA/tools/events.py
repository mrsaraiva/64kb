#!/usr/bin/env python3
"""events.py <events.inc> <out.glsl>: turn the burst events into GLSL constants."""

import re
import sys
from pathlib import Path

rows = re.findall(
    r"^\s*event\s+([\d.]+),\s*(\w+),\s*(\d+),\s*([\d.]+)", Path(sys.argv[1]).read_text(), re.M
)
bursts = [(t, vent, height) for t, kind, vent, height in rows if float(height) > 0]
if not bursts:
    sys.exit("No bursts in " + sys.argv[1])
Path(sys.argv[2]).write_text(
    f"const int BURSTS={len(bursts)};\n"
    f"const vec3 BURST[{len(bursts)}]=vec3[{len(bursts)}]("
    + ",".join(f"vec3({float(t)},{float(v)},{float(h)})" for t, v, h in bursts)
    + ");\n"
)
