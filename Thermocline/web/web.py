"""Web build plugin for Demo 29 · Thermocline (WebGL 2 + WASM)."""

import base64
import gzip
import json
import re
from pathlib import Path


def _minify_glsl(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    src = re.sub(r"//[^\n]*", "", src)
    out = []
    for line in src.splitlines():
        s = line.strip()
        if not s:
            continue
        if s.startswith("#"):
            if out and not out[-1].endswith("\n"):
                out.append("\n")
            out.append(re.sub(r"\s+", " ", s) + "\n")
        else:
            s = re.sub(r"\s+", " ", s)
            s = re.sub(r"\s*([{}();,=+\-*/<>!&|?:~^%\[\]])\s*", r"\1", s)
            if out and not out[-1].endswith(("\n", "{", "}", ";", ",")):
                prev_ch = out[-1][-1]
                cur_ch = s[0]
                if (prev_ch.isalnum() or prev_ch == "_") and (
                    cur_ch.isalnum() or cur_ch == "_"
                ):
                    out.append(" ")
            out.append(s)
    return "".join(out)


def _fix_es300_arrays(src: str) -> str:
    # ESSL 3.00 requires explicit array sizes in constructor expressions.
    return re.sub(
        r"\b(\w+)\s+(\w+)\[(\d+)\]\s*=\s*\1\[\]\(",
        r"\1 \2[\3]=\1[\3](",
        src,
    )


def _adapt_vert(raw: str) -> str:
    s = raw.replace("#version 450 core", "#version 300 es\nprecision highp float;")
    return _minify_glsl(s)


def _adapt_noise_frag(raw: str) -> str:
    s = re.sub(
        r"#version 450 core.*?uniform int u_mode;",
        "#version 300 es\nprecision highp float;\nprecision highp int;\n"
        "out vec4 fragColor;\nuniform int u_mode;\nuniform int u_z;",
        raw,
        count=1,
        flags=re.S,
    )
    s = s.replace(
        "ivec3 gid = ivec3(gl_GlobalInvocationID);",
        "ivec3 gid = ivec3(int(gl_FragCoord.x), int(gl_FragCoord.y), u_z);",
    )
    s = re.sub(r"if\s*\(\s*any\s*\(\s*greaterThanEqual.*?\)\s*\)\s*return;", "", s)
    s = re.sub(
        r"imageStore\([^,]+,\s*[^,]+,\s*(.+)\);",
        r"fragColor = \1;",
        s,
    )
    return _minify_glsl(s)


def _adapt_cloud_frag(raw: str) -> str:
    s = raw.replace(
        "#version 450 core",
        "#version 300 es\nprecision highp float;\nprecision highp int;\n"
        "precision highp sampler3D;\nuniform int u_ldr;",
    )
    s = _fix_es300_arrays(s)
    s = s.replace(
        "fragCloud = vec4(max(cloudLight, vec3(0.0)), clamp(transOut, 0.0, 1.0));",
        "vec3 outC = max(cloudLight, vec3(0.0));\n"
        "if (u_ldr != 0) outC = outC / (1.0 + outC);\n"
        "fragCloud = vec4(outC, clamp(transOut, 0.0, 1.0));",
    )
    return _minify_glsl(s)


def _adapt_main_frag(raw: str) -> str:
    s = raw.replace(
        "#version 450 core",
        "#version 300 es\nprecision highp float;\nprecision highp int;\n"
        "uniform int u_ldr;\n"
        "vec3 unpackHDR(vec3 c) { return (u_ldr != 0) ? c / max(1.0 - c, vec3(0.015)) : c; }",
    )
    s = _fix_es300_arrays(s)
    s = s.replace(
        "vec3 cloudLight = cSamp.rgb;",
        "vec3 cloudLight = unpackHDR(cSamp.rgb);",
    )
    s = s.replace(
        "fragColor = vec4(max(finalCol, vec3(0.0)), 1.0);",
        "vec3 outC = max(finalCol, vec3(0.0));\n"
        "if (u_ldr != 0) outC = outC / (1.0 + outC);\n"
        "fragColor = vec4(outC, 1.0);",
    )
    return _minify_glsl(s)


def _adapt_post_frag(raw: str) -> str:
    s = raw.replace(
        "#version 450 core",
        "#version 300 es\nprecision highp float;\nprecision highp int;",
    )
    s = s.replace(
        "uniform int u_flip;",
        "uniform int u_bloom;\nuniform int u_ldr;\n"
        "vec3 unpackHDR(vec3 c) { return (u_ldr != 0) ? c / max(1.0 - c, vec3(0.015)) : c; }",
    )
    s = _fix_es300_arrays(s)
    s = s.replace(
        "vec2 uv = (u_flip != 0) ? vec2(v_uv.x, 1.0 - v_uv.y) : v_uv;",
        "vec2 uv = v_uv;",
    )
    s = s.replace(
        "vec3 col = texture(u_scene, uv).rgb;",
        "vec3 col = unpackHDR(texture(u_scene, uv).rgb);",
    )
    s = s.replace(
        "vec3 bloom = vec3(0.0);",
        "if (u_bloom != 0) {\n    vec3 bloom = vec3(0.0);",
    )
    s = s.replace(
        "vec3 s = texture(u_scene, clamp(uv + taps[i].xy * texel, vec2(0.001), vec2(0.999))).rgb;",
        "vec3 s = unpackHDR(texture(u_scene, clamp(uv + taps[i].xy * texel, vec2(0.001), vec2(0.999))).rgb);",
    )
    s = s.replace(
        "col += (bloom / 6.411) * 0.45;",
        "col += (bloom / 6.411) * 0.45;\n    }",
    )
    return _minify_glsl(s)


def prepare_music(src: Path, work: Path) -> Path:
    return Path(__file__).resolve().parent / "synth.c"


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    sh = root / "shaders"
    shaders = [
        _adapt_vert((sh / "quad.vert").read_text(encoding="utf-8")),
        _adapt_noise_frag((sh / "noise3d.comp").read_text(encoding="utf-8")),
        _adapt_cloud_frag((sh / "clouds.frag").read_text(encoding="utf-8")),
        _adapt_main_frag((sh / "thermocline.frag").read_text(encoding="utf-8")),
        _adapt_post_frag((sh / "post.frag").read_text(encoding="utf-8")),
    ]
    blob = gzip.compress(
        json.dumps(shaders, separators=(",", ":")).encode("utf-8"),
        compresslevel=9,
        mtime=0,
    )
    packed = base64.b64encode(blob).decode("ascii")
    js = (Path(__file__).resolve().parent / "render.js").read_text(encoding="utf-8")
    js = re.sub(r"^[ \t]+", "", js, flags=re.M)
    js = re.sub(r"^//.*\n", "", js, flags=re.M)
    return js.replace("PACKED", packed), "loadDemo();"
