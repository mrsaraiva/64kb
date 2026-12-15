"""WebGL 2 + WASM build plugin for Demo 27: Solaris."""

import base64
import gzip
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def prepare_music(src: Path, work: Path) -> Path:
    return HERE / "synth.c"


def _to_es300(src: str, is_frag: bool, is_post: bool) -> str:
    src = src.replace("#version 450 core", "").strip()
    if is_post:
        # Support Bloom on/off toggle in WebGL 2 via uBloomAmt uniform
        src = src.replace(
            "uniform float uFlipY;",
            "uniform float uFlipY;\nuniform float uBloomAmt;",
        ).replace("hdr += bloom * 0.50;", "hdr += bloom * uBloomAmt;")
    hdr = "#version 300 es\n"
    if is_frag:
        hdr += "precision highp float;\nprecision highp int;\n"
    return hdr + src


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    sys.path.insert(0, str(root / "tools"))
    from pack_shaders import minify_glsl

    sh_dir = root / "shaders"
    names = ["quad.vert", "scene.frag", "resolve.frag", "bloom.frag", "post.frag"]
    shaders = []
    for name in names:
        raw = (sh_dir / name).read_text(encoding="utf-8")
        es = _to_es300(raw, name.endswith(".frag"), name == "post.frag")
        shaders.append(minify_glsl(es))

    packed = gzip.compress(
        json.dumps(shaders, separators=(",", ":")).encode("utf-8"), mtime=0
    )
    js = (HERE / "render.js").read_text(encoding="utf-8")
    js = js.replace("PACKED", base64.b64encode(packed).decode("ascii"))
    return js, "loadDemo();"
