"""Web build plugin for Demo 25: Glassworks (WebGL 2 + WebAssembly)."""
import base64
import gzip
import json
import re
from pathlib import Path

ES_HEADER = "#version 300 es\nprecision highp float;\nprecision highp int;\n"


def _strip_comments(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    src = re.sub(r"//[^\n]*", "", src)
    return src


def _minify_glsl(src: str) -> str:
    src = _strip_comments(src)
    out = []
    for raw in src.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("#"):
            line = re.sub(r"\s+", " ", line)
            out.append("\n" + line + "\n")
        else:
            line = re.sub(r"\s+", " ", line)
            line = re.sub(r"\s*([{}()\[\];,=<>!&|?:*/])\s*", r"\1", line)
            line = re.sub(r"(?<![+-])\s*([+-])\s*(?![+-])", r"\1", line)
            out.append(line + " ")
    text = "".join(out)
    text = re.sub(r"[ \t]*\n[ \t]*", "\n", text)
    return re.sub(r"\n+", "\n", text).strip() + "\n"


def _clean_gl450_to_es300(src: str, common: str) -> str:
    uses_common = '#include "common.glsl"' in src
    src = re.sub(r'^\s*#version\s+450\s+core\s*$', "", src, flags=re.M)
    src = re.sub(r'^\s*#include\s+"common\.glsl"\s*$', "", src, flags=re.M)
    src = re.sub(r"layout\s*\([^)]*\)\s*(?=in\b|out\b|uniform\b)", "", src)
    body = (common + "\n" + src) if uses_common else src
    return ES_HEADER + _minify_glsl(body)


def _adapt_caustics_frag(comp_src: str, common: str) -> str:
    src = re.sub(r'^\s*#version\s+450\s+core\s*$', "", comp_src, flags=re.M)
    src = re.sub(r'^\s*#include\s+"common\.glsl"\s*$', "", src, flags=re.M)
    src = re.sub(r"layout\s*\([^)]*\)\s*in\s*;", "", src)
    src = re.sub(
        r"layout\s*\([^)]*\)\s*uniform\s+writeonly\s+image2DArray\s+uPhotonGrid\s*;",
        "out vec4 oColor;",
        src,
    )
    src = src.replace(
        "ivec3 gid = ivec3(gl_GlobalInvocationID);",
        "ivec2 fc = ivec2(gl_FragCoord.xy);\n"
        "ivec3 gid = ivec3(fc.x & 255, fc.y & 255, (fc.y >> 8) * 3 + (fc.x >> 8));",
    )
    src = src.replace(
        "if (gid.x >= 256 || gid.y >= 256 || gid.z >= 6) return;",
        "if (gid.z >= 6) { oColor = vec4(0.0); return; }",
    )
    src = re.sub(r"imageStore\s*\(\s*uPhotonGrid\s*,\s*gid\s*,\s*(.*)\)\s*;", r"oColor = \1;", src)
    return ES_HEADER + _minify_glsl(common + "\n" + src)


def _adapt_splat_vert(vert_src: str, common: str) -> str:
    src = re.sub(r'^\s*#version\s+450\s+core\s*$', "", vert_src, flags=re.M)
    src = re.sub(r'^\s*#include\s+"common\.glsl"\s*$', "", src, flags=re.M)
    src = re.sub(
        r"layout\s*\([^)]*\)\s*uniform\s+sampler2DArray\s+uPhotonGrid\s*;",
        "uniform sampler2D uPhotonGrid;",
        src,
    )
    src = re.sub(r"layout\s*\([^)]*\)\s*(?=out\b)", "", src)
    src = re.sub(
        r"texelFetch\s*\(\s*uPhotonGrid\s*,\s*ivec3\s*\(\s*(\w+)\s*,\s*k\s*\)\s*,\s*0\s*\)",
        r"texelFetch(uPhotonGrid, ivec2((k % 3) * 256, (k / 3) * 256) + \1, 0)",
        src,
    )
    return ES_HEADER + _minify_glsl(common + "\n" + src)


def _adapt_post_frag(post_src: str, common: str) -> str:
    src = post_src.replace(
        "uniform vec2  uResolution;",
        "uniform vec2 uResolution;\nuniform int uBloomOn;",
    )
    src = src.replace(
        "hdr += bloom * 0.30;",
        "hdr += bloom * (0.30 * float(uBloomOn));",
    )
    return _clean_gl450_to_es300(src, common)


def prepare_music(src: Path, work: Path) -> Path:
    return Path(__file__).resolve().parent / "synth.c"


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    sh_dir = root / "shaders"
    common = (sh_dir / "common.glsl").read_text()

    qv = _clean_gl450_to_es300((sh_dir / "quad.vert").read_text(), common)
    cf = _adapt_caustics_frag((sh_dir / "caustics.comp").read_text(), common)
    sv = _adapt_splat_vert((sh_dir / "caustics_splat.vert").read_text(), common)
    sf = _clean_gl450_to_es300((sh_dir / "caustics_splat.frag").read_text(), common)
    rf = _clean_gl450_to_es300((sh_dir / "caustics_resolve.frag").read_text(), common)
    scf = _clean_gl450_to_es300((sh_dir / "scene.frag").read_text(), common)
    bf = _clean_gl450_to_es300((sh_dir / "bloom.frag").read_text(), common)
    pf = _adapt_post_frag((sh_dir / "post.frag").read_text(), common)

    packed = gzip.compress(
        json.dumps([qv, cf, sv, sf, rf, scf, bf, pf], separators=(",", ":")).encode(),
        compresslevel=9,
        mtime=0,
    )
    b64 = base64.b64encode(packed).decode()
    js = (Path(__file__).resolve().parent / "render.js").read_text().replace("PACKED", b64)
    return js, "loadDemo();"
