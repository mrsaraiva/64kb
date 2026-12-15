"""WebGL 2 + WebAssembly build helpers for Demo 20: Copperlist (Amiga 500 OCS)."""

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
        "copperSweep",
        "noiseScale",
        "tone",
        "wet",
        "ledAlpha",
        "gain",
    ]

    with (work / "data.h").open("w") as out:
        print("#define N (48000*72)", file=out)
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
    """Fix GLSL ES 3.00 non-constant global initializers and minify for <=64 KiB HTML."""
    if name == "shade.frag":
        # site/build.py hoists ^(float|V), but ivec2 ip=ivec2(p); also depends on gl_FragCoord.
        code = code.replace("ivec2 ip=ivec2(p);", "ivec2 ip;")
        code = code.replace(
            "p=floor(gl_FragCoord.xy);",
            "p=floor(gl_FragCoord.xy);ip=ivec2(p);",
        )
        # Strip comments and excess whitespace while preserving preprocessor directives.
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
        code = "\n".join(lines) + "\n"
    return code
