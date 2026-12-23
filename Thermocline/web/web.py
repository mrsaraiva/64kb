"""Web build plugin for Demo 29 · Thermocline (WebGL 2 and WebGPU editions)."""

import hashlib
import importlib.util
import json
import re
from pathlib import Path

# Load this demo's own copy. Another demo may carry a different kit version.
_spec = importlib.util.spec_from_file_location(
    "thermocline_kit", Path(__file__).resolve().parents[1] / "tools/kit/pack.py"
)
kit = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kit)

# Optimize the synth for size. Bulk memory lowers buffer clears to memory.fill
# even with Clang 18.
WASM_FLAGS = ("-Oz", "-mbulk-memory")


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
        "layout(binding=2) uniform sampler2DArray sea;",
        "uniform highp sampler2DArray sea;",
    )
    s = s.replace("material*.25,11.", "material*.25,3.")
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


def shrink(s):
    # inline immediately used loads
    def fn(m):
        s = m[0]
        for _ in range(3):
            lines = s.splitlines()
            for i, l in enumerate(lines):
                g = re.fullmatch(r"\s*let (_e\d+) = (.+);", l)
                if not g:
                    continue
                var, expr = g.groups()
                if not re.fullmatch(r"[\w.]+|\(\*\w+\)(\.\w+)?", expr):
                    continue
                pat = r"\b" + var + r"\b"
                j = i + 1
                while (
                    j < len(lines)
                    and (not lines[j] or "let _e" in lines[j])
                    and not re.search(pat, lines[j])
                ):
                    j += 1
                if (
                    j < len(lines)
                    and re.search(pat, lines[j])
                    and not re.search(pat, "\n".join(lines[j + 1 :]))
                ):
                    lines[j] = re.sub(pat, expr, lines[j])
                    lines[i] = ""
            s = "\n".join(l for l in lines if l)
        return s

    s = re.sub("fn .*?\n}", fn, s, flags=re.S)
    s = re.sub(r"vec(\d)<([fui])32>", r"vec\1\2", s)
    s = re.sub(r"\s+", r" ", s)
    s = re.sub(r"\s*([(){}=;,:*+/<>@&|\[\]])\s*", r"\1", s)
    return s


def _script(web: Path, *names: str) -> str:
    return "\n".join((web / name).read_text() for name in names)


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    """WebGL 2 edition: Thermocline.html."""
    sh = root / "shaders"
    web = root / "web"
    sea = (sh / "sea.comp").read_text()
    spectrum = sea[sea.index("vec2 cis") : sea.index("vec2 drift")]
    history = sea[sea.index("void history") : sea.index("void main")]
    history = history.replace(
        "imageStore(sea,ivec3(p,11),vec4(wake*.36));", "field=vec4(wake*.36);"
    )
    glsl = [
        _adapt_vert((sh / "quad.vert").read_text()),
        _adapt_noise_frag((sh / "noise3d.comp").read_text()),
        _adapt_cloud_frag((sh / "clouds.frag").read_text()),
        _adapt_main_frag((sh / "thermocline.frag").read_text()),
        _adapt_post_frag((sh / "post.frag").read_text()),
        _minify_glsl(
            (web / "fft.frag")
            .read_text()
            .replace("// SPECTRUM", spectrum)
            .replace("// HISTORY", history)
        ),
    ]
    js = _script(web, "demo.js", "fft.js", "render.js")
    return js.replace("GLSL", json.dumps(glsl)), "loadDemo();"


def build_renderer_webgpu(root: Path, work: Path) -> tuple[str, str]:
    """WebGPU edition: Thermocline.webgpu.html."""
    sh = root / "shaders"
    web = root / "web"
    wgsl = []
    for name in ["noise3d.comp", "sea", "clouds.frag", "thermocline.frag", "post.frag"]:
        src = ((web if name == "sea" else web / "wgsl") / (name + ".wgsl")).read_text()
        if name != "sea" and not src.splitlines()[0].endswith(
            hashlib.sha256((sh / name).read_bytes()).hexdigest()
        ):
            raise ValueError(
                f"Stale WGSL for {name}. Run python3 Thermocline/tools/wgsl/generate.py"
            )
        wgsl.append(shrink(re.sub("//.*", "", src)))
    js = _script(web, "demo.js", "gpu.js")
    return js.replace("WGSL", json.dumps(wgsl)), "loadDemo();"


def pack_player(html: str) -> str:
    return kit.gzip_page(html, "Thermocline")
