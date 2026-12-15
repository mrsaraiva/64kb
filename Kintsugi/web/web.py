"""WebGL 2 + WebAssembly build plugin for Kintsugi."""
import base64
import gzip
import json
import re
from pathlib import Path


def _minify_glsl(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    out = []
    for raw_line in src.splitlines():
        line = re.sub(r"//.*", "", raw_line).strip()
        if not line:
            continue
        if line.startswith("#"):
            continue
        line = re.sub(r"\s+", " ", line)
        line = re.sub(r"\s*([{}();,?:<>!=&|]+)\s*", r"\1", line)
        line = re.sub(r"(?<![+\-/*])\s*([+\-*/])\s*(?![+\-/*])", r"\1", line)
        out.append(line)
    res = ""
    for item in out:
        if res and not res.endswith(("\n", ";", "{", "}", "(", ",")):
            if re.match(r"^[A-Za-z0-9_]", item) and re.search(r"[A-Za-z0-9_]$", res):
                res += " "
        res += item
    return res


def _to_es300(src: str, filename: str) -> str:
    # Strip GLSL 450 layout qualifiers unsupported in GLSL ES 3.00
    src = re.sub(r"layout\s*\(\s*std140\s*,\s*binding\s*=\s*\d+\s*\)\s*uniform", "layout(std140) uniform", src)
    src = re.sub(r"layout\s*\(\s*binding\s*=\s*\d+\s*\)\s*uniform", "uniform", src)
    src = re.sub(r"layout\s*\(\s*location\s*=\s*\d+\s*\)\s*uniform", "uniform", src)
    src = re.sub(r"layout\s*\(\s*location\s*=\s*\d+\s*\)\s*in\b", "in", src)
    if filename.endswith(".vert"):
        src = re.sub(r"layout\s*\(\s*location\s*=\s*\d+\s*\)\s*out\b", "out", src)
    if filename == "post.frag":
        src = src.replace("layout(binding=2) uniform sampler2D uDepthTex;",
                          "uniform sampler2D uDepthTex;uniform int uBloomOn;")
        src = src.replace("uniform sampler2D uDepthTex;",
                          "uniform sampler2D uDepthTex;uniform int uBloomOn;")
        src = src.replace("bloom * 0.42", "bloom*0.42*float(uBloomOn)")
    mini = _minify_glsl(src)
    return "#version 300 es\nprecision highp float;precision highp int;\n" + mini


def _minify_js(js: str) -> str:
    lines = []
    for raw in js.splitlines():
        line = raw.strip()
        if not line or line.startswith("//"):
            continue
        # Only strip trailing inline comment after space + // (never inside base64 or URLs)
        line = re.sub(r"\s+//\s.*$", "", line)
        if line:
            lines.append(line)
    return "\n".join(lines)


def prepare_music(src: Path, work: Path) -> Path:
    return Path(__file__).resolve().parent / "synth.c"


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    shader_names = [
        "quad.vert",
        "raymarch.frag",
        "particles.vert",
        "particles.frag",
        "bloom.frag",
        "post.frag",
    ]
    shaders = [_to_es300((root / "shaders" / name).read_text(), name) for name in shader_names]
    packed = gzip.compress(json.dumps(shaders, separators=(",", ":")).encode(), mtime=0)
    b64 = base64.b64encode(packed).decode()
    js = _minify_js((Path(__file__).resolve().parent / "render.js").read_text()).replace("PACKED", b64)
    return js, "loadDemo();"
