"""WebGL 2 + WebAssembly build helpers for Demo 23: SID & Raster (C64)."""

import re
import subprocess
from pathlib import Path

UNSIGNED_KEYS = {"increments", "noiseRate"}


def prepare_music(src: Path, work: Path) -> Path:
    """Assemble song.inc, extract SID 6581 tables from score.asm, and write data.h."""
    work.mkdir(parents=True, exist_ok=True)
    song_bin = work / "song.bin"
    subprocess.run(
        ["nasm", "-fbin", str(src / "song.inc"), "-o", str(song_bin)],
        check=True,
    )
    data = song_bin.read_bytes()
    rows = 512
    song_bytes = data[: 4 * rows]
    arp_int1 = data[4 * rows : 4 * rows + 32]
    arp_int2 = data[4 * rows + 32 : 4 * rows + 64]
    ring_mode = data[4 * rows + 64 : 4 * rows + 96]
    if len(arp_int1) != 32 or len(arp_int2) != 32 or len(ring_mode) != 32:
        raise ValueError(f"Unexpected song.bin size: {len(data)} bytes")

    asm = (src / "score.asm").read_text()
    with (work / "data.h").open("w") as out:
        print(f"#define N {48000 * 64}", file=out)
        for key, values in re.findall(r"^(\w+):?\s+dd (.*)", asm, re.M):
            typ = "unsigned" if key in UNSIGNED_KEYS else "float"
            if "," in values:
                print(f"static const {typ} {key}[]={{ {values} }};", file=out)
            else:
                print(f"static const {typ} {key}={values};", file=out)
        print(
            "static const unsigned char song[]={"
            + ",".join(map(str, song_bytes))
            + "};",
            file=out,
        )
        print(
            "static const unsigned char arpInt1[]={"
            + ",".join(map(str, arp_int1))
            + "};",
            file=out,
        )
        print(
            "static const unsigned char arpInt2[]={"
            + ",".join(map(str, arp_int2))
            + "};",
            file=out,
        )
        print(
            "static const unsigned char ringMode[]={"
            + ",".join(map(str, ring_mode))
            + "};",
            file=out,
        )
    return Path(__file__).parent / "synth.c"


def adapt_shader(code: str, name: str) -> str:
    """Keep GLSL ES 3.00 clean, responsive, and compact for the <= 64 KiB player."""
    if name == "finish.frag":
        code = code.replace(
            "(dim.x>2000.?9.:3.)",
            "floor(min(dim.x/size.x,dim.y/size.y))",
        )
    lines = []
    for line in code.splitlines():
        if line.startswith("#"):
            lines.append(line)
            continue
        line = re.sub(r"//.*", "", line).strip()
        if line:
            lines.append(line)
    return "\n".join(lines) + "\n"
