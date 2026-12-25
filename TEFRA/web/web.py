"""Web build plugin for Demo 38 · TEFRA (WebGL 2 + WASM edition)."""

import importlib.util
import json
import re
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "tefra_kit", Path(__file__).resolve().parents[1] / "tools/kit/pack.py"
)
kit = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kit)

# Match src/score.asm IEEE-754 scalar float32 evaluation order bit for bit.
WASM_FLAGS = ("-Oz", "-mbulk-memory", "-fno-vectorize", "-fno-slp-vectorize")


def _parse_events(events_inc: Path) -> list[tuple[str, str, str, str]]:
    rows = re.findall(
        r"^\s*event\s+([\d.]+),\s*(\w+),\s*(\d+),\s*([\d.]+)",
        events_inc.read_text(),
        re.M,
    )
    if not rows:
        raise ValueError(f"No events parsed from {events_inc}")
    return rows


def _events_glsl(events_inc: Path) -> str:
    bursts = [
        (t, vent, height)
        for t, _kind, vent, height in _parse_events(events_inc)
        if float(height) > 0
    ]
    return (
        f"const int BURSTS={len(bursts)};\n"
        f"const vec3 BURST[{len(bursts)}]=vec3[{len(bursts)}]("
        + ",".join(f"vec3({float(t)},{float(v)},{float(h)})" for t, v, h in bursts)
        + ");\n"
    )


def prepare_music(src: Path, work: Path) -> Path:
    rows = _parse_events(src / "events.inc")
    macro = "#define EVENTS_TABLE " + ",".join(
        f"{{{float(t)}f,{kind},{int(vent)},{float(h)}f}}"
        for t, kind, vent, h in rows
    )
    synth_src = (Path(__file__).resolve().parent / "synth.c").read_text()
    out = work / "tefra_synth.c"
    out.write_text(macro + "\n" + synth_src)
    return out


def _adapt_glsl(src: str, name: str) -> str:
    s = re.sub(r"layout\((?:location|binding)=\d+\)\s*uniform\b", "uniform", src)
    if name == "plume.frag":
        s = s.replace("ivec2(gl_FragCoord.xy)*2", "ivec2(gl_FragCoord.xy)*PS")
    elif name == "composite.frag":
        s = s.replace("texelFetch(t_dist,q*2,0)", "texelFetch(t_dist,q*PS,0)")
    elif name == "finish.frag":
        # Canvas is already right-side up (flip = 0); U.w toggles the 12-tap bloom.
        s = s.replace("if(U.w>.5)uv.y=1.-uv.y;", "")
        s = s.replace("vec3 b=vec3(0);", "if(U.w>.5){vec3 b=vec3(0);")
        s = s.replace("c=mix(c,b/w,.15);", "c=mix(c,b/w,.15);}")
    return kit.minify(s)


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    sh = root / "shaders"
    web = root / "web"
    common = _adapt_glsl(
        _events_glsl(root / "src/events.inc") + (sh / "common.glsl").read_text(),
        "common.glsl",
    )
    stages = [
        "quad.vert",
        "spatter.vert",
        "noise.frag",
        "field.frag",
        "glow.frag",
        "scene.frag",
        "spatter.frag",
        "plume.frag",
        "composite.frag",
        "finish.frag",
    ]
    glsl = [common, *(_adapt_glsl((sh / name).read_text(), name) for name in stages)]
    js = (web / "demo.js").read_text() + "\n" + (web / "render.js").read_text()
    return js.replace("GLSL", json.dumps(glsl)), "loadDemo();"


def pack_player(html: str) -> str:
    return kit.gzip_page(html, "Tefra")
