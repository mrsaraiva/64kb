"""WebGL 2 + WebAssembly build helpers for Demo 19 (65816)."""

import re
import subprocess
from pathlib import Path

SECONDS = 72


def prepare_music(src: Path, work: Path) -> Path:
    """Assemble song.inc, extract synth tables from score.asm, write data.h."""
    work.mkdir(parents=True, exist_ok=True)
    song_bin = work / "song.bin"
    subprocess.run(
        ["nasm", "-fbin", str(src / "song.inc"), "-o", str(song_bin)],
        check=True,
    )
    song = list(song_bin.read_bytes())

    asm = (
        (src / "score.asm")
        .read_text()
        .split("section .data")[0]
        .split("section .bss")[0]
    )
    asm = re.sub(r";.*", "", asm)
    asm = re.sub(r"(?m)^[ \t]*\n", "", asm)

    lines = [
        f"#define N {SECONDS * 48000}",
        "static const unsigned char song[]={" + ",".join(map(str, song)) + "};",
    ]
    for name, data in re.findall(r"^(\w+):\n((?: dd .*\n)+)", asm, re.M):
        values = ",".join(re.findall(r" dd (.*)", data))
        lines.append(f"static const float {name}[]={{{values}}};")
    for name, values in re.findall(r"^(\w+) dd (.*)", asm, re.M):
        if name == "voices":
            lines.append(f"static const float *const voices[]={{{values}}};")
        elif "," in values:
            lines.append(f"static const float {name}[]={{{values}}};")
        else:
            lines.append(f"static const float {name}={values};")

    (work / "data.h").write_text("\n".join(lines) + "\n")
    return Path(__file__).resolve().parent / "synth.c"


def adapt_shader(code: str, name: str) -> str:
    """Ensure WebGL 2 GLSL ES 3.00 compatibility and strip comments/indent."""
    header, _, body = code.partition("\n")
    # Strip // comments and leading indentation to keep standalone HTML <= 64 KiB.
    body = re.sub(r"//.*", "", body)
    body = re.sub(r"(?m)^[ \t]+", "", body)
    body = re.sub(r"\n{2,}", "\n", body).strip()
    return header + "\n" + body + "\n"
