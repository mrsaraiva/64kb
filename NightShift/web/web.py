import base64
import gzip
import json
import re
from pathlib import Path


def prepare_music(src: Path, work: Path) -> Path:
    import subprocess, sys
    subprocess.run([sys.executable, src / "rag.py", work / "nightshift.h"], check=True)
    return Path(__file__).resolve().parent / "synth.c"


def _minify_glsl_es(src: str, is_frag: bool) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    lines = []
    for raw in src.splitlines():
        line = re.sub(r"//.*", "", raw).strip()
        if not line:
            continue
        lines.append(line)

    out = []
    for line in lines:
        if line.startswith("#version"):
            out.append("#version 300 es\n")
            if is_frag:
                out.append("precision highp float;\nprecision highp int;\n")
        elif line.startswith("#"):
            if out and not out[-1].endswith("\n"):
                out.append("\n")
            out.append(line + "\n")
        else:
            line = re.sub(r"\s+", " ", line)
            line = re.sub(r"\s*([{}()\[\];,=<>!&|?:])\s*", r"\1", line)
            line = re.sub(r"\s*\*\s*(?![/])", "*", line)
            out.append(line + " ")

    text = "".join(out).strip()
    if is_frag:
        assert "layout(location=0)out vec4 fragColor;" in text, "missing fragColor decl"
        assert "uniform vec2 uRes;" in text, "missing uRes uniform"
        assert "fragColor=vec4(clamp(col,0.0,1.0),1.0);" in text, "missing fragColor out"
        text = text.replace("layout(location=0)out vec4 fragColor;", "out vec4 fragColor;", 1)
        text = text.replace("uniform vec2 uRes;", "uniform vec2 uRes;uniform int uBloom;", 1)
        text = text.replace(
            "fragColor=vec4(clamp(col,0.0,1.0),1.0);",
            "if(uBloom!=0){float luma=dot(col,vec3(0.299,0.587,0.114));"
            "col+=vec3(0.018,0.014,0.009)*smoothstep(0.25,0.95,luma)*fadeIn*fadeOut;}"
            "fragColor=vec4(clamp(col,0.0,1.0),1.0);",
            1,
        )
    return text


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    vert = _minify_glsl_es((root / "src" / "shader.vert").read_text(), is_frag=False)
    frag = _minify_glsl_es((root / "src" / "shader.frag").read_text(), is_frag=True)
    packed = gzip.compress(
        json.dumps([vert, frag], separators=(",", ":")).encode("utf-8"),
        mtime=0,
    )
    js = (Path(__file__).resolve().parent / "render.js").read_text()
    js = js.replace("PACKED", base64.b64encode(packed).decode("ascii"))
    return js, "loadDemo();"
