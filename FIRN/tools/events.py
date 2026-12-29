#!/usr/bin/env python3
"""events.py <events.inc> <out.glsl>: export drop and aurora events to GLSL constants."""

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

kind_map = {
    "EV_GUST": 0,
    "EV_GROAN": 1,
    "EV_PLUNGE": 2,
    "EV_DROP": 3,
    "EV_AURORA": 4,
}

drops = [(t, slot, amp) for t, kind, slot, amp in rows if kind == "EV_DROP"]
flares = [(t, slot, amp) for t, kind, slot, amp in rows if kind == "EV_AURORA"]

out = [
    f"const int DROPS={len(drops)};",
    f"const vec3 DROP[{len(drops)}]=vec3[{len(drops)}]("
    + ",".join(f"vec3({float(t)},{float(s)},{float(a)})" for t, s, a in drops)
    + ");",
    f"const int FLARES={len(flares)};",
    f"const vec3 FLARE[{len(flares)}]=vec3[{len(flares)}]("
    + ",".join(f"vec3({float(t)},{float(s)},{float(a)})" for t, s, a in flares)
    + ");",
]
Path(sys.argv[2]).write_text("\n".join(out) + "\n")
