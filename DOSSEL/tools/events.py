#!/usr/bin/env python3
"""events.py <events.inc> <out.glsl>: export shared drip & gust events to GLSL."""

import re
import sys
from pathlib import Path

rows = re.findall(
    r"^\s*event\s+([\d.]+),\s*(\w+),\s*(\d+),\s*([\d.]+)",
    Path(sys.argv[1]).read_text(),
    re.M,
)
if not rows:
    sys.exit("No events in " + sys.argv[1])

kind_id = {"EV_DRIP": 0, "EV_SABIA": 1, "EV_CICADA": 2, "EV_GUST": 3}
vecs = ",".join(
    f"vec4({float(t)},{kind_id[k]},{int(loc)},{float(amp)})"
    for t, k, loc, amp in rows
)
Path(sys.argv[2]).write_text(
    f"const int NEV={len(rows)};\nconst vec4 EV[{len(rows)}]=vec4[{len(rows)}]({vecs});\n"
)
