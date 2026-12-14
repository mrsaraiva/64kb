"""WebGL 2 + WebAssembly build helpers for Demo 17 · Z80."""

import re
import subprocess
from pathlib import Path

ARRAY_PARAMS = ("increments", "left", "right", "decay", "rise")
SCALAR_PARAMS = (
    "release",
    "wet",
    "gain",
    "sweepDown",
    "sweepUp",
    "fadeInLen",
    "fadeOutLen",
)


def prepare_music(src: Path, work: Path) -> Path:
    """Assemble song.inc, extract PSG tables from score.asm, and write work/data.h."""
    work.mkdir(parents=True, exist_ok=True)
    song_bin = work / "song.bin"
    subprocess.run(
        ["nasm", "-fbin", src / "song.inc", "-o", song_bin],
        check=True,
    )
    asm = (src / "score.asm").read_text()
    data = song_bin.read_bytes()

    with (work / "data.h").open("w") as out:
        print("#define N 3072000u", file=out)
        for name in ARRAY_PARAMS:
            m = re.search(rf"^{name}:?\s+dd\s+(.*)", asm, re.M)
            if not m:
                raise ValueError(f"Missing table {name} in score.asm")
            typ = "unsigned" if name == "increments" else "float"
            print(f"static const {typ} {name}[]={{{m[1]}}};", file=out)
        for name in SCALAR_PARAMS:
            m = re.search(rf"^{name}\s+dd\s+(.*)", asm, re.M)
            if not m:
                raise ValueError(f"Missing scalar {name} in score.asm")
            print(f"static const float {name}={m[1]};", file=out)
        print(
            "static const unsigned char song[]={"
            + ",".join(map(str, data))
            + "};",
            file=out,
        )
    return Path(__file__).parent / "synth.c"


def adapt_shader(code: str, name: str) -> str:
    """Strip comments and excess whitespace for compact, WebGL 2-safe GLSL ES 3.00."""
    lines = []
    for raw in code.splitlines():
        line = re.sub(r"//.*", "", raw).strip()
        if not line:
            continue
        lines.append(line)
    return "\n".join(lines) + "\n"
