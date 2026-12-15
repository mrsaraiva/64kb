"""WebGL 2 + WebAssembly build helpers for Demo 21: Dot Matrix (DMG-01)."""

import re
import subprocess
from pathlib import Path

UNSIGNED_KEYS = {"increments", "noiseRate"}


def prepare_music(src: Path, work: Path) -> Path:
    """Assemble song.inc, extract DMG-01 APU tables from score.asm, and write data.h."""
    work.mkdir(parents=True, exist_ok=True)
    song_bin = work / "song.bin"
    subprocess.run(
        ["nasm", "-fbin", str(src / "song.inc"), "-o", str(song_bin)],
        check=True,
    )
    data = song_bin.read_bytes()
    rows = 512
    song_bytes = data[: 4 * rows]
    duty_p1 = data[4 * rows : 4 * rows + 32]
    duty_p2 = data[4 * rows + 32 : 4 * rows + 64]
    if len(duty_p1) != 32 or len(duty_p2) != 32:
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
        for key, values in re.findall(r"^(\w+):?\s+db (.*)", asm, re.M):
            print(f"static const unsigned char {key}[]={{ {values} }};", file=out)
        print(
            "static const unsigned char song[]={"
            + ",".join(map(str, song_bytes))
            + "};",
            file=out,
        )
        print(
            "static const unsigned char dutyP1[]={"
            + ",".join(map(str, duty_p1))
            + "};",
            file=out,
        )
        print(
            "static const unsigned char dutyP2[]={"
            + ",".join(map(str, duty_p2))
            + "};",
            file=out,
        )
    return Path(__file__).parent / "synth.c"


def adapt_shader(code: str, name: str) -> str:
    """Keep GLSL ES 3.00 clean and compact for the <= 64 KiB standalone player."""
    if name == "shade.frag":
        code = code.replace("float(i*1.7)", "float(i)*1.7")
    lines = []
    for line in code.splitlines():
        if line.startswith("#"):
            lines.append(line)
            continue
        line = re.sub(r"//.*", "", line).strip()
        if line:
            lines.append(line)
    return "\n".join(lines) + "\n"
