"""WebGL 2 + WebAssembly site plugin for Demo 26: Mangue."""

import base64
import gzip
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def prepare_music(src: Path, work: Path) -> Path:
    return HERE / "synth.c"


def _minify_glsl(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    out = []
    for raw in src.splitlines():
        line = re.sub(r"//.*", "", raw).strip()
        if not line:
            continue
        if line.startswith("#"):
            out.append("\n" + line + "\n")
        else:
            line = re.sub(r"\s+", " ", line)
            line = re.sub(r"\s*([{}()\[\];,?:=+\-*/<>!&|^%~])\s*", r"\1", line)
            out.append(line)
    return re.sub(r"\n+", "\n", "".join(out)).strip() + "\n"


def _to_es3(src: str) -> str:
    src = re.sub(r"^\s*#version\s+450\s+core\s*$", "", src, flags=re.M)
    return "#version 300 es\nprecision highp float;precision highp int;\n" + _minify_glsl(src)


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    sh = root / "shaders"
    common = re.sub(r"^\s*#version\s+450\s+core\s*$", "", (sh / "common.glsl").read_text(), flags=re.M)

    quad = (sh / "quad.vert").read_text().replace(
        "vec2((gl_VertexID & 1) << 2, (gl_VertexID & 2) << 1)",
        "vec2(float((gl_VertexID & 1) << 2), float((gl_VertexID & 2) << 1))",
    )
    scene = (HERE / "scene.frag").read_text()
    vol = (sh / "volumetric.frag").read_text().replace(
        "float sceneDepth = texture(uSceneTex, vUV).a;",
        "float sceneDepth = texture(uSceneTex, vUV).a * 90.0;",
    )
    blur = (sh / "blur.frag").read_text().replace("float[](", "float[5](")
    post = (
        (sh / "post.frag")
        .read_text()
        .replace(
            "uniform float uCocScale;",
            "uniform float uCocScale;\nuniform int uBloom;",
        )
        .replace("float cDepth = base.a;", "float cDepth = base.a * 90.0;")
        .replace("abs(s.a - uFocusDist)", "abs(s.a * 90.0 - uFocusDist)")
        .replace("s.a >= cDepth", "s.a * 90.0 >= cDepth")
        .replace(
            "abs(s.a - uFocusDist) / max(s.a, 0.5)",
            "abs(s.a * 90.0 - uFocusDist) / max(s.a * 90.0, 0.5)",
        )
        .replace("hdr += bloom * 0.25;", "if (uBloom != 0) hdr += bloom * 0.25;")
    )

    shaders = [
        _to_es3(quad),
        _to_es3(common + "\n" + scene),
        _to_es3(common + "\n" + vol),
        _to_es3(blur),
        _to_es3(post),
    ]
    packed = gzip.compress(
        json.dumps(shaders, separators=(",", ":")).encode("utf-8"),
        compresslevel=9,
        mtime=0,
    )
    js = (HERE / "render.js").read_text().replace(
        "PACKED", base64.b64encode(packed).decode("ascii")
    )
    # Strip standalone JS comments and leading indentation while keeping base64 intact
    js = re.sub(r"^[ \t]+", "", js, flags=re.M)
    js = re.sub(r"^//.*\n", "", js, flags=re.M)
    return js, "loadDemo();"
