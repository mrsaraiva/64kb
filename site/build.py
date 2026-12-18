"""Build offline players and the static gallery from native demo sources."""

import base64, gzip, importlib.util, json, re, shutil, struct, subprocess, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / "dist"
WORK = HERE / "build"
GALLERY = HERE / "gallery"
ENGINES = HERE / "engines"

sys.path.insert(0, str(ENGINES))
sys.path.insert(0, str(ROOT / "Perihelion" / "web"))
import film, perihelion


def shader(src, demo, name):
    # Translate the small GLSL 450 subset used by the demos to GLSL ES.
    s = (src / name).read_text()
    if (src / "common.glsl").exists():
        if demo == "Sertao" and name == "finish.frag":
            s = (src / "lettering.glsl").read_text() + s
        if demo == "Carillon" and name.endswith(".vert"):
            s = (src / "camera.glsl").read_text() + s
        if demo == "Palimpsest" and name == "finish.frag":
            s = (
                (src / "paper.glsl").read_text()
                + (src / "lettering.glsl").read_text()
                + s
            )
        s = film.adapt((src / "common.glsl").read_text() + s, name, demo)
    s = re.sub(r"layout\(.*?\)\s*uniform", "uniform", s)
    if name == "finish.frag":
        s = s.replace(
            "vec2 p=(gl_FragCoord.xy",
            "vec2 p=(vec2(gl_FragCoord.x,float(res.z)-gl_FragCoord.y)",
        )
    init = []
    s = s.replace("j*9,-64", "j*9.,-64").replace("if(j<10){", "if(j<10.){")

    s = re.sub(r"V\((11|12|18)\+b,", r"V(\1.+b,", s)
    s = s.replace("dim=res.yz", "dim=vec2(res.yz)")
    if demo == "Aquarela":
        s = s.replace("j*3,-13", "j*3.,-13")
    if demo == "AfterHours" and name == "shade.frag":
        s = s.replace("sign(", "marquee(")
    # ES requires floating point literals at float argument positions.
    functions = re.findall(r"\b(?:bool|void|float) (\w+)\(([^)]*)\)\s*\{", s)
    for name, args in functions:
        types = args.split(",")
        for m in reversed(list(re.finditer(r"\b" + name + r"\(", s))):
            depth = 0
            start = m.end()
            idx = 0
            changes = []
            for pos in range(start, len(s)):
                ch = s[pos]
                if depth == 0 and ch in ",)":
                    arg = s[start:pos]
                    if (
                        idx < len(types)
                        and types[idx].strip().startswith("float")
                        and re.fullmatch(r" *-?\d+", arg)
                    ):
                        changes.append(pos)
                    if ch == ")":
                        break
                    start = pos + 1
                    idx += 1
                if ch == "(":
                    depth += 1
                if ch == ")":
                    depth -= 1
            for pos in reversed(changes):
                s = s[:pos] + "." + s[pos:]

    def hoist(m):
        init.append(m[2])
        return m[1] + " " + ",".join(re.findall(r"\b(\w+)=", m[2])) + ";"

    s = re.sub(r"^(float|V) (\w+=.*?;)$", hoist, s, flags=re.M)
    s = s.replace("void main(){", "void main(){" + "".join(init))
    return "#version 300 es\nprecision highp float;precision highp int;\n" + s


def synth(src, seconds, loop):
    subprocess.run(
        ["nasm", "-fbin", src / "song.inc", "-o", WORK / "song.bin"], check=True
    )
    asm = (src / "score.asm").read_text()
    if src.parent.name == "LastLighthouse":
        # NASM stores the rain envelope after the 512 four-channel rows.
        data = (WORK / "song.bin").read_bytes()
        rows = seconds * 8
        rain = struct.unpack(f"<{rows}f", data[4 * rows :])
        with (WORK / "data.h").open("w") as out:
            print("#define N", 48000 * seconds, file=out)
            for key, values in re.findall(r"^(\w+):?\s+dd (.*)", asm, re.M):
                typ = "unsigned" if key == "increments" else "float"
                if "," in values:
                    print(f"static const {typ} {key}[]={{ {values} }};", file=out)
                else:
                    print(f"static const {typ} {key}={values};", file=out)
            print(
                "static const float rain[]={" + ",".join(map(str, rain)) + "};",
                file=out,
            )
            print(
                "static const unsigned char song[]={"
                + ",".join(map(str, data[: 4 * rows]))
                + "};",
                file=out,
            )
        return compile_music(src, ROOT / "LastLighthouse" / "web" / "lighthouse.c")
    params = "increments left right decay rise ".split() + (
        ["modulation"] if loop else ["indexDepth"]
    )
    with (WORK / "data.h").open("w") as out:
        print("#define N", 48000 * seconds, file=out)
        print("#define LOOP", int(loop), file=out)
        print("#define DELAY", re.search(r"add r12d,(\d+)", asm)[1], file=out)
        if not loop:
            print(
                "#define BASS", re.search(r"lea eax,\[rsi\*(\d+)\]", asm)[1], file=out
            )
        for name in params:
            nums = re.search("^" + name + r":?\s+dd (.*)", asm, re.M)[1]
            print(
                "static const",
                "unsigned" if name == "increments" else "float",
                name + "[]={" + nums + "};",
                file=out,
            )
        for name in ["wet", "release", "gain"] + (
            ["tri", "pulse", "glide"] if loop else ["rev"]
        ):
            print(
                "static const float",
                name + "=" + re.search("^" + name + r" dd (.*)", asm, re.M)[1] + ";",
                file=out,
            )
        print(
            "static const unsigned char song[]={"
            + ",".join(map(str, (WORK / "song.bin").read_bytes()))
            + "};",
            file=out,
        )
    return compile_music(src, ENGINES / "audio.c")


def compile_music(src, engine, extra_flags=()):
    wasm = WORK / (src.parent.name + ".wasm")
    subprocess.run(
        [
            "clang",
            "--target=wasm32",
            "-O3",
            "-nostdlib",
            "-ffp-contract=off",
            *extra_flags,
            "-I",
            WORK,
            "-I",
            ROOT / "Sertao" / "web",
            "-Wl,--no-entry,--allow-undefined,--export=render,--strip-all",
            engine,
            "-o",
            wasm,
        ],
        check=True,
    )
    return base64.b64encode(wasm.read_bytes()).decode()


def terra_score():
    # The clip uses Terra de Dentro. The native working tree has another score.
    # Sertao/web/terra carries this revision directly for builds without full Git history.
    folder = ROOT / "Sertao" / "web" / "terra"
    if folder.exists():
        return folder
    folder = WORK / "terra"
    folder.mkdir(exist_ok=True)
    for name in ("score.asm", "part.inc", "bow.inc"):
        data = subprocess.check_output(
            [
                "git",
                "show",
                "39f2acbb9053af4ce7dce897abae5ffa16c81c82:Sertao/src/" + name,
            ],
            cwd=HERE,
        )
        (folder / name).write_bytes(data)
    return folder


def sertao(src, shaders):
    data = gzip.compress(json.dumps(shaders, separators=(",", ":")).encode(), mtime=0)
    grids = []
    for block in (src / "surfaces.inc").read_text().split("closeBatches:"):
        grids.append(
            [
                list(map(int, row.split(",")))
                for row in re.findall(r"dd (\d+,\d+,\d+,\d+)", block)
            ]
        )
    return (
        (ROOT / "Sertao" / "web" / "sertao.js")
        .read_text()
        .replace("PACKED", base64.b64encode(data).decode())
        .replace("GRIDS", json.dumps(grids, separators=(",", ":")))
    )


def load_web_plugin(root):
    path = root / "web" / "web.py"
    if not path.exists():
        return None
    spec = importlib.util.spec_from_file_location(f"web_{root.name}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def build():
    for folder in [OUT, WORK]:
        folder.mkdir(exist_ok=True)
    entries = json.loads((HERE / "catalog.json").read_text())
    terrain = None
    for item in entries:
        demo = item["dir"]
        root = ROOT / demo
        src = root / "src"
        plugin = load_web_plugin(root)
        cinematic = item.get("film", False)
        files = ["screen.vert", "shade.frag", "finish.frag"]
        startup = None
        if plugin and hasattr(plugin, "build_renderer"):
            files = []
            renderer, startup = plugin.build_renderer(root, WORK)
            flags = ("-fno-builtin",) if demo in ("Solaris", "NightShift") else ()
            if demo == "Thermocline":
                # Lower buffer clears to memory.fill even with Clang 18.
                flags = ("-mbulk-memory",)
            music = compile_music(src, plugin.prepare_music(src, WORK), flags)
        elif demo == "Perihelion":
            files = []
            renderer = perihelion.build(src, WORK)
            music = compile_music(src, ROOT / "Perihelion" / "web" / "orbit.c")
        elif demo == "Sertao":
            files.extend(["geometry.vert", "matter.frag"])
            terrain = terra_score()
            film.score(terrain, WORK, item["seconds"])
            music = compile_music(src, ENGINES / "film.c")
        elif cinematic:
            files.append("geometry.vert")
            notes = film.score(src, WORK, item["seconds"])
            music = compile_music(src, ENGINES / "film.c")
            renderer = (ENGINES / "film.js").read_text()
            renderer = renderer.replace(
                "NOTES", json.dumps(notes, separators=(",", ":"))
            )
            renderer = renderer.replace(
                "INDEXED", json.dumps(demo in ("Carillon", "Palimpsest"))
            )
            batches = re.findall(
                r"dd (\d+,\d+,\d+,\d+)", (src / "surfaces.inc").read_text()
            )
            renderer = renderer.replace(
                "BATCHES", "[" + ",".join("[" + b + "]" for b in batches) + "]"
            )
            renderer = renderer.replace(
                "SHADOW", json.dumps(demo in ("PaperTiger", "Palimpsest", "Carillon"))
            ).replace("ADDITIVE", json.dumps(demo == "Hadal"))
        else:
            renderer = (ENGINES / "pixel.js").read_text()
            if plugin and hasattr(plugin, "prepare_music"):
                music = compile_music(src, plugin.prepare_music(src, WORK))
            elif demo == "Aquarela":
                film.score(src, WORK, item["seconds"])
                music = compile_music(src, ENGINES / "film.c")
            else:
                music = synth(src, item["seconds"], demo == "PocketUniverse")
        shaders = [
            plugin.adapt_shader(shader(src, demo, file), file)
            if plugin and hasattr(plugin, "adapt_shader")
            else shader(src, demo, file)
            for file in files
        ]
        template = (GALLERY / "player.html").read_text()
        if demo == "Sertao":
            renderer = sertao(src, shaders)
            shaders = []
        if "warning" in item:
            template = template.replace(
                '<output id="errorText">',
                "<small>" + item["warning"] + '</small><output id="errorText">',
            )

        html = (
            template.replace("DEFER_CONTEXT", json.dumps(getattr(plugin, "DEFER_CONTEXT", False)))
            .replace("RENDERER", renderer)
            .replace(
                "STARTUP",
                startup
                if startup
                else "loadOrbit();"
                if demo == "Perihelion"
                else "loadTerrain();"
                if demo == "Sertao"
                else "showCover();",
            )
            .replace("ASPECT", str(item["grid"][0] / item["grid"][1]))
            .replace("SAMPLING", "auto" if cinematic else "pixelated")
            .replace("PRESSED", json.dumps(cinematic))
            .replace(
                "EFFECT",
                "Paper on"
                if demo == "Palimpsest"
                else "Bloom on"
                if cinematic
                else "CRT off",
            )
            .replace("SCALE", "1" if cinematic else "3")
            .replace("SHADERS", json.dumps(shaders))
            .replace("AUDIO64", music)
            .replace(
                "CONFIG", json.dumps([*item["grid"], item["seconds"], item["cover"]])
            )
            .replace("TITLE", item["title"])
        )
        # Leave embedded shader strings untouched. The terrain player needs
        # the space otherwise occupied by indentation and JS comment lines.
        if demo == "Sertao":
            html = re.sub(r"^[ \t]+", "", html, flags=re.M)
            html = re.sub(r"^//.*\n", "", html, flags=re.M)
        if plugin and hasattr(plugin, "pack_player"):
            html = plugin.pack_player(html)
        size = len(html.encode())
        if size > 65536:
            raise ValueError(f"{demo} exceeds limit at {size} bytes")
        print(demo, size)
        item["bytes"] = size
        (OUT / (demo + ".html")).write_text(html)
        item["ext"] = ".webp" if cinematic else ".png"
        for key in ["hero", "thumb"]:
            image = root / "docs" / (item[key] + (".jpg" if cinematic else ".png"))
            dest = OUT / (demo + "-" + key + item["ext"])
            if cinematic:
                width = 1280 if key == "hero" else 640
                if shutil.which("cwebp"):
                    subprocess.run(
                        [
                            "cwebp",
                            "-quiet",
                            "-q",
                            "85",
                            "-resize",
                            str(width),
                            "0",
                            image,
                            "-o",
                            dest,
                        ],
                        check=True,
                    )
                else:
                    from PIL import Image

                    with Image.open(image) as im:
                        height = round(im.height * width / im.width)
                        im.resize((width, height), Image.Resampling.LANCZOS).save(
                            dest, "WEBP", quality=85
                        )
            else:
                shutil.copy(image, dest)

    (OUT / "index.html").write_text(
        (GALLERY / "index.html").read_text().replace("CATALOG_DATA", json.dumps(entries))
    )
    for file in ["style.css", "gallery.js"]:
        shutil.copy(GALLERY / file, OUT / file)
    with zipfile.ZipFile(OUT / "64kb-source.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(ROOT / "LICENSE", "LICENSE")
        for name in [
            "README.md",
            "build.py",
            "catalog.json",
            "test.cjs",
            "gallery/index.html",
            "gallery/player.html",
            "gallery/style.css",
            "gallery/gallery.js",
            "engines/audio.c",
            "engines/film.c",
            "engines/film.py",
            "engines/pixel.js",
            "engines/film.js",
        ]:
            archive.write(HERE / name, "site/" + name)
        for item in entries:
            root = ROOT / item["dir"]
            web_dir = root / "web"
            if web_dir.exists():
                for path in sorted(web_dir.rglob("*")):
                    if path.is_file() and "__pycache__" not in path.parts:
                        archive.write(path, path.relative_to(ROOT))
            if (root / "web" / "render.js").exists():
                for sub in ("src", "shaders"):
                    sub_dir = root / sub
                    if sub_dir.exists():
                        for path in sorted(sub_dir.rglob("*")):
                            if path.is_file() and "__pycache__" not in path.parts:
                                archive.write(path, path.relative_to(ROOT))
                for k in ["hero", "thumb"]:
                    p = root / "docs" / (item[k] + (".jpg" if item.get("film") else ".png"))
                    archive.write(p, p.relative_to(ROOT))
                continue
            if item["dir"] == "Perihelion":
                for path in [
                    *sorted((root / "src").glob("*.asm")),
                    root / "docs/cover.jpg",
                ]:
                    archive.write(path, path.relative_to(ROOT))
                continue
            extra = (
                ["part.inc", "foley.inc"] if item["dir"] == "Aquarela" else ["song.inc"]
            )
            if item.get("film"):
                extra = ["geometry.vert", "common.glsl", "surfaces.inc"]
                extra += {
                    "Sertao": ["lettering.glsl", "matter.frag"],
                    "Carillon": ["camera.glsl"],
                    "Palimpsest": ["paper.glsl", "lettering.glsl"],
                }.get(item["dir"], ["part.inc", "foley.inc"])
            for name in [
                *["src/" + f for f in extra],
                *(["src/score.asm"] if item["dir"] != "Sertao" else []),
                "src/shade.frag",
                "src/finish.frag",
                "src/screen.vert",
                *[
                    "docs/" + item[k] + (".jpg" if item.get("film") else ".png")
                    for k in ["hero", "thumb"]
                ],
            ]:
                archive.write(root / name, item["dir"] + "/" + name)


if __name__ == "__main__":
    build()
