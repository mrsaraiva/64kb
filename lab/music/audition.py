"""Make a self-contained listening comparison from two native players."""
import base64
import json
import struct
import sys
from pathlib import Path
from shutil import copy, copytree
from subprocess import check_output, run
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
SRC = HERE.parents[1] / "Sertao"


GROUPS = [
    ("Cordas", (2, 7)), ("Base rítmica", (1, 4, 5, 6, 9, 10)),
    ("Metais", (8,)), ("Flauta", (3,)), ("Violão", (0,))
]


def render(player):
    pcm = check_output([player, "music"])
    assert len(pcm) == 48000 * 80 * 8
    encoded = check_output(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "48000",
                            "-ac", "2", "-i", "-", "-b:a", "192k", "-f", "mp3", "-"], input=pcm)
    return base64.b64encode(encoded).decode()


def main(previous, target):
    run(["make", "-s"], cwd=SRC, check=True)
    audio = [render(SRC/"build/sertao"), render(previous)]
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        for folder in ("src", "scripts"):
            copytree(SRC/folder, work/folder)
        copy(SRC/"Makefile", work)
        table = work/"part.bin"
        run(["nasm", "-fbin", work/"src/part.inc", "-o", table], check=True)
        events = list(struct.iter_unpack("<H5B", table.read_bytes()[:-2]))
        # Skip voices in the sequencer so the original timing offsets and
        # dynamics survive. Each solo has its own room and final limiter.
        asm = work/"src/score.asm"
        text = asm.read_text()
        assert text.count(" je .outside") == 1
        for _, voices in GROUPS:
            mask = sum(1 << v for v in voices)
            selection = f" movzx eax,byte [r13+5]\n mov ecx,{mask}\n bt ecx,eax\n jnc .advance"
            asm.write_text(text.replace(" je .outside", " je .outside\n"+selection))
            run(["make", "-s"], cwd=work, check=True)
            audio.append(render(work/"build/sertao"))
    view = (HERE/"audition.html").read_text()
    Path(target).write_text(view.replace("/*SCORE*/", json.dumps(events))
                               .replace("/*GROUPS*/", json.dumps(GROUPS))
                               .replace("/*AUDIO*/", json.dumps(audio)))


if __name__ == "__main__":
    main(*sys.argv[1:])
