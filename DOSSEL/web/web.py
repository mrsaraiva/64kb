"""Web build plugin for Demo 40 · DOSSEL (WebGL 2 + WASM edition)."""

import importlib.util
import json
import re
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "dossel_kit", Path(__file__).resolve().parents[1] / "tools/kit/pack.py"
)
kit = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kit)

# Match src/score.asm IEEE-754 scalar float32 evaluation order bit for bit.
WASM_FLAGS = ("-Oz", "-mbulk-memory", "-fno-vectorize", "-fno-slp-vectorize")

KIND_ID = {"EV_DRIP": 0, "EV_SABIA": 1, "EV_CICADA": 2, "EV_GUST": 3}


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
    rows = _parse_events(events_inc)
    vecs = ",".join(
        f"vec4({float(t)},{KIND_ID[kind]},{int(loc)},{float(amp)})"
        for t, kind, loc, amp in rows
    )
    return f"const int NEV={len(rows)};\nconst vec4 EV[{len(rows)}]=vec4[{len(rows)}]({vecs});\n"


def prepare_music(src: Path, work: Path) -> Path:
    rows = _parse_events(src / "events.inc")
    macro = "#define EVENTS_TABLE " + ",".join(
        f"{{{float(t)}f,{kind},{int(loc)},{float(amp)}f}}"
        for t, kind, loc, amp in rows
    )
    synth_src = (Path(__file__).resolve().parent / "synth.c").read_text()
    out = work / "dossel_synth.c"
    out.write_text(macro + "\n" + synth_src)
    return out


def _adapt_glsl(src: str, name: str) -> str:
    s = re.sub(r"layout\((?:location|binding)=\d+\)\s*uniform\b", "uniform", src)
    if name == "common.glsl":
        # Host header injects ECO and PS macros per mode (?eco vs full).
        s = re.sub(r"#ifndef ECO[\s\S]*?#endif\s*#ifndef PS[\s\S]*?#endif\s*", "", s)
    elif name == "finish.frag":
        # Canvas is already right-side up (flip = 0); U.w toggles the 12-tap bloom.
        s = s.replace("if(mod(U.w,2.)>.5)uv.y=1.-uv.y;", "")
        s = s.replace("vec3 b=vec3(0.);", "if(mod(U.w,2.)>.5){vec3 b=vec3(0.);")
        s = s.replace("c=mix(c,b/w,.14);", "c=mix(c,b/w,.14);}")
    return kit.minify(s)


def build_renderer(root: Path, work: Path) -> tuple[str, str]:
    sh = root / "shaders"
    web = root / "web"
    # common.glsl is shared once in GLSL[0], never duplicated per stage!
    common = _adapt_glsl(
        _events_glsl(root / "src/events.inc") + (sh / "common.glsl").read_text(),
        "common.glsl",
    )
    stages = [
        "quad.vert",
        "droplets.vert",
        "noise.frag",
        "canopy.frag",
        "scene.frag",
        "droplets.frag",
        "mist.frag",
        "composite.frag",
        "finish.frag",
        "relief.frag",
        "shoots.frag",
    ]
    glsl = [common, *(_adapt_glsl((sh / name).read_text(), name) for name in stages)]
    js = (web / "demo.js").read_text() + "\n" + (web / "render.js").read_text()
    return js.replace("GLSL", json.dumps(glsl)), "loadDemo();"


def pack_player(html: str) -> str:
    return kit.gzip_page(html, "Dossel")
