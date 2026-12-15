"""WebGL 2 + WebAssembly build helpers for Demo 24: Oscilloscope (Vectrex / XY)."""

from pathlib import Path
import re
import subprocess


def prepare_music(src: Path, work: Path) -> Path:
    """Assemble song.inc, extract score.asm tables into work/data.h, return synth.c."""
    work.mkdir(parents=True, exist_ok=True)
    song_bin = work / "song.bin"
    subprocess.run(
        ["nasm", "-fbin", str(src / "song.inc"), "-o", str(song_bin)],
        check=True,
    )
    asm = (src / "score.asm").read_text()

    delay = re.search(r"add r12d,(\d+)", asm)[1]
    array_names = ["increments", "left", "right", "decay", "indexDepth", "rise"]
    scalar_names = [
        "release",
        "kickDrop",
        "sweepUp",
        "noiseScale",
        "tone",
        "wet",
        "gain",
        "fadeLen",
    ]

    with (work / "data.h").open("w") as out:
        print("#define N (48000*64)", file=out)
        print(f"#define DELAY {delay}", file=out)
        for name in array_names:
            nums = re.search(r"^" + name + r":?\s+dd\s+(.*)", asm, re.M)[1]
            typ = "unsigned" if name == "increments" else "float"
            print(f"static const {typ} {name}[]={{{nums}}};", file=out)
        for name in scalar_names:
            val = re.search(r"^" + name + r"\s+dd\s+(.*)", asm, re.M)[1]
            print(f"static const float {name}={val};", file=out)
        data = song_bin.read_bytes()
        print(
            "static const unsigned char song[]={"
            + ",".join(map(str, data))
            + "};",
            file=out,
        )

    return Path(__file__).parent / "synth.c"


def adapt_shader(code: str, name: str) -> str:
    """Strip comments and excess whitespace for WebGL 2 GLSL ES 3.00 <=64 KiB HTML."""
    lines = []
    for line in code.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("//"):
            continue
        if stripped.startswith("#"):
            lines.append(stripped)
        else:
            stripped = re.sub(r"//.*$", "", stripped).strip()
            if stripped:
                lines.append(stripped)
    return "\n".join(lines) + "\n"
